// methodik-content.js — vom Manager verfasste, laienverstaendliche Methodik-Erklaerungen.
// Ziel: Aufklaerung. Erklaert "warum" und "wie", nicht nur "was". Kein Gendern.
// Reine Lehrtexte (keine Ergebniszahlen) — sicher als statischer Inhalt.

// Vertiefung fuer §01 Energiebilanz: die Idee + Badewannen-Analogie.
export function tiefEnergiebilanz() {
  return `
  <div class="panel" style="margin-top:28px;">
    <div class="eyebrow"><span class="n">Vertiefung</span> &nbsp;·&nbsp; Die Idee dahinter <span class="ln"></span></div>
    <p class="body expert-only">Stell dir die Erde als <b>Badewanne</b> vor. Der Zufluss ist die Sonnenenergie, die hereinkommt; der Abfluss ist die Waerme, die die Erde wieder ins All abstrahlt. Der <b>Wasserstand</b> entspricht der Temperatur. Im Gleichgewicht ist Zufluss gleich Abfluss — der Pegel steht still. Mehr CO₂ wirkt wie ein <b>teilweise verstopfter Abfluss</b>: weniger Waerme entkommt, der Pegel steigt, bis der hoehere Wasserstand den Abfluss wieder so weit erhoeht, dass Ein- und Auslauf erneut im Gleichgewicht sind. Genau das beschreibt die Gleichung C·dΔT/dt = F − λ·ΔT.</p>
    <p class="body simple-only">Stell dir die Erde als Badewanne vor: Die Sonne füllt Energie ein, die Wärmeabstrahlung lässt sie ab. Der Wasserstand ist die Temperatur. Mehr CO₂ verstopft den Abfluss ein wenig — der Pegel steigt so lange, bis Zufluss und Abfluss wieder zusammenpassen.</p>
    <p class="body">In diesem Bild bekommen die Parameter eine anschauliche Bedeutung:</p>
    <div class="anno">
      <div class="term">λ</div>
      <div class="txt"><b>Wie stark der Abfluss auf den Pegel reagiert.</b> λ buendelt alle Rueckkopplungen (Wasserdampf, Wolken, Eis, Temperaturprofil) in einer Zahl. Ein <em>kleines</em> λ heisst: der Abfluss reagiert traege auf steigenden Pegel — die Temperatur muss weit steigen, bis wieder Gleichgewicht herrscht. Ein empfindliches Klima hat also ein kleines λ.</div>
      <div class="term">C</div>
      <div class="txt"><b>Wie gross die Wanne ist.</b> C ist die Waermespeicherung (vor allem der Ozean-Deckschicht). Eine grosse Wanne fuellt sich langsamer — C bestimmt die <em>Geschwindigkeit</em> der Anpassung, nicht den Endpegel.</div>
      <div class="term">ECS</div>
      <div class="txt"><b>Der neue Pegel nach einer CO₂-Verdopplung.</b> Die Gleichgewichts-Sensitivitaet ECS = ΔF₂ₓ ⁄ λ folgt zwangslaeufig aus λ — sie ist kein eigener Regler, sondern eine Folge.</div>
      <div class="term">τ</div>
      <div class="txt"><b>Wie lange das Auffuellen dauert.</b> τ = C ⁄ λ ist die Zeitkonstante: nach der Zeit τ sind rund 63 % des neuen Pegels erreicht.</div>
    </div>
    <p class="body expert-only" style="margin-top:16px;">Weil ECS und τ direkt aus λ und C folgen, werden sie in der Pipeline <b>nie unabhaengig eingestellt</b>. Das ist eine bewusste wissenschaftliche Disziplin: man wuerde sich sonst widersprechende Annahmen erlauben.</p>
    <p class="body simple-only" style="margin-top:16px;">Weil sich die beiden Kennzahlen zwangsläufig aus den zwei Grundgrößen ergeben, werden sie nie getrennt eingestellt — sonst würde man sich widersprechende Annahmen erlauben.</p>
  </div>`;
}

