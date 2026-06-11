import { COL, scatter } from './charts.js';
import { getModel, getManifest, sampleArrays } from './data.js';
import { initNav } from './nav.js';
import { initBackground } from './background.js';
import { initTooltips } from './tooltip.js';
import { linkGlossaryTerms } from './glossary-linker.js';
import { getReadingHelp } from './lesehilfe-content.js';

const NS = 'http://www.w3.org/2000/svg';

// Manifest colour by parameter space (+ structural variant). The M2 page indexes
// klassColor as an OBJECT (klassColor[m.klass]); the export carries no per-manifest
// `klass`, so we derive it from the parameter space and the known structural variants.
const STRUCT_VARIANTS = /ice_ebm|orig/i;
function klassForManifest(m) {
  if (m.space === 'P0') return 'p0';
  if (m.space === 'P1') return 'p1';
  return STRUCT_VARIANTS.test(m.variant || m.manifest_id || '') ? 'p2 struct' : 'p2';
}
const klassColor = { p0: COL.mint, p1: COL.ember, p2: COL.rose, 'p2 struct': COL.violet };
function spaceTag(space) { return space === 'P0' ? 'P0' : space === 'P1' ? 'P1' : 'P2'; }

// SVG helpers
function mk(svg, tag, attrs) {
  const el = document.createElementNS(NS, tag);
  if (attrs) for (const k in attrs) el.setAttribute(k, attrs[k]);
  svg.appendChild(el);
  return el;
}
function txt(svg, x, y, str, opts = {}) {
  const t = mk(svg, 'text', {
    x, y,
    'font-family': opts.font || 'JetBrains Mono',
    'font-size': opts.size || 10,
    fill: opts.fill || COL.mute,
    'text-anchor': opts.anchor || 'start'
  });
  if (opts.style) t.setAttribute('style', opts.style);
  t.textContent = str;
  return t;
}

// Quantile helpers
function quantile(sorted, q) {
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  return sorted[base];
}
function computeStats(values) {
  const s = [...values].sort((a, b) => a - b);
  if (s.length === 1) return { q05: s[0], q50: s[0], q95: s[0], min: s[0], max: s[0] };
  return {
    q05: quantile(s, 0.05), q50: quantile(s, 0.50), q95: quantile(s, 0.95),
    min: s[0], max: s[s.length - 1]
  };
}

// Output key mapping
const OUTPUT_KEYS = {
  Tg: 'global_mean_temperature',
  dT: 'delta_temperature',
  grad: 'equator_to_pole_gradient',
  pa: 'polar_amplification',
  sv: 'spatial_variance'
};

// M2 outputs are already in °C – no conversion needed.
function kelvinToCelsius(v, model) {
  return v;
}

// Forest plot renderer
function forest(svg, rows, opts) {
  const W = svg.viewBox.baseVal.width;
  const H = svg.viewBox.baseVal.height;
  const padL = 180, padR = 80, padT = 30, padB = 55;
  const { xLo, xHi, xLabel, p0 } = opts;
  const sx = v => padL + ((v - xLo) / (xHi - xLo)) * (W - padL - padR);

  // axes
  mk(svg, 'line', { x1: padL, x2: W - padR, y1: H - padB, y2: H - padB, stroke: COL.rule });
  const nTicks = opts.xTicks || 7;
  for (let i = 0; i <= nTicks; i++) {
    const v = xLo + (xHi - xLo) * (i / nTicks);
    const x = sx(v);
    mk(svg, 'line', { x1: x, x2: x, y1: H - padB, y2: H - padB + 4, stroke: COL.rule });
    txt(svg, x, H - padB + 16, opts.xFmt ? opts.xFmt(v) : v.toFixed(2), { anchor: 'middle', size: 9.5, fill: COL.mute });
  }
  if (xLabel) txt(svg, (padL + W - padR) / 2, H - 6, xLabel, { anchor: 'middle', font: 'IBM Plex Sans', size: 10.5, fill: COL.mute2 });

  // p0 reference line
  if (p0 !== undefined) {
    const x0 = sx(p0);
    mk(svg, 'line', { x1: x0, x2: x0, y1: padT, y2: H - padB, stroke: COL.cyan, 'stroke-dasharray': '4 3', 'stroke-width': 1.4, opacity: 0.7 });
    txt(svg, x0, padT - 6, `P0: ${opts.xFmt ? opts.xFmt(p0) : p0.toFixed(2)}`, { anchor: 'middle', size: 9.5, fill: COL.cyan });
  }

  const rowH = 40;
  const totalH = rows.length * rowH;
  const startY = (H - padT - padB - totalH) / 2 + padT;

  rows.forEach((row, i) => {
    const y = startY + i * rowH + rowH / 2;
    const yBar = y - 4;
    // label
    txt(svg, padL - 8, yBar - 2, row.label, { anchor: 'end', size: 11, fill: COL.paper, font: 'IBM Plex Sans' });
    if (row.sublabel) txt(svg, padL - 8, yBar + 10, row.sublabel, { anchor: 'end', size: 8.5, fill: COL.mute, font: 'JetBrains Mono' });

    // min-max line
    if (row.min != null && row.max != null) {
      mk(svg, 'line', { x1: sx(row.min), x2: sx(row.max), y1: yBar, y2: yBar, stroke: COL.mute2, 'stroke-width': 1, opacity: 0.7 });
    }
    const xQ05 = sx(row.q05), xQ95 = sx(row.q95), xQ50 = sx(row.q50);
    mk(svg, 'line', { x1: xQ05, x2: xQ95, y1: yBar, y2: yBar, stroke: row.color, 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.85 });
    mk(svg, 'circle', { cx: xQ50, cy: yBar, r: 5, fill: row.color, stroke: 'oklch(0.16 0.035 250)', 'stroke-width': 1 });
    [xQ05, xQ95].forEach(x => mk(svg, 'line', { x1: x, x2: x, y1: yBar - 5, y2: yBar + 5, stroke: row.color, 'stroke-width': 1.5 }));

    if (row.groupStart) {
      mk(svg, 'line', { x1: padL - 30, x2: W - padR + 10, y1: startY + i * rowH, y2: startY + i * rowH, stroke: COL.ruleSoft, 'stroke-dasharray': '2 3', 'stroke-width': 1 });
    }
  });
}

