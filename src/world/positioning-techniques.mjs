// src/world/positioning-techniques.mjs
// Positioning techniques (Phase 3d): how a projection is done in the room. A projection can be done in more than one
// clinically accepted way (lateral knee: lateral recumbent on the table, or cross-table with a vertical IR for trauma).
// Each technique names the body position, the equipment, the beam direction and the pose the patient is put in; the
// room, the figure's pose, the radiograph and the grading all follow from the selected technique.
//
// Pure data and functions; no Three.js and no DOM. Unit-tested in tests/unit/positioning-techniques.test.mjs.
// Projections without their own entry here keep the set-up the room derived for them before Phase 3d (one "legacy"
// technique built from the room station); they are migrated region by region (docs/PHASE3D-PROPOSAL.md, section 5).

/** The equipment the system distinguishes (docs/PHASE3D-PROPOSAL.md, section 2). */
export const EQUIPMENT = {
  TB:   { label: 'Table Bucky', grid: true },
  TT:   { label: 'Tabletop IR', grid: false },
  WB:   { label: 'Upright wall Bucky', grid: true },
  VIR:  { label: 'Free-standing vertical IR', grid: false },
  PORT: { label: 'Portable detector with mobile X-ray unit', grid: false },
};

/** Body positions, in the words used in radiography. */
export const BODY_POSITIONS = {
  supine: 'Supine',
  prone: 'Prone',
  lateralRecumbent: 'Lateral recumbent',
  upright: 'Upright',
  seated: 'Seated',
  longSitting: 'Long-sitting on the table',
};

/** Room receptor (room-layout.mjs receptorFor) to equipment code. */
const RECEPTOR_EQUIPMENT = { tableBucky: 'TB', tabletopDetector: 'TT', wallBucky: 'WB', verticalIR: 'VIR', floorDetector: 'TT' };
const STATION_BODY = { table: null, wall: 'upright', crossTable: 'supine', seatedArm: 'seated', longSit: 'longSitting', seatedFoot: 'seated' };

/**
 * Techniques per projection. Fields:
 *   id, label, default      identity; exactly one default per projection
 *   body                    BODY_POSITIONS key
 *   station, receptor       how the room sets it up (room-layout.mjs stations and receptors)
 *   equipment               EQUIPMENT key
 *   beam                    'vertical' | 'horizontal'
 *   pose                    the body pose solved for it (src/scene/body-pose.js), or null for the standard pose
 *   overrides               projection fields that differ from the projection's default technique (src/data/projections.js)
 *   supports                positioning aids used
 *   note                    the set-up in a sentence or two, shown to the student
 */
export const TECHNIQUES = {
  kneeLat: [
    {
      id: 'recumbent', label: 'Lateral recumbent', default: true,
      body: 'lateralRecumbent', station: 'table', receptor: 'tabletopDetector', equipment: 'TT', beam: 'vertical',
      pose: 'lateralRecumbentKnee', overrides: {},
      supports: ['pillow under the head', 'support under the other knee'],
      note: 'Patient lying on the affected side. Knee flexed 20 to 30 degrees, other leg brought forward over it and supported, pelvis and shoulders in a true lateral, arms forward, head on a pillow. IR on the tabletop under the knee, CR 5 to 7 degrees cephalic.',
    },
    {
      id: 'crossTable', label: 'Cross-table lateral (trauma)',
      body: 'supine', station: 'crossTable', receptor: 'verticalIR', equipment: 'VIR', beam: 'horizontal',
      pose: 'crossTableKnee',
      overrides: {
        ang: 0, pk: 10,
        othLeg: { ph: 90, pk: 90, ok: 75, warn: 60, text: 'raise it, hip and knee bent, so it is above the horizontal beam' },
        note: 'Trauma: patient supine, not turned onto the side. Knee extended or slightly flexed (about 10 degrees), leg on a sponge so the back of the knee is in the field, other leg raised out of the beam. Vertical IR against the lateral side of the knee, horizontal beam perpendicular to the IR, no angle.',
      },
      supports: ['support under the leg', 'support under the other leg, raised out of the beam'],
      note: 'Patient supine and not moved onto the side (suspected fracture). Knee extended or only slightly flexed, leg raised on a support so the back of the knee is in the field, other leg raised out of the beam. Vertical IR against the lateral side of the knee, horizontal beam, no angle.',
    },
  ],
  ...lowerLimbSupine(),
};

