const NS = 'http://www.w3.org/2000/svg';

export const COL = {
  paper:   'oklch(0.96 0.015 80)',
  paper2:  'oklch(0.82 0.020 80)',
  mute:    'oklch(0.65 0.025 240)',
  mute2:   'oklch(0.50 0.030 240)',
  rule:    'oklch(0.36 0.04 250)',
  ruleSoft:'oklch(0.30 0.035 250 / 0.5)',
  ember:   'oklch(0.72 0.18 50)',
  ember2:  'oklch(0.58 0.20 30)',
  cyan:    'oklch(0.78 0.13 220)',
  mint:    'oklch(0.80 0.10 160)',
  violet:  'oklch(0.66 0.16 290)',
  rose:    'oklch(0.74 0.19 355)',
};

function el(tag, attrs, parent) {
  const n = document.createElementNS(NS, tag);
  if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
}

function text(parent, x, y, content, opts = {}) {
  const t = el('text', {
    x, y,
    'font-family': opts.font || 'JetBrains Mono',
    'font-size': opts.size || 10,
    fill: opts.fill || COL.mute,
    'text-anchor': opts.anchor || 'start',
  }, parent);
  if (opts.style) t.setAttribute('style', opts.style);
  t.textContent = content;
  return t;
}

function fmt(v, p = 2) {
  if (Math.abs(v) >= 1e6) return (v / 1e9).toFixed(2) + '·10⁹';
  if (Math.abs(v) >= 1e3) return v.toFixed(0);
  return v.toFixed(p);
}

