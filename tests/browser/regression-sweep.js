// Browser regression sweep. Paste or inject into a loaded PositionXR page (original or current build)
// once FIG.ready && XR.ready. Returns a fingerprint per projection so two builds can be compared.
// Math.random is replaced by a seeded generator during the sweep so the x-ray noise is reproducible.
// Each projection is run twice: once with "Show ideal" (must grade green) and once with a fixed set
// of deliberate errors (CR moved, angle off, SID off, rotation, tighter collimation).
(async function regressionSweep() {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 200 && !(window.FIG && FIG.ready && XR.ready); i++) await wait(100);
  if (!(FIG.ready && XR.ready)) return { error: 'figure or x-ray engine not ready', fig: FIG.ready, xr: XR.ready, err: XR.err };
  const realRandom = Math.random;
  let seed = 12345; Math.random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
  const rows = () => check().map(r => r[0] + ':' + r[1] + ':' + r[2]).join('\n');
  const results = {};
  const t0 = performance.now();
  try {
    for (const k of Object.keys(PJ)) {
      const sel = $('pj'); sel.value = k; sel.onchange({ target: sel });
      $('idl').click(); seed = 777; expose();
      const ideal = { verdict: $('res').querySelector('.verdict')?.textContent || '', checks: hash(rows()),
        img: hash($('xr').querySelector('image')?.getAttribute('href') || 'none') };
      st.cr.x += 18; st.cr.y -= 11; st.ang += 7; st.sid += 6; st.obl += 9; st.rot += 4; st.cw = Math.max(2, st.cw - 3); changed();
      seed = 778; expose();
      const errs = { verdict: $('res').querySelector('.verdict')?.textContent || '', checks: hash(rows()) };
      results[k] = { ideal, errs };
    }
  } finally { Math.random = realRandom; }
  const all = JSON.stringify(results);
  return { projections: Object.keys(results).length, ms: Math.round(performance.now() - t0), fingerprint: hash(all),
    notGreen: Object.entries(results).filter(([, v]) => !/accepted/i.test(v.ideal.verdict)).map(([k]) => k), results };
})();