// Mini quantile strip for tile cards
function quantileStrip(svg, s, opts) {
  const W = svg.viewBox.baseVal.width, H = svg.viewBox.baseVal.height;
  const padL = 8, padR = 8, y = H / 2 + 4;
  const { xLo, xHi, color, soft, p0, deterministic, fmt } = opts;
  const sx = v => padL + ((Math.max(xLo, Math.min(xHi, v)) - xLo) / (xHi - xLo)) * (W - padL - padR);

  mk(svg, 'line', { x1: padL, x2: W - padR, y1: y, y2: y, stroke: COL.ruleSoft, 'stroke-width': 1 });
  if (p0 != null && p0 >= xLo && p0 <= xHi) {
    mk(svg, 'line', { x1: sx(p0), x2: sx(p0), y1: y - 14, y2: y + 14, stroke: COL.cyan, 'stroke-dasharray': '2 2', 'stroke-width': 1.1, opacity: 0.8 });
  }
  if (deterministic) {
    mk(svg, 'path', { d: `M ${sx(s.q50)} ${y - 6} L ${sx(s.q50) + 6} ${y} L ${sx(s.q50)} ${y + 6} L ${sx(s.q50) - 6} ${y} Z`,
      fill: color, stroke: COL.paper, 'stroke-width': 0.7 });
  } else {
    mk(svg, 'line', { x1: sx(s.min), x2: sx(s.max), y1: y, y2: y, stroke: soft, 'stroke-width': 1.5, opacity: 0.5 });
    mk(svg, 'line', { x1: sx(s.q05), x2: sx(s.q95), y1: y, y2: y, stroke: color, 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.85 });
    [s.q05, s.q95].forEach(v => mk(svg, 'line', { x1: sx(v), x2: sx(v), y1: y - 5, y2: y + 5, stroke: color, 'stroke-width': 1.3 }));
    mk(svg, 'circle', { cx: sx(s.q50), cy: y, r: 4.5, fill: color, stroke: 'oklch(0.16 0.035 250)', 'stroke-width': 1 });
  }
  txt(svg, padL, H - 3, fmt(xLo), { size: 8.5, fill: COL.mute2 });
  txt(svg, W - padR, H - 3, fmt(xHi), { size: 8.5, fill: COL.mute2, anchor: 'end' });
}

function createFieldOverlays() {
  const overlay = document.getElementById('field-overlay');
  if (!overlay) return;
  overlay.innerHTML = '';
  const points = [
    {
      id: 'north',
      markerTop: '4%', markerLeft: '50%',
      calloutTop: '10%', calloutLeft: '58%',
      text: 'Die Pole heizen sich viel schneller auf als der Rest der Erde — das nennt man Polar-Amplifikation. Schmilzt das helle Eis, kommt darunter dunkler Boden oder dunkles Wasser zum Vorschein, das mehr Sonne schluckt und sich weiter aufheizt (Eis-Albedo-Rückkopplung).'
    },
    {
      id: 'south',
      markerTop: '92%', markerLeft: '50%',
      calloutTop: '86%', calloutLeft: '58%',
      text: 'Auch hier am Pol: viel stärkere Erwärmung als im globalen Mittel (Polar-Amplifikation).'
    },
    {
      id: 'europe',
      markerTop: '30%', markerLeft: '50%',
      calloutTop: '38%', calloutLeft: '58%',
      text: 'Über Land erwärmt es sich schneller als über dem trägen Ozean daneben — deshalb zeigt die Karte über Kontinenten oft kräftigere Farben als über offenem Meer.'
    }
  ];
  points.forEach(pt => {
    const marker = document.createElement('div');
    marker.className = 'didaktik-marker';
    marker.style.cssText = `position:absolute; top:${pt.markerTop}; left:${pt.markerLeft}; transform: translate(-50%,-50%);`;
    overlay.appendChild(marker);
    const callout = document.createElement('div');
    callout.className = 'didaktik-callout';
    callout.style.cssText = `position:absolute; top:${pt.calloutTop}; left:${pt.calloutLeft};`;
    callout.textContent = pt.text;
    overlay.appendChild(callout);
  });
}

