import { initBackground } from './background.js';
import { initNav } from './nav.js';
import { getManifest, m0Trajectories, sampleArrays } from './data.js';
import { COL, forest, swarm, tornado, scatter, ranking } from './charts.js';
import { getReadingHelp } from './lesehilfe-content.js';
import { initTooltips } from './tooltip.js';
import { linkGlossaryTerms } from './glossary-linker.js';
import { discussionM0, discussionM1, discussionM2, discussionCross, discussionM3 } from './discussion.js';
import { initDidaktikMode, onModeChange, getMode } from './didaktik-mode.js';

function fmt(v, d = 2) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return String(v);
  if (Math.abs(v) >= 1e6) return v.toExponential(d);
  return v.toFixed(d);
}

function readingHelp(containerId, chartType, ctx) {
  const el = document.getElementById(containerId);
  if (el) el.innerHTML = getReadingHelp(chartType, ctx);
}

function forestRows(manifestsArr, target, labels) {
  return labels.map((label, i) => {
    const m = manifestsArr[i];
    const s = m && m.summary && m.summary[target];
    if (s && s.q05 != null && s.q50 != null && s.q95 != null) {
      const kind = label.includes('P0') ? 'P0' : label.includes('P2') ? 'P2' : 'P1';
      return { label, q05: s.q05, q50: s.q50, q95: s.q95, kind };
    }
    return null;
  }).filter(Boolean);
}

const _forestConfigs = [];

function _renderForest(svgId, config, mode) {
  const svg = document.getElementById(svgId);
  if (!svg) return;
  const rows = forestRows(config.manifests, config.target, config.baseLabels);
  if (rows.length === 0) return;
  const p0Row = rows.find(r => r.kind === 'P0');
  const p0 = p0Row ? p0Row.q50 : undefined;
  const labelMap = { P0: 'Referenz', P1: 'Plausible Spanne', P2: 'Stresstest' };
  const displayRows = rows.map(r => {
    if (mode === 'simple') {
      const mapped = labelMap[r.kind];
      if (mapped) return { ...r, label: mapped };
    }
    return r;
  });
  svg.replaceChildren();
  forest(svg, displayRows, { xLabel: config.xLabel, p0 });
}

function _renderAllForests(mode) {
  for (const cfg of _forestConfigs) {
    _renderForest(cfg.svgId, cfg, mode);
  }
}

