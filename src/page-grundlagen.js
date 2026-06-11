import { initBackground } from './background.js';
import { initNav } from './nav.js';
import { getReadingHelp, CHART_TYPES } from './lesehilfe-content.js';
import { initTooltips } from './tooltip.js';
import { linkGlossaryTerms } from './glossary-linker.js';
import { tiefEnergiebilanz, tiefModelltreppe, tiefParameterraeume, methodikSectionHTML } from './methodik-content.js';

initBackground();
initNav();

// Tiefe Methodik-Inhalte injizieren: Vertiefungen in §01-§03 + neue §04-Sektion + Sub-Nav.
function initMethodik() {
  const append = (id, html) => {
    const wrap = document.querySelector('#' + id + ' .wrap');
    if (wrap) wrap.insertAdjacentHTML('beforeend', html);
  };
  append('energiebilanz', tiefEnergiebilanz());
  append('modelltreppe', tiefModelltreppe());
  append('parameterraeume', tiefParameterraeume());

  const lese = document.getElementById('lesehilfe');
  if (lese && !document.getElementById('methodik')) {
    const sec = document.createElement('section');
    sec.className = 'block';
    sec.id = 'methodik';
    sec.setAttribute('data-section', 'methodik');
    sec.innerHTML = '<div class="wrap">' + methodikSectionHTML() + '</div>';
    lese.parentNode.insertBefore(sec, lese);
  }

  const toc = document.querySelector('#toc .wrap');
  if (toc && !toc.querySelector('a[href="#methodik"]')) {
    const a = document.createElement('a');
    a.href = '#methodik';
    a.textContent = 'Methodik';
    const after = toc.querySelector('a[href="#parameterraeume"]');
    if (after) after.after(a); else toc.appendChild(a);
  }
}
initMethodik();

// Pass actual nav height to CSS so the sticky sub-nav clears the fixed top bar
const topNav = document.querySelector('nav.top');
if (topNav) {
  document.documentElement.style.setProperty('--nav-height', `${topNav.offsetHeight}px`);
}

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

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initScrollSpy);
} else {
  initScrollSpy();
}

// --- Lesehilfe-Referenz ---

function initLesehilfeReference() {
  const container = document.getElementById('lesehilfe-reference');
  if (!container) return;

  const titles = {
    forest: 'Forest-Plot',
    swarm: 'Monte-Carlo-Schwarm',
    scatter: 'Streudiagramm',
    tornado: 'Tornado',
    ranking: 'Ranking (Surrogat)',
    histogram: 'Histogramm',
    field2d: '2D-Feld',
  };

  let html = '';
  for (const type of CHART_TYPES) {
    const title = titles[type] || type;
    html += `<div class="diag-card" style="grid-column:1/-1"><div class="k">${title}</div>${getReadingHelp(type, {})}</div>`;
  }
  container.innerHTML = html;
}

function initLesehilfeSupport() {
  initLesehilfeReference();
  linkGlossaryTerms(document.getElementById('app') || document.body);
  initTooltips(document);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initLesehilfeSupport);
} else {
  initLesehilfeSupport();
}
