// frontend/src/lesehilfe-content.js – Lesehilfe-Bausteine für Plots
// Keine externen Abhängigkeiten.

/**
 * @param {string} s
 * @returns {string}
 */
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (m) {
    return (
      {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[m] || m
    );
  });
}

/**
 * @param {number|string} v
 * @returns {string}
 */
function fmt(v) {
  if (typeof v === "number") {
    if (!Number.isFinite(v)) return String(v);
    if (Math.abs(v) >= 1e6) return v.toExponential(2);
    return v.toPrecision(4);
  }
  return String(v);
}

function maybe(cond, fn) {
  return cond ? fn() : "";
}

// ---------------------------------------------------------------------------
// Einzel-Builder
// ---------------------------------------------------------------------------

function buildForest(ctx) {
  let frag = `<p class="expert-only">Jeder horizontale Balken zeigt den Bereich, in den 90 % aller Modellergebnisse fallen (zwischen dem 5. und dem 95. Perzentil). Der farbige Punkt markiert den Median – den mittleren Wert. Ein schmaler Balken deutet auf ein robustes Ergebnis hin, das kaum von den Parametern abhängt; ein breiter Balken offenbart grosse Unsicherheit. Die gestrichelte Linie darüber ist der Referenzwert aus dem P0‑Raum (ein einziger, fest gewählter Parametersatz).</p>`;
  frag += `<p class="simple-only">Jeder Balken zeigt, in welchem Bereich die Ergebnisse liegen. Der Punkt ist der typische, mittlere Wert. Ein schmaler Balken heißt: ziemlich sicher; ein breiter Balken: große Unsicherheit. Die gestrichelte Linie ist ein fester Vergleichswert (die Referenz).</p>`;

  if (ctx.manifestId) {
    frag += `<p class="reading-meta">Manifest: ${esc(ctx.manifestId)}</p>`;
  }
  if (ctx.target || ctx.unit) {
    const parts = [];
    if (ctx.target) parts.push("Zielgrösse: " + esc(ctx.target));
    if (ctx.unit) parts.push("Einheit: " + esc(ctx.unit));
    frag += `<p class="reading-meta">${parts.join(", ")}</p>`;
  }
  if (ctx.q05 !== undefined || ctx.q50 !== undefined || ctx.q95 !== undefined) {
    frag += `<p class="reading-values">5. Perzentil: ${ctx.q05 !== undefined ? fmt(ctx.q05) : "–"} · Median: ${ctx.q50 !== undefined ? fmt(ctx.q50) : "–"} · 95. Perzentil: ${ctx.q95 !== undefined ? fmt(ctx.q95) : "–"}</p>`;
  }

  if (ctx.degenerate) {
    frag += `<p class="reading-degenerate expert-only">⚠ Dieses Manifest ist degeneriert: alle Läufe liefern nahezu denselben Wert – dargestellt als dünne Linie ohne echte Verteilung.</p>`;
    frag += `<p class="reading-degenerate simple-only">⚠ Sonderfall: Hier kommt bei allen Durchläufen fast derselbe Wert heraus — es gibt keine echte Streuung zu sehen.</p>`;
  }

  frag += `<p class="reading-caution expert-only"><b>Achtung:</b> Der Balken ist kein Fehlerbalken im statistischen Sinn, sondern die Streubreite der Modellergebnisse unter variierenden Parametern. Er sagt nichts über die Messgenauigkeit oder eine Vorhersagewahrscheinlichkeit.</p>`;
  frag += `<p class="reading-caution simple-only">Achtung: Der Balken zeigt, wie sehr die Ergebnisse je nach Annahme schwanken — nicht, wie genau gemessen wurde, und keine Wahrscheinlichkeit für die Zukunft.</p>`;
  return frag;
}

