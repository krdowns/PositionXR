# PositionXR development checklist

Status: `[x]` done and verified · `[~]` in progress · `[ ]` not started

## Phase 1: Audit and setup
- [x] Full audit of the original app (`docs/AUDIT.md`)
- [x] Project folder, Git repository, baseline commit of the unmodified original
- [x] Dev server (`tools/serve.mjs`), `package.json`, `CLAUDE.md`

## Phase 2: Architecture
- [x] 2a. Split the single file into assets, stylesheet and ordered scripts; behaviour identical (sweep `c1ff9d`)
- [ ] 2b. Pin Three.js via an import map; convert subsystems to ES modules as they are rebuilt
- [ ] 2c. Storage interface (local first, Supabase adapter); remove dead code (legacy `mk` stub, unused lc clipping block, unused model textures)
- [ ] 2d. Unit tests for technique physics, tolerance scoring and grading

## Phase 3: Positioning environment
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
- Landmark markers on the table view never draw (`mk` is an empty stub).
- Side view always shows a supine patient, even for upright projections.
- Anatomy labels on the radiograph overlap.
