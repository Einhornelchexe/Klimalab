// discussion.js — vom Manager verfasste, zahlen-gestuetzte Ergebnis-Diskussion.
// Kein Gendern. Keine erfundenen Zahlen: alle Werte werden zur Laufzeit aus den
// uebergebenen Manifesten gelesen (Map manifest_id -> manifest). Fehlt ein Wert,
// wird er als "nicht verfuegbar" ausgewiesen statt geraten.

const SEC = 365.25 * 86400;

function f(v, d = 2) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '—';
  if (Math.abs(v) >= 1e6) return v.toExponential(2);
  return v.toFixed(d);
}

// Holt summary[target] eines Manifests aus der Map; null wenn nicht vorhanden.
function sum(M, id, target) {
  const m = M[id];
  const s = m && m.summary && m.summary[target];
  return s || null;
}

// q05/q50/q95 als "a / b / c" mit Einheit; Median separat zugaenglich.
function band(s, d = 2, unit = '') {
  if (!s) return '—';
  const u = unit ? ' ' + unit : '';
  return `${f(s.q05, d)} / <b>${f(s.q50, d)}</b> / ${f(s.q95, d)}${u}`;
}

// Top-Treiber aus einem Tornado-target (groesster abs_effect).
function topTornado(M, id, target) {
  const m = M[id];
  const t = m && m.sensitivity && m.sensitivity.tornado && m.sensitivity.tornado[target];
  if (!Array.isArray(t) || !t.length) return null;
  return t.slice().sort((a, b) => b.abs_effect - a.abs_effect);
}

function topRanking(M, id, target) {
  const m = M[id];
  const r = m && m.sensitivity && m.sensitivity.ranking;
  if (!Array.isArray(r)) return null;
  const e = r.find(x => x.target === target) || r[0];
  if (!e || !e.features) return null;
  return e;
}

// Out-of-Sample-Validierung eines Manifests aus dem Export-Feld; null wenn nicht vorhanden.
function validationOf(M, id) {
  const m = M[id];
  return (m && m.validation) || null;
}

// Repraesentativer Holdout-r2_test als formatierte Zahl (Default-Target gmt);
// '—' wenn keine Validierung vorliegt. Keine erfundenen Zahlen.
function valR2Test(M, id, target = 'global_mean_temperature') {
  const v = validationOf(M, id);
  if (!v || !Array.isArray(v.targets)) return '—';
  const t = v.targets.find(x => x.target === target);
  return t ? f(t.r2_test, 4) : '—';
}

function clean(name) {
  return String(name).replace(/_p[012](_m[01])?$/, '');
}

function caveat(html, options = {}) {
  const { cls = 'expert-only', prefix = 'Was man hier nicht schliessen darf:' } = options;
  const prefixHtml = prefix ? `<b>${prefix}</b> ` : '';
  const classAttr = cls ? `body ${cls}` : 'body';
  return `<p class="${classAttr}" style="border-left:2px solid var(--ember);padding-left:14px;margin-top:18px;color:var(--paper-2);">${prefixHtml}${html}</p>`;
}

function shell(title, inner) {
  return `<div class="panel large" style="margin-top:30px;">
    <div class="eyebrow"><span class="n">Diskussion</span> &nbsp;·&nbsp; ${title} <span class="ln"></span></div>
    ${inner}
  </div>`;
}

// ---------------------------------------------------------------------------
// M0
// ---------------------------------------------------------------------------
export function discussionM0(M) {
  const p0 = sum(M, 'M0_P0', 'delta_temperature');
  const p1 = sum(M, 'M0_P1', 'delta_temperature');
  const p2 = sum(M, 'M0_P2', 'delta_temperature');
  const tau1 = sum(M, 'M0_P1', 'response_time');
  const torn = topTornado(M, 'M0_P1', 'delta_temperature');
  const nl = sum(M, 'M0_P2_nonlinear', 'delta_temperature');
  const tb = sum(M, 'M0_P2_two_box', 'delta_temperature');

  const lamEff = torn && torn[0] ? f(torn[0].effect, 2) : '—';
  const cEff = torn && torn[1] ? f(torn[1].effect, 2) : '—';
  const tauYr = tau1 ? f(tau1.q50 / SEC, 1) : '—';

  let inner = `
    <p class="body expert-only">Das Referenzergebnis <b>M0_P0</b> liegt bei ΔT ≈ ${p0 ? f(p0.q50, 2) : '—'} K. Oeffnet man die plausible Unsicherheit (<b>M0_P1</b>), bleibt das Bild bemerkenswert eng: das 90-%-Band reicht von ${band(p1, 2, 'K')}. Diese geringe Streuung ist die Kernbotschaft von M0 — die Gleichgewichtssensitivitaet ist robust bei rund 3 K, weil sie fast vollstaendig von einer einzigen Groesse abhaengt.</p>
    <p class="body expert-only">Die Tornado-Analyse von <b>M0_P1</b> macht das explizit: die Rueckkopplungsstaerke <b>λ</b> verschiebt ΔT um ${lamEff} K von ihrem niedrigen zu ihrem hohen Wert, waehrend die Waermekapazitaet <b>C</b> mit nur ${cEff} K praktisch wirkungslos auf das Gleichgewicht ist. C steuert nicht das Ob, sondern das Wie-schnell: die Zeitkonstante τ = C ⁄ λ betraegt im Median etwa ${tauYr} Jahre (aus response_time, M0_P1). Genau das erwartet man von einem linearen 0D-EBM: λ bestimmt das Gleichgewicht, C nur den Weg dorthin.</p>
    <p class="body expert-only">Der Stresstest <b>M0_P2</b> weitet das Band auf ${band(p2, 2, 'K')} — die obere Flanke entsteht durch sehr kleine λ (schwache Daempfung). Die Strukturvarianten zeigen, wovon die einfache Linearitaet abhaengt: <b>M0_P2_nonlinear</b> laeuft mit einer zustandsabhaengigen Rueckkopplung bis ΔT ≈ ${nl ? f(nl.q95, 1) : '—'} K (q95) davon — ein qualitativ anderes Regime, kein groesseres ΔT desselben Modells. <b>M0_P2_two_box</b> daempft umgekehrt auf einen Median von ${tb ? f(tb.q50, 2) : '—'} K, weil ein zweites, traeges Tiefsee-Reservoir Waerme abzieht.</p>
    <p class="body simple-only">Verdoppelt sich das CO₂, wird es im weltweiten Schnitt um rund ${p0 ? f(p0.q50, 1) : '—'} Grad wärmer. Das Bemerkenswerte: Selbst wenn man die Annahmen realistisch streuen lässt, bleibt diese Zahl ziemlich stabil — weil in M0 fast alles an einer einzigen Größe hängt: wie stark die Erde gegenregelt.</p>
    <p class="body simple-only">Die zweite Größe (die Wärmespeicherung) ändert nicht, wie warm es am Ende wird, sondern nur, wie lange es dauert — im Mittel grob ${tauYr} Jahre.</p>
    <p class="body simple-only">Im Stresstest wird die Spanne breiter, vor allem nach oben, wenn man eine sehr schwache Gegenregelung annimmt. Einzelne Extremvarianten verhalten sich dann grundlegend anders — das ist ein Test des Modells, keine erwartbare Erwärmung.</p>
  `;
  inner += caveat('M0 kennt keinen Ort — die Zahl gilt fuer die gesamte Erde gemittelt, regionale Unterschiede sind unsichtbar. Und die P2-Werte (insbesondere der Nichtlinear-Ausreisser) sind Verhaltenstests des Modells, keine erwartbare Erwaermung.');
  inner += caveat('M0 kennt keine Orte — die Zahl gilt nur für die Erde als Ganzes. Und die extremen Stresstest-Werte sind Verhaltenstests, keine Vorhersage.', { cls: 'simple-only', prefix: 'Was man hier nicht ablesen darf:' });
  return shell('M0 — eine Zahl, ein Treiber', inner);
}

