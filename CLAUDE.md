# PositionXR

Interactive 3D radiography positioning and education platform for radiologic technology students.
It began as a single-file "Virtual positioning lab" (kept untouched in `_original/`, git-ignored, and as the first commit).

## Commands

```powershell
npm start          # dev server at http://localhost:8765/  (node tools/serve.mjs)
npm test           # unit tests (node --test tests/unit/)
npm run build:web  # shippable copy in www/ (production config; build:web:dev for development)
npm run serve:www  # serve www/ at http://localhost:8766/ to check the build
```

If `npm`/`node` are not on PATH in an old shell, use `"C:\Program Files\nodejs\node.exe" tools/serve.mjs`.
The app must be served over HTTP (it fetches its binary assets); opening `index.html` from disk does not work.
`/_original/positioning-lab.html` is served too, for side-by-side comparison with the original.

## Architecture (current state)

- **No framework, no bundler, no npm dependencies.** Static files only; deployable to any static host.
- **Three.js 0.187.0 (r187), vendored** in `vendor/three/` (unmodified files, version and npm integrity in
  `vendor/three/VERSION.md`), loaded through the import map in `index.html` (`three`, `three/addons/`).
  `src/core/three-bridge.mjs` exposes it as the global `THREE` (with `THREE.GLTFLoader`) for the classic scripts,
  with colour management off and the figure renderer set to linear output and x PI light intensities, to keep the
  r147 look. **supabase-js 2.45.4** is vendored in `vendor/supabase/` (identical to the jsDelivr file it replaced;
  accounts only; the app works without it). Nothing loads code from another host; `tools/build-web.mjs` fails if
  anything would.
- **Build and platforms** (docs/MOBILE-PLAN.md): `tools/build-web.mjs` copies the shipped files (index.html, src,
  styles, vendor, assets; no .md) into `www/` (git-ignored), writes the environment from `config/environments.json`
  into its copy of `config.js` (env, version, build id) and `www/build-info.json`. `www/` is what a web host serves
  and what Capacitor will package. `src/platform/platform.js` (`PXP`) is the platform adapter: storage strings
  (used by `STORE`), network status, app lifecycle; web implementation now, native ones later. Core code (positioning,
  imaging, grading) never calls it.
- **ES modules** (`*.mjs`) run first, then the **classic scripts**, all marked `defer`, in document order. Classic
  scripts share one global scope; a script may only *use at load time* what earlier scripts (or the modules'
  globals `THREE`, `PXWorld`) defined. Subsystems move to ES modules as they are rebuilt.
- **World model** (`src/world/`, ES modules, pure, unit-tested in Node): `beam-geometry.mjs` computes the focal
  spot, CR, IR plane, SID/OID and magnification. Exposed to classic scripts as `PXWorld.BeamGeometry`
  (`world-global.mjs`). The x-ray renderer takes its beam from it. **SID is measured focal spot to IR along the
  CR** (`XR.SID_MODE='receptor'`); the original app put the IR a further OID behind SID (`'object'`, kept only
  for comparison).
- **Room model** (`src/world/room-layout.mjs`, pure, unit-tested): generic room dimensions, the station for each
  projection (table, wall stand, cross-table, seated, long-sitting, floor detector), the receptor (Bucky only for grid
  exams), the rigid patient-to-room transform and resting placement. Exposed as `PXWorld.RoomLayout`.
- **Positioning techniques** (Phase 3d; `src/world/positioning-techniques.mjs` = `PXWorld.Techniques`, pure,
  unit-tested): how a projection is done (body position, equipment TB/TT/WB/VIR/PORT, station, receptor, beam, body
  pose, overrides of the projection's values). Migrated so far: `kneeLat` (lateral recumbent default;
  cross-table with a vertical IR) and the rest of the lower limb (knee, ankle, foot: supine on the table, IR on the
  tabletop; the foot also "seated, IR on the floor"); every other projection gets one "standard" technique from its
  old station.
  `st.ptech` + `ptechSync()` (`src/positioning/positioning-technique.js`) keep `PJ[st.pj]` = base values + the selected
  technique's overrides (`PJ_BASE` keeps the originals); a default technique must have no overrides.
