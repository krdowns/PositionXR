// Tolerance scoring (src/core/state.js) and the 100-point practical exam grade (src/exam/practical.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadApp } from './helpers/load-app.mjs';

test('tolerance scorer: exact, close, fail, scaled by difficulty', () => {
  const { ev, run } = loadApp();
  assert.deepEqual(ev('[L(0.4,.5,1),L(0.5,.5,1),L(0.8,.5,1),L(1,.5,1),L(1.2,.5,1)]'), [2, 2, 1, 1, 0]);
  run('TOLK=0.7'); // advanced: tighter
  assert.deepEqual(ev('[L(0.4,.5,1),L(0.6,.5,1),L(0.8,.5,1)]'), [1, 1, 0]);
  run('TOLK=1.5'); // beginner: more forgiving
  assert.deepEqual(ev('[L(0.7,.5,1),L(1.4,.5,1),L(1.6,.5,1)]'), [2, 1, 0]);
});

// criteria rows are [score 0|1|2, criterion name, detail]
const rows = (over = {}) => JSON.stringify(['Part rotation', 'Central ray location', 'Tube angle', 'Long-axis alignment',
  'IR centered to central ray', 'IR coverage', 'Collimation', 'SID', 'Grid use', 'Receptor exposure', 'Contrast']
  .map(n => [over[n] ?? 2, n, '']));

test('a perfect setup scores 100 and is acceptable', () => {
  const g = loadApp().ev(`grade(${rows()},{})`);
  assert.equal(g.score, 100); assert.equal(g.status, 'green');
  assert.equal(g.cats.reduce((a, c) => a + c.w, 0), 100);
});

test('category weights match the specification (25/20/15/15/10/15)', () => {
  const g = loadApp().ev(`grade(${rows()},{})`);
  assert.deepEqual(Object.fromEntries(g.cats.map(c => [c.k, c.w])), { pos: 25, cr: 20, ir: 15, col: 15, sid: 10, exp: 15 });
});

test('a minor deviation costs 40% of its share and gives a yellow result', () => {
  // SID is one of two items in the 10-point "sid" category: 0.6 + 1 over 2 items = 0.8 -> loses 2 points
  const g = loadApp().ev(`grade(${rows({ SID: 1 })},{})`);
  assert.equal(g.score, 98); assert.equal(g.status, 'yellow');
});

test('any diagnostically unacceptable error requires a repeat, whatever the score', () => {
  const g = loadApp().ev(`grade(${rows({ 'Tube angle': 0 })},{})`);
  assert.equal(g.status, 'red'); assert.ok(g.score >= 80, 'score alone would have passed');
  assert.equal(g.red.length, 1);
});

test('scores below 70 are red even without a single failed item', () => {
  const all = Object.fromEntries(['Part rotation', 'Central ray location', 'Tube angle', 'Long-axis alignment',
    'IR centered to central ray', 'IR coverage', 'Collimation', 'SID', 'Grid use', 'Receptor exposure', 'Contrast'].map(n => [n, 1]));
  const g = loadApp().ev(`grade(${rows(all)},{})`);
  assert.equal(g.score, 60); assert.equal(g.status, 'red');
});

test('per-projection weights override the defaults and are renormalized to 100', () => {
  const g = loadApp().ev(`grade(${rows({ 'Receptor exposure': 0 })},{w:{exp:30}})`);
  const exp = g.cats.find(c => c.k === 'exp');
  assert.ok(Math.abs(g.cats.reduce((a, c) => a + c.w, 0) - 100) < 1e-9);
  assert.ok(exp.w > 15, 'exposure share increased');
});

test('exam history is stored on the device under the released key', () => {
  const app = loadApp();
  app.run(`HX.flush=async()=>{};HX.add({id:'a',score:90});HX.add({id:'b',score:70});`);
  assert.deepEqual(app.ev('HX.all().map(r=>r.score)'), [90, 70]);
  assert.ok(app.storage.has('pxr_exams_v1'));
  app.run('HX.clear()');
  assert.deepEqual(app.ev('HX.all()'), []);
});
