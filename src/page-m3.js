// page-m3.js — controller for the M3 (ExoPlaSim) 3D-contrast page.
// Draws the real response surface (3D), the GMT heatmap, an interactive field viewer,
// zonal dT profiles, the ensemble S/N bars and the termination-shock time series.
// All numbers come from /m3_data.json (promoted from the committed M3 result JSONs) and
// the field grids in /fields/M3_*.json (rendered by backend/m3_exoplasim/render_m3_fields.py).

import { initNav } from './nav.js';
import { initBackground } from './background.js';
import { initTooltips } from './tooltip.js';
import { linkGlossaryTerms } from './glossary-linker.js';

// ---- palette (hex approximations of the site oklch tokens; safe in canvas + svg) ----
const C = {
  night: '#131c2b', night2: '#1a2536', paper: '#f3ece0', paper2: '#cfc7b8',
  mute: '#8a93a8', rule: '#46506a', ember: '#e2914f', ember2: '#d06a3a',
  cyan: '#5ec6e8', mint: '#8fe0bd', violet: '#a98fe0', rose: '#ec7ba0',
};
const SVGNS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}, parent = null) {
  const e = document.createElementNS(SVGNS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function clear(node) { while (node && node.firstChild) node.removeChild(node.firstChild); }
function txt(parent, x, y, s, opts = {}) {
  const t = el('text', {
    x, y, fill: opts.fill || C.mute, 'font-size': opts.size || 11,
    'font-family': opts.mono ? 'JetBrains Mono, monospace' : 'IBM Plex Sans, sans-serif',
    'text-anchor': opts.anchor || 'start', 'font-style': opts.italic ? 'italic' : 'normal',
  }, parent);
  t.textContent = s;
  return t;
}

// ---- color helpers ----
function hex2rgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function rgb2hex(r) { return '#' + r.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
function mix(a, b, t) { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex([0, 1, 2].map(i => A[i] + (B[i] - A[i]) * t)); }
// diverging around 0: negative -> cyan, 0 -> night, positive -> ember
function divColor(v, vmax) {
  const t = Math.max(-1, Math.min(1, v / (vmax || 1)));
  return t >= 0 ? mix(C.night2, C.ember, Math.pow(t, 0.85)) : mix(C.night2, C.cyan, Math.pow(-t, 0.85));
}
// sequential cold->warm for absolute temperature
function seqColor(v, lo, hi) {
  const t = Math.max(0, Math.min(1, (v - lo) / ((hi - lo) || 1)));
  if (t < 0.5) return mix('#2b6f9c', C.paper, t * 2);
  return mix(C.paper, C.ember2, (t - 0.5) * 2);
}
// precip diverging: dry(ember) <-0-> wet(mint)
function prColor(v, vmax) {
  const t = Math.max(-1, Math.min(1, v / (vmax || 1)));
  return t >= 0 ? mix(C.night2, C.mint, Math.pow(t, 0.85)) : mix(C.night2, C.ember, Math.pow(-t, 0.85));
}

function fitGMT(fits, co2, solar) {
  return fits.a * Math.log(co2) + fits.b * (solar - 1) + fits.c;
}

// =====================================================================
// FIG M3/01 — 3D response surface (isometric), 12 real points + fit mesh
// =====================================================================
function drawSurface(canvas, screening) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  const fit = screening.fits.dGMT;
  const lnLo = Math.log(0.5), lnHi = Math.log(4);
  const sLo = 0.965, sHi = 1.015;
  const Nx = 20, Ny = 16;
  const zMin = -9, zMax = 11, zMid = (zMin + zMax) / 2, zSpan = zMax - zMin;
  const ZEX = 1.15;
  const co2OfGx = gx => Math.exp(lnLo + gx * (lnHi - lnLo));
  const solOfGy = gy => sLo + gy * (sHi - sLo);
  const zNorm = z => ((z - zMid) / zSpan) * ZEX;
  // isometric projector in normalized frame
  const ux = (gx, gy) => (gx - gy) * 0.866;
  const uy = (gx, gy, gzn) => (gx + gy) * 0.5 - gzn;
  // auto-fit: gather extremes over the grid corners + z-range
  const xs = [], ys = [];
  for (const gx of [0, 1]) for (const gy of [0, 1]) for (const zn of [zNorm(zMin), zNorm(zMax)]) {
    xs.push(ux(gx, gy)); ys.push(uy(gx, gy, zn));
  }
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const m = 52;
  const k = Math.min((W - 2 * m) / (maxX - minX), (H - 2 * m) / (maxY - minY));
  const offX = (W - (maxX - minX) * k) / 2;
  const P = (gx, gy, z) => {
    const X = ux(gx, gy), Y = uy(gx, gy, zNorm(z));
    return [offX + (X - minX) * k, H - m - (Y - minY) * k];
  };
  // base plane (z=0 compensation plane)
  const c00 = P(0, 0, 0), c10 = P(1, 0, 0), c11 = P(1, 1, 0), c01 = P(0, 1, 0);
  ctx.beginPath(); ctx.moveTo(...c00); ctx.lineTo(...c10); ctx.lineTo(...c11); ctx.lineTo(...c01); ctx.closePath();
  ctx.fillStyle = 'rgba(94,198,232,0.06)'; ctx.fill();
  ctx.strokeStyle = 'rgba(138,147,168,0.35)'; ctx.lineWidth = 1; ctx.stroke();
  // surface quads, painter's order (far = small gx+gy first)
  const quads = [];
  for (let i = 0; i < Nx; i++) for (let j = 0; j < Ny; j++) {
    const gx0 = i / Nx, gx1 = (i + 1) / Nx, gy0 = j / Ny, gy1 = (j + 1) / Ny;
    const corners = [[gx0, gy0], [gx1, gy0], [gx1, gy1], [gx0, gy1]];
    const zc = corners.map(([gx, gy]) => fitGMT(fit, co2OfGx(gx), solOfGy(gy)));
    quads.push({ depth: gx0 + gy0, corners, zc, zmid: (zc[0] + zc[2]) / 2 });
  }
  quads.sort((a, b) => a.depth - b.depth);
  for (const q of quads) {
    const pts = q.corners.map(([gx, gy], idx) => P(gx, gy, q.zc[idx]));
    ctx.beginPath(); ctx.moveTo(...pts[0]);
    for (let n = 1; n < 4; n++) ctx.lineTo(...pts[n]);
    ctx.closePath();
    ctx.fillStyle = divColor(q.zmid, 11);
    ctx.globalAlpha = 0.92; ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(19,28,43,0.55)'; ctx.lineWidth = 0.5; ctx.stroke();
  }
  // compensation line (z=0) over the surface
  ctx.beginPath();
  let started = false;
  for (let i = 0; i <= 120; i++) {
    const gx = i / 120, co2 = co2OfGx(gx);
    const solComp = 1 - (fit.a * Math.log(co2) + fit.c) / fit.b;
    if (solComp < sLo || solComp > sHi) { started = false; continue; }
    const gy = (solComp - sLo) / (sHi - sLo);
    const p = P(gx, gy, 0);
    if (!started) { ctx.moveTo(...p); started = true; } else ctx.lineTo(...p);
  }
  ctx.strokeStyle = C.cyan; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]);
  // 12 real points with stems to z=0
  for (const r of screening.rows) {
    const gx = (Math.log(r.co2_multiplier) - lnLo) / (lnHi - lnLo);
    const gy = (r.solar_scale - sLo) / (sHi - sLo);
    if (gx < -0.02 || gx > 1.02 || gy < -0.02 || gy > 1.02) continue;
    const top = P(gx, gy, r.dGMT_vs_P0), base = P(gx, gy, 0);
    ctx.beginPath(); ctx.moveTo(...base); ctx.lineTo(...top);
    ctx.strokeStyle = 'rgba(243,236,224,0.30)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath();
    const s = 4.5;
    ctx.moveTo(top[0], top[1] - s); ctx.lineTo(top[0] + s, top[1]); ctx.lineTo(top[0], top[1] + s); ctx.lineTo(top[0] - s, top[1]); ctx.closePath();
    ctx.fillStyle = C.ember; ctx.fill();
    ctx.strokeStyle = C.paper; ctx.lineWidth = 1; ctx.stroke();
  }
  // axis labels
  ctx.font = '12px IBM Plex Sans, sans-serif'; ctx.fillStyle = C.mute;
  const lblCO2 = P(0.5, 1.06, 0), lblSol = P(1.06, 0.5, 0);
  ctx.textAlign = 'center';
  ctx.fillText('CO₂-Faktor →', lblCO2[0], lblCO2[1] + 16);
  ctx.fillText('Solar →', lblSol[0] + 28, lblSol[1] + 4);
  // CO2 ticks
  ctx.font = '10px JetBrains Mono, monospace'; ctx.fillStyle = C.paper2;
  for (const cv of [0.5, 1, 2, 4]) {
    const gx = (Math.log(cv) - lnLo) / (lnHi - lnLo);
    const p = P(gx, -0.04, 0);
    ctx.fillText('×' + cv, p[0], p[1] + 4);
  }
  // z ticks (dT) along back-left edge gx=0,gy=1
  ctx.textAlign = 'right';
  for (const zv of [-5, 0, 5, 10]) {
    const p = P(0, 1, zv);
    ctx.fillText((zv > 0 ? '+' : '') + zv + ' K', p[0] - 6, p[1] + 3);
  }
  ctx.textAlign = 'left';
}

