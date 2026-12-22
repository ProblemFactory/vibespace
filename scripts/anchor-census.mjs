// THE ANCHOR CENSUS (lane bl-tests-a, 主开发 r7466) — PURE: reads a suite's TEXT and judges, without running it and without writing a
// copy, every copy-edit whose anchor and product file it can resolve to literals: the anchor must stand in the tree's product text as
// many times as the call means (once, unless its mode says otherwise), and a chain of edits on one source is judged in its order, each
// on the text the earlier literal edits leave. WHY: the 2.369.429 candidate's first hosted run read seven heavy suites red because a
// unit changed a product line another lane's suite pins by text, and four of them were plain anchors of the copy-edit form — each
// would have been red in any lane's fast gate had something judged the anchors. What it cannot read is COUNTED by family, never
// silent. The structural censuses (scripts/mutant-copy.mjs unanchoredEdits / anchorHelpers: a helper fails BY NAME when its anchor
// moves) stay theirs; this one reads the VALUE: does the anchor stand today.
// THE FORMS IT READS: scripts/scratch.mjs anchored(src, anchor, to, name, { count }) (count n exactly, 'any' = at least once); a
// suite's own editAnchor(text, from, to, file, mode = 'one') ('one' exactly once; 'first' / 'all' / 'join' at least once); any other
// function of a suite whose edit's anchor is its own parameter (a closure over a product text — «mut(from, to, tag)» — or a path
// parameter read inside — «patched(rel, from, to, tag)», «mutant(rel, from, to)»: judged at each call, once); a bare
// .replace(a, b) (once) / .replaceAll(a, b) / .split(a).join(b) (at least once) on a product text; the composite engine text of
// scripts/channels-engine-src.mjs engineSource(repo). A SOURCE is a product file (src/, server.js, data/bin/, public/) read from the
// tree by a path the census resolves: a literal, path.join / path.resolve of the repo root and literals, a template of them, a
// new URL('../src/…', import.meta.url), a const holding one, or a suite's own one-line reader of such a path. A RegExp ANCHOR (主开发
// r9403: a stale control rode the release .436 candidate through it — test-browser-share-model's (h), its regex needle matching nothing
// once its line moved to another file) is judged when it is a LITERAL, or a const bound to one, or a new RegExp of literal words: its
// matches in the product text counted as the suites' own helpers count them (every match, g and y set aside), as the call means —
// anchored by its count, editAnchor by its mode (a g pattern at least once, as the suites' own editAnchor reads it), a bare .replace
// of a non-g pattern at least once. Counted in its family, never judged: a pattern built from values, and a bare edit of a g pattern
// (every match, none allowed — an escape, a comment strip, a require rewrite: a TIDY, whose 0 is its normal state; the text it
// leaves is still read for the chain after it). EDIT ROWS (主开发 r15460 / r15476: a line added to src/server/input-road.js with the words
// of test-answer-road's anchor went by this census, a certain red): a TABLE {file: [[anchor, to], …]} handed to a function that edits,
// and rows [[anchor, to], …] handed to a function that loops over them with an edit — each row judged at its own line, in its order;
// the file's name and the copy helper may come from a module of scripts/ or scripts/lib/. Counted, never judged: a table handed to a
// function in which no edit is read, rows handed to a helper of another module, a row or a list of rows built from values.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { engineSource } from './channels-engine-src.mjs';

const req = createRequire(import.meta.url);
const acorn = req('acorn');
export const PRODUCT = /^(?:src\/|server\.js$|data\/bin\/|public\/)/;
export const UNREAD = Object.freeze({
  anchor: 'a computed anchor (a variable not bound to a literal, a template with a value, a concatenation of values, a member)',
  regexp: 'a RegExp anchor not judged (r9403): one built from values (new RegExp of a word the census cannot read), or a bare edit of a g pattern (every match, none allowed: a tidy — an escape, a strip, a rewrite); a literal pattern is judged',
  source: 'a source that is not a product file read from the tree (a scratch copy, a computed path, a map, a parameter)',
  replacement: 'an edit after a computed replacement in its chain (the text it edits cannot be known)',
  count: 'a computed count or mode',
  guarded: 'an edit under a test of its own anchor that does not stand, or on a text the census cannot read (an absence is its own road; a guard that stands is judged by the call\'s own rule, r7641)',
  parse: 'a suite that does not parse',
  error: 'a census error inside one suite (said with its message)',
});
const OPTS = (sourceType) => ({ ecmaVersion: 'latest', sourceType, allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true });
export function parseSuite(src) { for (const t of ['module', 'script']) { try { return acorn.parse(src, OPTS(t)); } catch { } } return null; }

const FN = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']);
const MODULE_VALUES = new Map();   // «scripts/x.mjs» → its root names' values (r7641 (2)): one read of each module a process
const ROOT_NAMES = Object.freeze(['REPO', 'ROOT']);
const PARAM = Object.freeze({ t: 'param' });
const str = (s) => ({ t: 'str', s });
const isStr = (v) => !!v && v.t === 'str';
const countOf = (s, a) => { let n = 0; for (let i = s.indexOf(a); i !== -1; i = s.indexOf(a, i + a.length)) n++; return n; };
/** 主开发 r9403: a RegExp anchor's value — its pattern and flags (p null: built from values); a pattern this node cannot compile is
 *  built from nothing the census can count (null) */
const reOf = (p, f) => { try { new RegExp(p, f); return { t: 're', p, f }; } catch { return { t: 're', p: null }; } };
/** its matches in a text, counted as the suites' own helpers count them (scratch's anchored, the suites' editAnchor): every match,
 *  the g and y flags set aside */
