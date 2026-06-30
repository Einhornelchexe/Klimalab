import { initDidaktikMode } from './didaktik-mode.js';
import './plot-zoom.js'; // site-weite Vergrößern-Buttons auf allen Plots (selbst-initialisierend)
const pageToHref = {
  index: '/index.html',
  m0: '/m0.html',
  m1: '/m1.html',
  m2: '/m2.html',
  m3: '/m3.html',
  grundlagen: '/grundlagen.html',
  ergebnisse: '/ergebnisse.html',
  quellen: '/quellen.html',
  pools: '/pools.html',
  glossar: '/glossar.html',
  labor: '/labor.html',
};

// Links, die nach dem statischen "Grundlagen"-Eintrag injiziert werden (in dieser
// Reihenfolge), falls sie nicht ohnehin im statischen Markup stehen.
const injectedLinks = [
  { href: '/labor.html', label: 'Labor', page: 'labor' },
  { href: '/ergebnisse.html', label: 'Ergebnisse', page: 'ergebnisse' },
  { href: '/quellen.html', label: 'Quellen', page: 'quellen' },
  { href: '/pools.html', label: 'Pools & Formeln', page: 'pools' },
  { href: '/glossar.html', label: 'Glossar', page: 'glossar' },
];

// Einzeltasten-Hotkeys -> Ziel-Href.
const hotkeys = {
  g: '/grundlagen.html',
  l: '/labor.html',
  e: '/ergebnisse.html',
  q: '/quellen.html',
  p: '/pools.html',
  b: '/glossar.html',
};

export function initNav() {
  const page = document.body.dataset.page;
  if (!page) return;

  const links = document.querySelectorAll('nav.top .links a');
  links.forEach(a => a.classList.remove('cur'));

  const activeHref = pageToHref[page];
  if (activeHref) {
    const activeLink = document.querySelector(`nav.top .links a[href="${activeHref}"]`);
    if (activeLink) activeLink.classList.add('cur');
  }

  const linksContainer = document.querySelector('nav.top .links');
  if (linksContainer) {
    // Nach dem statischen "Grundlagen"-Link einfuegen, Reihenfolge erhalten.
    let anchor = linksContainer.querySelector('a[href="/grundlagen.html"]');
    for (const def of injectedLinks) {
      const existing = linksContainer.querySelector(`a[href="${def.href}"]`);
      if (existing) {
        anchor = existing;
        continue;
      }
      const a = document.createElement('a');
      a.href = def.href;
      a.textContent = def.label;
      if (page === def.page) a.classList.add('cur');
      if (anchor) {
        anchor.after(a);
      } else {
        linksContainer.appendChild(a);
      }
      anchor = a;
    }
  }

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.target.isContentEditable) return;
    const href = hotkeys[e.key];
    if (href) window.location.href = href;
  });
  injectLegalFooter();
  initDidaktikMode();
}

// Site-weiter Rechts-Footer: Impressum + Datenschutz auf jeder Seite leicht erreichbar.
function injectLegalFooter() {
  if (document.querySelector('.legal-bar')) return;
  const bar = document.createElement('div');
  bar.className = 'legal-bar';
  bar.innerHTML =
    '<span>© Rho-Labs · Patrick Feix</span>' +
    '<span class="sep">·</span>' +
    '<a href="/impressum.html">Impressum</a>' +
    '<span class="sep">·</span>' +
    '<a href="/datenschutz.html">Datenschutz</a>';
  const footer = document.querySelector('footer.meta');
  const shell = document.querySelector('.shell');
  if (footer) footer.insertAdjacentElement('afterend', bar);
  else if (shell) shell.appendChild(bar);
  else document.body.appendChild(bar);
}