- **Body poses** (`src/scene/body-pose.js`, `bodyPose()` at the end of `figPose`): for a technique with a `pose`, rests
  the figure on its supports by skin contact (support plane from the trunk, limbs lowered onto it, waist sag, neck onto
  a pillow, aids in `BODY.supports` drawn in the room). Supine poses (`supineLeg`, `supineFoot`) keep the exam leg's
  projection pose and lay the body down around it (`bodyPivot` about that leg's hip; the foot pose is solved from the
  fixed foot up); the buttocks may sink `BODY_PAD` (2.5 cm) into the table pad. The pose reports its support plane in
  `BODY.info.plane`, and the room rests that plane on the tabletop (`restY` in `placePatient`), so incompressible
  soft tissue does not lift the patient. Solutions are cached by the pose inputs (bone rotations and the Hips position).
- **3D room** (`src/scene/room-view.mjs` = `PXRoom`; `src/scene/room-bridge.js` = `roomModel()`, `roomUpdate()`): the
  main viewport. Own WebGL renderer, render on demand; the figure is drawn into it from `FIG.sc` through a
  patient-space camera. Dragging equipment writes `st.cr/st.sid/st.ang/st.ir` and calls `changed()`, so grading and
  the radiograph see the room set-up. `XR.OID_SOURCE`: 'table' (default; per body part, `OID_IN` in `expose.js`) or
  'room' (OID measured in the room). The fixed values are a temporary compatibility measure (user decision
  2026-12-13): the room OID becomes the source of truth once 3d/3e make positioning and anatomy accurate. For
  development, `?oid=room` / `?oid=table` in the URL switches it and shows the source in the room readout.
- **Tube's-eye view** (in `room-view.mjs`): inset camera at the focal spot along the CR; patient surface only (never
  the bones: anatomy is seen on the radiograph), light field, crosshair, IR outline; in Learning mode the graded CR
  target (`roomModel().target`, from `anTarget`) and the miss in anatomical words (`roomMissWords`). Below the room
  on screens under 560 px. Settings in `pxr_room_ui_v1`.
- **Workstation interface** (`index.html`, `styles/app.css`): one grid `.ws` with named areas (rail, props, stage,
  side, guide, actions) rearranged at 1280 px, 900 px and 600 px (see the header of `app.css`). Element ids are the
  scripts' contract: keep them when moving markup. Theme tokens in `:root` / `[data-theme="light"]`; `body.exam`
  switches the accent to the exam blue. `body.film-open` shows the radiograph overlay under 1280 px; `body.props-off`
  hides the settings panel (clicking the open rail group). The 2D table/side views live in the "2D views" group.
  Phones (< 600 px, `PHONE` in `workstation.js`): bottom navigation; `body.ph-adjust` (Adjust sheet) and
  `body.view-exams` (Exams view; the mode switch, exam picker and technique bar are moved there and back by
  `PHONE.place()`); slider steppers `.stp`. Body state classes must not reuse an element's class name.
- **Radiograph display vs acquisition**: `xrDisplay(j)` in `expose.js` decides only how the image is shown (PA as if
  facing the patient; laterals facing left, mirrored when needed; side marker; orientation note). It must never change
  patient position, beam, IR, grading or the acquired image (the sweep captures the acquired image).
