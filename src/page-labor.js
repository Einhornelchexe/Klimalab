// page-labor.js — interaktives Labor: M0 (analytisch) + M1 (echter Solver) + M2 (Surrogat) live.
// Keine erfundenen Zahlen: M0 nutzt die geschlossene Formel aus m0_ebm.py, M1 den exakt
// portierten Solver aus models/m1.js, M2 das validierte Ridge-Surrogat (Koeffizienten +
// Mittelwerte aus dem Export). Reglerbereiche/Einheiten/Quellen stammen aus dem
// Parameter-Pool (page-pools.js) bzw. den P0-Defaults; P0 ist markiert.
import { initBackground } from './background.js';
import { initNav } from './nav.js';
import { loadExport } from './data.js';
import { solveM1 } from './models/m1.js';
import { getReadingHelp } from './lesehilfe-content.js';
import { linkGlossaryTerms } from './glossary-linker.js';
import { initTooltips } from './tooltip.js';

const SEC_PER_YR = 365.25 * 86400;
const CO2_REF = 280;          // ppm, vorindustrielle Myhre-Referenz fuer die Verdopplung
const SVGNS = 'http://www.w3.org/2000/svg';
const M0_WINDOW_YR = 200;     // feste Zeitachse, damit Hoehe (ECS) und Tempo (τ) sichtbar bleiben

// --- Reglerkonfiguration. range = erkundbarer Default-Bereich; stress = Extrembereich.
// p0 = kalibrierte Referenz (markiert); plaus = literaturgestuetzte P1-Spanne (Anmerkung). ---
const M0_PARAMS = [
  { key: 'lambda', label: 'λ (Feedback)', unit: 'W/(m²·K)', src: 'IPCC AR6 (2021)', p0: 1.24, range: [0.60, 2.00], stress: [0.40, 2.50], plaus: [0.93, 1.48], step: 0.01, dec: 2 },
  { key: 'C', label: 'C (Wärmekapazität)', unit: 'J/(m²·K)', src: 'North et al. (1981)', p0: 2.5e8, range: [5.0e7, 1.0e9], stress: [2.0e7, 2.0e9], plaus: [1.5e8, 4.0e8], step: 5e6, dec: 0, depth: true },
  { key: 'CO2', label: 'CO₂-Konzentration', unit: 'ppm', src: 'Szenario-Input', p0: 560, range: [280, 1120], stress: [180, 2240], plaus: [280, 1120], step: 5, dec: 0 },
  { key: 'DeltaF', label: 'ΔF₂ₓCO₂', unit: 'W/m²', src: 'Myhre et al. (1998)', p0: 3.71, range: [3.20, 4.50], stress: [2.80, 5.00], plaus: [3.65, 3.95], step: 0.01, dec: 2 },
];
const M1_PARAMS = [
  { key: 'S0', label: 'S₀ (Solarkonstante)', unit: 'W/m²', src: 'Kopp & Lean (2011)', p0: 1361, range: [1300, 1370], stress: [1100, 1380], plaus: [1360, 1362], step: 1, dec: 0 },
  { key: 'B_OLR', label: 'B_OLR (OLR-Steigung)', unit: 'W/(m²·K)', src: 'North & Coakley', p0: 2.09, range: [1.80, 2.25], stress: [1.45, 2.40], plaus: [1.90, 2.15], step: 0.01, dec: 2 },
  { key: 'D', label: 'D (Diffusion)', unit: 'W/(m²·K)', src: 'North-Review', p0: 0.649, range: [0.35, 1.00], stress: [0.15, 1.80], plaus: [0.50, 0.75], step: 0.005, dec: 3 },
  { key: 'CO2', label: 'CO₂-Konzentration', unit: 'ppm', src: 'Szenario-Input', p0: 280, range: [180, 1120], stress: [150, 1680], plaus: [280, 1120], step: 5, dec: 0 },
  { key: 'alpha_free', label: 'α_free (freie Albedo)', unit: '–', src: 'Budyko/North', p0: 0.30, range: [0.25, 0.40], stress: [0.20, 0.45], plaus: [0.27, 0.33], step: 0.005, dec: 3 },
  { key: 'alpha_ice', label: 'α_ice (Eis-Albedo)', unit: '–', src: 'Budyko/North', p0: 0.62, range: [0.55, 0.78], stress: [0.50, 0.90], plaus: [0.56, 0.68], step: 0.005, dec: 3 },
  { key: 'T_freeze', label: 'T_freeze (Gefrierpunkt)', unit: '°C', src: 'Budyko/North', p0: -10, range: [-15, 5], stress: [-20, 10], plaus: [-12.5, -7.5], step: 0.5, dec: 1 },
];
const M1_FIXED = { A_OLR: 203.3, C_land: 2.66e6, C_ocean: 3.95e8, f_land: 0.29, DT_ice: 2 };
const M1_DELTA_F = 3.71;

