// WHAT THE CODE SAYS OF A SESSION'S FACTS, read for scripts/test-session-sides.mjs (row B-0848, unit one): the fields an object literal
// BEARS (scripts/lib/session-writes.mjs reads assignments alone), the writes of a session's field in files that suite's list does not
// hold, the names the record on the disk is written and read by, each with the live field it keeps, and the stores that stand BESIDE the
// session object under its window's name. By the syntax tree (acorn), never by lines: a comment or a string is no code here.
// Text alone is read: nothing of the product is loaded.
import fs from 'node:fs';
import path from 'node:path';
import * as acorn from 'acorn';

const read = (REPO, f) => { try { return fs.readFileSync(path.join(REPO, f), 'utf8'); } catch { return ''; } };
const isNode = (x) => !!x && typeof x === 'object' && typeof x.type === 'string';
const isFn = (n) => n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression';

/** Every file that runs on the hub's side: server.js and src/ without the pages (src/lib, src/client.js), the device agent and the plugins. */
export function hubSide(REPO) {
  const out = ['server.js'];
  const walk = (rel) => {
    let ents = []; try { ents = fs.readdirSync(path.join(REPO, rel), { withFileTypes: true }); } catch { return; }
    for (const e of ents) {
      const f = `${rel}/${e.name}`;
      if (e.isDirectory()) { if (!['src/lib', 'src/agentd', 'src/plugins'].includes(f)) walk(f); } else if (e.name.endsWith('.js') && f !== 'src/client.js') out.push(f);
    }
  };
  walk('src');
  return out.sort();
}

const PARSED = new Map();   // the same bytes are read by more than one question of a run
export function parse(text, name = 'text') {
  if (PARSED.has(text)) return PARSED.get(text);
  for (const sourceType of ['script', 'module']) {
    try { const tree = acorn.parse(text, { ecmaVersion: 'latest', sourceType, allowReturnOutsideFunction: true, allowHashBang: true, locations: true }); PARSED.set(text, tree); return tree; } catch (e) { if (sourceType === 'module') throw new Error(`${name}: ${e.message}`); }
  }
  return null;
}
/** fn(node, up): `up` = its ancestors, the outermost first */
export function walk(node, fn, up = []) {
  fn(node, up);
  up.push(node);
  for (const k of Object.keys(node)) {
    if (k === 'loc') continue;
    const v = node[k];
    if (Array.isArray(v)) { for (const c of v) if (isNode(c)) walk(c, fn, up); } else if (isNode(v)) walk(v, fn, up);
  }
  up.pop();
}
const keyOf = (p) => (p.type === 'Property' && !p.computed ? (p.key.type === 'Identifier' ? p.key.name : typeof p.key.value === 'string' ? p.key.value : null) : null);
/** The literal's properties, with those of a literal spread into it (`...(x ? { a } : {})`). */
function propsOf(obj) {
  const out = [];
  const inner = (n) => { if (!n) return; if (n.type === 'ObjectExpression') out.push(...propsOf(n)); else if (n.type === 'ConditionalExpression') { inner(n.consequent); inner(n.alternate); } else if (n.type === 'LogicalExpression') { inner(n.left); inner(n.right); } };
  for (const p of obj.properties) if (p.type === 'SpreadElement') inner(p.argument); else if (keyOf(p)) out.push(p);
  return out;
}

/** The names a session is held by in the hub's code; a receiver under another name is not seen here (session-writes reads any, in its own files). */
const SESSION_NAMES = new Set(['session', 'sess', 's', 's2', 'es', 'late', 'live', 'sessionObj']);
const NOT_A_SESSION = [['src/port-forward.js', 's', 'a socket, not a session']];

/** {@link hubSide} files outside `listed` that WRITE a field of a session held as session / sess / s → {writes: field → Set(file), files, dead} */
export function writesElsewhere(REPO, listed) {
  const writes = new Map(), files = new Set(), met = new Set();
  for (const f of hubSide(REPO)) {
    if (listed.includes(f)) continue;
    for (const m of read(REPO, f).matchAll(/\b(session|sess|s)\._([A-Za-z0-9_]+)\s*(?:\|\||&&|\?\?|[-+])?=[^=]/g)) {
      const not = NOT_A_SESSION.find(([file, recv]) => file === f && recv === m[1]);
      if (not) { met.add(not[0]); continue; }
      const k = '_' + m[2];
      if (!writes.has(k)) writes.set(k, new Set());
      writes.get(k).add(f); files.add(f);
    }
  }
  return { writes, files: [...files].sort(), dead: NOT_A_SESSION.filter(([f]) => !met.has(f)).map(([f]) => f) };
}

