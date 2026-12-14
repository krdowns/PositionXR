# Phase 3d: projection audit and positioning architecture (proposal for review)

Status: **approved 2026-12-14; lateral knee pilot built** (lateral recumbent and cross-table; the modified technique and
portable equipment are not built yet). Progress is tracked in `docs/CHECKLIST.md` (3d). Written 2026-12-13 for the
user's review before the larger 3d changes start.
Two small changes requested alongside it are already done (commit `a75af94`): laterals display facing left, and the
shoulder series (including Grashey and scapular Y) is set up at the wall Bucky.

The simulator is an educational approximation. The recommendations below describe common clinical practice as taught
in radiography programmes; departmental protocols vary, which is why every projection keeps accepted alternatives.

---

## 1. What is wrong today, and why

The figure is always posed **standing**. Each projection only chooses where the beam comes from relative to that
standing figure (front, back, side or top), and the room then **turns the whole standing body** until that beam is
vertical. The result:

- **Lateral knee:** the standing figure seen from the side is laid down as one rigid object. Nothing rolls the pelvis,
  bends the other leg or brings the arms forward, so the body hovers above the table on the hip and shoulder.
- **Laterals on the table** (T-spine, L-spine, skull): the arm and head of the standing pose prop the part off the
  table. The room already warns that the measured OID is inflated.
- **Seated and long-sitting stations:** the legs are bent for display only. The trunk is the standing trunk.
- **Equipment** comes from 6 fixed "stations" picked by body-part group. There is no free-standing vertical IR and no
  portable unit, and a projection cannot be done more than one way.

So the problem is not tuning. The model has no notion of a **body position** (lying on the side, seated, upright) or
a **positioning technique** (lateral recumbent vs cross-table). Phase 3d adds both.

---

## 2. Equipment the system will distinguish

| Code | Equipment | Physical behaviour in the room |
|---|---|---|
| **TB** | Table Bucky | IR in the tray under the tabletop, with grid. Slides along the table. Adds the tabletop-to-IR gap to OID. |
| **TT** | Tabletop IR | Detector lying on the tabletop (or on a support) under the part. No grid. Placed anywhere on the table. |
| **WB** | Upright wall Bucky | Vertical IR behind the stand's cover, with grid. Height adjustable. Horizontal beam. |
| **VIR** | Free-standing vertical IR | Detector in a mobile holder or stand, anywhere on the floor, optional grid. Used for cross-table and decubitus work and where the wall stand does not reach. |
| **PORT** | Portable detector with mobile X-ray unit | Wireless detector behind or under the patient in a bed or on a stretcher. The tube is on the mobile unit's arm, not the ceiling crane. SID set by the radiographer. |

---

## 3. Projection audit: default set-up and accepted alternatives

Legend: **Change** says what moves from today's set-up. "Pose" means the equipment is right and the patient needs a
natural pose. "Station" means the equipment or body position changes. **New** marks equipment that does not exist yet.

### Upper limb (no grid)