export function histogram(svg, hist, opts = {}) {
  const W = svg.viewBox.baseVal.width;
  const H = svg.viewBox.baseVal.height;
  const padL = opts.padL ?? 56;
  const padR = opts.padR ?? 22;
  const padT = opts.padT ?? 44;
  const padB = opts.padB ?? 44;
  const color = opts.color || COL.ember;
  const colorSoft = opts.colorSoft || COL.ember2;
  const accent = opts.accent || COL.cyan;

  const { lo, hi, w, bins } = hist;
  const xLo = opts.xLo ?? lo;
  const xHi = opts.xHi ?? hi;
  const maxBin = Math.max(...bins);

  const xs = v => padL + ((v - xLo) / (xHi - xLo)) * (W - padL - padR);
  const ys = c => padT + (1 - c / maxBin) * (H - padT - padB);

  const defs = el('defs', null, svg);
  const gradId = 'g_' + Math.random().toString(36).slice(2, 8);
  const lg = el('linearGradient', { id: gradId, x1: 0, x2: 0, y1: 0, y2: 1 }, defs);
  el('stop', { offset: '0%', 'stop-color': color, 'stop-opacity': 0.9 }, lg);
  el('stop', { offset: '100%', 'stop-color': colorSoft, 'stop-opacity': 0.35 }, lg);

  const yTicks = 4;
  for (let i = 0; i <= yTicks; i++) {
    const v = (maxBin / yTicks) * i;
    const y = ys(v);
    el('line', {
      x1: padL, x2: W - padR, y1: y, y2: y,
      stroke: COL.ruleSoft, 'stroke-dasharray': '1 3',
    }, svg);
  }

  const n = bins.length;
  const barW = (W - padL - padR) / n;
  bins.forEach((c, i) => {
    const x = padL + i * barW;
    const y = ys(c);
    const h = (H - padT - padB) - (y - padT);
    el('rect', {
      x: x + 0.5, y, width: Math.max(0, barW - 1), height: h,
      fill: `url(#${gradId})`,
      stroke: color,
      'stroke-width': 0.4,
      'stroke-opacity': 0.6,
    }, svg);
  });

  el('line', {
    x1: padL, x2: W - padR, y1: H - padB, y2: H - padB,
    stroke: COL.rule,
  }, svg);

  const xTicks = opts.xTicks || 5;
  for (let i = 0; i <= xTicks; i++) {
    const v = xLo + (xHi - xLo) * (i / xTicks);
    const x = xs(v);
    el('line', { x1: x, x2: x, y1: H - padB, y2: H - padB + 4, stroke: COL.rule }, svg);
    text(svg, x, H - padB + 16, opts.xFmt ? opts.xFmt(v) : fmt(v, 1),
      { anchor: 'middle', fill: COL.mute, size: 9.5 });
  }
  if (opts.xLabel) {
    text(svg, (padL + W - padR) / 2, H - 6, opts.xLabel,
      { anchor: 'middle', font: 'IBM Plex Sans', size: 10.5, fill: COL.mute2 });
  }

  const ms = opts.markers || [];
  const estW = s => Math.max(20, (s || '').length * 5.5);
  const innerL = padL + 40, innerR = W - padR - 40;
  function anchorAt(x) {
    if (x < innerL) return { anchor: 'start', dx: 2 };
    if (x > innerR) return { anchor: 'end',   dx: -2 };
    return { anchor: 'middle', dx: 0 };
  }
  function bbox(x, w, anchor) {
    if (anchor === 'start') return [x, x + w];
    if (anchor === 'end')   return [x - w, x];
    return [x - w / 2, x + w / 2];
  }

  ms.forEach(m => {
    const x = xs(m.value);
    const isP0 = m.kind === 'P0';
    el('line', {
      x1: x, x2: x, y1: padT - 4, y2: H - padB,
      stroke: isP0 ? accent : COL.paper,
      'stroke-width': isP0 ? 1.4 : 1,
      'stroke-dasharray': isP0 ? '3 3' : 'none',
      opacity: isP0 ? 0.95 : 0.55,
    }, svg);
  });

  const quants = ms
    .map((m, i) => ({ m, i, x: xs(m.value) }))
    .filter(o => o.m.kind !== 'P0')
    .sort((a, b) => a.x - b.x);
  const rowsY = [padT - 6, padT - 20];
  const lastRight = [-Infinity, -Infinity];
  quants.forEach(o => {
    const a = anchorAt(o.x);
    const w = estW(o.m.label);
    const [, rEnd] = bbox(o.x + a.dx, w, a.anchor);
    const [lStart] = bbox(o.x + a.dx, w, a.anchor);
    let row = 0;
    if (lStart < lastRight[0] + 4 && lStart >= lastRight[1] + 4 - 0) row = 1;
    else if (lStart < lastRight[0] + 4) row = 1;
    lastRight[row] = rEnd;
    text(svg, o.x + a.dx, rowsY[row], o.m.label,
      { anchor: a.anchor, size: 9, fill: COL.paper2, font: 'JetBrains Mono' });
  });

  const p0s = ms
    .map((m, i) => ({ m, i, x: xs(m.value) }))
    .filter(o => o.m.kind === 'P0')
    .sort((a, b) => a.x - b.x);
  let lastP0R = -Infinity;
  p0s.forEach(o => {
    const a = anchorAt(o.x);
    const w = estW(o.m.label);
    const [lStart, rEnd] = bbox(o.x + a.dx, w, a.anchor);
    const ty = lStart < lastP0R + 4 ? padT - 38 : padT - 34;
    if (ty === padT - 34) lastP0R = rEnd;
    text(svg, o.x + a.dx, ty, o.m.label,
      { anchor: a.anchor, size: 9, fill: accent, font: 'JetBrains Mono' });
  });

  text(svg, 14, padT + 4, '#', { fill: COL.mute2, size: 9 });
}

