// Reference checks of the beam geometry against standard radiographic relationships, with expected values worked
// out by hand from the textbook formulas (not from the module):
//   MF = SID / SOD = image size / object size;  SOD = SID - OID
//   Focal spot (geometric) unsharpness  Ug = FSS x OID / SOD
//   A tube angled at a fixed height: SID along the CR = vertical distance / cos(theta)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beamFromTable, magnificationAt, projectToIR, tableFromFocal, INCH_M } from '../../src/world/beam-geometry.mjs';

const frame = { r: [1, 0, 0], u: [0, 1, 0], w: [0, 0, 1] };
const setup = (sidIn, oidIn, angleDeg = 0) => beamFromTable({ frame, scale: 1000, origin: [0, 0], crPx: [0, 0], irPx: [0, 0], depth: 0, angleDeg, sidIn, oidIn });
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
const imageSize = (beam, objectSize) => {
  // two points objectSize apart on the CR plane (depth 0), which setup() puts OID above the IR
  const a = projectToIR(beam, [-objectSize / 2, 0, 0]), b = projectToIR(beam, [objectSize / 2, 0, 0]);
  return Math.abs(b[0] - a[0]) / 1000;
};

test('SI example: SID 100 cm, OID 20 cm, a 4 cm object images at 5 cm (MF 1.25)', () => {
  const b = setup(100 / 2.54, 20 / 2.54);
  close(magnificationAt(b, [0, 0, 0]), 1.25, 1e-12, 'MF');
  close(imageSize(b, 0.04), 0.05, 1e-12, 'image size');
});

test('Imperial example: SID 40 in, OID 4 in gives MF 1.11; at 72 in the same OID gives MF 1.06', () => {
  close(magnificationAt(setup(40, 4), [0, 0, 0]), 40 / 36, 1e-12, '40 in');
  close(magnificationAt(setup(72, 4), [0, 0, 0]), 72 / 68, 1e-12, '72 in');
});

test('PA vs AP chest: heart 2 in from the IR at 72 in vs 5 in at 40 in (why the PA chest is taken at 72 in)', () => {
  const pa = magnificationAt(setup(72, 2), [0, 0, 0]), ap = magnificationAt(setup(40, 5), [0, 0, 0]);
  close(pa, 72 / 70, 1e-12, 'PA'); close(ap, 40 / 35, 1e-12, 'AP');
  assert.ok(ap / pa > 1.1, 'AP supine heart is more than 10% larger');
});

test('Focal spot unsharpness Ug = FSS x OID / SOD from the same geometry', () => {
  // 1.2 mm focal spot, SID 40, OID 4: Ug = 1.2 x 4 / 36 = 0.133 mm
  const b = setup(40, 4), sod = b.sourceObjectDistance / INCH_M;
  close(1.2 * 4 / sod, 0.1333, 1e-4, 'Ug');
});

test('Angling the tube at a fixed height lengthens the SID along the CR: SID = vertical / cos(theta)', () => {
  // tube 40 in above the IR, angled 20 degrees with the focal spot unmoved
  const focal = [0, 0, 40 * INCH_M], oidIn = 0; // CR plane on the IR
  for (const th of [10, 20, 30]) {
    const { sidIn } = tableFromFocal({ frame, scale: 1000, origin: [0, 0], focal, angleDeg: th, depth: 0, oidIn });
    close(sidIn, 40 / Math.cos(th * Math.PI / 180), 1e-9, `angle ${th}`);
  }
});

test('Inverse square sanity: doubling SID along the CR doubles the focal distance to every point of the IR plane', () => {
  const a = setup(36, 0), b = setup(72, 0);
  close(b.sourceImageDistance / a.sourceImageDistance, 2, 1e-12, 'ratio');
});