function buildSwarm(ctx) {
  let frag = `<p class="expert-only">Jede dünne Linie entspricht einem echten Modelllauf über die Zeit. Das farbige Band umschliesst den Bereich zwischen dem 5. und 95. Perzentil aller Läufe; die kräftige Mittellinie ist der Median. So wird sichtbar, wie die Streuung der Modellantworten mit der Zeit wächst.</p>`;
  frag += `<p class="simple-only">Jede dünne Linie ist ein Durchlauf über die Zeit. Das farbige Band zeigt, wo die meisten liegen; die kräftige Linie ist die Mitte. Je weiter nach rechts, desto mehr läuft die Schar auseinander — die Unsicherheit wächst mit der Zeit.</p>`;

  if (ctx.manifestId) {
    frag += `<p class="reading-meta">Manifest: ${esc(ctx.manifestId)}</p>`;
  }
  if (ctx.target) {
    frag += `<p class="reading-meta">Zielgrösse: ${esc(ctx.target)}</p>`;
  }
  if (ctx.degenerate) {
    frag += `<p class="reading-degenerate expert-only">⚠ Dieses Manifest ist degeneriert: alle Trajektorien liegen nahezu deckungsgleich. Es gibt keine sichtbare Verteilung.</p>`;
    frag += `<p class="reading-degenerate simple-only">⚠ Sonderfall: Alle Linien liegen fast aufeinander — es gibt keine sichtbare Streuung.</p>`;
  }

  frag += `<p class="reading-caution expert-only"><b>Achtung:</b> Die Streuung stammt ausschliesslich aus der Variation der Modellparameter. Die Abbildung ist keine zeitliche Prognose – sie zeigt lediglich, wie unterschiedliche Parameterannahmen den zeitlichen Verlauf beeinflussen.</p>`;
  frag += `<p class="reading-caution simple-only">Achtung: Die Streuung kommt nur daher, dass die Annahmen variiert werden. Das ist keine Zeit-Vorhersage, sondern zeigt, wie verschiedene Annahmen den Verlauf verändern.</p>`;
  return frag;
}

function buildScatter(ctx) {
  let frag = `<p class="expert-only">Jeder Punkt steht für einen einzelnen Modelllauf. Auf der x‑Achse ist ein gewählter Eingabeparameter abgetragen, auf der y‑Achse das zugehörige Ergebnis. Die Punktwolke offenbart den statistischen Zusammenhang. Der Korrelationskoeffizient ρ (rechts oben) beschreibt die Stärke dieses Zusammenhangs: Werte nahe +1 oder –1 zeigen einen starken linearen Zusammenhang, Werte nahe 0 einen schwachen oder nicht‑linearen.</p>`;
  frag += `<p class="simple-only">Jeder Punkt ist ein Durchlauf. Waagerecht steht eine Stellschraube, senkrecht das Ergebnis. Bilden die Punkte eine schräge Linie, hängen beide stark zusammen; eine runde Wolke heißt: kaum. Die Zahl ρ oben rechts misst, wie stark dieser Zusammenhang ist.</p>`;

  if (ctx.manifestId) {
    frag += `<p class="reading-meta">Manifest: ${esc(ctx.manifestId)}</p>`;
  }
  if (ctx.driver || ctx.target) {
    const parts = [];
    if (ctx.driver) parts.push("Parameter (x): " + esc(ctx.driver));
    if (ctx.target) parts.push("Ergebnis (y): " + esc(ctx.target));
    frag += `<p class="reading-meta">${parts.join(" · ")}</p>`;
  }
  if (ctx.corr !== undefined) {
    frag += `<p class="reading-meta">Korrelationskoeffizient ρ = ${fmt(ctx.corr)}</p>`;
  }

  frag += `<p class="reading-caution expert-only"><b>Achtung:</b> Eine starke Korrelation bedeutet nicht, dass dieser Parameter die alleinige Ursache für die Ergebnisänderung ist (Korrelation ≠ Kausalität). Andere, nicht dargestellte Einflüsse können mitwirken.</p>`;
  frag += `<p class="reading-caution simple-only">Achtung: Ein starker Zusammenhang ist nicht automatisch die Ursache. Auch andere, hier nicht gezeigte Einflüsse können mitspielen — Zusammenhang ist nicht dasselbe wie Ursache.</p>`;
  return frag;
}

