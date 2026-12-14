// Browser regression sweep. Run on a freshly loaded PositionXR page:
//   window.SWEEP_OPTS = { save: 'name' }  or  { compare: 'name' };   (optional)
//   await (0,eval)(await (await fetch('/tests/browser/regression-sweep.js')).text())
// The result is also left in window.SWEEP_RESULT (useful when a console or tool times out on a long run).
//
// Math.random is seeded during the sweep so the x-ray noise is reproducible.
// Each projection runs twice: "Show ideal" (must grade green) and a fixed set of deliberate errors
// (CR moved, angle off, SID off, rotation, tighter collimation).
// Returns:
//   fingerprint         hash over grading AND exact x-ray pixels
//   gradingFingerprint  hash over verdicts and every criterion row only; must not change unless grading changes
//   compare             grading differences, plus image differences at FULL resolution for every radiograph (ideal,
//                       errors) and table view; thumbnails (48x48) are kept as a quick summary
// save:    writes tests/browser/baselines/<name>.json (grading + thumbnails, tracked in git) and full-resolution PNGs
//          to tests/browser/baselines/<name>/ (git-ignored; large)
// compare: writes the changed images to tests/browser/baselines/<name>/_current/ and a report to
//          tests/browser/baselines/<name>/_report.json; inspect them at /tests/browser/image-diff.html?b=<name>
(async function regressionSweep() {
  const opts = window.SWEEP_OPTS || {};
  window.SWEEP_RESULT = null;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // FIG and XR are top-level consts of classic scripts: global, but not properties of window
  for (let i = 0; i < 200 && !(typeof FIG !== 'undefined' && FIG.ready && XR.ready); i++) await wait(100);
  if (!(FIG.ready && XR.ready)) return { error: 'figure or x-ray engine not ready', fig: FIG.ready, xr: XR.ready, err: XR.err };
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
  const rows = () => check().map(r => r[0] + ':' + r[1] + ':' + r[2]).join('\n');
  const N = 48, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  // onload, not decode(): decode() can stay pending in a page that is not being painted (a hidden preview pane)
  const load = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('image failed to load: ' + String(src).slice(0, 80))); im.src = src; });
  const thumb = async url => {
    if (!url) return null;
    const im = await load(url);
    cx.fillStyle = '#000'; cx.fillRect(0, 0, N, N); cx.drawImage(im, 0, 0, N, N);
    const d = cx.getImageData(0, 0, N, N).data, g = new Uint8Array(N * N);
    for (let i = 0; i < g.length; i++) g[i] = Math.round((d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3 * d[i * 4 + 3] / 255);
    return btoa(String.fromCharCode(...g));
  };
  // full-resolution luminance (alpha-weighted, on black) of an image
  const pixels = async src => {
    const im = await load(src), c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data, g = new Uint8Array(c.width * c.height);
    for (let i = 0; i < g.length; i++) g[i] = Math.round((d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3);
    return { w: c.width, h: c.height, g };
  };
  const CHANGED = 16;   // a pixel counts as changed when it differs by more than 16/255
  const fullDiff = (a, b) => {
    if (a.w !== b.w || a.h !== b.h) return { sizeChanged: `${b.w}x${b.h} -> ${a.w}x${a.h}`, flagged: true };
    let s = 0, m = 0, n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let i = 0; i < a.g.length; i++) { const d = Math.abs(a.g[i] - b.g[i]); s += d; if (d > m) m = d; if (d > CHANGED) { n++; const x = i % a.w, y = (i / a.w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    const changedPct = n / a.g.length * 100;
    return { mean: +(s / a.g.length).toFixed(3), max: m, changedPct: +changedPct.toFixed(3), bbox: n ? [x0, y0, x1, y1] : null, flagged: n > 0 };
  };
  const post = async (path, body) => (await fetch('/__test/save/' + path, { method: 'POST', body })).ok;
  const blobOf = async url => (await fetch(url)).blob();
  const xrUrl = () => $('xr').querySelector('image')?.getAttribute('href') || null;
  const TYPES = ['xrIdeal', 'xrErrs', 'table'];

  const realRandom = Math.random;
  let seed = 12345; Math.random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const results = {}, images = {}, full = {}, saveFails = [];
  const t0 = performance.now();
  try {
    for (const k of Object.keys(PJ)) {
      const sel = $('pj'); sel.value = k; sel.onchange({ target: sel });
      $('idl').click(); seed = 777; expose();
      const u1 = xrUrl(), table = typeof figImg === 'function' ? figImg() : null;
      const ideal = { verdict: $('res').querySelector('.verdict')?.textContent || '', checks: hash(rows()), img: hash(u1 || 'none') };
      st.cr.x += 18; st.cr.y -= 11; st.ang += 7; st.sid += 6; st.obl += 9; st.rot += 4; st.cw = Math.max(2, st.cw - 3); changed();
      seed = 778; expose();
      const u2 = xrUrl();
      const errs = { verdict: $('res').querySelector('.verdict')?.textContent || '', checks: hash(rows()) };
      results[k] = { ideal, errs };
      const urls = { xrIdeal: u1, xrErrs: u2, table };
      images[k] = { xrIdeal: await thumb(u1), xrErrs: await thumb(u2), table: await thumb(table) };
      for (const t of TYPES) {
        const url = urls[t]; if (!url) continue;
        if (opts.save && !(await post(`${opts.save}/${k}.${t}.png`, await blobOf(url)))) saveFails.push(k + '.' + t);
        if (opts.compare) {
          let base = null; try { base = await pixels(`/tests/browser/baselines/${opts.compare}/${k}.${t}.png?${Date.now()}`); } catch { /* no full-resolution baseline */ }
          if (!base) { full[k + '.' + t] = { missingBaseline: true }; continue; }
          const d = fullDiff(await pixels(url), base); full[k + '.' + t] = d;
          if (d.flagged) await post(`${opts.compare}/_current/${k}.${t}.png`, await blobOf(url));
        }
      }
    }
  } finally { Math.random = realRandom; }
  const grading = Object.fromEntries(Object.entries(results).map(([k, v]) => [k, [v.ideal.verdict, v.ideal.checks, v.errs.verdict, v.errs.checks]]));
  const out = {
    projections: Object.keys(results).length, ms: Math.round(performance.now() - t0),
    three: THREE.REVISION, fingerprint: hash(JSON.stringify(results)), gradingFingerprint: hash(JSON.stringify(grading)),
    notGreen: Object.entries(results).filter(([, v]) => !/accepted/i.test(v.ideal.verdict)).map(([k]) => k),
  };

  if (opts.compare) {
    const base = await (await fetch(`/tests/browser/baselines/${opts.compare}.json`, { cache: 'no-store' })).json();
    const dec = s => s ? Uint8Array.from(atob(s), c => c.charCodeAt(0)) : null;
    const diff = (a, b) => { if (!a || !b) return null; let s = 0, m = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); s += d; if (d > m) m = d; } return { mean: +(s / a.length).toFixed(2), max: m }; };
    const gradingChanged = Object.keys(grading).filter(k => JSON.stringify(grading[k]) !== JSON.stringify(base.grading[k]));
    const img = {};
    for (const k of Object.keys(images)) for (const t of TYPES) img[k + '.' + t] = diff(dec(images[k][t]), dec(base.images[k]?.[t]));
    const worst = Object.entries(img).filter(([, v]) => v).sort((a, b) => b[1].mean - a[1].mean);
    const by = t => { const v = worst.filter(([k]) => k.endsWith('.' + t)).map(([, d]) => d.mean); return v.length ? { avg: +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2), max: v[0] } : null; };
    const flagged = Object.entries(full).filter(([, d]) => d.flagged).sort((a, b) => (b[1].changedPct ?? 100) - (a[1].changedPct ?? 100));
    const missing = Object.entries(full).filter(([, d]) => d.missingBaseline).map(([k]) => k);
    out.compare = { baseline: opts.compare, baselineThree: base.three, gradingIdentical: gradingChanged.length === 0, gradingChanged,
      fullResolution: { compared: Object.keys(full).length - missing.length, changedImages: flagged.length, missingBaseline: missing.length,
        worst: flagged.slice(0, 10).map(([k, d]) => d.sizeChanged ? `${k}: size ${d.sizeChanged}` : `${k}: ${d.changedPct}% of pixels changed (>${CHANGED}/255), mean ${d.mean}, max ${d.max}`) },
      thumbnailMeanDiff: { xrIdeal: by('xrIdeal'), xrErrs: by('xrErrs'), table: by('table') },
      viewer: flagged.length ? `/tests/browser/image-diff.html?b=${opts.compare}` : null };
    await post(`${opts.compare}/_report.json`, JSON.stringify({ created: new Date().toISOString(), baseline: opts.compare, baselineThree: base.three, three: THREE.REVISION,
      threshold: CHANGED, gradingChanged, images: Object.fromEntries(Object.entries(full).map(([k, d]) => [k, d])) }));
  }
  if (opts.save) {
    const r = await post(`${opts.save}.json`, JSON.stringify({ three: THREE.REVISION, created: new Date().toISOString(), gradingFingerprint: out.gradingFingerprint, grading, images }));
    out.saved = r && !saveFails.length ? opts.save : 'save failed: ' + (r ? saveFails.slice(0, 5).join(', ') : 'json');
  }
  window.SWEEP_RESULT = out;
  return out;
})();
