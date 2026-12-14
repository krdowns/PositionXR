import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadApp } from './helpers/load-app.mjs';

const app = loadApp(['src/data/projections.js', 'src/data/exam-menu.js']);

test('every projection appears in the exam menu exactly once, with no Other group', () => {
  const all = app.ev('Object.keys(PJ)').sort();
  const groups = app.ev('examMenuGroups()');
  const listed = groups.flatMap(g => g.keys);
  assert.deepEqual([...listed].sort(), all);
  assert.equal(new Set(listed).size, listed.length);
  assert.ok(!groups.some(g => g.label === 'Other'), 'unlisted projections: ' + JSON.stringify(groups.find(g => g.label === 'Other')));
});

test('menu entries name real projections and the HTML has one option per projection', () => {
  const menuKeys = app.ev('PJ_MENU.flatMap(r => r.parts.flatMap(p => p[1]))');
  const missing = menuKeys.filter(k => !app.ev(`!!PJ[${JSON.stringify(k)}]`));
  assert.deepEqual(missing, []);
  const html = app.ev('examMenuHTML()');
  assert.equal((html.match(/<option /g) || []).length, app.ev('Object.keys(PJ).length'));
});
