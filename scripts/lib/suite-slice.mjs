// ONE CHECK OF A SUITE, READ WITHOUT RUNNING THE SUITE (主开发 r15196, lane bl-tests-a, 2026-12-22): the engine under scripts/tip-check.mjs.
//
// Most census tables and their judges live INSIDE their suites, as plain declarations; a second copy of one would drift. So nothing is
// copied and nothing is moved: a check is named by its own WORDS, and this module cuts out of the suite
//   · the one statement that says those words,
//   · every declaration it needs, outward through the blocks around it (a loop's or an if's header kept, a section's callback read as a
//     block), and every plain statement before it that fills a needed name (a push, a set, an assignment) and holds no check itself,
//   · and, of each script it imports, only the declarations behind the names it uses — by the same cut,
// and runs that slice in a READ-ONLY WORLD: fs answers reads, git answers questions (GIT_ASKS), everything else — a write, a child, a
// signal, a port, a timer's wait — is REFUSED, and a refusal is kept: a check that met one has NO reading, whatever it printed.
// What the check prints is the suite's own line, ✓ or ✗, with its own list.
// What a function of the suite fills is followed through its name, so a list filled by a call is filled here too.
// LIMITS, said: a name filled through an object that carries it (a method of a class, a callback kept in a map) is not seen as filled; a name
// no statement of the suite binds (a global) is taken from this process. A slice that cuts too much fails to stand (a ReferenceError): no
// reading, by name.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { EventEmitter } from 'node:events';
import vm from 'node:vm';
import { createRequire, isBuiltin, builtinModules } from 'node:module';
import { spawnSync } from 'node:child_process';
import { format } from 'node:util';
import { gitEnvFrom } from '../git-env.mjs';

const require = createRequire(import.meta.url);
const acorn = require('acorn');
const OPTS = { ecmaVersion: 'latest', sourceType: 'module', allowHashBang: true, allowAwaitOutsideFunction: true };

/** The git questions the world answers (each reads; none writes a repository). */
export const GIT_ASKS = Object.freeze(['ls-files', 'ls-tree', 'grep', 'show', 'cat-file', 'rev-parse', 'rev-list', 'merge-base', 'log', 'diff']);
/** The fs calls the world answers. */
export const FS_READS = Object.freeze(['readFileSync', 'existsSync', 'statSync', 'lstatSync', 'readdirSync', 'realpathSync', 'readlinkSync']);
const INTO_A_NAME = new Set(['mkdirSync', 'writeFileSync', 'appendFileSync', 'renameSync', 'rmSync', 'unlinkSync', 'chmodSync', 'utimesSync']);
/** The builtins handed as they are: no file, no child, no socket behind them. */
const PLAIN = new Set(['path', 'url', 'util', 'crypto', 'assert', 'assert/strict', 'buffer', 'perf_hooks', 'string_decoder', 'events', 'querystring', 'async_hooks']);
/** A statement that is itself a check, or a suite's close: never taken into another check's slice. (A suite's own check function under
 *  another name — ck, eq, okP — is known by what it does: checksOf.) */
const CHECKS = new Set(['ok', 'check', 'report', 'section', 'gate']);
const FILLS = new Set(['push', 'unshift', 'splice', 'set', 'add', 'delete', 'clear', 'sort', 'reverse', 'fill']);

export class Refused extends Error { constructor(what) { super(`refused: ${what}`); this.name = 'Refused'; } }
class Spoken extends Error { }

