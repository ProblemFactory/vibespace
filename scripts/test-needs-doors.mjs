#!/usr/bin/env node
// THE NEEDS-DOORS CENSUS — ONE suite, two tables (主开发, 2026-11-13: lane machine-needs-at-pairing's «machine» rows in
// src/machine-needs.js, lane ui-needs-a-button's «ui» rows in src/ui-needs.js; ONE row vocabulary: a door present / none (why) /
// deferred «lane · B-id»). The runner is machine-needs-at-pairing's (scripts/test-machine-needs.mjs, landed first) over both tables:
//   ① THE CENSUS, derived and PRINTED: every sentence a person reads (each t() / tr() / i18nKey() literal in src/ — the same reader as
//      scripts/i18n-extract.mjs) that a table's net catches is claimed by a row of that table or by a non-need with its reason. A
//      sentence the MACHINE table claims is its (a machine's need); the UI table claims the rest
//   ② A DOOR ON EVERY SURFACE THAT STATES IT: a row whose door is present — every file that states one of its sentences (a PURE
//      model's words count for the surface that draws them: `via` — one file, or every surface that draws them) carries the
//      door's marker in its source
//   ②b THE DOOR ON ITS LINE (the verifier's list for picks 3–6 — a marker cannot see placement): every present row's surfaces read
//      as an AST (acorn): the sentence and a LIVE door (a `run` that calls something) are drawn TOGETHER in the shape the row
//      declares — by default the sentence IS the `words` of a needLine call whose `doors` hold the live door
//   ③ CONTROLS: a new sentence a net catches that no row claims is RED by name; a surface stating a present-door need without its
//      door is RED by name
//   ⑩ THE STORED-WORDS CENSUS (the closure verifier's list for picks 3–6, item 1 — a hand list of five missed a sixth): every producer
//      that STORES words is read from the tree — each call of the store's filing methods and the i18n its item keeps (storedWordsReader),
//      here and in the release this tree was cut from (git cat-file). CLOSURE 4 — A FILING IS FOUND BY WHAT ITS RECEIVER HOLDS, never
//      by the handle's spelling: the store is the class src/user-todos.js declares (its methods that take an item's `i18n` are the
//      filing methods: add, redrawItem); every call of one (two arguments or more) in server.js and src/ (not src/lib) is placed —
//      followed back to `new` of the store, `this` inside it, an adapter whose filing method files to it, or a handle the tree's
//      wiring sets to it (the handle names read FORWARD from the store, printed), or known not to be the store; a call carrying words
//      on a receiver the census cannot place is RED BY NAME, never skipped. Found on the lane's .401 tree: 106 filings in 48 producer
//      files (closure 4 found 12 the spellings hid — oat-identity `t = T()`, engine-distribution `ut = T()`, the frp plugin
//      `ut = forYou()` with relay-token.js's words, browser-dialogs' eight `forYou.add?.(`, the store's own set-aside notice); ONE
//      filing the store REFUSES (browser-dialogs promptAsk: its i18n.detail is an object, not an array of lines — add() throws, the
//      sign-in ask is never filed) was REFUSED_DEBT, named (B-ebb7 files it on 2.369.410: the row left). THE RELEASE IS FOUND BY ANCESTRY, never by a subject's words: the newest
//      commit at or below HEAD that changed package.json's "version" line (git log -G'"version":' -- package.json) whose version
//      differs from its parent's (content) — a lane never bumps the version, so that is what the tree was cut from (a lane commit
//      titled «2.N.N: …» is no release); a HEAD that is such a commit is checked against the one before it; a shallow clone holds
//      none with its parent: the comparison is SKIPPED by name and counted in the suite's last line («· 1 skipped by name: …»).
//      The release 66c6d99c0 stored 505 sentences with rows (435 seen before closure 4), 6 of them filed by no producer now — the 6
//      STORED_WORDS_LEGACY rows; of its 89 zh rows gone at 30378b3fc ONE was stored (the paused feedback forward's detail), the other
//      88 were never stored. A SERVER NOTICE's words are not stored as keys anywhere a later page
//      draws them: serverNotice sends {key, params} once, the page words it on arrival, and its toast history (localStorage) keeps the
//      words as said — never the key — so a reworded notice key (pick 5's LLM stop notice) strands nothing
// THE ZH / JA NET (B-8703 unit 1, the verifier's M5 — a need word added to a zh / ja VALUE only was not seen): the ui table's VALUE_NET
// reads each dictionary VALUE whose English form the nets miss; a catch is claimed by its English form's row (a value is that sentence)
// The machine table is read when it exists (it lands on its own lane's pick); the ui table always.
// THE NET'S BLIND SPOTS (主开发 2026-11-19 04:02Z, said so nobody reads a green census as more than it is): it reads t() / tr() /
// i18nKey() LITERALS only — a sentence built in a template string, or a server's own English text (an error string a route
// returns, an agent's refusal) is never caught; such a sentence that sends a person down a menu path is found by reading, not here
// B-7e49 (主开发 r11429): the stored-words reader and the sections that read it — ⑩, the verifier's list for picks 3–6 (the
// stored-words census since closure 3 and its release reading, the overage door, the lapsed chip), and the pick-6 picture — run in
// the fast twin test-needs-doors-stored-words, moved word for word; both read the head from the one world scripts/needs-doors-world.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { anchored } from './scratch.mjs';   // B-1e9a cure 3: the Connect block's RED controls
import { dictEntries } from './i18n-extract.mjs';   // B-8703: the zh / ja VALUES the value net reads
import { require, REPO, pass, fail, SKIPS, ok, TABLES, sources, words, os, execFileSync, TMP } from './needs-doors-world.mjs';   // THE ONE WORLD of the suite and its fast twin (B-7e49, 主开发 r11429)
ok(TABLES.some((x) => x.scope === 'ui'), 'the ui table exists (src/ui-needs.js)');
console.log(`tables: ${TABLES.map((x) => x.scope + ' (' + x.file + ')').join(' · ')}`);


// B-8703: every dictionary VALUE by its English form — the value net reads them (src/ui-needs.js VALUE_NET)
const VALUES = new Map();
for (const [lang, f] of [['zh', 'src/lib/i18n-zh.js'], ['ja', 'src/lib/i18n-ja.js']]) for (const e of dictEntries(fs.readFileSync(path.join(REPO, f), 'utf8'))) { if (!VALUES.has(e.key)) VALUES.set(e.key, {}); VALUES.get(e.key)[lang] = e.value; }
/** a table's net over a sentence: its English form (inNet), or — the ui table's VALUE_NET — a zh / ja value of it */
const netOf = (T, s, vals = VALUES) => T.inNet(s) || (!!T.VALUE_NET && ['zh', 'ja'].some((l) => { const v = (vals.get(s) || {})[l]; return typeof v === 'string' && T.VALUE_NET[l].some((r) => r.test(v)); }));
/** The census of every table over a set of sentences: a sentence goes to the FIRST table that claims it (machine, then ui). */
function census(ws, vals = VALUES) {
  const out = TABLES.map(({ scope, T }) => ({ scope, T, rows: new Map(T.NEEDS.map((r) => [r.id, { row: r, sentences: [], files: new Set() }])), non: [], owed: [], unclaimed: [] }));
  for (const [s, files] of ws) {
    let taken = false;
    for (const c of out) {
      if (!netOf(c.T, s, vals)) continue;
      const r = c.T.needOf(s);
      if (r) { const e = c.rows.get(r.id); e.sentences.push(s); for (const f of files) for (const g of [].concat((r.door.via && r.door.via[f]) || f)) e.files.add(g); taken = true; break; }
      const n = c.T.notNeedOf(s);
      if (n) { c.non.push({ s, why: n.why, row: n }); taken = true; break; }
      const o = typeof c.T.owedOf === 'function' ? c.T.owedOf(s) : null;   // 主开发 2026-11-19 00:44Z: a door OWED (B-d073) is counted apart from a non-need
      if (o) { c.owed.push({ s, family: o.family, row: o }); taken = true; break; }
    }
    if (taken) continue;
    const first = out.find((c) => netOf(c.T, s, vals));
    if (first) first.unclaimed.push({ s, files: [...files] });
  }
  return out;
}
const markerOf = (mk, f) => (mk instanceof RegExp ? mk : mk[f] || /(?!)/);
const doorless = (e, src = (f) => sources.get(f) || '') => (e.row.door.present ? [...e.files].filter((f) => !markerOf(e.row.door.present.marker, f).test(src(f))) : []);

console.log('① THE CENSUS (derived from the tree)');
const C = census(words);
for (const c of C) {
  const caught = [...words.keys()].filter((s) => netOf(c.T, s)).length;
  console.log(`  [${c.scope}] the net catches ${caught} sentence(s)`);
  for (const e of c.rows.values()) {
    const d = e.row.door;
    const door = d.present ? `door present (${[...e.files].sort().join(', ') || 'no surface'})` : d.none ? `NONE — ${d.none}` : `deferred «${d.deferred}»`;
    console.log(`  · [${c.scope}] ${e.row.id} — ${e.row.need} — ${e.sentences.length} sentence(s) — ${door}`);
  }
  console.log(`  · [${c.scope}] not needs: ${c.non.length} (${[...new Set(c.non.map((x) => x.why))].length} reasons)`);
  if (c.T.DOORS_OWED) console.log(`  · [${c.scope}] DOORS OWED (B-d073 — none left since its doors were built; B-8703 — the closed path net and the zh / ja value net, listed): ${c.owed.length} sentence(s) in ${c.T.DOORS_OWED.length} row(s) — ${c.owed.map((x) => '«' + x.s.slice(0, 48) + '»').join(' · ')}`);
  ok(c.unclaimed.length === 0, `[${c.scope}] every sentence its net catches is claimed — by a row or a non-need with its reason (${caught})`, c.unclaimed.slice(0, 12));
  ok([...c.rows.values()].every((e) => e.sentences.length > 0), `[${c.scope}] every row claims at least one sentence of the tree (no dead row)`, [...c.rows.values()].filter((e) => !e.sentences.length).map((e) => e.row.id));
  ok(c.T.NEEDS.every((r) => (!!r.door.present + !!r.door.none + !!r.door.deferred) === 1), `[${c.scope}] every row has exactly one door verdict (present / none / deferred)`);
  // 主开发 2026-11-19 00:44Z: a NON-NEED row whose sentence is gone is red (a dead reason would hide the next sentence it happens to match);
  // the DOORS OWED are a count of debts: each claims a live sentence, and the count only falls
  if (c.scope === 'ui') {
    // dead = no sentence the tree says matches it (the path net's claims and the need net's alike: every t() / tr() / i18nKey() literal)
    const ALL = [...words.keys()];
    const deadNon = (T) => T.NOT_NEEDS.filter((r) => !ALL.some((x) => r.match.test(x))).map((r) => r.why.slice(0, 70));
    ok(deadNon(c.T).length === 0, '[ui] every non-need row claims at least one sentence of the tree (no dead reason)', deadNon(c.T));
    const PLANT = { why: 'PLANTED — a reason whose sentence is gone', match: /^A sentence no file says any more$/ };
    const planted = { ...c.T, NOT_NEEDS: [...c.T.NOT_NEEDS, PLANT] };
    ok(planted.NOT_NEEDS.includes(PLANT) && deadNon(planted).length === deadNon(c.T).length + 1 && deadNon(planted).some((w) => w.startsWith('PLANTED')), 'CONTROL: a planted non-need row whose sentence is gone is RED by its reason (the plant is in the table first)');
    // each family's count only falls: B-d073 0 (主开发's ruling (a), 2026-11-18 23:33Z, was 4 — B-d073 built their doors); B-8703 29
    // (主开发 r533, 2026-11-20: unit 1 LISTS what the closed path net and the zh / ja value net newly catch — 22 menu paths, 7 values;
    // unit 2 makes doors of them where a helper that exists makes it one line)
    const OWED_CEILING = Object.freeze({ 'B-d073': 0, 'B-8703': 3 });   // B-7aef (bl-phone-ui, r2680): 5 → 3 — the channel words' «enable it in the account's ⋯ menu» and the proxy refusal's «Move the password to the vault in ⋯» carry their doors now (routeErrorDoor / accountEnableDoor; proxyDoor 'move' / exitWords' door). Before: B-7aef: 7 → 5 — the two Settings descriptions naming the gear menu's report and Customize UI now carry their door (settings-ui.js SETTINGS_DOORS);   // B-8703 unit 2: 29 → 7 — the long-lived-token words and doors (12), the beside sentences said without their direction (8), the Agent browser door (2); the 7 left keep their row with the reason (主开发 r700)
    const owedBy = (f) => (c.T.DOORS_OWED || []).filter((r) => r.family === f).length;
    // a B-8703 row names its file(s), and each file it names says the sentence it claims (the list is honest about where)
    const named = (r) => { const fs8 = (/^((?:src\/[\w./-]+\.js)(?:, src\/[\w./-]+\.js)*): /.exec(r.why) || [])[1]; const got = c.owed.filter((x) => x.row === r); return !!fs8 && got.length > 0 && got.every((x) => fs8.split(', ').every((f) => (words.get(x.s) || new Set()).has(f))); };
    ok(Array.isArray(c.T.DOORS_OWED) && c.T.DOORS_OWED.every((r) => r.family in OWED_CEILING && c.owed.some((x) => x.row === r)) && Object.keys(OWED_CEILING).every((f) => owedBy(f) <= OWED_CEILING[f]) && c.T.DOORS_OWED.filter((r) => r.family === 'B-8703').every(named),
      `[ui] the doors owed are a count of debts apart from the non-needs, each family under its ceiling (${Object.keys(OWED_CEILING).map((f) => `${f} ${owedBy(f)} ≤ ${OWED_CEILING[f]}`).join(', ')}), each claiming a live sentence, each B-8703 row naming the file that says it`,
      (c.T.DOORS_OWED || []).filter((r) => !(r.family in OWED_CEILING) || !c.owed.some((x) => x.row === r) || (r.family === 'B-8703' && !named(r))).map((r) => r.why.slice(0, 80)));
  }
  // lane ui-needs-a-button pick 5: THE UI TABLE ENDS WITH NO DEFERRED ROW — every caught sentence a door, a none with its reason, or a non-need
  if (c.scope === 'ui') ok(c.T.NEEDS.every((r) => !r.door.deferred) && !('DEFERRED' in c.T), '[ui] no deferred row is left in the ui table (every caught sentence: a door, a none with its reason, or a non-need)', c.T.NEEDS.filter((r) => r.door.deferred).map((r) => r.id));
  else ok(c.T.NEEDS.filter((r) => r.door.deferred).every((r) => r.door.deferred === c.T.DEFERRED), `[${c.scope}] every deferred door names its owner («${c.T.DEFERRED}»)`);
  if (c.scope === 'machine') ok(c.T.NEEDS.every((r) => ['a', 'b', 'c', '-'].includes(r.kind) && Array.isArray(r.platforms) && r.platforms.length), '[machine] every row has a kind and its platforms');
}

console.log('② A DOOR ON EVERY SURFACE THAT STATES IT');
for (const c of C) for (const e of c.rows.values()) if (e.row.door.present) ok(doorless(e).length === 0 && e.files.size > 0, `[${c.scope}] ${e.row.id}: every surface that states it draws its door (${[...e.files].sort().join(', ')})`, doorless(e));