// --- M2-Surrogat. Koeffizienten + Mittelwerte werden aus dem Export gelesen; die
// Feature-Standardabweichungen stammen aus dem realen Validierungslauf
// runs/surrogate_validation/M2_P1_broad_lhs_100_validation/.../validation_summary.json
// (im Slim-Export weggelassen) und skalieren die σ-Regler. ---
const M2_FEATURE_STDS = {
  A_ref_p1: 0.122440782642004,
  B_damping_p1: 0.04061529558967888,
  S0_TransEBM_p1: 0.20438786720257504,
  CO2_s_p1: 0.020478881026711703,
};
const M2_FEATURES = [
  { key: 'B_damping_p1', label: 'B_damping (Strahlungsdämpfung)' },
  { key: 'A_ref_p1', label: 'A_ref (OLR-Offset)' },
  { key: 'S0_TransEBM_p1', label: 'S₀ (Solar)' },
  { key: 'CO2_s_p1', label: 'CO₂-Skalierung' },
];
const M2_TARGETS = [
  { key: 'global_mean_temperature', label: 'T_glob', unit: '°C', dec: 2 },
  { key: 'delta_temperature', label: 'ΔT_glob', unit: '°C', dec: 2 },
  { key: 'equator_to_pole_gradient', label: 'Äquator → Pol', unit: 'K', dec: 1 },
  { key: 'spatial_variance', label: 'σ² (räuml. Varianz)', unit: 'K²', dec: 0 },
];

// --- M3-Response-Surface. Das volle 3D-GCM (ExoPlaSim, ~1,8 h/Lauf) laeuft nicht live;
// stattdessen die bilineare Screening-Flaeche (r² ≈ 0,999). Koeffizienten aus
// results/M3_3d/screening/M3_SCREENING_CO2_SOLAR_V1/screening_summary.json ("fits"):
// d = a·ln(CO₂-Faktor) + b·(Solar−1) + c. Baselines = P0-Kontrolle (35J/last10). ---
const M3_PARAMS = [
  { key: 'co2_mult', label: 'CO₂-Faktor', unit: '× (280 ppm)', src: 'M3-Screening (ExoPlaSim T21)', p0: 1, range: [0.5, 4], stress: [0.5, 4], step: 0.05, dec: 2 },
  { key: 'solar_scale', label: 'Solar-Skalierung', unit: '–', src: 'M3-Screening (ExoPlaSim T21)', p0: 1, range: [0.96, 1.02], stress: [0.96, 1.02], step: 0.005, dec: 3 },
];
const M3_FIT = {
  dGMT: { a: 7.390476169695016, b: 273.4507103672737, c: 0.14101490444028286 },
  dprecip: { a: 0.4504585992822799, b: 18.308486393051407, c: 0.015920488121899723 },
};
const M3_BASE = { gmtK: 282.066, precip: 2.7557 };

