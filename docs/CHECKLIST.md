# PositionXR development checklist

Status: `[x]` done and verified · `[~]` in progress · `[ ]` not started

## Phase 1: Audit and setup
- [x] Full audit of the original app (`docs/AUDIT.md`)
- [x] Project folder, Git repository, baseline commit of the unmodified original
- [x] Dev server (`tools/serve.mjs`), `package.json`, `CLAUDE.md`

## Phase 2: Architecture
- [x] 2a. Split the single file into assets, stylesheet and ordered scripts; behaviour identical (sweep `c1ff9d`)
- [x] 2b. Storage service (`STORE`) and config module (`APP_CONFIG`); progress keys unchanged
- [x] 2b. Dead code removed: `mk` landmark stub, unreachable clipping block in `figImg`; model slimmed (textures, animations)
- [x] 2b. 22 unit tests: technique physics, tolerance scoring, grading, history storage, asset integrity (sweep still `c1ff9d`)
- [ ] Moved to Phase 3: Three.js upgrade and import map; ES module conversion happens per subsystem as it is rebuilt
- [ ] Legacy SVG anatomy is NOT dead: it draws "Show bones on the table view" and the no-WebGL fallback. Replace in Phase 3.

## Phase 3: Positioning environment
### 3a: Foundation (done 2026-12-13)
- [x] Three.js 0.187.0 vendored in `vendor/three`, import map, bridge to classic scripts; rendering verified against r147
- [x] Sweep split: grading fingerprint (unchanged, `f34a8646`) plus thumbnail image comparison against saved baselines
- [x] World model: beam geometry module (focal spot, CR, IR, SID/OID, magnification) drives the x-ray renderer; 10 unit tests
- [x] SID measured focal spot to IR (was SID + OID in the renderer); measured and documented
- [x] Carried forward: independent geometry validation (6 textbook reference tests; browser phantom check of the real
  renderer, 13/13 within 1%); full-resolution image diffs with a viewer (`tests/browser/image-diff.html`)
### 3b: 3D radiographic room (done 2026-12-13)
- [x] Room model (`src/world/room-layout.mjs`, 8 unit tests): generic room dimensions, stations (table, wall stand,
  cross-table, seated at the table, long-sitting, seated with a floor detector), receptor per station (Bucky only for
  grid exams), patient resting on the support, tube crane travel, detents
- [x] Room view (`src/scene/room-view.mjs`): table with height, Bucky tray and handle; wall stand with AEC chamber
  marks; ceiling rails, bridge and telescoping column; tube housing, collimator, handle and angle dial; detectors;
  stool; beam pyramid and CR; hidden-IR outline. Render on demand, separate renderer, patient drawn in the same frame
- [x] Navigation: orbit, pan, zoom, kept inside the room; viewpoints Operator, Head end, Foot end, Far side, Overview;
  double-click to focus
- [x] Direct manipulation writes to the same state as the controls (grading and radiograph see the room set-up):
  tube head drag (travel), column or Shift-drag (height), dial (angle about the axle, focal spot fixed), Bucky tray
  handle, wall Bucky, detectors; detents at SID 40/48/72, 0 degrees and CR centred on the IR; keyboard equivalents
- [x] HUD: station and receptor, SID, angle, measured OID (Learning mode only), CR-to-IR centring, travel warnings
- [x] `beam-geometry.mjs`: `tableFromFocal` handles tilted (cross-table) receptors; `irPxFromCenter` inverse (12 tests)
- [x] `XR.OID_SOURCE` ('table' default, 'room' = measured in the room). Sweep with 'table': unchanged (`c4b4c0f4`)
- [x] Exam picker on all screen sizes (it was hidden at 820 px and below): grouped by region and part, previous/next
- [x] Elbow "candy-wrapper" fixed: forearm twist spread along the forearm by 6 runtime twist bones per side
  (sweep `129c7541`: 16 hand/wrist images, soft tissue only; grading unchanged)
- [ ] Upper-arm rotation (`st.hr`) still twists at the shoulder joint; same treatment if it shows
- [x] OID: fixed per-part values stay the source of magnification for now (user decision 2026-12-13, temporary). The
  room-measured OID becomes the source of truth once 3d/3e make positioning and anatomy accurate. Development switch:
  `?oid=room` / `?oid=table` in the URL (shown in the room readout as "Magnification uses ... dev")
- [x] Lateral chest and lateral T-spine start as left lateral (left side to the IR); right lateral is still selectable
- [x] Radiograph bones stay inside the soft tissue: hand, wrist and forearm skin is skinned to the x-ray bones
  (`src/imaging/xray-skin.js`), each digit fitted to its skin finger (PA hand thumb no longer sits between digits 1 and 2)
