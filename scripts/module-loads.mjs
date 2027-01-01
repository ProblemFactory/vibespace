// scripts/module-loads.mjs — THE HUB'S FILES LOAD EACH OTHER DOWNWARDS ONLY, AND NEVER IN A CIRCLE; today's exceptions only get fewer.
//
//   node scripts/module-loads.mjs            this tree, in about two seconds: what is wrong and what to do (test-architecture §117 asks the same)
//   node scripts/module-loads.mjs --lower    takes the lines out of scripts/modules/*.txt whose load or file is gone. It never adds one
//   node scripts/module-loads.mjs --counts   what each module holds of the five kinds of scripts/module-counts.mjs, listed or not
//   node scripts/module-loads.mjs --left     what is left: the largest circle, the listed loads of each module, the lines a cut has set free
//   … --root=<dir>                           another checkout, read with its own table (or with this one's: --table=<dir>)
//
// Why: from 2026-12-25 to 2027-01-01 the largest circle of the hub grew from 40 files to 71, each step a small load inside a function that
// nobody saw. A change of one file of a circle can reach all of it. So a LOAD here is every relative require, require.resolve, import and import(),
// wherever it stands: a load inside a function counts like one at the top (at the top the hub has no circle at all). A function that is HANDED IN is no
// load: the circle says whether a change drags others along, not whether two files have to do with each other.
//
// THE RULES, each judged by NAME and never by a number, so that two branches that both got better stay right when they are joined:
//   upwards   a load from a module into one that stands above it (MODULES in scripts/modules.mjs, top first) and is not on the list
//   circle    a load between two files of ONE module that closes a circle inside that module and is not on the list
//             These two are every circle there can be: one that leaves its module has to come back up somewhere, and that load is the fault. A load
//             that runs downwards is never one, even where an OLD listed load makes a circle of it: who wrote it could not cure that
//   more      a file that holds more of a kind of scripts/module-counts.mjs than its module's table says: starting a program, asking whether it is this machine,
//             asking which kind of line it is; and, in a module that has its door, asking whether a part is there, and an error nobody hears of.
//             FEWER is no fault (two branches that both took some away must stay right when they are joined); --lower --free writes the fewer down
//   gone      a line of the list whose load is no longer in the code, or a line of the table whose file is gone: whoever took it out takes the line out
//   added     a line of the list that was not there on the day it was founded (scripts/modules/founded.txt): the list takes no new line
//   homeless  a product file of the hub that no module claims
//   starts    a file of the hub that loads child_process or node-pty and is not on the list: who starts a program is the device's side (the person's word
//             of 2027-01-01, hub and device apart). By file; each single place that starts one is a row of test-architecture §94
//   pages     a file of the hub's side that loads a file of the page (src/lib, the page's entries) and is not on the list
//   blind     a load that the text does not say (a path put together at run time, «require» under another name) and is not on the list
// A line whose load still stands but is neither any more («set free» by somebody's cut, or by a file that changed its module) is no fault: a NEW load
// that closed a circle over it would be off the list itself. --left names them, --lower --free takes them out.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { gitEnvFrom } from './git-env.mjs';
import { MODULES, isPage, sideOf, readTable } from './modules.mjs';
import { countsOf, EVERYWHERE, BEHIND_A_DOOR } from './module-counts.mjs';

