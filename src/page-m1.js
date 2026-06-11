// page-m1.js — renders the full M1 detail page driven by frontend_export.json
// and the individual sample field files listed in public/fields/index.json

import { loadExport, sampleArrays } from './data.js';
import { tornado, scatter } from './charts.js';
import { initNav } from './nav.js';
import { initBackground } from './background.js';
import { initTooltips } from './tooltip.js';
import { linkGlossaryTerms } from './glossary-linker.js';
import { getReadingHelp } from './lesehilfe-content.js';
import { initDidaktikMode, onModeChange, getMode } from './didaktik-mode.js';

// ---------------------------------------------------------------------------
// SVG helpers (mirror the project convention)
// ---------------------------------------------------------------------------
const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs, parent) {
  const el = document.createElementNS(SVG_NS, tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (parent) parent.appendChild(el);
  return el;
}

function svgText(parent, x, y, content, opts = {}) {
  const t = svgEl('text', {
    x, y,
    'font-family': opts.font || 'JetBrains Mono',
    'font-size': opts.size || 10,
    fill: opts.fill || 'oklch(0.65 0.025 240)',
    'text-anchor': opts.anchor || 'start',
  });
  t.textContent = content;
  if (parent) parent.appendChild(t);
  return t;
}

// ---------------------------------------------------------------------------
// Colour palette – must match the CSS :root block in m1.html
// ---------------------------------------------------------------------------
const C = {
  paper:  'oklch(0.96 0.015 80)',
  paper2: 'oklch(0.82 0.020 80)',
  mute:   'oklch(0.65 0.025 240)',
  mute2:  'oklch(0.50 0.030 240)',
  rule:   'oklch(0.36 0.04 250)',
  ruleSoft:'oklch(0.30 0.035 250 / 0.5)',
  ember:  'oklch(0.72 0.18 50)',
  ember2: 'oklch(0.58 0.20 30)',
  cyan:   'oklch(0.78 0.13 220)',
  mint:   'oklch(0.80 0.10 160)',
  violet: 'oklch(0.66 0.16 290)',
  rose:   'oklch(0.74 0.19 355)',
};

// ---------------------------------------------------------------------------
// Manifest classification (colour by parameter space + structural flag)
// ---------------------------------------------------------------------------
function manifestKlass(manifestId) {
  if (/budyko|sellers|aerosol|hard_ice|snow3|variable_d/i.test(manifestId)) return 'p2 struct';
  return null; // will be overridden by spaceId
}

function klassColor(klass) {
  if (klass === 'p0') return C.mint;
  if (klass === 'p1') return C.ember;
  if (klass === 'p2 struct') return C.violet;
  return C.rose;
}

function spaceTag(spaceId) {
  if (spaceId === 'P0') return 'P0';
  if (spaceId === 'P1') return 'P1';
  return 'P2';
}

function spaceTagColor(spaceId) {
  if (spaceId === 'P0') return 'oklch(0.35 0.10 160 / 0.65)';
  if (spaceId === 'P1') return 'oklch(0.40 0.16 50 / 0.65)';
  return 'oklch(0.40 0.14 15 / 0.65)';
}

// ---------------------------------------------------------------------------
// Lightweight histogram builder from an array of numbers
// ---------------------------------------------------------------------------
function buildHistogram(values, numBins = 32, lo, hi) {
  if (!values || values.length === 0) return { lo: 0, hi: 1, bins: [], w: 0, count: 0 };
  const min = lo != null ? lo : Math.min(...values);
  const max = hi != null ? hi : Math.max(...values);
  const span = max - min || 1;
  const w = span / numBins;
  const bins = new Array(numBins).fill(0);
  for (const v of values) {
    let idx = Math.floor((v - min) / w);
    if (idx < 0) idx = 0;
    if (idx >= numBins) idx = numBins - 1;
    bins[idx]++;
  }
  return { lo: min, hi: max, bins, w, count: values.length };
}

// Extract values for a given output key from a manifest's samples array.
function collectValues(manifest, key) {
  const samples = manifest.samples || [];
  return samples
    .map(s => (s.outputs && typeof s.outputs === 'object') ? s.outputs[key] : undefined)
    .filter(v => v !== undefined && v !== null && !isNaN(v));
}

// ---------------------------------------------------------------------------
// Mini histogram (used inside manifest tiles and ice-line tiles)
// ---------------------------------------------------------------------------
function drawMiniHist(svg, hist, opts = {}) {
  const W = svg.viewBox.baseVal.width;
  const H = svg.viewBox.baseVal.height;
  const padL = 4, padR = 4, padT = 6, padB = 6;
  const color = opts.color || C.ember;
  const bins = hist.bins || [];
  const maxBin = Math.max(...bins, 1);
  const n = bins.length;
  const barW = n ? (W - padL - padR) / n : 1;

  // Clear previous
  while (svg.firstChild) svg.removeChild(svg.firstChild);

  bins.forEach((count, i) => {
    const x = padL + i * barW;
    const h = (H - padT - padB) * (count / maxBin);
    svgEl('rect', {
      x, y: H - padB - h, width: Math.max(0, barW - 0.5), height: h,
      fill: color, opacity: 0.75,
    }, svg);
  });

  if (opts.markers) {
    const sx = v => padL + ((v - hist.lo) / (hist.hi - hist.lo || 1)) * (W - padL - padR);
    opts.markers.forEach(m => {
      const x = sx(m.value);
      svgEl('line', {
        x1: x, x2: x, y1: padT, y2: H - padB,
        stroke: m.kind === 'P0' ? C.cyan : C.paper,
        'stroke-width': 1, 'stroke-dasharray': m.kind === 'P0' ? '2 2' : '',
        opacity: 0.7,
      }, svg);
    });
  }
}

// ---------------------------------------------------------------------------
// Forest plot  —  horizontal whiskers + median diamond
// ---------------------------------------------------------------------------
function drawForest(svgId, rows, opts) {
  const svg = document.getElementById(svgId);
  if (!svg || rows.length === 0) return;
  const W = svg.viewBox.baseVal.width;
  const H = svg.viewBox.baseVal.height;
  const padL = opts.padL ?? 270;
  const padR = 120;
  const padT = 40;
  const padB = 50;
  const xLo = opts.xLo, xHi = opts.xHi;
  const sx = v => padL + ((v - xLo) / (xHi - xLo)) * (W - padL - padR);
  const rowH = (H - padT - padB) / rows.length;

  while (svg.firstChild) svg.removeChild(svg.firstChild);

  // P0 reference line
  if (opts.p0 != null) {
    const xP0 = sx(opts.p0);
    svgEl('line', {
      x1: xP0, x2: xP0, y1: padT - 2, y2: H - padB + 2,
      stroke: C.cyan, 'stroke-dasharray': '3 3', 'stroke-width': 1.4,
    }, svg);
    svgText(svg, xP0, padT - 10, 'P0', { fill: C.cyan, anchor: 'middle', size: 9 });
  }

  rows.forEach((row, idx) => {
    const y = padT + (idx + 0.5) * rowH;
    const x05 = sx(row.q05);
    const x50 = sx(row.q50);
    const x95 = sx(row.q95);

    // Whisker line
    svgEl('line', {
      x1: x05, x2: x95, y1: y, y2: y,
      stroke: row.color, 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: 0.8,
    }, svg);
    // Median diamond
    const dia = 3.2;
    svgEl('polygon', {
      points: `${x50},${y - dia} ${x50 + dia},${y} ${x50},${y + dia} ${x50 - dia},${y}`,
      fill: row.color,
    }, svg);
    // Label
    svgText(svg, padL - 12, y + 4, row.label, { anchor: 'end', fill: row.color, size: 10, font: 'IBM Plex Sans' });
    // Q50 value
    svgText(svg, x95 + 8, y + 4, row.q50.toFixed(2), { fill: C.paper2, size: 9 });
  });

  // X axis
  const xTicks = opts.xTicks || 5;
  for (let i = 0; i <= xTicks; i++) {
    const v = xLo + (xHi - xLo) * (i / xTicks);
    const x = sx(v);
    svgEl('line', { x1: x, x2: x, y1: H - padB, y2: H - padB + 4, stroke: C.rule }, svg);
    svgText(svg, x, H - padB + 16, v.toFixed(1), { anchor: 'middle', fill: C.mute, size: 9 });
  }
  if (opts.xLabel) svgText(svg, (padL + W - padR) / 2, H - 6, opts.xLabel, { anchor: 'middle', font: 'IBM Plex Sans', size: 10, fill: C.mute2 });
}

// ---------------------------------------------------------------------------
// Ridge plot – overlapping density humps
// ---------------------------------------------------------------------------
function drawRidge(svgId, rows, opts) {
  const svg = document.getElementById(svgId);
  if (!svg || rows.length === 0) return;
  const W = svg.viewBox.baseVal.width;
  const H = svg.viewBox.baseVal.height;
  const padL = opts.padL ?? 280;
  const padR = 60;
  const padT = 30;
  const padB = 40;
  const xLo = opts.xLo, xHi = opts.xHi;
  const sx = v => padL + ((v - xLo) / (xHi - xLo)) * (W - padL - padR);
  const rowH = (H - padT - padB) / rows.length;
  const overlap = opts.overlap ?? 1.3;

  while (svg.firstChild) svg.removeChild(svg.firstChild);

  // P0 ref
  if (opts.p0 != null) {
    const xP0 = sx(opts.p0);
    svgEl('line', { x1: xP0, x2: xP0, y1: padT, y2: H - padB, stroke: C.cyan, 'stroke-dasharray': '3 3', 'stroke-width': 1.4 }, svg);
  }

  rows.forEach((row, idx) => {
    const hist = row.hist;
    const yCenter = padT + (idx + 0.5) * rowH;
    const maxCount = Math.max(...hist.bins, 1);
    const scale = (rowH * overlap) / 2 / maxCount;
    const n = hist.bins.length;
    const barW = (xHi - xLo) / n;

    let path = '';
    for (let i = 0; i < n; i++) {
      const count = hist.bins[i];
      const x = sx(hist.lo + (i + 0.5) * barW);
      const y = yCenter - count * scale;
      path += (i === 0 ? 'M' : 'L') + ` ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    for (let i = n - 1; i >= 0; i--) {
      const x = sx(hist.lo + (i + 0.5) * barW);
      const y = yCenter + hist.bins[i] * scale;
      path += ' L' + ` ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    path += ' Z';
    svgEl('path', { d: path, fill: row.color, 'fill-opacity': 0.25, stroke: row.color, 'stroke-width': 0.8 }, svg);

    // median marker
    if (row.q50 != null) {
      const x50 = sx(row.q50);
      svgEl('circle', { cx: x50, cy: yCenter, r: 2.5, fill: C.paper }, svg);
    }
    // label
    svgText(svg, padL - 12, yCenter + 4, row.label, { anchor: 'end', fill: row.color, size: 10, font: 'IBM Plex Sans' });
  });

  // X axis
  const xTicks = opts.xTicks || 5;
  for (let i = 0; i <= xTicks; i++) {
    const v = xLo + (xHi - xLo) * (i / xTicks);
    const x = sx(v);
    svgEl('line', { x1: x, x2: x, y1: H - padB, y2: H - padB + 4, stroke: C.rule }, svg);
    svgText(svg, x, H - padB + 16, v.toFixed(1), { anchor: 'middle', fill: C.mute, size: 9 });
  }
  if (opts.xLabel) svgText(svg, (padL + W - padR) / 2, H - 6, opts.xLabel, { anchor: 'middle', font: 'IBM Plex Sans', size: 10, fill: C.mute2 });
}

// ---------------------------------------------------------------------------
// Render a single manifest tile (uses the containing div's children model)
// ---------------------------------------------------------------------------
// Provenienz-Zeile aus dem run_manifest — Reproduzierbarkeit je Manifest
// (seed · Generierungsdatum · Transport-Modus). M1-run_manifests tragen keine
// bundle_ids, daher der transport_mode als Quell-Hinweis.
function provenanceLine(rm) {
  if (!rm) return '';
  const parts = [];
  if (rm.seed != null) parts.push(`seed ${rm.seed}`);
  const ts = String(rm.start_timestamp_iso || rm.generated_at_iso || '').slice(0, 10);
  if (ts) parts.push(ts);
  let src = '';
  if (rm.bundle_ids && typeof rm.bundle_ids === 'object' && !Array.isArray(rm.bundle_ids)) {
    src = [...new Set(Object.values(rm.bundle_ids))].join(', ');
  } else if (rm.transport_mode) {
    src = String(rm.transport_mode).replace(/^transport_/, '');
  }
  if (src) parts.push(src);
  return parts.join(' · ');
}

function renderTile(container, info) {
  const { manifest, spaceId, p0Ref } = info;
  const sn = manifest.summary;
  const dT = sn.dT || sn.delta_temperature || {};
  const grad = sn.grad || sn.equator_to_pole_gradient || {};
  const n = manifest.n || (manifest.samples ? manifest.samples.length : 0);
  const klass = manifestKlass(manifest.manifest_id) || (spaceId === 'P0' ? 'p0' : spaceId === 'P1' ? 'p1' : 'p2');
  const color = klassColor(klass);
  const dTQ50 = dT.q50 != null ? dT.q50.toFixed(2) : '—';
  const gQ50 = grad.q50 != null ? grad.q50.toFixed(1) : '—';

  const tile = document.createElement('div');
  tile.className = 'tile ' + klass;

  const axes = manifest.axes_labels || []; // not provided; skip or derive
  const axesHtml = axes.length ? axes.map(a => `<span class="ax">${a}</span>`).join('') : `<span class="ax">Parameter mix</span>`;

  tile.innerHTML = `
    <div class="top">
      <div class="id-block">
        <div class="id">${manifest.manifest_id}</div>
        <div class="title">${manifest.variant || manifest.manifest_id}</div>
      </div>
      <div class="tag">${spaceTag(spaceId)}</div>
    </div>
    <div class="axes">${axesHtml}</div>
    <div class="desc">${manifest.caveat_label || ''}</div>
    <div class="stats">
      <div><div class="k">ΔT · q50</div><div class="v">${dTQ50}<span class="u">K</span></div></div>
      <div><div class="k">gradient · q50</div><div class="v" style="font-size:18px;">${gQ50}<span class="u">K</span></div></div>
      <div><div class="k">Samples</div><div class="v dim" style="font-size:18px;">${n}</div></div>
    </div>
    <svg class="hist" viewBox="0 0 480 110"></svg>
    <div class="miniLegend">
      <span>n = <b>${n}</b></span>
      <span>space · <b>${spaceId}</b></span>
    </div>
    <div class="prov">${provenanceLine(manifest.run_manifest)}</div>
  `;
  container.appendChild(tile);

  // Mini histogram of dT values
  const svg = tile.querySelector('svg.hist');
  const values = collectValues(manifest, 'delta_temperature');
  if (values.length > 0) {
    const xLo = spaceId === 'P0' ? 0.5 : (spaceId === 'P1' ? -5 : -40);
    const xHi = spaceId === 'P0' ? 1.6 : (spaceId === 'P1' ? 6 : 12);
    const hist = buildHistogram(values, 28, xLo, xHi);
    const markers = [
      { value: dT.q50, kind: 'q' },
    ];
    if (p0Ref != null) markers.push({ value: p0Ref, kind: 'P0' });
    drawMiniHist(svg, hist, { color, markers });
  }
}

// ---------------------------------------------------------------------------
// Ice-line tile
// ---------------------------------------------------------------------------
function renderIceTile(container, info) {
  const { manifest, spaceId } = info;
  // Die Eislinien-Statistik liegt als Summary-Quantil vor (summary.diagnostic_ice_line),
  // nicht als Per-Sample-Output. Wir zeigen daher einen Quantil-Strip (q05–q50–q95 +
  // min–max), keine Verteilung.
  const diag = manifest.summary && manifest.summary.diagnostic_ice_line;
  const hasIce = diag && diag.count > 0 && diag.q50 != null;

  const tile = document.createElement('div');
  tile.className = 'ice-tile';

  if (hasIce) {
    const klass = manifestKlass(manifest.manifest_id) || (spaceId === 'P2' ? 'p2' : 'p1');
    const color = klassColor(klass);
    const n = manifest.n || (manifest.samples ? manifest.samples.length : 0);
    const pct = n > 0 ? Math.round((diag.count / n) * 100) : null;

    // Inline-Quantil-Strip über sin φ ∈ [−1, +1].
    const W = 540, H = 130, padL = 18, padR = 18, y = 64;
    const sx = v => padL + ((Math.max(-1, Math.min(1, v)) + 1) / 2) * (W - padL - padR);
    const strip = `
      <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${C.ruleSoft}" stroke-width="1"/>
      <line x1="${sx(0)}" y1="${y - 18}" x2="${sx(0)}" y2="${y + 18}" stroke="${C.mute2}" stroke-dasharray="2 2" stroke-width="1"/>
      <line x1="${sx(diag.min)}" y1="${y}" x2="${sx(diag.max)}" y2="${y}" stroke="${color}" stroke-width="1.5" opacity="0.4"/>
      <line x1="${sx(diag.q05)}" y1="${y}" x2="${sx(diag.q95)}" y2="${y}" stroke="${color}" stroke-width="4" stroke-linecap="round" opacity="0.85"/>
      <circle cx="${sx(diag.q50)}" cy="${y}" r="4.5" fill="${color}" stroke="oklch(0.16 0.035 250)" stroke-width="1"/>
      <text x="${sx(diag.q50)}" y="${y - 12}" font-family="JetBrains Mono" font-size="10" fill="${color}" text-anchor="middle">q50 = ${diag.q50.toFixed(2)}</text>
      <text x="${padL}" y="${H - 8}" font-family="JetBrains Mono" font-size="9" fill="${C.mute2}">−1 · Südpol</text>
      <text x="${sx(0)}" y="${H - 8}" font-family="JetBrains Mono" font-size="9" fill="${C.mute2}" text-anchor="middle">0 · Äquator</text>
      <text x="${W - padR}" y="${H - 8}" font-family="JetBrains Mono" font-size="9" fill="${C.mute2}" text-anchor="end">+1 · Nordpol</text>
    `;
    tile.innerHTML = `
      <div class="ice-head">
        <div class="ice-id">${manifest.manifest_id}</div>
        <div class="ice-stats">
          <span><b>${pct != null ? pct + ' %' : '—'}</b> mit Eislinie</span>
          <span>Median · <b>sin φ = ${diag.q50.toFixed(2)}</b></span>
          <span>n_ice · <b>${diag.count}</b> / ${n || '—'}</span>
        </div>
      </div>
      <svg viewBox="0 0 ${W} ${H}" class="ice-hist">${strip}</svg>
      <div class="ice-cap">Quantil-Strip über sin φ · Punkt = Median (q50), Balken = q05–q95, dünne Linie = min–max. −1 = Südpol, 0 = Äquator, +1 = Nordpol.</div>
    `;
    container.appendChild(tile);
  } else {
    tile.innerHTML = `
      <div class="ice-head">
        <div class="ice-id">${manifest.manifest_id}</div>
        <p>Keine diagnostische Eislinie in diesem Manifest — nicht verfügbar.</p>
      </div>
    `;
    container.appendChild(tile);
  }
}

// ---------------------------------------------------------------------------
// Zonal-profile drawing — fetches individual field JSONs from index
// ---------------------------------------------------------------------------
async function fetchFieldProfiles() {
  try {
    const indexResp = await fetch('/fields/index.json');
    if (!indexResp.ok) return [];
    const index = await indexResp.json();
    const m1Entries = index.filter(e => e.model === 'M1' && e.json);
    const profiles = [];
    for (const entry of m1Entries) {
      const fieldResp = await fetch(entry.json.replace(/\\/g, '/')); // normalise windows backslashes to forward
      if (!fieldResp.ok) continue;
      const field = await fieldResp.json();
      if (field.lat && field.T) {
        profiles.push({
          id: entry.manifest_id,
          sample: entry.sample,
          lat: field.lat,
          T: field.T,
          label: entry.title || (entry.manifest_id + ' sample ' + entry.sample),
          png: entry.png,
        });
      }
    }
    return profiles;
  } catch (e) {
    console.error('Failed to load field profiles', e);
    return [];
  }
}

function drawZonalProfileChart(svgId, profiles, opts = {}) {
  const svg = document.getElementById(svgId);
  if (!svg || profiles.length === 0) return;
  const W = svg.viewBox.baseVal.width;
  const H = svg.viewBox.baseVal.height;
  const padL = 70, padR = 160, padT = 40, padB = 60;
  const xLo = -90, xHi = 90;
  let yLo = Infinity, yHi = -Infinity;
  profiles.forEach(p => {
    p.lat.forEach(() => {});
    yLo = Math.min(yLo, ...p.T);
    yHi = Math.max(yHi, ...p.T);
  });
  if (!isFinite(yLo)) { yLo = -30; yHi = 35; }
  const margin = 5;
  yLo = Math.floor(yLo - margin);
  yHi = Math.ceil(yHi + margin);

  const sx = lat => padL + ((lat - xLo) / (xHi - xLo)) * (W - padL - padR);
  const sy = T => padT + (1 - (T - yLo) / (yHi - yLo)) * (H - padT - padB);

  while (svg.firstChild) svg.removeChild(svg.firstChild);

  // Grid
  for (let T = yLo; T <= yHi; T += 10) {
    const y = sy(T);
    svgEl('line', { x1: padL, x2: W - padR, y1: y, y2: y, stroke: C.ruleSoft, 'stroke-dasharray': '1 3' }, svg);
    svgText(svg, padL - 8, y + 3, T.toFixed(0) + '°C', { anchor: 'end', size: 10 });
  }
  const xTicks = [-90, -60, -30, 0, 30, 60, 90];
  const xLabels = ['90°S', '60°S', '30°S', 'Äq.', '30°N', '60°N', '90°N'];
  xTicks.forEach((lat, i) => {
    const x = sx(lat);
    svgEl('line', { x1: x, x2: x, y1: padT, y2: H - padB, stroke: C.ruleSoft, 'stroke-dasharray': '1 3' }, svg);
    svgText(svg, x, H - padB + 16, xLabels[i], { anchor: 'middle', size: 10 });
  });

  // 0°C line
  const y0 = sy(0);
  if (y0 > padT && y0 < H - padB) {
    svgEl('line', { x1: padL, x2: W - padR, y1: y0, y2: y0, stroke: C.cyan, 'stroke-dasharray': '4 3', opacity: 0.55 }, svg);
    svgText(svg, W - padR + 6, y0 + 3, '0 °C', { fill: C.cyan, size: 9 });
  }

  // Axes
  svgEl('line', { x1: padL, x2: W - padR, y1: H - padB, y2: H - padB, stroke: C.rule }, svg);
  svgEl('line', { x1: padL, x2: padL, y1: padT, y2: H - padB, stroke: C.rule }, svg);

  // Profiles
  const colors = [C.mint, C.violet, C.rose];
  profiles.forEach((p, idx) => {
    const color = colors[idx % colors.length];
    let d = '';
    for (let i = 0; i < p.lat.length; i++) {
      const x = sx(p.lat[i]), y = sy(p.T[i]);
      d += (i === 0 ? 'M' : 'L') + ` ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    svgEl('path', { d, fill: 'none', stroke: color, 'stroke-width': 2.2 }, svg);
    // dots every 4th point
    for (let i = 0; i < p.lat.length; i += 4) {
      svgEl('circle', { cx: sx(p.lat[i]), cy: sy(p.T[i]), r: 2, fill: color }, svg);
    }
  });

  // Legend
  const legX = W - padR + 12;
  let legY = padT + 8;
  profiles.forEach((p, idx) => {
    const color = colors[idx % colors.length];
    svgEl('line', { x1: legX, x2: legX + 22, y1: legY, y2: legY, stroke: color, 'stroke-width': 2.2 }, svg);
    svgText(svg, legX + 28, legY + 3, p.label, { fill: C.paper, font: 'Source Serif 4', size: 11 });
    legY += 22;
  });

  // Axis labels
  svgText(svg, (padL + W - padR) / 2, H - 6, 'Breitengrad (N_x = 65)', { anchor: 'middle', font: 'IBM Plex Sans', size: 10, fill: C.mute2 });
}

// ---------------------------------------------------------------------------
// Main orchestration
// ---------------------------------------------------------------------------
async function main() {
  const app = document.getElementById('app');
  if (!app) return;

  initDidaktikMode();

  const data = await loadExport();
  const m1 = data.models['M1'];
  if (!m1) return;

  // Flatten manifests in canonical order: P0 → P1 → P2
  const spaceOrder = ['P0', 'P1', 'P2'];
  const manifests = [];
  for (const sid of spaceOrder) {
    const space = m1.parameter_spaces[sid];
    if (!space) continue;
    for (const m of space.manifests) {
      manifests.push({ manifest: m, spaceId: sid });
    }
  }

  if (manifests.length === 0) return;

  const totalManifests = manifests.length;
  const totalSamples = manifests.reduce((s, { manifest }) => s + (manifest.n || (manifest.samples ? manifest.samples.length : 0)), 0);
  const N_x = 65;
  const p0RefMan = manifests.find(({ spaceId }) => spaceId === 'P0');
  const p0dT = p0RefMan ? (p0RefMan.manifest.summary.dT || {}).q50 : null;
  const p0Gard = p0RefMan ? (p0RefMan.manifest.summary.grad || {}).q50 : null;
  const p0Pa = p0RefMan ? (p0RefMan.manifest.summary.pa || {}).q50 : null;

  // Real maximum polar amplification (for clipping notice)
  let realPaMax = -Infinity, realPaMaxId = null;
  for (const { manifest } of manifests) {
    const sn = manifest.summary;
    if (!sn) continue;
    const pa = sn.pa || sn.polar_amplification || {};
    const v = pa.q95 != null ? pa.q95 : (pa.max ?? pa.mean);
    if (v != null && v > realPaMax) { realPaMax = v; realPaMaxId = manifest.manifest_id; }
  }

  // Context objects for reading-help details under each chart
  const forestDTCtx = (() => {
    const m = manifests.find(({manifest}) => manifest.summary && (manifest.summary.dT || manifest.summary.delta_temperature));
    if (!m) return {};
    const stat = m.manifest.summary.dT || m.manifest.summary.delta_temperature;
    return { manifestId: m.manifest.manifest_id, target: 'delta_temperature', unit: 'K', q05: stat.q05, q50: stat.q50, q95: stat.q95 };
  })();
  const forestGradCtx = (() => {
    const m = manifests.find(({manifest}) => manifest.summary && (manifest.summary.grad || manifest.summary.equator_to_pole_gradient));
    if (!m) return {};
    const stat = m.manifest.summary.grad || m.manifest.summary.equator_to_pole_gradient;
    return { manifestId: m.manifest.manifest_id, target: 'equator_to_pole_gradient', unit: 'K', q05: stat.q05, q50: stat.q50, q95: stat.q95 };
  })();
  const forestPaCtx = (() => {
    const m = manifests.find(({manifest}) => manifest.summary && (manifest.summary.pa || manifest.summary.polar_amplification));
    if (!m) return {};
    const stat = m.manifest.summary.pa || m.manifest.summary.polar_amplification;
    return { manifestId: m.manifest.manifest_id, target: 'polar_amplification', unit: '', q05: stat.q05, q50: stat.q50, q95: stat.q95 };
  })();
  const ridgeDTCtx = (() => {
    const m = manifests.find(({manifest}) => manifest.summary && (manifest.summary.dT || manifest.summary.delta_temperature));
    if (!m) return {};
    const stat = m.manifest.summary.dT || m.manifest.summary.delta_temperature;
    return { manifestId: m.manifest.manifest_id, target: 'delta_temperature', unit: 'K', q05: stat.q05, q50: stat.q50, q95: stat.q95 };
  })();

  // ---------- Build HTML skeleton ----------
  // The sections mirror the design reference exactly, using the same IDs.
  app.innerHTML = `
<section class="hero" id="overview">
  <div class="wrap">
    <span class="stamp"><span class="pulse"></span>M1 · ${totalManifests} Manifeste · vollstaendig · 2026-05-22</span>
    <h1>Ein Modell mit <em>Breitengrad</em>.</h1>
    <p class="expert-only lead">M1 ist ein 1-dimensionales zonales Energiebilanz-Modell — die Erdoberfläche zerfällt in <em>${N_x} Breitenringe</em>. Damit gewinnt das Modell drei Diagnostik-Achsen, die M0 nicht haben kann: <em>Äquator-zu-Pol-Gradient</em>, <em>Polar-Amplifikation</em>, <em>Eislinien-Lage</em>. Diese Seite legt alle ${totalManifests} M1-Manifeste nebeneinander — globale Mitteltemperatur, meridionales Profil, Eislinien-Verhalten — und macht sichtbar, was die Ortsauflösung neu in Sprache bringt.</p>
    <p class="simple-only">M1 schaut nicht mehr nur auf einen Punkt, sondern auf einen Streifen vom warmen Äquator bis zum kalten Pol. Wärme wandert darin wie in einer langen Metallstange von der Mitte zu den Enden. An den Polen kommt die Eis-Albedo-Rückkopplung dazu: Schmilzt helles Eis, schluckt der dunkle Untergrund mehr Sonne — deshalb erwärmen sich die Pole stärker (Polar-Amplifikation).</p>
    <div class="runinfo">
      <div class="cell"><div class="k">Manifeste · gesamt</div><div class="v">${totalManifests}</div><div class="n">1 × P0 · ${manifests.filter(m=>m.spaceId==='P1').length} × P1 · ${manifests.filter(m=>m.spaceId==='P2').length} × P2</div></div>
      <div class="cell"><div class="k">Samples · gesamt</div><div class="v">${totalSamples}</div><div class="n">P0: 1 · P1: 2×1000 · P2: 8×500</div></div>
      <div class="cell"><div class="k">Ortsauflösung</div><div class="v">N_x = ${N_x}<span class="u">· Breitenringe</span></div><div class="n">Gauss-Legendre · -90° → +90°</div></div>
      <div class="cell"><div class="k">Solver · Erfolg</div><div class="v">100<span class="u">%</span></div><div class="n">keine Failures · alle Laeufe</div></div>
    </div>
  </div>
</section>

<section class="block" id="konzept">
  <div class="wrap">
    <div class="eyebrow"><span class="n">§ 01</span> Konzept · M0 → M1 · <em style="color:var(--paper);">vom Punkt zur Linie</em> <span class="ln"></span></div>
    <h2 class="head">Drei <em>neue</em> Diagnostiken, weil M1 die Erde <em class="mint">aufschneidet</em>.</h2>
    <p class="body expert-only">M0 lieferte eine einzige Zahl pro Lauf — ΔT_glob. M1 loest die Waermebilanz <b>entlang der Breite</b> auf, in N_x = ${N_x} diskreten Ringen. Die zentrale Gleichung wird zur partiellen Differentialgleichung: <b>C(x) · ∂T/∂t = S(x)(1-α(x,T)) - (A + B·T) + ∂_x(D · ∂_x T)</b>. Daraus fallen drei neue, nicht-redundante Ausgaben heraus:</p>
    <p class="body simple-only">M0 lieferte eine einzige Zahl pro Durchlauf. M1 rechnet die Wärmebilanz für viele Ringe vom Äquator zum Pol — und liefert dadurch drei neue Größen, die M0 gar nicht haben kann:</p>
    <div class="diag-row">
      <div class="diag-card">
        <div class="l">Ortsauflösung · M1-only</div>
        <div class="t">Aequator → Pol · <em>Gradient</em></div>
        <div class="v">${p0Gard ? p0Gard.toFixed(1) : '—'}<span class="u">K</span></div>
        <div class="sub">P0-Anker · T(0°) - ⟨T(±90°)⟩</div>
        <div class="desc expert-only">Traegt die <b>Geometrie</b> des Waermetransports. Wird dominiert von <b>D</b> (meridionale Diffusion) und der gewaehlten <b>Transport-Mode</b>.</div>
        <div class="desc simple-only">Wie groß der Temperatur-Unterschied zwischen Äquator und Pol ist. Er hängt vor allem davon ab, wie gut Wärme seitlich transportiert wird.</div>
      </div>
      <div class="diag-card">
        <div class="l">Ortsauflösung · M1-only</div>
        <div class="t">Polar · <em>Amplifikation</em></div>
        <div class="v">${p0Pa ? p0Pa.toFixed(2) : '—'}<span class="u">×</span></div>
        <div class="sub">P0-Anker · ΔT_pol / ΔT_glob</div>
        <div class="desc expert-only">Misst, wie stark der Pol relativ zum globalen Mittel reagiert. Negativ heisst: in M1-P0 daempft die Geometrie die Pol-Antwort.</div>
        <div class="desc simple-only">Wie stark der Pol im Vergleich zum weltweiten Mittel reagiert. Ein Minus heißt hier: In M1 dämpft die Geometrie die Pol-Reaktion sogar — anders, als man oft erwartet.</div>
      </div>
      <div class="diag-card">
        <div class="l">Ortsauflösung · M1-only</div>
        <div class="t">Diagnostische <em>Eislinie</em></div>
        <div class="v">—<span class="u">· P0 ohne Eis</span></div>
        <div class="sub">sin φ ∈ [-1, +1] · P0 hat keine</div>
        <div class="desc expert-only">Der Breitengrad, an dem T = T_freeze. In P0 existiert sie nicht — der Standardlauf bleibt eisfrei.</div>
        <div class="desc simple-only">Der Breitengrad, ab dem es zu frieren beginnt. Im Standardlauf gibt es ihn nicht — der bleibt eisfrei.</div>
      </div>
    </div>
  </div>
</section>

<section class="block" id="forest">
  <div class="wrap wide">
    <div class="eyebrow"><span class="n">§ 02</span> ΔT_glob · alle ${totalManifests} M1-Manifeste im Vergleich <span class="ln"></span></div>
    <h2 class="head">${totalManifests} Manifeste, <em class="ember">zwei</em> Wolken — und ein Schneeball-Schwanz.</h2>
    <p class="body expert-only">Forest-Plot der globalen Mitteltemperaturaenderung ΔT_glob. q05–q95 als Whisker, q50 als Punkt; P0-Anker als gestrichelte Linie.</p>
    <p class="body simple-only">Die Spanne der weltweiten Erwärmung über alle Manifeste: Der Balken ist die Spanne, der Punkt der typische Wert, die gestrichelte Linie die Referenz.</p>
    <div class="panel large">
      <div class="ph">
        <div><div class="l">FIG · M1/01 · Forest plot ΔT_glob</div><div class="t">q05 — q50 — q95 fuer alle ${totalManifests} Manifeste · P0 als Anker.</div></div>
      </div>
      <svg id="forest-dT" viewBox="0 0 1280 660"></svg>
      <div class="legend">
        <div class="item"><span class="diam" style="background: var(--mint);"></span> P0 — deterministisch</div>
        <div class="item"><span class="dot" style="background: var(--ember);"></span> P1 — plausible Unsicherheit</div>
        <div class="item"><span class="dot" style="background: var(--rose);"></span> P2 — Stresstest oder Forcing-Variante</div>
        <div class="item"><span class="dot" style="background: var(--violet);"></span> P2 — explizite Strukturvariante</div>
        <div class="item"><span class="ln" style="background: var(--cyan); border-top: 1px dashed var(--cyan);"></span> P0-Referenz</div>
      </div>
      <details class="lesehilfe"><summary>So liest du diesen Plot</summary>${getReadingHelp('forest', forestDTCtx)}</details>
    </div>
  </div>
</section>

<section class="block" id="ridge">
  <div class="wrap wide">
    <div class="eyebrow"><span class="n">§ 03</span> ΔT_glob · Verteilungsdichten im Stapel <span class="ln"></span></div>
    <h2 class="head">Die Form traegt, was die Quantile <em>verschweigen</em>.</h2>
    <p class="body expert-only">Dieselben Daten als Dichtekurven gestapelt.</p>
    <p class="body simple-only">Dieselben Daten als Häufigkeits-Kurven gestapelt.</p>
    <p class="trunc-note">Dichte- und Streudiagramme nutzen den exportierten Sample-Auszug (max. 300 je Manifest); die Forest- und Quantil-Statistik stammt aus dem vollständigen Lauf (n).</p>
    <div class="panel large">
      <svg id="ridge-dT" viewBox="0 0 1280 720"></svg>
      <details class="lesehilfe"><summary>So liest du diesen Plot</summary>${getReadingHelp('histogram', ridgeDTCtx)}</details>
    </div>
  </div>
</section>

<section class="block" id="ort">
  <div class="wrap wide">
    <div class="eyebrow"><span class="n">§ 04</span> Ortsauflösung · was die <em style="color:var(--paper);">Geometrie</em> veraendert <span class="ln"></span></div>
    <h2 class="head">N_x = ${N_x} Breitenringe — und ploetzlich <em>zwei</em> neue Antworten.</h2>
    <div class="panel large" style="margin-top:20px;">
      <div class="ph"><div><div class="l">FIG · M1/03a · Raeumliches Gitter</div><div class="t">${N_x} Breitenringe · Gauss-Legendre-Quadratur.</div></div></div>
      <div class="grid-viz">
        <div class="scale"><div class="label">M0 · 0D<b>1 Punkt</b></div><div class="bar"><div class="dots"></div></div><div class="num">N = 1</div></div>
        <div class="scale"><div class="label">M1 · 1D<b>${N_x} Breitenringe</b></div><div class="bar"><div class="dots" id="grid-65"></div></div><div class="num">N_x = ${N_x}</div></div>
        <div class="scale"><div class="label">M2 · 2D (kommt)<b>65 × 128</b></div><div class="bar" style="opacity:0.4;"><div class="dots" id="grid-2d"></div></div><div class="num">≈ 8 320</div></div>
      </div>
    </div>
    <div class="panel large" style="margin-top:26px;">
      <div class="ph"><div><div class="l">FIG · M1/03b · Forest plot gradient</div><div class="t">Aequator-Pol-Gradient.</div></div></div>
      <svg id="forest-grad" viewBox="0 0 1280 540"></svg>
      <details class="lesehilfe"><summary>So liest du diesen Plot</summary>${getReadingHelp('forest', forestGradCtx)}</details>
    </div>
    <div class="panel large" style="margin-top:26px;">
      <div class="ph"><div><div class="l">FIG · M1/03c · Forest plot Polar-Amplifikation</div><div class="t">Reagiert der Pol staerker oder schwaecher als das globale Mittel?</div></div></div>
      <svg id="forest-pa" viewBox="0 0 1280 540"></svg>
      <div id="pa-clip-note" class="note" style="font-size:10px; color:var(--mute); margin-top:4px;"></div>
      <details class="lesehilfe"><summary>So liest du diesen Plot</summary>${getReadingHelp('forest', forestPaCtx)}</details>
    </div>
  </div>
</section>

<section class="block" id="zonal">
  <div class="wrap wide">
    <div class="eyebrow"><span class="n">§ 05</span> Meridionales Profil · T(φ) <span class="ln"></span></div>
    <h2 class="head">Das eigentliche M1-Resultat ist <em>kein Skalar</em> — es ist eine <em class="cyan">Kurve</em>.</h2>
    <p class="body expert-only">Jeder einzelne Sample liefert ein vollstaendiges Profil T(φ) mit ${N_x} Punkten. Hier drei reale Profile aus dem Feld-Datensatz.</p>
    <p class="body simple-only">Jeder Durchlauf liefert ein komplettes Temperatur-Profil vom Äquator zum Pol. Hier drei echte Beispiele.</p>
    <div class="panel large" style="margin-top:22px;">
      <div class="ph"><div><div class="l">FIG · M1/04a · Manifest-Profile</div><div class="t">Reale Temperaturentwicklung ueber die Breite (aus /fields JSON).</div></div></div>
      <svg id="zonal-profile" viewBox="0 0 1280 540"></svg>
    </div>
    <div class="panel large" style="margin-top:26px;">
      <div class="ph"><div><div class="l">FIG · M1/04b · Profile im Vergleich</div><div class="t">Dieselben Profile, alternative Farbgebung.</div></div></div>
      <svg id="co2-profiles" viewBox="0 0 1280 480"></svg>
    </div>
  </div>
</section>

<section class="block" id="ice">
  <div class="wrap wide">
    <div class="eyebrow"><span class="n">§ 06</span> Eislinien-Verhalten · <em style="color:var(--paper);">wann</em> schliesst sich das Eis? <span class="ln"></span></div>
    <h2 class="head">Acht Manifeste, <em class="rose">acht Eislinien-Wolken</em> — und P0 ohne.</h2>
    <p class="body expert-only">Die diagnostische Eislinie ist der Breitengrad, an dem das M1-Modell die Albedo-Schwelle durchschreitet. Im P0-Standardlauf existiert sie nicht.</p>
    <p class="body simple-only">Die Eislinie ist der Breitengrad, ab dem das Modell zu vereisen beginnt. Im Standardlauf bleibt alles eisfrei, deshalb fehlt sie dort.</p>
    <div class="ice-grid" id="ice-tiles"></div>
  </div>
</section>

<section class="block" id="p0">
  <div class="wrap">
    <div class="eyebrow"><span class="n">§ 07</span> P0 · Referenzlauf <span class="ln"></span></div>
    <h2 class="head">P0 ist der <em class="mint">Anker</em>.</h2>
    <div class="tiles" id="tiles-p0"></div>
  </div>
</section>

<section class="block" id="p1">
  <div class="wrap">
    <div class="eyebrow"><span class="n">§ 08</span> P1 · plausible Unsicherheit <span class="ln"></span></div>
    <h2 class="head">P1 oeffnet die Knoepfe — <em class="ember">innerhalb</em> ihres plausiblen Bandes.</h2>
    <div class="tiles" id="tiles-p1"></div>
  </div>
</section>

<section class="block" id="p2">
  <div class="wrap">
    <div class="eyebrow"><span class="n">§ 09</span> P2 · Stresstests &amp; Strukturvarianten <span class="ln"></span></div>
    <h2 class="head">P2 ist <em class="rose">absichtlich</em> jenseits der Plausibilitaet.</h2>
    <div class="tiles" id="tiles-p2"></div>
  </div>
</section>

<section class="block" id="sens">
  <div class="wrap">
    <div class="eyebrow"><span class="n">§ 10</span> Sensitivitaet · welche Schraube dreht <em style="color:var(--paper);">welche</em> Antwort? <span class="ln"></span></div>
    <h2 class="head">Die <em class="cyan">richtige</em> Schraube fuer die <em class="ember">richtige</em> Diagnostik.</h2>
    <div class="sens-pair">
      <div class="sens-block"><div class="h">M1_P1 · Ziel: ΔT_glob</div><div class="t expert-only"><em class="ember">B</em> dominiert wie erwartet.</div><div class="t simple-only">Die Wärmeabstrahlung ins All bestimmt die Erwärmung — wie erwartet.</div><div class="desc expert-only">B erklaert die Streuung von ΔT_glob fast vollstaendig.</div><div class="desc simple-only">Eine einzige Stellschraube (die Wärmeabstrahlung) erklärt fast die ganze Streuung der Erwärmung.</div><div class="rank" id="rank-p1u-dT"></div></div>
      <div class="sens-block"><div class="h">M1_P1 · Ziel: Aeq.→Pol-Gradient</div><div class="t expert-only">Fuer den <em>Gradient</em> regiert <em>D</em>.</div><div class="t simple-only">Für den Äquator-Pol-Unterschied regiert dagegen der seitliche Wärmetransport.</div><div class="desc expert-only">Die meridionale Diffusion D bestimmt den Gradient.</div><div class="desc simple-only">Der seitliche Wärmetransport bestimmt, wie stark sich Äquator und Pol unterscheiden.</div><div class="rank" id="rank-p1u-grad"></div></div>
    </div>
    <div class="sens-trio">
      <div class="sens-block"><div class="h">M1_P2_co2_response · ΔT_glob</div><div class="t expert-only">CO₂ als <em>einzige</em> echte Achse.</div><div class="t simple-only">Hier ist die CO₂-Menge die einzige echte Stellschraube.</div><div class="rank" id="rank-p2co2"></div></div>
      <div class="sens-block"><div class="h">M1_P2_aerosol · ΔT_glob</div><div class="t expert-only"><em class="violet">F_aer</em> regiert die Negativ-Verschiebung.</div><div class="t simple-only">Kühlende Schwebeteilchen (Aerosole) ziehen das Ergebnis nach unten.</div><div class="rank" id="rank-p2a"></div></div>
      <div class="sens-block"><div class="h">M1_P2_variable_D · Gradient</div><div class="t expert-only">Die <em class="cyan">D-Profil</em>-Knoepfe diktieren die Form.</div><div class="t simple-only">Wie der seitliche Wärmetransport eingestellt ist, bestimmt die Form.</div><div class="rank" id="rank-p2vD"></div></div>
    </div>
    <div class="take">
      <div class="icon">◇</div>
      <p class="t expert-only"><b>Ortsauflösung ist kein Detail — sie ist eine neue Frage-Achse.</b><small>M1 misst nicht "dasselbe wie M0, nur genauer". M1 misst <em>andere</em> Groessen, die M0 prinzipiell nicht haben kann. Gradient, Polar-Amplifikation und Eislinien-Verhalten reagieren auf andere Parameter als ΔT_glob — und sind oft strukturell entscheidender. Das ist der Mehrwert der raeumlichen Auflösung: nicht Praezision, sondern <em>neue Diagnostik</em>.</small></p>
      <p class="t simple-only"><b>Mehr Ortsauflösung ist kein Detail — sie ist eine neue Frage.</b><small>M1 misst nicht „dasselbe wie M0, nur genauer". Es misst <em>andere</em> Dinge — Äquator-Pol-Unterschied, Pol-Verstärkung, Eis — die von anderen Stellschrauben abhängen. Der Gewinn der Fläche ist also nicht mehr Genauigkeit, sondern neue Erkenntnisse.</small></p>
    </div>
  </div>
</section>

<section class="close-block">
  <div class="wrap narrow">
    <div class="sig">M1 · vollstaendige Manifest-Auswertung</div>
    <h2>Ein 1D-Modell ist ein Modell mit <em>Geometrie</em> — und Geometrie ist <em>nicht</em> Praezision, sondern eine neue Sprache.</h2>
    <p>${totalManifests} Manifeste, drei raeumliche Diagnostiken, ein Profil. Was M0 als "eine Zahl" vereinfachte, wird in M1 zu einer Linie.</p>
  </div>
</section>
  `;

  // Populate the grid dots (N_x = 65)
  const g65 = document.getElementById('grid-65');
  if (g65) for (let i = 0; i < N_x; i++) g65.appendChild(document.createElement('div')).className = 'd';
  const g2d = document.getElementById('grid-2d');
  if (g2d) for (let i = 0; i < 65; i++) g2d.appendChild(document.createElement('div')).className = 'd';

  // ---------- Forest plots ----------
  const buildForestRows = (metricKey) => {
    return manifests.map(({ manifest, spaceId }) => {
      const s = manifest.summary;
      if (!s) return null;
      const stat = s[metricKey];
      if (!stat || stat.q50 == null) return null;
      const klass = manifestKlass(manifest.manifest_id) || (spaceId === 'P0' ? 'p0' : spaceId === 'P1' ? 'p1' : 'p2');
      return {
        id: manifest.manifest_id,
        label: manifest.manifest_id,
        q05: stat.q05, q50: stat.q50, q95: stat.q95,
        color: klassColor(klass),
        kind: spaceId,
      };
    }).filter(Boolean);
  };

  const labelMap = { P0: 'Referenz', P1: 'Plausible Spanne', P2: 'Stresstest' };
  const forestConfigs = [
    { svgId: 'forest-dT', buildRows: () => buildForestRows('dT'), options: { xLo: -12, xHi: 10, xTicks: 11, p0: p0dT, xLabel: 'ΔT_glob · K' } },
    { svgId: 'forest-grad', buildRows: () => buildForestRows('grad'), options: { xLo: 10, xHi: 95, xTicks: 8, p0: p0Gard, xLabel: 'Äquator→Pol-Gradient · K' } },
    { svgId: 'forest-pa', buildRows: () => buildForestRows('pa').map(r => ({ ...r, q05: Math.max(-50, Math.min(50, r.q05)), q95: Math.max(-50, Math.min(50, r.q95)), q50: Math.max(-50, Math.min(50, r.q50)) })), options: { xLo: -50, xHi: 50, xTicks: 10, p0: p0Pa, xLabel: 'Polar-Amplifikation · geclippt' } },
  ];

  function renderAllForests(mode) {
    for (const cfg of forestConfigs) {
      let rows = cfg.buildRows();
      if (mode === 'simple') {
        rows = rows.map(r => {
          const mapped = labelMap[r.kind];
          if (mapped) return { ...r, label: mapped };
          return r;
        });
      }
      drawForest(cfg.svgId, rows, cfg.options);
    }
  }

  renderAllForests(getMode());
  onModeChange(mode => renderAllForests(mode));

  // ---------- Ridge plot ----------
  const ridgeRows = manifests.map(({ manifest, spaceId }) => {
    const vals = collectValues(manifest, 'delta_temperature');
    if (vals.length === 0) return null;
    const klass = manifestKlass(manifest.manifest_id) || (spaceId === 'P0' ? 'p0' : spaceId === 'P1' ? 'p1' : 'p2');
    const hist = buildHistogram(vals, 40, -12, 10);
    const sn = manifest.summary;
    const dT = sn.dT || sn.delta_temperature || {};
    return {
      id: manifest.manifest_id, label: manifest.manifest_id,
      hist, q50: dT.q50, color: klassColor(klass),
    };
  }).filter(Boolean);
  drawRidge('ridge-dT', ridgeRows, { xLo: -12, xHi: 10, xTicks: 11, p0: p0dT });

  // ---------- Tiles P0 / P1 / P2 ----------
  for (const { manifest, spaceId } of manifests) {
    const containerId = spaceId === 'P0' ? 'tiles-p0' : spaceId === 'P1' ? 'tiles-p1' : 'tiles-p2';
    const container = document.getElementById(containerId);
    if (container) renderTile(container, { manifest, spaceId, p0Ref: p0dT });
  }

  // ---------- Ice-line tiles ----------
  const iceContainer = document.getElementById('ice-tiles');
  if (iceContainer) {
    for (const { manifest, spaceId } of manifests) {
      if (spaceId === 'P0') continue;
      renderIceTile(iceContainer, { manifest, spaceId });
    }
  }

  // ---------- Zonal profiles from field JSONs ----------
  const profiles = await fetchFieldProfiles();
  if (profiles.length > 0) {
    drawZonalProfileChart('zonal-profile', profiles);
    drawZonalProfileChart('co2-profiles', profiles);
    // Reading help for zonal profiles
    const profileCtx = { manifestId: profiles[0]?.id, target: 'Temperaturprofil T(φ)', unit: '°C' };
    const addField2dHelp = (svgId) => {
      const svg = document.getElementById(svgId);
      if (svg && svg.parentNode) {
        const details = document.createElement('details');
        details.className = 'lesehilfe';
        details.innerHTML = `<summary>So liest du diesen Plot</summary>${getReadingHelp('field2d', profileCtx)}`;
        svg.parentNode.insertBefore(details, svg.nextSibling);
      }
    };
    addField2dHelp('zonal-profile');
    addField2dHelp('co2-profiles');
  } else {
    // fallback: show PNGs
    const fallback = async () => {
      const resp = await fetch('/fields/index.json');
      const index = await resp.json();
      const m1Fields = index.filter(e => e.model === 'M1' && e.png);
      for (const f of m1Fields) {
        for (const svgId of ['zonal-profile', 'co2-profiles']) {
          const svg = document.getElementById(svgId);
          if (!svg) continue;
          const img = document.createElementNS('http://www.w3.org/2000/svg', 'image');
          img.setAttribute('href', f.png.replace(/\\/g, '/'));
          img.setAttribute('width', '100%');
          img.setAttribute('height', '100%');
          svg.appendChild(img);
        }
      }
    };
    await fallback().catch(() => {});
  }

  // Fallback note for missing profiles
  for (const svgId of ['zonal-profile', 'co2-profiles']) {
    const svg = document.getElementById(svgId);
    if (svg && svg.childNodes.length === 0) {
      const t = document.createElementNS(SVG_NS, 'text');
      t.setAttribute('x', '20'); t.setAttribute('y', '30');
      t.setAttribute('font-family', 'IBM Plex Sans'); t.setAttribute('font-size', '14');
      t.setAttribute('fill', C.mute);
      t.textContent = 'Keine Feldprofile verfügbar.';
      svg.appendChild(t);
    }
  }

  // ---------- Sensitivity tornado plots ----------
  const p1u = manifests.find(m => m.manifest.manifest_id === 'M1_P1' || m.manifest.manifest_id === 'M1_P1_uncertainty');
  const p2co2 = manifests.find(m => m.manifest.manifest_id === 'M1_P2_co2_response');
  const p2a = manifests.find(m => m.manifest.manifest_id === 'M1_P2_aerosol');
  const p2vD = manifests.find(m => m.manifest.manifest_id === 'M1_P2_variable_D');

  const renderTornado = (containerId, manifest, target) => {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';
    if (!manifest || !manifest.sensitivity || !manifest.sensitivity.tornado) {
      container.textContent = 'Sensitivität nicht verfügbar';
      return;
    }
    const entries = manifest.sensitivity.tornado[target];
    if (!entries || entries.length === 0) {
      container.textContent = `Tornado für ${target} nicht verfügbar`;
      return;
    }
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 900 380');
    svg.setAttribute('style', 'width:100%;height:auto');
    container.appendChild(svg);
    tornado(svg, entries, { xLabel: target.replace(/_/g,' ') });
    // Reading help
    const topEntry = entries.reduce((a,b) => Math.abs(a.abs_effect) > Math.abs(b.abs_effect) ? a : b, entries[0]);
    const ctx = { manifestId: manifest.manifest_id, target };
    if (topEntry?.parameter) ctx.driver = topEntry.parameter;
    const stat = manifest.summary ? (manifest.summary[target] || manifest.summary[target.replace(/_/g,'')]) : null;
    if (stat) { ctx.q05 = stat.q05; ctx.q50 = stat.q50; ctx.q95 = stat.q95; }
    const details = document.createElement('details');
    details.className = 'lesehilfe';
    details.innerHTML = `<summary>So liest du diesen Plot</summary>${getReadingHelp('tornado', ctx)}`;
    container.appendChild(details);
  };

  renderTornado('rank-p1u-dT', p1u?.manifest, 'delta_temperature');
  renderTornado('rank-p1u-grad', p1u?.manifest, 'equator_to_pole_gradient');
  renderTornado('rank-p2co2', p2co2?.manifest, 'delta_temperature');
  renderTornado('rank-p2a', p2a?.manifest, 'delta_temperature');
  renderTornado('rank-p2vD', p2vD?.manifest, 'equator_to_pole_gradient');

  // Set PA clipping note
  const paNote = document.getElementById('pa-clip-note');
  if (paNote) {
    if (realPaMax !== -Infinity && realPaMaxId) {
      paNote.textContent = `Polar-Amplifikation auf ±50 begrenzt; reales Maximum: ${realPaMaxId} · ${realPaMax.toFixed(1)}`;
    } else {
      paNote.textContent = 'Polar-Amplifikation auf ±50 begrenzt.';
    }
  }

  // ---------- MC scatter plots ----------
  // Helper: Pearson correlation for scatter reading-help ctx
  function pearson(xs, ys) {
    const n = Math.min(xs.length, ys.length);
    if (n < 2) return 0;
    let sx = 0, sy = 0, sxy = 0, sx2 = 0, sy2 = 0;
    for (let i = 0; i < n; i++) {
      sx += xs[i]; sy += ys[i];
      sxy += xs[i] * ys[i];
      sx2 += xs[i] * xs[i];
      sy2 += ys[i] * ys[i];
    }
    const num = n * sxy - sx * sy;
    const den = Math.sqrt((n * sx2 - sx * sx) * (n * sy2 - sy * sy) || 0);
    return den === 0 ? 0 : num / den;
  }

  const m1p1 = manifests.find(m => m.manifest.manifest_id === 'M1_P1')?.manifest;
  if (m1p1) {
    const { xs: b_olr, ys: dT } = sampleArrays(m1p1, 'B_OLR_p1', 'delta_temperature');
    const { xs: d_diff, ys: grad } = sampleArrays(m1p1, 'D_diffusion_p1', 'equator_to_pole_gradient');

    const corrB = pearson(b_olr, dT);
    const corrD = pearson(d_diff, grad);

    const scatterDiv = document.createElement('div');
    scatterDiv.className = 'block';
    scatterDiv.innerHTML = `
      <div class="wrap wide">
        <div class="eyebrow"><span class="n">§ 11</span> MC-Streuung · Parameter vs. Antwort <span class="ln"></span></div>
        <h2 class="head">B_OLR treibt ΔT, D_diffusion den Gradienten.</h2>
        <div class="panel large">
          <div class="ph"><div class="l">FIG · M1/06a · Streudiagramm B_OLR_p1 vs ΔT_glob</div></div>
          <svg id="scatter-b" viewBox="0 0 800 500" style="width:100%;height:auto"></svg>
          <div class="note">Jeder Punkt = ein Sample aus M1_P1 (n=${b_olr.length})</div>
          <details class="lesehilfe"><summary>So liest du diesen Plot</summary>${getReadingHelp('scatter', { manifestId: m1p1.manifest_id, driver: 'B_OLR_p1', target: 'delta_temperature', corr: corrB })}</details>
        </div>
        <div class="panel large" style="margin-top:20px;">
          <div class="ph"><div class="l">FIG · M1/06b · Streudiagramm D_diffusion_p1 vs Äq.-Pol-Gradient</div></div>
          <svg id="scatter-d" viewBox="0 0 800 500" style="width:100%;height:auto"></svg>
          <div class="note">Jeder Punkt = ein Sample aus M1_P1 (n=${d_diff.length})</div>
          <details class="lesehilfe"><summary>So liest du diesen Plot</summary>${getReadingHelp('scatter', { manifestId: m1p1.manifest_id, driver: 'D_diffusion_p1', target: 'equator_to_pole_gradient', corr: corrD })}</details>
        </div>
      </div>
    `;
    const sens = document.getElementById('sens');
    if (sens) {
      sens.parentNode.insertBefore(scatterDiv, sens.nextSibling);
    } else {
      const app = document.getElementById('app');
      if (app) app.appendChild(scatterDiv);
    }

    setTimeout(() => {
      const svgB = document.getElementById('scatter-b');
      const svgD = document.getElementById('scatter-d');
      if (svgB && b_olr.length) scatter(svgB, b_olr, dT, {
        xLabel: 'B_OLR_p1', yLabel: 'ΔT_glob (K)', color: C.ember,
      });
      if (svgD && d_diff.length) scatter(svgD, d_diff, grad, {
        xLabel: 'D_diffusion_p1', yLabel: 'Gradient (K)', color: C.ember,
      });
    }, 10);
  }

  // ---------- Interpretation prose ----------
  (function addProse() {
    const m1p1 = manifests.find(m => m.manifest.manifest_id === 'M1_P1')?.manifest;
    const p0 = manifests.find(m => m.manifest.manifest_id === 'M1_P0')?.manifest;
    const snow3 = manifests.find(m => m.manifest.manifest_id === 'M1_P2_snow3')?.manifest;
    const sellers = manifests.find(m => m.manifest.manifest_id === 'M1_P2_sellers')?.manifest;
    const budyko = manifests.find(m => m.manifest.manifest_id === 'M1_P2_budyko')?.manifest;
    
    const fmt2 = v => v != null ? v.toFixed(2) : '—';
    const fmt1 = v => v != null ? v.toFixed(1) : '—';
    
    const p0dT = p0?.summary?.delta_temperature?.q50;
    const p1dTq05 = m1p1?.summary?.delta_temperature?.q05;
    const p1dTq50 = m1p1?.summary?.delta_temperature?.q50;
    const p1dTq95 = m1p1?.summary?.delta_temperature?.q95;
    const p1gradq50 = m1p1?.summary?.equator_to_pole_gradient?.q50;
    const snowDTq95 = snow3?.summary?.delta_temperature?.q95;
    
    const html = `
      <div class="wrap">
        <div class="eyebrow"><span class="n">§ 12</span> Lesart · was die Zahlen bedeuten <span class="ln"></span></div>
        <h2 class="head">Physikalische Interpretation der M1-Ergebnisse.</h2>
        <div class="prose" style="max-width:720px; font-family:'Source Serif 4',serif; line-height:1.6;">
          <p><b>M1_P0 · Anker.</b> Ohne freie Parameter ergibt sich ΔT_glob = ${fmt2(p0dT)} K, Gradient ≈ ${fmt1(p0Gard)} K. Der deterministische Lauf liefert die Referenzlinie in allen Plots.</p>
          <p><b>M1_P1 · plausible Unsicherheit.</b> Die Streuung von ΔT_glob wird dominiert von <em>B_OLR_p1</em>: im Ensemble (q05 = ${fmt2(p1dTq05)}, q50 = ${fmt2(p1dTq50)}, q95 = ${fmt2(p1dTq95)}) K. Der Äquator-Pol-Gradient (q50 = ${fmt1(p1gradq50)} K) wird dagegen durch <em>D_diffusion_p1</em> gesteuert — je größer D, desto flacher das Profil (siehe Streudiagramm). Die Polar-Amplifikation bleibt moderat.</p>
          <p><b>P2 · Strukturvarianten.</b> Die Manifeste M1_P2_budyko (M. Budyko 1969), M1_P2_sellers (W. Sellers 1969) und M1_P2_snow3 entwickeln einen charakteristischen «Schneeball»-Schwanz: in M1_P2_snow3 reicht ΔT_glob bis q95 = ${fmt1(snowDTq95)} K — ein Vielfaches des P1-Ensembles. Der diagnostische Eislinien-Sinus zeigt, dass bei starker Abkühlung die Eis-Albedo-Rückkopplung den Planeten in einen vollständig vereisten Zustand kippen kann.</p>
          <p><b>Fazit.</b> M1 erweitert die Diagnostik von M0 um räumliche Informationen. Die Parameter, die ΔT_glob treiben (B_OLR), sind nicht identisch mit denen, die den Gradient oder das Eislinien-Verhalten bestimmen (D_diffusion, Eis-Albedo). Das Modell zeigt, dass Ortsauflösung kein Präzisionsgewinn ist, sondern neue wissenschaftliche Fragestellungen ermöglicht.</p>
        </div>
      </div>
    `;
    const section = document.createElement('section');
    section.className = 'block';
    section.id = 'lesart';
    section.innerHTML = html;
    const closeBlock = document.querySelector('.close-block');
    if (closeBlock) {
      closeBlock.parentNode.insertBefore(section, closeBlock);
    } else {
      const app = document.getElementById('app');
      if (app) app.appendChild(section);
    }
  })();

  // Activate glossary linking and tooltips on the finished page
  linkGlossaryTerms(document.getElementById('app') || document.body);
  initTooltips(document);
}

// Boot
document.addEventListener('DOMContentLoaded', () => { initBackground(); initNav(); main(); });