// ── names ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const SKIP = new Set(['type', 'start', 'end', 'loc', 'range', 'raw', 'regex', 'value', 'sourceType']);
const anyKids = (n) => { const out = []; for (const k in n) { if (SKIP.has(k) && !(k === 'value' && n[k] && n[k].type)) continue; const v = n[k]; if (Array.isArray(v)) { for (const c of v) if (c && typeof c.type === 'string') out.push(c); } else if (v && typeof v.type === 'string') out.push(v); } return out; };
/** Where each kind of node keeps its children (a third of a small reading was the walk's asking every key of every node); a kind that is not here is asked whole. */
const KIDS = Object.assign(Object.create(null), Object.fromEntries(Object.entries({
  Program: 'body', ExpressionStatement: 'expression', BlockStatement: 'body', StaticBlock: 'body', IfStatement: 'test consequent alternate', LabeledStatement: 'label body', ReturnStatement: 'argument', ThrowStatement: 'argument', BreakStatement: 'label', ContinueStatement: 'label',
  SwitchStatement: 'discriminant cases', SwitchCase: 'test consequent', TryStatement: 'block handler finalizer', CatchClause: 'param body', WhileStatement: 'test body', DoWhileStatement: 'body test', ForStatement: 'init test update body', ForInStatement: 'left right body', ForOfStatement: 'left right body', EmptyStatement: '',
  FunctionDeclaration: 'id params body', FunctionExpression: 'id params body', ArrowFunctionExpression: 'params body', VariableDeclaration: 'declarations', VariableDeclarator: 'id init', ClassDeclaration: 'id superClass body', ClassExpression: 'id superClass body', ClassBody: 'body', MethodDefinition: 'key value', PropertyDefinition: 'key value',
  Identifier: '', PrivateIdentifier: '', Literal: '', ThisExpression: '', Super: '', TemplateElement: '', MetaProperty: 'meta property', ArrayExpression: 'elements', ObjectExpression: 'properties', Property: 'key value', UnaryExpression: 'argument', UpdateExpression: 'argument', AwaitExpression: 'argument', YieldExpression: 'argument', SpreadElement: 'argument', RestElement: 'argument',
  BinaryExpression: 'left right', LogicalExpression: 'left right', AssignmentExpression: 'left right', AssignmentPattern: 'left right', ConditionalExpression: 'test consequent alternate', CallExpression: 'callee arguments', NewExpression: 'callee arguments', MemberExpression: 'object property', ChainExpression: 'expression', SequenceExpression: 'expressions', TemplateLiteral: 'quasis expressions', TaggedTemplateExpression: 'tag quasi',
  ObjectPattern: 'properties', ArrayPattern: 'elements', ImportExpression: 'source options',
}).map(([k, v]) => [k, v ? v.split(' ') : []])));
const kids = (n) => {
  const keys = KIDS[n.type]; if (!keys) return anyKids(n);
  const out = []; for (const k of keys) { const v = n[k]; if (!v) continue; if (Array.isArray(v)) { for (const c of v) if (c) out.push(c); } else out.push(v); } return out;
};
const FN = /^(?:Function(?:Declaration|Expression)|ArrowFunctionExpression)$/;
/** The names a pattern binds. */
export function boundBy(p, out = []) {
  if (!p) return out;
  if (p.type === 'Identifier') out.push(p.name);
  else if (p.type === 'ObjectPattern') for (const q of p.properties) boundBy(q.type === 'RestElement' ? q.argument : q.value, out);
  else if (p.type === 'ArrayPattern') for (const q of p.elements) boundBy(q, out);
  else if (p.type === 'AssignmentPattern') boundBy(p.left, out);
  else if (p.type === 'RestElement') boundBy(p.argument, out);
  return out;
}
const declOf = (s) => (s.type === 'ExportNamedDeclaration' || s.type === 'ExportDefaultDeclaration') && s.declaration ? s.declaration : s;
/** The names a statement binds in the body it stands in. */
export function bindsOf(st) {
  const s = declOf(st);
  if (s.type === 'VariableDeclaration') return s.declarations.flatMap((d) => boundBy(d.id));
  if (s.type === 'FunctionDeclaration' || s.type === 'ClassDeclaration') return s.id ? [s.id.name] : [];
  if (s.type === 'ImportDeclaration') return s.specifiers.map((x) => x.local.name);
  return [];
}
const varsIn = (n, out = []) => { for (const c of kids(n)) { if (c.type === 'VariableDeclaration' && c.kind === 'var') out.push(...bindsOf(c)); if (!FN.test(c.type)) varsIn(c, out); } return out; };
const FREE = new WeakMap();
const NAMELESS = new Set(['BreakStatement', 'ContinueStatement', 'ImportDeclaration', 'MetaProperty']);
/** The names a node reads or writes and does not bind itself (kept for the nodes asked, never for each node under them). */
export function freeOf(n) {
  if (!n) return new Set();
  let out = FREE.get(n); if (!out) { freeInto(n, out = new Set()); FREE.set(n, out); }
  return out;
}
function freeInto(n, out) {
  if (n.type === 'Identifier') { out.add(n.name); return; }
  if (NAMELESS.has(n.type)) return;
  if (n.type === 'MemberExpression') { freeInto(n.object, out); if (n.computed) freeInto(n.property, out); return; }
  if (n.type === 'Property' || n.type === 'MethodDefinition' || n.type === 'PropertyDefinition') { if (n.computed) freeInto(n.key, out); if (n.value) freeInto(n.value, out); return; }
  if (n.type === 'LabeledStatement') { freeInto(n.body, out); return; }
  if (n.type === 'ExportSpecifier') { freeInto(n.local, out); return; }
  let own = null;
  if (FN.test(n.type)) own = [...n.params.flatMap((p) => boundBy(p)), ...varsIn(n), 'arguments', ...(n.type === 'FunctionExpression' && n.id ? [n.id.name] : [])];
  else if (n.type === 'BlockStatement' || n.type === 'StaticBlock') own = n.body.flatMap(bindsOf);
  else if (n.type === 'SwitchStatement') own = n.cases.flatMap((c) => c.consequent.flatMap(bindsOf));
  else if (n.type === 'CatchClause') own = boundBy(n.param);
  else if (/^For/.test(n.type)) { const l = n.init || n.left; if (l && l.type === 'VariableDeclaration') own = bindsOf(l); }
  if (!own || !own.length) { for (const c of kids(n)) freeInto(c, out); return; }
  const inside = new Set(); for (const c of kids(n)) freeInto(c, inside);
  for (const v of own) inside.delete(v);
  for (const v of inside) out.add(v);
}
const rootOf = (n) => { while (n && (n.type === 'MemberExpression' || n.type === 'ChainExpression' || n.type === 'CallExpression')) n = n.type === 'MemberExpression' ? n.object : n.type === 'CallExpression' ? n.callee : n.expression; return n && n.type === 'Identifier' ? n.name : null; };
const FILL = new WeakMap();
/** What a plain statement fills, and the functions it calls by name. */
function fillsOf(st) {
  const had = FILL.get(st); if (had) return had;
  const names = new Set(), calls = new Set();
  (function go(n) {
    if (n.type === 'AssignmentExpression') for (const x of n.left.type === 'MemberExpression' ? [rootOf(n.left)] : boundBy(n.left)) names.add(x);
    if (n.type === 'UpdateExpression' || (n.type === 'UnaryExpression' && n.operator === 'delete' && n.argument.type === 'MemberExpression')) names.add(rootOf(n.argument));
    if (n.type === 'CallExpression') {
      const c = n.callee;
      if (c.type === 'Identifier') calls.add(c.name);
      if (c.type === 'MemberExpression' && !c.computed && FILLS.has(c.property.name)) names.add(rootOf(c.object));
      if (c.type === 'MemberExpression' && c.object.type === 'Identifier' && c.object.name === 'Object' && /^(?:assign|define)/.test(c.property.name) && n.arguments[0]) names.add(rootOf(n.arguments[0]));
    }
    for (const k of kids(n)) go(k);
  })(st);
  const r = { names, calls }; FILL.set(st, r); return r;
}