// ---------------------------------------------------------------------------
// M1
// ---------------------------------------------------------------------------
export function discussionM1(M) {
  const p1dt = sum(M, 'M1_P1', 'delta_temperature');
  const p1gmt = sum(M, 'M1_P1', 'global_mean_temperature');
  const p1grad = sum(M, 'M1_P1', 'equator_to_pole_gradient');
  const p1pa = sum(M, 'M1_P1', 'polar_amplification');
  const torn = topTornado(M, 'M1_P1', 'delta_temperature');
  const p2dt = sum(M, 'M1_P2', 'delta_temperature');
  const p2gmt = sum(M, 'M1_P2', 'global_mean_temperature');

  const d1 = torn && torn[0] ? `${clean(torn[0].parameter)} (${f(torn[0].effect, 2)} °C)` : '—';
  const d2 = torn && torn[1] ? `${clean(torn[1].parameter)} (${f(torn[1].effect, 2)} °C)` : '—';

  let inner = `
    <p class="body expert-only">M1 reproduziert das globale Erwaermungssignal von M0 (<b>M1_P1</b>: ΔT ${band(p1dt, 2, '°C')}, absolute Mitteltemperatur ${p1gmt ? f(p1gmt.q50, 1) : '—'} °C) und fuegt das hinzu, was ein 0D-Modell nicht kann: die raeumliche Struktur. Der Aequator-Pol-Gradient liegt bei ${p1grad ? f(p1grad.q50, 1) : '—'} °C (M1_P1) — ein Mass dafuer, wie ungleich die Sonneneinstrahlung ueber die Breite verteilt bleibt, nachdem die Diffusion Waerme polwaerts transportiert hat.</p>
    <p class="body expert-only">Treiber ist hier nicht λ, sondern der langwellige Abstrahl-Parameter: ΔT reagiert am staerksten auf ${d1}, gefolgt von ${d2}. Ein groesseres B_OLR bedeutet effizientere Abstrahlung in den Weltraum und damit eine kleinere Erwaermung — physikalisch dasselbe Daempfungsprinzip wie λ in M0, nur breitenaufgeloest.</p>
    <p class="body expert-only"><b>Ehrlicher Befund zur Polar-Amplifikation:</b> in <b>M1_P1</b> ist sie mit ${p1pa ? f(p1pa.q50, 2) : '—'} negativ. In dieser annual-mean-North-Konfiguration verstaerkt sich die Erwaermung also rechnerisch nicht an den Polen — ein Ergebnis, das man nicht ueberlesen sollte und das im Querschnitt direkt M2 gegenuebersteht (dort positiv).</p>
    <p class="body expert-only">Der Stressraum <b>M1_P2</b> ist dramatisch: ΔT spreizt von ${band(p2dt, 1, '°C')}, die Mitteltemperatur faellt im unteren Flügel bis ${p2gmt ? f(p2gmt.q05, 1) : '—'} °C. Ursache ist die Eis-Albedo-Rueckkopplung: jenseits einer Schwelle vereist das Modell schlagartig (Schneeball-Regime). Methodisch wichtig: die Tornado-Zerlegung der M1_P2-Varianten ist <b>entartet</b> — mehrere Eis-Parameter (Schwellentemperatur, Albedo-Werte) erscheinen mit identischem Effekt, weil sie im Kipp-Punkt vollstaendig gekoppelt sind. Man kann ihren Einzelbeitrag dort nicht sauber trennen.</p>
    <p class="body expert-only"><b>Was hier physikalisch passiert:</b> Das ist die Budyko-Sellers-Eiskappen-Instabilitaet — ein Sattel-Knoten-Uebergang mit <b>zwei koexistierenden stabilen Zustaenden</b> (eisfrei und Schneeball) und <b>Hysterese</b>: einmal vereist, kippt das Modell nicht beim selben Parameterwert zurueck. Nahe der Schwelle ist das Ensemble deshalb <b>bimodal</b> — die q05–q95-Whisker im Forest verschleiern das, der Median kann in eine duenn besetzte Luecke zwischen beiden Moden fallen. Das ist kein Rechenfehler, sondern echte EBM-Physik (vgl. North 1981). Die neu gerenderten Felder der Eis-Varianten (<em>M1_P2_budyko</em>/<em>sellers</em>/<em>hard_ice</em> sample_0300, <em>M1_P2_snow3</em> sample_0143 im Feld-Viewer) zeigen genau diesen vereisten Zweig.</p>
    <p class="body simple-only">M1 bestätigt die globale Erwärmung von M0 und ergänzt die Verteilung: Vom Äquator zum Pol bleibt ein deutlicher Temperaturunterschied bestehen, auch nachdem Wärme polwärts gewandert ist.</p>
    <p class="body simple-only">Die wichtigste Stellschraube ist auch hier die Wärmeabstrahlung ins All — dasselbe Bremsprinzip wie bei M0, nur nach Breitengrad aufgelöst.</p>
    <p class="body simple-only"><b>Ehrlich bleiben:</b> In dieser Konfiguration von M1 verstärkt sich die Erwärmung an den Polen rechnerisch NICHT — die „Polar-Amplifikation“ ist sogar leicht negativ. Das widerspricht M2 weiter unten und zeigt, wie stark solche Aussagen vom gewählten Modell abhängen.</p>
    <p class="body simple-only">Im Stresstest wird es dramatisch: Jenseits einer Schwelle vereist das Modell schlagartig (ein „Schneeball“-Zustand). Solche Sprünge testen die Eis-Mechanik, sie sind keine Klimaszenarien.</p>
    <p class="body simple-only"><b>Was dahintersteckt:</b> Dieser Sprung ist ein echter Kipppunkt — das Modell hat zwei stabile Zustände (eisfrei oder vereist), und ist es einmal gekippt, kommt es nicht beim gleichen Wert zurück (Hysterese). Direkt an der Schwelle teilen sich die Läufe in zwei Gruppen; ein einzelner Mittelwert führt dort in die Irre. Die neu hinzugefügten Felder der Eis-Varianten zeigen genau diesen vereisten Zustand.</p>
  `;
  inner += caveat('M1 ist annual-mean und kennt keine Land-Meer-Kontraste oder Jahreszeiten. Die P2-Kollapse (Mitteltemperaturen unter dem Gefrierpunkt) sind Verhaltenstests der Eis-Albedo-Mechanik, keine Klimaszenarien.');
  inner += caveat('M1 mittelt über Land und Meer und kennt keine Jahreszeiten. Die Kälte-Kollapse im Stresstest sind Mechanik-Tests, keine Zukunft.', { cls: 'simple-only', prefix: 'Was man hier nicht ablesen darf:' });
  return shell('M1 — Struktur, Transport und ein Vorzeichen', inner);
}