export function scatter(svg, xs_arr, ys_arr, opts = {}) {
  const W = svg.viewBox.baseVal.width;
  const H = svg.viewBox.baseVal.height;
  const padL = opts.padL ?? 50;
  const padR = opts.padR ?? 18;
  const padT = opts.padT ?? 18;
  const padB = opts.padB ?? 38;
  const color = opts.color || COL.ember;

  // background contrast
  el('rect', {
    x: 0, y: 0, width: W, height: H,
    fill: 'oklch(0.16 0.035 250 / 0.55)', rx: 8,
  }, svg);

  const xRawLo = Math.min(...xs_arr);
  const xRawHi = Math.max(...xs_arr);
  const xRange = xRawHi - xRawLo || 1;
  const xLo = opts.xLo ?? (xRawLo - xRange * 0.04);
  const xHi = opts.xHi ?? (xRawHi + xRange * 0.04);
  const yRawLo = Math.min(...ys_arr);
  const yRawHi = Math.max(...ys_arr);
  const yRange = yRawHi - yRawLo || 1;
  const yLo = opts.yLo ?? (yRawLo - yRange * 0.04);
  const yHi = opts.yHi ?? (yRawHi + yRange * 0.04);

  const sx = v => padL + ((v - xLo) / (xHi - xLo)) * (W - padL - padR);
  const sy = v => padT + (1 - (v - yLo) / (yHi - yLo)) * (H - padT - padB);

  [0.25, 0.5, 0.75].forEach(f => {
    const y = padT + f * (H - padT - padB);
    el('line', { x1: padL, x2: W - padR, y1: y, y2: y,
      stroke: COL.ruleSoft, 'stroke-dasharray': '1 3' }, svg);
    const x = padL + f * (W - padL - padR);
    el('line', { x1: x, x2: x, y1: padT, y2: H - padB,
      stroke: COL.ruleSoft, 'stroke-dasharray': '1 3' }, svg);
  });

  el('line', { x1: padL, x2: W - padR, y1: H - padB, y2: H - padB, stroke: COL.rule }, svg);
  el('line', { x1: padL, x2: padL, y1: padT, y2: H - padB, stroke: COL.rule }, svg);

  const n = xs_arr.length;
  const stride = Math.max(1, Math.floor(n / (opts.maxPoints || 500)));
  const smallN = n <= 40;
  const defR = smallN ? 3.6 : 1.4;
  const defOpacity = smallN ? 0.9 : 0.32;
  for (let i = 0; i < n; i += stride) {
    el('circle', {
      cx: sx(xs_arr[i]).toFixed(1),
      cy: sy(ys_arr[i]).toFixed(1),
      r: opts.r ?? defR,
      fill: color, 'fill-opacity': opts.opacity ?? defOpacity,
    }, svg);
  }

  [xLo, (xLo + xHi) / 2, xHi].forEach(v => {
    text(svg, sx(v), H - padB + 14, opts.xFmt ? opts.xFmt(v) : fmt(v, 2),
      { anchor: 'middle', size: 9, fill: COL.mute });
  });
  [yLo, (yLo + yHi) / 2, yHi].forEach(v => {
    text(svg, padL - 6, sy(v) + 3, opts.yFmt ? opts.yFmt(v) : fmt(v, 2),
      { anchor: 'end', size: 9, fill: COL.mute });
  });

  if (opts.xLabel) text(svg, (padL + W - padR) / 2, H - 4, opts.xLabel,
    { anchor: 'middle', font: 'IBM Plex Sans', size: 10, fill: COL.mute2 });
  if (opts.yLabel) {
    const t = text(svg, 12, (padT + H - padB) / 2, opts.yLabel,
      { anchor: 'middle', font: 'IBM Plex Sans', size: 10, fill: COL.mute2 });
    t.setAttribute('transform', `rotate(-90, 12, ${(padT + H - padB) / 2})`);
  }
  if (opts.title) text(svg, padL, padT - 6, opts.title,
    { font: 'IBM Plex Sans', size: 10, fill: COL.paper2 });
  if (opts.corr !== undefined) {
    text(svg, W - padR, padT - 6, 'ρ = ' + opts.corr.toFixed(2),
      { anchor: 'end', size: 10, fill: color });
  }

  if (opts.p0) {
    const px = sx(opts.p0.x), py = sy(opts.p0.y);
    el('circle', { cx: px, cy: py, r: 5, fill: 'none',
      stroke: COL.cyan, 'stroke-width': 1.4 }, svg);
    el('circle', { cx: px, cy: py, r: 2, fill: COL.cyan }, svg);
  }
}

export function ranking(container, rows, opts = {}) {
  container.innerHTML = '';
  rows.forEach(r => {
    const row = document.createElement('div');
    row.className = 'rkrow';
    row.innerHTML = `
      <div class="rkk">
        <span class="rks">${r.symbol}</span>
        <span class="rkn">${r.name}</span>
      </div>
      <div class="rkbar">
        <div class="rkfill ${r.dim || ''}" style="width: ${(Math.abs(r.value) * 100).toFixed(1)}%"></div>
      </div>
      <span class="rkv">${r.value >= 0 ? '+' : '−'}${Math.abs(r.value).toFixed(3)}</span>
    `;
    container.appendChild(row);
  });
}

