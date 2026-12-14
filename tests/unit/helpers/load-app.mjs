// Loads the app's classic scripts into an isolated Node vm context, the same way the browser
// shares one global scope between them. Only scripts free of load-time DOM/WebGL work are loaded.
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

// pure-logic scripts, in index.html order
export const LOGIC_SCRIPTS = [
  'src/core/config.js', 'src/platform/platform.js', 'src/services/storage.js', 'src/core/base.js', 'src/data/projections.js',
  'src/core/state.js', 'src/physics/technique.js', 'src/exam/practical.js',
];

export function loadApp(files = LOGIC_SCRIPTS) {
  const mem = new Map();
  const element = () => ({ value: '', textContent: '', innerHTML: '', style: {}, options: [], checked: false,
    classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, addEventListener() {} });
  const sandbox = {
    console, Math, JSON, Date,
    document: { getElementById: element, querySelector: () => null, querySelectorAll: () => [], body: element() },
    localStorage: {
      getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)),
      removeItem: k => mem.delete(k),
    },
  };
  sandbox.window = sandbox;
  const ctx = vm.createContext(sandbox);
  for (const f of files) vm.runInContext(readFileSync(join(ROOT, f), 'utf8'), ctx, { filename: f });
  // run code in the app's global scope; values come back as plain JSON so assertions are realm-safe
  const run = code => vm.runInContext(code, ctx);
  const ev = expr => { const s = run(`JSON.stringify(${expr})`); return s === undefined ? undefined : JSON.parse(s); };
  return { run, ev, storage: mem };
}
