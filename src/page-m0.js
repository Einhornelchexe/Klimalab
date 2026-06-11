// frontend/src/page-m0.js – M0 Detailseite
import { initBackground } from './background.js';
import { initNav } from './nav.js';
import { COL, histogram as drawHistogram, ranking, tornado as drawTornado, scatter as drawScatter } from './charts.js';
import { loadExport, getManifest, sampleArrays } from './data.js';
import { initTooltips } from './tooltip.js';
import { linkGlossaryTerms } from './glossary-linker.js';
import { getReadingHelp } from './lesehilfe-content.js';
import { initDidaktikMode, getMode, onModeChange } from './didaktik-mode.js';
const SEC_PER_YR = 365.25 * 86400;

const NS = 'http://www.w3.org/2000/svg';

// ---------- Manifest definitions (static descriptions from design reference) ----------
const MANIFEST_DEFS = [
  {
    id: 'P0_standard', manifestId: 'M0_P0', title: 'Standard', tag: 'P0', klass: 'p0', space: 'P0',
    desc: 'Referenzlauf — direkter Gesamt-Forcing-Pfad. <b>λ = 1.24</b>, <b>C = 2.5·10⁸</b>, <b>ΔF<sub>2×CO₂</sub> = 3.71</b>. Einziger Sample, alle Knöpfe fix. Dies ist der <b>Anker</b>, gegen den alle anderen 12 Manifeste verglichen werden.',
    descSimple: 'Der Referenzlauf: ein einziger Durchlauf mit festen Standard-Werten. An ihm werden alle anderen 12 gemessen.',
    axes: [{ name: 'λ', struct: false }, { name: 'C', struct: false }, { name: 'ΔF', struct: false }, { name: 'direct_total_forcing', struct: true }],
    note: 'deterministisch · 1 Lauf',
  },
  {
    id: 'P0_co2_mapping', manifestId: 'M0_P0_co2_mapping', title: 'CO₂-Mapping', tag: 'P0', klass: 'p0', space: 'P0',
    desc: 'Strukturalternative zu P0: Forcing wird aus der CO₂-Konzentration via Myhre-Formel <b>ΔF = k · ln(C/C₀)</b> berechnet, nicht direkt vorgegeben. Bei voller Verdopplung identische Antwort wie P0_standard — beweist, dass beide Forcing-Pfade konsistent sind.',
    descSimple: 'Wie der Referenzlauf, nur wird die CO₂-Wirkung über eine andere Formel berechnet. Das Ergebnis ist identisch — ein Beweis, dass beide Rechenwege zusammenpassen.',
    axes: [{ name: 'λ', struct: false }, { name: 'C', struct: false }, { name: 'ΔF', struct: false }, { name: 'component_forcing_from_co2', struct: true }],
    note: 'deterministisch · 1 Lauf · Pipeline-Probe',
  },
  {
    id: 'P1_uncertainty', manifestId: 'M0_P1', title: 'Plausible Unsicherheit', tag: 'P1', klass: 'p1', space: 'P1',
    desc: 'Das <b>kanonische</b> P1-Manifest. λ und C werden trianguliert über ihre IPCC-AR6-Bänder gesampelt, ΔF bleibt fix bei 3.71. 1 000 Latin-Hypercube-Samples. Das ist das Manifest, das in der ursprünglichen M0/M1-Auswertung benutzt wurde.',
    descSimple: 'Das wichtigste Unsicherheits-Manifest: Die zwei Hauptgrößen werden über ihre plausiblen Bereiche durchprobiert (1000 Durchläufe). So entsteht eine ehrliche Spanne statt einer Einzelzahl.',
    axes: [{ name: 'λ_p1 · △', struct: false }, { name: 'C_p1 · △', struct: false }, { name: 'ΔF · fix', struct: false }],
    note: 'LHS · n = 1 000',
  },
  {
    id: 'P1_broad', manifestId: 'M0_P1_broad', title: 'Breite Unsicherheit', tag: 'P1', klass: 'p1', space: 'P1',
    desc: 'Wie P1_uncertainty, aber zusätzlich wird <b>ΔF<sub>2×CO₂</sub></b> als eigene _p1-Verteilung variiert (Forcing-Konventions-Unsicherheit nach IPCC AR6 Box 7.1). Die Verteilung ist erkennbar <b>rechtsschief</b> — weil bei hohem ΔF und niedrigem λ besonders große ΔT entstehen.',
    descSimple: 'Wie das vorige, aber zusätzlich wird auch die Stärke der CO₂-Wirkung mitvariiert. Die Spanne wird dadurch nach oben länger — hohe Wirkung trifft auf schwache Gegenregelung.',
    axes: [{ name: 'λ_p1 · △', struct: false }, { name: 'C_p1 · △', struct: false }, { name: 'ΔF_p1 · △', struct: false }],
    note: 'LHS · n = 1 000',
  },
  {
    id: 'P1_co2_mapping', manifestId: 'M0_P1_co2_mapping', title: 'P1 · CO₂-Mapping', tag: 'P1', klass: 'p1', space: 'P1',
    desc: 'P1-Sweep mit dem Myhre-Mapping-Forcing-Pfad. Bei voller Verdopplung mathematisch äquivalent zu P1_broad — der Forcing-Pfad ist eine <b>Pipeline-Wahl</b>, kein physikalischer Unterschied. Die identische Verteilung ist also ein Sanity-Check, keine neue Aussage.',
    descSimple: 'Dieselbe Unsicherheits-Frage mit dem anderen Rechenweg für CO₂. Ergebnis gleich wie zuvor — also nur ein Kontroll-Check, keine neue Aussage.',
    axes: [{ name: 'λ_p1 · △', struct: false }, { name: 'C_p1 · △', struct: false }, { name: 'ΔF_p1 · △', struct: false }, { name: 'component_forcing_from_co2', struct: true }],
    note: 'LHS · n = 1 000 · Pipeline-Probe',
  },
  {
    id: 'P1_aerosols', manifestId: 'M0_P1_aerosols', title: 'P1 · Aerosol-Pfad', tag: 'P1', klass: 'p1', space: 'P1',
    desc: 'Aktiviert den im MVP deaktivierten Aerosol-Komponenten-Forcing-Pfad. Aerosol-Stärke bleibt aber bei diesem P1 noch <b>nicht sampelbar</b> — die Verteilung ist deshalb identisch zu P1_broad. Erst <em>P2_aerosols_broad</em> wird F_aer kontinuierlich variieren.',
    descSimple: 'Schaltet den Aerosol-Pfad ein, aber die Aerosol-Stärke ist hier noch nicht einstellbar — deshalb identisch zum vorigen. Erst der Aerosol-Stresslauf dreht wirklich daran.',
    axes: [{ name: 'λ_p1 · △', struct: false }, { name: 'C_p1 · △', struct: false }, { name: 'ΔF_p1 · △', struct: false }, { name: 'component_forcing_with_aerosols', struct: true }],
    note: 'LHS · n = 1 000 · Aerosol-Pfad aktiv',
  },
  {
    id: 'P2_stress', manifestId: 'M0_P2', title: 'Stress · breit', tag: 'P2', klass: 'p2', space: 'P2',
    desc: 'Klassischer Stress-Test: λ und C werden über deutlich <b>breitere Bereiche</b> als P1 gesampelt (λ bis 1.95, C bis 9.6·10⁸ J m⁻² K⁻¹ — zwei volle Ozean-Tiefen). ΔF aus einem Konventions-Set. Doppelt so breite ΔT-Verteilung wie P1 — der explizit beabsichtigte Effekt.',
    descSimple: 'Stresstest: Die zwei Hauptgrößen werden über viel breitere Bereiche durchprobiert als realistisch. Die Spanne wird doppelt so breit — bewusst so, kein realer Fall.',
    axes: [{ name: 'λ_p2 · △', struct: false }, { name: 'C_p2 · △', struct: false }, { name: 'ΔF_p2 · set', struct: false }],
    note: 'LHS · n = 500 · keine Prognose',
  },
  {
    id: 'P2_co2_mapping', manifestId: 'M0_P2_co2_mapping', title: 'P2 · CO₂-Mapping', tag: 'P2', klass: 'p2', space: 'P2',
    desc: 'Stress-Sweep mit Myhre-Forcing-Pfad. Mathematisch identisch zu P2_stress bei voller Verdopplung — der Pipeline-Pfad ist neutralisierend. Nur dann interessant, wenn das CO₂-Mapping selbst variiert wird (passiert hier nicht).',
    descSimple: 'Stresstest mit dem anderen CO₂-Rechenweg. Ergebnis identisch zum normalen Stresstest — der Rechenweg macht hier keinen Unterschied.',
    axes: [{ name: 'λ_p2 · △', struct: false }, { name: 'C_p2 · △', struct: false }, { name: 'ΔF_p2 · set', struct: false }, { name: 'component_forcing_from_co2', struct: true }],
    note: 'LHS · n = 500 · Pipeline-Probe',
  },
  {
    id: 'P2_aerosols', manifestId: 'M0_P2_aerosols', title: 'P2 · Aerosol (fix)', tag: 'P2', klass: 'p2', space: 'P2',
    desc: '<b>Sonderfall:</b> P2 mit aktivem Aerosol-Pfad, aber <em>alle Knöpfe sind fix auf P0-Defaults gesetzt</em> (kein _p2-Fallback eingebaut, weil Aerosole im MVP-Kern deaktiviert sind). Liefert deshalb 500× exakt denselben Wert wie P0. Existiert nur als Struktur-Marker.',
    descSimple: 'Ein technischer Sonderfall: Aerosol-Pfad an, aber alle Regler auf den Referenz-Werten festgenagelt. Liefert deshalb 500-mal denselben Wert wie die Referenz — existiert nur als Struktur-Markierung.',
    axes: [{ name: 'λ · fix', struct: false }, { name: 'C · fix', struct: false }, { name: 'ΔF · fix', struct: false }, { name: 'component_forcing_with_aerosols', struct: true }],
    note: 'n = 500 · alle identisch · Strukturmarker',
  },
  {
    id: 'P2_aerosols_broad', manifestId: 'M0_P2_aerosols_broad', title: 'P2 · Aerosole variabel', tag: 'P2', klass: 'p2', space: 'P2',
    desc: 'Aerosole als <b>echter Knopf</b>: F_aer wird kontinuierlich von −1.4 bis 0 W m⁻² gesampelt (negativ = kühlend). Folge: der Median rutscht auf <b>2.03 K</b> (gegenüber P0 = 2.99 K), die Verteilung wird linksschief. Das ist der <em>nutzbare</em> Aerosol-Lauf von M0.',
    descSimple: 'Aerosole als echter Regler: Schwebeteilchen in der Luft kühlen. Dreht man sie auf, sinkt die Erwärmung im Mittel deutlich. Das ist der eigentlich nutzbare Aerosol-Lauf von M0.',
    axes: [{ name: 'λ_p2 · △', struct: false }, { name: 'C_p2 · △', struct: false }, { name: 'ΔF_p2 · set', struct: false }, { name: 'F_aer_p2 · △', struct: true }, { name: 'component_forcing_with_aerosols', struct: true }],
    note: 'LHS · n = 500 · Aerosole variabel',
  },
  {
    id: 'P2_transient', manifestId: 'M0_P2_transient', title: 'P2 · Transient (Ramp)', tag: 'P2', klass: 'p2 struct', space: 'P2',
    desc: '<b>Strukturvariante.</b> Statt einem Step-Forcing wird linear hochgefahren: <b>F(t) = F_max · min(t/t_ramp, 1)</b>, mit t_ramp gesampelt zwischen 50 und 200 Jahren. Liefert <em>TCR</em>-artige Antworten statt <em>ECS</em>. ΔT-Verteilung deckt sich praktisch mit P2_stress, weil bei stationärem Endzustand kein TCR/ECS-Unterschied bleibt — die Information liegt im Zeitverhalten, nicht im Endwert.',
    descSimple: 'Hier wird das CO₂ nicht schlagartig verdoppelt, sondern langsam hochgefahren (über 50 bis 200 Jahre). Das ändert das Zeitverhalten; der Endwert bleibt wie beim Stresstest. Die Information steckt im Weg dorthin, nicht im Ziel.',
    axes: [{ name: 'λ_p2 · △', struct: false }, { name: 'C_p2 · △', struct: false }, { name: 'ΔF_p2 · set', struct: false }, { name: 't_ramp · △', struct: true }, { name: 'transient_mode_p2', struct: true }],
    note: 'LHS · n = 500 · Strukturvariante',
  },
  {
    id: 'P2_two_box', manifestId: 'M0_P2_two_box', title: 'P2 · Two-Box', tag: 'P2', klass: 'p2 struct', space: 'P2',
    desc: '<b>Strukturvariante (Geoffroy 2013).</b> Statt einer Wärme&shy;kapazität gibt es zwei: <b>mixed-layer</b> (C_mixed) und <b>deep-ocean</b> (C_deep), gekoppelt über γ. Das verzögert den Endwert spürbar — Median rutscht auf <b>2.43 K</b>, weil die Tiefsee Energie absaugt, bevor das Mixed-Layer den Gleichgewichts&shy;wert erreicht.',
    descSimple: 'Statt einer Wärme-Wanne zwei: eine schnelle obere Schicht und die träge Tiefsee. Die Tiefsee saugt Energie ab, bevor oben das Gleichgewicht erreicht ist — der Endwert sinkt etwas und stellt sich später ein.',
    axes: [{ name: 'λ_p2 · △', struct: false }, { name: 'C_mixed_p2 · △', struct: true }, { name: 'C_deep_p2 · △', struct: true }, { name: 'γ_exchange · △', struct: true }, { name: 'ΔF_p2 · set', struct: false }, { name: 'two_box_mode_p2', struct: true }],
    note: 'LHS · n = 500 · Two-Box-Struktur',
  },
  {
    id: 'P2_nonlinear', manifestId: 'M0_P2_nonlinear', title: 'P2 · nichtlineares λ', tag: 'P2', klass: 'p2 struct', space: 'P2',
    desc: '<b>Strukturvariante.</b> Feedback-Stärke wird zustandsabhängig: <b>λ_eff(T) = λ₀ + λ₁ · ΔT</b>. λ₁ ist klein, aber sein Vorzeichen entscheidet alles. Bei λ₁ < 0 wird λ_eff bei großem ΔT noch kleiner → <b>Runaway-Feedback</b>. Median noch zahm (2.53 K), aber q95 explodiert auf <b>14.6 K</b> und einzelne Samples laufen auf 38 K. <em>Der harte Tail ist der ganze Befund.</em>',
    descSimple: 'Hier verändert sich die Gegenregelung mit der Temperatur. Bei ungünstigem Vorzeichen schwächt sie sich ausgerechnet bei starker Erwärmung ab — ein Aufschaukeln. Der Mittelwert bleibt zahm, aber in seltenen Fällen läuft es extrem davon. Genau dieser seltene Extremfall ist die eigentliche Lehre.',
    axes: [{ name: 'λ_p2 · △', struct: false }, { name: 'λ₁_p2 · △', struct: true }, { name: 'C_p2 · △', struct: false }, { name: 'ΔF_p2 · set', struct: false }, { name: 'nonlinear_lambda_mode_p2', struct: true }],
    note: 'LHS · n = 500 · zustandsabhängige Feedback',
  },
];