function buildTornado(ctx) {
  let frag = `<p class="expert-only">Horizontaler Balken pro Parameter, angeordnet nach der Stärke des Einflusses auf das Modellergebnis (grösster Einfluss ganz oben). Jeder Balken zeigt, um wie viel sich das Ergebnis ändert, wenn dieser eine Parameter von seinem niedrigen auf seinen hohen Wert wechselt, während alle anderen Parameter auf ihrem Median gehalten werden. Farbe: cyan = negative Änderung, ember = positive Änderung.</p>`;
  frag += `<p class="simple-only">Ein Balken je Stellschraube, sortiert nach Einfluss (oben am stärksten). Jeder zeigt, wie sehr sich das Ergebnis ändert, wenn man genau diese eine Schraube von klein auf groß dreht und alle anderen festhält. Blau = macht das Ergebnis kleiner, Orange = größer.</p>`;

  if (ctx.manifestId) {
    frag += `<p class="reading-meta">Manifest: ${esc(ctx.manifestId)}</p>`;
  }
  if (ctx.target) {
    frag += `<p class="reading-meta">Zielgrösse: ${esc(ctx.target)}</p>`;
  }
  if (ctx.driver) {
    frag += `<p class="reading-meta">Einflussreichster Parameter: ${esc(ctx.driver)}</p>`;
  }

  frag += `<p class="reading-caution expert-only"><b>Achtung:</b> Die Tornado‑Analyse misst den isolierten Effekt jedes Parameters. Wechselwirkungen zwischen Parametern sind nicht dargestellt – die Summe der Einzeleffekte kann vom tatsächlichen kombinierten Effekt abweichen.</p>`;
  frag += `<p class="reading-caution simple-only">Achtung: Hier wird jede Schraube einzeln getestet. Wirken mehrere zusammen, kann das Gesamtergebnis anders ausfallen als die Summe der Einzelteile.</p>`;
  return frag;
}

function buildRanking(ctx) {
  let frag = `<p class="expert-only">Die standardisierten Koeffizienten eines Ridge‑Regressionssurrogats (einer linearen Ersatzfunktion). Die Länge jedes Balkens gibt an, wie stark dieser Parameter die Vorhersage verändert, wenn er um eine Standardabweichung steigt. Das Vorzeichen zeigt die Richtung (+ erhöht die Vorhersage, – senkt sie). Verfügbar nur für Manifests, bei denen ein Surrogat trainiert wurde.</p>`;
  frag += `<p class="simple-only">Ein einfaches Ersatzmodell hat gelernt, welche Stellschrauben das Ergebnis am stärksten ziehen. Je länger der Balken, desto wichtiger; das Vorzeichen zeigt die Richtung (+ rauf, − runter).</p>`;

  if (ctx.manifestId) {
    frag += `<p class="reading-meta">Manifest: ${esc(ctx.manifestId)}</p>`;
  }
  if (ctx.target) {
    frag += `<p class="reading-meta">Zielgrösse: ${esc(ctx.target)}</p>`;
  }

  frag += `<p class="reading-caution expert-only"><b>Achtung:</b> Das Surrogat ist eine lineare Näherung und erfasst mögliche Nichtlinearitäten und Wechselwirkungen nur bedingt. Die angegebenen Koeffizienten gelten im Bereich der Trainingsdaten.</p>`;
  frag += `<p class="reading-caution simple-only">Achtung: Dieses Ersatzmodell ist eine grobe, gerade Näherung. Krumme Zusammenhänge und Wechselwirkungen erfasst es nur ungefähr, und es gilt nur im getesteten Bereich.</p>`;
  return frag;
}

function buildHistogram(ctx) {
  let frag = `<p class="expert-only">Die Verteilung der Modellergebnisse über viele Läufe mit unterschiedlichen Parameterkombinationen. Hohe Balken zeigen häufig auftretende Werte, flache Bereiche seltene. Die Breite der Verteilung gibt ein Gefühl dafür, wie stark die Ergebnisse auf Parameteränderungen reagieren.</p>`;
  frag += `<p class="simple-only">Zeigt, welche Ergebnisse wie oft herauskommen, wenn man viele Annahmen durchprobiert. Hohe Säulen = häufige Werte. Je breiter die Verteilung, desto stärker reagiert das Modell auf veränderte Annahmen.</p>`;

  if (ctx.manifestId) {
    frag += `<p class="reading-meta">Manifest: ${esc(ctx.manifestId)}</p>`;
  }
  if (ctx.target) {
    frag += `<p class="reading-meta">Zielgrösse: ${esc(ctx.target)}</p>`;
  }

  if (ctx.degenerate) {
    frag += `<p class="reading-degenerate expert-only">⚠ Dieses Manifest ist degeneriert: alle Läufe liefern nahezu denselben Wert. Die Verteilung entartet zu einer dünnen Spitze.</p>`;
    frag += `<p class="reading-degenerate simple-only">⚠ Sonderfall: Fast alle Durchläufe liefern denselben Wert — die Verteilung schrumpft zu einer einzelnen Spitze.</p>`;
  }

  frag += `<p class="reading-caution expert-only"><b>Achtung:</b> Die Form des Histogramms hängt vom gewählten Parameterraum ab. P1‑Räume enthalten plausible Spannweiten aus der Literatur; P2‑Räume umfassen bewusst extreme Werte und sind kein realitätsnahes Szenario.</p>`;
  frag += `<p class="reading-caution simple-only">Achtung: Die Form hängt vom gewählten Annahmen-Bereich ab. Der Stresstest-Bereich enthält absichtlich extreme Werte und ist kein realistisches Szenario.</p>`;
  return frag;
}

