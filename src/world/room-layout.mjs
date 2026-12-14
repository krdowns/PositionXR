// src/world/room-layout.mjs
// The radiographic room: generic equipment dimensions, where the patient is for each kind of set-up ("station"),
// and the rigid transform from patient space (the figure's model space) into room space.
// Pure functions on plain arrays; no Three.js. Room space: metres, y up, floor at y = 0.
//   x: along the table (head end -x, foot end +x); the wall stand is at the -x wall, facing +x.
//   z: across the table (+z is the operator's side, where the Bucky tray handle and the control console are).
//
// The dimensions describe a generic modern room. They are assumptions for teaching, not one manufacturer's data:
// adjust them here and everything (placement, OID, tube limits) follows.

export const ROOM = {
  size: { xMin: -3.3, xMax: 3.0, zMin: -2.4, zMax: 2.9, height: 3.0 },
  table: {
    top: 0.80, length: 2.20, width: 0.66, thickness: 0.04, centerX: 0, centerZ: 0,
    minTop: 0.55, maxTop: 1.00,                 // height-adjustable table
    buckyGap: 0.06,                             // tabletop surface to the IR (sensitive layer) in the Bucky tray
  },
  wallStand: { coverX: -2.62, coverGap: 0.04, centerZ: 0, minCenterY: 0.35, maxCenterY: 1.85 },
  detector: { thickness: 0.016, sensorDepth: 0.008 },   // tabletop / portable DR detector
  crossTableGap: 0.012,                                  // IR held against the patient: cover to sensitive layer
  tube: {                                                // ceiling-suspended tube crane
    xMin: -2.0, xMax: 2.7, zMin: -1.1, zMax: 1.7,        // travel of the focal spot
    yMin: 0.42, yMax: 2.30,                              // focal spot height above the floor
    angleMax: 90,                                        // the room tube rotates further than the app's +-45 control
  },
  stool: { height: 0.45 },
};

export const INCH_M = 0.0254;

// ---------- small vector helpers
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return mul(a, 1 / l); };

/** 3x3 rotation (row-major [[...],[...],[...]]) with R*a1 = b1 exactly and R*a2 as close to b2 as possible. */
export function rotationFromPairs(a1, b1, a2, b2) {
  const basis = (p, q) => { const e1 = norm(p), e2 = norm(sub(q, mul(e1, dot(q, e1)))), e3 = cross(e1, e2); return [e1, e2, e3]; };
  const A = basis(a1, a2), B = basis(b1, b2);
  // R = B * A^T  (columns of B times rows of A^T)
  return [0, 1, 2].map(i => [0, 1, 2].map(j => B[0][i] * A[0][j] + B[1][i] * A[1][j] + B[2][i] * A[2][j]));
}
export const applyR = (R, v) => [dot(R[0], v), dot(R[1], v), dot(R[2], v)];
export const transposeR = R => [0, 1, 2].map(i => [0, 1, 2].map(j => R[j][i]));
export const det3 = R => dot(R[0], cross(R[1], R[2]));

/** Rotation by `deg` about unit axis `n` (Rodrigues). */
export function axisAngleR(n, deg) {
  const [x, y, z] = norm(n), t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), C = 1 - c;
  return [[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]];
}
export const mulR = (A, B) => [0, 1, 2].map(i => [0, 1, 2].map(j => A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j]));

/**
 * Stations: how the patient is set up in the room for a projection.
 *   table       lying on the table (supine, prone or lateral recumbent), vertical beam
 *   wall        standing at the wall stand, horizontal beam                    (upright chest, upright lateral C-spine)
 *   crossTable  supine on the table, IR held vertically against the patient, horizontal beam
 *   seatedArm   seated at the side of the table, limb resting on a detector on the tabletop, vertical beam
 *   longSit     sitting on the table with the legs extended, detector on the tabletop under the limb
 *   seatedFoot  seated on a stool, foot flat on a detector on the floor
 * Phase 3d replaces this per-projection choice with body positions the student sets up.
 */
export const STATIONS = {
  table:      { label: 'Table: patient lying', support: 'table' },
  wall:       { label: 'Wall stand: patient upright', support: 'floor' },
  crossTable: { label: 'Table: patient supine, cross-table beam', support: 'table' },
  seatedArm:  { label: 'Seated at the table side', support: 'floor', legs: 'seated' },
  longSit:    { label: 'Seated on the table, legs extended', support: 'table', legs: 'mirror' },
  seatedFoot: { label: 'Seated, foot on a floor detector', support: 'floor', legs: 'mirror' },
};