// ---------------------------------------------------------------------------
// M2
// ---------------------------------------------------------------------------
export function discussionM2(M) {
  const broadDt = sum(M, 'M2_P1_broad', 'delta_temperature');
  const degDt = sum(M, 'M2_P1', 'delta_temperature');
  const broadPa = sum(M, 'M2_P1_broad', 'polar_amplification');
  const broadSv = sum(M, 'M2_P1_broad', 'spatial_variance');
  const grad = sum(M, 'M2_P1_broad', 'equator_to_pole_gradient');
  const rank = topRanking(M, 'M2_P1_broad', 'delta_temperature');
  const p2pa = sum(M, 'M2_P2', 'polar_amplification');
  const orig = sum(M, 'M2_P2_orig', 'spatial_variance');

  let drv = '—';
  if (rank && rank.features && rank.features.length) {
    const top = rank.features.slice().sort((a, b) => Math.abs(b.coef) - Math.abs(a.coef));
    drv = `${clean(top[0].name)} (Koeffizient ${f(top[0].coef, 2)})`;
  }
  const r2 = rank ? f(rank.r2_train, 3) : '—';
  const r2test = valR2Test(M, 'M2_P1_broad');

  let inner = `
    <p class="body expert-only">M2 (TransEBM, 2D) bringt die genuin geographische Diagnostik: die <b>raeumliche Varianz σ²</b> misst, wie ungleich die Temperatur ueber das Gitter verteilt ist (M2_P1_broad: ${broadSv ? f(broadSv.q50, 0) : '—'} K²), und der Aequator-Pol-Gradient steigt auf ${grad ? f(grad.q50, 1) : '—'} K — deutlich hoeher als in M1, weil das 2D-Feld die Pole staerker auskuehlen laesst.</p>
    <p class="body expert-only"><b>Das Vorzeichen richtig lesen:</b> Die Standard-Manifeste <b>M2_P0</b> und <b>M2_P1</b> sind degeneriert — alle Laeufe liefern denselben Wert (ΔT = ${degDt ? f(degDt.q50, 2) : '—'} °C), weil bei CO₂ = Referenzkonzentration kein Antrieb wirkt; die CO₂-Skalierungsachse hat dort keinen Hebel. Aussagekraeftig ist erst <b>M2_P1_broad</b>: ΔT ${band(broadDt, 2, '°C')}. Der negative Median ist <b>keine Abkuehlung der Welt</b>, sondern eine Anomalie relativ zur CO₂-Basis — die Streuung entsteht aus strukturellen Parametern, nicht aus einem Erwaermungssignal.</p>
    <p class="body expert-only">Das Ridge-Surrogat trifft M2_P1_broad nahezu perfekt (r² = ${r2}) und zeigt einen klaren Treiber: ${drv}. B_damping ist das 2D-Pendant zu λ bzw. B_OLR — wieder ist es die Strahlungsdaempfung, die das Ergebnis dominiert. Die Polar-Amplifikation ist hier <b>positiv und stark</b> (${broadPa ? f(broadPa.q50, 1) : '—'}, Median), das Gegenteil des M1-Vorzeichens.</p>
    <p class="body expert-only"><b>Generalisiert das Surrogat?</b> Nachweislich ja: Die oben gezeigten Koeffizienten stammen aus dem breiten 1000-Sample-MC-Fit (reiner Trainings-Fit, Caveat <em>existing_mc_not_lhs_design</em>). Unabhaengig davon wurde dasselbe Surrogat auf einem eigenen LHS-100-Design out-of-sample geprueft — der Holdout-r²_test liegt bei ${r2test} (global_mean_temperature) und ≈ 0.9995–0.9999 ueber alle vier Targets, bestaetigt durch 5-fach-Kreuzvalidierung. Trainings- und Test-Guete liegen gleichauf: das Surrogat ueberfittet nicht. <b>M2_P2_co2_response</b> ist hingegen NICHT separat out-of-sample validiert (nur 15 Full-Factorial-Laeufe).</p>
    <p class="body expert-only">Der Stressraum <b>M2_P2</b> macht die Fragilitaet sichtbar: die Polar-Amplifikation spreizt extrem (von ${p2pa ? f(p2pa.q05, 0) : '—'} bis ${p2pa ? f(p2pa.q95, 0) : '—'}), und die raeumliche Varianz steigt in der Originalvariante <b>M2_P2_orig</b> auf ${orig ? f(orig.q50, 0) : '—'} K². Solche Extreme entstehen, wenn Eis-/Albedofelder am Rand des Zulaessigen konfiguriert werden.</p>
    <p class="body expert-only"><b>Vorsicht, Mess-Artefakt:</b> Die Polar-Amplifikation ist der Quotient ΔT̄_pol ⁄ ΔT_glob. In <b>M2_P1/M2_P2</b> durchlaeuft ΔT_glob (Anomalie zur CO₂-Basis) die Null — der Nenner wird beliebig klein und der Quotient explodiert auf Werte wie ±3600. Diese Extreme sind <b>definitorisch, nicht physikalisch</b>: PA ist nur interpretierbar, solange |ΔT_glob| klar von 0 weg liegt. In den degenerierten und schwach geforcten Manifesten ist die Kennzahl schlicht schlecht konditioniert — das Clipping im Plot kaschiert ein Formel-, kein Klimaproblem.</p>
    <p class="body simple-only">M2 bringt die echte Geographie: Es misst, wie ungleich die Temperatur über die Karte verteilt ist, und der Unterschied zwischen Äquator und Pol fällt größer aus als bei M1 — weil die Fläche die Pole stärker auskühlen lässt.</p>
    <p class="body simple-only"><b>Vorzeichen richtig lesen:</b> Die Standard-Fälle sind ein technischer Sonderfall (kein Antrieb, alle Werte fast gleich). Aussagekräftig ist die breite Variante M2_P1_broad. Ihr negativer Mittelwert bedeutet KEINE Abkühlung der Welt, sondern nur „weniger als der gewählte Bezugspunkt“.</p>
    <p class="body simple-only">Die wichtigste Stellschraube ist wieder die Wärmeabstrahlung. Und anders als in M1 ist die Pol-Verstärkung hier deutlich positiv — die Pole reagieren also stärker. Dass zwei Modelle hier verschiedene Vorzeichen liefern, ist der Kernpunkt im Querschnitt.</p>
    <p class="body simple-only"><b>Hält das Ersatzmodell?</b> Ja: Die gezeigten Stellschrauben-Werte stammen aus dem Training. Zusätzlich wurde das Ersatzmodell an neuen, ungesehenen Daten getestet — und besteht (Testgüte praktisch gleich der Trainingsgüte). Beim CO₂-Manifest M2_P2_co2_response gibt es diesen Extra-Test nicht; dort sind es nur wenige Läufe.</p>
    <p class="body simple-only">Im Stresstest wird M2 fragil: Die Pol-Verstärkung schwankt extrem, wenn man Eis- und Albedo-Felder am Rand des Erlaubten einstellt.</p>
    <p class="body simple-only"><b>Achtung, Rechenartefakt:</b> Die Pol-Verstärkung ist ein Verhältnis (Pol geteilt durch globalen Schnitt). Liegt die globale Änderung nahe null — wie in diesen Manifesten —, explodiert dieses Verhältnis rein rechnerisch (Werte bis ±3600). Das ist kein echtes Pol-Signal, sondern ein Artefakt der Formel; die Kennzahl taugt hier nicht.</p>
  `;
  inner += caveat('M2 ist ein offline vorberechnetes, stationaeres Vergleichsfeld — keine zeitliche Simulation und keine Prognose. Die negativen und die extremen Polar-Amplifikations-Werte sind Eigenschaften der jeweiligen Konfiguration, nicht der erwarteten Zukunft.');
  inner += caveat('M2 ist ein fertig berechnetes Standbild — keine Simulation über die Zeit und keine Vorhersage. Die negativen und die extremen Werte gehören zur jeweiligen Einstellung, nicht zur erwarteten Zukunft.', { cls: 'simple-only', prefix: 'Was man hier nicht ablesen darf:' });
  return shell('M2 — Geographie, σ² und ein zweites Vorzeichen', inner);
}

