import { initBackground } from './background.js';
import { initNav } from './nav.js';
import { allEntries, getEntry } from './glossary.js';
import { initTooltips } from './tooltip.js';

initBackground();
initNav();

const topNav = document.querySelector('nav.top');
if (topNav) {
  document.documentElement.style.setProperty('--nav-height', `${topNav.offsetHeight}px`);
}

const listEl = document.getElementById('glossar-list');
if (!listEl) throw new Error('glossar-list not found');

const entries = allEntries();

function render() {
  listEl.innerHTML = '';
  entries.forEach(entry => {
    const article = document.createElement('article');
    article.className = 'gloss-entry';
    article.id = entry.id;

    const h3 = document.createElement('h3');
    h3.textContent = entry.term;
    article.appendChild(h3);

    const pLang = document.createElement('p');
    pLang.className = 'expert-only';
    pLang.textContent = entry.lang;
    article.appendChild(pLang);

    const pLangSimple = document.createElement('p');
    pLangSimple.className = 'simple-only';
    pLangSimple.textContent = entry.langSimple || entry.lang;
    article.appendChild(pLangSimple);

    if (entry.formel) {
      const pFormel = document.createElement('p');
      pFormel.className = 'mono';
      pFormel.textContent = entry.formel;
      article.appendChild(pFormel);
    }

    if (entry.siehe_auch && entry.siehe_auch.length) {
      const pSee = document.createElement('p');
      pSee.appendChild(document.createTextNode('Siehe auch: '));
      entry.siehe_auch.forEach((otherId, i) => {
        const anchor = document.createElement('a');
        anchor.href = `#${otherId}`;
        const otherEntry = getEntry(otherId);
        anchor.textContent = otherEntry ? otherEntry.term : otherId;
        pSee.appendChild(anchor);
        if (i < entry.siehe_auch.length - 1) {
          pSee.appendChild(document.createTextNode(', '));
        }
      });
      article.appendChild(pSee);
    }

    listEl.appendChild(article);
  });
}

render();

// Search
const searchInput = document.getElementById('glossar-search');
if (searchInput) {
  searchInput.addEventListener('input', () => {
    const query = searchInput.value.trim().toLowerCase();
    const articles = listEl.querySelectorAll('.gloss-entry');
    articles.forEach(article => {
      const entry = entries.find(e => e.id === article.id);
      if (!entry) return;
      const haystack = [
        entry.term,
        entry.kurz,
        entry.lang,
        ...(entry.aliases || [])
      ].join(' ').toLowerCase();
      article.style.display = query === '' || haystack.includes(query) ? '' : 'none';
    });
  });
}

// Deep-link
function handleHash() {
  const hash = window.location.hash;
  if (!hash) return;
  const id = hash.substring(1);
  const target = document.getElementById(id);
  if (target) {
    // Reset search to make target visible
    if (searchInput) {
      searchInput.value = '';
      searchInput.dispatchEvent(new Event('input'));
    }
    setTimeout(() => {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      target.classList.add('gloss-highlight');
      setTimeout(() => target.classList.remove('gloss-highlight'), 2000);
    }, 150);
  }
}

window.addEventListener('hashchange', handleHash);
if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', handleHash);
} else {
  handleHash();
}

initTooltips(document);
