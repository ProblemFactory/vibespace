// scripts/lib/names-handed-out.mjs: WHAT ONE FILE READS OFF ANOTHER, AND WHAT THAT ONE HANDS OUT (row B-9a0f's follow, 主开发 r19142; the suite: scripts/test-names-handed-out.mjs).
// A name that a module never put into its exports is no error where it is read: it is `undefined`, and the press that calls it ends there. No parser says so, and a reader passes over it, for the function stands in that file.
// By parse, of the texts it is handed: nothing of the product is required and nothing is run.
//   judge({ files, read }) → { finds: [{ at, name, of, how }], open: Map(module → { why, reads: [at + name] }), loose: [at + variable], reads, unparsed }
//     reads:  `const X = require('./x.js')` and X.name in whatever scope X is that one, also where X is given it later (`X = require('./x.js')`, that one alone) · `require('./x.js').name` · a function that brings it (`const X = () => require('./x.js')`, `() => m || (m = require('./x.js'))`) and X().name ·
//             `const { name } = require('./x.js')`, or of such an X · an ES module's import of one of ours, by name or whole (`* as X`)
//     hands out: module.exports = {…}, exports.name =, Object.assign(module.exports, {…}), a spread or a name that stands for an object of the same file, what a function of that file returns, a file handed on whole; an ES module's exports
//     open:   a module whose exports are put together as it runs, of which a name is read that it does not hand out by name: nobody can tell. The suite names each of them
//     loose:  a variable that is given now one module and now something else: which one a read of it meets is not judged. The suite names each of them too
//   What it does not see at all: a module that comes in as an argument, a name put together as it runs (`X[name]`), what hangs on a name of a module (`X.api.name`).
import path from 'node:path';
import { createRequire } from 'node:module';
const acorn = createRequire(import.meta.url)('acorn');
const FN = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression']), SCOPED = new Set(['BlockStatement', 'ForStatement', 'ForInStatement', 'ForOfStatement', 'SwitchStatement', 'CatchClause', 'StaticBlock']), isFn = (n) => !!n && FN.has(n.type), OF_FN = ['name', 'length', 'call', 'apply', 'bind', 'prototype', 'toString'];
/** each node below `n` that `fn` is handed; it says false where it wants none of what is below that one */
const each = (n, fn) => { for (const k in n) { const v = n[k]; if (v === null || typeof v !== 'object') continue; if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string' && fn(x) !== false) each(x, fn); } else if (typeof v.type === 'string' && fn(v) !== false) each(v, fn); } };
const patternNames = (p, out = []) => { if (!p) return out; if (p.type === 'Identifier') out.push(p.name); else if (p.type === 'ObjectPattern') for (const q of p.properties) patternNames(q.type === 'RestElement' ? q.argument : q.value, out); else if (p.type === 'ArrayPattern') for (const q of p.elements) patternNames(q, out); else if (p.type === 'AssignmentPattern') patternNames(p.left, out); else if (p.type === 'RestElement') patternNames(p.argument, out); return out; };
const OURS = /^\.{1,2}\//, reqOf = (n) => (n && n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'require' && n.arguments.length === 1 && n.arguments[0].type === 'Literal' && OURS.test(String(n.arguments[0].value)) ? String(n.arguments[0].value) : null);
const member = (n, obj, prop) => !!n && n.type === 'MemberExpression' && !n.computed && n.object.type === 'Identifier' && n.object.name === obj && (prop === undefined || n.property.name === prop);
const isExports = (n) => member(n, 'module', 'exports') || (!!n && n.type === 'Identifier' && n.name === 'exports'), keyOf = (p) => String(p.key.name ?? p.key.value);
/** what a function brings: `() => require('./x.js')`, also kept in a variable of its own on the way */
const brings = (n) => { const of = (e) => (!e ? null : reqOf(e) || (e.type === 'AssignmentExpression' && ['=', '||=', '??='].includes(e.operator) ? of(e.right) : e.type === 'LogicalExpression' && e.operator !== '&&' && e.left.type === 'Identifier' ? of(e.right) : null)); return isFn(n) && !n.params.length ? of(n.body.type !== 'BlockStatement' ? n.body : n.body.body.length === 1 && n.body.body[0].type === 'ReturnStatement' ? n.body.body[0].argument : null) : null; };

/** ONE FILE, READ ONCE: its scopes, what is read off a name or off a require in it, and all that has to do with its exports */
function readFile(text) {
  const opts = { ecmaVersion: 'latest', allowHashBang: true }; let ast = null, esm = false, error = null;
  try { ast = acorn.parse(text, { ...opts, sourceType: 'script', allowReturnOutsideFunction: true }); } catch { try { ast = acorn.parse(text, { ...opts, sourceType: 'module' }); esm = true; } catch (e) { return { ast: null, error: e.message }; } }
  const r = { ast, esm, error, asks: [], out: [], laid: [], given: [] };
  const put = (scope, name, of) => { scope.names.set(name, of); }, fnOf = (scope) => { while (!scope.fn) scope = scope.up; return scope; };
  (function go(n, parent, scope, arg) {
    const inner = isFn(n) || n.type === 'Program' || SCOPED.has(n.type) ? { up: scope, fn: isFn(n) || n.type === 'Program', names: new Map() } : scope;
    if (isFn(n)) { for (const p of n.params) for (const x of patternNames(p)) put(inner, x, null); if (n.id) put(n.type === 'FunctionDeclaration' ? scope : inner, n.id.name, brings(n) ? { rel: brings(n), called: true } : null); }
    else if (n.type === 'VariableDeclaration') { const at = n.kind === 'var' ? fnOf(scope) : scope; for (const d of n.declarations) { if (d.id.type === 'Identifier') put(at, d.id.name, reqOf(d.init) ? { rel: reqOf(d.init) } : brings(d.init) ? { rel: brings(d.init), called: true } : !d.init || (d.init.type === 'Literal' && d.init.value === null) ? { empty: true } : null); else { for (const x of patternNames(d.id)) put(at, x, null); if (d.id.type === 'ObjectPattern' && d.init) for (const p of d.id.properties) if (p.type !== 'RestElement' && !p.computed) r.asks.push([d.init, scope, keyOf(p), p, 'taken apart']); } } }
    else if (n.type === 'CatchClause') for (const x of patternNames(n.param)) put(inner, x, null);
    else if (n.type === 'ClassDeclaration' && n.id) put(scope, n.id.name, null);
    else if (n.type === 'ImportDeclaration') { const rel = String(n.source.value); for (const s of n.specifiers) { put(scope, s.local.name, s.type === 'ImportNamespaceSpecifier' && OURS.test(rel) ? { rel } : null); if (s.type === 'ImportSpecifier' && OURS.test(rel)) r.asks.push([{ imported: rel }, scope, String(s.imported.name ?? s.imported.value), s, 'imported']); } }
    else if (n.type === 'AssignmentExpression') {
      if (n.left.type === 'Identifier') { r.given.push([n.left.name, scope, reqOf(n.right), n]); if (n.left.name === 'exports' && !esm) r.out.push(n); }
      else if (n.left.type === 'MemberExpression') { if (isExports(n.left) || isExports(n.left.object)) r.out.push(n); else if (n.left.object.type === 'Identifier' && !n.left.computed) r.laid.push([n.left.object.name, n, n.left.property.name]); }
    } else if (n.type === 'CallExpression' && member(n.callee, 'Object') && n.arguments.length > 1) { if (isExports(n.arguments[0])) r.out.push(n); else if (n.callee.property.name === 'assign' && n.arguments[0].type === 'Identifier') r.laid.push([n.arguments[0].name, n, null]); }
    if (n.type === 'MemberExpression' && !n.computed && (n.object.type === 'Identifier' || n.object.type === 'CallExpression') && !(parent && parent.type === 'AssignmentExpression' && arg === 'left')) r.asks.push([n.object, scope, n.property.name, n, parent && parent.type === 'UnaryExpression' && parent.operator === 'typeof' ? 'asked for its kind' : parent && parent.type === 'CallExpression' && arg === 'callee' ? (parent.optional ? 'called if it is there' : 'called') : 'read']);
    for (const k in n) { const v = n[k]; if (v === null || typeof v !== 'object') continue; if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') go(x, n, inner, k); } else if (typeof v.type === 'string') go(v, n, inner, k); }
  })(ast, null, null, null);
  return r;
}

export function judge({ files, read }) {
  const known = new Set(files), kept = new Map(), handed = new Map(), unparsed = [];
  const file = (f) => { if (!kept.has(f)) { const text = read(f), r = readFile(text); if (!r.ast) unparsed.push(`${f}: ${r.error}`); r.text = text; kept.set(f, r); } return kept.get(f); };
  const at = (f, rel) => { const p = path.posix.join(path.posix.dirname(f), rel); return [p, `${p}.js`, `${p}.cjs`, `${p}.mjs`, `${p}/index.js`].find((q) => known.has(q)) || null; };

  function handsOut(f) {
    if (handed.has(f)) return handed.get(f); const r = { names: new Set(), why: null }; handed.set(f, r); const { ast, esm, out, laid } = file(f), open = (why) => { r.why = r.why || why; }; if (!ast) { open('not parsed'); return r; }
    const from = (rel) => { const q = at(f, rel); if (!q) { open('a module outside'); return; } const h = handsOut(q); for (const x of h.names) r.names.add(x); if (h.why) open(h.why); };
    if (esm) {
      for (const n of ast.body) {
        if (n.type === 'ExportNamedDeclaration') { if (n.declaration) { for (const x of n.declaration.declarations ? n.declaration.declarations.flatMap((d) => patternNames(d.id)) : [n.declaration.id.name]) r.names.add(x); } for (const s of n.specifiers) r.names.add(s.exported.name ?? s.exported.value); }
        else if (n.type === 'ExportDefaultDeclaration') r.names.add('default'); else if (n.type === 'ExportAllDeclaration') { if (n.exported) r.names.add(n.exported.name); else from(String(n.source.value)); }
      }
      return r;
    }
    const top = new Map(); for (const n of ast.body) { if (n.type === 'VariableDeclaration') { for (const d of n.declarations) if (d.id.type === 'Identifier') top.set(d.id.name, d.init); } else if (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') top.set(n.id.name, n); }
    const returned = (fn) => { if (fn.body.type !== 'BlockStatement') return [fn.body]; const list = []; each(fn.body, (n) => { if (n.type === 'ReturnStatement' && n.argument) list.push(n.argument); return !isFn(n); }); return list; };
    /** `within`: the function whose own names are looked up first, for what it returns */
    function take(n, depth, within = null) {
      if (!n || depth > 8) { open('put together as it runs'); return; }
      if (n.type === 'ObjectExpression') { for (const p of n.properties) { if (p.type === 'SpreadElement') take(p.argument, depth + 1, within); else if (p.computed) open('a name put together'); else r.names.add(keyOf(p)); } return; }
      if (n.type === 'Identifier') {
        let d = null, root = ast; if (within) each(within.body, (x) => { if (!d && x.type === 'VariableDeclarator' && x.id.type === 'Identifier' && x.id.name === n.name) { d = x.init; root = within; } });
        d = d || top.get(n.name); if (!d) { open('put together as it runs'); return; }
        for (const [name, x, prop] of laid) if (name === n.name && x.start >= root.start && x.end <= root.end) { if (prop) r.names.add(prop); else for (const y of x.arguments.slice(1)) take(y, depth + 1, within); }   // (what is laid on it beside its own braces)
        if (isFn(d) || /^Class/.test(d.type)) { for (const x of OF_FN) r.names.add(x); if (/^Class/.test(d.type)) for (const m of d.body.body) if (m.static && m.key && !m.computed) r.names.add(keyOf(m)); return; } take(d, depth + 1, within); return;
      }
      if (reqOf(n)) { from(reqOf(n)); return; }
      if (n.type === 'CallExpression') {
        if (member(n.callee, 'Object') && ['freeze', 'seal', 'assign'].includes(n.callee.property.name)) { for (const x of n.callee.property.name === 'assign' ? n.arguments : n.arguments.slice(0, 1)) take(x, depth + 1, within); return; }
        const fn = isFn(n.callee) ? n.callee : n.callee.type === 'Identifier' && isFn(top.get(n.callee.name)) ? top.get(n.callee.name) : null; if (fn) { for (const x of returned(fn)) take(x, depth + 1, fn); return; }
      }
      if (isFn(n) || n.type === 'ClassExpression') { for (const x of OF_FN) r.names.add(x); return; }
      if (n.type === 'LogicalExpression') { take(n.left, depth + 1, within); take(n.right, depth + 1, within); return; } if (n.type === 'ConditionalExpression') { take(n.consequent, depth + 1, within); take(n.alternate, depth + 1, within); return; }
      if (n.type === 'AssignmentExpression') { take(n.right, depth + 1, within); return; }
      open('put together as it runs');
    }
    for (const n of out) {
      if (n.type === 'AssignmentExpression') { if (isExports(n.left)) { if (n.right.type !== 'AssignmentExpression' || !isExports(n.right.left)) take(n.right, 0); } else if (n.left.computed) open('a name put together'); else r.names.add(n.left.property.name); continue; }
      const how = n.callee.property.name; if (how === 'assign') for (const x of n.arguments.slice(1)) take(x, 0); else if (how === 'defineProperty') { if (n.arguments[1].type === 'Literal') r.names.add(String(n.arguments[1].value)); else open('a name put together'); } else if (how === 'defineProperties') take(n.arguments[1], 0);
    }
    return r;
  }

  const finds = [], open = new Map(), loose = new Set(); let reads = 0;
  for (const f of files) {
    const { ast, asks, given, text } = file(f); if (!ast) continue;
    const lineOf = (n) => { let k = 1; for (let i = text.indexOf('\n'); i >= 0 && i < n.start; i = text.indexOf('\n', i + 1)) k++; return `${f}:${k}`; };
    const holds = (name, scope) => { for (let s = scope; s; s = s.up) if (s.names.has(name)) return s; return null; };
    // a variable that stands empty at first, or for one module: what it is given later says which one it is, or that it is not one
    for (const [name, scope, rel, n] of given) { const s = holds(name, scope), was = s && s.names.get(name); if (!was) continue; if (rel && (was.empty || (was.rel === rel && !was.called))) s.names.set(name, { rel }); else if (!was.empty && !(n.right.type === 'Literal' && n.right.value === null)) { s.names.set(name, null); loose.add(`${f} ${name}`); } else if (was.empty && !(n.right.type === 'Literal' && n.right.value === null)) s.names.set(name, null); }
    const relOf = (n, scope) => { if (n.imported) return n.imported; if (reqOf(n)) return reqOf(n); const id = n.type === 'Identifier' ? n : n.type === 'CallExpression' && n.callee.type === 'Identifier' && !n.arguments.length ? n.callee : null; if (!id) return null; const s = holds(id.name, scope), of = s && s.names.get(id.name); return of && of.rel && !!of.called === (id !== n) ? of.rel : null; };
    for (const [obj, scope, name, n, how] of asks) {
      const rel = relOf(obj, scope), of = rel && at(f, rel); if (!of) continue; reads++;
      const h = handsOut(of); if (h.names.has(name)) continue;
      if (h.why) { if (!open.has(of)) open.set(of, { why: h.why, reads: [] }); open.get(of).reads.push(`${lineOf(n)} ${name}`); } else finds.push({ at: lineOf(n), name, of, how });
    }
  }
  return { finds, open, loose: [...loose], reads, unparsed };
}
