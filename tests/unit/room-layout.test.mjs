import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROOM, rotationFromPairs, applyR, det3, transposeR, mulR, axisAngleR, stationFor, receptorFor, patientRotation, placePatient, clampTube, detent } from '../../src/world/room-layout.mjs';

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);
const nearV = (a, b, eps = 1e-9) => a.forEach((x, i) => near(x, b[i], eps));
// projection frames used by the app (src/imaging/xray-render.js XRV and the 'ta' frames)
const FRAMES = {
  f: { r: [1, 0, 0], u: [0, 1, 0], w: [0, 0, 1] }, b: { r: [-1, 0, 0], u: [0, 1, 0], w: [0, 0, -1] },
  s: { r: [0, 0, -1], u: [0, 1, 0], w: [1, 0, 0] }, sr: { r: [0, 0, 1], u: [0, 1, 0], w: [-1, 0, 0] },
  t: { r: [-1, 0, 0], u: [0, 0, 1], w: [0, 1, 0] }, tn: { r: [1, 0, 0], u: [0, 0, -1], w: [0, 1, 0] },
  taR: { r: [0, 0, 1], u: [1, 0, 0], w: [0, 1, 0] }, taL: { r: [0, 0, -1], u: [-1, 0, 0], w: [0, 1, 0] },
};

test('rotationFromPairs gives a proper rotation that maps the first pair exactly', () => {
  const R = rotationFromPairs([0, 0, 1], [0, 1, 0], [0, 1, 0], [-1, 0, 0]);
  near(det3(R), 1);
  nearV(applyR(R, [0, 0, 1]), [0, 1, 0]);
  nearV(applyR(R, [0, 1, 0]), [-1, 0, 0]);
  const I = mulR(R, transposeR(R)); I.forEach((row, i) => row.forEach((v, j) => near(v, i === j ? 1 : 0)));
});

test('axisAngleR rotates right-handed', () => {
  nearV(applyR(axisAngleR([0, 1, 0], 90), [1, 0, 0]), [0, 0, -1]);
});

test('every station maps the beam the way real equipment works', () => {
  // lying on the table: w (IR -> tube) points up; head toward the head end (-x)
  for (const v of ['f', 'b', 's', 'sr']) {
    const R = patientRotation('table', FRAMES[v]);
    near(det3(R), 1); nearV(applyR(R, FRAMES[v].w), [0, 1, 0]); nearV(applyR(R, [0, 1, 0]), [-1, 0, 0]);
  }
  // supine anterior surface faces the tube for an AP ('f'); prone for a PA ('b')
  nearV(applyR(patientRotation('table', FRAMES.f), [0, 0, 1]), [0, 1, 0]);
  nearV(applyR(patientRotation('table', FRAMES.b), [0, 0, 1]), [0, -1, 0]);
  // wall stand: upright, beam horizontal toward the wall at -x
  for (const v of ['f', 'b', 's', 'sr']) { const R = patientRotation('wall', FRAMES[v]); nearV(applyR(R, FRAMES[v].w), [1, 0, 0]); nearV(applyR(R, [0, 1, 0]), [0, 1, 0]); }
  // cross-table: supine; the beam is horizontal (across the table)
  for (const v of ['s', 'sr']) { const R = patientRotation('crossTable', FRAMES[v]); nearV(applyR(R, [0, 0, 1]), [0, 1, 0]); near(applyR(R, FRAMES[v].w)[1], 0); }
  // seated stations: upright; the frames used there have w = +y, so the beam is vertical
  for (const [st, v, facing, dir] of [['seatedArm', 'taR', [-1, 0, 0], [0, 0, 1]], ['seatedArm', 't', [0, 0, 1], [0, 0, 1]], ['longSit', 'tn', [0, 0, 1], [1, 0, 0]], ['seatedFoot', 't', [0.2, 0, 1], [1, 0, 0]]]) {
    const R = patientRotation(st, FRAMES[v], facing);
    near(det3(R), 1); nearV(applyR(R, FRAMES[v].w), [0, 1, 0]); nearV(applyR(R, [0, 1, 0]), [0, 1, 0]);
    const f = applyR(R, facing), l = Math.hypot(...f); nearV(f.map(x => x / l), dir);
  }
});

test('station and receptor choice', () => {
  assert.equal(stationFor({ group: 'pdm', tilt: 1, standardSid: 40 }), 'crossTable');
  assert.equal(stationFor({ group: 'hnM', standardSid: 40 }), 'seatedArm');
  assert.equal(stationFor({ group: 'elF', standardSid: 40 }), 'seatedArm');
  assert.equal(stationFor({ group: 'an', standardSid: 40 }), 'longSit');
  assert.equal(stationFor({ group: 'ft', standardSid: 40 }), 'seatedFoot');
  assert.equal(stationFor({ group: 'chP', standardSid: 72 }), 'wall');
  assert.equal(stationFor({ group: 'abd', standardSid: 40 }), 'table');
  assert.equal(receptorFor('table', true), 'tableBucky');
  assert.equal(receptorFor('table', false), 'tabletopDetector');
  assert.equal(receptorFor('wall', true), 'wallBucky');
  assert.equal(receptorFor('seatedFoot', false), 'floorDetector');
  assert.equal(receptorFor('crossTable', true), 'verticalIR');
});