// CO2 curve
function drawCO2Curve(svg, samples, refCO2) {
  const W = svg.viewBox.baseVal.width, H = svg.viewBox.baseVal.height;
  const padL = 66, padR = 230, padT = 36, padB = 58;

  // Group by CO2_s_p2, collect points
  const groups = {};
  const co2Set = new Set();
  samples.forEach(s => {
    const co2 = +s.parameters.CO2_VALUE;
    const co2s = String(s.parameters.CO2_SCALING); // 5.35 Myhre, 3.93 AR6-ERF, 3.99 Etminan
    const tg = +s.outputs.global_mean_temperature;
    co2Set.add(co2);
    if (!groups[co2s]) groups[co2s] = [];
    groups[co2s].push({ co2, tg });
  });
  const sortedCO2 = [...co2Set].sort((a, b) => a - b);
  const allTG = samples.map(s => +s.outputs.global_mean_temperature);
  let yLo = Math.min(...allTG) - 0.5, yHi = Math.max(...allTG) + 0.5;
  yLo = Math.floor(yLo); yHi = Math.ceil(yHi);
  const xLo = Math.min(...sortedCO2) - 30, xHi = Math.max(...sortedCO2) + 30;

  const sx = v => padL + ((v - xLo) / (xHi - xLo)) * (W - padL - padR);
  const sy = v => padT + (1 - (v - yLo) / (yHi - yLo)) * (H - padT - padB);

  // grid
  for (let T = yLo; T <= yHi; T++) {
    const y = sy(T);
    mk(svg, 'line', { x1: padL, x2: W - padR, y1: y, y2: y, stroke: COL.ruleSoft, 'stroke-dasharray': '1 3' });
    txt(svg, padL - 8, y + 3, T.toFixed(0) + '°C', { anchor: 'end', size: 10 });
  }
  sortedCO2.forEach(c => {
    const x = sx(c);
    mk(svg, 'line', { x1: x, x2: x, y1: padT, y2: H - padB, stroke: COL.ruleSoft, 'stroke-dasharray': '1 3' });
    txt(svg, x, H - padB + 16, c + '', { anchor: 'middle', size: 10, fill: c === refCO2 ? COL.cyan : COL.mute });
  });
  mk(svg, 'line', { x1: padL, x2: W - padR, y1: H - padB, y2: H - padB, stroke: COL.rule });
  mk(svg, 'line', { x1: padL, x2: padL, y1: padT, y2: H - padB, stroke: COL.rule });

  if (refCO2) {
    const xr = sx(refCO2);
    mk(svg, 'line', { x1: xr, x2: xr, y1: padT, y2: H - padB, stroke: COL.cyan, 'stroke-dasharray': '4 3', 'stroke-width': 1.3, opacity: 0.7 });
    txt(svg, xr, padT - 8, `CO₂ = CO₂_ref (${refCO2})`, { anchor: 'middle', size: 9.5, fill: COL.cyan });
  }

  const colors = { '5.35': COL.ember, '3.93': COL.cyan, '3.99': COL.mint };
  const labels = { '5.35': '5.35 · Myhre 1998', '3.93': '3.93 · AR6-ERF', '3.99': '3.99 · Etminan 2016' };
  let legY = padT + 10;
  Object.keys(groups).forEach(key => {
    const pts = groups[key].sort((a, b) => a.co2 - b.co2);
    const color = colors[key] || COL.ember;
    let d = '';
    pts.forEach((p, i) => { d += (i === 0 ? 'M' : ' L') + ' ' + sx(p.co2).toFixed(1) + ' ' + sy(p.tg).toFixed(1); });
    mk(svg, 'path', { d, fill: 'none', stroke: color, 'stroke-width': 2.2 });
    pts.forEach(p => mk(svg, 'circle', { cx: sx(p.co2), cy: sy(p.tg), r: 3, fill: color }));
    // legend
    mk(svg, 'line', { x1: W - padR + 14, x2: W - padR + 36, y1: legY, y2: legY, stroke: color, 'stroke-width': 2.4 });
    txt(svg, W - padR + 42, legY + 4, labels[key], { size: 10.5, fill: COL.paper2, font: 'IBM Plex Sans' });
    legY += 22;
  });
  txt(svg, (padL + W - padR) / 2, H - 6, 'CO₂-Konzentration · ppm', { anchor: 'middle', size: 10.5, fill: COL.mute2, font: 'IBM Plex Sans' });
  const yt = mk(svg, 'text', { x: 18, y: (padT + H - padB) / 2, 'font-family': 'IBM Plex Sans', 'font-size': 10.5, fill: COL.mute2, 'text-anchor': 'middle', transform: `rotate(-90 18 ${(padT + H - padB) / 2})` });
  yt.textContent = 'T_glob · °C';
}

// Sensitivity ranking
function renderSens(container, rows, fallbackNote) {
  if (!container) return;
  container.innerHTML = '';
  if (!rows || rows.length === 0) {
    if (fallbackNote) {
      const note = document.createElement('div');
      note.className = 'warn-strip';
      note.innerHTML = `<div class="icon">ℹ</div><p class="t">${fallbackNote}</p>`;
      container.appendChild(note);
    }
    return;
  }
  const maxAbs = Math.max(...rows.map(r => Math.abs(r.coef)));
  rows.forEach(r => {
    const row = document.createElement('div');
    row.className = 'rkrow';
    const w = (Math.abs(r.coef) / maxAbs) * 100;
    const val = (r.coef >= 0 ? '+' : '−') + Math.abs(r.coef).toPrecision(3);
    row.innerHTML = `
      <div class="rkk"><span class="rks">${r.symbol}</span><span class="rkn">${r.name}</span></div>
      <div class="rkbar"><div class="rkfill ${r.kind || ''}" style="width:${Math.max(1.5, w).toFixed(1)}%"></div></div>
      <span class="rkv">${val}</span>`;
    container.appendChild(row);
  });
}

// Out-of-Sample-Validierungs-Panel. Liest AUSSCHLIESSLICH aus dem Export-Feld
// manifest.validation (real nur fuer M2_P1_broad / LHS-100) — keine fest
// verdrahteten Zahlen. Fehlt das Feld, wird ehrlich "nicht verfuegbar" gezeigt.
function renderValidation(elId, manifestId, validation) {
  const el = document.getElementById(elId);
  if (!el) return;
  el.innerHTML = '';
  if (!validation || !Array.isArray(validation.targets) || validation.targets.length === 0) {
    const note = document.createElement('div');
    note.className = 'warn-strip';
    note.innerHTML = `<div class="icon">ℹ</div><p class="t">Out-of-Sample-Validierung für ${manifestId} nicht verfügbar.</p>`;
    el.appendChild(note);
    return;
  }
  const tl = {
    global_mean_temperature: 'T_glob', delta_temperature: 'ΔT_glob',
    equator_to_pole_gradient: 'Äq→Pol', spatial_variance: 'σ²', polar_amplification: 'PA',
  };
  const r2 = v => (typeof v === 'number' && Number.isFinite(v)) ? v.toFixed(4) : '—';
  const t0 = validation.targets[0] || {};
  const cap = `${String(validation.design || '').toUpperCase()} · ${validation.n_samples} Läufe · ${t0.n_train ?? '—'} Train / ${t0.n_test ?? '—'} Test · ${validation.k_folds}-fach-CV`;
  const thR = 'text-align:right;padding:6px 10px;border-bottom:1px solid var(--line);color:var(--paper-2);font-weight:600;';
  const thL = thR.replace('right', 'left');
  const tdR = 'text-align:right;padding:6px 10px;border-bottom:1px solid var(--line);font-variant-numeric:tabular-nums;';
  const tdL = tdR.replace('right', 'left') + 'color:var(--paper);';
  let html = `<div style="font:13px/1.4 var(--mono,monospace);color:var(--paper-2);margin-bottom:10px;">${cap}</div>`;
  html += `<table style="width:100%;border-collapse:collapse;font-size:14px;"><thead><tr>`
    + `<th style="${thL}">Ziel</th><th style="${thR}">r²_train</th><th style="${thR}">r²_test</th><th style="${thR}">k-fold-Mittel</th>`
    + `</tr></thead><tbody>`;
  validation.targets.forEach(t => {
    html += `<tr><td style="${tdL}">${tl[t.target] || t.target}</td>`
      + `<td style="${tdR}">${r2(t.r2_train)}</td>`
      + `<td style="${tdR}color:var(--ember);font-weight:600;">${r2(t.r2_test)}</td>`
      + `<td style="${tdR}">${r2(t.kfold_r2_mean)}</td></tr>`;
  });
  html += `</tbody></table>`;
  el.innerHTML = html;
}

