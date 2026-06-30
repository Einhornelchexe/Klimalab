// Single Source of Truth für Glossarbegriffe.
// Kein DOM-Zugriff, kein Gendern, keine erfundenen Zahlen.

export const GLOSSARY = [
  {
    id: "lambda",
    term: "λ (Feedback-Parameter)",
    aliases: ["λ", "Feedback-Parameter", "Rückkopplungsstärke", "lambda"],
    kurz: "Netto-Rückkopplungsstärke: Kleine Werte ergeben ein empfindliches Klima (hohe ECS), große Werte ein träges, stark dämpfendes Klima.",
    lang: "λ fasst alle physikalischen Rückkopplungen (Wasserdampf, Wolken, Eis-Albedo, Temperaturprofil) in einer einzelnen Zahl zusammen. Ein größeres λ bedeutet ein trägeres, stärker dämpfendes System, ein kleineres λ ein empfindlicheres Klima mit höherer Gleichgewichtssensitivität. In M0 bestimmt λ zusammen mit C die Zeitkonstante τ und die Gleichgewichtssensitivität ECS.",
    kurzSimple: "Wie stark die Erde einer Erwärmung gegenregelt. Schwache Gegenregelung = empfindliches Klima (große Erwärmung); starke = träges Klima.",
    langSimple: "λ fasst in einer Zahl zusammen, wie stark die Erde einer Erwärmung entgegenwirkt — über Effekte wie Wasserdampf, Wolken und schmelzendes Eis. Ist die Gegenregelung schwach, heizt sich das Klima bei mehr CO₂ kräftig auf; ist sie stark, bleibt die Erwärmung gering. Im einfachsten Modell ist λ die wichtigste Stellschraube.",
    formel: null,
    siehe_auch: ["ecs", "tau", "waermekapazitaet", "forcing"]
  },
  {
    id: "waermekapazitaet",
    term: "C (Wärmekapazität)",
    aliases: ["C", "Wärmekapazität", "effektive Wärmekapazität"],
    kurz: "Effektive Wärmespeicherung der Atmosphäre und der ozeanischen Deckschicht; bestimmt die Zeitkonstante τ = C / λ.",
    lang: "C gibt an, wie viel Energie das Klimasystem aufnehmen muss, um sich um 1 K zu erwärmen. Die Wärmekapazität wird im Wesentlichen von der ozeanischen Deckschicht bestimmt, die den größten Teil der Energie aufnimmt. Ein großes C verlängert die Reaktionszeit des Klimas auf einen Strahlungsantrieb, ein kleines C beschleunigt sie.",
    kurzSimple: "Wie viel Wärme die Erde zwischenspeichern kann — vor allem im Ozean. Bestimmt, wie schnell sich die Temperatur ändert, nicht wie weit.",
    langSimple: "C beschreibt, wie viel Energie nötig ist, um die Erde um ein Grad zu erwärmen — fast alles davon steckt im Ozean. Eine große Wärmespeicherung bremst die Reaktion: Das Klima braucht länger, um auf mehr CO₂ zu reagieren. Auf die End-Temperatur hat C aber kaum Einfluss.",
    formel: "τ = C / λ",
    siehe_auch: ["tau", "lambda", "ecs"]
  },
  {
    id: "delta-f-2x",
    term: "ΔF₂ₓCO₂",
    aliases: ["ΔF₂ₓCO₂", "CO₂-Forcing", "Forcing bei CO₂-Verdopplung"],
    kurz: "Strahlungsantrieb, der durch eine Verdopplung der vorindustriellen CO₂-Konzentration entsteht (ca. 3.7 W m⁻²).",
    lang: "ΔF₂ₓCO₂ ist eine Referenzgröße für die Klimasensitivität. Sie beziffert die direkte Störung des Strahlungshaushalts, bevor das Klimasystem mit Rückkopplungen reagiert. Der Wert von rund 3.7 W m⁻² ist durch Strahlungstransferrechnungen gut abgesichert. In M0 wird ΔF₂ₓ zusammen mit λ verwendet, um die Gleichgewichtssensitivität ECS zu berechnen.",
    kurzSimple: "Der direkte Heiz-Anstoß einer CO₂-Verdopplung, noch bevor das Klima reagiert — rund 3,7 Watt pro Quadratmeter.",
    langSimple: "Diese Größe beziffert, wie stark sich die Wärmebilanz der Erde sofort verschiebt, wenn sich das CO₂ verdoppelt — bevor sich Temperaturen und Rückkopplungen einstellen. Der Wert von etwa 3,7 Watt pro Quadratmeter ist durch Strahlungsrechnungen gut abgesichert und dient als Maßstab für die Klima-Empfindlichkeit.",
    formel: "ΔF₂ₓ ≈ 3.7 W m⁻²",
    siehe_auch: ["ecs", "forcing", "lambda"]
  },
  {
    id: "ecs",
    term: "ECS (Gleichgewichtssensitivität)",
    aliases: ["ECS", "Equilibrium Climate Sensitivity", "Gleichgewichtssensitivität"],
    kurz: "Gleichgewichts-Temperaturerhöhung, die sich nach einer dauerhaften CO₂-Verdopplung einstellt; in M0 ergibt sie sich als ΔF₂ₓ / λ.",
    lang: "ECS (Equilibrium Climate Sensitivity) ist die wichtigste Kennzahl für die Stärke des Treibhauseffekts. Sie gibt an, um wie viel Grad sich die Erde im globalen Mittel erwärmt, wenn die CO₂-Konzentration dauerhaft verdoppelt wird und sich alle Rückkopplungen vollständig eingestellt haben. In M0 ist ECS einfach der Quotient aus Forcing und Rückkopplungsstärke; in komplexeren Modellen kann sie nur aus vielen Läufen geschätzt werden.",
    kurzSimple: "Wie viel wärmer es am Ende wird, wenn sich das CO₂ dauerhaft verdoppelt und alles eingependelt ist.",
    langSimple: "Die Gleichgewichts-Sensitivität ist die wichtigste Kennzahl für die Stärke des Treibhauseffekts: Um wie viel Grad erwärmt sich die Erde im Schnitt, wenn das CO₂ dauerhaft verdoppelt ist und sich alle Rückkopplungen voll eingestellt haben. Im einfachsten Modell ist sie einfach der Heiz-Anstoß geteilt durch die Gegenregelung.",
    formel: "ECS = ΔF₂ₓ / λ",
    siehe_auch: ["lambda", "delta-f-2x", "tau"]
  },
  {
    id: "surrogat",
    term: "Surrogat (Ridge-Ersatzmodell)",
    aliases: ["Surrogat", "Ridge-Surrogat", "Ersatzmodell", "Surrogat-Modell"],
    kurz: "Ein lineares Ridge-Ersatzmodell, das aus vielen Modellläufen die Beziehung Parameter → Ergebnis lernt und blitzschnell auswertet — out-of-sample validiert, aber keine Prognose.",
    lang: "Ein Surrogat ersetzt den teuren Modelllauf durch eine einfache lineare Ridge-Regression, die aus vielen vorab gerechneten Läufen die Beziehung zwischen Eingabeparametern und Zielgrößen lernt. Für M2_P1_broad ist es out-of-sample validiert: ein Holdout- und 5-fach-Kreuzvalidierungs-Test auf einem eigenen LHS-100-Design ergibt r²_test ≈ 0.9995 über alle vier Targets. Es liefert lokale lineare Sensitivitäten und gilt nur im trainierten Parameterbereich — eine schnelle Näherung, keine Klimaprognose und keine räumliche Karte.",
    kurzSimple: "Ein einfaches Ersatzmodell, das die Ergebnisse des großen Modells nachahmt — an ungesehenen Daten getestet, blitzschnell, aber nur im gelernten Bereich gültig.",
    langSimple: "Ein Surrogat ist ein einfaches Ersatzmodell, das die Ergebnisse des großen, teuren Modells nachahmt. Es hat aus vielen vorab gerechneten Läufen gelernt, wie die Stellschrauben auf das Ergebnis wirken, und liefert die Antwort sofort. Es wurde an neuen, ungesehenen Daten getestet und besteht den Test — trotzdem gilt es nur im gelernten Bereich und ist keine Vorhersage der echten Zukunft.",
    formel: null,
    siehe_auch: ["sampling", "ecs"]
  },
  {
    id: "tau",
    term: "τ (Zeitkonstante)",
    aliases: ["τ", "Zeitkonstante", "tau"],
    kurz: "Charakteristische Zeitskala, mit der das Klima auf einen Forcing-Sprung reagiert; nach τ sind etwa 63 % des neuen Gleichgewichts erreicht.",
    lang: "τ gibt an, wie schnell sich das Klima an eine veränderte Energiebilanz anpasst. Nach einer Zeit τ ist die Temperaturänderung auf etwa 63 % ihres Endwerts angestiegen, nach 3·τ auf rund 95 %. Die Zeitkonstante hängt von der Wärmekapazität C und der Rückkopplungsstärke λ ab: τ = C / λ. Ein großes C (viel Ozean) oder ein kleines λ führen zu einem trägen, langsamen Klima.",
    kurzSimple: "Wie schnell das Klima reagiert. Nach dieser Zeit ist gut die Hälfte (rund 63 %) der Veränderung erreicht.",
    langSimple: "Die Zeitkonstante sagt, wie träge das Klima auf eine veränderte Wärmebilanz reagiert. Nach der Zeit τ sind etwa 63 % der späteren Erwärmung erreicht, nach dem Dreifachen rund 95 %. Viel Ozean (große Wärmespeicherung) oder eine schwache Gegenregelung machen das Klima träge und langsam.",
    formel: "τ = C / λ",
    siehe_auch: ["waermekapazitaet", "lambda", "ecs"]
  },
  {
    id: "sigma2",
    term: "σ² (räumliche Varianz)",
    aliases: ["σ²", "räumliche Varianz", "spatial variance"],
    kurz: "Maß für die Ungleichförmigkeit der Temperaturänderung über einem geografischen Gitter; nur in M2 verfügbar.",
    lang: "Die räumliche Varianz σ² erfasst, wie stark die Temperaturänderung von Ort zu Ort streut. Eine geringe Varianz bedeutet, dass sich alle Regionen ähnlich erwärmen; eine hohe Varianz deutet auf regional verstärkte oder abgeschwächte Erwärmung hin (z. B. Polar-Amplifikation). In M2 wird σ² aus dem 2D-Feld der Temperaturanomalie berechnet.",
    kurzSimple: "Wie ungleich sich die Erde erwärmt — von Ort zu Ort. Nur das Karten-Modell M2 kann das messen.",
    langSimple: "Die räumliche Vielfalt misst, wie stark die Erwärmung von Ort zu Ort schwankt. Ist sie klein, erwärmen sich alle Regionen ähnlich; ist sie groß, gibt es kräftige regionale Unterschiede — etwa eine besonders starke Pol-Erwärmung. Nur das 2D-Modell M2 liefert diese Größe.",
    formel: "σ² = var(T)",
    siehe_auch: ["polar-amplifikation", "aequator-pol-gradient"]
  },
  {
    id: "polar-amplifikation",
    term: "Polar-Amplifikation",
    aliases: ["Polar-Amplifikation", "polare Verstärkung"],
    kurz: "Verstärkte Erwärmung in hohen Breiten, sichtbar in M1 und M2; Hauptursachen sind die Eis-Albedo-Rückkopplung und eine stabilere Schichtung.",
    lang: "Polar-Amplifikation beschreibt das Phänomen, dass sich die Arktis (und in geringerem Maß die Antarktis) stärker erwärmt als der globale Durchschnitt. In M1 und M2 ist dies direkt als überproportionale Temperaturzunahme in den Polarregionen zu beobachten. Ursächlich sind positive Rückkopplungen: schmelzendes Eis reduziert die Albedo und verstärkt die Erwärmung, während eine stabile atmosphärische Schichtung die Wärme am Boden hält.",
    kurzSimple: "Dass sich die Pole stärker erwärmen als der Rest der Erde. Hauptgrund: schmelzendes Eis gibt dunklen Untergrund frei, der mehr Sonne schluckt.",
    langSimple: "Polar-Amplifikation bedeutet, dass sich vor allem die Arktis stärker erwärmt als der weltweite Durchschnitt. Der wichtigste Grund ist eine sich selbst verstärkende Schleife: Schmilzt helles Eis, kommt darunter dunkler Boden oder dunkles Wasser zum Vorschein, das mehr Sonne aufnimmt — was die Erwärmung weiter antreibt.",
    formel: null,
    siehe_auch: ["eis-albedo-rueckkopplung", "aequator-pol-gradient", "albedo"]
  },
  {
    id: "aequator-pol-gradient",
    term: "Äquator-Pol-Gradient",
    aliases: ["Äquator-Pol-Gradient", "Temperaturgradient", "meridionaler Gradient"],
    kurz: "Temperaturunterschied zwischen Tropen und Polargebieten; seine Änderung zeigt die Stärke des meridionalen Wärmetransports.",
    lang: "Der Äquator-Pol-Gradient ist die Differenz der Mitteltemperatur zwischen äquatornahen und polnahen Breiten. Wird er kleiner (flacher), deutet das auf einen effektiven Wärmetransport vom Äquator zu den Polen hin, z. B. durch verstärkte meridionale Diffusion oder atmosphärische Strömungen. In M1 und M2 ist dieser Gradient eine zentrale Diagnosegröße, da er direkt von der Diffusionsstärke und den Rückkopplungen abhängt.",
    kurzSimple: "Der Temperatur-Unterschied zwischen den warmen Tropen und den kalten Polen.",
    langSimple: "Dieser Wert ist der Temperatur-Unterschied zwischen Äquator und Polen. Wird er kleiner, wird also mehr Wärme von den Tropen zu den Polen transportiert. In den Modellen M1 und M2 ist er eine zentrale Kenngröße, weil er direkt zeigt, wie wirksam die Wärme seitlich verteilt wird.",
    formel: null,
    siehe_auch: ["polar-amplifikation", "sigma2"]
  },
  {
    id: "manifest",
    term: "Manifest",
    aliases: ["Manifest", "Ergebnismanifest"],
    kurz: "Datensatz, der alle Parameter, Seeds, Sampling-Verfahren und die Modellversion eines Laufs dokumentiert. Jedes Ergebnis ist über eine eindeutige Manifest-ID rückverfolgbar.",
    lang: "Ein Manifest ist das vollständige Versuchsprotokoll eines Modelllaufs. Es enthält die gewählten Parameter, das Sampling-Verfahren, den Zufallsseed und die erzeugten Sample-Ergebnisse. Jede Grafik und jede Zahl im Frontend kann über die Manifest-ID (z. B. M0_P1_broad) auf das zugehörige Manifest zurückgeführt werden. Manifeste garantieren Reproduzierbarkeit und ermöglichen den Vergleich verschiedener Parameterräume.",
    kurzSimple: "Das vollständige „Rezept“ eines Modelllaufs: alle Einstellungen und Annahmen. Über die Kennung lässt sich jedes Ergebnis genau nachschlagen.",
    langSimple: "Ein Manifest ist das komplette Protokoll eines Modelllaufs — welche Werte gewählt wurden, wie sie durchprobiert wurden und welche Ergebnisse herauskamen. Jede Grafik und jede Zahl lässt sich über die Manifest-Kennung (z. B. M0_P1_broad) genau zurückverfolgen. Das macht die Ergebnisse nachvollziehbar und wiederholbar.",
    formel: null,
    siehe_auch: ["sampling", "parameterraeume"]
  },
  {
    id: "sampling",
    term: "Sampling (LHS / vollfaktoriell)",
    aliases: ["Sampling", "LHS", "Latin-Hypercube-Sampling", "vollfaktoriell"],
    kurz: "Verfahren, um Punkte aus einem Parameterraum zu ziehen: Latin-Hypercube-Sampling (LHS) deckt den Raum gleichmäßig ab, vollfaktorielle Designs tasten jede Kombination einzeln ab.",
    lang: "Die Modellläufe der Pipeline erkunden die Parameterräume mit unterschiedlichen Sampling-Strategien. Latin-Hypercube-Sampling (LHS) verteilt die Stichprobenpunkte so, dass jede Dimension gut abgedeckt wird, auch bei kleiner Stichprobenzahl. Vollfaktorielle Pläne testen alle Kombinationen diskreter Parameterwerte, werden aber bei vielen Parametern schnell zu aufwändig. Beide Verfahren sind dokumentiert und der Seed ist im Manifest festgehalten.",
    kurzSimple: "Wie man Werte aus einem Bereich auswählt, um sie durchzuprobieren — möglichst gleichmäßig über den ganzen Bereich verteilt.",
    langSimple: "Beim Sampling zieht man viele Wert-Kombinationen aus den unsicheren Bereichen, um sie durchzurechnen. Ein verbreitetes Verfahren verteilt die Stichproben so, dass jeder Bereich gut abgedeckt ist — auch bei wenigen Ziehungen. Welche Werte gezogen wurden, ist im Manifest festgehalten, damit man es wiederholen kann.",
    formel: null,
    siehe_auch: ["manifest", "parameterraeume", "monte-carlo"]
  },
  {
    id: "surrogat",
    term: "Surrogat (Ridge-Regression)",
    aliases: ["Surrogat", "Ridge-Regression", "Ridge-Surrogat"],
    kurz: "Lineare Ersatzfunktion, die aus vielen Modellläufen gelernt wird; ihre standardisierten Koeffizienten liefern die Sensitivitäts-Balken.",
    lang: "Ein Surrogatmodell ist eine stark vereinfachte mathematische Funktion, die das Verhalten des echten Klimamodells nachahmt. In der Pipeline wird eine Ridge-Regression auf die Modellausgaben trainiert; ihre Koeffizienten zeigen, wie stark jeder Eingangsparameter das Ergebnis beeinflusst. Die dadurch entstehenden Zahlen werden in Sensitivitätsdiagrammen (Tornado-Plot, Ranking-Balken) dargestellt.",
    kurzSimple: "Ein einfaches Ersatzmodell, das aus vielen Läufen lernt, welche Stellschraube wie stark zieht.",
    langSimple: "Ein Surrogat ist eine stark vereinfachte Ersatz-Formel, die das Verhalten des echten Modells nachahmt. Aus tausenden Läufen lernt sie, wie stark jede Stellschraube das Ergebnis beeinflusst. Diese Werte landen in den Sensitivitäts-Diagrammen. Weil das Ersatzmodell „gerade“ rechnet, erfasst es krumme Zusammenhänge nur ungefähr.",
    formel: null,
    siehe_auch: ["tornado-plot", "forest-plot", "sampling"]
  },
  {
    id: "ebm",
    term: "EBM (Energiebilanzmodell)",
    aliases: ["EBM", "Energiebilanzmodell", "Energy Balance Model"],
    kurz: "Ein Klimamodell, das die Temperatur aus der Bilanz von einfallender Sonnenstrahlung und abgegebener Wärmestrahlung bestimmt; Grundgerüst aller Modelle der Pipeline.",
    lang: "Energiebilanzmodelle (EBMs) sind die physikalisch einfachste Klasse von Klimamodellen. Sie betrachten die Erde als System, dessen Temperatur sich so einstellt, dass die aufgenommene Solareinstrahlung der abgestrahlten langwelligen Energie entspricht. M0, M1 und M2 sind alle Erweiterungen dieses Grundgedankens: M0 global gemittelt, M1 mit Breitenabhängigkeit, M2 mit voller geografischer Auflösung.",
    kurzSimple: "Ein einfaches Klimamodell, das die Temperatur aus dem Gleichgewicht von einfallender Sonne und abgestrahlter Wärme bestimmt.",
    langSimple: "Energiebilanzmodelle sind die einfachste Art von Klimamodell. Sie betrachten die Erde als System, dessen Temperatur sich so einstellt, dass eingestrahlte Sonnenenergie und abgestrahlte Wärme im Gleichgewicht sind. M0, M1 und M2 bauen alle auf dieser Grundidee auf — einmal als Punkt, einmal als Streifen, einmal als Karte.",
    formel: "C·dΔT/dt = F − λ·ΔT",
    siehe_auch: ["transebm", "lambda", "forcing"]
  },
  {
    id: "transebm",
    term: "TransEBM",
    aliases: ["TransEBM", "2D-Energiebilanzmodell"],
    kurz: "2D-Energiebilanzmodell (Ziegler & Rehfeld 2021), das die Temperaturänderung geografisch auf einem Breiten-Längen-Gitter berechnet; in der Pipeline das Modell M2.",
    lang: "TransEBM ist ein offline vorberechnetes 2D-Klimamodell, das auf demselben Energiebilanz-Formalismus wie M0 und M1 beruht. Es löst die Gleichungen jedoch auf einem geografischen Gitter, sodass regionale Unterschiede und Muster wie die Polar-Amplifikation sichtbar werden. In der Pipeline tritt es als Modell M2 auf und liefert unter anderem die räumliche Varianz σ².",
    kurzSimple: "Das 2D-Klimamodell (M2), das die Erwärmung auf einer echten Landkarte berechnet.",
    langSimple: "TransEBM ist ein fertig vorberechnetes 2D-Klimamodell. Es beruht auf derselben Wärmebilanz wie M0 und M1, rechnet sie aber über eine ganze Landkarte — so werden regionale Muster wie die Pol-Verstärkung sichtbar. In dieser Pipeline ist es das Modell M2.",
    formel: null,
    siehe_auch: ["ebm", "sigma2", "polar-amplifikation"]
  },
  {
    id: "forcing",
    term: "Forcing F(t)",
    aliases: ["Forcing", "Strahlungsantrieb", "F(t)"],
    kurz: "Externe Störung des Strahlungshaushalts (z. B. durch zusätzliches CO₂), die das Klima aus dem Gleichgewicht bringt.",
    lang: "Der Strahlungsantrieb F(t) ist die treibende Kraft des Klimawandels im Modell. Er wird in Watt pro Quadratmeter angegeben und kann sprunghaft (CO₂-Verdopplung) oder als zeitlich variabler Verlauf vorgegeben werden. Ohne Forcing bleibt das Klima im Modell unverändert; die Reaktion auf F(t) offenbart die Empfindlichkeit des Systems.",
    kurzSimple: "Der Anstoß von außen, der das Klima aus dem Gleichgewicht bringt — etwa zusätzliches CO₂.",
    langSimple: "Das Forcing ist die treibende Kraft des Klimawandels im Modell. Es wird in Watt pro Quadratmeter angegeben und kann schlagartig (CO₂-Verdopplung) oder allmählich vorgegeben werden. Ohne diesen Anstoß bleibt das Klima im Modell unverändert; erst die Reaktion darauf zeigt, wie empfindlich das System ist.",
    formel: null,
    siehe_auch: ["delta-f-2x", "lambda", "ecs"]
  },
  {
    id: "albedo",
    term: "Albedo",
    aliases: ["Albedo", "Rückstrahlvermögen"],
    kurz: "Rückstrahlvermögen einer Oberfläche – wie viel einfallendes Sonnenlicht reflektiert statt absorbiert wird; Eis und Schnee haben hohe Albedowerte, offenes Wasser und Land niedrige.",
    lang: "Albedo ist eine dimensionslose Zahl zwischen 0 und 1. Eine Oberfläche mit Albedo 0,3 reflektiert 30 % der einfallenden Sonnenstrahlung und absorbiert 70 %. Im Klimasystem ist die Eis-Albedo-Rückkopplung besonders wichtig: Schmelzendes Eis senkt die Albedo, dadurch wird mehr Strahlung absorbiert und die Erwärmung beschleunigt sich weiter.",
    kurzSimple: "Wie viel Sonnenlicht eine Oberfläche zurückwirft. Eis und Schnee werfen viel zurück, dunkles Wasser und Land wenig.",
    langSimple: "Albedo ist das Rückstrahlvermögen einer Oberfläche — ein Wert zwischen 0 und 1. Helle Flächen wie Eis werfen viel Sonnenlicht zurück, dunkle wie offenes Wasser schlucken es. Besonders wichtig ist die Schleife: Schmilzt Eis, sinkt die Albedo, mehr Sonne wird aufgenommen, und die Erwärmung beschleunigt sich.",
    formel: null,
    siehe_auch: ["eis-albedo-rueckkopplung", "polar-amplifikation"]
  },
  {
    id: "eis-albedo-rueckkopplung",
    term: "Eis-Albedo-Rückkopplung",
    aliases: ["Eis-Albedo-Rückkopplung", "ice-albedo feedback"],
    kurz: "Selbstverstärkender Effekt: mehr Eis → höhere Albedo → kühler → mehr Eis (und umgekehrt); eine zentrale positive Rückkopplung in M1 und M2.",
    lang: "Die Eis-Albedo-Rückkopplung ist eine der stärksten positiven Rückkopplungen im Klimasystem. In einem wärmeren Klima schmilzt Eis und die dunklere Oberfläche darunter absorbiert mehr Sonnenstrahlung, was die Erwärmung weiter antreibt. In Modellen wie M1 und M2 wird sie explizit simuliert und trägt maßgeblich zur Polar-Amplifikation bei.",
    kurzSimple: "Eine sich selbst verstärkende Schleife: mehr Wärme → weniger Eis → dunklerer Boden → noch mehr Wärme.",
    langSimple: "Die Eis-Albedo-Rückkopplung ist eine der stärksten sich selbst verstärkenden Schleifen im Klima. Wird es wärmer, schmilzt Eis, und die dunklere Fläche darunter schluckt mehr Sonne — was die Erwärmung weiter antreibt. In M1 und M2 ist sie der Hauptgrund für die stärkere Erwärmung an den Polen.",
    formel: null,
    siehe_auch: ["albedo", "polar-amplifikation", "lambda"]
  },
  {
    id: "monte-carlo",
    term: "Monte-Carlo",
    aliases: ["Monte-Carlo", "Monte-Carlo-Simulation", "MC"],
    kurz: "Statt einer einzelnen Rechnung werden sehr viele Läufe mit zufällig aus den Unsicherheitsbereichen gezogenen Parametern durchgeführt, um eine Ergebnisverteilung zu erhalten.",
    lang: "Monte-Carlo-Verfahren ersetzen eine deterministische Antwort durch eine Verteilung von Ergebnissen. In der Klima-Pipeline werden für die P1- und P2-Räume tausende Parameterkombinationen nach einem festgelegten Sampling-Plan (LHS oder vollfaktoriell) gezogen und simuliert. Die Verteilung der Ergebnisse zeigt, wie robust oder unsicher eine Aussage unter den angenommenen Parameterunsicherheiten ist.",
    kurzSimple: "Statt einer Rechnung sehr viele, mit zufällig gewählten Annahmen — so bekommt man eine ganze Spanne von Ergebnissen.",
    langSimple: "Beim Monte-Carlo-Verfahren rechnet man nicht einmal, sondern tausendfach — jedes Mal mit etwas anderen, aus den Unsicherheits-Bereichen gezogenen Annahmen. Heraus kommt keine einzelne Zahl, sondern eine Verteilung. Sie zeigt, wie verlässlich oder unsicher eine Aussage ist, wenn man die Unsicherheit der Annahmen ehrlich mitrechnet.",
    formel: null,
    siehe_auch: ["sampling", "quantil", "manifest"]
  },
  {
    id: "forest-plot",
    term: "Forest-Plot",
    aliases: ["Forest-Plot", "Forest Plot"],
    kurz: "Diagramm, das für jedes Manifest den Median (q50) als Punkt und das Intervall zwischen dem 5 %- und 95 %-Quantil (q05–q95) als horizontalen Balken darstellt.",
    lang: "Ein Forest-Plot verdichtet eine ganze Verteilung auf zwei Zahlen: die zentrale Tendenz (Median) und die Spannweite, in die 90 % aller Ergebnisse fallen (q05 bis q95). Er erlaubt einen schnellen Vergleich über verschiedene Manifeste oder Zielgrößen hinweg. Enge Balken bedeuten robuste, weite Balken ungewisse Aussagen. Die Farbe des Balkens zeigt den Parameterraum an (P0=cyan, P1=ember, P2=rose).",
    kurzSimple: "Ein Diagramm, das je Manifest den typischen Wert als Punkt und die Spanne (in die 90 % der Ergebnisse fallen) als Balken zeigt.",
    langSimple: "Ein Forest-Plot verdichtet eine ganze Verteilung auf zwei Dinge: den typischen Wert (Punkt) und die Spanne, in die 90 % der Ergebnisse fallen (Balken). So lassen sich viele Manifeste schnell vergleichen. Ein schmaler Balken heißt robust, ein breiter unsicher; die Farbe zeigt, aus welchem Bereich (Referenz/Plausibel/Stress) der Lauf stammt.",
    formel: null,
    siehe_auch: ["quantil", "tornado-plot", "manifest"]
  },
  {
    id: "tornado-plot",
    term: "Tornado-Plot",
    aliases: ["Tornado-Plot", "Tornado-Diagramm"],
    kurz: "Diagramm, das für jeden Eingangsparameter zeigt, wie stark das Ergebnis schwankt, wenn man diesen Parameter von seinem niedrigen auf seinen hohen Wert setzt; sortiert nach Effektstärke.",
    lang: "Der Tornado-Plot ist das zentrale Werkzeug der Sensitivitätsanalyse. Jeder Balken entspricht einem Parameter; seine Länge gibt an, um wie viel sich das Ergebnis (z. B. die globale Mitteltemperatur) ändert, wenn dieser Parameter allein zwischen seinem 5 %- und 95 %-Quantil variiert. Die Basislinie markiert den Median oder den Intercept der Sensitivität. Lange Balken bedeuten großen Einfluss, kurze Balken geringen.",
    kurzSimple: "Ein Diagramm, das die Stellschrauben nach Einfluss sortiert — der längste Balken zieht am stärksten.",
    langSimple: "Der Tornado-Plot ist das zentrale Werkzeug der Sensitivitäts-Analyse. Jeder Balken steht für eine Stellschraube; seine Länge zeigt, wie sehr sich das Ergebnis ändert, wenn man genau diese eine Schraube von klein auf groß dreht. Lange Balken bedeuten großen Einfluss, kurze geringen.",
    formel: null,
    siehe_auch: ["surrogat", "forest-plot", "quantil"]
  },
  {
    id: "quantil",
    term: "Quantil (q05/q50/q95)",
    aliases: ["Quantil", "q05", "q50", "q95"],
    kurz: "Schwellenwerte, unter denen 5 %, 50 % bzw. 95 % der simulierten Ergebnisse liegen; q05–q95 fasst 90 % der Ergebnisse zusammen.",
    lang: "Quantile sind ein robustes Maß, um die Verteilung von Modellergebnissen zu beschreiben, ohne auf Mittelwert und Standardabweichung angewiesen zu sein. Der Median (q50) teilt die Ergebnisse in zwei gleich große Hälften; das Intervall q05 bis q95 überdeckt die mittleren 90 % der Verteilung. Im Frontend werden Quantile in Forest-Plots und Zahlenübersichten verwendet.",
    kurzSimple: "Schwellen, unter denen ein bestimmter Anteil der Ergebnisse liegt — die Spanne von 5 % bis 95 % fasst die mittleren 90 % zusammen.",
    langSimple: "Quantile beschreiben eine Verteilung robust, ohne Mittelwert und Streuung. Der mittlere Wert teilt die Ergebnisse in zwei Hälften; die Spanne von 5 % bis 95 % deckt die mittleren 90 % ab. Im Frontend tauchen Quantile vor allem in den Forest-Plots und Zahlenübersichten auf.",
    formel: null,
    siehe_auch: ["forest-plot", "tornado-plot", "monte-carlo"]
  },
  {
    id: "parameterraeume",
    term: "P0 / P1 / P2",
    aliases: ["P0", "P1", "P2", "Parameterräume", "Referenz", "Unsicherheit", "Stress"],
    kurz: "Drei Strategien der Parameterwahl: P0 = Referenz (ein Satz physikalisch begründeter Werte), P1 = plausible Unsicherheit (Bandbreiten aus der Literatur), P2 = Stresstest (extreme, bewusst unrealistische Werte). P2 ist nie eine Prognose.",
    lang: "Die drei Räume bilden das didaktische Rückgrat der Pipeline. P0 testet, ob das Modell mit einer einzigen, festen Parameterwahl stabile Resultate liefert. P1 erkundet die Unsicherheit, die aus unvollständigem Wissen über die wahren Parameterwerte entsteht. P2 hingegen ist ein Crash-Test: Er untersucht, wie das Modell auf extreme Bedingungen reagiert, und darf niemals als Zukunftsprognose missverstanden werden.",
    kurzSimple: "Drei Arten der Werte-Wahl: Referenz (ein fester Satz), Plausible Spanne (realistische Bereiche), Stresstest (bewusst extrem). Der Stresstest ist nie eine Prognose.",
    langSimple: "Die drei Räume sind das didaktische Rückgrat. Referenz prüft, ob das Modell mit festen Standard-Werten stabil rechnet. Die Plausible Spanne erkundet die Unsicherheit aus unserem unvollständigen Wissen. Der Stresstest ist ein Crash-Test — er prüft das Verhalten unter extremen Annahmen und darf nie als Zukunfts-Vorhersage missverstanden werden.",
    formel: null,
    siehe_auch: ["sampling", "manifest", "ecs"]
  },
  {
    id: "scatter-plot",
    term: "Scatter-Plot",
    aliases: ["Scatter-Plot", "Streudiagramm"],
    kurz: "Punktwolke, die einen Parameterwert (x-Achse) gegen ein Modellergebnis (y-Achse) aufträgt; zeigt einen möglichen Zusammenhang, nicht zwingend eine Ursache.",
    lang: "Scatter-Plots offenbaren, wie sich die simulierte Zielgröße verändert, wenn ein einzelner Parameter innerhalb seiner Spannweite variiert wird. Jeder Punkt repräsentiert einen kompletten Modelllauf. Deutliche Muster (z. B. eine ansteigende Wolke) weisen auf einen starken Einfluss hin; eine diffuse Wolke zeigt, dass der Parameter unter den übrigen Unsicherheiten wenig prägend ist.",
    kurzSimple: "Eine Punktwolke: eine Stellschraube gegen das Ergebnis. Zeigt einen Zusammenhang — nicht zwingend eine Ursache.",
    langSimple: "Ein Scatter-Plot zeigt, wie sich das Ergebnis ändert, wenn eine einzelne Stellschraube variiert wird; jeder Punkt ist ein kompletter Lauf. Eine klar ansteigende oder fallende Wolke deutet auf starken Einfluss hin, eine diffuse Wolke auf wenig Einfluss. Achtung: Ein Zusammenhang ist nicht automatisch die Ursache.",
    formel: null,
    siehe_auch: ["forest-plot", "tornado-plot", "sampling"]
  },
  {
    id: "gcm",
    term: "GCM / ExoPlaSim (3D-Klimamodell)",
    aliases: ["GCM", "ExoPlaSim", "Zirkulationsmodell", "General Circulation Model", "Allgemeines Zirkulationsmodell"],
    kurz: "Ein dreidimensionales Klimamodell, das eine echte Atmosphärendynamik über Höhe, Breite und Länge löst; in der Pipeline das optionale Kontrastmodul M3 (ExoPlaSim, T21, 10 Schichten).",
    lang: "Ein General Circulation Model (GCM) berechnet Strömungen, Temperatur, Feuchte und Strahlung auf einem dreidimensionalen Gitter und ist damit deutlich aufwändiger als ein Energiebilanzmodell. M3 nutzt ExoPlaSim, ein GCM mittlerer Komplexität (Paradise et al. 2022) auf Basis des Planet Simulators (Fraedrich et al. 2005), in grober Auflösung (T21 ≈ 32×64 Gitterpunkte, 10 vertikale Schichten). Anders als die EBMs M0–M2 liefert es Felder wie Niederschlag und Meereis — der Preis ist Rechenzeit (ein 35-Jahre-Lauf braucht seriell knapp zwei Stunden).",
    kurzSimple: "Ein 3D-Klimamodell, das Wetter und Klima über die ganze Erde und in der Höhe berechnet. In dieser Pipeline ist es das Zusatzmodul M3.",
    langSimple: "Ein 3D-Klimamodell rechnet Strömungen, Temperatur und Feuchte überall auf der Erde und in mehreren Höhenschichten aus — viel aufwändiger als die einfachen Energiebilanzmodelle. M3 verwendet so ein Modell (ExoPlaSim) in grober Auflösung. Dafür zeigt es Dinge, die die einfachen Modelle nicht können — etwa Niederschlag und Meereis. Das kostet aber Rechenzeit.",
    formel: null,
    siehe_auch: ["ebm", "polar-amplifikation", "toa"]
  },
  {
    id: "toa",
    term: "TOA-Strahlungsbilanz",
    aliases: ["TOA", "Strahlungsbilanz", "Strahlungsbilanz am Oberrand", "net top radiation"],
    kurz: "Netto-Strahlungsfluss am Oberrand der Atmosphäre (Top of Atmosphere): aufgenommene Sonnen- minus abgegebener Wärmestrahlung. Nahe null bedeutet Gleichgewicht.",
    lang: "Die TOA-Strahlungsbilanz (Top of Atmosphere) ist die Energiebilanz der gesamten Erde: einfallende kurzwellige Sonnenstrahlung minus reflektierter und langwellig abgestrahlter Energie. Ist sie positiv, nimmt das System Energie auf und erwärmt sich; nahe null herrscht Gleichgewicht. In M3 wird sie aus der Modellgröße net_top_radiation berechnet (Vorzeichen verifiziert: positiv = Energiegewinn). Im kompensierten Gleichgewicht liegt sie nahe null; am Termination-Shock springt sie kurzzeitig auf mehrere W m⁻².",
    kurzSimple: "Ob die Erde insgesamt Energie aufnimmt oder abgibt — gemessen ganz oben in der Atmosphäre. Nahe null heißt Gleichgewicht.",
    langSimple: "Die TOA-Strahlungsbilanz ist die Energie-Gesamtrechnung der Erde: Wie viel Sonnenlicht kommt an, wie viel Wärme geht wieder weg? Ist mehr drin als raus, erwärmt sich die Erde; ist es ausgeglichen, ist sie im Gleichgewicht. In M3 ist dieser Wert im ausgeglichenen Zustand fast null und springt im Moment des „Sonnen-Abschaltens“ kurz nach oben.",
    formel: null,
    siehe_auch: ["forcing", "gcm", "termination-shock"]
  },
  {
    id: "srm",
    term: "SRM (Solar Radiation Management)",
    aliases: ["SRM", "Solar Radiation Management", "Solar-Geoengineering", "Solares Geoengineering", "Klima-Engineering"],
    kurz: "Solares Geoengineering: gezieltes Abschwächen der einfallenden Sonnenstrahlung, um eine Treibhaus-Erwärmung zu überdecken. In M3 idealisiert als Solar-Reduktion modelliert.",
    lang: "Solar Radiation Management (SRM) bezeichnet Vorschläge, die einfallende Sonnenstrahlung leicht zu verringern, um die CO₂-Erwärmung zu maskieren. Der bekannteste ist die stratosphärische Aerosol-Injektion — reflektierende Schwefelpartikel nach Vulkan-Vorbild (Crutzen 2006). M3 bildet SRM nur als idealisierten, global-uniformen Solar-Reduktions-Proxy ab (solar_scale), ausdrücklich kein realistisches Aerosol-Modell. Die Fachliteratur betont: SRM kann die Temperatur regeln, aber nicht alle Klimagrößen gleichzeitig zurückbringen (National Academies 2021).",
    kurzSimple: "Die Idee, die Sonne ein wenig zu „dimmen“, um die Erwärmung durch CO₂ zu überdecken. In M3 stark vereinfacht dargestellt.",
    langSimple: "Solar Radiation Management ist die Idee, etwas Sonnenlicht abzuhalten, um die Erwärmung durch Treibhausgase zu überdecken — etwa mit reflektierenden Partikeln in der hohen Atmosphäre, wie sie ein Vulkanausbruch erzeugt. M3 zeigt diese Idee nur stark vereinfacht. Wichtig: Damit lässt sich vielleicht die Temperatur regeln, aber nicht das ganze Klima auf den alten Stand bringen.",
    formel: null,
    siehe_auch: ["kompensation", "termination-shock", "forcing"]
  },
  {
    id: "termination-shock",
    term: "Termination-Shock",
    aliases: ["Termination-Shock", "Termination-Schock", "Abbruch-Schock"],
    kurz: "Rasche Erwärmung, die droht, wenn ein kompensierender Solar-Eingriff abrupt endet, während das CO₂ hoch bleibt. In M3 als idealisiertes Toy-Szenario gezeigt.",
    lang: "Der Termination-Shock ist ein bekanntes Risiko des solaren Geoengineerings (Parker & Irvine 2018): Wird ein kühlender Strahlungsantrieb plötzlich beendet, während die Treibhausgase weiter erhöht sind, schnappt die zuvor maskierte Erwärmung schnell nach oben. Im idealisierten M3-Toy springt die Temperatur nach dem abrupten Ende der Solar-Reduktion sofort um etwa +0.7 K, erwärmt sich mit rund +0.58 K pro Jahr und erreicht nach 20 Jahren ~98 % der vollen CO₂-Antwort. Eine „kompensierte“ Temperatur ist also kein stabiler Ersatz für niedriges CO₂ — sie hängt an der Fortdauer des Eingriffs.",
    kurzSimple: "Was passiert, wenn man eine künstlich gedimmte Sonne plötzlich abschaltet, während das CO₂ hoch bleibt: Die Temperatur springt rasch nach oben.",
    langSimple: "Termination-Shock heißt: Hält man die Erwärmung nur durch eine künstlich gedimmte Sonne in Schach und schaltet diese plötzlich ab, während viel CO₂ in der Luft bleibt, springt die Temperatur schnell nach oben. In M3 ist nach dem Abschalten innerhalb von 20 Jahren fast die volle CO₂-Erwärmung wieder da. Die Kompensation war also nur geliehen.",
    formel: null,
    siehe_auch: ["srm", "kompensation", "toa"]
  },
  {
    id: "ensemble",
    term: "Ensemble",
    aliases: ["Ensemble", "Ensemble-Lauf", "Modell-Ensemble"],
    kurz: "Mehrere Modellläufe desselben Szenarios mit leicht verändertem Start, um echtes Signal von zufälliger interner Schwankung zu trennen.",
    lang: "Ein Ensemble besteht aus mehreren Läufen desselben Szenarios, die sich nur in einer kleinen Anfangsstörung unterscheiden (in M3 über eine distinkte Zufallssaat je Mitglied). Wichtig: bloße Wiederholungsläufe ohne geänderte Saat sind in ExoPlaSim bit-identisch und bilden kein Ensemble. Aus der Streuung der Mitglieder lässt sich die interne Variabilität abschätzen — und damit, ob ein Unterschied zwischen Szenarien ein echtes Signal oder nur Rauschen ist (siehe Signal-Rausch-Verhältnis).",
    kurzSimple: "Mehrere Läufe desselben Szenarios mit minimal anderem Start — so erkennt man, was echt ist und was nur Zufall.",
    langSimple: "Ein Ensemble sind mehrere Durchläufe desselben Szenarios, die mit einem winzig anderen Start beginnen. Effekte, die in jedem Lauf auftauchen, sind verlässlich; solche, die wackeln, sind Zufall. So lässt sich prüfen, ob ein gemessener Unterschied echt ist. (Einfach denselben Lauf zu wiederholen, reicht nicht — das ergäbe exakt dasselbe Ergebnis.)",
    formel: null,
    siehe_auch: ["signal-rausch", "monte-carlo", "gcm"]
  },
  {
    id: "signal-rausch",
    term: "Signal-Rausch-Verhältnis (S/N)",
    aliases: ["Signal-Rausch-Verhältnis", "Signal-Rausch", "S/N", "Signal-to-Noise"],
    kurz: "Verhältnis aus der Größe eines Effekts und der zufälligen Streuung; Werte über etwa 2 gelten als belastbar, Werte um 1 als rauschdominiert.",
    lang: "Das Signal-Rausch-Verhältnis (S/N) setzt die Stärke eines Effekts (das Signal, z. B. eine Niederschlagsänderung) ins Verhältnis zur internen Schwankung des Modells (das Rauschen, aus der Ensemble-Streuung). Ein S/N deutlich über 1–2 bedeutet, dass der Effekt zuverlässig vom Zufall zu trennen ist; ein S/N um 1, dass er nicht interpretiert werden darf. In M3 ist im Kompensationsfall der Niederschlag mit S/N ≈ 14 robust, während Äquator-Pol-Gradient, räumliche Varianz und Strahlungsbilanz mit S/N um 1 rauschdominiert sind.",
    kurzSimple: "Wie groß ein Effekt im Vergleich zur zufälligen Schwankung ist. Deutlich größer = verlässlich; etwa gleich groß = nicht vom Zufall zu unterscheiden.",
    langSimple: "Das Signal-Rausch-Verhältnis vergleicht, wie stark ein Effekt ist, mit dem, wie sehr die Ergebnisse ohnehin schwanken. Ist das Signal viel größer als die Schwankung, ist der Effekt verlässlich. Ist es etwa gleich groß, kann man ihn nicht vom Zufall unterscheiden. In M3 ist so die Niederschlags-Verschiebung klar belastbar, einige andere Größen dagegen nicht.",
    formel: null,
    siehe_auch: ["ensemble", "kompensation", "sigma2"]
  },
  {
    id: "kompensation",
    term: "Kompensation (gleiche Temperatur ≠ gleicher Zustand)",
    aliases: ["Kompensation", "Kompensationslinie", "Kompensationsknoten"],
    kurz: "Wenn sich CO₂-Erwärmung und Solar-Reduktion in der globalen Mitteltemperatur fast aufheben — der Klimazustand darunter (Niederschlag, Meereis) aber verschoben bleibt. Die didaktische Kernaussage von M3.",
    lang: "Kompensation beschreibt den Fall, dass zwei gegenläufige Antriebe — eine CO₂-Verdopplung und eine 2-%-Solar-Reduktion — die globale Mitteltemperatur fast vollständig ausgleichen (Rest ΔT ≈ −0.22 K). Die zentrale Beobachtung von M3 ist, dass damit nicht derselbe Klimazustand wiederhergestellt ist: Niederschlag und Meereis bleiben messbar verschoben (robust im Ensemble, hohes S/N), während die räumlichen Temperaturmuster zu klein sind, um sie vom Rauschen zu trennen. Gleiche globale Mitteltemperatur ist also nicht gleicher Klimazustand.",
    kurzSimple: "Wenn mehr CO₂ und eine schwächere Sonne sich in der Durchschnittstemperatur fast ausgleichen — das Klima darunter (vor allem Niederschlag) aber trotzdem anders ist.",
    langSimple: "Kompensation heißt: Mehr CO₂ (wärmer) und eine schwächere Sonne (kälter) heben sich in der Durchschnittstemperatur fast genau auf. Die Kernaussage von M3 ist aber: Das Klima ist trotzdem nicht dasselbe. Vor allem der Niederschlag und das Meereis bleiben verschoben. Gleiche Durchschnittstemperatur bedeutet also nicht gleicher Klimazustand.",
    formel: null,
    siehe_auch: ["srm", "signal-rausch", "polar-amplifikation"]
  }
];

