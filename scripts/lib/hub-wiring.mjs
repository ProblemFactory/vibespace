// scripts/lib/hub-wiring.mjs — THE HUB'S OWN TEXT, READ BY A SUITE (B-54e3, the measured census; record-reads-world.mjs builds its world from
// it, test-reads-askers takes its censuses from it): the wiring of server.js by parse, and the source of the hub's own process by its lines.
// No product file is required here and nothing is run: a suite that asks only this is a quick one.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
export const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');

const acorn = require('acorn');
/** the wiring of one text: what each module's create is handed, its configure and its wire, what each class is made with, what is set on an object, what has a
 *  name, the functions of its own that stand at its top, the names it takes out of a module's create or of an object, each with the name it gives them, and
 *  at its top, by a plain require, out of another file of the hub: name → [the file, the name there (null: the whole of it)] */
export function wiringOf(text) {
  const out = { create: new Map(), configured: new Map(), wired: new Map(), made: new Map(), set: new Map(), named: new Map(), own: new Map(), taken: new Map(), required: new Map() };
  const put = (m, k, n) => { if (!m.has(k)) m.set(k, text.slice(n.start, n.end)); };
  const handed = (n, verb) => (n && n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.property.name === verb && n.callee.object.type === 'CallExpression' && n.callee.object.callee.name === 'require' && n.callee.object.arguments[0] ? String(n.callee.object.arguments[0].value) : null);
  const plain = (n) => (n && n.type === 'CallExpression' && n.callee.name === 'require' && n.arguments[0] && /^\.{1,2}\//.test(String(n.arguments[0].value)) ? String(n.arguments[0].value) : null);
  const creates = (n) => handed(n, 'create'), fn = (n) => !!n && /^(?:Arrow)?Function(?:Expression|Declaration)$/.test(n.type);
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { for (const x of n) walk(x); return; }
    if (typeof n.type !== 'string') return;
    if (creates(n) && n.arguments[0]) put(out.create, creates(n), n.arguments[0]);
    if (handed(n, 'configure') && n.arguments[0]) put(out.configured, handed(n, 'configure'), n.arguments[0]);
    if (handed(n, 'wire') && n.arguments[0]) put(out.wired, handed(n, 'wire'), n.arguments[0]);
    if (n.type === 'NewExpression' && n.callee.type === 'Identifier' && n.arguments[0]) put(out.made, n.callee.name, n.arguments[0]);
    if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && n.left.object.type === 'Identifier') put(out.set, `${n.left.object.name}.${n.left.property.name}`, n.right);
    if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init) put(out.named, n.id.name, n.init);
    if (n.type === 'VariableDeclarator' && n.id.type === 'ObjectPattern' && (creates(n.init) || (n.init && n.init.type === 'Identifier'))) { const of = creates(n.init) || n.init.name; out.taken.set(of, [...(out.taken.get(of) || []), ...n.id.properties.filter((p) => p.key).map((p) => [p.key.name, (p.value.type === 'AssignmentPattern' ? p.value.left : p.value).name])]); }
    if (n.type === 'FunctionDeclaration' && n.id) put(out.named, n.id.name, n);
    for (const k of Object.keys(n)) if (k !== 'type' && k !== 'start' && k !== 'end') walk(n[k]);
  };
  const requires = (d) => { const from = plain(d.init); if (from && d.id.type === 'Identifier') out.required.set(d.id.name, [from, null]); else if (from && d.id.type === 'ObjectPattern') for (const p of d.id.properties) if (p.key && p.value.type === 'Identifier') out.required.set(p.value.name, [from, p.key.name]); };
  const tree = acorn.parse(text, { ecmaVersion: 'latest', sourceType: 'script', allowHashBang: true, allowReturnOutsideFunction: true });
  walk(tree);
  for (const n of tree.body) { if (fn(n)) put(out.own, n.id.name, n); else if (n.type === 'VariableDeclaration') for (const d of n.declarations) { if (d.id.type === 'Identifier' && fn(d.init)) put(out.own, d.id.name, d.init); requires(d); } }
  return out;
}
/** THE NAMES A TEXT TAKES OUT OF `of` (a module's create, an object), as its later lines know them: [name, the made one's key] — and where it takes one by
 *  ANOTHER name and has a function of its own under the first (server.js's own turn end around the engine's), that function: [name, null, its text]. So a line
 *  the hub's wiring puts around a name of a module is in every world made of it */
export function handsOf(w, of) { return (w.taken.get(of) || []).flatMap(([k, to]) => [[to, k], ...(to !== k && w.own.has(k) ? [[k, null, w.own.get(k)]] : [])]); }
/** THE MODULES THE HUB HANDS THEIR PARTS AFTER THEIR LOAD that a measured road asks: the file that does it → the modules, each made in the world by that
 *  file's own text. Every other `configure` of the hub is a line of test-reads-askers with why */
export const CONFIGURED = Object.freeze({
  'server.js': ['./src/server/owner-facts.js', './src/server/artifact-registry.js'],
  'src/server/account-usage-routes.js': ['./pool-marks.js', './conversation-holders.js', './conversation-move.js', './stream-wall.js', './after-turn-read.js'],
});
const texts = new Map();
/** the whole wiring of a file of the hub */
export const wiringIn = (file = 'server.js') => { if (!texts.has(file)) texts.set(file, wiringOf(read(file))); return texts.get(file); };
/** a wiring of server.js (or of another file of the hub), asked by name — a text that moved is a named throw, never an empty world */
export function wiring(kind, name, file = 'server.js') { const t = wiringIn(file)[kind].get(name); if (!t) throw new Error(`the hub's wiring «${name}» (${kind}) is not in ${file} as it was: the world of the census moves with it`); return t; }

/** a text without its notes: a line that is one, and what follows ` // ` on a line */
export const bare = (text) => text.split('\n').map((l) => l.replace(/^\s*(?:\/\/|\/?\*).*$/, '').replace(/\s\/\/ .*$/, '')).join('\n');
/** THE MODULES A WORLD THAT REQUIRES `roots` HAS LOADED: those files, and what each takes by a plain require at its top, and so on. One taken inside a function is
 *  loaded when that runs, or never: it is not among them */
export function loadedFrom(roots, src = hubSource()) {
  const texts = new Map(src), all = new Set(), left = [...roots];
  while (left.length) {
    const f = left.pop(); if (all.has(f) || !texts.has(f)) continue;
    all.add(f);
    for (const l of texts.get(f).split('\n')) if (/^\S/.test(l)) for (const [, to] of l.matchAll(/\brequire\('(\.{1,2}\/[^']+)'\)/g)) { const at = path.posix.join(path.posix.dirname(f), to); left.push(at, at + '.js', at + '/index.js'); }
  }
  return all;
}
/** every file of the hub's own process with its text, notes gone: src and server.js, without the page's modules (they import) and the device agent's folder */
export function hubSource() {
  const all = fs.readdirSync(path.join(REPO, 'src'), { recursive: true }).map((f) => 'src/' + String(f).split(path.sep).join('/')).filter((f) => f.endsWith('.js') && !f.startsWith('src/agentd/')).sort();
  return [...all, 'server.js'].map((f) => [f, read(f)]).filter(([, t]) => !/^(?:import|export)[\s{]/m.test(t)).map(([f, t]) => [f, bare(t)]);
}