| Projection | Today | Recommended default | Accepted alternatives | Change |
|---|---|---|---|---|
| PA hand | Seated, TT | **TT**. Seated at the end or side of the table, forearm and hand resting flat on the table, palm down, shoulder relaxed at table height | PORT (bedside) | Pose: forearm rests on the table, no hanging arm |
| PA oblique hand | Seated, TT | **TT**. As PA, hand turned 45° laterally, fingertips on a 45° step sponge | PORT | Pose, plus positioning sponge |
| Fan lateral hand | Seated, TT | **TT**. Hand in true lateral, fingers fanned on a step sponge, thumb parallel to IR | PORT | Pose, plus sponge |
| PA wrist | Seated, TT | **TT**. As PA hand, hand slightly arched to put the wrist on the IR | PORT | Pose |
| PA oblique wrist | Seated, TT | **TT**. Wrist turned 45° laterally on a sponge | PORT | Pose, plus sponge |
| AP forearm | Seated, TT | **TT**. Seated, forearm extended on the table, hand supinated, shoulder lowered so arm and forearm are in one plane | Supine on the table (trauma), PORT | Pose: shoulder at table height |
| Lateral forearm | Seated, TT | **TT**. Elbow flexed 90°, thumb up, shoulder at table height | Supine, PORT | Pose |
| AP elbow | Seated, TT | **TT**. Elbow extended, hand supinated, epicondyles parallel to IR, shoulder at table height | Two partial-flexion APs when it cannot extend; PORT | Pose |
| Lateral elbow | Seated, TT | **TT**. Elbow 90°, hand lateral, shoulder at table height | Cross-table lateral, supine (trauma): **VIR**, horizontal beam; PORT | Pose; VIR is **New** |
| AP humerus | Seated, TT | **WB**. Upright (standing or seated), back to the IR, arm slightly abducted, hand supinated | Supine on the table (TT, or TB for a large arm); PORT | **Station:** seated at the table → upright at the wall |
| Lateral humerus | Seated, TT | **WB**. Upright, arm internally rotated, back of the hand on the hip, epicondyles perpendicular to IR | Transthoracic lateral at WB (trauma); supine on the table; PORT | **Station** |

### Shoulder girdle (grid)

| Projection | Today | Recommended default | Accepted alternatives | Change |
|---|---|---|---|---|
| AP shoulder (neutral, external, internal rotation) | **WB** (moved today) | **WB**. Upright, back to the IR, body rotated slightly toward the affected side | Supine on the table, TB (trauma: neutral rotation only); PORT | Pose: arm rotations from the shoulder joint, not the whole arm twisted |
| Grashey | **WB** (moved today) | **WB**. Upright, body rotated 35–45° toward the affected side, scapula parallel to IR | Supine posterior oblique on the table, TB | Pose |
| AP clavicle / AP axial clavicle | **WB** | **WB**. Upright, back to the IR; axial CR 15–30° cephalic | Supine on the table, TB | Pose |
| AP scapula | **WB** | **WB**. Upright, arm abducted 90°, elbow flexed, hand supinated | Supine on the table, TB | Pose |
| Scapular Y | **WB** (moved today) | **WB**. Upright PA oblique, 45–60° anterior oblique, affected shoulder against the IR | Recumbent posterior oblique (trauma), TB; PORT | Pose |

### Lower limb

| Projection | Today | Recommended default | Accepted alternatives | Change |
|---|---|---|---|---|
| AP foot | Seated on a stool, foot on a floor detector | **TT**. Supine or seated on the table, knee flexed, sole flat on the IR, CR 10° toward the heel | Weight-bearing standing on the IR (both feet, floor or platform); PORT | **Station:** stool and floor → on the table |
| Medial oblique foot | Stool, floor detector | **TT**. As AP, foot and leg turned medially 30–40°, supported on a sponge | Weight-bearing | **Station** |
| Lateral oblique foot | Stool, floor detector | **TT**. Foot turned laterally 30° | | **Station** |
| AP ankle / mortise / AP oblique | Long-sitting, TT | **TT**. Supine or long-sitting on the table, leg extended, foot dorsiflexed; mortise 15–20° internal rotation, oblique 45° | Weight-bearing AP standing (WB or VIR behind the ankle); PORT | Pose: a real long-sitting or supine body, not bent display legs |
| AP knee | Table, TT | **TT**, or **TB** when the knee is over 10 cm thick. Supine, leg extended, no rotation, CR angle from the ASIS-to-tabletop measurement | Standing weight-bearing AP/PA, both knees, at WB; PORT | Pose |
| Lateral knee | Table, rigid side view | **TT**. **Lateral recumbent** on the affected side. Knee flexed 20–30°. The other leg is brought forward over it and supported (or placed behind). Pelvis and shoulders rolled into a true lateral and supported. Arms forward, head on a pillow. CR 5–7° cephalic | **Cross-table lateral** (trauma): supine, knee extended or slightly flexed on a support so it clears the table, **VIR** against the side of the knee, horizontal beam. **Modified:** semi-recumbent with the leg rotated into a lateral when the patient cannot roll fully. PORT | **Pose: the pilot projection.** VIR is **New** |
| Medial / lateral oblique knee | Table, TT | **TT**. Supine, leg rotated 45°, hip supported on the raised side | PORT | Pose |

