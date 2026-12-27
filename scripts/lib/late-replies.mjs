// late-replies.mjs — THE ANSWERS THAT COME LATER NOW, AND WHO STILL READS THEM IN PLACE (主开发 r18323; lane bl-paired-term found the class,
// lane bl-ci made it a part of the tip check). PURE: texts in, rows out; no fs, no git, no clock.
//
// Why: a function of src/ began to answer later (it became async), and a leg of a suite that runs on one machine alone went on reading its
// answer in place: it read a promise, and no gate of that unit had the suite. The code around the call says it to anybody who asks.
//
// THREE STEPS. (1) Which functions answer later at the tip and did not at the base: how a function answers is 2 (later: async, or each of its
// returns a promise), 1 (at times: one of several, a bare `return` and an end without one count as answers at once) or 0; a return that hands on
// another function's answer (at once, by a name, behind an || that keeps it) counts as that one does. (2) Which functions hand such an answer on,
// over every script but the test suites, three steps at the most, and in each suite its own. (3) Each call of one of them: what is done with it.
// WHOSE FUNCTION A CALL ASKS is read from the text: the name's own binding (block by block), the module it is taken from, the object or class that
// holds it, what a module's factory returns. Where that says it, it is the word. Where it does not (a parameter, a field, `this` of another file)
// the NAME is asked: red only where the text names the function's file and no other function of that name in src/, in the text itself or in the
// scripts it imports answers at once.
// A FIND (red): the answer's member, an index, a pattern, a test, a comparison, a sum, a spread, a loop over it, a text made of it, a check of a suite
// or a filter that is handed it — of the call itself, or of the name it is kept in. NOTHING: it is waited for (await, then / catch / finally, a Promise.…
// around it), returned, handed on, kept on an object, dropped; a name's bare test is excused where the name is waited for too. FOR THE EYE: read in place, but the function answers later only at times, or another one
// has the name, or the language's own objects do.
// NOT SEEN: a function handed on as a value and called under another name (one a module gives out so is followed where the text says whose it is), or
// made by a wrapper (serial(async …)); an answer kept on an object and
// read there; a promise whose maker the text does not show (a pool in a field); a name built at run time.
import { createRequire } from 'node:module';

const acorn = createRequire(import.meta.url)('acorn');
export const KEPT = /\/\/ late-replies: kept/;   // a line's own mark: it holds the promise on purpose
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PARSE = { ecmaVersion: 'latest', allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true };
const UP = Symbol('up'), IN = Symbol('in');
const isFn = (n) => !!n && /^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);
const isClass = (n) => !!n && /^Class(?:Declaration|Expression)$/.test(n.type);
const keyOf = (k) => (!k ? null : k.type === 'Identifier' ? k.name : k.type === 'PrivateIdentifier' ? `#${k.name}` : k.type === 'Literal' ? String(k.value) : null);
const memberKey = (n) => (n.computed && n.property.type !== 'Literal' ? null : keyOf(n.property));
const bare = (n) => { while (n && (n.type === 'ChainExpression' || n.type === 'ParenthesizedExpression' || n.type === 'AwaitExpression')) n = n.type === 'AwaitExpression' ? n.argument : n.expression; return n; };
function eachKid(n, fn) { for (const k in n) { const v = n[k]; if (Array.isArray(v)) { for (const c of v) if (c && typeof c.type === 'string') fn(c); } else if (v && typeof v.type === 'string') fn(v); } }

// ── a text: its tree, each node with its parent, each block with the names bound in it ─────────────────────────────────────────────────
const BLOCK = /^(?:Program|BlockStatement|StaticBlock|For(?:In|Of)?Statement|SwitchStatement|CatchClause)$/;
/** { src, ast, fns: [{ name, owner, fn }], calls, paths: [string expression], idents: Map name → [node], keyed: Map key → [what is put under it],
 *  renamed: [[name here, key there]] } or null where no parser reads it. A binding: { id, init, key, fn, cls, mod, loose, sets, puts }:
 *  `key` the member of `init` it takes, `loose` a parameter, a loop's name, a deep pattern: its value is not in the text; `puts` the members set on it here. */
