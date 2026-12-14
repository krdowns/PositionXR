// Independent geometry validation of the x-ray renderer.
// Run on a loaded page:  await (0,eval)(await (await fetch('/tests/browser/geometry-validation.js')).text())
//
// A test phantom (radiopaque rods and a bead of known size, at a known height above the image receptor) is put
// into the real x-ray scene, the real renderer (xrayImage) produces the image, and the image is measured in pixels.
// The expected sizes and positions are computed here with the textbook formulas only:
//   magnification factor     MF = SID / SOD,  SOD = SID - OID                    (CR perpendicular to the IR)
//   angled CR                distances measured along the IR normal: D_IR = SID cos(theta), D_obj = D_IR - OID
//   CR offset on the IR      a point on the CR at height OID above the IR lands OID * tan(theta) from the point
//                            directly below it
// Tolerance 1%: one image pixel is 0.35 mm (about 0.3% of a 4 in distance); measured errors are 0-0.7%.
// They do not use src/world/beam-geometry.mjs or any renderer code, so a shared wrong assumption would show up.
// The patient's skin and skeleton are hidden while the phantom is imaged; nothing is left changed afterwards.
(async function geometryValidation() {
  for (let i = 0; i < 200 && !(typeof FIG !== 'undefined' && FIG.ready && XR.ready); i++) await new Promise(r => setTimeout(r, 100));
  const IN = 0.0254, RES = 3, g = 'abd', pj = 'abdAP';
  const V = THREE.Vector3, deg = Math.PI / 180;

  // set up a known projection, then hide everything but the phantom
  const sel = $('pj'); sel.value = pj; sel.onchange({ target: sel }); $('idl').click();
  const P = FP(g), F = FRM(P), r = new V(...F.r), u = new V(...F.u), w = new V(...F.w);
  const hidden = [];
  FIG.sc.traverse(o => { if (o.isMesh && o.userData.phantom !== true) { hidden.push([o, o.layers.mask]); o.layers.set(20); } });
  const mat = XR.boneMat, group = new THREE.Group(); FIG.sc.add(group);
  const box = (sx, sy, sz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat); m.layers.set(1); m.userData.phantom = true; m.frustumCulled = false; group.add(m); return m; };
  const realMeshes = XR.meshes; XR.meshes = [];   // xrayImage toggles visibility of XR.meshes only

  const cr = [st.cr.x, st.cr.y];
  // CR entry point C on the landmark plane, exactly as the table view defines it (x right = r, y down = -u)
  figPose(P, null, g);
  const lmDepth = lmWorld(g).dot(w);
  const C = new V().addScaledVector(r, (cr[0] - P.bx) / P.a).addScaledVector(u, (P.by - cr[1]) / P.a).addScaledVector(w, lmDepth);
  const irPlaneDepth = oidIn => lmDepth - oidIn * IN;   // the renderer's IR plane: OID below the landmark plane

  // render and measure: bounding box of the bright (radiopaque) pixels, in metres on the IR, relative to the IR centre
  const [irW, irH] = [14 * S, 17 * S];
  async function shoot({ sid, ang, oid, ir = cr }) {
    const url = xrayImage({ iq: null, g, cr, ir: { x: ir[0], y: ir[1] }, w: irW, h: irH, sid, ang, oid, res: RES, gain: 1 });
    // onload, not decode(): decode() can stay pending in a page that is not being painted
    const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let max = 0; for (let i = 0; i < d.length; i += 4) max = Math.max(max, d[i]);
    const thr = max / 2; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (let yy = 0; yy < c.height; yy++) for (let xx = 0; xx < c.width; xx++) if (d[(yy * c.width + xx) * 4] > thr) { x0 = Math.min(x0, xx); x1 = Math.max(x1, xx); y0 = Math.min(y0, yy); y1 = Math.max(y1, yy); }
    const pxPerM = RES * P.a;                       // image pixels per metre on the IR plane
    // two-blob centroids (intensity weighted), split across the longer extent: sub-pixel and insensitive to edge effects
    const alongX = (x1 - x0) >= (y1 - y0), mid = alongX ? (x0 + x1) / 2 : (y0 + y1) / 2, acc = [[0, 0, 0], [0, 0, 0]];
    for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) { const v = d[(yy * c.width + xx) * 4]; if (v <= thr) continue; const k = (alongX ? xx : yy) < mid ? 0 : 1; acc[k][0] += v * (xx + .5); acc[k][1] += v * (yy + .5); acc[k][2] += v; }
    const cen = acc.map(a => a[2] ? [(a[0] / a[2] - c.width / 2) / pxPerM, -(a[1] / a[2] - c.height / 2) / pxPerM] : null);
    return { width: (x1 - x0 + 1) / pxPerM, height: (y1 - y0 + 1) / pxPerM,
      cx: ((x0 + x1 + 1) / 2 - c.width / 2) / pxPerM, cy: -((y0 + y1 + 1) / 2 - c.height / 2) / pxPerM, max,
      separation: cen[0] && cen[1] ? Math.hypot(cen[0][0] - cen[1][0], cen[0][1] - cen[1][1]) : NaN };
  }
  // a pair of 0.2 in beads, `L` apart along r or u, centred h metres above the IR on the CR entry point's normal
  const pair = () => { const a = box(0.2 * IN, 0.2 * IN, 0.2 * IN), b = box(0.2 * IN, 0.2 * IN, 0.2 * IN); return { a, b, set(h, oid, L, axis) { const ax = axis === 'u' ? u : r; [a, b].forEach((m, i) => { place(m, h, oid, 'r'); m.position.addScaledVector(ax, (i ? .5 : -.5) * L); m.updateMatrixWorld(true); }); }, show(v) { a.visible = b.visible = v; } }; };
  const place = (m, h, oid, along) => { // centre of the phantom on the CR line's perpendicular foot, h metres above the IR
    m.position.copy(C).addScaledVector(w, -lmDepth + irPlaneDepth(oid) + h);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, u, w)); m.quaternion.copy(q);
    if (along === 'w') m.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new V(1, 0, 0), Math.PI / 2));
    m.updateMatrixWorld(true);
  };
  const results = [];
  const check = (name, expected, measured, tolPct, note) => {
    const err = Math.abs(measured - expected) / Math.max(Math.abs(expected), 1e-6) * 100;
    results.push({ name, expected: +(expected / IN).toFixed(3) + ' in', measured: +(measured / IN).toFixed(3) + ' in', errorPct: +err.toFixed(2), pass: err <= tolPct, note });
  };
  const savedMode = XR.SID_MODE;
  try {
    XR.SID_MODE = 'receptor';
    // 1. magnification: two beads 4 in apart, parallel to the IR, CR perpendicular, several SID / OID combinations
    const L = 4 * IN, pr = pair();
    for (const [sid, h] of [[40, 0.5], [40, 4], [40, 10], [72, 4], [72, 10], [60, 6]]) {
      pr.set(h * IN, h, L, 'r');               // the beads' own OID is h (the renderer is told OID = h too)
      const m = await shoot({ sid, ang: 0, oid: h });
      const mf = sid / (sid - h);              // textbook: SID / SOD
      check(`MF, SID ${sid} in, OID ${h} in (MF ${mf.toFixed(3)})`, L * mf, m.separation, 1, 'bead separation on the image');
    }
    // 2. beads higher than the set-up OID: magnification follows their true height above the IR
    pr.set(8 * IN, 2, L, 'r');
    { const m = await shoot({ sid: 40, ang: 0, oid: 2 }); check('MF uses true object height: SID 40, IR 2 in below the CR plane, beads 8 in above the IR', L * 40 / (40 - 8), m.separation, 1); }
    // 3. angled CR: structures parallel to the IR keep their shape, magnified by D_IR / D_obj along the IR normal
    for (const th of [15, 30]) {
      const sid = 40, h = 4; pr.set(h * IN, h, L, 'u');
      const m = await shoot({ sid, ang: th, oid: h });
      const dIR = sid * Math.cos(th * deg), mf = dIR / (dIR - h);
      check(`Angled CR ${th}°: parallel structure magnified by D_IR/D_obj (${mf.toFixed(3)}), not distorted`, L * mf, m.separation, 1);
    }
    // 4b. angled CR elongates depth: two beads 2 in apart along the IR normal project tan(theta) apart, magnified
    for (const th of [15, 30]) {
      const sid = 40, h = 2, D = 2 * IN; [pr.a, pr.b].forEach((m, i) => { place(m, (h + (i ? 2 : 0)) * IN, h, 'r'); });
      const m = await shoot({ sid, ang: th, oid: h });
      // independent trig: the CR passes through the lower bead (h above the IR); the focal spot is SOD = SID - h/cos(theta)
      // back along the CR from it, i.e. D_IR = SID cos(theta) above the IR and SOD sin(theta) to the side (-u).
      // Each bead images by similar triangles from the focal spot.
      const dIR = sid * IN * Math.cos(th * deg), fu = -(sid * IN - h * IN / Math.cos(th * deg)) * Math.sin(th * deg);
      const img = z => fu + (0 - fu) * dIR / (dIR - z);  // bead at u = 0, height z above the IR
      const expected = Math.abs(img((h + 2) * IN) - img(h * IN));
      check(`Angled CR ${th}°: depth of 2 in projects as ${(expected / IN).toFixed(2)} in (elongation)`, expected, m.separation, 1);
    }
    pr.show(false);
    // 4. CR offset: a small bead on the CR line, h above the IR, images exactly where the CR meets the IR:
    //    h * tan(theta) from the point directly below it (sign: toward -u for a positive angle in this frame)
    const bead = box(0.3 * IN, 0.3 * IN, 0.3 * IN);
    for (const th of [10, 20, 30]) {
      const sid = 40, h = 3; place(bead, h * IN, h, 'r');
      const m = await shoot({ sid, ang: th, oid: h });
      const expected = h * IN * Math.tan(th * deg);
      check(`CR offset at ${th}°: bead ${h} in above the IR lands OID·tan(θ) from its foot`, expected, Math.abs(m.cy), 2, `measured direction: ${m.cy < 0 ? '-u' : '+u'}`);
    }
    // 5. the original SID convention, for comparison: 'object' mode puts the IR OID beyond SID, so MF = (SID+OID)/SID
    bead.visible = false; pr.show(true); XR.SID_MODE = 'object';
    pr.set(10 * IN, 10, L, 'r');
    { const m = await shoot({ sid: 40, ang: 0, oid: 10 });
      results.push({ name: "Original convention ('object'): SID 40, OID 10", expected: 'textbook ' + (L * 40 / 30 / IN).toFixed(3) + ' in', measured: (m.separation / IN).toFixed(3) + ' in', errorPct: +(Math.abs(m.separation - L * 40 / 30) / (L * 40 / 30) * 100).toFixed(2), pass: null, note: 'informational: shows the error the Phase 3a fix removed' }); }
  } finally {
    XR.SID_MODE = savedMode; XR.meshes = realMeshes;
    FIG.sc.remove(group); group.traverse(o => o.geometry && o.geometry.dispose());
    hidden.forEach(([o, mask]) => { o.layers.mask = mask; });
    changed();
  }
  const graded = results.filter(r => r.pass !== null);
  return { passed: graded.filter(r => r.pass).length, of: graded.length, allPass: graded.every(r => r.pass), results };
})();