function buildField2d(ctx) {
  let frag = `<p class="expert-only">Eine farbkodierte Karte, die Temperatur(‑änderungen) über geographische Breite und Länge zeigt. Die Farbskala ist einheitlich, sodass Werte zwischen verschiedenen Karten direkt vergleichbar sind. Warme Töne zeigen stärkere Erwärmung, kühle Töne geringere oder negative Werte. Deutlich stärkere Erwärmung an den Polen ist ein klassisches Signal der Polar‑Amplifikation.</p>`;
  frag += `<p class="simple-only">Eine Farbkarte der Erwärmung über die ganze Erde. Gleiche Farbe bedeutet überall denselben Wert, also direkt vergleichbar. Warme Farben = stärkere Erwärmung, kühle = schwächere oder Minus-Werte. Dass die Pole besonders kräftig reagieren, nennt man Polar-Amplifikation.</p>`;

  if (ctx.manifestId) {
    frag += `<p class="reading-meta">Manifest: ${esc(ctx.manifestId)}</p>`;
  }
  if (ctx.target) {
    frag += `<p class="reading-meta">Zielgrösse: ${esc(ctx.target)}</p>`;
  }

  frag += `<p class="reading-caution expert-only"><b>Achtung:</b> Die Karte zeigt Modellergebnisse, keine Messwerte. In P2‑Räumen können sehr hohe Werte auftreten – sie sind als Stresstest zu verstehen und nicht als Prognose.</p>`;
  frag += `<p class="reading-caution simple-only">Achtung: Das sind Modell-Ergebnisse, keine Messungen. Im Stresstest-Bereich können sehr hohe Werte auftreten — als Belastungstest gedacht, nicht als Vorhersage.</p>`;
  return frag;
}

function buildValidation(ctx) {
  let frag = `<p class="expert-only">Diese Tabelle prüft, ob das lineare Ridge‑Surrogat über die Trainingsdaten hinaus trägt. <b>r²_train</b> misst die Anpassung an die gelernten Läufe, <b>r²_test</b> (Holdout) die Vorhersage auf 20 % zufällig zurückgehaltene Läufe, die das Modell nie gesehen hat. Die <b>5‑fach‑Kreuzvalidierung</b> wiederholt diesen Holdout über fünf disjunkte Aufteilungen und mittelt — robuster als ein einzelner Split. Liegen Trainings‑ und Test‑r² praktisch gleichauf (hier ≈ 0.9995 über alle vier Targets), generalisiert das Surrogat und überfittet nicht.</p>`;
  frag += `<p class="simple-only">Hier wird geprüft, ob das einfache Ersatzmodell nicht nur die gelernten Daten auswendig kann, sondern auch neue trifft. Der Trainings‑Wert zeigt die Anpassung an die bekannten Läufe, der Test‑Wert die Treffsicherheit auf zurückgehaltene, ungesehene Läufe. Die Kreuzvalidierung wiederholt diesen Test mehrfach und mittelt. Sind beide Werte fast gleich, kann man dem Ersatzmodell trauen.</p>`;

  if (ctx.manifestId) {
    frag += `<p class="reading-meta">Manifest: ${esc(ctx.manifestId)}</p>`;
  }

  frag += `<p class="reading-caution expert-only"><b>Achtung:</b> Ein hohes r²_test bestätigt nur, dass das Surrogat die Modell‑Läufe gut nachbildet — es bleibt eine lokale lineare Näherung der Sensitivitäten, keine Vorhersage des realen Klimas.</p>`;
  frag += `<p class="reading-caution simple-only">Achtung: Ein guter Testwert heißt nur, dass das Ersatzmodell die Modell‑Läufe gut nachbildet — nicht, dass es die echte Zukunft vorhersagt.</p>`;
  return frag;
}

