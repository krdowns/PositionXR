// Exposure technique model (src/physics/technique.js): recommendations and the receptor-exposure relationships
// students are taught: mAs is linear, the 15% kVp rule, the inverse square law, grid and AEC behaviour.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadApp } from './helpers/load-app.mjs';

// a fresh app at the standard SID and recommended technique for a projection
// (reset() leaves SID at 40 in; chest projections are standardized at 72 in)
function at(pj, extra = '') {
  const app = loadApp();
  app.run(`reset();st.pj=${JSON.stringify(pj)};st.sid=PJ[st.pj].sid??40;${extra};PXT.def();`);
  return app;
}

test('leaving SID at 40 in for a 72 in chest technique over-exposes by (72/40)^2', () => {
  const app = loadApp();
  app.run(`reset();st.pj='chestPA';PXT.def();`);
  const r = app.ev('PXT.calc().r');
  assert.ok(Math.abs(r - 3.2 / (3.2 * (40 / 72) ** 2)) < 1e-9, `r=${r}`);
});
const near = (a, b, eps = 1e-6, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg || ''} expected ${b}, got ${a}`);

test('nearest standard mAs station is chosen on a log scale', () => {
  const { ev } = loadApp();
  assert.equal(ev('nearSt(MAS_ST,3.24)'), 3.2);
  assert.equal(ev('nearSt(MAS_ST,1.5)'), 1.6);
  assert.equal(ev('nearSt(MAS_ST,1000)'), 400);
});

test('technique recommendations follow the projection, SID and patient build', () => {
  assert.deepEqual(at('handPA').ev('(({kv,mas,grid,sid})=>({kv,mas,grid,sid}))(techRec())'), { kv: 56, mas: 2.5, grid: false, sid: 40 });
  // 72 in SID: mAs scales by (72/40)^2 = 3.24, rounded to the 3.2 station
  assert.deepEqual(at('chestPA').ev('(({kv,mas,grid,sid})=>({kv,mas,grid,sid}))(techRec())'), { kv: 120, mas: 3.2, grid: true, sid: 72 });
  // small patient: 0.6 x mAs and 4 kVp less
  assert.deepEqual(at('handPA', 'st.hab=0').ev('(({kv,mas})=>({kv,mas}))(techRec())'), { kv: 52, mas: 1.6 });
  assert.deepEqual(at('handPA', 'st.hab=2').ev('(({kv,mas})=>({kv,mas}))(techRec())'), { kv: 60, mas: 4 });
});

test('the recommended technique gives the target receptor exposure (DI 0)', () => {
  for (const pj of ['handPA', 'chestPA', 'abdAP', 'skLat', 'kneeLat']) {
    const c = at(pj).ev('PXT.calc()');
    near(c.r, 1, 1e-9, pj); near(c.DI, 0, 1e-9, pj);
  }
});

test('receptor exposure is proportional to mAs (doubling gives DI +3)', () => {
  const c = at('handPA', '').ev('(st.mas=5,PXT.calc())');
  near(c.r, 2, 1e-9); near(c.DI, 10 * Math.log10(2), 1e-9);
});

test('15% kVp rule: +15% kVp roughly doubles exposure; halving mAs restores it', () => {
  const app = at('handPA');
  const up = app.ev('(st.kv=56*1.15,PXT.calc())');
  near(up.r, 1.15 ** 5, 1e-9);
  const back = app.ev('(st.mas=1.25,PXT.calc())');
  near(back.r, 1.15 ** 5 / 2, 1e-9);
  assert.ok(up.k < 1, 'higher kVp lowers subject contrast');
});

test('inverse square law: doubling SID quarters the exposure', () => {
  near(at('handPA').ev('(st.sid=80,PXT.calc())').r, 0.25, 1e-9);
});

test('adding a grid without raising mAs cuts exposure by the grid factor', () => {
  near(at('handPA').ev('(st.grid=true,PXT.calc())').r, 0.4, 1e-9); // GRIDF = 0.4
  near(at('chestPA').ev('(st.grid=false,PXT.calc())').r, 2.5, 1e-9); // removing the recommended grid
});

test('AEC terminates at the needed exposure when the backup mAs is high enough', () => {
  const ok = at('chestPA').ev('(st.aec=true,st.mas=40,PXT.calc())');
  near(ok.r, 1, 1e-9);
  const low = at('chestPA').ev('(st.aec=true,st.mas=1,PXT.calc())');
  near(low.r, 1 / 3.2, 1e-9, 'backup time limits the exposure');
});

test('AEC is rejected for tabletop exams with no AEC chamber', () => {
  assert.equal(at('handPA').ev('(st.aec=true,PXT.validate())').length, 1);
  assert.equal(at('chestPA').ev('(st.aec=true,PXT.validate())').length, 0);
});

test('motion blur scales with exposure time (mAs / mA)', () => {
  // 2.5 mAs at 200 mA = 12.5 ms; 40 mAs at 400 mA = 100 ms: 8x the time, 8x the blur
  const a = at('handPA'), short = a.ev('PXT.calc()'), long = a.ev('(st.mas=40,PXT.calc())');
  near(short.msEff, 12.5, 1e-9); near(long.msEff, 100, 1e-9);
  near(long.mm / short.mm, 8, 1e-9);
});