// Provenienz-Zeile aus dem run_manifest — Reproduzierbarkeit auf Manifest-Ebene
// (seed · Generierungsdatum · Quell-Bundles bzw. Transport-Modus). Feldnamen
// unterscheiden sich je Modell; wir zeigen nur, was wirklich vorliegt.
function provenanceLine(rm) {
  if (!rm) return '';
  const parts = [];
  if (rm.seed != null) parts.push(`seed ${rm.seed}`);
  const ts = String(rm.start_timestamp_iso || rm.generated_at_iso || '').slice(0, 10);
  if (ts) parts.push(ts);
  let src = '';
  if (rm.bundle_ids && typeof rm.bundle_ids === 'object' && !Array.isArray(rm.bundle_ids)) {
    src = [...new Set(Object.values(rm.bundle_ids))].join(', ');
  } else if (Array.isArray(rm.bundle_ids)) {
    src = rm.bundle_ids.join(', ');
  } else if (rm.transport_mode) {
    src = String(rm.transport_mode).replace(/^transport_/, '');
  }
  if (src) parts.push(src);
  return parts.join(' · ');
}

// ---------------------------------------------------------------------------
// Manifest tile (per-manifest summary card).
// Caller: renderTile(container, m, stats, p0Stats) — stats are the short-keyed
// summary quantiles (dT, sv, pa, …) prepared in init(); p0Stats is the P0 anchor.
// ---------------------------------------------------------------------------
function renderTile(container, m, stats, p0Stats) {
  const space = m.space;
  const klass = klassForManifest(m);
  const color = klassColor[klass] || COL.ember;
  const dT = (stats && stats.dT) || {};
  const sv = (stats && stats.sv) || {};
  const pa = (stats && stats.pa) || {};
  const n = (stats && stats.n) || (m.samples ? m.samples.length : 0);
  const f = (v, d) => (v != null && isFinite(v)) ? v.toFixed(d) : '—';
  const det = n <= 1 || (dT.min != null && dT.max != null && Math.abs(dT.max - dT.min) < 1e-9);

  const tile = document.createElement('div');
  tile.className = 'tile ' + klass;
  tile.innerHTML = `
    <div class="top">
      <div class="id-block">
        <div class="id">${m.manifest_id}</div>
        <div class="title">${m.variant || m.manifest_id}</div>
      </div>
      <div class="tag">${spaceTag(space)}</div>
    </div>
    <div class="stats">
      <div><div class="k">ΔT · q50</div><div class="v">${f(dT.q50, 2)}<span class="u">K</span></div></div>
      <div><div class="k">σ² · q50</div><div class="v" style="font-size:18px;">${f(sv.q50, 0)}<span class="u">K²</span></div></div>
      <div><div class="k">Polar-Ampl. · q50</div><div class="v" style="font-size:18px;">${f(pa.q50, 1)}<span class="u">×</span></div></div>
    </div>
    <svg class="hist" viewBox="0 0 480 70" style="width:100%;display:block;"></svg>
    <div class="miniLegend">
      <span>n = <b>${n}</b></span>
      <span>space · <b>${space}</b></span>
    </div>
    <div class="prov">${provenanceLine(m.run_manifest)}</div>`;
  container.appendChild(tile);

  // ΔT quantile strip — self-scaled to the manifest's own range so it never clips.
  const svg = tile.querySelector('svg.hist');
  if (svg && dT.q50 != null) {
    const lo = dT.min != null ? dT.min : dT.q05;
    const hi = dT.max != null ? dT.max : dT.q95;
    const pad = ((hi - lo) * 0.12) || 0.5;
    const p0Ref = (p0Stats && p0Stats.dT) ? p0Stats.dT.q50 : null;
    quantileStrip(svg, dT, {
      xLo: lo - pad, xHi: hi + pad, color, soft: 'oklch(0.45 0.10 250)',
      p0: p0Ref, deterministic: det, fmt: v => v.toFixed(1) + ' K'
    });
  }
}