function buildLabM0(ctx) {
  let frag = `<p class="expert-only">Die Kurve zeigt die transiente Reaktion ΔT(t) auf das eingestellte CO₂-Forcing. Sie steigt mit der Zeitkonstante τ = C/λ und nähert sich dem Gleichgewicht ΔT = F/λ; nach τ sind rund 63 %, nach 3·τ etwa 95 % erreicht. Der Endwert hängt nur von Forcing und Feedback ab, die Geschwindigkeit allein von der Wärmekapazität. Bei „Rampe" wird das Forcing linear über 70 Jahre aufgebaut statt sprunghaft.</p>`;
  frag += `<p class="simple-only">Die Kurve zeigt, wie sich die Temperatur nach einer CO₂-Änderung mit der Zeit einpendelt — erst schnell, dann immer langsamer bis zum Endwert. Wie hoch der Endwert liegt, bestimmt die Gegenregelung; wie schnell es geht, die Wärmespeicherung (vor allem der Ozean).</p>`;
  frag += `<p class="reading-caution expert-only"><b>Achtung:</b> Eine idealisierte 0D-Modellantwort auf einen Forcing-Sprung bzw. eine Rampe — keine zeitliche Prognose der realen Erwärmung.</p>`;
  frag += `<p class="reading-caution simple-only">Achtung: Das ist die idealisierte Reaktion des einfachsten Modells, keine echte Vorhersage der Zukunft.</p>`;
  return frag;
}

function buildLabM1(ctx) {
  let frag = `<p class="expert-only">Das Profil zeigt die Gleichgewichtstemperatur über die geografische Breite (Süd → Nord). Geringe Sonneneinstrahlung und hohe Eis-Albedo kühlen die Pole; die Diffusion D glättet das Profil (großes D → flacher). Die cyan gestrichelte Linie markiert die diagnostische Eislinie. Wandert sie äquatorwärts, wächst die Eiskappe — jenseits einer Schwelle kippt das Modell in den Schneeball-Zustand (Bifurkation), erkennbar am Absturz von T_glob.</p>`;
  frag += `<p class="simple-only">Das Profil zeigt die Temperatur vom Südpol über den Äquator bis zum Nordpol. Die Pole sind kalt (wenig Sonne, viel Eis), der Äquator warm; der Wärmetransport (D) gleicht das aus. Die gestrichelte Linie ist die Eisgrenze — wandert sie zum Äquator, friert die Erde zu („Schneeball").</p>`;
  frag += `<p class="reading-caution expert-only"><b>Achtung:</b> Stationäre Live-Ausgabe des 1D-Modells, keine Klimaprognose. Im Stresstest erreichte Schneeball-Zustände sind Mechanik-Tests, keine Szenarien.</p>`;
  frag += `<p class="reading-caution simple-only">Achtung: Live-Ausgabe des einfachen 1D-Modells, keine Vorhersage. Der „Schneeball" im Stresstest testet die Eis-Mechanik, er ist kein Zukunftsszenario.</p>`;
  return frag;
}

function buildLabM2(ctx) {
  let frag = `<p class="expert-only">Die Regler bewegen jeden Surrogat-Treiber in Standardabweichungen (σ) um seinen Mittelwert. Das Ridge-Surrogat ist linear, also gilt exakt ŷ = Mittel + Σ (Koeffizient · σ) · z; bei z = 0 kommt der Ensemble-Mittelwert heraus. Der Balken zeigt, wie stark jeder Treiber gerade zu T_glob beiträgt — B_damping (Strahlungsdämpfung) dominiert um Größenordnungen, die CO₂-Skalierung ist am Referenzpunkt nahezu wirkungslos. Out-of-sample validiert (r²_test ≈ 0.9995), gültig nur im trainierten Bereich (±2σ).</p>`;
  frag += `<p class="simple-only">Jeder Regler verschiebt einen Treiber in „Standard-Schritten" um seinen Mittelwert. Das Ersatzmodell rechnet daraus sofort die Kennzahlen aus; in der Mitte (0) kommt der Durchschnitt heraus. Die Balken zeigen, welcher Treiber am stärksten zieht — die Wärmeabstrahlung mit Abstand, die CO₂-Stellschraube hier kaum.</p>`;
  if (ctx.manifestId) frag += `<p class="reading-meta">Manifest: ${esc(ctx.manifestId)}</p>`;
  frag += `<p class="reading-caution expert-only"><b>Achtung:</b> Eine lineare Näherung der Modell-Skalare, keine räumliche Karte und keine Klimaprognose. Außerhalb des trainierten ±2σ-Bereichs ist sie nicht abgesichert.</p>`;
  frag += `<p class="reading-caution simple-only">Achtung: Nur eine schnelle Näherung der Kennzahlen — keine Karte und keine Vorhersage. Weit außerhalb des getesteten Bereichs gilt sie nicht.</p>`;
  return frag;
}