// =====================================================================
// FIG M3/02 — GMT heatmap (top view) + compensation contour + 12 points
// =====================================================================
function drawHeatmap(svg, screening) {
  clear(svg);
  const fit = screening.fits.dGMT;
  const W = 520, H = 440, mL = 56, mR = 24, mT = 16, mB = 52;
  const pw = W - mL - mR, ph = H - mT - mB;
  const lnLo = Math.log(0.5), lnHi = Math.log(4), sLo = 0.965, sHi = 1.015;
  const X = co2 => mL + (Math.log(co2) - lnLo) / (lnHi - lnLo) * pw;
  const Y = sol => mT + (sHi - sol) / (sHi - sLo) * ph;
  const nx = 48, ny = 40;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const co2 = Math.exp(lnLo + (i + 0.5) / nx * (lnHi - lnLo));
    const sol = sLo + (j + 0.5) / ny * (sHi - sLo);
    el('rect', {
      x: mL + i / nx * pw, y: mT + j / ny * ph, width: pw / nx + 0.6, height: ph / ny + 0.6,
      fill: divColor(fitGMT(fit, co2, sol), 11),
    }, svg);
  }
  // frame
  el('rect', { x: mL, y: mT, width: pw, height: ph, fill: 'none', stroke: C.rule, 'stroke-width': 1 }, svg);
  // compensation contour dT=0
  let d = '';
  for (let i = 0; i <= 120; i++) {
    const co2 = Math.exp(lnLo + i / 120 * (lnHi - lnLo));
    const sol = 1 - (fit.a * Math.log(co2) + fit.c) / fit.b;
    if (sol < sLo || sol > sHi) continue;
    d += (d ? 'L' : 'M') + X(co2).toFixed(1) + ' ' + Y(sol).toFixed(1) + ' ';
  }
  el('path', { d, fill: 'none', stroke: C.cyan, 'stroke-width': 2, 'stroke-dasharray': '5 4' }, svg);
  // 12 real points
  for (const r of screening.rows) {
    const x = X(r.co2_multiplier), y = Y(r.solar_scale);
    const s = 5;
    el('path', { d: `M${x} ${y - s}L${x + s} ${y}L${x} ${y + s}L${x - s} ${y}Z`, fill: divColor(r.dGMT_vs_P0, 11), stroke: C.paper, 'stroke-width': 1 }, svg);
  }
  // axes
  for (const cv of [0.5, 1, 2, 4]) {
    txt(svg, X(cv), H - mB + 18, '×' + cv, { anchor: 'middle', mono: true, size: 10, fill: C.paper2 });
  }
  txt(svg, mL + pw / 2, H - 10, 'CO₂-Faktor', { anchor: 'middle', size: 11 });
  for (const sv of [0.97, 0.98, 0.99, 1.00, 1.01]) {
    txt(svg, mL - 8, Y(sv) + 3, sv.toFixed(2), { anchor: 'end', mono: true, size: 10, fill: C.paper2 });
  }
  const yl = el('text', { x: 16, y: mT + ph / 2, fill: C.mute, 'font-size': 11, 'font-family': 'IBM Plex Sans, sans-serif', 'text-anchor': 'middle', transform: `rotate(-90 16 ${mT + ph / 2})` }, svg);
  yl.textContent = 'Solar-Skalierung';
  // contour label
  txt(svg, X(3.0), Y(1 - (fit.a * Math.log(3.0) + fit.c) / fit.b) - 6, 'Kompensation ΔT=0', { fill: C.cyan, size: 10, italic: true, mono: true });
}