const isFn = (n) => !!n && FN.test(n.type);
/** The function each name of a body is bound to (a declaration, or a const holding one). */
const FNS = new WeakMap();
function fnsOf(body) { let m = FNS.get(body); if (m) return m; m = new Map(); for (const st of bodyOf(body)) { const s = declOf(st); if (s.type === 'FunctionDeclaration' && s.id) m.set(s.id.name, s); else if (s.type === 'VariableDeclaration') for (const d of s.declarations) if (d.id.type === 'Identifier' && isFn(d.init)) m.set(d.id.name, d.init); } FNS.set(body, m); return m; }
const SAYS = new WeakMap(), marks = (n) => (n.type === 'Literal' && typeof n.value === 'string' ? /[✓✗]/.test(n.value) : n.type === 'TemplateElement' ? /[✓✗]/.test(n.value.cooked) : kids(n).some(marks));
/** The names of a suite's check functions: the usual ones, each function of its own that prints ✓ or ✗, and each that begins with a call of one. */
function checksOf(ast) {
  let out = SAYS.get(ast); if (out) return out;
  SAYS.set(ast, out = new Set(CHECKS)); if (ast.type !== 'Program') return out;
  const own = []; (function go(n) { if (n.type === 'FunctionDeclaration' && n.id) own.push([n.id.name, n]); else if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && isFn(n.init)) own.push([n.id.name, n.init]); for (const k of kids(n)) go(k); })(ast);
  for (const [n, f] of own) if (marks(f)) out.add(n);
  const first = (f) => { const b = f.body.type === 'BlockStatement' ? f.body.body[0] && f.body.body[0].expression : f.body; return b && b.type === 'CallExpression' && b.callee.type === 'Identifier' ? b.callee.name : null; };
  for (const [n, f] of own) if (out.has(first(f))) out.add(n);
  return out;
}
const isCheck = (st, checks) => [...fillsOf(st).calls].some((n) => checks.has(n));
/** The names a node fills, itself or through the functions it names (`chain`: the bodies it stands in, inmost first). What a check function
 *  fills is its own count: a statement that calls one through another function (a planted copy judged red) fills nothing by that. */
function effectsOf(node, chain, seen = new Set()) {
  const free = freeOf(node), out = new Set([...fillsOf(node).names].filter((x) => x && free.has(x)));
  const checks = checksOf(chain.at(-1));
  for (const name of free) { if (checks.has(name)) continue; let f = null; for (const b of chain) { f = fnsOf(b).get(name); if (f) break; } if (!f || seen.has(f) || f === node) continue; seen.add(f); for (const x of effectsOf(f, chain, seen)) out.add(x); }
  return out;
}

