// M1 spike only (branch spike/capacitor, not for main): adds the device test to the built www/ with a
// "Device test" button, so the test can be run on a phone or tablet without a debugging console.
import { readFile, writeFile, copyFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), WWW = join(ROOT, 'www');
await copyFile(join(ROOT, 'tests', 'browser', 'device-test.js'), join(WWW, 'device-test.js'));
const page = join(WWW, 'index.html');
let html = await readFile(page, 'utf8');
const button = `<button id="spikeTest" type="button" style="position:fixed;z-index:999;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 64px);min-height:44px;padding:0 16px;border-radius:22px;background:#E9A23B;color:#1F1400;border:0;font-weight:700">Device test</button>
<script>document.getElementById('spikeTest').onclick=async e=>{e.target.textContent='Running… (about 1 minute)';e.target.disabled=true;try{await (0,eval)(await (await fetch('device-test.js')).text());}catch(err){alert('Device test failed: '+err);}e.target.textContent='Device test';e.target.disabled=false;};</script>
`;
html = html.replace('</body>', button + '</body>');
await writeFile(page, html);
console.log('spike: device test button added to www/index.html');