export function readText(src) {
  let ast = null; for (const sourceType of ['module', 'script']) { try { ast = acorn.parse(src, { ...PARSE, sourceType }); break; } catch { /* the other kind */ } }
  if (!ast) return null;
  const sets = [], fns = [], calls = [], paths = [], idents = new Map(), keyed = new Map(), renamed = [], puts = [], under = (k, e) => { if (k !== null && e) keyed.set(k, [...(keyed.get(k) || []), e]); };
  const put = (at, name, b) => { if (b.key && b.key !== name && b.key !== '*') renamed.push([name, b.key]); const had = at[IN].get(name); if (!had) at[IN].set(name, { sets: [], ...b }); else if (b.init) had.sets.push(b.init); };
  const pattern = (at, p, b, deep) => {
    if (!p) return;
    if (p.type === 'Identifier') put(at, p.name, { id: p, ...(deep > 1 ? { loose: true } : b) });
    else if (p.type === 'AssignmentPattern') pattern(at, p.left, b, deep);
    else if (p.type === 'ObjectPattern') for (const q of p.properties) q.type === 'RestElement' ? pattern(at, q.argument, b, 2) : pattern(at, q.value, { ...b, key: q.computed ? null : keyOf(q.key) }, q.computed ? 2 : deep + 1);
    else if (p.type === 'ArrayPattern') for (const q of p.elements) pattern(at, q, b, 2);
    else if (p.type === 'RestElement') pattern(at, p.argument, b, 2);
  };
  (function go(n, up, block, whole) {
    n[UP] = up;
    if (isFn(n)) {
      if (n.type === 'FunctionDeclaration' && n.id) put(block, n.id.name, { id: n.id, fn: n });
      n[IN] = new Map(); if (n.type === 'FunctionExpression' && n.id) put(n, n.id.name, { id: n.id, fn: n });
      for (const p of n.params) pattern(n, p, { loose: true }, 0);
      const name = nameOfFn(n); if (name) fns.push({ name, owner: ownerOf(n), fn: n }); block = whole = n;
    } else if (BLOCK.test(n.type)) { n[IN] = new Map(); block = n; if (n.type === 'Program') whole = n; if (n.type === 'CatchClause') pattern(n, n.param, { loose: true }, 0); }
    else if (n.type === 'ClassDeclaration' && n.id) put(block, n.id.name, { id: n.id, cls: n });
    else if (n.type === 'ClassExpression' && n.id) { n[IN] = new Map(); put(n, n.id.name, { id: n.id, cls: n }); }
    else if (n.type === 'VariableDeclaration') { const loop = /^For(?:In|Of)/.test(up.type) && up.left === n; for (const d of n.declarations) pattern(n.kind === 'var' ? whole : block, d.id, loop ? { loose: true } : { init: d.init }, 0); }
    else if (n.type === 'ImportDeclaration') for (const x of n.specifiers) put(block, x.local.name, { id: x.local, mod: n.source.value, key: x.type === 'ImportSpecifier' ? keyOf(x.imported) : x.type === 'ImportDefaultSpecifier' ? 'default' : '*' });
    else if (n.type === 'AssignmentExpression') { if (n.left.type === 'Identifier') sets.push(n); else if (n.left.type === 'MemberExpression') { under(memberKey(n.left), n.right); if (n.left.object.type === 'Identifier') puts.push(n.left); } }
    else if ((n.type === 'Property' && up.type === 'ObjectExpression' && n.kind === 'init') || (n.type === 'MethodDefinition' && n.kind === 'method') || n.type === 'PropertyDefinition') { if (!n.computed) under(keyOf(n.key), n.value); }
    else if (n.type === 'CallExpression') calls.push(n);
    else if (n.type === 'Identifier') { const l = idents.get(n.name); if (l) l.push(n); else idents.set(n.name, [n]); }
    if ((n.type === 'Literal' && typeof n.value === 'string' && /[/.]/.test(n.value)) || n.type === 'TemplateLiteral') paths.push(n);
    eachKid(n, (c) => go(c, n, block, whole));
  })(ast, null, null, null);
  for (const s of sets) { const b = bindingOf(s.left, s.left.name); if (b) b.sets.push(s.right); }
  for (const l of puts) { const b = bindingOf(l, l.object.name); if (b) (b.puts ||= new Set()).add(memberKey(l)); }
  return { src, ast, fns, calls, paths, idents, keyed, renamed };
}
function bindingOf(node, name) { for (let n = node; n; n = n[UP]) { const b = n[IN] && n[IN].get(name); if (b) return b; } return null; }
function nameOfFn(fn) {
  if (fn.id) return fn.id.name; const p = fn[UP]; if (!p) return null;
  if (p.type === 'VariableDeclarator') return p.id.type === 'Identifier' ? p.id.name : null;
  if (p.type === 'Property' || p.type === 'MethodDefinition' || p.type === 'PropertyDefinition') return p.value === fn && !p.computed && p.kind !== 'get' && p.kind !== 'set' && p.kind !== 'constructor' ? keyOf(p.key) : null;
  if (p.type === 'AssignmentExpression' && p.right === fn) return p.left.type === 'Identifier' ? p.left.name : p.left.type === 'MemberExpression' ? memberKey(p.left) : null;
  return null;
}
/** the class or the object whose method `this` stands in (an arrow asks further out) */
const holderOf = (n) => {
  for (let c = n, p = n[UP]; p; c = p, p = p[UP]) {
    if (p.type === 'FunctionDeclaration') return null;
    if (p.type === 'FunctionExpression') { const q = p[UP]; return q.type === 'MethodDefinition' || (q.type === 'PropertyDefinition' && q.value === p) ? q[UP][UP] : q.type === 'Property' && q.value === p ? q[UP] : null; }
    if (p.type === 'StaticBlock' || (p.type === 'PropertyDefinition' && p.value === c)) return p[UP][UP];
  }
  return null;
};
/** a function as it is written, a method with its key and what stands before it (`async`) */
const wordsOf = (fn, src) => { const p = fn[UP], whole = p && p.value === fn && /^(?:Property|MethodDefinition|PropertyDefinition)$/.test(p.type) ? p : fn; return src.slice(whole.start, whole.end); };
const ownerOf = (fn) => { const p = fn[UP], c = p && p.type !== 'Property' && p[UP] && isClass(p[UP][UP]) ? p[UP][UP] : null; return c ? (c.id && c.id.name) || 'class' : ''; };

// ── how a function answers ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const PROMISED = new Set(['then', 'catch', 'finally']);
const isPromise = (e) => (e.type === 'NewExpression' && keyOf(e.callee) === 'Promise') || e.type === 'ImportExpression'
  || (e.type === 'CallExpression' && e.callee.type === 'MemberExpression' && (keyOf(e.callee.object) === 'Promise' || PROMISED.has(memberKey(e.callee)) || (e.callee.object.type === 'MemberExpression' && memberKey(e.callee.object) === 'promises')));
/** the expressions a value may be: both sides of a ?:, what an assignment puts; of an || the left where it holds (Held), of an && its right alone */
const sidesOf = (e, out = []) => {
  if (!e) out.push(null); else if (e.type === 'ConditionalExpression') { sidesOf(e.consequent, out); sidesOf(e.alternate, out); } else if (e.type === 'SequenceExpression') sidesOf(e.expressions.at(-1), out); else if (e.type === 'ChainExpression') sidesOf(e.expression, out);
  else if (e.type === 'LogicalExpression') { if (e.operator === '&&') out.push(null); else if (e.left.type === 'Identifier') out.push({ type: 'Held', of: e.left }); else sidesOf(e.left, out); sidesOf(e.right, out); }
  else if (e.type === 'AssignmentExpression' && /^(?:=|\|\|=|\?\?=)$/.test(e.operator)) sidesOf(e.right, out); else out.push(e);
  return out;
};
/** can a statement's end be reached */
function runsOut(s) {
  if (!s) return true;
  switch (s.type) {
    case 'ReturnStatement': case 'ThrowStatement': return false;
    case 'BlockStatement': return s.body.every(runsOut);
    case 'IfStatement': return !s.alternate || runsOut(s.consequent) || runsOut(s.alternate);
    case 'TryStatement': return (s.finalizer && !runsOut(s.finalizer)) ? false : runsOut(s.block) || (!!s.handler && runsOut(s.handler.body));
    case 'SwitchStatement': return !s.cases.some((c) => !c.test) || !s.cases.length || s.cases.at(-1).consequent.every(runsOut) || breaks(s);
    case 'WhileStatement': return !(s.test.type === 'Literal' && s.test.value) || breaks(s);
    case 'ForStatement': return !!s.test || breaks(s);
    case 'LabeledStatement': return runsOut(s.body);
    default: return true;
  }
}
const breaks = (loop) => { let got = false; (function go(n, top) { if (isFn(n) || got) return; if (n.type === 'BreakStatement' && (top || n.label)) { got = true; return; } eachKid(n, (c) => go(c, top && !/^(?:For|While|DoWhile|SwitchStatement)/.test(c.type))); })(loop, true); return got; };
/** the answers a function gives itself (never those of a function inside it); null: none, at once */
const REPLIES = new WeakMap();
function repliesOf(fn) {
  let out = REPLIES.get(fn); if (out) return out; REPLIES.set(fn, out = []);
  if (fn.body.type !== 'BlockStatement') return sidesOf(fn.body, out);
  (function go(n) { if (isFn(n) || isClass(n)) return; if (n.type === 'ReturnStatement') { sidesOf(n.argument, out); return; } eachKid(n, go); })(fn.body);
  if (runsOut(fn.body)) out.push(null);
  return out;
}

