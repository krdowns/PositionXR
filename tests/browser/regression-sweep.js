// Browser regression sweep. Run on a loaded PositionXR page (original or current build):
//   window.SWEEP_OPTS = { save: 'name', compare: 'name' };   // both optional
//   await (0,eval)(await (await fetch('/tests/browser/regression-sweep.js')).text())
// Math.random is seeded during the sweep so the x-ray noise is reproducible.
// Each projection runs twice: "Show ideal" (must grade green) and a fixed set of deliberate errors
// (CR moved, angle off, SID off, rotation, tighter collimation).
// Returns:
//   fingerprint         legacy hash over grading AND exact x-ray pixels (c1ff9d on Three.js r147)
//   gradingFingerprint  hash over verdicts and every criterion row only; must not change unless grading changes
//   images              48x48 grayscale thumbnails of each radiograph (ideal, errors) and the table view;
//                       with opts.compare they are diffed against a saved baseline (mean/max absolute difference)
(async function regressionSweep() {
  const opts = window.SWEEP_OPTS || {};
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 200 && !(window.FIG && FIG.ready && XR.ready); i++) await wait(100);
  if (!(FIG.ready && XR.ready)) return { error: 'figure or x-ray engine not ready', fig: FIG.ready, xr: XR.ready, err: XR.err };
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
  const rows = () => check().map(r => r[0] + ':' + r[1] + ':' + r[2]).join('\n');
  const N = 48, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const thumb = async url => {
    if (!url) return null;
    const im = new Image(); im.src = url; await im.decode();
    cx.fillStyle = '#000'; cx.fillRect(0, 0, N, N); cx.drawImage(im, 0, 0, N, N);
    const d = cx.getImageData(0, 0, N, N).data, g = new Uint8Array(N * N);
    for (let i = 0; i < g.length; i++) g[i] = Math.round((d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3 * d[i * 4 + 3] / 255);
    return btoa(String.fromCharCode(...g));
  };
  const xrUrl = () => $('xr').querySelector('image')?.getAttribute('href') || null;

  const realRandom = Math.random;
  let seed = 12345; Math.random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const results = {}, images = {};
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
      images[k] = { xrIdeal: await thumb(u1), xrErrs: await thumb(u2), table: await thumb(table) };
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
    for (const k of Object.keys(images)) for (const t of ['xrIdeal', 'xrErrs', 'table']) img[k + '.' + t] = diff(dec(images[k][t]), dec(base.images[k]?.[t]));
    const worst = Object.entries(img).filter(([, v]) => v).sort((a, b) => b[1].mean - a[1].mean);
    const by = t => { const v = worst.filter(([k]) => k.endsWith('.' + t)).map(([, d]) => d.mean); return v.length ? { avg: +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2), max: v[0] } : null; };
    out.compare = { baseline: opts.compare, baselineThree: base.three, gradingIdentical: gradingChanged.length === 0, gradingChanged,
      imageMeanDiff: { xrIdeal: by('xrIdeal'), xrErrs: by('xrErrs'), table: by('table') }, worst: worst.slice(0, 8).map(([k, d]) => `${k}: mean ${d.mean}, max ${d.max}`) };
  }
  if (opts.save) {
    const r = await fetch(`/__test/baseline/${opts.save}`, { method: 'POST', body: JSON.stringify({ three: THREE.REVISION, created: new Date().toISOString(), gradingFingerprint: out.gradingFingerprint, grading, images }) });
    out.saved = r.ok ? opts.save : 'save failed: ' + r.status;
  }
  return out;
})();