const m0v = {}, m1v = {}, m2z = {}, m3v = {};
let m1Stress = false, m0Ramp = false;
let M2_RANK = null, M2_MEAN = null, M2_OK = false;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function forcing(co2, deltaF) { return deltaF * Math.log2(co2 / CO2_REF); }
function fmt(v, dec) {
  if (!Number.isFinite(v)) return '—';
  if (Math.abs(v) >= 1e6) return v.toExponential(2);
  return v.toFixed(dec);
}
function fmtVal(p, v) {
  if (p.depth) return `${(v / 1e6).toFixed(0)}e6 (≈ ${(v / (1025 * 4186)).toFixed(0)} m Ozean)`;
  return fmt(v, p.dec);
}
function el(parent, tag, attrs, text) {
  const e = document.createElementNS(SVGNS, tag);
  if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text != null) e.textContent = text;
  parent.appendChild(e);
  return e;
}
function setReadouts(id, rows) {
  const c = document.getElementById(id);
  if (!c) return;
  c.innerHTML = rows.map(r => `<div class="ro"><div class="k">${r.k}</div><div class="v">${r.v}<small>${r.u ? ' ' + r.u : ''}</small></div></div>`).join('');
}

// ---------------------------------------------------------------------------
// Sliders
// ---------------------------------------------------------------------------
function buildSliders(id, params, state, stress, onInput) {
  const cont = document.getElementById(id);
  if (!cont) return;
  cont.innerHTML = '';
  params.forEach(p => {
    const [lo, hi] = stress ? p.stress : p.range;
    if (state[p.key] === undefined) state[p.key] = p.p0;
    state[p.key] = Math.min(hi, Math.max(lo, state[p.key]));
    const plaus = p.plaus ? `<span class="src">plausibel (P1): ${fmt(p.plaus[0], p.dec)}–${fmt(p.plaus[1], p.dec)} · Quelle: ${p.src}</span>` : `<span class="src">Quelle: ${p.src}</span>`;
    const wrap = document.createElement('div');
    wrap.className = 'ctrl';
    wrap.innerHTML =
      `<div class="row"><label data-gloss="${p.label}">${p.label}</label>` +
      `<span class="val" data-val="${p.key}">${fmtVal(p, state[p.key])} <span class="unit">${p.unit}</span></span></div>` +
      `<input type="range" min="${lo}" max="${hi}" step="${p.step}" value="${state[p.key]}" data-key="${p.key}">` +
      `<div class="meta"><span>${fmt(lo, p.dec)}</span><span>P0 ${fmt(p.p0, p.dec)}</span><span>${fmt(hi, p.dec)}</span></div>` +
      plaus;
    const input = wrap.querySelector('input');
    const valEl = wrap.querySelector('[data-val]');
    input.addEventListener('input', () => {
      state[p.key] = parseFloat(input.value);
      valEl.innerHTML = `${fmtVal(p, state[p.key])} <span class="unit">${p.unit}</span>`;
      onInput();
    });
    cont.appendChild(wrap);
  });
}

