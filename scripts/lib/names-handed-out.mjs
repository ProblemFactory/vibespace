// scripts/lib/names-handed-out.mjs: WHAT ONE FILE READS OFF ANOTHER, AND WHAT THAT ONE HANDS OUT (row B-9a0f's follow, 主开发 r19142; the suite: scripts/test-names-handed-out.mjs).
// A name that a module never put into its exports is no error where it is read: it is `undefined`, and the press that calls it ends there. No parser says so, and a reader passes over it, for the function stands in that file.
// By parse, of the texts it is handed: nothing of the product is required and nothing is run.
//   judge({ files, read }) → { finds: [{ at, name, of, how }], open: Map(module → { why, reads: [at + name] }), reads, unparsed }
//     reads:  `const X = require('./x.js')` and X.name in whatever scope X is that one · `require('./x.js').name` · `const X = () => require('./x.js')` and X().name · `const { name } = require('./x.js')`, or of such an X · an ES module's import of one of ours, by name or whole (`* as X`)
//     hands out: module.exports = {…}, exports.name =, Object.assign(module.exports, {…}), a spread or a name that stands for an object of the same file, what a function of that file returns, a file handed on whole; an ES module's exports
//     open:   a module whose exports are put together as it runs: what it does hand out by name counts, and a name it does not is no find, for nobody can tell. The suite names each of them
//   What it does not see: a module that comes in as an argument, a name put together as it runs (`X[name]`), a variable that is given its module later.
import path from 'node:path';
import { createRequire } from 'node:module';
const acorn = createRequire(import.meta.url)('acorn');
const SKIP = new Set(['type', 'start', 'end', 'loc']), isFn = (n) => !!n && /^(?:Arrow)?Function(?:Expression|Declaration)$/.test(n.type), OF_FN = ['name', 'length', 'call', 'apply', 'bind', 'prototype', 'toString'];
const kids = (n) => { const out = []; for (const k in n) { if (SKIP.has(k)) continue; const v = n[k]; if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') out.push(x); } else if (v && typeof v === 'object' && typeof v.type === 'string') out.push(v); } return out; };
/** every node, the ones above it handed with it (the nearest last) */
const visit = (n, fn, up = []) => { fn(n, up); up.push(n); for (const c of kids(n)) visit(c, fn, up); up.pop(); };
const patternNames = (p, out = []) => { if (!p) return out; if (p.type === 'Identifier') out.push(p.name); else if (p.type === 'ObjectPattern') for (const q of p.properties) patternNames(q.type === 'RestElement' ? q.argument : q.value, out); else if (p.type === 'ArrayPattern') for (const q of p.elements) patternNames(q, out); else if (p.type === 'AssignmentPattern') patternNames(p.left, out); else if (p.type === 'RestElement') patternNames(p.argument, out); return out; };
const reqOf = (n) => (n && n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'require' && n.arguments.length === 1 && n.arguments[0].type === 'Literal' && /^\.{1,2}\//.test(String(n.arguments[0].value)) ? String(n.arguments[0].value) : null);
/** `() => require('./x.js')` */
const lazyOf = (n) => (n && n.type === 'ArrowFunctionExpression' && !n.params.length ? reqOf(n.body) : null);
const member = (n, obj, prop) => !!n && n.type === 'MemberExpression' && !n.computed && n.object.type === 'Identifier' && n.object.name === obj && (prop === undefined || n.property.name === prop);
const isExports = (n) => member(n, 'module', 'exports') || (!!n && n.type === 'Identifier' && n.name === 'exports'), keyOf = (p) => String(p.key.name ?? p.key.value);

export function judge({ files, read }) {
  const known = new Set(files), trees = new Map(), handed = new Map(), unparsed = [];
  const tree = (f) => {
    if (trees.has(f)) return trees.get(f); const text = read(f), opts = { ecmaVersion: 'latest', allowHashBang: true, locations: true }; let r = null;
    try { r = { ast: acorn.parse(text, { ...opts, sourceType: 'script', allowReturnOutsideFunction: true }), esm: false }; } catch { try { r = { ast: acorn.parse(text, { ...opts, sourceType: 'module' }), esm: true }; } catch (e) { unparsed.push(`${f}: ${e.message}`); r = { ast: null, esm: false }; } }
    trees.set(f, r); return r;
  };
  const at = (f, rel) => { const p = path.posix.join(path.posix.dirname(f), rel); return [p, `${p}.js`, `${p}.cjs`, `${p}.mjs`, `${p}/index.js`].find((q) => known.has(q)) || null; };

  function handsOut(f) {
    if (handed.has(f)) return handed.get(f); const r = { names: new Set(), why: null }; handed.set(f, r); const { ast, esm } = tree(f), open = (why) => { r.why = r.why || why; }; if (!ast) { open('not parsed'); return r; }
    const from = (rel) => { const q = at(f, rel); if (!q) { open('a module outside'); return; } const h = handsOut(q); for (const x of h.names) r.names.add(x); if (h.why) open(h.why); };
    if (esm) {
      for (const n of ast.body) {
        if (n.type === 'ExportNamedDeclaration') { if (n.declaration) { for (const x of n.declaration.declarations ? n.declaration.declarations.flatMap((d) => patternNames(d.id)) : [n.declaration.id.name]) r.names.add(x); } for (const s of n.specifiers) r.names.add(s.exported.name ?? s.exported.value); }
        else if (n.type === 'ExportDefaultDeclaration') r.names.add('default'); else if (n.type === 'ExportAllDeclaration') { if (n.exported) r.names.add(n.exported.name); else from(String(n.source.value)); }
      }
      return r;
    }
    const top = new Map(); for (const n of ast.body) { if (n.type === 'VariableDeclaration') { for (const d of n.declarations) if (d.id.type === 'Identifier') top.set(d.id.name, d.init); } else if (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') top.set(n.id.name, n); }
    const returned = (fn) => { if (fn.body.type !== 'BlockStatement') return [fn.body]; const out = [], go = (n) => { if (n.type === 'ReturnStatement') { if (n.argument) out.push([n.argument, fn]); return; } if (isFn(n)) return; for (const c of kids(n)) go(c); }; go(fn.body); return out.map(([x]) => x); };
    /** what is laid on an object that has a name, beside its own braces */
    const laidOn = (name, root) => visit(root, (n) => {
      if (n.type === 'AssignmentExpression' && member(n.left, name)) r.names.add(n.left.property.name);
      if (n.type === 'CallExpression' && member(n.callee, 'Object', 'assign') && n.arguments[0] && n.arguments[0].type === 'Identifier' && n.arguments[0].name === name) for (const x of n.arguments.slice(1)) take(x, 1, root);
    });
    /** `within`: where a name is looked up first (a function's own, for what it returns) */
    function take(n, depth, within = null) {
      if (!n || depth > 8) { open('put together as it runs'); return; }
      if (n.type === 'ObjectExpression') { for (const p of n.properties) { if (p.type === 'SpreadElement') take(p.argument, depth + 1, within); else if (p.computed) open('a name put together'); else r.names.add(keyOf(p)); } return; }
      if (n.type === 'Identifier') {
        let d = null, root = ast; if (within && isFn(within)) visit(within.body, (x) => { if (!d && x.type === 'VariableDeclarator' && x.id.type === 'Identifier' && x.id.name === n.name) { d = x.init; root = within; } });
        d = d || top.get(n.name); if (!d) { open('put together as it runs'); return; }
        laidOn(n.name, root); if (isFn(d) || /^Class/.test(d.type)) { for (const x of OF_FN) r.names.add(x); if (/^Class/.test(d.type)) for (const m of d.body.body) if (m.static && m.key && !m.computed) r.names.add(keyOf(m)); return; } take(d, depth + 1, within); return;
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
    visit(ast, (n) => {
      if (n.type === 'AssignmentExpression' && isExports(n.left)) { if (n.right.type !== 'AssignmentExpression') take(n.right, 0); }
      else if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && isExports(n.left.object)) { if (n.left.computed) open('a name put together'); else r.names.add(n.left.property.name); }
      else if (n.type === 'CallExpression' && member(n.callee, 'Object') && isExports(n.arguments[0])) { const how = n.callee.property.name; if (how === 'assign') for (const x of n.arguments.slice(1)) take(x, 0); else if (how === 'defineProperty') { if (n.arguments[1].type === 'Literal') r.names.add(String(n.arguments[1].value)); else open('a name put together'); } else if (how === 'defineProperties') take(n.arguments[1], 0); }
    });
    return r;
  }

  const finds = [], open = new Map(); let reads = 0;
  for (const f of files) {
    const { ast } = tree(f); if (!ast) continue;
    /** scope → name → what it stands for: { rel, lazy } or null (something else of that name) */
    const scopes = new Map(), put = (scope, name, of) => { let m = scopes.get(scope); if (!m) scopes.set(scope, m = new Map()); m.set(name, of); }, scopeOf = (up, hoisted) => { for (let i = up.length - 1; i >= 0; i--) if (isFn(up[i]) || up[i].type === 'Program' || (!hoisted && /^(?:BlockStatement|For|Switch)/.test(up[i].type))) return up[i]; return ast; };
    visit(ast, (n, up) => {
      if (n.type === 'VariableDeclarator') { const sc = scopeOf(up, up[up.length - 1].kind === 'var'), rel = reqOf(n.init), lazy = rel ? null : lazyOf(n.init); if (n.id.type === 'Identifier') put(sc, n.id.name, rel || lazy ? { rel: rel || lazy, lazy: !!lazy } : null); else for (const x of patternNames(n.id)) put(sc, x, null); }
      else if (n.type === 'ImportDeclaration') { const rel = String(n.source.value); for (const s of n.specifiers) put(ast, s.local.name, s.type === 'ImportNamespaceSpecifier' && /^\.{1,2}\//.test(rel) ? { rel, lazy: false } : null); }
      else if (n.type === 'CatchClause') { for (const x of patternNames(n.param)) put(n.body, x, null); }
      else if (n.type === 'ClassDeclaration' && n.id) put(scopeOf(up, false), n.id.name, null);
      if (isFn(n)) { for (const p of n.params) for (const x of patternNames(p)) put(n, x, null); if (n.type === 'FunctionDeclaration' && n.id) put(scopeOf(up, false), n.id.name, null); else if (n.id) put(n, n.id.name, null); }
    });
    const stands = (name, up) => { for (let i = up.length - 1; i >= 0; i--) { const m = scopes.get(up[i]); if (m && m.has(name)) return m.get(name); } return null; };
    const relOf = (n, up) => { if (!n) return null; if (reqOf(n)) return reqOf(n); if (n.type === 'Identifier') { const s = stands(n.name, up); return s && !s.lazy ? s.rel : null; } if (n.type === 'CallExpression' && n.callee.type === 'Identifier' && !n.arguments.length) { const s = stands(n.callee.name, up); return s && s.lazy ? s.rel : null; } return null; };
    const asks = (rel, name, n, how) => { const of = at(f, rel); if (!of) return; reads++; const h = handsOut(of); if (h.names.has(name)) return; const where = `${f}:${n.loc.start.line}`; if (h.why) { if (!open.has(of)) open.set(of, { why: h.why, reads: [] }); open.get(of).reads.push(`${where} ${name}`); } else finds.push({ at: where, name, of, how }); };
    visit(ast, (n, up) => {
      const over = up[up.length - 1];
      if (n.type === 'MemberExpression' && !n.computed && !(over && over.type === 'AssignmentExpression' && over.left === n)) { const rel = relOf(n.object, up); if (rel) asks(rel, n.property.name, n, over && over.type === 'UnaryExpression' && over.operator === 'typeof' ? 'asked for its kind' : over && over.type === 'CallExpression' && over.callee === n ? (over.optional ? 'called if it is there' : 'called') : 'read'); }
      if (n.type === 'VariableDeclarator' && n.id.type === 'ObjectPattern') { const rel = relOf(n.init, up); if (rel) for (const p of n.id.properties) if (p.type !== 'RestElement' && !p.computed) asks(rel, keyOf(p), p, 'taken apart'); }
      if (n.type === 'ImportDeclaration' && /^\.{1,2}\//.test(String(n.source.value))) for (const s of n.specifiers) if (s.type === 'ImportSpecifier') asks(String(n.source.value), String(s.imported.name ?? s.imported.value), s, 'imported');
    });
  }
  return { finds, open, reads, unparsed };
}