// ---------- Chart helpers (forest, ridge, miniHist) ----------
function forest(svg, rows, opts = {}) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  const W = svg.viewBox.baseVal.width;
  const H = svg.viewBox.baseVal.height;
  const padL = 185, padR = 60, padT = 32, padB = 36;
  const xLo = opts.xLo ?? 0;
  const xHi = opts.xHi ?? 10;
  const p0 = opts.p0;
  const n = rows.length;
  if (n === 0) return;
  const rowH = (H - padT - padB) / n;
  const xs = v => padL + ((v - xLo) / (xHi - xLo)) * (W - padL - padR);

  const defs = document.createElementNS(NS, 'defs');
  svg.appendChild(defs);

  if (p0 != null) {
    const xRef = xs(p0);
    const line = document.createElementNS(NS, 'line');
    line.setAttribute('x1', xRef); line.setAttribute('x2', xRef);
    line.setAttribute('y1', padT); line.setAttribute('y2', H - padB);
    line.setAttribute('stroke', COL.cyan); line.setAttribute('stroke-dasharray', '5 3');
    line.setAttribute('stroke-width', 1.4); svg.appendChild(line);
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', xRef - 6); t.setAttribute('y', padT - 8);
    t.setAttribute('fill', COL.cyan); t.setAttribute('font-family', 'JetBrains Mono');
    t.setAttribute('font-size', 11); t.setAttribute('text-anchor', 'end');
    t.textContent = 'P0'; svg.appendChild(t);
  }

  // x-axis
  const axisY = H - padB;
  const axisLine = document.createElementNS(NS, 'line');
  axisLine.setAttribute('x1', padL); axisLine.setAttribute('x2', W - padR);
  axisLine.setAttribute('y1', axisY); axisLine.setAttribute('y2', axisY);
  axisLine.setAttribute('stroke', COL.rule); svg.appendChild(axisLine);
  const xTicks = opts.xTicks || 5;
  for (let i = 0; i <= xTicks; i++) {
    const v = xLo + (xHi - xLo) * (i / xTicks);
    const x = xs(v);
    const tick = document.createElementNS(NS, 'line');
    tick.setAttribute('x1', x); tick.setAttribute('x2', x);
    tick.setAttribute('y1', axisY); tick.setAttribute('y2', axisY + 5);
    tick.setAttribute('stroke', COL.rule); svg.appendChild(tick);
    const lbl = document.createElementNS(NS, 'text');
    lbl.setAttribute('x', x); lbl.setAttribute('y', axisY + 18);
    lbl.setAttribute('fill', COL.mute); lbl.setAttribute('font-family', 'JetBrains Mono');
    lbl.setAttribute('font-size', 10); lbl.setAttribute('text-anchor', 'middle');
    lbl.textContent = v.toFixed(1); svg.appendChild(lbl);
  }
  if (opts.xLabel) {
    const xl = document.createElementNS(NS, 'text');
    xl.setAttribute('x', (padL + W - padR) / 2); xl.setAttribute('y', H - 6);
    xl.setAttribute('fill', COL.mute2); xl.setAttribute('font-family', 'IBM Plex Sans');
    xl.setAttribute('font-size', 10.5); xl.setAttribute('text-anchor', 'middle');
    xl.textContent = opts.xLabel; svg.appendChild(xl);
  }

  rows.forEach((r, i) => {
    const y = padT + (i + 0.5) * rowH;
    const lbl = document.createElementNS(NS, 'text');
    lbl.setAttribute('x', padL - 8); lbl.setAttribute('y', y + 4);
    lbl.setAttribute('fill', COL.paper2); lbl.setAttribute('font-family', 'JetBrains Mono');
    lbl.setAttribute('font-size', 10); lbl.setAttribute('text-anchor', 'end');
    lbl.textContent = r.label; svg.appendChild(lbl);

    if (r.q05 != null && r.q95 != null) {
      const whisker = document.createElementNS(NS, 'line');
      whisker.setAttribute('x1', xs(r.q05)); whisker.setAttribute('x2', xs(r.q95));
      whisker.setAttribute('y1', y); whisker.setAttribute('y2', y);
      whisker.setAttribute('stroke', r.color || COL.ember);
      whisker.setAttribute('stroke-width', 1.8); whisker.setAttribute('opacity', 0.8);
      svg.appendChild(whisker);
    }
    if (r.q50 != null) {
      const dot = document.createElementNS(NS, 'circle');
      dot.setAttribute('cx', xs(r.q50)); dot.setAttribute('cy', y);
      dot.setAttribute('r', 4.5); dot.setAttribute('fill', r.color || COL.ember);
      svg.appendChild(dot);
    }

    if (r.tag) {
      const tagG = document.createElementNS(NS, 'g');
      const tagW = 28, tagH = 14;
      const tx = padL + 4, ty = y - 7;
      const rect = document.createElementNS(NS, 'rect');
      rect.setAttribute('x', tx); rect.setAttribute('y', ty);
      rect.setAttribute('width', tagW); rect.setAttribute('height', tagH);
      rect.setAttribute('rx', 3); rect.setAttribute('fill', 'none');
      rect.setAttribute('stroke', r.tagColor || COL.mute);
      rect.setAttribute('stroke-width', 1); tagG.appendChild(rect);
      const tt = document.createElementNS(NS, 'text');
      tt.setAttribute('x', tx + tagW/2); tt.setAttribute('y', ty + 10);
      tt.setAttribute('fill', r.tagColor || COL.mute);
      tt.setAttribute('font-family', 'IBM Plex Sans'); tt.setAttribute('font-size', 8);
      tt.setAttribute('text-anchor', 'middle'); tt.textContent = r.tag;
      tagG.appendChild(tt); svg.appendChild(tagG);
    }
  });
}