// Lower limb (no grid; docs/PHASE3D-PROPOSAL.md, section 3): the patient lies supine on the table with the IR on the
// tabletop. The exam leg keeps exactly the pose the projection defines (so the radiograph and grading are unchanged);
// the body is laid down around it: trunk supine on the table, other leg resting extended, arms along the sides, head on
// a pillow. Foot: knee flexed, sole flat on the IR. Ankle and knee: leg extended; obliques by rotating the whole leg.
function lowerLimbSupine() {
  const out = {};
  const supine = (label, pose, part, note) => ({
    id: 'supine', label, default: true,
    body: 'supine', station: 'table', receptor: 'tabletopDetector', equipment: 'TT', beam: 'vertical',
    pose, poseOpts: { part }, overrides: {}, supports: ['pillow under the head'], note,
  });
  const seatedFoot = {
    id: 'seated', label: 'Seated, IR on the floor',
    body: 'seated', station: 'seatedFoot', receptor: 'floorDetector', equipment: 'TT', beam: 'vertical',
    pose: null, overrides: {}, supports: [],
    note: 'Patient seated on a stool or chair, knee flexed, sole flat on an IR on the floor. Used for walking outpatients.',
  };
  const foot = 'Patient supine (or sitting up) on the table, knee flexed, sole flat on the IR on the tabletop, other leg extended.';
  out.footAP = [supine('Supine, knee flexed', 'supineFoot', 'foot', foot + ' CR 10 degrees toward the heel.'), seatedFoot];
  out.footOB = [supine('Supine, knee flexed', 'supineFoot', 'foot', foot + ' Foot turned medially, supported on a sponge.'), seatedFoot];
  out.footLO = [supine('Supine, knee flexed', 'supineFoot', 'foot', foot + ' Foot turned laterally.'), seatedFoot];
  const ankle = 'Patient supine on the table, leg extended, foot dorsiflexed, heel on the IR on the tabletop, other leg extended.';
  out.ankleAP = [supine('Supine, leg extended', 'supineLeg', 'ankle', ankle)];
  out.ankleMo = [supine('Supine, leg extended', 'supineLeg', 'ankle', ankle + ' Whole leg rotated internally 15 to 20 degrees.')];
  out.ankleOB = [supine('Supine, leg extended', 'supineLeg', 'ankle', ankle + ' Whole leg rotated internally 45 degrees.')];
  const knee = 'Patient supine on the table, leg extended, IR on the tabletop under the knee, other leg extended, arms at the sides.';
  out.kneeAP = [supine('Supine, leg extended', 'supineLeg', 'knee', knee + ' No rotation.')];
  out.kneeIO = [supine('Supine, leg extended', 'supineLeg', 'knee', knee + ' Whole leg rotated internally 45 degrees.')];
  out.kneeEO = [supine('Supine, leg extended', 'supineLeg', 'knee', knee + ' Whole leg rotated externally 45 degrees.')];
  return out;
}

/** The technique built from the room station for a projection that has not been migrated yet. */
export function legacyTechnique({ station, receptor }) {
  return {
    id: 'standard', label: 'Standard set-up', default: true, legacy: true,
    body: STATION_BODY[station] ?? null, station, receptor, equipment: RECEPTOR_EQUIPMENT[receptor] ?? null,
    beam: station === 'wall' || station === 'crossTable' ? 'horizontal' : 'vertical',
    pose: null, overrides: {}, supports: [], note: '',
  };
}

/** All techniques for a projection (the legacy one when it has none of its own); the default first. */
export function techniquesFor(pj, legacy) {
  const own = TECHNIQUES[pj];
  if (!own) return legacy ? [legacyTechnique(legacy)] : [];
  return [...own].sort((a, b) => (b.default ? 1 : 0) - (a.default ? 1 : 0));
}

/** The selected technique: `id` when the projection has it, otherwise the projection's default. */
export function selectTechnique(pj, id, legacy) {
  const list = techniquesFor(pj, legacy);
  return list.find(t => t.id === id) || list[0] || null;
}

/** The projection's teaching values for a technique (CR angle, knee flexion, ...): the base values with its overrides. */
export function applyTechnique(base, technique) {
  return technique && technique.overrides ? { ...base, ...technique.overrides } : { ...base };
}

/** Equipment code for a room receptor. */
export const equipmentForReceptor = receptor => RECEPTOR_EQUIPMENT[receptor] ?? null;