// Vertiefung fuer §02 Modelltreppe: warum drei Modelle.
export function tiefModelltreppe() {
  return `
  <div class="panel" style="margin-top:28px;">
    <div class="eyebrow"><span class="n">Vertiefung</span> &nbsp;·&nbsp; Warum drei Modelle statt einem? <span class="ln"></span></div>
    <p class="body">Jedes Modell beantwortet eine <b>andere Frage</b>, und keines ist „besser“ — drei Energiebilanzmodelle und, als optionaler 3D-Kontrast, M3:</p>
    <div class="anno">
      <div class="term">M0</div>
      <div class="txt"><b>Wie empfindlich ist das Klima global?</b> Eine einzige Mitteltemperatur, analytisch loesbar in Sekunden. Ideal, um schnell zu verstehen, welcher Parameter ueberhaupt zaehlt.</div>
      <div class="term">M1</div>
      <div class="txt"><b>Wie verteilt sich die Erwaermung vom Aequator zum Pol — und was macht das Eis?</b> M1 fuegt die geographische Breite und den Waermetransport hinzu, dadurch werden Aequator-Pol-Gradient, Polar-Amplifikation und die Eis-Albedo-Rueckkopplung sichtbar.</div>
      <div class="term">M2</div>
      <div class="txt"><b>Wie sieht das Muster auf einer echten Karte aus?</b> Das 2D-TransEBM liefert ein geographisches Feld und damit die raeumliche Varianz — regionale Unterschiede, die ein Punkt- oder Profilmodell nicht zeigen kann.</div>
      <div class="term">M3</div>
      <div class="txt"><b>Bleibt bei gleicher Globaltemperatur auch der Klimazustand gleich?</b> Das dreidimensionale ExoPlaSim (optionaler Kontrast <em>ausserhalb</em> der validierten M0/M1/M2-Matrix) zeigt: Eine CO₂-Verdopplung und eine Solar-Reduktion heben sich in der Mitteltemperatur fast auf — Niederschlag und Meereis aber bleiben verschoben.</div>
    </div>
    <p class="body expert-only" style="margin-top:16px;">Der eigentliche Gewinn liegt im <b>Vergleich</b>: Was in allen drei Modellen gleich erscheint, ist robust. Wo sie sich unterscheiden, wird die Modellabhaengigkeit sichtbar — etwa bei der Polar-Amplifikation, deren Vorzeichen zwischen M1 und M2 wechselt. Eine einzelne Modellzahl koennte diesen Unterschied nie aufdecken.</p>
    <p class="body simple-only" style="margin-top:16px;">Der eigentliche Gewinn liegt im Vergleich: Was in allen drei Modellen gleich aussieht, ist verlässlich. Wo sie sich unterscheiden — etwa beim Vorzeichen der Pol-Verstärkung — wird sichtbar, wie sehr es vom Modell abhängt. Eine einzelne Zahl könnte das nie zeigen.</p>
    <p class="body expert-only">Und warum bewusst <em>einfache</em> Modelle? Weil hier jede Annahme sichtbar und pruefbar ist. Ein grosses Erdsystemmodell ist genauer, aber eine Blackbox; diese Pipeline ist ein Lehr- und Verstaendniswerkzeug — Transparenz vor Praezision.</p>
    <p class="body simple-only">Und warum bewusst einfache Modelle? Weil hier jede Annahme sichtbar und prüfbar ist. Ein großes Erdsystemmodell ist genauer, aber eine Blackbox. Diese Seite ist ein Werkzeug zum Verstehen — Durchschaubarkeit vor Präzision.</p>
  </div>`;
}

// Vertiefung fuer §03 Parameterraeume.
export function tiefParameterraeume() {
  return `
  <div class="panel" style="margin-top:28px;">
    <div class="eyebrow"><span class="n">Vertiefung</span> &nbsp;·&nbsp; Drei Lesarten derselben Physik <span class="ln"></span></div>
    <p class="body expert-only">P0, P1 und P2 sind nicht "mehr oder weniger genau", sondern drei <b>Absichten</b>, mit denen man dieselben Gleichungen befragt:</p>
    <p class="body simple-only">Referenz, Plausible Spanne und Stresstest sind nicht „mehr oder weniger genau", sondern drei Absichten, mit denen man dieselben Gleichungen befragt:</p>
    <div class="anno">
      <div class="term">P0</div>
      <div class="txt"><b>Referenz.</b> Ein einziger, gut begruendeter Parametersatz — der Anker, an dem die Pflichttests pruefen, ob das Modell stabil und plausibel rechnet.</div>
      <div class="term">P1</div>
      <div class="txt"><b>Plausible Unsicherheit.</b> Die ehrliche Antwort auf "wir kennen die Werte nicht exakt": plausible Spannweiten aus der Literatur (IPCC AR6, Originalarbeiten). Das Ergebnis ist bewusst eine Verteilung, keine einzelne Zahl.</div>
      <div class="term">P2</div>
      <div class="txt"><b>Stresstest.</b> Werte am Rand und jenseits des physikalisch Plausiblen. Sie pruefen, wie das Modell unter Belastung reagiert — wie ein Crash-Test, bei dem ein Auto absichtlich gegen die Wand faehrt.</div>
    </div>
    <div class="warn-strip" style="margin-top:18px;">
      <div class="icon">⚠</div>
      <p class="t expert-only"><b>P2 ist nie eine Prognose.</b><small>Niemand schliesst aus einem Crash-Test, dass auf der Autobahn eine Wand steht. Genauso ist eine P2-Kurve keine Aussage ueber eine erwartete Klimazukunft — sondern ein Verhaltenstest des Modells. Deshalb werden P1 und P2 strikt getrennt: sonst wuerde ein Stresswert wie eine reale Unsicherheit aussehen.</small></p>
      <p class="t simple-only"><b>P2 ist nie eine Prognose.</b><small>Niemand schließt aus einem Crash-Test, dass auf der Autobahn eine Wand steht. Genauso ist eine P2-Kurve keine Aussage über die Klimazukunft — sondern ein Belastungstest. Deshalb werden Plausible Spanne und Stresstest streng getrennt: sonst sähe ein Stresswert wie echte Unsicherheit aus.</small></p>
    </div>
  </div>`;
}