- [ ] Seated/long-sitting stations are display poses of the upright figure (legs bent for display only); 3d replaces them
- [ ] Lateral lying poses: the hanging arm or head props the part off the table, inflating the measured OID (HUD says so)
- [x] Laterals displayed facing left (anterior on the image left), display only: acquisition, grading and the acquired
  image unchanged (`xrDisplay` in `expose.js`). Side markers: limb side; side nearest the IR for laterals and obliques
- [x] Shoulder series (AP with rotations, Grashey, clavicle, scapula, scapular Y) at the wall Bucky
### 3c: Tube's-eye view (done 2026-12-13)
- [x] Inset in the room (bottom left; below the room on phones): view from the focal spot along the CR, showing the
  patient's surface only (no anatomy before the exposure), collimator light field with the outside dimmed, crosshair
  shadow, CR point, IR outline (dashed) and centre
- [x] Learning mode: positioning landmark (the graded CR target) with its name, the CR's miss in anatomical words
  (superior/inferior, patient's left/right, anterior/posterior; limbs: proximal/distal, thumb/little-finger side,
  medial/lateral, palmar/dorsal), field on/past the IR. Practical exam: field size only
- [x] Toggle and size remembered on the device (`pxr_room_ui_v1`)
- [x] Touch: one finger per piece of equipment, finger-sized picking, touch hints, 44 px controls; synthetic-event and
  phone/tablet viewport checks
- [ ] **Touch on real hardware** (tablet, touchscreen laptop) before the room interface counts as complete. Simulated
  touch does not count (user requirement, restated 2026-12-13)
- [ ] Phone layout: the room's readout is tall when it carries a note; table view stays sticky below
### 3d: Natural, clinically real positioning (requirements from the user, 2026-12-13; foundational, not cosmetic)
Audit and architecture proposal: `docs/PHASE3D-PROPOSAL.md` (approved by the user 2026-12-14: "Approve, start pilot").
Pilot (lateral knee), built 2026-12-14, **awaiting the user's review before the library is migrated**:
- [x] Positioning techniques as data (`src/world/positioning-techniques.mjs`, `PXWorld.Techniques`): equipment codes
  TB/TT/WB/VIR/PORT, body positions, techniques per projection; unmigrated projections get one "standard" technique
  from their old room station. Selected technique in `st.ptech` (`src/positioning/positioning-technique.js`); its
  overrides (CR angle, knee flexion, other-leg ideal, note) replace the projection's values while selected
- [x] Technique picker in the exam bar (learning and practical modes), shown when a projection has more than one;
  changing technique restarts the set-up from neutral; a new exam starts with the default technique
- [x] Body-pose solver (`src/scene/body-pose.js`, called at the end of `figPose`): support plane from the trunk, limbs
  lowered onto it by skin contact, waist sag, neck side-bend onto a pillow, positioning aids sized to fill gaps;
  cached per pose inputs (about 40 ms to solve, 0.3 ms to re-apply)
- [x] Lateral knee, lateral recumbent (default, TT): on the affected side, arms forward, head on a pillow, other leg
  forward on a support, knee on the IR. Contacts within 1 mm of the table; measured OID 9.1 in to 3.4 in; the hovering
  warning is gone. The thigh slopes about 2 degrees to the table, so the radiograph barely changes (condyles still
  superimposed at 5 degrees cephalic)
- [x] Natural arms (user review 2026-12-14: "the arms are in unnatural positions"). Lateral recumbent: the arm underneath
  forward on the table, elbow bent, palm down in front of the face; the arm on top reaching forward over the chest, hand
  flat on the table in front of the abdomen (steadies the patient). Cross-table: arms along the sides, close to the
  trunk, elbows slightly bent, hands resting beside the thighs. Each segment is lowered onto the table or the body's
  surface (height map of the skin) by contact. Radiographs and grading unchanged
- [ ] Hand position still looks abnormal (user review 2026-12-14, deferred so the lower limb can proceed). The figure has
  no finger bones of its own (runtime rig only) and the hands keep their spread rest pose; needs relaxed finger
  flexion, palm flat on its support, and a natural wrist
- [x] Lateral knee, cross-table (trauma, VIR): supine, arms resting, leg on a sponge, other leg raised out of the beam on
  a leg support, vertical IR in a holder against the lateral knee, horizontal beam, no angle, knee 10 degrees
- [x] Free-standing vertical IR (VIR) in the room: holder drawn, receptor `verticalIR` (replaces the "held" IR; the
  cross-table hip uses it too)