// ── a tree of texts, and whose function a name in it is ────────────────────────────────────────────────────────────────────────────────
const dirOf = (f) => f.replace(/\/?[^/]*$/, ''), norm = (p) => { const out = []; for (const x of p.split('/')) if (x === '..') out.pop(); else if (x && x !== '.') out.push(x); return out.join('/'); };
const MAKES = /^(?:create|make|build|new|setup|boot|open|init|wire|engine)/i, LOADS = /^(?:require|import|load|fresh|req|need|mod)/i;
/** The names the language's own objects have, and those nearly every handle has: a member call of one may be anybody's. */
const OWN = new Set([Array.prototype, Map.prototype, Set.prototype, String.prototype, Object.prototype, Function.prototype, Promise.prototype, RegExp.prototype, Date.prototype].flatMap((p) => Object.getOwnPropertyNames(p)).concat(['log', 'warn', 'error', 'write', 'end', 'close', 'open', 'read', 'on', 'once', 'emit', 'send', 'kill', 'start', 'stop', 'run', 'parse', 'stringify', 'json', 'next', 'text',
  'isFile', 'isDirectory', 'isSymbolicLink', 'isSocket', 'isFIFO', 'isBlockDevice', 'isCharacterDevice', 'address', 'listen', 'connect', 'request', 'pipe', 'resume', 'pause', 'destroy', 'unref', 'ref', 'resolve', 'reject', 'remove', 'focus', 'click', 'load', 'save', 'exec', 'init', 'update', 'state', 'list', 'check', 'flush']));
