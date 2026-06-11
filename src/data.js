let exportPromise = null;

// Kurz-Aliase auf die echten Target-Namen im Export. Die Design-Vorlage nutzte
// kompakte Schluessel (dT, sv, grad, pa, gmt); der echte Export traegt die
// vollen Target-Namen. Wir spiegeln beide, damit jede Seite real gefuellte
// Verteilungen liest (keine Platzhalter).
const SUMMARY_ALIASES = {
  dT: 'delta_temperature',
  gmt: 'global_mean_temperature',
  sv: 'spatial_variance',
  grad: 'equator_to_pole_gradient',
  pa: 'polar_amplification',
  tau: 'response_time',
};

function normalizeExport(data) {
  const models = (data && data.models) || {};
  for (const modelId of Object.keys(models)) {
    const spaces = (models[modelId] && models[modelId].parameter_spaces) || {};
    for (const spaceId of Object.keys(spaces)) {
      const manifests = (spaces[spaceId] && spaces[spaceId].manifests) || [];
      for (const m of manifests) {
        const summary = m.summary || {};
        for (const short of Object.keys(SUMMARY_ALIASES)) {
          const full = SUMMARY_ALIASES[short];
          if (summary[full] && !summary[short]) summary[short] = summary[full];
        }
        const anyDist = summary.delta_temperature
          || summary.global_mean_temperature
          || Object.values(summary)[0];
        if (m.n == null) {
          m.n = (m.run_manifest && m.run_manifest.n_samples)
            ?? (anyDist && anyDist.count)
            ?? (Array.isArray(m.samples) ? m.samples.length : 0);
        }
        // Legacy-Alias: einige Seiten lesen `summary_statistics`.
        if (!m.summary_statistics) m.summary_statistics = summary;
      }
    }
  }
  return data;
}

async function fetchExport() {
  const resp = await fetch('/frontend_export.json');
  if (!resp.ok) {
    const msg = `Fehler beim Laden der Export-Daten: ${resp.status} ${resp.statusText}`;
    console.error(msg);
    const app = document.getElementById('app');
    if (app) app.innerHTML += `<div class="warn-strip" style="margin:40px;"><div class="icon">⚠</div><p class="t">${msg}</p></div>`;
    throw new Error(msg);
  }
  return normalizeExport(await resp.json());
}

export function loadExport() {
  if (!exportPromise) {
    exportPromise = fetchExport();
  }
  return exportPromise;
}

export async function getModel(id) {
  const data = await loadExport();
  return data.models[id] ?? null;
}

export async function getParameterSpace(modelId, spaceId) {
  const model = await getModel(modelId);
  if (!model) return null;
  return model.parameter_spaces[spaceId] ?? null;
}

export async function getManifest(modelId, spaceId, manifestId) {
  const space = await getParameterSpace(modelId, spaceId);
  if (!space) return null;
  return space.manifests.find(m => m.manifest_id === manifestId) ?? null;
}

export async function getModels() {
  const data = await loadExport();
  return Object.keys(data.models);
}

// Percentile helper — linear interpolation over a sorted array.
function _p(sorted, q) {
  if (!sorted.length) return NaN;
  if (q <= 0) return sorted[0];
  if (q >= 1) return sorted[sorted.length - 1];
  const idx = q * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export function sampleArrays(manifest, paramKey, outputKey) {
  const xs = [];
  const ys = [];
  const samples = (manifest && manifest.samples) || [];
  for (let i = 0; i < samples.length; i++) {
    const params = samples[i].parameters;
    const outputs = samples[i].outputs;
    if (!params || !outputs) continue;
    const x = parseFloat(params[paramKey]);
    const y = parseFloat(outputs[outputKey]);
    if (x == null || isNaN(x)) continue;
    if (y == null || isNaN(y)) continue;
    xs.push(x);
    ys.push(y);
  }
  return { xs, ys };
}

export function m0Trajectories(manifest, opts = {}) {
  const SEC_PER_YR = 365.25 * 86400;
  const samples = (manifest && manifest.samples) || [];
  const dTs = [];
  const taus = [];
  for (let i = 0; i < samples.length; i++) {
    const out = samples[i].outputs;
    const dT = Number(out && out.delta_temperature);
    const tau = Number(out && out.response_time);
    if (dT == null || isNaN(dT) || dT <= 0) continue;
    if (tau == null || isNaN(tau) || tau <= 0) continue;
    dTs.push(dT);
    taus.push(tau / SEC_PER_YR);
  }
  if (dTs.length === 0) {
    return { trajectories: [], band: null };
  }
  const sortedTaus = taus.slice().sort((a, b) => a - b);
  const medianTau = _p(sortedTaus, 0.5);
  let tMax = opts.tMaxYears && opts.tMaxYears > 0 ? opts.tMaxYears : 8 * medianTau;
  tMax = Math.max(tMax, 10);
  const steps = opts.steps && opts.steps > 0 ? opts.steps : 80;
  const dt = tMax / (steps - 1);
  const timeGrid = [];
  for (let i = 0; i < steps; i++) {
    timeGrid.push(i * dt);
  }
  const trajectories = [];
  for (let i = 0; i < dTs.length; i++) {
    const dT = dTs[i];
    const tauYr = taus[i];
    const y = [];
    for (let j = 0; j < steps; j++) {
      const t = timeGrid[j];
      y.push(dT * (1 - Math.exp(-t / tauYr)));
    }
    trajectories.push({ x: timeGrid.slice(), y });
  }
  const lo = [], med = [], hi = [];
  for (let j = 0; j < steps; j++) {
    const vals = [];
    for (let i = 0; i < trajectories.length; i++) {
      vals.push(trajectories[i].y[j]);
    }
    vals.sort((a, b) => a - b);
    lo.push(_p(vals, 0.05));
    med.push(_p(vals, 0.5));
    hi.push(_p(vals, 0.95));
  }
  return { trajectories, band: { x: timeGrid.slice(), lo, med, hi } };
}