async function initPage() {
  initBackground();
  initNav();
  initDidaktikMode();

  const manifestIds = [
    ['M0', 'P0', 'M0_P0'],
    ['M0', 'P1', 'M0_P1'],
    ['M0', 'P2', 'M0_P2'],
    ['M1', 'P0', 'M1_P0'],
    ['M1', 'P1', 'M1_P1'],
    ['M1', 'P2', 'M1_P2'],
    ['M2', 'P0', 'M2_P0'],
    ['M2', 'P1', 'M2_P1'],
    ['M2', 'P1', 'M2_P1_broad'],
    ['M2', 'P2', 'M2_P2'],
    ['M0', 'P2', 'M0_P2_nonlinear'],
    ['M0', 'P2', 'M0_P2_two_box'],
    ['M2', 'P2', 'M2_P2_orig'],
  ];
  const promises = manifestIds.map(([model, space, id]) => getManifest(model, space, id));
  const manifests = await Promise.all(promises);
  const M = {};
  manifests.forEach(m => { if (m && m.manifest_id) M[m.manifest_id] = m; });

  // M3 (optionaler 3D-Kontrast) aus statischem JSON; ein Fehler bricht die Seite nicht.
  let m3data = null;
  try {
    const r = await fetch('/m3_data.json');
    if (r.ok) m3data = await r.json();
  } catch (e) {
    console.warn('M3-Daten (/m3_data.json) nicht ladbar:', e);
  }

  const get = (idx) => manifests[idx];

  const m0p1 = get(1);
  const m1p1 = get(4);
  const m2p1b = get(8);

  function setSpan(id, value, unit = '') {
    const span = document.getElementById(id);
    if (span) {
      if (value != null && !isNaN(value)) {
        span.textContent = fmt(value) + (unit ? '/ ' + unit : '');
      } else {
        span.textContent = 'nicht verfügbar';
      }
    }
  }

  if (m0p1 && m0p1.summary && m0p1.summary.delta_temperature) {
    setSpan('m0-dt-median', m0p1.summary.delta_temperature.q50, 'K');
  } else {
    setSpan('m0-dt-median', null);
  }

  if (m1p1 && m1p1.summary && m1p1.summary.delta_temperature) {
    setSpan('m1-dt-median', m1p1.summary.delta_temperature.q50, '°C');
  } else {
    setSpan('m1-dt-median', null);
  }

  if (m2p1b && m2p1b.summary && m2p1b.summary.delta_temperature) {
    setSpan('m2-dt-median', m2p1b.summary.delta_temperature.q50, '°C');
  } else {
    setSpan('m2-dt-median', null);
  }

  // M3: Gleichgewichts-Erwaermung bei CO2-Verdopplung (aus /m3_data.json, kein P1-Median).
  const m3co2 = m3data && m3data.equilibrium && m3data.equilibrium.comparisons
    && m3data.equilibrium.comparisons.CO2_2X_vs_P0;
  setSpan('m3-co2-dt', (m3co2 && Number.isFinite(m3co2.dGMT_K)) ? m3co2.dGMT_K : null, 'K');

  // --- M0 ---
  const m0_manifests = [get(0), get(1), get(2)];
  const m0_labels = ['M0 P0', 'M0 P1', 'M0 P2'];
  const m0_target = 'delta_temperature';

  // reading help
  const rows0 = forestRows(m0_manifests, m0_target, m0_labels);
  if (rows0.length) {
    const p1r0 = rows0.find(r => r.label === 'M0 P1');
    readingHelp('rh-forest-m0-dt', 'forest', {
      manifestId: 'M0_P1',
      target: m0_target,
      unit: 'K',
      q05: p1r0?.q05,
      q50: p1r0?.q50,
      q95: p1r0?.q95,
    });
  }

  _forestConfigs.push({
    svgId: 'forest-m0-dt',
    manifests: m0_manifests,
    target: m0_target,
    baseLabels: m0_labels,
    xLabel: 'ΔT (K)',
  });

  const swarmSvg = document.getElementById('swarm-m0-p1');
  if (swarmSvg && m0p1) {
    const { trajectories, band } = m0Trajectories(m0p1);
    if (trajectories.length) {
      swarm(swarmSvg, trajectories, band, { xLabel: 'Zeit (Jahre)', yLabel: 'ΔT (K)' });
      readingHelp('rh-swarm-m0-p1', 'swarm', {
        manifestId: 'M0_P1',
        target: 'delta_temperature',
      });
    }
  }

  const scatM0 = document.getElementById('scatter-m0-lambda-dt');
  if (scatM0 && m0p1) {
    const { xs, ys } = sampleArrays(m0p1, 'lambda_p1', 'delta_temperature');
    if (xs.length) {
      const n = xs.length;
      const meanX = xs.reduce((a, b) => a + b, 0) / n;
      const meanY = ys.reduce((a, b) => a + b, 0) / n;
      let cov = 0, varX = 0, varY = 0;
      for (let i = 0; i < n; i++) {
        const dx = xs[i] - meanX, dy = ys[i] - meanY;
        cov += dx * dy;
        varX += dx * dx;
        varY += dy * dy;
      }
      const corr = varX && varY ? cov / Math.sqrt(varX * varY) : undefined;
      scatter(scatM0, xs, ys, {
        xLabel: 'λ (W m⁻² K⁻¹)',
        yLabel: 'ΔT (K)',
        color: COL.cyan,
        corr,
      });
      readingHelp('rh-scatter-m0-lambda-dt', 'scatter', {
        manifestId: 'M0_P1',
        driver: 'lambda_p1',
        target: 'delta_temperature',
        corr,
      });
    }
  }

  // --- M1 ---
  const m1_manifests = [get(3), get(4), get(5)];
  const m1_labels = ['M1 P0', 'M1 P1', 'M1 P2'];
  const m1_target = 'delta_temperature';

  const rows1 = forestRows(m1_manifests, m1_target, m1_labels);
  if (rows1.length) {
    const p1r1 = rows1.find(r => r.label === 'M1 P1');
    readingHelp('rh-forest-m1-dt', 'forest', {
      manifestId: 'M1_P1',
      target: m1_target,
      unit: '°C',
      q05: p1r1?.q05,
      q50: p1r1?.q50,
      q95: p1r1?.q95,
    });
  }

  _forestConfigs.push({
    svgId: 'forest-m1-dt',
    manifests: m1_manifests,
    target: m1_target,
    baseLabels: m1_labels,
    xLabel: 'ΔT (°C)',
  });

  const tornSvg = document.getElementById('tornado-m1-dt');
  if (tornSvg && m1p1 && m1p1.sensitivity && m1p1.sensitivity.available) {
    const tornadoData = m1p1.sensitivity.tornado;
    if (tornadoData && tornadoData.delta_temperature && tornadoData.delta_temperature.length) {
      tornado(tornSvg, tornadoData.delta_temperature, {
        xLabel: 'ΔT (°C)',
        baseline: m1p1.summary?.delta_temperature?.q50,
      });
      readingHelp('rh-tornado-m1-dt', 'tornado', {
        manifestId: 'M1_P1',
        target: 'delta_temperature',
      });
    } else {
      document.getElementById('rh-tornado-m1-dt').innerHTML =
        '<p>Sensitivitätsdaten (Tornado) für M1_P1 nicht verfügbar.</p>';
    }
  }

  const scatM1 = document.getElementById('scatter-m1-bolr-dt');
  if (scatM1 && m1p1) {
    const { xs, ys } = sampleArrays(m1p1, 'B_OLR_p1', 'delta_temperature');
    if (xs.length) {
      const n = xs.length;
      const meanX = xs.reduce((a, b) => a + b, 0) / n;
      const meanY = ys.reduce((a, b) => a + b, 0) / n;
      let cov = 0, varX = 0, varY = 0;
      for (let i = 0; i < n; i++) {
        const dx = xs[i] - meanX, dy = ys[i] - meanY;
        cov += dx * dy;
        varX += dx * dx;
        varY += dy * dy;
      }
      const corr = varX && varY ? cov / Math.sqrt(varX * varY) : undefined;
      scatter(scatM1, xs, ys, {
        xLabel: 'B_OLR (W m⁻²)',
        yLabel: 'ΔT (°C)',
        color: COL.ember,
        corr,
      });
      readingHelp('rh-scatter-m1-bolr-dt', 'scatter', {
        manifestId: 'M1_P1',
        driver: 'B_OLR_p1',
        target: 'delta_temperature',
        corr,
      });
    }
  }

  // --- M2 ---
  const m2_manifests = [get(6), get(9), get(8)]; // P0, P2, P1_broad
  const m2_labels = ['M2 P0', 'M2 P2', 'M2 P1_broad'];
  const m2_target = 'delta_temperature';

  const rows2 = forestRows(m2_manifests, m2_target, m2_labels);
  if (rows2.length) {
    const p1r2 = rows2.find(r => r.label === 'M2 P1_broad');
    readingHelp('rh-forest-m2-dt', 'forest', {
      manifestId: 'M2_P1_broad',
      target: m2_target,
      unit: '°C',
      q05: p1r2?.q05,
      q50: p1r2?.q50,
      q95: p1r2?.q95,
    });
  }

  _forestConfigs.push({
    svgId: 'forest-m2-dt',
    manifests: m2_manifests,
    target: m2_target,
    baseLabels: m2_labels,
    xLabel: 'ΔT (°C)',
  });

  const rankContainer = document.getElementById('ranking-m2-p1b');
  if (rankContainer && m2p1b && m2p1b.sensitivity && m2p1b.sensitivity.available && m2p1b.sensitivity.ranking) {
    const rankingEntry = m2p1b.sensitivity.ranking.find(r => r.target === 'delta_temperature')
                      || m2p1b.sensitivity.ranking[0];
    if (rankingEntry && rankingEntry.features) {
      const rowsR = rankingEntry.features.map(f => ({
        symbol: f.name.substring(0, 2).toUpperCase(),
        name: f.name,
        value: f.coef,
        dim: 'P1',
      }));
      ranking(rankContainer, rowsR, {});
      readingHelp('rh-ranking-m2-p1b', 'ranking', {
        manifestId: 'M2_P1_broad',
        target: rankingEntry.target,
      });
    }
  } else if (m2p1b) {
    rankContainer.innerHTML = '<p class="reading-meta">Ridge‑Surrogat für M2_P1_broad nicht verfügbar.</p>';
  }

  // Tiefe, zahlen-gestuetzte Diskussion je Sektion injizieren (vor dem Linker,
  // damit Fachbegriffe in der Diskussion ebenfalls klickbar werden).
  const injectDisc = (sel, html) => {
    const wrap = document.querySelector(sel + ' .wrap');
    if (wrap) wrap.insertAdjacentHTML('beforeend', html);
  };
  injectDisc('#m0-diskussion', discussionM0(M));
  injectDisc('#m1-diskussion', discussionM1(M));
  injectDisc('#m2-diskussion', discussionM2(M));
  injectDisc('#m3-diskussion', discussionM3(m3data));
  injectDisc('#querschnitt', discussionCross(M, m3data));

  // initial forest rendering (didaktik-aware)
  _renderAllForests(getMode());
  onModeChange(mode => _renderAllForests(mode));

  // Activate glossary and tooltips after all rendering
  const root = document.getElementById('app') || document.body;
  if (typeof linkGlossaryTerms === 'function') {
    linkGlossaryTerms(root);
  }
  if (typeof initTooltips === 'function') {
    initTooltips(document);
  }
}

initPage().catch(err => {
  console.error('Fehler beim Initialisieren der Ergebnisse-Seite:', err);
});