const reCount = (s, v) => [...s.matchAll(new RegExp(v.p, v.f.replace(/[gy]/g, '') + 'g'))].length;
const reShown = (v) => `/${v.p}/${v.f}`;
/** a text value's content, its pending edits applied once (an edit's result is built only when a later edit reads it) */
const textS = (v) => { if (v.ops && v.ops.length && v.s != null) { let t = v.s; try { for (const [op, a, b] of v.ops) t = op(t, a, b); } catch { t = null; } v.s = t; v.ops = []; } return v.s; };
const normRel = (p) => { const n = path.posix.normalize(String(p).replace(/^\.\//, '')); return n === '.' ? '' : n.startsWith('../') || n === '..' ? null : n.replace(/\/$/, ''); };
class Scope {
  constructor(parent) { this.vars = new Map(); this.parent = parent || null; }
  get(n) { for (let s = this; s; s = s.parent) if (s.vars.has(n)) return s.vars.get(n); return undefined; }
  set(n, v) { for (let s = this; s; s = s.parent) if (s.vars.has(n)) { s.vars.set(n, v); return; } }
  declare(n, v) { this.vars.set(n, v); }
}
/** the names a binding pattern declares */
const namesOf = (p, out = []) => { if (!p) return out; if (p.type === 'Identifier') out.push(p.name); else if (p.type === 'AssignmentPattern') namesOf(p.left, out); else if (p.type === 'RestElement') namesOf(p.argument, out); else if (p.type === 'ObjectPattern') for (const q of p.properties) namesOf(q.type === 'RestElement' ? q.argument : q.value, out); else if (p.type === 'ArrayPattern') for (const q of p.elements) namesOf(q, out); return out; };
const paramNames = (fn) => fn.params.map((p) => (p.type === 'AssignmentPattern' ? p.left : p)).map((p) => (p && p.type === 'Identifier' ? p.name : null));

/** ONE suite's census. `file` = its repo path (named in every row); `readProduct(rel)` → the tree's text or null; `engineText()` → the
 *  composite engine text. → { judged, misses: [{ suite, line, product, anchor, found, meant }], unread: { family: [{ line, why }] } } */
export function censusOf(file, src, { readProduct, engineText = () => null, readScript = () => null, want = null, seen = new Set() }) {
  const out = { judged: 0, misses: [], unread: {}, skips: [], ms: { parse: 0, walk: 0 }, values: {} };
  const tParse = Date.now();
  // `want` (主开发 r7641): a local module read only for the named bindings a suite imports from it — nothing judged, nothing counted
  const unread = (family, node, why = '') => { if (want) return; (out.unread[family] = out.unread[family] || []).push({ line: lineOf(node), why }); };
  const ast = parseSuite(src);
  out.ms.parse = Date.now() - tParse;
  const starts = [0]; for (let i = 0; i < src.length; i++) if (src.charCodeAt(i) === 10) starts.push(i + 1);
  function lineOf(node) { const pos = node ? node.start : 0; let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= pos) lo = m; else hi = m - 1; } return lo + 1; }
  if (!ast) { unread('parse', null, 'acorn could not parse it as a module or a script'); return out; }
  const self = path.posix.normalize(file), HERE = path.posix.dirname(self);
  const products = new Map();
  const product = (rel) => { if (!products.has(rel)) products.set(rel, readProduct(rel)); return products.get(rel); };
  const walked = new Set(), cache = new Map(), loopsOver = new Set();

  // ── values: { t: 'str' | 'path' | 'text' | 'fn' | 'anchored' | 'engine' | 're' | 'meta' }, PARAM, or undefined (not known) ──
  const asPath = (v) => (v && v.t === 'path' ? v.p : isStr(v) ? normRel(v.s) : null);
  const joinPaths = (vals) => {
    const parts = [];
    for (const v of vals) { if (v && v.t === 'path') parts.push(v.p); else if (isStr(v)) parts.push(v.s); else return undefined; }
    if (!vals.length || !(vals[0] && vals[0].t === 'path')) return undefined;   // the first must be a known folder of the tree
    const p = normRel(path.posix.join(...parts.map((x) => (x === '' ? '.' : x))));
    return p == null ? undefined : { t: 'path', p };
  };
  const textOf = (rel, label) => {
    if (!rel || !PRODUCT.test(rel)) return undefined;
    const s = product(rel);
    return { t: 'text', s: s == null ? null : String(s), file: label || rel, missing: s == null };
  };
  /** the literal anchors a test asks about — `x.includes('a')`, `x.indexOf('a')`, `x.split('a')` — each with the TEXT it asks (the
   *  subject's value when the test is read: a guard is judged on what it tested, never on the text a chain leaves after an earlier
   *  edit, never on another file's text) and its own source (the call, for a check that says the same test). A guard under `!`, or an
   *  indexOf compared to -1 / below 0, asks the other way: it guards the test's OTHER branch → { pos, neg } */
  const isIndexCall = (n) => n && n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && !n.callee.computed && /^(?:indexOf|lastIndexOf)$/.test(n.callee.property.name || '');
  const minusOne = (n) => n && n.type === 'UnaryExpression' && n.operator === '-' && n.argument.type === 'Literal' && n.argument.value === 1;
  const guardsOf = (test, scope) => {
    const out = { pos: [], neg: [] };
    const go = (n, neg) => {
      if (!n || typeof n.type !== 'string' || FN.has(n.type)) return;
      if (n.type === 'UnaryExpression' && n.operator === '!') { go(n.argument, !neg); return; }
      if (n.type === 'BinaryExpression' && isIndexCall(n.left) && ((/^===?$/.test(n.operator) && minusOne(n.right)) || (n.operator === '<' && n.right.type === 'Literal' && n.right.value === 0))) { go(n.left, !neg); return; }
      if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && !n.callee.computed && /^(?:includes|indexOf|split|lastIndexOf)$/.test(n.callee.property.name || '') && n.arguments[0]) {
        const v = ev(n.arguments[0], scope, { silent: true });
        if (isStr(v)) {
          const o = ev(n.callee.object, scope, { silent: true });
          const text = o && o.t === 'text' ? (o.missing ? '' : textS(o)) : null;   // null: a subject the census cannot read (the guard is not judged)
          (neg ? out.neg : out.pos).push({ s: v.s, text, call: src.slice(n.start, n.end) });
        }
      }
      for (const k in n) { if (k === 'type' || k === 'start' || k === 'end') continue; const c = n[k]; if (Array.isArray(c)) c.forEach((x) => go(x, neg)); else if (c && typeof c.type === 'string') go(c, neg); }
    };
    go(test, false); return out;
  };
  /** a branch's context: the guards it runs under, and its SITE (the if / ?: / && that guards it, the other branch, the name its value
   *  is kept under) — what tells a dead branch beside a live one from a guarded edit that silently builds nothing */
  const guardedCtx = (ctx, gs, site) => (gs.length ? { ...ctx, guards: [...(ctx.guards || []), ...gs.map((g) => ({ ...g, site }))], site } : ctx);
  const declNameOf = (node, ctx) => (ctx.declInit === node ? ctx.declName : null);
  const calleeName = (c) => (c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed && c.property.type === 'Identifier' ? c.property.name : null);

  function ev(node, scope, ctx) {
    if (!node) return undefined;
    const keep = !ctx.silent && !ctx.attribute;   // a helper's body read for ONE call is that call's: never kept for the next
    if (keep && cache.has(node)) return cache.get(node);
    const v = evRaw(node, scope, ctx);
    if (keep) cache.set(node, v);
    return v;
  }
  function evRaw(node, scope, ctx) {
    switch (node.type) {
      case 'Literal': return node.regex ? reOf(node.regex.pattern, node.regex.flags) : typeof node.value === 'string' ? str(node.value) : undefined;
      case 'TemplateLiteral': {
        if (!node.expressions.length) return str(node.quasis.map((q) => q.value.cooked).join(''));
        const vals = node.expressions.map((e) => ev(e, scope, ctx));
        if (vals.every(isStr)) return str(node.quasis.map((q, i) => q.value.cooked + (i < vals.length ? vals[i].s : '')).join(''));
        if (vals[0] && vals[0].t === 'path' && node.quasis[0].value.cooked === '' && vals.slice(1).every(isStr)) {   // `${REPO}/src/x.js`
          const rest = node.quasis.slice(1).map((q, i) => q.value.cooked + (i + 1 < vals.length ? vals[i + 1].s : '')).join('');
          const p = normRel(path.posix.join(vals[0].p || '.', rest)); return p == null ? undefined : { t: 'path', p };
        }
        return undefined;
      }
      case 'BinaryExpression': {
        const l = ev(node.left, scope, ctx), r = ev(node.right, scope, ctx);
        if (node.operator === '+' && isStr(l) && isStr(r)) return str(l.s + r.s);
        if (/^[!=]==?$/.test(node.operator) && isStr(l) && isStr(r)) return { t: 'bool', b: (l.s === r.s) === (node.operator[0] === '=') };   // a choice by a known word
        return undefined;
      }
      case 'UnaryExpression': { const a = ev(node.argument, scope, ctx); return node.operator === '!' && a && a.t === 'bool' ? { t: 'bool', b: !a.b } : undefined; }
      case 'Identifier': return node.name === '__dirname' ? { t: 'path', p: HERE } : scope.get(node.name);
      case 'MetaProperty': return node.meta.name === 'import' && node.property.name === 'meta' ? { t: 'importMeta' } : undefined;
      case 'MemberExpression': {
        const o = ev(node.object, scope, ctx);
        if (o && o.t === 'importMeta' && !node.computed && node.property.name === 'url') return { t: 'meta' };
        if (o && o.t === 'path' && !node.computed && (node.property.name === 'pathname' || node.property.name === 'href')) return o;   // a URL of the tree's: its path
        if (!node.computed) return undefined;
        ev(node.property, scope, ctx); return undefined;
      }
      case 'AwaitExpression': case 'ParenthesizedExpression': return ev(node.argument || node.expression, scope, ctx);
      case 'NewExpression': {
        const args = node.arguments.map((a) => ev(a, scope, ctx));
        if (calleeName(node.callee) === 'URL' && isStr(args[0]) && args[1] && args[1].t === 'meta') { const p = normRel(path.posix.join(HERE, args[0].s)); return p == null ? undefined : { t: 'path', p }; }
        if (calleeName(node.callee) === 'URL' && args.length === 1 && args[0] && args[0].t === 'meta') return { t: 'path', p: self };
        // 主开发 r9403: new RegExp of literal words is a literal pattern (judged); of anything else, a pattern built from values (counted)
        if (calleeName(node.callee) === 'RegExp') return isStr(args[0]) && args.length <= 2 && (args.length < 2 || isStr(args[1])) ? reOf(args[0].s, args[1] ? args[1].s : '') : { t: 're', p: null };
        return undefined;
      }
      case 'FunctionExpression': case 'ArrowFunctionExpression': { walkFn(node, scope, ctx); return { t: 'fn', node, scope }; }
      case 'AssignmentExpression': {
        const v = ev(node.right, scope, ctx);
        if (node.operator === '=' && node.left.type === 'Identifier') scope.set(node.left.name, v); else ev(node.left, scope, ctx);
        return v;
      }
      case 'CallExpression': return call(node, scope, ctx);
      case 'LogicalExpression': {
        const l = ev(node.left, scope, ctx);
        if (node.operator === '&&') return ev(node.right, scope, guardedCtx(ctx, guardsOf(node.left, scope).pos, { kind: '&&', alt: null, name: declNameOf(node, ctx) }));
        const r = ev(node.right, scope, ctx);
        if (l !== undefined) return l;
        // a fallback is the value only when the left is an environment word the census cannot read (the root's `process.env.REPO ||`);
        // a computed left (`lines.find(…) || ''`) makes the whole value computed — its fallback is never the anchor
        return node.left.type === 'MemberExpression' && /^process\.env\b/.test(src.slice(node.left.start, node.left.end)) ? r : undefined;
      }
      case 'ConditionalExpression': {
        const t = ev(node.test, scope, ctx);
        const G = guardsOf(node.test, scope), name = declNameOf(node, ctx);
        const a = ev(node.consequent, scope, guardedCtx(ctx, G.pos, { kind: '?:', alt: node.alternate, name }));
        const b = ev(node.alternate, scope, guardedCtx(ctx, G.neg, { kind: '?:', alt: node.consequent, name }));
        if (t && t.t === 'bool') return t.b ? a : b;   // a choice the census can make (a known word compared)
        const nothing = (n) => !n || (n.type === 'Literal' && n.value == null) || (n.type === 'Identifier' && n.name === 'undefined');
        return nothing(node.alternate) ? a : undefined;   // `cond ? copy : null`: the copy; any other choice: not known
      }
      // 主开发 r15476: EDIT ROWS — [['anchor', 'what is put in'], …] — and an EDIT TABLE — {file: rows, …}. A value only: judged where a call
      // hands it to a function that edits by it. A row whose cells are not both written out there is kept, its cells as they read
      case 'ArrayExpression': {
        const vals = node.elements.map((e) => (e && e.type === 'SpreadElement' ? ev(e.argument, scope, ctx) : ev(e, scope, ctx)));
        const row = (e) => e && e.type === 'ArrayExpression' && e.elements.length >= 2 && e.elements.every((x) => x && x.type !== 'SpreadElement');
        if (!node.elements.length || !node.elements.every((e, i) => row(e) || (e && e.type === 'SpreadElement' && (row(e.argument) || !vals[i] || vals[i].t === 'rows'))) || !node.elements.some(row)) return undefined;
        const rows = [];
        node.elements.forEach((e, i) => { if (e.type === 'SpreadElement') rows.push(...(vals[i] ? vals[i].rows : [{ node: e, cells: null }])); else rows.push({ node: e, cells: e.elements.map((x) => ev(x, scope, ctx)) }); });
        return { t: 'rows', rows };
      }
      case 'ObjectExpression': {
        const files = [];
        for (const p of node.properties) {
          if (p.type !== 'Property') { ev(p.argument, scope, ctx); continue; }
          const k = p.computed || p.key.type !== 'Identifier' ? ev(p.key, scope, ctx) : undefined, v = ev(p.value, scope, ctx), rel = asPath(k);
          if (v && v.t === 'rows' && rel && PRODUCT.test(rel)) files.push({ rel, rows: v.rows });
        }
        return files.length ? { t: 'table', files } : undefined;
      }
      default: {   // anything else: every child read, so an edit nested anywhere is still judged
        for (const k in node) { if (k === 'type' || k === 'start' || k === 'end') continue; const c = node[k]; if (Array.isArray(c)) c.forEach((x) => x && typeof x.type === 'string' && ev(x, scope, ctx)); else if (c && typeof c.type === 'string') ev(c, scope, ctx); }
        return undefined;
      }
    }
  }

  /** judge one edit: `src` the text value, `anchorV` / `toV` values, `meant` 1 | n | 'atLeast', `op` how the edit is applied */
  function judge(at, ctx, srcV, anchorV, toV, meant, op, family) {
    if (anchorV === PARAM || srcV === PARAM) return undefined;   // a helper's own body: its callers are judged
    if (ctx.silent || want) return undefined;
    at = ctx.attribute || at;   // a helper's edit is said at the CALL that handed it its anchor
    // 主开发 r9403: a RegExp anchor is judged when its pattern is a literal's; one built from values is counted in its family
    if (anchorV && anchorV.t === 're' && anchorV.p == null) { unread('regexp', at, family); return undefined; }
    const isRe = !!anchorV && anchorV.t === 're';
    if (!isRe && !isStr(anchorV)) { unread('anchor', at, family); return undefined; }
    if (!srcV || srcV.t !== 'text') { unread('source', at, family); return undefined; }
    const base = srcV.missing ? null : textS(srcV);
    // 主开发 r9403: a bare edit of a g pattern replaces EVERY match and allows none (an escape, a comment strip, a require rewrite):
    // a TIDY, whose 0 is its normal state — counted, never judged; the text it leaves is still read for the chain after it. A helper's
    // edit handed a g pattern at its call is that helper's purpose (a copy it builds): judged as its call means
    if (isRe && !ctx.attribute && /^a bare \.replace(?:All)?$/.test(family) && anchorV.f.includes('g')) { unread('regexp', at, `${family} of a g pattern (a tidy)`); return base != null && isStr(toV) ? { t: 'text', s: base, ops: [[op, new RegExp(anchorV.p, anchorV.f), toV.s]], file: srcV.file } : { t: 'text', s: null, file: srcV.file }; }
    // a guarded edit that does not apply today (its branch's guard, or its own anchor, does not stand): listed — the same class as a stale anchor
    // when nothing says the skip (a control that builds less than it says)
    const shown = isRe ? reShown(anchorV) : JSON.stringify(anchorV.s);
    const skip = (why, g) => out.skips.push({ line: lineOf(at), product: srcV.file, anchor: shown.slice(0, 62), family, why, guardCall: g ? g.call : null, site: (g && g.site) || ctx.site || null });   // classified at the site of the guard that does not stand
    const gs = ctx.guards || [];
    // a guard judged on the text IT tested: one that does not stand there means this branch does not run today
    const dead = gs.find((g) => g.text != null && countOf(g.text, g.s) === 0);
    if (dead) { unread('guarded', at, `${family} — a branch whose guard does not stand`); skip(!isRe && dead.s === anchorV.s ? 'its own anchor does not stand' : 'its branch\'s guard does not stand', dead); return { t: 'text', s: null, file: srcV.file }; }
    // 主开发 r7641 (1): a guard of its OWN anchor that stands on the text it tested (a dead one is above) does not excuse the edit's
    // count: the guard asked only that the anchor be PRESENT — the edit is judged by its call's own rule below, as any edit. Only a
    // guard whose text the census cannot read leaves the edit counted, unjudged
    const own = isRe ? undefined : gs.find((g) => g.s === anchorV.s);   // a guard asks a word; a pattern is never its own guard's
    if (own && own.text == null) {   // the suite asks first, on a text not read: counted, and its edit still read for the chain after it
      unread('guarded', at, family);
      if (base != null && countOf(base, anchorV.s) === 0) skip('its own anchor does not stand', gs.find((g) => g.s === anchorV.s));
      return base != null && isStr(toV) ? { t: 'text', s: base, ops: [[op, anchorV.s, toV.s]], file: srcV.file } : { t: 'text', s: null, file: srcV.file };
    }
    if (base == null && !srcV.missing) { unread('replacement', at, `${family} on ${srcV.file}`); return undefined; }
    if (meant === undefined) { unread('count', at, family); return undefined; }
    out.judged++;
    const a = isRe ? reShown(anchorV) : anchorV.s, found = srcV.missing || a === '' ? 0 : isRe ? reCount(base, anchorV) : countOf(base, a);
    const ok = meant === 'atLeast' ? found >= 1 : found === meant;
    if (!ok) out.misses.push({ suite: file, line: lineOf(at), product: srcV.file + (srcV.missing ? ' (the file is gone)' : ''), anchor: shown.slice(0, 62), full: a, found, meant: meant === 'atLeast' ? 'at least once' : meant === 1 ? 'once' : `${meant} times`, family, ...(isRe ? { pattern: true } : {}) });
    if (!isStr(toV) || srcV.missing) return { t: 'text', s: null, file: srcV.file };
    // the chain after a pattern: the edit applied as its call applies it (anchored: its first match for a count of one, else every match;
    // editAnchor / a bare edit: the pattern as written)
    if (isRe) { const bare = anchorV.f.replace(/[gy]/g, ''); const [o, re] = op === LIT_ONCE ? [ONCE, new RegExp(anchorV.p, bare)] : op === LIT_ALL ? [ONCE, new RegExp(anchorV.p, bare + 'g')] : [op, new RegExp(anchorV.p, anchorV.f)]; return { t: 'text', s: base, ops: [[o, re, toV.s]], file: srcV.file }; }   // anchored's own two forms; the rest as written
    return { t: 'text', s: base, ops: [[op, a, toV.s]], file: srcV.file };   // built only when a later edit reads it
  }
  const ONCE = (t, a, b) => t.replace(a, b), ALL = (t, a, b) => t.replaceAll(a, b), JOIN = (t, a, b) => t.split(a).join(b), LIT_ONCE = (t, a, b) => t.replace(a, () => b), LIT_ALL = (t, a, b) => t.replaceAll(a, () => b);

  function call(node, scope, ctx) {
    const c = node.callee;
    // a bare edit on a product text: .replace / .replaceAll, and .split(a).join(b)
    if (c.type === 'MemberExpression' && !c.computed && c.property.type === 'Identifier') {
      const m = c.property.name;
      if ((m === 'replace' || m === 'replaceAll') && node.arguments.length >= 2) {
        const o = ev(c.object, scope, ctx), a = ev(node.arguments[0], scope, ctx), b = ev(node.arguments[1], scope, ctx);
        if (o && o.t === 'path') return o;   // a path tidied (a trailing slash cut): still the path
        // a bare .replace cuts the FIRST match by its own meaning: it must stand at least once; inside a helper (a call's own anchor,
        // the «mut(from, to, tag)» kind that checks its count) exactly once
        if (o && o.t === 'text') return judge(node, ctx, o, a, b, m === 'replace' && ctx.exactOnce ? 1 : 'atLeast', m === 'replace' ? ONCE : ALL, `a bare .${m}`);
        return undefined;
      }
      if (m === 'join' && c.object.type === 'CallExpression' && calleeName(c.object.callee) === 'split' && c.object.callee.type === 'MemberExpression') {
        const o = ev(c.object.callee.object, scope, ctx), a = ev(c.object.arguments[0], scope, ctx), b = ev(node.arguments[0], scope, ctx);
        if (!ctx.silent && !ctx.attribute) cache.set(c.object, undefined);
        if (o && o.t === 'text') return judge(node, ctx, o, a, b, 'atLeast', JOIN, 'a bare .split().join()');
        return undefined;
      }
      if (m === 'toString' && !node.arguments.length) { const o = ev(c.object, scope, ctx); return o && o.t === 'text' ? o : undefined; }
      if (m === 'readFileSync' || (m === 'readFile' && c.object.type === 'MemberExpression')) { const p = ev(node.arguments[0], scope, ctx); node.arguments.slice(1).forEach((x) => ev(x, scope, ctx)); return textOf(asPath(p)); }
      if ((m === 'join' || m === 'resolve') && /^(?:path|posix|path\.posix)$/.test(src.slice(c.object.start, c.object.end))) return joinPaths(node.arguments.map((x) => ev(x, scope, ctx)));
      if (m === 'dirname' && /^(?:path|posix|path\.posix)$/.test(src.slice(c.object.start, c.object.end))) { const p = ev(node.arguments[0], scope, ctx); return p && p.t === 'path' ? { t: 'path', p: normRel(path.posix.dirname(p.p)) ?? '' } : undefined; }
      if (m === 'cwd' && src.slice(c.object.start, c.object.end) === 'process') return { t: 'path', p: '' };
    }
    const fv = c.type === 'Identifier' ? scope.get(c.name) : ev(c, scope, ctx);
    const name = calleeName(c);
    const args = node.arguments.map((x) => (x.type === 'SpreadElement' ? (ev(x.argument, scope, ctx), undefined) : ev(x, scope, ctx)));
    if (name === 'readFileSync') return textOf(asPath(args[0]));
    if (name === 'fileURLToPath') return args[0] && args[0].t === 'meta' ? { t: 'path', p: self } : args[0] && args[0].t === 'path' ? args[0] : undefined;
    if (name === 'String' && c.type === 'Identifier' && !scope.get('String')) return args[0] && args[0].t === 'text' ? args[0] : isStr(args[0]) ? args[0] : undefined;
    if (name === 'join' || name === 'resolve') { if (fv === undefined && c.type === 'Identifier') { const j = joinPaths(args); if (j) return j; } }
    if (name === 'dirname' && c.type === 'Identifier' && fv === undefined) return args[0] && args[0].t === 'path' ? { t: 'path', p: normRel(path.posix.dirname(args[0].p)) ?? '' } : undefined;
    if (fv && fv.t === 'engine') { const s = engineText(); return { t: 'text', s: s == null ? null : String(s), file: 'engineSource (src/server/channels-engine.js and its family files)', missing: s == null }; }
    if ((fv && fv.t === 'anchored') || (fv === undefined && c.type === 'Identifier' && name === 'anchored')) {   // imported here, or re-exported by a world file: its signature
      const opt = node.arguments[4];
      let meant = 1;
      if (opt) { meant = undefined; if (opt.type === 'ObjectExpression') { const p = opt.properties.find((q) => q.type === 'Property' && !q.computed && (q.key.name || q.key.value) === 'count'); if (!p) meant = 1; else { const cv = p.value.type === 'Literal' ? p.value.value : undefined; meant = cv === 'any' ? 'atLeast' : Number.isInteger(cv) && cv > 0 ? cv : undefined; } } }
      return judge(node, ctx, args[0], args[1], args[2], meant, meant === 1 ? LIT_ONCE : LIT_ALL, 'anchored()');
    }
    if (c.type === 'Identifier' && args.some((v) => v && v.t === 'table') && !ctx.silent && !ctx.attribute && !want) for (const v of args) if (v && v.t === 'table') judgeTable(v, helperOf(fv), ctx, name);
    if (fv && fv.t === 'helper' && !ctx.silent && !want && args.some((v) => v && v.t === 'rows')) unread('source', node, `rows handed to ${name}(), a helper of another module: its file is not read here`);
    if (fv && fv.t === 'fn') return callFn(node, fv, args, ctx, name);
    // the shared shapes imported from another module (a world file's editAnchor, a re-exported anchored): read by their signature
    if (fv === undefined && c.type === 'Identifier' && name === 'editAnchor' && node.arguments.length >= 4) return callFn(node, { t: 'fn', node: { params: [1, 2, 3, 4, 5].map((i) => ({ type: 'Identifier', name: `p${i}` })), body: { type: 'BlockStatement', body: [] } }, scope: scope }, args, ctx, 'editAnchor');
    return undefined;
  }


  /** how a function edits by the texts it is handed: 'once' (anchored, editAnchor, or a count of the anchor it holds itself), 'atLeast' (a bare
   *  replace), null (no edit in it, nor in a function of the suite it calls). An imported one: said by its own module (importedValue) */
  const meansOf = (text) => (/\banchored\s*\(|\beditAnchor\s*\(|\.split\(\s*(?:String\()?[\w$]+\)?\s*\)\.length/.test(text) ? 'once' : /\.replace(?:All)?\(|\.split\([^()]*\)\.join\(/.test(text) ? 'atLeast' : null);
  function helperOf(fv) {
    if (!fv || fv.t === 'helper') return fv ? fv.means : null;
    if (fv.t !== 'fn') return null;
    const text = src.slice(fv.node.start, fv.node.end), own = meansOf(text); if (own) return own;
    for (const m of new Set([...text.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\s*\(/g)].map((x) => x[1]))) { const g = fv.scope && fv.scope.get(m); if (g && g !== fv) { const w = g.t === 'fn' ? meansOf(src.slice(g.node.start, g.node.end)) : g.t === 'helper' ? g.means : null; if (w) return w; } }
    return null;
  }
  /** 主开发 r15476: AN EDIT TABLE handed to a copy helper — each file's rows in their order, each on the text the row before it leaves, said at
   *  the ROW's own line. (test-answer-road's «by-its-id» copy: a second line with the anchor's words went by the census, a certain red.) */
  function judgeTable(v, means, ctx, name) {
    for (const { rel, rows } of v.files) {
      let text = textOf(rel);
      for (const r of rows) {
        if (!means) { unread('source', r.node, `an edit table for ${rel} handed to ${name || 'a call'}, no edit read in it`); continue; }
        if (!r.cells) { unread('anchor', r.node, 'a row of an edit table'); text = { t: 'text', s: null, file: rel }; continue; }
        text = judge(r.node, ctx, text, r.cells[0], r.cells[1], means === 'once' ? 1 : 'atLeast', LIT_ONCE, `an edit table's row, ${name || 'a call'}()`) || { t: 'text', s: null, file: rel };
      }
    }
  }

  /** a call of a suite's own function: its editAnchor; a helper whose edit's anchor is its own parameter (judged here, once a call); a
   *  reader (its returned text); anything else not known */
  function callFn(node, fv, args, ctx, name) {
    const fn = fv.node, ps = paramNames(fn);
    if (name === 'editAnchor' && ps.length >= 4) {
      let meant = 1, op = ONCE;
      if (ps.length >= 5 && node.arguments.length >= 5) {
        const m = args[4];
        if (!isStr(m)) meant = undefined; else if (m.s === 'one') meant = 1; else { meant = 'atLeast'; op = m.s === 'join' ? JOIN : m.s === 'all' ? ALL : ONCE; }
      }
      // 主开发 r9403: a g pattern means EVERY match in any mode — the suites' own editAnchor reads it so (many = mode !== 'one' || re.global)
      if (meant === 1 && args[1] && args[1].t === 're' && args[1].p != null && args[1].f.includes('g')) meant = 'atLeast';
      return judge(node, ctx, args[0], args[1], args[2], meant, op, 'editAnchor()');
    }
    if ((ctx.depth || 0) > 6) return undefined;
    const inner = new Scope(fv.scope);
    ps.forEach((p, i) => { if (p) inner.declare(p, args[i]); });
    const quiet = { silent: true, depth: (ctx.depth || 0) + 1 };
    const body = fn.body;
    const stmts = body.type === 'BlockStatement' ? body.body : [{ type: 'ReturnStatement', argument: body }];
    // the edit whose anchor is this function's own parameter (a helper): judged at THIS call, on the call's own values
    const edit = editOf(fn);
    if (edit) {
      for (const s of stmts) { if (s.type === 'VariableDeclaration') for (const d of s.declarations) namesOf(d.id).forEach((n) => inner.declare(n, d.id.type === 'Identifier' && d.init && !containsNode(d.init, edit) ? ev(d.init, inner, quiet) : undefined)); }
      return ev(edit, inner, { silent: false, depth: quiet.depth, attribute: node, exactOnce: countsOwn.get(fn) === true });
    }
    // 主开发 r15476: a helper that LOOPS over the rows it is handed — «for (const [from, to] of pairs) t = editAnchor(t, from, to, rel)» —
    // each row judged at this call, at the row's own line, on the text the row before it leaves; rows the census cannot read are counted
    const loop = rowLoopOf(fn);
    if (loop && !ctx.silent && !want) {
      fn.params.forEach((p, i) => { if (p.type === 'AssignmentPattern' && ps[i] && args[i] === undefined && node.arguments[i] === undefined) inner.set(ps[i], ev(p.right, inner, quiet)); });
      for (const s of stmts) { if (s === loop.at) break; if (s.type === 'VariableDeclaration') for (const d of s.declarations) namesOf(d.id).forEach((n) => inner.declare(n, d.id.type === 'Identifier' && d.init ? ev(d.init, inner, quiet) : undefined)); }
      const rows = inner.get(loop.over);
      if (!rows || rows.t !== 'rows') { if (rows !== PARAM) unread('anchor', ctx.attribute || node, `${name || 'a call'}(): the rows it is handed`); return undefined; }
      for (const r of rows.rows) {
        // a helper that picks the file a row belongs to among two or more («nk + ns !== 1 ⇒ throw»): the anchor's home is the text that holds
        // it, and it is judged over all of them together, as the helper counts it
        if (loop.texts.length > 1) {
          const vs = loop.texts.map((n) => (n ? inner.get(n) : undefined)), a = r.cells && r.cells[0], known = vs.every((v) => v && v.t === 'text' && textS(v) != null);
          if (!known) { unread('source', r.node, `${name || 'a call'}(): a choice of files, one of them not read`); continue; }
          const home = Math.max(0, isStr(a) ? vs.findIndex((v) => v.s.includes(a.s)) : 0);
          judge(r.node, {}, { t: 'text', s: vs.map((v) => v.s).join('\0'), file: vs.map((v) => v.file).join(' + ') }, a, undefined, loop.counts ? 1 : 'atLeast', ONCE, `a row of ${name || 'a call'}()`);
          inner.set(loop.texts[home], isStr(a) && r.cells[1] && isStr(r.cells[1]) ? { t: 'text', s: vs[home].s, ops: [[LIT_ONCE, a.s, r.cells[1].s]], file: vs[home].file } : { t: 'text', s: null, file: vs[home].file });
          continue;
        }
        const b = new Scope(inner); loop.names.forEach((n, i) => { if (n) b.declare(n, r.cells ? r.cells[i] : undefined); });
        const v = ev(loop.edit, b, { silent: false, depth: quiet.depth, attribute: r.node, exactOnce: loop.counts });
        if (loop.text) inner.set(loop.text, v && v.t === 'text' ? v : { t: 'text', s: null, file: (inner.get(loop.text) || {}).file });
      }
      return undefined;
    }
    // a reader: its returned value, read quietly
    const ret = stmts.find((s) => s.type === 'ReturnStatement');
    if (ret && stmts.length <= 3) { for (const s of stmts) if (s.type === 'VariableDeclaration') for (const d of s.declarations) namesOf(d.id).forEach((n) => inner.declare(n, d.id.type === 'Identifier' && d.init ? ev(d.init, inner, quiet) : undefined)); const r = ev(ret.argument, inner, quiet); return r && (r.t === 'text' || r.t === 'path') ? r : undefined; }
    return undefined;
  }
  const containsNode = (root, target) => { let hit = false; const go = (n) => { if (hit || !n || typeof n.type !== 'string') return; if (n === target) { hit = true; return; } for (const k in n) { if (k === 'type' || k === 'start' || k === 'end') continue; const c = n[k]; if (Array.isArray(c)) c.forEach(go); else if (c && typeof c.type === 'string') go(c); } }; go(root); return hit; };
  /** a function's own edit: the first anchored / editAnchor / .replace / .replaceAll / .split().join() in its body (not in a nested
   *  function) whose anchor is one of its parameters — the function is then a HELPER, judged at each call */
  const editCache = new Map(), countsOwn = new Map();
  function editOf(fn, all = null) {
    if (editCache.has(fn)) return editCache.get(fn);
    const ps = new Set(paramNames(fn).filter(Boolean));
    let found = null;
    const go = (n, top) => {
      if ((found && !all) || !n || typeof n.type !== 'string') return;
      if (!top && FN.has(n.type)) return;
      if (n.type === 'CallExpression') {
        const nm = calleeName(n.callee), a = n.arguments;
        const anchorArg = nm === 'anchored' || nm === 'editAnchor' ? a[1] : (nm === 'replace' || nm === 'replaceAll') && n.callee.type === 'MemberExpression' ? a[0] : nm === 'join' && n.callee.type === 'MemberExpression' && n.callee.object.type === 'CallExpression' && calleeName(n.callee.object.callee) === 'split' ? n.callee.object.arguments[0] : null;
        if (anchorArg && anchorArg.type === 'Identifier' && ps.has(anchorArg.name)) { found = found || n; if (all) all.push(n); return; }
      }
      for (const k in n) { if (k === 'type' || k === 'start' || k === 'end') continue; const c = n[k]; if (Array.isArray(c)) c.forEach((x) => go(x, false)); else if (c && typeof c.type === 'string') go(c, false); }
    };
    go(fn.body, true);
    editCache.set(fn, found);
    // a helper that COUNTS its anchor (`text.split(from).length`, the «found N times, one meant» kind) means it exactly once
    if (found) { const a = found.callee.type === 'MemberExpression' && calleeName(found.callee) !== 'join' ? found.arguments[0] : null; const nm = a && a.type === 'Identifier' ? a.name : null; countsOwn.set(fn, !!nm && new RegExp(`\\.split\\(\\s*(?:String\\()?${nm}\\)?\\s*\\)\\.length`).test(src.slice(fn.body.start, fn.body.end))); }
    return found;
  }

  /** a function's own loop over rows it is handed (one of its parameters, `|| []` allowed): the loop, the names it gives a row's cells, and the
   *  first edit in it whose anchor is the row's first cell; `text` = the name the edit's result is kept under, when it is the text edited */
  const loopCache = new Map();
  function rowLoopOf(fn) {
    if (loopCache.has(fn)) return loopCache.get(fn);
    let got = null;
    const ps = new Set(paramNames(fn).filter(Boolean));
    if (fn.body.type === 'BlockStatement') for (const s of fn.body.body) {
      if (s.type !== 'ForOfStatement' || s.left.type !== 'VariableDeclaration' || s.left.declarations[0].id.type !== 'ArrayPattern') continue;
      const r = s.right.type === 'LogicalExpression' && s.right.operator === '||' ? s.right.left : s.right;
      if (r.type !== 'Identifier' || !ps.has(r.name)) continue;
      const names = s.left.declarations[0].id.elements.map((e) => (e && e.type === 'Identifier' ? e.name : e && e.type === 'AssignmentPattern' && e.left.type === 'Identifier' ? e.left.name : null));
      const edits = [], edit = names[0] ? editOf({ params: [{ type: 'Identifier', name: names[0] }], body: s.body }, edits) : null;
      if (!edit) continue;
      const texts = [...new Set(edits.map((e) => (e.callee.type === 'MemberExpression' ? (calleeName(e.callee) === 'join' ? e.callee.object.callee.object : e.callee.object) : e.arguments[0])).map((of) => (of && of.type === 'Identifier' ? of.name : null)))];
      got = { at: s, over: r.name, names, edit, text: texts[0], texts, counts: new RegExp(`\\.split\\(\\s*(?:String\\()?${names[0].replace(/\$/g, '\\$')}\\)?\\s*\\)\\.length`).test(src.slice(s.start, s.end)) };
      break;
    }
    loopCache.set(fn, got); return got;
  }

  /** 主开发 r7641 (2): a binding a suite imports from a LOCAL module of scripts/ (the world and kit modules' REPO / ROOT) — that
   *  module's own top-level const of that name, resolved by this census over the module's text with the module as «self», nothing of
   *  it judged; only a PATH is taken (a folder of the tree: the root), never a text; two levels deep at most, a cycle read once.
   *  主开发 r15476: beside the root, a word that names a PRODUCT FILE (a table's key: «ROAD») and a function that edits (the copy helper
   *  such a table is handed to), by how it edits — from scripts/ and scripts/lib/ */
  function importedValue(from, name) {
    const rel = normRel(path.posix.join(HERE, from));
    if (!rel || seen.has(rel) || seen.size > 2) return undefined;
    let vals = MODULE_VALUES.get(rel);
    if (vals === undefined) {   // one quiet read of each module a process, its top-level names only
      vals = null;
      const text = readScript(rel);
      if (text != null) { try { vals = censusOf(rel, String(text), { readProduct, engineText, readScript, want: true, seen: new Set([...seen, self, rel]) }).values; } catch { vals = null; } }
      MODULE_VALUES.set(rel, vals);
    }
    return (vals && Object.hasOwn(vals, name) && vals[name]) || undefined;
  }
  // ── the ordered walk: statements in source order, scopes for blocks and functions, each function body walked ONCE ──
  function hoist(stmts, scope) { for (const x of stmts) { const s = x.type === 'ExportNamedDeclaration' && x.declaration ? x.declaration : x; if (s.type === 'FunctionDeclaration' && s.id) scope.declare(s.id.name, { t: 'fn', node: s, scope }); } }
  function walkFn(fn, scope, ctx) {
    if (ctx.silent || want || walked.has(fn)) return;   // a module read for its root names: top-level consts only
    walked.add(fn);
    const inner = new Scope(scope);
    for (const p of fn.params) namesOf(p).forEach((n) => inner.declare(n, PARAM));
    const loop = rowLoopOf(fn); if (loop) loopsOver.add(loop.at);   // its rows are judged where they are handed in
    if (fn.body.type === 'BlockStatement') { hoist(fn.body.body, inner); fn.body.body.forEach((s) => stmt(s, inner)); } else ev(fn.body, inner, { silent: false });
  }
  function stmt(s, scope, gc = null) {
    const ctx = gc ? { silent: false, guards: gc.guards, site: gc.site } : { silent: false };
    if (!s) return;
    switch (s.type) {
      case 'ImportDeclaration': {
        const from = String(s.source.value);
        for (const sp of s.specifiers) {
          const imported = sp.type === 'ImportSpecifier' ? (sp.imported.name || sp.imported.value) : null;
          if (/(?:^|\/)scratch\.mjs$/.test(from) && imported === 'anchored') scope.declare(sp.local.name, { t: 'anchored' });
          else if (/(?:^|\/)channels-engine-src\.mjs$/.test(from) && imported === 'engineSource') scope.declare(sp.local.name, { t: 'engine' });
          else if (imported && /^\.\.?\/(?:lib\/)?[\w.-]+\.mjs$/.test(from)) { const v = importedValue(from, imported); if (v) scope.declare(sp.local.name, v); }   // r7641 (2)
        }
        return;
      }
      case 'VariableDeclaration':
        for (const d of s.declarations) { const v = d.init ? ev(d.init, scope, d.id.type === 'Identifier' ? { ...ctx, declInit: d.init, declName: d.id.name } : ctx) : undefined; const ns = namesOf(d.id); ns.forEach((n) => scope.declare(n, d.id.type === 'Identifier' ? v : undefined)); }
        return;
      case 'FunctionDeclaration': walkFn(s, scope, ctx); return;
      case 'ClassDeclaration': ev(s.body, scope, ctx); return;
      case 'ExpressionStatement': ev(s.expression, scope, ctx); return;
      case 'ReturnStatement': case 'ThrowStatement': ev(s.argument, scope, ctx); return;
      case 'BlockStatement': { const b = new Scope(scope); hoist(s.body, b); s.body.forEach((x) => stmt(x, b, gc)); return; }
      case 'IfStatement': {
        ev(s.test, scope, ctx);
        const G = guardsOf(s.test, scope);
        const into = (gs, alt) => { if (!gs.length) return gc; const site = { kind: 'if', alt, name: null }; return { guards: [...((gc && gc.guards) || []), ...gs.map((g) => ({ ...g, site }))], site }; };
        stmt(s.consequent, scope, into(G.pos, s.alternate)); stmt(s.alternate, scope, into(G.neg, s.consequent)); return;
      }
      case 'ForStatement': { const b = new Scope(scope); if (s.init) (s.init.type === 'VariableDeclaration' ? stmt(s.init, b, gc) : ev(s.init, b, ctx)); ev(s.test, b, ctx); ev(s.update, b, ctx); stmt(s.body, b, gc); return; }
      case 'ForOfStatement': case 'ForInStatement': { const b = new Scope(scope); ev(s.right, b, ctx); if (s.left.type === 'VariableDeclaration') for (const d of s.left.declarations) namesOf(d.id).forEach((n) => b.declare(n, loopsOver.has(s) ? PARAM : undefined)); stmt(s.body, b, gc); return; }
      case 'WhileStatement': case 'DoWhileStatement': ev(s.test, scope, ctx); stmt(s.body, scope, gc); return;
      case 'TryStatement': stmt(s.block, scope, gc); if (s.handler) { const b = new Scope(scope); namesOf(s.handler.param).forEach((n) => b.declare(n, undefined)); stmt(s.handler.body, b, gc); } stmt(s.finalizer, scope, gc); return;
      case 'SwitchStatement': ev(s.discriminant, scope, ctx); for (const cs of s.cases) { ev(cs.test, scope, ctx); cs.consequent.forEach((x) => stmt(x, scope, gc)); } return;
      case 'LabeledStatement': stmt(s.body, scope, gc); return;
      case 'ExportNamedDeclaration': case 'ExportDefaultDeclaration': if (s.declaration) { if (s.declaration.type === 'FunctionDeclaration' || s.declaration.type === 'VariableDeclaration' || s.declaration.type === 'ClassDeclaration') stmt(s.declaration, scope); else ev(s.declaration, scope, ctx); } return;
      default: return;
    }
  }
  const tWalk = Date.now();
  try {
    const top = new Scope(null);
    hoist(ast.body, top);
    ast.body.forEach((s) => stmt(s, top));
    if (want) {
      for (const [n, v] of top.vars) {
        if (!v) continue;
        if (v.t === 'path' ? ROOT_NAMES.includes(n) : isStr(v) ? PRODUCT.test(v.s) : false) out.values[n] = v;
        else if (v.t === 'fn' && n !== 'editAnchor' && n !== 'anchored') { const means = helperOf(v); if (means) out.values[n] = { t: 'helper', means }; }   // those two are read by their signature
      }
    }
    else for (const [fnName, v] of top.vars) if (v && v.t === 'fn' && v.node.type === 'FunctionDeclaration') walkFn(v.node, top, { silent: false });
  } catch (e) {
    unread('error', null, String((e && e.message) || e).slice(0, 160));
  }
  classifySkips(out.skips, ast, src);
  out.ms.walk = Date.now() - tWalk;
  return out;
}

/** THE CLASSES OF A GUARDED EDIT THAT DOES NOT APPLY (主开发 r7555): 'live sibling' — the guard's other branch builds a copy itself
 *  (a two-form switch: the copy comes from today's form), not stale; 'said' — the suite says it: a check (ok / check / assert / fail /
 *  expect / verdict), a throw or a printed skip names the same guard test or the name the copy is kept under, or stands in the other
 *  branch (that check reads red today, by name); 'silent' — neither: a control that builds nothing and says nothing, the class of the
 *  stale controls of 2.369.428 / .429. Each row leaves with its class and its site as plain words. */
export const SKIP_CLASSES = Object.freeze(['silent', 'said', 'live sibling']);
const SAY_FN = /^(?:ok|check|assert|fail|expect|verdict)$/;
function classifySkips(skips, ast, src) {
  if (!skips.length) return;
  const visit = (n, f) => { if (!n || typeof n.type !== 'string') return; if (f(n) === false) return; for (const k in n) { if (k === 'type' || k === 'start' || k === 'end') continue; const c = n[k]; if (Array.isArray(c)) c.forEach((x) => visit(x, f)); else if (c && typeof c.type === 'string') visit(c, f); } };
  const nameOfCallee = (c) => (c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed && c.property.type === 'Identifier' ? c.property.name : null);
  const isSay = (n) => {
    if (n.type === 'ThrowStatement') return true;
    if (n.type !== 'CallExpression') return false;
    const nm = nameOfCallee(n.callee) || '';
    if (SAY_FN.test(nm) || (n.callee.type === 'MemberExpression' && n.callee.object.type === 'Identifier' && n.callee.object.name === 'assert')) return true;
    return /^(?:log|error|warn)$/.test(nm) && n.callee.type === 'MemberExpression' && n.callee.object.type === 'Identifier' && n.callee.object.name === 'console' && /(?<![\w-])SKIP(?:PED)?(?![\w-])/.test(src.slice(n.start, n.end));
  };
  const isEdit = (n) => { if (n.type !== 'CallExpression') return false; const nm = nameOfCallee(n.callee); return nm === 'anchored' || nm === 'editAnchor' || ((nm === 'replace' || nm === 'replaceAll') && n.callee.type === 'MemberExpression') || (nm === 'join' && n.callee.type === 'MemberExpression' && n.callee.object.type === 'CallExpression' && nameOfCallee(n.callee.object.callee) === 'split'); };
  const holds = (root, pred) => { let hit = false; visit(root, (x) => { if (hit) return false; if (pred(x)) { hit = true; return false; } return undefined; }); return hit; };
  // every saying call, with the names whose truthiness gates it: a check inside «if (copy)» / «copy ? … :» / «copy && …» is not
  // run when the copy is missing, so it does not say the copy is missing
  const gateName = (t) => (!t ? null : t.type === 'Identifier' ? t.name : t.type === 'UnaryExpression' && t.operator === '!' && t.argument.type === 'UnaryExpression' && t.argument.operator === '!' && t.argument.argument.type === 'Identifier' ? t.argument.argument.name : null);
  const says = [];
  const walk = (n, gates) => {
    if (!n || typeof n.type !== 'string') return;
    if (isSay(n)) says.push({ text: src.slice(n.start, n.end), gates });
    if (n.type === 'IfStatement' || n.type === 'ConditionalExpression') { walk(n.test, gates); const g = gateName(n.test); walk(n.consequent, g ? new Set([...gates, g]) : gates); walk(n.alternate, gates); return; }
    if (n.type === 'LogicalExpression' && n.operator === '&&') { walk(n.left, gates); const g = gateName(n.left); walk(n.right, g ? new Set([...gates, g]) : gates); return; }
    for (const k in n) { if (k === 'type' || k === 'start' || k === 'end') continue; const c = n[k]; if (Array.isArray(c)) c.forEach((x) => walk(x, gates)); else if (c && typeof c.type === 'string') walk(c, gates); }
  };
  walk(ast, new Set());
  for (const k of skips) {
    const site = k.site;
    let cls = 'silent';
    if (site && site.alt && holds(site.alt, isEdit)) cls = 'live sibling';
    else if ((site && site.alt && holds(site.alt, isSay))
      || (k.guardCall && says.some((x) => x.text.includes(k.guardCall)))
      || (site && site.name && says.some((x) => !x.gates.has(site.name) && new RegExp(`(?<![\\w$])${site.name.replace(/\$/g, '\\$')}(?![\\w$])`).test(x.text)))) cls = 'said';
    k.class = cls;
    k.guard = k.guardCall ? k.guardCall.slice(0, 80) : null;
    k.site = site ? { kind: site.kind, name: site.name || null } : null;
    delete k.guardCall;
  }
}

/** THE TREE's CENSUS over `names` (suite files under scripts/): each read and judged here (a worker runs one slice), the results
 *  summed — misses whole, what it cannot read counted by family with its suites and three examples, the parse and walk times. */
export const EDITS = /\banchored\s*\(|\beditAnchor\s*\(|\.replace(?:All)?\s*\(|\.split\s*\(|engineSource\s*\(/;
export const READS = /['"`](?:\.\.\/)?(?:src|data\/bin|public)(?:\/|['"`])|server\.js|engineSource/;
/** an edit table's opening, by its shape: «'src/x.js': [['» / «[FILE]: [['» (主开发 r15476) */
export const TABLE = /[\]'"`]\s*:\s*\[\s*\[\s*['"`/]/;
export function treeCensus(repo, names) {
  const texts = new Map();
  const readProduct = (rel) => { if (!texts.has(rel)) { let t = null; try { t = fs.readFileSync(path.join(repo, rel), 'utf8'); } catch { } texts.set(rel, t); } return texts.get(rel); };
  const readScript = (rel) => { if (!/^scripts\/(?:lib\/)?[\w.-]+\.mjs$/.test(rel)) return null; try { return fs.readFileSync(path.join(repo, rel), 'utf8'); } catch { return null; } };   // r7641 (2): a local module of the suites
  let engine;
  const engineText = () => { if (engine === undefined) { try { engine = engineSource(repo); } catch { engine = null; } } return engine; };
  const sum = { judged: 0, read: 0, misses: [], unread: {}, skips: [], msParse: 0, msWalk: 0, products: 0 };
  const add = (fam, suite, x) => { const u = (sum.unread[fam] = sum.unread[fam] || { count: 0, suites: [], examples: [] }); u.count++; if (!u.suites.includes(suite)) u.suites.push(suite); if (u.examples.length < 3) u.examples.push({ suite, ...x }); };
  for (const n of names) {
    const src = fs.readFileSync(path.join(repo, 'scripts', n), 'utf8');
    if (!(EDITS.test(src) && READS.test(src)) && !TABLE.test(src)) continue;
    sum.read++;
    let r;
    try { r = censusOf(`scripts/${n}`, src, { readProduct, engineText, readScript }); } catch (e) { add('error', `scripts/${n}`, { line: 0, why: String((e && e.message) || e).slice(0, 120) }); continue; }
    sum.judged += r.judged; sum.misses.push(...r.misses); sum.msParse += r.ms.parse; sum.msWalk += r.ms.walk; sum.skips.push(...r.skips.map((x) => ({ suite: `scripts/${n}`, ...x })));
    for (const [fam, rows] of Object.entries(r.unread)) for (const x of rows) add(fam, `scripts/${n}`, x);
  }
  sum.products = texts.size;
  return sum;
}