- [ ] Modified lateral knee (semi-recumbent, leg rotated): designed in the proposal, not built in the pilot
- [ ] Portable (PORT): not built yet
Lower limb, migrated 2026-12-14 (after the pilot review: "continue with the rest of the lower limb"):
- [x] Knee AP, medial and lateral oblique; ankle AP, mortise, oblique: supine on the table, IR on the tabletop (TT). The
  exam leg keeps its projection pose (rotation, flexion); the body is laid down around it (`bodyPivot` turns the body
  about that leg's hip joint): trunk supine and tilted until the back rests, buttocks sinking up to 2.5 cm into the
  table pad (`BODY_PAD`), the leg settling up to about 2.5 degrees at the hip onto the IR, other leg resting extended,
  arms along the sides, head on a pillow. The ankle was a long-sitting display pose; it is now a real supine body.
  Part on the IR within 7 mm; measured OID knee 5.3 to 4.3 in
- [x] Foot AP, medial and lateral oblique: default moved from a stool and floor IR to the table (proposal): supine, knee
  flexed about 110 degrees (shin rising 55 degrees from the sole), sole flat on the IR. Solved from the foot up (the foot
  does not move; shin, thigh and hip placed so the back rests on the table). "Seated, IR on the floor" kept as an
  alternative technique
- [x] The room rests a pose's own support plane on the tabletop (`restY`), so soft tissue that the rigid mesh cannot
  compress no longer lifts the patient; the table rotation handles frames whose beam runs along the long axis
- [x] Ankle CR target fixed: it was pushed 2 cm sideways in a near-random direction on the AP (0.8 in off the joint);
  the shift toward the toes now scales with how sideways the foot is seen (grading fingerprint `d55bc589`)
- [ ] Ankle, pre-existing: the "Show ideal" field for the 45 degree oblique is 17 in wide (the coverage box takes in
  the whole foot, which is seen sideways); the figure's ankle pivot sits about 0.5 in lateral of the mortise centre on
  the AP; ankle radiographs show no soft tissue
- [ ] Weight-bearing alternatives (standing AP knee at the wall Bucky, standing foot): need the exposure model to follow
  the technique's grid/receptor, and a standing platform or low IR position; not built
- [ ] Knee obliques: the pelvis stays flat (the whole 45 degrees is hip rotation, at the end of its range); a raised hip
  on a sponge needs the leg re-solved, which would change the radiograph
- [x] Foot obliques tilt the sole (user decision 2026-12-14): the leg rolls about the foot's long axis and the hip
  brings the ankle back, so the knee leans and the foot stays on the IR (supine and seated). On the 45 degree lateral
  oblique the foot rests on its lateral forefoot border with the heel about 2 cm up (a sponge in practice; not drawn)
- [ ] No rigid whole-figure rotations to reach a projection: the patient is positioned the way a radiographer would
  (example: lateral knee lying on the side, not the supine figure rotated so one side hovers over the table). Done for
  the lateral knee only; the trunk itself is still oriented by the room's rigid turn, with the limbs, spine, neck and
  aids solved around it
- [ ] Positioning techniques per projection where several are clinically used, each a real difference in patient
  position, IR and beam (lateral knee: lateral recumbent; cross-table lateral, supine with a vertical IR and horizontal
  CR; modified leg/patient rotation). Applies to the whole library: lower and upper extremities, shoulder, spine,
  skull, chest and abdomen, seated and upright, cross-table and decubitus
- [ ] Believable contact with table, detector and supports; arms and legs rest, never hang in the air or cut the table
- [ ] Anatomically plausible joint bending and rotation; head, shoulders, pelvis and limbs positionable independently
- [ ] The selected technique drives the anatomy, IR orientation, CR and the radiograph; gravity and supports as far as
  the model allows
- [ ] Hanging-arm and head problems that inflate OID (above); believable seated and long-sitting positions
- [ ] Clinically appropriate default equipment per projection, reviewed across the library: wall Bucky (PA/lateral
  chest, upright abdomen, upright spine), table Bucky or tabletop (supine abdomen, pelvis, hips; extremities),
  horizontal beam with vertical IR (cross-table), portable (mobile unit and detector). Equipment to distinguish (user,
  complete list): table Bucky, tabletop IR, upright wall Bucky, free-standing vertical IR, portable detector with
  mobile X-ray equipment. Default set-up and accepted alternatives for every projection (audit in the proposal)
### 3e-3f
- [ ] 3e: 3D bones replace the legacy SVG; 3D landmark markers
- [ ] 3f: Grading on world coordinates; table-view adapter removed
- [x] Interactive 3D viewport (orbit, zoom) with table/Bucky, tube and IR as 3D objects (3b)
- [ ] Patient body positions: supine, prone, upright, seated, lateral and decubitus
- [ ] Move and rotate the patient directly; tube swivel (travel, height and angle done in 3b)
- [ ] Alignment guides and measurement readouts (CR to landmark, SID, angle, MSP/IR)

## Phase 4: Learning mode
- [ ] Per-projection teaching panel (patient/part position, CR, angle, SID, IR, collimation, structures, criteria, common errors, exposure notes)
- [ ] Guided steps, reveal, and compare-with-correct overlay
- [ ] Projection data schema so new projections are data-only additions

## Phase 5: Practical exam mode
- [ ] Exam builder: region, difficulty, number of projections, random or specific, exam type
- [ ] Multi-projection exam sessions and full review

## Phase 6: Imaging and physics
- [ ] Fix soft-tissue shader on foot/ankle (see Known issues)
- [ ] Heart/mediastinum and soft-tissue densities; overall bone brightness and contrast balance
- [ ] OID-driven magnification, angle distortion, motion and noise checks

## Phase 7: Image evaluation
- [ ] Projection-specific evaluation criteria and repeat decision explanations

## Phase 8: Progress tracking
- [ ] Dashboard: completion, scores, trends, weak regions, missed projections, recommendations

## Phase 9: Design system
- [x] Workstation interface (approved 2026-12-14 from the layout proposals in the design canvas artifact): top bar (exam
  picker, technique, mode, theme, account); left icon rail plus one settings group at a time (the rail can close the
  panel to widen the room); the 3D room fills the centre; radiograph, evaluation, live guidance and actions on the right
- [x] Theme tokens: dark (default) and light, remembered in `pxr_theme_v1`; mode accent teal for Learning, clinical
  blue for the practical exam (status band under the top bar, coloured line under the top bar)
- [x] Responsive rearrangement: >= 1280 px four columns; 900-1279 px (laptop, tablet landscape) the radiograph opens as
  an overlay after the exposure (radiograph and evaluation side by side), guidance chips and actions dock under the
  room; < 900 px (tablet portrait, phone) one column: room, guidance chips, group tabs, settings, fixed action bar;
  < 600 px the room overlays are compacted (two-column readout, one scrolling row of camera views)
- [x] Live guidance in Learning mode: the same `check()` as the evaluation, debounced after each change (about 1-2 ms
  once the pose is cached); hidden in the practical exam
- [x] Legacy 2D table and side views moved to their own "2D views" group (optional; still drawn, the sweep still
  captures the table view)
- [ ] Touch on real hardware (tablet, phone) for the new layout; checked so far only in the browser pane at 1440x900,
  1194x834, 834x1194 and 375x812
- [x] Phone shell (< 600 px): the room fills the screen between the top bar and the bottom bar (Adjust, Take exposure)
  and bottom navigation (Room, Exams, Images, Progress). Adjust shrinks the room to about 38% of the height and shows
  the control groups with -/+ steppers (hold to repeat) beside each slider, plus Show ideal and Reset. Exams holds the
  mode switch, exam picker and technique (moved out of the top bar while narrow); Images is the radiograph and
  evaluation; Progress opens the practical exam history. The tube's-eye view stays a small inset over the room
- [ ] Phone: Progress opens the local exam history; a combined progress view (account progress when signed in) is
  still to do
- [ ] Brand mark is a placeholder glyph; no logo yet

## Phase 10: Commercial groundwork
- [ ] Account/role/plan model, entitlement checks, infrastructure notes (no payments)

## Phase 11: Test and optimize
- [ ] Responsive (desktop, tablet), performance, full regression

## Known issues (pre-existing in the original)
- **Soft-tissue shader fails to compile for foot and ankle projections.** `XR.softMat.onBeforeCompile` replaces
  `#include <project_vertex>`, which declares `mvPosition`; with clipping planes enabled (only foot/ankle, via
  `legClip`) Three.js' clipping chunk uses `mvPosition`, so the program fails and soft tissue is missing from those
  radiographs. Console shows `'mvPosition' : undeclared identifier`.
- Heart mesh is loaded but never placed in the x-ray scene (no cardiac shadow on chest images).
- Landmark markers on the table view never drew (`mk` was an empty stub, now removed); landmark names are listed as text under the view. Real markers come with the Phase 3 viewport.
- Switching projection leaves SID at 40 in, so chest projections are over-exposed until the student sets 72 in. That is intended (choosing SID is part of the task) but Learning mode should say so.
- Side view always shows a supine patient, even for upright projections.
- Anatomy labels on the radiograph overlap.