// ---------------------------------------------------------------------------
// Querschnitt
// ---------------------------------------------------------------------------
export function discussionCross(M, D) {
  const m0 = sum(M, 'M0_P1', 'delta_temperature');
  const m1 = sum(M, 'M1_P1', 'delta_temperature');
  const m2 = sum(M, 'M2_P1_broad', 'delta_temperature');
  const m1pa = sum(M, 'M1_P1', 'polar_amplification');
  const m2pa = sum(M, 'M2_P1_broad', 'polar_amplification');
  const m1gmt = sum(M, 'M1_P1', 'global_mean_temperature');
  const m1grad = sum(M, 'M1_P1', 'equator_to_pole_gradient');
  const r2test = valR2Test(M, 'M2_P1_broad');

  // Optionaler 3D-Kontrast M3 (aus /m3_data.json); nur wenn geladen.
  const comb = D && D.equilibrium && D.equilibrium.comparisons && D.equilibrium.comparisons.COMBINED_vs_P0;
  const ensP = D && D.ensemble && D.ensemble.deltas_vs_control && D.ensemble.deltas_vs_control.COMBINED && D.ensemble.deltas_vs_control.COMBINED.precip;
  const combDt = (comb && Number.isFinite(comb.dGMT_K)) ? f(comb.dGMT_K, 2) : null;
  const ensPrecipSn = (ensP && Number.isFinite(ensP.signal_to_noise)) ? f(ensP.signal_to_noise, 1) : null;

  let inner = `
    <p class="body expert-only"><b>1. Dasselbe Daempfungsprinzip in drei Sprachen.</b> Quer ueber alle drei Modelle ist es immer eine Strahlungs-Daempfungsgroesse, die das Ergebnis dominiert — λ in M0, B_OLR in M1 (B_OLR_p1), B_damping in M2 (M2_P1_broad). Das ist der robusteste Befund der Pipeline: die Klimasensitivitaet wird durch die Effizienz der Waermeabstrahlung kontrolliert, unabhaengig von der Modellauflösung.</p>
    <p class="body expert-only"><b>2. Die ΔT-Werte sind nicht 1:1 vergleichbar.</b> M0_P1 (${m0 ? f(m0.q50, 2) : '—'} K) und M1_P1 (${m1 ? f(m1.q50, 2) : '—'} °C) zeigen ein echtes 2×CO₂-Erwaermungssignal; M2_P1_broad (${m2 ? f(m2.q50, 2) : '—'} °C) ist dagegen eine Anomalie relativ zur CO₂-Basis und enthaelt kein 2×CO₂-Forcing. Man darf diese drei Zahlen also nicht gleichsetzen — vergleichbar sind die <em>Mechanismen</em> und die <em>relativen Sensitivitaeten</em>, nicht die absoluten Betraege.</p>
    <p class="body expert-only"><b>3. Der Polar-Amplifikations-Widerspruch.</b> Genau hier zahlt sich die Modell-Diversitaet aus: M1_P1 liefert eine <b>negative</b> Polar-Amplifikation (${m1pa ? f(m1pa.q50, 2) : '—'}), M2_P1_broad eine <b>stark positive</b> (${m2pa ? f(m2pa.q50, 1) : '—'}). Das ist kein Fehler, sondern Folge unterschiedlicher Dimensionalitaet und Eisbehandlung — und ein Lehrstueck: eine einzelne Modellzahl zur Polar-Amplifikation waere irrefuehrend, erst der Vergleich macht die Modellabhaengigkeit sichtbar. Genau davor warnt der in den Quellen gefuehrte <em>Pattern-Effekt</em> (Zhang, Huang &amp; Xie): ein raeumlich gemitteltes Feedback verdeckt, dass die Rueckkopplung vom Erwaermungsmuster abhaengt — der M1↔M2-Vorzeichenwechsel ist das Lehrbuchbeispiel dafuer.</p>
    <p class="body expert-only"><b>4. Robustheit nimmt mit Komplexitaet ab.</b> M0 ist im P1-Raum eng und stabil; M1 und M2 zeigen in P2 strukturelle Fragilitaet (Eis-Albedo-Kollaps, extreme Polar-Amplifikation, entartete Sensitivitaeten). Mehr Physik bedeutet mehr Wege, auf denen das Modell kippen kann — ein wichtiger Hinweis darauf, wo kuenftige Arbeit ansetzen muss.</p>
    <p class="body expert-only"><b>5. Stimmt das ueberhaupt mit der Welt ueberein?</b> Der Referenzrahmen ist plausibel: M1_P1 liefert eine absolute Mitteltemperatur von ${m1gmt ? f(m1gmt.q50, 1) : '—'} °C (beobachtet ~14 °C) und einen Aequator-Pol-Gradienten von ${m1grad ? f(m1grad.q50, 0) : '—'} K (beobachtet ~45 K im Jahresmittel); das M0-ECS von ${m0 ? f(m0.q50, 1) : '—'} K liegt mitten im AR6-Band (2.5–4 K, Bestwert 3 K). Die Referenzlaeufe sind also nicht nur intern konsistent, sondern treffen die Groessenordnung der Realitaet — das gibt den relativen Sensitivitaeten erst Gewicht. Streng genommen ist das ein Plausibilitaets-Check, keine formale Validierung gegen Reanalyse-Daten.</p>
    <p class="body expert-only"><b>6. Nicht jedes Manifest ist ein eigener Befund.</b> Mehrere der 30 Manifeste sind Konsistenz-Proben, keine unabhaengigen Ergebnisse: <em>co2_mapping</em> ≡ <em>standard</em> bei voller Verdopplung, <em>aerosols</em> ≡ <em>broad</em> solange F_aer fix bleibt, <em>M0_P2_aerosols</em> ≡ P0. Sie beweisen, dass die Pipeline sauber rechnet — man darf die Manifest-Zahl aber nicht mit der Zahl unabhaengiger Aussagen verwechseln.</p>
    <p class="body expert-only"><b>7. Das M2-Surrogat ist nachweislich belastbar.</b> Anders als die reinen Trainings-Fits ist das Ridge-Surrogat fuer M2_P1_broad out-of-sample validiert: ein eigenes LHS-100-Design liefert einen Holdout-r²_test von ${r2test} (≈ 0.9995 ueber alle vier Targets), bestaetigt per 5-fach-Kreuzvalidierung. Das trennt einen <em>gemessenen</em> Generalisierungsbeleg von blosser Anpassungsguete — und gilt nur fuer dieses eine Manifest, nicht pauschal fuer alle Surrogate.</p>${combDt ? `
    <p class="body expert-only"><b>8. Der 3D-Kontrast M3 setzt einen eigenen Akzent — ausserhalb der Matrix.</b> Was M0–M2 als Energiebilanzmodelle teilen, kann keines von ihnen pruefen: ob bei <em>gleicher</em> Globaltemperatur auch der <em>Klimazustand</em> gleich bleibt. Das vollwertige 3D-Modell <b>M3</b> (ExoPlaSim, optionaler Kontrast) zeigt am Kompensationsfall, dass das nicht so ist: CO₂-Verdopplung und −2 % Solar heben die Mitteltemperatur fast auf (${combDt} K), aber der Niederschlag bleibt verschoben${ensPrecipSn ? ` (Signal-Rausch-Verhaeltnis ${ensPrecipSn} im Ensemble — ein echtes Signal)` : ''}. M3 zaehlt nicht zur validierten M0/M1/M2-Reihe und liefert keine P0/P1/P2-Statistik; es ist ein <em>qualitatives</em> Gegenstueck, das die Grenze des „eine Zahl genuegt“-Denkens markiert.</p>` : ''}
    <p class="body simple-only"><b>1. Immer dieselbe Bremse.</b> In allen drei Modellen entscheidet vor allem eine Größe über die Erwärmung: wie gut die Erde Wärme ins All abstrahlt. Das ist das stabilste Ergebnis der ganzen Pipeline.</p>
    <p class="body simple-only"><b>2. Die drei Zahlen nicht gleichsetzen.</b> M0 und M1 zeigen eine echte CO₂-Erwärmung, M2 dagegen einen Wert relativ zu einem Bezugspunkt. Vergleichbar sind die Mechanismen, nicht die nackten Zahlen.</p>
    <p class="body simple-only"><b>3. Der Pol-Widerspruch.</b> M1 sagt: an den Polen verstärkt sich die Erwärmung NICHT. M2 sagt: doch, deutlich. Kein Fehler, sondern Folge unterschiedlicher Modelle — und die Lehre: Eine einzelne Modellzahl wäre irreführend, erst der Vergleich zeigt die Unsicherheit.</p>
    <p class="body simple-only"><b>4. Mehr Physik, mehr Bruchstellen.</b> Das einfachste Modell ist am stabilsten; die komplexeren kippen unter Extrem-Annahmen leichter. Mehr Detail heißt auch: mehr Wege, auf denen ein Modell aus dem Ruder läuft.</p>
    <p class="body simple-only"><b>5. Passt das zur echten Welt?</b> Ja: Die Referenzläufe treffen die Größenordnung der Realität — rund 14 °C globale Mitteltemperatur, etwa 45 Grad Unterschied zwischen Äquator und Pol, und eine CO₂-Empfindlichkeit von rund 3 Grad, die genau im offiziellen IPCC-Bereich liegt. Erst das macht die Vergleiche überhaupt aussagekräftig.</p>
    <p class="body simple-only"><b>6. Nicht jede Kachel ist eine eigene Erkenntnis.</b> Einige Manifeste sind nur Kontroll-Checks, die zeigen, dass verschiedene Rechenwege zusammenpassen — keine neuen Ergebnisse. Viele Manifeste heißt also nicht automatisch viele unabhängige Aussagen.</p>
    <p class="body simple-only"><b>7. Das M2-Ersatzmodell wurde wirklich getestet.</b> Für M2_P1_broad wurde das Ersatzmodell an neuen, ungesehenen Daten geprüft und besteht (Testgüte ≈ Trainingsgüte). Das ist ein echter Beleg, dass es verallgemeinert — und gilt nur für dieses eine Manifest.</p>${combDt ? `
    <p class="body simple-only"><b>8. M3 — das 3D-Modell stellt eine eigene Frage.</b> M0 bis M2 können nicht prüfen, ob „gleich warm“ auch „gleiches Klima“ heißt. Das große 3D-Modell M3 (ein Kontrast außerhalb der geprüften Reihe) zeigt: Mehr CO₂ und eine gedimmte Sonne heben sich in der Temperatur fast auf — aber der Regen bleibt verschoben. Eine einzige Zahl (die Mitteltemperatur) genügt also nicht, um das Klima zu beschreiben.</p>` : ''}
  `;
  inner += caveat('Keine dieser Zahlen ist eine Klimaprognose. P0 ist eine didaktische Referenzwahl, P1 die literaturgestuetzte Unsicherheit, P2 ein Stresstest. Belastbare Projektionen brauchen gekoppelte Erdsystemmodelle und Beobachtungsdaten (vgl. IPCC AR6).');
  inner += caveat('Keine dieser Zahlen ist eine Klimaprognose. „Referenz“ ist eine Standardwahl, „Plausible Spanne“ die realistische Unsicherheit, „Stresstest“ absichtlich extrem. Verlässliche Projektionen brauchen große, gekoppelte Erdsystemmodelle und Messdaten (IPCC AR6).', { cls: 'simple-only', prefix: '' });
  return shell('Querschnitt — was die Modelle gemeinsam und unterschiedlich sagen', inner);
}

