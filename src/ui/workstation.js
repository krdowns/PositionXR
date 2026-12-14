// src/ui/workstation.js
// Workstation shell (Phase 4 interface): light/dark theme and the Learning-mode live guidance.
// Loaded after the controls and the exam module; uses STORE, APP_CONFIG, check(), PJ, st, PXE.

/* ===== theme: dark by default (a darkened reading room), light on request; remembered on this device */
const THEME = {
  key: APP_CONFIG.storagePrefix + 'theme_v1',
  icons: {
    dark: '<circle cx="8" cy="8" r="3"/><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6L13 13M3 13l1.4-1.4M11.6 4.4L13 3"/>',
    light: '<path d="M13 9.5A5.5 5.5 0 1 1 6.5 3a4.5 4.5 0 0 0 6.5 6.5z"/>'
  },
  apply(t) {
    const light = t === 'light';
    if (light) document.documentElement.setAttribute('data-theme', 'light'); else document.documentElement.removeAttribute('data-theme');
    const b = $('themeBtn');
    if (b) {
      b.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
      b.querySelector('svg').innerHTML = this.icons[light ? 'light' : 'dark'];
    }
  },
  init() {
    this.apply(STORE.readJSON(this.key, 'dark'));
    $('themeBtn').onclick = () => {
      const t = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      STORE.writeJSON(this.key, t); this.apply(t);
    };
  }
};
THEME.init();

/* ===== live guidance: in Learning mode the positioning criteria are checked as the student works.
   Same check() as the evaluation after the exposure (positioning only; exposure quality is judged after the exposure).
   Hidden in the practical exam. Debounced, because check() poses the figure to find the anatomical target. */
const GUIDE = { timer: 0, word: ['Adjust', 'Close', 'Good'], cls: ['r', 'y', 'g'] };
function guideRender() {
  const el = $('guide');
  if (!el) return;
  if (typeof PXE !== 'undefined' && PXE.on) { el.hidden = true; return; }
  let rows;
  try { rows = check(); } catch (e) { el.hidden = true; return; }
  if (!rows || !rows.length) { el.hidden = true; return; }
  el.hidden = false;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const bad = rows.filter(r => r[0] < 2), next = bad.find(r => r[0] === 0) || bad[0];
  el.innerHTML = `<div class="guide-h"><h2>Live guidance</h2><span>${bad.length ? bad.length + ' to adjust' : 'All criteria met'}</span></div>`
    + '<ul>' + rows.map(r => `<li title="${esc(r[2])}"><i class="${GUIDE.cls[r[0]] || 'r'}"></i><b>${esc(r[1])}</b><span>${GUIDE.word[r[0]] || ''}</span></li>`).join('') + '</ul>'
    + (next ? `<p class="gtip"><b>${esc(next[1])}:</b> ${esc(next[3] || next[2])}</p>` : '');
}
function guideUpdate() { clearTimeout(GUIDE.timer); GUIDE.timer = setTimeout(guideRender, 120); }