// =====================================================================
// FIG M3/03 — interactive field viewer (canvas) from /fields/M3_*.json
// =====================================================================
async function setupFieldViewer() {
  const canvas = document.getElementById('m3-field-canvas');
  const select = document.getElementById('m3-field-select');
  if (!canvas || !select) return;
  let index;
  try { index = await fetch('/fields/m3_index.json').then(r => r.json()); }
  catch (e) { return; }
  const order = ['M3_CO2_2X_dT', 'M3_P0_T', 'M3_COMBINED_dT', 'M3_COMBINED_dPr'];
  const fields = index.fields.slice().sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const labels = {
    M3_P0_T: 'Kontrolllauf P0 — Temperatur (°C)',
    M3_CO2_2X_dT: '2×CO₂ − P0 — ΔT (K)',
    M3_COMBINED_dT: 'Kompensation − P0 — ΔT (K)',
    M3_COMBINED_dPr: 'Kompensation − P0 — ΔNiederschlag (mm/Tag)',
  };
  for (const f of fields) {
    const o = document.createElement('option');
    o.value = f.id; o.textContent = labels[f.id] || f.title;
    select.appendChild(o);
  }
  const cache = {};
  async function paint(id) {
    const meta = fields.find(f => f.id === id);
    let fd = cache[id];
    if (!fd) { fd = await fetch('/fields/' + id + '.json').then(r => r.json()); cache[id] = fd; }
    const ctx = canvas.getContext('2d');
    const nlat = fd.lat.length, nlon = fd.lon.length;
    const cw = canvas.width / nlon, ch = canvas.height / nlat;
    const isAbs = meta.kind === 'abs';
    const isPr = fd.unit === 'mm/day';
    const vmax = Math.max(Math.abs(fd.tmin), Math.abs(fd.tmax));
    for (let r = 0; r < nlat; r++) {
      for (let c = 0; c < nlon; c++) {
        const v = fd.T[r][c];
        ctx.fillStyle = isAbs ? seqColor(v, fd.tmin, fd.tmax) : (isPr ? prColor(v, vmax) : divColor(v, vmax));
        ctx.fillRect(c * cw, r * ch, cw + 1, ch + 1);
      }
    }
    // colourbar + caption
    const lo = document.getElementById('m3-cbar-lo'), hi = document.getElementById('m3-cbar-hi');
    const ramp = document.getElementById('m3-cbar-ramp'), unit = document.getElementById('m3-cbar-unit');
    const win = document.getElementById('m3-field-window');
    if (lo) lo.textContent = fd.tmin.toFixed(isPr ? 2 : 1);
    if (hi) hi.textContent = (fd.tmax > 0 ? '+' : '') + fd.tmax.toFixed(isPr ? 2 : 1);
    if (unit) unit.textContent = ' ' + (fd.unit === 'degC' ? '°C' : fd.unit);
    if (win) win.textContent = fd.window || '';
    if (ramp) {
      const stops = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6, vv = fd.tmin + t * (fd.tmax - fd.tmin);
        stops.push((isAbs ? seqColor(vv, fd.tmin, fd.tmax) : (isPr ? prColor(vv, vmax) : divColor(vv, vmax))) + ' ' + (t * 100) + '%');
      }
      ramp.style.background = 'linear-gradient(90deg,' + stops.join(',') + ')';
    }
  }
  select.addEventListener('change', () => paint(select.value));
  select.value = 'M3_CO2_2X_dT';
  await paint(select.value);
}

