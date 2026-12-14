// Minimal static file server for local development. No dependencies.
// Usage: node tools/serve.mjs [port]   (default 8765)
import { createServer } from 'node:http';
import { readFile, stat, writeFile, mkdir } from 'node:fs/promises';
import { join, normalize, extname, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.argv[2] || process.env.PORT || 8765);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.md': 'text/plain; charset=utf-8',
};

// Dev-only: the browser regression sweep saves its baselines here (POST /__test/baseline/<name>).
// Names are restricted, files land only in tests/browser/baselines, and the server listens on 127.0.0.1.
async function saveBaseline(req, res, name) {
  if (!/^[a-z0-9][a-z0-9-]{0,40}$/.test(name)) { res.writeHead(400).end('bad name'); return; }
  let body = '';
  for await (const chunk of req) { body += chunk; if (body.length > 20e6) { res.writeHead(413).end(); return; } }
  JSON.parse(body); // must be valid JSON
  const dir = join(ROOT, 'tests', 'browser', 'baselines');
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, name + '.json'), body);
  res.writeHead(200, { 'Content-Type': 'text/plain' }).end('saved ' + name);
}

createServer(async (req, res) => {
  try {
    const m = req.method === 'POST' && new URL(req.url, 'http://x').pathname.match(/^\/__test\/baseline\/([^/]+)$/);
    if (m) { await saveBaseline(req, res, m[1]); return; }
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = normalize(join(ROOT, p));
    if (!file.startsWith(ROOT + sep) && file !== ROOT) { res.writeHead(403).end(); return; }
    if (!(await stat(file)).isFile()) throw new Error('not a file');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`PositionXR dev server: http://localhost:${PORT}/`));