// Field viewer
async function setupFieldViewer() {
  const select = document.getElementById('field-select');
  const img = document.getElementById('field-hero');
  const canvas = document.getElementById('field-canvas');
  const caption = document.getElementById('field-caption');
  let fieldReading = null;
  if (!select || !img || !canvas) return;
  try {
    const resp = await fetch('/fields/index.json');
    if (!resp.ok) throw new Error('index not found');
    const index = await resp.json();
    const m2Fields = index.filter(e => e.model === 'M2');
    if (m2Fields.length === 0) return;
    m2Fields.forEach((field, i) => {
      const opt = document.createElement('option');
      opt.value = i;
      opt.textContent = `${field.manifest_id} · sample ${field.sample}`;
      select.appendChild(opt);
    });
    select.selectedIndex = 0;
    if (caption) {
      fieldReading = document.createElement('details');
      fieldReading.className = 'lesehilfe';
      fieldReading.innerHTML = '<summary>So liest du diesen Plot</summary><div class="reading-help-content"></div>';
      caption.insertAdjacentElement('afterend', fieldReading);
    }
    await loadField(m2Fields[0]);
    // Didaktik overlays for simple mode
    createFieldOverlays();
    select.addEventListener('change', async () => {
      const idx = select.selectedIndex;
      if (idx >= 0) await loadField(m2Fields[idx]);
    });
  } catch (e) {
    console.warn('Field viewer failed', e);
  }

  async function loadField(field) {
    // update image
    img.src = field.png.startsWith('frontend\\') ? '/' + field.png.replace('frontend\\', '').replace(/\\/g, '/') : field.png;
    // fetch JSON
    const jsonUrl = field.json.startsWith('frontend\\') ? '/' + field.json.replace('frontend\\', '').replace(/\\/g, '/') : field.json;
    const resp = await fetch(jsonUrl);
    if (!resp.ok) return;
    const data = await resp.json();
    // render on canvas
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const { lat, lon, T, tmin, tmax } = data;
    const nLat = lat.length, nLon = lon.length;
    const cellW = w / nLon, cellH = h / nLat;
    // build gradient lookup if not cached
    if (!loadField.gradientCache) {
      const gc = document.createElement('canvas');
      gc.width = 256; gc.height = 1;
      const gctx = gc.getContext('2d');
      const grad = gctx.createLinearGradient(0, 0, 256, 0);
      grad.addColorStop(0, 'oklch(0.78 0.13 220)');   // cyan (cold)
      grad.addColorStop(0.5, 'oklch(0.96 0.015 80)'); // paper (mid)
      grad.addColorStop(1, 'oklch(0.72 0.18 50)');     // ember (hot)
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, 256, 1);
      loadField.gradientCache = gctx.getImageData(0, 0, 256, 1).data;
    }
    const gradData = loadField.gradientCache;
    for (let j = 0; j < nLat; j++) {
      for (let i = 0; i < nLon; i++) {
        const val = T[j][i];
        const t = Math.max(0, Math.min(1, (val - tmin) / (tmax - tmin)));
        const idx = Math.floor(t * 255) * 4;
        ctx.fillStyle = `rgb(${gradData[idx]},${gradData[idx+1]},${gradData[idx+2]})`;
        ctx.fillRect(i * cellW, j * cellH, cellW, cellH);
      }
    }
    if (caption) caption.textContent = `${field.manifest_id} · sample ${field.sample} · ${data.unit || 'K'}`;
    if (fieldReading) {
      fieldReading.querySelector('.reading-help-content').innerHTML = getReadingHelp('field2d', { manifestId: field.manifest_id, target: 'Temperatur', unit: data.unit || 'K' });
    }
  }
}

// Grid dots animation
function setupGridDots() {
  document.querySelectorAll('[data-dots]').forEach(box => {
    const n = +box.getAttribute('data-dots');
    for (let i = 0; i < n; i++) {
      const d = document.createElement('div'); d.className = 'd'; box.appendChild(d);
    }
  });
}