const acorn = createRequire(import.meta.url)('acorn');
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pos = new Map(MODULES.map((m, i) => [m, i]));
const key = (a, b) => `${a} > ${b}`;
const mark = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 8);
const short = (f) => f.replace(/^src\//, '');

/** The hub's product files: server.js, src/ without the page, the node programs of data/bin (what git knows, and what is new and not ignored). */
export function hubFiles(root) {
  const said = execFileSync('git', ['-C', root, 'ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', 'server.js', 'src', 'data/bin'], { encoding: 'utf8', env: gitEnvFrom(process.env), maxBuffer: 1 << 28 });
  return [...new Set(said.split('\0'))].filter((f) => {
    if (!f || isPage(f) || !fs.existsSync(path.join(root, f))) return false;
    if (/\.(js|mjs|cjs)$/.test(f)) return true;
    return !/\.[a-z]+$/.test(f) && /^#!.*node/.test(fs.readFileSync(path.join(root, f), 'utf8').slice(0, 80));
  });
}

/** The loads a text spells: [{ spec, at }] and, of those nobody can read, [{ odd, at }]. By acorn's own words, so that one in a comment or inside a
 *  string is none. A file where every load is a plain quoted word is read by its words alone; one with any other use of require, import() or
 *  createRequire is parsed, and what stands there is worked out as far as the text says it: a quoted word, a template with nothing in it, a constant
 *  of the same file, path.join(__dirname, …), either side of a «? :». What is left (`odd`) is a load of we do not know what. */
const STARTS = /^(?:node:)?(child_process|node-pty)$/, NEAR = /^\.\.?(?:\/|$)/;   // «..» and «.» too: a folder's index.js
const OPTS = { ecmaVersion: 'latest', allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true };
const MAY = /['"`]\.\.?\/|(?:\(|\bfrom|\bimport)\s*['"`]\.\.?['"`]|['"](?:node:)?child_process['"]|['"]node-pty['"]|\bcreateRequire\b|\brequire\b(?!\s*\(\s*['"]|\.(?:main|cache|extensions)\b)|\bimport\s*\(\s*[^'"\s]|\brequire\s*\(\s*(['"])[^'"\n]*\1\s*[^)\s]/;
export function loadsOf(text, file = 'x.js') {
  const out = []; if (!MAY.test(text)) return out;
  // the last four words, oldest first: z a b c. A quoted word is null among the names and stands in `cs`
  let z = null, a = null, b = null, c = null, bs = false, cs = false, plain = true;
  for (const t of acorn.tokenizer(text, { ...OPTS, sourceType: 'module' })) {
    bs = cs; cs = t.type.label === 'string'; z = a; a = b; b = c; c = cs ? null : t.value ?? t.type.label;
    if (b === 'require' && !bs) { if (a === '.' || (c !== '(' && c !== '.' && a !== 'typeof')) { plain = false; break; } }   // under another name, or handed on
    else if (b === 'createRequire' && !bs) { plain = false; break; }
    else if (b === '(' && !bs && (a === 'require' || a === 'import' || (a === 'resolve' && z === '.'))) { if (cs) out.push({ spec: t.value, at: t.start }); else if (a !== 'resolve') { plain = false; break; } }
    else if (cs && (b === 'from' || b === 'import') && !bs) out.push({ spec: t.value, at: t.start });
    if (a === '(' && bs && c !== ')' && (z === 'require' || z === 'import')) { plain = false; break; }   // require('./a' + x): a word that goes on
  }
  return plain ? out.filter((l) => NEAR.test(l.spec) || STARTS.test(l.spec)) : parsedLoads(text, file);
}

function parsedLoads(text, file) {
  let ast = null; for (const sourceType of ['module', 'script']) { try { ast = acorn.parse(text, { ...OPTS, sourceType }); break; } catch (e) { if (sourceType === 'script') throw e; } }
  const kids = (n) => { const out = []; for (const k in n) { const v = n[k]; if (k === 'type' || !v || typeof v !== 'object') continue; if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') out.push(x); } else if (typeof v.type === 'string') out.push(v); } return out; };
  const consts = new Map(), all = []; { const todo = [[ast, null]]; while (todo.length) { const [n, up] = todo.pop(); all.push([n, up]); if (n.type === 'VariableDeclaration' && n.kind === 'const') for (const d of n.declarations) if (d.id.type === 'Identifier') consts.set(d.id.name, consts.has(d.id.name) ? null : d.init); for (const x of kids(n)) todo.push([x, n]); } }
  const isName = (n, name) => !!n && n.type === 'Identifier' && n.name === name, here = path.posix.dirname(file);
  const isPath = (n) => isName(n, 'path') || (n.type === 'CallExpression' && isName(n.callee, 'require') && /^(?:node:)?path$/.test(String(n.arguments[0] && n.arguments[0].value)));
  /** what a node says: a list of quoted words (`s`) and places in the repository (`p`), or null: it does not say */
  const says = (n, deep = 0) => {
    if (!n || deep > 6) return null;
    if (n.type === 'Literal') return typeof n.value === 'string' ? [{ s: n.value }] : null;
    if (n.type === 'TemplateLiteral' && !n.expressions.length) return [{ s: n.quasis[0].value.cooked }];
    if (isName(n, '__dirname')) return [{ p: here }];
    if (n.type === 'Identifier') return consts.get(n.name) ? says(consts.get(n.name), deep + 1) : null;
    if (n.type === 'ConditionalExpression') { const a = says(n.consequent, deep + 1), b = says(n.alternate, deep + 1); return a && b ? [...a, ...b] : null; }
    if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && isPath(n.callee.object) && /^(?:join|resolve)$/.test(n.callee.property.name)) {
      const parts = n.arguments.map((x) => says(x, deep + 1)); if (parts.slice(1).every((x) => x && x.length === 1 && x[0].s !== undefined) && parts[0] && parts[0].length === 1 && parts[0][0].p !== undefined) return [{ p: path.posix.join(parts[0][0].p, ...parts.slice(1).map((x) => x[0].s)) }];
      const end = n.arguments[n.arguments.length - 1]; return end && end.type === 'Literal' && /\.json$/.test(String(end.value)) ? [{ s: String(end.value) }] : null;   // a file of data, wherever it lies, is no load of code
    }
    return null;
  };
  const out = [], rel = (p) => { const r = path.posix.relative(here, p); return r.startsWith('.') ? r : `./${r}`; }, flat = (n) => text.slice(n.start, n.end).replace(/\s+/g, '').slice(0, 70);
  const put = (n, arg) => { const v = says(arg); if (!v) return void out.push({ odd: flat(arg || n), at: n.start }); for (const x of v) { const spec = x.p !== undefined ? rel(x.p) : x.s; if (NEAR.test(spec) || STARTS.test(spec)) out.push({ spec, at: n.start }); } };
  const ours = (n) => n.type === 'VariableDeclarator' && isName(n.id, 'require') && n.init && n.init.type === 'CallExpression';   // const require = createRequire(import.meta.url): a module's own require
  for (const [n, up] of all) {
    if ((n.type === 'ImportDeclaration' || n.type === 'ExportNamedDeclaration' || n.type === 'ExportAllDeclaration') && n.source) put(n.source, n.source);
    else if (n.type === 'ImportExpression') put(n, n.source);
    else if (n.type === 'CallExpression') {
      const c = n.callee;
      if (isName(c, 'require') || (c.type === 'MemberExpression' && !c.computed && c.property.name === 'require')) put(n, n.arguments[0]);
      else if (c.type === 'MemberExpression' && !c.computed && c.property.name === 'resolve' && isName(c.object, 'require')) put(n, n.arguments[0]);
      else if (isName(c, 'createRequire') || (c.type === 'MemberExpression' && !c.computed && c.property.name === 'createRequire')) {
        if (up && ours(up)) continue;
        const next = up && up.type === 'CallExpression' && up.callee === n ? says(up.arguments[0]) : null; if (!next || next.some((x) => x.p !== undefined || NEAR.test(x.s))) out.push({ odd: flat(up && up.type === 'CallExpression' ? up : n), at: n.start });   // of a package, by its bare name: none of ours
      }
    } else if ((n.type === 'Property' && isName(n.key, 'createRequire') && !isName(n.value, 'createRequire')) || (n.type === 'ImportSpecifier' && isName(n.imported, 'createRequire') && !isName(n.local, 'createRequire'))) out.push({ odd: 'createRequire', at: n.start });
    else if (isName(n, 'require') && up && !(up.type === 'CallExpression' && up.callee === n) && !(up.type === 'MemberExpression' && up.object === n && !up.computed && /^(?:resolve|main|cache|extensions)$/.test(up.property.name))
      && !(up.type === 'UnaryExpression' && up.operator === 'typeof') && !(up.type === 'VariableDeclarator' && up.id === n) && !(up.type === 'MemberExpression' && up.property === n && !up.computed) && !(up.type === 'Property' && up.key === n && !up.shorthand && !up.computed) && !(/Function/.test(up.type) && up.params.includes(n))) out.push({ odd: 'require', at: n.start });
  }
  return out.sort((a, b) => a.at - b.at);
}

/** Every load of the hub, once: Map «a > b» → { from, to, spec, at }. `plant`: { file: text } over the tree's own (null: that file is gone); `over`: an earlier reading of the
 *  same tree, so that only what was planted is read again. */
export function readLoads(root, { plant = {}, over = null } = {}) {
  const files = [...new Set([...(over ? over.files : hubFiles(root)), ...Object.keys(plant)])].filter((f) => plant[f] !== null).sort(), known = new Set(files), said = new Map(), loads = new Map(), starts = new Map(), pages = new Map(), blind = new Map(), unread = [];
  const text = (f) => plant[f] ?? fs.readFileSync(path.join(root, f), 'utf8');
  for (const f of files) {
    if (over && plant[f] === undefined) said.set(f, over.said.get(f)); else { try { said.set(f, loadsOf(text(f), f)); } catch (e) { unread.push(`${f}: ${e.message}`); said.set(f, []); } }
    for (const { spec, odd, at } of said.get(f)) {
      if (odd !== undefined) { if (!blind.has(key(f, `?${odd}`))) blind.set(key(f, `?${odd}`), { from: f, to: `?${odd}`, odd, at }); continue; }
      const st = STARTS.exec(spec); if (st) { if (sideOf(f) === 'hub' && !starts.has(key(f, st[1]))) starts.set(key(f, st[1]), { from: f, to: st[1], spec, at }); continue; }
      const b = path.posix.normalize(path.posix.join(path.posix.dirname(f), spec)), to = [b, `${b}.js`, `${b}.mjs`, `${b}.cjs`, `${b}/index.js`].find((c) => known.has(c));
      if (to && to !== f && !loads.has(key(f, to))) loads.set(key(f, to), { from: f, to, spec, at });
      const page = to ? null : [b, `${b}.js`].find((c) => isPage(c) && /\.js$/.test(c) && (plant[c] !== undefined || fs.existsSync(path.join(root, c)))); if (page && !pages.has(key(f, page))) pages.set(key(f, page), { from: f, to: page, spec, at });
    }
  }
  return { root, text, files, said, loads, starts, pages, blind, unread, held: new Map(), planted: new Set(Object.keys(plant)), over, lineOf: (p) => text(p.from).slice(0, p.at).split('\n').length };
}

/** The circles: Map file → the number of its circle (files that reach each other). */
export function circles(pairs) {
  const adj = new Map(); for (const { from, to } of pairs) { if (!adj.has(from)) adj.set(from, []); if (!adj.has(to)) adj.set(to, []); adj.get(from).push(to); }
  let n = 0, id = 0; const I = new Map(), L = new Map(), held = [], on = new Set(), out = new Map();
  const enter = (v, stack) => { I.set(v, n); L.set(v, n++); held.push(v); on.add(v); stack.push([v, 0]); };
  for (const r of adj.keys()) {
    if (I.has(r)) continue;
    const stack = []; enter(r, stack);
    while (stack.length) {
      const top = stack[stack.length - 1], v = top[0], a = adj.get(v);
      if (top[1] < a.length) { const w = a[top[1]++]; if (!I.has(w)) enter(w, stack); else if (on.has(w)) L.set(v, Math.min(L.get(v), I.get(w))); continue; }
      stack.pop(); if (stack.length) { const p = stack[stack.length - 1][0]; L.set(p, Math.min(L.get(p), L.get(v))); }
      if (L.get(v) === I.get(v)) { const c = []; let w; do { w = held.pop(); on.delete(w); c.push(w); } while (w !== v); if (c.length > 1) { id++; for (const x of c) out.set(x, id); } }
    }
  }
  return out;
}
/** What stood on the lists on the day they were founded: the loads as short hashes, the counts as they were. */
function foundedOf(dir) {
  const t = fs.readFileSync(path.join(dir, 'founded.txt'), 'utf8'), counts = new Map(); for (const m of t.matchAll(/^(\S+) =((?: [a-z]+ \d+)+)$/gm)) counts.set(m[1], Object.fromEntries([...m[2].matchAll(/([a-z]+) (\d+)/g)].map((x) => [x[1], +x[2]])));
  return { loads: new Set(t.split(/\s+/).filter((w) => /^[0-9a-f]{8}$/.test(w))), counts };
}
const inCircle = (ring, p) => ring.has(p.from) && ring.get(p.from) === ring.get(p.to);

/** The shortest way back from `to` to `from`: the circle a load closes, as its files in turn. */
function wayBack(pairs, from, to) {
  const adj = new Map(); for (const p of pairs) { if (!adj.has(p.from)) adj.set(p.from, []); adj.get(p.from).push(p.to); }
  const came = new Map([[to, null]]), q = [to];
  for (let i = 0; i < q.length; i++) { if (q[i] === from) { const way = []; for (let x = from; x !== null; x = came.get(x)) way.unshift(x); return way; } for (const w of adj.get(q[i]) || []) if (!came.has(w)) { came.set(w, q[i]); q.push(w); } }
  return [to, from];
}

/** When a load came into its file, in seconds (Infinity: not committed yet; 0: git cannot say). Asked only where there is a fault to name. */
async function bornAt(root, p) {
  const git = async (...a) => (await promisify(execFile)('git', ['-C', root, ...a], { encoding: 'utf8', env: gitEnvFrom(process.env), maxBuffer: 1 << 28, timeout: 5000 })).stdout;
  try { const was = await git('show', `HEAD:${p.from}`).catch(() => ''); if (!loadsOf(was).some((l) => l.spec === p.spec)) return Infinity; return +(await git('log', '-1', '--format=%ct', `-S${p.spec}`, '--', p.from)) || 0; } catch { return 0; }
}

/** The same file as it was before, the newest first: as HEAD has it, then before each of its own last MOST commits. A text, or null: it was not there */
async function* olderOf(root, file) {
  const git = async (...a) => (await promisify(execFile)('git', ['-C', root, ...a], { encoding: 'utf8', env: gitEnvFrom(process.env), maxBuffer: 1 << 28, timeout: 5000 })).stdout, at = (rev) => git('show', `${rev}:${file}`).catch(() => null);
  yield await at('HEAD'); for (const h of (await git('log', `-${MOST}`, '--format=%H', '--', file).catch(() => '')).split('\n').filter(Boolean)) yield await at(`${h}^`);
}

/** WHICH OF THEM IS NEW: each line that asks, held by its words against the same file before, when it held no more than it may. → [{ line, words }], or null: nothing tells (a new file, a renamed one, or too much of it was written anew) */
async function newOnes(root, c, text, older) {
  const asks = (t) => countsOf(t, { guards: BEHIND_A_DOOR.includes(c.kind) })[c.kind].map((at) => ({ at, words: t.slice(t.lastIndexOf('\n', at - 1) + 1, (t.indexOf('\n', at) + 1 || t.length + 1) - 1).trim() })), now = asks(text);
  for await (const was of older(root, c.file)) {
    if (was === null) return null; let old; try { old = asks(was); } catch { continue; } if (old.length > c.may) continue;   // that one held too many already: further back
    const had = new Map(); for (const o of old) had.set(o.words, (had.get(o.words) || 0) + 1);
    const at = new Map(); for (const q of now) { const k = had.get(q.words) || 0; if (k) had.set(q.words, k - 1); else at.set(text.slice(0, q.at).split('\n').length, text.slice(Math.max(q.at - 50, text.lastIndexOf('\n', q.at - 1) + 1), q.at + 70).split('\n')[0].trim()); }
    return at.size && at.size <= MOST ? [...at].map(([line, words]) => ({ line, words })) : null;
  }
  return null;
}

/** Of the loads that are off the list and stand in a circle, the few that MADE it: the others were there before and are in it only through these.
 *  MOST: how many circles are told one by one, and how many equal candidates git is asked about, all at once. */
const MOST = 8;
async function makers(root, all, off, age) {
  const made = []; let pairs = all, left = off;
  while (left.length && made.length < MOST) {
    const ring = circles(pairs), near = pairs.filter((p) => inCircle(ring, p));
    const score = left.map((p) => { const r = circles(near.filter((x) => x !== p)); return [p, left.filter((x) => x !== p && inCircle(r, x)).length]; });
    const least = Math.min(...score.map((s) => s[1])), like = score.filter((s) => s[1] === least).map((s) => s[0]);
    let one = like[0], sure = like.length === 1;
    if (!sure && like.length <= MOST) { const born = (await Promise.all(like.map(async (p) => [p, await age(root, p)]))).sort((a, b) => b[1] - a[1]); one = born[0][0]; sure = born[0][1] > born[1][1]; }
    made.push({ ...one, circle: [one.from, ...wayBack(near, one.from, one.to)], or: sure ? [] : like.filter((p) => p !== one) });
    pairs = pairs.filter((p) => p !== one); const r = circles(pairs); left = left.filter((p) => p !== one && inCircle(r, p));
  }
  return made;
}

/** What is wrong by the two rules, list or no list: { up, inside } and the circles of the whole hub. */
function wrong(all, mod) {
  const up = (p) => mod.get(p.from) && mod.get(p.to) && pos.get(mod.get(p.to)) < pos.get(mod.get(p.from));
  const own = all.filter((p) => mod.get(p.from) && mod.get(p.from) === mod.get(p.to)), inner = circles(own);
  return { up, own, inside: (p) => mod.get(p.from) === mod.get(p.to) && inCircle(inner, p), ring: circles(all) };
}

/** Which load each line of the list holds for: `stands` (line → load, the same but where a file was renamed or a part taken out of it: «new < old») and
 *  `listed` (the loads so held). ONE FOR ONE: a line holds for the load it names while that is there, else for one load that moved with its file. */
function standing(read, table) {
  const has = (k) => read.loads.has(k) || read.starts.has(k) || read.pages.has(k) || read.blind.has(k), to = new Map(); for (const [now, was] of table.moved) to.set(was, [...(to.get(was) || []), now]);
  const names = (f, seen = new Set([f])) => { for (const n of to.get(f) || []) if (!seen.has(n)) { seen.add(n); names(n, seen); } return [...seen]; };
  const stands = new Map(), listed = new Set(); for (const k of table.loads.keys()) if (has(k)) { stands.set(k, k); listed.add(k); }
  if (to.size) for (const k of table.loads.keys()) if (!stands.has(k)) { const [a, b] = k.split(' > '), one = names(a).flatMap((x) => names(b).map((y) => key(x, y))).find((x) => has(x) && !listed.has(x)); if (one) { stands.set(k, one); listed.add(one); } }
  return { stands, listed };
}

/** What the files of a reading hold of the five kinds: Map file → { kind: [offset …] }, the guards only in modules that have a door (or `guards`: in all). */
export function heldIn(read, table, { guards = false } = {}) {
  const out = new Map();
  for (const f of read.files) {
    const deep = guards || table.doors.has(table.moduleOf(f)), before = !guards && read.over && !read.planted.has(f) && read.over.held.get(f);
    let c = before && (before.deep || !deep) ? before : null;
    if (!c) { try { c = { ...countsOf(read.text(f), { guards: deep }), deep }; } catch { c = { starts: [], local: [], line: [], there: [], hushed: [], asked: [], deep }; } }   // what cannot be parsed is a red of its own (unread)
    if (sideOf(f) !== 'hub' && c.starts.length) c = { ...c, starts: [] };   // the device and the programs of data/bin: starting one is their work
    read.held.set(f, c); if (read.over && !read.planted.has(f)) read.over.held.set(f, c);   // counted once for every reading over the same tree
    if (Object.values(c).some((x) => x.length)) out.set(f, c);
  }
  return out;
}
const COUNTS = [...EVERYWHERE, ...BEHIND_A_DOOR], worded = (f, n) => `${f} = ${COUNTS.filter((k) => n[k]).map((k) => `${k} ${n[k]}`).join(' ')}`;

/** The judgement over one reading. `age`: when a load came in (a suite hands its own). */
export async function judge(root, read, table, { founded = foundedOf(table.dir), age = bornAt, older = olderOf } = {}) {
  const all = [...read.loads.values()], mod = new Map(read.files.map((f) => [f, table.moduleOf(f)])), { up, own, inside, ring } = wrong(all, mod);
  const { stands, listed: holds } = standing(read, table), off = all.filter((p) => !holds.has(key(p.from, p.to)));
  const once = (f) => table.moved.get(f) && !read.files.includes(table.moved.get(f)) ? table.moved.get(f) : f;
  const held = heldIn(read, table), more = [], fewer = [], judged = (f) => (table.doors.has(mod.get(f)) ? COUNTS : EVERYWHERE), sum = Object.fromEntries(COUNTS.map((k) => [k, 0]));
  const here = (f) => Object.fromEntries(COUNTS.map((k) => [k, ((held.get(f) || {})[k] || []).length])), left = new Map();   // left: what a file's row still has to give to the files that came out of it
  const spare = (f) => { if (!left.has(f)) { const r = table.counts.get(f), n = here(f); left.set(f, Object.fromEntries(COUNTS.map((k) => [k, Math.max(0, ((r && r.n[k]) || 0) - n[k])]))); } return left.get(f); };
  for (const f of read.files) {
    const row = table.counts.get(f) || null, c = held.get(f) || {}, now = here(f);
    for (const k of judged(f)) { let may = (row && row.n[k]) || 0; for (let was = table.moved.get(f), n = 0; was && now[k] > may && n < 9; was = table.moved.get(was), n++) { const s = spare(was), got = Math.min(s[k], now[k] - may); s[k] -= got; may += got; } sum[k] += now[k]; if (now[k] > may) more.push({ file: f, kind: k, now: now[k], may, lines: c[k].map((at) => read.lineOf({ from: f, at })).sort((a, b) => a - b) }); }
    if (row && judged(f).some((k) => now[k] < (row.n[k] || 0))) fewer.push([row.line, judged(f).some((k) => now[k]) ? worded(f, Object.fromEntries(judged(f).map((k) => [k, Math.min(now[k], row.n[k] || 0)]))) : null]);
  }
  for (const c of more.slice(0, MOST)) c.fresh = await newOnes(root, c, read.text(c.file), older).catch(() => null);
  const sizes = {}; for (const v of ring.values()) sizes[v] = (sizes[v] || 0) + 1;
  const listed = [...table.loads.keys()];
  return {
    circle: (await makers(root, own, off.filter(inside), age)).map((p) => ({ ...p, line: read.lineOf(p) })), upwards: off.filter(up).map((p) => ({ ...p, line: read.lineOf(p), circle: inCircle(ring, p) ? [p.from, ...wayBack(all, p.from, p.to)] : null })),
    ...Object.fromEntries(['starts', 'pages', 'blind'].map((kind) => [kind, [...read[kind]].filter(([k]) => !holds.has(k)).map(([, p]) => ({ ...p, line: read.lineOf(p) }))])),
    gone: listed.filter((k) => !stands.has(k)), goneFiles: [...table.files.keys()].filter((f) => !fs.existsSync(path.join(root, f)) && !read.files.includes(f) && ![...table.moved.values()].includes(f)),
    more, fewer, sum, asked: read.files.flatMap((f) => { const by = new Map(); for (const [at, why] of (held.get(f) || {}).asked || []) { const line = read.lineOf({ from: f, at }), x = by.get(line); if (x) x.n++; else by.set(line, { n: 1, why }); } return [...by].map(([line, x]) => ({ n: x.n, said: `${f}:${line}${x.n > 1 ? ` (${x.n} questions in this line)` : ''}: ${x.why}` })); }), gaveUp: (c) => (table.moved.has(c.file) ? null : [...table.counts.keys()].filter((f) => f !== c.file && (table.moduleOf(f) === table.moduleOf(c.file) || !mod.get(c.file)) && spare(f)[c.kind] >= c.now - c.may).sort((a, b) => read.files.includes(a) - read.files.includes(b))[0] || null), goneCounts: [...table.counts].filter(([f]) => !read.files.includes(f) && ![...table.moved.values()].includes(f)).map(([, r]) => r.line),
    added: [...listed.filter((k) => { const [a, b] = k.split(' > '); return !founded.loads.has(mark(key(once(a), once(b)))); }),
      ...[...table.counts].filter(([f, r]) => EVERYWHERE.some((k) => (r.n[k] || 0) > ((founded.counts.get(once(f)) || {})[k] || 0))).map(([, r]) => r.line)], started: read.starts.size, paged: read.pages.size, blinded: read.blind.size,
    stale: table.lowered === versionOf(root) ? null : { now: versionOf(root), then: table.lowered || 'no version' },
    homeless: read.files.filter((f) => !mod.get(f)), twice: table.twice, odd: table.odd, unread: read.unread,
    free: listed.filter((k) => { const p = read.loads.get(stands.get(k)); return p && !inside(p) && !up(p); }),
    largest: Math.max(0, ...Object.values(sizes)), inCircles: ring.size, files: read.files.length, files_: new Set(read.files), homeOf: table.moduleOf, loads: all.length, mod, all,
  };
}

/** Where a file could stand so that this load runs downwards: the lowest module that loads it, if nothing it loads itself stands above that
 *  and it would close no circle with the files of that module. */
function lowerHome(j, p) {
  const users = j.all.filter((x) => x.to === p.to).map((x) => j.mod.get(x.from)).filter(Boolean), low = users.sort((a, b) => pos.get(b) - pos.get(a))[0];
  if (!low || !j.all.filter((x) => x.from === p.to).every((x) => j.mod.get(x.to) && pos.get(j.mod.get(x.to)) >= pos.get(low))) return null;
  const there = (f) => f === p.to || j.mod.get(f) === low; return circles(j.all.filter((x) => there(x.from) && there(x.to))).has(p.to) ? null : low;   // …and it would close no circle there
}

/** A load off the list beside a line whose load is gone, with one end the same: the other end was renamed, or taken out of the other file. One line cures
 *  it. `of`: the load → [the file now, the file it came from] · `file`: the same by file · `lines`: lines of the lists that are not gone, but moved. */
function mayHaveMoved(j) {
  const of = new Map(), file = new Map(), lines = new Set(), nobodys = new Set(j.homeless), gone = j.gone.map((k) => k.split(' > ')).filter(([, b]) => b);   // a file of no module yet has no «upwards»: all it loads is looked at
  for (const p of [...j.upwards, ...j.circle, ...j.starts, ...j.pages, ...j.blind, ...j.all.filter((x) => nobodys.has(x.from) || nobodys.has(x.to))]) {
    const ends = [...gone.filter(([a, b]) => b === p.to && a !== p.from).map(([a]) => [p.from, a]), ...gone.filter(([a, b]) => a === p.from && b !== p.to && /\.[a-z]+$|^data\/bin\//.test(b)).map(([, b]) => [p.to, b])];
    const one = ends.find(([now, was]) => file.get(now) === was) || ends.find(([now, was]) => !file.has(now) && !j.files_.has(was)) || ends.find(([now]) => !file.has(now)); if (!one) continue;
    const [now, was] = one; of.set(key(p.from, p.to), one); file.set(now, was); lines.add(now === p.from ? key(was, p.to) : key(p.from, was));
    if (!j.files_.has(was)) { lines.add(was); for (const [a, b] of gone) if (a === was || b === was) lines.add(key(a, b)); }
  }
  return { of, file, lines };
}

/** What a person reads, a text a fault: which file now loads which, what comes of it, what to do. */
export const STUCK = 'None of this fits? Ask whoever holds the modules (docs/kb-file-structure.md, «scripts/modules.mjs»). The list of old loads takes no new line.';
export function told(j) {
  const h = mayHaveMoved(j), m0 = (f) => j.homeOf(f) || j.homeOf(h.file.get(f) || ''), MOVED = (p) => { const [now, was] = h.of.get(key(p.from, p.to)) || []; return !was ? '' : `\n      ${j.files_.has(was) ? `Or was ${now === p.from ? 'this part' : short(now)} taken out of ${was}, and the same load is gone there?` : `It looks as if ${was} was renamed.`} Then nothing new was loaded: write ${!j.files_.has(was) && m0(now) !== j.homeOf(was) ? `the two lines «${now}» and «${now} < ${was}» (by its new name it would be of «${m0(now)}»)` : `the line «${now} < ${was}»`} into scripts/modules/${j.homeOf(was) || '<its module>'}.txt, and that is all.`; };
  const out = [], m = (f) => j.mod.get(f), HAND = (to, from) => `let ${to} be handed to ${from} as a parameter by the file that starts both (as server.js does)`;
  for (const p of j.upwards) { const low = lowerHome(j, p);
    out.push(`${p.from}:${p.line} now loads ${p.to}. «${m(p.from)}» may not know «${m(p.to)}»: that module stands above it (MODULES in scripts/modules.mjs).\n`
      + (p.circle ? `      It closes a circle too: ${p.circle.map(short).join(' → ')}\n` : '')
      + (low ? `      What to do: ${short(p.to)} itself needs nothing above «${low}». If it is a small question that many ask and holds no state, move its line «${p.to}» into scripts/modules/${low}.txt and the load is right as it stands. If it is «${m(p.to)}»'s own business, ${HAND('the answer', short(p.from))}.`
        : `      What to do: ${HAND('the function', short(p.from))}; or let «${m(p.from)}» say what happened and «${m(p.to)}» listen.`) + MOVED(p)); }
  for (const p of j.circle) out.push(`${p.from}:${p.line} now loads ${p.to}, and that closes a circle inside «${m(p.from)}»: ${p.circle.map(short).join(' → ')}\n`
    + (p.or.length ? `      (one of these is the new one, git cannot say which: ${[p, ...p.or].slice(0, 5).map((x) => `${short(x.from)} → ${short(x.to)}`).join(', ')})\n` : '')
    + `      Whoever changes one of these files has changed them all; a load inside a function counts too.\n      What to do: ${HAND('the function', short(p.from))}; or put the one thing both need into a file of its own that loads neither.${MOVED(p)}`);
  const WHY = {
    starts: ['starts a program', 'who starts one shall be the device\'s side, on this machine as on any other', 'ask a file that does it already (src/server/child-starter.js for a short command; the device agent\'s calls, src/agentd/client.js, for one on a machine)'],
    local: ['asks whether it is this machine', 'the hub has no «if it is this machine»: its own computer is one machine among the others', 'ask the device\'s side the same thing for every machine, this one too, and do not ask which it is; where the answers differ, let that side say what it can do'],
    line: ['asks which kind of line it is', 'only what opens a line knows its kind', 'ask the line what it can do (src/agentd/client.js), not what it is'],
    there: ['asks whether a part is there', 'a module behind its door is handed its parts at the start, all of them', 'let the start refuse without the part, and take the question out; a part that truly may be missing says why in a comment and is asked for in one place'],
    hushed: ['lets an error go without a word', 'somebody may have to hear it', 'say it in one line of the journal, or say in a comment inside the braces why nobody has to'],
  };
  for (const c of j.more) { const was = j.gaveUp(c); out.push(`${c.file} ${WHY[c.kind][0]} in ${c.now} places, ${c.may ? `${c.may} were there before` : 'none was there before'}. ${c.fresh ? `New, or in a line that was changed: ${c.fresh.map((x) => `line ${x.line} «${x.words}»`).join(', ')}` : `${c.now - c.may === 1 ? 'One of them is' : `${c.now - c.may} of them are`} new; they stand in line ${c.lines.slice(0, 12).join(', ')}${c.lines.length > 12 ? ' …' : ''}`}. Why it counts: ${WHY[c.kind][1]}.\n      What to do: ${WHY[c.kind][2]}.${c.kind === 'local' ? `\n      It truly has to be asked here? Say why on that line, or in the comment right over it: «// local because …», one sentence. Nothing is written into a table; each release tells how many there are.` : ''}${was ? `\n      Or did they come out of ${was}, which has so many fewer now? Then nothing is new: write the line «${c.file} < ${was}» into scripts/modules/${j.homeOf(was) || '<its module>'}.txt, and that is all.` : ''}`); }
  for (const p of j.starts) out.push(`${p.from}:${p.line} now starts programs by itself (${p.to}). Who starts one shall be the device's side, on this machine as on any other.\n      What to do: ask a file that does it already (src/server/child-starter.js for a short command; the device agent's calls, src/agentd/client.js, for one on a machine), or ${HAND('the function', short(p.from))}.${MOVED(p)}`);
  for (const p of j.pages) out.push(`${p.from}:${p.line} now loads ${p.to}, a file of the page. The hub runs without any page, and a page may be somebody else's.\n      What to do: put the one thing both need into a file of src/ that loads nothing of the page, and let both load that.${MOVED(p)}`);
  for (const p of j.blind) out.push(`${p.from}:${p.line} now loads something that the text does not say: ${/^(?:require|createRequire)$/.test(p.odd) ? `«${p.odd}» itself goes on under another name` : p.odd}. What nobody can read, nobody can judge.\n      What to do: write the file's name in quotes where it is loaded, or in one constant of the same file; path.join(__dirname, '…') is read too.${MOVED(p)}`);
  for (const f of j.homeless) { const t = {}; for (const x of j.all) { const o = x.from === f ? x.to : x.to === f ? x.from : null; if (o && m(o) && m(o) !== 'base' && m(o) !== 'hub') t[m(o)] = (t[m(o)] || 0) + 1; } const best = Object.entries(t).sort((a, b) => b[1] - a[1])[0];
    if (h.file.has(f)) { const was = h.file.get(f), gone = !j.files_.has(was); out.push(`${f} belongs to no module yet. ${gone ? `It looks as if ${was} was renamed.` : `Was it taken out of ${was}, where a load that is here now is gone?`}\n      What to do: write the line «${f} < ${was}» into scripts/modules/${j.homeOf(was) || '<its module>'}.txt, and that is all: it is of the same module, and the old loads stand.`); continue; }
    out.push(`${f} belongs to no module yet.\n      What to do: add the line «${f}» to ${best ? `scripts/modules/${best[0]}.txt (most of what it loads, or is loaded by, is there)` : 'the file of its module in scripts/modules/'}, or begin its name with a word of its module («browser-», «channel-» …).`); }
  const gone = [...j.gone, ...j.goneFiles, ...j.goneCounts].filter((k) => !h.lines.has(k));   // what may have moved with a file is told at that file, and is not to be taken out
  if (gone.length) out.push(`${gone.length} line(s) of scripts/modules/ name what is gone. Good: it got less. Take them out with «node scripts/module-loads.mjs --lower»:\n${gone.slice(0, 12).map((k) => `      ${k}`).join('\n')}`);
  if (j.added.length) out.push(`${j.added.length} line(s) were put onto the lists of what is still allowed, or raised there, and they only get shorter. Take them back and cure the thing itself:\n${j.added.slice(0, 12).map((k) => `      ${k}`).join('\n')}`);
  if (j.stale) out.push(`the version is ${j.stale.now}, and the lists were last written down at ${j.stale.then}. Once a release what became fewer is written down; until then the room that it left is taken by new ones, and nobody sees it.\n      What to do: run «node scripts/module-loads.mjs --lower --free» and commit scripts/modules/ with the new version.`);
  for (const t of j.twice) out.push(`two modules claim the same: ${t}. Take one of the two lines out.`);
  for (const t of j.odd) out.push(`a line nobody can read: scripts/modules/${t}`);
  for (const t of j.unread) out.push(`a file that could not be read for its loads: ${t}`);
  return out;
}

const versionOf = (root) => String(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version || '');
/** …and the version at which that was done */
const writeDown = (root, table) => fs.writeFileSync(path.join(table.dir, 'lowered.txt'), `# the version at which these lists were last written down: node scripts/module-loads.mjs --lower --free, once a release. Never edited by hand\n${versionOf(root)}\n`);

/** The lines of `drop` out of the table's files, those of `turn` (a line → what it becomes, null: out) changed; nothing else moves. */
function takeOut(table, drop, turn = new Map()) {
  let n = 0; for (const m of MODULES) { const f = path.join(table.dir, `${m}.txt`), was = fs.readFileSync(f, 'utf8'), now = was.split('\n').flatMap((l) => { const k = l.trim(); if (drop.has(k) || turn.get(k) === null) { n++; return []; } if (turn.has(k)) { n++; return [turn.get(k)]; } return [l]; }).join('\n'); if (now !== was) fs.writeFileSync(f, now); }
  return n;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').slice(k.length + 3), has = (k) => process.argv.includes(`--${k}`), t0 = performance.now();
  const root = path.resolve(arg('root') || HERE), table = readTable(arg('table') || path.join(root, 'scripts/modules')), read = readLoads(root);
  if (has('found')) {   // THE FOUNDING, and only it: every load that is wrong today becomes a line. Done once, by whoever holds the modules
    const all = [...read.loads.values()], mod = new Map(read.files.map((f) => [f, table.moduleOf(f)])), { up, inside } = wrong(all, mod);
    const bad = [...all.filter((p) => inside(p) || up(p)).map((p) => key(p.from, p.to)), ...read.starts.keys(), ...read.pages.keys(), ...read.blind.keys()].sort();
    takeOut(table, new Set([...table.loads.keys(), ...[...table.counts.values()].map((r) => r.line)]));
    const held = heldIn(read, table), rows = [...held].map(([f, c]) => [f, Object.fromEntries((table.doors.has(mod.get(f)) ? COUNTS : EVERYWHERE).map((k) => [k, c[k].length]))]).filter(([, n]) => Object.values(n).some(Boolean)).map(([f, n]) => [f, worded(f, n)]).sort((x, y) => (x[0] < y[0] ? -1 : 1));
    for (const m of MODULES) { const mine = bad.filter((k) => (mod.get(k.split(' > ')[0]) || 'hub') === m), f = path.join(table.dir, `${m}.txt`); const own = rows.filter(([x]) => (mod.get(x) || 'hub') === m).map((r) => r[1]); if (mine.length + own.length) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/\n*$/, '\n') + [...mine, ...own].join('\n') + '\n'); }
    fs.writeFileSync(path.join(table.dir, 'founded.txt'), `# the loads that stood on the list on the day it was founded, a short hash each (sha1 of «a > b»): a line that is not among them was added later. Never edited by hand\n${bad.map(mark).sort().join(' ')}\n# …and what each file held of the kinds of scripts/module-counts.mjs\n${rows.map((r) => r[1]).join('\n')}\n`);
    writeDown(root, table); console.log(`founded: ${bad.length} loads, the counts of ${rows.length} files, in ${((performance.now() - t0) / 1000).toFixed(1)} s`); process.exit(0);
  }
  const j = await judge(root, read, table), line = `the hub: ${j.files} files, ${j.loads} loads; the largest circle ${j.largest} files, ${j.inCircles} in any circle; ${table.loads.size} lines listed (${j.started} files that start programs, ${j.paged} loads of a page's file, ${j.blinded} that cannot be read); ${EVERYWHERE.map((k) => `${k} ${j.sum[k]}`).join(', ')}${j.asked.length ? `, ${j.asked.reduce((n, a) => n + a.n, 0)} more of the questions «is it this machine?» asked with a reason beside them` : ''} (${((performance.now() - t0) / 1000).toFixed(1)} s)`;
  if (has('lower')) { const keep = mayHaveMoved(j).lines; console.log(`${takeOut(table, new Set([...j.gone, ...j.goneFiles, ...j.goneCounts, ...(has('free') ? j.free : [])].filter((k) => !keep.has(k))), has('free') ? new Map(j.fewer) : new Map())} line(s) taken out or lowered${has('free') ? (writeDown(root, table), `, written down for ${versionOf(root)}`) : ''}${keep.size ? `, ${keep.size} left that may have moved with a file` : ''}; ask again without --lower`); }
  else if (has('counts')) { for (const a of j.asked) console.log(`asked with a reason: ${a.said}`); const all = heldIn(read, table, { guards: true }), by = {}; for (const [f, c] of all) { const m = `${table.moduleOf(f) || '?'}`, b = (by[m] ??= Object.fromEntries(COUNTS.map((k) => [k, 0]))); for (const k of COUNTS) b[k] += c[k].length; } console.log(`${'module'.padEnd(11)}${COUNTS.map((k) => k.padStart(8)).join('')}`); for (const m of MODULES) if (by[m]) console.log(`${(m + (table.doors.has(m) ? ' (door)' : '')).padEnd(11)}${COUNTS.map((k) => String(by[m][k]).padStart(8)).join('')}`); console.log(`${'all'.padEnd(11)}${COUNTS.map((k) => String(Object.values(by).reduce((a, b) => a + b[k], 0)).padStart(8)).join('')}`); }
  else if (has('left')) { const by = {}; for (const [, m] of table.loads) by[m] = (by[m] || 0) + 1; console.log(line); for (const m of MODULES) if (by[m]) console.log(`  ${m.padEnd(10)} ${by[m]}`); console.log(`set free by a cut, to be taken out with --lower --free: ${j.free.length}`); }
  else { const t = told(j); for (const x of t) console.log(`✗ ${x}\n`); if (t.length) console.log(`${STUCK}\n`); console.log(`${t.length ? `${t.length} fault(s)` : 'clean'} — ${line}`); process.exitCode = t.length ? 1 : 0; }
}
