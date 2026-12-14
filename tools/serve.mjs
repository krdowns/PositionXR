// Minimal static file server for local development. No dependencies.
// Usage: node tools/serve.mjs [port] [folder]   (default 8765, the project root; e.g. "8766 www" serves the build)
import { createServer } from 'node:http';
import { readFile, stat, writeFile, mkdir } from 'node:fs/promises';
import { join, normalize, extname, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.argv[2] || process.env.PORT || 8765);
const WEB = process.argv[3] ? join(ROOT, process.argv[3]) : ROOT;   // folder served as the site
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.md': 'text/plain; charset=utf-8',
};

// Dev-only test output: the browser regression sweep saves baselines, full-resolution images and reports here.
//   POST /__test/save/<baseline>[/<sub>]/<file>.(json|png)   -> tests/browser/baselines/...
//   POST /__test/baseline/<name>                              -> tests/browser/baselines/<name>.json  (older sweeps)
// Paths are restricted to that folder and the server listens on 127.0.0.1 only.
const SAVE_DIR = join(ROOT, 'tests', 'browser', 'baselines');
const SAFE_PATH = /^[a-z0-9][a-z0-9-]{0,40}(\/[A-Za-z0-9_.-]{1,80}){0,2}\.(json|png)$/;
async function saveTestFile(req, res, rel) {
  if (!SAFE_PATH.test(rel) || rel.includes('..')) { res.writeHead(400).end('bad path'); return; }
  const chunks = []; let size = 0;
  for await (const chunk of req) { size += chunk.length; if (size > 40e6) { res.writeHead(413).end(); return; } chunks.push(chunk); }
  const body = Buffer.concat(chunks);
  if (rel.endsWith('.json')) JSON.parse(body.toString('utf8'));                     // must be valid JSON
  else if (body.readUInt32BE(0) !== 0x89504e47) { res.writeHead(400).end('not a PNG'); return; }
  const file = normalize(join(SAVE_DIR, rel));
  if (!file.startsWith(SAVE_DIR + sep)) { res.writeHead(403).end(); return; }
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, body);
  res.writeHead(200, { 'Content-Type': 'text/plain' }).end('saved ' + rel);
}

createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://x').pathname;
    if (req.method === 'POST') {
      let m = path.match(/^\/__test\/save\/(.+)$/);
      if (m) { await saveTestFile(req, res, decodeURIComponent(m[1])); return; }
      m = path.match(/^\/__test\/baseline\/([^/]+)$/);
      if (m) { await saveTestFile(req, res, m[1] + '.json'); return; }
      res.writeHead(404).end(); return;
    }
    let p = decodeURIComponent(path);
    if (p.endsWith('/')) p += 'index.html';
    const file = normalize(join(WEB, p));
    if (!file.startsWith(WEB + sep) && file !== WEB) { res.writeHead(403).end(); return; }
    if (!(await stat(file)).isFile()) throw new Error('not a file');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(body);
  } catch {
    if (!res.headersSent) res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`PositionXR dev server: http://localhost:${PORT}/`));