// ---------------------------------------------------------------------------
// Themed line/bar plotting
// ---------------------------------------------------------------------------
function drawCurve(svg, cfg) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  const W = svg.viewBox.baseVal.width, H = svg.viewBox.baseVal.height;
  const padL = 56, padR = 18, padT = 16, padB = 40;
  const sx = v => padL + ((v - cfg.xMin) / (cfg.xMax - cfg.xMin || 1)) * (W - padL - padR);
  const sy = v => padT + (1 - (v - cfg.yMin) / (cfg.yMax - cfg.yMin || 1)) * (H - padT - padB);
  el(svg, 'rect', { x: 0, y: 0, width: W, height: H, fill: 'oklch(0.14 0.03 250 / 0.4)', rx: 6 });
  const yt = cfg.yTicks || [cfg.yMin, (cfg.yMin + cfg.yMax) / 2, cfg.yMax];
  const xt = cfg.xTicks || [cfg.xMin, (cfg.xMin + cfg.xMax) / 2, cfg.xMax];
  yt.forEach(v => {
    el(svg, 'line', { x1: padL, x2: W - padR, y1: sy(v), y2: sy(v), stroke: 'oklch(0.30 0.035 250)', 'stroke-dasharray': '1 3' });
    el(svg, 'text', { x: padL - 7, y: sy(v) + 3, 'text-anchor': 'end', 'font-size': 10, fill: 'oklch(0.65 0.025 240)', 'font-family': 'JetBrains Mono, monospace' }, cfg.yFmt ? cfg.yFmt(v) : v.toFixed(1));
  });
  xt.forEach(v => el(svg, 'text', { x: sx(v), y: H - padB + 15, 'text-anchor': 'middle', 'font-size': 10, fill: 'oklch(0.65 0.025 240)', 'font-family': 'JetBrains Mono, monospace' }, cfg.xFmt ? cfg.xFmt(v) : v.toFixed(0)));
  el(svg, 'line', { x1: padL, x2: W - padR, y1: H - padB, y2: H - padB, stroke: 'oklch(0.36 0.04 250)' });
  el(svg, 'line', { x1: padL, x2: padL, y1: padT, y2: H - padB, stroke: 'oklch(0.36 0.04 250)' });
  if (cfg.xLabel) el(svg, 'text', { x: (padL + W - padR) / 2, y: H - 6, 'text-anchor': 'middle', 'font-size': 11, fill: 'oklch(0.82 0.02 80)', 'font-family': 'IBM Plex Sans, sans-serif' }, cfg.xLabel);
  if (cfg.yLabel) el(svg, 'text', { x: 14, y: (padT + H - padB) / 2, 'text-anchor': 'middle', 'font-size': 11, fill: 'oklch(0.82 0.02 80)', 'font-family': 'IBM Plex Sans, sans-serif', transform: `rotate(-90 14 ${(padT + H - padB) / 2})` }, cfg.yLabel);
  if (cfg.zeroLine && cfg.yMin < 0 && cfg.yMax > 0) el(svg, 'line', { x1: padL, x2: W - padR, y1: sy(0), y2: sy(0), stroke: 'oklch(0.55 0.03 240)', 'stroke-dasharray': '4 3' });
  (cfg.markers || []).forEach(m => {
    el(svg, 'line', { x1: sx(m.x), x2: sx(m.x), y1: padT, y2: H - padB, stroke: m.color || 'oklch(0.78 0.13 220)', 'stroke-dasharray': '5 3', 'stroke-width': 1.3 });
    el(svg, 'text', { x: sx(m.x) + 4, y: padT + 12, 'font-size': 10, fill: m.color || 'oklch(0.78 0.13 220)', 'font-family': 'IBM Plex Sans, sans-serif' }, m.label);
  });
  (cfg.series || []).forEach(s => {
    let d = '';
    for (let i = 0; i < s.x.length; i++) d += (i ? 'L' : 'M') + sx(s.x[i]).toFixed(1) + ' ' + sy(s.y[i]).toFixed(1) + ' ';
    el(svg, 'path', { d, fill: 'none', stroke: s.color || 'oklch(0.72 0.18 50)', 'stroke-width': s.width || 2.2, 'stroke-linejoin': 'round' });
  });
}

function drawBars(svg, rows) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  const W = svg.viewBox.baseVal.width, H = svg.viewBox.baseVal.height;
  const padL = 150, padR = 20, padT = 14, padB = 22;
  const maxAbs = Math.max(1e-9, ...rows.map(r => Math.abs(r.value)));
  const cx = padL + (W - padL - padR) * 0.5;
  const half = (W - padL - padR) * 0.5;
  el(svg, 'rect', { x: 0, y: 0, width: W, height: H, fill: 'oklch(0.14 0.03 250 / 0.4)', rx: 6 });
  el(svg, 'line', { x1: cx, x2: cx, y1: padT, y2: H - padB, stroke: 'oklch(0.40 0.04 250)' });
  const bh = (H - padT - padB) / rows.length;
  rows.forEach((r, i) => {
    const y = padT + i * bh + bh * 0.2;
    const w = (r.value / maxAbs) * half;
    const color = r.value >= 0 ? 'oklch(0.72 0.18 50)' : 'oklch(0.78 0.13 220)';
    el(svg, 'rect', { x: r.value >= 0 ? cx : cx + w, y, width: Math.abs(w), height: bh * 0.6, fill: color, rx: 2 });
    el(svg, 'text', { x: 8, y: y + bh * 0.42, 'font-size': 11, fill: 'oklch(0.90 0.015 80)', 'font-family': 'IBM Plex Sans, sans-serif' }, r.label);
    el(svg, 'text', { x: W - padR, y: y + bh * 0.42, 'text-anchor': 'end', 'font-size': 10.5, fill: 'oklch(0.72 0.025 240)', 'font-family': 'JetBrains Mono, monospace' }, (r.value >= 0 ? '+' : '−') + Math.abs(r.value).toFixed(3));
  });
}