const TABLES = ['src/session-schema.js', 'src/session-sides.js'];   // the tables themselves are no session's literal
/** The session's own LITERALS: an object literal bearing at least three registered fields → {under: _field → Set(where), plain: name → Set(where)} */
export function born(REPO, registered, files = hubSide(REPO)) {
  const reg = new Set(registered), under = new Map(), plain = new Map();
  const add = (m, k, at) => { if (!m.has(k)) m.set(k, new Set()); m.get(k).add(at); };
  for (const f of files) {
    const text = read(REPO, f);
    if (TABLES.includes(f) || new Set([...text.matchAll(/(?<![.\w$])(_[A-Za-z0-9]+)\s*[:,}]/g)].map((m) => m[1]).filter((k) => reg.has(k))).size < 3) continue;
    walk(parse(text, f), (n) => {
      if (n.type !== 'ObjectExpression') return;
      const ks = propsOf(n).map(keyOf);
      if (ks.filter((k) => reg.has(k)).length < 3) return;
      for (const k of ks) add(k.startsWith('_') ? under : plain, k, `${f}:${n.loc.start.line}`);
    });
  }
  return { under, plain };
}

// ── the record ──
/** `session._x`, `!!s._x`, `session._x || null`, `typeof session._x === … ? session._x : undefined` → the field's name; anything else → null */
function fieldOf(v) {
  if (!v) return null;
  if (v.type === 'UnaryExpression' && v.operator === '!') return fieldOf(v.argument);
  if (v.type === 'LogicalExpression') return fieldOf(v.operator === '&&' ? v.right : v.left) || (v.operator === '&&' ? fieldOf(v.left) : null);
  if (v.type === 'ConditionalExpression') return fieldOf(v.consequent) || fieldOf(v.alternate);
  if (v.type === 'MemberExpression' && !v.computed && v.object.type === 'Identifier' && SESSION_NAMES.has(v.object.name)) return v.property.name;
  return null;
}
const memberNames = (v, held) => { const out = new Set(); walk(v, (n) => { if (n.type === 'MemberExpression' && !n.computed && n.object.type === 'Identifier' && n.object.name === held) out.add(n.property.name); }); return [...out]; };

/** Who writes the record: its two writers, and the three doors that hand a patch on to them (a door's own body names nothing: its callers are read). */
const WRITERS = new Set(['writeSessionMeta', 'patchSessionMeta', 'persistSessionMeta', 'persistMeta', 'keepStart']);
const STORE = 'src/server/session-stdout.js';   // the record's own store: beside the names it writes itself, it writes what it was handed
/** Where the record comes back into a live session, and the name it is held by there. */
const READ_BACK = { 'src/server/boot-restore.js': 'meta', 'src/server/model-ask.js': 'm' };
/** There, the record itself as it was read, under the names it has: what is written over it is read, it is not. */
const AS_IT_STOOD = { 'src/server/boot-restore.js': /^(?:meta|dm|inHandMeta|inHand\.meta)$/ };

/** THE RECORD'S NAMES → {names: name → Set(where), pairs: name → Set(live field), byName: [{file, line, what}]}
 *  Written: the second argument of every call of a writer: its literal's names, a name, a function or a parameter of the same file followed to
 *  its literals; what cannot be followed is in `byName` for a row of the suite. Read: `meta.<name>` where the record comes back. */