console.log('②b THE DOOR ON ITS LINE — each surface read as an AST (the verifier\'s list for picks 3–6: a marker cannot see placement)');
// THE SHAPE READER: an expression's WORDS (the t() / tr() / i18nKey() literals that can flow into it) and its DOORS (the door objects
// it can hold, and whether each `run` calls something), followed through bindings, calls, returns, a helper's parameters and the
// imports of the files the census names. A row's shape (src/ui-needs.js `shape`) says how its sentence and its door are tied.
function shapeReader({ follow = null, read = null } = {}) {
  const acorn = require(path.join(REPO, 'node_modules/acorn'));
  const FILES = new Map();
  const kids = (n) => { const out = []; for (const k in n) { if (k === 'parent' || k === 'loc') continue; const v = n[k]; if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') out.push(x); } else if (v && typeof v.type === 'string') out.push(v); } return out; };
  const fileOf = (f) => {
    if (FILES.has(f)) return FILES.get(f);
    let src = read ? read(f) : undefined; if (typeof src !== 'string') { try { src = fs.readFileSync(path.join(REPO, f), 'utf8'); } catch { FILES.set(f, null); return null; } }
    let ast = null;
    for (const sourceType of ['module', 'script']) { try { ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType, allowHashBang: true, allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }); break; } catch { /* the other */ } }
    if (!ast) { FILES.set(f, null); return null; }
    const nodes = [];
    const stack = [[ast, null]];
    while (stack.length) { const [n, p] = stack.pop(); n.parent = p; n.file = f; nodes.push(n); for (const c of kids(n)) stack.push([c, n]); }
    const asg = new Map(), masg = new Map(), byCallee = new Map();
    const add = (m, k, v) => { if (k == null) return; let a = m.get(k); if (!a) m.set(k, a = []); a.push(v); };
    for (const n of nodes) {
      if (n.type === 'AssignmentExpression') { if (n.left.type === 'Identifier') add(asg, n.left.name, n); else if (n.left.type === 'MemberExpression') add(masg, n.left.computed ? null : nameOf(n.left.property), n); }
      if (n.type === 'CallExpression') { const c = n.callee.type === 'ChainExpression' ? n.callee.expression : n.callee; add(byCallee, c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed ? nameOf(c.property) : null, n); }
    }
    const rec = { f, src, ast, nodes, asg, masg, byCallee };
    FILES.set(f, rec);
    return rec;
  };
  const T_FN = /^(t|tr|i18nKey|tc|tDevice)$/;
  const isFn = (n) => n && /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type);
  const nameOf = (k) => (k && (k.type === 'Identifier' ? k.name : k.type === 'Literal' ? String(k.value) : null));
  const srcOf = (n) => (n && FILES.get(n.file) ? FILES.get(n.file).src.slice(n.start, n.end) : '');
  // ── bindings ──
  const patNames = (p, pathTo = [], out = []) => {
    if (!p) return out;
    if (p.type === 'Identifier') out.push({ name: p.name, path: pathTo, id: p });
    else if (p.type === 'ObjectPattern') for (const q of p.properties) { if (q.type === 'RestElement') patNames(q.argument, pathTo, out); else patNames(q.value, [...pathTo, nameOf(q.key)], out); }
    else if (p.type === 'ArrayPattern') p.elements.forEach((e, i) => patNames(e, [...pathTo, i], out));
    else if (p.type === 'AssignmentPattern') { const o = patNames(p.left, pathTo, []); for (const x of o) out.push({ ...x, dflt: p.right }); }
    else if (p.type === 'RestElement') patNames(p.argument, pathTo, out);
    return out;
  };
  const declIn = (stmts, name) => {
    for (const s of stmts) {
      const d = s && s.type === 'ExportNamedDeclaration' ? s.declaration : s;
      if (!d) continue;
      if (d.type === 'VariableDeclaration') for (const v of d.declarations) for (const b of patNames(v.id)) if (b.name === name) return { kind: 'var', decl: v, path: b.path, id: b.id };
      if ((d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') && d.id && d.id.name === name) return { kind: 'fn', node: d, id: d.id };
      if (d.type === 'ImportDeclaration') for (const sp of d.specifiers) if (sp.local.name === name) return { kind: 'import', decl: d, spec: sp, id: sp.local };
    }
    return null;
  };
  // each scope's names, read once (a block / the program / a function's params / a loop head / a catch)
  const SCOPES = new WeakMap();
  const scopeNames = (n) => {
    if (SCOPES.has(n)) return SCOPES.get(n);
    const m = new Map();
    const put = (name, b) => { if (!m.has(name)) m.set(name, b); };
    const stmts = (list) => { for (const s0 of list) { const d = s0 && s0.type === 'ExportNamedDeclaration' ? s0.declaration : s0; if (!d) continue; if (d.type === 'VariableDeclaration') for (const v of d.declarations) for (const x of patNames(v.id)) put(x.name, { kind: 'var', decl: v, path: x.path, id: x.id }); if ((d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') && d.id) put(d.id.name, { kind: 'fn', node: d, id: d.id }); if (d.type === 'ImportDeclaration') for (const sp of d.specifiers) put(sp.local.name, { kind: 'import', decl: d, spec: sp, id: sp.local }); } };
    if (isFn(n)) { n.params.forEach((p, i) => { for (const x of patNames(p)) put(x.name, { kind: 'param', fn: n, index: i, path: x.path, dflt: x.dflt, id: x.id }); }); if (n.type === 'FunctionExpression' && n.id) put(n.id.name, { kind: 'fn', node: n, id: n.id }); }
    else if (n.type === 'BlockStatement' || n.type === 'Program' || n.type === 'StaticBlock') stmts(n.body);
    else if (n.type === 'SwitchCase') stmts(n.consequent);
    else if ((n.type === 'ForOfStatement' || n.type === 'ForInStatement') && n.left.type === 'VariableDeclaration') for (const x of patNames(n.left.declarations[0].id)) put(x.name, { kind: n.type === 'ForOfStatement' ? 'forof' : 'forin', loop: n, path: x.path, id: x.id });
    else if (n.type === 'ForStatement' && n.init && n.init.type === 'VariableDeclaration') stmts([n.init]);
    else if (n.type === 'CatchClause' && n.param) for (const x of patNames(n.param)) put(x.name, { kind: 'catch', id: x.id });
    SCOPES.set(n, m);
    return m;
  };
  const BIND = new WeakMap();
  const bindingOf = (id) => {
    if (BIND.has(id)) return BIND.get(id);
    let r = null;
    for (let n = id.parent; n && !r; n = n.parent) { const m = scopeNames(n); if (m.size && m.has(id.name)) r = m.get(id.name); }
    BIND.set(id, r);
    return r;
  };
  const sameBinding = (a, b) => !!(a && b && a.id && a.id === b.id);
  // ── modules ──
  // an import is followed only into a file the census names (a file that states a row's sentence, a surface, need-line.js)
  const resolveModule = (from, spec) => { if (!/^\.\.?\//.test(spec)) return null; const p = path.posix.normalize(path.posix.join(path.posix.dirname(from), spec)); for (const c of [p, p + '.js', p + '/index.js']) if ((!follow || follow.has(c)) && fs.existsSync(path.join(REPO, c)) && fs.statSync(path.join(REPO, c)).isFile()) return c; return null; };
  const EXP = new Map();
  const exportOf = (f, name) => { const k = f + '\0' + name; if (!EXP.has(k)) { EXP.set(k, []); EXP.set(k, exportOf1(f, name)); } return EXP.get(k); };
  const exportOf1 = (f, name) => {
    const R = fileOf(f); if (!R) return [];
    const out = [];
    for (const s of R.ast.body) {
      if (s.type === 'ExportNamedDeclaration' && s.declaration) { const d = s.declaration; if ((d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') && d.id.name === name) out.push(d); if (d.type === 'VariableDeclaration') for (const v of d.declarations) if (v.id.type === 'Identifier' && v.id.name === name && v.init) out.push(v.init); }
      if (s.type === 'ExportNamedDeclaration' && !s.declaration) for (const sp of s.specifiers) if (nameOf(sp.exported) === name) { const d = declIn(R.ast.body, nameOf(sp.local)); if (d) out.push(...valOfBinding(d)); }
    }
    // CommonJS: module.exports = { name, … } / module.exports.name = …
    for (const n of R.masg.get('exports') || []) {
      if (n.type === 'AssignmentExpression' && srcOf(n.left) === 'module.exports' && n.right.type === 'ObjectExpression') for (const p of n.right.properties) if (p.type === 'Property' && nameOf(p.key) === name) out.push(...(p.value.type === 'Identifier' ? valOf(p.value) : [p.value]));
    }
    for (const n of R.masg.get(name) || []) if (srcOf(n.left) === `module.exports.${name}`) out.push(n.right);
    return out;
  };
  // ── values: the expressions a node can stand for (followed one hop at a time; cycles cut) ──
  let BUDGET = 0;
  const valOfBinding = (b, seen = new Set()) => {
    if (!b) return [];
    if (b.kind === 'fn') return [b.node];
    if (b.kind === 'var') {
      const base = b.decl.init ? [b.decl.init] : [];
      // assignments to the same binding (x = …) anywhere in its file
      const R = FILES.get(b.id.file);
      const asg = R ? (R.asg.get(b.id.name) || []).filter((n) => sameBinding(bindingOf(n.left), b)).map((n) => n.right) : [];
      const all = [...base, ...asg];
      return b.path.length ? selectPath(all, b.path, seen) : all;
    }
    if (b.kind === 'import') {
      const f = resolveModule(b.decl.file || b.id.file, b.decl.source.value); if (!f) return [];
      if (b.spec.type === 'ImportNamespaceSpecifier') return [{ type: '#namespace', file: f }];
      return exportOf(f, b.spec.type === 'ImportDefaultSpecifier' ? 'default' : nameOf(b.spec.imported));
    }
    if (b.kind === 'param') {
      const out = b.dflt ? [b.dflt] : [];
      const args = callersOf(b.fn).map((c) => c.arguments[b.index]).filter(Boolean);
      out.push(...(b.path.length ? selectPath(args, b.path, seen) : args));
      // a callback's parameter: an element of what it walks (.map / .forEach / .filter / .find / .some / .every on a receiver)
      const call = b.fn.parent;
      if (call && call.type === 'CallExpression' && call.arguments[0] === b.fn && call.callee.type === 'MemberExpression' && /^(map|forEach|filter|find|some|every|flatMap)$/.test(nameOf(call.callee.property)) && b.index === 0) out.push(...elementsOf(call.callee.object, seen));
      return out;
    }
    if (b.kind === 'forof') return selectPath(elementsOf(b.loop.right, seen), b.path, seen);
    return [];
  };
  const elementsOf = (n, seen = new Set(), d = 0) => {
    if (!n || d > 14 || seen.has(n)) return [];
    seen.add(n);
    const out = [];
    switch (n.type) {
      case 'Identifier': {
        const b = bindingOf(n); if (!b) return out;
        const R = FILES.get(n.file);
        if (R) for (const c of [...(R.byCallee.get('push') || []), ...(R.byCallee.get('unshift') || [])]) if (c.callee.type === 'MemberExpression' && c.callee.object.type === 'Identifier' && c.callee.object.name === n.name && sameBinding(bindingOf(c.callee.object), b)) out.push(...c.arguments);
        for (const v of valOfBinding(b, new Set())) out.push(...elementsOf(v, seen, d + 1));
        return out;
      }
      case 'ArrayExpression': for (const e of n.elements) { if (!e) continue; if (e.type === 'SpreadElement') out.push(...elementsOf(e.argument, seen, d + 1)); else out.push(e); } return out;
      case 'ConditionalExpression': return [...elementsOf(n.consequent, seen, d + 1), ...elementsOf(n.alternate, seen, d + 1)];
      case 'LogicalExpression': return [...elementsOf(n.left, seen, d + 1), ...elementsOf(n.right, seen, d + 1)];
      case 'ChainExpression': case 'ParenthesizedExpression': return elementsOf(n.expression, seen, d + 1);
      case 'AwaitExpression': return elementsOf(n.argument, seen, d + 1);
      case 'CallExpression': {
        const c = n.callee.type === 'ChainExpression' ? n.callee.expression : n.callee;
        const pn = c.type === 'MemberExpression' ? nameOf(c.property) : null;
        if (pn === 'map' && isFn(n.arguments[0])) return returnsOf(n.arguments[0]);
        if (pn === 'flatMap' && isFn(n.arguments[0])) { for (const r of returnsOf(n.arguments[0])) out.push(...elementsOf(r, seen, d + 1)); return out; }
        if (pn && /^(filter|slice|concat|sort|reverse)$/.test(pn)) { out.push(...elementsOf(c.object, seen, d + 1)); if (pn === 'concat') for (const a of n.arguments) out.push(...elementsOf(a, seen, d + 1)); return out; }
        if (c.type === 'Identifier' && T_FN.test(c.name)) return [n];
        const fns = calleeFns(n, new Set());
        if (fns.length) { for (const f of fns) for (const r of returnsOf(f)) out.push(...elementsOf(r, seen, d + 1)); return out; }
        return [n];
      }
      default: return [n];
    }
  };
  const selectPath = (vals, p, seen) => { let cur = vals; for (const k of p) { const nx = []; for (const v of cur.flatMap((x) => valOf(x, seen))) { if (v.type === 'ObjectExpression') { for (const q of v.properties) if (q.type === 'Property' && nameOf(q.key) === String(k)) nx.push(q.value); } else if (v.type === 'ArrayExpression' && typeof k === 'number') { if (v.elements[k]) nx.push(v.elements[k]); } } cur = nx; } return cur; };
  const FBM = new Map();
  const fnByMember = (file, name) => { const key = file + '\0' + name; if (FBM.has(key)) return FBM.get(key); const R = fileOf(file); if (!R) return []; const out = []; FBM.set(key, out); for (const n of R.nodes) { if ((n.type === 'MethodDefinition' || (n.type === 'Property' && (n.method || isFn(n.value)))) && nameOf(n.key) === name && isFn(n.value)) out.push(n.value); if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && nameOf(n.left.property) === name && isFn(n.right)) out.push(n.right); } return out; };
  const calleeFns = (call, seen) => {
    const c = call.callee.type === 'ChainExpression' ? call.callee.expression : call.callee;
    if (c.type === 'Identifier') return valOf(c, seen).filter(isFn);
    if (c.type === 'MemberExpression') {
      if (c.computed && c.property.type !== 'Literal') return valOf(c, new Set()).filter(isFn);
      const pn = nameOf(c.property);
      if (c.object.type === 'ThisExpression') return fnByMember(call.file, pn);
      const objs = valOf(c.object, seen);
      const out = [];
      for (const o of objs) { if (o.type === '#namespace') out.push(...exportOf(o.file, pn).filter(isFn)); if (o.type === 'ObjectExpression') for (const q of o.properties) if (q.type === 'Property' && nameOf(q.key) === pn && isFn(q.value)) out.push(q.value); }
      return out;
    }
    return isFn(c) ? [c] : [];
  };
  const RET = new WeakMap();
  const returnsOf = (fn) => { if (fn.type === 'ArrowFunctionExpression' && fn.expression) return [fn.body]; if (RET.has(fn)) return RET.get(fn); const out = []; const st = [fn.body]; while (st.length) { const x = st.pop(); if (x.type === 'ReturnStatement') { if (x.argument) out.push(x.argument); continue; } if (isFn(x)) continue; st.push(...kids(x)); } RET.set(fn, out); return out; };
  const callersOf = (fn) => {
    const R = FILES.get(fn.file); if (!R) return [];
    const p = fn.parent;
    let name = null, b = null;
    if (p && p.type === 'VariableDeclarator' && p.id.type === 'Identifier') { name = p.id.name; b = bindingOf(p.id); }
    else if (fn.type === 'FunctionDeclaration' && fn.id) { name = fn.id.name; b = { kind: 'fn', node: fn, id: fn.id }; }
    else if (p && (p.type === 'MethodDefinition' || p.type === 'Property')) name = nameOf(p.key);
    if (!name) return [];
    return (R.byCallee.get(name) || []).filter((n) => (n.callee.type === 'Identifier' && (!b || sameBinding(bindingOf(n.callee), b))) || (n.callee.type === 'MemberExpression' && !b));
  };
  let DEPTH = 0;
  function valOf(n, seen = new Set()) {
    if (DEPTH > 40) return [];
    DEPTH++;
    try { return valOf1(n, seen); } finally { DEPTH--; }
  }
  function valOf1(n, seen) {
    if (!n || ++BUDGET > 400000) return [];
    if (n.type === '#namespace' || isFn(n) || n.type === 'ObjectExpression' || n.type === 'ArrayExpression' || n.type === 'Literal' || n.type === 'TemplateLiteral') return [n];
    if (seen.has(n)) return [];
    seen.add(n);
    switch (n.type) {
      case 'Identifier': { if (n.name === 'undefined') return []; const b = bindingOf(n); return b ? valOfBinding(b, seen).flatMap((v) => valOf(v, seen)) : []; }
      case 'ChainExpression': return valOf(n.expression, seen);
      case 'AwaitExpression': return valOf(n.argument, seen);
      case 'ParenthesizedExpression': return valOf(n.expression, seen);
      case 'SequenceExpression': return valOf(n.expressions[n.expressions.length - 1], seen);
      case 'AssignmentExpression': return valOf(n.right, seen);
      case 'ConditionalExpression': return [...valOf(n.consequent, seen), ...valOf(n.alternate, seen)];
      case 'MemberExpression': {
        if (n.computed && !(n.property.type === 'Literal')) { const out = []; for (const o of valOf(n.object, seen)) if (o.type === 'ObjectExpression') for (const q of o.properties) if (q.type === 'Property') out.push(...valOf(q.value, seen)); return out.length ? out : [n]; }
        const pn = nameOf(n.property); const out = [];
        for (const o of valOf(n.object, seen)) { if (o.type === 'ObjectExpression') { for (const q of o.properties) if (q.type === 'Property' && nameOf(q.key) === pn) out.push(...valOf(q.value, seen)); } else if (o.type === '#namespace') out.push(...exportOf(o.file, pn)); }
        return out.length ? out : [n];
      }
      case 'LogicalExpression': return [...valOf(n.left, seen), ...valOf(n.right, seen)];
      case 'CallExpression': { if (n.callee.type === 'Identifier' && T_FN.test(n.callee.name)) return [n]; if (n.callee.type === 'MemberExpression' && srcOf(n.callee) === 'Object.freeze' && n.arguments[0]) return valOf(n.arguments[0], seen); const fns = calleeFns(n, new Set()); return fns.length ? fns.flatMap((f) => returnsOf(f)).flatMap((r) => valOf(r, seen)) : [n]; }
      default: return [n];
    }
  }
  // ── WORDS: the t() literals that can flow into an expression ──
  const WMEMO = new WeakMap();
  function wordsOf(n, seen = null) {
    if (!seen && n && typeof n === 'object') { if (WMEMO.has(n)) return WMEMO.get(n); const r = wordsOf1(n, new Set()); WMEMO.set(n, r); return r; }
    return wordsOf1(n, seen || new Set());
  }
  function wordsOf1(n, seen) {
    const out = new Set();
    const go = (x) => {
      if (!x || seen.has(x) || ++BUDGET > 400000) return;
      seen.add(x);
      switch (x.type) {
        case 'CallExpression': {
          const c = x.callee.type === 'ChainExpression' ? x.callee.expression : x.callee;
          if (c.type === 'Identifier' && T_FN.test(c.name)) { const a = x.arguments[0]; if (a && a.type === 'Literal' && typeof a.value === 'string') out.add(a.value); else go(a); if (x.arguments[1]) go(x.arguments[1]); return; }
          const fns = calleeFns(x, new Set());
          if (fns.length) { for (const f of fns) for (const r of returnsOf(f)) go(r); for (const a of x.arguments) if (!isFn(a)) go(a); return; }
          if (c.type === 'MemberExpression' && /^(map|flatMap)$/.test(nameOf(c.property)) && isFn(x.arguments[0])) { for (const r of returnsOf(x.arguments[0])) go(r); return; }
          for (const a of x.arguments) if (!isFn(a)) go(a);
          if (c.type === 'MemberExpression') go(c.object);
          return;
        }
        case 'Identifier': { const vs = valOf(x, new Set()); for (const v of vs) go(v); for (const e of elementsOf(x)) if (!vs.includes(e)) go(e); return; }
        case 'MemberExpression': {
          const objs = valOf(x.object, new Set());
          const pn = x.computed ? null : nameOf(x.property);
          let hit = false;
          for (const o of objs) if (o.type === 'ObjectExpression') { for (const q of o.properties) if (q.type === 'Property' && (pn === null || nameOf(q.key) === pn)) { hit = true; go(q.value); } }
          // writes to the same member of the same binding (cl.textContent = …)
          if (x.object.type === 'Identifier' && pn) { const b = bindingOf(x.object); const R = FILES.get(x.file); if (b && R) for (const a of R.masg.get(pn) || []) if (a.left.object.type === 'Identifier' && a.left.object.name === x.object.name && sameBinding(bindingOf(a.left.object), b)) { hit = true; go(a.right); } }
          if (!hit && pn === null) for (const o of objs) go(o);
          return;
        }
        case 'TemplateLiteral': for (const e of x.expressions) go(e); return;
        case 'TaggedTemplateExpression': go(x.quasi); return;
        case 'BinaryExpression': case 'LogicalExpression': go(x.left); go(x.right); return;
        case 'ConditionalExpression': go(x.consequent); go(x.alternate); return;
        case 'ArrayExpression': for (const e of x.elements) go(e); return;
        case 'ObjectExpression': for (const q of x.properties) go(q.type === 'Property' ? q.value : q.argument); return;
        case 'SpreadElement': go(x.argument); return;
        case 'ChainExpression': case 'ParenthesizedExpression': go(x.expression); return;
        case 'AwaitExpression': go(x.argument); return;
        case 'AssignmentExpression': go(x.right); return;
        case 'SequenceExpression': go(x.expressions[x.expressions.length - 1]); return;
        default: return;
      }
    };
    go(n);
    return out;
  }
  // ── DOORS: the door objects an expression can hold, and whether each one's run calls something ──
  const containsCall = (n) => { let hit = false; const st = [n]; while (st.length && !hit) { const x = st.pop(); if (x.type === 'CallExpression' || x.type === 'NewExpression' || x.type === 'ImportExpression') hit = true; else st.push(...kids(x)); } return hit; };
  const liveFn = (f) => (f.type === 'ArrowFunctionExpression' && f.expression ? containsCall(f.body) : f.body.type === 'BlockStatement' && f.body.body.length > 0 && containsCall(f.body));
  function liveRun(v, seen = new Set()) {
    if (!v || seen.has(v)) return false;
    seen.add(v);
    if (isFn(v)) return liveFn(v);
    if (v.type === 'Identifier') { const vals = valOf(v, new Set()); return vals.length ? vals.some((x) => liveRun(x, seen)) : true; }   // an unbound reference: a function handed in (an opener)
    if (v.type === 'MemberExpression') return true;
    if (v.type === 'ConditionalExpression') return liveRun(v.consequent, seen) || liveRun(v.alternate, seen);
    if (v.type === 'LogicalExpression') return liveRun(v.left, seen) || liveRun(v.right, seen);
    if (v.type === 'CallExpression') { const fa = v.arguments.filter(isFn); if (fa.length) return fa.some(liveFn); const fns = calleeFns(v, new Set()); return fns.length ? fns.some((f) => returnsOf(f).some((r) => liveRun(r, seen))) : true; }
    return false;
  }
  const propOf = (o, name) => (o.properties || []).find((p) => p.type === 'Property' && nameOf(p.key) === name);
  function doorsOf(n, seen = new Set()) {
    const objs = [], opaque = [];
    const go = (x) => {
      if (!x || seen.has(x) || ++BUDGET > 400000) return;
      seen.add(x);
      switch (x.type) {
        case 'ArrayExpression': for (const e of x.elements) go(e); return;
        case 'ObjectExpression': objs.push(x); return;
        case 'SpreadElement': go(x.argument); return;
        case 'ConditionalExpression': go(x.consequent); go(x.alternate); return;
        case 'LogicalExpression': if (x.operator === '&&') go(x.right); else { go(x.left); go(x.right); } return;
        case 'Identifier': { const vals = valOf(x, new Set()); for (const v of vals) go(v); for (const e of elementsOf(x, new Set())) if (!vals.includes(e)) go(e); if (!vals.length) opaque.push(x); return; }
        case 'CallExpression': { const c = x.callee.type === 'ChainExpression' ? x.callee.expression : x.callee; if (c.type === 'MemberExpression' && /^(filter|concat|slice)$/.test(nameOf(c.property))) { go(c.object); for (const a of x.arguments) if (!isFn(a)) go(a); return; } if (c.type === 'MemberExpression' && nameOf(c.property) === 'map' && isFn(x.arguments[0])) { for (const r of returnsOf(x.arguments[0])) go(r); return; } const fns = calleeFns(x, new Set()); if (fns.length) for (const f of fns) for (const r of returnsOf(f)) go(r); else opaque.push(x); return; }
        case 'Literal': return;
        case 'ChainExpression': case 'ParenthesizedExpression': go(x.expression); return;
        case 'AwaitExpression': go(x.argument); return;
        case 'MemberExpression': { for (const v of valOf(x.object, new Set())) if (v.type === 'ObjectExpression') { const q = propOf(v, nameOf(x.property)); if (q) go(q.value); } return; }
        default: opaque.push(x);
      }
    };
    go(n);
    const doors = objs.filter((o) => propOf(o, 'run') || propOf(o, 'label'));
    // closure 3 (item 2): a run whose every call CLOSES (close / rclose / iclose / m.close() / x.remove() / hide) reaches no act — it
    // counts only on a door whose words ARE the closing («Close», «Cancel», «Dismiss»; door id …-close / dismiss / cancel)
    const closesOnly = (o) => { const run = (propOf(o, 'run') || {}).value; if (!isFn(run)) return false; const cs = []; const st = [run.body]; while (st.length) { const x = st.pop(); if (x.type === 'CallExpression') cs.push(x); st.push(...kids(x)); } const closer = (c) => { const k = c.callee.type === 'ChainExpression' ? c.callee.expression : c.callee; const nm = k.type === 'Identifier' ? k.name : k.type === 'MemberExpression' && !k.computed ? nameOf(k.property) : ''; return /^(?:[a-z]?close|close[A-Z]\w*|hide|dismiss|remove)$/.test(nm || ''); }; if (!cs.length || !cs.every(closer)) return false; const d = (propOf(o, 'door') || {}).value, lb = (propOf(o, 'label') || {}).value; const said = (v) => (v && v.type === 'Literal' ? String(v.value) : v && v.type === 'CallExpression' && v.arguments[0] && v.arguments[0].type === 'Literal' ? String(v.arguments[0].value) : ''); return !(/(?:^|-)(?:close|dismiss|cancel)$/.test(said(d)) || /^(?:Close|Cancel|Dismiss|Not now)$/.test(said(lb))); };
    const isLive = (o) => liveRun((propOf(o, 'run') || {}).value) && !closesOnly(o);
    return { doors, live: doors.filter(isLive), dead: doors.filter((o) => !isLive(o)), opaque };
  }
  const calls = (f, name) => { const R = fileOf(f); return R ? (R.byCallee.get(name) || []) : []; };
  // ── THE SHAPES: how a row's sentence and its door are tied on screen (each kind checked over the surface's AST) ──
  const ancestors = (n) => { const out = []; for (let x = n.parent; x; x = x.parent) out.push(x); return out; };
  const fnsAround = (n) => ancestors(n).filter(isFn);
  const hits = (n, S, tok) => (tok ? srcOf(n).includes(tok) : false) || [...wordsOf(n)].some((k) => S.has(k));
  const VISIBLE = new Set(['textContent', 'innerHTML', 'innerText', 'nodeValue']);
  const ADDS = new Set(['append', 'appendChild', 'prepend', 'replaceChildren', 'insertBefore', 'after', 'before']);
  const TEXT_MAKERS = { el: 2, mk: 2, noteLine: 1, whNote: 0, textNode: 0, createTextNode: 0 };
  const WRITERS = { noteText: [0, 1], setText: [0, 1] };   // the tree's own text writers (utils): (element, words)
  const HF = new Map();
  const helperFns = (call) => { const b = bindingOf(call.callee); if (!b || (b.kind !== 'var' && b.kind !== 'fn')) return []; if (HF.has(b.id)) return HF.get(b.id); HF.set(b.id, []); const fns = valOfBinding(b, new Set()).filter(isFn); HF.set(b.id, fns); return fns; };
  const HS = new WeakMap();
  /** in a helper: a visible write whose words are its parameter #vi, onto its parameter #ti (or an element it closes over) */
  const helperSinks = (fn, depth = 0) => {
    if (depth > 1) return [];
    if (HS.has(fn)) return HS.get(fn);
    HS.set(fn, []);
    const out = [];
    const pIdx = (x, hop = 0) => {
      if (!x || hop > 2) return -1;
      if (x.type === 'LogicalExpression') return pIdx(x.left, hop + 1);
      if (x.type !== 'Identifier') return -1;
      const i = fn.params.findIndex((p) => p.type === 'Identifier' && p.name === x.name);
      if (i >= 0) return i;
      const b = bindingOf(x);   // a local copy of a parameter (const v = text || '')
      return b && b.kind === 'var' && b.decl.init && b.decl.start >= fn.start && b.decl.end <= fn.end ? pIdx(b.decl.init, hop + 1) : -1;
    };
    const st = [fn.body];
    while (st.length) {
      const x = st.pop();
      if (x !== fn.body && isFn(x)) continue;
      if (x.type === 'AssignmentExpression' && x.left.type === 'MemberExpression' && VISIBLE.has(nameOf(x.left.property))) { const vi = pIdx(x.right.type === 'LogicalExpression' ? x.right.left : x.right); if (vi >= 0) out.push({ vi, ti: pIdx(x.left.object), target: x.left.object }); }
      if (x.type === 'CallExpression' && x.callee.type === 'Identifier' && WRITERS[x.callee.name]) { const [wti, wvi] = WRITERS[x.callee.name]; const va = x.arguments[wvi]; const vi = pIdx(va && va.type === 'LogicalExpression' ? va.left : va); if (vi >= 0) out.push({ vi, ti: pIdx(x.arguments[wti]), target: x.arguments[wti] }); }
      else if (x.type === 'CallExpression' && x.callee.type === 'Identifier' && x.callee !== fn) { for (const inner of (x.callee.name !== (fn.parent && fn.parent.id && fn.parent.id.name) ? helperFns(x) : [])) for (const hp of helperSinks(inner, depth + 1)) { const va = x.arguments[hp.vi]; const vi = pIdx(va && va.type === 'LogicalExpression' ? va.left : va); if (vi >= 0) out.push({ vi, ti: hp.ti >= 0 ? pIdx(x.arguments[hp.ti]) : -1, target: hp.ti >= 0 ? x.arguments[hp.ti] : hp.target }); } }
      st.push(...kids(x));
    }
    HS.set(fn, out);
    return out;
  };
  /** every place the file writes WORDS a person reads (never a title / placeholder / aria label): { site, target, value } */
  const SINKS = new Map();
  const sinksOf = (f) => {
    if (SINKS.has(f)) return SINKS.get(f);
    const R = fileOf(f); const out = [];
    if (R) for (const n of R.nodes) {
      if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && VISIBLE.has(nameOf(n.left.property))) out.push({ site: n, target: n.left.object, value: n.right });
      if (n.type === 'CallExpression') {
        const c = n.callee.type === 'ChainExpression' ? n.callee.expression : n.callee;
        const cn = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' ? nameOf(c.property) : null;
        if (c.type === 'MemberExpression' && ADDS.has(cn)) for (const a of n.arguments) out.push({ site: n, target: c.object, value: a });
        if (cn in TEXT_MAKERS && n.arguments[TEXT_MAKERS[cn]]) out.push({ site: n, target: n, value: n.arguments[TEXT_MAKERS[cn]] });
      }
      if (n.type === 'Property' && nameOf(n.key) === 'textContent' && n.parent && n.parent.type === 'ObjectExpression') out.push({ site: n, target: n.parent.parent || n, value: n.value });
    }
    // a call to a helper that writes one of its arguments as another's words (noteText(el, text), say(text) over a bound element)
    if (R) for (const n of R.nodes) {
      if (n.type !== 'CallExpression' || n.callee.type !== 'Identifier' || T_FN.test(n.callee.name) || n.callee.name in TEXT_MAKERS || !n.arguments.length) continue;
      if (WRITERS[n.callee.name]) { const [ti, vi] = WRITERS[n.callee.name]; if (n.arguments[vi]) out.push({ site: n, target: n.arguments[ti], value: n.arguments[vi] }); continue; }
      for (const fn of helperFns(n)) for (const hp of helperSinks(fn)) { const v = n.arguments[hp.vi]; if (!v) continue; out.push({ site: n, target: hp.ti >= 0 ? n.arguments[hp.ti] : hp.target, value: v }); }
    }
    SINKS.set(f, out);
    return out;
  };
  // the binding an element expression stands for (an identifier's, or the declarator a maker call initialises)
  const elBinding = (x) => {
    if (!x) return null;
    if (x.type === 'Identifier') return bindingOf(x);
    if (x.type === 'MemberExpression' && x.computed && x.object.type === 'Identifier') return bindingOf(x.object);
    if (x.parent && x.parent.type === 'VariableDeclarator' && x.parent.init === x && x.parent.id.type === 'Identifier') return bindingOf(x.parent.id);
    return null;
  };
  const childrenOf = (c) => { const out = []; for (const a of c.arguments) { if (a.type === 'SpreadElement') out.push(...elementsOf(a.argument)); else if (a.type === 'Identifier') { const b = bindingOf(a); if (b && b.kind === 'forof') out.push(...elementsOf(b.loop.right)); else out.push(a); } else out.push(a); } return out; };
  const isEl = (o, b) => { if (!o || !b) return false; if (sameBinding(elBinding(o), b)) return true; if (o.type === 'MemberExpression' && o.computed && o.object.type === 'Identifier') return elementsOf(o.object).some((e) => sameBinding(elBinding(e), b) || (e.type === 'Identifier' && sameBinding(bindingOf(e), b))); return false; };
  const addsTo = (f, b) => { const R = fileOf(f); const out = []; if (!R || !b) return out; for (const nm of ADDS) for (const c of R.byCallee.get(nm) || []) { const o = c.callee.type === 'MemberExpression' ? c.callee.object : null; if (o && isEl(o, b)) out.push(c); } return out; };
  const handlersOf = (f, b) => { const R = fileOf(f); const out = []; if (!R || !b) return out; for (const a of [...(R.masg.get('onclick') || []), ...(R.masg.get('onchange') || [])]) if (sameBinding(elBinding(a.left.object), b)) out.push(a.right); for (const c of R.byCallee.get('addEventListener') || []) if (c.callee.type === 'MemberExpression' && sameBinding(elBinding(c.callee.object), b) && c.arguments[0] && /^(click|change|keydown)$/.test(String(c.arguments[0].value))) out.push(c.arguments[1]); return out; };
  /** a node that puts a LIVE door on screen: needDoorButton(door) / a button maker with its handler / a needLine with its doors /
   *  a button element whose click handler calls something / a container holding one (one level) */
  function liveDoorNode(f, d, depth = 0) {
    if (!d || depth > 3) return false;
    if (d.type === 'SpreadElement') return liveDoorNode(f, d.argument, depth);
    if (d.type === 'ConditionalExpression') return liveDoorNode(f, d.consequent, depth) || liveDoorNode(f, d.alternate, depth);
    if (d.type === 'LogicalExpression') return liveDoorNode(f, d.right, depth) || (d.operator !== '&&' && liveDoorNode(f, d.left, depth));
    if (d.type === 'CallExpression') {
      const c = d.callee.type === 'ChainExpression' ? d.callee.expression : d.callee;
      const cn = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' ? nameOf(c.property) : null;
      if (cn === 'needDoorButton') { const x = doorsOf(d.arguments[0]); return x.live.length > 0 && x.dead.length === 0; }
      if (cn === 'needLine') { const o = d.arguments[0]; const dp = o && o.type === 'ObjectExpression' ? propOf(o, 'doors') : null; const x = dp ? doorsOf(dp.value) : { live: [], dead: [] }; return x.live.length > 0 && x.dead.length === 0; }
      if (/^(textBtn|btn|button|door)$/.test(cn || '')) { const fa = d.arguments.find((a) => isFn(a) || a.type === 'Identifier'); if (fa) return liveRun(fa); const fns = calleeFns(d, new Set()); return fns.some((fn) => returnsOf(fn).some((r) => liveDoorNode(f, r, depth + 1)) || (handlersInFn(fn).length && handlersInFn(fn).every((h) => liveRun(h)))); }
      if (cn === 'map' && isFn(d.arguments[0])) return returnsOf(d.arguments[0]).some((r) => liveDoorNode(f, r, depth + 1));
      return false;
    }
    if (d.type === 'Identifier') {
      const b = bindingOf(d); if (!b) return false;
      if (b.kind === 'var' && b.decl.init && b.decl.init !== d && liveDoorNode(f, b.decl.init, depth + 1)) return true;
      const hs = handlersOf(f, b);
      if (hs.length && hs.some((h) => liveRun(h))) return true;
      return addsTo(f, b).some((c) => childrenOf(c).some((a) => liveDoorNode(f, a, depth + 1)));
    }
    return false;
  }
  const handlersInFn = (fn) => { const out = []; const st = [fn.body]; while (st.length) { const x = st.pop(); if (x.type === 'AssignmentExpression' && x.left.type === 'MemberExpression' && /^on(click|change)$/.test(nameOf(x.left.property) || '')) out.push(x.right); if (x !== fn.body && isFn(x)) continue; st.push(...kids(x)); } return out; };
  const doorLive = (o) => liveRun((propOf(o, 'run') || {}).value);
  // a door named by its id: an object { door: '<id>', run }, an element with dataset.door = '<id>' and its handler, a maker's id
  function doorsById(f, id) {
    const R = fileOf(f); const out = [];
    if (!R) return out;
    for (const n of R.nodes) {
      if (n.type === 'ObjectExpression') { const q = propOf(n, 'door'); if (q && q.value.type === 'Literal' && q.value.value === id) out.push({ node: n, live: doorLive(n) }); }
      if (n.type === 'AssignmentExpression' && srcOf(n.left).endsWith('.dataset.door') && n.right.type === 'Literal' && n.right.value === id) { const b = elBinding(n.left.object.object); const hs = handlersOf(f, b); out.push({ node: n, live: hs.length > 0 && hs.some((h) => liveRun(h)) }); }
      if (n.type === 'CallExpression' && /^settingsDoor|^pluginsDoor|^pluginDoor|^integrationDoor$/.test(nameOf(n.callee.type === 'Identifier' ? n.callee : n.callee.property) || '')) {
        const mk = nameOf(n.callee.type === 'Identifier' ? n.callee : n.callee.property); const a1 = n.arguments[1];
        const mid = mk === 'settingsDoor' && a1 && a1.type === 'Literal' ? 'settings:' + a1.value : mk === 'pluginsDoor' ? 'plugins' : mk === 'integrationDoor' && a1 && a1.type === 'Literal' ? 'integration:' + a1.value : null;
        if (mid === id) { const x = doorsOf(n); out.push({ node: n, live: x.live.length > 0 && x.dead.length === 0 }); }
      }
    }
    return out;
  }
  const t_sites = (f, S) => { const R = fileOf(f); return R ? R.nodes.filter((n) => n.type === 'CallExpression' && n.callee.type === 'Identifier' && T_FN.test(n.callee.name) && n.arguments[0] && n.arguments[0].type === 'Literal' && S.has(n.arguments[0].value)) : []; };
  const carriers = (f, S, tok) => [...t_sites(f, S), ...sinksOf(f).filter((k) => hits(k.value, S, tok)).map((k) => k.site)];
  const SHAPE = {
    // the sentence IS the words of a needLine call, and the same call's doors hold a live door (every door it can draw is live)
    line(f, S, sh) { for (const c of calls(f, 'needLine')) { const o = c.arguments[0]; if (!o || o.type !== 'ObjectExpression') continue; const w = propOf(o, 'words'); if (!w || !hits(w.value, S, sh.words)) continue; const dp = propOf(o, 'doors'); const x = dp ? doorsOf(dp.value) : { live: [], dead: [] }; if (x.live.length && !x.dead.length) return { ok: true }; } return { ok: false, why: 'no needLine call whose words carry the sentence holds a live door' }; },
    // a toast that says the sentence with its door (`action`) — a live one
    toast(f, S, sh) { for (const c of calls(f, 'showToast')) { if (!c.arguments[0] || !hits(c.arguments[0], S, sh.words)) continue; const o = c.arguments[1]; const acts = []; const walkO = (x) => { if (!x) return; if (x.type === 'ObjectExpression') for (const q of x.properties) { if (q.type === 'SpreadElement') walkO(q.argument); else if (nameOf(q.key) === 'action') acts.push(q.value); } else if (x.type === 'ConditionalExpression') { walkO(x.consequent); walkO(x.alternate); } else if (x.type === 'LogicalExpression') walkO(x.right); }; walkO(o); for (const a of acts) { const x = doorsOf(a); if (x.live.length && !x.dead.length) return { ok: true }; } } return { ok: false, why: 'no showToast that says the sentence carries a live door (action)' }; },
    // the element that SAYS the sentence (or its parent) also holds a live door (needDoorButton / a button with its handler / a needLine)
    element(f, S, sh) { for (const k of sinksOf(f)) { if (!hits(k.value, S, sh.words)) continue; const b = elBinding(k.target); if (!b) continue; if (addsTo(f, b).some((c) => childrenOf(c).some((a) => a !== k.value && liveDoorNode(f, a)))) return { ok: true }; const R = fileOf(f); for (const nm of ADDS) for (const c of R.byCallee.get(nm) || []) { const kids0 = childrenOf(c); if (!kids0.some((a) => sameBinding(elBinding(a), b) || a === k.target)) continue; const pb = c.callee.type === 'MemberExpression' ? elBinding(c.callee.object) : null; if (pb && addsTo(f, pb).some((cc) => childrenOf(cc).some((a) => !sameBinding(elBinding(a), b) && a !== k.target && liveDoorNode(f, a)))) return { ok: true }; } } return { ok: false, why: 'no element that says the sentence (nor its parent) holds a live door' }; },
    // a heading over need lines: the function that says it draws need lines, each with a live door (every door they can draw is live)
    lines(f, S) { const at = carriers(f, S); for (const site of at) for (const fn of fnsAround(site)) { const ls = calls(f, 'needLine').filter((c) => c.start >= fn.start && c.end <= fn.end); if (!ls.length) continue; return ls.every((c) => { const dp = c.arguments[0] && c.arguments[0].type === 'ObjectExpression' ? propOf(c.arguments[0], 'doors') : null; const x = dp ? doorsOf(dp.value) : { live: [], dead: [] }; return x.live.length && !x.dead.length; }) ? { ok: true } : { ok: false, why: 'a need line under the heading holds no live door' }; } return { ok: false, why: 'no need line drawn by the function that says the heading' }; },
    // an HTML template that says the sentence AND carries the door's attribute; the attribute's handler (or a link's href) is live
    html(f, S, sh) { const R = fileOf(f); const attr = sh.html; for (const st of R.nodes.filter((n) => n.type === 'TemplateLiteral' && n.quasis.some((q) => q.value.raw.includes(attr)))) { let top = st; while (top.parent && (top.parent.type === 'BinaryExpression' || top.parent.type === 'TemplateLiteral' || top.parent.type === 'ConditionalExpression' || top.parent.type === 'ParenthesizedExpression')) top = top.parent; if (!hits(top, S, sh.words)) continue; if (/^<a\b|href="https?:/.test(attr) || new RegExp(`<a [^>]*${attr.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}[^>]*href="https?:`).test(srcOf(st))) return { ok: true }; const key = sh.key || attr;
        // a delegated door: `const x = e.target.closest('<key>')` and the branch on x opens something
        for (const c of R.byCallee.get('closest') || []) { const a = c.arguments[0]; if (!a || a.type !== 'Literal' || !String(a.value).includes(key)) continue; let d = c; while (d.parent && d.parent.type !== 'VariableDeclarator' && !/Statement$/.test(d.parent.type)) d = d.parent; const v = d.parent && d.parent.type === 'VariableDeclarator' && d.parent.id.type === 'Identifier' ? d.parent.id.name : null; const fn = fnsAround(c)[0]; if (!v || !fn) continue; if (R.nodes.some((n) => n.type === 'IfStatement' && n.start >= fn.start && n.end <= fn.end && new RegExp(`^${v}\\b`).test(srcOf(n.test)) && (n.consequent.type === 'BlockStatement' ? n.consequent.body.length > 0 : true) && containsCall(n.consequent))) return { ok: true }; }
        const fns = R.nodes.filter((n) => isFn(n) && srcOf(n).length < 4000 && srcOf(n).includes(key) && liveFn(n)); if (fns.length) return { ok: true }; } return { ok: false, why: `no template says the sentence with ${attr} and a live handler for it` }; },
    // a chip that IS the door: the function that says the sentence gives the chip a live handler (`<binding> = () => opener()`)
    chip(f, S, sh) { const R = fileOf(f); const as = R.asg.get(sh.chip) || []; if (!as.length || !as.every((a) => liveRun(a.right))) return { ok: false, why: `the chip's handler ${sh.chip} is missing or empty` }; for (const a of as) { const fn = fnsAround(a)[0]; if (!fn) continue; const said = [...R.asg.values()].flat().filter((x) => x.start >= fn.start && x.end <= fn.end && x.left.type === 'Identifier' && x.left.name !== sh.chip); if (said.some((x) => hits(x.right, S, sh.words))) return { ok: true }; } return { ok: false, why: `the chip's handler ${sh.chip} is not given where its words are said` }; },
    // the door named by its id is live and is built in a function around a place that says the sentence
    beside(f, S, sh) { const ds = doorsById(f, sh.beside); if (!ds.length) return { ok: false, why: `no door ${sh.beside}` }; if (!ds.every((d) => d.live)) return { ok: false, why: `the door ${sh.beside} has an empty handler` }; for (const site of carriers(f, S, sh.words)) for (const fn of fnsAround(site)) if (ds.some((d) => d.node.start >= fn.start && d.node.end <= fn.end)) return { ok: true }; return { ok: false, why: `the door ${sh.beside} is not built where the sentence is said` }; },
    // an icon that IS the door: the sentence is its tip (and what a reader hears), and its press calls something (row B-6631)
    icon(f, S, sh) { const R = fileOf(f); const at = R.nodes.filter((n) => n.type === 'ObjectExpression' && propOf(n, 'tip') && propOf(n, 'act') && hits(propOf(n, 'tip').value, S, sh.words)); return at.length && at.every((n) => liveRun(propOf(n, 'act').value)) ? { ok: true } : { ok: false, why: at.length ? 'the icon that says it does nothing when pressed' : 'no icon has the sentence as its tip' }; },
    // words said only under a condition (no door: the need is WHERE they are said)
    // a For-you item (the hub filed its words): its door is the item's own — the registry row's (`opens`) or its bucket's
    item(f, S, sh) { const A = fileOf('src/lib/user-todos-actions.js'); if (!A) return { ok: false, why: 'no user-todos-actions.js' }; if (sh.opens) { const rd = A.nodes.find((n) => n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.id.name === 'ROW_DOORS' && n.init && n.init.type === 'ObjectExpression'); const q = rd && propOf(rd.init, sh.opens); if (!q || !liveRun(q.value)) return { ok: false, why: `ROW_DOORS.${sh.opens} is missing or empty` }; const R = fileOf(f); return (R.byCallee.get('doorOf') || []).length ? { ok: true } : { ok: false, why: 'the surface never draws the row\'s declared door (doorOf)' }; } if (sh.bucket) { const ifs = A.nodes.filter((n) => n.type === 'IfStatement' && new RegExp(`^key === '${sh.bucket}'$`).test(srcOf(n.test))); return ifs.length && ifs.every((n) => n.consequent.type === 'BlockStatement' ? n.consequent.body.length && containsCall(n.consequent) : containsCall(n.consequent)) ? { ok: true } : { ok: false, why: `the «${sh.bucket}» bucket has no live door` }; } return { ok: false, why: 'an item shape names its door (opens / bucket)' }; },
    // 主开发 2026-11-19 00:44Z: a need WITH its door present as the row's LINK inside its own words — the element that says it (or a
    // carrier sh.words) is drawn through sh.link (toastWordsInto: a settings link in the words drawn as its door, on that line)
    link(f, S, sh) { for (const c of calls(f, sh.link)) { const a = c.arguments[0]; const b = a && a.type === 'Identifier' ? bindingOf(a) : null; const init = b && b.decl && b.decl.init; if (init && hits(init, S, sh.words)) return { ok: true }; } return { ok: false, why: `no ${sh.link}(el, …) draws the line that says it — its link would read as plain text` }; },
    guard(f, S, sh) { for (const site of carriers(f, S, sh.words)) for (const a of ancestors(site)) if ((a.type === 'IfStatement' || a.type === 'ConditionalExpression') && srcOf(a.test).includes(sh.guard)) return { ok: true }; return { ok: false, why: `the sentence is said outside «${sh.guard}»` }; },
  };
  const shapesOf = (row) => { const sh = row.door && row.door.present && row.door.present.shape; return (Array.isArray(sh) ? sh : [sh || 'line']).map((x) => (typeof x === 'string' ? { kind: x } : { kind: Object.keys(x).find((k) => k in SHAPE), ...x })); };
  /** a row on one surface: every sentence it states there is carried by one of its declared shapes, with a live door */
  function shapeVerdict(row, f, sentences) {
    const out = [];
    for (const s of sentences) {
      const S = new Set([s]); const tried = [];
      let ok = false;
      for (const sh of shapesOf(row)) { const fnk = SHAPE[sh.kind]; if (!fnk) { tried.push(`unknown shape ${sh.kind}`); continue; } const r = fnk(f, S, sh); if (r.ok) { ok = true; break; } tried.push(`${sh.kind}: ${r.why}`); }
      if (!ok) out.push({ s: s.slice(0, 60), why: tried.join('; ') });
    }
    return out;
  }
  return { shapeVerdict, shapesOf };
}
const uiC = C.find((c) => c.scope === 'ui');
const SHAPE_FOLLOW = new Set(['src/lib/need-line.js']);
/** a row's surfaces, each with the sentences it states (a PURE model's words count for the surfaces `via` names) */
const surfacesOf = (e) => { const by = new Map(); for (const s of e.sentences) for (const f of words.get(s) || []) for (const g of [].concat((e.row.door.via && e.row.door.via[f]) || f)) { SHAPE_FOLLOW.add(f); SHAPE_FOLLOW.add(g); if (!by.has(g)) by.set(g, new Set()); by.get(g).add(s); } return by; };
const shapeRows = uiC ? [...uiC.rows.values()].filter((e) => e.row.door.present).map((e) => ({ e, by: surfacesOf(e) })) : [];
const SR = shapeReader({ follow: SHAPE_FOLLOW, read: (f) => sources.get(f) });
const shapeRed = (R, e, by) => [...by].flatMap(([f, ss]) => R.shapeVerdict(e.row, f, [...ss]).map((x) => ({ f, ...x })));
for (const { e, by } of shapeRows) {
  const red = shapeRed(SR, e, by);
  ok(red.length === 0, `[ui] ${e.row.id}: its words and a live door are drawn together — ${SR.shapesOf(e.row).map((x) => x.kind).join(' / ')} (${[...by.keys()].sort().join(', ')})`, red);
}
// CONTROLS — the three mutants the marker census let through at 152 green (the verifier's mutants.mjs M2b / M4 and mutant-m3b.mjs),
// planted in memory: each is RED here by its row's name while the marker census stays green
const PLANTS = [
  ['ref-release', 'src/lib/channel-account-dialogs.js', "cls: 'dialog-hint', doors: [release] }", "cls: 'dialog-hint', doors: [] }", 'a reference line with its «Release…» taken off (doors: [])'],
  ['remove-failed', 'src/lib/desktop-app-launcher.js', 'run: () => { rclose(); removeRegistered(row, { forget: true, onDone }); } }', 'run: () => { } }', '«Forget it» with its handler emptied'],
  ['mount-offline', 'src/lib/sidebar-mounts.js', "ctx.body.prepend(needLine({ words: tr('“{name}” is offline — a mount works once it is connected.', { name: h.name }), tone: 'off', cls: 'mounts-offline-need', doors: [pairDoor(this.app, h, { kind: 'secondary' })] }));",
    "ctx.body.prepend(needLine({ words: '', tone: 'off', cls: 'mounts-offline-need', doors: [pairDoor(this.app, h, { kind: 'secondary' })] })); ctx.body.firstChild.title = tr('“{name}” is offline — a mount works once it is connected.', { name: h.name });", 'the need words moved into the line\'s title, the marker kept'],
  // 主开发 2026-11-19 00:44Z: the batch refusal's link is its door — drawn as plain text, the line has no door
  ['resume-batch-cap', 'src/lib/bulk-resume.js', '        toastWordsInto(why, why.textContent);', '        void why;', 'the batch refusal drawn as plain text (toastWordsInto taken off: its link would read as an address, not a door)'],
];
for (const [id, f, a, b, what] of PLANTS) {
  const s0 = sources.get(f) || '';
  const planted = s0.split(a).length === 2 ? s0.replace(a, b) : null;
  const row = shapeRows.find((x) => x.e.row.id === id);
  const red = planted && row ? shapeRed(shapeReader({ follow: SHAPE_FOLLOW, read: (g) => (g === f ? planted : sources.get(g)) }), row.e, row.by) : null;
  const markerGreen = planted && row ? doorless(row.e, (g) => (g === f ? planted : sources.get(g) || '')).length === 0 : false;
  ok(!!red && red.length > 0 && red.every((x) => x.f === f) && markerGreen, `CONTROL: ${id} — ${what} — is RED by its name here (the marker census stays green)`, red || { anchor: !!planted, row: !!row });
}

console.log('③ CONTROLS');
const ui = C.find((c) => c.scope === 'ui');
const planted = new Map(words); planted.set('Turn it on in Settings → Frobnicate first', new Set(['src/lib/planted.js']));
const P = census(planted).find((c) => c.scope === 'ui');
ok(P && P.unclaimed.length === 1 && /Frobnicate/.test(P.unclaimed[0].s), 'CONTROL: a new «… in Settings → X» sentence that no row claims is RED by name', P && P.unclaimed);
// B-8703 (the closed holes): a new «… in ⚙ → X» and a new «… in ⋯ → X» sentence that no row claims are RED by name
{
  const pg = new Map(words); pg.set('Stop it in ⚙ → Frobnicate first', new Set(['src/lib/planted.js'])); pg.set('Re-mint it in ⋯ → Frobnicate', new Set(['src/lib/planted.js']));
  const G = census(pg).find((c) => c.scope === 'ui');
  ok(!!G && G.unclaimed.length === 2 && G.unclaimed.every((x) => /Frobnicate/.test(x.s)), 'CONTROL (B-8703): a new «… in ⚙ → X» and a new «… in ⋯ → X» sentence that no row claims are RED by name (the gear and the three-dot menu are in the net — `\\b⚙` never matched)', G && G.unclaimed);
}
// B-8703 (the zh / ja net): the zh value that said «按上面的按钮» put back, and a ja value given a menu path — each English form RED by name
// (the value net reads the value; the cured words are caught by nothing, their English forms by no net)
{
  const UIT = TABLES.find((x) => x.scope === 'ui').T;
  const K1 = 'The sign-in was cancelled. Press the button to start again.', K2 = 'No sign-in is running — press the button to start again.';
  const vz = new Map(VALUES); vz.set(K1, { ...(VALUES.get(K1) || {}), zh: '登录已取消。按上面的按钮可以重新开始。' }); vz.set(K2, { ...(VALUES.get(K2) || {}), ja: 'サインインは実行されていません — ⚙ → 設定 から始めてください。' });   // stale-pins: kept — the control puts the cured value back on purpose
  const Z = census(words, vz).find((c) => c.scope === 'ui');
  const cured = [K1, K2].map((k) => VALUES.get(k) || {});
  ok(words.has(K1) && words.has(K2) && !netOf(UIT, K1) && !netOf(UIT, K2) && !!Z && Z.unclaimed.length === 2 && Z.unclaimed.map((x) => x.s).sort().join('|') === [K1, K2].sort().join('|'),
    'CONTROL (B-8703): the zh «按上面的按钮» put back and a ja «⚙ → 設定» planted — each English form is RED by name (the zh / ja net reads the value); the cured values are caught by no net', { unclaimed: Z && Z.unclaimed.map((x) => x.s), cured });
}
// B-8703 unit 2's read (the ja net's «以下の» hole): the ja value that kept «以下のオプション» after its English and zh lost the direction is
// put back — its English form RED by name; the cured value is caught by no net
{
  const UIT = TABLES.find((x) => x.scope === 'ui').T;
  const K3 = [...words.keys()].find((k) => k.endsWith('Every other option in this section only applies while this is ON.'));
  const v3 = (VALUES.get(K3) || {}).ja || '', back = v3.replace('このセクションの他のオプションはすべて、', '以下のオプションはすべて');   // stale-pins: kept — the control puts the cured value back on purpose
  const vj = new Map(VALUES); if (K3) vj.set(K3, { ...(VALUES.get(K3) || {}), ja: back });
  // the census judges each sentence alone, so a census of this one sentence gives it the whole census's verdict (no second full pass)
  const one = new Map(K3 ? [[K3, words.get(K3)]] : []);
  const J = K3 ? census(one, vj).find((c) => c.scope === 'ui') : null, J0 = census(one);
  ok(!!K3 && back !== v3 && !netOf(UIT, K3) && !!J && J.unclaimed.length === 1 && J.unclaimed[0].s === K3 && J0.every((c) => c.unclaimed.length === 0),
    'CONTROL (B-8703 unit 2): the ja «以下のオプション» put back is RED by its English form (the ja net reads «以下の» + a control\'s word); the cured value is caught by no net', { K3: !!K3, changed: back !== v3, unclaimed: J && J.unclaimed.map((x) => x.s), cured: J0.map((c) => c.unclaimed.length) });
}
const fc = ui && ui.rows.get('folder-create');
const stripped = (f) => (f === 'src/lib/path-field.js' ? (sources.get(f) || '').replace(/data-act="tick"/g, 'data-act="gone"') : sources.get(f) || '');
ok(fc && JSON.stringify(doorless(fc, stripped)) === JSON.stringify(['src/lib/path-field.js']), 'CONTROL: the folder field stating «create it?» with its create door taken out is RED by name', fc && doorless(fc, stripped));

console.log('④ THE SERVER\'S ACTS, DRIVEN IN-PROCESS (lane ui-needs-a-button picks 1–2 + the reader\'s list)');
const http = await import('node:http');
const { pathToFileURL } = await import('node:url');
const FIFO_BOUND_MS = 400;   // the FIFO leg's read bound: this suite WAITS it on purpose (verifier #4: its ci.mjs row can state no less)
const T32 = (c) => String(c).repeat(32);
{
  // for-you-2: a parked ask is a POINTER — its one closer says what stays true; the note's words name the conversation's card
  const FA = require(path.join(REPO, 'src/foryou-actions.js'));
  const parked = (type) => ({ id: 'x', status: 'open', action: { type } });
  ok(typeof FA.isParkedAsk === 'function' && FA.isParkedAsk(parked('main-ask')) && FA.isParkedAsk(parked('helper-ask')) && !FA.isParkedAsk(parked('exit-run-ask'))
    && JSON.stringify(FA.closersOf(parked('main-ask'))) === '["hide"]' && JSON.stringify(FA.closersOf(parked('helper-ask'))) === '["hide"]',
    'for-you-2: a parked ask (main-ask / helper-ask) is a pointer — its ONE closer is the hide («Stop reminding (the conversation stays paused)»), never «Mark done»', typeof FA.closersOf === 'function' ? FA.closersOf(parked('main-ask')) : null);
  const IR = require(path.join(REPO, 'src/inbox-reply.js'));
  const LAY = await import(pathToFileURL(path.join(REPO, 'src/lib/inbox-window-layout.js')).href);
  const pv = LAY.itemView({ id: 'h1', type: 'helper-ask', status: 'open', sessionKey: 'claude:x', createdAt: 1 }, { reply: { show: false, enabled: false, code: 'card_item', why: IR.REPLY_WHY.card_item } });
  ok(pv && pv.reply && !pv.reply.show && pv.reply.code === 'card_item', 'for-you-2: the window\'s VIEW of a parked ask keeps the code its door is drawn off (card_item) — the door reaches the screen', pv && pv.reply);
  ok(IR.REPLY_WHY.card_item === 'Answered on the conversation’s card — open the conversation to answer it', 'for-you-2: the note names the conversation\'s card (never «the helper\'s»); its door «Open the conversation and answer» is on its line', IR.REPLY_WHY.card_item);
}
{
  // reader #1: «Stop reminding (the conversation stays paused)» HOLDS ACROSS A HUB RESTART — a filer never reopens an item the person hid
  // for the same request (main-asks / helper-asks), while a NEW request of the same conversation is still filed
  const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
  const drive = (kind) => {
    const dir = fs.mkdtempSync(path.join(TMP, 'parked-'));
    const todos = new UserTodoManager({ dataDir: dir, expirySweepMs: 0 });
    const at = Date.now() - 600000;
    const asks = [{ requestId: 'req-1', toolName: 'Bash', kind: kind === 'main' ? 'permission' : 'helper', at, msgId: 'm1', label: 'Fetch the page' }];
    const session = { _webuiId: 'w1', name: 'Session 1', _historyLoaded: true, _normalizer: { pendingAsks: () => asks.slice(), messageIndex: new Map([['m1', { permission: { requestId: 'req-1', toolName: 'Bash', input: { command: 'echo hi' } } }]]) } };
    const file = kind === 'main' ? 'src/server/main-asks.js' : 'src/server/helper-asks.js';
    const type = kind === 'main' ? 'main-ask' : 'helper-ask';
    const saved = {};
    const fresh = () => { for (const k of Object.keys(require.cache)) if (k.endsWith(file)) delete require.cache[k]; const M = require(path.join(REPO, file)); M.install({ userTodos: todos, sessionKeyFor: () => 'claude:w1', activeSessions: new Map([['w1', session]]), log: { log() {}, warn() {} }, readAskedAt: () => saved, persistAskedAt: (_s, m) => Object.assign(saved, m) }); return M; };
    const items = () => todos._state.items.filter((i) => i.action && i.action.type === type).map((i) => `${i.action.requestId}:${i.status}/${i.resolvedBy || '-'}`);
    const out = [];
    let M = fresh(); M.sync(session); out.push(items());
    const it = todos._state.items.find((i) => i.action && i.action.type === type);
    if (it) todos.setStatus(it.id, 'dismissed', 'user');
    out.push(items());
    // a second ask of the conversation, waiting since before the restart (its card's time is its clock at the first look)
    asks.push({ requestId: 'req-2', toolName: 'Edit', kind: kind === 'main' ? 'permission' : 'helper', at, msgId: 'm2', label: 'Edit the file' });
    M = fresh(); M.sync(session); out.push(items());   // a hub restart: a fresh module, the same store, the asks still wait
    try { todos.stop(); } catch { /* the store's timers */ }
    return out;
  };
  for (const kind of ['main', 'helper']) {
    const r = drive(kind);
    ok(JSON.stringify(r[0]) === '["req-1:open/-"]' && JSON.stringify(r[1]) === '["req-1:dismissed/hidden"]' && r[2].includes('req-1:dismissed/hidden') && r[2].some((x) => /^req-2:open/.test(x)) && r[2].length === 2,
      `reader #1 (${kind}-ask): filed → «Stop reminding» (hidden) → a hub RESTART → still hidden (r.399 picks: reopened); the conversation's OTHER waiting request is still filed`, r);
  }
}
{
  // desktop-apps-27: a .deb FILE that is not there is its own code, never «no such package» (and never handed to an agent)
  const DEB = require(path.join(REPO, 'src/app-kinds/deb.js'));
  const r27 = await DEB.planner({ p: { debPath: '/nonexistent-vs-' + process.pid + '/package.deb' }, kind: 'deb', ret: (x) => x, fsp: fs.promises, path, A: { fmtBytes: (n) => String(n) }, DEB_MAX: 1 << 30 }).catch((e) => ({ threw: String(e && e.message) }));
  const DAL = fs.readFileSync(path.join(REPO, 'src/lib/desktop-app-launcher.js'), 'utf8');
  ok(r27 && r27.ok === false && r27.code === 'file_missing' && /package\.deb$/.test(String(r27.path || '')) && !/'file_missing'/.test((/HAND_OFF_CODES = Object\.freeze\(\[[^\]]*\]/.exec(DAL) || [''])[0]),
    'desktop-apps-27: a .deb that is not there ⇒ code file_missing with its path (r.398: not_found — «no such package» and «let an agent find another way»); it is never a hand-off code', r27);
  const AM = require(path.join(REPO, 'src/app-manifest.js'));
  ok(AM.PLAN_CODES.includes('file_missing') && AM.PLAN_CODES.includes('file_unreadable'), 'reader #9: the plan refusals\' closed set (app-manifest PLAN_CODES) names the two .deb FILE codes', AM.PLAN_CODES);
}
{
  // browser-live-1: the person's STOP — any conversation's own tab without a takeover; never another's / nobody's / a mediated one
  const TB = require(path.join(REPO, 'src/browser-tabs.js'));
  const V = (o) => TB.userTabVerdict({ act: 'stop', ...o });
  ok(TB.USER_TAB_ACTS.includes('stop') && V({ owner: 'agent' }).ok && V({ owner: 'you' }).ok && V({ owner: 'agent', mediated: true }).code === 'mediated_tabs' && V({ owner: 'other' }).code === 'not_your_tab' && V({ owner: 'orphan' }).code === 'not_your_tab'
    && TB.TAB_REFUSALS.includes('stop_failed') && /stopped .* loading/.test(TB.userActsSentence([{ kind: 'tab-stop', title: 'Shop', url: 'https://shop.example/' }])),
    'browser-live-1: a stop is the person\'s on the viewed conversation\'s own tab WITHOUT a takeover (nothing but the load stops), on the person\'s own; another\'s, nobody\'s, a mediated one refused by name; said to the agent at the handback while driving');
  const BS = require(path.join(REPO, 'src/browser-stream.js'));
  const vv = BS.viewerMessageVerdict({ type: 'tab-act', act: 'stop', targetId: T32('A'), rid: 3 });
  ok(vv && vv.kind === 'tab-act' && vv.act === 'stop' && !vv.refusal, 'browser-live-1: the bridge takes a {type: tab-act, act: stop} from a viewer', vv);
  // the bridge's guard, DRIVEN (reader #4): a view a bearer opened is refused agent_forbidden, one with no press from this page not_a_press
  const SBS = require(path.join(REPO, 'src/server/browser-stream.js'));
  const WO = require(path.join(REPO, 'src/write-origin.js'));
  const page = (h) => WO.pageOfUpgrade({ headers: { host: 'vs.test', ...h }, url: '/api/browser/stream' });
  const sr = (viewer, msg) => { if (typeof SBS.stopRefusalOf !== 'function') return 'no stopRefusalOf'; const personPress = WO.isPress(WO.pressOf(viewer.page, 'WS /api/browser/stream tab-act stop')); return SBS.stopRefusalOf(viewer, msg, personPress); };
  const person = { bearer: false, page: page({ 'sec-fetch-site': 'same-origin' }) }, agent = { bearer: true, page: page({ authorization: 'Bearer vsst_' + 'a'.repeat(24) }) }, script = { bearer: false, page: page({}) };
  const r1 = sr(agent, vv), r2 = sr(script, vv), r3 = sr(person, vv), r4 = sr(agent, { ...vv, act: 'switch' });
  ok(r1 && r1.code === 'agent_forbidden' && r1.ok === false && r1.type === 'tab-ack' && r2 && r2.code === 'not_a_press' && r3 === null && r4 === null,
    'browser-live-1 (reader #4): the bridge\'s guard, driven — a stop from a view a BEARER opened ⇒ agent_forbidden, from a page that is no press ⇒ not_a_press; the person\'s page passes; a switch is not judged here', { r1, r2, r3, r4 });
  // the keeper's stop over a FAKE CDP (reader #4): Page.stopLoading on THAT tab through the keeper's own CDP; a refused stop sends nothing
  const KP = require(path.join(REPO, 'src/server/browser-keeper.js'));
  if (typeof KP.personStop !== 'function') ok(false, 'browser-live-1 (reader #4): the keeper\'s stop is driven with a fake CDP — personStop (src/server/browser-keeper.js) is missing');
  else {
    const sent = [], notes = [], unnotes = [];
    let answer = { ok: true };
    const args = (o = {}) => ({ id: T32('B'), owner: 'agent', driving: false, counts: { agent: 2, you: 0 }, row: { title: 'Shop', url: 'https://shop.example/' }, target: { kind: 'lease' },
      withCdpUrl: async (_t, fn) => fn('ws://cdp.test/devtools/browser/fake'), refuse: (v) => { throw Object.assign(new Error(v.error), { code: v.code }); },
      VP: { stopLoadingOf: async (url, id) => { sent.push([url, id]); return answer; } }, note: (x) => { notes.push(x); return { rec: notes.length }; }, unnote: (rec, why) => unnotes.push([rec, why]), ...o });
    const a = await KP.personStop(args());
    const b = await KP.personStop(args({ driving: true }));
    answer = { ok: false, error: 'Not attached to an active page' };
    const c = await KP.personStop(args({ driving: true })).catch((e) => ({ code: e.code }));
    const n0 = sent.length;
    const d = await KP.personStop(args({ owner: 'other' })).catch((e) => ({ code: e.code }));
    ok(a.ok && a.stopped && a.targetId === T32('B') && sent[0] && sent[0][1] === T32('B') && /^ws:/.test(sent[0][0]) && b.ok && notes.length >= 1 && notes[0].kind === 'tab-stop' && notes[0].title === 'Shop'
      && c.code === 'stop_failed' && unnotes.length === 1 && /Not attached/.test(unnotes[0][1]) && d.code === 'not_your_tab' && sent.length === n0,
      'browser-live-1 (reader #4): the keeper\'s stop, driven over a fake CDP — Page.stopLoading on THAT tab (its target id); recorded while driving (said at the handback); a refused stop takes its record back (stop_failed); another conversation\'s tab sends nothing', { a, b, c, d, sent, notes, unnotes });
  }
  // reader #2: the loop fact names WHICH tab loops — loopIn → the row fact → loopBlock → the conversation's fact → the page (its digest too)
  const ST = require(path.join(REPO, 'src/browser-stuck.js'));
  const lp = { urls: ['https://bank.example/a', 'https://bank.example/b'], hosts: ['bank.example'], hops: 12, sinceMs: 9000, runStart: 5, targetId: T32('B') };
  const blk = ST.loopBlock(lp), fact = ST.stuckFact({ loop: { ...ST.loopBlock(lp), runStart: lp.runStart } });
  const BF = require(path.join(REPO, 'src/browser-fact.js'));
  const dg = (id) => BF.factDigest({ key: 'k', using: {}, stuck: { state: 'loop', loop: { urls: lp.urls, targetId: id } } });
  const BD = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
  ok(blk.targetId === T32('B') && fact.loop && fact.loop.targetId === T32('B') && dg(T32('A')) !== dg(T32('B')) && /if \(lp\) return \{ state: 'loop', since: lp\.runStart \|\| 0, \.\.\.\(lp\.targetId \? \{ targetId:/.test(BD),
    'reader #2: the loop fact carries the LOOPING tab\'s target id — browser-dialogs loopIn → the row fact (read), loopBlock → the conversation\'s fact (driven), and a loop that moves to another tab is a new digest (the page redraws its doors)', { blk, fact });
}
{
  // machines-1: an ssh machine that refused the key — the PUBLIC half of the key it signs in with, READ (never made), the person's only
  const key = path.join(TMP, 'k');
  execFileSync('ssh-keygen', ['-t', 'ed25519', '-N', '', '-C', 'needs-doors', '-f', key, '-q']);
  const pub = fs.readFileSync(key + '.pub', 'utf8').trim();
  const { HostManager } = require(path.join(REPO, 'src/hosts.js'));
  fs.mkdirSync(path.join(TMP, 'data'), { recursive: true });
  const H = new HostManager({ dataDir: path.join(TMP, 'data') });
  const id = H.add({ name: 'gpu-01', user: 'ubuntu', host: '127.0.0.1', port: 22, keyPath: key });
  const before = fs.readdirSync(TMP).sort().join(',');
  const readPub = (x, o) => (typeof H.publicKeyOf === 'function' ? H.publicKeyOf(x, o) : { ok: false, code: 'no publicKeyOf (the release)' });
  const a = await readPub(id);
  fs.rmSync(key + '.pub');
  const b = await readPub(id);
  const after = fs.readdirSync(TMP).sort().join(',');
  ok(a.ok && a.keys[0].publicKey === pub && a.keys[0].source === 'file' && b.ok && b.keys[0].publicKey.split(' ').slice(0, 2).join(' ') === pub.split(' ').slice(0, 2).join(' ') && b.keys[0].source === 'derived' && after === before.replace('k.pub,', '').replace(',k.pub', '')
    && !/PRIVATE KEY/.test(JSON.stringify([a, b])) && !fs.existsSync(path.join(TMP, 'data', 'ssh', 'id_ed25519')),
    'machines-1: publicKeyOf reads the PUBLIC half of an existing machine\'s key — its .pub, else derived on the server (ssh-keygen -y); no key is made, no private byte is answered', { a, b });
  // reader #3: THE READ IS BOUNDED — a .pub that never answers (a FIFO: its open waits for a writer forever, as a hung mount's read does)
  // is given up at the bound and the derive answers; r.399 picks: fs.promises.readFile held a threadpool thread and never answered
  const fifo = key + '.pub';
  execFileSync('mkfifo', [fifo]);
  const c = await Promise.race([Promise.resolve(readPub(id, { timeoutMs: FIFO_BOUND_MS })), new Promise((r) => setTimeout(() => r({ hung: true }), 3500))]);
  try { const fd = fs.openSync(fifo, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK); fs.closeSync(fd); } catch { /* no reader left: nothing waits on it */ }
  const HS = fs.readFileSync(path.join(REPO, 'src/hosts.js'), 'utf8');
  const pk = (/async publicKeyOf\([\s\S]*?\n  \}\n/.exec(HS) || [''])[0];
  ok(c && c.ok && c.keys[0].source === 'derived' && pk && !/fs\.promises|readFileSync|readFile\(/.test(pk),
    'reader #3: a .pub read that never answers (a FIFO standing in for a hung mount) is given up at the bound — the derive answers before the watchdog (a hang is { hung }); publicKeyOf reads through a bounded child, never fs on the hub', { c });
  // GET /api/hosts/:id/public-key — DRIVEN through an in-process app (reader #4 / #7): THE person verdict (routes/vault.js personVerdict)
  const express = require(path.join(REPO, 'node_modules/express'));
  const app = express();
  const calls = [];
  const hosts = { publicKeyOf: async (hid) => { calls.push(hid); return hid === 'h1' ? { ok: true, keys: [{ publicKey: 'ssh-ed25519 AAAAfake needs-doors', source: 'file' }] } : { ok: false, code: 'no_key' }; }, list: () => [], get: () => null, keyInfo: () => ({ exists: false }) };
  const ER = require(path.join(REPO, 'src/server/exit-routes.js'));
  let made = null;
  try { ER.create({ app, rootDir: REPO, AGENT_BIN_DIR: path.join(TMP, 'no-bin'), activeSessions: new Map(), auth: { enabled: false, requestAuthed: () => true, checkToken: () => true }, wss: null, WS_OPEN: 1, bcastAll: () => {}, integrationEnabled: () => true, unpairDialDevice: () => {}, hosts, getExitProxy: () => null, getMounts: () => null, getPortForwards: () => null }); } catch (e) { made = e.message; }
  const srv = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  const port = srv.address().port;
  const get = (p, headers = {}) => new Promise((res) => { http.get({ host: '127.0.0.1', port, path: p, headers }, (r) => { let body = ''; r.on('data', (d) => { body += d; }); r.on('end', () => { let j = null; try { j = JSON.parse(body); } catch { /* not json */ } res({ status: r.statusCode, code: j && j.code, key: !!(j && j.keys) }); }); }).on('error', (e) => res({ err: e.message })); });
  const SAME = { 'sec-fetch-site': 'same-origin' }, OWN = { origin: `http://127.0.0.1:${port}` };
  const read = (p, headers = {}) => new Promise((res) => { const rq = http.request({ host: '127.0.0.1', port, path: p + '/read', method: 'POST', headers }, (r) => { let body = ''; r.on('data', (d) => { body += d; }); r.on('end', () => { let j = null; try { j = JSON.parse(body); } catch { /* not json */ } res({ status: r.statusCode, code: j && j.code, key: !!(j && j.keys) }); }); }); rq.on('error', (e) => res({ err: e.message })); rq.end(); });   // row B-fa62: the page's road
  const rows = {
    overHttp: await read('/api/hosts/h1/public-key', OWN),   // over plain http the page's POST carries an Origin and nothing else
    sessionPost: await read('/api/hosts/h1/public-key', { ...OWN, authorization: 'Bearer vsst_' + 'x'.repeat(20) }),
    crossSitePost: await read('/api/hosts/h1/public-key', { origin: 'https://evil.example' }),
    noBrowserPost: await read('/api/hosts/h1/public-key'),
    page: await get('/api/hosts/h1/public-key', SAME),
    session: await get('/api/hosts/h1/public-key', { ...SAME, authorization: 'Bearer vsst_' + 'x'.repeat(20) }),
    job: await get('/api/hosts/h1/public-key', { ...SAME, authorization: 'Bearer jbt_' + 'y'.repeat(20) }),
    automation: await get('/api/hosts/h1/public-key', { ...SAME, authorization: 'Bearer vsak_' + 'z'.repeat(20) }),
    lowercase: await get('/api/hosts/h1/public-key', { ...SAME, authorization: 'bearer abc123' }),
    crossSite: await get('/api/hosts/h1/public-key', { 'sec-fetch-site': 'cross-site', origin: 'https://evil.example' }),
    noBrowser: await get('/api/hosts/h1/public-key'),
    noKey: await get('/api/hosts/h2/public-key', SAME),
  };
  await new Promise((r) => srv.close(r));
  // verifier #3 (the route): «Add it again with a key…» — POST /api/hosts `replaces` names the ssh machine the new record REPLACES: its
  // name is no clash, and the old record is removed only AFTER the new one is saved (a refused add leaves it as it was); without
  // `replaces` the name is still refused (the host-name-taken refusal)
  {
    fs.mkdirSync(path.join(TMP, 'data-replace'), { recursive: true });
    const H2 = new HostManager({ dataDir: path.join(TMP, 'data-replace') });
    const oldId = H2.add({ name: 'gpu-02', user: 'ubuntu', host: '10.0.0.5', port: 2222 });
    const app2 = express();
    app2.use(express.json());
    let made2 = null;
    try { ER.create({ app: app2, rootDir: REPO, AGENT_BIN_DIR: path.join(TMP, 'no-bin'), activeSessions: new Map(), auth: { enabled: false, requestAuthed: () => true, checkToken: () => true }, wss: null, WS_OPEN: 1, bcastAll: () => {}, integrationEnabled: () => true, unpairDialDevice: () => {}, hosts: H2, getExitProxy: () => null, getMounts: () => null, getPortForwards: () => null }); } catch (e) { made2 = e.message; }
    const srv2 = await new Promise((r) => { const x = app2.listen(0, '127.0.0.1', () => r(x)); });
    const post = (p, body) => new Promise((res) => { const data = JSON.stringify(body); const rq = http.request({ host: '127.0.0.1', port: srv2.address().port, path: p, method: 'POST', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data) } }, (r) => { let b = ''; r.on('data', (d) => { b += d; }); r.on('end', () => { let j = null; try { j = JSON.parse(b); } catch { /* not json */ } res({ status: r.statusCode, id: j && j.id, error: j && j.error }); }); }); rq.on('error', (e) => res({ err: e.message })); rq.end(data); });
    const rows2 = () => H2._state.hosts.map((h) => `${h.name}@${h.host}:${h.port}${h.id === oldId ? ' (old)' : ''}`);
    const taken = await post('/api/hosts', { name: 'gpu-02', user: 'ubuntu', host: '10.0.0.6', port: '2222' });
    const after1 = rows2();
    const refused = await post('/api/hosts', { name: 'gpu-02', user: '', host: '10.0.0.6', port: '2222', replaces: oldId });
    const after2 = rows2();
    const done = await post('/api/hosts', { name: 'gpu-02', user: 'ubuntu', host: '10.0.0.6', port: '2222', replaces: oldId });
    const after3 = rows2();
    await new Promise((r) => srv2.close(r));
    ok(!made2 && taken.status === 400 && JSON.stringify(after1) === '["gpu-02@10.0.0.5:2222 (old)"]' && refused.status === 400 && JSON.stringify(after2) === JSON.stringify(after1)
      && done.status === 200 && done.id && done.id !== oldId && JSON.stringify(after3) === '["gpu-02@10.0.0.6:2222"]',
      'machines-1 (verifier #3): POST /api/hosts `replaces`, DRIVEN — the same name without it is still refused; a refused add leaves the old machine as it was; a saved one REPLACES it (one «gpu-02», the new address; the old record removed only after the new one is saved)', { made2, taken, refused, done, after1, after2, after3 });
  }
  const ERS = fs.readFileSync(path.join(REPO, 'src/server/exit-routes.js'), 'utf8');
  const route = (/const publicKeyRead = [\s\S]*?\n\};\napp\.get\('\/api\/hosts\/:id\/public-key', publicKeyRead\);\napp\.post\('\/api\/hosts\/:id\/public-key\/read', publicKeyRead\);/.exec(ERS) || [''])[0];
  ok(!made && rows.page.status === 200 && rows.page.key && ['session', 'job', 'automation', 'lowercase'].every((k) => rows[k].status === 403 && rows[k].code === 'human_only' && !rows[k].key)
    && rows.crossSite.status === 403 && rows.crossSite.code === 'cross_site' && rows.noBrowser.status === 403 && rows.noBrowser.code === 'cross_site'
    && rows.overHttp.status === 200 && rows.overHttp.key && rows.sessionPost.status === 403 && rows.sessionPost.code === 'human_only' && ['crossSitePost', 'noBrowserPost'].every((k) => rows[k].status === 403 && rows[k].code === 'cross_site')
    && rows.noKey.status === 404 && rows.noKey.code === 'no_key' && JSON.stringify(calls) === '["h1","h1","h2"]' && !!route && !/generateKey/.test(route) && !/BEARER_KIND/.test(ERS),
    'machines-1 (reader #4 / #7): GET /api/hosts/:id/public-key, DRIVEN — THE person verdict: this page reads the key; any bearer ⇒ 403 human_only, another site or a browser-less caller ⇒ 403 cross_site (never read); by POST at …/read the page is known over plain http too, and the same others are refused; no key ⇒ 404 no_key; no local verdict copy, no key made', { made, rows, calls });
  // plugins-integrations-19 (主开发 Q3, words only): the relay address ending /slack/ on a Lark / Google card is ONE page for every provider
  const OSU = fs.readFileSync(path.join(REPO, 'src/oauth-setup.js'), 'utf8');
  ok(/'row\.public': i18nKey\('[^']*one page for Lark, Slack and Google/.test(OSU) && /'row\.own\.tpl': i18nKey\('[^']*one page serves every provider/.test(OSU),
    'plugins-integrations-19: the relay rows say one page serves Lark, Slack and Google (the published path is not renamed)');
  // sidebar-sessions-4: the tick is drawn whether or not the parent exists (one row, its door on the line)
  const PF = fs.readFileSync(path.join(REPO, 'src/lib/path-field.js'), 'utf8');
  ok(/\+ `<label class="pf-tickrow"><input type="checkbox" data-act="tick"/.test(PF) && !/x\.parentOk \? `<label class="pf-tickrow">/.test(PF) && !/nor the folder above — pick another/.test(PF),   // stale-pins: kept — a «gone» check: the old words must stay out
    'sidebar-sessions-4: «create it?» always carries its create on the line — a missing parent too (made with it at use: /api/mkdir is mkdir -p)');
}

console.log('⑤ THE PAGE\'S DOORS, DRAWN AND PRESSED (the client bundled by esbuild — build-version stubbed — over a minimal DOM)');
// ── a minimal DOM: elements with children, classes, data-*, style.cssText, listeners, simple selectors ──
const kebab = (k) => k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
const camel = (k) => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
function mkStyle() {
  const st = {};
  Object.defineProperty(st, 'cssText', { enumerable: false, get() { return Object.keys(st).filter((k) => st[k] !== '' && st[k] != null).map((k) => `${kebab(k)}: ${st[k]}`).join('; '); }, set(v) { for (const k of Object.keys(st)) delete st[k]; for (const part of String(v || '').split(';')) { const m = /^\s*([\w-]+)\s*:\s*(.*?)\s*$/.exec(part); if (m) st[camel(m[1])] = m[2]; } } });
  Object.defineProperty(st, 'setProperty', { enumerable: false, value(k, v) { st[camel(k)] = String(v); } });
  Object.defineProperty(st, 'removeProperty', { enumerable: false, value(k) { delete st[camel(k)]; } });
  return st;
}
let DOC = null;
function matchSel(n, sel) {
  return String(sel).split(',').some((one) => {
    const last = one.trim().replace(/^:scope\s*>\s*/, '').split(/\s*>\s*|\s+/).pop();
    const m = /^([a-zA-Z][\w-]*)?((?:\.[\w-]+)*)((?:\[[^\]]+\])*)$/.exec(last);
    if (!m || n.nodeType !== 1) return false;
    if (m[1] && n.tagName !== m[1].toUpperCase()) return false;
    for (const c of (m[2] || '').split('.').filter(Boolean)) if (!n.classList.contains(c)) return false;
    for (const a of (m[3] || '').match(/\[[^\]]+\]/g) || []) { const am = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(a); if (!am) return false; const v = am[1].startsWith('data-') ? n.dataset[camel(am[1].slice(5))] : n.getAttribute(am[1]); if (am[2] === undefined ? v == null : String(v) !== am[2]) return false; }
    return true;
  });
}
class Nd {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.nodeType = tag === '#text' ? 3 : 1; this.children = []; this.parentNode = null; this.style = mkStyle(); this.dataset = {}; this.attributes = {}; this._text = ''; this._ls = {}; this.className = ''; this.id = ''; this.value = ''; this.disabled = false; }
  get classList() { const n = this; const list = () => String(n.className || '').split(/\s+/).filter(Boolean); return { add: (...c) => { n.className = [...new Set([...list(), ...c])].join(' '); }, remove: (...c) => { n.className = list().filter((x) => !c.includes(x)).join(' '); }, contains: (c) => list().includes(c), toggle: (c, f) => { const has = list().includes(c); const want = f === undefined ? !has : !!f; if (want !== has) { if (want) n.classList.add(c); else n.classList.remove(c); } return want; } }; }
  get childNodes() { return this.children; }
  get firstChild() { return this.children[0] || null; }
  get parentElement() { return this.parentNode; }
  get isConnected() { for (let n = this; n; n = n.parentNode) if (n === DOC.body) return true; return false; }
  _drop(n) { const i = this.children.indexOf(n); if (i >= 0) this.children.splice(i, 1); n.parentNode = null; }
  appendChild(n) { if (n.parentNode) n.parentNode._drop(n); this.children.push(n); n.parentNode = this; return n; }
  append(...ns) { for (const n of ns) this.appendChild(typeof n === 'string' ? textNode(n) : n); }
  prepend(...ns) { for (const n of ns.reverse()) this.insertBefore(typeof n === 'string' ? textNode(n) : n, this.children[0] || null); }
  insertBefore(n, ref) { if (n.parentNode) n.parentNode._drop(n); const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(n); else this.children.splice(i, 0, n); n.parentNode = this; return n; }
  replaceChildren(...ns) { for (const c of this.children) c.parentNode = null; this.children = []; this._text = ''; this.append(...ns); }
  remove() { if (this.parentNode) this.parentNode._drop(this); }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { for (const c of this.children) c.parentNode = null; this.children = []; this._text = String(v ?? ''); }
  get innerHTML() { return this._html || ''; }
  set innerHTML(v) { this.children = []; this._text = ''; this._html = String(v ?? ''); }
  setAttribute(k, v) { this.attributes[k] = String(v); if (k === 'class') this.className = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return k in this.attributes ? this.attributes[k] : null; }
  removeAttribute(k) { delete this.attributes[k]; }
  hasAttribute(k) { return k in this.attributes; }
  addEventListener(type, f) { (this._ls[type] ||= []).push(f); }
  removeEventListener(type, f) { const l = this._ls[type]; if (l) { const i = l.indexOf(f); if (i >= 0) l.splice(i, 1); } }
  listening(type) { return (this._ls[type] || []).length; }
  dispatchEvent(ev) { for (const f of [...(this._ls[ev.type] || [])]) f(ev); return true; }
  matches(sel) { return matchSel(this, sel); }
  closest(sel) { for (let n = this; n && n.nodeType === 1; n = n.parentNode) if (matchSel(n, sel)) return n; return null; }
  contains(x) { for (let n = x; n; n = n.parentNode) if (n === this) return true; return false; }
  querySelectorAll(sel) { const out = []; const walk = (n) => { for (const c of n.children) { if (matchSel(c, sel)) out.push(c); walk(c); } }; walk(this); return out; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  focus() { DOC.activeElement = this; }
  blur() {}
  select() { this.selected = true; }
  click() { const ev = { type: 'click', target: this, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} }; if (typeof this.onclick === 'function') this.onclick(ev); this.dispatchEvent(ev); }
  getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; }
  get offsetWidth() { return parseFloat(this.style.width) || 0; }
  get offsetHeight() { return parseFloat(this.style.height) || 0; }
  get offsetLeft() { return parseFloat(this.style.left) || 0; }
  get offsetTop() { return parseFloat(this.style.top) || 0; }
}
const textNode = (s) => { const n = new Nd('#text'); n._text = String(s); return n; };
DOC = new Nd('#document'); DOC.nodeType = 9;
DOC.body = new Nd('body'); DOC.head = new Nd('head'); DOC.documentElement = new Nd('html'); DOC.documentElement.lang = 'en';
let PREVIEW = null, EXEC_COPY = false;
Object.assign(DOC, {
  createElement: (tg) => new Nd(tg), createTextNode: textNode, hidden: false, visibilityState: 'visible', hasFocus: () => true,
  getElementById: (id) => { const walk = (n) => { for (const c of n.children) { if (c.id === id) return c; const r = walk(c); if (r) return r; } return null; }; return walk(DOC.body); },
  querySelector: (sel) => (PREVIEW && /desktop-preview-win/.test(sel) ? PREVIEW : DOC.body.querySelector(sel)), querySelectorAll: (sel) => DOC.body.querySelectorAll(sel),
  execCommand: () => EXEC_COPY,
});
const PREFS = {};
let RELOADS = 0;
Object.assign(globalThis, {
  window: globalThis, document: DOC, localStorage: { getItem: (k) => (k in PREFS ? PREFS[k] : null), setItem: (k, v) => { PREFS[k] = String(v); }, removeItem: (k) => { delete PREFS[k]; } },
  sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
  requestAnimationFrame: (f) => setTimeout(f, 0), cancelAnimationFrame: (i) => clearTimeout(i), ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
  MutationObserver: class { observe() {} disconnect() {} }, IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} }, innerWidth: 1440, innerHeight: 900, devicePixelRatio: 1,
  location: { origin: 'http://vs.test', href: 'http://vs.test/', protocol: 'http:', host: 'vs.test', hostname: 'vs.test', pathname: '/', search: '', hash: '', reload() { RELOADS++; } },
  getComputedStyle: () => ({ getPropertyValue: () => '' }), addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => true,
  CustomEvent: class { constructor(type, o) { this.type = type; this.detail = o && o.detail; } },
});
Object.defineProperty(globalThis, 'navigator', { value: { language: 'en', languages: ['en'], userAgent: 'node', maxTouchPoints: 0, clipboard: null }, configurable: true, writable: true });
const realFetch = globalThis.fetch;
// A LEG LEAVES NOTHING IN FLIGHT (主开发 r1101, 2026-11-21 — the release mirror of 2.369.414, run 44886765836: the suite died on
// «hd.hosts is not iterable at Sb2._renderMountsOnce», a redraw the machines-1 (verifier #2) leg had started and left behind, served
// by a LATER leg's stand-in that answered every address «fine»). Every stand-in fetch answers ONLY its own leg's addresses; any
// other call is REFUSED BY NAME (a 404 whose error names the leg) and RECORDED with the leg it landed in, so a stray call is red
// where it happens (the census at the end of this section), never a silent answer. `stray(leg)` = that refusal.
const STRAYS = [];
const stray = (leg) => (url, o) => { const u = String(url); STRAYS.push(`${leg}: ${(o && o.method) || 'GET'} ${u}`); return { ok: false, status: 404, json: async () => ({ error: `not an address of the leg «${leg}»: ${u}` }) }; };
const noFetch = async (url, o) => { STRAYS.push(`between legs: ${(o && o.method) || 'GET'} ${String(url)}`); throw new Error('no fetch in this leg'); };
let FETCH = noFetch;
globalThis.fetch = (...a) => FETCH(...a);
// ── the client, bundled ONCE (one module instance: one i18n, one utils) ──
const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
const stubBuildVersion = { name: 'stub-build-version', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'build-version', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
const ENTRY = [['NL', 'need-line'], ['UT', 'utils'], ['SM', 'sidebar-mounts'], ['WN', 'window'], ['LB', 'browser-loop-banner'], ['SU', 'settings-ui'], ['SET', 'settings'], ['SS', 'settings-schema'],
  ['DAL', 'desktop-app-launcher'], ['AID', 'app-install-dialog'], ['UTR', 'user-todos-row'], ['IW', 'inbox-window'], ['LAY', 'inbox-window-layout'], ['OCR', 'oauth-connect-row'], ['BNP', 'browser-new-profile-model'], ['CAD', 'channel-account-dialogs'], ['UM', 'usage-meter']]
  .map(([k, f]) => `export * as ${k} from './${f}.js';`).join('\n');
let CL = null;
try {
  const out = await esbuild.build({ stdin: { contents: ENTRY, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'needs-doors-entry.js', loader: 'js' }, bundle: true, format: 'esm', write: false, plugins: [stubBuildVersion], logLevel: 'silent', loader: { '.css': 'empty' } });
  const f = path.join(TMP, 'client.mjs');
  fs.writeFileSync(f, out.outputFiles[0].text);
  CL = await import(pathToFileURL(f).href);
} catch (e) { ok(false, 'the client bundles and imports under the minimal DOM', String(e && e.message).slice(0, 600)); }
const tick = (ms = 5) => new Promise((r) => setTimeout(r, ms));
const fn = (m, k) => !!(CL && CL[m] && typeof CL[m][k] === 'function');
// B-8703 unit 2 (主开发 r700): THE TWO LINES AWAY FROM THE MANAGE AGENTS ROW GAIN A DOOR — each lifted from its own source by its text and
// PRESSED: the billing menu's expired-token row offers «Use on every machine (long-lived token, expired)…» (its act opens that account's own dialog, _oatDialog); the
// session properties' account line gains «Re-mint “{name}”’s long-lived token…» for an account whose token expired (pressed: the same
// dialog). RED CONTROLS: a block that is not the expired token keeps «Manage agents…»; an account that has not expired gains no button
{
  const SLS = fs.readFileSync(path.join(REPO, 'src/lib/session-lifecycle.js'), 'utf8'), SPS = fs.readFileSync(path.join(REPO, 'src/lib/session-props.js'), 'utf8');
  // the read's catch: the predicate itself is LIFTED too (a leg handed oatDead stays green if the source's own test never matches)
  const deadM = /\n      (const oatDead = !!block && block\.startsWith\(t\('“\{name\}”’s long-lived token has expired — re-mint it', \{ name: a\.name \}\)\);)\n/.exec(SLS);
  const deadKeys = [...SLS.matchAll(/t\('(“\{name\}”’s long-lived token has expired[^']*)'/g)].map((m) => m[1]);   // the two block sites + the predicate (B-8703 follow: both sites ask oatDeadFor)
  const doorM = /offDoor: (oatDead \? \{ label: t\('Use on every machine \(long-lived token, expired\)…'\), action: \(\) => this\._oatDialog\?\.\(a\.id, a\) \} : \{ label: t\('Manage agents…'\), action: \(\) => this\._showAgentsDialog\?\.\(\{ opener: 'billing' \}\) \})/.exec(SLS);
  const loopM = /\n(    for \(const x of accts\) if \(oatDeadFor\(x, vOf\(x\)\)\) \{[^\n]*\}\n)/.exec(SPS);
  // B-8703 follow (主开发 r919 / r976): THE ONE VERDICT is the real module's (src/login-expiry.js, PURE, imports nothing)
  const { oatDeadFor } = require(path.join(REPO, 'src/login-expiry.js'));
  const opened = [], agents = [];
  const app = { _oatDialog: (id, a) => opened.push([id, a && a.name]), _showAgentsDialog: (o) => agents.push(o) };
  const tt = (k, p) => String(k).replace(/\{(\w+)\}/g, (m, x) => (p && p[x] != null ? String(p[x]) : m));
  const A = { id: 'acct-x', name: 'Work Max' };
  const offDoor = (block) => (deadM && doorM ? new Function('block', 't', 'a', `${deadM[1]}\nreturn (${doorM[1]});`).call(app, block, tt, A) : null);
  const dead = tt(deadKeys[0] || '?', { name: A.name });
  const dD = offDoor(dead), dU = offDoor(dead + ' ' + tt('(unconfirmed — {host} hasn’t answered the availability check yet)', { host: 'the-host' }));
  const dM = offDoor(tt('The login held on {host} for “{name}” actually belongs to {email} — in Manage agents, use “Log in on {host} as “{name}”…”.', { host: 'the-host', name: A.name, email: 'x@example.invalid' }));
  if (dD) dD.action(); if (dM) dM.action();
  const row = new Nd('div');
  const lineOf = (accts, reason) => { const r = new Nd('div'); if (loopM) new Function('accts', 'vOf', 'document', 't', 'acctRow', 'app', 'oatDeadFor', loopM[1])(accts, (x) => ({ reason: reason(x) }), DOC, tt, r, app, oatDeadFor); return r; };
  const L1 = lineOf([{ id: 'acct-x', name: 'Work Max' }, { id: 'acct-y', name: 'Home' }], (x) => (x.id === 'acct-x' ? 'oat-expired' : 'not-on-this-host'));
  const b = L1.children[0];
  if (b && typeof b.onclick === 'function') b.onclick();
  const L0 = lineOf([{ id: 'acct-y', name: 'Home' }], () => 'not-on-this-host');
  console.log('    B-8703 unit 2, the facts judged: ' + JSON.stringify({ lifted: { dead: !!deadM, door: !!doorM, loop: !!loopM }, deadKeys: deadKeys.length, deadKeysOne: new Set(deadKeys).size === 1, dead: dD && dD.label, cold: dU && dU.label, other: dM && dM.label, line: L1.children.map((c) => [c.tagName, c.textContent, c.dataset && c.dataset.door]), none: L0.children.length, opened, agents }));
  ok(!!deadM && !!doorM && deadKeys.length === 3 && new Set(deadKeys).size === 1 && !!dD && dD.label === 'Use on every machine (long-lived token, expired)…' && !!dU && dU.label === 'Use on every machine (long-lived token, expired)…' && opened.some(([id, n]) => id === 'acct-x' && n === 'Work Max'),
    'B-8703 unit 2: the billing menu\'s EXPIRED-token row offers «Use on every machine (long-lived token, expired)…» (the row menu\'s own item) — the block sentence its two sites write, alone or with the cold «unconfirmed» suffix, decided by the source\'s own oatDead; PRESSED, that account\'s own dialog (_oatDialog)', { door: dD && dD.label, cold: dU && dU.label, deadKeys, opened });
  ok(!!loopM && L1.children.length === 1 && b && b.tagName === 'BUTTON' && b.textContent === 'Re-mint “Work Max”’s long-lived token…' && b.dataset.door === 'oat-remint' && opened.filter(([id]) => id === 'acct-x').length === 2,
    'B-8703 unit 2: the session properties\' account line gains «Re-mint “{name}”’s long-lived token…» for the account whose token expired — PRESSED, the same dialog for that account', { line: L1.children.map((c) => c.textContent), opened });
  ok(!!dM && dM.label === 'Manage agents…' && agents.length === 1 && L0.children.length === 0, 'CONTROL B-8703 unit 2: any other block keeps «Manage agents…» (pressed: Manage agents), and a line with no expired token gains no button', { other: dM && dM.label, agents, none: L0.children.length });
}
// B-8703 follow (主开发 r914 / r919): ONE VERDICT FOR BOTH LISTS — the billing menu's subBlock and Session Properties' subBlocked /
// blockedNote, each LIFTED from its source and run over ONE fixture (a local conversation, then a remote one with host verdicts):
// an account offered by one is offered by the other, and a dead long-lived token is refused by both — the billing menu's sentence,
// Properties' mark. RED CONTROL: Properties' rule before the follow (its oatDeadFor line taken out) — the two lists apart, by name
{
  const SLS = fs.readFileSync(path.join(REPO, 'src/lib/session-lifecycle.js'), 'utf8'), SPS = fs.readFileSync(path.join(REPO, 'src/lib/session-props.js'), 'utf8');
  const LEX = require(path.join(REPO, 'src/login-expiry.js')), RA = require(path.join(REPO, 'src/resume-account.js'));
  const { oatDeadFor, oatExpiredBy } = LEX;
  const sbM = /\n    const subBlock = \(a\) => \{\n([\s\S]*?)\n    \};\n    const items = \[\];/.exec(SLS);
  const spM = /\n    const subBlocked = \(x\) => \{\n([\s\S]*?)\n    \};\n/.exec(SPS);
  const bnM = /\n    const blockedNote = \(x\) => \{\n([\s\S]*?)\n    \};\n/.exec(SPS);
  const tt = (k, p) => String(k).replace(/\{(\w+)\}/g, (m, x) => (p && p[x] != null ? String(p[x]) : m));
  const no = () => false, bill = { apiKeys: false, hostLogin: false };
  const billing = (a, host, verdicts) => new Function('a', 't', 'vOf', 'oatDeadFor', 'oatExpiredBy', 'rHostId', 'rHostName', 'bill', 'hostLinked', 'hostSubHeld', 'rTransport', 'shipSubs', 'shipBlocked', sbM[1])
    .call({ _hostNamesKnown: {} }, a, tt, (x) => (host ? verdicts[x.id] : null) || null, oatDeadFor, oatExpiredBy, host, host || '', bill, no, no, host ? 'ssh' : null, false, false);
  const props = (body) => (x, host, verdicts) => new Function('x', 'vOf', 'oatDeadFor', 'oatExpiredBy', 'rHost', 'bill', 'hostLinked', 'hostSubHeld', 'rTransport', 'shipSubs', body)
    (x, (y) => (host ? verdicts[y.id] : null) || null, oatDeadFor, oatExpiredBy, host, bill, no, no, host ? 'ssh' : null, false);
  const note = (x, host, verdicts) => new Function('x', 'vOf', 'oatDeadFor', 't', 'verdictsCold', 'warmState', 'rHost', bnM[1])(x, (y) => (host ? verdicts[y.id] : null) || null, oatDeadFor, tt, false, null, host);
  const sub = (id, o) => ({ id, name: id, type: 'subscription', backend: 'claude', ...o });
  const LOCAL = [sub('dead', { oat: true, oatDaysLeft: -2, loggedIn: false }), sub('dead-signed-in', { oat: true, oatDaysLeft: -2, loggedIn: true }), sub('live', { oat: true, oatDaysLeft: 30, loggedIn: false }), sub('last-day', { oat: true, oatDaysLeft: 0, loggedIn: false })];
  const REMOTE = [sub('r-expired', { oat: true, oatDaysLeft: -1 }), sub('r-stale', { oat: true, oatDaysLeft: -1 }), sub('r-linked', { loggedIn: true })];
  const V = { 'r-expired': { usable: false, reason: 'oat-expired' }, 'r-stale': { usable: true, how: 'oat' }, 'r-linked': { usable: true, how: 'host-login' } };
  const judge = (pb) => [...LOCAL.map((a) => [a, null, {}]), ...REMOTE.map((a) => [a, 'host-b', V])].map(([a, h, vs]) => {
    const block = billing(a, h, vs), off = pb(a, h, vs);
    const rv = RA.rowServes(a, { host: h, verdicts: h ? vs : null });
    return { id: a.id, billing: block === null ? 'offered' : block, props: off ? 'refused' : 'offered', resume: rv.ok ? 'serves' : rv.why, mark: off ? note(a, h, vs)[0] : null, dead: oatDeadFor(a, h ? vs[a.id] || null : null) };
  });
  const apart = (rows) => rows.filter((r) => (r.billing === 'offered') !== (r.props === 'offered')).map((r) => r.id);
  const lifted = !!(oatDeadFor && sbM && spM && bnM);
  const now = lifted ? judge(props(spM[1])) : [];
  const preBody = spM ? spM[1].replace(/\n      if \(oatDeadFor\(x, v\)\) return true;/, '') : '';
  const pre = lifted && preBody !== spM[1] ? judge(props(preBody)) : [];
  console.log('    B-8703 follow, one verdict for both lists — the facts judged: ' + JSON.stringify({ lifted, now, preApart: apart(pre) }));
  const DEAD = '“{name}”’s long-lived token has expired — re-mint it';
  ok(lifted && now.length === 7 && apart(now).length === 0 && now.filter((r) => r.dead).map((r) => r.id).join() === 'dead,r-expired,r-stale'
    && now.filter((r) => r.dead).every((r) => r.billing === tt(DEAD, { name: r.id }) && r.mark === 'long-lived token expired' && r.resume === 'oat-expired')
    && now.filter((r) => !r.dead).every((r) => r.resume === 'serves'),
    'B-8703 follow: ONE verdict for both lists AND the resume\'s (src/resume-account.js) — over the same seven accounts (local and remote) the billing menu and Session Properties offer and refuse the same ones; a dead long-lived token (local and not signed in, the host\'s «oat-expired», a usable-oat verdict whose days ran out) is refused by all three, with the menu\'s sentence and Properties\' mark; a token on its LAST day (0 days left) serves in all three, as on the server', { now, apart: apart(now) });
  ok(pre.length === 7 && apart(pre).join() === 'dead,r-stale', 'CONTROL: Session Properties\' rule before the follow (its oatDeadFor line out) — the two lists apart on the local dead token and the stale usable verdict, by name', apart(pre));
  // AN ACCOUNT WHOSE SIGN-IN NEVER LEAVES THIS MACHINE (an Antigravity one: its row's `hereOnly`, scripts/test-agy-harness.mjs ⑨ — the create refuses it on
  // another machine whatever «Ship subscription logins» says). With that setting on, New Session, the billing menu and Session Properties offered it there;
  // with it off they told of the setting, which would not help. Every list says «this machine only», with no answer of the machine needed; here it is offered
  const APS = fs.readFileSync(path.join(REPO, 'src/lib/app.js'), 'utf8');
  const nsM = /\n(      const (?:awayOnly = [^\n]*\n(?:      (?:const defThere = |this\._nsPaintThere)[^\n]*\n)*      const )?opts = \[\n[\s\S]*?)\n      (?:const unsure = |for \(const \[v, label, disabled\] of opts\))/.exec(APS);
  const work = { id: 'agy-w', name: 'Work', type: 'subscription', backend: 'antigravity', loggedIn: true, facts: null, localOnly: false, hereOnly: true };
  const formRows = (body, host, ship, rows, defId) => {
    const p = { t: tt, bill: { hostLogin: false, longLivedToken: false }, onHost: !!host, hostId: host || '', hostName: host || '', hostRec: null, list: rows, defId, defName: (rows.find((r) => r.id === defId) || {}).name || 'Google login', cliLoginLabel: 'Google login', oatDeadFor, oatExpiredBy, same: false, prev: '' };
    return new Function(...Object.keys(p), body + '\nreturn opts;').call({ settings: { get: () => ship } }, ...Object.values(p));
  };
  const shipOn = (body, x, host) => new Function('a', 't', 'vOf', 'oatDeadFor', 'oatExpiredBy', 'rHostId', 'rHostName', 'bill', 'hostLinked', 'hostSubHeld', 'rTransport', 'shipSubs', 'shipBlocked', body).call({}, x, tt, () => null, oatDeadFor, oatExpiredBy, host, host || '', bill, no, no, host ? 'ssh' : null, true, false);
  const propsOn = (body, x, host) => new Function('x', 'vOf', 'oatDeadFor', 'oatExpiredBy', 'rHost', 'bill', 'hostLinked', 'hostSubHeld', 'rTransport', 'shipSubs', body)(x, () => null, oatDeadFor, oatExpiredBy, host, bill, no, no, host ? 'ssh' : null, true);
  const HERE = '“Work” runs on this machine only. On another machine, pick that machine’s own login.';
  const told = (row) => { if (!nsM) return null;
    const there = formRows(nsM[1], 'host-b', true, [row], row.id), off = formRows(nsM[1], 'host-b', false, [row], undefined), here = formRows(nsM[1], '', false, [row], row.id);
    return { form: there.find((o) => o[0] === row.id) || null, formOff: off.find((o) => o[0] === row.id) || null, byDefault: there[0], noDefault: off[0], hereRow: here.find((o) => o[0] === row.id) || null, hereDefault: here[0],
      menu: [shipOn(sbM[1], row, 'host-b'), billing(row, 'host-b', {}), shipOn(sbM[1], row, null)], props: [propsOn(spM[1], row, 'host-b'), props(spM[1])(row, 'host-b', {}), propsOn(spM[1], row, null)].map(Boolean), note: note(row, 'host-b', {}) };
  };
  const nowHere = told(work), REL = told({ ...work, hereOnly: undefined });
  ok(!!nowHere && JSON.stringify([nowHere.form, nowHere.formOff]) === JSON.stringify([['agy-w', 'Work — this machine only', true], ['agy-w', 'Work — this machine only', true]])
    && JSON.stringify([nowHere.byDefault, nowHere.noDefault, nowHere.hereDefault, nowHere.hereRow]) === JSON.stringify([['', 'Default (Work) — this machine only', true], ['', 'Default (Google login)'], ['', 'Default (Work)'], ['agy-w', 'Work (subscription)']]),
    'New Session: an account that never leaves this machine is listed for another machine as «this machine only» and cannot be picked, «Ship subscription logins» on or off; a Default that names it says so too; on this machine both are offered as before', nowHere);
  ok(!!nowHere && JSON.stringify([nowHere.menu, nowHere.props, nowHere.note]) === JSON.stringify([[HERE, HERE, null], [true, true, false], ['this machine only', HERE]]),
    'the billing menu and Session Properties: refused on another machine with ONE sentence that names what runs there (that machine\'s own login), never the ship setting; offered on this machine', nowHere);
  ok(!!REL && JSON.stringify([REL.form, REL.byDefault, REL.menu[0], REL.props[0]]) === JSON.stringify([['agy-w', 'Work (subscription)'], ['', 'Default (Work)'], null, false]) && String(REL.menu[1]).includes('Ship subscription logins'),
    'CONTROL: the row without its field (the release\'s) — with the setting on all three offer it on the other machine, and with it off the menu names the setting, which would not help', REL);
  // the stopped conversation's own popover leaves such a row out on another machine (never a grey row), as it does a third party's — but the one saved there stays, with its sentence
  const SCS = fs.readFileSync(path.join(REPO, 'src/lib/session-card.js'), 'utf8');
  const awM = /\n        const awayOnly = (\(a\) => [^;]+);[^\n]*\n        const savedPv = ([^;]+);\n/.exec(SCS), flM = /\.\.\.acctList\.(filter\([^\n]*?=== savedPv\))\.map\(/.exec(SCS), whM = /note\.textContent = (savedPv\.type === 'provider' \? [^;]+); pop\.appendChild\(note\)/.exec(SCS);
  const popRows = (host, saved) => { const f = new Function('s', 'acctList', 'overrides', 'tr', `const awayOnly = ${awM[1]}; const savedPv = ${awM[2]}; return { rows: acctList.${flM[1]}.map((a) => a.id), said: savedPv ? ${whM[1]} : null };`); return f({ host }, [work, { id: 'agy-x', name: 'X', type: 'subscription' }, { id: 'pv-1', name: 'P', type: 'provider' }, { id: 'pool-1', name: 'Team', type: 'pooled', pooled: true }], { account: saved }, tt); };
  const pops = awM && flM && whM ? [popRows(null, 'agy-w'), popRows('host-b', ''), popRows('host-b', 'agy-w'), popRows('host-b', 'pv-1'), popRows('host-b', 'pool-1'), popRows(null, 'pool-1')] : null;
  ok(JSON.stringify(pops) === JSON.stringify([{ rows: ['agy-w', 'agy-x', 'pv-1', 'pool-1'], said: null }, { rows: ['agy-x'], said: null }, { rows: ['agy-w', 'agy-x'], said: HERE }, { rows: ['agy-x', 'pv-1'], said: 'A third-party model runs on this machine only for now — start the conversation here' }, { rows: ['agy-x', 'pool-1'], said: 'Pooled accounts run on this machine only' }, { rows: ['agy-w', 'agy-x', 'pv-1', 'pool-1'], said: null }]),
    'a stopped conversation\'s settings: on another machine the account is left out of the list; saved there already, it stays with the sentence; on this machine it is a choice as before — a pool the same, with its own sentence', pops);
  const relAw = awM && awM[1].split(" || !!a.pooled || a.type === 'pooled'"), relRows = relAw && relAw.length === 2 && flM ? new Function('s', 'acctList', 'overrides', `const awayOnly = ${relAw.join('')}; const savedPv = ${awM[2]}; return acctList.${flM[1]}.map((a) => a.id);`)({ host: 'host-b' }, [{ id: 'pool-1', name: 'Team', type: 'pooled', pooled: true }], { account: '' }) : null;
  ok(JSON.stringify(relRows) === JSON.stringify(['pool-1']), 'RED (the release\'s question, no pool in it): the pool was offered there, and the start refused it', relRows);
  // round 645's smalls, each from the drawing lines themselves. THE BILLING MENU'S ROW: what is certain from the row carries no «unconfirmed» while the machine is asked, and no door that changes nothing
  const AGB = require(path.join(REPO, 'src/harnesses/antigravity.js')).ui.billing, COLD = ' (unconfirmed — host-b hasn’t answered the availability check yet)';
  const rowM = /\n( {6}let block = subBlock\(a\);\n[\s\S]*?\n {6}if \(block && !cur\) \{[^\n]*continue; \})\n/.exec(SLS);
  const drawn = (x, why, body = rowM && rowM[1]) => { if (!body) return null; const items = []; new Function('rows', 'subBlock', 'verdictsCold', 't', 'rHostName', 'cur', 'items', 'suffix', `for (const a of rows) { ${body}\n items.push({ off: null }); }`).call({}, [x], () => why, true, tt, 'host-b', false, items, ''); return items.map((i) => [i.off, i.offDoor ? i.offDoor.label : null]); };
  const HERE_LINE = 'if (block && a.hereOnly && !cur)', rows = { here: drawn(work, HERE), other: drawn({ id: 'c', name: 'C' }, 'why'), red: rowM && rowM[1].includes(HERE_LINE) ? drawn(work, HERE, rowM[1].replace(HERE_LINE, 'if (false)')) : null };
  ok(JSON.stringify(rows) === JSON.stringify({ here: [[HERE, null]], other: [['why' + COLD, 'Manage agents…']], red: [[HERE + COLD, 'Manage agents…']] }),
    'the billing menu while the machine has not answered: such an account\'s line is its one sentence, with no «unconfirmed» and no «Manage agents…»; every other blocked line keeps both; RED without its branch', rows);
  // SESSION PROPERTIES › On resume: «Default» naming such an account is marked and stays a choice; the machine's own login is named as that machine's
  const opM = /\n( {4}const defHere = rHost \?[\s\S]*?\n {6}acctSel\.appendChild\(o\);\n {4}\})\n/.exec(SPS);
  const resumeOn = (host, defId, row = work) => { if (!opM) return null; const sel = new Nd('select'); new Function('rHost', 'accts', 'app', 'bill', 't', 'globalLabel', 'subBlocked', 'blockedNote', 'document', 'acctSel', opM[1])(host, [row], { _accounts: { [AGB.defaultIdField]: defId } }, AGB, tt, tt(AGB.globalLogin), (x) => !!host && !!x.hereOnly, (x) => note(x, host, {}), DOC, sel); return sel.children.map((o) => [o.value, o.textContent, !!o.disabled, o.title || ''].join(' | ')); };
  const resumes = [resumeOn('host-b', 'agy-w'), resumeOn('host-b', null), resumeOn(null, 'agy-w')];
  ok(JSON.stringify(resumes) === JSON.stringify([[' | Default · this machine only | false | ' + HERE, 'subscription | Google login (on the host) | false | ', 'agy-w | Work (subscription) · this machine only | true | ' + HERE],
    [' | Default | false | ', 'subscription | Google login (on the host) | false | ', 'agy-w | Work (subscription) · this machine only | true | ' + HERE], [' | Default | false | ', 'subscription | Google login | false | ', 'agy-w | Work (subscription) | false | ']]),
    'Session Properties for a conversation on another machine: a Default that names such an account says «this machine only» and can still be picked, and that machine\'s own login says whose it is; another default, and this machine, as before', resumes);
  // A STOPPED CONVERSATION'S SETTINGS: the same login named so, and a line under the row where nothing is picked and «Default» is such an account
  const mlM = /value: 'subscription', label: (tr\([^\n]+?\)) \},   \/\//.exec(SCS), dhM = /\n {8}const defHere = ([^;]+);\n {8}if \(defHere\) \{[^\n]*note\.textContent = ([^;]+); pop\.appendChild\(note\)/.exec(SCS);
  const stopped = (host, saved, defId) => (awM && mlM && dhM ? new Function('s', 'acctList', 'overrides', 'tr', 'app', 'backend', 'billingRow', `const awayOnly = ${awM[1]}; const defHere = ${dhM[1]}; return [${mlM[1]}, defHere ? ${dhM[2]} : null].join(' | ');`)({ host }, [work, { id: 'agy-x', name: 'X', type: 'subscription' }], { account: saved }, tt, { _accounts: { [AGB.defaultIdField]: defId } }, 'antigravity', () => AGB) : null);
  const stops = [stopped('host-b', '', 'agy-w'), stopped('host-b', 'agy-x', 'agy-w'), stopped('host-b', '', 'agy-x'), stopped(null, '', 'agy-w')];
  ok(JSON.stringify(stops) === JSON.stringify(['Google login (on the host) | Default (Work) — ' + HERE, 'Google login (on the host) | ', 'Google login (on the host) | ', 'Google login | ']),
    'a stopped conversation\'s settings on another machine: that machine\'s own login says whose it is; nothing picked and a Default that is such an account: one line says so, gone where an account is picked, for another default, and on this machine', stops);
  // NEW SESSION: the form stands on that Default, no row picked for the person; its foot says it before the press, and so does the note that a pick went back to Default
  const NFS = fs.readFileSync(path.join(REPO, 'src/lib/new-session-form.js'), 'utf8');
  const nhM = /\n( {6}const defHere = awayOnly\([\s\S]*?\n {6}if \(defHere\) \{[^\n]*\})\n/.exec(APS), rfM = /\n  App\.prototype\._nsRefusal = function \(\) \{\n([\s\S]*?)\n  \};\n/.exec(NFS);
  const form = (away, lost, hidden = false, there = {}) => { if (!nhM || !rfM) return null; const said = [], sel = { value: '', options: [{ dataset: {} }] }; new Function('awayOnly', 'list', 'defId', 'defName', 't', 'acctSel', 'prevOpt', 'showToast', 'defThere', nhM[1])((a) => away && !!a?.hereOnly, [work], 'agy-w', 'Work', tt, sel, lost ? { disabled: true } : null, (w) => said.push(w), there);
    const els = { 'row-account': { style: { display: hidden ? 'none' : '' } }, 'input-account': { selectedOptions: [sel.options[0]] }, 'input-backend': { value: 'antigravity' } };
    const no = new Function('$', 'createRefusal', 'terminalOnly', 'document', rfM[1]).call({ _ns: {} }, (id) => els[id] || null, () => null, () => false, { querySelector: () => null }); return [sel.value, no && no.row, no && no.text, ...said].join(' | '); };
  const NOROAD = { refused: 'not there' }, forms = [form(true, false), form(true, true), form(false, true), form(true, false, true), form(false, false, false, NOROAD), form(false, true, false, NOROAD)];
  ok(JSON.stringify(forms) === JSON.stringify([' | account | ' + HERE, ' | account | ' + HERE + ' | ' + HERE, ' |  | ', ' |  | ', ' | account | not there', ' | account | not there | not there']),
    'New Session on another machine with such a Default: it stays picked, the foot says the sentence before the press, and a pick that went back to it is told so too; so does a Default the paired machine\'s road refuses (B-a69b), in its own sentence; on this machine, and where the harness has no account row, nothing is said', forms);
  // r919 item 4: the «On resume» row WRAPS when doors join it (two accounts, a phone) — the row the door loop draws carries sp-doors, the
  // sheet wraps that row. The tooltip names the button by its own words (the round's catch: one source of the label)
  const loopM = /\n(    for \(const x of accts\) if \(oatDeadFor\(x, vOf\(x\)\)\) \{[^\n]*\}\n)/.exec(SPS);
  const line = (accts) => { const r = new Nd('div'); if (loopM) new Function('accts', 'vOf', 'document', 't', 'acctRow', 'app', 'oatDeadFor', loopM[1])(accts, () => null, DOC, tt, r, {}, oatDeadFor); return r; };
  // r976 (a): ONE LAST DAY — the server serves a token until mint + TTL (accounts.js hasOat) and a row's oatDaysLeft is the floor of
  // the days left, so every reader of it asks oatExpiredBy (below 0): no hand-written comparison of oatDaysLeft against 0 in the
  // files that judge it. CONTROL: a planted «a.oatDaysLeft <= 0» is named
  const DAYS_FILES = ['src/lib/session-lifecycle.js', 'src/lib/session-props.js', 'src/lib/app.js', 'src/lib/manage-agents.js', 'src/resume-account.js', 'src/harnesses/claude-oat-expiry.js'];
  const handDays = (text) => (text.match(/oatDaysLeft\s*(?:<=|<|>=|>)\s*-?0\b|days\s*>=\s*0\b/g) || []);
  const dayHits = DAYS_FILES.map((f) => [f, handDays(fs.readFileSync(path.join(REPO, f), 'utf8')).length]).filter(([, n]) => n);
  const ACC = fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8');
  const serverDay = /oatDaysLeft: Math\.floor\(\(expiresAt - Date\.now\(\)\) \/ 86400000\)/.test(ACC) && /\(a\.oatMintedAt \|\| 0\) \+ this\.OAT_TTL_MS > Date\.now\(\)/.test(ACC);
  console.log('    B-8703 follow, one last day: ' + JSON.stringify({ handWritten: dayHits, serverDay, day0: oatExpiredBy({ oatDaysLeft: 0 }), dayMinus1: oatExpiredBy({ oatDaysLeft: -1 }) }));
  ok(dayHits.length === 0 && serverDay && oatExpiredBy({ oatDaysLeft: 0 }) === false && oatExpiredBy({ oatDaysLeft: -1 }) === true && oatExpiredBy({}) === false,
    'B-8703 follow: ONE last day — the server serves until mint + TTL and the row\'s days are its floor, so 0 days left serves and below 0 is expired; every list, mark and notice asks oatExpiredBy (no hand-written comparison left)', dayHits);
  ok(handDays("if (a.oatDaysLeft <= 0) {").length === 1, 'CONTROL: a planted «a.oatDaysLeft <= 0» is named');   // stale-pins: kept — the control plants the old rule on purpose
  const two = line([LOCAL[0], { ...LOCAL[0], id: 'dead-2', name: 'Second' }]), none = line([LOCAL[1], LOCAL[2]]);
  const css = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf8');
  const tipM = /t\('Re-mint it with «([^»]*)» on this line\.'/.exec(SPS), btnM = /b\.textContent = t\('([^']*)', \{ name: x\.name \|\| '\?' \}\)/.exec(SPS);
  const tipKey = tipM && `Re-mint it with «${tipM[1]}» on this line.`, vv = (k) => VALUES.get(k) || {};
  const quoted = tipM && btnM && tipM[1] === btnM[1] && ['zh', 'ja'].every((l) => { const lab = vv(btnM[1])[l], s = vv(tipKey)[l]; return typeof lab === 'string' && typeof s === 'string' && (s.includes(lab) || [['「{name}」', '『{name}』'], ['“{name}”', '‘{name}’']].some(([a, b]) => s.includes(lab.replace(a, b)))); });
  console.log('    B-8703 follow, the «On resume» row: ' + JSON.stringify({ buttons: two.children.map((c) => c.textContent), cls: two.className, none: [none.children.length, none.className], quoted }));
  ok(!!loopM && two.children.length === 2 && /\bsp-doors\b/.test(two.className) && none.children.length === 0 && !/\bsp-doors\b/.test(none.className || '')
    && /\.session-props \.session-detail-row\.sp-doors \{ flex-wrap: wrap;/.test(css),
    'B-8703 follow: the «On resume» row carries sp-doors when a door joins it, and the sheet WRAPS that row (two expired accounts, a phone); a row with no door stays as it was', { cls: two.className });
  ok(!!quoted, 'B-8703 follow: the disabled option\'s tooltip names the button by its own words, in en, zh and ja', { tip: tipM && tipM[1], button: btnM && btnM[1] });
}
// B-8703 unit 2: the live browser window's status «… Stop it in «Agent browser…» …» (a browser VibeSpace stopped starting) has its DOOR on
// the window's bar beside it — lifted from its source and PRESSED (the gear menu's own target: app.openBrowserProfiles); shown only for
// that status (setStatus's agentBrowser), which the unstable branch alone passes. CONTROL: any other status hides it
{
  const BLW = fs.readFileSync(path.join(REPO, 'src/lib/browser-live-window.js'), 'utf8');
  const abM = /\n  (const abBtn = document\.createElement\('button'\);[^\n]*)\n/.exec(BLW);
  const showM = /const setStatus = \(text, \{ error = false, reconnect = false, hide = false, agentBrowser = false \} = \{\}\) => \{\n    statusEl\.textContent = text \|\| '';\n    (abBtn\.style\.display = agentBrowser \? '' : 'none';)/.exec(BLW);
  const passes = (BLW.match(/agentBrowser: m\.code === 'browser_unstable'/g) || []).length;
  const opened = []; const app = { openBrowserProfiles: (o) => opened.push(o === undefined ? 'opened' : o) };
    // B-8703 follow (r919 item 2): pressed, the profiles window opens ON the browser the words ask to stop (the shown target's profile,
  // else the view's own) — the focus the other doors of the file pass
  const ST = { target: { profileId: 'prof-shown' } };
  let btn = null; try { btn = abM ? new Function('document', 't', 'app', 'st', 'profileId', abM[1] + '\nreturn abBtn;')(DOC, (k) => k, app, ST, 'prof-own') : null; } catch (e) { btn = null; }
  if (btn && typeof btn.onclick === 'function') { btn.onclick(); ST.target = null; btn.onclick(); }
  // r976 (c): the TEMPORARY browser (no profile at all) — the door opens the whole list (focus null)
  let tmp = null; try { tmp = abM ? new Function('document', 't', 'app', 'st', 'profileId', abM[1] + '\nreturn abBtn;')(DOC, (k) => k, app, { target: null }, null) : null; } catch (e) { tmp = null; }
  if (tmp && typeof tmp.onclick === 'function') tmp.onclick();
  const shown = (on) => { const b = { style: {} }; if (showM) new Function('abBtn', 'agentBrowser', showM[1])(b, on); return b.style.display; };
  console.log('    B-8703 unit 2 (Agent browser), the facts judged: ' + JSON.stringify({ lifted: !!abM, label: btn && btn.textContent, door: btn && btn.dataset && btn.dataset.door, opened, shownOn: shown(true), shownOff: shown(false), passes }));
  ok(!!btn && btn.tagName === 'BUTTON' && btn.textContent === 'Agent browser…' && btn.dataset.door === 'agent-browser' && opened.length === 3 && opened[0].focus === 'prof-shown' && opened[1].focus === 'prof-own' && opened[2].focus === null && !!showM && shown(true) === '' && passes === 1,
    'B-8703 unit 2: a browser VibeSpace stopped starting — «Agent browser…» stands on the live window\'s bar beside the status that names it; PRESSED, it opens the gear menu\'s own target (app.openBrowserProfiles); only its status, and that of one that is older than its folder, shows it', { opened, passes });
  ok(!!showM && shown(false) === 'none', 'CONTROL B-8703 unit 2: any other status hides «Agent browser…» (setStatus without agentBrowser)', shown(false));
  // the read's catch: «only the unstable status shows it» was a count of ONE passer's text — every mention of agentBrowser in the file is
  // one of its six known forms (the follow: its rank, its folded row) and abBtn's display is set twice (made hidden; setStatus), so no other call can show it. CONTROL: a
  // planted setStatus(…, { agentBrowser: true }) is named
  const KNOWN = ['agentBrowser: 1', "agentBrowser'", 'agentBrowser = false', "agentBrowser ? '' : 'none'", "agentBrowser: m.code === 'browser_unstable' || m.code === 'browser_engine_older'", 'agentBrowser: abBtn'];   // (…older than its folder: row B-e523, its row has the way out too)
  const passers = (text) => { const all = (text.match(/\bagentBrowser\b[^,;)}\n]*/g) || []).map((x) => x.trim()); return { all: all.length, others: all.filter((x) => !KNOWN.includes(x)), shows: (text.match(/\babBtn\.style\.display\s*=/g) || []).length }; };
  const pa = passers(BLW), pp = passers(BLW + "\nsetStatus('x', { agentBrowser: true });\n");
  console.log('    B-8703 unit 2 (Agent browser), who can show it: ' + JSON.stringify({ tip: pa, planted: pp }));
  ok(pa.all === 6 && pa.others.length === 0 && pa.shows === 2, 'B-8703 unit 2: no other road shows «Agent browser…» — every mention of agentBrowser is one of its six known forms, abBtn\'s display set only at its making and in setStatus', pa);
  ok(pp.others.length === 1 && pp.others[0] === 'agentBrowser: true', 'CONTROL B-8703 unit 2: a planted setStatus(…, { agentBrowser: true }) is named', pp);
}
// B-8703 part 3 (主开发 r533): THE OPEN USAGE POPUP IS REDRAWN THE MOMENT spend.allowOverageTurns FLIPS — the real meter (installUsageMeter,
// _setupUsage, _renderUsage; in the one client bundle) over the minimal DOM, the popup OPEN with an in-use Credits chip; the switch flipped
// through the settings' own listeners; the chip's tip and the door read AT ONCE (no poll in this leg: _pollUsage is a no-op). RED CONTROL:
// the release had no listener — a settings object that never delivers one leaves the open popup as it was (the door drawn, «refused» said)
if (CL && CL.UM && typeof CL.UM.installUsageMeter === 'function') {
  const REFUSED = 'Automatic turns are refused on this account while it bills paid overage (a Spending setting can allow them).';
  const RUNS = 'Automatic turns still run on this account while it bills paid overage (its Spending setting allows them).';
  const flip = (deliver) => {
    const App = class {}; CL.UM.installUsageMeter(App); const app = new App();
    const vals = { 'spend.allowOverageTurns': false }, ls = {};
    app.settings = { get: (k) => vals[k], on: (k, f) => { (ls[k] = ls[k] || []).push(f); } };
    app._pollUsage = () => {};
    const bar = new Nd('div'), pop = new Nd('div'); bar.id = 'taskbar-usage'; pop.id = 'usage-popup';
    DOC.body.append(bar, pop);
    let err = null, before = null, after = null;
    try {
      app._setupUsage();
      const now = Date.now();
      app._applyUsage({ rateLimit: { fetchedAt: now, overage: { inUse: true, asOf: now } }, globalLogin: { loggedIn: true } });
      app._renderUsage();
      const read = () => ({ door: /usage-spend-door/.test(pop.innerHTML), refused: pop.innerHTML.includes(REFUSED), runs: pop.innerHTML.includes(RUNS) });
      before = read();
      vals['spend.allowOverageTurns'] = true;
      if (deliver) for (const f of ls['spend.allowOverageTurns'] || []) f(true);
      after = read();
    } catch (e) { err = String((e && e.stack) || e).slice(0, 400); }
    bar.remove(); pop.remove();
    return { err, before, after, listeners: (ls['spend.allowOverageTurns'] || []).length };
  };
  const live = flip(true), ctl = flip(false);
  console.log('    B-8703 part 3, the facts judged: ' + JSON.stringify({ live, control: ctl }));
  ok(!live.err && live.listeners === 1 && !!live.before && live.before.door && live.before.refused && !live.before.runs && !!live.after && !live.after.door && live.after.runs && !live.after.refused,
    'B-8703 part 3: the OPEN usage popup is redrawn the moment spend.allowOverageTurns flips — the meter registers ONE listener; before, the in-use Credits chip says «refused» with «Allow automatic turns…» beside it; at once after (no poll), the chip says «still run» and the door is gone', live);
  ok(!ctl.err && !!ctl.after && ctl.after.door && ctl.after.refused && !ctl.after.runs, 'CONTROL B-8703 part 3: the release (no listener — one never delivered) leaves the open popup as it was when the switch flips — the door drawn, «refused» said (red)', ctl);
} else ok(false, 'B-8703 part 3: the usage meter is in the client bundle (installUsageMeter)', Object.keys(CL || {}));
if (CL) {
  const { NL, UT, SM, WN, LB, SU, SET, SS, DAL, AID, UTR, IW, OCR, BNP, CAD } = CL;
  // need-line: the door makers DRIVEN (reader #4) — settingsDoor {section} opens the row's whole section; without, Settings searched
  // for the row's own words; integrationDoor with no id opens the window
  {
    const opened = [], ints = [];
    const app = { _settingsUI: { open: (o) => opened.push(o) }, openIntegration: (id) => ints.push(id) };
    const sd = NL.settingsDoor(app, 'spend.unattendedPerIdentityDay', { section: true }), ss = NL.settingsDoor(app, 'browser.maxRunning'), sx = NL.settingsDoor(app, 'no.such.row'), it0 = NL.integrationDoor(app, null), it1 = NL.integrationDoor(app, 'llm');
    for (const d of [sd, ss, it0, it1]) if (d && typeof d.run === 'function') d.run();
    const cat = SS.SETTINGS_SCHEMA['spend.unattendedPerIdentityDay'].category, lab = SS.SETTINGS_SCHEMA['browser.maxRunning'].label;
    ok(sd && ss && sx === null && JSON.stringify(opened) === JSON.stringify([{ category: String(cat) }, { search: String(lab) }]) && JSON.stringify(ints) === '[null,"llm"]' && sd.door === 'settings:spend.unattendedPerIdentityDay',
      'need-line (reader #4): settingsDoor { section } opens the row\'s whole Settings section, plain it searches the row\'s own words, an unknown row draws no door; integrationDoor with no id opens the window', { opened, ints });
    ok(!('needLineHtml' in NL) && !('bindNeedDoors' in NL) && !/needLineHtml|bindNeedDoors/.test(fs.readFileSync(path.join(REPO, 'src/lib/need-line.js'), 'utf8')), 'reader #16: need-line.js has no string twin (needLineHtml / bindNeedDoors — no surface used them; a listener bound with no signal)');
  }
  // reader #0: copyText SAYS whether it copied — the clipboard API, else the textarea fallback's own answer (execCommand)
  {
    const nav = globalThis.navigator;
    const run = async (clip, exec) => { nav.clipboard = clip; EXEC_COPY = exec; return UT.copyText('k'); };
    const got = [await run({ writeText: async () => {} }, false), await run({ writeText: async () => { throw new Error('denied'); } }, true), await run({ writeText: async () => { throw new Error('denied'); } }, false), await run(null, false), await run(null, true)];
    ok(JSON.stringify(got) === '[true,true,false,false,true]', 'reader #0: copyText resolves true / false — the clipboard took it; refused but the fallback copied; refused and the fallback too; no clipboard API and the fallback refused; no API, the fallback copied (r.399: always undefined)', got);
  }
  // machines-1: the ssh error's cause in words (reader #4) and the public-key door's every answer (reader #0 / #8)
  {
    const W = typeof SM.hostErrorWords === 'function' ? SM.hostErrorWords : null;
    const w = (raw) => (W ? W(raw, 'ubuntu@gpu-01') : null);
    const a = w('ubuntu@gpu-01: Permission denied (publickey).'), b = w('ssh: connect to host gpu-01 port 22: Connection refused'), c = w('ssh: connect to host gpu-01 port 22: Connection timed out'), d = w('ssh: Could not resolve hostname gpu-01'), e = w('Host key verification failed.'), f = w('weird');
    ok(a && a.refused && a.words === 'Can’t sign in to ubuntu@gpu-01: it refused the key.' && b && !b.refused && /connection was refused/.test(b.words) && /no answer/.test(c.words) && /name was not found/.test(d.words) && /host key changed/.test(e.words) && f.words === 'Can’t reach ubuntu@gpu-01.',
      'machines-1 (reader #4): an ssh machine\'s error, CLASSIFIED — refused the key (its door: the public key to add) / connection refused / no answer / name not found / host key changed / the rest', { a, b, c, d, e, f });
    class FakeSidebar {}
    SM.installSidebarMounts(FakeSidebar);
    const sb = new FakeSidebar();
    const opened = [];
    sb._hostsData = { key: { exists: false }, hosts: [] };
    sb._showAddHostDialog = (hd, from) => opened.push([hd, from]);
    const nav = globalThis.navigator;
    const press = async (answer, clip = { writeText: async (x) => { clip.got = x; } }, exec = false) => {
      FETCH = async (url, o) => { if (!/\/public-key\/read$/.test(String(url)) || !o || o.method !== 'POST') return stray('machines-1 (reader #4)')(url, o); if (answer instanceof Error) throw answer; return { ok: answer.status === 200, status: answer.status, json: async () => answer.body }; };
      nav.clipboard = clip; EXEC_COPY = exec;
      const row = DOC.createElement('div'); DOC.body.appendChild(row);
      const more = DOC.createElement('details'); row.appendChild(more);
      const place = (n) => { for (const o of row.querySelectorAll('.mounts-key-shown')) o.remove(); row.insertBefore(n, more); };
      if (typeof sb._publicKeyDoor !== 'function') return { missing: true };
      await sb._publicKeyDoor({ id: 'h1', name: 'gpu-01', user: 'ubuntu', host: 'gpu-01' }, 'ubuntu@gpu-01', place);
      const shown = row.querySelector('.mounts-key-shown');
      row.remove();
      return { shown, clip, code: shown ? shown.dataset.code : null, words: shown ? (shown.querySelector('.need-words') || shown).textContent : '', field: shown ? shown.querySelector('textarea') : null, doors: shown ? shown.querySelectorAll('button').filter((b) => b.dataset.door !== 'dismiss') : [] };
    };
    const KEY = 'ssh-ed25519 AAAAC3fake needs-doors';
    const okKey = { status: 200, body: { ok: true, keys: [{ publicKey: KEY, source: 'file' }] } };
    const r1 = await press(okKey);
    const r2 = await press(okKey, { writeText: async () => { throw new Error('denied'); } }, false);
    ok(!r1.missing && !r1.shown && r1.clip.got === KEY && r2.shown && r2.code === 'copy_refused' && r2.field && r2.field.value === KEY && r2.field.readOnly === true && /select the key in this field/.test(r2.words) && r2.shown.querySelector('textarea') === r2.field,
      'machines-1 (reader #0): «Copy the public key to add» — copied, it says so; a clipboard that REFUSED shows the key itself in a read-only field on the row, the words pointing at THAT field (r.399: «Copied» either way)', { r1: r1.missing ? 'no _publicKeyDoor' : { shown: !!r1.shown, got: r1.clip.got }, r2: { code: r2.code, words: r2.words, value: r2.field && r2.field.value } });
    const r3 = await press({ status: 404, body: { ok: false, code: 'no_key' } });
    const before3 = opened.length;
    if (r3.doors && r3.doors[0]) r3.doors[0].click();
    const r4 = await press({ status: 404, body: { ok: false, code: 'not_ssh' } });
    const r5 = await press({ status: 403, body: { error: 'x', code: 'human_only' } });
    const r6 = await press(new Error('offline'));
    ok(r3.code === 'no_key' && /^No public key to show/.test(r3.words) && r3.doors.length === 1 && r3.doors[0].dataset.door === 'key-setup' && r3.doors[0].textContent === 'Add it again with a key…' && opened.length === before3 + 1
      && r4.code === 'not_ssh' && /dials in/.test(r4.words) && r4.doors.length === 0 && r5.code === 'human_only' && /shown only to you/.test(r5.words) && r6.code === 'network' && /Could not reach VibeSpace/.test(r6.words),
      'machines-1 (reader #8): a key that cannot be shown says WHY by its code — no key (and «Add it again with a key…»: Add machine\'s create / paste a key) / a dial machine / refused / the hub not reached (r.399: one «no key» toast for all)', { r3: [r3.code, r3.words], r4: [r4.code, r4.words], r5: [r5.code, r5.words], r6: [r6.code, r6.words] });
    // verifier #3: «Add it again with a key…» does what its words say for THIS machine — the door hands the machine to the form; the form
    // is filled from it (name, user, address, port), SAYS it replaces it, and its submit names the record it replaces; the plain
    // «Add machine» is blank and replaces nothing
    const handed = opened.length ? opened[opened.length - 1][1] : null;
    const seen = [];
    const sb3 = new FakeSidebar();
    sb3._hostsData = { key: { exists: true, path: '/k' }, hosts: [] };
    sb3._mountsDialog = (title, fields, submit, onSubmit, opts) => { seen.push({ title, fields, submit, onSubmit, opts }); return {}; };
    sb3._renderMounts = () => {};
    // lane lg-remote-hardening (B-7f0b D6) meets this leg: a saved machine's first contact offers its host key for a pin and the
    // Add waits for that dialog; the person here closes it without pinning (trusted on first use, as before)
    const firstContact = [];
    sb3._showHostKeyDialog = async (h, o) => { firstContact.push(h && h.id); if (o && o.done) o.done(); };
    const H3 = { id: 'h1', name: 'gpu-01', user: 'ubuntu', host: 'gpu-01.example', port: 2222 };
    FakeSidebar.prototype._showAddHostDialog.call(sb3, sb3._hostsData, H3);
    FakeSidebar.prototype._showAddHostDialog.call(sb3, sb3._hostsData);
    const [dA, dP] = seen;
    const val = (d, k) => (d && (d.fields.find((x) => x.key === k) || {}).value) || '';
    const note = dA ? dA.fields.filter((x) => x.type === 'note').map((x) => x.value).join(' ') : '';
    const posts = [];
    // its addresses: the Add (POST /api/hosts) and the saved machine's connectivity test (POST /api/hosts/<id>/test, D6's «still tested»)
    FETCH = async (url, o) => { const u = String(url); if (u !== '/api/hosts' && !/^\/api\/hosts\/[^/]+\/test$/.test(u)) return stray('machines-1 (verifier #3) and D6')(url, o); posts.push([u, o && o.body ? JSON.parse(o.body) : null]); return { ok: true, status: 200, json: async () => (u === '/api/hosts' ? { success: true, id: 'h2' } : { ok: true }) }; };
    if (dA) await dA.onSubmit({ name: val(dA, 'name'), user: val(dA, 'user'), host: val(dA, 'host'), port: val(dA, 'port'), keyChoice: 'default' }, { close() {}, err: { isConnected: true } }).catch(() => {});
    const sent = (posts.find(([u]) => u === '/api/hosts') || [])[1];
    ok(handed && handed.id === 'h1' && dA && ['name', 'user', 'host', 'port'].map((k) => val(dA, k)).join('|') === 'gpu-01|ubuntu|gpu-01.example|2222' && /replaces “gpu-01”/.test(note) && /replace/i.test(dA.submit)
      && sent && sent.replaces === 'h1' && sent.name === 'gpu-01' && sent.port === '2222' && firstContact.join() === 'h2' && dP && ['name', 'user', 'host'].every((k) => !val(dP, k)) && !dP.fields.some((x) => x.type === 'note') && val(dP, 'port') === '' && (dP.fields.find((x) => x.key === 'port') || {}).placeholder === '22',   // B-2ca0: the port is EMPTY until typed (22, or the port the hub's ssh config gives an alias)
      'machines-1 (verifier #3): «Add it again with a key…» opens THIS machine\'s form — filled from it (name, user, address, port), saying it REPLACES it, its submit naming the record it replaces; the plain Add machine stays blank, its port too: empty, 22 its placeholder (r.dcd495a1f: a blank form, the refusing row kept; B-2ca0: an empty port is 22 or the alias\'s own)', { handed: handed && handed.id, fields: dA && dA.fields.map((x) => [x.key, x.value]), submit: dA && dA.submit, sent });
    // the verifier's list for picks 1–2 (closure): the replaced machine's exit grants and port forwards go with its old entry (a new
    // record, a new id) — the note SAYS so, and says to set them again (never carried over)
    ok(/old entry is removed once the new one is saved/.test(note) && /Its exit grants and port forwards go with the old entry — set them again once the machine is added\./.test(note),
      '«Add and replace» (closure, picks 1–2): the form\'s note names what goes with the old entry — its exit grants and port forwards — and says to set them again', note);
    // lane lg-remote-hardening (B-7f0b D6): a first-contact dialog that fails to open (it throws before its shell) never holds the
    // Add — the wait ends and the connectivity test runs (it used to wait for a close that never came: the Add hung)
    posts.length = 0;
    sb3._showHostKeyDialog = async () => { throw new Error('no modal shell'); };
    let addEnded = false;
    if (dA) dA.onSubmit({ name: val(dA, 'name'), user: val(dA, 'user'), host: val(dA, 'host'), port: val(dA, 'port'), keyChoice: 'default' }, { close() {}, err: { isConnected: true } }).catch(() => {}).then(() => { addEnded = true; });
    for (let i = 0; i < 50 && !addEnded; i++) await new Promise((r) => setImmediate(r));
    ok(addEnded && posts.some(([u]) => u === '/api/hosts/h2/test'),
      'lg-remote-hardening D6: a first-contact Host key dialog that fails to open ends the Add\'s wait — the saved machine is still tested (never an Add that hangs)', posts.map(([u]) => u).join(' '));
    FETCH = noFetch;
  }
  // machines-1 (verifier #2): the public-key door's answer is the PANEL's, per machine — a Machines re-render (the hosts-updated /
  // mounts-updated broadcast) puts it back on the machine's row; its «Dismiss» ends it, as do the machine's removal and a re-test that passes
  {
    class Sb2 {}
    SM.installSidebarMounts(Sb2);
    const sb2 = new Sb2();
    let onGlobal = null;
    sb2.app = { ws: { onGlobal: (f) => { onGlobal = f; } } };
    sb2.listEl = DOC.createElement('div'); DOC.body.appendChild(sb2.listEl);
    sb2._activeTab = 'mounts';
    const H1 = { id: 'h1', name: 'gpu-01', user: 'ubuntu', host: 'gpu-01', port: 22, keyPath: '/k', keySource: 'app' };
    let hostsNow = [H1];
    const failing = () => ({ ok: false, error: 'ubuntu@gpu-01: Permission denied (publickey).', at: Date.now() });
    sb2._hostStatus = { h1: failing() };
    const KEY2 = 'ssh-ed25519 AAAAC3fake needs-doors-2';
    FETCH = async (url) => {
      const u = String(url);
      const body = u === '/api/mounts' ? { mounts: [], shares: [], rcloneAvailable: true } : u === '/api/hosts' ? { hosts: hostsNow, key: { exists: true } } : u === '/api/mount-tokens' ? { tokens: [] } : u === '/api/machine-mounts' ? { mounts: [] } : /\/public-key\/read$/.test(u) ? { ok: true, keys: [{ publicKey: KEY2, source: 'file' }] } : null;
      if (!body) return stray('machines-1 (verifier #2)')(url);
      return { ok: true, status: 200, json: async () => body };
    };
    globalThis.navigator.clipboard = { writeText: async () => { throw new Error('denied'); } }; EXEC_COPY = false;
    const rowOf = () => sb2.listEl.querySelectorAll('.mounts-row').find((r) => r._hostId === 'h1') || null;
    const answerOf = () => { const r = rowOf(); const a = r && r.querySelector('.mounts-key-shown'); return a ? `${a.dataset.code}:${(a.querySelector('textarea') || {}).value || ''}` : null; };
    const doorOf = (root, name) => (root ? root.querySelectorAll('.need-door').find((b) => b.dataset.door === name) || null : null);
    const ask = async () => { const d = doorOf(rowOf(), 'public-key'); if (d) d.click(); await tick(10); };
    // A BROADCAST'S ASSERT READS THE REDRAW IT CAUSES: the panel coalesces a broadcast's redraw (src/lib/sidebar-mounts.js
    // _renderMountsSoon: coalesce(…, 250), a trailing timer); every redraw of THIS panel is kept (its promise), and a broadcast
    // waits, inside its own bound, for the redraw it caused and for that redraw to land in THIS leg's stand-in
    const renders = [], ownRender = sb2._renderMounts;
    sb2._renderMounts = function (...a) { const r = ownRender.apply(this, a); renders.push(r); return r; };
    const COALESCE_WAIT_MS = 3000;
    const render = async (ev) => {
      if (ev && onGlobal) {
        const n = renders.length, t0 = Date.now();
        onGlobal({ type: ev });
        while (renders.length === n && Date.now() - t0 < COALESCE_WAIT_MS) await tick(20);
        if (renders.length === n) throw new Error(`the ${ev} broadcast caused no redraw within ${COALESCE_WAIT_MS / 1000} s`);
        await renders[renders.length - 1];
      } else await sb2._renderMounts();
      await tick(10);
    };
    let err2 = null;
    const seen2 = {};
    try {
      await render();
      await ask(); seen2.answered = answerOf();
      await render('hosts-updated'); seen2.hostsUpdated = answerOf();
      await render('mounts-updated'); seen2.mountsUpdated = answerOf();
      const dis = doorOf(rowOf() && rowOf().querySelector('.mounts-key-shown'), 'dismiss');
      if (dis) dis.click();
      seen2.dismissed = answerOf(); await render(); seen2.dismissedRerender = answerOf();
      await ask(); sb2._hostStatus.h1 = { ok: true, latencyMs: 5, at: Date.now() }; await render(); sb2._hostStatus.h1 = failing(); await render(); seen2.afterPass = answerOf();
      await ask(); hostsNow = []; await render(); hostsNow = [H1]; await render(); seen2.afterRemove = answerOf();
    } catch (e) { err2 = String((e && e.stack) || e).slice(0, 400); }
    // NOTHING LEFT IN FLIGHT: the panel's tab is put away (a coalesced timer still pending draws nothing: its callback asks for the
    // mounts tab) and every redraw it started has landed in its OWN stand-in, before the list and the stand-in go
    sb2._activeTab = null;
    const landed = await Promise.allSettled(renders);
    seen2.redraws = renders.length; seen2.redrawsRejected = landed.filter((x) => x.status === 'rejected').length;
    sb2.listEl.remove();
    ok(!err2 && seen2.redrawsRejected === 0 && seen2.answered === 'copy_refused:' + KEY2 && seen2.hostsUpdated === seen2.answered && seen2.mountsUpdated === seen2.answered && seen2.dismissed === null && seen2.dismissedRerender === null && seen2.afterPass === null && seen2.afterRemove === null,
      'machines-1 (verifier #2): the public-key door\'s answer (here the key in its field) survives a Machines re-render — the hosts-updated and mounts-updated broadcasts put it back on the machine\'s row; its «Dismiss» ends it, and so do a re-test that passes and the machine\'s removal (r.dcd495a1f: gone at the next render)', { err2, seen2 });
    FETCH = noFetch;
  }
  // for-you-2: the For-you window's door DRAWN and PRESSED (reader #4), the tray row's closer and its door (reader #4 / #10)
  {
    const it = { id: 'h1', status: 'open', sessionKey: 'claude:x', text: 'A helper needs your approval to use Bash', createdAt: Date.now(), action: { type: 'helper-ask', requestId: 'r1' } };
    const jumps = [];
    const model = { jump: (k, x) => jumps.push([k, x.id]) };
    const el = DOC.createElement('div');
    const v = { reply: { show: false, enabled: false, code: 'card_item', why: 'Answered on the conversation’s card — open the conversation to answer it' } };
    if (fn('IW', 'paintWhy')) IW.paintWhy(el, v.reply.why, v, it, model);
    const btn = el.querySelector('.need-door');
    if (btn) btn.click();
    const el2 = DOC.createElement('div');
    if (fn('IW', 'paintWhy')) IW.paintWhy(el2, 'Background Work item — answer it in the job panel', { reply: { show: false, enabled: false, code: 'job_item', why: 'x' } }, it, model);
    ok(fn('IW', 'paintWhy') && btn && btn.dataset.door === 'jump' && btn.textContent === 'Open the conversation and answer' && /^Answered on the conversation’s card/.test(el.textContent) && JSON.stringify(jumps) === '[["claude:x","h1"]]' && !el2.querySelector('.need-door') && el2.textContent === 'Background Work item — answer it in the job panel',
      'for-you-2 (reader #4): the For-you pane\'s note on a parked ask carries «Open the conversation and answer» — PRESSED, it jumps to the conversation; another note draws no door', { jumps, text: el.textContent });
    const ctx = { t: (x, p) => (p ? x.replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined ? String(p[k]) : m)) : x), wordsOf: (i) => i.text, detailOf: () => '', nameFor: () => 'Session 1', replyState: () => ({ show: false }) };
    const FA = require(path.join(REPO, 'src/foryou-actions.js'));
    const pointer = (FA.POINTER_ROWS || []).find((x) => !(FA.PARKED_ASK_TYPES || []).includes(x) && !(FA.wayOf && FA.wayOf(x)));   // (one that names no place of its own: .468's names its account's row)
    const html = (item) => UTR.renderRow({ item, band: 2 }, ctx).innerHTML;
    const hp = html(it), hm = html({ ...it, id: 'm1', action: { type: 'main-ask', requestId: 'r2' } }), ho = pointer ? html({ ...it, id: 'p1', text: 'A pointer', action: { type: pointer, requestId: 'r3' } }) : '';
    const attr = (h, cls, a) => { const m = new RegExp(`<button[^>]*class="${cls}[^"]*"[^>]*\\b${a}="([^"]*)"`).exec(h); return m ? m[1] : null; };
    ok(attr(hp, 'ut-act ut-dismiss ut-hide', 'data-label') === 'Stop reminding (the conversation stays paused)' && attr(hm, 'ut-act ut-dismiss ut-hide', 'data-label') === 'Stop reminding (the conversation stays paused)' && (!pointer || attr(ho, 'ut-act ut-dismiss ut-hide', 'data-label') === 'Hide'),
      'for-you-2 (reader #4): the tray row of a parked ask, DRAWN — its one closer says «Stop reminding (the conversation stays paused)»; another pointer\'s says «Hide»', { parked: attr(hp, 'ut-act ut-dismiss ut-hide', 'data-label'), pointer, other: attr(ho, 'ut-act ut-dismiss ut-hide', 'data-label') });
    ok(attr(hp, 'ut-go', 'data-label') === 'Open the conversation and answer' && attr(hp, 'ut-go', 'aria-label') === 'Open the conversation and answer' && /class="ut-go ut-go-answer"/.test(hp) && (!pointer || attr(ho, 'ut-go', 'data-label') === 'Chat'),
      'reader #10: the tray and the phone sheet draw the parked ask\'s door — the row\'s trailing door (its press is the jump to the conversation) says «Open the conversation and answer»; another row\'s says «Chat»', { parked: attr(hp, 'ut-go', 'data-label'), other: attr(ho, 'ut-go', 'data-label') });
    const hw = html({ ...it, id: 't1', text: 'A terminal waits', action: { type: 'terminal-waits', sessionId: 's1' } });
    ok(attr(hw, 'ut-go', 'data-label') === 'Open the terminal' && attr(hw, 'ut-go', 'aria-label') === 'Open the terminal' && /<button[^>]*data-answer="open"[^>]*>Open the terminal<\/button>/.test(hw), 'row B-1c52: one door, one name: a terminal that waits says «Open the terminal» on its folded row\'s door as on the button of the opened one', { folded: attr(hw, 'ut-go', 'data-label') });
    const hi = html({ ...it, id: 'i1', text: 'It is waiting to run: ls /etc/hosts', action: { type: 'interactive-ask', sessionId: 's1', call: 7 } });
    ok(attr(hi, 'ut-go', 'data-label') === 'Open the conversation and answer' && /<button[^>]*data-answer="open"[^>]*>Open the conversation and answer<\/button>/.test(hi) && !/<a\b|data-path/.test(hi), '…and a conversation of the third mode «Open the conversation and answer»; no path in the agent\'s words is made pressable', { folded: attr(hi, 'ut-go', 'data-label') });
    const CSS = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf8');
    ok(/\.ut-go\.ut-go-answer::after \{ white-space: normal;/.test(CSS) && /:has\(> \.ut-go-answer\) > :is\(\.ut-text, \.ut-meta\) \{ margin-right: 104px; \}/.test(CSS), 'reader #10: the longer door wraps inside itself on the phone (never cut), and the row\'s words keep clear of it');
  }
  // browser-live-1: the loop banner's doors — which views draw them and WHICH TAB they act on (reader #2 / #4)
  {
    const rows = [{ targetId: T32('A'), active: true, title: 'Mail' }, { targetId: T32('B'), active: false, title: 'Bank' }];
    const loop = { urls: ['https://bank.example/a', 'https://bank.example/b'], hops: 14, sinceMs: 9000, targetId: T32('B') };
    const rowOf = fn('LB', 'loopTabRowOf') ? LB.loopTabRowOf : () => null, shown = fn('LB', 'loopDoorsShown') ? LB.loopDoorsShown : () => ({});
    const r = rowOf(rows, loop), gone = rowOf(rows.slice(0, 1), loop), none = rowOf(rows, { ...loop, targetId: undefined });
    ok(r === rows[1] && gone === null && none === null, 'reader #2: the banner\'s doors act on the LOOPING tab\'s row (the fact\'s target id) — never the active tab; a looping tab that is not listed (or a fact naming none) gives no row', { r, gone, none });
    const sv = shown({ row: r }), sd = shown({ row: r, driving: true }), sh = shown({ row: r, human: true }), sn = shown({ row: null, driving: true });
    ok(JSON.stringify([sv, sd, sh, sn]) === JSON.stringify([{ stop: true, close: false }, { stop: true, close: true }, { stop: false, close: true }, { stop: false, close: false }]),
      'reader #2 / #4: the show flags — a conversation\'s view may stop; a close only while driving or in the person\'s own window; no looping row ⇒ no door at all', [sv, sd, sh, sn]);
    const acts = [];
    const bn = LB.createLoopBanner(DOC, { stop: () => acts.push(['stop', rowOf(rows, loop)]), close: () => acts.push(['close', rowOf(rows, loop)]) });
    bn.render(loop, null, sv);
    const s1 = bn.parts.stop && bn.parts.stop.style.display === '' && bn.parts.close.style.display === 'none' && bn.parts.stop.textContent === 'Stop loading';
    if (bn.parts.stop) bn.parts.stop.click();
    bn.render(loop, null, sn);
    ok(s1 && acts.length === 1 && acts[0][0] === 'stop' && acts[0][1] === rows[1] && bn.parts.doors.style.display === 'none' && /may propose clearing the site’s stored login/.test(bn.parts.hint.textContent),
      'browser-live-1: the loop banner draws its ways out as DOORS on its line — «Stop loading» pressed stops the LOOPING tab; with no looping row no door is drawn', acts.map((x) => [x[0], x[1] && x[1].title]));
  }
  // window-manager-1: move mode, DRIVEN (reader #4 / #12) — Esc and «Cancel» put the window AND its preview rect back, every listener leaves
  {
    const wm = Object.create(WN.WindowManager.prototype);
    const el = DOC.createElement('div'); el.style.cssText = 'left: 100px; top: 50px; width: 400px; height: 300px; z-index: 7';
    DOC.body.appendChild(el);
    const win = { id: 'w1', element: el, isMaximized: false, isMinimized: false, _isSnapped: false, onResize() {} };
    Object.assign(wm, { windows: new Map([['w1', win]]), zIndex: 50, workspace: { offsetWidth: 1600, offsetHeight: 1000, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1600, height: 1000 }) }, focusWindow() {}, witnessGeometry() {}, _captureGridBounds() {}, _notify() {}, restore() {} });
    PREVIEW = DOC.createElement('div'); PREVIEW.style.cssText = 'left: 10%; top: 5%';
    const fire = (type, init = {}) => DOC.dispatchEvent({ type, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, ...init });
    const listening = () => ['mousemove', 'mousedown', 'keydown'].map((x) => DOC.listening(x)).join(',');
    const overlayUp = () => DOC.body.children.some((c) => c.querySelector && c.querySelector('.move-mode-hint'));
    let witnessed = 0;
    wm.witnessGeometry = () => { witnessed++; };
    const run = async (end) => {
      witnessed = 0;
      wm.startMoveMode('w1');
      const hint = DOC.body.querySelector('.move-mode-hint'), cancel = hint ? hint.querySelector('.move-mode-cancel') : null;
      fire('mousemove', { clientX: 900, clientY: 700 });
      await tick(8);
      const moved = { left: el.style.left, preview: PREVIEW.style.left };
      if (end === 'esc') fire('keydown', { key: 'Escape' });
      // verifier #0: a REAL press on «Cancel» — its mousedown reaches the document's CAPTURE listener first (the drop's), then the click
      // comes only to a button still on the page (a mousedown that dropped the window took the hint, and the click never comes)
      let mid = null;
      if (end === 'cancel') { fire('mousedown', { target: cancel || el }); mid = { listening: listening(), overlay: overlayUp(), witnessed }; if (cancel && cancel.isConnected) cancel.click(); }
      if (end === 'drop') fire('mousedown', { target: DOC.body });
      return { moved, mid, cancel: cancel ? cancel.textContent : null, left: el.style.left, top: el.style.top, z: el.style.zIndex, preview: PREVIEW.style.left, listening: listening(), overlay: overlayUp(), witnessed };
    };
    const esc = await run('esc');
    const can = await run('cancel');
    const drop = await run('drop');
    ok(esc.moved.left !== '100px' && esc.moved.preview !== '10%' && esc.left === '100px' && esc.top === '50px' && esc.z === '7' && esc.preview === '10%' && esc.listening === '0,0,0' && !esc.overlay,
      'window-manager-1 (reader #4 / #12): move mode, Esc — the window back EXACTLY where it was, its desktop-preview rect too (processMove moved both live), the overlay gone, every listener removed', esc);
    ok(can.cancel === 'Cancel' && can.left === '100px' && can.preview === '10%' && can.listening === '0,0,0' && !can.overlay,
      'reader #12: the hint carries «Cancel» — a button every input can press (a touch tablet has no Esc); its press does what Esc does, never a drop', can);
    ok(drop.left !== '100px' && drop.listening === '0,0,0' && !drop.overlay, 'window-manager-1 (reader #4): a click drops the window where it is and removes EVERY listener of the mode — the Esc one too', drop);
    ok(can.mid && can.mid.overlay && can.mid.listening === '1,1,1' && can.mid.witnessed === 0 && can.left === '100px' && can.top === '50px' && can.preview === '10%' && can.witnessed === 0 && can.listening === '0,0,0' && !can.overlay && drop.witnessed === 1,
      'window-manager-1 (verifier #0): a REAL press on «Cancel» — its mousedown through the document\'s capture listener is NO drop (the mode still on: the hint up, its three listeners, no placement recorded), the click that follows puts the window back in place; a press anywhere else is the drop', { can, dropWitnessed: drop.witnessed });
    const CSS = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf8');
    const hintCss = (/\.move-mode-hint \{[^}]*\}/.exec(CSS) || [''])[0];
    ok(/box-shadow: var\(--shadow-window\)/.test(hintCss) && !/rgba\(/.test(hintCss) && /\.move-mode-hint > \.move-mode-cancel \{ pointer-events: auto; \}/.test(CSS), 'reader #12: the hint\'s shadow is the theme\'s (--shadow-window, no literal colour); its Cancel takes the pointer (the hint itself lets it through)', hintCss);
    PREVIEW = null; el.remove();
  }
  // desktop-apps-27: «Choose another file…» DRAWN and PRESSED (reader #4); the words without facts are whole (reader #9)
  {
    let repicks = 0;
    const mk = (code, o = {}) => (fn('DAL', 'debRefusalLine') ? DAL.debRefusalLine({ code }, { debPath: '/home/u/app.deb', machine: 'gpu-01', repick: () => { repicks++; }, ...o }) : null);
    const l1 = mk('file_missing'), l2 = mk('file_unreadable'), l3 = mk('not_found'), l4 = mk('file_missing', { debPath: '' });
    const b1 = l1 && l1.querySelector('.need-door');
    if (b1) b1.click();
    ok(l1 && b1 && b1.dataset.door === 'deb-repick' && b1.textContent === 'Choose another file…' && repicks === 1 && /^This file is not on gpu-01: \/home\/u\/app\.deb/.test(l1.textContent) && l2 && /cannot be read on gpu-01/.test(l2.textContent) && l3 === null && l4 === null,
      'desktop-apps-27 (reader #4): a .deb file that is not there DRAWS «Choose another file…» on its line — pressed, the path form reopens; any other refusal draws none', { l1: l1 && l1.textContent, repicks });
    const w = [AID.appRefusalText('file_missing'), AID.appRefusalText('file_unreadable'), AID.appRefusalText('file_missing', { path: '/a.deb' }), AID.appRefusalText('file_missing', { machine: 'gpu-01', path: '/a.deb' })];
    ok(w[0] === 'The .deb file is not there any more.' && w[1] === 'The .deb file cannot be read.' && w[2] === w[0] && w[3] === 'This file is not on gpu-01: /a.deb' && w.every((x) => !/ on : |: $| on \{|\{path\}/.test(x)),
      'reader #9: appRefusalText(file_missing | file_unreadable) with no path / machine is a WHOLE sentence (r.399 picks: «在上找不到这个文件：»)', w);
  }
  // closure 3 (item 2): «A LIVE DOOR» MEANS A PRESS REACHES WHAT ITS WORDS PROMISE — ②b reads a run that calls something (and,
  // since closure 3, not only a closer) as live; what a run's other call DOES it cannot follow. remove-failed's doors are PRESSED
  // here by name: «Forget it» (its own confirm, then the forget request for THIS entry), «Copy the command» (the recipe on the
  // clipboard), «Close» (the dialog gone, nothing sent)
  {
    const sent = [], nav = globalThis.navigator, clip = { writeText: async (x) => { clip.got = x; } };
    const hadElement = Object.prototype.hasOwnProperty.call(globalThis, 'Element');
    if (!hadElement) globalThis.Element = Nd;   // a sheet's close detaches through Element.prototype.remove (utils createModalShell)
    const okBtn = async () => { for (let i = 0; i < 50; i++) { await tick(2); const b = DOC.body.querySelectorAll('button.btn-create').pop(); if (b) return b; } return null; };
    const lineOf = () => DOC.body.querySelectorAll('.desktop-adopt-witness').pop() || null;
    const doorIn = (line, name) => (line ? line.querySelectorAll('.need-door').find((x) => x.dataset.door === name) || null : null);
    FETCH = async (url, o) => { const u = String(url); if (!u.startsWith('/api/desktop/')) return stray('desktop-apps (remove, forget)')(url, o); sent.push(u); const forget = /\/forget$/.test(u); return { ok: forget, status: forget ? 200 : 500, json: async () => (forget ? { ok: true } : { ok: false, code: 'failed', error: 'the recipe exited 100', output: 'E: frob is held' }) }; };
    nav.clipboard = clip;
    const row = { id: 'app-frob', label: 'Frob', remove: { exec: 'apt-get', args: ['remove', '-y', 'frob'] } };
    const open = async () => { sent.length = 0; if (!fn('DAL', 'removeRegistered')) return null; const p = DAL.removeRegistered(row, { onDone: async () => ({ registry: [] }) }); const c = await okBtn(); if (c) c.click(); await p; return lineOf(); };
    const l1 = await open();
    const asked = sent.slice();
    const cp = doorIn(l1, 'remove-copy'); if (cp) cp.click(); await tick(10);
    const copied = clip.got || null, stays = !!(l1 && l1.isConnected);
    const n0 = sent.length; const cl = doorIn(l1, 'remove-close'); if (cl) cl.click(); await tick(5);
    const closed = !!l1 && !l1.isConnected && sent.length === n0;
    const l2 = await open();
    const fg = doorIn(l2, 'remove-forget'); if (fg) fg.click();
    const c2 = await okBtn(); const confirmWords = c2 ? c2.textContent : null; if (c2) c2.click(); await tick(10);
    const forgot = sent.filter((u) => u === '/api/desktop/apps/app-frob/forget');
    ok(asked.join() === '/api/desktop/apps/app-frob/remove' && !!fg && fg.textContent === 'Forget it' && confirmWords === 'Forget' && forgot.length === 1 && !!l2 && !l2.isConnected,
      'remove-failed (closure 3, item 2): «Forget it» PRESSED reaches its act — its own confirm («Forget»), then the forget request for THIS entry (…/app-frob/forget); the failed dialog closes', { asked, door: fg && fg.textContent, confirmWords, sent: sent.slice(0, 4), open: !!(l2 && l2.isConnected) });
    ok(!!copied && /apt-get remove -y frob/.test(copied) && stays && closed, 'remove-failed (closure 3, item 2): «Copy the command» PRESSED puts the recipe on the clipboard (the dialog stays); «Close» PRESSED closes it and sends nothing', { copied, stays, closed });
    FETCH = noFetch; nav.clipboard = null;
    if (!hadElement) delete globalThis.Element;
  }
  // settings-13: «Takes effect after a reload» against the value this PAGE LOADED with, re-judged on the store's change event (reader #4 / #13)
  {
    const path13 = Object.keys(SS.SETTINGS_SCHEMA).find((p) => { const r = SS.SETTINGS_SCHEMA[p]; return r && !r.liveApply && r.type === 'boolean' && !r.store; });
    const sch = SS.SETTINGS_SCHEMA[path13];
    const loadWith = async (vals) => { FETCH = async (url, o) => (/^\/api\/settings\b/.test(String(url)) ? { ok: true, status: 200, json: async () => ({ ...vals }) } : stray('settings-13')(url, o)); const m = new SET.SettingsManager(); await m.load(); FETCH = async (url, o) => (/^\/api\/settings\b/.test(String(url)) ? { ok: true, status: 200, json: async () => ({}) } : stray('settings-13')(url, o)); return m; };
    const line = (m) => { if (!fn('SU', 'SettingsUI') || typeof SU.SettingsUI.prototype._reloadLine !== 'function') return null; const ui = Object.create(SU.SettingsUI.prototype); ui.settings = m; ui.app = {}; const l = ui._reloadLine(path13, sch); if (l) DOC.body.appendChild(l); return l; };
    const m = await loadWith({});
    const l = line(m);
    const shown = () => (l ? l.style.display !== 'none' : null);
    const s0 = shown();
    m.set(path13, !sch.default); const s1 = shown();
    m.set(path13, sch.default); const s2 = shown();
    const m3 = await loadWith({});
    const l3 = line(m3);
    m3.applyRemote({ [path13]: !sch.default });   // another client's change, by the broadcast
    const s3 = l3 ? l3.style.display !== 'none' : null;
    if (l3) l3.remove();
    const door = l && l.querySelector('.need-door');
    if (door) door.click();
    const m2 = await loadWith({});
    m2.set(path13, !sch.default);   // changed EARLIER in the page's life (a quick menu, another window) — before Settings is first drawn
    const l2 = line(m2);
    ok(path13 && l && JSON.stringify([s0, s1, s2, s3]) === '[false,true,false,true]' && door && door.textContent === 'Reload now' && RELOADS === 1 && l2 && l2.style.display !== 'none',
      `settings-13 (reader #4 / #13): a row that takes effect at the next load (${path13}) shows «Takes effect after a reload» + «Reload now» once its value differs from the one this PAGE LOADED with — re-judged on the store's change (this page, another client's broadcast); a value moved before Settings was first drawn shows it too`, { s: [s0, s1, s2, s3], l2: l2 && l2.style.display, reloads: RELOADS });
    if (l) l.remove();
    if (l2) l2.remove();
    // the stores' debounced saves (500 ms after a set) leave with the leg — else their POST /api/settings lands in a LATER leg's
    // stub (channels-accounts-4 read two of them once the bundling legs after this one moved the clock: B-1e9a's move, the meeting)
    for (const x of [m, m2, m3]) if (x && x._saveTimer) { clearTimeout(x._saveTimer); x._saveTimer = null; }
    FETCH = noFetch;
  }
  // settings-13 (verifier #1): the reload lines' store listeners leave with the surface that bound them — a Settings window opened on
  // the row, drawn again twice (a re-render, a search keystroke) and closed: ONE listener for the row while it is drawn, NONE after the close
  {
    const path1 = Object.keys(SS.SETTINGS_SCHEMA).find((p) => { const r = SS.SETTINGS_SCHEMA[p]; return r && !r.liveApply && r.type === 'boolean' && !r.store; });
    // its addresses: the settings store, and the channel adapters the Settings window it opens asks for (answered {} as before)
    FETCH = async (url, o) => (/^\/api\/settings\b/.test(String(url)) || String(url) === '/api/channels/adapters' ? { ok: true, status: 200, json: async () => ({}) } : stray('settings-13 (verifier #1)')(url, o));
    const m = new SET.SettingsManager(); await m.load();
    const wins = new Map();
    let win = null;
    const app = { settings: m, isMobile: false, wm: { windows: wins, revealWindow() {}, createWindow: (o) => { win = { id: 'settings-1', type: o.type, content: DOC.createElement('div'), onClose: null }; wins.set(win.id, win); DOC.body.appendChild(win.content); return win; } } };
    const counts = [];
    let err1 = null, drawn = false;
    const count = () => (m._listeners && m._listeners[path1] ? m._listeners[path1].size : 0);
    try {
      const ui = new SU.SettingsUI(app);
      const label = String(SS.SETTINGS_SCHEMA[path1].label);
      ui.open({ search: label }); counts.push(count());
      drawn = !!win.content.querySelector('.settings-reload-need');
      const content = win.content.querySelector('.settings-content'), nav = win.content.querySelector('.settings-nav');
      ui._renderContent(content, nav); counts.push(count());
      const inp = win.content.querySelector('.settings-search');
      inp.value = label; inp.oninput(); counts.push(count());
      if (typeof win.onClose === 'function') win.onClose();
      win.content.remove();
      counts.push(count());
    } catch (e) { err1 = String((e && e.stack) || e).slice(0, 400); }
    ok(!err1 && drawn && JSON.stringify(counts) === '[1,1,1,0]',
      `settings-13 (verifier #1): the reload line's store listener (${path1}) leaves with the surface that bound it — one while the row is drawn (open, a re-render, a search keystroke), none after the window closes (r.dcd495a1f: one more per render, kept after the close)`, { err1, drawn, counts });
    FETCH = noFetch;
  }
  // B-7aef (B-8703's remainder, items 3–4): A SETTINGS ROW WHOSE WORDS NAME A COMMAND ELSEWHERE CARRIES ITS DOOR on the row's own line
  // (src/lib/settings-ui.js SETTINGS_DOORS — a row's `door` names one). Every schema row with a `door` is drawn by the REAL SettingsUI
  // (the window opened searched for the row's label) and its door PRESSED: «Diagnostics report…» opens the report (app._openDiagnostics),
  // «Customize UI…» enters Customize mode (app._customize.enter) — the gear menu's own commands; on a phone no Customize door (the gear
  // menu's own rule: no Customize mode there); an app without the opener draws no door (a dead button is worse than none); no such row's
  // words route by a menu path (the path net). RED CONTROLS, copies of settings-ui.js: a renderer without its door line draws none; a
  // Customize door that forgets the phone is drawn there
  {
    const SUSRC = fs.readFileSync(path.join(REPO, 'src/lib/settings-ui.js'), 'utf8');
    const suOf = async (src, tag) => {   // settings-ui.js bundled alone from a given source (a RED control's copy, built by anchored())
      const swap = { name: 'su-src', setup(b) { b.onLoad({ filter: /settings-ui\.js$/ }, () => ({ contents: src, loader: 'js' })); } };
      const out = await esbuild.build({ stdin: { contents: "export * as SU from './settings-ui.js';", resolveDir: path.join(REPO, 'src/lib'), sourcefile: tag + '-entry.js', loader: 'js' }, bundle: true, format: 'esm', write: false, plugins: [swap, stubBuildVersion], logLevel: 'silent', loader: { '.css': 'empty' } });
      const f = path.join(TMP, tag + '.mjs'); fs.writeFileSync(f, out.outputFiles[0].text);
      return (await import(pathToFileURL(f).href)).SU;
    };
    const DOORED = Object.keys(SS.SETTINGS_SCHEMA).filter((p) => SS.SETTINGS_SCHEMA[p] && SS.SETTINGS_SCHEMA[p].door);
    const WORDS = { diagnostics: 'Diagnostics report…', customize: 'Customize UI…', frontends: 'Paired frontends…' /* row B-3dc8 P2 U2a */, connections: 'Connections…' /* row B-2565 U4 */ };
    const draw = async (S, p, { isMobile = false, openers = true } = {}) => {
      FETCH = async () => ({ ok: true, status: 200, json: async () => ({}) });
      const m = new SET.SettingsManager(); await m.load();
      const wins = new Map(), calls = [];
      let win = null, err = null, door = null, onLine = false;
      const app = { settings: m, isMobile, wm: { windows: wins, revealWindow() {}, createWindow: (o) => { win = { id: 'settings-1', type: o.type, content: DOC.createElement('div'), onClose: null }; wins.set(win.id, win); DOC.body.appendChild(win.content); return win; } } };
      if (openers) { app._openDiagnostics = () => calls.push('diagnostics'); app._customize = { enter: () => calls.push('customize') }; app._openFrontends = () => calls.push('frontends'); app._openConnections = () => calls.push('connections'); }
      let words = null, data = null;
      try {
        new S.SettingsUI(app).open({ search: String(SS.SETTINGS_SCHEMA[p].label) });
        const row = win.content.querySelectorAll('.settings-row').find((r) => r.dataset.path === p);
        const info = row && row.querySelector('.settings-row-info');
        door = info ? info.querySelector('.need-door[data-door]') : null;
        // ON ITS LINE: the door stands in the row's words, right after the description (before the details fold and the key)
        const kids = info ? info.children : [], di = kids.findIndex((k) => /\bsettings-row-desc\b/.test(k.className || ''));
        onLine = !!door && di >= 0 && kids[di + 1] === door;
        words = door ? door.textContent : null; data = door ? door.dataset.door : null;
        if (door) door.click();
      } catch (e) { err = String((e && e.stack) || e).slice(0, 400); }
      if (win) { if (typeof win.onClose === 'function') win.onClose(); win.content.remove(); }
      if (m._saveTimer) { clearTimeout(m._saveTimer); m._saveTimer = null; }
      FETCH = async () => { throw new Error('no fetch in this leg'); };
      return { err, door: !!door, onLine, words, data, calls };
    };
    const want = (p) => SS.SETTINGS_SCHEMA[p].door;
    const pressed = (r, p) => !r.err && r.door && r.onLine && r.data === want(p) && r.words === WORDS[want(p)] && JSON.stringify(r.calls) === JSON.stringify([want(p)]);
    const D = {};
    for (const p of DOORED) D[p] = await draw(SU, p);
    const pathNet = TABLES.find((x) => x.scope === 'ui').T.NET.path;
    ok(DOORED.includes('telemetry.enabled') && DOORED.includes('chrome.arrangement') && DOORED.every((p) => want(p) in WORDS && pressed(D[p], p) && !pathNet.test(String(SS.SETTINGS_SCHEMA[p].description))),
      `B-7aef: every Settings row whose words name a command elsewhere (${DOORED.join(', ')}) carries that command's door on its own line, PRESSED — «Diagnostics report…» opens the report, «Customize UI…» enters Customize mode; its words name no menu path`, D);
    const phone = await draw(SU, 'chrome.arrangement', { isMobile: true }), bare = await draw(SU, 'telemetry.enabled', { openers: false }), bareC = await draw(SU, 'chrome.arrangement', { openers: false });
    const phoneOk = (r) => !r.err && !r.door && r.calls.length === 0;
    ok(phoneOk(phone) && phoneOk(bare) && phoneOk(bareC), 'B-7aef: on a phone the Customize door is not drawn (the gear menu offers no Customize mode there); an app without the opener draws no door (never a dead button)', { phone, bare, bareC });
    const noDoor = await suOf(anchored(SUSRC, '    if (door && door.when(this.app || {})) info.append(', '    if (false) info.append(', 'B-7aef: the renderer draws no door'), 'su-nodoor');
    const nd = await draw(noDoor, 'telemetry.enabled');
    ok(!nd.err && !pressed(nd, 'telemetry.enabled'), 'RED control: a renderer without its door line leaves the row\'s words with no door — the judge above goes red', nd);
    const noPhone = await suOf(anchored(SUSRC, "when: (app) => !app.isMobile && typeof app._customize?.enter === 'function'", "when: (app) => typeof app._customize?.enter === 'function'", 'B-7aef: the Customize door forgets the phone'), 'su-nophone');
    const np = await draw(noPhone, 'chrome.arrangement', { isMobile: true });
    ok(!np.err && !phoneOk(np), 'RED control: a Customize door that forgets the phone is drawn there — the phone judge goes red', np);
    // B-e670 (主开发 r15169): THE LINE UNDER A ROW SAYS THE VALUE THE ROW HAS NOW. The Codex window's line and the entry label's are
    // drawn again when their row changes; the reset arrow draws a new control and tells the row (settings-ui.js _refreshControl), or
    // the line would go on naming the size (what a long conversation costs) that was just turned off. The REAL window over a stored
    // value: the line before, the arrow PRESSED, the line after. RED CONTROL: a copy whose reset does not tell the row
    {
      const LINED = { 'codex.contextWindow': { stored: '872k', line: '.settings-codex-window-fact', on: /872,000 tokens/, off: /^No size is asked for/ }, 'claude.entryLabel': { stored: 'my-team', line: '.settings-entry-label-fact', on: /«my-team»/, off: /^Off: / } };
      const pressReset = async (S, p) => {
        const r = { err: null, before: null, after: null, value: null };
        FETCH = async (u) => ({ ok: true, status: 200, json: async () => (String(u) === '/api/settings' ? { [p]: LINED[p].stored } : {}) });
        const m = new SET.SettingsManager(); await m.load();
        const wins = new Map();
        let win = null;
        const app = { settings: m, isMobile: false, wm: { windows: wins, revealWindow() {}, createWindow: (o) => { win = { id: 'settings-1', type: o.type, content: DOC.createElement('div'), onClose: null }; wins.set(win.id, win); DOC.body.appendChild(win.content); return win; } } };
        try {
          new S.SettingsUI(app).open({ search: String(SS.SETTINGS_SCHEMA[p].label) });
          const row = win.content.querySelectorAll('.settings-row').find((x) => x.dataset.path === p), line = row.querySelector(LINED[p].line);
          r.before = line.textContent;
          row.querySelector('.settings-reset-btn').click();
          await tick();
          r.after = line.textContent; r.value = m.get(p);
        } catch (e) { r.err = String((e && e.stack) || e).slice(0, 400); }
        if (win) { if (typeof win.onClose === 'function') win.onClose(); win.content.remove(); }
        if (m._saveTimer) { clearTimeout(m._saveTimer); m._saveTimer = null; }
        FETCH = async () => { throw new Error('no fetch in this leg'); };
        return r;
      };
      const was = (r, p) => !r.err && LINED[p].on.test(r.before) && r.value === SS.SETTINGS_SCHEMA[p].default, told = (r, p) => was(r, p) && LINED[p].off.test(r.after);
      const R = {}, Q = {}, quiet = await suOf(anchored(SUSRC, "    row.dispatchEvent(new Event('change'));", '', 'B-e670: a reset that does not tell the row'), 'su-quiet');
      for (const p of Object.keys(LINED)) { R[p] = await pressReset(SU, p); Q[p] = await pressReset(quiet, p); }
      ok(Object.keys(LINED).every((p) => told(R[p], p)), 'B-e670: after the reset arrow the line under the row says what the next start does now — «No size is asked for…» under the Codex window, «Off: …» under the entry label', R);
      ok(Object.keys(LINED).every((p) => was(Q[p], p) && Q[p].after === Q[p].before), 'RED control: a reset that does not tell the row leaves the line on the value just turned off, under both rows', Q);
    }
  }
  // plugins-integrations-13: the https why's door, DRAWN (reader #4 / #14) — on the default «auto» the line also says what is missing
  {
    const drawn = (mode) => {
      const opened = [];
      const app = { settings: { get: (k) => (k === 'server.https' ? mode : undefined) }, _settingsUI: { open: (o) => opened.push(o) } };
      const box = DOC.createElement('div');
      OCR.renderConnectRow(box, { label: 'Connect', words: {}, whys: { 'self-hosted': 'Connecting needs an https address: turn on Tailscale HTTPS, or paste a Dropline key' } }, { connectWhy: 'self-hosted', account: {} }, () => {}, { app });
      const w = box.querySelector('.oauth-connect-words'), b = w && w.querySelector('.need-door');
      if (b) b.click();
      return { text: w ? w.textContent : '', door: b ? b.textContent : null, opened };
    };
    const au = drawn('auto'), of = drawn('off');
    ok(/HTTPS Certificates for your tailnet in the Tailscale admin console/.test(au.text) && au.door === 'Use my own certificate files…' && au.opened.length === 1 && au.opened[0].search === SS.SETTINGS_SCHEMA['server.https'].label
      && !/Tailscale admin console/.test(of.text) && of.door === 'Turn on HTTPS…' && of.opened.length === 1,
      'plugins-integrations-13 (reader #4 / #14): «Connecting needs an https address» — on the default «auto» the line also says what is missing (the tailnet\'s HTTPS certificates, on Tailscale\'s side) and its door is the row for «My own certificate files»; with https off, «Turn on HTTPS…»', { au, of });
    const VT = fs.readFileSync(path.join(REPO, 'src/lib/voice-teach-ui.js'), 'utf8'), IWS = fs.readFileSync(path.join(REPO, 'src/lib/integrations-window.js'), 'utf8'), PU = fs.readFileSync(path.join(REPO, 'src/lib/plugins-ui.js'), 'utf8');
    ok(/renderConnectRow\(box, DROPLINE_CONNECT, st, rerender, \{ app \}\)/.test(VT) && /renderConnectRow\(box, v\.connect, st, \(\) => refresh\(v\.id\), \{ app \}\)/.test(IWS) && /renderVoiceSheet\([\s\S]{0,120}app: this \}\)/.test(PU) && !/t\('[^']*Services › Integrations/.test(VT + PU),   // stale-pins: kept — a «gone» check: the old words must stay out
      'plugins-integrations-13: both surfaces hand the app to the Connect block (its door is drawn on the voice sheet AND the Integrations card); no wrong menu path in the key link or the chip\'s title');
  }
  // B-1e9a cure: the person's row hides the cluster's Dropline settings (an earlier Connect saved its own client id there) — the
  // Connect block SAYS it, with the ONE press that heals it: PUT /api/integrations/<row> {use:'cluster'}, then a redraw
  {
    const puts = []; let redrawn = 0;
    FETCH = async (url, o) => { if (!String(url).startsWith('/api/integrations/')) return stray('B-1e9a cure')(url, o); puts.push([String(url), o && o.method, o && o.body ? JSON.parse(o.body) : null]); return { ok: true, status: 200, json: async () => ({ ok: true }) }; };
    const decl = { label: 'Connect', words: { shadowed: 'An earlier Connect hides the cluster settings' }, whys: { 'self-hosted': 'x' } };
    const box = DOC.createElement('div');
    OCR.renderConnectRow(box, decl, { presetShadowed: 'dropline', connectVia: 'relay', account: {} }, () => { redrawn++; }, {});
    const sh = box.querySelector('.oauth-connect-shadow-words'), use = box.querySelector('.oauth-use-cluster');
    if (use) use.click();
    await new Promise((r) => setTimeout(r, 5));   // the press's PUT and its redraw
    const plain = DOC.createElement('div');
    OCR.renderConnectRow(plain, decl, { presetShadowed: null, connectVia: 'relay', account: {} }, () => {}, {});
    ok(!!sh && /hides the cluster settings/.test(sh.textContent) && !!use && puts.length === 1 && puts[0][0] === '/api/integrations/dropline' && puts[0][1] === 'PUT' && JSON.stringify(puts[0][2]) === '{"use":"cluster"}' && redrawn === 1
      && !plain.querySelector('.oauth-use-cluster'),
      'B-1e9a cure: a person\'s row hiding the cluster\'s settings is SAID on the Connect block with its one press — «Use the cluster\'s settings» = PUT /api/integrations/dropline {use:"cluster"}, then a redraw; with nothing hidden there is no such press', { puts, redrawn, words: sh && sh.textContent });
    FETCH = noFetch;
  }
  // B-1e9a cure 3 (4): SEVERAL cluster settings and none the default — the block draws the status's CHOICES as its picker (PUT
  // {clusterKey}, then a redraw), never the one press the store would refuse; a refusal or an unreachable hub is said in the
  // card's OWN sentence, never the store's English
  {
    const OCRSRC = fs.readFileSync(path.join(REPO, 'src/lib/oauth-connect-row.js'), 'utf8');
    const ocrOf = async (src, tag) => {   // the block bundled alone from a given source (a RED control's copy, built by anchored())
      const swap = { name: 'ocr-src', setup(b) { b.onLoad({ filter: /oauth-connect-row\.js$/ }, () => ({ contents: src, loader: 'js' })); } };
      const out = await esbuild.build({ stdin: { contents: "export * as OCR from './oauth-connect-row.js';", resolveDir: path.join(REPO, 'src/lib'), sourcefile: tag + '-entry.js', loader: 'js' }, bundle: true, format: 'esm', write: false, plugins: [stubBuildVersion, swap], logLevel: 'silent', loader: { '.css': 'empty' } });
      const f = path.join(TMP, tag + '.mjs'); fs.writeFileSync(f, out.outputFiles[0].text);
      return (await import(pathToFileURL(f).href)).OCR;
    };
    const decl = { label: 'Connect', words: { shadowed: 'A saved client id hides the cluster settings' }, whys: { 'self-hosted': 'x' } };
    const CH = [{ key: 'teamA', label: 'Team A' }, { key: 'teamB', label: 'Team B' }];
    const STORE_NO = { error: 'cannot use the cluster default for Dropline: the cluster provides 2 presets and none is named as preferred — choose one', code: 'no-cluster-default' };
    const drive = async (ocr, answer, choices = CH) => {
      const puts = []; let redrawn = 0;
      // only THIS leg's calls are its (the moved chain's meeting on 2.369.413's base: another leg's late fetches — /api/hosts, /api/mounts… — land
      // here): they go on to the stub that stood before this drive, as they did on the base (an answer of ours broke that leg's render)
      const before0 = FETCH;
      FETCH = async (url, o) => { if (!String(url).startsWith('/api/integrations/')) return before0(url, o); puts.push([String(url), o && o.method, o && o.body ? JSON.parse(o.body) : null]); if (answer === null) throw new Error('unreachable'); return { ok: true, status: answer.error ? 409 : 200, json: async () => answer }; };
      const before = new Set(DOC.body.children), toastsBefore = new Set(DOC.body.querySelectorAll('.global-toast-body'));
      const box = DOC.createElement('div');
      ocr.renderConnectRow(box, decl, { presetShadowed: 'dropline', presetChoices: choices, connectVia: 'relay', account: {} }, () => { redrawn++; }, {});
      const pick = box.querySelector('.oauth-use-cluster-pick'), press = box.querySelector('.oauth-use-cluster');
      const opts = pick ? pick.querySelectorAll('option').map((o) => [o.value, o.textContent]) : [];
      if (pick) { pick.value = 'teamB'; pick.onchange(); } else if (press) press.click();
      const fresh = () => DOC.body.querySelectorAll('.global-toast-body').filter((x) => !toastsBefore.has(x)).map((x) => x.textContent);
      for (let i = 0; i < 20 && !(redrawn || fresh().length); i++) await tick(10);
      await tick(10);
      const said = fresh(), after = pick ? pick.value : null;
      // the toasts this drive made leave the page — each toast, and a stack it made (a later leg reads every toast body there)
      for (const b of DOC.body.querySelectorAll('.global-toast-body').filter((x) => !toastsBefore.has(x))) if (b.parentNode) Nd.prototype.remove.call(b.parentNode);
      for (const n of DOC.body.children.filter((c) => !before.has(c))) Nd.prototype.remove.call(n);
      FETCH = noFetch;
      return { pick: !!pick, press: !!press, opts, puts, redrawn, said, after };
    };
    const OK = await drive(OCR, { ok: true }), NO = await drive(OCR, STORE_NO), NUL = await drive(OCR, null);
    ok(OK.pick && !OK.press && OK.opts.length === 3 && OK.opts[0][0] === '' && OK.opts[0][1] === 'Use the cluster\'s settings' && OK.opts[2][0] === 'teamB' && OK.opts[2][1] === 'Cluster preset · Team B'
      && OK.puts.length === 1 && OK.puts[0][0] === '/api/integrations/dropline' && OK.puts[0][1] === 'PUT' && JSON.stringify(OK.puts[0][2]) === '{"clusterKey":"teamB"}' && OK.redrawn === 1 && !OK.said.length,
      'B-1e9a cure 3: several cluster settings and none the default ⇒ the Connect block draws them as its PICKER («Use the cluster\'s settings» ▸ «Cluster preset · …»), never the press the store refuses; a choice = PUT /api/integrations/dropline {clusterKey}, then a redraw', OK);
    ok(NO.said.some((s) => s.includes('Could not update')) && !NO.said.some((s) => /cannot use the cluster default|presets and none/.test(s)) && NO.redrawn === 1
      && NUL.said.some((s) => s.includes('Server unreachable — nothing was changed')) && NUL.redrawn === 0 && NUL.after === '',
      'B-1e9a cure 3: a refused choice is the card\'s OWN sentence («Could not update», then a redraw) — never the store\'s English; an unreachable hub says so, redraws nothing and puts the picker back on its head (the same choice again is a change)', { NO: NO.said, NUL: NUL.said, redrawn: [NO.redrawn, NUL.redrawn], after: NUL.after });
    const PR = await drive(OCR, STORE_NO, null);   // the ONE press (no choices): its refusal in its own words
    ok(!PR.pick && PR.press && PR.puts.length === 1 && JSON.stringify(PR.puts[0][2]) === '{"use":"cluster"}' && PR.said.some((s) => s.includes('Could not switch to the cluster default')) && !PR.said.some((s) => /cannot use the cluster default/.test(s)) && PR.redrawn === 1,
      'B-1e9a cure 3: the one press refused ⇒ «Could not switch to the cluster default» (the card\'s words for the press), never the store\'s English, then a redraw', { said: PR.said, puts: PR.puts });
    const noPick = await ocrOf(anchored(OCRSRC, '    if (choices) {\n', '    if (false) {\n', 'B-1e9a cure 3: the picker not drawn'), 'ocr-nopick');
    const NP = await drive(noPick, STORE_NO);
    ok(!NP.pick && NP.press && NP.puts.length === 1 && JSON.stringify(NP.puts[0][2]) === '{"use":"cluster"}', 'RED control: without the picker the block draws the one press the store refuses when the settings are several', { pick: NP.pick, press: NP.press, puts: NP.puts });
    const rawSaid = await ocrOf(anchored(OCRSRC, "      if (r.error) showToast(body.clusterKey ? t('Could not update') : t('Could not switch to the cluster default'), { type: 'error' });", "      if (r.error) showToast(r.message || r.error, { type: 'error' });", 'B-1e9a cure 3: the store\'s refusal shown raw'), 'ocr-rawsaid');
    const RS = await drive(rawSaid, STORE_NO);
    ok(RS.said.some((s) => /cannot use the cluster default/.test(s)), 'RED control: the store\'s refusal shown raw (the parent) puts the store\'s English sentence in the toast', { said: RS.said });
  }
  // browser-profiles-4: the browser list's needs said ONCE, each with its door's target — the chosen cloud browser's own card
  {
    const rows = [{ id: 'chromium', control: { ok: true } }, { id: 'cloud:browserbase', control: { ok: true } }, { id: 'cloud:kernel', control: { ok: true } }, { id: 'local-window', control: { ok: false, code: 'provider_needs_consent' } }];
    const ch = typeof BNP.providerChoices === 'function' ? BNP.providerChoices({ providers: rows }) : [];
    const needs = typeof BNP.providerNeedsOf === 'function' ? BNP.providerNeedsOf(ch, { chosen: 'cloud:kernel' }) : [];
    const none = typeof BNP.providerNeedsOf === 'function' ? BNP.providerNeedsOf(BNP.providerChoices({ providers: rows.slice(0, 1) })) : null;
    ok(needs.length === 2 && needs[0].need === 'key' && needs[0].integration === 'cloud:kernel' && needs[1].setting === 'window.realDesktopTargets'
      && ch.filter((c) => c.need === 'key').every((c) => !/⚙|→|Integrations/.test(c.note)) && Array.isArray(none) && none.length === 0,
      'browser-profiles-4: the cloud rows no longer say «(⚙ → Integrations)» each — ONE line under the list, its door the chosen cloud browser\'s card; the desktop window\'s consent its switch; nothing when nothing needs it', { needs, notes: ch.map((c) => c.note) });
  }
  // usage-16: on with no key ⇒ the chip is the door to the key's card; a DOOR chip's words wrap in the narrow rail (reader #6)
  {
    const PU = fs.readFileSync(path.join(REPO, 'src/lib/plugins-ui.js'), 'utf8'), CSS = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf8');
    ok(/t\('Add the API key…'\)/.test(PU) && /if \(p\.enabled && !p\.configured && !stopW\) onChip = \(\) => this\.openIntegration\?\.\(p\.integration \|\| 'llm'\)/.test(PU),
      'usage-16: the LLM plugin on with no key — its chip says «Add the API key…» and opens the key\'s card');
    const rule = (/\nbutton\.plugin-chip-primary \{[^}]*\}/.exec(CSS) || [''])[0];
    ok(/white-space: normal/.test(rule) && /text-overflow: clip/.test(rule) && CSS.lastIndexOf(rule) > CSS.indexOf('.plugin-chip { max-width: 100%'),
      'usage-16 (reader #6): a primary chip is a DOOR — its words wrap in the narrow rail, never ellipsized («填写 API ...» at 1440)', rule);
  }
  // the verifier's list for picks 3–6 (#2): «Release…» beside a RULE's reference opens THAT rule's Grant access — the account's does not
  // hold the rule's row. refTarget is the grain each reference's door opens; pressed, the rule's door READS the rule (a rule the
  // account no longer lists is said by the dialog's own words — the account's Grant access never says them)
  {
    const RT = CAD && typeof CAD.refTarget === 'function' ? CAD.refTarget : null;
    const acct = { id: 'mail-1', label: 'Mail' };
    const who = { kind: 'agent', id: 'c1', name: 'alpha' };
    const rRule = { kind: 'access', key: 'pat-1', scope: 'pattern', title: 'title has deploy', principal: who }, rAcct = { kind: 'access', key: 'mail-1', scope: 'account', principal: who }, rConv = { kind: 'access', key: 'k9', convId: 'c9', title: 'Ops', scope: 'conversation', principal: who };
    const tg = RT ? [RT(acct, rRule), RT(acct, rAcct), RT(acct, rConv)] : [];
    let pressed = null;
    if (RT && typeof CAD.showRemoveRefusedDialog === 'function') {
      const seen = [], before = new Set(DOC.body.children);
      FETCH = async (url, o) => { if (!/^\/api\/channels\/adapters\//.test(String(url))) return stray('channels-accounts-4 (verifier #2)')(url, o); seen.push(String(url)); return { ok: true, status: 200, json: async () => ({ adapter: { id: 'mail-1', label: 'Mail', patterns: [] } }) }; };
      CAD.showRemoveRefusedDialog({}, acct, [rRule]);
      const line = DOC.body.querySelectorAll('[data-ref-kind="access"]')[0] || null;
      const door = line ? line.querySelector('button') : null;
      if (door) door.click();
      for (let i = 0; i < 20 && !DOC.body.querySelectorAll('.global-toast-body').some((x) => /That rule no longer exists/.test(x.textContent)); i++) await tick(10);
      pressed = { door: door ? door.textContent : null, fetched: seen, said: DOC.body.querySelectorAll('.global-toast-body').map((x) => x.textContent) };
      for (const n of DOC.body.children.filter((c) => !before.has(c))) Nd.prototype.remove.call(n);   // the refusal dialog, the toast
      FETCH = noFetch;
    }
    ok(tg.length === 3 && tg[0].kind === 'pattern' && tg[0].id === 'pat-1' && tg[0].adapter === acct && tg[1].kind === 'account' && tg[2].kind === 'conversation' && tg[2].conv.id === 'c9'
      && !!pressed && pressed.door === 'Release…' && pressed.fetched.join() === '/api/channels/adapters/mail-1/view' && pressed.said.some((x) => /That rule no longer exists/.test(x))
      && /const target = refTarget\(a, ref\);[\s\S]{0,200}showGrantAccessDialog\(app, target\)/.test(fs.readFileSync(path.join(REPO, 'src/lib/channel-account-dialogs.js'), 'utf8')),
      'channels-accounts-4 (verifier #2, picks 3–6): «Release…» beside a RULE\'s reference opens that RULE\'s Grant access (showGrantAccessDialog {kind: pattern, id}) — pressed, it reads the rule; an account-scope reference opens the account\'s, a conversation\'s its own', { targets: tg.map((x) => x && { kind: x.kind, id: x.id || (x.conv && x.conv.id) || null }), pressed });
  }
  // the verifier's list for picks 3–6 (#6): a door that could not do its act SAYS why on its own line — «Add an SSH machine…» whose
  // answer is an error (fetchJson: null = unreachable, {error}) puts the words on the no-machine line, never a silent press
  {
    const say = typeof NL.sayOnLine === 'function' ? NL.sayOnLine : null;
    const line = NL.needLine({ words: 'A line with a door.', doors: [{ label: 'x', run: () => {} }] });
    const kids = (n) => n.children.filter((c) => c.classList.contains('need-said'));
    const a1 = say ? say(line, 'Could not open it: Could not reach the server') : null, n1 = kids(line).length;
    const a2 = say ? say(line, 'Could not open it: forbidden') : null, n2 = kids(line).length;
    if (say) say(line, '');
    const n3 = kids(line).length;
    const MA = fs.readFileSync(path.join(REPO, 'src/lib/manage-agents.js'), 'utf8');
    ok(!!a1 && a1 === a2 && n1 === 1 && n2 === 1 && n3 === 0 && a2.textContent === 'Could not open it: forbidden' && a2.getAttribute('role') === 'alert' && a2.parentNode === null
      && /label: t\('Add a machine over SSH…'\), action: async \(\) => \{ const hd = await fetchJson\('\/api\/hosts'\)\.catch\(\(\) => null\); if \(!hd \|\| !hd\.key\) \{ showToast\(t\('Could not open it: \{why\}', \{ why: hd && hd\.error \? String\(hd\.error\) : t\('Could not reach the server'\) \}\), \{ type: 'error' \}\); return; \}/.test(MA)
      && /if \(hostsHeld\) stand\(needLine\(/.test(MA),   // the B-f276 remainder's meeting: a list that is HELD says why none are listed (no door)
      'agents-accounts-6 (verifier #6, picks 3–6): «Add a machine over SSH…» that cannot open the form SAYS why — the hub\'s error, or «Could not reach the server» — never a silent press; and a line whose door failed says it on itself (sayOnLine: one .need-said, role=alert, replaced, taken away)', { n1, n2, n3, said: a2 && a2.textContent });
  }
  // THE CENSUS of this section's stand-ins (A LEG LEAVES NOTHING IN FLIGHT): no call landed outside its own leg's addresses.
  // ITS CONTROL first, the hosted run's shape made: a panel like machines-1 (verifier #2)'s fires ONE broadcast and is torn down at
  // once, its tab left set — its coalesced redraw comes ~250 ms later under ANOTHER leg's stand-in, and the census names it there
  {
    const before = STRAYS.length;
    class SbC {}
    SM.installSidebarMounts(SbC);
    const sc = new SbC();
    let onG = null;
    sc.app = { ws: { onGlobal: (f) => { onG = f; } } };
    sc.listEl = DOC.createElement('div'); DOC.body.appendChild(sc.listEl);
    sc._activeTab = 'mounts';
    FETCH = async (url) => { const u = String(url); const body = u === '/api/mounts' ? { mounts: [], shares: [], rcloneAvailable: true } : u === '/api/hosts' ? { hosts: [], key: { exists: true } } : u === '/api/mount-tokens' ? { tokens: [] } : u === '/api/machine-mounts' ? { mounts: [] } : null; return body ? { ok: true, status: 200, json: async () => body } : stray('the census control (its panel)')(url); };
    await sc._renderMounts();
    if (onG) onG({ type: 'hosts-updated' });
    await tick(10);
    sc.listEl.remove();
    FETCH = async (url, o) => stray('the census control (the next leg)')(url, o);   // the next leg's stand-in: none of its addresses is the panel's
    for (let i = 0; i < 100 && STRAYS.length === before; i++) await tick(20);
    sc._activeTab = null;
    await tick(30);
    const planted = STRAYS.splice(before);
    FETCH = noFetch;
    ok(planted.length > 0 && planted.every((x) => x.startsWith('the census control (the next leg): GET /api/')), `CONTROL (the census): a panel torn down inside its broadcast's coalesce leaves a redraw in flight — it lands under the NEXT leg's stand-in and is named there (${planted.length}: ${planted.slice(0, 2).join(' · ')})`, planted);
  }
  // B-7aef (bl-phone-ui, 主开发 r2680 / r2686): THE TWO DOORS WHOSE HELPERS ANSWERED TEXT ONLY — each helper answers its door as DATA, the
  // caller draws it; each door PRESSED calls exactly its act; RED: the release's text-only helper (no door)
  {
    const answerOf = (answer) => ({ ok: !(answer && (answer.error || answer.ok === false)), status: answer && (answer.error || answer.ok === false) ? 409 : 200, json: async () => answer });
    const bundleOf = async (entry, swaps, tag) => {   // a module bundled alone, a source swapped in (a RED control's copy, built by anchored())
      const swap = { name: tag + '-src', setup(b) { for (const [re, src] of swaps) b.onLoad({ filter: re }, () => ({ contents: src, loader: 'js' })); } };
      const out = await esbuild.build({ stdin: { contents: entry, resolveDir: path.join(REPO, 'src/lib'), sourcefile: tag + '-entry.js', loader: 'js' }, bundle: true, format: 'esm', write: false, plugins: [stubBuildVersion, swap], logLevel: 'silent', loader: { '.css': 'empty' } });
      const f = path.join(TMP, tag + '.mjs'); fs.writeFileSync(f, out.outputFiles[0].text);
      return import(pathToFileURL(f).href);
    };
    const newToasts = (seen) => DOC.body.querySelectorAll('.global-toast-body').filter((x) => !seen.has(x));
    const dropToasts = (seen) => { for (const b of newToasts(seen)) if (b.parentNode) Nd.prototype.remove.call(b.parentNode); };
    // (1) A DISABLED CHANNEL ACCOUNT's refusal: «Enable this account» = the channels panel's own one-press enable
    const enable = async (cad, refusal, answer = { ok: true }) => {
      const calls = []; let after = 0;
      const before0 = FETCH;
      FETCH = async (url, o) => { if (!String(url).startsWith('/api/channels/adapters/')) return before0(url, o); calls.push([String(url), o && o.method, o && o.body ? JSON.parse(o.body) : null]); return answerOf(answer); };
      const seen = new Set(DOC.body.querySelectorAll('.global-toast-body'));
      const d = cad && typeof cad.accountEnableDoor === 'function' ? cad.accountEnableDoor(refusal, { after: () => { after++; } }) : null;
      if (d && typeof d.run === 'function') await d.run();
      await tick(10);
      const said = newToasts(seen).map((x) => x.textContent);
      dropToasts(seen);
      FETCH = noFetch;
      return { door: !!d, label: d ? d.label : null, calls, after, said };
    };
    const REFUSED = { error: 'Team chat is disabled', code: 'disabled', account: 'acct-7' };
    const E = await enable(CL && CL.CAD, REFUSED);
    ok(E.door && E.label === 'Enable this account' && E.calls.length === 1 && E.calls[0][0] === '/api/channels/adapters/acct-7' && E.calls[0][1] === 'PUT' && JSON.stringify(E.calls[0][2]) === '{"enabled":true}' && E.after === 1 && E.said.some((s) => s.includes('The account is enabled — try again')),
      'B-7aef: a disabled account\'s refusal carries «Enable this account» — PRESSED it calls exactly the panel\'s own enable (PUT /api/channels/adapters/<its id> {enabled: true}), says so, and the caller loads again', E);
    const NI = await enable(CL && CL.CAD, { error: 'x is disabled', code: 'disabled' }), OC = await enable(CL && CL.CAD, { error: 'slow down', code: 'rate-limited', account: 'acct-7' });
    ok(!NI.door && !NI.calls.length && !OC.door && !OC.calls.length, 'B-7aef: a refusal with no account id draws no door (nothing to aim at), another code draws none', { NI, OC });
    const RF = await enable(CL && CL.CAD, REFUSED, { error: 'gone', code: 'not-found' });
    ok(RF.calls.length === 1 && RF.after === 0 && RF.said.length > 0 && !RF.said.some((s) => s.includes('The account is enabled')), 'B-7aef: a refused enable says why in the page\'s words and loads nothing again', RF);
    const CWSRC = fs.readFileSync(path.join(REPO, 'src/lib/channel-words.js'), 'utf8');
    let textOnly = null;
    try { textOnly = (await bundleOf("export * as CAD from './channel-account-dialogs.js';", [[/channel-words\.js$/, anchored(CWSRC, "  if (!r || r.code !== 'disabled' || typeof r.account !== 'string' || !r.account) return null;\n", '  return null;\n', 'B-7aef: the channel words as released — text only')]], 'b7aef-cw')).CAD; } catch (e) { ok(false, 'RED control setup: the channel dialogs bundle alone', String(e && e.message).slice(0, 300)); }
    const RT = await enable(textOnly, REFUSED);
    ok(!RT.door && !RT.calls.length, 'RED control: the release\'s text-only words (no door as data) leave a disabled account\'s refusal with no press — the person sent to a menu', RT);
    // (2) THE PROXY's PASSWORD IN ITS ADDRESS — its legs run over the hub's own answers in scripts/test-needs-doors-proxy.mjs (主开发 r2927: their
    // own fast row; this census keeps its statement)
  }
  ok(STRAYS.length === 0, `A LEG LEAVES NOTHING IN FLIGHT: no stand-in of this section was asked an address that is not its leg's (a stray call is refused by name where it lands)${STRAYS.length ? ' — ' + STRAYS.slice(0, 8).join(' · ') : ''}`, STRAYS);
}
globalThis.fetch = realFetch;

console.log('⑥ THE NEED-WORD NET (reader #5: a sentence that says something failed / is needed / is off / is not set / is missing)');
{
  const UI = TABLES.find((x) => x.scope === 'ui').T;
  // THE FROZEN DEBT (scripts/fixtures/need-debt.json — out of src, where its sentences would read as surfaces to other censuses)
  const DEBT_FILE = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/need-debt.json'), 'utf8'));
  const DEBT = Array.isArray(DEBT_FILE.list) ? DEBT_FILE.list : [];
  const SHAPES = (DEBT_FILE.shapes || []).map((x) => new RegExp(x));
  const needDebtOf = (s) => { const p = String(s).slice(0, 64); return DEBT.includes(p) ? p : SHAPES.find((r) => r.test(String(s))) || null; };
  const claimedBy = (s) => TABLES.some(({ T }) => T.needOf(s) || T.notNeedOf(s) || (typeof T.owedOf === 'function' && T.owedOf(s)));
  const needNet = (ws) => {
    const out = { caught: 0, claimed: 0, debt: new Set(), fresh: [] };
    if (!UI.NET.need) return { ...out, fresh: [{ s: 'the ui table has no NEED net (NET.need)' }] };
    for (const [s, files] of ws) {
      if (!UI.NET.need.test(s)) continue;
      out.caught++;
      if (claimedBy(s)) { out.claimed++; continue; }
      const d = needDebtOf(s);
      if (d) { out.debt.add(String(d)); continue; }
      out.fresh.push({ s, files: [...files] });
    }
    return out;
  };
  const N = needNet(words);
  console.log(`  · the need net catches ${N.caught} sentence(s): ${N.claimed} claimed by a row / a non-need, ${N.debt.size} by the frozen debt (${DEBT.length} entries + ${SHAPES.length} shapes)`);
  ok(N.fresh.length === 0, `every sentence the need net catches is a row, a non-need with its reason, or an entry of the frozen NEED_DEBT — a NEW one is red by its words (${N.caught})`, N.fresh.slice(0, 12));
  const stale = DEBT.filter((p) => !N.debt.has(p)).concat(SHAPES.filter((r) => !N.debt.has(String(r))).map(String));
  ok(stale.length === 0, 'the NEED_DEBT is current — an entry whose sentence is gone or now claimed by a row is taken out (the list only shrinks)', stale.slice(0, 12));
  const NEED_DEBT_CEILING = 361;   // re-frozen at the move onto 2.369.405 (70efb5e10) — it may only go DOWN
  ok(DEBT.length > 0 && DEBT.length <= NEED_DEBT_CEILING, `the NEED_DEBT never grows (${DEBT.length} ≤ ${NEED_DEBT_CEILING})`);
  // CONTROL: the reader's planted sentences (logs-reader/planted.log) — three need sentences the r.399 nets let through, and a direction
  const PLANTED = ['Sign-in failed — the token has expired.', 'This machine needs a key before it can connect.', 'Turn it on in the Advanced section of the settings window.', 'Enable it with the switch below.'];
  const pw = new Map(words); for (const s of PLANTED) pw.set(s, new Set(['src/lib/planted-needs.js']));
  const PN = needNet(pw), PC = census(pw).find((c) => c.scope === 'ui');
  const redNeed = PN.fresh.map((x) => x.s), redNet = PC ? PC.unclaimed.map((x) => x.s) : [];
  ok(PLANTED.slice(0, 3).every((s) => redNeed.includes(s)) && redNet.includes(PLANTED[3]) && PN.fresh.every((x) => PLANTED.includes(x.s)),
    'CONTROL: the reader\'s planted sentences go RED by name — «Sign-in failed…», «This machine needs a key…», «Turn it on in the Advanced section…» (the need net), «Enable it with the switch below.» (the direction net)', { redNeed, redNet: redNet.filter((s) => PLANTED.includes(s)) });
}

console.log('⑦ THE RELEASE FACTS (verifier #4 / #5)');
{
  // verifier #4: the ci.mjs row states this suite's cost truly — never less than what the suite WAITS on purpose (the FIFO read's bound)
  const CI = fs.readFileSync(path.join(REPO, 'scripts/ci.mjs'), 'utf8');
  // the time fastRuleFindings reads: the FIRST «· n ms|s» of the row's why (a restated row carries its runs and readings after it)
  const rowOf = (text) => text.split('\n').find((l) => l.includes("{ name: 'test-needs-doors', tier: 'fast',"));
  const timeOf = (line) => { const w = line && /why: '((?:[^'\\]|\\.)*)'/.exec(line); return w && /·\s*(\d+(?:\.\d+)?)\s*(ms|s)\b/.exec(w[1]); };
  const msOf = (m) => (m ? Number(m[1]) * (m[2] === 's' ? 1000 : 1) : null);
  const rowLine = rowOf(CI);
  const rowM = timeOf(rowLine);
  const statedMs = msOf(rowM);
  // PLANTED (主开发 r2048): the parse is pinned on both forms a row takes — the bare one and a restated one whose why carries its runs
  // and readings (a second «· n s» and an escaped quote after the first) — and a why with no time reads none
  ok(msOf(timeOf("  { name: 'test-needs-doors', tier: 'fast', why: 'in-process · 6.2 s' },")) === 6200
    && msOf(timeOf("  { name: 'test-needs-doors', tier: 'fast', why: 'in-process · 17.1 s (restated 2026-11-22, lane bl-release — stated 6.2 s, read 14.1 s: ALONE, 12710 / 17055 ms; the suite\\'s own · 400 ms bound)' },")) === 17100
    && msOf(timeOf("  { name: 'test-needs-doors', tier: 'fast', why: 'in-process, no time stated' },")) === null,
    'verifier #4 CONTROLS: its parse reads the FIRST time of a bare row (6.2 s) and of a restated row (17.1 s, never a later «· n» or one past an escaped quote), and none where none is stated');
  ok(statedMs !== null && statedMs > FIFO_BOUND_MS, `verifier #4: scripts/ci.mjs's test-needs-doors row states a cost above the ${FIFO_BOUND_MS} ms this suite waits on purpose (the FIFO read's bound) — it states ${rowM ? rowM[1] + ' ' + rowM[2] : 'no time'}`, rowLine && rowLine.slice(0, 200));
  // verifier #5: the user CHANGELOG's newest «Fixed» is what a user of the RELEASE notices — none of its bullets names a door the same
  // version ADDS (a defect of a door the release never had is the engineering log's); the three languages keep one bullet count.
  // A head may hold no «Fixed» at all (a version of changes only, as a lane's tip on a release is before its block gathers): then
  // the three languages agree it has none. The head must still hold a section, so a parse that finds nothing is red, never a pass.
  // Its section titles are a CLOSED set a language (src/changelog-style.js SECTIONS, the titles the style allows): a misspelled or
  // new title is red by name, never read as «no Fixed» with its bullets unjudged (主开发 r1267).
  const { SECTIONS, numberOf } = require('../src/changelog-style.js');
  const FIXED_AT = SECTIONS.en.indexOf('Fixed');
  const sectionOf = (t, lang) => {
    const top = t.split(/\n## /)[1] || '';
    const parts = top.split(/\n### /).slice(1);
    const titleOf = (x) => x.split('\n')[0].trim();
    const fixed = parts.find((x) => titleOf(x) === SECTIONS[lang][FIXED_AT]);
    return { lang, head: top.split('\n')[0], sections: parts.length, unknown: parts.map(titleOf).filter((x) => !SECTIONS[lang].includes(x)), hasFixed: fixed !== undefined, fixed: (fixed || '').split('\n').filter((l) => l.startsWith('- ')) };
  };
  const ADDED_DOORS = ['Copy the public key to add', 'Stop loading', 'Close this tab', 'Reload now', 'Add the API key'];   // the doors picks 1–2 ADD (CHANGELOG «Added»)
  const verdict5 = (en, zh, ja) => {
    const named = en.fixed.filter((b) => ADDED_DOORS.some((d) => b.includes(d)));
    const unknown = [en, zh, ja].flatMap((x) => x.unknown.map((u) => `${x.lang} «${u}»`));
    const agree = [zh, ja].every((x) => x.hasFixed === en.hasFixed && x.fixed.length === en.fixed.length);
    const held = [en, zh, ja].every((x) => x.sections > 0) && (!en.hasFixed || en.fixed.length > 0);
    return { ok: !!numberOf(en.head.split(' — ')[0]) && / — /.test(en.head) && held && unknown.length === 0 && agree && named.length === 0, named, unknown };
  };
  const read = (file, lang) => sectionOf(fs.readFileSync(path.join(REPO, file), 'utf8'), lang);
  const en = read('CHANGELOG.md', 'en'), zh = read('CHANGELOG.zh.md', 'zh'), ja = read('CHANGELOG.ja.md', 'ja');
  const v5 = verdict5(en, zh, ja);
  const saw = { head: en.head, sections: [en.sections, zh.sections, ja.sections], unknown: v5.unknown, fixed: [en, zh, ja].map((x) => (x.hasFixed ? x.fixed.length : 'none')) };
  console.log(`  · verifier #5 judged: ${JSON.stringify(saw)}`);
  ok(v5.ok, `verifier #5: CHANGELOG ${en.head} «Fixed» says what a user of the release notices — no bullet names a door this version adds (${en.hasFixed ? en.fixed.length + ' bullets' : 'no «Fixed» under this head'}, the same in zh / ja; every section title one the style allows)`, { named: v5.named, ...saw });
  // CONTROLS: five planted heads, each red by name (pure inputs to the same verdict; nothing is written)
  const H = '# Changelog\n\n## 2027.1.1 — 2027-01-01\n\n';
  const sec = (lang, title, n) => `### ${title || SECTIONS[lang][FIXED_AT]}\n` + Array.from({ length: n }, (_, i) => `- fix ${i}`).join('\n') + '\n';
  const fx = (n) => [sec('en', null, n), sec('zh', null, n), sec('ja', null, n)];
  const changed = ['en', 'zh', 'ja'].map((l) => sec(l, SECTIONS[l][1], 1));
  const heads = (texts) => verdict5(...texts.map((x, i) => sectionOf(H + x, ['en', 'zh', 'ja'][i])));
  const CTRL = [
    ['a Fixed bullet names a door the version adds', ['### Fixed\n- Stop loading now answers.\n', fx(1)[1], fx(1)[2]]],
    ['zh keeps one bullet fewer', [fx(2)[0], fx(1)[1], fx(2)[2]]],
    ['en has a Fixed, zh and ja none', [fx(1)[0], changed[1], changed[2]]],
    ['the head holds no section (a parse that finds nothing)', ['no sections\n', 'no sections\n', 'no sections\n']],
    ['a misspelled title («### Fxed») beside zh / ja Fixed', [sec('en', 'Fxed', 1), fx(1)[1], fx(1)[2]]],
  ].map(([name, texts]) => { const v = heads(texts); return { name, red: !v.ok, unknown: v.unknown }; });
  const calm = heads(changed).ok && heads(fx(1)).ok;
  console.log(`  · verifier #5 controls: ${CTRL.map((c) => `${c.name} ${c.red ? 'RED' : 'green'}${c.unknown.length ? ' ' + c.unknown.join(' ') : ''}`).join(' · ')} · a head of changes only, and one Fixed bullet, in all three ${calm ? 'green' : 'RED'}`);
  ok(CTRL.every((c) => c.red) && CTRL[4].unknown.join() === 'en «Fxed»' && calm, 'CONTROL: verifier #5 goes RED by name for each planted head (an added door named, a bullet count apart, a Fixed in one language only, a head with no section, a misspelled title named «Fxed») and holds a head of changes only and a head of one Fixed bullet in all three languages', CTRL);
}

console.log('⑥ WINDOWS, DIALOGS AND MACHINE ROWS (lane ui-needs-a-button pick 3)');
{
  const { pathToFileURL } = await import('node:url');
  const src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const imp = (f) => import(pathToFileURL(path.join(REPO, f)).href);
  // machines-6: an offline device's state SHORT (the row draws the pairing sheet's door beside it; the whole sentence folded)
  const DA = await imp('src/lib/dial-address-picker.js');
  const short = typeof DA.dialStateShort === 'function' ? [DA.dialStateShort({ state: 'silent', at: Date.now(), host: 'h' }), DA.dialStateShort({ state: 'never', at: Date.now() }), DA.dialStateShort({ state: 'connected', at: Date.now() })] : [];
  const SM = src('src/lib/sidebar-mounts.js');
  ok(/^Offline since \S/.test(short[0] || '') && short[1] === 'Never connected' && short[2] === '' && /const shortOff = dialStateShort\(rs\);[\s\S]{0,300}doors: \[pairDoor\(this\.app, h, \{ kind: 'secondary' \}\)\][\s\S]{0,300}tx\.textContent = dialWords/.test(SM),
    'machines-6: an offline device says «Offline since …» / «Never connected» with «Show the pairing command…» on the row; what to check is folded under it', short);
  const NL = src('src/lib/need-line.js');
  ok(/export function pairDoor\(app, host = null/.test(NL) && /run: \(\) => sb\._showDevicePairDialog\(host \|\| null\)/.test(NL),
    'need-line: pairDoor opens THE pairing sheet (pair-dialog-polish\'s dialog, never changed) — that machine\'s, or a new pairing');
  ok(/doors: \[pairDoor\(this\.app, h, \{ kind: 'primary' \}\)/.test(SM) && /copy\.className = 'btn-cancel'; copy\.textContent = tr\('Copy'\)/.test(SM),
    'machines-29: «Show the pairing command…» is the primary of the elevate dialog; the PowerShell recipe\'s Copy the second way');
  ok(/if \(!h\.dialLive\) \{[\s\S]{0,200}dataset\.door = 'dial-reinstall'[\s\S]{0,200}this\._showGraduateDialog\(\{ \.\.\.h, graduated: false \}\)/.test(SM) && /rm\.className = h\.dialLive \? 'btn-create danger' : 'btn-cancel danger'/.test(SM),
    'machines-27: installed but not dialed in ⇒ «Reinstall…» (the install form again) is the primary, «Remove dial-out» a secondary danger');
  ok(/_offlineMountNeed\(h\) \{[\s\S]{0,400}rs\.state === 'connected'\) return;[\s\S]{0,200}ctx\.body\.prepend\(needLine/.test(SM) && /this\._offlineMountNeed\(h\); \/\/ lane ui-needs-a-button \(storage-5\)/.test(SM),
    'storage-5: a mount onto a dial machine that is not connected says so first, with its pairing sheet on the line (Mount stays live)');
  ok(/if \(e && e\.code === 'host-name-taken'\) e\.door = this\._hostRowDoor\(v\.name, close\)/.test(SM) && /const door = e && e\.door && typeof e\.door\.run === 'function' \? e\.door : null; err\.replaceChildren\(e\.message \|\| tr\('Failed'\), \.\.\.\(door \? \[' ', needDoorButton\(door\)\] : \[\]\)\)/.test(src('src/lib/mounts-dialog.js')),
    'machines-12: a name already taken (ui-language\'s code host-name-taken) carries «Open that machine» on the error line');
  // agents-accounts-6 / -8
  const MA = src('src/lib/manage-agents.js');
  ok(/add: \(btn\) => pageMenu\(btn\.getBoundingClientRect\(\), \[\{ label: t\('Add a machine over SSH…'\)[^\n]*\{ label: t\('Pair a device…'\), action: \(\) => \{ done\(\); pairDoor\(this\)\?\.run\(\); \} \}\]\)/.test(MA) && /\{ label: t\('Machines, in Remote…'\), [^\n]*action: remote \}/.test(MA) && !/t\('No machines yet — add an SSH host or pair a device in the Remote tab\.'\)/.test(MA),   // stale-pins: kept — a «gone» check: the old words must stay out
    'agents-accounts-6: both ways to add a machine behind the plus of the machines\' line, and Remote, where they are added, one press from the page\'s menu; never a sentence that sends a person «in the Remote tab»');
  ok(/if \(mine && !mine\.in && !mine\.unseen\) out\.signIn = \{/.test(MA) && /if \(x\.signIn && works\(b, x\.m\)\) x\.signIn = null;/.test(MA) && /const items = o\.left \? \[\] : \[\{ label: o\.in \? t\('Log in again on \{host\}…', \{ host: m\.name \}\) : t\('Log in on \{host\}…', \{ host: m\.name \}\)/.test(MA) && !/claude \/login\)…'\)/.test(MA),   // stale-pins: kept — a «gone» check: the old words must stay out
    'agents-accounts-8: the machine login is a door of its own where nobody can start there, and a line of the «…» beside the named accounts; it names no command');
  // gear-and-system-12
  const AP = src('src/lib/app.js');
  ok(/\]\.filter\(Boolean\);\n\s*if \(sensRows\.length\) sensWrap\.append\(\.\.\.sensRows\);/.test(AP) && /door: 'set-password', run: \(\) => this\._showPasswordDialog\(\)/.test(AP) && !/disabled: !info\.sensitive\./.test(AP),   // stale-pins: kept — a «gone» check: the old words must stay out
    'gear-and-system-12: only the sensitive data that exists is a row (no greyed rows); none ⇒ one line; no password ⇒ «Set a password…»');
  // channels-accounts-4 / outbox-2 / policy-7 / policy-1
  const CA = src('src/lib/channel-account-dialogs.js');
  ok(/function refDoor\(app, a, ref, close\)/.test(CA) && /showGrantAccessDialog\(app, target\)/.test(CA) && /showAccountReachDialog\(app, a\)/.test(CA) && /disc\.dataset\.door = 'disconnect'/.test(CA) && !/same rule as a credential with submounts/.test(CA),   // stale-pins: kept — a «gone» check: the old words must stay out
    'channels-accounts-4: each reference carries «Release…» (its Grant access / Reach & policy), «Disconnect» sits beside them; the rule\'s echo is gone');
  const WV = await imp('src/lib/webhook-view.js');
  const pk = typeof WV.pickerRows === 'function' ? WV.pickerRows([{ id: 'c1', name: 'Billing', delivery: { mode: 'none' } }, { id: 'c2', name: 'Ops', delivery: { mode: 'reply-url' } }]) : [];
  ok(pk.length === 2 && pk[0].disabled && pk[0].why === 'takes no replies' && /if \(pk\.disabled\) \{ m\.body\.appendChild\(needLine\([\s\S]{0,200}door: 'callers', run: \(\) => \{ m\.close\(\); showCallersDialog\(app, slug/.test(src('src/lib/channel-webhook.js')),
    'channels-groups-outbox-2: a caller that takes no replies is its line with «Change delivery…» (Callers…), never a greyed box', pk);
  const CP = require(path.join(REPO, 'src/channel-policy.js'));
  const d1 = typeof CP.policyDoorOf === 'function' ? CP.policyDoorOf({ grain: 'conversation', source: 'conversation' }) : null, d2 = d1 ? CP.policyDoorOf({ grain: 'conversation', source: 'account' }) : null;
  const FE = src('src/lib/channel-filter-editor.js');
  ok(d1 && d1.grain === 'conversation' && d2.grain === 'account' && d1.label === 'Change the sending policy…' && /cap\.code === 'policy-review' && policyAbove\) capNote\.textContent/.test(FE) && /door: 'policy', run \}/.test(FE)
    && /policyAbove: true, over \}\);/.test(src('src/lib/channel-reach-editor.js')) && /if \(opts\.length === 1\) auth\.appendChild\(el\('span', 'chan-radio-words chan-auth-only', t\('Can only draft \(you approve\)'\)\)\)/.test(FE),
    'channels-policy-7 / -1: a review policy\'s refusal opens WHERE it is set (the conversation\'s or the account\'s Reach & policy); inside Reach & policy it names the row above; one possible answer is said, not a lone radio');
  // browser-profiles-19 / browser-live-13
  const SWm = require(path.join(REPO, 'src/browser-switch.js'));
  const L = SWm.proposalLines({ why: 'sign-in-refused', host: 'shop.example', plan: { kind: 'none' } });
  ok(L && L.none && Array.isArray(L.none.doors) && L.none.doors.join() === 'browser-plugin,agent-browser' && !/⚙|→/.test(L.none.key) && /'browser-plugin': app && typeof app\._pluginInstallDialog === 'function'/.test(src('src/lib/browser-proposal-card.js')),
    'browser-profiles-19: why no switch is offered names its two ways as doors on the card («Install a browser plugin…», «Agent browser…»), no menu path', L && L.none);
  const BP = require(path.join(REPO, 'src/browser-passkey.js'));
  const pw = BP.passkeyWords({ state: BP.PASSKEY_OPEN_CODE, rpId: 'shop.example', id: 'p1' }, null, {});
  ok(pw && pw.settings === 'Passkey settings…' && !/Agent browser panel/.test(pw.line) && /open: 'passkeys'/.test(src('src/lib/browser-live-window.js')) && /if \(r && !pkOpen\.has\(r\.id\)\) pkToggle\(r\);/.test(src('src/lib/browser-trace-view.js')),
    'browser-live-13: a page waiting for a passkey has «Passkey settings…» beside Cancel — the Agent browser panel at that profile, its Passkeys open', pw);
  // closure 3 (item 7): the door is drawn only with a SAVED profile — a conversation's temporary browser has none, so its line names no
  // profile and promises no door: its passkeys are kept with the conversation and removed with it (browser-keeper removeProfile drops
  // a record's passkeys; a temporary browser's record goes with its conversation). The view says the line its door matches
  const pwT = BP.passkeyWords({ state: BP.PASSKEY_OPEN_CODE, rpId: 'shop.example', id: 'p1' }, null, { temporary: true });
  const LW = src('src/lib/browser-live-window.js');
  ok(pwT && pwT.settings === '' && !/profile/i.test(pwT.line) && /^This temporary browser keeps its passkeys with this conversation; they are removed with it\./.test(pwT.line) && /profile’s passkey settings/.test(pw.line)
    && /temporary: !pkPid, deskDoor: door(?: \}|, where: )/.test(LW) && /if \(pkw\.settings && pkPid && typeof app\.openBrowserProfiles === 'function'\)/.test(LW),
    'browser-live-13 (closure 3): a temporary browser\'s passkey line names no profile and promises no door — its passkeys live with the conversation and go with it; the view passes `temporary` exactly when it draws no «Passkey settings…»', { line: pwT && pwT.line, settings: pwT && pwT.settings });
}

console.log('⑦ ACTS, DEAD ENDS AND COMPANY WORDS (lane ui-needs-a-button pick 4)');
{
  const src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const LA = src('src/lib/desktop-app-launcher.js');
  ok(/door: 'install-recheck'/.test(LA) && /sayDeadEnd\('no_sudo'/.test(LA) && /sayDeadEnd\('no_apt'/.test(LA) && /door: 'install-terminal'/.test(LA) && /door: 'install-xpra-page'/.test(LA) && !/in a terminal there, then check again/.test(LA),   // stale-pins: kept — a «gone» check: the old words must stay out
    'desktop-apps-20 / -21 (M5): no passwordless sudo ⇒ «Open a terminal» + «Check again»; no apt-get ⇒ «Open the xpra download page» + «Check again» + «Close» — on the refusal\'s line; «there» never said of this machine (the machine table\'s marker: door: \'install-recheck\')');
  ok(/dataset\.door = 'registry-install'/.test(LA) && /openAppSearch\(app, machineOf\(host\), \{ query,/.test(LA) && /\{ onDone = null, query = '' \}/.test(src('src/lib/app-install-dialog.js')),
    'desktop-apps-3: a built-in app that is not installed carries «Install…» — the package search with its program\'s name filled in');
  ok(/door: 'remove-forget'/.test(LA) && /door: 'remove-copy'/.test(LA) && /desktop-remove-details/.test(LA) && !/p\.textContent = \[said, r && r\.error\]/.test(LA),   // stale-pins: kept — a «gone» check: the old words must stay out
    'desktop-apps-18: a failed removal says it ONCE with «Forget it» / «Copy the command» / «Close»; the error and output once, under «Details»');
  const CE = src('src/lib/code-editor.js');
  ok(/'● ' \+ t\('Unsaved'\)/.test(CE) && /'✓ ' \+ t\('Saved'\)/.test(CE) && /door: 'disk-keep'/.test(CE) && /m <= \(this\._diskKept \|\| 0\)/.test(CE),
    'desktop-apps-30: the editor\'s marks are words of the page\'s language; a file changed on disk says so with «Reload from disk» / «Keep my changes» (kept = quiet until it changes again)');
  const OS = require(path.join(REPO, 'src/oauth-setup.js'));
  const kOwn = typeof OS.refusalKeys === 'function' ? OS.refusalKeys({ preset: false }) : [], kPre = typeof OS.refusalKeys === 'function' ? OS.refusalKeys({ preset: true }) : [];
  ok(!kOwn.includes('refusal.admin') && kPre.includes('refusal.admin') && !/admin/.test(OS.WORDS.refusal) && /company app/.test(OS.WORDS['refusal.admin'] || ''),
    'M3 (plugins-integrations-20): a company app\'s admin is named only beside a company preset — the refusal line itself assumes none', { kOwn, kPre });
  const SC = src('src/lib/signin-card.js');
  ok(!/Ask your administrator|Your company uses/.test(SC) && /data-door="claude-signup" href="https:\/\/claude\.ai\/"/.test(SC) && !/your company uses/i.test(src('src/lib/setup-flows.js')),   // stale-pins: kept — a «gone» check: the old words must stay out
    'agents-accounts-15 / first-run-6 (M3): no Claude preset kind exists ⇒ the sign-in words are personal; «No Claude account yet?» carries «Sign up at claude.ai»');
  const MP = ['cloud', 'drive', 'gmail', 'onedrive'].map((n) => src(`src/mount-providers/${n}.js`)).join('\n');
  ok(!/below — no terminal needed/.test(MP) && (MP.match(/— no terminal needed/g) || []).length >= 4,   // stale-pins: kept — a «gone» check: the old words must stay out
    'storage-1: no access box points BELOW at its Connect button (drawn above it) — the button is named, no direction');
  const UI = TABLES.find((x) => x.scope === 'ui').T;
  const deferredRows = UI.NEEDS.filter((r) => r.door.deferred).map((r) => r.id);
  const remainder = [...words.keys()].filter((w) => UI.inNet(w) && (UI.needOf(w) || {}).id === 'settings-paths').length;
  ok(deferredRows.length <= 1 && deferredRows.every((id) => id === 'settings-paths') && remainder <= 49,
    `the ui table's deferred remainder is at most ONE row, shrink-only (${remainder} ≤ 49 path sentences, each named in pick 4's report; pick 5 takes it to none)`, { deferredRows, remainder });
}

console.log('⑧ THE LAST SETTINGS PATHS, THE OUTBOX DRAFTER, THE PULL DIALOG (lane ui-needs-a-button pick 5)');
{
  const { pathToFileURL } = await import('node:url');
  const src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const NL = src('src/lib/need-line.js');
  ok(/export function pluginDoor\(app, id/.test(NL) && /app\.openPluginDoor\(\{ plugin: String\(id\) \}\)/.test(NL) && /export function pluginsDoor\(app/.test(NL) && /app\.openPluginsDialog\(\)/.test(NL),
    'need-line: pluginDoor (a plugin\'s own settings — its sheet / rows / the list) and pluginsDoor (the Plugins list) over the openers the app has');
  // the engine fact line: what it says is missing, as a door's target (PURE)
  const BB = await import(pathToFileURL(path.join(REPO, 'src/lib/browser-build-model.js')).href);
  const fd = typeof BB.engineFactDoor === 'function' ? BB.engineFactDoor : () => 'none';
  const gone = fd({ defaultEngine: { value: 'plugin:ghost', source: 'user' }, engines: [] });
  const bare = fd({ defaultEngine: { value: 'default' }, engines: [{ id: 'kern', source: 'user', binary: { code: 'browser_engine_kernel_missing' } }] });
  const fine = fd({ defaultEngine: { value: 'default' }, engines: [{ id: 'kern', source: 'user', measuredVersion: '1' }] });
  ok(gone && gone.plugins === true && bare && bare.plugin === 'kern' && fine === null && /engineFactDoor\(r\)[\s\S]{0,200}pluginDoor\(this\.app, fd\.plugin/.test(src('src/lib/settings-ui.js')),
    'engine fact: the named engine not running ⇒ the Plugins list; an owner\'s engine with no program ⇒ that plugin\'s settings; nothing missing ⇒ no door', { gone, bare, fine });
  // For you: the lapsed-subscription notice lands where it is answered (the «accounts» bucket's door = Manage Agents)
  ok(/todos\.add\('accounts', mode === 'off' \?/.test(src('src/server/usage-pool-engine.js')) && /if \(key === 'accounts'\) \{ close\(\); app\._showAgentsDialog/.test(src('src/lib/user-todos-actions.js')),
    'pool-serve: the lapsed notice is filed under For you\'s «accounts» bucket — its door opens Manage Agents (never «Session not found»)');
  const FA = require(path.join(REPO, 'src/foryou-actions.js'));
  const cc = (FA.ROWS || []).find((r) => r.type === 'cli-check-again') || {};
  ok(cc.checkOffSetting === 'accounts.cliSelfMeasure' && !/in Settings/.test(String((cc.checkSaid || {}).off || '')) && /r\.state === 'off' && checkRow\.checkOffSetting \? \{ action: settingsDoor\(app, checkRow\.checkOffSetting/.test(src('src/lib/user-todos-actions.js')),
    'cli-check-again: a check that is turned off says so and its toast opens the switch the row declares (checkOffSetting)', cc.checkOffSetting);
  // the billing menu: a greyed row named the setting — now the menu's last row opens it
  ok(/shipBlocked = true;/.test(src('src/lib/session-lifecycle.js')) && /if \(shipBlocked\) \{ const d = settingsDoor\(this, 'accounts\.shipSubscriptionToRemote'/.test(src('src/lib/session-lifecycle.js')),
    'billing menu: a login that cannot ship adds ONE row that opens «Ship subscription logins to remote hosts»');
  // channels-groups-outbox-4: the drafter on EVERY Outbox row; an agent's name filters the list
  const OB = src('src/lib/channel-outbox.js');
  const rowFn = OB.slice(OB.indexOf('export function renderProposalRow('), OB.indexOf('export function renderProposalRow(') + 4000);
  ok(/drafterFilterOf\(app, p\)[\s\S]{0,200}'chan-orow-drafter', drafterLabel\(p\)/.test(rowFn) && /app\.openChannelOutbox\(\{ filter: f \}\)/.test(rowFn),
    'channels-groups-outbox-4: every Outbox row says who drafted it; an agent\'s name filters the list to its drafts (no longer only in the right-click menu)');
  // storage-5, the PULL direction: the same offline line + pairing door as the push dialog
  const SM = src('src/lib/sidebar-mounts.js');
  const pull = SM.slice(SM.indexOf('    _showMachinePullDialog(h) {'), SM.indexOf('    _showMachinePullDialog(h) {') + 3000);
  ok(/this\._offlineMountNeed\(h\); \/\/ lane ui-needs-a-button pick 5 \(storage-5, the PULL direction\)/.test(pull),
    'storage-5 (pull): «Mount a folder from …» on an offline machine says so first, with its pairing door (as the push dialog)');
}

console.log('⑨ THE OUTBOX POINTER\'S DOOR (lane ui-needs-a-button pick 6 — 主开发\'s ruling on pick 5\'s report: a new For-you action type)');
{
  const os = await import('node:os');
  const { pathToFileURL } = await import('node:url');
  const src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const FA = require(path.join(REPO, 'src/foryou-actions.js'));
  const doorOf = typeof FA.doorOf === 'function' ? FA.doorOf : () => null;   // (the release has none: its legs red by name, never a crash)
  const row = (FA.ROW_OF || {})['open-outbox'] || null;
  const item = (o = {}) => ({ id: 'ut-ob00000001', status: 'open', kind: 'action', origin: 'channels', by: 'agent', sessionKey: 'channels', createdAt: 1, text: 'New messages awaiting approval on R4 mail', action: { type: 'open-outbox', adapterId: 'mail-1' }, ...o });
  const d = doorOf(item());
  ok(!!row && row.handled === true && row.card === 'none' && row.identity === 'adapterId' && row.producer === 'src/server/channels-outbound.js' && !row.closer && !row.decide && !!d && d.opens === 'outbox' && d.verb === 'Open the Outbox' && doorOf('open-outbox') === d,
    'the registry: open-outbox is a row — one pointer per ACCOUNT (identity adapterId), filed by the channels engine — that DECLARES its door: «Open the Outbox», which opens the Outbox', row);
  ok(doorOf(item({ action: undefined })) === null && doorOf({ id: 'x', status: 'open', action: { type: 'open-channel', adapterId: 'a', convId: 'c', key: 'k' } }) === null && JSON.stringify(FA.closersOf(item())) === '["done","dismiss"]',
    'a pointer filed before this change (no action) has no door — no button until it is filed again; a conversation\'s pointer keeps its own door; the item keeps its closers (✓ ✕)', FA.closersOf(item()));
  // THE WINDOW'S VIEW (PURE itemView — the caller hands it the registry's door, as it hands the closers): «Open the Outbox» FIRST
  const LAY = await import(pathToFileURL(path.join(REPO, 'src/lib/inbox-window-layout.js')).href);
  const view = (it) => LAY.itemView(it, { t: (k) => k, door: doorOf(it), closers: FA.closersOf(it) });
  const v = view(item()), vOld = view(item({ action: undefined })), vDone = view(item({ status: 'done', resolvedAt: 2 }));
  ok(v.actions[0] === 'door' && !!v.door && v.door.verb === 'Open the Outbox' && v.door.opens === 'outbox' && v.actions.includes('done') && v.actions.includes('dismiss') && !vOld.actions.includes('door') && !vDone.actions.includes('door'),
    'the For-you window\'s view: an open pointer draws «Open the Outbox» first, its ✓ ✕ beside it; one with no action draws none; a resolved one none', { open: v.actions, old: vOld.actions, done: vDone.actions });
  // THE STORE: one pointer per account — two accounts under the same label are two items; a re-file of one account is its item
  const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-needs-ob-'));
  let u = null;
  try {
    u = new UserTodoManager({ dataDir: dir, onChange: () => {}, expirySweepMs: 0 });
    const file = (adapterId) => u.add('channels', { origin: 'channels', urgency: 'normal', by: 'agent', sessionName: 'Channels', text: 'New messages awaiting approval on Mail', action: { type: 'open-outbox', adapterId } });
    const a = file('mail-1'), b = file('mail-2'), c = file('mail-1');
    ok(a.id !== b.id && c.id === a.id && u.get(b.id).action.adapterId === 'mail-2' && !!doorOf(u.get(a.id)), 'the store: two accounts under one label are TWO pointers, each with its door; a re-file of one account is its item', { a: a.id, b: b.id, c: c.id });
  } finally { try { if (u) u.stop(); } catch { } fs.rmSync(dir, { recursive: true, force: true }); }
  // THE ACT — source pins: src/lib/user-todos-actions.js imports need-line.js (unimportable unbuilt); the row renderer draws off doorOf
  const ACT = src('src/lib/user-todos-actions.js');
  ok(/const ROW_DOORS = \{ outbox: \(\) => app\.openChannelOutbox\?\.\(\)(?: \};|, )/.test(ACT) && /const rd = rowDoorOf\(item\);\s*\n\s*if \(rd\) \{ close\(\); ROW_DOORS\[rd\.opens\]\(item\); return; \}/.test(ACT) && /\|\| !!rowDoorOf\(item\)\n/.test(ACT),
    'the act: the jump opens THE Outbox (app.openChannelOutbox, no filter — its census opens on what waits) for an item whose row declares the door; isDoor says so (a tap on the row\'s body opens it too)');
  ok(/if \(e\.target\.closest\('\.ut-door'\)\) \{ const rec = byId\(id\); if \(rec\) jump\(rec\.sessionKey, rec\); return; \}/.test(src('src/lib/user-todos-panel.js')),
    'the tray: a press on «Open the Outbox» is THE door (model.jump) — the popup, the mini inbox, the phone sheet and the chat card share rowClick');
  const OB = src('src/server/channels-outbound.js'), at = OB.indexOf('async function composePointerSync(');
  ok(at > 0 && /userTodos\.add\(INBOX_KEY, \{\s*\n[^\n]*\n\s*action: \{ type: 'open-outbox', adapterId \},/.test(OB.slice(at, at + 2400)),
    'the producer: the account\'s pointer is filed with its action { type: \'open-outbox\', adapterId }');
  // CONTROL: the census over both surfaces (`via` names two) — the row's door taken out is RED by name
  const ob = ui && ui.rows.get('outbox-pointer');
  const noDoor = (f) => (f === 'src/lib/user-todos-row.js' ? (sources.get(f) || '').replace(' + doorHtml(i, t)', '') : sources.get(f) || '');
  ok(!!ob && !!ob.row.door.present && [...ob.files].sort().join() === 'src/lib/inbox-window.js,src/lib/user-todos-row.js' && JSON.stringify(doorless(ob, noDoor)) === JSON.stringify(['src/lib/user-todos-row.js']),
    'CONTROL: the pointer\'s sentence is stated by the tray row AND the For-you window (`via`); the row without its door is RED by name', ob && { files: [...ob.files], red: doorless(ob, noDoor) });
}
try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { /* a FIFO left by a hung read */ }
const skipped = SKIPS.length ? ` · ${SKIPS.length} skipped by name: ${SKIPS.join('; ')}` : '';
console.log(fail ? `\n${fail} FAILED (${pass} passed)${skipped}` : `\nALL PASS (${pass})${skipped}`);
process.exit(fail ? 1 : 0);
