// Rebuilds a GLB keeping only what the app uses: nodes, the skinned mesh and its skin.
// Drops images, textures, samplers and animations, and repacks the binary buffer.
// The app replaces the model's material at load time, so textures are never shown.
// Usage: node tools/slim-model.mjs <in.glb> <out.glb>
import { readFileSync, writeFileSync } from 'node:fs';

const [, , inPath, outPath] = process.argv;
if (!inPath || !outPath) { console.error('usage: node tools/slim-model.mjs <in.glb> <out.glb>'); process.exit(1); }
const glb = readFileSync(inPath);
if (glb.toString('ascii', 0, 4) !== 'glTF' || glb.readUInt32LE(4) !== 2) throw new Error('not a glTF 2.0 binary');
const jsonLen = glb.readUInt32LE(12);
const json = JSON.parse(glb.toString('utf8', 20, 20 + jsonLen));
const binStart = 20 + jsonLen + 8, bin = glb.subarray(binStart, binStart + glb.readUInt32LE(20 + jsonLen));

const COMP = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const NCOMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };

// accessors still needed
const keep = new Set();
for (const m of json.meshes) for (const p of m.primitives) {
  Object.values(p.attributes).forEach(i => keep.add(i));
  if (p.indices !== undefined) keep.add(p.indices);
  for (const t of p.targets || []) Object.values(t).forEach(i => keep.add(i));
}
for (const s of json.skins || []) if (s.inverseBindMatrices !== undefined) keep.add(s.inverseBindMatrices);

// repack: each kept accessor gets its own tightly packed bufferView
const chunks = [], views = [], accessors = [], remap = new Map();
let offset = 0;
for (const [i, a] of json.accessors.entries()) {
  if (!keep.has(i)) continue;
  if (a.sparse) throw new Error('sparse accessors are not supported');
  const v = json.bufferViews[a.bufferView], elem = COMP[a.componentType] * NCOMP[a.type];
  const stride = v.byteStride || elem, base = (v.byteOffset || 0) + (a.byteOffset || 0);
  const out = Buffer.alloc(a.count * elem);
  for (let k = 0; k < a.count; k++) bin.copy(out, k * elem, base + k * stride, base + k * stride + elem);
  const pad = (4 - (out.length % 4)) % 4;
  const view = { buffer: 0, byteOffset: offset, byteLength: out.length };
  if (v.target !== undefined) view.target = v.target;
  views.push(view);
  chunks.push(out, Buffer.alloc(pad));
  offset += out.length + pad;
  const na = { ...a, bufferView: views.length - 1 }; delete na.byteOffset;
  remap.set(i, accessors.length); accessors.push(na);
}
const R = i => { if (!remap.has(i)) throw new Error('dangling accessor ' + i); return remap.get(i); };
for (const m of json.meshes) for (const p of m.primitives) {
  for (const k in p.attributes) p.attributes[k] = R(p.attributes[k]);
  if (p.indices !== undefined) p.indices = R(p.indices);
  for (const t of p.targets || []) for (const k in t) t[k] = R(t[k]);
}
for (const s of json.skins || []) if (s.inverseBindMatrices !== undefined) s.inverseBindMatrices = R(s.inverseBindMatrices);

for (const m of json.materials || []) {
  delete m.normalTexture; delete m.occlusionTexture; delete m.emissiveTexture;
  if (m.pbrMetallicRoughness) { delete m.pbrMetallicRoughness.baseColorTexture; delete m.pbrMetallicRoughness.metallicRoughnessTexture; }
}
delete json.images; delete json.textures; delete json.samplers; delete json.animations;
json.accessors = accessors; json.bufferViews = views; json.buffers = [{ byteLength: offset }];
json.asset.generator = (json.asset.generator || '') + ' + PositionXR slim-model';

let js = Buffer.from(JSON.stringify(json), 'utf8');
js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
const body = Buffer.concat(chunks);
const header = Buffer.alloc(12), jh = Buffer.alloc(8), bh = Buffer.alloc(8);
header.write('glTF', 0, 'ascii'); header.writeUInt32LE(2, 4); header.writeUInt32LE(12 + 8 + js.length + 8 + body.length, 8);
jh.writeUInt32LE(js.length, 0); jh.write('JSON', 4, 'ascii');
bh.writeUInt32LE(body.length, 0); bh.write('BIN\0', 4, 'latin1');
writeFileSync(outPath, Buffer.concat([header, jh, js, bh, body]));
console.log(`${inPath}: ${glb.length} bytes -> ${outPath}: ${12 + 8 + js.length + 8 + body.length} bytes (${accessors.length} accessors kept of ${keep.size})`);