// =====================================================================
// FIG M3/04 — zonal mean dT profiles vs latitude
// =====================================================================
function drawZonal(svg, eq) {
  clear(svg);
  const W = 600, H = 420, mL = 48, mR = 16, mT = 14, mB = 40;
  const pw = W - mL - mR, ph = H - mT - mB;
  const series = [
    { key: 'CO2_2X_vs_P0', color: C.ember, label: '2×CO₂' },
    { key: 'SOLAR_vs_P0', color: C.cyan, label: 'Solar −2%' },
    { key: 'COMBINED_vs_P0', color: C.violet, label: 'Kombination' },
  ];
  const yLo = -14, yHi = 12;
  const X = lat => mL + (lat + 90) / 180 * pw;
  const Y = v => mT + (yHi - v) / (yHi - yLo) * ph;
  // grid + zero line
  el('rect', { x: mL, y: mT, width: pw, height: ph, fill: 'none', stroke: C.rule, 'stroke-width': 1 }, svg);
  for (const v of [-10, -5, 0, 5, 10]) {
    el('line', { x1: mL, y1: Y(v), x2: mL + pw, y2: Y(v), stroke: v === 0 ? C.mute : C.rule, 'stroke-width': v === 0 ? 1 : 0.5, 'stroke-dasharray': v === 0 ? '' : '2 3' }, svg);
    txt(svg, mL - 6, Y(v) + 3, (v > 0 ? '+' : '') + v, { anchor: 'end', mono: true, size: 10, fill: C.paper2 });
  }
  for (const lat of [-90, -45, 0, 45, 90]) {
    txt(svg, X(lat), H - mB + 16, lat + '°', { anchor: 'middle', mono: true, size: 10, fill: C.paper2 });
  }
  txt(svg, mL + pw / 2, H - 6, 'geographische Breite', { anchor: 'middle', size: 11 });
  txt(svg, mL + 4, mT + 12, 'ΔT (K)', { size: 10, fill: C.mute, mono: true });
  for (const s of series) {
    const c = eq.comparisons[s.key]; if (!c || !c.zonal) continue;
    const pts = c.zonal.lat.map((la, i) => [la, c.zonal.dT[i]]).sort((a, b) => a[0] - b[0]);
    let d = '';
    for (const [la, v] of pts) d += (d ? 'L' : 'M') + X(la).toFixed(1) + ' ' + Y(v).toFixed(1) + ' ';
    el('path', { d, fill: 'none', stroke: s.color, 'stroke-width': 2.2 }, svg);
  }
  // legend
  let lx = mL + 12;
  for (const s of series) {
    el('line', { x1: lx, y1: mT + 16, x2: lx + 18, y2: mT + 16, stroke: s.color, 'stroke-width': 2.5 }, svg);
    txt(svg, lx + 24, mT + 19, s.label, { size: 10.5, fill: C.paper2 });
    lx += 24 + s.label.length * 7 + 22;
  }
}

