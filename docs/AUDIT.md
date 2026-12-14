# Initial audit (2026-12-13)

Source: `_original/positioning-lab.html` (5 MB single file, about 1,450 lines; first Git commit).
Method: read the whole file, decoded the embedded assets, and ran the app in a browser.

## Verified working
- No console errors at load; figure, hand rig and x-ray engine all initialize.
- All 63 projections: "Show ideal" then exposure produces a radiograph and grades green (about 115 ms average,
  590 ms worst, AP pelvis).
- Practical exam: random exam by region and difficulty, 100-point grading in six categories, repeat decision,
  history on the device, optional Supabase sync.

## Systems found
| Area | Implementation |
|---|---|
| 3D patient | Skinned GLB (35.6k vertices, 24 bones). Rendered off-screen with Three.js to PNG and shown inside the SVG table view; no interactive 3D viewport. |
| Pose solver | `figPose`: aim/twist on bones; per-side elbow, forearm, wrist, hip, knee, abduction, leg rotation; 7 arm presets; part obliquity; head tilt/rotation; humeral rotation; finger fan. Fingers and thumb are rigged at runtime by re-weighting the skin; the thumb reuses the two `head*` bones. |
| Equipment | Draggable CR crosshair and IR; SID 30–80 in; tube angle ±45°; 14×17 / 17×17 IR, orientation; collimation W×H; side view; angle tool. No tube travel, height or swivel. |
| Targets | Computed from the fitted skeleton in the current pose (T7, iliac crest, coracoid, femoral neck, MCP joints, head landmarks), so CR and coverage targets follow the patient. |
| Evaluation | `check()`: tolerance-based green/yellow/red per criterion with correction hints. |
| Radiograph | GPU divergent-beam projection from the actual tube focus onto the IR plane; additive attenuation of bone (thickness from front/back faces), lungs (negative), skin as soft tissue; layer/limb scoping; collimation mask; post-processing for exposure, contrast, scatter, noise, blur. |
| Technique | kVp, mAs (exposure time derived), grid, AEC, patient build and motion; exposure index; penetration, contrast, noise, motion and grid scoring. Labelled as a teaching model. |
| Library | 63 projections in 14 groups with notes, CR, angles, tolerances, structures demonstrated and exam tier. |
| Accounts | Supabase auth, `attempts`, `exam_progress`, `practical_results` tables (server-side rules not visible from the client). |
| UI | Dark clinical theme, tabbed controls, responsive layout with mobile film view, touch sizes. |

## Limitations and issues
- Image realism: no heart/mediastinal shadow (the heart mesh is loaded but never placed), no diaphragm or
  abdominal soft-tissue density, very bright bones, overlapping labels.
- Foot/ankle soft-tissue shader fails to compile (see CHECKLIST known issues).
- No interactive 3D; patient body position is fixed per projection; side view always supine.
- Dead code: landmark marker stub `mk`, an unreachable clipping block, 3 unused textures in the GLB, about
  300 lines of legacy SVG anatomy.
- Minified naming, global state mutated temporarily to compute targets; adding a projection touches several tables.
- Styling does not follow the PositionXR palette; no product branding.
- Supabase project URL and publishable key are hard-coded.

## Correction
An earlier verbal summary said the hand radiograph had no fingers; the captured image does show the phalanges.
