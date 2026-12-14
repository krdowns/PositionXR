// Positioning techniques (Phase 3d): the data, the selection, and how a technique changes the projection's values.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../src/world/positioning-techniques.mjs';
import { STATIONS, receptorFor, patientRotation, applyR } from '../../src/world/room-layout.mjs';
import { loadApp, LOGIC_SCRIPTS } from './helpers/load-app.mjs';

const RECEPTORS = ['tableBucky', 'tabletopDetector', 'wallBucky', 'verticalIR', 'floorDetector'];

test('every technique is complete and consistent with the room', () => {
  for (const [pj, list] of Object.entries(T.TECHNIQUES)) {
    assert.equal(list.filter(t => t.default).length, 1, `${pj}: exactly one default technique`);
    assert.equal(new Set(list.map(t => t.id)).size, list.length, `${pj}: technique ids are unique`);
    for (const t of list) {
      const at = `${pj}/${t.id}`;
      assert.ok(t.label && t.note, `${at}: label and note`);
      assert.ok(T.BODY_POSITIONS[t.body], `${at}: body position ${t.body}`);
      assert.ok(T.EQUIPMENT[t.equipment], `${at}: equipment ${t.equipment}`);
      assert.ok(STATIONS[t.station], `${at}: station ${t.station}`);
      assert.ok(RECEPTORS.includes(t.receptor), `${at}: receptor ${t.receptor}`);
      assert.equal(T.equipmentForReceptor(t.receptor), t.equipment, `${at}: the receptor is the named equipment`);
      assert.ok(['vertical', 'horizontal'].includes(t.beam), `${at}: beam`);
      // the default technique is the projection as defined in projections.js: it changes none of its values
      if (t.default) assert.deepEqual(t.overrides, {}, `${at}: the default technique has no overrides`);
    }
  }
});

test('the beam direction of each technique matches its station', () => {
  const lateral = { r: [0, 0, -1], u: [0, 1, 0], w: [1, 0, 0] };   // the lateral knee frame ('s')
  for (const t of T.TECHNIQUES.kneeLat) {
    const beamInRoom = applyR(patientRotation(t.station, lateral, [0, 0, 1]), lateral.w);
    if (t.beam === 'vertical') assert.ok(Math.abs(beamInRoom[1]) > 0.999, `${t.id}: vertical beam`);
    else assert.ok(Math.abs(beamInRoom[1]) < 1e-9, `${t.id}: horizontal beam`);
  }
});

test('lateral knee: lateral recumbent by default, cross-table with a vertical IR for trauma', () => {
  const list = T.techniquesFor('kneeLat', null);
  assert.equal(list[0].id, 'recumbent');
  assert.equal(list[0].equipment, 'TT');
  const ct = list.find(t => t.id === 'crossTable');
  assert.equal(ct.equipment, 'VIR');
  assert.equal(ct.body, 'supine');
  assert.equal(ct.overrides.ang, 0, 'horizontal beam without a cephalic angle');
});

test('selection falls back to the default; unmigrated projections get one legacy technique from the room', () => {
  assert.equal(T.selectTechnique('kneeLat', 'nonsense', null).id, 'recumbent');
  assert.equal(T.selectTechnique('kneeLat', 'crossTable', null).id, 'crossTable');
  const legacy = { station: 'table', receptor: receptorFor('table', true) };
  const list = T.techniquesFor('abdAP', legacy);
  assert.equal(list.length, 1);
  assert.equal(list[0].legacy, true);
  assert.equal(list[0].equipment, 'TB');
  assert.equal(T.techniquesFor('chestPA', { station: 'wall', receptor: 'wallBucky' })[0].equipment, 'WB');
  assert.equal(T.techniquesFor('pelDM', { station: 'crossTable', receptor: receptorFor('crossTable', true) })[0].equipment, 'VIR');
});

test('applyTechnique merges the overrides into a copy', () => {
  const base = { ang: 5, pk: 25, n: 'Lateral knee' };
  const t = T.selectTechnique('kneeLat', 'crossTable', null);
  const out = T.applyTechnique(base, t);
  assert.equal(out.ang, 0); assert.equal(out.pk, 10); assert.equal(out.n, 'Lateral knee');
  assert.equal(base.ang, 5, 'the base values are not changed');
});

test('the selected technique sets the projection values the grader reads, and only for that projection', () => {
  const app = loadApp([...LOGIC_SCRIPTS.slice(0, LOGIC_SCRIPTS.indexOf('src/core/state.js') + 1), 'src/positioning/positioning-technique.js']);
  app.run(`window.PXWorld = { Techniques: { selectTechnique: ${T.selectTechnique.toString().replace(/^function selectTechnique/, 'function')}, techniquesFor: () => [], applyTechnique: (b, t) => ({ ...b, ...t.overrides }) } };`);
  // selectTechnique above calls techniquesFor from its own module, so give the context one that knows the data
  app.run(`var TECH_DATA = ${JSON.stringify(T.TECHNIQUES)}; function techniquesFor(pj){ const own = TECH_DATA[pj]; return own ? [...own].sort((a,b)=>(b.default?1:0)-(a.default?1:0)) : []; }`);
  app.run(`reset(); st.pj = 'kneeLat'; ptechSync();`);
  assert.equal(app.ev('PJ.kneeLat.ang'), 5, 'default technique: CR 5 degrees cephalic');
  app.run(`ptechSet('crossTable');`);
  assert.equal(app.ev('PJ.kneeLat.ang'), 0);
  assert.equal(app.ev('PJ.kneeLat.pk'), 10);
  // Reset keeps the technique for the same projection
  app.run(`reset(); st.pj = 'kneeLat'; ptechSync();`);
  assert.equal(app.ev('st.ptech'), 'crossTable');
  // another projection: the technique is dropped and the lateral knee's values are restored
  app.run(`reset(); st.pj = 'kneeAP'; ptechSync();`);
  assert.equal(app.ev('st.ptech'), null);
  assert.equal(app.ev('PJ.kneeLat.ang'), 5);
  assert.equal(app.ev('PJ.kneeLat.__tech'), undefined);
});

test('lower limb: supine on the table with the IR on the tabletop; the foot can also be done seated', () => {
  for (const pj of ['footAP', 'footOB', 'footLO', 'ankleAP', 'ankleMo', 'ankleOB', 'kneeAP', 'kneeIO', 'kneeEO']) {
    const t = T.techniquesFor(pj, null)[0];
    assert.equal(t.id, 'supine', pj);
    assert.equal(t.station, 'table', pj);
    assert.equal(t.equipment, 'TT', pj);
    assert.ok(t.pose, `${pj} has a body pose`);
    assert.ok(['foot', 'ankle', 'knee'].includes(t.poseOpts.part), pj);
  }
  assert.equal(T.selectTechnique('footAP', 'seated', null).receptor, 'floorDetector');
  assert.equal(T.techniquesFor('ankleAP', null).length, 1);
});