### Pelvis and hips (grid)

| Projection | Today | Recommended default | Accepted alternatives | Change |
|---|---|---|---|---|
| AP pelvis | Table, TB | **TB**. Supine, legs internally rotated 15–20°, feet supported | PORT (bed) | Pose (legs) |
| AP hip | Table, TB | **TB**. Supine, affected leg internally rotated 15–20° | PORT | Pose |
| Lateral hip, frog leg | Table, TB | **TB**. Supine, affected hip and knee flexed and abducted 40–45°, sole against the other leg | Cross-table lateral when a fracture is suspected (frog leg is contraindicated) | Pose: a real hip flexion and abduction |
| Bilateral frog leg | Table, TB | **TB**. Both legs flexed and abducted, soles together | | Pose |
| Cross-table lateral hip | Supine, IR "held" | **VIR** with grid, pressed against the lateral hip parallel to the femoral neck. Patient supine on the table or a stretcher. The other leg is raised and supported out of the beam. Horizontal beam perpendicular to the femoral neck | PORT on a stretcher | **Equipment:** "held" → VIR holder (**New**); other leg raised on a support |

### Chest (grid)

| Projection | Today | Recommended default | Accepted alternatives | Change |
|---|---|---|---|---|
| PA chest | WB, 72 in | **WB**. Standing, chin up, hands on the hips, shoulders rolled forward | Seated at WB (wheelchair); AP with PORT when the patient cannot stand | Pose (shoulders forward, hands on hips) |
| Lateral chest | WB, left lateral | **WB**. Standing, left side to the IR, arms raised above the head | Seated at WB; right lateral when indicated | Pose |
| AP chest | Table, TB, 40 in | **PORT**. Bedside or stretcher, semi-erect where possible, detector behind the patient, SID about 50 in (40–72) | Supine on the table, TB; AP upright at WB (wheelchair) | **Equipment:** portable (**New**) |
| PA oblique chest LAO / RAO | WB | **WB**. Standing, 45° anterior oblique (60° for the heart) | | Pose |
| AP lordotic chest | WB | **WB**. Standing about 1 ft in front of the stand, leaning back so the shoulders touch it | AP axial with CR 15–20° cephalic, standing straight | Pose |

### Abdomen (grid)

| Projection | Today | Recommended default | Accepted alternatives | Change |
|---|---|---|---|---|
| KUB / AP abdomen | Table, TB | **TB**. Supine, arms at the sides, support under the knees | PORT | Pose (arms away from the field) |
| AP oblique abdomen RPO / LPO | Table, TB | **TB**. Posterior oblique 30–45°, supported on sponges | | Pose: rolled with supports |

### Spine (grid)

| Projection | Today | Recommended default | Accepted alternatives | Change |
|---|---|---|---|---|
| AP axial C-spine | Table, TB | **WB**. Upright (standing or seated), CR 15–20° cephalic | Supine on the table, TB (trauma, collar on) | **Station** |
| Lateral C-spine | WB, 72 in | **WB**. Upright, shoulders depressed (weights), 60–72 in | Cross-table lateral, supine (trauma), **VIR**, horizontal beam | Pose |
| AP T-spine | Table, TB | **TB**. Supine, knees flexed, arms at the sides | Upright at WB | Pose |
| Lateral T-spine | Table, TB | **TB**. Left lateral recumbent, arms forward at right angles, knees flexed, waist support | Upright at WB | Pose: real lateral recumbent (today the arm props the trunk) |
| AP L-spine | Table, TB | **TB**. Supine, knees flexed (lumbar curve flattened) | Upright, weight-bearing at WB (scoliosis, instability) | Pose |
| Lateral L-spine | Table, TB | **TB**. Lateral recumbent, knees flexed, waist support so the spine is parallel to the table | Upright at WB; cross-table lateral (trauma), **VIR** | Pose |