// ---------------------------------------------------------------------------
// M0 — analytic (feste Achsen)
// ---------------------------------------------------------------------------
function updateM0() {
  const lambda = m0v.lambda, C = m0v.C, co2 = m0v.CO2, dF = m0v.DeltaF;
  const F = forcing(co2, dF);
  const tauYr = (C / lambda) / SEC_PER_YR;
  const dTeq = F / lambda;
  const N = 180, xs = [], ys = [];
  let Tprev = 0; const tRampYr = 70; const dtSec = (M0_WINDOW_YR / (N - 1)) * SEC_PER_YR;
  for (let i = 0; i < N; i++) {
    const tYr = M0_WINDOW_YR * i / (N - 1);
    xs.push(tYr);
    if (!m0Ramp) {
      ys.push(dTeq * (1 - Math.exp(-tYr / tauYr)));
    } else {
      if (i === 0) { ys.push(0); continue; }
      const Ft = F * Math.min(tYr / tRampYr, 1);
      const a = lambda * dtSec / C;
      const Tn = (Tprev + dtSec / C * Ft) / (1 + a);
      ys.push(Tn); Tprev = Tn;
    }
  }
  const yHi = Math.max(6, dTeq * 1.15, ...ys);   // feste Untergrenze -> Hoehe (ECS) sichtbar
  const yLo = Math.min(0, ...ys);
  drawCurve(document.getElementById('m0-plot'), {
    xMin: 0, xMax: M0_WINDOW_YR, yMin: yLo, yMax: yHi,
    series: [{ x: xs, y: ys }], xLabel: 'Zeit · Jahre', yLabel: 'ΔT · K', zeroLine: yLo < 0,
    xTicks: [0, 50, 100, 150, 200], xFmt: v => v.toFixed(0), yFmt: v => v.toFixed(1),
  });
  setReadouts('m0-readouts', [
    { k: 'ECS (pro Verdopplung)', v: fmt(dF / lambda, 2), u: 'K' },
    { k: 'τ (Zeitkonstante)', v: fmt(tauYr, 1), u: 'Jahre' },
    { k: 'Forcing F (aktuell)', v: fmt(F, 2), u: 'W/m²' },
    { k: 'ΔT Gleichgewicht', v: fmt(dTeq, 2), u: 'K' },
  ]);
}

// ---------------------------------------------------------------------------
// M1 — echter Solver (+ Pol-Temperatur / Eis-Status)
// ---------------------------------------------------------------------------
function updateM1() {
  const F = forcing(m1v.CO2, M1_DELTA_F);
  const r = solveM1({
    S0: m1v.S0, A_OLR: M1_FIXED.A_OLR, B_OLR: m1v.B_OLR, D: m1v.D,
    C_land: M1_FIXED.C_land, C_ocean: M1_FIXED.C_ocean, f_land: M1_FIXED.f_land,
    alpha_free: m1v.alpha_free, alpha_ice: m1v.alpha_ice, T_freeze: m1v.T_freeze,
    DT_ice: M1_FIXED.DT_ice, F,
  });
  const poleT = Math.min(r.T[0], r.T[r.T.length - 1]);
  const markers = (r.iceLineLat != null) ? [{ x: r.iceLineLat, label: `Eislinie ${r.iceLineLat.toFixed(0)}°` }] : [];
  drawCurve(document.getElementById('m1-plot'), {
    xMin: -90, xMax: 90, yMin: Math.min(-40, Math.min(...r.T) - 4), yMax: Math.max(35, Math.max(...r.T) + 4),
    series: [{ x: r.lat, y: r.T }], xLabel: 'Breite · ° (Süd → Nord)', yLabel: 'T · °C', zeroLine: true, markers,
    xTicks: [-90, -45, 0, 45, 90], xFmt: v => v.toFixed(0), yFmt: v => v.toFixed(0),
  });
  setReadouts('m1-readouts', [
    { k: 'T_glob (Mittel)', v: fmt(r.gmt, 2), u: '°C' },
    { k: 'ΔT vs. Start (15 °C)', v: fmt(r.dT, 2), u: 'K' },
    { k: 'Äquator → Pol', v: fmt(r.grad, 1), u: 'K' },
    { k: 'Polar-Amplifikation', v: r.pa != null ? fmt(r.pa, 2) : '—', u: '' },
    { k: 'Pol-Temperatur', v: fmt(poleT, 1), u: '°C' },
    { k: 'Eislinie', v: r.iceLineLat != null ? fmt(Math.abs(r.iceLineLat), 0) + '° Breite' : 'eisfrei', u: '' },
  ]);
  const note = document.getElementById('m1-ice-note');
  if (note) {
    note.innerHTML = (r.iceLineLat == null)
      ? `Pol bei ${poleT.toFixed(1)} °C, über dem Gefrierpunkt ${m1v.T_freeze.toFixed(1)} °C → <b>kein Eis</b>. α_ice und T_freeze wirken erst, wenn der Pol kälter wird (S₀ senken, α_free/CO₂ senken — oder Preset „Snowball auslösen").`
      : `Pol bei ${poleT.toFixed(1)} °C unter T_freeze → Eis ab ${Math.abs(r.iceLineLat).toFixed(0)}° Breite. Jetzt verschieben α_ice und T_freeze die Eislinie spürbar.`;
  }
}

