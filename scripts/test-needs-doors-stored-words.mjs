#!/usr/bin/env node
// test-needs-doors-stored-words — test-needs-doors' stored-words reader and the sections that read it, moved word for word in their
// old order (B-7e49, 主开发 r11429; lane bl-tests-a, 2026-12-13): THE STORED-WORDS READER (closure 3 / 4: the words a For-you
// producer STORES with its item, read from the tree by acorn, through bindings, calls and returns), ⑩ THE VERIFIER'S LIST FOR
// PICKS 3–6 (the stored-words census — this tree's filings and the release's reading, the bound and its named rows, the overage door,
// the lapsed chip, the legacy rows) with every control, and the pick-6 picture (a touch row's one trailing door). They read the head
// (the checker and its counts, the tables, the tree's words, the temp folder) from the one world scripts/needs-doors-world.mjs.
// Run: node scripts/test-needs-doors-stored-words.mjs
import fs from 'node:fs';
import path from 'node:path';
import './scratch.mjs';   // FIRST of the lib imports, as test-needs-doors loads it (its anchored import): the suite runs on its own temp home
import { require, REPO, pass, fail, SKIPS, ok, TABLES, sources, words, execFileSync, TMP } from './needs-doors-world.mjs';   // THE ONE WORLD of the suite and its fast twin (B-7e49, 主开发 r11429)