const ARM_GROUPS = new Set(['hn', 'hnM', 'hnW', 'hnF', 'elF', 'elL', 'faF', 'faL', 'huF', 'huL']);
// shoulder girdle (AP with rotations, Grashey, clavicle, scapula) and scapular Y: routinely upright at the wall Bucky
const UPRIGHT_GROUPS = new Set(['sh', 'sY']);
export function stationFor({ group, tilt, standardSid }) {
  if (tilt) return 'crossTable';
  if (UPRIGHT_GROUPS.has(group)) return 'wall';
  if (ARM_GROUPS.has(group)) return 'seatedArm';
  if (group === 'an') return 'longSit';
  if (group === 'ft') return 'seatedFoot';
  if (standardSid >= 60) return 'wall';
  return 'table';
}

/**
 * Where the IR goes: the Bucky (grid exams on the table), the wall stand, a detector on the tabletop or floor, or a
 * free-standing vertical IR holder against the patient (cross-table work). Techniques (positioning-techniques.mjs) name
 * their receptor directly; this is the choice for projections that have not been migrated to techniques yet.
 */
export function receptorFor(station, usesGrid) {
  if (station === 'wall') return 'wallBucky';
  if (station === 'crossTable') return 'verticalIR';
  if (station === 'seatedFoot') return 'floorDetector';
  if (station === 'table' && usesGrid) return 'tableBucky';
  return 'tabletopDetector';
}

/**
 * Rotation from patient space to room space for a station.
 * frame: the projection frame {r,u,w} in patient space (w points from the IR toward the tube).
 * facing: for seated stations, the horizontal direction (patient space) from the hips toward the exam part.
 * Model axes: +y head, +z anterior, +x the patient's left.
 */
export function patientRotation(station, frame, facing) {
  const up = [0, 1, 0], anterior = [0, 0, 1];
  switch (station) {
    // beam down, head to the head end. When the beam runs along the patient's long axis (a limb held forward of a
    // sitting body, as the foot and ankle projections define it), the body lies back: the head goes behind (-z)
    case 'table':      return rotationFromPairs(frame.w, [0, 1, 0], Math.abs(dot(norm(frame.w), up)) > 0.9 ? [0, 0, -1] : up, [-1, 0, 0]);
    case 'wall':       return rotationFromPairs(frame.w, [1, 0, 0], up, [0, 1, 0]);    // beam toward the wall (-x), upright
    case 'crossTable': return rotationFromPairs(anterior, [0, 1, 0], up, [-1, 0, 0]);  // supine, head to the head end
    case 'seatedArm':  return rotationFromPairs(up, [0, 1, 0], facing, [0, 0, 1]);     // seated on the far side, facing the operator (+z)
    case 'longSit':    return rotationFromPairs(up, [0, 1, 0], facing, [1, 0, 0]);     // legs toward the foot end
    case 'seatedFoot': return rotationFromPairs(up, [0, 1, 0], facing, [1, 0, 0]);
    default: throw new Error('unknown station ' + station);
  }
}

/**
 * Translation that rests the patient on the station's support, plus the IR plane and the table height.
 * All inputs are in room orientation already (patient points rotated by R, not yet translated):
 *   ext.min      [x,y,z] minimum over the whole (display-posed) skin
 *   ext.irMin    [x,y,z] minimum over skin inside the IR footprint (near the exam part)
 *   ext.hips     [x,y,z] hips joint; ext.part [x,y,z] the exam landmark
 *   receptor     from receptorFor()
 * Returns { t: [x,y,z], tableTop, irPlane: {axis:'y'|'x', value}, stool: {x,z,top}|null, notes: [] }.
 * For 'verticalIR' (cross-table) the IR plane is not fixed in the room: the holder is placed against the patient, so
 * the IR is at the skin (plus the cover), handled by the caller.
 */