// ---------------------------------------------------------------------------
// M2 — validiertes Ridge-Surrogat (nur Skalare): predict(z) = Mittel + Σ (coef·std)·z
// ---------------------------------------------------------------------------
async function loadM2() {
  try {
    const data = await loadExport();
    const m = data.models.M2.parameter_spaces.P1.manifests.find(x => x.manifest_id === 'M2_P1_broad');
    if (!m || !m.sensitivity || !Array.isArray(m.sensitivity.ranking) || !m.summary) return;
    M2_RANK = {};
    m.sensitivity.ranking.forEach(e => {
      const coef = {};
      (e.features || []).forEach(f => { coef[f.name] = f.coef; });
      M2_RANK[e.target] = { intercept: e.intercept, coef };
    });
    M2_MEAN = {};
    M2_TARGETS.forEach(t => { M2_MEAN[t.key] = m.summary[t.key] && m.summary[t.key].mean; });
    M2_OK = M2_TARGETS.every(t => M2_RANK[t.key] && Number.isFinite(M2_MEAN[t.key]));
  } catch (e) { M2_OK = false; }
}

function predictM2(targetKey) {
  const rk = M2_RANK[targetKey];
  let v = M2_MEAN[targetKey];
  const contrib = {};
  M2_FEATURES.forEach(f => {
    const dz = (rk.coef[f.key] || 0) * (M2_FEATURE_STDS[f.key] || 0) * (m2z[f.key] || 0);
    v += dz; contrib[f.key] = dz;
  });
  return { v, contrib };
}

function buildM2Sliders() {
  const cont = document.getElementById('m2-controls');
  if (!cont) return;
  cont.innerHTML = '';
  M2_FEATURES.forEach(f => {
    if (m2z[f.key] === undefined) m2z[f.key] = 0;
    const std = M2_FEATURE_STDS[f.key];
    const wrap = document.createElement('div');
    wrap.className = 'ctrl';
    wrap.innerHTML =
      `<div class="row"><label>${f.label}</label><span class="val" data-z="${f.key}">${m2z[f.key].toFixed(1)} σ</span></div>` +
      `<input type="range" min="-2" max="2" step="0.1" value="${m2z[f.key]}" data-key="${f.key}">` +
      `<div class="meta"><span>−2σ</span><span>Mittel</span><span>+2σ</span></div>` +
      `<span class="src">1σ ≈ ${std.toFixed(4)} (Feature-Einheit)</span>`;
    const input = wrap.querySelector('input');
    const valEl = wrap.querySelector('[data-z]');
    input.addEventListener('input', () => { m2z[f.key] = parseFloat(input.value); valEl.textContent = m2z[f.key].toFixed(1) + ' σ'; updateM2(); });
    cont.appendChild(wrap);
  });
}

