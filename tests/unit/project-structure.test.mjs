// Structural checks: every script and stylesheet index.html loads exists, and the binary assets are intact.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');

test('every local script and stylesheet referenced by index.html exists', () => {
  const refs = [...html.matchAll(/(?:src|href)="((?:src|styles)\/[^"]+)"/g)].map(m => m[1]);
  assert.ok(refs.length > 20, 'expected the split scripts to be referenced');
  for (const r of refs) assert.ok(existsSync(join(ROOT, r)), `missing ${r}`);
});

test('patient model is a valid glTF binary with a skin', () => {
  const b = readFileSync(join(ROOT, 'assets/models/patient.glb'));
  assert.equal(b.toString('ascii', 0, 4), 'glTF');
  assert.equal(b.readUInt32LE(8), b.length, 'GLB length header matches file size');
  const json = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)));
  assert.equal(json.skins.length, 1);
  for (const n of ['Hips', 'Head', 'RightHand', 'LeftFoot']) assert.ok(json.nodes.some(x => x.name === n), n);
});

test('x-ray mesh blob covers every part listed in XR_META', () => {
  const src = readFileSync(join(ROOT, 'src/imaging/xray-init.js'), 'utf8');
  const meta = JSON.parse(src.match(/const XR_META=(\[.*?\]);/s)[1]);
  const bin = readFileSync(join(ROOT, 'assets/xray/skeleton.bin'));
  for (const m of meta) {
    assert.equal(m.lenP, m.nv * 6, `${m.name} positions are 3 x uint16 per vertex`);
    assert.ok(m.off + m.lenP + m.lenN + m.lenI <= bin.length, `${m.name} fits in the blob`);
  }
  assert.ok(meta.some(m => m.name === 'heart'), 'heart mesh present (not yet placed in the scene)');
});
