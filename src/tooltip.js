import { getEntry } from './glossary.js';

let popover = null;
let openTrigger = null;
const initializedRoots = new WeakSet();
let globalEventsBound = false;

function createPopoverIfNeeded() {
  if (popover) return popover;
  const el = document.createElement('div');
  el.className = 'gloss-popover';
  el.id = 'gloss-popover';
  el.setAttribute('role', 'tooltip');
  el.setAttribute('data-open', 'false');
  el.innerHTML = `
    <button type="button" class="gp-close" aria-label="Schliessen">×</button>
    <p class="gp-term"></p>
    <p class="gp-kurz expert-only"></p>
    <p class="gp-kurz simple-only"></p>
    <p class="gp-formel"></p>
    <a class="gp-more">mehr im Glossar</a>
  `;
  el.querySelector('.gp-close').addEventListener('click', closePopover);
  document.body.appendChild(el);
  popover = el;
  return el;
}

function closePopover(focusTrigger = true) {
  if (!popover || !openTrigger) return;
  popover.setAttribute('data-open', 'false');
  openTrigger.setAttribute('aria-expanded', 'false');
  openTrigger.removeAttribute('aria-controls');
  if (focusTrigger) openTrigger.focus();
  openTrigger = null;
}

function positionPopover(pop, trigger) {
  // Temporär sichtbar, aber versteckt fuer Messung
  pop.style.visibility = 'hidden';
  pop.setAttribute('data-open', 'true');
  // Reflow erzwingen, damit Abmessungen stimmen
  pop.offsetHeight;
  const popBCR = pop.getBoundingClientRect();
  const trigBCR = trigger.getBoundingClientRect();
  const gap = 8;
  const viewW = window.innerWidth;
  const viewH = window.innerHeight;
  let left = trigBCR.left;
  let top = trigBCR.bottom + gap;
  // Vertikale Kollisionspruefung
  if (top + popBCR.height > viewH - gap) {
    top = trigBCR.top - popBCR.height - gap;
    if (top < gap) {
      top = Math.max(gap, viewH - popBCR.height - gap);
    }
  }
  // Horizontale Kollision
  if (left + popBCR.width > viewW - gap) {
    left = Math.max(gap, viewW - popBCR.width - gap);
  }
  if (left < gap) left = gap;
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
  // Sichtbarkeit wiederherstellen
  pop.style.visibility = '';
}

function openPopover(trigger) {
  const termId = trigger.getAttribute('data-term');
  if (!termId) return;
  const entry = getEntry(termId);
  const pop = createPopoverIfNeeded();
  const termEl = pop.querySelector('.gp-term');
  const kurzExpertEl = pop.querySelector('.gp-kurz.expert-only');
  const kurzSimpleEl = pop.querySelector('.gp-kurz.simple-only');
  const formelEl = pop.querySelector('.gp-formel');
  const moreEl = pop.querySelector('.gp-more');
  if (entry) {
    termEl.textContent = entry.term || '';
    kurzExpertEl.textContent = entry.kurz || '';
    kurzSimpleEl.textContent = entry.kurzSimple || entry.kurz || '';
    if (entry.formel) {
      formelEl.textContent = entry.formel;
      formelEl.style.display = '';
    } else {
      formelEl.textContent = '';
      formelEl.style.display = 'none';
    }
    moreEl.setAttribute('href', `/glossar.html#${entry.id}`);
  } else {
    termEl.textContent = 'Unbekannter Begriff';
    kurzExpertEl.textContent = '';
    kurzSimpleEl.textContent = '';
    formelEl.textContent = '';
    formelEl.style.display = 'none';
    moreEl.removeAttribute('href');
  }
  positionPopover(pop, trigger);
  // Vorherigen Trigger deaktivieren
  if (openTrigger && openTrigger !== trigger) {
    openTrigger.setAttribute('aria-expanded', 'false');
  }
  trigger.setAttribute('aria-expanded', 'true');
  trigger.setAttribute('aria-controls', 'gloss-popover');
  openTrigger = trigger;
  pop.setAttribute('data-open', 'true');
}

function handleEvent(e) {
  if (e.type === 'keydown') {
    if (e.key === 'Escape') {
      if (openTrigger) {
        closePopover();
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }
    const trigger = e.target.closest('.gloss-trigger');
    if (trigger && (e.key === 'Enter' || e.key === ' ')) {
      if (e.repeat) return;
      e.preventDefault(); // Verhindert nativen Klick und Scrollen
      if (openTrigger === trigger) {
        closePopover();
      } else {
        if (openTrigger) closePopover(false);
        openPopover(trigger);
      }
    }
    return;
  }
  if (e.type === 'click') {
    const trigger = e.target.closest('.gloss-trigger');
    if (trigger) {
      if (openTrigger === trigger) {
        closePopover();
      } else {
        if (openTrigger) closePopover(false);
        openPopover(trigger);
      }
      return;
    }
    // Klick ausserhalb des Popovers schliesst
    if (openTrigger && popover && !popover.contains(e.target)) {
      closePopover();
    }
  }
}

function bindGlobalCloseListeners() {
  window.addEventListener('scroll', () => {
    if (openTrigger) closePopover();
  }, { capture: true, passive: true });
  window.addEventListener('resize', () => {
    if (openTrigger) closePopover();
  });
}

export function initTooltips(root = document) {
  if (initializedRoots.has(root)) return;
  initializedRoots.add(root);
  root.addEventListener('click', handleEvent);
  root.addEventListener('keydown', handleEvent);
  if (!globalEventsBound) {
    bindGlobalCloseListeners();
    globalEventsBound = true;
  }
}
