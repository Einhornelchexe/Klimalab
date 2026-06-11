// Zentraler Didaktik-Modus für die gesamte Site.
// Steuert html[data-didaktik] und einen Umschalter (role=switch) in der
// Navigationsleiste. Keine Abhängigkeiten außerhalb des Moduls.

let mode = 'expert';   // aktueller Modus (Default: Experten)
let listeners = [];    // subscriber list
let mounted = false;   // Guard gegen doppeltes Einhängen

function readStoredMode() {
  try {
    const v = localStorage.getItem('zqs-didaktik');
    if (v === 'expert' || v === 'simple') return v;
  } catch (_) { /* localStorage nicht verfügbar */ }
  return 'expert';
}

function persistMode(m) {
  try { localStorage.setItem('zqs-didaktik', m); } catch (_) {}
}

function updateDocumentAttribute(m) {
  document.documentElement.dataset.didaktik = m;
}

function fireChangeEvent(m) {
  document.dispatchEvent(new CustomEvent('didaktik:change', { detail: { mode: m } }));
}

function notifyListeners(m) {
  listeners.forEach(cb => cb(m));
}

function updateToggleButton(btn, m) {
  const active = m === 'simple';
  btn.setAttribute('aria-checked', String(active));
  btn.setAttribute('aria-label', `Didaktik-Modus: ${active ? 'Einfach erklärt aktiv' : 'Experten'}`);
  btn.textContent = active ? 'Einfach erklärt' : 'Experten';
}

function createToggleButton() {
  const btn = document.createElement('button');
  btn.id = 'didaktik-switch';
  btn.className = 'didaktik-switch';
  btn.setAttribute('role', 'switch');
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    const next = mode === 'simple' ? 'expert' : 'simple';
    setMode(next);
  });
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const next = mode === 'simple' ? 'expert' : 'simple';
      setMode(next);
    }
  });
  updateToggleButton(btn, mode);
  return btn;
}

function mountToggle() {
  if (mounted) return;
  const nav = document.querySelector('nav.top');
  if (!nav) return;
  const links = nav.querySelector('.links');
  const btn = createToggleButton();
  if (links) {
    links.appendChild(btn);
  } else {
    nav.appendChild(btn);
  }
  mounted = true;
}

// === öffentliche API ===

export function initDidaktikMode() {
  mode = readStoredMode();
  updateDocumentAttribute(mode);
  mountToggle();
}

export function getMode() {
  return mode;
}

export function setMode(newMode) {
  if (newMode !== 'expert' && newMode !== 'simple') {
    throw new Error(`Ungültiger Modus: ${newMode}`);
  }
  if (newMode === mode) return;
  mode = newMode;
  persistMode(mode);
  updateDocumentAttribute(mode);
  const btn = document.getElementById('didaktik-switch');
  if (btn) updateToggleButton(btn, mode);
  fireChangeEvent(mode);
  notifyListeners(mode);
}

export function onModeChange(callback) {
  listeners.push(callback);
  return () => {
    listeners = listeners.filter(cb => cb !== callback);
  };
}