// Nur mehrzeichige, eindeutige Oberflächenformen — keine Einzelzeichen oder reinen Symbole.
export const LINKABLE = [
  { surface: "Polar-Amplifikation", id: "polar-amplifikation" },
  { surface: "Äquator-Pol-Gradient", id: "aequator-pol-gradient" },
  { surface: "Monte-Carlo", id: "monte-carlo" },
  { surface: "Latin-Hypercube", id: "sampling" },
  { surface: "Ridge-Regression", id: "surrogat" },
  { surface: "Ridge-Surrogat", id: "surrogat" },
  { surface: "Surrogat", id: "surrogat" },
  { surface: "Ersatzmodell", id: "surrogat" },
  { surface: "ECS", id: "ecs" },
  { surface: "Forest-Plot", id: "forest-plot" },
  { surface: "Tornado-Plot", id: "tornado-plot" },
  { surface: "Scatter-Plot", id: "scatter-plot" },
  { surface: "Quantil", id: "quantil" },
  { surface: "Manifest", id: "manifest" },
  { surface: "Eis-Albedo-Rückkopplung", id: "eis-albedo-rueckkopplung" },
  { surface: "TransEBM", id: "transebm" },
  { surface: "Energiebilanzmodell", id: "ebm" },
  { surface: "EBM", id: "ebm" },
  { surface: "Albedo", id: "albedo" },
  { surface: "Forcing", id: "forcing" },
  { surface: "Strahlungsantrieb", id: "forcing" },
  { surface: "Parameterräume", id: "parameterraeume" },
  { surface: "Latin-Hypercube-Sampling", id: "sampling" },
  { surface: "Rückkopplungsstärke", id: "lambda" },
  { surface: "ExoPlaSim", id: "gcm" },
  { surface: "Zirkulationsmodell", id: "gcm" },
  { surface: "Solar Radiation Management", id: "srm" },
  { surface: "Termination-Shock", id: "termination-shock" },
  { surface: "Signal-Rausch-Verhältnis", id: "signal-rausch" },
  { surface: "Kompensationslinie", id: "kompensation" },
  { surface: "TOA-Strahlungsbilanz", id: "toa" }
];

export function getEntry(id) {
  return GLOSSARY.find(entry => entry.id === id) || null;
}

export function allEntries() {
  return [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term, 'de'));
}
