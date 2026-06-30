import { initBackground } from './background.js';
import { initNav } from './nav.js';

initBackground();
initNav();

// Pass actual nav height to CSS so the sticky sub-nav clears the fixed top bar
const topNav = document.querySelector('nav.top');
if (topNav) {
  document.documentElement.style.setProperty('--nav-height', `${topNav.offsetHeight}px`);
}

// ----------------------------------------------------------------
//  Bibliography data – grouped list of references used by the pipeline.
//  Every entry must appear in research/summaries/DR1_* or the model cards.
//  No invented DOIs or papers.
// ----------------------------------------------------------------
const BIB = {
  modellphysik: [
    {
      authors: 'Budyko, M. I.',
      year: 1969,
      title: 'The effect of solar radiation variations on the climate of the Earth',
      journal: 'Tellus',
      doi: '10.1111/j.2153-3490.1969.tb00466.x',
      relevance: 'Frühes Energiebilanzmodell mit Eis‑Albedo‑Rückkopplung; Grundlage latitudinaler Modelle.',
      manifests: 'M1_P2_budyko'
    },
    {
      authors: 'Sellers, W. D.',
      year: 1969,
      title: 'A Global Climatic Model Based on the Energy Balance of the Earth‑Atmosphere System',
      journal: 'J. Appl. Meteorol.',
      doi: '10.1175/1520-0450(1969)008<0392:AGCMBO>2.0.CO;2',
      relevance: 'Klassisches diffusives EBM; Vorbild für die M1‑Struktur.',
      manifests: 'M1_P2_sellers'
    },
    {
      authors: 'North, G. R.',
      year: '1975a',
      title: 'Analytical Solution to a Simple Climate Model with Diffusive Heat Transport',
      journal: 'J. Atmos. Sci.',
      doi: '10.1175/1520-0469(1975)032<1301:ASTASC>2.0.CO;2',
      relevance: 'Mathematische Lösung für diffusives EBM; Grundlage der North‑Form.',
      manifests: 'M1 (alle Räume)',
    },
    {
      authors: 'North, G. R.',
      year: '1975b',
      title: 'Theory of Energy‑Balance Climate Models',
      journal: 'J. Atmos. Sci.',
      doi: '10.1175/1520-0469(1975)032<2033:TOEBCM>2.0.CO;2',
      relevance: 'Theoretische Fundierung der Energy‑Balance‑Climate‑Models.',
      manifests: 'M1 (alle Räume)',
    },
    {
      authors: 'North, G. R.; Coakley, J. A. Jr.',
      year: 1979,
      title: 'Differences between Seasonal and Mean Annual Energy Balance Model Calculations of Climate and Climate Sensitivity',
      journal: 'J. Atmos. Sci.',
      doi: '10.1175/1520-0469(1979)036<1189:DBSAMA>2.0.CO;2',
      relevance: 'Saisonale vs. Jahresmittel‑EBMs; beeinflusst die Wahl der M1‑Form.',
      manifests: 'M1 (P0, P1, P2)',
    },
    {
      authors: 'North, G. R.; Mengel, J. G.; Short, D. A.',
      year: 1983,
      title: 'Simple energy balance model resolving the seasons and the continents: Application to the astronomical theory of the ice ages',
      journal: 'J. Geophys. Res.',
      doi: '10.1029/JC088iC11p06576',
      relevance: '2D‑EBM mit Kontinenten; Vorläufer der TransEBM‑Familie.',
      manifests: 'M2 (historischer Vorläufer)',
    },
    {
      authors: 'Zhuang, K.; North, G. R.; Stevens, M. J.',
      year: 2017,
      title: 'A NetCDF version of the two‑dimensional energy balance model based on the full multigrid algorithm',
      journal: 'SoftwareX',
      doi: '10.1016/j.softx.2017.07.003',
      relevance: 'Direkter 2D‑EBM‑Vorgänger; NetCDF‑Architektur für räumlich verteilte Felder.',
      manifests: 'M2 (Architektur‑Referenz)',
    },
    {
      authors: 'Ziegler, E.; Rehfeld, K.',
      year: 2021,
      title: 'TransEBM v. 1.0: description, tuning, and validation of a transient model of the Earth\'s energy balance in two dimensions',
      journal: 'Geosci. Model Dev.',
      doi: '10.5194/gmd-14-2843-2021',
      relevance: 'Primärpublikation für TransEBM; definiert Standardparameter und Validierung.',
      manifests: 'M2_P0, M2_P1_broad, M2_P2, M2_P2_orig, M2_P2_co2_response'
    },
  ],
  strahlungsantrieb: [
    {
      authors: 'Myhre, G.; Highwood, E. J.; Shine, K. P.; Stordal, F.',
      year: 1998,
      title: 'New estimates of radiative forcing due to well mixed greenhouse gases',
      journal: 'Geophys. Res. Lett.',
      doi: '10.1029/98GL01908',
      relevance: 'Logarithmisches CO₂‑Forcing; ΔF₂ₓCO₂ = 3.71 W m⁻² als Standardwert.',
      manifests: 'M0_P0, M0_P1, M0_P2, M2_P2_co2_response'
    },
    {
      authors: 'Gregory, J. M.; Ingram, W. J.; Palmer, M. A.; Jones, G. S.; Stott, P. A.; Thorpe, R. B.; Lowe, J. A.; Johns, T. C.; Williams, K. D.',
      year: 2004,
      title: 'A new method for diagnosing radiative forcing and climate sensitivity',
      journal: 'Geophys. Res. Lett.',
      doi: '10.1029/2003GL018747',
      relevance: 'Gregory‑Methode zur Abschätzung von Forcing und ECS aus transienten Läufen; methodische Grundlage.',
      manifests: 'M0 (Diagnostik), M1 (Diagnostik)'
    },
    {
      authors: 'Roe, G.',
      year: 2009,
      title: 'Feedbacks, Timescales, and Seeing Red',
      journal: 'Annu. Rev. Earth Planet. Sci.',
      doi: '10.1146/annurev.earth.061008.134734',
      relevance: 'Feedback‑Analyse und Zeitskalen; trennt schnelle und langsame Komponenten.',
      manifests: 'M0, M1 (Interpretation)'
    },
  ],
  parameter: [
    {
      authors: 'IPCC',
      year: 2021,
      title: 'AR6 Climate Change 2021: The Physical Science Basis. Contribution of Working Group I to the Sixth Assessment Report of the Intergovernmental Panel on Climate Change',
      journal: 'Cambridge University Press',
      doi: null,
      relevance: 'Referenz für plausible Parameterbereiche (ECS, λ, α).',
      manifests: 'M0_P1, M1_P1_broad, M1_P2, M2_P1_broad'
    },
    {
      authors: 'North, G. R.; Cahalan, R. F.; Coakley, J. A. Jr.',
      year: 1981,
      title: 'Energy Balance Climate Models',
      journal: 'Rev. Geophys.',
      doi: '10.1029/RG019i001p00091',
      relevance: 'Standard‑Review zu 0D‑ und 1D‑EBMs; enthält typische Parameterwerte.',
      manifests: 'M0, M1 (Parameterkalibrierung)'
    },
    {
      authors: 'Geoffroy, O.; Saint‑Martin, D.; Olivié, D. J. L.; Voldoire, A.; Bellon, G.; Tytéca, S.',
      year: 2013,
      title: 'Transient Climate Response in a Two‑Layer Energy‑Balance Model',
      journal: 'J. Climate',
      doi: '10.1175/JCLI-D-12-00195.1',
      relevance: 'Zwei‑Schicht‑Modell für Ozeanträgheit; konzeptionelle Grundlage für M0‑Zeitskalen.',
      manifests: 'M0 (optional, erweitert)'
    },
  ],
  methodik: [
    {
      authors: 'Gregory, J. M. et al.',
      year: 2004,
      title: 'A new method for diagnosing radiative forcing and climate sensitivity',
      journal: 'Geophys. Res. Lett.',
      doi: '10.1029/2003GL018747',
      relevance: 'Höchst zitierte Methode für die Trennung von Forcing und ECS in transienten Simulationen.',
      manifests: 'M0 (Diagnostik)'
    },
    {
      authors: 'Hansen, J.; Lacis, A.; Rind, D.; Russell, G.; Stone, P.; Fung, I.; Ruedy, R.; Lerner, J.',
      year: 1984,
      title: 'Climate Sensitivity: Analysis of Feedback Mechanisms',
      journal: 'Geophys. Monogr.',
      doi: null,
      relevance: 'Klassische Feedback‑Mechanismen; Grundlage der Sensitivitäts‑Interpretation.',
      manifests: 'M0, M1 (Feedback‑Analyse)'
    },
    {
      authors: 'Zhang, M.; Huang, Y.; Xie, S.‑P.',
      year: 2023,
      title: 'Multivariate EBMs and the Pattern Effect',
      journal: 'J. Climate',
      doi: null,
      relevance: 'Grenzen konventioneller EBMs durch Pattern‑Effekte; methodische Warnung vor räumlich gemittelten Feedbacks.',
      manifests: 'alle Modelle (Caveat)'
    },
  ],
  m3quellen: [
    {
      authors: 'Paradise, A.; Macdonald, E.; Menou, K.; Lee, C.; Fan, B. L.',
      year: 2022,
      title: 'ExoPlaSim: Extending the Planet Simulator for exoplanets',
      journal: 'Mon. Not. R. Astron. Soc. 511(3), 3272–3303',
      doi: '10.1093/mnras/stac172',
      relevance: 'Primärpublikation des in M3 genutzten 3D‑Klimamodells mittlerer Komplexität (ExoPlaSim, T21, 10 vertikale Schichten); löst eine echte Atmosphärendynamik über Höhe, Breite und Länge.',
      manifests: 'M3 (alle Läufe)'
    },
    {
      authors: 'Fraedrich, K.; Jansen, H.; Kirk, E.; Luksch, U.; Lunkeit, F.',
      year: 2005,
      title: 'The Planet Simulator: Towards a user friendly model',
      journal: 'Meteorol. Z. 14(3), 299–304',
      doi: '10.1127/0941-2948/2005/0043',
      relevance: 'Planet Simulator (PlaSim): das spektrale GCM mittlerer Komplexität, auf dem ExoPlaSim aufbaut. Definiert die Modellphysik hinter M3.',
      manifests: 'M3 (Modellbasis)'
    },
    {
      authors: 'Crutzen, P. J.',
      year: 2006,
      title: 'Albedo Enhancement by Stratospheric Sulfur Injections: A Contribution to Resolve a Policy Dilemma?',
      journal: 'Climatic Change 77, 211–220',
      doi: '10.1007/s10584-006-9101-y',
      relevance: 'Grundlegende SRM‑Idee (stratosphärische Schwefel‑Injektion nach Vulkan‑Vorbild). Ordnet die idealisierte Solar‑Reduktion in M3 als Geoengineering‑Proxy ein.',
      manifests: 'M3 §08 (Klima‑Engineering)'
    },
    {
      authors: 'National Academies of Sciences, Engineering, and Medicine',
      year: 2021,
      title: 'Reflecting Sunlight: Recommendations for Solar Geoengineering Research and Research Governance',
      journal: 'National Academies Press',
      doi: '10.17226/25762',
      relevance: 'Forschungs‑ und Governance‑Rahmen für solares Geoengineering. Beleg für die M3‑Kernaussage: SRM kann die Temperatur regeln, nicht aber alle Klimagrößen gleichzeitig zurückbringen.',
      manifests: 'M3 §08 (Klima‑Engineering)'
    },
    {
      authors: 'Parker, A.; Irvine, P. J.',
      year: 2018,
      title: 'The Risk of Termination Shock From Solar Geoengineering',
      journal: 'Earth\'s Future 6, 456–467',
      doi: '10.1002/2017EF000735',
      relevance: 'Termination‑Shock‑Risiko bei abruptem Ende eines kompensierenden Strahlungsantriebs. Fachliche Grundlage des idealisierten M3‑Termination‑Toy‑Szenarios.',
      manifests: 'M3 §09 (Termination‑Shock)'
    },
    {
      authors: 'Smith, W.; Wagner, G.',
      year: 2018,
      title: 'Stratospheric aerosol injection tactics and costs in the first 15 years of deployment',
      journal: 'Environ. Res. Lett. 13, 124001',
      doi: '10.1088/1748-9326/aae98d',
      relevance: 'Die Umsetzungsfrage zur Solar-Reduktion: konkrete Liefertaktik (eigens zu entwickelnde Hochflieger) und Kostenrahmen einer stratosphärischen Aerosol-Injektion. Brücke von der idealisierten M3-Solar-Achse zur realen Machbarkeit.',
      manifests: 'M3 §08 (Klima-Engineering)'
    },
    {
      authors: 'Latham, J.; Rasch, P.; Chen, C.-C.; Kettles, L.; Gadian, A.; Gettelman, A.; Morrison, H.; Bower, K.; Choularton, T.',
      year: 2008,
      title: 'Global temperature stabilization via controlled albedo enhancement of low-level maritime clouds',
      journal: 'Phil. Trans. R. Soc. A 366, 3969-3987',
      doi: '10.1098/rsta.2008.0137',
      relevance: 'Alternative SRM-Methode (Marine Cloud Brightening): Aufhellung niedriger Meereswolken per Meerwasser-Sprühnebel statt stratosphärischem Aerosol. Zeigt, dass die Solar-Reduktion mehrere mögliche Umsetzungen hat.',
      manifests: 'M3 §08 (Klima-Engineering)'
    },
    {
      authors: 'Keith, D. W.',
      year: 2000,
      title: 'Geoengineering the climate: History and prospect',
      journal: 'Annu. Rev. Energy Environ. 25, 245-284',
      doi: '10.1146/annurev.energy.25.1.245',
      relevance: 'Methodenüberblick und Begriffsgeschichte des Geoengineerings (inkl. Weltraum- und Albedo-Konzepte). Ordnet die einzelnen SRM-Vorschläge ein.',
      manifests: 'M3 §08 (Klima-Engineering)'
    },
    {
      authors: 'Kravitz, B.; Robock, A.; Boucher, O.; Schmidt, H.; Taylor, K. E.; Stenchikov, G.; Schulz, M.',
      year: 2011,
      title: 'The Geoengineering Model Intercomparison Project (GeoMIP)',
      journal: 'Atmos. Sci. Lett. 12, 162-167',
      doi: '10.1002/asl.316',
      relevance: 'Standardisierte Klimamodell-Experimente, die exakt eine Reduktion der Sonneneinstrahlung zur Kompensation von CO2 vorgeben. Der wissenschaftliche Kontext, in dem M3 ein einfaches Toy-Beispiel ist.',
      manifests: 'M3 §08 (Klima-Engineering)'
    },
    {
      authors: 'Robock, A.',
      year: 2008,
      title: '20 reasons why geoengineering may be a bad idea',
      journal: 'Bull. At. Sci. 64(2), 14-18',
      doi: '10.2968/064002006',
      relevance: 'Kritische Einordnung von SRM: Termination-Shock, regionale Ungleichheit, Ozon, Governance und das Kernproblem, dass SRM kein CO2 entzieht. Grundlage der ehrlichen Diskussion in M3 §08.',
      manifests: 'M3 §08 (Klima-Engineering)'
    },
  ]
};