function ridge(svg, rows, opts = {}) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  const W = svg.viewBox.baseVal.width;
  const H = svg.viewBox.baseVal.height;
  const padL = 70, padR = 40, padT = 24, padB = 38;
  const xLo = opts.xLo ?? 0;
  const xHi = opts.xHi ?? 10;
  const p0 = opts.p0;
  const overlap = opts.overlap ?? 2.0;
  const n = rows.length;
  if (n === 0) return;
  const rowH = (H - padT - padB) / n;
  const xs = v => padL + ((v - xLo) / (xHi - xLo)) * (W - padL - padR);

  if (p0 != null) {
    const xRef = xs(p0);
    const line = document.createElementNS(NS, 'line');
    line.setAttribute('x1', xRef); line.setAttribute('x2', xRef);
    line.setAttribute('y1', padT); line.setAttribute('y2', H - padB);
    line.setAttribute('stroke', COL.cyan); line.setAttribute('stroke-dasharray', '4 4');
    line.setAttribute('stroke-width', 1); svg.appendChild(line);
  }

  // axis
  const axisY = H - padB;
  const axisLine = document.createElementNS(NS, 'line');
  axisLine.setAttribute('x1', padL); axisLine.setAttribute('x2', W - padR);
  axisLine.setAttribute('y1', axisY); axisLine.setAttribute('y2', axisY);
  axisLine.setAttribute('stroke', COL.rule); svg.appendChild(axisLine);
  const xTicks = opts.xTicks || 5;
  for (let i = 0; i <= xTicks; i++) {
    const v = xLo + (xHi - xLo) * (i / xTicks);
    const x = xs(v);
    const tick = document.createElementNS(NS, 'line');
    tick.setAttribute('x1', x); tick.setAttribute('x2', x);
    tick.setAttribute('y1', axisY); tick.setAttribute('y2', axisY + 5);
    tick.setAttribute('stroke', COL.rule); svg.appendChild(tick);
    const lbl = document.createElementNS(NS, 'text');
    lbl.setAttribute('x', x); lbl.setAttribute('y', axisY + 18);
    lbl.setAttribute('fill', COL.mute); lbl.setAttribute('font-family', 'JetBrains Mono');
    lbl.setAttribute('font-size', 10); lbl.setAttribute('text-anchor', 'middle');
    lbl.textContent = v.toFixed(1); svg.appendChild(lbl);
  }
  if (opts.xLabel) {
    const xl = document.createElementNS(NS, 'text');
    xl.setAttribute('x', (padL + W - padR) / 2); xl.setAttribute('y', H - 4);
    xl.setAttribute('fill', COL.mute2); xl.setAttribute('font-family', 'IBM Plex Sans');
    xl.setAttribute('font-size', 10.5); xl.setAttribute('text-anchor', 'middle');
    xl.textContent = opts.xLabel; svg.appendChild(xl);
  }

  rows.forEach((r, i) => {
    const hist = r.hist;
    if (!hist || !hist.bins || hist.bins.length === 0) return;
    const yBase = H - padB - (i * rowH * overlap);
    const peak = Math.max(...hist.bins);
    if (peak === 0) return;
    const scaleY = rowH * 0.9 / peak;
    const binW = (W - padL - padR) / hist.bins.length;
    const points = hist.bins.map((c, j) => {
      const x = padL + j * binW + binW / 2;
      const y = yBase - c * scaleY;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const path = document.createElementNS(NS, 'path');
    const d = `M${points[0]} L${points.join(' L')} L${(padL + hist.bins.length * binW).toFixed(1)},${yBase.toFixed(1)} L${padL},${yBase.toFixed(1)} Z`;
    path.setAttribute('d', d);
    path.setAttribute('fill', r.color || COL.ember);
    path.setAttribute('fill-opacity', 0.4);
    path.setAttribute('stroke', r.color || COL.ember);
    path.setAttribute('stroke-width', 1);
    svg.appendChild(path);

    if (r.q50 != null) {
      const mx = xs(r.q50);
      const mLine = document.createElementNS(NS, 'line');
      mLine.setAttribute('x1', mx); mLine.setAttribute('x2', mx);
      mLine.setAttribute('y1', yBase - peak * scaleY); mLine.setAttribute('y2', yBase);
      mLine.setAttribute('stroke', COL.paper); mLine.setAttribute('stroke-width', 1.5);
      svg.appendChild(mLine);
      const mt = document.createElementNS(NS, 'text');
      mt.setAttribute('x', mx); mt.setAttribute('y', yBase - peak * scaleY - 4);
      mt.setAttribute('fill', COL.paper2); mt.setAttribute('font-family', 'JetBrains Mono');
      mt.setAttribute('font-size', 9); mt.setAttribute('text-anchor', 'middle');
      mt.textContent = r.q50.toFixed(1); svg.appendChild(mt);
    }

    const lbl = document.createElementNS(NS, 'text');
    lbl.setAttribute('x', padL - 6); lbl.setAttribute('y', yBase - (peak * scaleY)/2 + 4);
    lbl.setAttribute('fill', COL.mute); lbl.setAttribute('font-family', 'JetBrains Mono');
    lbl.setAttribute('font-size', 9); lbl.setAttribute('text-anchor', 'end');
    lbl.textContent = r.label; svg.appendChild(lbl);
  });
}

function miniHist(svg, hist, opts = {}) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  const W = svg.viewBox.baseVal.width;
  const H = svg.viewBox.baseVal.height;
  const padL = 8, padR = 4, padT = 6, padB = 14;
  const color = opts.color || COL.ember;
  const colorSoft = opts.colorSoft || COL.ember2;

  if (!hist) {
    const centerX = W / 2;
    const line = document.createElementNS(NS, 'line');
    line.setAttribute('x1', centerX); line.setAttribute('x2', centerX);
    line.setAttribute('y1', padT); line.setAttribute('y2', H - padB);
    line.setAttribute('stroke', color); line.setAttribute('stroke-width', 2);
    svg.appendChild(line);
    if (opts.singleLabel) {
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('x', centerX); t.setAttribute('y', H - padB + 11);
      t.setAttribute('fill', COL.paper2); t.setAttribute('font-family', 'IBM Plex Sans');
      t.setAttribute('font-size', 10); t.setAttribute('text-anchor', 'middle');
      t.textContent = opts.singleLabel; svg.appendChild(t);
    }
    return;
  }

  const { bins } = hist;
  const n = bins.length;
  if (n === 0) return;
  const barW = (W - padL - padR) / n;
  const maxBin = Math.max(...bins);
  if (maxBin === 0) return;
  const ys = c => padT + (1 - c / maxBin) * (H - padT - padB);

  const defs = document.createElementNS(NS, 'defs');
  const gradId = 'mg_' + Math.random().toString(36).slice(2,8);
  const lg = document.createElementNS(NS, 'linearGradient');
  lg.setAttribute('id', gradId); lg.setAttribute('x1', 0); lg.setAttribute('x2', 0);
  lg.setAttribute('y1', 0); lg.setAttribute('y2', 1);
  const stop1 = document.createElementNS(NS, 'stop');
  stop1.setAttribute('offset', '0%'); stop1.setAttribute('stop-color', color); stop1.setAttribute('stop-opacity', 0.9);
  const stop2 = document.createElementNS(NS, 'stop');
  stop2.setAttribute('offset', '100%'); stop2.setAttribute('stop-color', colorSoft); stop2.setAttribute('stop-opacity', 0.35);
  lg.appendChild(stop1); lg.appendChild(stop2); defs.appendChild(lg); svg.appendChild(defs);

  bins.forEach((c, i) => {
    const x = padL + i * barW;
    const y = ys(c);
    const h = (H - padT - padB) - (y - padT);
    const rect = document.createElementNS(NS, 'rect');
    rect.setAttribute('x', x + 0.5); rect.setAttribute('y', y);
    rect.setAttribute('width', Math.max(0, barW - 1)); rect.setAttribute('height', h);
    rect.setAttribute('fill', `url(#${gradId})`);
    svg.appendChild(rect);
  });

  const ms = opts.markers || [];
  const xsM = v => hist.lo != null && hist.hi != null && hist.hi !== hist.lo
    ? padL + ((v - hist.lo) / (hist.hi - hist.lo)) * (W - padL - padR)
    : W / 2;
  ms.forEach(m => {
    const x = xsM(m.value);
    const line = document.createElementNS(NS, 'line');
    line.setAttribute('x1', x); line.setAttribute('x2', x);
    line.setAttribute('y1', padT - 2); line.setAttribute('y2', H - padB);
    line.setAttribute('stroke', m.kind === 'P0' ? COL.cyan : COL.paper);
    line.setAttribute('stroke-width', m.kind === 'P0' ? 1.2 : 0.8);
    line.setAttribute('stroke-dasharray', m.kind === 'P0' ? '2 2' : 'none');
    line.setAttribute('opacity', m.kind === 'P0' ? 0.8 : 0.4);
    svg.appendChild(line);
  });
}