### Skull and facial bones (grid)

Recommended default for the series: **upright at the wall Bucky, usually seated**. This is standard for sinuses (air-fluid
levels need an upright patient) and common for skull and facial bones. Recumbent work on the table is the accepted
alternative, and the trauma route.

| Projection | Today | Recommended default | Accepted alternatives | Change |
|---|---|---|---|---|
| Caldwell (PA axial) | Table, TB | **WB**. Seated facing the stand, forehead and nose against it, OML perpendicular, CR 15° caudal | Prone on the table; reverse Caldwell supine (trauma) | **Station** |
| Reverse Caldwell | Table, TB | **TB**. Supine (it is the trauma alternative by nature) | Upright, back to the stand | Pose |
| Towne (AP axial) | Table, TB | **WB**. Seated, back to the stand, CR 30° caudal to OML (37° to IOML) | Supine on the table, TB | **Station** |
| Lateral skull | Table, TB | **WB**. Seated, side of interest against the stand, MSP parallel | Semi-prone on the table; cross-table lateral (trauma), **VIR** | **Station** |
| Waters / modified Waters | Table, TB | **WB**. Seated, chin on the stand, MML perpendicular (Waters) or LML (modified) | Prone on the table; reverse Waters supine (trauma) | **Station** |
| Lateral nasal bones | Table, TB | Upright seated, small non-grid IR (**VIR**, or WB with the grid removed) | Recumbent on the table, TT | **Station** |
| PA axial / parietoacanthial / lateral orbits | Table, TB | **WB**. Seated, as Caldwell, Waters and lateral | Recumbent on the table | **Station** |
| PA mandible | Table, TB | **WB**. Seated, forehead and nose against the stand | Prone on the table | **Station** |
| AP axial mandible | Table, TB | **WB**. Seated, back to the stand | Supine on the table | **Station** |
| Axiolateral oblique mandible | Table, TB | **WB** (seated) or **TT** (recumbent), head tilted and rotated toward the IR, CR 25° cephalic | Either, by department | **Station**, plus head pose |

### Summary of the audit

- **Equipment or body position still to change:** 20 projections.
  - humerus ×2: to the wall Bucky;
  - foot ×3: from the stool and floor detector to the table;
  - AP axial C-spine: to the wall Bucky;
  - skull and facial bones ×12: to the wall Bucky (reverse Caldwell stays on the table);
  - cross-table hip: from a held IR to a VIR holder;
  - AP chest: to portable.

  The 8 shoulder projections moved to the wall Bucky today.
- **Equipment right, pose must become natural:** the other 35, plus the 8 shoulder projections. Notable cases:
  - the lateral knee;
  - lateral T- and L-spine;
  - the frog-leg hips;
  - the long-sitting ankle;
  - every forearm and elbow set-up (shoulder at table height).
- **New equipment needed:** VIR (free-standing vertical IR) and PORT (mobile unit and wireless detector, with a bed or
  stretcher).
- **Gaps in the library** (no projection exists yet): upright abdomen (WB), left lateral decubitus abdomen and chest
  (horizontal beam, WB or VIR), lateral decubitus chest, trauma cross-table lateral C-spine as its own technique,
  oblique C- and L-spine, sacrum/coccyx, SI joints, patella tangential, calcaneus, tibia/fibula, femur, toes, thumb,
  scaphoid. These are proposals for later phases, not 3d.

---

## 4. Proposed architecture

The principle: **the patient is positioned in the room the way a radiographer would position them. The projection is
the result of that set-up, not its starting point.** Today the beam is chosen relative to a standing figure and the
figure is rotated to fit. In 3d, the body position and supports place the patient, the equipment places the IR and the
tube, and the projection geometry follows from where they all are.

