// Device test (M1 in docs/MOBILE-PLAN.md): what a phone or tablet can do with PositionXR, measured in the real app.
// Run on a freshly loaded page, in a desktop browser console or a remote-debugging console for a device:
//   await (0,eval)(await (await fetch('tests/browser/device-test.js')).text())
// or with the "Device test" button of the spike build. Shows the results in a dialog (with a Copy button) and returns
// them; also left in window.DEVICE_TEST. Changes the selected projection while it runs and resets it at the end.
// It never changes grading or imaging code: it only calls the app as a student would (select, adjust, expose).
(async function deviceTest() {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const t0 = performance.now(), out = { when: new Date().toISOString(), app: { version: APP_CONFIG.version, build: APP_CONFIG.build, env: APP_CONFIG.env, platform: PXP.kind } };
  for (let i = 0; i < 300 && !(typeof FIG !== 'undefined' && FIG.ready && XR.ready); i++) await wait(100);
  if (!(FIG.ready && XR.ready)) return { error: 'figure or x-ray engine not ready', xrErr: XR.err };
  const ms = v => Math.round(v * 10) / 10;
  const stats = a => { const s = [...a].sort((x, y) => x - y), q = p => s[Math.min(s.length - 1, Math.floor(p * s.length))]; return { n: s.length, median: ms(q(.5)), p95: ms(q(.95)), max: ms(s[s.length - 1]) }; };
  const mem = () => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null);

  // ---- device
  out.device = { ua: navigator.userAgent, dpr: devicePixelRatio, screen: [screen.width, screen.height], viewport: [innerWidth, innerHeight],
    cores: navigator.hardwareConcurrency || null, memoryGB: navigator.deviceMemory || null };

  // ---- WebGL capabilities (a separate small context, released afterwards)
  {
    const c = document.createElement('canvas'), gl = c.getContext('webgl2');
    const w = { webgl2: !!gl };
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      w.renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      w.vendor = dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
      w.maxTexture = gl.getParameter(gl.MAX_TEXTURE_SIZE); w.maxRenderbuffer = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
      w.maxSamples = gl.getParameter(gl.MAX_SAMPLES);
      w.ext = ['EXT_color_buffer_half_float', 'EXT_color_buffer_float', 'OES_texture_float_linear', 'EXT_float_blend']
        .filter(e => gl.getSupportedExtensions().includes(e));
      const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
    }
    out.webgl = w;
  }

  // ---- the x-ray renderer's path: render to a half-float target and read it back (xray-render.js does this)
  {
    const R = FIG.r, rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false });
    const r = { ok: false };
    try {
      R.setRenderTarget(rt); R.setClearColor(new THREE.Color(0.25, 0.5, 0.75), 1); R.clear();   // alpha 1: three.js premultiplies the clear colour
      const buf = new Uint16Array(8 * 8 * 4); R.readRenderTargetPixels(rt, 0, 0, 8, 8, buf);
      const hf = h => { const e = (h >> 10) & 31, f = h & 1023; return e === 0 ? (f / 1024) * Math.pow(2, -14) : (h & 0x8000 ? -1 : 1) * Math.pow(2, e - 15) * (1 + f / 1024); };
      r.read = [hf(buf[0]), hf(buf[1]), hf(buf[2]), hf(buf[3])].map(v => Math.round(v * 1000) / 1000);
      r.ok = Math.abs(r.read[0] - .25) < .01 && Math.abs(r.read[1] - .5) < .01 && Math.abs(r.read[2] - .75) < .01 && Math.abs(r.read[3] - 1) < .01;
      const g = R.getContext(); r.glError = g.getError();
    } catch (e) { r.error = String(e && e.message || e); }
    R.setRenderTarget(null); R.setClearColor(0x000000, 0); rt.dispose();
    out.halfFloatReadback = r;
  }

  // ---- loading (from the page's own timing)
  {
    const nav = performance.getEntriesByType('navigation')[0], res = performance.getEntriesByType('resource');
    const end = n => { const e = res.find(x => x.name.includes(n)); return e ? ms(e.responseEnd) : null; };
    out.load = { domContentLoaded: nav ? ms(nav.domContentLoadedEventEnd) : null, loadEvent: nav ? ms(nav.loadEventEnd) : null,
      patientModel: end('patient.glb'), skeleton: end('skeleton.bin') };
  }

  const pick = k => { const s = $('pj'); s.value = k; s.dispatchEvent(new Event('change')); };
  const heap0 = mem();

  // ---- pose solving: first solve of lower-limb poses (cache cleared), then a cached repeat
  {
    const r = {};
    for (const k of ['kneeLat', 'kneeAP', 'ankleAP', 'footOB']) {
      if (typeof BODY !== 'undefined') BODY.cache.clear();
      let a = performance.now(); pick(k); const first = performance.now() - a;
      a = performance.now(); changed(); const again = performance.now() - a;
      r[k] = { first: ms(first), cached: ms(again) };
    }
    out.poseSolve = r;
  }

  // ---- equipment drag: move the CR a little every frame for 90 frames, as a drag does (changed() + room render)
  {
    pick('kneeAP'); await wait(300);
    const work = [], gaps = []; let last = performance.now();
    await new Promise(done => { let n = 0; const step = now => {
      gaps.push(now - last); last = now;
      const a = performance.now(); st.cr.x += (n % 30 < 15 ? 2 : -2); changed(); work.push(performance.now() - a);
      if (++n < 90) requestAnimationFrame(step); else done(); };
      requestAnimationFrame(step); });
    gaps.shift();
    out.drag = { workPerFrame: stats(work), frameInterval: stats(gaps), fpsMedian: ms(1000 / stats(gaps).median) };
  }

  // ---- exposures: 50 across 10 projections; time, image check, memory growth
  {
    const keys = ['handPA', 'wristPA', 'elbowLat', 'shAP', 'footAP', 'ankleMo', 'kneeLat', 'chestPA', 'spLLat', 'skCaldwell'];
    const times = [], means = {};
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const cx = cv.getContext('2d', { willReadFrequently: true });
    const meanOf = src => new Promise(res => { const im = new Image(); im.onload = () => { cx.clearRect(0, 0, 32, 32); cx.drawImage(im, 0, 0, 32, 32); const d = cx.getImageData(0, 0, 32, 32).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i]; res(Math.round(s / (d.length / 4) * 10) / 10); }; im.onerror = () => res(null); im.src = src; });
    for (let round = 0; round < 5; round++) for (const k of keys) {
      pick(k); $('idl').click();
      const a = performance.now(); expose(); times.push(performance.now() - a);
      if (round === 0) { const href = $('xr').querySelector('image')?.getAttribute('href'); means[k] = href ? await meanOf(href) : null; }
      await wait(0);
    }
    out.exposure = { time: stats(times), imageMean: means, jsHeapMB: { before: heap0, after: mem() } };
  }

  pick('handPA'); clearOut(); document.body.classList.remove('film-open');
  out.totalSeconds = ms((performance.now() - t0) / 1000);
  window.DEVICE_TEST = out;

  // ---- results dialog
  const text = JSON.stringify(out, null, 2), dlg = document.createElement('dialog');
  dlg.className = 'pxd'; dlg.style.width = 'min(640px,94vw)';
  dlg.innerHTML = '<div class="pxb"><h2>Device test results</h2><p class="small">Copy these and send them back for the M1 report.</p>'
    + '<pre style="max-height:55vh;overflow:auto;font-size:11px;white-space:pre-wrap;background:var(--sunk);padding:8px;border-radius:8px"></pre>'
    + '<div class="row"><button type="button" data-a="copy">Copy</button><button type="button" class="main" data-a="close">Close</button></div></div>';
  dlg.querySelector('pre').textContent = text;
  dlg.onclick = async e => { const a = e.target.dataset && e.target.dataset.a; if (a === 'close') { dlg.close(); dlg.remove(); }
    if (a === 'copy') { try { await navigator.clipboard.writeText(text); e.target.textContent = 'Copied'; } catch { const r = document.createRange(); r.selectNodeContents(dlg.querySelector('pre')); getSelection().removeAllRanges(); getSelection().addRange(r); e.target.textContent = 'Selected: copy it'; } } };
  document.body.appendChild(dlg); dlg.showModal();
  return out;
})();