// ── THE STORED-WORDS READER (closure 3, item 1) — the words a For-you producer STORES with its item: its `i18n` (text / source a
// line, detail lines, each line's key, its WORDS and clause params, its fold), read from the tree by acorn. A filing = a call of the
// STORE's filing methods (the methods of src/user-todos.js's class that take an item's `i18n`: add, redrawItem) whose RECEIVER holds
// the store — closure 4: found by what the receiver holds, never by its spelling (placeOf below: `t = T()`, `ut = forYou()` and
// `this.userTodos` are followed to the store; a receiver it cannot place is UNPLACED, red by name). The item's i18n is followed
// through bindings and reassignments, calls and returns (a model's function, a required module's export, a method by its name),
// a helper's parameters (its callers in the file, a property method's callers by name, an exported factory's callers in the files
// that require it, a class constructor's `new`, an iterator's element, a PROVIDED DOOR's `callOp`: B-50cc), `this.k` (what the class sets it to), until a key is a
// literal. A line whose key it cannot read is OPEN (red); a fact a producer hands in as a param is not a word of the item. Files: a
// Map path → source (this tree, or the release's from git; src/ outside src/lib, and server.js — where the hub builds the store).
function storedWordsReader({ files, acorn, doors = true, shared = { recs: new Map(), idx: new Map(), scopes: new WeakMap(), binds: new WeakMap(), rets: new WeakMap() } }) {
  const FILES = files;
  const kids = (n) => { const out = []; for (const k in n) { if (k === 'parent' || k === 'file') continue; const v = n[k]; if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') out.push(x); } else if (v && typeof v.type === 'string') out.push(v); } return out; };
  const P = new Map(); let parsed = 0;
  const parse = (f) => {
    if (P.has(f)) return P.get(f);
    const src = FILES.get(f); let rec = src == null ? null : shared.recs.get(f + '\0' + src.length) ;
    if (rec && rec.src !== src) rec = null;
    if (src != null && !rec) {
      let ast = null;
      for (const sourceType of ['script', 'module']) { try { ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType, allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }); break; } catch { /* the other */ } }
      parsed++;
      if (ast) {
        const nodes = [], st = [[ast, null]];
        while (st.length) { const [n, p] = st.pop(); n.parent = p; n.file = f; nodes.push(n); for (const c of kids(n)) st.push([c, n]); }
        const byCallee = new Map(), asg = new Map(), byNew = new Map(), ids = new Map();
        const put = (m, k, v) => { if (k == null) return; let x = m.get(k); if (!x) m.set(k, x = []); x.push(v); };
        for (const n of nodes) {
          if (n.type === 'CallExpression') { const c = n.callee.type === 'ChainExpression' ? n.callee.expression : n.callee; put(byCallee, c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed ? c.property.name : null, n); }
          if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier') put(asg, n.left.name, n);
          if (n.type === 'Identifier') put(ids, n.name, n);
          if (n.type === 'NewExpression') put(byNew, n.callee.type === 'Identifier' ? n.callee.name : n.callee.type === 'MemberExpression' && !n.callee.computed ? n.callee.property.name : null, n);
        }
        rec = { f, src, ast, nodes, byCallee, asg, byNew, ids };
        shared.recs.set(f + '\0' + src.length, rec);
      }
    }
    P.set(f, rec || null);
    return rec || null;
  };
  const isFn = (n) => !!n && /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);
  const nameOf = (k) => (k && (k.type === 'Identifier' ? k.name : k.type === 'Literal' ? String(k.value) : null));
  const srcOf = (n) => (P.get(n.file) || parse(n.file)).src.slice(n.start, n.end);
  const calleeOf = (c) => (c.callee.type === 'ChainExpression' ? c.callee.expression : c.callee);
  // ── bindings (scopes read once per AST, shared between trees) ──
  const patNames = (p, pathTo = [], out = []) => {
    if (!p) return out;
    if (p.type === 'Identifier') out.push({ name: p.name, path: pathTo, id: p });
    else if (p.type === 'ObjectPattern') for (const q of p.properties) { if (q.type === 'RestElement') patNames(q.argument, pathTo, out); else patNames(q.value, [...pathTo, nameOf(q.key)], out); }
    else if (p.type === 'ArrayPattern') p.elements.forEach((e, i) => patNames(e, [...pathTo, i], out));
    else if (p.type === 'AssignmentPattern') { for (const x of patNames(p.left, pathTo, [])) out.push({ ...x, dflt: p.right }); }
    else if (p.type === 'RestElement') patNames(p.argument, pathTo, out);
    return out;
  };
  const scopeNames = (n) => {
    if (shared.scopes.has(n)) return shared.scopes.get(n);
    const m = new Map(); const put = (k, b) => { if (!m.has(k)) m.set(k, b); };
    const stmts = (list) => { for (const s0 of list) { const d = s0 && (s0.type === 'ExportNamedDeclaration' ? s0.declaration : s0); if (!d) continue; if (d.type === 'VariableDeclaration') for (const v of d.declarations) for (const x of patNames(v.id)) put(x.name, { kind: 'var', decl: v, path: x.path, id: x.id }); if ((d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') && d.id) put(d.id.name, { kind: 'fn', node: d, id: d.id }); } };
    if (isFn(n)) { n.params.forEach((p, i) => { for (const x of patNames(p)) put(x.name, { kind: 'param', fn: n, index: i, path: x.path, dflt: x.dflt, id: x.id }); }); if (n.type === 'FunctionExpression' && n.id) put(n.id.name, { kind: 'fn', node: n, id: n.id }); }
    else if (n.type === 'BlockStatement' || n.type === 'Program' || n.type === 'StaticBlock') stmts(n.body);
    else if (n.type === 'SwitchCase') stmts(n.consequent);
    else if ((n.type === 'ForOfStatement' || n.type === 'ForInStatement') && n.left.type === 'VariableDeclaration') for (const x of patNames(n.left.declarations[0].id)) put(x.name, { kind: 'forof', loop: n, path: x.path, id: x.id });
    else if (n.type === 'ForStatement' && n.init && n.init.type === 'VariableDeclaration') stmts([n.init]);
    else if (n.type === 'CatchClause' && n.param) for (const x of patNames(n.param)) put(x.name, { kind: 'catch', id: x.id });
    shared.scopes.set(n, m); return m;
  };
  const bindingOf = (id) => { if (shared.binds.has(id)) return shared.binds.get(id); let r = null; for (let n = id.parent; n && !r; n = n.parent) { const m = scopeNames(n); if (m.has(id.name)) r = m.get(id.name); } shared.binds.set(id, r); return r; };
  const returnsOf = (fn) => { if (fn.type === 'ArrowFunctionExpression' && fn.expression) return [fn.body]; if (shared.rets.has(fn)) return shared.rets.get(fn); const out = [], st = [fn.body]; while (st.length) { const x = st.pop(); if (x.type === 'ReturnStatement') { if (x.argument) out.push(x.argument); continue; } if (isFn(x)) continue; st.push(...kids(x)); } shared.rets.set(fn, out); return out; };
  // ── modules (CommonJS: require('./x') → x's module.exports) ──
  const resolveReq = (from, spec) => { if (!/^\.\.?\//.test(spec)) return null; const p = path.posix.normalize(path.posix.join(path.posix.dirname(from), spec)); for (const c of [p, p + '.js', p + '/index.js']) if (FILES.has(c)) return c; return null; };
  const EXP = new Map();
  const exportOf = (f, name) => {
    const k = f + '\0' + name; if (EXP.has(k)) return EXP.get(k);
    const R = parse(f), out = [];
    if (R) for (const n of R.nodes) {
      if (n.type !== 'AssignmentExpression' || n.left.type !== 'MemberExpression') continue;
      const l = srcOf(n.left);
      if (l === 'module.exports' && n.right.type === 'ObjectExpression') { for (const p of n.right.properties) if (p.type === 'Property' && nameOf(p.key) === name) out.push(p.value); }
      else if (l === `module.exports.${name}` || l === `exports.${name}`) out.push(n.right);
    }
    EXP.set(k, out); return out;
  };
  // ── names across the tree: the member calls `.name(` and the definitions `name(…) {` / `name: (…) =>` / `function name` at a
  // line's start, each file's list read once (shared between trees by content) ──
  const idxOf = (f) => { const s = FILES.get(f); const k = f + '\0' + s.length; let e = shared.idx.get(k); if (!e || e.src !== s) { e = { src: s, requires: [...s.matchAll(/require\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g)].map((m) => m[1]), calls: new Set([...s.matchAll(/\.([A-Za-z_$][\w$]*)\??\.?\(/g)].map((m) => m[1])), defs: new Set([...s.matchAll(/^[ \t]*(?:(?:async|static|get|set)[ \t]+)*(?:function[ \t]*\*?[ \t]*)?([A-Za-z_$][\w$]*)[ \t]*(?:\(|[:=][ \t]*(?:async[ \t]*)?(?:function\b|\(|[A-Za-z_$][\w$]*[ \t]*=>))/gm)].map((m) => m[1])) }; shared.idx.set(k, e); } return e; };
  let NAMES = null;
  const named = () => { if (!NAMES) { NAMES = { calls: new Map(), defs: new Map(), requirers: new Map() }; for (const f of FILES.keys()) { const e = idxOf(f); for (const [m, set] of [[NAMES.calls, e.calls], [NAMES.defs, e.defs]]) for (const n of set) { let x = m.get(n); if (!x) m.set(n, x = []); x.push(f); } for (const r of e.requires) { const t = resolveReq(f, r); if (!t) continue; let x = NAMES.requirers.get(t); if (!x) NAMES.requirers.set(t, x = new Set()); x.add(f); } } } return NAMES; };
  const GENERIC = new Set(['add', 'set', 'get', 'push', 'call', 'apply', 'bind', 'then', 'catch', 'run', 'map', 'emit', 'send', 'log', 'warn', 'error', 'create', 'file', 'update', 'has', 'delete', 'remove', 'start', 'stop', 'close', 'open', 'write', 'read', 'join', 'slice', 'filter', 'find', 'forEach', 'reduce', 'some', 'every', 'toString', 'trim', 'replace', 'split', 'test', 'exec', 'keys', 'values', 'entries', 'assign', 'freeze', 'stringify', 'parse', 'resolve', 'reject', 'all', 'concat', 'sort', 'includes', 'indexOf']);
  const CN = new Map();
  const callsNamed = (name) => { if (CN.has(name)) return CN.get(name); const fs0 = named().calls.get(name) || []; const out = []; if (fs0.length <= 8) for (const f of fs0) { const R = parse(f); if (R) out.push(...(R.byCallee.get(name) || []).filter((c) => calleeOf(c).type === 'MemberExpression')); } CN.set(name, out); return out; };
  const DN = new Map();
  const defsNamed = (name, inFile = null) => {
    const key = (inFile || '') + '\0' + name; if (DN.has(key)) return DN.get(key);
    const out = []; DN.set(key, out);
    const fs0 = inFile ? [inFile] : named().defs.get(name) || [];
    if (fs0.length > 4) return out;
    for (const f of fs0) { const R = parse(f); if (R) for (const x of R.nodes) { if ((x.type === 'MethodDefinition' || x.type === 'Property') && nameOf(x.key) === name && isFn(x.value)) out.push(x.value); else if (x.type === 'FunctionDeclaration' && x.id && x.id.name === name) out.push(x); else if (x.type === 'VariableDeclarator' && x.id.type === 'Identifier' && x.id.name === name && isFn(x.init)) out.push(x.init); else if (x.type === 'AssignmentExpression' && x.left.type === 'MemberExpression' && nameOf(x.left.property) === name && isFn(x.right)) out.push(x.right); } }
    return out;
  };
  const ITER = /^(map|forEach|filter|find|some|every|flatMap)$/;
  const callersOf = (fn) => {
    const p = fn.parent;
    if (p && p.type === 'VariableDeclarator' && p.id.type === 'Identifier') { const b = bindingOf(p.id); return (parse(fn.file).byCallee.get(p.id.name) || []).filter((c) => c.callee.type === 'Identifier' && bindingOf(c.callee) === b); }
    if (fn.type === 'FunctionDeclaration' && fn.id) return (parse(fn.file).byCallee.get(fn.id.name) || []).filter((c) => c.callee.type === 'Identifier');
    if (p && p.type === 'MethodDefinition' && p.kind === 'constructor') return newsOf(p.parent.parent);   // closure 4: constructor options
    if (p && (p.type === 'Property' || p.type === 'MethodDefinition')) { const nm = nameOf(p.key); return [...(nm && !GENERIC.has(nm) ? callsNamed(nm) : []), ...doorCalls(fn, nm)]; }
    return [];
  };
  // A PROVIDED DOOR (B-50cc): `O.provide({ forYou: (key, item) => … })` hands a function to the module O under a name, and `callOp('forYou', key, item)` of that very
  // module, wherever it is required, is its call: the arguments stand one place further on. Without it what such a call files was read by nobody
  const DC = new Map(), opOf = (c) => values(calleeOf(c)).filter(isFn).map((f) => f.file);
  function doorCalls(fn, nm) {
    const o = fn.parent.parent, c = o && o.type === 'ObjectExpression' ? o.parent : null;
    if (!doors || !nm || !c || c.type !== 'CallExpression' || c.arguments[0] !== o || nameAt(calleeOf(c)) !== 'provide') return [];
    if (!DC.has(fn)) {
      DC.set(fn, []); const at = opOf(c), out = [];
      for (const [f, s] of FILES) { if (!s.includes('callOp')) continue; const R = parse(f); for (const k of (R && R.byCallee.get('callOp')) || []) { const a = k.arguments[0]; if (a && a.type === 'Literal' && a.value === nm && opOf(k).some((x) => at.includes(x))) out.push({ arguments: k.arguments.slice(1) }); } }
      DC.set(fn, out);
    }
    return DC.get(fn);
  }
  // an EXPORTED function (module.exports = { create }): its callers in the files that require its module (M.create(…) /
  // require('./x').create(…)) — a factory's context object is read where the factory is called
  const RQ = new Map();
  const requirersOf = (f) => { if (RQ.has(f)) return RQ.get(f); const gs = [...(named().requirers.get(f) || [])]; const out = []; RQ.set(f, out); if (gs.length > 6) return out; for (const g of gs) { const R = parse(g); if (!R) continue; for (const c of R.byCallee.get('require') || []) if (c.arguments[0] && c.arguments[0].type === 'Literal' && resolveReq(g, String(c.arguments[0].value)) === f) out.push(c); } return out; };
  // a CLASS's constructor options (closure 4): its `new C(…)` in its own file and in the files that require its module
  const NW = new WeakMap();
  const newsOf = (C) => {
    if (NW.has(C)) return NW.get(C);
    const out = []; NW.set(C, out);
    const nm = C.id ? C.id.name : C.parent && C.parent.type === 'VariableDeclarator' && C.parent.id.type === 'Identifier' ? C.parent.id.name : null;
    if (nm) for (const f of new Set([C.file, ...requirersOf(C.file).map((c) => c.file)])) { const R = parse(f); if (R) out.push(...(R.byNew.get(nm) || [])); }
    return out;
  };
  // `this` → its class (a method, a field, a static block) or its object literal (an object's method); null in a plain function
  const thisOf = (x) => { for (let n = x.parent; n; n = n.parent) { if (n.type === 'PropertyDefinition' || n.type === 'StaticBlock') return n.parent.parent; if (isFn(n) && n.type !== 'ArrowFunctionExpression') { const p = n.parent; if (p && p.type === 'MethodDefinition') return p.parent.parent; if (p && p.type === 'Property' && p.parent.type === 'ObjectExpression') return p.parent; return null; } } return null; };
  // what a class sets `this.k` to: every `this.k = v` in its methods, a field `k = v`
  const TS = new Map();
  const thisSets = (C, k) => { const key = C.file + '\0' + C.start + '\0' + k; if (TS.has(key)) return TS.get(key); const out = []; const R = parse(C.file); if (R) for (const n of R.nodes) { if (n.start < C.start || n.end > C.end) continue; if (n.type === 'AssignmentExpression' && n.operator === '=' && n.left.type === 'MemberExpression' && n.left.object.type === 'ThisExpression' && !n.left.computed && nameOf(n.left.property) === k && thisOf(n.left.object) === C) out.push(n.right); else if (n.type === 'PropertyDefinition' && !n.computed && nameOf(n.key) === k && n.value && n.parent.parent === C) out.push(n.value); } TS.set(key, out); return out; };
  const XA = new Map();
  const exportsOfFile = (f) => { if (XA.has(f)) return XA.get(f); const R = parse(f); const byNode = new Map(), byName = new Map(); const put = (m, k, v) => { let x = m.get(k); if (!x) m.set(k, x = []); x.push(v); }; if (R) for (const n of R.ast.body) { const e = n.type === 'ExpressionStatement' ? n.expression : null; if (!e || e.type !== 'AssignmentExpression' || e.left.type !== 'MemberExpression') continue; const l = srcOf(e.left); if (l === 'module.exports' && e.right.type === 'ObjectExpression') { for (const p of e.right.properties) if (p.type === 'Property') { if (p.value.type === 'Identifier') put(byName, p.value.name, nameOf(p.key)); else put(byNode, p.value, nameOf(p.key)); } } else if (/^(module\.)?exports\.\w+$/.test(l)) { if (e.right.type === 'Identifier') put(byName, e.right.name, nameOf(e.left.property)); else put(byNode, e.right, nameOf(e.left.property)); } } const r = { byNode, byName }; XA.set(f, r); return r; };
  const exportedAs = (fn) => { const x = exportsOfFile(fn.file); const id = fn.type === 'FunctionDeclaration' ? fn.id && fn.id.name : fn.parent && fn.parent.type === 'VariableDeclarator' && fn.parent.id.type === 'Identifier' && fn.parent.parent.parent && fn.parent.parent.parent.type === 'Program' ? fn.parent.id.name : null; return [...(x.byNode.get(fn) || []), ...(id ? x.byName.get(id) || [] : [])]; };
  const XC = new WeakMap();
  const exportCallers = (fn) => {
    if (XC.has(fn)) return XC.get(fn);
    const out = []; XC.set(fn, out);
    const names = exportedAs(fn); if (!names.length) return out;
    for (const rq of requirersOf(fn.file)) {
      const R = parse(rq.file);
      // require('./x').create(…) directly, or a binding of the module: const M = require('./x') … M.create(…)
      const p = rq.parent;
      if (p && p.type === 'MemberExpression' && p.object === rq && names.includes(nameOf(p.property)) && p.parent && p.parent.type === 'CallExpression' && p.parent.callee === p) out.push(p.parent);
      if (p && p.type === 'VariableDeclarator' && p.id.type === 'Identifier') { const b = bindingOf(p.id); for (const nm of names) for (const c of R.byCallee.get(nm) || []) { const cal = calleeOf(c); if (cal.type === 'MemberExpression' && cal.object.type === 'Identifier' && cal.object.name === p.id.name && bindingOf(cal.object) === b) out.push(c); } }
      if (p && p.type === 'VariableDeclarator' && p.id.type === 'ObjectPattern') for (const q of p.id.properties) if (q.type === 'Property' && names.includes(nameOf(q.key)) && q.value.type === 'Identifier') { const b = bindingOf(q.value); for (const c of R.byCallee.get(q.value.name) || []) if (c.callee.type === 'Identifier' && bindingOf(c.callee) === b) out.push(c); }
    }
    return out;
  };
  // a function handed BY NAME to an iterator (lines.map(strip)): its first parameter is an element of the receiver
  const byRef = (fn) => { const p = fn.parent; const id = fn.type === 'FunctionDeclaration' ? fn.id : p && p.type === 'VariableDeclarator' && p.id.type === 'Identifier' ? p.id : null; if (!id) return []; const R = parse(fn.file), out = []; for (const nm of ['map', 'forEach', 'filter', 'find', 'some', 'every', 'flatMap']) for (const c of R.byCallee.get(nm) || []) { const a = c.arguments[0], cal = calleeOf(c); if (a && a.type === 'Identifier' && a.name === id.name && cal.type === 'MemberExpression') { const b = bindingOf(a); if (b && b.id === id) out.push(cal.object); } } return out; };
  // the item's OWN stored words handed back (a redraw that keeps them): the store's get(id) — its receiver placed at the store
  const ownWords = (x) => { if (x.type !== 'CallExpression' || calleeOf(x).type !== 'MemberExpression' || nameOf(calleeOf(x).property) !== 'get') return false; if (!HANDLES_READ) TAINT = true; return placeOf(calleeOf(x).object, null).kind === 'store'; };   // (read while the handle names are still being read: kept for this pass only)
  // ── VALUES: what an expression can stand for — objects, arrays, literals, functions, modules (#ns), or #open (unread) ──
  const PK = new Map(), AR = new Map(), OPENS = new Map();
  const mkPick = (of, key) => { let m = PK.get(of); if (!m) PK.set(of, m = new Map()); const k = key == null ? '\0' : String(key); if (!m.has(k)) m.set(k, { type: '#pick', of, key }); return m.get(k); };
  const mkArr = (n, els) => { if (!AR.has(n)) AR.set(n, { type: 'ArrayExpression', elements: els, file: n.file }); return AR.get(n); };
  // closure 4: an OPEN value keeps the NAME it was reached by (a destructured key, a member's property, a parameter's or a callee's
  // name) — the store's handles are placed by it; a SOFT open is a parameter whose callers the reader cannot see but which has a
  // default: the words ignore it (as before), the placement does not (a default is never the whole story of a handle)
  const nameAt = (v) => (!v ? null : v.type === 'Identifier' ? v.name : v.type === 'MemberExpression' && !v.computed ? v.property.name : v.type === 'CallExpression' ? nameAt(calleeOf(v)) : v.type === 'ChainExpression' ? nameAt(v.expression) : null);
  const openOf = (v) => { if (!OPENS.has(v)) OPENS.set(v, { type: '#open', node: v, name: nameAt(v) }); return OPENS.get(v); };
  const SOFTS = new Map(), KEYED = new Map();
  const softOf = (v) => { if (!SOFTS.has(v)) SOFTS.set(v, { type: '#open', node: v, name: nameAt(v), soft: true }); return SOFTS.get(v); };
  const keyedOf = (o, key) => { const base = o.base || o; let m = KEYED.get(base); if (!m) KEYED.set(base, m = new Map()); const k = String(key); if (!m.has(k)) m.set(k, { type: '#open', node: base.node, name: k, soft: base.soft, base }); return m.get(k); };   // one per (open, key): a cycle never grows a chain
  const pick = (vals, key) => {
    const out = [];
    for (const v of vals) {
      if (v.type === 'ObjectExpression') { for (const q of v.properties) { if (q.type === 'Property' && (key == null || nameOf(q.key) === String(key))) out.push(q.value); if (q.type === 'SpreadElement') out.push(mkPick(q.argument, key)); } }
      else if (v.type === '#ns') { if (key != null) out.push(...exportOf(v.file, String(key))); else out.push(openOf(v)); }
      else if (v.type === 'ArrayExpression') { if (typeof key === 'number') { if (v.elements[key]) out.push(v.elements[key]); } else for (const e of v.elements) if (e) out.push(e.type === 'SpreadElement' ? mkPick(e.argument, null) : e); }
      else if (v.type === '#open') out.push(key == null ? v : keyedOf(v, key));
      else if (!(v.type === 'Literal' || v.type === 'TemplateLiteral' || isFn(v))) out.push(key == null ? openOf(v) : keyedOf(openOf(v), key));
    }
    return out;
  };
  // memo with a FIXPOINT: a value read inside a cycle (or from such a value) is TAINTED — kept for this pass, read again in the
  // next with the last pass's answer, until nothing grows (the answer is the same in any order the filings are read)
  const VM = new Map(), VIN = new Set(); let TAINT = false, PASS = 0, BUDGET = 0;
  const TERMINAL = (n) => n.type === '#open' || n.type === '#ns' || isFn(n) || n.type === 'ObjectExpression' || n.type === 'ArrayExpression' || n.type === 'Literal' || n.type === 'TemplateLiteral';
  function values(n) {
    if (!n) return [];
    if (TERMINAL(n)) return [n];
    const m = VM.get(n);
    if (m && (m.pass === PASS || !m.tainted)) { if (m.tainted) TAINT = true; return m.r; }
    if (VIN.has(n) || ++BUDGET > 400000) { TAINT = true; return m ? m.r : []; }
    VIN.add(n); const saved = TAINT; TAINT = false;
    let r; try { r = [...new Set(values1(n))]; } finally { VIN.delete(n); }
    VM.set(n, { r, tainted: TAINT, pass: PASS });
    TAINT = saved || TAINT;
    return r;
  }
  const all = (xs) => xs.flatMap((x) => values(x));
  function values1(n) {
    switch (n.type) {
      case '#pick': return all(pick(values(n.of), n.key));
      case 'Identifier': {
        if (n.name === 'undefined') return [];
        const b = bindingOf(n); if (!b) return [openOf(n)];
        const src = [];
        if (b.kind === 'fn') return [b.node];
        if (b.kind === 'var') { if (b.decl.init) src.push(b.decl.init); for (const a of parse(b.id.file).asg.get(b.id.name) || []) if (bindingOf(a.left) === b) src.push(a.right); }
        else if (b.kind === 'param') {
          if (b.dflt) src.push(b.dflt);
          const cs = [...callersOf(b.fn), ...exportCallers(b.fn)]; for (const c of cs) if (c.arguments[b.index]) src.push(c.arguments[b.index]);
          const call = b.fn.parent, inIter = call && call.type === 'CallExpression' && call.arguments[0] === b.fn && calleeOf(call).type === 'MemberExpression' && ITER.test(nameOf(calleeOf(call).property));
          if (inIter && b.index === 0) src.push(mkPick(calleeOf(call).object, null));
          const refs = b.index === 0 ? byRef(b.fn) : []; for (const r of refs) src.push(mkPick(r, null));
          if (!cs.length && !inIter && !refs.length) src.push(b.dflt ? softOf(n) : openOf(n));
        }
        else if (b.kind === 'forof') src.push(mkPick(b.loop.right, null));
        else src.push(openOf(n));
        let vals = all(src);
        for (const k of b.path || []) vals = all(pick(vals, k));
        return vals;
      }
      case 'MemberExpression': {
        const key = n.computed ? (n.property.type === 'Literal' ? n.property.value : null) : n.property.name;
        // closure 4: `this.k` in a class reads what the class sets it to (a constructor's options reach it through the class's `new`)
        if (n.object.type === 'ThisExpression' && key != null) { const C = thisOf(n.object); if (C && C.type !== 'ObjectExpression') { const set = thisSets(C, String(key)); if (set.length) return all(set); } }
        return all(pick(values(n.object), key));
      }
      case 'ChainExpression': case 'ParenthesizedExpression': return values(n.expression);
      case 'AwaitExpression': return values(n.argument);
      case 'SequenceExpression': return values(n.expressions[n.expressions.length - 1]);
      case 'AssignmentExpression': return values(n.right);
      case 'ConditionalExpression': return [...values(n.consequent), ...values(n.alternate)];
      case 'LogicalExpression': return [...values(n.left), ...values(n.right)];
      case 'CallExpression': {
        const c = calleeOf(n);
        if (c.type === 'Identifier' && c.name === 'require' && n.arguments[0] && n.arguments[0].type === 'Literal') { const f = resolveReq(n.file, String(n.arguments[0].value)); return f ? [{ type: '#ns', file: f }] : [openOf(n)]; }
        if (c.type === 'Identifier' && /^(i18nKey|t|tr)$/.test(c.name) && n.arguments[0]) return values(n.arguments[0]);
        if (ownWords(n)) return [];   // the item the store already holds (a redraw keeps its own words): no new words
        if (c.type === 'MemberExpression' && /^Object\.(freeze|assign)$/.test(srcOf(c))) return all(n.arguments);
        const pn = c.type === 'MemberExpression' && !c.computed ? c.property.name : null;
        if ((pn === 'map' || pn === 'flatMap') && n.arguments[0]) { const cbs = isFn(n.arguments[0]) ? [n.arguments[0]] : values(n.arguments[0]).filter(isFn); if (cbs.length) return [mkArr(n, cbs.flatMap(returnsOf))]; }
        if (pn && /^(filter|slice|concat|sort|reverse)$/.test(pn)) return [...values(c.object), ...(pn === 'concat' ? all(n.arguments) : [])];
        let fns = c.type === 'Identifier' ? values(c).filter(isFn) : isFn(c) ? [c] : c.type === 'MemberExpression' ? all(pick(values(c.object), c.computed ? null : c.property.name)).filter(isFn) : [];
        if (!fns.length && c.type === 'MemberExpression' && !c.computed && !GENERIC.has(c.property.name)) fns = defsNamed(c.property.name, c.object.type === 'ThisExpression' ? n.file : null);
        return fns.length ? all(fns.flatMap(returnsOf)) : [n];
      }
      default: return [n];
    }
  }
  // ── WORDS, read by the item's shape (src/user-todos.js normalizeI18n): i18n.text / .source a LINE, i18n.detail LINES; a line's
  // `key`, its WORDS / clause params (`{key}` / `{at, key, gone}`) and its fold (`more`) — a key the reader cannot read is OPEN ──
  const NOT_TEXT = (v) => isFn(v) || v.type === 'ObjectExpression' || v.type === 'ArrayExpression' || v.type === 'NewExpression' || v.type === 'UnaryExpression' || v.type === 'UpdateExpression' || (v.type === 'BinaryExpression' && v.operator !== '+');
  const keyWords = (k, out, sink) => { for (const v of values(k)) { if (v.type === 'Literal') { if (typeof v.value === 'string') out.add(v.value); } else if (v.type === 'TemplateLiteral' && !v.expressions.length) out.add(v.quasis[0].value.cooked); else if (!NOT_TEXT(v) && !v.soft) sink.push(v.type === '#open' ? v.node : v); } };
  // a LINE (depth 0: text / source / a detail row / a fold row) — its key unread is OPEN; a param's WORDS (depth 1+) unread is LOOSE
  // (a param is a fact the producer hands in; a WORDS param is the rarer case, and a fact read as one is no word of the item)
  function lineWords(l, out, seen, depth = 0) {
    for (const v of values(l)) {
      if (seen.has(v)) continue; seen.add(v);
      const sink = depth ? out.loose : out.open;
      if (v.type === 'ObjectExpression') {
        for (const k of pick([v], 'key')) keyWords(k, out, sink);
        for (const k of pick([v], 'gone')) keyWords(k, out, sink);
        for (const p of all(pick(all(pick([v], 'params')), null))) if (p.type === 'ObjectExpression') lineWords(p, out, seen, depth + 1); else if (p.type === '#open' && !p.soft) out.loose.push(p.node);
        for (const m of all(pick(all(pick([v], 'more')), null))) lineWords(m, out, seen, depth);
      } else if (v.type === 'ArrayExpression') { for (const e of pick([v], null)) lineWords(e, out, seen, depth); }
      else if (v.type === '#open') { if (!v.soft) sink.push(v.node); }
      else if (!(v.type === 'Literal' && v.value == null) && !NOT_TEXT(v)) sink.push(v);
    }
  }
  function i18nWords(root, out) {
    const seen = new Set();
    for (const l of all(pick(values(root), 'text'))) lineWords(l, out, seen);
    for (const l of all(pick(values(root), 'source'))) lineWords(l, out, seen);
    for (const d of all(pick(values(root), 'detail'))) {
      if (d.type === 'Literal' && d.value == null) continue;
      // closure 4: the store's shape (normalizeI18n) — `detail` is an ARRAY of lines; an object or a string is REFUSED (add() throws,
      // the item is never filed): a refusal of its own, never read as lines
      if (d.type === 'ObjectExpression' || d.type === 'Literal' || d.type === 'TemplateLiteral') { if (out.refused) out.refused.push(d); continue; }
      for (const l of pick([d], null)) lineWords(l, out, seen);
    }
  }
  // ── THE STORE (closure 4): the class src/user-todos.js declares whose methods take an item's `i18n` — those are its FILING
  // methods. A FILING CALL = a call of one of them (two arguments or more) anywhere in the files; its receiver is PLACED below ──
  const STORE_FILE = 'src/user-todos.js';
  const takesI18n = (fn) => fn.params.slice(1).some((q) => { const o = q.type === 'AssignmentPattern' ? q.left : q; return o.type === 'ObjectPattern' && o.properties.some((x) => x.type === 'Property' && nameOf(x.key) === 'i18n'); });
  let STORE = null; const FILING = [];
  { const R = parse(STORE_FILE); if (R) for (const n of R.nodes) if (!STORE && /^Class(Declaration|Expression)$/.test(n.type)) { const ms = n.body.body.filter((m) => m.type === 'MethodDefinition' && m.kind === 'method' && isFn(m.value) && takesI18n(m.value)); if (ms.length) { STORE = n; FILING.push(...ms.map((m) => nameOf(m.key))); } } }
  const lineOf = (n) => (P.get(n.file) || parse(n.file)).src.slice(0, n.start).split('\n').length;
  const siteOf = (n) => (n && n.file ? `${n.file}:${lineOf(n)}` : '?');
  const FILE_RE = FILING.length ? new RegExp(`\\.\\s*(?:${FILING.join('|')})\\b`) : /$^/;
  const cands = [];
  for (const [f, s] of FILES) {
    if (!FILE_RE.test(s)) continue;
    const R = parse(f);
    if (!R) { cands.push({ f, line: 0, unparsed: true, words: new Set(), open: [], place: { kind: 'store', how: 'unparsed' } }); continue; }
    for (const name of FILING) for (const c of R.byCallee.get(name) || []) {
      const cal = calleeOf(c);
      if (cal.type !== 'MemberExpression' || c.arguments.length < 2) continue;
      cands.push({ f, line: lineOf(c), recv: srcOf(cal.object).replace(/\?$/, ''), recvNode: cal.object, arg: c.arguments[1], method: name, call: c });
    }
  }
  // ── PLACING A RECEIVER: what it can hold, read by values() — bindings, calls and returns, a deps object's property at the factory's
  // callers, a constructor's options at its `new`, `this.k` at what the class sets it to — each value judged:
  //   THE STORE: `new <the store's class>(…)`; `this` inside it; an ADAPTER (an object / class / module whose filing method itself
  //     files to the store); or a HANDLE where the reader's road ends (a parameter whose callers it cannot see — a plugin's host
  //     handle `h` —, a member of one): the name it was reached by is one of the store's HANDLE NAMES below
  //   NOT the store: any other class's instance, object, array, literal, function or module
  //   OPEN: anything else — the receiver is UNPLACED: red by name when its call carries words, never skipped
  const HANDLES = new Map(), FLOW = new Set(), ADAPT = new Map(), PLACING = new Set(); let HANDLES_READ = false, FLOW_FROM = '';
  function handleOf(name) { return name && HANDLES.has(name) ? { site: HANDLES.get(name) } : null; }
  function candsIn(fn) { return cands.filter((c) => !c.unparsed && c.f === fn.file && c.call.start >= fn.start && c.call.end <= fn.end); }
  function adapterOf(holder, m) {
    let r = ADAPT.get(holder); if (!r) ADAPT.set(holder, r = new Map());
    const k = m || '*'; if (r.has(k)) return r.get(k);
    r.set(k, null);
    const names = m ? [m] : FILING, fns = [];
    if (holder.type === 'ObjectExpression') { for (const q of holder.properties) if (q.type === 'Property' && names.includes(nameOf(q.key))) fns.push(...values(q.value).filter(isFn)); }
    else if (/^Class/.test(holder.type)) { for (const q of holder.body.body) if (q.type === 'MethodDefinition' && names.includes(nameOf(q.key))) fns.push(q.value); }
    else if (holder.type === '#ns') { for (const nm of names) fns.push(...all(exportOf(holder.file, nm)).filter(isFn)); }
    let out = null;
    for (const fn of fns) { for (const c of candsIn(fn)) { const pl = placeOf(c.recvNode, c.method); if (pl.kind === 'store') { out = { site: siteOf(c.call), how: pl.how }; break; } } if (out) break; }
    r.set(k, out);
    return out;
  }
  function classify(v, m) {
    if (v.type === '#open') { const h = handleOf(v.name); return h ? { kind: 'store', by: 'handle', how: `the handle «${v.name}» (set to the store at ${h.site})` } : { kind: 'open', how: `${siteOf(v.node)} «${v.name || srcOf(v.node).slice(0, 40)}»${v.soft ? ' (only a default seen)' : ''}` }; }
    if (v.type === 'NewExpression') {
      const cls = values(v.callee);
      if (cls.includes(STORE)) return { kind: 'store', by: 'store', how: `new ${STORE.id ? STORE.id.name : 'the store'} (${siteOf(v)})` };
      for (const C of cls) if (/^Class/.test(C.type)) { const a = adapterOf(C, m); if (a) return { kind: 'store', by: 'adapter', how: `an adapter whose ${m || 'filing method'} files to the store (${a.site})` }; }
      return { kind: 'not', how: `new ${srcOf(v.callee).slice(0, 40)}` };
    }
    if (v.type === 'ThisExpression') { const C = thisOf(v); if (C && C === STORE) return { kind: 'store', by: 'store', how: `this, inside the store (${siteOf(v)})` }; if (!C) return { kind: 'open', how: `${siteOf(v)} «this» in a plain function` }; v = C; }
    if (v.type === 'ObjectExpression' || /^Class/.test(v.type) || v.type === '#ns') { const a = adapterOf(v, m); return a ? { kind: 'store', by: 'adapter', how: `an adapter whose ${m || 'filing method'} files to the store (${a.site})` } : { kind: 'not', how: v.type === '#ns' ? `the module ${v.file}` : `${v.type} (${siteOf(v)})` }; }
    if (v.type === 'CallExpression') { const nm = nameAt(v); const h = handleOf(nm); return h ? { kind: 'store', by: 'handle', how: `the handle «${nm}» (set to the store at ${h.site})` } : { kind: 'open', how: `${siteOf(v)} «${srcOf(v).slice(0, 40)}»` }; }
    if (v.type === 'Literal' || v.type === 'TemplateLiteral' || v.type === 'ArrayExpression' || isFn(v) || /^(Binary|Unary|Update)Expression$/.test(v.type)) return { kind: 'not', how: v.type };
    return { kind: 'open', how: `${siteOf(v)} «${v.type}»` };
  }
  function placeExprs(es, m) {
    const ps = [];
    for (const e of es) {
      if (!e) continue;
      if (PLACING.has(e)) { ps.push({ kind: 'open', how: `${siteOf(e)} (a cycle)` }); continue; }
      PLACING.add(e);
      try { const vs = values(e); if (!vs.length) ps.push({ kind: 'open', how: `${siteOf(e)} «${srcOf(e).slice(0, 40)}» holds nothing the reader sees` }); for (const v of vs) ps.push(classify(v, m)); } finally { PLACING.delete(e); }
    }
    const st = ps.find((x) => x.kind === 'store');
    if (!st && es.some((e) => FLOW.has(e))) return { kind: 'store', by: 'flow', how: `the store's own flow reaches it from new ${STORE && STORE.id ? STORE.id.name : 'the store'} (${FLOW_FROM})` };
    return st || ps.find((x) => x.kind === 'open') || ps[0] || { kind: 'open', how: 'nothing' };
  }
  function placeOf(e, m) { return placeExprs([e], m); }
  // does a call's item carry words (text / detail / i18n)? 'no' only when every value it can hold is read and carries none
  const carries = (arg) => { const vs = values(arg); if (!vs.length) return 'unread'; let r = 'no'; for (const v of vs) { if (v.type === 'ObjectExpression') { if (v.properties.some((q) => q.type === 'SpreadElement' || ['text', 'detail', 'i18n'].includes(nameOf(q.key)))) return 'yes'; } else if (!(v.type === 'Literal' || v.type === 'TemplateLiteral' || v.type === 'ArrayExpression' || isFn(v))) r = 'unread'; } return r; };
  // a pass-through: the item is a parameter of an adapter's own filing method (`forYou: { add(…, item) }`) — its callers are
  // filings of their own (placed at the store through the adapter)
  const passThrough = (x) => { if (x.type !== 'Identifier') return false; const b = bindingOf(x); const fn = b && b.kind === 'param' ? b.fn : null; const p = fn && fn.parent; return !!(p && (p.type === 'Property' || p.type === 'MethodDefinition') && FILING.includes(nameOf(p.key))); };
  // THE STORE'S HANDLE NAMES, read FORWARD from the store's own object — every `new <the store's class>(…)` — along the code's own
  // flow: bindings, `||` / `?:` / `await`, assignments, returns (a function that returns the store is a getter: it counts as the
  // store), a getter's calls, a function's parameter it is handed to, a DEPS OBJECT's property into the callee's parameter (`{ k }`
  // destructured, `opts.k` read), a constructor's options, `this.k = …` into the class's `this.k`. Where the store lands in an
  // object's property, a member or a field, that NAME is a handle (printed); only a receiver whose road ends where the reader
  // cannot see (a plugin's host handle, a caller outside the files) is placed by it
  {
    const STORE_NAME = STORE && STORE.id ? STORE.id.name : null;
    const seen = FLOW, work = [];
    const push = (e) => { if (e && !seen.has(e)) { seen.add(e); work.push(e); } };
    const addName = (k, n) => { if (k && !HANDLES.has(k)) HANDLES.set(k, siteOf(n)); };
    const isRef = (x) => { const p = x.parent; if (!p) return false; if (p.type === 'MemberExpression' && p.property === x && !p.computed) return false; if ((p.type === 'Property' || p.type === 'MethodDefinition' || p.type === 'PropertyDefinition') && p.key === x && p.value !== x && !p.computed) return false; return true; };
    const RF = new Map();
    const refsOf = (b) => { if (!b || !b.id) return []; if (RF.has(b.id)) return RF.get(b.id); const R = parse(b.id.file); const out = R ? (R.ids.get(b.id.name) || []).filter((x) => x !== b.id && isRef(x) && bindingOf(x) === b) : []; RF.set(b.id, out); return out; };
    const toBinding = (id) => { for (const r of refsOf(bindingOf(id))) push(r); };
    // a parameter handed the store (k = null) or an object holding it under k: what the function body reads of it
    const intoParam = (q, k) => {
      if (!q) return;
      if (q.type === 'AssignmentPattern') q = q.left;
      if (k == null) { if (q.type === 'Identifier') toBinding(q); return; }
      if (q.type === 'ObjectPattern') { for (const x of q.properties) if (x.type === 'Property' && !x.computed && nameOf(x.key) === k) for (const y of patNames(x.value)) if (!y.path.length) toBinding(y.id); return; }
      if (q.type === 'Identifier') for (const r of refsOf(bindingOf(q))) { const m = r.parent; if (m.type === 'MemberExpression' && m.object === r && !m.computed && nameOf(m.property) === k) push(m); else if (m.type === 'VariableDeclarator' && m.init === r && m.id.type === 'ObjectPattern') intoParam(m.id, k); }
    };
    const calleesOf = (c) => (c.type === 'NewExpression' ? values(c.callee).filter((C) => /^Class/.test(C.type)).map((C) => (C.body.body.find((m) => m.kind === 'constructor') || {}).value).filter(Boolean) : values(calleeOf(c)).filter(isFn));
    // the call an object literal is handed to (through parentheses / `||`), with its argument index
    const argOf = (o) => { let e = o; while (e.parent && (e.parent.type === 'ParenthesizedExpression' || e.parent.type === 'LogicalExpression')) e = e.parent; const c = e.parent; if (c && (c.type === 'CallExpression' || c.type === 'NewExpression') && c.callee !== e) { const i = c.arguments.indexOf(e); if (i >= 0) return [c, i]; } return null; };
    if (STORE_NAME) for (const [f, src] of FILES) { if (!src.includes(STORE_NAME)) continue; const R = parse(f); if (R) for (const n of R.byNew.get(STORE_NAME) || []) if (values(n.callee).includes(STORE)) { push(n); FLOW_FROM = FLOW_FROM || siteOf(n); } }
    const climb = (e) => {
      if (e.type === 'FunctionDeclaration') { if (e.id) toBinding(e.id); return; }
      const p = e.parent; if (!p) return;
      switch (p.type) {
        case 'ParenthesizedExpression': case 'ChainExpression': case 'AwaitExpression': case 'LogicalExpression': push(p); return;
        case 'ConditionalExpression': if (p.test !== e) push(p); return;
        case 'SequenceExpression': if (p.expressions[p.expressions.length - 1] === e) push(p); return;
        case 'VariableDeclarator': if (p.init === e && p.id.type === 'Identifier') toBinding(p.id); return;
        case 'AssignmentExpression': if (p.right === e && p.operator === '=') {
          if (p.left.type === 'Identifier') toBinding(p.left);
          else if (p.left.type === 'MemberExpression' && !p.left.computed) { const k = nameOf(p.left.property); addName(k, p); if (p.left.object.type === 'ThisExpression') { const C = thisOf(p.left.object); const R = C && parse(C.file); if (R) for (const x of R.ids.get(k) || []) { const m = x.parent; if (m.type === 'MemberExpression' && m.property === x && !m.computed && m.object.type === 'ThisExpression' && thisOf(m.object) === C && !(m.parent.type === 'AssignmentExpression' && m.parent.left === m)) push(m); } } }
          push(p);
        } return;
        case 'Property': if (p.value === e && p.parent.type === 'ObjectExpression' && !p.computed) { const k = nameOf(p.key); addName(k, p); const a = argOf(p.parent); if (a) for (const fn of calleesOf(a[0])) intoParam(fn.params[a[1]], k); } return;
        case 'PropertyDefinition': case 'MethodDefinition': if (p.value === e && !p.computed) addName(nameOf(p.key), p); return;
        case 'ReturnStatement': { let F = p.parent; while (F && !isFn(F)) F = F.parent; if (F) push(F); return; }
        case 'ArrowFunctionExpression': if (p.body === e) push(p); return;
        case 'CallExpression': case 'NewExpression': {
          if (p.callee === e) { push(p); return; }   // a getter called: the store
          const i = p.arguments.indexOf(e); if (i >= 0) for (const fn of calleesOf(p)) intoParam(fn.params[i], null);
          return;
        }
        default: return;
      }
    };
    for (let guard = 0; work.length && guard < 100000; guard++) climb(work.pop());
  }
  HANDLES_READ = true;
  let sig = null, converged = false, filings = [];
  for (PASS = 1; PASS <= 12; PASS++) {
    ADAPT.clear();
    for (const c of cands) if (!c.unparsed) c.place = placeOf(c.recvNode, c.method);
    filings = cands.filter((c) => c.place.kind === 'store');
    let size = 0;
    for (const fl of filings) {
      if (fl.unparsed) continue;
      const out = new Set(); out.open = []; out.loose = []; out.refused = [];
      for (const r of all(pick(values(fl.arg), 'i18n'))) { if (r.type === 'Literal' && r.value == null) continue; if (r.type === '#open') { if (!r.soft) out.open.push(r.node); continue; } i18nWords(r, out); }
      fl.words = out; fl.open = [...new Set(out.open)].filter((x) => !passThrough(x)); fl.pass = out.open.some(passThrough); fl.loose = [...new Set(out.loose)]; fl.refused = [...new Set(out.refused)];
      size += out.size;
    }
    let tz = 0; for (const m of VM.values()) if (m.tainted) tz += m.r.length;
    const now = size + ':' + tz + ':' + cands.map((c) => c.place.kind[0]).join('');
    if (now === sig) { converged = true; break; }
    sig = now;
  }
  const unplaced = cands.filter((c) => !c.unparsed && c.place.kind === 'open').map((c) => Object.assign(c, { carries: carries(c.arg) })).filter((c) => c.carries !== 'no');
  const notStore = cands.filter((c) => !c.unparsed && c.place.kind === 'not');
  const handles = [...HANDLES].map(([name, where]) => ({ name, site: where }));
  const words = new Map();
  for (const fl of filings) for (const w of fl.words) { if (!words.has(w)) words.set(w, []); words.get(w).push(`${fl.f}:${fl.line}`); }
  return { filings, cands, unplaced, notStore, handles, store: STORE ? `${STORE_FILE} ${STORE.id ? STORE.id.name : '(a class)'}` : null, filing: FILING, words, parsed, passes: PASS, converged, exhausted: BUDGET > 400000, where: (n) => (n && n.file ? `${n.file} ${srcOf(n).slice(0, 60)}` : String(n && n.type)) };
}
console.log('⑩ THE VERIFIER\'S LIST FOR PICKS 3–6 (stored words — the census since closure 3 —, the overage door, the lapsed chip\'s act)');
{
  const { pathToFileURL } = await import('node:url');
  const imp = (f) => import(pathToFileURL(path.join(REPO, f)).href);
  // #0 STORED WORDS — THE CENSUS (closure 3: a hand list of five missed a sixth). A For-you item keeps the i18n its hub FILED and the
  // page says it with t(key) at any later time, so every sentence the LAST RELEASE stored is drawn after the update: it keeps its zh /
  // ja rows, and when no producer files it any more it is a NAMED legacy row (src/foryou-actions.js STORED_WORDS_LEGACY, its release
  // and its producer). The stored sentences are READ from the tree (storedWordsReader above) — this tree's, and the last release's
  // (the newest «2.N.N: …» commit below HEAD, read with git cat-file; a depth-1 clone holds none: a named SKIP)
  const FA = require(path.join(REPO, 'src/foryou-actions.js'));
  const LEG = FA.STORED_WORDS_LEGACY || {};
  const ZH = (await imp('src/lib/i18n-zh.js')).default, JA = (await imp('src/lib/i18n-ja.js')).default;
  const UTL = await imp('src/lib/user-todos-layout.js');
  const has = (d, k) => Object.prototype.hasOwnProperty.call(d, k);
  const tOf = (dict) => (k, p) => String(has(dict, k) ? dict[k] : k).replace(/\{(\w+)\}/g, (m, x) => (p && p[x] != null ? String(p[x]) : m));
  const sentence = /\b[A-Za-z]{2,}(?: [A-Za-z]{2,}){3,}\b/;   // four English words in a row = an English sentence on a zh / ja page
  const acornS = require(path.join(REPO, 'node_modules/acorn'));
  const SHARED = { recs: new Map(), idx: new Map(), scopes: new WeakMap(), binds: new WeakMap(), rets: new WeakMap() };
  const NOW = new Map([...sources].filter(([f]) => !f.startsWith('src/lib/')));
  NOW.set('server.js', fs.readFileSync(path.join(REPO, 'server.js'), 'utf8'));   // closure 4: where the hub builds the store and hands it on
  const SWN = storedWordsReader({ files: NOW, acorn: acornS, shared: SHARED });
  const storedNow = new Set(SWN.words.keys());
  const producers = new Set(SWN.filings.map((x) => x.f));
  console.log(`  · the stored-words census: ${SWN.filings.length} filings in ${producers.size} producer files store ${storedNow.size} sentences (${[...storedNow].filter((x) => has(ZH, x)).length} with a zh row); ${SWN.filings.filter((x) => x.pass).length} pass-through adapters; ${SWN.passes} passes`);
  const byHow = {}; for (const x of SWN.filings) byHow[x.place.by || 'unparsed'] = (byHow[x.place.by || 'unparsed'] || 0) + 1;
  console.log(`  · the store: ${SWN.store} (filing methods ${SWN.filing.join(', ')}); ${SWN.cands.length} filing calls — ${Object.entries(byHow).map(([k, n]) => `${n} placed by ${k}`).join(', ')}; ${SWN.notStore.length} not the store; ${SWN.unplaced.length} unplaced. Its handle names (read forward from the store): ${SWN.handles.map((h) => `${h.name} (${h.site})`).join(', ')}`);
  ok(SWN.filings.length >= 60 && !SWN.exhausted && SWN.converged && SWN.filings.every((x) => !x.unparsed && !x.open.length),
    'stored words (closure 3): the census reads every For-you filing in src/ — each store\'s add / redrawItem parsed, its i18n followed to the keys its lines store (no OPEN line), within its budget, to a fixpoint',
    { n: SWN.filings.length, exhausted: SWN.exhausted, converged: SWN.converged, open: SWN.filings.filter((x) => x.unparsed || x.open.length).map((x) => `${x.f}:${x.line} ${(x.open || []).map(SWN.where).join(' | ')}`.slice(0, 160)).slice(0, 6) });
  // r6744 (主开发, lane bl-vault's U3 follow): THE STORE's BOUND HOLDS FOR EVERY FILING MADE NOW, read by the census's OWN road — the
  // reading above (every add / redrawItem placed at the store, its i18n followed through bindings, calls, returns, helpers' parameters and
  // `this.k` to a literal key, to its fixpoint, no OPEN line), never a scan of literals: a key handed in through a variable (src/task-groups.js
  // UNREAD_DETAIL, read as `[T, D] = …` then `detail: [{ key: D }]`) is read where it is filed. Each key is held under the bound read from the
  // store's export (src/user-todos.js I18N_KEY_MAX — the one number its door cuts a line's key, and a words or clause param's key, at). Its
  // red: the same check over the release's reading names the release's six (below). ITS LIMIT, named: words set into an item IN PLACE by
  // reshapeItems' callback (src/server/ledger-shape-notice.js `x.i18n = w.i18n`) are no filing — that road passes no door that cuts — and
  // words that come from outside the tree (an agent's or a plugin's own i18n through the routes) are no producer of src/
  const KEY_MAX = require(path.join(REPO, 'src/user-todos.js')).I18N_KEY_MAX;
  const pastKeysOf = (keys) => [...keys].filter((x) => x.length > KEY_MAX);   // THE check — the NOW leg's and its planted red's
  const pastNow = pastKeysOf(storedNow);
  ok(Number.isInteger(KEY_MAX) && KEY_MAX > 0 && storedNow.size > 500 && pastNow.length === 0,
    `stored words (r6744): every key a For-you filing makes NOW (${storedNow.size}, read by the census's own road to its fixpoint) is within the store's bound (I18N_KEY_MAX ${KEY_MAX}) — no line is cut on the real road`,
    pastNow.map((x) => `«${x.slice(0, 60)}…» (${x.length} characters, filed at ${(SWN.words.get(x) || []).slice(0, 2).join(', ')})`));
  // r6761 (the cure round's must): THE RED is a PLANTED reading, never the release's own state (a release cut with the U3 follow files none):
  // the release 2.369.426's six as it filed them (typed once from its blobs, with their filing producers); the same check names all six
  const REL_SIX = Object.freeze([
    ["src/server/vault-paste-door.js", "It said it needs it for: {hosts}. If you paste it, the conversation that asked may use it in commands to those hosts for 8 hours — a command to any other host still shows you its card, and a new kind of command whose destination cannot be read (a shell, an interpreter, an unknown program) still shows you its card too; a vault lock ends it. To let it be used without that limit, turn on «Usable by agent runs» on its row in the Vault window."],
    ["src/server/vault-paste-door.js", "It said it needs it for: {hosts}. If you save the file, the conversation that asked may use it in commands to those hosts for 8 hours — a command to any other host still shows you its card, and a new kind of command whose destination cannot be read still shows you its card too; a vault lock ends it. To let it be used without that limit, turn on «Usable by agent runs» on its row in the Vault window."],
    ["src/server/host-key-watch.js", "If you did not reinstall it, make it dial out again (Remote → {machine} → Dial-out → Remove dial-out, then Upgrade to dial-out): that makes a new pairing and stops whoever holds the old one. If you reinstalled it yourself, forget its key (Remote → {machine} → Host key…): the next agent that proves a key is pinned, and VibeSpace tells you which. Until then its dial-out link is refused; its ssh road still works."],
    ["src/server/usage-pool-engine.js", "{member} ({provider}) was deleted and no other {provider} account in pool \"{pool}\" can take this conversation, so nothing moved it. Allow once moves it to {offer} ({offerProvider}) — it restarts and its model becomes {model}. Always for this pool lets the pool move a conversation to another provider by itself from now on, with a line in the conversation each time. Deny leaves it where it is — add or sign in a {provider} account and it moves there."],
    ["src/server/task-groups-wiring.js", "It is kept exactly as it is: nothing writes it. Until it reads, Task Groups are not shown and nothing is recorded — an agent's progress line or a parked row is refused, and the agent is told. VibeSpace reads it again every few minutes and at every start; check the storage that holds the data folder. A channel watch by a Task Group, or one that leaves a Task Group out, wakes nobody until it reads; what arrives meanwhile stays in its channel."],
    ["src/server/task-groups-wiring.js", "It is kept exactly as it is: nothing writes it, and it will not read better by itself. Put a backup of it in its place (read within minutes), or move it aside and restart VibeSpace — a start then finds no file and begins with no Task Groups. Until then Task Groups are not shown and nothing is recorded. A channel watch by a Task Group, or one that leaves a Task Group out, wakes nobody until it reads; what arrives meanwhile stays in its channel."],
  ]);
  const planted = pastKeysOf(REL_SIX.map(([, x]) => x));
  ok(planted.length === 6 && REL_SIX.every(([, x]) => planted.includes(x)),
    'RED (r6744 / r6761): the NOW leg\'s check over a PLANTED reading — the release 2.369.426\'s six, typed as filed — names all six: the leg fails the day a producer files one again', REL_SIX.map(([f, x]) => `${f} ${x.length}`));
  ok(SWN.filings.some((x) => x.pass) && SWN.filings.some((x) => x.recv === 'forYou' && x.words.size > 0),
    'stored words: a pass-through adapter (`forYou: { add(…, item) }`) stores what its callers hand in — and its callers (forYou.add) are filings the census reads', SWN.filings.filter((x) => x.pass).map((x) => `${x.f}:${x.line}`));
  // CLOSURE 4 (item 1): THE CENSUS FOLLOWS A HANDLE TO ITS STORE — the store and its filing methods read from the tree; every call of
  // them carrying words placed; an unplaced receiver RED by its file and line
  ok(SWN.store === 'src/user-todos.js UserTodoManager' && ['add', 'redrawItem'].every((m) => SWN.filing.includes(m)),
    'stored words (closure 4): the store is read from the tree — src/user-todos.js\'s class; its filing methods are the ones that take an item\'s i18n (add, redrawItem)', { store: SWN.store, filing: SWN.filing });
  for (const c of SWN.unplaced) ok(false, `stored words (closure 4): ${c.f}:${c.line} ${c.recv}.${c.method}(…) files words on a receiver the census cannot place — ${c.place.how}`, { carries: c.carries });
  ok(SWN.unplaced.length === 0 && SWN.filings.length >= 100,
    `stored words (closure 4): every call of the store's filing methods that carries words is PLACED — at the store (its own object, an adapter, a handle the tree sets to it) or known not to be the store (${SWN.cands.length} calls: ${SWN.filings.length} at the store, ${SWN.notStore.length} not, ${SWN.unplaced.length} unplaced)`, SWN.unplaced.map((c) => `${c.f}:${c.line} ${c.recv}`));
  const ALIASED = ['src/server/oat-identity.js', 'src/server/engine-distribution.js', 'src/plugins/frp.js', 'src/server/browser-dialogs.js', 'src/user-todos.js'];
  ok(ALIASED.every((f) => SWN.filings.some((x) => x.f === f && x.words.size > 0)),
    'stored words (closure 4): the producers that file through a handle spelled otherwise are filings, with their words — oat-identity (`t = T()`), engine-distribution (`ut = T()`), the frp plugin (`ut = forYou()`, its words from relay-token.js), browser-dialogs (`forYou.add?.(`), the store\'s own notice (`this.add`)',
    ALIASED.filter((f) => !SWN.filings.some((x) => x.f === f && x.words.size > 0)));
  // A FILING THE STORE REFUSES (its i18n.detail not an array of lines: add() throws, the item is never filed) is NAMED — the known
  // one is a debt (the sign-in ask, browser-dialogs promptAsk); another is red, and a fix of it removes its row
  const REFUSED_DEBT = [];   // the sign-in ask's row left at the restack for 2.369.412: B-ebb7 (2.369.410) files it, its detail an array of lines
  const refusedNow = SWN.filings.filter((x) => x.refused && x.refused.length).map((x) => `${x.f} «${[...x.words][0] || '?'}»`).sort();
  if (refusedNow.length) console.log(`  · ${refusedNow.length} filing(s) the store refuses (i18n.detail not an array of lines — never filed): ${refusedNow.join(', ')}`);
  ok(JSON.stringify(refusedNow) === JSON.stringify(REFUSED_DEBT),
    'stored words (closure 4): a filing the store REFUSES (i18n.detail not an array of lines — add() throws, the item is never filed) is named: none since B-ebb7 filed the sign-in ask (REFUSED_DEBT empty) — a new one is red', refusedNow);
  // CONTROLS: a planted producer that files its words through a model (a constant, a WORDS param, a helper handed to .map BY NAME),
  // beside a live route answer in the same model — the census finds the three stored keys and never the answer
  const PLANT_STORE = ['src/user-todos.js', "'use strict';\nclass UserTodoManager { add(key, { text, i18n } = {}) { return key; } redrawItem(pred, { i18n } = {}) { return pred; } }\nmodule.exports = { UserTodoManager };\n"];
  const PLANT = new Map([
    PLANT_STORE,
    ['server.js', "'use strict';\nconst { UserTodoManager } = require('./src/user-todos.js');\nconst userTodos = new UserTodoManager();\nrequire('./src/server/zz-plant.js').create({ userTodos });\n"],
    ['src/zz-plant-model.js', "'use strict';\nconst i18nKey = (s) => s;\nconst A = i18nKey('Planted stored sentence {n}.');\nconst B = Object.freeze({ gone: 'Planted detail line.' });\nfunction strip(l) { return { key: l.key, ...(l.params ? { params: l.params } : {}) }; }\nfunction words(n) { const lines = [{ key: B.gone }]; return { text: 'x', i18n: { text: { key: A, params: { n, what: { key: 'Planted words param.' } } }, detail: lines.map(strip) } }; }\nfunction answer(res) { res.json({ error: { key: i18nKey('Planted live answer.') } }); }\nmodule.exports = { words, answer };\n"],
    ['src/server/zz-plant.js', "'use strict';\nconst M = require('../zz-plant-model.js');\nfunction create({ userTodos }) { const file = (n) => { const w = M.words(n); userTodos.add('k', { origin: 'server', text: w.text, i18n: w.i18n }); }; return { file }; }\nmodule.exports = { create };\n"],
  ]);
  const SWP = storedWordsReader({ files: PLANT, acorn: acornS });
  // CONTROLS (closure 4): a handle spelled otherwise (a `todos` getter, called through a local `T()`), a plugin's host handle `h`
  // whose road the reader cannot see (placed by the handle name the wiring sets: forYou), a receiver it cannot place (RED by its
  // file and line), a class's own add (not the store)
  const PLANT2 = new Map([
    PLANT_STORE,
    ['server.js', "'use strict';\nconst { UserTodoManager } = require('./src/user-todos.js');\nconst userTodos = new UserTodoManager();\nrequire('./src/server/zz-aliased.js').create({ todos: () => userTodos });\nclass Plugins { constructor(opts) { this.opts = opts; } }\nnew Plugins({ forYou: () => userTodos });\n"],
    ['src/server/zz-aliased.js', "'use strict';\nfunction create({ todos = () => null } = {}) { const T = () => { try { return typeof todos === 'function' ? todos() : todos; } catch { return null; } }; return { file() { const t = T(); if (t) t.add('k', { origin: 'server', text: 'x', i18n: { text: { key: 'Planted aliased sentence.' } } }); } }; }\nmodule.exports = { create };\n"],
    ['src/plugins/zz-plugin.js', "'use strict';\nmodule.exports = { id: 'zz', create(h) { const fy = () => (h.opts && typeof h.opts.forYou === 'function' ? h.opts.forYou() : null); return { file() { const u = fy(); if (u) u.add('p', { origin: 'plugin', i18n: { text: { key: 'Planted plugin sentence.' } } }); } }; } };\n"],
    ['src/server/zz-unplaced.js', "'use strict';\nfunction relay(out) { out.add('k', { origin: 'server', text: 'x', i18n: { text: { key: 'Planted unplaced sentence.' } } }); }\nmodule.exports = { relay };\n"],
    ['src/server/zz-box.js', "'use strict';\nclass Box { add(k, v) { return [k, v]; } }\nconst bx = new Box();\nbx.add('k', { text: 'not a For-you item' });\nmodule.exports = {};\n"],
  ]);
  const SW2 = storedWordsReader({ files: PLANT2, acorn: acornS });
  const w2 = [...SW2.words.keys()].sort();
  ok(JSON.stringify(w2) === JSON.stringify(['Planted aliased sentence.', 'Planted plugin sentence.']) && SW2.unplaced.length === 1 && SW2.unplaced[0].f === 'src/server/zz-unplaced.js' && SW2.unplaced[0].line === 2
    && SW2.notStore.length === 1 && SW2.notStore[0].f === 'src/server/zz-box.js' && ['todos', 'forYou'].every((n) => SW2.handles.some((h) => h.name === n)),
    'CONTROL (closure 4): the census follows a handle spelled otherwise to the store (`t = T()` over a `todos` getter; a plugin\'s `h.opts.forYou()` by the handle name the wiring sets), names an unplaced receiver by its file and line, and a class\'s own add is not the store',
    { words: w2, how: SW2.cands.map((c) => `${c.f}:${c.line} ${c.place.kind} ${c.place.how}`.slice(0, 140)), handles: SW2.handles.map((h) => h.name) });
  // A PROVIDED DOOR (B-50cc): what src/ws-create.js files by callOp('forYou', …) through the function that src/server/mounts-plugins-wiring.js provides
  const STATED = require(path.join(REPO, 'src/stated-picks.js')), RCY = require(path.join(REPO, 'src/resume-continuity.js')), DOOR_KEYS = [RCY.RAN_GONE_ON, RCY.RAN_GONE, STATED.LEFT_HERE, STATED.LEFT_GONE, STATED.LEFT_BY_FORK, STATED.LEFT_UNKNOWN];
  const doorOf = (S) => { const l = S.filings.filter((x) => x.f === 'src/server/mounts-plugins-wiring.js'); return DOOR_KEYS.filter((k) => !l.some((x) => x.words.has(k))).map((k) => k.slice(0, 60)); };
  ok(DOOR_KEYS.every((k) => typeof k === 'string' && k.length > 20) && doorOf(SWN).length === 0, 'stored words (B-50cc): the six sentences of an account that was removed, filed by callOp(\'forYou\', …) through a door another module provides, are read where that door files them', doorOf(SWN));
  const PLANT3 = new Map([
    PLANT_STORE,
    ['server.js', "'use strict';\nconst { UserTodoManager } = require('./src/user-todos.js');\nconst userTodos = new UserTodoManager();\nrequire('./src/server/zz-ops.js').provide({ forYou: (key, item) => userTodos.add(key, { ...item, origin: 'server' }) });\nrequire('./src/server/zz-ops.js').provide({ rename: (key, item) => [key, item] });\n"],
    ['src/server/zz-ops.js', "'use strict';\nlet shared = {};\nfunction provide(part) { shared = { ...shared, ...part }; }\nfunction callOp(op, ...args) { return shared[op](...args); }\nmodule.exports = { provide, callOp };\n"],
    ['src/server/zz-other.js', "'use strict';\nfunction callOp(op, ...args) { return [op, args]; }\nmodule.exports = { callOp };\n"],
    ['src/server/zz-caller.js', "'use strict';\nconst GONE = 'Planted sentence behind a door.';\nfunction say(id) { require('./zz-ops.js').callOp('forYou', id, { text: 'x', i18n: { text: { key: GONE } } }); require('./zz-ops.js').callOp('rename', id, { i18n: { text: { key: 'Never stored: another door.' } } }); require('./zz-other.js').callOp('forYou', id, { i18n: { text: { key: 'Never stored: another module.' } } }); }\nmodule.exports = { say };\n"],
  ]);
  const SW3 = storedWordsReader({ files: PLANT3, acorn: acornS }), SW3R = storedWordsReader({ files: PLANT3, acorn: acornS, doors: false });
  ok(JSON.stringify([...SW3.words.keys()]) === JSON.stringify(['Planted sentence behind a door.']) && SW3.filings.length === 1 && SW3.filings[0].f === 'server.js' && !SW3.filings[0].open.length && SW3R.words.size === 0,
    'CONTROL (B-50cc): a planted sentence behind such a door is read, one of another door or of another module\'s callOp is not; the reader without that road (RED) finds none, and a sentence reworded there would be red nowhere', { read: [...SW3.words.keys()], without: [...SW3R.words.keys()] });
  const plantWords = [...SWP.words.keys()].sort();
  ok(JSON.stringify(plantWords) === JSON.stringify(['Planted detail line.', 'Planted stored sentence {n}.', 'Planted words param.']) && SWP.filings.length === 1 && !SWP.filings[0].open.length,
    'CONTROL: the census follows a planted producer into its model — the text\'s key, a WORDS param, a detail line built by a helper handed to .map by name — and never counts the model\'s live route answer', plantWords);
  // THE LAW, one function: a sentence the release stored (with its rows there) keeps its zh and ja rows now, and is filed by a
  // producer now or NAMED in STORED_WORDS_LEGACY
  const lawOf = (relStored, nowStored, zh, ja, leg) => { const named = new Set(Object.values(leg).map((e) => e.key)); return [...relStored].flatMap((x) => { const rows = has(zh, x) && has(ja, x), ok1 = nowStored.has(x) || named.has(x); return rows && ok1 ? [] : [{ s: x, rows, named: named.has(x), filedNow: nowStored.has(x) }]; }); };
  const PS = 'Planted stored sentence {n}.';
  const lawRed = lawOf(new Set([PS]), new Set(), {}, {}, {}), lawGreen = lawOf(new Set([PS]), new Set(), { [PS]: '种下' }, { [PS]: '植えた' }, { p: { key: PS } });
  ok(lawRed.length === 1 && lawRed[0].s === PS && !lawRed[0].rows && lawGreen.length === 0, 'CONTROL: a planted stored sentence reworded since its release is RED by its words (no rows, no legacy row); its rows kept and its legacy row named, it is green', { lawRed, lawGreen });
  // THE RELEASE (closure 4, item 2 — by ANCESTRY, never by a subject's words): the newest commit at or below HEAD that changed
  // package.json's "version" line (git log -G) and whose version differs from its parent's (the content, read with git cat-file) — the
  // release this tree was cut from (a lane never bumps the version); a HEAD that is such a commit (a release commit) is checked against
  // the release before it. A commit the clone holds without its parent (the edge of a shallow clone) is no release: a named SKIP
  const { spawnSync } = await import('node:child_process');
  const git = (...a) => { try { return execFileSync('git', ['-C', REPO, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 }).trim(); } catch { return null; } };
  const versionOf = (txt) => { try { return JSON.parse(txt).version || null; } catch { return null; } };
  const pkgsAt = (specs) => {   // spec → package.json's text (null: the clone does not hold it); null when cat-file itself fails
    const pc = spawnSync('git', ['-C', REPO, 'cat-file', '--batch'], { input: specs.join('\n') + '\n', maxBuffer: 1 << 24 });
    if (pc.status !== 0 || !pc.stdout) return null;
    const out = new Map();
    for (let off = 0, i = 0; off < pc.stdout.length && i < specs.length; i++) { const nl = pc.stdout.indexOf(10, off); const h1 = pc.stdout.slice(off, nl).toString().split(' '); if (h1[1] !== 'blob') { out.set(specs[i], null); off = nl + 1; continue; } const size = Number(h1[2]); out.set(specs[i], pc.stdout.slice(nl + 1, nl + 1 + size).toString('utf8')); off = nl + 1 + size + 1; }
    return out;
  };
  const headSha = git('log', '-1', '--format=%H', 'HEAD');
  const bumps = (git('log', '--format=%H %P', '-G"version":', '-n', '12', 'HEAD', '--', 'package.json') || '').split('\n').filter(Boolean).map((l) => l.split(' '));
  let relSha = null, relVer = null, edge = null;
  for (const [sha, parent] of bumps) {
    if (sha === headSha) continue;   // HEAD a release commit: checked against the release before it
    if (!parent) { edge = sha; break; }   // the clone's edge (or the first commit): nothing to compare its version with
    const pk = pkgsAt([`${sha}:package.json`, `${parent}:package.json`]);
    const v = pk && versionOf(pk.get(`${sha}:package.json`)), pv = pk && versionOf(pk.get(`${parent}:package.json`));
    if (v && pv && v !== pv) { relSha = sha; relVer = v; break; }
  }
  let relStored = null;
  if (!relSha) {
    const shallow = git('rev-parse', '--is-shallow-repository') === 'true', depth = Number(git('rev-list', '--count', 'HEAD')) || 0;
    const why = shallow ? (depth === 1 ? 'a depth-1 clone' : `a shallow clone of ${depth} commits`) : edge ? 'the history holds no version change with its parent' : 'no commit at or below HEAD changed the version';
    SKIPS.push(`the release comparison (${why})`);
    console.log(`  ~ SKIP: stored words against the release this tree was cut from — ${why}: no commit at or below HEAD that changed package.json's version is here with its parent; the census of this tree, its legacy rows and its controls stand`);
  } else {
    console.log(`  · the release this tree was cut from (by ancestry: the newest commit at or below HEAD that changed package.json's version): ${relSha.slice(0, 9)} (${relVer})`);
    const list = [...(git('ls-tree', '-r', '--name-only', relSha, '--', 'src') || '').split('\n').filter((f) => f.endsWith('.js') && (/^src\/lib\/i18n-(zh|ja)\.js$/.test(f) || (!f.startsWith('src/lib/') && !/^i18n/.test(path.posix.basename(f))))), 'server.js'];
    const changed = new Set((git('diff', '--name-only', '--no-renames', relSha, '--', 'src', 'server.js') || '').split('\n'));
    const want = list.filter((f) => f.startsWith('src/lib/') || !NOW.has(f) || changed.has(f));
    const blobs = new Map();
    const cat = spawnSync('git', ['-C', REPO, 'cat-file', '--batch'], { input: want.map((f) => `${relSha}:${f}`).join('\n') + '\n', maxBuffer: 1 << 28 });
    if (cat.status !== 0) console.log(`  ~ SKIP: the release's blobs could not be read (git cat-file answered ${cat.status}) — its stored-words legs below go red by name`);
    for (let off = 0, i = 0; cat.status === 0 && cat.stdout && off < cat.stdout.length && i < want.length; i++) { const nl = cat.stdout.indexOf(10, off); const head1 = cat.stdout.slice(off, nl).toString().split(' '); if (head1[1] !== 'blob') { off = nl + 1; continue; } const size = Number(head1[2]); blobs.set(want[i], cat.stdout.slice(nl + 1, nl + 1 + size).toString('utf8')); off = nl + 1 + size + 1; }
    const REL = new Map(list.filter((f) => !f.startsWith('src/lib/')).map((f) => [f, blobs.has(f) ? blobs.get(f) : NOW.get(f)]));
    const keysOf = (txt) => new Set([...String(txt || '').matchAll(/^  ("(?:[^"\\]|\\.)*"): /gm)].map((m) => { try { return JSON.parse(m[1]); } catch { return JSON.parse(m[1].replace(/\\'/g, "'")); } }));
    const relZh = keysOf(blobs.get('src/lib/i18n-zh.js'));
    const SWR = storedWordsReader({ files: REL, acorn: acornS, shared: SHARED });
    // r6729 (主开发, on lane bl-vault's ask in the B-3dc8 U3 follow): A RELEASE's STORED WORDS ARE READ AS ITS STORE KEPT THEM. The ONE store
    // this census reads (closure 4: the For-you item store, src/user-todos.js UserTodoManager — add / redrawItem) keeps every i18n LINE it
    // files (the head `text`, each `detail` line and its `more`, `fold`, `source`) through ONE door, its normalizeI18n's `line`, which cuts a
    // key at the store's bound: read from the RELEASE's own store file (its literal or its named number), held equal to the store's export
    // (src/user-todos.js I18N_KEY_MAX, never typed here). A sentence the release filed past it was STORED CUT — a text no dictionary knew —
    // so the update loses nothing of it: it is EXCUSED, printed by name at every run, and each must be one of PAST_BOUND_NAMED (a new one
    // is red). No legacy row and no row for a cut text: the items a 2.369.426 hub filed with them stay as they are (English, cut) and age
    // out. A door that keeps a key whole cuts nothing, and an unread door excuses nothing (both: CONTROLS below).
    const doorOf = (src) => {   // → { bound, parts } (bound Infinity: a door that keeps the key whole) | null (the door unread)
      const fn = /\nfunction normalizeI18n\(x\) \{[\s\S]*?\n\}\n/.exec(String(src || ''));
      const ln = fn && /\n  const line = \(l, what\) => \{[\s\S]*?\n  \};/.exec(fn[0]);
      if (!ln) return null;
      const parts = [/const out = \{ text: line\(x\.text, 'text'\) \}/, /line\(l, `detail\[\$\{i\}\]`\)/, /out\.source = \{ key: line\(x\.source, 'source'\)\.key \}/].every((re) => re.test(fn[0]));
      const m = /const out = \{ key: l\.key(?:\.slice\(0, (\d+|[A-Z][A-Z0-9_]*)\))? \}/.exec(ln[0]);
      if (!m) return null;
      if (!m[1]) return { bound: Infinity, parts };
      const n = /^\d+$/.test(m[1]) ? Number(m[1]) : Number((new RegExp(`\\nconst ${m[1]} = (\\d+);`).exec(String(src)) || [])[1]);
      return Number.isInteger(n) && n > 0 ? { bound: n, parts } : null;
    };
    const storedOf = (keys, zhKeys, door) => new Set([...keys].map((x) => (door && x.length > door.bound ? x.slice(0, door.bound) : x)).filter((x) => zhKeys.has(x)));
    const pastOf = (keys, zhKeys, door) => [...keys].filter((x) => door && x.length > door.bound && zhKeys.has(x));
    const PAST_BOUND_NAMED = Object.freeze([   // r6729 (2) / r6744: the release's SIX, by their filing producer and opening words
      ['src/server/vault-paste-door.js', 'It said it needs it for: {hosts}. If you paste it, the conversation that asked '],
      ['src/server/vault-paste-door.js', 'It said it needs it for: {hosts}. If you save the file, the conversation that asked '],
      ['src/server/host-key-watch.js', 'If you did not reinstall it, make it dial out again '],
      ['src/server/usage-pool-engine.js', '{member} ({provider}) was deleted and no other {provider} account in pool "{pool}" can take this conversation, so nothing moved it. Allow once '],
      ['src/server/task-groups-wiring.js', 'It is kept exactly as it is: nothing writes it. Until it reads, Task Groups are not shown '],   // r6744: the Task Groups holds' two
      ['src/server/task-groups-wiring.js', 'It is kept exactly as it is: nothing writes it, and it will not read better by itself. '],
    ]);
    const namedOf = (x, at) => PAST_BOUND_NAMED.find(([f, s]) => x.startsWith(s) && (at || []).some((w) => w.startsWith(`${f}:`))) || null;
    const printPast = (list, at) => list.map((x) => `«${x.slice(0, 64)}…» (${x.length} characters, filed at ${(at(x) || [])[0] || '?'})`).join(' · ');
    const relDoor = doorOf(REL.get('src/user-todos.js'));
    ok(!!relDoor && relDoor.parts && relDoor.bound === KEY_MAX,
      `stored words (r6729): the release ${relVer}'s store files every i18n line (the head, each detail line, the source) through ONE door that cuts a key at ${relDoor ? relDoor.bound : '?'} characters — read from its own src/user-todos.js; the store's export says I18N_KEY_MAX ${KEY_MAX}`, relDoor);
    const pastBound = pastOf(SWR.words.keys(), relZh, relDoor);
    relStored = storedOf(SWR.words.keys(), relZh, relDoor);
    console.log(`  · EXCUSED (r6729): the release ${relVer} filed ${pastBound.length} sentence(s) past its store's bound — stored cut, a text no dictionary knew; nothing of them is lost by the update: ${printPast(pastBound, (x) => SWR.words.get(x)) || 'none'}`);
    const unnamed = pastBound.filter((x) => !namedOf(x, SWR.words.get(x)));
    // r6761: a leg that reads the LAST RELEASE never turns red because a release was cut — read over the release, each key past the bound
    // is NAMED and they are AT MOST the list's size (a release with the U3 follow files none: 0, green); the six named are the six planted
    const relPast = pastKeysOf(SWR.words.keys());
    ok(relPast.every((x) => namedOf(x, SWR.words.get(x))) && relPast.length <= PAST_BOUND_NAMED.length && PAST_BOUND_NAMED.length === REL_SIX.length && PAST_BOUND_NAMED.every(([f, s0]) => REL_SIX.some(([f2, x]) => f2 === f && x.startsWith(s0))),
      `stored words (r6744 / r6761): the NOW leg's check over the release ${relVer}'s reading — each of its ${relPast.length} key(s) past the bound is a named row (at most ${PAST_BOUND_NAMED.length}, the six planted above); a release with the U3 follow files none`, relPast.filter((x) => !namedOf(x, SWR.words.get(x))).map((x) => `${x.slice(0, 50)}… (${x.length})`));
    const notMet = PAST_BOUND_NAMED.filter(([f, s]) => !pastBound.some((x) => x.startsWith(s) && (SWR.words.get(x) || []).some((w) => w.startsWith(`${f}:`))));
    if (notMet.length) console.log(`  · PAST_BOUND_NAMED rows the release ${relVer} no longer files: ${notMet.map(([f, s]) => `${f} «${s.slice(0, 40)}…»`).join(' · ')} (a release with the U3 follow files none — the rows may go)`);
    ok(unnamed.length === 0 && pastBound.length <= PAST_BOUND_NAMED.length && PAST_BOUND_NAMED.length === 6,
      `stored words (r6729 / r6744): each of the ${pastBound.length} sentence(s) the release ${relVer} filed past its store's bound is one of the ${PAST_BOUND_NAMED.length} named rows (the release's six) — a new one is red here, never excused unseen`, unnamed.map((x) => `${x.slice(0, 90)} (${(SWR.words.get(x) || [])[0]})`));
    {   // r6729 (3): THE CONTROLS — the excuse cannot hide what the law catches
      const door = { bound: KEY_MAX, parts: true };
      const OVER = `{machine} answered with a planted sentence one past the store's bound ${'x'.repeat(KEY_MAX)}`, UNDER = '{machine} answered with a planted sentence under the store\'s bound, its zh and ja rows gone.';
      const rel = new Set([OVER, UNDER]), at = () => ['src/server/zz-planted.js:1'];
      const st = storedOf(rel, rel, door), past = pastOf(rel, rel, door);
      ok(!st.has(OVER) && past.length === 1 && past[0] === OVER && printPast(past, at).includes(OVER.slice(0, 64)) && !namedOf(OVER, at()),
        'CONTROL (r6729): a planted release sentence OVER the bound, filed through the cutting door, is EXCUSED and PRINTED by name — and, named in no row, it is red as a new one', { stored: [...st].map((x) => x.slice(0, 40)), past: past.length });
      ok(st.has(UNDER) && lawOf(st, new Set(), ZH, JA, {}).some((x) => x.s === UNDER),
        'CONTROL (r6729): a planted release sentence UNDER the bound whose rows are gone is STILL RED (the census\'s own law untouched)', [...st].map((x) => x.slice(0, 40)));
      const src0 = String(REL.get('src/user-todos.js') || ''), whole = src0.replace(/const out = \{ key: l\.key\.slice\(0, (?:\d+|[A-Z][A-Z0-9_]*)\) \}/, 'const out = { key: l.key }');
      const wd = whole !== src0 ? doorOf(whole) : null;
      ok(!!wd && wd.bound === Infinity && storedOf(rel, rel, wd).has(OVER) && pastOf(rel, rel, wd).length === 0 && lawOf(storedOf(rel, rel, wd), new Set(), ZH, JA, {}).some((x) => x.s === OVER),
        'CONTROL (r6729): where a door stores a key WHOLE (the release\'s own store planted with its cut taken out), a long sentence through it is read whole — and, its rows gone, RED', wd);
      const nd = doorOf(src0.replace(/\nfunction normalizeI18n\(x\) \{/, '\nfunction normalizeI18nGone(x) {'));
      ok(nd === null && pastOf(rel, rel, nd).length === 0 && storedOf(rel, rel, nd).has(OVER),
        'CONTROL (r6729): a store whose door cannot be read EXCUSES NOTHING (every sentence read whole) — and the door\'s own leg above is red by name', nd);
    }
    const lost = [...relStored].filter((x) => !storedNow.has(x));
    const gone = [...relZh].filter((k) => !has(ZH, k));
    console.log(`  · the release ${relSha.slice(0, 9)} (${relVer}): ${SWR.filings.length} filings stored ${relStored.size} sentences with a zh row; ${lost.length} are filed by no producer now; ${gone.length} of its zh rows are gone now — ${gone.filter((k) => SWR.words.has(k)).length} of them stored (the census decides, not a judgment)`);
    ok(relZh.size > 5000 && SWR.filings.length >= 60 && !SWR.exhausted && SWR.converged && SWR.filings.every((x) => !x.unparsed && !x.open.length),
      `stored words: the release ${relVer} is read the same way (its dictionaries and every filing of its producers)`, { zh: relZh.size, n: SWR.filings.length, open: SWR.filings.filter((x) => x.unparsed || x.open.length).map((x) => `${x.f}:${x.line}`).slice(0, 6) });
    const red = lawOf(relStored, storedNow, ZH, JA, LEG);
    for (const x of red) ok(false, `stored words (closure 3): «${x.s.slice(0, 110)}…» — a ${relVer} hub stored it (${(SWR.words.get(x.s) || []).slice(0, 2).join(', ')}); an item it filed is drawn after the update, so it keeps its zh and ja rows and, filed by no producer now, is a NAMED legacy row`, { rows: x.rows, named: x.named, filedNow: x.filedNow });
    ok(red.length === 0, `stored words (closure 3): each of the ${relStored.size} sentences the release ${relVer} stored keeps its zh and ja rows now; the ${lost.length} no producer files any more are named legacy rows`, red.map((x) => x.s.slice(0, 90)));
    ok(Object.values(LEG).every((e) => e.left !== relVer || relStored.has(e.key)), `stored words: every legacy row left in ${relVer} is a sentence that release STORED (read from it, never picked)`, Object.entries(LEG).filter(([, e]) => e.left === relVer && !relStored.has(e.key)).map(([k]) => k));
    // THE LAW OF `left` (主开发 r126): it names the LAST release that STORED the sentence — so a sentence the release this tree was cut
    // from stored (no producer files it now) is named with THAT release, never an older one; and (the leg above) a row naming it
    // must be one that release stored, never the release its producer stopped in
    const lastLaw = (L) => Object.entries(L).filter(([, e]) => relStored.has(e.key) && e.left !== relVer).map(([k, e]) => `${k}: left ${e.left}`);
    ok(lastLaw(LEG).length === 0, `stored words: a legacy row whose sentence the release ${relVer} stored names ${relVer} — the LAST release that stored it`, lastLaw(LEG));
    { const k0 = [...relStored][0]; ok(!!k0 && lastLaw({ planted: { left: '2.369.400', filedBy: 'src/foryou-actions.js', key: k0 } }).length === 1, `CONTROL: a row naming an OLDER release for a sentence ${relVer} stored is red by its name`); }
  }
  // EACH LEGACY ROW: its release, its producer, its two rows, filed by no producer now — and an item stored with it says it in zh / ja.
  // «Filed» is a PRODUCER's filing (the census above); a page may still say the sentence by itself (ui-plain-words vault-7: the login
  // card stopped filing LOGIN_ONLY, the add door's own hint still says it) — said in the row's leg name, never red (the move -moved3)
  const judgeLegacy = (e) => {
    const params = Object.fromEntries([...String(e.key).matchAll(/\{(\w+)\}/g)].map((m) => [m[1], m[1] === 'account' ? 'UCI Max' : m[1] === 'since' ? '10/8/26, 1:30 PM' : 3]));
    const item = { id: 'ut-1', text: 'x', i18n: { text: { key: e.key, params }, detail: [{ key: e.key, params }] } };
    const say = (dict) => { const said = (l) => UTL.saidLine(l, tOf(dict)); return `${UTL.itemTextOf(item, said)} ${UTL.itemDetailLinesOf(item, said).join(' ')}`; };
    const zh = say(ZH), ja = say(JA);
    const d = { named: !!require(path.join(REPO, 'src/changelog-style.js')).numberOf(e.left) && typeof e.filedBy === 'string' && fs.existsSync(path.join(REPO, e.filedBy)), rows: has(ZH, e.key) && has(JA, e.key), filedNow: storedNow.has(e.key), saidNow: words.has(e.key), english: sentence.test(zh) || sentence.test(ja), zh: zh.slice(0, 90), ja: ja.slice(0, 90) };
    return { ...d, pass: d.named && d.rows && !d.filedNow && !d.english };
  };
  for (const [name, e] of Object.entries(LEG)) {
    const d = judgeLegacy(e);
    ok(d.pass, `stored words: legacy «${name}» (left in ${e.left}, filed by ${e.filedBy}${d.saidNow ? '; a page still says it by itself' : ''}) — its key keeps its zh and ja rows, no producer files it now, and an item stored with it says it in zh / ja, not English`, d);
  }
  // CONTROL (the move -moved3, 主开发 04:23Z): a planted legacy row whose sentence a producer FILES now is red by that alone
  {
    const filedKey = [...storedNow].find((k) => has(ZH, k) && has(JA, k) && !Object.values(LEG).some((e) => e.key === k));
    const dp = filedKey ? judgeLegacy({ left: '2.369.410', filedBy: 'src/foryou-actions.js', key: filedKey }) : null;
    ok(!!dp && dp.filedNow && dp.named && dp.rows && !dp.pass, 'CONTROL: a planted legacy row whose sentence a producer files now is RED (its rows kept, its release named — filed now is enough)', dp && { key: String(filedKey).slice(0, 60), filedNow: dp.filedNow });
  }
  // #4 the overage refusal is a need with its door (a rewording had taken it out of the net): the row, present, its door beside the chip
  const UI = TABLES.find((x) => x.scope === 'ui').T;
  const ov = UI.NEEDS.find((r) => r.id === 'overage-turns');
  const ovSentence = 'Automatic turns are refused on this account while it bills paid overage (a Spending setting can allow them).';
  const UM = fs.readFileSync(path.join(REPO, 'src/lib/usage-meter.js'), 'utf8');
  ok(!!ov && !!ov.door.present && UI.needOf(ovSentence) === ov && UI.inNet(ovSentence) && (ov.door.via || {})['src/lib/usage-source.js'] === 'src/lib/usage-meter.js'
    && /ovc\.kind === 'inUse' && !turnsAllowed \? ` <button type="button" class="mounts-btn need-door usage-spend-door" data-door="settings:spend\.allowOverageTurns">\$\{escHtml\(t\('Allow automatic turns…'\)\)\}<\/button>`/.test(UM)
    && /const sp = e\.target\.closest\('\.usage-spend-door'\);[^\n]*\n\s*if \(sp\) \{ e\.stopPropagation\(\); const d = settingsDoor\(this, 'spend\.allowOverageTurns'/.test(UM),
    'overage (verifier #4, picks 3–6): «Automatic turns are refused … (a Spending setting can allow them)» is a present row again — «Allow automatic turns…» beside the Credits chip in the usage popup opens the Spending row that allows them', ov && ov.door);
  // closure 3 (item 4): the door names an act STILL TO DO — drawn only while spend.allowOverageTurns is off (the popup's chip line,
  // evaluated with the setting off and on)
  // closure 4 (item 4): the chip's TIP is worded by the same setting (the popup hands it to overageChip) — the three lines, evaluated
  // with the real overageChip (src/lib/usage-source.js) and the setting off and on
  const US = await imp('src/lib/usage-source.js');
  const ovLine = (UM.match(/^[ \t]*const turnsAllowed = [^\n]*\n[ \t]*const ovc = overageChip\([^\n]*\n[ \t]*if \(ovc\) parts\.push\([^\n]*\n/m) || [''])[0];
  const drawOv = (allowed) => { const parts = []; try { new Function('parts', 'snap', 'overageChip', 'overageState', 'creditsChipHtml', 'escHtml', 't', 'UI_ICONS', ovLine).call({ settings: { get: (k) => (k === 'spend.allowOverageTurns' ? allowed : undefined) } }, parts, {}, US.overageChip, () => ({ inUse: 'yes' }), (c) => `<chip tip="${c.tip}">`, (x) => String(x), (x) => x, { money: '' }); } catch (e) { return 'THREW ' + e.message; } return parts.join(''); };
  const ovOff = drawOv(false), ovOn = drawOv(true);
  ok(/^<chip tip="[^"]*"> <button [^>]*usage-spend-door/.test(ovOff) && /^<chip tip="[^"]*">$/.test(ovOn), 'overage (closure 3, item 4): «Allow automatic turns…» is drawn beside the in-use Credits chip only while spend.allowOverageTurns is OFF — with it on, the chip alone', { off: ovOff.slice(0, 220), on: ovOn.slice(0, 220) });
  const RUN = 'Automatic turns still run on this account while it bills paid overage (its Spending setting allows them).';
  ok(ovOff.includes(ovSentence) && !ovOff.includes(RUN) && ovOn.includes(RUN) && !/refused/.test(ovOn)
    && US.overageChip({ inUse: 'yes' }).tip.includes(ovSentence) && US.overageChip({ inUse: 'yes' }, { turnsAllowed: true }).tip.includes(RUN),
    'overage (closure 4, item 4): the Credits chip\'s tip says what the Spending setting does NOW — «Automatic turns are refused …» while spend.allowOverageTurns is off, «Automatic turns still run …» once it allows them (the popup hands the setting to overageChip)', { off: ovOff.slice(0, 260), on: ovOn.slice(0, 260) });
  ok(ZH['Allow automatic turns…'] === '允许自动回合…' && /自动回合/.test(ZH[RUN] || '') && /自動ターン/.test(JA[RUN] || '') && JA['Allow automatic turns…'] === '自動ターンを許可…',
    'overage (closure 4, item 4): the door and the new tip say «automatic turns» in each dictionary\'s own term — zh 自动回合 («允许自动回合…»), ja 自動ターン', { zh: [ZH['Allow automatic turns…'], ZH[RUN]], ja: [JA['Allow automatic turns…'], JA[RUN]] });
  // #5 the lapsed chip under refresh 'off' is the setting's door — its VISIBLE words say the act (never only its title)
  const MA = fs.readFileSync(path.join(REPO, 'src/lib/manage-agents.js'), 'utf8');
  const cs = MA.indexOf('export function serveLapsedChipHtml('), ce = MA.indexOf('\n}\n', cs);
  let chipOff = '';
  try {
    const chipFn = new Function('t', 'escHtml', 'loginWhenText', 'ROSTER_ICONS', MA.slice(cs, ce + 2).replace(/^export /, '') + '\nreturn serveLapsedChipHtml;')((k, p) => k.replace(/\{(\w+)\}/g, (_, x) => (p && p[x] != null ? p[x] : '')), (x) => String(x), () => '10/8/26, 1:30 PM', { CLOCK: '' });
    chipOff = chipFn({ id: 'sub-1', serve: { state: 'lapsed', since: 1, why: 'x' } }, { mode: 'off' });
  } catch (e) { chipOff = 'THREW ' + e.message; }
  const visible = chipOff.replace(/ title="[^"]*"/g, '').replace(/<[^>]+>/g, '').trim();
  ok(/role="button"/.test(chipOff) && /data-serve-setting="accounts\.onDemandQuotaRefresh"/.test(chipOff) && /· Turn on usage refresh…$/.test(visible) && /^subscription inactive since /.test(visible),
    'lapsed chip (verifier #5, picks 3–6): under usage refresh «off» the chip is the setting\'s door and its visible words say that act («… · Turn on usage refresh…»), as the other chip says «· Re-check»', visible);
  // closure 3 (item 5): the chip's two visible verbs go into its HTML through escHtml (a translation is text, never markup)
  let escOff = '', escMan = '';
  try {
    const chipE = new Function('t', 'escHtml', 'loginWhenText', 'ROSTER_ICONS', MA.slice(cs, ce + 2).replace(/^export /, '') + '\nreturn serveLapsedChipHtml;')((k, p) => (k === 'Turn on usage refresh…' || k === 'Re-check' ? `<b>${k}</b>` : k.replace(/\{(\w+)\}/g, (_, x) => (p && p[x] != null ? p[x] : ''))), (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), () => '10/8/26, 1:30 PM', { CLOCK: '' });
    escOff = chipE({ id: 'sub-1', serve: { state: 'lapsed', since: 1, why: 'x' } }, { mode: 'off' }); escMan = chipE({ id: 'sub-1', serve: { state: 'lapsed', since: 1, why: 'x' } }, { mode: 'manual' });
  } catch (e) { escOff = 'THREW ' + e.message; }
  ok(/ · &lt;b&gt;Turn on usage refresh…&lt;\/b&gt;<\/span>$/.test(escOff) && / · &lt;b&gt;Re-check&lt;\/b&gt;<\/span>$/.test(escMan), 'lapsed chip (closure 3, item 5): «· Turn on usage refresh…» and «· Re-check» go into the chip\'s HTML through escHtml', { off: escOff.slice(-80), manual: escMan.slice(-80) });
}

{ // pick 6, the 390 px picture: a touch row folds to its sentence + ONE trailing door — a pointer's declared door is that door
  const UTR = fs.readFileSync(path.join(REPO, 'src/lib/user-todos-row.js'), 'utf8');
  ok(/const rowDoor = wayOf\(i\);/.test(UTR) && /\(notice \|\| entry\.band\) && rowDoor \? `<button type="button" class="ut-go ut-go-door"[^`]*data-label="\$\{escHtml\(t\(rowDoor\.verb\)\)\}"/.test(UTR),
    'pick 6: on a touch row the trailing door of a pointer with a declared door says ITS verb («Open the Outbox»), not «Chat»');
}

try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { /* a FIFO left by a hung read */ }
const skipped = SKIPS.length ? ` · ${SKIPS.length} skipped by name: ${SKIPS.join('; ')}` : '';
console.log(fail ? `\n${fail} FAILED (${pass} passed)${skipped}` : `\nALL PASS (${pass})${skipped}`);
process.exit(fail ? 1 : 0);