test('a natural body pose is centred across the table by its whole footprint', () => {
  const ext = { min: [-0.9, -0.12, -0.27], irMin: [-0.1, -0.12, -0.1], hips: [0, 0.02, 0], part: [0, 0.05, 0] };
  const p = placePatient('table', 'tabletopDetector', { ...ext, zSpan: [-0.27, 0.41] });
  near(p.t[2], ROOM.table.centerZ - 0.07);
  assert.equal(p.notes.length, 0, 'a hand or foot just over the edge is not reported');
  const q = placePatient('table', 'tabletopDetector', { ...ext, zSpan: [-0.3, 0.6] });
  assert.ok(q.notes.some(n => /wider than/.test(n)));
});

test('lying patient rests on the tabletop; the Bucky IR sits the Bucky gap below it', () => {
  const ext = { min: [-0.9, -0.12, -0.25], irMin: [-0.1, -0.11, -0.1], hips: [0, 0.02, 0], part: [0, 0.05, 0] };
  const p = placePatient('table', 'tableBucky', ext);
  near(ext.min[1] + p.t[1], ROOM.table.top);                         // lowest skin point on the tabletop
  near(p.irPlane.value, ROOM.table.top - ROOM.table.buckyGap);
  near(ext.hips[2] + p.t[2], 0);                                     // centred on the table
  // on a tabletop detector, the part rests on the detector, which raises the patient by up to its thickness
  const q = placePatient('table', 'tabletopDetector', { ...ext, irMin: [0, -0.12, 0] });
  near(-0.12 + q.t[1], ROOM.table.top + ROOM.detector.thickness);
});

test('upright patient stands on the floor against the wall Bucky cover', () => {
  const ext = { min: [-0.2, 0.0, -0.3], irMin: [-0.13, 1.1, -0.1], hips: [0, 1.0, 0.01], part: [0, 1.3, 0] };
  const p = placePatient('wall', 'wallBucky', ext);
  near(ext.min[1] + p.t[1], 0);
  near(ext.irMin[0] + p.t[0], ROOM.wallStand.coverX);
  near(p.irPlane.value, ROOM.wallStand.coverX - ROOM.wallStand.coverGap);
});

test('seated patient: feet on the floor, the table height follows the limb, stool under the hips', () => {
  const ext = { min: [-0.3, -0.05, -0.2], irMin: [0, 0.85, 0.5], hips: [0, 0.45, 0], part: [0, 0.88, 0.55] };
  const p = placePatient('seatedArm', 'tabletopDetector', ext);
  near(ext.min[1] + p.t[1], 0);
  near(p.tableTop + ROOM.detector.thickness, ext.irMin[1] + p.t[1]);
  assert.ok(p.stool && p.stool.top < ext.hips[1] + p.t[1]);
  assert.ok(ext.hips[2] + p.t[2] <= -ROOM.table.width / 2 - 0.24 + 1e-9, 'hips clear of the far table edge');
  assert.ok(Math.abs(ext.part[2] + p.t[2]) <= ROOM.table.width / 2, 'part over the table');
});

test('tube travel limits and detents', () => {
  assert.equal(clampTube([0, 1.5, 0]).clamped, false);
  assert.deepEqual(clampTube([9, 9, 9]).p, [ROOM.tube.xMax, ROOM.tube.yMax, ROOM.tube.zMax]);
  assert.deepEqual(detent(40.6, [40, 72], 0.8), { value: 40, detent: 40 });
  assert.deepEqual(detent(41.2, [40, 72], 0.8), { value: 41.2, detent: null });
});

test('on the table, a limb imaged along the long axis (foot, ankle) lays the body back: head to the head end', () => {
  const top = { r: [1, 0, 0], u: [0, 0, -1], w: [0, 1, 0] };   // the ankle's frame: beam along the patient's long axis
  const R = patientRotation('table', top);
  assert.ok(R.flat().every(Number.isFinite), 'no degenerate rotation');
  near(det3(R), 1);
  nearV(applyR(R, top.w), [0, 1, 0]);                         // beam vertical
  nearV(applyR(R, [0, 0, -1]), [-1, 0, 0]);                   // behind the sitting body is the head end
  nearV(applyR(R, [0, 0, 1]), [1, 0, 0]);                     // the leg points to the foot end
});

test('a natural body pose rests its own support plane on the tabletop', () => {
  const ext = { min: [-0.9, -0.15, -0.2], irMin: [-0.1, -0.10, -0.1], hips: [0, 0, 0], part: [0, 0, 0] };
  const p = placePatient('table', 'tabletopDetector', { ...ext, restY: -0.125 });
  near(p.t[1], ROOM.table.top + 0.125);                        // soft tissue below the plane sinks into the pad
  assert.equal(p.notes.length, 0);
  const q = placePatient('table', 'tabletopDetector', ext);    // without a pose: the lowest skin point or the IR decides
  near(q.t[1], Math.max(ROOM.table.top + 0.15, ROOM.table.top + ROOM.detector.thickness + 0.10));
});