// =====================================================================
// FIG M3/07 — ensemble signal-to-noise bars (Combined vs P0)
// =====================================================================
function drawSN(svg, ens) {
  clear(svg);
  const W = 1200, H = 384, mL = 220, mR = 90, mT = 20, mB = 64;
  const pw = W - mL - mR, ph = H - mT - mB;
  const names = {
    precip: 'Niederschlag', GMT: 'Mitteltemperatur', sic: 'Meereis',
    spatial_variance: 'räuml. Varianz', EP_gradient: 'Äq.-Pol-Gradient', TOA: 'Strahlungsbilanz',
  };
  const d = ens.deltas_vs_control.COMBINED;
  const rows = Object.keys(names).map(k => ({ k, name: names[k], sn: d[k].signal_to_noise }))
    .sort((a, b) => b.sn - a.sn);
  const xMax = 16;
  const X = v => mL + Math.min(v, xMax) / xMax * pw;
  const bh = ph / rows.length * 0.62, gap = ph / rows.length;
  // axis ticks + threshold
  for (const t of [0, 2, 5, 10, 15]) {
    el('line', { x1: X(t), y1: mT, x2: X(t), y2: mT + ph, stroke: t === 2 ? C.mint : C.rule, 'stroke-width': t === 2 ? 1.2 : 0.5, 'stroke-dasharray': t === 2 ? '4 3' : '2 4' }, svg);
    txt(svg, X(t), mT + ph + 16, String(t), { anchor: 'middle', mono: true, size: 10, fill: C.paper2 });
  }
  txt(svg, X(2), mT - 6, 'Schwelle S/N ≈ 2', { anchor: 'middle', size: 9.5, fill: C.mint, italic: true });
  txt(svg, mL + pw / 2, H - 8, 'Signal-Rausch-Verhältnis  |Δ| / Rauschen', { anchor: 'middle', size: 11 });
  rows.forEach((r, i) => {
    const y = mT + i * gap + (gap - bh) / 2;
    const robust = r.sn >= 2;
    el('rect', { x: mL, y, width: X(r.sn) - mL, height: bh, rx: 3, fill: robust ? C.mint : C.mute, opacity: robust ? 0.9 : 0.5 }, svg);
    txt(svg, mL - 12, y + bh / 2 + 4, r.name, { anchor: 'end', size: 12.5, fill: C.paper });
    txt(svg, X(r.sn) + 8, y + bh / 2 + 4, r.sn.toFixed(1), { mono: true, size: 12, fill: robust ? C.mint : C.mute });
  });
  // control annotation
  const co2 = ens.deltas_vs_control.CO2_2X;
  txt(svg, mL, mT + ph + 34, `Kontrolle 2×CO₂-Signal: Temperatur S/N ≈ ${co2.GMT.signal_to_noise.toFixed(0)}, Niederschlag ≈ ${co2.precip.signal_to_noise.toFixed(0)} (Methode erkennt echte Signale).`, { size: 10.5, fill: C.mute, italic: true });
}

