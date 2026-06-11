// glossary-linker.js
// Automatische Verlinkung von Fachbegriffen im Fliesstext.
// Erzeugt <button class="gloss-trigger" data-term="id">Oberflaeche</button>.
// Idempotent, nur erste Vorkommnis pro Textknoten, laengste Oberflaeche zuerst.

import { LINKABLE } from './glossary.js';

// Oberflaechen nach Laenge absteigend sortieren
const SORTED = [...LINKABLE].sort((a, b) => b.surface.length - a.surface.length || a.id.localeCompare(b.id));

// Zeichen, die als Teil eines Tokens (Wortes) gelten – Buchstaben, Ziffern, Bindestrich
const TOKEN_PAT = /[a-zA-ZäöüßÄÖÜ0-9-]/;

function isTokenChar(ch) {
  return ch && TOKEN_PAT.test(ch);
}

// Elemente, deren Inhalt *nicht* verlinkt werden darf
const SKIP_TAGS = new Set([
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'CODE', 'PRE', 'A', 'BUTTON', 'NAV', 'SVG', 'LABEL', 'SCRIPT', 'STYLE'
]);

function isSkipped(el) {
  if (!el || el.nodeType !== 1) return false; // kein Element
  if (SKIP_TAGS.has(el.tagName)) return true;
  if (el.classList.contains('gloss-trigger') || el.classList.contains('glossary')) return true;
  if (el.hasAttribute('data-no-glossary')) return true;
  return false;
}

/**
 * Ersetzt im Container rootEl die jeweils erste Fundstelle jedes
 * Textknotens durch einen Glossar-Trigger.
 * @param {Element} rootEl
 */
export function linkGlossaryTerms(rootEl) {
  if (!rootEl || !(rootEl instanceof Node)) return;

  // TreeWalker, der Skip-Elemente auslaeuft
  const walker = document.createTreeWalker(
    rootEl,
    NodeFilter.SHOW_ALL,
    {
      acceptNode: (node) => {
        if (node === rootEl) return NodeFilter.FILTER_ACCEPT;
        if (node.nodeType === Node.ELEMENT_NODE) {
          return isSkipped(node) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
        }
        if (node.nodeType === Node.TEXT_NODE) {
          return NodeFilter.FILTER_ACCEPT;
        }
        return NodeFilter.FILTER_REJECT; // Kommentare etc. ueberspringen
      }
    }
  );

  // 1. Sammeln aller erlaubten Textknoten
  const nodes = [];
  let cur;
  while ((cur = walker.nextNode())) {
    if (cur !== rootEl && cur.nodeType === Node.TEXT_NODE && cur.parentNode) {
      nodes.push(cur);
    }
  }

  // 2. Jeden Textknoten genau einmal bearbeiten
  for (const textNode of nodes) {
    // Textknoten koennte durch vorherige Bearbeitung entfernt worden sein
    if (!textNode.parentNode) continue;

    const text = textNode.nodeValue;
    if (!text) continue;

    // Suche die frueheste (Index) passende Oberflaeche
    let bestIdx = Infinity;
    let bestEntry = null;

    for (const entry of SORTED) {
      const sf = entry.surface;
      let idx = 0;
      while (true) {
        idx = text.indexOf(sf, idx);
        if (idx === -1) break;

        // Wortgrenzen pruefen (Bindestrich ist Teil des Tokens)
        const beforeOk = (idx === 0) ? true : !isTokenChar(text[idx - 1]);
        const afterOk = (idx + sf.length >= text.length) ? true : !isTokenChar(text[idx + sf.length]);

        if (beforeOk && afterOk) {
          if (idx < bestIdx) {
            bestIdx = idx;
            bestEntry = entry;
          }
          break; // erstes Vorkommnis dieser Oberflaeche – naechste Oberflaeche
        }
        idx += 1; // naechste moegliche Startposition
      }
      // Kann nicht frueher als 0 werden
      if (bestIdx === 0) break;
    }

    if (!bestEntry) continue;

    // 3. Fundstelle durch Button ersetzen
    const parent = textNode.parentNode;
    const idx = bestIdx;
    const sf = bestEntry.surface;

    const tail = textNode.splitText(idx);
    const after = tail.splitText(sf.length);
    parent.removeChild(tail);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gloss-trigger';
    btn.setAttribute('data-term', bestEntry.id);
    btn.textContent = sf;

    parent.insertBefore(btn, after);
  }
}