export function forest(svg, rows, opts = {}) {
  const W = svg.viewBox.baseVal.width;
  const H = svg.viewBox.baseVal.height;
  const padL = opts.padL ?? 140;
  const padR = opts.padR ?? 22;
  const padT = opts.padT ?? 44;
  const padB = opts.padB ?? 44;

  const allVals = rows.flatMap(r => [r.q05, r.q95, r.q50]);
  const xLo = opts.xLo ?? Math.min(...allVals);
  const xHi = opts.xHi ?? Math.max(...allVals);
  const xs = v => padL + ((v - xLo) / (xHi - xLo)) * (W - padL - padR);

  // x-axis
  const xTicks = opts.xTicks || 5;
  for (let i = 0; i <= xTicks; i++) {
    const v = xLo + (xHi - xLo) * (i / xTicks);
    const x = xs(v);
    el('line', { x1: x, x2: x, y1: H - padB, y2: H - padB + 4, stroke: COL.rule }, svg);
    text(svg, x, H - padB + 16, opts.xFmt ? opts.xFmt(v) : fmt(v, 1),
      { anchor: 'middle', fill: COL.mute, size: 9.5 });
  }
  if (opts.xLabel) {
    text(svg, (padL + W - padR) / 2, H - 6, opts.xLabel,
      { anchor: 'middle', font: 'IBM Plex Sans', size: 10.5, fill: COL.mute2 });
  }

  const kindColor = {
    P0: COL.cyan,
    P1: COL.ember,
    P2: COL.rose,
  };

  const n = rows.length;
  rows.forEach((r, i) => {
    const y = padT + ((i + 0.5) / n) * (H - padT - padB);
    const col = kindColor[r.kind] || COL.mute;
    // whisker
    el('line', {
      x1: xs(r.q05), x2: xs(r.q95), y1: y, y2: y,
      stroke: col, 'stroke-width': 1.8, opacity: 0.9,
    }, svg);
    // caps
    el('line', { x1: xs(r.q05), x2: xs(r.q05), y1: y - 4, y2: y + 4, stroke: col, 'stroke-width': 1.5 }, svg);
    el('line', { x1: xs(r.q95), x2: xs(r.q95), y1: y - 4, y2: y + 4, stroke: col, 'stroke-width': 1.5 }, svg);
    // median dot
    el('circle', {
      cx: xs(r.q50), cy: y, r: 3.2,
      fill: col, stroke: COL.paper, 'stroke-width': 1,
    }, svg);
    // label
    text(svg, 14, y + 3, r.label,
      { anchor: 'start', font: 'JetBrains Mono', size: 9, fill: COL.paper2 });
  });

  // P0 anchor line
  if (opts.p0 != null) {
    const ax = xs(opts.p0);
    el('line', {
      x1: ax, x2: ax, y1: padT - 4, y2: H - padB,
      stroke: COL.cyan, 'stroke-width': 1.4, 'stroke-dasharray': '4 4', opacity: 0.9,
    }, svg);
    text(svg, ax + 4, padT - 6, 'P0 ' + fmt(opts.p0),
      { anchor: 'start', font: 'JetBrains Mono', size: 9, fill: COL.cyan });
  }
}