function buildLabM3(ctx) {
  let frag = `<p class="expert-only">Die Fläche ist die Response-Surface aus dem 12-Punkte-Screening: ΔT = a·ln(CO₂-Faktor) + b·(Solar−1) + c (r² ≈ 0,999, rein explorativ — kein P1, kein trainiertes Surrogat). Die cyan Linie ist der Ort, an dem sich CO₂-Erwärmung und Solar-Abkühlung exakt aufheben (ΔT = 0); der senkrechte Marker ist deine aktuelle CO₂-Wahl. Liegt deine Solar-Skalierung über der Linie, dominiert die Erwärmung, darunter die Abkühlung. Entscheidend: Am Kompensationspunkt ist die Temperatur fast zurückgesetzt, der Niederschlag aber bleibt verschoben.</p>`;
  frag += `<p class="simple-only">Die Linie zeigt, bei welcher Sonnenstärke sich mehr CO₂ und eine schwächere Sonne genau ausgleichen — dann bleibt die Durchschnittstemperatur fast unverändert. Der senkrechte Strich ist deine CO₂-Einstellung. Wichtig: Selbst wenn die Temperatur ausgeglichen ist, ändert sich der Niederschlag — das siehst du an den Zahlen rechts.</p>`;
  frag += `<p class="reading-caution expert-only"><b>Achtung:</b> Eine explorative Gleichgewichts-Fläche eines einzelnen 3D-Modells (ExoPlaSim T21), keine Klimaprognose und kein Geoengineering-Modell. Die Solar-Skalierung ist ein idealisierter, global-uniformer Strahlungs-Proxy, kein echtes Aerosol-SRM.</p>`;
  frag += `<p class="reading-caution simple-only">Achtung: Das ist eine schnelle Näherung aus einem einzelnen Modell, keine Vorhersage. Die „schwächere Sonne" steht stark vereinfacht für Geoengineering — sie ist kein echtes Aerosol-Modell.</p>`;
  return frag;
}

// ---------------------------------------------------------------------------
// generic fallback
// ---------------------------------------------------------------------------

function buildGeneric(chartType, ctx) {
  return `<p>Es wurde keine spezifische Lesehilfe für den Diagrammtyp "${esc(chartType)}" hinterlegt.</p>`;
}

// ---------------------------------------------------------------------------
// Dispatch-Tabelle
// ---------------------------------------------------------------------------

const BUILDERS = {
  forest: buildForest,
  swarm: buildSwarm,
  scatter: buildScatter,
  tornado: buildTornado,
  ranking: buildRanking,
  histogram: buildHistogram,
  field2d: buildField2d,
  validation: buildValidation,
  labM0: buildLabM0,
  labM1: buildLabM1,
  labM2: buildLabM2,
  labM3: buildLabM3,
};

const CHART_TYPES = Object.keys(BUILDERS).sort();

// ---------------------------------------------------------------------------
// öffentliche API
// ---------------------------------------------------------------------------

/**
 * Liefert ein HTML-Fragment als Lesehilfe für einen Diagrammtyp.
 *
 * @param {string} chartType – einer der in CHART_TYPES aufgeführten Typen
 * @param {object} [ctx] – optionale Kontextwerte, z.B. manifestId, target,
 *   unit, q05, q50, q95, driver, corr, degenerate. Keine Pflichtfelder.
 * @returns {string} HTML-Fragment (geeignet für innerHTML)
 */
export function getReadingHelp(chartType, ctx = {}) {
  const build = BUILDERS[chartType];
  if (build) {
    return `<div class="reading-help">${build(ctx)}</div>`;
  }
  return `<div class="reading-help">${buildGeneric(chartType, ctx)}</div>`;
}

export { CHART_TYPES };
