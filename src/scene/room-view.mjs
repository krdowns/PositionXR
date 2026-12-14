// src/scene/room-view.mjs
// The 3D radiographic room: a generic, unbranded x-ray room (table with Bucky, wall stand, ceiling tube crane),
// the patient, the image receptor and the beam, with direct manipulation of the equipment.
//
// Interaction, kept close to how a radiographer handles real equipment:
//   tube head (housing, collimator, handle)  drag  -> moves the tube over the floor plane (longitudinal / transverse)
//   tube column                              drag  -> raises or lowers the tube
//   angle dial on the side of the tube       turn  -> angles the tube about its axle (the focal spot stays put,
//                                                     so the CR moves across the patient, as on real equipment)
//   detector / Bucky tray / wall Bucky       drag  -> places the IR (the Bucky tray slides along the table only)
//   empty space                              drag  -> look around;  right-drag or two fingers -> pan;  wheel / pinch -> zoom
//   detents: SID 40 / 48 / 72 in, angle 0 deg, CR centred on the IR (as real tube locks and Bucky centring)
// All geometry comes from the bridge (src/scene/room-bridge.js) in room space; this module draws and handles input.
// Rendering is on demand (only after a change), to stay light on student laptops.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ROOM } from '../world/room-layout.mjs';

const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const COLORS = {
  floor: 0xc3ccd5, wall: 0xe4eaf0, base: 0xa9b4bf, tableTop: 0x2a3747, tableBody: 0xdde4eb, tray: 0x3d4f64,
  equip: 0xeef2f6, equipDark: 0x34414f, accent: 0x3185d8, rail: 0xb7c2cd, detector: 0x3a434e, detectorEdge: 0x3185d8,
  cr: 0xff4d8d, beam: 0xffe9a8, hover: 0x3185d8, stool: 0x5a6a7a,
};
const LIGHT_DIR = [0.35, 1, 0.55];