// Main
async function init() {
  initBackground();
  initNav();
  const model = await getModel('M2');
  if (!model) { console.error('M2 model not found'); return; }

  const spaces = model.parameter_spaces || {};
  const spaceOrder = ['P0', 'P1', 'P2'];
  const allManifests = [];
  spaceOrder.forEach(sid => {
    const space = spaces[sid];
    if (space && space.manifests) {
      space.manifests.forEach(m => {
        allManifests.push({ ...m, space: sid });
      });
    }
  });

  // Update run info
  const totalSamples = allManifests.reduce((sum, m) => sum + (m.samples ? m.samples.length : 0), 0);
  document.getElementById('hero-manifest-count').textContent = allManifests.length;
  document.getElementById('runinfo-manifests').textContent = allManifests.length;
  document.getElementById('runinfo-samples').textContent = totalSamples;

  // Build stats per manifest
  const manifestMap = {};
  allManifests.forEach(m => {
    const samples = m.samples || [];
    let stats = {};
    if (m.summary_statistics) {
      stats = m.summary_statistics;
      stats.n = samples.length || stats.n || 0;
    } else if (samples.length > 0) {
      const out = {};
      samples.forEach(s => {
        for (const [key, outKey] of Object.entries(OUTPUT_KEYS)) {
          if (!out[key]) out[key] = [];
          out[key].push(+s.outputs[outKey]);
        }
      });
      for (const [key, arr] of Object.entries(out)) {
        stats[key] = computeStats(arr);
      }
      stats.n = samples.length;
    }
    // M2 outputs are already in °C – no conversion applied.
    manifestMap[m.manifest_id] = { manifest: m, stats };
  });

  const p0Stats = manifestMap['M2_P0']?.stats;

  // Forest rows helper
  const buildForestRows = (metric, clampLo, clampHi) => {
    return allManifests.map((m, idx) => {
      const entry = manifestMap[m.manifest_id];
      if (!entry) return null;
      const s = entry.stats[metric];
      if (!s) return null;
      const prev = idx > 0 ? allManifests[idx - 1] : null;
      const cl = v => (clampLo != null ? Math.max(clampLo, Math.min(clampHi, v)) : v);
      const color = klassColor[m.klass || klassForManifest(m)] || COL.ember;
      return {
        id: m.manifest_id,
        label: m.manifest_id,
        sublabel: m.title || '',
        q05: cl(s.q05), q50: cl(s.q50), q95: cl(s.q95),
        n: s.n || entry.stats.n,
        color,
        min: s.min != null ? cl(s.min) : undefined,
        max: s.max != null ? cl(s.max) : undefined,
        groupStart: prev && prev.space !== m.space
      };
    }).filter(Boolean);
  };

  // Draw forests
  const svgDT = document.getElementById('forest-dT');
  if (svgDT) {
    forest(svgDT, buildForestRows('dT'), { xLo: -3, xHi: 4, xTicks: 7, xLabel: 'ΔT_glob · K', p0: p0Stats?.dT.q50, xFmt: v => v.toFixed(2) });
    svgDT.insertAdjacentHTML('afterend', `<details class="lesehilfe"><summary>So liest du diesen Plot</summary>${getReadingHelp('forest', { target: 'delta_temperature', unit: 'K' })}</details>`);
  }

  // Absoluter T_glob-Forest (°C) — dieselbe Information wie ΔT_glob, nur als Niveau.
  const svgGmt = document.getElementById('forest-gmt');
  if (svgGmt) {
    forest(svgGmt, buildForestRows('gmt'), { xLo: 10, xHi: 17, xTicks: 8, xLabel: 'T_glob · °C (absolut)', p0: p0Stats?.gmt?.q50, xFmt: v => v.toFixed(1) });
    svgGmt.insertAdjacentHTML('afterend', `<details class="lesehilfe"><summary>So liest du diesen Plot</summary>${getReadingHelp('forest', { target: 'global_mean_temperature', unit: '°C' })}</details>`);
  }

  const svgSV = document.getElementById('forest-sv');
  if (svgSV) {
    forest(svgSV, buildForestRows('sv'), { xLo: 260, xHi: 450, xTicks: 6, xFmt: v => v.toFixed(0), xLabel: 'Räumliche Varianz σ² · K²', p0: p0Stats?.sv.q50 });
    svgSV.insertAdjacentHTML('afterend', `<details class="lesehilfe"><summary>So liest du diesen Plot</summary>${getReadingHelp('forest', { target: 'spatial_variance', unit: 'K²' })}</details>`);
  }

  const svgGrad = document.getElementById('forest-grad');
  if (svgGrad) {
    forest(svgGrad, buildForestRows('grad'), { xLo: 44, xHi: 58, xTicks: 7, xFmt: v => v.toFixed(0), xLabel: 'Äquator → Pol · Temperaturdifferenz · K', p0: p0Stats?.grad.q50 });
    svgGrad.insertAdjacentHTML('afterend', `<details class="lesehilfe"><summary>So liest du diesen Plot</summary>${getReadingHelp('forest', { target: 'equator_to_pole_gradient', unit: 'K' })}</details>`);
  }

  const svgPA = document.getElementById('forest-pa');
  if (svgPA) {
    forest(svgPA, buildForestRows('pa', -60, 100), { xLo: -60, xHi: 100, xTicks: 8, xFmt: v => v.toFixed(0), xLabel: 'Polar-Amplifikation · ΔT_pol / ΔT_glob', p0: p0Stats?.pa.q50 });
    svgPA.insertAdjacentHTML('afterend', `<details class="lesehilfe"><summary>So liest du diesen Plot</summary>${getReadingHelp('forest', { target: 'polar_amplification', unit: '' })}</details>`);
  }

  // Render tiles
  const p0 = manifestMap['M2_P0']?.stats;
  const tileP0 = document.getElementById('tiles-p0');
  const tileP1 = document.getElementById('tiles-p1');
  const tileP2 = document.getElementById('tiles-p2');
  allManifests.forEach(m => {
    const entry = manifestMap[m.manifest_id];
    if (!entry || !entry.stats) return;
    const cont = m.space === 'P0' ? tileP0 : m.space === 'P1' ? tileP1 : tileP2;
    if (cont) renderTile(cont, m, entry.stats, p0 || entry.stats);
  });

  // CO2 curve
  const co2Manifest = allManifests.find(m => m.manifest_id === 'M2_P2_co2_response');
  if (co2Manifest && co2Manifest.samples) {
    const svgCO2 = document.getElementById('co2-curve');
    if (svgCO2) {
      const refCO2 = 315; // CO2_ref
      drawCO2Curve(svgCO2, co2Manifest.samples, refCO2);
      // fill table
      const tbody = document.getElementById('co2-tbody');
      if (tbody) {
        const groups = {};
        const co2Set = new Set();
        co2Manifest.samples.forEach(s => {
          const co2 = +s.parameters.CO2_VALUE;
          const co2s = String(s.parameters.CO2_SCALING);
          const tg = +s.outputs.global_mean_temperature;
          co2Set.add(co2);
          if (!groups[co2s]) groups[co2s] = {};
          groups[co2s][co2] = tg;
        });
        const sortedCO2 = [...co2Set].sort((a, b) => a - b);
        const seriesKeys = Object.keys(groups).sort();
        tbody.innerHTML = sortedCO2.map(co2 => {
          const isRef = co2 === refCO2;
          const rowClass = isRef ? ' class="ref"' : '';
          const cells = seriesKeys.map(k => groups[k][co2] ? groups[k][co2].toFixed(3) : '—').join('</td><td>');
          return `<tr${rowClass}><td>${co2}${isRef ? ' = CO₂_ref' : ''}</td><td>${cells}</td></tr>`;
        }).join('');
      }
    }
  }

  // Sensitivity — ranking is per target; pro Target stehen die Features in .features.
  const rankRows = (ranking, target) => {
    if (!Array.isArray(ranking) || ranking.length === 0) return null;
    const rk = ranking.find(r => r.target === target) || ranking[0];
    return (rk.features || []).map(f => ({ symbol: f.name.split('_')[0], name: f.name, coef: f.coef, kind: '' }));
  };
  const TARGET_LABEL = {
    global_mean_temperature: 'T_glob', delta_temperature: 'ΔT_glob',
    equator_to_pole_gradient: 'Äq→Pol', spatial_variance: 'σ²',
  };
  const TARGET_ORDER = ['global_mean_temperature', 'delta_temperature', 'equator_to_pole_gradient', 'spatial_variance'];

  // Ranking-Sektion mit Target-Umschaltung. Die handgeschriebene Prosa beschreibt
  // T_glob; für andere Targets blenden wir sie aus und zeigen eine rein datengetriebene
  // Kurzzeile (stärkster Hebel + Koeffizient), damit nichts inhaltlich falsch wird.
  function setupRanking(rankId, manifestId, ranking) {
    const rankEl = document.getElementById(rankId);
    if (!rankEl) return;
    if (!Array.isArray(ranking) || ranking.length === 0) {
      renderSens(rankEl, null, `Sensitivität für ${manifestId} nicht verfügbar.`);
      return;
    }
    const block = rankEl.closest('.sens-block');
    const tabsEl = block && block.querySelector('.target-tabs');
    const tgtNameEl = block && block.querySelector('.tgt-name');
    const richProse = block && block.querySelector('.rich-prose');
    const genericEl = block && block.querySelector('.generic-caption');
    const targets = TARGET_ORDER.filter(t => ranking.some(r => r.target === t));
    const list = targets.length ? targets : ranking.map(r => r.target);

    const select = target => {
      const rows = rankRows(ranking, target);
      renderSens(rankEl, rows, `Sensitivität für ${manifestId} nicht verfügbar.`);
      if (tgtNameEl) tgtNameEl.textContent = TARGET_LABEL[target] || target;
      const isGlobal = target === 'global_mean_temperature';
      if (richProse) richProse.style.display = isGlobal ? '' : 'none';
      if (genericEl) {
        if (isGlobal || !rows || !rows.length) {
          genericEl.hidden = true;
        } else {
          const drv = rows.reduce((a, b) => Math.abs(a.coef) > Math.abs(b.coef) ? a : b);
          const coef = (drv.coef >= 0 ? '+' : '−') + Math.abs(drv.coef).toPrecision(3);
          genericEl.hidden = false;
          genericEl.innerHTML = `Ridge-Koeffizienten für <b>${TARGET_LABEL[target] || target}</b> · stärkster Hebel <em>${drv.name}</em> (${coef}). Reine Datenansicht, ohne ausformulierte Interpretation.`;
        }
      }
      if (tabsEl) tabsEl.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.target === target));
    };

    if (tabsEl) {
      tabsEl.innerHTML = '';
      list.forEach(t => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'tgt-tab';
        b.dataset.target = t;
        b.textContent = TARGET_LABEL[t] || t;
        b.addEventListener('click', () => select(t));
        tabsEl.appendChild(b);
      });
    }
    const initial = list.includes('global_mean_temperature') ? 'global_mean_temperature' : list[0];
    select(initial);

    // Lesehilfe (einmalig, bezieht sich auf die Default-Ansicht).
    const rows0 = rankRows(ranking, initial);
    if (rows0 && rows0.length) {
      const driver = rows0.reduce((a, b) => Math.abs(a.coef) > Math.abs(b.coef) ? a : b).name;
      rankEl.insertAdjacentHTML('afterend', `<details class="lesehilfe"><summary>So liest du diesen Plot</summary>${getReadingHelp('ranking', { manifestId, target: initial, driver })}</details>`);
    }
  }

  setupRanking('rank-p1broad', 'M2_P1_broad', manifestMap['M2_P1_broad']?.manifest?.sensitivity?.ranking);
  setupRanking('rank-co2', 'M2_P2_co2_response', manifestMap['M2_P2_co2_response']?.manifest?.sensitivity?.ranking);

  // Out-of-Sample-Validierung (real nur fuer M2_P1_broad). Liest manifest.validation.
  const validationP1broad = manifestMap['M2_P1_broad']?.manifest?.validation;
  renderValidation('validation-p1broad', 'M2_P1_broad', validationP1broad);
  const valEl = document.getElementById('validation-p1broad');
  if (valEl && validationP1broad) {
    valEl.insertAdjacentHTML('afterend', `<details class="lesehilfe"><summary>So liest du diesen Plot</summary>${getReadingHelp('validation', { manifestId: 'M2_P1_broad' })}</details>`);
  }

  // ----------------------------------------------------------------
  // MC-Scatter
  // ----------------------------------------------------------------
  async function addScatters() {
    // Scatter 1: CO2_VALUE vs global_mean_temperature (M2_P2_co2_response)
    const mCo2 = await getManifest('M2', 'P2', 'M2_P2_co2_response');
    if (mCo2) {
      const { xs, ys } = sampleArrays(mCo2, 'CO2_VALUE', 'global_mean_temperature');
      if (xs.length) {
        let svgCo2 = document.getElementById('scatter-co2');
        let sectionCo2 = null;
        if (!svgCo2) {
          // create section and SVG
          sectionCo2 = document.createElement('section');
          sectionCo2.className = 'tiles-section';
          sectionCo2.innerHTML = '<h2 class="tiles-title">MC-Scatter: CO₂ vs T_glob</h2><p class="trunc-note">Streu-Plots nutzen den exportierten Sample-Auszug (max. 300 je Manifest); die Forest- und Quantil-Statistik oben stammt aus dem vollständigen Lauf (n).</p>';
          svgCo2 = document.createElementNS(NS, 'svg');
          svgCo2.setAttribute('id', 'scatter-co2');
          svgCo2.setAttribute('viewBox', '0 0 800 460');
          svgCo2.classList.add('scatter');
          sectionCo2.appendChild(svgCo2);
          const main = document.querySelector('main') || document.body;
          main.appendChild(sectionCo2);
        }
        // compute correlation
        let corrCO2;
        {
          const n = xs.length;
          if (n < 2) corrCO2 = undefined;
          else {
            let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
            for (let i = 0; i < n; i++) { sumX += xs[i]; sumY += ys[i]; sumXY += xs[i] * ys[i]; sumX2 += xs[i] * xs[i]; sumY2 += ys[i] * ys[i]; }
            const num = n * sumXY - sumX * sumY;
            const den = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
            corrCO2 = den === 0 ? undefined : num / den;
          }
        }
        scatter(svgCo2, xs, ys, {
          xLabel: 'CO₂ [ppm]',
          yLabel: 'T_glob [°C]',
          color: COL.ember,
          title: 'M2_P2_co2_response: CO₂-Antwort',
          corr: corrCO2,
          maxPoints: 300
        });
        // insert reading help
        const details = document.createElement('details');
        details.className = 'lesehilfe';
        details.innerHTML = `<summary>So liest du diesen Plot</summary>${getReadingHelp('scatter', { manifestId: mCo2.manifest_id, driver: 'CO2_VALUE', target: 'global_mean_temperature', corr: corrCO2 })}`;
        if (sectionCo2) sectionCo2.appendChild(details);
        else if (svgCo2.parentNode) svgCo2.parentNode.insertBefore(details, svgCo2.nextSibling);
      }
    }

    // Scatter 2: B_damping_p1 vs delta_temperature (M2_P1_broad)
    const mP1b = await getManifest('M2', 'P1', 'M2_P1_broad');
    if (mP1b) {
      const { xs, ys } = sampleArrays(mP1b, 'B_damping_p1', 'delta_temperature');
      if (xs.length) {
        let svgBroad = document.getElementById('scatter-broad');
        let sectionBroad = null;
        if (!svgBroad) {
          sectionBroad = document.createElement('section');
          sectionBroad.className = 'tiles-section';
          sectionBroad.innerHTML = '<h2 class="tiles-title">MC-Scatter: B_damping vs ΔT</h2>';
          svgBroad = document.createElementNS(NS, 'svg');
          svgBroad.setAttribute('id', 'scatter-broad');
          svgBroad.setAttribute('viewBox', '0 0 800 460');
          svgBroad.classList.add('scatter');
          sectionBroad.appendChild(svgBroad);
          const main = document.querySelector('main') || document.body;
          main.appendChild(sectionBroad);
        }
        // compute correlation
        let corrBroad;
        {
          const n = xs.length;
          if (n < 2) corrBroad = undefined;
          else {
            let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
            for (let i = 0; i < n; i++) { sumX += xs[i]; sumY += ys[i]; sumXY += xs[i] * ys[i]; sumX2 += xs[i] * xs[i]; sumY2 += ys[i] * ys[i]; }
            const num = n * sumXY - sumX * sumY;
            const den = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
            corrBroad = den === 0 ? undefined : num / den;
          }
        }
        scatter(svgBroad, xs, ys, {
          xLabel: 'B_damping [‑]',
          yLabel: 'ΔT [K]',
          color: COL.cyan,
          title: 'M2_P1_broad: Dämpfung vs Erwärmung',
          corr: corrBroad,
          maxPoints: 500
        });
        // insert reading help
        const details = document.createElement('details');
        details.className = 'lesehilfe';
        details.innerHTML = `<summary>So liest du diesen Plot</summary>${getReadingHelp('scatter', { manifestId: mP1b.manifest_id, driver: 'B_damping_p1', target: 'delta_temperature', corr: corrBroad })}`;
        if (sectionBroad) sectionBroad.appendChild(details);
        else if (svgBroad.parentNode) svgBroad.parentNode.insertBefore(details, svgBroad.nextSibling);
      }
    }
  }
  try {
    await addScatters();
  } catch (e) {
    console.warn('Scatter plots failed', e);
  }

  // ----------------------------------------------------------------
  // Interpretations-Prosa (Lesart) pro Parameterraum
  // ----------------------------------------------------------------
  function addProse() {
    const p0Data = manifestMap['M2_P0']?.stats;
    const p1Data = manifestMap['M2_P1']?.stats;
    const p1BroadData = manifestMap['M2_P1_broad']?.stats;
    const p2Data = manifestMap['M2_P2']?.stats;
    const p2CO2Data = manifestMap['M2_P2_co2_response']?.stats;

    const fmt = (v, d=1) => (v != null ? v.toFixed(d) : '–');

    const p0Text = `
      <p><strong>M2_P0 (Referenz-Punkt)</strong>: Der nulldimensionale Ausgangspunkt liefert eine globale Mitteltemperatur 
      T_glob ≈ ${fmt(p0Data?.Tg?.q50)} °C (Median) mit einer Unsicherheit ±0 °C (deterministisch). 
      Die Temperaturanomalie ΔT beträgt ${fmt(p0Data?.dT?.q50)} K. Dieser Wert dient als Anker für alle weiteren M2-Manifeste.</p>
    `;

    const p1Text = `
      <p><strong>M2_P1 und M2_P1_broad</strong>: Der volle 1D-TransEBM-Parameterscan offenbart die dominierende Rolle des 
      Klima-Dämpfungsparameters B_damping. Das Surrogat-Modell (Ridge, r² ≈ 0.998 in M2_P1_broad) zeigt B_damping 
      als stärksten Treiber der globalen Erwärmung. M2_P1 selbst ist degeneriert (alle Samples identisch), 
      da CO₂_SCALING bei CO₂=CO₂_ref nicht wirkt. Die eigentliche Sensitivität wird durch M2_P1_broad aufgelöst. 
      Die räumliche Varianz σ² variiert dort zwischen ${fmt(p1BroadData?.sv?.q05, 0)} und ${fmt(p1BroadData?.sv?.q95, 0)} K² 
      (Median ${fmt(p1BroadData?.sv?.q50, 0)} K²).</p>
    `;

    const p2Text = `
      <p><strong>M2_P2 / M2_P2_co2_response</strong>: Der CO₂-Antwort-Scan zeigt die ausgeprägte Abhängigkeit der globalen 
      Temperatur von der CO₂-Konzentration. Für CO₂ ≈ 315 ppm (Referenz) liegt T_glob bei etwa 
      ${fmt(p2CO2Data?.Tg?.q50, 1)} °C (Median). Die Streuung der übrigen Parameter führt zu einem 
      ΔT-Intervall von ${fmt(p2Data?.dT?.q05, 1)} K … ${fmt(p2Data?.dT?.q95, 1)} K (Median ${fmt(p2Data?.dT?.q50, 1)} K). 
      Die Polar-Amplifikation kann Extremwerte annehmen (bis ${fmt(p2Data?.pa?.max, 1)}), insbesondere in strukturellen 
      Varianten wie M2_P2_ice_ebm. Die räumliche Varianz (σ²) ist das genuin zweidimensionale Diagnostikum und 
      erreicht Werte um ${fmt(p2Data?.sv?.q50, 0)} K² im Median.</p>
    `;

    // Inject after tile containers
    const inject = (containerId, html) => {
      const container = document.getElementById(containerId);
      if (container) {
        const div = document.createElement('div');
        div.className = 'lesart prose';
        div.innerHTML = html;
        container.parentNode.insertBefore(div, container.nextSibling);
      }
    };
    inject('tiles-p0', p0Text);
    inject('tiles-p1', p1Text);
    inject('tiles-p2', p2Text);
  }
  addProse();

  // Field viewer
  setupFieldViewer();

  // Grid dots
  setupGridDots();

  linkGlossaryTerms(document.getElementById('app') || document.body);
  initTooltips(document);
}

document.addEventListener('DOMContentLoaded', init);
