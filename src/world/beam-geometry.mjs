// src/world/beam-geometry.mjs
// Physical beam geometry: x-ray tube focal spot, central ray (CR), image receptor (IR) plane, SID and OID.
// Pure functions on plain arrays (no Three.js), so the same code runs in the browser and in Node tests.
//
// Coordinate frames
// - Patient space: the 3D figure's model space, metres. y up (head), z anterior, x toward the patient's left.
// - Projection frame {r, u, w}: unit vectors in patient space for one projection. w points from the IR toward
//   the tube (opposite to the beam), r and u span the receptor: r to the image right, u to the image top.
// - Table view: the 2D layout the UI still uses: pixels, PX_PER_IN px per inch, origin `origin` (px) is where the
//   patient-space origin projects, `scale` px per metre. x_px = ox + scale*(P.r), y_px = oy - scale*(P.u).
//
// SID convention (sidMeasuredTo)
// - 'receptor' (radiographic convention): SID is the distance from the focal spot to the IR along the CR.
//   The object point lies at the given OID from the IR, so the source-object distance is SID - OID/cos(theta),
//   where theta is the angle between the CR and the IR normal.
// - 'object' (legacy behaviour of the original app): the focal spot sits SID from the object point and the IR is a
//   further OID behind it, so the real focal-to-IR distance was SID + OID/cos(theta). Kept only for comparison.

export const INCH_M = 0.0254;
export const PX_PER_IN = 20;
const DEG = Math.PI / 180;

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.hypot(a[0], a[1], a[2]);
const norm = a => { const l = len(a) || 1; return mul(a, 1 / l); };
const combo = (...pairs) => pairs.reduce((acc, [v, k]) => add(acc, mul(v, k)), [0, 0, 0]);
export const vec = { add, sub, mul, dot, len, norm };

/**
 * Beam geometry from the table-view controls.
 * @param {object} p
 * @param {{r:number[],u:number[],w:number[]}} p.frame   projection frame (unit vectors, patient space)
 * @param {number} p.scale            table-view px per metre
 * @param {number[]} p.origin         [ox, oy] table-view px of the patient-space origin
 * @param {number[]} p.crPx           CR crosshair position, table-view px
 * @param {number[]} p.irPx           IR centre, table-view px
 * @param {number} p.depth            object depth along w (m): the landmark the CR is aimed at
 * @param {number} p.angleDeg         tube angle, degrees, signed in the projection frame (+ toward +u's opposite)
 * @param {number} p.sidIn            SID, inches
 * @param {number} p.oidIn            OID, inches (object to IR, perpendicular to the IR)
 * @param {boolean} [p.tilt]          IR tilts with the tube (cross-table set-ups): the CR stays perpendicular to it
 * @param {'receptor'|'object'} [p.sidMeasuredTo='receptor']
 */
export function beamFromTable(p) {
  const { frame: { r, u, w }, scale, origin: [ox, oy], crPx, irPx, depth, angleDeg, sidIn, oidIn } = p;
  const tilt = !!p.tilt, mode = p.sidMeasuredTo || 'receptor';
  const th = angleDeg * DEG, sid = sidIn * INCH_M, oid = oidIn * INCH_M;
  // object point under the crosshair, at the aimed depth
  const C = combo([r, (crPx[0] - ox) / scale], [u, (oy - crPx[1]) / scale], [w, depth]);
  // direction from the object point back toward the focal spot
  const back = combo([w, Math.cos(th)], [u, -Math.sin(th)]);
  // receptor basis: fixed for an ordinary set-up, rotated with the tube for a tilted (cross-table) IR
  const w1 = tilt ? back : w, u1 = tilt ? combo([u, Math.cos(th)], [w, Math.sin(th)]) : u;
  const cosTheta = dot(back, w1);                      // angle between CR and IR normal
  const sod = mode === 'object' ? sid : sid - oid / cosTheta;
  const focal = add(C, mul(back, sod));
  const planeD = dot(C, w1) - oid;                     // IR plane: dot(X, w1) = planeD
  const irCenterPx = tilt
    ? [ox + scale * dot(C, r) + (irPx[0] - crPx[0]), oy - scale * dot(C, u1) + (irPx[1] - crPx[1])]
    : [irPx[0], irPx[1]];
  const irCenter = combo([r, (irCenterPx[0] - ox) / scale], [u1, (oy - irCenterPx[1]) / scale], [w1, planeD]);
  const crOnIR = add(C, mul(back, -oid / cosTheta));   // where the CR meets the IR plane
  return {
    focal, crEntry: C, crDir: mul(back, -1), crOnIR,
    ir: { normal: w1, planeD, center: irCenter, centerPx: irCenterPx, right: r, up: u1 },
    projection: { r, u: u1, w: w1, scale, origin: [ox, oy] },
    sourceObjectDistance: sod,                         // metres
    sourceImageDistance: len(sub(crOnIR, focal)),      // metres, along the CR
    oid, angleToIRNormalDeg: Math.acos(Math.min(1, Math.abs(cosTheta))) / DEG,
    sidMeasuredTo: mode,
  };
}

/** Project a patient-space point through the focal spot onto the IR; returns table-view px. */
export function projectToIR(beam, X) {
  const { focal, ir: { normal, planeD }, projection: { r, u, scale, origin: [ox, oy] } } = beam;
  const ray = sub(X, focal), s = (planeD - dot(focal, normal)) / dot(ray, normal), P = add(focal, mul(ray, s));
  return [ox + scale * dot(P, r), oy - scale * dot(P, u)];
}

/** Geometric magnification for an object point: SID / SOD measured along the ray through that point. */
export function magnificationAt(beam, X) {
  const { focal, ir: { normal, planeD } } = beam;
  const toObj = dot(X, normal) - dot(focal, normal), toIR = planeD - dot(focal, normal);
  return toIR / toObj;
}

/**
 * Inverse for an ordinary (non-tilted) set-up: where the crosshair and SID land for a given focal spot and tube
 * angle. Used when the tube is moved directly in the 3D room.
 */
export function tableFromFocal({ frame: { r, u, w }, scale, origin: [ox, oy], focal, angleDeg, depth, oidIn, sidMeasuredTo = 'receptor', tilt = false }) {
  const th = angleDeg * DEG, back = combo([w, Math.cos(th)], [u, -Math.sin(th)]);
  // CR from the focal spot along -back meets the object plane dot(X, w) = depth
  const t = (dot(focal, w) - depth) / dot(back, w), C = sub(focal, mul(back, t));
  const oid = oidIn * INCH_M, cosTheta = tilt ? 1 : dot(back, w);   // a tilted (cross-table) IR stays perpendicular to the CR
  const sid = sidMeasuredTo === 'object' ? t : t + oid / cosTheta;
  return { crPx: [ox + scale * dot(C, r), oy - scale * dot(C, u)], sidIn: sid / INCH_M };
}

/**
 * Inverse of the IR placement: the table-view IR position (px) that puts the receptor centre at patient-space point X
 * (X is projected onto the IR plane). Takes the same parameters as beamFromTable (irPx is ignored).
 */
export function irPxFromCenter(p, X) {
  const b = beamFromTable({ ...p, irPx: p.crPx }), { r, u, scale, origin: [ox, oy] } = b.projection;
  const at = Y => [ox + scale * dot(Y, r), oy - scale * dot(Y, u)];
  if (!p.tilt) return at(X);
  // tilted receptor: its centre is placed relative to the CR entry point (see beamFromTable)
  const c = at(X), c0 = at(b.crEntry);
  return [p.crPx[0] + c[0] - c0[0], p.crPx[1] + c[1] - c0[1]];
}
