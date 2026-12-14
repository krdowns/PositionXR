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
function guideUpdate() { clearTimeout(GUIDE.timer); GUIDE.timer = setTimeout(guideRender, 120); if (typeof PHONE !== "undefined") PHONE.title(); }

/* ===== phone (< 600 px): bottom navigation (Room / Exams / Images / Progress), the Adjust sheet and -/+ steppers.
   The room is the home view; Adjust shrinks it and shows the control groups under it; Exams shows the exam picker,
   technique and mode, moved out of the top bar while the screen is narrow (the elements keep their ids and handlers). */
const PHONE = {
  mq: matchMedia('(max-width:599px)'),
  moved: [],
  init() {
    const cl = document.body.classList;
    // steppers beside every slider in the settings panel (shown on phones only, by CSS)
    document.querySelectorAll('.props input[type=range]').forEach(r => {
      const box = document.createElement('span'); box.className = 'stp';
      const name = ((r.closest('label') || {}).textContent || '').trim().split(/\s{2,}|\d/)[0].trim() || 'value';
      const mk = (sign, txt) => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = txt;
        b.setAttribute('aria-label', (sign < 0 ? 'Decrease ' : 'Increase ') + name);
        let hold = 0, rep = 0;
        const step = () => {
          const st = +(r.step || 1), v = Math.min(+r.max, Math.max(+r.min, +r.value + sign * st));
          if (v === +r.value) return; r.value = v; r.dispatchEvent(new Event('input', { bubbles: true }));
        };
        const stop = () => { clearTimeout(hold); clearInterval(rep); };
        b.addEventListener('pointerdown', e => { e.preventDefault(); step(); hold = setTimeout(() => { rep = setInterval(step, 70); }, 400); });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => b.addEventListener(t, stop));
        b.addEventListener('click', e => { if (e.detail === 0) step(); });   // keyboard
        return b;
      };
      r.before(box); box.append(mk(-1, '−'), r, mk(1, '+'));
    });
    $('phNav').onclick = e => { const b = e.target.closest('button'); if (b) this.view(b.dataset.v); };
    $('phAdjust').onclick = () => { const on = !cl.contains('ph-adjust'); this.view('room'); cl.toggle('ph-adjust', on); this.sync(); };
    $('phIdeal').onclick = () => $('idl').click();
    $('phReset').onclick = () => $('rst').click();
    new MutationObserver(() => this.sync()).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    this.mq.addEventListener('change', () => this.place());
    this.place(); this.title();
  },
  view(v) {
    const cl = document.body.classList;
    if (v === 'progress') { if (typeof openHx === 'function') openHx(); return; }
    cl.toggle('view-exams', v === 'exams');
    cl.toggle('film-open', v === 'images');
    if (v !== 'room') cl.remove('ph-adjust');
    this.sync();
  },
  sync() {
    const cl = document.body.classList;
    if (cl.contains('film-open') && cl.contains('view-exams')) { cl.remove('view-exams'); return; }   // the observer calls sync again
    const cur = cl.contains('film-open') ? 'images' : cl.contains('view-exams') ? 'exams' : 'room';
    document.querySelectorAll('#phNav button').forEach(b => { if (b.dataset.v === cur) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    const a = $('phAdjust'), on = cl.contains('ph-adjust');
    a.setAttribute('aria-expanded', String(on)); a.textContent = on ? 'Done' : 'Adjust';
    this.title();
  },
  // move the exam picker, technique and mode switch into the Exams view on phones, back to the top bar otherwise
  place() {
    const slot = $('phExamSlot'), els = [document.querySelector('.hdr-r .seg'), document.querySelector('.exam-bar'), $('techBar')];
    if (this.mq.matches) {
      els.forEach(el => { if (el.parentNode === slot) return; const mark = document.createComment('ph'); el.before(mark); this.moved.push([el, mark]); slot.append(el); });
    } else {
      this.moved.forEach(([el, mark]) => { mark.replaceWith(el); }); this.moved = [];
      document.body.classList.remove('view-exams', 'ph-adjust');
    }
    this.sync();
  },
  title() {
    const pj = $('pj'), o = pj && pj.options[pj.selectedIndex], exam = typeof PXE !== 'undefined' && PXE.on;
    const t = $('ptech'), tech = !$('techBar').hidden && t && t.options[t.selectedIndex];
    $('phExam').textContent = exam ? 'Practical exam' : (o ? o.textContent : '');
    $('phSub').textContent = exam ? (PXE.cur ? 'Task in the band below' : 'Start a task in the band below') : (tech ? tech.textContent : 'Learning mode');
  }
};
PHONE.init();