// =====================================================================
// FIG M3/08 — termination shock time series (GMT + TOA dual axis)
// =====================================================================
function drawTermination(svg, term) {
  clear(svg);
  const W = 1200, H = 460, mL = 70, mR = 78, mT = 24, mB = 50;
  const pw = W - mL - mR, ph = H - mT - mB;
  const s = term.series_excerpt;
  const yr0 = s[0].year, yr1 = s[s.length - 1].year;
  const gLo = 281, gHi = 288;     // GMT axis (K)
  const tLo = -1, tHi = 4;        // TOA axis (W/m2)
  const X = y => mL + (y - yr0) / (yr1 - yr0) * pw;
  const YG = v => mT + (gHi - v) / (gHi - gLo) * ph;
  const YT = v => mT + (tHi - v) / (tHi - tLo) * ph;
  el('rect', { x: mL, y: mT, width: pw, height: ph, fill: 'none', stroke: C.rule, 'stroke-width': 1 }, svg);
  // GMT grid (left)
  for (const v of [282, 284, 286, 288]) {
    el('line', { x1: mL, y1: YG(v), x2: mL + pw, y2: YG(v), stroke: C.rule, 'stroke-width': 0.5, 'stroke-dasharray': '2 4' }, svg);
    txt(svg, mL - 8, YG(v) + 3, String(v), { anchor: 'end', mono: true, size: 10, fill: C.ember });
  }
  txt(svg, mL - 8, mT - 8, 'GMT (K)', { anchor: 'start', size: 10, fill: C.ember, mono: true });
  // TOA ticks (right)
  for (const v of [-1, 0, 1, 2, 3, 4]) {
    txt(svg, mL + pw + 8, YT(v) + 3, (v > 0 ? '+' : '') + v, { anchor: 'start', mono: true, size: 10, fill: C.cyan });
  }
  txt(svg, mL + pw + 8, mT - 8, 'TOA (W/m²)', { anchor: 'end', size: 10, fill: C.cyan, mono: true });
  // reference equilibrium levels
  for (const [lvl, lab, col] of [[term.reference.Combined_GMT_K, 'Combined-Gleichgewicht', C.violet], [term.reference.CO2_2X_GMT_K, '2×CO₂-Gleichgewicht', C.ember]]) {
    el('line', { x1: mL, y1: YG(lvl), x2: mL + pw, y2: YG(lvl), stroke: col, 'stroke-width': 1, 'stroke-dasharray': '6 5', opacity: 0.6 }, svg);
    txt(svg, mL + pw - 4, YG(lvl) - 5, lab, { anchor: 'end', size: 9.5, fill: col, italic: true });
  }
  // termination marker at year 35
  const xt = X(35);
  el('line', { x1: xt, y1: mT, x2: xt, y2: mT + ph, stroke: C.rose, 'stroke-width': 1.4, 'stroke-dasharray': '4 3' }, svg);
  txt(svg, xt + 6, mT + 14, 'Termination (Solar 0.98→1.0)', { size: 10, fill: C.rose, italic: true });
  txt(svg, X(yr0) + 4, mT + ph - 8, 'Phase A · kompensiert', { size: 10, fill: C.mute });
  txt(svg, xt + 6, mT + ph - 8, 'Phase B · Continuation', { size: 10, fill: C.mute });
  // TOA line
  let dT = '';
  s.forEach(p => { dT += (dT ? 'L' : 'M') + X(p.year).toFixed(1) + ' ' + YT(p.toa).toFixed(1) + ' '; });
  el('path', { d: dT, fill: 'none', stroke: C.cyan, 'stroke-width': 2, opacity: 0.85 }, svg);
  s.forEach(p => el('circle', { cx: X(p.year), cy: YT(p.toa), r: 3, fill: C.cyan }, svg));
  // GMT line
  let dG = '';
  s.forEach(p => { dG += (dG ? 'L' : 'M') + X(p.year).toFixed(1) + ' ' + YG(p.gmt).toFixed(1) + ' '; });
  el('path', { d: dG, fill: 'none', stroke: C.ember, 'stroke-width': 2.6 }, svg);
  s.forEach(p => el('circle', { cx: X(p.year), cy: YG(p.gmt), r: 3.6, fill: C.ember, stroke: C.paper, 'stroke-width': 1 }, svg));
  // x ticks
  for (const p of s) txt(svg, X(p.year), mT + ph + 16, 'J' + p.year, { anchor: 'middle', mono: true, size: 9.5, fill: C.paper2 });
  txt(svg, mL + pw / 2, H - 8, 'Modelljahr (Auszug; volle 55-J-Reihe auf ext4)', { anchor: 'middle', size: 11 });
  // legend
  el('line', { x1: mL + 12, y1: mT + 14, x2: mL + 30, y2: mT + 14, stroke: C.ember, 'stroke-width': 2.6 }, svg);
  txt(svg, mL + 36, mT + 17, 'GMT', { size: 10.5, fill: C.paper2 });
  el('line', { x1: mL + 90, y1: mT + 14, x2: mL + 108, y2: mT + 14, stroke: C.cyan, 'stroke-width': 2 }, svg);
  txt(svg, mL + 114, mT + 17, 'TOA', { size: 10.5, fill: C.paper2 });
}

