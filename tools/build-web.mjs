// Builds the shippable web app into www/: the folder a static web host serves and Capacitor packages into the
// iOS and Android apps (docs/MOBILE-PLAN.md). No bundling or transpiling: the shipped files are copied unchanged,
// except src/core/config.js, which gets the environment's values, the version and the build id.
// Usage: node tools/build-web.mjs [--env development|production] [--out www]
// Fails (exit code 1) if the output would load code from another host or contains development-only files.
import { readFile, writeFile, mkdir, rm, cp, readdir, stat } from 'node:fs/promises';
import { join, dirname, relative, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : def; };
const ENV = arg('env', 'production'), OUT = join(ROOT, arg('out', 'www'));

// what ships: the page, its code, styles, vendored libraries and binary assets. Nothing else.
const SHIP = ['index.html', 'src', 'styles', 'vendor', 'assets'];
const EXCLUDE = [/\.md$/i, /(^|[\\/])\.DS_Store$/, /(^|[\\/])Thumbs\.db$/];   // notes stay in the repository

const envs = JSON.parse(await readFile(join(ROOT, 'config', 'environments.json'), 'utf8'));
if (!envs[ENV] || ENV.startsWith('_')) { console.error(`Unknown environment "${ENV}". Known: ${Object.keys(envs).filter(k => !k.startsWith('_')).join(', ')}`); process.exit(1); }
const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));
let commit = 'unknown', dirty = false;
try { commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT }).toString().trim(); dirty = execFileSync('git', ['status', '--porcelain'], { cwd: ROOT }).toString().trim() !== ''; } catch { /* not a git checkout */ }
const build = commit + (dirty ? '-dirty' : '');

if (!OUT.startsWith(ROOT + sep)) { console.error('Output must be inside the project.'); process.exit(1); }
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
for (const p of SHIP) await cp(join(ROOT, p), join(OUT, p), { recursive: true, filter: src => !EXCLUDE.some(rx => rx.test(src)) });

// environment configuration
const cfgFile = join(OUT, 'src', 'core', 'config.js'), E = envs[ENV];
let cfg = await readFile(cfgFile, 'utf8');
const set = (rx, value) => { if (!rx.test(cfg)) { console.error('config.js: cannot find ' + rx); process.exit(1); } cfg = cfg.replace(rx, `$1${JSON.stringify(value)}`); };
set(/(\benv:)'[^']*'/, ENV);
set(/(\bversion:)'[^']*'/, pkg.version);
set(/(\bbuild:)'[^']*'/, build);
set(/(\burl:)'[^']*'/, E.supabase.url);
set(/(\bpublishableKey:)'[^']*'/, E.supabase.publishableKey);
await writeFile(cfgFile, cfg);

// checks: nothing loads code from another host; no development-only files
const files = [];
const walk = async d => { for (const e of await readdir(d, { withFileTypes: true })) { const f = join(d, e.name); if (e.isDirectory()) await walk(f); else files.push(f); } };
await walk(OUT);
const problems = [];
const REMOTE_CODE = [
  /<script[^>]+src=["']https?:/i, /<link[^>]+href=["']https?:[^"']*["'][^>]*rel=["']?(stylesheet|modulepreload|preload)/i,
  /<link[^>]+rel=["']?(stylesheet|modulepreload|preload)["']?[^>]+href=["']https?:/i,
  /\bimport\s*(?:[^'"]*?\sfrom\s*)?["']https?:/, /\bimport\(\s*["']https?:/, /"imports"\s*:\s*\{[^}]*"https?:/,
];
let bytes = 0;
for (const f of files) {
  const rel = relative(OUT, f).split(sep).join('/');
  bytes += (await stat(f)).size;
  if (/^(tests|tools|_original|docs)\//.test(rel) || /serve\.mjs$/.test(rel)) problems.push(`development file shipped: ${rel}`);
  if (['.html', '.js', '.mjs', '.css'].includes(extname(f))) {
    const text = await readFile(f, 'utf8');
    for (const rx of REMOTE_CODE) if (rx.test(text)) problems.push(`remote code reference in ${rel}: ${rx}`);
  }
}
if (problems.length) { console.error('Build check failed:\n  ' + problems.join('\n  ')); process.exit(1); }

const info = { product: 'PositionXR', version: pkg.version, env: ENV, build, builtAt: new Date().toISOString(), files: files.length + 1, bytes };
await writeFile(join(OUT, 'build-info.json'), JSON.stringify(info, null, 2) + '\n');
console.log(`www built: ${info.files} files, ${(bytes / 1048576).toFixed(1)} MB, env ${ENV}, version ${pkg.version} (${build})`);