const KEEP = 3e6;   // the texts whose trees are kept: a tree of all of src/ would hold gigabytes
function treeOf({ names, textOf }) {
  const all = new Set(names), byBase = new Map(), recs = new Map(), levels = new Map(), busy = new Set(); let held = 0;
  for (const f of names) { const b = f.replace(/^.*\//, ''); byBase.set(b, [...(byBase.get(b) || []), f]); }
  const rec = (f) => {
    if (recs.has(f)) { const r = recs.get(f); recs.delete(f); recs.set(f, r); return r; }
    const t = textOf(f), r = t ? readText(t) : null; recs.set(f, r); held += r ? t.length : 0;
    for (const [g, x] of recs) { if (held <= KEEP || g === f) break; recs.delete(g); held -= x ? x.src.length : 0; }
    return r;
  };
  /** the files a path in `from` may mean: [] — none of the tree's */
  const filesOf = (from, s) => {
    const tries = (p) => [p, `${p}.js`, `${p}.mjs`, `${p}/index.js`].find((x) => all.has(x)), clean = s.replace(/^file:\/\//, '').replace(/[?#].*$/, '');
    const near = /^\.\.?(?:\/|$)/.test(clean) && tries(norm(`${dirOf(from)}/${clean}`)); if (near) return [near];
    const tail = clean.replace(/^(?:\.{0,2}\/)+/, ''); if (!/[/.]/.test(tail)) return [];
    const there = tries(tail); if (there) return [there];
    return /\.[mc]?js$/.test(tail) ? (byBase.get(tail.replace(/^.*\//, '')) || []).filter((f) => f === tail || f.endsWith(`/${tail}`)) : [];
  };
  /** the text of a path expression as far as it is written: what stands behind the last piece worked out at run time */
  const pathOf = (e, deep = 0) => {
    e = bare(e); if (!e || deep > 4) return null;
    if (e.type === 'Literal') return typeof e.value === 'string' ? e.value : null;
    if (e.type === 'TemplateLiteral') return e.quasis.at(-1).value.cooked || null;
    if (e.type === 'BinaryExpression' && e.operator === '+') return pathOf(e.right, deep + 1);
    if (e.type === 'MemberExpression' && memberKey(e) === 'href') return pathOf(e.object, deep + 1);
    if (e.type === 'NewExpression' && keyOf(e.callee) === 'URL') return pathOf(e.arguments[0], deep + 1);
    if (e.type === 'Identifier') { const b = bindingOf(e, e.name); return b && b.init && !b.key && !b.sets.length ? pathOf(b.init, deep + 1) : null; }
    if (e.type === 'CallExpression') { const k = e.callee.type === 'MemberExpression' ? memberKey(e.callee) : keyOf(e.callee); if (k === 'join' || k === 'resolve') return e.arguments.map((a) => pathOf(a, deep + 1)).filter(Boolean).join('/') || null; if (/^(?:pathToFileURL|fileURLToPath|realpathSync)$/.test(k || '')) return pathOf(e.arguments[0], deep + 1); }
    return null;
  };
  // a value: { fn, file } · { fns, file } functions of one name in a file, one of them · { obj, file } · { cls, file } · { mod: file } · { made: file } what a function of the file gave ·
  // { out } nothing of this tree's (the language, a package), `soon` where its functions answer with a promise · null: the text does not say
  const OUT = { out: true }, SOON = { out: true, soon: true };
  const modOf = (from, s) => { if (s === null) return null; const f = filesOf(from, s); return f.length === 1 ? { mod: f[0] } : f.length ? null : /\$|^\.\w+$/.test(s) ? null : /(?:^|\/)promises$/.test(s) ? SOON : OUT; };
  const mainOf = (file, deep) => { const x = exportsOf(file); return x && x.main ? valueOf(x.main, file, deep + 1) : null; };
  /** the functions a file puts under a key (of any object or class of it; `on`: only those set on a member), one or several */
  const named = (file, key, deep, on) => {
    const r = rec(file), got = new Map(); for (const e of (r && r.keyed.get(key)) || []) if (!on || e[UP].type === 'AssignmentExpression') { const v = valueOf(e, file, deep + 1); if (v && v.fn) got.set(`${v.file}|${v.fn.start}`, v); }
    const l = [...got.values()]; return l.length === 1 ? l[0] : l.length && l.every((x) => x.file === l[0].file) ? { fns: l.map((x) => x.fn), file: l[0].file } : null;
  };
  const memberOf = (v, key, deep = 0) => {
    if (!v || deep > 20) return null; if (v.out) return v.soon || key === 'promises' ? SOON : OUT; if (key === null) return null;
    if (v.mod) { if (key === '*') return v; const x = exportsOf(v.mod); if (!x) return null; const e = x.named.get(key); if (e) return valueOf(e, v.mod, deep + 1); const g = x.from.get(key); if (g) return memberOf(modOf(v.mod, g.source), g.key, deep + 1); if (key === 'default') return x.main ? valueOf(x.main, v.mod, deep + 1) || v : v; for (const s of x.spreads) { const got = memberOf(valueOf(s, v.mod, deep + 1), key, deep + 1); if (got && !got.out) return got; } for (const s of x.stars) { const got = memberOf(modOf(v.mod, s), key, deep + 1); if (got && !got.out) return got; } return x.main ? memberOf(valueOf(x.main, v.mod, deep + 1), key, deep + 1) : null; }
    if (v.obj) { const p = v.obj.properties.find((q) => q.type === 'Property' && !q.computed && q.kind === 'init' && keyOf(q.key) === key); return p ? valueOf(p.value, v.file, deep + 1) : v.obj.properties.some((q) => q.type === 'SpreadElement') ? null : named(v.file, key, deep, true); }
    if (v.cls) { const m = v.cls.body.body.find((q) => q.key && !q.computed && keyOf(q.key) === key && q.kind !== 'get' && q.kind !== 'set'); return m && isFn(m.value) ? { fn: m.value, file: v.file } : null; }
    if (v.fn) return key === 'call' || key === 'apply' ? v : null;
    return v.made ? named(v.made, key, deep) : null;
  };
  const VALUES = new WeakMap();   // kept by the node; a name that comes back to itself says nothing
  const valueOf = (e, file, deep = 0) => { e = bare(e); if (!e || deep > 20) return null; if (VALUES.has(e)) return VALUES.get(e); VALUES.set(e, null); const v = worth(e, file, deep); VALUES.set(e, v); return v; };
  const worth = (e, file, deep) => {
    if (isFn(e)) return { fn: e, file }; if (isClass(e)) return { cls: e, file };
    switch (e.type) {
      case 'ObjectExpression': return { obj: e, file };
      case 'Literal': case 'TemplateLiteral': case 'ArrayExpression': case 'BinaryExpression': case 'UnaryExpression': return OUT;
      case 'ImportExpression': return modOf(file, pathOf(e.source));
      case 'ThisExpression': { const h = holderOf(e); return !h ? null : isClass(h) ? { cls: h, file } : { obj: h, file }; }
      case 'Identifier': {
        const b = bindingOf(e, e.name); if (!b) return e.name === 'fetch' ? SOON : e.name in globalThis || /^(?:require|module|window|document)$/.test(e.name) ? OUT : null;
        if (b.fn) return b.sets.length ? null : { fn: b.fn, file }; if (b.cls) return { cls: b.cls, file }; if (b.mod) return memberOf(modOf(file, b.mod), b.key, deep + 1); if (b.loose) return null;
        const init = b.init && !(b.init.type === 'Literal' && b.sets.length) ? (b.sets.length ? null : b.init) : b.sets.length === 1 ? b.sets[0] : null;
        return !init || init === e ? null : b.key !== undefined ? memberOf(valueOf(init, file, deep + 1), b.key, deep + 1) : valueOf(init, file, deep + 1);
      }
      case 'MemberExpression': {
        const k = memberKey(e); if (keyOf(e.object) === 'module' && k === 'exports') return { mod: file };
        const v = valueOf(e.object, file, deep + 1), got = memberOf(v, k, deep + 1), b = got && e.object.type === 'Identifier' ? bindingOf(e, e.object.name) : null;
        return b && b.puts && b.puts.has(k) && !(v.obj && !v.obj.properties.some((q) => q.key && keyOf(q.key) === k)) ? null : got;   // this text set the member anew: a stand-in
      }
      case 'NewExpression': { const v = valueOf(e.callee, file, deep + 1), m = v && v.mod ? mainOf(v.mod, deep) : v; return !m ? null : m.out ? OUT : m.cls ? m : { made: m.file || m.made }; }
      case 'CallExpression': {
        const c = bare(e.callee), said = e.arguments.length ? pathOf(e.arguments[0]) : null, by = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' ? memberKey(c) : c.type === 'CallExpression' ? 'require' : '';
        if (LOADS.test(by || '')) { if (said !== null) return modOf(file, said); if (c.type === 'Identifier' && !bindingOf(c, c.name)) return null; }
        if (/^Object\.(?:freeze|seal)$/.test(spell(c))) return valueOf(e.arguments[0], file, deep + 1); if (by === 'promisify') return SOON;
        const v = valueOf(c, file, deep + 1), m = v && v.mod ? mainOf(v.mod, deep) : v; if (!m) return null; if (m.out) return OUT; if (!m.fn) return m.made ? null : { made: m.file || v.mod };
        const r = repliesOf(m.fn), one = r.length === 1 && r[0] ? valueOf(r[0], m.file, deep + 1) : null; return one || (v.mod || MAKES.test(by || '') ? { made: m.file } : null);
      }
      default: return null;
    }
  };
  const EXPORTS = new WeakMap();
  /** { main: the value of module.exports or export default, named: Map name → expression, spreads: [expression], from: Map name → { source, key }, stars: [source] } */
  const exportsOf = (file) => {
    const r = rec(file); if (!r) return null; let x = EXPORTS.get(r); if (x) return x; EXPORTS.set(r, x = { main: null, named: new Map(), spreads: [], from: new Map(), stars: [] });
    const isExports = (n) => n.type === 'MemberExpression' && keyOf(n.object) === 'module' && memberKey(n) === 'exports', whole = (e) => { while (e.type === 'CallExpression' && /^Object\.(?:freeze|seal)$/.test(spell(e.callee)) && e.arguments[0]) e = e.arguments[0]; if (e.type === 'ObjectExpression') for (const p of e.properties) { if (p.type === 'SpreadElement') x.spreads.push(p.argument); else if (!p.computed && p.kind === 'init') x.named.set(keyOf(p.key), p.value); } else x.main = e; };
    for (const s of r.ast.body) {
      if (s.type === 'ExportNamedDeclaration') { if (s.declaration) { if (s.declaration.id) x.named.set(s.declaration.id.name, s.declaration); else for (const d of s.declaration.declarations || []) if (d.id.type === 'Identifier' && d.init) x.named.set(d.id.name, d.init); } else for (const q of s.specifiers) if (s.source) x.from.set(keyOf(q.exported), { source: s.source.value, key: keyOf(q.local) }); else x.named.set(keyOf(q.exported), q.local); }
      else if (s.type === 'ExportAllDeclaration') { if (s.exported) x.from.set(keyOf(s.exported), { source: s.source.value, key: '*' }); else x.stars.push(s.source.value); }
      else if (s.type === 'ExportDefaultDeclaration') x.main = s.declaration;
      const e = s.type === 'ExpressionStatement' ? s.expression : null; if (!e) continue;
      if (e.type === 'CallExpression' && e.callee.type === 'MemberExpression' && memberKey(e.callee) === 'assign' && e.arguments[0] && isExports(e.arguments[0])) for (const a of e.arguments.slice(1)) whole(a);
      for (let a = e; a && a.type === 'AssignmentExpression'; a = a.right) { const l = a.left; let v = a.right; while (v.type === 'AssignmentExpression') v = v.right; if (l.type !== 'MemberExpression') continue; if (isExports(l)) whole(v); else if (isExports(l.object) || keyOf(l.object) === 'exports') x.named.set(memberKey(l), v); }
    }
    return x;
  };
  /** the files of the tree a text names by a path */
  const LINKS = new WeakMap();
  const linksOf = (file) => {
    const r = rec(file); if (!r) return new Set(); let l = LINKS.get(r); if (l) return l; LINKS.set(r, l = new Set());
    for (const p of r.paths) { let e = p; const call = p[UP]; if (call && call.type === 'CallExpression' && /^(?:join|resolve)$/.test(call.callee.type === 'MemberExpression' ? memberKey(call.callee) || '' : '')) e = call; const s = pathOf(e); if (s && s.length < 200 && !/\s/.test(s)) for (const f of filesOf(file, s)) l.add(f); }
    return l;
  };
  /** 2 later · 1 at times · 0 at once. `soft`: how a call answers whose function the text does not say */
  const levelOf = (file, fn, soft, deep = 0) => {
    if (fn.generator) return 0; if (fn.async) return 2; const key = `${file}|${fn.start}`; if (levels.has(key)) return levels.get(key); if (busy.has(key) || deep > 6) return 0; busy.add(key);
    const l = repliesOf(fn).map((e) => (e ? answerOf(e, file, soft, deep + 1) : 0)), out = l.length && l.every((x) => x === 2) ? 2 : l.some(Boolean) ? 1 : 0; busy.delete(key); levels.set(key, out); return out;
  };
  const answerOf = (e, file, soft, deep) => {
    if (isPromise(e)) return 2;
    if (e.type === 'Identifier' || e.type === 'Held') {
      const id = e.of || e, b = bindingOf(id, id.name); if (!b || b.loose || b.fn || b.key !== undefined || deep > 6) return 0;
      const empty = (x) => !!e.of && !!x && ((x.type === 'Literal' && !x.value) || keyOf(x) === 'undefined'), l = [b.init, ...b.sets].filter(Boolean).flatMap((x) => sidesOf(x)).filter((x) => !empty(x)).map((x) => (x && x !== e ? answerOf(x, file, soft, deep + 1) : 0));
      return l.length && l.every((x) => x === 2) && (b.init || e.of) ? 2 : l.some(Boolean) ? 1 : 0;
    }
    if (e.type !== 'CallExpression') return 0;
    const v = valueOf(e.callee, file); if (v && v.mod) { const m = mainOf(v.mod, 0); return m && m.fn ? levelOf(m.file, m.fn, soft, deep) : 0; }
    if (v && v.fn) return levelOf(v.file, v.fn, soft, deep); if (v && v.fns) { const l = v.fns.map((f) => levelOf(v.file, f, soft, deep)); return l.every((x) => x === 2) ? 2 : l.some(Boolean) ? 1 : 0; }
    return v ? (v.soon ? 2 : 0) : soft(e, file);
  };
  return { rec, linksOf, valueOf, mainOf, levelOf, busy: (f, fn) => busy.has(`${f}|${fn.start}`), anew: () => levels.clear(), drop: (f) => { const r = recs.get(f); if (r) held -= r.src.length; recs.delete(f); } };
}

// ── what is done with an answer ────────────────────────────────────────────────────────────────────────────────────────────────────
const COMPARE = /^(?:[=!]==?|[<>]=?|[-+*/%]|\*\*|<<|>>>?|[&|^]|in)$/;
const CHECKS = /^(?:ok|okP|ck|check|eq|is|same|assert|equal|notEqual|strictEqual|notStrictEqual|deepEqual|deepStrictEqual)$/, TAKERS = /^(?:JSON\.stringify|Object\.(?:keys|values|entries|fromEntries)|Array\.from|Buffer\.from|String|Number|Boolean|parseInt|parseFloat)$/;
const ASKERS = /^(?:filter|some|every|find|findIndex|findLast|findLastIndex|sort|toSorted)$/;
const spell = (n) => (n.type === 'Identifier' ? n.name : n.type === 'MemberExpression' && !n.computed ? `${spell(n.object)}.${keyOf(n.property)}` : '');
const overPromise = (n) => { for (let p = n[UP]; p && /^(?:ArrayExpression|CallExpression|ConditionalExpression|LogicalExpression|SpreadElement|ChainExpression|ArrowFunctionExpression|MemberExpression)$/.test(p.type); p = p[UP]) if (p.type === 'CallExpression' && p.callee.type === 'MemberExpression' && keyOf(p.callee.object) === 'Promise') return true; return false; };
/** of an expression that holds the answer: { waited } · { red: words, soft: a bare test of it } · { kept: the name's binding, at } · {} nothing said */
function useOf(n, suite) {
  const child = n, p = n[UP]; if (!p) return {};
  const red = (kind, soft = false) => ({ red: kind, soft });
  switch (p.type) {
    case 'ChainExpression': case 'ParenthesizedExpression': return useOf(p, suite);
    case 'AwaitExpression': case 'YieldExpression': return { waited: true };
    case 'LogicalExpression': { const on = useOf(p, suite); if (p.right === child) return on; if (p.operator === '&&') return red('a test', true); return on.red ? red('a test', true) : on; }
    case 'ConditionalExpression': return p.test === child ? red('a test', true) : useOf(p, suite);
    case 'SequenceExpression': return p.expressions.at(-1) === child ? useOf(p, suite) : {};
    case 'MemberExpression': { if (p.object !== child) return red('an index'); const k = memberKey(p); if (PROMISED.has(k)) return { waited: true }; const q = p[UP]; if (q && q.type === 'AssignmentExpression' && q.left === p) return q.operator === '=' ? { put: k } : red(`.${k}`); return { ...red(`.${k === null ? '[…]' : k}`), member: k }; }
    case 'VariableDeclarator': return p.id.type === 'Identifier' ? { kept: bindingOf(p, p.id.name), as: p.id.name, at: p.end } : red('taken apart');
    case 'AssignmentExpression': {
      if (p.right !== child) return {}; if (!/^(?:=|\|\|=|&&=|\?\?=)$/.test(p.operator)) return red(p.operator); if (/Pattern$/.test(p.left.type)) return red('taken apart');
      const on = p[UP].type === 'ExpressionStatement' ? {} : useOf(p, suite); return on.waited || on.red ? on : p.left.type === 'Identifier' ? { kept: bindingOf(p, p.left.name), as: p.left.name, at: p.end } : {};
    }
    case 'UnaryExpression': return p.operator === 'void' ? {} : red(p.operator, p.operator === '!' || p.operator === 'typeof');
    case 'BinaryExpression': return p.operator === 'instanceof' ? {} : COMPARE.test(p.operator) ? red(p.operator, /^[=!]=/.test(p.operator)) : {};
    case 'IfStatement': case 'WhileStatement': case 'DoWhileStatement': case 'ForStatement': return p.test === child ? red('a test', true) : {};
    case 'SwitchStatement': case 'SwitchCase': return (p.discriminant || p.test) === child ? red('a switch') : {};
    case 'SpreadElement': return red('...');
    case 'TemplateLiteral': return red('in a text');
    case 'ForOfStatement': return p.right !== child ? {} : p.await ? { waited: true } : red('for … of');
    case 'ForInStatement': return p.right === child ? red('for … in') : {};
    case 'ArrowFunctionExpression': case 'ReturnStatement': {
      let f = p; while (f && !isFn(f)) f = f[UP]; const q = f && f[UP], k = q && q.type === 'CallExpression' && q.arguments[0] === f && q.callee.type === 'MemberExpression' ? memberKey(q.callee) : null;
      return p.type === 'ArrowFunctionExpression' && p.body !== child ? {} : k && ASKERS.test(k) && !f.async ? red(`the answer of a .${k}`) : {};
    }
    case 'NewExpression': return p.arguments.includes(child) && /^(?:Set|Map|URL|Date|Error)$/.test(keyOf(p.callee) || '') ? red(`new ${keyOf(p.callee)}(…)`) : {};
    case 'ArrayExpression': return overPromise(p) ? { waited: true } : {};
    case 'CallExpression': {
      const name = spell(p.callee); if (p.callee === child) return red('called'); if (TAKERS.test(name)) return red(`handed to ${name}`);
      if (!suite || !CHECKS.test(name.replace(/^assert\./, ''))) return overPromise(child) ? { waited: true } : {};
      return useOf(p, suite).waited ? { waited: true } : red(`a check's own ${name}(…)`);
    }
    default: return {};
  }
}
/** where a name is given a new value: the end of the assignment, of a loop's left side; 0: it is read there */
function writeOf(n) {
  let c = n, p = n[UP]; while (p && (/^(?:ArrayPattern|ObjectPattern|RestElement)$/.test(p.type) || (p.type === 'Property' && p.value === c && p[UP].type === 'ObjectPattern') || (p.type === 'AssignmentPattern' && p.left === c))) { c = p; p = p[UP]; }
  return p && p.left === c && p.type === 'AssignmentExpression' ? p.end : p && p.left === c && /^For(?:In|Of)/.test(p.type) ? c.end : 0;
}
/** an answer kept in a name: the first place that reads it before it is waited for, by the same binding, up to the next value put into it */
function keptRead(b, from, suite, idents, seen = new Set()) {
  if (!b || !b.id || seen.has(b)) return null; seen.add(b);
  const refs = []; let end = Infinity;
  for (const n of idents.get(b.id.name) || []) {
    if (n.start < from) continue;
    const p = n[UP], mere = (p.type === 'MemberExpression' && p.property === n && !p.computed) || ((p.type === 'Property' || p.type === 'MethodDefinition' || p.type === 'PropertyDefinition') && p.key === n && !p.computed && !(p.shorthand && p.value === n));
    if (mere || bindingOf(n, n.name) !== b) continue;
    const anew = writeOf(n); if (anew) end = Math.min(end, anew); else refs.push(n);
  }
  const uses = refs.filter((n) => n.start < end).sort((x, y) => x.start - y.start).map((n) => ({ n, ...useOf(n, suite) })), waited = uses.some((u) => u.waited), own = new Set(uses.map((u) => u.put).filter(Boolean));
  for (const u of uses) {
    if (u.red && !(u.soft && waited) && !(u.member && own.has(u.member))) return u;
    if (u.kept) { const on = keptRead(u.kept, u.at, suite, idents, seen); if (on) return on; }
  }
  return null;
}

// ── the question of a range ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const anyOf = (names) => `(?<![\\w$#])(?:${[...names].map(esc).join('|')})`;
const asked = (names) => new RegExp(`${anyOf(names)}(?:\\s*(?:\\?\\.\\s*)?\\(|\\.(?:call|apply)\\()`);
/** a call of one of the names, or the place where it is taken under another one ({ a: b } = …, import { a as b }) */
const spelt = (names) => new RegExp(`${anyOf(names)}(?:\\s*(?:\\?\\.\\s*)?\\(|\\.(?:call|apply)\\(|\\s+as\\s|\\s*:\\s*[\\w$]+\\s*[,}])`);
const defined = (name) => { const n = esc(name); return new RegExp(`function\\s*\\*?\\s*${n}\\s*\\(|(?<![\\w$.#])${n}\\s*\\([^\\n]{0,300}?\\)\\s*\\{|(?<![\\w$#])${n}\\s*[:=]\\s*(?:async\\b\\s*)?(?:function|\\(|[\\w$]+\\s*=>)`); };
const isSuite = (f) => /^scripts\//.test(f), isTest = (f) => /^scripts\/(?:.*\/)?test-/.test(f), timesIn = (t, w) => { let n = 0; for (let i = t.indexOf(w); i >= 0 && n < 9; i = t.indexOf(w, i + w.length)) n++; return n; };
/** the word a text spells a file by: its name, of an index.js its folder's */
const baseOf = (f) => f.replace(/\/index\.[mc]?js$/, '').replace(/^.*\//, '').replace(/\.[mc]?js$/, '');
/** → { late: [{ file, name, by, level }], red: [row], eye: [row], dumb: [file] }, a row { file, line, name, kind, of, by, why }.
 *  `names`: every script file of the tree (src/, scripts/ …); `now(f)`, `was(f)`: a file's text at the tip and at the base ('' — none); `changed`: the range's. */
export function lateReplies({ names, changed, now, was }) {
  const moved = new Set(changed), tip = treeOf({ names, textOf: now }), base = treeOf({ names: [...new Set([...names, ...changed])], textOf: (f) => (moved.has(f) ? was(f) : now(f)) });
  const late = new Map(), byName = new Map(), dumb = new Set(), none = () => 0;   // late: file|start → { file, name, by, level }
  const others = new Map(), alias = new Set();   // alias: the other names a module gives one of them out under
  const inside = new Map();   // a test suite's own functions are asked for in that suite alone: file → [[entry, start]]
  const add = (x, start) => { if (isTest(x.file)) { inside.set(x.file, [...(inside.get(x.file) || []), [x, start]]); return; } late.set(`${x.file}|${start}`, x); byName.set(x.name, [...(byName.get(x.name) || []), x]); };
  const recOf = (f) => { const r = tip.rec(f); if (!r && now(f)) dumb.add(f); return r; };
  // (1) the range's own functions, each beside the one of its name (and class) at the base; one that moved to another file beside the one it was.
  // How each answers is worked out file by file: the trees of a whole release are never held together
  // `held`: the file's other text — a function that stands there word for word answers as it did (what it hands on is step 2's)
  const answers = (tree, f, r, held = '') => { const m = new Map(); for (const x of r ? r.fns : []) { const k = `${x.owner}.${x.name}`; m.set(k, [...(m.get(k) || []), { name: x.name, start: x.fn.start, level: held && timesIn(held, wordsOf(x.fn, r.src)) >= timesIn(r.src, wordsOf(x.fn, r.src)) ? 0 : tree.levelOf(f, x.fn, none) }]); } return m; };
  const here = changed.filter((f) => now(f)), olds = new Map(), oldOf = (f) => { if (!olds.has(f)) { const b = was(f) ? base.rec(f) : null; if (was(f) && !b) dumb.add(f); olds.set(f, answers(base, f, b)); } return olds.get(f); };
  const hot = here.map((f) => ({ f, a: answers(tip, f, recOf(f), was(f)) })).filter(({ a }) => [...a.values()].some((l) => l.some((x) => x.level))), stands = new Map();
  for (const { f, a } of hot) for (const [k, l] of a) {
    if (!l.some((x) => x.level)) continue; const name = l[0].name; let before = oldOf(f).get(k);
    if (!before && !isTest(f)) before = changed.filter((g) => g !== f && !isTest(g) && was(g).includes(name)).map((g) => { if (!stands.has(g)) stands.set(g, now(g) ? answers(tip, g, tip.rec(g)) : new Map()); return stands.get(g).has(k) ? null : oldOf(g).get(k); }).find(Boolean);   // it stood in another file of the range
    if (before) l.forEach((x, i) => { if (x.level > (l.length === before.length ? before[i].level : Math.min(...before.map((y) => y.level)))) add({ file: f, name, by: null, level: x.level }, x.start); });
  }
  if (!late.size && !inside.size) return { late: [], red: [], eye: [], dumb: [...dumb] };

  /** does another function of the name, in src/, in this text or in the scripts it imports, answer at once */
  const another = (name, file) => {
    let open = false;   // a function whose own answer is being worked out right now says nothing yet
    const atOnce = (f) => { const r = tip.rec(f); return !!r && r.fns.some((x) => { if (x.name !== name || late.has(`${f}|${x.fn.start}`)) return false; if (tip.busy(f, x.fn)) { open = true; return false; } return tip.levelOf(f, x.fn, soft) < 2; }); };
    let got = others.get(name); if (got === undefined) { const re = defined(name); got = names.find((f) => !isSuite(f) && now(f).includes(name) && re.test(now(f)) && atOnce(f)) || null; if (!open) others.set(name, got); }
    return got || (isSuite(file) && (atOnce(file) || [...tip.linksOf(file)].some((g) => isSuite(g) && now(g).includes(name) && atOnce(g))) ? file : null);
  };
  /** the late function a call may ask where the text does not say whose it is: { x, why } or null */
  const byItsName = (name, file) => {
    const l = byName.get(name); if (!l) return null; const links = tip.linksOf(file), via = isSuite(file) ? [...links].filter(isSuite) : [];
    const x = l.find((e) => e.file === file || links.has(e.file) || via.some((g) => tip.linksOf(g).has(e.file))); if (!x) return null;
    return { x, why: OWN.has(name) ? 'own' : another(name, file) ? 'two' : x.level < 2 ? 'times' : null };
  };
  const nameOf = (call) => { let c = bare(call.callee); if (c.type === 'MemberExpression' && /^(?:call|apply)$/.test(memberKey(c) || '')) c = bare(c.object); return c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' ? memberKey(c) : null; };
  function soft(call, file) { const name = nameOf(call), got = name && byItsName(name, file); return got ? (got.why === null ? 2 : got.why === 'times' ? 1 : 0) : 0; }
  const whose = (call, file) => {
    const name = nameOf(call); if (!name) return null; let v = tip.valueOf(call.callee, file); if (v && v.mod) v = tip.mainOf(v.mod, 0);
    if (!v) return byName.has(name) ? byItsName(name, file) : null; const l = (v.fn ? [v.fn] : v.fns || []).map((f) => late.get(`${v.file}|${f.start}`)), x = l.find(Boolean); if (!x) return null;
    return { x, why: l.some((e) => !e) ? 'two' : l.some((e) => e.level < 2) ? 'times' : null };
  };
  /** how a function of the tip answered at the base; null: it did not stand there */
  const before = (f, x, src) => {
    if (!moved.has(f)) return base.levelOf(f, x.fn, none); const b = was(f) ? base.rec(f) : null, l = b ? b.fns.filter((y) => y.name === x.name && y.owner === x.owner) : [], words = wordsOf(x.fn, src);
    const y = l.find((o) => wordsOf(o.fn, b.src) === words) || l[0]; return y ? base.levelOf(f, y.fn, none) : null;
  };
  const handsOn = (f, called) => {
    const r = recOf(f), out = []; if (!r) return out; const re = asked(new Set([...called, ...alias, ...r.renamed.filter(([, k]) => called.has(k) || alias.has(k)).map(([n]) => n)]));
    for (const x of r.fns) {
      const { name, fn } = x; if (fn.async || late.has(`${f}|${fn.start}`) || !re.test(r.src.slice(fn.start, fn.end))) continue;
      const level = tip.levelOf(f, fn, soft); if (!level) continue; const old = before(f, x, r.src); if (level <= (old || 0)) continue;
      const w = r.calls.filter((c) => c.start >= fn.start && c.end <= fn.end).map((c) => whose(c, f)).find(Boolean); if (w || old !== null) out.push([{ file: f, name, by: w ? w.x.name : null, level }, fn.start]);
    }
    return out;
  };
  // a text worth a parse: it spells the file that has one of the names (its own counts), or one that gives that file's exports on, and calls one of them
  const givers = new Map(), givesOn = (b, s) => {
    const key = `${b}|${[...s]}`; if (givers.has(key)) return givers.get(key); const n = anyOf(s);
    const whole = new RegExp(`(?:exports\\s*=\\s*|\\.\\.\\.)require\\(\\s*['"\`][^'"\`\\n]*\\b${esc(b)}(?:\\.\\w+|/index[.\\w]*)?['"\`]|\\bexport\\b[^;]{0,3000}?\\bfrom\\s*['"][^'"\\n]*\\b${esc(b)}\\.\\w+['"]`), some = new RegExp(`exports\\s*=\\s*(?:Object\\.freeze\\(\\s*)?\\{[^}]{0,6000}?${n}\\s*[,}]|exports\\.${n}\\s*=`);
    const l = names.filter((f) => { const t = isTest(f) ? '' : now(f); return t.includes(b) && baseOf(f) !== b && (whole.test(t) || some.test(t)); }); givers.set(key, l); return l;
  };
  /** { rows: …, given as lines }: `export { rows as lines }`, `exports = { lines: rows }` in the file itself or in one that gives it on */
  const givenAs = (s, files) => { const n = anyOf(s), re = new RegExp(`${n}\\s+as\\s+([\\w$]+)|(?<![\\w$])([\\w$]+)\\s*:\\s*${n}\\s*[,}]`, 'g'), got = new Set(); for (const f of files) for (const m of now(f).matchAll(re)) { const as = m[1] || m[2]; if (as !== 'default' && !s.has(as)) got.add(as); } return got; };
  const doorsOf = (l) => {
    const m = new Map(); for (const x of l) { const b = baseOf(x.file), d = m.get(b) || { s: new Set(), files: new Set() }; d.s.add(x.name); d.files.add(x.file); m.set(b, d); }
    return [...m].map(([b, { s, files }]) => { const g = givesOn(b, s), too = givenAs(s, [...files, ...g]), all = new Set([...s, ...too]); for (const n of too) alias.add(n); return { b, by: [b, ...g.map(baseOf)], re: spelt(all), wide: spelt([...all].filter((n) => !OWN.has(n)).concat('\u0000')) }; });
  };
  const near = (f, text, doors) => doors.filter((d) => (d.by.some((b) => text.includes(b)) || baseOf(f) === d.b) && d.re.test(text));
  // (2) who hands it on: the product, and the scripts others import
  let fresh = [...late.values()]; const spread = names.filter((f) => !isTest(f));
  for (let step = 0; step < 3 && fresh.length; step++) {
    const doors = doorsOf(fresh), called = new Set(fresh.map((x) => x.name)), got = []; tip.anew(); others.clear();
    for (const f of spread) if (near(f, now(f), doors).length) got.push(...handsOn(f, called));
    for (const [x, start] of got) add(x, start); fresh = got.map(([x]) => x);
  }
  // (3) each call
  const calledIn = (f) => { const s = new Set(byName.keys()); for (const [k, x] of late) if (k.startsWith(`${f}|`)) s.add(x.name); return s; };
  tip.anew(); others.clear(); const red = [], eye = [], doors = doorsOf(late.values()); for (const d of doors) d.libs = spread.filter((f) => isSuite(f) && now(f).includes(d.b)).map(baseOf);
  for (const f of names) {
    const text = now(f), its = inside.get(f) || []; if (!text || (!its.length && !near(f, text, doors).length && !(isSuite(f) && doors.some((d) => d.libs.some((b) => text.includes(b)) && d.wide.test(text))))) continue;
    const r = recOf(f); if (!r) continue; const mine = its.map(([x, start]) => { late.set(`${f}|${start}`, x); return start; });
    if (isTest(f)) for (let k = 0; k < 3; k++) { tip.anew(); const got = handsOn(f, calledIn(f)); if (!got.length) break; for (const [x, start] of got) { late.set(`${f}|${start}`, x); mine.push(start); } }   // a suite's own helpers
    const called = calledIn(f);
    const lineAt = (i) => text.slice(0, i).split('\n').length, lineText = (i) => text.slice(text.lastIndexOf('\n', i) + 1, (text.indexOf('\n', i) + 1 || text.length + 1) - 1);
    for (const c of r.calls) {
      const name = nameOf(c), o = bare(c.callee), known = called.has(name) || alias.has(name), b = name && !known && o.type === 'Identifier' ? bindingOf(o, name) : null; if (!name || !(known || (b && (called.has(b.key) || alias.has(b.key))))) continue; let u = useOf(c, isSuite(f)), at = c.end - 1, kind = u.red;
      if (u.waited) continue; if (u.kept) { const k = keptRead(u.kept, u.at, isSuite(f), r.idents); if (!k) continue; kind = `kept in «${u.as}», read as ${k.red}`; at = k.n.end - 1; u = k; } if (!u.red) continue;
      const w = whose(c, f); if (!w || KEPT.test(lineText(c.end - 1)) || KEPT.test(lineText(at))) continue;
      (w.why ? eye : red).push({ file: f, line: lineAt(c.end - 1), name, kind, of: w.x.file, by: w.x.by, why: w.why });
    }
    for (const s of mine) late.delete(`${f}|${s}`); if (isTest(f)) tip.drop(f);   // a suite is read once
  }
  return { late: [...late.values(), ...[...inside.values()].flat().map(([x]) => x)], red, eye, dumb: [...dumb] };
}