// =====================================================================
// FIG M3/03b — rotating orthographic globe of the real P0 control field
// =====================================================================
function shadeHex(hex, f) {
  const [r, g, b] = hex2rgb(hex);
  return rgb2hex([r * f, g * f, b * f]);
}
let globeRAF = null;
function startGlobe(canvas, fd) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const R = Math.min(W, H) * 0.43;
  const cx = W / 2, cy = H / 2;
  const nlat = fd.lat.length, nlon = fd.lon.length;
  const tilt = 18 * Math.PI / 180, ct = Math.cos(tilt), st = Math.sin(tilt);
  const dLat = Math.PI / nlat, dLon = 2 * Math.PI / nlon, D2R = Math.PI / 180;
  function proj(la, lo) {
    const cla = Math.cos(la), x = cla * Math.sin(lo), y = Math.sin(la), z = cla * Math.cos(lo);
    const y2 = y * ct - z * st, z2 = y * st + z * ct;
    return { z2, sx: cx + R * x, sy: cy - R * y2 };
  }
  function frame(rotRad) {
    ctx.clearRect(0, 0, W, H);
    // soft halo + base sphere
    const g = ctx.createRadialGradient(cx, cy - R * 0.25, R * 0.2, cx, cy, R * 1.3);
    g.addColorStop(0, 'rgba(94,198,232,0.10)'); g.addColorStop(1, 'rgba(19,28,43,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.3, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, R + 1, 0, 6.2832); ctx.fillStyle = '#0a0f17'; ctx.fill();
    for (let r = 0; r < nlat; r++) {
      const la0 = fd.lat[r] * D2R;
      for (let c = 0; c < nlon; c++) {
        const lo0 = fd.lon[c] * D2R + rotRad;
        const pc = proj(la0, lo0);
        if (pc.z2 <= 0.02) continue;
        const c0 = proj(la0 - dLat / 2, lo0 - dLon / 2);
        const c1 = proj(la0 - dLat / 2, lo0 + dLon / 2);
        const c2 = proj(la0 + dLat / 2, lo0 + dLon / 2);
        const c3 = proj(la0 + dLat / 2, lo0 - dLon / 2);
        if (c0.z2 <= 0 || c1.z2 <= 0 || c2.z2 <= 0 || c3.z2 <= 0) continue;
        ctx.fillStyle = shadeHex(seqColor(fd.T[r][c], fd.tmin, fd.tmax), 0.5 + 0.5 * pc.z2);
        ctx.beginPath();
        ctx.moveTo(c0.sx, c0.sy); ctx.lineTo(c1.sx, c1.sy);
        ctx.lineTo(c2.sx, c2.sy); ctx.lineTo(c3.sx, c3.sy); ctx.closePath();
        ctx.fill();
      }
    }
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832);
    ctx.strokeStyle = 'rgba(243,236,224,0.22)'; ctx.lineWidth = 1; ctx.stroke();
  }
  let rot = 0.6, last = null;
  function loop(ts) {
    if (last === null) last = ts;
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
    rot += dt * 0.16; // ~9°/s, slow drift
    frame(rot);
    globeRAF = requestAnimationFrame(loop);
  }
  if (globeRAF) cancelAnimationFrame(globeRAF);
  globeRAF = requestAnimationFrame(loop);
}

