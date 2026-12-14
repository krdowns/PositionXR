// Starting side for each exam (src/core/state.js): lateral chest and lateral T-spine start as a left lateral.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadApp } from './helpers/load-app.mjs';

test('lateral chest and lateral T-spine start as a left lateral; other exams on the right', () => {
  const { ev } = loadApp();
  assert.equal(ev(`defSide('chestLat')`), 'L');
  assert.equal(ev(`defSide('spTLat')`), 'L');
  for (const k of ['handPA', 'kneeLat', 'spLLat', 'spCLat', 'chestPA', 'pelDM']) assert.equal(ev(`defSide('${k}')`), 'R', k);
});

test('reset() keeps the starting side of the current exam', () => {
  const { ev, run } = loadApp();
  run(`reset(); st.pj='chestLat'; reset();`);
  assert.equal(ev(`st.ps`), 'L');
  run(`st.pj='handPA'; reset();`);
  assert.equal(ev(`st.ps`), 'R');
});