### 4.1 Positioning techniques (data, pure module, unit-tested)

New module `src/world/techniques.mjs`. Each projection gets one or more **techniques**, with one marked default:

```
kneeLat: [
  { id: 'recumbent', label: 'Lateral recumbent', default: true,
    body: 'lateralRecumbent', side: 'affected-down',
    equipment: 'TT', ir: { plane: 'table', orient: 'portrait' },
    beam: { dir: 'vertical', angle: +5 },          // cephalic
    pose: { affected: { knee: 25 }, other: 'forwardSupported', arms: 'forwardOnPillow', head: 'pillow' },
    supports: ['pillowHead', 'sandbagUnderOtherKnee'] },
  { id: 'crossTable', label: 'Cross-table lateral (trauma)',
    body: 'supine', equipment: 'VIR', ir: { plane: 'vertical', beside: 'knee' },
    beam: { dir: 'horizontal', angle: 0 },
    pose: { affected: { knee: 10, elevated: 'support' } } },
  { id: 'modified', label: 'Modified: leg rotated', body: 'semiRecumbent', ... }
]
```

The techniques are the audit tables above, written as data. The same data drives the room, the poses, the default
equipment, the beam direction and the exam scenarios.

### 4.2 Body positions and support (pure module, unit-tested)

New module `src/world/body-position.mjs`. A body position sets the **trunk** in the room:

- the positions: supine, prone, upright standing, seated (stool, wheelchair, table side), long-sitting, semi-erect,
  lateral recumbent (left/right), anterior and posterior obliques, and lateral, dorsal and ventral decubitus;
- for each position, which part of the body rests on which surface.

Resting is solved against the support surfaces:
- the trunk settles until its lowest skin points touch the tabletop, mattress, seat or stand cover;
- positioning aids (pillow, sponges, sandbags, a 45° step sponge) are real objects in the room that the body can rest on.

Gravity is modelled as far as the figure allows: a resting body touches its support at plausible contact points, and
limbs that are not held up rest on something. Soft-tissue flattening against the table is not modelled (see risks).

### 4.3 Regional posing with joint limits (ES module)

New module `src/scene/pose-solver.mjs`. It replaces `figPose`, which today is one long function per body-part group.
The body is posed **by region, in anatomical terms**:
- head and neck: flexion, rotation, tilt;
- shoulder girdle: protraction, depression;
- arm: flexion, abduction, humeral rotation;
- elbow; forearm pronation and supination; wrist;
- pelvis: roll and obliquity; hip: flexion, abduction, rotation; knee; ankle.

Every joint has an anatomical **range of motion** and the solver clamps to it, so joints only bend and rotate in
plausible ways. Limb end points can be **pinned to a surface**: "forearm resting on the table", "other knee on a
sandbag". The solver then bends the chain so the limb rests on the surface rather than floating above it or passing
through it.

The student's controls (hip bend, arm position, part rotation and so on) become these anatomical motions. Each
technique supplies a neutral start, which is the "neutral exam start" already on the checklist.

### 4.4 Equipment model

The room gets the two missing receptors:
- **VIR:** a mobile vertical IR holder with height and position, optional grid;
- **PORT:** a mobile X-ray unit (tube on an articulated arm, its own travel and angle limits, SID set freely), a
  wireless detector, and a stretcher and bed as supports.

The receptor is chosen by the technique, not by a body-part group. `stationFor` and `receptorFor` in
`room-layout.mjs` are replaced by the technique data.

### 4.5 Geometry, radiograph and grading

- The patient is now placed in the room by the body position and pose, not by one rigid turn. So the beam, IR and
  anatomy are all known in room space.
- The radiograph is rendered from room geometry. This is the point where the **room-measured OID becomes the source of
  magnification**, as you decided, one projection at a time as each one is validated.
- **Grading moves gradually.** During 3d, an adapter turns the room set-up into the values the current check reads.
  Projections that have not been migrated keep their grading fingerprint. Migrated projections change it, and the
  change is recorded. Phase 3f then grades on room coordinates throughout and removes the adapter, as planned.