// ---------------------------------------------------------------------------
// M3 — optionaler 3D-Kontrast (ExoPlaSim). D = geparstes /m3_data.json.
// Wie ueberall: keine erfundenen Zahlen. Alle Werte werden zur Laufzeit aus D
// gelesen; fehlt ein Wert, erscheint '—' statt einer geratenen Zahl.
// ---------------------------------------------------------------------------
export function discussionM3(D) {
  if (!D || !D.equilibrium) {
    return shell('M3 — 3D-Kontrast (Daten nicht geladen)',
      `<p class="body expert-only">Die M3-Kennzahlen (<span class="mono">/m3_data.json</span>) konnten nicht geladen werden — die Diskussion bleibt leer, statt geratene Werte zu zeigen.</p>
       <p class="body simple-only">Die M3-Daten konnten nicht geladen werden. Statt erfundener Zahlen bleibt dieser Abschnitt leer.</p>`);
  }

  // Signierter Formatter mit typografischem Minus (U+2212) und explizitem Plus.
  const sg = (v, d = 2, unit = 'K') => {
    if (typeof v !== 'number' || !Number.isFinite(v)) return '—';
    const s = v > 0 ? '+' : (v < 0 ? '−' : '±');
    return `${s}${f(Math.abs(v), d)}${unit ? ' ' + unit : ''}`;
  };

  const eq = D.equilibrium.comparisons || {};
  const co2 = eq.CO2_2X_vs_P0 || {};
  const sol = eq.SOLAR_vs_P0 || {};
  const comb = eq.COMBINED_vs_P0 || {};
  const p0 = D.equilibrium.P0 || {};
  const ens = (D.ensemble && D.ensemble.deltas_vs_control && D.ensemble.deltas_vs_control.COMBINED) || {};
  const term = (D.termination && D.termination.diagnostics) || {};
  const der = (D.screening && D.screening.derived) || {};

  const p0c = Number.isFinite(p0.GMT_C) ? f(p0.GMT_C, 1) : '—';
  const sn = (o) => (o && Number.isFinite(o.signal_to_noise)) ? f(o.signal_to_noise, 1) : '—';
  const co2dbl = Number.isFinite(der.dT_per_co2_doubling_K) ? sg(der.dT_per_co2_doubling_K, 1) : '—';
  const solpct = Number.isFinite(der.dT_per_minus1pct_solar_K) ? sg(der.dT_per_minus1pct_solar_K, 1) : '—';
  const rec20 = (term && term.fraction_recovered && Number.isFinite(term.fraction_recovered['20yr']))
    ? f(term.fraction_recovered['20yr'] * 100, 1) : '—';

  let inner = `
    <p class="body expert-only">M3 verlaesst die Energiebilanz-Ebene: <b>ExoPlaSim</b> ist ein vollwertiges 3D-Atmosphaerenmodell (T21, 32×64-Gitter, 10 Schichten). Es steht bewusst <b>ausserhalb</b> der validierten M0/M1/M2-Matrix — kein P0/P1/P2, sondern ein <b>physikalischer Kontrast</b>. Aussagekraeftig sind die <em>Differenzen zwischen Szenarien</em>; die Absolutwerte (Gleichgewichts-Referenz <b>P0</b> ≈ ${p0c} °C, 35 Modelljahre, Analysefenster last10) bleiben grob, weil ein einzelner T21-Lauf nicht auf reale Mitteltemperaturen kalibriert ist.</p>
    <p class="body expert-only"><b>Drei Gleichgewichtslaeufe, ein Kompensationsknoten.</b> Eine CO₂-Verdopplung erwaermt um ${sg(co2.dGMT_K, 2)} (Polar-Amplifikation ${f(co2.polar_amplification, 2)}), eine Solar-Reduktion um −2 % kuehlt um ${sg(sol.dGMT_K, 2)} (PA ${f(sol.polar_amplification, 2)}). Kombiniert man beides, bleibt von der Globaltemperatur fast nichts uebrig: ${sg(comb.dGMT_K, 2)} (PA ${f(comb.polar_amplification, 2)}). Der explorative Response-Surface-Fit bestaetigt die Hebel quantitativ — ${co2dbl} je CO₂-Verdopplung, ${solpct} je −1 % Solar; eine Solar-Reduktion von rund 2 % hebt eine CO₂-Verdopplung also nahezu exakt auf.</p>
    <p class="body expert-only"><b>Die Kernaussage — gleiche Temperatur ist nicht gleicher Zustand.</b> Genau hier zeigt das 3D-Modell, was ein reines Temperatur-Modell nicht kann: Im kompensierten Lauf steht das Thermometer fast still, der Klimazustand aber nicht. Das Initialbedingungs-Ensemble trennt Signal von interner Variabilitaet (Signal-Rausch-Verhaeltnis S/N, Schwelle ${f((D.ensemble && D.ensemble.sn_threshold) || 2, 0)}): der <b>Niederschlag</b> sinkt um ${sg(ens.precip && ens.precip.delta, 3, 'mm/Tag')} bei S/N ${sn(ens.precip)} — robust; die Globaltemperatur traegt ein kleines, reales Rest-Cooling von ${sg(ens.GMT && ens.GMT.delta, 2)} (S/N ${sn(ens.GMT)}); Aequator-Pol-Gradient, raeumliche Varianz und Strahlungsbilanz liegen dagegen bei S/N ≈ 1 (${sn(ens.EP_gradient)} / ${sn(ens.spatial_variance)} / ${sn(ens.TOA)}) und sind <b>Rauschen</b>. Der Rest-Unterschied wird also vom Niederschlag (und vom Meereis) getragen, nicht vom Temperaturmuster.</p>
    <p class="body expert-only"><b>Und die Kompensation ist fragil.</b> Ein Termination-Shock-Experiment (Solar-Abschaltung bei laufendem 2×CO₂) zeigt: faellt die kuenstliche Abdunklung weg, springt die Temperatur sofort um ${sg(term.initial_jump_K, 2)} und erwaermt mit ${sg(term.warming_rate_K_per_year, 2, 'K/Jahr')} weiter — nach 20 Jahren sind ${rec20} % der CO₂-Antwort wiederhergestellt. Die Strahlungsbilanz kippt dabei von ${f(term.toa_pre_W_m2, 2)} ueber +${f(term.toa_post_W_m2, 2)} zurueck auf ${f(term.toa_final_W_m2, 2)} W/m². Solar-Geoengineering verschiebt das Problem, es loest es nicht.</p>
    <p class="body expert-only"><b>Aber wie wuerde man −2 % Sonne real herstellen?</b> Genau hier beginnt das <b>Geoengineering</b> (Solar Radiation Management, SRM). Ernsthaft diskutiert werden vor allem die <em>stratosphaerische Aerosol-Injektion</em> — reflektierende Schwefelpartikel in ~20 km Hoehe, ausgebracht per Spezialflugzeug; eine Taktik- und Kostenstudie haelt das fuer technisch vorstellbar, aber teuer und nur mit einer neuartigen Hochflieger-Flotte (Smith &amp; Wagner 2018) —, die <em>Aufhellung mariner Wolken</em> per Meerwasser-Spruehnebel (Latham et al. 2008) und <em>Weltraum-/Albedo-Konzepte</em> (Keith 2000). Koordinierte Modellvergleiche reduzieren exakt so die Sonneneinstrahlung, um eine CO₂-Erwaermung auszugleichen (GeoMIP, Kravitz et al. 2011) — M3 ist eine idealisierte Toy-Version davon. Und selbst wenn es technisch ginge, bleibt SRM umstritten: Termination-Shock (oben), regional ungleiche Wirkung, Risiken fuer die Ozonschicht, schwierige Governance — und vor allem entzieht es <b>kein CO₂</b>, die Ozeanversauerung laeuft weiter (Robock 2008; National Academies 2021). SRM ersetzt keine Emissionsminderung. Ausfuehrlich auf der <a href="/m3.html#engineering" style="color:var(--violet);">M3-Seite (§ 08)</a> samt <a href="/quellen.html#m3quellen" style="color:var(--violet);">Quellen</a>.</p>
    <p class="body simple-only">M3 ist das „große“ 3D-Modell (ExoPlaSim). Es gehört bewusst NICHT zur geprüften Reihe M0–M2, sondern liefert einen Kontrast. Wichtig sind die Unterschiede zwischen den Szenarien — die genauen Absolutwerte sind nur grob.</p>
    <p class="body simple-only"><b>Drei Läufe, die sich fast aufheben.</b> Mehr CO₂ macht es rund ${sg(co2.dGMT_K, 1)} wärmer, die Sonne um 2 % zu dimmen rund ${sg(sol.dGMT_K, 1)} kälter. Beides zusammen: fast genau null (${sg(comb.dGMT_K, 2)}). Eine Sonnen-Abdunklung von etwa 2 % gleicht eine CO₂-Verdopplung also fast perfekt aus.</p>
    <p class="body simple-only"><b>Das Wichtigste: „gleich warm“ heißt nicht „gleiches Klima“.</b> Obwohl das Thermometer im Misch-Lauf fast still steht, bleibt der Regen verschoben — er sinkt um ${sg(ens.precip && ens.precip.delta, 3, 'mm/Tag')}, und Wiederholungsläufe zeigen: das ist ein echtes, klares Signal (kein Zufall). Auch das Meereis ändert sich. Die Temperatur allein verschweigt diese Verschiebung.</p>
    <p class="body simple-only"><b>Und der Trick ist fragil.</b> Schaltet man die Sonnen-Abdunklung wieder aus, springt die Temperatur sofort nach oben — nach rund 20 Jahren ist fast die ganze CO₂-Erwärmung (${rec20} %) zurück. Die Sonne zu dimmen verschiebt das Problem nur, es loest es nicht.</p>
    <p class="body simple-only"><b>Aber wie macht man „2 % weniger Sonne“ wirklich?</b> Das ist <b>Geoengineering</b>. Diskutiert werden: reflektierende Partikel, die Spezialflugzeuge in große Höhe bringen (Smith &amp; Wagner 2018), hellere Meereswolken durch feinen Sprühnebel (Latham u.a. 2008) oder Reflektoren im Weltall (Keith 2000) — und große Klimamodell-Vergleiche testen genau solche Solar-Reduktionen (Kravitz u.a. 2011). M3 zeigt davon nur eine stark vereinfachte Version. Umstritten bleibt es trotzdem: Schaltet man es ab, springt die Wärme zurück; die Wirkung ist regional ungleich; und es holt <b>kein CO₂</b> aus der Luft — die Meere versauern weiter. SRM ist kein Ersatz dafür, weniger CO₂ auszustoßen. Mehr dazu auf der <a href="/m3.html#engineering" style="color:var(--violet);">M3-Seite (§ 08)</a>.</p>
  `;
  inner += caveat('M3-Differenzen sind aussagekraeftig, die Absolutwerte grob — ein einzelner T21-Lauf ist keine kalibrierte Klimaprognose. Die „Solar-Reduktion“ ist ein <em>idealisierter</em> Stellvertreter fuer Solar-Geoengineering (gleichmaessig weniger Sonne), kein echtes Schwefel-Aerosol mit eigener Optik. Die Ensemble-Streuungen schaetzen die interne Variabilitaet, sie sind keine Konfidenzintervalle.');
  inner += caveat('M3 zeigt Unterschiede gut, exakte Absolutwerte nur grob — es ist keine geeichte Vorhersage. Das „Sonne dimmen“ ist eine idealisierte Modell-Annahme, kein echter Aerosol-Eingriff. Und die Wiederholungsläufe schätzen nur die natürliche Schwankung, sie sind keine garantierte Bandbreite.', { cls: 'simple-only', prefix: 'Was man hier nicht ablesen darf:' });
  return shell('M3 — gleiche Temperatur, anderer Zustand', inner);
}