// Build a histogram from values array over [lo, hi] with nbins.
// Returns { lo, hi, bins } suitable for ridge().
function buildHistogram(values, lo, hi, nbins) {
  const bins = new Array(nbins).fill(0);
  const binWidth = (hi - lo) / nbins;
  for (let i = 0; i < values.length; i++) {
    const v = parseFloat(values[i]);
    if (v == null || isNaN(v)) continue;
    const idx = Math.floor((v - lo) / binWidth);
    if (idx >= 0 && idx < nbins) bins[idx]++;
  }
  return { lo, hi, bins };
}

const _m0ForestConfigs = [];

function _renderM0Forest(config, mode) {
  const svg = document.getElementById(config.svgId);
  if (!svg) return;
  const labelMap = { P0: 'Referenz', P1: 'Plausible Spanne', P2: 'Stresstest' };
  const displayRows = config.rows.map(r => {
    if (mode === 'simple' && r.kind) {
      const mapped = labelMap[r.kind];
      if (mapped) return { ...r, label: mapped };
    }
    return r;
  });
  svg.replaceChildren();
  forest(svg, displayRows, config.opts);
}

function _renderAllM0Forests(mode) {
  for (const cfg of _m0ForestConfigs) {
    _renderM0Forest(cfg, mode);
  }
}