// Neue, eigenstaendige Sektion: "Methodik — wie aus Physik Zahlen werden".
// Liefert den INNEREN Inhalt der <div class="wrap">; die Sektion baut page-grundlagen.js.
export function methodikSectionHTML() {
  return `
    <div class="eyebrow"><span class="n">§ 04</span> Methodik <span class="ln"></span></div>
    <h2 class="head">Wie aus Physik <em>Zahlen mit Aussagekraft</em> werden</h2>
    <p class="body expert-only">Ein Modell zu haben ist nur der Anfang. Die eigentliche Arbeit ist, ehrlich mit dem umzugehen, was man <em>nicht</em> genau weiss — und herauszufinden, worauf das Ergebnis ueberhaupt ankommt. Dafuer nutzt die Pipeline drei methodische Bausteine.</p>
    <p class="body simple-only">Ein Modell zu haben ist erst der Anfang. Die eigentliche Arbeit ist, ehrlich mit dem umzugehen, was man NICHT genau weiß — und herauszufinden, worauf das Ergebnis ankommt. Dafür gibt es drei Werkzeuge.</p>

    <div class="diag-row">
      <div class="diag-card" style="grid-column:1/-1;">
        <div class="k">Monte-Carlo — warum tausende Laeufe statt einer Zahl</div>
        <p class="body expert-only" style="margin-top:6px;font-size:15px;">Die Eingangsgroessen (etwa die Rueckkopplungsstaerke λ) kennt man nicht exakt, sondern nur als plausiblen Bereich. Statt einen einzigen Wert zu raten, zieht die Pipeline <b>tausende Kombinationen</b> aus diesen Bereichen — anschaulich, als wuerde man fuer jeden Parameter wuerfeln — und rechnet das Modell fuer jede Ziehung durch. Heraus kommt keine einzelne Zahl, sondern eine ganze <b>Verteilung</b> von Ergebnissen. Sie zeigt direkt, wie sich die Unsicherheit der Eingaben auf das Ergebnis fortpflanzt. Das <em>Latin-Hypercube-Sampling</em> sorgt dabei dafuer, dass die Ziehungen den Raum gleichmaessig abdecken, statt sich zufaellig zu klumpen.</p>
        <p class="body simple-only" style="margin-top:6px;font-size:15px;">Die Eingangswerte kennt man nicht exakt, sondern nur als Bereich. Statt zu raten, würfelt das Modell tausende Kombinationen aus diesen Bereichen durch und rechnet jede einzeln. Heraus kommt keine einzelne Zahl, sondern eine ganze Verteilung — sie zeigt direkt, wie sich die Unsicherheit der Eingaben aufs Ergebnis überträgt.</p>
      </div>
      <div class="diag-card" style="grid-column:1/-1;">
        <div class="k">Verteilung & Quantile — was ein Band bedeutet</div>
        <p class="body expert-only" style="margin-top:6px;font-size:15px;">Aus den tausenden Laeufen liest man <b>Quantile</b>. Der Median (q50) ist der mittlere Wert; das Band von q05 bis q95 enthaelt 90 % aller Laeufe. Ein <b>schmales</b> Band heisst: das Ergebnis ist robust, es haengt kaum von den unsicheren Parametern ab. Ein <b>breites</b> Band heisst: das Ergebnis steht und faellt mit den Annahmen. Wichtig — dieses Band ist <em>kein</em> Messfehler und <em>keine</em> Wahrscheinlichkeit fuer die reale Zukunft, sondern die Empfindlichkeit des Modells gegenueber plausibler Parameter-Variation. Und es hat drei blinde Flecken: die Prior-Verteilungen (Dreieck ueber die AR6-Baender) sind selbst eine Annahme; die Parameter werden <b>unabhaengig</b> gezogen, reale Korrelationen (etwa λ↔Wolken) fehlen; und Strukturunsicherheit steckt nur in den wenigen P2-Varianten. Das Band quantifiziert die <em>parametrische</em> Unsicherheit, nicht die gesamte.</p>
        <p class="body simple-only" style="margin-top:6px;font-size:15px;">Aus den tausenden Läufen liest man ab: den mittleren Wert und das Band, in das 90 % der Läufe fallen. Schmales Band = das Ergebnis ist verlässlich. Breites Band = es steht und fällt mit den Annahmen. Wichtig: Dieses Band ist kein Messfehler und keine Wahrscheinlichkeit für die echte Zukunft. Und es erfasst nicht alles — die angenommenen Bereiche sind selbst eine Wahl, die Stellschrauben werden unabhängig voneinander gewürfelt (echte Zusammenhänge fehlen), und andere Modell-Bauweisen sind nur stichprobenartig getestet.</p>
      </div>
      <div class="diag-card" style="grid-column:1/-1;">
        <div class="k">Sensitivitaetsanalyse — welche Schraube dreht am Ergebnis?</div>
        <p class="body expert-only" style="margin-top:6px;font-size:15px;">Zwei sich ergaenzende Verfahren beantworten das. Der <b>Tornado</b> nimmt einen Parameter, setzt ihn einmal auf seinen niedrigen, einmal auf seinen hohen Wert (alle anderen festgehalten) und misst den Ausschlag — der laengste Balken ist der einflussreichste Parameter. Einfach und anschaulich, blendet aber Wechselwirkungen aus. Das <b>Ridge-Surrogat</b> lernt aus allen Laeufen eine einfache lineare Ersatzformel; ihre standardisierten Koeffizienten ordnen <em>alle</em> Parameter gleichzeitig nach Einfluss und Richtung. Maechtiger, aber nur eine lineare Naeherung — sie kann nichtlineare Effekte uebersehen (genau deshalb ist ein Manifest wie M0_P2_nonlinear lehrreich). Wozu das alles? Es zeigt, welche Annahmen man dringend genauer bestimmen sollte und welche kaum ins Gewicht fallen.</p>
        <p class="body simple-only" style="margin-top:6px;font-size:15px;">Zwei Verfahren zeigen, welche Stellschraube am stärksten zieht. Der Tornado dreht jede Schraube einzeln von klein auf groß und misst den Ausschlag — einfach, blendet aber Wechselwirkungen aus. Das Ersatzmodell ordnet alle Schrauben gleichzeitig, ist aber nur eine gerade Näherung. Beides zeigt, welche Annahmen man dringend genauer kennen müsste.</p>
      </div>
      <div class="diag-card" style="grid-column:1/-1;">
        <div class="k">Validierung — woher wir wissen, dass das Ersatzmodell traegt</div>
        <p class="body expert-only" style="margin-top:6px;font-size:15px;">Ein Surrogat ist nur nuetzlich, wenn es ueber die Trainingsdaten hinaus traegt. Fuer <b>M2_P1_broad</b> wird das geprueft: Ein eigenes LHS-100-Design wird in Training und 20 % <b>Holdout</b> geteilt; das Surrogat sagt die zurueckgehaltenen, ungesehenen Laeufe vorher (r²_test). Eine <b>5-fach-Kreuzvalidierung</b> wiederholt das ueber fuenf disjunkte Aufteilungen. Liegen Trainings- und Test-r² praktisch gleichauf (hier ≈ 0.9995), generalisiert das Modell und ueberfittet nicht. Wichtig: Das belegt die Guete der <em>linearen Naeherung</em>, nicht die Richtigkeit der zugrundeliegenden Klima-Physik.</p>
        <p class="body simple-only" style="margin-top:6px;font-size:15px;">Ein Ersatzmodell taugt nur, wenn es auch neue Fälle trifft. Für M2_P1_broad wird genau das getestet: Ein Teil der Läufe wird zurückgehalten, das Ersatzmodell muss sie vorhersagen — und das mehrfach (Kreuzvalidierung). Trifft es die ungesehenen Daten so gut wie die gelernten, kann man ihm trauen. Das sagt aber nichts darüber, ob die Klima-Physik dahinter stimmt — nur, dass die Näherung sauber ist.</p>
      </div>
    </div>
    <p class="body expert-only" style="margin-top:18px;">Diese drei Bausteine — Ziehen, Verteilen, Zerlegen — verwandeln eine physikalische Gleichung in eine ehrliche Aussage: nicht "die Temperatur steigt um X", sondern "unter diesen Annahmen liegt das Ergebnis mit hoher Wahrscheinlichkeit in diesem Bereich, und es haengt vor allem an jener Schraube".</p>
    <p class="body simple-only" style="margin-top:18px;">Diese drei Werkzeuge — Würfeln, Verteilen, Zerlegen — machen aus einer Gleichung eine ehrliche Aussage: nicht „die Temperatur steigt um X", sondern „unter diesen Annahmen liegt das Ergebnis wahrscheinlich in diesem Bereich, und es hängt vor allem an jener Schraube".</p>
  `;
}
