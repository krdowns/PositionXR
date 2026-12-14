// One-time migration: splits the original single-file app (_original/positioning-lab.html)
// into binary assets, a stylesheet and ordered script files, without changing behaviour.
// Kept in the repo as a record of how the split was made. Usage: node tools/migrate-split.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, '_original', 'positioning-lab.html');
const lines = readFileSync(SRC, 'utf8').replace(/\r\n/g, '\n').split('\n');
const L = n => lines[n - 1];                       // 1-based, matches the audit's line numbers
const range = (a, b) => lines.slice(a - 1, b).join('\n');
const out = (rel, text) => { const p = join(ROOT, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text); console.log('wrote', rel, text.length); };
const once = (text, needle, repl, label) => {
  const n = text.split(needle).length - 1;
  if (n !== 1) throw new Error(`${label}: expected exactly one match, found ${n}`);
  return text.replace(needle, repl);
};

// ---- sanity checks on the source layout
const expect = (n, start) => { if (!L(n).startsWith(start)) throw new Error(`line ${n} does not start with ${start}: ${L(n).slice(0, 60)}`); };
expect(6, '<style>'); expect(216, '</style></head>'); expect(217, '<body>');
expect(326, "<script>const MODEL_B64='"); expect(327, "<script>const XR_B64='"); expect(328, '<script>');
expect(1447, 'reset();PXE.init();UIT.init();changed();figInit();'); expect(1448, '</script></body></html>');

// ---- binary assets
const b64 = (line, name) => { const s = line.indexOf("'") + 1, e = line.indexOf("'", s); if (!line.slice(e).startsWith("';</script>")) throw new Error(name + ' end'); return Buffer.from(line.slice(s, e), 'base64'); };
const glb = b64(L(326), 'MODEL_B64'), xr = b64(L(327), 'XR_B64');
if (glb.toString('ascii', 0, 4) !== 'glTF') throw new Error('model is not a GLB');
mkdirSync(join(ROOT, 'assets/models'), { recursive: true }); mkdirSync(join(ROOT, 'assets/xray'), { recursive: true });
writeFileSync(join(ROOT, 'assets/models/patient.glb'), glb); console.log('wrote assets/models/patient.glb', glb.length);
writeFileSync(join(ROOT, 'assets/xray/skeleton.bin'), xr); console.log('wrote assets/xray/skeleton.bin', xr.length);

// ---- stylesheet
out('styles/app.css', range(7, 215) + '\n');

// ---- scripts, in the original execution order (classic scripts share one global scope)
const HDR = f => `// ${f}\n// Split from the original single-file app; behaviour unchanged. See CLAUDE.md for the module map.\n`;
const parts = [
  ['src/core/base.js', 329, 329],
  ['src/legacy/svg-anatomy.js', 330, 506],
  ['src/views/head-and-angle-tool.js', 507, 540],
  ['src/legacy/svg-anatomy-limbs.js', 541, 603],
  ['src/data/projections.js', 604, 668],
  ['src/core/state.js', 669, 680],
  ['src/views/table-and-side-view.js', 681, 716],
  ['src/positioning/anatomical-targets.js', 717, 812],
  ['src/grading/positioning-check.js', 813, 851],
  ['src/imaging/expose.js', 852, 874],
  ['src/ui/controls.js', 875, 913],
  ['src/scene/figure.js', 914, 1013],
  ['src/scene/hand-rig.js', 1014, 1066],
  ['src/imaging/xray-init.js', 1067, 1152],
  ['src/imaging/xray-render.js', 1153, 1184],
  ['src/scene/snapshots.js', 1185, 1219],
  ['src/services/accounts.js', 1220, 1255],
  ['src/physics/technique.js', 1256, 1330],
  ['src/exam/practical.js', 1331, 1432],
  ['src/ui/tabs-and-numbers.js', 1433, 1446],
];
// every code line 329..1446 must be covered exactly once
for (let n = 329, i = 0; n <= 1446; n++) { while (parts[i][2] < n) i++; if (parts[i][1] > n) throw new Error('gap at line ' + n); }

for (const [f, a, b] of parts) {
  let t = range(a, b);
  if (f === 'src/scene/figure.js') t = once(t,
    'const bin=atob(MODEL_B64),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);',
    'const u8=new Uint8Array(ASSETS.model);', 'figInit model');
  if (f === 'src/imaging/xray-init.js') t = once(t,
    'const raw=atob(XR_B64),bin=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bin[i]=raw.charCodeAt(i);',
    'const bin=new Uint8Array(ASSETS.xray);', 'xrayInit bin');
  out(f, HDR(f) + t + '\n');
}

out('src/core/assets.js', HDR('src/core/assets.js') +
`// Binary assets that used to be embedded as base64 in the HTML.
const ASSETS={model:null,xray:null};
async function loadAssets(){
 const get=async u=>{const r=await fetch(u);if(!r.ok)throw new Error('Failed to load '+u+' ('+r.status+')');return r.arrayBuffer();};
 [ASSETS.model,ASSETS.xray]=await Promise.all([get('assets/models/patient.glb'),get('assets/xray/skeleton.bin')]);
 return ASSETS;}
`);
out('src/main.js', HDR('src/main.js') +
`reset();PXE.init();UIT.init();changed();
loadAssets().then(figInit).catch(e=>{FIG.fail=true;console.error(e);});
`);

// ---- index.html
const scripts = ['src/core/assets.js', ...parts.map(p => p[0]), 'src/main.js'];
const html = [
  range(1, 5),
  '<link rel="stylesheet" href="styles/app.css">',
  '</head>',
  range(217, 325),
  ...scripts.map(s => `<script src="${s}"></script>`),
  '</body></html>', ''
].join('\n');
out('index.html', html);
