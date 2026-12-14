import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beamFromTable, projectToIR, magnificationAt, tableFromFocal, irPxFromCenter, INCH_M, vec } from '../../src/world/beam-geometry.mjs';

const frontal = { r: [1, 0, 0], u: [0, 1, 0], w: [0, 0, 1] };
const base = { frame: frontal, scale: 400, origin: [300, 400], crPx: [300, 400], irPx: [300, 400], depth: 0.1, angleDeg: 0, sidIn: 40, oidIn: 0 };
const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);
const nearV = (a, b, eps = 1e-9) => a.forEach((x, i) => near(x, b[i], eps));

test('perpendicular CR: focal spot sits SID above the IR, CR hits the crosshair', () => {
  const b = beamFromTable(base);
  nearV(b.crEntry, [0, 0, 0.1]);
  nearV(b.focal, [0, 0, 0.1 + 40 * INCH_M]);
  near(b.sourceImageDistance, 40 * INCH_M);
  near(b.angleToIRNormalDeg, 0);
  nearV(projectToIR(b, b.crEntry), [300, 400]);
});

test('SID is measured to the receptor: OID does not move the IR away from the focal spot', () => {
  const b = beamFromTable({ ...base, oidIn: 4 });
  near(b.sourceImageDistance, 40 * INCH_M);
  near(b.sourceObjectDistance, 36 * INCH_M);
  near(magnificationAt(b, b.crEntry), 40 / 36);
});

test('legacy (object) mode reproduces the original geometry: focal-to-IR = SID + OID', () => {
  const b = beamFromTable({ ...base, oidIn: 4, sidMeasuredTo: 'object' });
  near(b.sourceImageDistance, 44 * INCH_M);
  near(magnificationAt(b, b.crEntry), 44 / 40);
});

test('magnification follows SID/SOD (textbook values)', () => {
  // 72 in SID, 6 in OID: MF = 72 / 66
  const b = beamFromTable({ ...base, sidIn: 72, oidIn: 6 });
  near(magnificationAt(b, b.crEntry), 72 / 66, 1e-12);
  // increasing SID reduces magnification for the same OID
  const b2 = beamFromTable({ ...base, sidIn: 40, oidIn: 6 });
  assert.ok(magnificationAt(b2, b2.crEntry) > magnificationAt(b, b.crEntry));
});

test('angled tube: CR enters the crosshair point and the SID is along the CR', () => {
  const b = beamFromTable({ ...base, angleDeg: 15, oidIn: 2 });
  nearV(b.crEntry, [0, 0, 0.1]);
  near(b.sourceImageDistance, 40 * INCH_M, 1e-12);
  near(b.angleToIRNormalDeg, 15, 1e-9);
  // the focal spot moved toward -u (tube angled toward +u, i.e. the beam points toward +u... check sign)
  assert.ok(b.focal[1] < 0, 'positive angle places the focal spot toward -u');
  // CR direction is a unit vector pointing from the focal spot through the entry point
  near(vec.len(b.crDir), 1);
  const toEntry = vec.norm(vec.sub(b.crEntry, b.focal));
  nearV(toEntry, b.crDir, 1e-12);
});

test('angled CR projects structures with depth: separation grows with tan(angle)', () => {
  // two points 4 cm apart along the IR normal (e.g. the two ends of a structure perpendicular to the IR)
  const straight = beamFromTable({ ...base, oidIn: 2 }), angled = beamFromTable({ ...base, angleDeg: 30, oidIn: 2 });
  const a = [0, 0, 0.12], c = [0, 0, 0.08];
  const span = b => Math.abs(projectToIR(b, a)[1] - projectToIR(b, c)[1]) / 400;
  near(span(straight), 0, 1e-12);
  assert.ok(span(angled) > 0.04 * Math.tan(30 * Math.PI / 180), 'at least the parallel-beam shift, plus divergence');
  // structures parallel to the IR keep their shape: projected length = true length x magnification for that plane
  const p = [0, 0.02, 0.1], q = [0, -0.02, 0.1];
  const len = b => Math.abs(projectToIR(b, p)[1] - projectToIR(b, q)[1]) / 400;
  for (const b of [straight, angled]) near(len(b), 0.04 * magnificationAt(b, p), 1e-12);
});

test('tilted (cross-table) receptor stays perpendicular to the CR', () => {
  const b = beamFromTable({ ...base, angleDeg: 20, tilt: true, oidIn: 1 });
  near(b.angleToIRNormalDeg, 0, 1e-9);
  near(vec.dot(b.ir.normal, b.crDir), -1, 1e-12);
});

test('IR offset: the receptor centre follows the IR position independently of the CR', () => {
  const b = beamFromTable({ ...base, irPx: [340, 380], oidIn: 2 });
  nearV(b.ir.centerPx, [340, 380]);
  near(b.ir.center[0], 40 / 400);
  near(b.ir.center[1], 20 / 400);
});

test('tableFromFocal inverts beamFromTable for ordinary set-ups', () => {
  for (const angleDeg of [0, 10, -25]) for (const mode of ['receptor', 'object']) {
    const p = { ...base, crPx: [320, 370], angleDeg, oidIn: 3, sidIn: 48, sidMeasuredTo: mode };
    const b = beamFromTable(p);
    const back = tableFromFocal({ frame: frontal, scale: 400, origin: [300, 400], focal: b.focal, angleDeg, depth: p.depth, oidIn: 3, sidMeasuredTo: mode });
    nearV(back.crPx, p.crPx, 1e-9);
    near(back.sidIn, 48, 1e-9);
  }
});

test('works for every projection frame orientation (lateral and axial views)', () => {
  const frames = [
    { r: [0, 0, -1], u: [0, 1, 0], w: [1, 0, 0] },
    { r: [-1, 0, 0], u: [0, 0, 1], w: [0, 1, 0] },
  ];
  for (const frame of frames) {
    const b = beamFromTable({ ...base, frame, oidIn: 2 });
    near(b.sourceImageDistance, 40 * INCH_M, 1e-12);
    nearV(projectToIR(b, b.crEntry), [300, 400], 1e-9);
  }
});

test('tableFromFocal inverts tilted (cross-table) set-ups too', () => {
  for (const angleDeg of [0, 12, -20]) {
    const p = { ...base, crPx: [310, 390], angleDeg, oidIn: 2, sidIn: 40, tilt: true };
    const b = beamFromTable(p);
    const back = tableFromFocal({ frame: frontal, scale: 400, origin: [300, 400], focal: b.focal, angleDeg, depth: p.depth, oidIn: 2, tilt: true });
    nearV(back.crPx, p.crPx, 1e-9);
    near(back.sidIn, 40, 1e-9);
  }
});

test('irPxFromCenter inverts the IR placement, ordinary and tilted', () => {
  for (const tilt of [false, true]) for (const angleDeg of [0, 15]) {
    const p = { ...base, crPx: [310, 390], irPx: [330, 370], angleDeg, oidIn: 2, tilt };
    const b = beamFromTable(p);
    nearV(irPxFromCenter(p, b.ir.center), [330, 370], 1e-9);
  }
});