// ── the cut ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const bodyOf = (n) => (n.type === 'Program' || n.type === 'BlockStatement' || n.type === 'StaticBlock' ? n.body : null);
/** The chains [Program … statement] of every check that says one of `words`. */
export function checksSaying(ast, words) {
  const out = new Map(words.map((w) => [w, null])), up = [], checks = checksOf(ast);
  (function go(n) {
    up.push(n);
    const text = n.type === 'Literal' && typeof n.value === 'string' ? n.value : n.type === 'TemplateElement' ? n.value.cooked : null;
    if (text) for (const w of words) if (!out.get(w) && text.includes(w)) {
      let k = up.length - 1; while (k > 0 && !(up[k].type === 'CallExpression' && up[k].callee.type === 'Identifier' && checks.has(up[k].callee.name) && up[k].callee.name !== 'section')) k--;
      if (k > 0) { while (k > 0 && !/Statement$/.test(up[k].type)) k--; if (k > 0) out.set(w, up.slice(0, k + 1)); }
    }
    for (const c of kids(n)) go(c);
    up.pop();
  })(ast);
  return out;
}
/** The text of the slice that holds the wanted chains (or, for a module, the wanted names) — the kept statements of each body, in order. */
export function cut(src, ast, { chains = [], names = [], told = false } = {}) {
  const keep = new Map();                    // a body's node → its kept statements (a declaration: the kept declarators)
  const need = new Map();                    // a body's node → the names looked for in it
  const bodies = [];                         // every body on a chain, outermost first
  const inner = new Map();                   // a statement on a chain → true (its header is kept, its body cut)
  const ask = (body, set) => { const n = need.get(body); let grew = false; for (const x of set) if (!n.has(x)) { n.add(x); grew = true; } return grew; };
  const open = (n) => { if (!keep.has(n)) { keep.set(n, new Map()); need.set(n, new Set()); bodies.push(n); } };
  open(ast); ask(ast, names);
  const outer = new Map();
  for (const all of chains) {
    // a loop or an if whose body has no braces is ONE statement: the chain ends at it, and it is kept whole
    const bare = all.findIndex((n, i) => i > 0 && i < all.length - 1 && !bodyOf(all[i + 1]) && (/^(?:For|While)/.test(n.type) || (n.type === 'IfStatement' && all[i + 1].type !== 'IfStatement')));
    const ch = bare < 0 ? all : all.slice(0, bare + 1); let last = ast;
    for (let i = 1; i < ch.length; i++) {
      const n = ch[i];
      if (bodyOf(n)) { open(n); outer.set(n, last); last = n; }
      if (i === ch.length - 1) { keep.get(last).set(n, true); for (const b of chainBodies(last, outer)) ask(b, freeOf(n)); const more = tailOf(n, last); if (more) { keep.get(last).set(more, true); for (const b of chainBodies(last, outer)) ask(b, freeOf(more)); } }
      else if (/Statement$/.test(n.type) && !bodyOf(n)) { inner.set(n, true); keep.get(last).set(n, 'inner'); for (const h of headsOf(n)) for (const b of chainBodies(last, outer)) ask(b, freeOf(h)); }
    }
    // a body reached through an expression (a section's callback): the statement that holds it is kept as the block alone
  }
  const until = new Map(bodies.map((b) => [b, Math.max(-1, ...[...keep.get(b).keys()].map((s) => s.end), ...[...outer].filter(([, o]) => o === b).map(([k]) => k.end))]));
  const before = (st, b) => until.get(b) < 0 || st.start < until.get(b);
  const memo = new Map(), checks = checksOf(ast);
  const fills = (n, up, b) => { let e = memo.get(n); if (!e) memo.set(n, e = [...effectsOf(n, up)]); return e.some((x) => up.some((u) => need.get(u).has(x) && ownOf(u).has(x))); };
  const owns = new Map(), ownOf = (b) => { let o = owns.get(b); if (!o) owns.set(b, o = new Set(bodyOf(b).filter((st) => !(st.type === 'ImportDeclaration' && isBuiltin(st.source.value))).flatMap(bindsOf))); return o; };   // a builtin is no table: what is put on it is a fault the suite injects
  // a `var` of another block of the suite is the suite's own name: that block is opened for it, and what fills it there is kept
  const hoisted = () => { let grew = false; for (const x of need.get(ast)) if (!ownOf(ast).has(x)) for (const st of ast.body) if (st.type === 'BlockStatement' && st.body.some((d) => d.type === 'VariableDeclaration' && d.kind === 'var' && bindsOf(d).includes(x))) { if (!keep.has(st)) { open(st); outer.set(st, ast); } until.set(st, Infinity); ownOf(ast).add(x); ask(st, [x]); grew = true; } return grew; };
  for (let grew = true; grew;) {
    grew = hoisted();
    for (const b of bodies) {
      const N = need.get(b), K = keep.get(b), up = chainBodies(b, outer);
      for (const st of bodyOf(b)) {
        const s = declOf(st);
        if (s.type === 'VariableDeclaration') {
          for (const d of s.declarations) { if (!boundBy(d.id).some((x) => N.has(x)) && !(before(st, b) && d.init && !isFn(d.init) && fills(d.init, up, b))) continue; const had = K.get(st) || new Set(); if (had === true || had.has(d)) continue; had.add(d); K.set(st, had); grew = true; for (const u of up) ask(u, freeOf(d.init)); for (const u of up) ask(u, freeOf(d.id)); }
        } else if (s.type === 'FunctionDeclaration' || s.type === 'ClassDeclaration') {
          if (!K.has(st) && s.id && N.has(s.id.name)) { K.set(st, true); grew = true; for (const u of up) ask(u, freeOf(s)); }
        } else if (s.type === 'ImportDeclaration') {
          if (!K.has(st) && bindsOf(s).some((x) => N.has(x))) { K.set(st, true); grew = true; }
        } else if ((!K.has(st) || K.get(st) === 'skip') && !/^Export|^(?:Return|Throw)Statement$/.test(s.type)) {
          const fits = before(st, b) && fills(st, up, b), into = fits && isCheck(st, checks) ? innerOf(st) : null;
          if (fits && !isCheck(st, checks)) { K.set(st, true); grew = true; for (const u of up) ask(u, freeOf(st)); }
          // a loop that fills the table and says checks of its own on the way: opened, so its fills are kept and its checks are not
          else if (into && !keep.has(into)) { open(into); outer.set(into, b); until.set(into, Infinity); grew = true; for (const h of headsOf(st)) for (const u of up) ask(u, freeOf(h)); }
          // «if (…) continue;» in a kept loop: what the suite skips, the slice skips
          else if (!K.has(st) && skipsBy(st)) { K.set(st, 'skip'); grew = true; for (const u of up) ask(u, freeOf(st.test)); }
        }
      }
    }
  }
  const nested = (b) => [...outer].filter(([, o]) => o === b).map(([k]) => k).sort((x, y) => x.start - y.start);
  const emit = (b) => {
    const parts = [], K = keep.get(b), subs = nested(b);
    for (const st of bodyOf(b)) {
      const k = K.get(st), sub = subs.filter((x) => x.start >= st.start && x.end <= st.end);
      if (k === 'inner' || (!k && sub.length)) { parts.push(headed(st, sub)); continue; }
      if (!k) continue;
      if (k === 'skip') { parts.push(`if (${src.slice(st.test.start, st.test.end)}) ${skipsBy(st)};`); continue; }
      const s = declOf(st);
      if (s.type === 'ImportDeclaration') continue;
      if (s.type === 'VariableDeclaration' && k !== true) parts.push(`${s.kind} ${s.declarations.filter((d) => k.has(d)).map((d) => src.slice(d.start, d.end)).join(', ')};`);
      else parts.push(src.slice(s.start, s.end));
    }
    // what the body came to hold, handed out at its end (the two views below are compared by it)
    if (told) { const held = [...K.entries()].flatMap(([st, k]) => (k instanceof Set ? [...k].filter((d) => !isFn(d.init)).flatMap((d) => boundBy(d.id)) : [])); if (held.length) parts.push(`__told_({ ${held.join(', ')} });`); }
    return parts.join('\n');
  };
  // a statement on a chain: a loop, an if keep their headers; anything else (a try, a call that takes a callback) is its block alone
  const headed = (st, sub) => {
    const inside = sub.map((x) => `{\n${emit(x)}\n}`).join('\n');
    const direct = sub.length === 1 && (st.body === sub[0] || st.consequent === sub[0] || st.alternate === sub[0]);
    if (direct && /^(?:For|While)/.test(st.type)) return src.slice(st.start, sub[0].start) + inside;
    if (direct && st.type === 'IfStatement') return `if (${st.alternate === sub[0] ? '!' : ''}(${src.slice(st.test.start, st.test.end)})) ${inside}`;
    return inside;
  };
  const imports = [...keep.get(ast).keys()].filter((s) => s.type === 'ImportDeclaration').map((s) => ({ spec: s.source.value, names: s.specifiers.filter((x) => need.get(ast).has(x.local.name)).map((x) => ({ local: x.local.name, from: x.type === 'ImportSpecifier' ? x.imported.name : x.type === 'ImportNamespaceSpecifier' ? '*' : 'default' })) }));
  return { text: emit(ast), imports };
}
/** The statement right after a check that says the rest of its list (`sayOver(over)`): a plain call of a function of the suite over names the check reads. */
const tailOf = (n, body) => { const l = bodyOf(body), t = l[l.indexOf(n) + 1], e = t && t.type === 'ExpressionStatement' && t.expression; return e && e.type === 'CallExpression' && e.callee.type === 'Identifier' && /^say/.test(e.callee.name) && e.arguments.length && e.arguments.every((a) => a.type === 'Identifier' && freeOf(n).has(a.name)) ? t : null; };
/** The body of a loop, or of an if without an else, that is written with braces. */
const innerOf = (st) => { const b = /^(?:For|While)/.test(st.type) ? st.body : st.type === 'IfStatement' && !st.alternate ? st.consequent : null; return b && b.type === 'BlockStatement' ? b : null; };
/** «continue» or «break» when that is how an if without an else ends (its loop is the one it stands in), else null. */
const skipsBy = (st) => { if (st.type !== 'IfStatement' || st.alternate) return null; const l = st.consequent.type === 'BlockStatement' ? st.consequent.body.at(-1) : st.consequent; return l && !l.label && l.type === 'ContinueStatement' ? 'continue' : l && !l.label && l.type === 'BreakStatement' ? 'break' : null; };
const chainBodies = (b, outer) => { const out = []; for (let x = b; x; x = outer.get(x)) out.push(x); return out; };
const headsOf = (n) => (n.type === 'IfStatement' ? [n.test] : /^For(?:Of|In)/.test(n.type) ? [n.right, n.left] : n.type === 'ForStatement' ? [n.init, n.test, n.update].filter(Boolean) : n.type === 'WhileStatement' ? [n.test] : []);