export function placePatient(station, receptor, ext) {
  const T = ROOM.table, D = ROOM.detector, notes = [];
  let t = [0, 0, 0], tableTop = T.top, irPlane = null, stool = null;
  const detTop = top => top + D.thickness, sensor = top => top + D.thickness - D.sensorDepth;
  switch (station) {
    case 'table': case 'crossTable': {
      // lying: the lowest skin point rests on the tabletop (or on a detector lying on it). A natural body pose
      // (body-pose.js) solves its own contacts, including soft tissue that the rigid mesh cannot compress: then its
      // support plane (ext.restY, room height before translation) is put on the tabletop
      let ty = T.top - ext.min[1];
      if (receptor === 'tabletopDetector') ty = Math.max(ty, detTop(T.top) - ext.irMin[1]);
      if (Number.isFinite(ext.restY)) ty = T.top - ext.restY;
      // across the table: centred on the hips, or (when given, for natural body poses) the whole body's footprint centred
      // so arms and legs resting forward stay on the tabletop
      t = [0.10 - ext.hips[0], ty, T.centerZ - (ext.zSpan ? (ext.zSpan[0] + ext.zSpan[1]) / 2 : ext.hips[2])];
      if (ext.zSpan && ext.zSpan[1] - ext.zSpan[0] > T.width + 0.10)   // a hand or foot just over the edge is normal
        notes.push(`The patient is ${(ext.zSpan[1] - ext.zSpan[0]).toFixed(2)} m deep across the table, wider than its ${T.width} m top.`);
      const restLow = Number.isFinite(ext.restY) ? ext.restY : ext.min[1];
      if (station === 'table' && ext.irMin[1] - restLow > 0.03 + (receptor === 'tabletopDetector' ? D.thickness : 0))
        notes.push(`The part is held ${((ext.irMin[1] - restLow) / INCH_M).toFixed(1)} in off the table by another body part (this pose cannot yet move the arms or head out of the way), so OID is larger than in practice.`);
      if (receptor === 'tableBucky') irPlane = { axis: 'y', value: T.top - T.buckyGap };
      if (receptor === 'tabletopDetector') irPlane = { axis: 'y', value: sensor(T.top) };
      break;
    }
    case 'wall': {
      const W = ROOM.wallStand;
      t = [W.coverX - ext.irMin[0], -ext.min[1], W.centerZ - ext.hips[2]];       // feet on the floor, chest to the cover
      irPlane = { axis: 'x', value: W.coverX - W.coverGap };
      break;
    }
    case 'seatedArm': {
      // feet on the floor; the table is raised or lowered so the limb rests on the detector on the tabletop
      const ty = -ext.min[1];
      tableTop = (ext.irMin[1] + ty) - D.thickness;
      if (tableTop < T.minTop || tableTop > T.maxTop) { notes.push(`table height ${tableTop.toFixed(2)} m is outside its ${T.minTop}-${T.maxTop} m range`); }
      const edge = T.centerZ - T.width / 2;                                        // the far edge of the table
      const tz = Math.min(0.05 - ext.part[2], edge - 0.24 - ext.hips[2]);         // part over the table, hips clear of its edge
      t = [0.35 - ext.part[0], ty, tz];
      irPlane = { axis: 'y', value: sensor(tableTop) };
      stool = { x: ext.hips[0] + t[0], z: ext.hips[2] + t[2], top: Math.max(0.3, ext.hips[1] + ty - 0.10) };
      break;
    }
    case 'longSit': {
      let ty = T.top - ext.min[1];
      ty = Math.max(ty, detTop(T.top) - ext.irMin[1]);
      t = [-0.62 - ext.hips[0], ty, T.centerZ - ext.hips[2]];
      irPlane = { axis: 'y', value: sensor(T.top) };
      break;
    }
    case 'seatedFoot': {
      const ty = Math.max(detTop(0) - ext.irMin[1], -ext.min[1]);
      const endX = T.centerX + T.length / 2;
      t = [endX + 0.55 - ext.hips[0], ty, T.centerZ + 0.15 - ext.hips[2]];
      irPlane = { axis: 'y', value: sensor(0) };
      stool = { x: ext.hips[0] + t[0], z: ext.hips[2] + t[2], top: Math.max(0.3, ext.hips[1] + ty - 0.10) };
      break;
    }
  }
  return { t, tableTop, irPlane, stool, notes };
}

/** Clamp a focal spot to the tube crane's travel; returns { p, clamped }. */
export function clampTube(p) {
  const L = ROOM.tube, q = [Math.min(L.xMax, Math.max(L.xMin, p[0])), Math.min(L.yMax, Math.max(L.yMin, p[1])), Math.min(L.zMax, Math.max(L.zMin, p[2]))];
  return { p: q, clamped: q[0] !== p[0] || q[1] !== p[1] || q[2] !== p[2] };
}
export const withinTube = p => !clampTube(p).clamped;

/** Snap a value to the nearest detent within `range`; returns { value, detent }. */
export function detent(value, stops, range) {
  let best = null; for (const s of stops) if (Math.abs(value - s) <= range && (best === null || Math.abs(value - s) < Math.abs(value - best))) best = s;
  return best === null ? { value, detent: null } : { value: best, detent: best };
}

export const vec3 = { add, sub, mul, dot, cross, norm };