export function tornado(svg, entries, opts = {}) {
  if (entries.length === 0) return;
  const W = svg.viewBox.baseVal.width;
  const H = svg.viewBox.baseVal.height;
  const padL = opts.padL ?? 196;
  const padR = opts.padR ?? 58;
  const padT = opts.padT ?? 44;
  const padB = opts.padB ?? 44;

  // background contrast
  el('rect', {
    x: 0, y: 0, width: W, height: H,
    fill: 'oklch(0.16 0.035 250 / 0.55)', rx: 8,
  }, svg);

  const allLow = Math.min(...entries.map(e => e.output_low));
  const allHigh = Math.max(...entries.map(e => e.output_high));
  const baseline = opts.baseline ?? (allLow + allHigh) / 2;
  const dataMin = Math.min(allLow, baseline);
  const dataMax = Math.max(allHigh, baseline);
  const xPad = (dataMax - dataMin) * 0.05 || 0.5;
  const xLo = opts.xLo ?? dataMin - xPad;
  const xHi = opts.xHi ?? dataMax + xPad;
  const xs = v => padL + ((v - xLo) / (xHi - xLo)) * (W - padL - padR);

  // x-axis
  const xTicks = opts.xTicks || 5;
  for (let i = 0; i <= xTicks; i++) {
    const v = xLo + (xHi - xLo) * (i / xTicks);
    const x = xs(v);
    el('line', { x1: x, x2: x, y1: H - padB, y2: H - padB + 4, stroke: COL.rule }, svg);
    text(svg, x, H - padB + 16, opts.xFmt ? opts.xFmt(v) : fmt(v, 2),
      { anchor: 'middle', fill: COL.mute, size: 9.5 });
  }
  if (opts.xLabel) {
    text(svg, (padL + W - padR) / 2, H - 6, opts.xLabel,
      { anchor: 'middle', font: 'IBM Plex Sans', size: 10.5, fill: COL.mute2 });
  }

  // Null-Linie (Nullpunkt), falls 0 im sichtbaren Bereich liegt
  if (0 > xLo && 0 < xHi) {
    const zx = xs(0);
    el('line', {
      x1: zx, x2: zx, y1: padT, y2: H - padB,
      stroke: COL.mute2, 'stroke-dasharray': '2 3', 'stroke-width': 1,
    }, svg);
    text(svg, zx, H - padB - 5, '0', { anchor: 'middle', font: 'JetBrains Mono', size: 9, fill: COL.mute2 });
  }

  // Bezugslinie: Median/Basiswert — deutlich sichtbar + beschriftet
  const bx = xs(baseline);
  el('line', {
    x1: bx, x2: bx, y1: padT, y2: H - padB,
    stroke: COL.paper2, 'stroke-dasharray': '5 3', 'stroke-width': 1.7,
  }, svg);
  text(svg, bx, padT - 6, 'Median ' + (opts.xFmt ? opts.xFmt(baseline) : fmt(baseline, 2)),
    { anchor: 'middle', font: 'JetBrains Mono', size: 9.5, fill: COL.paper2 });

  const sorted = entries.slice().sort((a, b) => b.abs_effect - a.abs_effect);
  const maxRows = opts.maxRows ?? 8;
  const top = sorted.slice(0, maxRows);
  const n = top.length;
  const availH = H - padT - padB;
  const bandH = availH / n;
  const barH = Math.min(16, Math.max(12, bandH * 0.55));
  const trunc = (s, max) => s.length > max ? s.slice(0, max) + '…' : s;

  top.forEach((e, i) => {
    const yCtr = padT + (i + 0.5) * bandH;
    const y = yCtr - barH / 2;
    const l = xs(e.output_low);
    const r = xs(e.output_high);
    const left = Math.min(l, r);
    const width = Math.abs(r - l);
    const barColor = e.effect < 0 ? COL.cyan : COL.ember;

    el('rect', {
      x: left, y, width, height: barH,
      fill: barColor, rx: 2, ry: 2, opacity: 0.85,
    }, svg);

    const cleanName = e.parameter.replace(/_p[012](_m[01])?$/, '');
    text(svg, padL - 12, yCtr + 4, trunc(cleanName, 22),
      { anchor: 'end', font: 'IBM Plex Sans', size: 12.5, fill: COL.paper });

    const sign = e.effect >= 0 ? '+' : '';
    text(svg, Math.max(l, r) + 7, yCtr + 4, sign + fmt(e.effect, 2),
      { anchor: 'start', font: 'JetBrains Mono', size: 10.5, fill: COL.paper2 });
  });
}