export function recordNames(REPO, files = hubSide(REPO)) {
  const names = new Map(), pairs = new Map(), byName = [];
  const note = (k, at) => { if (!names.has(k)) names.set(k, new Set()); names.get(k).add(at); };
  const pair = (k, field) => { if (!field) return; if (!pairs.has(k)) pairs.set(k, new Set()); pairs.get(k).add(field); };
  for (const f of files) {
    const text = read(REPO, f), held = READ_BACK[f];
    if (!/SessionMeta\b|\bpersistMeta\b|\bkeepStart\b/.test(text) && !held) continue;
    const tree = parse(text, f), fns = new Map(), nameOf = new Map(), calls = [], called = new Map();
    walk(tree, (n, up) => {
      if (isFn(n)) {
        const by = up[up.length - 1], name = n.id ? n.id.name : by && by.type === 'VariableDeclarator' && by.id.type === 'Identifier' ? by.id.name : by && by.type === 'Property' ? keyOf(by) : null;
        if (name) nameOf.set(n, name);
        if (n.type === 'FunctionDeclaration' || (by && by.type === 'VariableDeclarator')) fns.set(name, n);
      }
      if (n.type === 'CallExpression') {
        const own = n.callee.type === 'Identifier', c = own ? n.callee.name : n.callee.type === 'MemberExpression' ? n.callee.property.name : null;
        if (own) called.set(c, [...(called.get(c) || []), [n, up.slice()]]);
        if (WRITERS.has(c) && n.arguments.length > 1 && !(own && c === 'keepStart')) calls.push([n, up.slice()]);
      }
      if (held && n.type === 'MemberExpression' && !n.computed && n.object.type === 'Identifier' && n.object.name === held) note(n.property.name, `${f}:${n.loc.start.line}`);
      if (held && n.type === 'Property' && !n.computed && n.key.type === 'Identifier' && n.key.name.startsWith('_') && !(n.value.type === 'BinaryExpression' && n.value.operator === '!==')) { const ms = memberNames(n.value, held); if (ms.length === 1) pair(ms[0], n.key.name); }
    });
    const literalOf = (fn) => {   // what a function gives back: its literals
      if (fn.body.type !== 'BlockStatement') return [fn.body];
      const out = []; walk(fn.body, (n, up) => { if (n.type === 'ReturnStatement' && n.argument && !up.some(isFn)) out.push(n.argument); }); return out;
    };
    const paramAt = (fn, name) => fn.params.findIndex((p) => (p.type === 'AssignmentPattern' ? p.left : p).name === name);
    const follow = (v, up, line, seen) => {
      if (!v || seen.has(v)) return; seen.add(v);
      if (AS_IT_STOOD[f] && AS_IT_STOOD[f].test(text.slice(v.start, v.end))) return;
      if (v.type === 'ObjectExpression') {
        for (const p of v.properties) { if (p.type === 'SpreadElement') follow(p.argument, up, line, seen); else if (keyOf(p)) { note(keyOf(p), `${f}:${line}`); pair(keyOf(p), fieldOf(p.value)); } }
        return;
      }
      if (v.type === 'LogicalExpression') { follow(v.left, up, line, seen); follow(v.right, up, line, seen); return; }
      if (v.type === 'ConditionalExpression') { follow(v.consequent, up, line, seen); follow(v.alternate, up, line, seen); return; }
      if (v.type === 'AwaitExpression' || v.type === 'ChainExpression') { follow(v.argument || v.expression, up, line, seen); return; }
      if (v.type === 'CallExpression') {
        const c = v.callee.type === 'MemberExpression' ? v.callee.property.name : v.callee.name;
        if (/^readSessionMeta/.test(c || '')) return;   // the record as it stood
        const fn = v.callee.type === 'Identifier' ? fns.get(c) : null;
        if (fn) { for (const r of literalOf(fn)) follow(r, [...up], line, seen); return; }
      }
      if (v.type === 'Identifier') {   // the nearest function round the call that binds the name
        for (let i = up.length - 1; i >= -1; i--) {
          const scope = i < 0 ? tree : up[i];
          if (i >= 0 && !isFn(scope)) continue;
          const at = i >= 0 ? paramAt(scope, v.name) : -1;
          if (at >= 0) {   // a parameter: what every call of that function in this file hands there; a writer's own is its callers'
            const fn = nameOf.get(scope), from = called.get(fn) || [];
            if (WRITERS.has(fn)) return;
            if (!from.length) break;
            for (const [n, u] of from) follow(n.arguments[at], u, n.loc.start.line, seen);
            return;
          }
          const got = []; walk(scope, (n) => { if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.id.name === v.name && n.init) got.push(n.init); if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier' && n.left.name === v.name) got.push(n.right); });
          if (got.length) { for (const g of got) follow(g, up, line, seen); return; }
        }
      }
      if (v.type === 'Literal') return;
      if (f === STORE) return;
      byName.push({ file: f, line, what: text.slice(v.start, v.end).replace(/\s+/g, ' ').slice(0, 80) });
    };
    for (const [n, up] of calls) follow(n.arguments[1], up, n.loc.start.line, new Set());
    // the record a hub keeps in memory of a live conversation, for a torn file (session-stdout liveExtrasOf): the same names again
    if (fns.has('liveExtrasOf')) walk(fns.get('liveExtrasOf'), (n) => { if (n.type === 'ObjectExpression' && n.properties.length > 5) for (const p of propsOf(n)) { note(keyOf(p), `${f}:${n.loc.start.line}`); pair(keyOf(p), fieldOf(p.value)); } });
  }
  return { names, pairs, byName };
}

// ── the stores beside the object ──
const KIND = new Set(['Map', 'Set', 'WeakMap', 'WeakSet']), USE = new Set(['get', 'has', 'set', 'add', 'delete']);
const nameOfUse = (o) => (o.type === 'Identifier' ? o.name : o.type === 'MemberExpression' && !o.computed ? o.property.name : null);
/** …by a bare name, on `this` or one name before it; a store held deeper is looked for among the objects' own alone */
const near = (o) => o.type === 'Identifier' || o.object.type === 'ThisExpression' || o.object.type === 'Identifier';
const unString = (n) => (n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'String' && n.arguments.length === 1 ? n.arguments[0] : n.type === 'LogicalExpression' ? unString(n.left) : n);
/** What a key says it is: 'session' (the object itself) | 'window' | 'socket' | null */
function keyKind(a, weak) {
  const n = unString(a);
  if (n.type === 'TemplateLiteral' && n.quasis[0] && n.quasis[0].value.raw.startsWith('webui:')) return 'window';
  const word = n.type === 'Identifier' ? n.name : n.type === 'MemberExpression' && !n.computed ? n.property.name : null;
  if (!word) return null;
  if (n.type === 'Identifier' && (word === 'session' || word === 'sess' || (weak && SESSION_NAMES.has(word)))) return 'session';
  if (['sessionId', 'webuiId', 'webuiSessionId', '_webuiId', 'wid', 'sid'].includes(word)) return 'window';
  if (['sockName', 'sockFile', 'sockPath'].includes(word)) return 'socket';
  return null;
}
/** Every Map / Set / WeakMap / WeakSet, or one of a class made from them in the same file, a module's, an object's own or held as `{ name: new Map() }`, that outlives the call that made it and is asked by a session, a window's name or a socket's
 *  → [{file, name, kind, line, by: [kinds]}]. A key spelled `id` counts where the function that binds it asks activeSessions by it too. */
export function storesBeside(REPO, files = hubSide(REPO)) {
  const out = [];
  for (const f of files) {
    const text = read(REPO, f);
    if (!/(?:new|extends) (?:Weak)?(?:Map|Set)\b/.test(text) || !/session|sock|webui|\bsid\b|\bwid\b/i.test(text)) continue;
    const tree = parse(text, f), stores = new Map(), held = new Map(), uses = [], makes = new Map([...KIND].map((k) => [k, k]));   // `held`: as an object's property; `makes`: the class each name makes one of
    walk(tree, (n) => { if ((n.type === 'ClassDeclaration' || n.type === 'ClassExpression') && n.id && n.superClass && makes.has(n.superClass.name)) makes.set(n.id.name, makes.get(n.superClass.name)); });
    const made = (name, n, up, into = stores) => { if (!into.has(name)) into.set(name, { file: f, name, kind: makes.get(n.callee.name), line: n.loc.start.line, home: up.filter(isFn).pop() || null, prop: false, by: new Set() }); return into.get(name); };
    const isNew = (n) => !!n && n.type === 'NewExpression' && n.callee.type === 'Identifier' && makes.has(n.callee.name);
    walk(tree, (n, up) => {
      if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && isNew(n.init)) made(n.id.name, n.init, up);
      if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && n.left.object.type === 'ThisExpression' && isNew(n.right)) made(nameOfUse(n.left), n.right, up).prop = true;
      if (n.type === 'PropertyDefinition' && n.key.type === 'Identifier' && isNew(n.value)) made(n.key.name, n.value, up).prop = true;
      if (n.type === 'Property' && !n.computed && isNew(n.value)) made(n.key.name || n.key.value, n.value, up, held).prop = true;
      if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && USE.has(n.callee.property.name) && n.arguments.length) uses.push([n.callee.object, n, up.slice()]);
    });
    const activeBy = (fn, id) => { const s = text.slice(fn.start, fn.end); return new RegExp(`activeSessions(?:\\?)?\\.(?:get|has|set|delete)\\(${id}\\)`).test(s) || new RegExp(`\\[${id}(?:, ?\\w+)?\\] of (?:activeSessions|active)\\b`).test(s); };
    for (const [o, n, up] of uses) {
      const name = nameOfUse(o), st = name === null ? null : (o.type === 'MemberExpression' && held.get(name)) || (near(o) && stores.get(name)); if (!st) continue;
      const a = n.arguments[0], weak = st.kind.startsWith('Weak');
      let k = keyKind(a, weak);
      const plain = unString(a);
      if (!k && plain.type === 'Identifier' && plain.name === 'id') {   // the innermost function that binds it
        const fn = up.filter(isFn).reverse().find((x) => x.params.some((p) => p.type === 'Identifier' && p.name === 'id'));
        if (fn && activeBy(fn, 'id')) k = 'window';
      }
      if (!k) continue;
      // it outlives the call that made it: the module's, an object's own, or asked by a function made there that is no callback on the spot
      const inner = up.slice(st.home ? up.indexOf(st.home) + 1 : 0);
      const lasting = !st.home || st.prop || (up.includes(st.home) && inner.some((x, i) => isFn(x) && !(i > 0 && inner[i - 1].type === 'CallExpression' && inner[i - 1].arguments.includes(x))));
      if (lasting) st.by.add(k);
    }
    for (const st of [...stores.values(), ...held.values()]) if (st.by.size) out.push({ file: f, name: st.name, kind: st.kind, line: st.line, by: [...st.by].sort() });
  }
  return out;
}
