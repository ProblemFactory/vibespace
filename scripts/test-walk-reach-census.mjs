#!/usr/bin/env node
// test-walk-reach-census — A SUITE THAT WALKS A DIRECTORY DECLARES IT (主开发 r14867 (2)(b), lane bl-ci, 2026-12-21).
// The gate's reader (scripts/ci.mjs suiteInputs / fileExpansion) sees a path only as a LITERAL: a suite that lists a top
// directory (scripts, src, docs, public, data/bin) — a directory listing on a path built from the bare directory's name, or
// git ls-files with that pathspec (trackedFiles(REPO, 'src') too), or the gate's own listSuiteFiles — reads every file in it, and is selected for a change
// there only when some chain of literals happens to reach that file (the four reds of the backtest, CLOSURE453: test-anchor-
// census's and test-agent-end-census's walks of scripts/ held only by such chains).
// THE LAW (主开发 r14874 (1)): every directory a suite's code walks is DECLARED in scripts/ci.mjs WALKS — one table beside the
// rows (no row line moves), suite name → its directories, sorted by name — which the gate's walk (suiteInputs) reads exactly as
// a row's reads. The table EQUALS the walks: a walk it does not hold is RED by the suite's name, the directory and where the
// walk stands; an entry whose suite walks no such directory is RED too.
// THE READER is the every-gate reader's grain (ci.mjs everyGateOf, 4908): the suite's own code (blankCode: comments, long
// strings, templates and regex bodies blanked, short plain literals kept — the directory names are), each binding it takes
// from a scripts/ helper module and USES — that binding's top-level declaration, and the helper's own top-level names that
// declaration uses, transitively — and a twin (an import of ./test-….mjs) read whole. scripts/ci.mjs is read for no walk (the
// gate's own code); a call of its listSuiteFiles is a walk of scripts/ wherever it stands.
// A directory held in a NAME is seen only when the call's own line sets it from a list (['scripts', 'scripts/lib'].flatMap((d)
// => …(d)…), test-agent-end-census's form).
// WHAT IT DOES NOT SEE, by name: a directory set in a name on another line or at run time (const D = 'src'; … readdirSync(D));
// a directory handed to a walker the suite or a helper declares, whose listing takes its parameter (walk('src') — a name set on
// another line, the same limit); a path built in a template (`${REPO}/src`); a listing through fs under another name
// (FS.readdirSync); a listing of the WHOLE tree with no pathspec (trackedFiles(repo) alone, git ls-files alone — the every-gate
// riders' class, ci.mjs 4723).
//   §1 THE CONTROLS (planted texts, the reader over them): a walker the table does not hold is red; held with its directory,
//      green; an entry whose suite walks nothing, or a directory it does not walk, is red; a walk in a comment is none; a helper
//      binding the suite calls carries the walk of the private function it calls, one it imports and never uses carries none; a
//      twin carries its walk; git ls-files with a pathspec, the data/bin pair, listSuiteFiles and a list on the call's own line
//      are walks; a list set on another line is not seen (the limit, planted); a listing behind a spread is a walk, the suite's own
//      and a helper's called behind one, and a member's of another object is none — RED: the release's rule sees neither; a
//      directory handed to trackedFiles is a walk of it (the suite's own call, one behind a spread, a helper's), a file or nothing
//      handed is none — RED: the reader without that rule sees none of the three.
//   §2 THE TABLE: every row of SUITES read; the list printed (each walker, each directory, where its walk stands); WALKS equal
//      to the walks; the gate's walk holds every entry as a prefix of its suite; WALKS sorted by name.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SUITES, WALKS, suiteInputs, blankCode } from './ci.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, msg, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 900) : '')); } };

// ── THE READER (PURE over the texts it is handed) ─────────────────────────────────────────────────────────────────────────
// the listing calls, their names built from pieces so this file's own text holds no such call
const LISTERS = ['read' + 'dirSync', 'read' + 'dir', 'open' + 'dirSync', 'open' + 'dir', 'glob' + 'Sync'];
/** THE RULE of where a name stands by itself: no word character and no member dot before it. A spread's three dots are no member
 *  access — `[...fs.<lister>(…)]` lists the directory (主开发 r15336: read as one, it hid 14 walks). The release's own rule, the
 *  last dot of `...` taken for a member access, is kept for its red leg alone (§1). `tracked` = the tree's tracked files under a
 *  directory handed to the call (主开发 r15351): git ls-files with that pathspec, and only the call names the directory. */