export function swarm(svg, trajectories, band, opts = {}) {
  if (!band) band = { x: [], lo: [], hi: [], med: [] };
  const W = svg.viewBox.baseVal.width;
  const H = svg.viewBox.baseVal.height;
  const padL = opts.padL ?? 50;
  const padR = opts.padR ?? 18;
  const padT = opts.padT ?? 18;
  const padB = opts.padB ?? 38;

  // background contrast
  el('rect', {
    x: 0, y: 0, width: W, height: H,
    fill: 'oklch(0.16 0.035 250 / 0.55)', rx: 8,
  }, svg);

  const allX = [].concat(band.x || [], ...trajectories.map(t => t.x));
  const xMin = opts.xMin ?? Math.min(...allX);
  const xMax = opts.xMax ?? Math.max(...allX);
  const allY = [].concat(band.lo || [], band.hi || [], band.med || [], ...trajectories.map(t => t.y));
  const yMin = opts.yMin ?? Math.min(...allY);
  const yMax = opts.yMax ?? Math.max(...allY);

  const sx = v => padL + ((v - xMin) / (xMax - xMin || 1)) * (W - padL - padR);
  const sy = v => padT + (1 - (v - yMin) / (yMax - yMin || 1)) * (H - padT - padB);

  const defs = el('defs', null, svg);

  const rbgId = 'rbg_' + Math.random().toString(36).slice(2, 8);
  const rGrad = el('linearGradient', { id: rbgId, x1: 0, x2: 0, y1: 0, y2: 1 }, defs);
  el('stop', { offset: '0%', 'stop-color': 'oklch(0.72 0.16 50)', 'stop-opacity': 0.22 }, rGrad);
  el('stop', { offset: '100%', 'stop-color': 'oklch(0.72 0.16 50)', 'stop-opacity': 0.03 }, rGrad);

  const mgId = 'mg_' + Math.random().toString(36).slice(2, 8);
  const mGrad = el('linearGradient', { id: mgId, x1: padL, x2: W - padR, y1: 0, y2: 0, gradientUnits: 'userSpaceOnUse' }, defs);
  el('stop', { offset: '0%', 'stop-color': COL.cyan }, mGrad);
  el('stop', { offset: '100%', 'stop-color': COL.ember }, mGrad);

  const glowId = 'dg_' + Math.random().toString(36).slice(2, 8);
  const glowF = el('filter', { id: glowId, x: '-10%', y: '-10%', width: '120%', height: '120%' }, defs);
  el('feDropShadow', { dx: 0, dy: 1, stdDeviation: 2, 'flood-color': '#000', 'flood-opacity': 0.3 }, glowF);

  // grid and axis
  [0.25, 0.5, 0.75].forEach(f => {
    const y = padT + f * (H - padT - padB);
    el('line', { x1: padL, x2: W - padR, y1: y, y2: y,
      stroke: COL.ruleSoft, 'stroke-dasharray': '1 3' }, svg);
    const x = padL + f * (W - padL - padR);
    el('line', { x1: x, x2: x, y1: padT, y2: H - padB,
      stroke: COL.ruleSoft, 'stroke-dasharray': '1 3' }, svg);
  });
  el('line', { x1: padL, x2: W - padR, y1: H - padB, y2: H - padB, stroke: COL.rule }, svg);
  el('line', { x1: padL, x2: padL, y1: padT, y2: H - padB, stroke: COL.rule }, svg);

  // numeric ticks
  [xMin, (xMin + xMax) / 2, xMax].forEach(v => {
    text(svg, sx(v), H - padB + 14, opts.xFmt ? opts.xFmt(v) : fmt(v, 2),
      { anchor: 'middle', size: 9, fill: COL.mute });
  });
  [yMin, (yMin + yMax) / 2, yMax].forEach(v => {
    text(svg, padL - 6, sy(v) + 3, opts.yFmt ? opts.yFmt(v) : fmt(v, 2),
      { anchor: 'end', size: 9, fill: COL.mute });
  });

  // individual trajectories
  trajectories.forEach((t, idx) => {
    const hue = 220 + (idx / Math.max(1, trajectories.length - 1)) * (50 - 220);
    const col = `oklch(0.72 0.16 ${hue})`;
    let pts = '';
    for (let i = 0; i < t.x.length; i++) {
      pts += `${sx(t.x[i]).toFixed(1)},${sy(t.y[i]).toFixed(1)} `;
    }
    el('polyline', {
      points: pts.trim(),
      fill: 'none', stroke: col, 'stroke-width': 0.9, opacity: 0.16,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }, svg);
  });

  // ribbon
  if (band.x.length && band.lo.length && band.hi.length) {
    const nx = band.x.length;
    let d = `M ${sx(band.x[0])} ${sy(band.hi[0])}`;
    for (let i = 1; i < nx; i++) d += ` L ${sx(band.x[i])} ${sy(band.hi[i])}`;
    for (let i = nx - 1; i >= 0; i--) d += ` L ${sx(band.x[i])} ${sy(band.lo[i])}`;
    d += ' Z';
    el('path', { d, fill: `url(#${rbgId})`, 'fill-rule': 'evenodd' }, svg);
  }

  // median polyline
  if (band.x.length && band.med.length) {
    let pts = '';
    for (let i = 0; i < band.x.length; i++) {
      pts += `${sx(band.x[i]).toFixed(1)},${sy(band.med[i]).toFixed(1)} `;
    }
    el('polyline', {
      points: pts.trim(),
      fill: 'none', stroke: `url(#${mgId})`, 'stroke-width': 2.2,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      filter: `url(#${glowId})`,
    }, svg);
  }

  if (opts.xLabel) text(svg, (padL + W - padR) / 2, H - 4, opts.xLabel,
    { anchor: 'middle', font: 'IBM Plex Sans', size: 10, fill: COL.mute2 });
  if (opts.yLabel) {
    const t = text(svg, 12, (padT + H - padB) / 2, opts.yLabel,
      { anchor: 'middle', font: 'IBM Plex Sans', size: 10, fill: COL.mute2 });
    t.setAttribute('transform', `rotate(-90, 12, ${(padT + H - padB) / 2})`);
  }
}