export function createRoomView(host, api) {
  host.innerHTML = '';
  host.classList.add('room-host');
  const canvas = document.createElement('canvas');
  canvas.className = 'room-canvas'; canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', '3D x-ray room. Drag the tube, column, angle dial or image receptor to move them. Arrow keys move the tube, Page Up and Page Down raise and lower it, [ and ] angle it.');
  host.appendChild(canvas);
  const hud = document.createElement('div'); hud.className = 'room-hud'; host.appendChild(hud);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;   // matches the figure renderer (colour management is off)
  renderer.setClearColor(0xcbd4dd, 1);
  renderer.autoClear = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1.6, 0.05, 30);
  camera.position.set(1.2, 1.65, 2.6);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x7d8894, 1.9));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(...LIGHT_DIR); scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffffff, 0.5); fill.position.set(-1, 0.6, -0.8); scene.add(fill);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = false; controls.screenSpacePanning = true;
  controls.minDistance = 0.45; controls.maxDistance = 7.5; controls.maxPolarAngle = 1.52;
  controls.zoomSpeed = 0.9; controls.rotateSpeed = 0.75; controls.panSpeed = 0.8;
  controls.target.set(0, 0.95, 0);

  // ---------- materials and helpers
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.04, ...o });
  const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  const cyl = (rt, rb, h, m, seg = 28) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  const OVERLAY = 1;  // camera layer drawn after the patient (transparent and see-through items)
  const onOverlay = o => { o.traverse(c => c.layers.set(OVERLAY)); return o; };

  // ---------- room shell
  const S = ROOM.size;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(S.xMax - S.xMin, S.zMax - S.zMin), mat(COLORS.floor, { roughness: 0.85 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set((S.xMin + S.xMax) / 2, 0, (S.zMin + S.zMax) / 2); scene.add(floor);
  {
    const pts = []; for (let x = Math.ceil(S.xMin / 0.6) * 0.6; x < S.xMax; x += 0.6) pts.push(x, 0.001, S.zMin, x, 0.001, S.zMax);
    for (let z = Math.ceil(S.zMin / 0.6) * 0.6; z < S.zMax; z += 0.6) pts.push(S.xMin, 0.001, z, S.xMax, 0.001, z);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xaeb8c2 })));
  }
  const wallM = mat(COLORS.wall, { roughness: 0.9 });
  const headWall = box(0.08, S.height, S.zMax - S.zMin, wallM); headWall.position.set(S.xMin - 0.04, S.height / 2, (S.zMin + S.zMax) / 2); scene.add(headWall);
  const backWall = box(S.xMax - S.xMin, S.height, 0.08, wallM); backWall.position.set((S.xMin + S.xMax) / 2, S.height / 2, S.zMin - 0.04); scene.add(backWall);
  const skirt = mat(COLORS.base);
  { const a = box(0.02, 0.1, S.zMax - S.zMin, skirt); a.position.set(S.xMin + 0.01, 0.05, (S.zMin + S.zMax) / 2); scene.add(a);
    const b = box(S.xMax - S.xMin, 0.1, 0.02, skirt); b.position.set((S.xMin + S.xMax) / 2, 0.05, S.zMin + 0.01); scene.add(b); }
  // a generic storage cabinet along the back wall, for scale
  { const c = box(1.6, 0.9, 0.5, mat(0xd5dde5)); c.position.set(1.6, 0.45, S.zMin + 0.25); scene.add(c);
    const t = box(1.64, 0.03, 0.54, mat(0x9aa7b4)); t.position.set(1.6, 0.915, S.zMin + 0.27); scene.add(t); }

  // ---------- table (height-adjustable, Bucky tray under the top)
  const T = ROOM.table;
  const table = new THREE.Group(); scene.add(table);
  const tableTop = box(T.length, T.thickness, T.width, mat(COLORS.tableTop, { roughness: 0.4 }));
  const railM = mat(0x9aa6b2, { metalness: 0.3, roughness: 0.4 });
  const railF = box(T.length - 0.1, 0.025, 0.02, railM), railB = railF.clone();
  const pedestal = box(0.5, 1, 0.42, mat(COLORS.tableBody)), foot = box(0.95, 0.06, 0.62, mat(COLORS.tableBody));
  const buckyBody = box(T.length * 0.82, 0.09, T.width * 0.86, mat(0x48586a));
  table.add(tableTop, railF, railB, pedestal, foot, buckyBody);
  const tray = new THREE.Group(); table.add(tray);
  const trayBox = box(0.5, 0.035, T.width * 0.8, mat(COLORS.tray)); tray.add(trayBox);
  const trayHandle = box(0.2, 0.05, 0.07, mat(COLORS.accent)); trayHandle.position.set(0, -0.005, T.width / 2 + 0.05); tray.add(trayHandle);   // sticks out past the side rail, as on real tables
  function layoutTable(top) {
    tableTop.position.set(T.centerX, top - T.thickness / 2, T.centerZ);
    railF.position.set(T.centerX, top - 0.03, T.centerZ + T.width / 2 + 0.012); railB.position.set(T.centerX, top - 0.03, T.centerZ - T.width / 2 - 0.012);
    buckyBody.position.set(T.centerX, top - T.thickness - 0.065, T.centerZ);
    const ph = Math.max(0.1, top - T.thickness - 0.11 - 0.06); pedestal.scale.y = ph; pedestal.position.set(T.centerX + 0.2, 0.06 + ph / 2, T.centerZ);
    foot.position.set(T.centerX + 0.2, 0.03, T.centerZ);
    tray.position.y = top - T.buckyGap;
  }

  // ---------- wall stand (column on the head wall, Bucky carriage moving up and down)
  const W = ROOM.wallStand;
  const stand = new THREE.Group(); scene.add(stand);
  const standCol = box(0.16, 2.2, 0.22, mat(COLORS.equip)); standCol.position.set(W.coverX - 0.27, 1.1, 0); stand.add(standCol);
  const standRail = box(0.04, 2.1, 0.08, mat(COLORS.rail)); standRail.position.set(W.coverX - 0.18, 1.1, 0); stand.add(standRail);
  const carriage = new THREE.Group(); stand.add(carriage);
  const housing = box(0.12, 0.62, 0.62, mat(COLORS.equip)); housing.position.set(W.coverX - 0.06, 0, 0); carriage.add(housing);
  const cover = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.56), mat(0x3a4656, { roughness: 0.5 })); cover.rotation.y = Math.PI / 2; cover.position.set(W.coverX + 0.001, 0, 0); carriage.add(cover);
  { // centring cross and the three AEC chambers marked on the cover, as on real wall stands
    const m = new THREE.LineBasicMaterial({ color: 0xc8d4e0 }), pts = [0, -0.27, 0, 0, 0.27, 0, 0, 0, -0.27, 0, 0, 0.27];
    const rect = (y, z, a, b) => pts.push(0, y - b, z - a, 0, y - b, z + a, 0, y - b, z + a, 0, y + b, z + a, 0, y + b, z + a, 0, y + b, z - a, 0, y + b, z - a, 0, y - b, z - a);
    rect(0.07, -0.09, 0.035, 0.035); rect(0.07, 0.09, 0.035, 0.035); rect(-0.05, 0, 0.035, 0.035);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const l = new THREE.LineSegments(g, m); l.position.set(W.coverX + 0.003, 0, 0); carriage.add(l);
  }
  const standHandle = box(0.03, 0.05, 0.3, mat(COLORS.accent)); standHandle.position.set(W.coverX - 0.02, -0.34, 0); carriage.add(standHandle);

  // ---------- ceiling tube crane
  const crane = new THREE.Group(); scene.add(crane);
  const railZ = [ROOM.tube.zMin - 0.18, ROOM.tube.zMax + 0.18], railY = S.height - 0.05;
  for (const z of railZ) { const r = box(ROOM.tube.xMax - ROOM.tube.xMin + 0.8, 0.08, 0.1, mat(COLORS.rail)); r.position.set((ROOM.tube.xMin + ROOM.tube.xMax) / 2, railY, z); crane.add(r); }
  const bridge = box(0.24, 0.1, railZ[1] - railZ[0] + 0.1, mat(COLORS.equip)); crane.add(bridge);
  const carriageT = box(0.36, 0.14, 0.34, mat(COLORS.equip)); crane.add(carriageT);
  const colOuter = box(0.17, 1, 0.17, mat(COLORS.equip)), colInner = box(0.13, 1, 0.13, mat(0xdfe6ed));
  const yoke = box(0.07, 1, 0.07, mat(0xcfd8e1)); crane.add(colOuter, colInner, yoke);
  // tube head: local frame y = away from the patient (opposite the beam), x = the tilt axle, z = toward the handle
  const head = new THREE.Group(); scene.add(head);
  const housingT = cyl(0.105, 0.105, 0.46, mat(COLORS.equip, { roughness: 0.35 }), 36); housingT.rotation.z = Math.PI / 2; housingT.position.set(0, 0.07, 0);
  const capM = mat(COLORS.accent, { roughness: 0.45 });
  const capA = cyl(0.11, 0.11, 0.03, capM, 36), capB = capA.clone(); capA.rotation.z = capB.rotation.z = Math.PI / 2; capA.position.set(0.245, 0.07, 0); capB.position.set(-0.245, 0.07, 0);
  const coll = box(0.22, 0.15, 0.22, mat(0xe3e9ef)); coll.position.set(0, -0.08, 0);
  const collFace = box(0.16, 0.1, 0.005, mat(COLORS.equipDark)); collFace.position.set(0, -0.08, 0.112);
  const knobM = mat(0x98a6b4), knobA = cyl(0.014, 0.014, 0.02, knobM, 16), knobB = knobA.clone(); knobA.rotation.x = knobB.rotation.x = Math.PI / 2; knobA.position.set(-0.04, -0.08, 0.122); knobB.position.set(0.04, -0.08, 0.122);
  const handleBar = box(0.3, 0.03, 0.03, mat(COLORS.equipDark)); handleBar.position.set(0, -0.025, 0.2);
  const handleL = box(0.025, 0.025, 0.09, mat(COLORS.equipDark)), handleR = handleL.clone(); handleL.position.set(-0.14, -0.025, 0.155); handleR.position.set(0.14, -0.025, 0.155);
  const window_ = box(0.1, 0.006, 0.1, mat(0x1f2933)); window_.position.set(0, -0.158, 0);
  const dial = new THREE.Group(); dial.position.set(0.29, 0.07, 0);
  const dialDisc = cyl(0.075, 0.075, 0.025, mat(0xf6f8fa), 40); dialDisc.rotation.z = Math.PI / 2; dial.add(dialDisc);
  const dialRim = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.008, 8, 40), mat(COLORS.accent)); dialRim.rotation.y = Math.PI / 2; dialRim.position.x = 0.013; dial.add(dialRim);
  const dialMark = box(0.006, 0.06, 0.012, mat(COLORS.equipDark)); dialMark.position.set(0.015, 0.03, 0); dial.add(dialMark);
  head.add(housingT, capA, capB, coll, collFace, knobA, knobB, handleBar, handleL, handleR, window_, dial);

  // ---------- image receptors
  const det = new THREE.Group(); scene.add(det);
  const detBody = box(1, 1, 1, mat(COLORS.detector, { roughness: 0.5 })); det.add(detBody);
  const detEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: COLORS.detectorEdge })); det.add(detEdges);
  const detMarks = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x9cc8f2 })); det.add(detMarks);
  const buckyIR = box(1, 1, 1, mat(0x2f3843)); scene.add(buckyIR);         // the detector inside the table / wall Bucky
  // see-through outline of the IR (for receptors hidden in a Bucky) and the collimated beam
  const irOutline = onOverlay(new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0x7fb6ee, dashSize: 0.02, gapSize: 0.012, depthTest: false, transparent: true, opacity: 0.9 })));
  const irCross = onOverlay(new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x7fb6ee, depthTest: false, transparent: true, opacity: 0.8 })));
  scene.add(irOutline, irCross);
  const beamGeo = new THREE.BufferGeometry();
  const beamMesh = onOverlay(new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: COLORS.beam, transparent: true, opacity: 0.11, depthWrite: false, side: THREE.DoubleSide })));
  const beamEdges = onOverlay(new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xf2c94c, transparent: true, opacity: 0.55, depthWrite: false })));
  const crLine = onOverlay(new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: COLORS.cr, depthTest: false, transparent: true, opacity: 0.95 })));
  const crDot = onOverlay(new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 8), new THREE.MeshBasicMaterial({ color: COLORS.cr, depthTest: false, transparent: true })));
  scene.add(beamMesh, beamEdges, crLine, crDot);
  // stool for seated set-ups
  const stool = new THREE.Group(); scene.add(stool);
  const seat = cyl(0.2, 0.2, 0.05, mat(COLORS.stool)), post = cyl(0.025, 0.025, 1, mat(0x8c99a6)), sbase = cyl(0.22, 0.24, 0.03, mat(0x46525e));
  stool.add(seat, post, sbase);
  // positioning aids from the body pose (pillow, sponge, supports): rebuilt when the set-up changes
  const aids = new THREE.Group(); scene.add(aids);
  const AID_COLORS = { pillow: 0xe4ebf2, sponge: 0x4fa79d, support: 0x4fa79d, legRest: 0x7d8a97 };
  let aidsKey = '';
  // free-standing vertical IR holder (cross-table work): a foot on the support surface, a post up to the IR and a clamp
  // along its lower edge. Local frame: x along the IR's horizontal edge, y up, z toward the tube.
  const holder = new THREE.Group(); scene.add(holder); holder.matrixAutoUpdate = false;
  const holderFoot = box(1, 1, 1, mat(COLORS.equip)), holderPost = box(1, 1, 1, mat(0x8c99a6)), holderClamp = box(1, 1, 1, mat(COLORS.equipDark));
  holder.add(holderFoot, holderPost, holderClamp);

  // ---------- picking
  const roles = new Map();
  const tag = (role, ...objs) => objs.forEach(o => o.traverse(c => { if (c.isMesh) roles.set(c, role); }));
  tag('tube-move', housingT, capA, capB, coll, collFace, knobA, knobB, handleBar, handleL, handleR, window_);
  tag('tube-height', colOuter, colInner, yoke, carriageT);
  tag('tube-angle', dial);
  tag('ir', detBody);
  tag('ir-bucky', trayBox, trayHandle);
  tag('ir-wall', housing, cover, standHandle);
  const pickables = [...roles.keys()];
  const HINT = {
    'tube-move': 'Tube head: drag to move the tube along or across the table. Shift-drag (or drag the column) to raise or lower it.',
    'tube-height': 'Tube column: drag up or down to raise or lower the tube (changes SID).',
    'tube-angle': 'Angle dial: turn it to angle the tube. The focal spot stays put, so the CR moves across the patient.',
    'ir': 'Detector: drag to place the image receptor.',
    'ir-bucky': 'Bucky tray: drag along the table to move the IR under the patient.',
    'ir-wall': 'Wall Bucky: drag up or down (or sideways) to place the IR behind the patient.',
  };
  const MOUSE_HINT = 'Drag the tube head to move it (Shift-drag or the column to raise or lower it), the dial to angle it, and the IR to place it. Drag empty space to look around; scroll or pinch to zoom.';
  const TOUCH_HINT = 'Drag the tube head to move it, the column to raise or lower it, the dial to angle it, and the IR to place it. One finger on empty space looks around; pinch to zoom, two fingers to pan.';
  let DEFAULT_HINT = window.matchMedia && matchMedia('(pointer: coarse)').matches ? TOUCH_HINT : MOUSE_HINT;

  // ---------- HUD
  hud.innerHTML = `
   <div class="rh-read" aria-live="polite"></div>
   <div class="rh-views" role="group" aria-label="Room viewpoint">
     <button type="button" data-v="operator">Operator</button><button type="button" data-v="head">Head end</button><button type="button" data-v="foot">Foot end</button><button type="button" data-v="far">Far side</button><button type="button" data-v="over">Overview</button>
   </div>
   <div class="rh-tog"><label><input type="checkbox" data-t="beam" checked> Beam</label><label><input type="checkbox" data-t="ir" checked> Show hidden IR</label><label><input type="checkbox" data-t="bev" checked> Tube view</label></div>
   <p class="rh-hint"></p>
   <section class="rh-bev" aria-label="Tube's-eye view">
     <div class="bev-head"><b>Tube's-eye view</b><button type="button" data-b="size" title="Larger view" aria-label="Larger view">&#x2922;</button></div>
     <div class="bev-img"><canvas class="bev-gl" aria-hidden="true"></canvas><canvas class="bev-ov" aria-hidden="true"></canvas></div>
     <div class="bev-read" aria-live="polite"></div>
   </section>`;
  const elRead = hud.querySelector('.rh-read'), elHint = hud.querySelector('.rh-hint');
  elHint.textContent = DEFAULT_HINT;
  // what is shown, remembered on this device (the tube's-eye view and its size)
  const UI_KEY = 'pxr_room_ui_v1', ui0 = (typeof STORE !== 'undefined' && STORE.readJSON(UI_KEY, null)) || {};
  const show = { beam: true, ir: true, bev: ui0.bev !== false, big: !!ui0.big };
  const saveUi = () => { if (typeof STORE !== 'undefined') STORE.writeJSON(UI_KEY, { bev: show.bev, big: show.big }); };
  hud.querySelector('[data-t="bev"]').checked = show.bev;
  hud.querySelectorAll('[data-t]').forEach(i => i.onchange = () => { show[i.dataset.t] = i.checked; if (i.dataset.t === 'bev') { saveUi(); layoutBev(); } apply(); });
  hud.querySelectorAll('[data-v]').forEach(b => b.onclick = () => goView(b.dataset.v));

  // ---------- tube's-eye view (beam's-eye view): what the focal spot "sees" along the CR, with the collimator light
  // field, its crosshair shadow, the IR behind the patient and the positioning landmark. Like the real light field it shows
  // only the patient's surface: the anatomy inside is seen on the radiograph, after the exposure. Its own small renderer, drawn
  // with the room on demand. Everything is projected from the focal spot, so the light field and crosshair outlines are
  // exact wherever they fall on the patient.
  const bev = hud.querySelector('.rh-bev'), bevImg = bev.querySelector('.bev-img'), bevGl = bev.querySelector('.bev-gl'), bevOv = bev.querySelector('.bev-ov'), bevRead = bev.querySelector('.bev-read');
  const bevSize = bev.querySelector('[data-b="size"]');
  let bevR = null;
  try { bevR = new THREE.WebGLRenderer({ canvas: bevGl, antialias: true }); bevR.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); bevR.outputColorSpace = THREE.LinearSRGBColorSpace; bevR.autoClear = false; bevR.setClearColor(0x1b2531, 1); }
  catch { bevR = null; }
  const bevCam = new THREE.PerspectiveCamera(20, 4 / 3, 0.05, 6);
  bevSize.onclick = () => { show.big = !show.big; saveUi(); layoutBev(); apply(); };
  bevImg.onclick = () => { if (bev.classList.contains('bev-flow')) return; show.big = !show.big; saveUi(); layoutBev(); apply(); };
  // size from the room's free space: below the readout, left of the toggles; larger on request
  function layoutBev() {
    const on = show.bev && !!bevR && !!model;
    bev.hidden = !on; host.classList.toggle('bev-on', on && !bev.classList.contains('bev-flow')); if (!on) return;
    const W = host.clientWidth, H = host.clientHeight, top = elRead.offsetTop + elRead.offsetHeight + 10;
    // a narrow room inside a wider page: no room for an overlay, so the view sits below the 3D room at full width.
    // The phone shell (< 600 px, styles/app.css) keeps the room full height and shows the view as a small inset instead.
    const flow = W > 0 && W < 560 && !matchMedia('(max-width:599px)').matches;
    if (flow && bev.parentNode !== host.parentNode) { host.after(bev); bev.classList.add('bev-flow'); }
    else if (!flow && bev.parentNode !== hud) { hud.appendChild(bev); bev.classList.remove('bev-flow'); }
    if (flow) {
      const w = Math.min(W, 460); bev.style.width = w + 'px'; host.style.setProperty('--bev-w', '0px'); host.classList.remove('bev-on');
      const h = Math.round(w * 0.75); bevImg.style.height = h + 'px'; bevR.setSize(w, h, false);
      bevOv.width = Math.round(w * (window.devicePixelRatio || 1)); bevOv.height = Math.round(h * (window.devicePixelRatio || 1));
      bevSize.hidden = true; return;
    }
    bevSize.hidden = false; host.classList.add('bev-on');
    const chrome = bev.querySelector('.bev-head').offsetHeight + bevRead.offsetHeight + 4, maxH = Math.max(90, H - top - 10 - chrome);
    let w = Math.min(W * (show.big ? 0.5 : 0.32), show.big ? 420 : 280, maxH / 0.75);
    w = Math.max(150, Math.floor(w));
    bev.style.width = w + 'px'; host.style.setProperty('--bev-w', w + 'px');
    const h = Math.round(w * 0.75); bevImg.style.height = h + 'px';
    bevR.setSize(w, h, false); bevOv.width = Math.round(w * (window.devicePixelRatio || 1)); bevOv.height = Math.round(h * (window.devicePixelRatio || 1));
    bevSize.setAttribute('aria-label', show.big ? 'Smaller view' : 'Larger view'); bevSize.title = show.big ? 'Smaller view' : 'Larger view';
  }
  const IN_M = 0.0254, f1 = v => (Math.round(v * 10) / 10).toString();
  const short = s => s.replace(/^the /, '').replace(/\s*\(.*\)$/, '').replace(/,.*$/, '');
  function bevSetCamera(m) {
    const f = V(m.focal), d = V(m.crDir).normalize(), up = V(m.ir.up);
    bevCam.position.copy(f); bevCam.up.copy(up.clone().addScaledVector(d, -up.dot(d)).normalize());
    bevCam.lookAt(f.clone().add(d)); bevCam.updateMatrixWorld(true);
    // frame the IR, the light field and the landmark with a margin
    const inv = bevCam.matrixWorldInverse, pts = [...m.field.map(V), V(m.ir.center)];
    const c = V(m.ir.center), R = V(m.ir.right), U = V(m.ir.up), [sw, sh] = m.ir.size;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pts.push(c.clone().addScaledVector(R, a * sw / 2).addScaledVector(U, b * sh / 2));
    if (m.target) pts.push(V(m.target.room));
    let tx = 0.02, ty = 0.02; const asp = bevCam.aspect;
    for (const p of pts) { const q = p.clone().applyMatrix4(inv), z = -q.z; if (z > 0.05) { tx = Math.max(tx, Math.abs(q.x) / z); ty = Math.max(ty, Math.abs(q.y) / z); } }
    const t = Math.max(ty, tx / asp) * 1.12;
    bevCam.fov = Math.max(6, Math.min(80, 2 * Math.atan(t) * 180 / Math.PI));
    bevCam.near = 0.05; bevCam.far = Math.max(1, f.distanceTo(c) + 1); bevCam.updateProjectionMatrix();
  }
  function bevOverlay(m, learn) {
    const ctx = bevOv.getContext('2d'), Wp = bevOv.width, Hp = bevOv.height, k = Wp / bevOv.clientWidth || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, Wp, Hp);
    const P = p => { const q = (p.isVector3 ? p.clone() : V(p)).project(bevCam); return [(q.x + 1) / 2 * Wp, (1 - q.y) / 2 * Hp]; };
    const fc = m.field.map(P), path = pts => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); };
    // outside the light field is darker, as on a real collimator light; the field is slightly warm
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, Wp, Hp); fc.slice().reverse().forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
    ctx.fillStyle = 'rgba(6,12,20,0.55)'; ctx.fill('evenodd'); ctx.restore();
    path(fc); ctx.fillStyle = 'rgba(255,236,170,0.10)'; ctx.fill(); ctx.lineWidth = 1.5 * k; ctx.strokeStyle = 'rgba(255,244,214,0.95)'; ctx.stroke();
    // crosshair shadow through the field centre, along the field's axes
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    ctx.beginPath(); const h0 = mid(fc[0], fc[3]), h1 = mid(fc[1], fc[2]), v0 = mid(fc[0], fc[1]), v1 = mid(fc[3], fc[2]);
    ctx.moveTo(...h0); ctx.lineTo(...h1); ctx.moveTo(...v0); ctx.lineTo(...v1); ctx.lineWidth = 1.6 * k; ctx.strokeStyle = 'rgba(12,16,22,0.85)'; ctx.stroke();
    // IR outline (dashed: behind the patient) and its centre
    const c = V(m.ir.center), R = V(m.ir.right), U = V(m.ir.up), [sw, sh] = m.ir.size;
    const ic = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => P(c.clone().addScaledVector(R, a * sw / 2).addScaledVector(U, b * sh / 2)));
    path(ic); ctx.setLineDash([6 * k, 4 * k]); ctx.lineWidth = 1.5 * k; ctx.strokeStyle = 'rgba(127,182,238,0.95)'; ctx.stroke(); ctx.setLineDash([]);
    const icc = P(c); ctx.beginPath(); ctx.moveTo(icc[0] - 5 * k, icc[1]); ctx.lineTo(icc[0] + 5 * k, icc[1]); ctx.moveTo(icc[0], icc[1] - 5 * k); ctx.lineTo(icc[0], icc[1] + 5 * k); ctx.lineWidth = 1.2 * k; ctx.stroke();
    // the CR: a point at the crosshair centre
    const cr = P(m.crOnIR); ctx.beginPath(); ctx.arc(cr[0], cr[1], 3.2 * k, 0, Math.PI * 2); ctx.fillStyle = '#ff4d8d'; ctx.fill();
    // the positioning landmark (learning mode only), and the CR's miss of it
    if (learn && m.target) {
      const t = P(m.target.room), off = m.target.missIn >= 0.25;
      if (off) { ctx.beginPath(); ctx.moveTo(...cr); ctx.lineTo(...t); ctx.setLineDash([3 * k, 3 * k]); ctx.lineWidth = 1.3 * k; ctx.strokeStyle = 'rgba(38,181,165,0.95)'; ctx.stroke(); ctx.setLineDash([]); }
      ctx.beginPath(); ctx.arc(t[0], t[1], 6.5 * k, 0, Math.PI * 2); ctx.lineWidth = 2 * k; ctx.strokeStyle = '#26B5A5'; ctx.stroke();
      const label = short(m.target.label); if (label) {
        ctx.font = `${600} ${11 * k}px system-ui, sans-serif`; const tw = ctx.measureText(label).width, px = 5 * k, bh = 16 * k;
        let lx = t[0] + 9 * k, ly = t[1] - 9 * k - bh; if (lx + tw + 2 * px > Wp) lx = t[0] - 9 * k - tw - 2 * px; lx = Math.max(2 * k, Math.min(Wp - tw - 2 * px - 2 * k, lx)); if (ly < 0) ly = t[1] + 9 * k;
        ctx.fillStyle = 'rgba(16,28,44,0.88)'; ctx.fillRect(lx, ly, tw + 2 * px, bh); ctx.fillStyle = '#E9EFF5'; ctx.textBaseline = 'middle'; ctx.fillText(label, lx + px, ly + bh / 2);
      }
    }
  }
  function bevText(m, learn) {
    const fi = m.fieldInfo, lines = [];
    if (learn && m.target) {
      const name = short(m.target.label) || 'the landmark';
      lines.push(m.target.missIn < 0.25 ? `<div class="ok">CR on target: ${name}</div>`
        : `<div>CR misses ${name} by <b>${f1(m.target.missIn)} in</b>${m.target.parts.length ? ': ' + m.target.parts.map(p => `${f1(p.in)} in ${p.dir}`).join(', ') : ''}</div>`);
    }
    // the field size is on the collimator in any mode; whether it stays on the IR is part of the graded collimation, so it is a learning-mode hint
    if (fi) lines.push(`<div>Field <b>${f1(fi.w)} × ${f1(fi.h)} in</b>${!learn ? '' : ' · ' + (fi.pastIn > 0.05 ? `<span class="warn">${f1(fi.pastIn)} in past the IR edge</span>` : 'within the IR')}</div>`);
    bevRead.innerHTML = lines.join('');
  }
  function bevRender() {
    if (bev.hidden || !bevR || !model) return;
    const learn = api.learning(), m = model;
    bevCam.aspect = (bevImg.clientWidth || 4) / (bevImg.clientHeight || 3); bevSetCamera(m);
    bevR.clear();
    const hidden = [head, crane, beamMesh, beamEdges, crLine, crDot].filter(o => o.visible); hidden.forEach(o => o.visible = false);
    bevCam.layers.set(0); bevR.render(scene, bevCam);
    hidden.forEach(o => o.visible = true);
    api.renderPatient(bevR, bevCam, LIGHT_DIR);
    bevOverlay(m, learn);
  }

  // ---------- state from the bridge
  let model = null, detentNote = '', warn = '';
  const fmt = v => (Math.round(v * 10) / 10).toFixed(1);
  function apply() {
    const m = model;
    if (!m) { [head, det, buckyIR, irOutline, irCross, beamMesh, beamEdges, crLine, crDot, stool, aids, holder].forEach(o => o.visible = false); elRead.innerHTML = '<b>No 3D set-up for this projection.</b>'; layoutBev(); request(); return; }
    layoutTable(m.tableTop);
    // tube crane: bridge over the focal spot, telescoping column down to the yoke above the tube head
    const f = V(m.focal), top = railY - 0.07, yokeTop = f.y + 0.3;
    bridge.position.set(f.x, railY - 0.06, (railZ[0] + railZ[1]) / 2); carriageT.position.set(f.x, top - 0.06, f.z);
    const colTop = top - 0.12, colLen = Math.max(0.05, colTop - yokeTop), outerLen = Math.min(colLen, 0.7);
    colOuter.scale.y = outerLen; colOuter.position.set(f.x, colTop - outerLen / 2, f.z);
    colInner.scale.y = colLen; colInner.position.set(f.x, colTop - colLen / 2, f.z);
    yoke.scale.y = 0.24; yoke.position.set(f.x, f.y + 0.18, f.z);
    // tube head orientation: y opposite the beam, x along the tilt axle
    const yAx = V(m.crDir).negate().normalize(), xAx = V(m.axle).sub(yAx.clone().multiplyScalar(V(m.axle).dot(yAx))).normalize(), zAx = new THREE.Vector3().crossVectors(xAx, yAx);
    if (zAx.dot(V([0, 0, 1]).sub(f.clone().setY(0)).setY(0)) < -1e9) zAx.negate();
    head.matrix.makeBasis(xAx, yAx, zAx).setPosition(f); head.matrixAutoUpdate = false; head.visible = true;
    const side = xAx.z >= -1e-6 ? 1 : -1;   // the angle dial is on the operator's side of the housing
    dial.position.x = 0.29 * side; dial.scale.x = side;
    // the IR
    const c = V(m.ir.center), n = V(m.ir.normal), R = V(m.ir.right), U = V(m.ir.up), [sw, sh] = m.ir.size;
    const basis = new THREE.Matrix4().makeBasis(R, n, new THREE.Vector3().crossVectors(R, n));
    const D = ROOM.detector, hidden = m.receptor === 'tableBucky' || m.receptor === 'wallBucky';
    det.visible = !hidden; buckyIR.visible = hidden;
    if (!hidden) {
      det.matrixAutoUpdate = false; det.matrix.copy(basis).setPosition(c.clone().addScaledVector(n, D.sensorDepth - D.thickness / 2));
      detBody.scale.set(sw, D.thickness, sh); detEdges.scale.set(sw, D.thickness, sh);
      const y = D.thickness / 2 + 0.0008, a = 0.04;   // centre cross and a "top of IR" mark on the detector's surface
      detMarks.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-a, y, 0, a, y, 0, 0, y, -a, 0, y, a, -0.03, y, -sh / 2 + 0.02, 0, y, -sh / 2 + 0.05, 0, y, -sh / 2 + 0.05, 0.03, y, -sh / 2 + 0.02], 3));
    } else {
      buckyIR.matrixAutoUpdate = false; buckyIR.matrix.copy(basis).scale(new THREE.Vector3(sw, 0.012, sh)).setPosition(c.clone().addScaledVector(n, -0.004));
    }
    tray.position.x = m.receptor === 'tableBucky' ? c.x : T.centerX + 0.6;
    tray.position.z = T.centerZ;
    carriage.position.set(0, m.receptor === 'wallBucky' ? Math.min(W.maxCenterY, Math.max(W.minCenterY, c.y)) : 1.2, m.receptor === 'wallBucky' ? c.z : W.centerZ);
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => c.clone().addScaledVector(R, a * sw / 2).addScaledVector(U, b * sh / 2));
    irOutline.geometry.setFromPoints(corners); irOutline.computeLineDistances(); irOutline.visible = show.ir && hidden;
    irCross.geometry.setFromPoints([c.clone().addScaledVector(R, -0.05), c.clone().addScaledVector(R, 0.05), c.clone().addScaledVector(U, -0.05), c.clone().addScaledVector(U, 0.05)]); irCross.visible = show.ir && hidden;
    // beam: collimated pyramid from the focal spot to the field on the IR plane, and the CR
    const fc = m.field.map(V), ir = V(m.crOnIR);
    beamGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(i => [f.x, f.y, f.z, fc[i].x, fc[i].y, fc[i].z, fc[(i + 1) % 4].x, fc[(i + 1) % 4].y, fc[(i + 1) % 4].z]), 3)); beamGeo.computeBoundingSphere();
    beamEdges.geometry.setFromPoints([0, 1, 2, 3].flatMap(i => [f, fc[i], fc[i], fc[(i + 1) % 4]]));
    crLine.geometry.setFromPoints([f, ir]); crDot.position.copy(V(m.crEntry));
    beamMesh.visible = beamEdges.visible = show.beam; crLine.visible = crDot.visible = true;
    // stool
    stool.visible = !!m.stool;
    if (m.stool) { const s = m.stool; seat.position.set(s.x, s.top - 0.025, s.z); post.scale.y = Math.max(0.05, s.top - 0.08); post.position.set(s.x, 0.03 + (s.top - 0.08) / 2, s.z); sbase.position.set(s.x, 0.015, s.z); }
    // positioning aids
    const ak = JSON.stringify(m.supports || []);
    if (ak !== aidsKey) {
      aidsKey = ak;
      while (aids.children.length) { const o = aids.children.pop(); o.geometry.dispose(); o.material.dispose(); }
      for (const a of m.supports || []) { const b = box(a.size[0], a.size[1], a.size[2], mat(AID_COLORS[a.kind] ?? 0xdfe6ed, { roughness: 0.92 })); b.position.set(a.center[0], a.center[1], a.center[2]); b.userData.label = a.label; aids.add(b); }
    }
    aids.visible = true;
    // vertical IR holder
    holder.visible = m.receptor === 'verticalIR';
    if (holder.visible) {
      const up = new THREE.Vector3(0, 1, 0), hz = n.clone().setY(0).normalize(), hx = new THREE.Vector3().crossVectors(up, hz);
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => c.clone().addScaledVector(R, a * sw / 2).addScaledVector(U, b * sh / 2));
      const bottom = Math.min(...corners.map(p => p.y)), len = Math.max(...corners.map(p => p.dot(hx))) - Math.min(...corners.map(p => p.dot(hx)));
      const onTable = Math.abs(c.z - T.centerZ) < T.width / 2 && Math.abs(c.x - T.centerX) < T.length / 2, surf = onTable ? m.tableTop : 0;
      const h = Math.max(0.01, bottom - surf), back = -(D.thickness - D.sensorDepth) - 0.02;
      holder.matrix.makeBasis(hx, up, hz).setPosition(c.x, 0, c.z);
      holderFoot.scale.set(Math.min(0.3, len * 0.6), 0.02, 0.18); holderFoot.position.set(0, surf + 0.01, back - 0.04);
      holderPost.scale.set(0.035, h, 0.03); holderPost.position.set(0, surf + h / 2, back);
      holderClamp.scale.set(len * 0.9, 0.025, 0.04); holderClamp.position.set(0, bottom - 0.0125, back + 0.012);
    }
    // readouts
    const r = m.readout, learn = api.learning();
    warn = !m.reach ? 'The tube cannot reach this position in this room (outside the crane\'s travel).' : (m.notes[0] || '');
    elRead.innerHTML = `<div class="rh-st">${m.stationLabel} · ${m.receptorLabel}</div>
      <div><span>SID</span><b>${fmt(r.sid)} in</b>${detentNote.includes('SID') ? '<em>detent</em>' : ''}</div>
      <div><span>Tube angle</span><b>${r.angleText}</b></div>
      ${learn ? `<div><span>OID (part to IR)</span><b>${fmt(r.oid)} in</b></div>` : ''}
      ${typeof XR !== 'undefined' && XR.OID_DEV ? `<div><span>Magnification uses</span><b>${XR.OID_SOURCE === 'room' ? 'room OID' : 'fixed ' + fmt(m.oidTableIn) + ' in'}</b><em>dev</em></div>` : ''}
      <div><span>CR to IR centre</span><b>${r.crToIr < 0.25 ? 'centred' : fmt(r.crToIr) + ' in'}</b></div>
      ${warn ? `<div class="rh-warn">${warn}</div>` : ''}`;
    bevText(m, learn); layoutBev();
    request();
  }

  // ---------- camera
  let tween = null;
  function viewPose(name) {
    const m = model, p = m ? V(m.part) : new THREE.Vector3(0, 0.9, 0), f = m ? V(m.focal) : p.clone().setY(1.8);
    const target = p.clone().lerp(f, 0.42);
    const d = { operator: [0.6, 0, 2.6], head: [-2.4, 0, 0.4], foot: [2.4, 0, -0.4], far: [-0.3, 0, -2.2], over: [2.6, 0, 2.7] }[name] || [0.6, 0, 2.6];
    const pos = new THREE.Vector3(p.x + d[0], name === 'over' ? 2.7 : 1.55, p.z + d[2]);
    pos.x = Math.min(S.xMax - 0.1, Math.max(S.xMin + 0.25, pos.x)); pos.z = Math.min(S.zMax - 0.1, Math.max(S.zMin + 0.25, pos.z));
    return { pos, target };
  }
  function goView(name, instant) {
    const { pos, target } = viewPose(name);
    if (instant) { camera.position.copy(pos); controls.target.copy(target); controls.update(); request(); return; }
    const p0 = camera.position.clone(), t0 = controls.target.clone(), start = performance.now(), dur = 520;
    tween = () => { const k = Math.min(1, (performance.now() - start) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      camera.position.lerpVectors(p0, pos, e); controls.target.lerpVectors(t0, target, e); controls.update(); if (k >= 1) tween = null; };
    request();
  }
  controls.addEventListener('change', () => { // keep the camera inside the room and above the floor
    const c = camera.position, t = controls.target;
    c.x = Math.min(S.xMax + 1.5, Math.max(S.xMin + 0.12, c.x)); c.z = Math.min(S.zMax + 1.5, Math.max(S.zMin + 0.12, c.z)); c.y = Math.min(S.height - 0.1, Math.max(0.15, c.y));
    t.x = Math.min(S.xMax, Math.max(S.xMin, t.x)); t.z = Math.min(S.zMax, Math.max(S.zMin, t.z)); t.y = Math.min(2.4, Math.max(0.05, t.y));
    request();
  });

  // ---------- rendering on demand
  let raf = 0;
  function request() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame() {
    raf = 0; if (tween) { tween(); request(); }
    renderer.clear();
    camera.layers.set(0); renderer.render(scene, camera);
    if (model) api.renderPatient(renderer, camera, LIGHT_DIR);
    camera.layers.set(OVERLAY); renderer.render(scene, camera);
    bevRender();
  }
  const ro = new ResizeObserver(() => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); layoutBev(); request(); });
  ro.observe(host);

  // ---------- direct manipulation
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const setRay = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); };
  const hitAt = e => { setRay(e); const h = ray.intersectObjects(pickables, false).find(x => x.object.visible && visibleChain(x.object)); return h ? { role: roles.get(h.object), point: h.point } : null; };
  // a fingertip covers several millimetres: for touch and pen, also try points around the contact (nearest ring first)
  const hitRole = e => {
    const h = hitAt(e); if (h || e.pointerType === 'mouse' || !e.pointerType) return h;
    for (const r of [10, 20]) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, p = { clientX: e.clientX + r * Math.cos(a), clientY: e.clientY + r * Math.sin(a) }; const q = hitAt(p); if (q) { setRay(e); return q; } }
    setRay(e); return null;
  };
  const visibleChain = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const toScreen = p => { const q = p.clone().project(camera), r = canvas.getBoundingClientRect(); return new THREE.Vector2(r.left + (q.x + 1) / 2 * r.width, r.top + (1 - q.y) / 2 * r.height); };
  const planeHit = plane => { const p = new THREE.Vector3(); return ray.ray.intersectPlane(plane, p) ? p : null; };
  let drag = null, hover = null;
  const highlight = role => {
    for (const [o, r] of roles) { const on = role && r === role; if (o.material.emissive) { if (!o.userData.mat0) { o.userData.mat0 = o.material; o.material = o.material.clone(); } o.material.emissive.setHex(on ? COLORS.hover : 0x000000); o.material.emissiveIntensity = on ? 0.45 : 0; } }
    request();
  };
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType && e.pointerType !== 'mouse' && DEFAULT_HINT !== TOUCH_HINT) { DEFAULT_HINT = TOUCH_HINT; if (!drag) elHint.textContent = DEFAULT_HINT; }
    if (!model || e.button !== 0) return;
    if (drag) { e.preventDefault(); e.stopImmediatePropagation(); return; }   // a second finger while moving equipment: ignored
    const h = hitRole(e); if (!h) return;
    controls.enabled = false; try { canvas.setPointerCapture(e.pointerId); } catch { } e.preventDefault(); canvas.focus();
    const f = V(model.focal), m = model;
    const role = h.role === 'tube-move' && e.shiftKey ? 'tube-height' : h.role;
    if (role === 'tube-move') {      // map pointer motion to longitudinal (x) / transverse (z) travel through their on-screen directions; the damping
      // term keeps an axis seen nearly end-on (camera at tube height) from jumping, unlike a floor-plane ray hit
      const px = p => { const q = p.clone().project(camera), r = canvas.getBoundingClientRect(); return new THREE.Vector2((q.x + 1) / 2 * r.width, (1 - q.y) / 2 * r.height); };
      const o = px(f), sx = px(f.clone().add(new THREE.Vector3(1, 0, 0))).sub(o), sz = px(f.clone().add(new THREE.Vector3(0, 0, 1))).sub(o);
      drag = { role, x0: e.clientX, y0: e.clientY, sx, sz, lam: Math.pow(0.2 * Math.max(sx.length(), sz.length()), 2), focal: f, ang: m.readout.angle };
    }
    else if (role === 'tube-height') { const n = camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize(); const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, f); drag = { role, plane, start: planeHit(plane) || h.point, focal: f, ang: m.readout.angle }; }
    else if (h.role === 'tube-angle') {
      // turning the dial: pointer motion along the dial's rim (as seen on screen) at a steady 0.35 deg per pixel.
      // +1 deg of the angle control is a rotation of angSign deg about the axle (see beamFromTable).
      const ax = V(m.axle).normalize(), c = dial.getWorldPosition(new THREE.Vector3()), g = h.point.clone();
      const g1 = g.clone().sub(c).applyAxisAngle(ax, (m.angSign || 1) * Math.PI / 180).add(c);
      const tan = toScreen(g1).sub(toScreen(g)), ok = tan.length() > 0.05;
      drag = { role: h.role, x0: e.clientX, y0: e.clientY, tan: ok ? tan.normalize() : new THREE.Vector2(0, -1), focal: f, ang: m.readout.angle };
    }
    else if (h.role === 'ir' || h.role === 'ir-bucky' || h.role === 'ir-wall') {
      const c = V(m.ir.center), n = h.role === 'ir-wall' ? new THREE.Vector3(1, 0, 0) : h.role === 'ir-bucky' ? new THREE.Vector3(0, 1, 0) : V(m.ir.normal);
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, h.role === 'ir' ? c : h.point); drag = { role: h.role, plane, start: planeHit(plane) || h.point, center: c };
    }
    drag.pointerId = e.pointerId;
    highlight(h.role); elHint.textContent = HINT[role];
  }, { capture: true });
  canvas.addEventListener('pointermove', e => {
    if (!drag) { if (e.pointerType && e.pointerType !== 'mouse') return; const h = model ? hitRole(e) : null, r = h ? h.role : null; if (r !== hover) { hover = r; highlight(r); canvas.style.cursor = r ? (r === 'tube-height' ? 'ns-resize' : r === 'tube-angle' ? 'alias' : 'grab') : ''; elHint.textContent = r ? HINT[r] : DEFAULT_HINT; } return; }
    if (e.pointerId !== drag.pointerId) return;
    setRay(e); canvas.style.cursor = 'grabbing';
    const d = drag;
    if (d.role === 'tube-move' || d.role === 'tube-height') {
      const nf = d.focal.clone();
      if (d.role === 'tube-move') {   // damped least squares: [sx sz][a b]^T = pointer delta
        const dx = e.clientX - d.x0, dy = e.clientY - d.y0, a11 = d.sx.dot(d.sx) + d.lam, a22 = d.sz.dot(d.sz) + d.lam, a12 = d.sx.dot(d.sz);
        const b1 = d.sx.x * dx + d.sx.y * dy, b2 = d.sz.x * dx + d.sz.y * dy, det = a11 * a22 - a12 * a12;
        nf.x += (a22 * b1 - a12 * b2) / det; nf.z += (a11 * b2 - a12 * b1) / det;
      } else { const p = planeHit(d.plane); if (!p) return; nf.y += p.y - d.start.y; }
      const L = ROOM.tube; nf.x = Math.min(L.xMax, Math.max(L.xMin, nf.x)); nf.y = Math.min(L.yMax, Math.max(L.yMin, nf.y)); nf.z = Math.min(L.zMax, Math.max(L.zMin, nf.z));
      const r = api.setTube(nf.toArray(), d.ang, { snapSid: true, snapCenter: d.role === 'tube-move' });
      detentNote = r.ok ? [r.detent.sid ? 'SID' : '', r.detent.x || r.detent.y ? 'centre' : ''].join(' ') : ''; if (!r.ok) elHint.textContent = 'Stopped: ' + r.reason + '.';
    } else if (d.role === 'tube-angle') {
      let deg = d.ang + ((e.clientX - d.x0) * d.tan.x + (e.clientY - d.y0) * d.tan.y) * 0.35;
      if (Math.abs(deg) < 1.5) deg = 0;   // detent at perpendicular
      api.setTube(d.focal.toArray(), deg, {});
    } else {
      const p = planeHit(d.plane); if (!p) return; const delta = p.sub(d.start), nc = d.center.clone();
      if (d.role === 'ir-bucky') nc.x += delta.x; else if (d.role === 'ir-wall') { nc.y += delta.y; nc.z += delta.z; } else nc.add(delta);
      api.setIR(nc.toArray());
    }
  });
  const endDrag = e => { if (!drag || e.pointerId !== drag.pointerId) return; drag = null; controls.enabled = true; canvas.style.cursor = ''; try { canvas.releasePointerCapture(e.pointerId); } catch { } highlight(null); hover = null; elHint.textContent = DEFAULT_HINT; detentNote = ''; apply(); };
  canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', () => { if (!drag && hover) { hover = null; highlight(null); elHint.textContent = DEFAULT_HINT; } });
  canvas.addEventListener('dblclick', e => { if (!model) return; setRay(e); const h = ray.intersectObjects(scene.children, true)[0]; const t = h ? h.point : V(model.part); const t0 = controls.target.clone(), s = performance.now(); tween = () => { const k = Math.min(1, (performance.now() - s) / 380); controls.target.lerpVectors(t0, t, k); controls.update(); if (k >= 1) tween = null; }; request(); });
  // keyboard: arrows move the tube (left/right along the table, up/down across it), PageUp/PageDown height, [ ] angle
  canvas.addEventListener('keydown', e => {
    if (!model) return; const step = e.shiftKey ? 0.05 : 0.01, f = V(model.focal), a = model.readout.angle; let used = true;
    if (e.key === 'ArrowLeft') f.x -= step; else if (e.key === 'ArrowRight') f.x += step; else if (e.key === 'ArrowUp') f.z -= step; else if (e.key === 'ArrowDown') f.z += step;
    else if (e.key === 'PageUp') f.y += step; else if (e.key === 'PageDown') f.y -= step;
    else if (e.key === '[' || e.key === ']') { api.setTube(f.toArray(), a + (e.key === ']' ? 1 : -1) * (e.shiftKey ? 5 : 1), {}); e.preventDefault(); return; }
    else used = false;
    if (used) { e.preventDefault(); api.setTube(f.toArray(), a, {}); }
  });

  return {
    update(m, o = {}) { model = m; apply(); if (o.reframe && m) goView('operator', !this._shown); this._shown = true; },
    view: goView,
    dispose() { ro.disconnect(); controls.dispose(); renderer.dispose(); if (bevR) bevR.dispose(); bev.remove(); },
    _debug: { camera, controls, scene, renderer, request, bevCam, bevR },
  };
}

window.PXRoom = Object.freeze({ create: createRoomView });