- **Side of a lateral**: `defSide(key)` in `state.js` (left lateral for `chestLat`, `spTLat`); `latView(g)` in
  `figure.js` picks the 'sr' frame (IR on the patient's left) for those groups when `st.ps==='L'`.
- **X-ray soft tissue of the hand and forearm** (`src/imaging/xray-skin.js`): the x-ray skin is skinned to the
  figure's runtime hand rigs, and each x-ray digit is fitted rigidly into its skin finger, so bones stay inside the
  soft tissue. `?xskin=0` keeps the old rigid meshes for comparison.
- **Assets** were base64 strings in the HTML; now real files fetched at startup by `src/core/assets.js`:
  - `assets/models/patient.glb`: skinned human figure (35.6k vertices, 24 bones, no finger bones). Slimmed with
    `tools/slim-model.mjs` (unused textures and run/walk animations removed: 2.58 MB to 2.04 MB).
  - `assets/xray/skeleton.bin`: quantized BodyParts3D meshes (30 parts: skull, spine, ribs, limbs, lungs, heart);
    layout described by `XR_META` in `src/imaging/xray-init.js`.

### Module map (load order)

| File | Contents |
|---|---|
| `src/core/config.js` | `APP_CONFIG`: product name, storage key prefix, Supabase URL and publishable key |
| `src/core/assets.js` | `ASSETS`, `loadAssets()` |
| `src/platform/platform.js` | `PXP`: platform adapter (web implementation): storage, network, lifecycle |
| `src/services/storage.js` | `STORE`: all device persistence (JSON read/write/append, never throws) |
| `src/core/base.js` | `$`, `rad`, `clamp`, `S` (20 px = 1 in), `CX/CY` |
| `src/legacy/svg-anatomy*.js` | Original 2D SVG anatomy (fallback drawings, labels, landmarks). Mostly superseded by the 3D figure. |
| `src/views/head-and-angle-tool.js` | Angle tool, head side/top views (skull projections) |
| `src/data/projections.js` | `PJ`: the 63-projection library (CR, angles, notes, tolerances) |
| `src/data/exam-menu.js` | `PJ_MENU`: projections grouped by region and part for the Exam picker (unit-tested: all listed once) |
| `src/core/state.js` | `st` (app state), `reset()`, IR/geometry helpers, tolerance scorer `L()` |
| `src/positioning/positioning-technique.js` | Selected positioning technique: `ptech()`, `ptechList()`, `ptechSync()`, `ptechSet()` |
| `src/views/table-and-side-view.js` | Table view (`drawStage`) and side view (`drawSide`) |
| `src/positioning/anatomical-targets.js` | `ANS`: CR targets and required coverage computed from the real skeleton |
| `src/grading/positioning-check.js` | `check()`: per-criterion green/yellow/red evaluation |
| `src/imaging/expose.js` | `expose()`: builds the radiograph and evaluation panel |
| `src/ui/controls.js` | `sync()`, `changed()`, event wiring, drag handling |
| `src/scene/figure.js` | `FIG`, poses (`FPOSE`, `FIGX`), `figPose()` pose solver, `figInit()` |
| `src/scene/hand-rig.js` | Runtime thumb, finger and forearm-twist rigging (re-weights the skin); `forearmTwist()` runs at the end of `figPose` |
| `src/scene/body-pose.js` | `bodyPose()`: technique body poses resting on supports (lateral recumbent, cross-table knee) |
| `src/imaging/xray-init.js` | Builds x-ray meshes and fits them to the figure's skeleton; projection shaders |
| `src/imaging/xray-skin.js` | `xraySkinInit()`, `xraySkinUpdate()`: hand/forearm x-ray soft tissue skinned to the figure; digit fit |
| `src/imaging/xray-render.js` | `xrayImage()`: renders a radiograph for the current setup |
| `src/scene/snapshots.js` | Renders the figure to PNG for the table/side views |
| `src/scene/room-bridge.js` | Room model from the state; equipment drags back to the state (uses `room-view.mjs`) |
| `src/services/accounts.js` | `PXR`: Supabase sign-in, attempt sync, progress dialog |
| `src/physics/technique.js` | `PXT`: technique recommendations, exposure/IQ model |
| `src/exam/practical.js` | `PXE`: practical exam mode, `grade()`, history (`HX`) |
| `src/ui/tabs-and-numbers.js` | Control groups (the left rail; tabs under 900 px), numeric inputs next to sliders |
| `src/ui/workstation.js` | `THEME` (dark/light, `pxr_theme_v1`), `guideUpdate()`: Learning-mode live guidance from `check()`; `PHONE`: phone shell |
| `src/main.js` | Boot |

## Development standards

- Preserve working behaviour. Before and after any refactor, run the regression sweep (below) and compare.
- No placeholder features. A feature is done only when it works end-to-end in the browser.
- Keep radiographs grayscale; never tint them with UI colours.
- The simulation is an educational approximation; say so in the UI and docs and do not claim detector physics.
- New code: readable names, ES modules once a subsystem is migrated, no new runtime dependencies without reason.
- Commit at the end of each working step with a descriptive message.

## Testing

- **Regression sweep** (`tests/browser/regression-sweep.js`): run in the browser console on a loaded page:
  `window.SWEEP_OPTS={compare:'phase3a'}; await (0,eval)(await (await fetch('/tests/browser/regression-sweep.js')).text())`
  (`save:'name'` writes a baseline to `tests/browser/baselines/` through the dev server). It seeds `Math.random`,
  runs every projection with "Show ideal" and with a fixed set of errors, and returns:
  - **`gradingFingerprint`: `f080c7ef` current** (foot obliques roll the sole: footAP/OB/LO error-case texts; every
    "Show ideal" still green); `d55bc589` Phase 3d lower limb (the ankle CR target, see below); `bd7d3860`
    Phase 3c to the 3d pilot; `f34a8646` from the original through Phase 3b. `bd7d3860` was changed by
    (1) the hand x-ray fit: the "Show ideal" collimation text of handPA, handOB, handFan, wristPA, wristOB (the ideal
    field comes from the bone extents; verdicts and scores identical), and (2) chestLat and spTLat starting as left
    lateral. `d55bc589`: the ankle CR target (`anatomical-targets.js`) was the joint plus 2 cm along the foot's direction
    flattened onto the image plane and renormalised; with the toes toward the tube that direction is nearly arbitrary,
    so the AP target sat 0.8 in to one side and flipped with the leg's tilt. The shift now scales with how sideways the
    foot is seen (0.7 cm AP, 1 cm mortise, 2 cm oblique). Only the error-case texts of ankleAP/Mo/OB change; every
    "Show ideal" is still fully green. Must not change unless grading changes; record each change here with its reason.
  - `compare`: per-image mean/max difference of 48x48 thumbnails (radiographs and table view) against a baseline.
    Run the sweep on a freshly loaded page: the first exposure of a session differs by ~1/255 from later ones.
  - `fingerprint` (exact pixels): `c1ff9d` original/Three r147; `b223475` r187; `c4b4c0f4` Phase 3a (receptor SID);
    `129c7541` Phase 3b (forearm twist distributed along the forearm skin: distal forearm soft tissue on hand and
    wrist radiographs, the arm in their table views; 16 images, bones identical); `9cab80f7` Phase 3c (hand, wrist,
    forearm and elbow bones fitted inside the soft tissue, 30 images incl. edge strips of chest obliques; lateral chest
    and T-spine as left laterals, 6 images); `b555693b` (Phase 3d pilot: lateral knee in a natural lateral
    recumbent pose; only kneeLat's 3 images change, grading identical); **`93cfd10` current** (Phase 3d lower limb:
    knee, ankle and foot supine on the table with natural poses; 27 images of the 9 lower-limb projections: table
    views, the leg settling up to 2.5 degrees, the foot's shin angle, the ankle CR target); **`abce6d26` current** (foot
    obliques roll the sole about the foot's long axis instead of turning the foot flat; 7 images). Baselines: `r147`,
    `r187`, `phase3a`, `phase3b`, `phase3c`, `phase3d-pilot`, `phase3d-lowerlimb`, `phase3d-footobl`.
  Any intentional behaviour change will change it; record the new value here with the reason.
  `save` also writes full-resolution PNGs (git-ignored `tests/browser/baselines/<name>/`); `compare` diffs every image
  at full resolution, saves changed ones and `_report.json`, and links the viewer
  `/tests/browser/image-diff.html?b=<name>` (baseline / current / amplified difference, 1:1 zoom, hold F to flicker).
- **Geometry validation** (`tests/browser/geometry-validation.js`, run like the sweep): images a bead phantom with the
  real renderer and checks magnification, angled SID and OID offsets against hand trigonometry (1% tolerance).
- **Device test** (`tests/browser/device-test.js`, run like the sweep, or the spike build's Device test button): WebGL
  capabilities, the x-ray half-float readback, load times, first and cached pose solves, frame rate while dragging the
  CR, 50 exposures (time, image means, JS heap). Desktop reference (Intel Iris Xe laptop, Chrome): readback ok, first
  pose solve 260-390 ms, cached 11-22 ms, drag 60 fps, exposure median 50 ms (p95 87 ms).
- **Unit tests** (`tests/unit/`, Node test runner, `npm test`). `tests/unit/helpers/load-app.mjs` loads the real
  classic scripts (config, storage, base, projections, state, technique, practical) into a Node `vm` context with
  minimal DOM stubs, so tests exercise the shipped code. Covered: technique recommendations, mAs/kVp/SID/grid/AEC
  relationships, motion blur, tolerance scoring, the 100-point grade, history storage, and asset integrity.
  Scripts that touch the DOM or WebGL at load time cannot be loaded there; cover those with the browser sweep.
- Storage keys used by released copies (`pxr_exams_v1`, `pxr_queue_v1`) must not change without a migration.

## Decisions log

- 2026-12-13: Project lives at `C:\Users\kerke\PositionXR` (not OneDrive Documents: sync can corrupt `.git`).
- 2026-12-13: Static, framework-free architecture with native modules as the target; no bundler (none was
  installed, and none is needed for this size). Revisit if TypeScript or code splitting becomes worthwhile.
- 2026-12-13: Phase 2a split keeps classic scripts in the original order so behaviour is byte-for-byte identical
  (verified by the sweep). Module conversion happens per subsystem in later phases.
- 2026-12-13: Supabase account sync kept as-is (existing working functionality); it will sit behind a storage
  interface with local storage as the default.
- 2026-12-13: Three.js stays at r147 (global build + legacy GLTFLoader) until Phase 3. Moving to an import map
  means a newer Three.js (r148+ dropped the global builds), which changes rendering and colour management;
  that belongs with the viewport rebuild, where it can be checked visually, not in a no-change refactor.
- 2026-12-13 (Phase 3a): Three.js upgraded to 0.187.0 and vendored locally (user decision: offline use and
  long-term reliability). Measured against r147: grading identical, radiographs within 0.1/255 mean, table view
  ~1/255 (antialiasing differences).
- 2026-12-13 (Phase 3a): SID now means focal spot to IR, as in radiography and as the exam's magnification model
  already assumed. The original renderer imaged at SID + OID (e.g. 45 in for a lateral T-spine set at 40 in).
  Grading unchanged; radiographs with large OID magnify slightly more (worst thumbnail mean diff 7/255).
- 2026-12-13: The dev server binds to 127.0.0.1 only, because it accepts sweep baseline uploads.
- 2026-12-13 (Phase 3b approval): fixed OID values stay for now as a temporary compatibility measure; the room OID
  takes over after 3d/3e. Lateral chest and lateral T-spine start as left lateral; right lateral stays selectable.
- 2026-12-13 (Phase 3c): the tube's-eye view never shows internal anatomy (user requirement): students see the
  anatomy only on the radiograph, after the exposure.
- 2026-12-13: Phase 3d requirements (foundational): natural, clinically real positioning techniques instead of rigid
  whole-figure rotations, with real differences in patient position, IR and beam; clinically appropriate default
  equipment per projection. Details in `docs/CHECKLIST.md` (3d).
- 2026-12-13 (Phase 3c approval): laterals are displayed with the patient facing left; display is kept separate from
  acquisition. Shoulder series and scapular Y at the wall Bucky. Equipment types to distinguish: table Bucky, tabletop
  IR, wall Bucky, free-standing vertical IR, portable. Phase 3d audit and architecture in `docs/PHASE3D-PROPOSAL.md`,
  to be reviewed before implementation. Real-hardware touch testing stays a completion gate.
- 2026-12-14: Phase 3d proposal approved; lateral knee pilot built (lateral recumbent and cross-table techniques, body
  pose solver, vertical IR). The library is migrated region by region only after the user reviews the pilot.
- 2026-12-14 (pilot review: "continue with the rest of the lower limb"; hand position deferred): knee, ankle and foot
  migrated to supine-on-the-table techniques. The foot's default moves from a stool with a floor IR to the table, as in
  the proposal; the seated version stays as an alternative.
- 2026-12-14 (user decision): foot obliques tilt the sole (medial oblique lifts the lateral border, lateral oblique the
  medial border; the knee leans) instead of turning the foot flat on the IR.

- 2026-12-14 (user approval of the layout proposals): workstation interface built (premium simulation workstation,
  not a dashboard); live guidance in Learning only, off in the exam; legacy 2D views optional. Grading and pixel
  fingerprints unchanged.

- 2026-12-14 (user requirement): PositionXR ships as one product on the web, the App Store (iPhone, iPad) and Google
  Play (Android phones, tablets), with one shared core; Capacitor proposed. Windows is the main development machine, a
  Mac only for iOS. Audit and plan in `docs/MOBILE-PLAN.md`; M0 (groundwork) and M1 (device spike on
  a separate branch) approved the same day; later phases still need approval.

See `docs/AUDIT.md` for the initial audit and `docs/CHECKLIST.md` for the phase plan and known issues.