### 4.6 The student's workflow

1. Choose the exam. The default technique is preselected; accepted alternatives are offered ("Cross-table lateral
   (trauma)").
2. The room sets up the patient and equipment for that technique in a neutral start.
3. The student positions the patient (regional controls and direct handles in 3D), the equipment and the beam.
4. Expose. The radiograph and the evaluation follow from the set-up.

In Practical exam mode, a scenario can **require** a technique. For example: "The patient cannot roll onto their side."
The student must then choose cross-table, and choosing the wrong technique is graded.

### 4.7 Display orientation (done in this step)

`xrDisplay()` in `expose.js` decides how the image is shown. It never changes acquisition:
- PA projections are shown as if facing the patient;
- laterals are shown facing left;
- the side marker is the limb side for sided exams, and the side nearest the IR for laterals and obliques.

The sweep confirms it: the acquired images and the grading are byte-identical.

---

## 5. Implementation order

1. **Techniques and equipment.** `techniques.mjs` with the audit data, VIR and PORT in the room, a technique picker.
   Station changes from the audit (humerus, foot, C-spine, skull, cross-table hip). Unit tests for the data and the
   geometry.
2. **Body positions and support.** Body-position solver, contact against supports, positioning aids. Unit tests for
   contact and support. The hanging-arm and head problems that inflate OID go away here: arms and head get their own
   resting positions.
3. **Pose solver with joint limits and limb resting.** Collision check of the skin against the table and stand.
4. **Pilot: lateral knee.** Lateral recumbent, cross-table and modified, end to end: room, radiograph, grading, tube's-eye
   view. Review with you before continuing.
5. **Migrate the library region by region**, each region reviewed with you:
   1. lower limb;
   2. upper limb and shoulder;
   3. spine;
   4. pelvis and abdomen;
   5. chest, including portable;
   6. skull.
6. **Room OID as the source of magnification** for each migrated projection, with the sweep change recorded.

**Acceptance checks for each projection,** automated where possible:
- contact: supported skin within 5 mm of its support;
- no skin more than 5 mm inside the table or stand;
- every joint within its range of motion;
- "Show ideal" reaches the CR target and full marks;
- the measured OID is plausible against textbook values;
- a review sheet of screenshots per technique for your sign-off.

Touch input on real hardware (tablet, touchscreen laptop) remains a gate for completing the room interface.

---

## 6. Risks and limits

- **The figure.** It is a 24-bone skinned figure with no finger bones; fingers, thumb and forearm twist are runtime
  rigs. Lying on the side compresses the lower shoulder and hip, which this mesh cannot deform convincingly. Expect
  some skin-to-table overlap. It can be hidden with tolerances and shoulder protraction, but not truly fixed.
- **Scale of work.** 3d is the largest phase so far: 63 projections, about 90 techniques. The pilot-first order keeps
  each step reviewable.
- **Grading fingerprint.** It will change for each migrated projection. Each change will be recorded with its reason,
  as now.

---

## 7. Decisions needed

1. **Approve the audit tables**: the defaults and alternatives, in particular:
   - skull and facial bones upright at the wall Bucky;
   - AP chest as portable;
   - foot on the table rather than a stool and floor detector;
   - humerus upright.
2. **The figure:** keep the current figure (accepting the limits in section 6), or source a higher-fidelity rigged
   anatomical model with a licence suitable for a commercial product, for natural lying positions. This has a cost and
   licensing side.
3. **Library gaps:** which missing projections (upright abdomen, decubitus, others) to add, and when.
4. **Exam scenarios that require a technique** (e.g. "cannot roll"): in 3d, or in Phase 5 with the practical exam work.
5. **Display of limb laterals:** as now implemented, the left lateral knee and left cross-table hip are also mirrored to
   show anterior on the image left, like the other laterals. Some departments show extremity laterals as the tube sees
   them instead. Keep facing-left for all laterals?