// ----------------------------------------------------------------
//  Helper – build a <dl class="glossary"> from an array of entries.
// ----------------------------------------------------------------
function buildGlossary(entries) {
  const dl = document.createElement('dl');
  dl.classList.add('glossary');
  entries.forEach(e => {
    const dt = document.createElement('dt');
    dt.textContent = `${e.authors} (${e.year}). ${e.title}. ${e.journal}.`;
    if (e.doi) {
      const link = document.createElement('a');
      link.href = `https://doi.org/${e.doi}`;
      link.textContent = ` DOI: ${e.doi}`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.style.cssText = 'font-family:JetBrains Mono,monospace;font-size:10px;color:var(--mute);text-decoration:underline;';
      dt.appendChild(link);
    }
    const dd = document.createElement('dd');
    dd.innerHTML = `<em>Relevanz:</em> ${e.relevance}<br><em>Genutzt in:</em> ${e.manifests}.`;
    dl.appendChild(dt);
    dl.appendChild(dd);
  });
  return dl;
}

// ----------------------------------------------------------------
//  Render bibliography into the section containers.
// ----------------------------------------------------------------
function renderBib() {
  const groups = Object.keys(BIB);
  groups.forEach(group => {
    const container = document.getElementById(`bib-${group}`);
    if (!container) return;
    container.innerHTML = '';
    container.appendChild(buildGlossary(BIB[group]));
  });
}

// ----------------------------------------------------------------
//  Scroll-spy for the sub‑nav (toc).
// ----------------------------------------------------------------
function initScrollSpy() {
  const toc = document.getElementById('toc');
  if (!toc) return;
  const sections = Array.from(document.querySelectorAll('section[data-section]'));
  if (sections.length === 0) return;

  const updateActive = () => {
    const offset = topNav ? topNav.offsetHeight : 65;
    const scrollY = window.scrollY + offset + 40; // sub-nav height
    let current = sections[0].getAttribute('data-section');
    for (const section of sections) {
      if (scrollY >= section.offsetTop) {
        current = section.getAttribute('data-section');
      }
    }
    const links = toc.querySelectorAll('a');
    links.forEach(link => {
      const href = link.getAttribute('href')?.substring(1);
      link.classList.toggle('active', href === current);
    });
  };

  window.addEventListener('scroll', updateActive, { passive: true });
  updateActive();
}

// ----------------------------------------------------------------
//  Boot
// ----------------------------------------------------------------
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    renderBib();
    initScrollSpy();
  });
} else {
  renderBib();
  initScrollSpy();
}