// ---- boot ----
function safe(label, fn) { try { fn(); } catch (e) { console.error('[m3] ' + label, e); } }

async function init() {
  initBackground();
  initNav();
  let data;
  try { data = await fetch('/m3_data.json').then(r => r.json()); }
  catch (e) { console.error('[m3] m3_data.json load failed', e); return; }
  const surf = document.getElementById('m3-surface');
  if (surf) safe('surface', () => drawSurface(surf, data.screening));
  const heat = document.getElementById('m3-heat-gmt');
  if (heat) safe('heatmap', () => drawHeatmap(heat, data.screening));
  const zon = document.getElementById('m3-zonal');
  if (zon) safe('zonal', () => drawZonal(zon, data.equilibrium));
  const sn = document.getElementById('m3-sn');
  if (sn) safe('sn', () => drawSN(sn, data.ensemble));
  const term = document.getElementById('m3-termination');
  if (term) safe('termination', () => drawTermination(term, data.termination));
  await setupFieldViewer();
  const globe = document.getElementById('m3-globe');
  if (globe) {
    try {
      const fdGlobe = await fetch('/fields/M3_P0_T.json').then(r => r.json());
      safe('globe', () => startGlobe(globe, fdGlobe));
    } catch (e) { console.error('[m3] globe field load failed', e); }
  }
  safe('glossary', () => linkGlossaryTerms(document.getElementById('app') || document.body));
  safe('tooltips', () => initTooltips(document));
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