const readerRule = (head, { tracked = true } = {}) => ({
  head,
  list: new RegExp(`${head}(?:fs\\.|fsp\\.|promises\\.)?(?:${LISTERS.join('|')})\\s*\\(`, 'g'),
  lister: new RegExp(`${head}${'listSuite' + 'Files'}\\s*\\(`, 'g'),
  names: new RegExp(`${head}[A-Za-z_$][\\w$]*`, 'g'),
  tracked: tracked ? new RegExp(`${head}${'tracked' + 'Files'}\\s*\\(`, 'g') : null,
});
const STANDS = '(?:(?<![\\w$.])|(?<=\\.\\.\\.))';
const RULE = readerRule(STANDS), DOT_BLIND_RULE = readerRule('(?<![\\w$.])', { tracked: false }), HELPER_BLIND_RULE = readerRule(STANDS, { tracked: false });
const LS_FILES = 'ls-' + 'files';
const BARE = /(['"])(scripts|src|docs|public|data\/bin)\1/g;
const DATA_BIN = /(['"])data\1\s*,\s*(['"])bin\2/;
/** the text between a call's `(` at `open` and its matching `)` (blanked code: no bracket inside a string is left) */
function argsAt(t, open) {
  let depth = 0;
  for (let k = open; k < t.length; k++) { const ch = t[k]; if (ch === '(') depth++; else if (ch === ')' && --depth === 0) return t.slice(open + 1, k); }
  return t.slice(open + 1);
}
const lineOf = (t, at) => t.slice(0, at).split('\n').length;
/** PURE: the walks one BLANKED text holds — [{ dir, line }] */
export function walksIn(b, rule = RULE) {
  const out = [];
  const add = (dir, at) => out.push({ dir, line: lineOf(b, at) });
  for (const m of b.matchAll(rule.list)) {
    const args = argsAt(b, m.index + m[0].length - 1);
    const before = out.length;
    for (const x of args.matchAll(BARE)) add(x[2] + '/', m.index);
    if (DATA_BIN.test(args)) add('data/bin/', m.index);
    if (out.length > before) continue;
    // the directory held in a name the call's own line sets from a list (['scripts', 'scripts/lib'].flatMap((d) => …(d)…)):
    // the bare names of an array literal on that line, before the call — a name set on another line is not seen (the kb says so)
    const head = b.slice(b.lastIndexOf('\n', m.index) + 1, m.index);
    for (const arr of head.matchAll(/\[[^[\]\n]*\]/g)) for (const x of arr[0].matchAll(BARE)) add(x[2] + '/', m.index);
  }
  for (const m of b.matchAll(rule.lister)) add('scripts/', m.index);
  if (rule.tracked) for (const m of b.matchAll(rule.tracked)) for (const x of argsAt(b, m.index + m[0].length - 1).matchAll(BARE)) add(x[2] + '/', m.index);
  for (let at = b.indexOf(`'${LS_FILES}'`); at >= 0; at = b.indexOf(`'${LS_FILES}'`, at + 1)) {
    const nl = b.indexOf('\n', at), rest = b.slice(at, nl < 0 ? b.length : nl);
    for (const x of rest.matchAll(BARE)) add(x[2] + '/', at);
    if (DATA_BIN.test(rest)) add('data/bin/', at);
  }
  return out;
}
const IMPORT = /^(?:import|export)\s+(?:([\w$]+)\s*,?\s*)?(?:\*\s+as\s+([\w$]+)|\{([^}]*)\})?\s*(?:from\s*)?(['"])([^'"]+)\4/gm;
const DYNAMIC = /(?:const|let|var)\s+(?:([\w$]+)|\{([^}]*)\})\s*=\s*await\s+import\(\s*(['"])([^'"]+)\3\s*\)/g;
const DECL = /^(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function\s*\*?\s*([\w$]+)|class\s+([\w$]+)|(?:const|let|var)\s+(?:([\w$]+)|\{([^}]*)\}))/;
const parts = (list, flip) => String(list || '').split(',').map((p) => p.trim()).filter(Boolean).map((p) => {
  const m = flip ? /^(?:\.\.\.)?([\w$]+)(?:\s*:\s*([\w$]+))?/.exec(p) : /^([\w$]+)(?:\s+as\s+([\w$]+))?/.exec(p);
  return m ? { imported: m[1], local: m[2] || m[1] } : null;
}).filter(Boolean);
const namesIn = (b, rule) => new Set(b.replace(/(['"])[^'"\n]*\1/g, "''").match(rule.names) || []);
/** PURE: one module's reading — { b, spans: name → { body, line }, imports: [{ local, spec, name }] } (null: no text) */
function moduleOf(raw) {
  if (typeof raw !== 'string') return null;
  const b = blankCode(raw), lines = b.split('\n'), spans = new Map(), heads = [];
  for (let k = 0; k < lines.length; k++) if (/^[A-Za-z_$]/.test(lines[k])) heads.push(k);
  heads.forEach((k, x) => {
    const m = DECL.exec(lines[k]);
    if (!m) return;
    const body = lines.slice(k, x + 1 < heads.length ? heads[x + 1] : lines.length).join('\n');
    for (const nm of [m[1], m[2], m[3]].filter(Boolean).concat(m[4] ? parts(m[4], true).map((p) => p.local) : [])) spans.set(nm, { body, line: k + 1 });
  });
  const imports = [];
  for (const m of b.matchAll(IMPORT)) {
    const [, def, ns, named, , spec] = m;
    if (def) imports.push({ local: def, spec, name: 'default' });
    if (ns) imports.push({ local: ns, spec, name: '*' });
    for (const p of parts(named, false)) imports.push({ local: p.local, spec, name: p.imported });
  }
  for (const m of b.matchAll(DYNAMIC)) {
    const [, ns, named, , spec] = m;
    if (ns) imports.push({ local: ns, spec, name: '*' });
    for (const p of parts(named, true)) imports.push({ local: p.local, spec, name: p.imported });
  }
  return { b, spans, imports };
}
const resolveSpec = (fromRel, spec) => {
  if (!/^\.\.?\//.test(spec) || !spec.endsWith('.mjs')) return null;
  const rel = path.posix.normalize(path.posix.join(path.posix.dirname(fromRel), spec));
  return rel.startsWith('../') ? null : rel;
};
const isTwin = (rel) => /(^|\/)test-[^/]*\.mjs$/.test(rel);
/** every spec a module imports, in any form — bound, bare (`import './x.mjs'`), a dynamic import assigned or not — for its twins */
const ANY_IMPORT = /\bimport\s*\(\s*(['"])([^'"\n]+)\1\s*\)/g;
const twinSpecs = (b) => [...[...b.matchAll(IMPORT)].map((x) => x[5]), ...[...b.matchAll(ANY_IMPORT)].map((x) => x[2])];
/** PURE: the walks the code of suite `name` RUNS — [{ dir, at }]; `read(rel)` = the text of a repo-relative file or null */
export function suiteWalks(name, { read, memo = new Map(), rule = RULE } = {}) {
  const mod = (rel) => { if (!memo.has(rel)) memo.set(rel, moduleOf(read(rel))); return memo.get(rel); };
  const found = [], seen = new Set();
  const judge = (text, rel, via, line0) => {
    for (const w of walksIn(text, rule)) found.push({ dir: w.dir, at: `${via} line ${line0 + w.line - 1}` });
    const m = mod(rel);
    if (!m) return;
    const used = namesIn(text.replace(IMPORT, ' ').replace(DYNAMIC, ' '), rule);   // an import statement's own names are no use of them
    for (const im of m.imports) {
      if (!used.has(im.local)) continue;
      const r = resolveSpec(rel, im.spec);
      if (!r || r === 'scripts/ci.mjs' || isTwin(r)) continue;
      const h = mod(r);
      if (!h) continue;
      const members = im.name === '*'
        ? [...new Set([...text.matchAll(new RegExp(`${rule.head}${im.local.replace(/\$/g, '\\$')}\\.([A-Za-z_$][\\w$]*)`, 'g'))].map((x) => x[1]))]
        : [im.name];
      for (const mem of members) declaration(r, mem);
    }
  };
  const declaration = (rel, name) => {
    const key = `${rel}\0${name}`;
    if (seen.has(key)) return;
    seen.add(key);
    const m = mod(rel), s = m && m.spans.get(name);
    if (!s) return;
    judge(s.body, rel, `${rel}:${name}`, s.line);
    for (const nm of namesIn(s.body, rule)) if (nm !== name && m.spans.has(nm)) declaration(rel, nm);   // the helper's own top-level names
  };
  const own = `scripts/${name}.mjs`, m = mod(own);
  if (!m) return found;
  judge(m.b, own, own, 1);
  for (const spec of twinSpecs(m.b)) {   // a twin: read whole, however it is imported
    const r = resolveSpec(own, spec);
    if (r && isTwin(r) && !seen.has(`${r}\0*`)) { seen.add(`${r}\0*`); const t = mod(r); if (t) judge(t.b, r, r, 1); }
  }
  return found;
}
/** PURE: the table against the walks — `found` = name → the directories its code walks, `table` = WALKS; → { missing: a walk
 *  the table does not hold, stale: an entry whose suite does not walk that directory } (each [{ name, dir }]) */
export function tableFindings(found, table) {
  const missing = [], stale = [];
  for (const [name, dirs] of Object.entries(found)) for (const dir of dirs) if (!(table[name] || []).includes(dir)) missing.push({ name, dir });
  for (const [name, dirs] of Object.entries(table)) for (const dir of dirs) if (!(found[name] || []).includes(dir)) stale.push({ name, dir });
  return { missing, stale };
}

// ── §1 THE CONTROLS ─────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('§1 the controls — the reader over planted texts');
{
  const L = LISTERS[0], SF = 'listSuite' + 'Files', LS = LS_FILES, TF = 'tracked' + 'Files';
  const head = "import fs from 'node:fs';\nimport path from 'node:path';\nimport { execFileSync } from 'node:child_process';\nconst R = '/r';\n";
  const files = {
    'scripts/test-p-bare.mjs': head + `const xs = fs.${L}(path.join(R, 'src'));\n`,
    'scripts/test-p-comment.mjs': head + `// const xs = fs.${L}(path.join(R, 'src'));\n`,
    'scripts/test-p-helper.mjs': head + "import { walkIt, other } from './h-walk.mjs';\nwalkIt();\n",
    'scripts/test-p-unused.mjs': head + "import { walkIt } from './h-walk.mjs';\nconst y = 1;\n",
    'scripts/test-p-other.mjs': head + "import { other } from './h-walk.mjs';\nother();\n",
    'scripts/h-walk.mjs': head + `export function walkIt() { return inner(); }\nfunction inner() { return fs.${L}(path.join(R, 'scripts')); }\nexport function other() { return 1; }\n`,
    'scripts/test-p-twin.mjs': head + "await import('./test-p-twin-a.mjs');\nimport './test-p-twin-a.mjs';\n",
    'scripts/test-p-twin-a.mjs': head + `const ys = fs.${L}(path.join(R, 'public'));\n`,
    'scripts/test-p-ls.mjs': head + `const zs = execFileSync('git', ['${LS}', '--', 'docs'], { encoding: 'utf8' });\n`,
    'scripts/test-p-bin.mjs': head + `const bs = fs.${L}(path.join(R, 'data', 'bin'));\n`,
    'scripts/test-p-lister.mjs': head + `import { ${SF} } from './ci.mjs';\nconst ns = ${SF}(R);\n`,
    'scripts/test-p-spread.mjs': head + `const ss = ['server.js', ...fs.${L}(path.join(R, 'src'), { recursive: true })];\n`,
    'scripts/test-p-spread-helper.mjs': head + "import { walkIt } from './h-walk.mjs';\nconst hs = ['a', ...walkIt()];\n",
    'scripts/test-p-spread-space.mjs': head + "import * as H from './h-walk.mjs';\nconst hs = [...H.walkIt()];\n",
    'scripts/test-p-member.mjs': head + `const tree = {};\nconst ts = tree.${L}(path.join(R, 'src'));\n`,
    'scripts/test-p-tracked.mjs': head + `import { ${TF} } from './h-tracked.mjs';\nconst gs = ${TF}(R, 'src', 'data/bin');\n`,
    'scripts/test-p-tracked-spread.mjs': head + `import { ${TF} } from './h-tracked.mjs';\nconst gs = ['a', ...${TF}(R, 'docs')];\n`,
    'scripts/test-p-tracked-helper.mjs': head + "import { listed } from './h-tracked.mjs';\nlisted();\n",
    'scripts/test-p-tracked-none.mjs': head + `import { ${TF} } from './h-tracked.mjs';\nconst gs = [${TF}(R), ${TF}(R, 'server.js')];\n`,
    'scripts/h-tracked.mjs': head + `export function ${TF}(repo, ...specs) { return execFileSync('git', ['${LS}', '--', ...specs], { cwd: repo }); }\nexport function listed() { return ${TF}(R, 'public'); }\n`,
    'scripts/test-p-list-line.mjs': head + `const ms = ['scripts', 'scripts/lib'].flatMap((d) => fs.${L}(path.join(R, d)));\n`,
    'scripts/test-p-list-far.mjs': head + "const DIRS = ['src'];\n" + `const fs2 = DIRS.flatMap((d) => fs.${L}(path.join(R, d)));\n`,
  };
  const read = (rel) => (rel in files ? files[rel] : null);
  const w = (n) => suiteWalks(n, { read }).map((x) => x.dir).sort();
  ok(JSON.stringify(w('test-p-bare')) === '["src/"]', 'CONTROL: a listing of src is a walk of src/', w('test-p-bare'));
  const tf = (found, table) => tableFindings(found, table);
  const t1 = tf({ 'test-p-bare': w('test-p-bare') }, {}), t2 = tf({ 'test-p-bare': w('test-p-bare') }, { 'test-p-bare': ['src/'] });
  const t3 = tf({}, { 'test-p-gone': ['src/'] }), t4 = tf({ 'test-p-bare': w('test-p-bare') }, { 'test-p-bare': ['src/', 'docs/'] });
  ok(t1.missing.length === 1 && t1.stale.length === 0, 'CONTROL: a walker the table does not hold is RED (missing)', t1);
  ok(t2.missing.length === 0 && t2.stale.length === 0, 'CONTROL: the same walker held with its directory is green', t2);
  ok(t3.stale.length === 1 && t3.stale[0].name === 'test-p-gone', 'CONTROL: an entry whose suite walks nothing is RED (stale)', t3);
  ok(t4.stale.length === 1 && t4.stale[0].dir === 'docs/', 'CONTROL: an entry\'s directory its suite does not walk is RED (stale)', t4);
  ok(w('test-p-comment').length === 0, 'CONTROL: a listing inside a comment is no walk', w('test-p-comment'));
  ok(JSON.stringify(w('test-p-list-line')) === '["scripts/"]', 'CONTROL: a directory held in a name the call\'s own line sets from a list is a walk (the bare names only)', w('test-p-list-line'));
  ok(w('test-p-list-far').length === 0, 'CONTROL (the reader\'s limit, said): a list set on ANOTHER line is not seen', w('test-p-list-far'));
  // 主开发 r15336: the three dots of a spread are no member access
  const dotBlind = (n) => suiteWalks(n, { read, rule: DOT_BLIND_RULE }).map((x) => x.dir);
  const spreads = { own: w('test-p-spread'), helper: w('test-p-spread-helper'), space: w('test-p-spread-space') };
  ok(JSON.stringify(spreads) === '{"own":["src/"],"helper":["scripts/"],"space":["scripts/"]}', 'a listing behind a spread is a walk: the suite\'s own ([\'server.js\', ...fs.<lister>(…)]), a helper\'s called behind one, a namespace\'s member called behind one', spreads);
  ok(dotBlind('test-p-spread').length === 0 && dotBlind('test-p-spread-helper').length === 0 && dotBlind('test-p-spread-space').length === 0 && JSON.stringify(dotBlind('test-p-bare')) === '["src/"]', 'RED (the release\'s rule, the last dot of ... taken for a member access): the same reader sees none of the three, and the plain listing still', { own: dotBlind('test-p-spread'), helper: dotBlind('test-p-spread-helper'), space: dotBlind('test-p-spread-space') });
  ok(w('test-p-member').length === 0, 'CONTROL: ONE dot is still a member access — another object\'s own method of that name is no walk', w('test-p-member'));
  // 主开发 r15351: a directory handed to the tracked-file lister, whose own text names none
  const helperBlind = (n) => suiteWalks(n, { read, rule: HELPER_BLIND_RULE }).map((x) => x.dir);
  const handed = { own: w('test-p-tracked'), spread: w('test-p-tracked-spread'), helper: w('test-p-tracked-helper') };
  ok(JSON.stringify(handed) === '{"own":["data/bin/","src/"],"spread":["docs/"],"helper":["public/"]}', 'a directory handed to the tracked-file lister is a walk of it: the suite\'s own call (two directories), one behind a spread, a helper\'s', handed);
  ok(helperBlind('test-p-tracked').length === 0 && helperBlind('test-p-tracked-spread').length === 0 && helperBlind('test-p-tracked-helper').length === 0 && JSON.stringify(helperBlind('test-p-spread')) === '["src/"]', 'RED (the reader without that rule): the same three are no walk, and the listing behind a spread still is one', { own: helperBlind('test-p-tracked'), spread: helperBlind('test-p-tracked-spread'), helper: helperBlind('test-p-tracked-helper') });
  ok(w('test-p-tracked-none').length === 0, 'CONTROL: the tracked-file lister handed nothing, or a file, walks no directory the table holds', w('test-p-tracked-none'));
  const viaHelper = suiteWalks('test-p-helper', { read });
  ok(JSON.stringify(viaHelper.map((x) => x.dir)) === '["scripts/"]' && /scripts\/h-walk\.mjs:inner/.test(viaHelper[0] && viaHelper[0].at), 'CONTROL: a helper binding the suite CALLS carries the walk of the private function it calls (said where)', viaHelper);
  ok(w('test-p-unused').length === 0, 'CONTROL: a helper binding imported and never used carries no walk', w('test-p-unused'));
  ok(w('test-p-other').length === 0, 'CONTROL: another binding of the same helper carries none of walkIt\'s walk', w('test-p-other'));
  ok(JSON.stringify(w('test-p-twin')) === '["public/"]', 'CONTROL: a twin (./test-….mjs) is read whole', w('test-p-twin'));
  ok(JSON.stringify(w('test-p-ls')) === '["docs/"]', 'CONTROL: git ls-files with a pathspec is a walk of that directory', w('test-p-ls'));
  ok(JSON.stringify(w('test-p-bin')) === '["data/bin/"]', 'CONTROL: the pair data, bin is a walk of data/bin', w('test-p-bin'));
  ok(JSON.stringify(w('test-p-lister')) === '["scripts/"]', 'CONTROL: the gate\'s own suite lister is a walk of scripts', w('test-p-lister'));
}

// ── §2 THE TABLE ────────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('§2 the table — every row read, WALKS held equal to the walks');
const read = (rel) => { try { return fs.readFileSync(path.join(REPO, rel), 'utf8'); } catch { return null; } };
const memo = new Map(), inMemo = new Map(), found = {}, where = {};
for (const s of SUITES) {
  const ws = suiteWalks(s.name, { read, memo });
  if (!ws.length) continue;
  found[s.name] = [...new Set(ws.map((x) => x.dir))].sort();
  for (const x of ws) if (!where[`${s.name} ${x.dir}`]) where[`${s.name} ${x.dir}`] = x.at;
}
// THE LIST (主开发 r14874 (1), for the read of the table): each walker, each directory, where its walk stands
for (const k of Object.keys(where).sort()) console.log(`    · ${k.replace(' ', ' walks ')} — ${where[k]}`);
const names = Object.keys(found);
console.log(`    ${names.length} suites walk a top directory; WALKS holds ${Object.keys(WALKS).length}`);
ok(verdictOf(names.length > 0) && gateOf(names.includes('test-anchor-census')) && gateOf(names.includes('test-agent-end-census')), 'the reader finds the walkers (test-anchor-census and test-agent-end-census among them)', names.slice(0, 20));
const { missing, stale } = tableFindings(found, WALKS);
for (const x of missing) ok(false, `${x.name} walks ${x.dir} (${where[`${x.name} ${x.dir}`]}) and WALKS does not hold it — add '${x.dir}' to its entry in scripts/ci.mjs WALKS (主开发 r14874)`);
for (const x of stale) ok(false, `WALKS holds ${x.name} ${x.dir}, and its code walks no ${x.dir} — strike it from the entry`);
ok(missing.length === 0 && stale.length === 0, `WALKS equals the walks the suites' code runs (${names.length} walkers)`);
// the walk READS the table as it reads a row's reads: each entry's directory is a prefix of its suite's inputs
const unread = [];
for (const [name, dirs] of Object.entries(WALKS)) {
  const row = SUITES.find((s) => s.name === name);
  const { prefixes } = row ? suiteInputs(row, { root: REPO, memo: inMemo }) : { prefixes: new Set() };
  for (const d of dirs) if (!prefixes.has(d)) unread.push(`${name} ${d}`);
}
ok(unread.length === 0, 'the gate\'s walk (suiteInputs) holds every WALKS entry as a prefix of its suite', unread.slice(0, 10));
ok(JSON.stringify(Object.keys(WALKS)) === JSON.stringify(Object.keys(WALKS).slice().sort()), 'WALKS is sorted by name (one entry a line, so two lanes\' entries meet only where both add)');

console.log(`\n${fail ? 'FAILED' : 'ALL PASS'} (${pass} passed, ${fail} failed)`);
process.exit(fail ? 1 : 0);