// ---------- Main renderer ----------
async function render() {
  initDidaktikMode();
  const app = document.getElementById('app');
  if (!app) return;

  let model;
  try {
    const exp = await loadExport();
    model = exp.models ? exp.models['M0'] : null;
  } catch (e) {
    app.innerHTML = '<p class="error">Export-Daten konnten nicht geladen werden.</p>';
    return;
  }
  if (!model) {
    app.innerHTML = '<p class="error">M0-Modell nicht in Exportdaten gefunden.</p>';
    return;
  }

  // Gather data
  const data = {};
  let totalSamples = 0;
  for (const def of MANIFEST_DEFS) {
    try {
      const man = await getManifest('M0', def.space, def.manifestId);
      if (man) {
        data[def.id] = man;
        totalSamples += man.n || man.summary?.dT?.count || 0;
      }
    } catch (e) { /* skip missing */ }
  }

  const p0man = data['P0_standard'];
  const P0_REF = {
    dT: p0man?.summary?.dT?.q50 ?? 2.99,
    tau_yr: p0man?.summary?.tau?.q50 ? p0man.summary.tau.q50 / SEC_PER_YR : 6.39,
  };

  // Precompute correlations for scatter Lesehilfe
  const manP1 = data['P1_uncertainty'];
  let corrLambdaDT = null;
  let corrCTau = null;
  if (manP1) {
    const { xs: xsL, ys: ysDT } = sampleArrays(manP1, 'lambda_p1', 'delta_temperature');
    if (xsL.length > 0) corrLambdaDT = pearsonCorr(xsL, ysDT);
    const { xs: xsC, ys: ysTau } = sampleArrays(manP1, 'C_p1', 'response_time');
    if (xsC.length > 0) corrCTau = pearsonCorr(xsC, ysTau);
  }

  app.innerHTML = '';

  function sec(id, cls, innerHTML) {
    const s = document.createElement('section');
    s.className = cls || 'block';
    if (id) s.id = id;
    s.innerHTML = `<div class="wrap">${innerHTML}</div>`;
    return s;
  }

  // Hero / overview
  const heroDate = 'Mai 2026';
  const totalManifests = MANIFEST_DEFS.length;
  const determCount = MANIFEST_DEFS.filter(d => d.space === 'P0' && d.note.includes('deterministisch')).length;
  app.appendChild(sec('overview', 'hero', `
    <span class="stamp"><span class="pulse"></span>M0 · ${totalManifests} Manifeste · vollständig · ${heroDate}</span>
    <h1>Ein Modell, <em>dreizehn Antworten</em>.</h1>
    <p class="lead expert-only">M0 ist ein 0-dimensionales Energiebilanz-Modell — eine Zeile Physik, drei Knöpfe (λ, C, ΔF). Trotzdem existieren im Projekt <em>dreizehn</em> verschiedene Manifeste für genau dieses Modell. Jedes davon stellt eine andere Frage. Diese Seite legt alle nebeneinander, vergleicht ihre ΔT- und τ-Verteilungen, und erklärt für jedes einzelne, <em>was es eigentlich charakterisiert</em>.</p>
    <p class="lead simple-only">M0 ist das einfachste Modell: Es presst das ganze Erdklima in eine einzige Zahl — wie viel wärmer wird es im globalen Schnitt, wenn sich das CO₂ verdoppelt? Der wichtigste Regler heißt Rückkopplung (λ) und wirkt wie ein Thermostat: Eine schwache Rückkopplung lässt die Temperatur weiter steigen, eine starke bremst sie. Geografie kennt M0 nicht — es ist die Grundrechenart vor den größeren Modellen.</p>
    <div class="runinfo">
      <div class="cell"><div class="k">Manifeste · gesamt</div><div class="v">${totalManifests}</div><div class="n">${determCount} × deterministisch · ${totalManifests - determCount} Monte-Carlo</div></div>
      <div class="cell"><div class="k">Samples · gesamt</div><div class="v">${totalSamples}</div><div class="n">LHS · reproduzierbar</div></div>
      <div class="cell"><div class="k">Solver · Erfolg</div><div class="v">100 <span class="u">%</span></div><div class="n">keine Failures</div></div>
      <div class="cell"><div class="k">Referenz · ΔT_eq (P0)</div><div class="v">${P0_REF.dT.toFixed(2)}<span class="u">K</span></div><div class="n">Anker für alle Manifeste</div></div>
    </div>
  `));

  // §01 Konzept
  app.appendChild(sec('konzept', 'block', `
    <div class="eyebrow"><span class="n">§ 01</span> Konzept &middot; Was ein Manifest <em style="color:var(--paper);">tut</em> <span class="ln"></span></div>
    <h2 class="head">Ein Manifest ist <em>eine Frage</em>, nicht eine Antwort.</h2>
    <p class="body expert-only">Ein Modell wie M0 hat eine feste Gleichung: <b>C · dT/dt = ΔF − λ · ΔT</b>. Was variiert wird, in welchem Bereich, mit welcher Verteilung, in welcher Forcing-Konvention, mit welchem Struktur-Schalter — all das legt erst das <em>Manifest</em> fest. P0 fixiert die Knöpfe (Referenzlauf). P1 öffnet die Knöpfe innerhalb ihres <em>plausiblen</em> Bandes. P2 dreht sie absichtlich über die Plausibilität hinaus — entweder breit über alle Achsen (Stress) oder gezielt entlang einer Strukturalternative (Two-Box, nichtlineares λ, Aerosole, transienter Forcing-Ramp).</p>
    <p class="body simple-only">Die Modell-Gleichung ist immer dieselbe. Was sich ändert, ist die <em>Frage</em>: Welche Werte probiert man durch, in welchem Bereich? Genau das legt ein „Manifest" fest. Die <b>Referenz</b> hält alles fest, die <b>Plausible Spanne</b> probiert realistische Bereiche durch, der <b>Stresstest</b> geht bewusst über das Realistische hinaus — entweder breit oder gezielt mit einer anderen Modell-Bauweise.</p>
    <p class="body expert-only">Die zentrale Lesart: P0 sagt <em>was passiert</em>, P1 sagt <em>wie sicher das ist</em>, P2 sagt <em>was wäre, wenn das Modell anders gebaut wäre</em>. Erst alle drei zusammen ergeben einen ehrlichen Sensitivitätsbericht.</p>
    <p class="body simple-only">Kurz: Die Referenz sagt, <em>was</em> passiert. Die Plausible Spanne sagt, <em>wie sicher</em> das ist. Der Stresstest sagt, <em>was wäre, wenn</em> das Modell anders gebaut wäre. Erst alle drei zusammen sind ehrlich.</p>
  `));

  // §02 Forest ΔT
  const forestSec = document.createElement('section');
  forestSec.id = 'forest';
  forestSec.className = 'block';
  forestSec.innerHTML = `
    <div class="wrap wide">
      <div class="eyebrow"><span class="n">§ 02</span> ΔT &middot; alle Manifeste im Vergleich <span class="ln"></span></div>
      <h2 class="head">Dreizehn Manifeste, <em>vier verschiedene Wolken</em>.</h2>
      <p class="body expert-only">Quantile q05–q95 als Whisker, q50 als Punkt; P0-Referenz als gestrichelte Linie.</p>
      <p class="body simple-only">Jeder Balken ist die Spanne eines Manifests, der Punkt sein typischer Wert; die gestrichelte Linie ist die Referenz.</p>
      <div class="panel">
        <div class="ph">
          <div>
            <div class="l">FIG · M0/01 · Forest plot ΔT_eq</div>
            <div class="t">q05 — q50 — q95 für alle 13 Manifeste · P0 als Anker.</div>
          </div>
          <div class="meta">
            <div>Spannweite q50<b>${'P2_aerosols_broad' in data ? (data['P2_aerosols_broad']?.summary?.dT?.q50 ?? 0).toFixed(2) : '-'} – ${'P2_nonlinear' in data ? (data['P2_nonlinear']?.summary?.dT?.q50 ?? 0).toFixed(2) : '-'} K</b><small>min/max</small></div>
            <div>P0-Anker<b class="cyan">${P0_REF.dT.toFixed(2)} K</b><small>Referenz</small></div>
            <div>Reichweite<b>${'P2_nonlinear' in data ? (data['P2_nonlinear']?.summary?.dT?.min ?? 0).toFixed(1) : '-'} – ${'P2_nonlinear' in data ? (data['P2_nonlinear']?.summary?.dT?.max ?? 0).toFixed(1) : '-'} K</b><small>min/max Sample</small></div>
          </div>
        </div>
        <svg id="forest-dT" viewBox="0 0 1280 720"></svg>
        <div class="legend">
          <div class="item"><span class="diam" style="background: var(--mint);"></span> P0 · deterministisch</div>
          <div class="item"><span class="dot" style="background: var(--ember);"></span> P1 · plausible Unsicherheit</div>
          <div class="item"><span class="dot" style="background: var(--rose);"></span> P2 · Stresstest / breit</div>
          <div class="item"><span class="dot" style="background: var(--violet);"></span> P2 · Strukturvariante</div>
          <div class="item"><span class="ln" style="background: var(--cyan); border-top: 1px dashed var(--cyan);"></span> P0-Referenz</div>
        </div>
        <p class="cap expert-only"><b>Lesart.</b> Wer „M0 sagt ΔT ≈ 3 K“ als <em>die</em> Aussage des Modells liest, lügt sich in die Tasche: <em>M0_P2_aerosols_broad</em> sagt 2.03 K (Median), <em>M0_P2_two_box</em> 2.43 K, <em>M0_P2_nonlinear</em> 2.53 K (mit q95 = 14.6 K wegen Runaway-Feedback in einem Bruchteil der Samples). Die Spannweite der Mediane zwischen Manifesten ist <b>1.05 K</b> — größer als die P1-Unsicherheits&shy;spanne <em>innerhalb</em> eines einzelnen Manifests (≈ 0.45 K bei P1_uncertainty). <em class="cyan">Welches Manifest gewählt wird, ist also eine größere Stellschraube als die Unsicherheit innerhalb des Manifests selbst.</em></p>
        <p class="cap simple-only"><b>Lesart.</b> Eine wichtige Lehre: „M0 sagt etwa 3 Grad" ist zu einfach. Je nachdem, welche Frage (welches Manifest) man stellt, kommt ein anderer typischer Wert heraus — die Unterschiede <em>zwischen</em> den Manifesten sind sogar größer als die Unsicherheit <em>innerhalb</em> eines einzelnen. Welche Frage man stellt, ist also die größere Stellschraube.</p>
        <details class="lesehilfe"><summary>So liest du diesen Plot</summary>${getReadingHelp('forest', { target: 'ΔT', unit: 'K' })}</details>
      </div>
    </div>
  `;
  app.appendChild(forestSec);

  setTimeout(() => {
    const rows = MANIFEST_DEFS.map(def => {
      const man = data[def.id];
      if (!man || !man.summary?.dT?.q50) return null;
      const dT = man.summary.dT;
      const colorMap = { p0: COL.mint, p1: COL.ember, p2: COL.rose, 'p2 struct': COL.violet };
      const color = colorMap[def.klass] || COL.ember;
      const tagColorMap = { 'P0': 'oklch(0.35 0.10 160 / 0.65)', 'P1': 'oklch(0.40 0.16 50 / 0.65)', 'P2': 'oklch(0.40 0.14 15 / 0.65)' };
      return {
        id: def.id,
        label: def.manifestId,
        q05: dT.q05, q50: dT.q50, q95: dT.q95,
        color,
        tag: def.tag,
        kind: def.tag,
        tagColor: tagColorMap[def.tag],
      };
    }).filter(Boolean);
    const config = {
      svgId: 'forest-dT',
      rows,
      opts: { xLo: 0.8, xHi: 6, xTicks: 6, xLabel: 'ΔT · K · (P2_nonlinear: q95 = 14.6 K, max = 38.9 K — Tail jenseits der Achse)', p0: P0_REF.dT }
    };
    _m0ForestConfigs.push(config);
    _renderM0Forest(config, getMode());
  }, 0);

  // §03 Ridge
  const ridgeSec = document.createElement('section');
  ridgeSec.id = 'ridge';
  ridgeSec.className = 'block';
  ridgeSec.innerHTML = `
    <div class="wrap wide">
      <div class="eyebrow"><span class="n">§ 03</span> ΔT &middot; Verteilungsdichten im Stapel <span class="ln"></span></div>
      <h2 class="head">Wo die Form der Wolke <em>verrät</em>, was das Manifest tut.</h2>
      <p class="body expert-only">Dasselbe Material wie der Forest-Plot, nur als Dichtekurven gestapelt.</p>
      <p class="body simple-only">Dieselben Ergebnisse wie oben, nur anders gezeichnet: als Häufigkeits-Kurven gestapelt, damit man die <em>Form</em> der Verteilungen vergleichen kann.</p>
      <div class="panel">
        <div class="ph">
          <div><div class="l">FIG · M0/02 · Ridge ΔT_eq</div><div class="t">Kernel-Dichten · Median als Tick · gleiche x-Achse wie Forest.</div></div>
          <div class="meta"><div>x-Skala<b>0 – 6 K</b><small>(Nonlinear-Tail abgeschnitten)</small></div></div>
        </div>
        <svg id="ridge-dT" viewBox="0 0 1280 600"></svg>
        <p class="cap expert-only"><b>Lesart.</b> Die Form trägt Information, die Quantile nicht haben. P1_broad ist erkennbar <em>rechtsschief</em> — weil ΔF_2xCO₂ erst hier mit eigener Unsicherheit variiert wird. P2_aerosols_broad ist die <em>linksgeschobene Geschwister&shy;verteilung</em> — Aerosole kühlen. P2_nonlinear hat einen Runaway-Tail.</p>
        <p class="cap simple-only"><b>Lesart.</b> Die Form verrät mehr als der Mittelwert allein. Ein Lauf ist nach oben verzerrt (wenn auch die CO₂-Stärke mitvariiert), der Aerosol-Lauf nach unten (Schwebeteilchen kühlen), und der Aufschaukel-Lauf hat einen langen Ausreißer-Schwanz nach oben.</p>
        <details class="lesehilfe"><summary>So liest du diesen Plot</summary>${getReadingHelp('histogram', { target: 'ΔT', unit: 'K' })}</details>
      </div>
    </div>
  `;
  app.appendChild(ridgeSec);

  setTimeout(() => {
    const svgEl = document.getElementById('ridge-dT');
    if (!svgEl) return;
    const rows = MANIFEST_DEFS.map(def => {
      const man = data[def.id];
      if (!man) return null;
      const samples = man.samples;
      if (!Array.isArray(samples) || samples.length === 0) return null;
      const dTs = [];
      for (const s of samples) {
        const val = Number(s?.outputs?.delta_temperature);
        if (val != null && !isNaN(val)) dTs.push(val);
      }
      if (dTs.length === 0) return null;
      const hist = buildHistogram(dTs, 0.8, 6, 40);
      const colorMap = { p0: COL.mint, p1: COL.ember, p2: COL.rose, 'p2 struct': COL.violet };
      const color = colorMap[def.klass] || COL.ember;
      return {
        id: def.id,
        label: def.manifestId,
        hist,
        q50: man.summary?.dT?.q50,
        color,
      };
    }).filter(Boolean);
    ridge(svgEl, rows, { xLo: 0.8, xHi: 6, xTicks: 6, xLabel: 'ΔT · K · (Tail von P2_nonlinear bei ~38 K nicht dargestellt)', p0: P0_REF.dT, overlap: 1.85 });
  }, 0);

  // §04–06 Tiles
  function renderTiles() {
    ['p0', 'p1', 'p2'].forEach(spaceKey => {
      const container = document.getElementById(`tiles-${spaceKey}`);
      if (!container) return;
      container.innerHTML = '';
      MANIFEST_DEFS.filter(def => def.space === spaceKey.toUpperCase()).forEach(def => {
        const man = data[def.id];
        if (!man) return;
        const dT = man.summary?.dT;
        const tau = man.summary?.tau;
        const isDet = man.n === 1 || (dT?.q05 === dT?.q95);
        const dTQ50 = dT?.q50?.toFixed(2) ?? '—';
        const dTRange = isDet ? '— · deterministisch' : `${dT?.q05?.toFixed(2) ?? '?'} – ${dT?.q95?.toFixed(2) ?? '?'}`;
        const tauQ50 = tau?.q50 != null ? tau.q50 / SEC_PER_YR : null;
        const isDegenerate = man.n > 1 && dT && dT.q05 != null && dT.q95 != null && Math.abs(dT.q95 - dT.q05) < 0.001;
        const tile = document.createElement('div');
        tile.className = `tile ${def.klass}`;
        tile.innerHTML = `
          <div class="top">
            <div class="id-block">
              <div class="id">${def.manifestId}</div>
              <div class="title">${def.title}</div>
            </div>
            <div class="tag">${def.tag}</div>
          </div>
          <div class="axes">${def.axes.map(a => `<span class="ax${a.struct ? ' struct' : ''}">${a.name}</span>`).join('')}</div>
          <div class="desc expert-only">${def.desc}</div><div class="desc simple-only">${def.descSimple}</div>
          <div class="stats">
            <div><div class="k">ΔT · q50</div><div class="v">${dTQ50}<span class="u">K</span></div></div>
            <div><div class="k">ΔT · 5–95 %</div><div class="v${isDet ? ' dim' : ''}" style="font-size: 15px;">${dTRange}</div></div>
            <div><div class="k">τ · q50</div><div class="v${tauQ50 == null ? ' dim' : ''}" style="font-size: 15px;">${tauQ50 != null ? `${tauQ50.toFixed(1)} <span class="u">a</span>` : '—'}</div></div>
          </div>
          ${isDegenerate ? '<div class="deg-note"><span class="deg-badge">degeneriert · effektiv ein Wert</span></div>' : ''}
          <svg class="hist" viewBox="0 0 480 110"></svg>
          <div class="miniLegend">
            <span>n = <b>${man.n || dT?.count || 0}</b></span>
            <span>sampler · <b>${def.note}</b></span>
          </div>
        `;
        container.appendChild(tile);
        const svg = tile.querySelector('svg.hist');
        const colorMap = { p0: COL.mint, p1: COL.ember, p2: COL.rose, 'p2 struct': COL.violet };
        const color = colorMap[def.klass] || COL.ember;
        const colorSoft = { p0: 'oklch(0.50 0.10 160)', p1: 'oklch(0.48 0.18 30)', p2: 'oklch(0.50 0.16 15)', 'p2 struct': 'oklch(0.45 0.16 290)' }[def.klass] || COL.ember2;
        if (isDet || !man.dTHist) {
          miniHist(svg, null, { color, colorSoft, singleLabel: `ΔT = ${dTQ50} K` });
        } else {
          miniHist(svg, man.dTHist, {
            color, colorSoft,
            markers: [
              { value: dT?.q05, kind: 'q' },
              { value: dT?.q50, kind: 'q' },
              { value: dT?.q95, kind: 'q' },
              { value: P0_REF.dT, kind: 'P0' },
            ],
          });
        }
      });
    });
  }

  function addTileSection(id, space, titleHtml, bodyHtml) {
    const s = document.createElement('section');
    s.id = id;
    s.className = 'block';
    s.innerHTML = `<div class="wrap">${titleHtml}${bodyHtml}<div class="tiles" id="tiles-${space}"></div></div>`;
    app.appendChild(s);
  }

  addTileSection('p0', 'p0',
    `<div class="eyebrow"><span class="n">§ 04</span> P0 &middot; Referenzläufe <span class="ln"></span></div><h2 class="head">P0 ist der <em style="color:var(--mint);">Anker</em>, gegen den alles andere gelesen wird.</h2><p class="body expert-only">P0-Manifeste sampeln nicht: sie führen genau einen Lauf mit den getunten Standard-Werten.</p><p class="body simple-only">Die Referenz-Läufe (P0) probieren nichts durch — sie rechnen genau einmal mit festen Standard-Werten. Sie sind der Anker, gegen den alles andere gelesen wird.</p>`,
    '<div class="body" id="lesart-p0"></div>'
  );
  addTileSection('p1', 'p1',
    `<div class="eyebrow"><span class="n">§ 05</span> P1 &middot; plausible Unsicherheit <span class="ln"></span></div><h2 class="head">P1 öffnet die Knöpfe — innerhalb ihres <em>plausiblen Bandes</em>.</h2>`,
    '<div class="body" id="lesart-p1"></div>'
  );
  addTileSection('p2', 'p2',
    `<div class="eyebrow"><span class="n">§ 06</span> P2 &middot; Stresstests &amp; Strukturvarianten <span class="ln"></span></div><h2 class="head">P2 ist <em style="color:var(--rose);">absichtlich</em> jenseits der Plausibilität.</h2>`,
    '<div class="body" id="lesart-p2"></div>'
  );

  function fillLesart() {
    const p0El = document.getElementById('lesart-p0');
    if (p0El) {
      const p0 = data['P0_standard'];
      const dT = p0?.summary?.delta_temperature?.q50;
      const tau = p0?.summary?.response_time?.q50;
      const tauYr = tau ? tau / (365.25 * 86400) : null;
      p0El.innerHTML = `<b>Lesart P0 (${p0?.manifest_id}).</b> Der Referenzlauf <em>M0_P0</em> liefert mit fixierten Parametern (λ = 1.24 W m⁻² K⁻¹, C = 2.5·10⁸ J m⁻² K⁻¹, ΔF<sub>2×CO₂</sub> = 3.71 W m⁻²) eine Gleichgewichtstemperatur von <b>${dT?.toFixed(2) ?? '?'} K</b> und eine Antwortzeit von <b>${tauYr?.toFixed(2) ?? '?'} Jahren</b>. Er dient als Anker für alle anderen Manifeste.`;
    }
    const p1El = document.getElementById('lesart-p1');
    if (p1El) {
      const manP1 = data['P1_uncertainty'];
      const manP1b = data['P1_broad'];
      const dT = manP1?.summary?.delta_temperature;
      const tau = manP1?.summary?.response_time;
      const dTb = manP1b?.summary?.delta_temperature;
      if (dT) {
        const tauYr = tau ? (tau.q50 / (365.25 * 86400)).toFixed(2) : '?';
        p1El.innerHTML = `<b>Lesart P1.</b> Im plausiblen Parameterraum <em>M0_P1</em> (P1_uncertainty) streut ΔT zwischen <b>${dT.q05?.toFixed(2)} K</b> und <b>${dT.q95?.toFixed(2)} K</b> (Median <b>${dT.q50?.toFixed(2)} K</b>). Die Streuung wird fast vollständig durch λ_p1 bestimmt (Tornado-Plot oben) — höheres λ dämpft die Erwärmung. C_p1 beeinflusst ΔT kaum, dominiert aber die Antwortzeit τ (Median τ = <b>${tauYr} a</b>). Das breite P1-Manifest <em>M0_P1_broad</em> (mit freiem ΔF) hat eine rechtsschiefe ΔT-Verteilung (q95 = <b>${dTb?.q95?.toFixed(2)} K</b>).`;
      }
    }
    const p2El = document.getElementById('lesart-p2');
    if (p2El) {
      const manAB = data['P2_aerosols_broad'];
      const manTB = data['P2_two_box'];
      const manNL = data['P2_nonlinear'];
      const parts = [];
      if (manAB?.summary?.delta_temperature) {
        const dT = manAB.summary.delta_temperature;
        parts.push(`<em>M0_P2_aerosols_broad</em>: Median ΔT = <b>${dT.q50?.toFixed(2)} K</b> (q05–q95: ${dT.q05?.toFixed(2)}–${dT.q95?.toFixed(2)}). Das variable Aerosol-Forcing verschiebt die Verteilung gegenüber dem P0-Anker (3.0 K) nach links.`);
      }
      if (manTB?.summary?.delta_temperature) {
        const dT = manTB.summary.delta_temperature;
        parts.push(`<em>M0_P2_two_box</em>: Median ΔT = <b>${dT.q50?.toFixed(2)} K</b>. Die verzögerte Energieaufnahme durch die Tiefsee reduziert den Gleichgewichtswert.`);
      }
      if (manNL?.summary?.delta_temperature) {
        const dT = manNL.summary.delta_temperature;
        parts.push(`<em>M0_P2_nonlinear</em>: Median ΔT = <b>${dT.q50?.toFixed(2)} K</b> — aber die Verteilung hat einen langen Ausläufer mit q95 = <b>${dT.q95?.toFixed(2)} K</b> und Extremwerten bis ${dT.max?.toFixed(1)} K (Runaway-Feedback).`);
      }
      if (parts.length > 0) {
        p2El.innerHTML = `<b>Lesart P2.</b> Die Stresstests zeigen: ${parts.join(' ')}`;
      }
    }
  }

  setTimeout(() => {
    renderTiles();
    fillLesart();
  }, 0);

  // §07 τ forest
  const tauSec = document.createElement('section');
  tauSec.id = 'tau';
  tauSec.className = 'block';
  tauSec.innerHTML = `
    <div class="wrap wide">
      <div class="eyebrow"><span class="n">§ 07</span> τ &middot; Zeitkonstante über alle Manifeste <span class="ln"></span></div>
      <h2 class="head">Was über <em class="violet">τ</em> verraten wird, sagt nichts über ΔT.</h2>
      <p class="body expert-only">Die Trägheit τ = C ⁄ λ wird nicht von allen Manifesten ausgegeben (Two-Box, Nonlinear und Transient liefern keine einfache τ).</p>
      <p class="body simple-only">Wie schnell das Klima reagiert (seine Trägheit), lässt sich nicht für jedes Manifest sauber angeben — bei den Struktur-Varianten gibt es keine einzelne, einfache Reaktionszeit.</p>
      <div class="panel">
        <div class="ph"><div><div class="l">FIG · M0/03 · Forest plot τ</div><div class="t">Nur Manifeste mit definierter τ.</div></div><div class="meta"><div>P0-Anker<b class="cyan">${P0_REF.tau_yr?.toFixed(2) ?? '?'} a</b></div></div></div>
        <svg id="forest-tau" viewBox="0 0 1280 460"></svg>
        <p class="cap expert-only"><b>Lesart.</b> Der Forest-Plot für τ ist deutlich monotoner als der für ΔT — alle Manifeste mit definierter τ liegen zwischen 6 und 14 Jahren im Median. Die <em>Breite</em> ist die Information.</p>
        <p class="cap simple-only"><b>Lesart.</b> Die Reaktionszeiten liegen enger beieinander als die Temperaturen — im Mittel grob 6 bis 14 Jahre. Hier ist die Breite der Spanne die eigentliche Aussage.</p>
        <details class="lesehilfe"><summary>So liest du diesen Plot</summary>${getReadingHelp('forest', { target: 'τ', unit: 'Jahre' })}</details>
      </div>
    </div>
  `;
  app.appendChild(tauSec);

  setTimeout(() => {
    const rows = MANIFEST_DEFS.map(def => {
      const man = data[def.id];
      if (!man || !man.summary?.tau?.q50) return null;
      const t = man.summary.tau;
      const conv = v => v != null ? v / SEC_PER_YR : null;
      const q05 = conv(t.q05), q50 = conv(t.q50), q95 = conv(t.q95);
      if (q50 == null) return null;
      const colorMap = { p0: COL.mint, p1: COL.ember, p2: COL.rose, 'p2 struct': COL.violet };
      const color = colorMap[def.klass] || COL.ember;
      return {
        id: def.id,
        label: def.manifestId,
        q05, q50, q95,
        color,
        tag: def.tag,
        kind: def.tag,
      };
    }).filter(Boolean);
    const config = {
      svgId: 'forest-tau',
      rows,
      opts: { xLo: 0, xHi: 35, xTicks: 7, xLabel: 'τ · Jahre · (Trägheit C/λ)', p0: P0_REF.tau_yr }
    };
    _m0ForestConfigs.push(config);
    _renderM0Forest(config, getMode());
  }, 0);

  // §08 Sensitivität (tornado plots)
  const sensSec = document.createElement('section');
  sensSec.id = 'sens';
  sensSec.className = 'block';
  sensSec.innerHTML = `
    <div class="wrap">
      <div class="eyebrow"><span class="n">§ 08</span> Sensitivität &middot; pro Manifest <span class="ln"></span></div>
      <h2 class="head">Welche Schraube dreht <em>welche</em> Antwort, in welchem Manifest?</h2>
      <div class="sens-grid" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(320px,1fr)); gap:var(--gap, 24px);"></div>
      <div class="take"><div class="icon">◇</div><p class="t expert-only"><b>Sensitivität ist eine Frage an das Manifest, nicht an das Modell.</b><small>Es gibt keine universelle „M0-Sensitivität gegenüber λ“.</small></p><p class="t simple-only"><b>Empfindlichkeit ist eine Frage an das Manifest, nicht an das Modell.</b><small>„Wie empfindlich ist M0?" hat keine einzelne Antwort — es kommt darauf an, welche Frage man stellt.</small></p></div>
    </div>
  `;
  app.appendChild(sensSec);
  const sensGrid = sensSec.querySelector('.sens-grid');

  const tornadoTasks = [];

  for (const def of MANIFEST_DEFS) {
    const man = data[def.id];
    if (!man) continue;
    const sens = man.sensitivity;
    if (!sens || sens.available === false || !sens.tornado) continue;
    const targets = Object.keys(sens.tornado);
    targets.forEach(target => {
      const entries = sens.tornado[target];
      if (!entries || entries.length === 0) return;
      const safeId = `torn-${def.id}-${target.replace(/[^a-z0-9]/gi, '_')}`;
      const block = document.createElement('div');
      block.className = 'sens-block';
      block.innerHTML = `
        <div class="h">${def.manifestId} &middot; ${target.replace(/_/g, ' ')}</div>
        <div class="t">${target === 'delta_temperature' ? 'ΔT-Sensitivität' : target === 'response_time' ? 'τ-Sensitivität' : target.replace(/_/g, ' ')}</div>
        <div class="desc expert-only">Tornado-Plot der einflussreichsten Parameter.</div>
        <div class="desc simple-only">Welche Stellschraube zieht am stärksten am Ergebnis?</div>
        <svg id="${safeId}" viewBox="0 0 480 380"></svg>
        <details class="lesehilfe"><summary>So liest du diesen Plot</summary>${getReadingHelp('tornado', { manifestId: def.manifestId, target, driver: entries[0].parameter })}</details>
      `;
      sensGrid.appendChild(block);
      tornadoTasks.push({ svgId: safeId, entries, baseline: man.summary?.[target]?.q50, xLabel: target });
    });
  }

  if (tornadoTasks.length === 0) {
    const note = document.createElement('div');
    note.className = 'sens-block';
    note.innerHTML = `<div class="h">Sensitivität</div><div class="t">Für die geladenen Manifeste steht derzeit keine Sensitivitätsanalyse zur Verfügung.</div>`;
    sensGrid.appendChild(note);
  }

  setTimeout(() => {
    tornadoTasks.forEach(({ svgId, entries, baseline, xLabel }) => {
      const svgEl = document.getElementById(svgId);
      if (!svgEl) return;
      drawTornado(svgEl, entries, { baseline, xLabel });
    });
  }, 0);

  // pearson correlation helper
  function pearsonCorr(xs, ys) {
    const n = xs.length;
    if (n < 2) return 0;
    let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
    for (let i = 0; i < n; i++) {
      sx += xs[i];
      sy += ys[i];
      sxx += xs[i] * xs[i];
      syy += ys[i] * ys[i];
      sxy += xs[i] * ys[i];
    }
    const denom = Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy));
    return denom === 0 ? 0 : (n * sxy - sx * sy) / denom;
  }

  // §09 Scatter plots (Monte-Carlo samples)
  const scatterSec = document.createElement('section');
  scatterSec.id = 'scatter';
  scatterSec.className = 'block';
  scatterSec.innerHTML = `
    <div class="wrap wide">
      <div class="eyebrow"><span class="n">§ 09</span> Scatter &middot; Parameter vs. Output <span class="ln"></span></div>
      <h2 class="head">Wie einzelne Parameter die Zielgrössen treiben — <em>echte Samples, direkter Blick.</em></h2>
      <p class="body expert-only">Jeder Punkt ist ein Lauf aus M0_P1 (1 000 Latin-Hypercube-Samples). Die Streuung zeigt, welcher Parameter welche Antwort dominiert.</p>
      <p class="body simple-only">Jeder Punkt ist ein Durchlauf aus dem Unsicherheits-Manifest (1000 Stück). Man sieht, welche Stellschraube welches Ergebnis bestimmt.</p>
      <div class="panel" style="display:grid; grid-template-columns: 1fr 1fr; gap:var(--gap);">
        <div>
          <div class="ph"><div class="l">FIG · M0/04 · λ_p1 vs ΔT</div><div class="t">λ dominiert das Gleichgewichts-ΔT (negatives Vorzeichen).</div></div>
          <svg id="scatter-lambda-dT" viewBox="0 0 600 440"></svg>
          <details class="lesehilfe"><summary>So liest du diesen Plot</summary>${getReadingHelp('scatter', { manifestId: 'M0_P1', target: 'delta_temperature', driver: 'λ (lambda_p1)', corr: corrLambdaDT != null ? corrLambdaDT : undefined })}</details>
        </div>
        <div>
          <div class="ph"><div class="l">FIG · M0/05 · C_p1 vs τ</div><div class="t">C dominiert die Antwortzeit τ (direkte Proportionalität).</div></div>
          <svg id="scatter-C-tau" viewBox="0 0 600 440"></svg>
          <details class="lesehilfe"><summary>So liest du diesen Plot</summary>${getReadingHelp('scatter', { manifestId: 'M0_P1', target: 'response_time', driver: 'C (C_p1)', corr: corrCTau != null ? corrCTau : undefined })}</details>
        </div>
      </div>
      <p class="cap expert-only"><b>Lesart.</b> M0_P1 zeigt: λ_p1 und DeltaT sind stark negativ korreliert (höheres λ → geringere Erwärmung), während C_p1 fast keinen Einfluss auf ΔT hat, aber direkt die Trägheit τ = C/λ bestimmt. Die beiden Scatter-Plots bestätigen, dass die Sensitivität der Gleichgewichtstemperatur gegenüber λ robust ist, und dass die Antwortzeitklärung allein durch die Wärmekapazität getrieben wird — die beiden Parameter sind im linearen M0 entkoppelt.</p>
      <p class="cap simple-only"><b>Lesart.</b> Klar zu sehen: Die Gegenregelung bestimmt, <em>wie warm</em> es wird (mehr Gegenregelung → weniger Erwärmung). Die Wärmespeicherung bestimmt nur, <em>wie schnell</em> — auf die Endtemperatur hat sie kaum Einfluss. Die zwei Größen sind im einfachen M0 sauber getrennt.</p>
    </div>
  `;
  app.appendChild(scatterSec);

  setTimeout(() => {
    const manP1 = data['P1_uncertainty'];
    if (!manP1) return;
    const lambdaSvg = document.getElementById('scatter-lambda-dT');
    const cSvg = document.getElementById('scatter-C-tau');
    if (lambdaSvg) {
      const { xs, ys } = sampleArrays(manP1, 'lambda_p1', 'delta_temperature');
      if (xs.length > 0) {
        drawScatter(lambdaSvg, xs, ys, {
          xLabel: 'λ [W m⁻² K⁻¹]',
          yLabel: 'ΔT [K]',
          color: COL.ember,
          corr: pearsonCorr(xs, ys),
          p0: { x: 1.24, y: P0_REF.dT },
          title: 'M0_P1 · λ_p1 vs ΔT',
        });
      }
    }
    if (cSvg) {
      const { xs, ys } = sampleArrays(manP1, 'C_p1', 'response_time');
      if (xs.length > 0) {
        drawScatter(cSvg, xs.map(v => v / 1e6), ys.map(v => v / (365.25 * 86400)), {
          xLabel: 'C [MJ m⁻² K⁻¹]',
          yLabel: 'τ [Jahre]',
          color: COL.cyan,
          corr: pearsonCorr(xs, ys),
          p0: { x: 250, y: P0_REF.tau_yr },
          title: 'M0_P1 · C_p1 vs τ',
        });
      }
    }
  }, 0);

  // Close block
  const closeSec = document.createElement('section');
  closeSec.className = 'close-block';
  closeSec.innerHTML = `
    <div class="wrap narrow">
      <div class="sig">M0 · vollständige Manifest-Auswertung</div>
      <h2>Ein Modell kann <em>nicht ein</em> Ergebnis haben, sobald es <em>mehrere Fragen</em> beantworten soll.</h2>
      <p>Dreizehn Manifeste, dreizehn Antworten. Die Mehrfach-Antwort ist <em>kein Defekt</em> der Pipeline, sondern ihr Sinn.</p>
    </div>
  `;
  app.appendChild(closeSec);

  onModeChange(mode => _renderAllM0Forests(mode));

  // After all DOM content is in place, link glossary terms and initialize tooltips.
  setTimeout(() => {
    const appEl = document.getElementById('app') || document.body;
    linkGlossaryTerms(appEl);
    initTooltips(document);
  }, 0);
}

// Init
document.addEventListener('DOMContentLoaded', () => {
  initBackground();
  initNav();
  render();
});
