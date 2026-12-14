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
- [ ] Decision pending: switch the radiograph to the room's measured OID (126/189 images change; wait for 3d poses)
- [ ] Seated/long-sitting stations are display poses of the upright figure (legs bent for display only); 3d replaces them
- [ ] Lateral lying poses: the hanging arm or head props the part off the table, inflating the measured OID (HUD says so)
- [ ] Lateral chest and lateral T-spine image the patient's right side against the IR (original convention); standard is left
- [ ] Table view stays sticky on phones; the room card is above it (revisit with 3c layout)
### 3c-3f
- [ ] 3c: Tube's-eye inset with collimator light field, guides and readouts
- [ ] 3d: Body positions incl. all decubitus; region-based posing; neutral exam start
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
- [ ] Tokens from the PositionXR palette; light content panels, dark navy navigation; branding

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