function updateM2() {
  if (!M2_OK) return;
  setReadouts('m2-readouts', M2_TARGETS.map(t => ({ k: t.label, v: fmt(predictM2(t.key).v, t.dec), u: t.unit })));
  const pr = predictM2('global_mean_temperature');
  const svg = document.getElementById('m2-plot');
  if (svg) drawBars(svg, M2_FEATURES.map(f => ({ label: f.label.split(' ')[0], value: pr.contrib[f.key] })));
}

// ---------------------------------------------------------------------------
// M3 — ExoPlaSim-Response-Surface (Gleichgewichts-Fit, kein Live-GCM)
// ---------------------------------------------------------------------------
function predictM3() {
  const L = Math.log(m3v.co2_mult), s = m3v.solar_scale - 1;
  return {
    dT: M3_FIT.dGMT.a * L + M3_FIT.dGMT.b * s + M3_FIT.dGMT.c,
    dP: M3_FIT.dprecip.a * L + M3_FIT.dprecip.b * s + M3_FIT.dprecip.c,
  };
}
function m3CompSolar(co2) { return 1 - (M3_FIT.dGMT.a * Math.log(co2) + M3_FIT.dGMT.c) / M3_FIT.dGMT.b; }
function updateM3() {
  const { dT, dP } = predictM3();
  const compS = m3CompSolar(m3v.co2_mult);
  setReadouts('m3-readouts', [
    { k: 'ΔT_glob', v: fmt(dT, 2), u: 'K' },
    { k: 'Δ Niederschlag', v: fmt(dP, 3), u: 'mm/Tag' },
    { k: 'Kompensation bei Solar', v: fmt(compS, 3), u: '–' },
    { k: 'T_glob (absolut)', v: fmt(M3_BASE.gmtK - 273.15 + dT, 2), u: '°C' },
  ]);
  const xs = [], ys = [];
  for (let i = 0; i <= 60; i++) { const c = 0.5 + (4 - 0.5) * i / 60; xs.push(c); ys.push(m3CompSolar(c)); }
  const plot = document.getElementById('m3-plot');
  if (plot) drawCurve(plot, {
    xMin: 0.5, xMax: 4, yMin: 0.955, yMax: 1.025,
    series: [{ x: xs, y: ys, color: 'oklch(0.78 0.13 220)' }],
    markers: [{ x: m3v.co2_mult, label: `ΔT ${dT >= 0 ? '+' : ''}${dT.toFixed(2)} K`, color: 'oklch(0.72 0.18 50)' }],
    xLabel: 'CO₂-Faktor (× 280 ppm)', yLabel: 'Solar-Skalierung', zeroLine: false,
    xTicks: [0.5, 1, 2, 3, 4], yTicks: [0.96, 0.98, 1.00, 1.02], xFmt: v => '×' + v, yFmt: v => v.toFixed(2),
  });
  const note = document.getElementById('m3-comp-note');
  if (note) note.innerHTML = `Bei CO₂-Faktor ×${m3v.co2_mult.toFixed(2)} hebt eine Solar-Skalierung von <b>${compS.toFixed(3)}</b> die Erwärmung exakt auf (ΔT = 0). Aktuell: Solar ${m3v.solar_scale.toFixed(3)} → ΔT <b>${dT >= 0 ? '+' : ''}${dT.toFixed(2)} K</b>, Niederschlag ${dP >= 0 ? '+' : ''}${dP.toFixed(3)} mm/Tag. <b>Gleiche Temperatur heißt nicht gleicher Zustand</b> — der Niederschlag bleibt verschoben.`;
}

