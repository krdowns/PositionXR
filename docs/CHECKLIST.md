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
### 3b-3f
- [ ] 3b: 3D room (generic table with Bucky, wall Bucky, ceiling tube crane, IR), main viewport, camera, draggable equipment
- [ ] 3c: Tube's-eye inset with collimator light field, guides and readouts
- [ ] 3d: Body positions incl. all decubitus; region-based posing; neutral exam start
- [ ] 3e: 3D bones replace the legacy SVG; 3D landmark markers
- [ ] 3f: Grading on world coordinates; table-view adapter removed
- [ ] Interactive 3D viewport (orbit, zoom) with table/Bucky, tube and IR as 3D objects
- [ ] Patient body positions: supine, prone, upright, seated, lateral and decubitus
- [ ] Move and rotate the patient directly; tube longitudinal/transverse travel, height, swivel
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