// ── the read-only world ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
const TEXTS = new Map(); let textChars = 0;
export const UNSAID = 'no check of the suite says these words';
const SILENT = 'its check did not speak';
const PARSED = new Map();   // a script's text → its one tree, shared by the worlds (its names are read off it once)
const AsyncFunction = Object.getPrototypeOf(async () => { }).constructor;
/** A world over one checkout: `read(rel, words)` → [{ words, said: '✓'|'✗'|null, line, why }] in the order asked.
 *  `view: { only, base }` — a world whose LISTS name the files of `only` alone (every file stays readable by its name), and, with a
 *  `base`, holds those files as they were there; `hide`: the files outside `only` that a rule's fs does not find here (a rule that judges
 *  each file by itself reads the changed ones alone). `told(rel, words)` → what the slice came to hold, as one text (null: it did not stand). */
export function readOnlyWorld(root, { env = process.env, view = null } = {}) {
  const texts = new Map(), asts = new Map(), gits = new Map(), mods = new Map();
  const only = view ? new Set(view.only) : null, base = view && view.base, past = new Map();   // past: a changed file's text at the base (null: not there)
  if (base) for (const f of only) { const g = spawnSync('git', ['show', `${base}:${f}`], { cwd: root, env: gitEnvFrom(env), maxBuffer: 1 << 28 }); past.set(path.join(root, f), g.status === 0 ? g.stdout : null); }
  const missing = (f) => Object.assign(new Error(`ENOENT: no such file or directory, open '${f}'`), { code: 'ENOENT' });
  const dirs = only ? new Set([...only].flatMap((f) => { const out = []; for (let d = path.dirname(f); d !== '.'; d = path.dirname(d)) out.push(d); return out; })) : null;
  const inView = (rel) => !only || only.has(rel) || dirs.has(rel);
  let refusals = [];
  const refuse = (what) => { const e = new Refused(what); refusals.push(what); throw e; };
  const closed = (name) => new Proxy(function () { }, { get: (_, k) => (k === 'then' || typeof k === 'symbol' ? undefined : (...a) => refuse(`${name}.${String(k)}(${a.slice(0, 1).map((x) => String(x).slice(0, 60)).join('')})`)), apply: () => refuse(name), construct: () => refuse(`new ${name}`) });
  const bytesOf = (abs) => { if (past.has(abs)) { const b = past.get(abs); if (b === null) throw missing(abs); return b; } return fs.readFileSync(abs); };
  const handed = new Set();   // the texts a view handed out: held in a list, such a text is what a rule READ, not what it found
  const textOf = (abs) => {   // a file as it is on disk is one text for every world; the texts kept are bounded (a tree's scripts are 126 MB)
    const kept = past.has(abs) ? texts : TEXTS; let t = kept.get(abs); if (t !== undefined) { if (only) handed.add(t); return t; }
    t = bytesOf(abs).toString('utf8'); if (only) handed.add(t); if (kept === texts || (textChars += t.length) < 2e7) kept.set(abs, t); return t;
  };
  const hidden = (abs) => { if (!view || !view.hide) return false; const rel = path.relative(root, abs); return view.hide.test(rel) && !only.has(rel); };
  const onlyAName = (abs) => { const t = os.tmpdir() + path.sep; return abs.startsWith(t) && !fs.existsSync(t + abs.slice(t.length).split(path.sep)[0]); };
  const isText = (enc) => /^utf-?8$/i.test(String(typeof enc === 'object' && enc ? enc.encoding : enc));
  const fsView = new Proxy({}, { get: (_, k) => {
    if (k === 'default') return fsView;
    if (k === 'constants') return fs.constants;
    const at = (p) => path.resolve(root, p instanceof URL ? p.pathname : String(p));
    if (k === 'readFileSync') return (p, enc) => { if (typeof p !== 'number' && hidden(at(p))) throw missing(at(p)); return (typeof p === 'number' ? refuse('fs.readFileSync(a descriptor)') : isText(enc) ? textOf(at(p)) : enc && (typeof enc === 'string' || enc.encoding) ? bytesOf(at(p)).toString(typeof enc === 'string' ? enc : enc.encoding) : bytesOf(at(p))); };
    if (k === 'existsSync') return (p) => (hidden(at(p)) ? false : past.has(at(p)) ? past.get(at(p)) !== null : fs.existsSync(at(p)));
    if (k === 'readdirSync' && only) return (p, o) => { const d = path.relative(root, at(p)), out = fs.readdirSync(at(p), o); if (d.startsWith('..')) return out; const n = (e) => (typeof e === 'string' ? e : e.name); return out.filter((e) => inView(path.posix.join(d, n(e))) && !(past.get(path.join(at(p), n(e))) === null)); };
    if (FS_READS.includes(k)) return (p, ...a) => fs[k](typeof p === 'string' ? at(p) : p, ...a);   // a relative path is this checkout's, wherever this process stands
    // a temp folder of the slice's own is a NAME, never made: what is put into it goes nowhere, what is read from it is not there
    if (k === 'mkdtempSync') return (p) => `${p}xxxxxx`;
    if (INTO_A_NAME.has(k)) return (p, q) => ([p, ...(k === 'renameSync' ? [q] : [])].every((x) => typeof x === 'string' && onlyAName(at(x))) ? undefined : refuse(`fs.${k}(${String(p).slice(0, 80)})`));
    if (typeof k === 'symbol' || k === 'then') return undefined;
    return (...a) => refuse(`fs.${k}(${String(a[0]).slice(0, 80)})`);
  } });
  const gitAsk = (args, opts = {}) => {
    let i = 0; while (args[i] === '-C' || args[i] === '-c' || /^--(?:no-pager|literal-pathspecs)$/.test(args[i])) i += args[i].startsWith('--') ? 1 : 2;
    if (!GIT_ASKS.includes(args[i])) refuse(`git ${args[i]}`);
    const key = JSON.stringify([args, opts.cwd || '', opts.input || '']);
    let r = gits.get(key);
    if (!r) {
      let a = args; const listing = args[i] === 'ls-files' || args[i] === 'ls-tree', grep = args[i] === 'grep';
      if (base && grep) { const e = args.indexOf('--'); a = e < 0 ? [...args, base] : [...args.slice(0, e), base, ...args.slice(e)]; }
      r = spawnSync('git', a, { cwd: opts.cwd || root, input: opts.input, env: gitEnvFrom(env), maxBuffer: 1 << 29 });
      if (only && (listing || grep)) {   // a list names the view's files alone
        const nul = args.includes('-z') || args.includes('--null'), sep = listing && nul ? '\0' : '\n', of = (l) => (listing ? l.replace(/^.*\t/, '') : l.split(nul ? '\0' : ':')[0]);
        const rows = String(r.stdout).split(sep).filter(Boolean).map((l) => (base && grep && l.startsWith(`${base}:`) ? l.slice(base.length + 1) : l)).filter((l) => only.has(of(l)) && past.get(path.join(root, of(l))) !== null);
        r = { ...r, stdout: Buffer.from(rows.length ? rows.join(sep) + sep : ''), status: grep && r.status === 0 && !rows.length ? 1 : r.status };
      }
      gits.set(key, r);
    }
    const enc = opts.encoding && opts.encoding !== 'buffer' ? 'utf8' : null, as = (b) => (enc ? String(b) : b);
    return { status: r.status, signal: r.signal, error: r.error, stdout: as(r.stdout), stderr: as(r.stderr) };   // no pid: two readings of one tree are the same reading
  };
  const cpView = new Proxy({}, { get: (_, k) => {
    if (k === 'default') return cpView;
    if (k === 'spawnSync') return (f, a, o) => (f === 'git' ? gitAsk(a, o) : refuse(`spawnSync ${path.basename(String(f))}`));
    if (k === 'execFileSync') return (f, a, o) => { if (f !== 'git') refuse(`execFileSync ${path.basename(String(f))}`); const r = gitAsk(a, o); if (r.status !== 0) throw Object.assign(new Error(`git ${a.join(' ').slice(0, 80)}: exit ${r.status}`), { status: r.status, stdout: r.stdout, stderr: r.stderr }); return r.stdout; };
    if (typeof k === 'symbol' || k === 'then') return undefined;
    return (...a) => refuse(`child_process.${k}(${String(a[0]).slice(0, 60)})`);
  } });
  const acornView = { ...acorn }; acornView.default = acornView;
  const builtin = (spec) => {
    const n = spec.replace(/^node:/, '');
    if (n === 'fs') return fsView; if (n === 'child_process') return cpView;
    if (n === 'module') { const m = { createRequire: (from) => reqAt(path.dirname(String(from instanceof URL ? from.pathname : from).replace(/^file:\/\//, ''))), isBuiltin, builtinModules, syncBuiltinESMExports() { } }; return { ...m, default: m }; }
    if (n === 'os') return { ...require('node:os') };
    if (n === 'worker_threads') return { isMainThread: true, workerData: null, parentPort: null, Worker: WorkerView, threadId: 0 };
    if (PLAIN.has(n)) { const m = require(`node:${n}`); return new Proxy(m, { get: (t, k) => (k === 'default' ? m : t[k]) }); }
    return closed(n);
  };
  // a module of the tree a rule asks for (a PURE table, an engine's names) is read in the SAME world: what it would write, start or open is refused
  const cjs = new Map();
  const fileOf = (dir, spec) => { const to = path.resolve(dir, spec); if (to !== root && !to.startsWith(root + path.sep)) return null; return [to, `${to}.js`, `${to}.json`, `${to}.cjs`, path.join(to, 'index.js')].find((f) => { try { return fs.statSync(f).isFile(); } catch { return false; } }) || null; };
  const reqAt = (dir) => Object.assign((spec) => {
    if (spec === 'acorn' || spec === path.join(root, 'node_modules/acorn')) return acornView; if (spec === 'acorn-walk') return require('acorn-walk'); if (isBuiltin(spec)) return builtin(spec);
    if (!/^(?:\.{1,2}(?:\/|$)|\/)/.test(spec)) return closed(spec);
    const f = fileOf(dir, spec); if (!f) { const e = new Error(`Cannot find module '${spec}'`); e.code = 'MODULE_NOT_FOUND'; throw e; }
    if (/\.json$/.test(f)) return JSON.parse(textOf(f));
    if (/\.mjs$/.test(f)) return refuse(`require ${path.relative(root, f)}`);
    let m = cjs.get(f); if (m) return m.exports;
    cjs.set(f, m = { exports: {}, id: f, filename: f, children: [], paths: [] });
    const rq = reqAt(path.dirname(f)); rq.main = null;
    vm.compileFunction(textOf(f).replace(/^#!.*/, ''), ['module', 'exports', 'require', '__filename', '__dirname', 'process', 'console', 'setInterval', 'fetch'], { filename: f }).call(m.exports, m, m.exports, rq, f, path.dirname(f), processView, quiet, () => refuse('setInterval'), () => refuse('fetch'));
    return m.exports;
  }, { resolve: (s) => fileOf(dir, s) || (isBuiltin(s) ? s : refuse(`require.resolve ${s}`)), cache: {} });
  // `import(…)` and `import.meta` in the names this world hands (the same length, by the parse: never a word inside a text or a pattern)
  const codes = new Map();
  const codeOf = (rel) => { let c = codes.get(rel); if (c === undefined) { c = textOf(path.join(root, rel)); const at = []; (function go(n) { if (n.type === 'ImportExpression') at.push([n.start, '__dyn_']); else if (n.type === 'MetaProperty') at.push([n.start, '__meta_____']); for (const k of kids(n)) go(k); })(astOf(rel)); for (const [i, w] of at) c = c.slice(0, i) + w + c.slice(i + w.length); codes.set(rel, c); } return c; };
  const astOf = (rel) => { let a = asts.get(rel); if (!a) { const t = textOf(path.join(root, rel)); a = PARSED.get(t); if (!a) PARSED.set(t, a = acorn.parse(t, OPTS)); asts.set(rel, a); } return a; };
  const say = { out: null }, tell = { out: null };
  // the two views stand on one clock: a time of the run is no thing the diff moved
  const DateView = only ? new Proxy(Date, { get: (t, k) => (k === 'now' ? () => 1.7e12 : t[k]), construct: (t, a) => new t(...(a.length ? a : [1.7e12])) }) : Date;
  const line = (...a) => { const t = format(...a); if (say.out) say.out(t); };
  const quiet = { log() { }, error() { }, warn() { }, info() { }, debug() { } };   // what a product module says while it is read is no check's line
  const consoleView = { log: line, error: line, warn: line, info: line, debug: line };
  const processView = { argv: [process.argv[0], ''], execArgv: [], env: { ...env, HOME: path.join(os.tmpdir(), 'vs-no-home') }, platform: process.platform, version: process.version, versions: process.versions, arch: process.arch, pid: process.pid, execPath: process.execPath, exitCode: 0,
    cwd: () => root, on() { return this; }, once() { return this; }, off() { return this; }, emitWarning() { }, uptime: () => process.uptime(), hrtime: process.hrtime, memoryUsage: process.memoryUsage, nextTick: (...a) => process.nextTick(...a), getuid: () => process.getuid?.(), stdout: { write: (t) => { line(String(t).replace(/\n$/, '')); return true; } }, stderr: { write: () => true },
    exit: () => { throw new Spoken(); }, kill: () => refuse('process.kill') };
  const metaOf = (rel) => { const f = path.join(root, rel); return { url: `file://${f}`, filename: f, dirname: path.dirname(f), resolve: (s) => `file://${path.resolve(path.dirname(f), s)}` }; };
  const ofCjs = (m) => (m && typeof m === 'object' ? { ...m, default: m } : { default: m });
  const esm = (rel) => /\.mjs$/.test(rel) || (/\.js$/.test(rel) && /^(?:import|export)\b/m.test(textOf(path.join(root, rel))));   // the page's own modules (src/lib/) are written as modules
  async function importOf(rel, spec, names) {
    if (spec === 'acorn' || spec === 'acorn-walk') return reqAt(root)(spec);
    if (isBuiltin(spec)) return builtin(spec);
    if (!/^\.{1,2}\//.test(spec)) return closed(spec);
    const to = path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec));
    return esm(to) ? moduleOf(to, names) : ofCjs(reqAt(root)(`./${to}`));
  }
  /** The wanted exports of one script, by the cut of what stands behind them. */
  async function moduleOf(rel, names) {
    const key = `${rel}|${[...names].sort().join()}`; if (mods.has(key)) return mods.get(key);
    const p = (async () => {
      const ast = astOf(rel), out = new Map(), from = [];
      for (const s of ast.body) {
        if (s.type === 'ExportNamedDeclaration' && s.source) for (const x of s.specifiers) from.push([x.exported.name, s.source.value, x.local.name]);
        else if (s.type === 'ExportAllDeclaration') from.push([s.exported ? s.exported.name : '*', s.source.value, '*']);
        else if (s.type === 'ExportNamedDeclaration') { for (const n of bindsOf(s)) out.set(n, n); for (const x of s.specifiers) out.set(x.exported.name, x.local.name); }
        else if (s.type === 'ExportDefaultDeclaration' && s.declaration.id) out.set('default', s.declaration.id.name);
      }
      const all = names.has('*'), want = all ? [...out.keys()] : [...names].filter((n) => out.has(n));
      const c = cut(codeOf(rel), ast, { names: want.map((n) => out.get(n)) });
      const got = await runText(rel, `${c.text}\nreturn { ${want.map((n) => `${JSON.stringify(n)}: ${out.get(n)}`).join(', ')} };`, c.imports);
      for (const [n, spec, local] of from) { if (n === '*') Object.assign(got, await importOf(rel, spec, new Set(['*']))); else if (all || names.has(n)) got[n] = (await importOf(rel, spec, new Set([local])))[local]; }
      const plain = ast.body.find((s) => s.type === 'ExportDefaultDeclaration' && !s.declaration.id);   // `export default { … }`: a value with no name
      if (plain && (all || names.has('default'))) { const d = cut(codeOf(rel), ast, { names: [...freeOf(plain.declaration)] }); got.default = await runText(rel, `${d.text}\nreturn (${codeOf(rel).slice(plain.declaration.start, plain.declaration.end)});`, d.imports); }
      for (const n of names) if (n !== '*' && !(n in got)) throw new Error(`${rel} exports no ${n}`);
      return got;
    })();
    mods.set(key, p); return p;
  }
  const dynAt = (rel) => (s) => { const f = String(s).replace(/^file:\/\//, ''); return isBuiltin(f) ? builtin(f) : f.startsWith(root + path.sep) ? (esm(path.relative(root, f)) ? moduleOf(path.relative(root, f), new Set(['*'])) : Promise.resolve().then(() => ofCjs(reqAt(root)(f)))) : importOf(rel, String(s), new Set(['*'])); };
  /** A worker given as a text (eval) is that text run here, in the same world: its messages come back as its thread's would. */
  class WorkerView extends EventEmitter {
    constructor(text, o = {}) {
      super(); if (!o.eval) refuse(`new Worker(${path.basename(String(text))})`);
      const threads = { parentPort: { postMessage: (m) => { setImmediate(() => this.emit('message', m)); } }, workerData: o.workerData, isMainThread: false };
      const t = String(text), at = []; (function go(n) { if (n.type === 'ImportExpression') at.push(n.start); for (const k of kids(n)) go(k); })(acorn.parse(t, { ...OPTS, sourceType: 'script' }));
      let code = t; for (const i of at) code = `${code.slice(0, i)}__dyn_${code.slice(i + 6)}`;
      new AsyncFunction('require', '__dyn_', 'process', 'console', code)((s) => (/^(?:node:)?worker_threads$/.test(s) ? threads : reqAt(root)(s)), dynAt('scripts/worker'), processView, quiet).catch((e) => this.emit('error', e));
    }
    terminate() { return Promise.resolve(0); }
    unref() { } ref() { }
  }
  // the suite reads itself as the program that runs (argv[1]); a script it imports reads that it is not
  const imported = Object.assign(Object.create(processView), { argv: [process.argv[0], ''] });
  async function runText(rel, text, imports, main = false) {
    const args = { console: consoleView, process: main ? processView : imported, Date: DateView, __told_: (o) => { if (tell.out) tell.out(o); }, require: reqAt(path.dirname(path.join(root, rel))), setInterval: () => refuse('setInterval'), fetch: () => refuse('fetch'), __meta_____: metaOf(rel), __dyn_: dynAt(rel) };
    for (const im of imports) { const m = await importOf(rel, im.spec, new Set(im.names.map((x) => x.from))); for (const x of im.names) { const v = x.from === '*' ? m : x.from === 'default' ? (m.default ?? m) : m[x.from]; if (v === undefined) throw new Error(`${im.spec} hands no ${x.from} in this world`); args[x.local] = v; } }
    return new AsyncFunction(...Object.keys(args), `'use strict';\n{\n${text}\n}`)(...Object.values(args));
  }
  /** One suite's checks by their words: the slice of all of them at once; when that one meets a refusal, each on its own (`once`: not even then). */
  async function read(rel, asked, { once = false } = {}) {
    const may = new Set(asked.filter((w) => w.startsWith('?')).map((w) => w.slice(1))), words = asked.map((w) => w.replace(/^\?/, ''));   // «?words»: a line said only when something is stale — its silence, in a slice that stood, is its ✓
    let ast; try { ast = astOf(rel); } catch (e) { return words.map((w) => ({ words: w, said: null, why: e.code === 'ENOENT' ? 'no such suite in this tree' : `the suite is not read: ${e.message}` })); }
    const at = checksSaying(ast, words), stand = words.filter((w) => at.get(w)), got = new Map();
    for (const w of words) if (!at.get(w)) got.set(w, { words: w, said: null, why: UNSAID });
    const round = async (list) => {
      const seen = new Map(); let tail = null; refusals = []; let why = null; processView.argv[1] = path.join(root, rel);
      say.out = (t) => { const m = /^\s*([✓✗])\s/.exec(t); if (!m) { if (tail && t.trim()) tail.more.push(`  ${t.trim()}`); return; } tail = null; for (const w of list) if (t.includes(w)) { const had = seen.get(w); if (!had || (had.said === '✓' && m[1] === '✗')) seen.set(w, { said: m[1], line: t.trim(), more: [] }); else if (m[1] === '✗') had.more.push(t.trim()); if (m[1] === '✗') tail = seen.get(w); } };   // what a red check says after its line (its list, its detail) stands under it
      try { const c = cut(codeOf(rel), ast, { chains: list.map((w) => at.get(w)) }); await runText(rel, c.text, c.imports, true); } catch (e) { why = e instanceof Spoken ? (list.every((w) => seen.has(w)) ? null : `it ends the run before its check (${String(e.stack).split('\n').slice(2, 6).map((x) => x.trim()).join(' < ')})`) : `${e.name}: ${e.message}`; } finally { say.out = null; }
      if (refusals.length) why = `it asks for what the read-only world refuses (${refusals[0]})`;
      return list.map((w) => (seen.has(w) && !why ? { words: w, ...seen.get(w) } : { words: w, said: null, why: why || SILENT }));
    };
    let first = stand.length ? await round(stand) : [];
    if (!once && stand.length > 1 && first.some((x) => !x.said && !may.has(x.words))) { const again = []; for (const w of stand) again.push(...await round([w])); first = again; }
    for (const x of first) got.set(x.words, x);
    return words.map((w) => { const x = got.get(w); return may.has(w) && !x.said && x.why === SILENT ? { words: w, said: '✓', line: '(nothing stale said)' } : x; });
  }
  /** What the slice of these checks came to hold in this world: every list and table it kept, and every line it said — line numbers and
   *  positions put aside, and what is kept by a file's text (a memo). null: the slice did not stand here (its reading needs the whole tree). */
  async function told(rel, words) {
    let ast; try { ast = astOf(rel); } catch { return null; }
    const chains = [...checksSaying(ast, words).values()].filter(Boolean), out = []; if (!chains.length) return null;
    const aside = new Set(['line', 'lines', 'start', 'end', 'loc', 'pos', 'at', 'col', 'column', 'ms', 'spans', 'index', 'offset']), room = 3e7; let size = 0;
    const plain = (t) => t.replace(/(:|#|\bline |\blines )\d+/g, '$1n');
    const seenIn = new WeakSet();
    const text = (o) => JSON.stringify(o, function (k, v) { if (aside.has(k)) return undefined; if (v instanceof Map) return { map: [...v].filter(([a]) => !handed.has(a)).map(([a, b]) => [typeof a === 'object' ? 'o' : a, b]) }; if (v instanceof Set) return { set: [...v] }; if (v instanceof RegExp) return String(v); if (typeof v === 'bigint') return String(v); if (typeof v === 'function') return undefined; if (v && typeof v === 'object') { if (v.constructor && v.constructor.name === 'Node') return `node ${v.type}`; if (seenIn.has(v)) return '…'; seenIn.add(v); } if (typeof v === 'string') return handed.has(v) ? 'a file' : v.length > 200000 ? 'a long text' : plain(v); return v; });
    refusals = []; processView.argv[1] = path.join(root, rel);
    say.out = (t) => out.push(/^\s*✓/.test(t) ? t.replace(/\d+/g, 'n') : plain(t));   // a check that stands in both views: its sentence's numbers are not judged (a red one's are kept)
    tell.out = (o) => { for (const k of Object.keys(o)) { const t = `${k}=${text(o[k])}`; size += t.length; if (size > room) throw new Error('too much to compare'); out.push(t); } };
    try { const c = cut(codeOf(rel), ast, { chains, told: true }); await runText(rel, c.text, c.imports, true); } catch { return null; } finally { say.out = null; tell.out = null; }
    return refusals.length ? null : out.join('\n');
  }
  /** Let go of the trees and the texts read so far (one suite's reading ends before the next begins); `but`: a script whose own tree is kept. */
  const forget = (but) => { const a = asts.get(but), t = a && textOf(path.join(root, but)), c = codes.get(but); asts.clear(); codes.clear(); mods.clear(); cjs.clear(); for (const [k, r] of gits) if (r.stdout && r.stdout.length > 2e6) gits.delete(k); handed.clear(); PARSED.clear(); TEXTS.clear(); textChars = 0; if (a) { PARSED.set(t, a); asts.set(but, a); if (c !== undefined) codes.set(but, c); } };
  return { read, told, forget, moduleOf, textOf, astOf, git: gitAsk, cut: (rel, words) => cut(codeOf(rel), astOf(rel), { chains: words.map((w) => checksSaying(astOf(rel), [w]).get(w)).filter(Boolean) }) };
}