// ---------------------------------------------------------------------------
// Presets (mit dem Solver verifizierte Werte)
// ---------------------------------------------------------------------------
const PRESETS = [
  { label: 'P0-Referenz', stress: false, m0: { lambda: 1.24, C: 2.5e8, CO2: 560, DeltaF: 3.71 }, m1: { S0: 1361, B_OLR: 2.09, D: 0.649, CO2: 280, alpha_free: 0.30, alpha_ice: 0.62, T_freeze: -10 } },
  { label: 'Hohe Sensitivität', stress: false, m0: { lambda: 0.70, C: 2.5e8, CO2: 560, DeltaF: 3.71 }, m1: { S0: 1361, B_OLR: 1.60, D: 0.649, CO2: 560, alpha_free: 0.30, alpha_ice: 0.62, T_freeze: -10 } },
  { label: 'Snowball auslösen', stress: true, m0: { lambda: 1.24, C: 2.5e8, CO2: 280, DeltaF: 3.71 }, m1: { S0: 1250, B_OLR: 2.09, D: 0.649, CO2: 280, alpha_free: 0.30, alpha_ice: 0.72, T_freeze: 0 } },
  { label: 'Aerosol-gekühlt', stress: false, m0: { lambda: 1.24, C: 2.5e8, CO2: 280, DeltaF: 3.71 }, m1: { S0: 1361, B_OLR: 2.09, D: 0.649, CO2: 200, alpha_free: 0.30, alpha_ice: 0.62, T_freeze: -10 } },
];
function applyPreset(p) {
  if (p.stress && !m1Stress) { m1Stress = true; const cb = document.getElementById('m1-stress'); if (cb) cb.checked = true; }
  Object.assign(m0v, p.m0); Object.assign(m1v, p.m1);
  buildSliders('m0-controls', M0_PARAMS, m0v, false, updateM0);
  buildSliders('m1-controls', M1_PARAMS, m1v, m1Stress, updateM1);
  updateM0(); updateM1(); relink();
}
function buildPresets() {
  const cont = document.getElementById('presets');
  if (!cont) return;
  PRESETS.forEach(p => { const b = document.createElement('button'); b.type = 'button'; b.textContent = p.label; b.addEventListener('click', () => applyPreset(p)); cont.appendChild(b); });
}
function relink() { const app = document.getElementById('app'); if (app) { linkGlossaryTerms(app); initTooltips(document); } }

// ---------------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------------
async function init() {
  initBackground();
  initNav();
  M0_PARAMS.forEach(p => { m0v[p.key] = p.p0; });
  M1_PARAMS.forEach(p => { m1v[p.key] = p.p0; });
  M2_FEATURES.forEach(f => { m2z[f.key] = 0; });
  M3_PARAMS.forEach(p => { m3v[p.key] = p.p0; });

  buildPresets();
  buildSliders('m0-controls', M0_PARAMS, m0v, false, updateM0);
  buildSliders('m1-controls', M1_PARAMS, m1v, m1Stress, updateM1);
  buildSliders('m3-controls', M3_PARAMS, m3v, false, updateM3);

  const rampCb = document.getElementById('m0-ramp');
  if (rampCb) rampCb.addEventListener('change', () => { m0Ramp = rampCb.checked; updateM0(); });
  const stressCb = document.getElementById('m1-stress');
  if (stressCb) stressCb.addEventListener('change', () => { m1Stress = stressCb.checked; buildSliders('m1-controls', M1_PARAMS, m1v, m1Stress, updateM1); updateM1(); relink(); });

  const m0Lese = document.getElementById('m0-lese'); if (m0Lese) m0Lese.innerHTML = getReadingHelp('labM0', {});
  const m1Lese = document.getElementById('m1-lese'); if (m1Lese) m1Lese.innerHTML = getReadingHelp('labM1', {});
  const m2Lese = document.getElementById('m2-lese'); if (m2Lese) m2Lese.innerHTML = getReadingHelp('labM2', { manifestId: 'M2_P1_broad' });
  const m3Lese = document.getElementById('m3-lese'); if (m3Lese) m3Lese.innerHTML = getReadingHelp('labM3', {});

  updateM0();
  updateM1();
  updateM3();

  await loadM2();
  const m2stub = document.getElementById('m2-stub');
  const m2panel = document.getElementById('m2-panel');
  if (M2_OK && m2panel) {
    m2panel.hidden = false;
    if (m2stub) m2stub.hidden = true;
    buildM2Sliders();
    updateM2();
  }
  relink();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
