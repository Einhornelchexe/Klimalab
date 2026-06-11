/*
 * Plot-Zoom – adds an expand button to every chart on the site and opens
 * a centered modal overlay (lightbox) with the enlarged plot.
 * Self-initialises on script load. Dependency-free ES module.
 */
let initialized = false;
let observer = null;
let debounceTimer = null;

function init() {
  if (initialized) return;
  initialized = true;
  scan();
  if (observer) observer.disconnect();
  observer = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(scan, 150);
  });
  observer.observe(document.body, { childList: true, subtree: true });
  document.addEventListener('click', handleClick);
  document.addEventListener('keydown', handleKeydown);
}

function scan() {
  // ---------- SVG plots ----------
  document.querySelectorAll('svg').forEach(svg => {
    if (svg.dataset.pz === '1') return;
    if (svg.closest('.plot-zoom-overlay')) return;
    if (svg.id === 'flow' || svg.classList.contains('flow')) return;
    const vb = svg.getAttribute('viewBox');
    if (!vb) return;
    const parts = vb.trim().split(/\s+/);
    if (parts.length < 3) return;
    const w = parseFloat(parts[2]);
    if (isNaN(w) || w < 280) return;
    addButton(svg);
  });

  // ---------- Image plots ----------
  document.querySelectorAll('img').forEach(img => {
    if (img.dataset.pz === '1') return;
    if (!img.src.includes('/figures/')) return;
    addButton(img);
  });
}

function addButton(plot) {
  plot.dataset.pz = '1';
  const anchor = plot.closest('.plotwrap, .ph, .panel, .sens-block, .diag-card, .rank, figure') || plot.parentElement;
  if (!anchor) return;
  if (getComputedStyle(anchor).position === 'static') {
    anchor.style.position = 'relative';
  }
  const btn = document.createElement('button');
  btn.className = 'plot-zoom-btn';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Vergrößern');
  btn.title = 'Vergrößern';
  btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>';
  btn._pzTarget = plot;
  anchor.appendChild(btn);
}

function handleClick(e) {
  const btn = e.target.closest('.plot-zoom-btn');
  if (btn && btn._pzTarget) {
    e.preventDefault();
    openModal(btn._pzTarget);
    return;
  }
  // close via the × button (or its inner icon)
  const closeBtn = e.target.closest('.plot-zoom-close');
  if (closeBtn) {
    e.preventDefault();
    const ov = closeBtn.closest('.plot-zoom-overlay');
    if (ov) closeModal(ov);
    return;
  }
  // close overlay if clicking the backdrop
  const overlay = e.target.closest('.plot-zoom-overlay');
  if (overlay && e.target === overlay) {
    closeModal(overlay);
  }
}

function handleKeydown(e) {
  if (e.key === 'Escape' || e.key === 'Esc') {
    const overlays = document.querySelectorAll('.plot-zoom-overlay');
    if (overlays.length > 0) {
      closeModal(overlays[overlays.length - 1]);
    }
  }
}

function openModal(plot) {
  // remove any existing overlays
  document.querySelectorAll('.plot-zoom-overlay').forEach(ov => ov.remove());
  document.body.style.overflow = 'hidden';

  const overlay = document.createElement('div');
  overlay.className = 'plot-zoom-overlay';

  const box = document.createElement('div');
  box.className = 'plot-zoom-box';

  const closeBtn = document.createElement('button');
  closeBtn.className = 'plot-zoom-close';
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Schließen');
  closeBtn.title = 'Schließen';
  closeBtn.textContent = '\u00d7';  // ×

  const stage = document.createElement('div');
  stage.className = 'plot-zoom-stage';

  // Clone or create the enlarged plot
  if (plot.tagName.toLowerCase() === 'svg') {
    const clone = plot.cloneNode(true);
    clone.removeAttribute('width');
    clone.removeAttribute('height');
    clone.removeAttribute('id');
    clone.style.width = '100%';
    clone.style.height = 'auto';
    clone.style.maxHeight = '80vh';
    stage.appendChild(clone);
  } else if (plot.tagName.toLowerCase() === 'img') {
    const im = new Image();
    im.src = plot.src;
    im.alt = plot.alt || '';
    im.style.width = '100%';
    im.style.maxHeight = '80vh';
    im.style.objectFit = 'contain';
    stage.appendChild(im);
  }

  const caption = document.createElement('div');
  caption.className = 'plot-zoom-cap';
  let captionText = '';
  const plotwrap = plot.closest('.plotwrap');
  if (plotwrap) {
    const next = plotwrap.nextElementSibling;
    if (next && next.classList.contains('plot-cap')) {
      captionText = next.textContent;
    }
  }
  if (!captionText) {
    const section = plot.closest('section,.panel,.sens-block,.diag-card');
    if (section) {
      const cap = section.querySelector('.plot-cap, .h, .k');
      if (cap) captionText = cap.textContent;
    }
  }
  caption.textContent = captionText || '';

  box.appendChild(closeBtn);
  box.appendChild(stage);
  box.appendChild(caption);
  overlay.appendChild(box);
  document.body.appendChild(overlay);
}

function closeModal(overlay) {
  if (!overlay) return;
  overlay.remove();
  if (!document.querySelector('.plot-zoom-overlay')) {
    document.body.style.overflow = '';
  }
}

/* ---------- auto-init ---------- */
if (document.readyState !== 'loading') {
  init();
} else {
  document.addEventListener('DOMContentLoaded', init);
}

export function initPlotZoom() {
  init();
  scan();
}
