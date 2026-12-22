#!/usr/bin/env node
// THE ANCHOR CENSUS (lane bl-tests-a, 主开发 r7466) — FAST, PURE, in-process: no suite is run and no copy is written. For every suite
// under scripts/, every copy-edit whose anchor and product file resolve to literals is judged STATICALLY against the tree's product
// text (scripts/anchor-census.mjs): the anchor must stand as many times as the call means — once, unless its mode says otherwise — and
// a chain of edits on one source is judged in its order, on the text the earlier literal edits leave. EACH MISS IS ITS OWN RED BY
// NAME (the suite, its line, the product file, the anchor's first sixty characters, found N times). What it cannot read is COUNTED
// by family and printed, never silent. WHY: the 2.369.429 candidate's first hosted run read seven heavy suites red because a unit had
// changed a product line another lane's heavy suite pins by text; four were plain anchors of this form, and each would have been red
// in any lane's fast gate had something judged the anchors without running the suites.
//  ① ITS OWN CONTROLS — a fixture suite over fixture products, in memory: an anchor MOVED (found 0), one standing TWICE (found 2), a
//     CHAIN whose second anchor the first edit removes (found 0 after it) — each red by name; an anchor that stands once, a 'first'
//     mode, a const anchor in a bare replace on a data/bin text — judged, no miss; a closure helper — said at the CALL's line; a
//     computed anchor, a RegExp built from values, a non-product source — each counted in its family. A RegExp LITERAL (主开发 r9403:
//     test-browser-share-model's (h) rode the release .436 candidate stale behind one) is judged as a word is — moved behind a const,
//     standing twice, a chain that removes its next pattern: each red by name. THE GUARDED EDITS (主开发 r7555): a guard
//     is judged on the text IT tested (a chain under a test of both anchors, a guard on another file's text: no row), and an edit
//     that does not apply today is told by its class — beside a live sibling, said by the suite, or SILENT.
//  ①b EDIT TABLES AND ROWS (主开发 r15460 / r15476) — «copyOf(tag, {file: [[anchor, to], …]})» and «mut(tag, [[anchor, to], …])», the
//     file's name and the helper from the suite or from a module it imports: each row judged at its own line. bl-jobs' counter found the
//     fault first (a product line added with the words of test-answer-road's anchor); its replay is a leg.
//  ② THE TREE — every suite, every literal anchor: one red a miss, the counts of what it read and could not, the guarded edits that
//     do not apply by class (listed, never red), its own time.
import './scratch.mjs';   // test-architecture §113 PICK C: every suite takes the scratch import first
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';
import os from 'node:os';
import { Worker } from 'node:worker_threads';
import { checker } from './lib/check.mjs';
import { censusOf, UNREAD, SKIP_CLASSES } from './anchor-census.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const t0 = performance.now();

console.log("① the census's own controls — a fixture suite over fixture products, in memory");
{
  const PRODUCTS = { 'src/fx.js': 'const a = 1;\nconst b = 2;\nreturn b;\nreturn b;\n', 'data/bin/fx': '#!/bin/sh\necho one\n', 'src/fy.js': 'let p = 1;\nlet q = 2;\n' };
  const LINES = [
    "import fs from 'node:fs';",
    "import path from 'node:path';",
    "import { fileURLToPath } from 'node:url';",
    "import { anchored } from './scratch.mjs';",
    "import { REPO as WROOT } from './fx-world.mjs';",
    "const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');",
    "const SRC = fs.readFileSync(path.join(REPO, 'src/fx.js'), 'utf8');",
    "function editAnchor(text, from, to, file, mode = 'one') { const t = String(text); return mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to); }",
    "const good = editAnchor(SRC, 'const a = 1;', 'const a = 9;', 'src/fx.js');",
    "const moved = editAnchor(SRC, 'const c = 3;', 'x', 'src/fx.js');",
    "const twice = editAnchor(SRC, 'return b;', 'return 0;', 'src/fx.js');",
    "const chain = anchored(anchored(SRC, 'const b = 2;', 'const b = 5;', 'one'), 'const b = 2;', 'y', 'two');",
    "const first = editAnchor(SRC, 'return b;', 'return 1;', 'src/fx.js', 'first');",
    "const mut = (from, to) => SRC.replace(from, to);",
    "const viaHelper = mut('const zz = 0;', 'q');",
    "const ANCH = 'echo one';",
    "const bin = fs.readFileSync(path.join(REPO, 'data/bin/fx'), 'utf8').replace(ANCH, 'echo two');",
    "const computed = editAnchor(SRC, ['const a', ' = 1;'].join(''), 'x', 'src/fx.js');",
    "const re = editAnchor(SRC, /const \\w+/, 'x', 'src/fx.js');",
    "const scratchCopy = editAnchor(fs.readFileSync(process.env.X, 'utf8'), 'a', 'b', 'copy');",
    "const guarded = SRC.includes('const q = 7;') ? SRC.replace('const q = 7;', 'x') : null;",
    "const bareTwice = SRC.replace('return b;', 'return 2;');",
    "const SRC2 = fs.readFileSync(path.join(REPO, 'src/fy.js'), 'utf8');",
    "const chainGuard = SRC.includes('const a = 1;') && SRC.includes('const b = 2;') ? anchored(anchored(SRC, 'const a = 1;', 'const a = 8;', 'x'), 'const b = 2;', 'const b = 8;', 'y') : null;",
    "const otherText = SRC2.includes('let p = 1;') ? editAnchor(SRC, 'const a = 1;', 'const a = 7;', 'src/fx.js') : null;",
    "const deadLive = SRC.includes('const gone = 0;') ? editAnchor(SRC, 'const gone = 0;', 'g', 'src/fx.js') : editAnchor(SRC, 'const a = 1;', 'const a = 6;', 'src/fx.js');",
    "const deadSaid = SRC.includes('const gone = 1;') ? editAnchor(SRC, 'const gone = 1;', 'g', 'src/fx.js') : null;",
    "ok(!!deadSaid, 'the control could be built');",
    "const deadSilent = SRC.includes('const gone = 2;') ? editAnchor(SRC, 'const gone = 2;', 'g', 'src/fx.js') : null;",
    "if (deadSilent) ok(deadSilent.length > 0, 'the control');",
    "if (!SRC.includes('const gone = 3;')) ok(false, 'the anchor is gone'); else editAnchor(SRC, 'const gone = 3;', 'g', 'src/fx.js');",
    "const guardedOnce = SRC.includes('const a = 1;') ? editAnchor(SRC, 'const a = 1;', 'const a = 5;', 'src/fx.js') : null;",
    "const guardedTwice = SRC.includes('return b;') ? editAnchor(SRC, 'return b;', 'return 9;', 'src/fx.js') : null;",
    "const W1 = fs.readFileSync(path.join(WROOT, 'src/fx.js'), 'utf8');",
    "const worldOk = editAnchor(W1, 'const b = 2;', 'const b = 4;', 'src/fx.js');",
    "const worldMoved = editAnchor(W1, 'const w = 0;', 'w', 'src/fx.js');",
    // 主开发 r9403: the RegExp anchors — `const re` above stands TWICE (a red); a const bound to a literal that matches nothing (the
    // share-model (h) form); a literal standing once; 'all' and a bare replace at least once; a chain through anchored(); new RegExp
    // of literal words (judged) and of values (counted, never judged)
    "const RE_MOVED = /const c = \\d;\\n/;",
    "const reMoved = editAnchor(SRC, RE_MOVED, '', 'src/fx.js');",
    "const reOnce = editAnchor(SRC, /const a = \\d;/, 'const a = 4;', 'src/fx.js');",
    "const reAll = editAnchor(SRC, /return \\w;/g, 'return 3;', 'src/fx.js', 'all');",
    "const reBare = SRC.replace(/^return b;$/m, 'return 4;');",
    "const reChain = anchored(anchored(SRC, /const b = \\d;/, 'const b = 5;', 'one'), /const b = 2;/, 'y', 'two');",
    "const reWords = editAnchor(SRC2, new RegExp('let q = 2;'), 'let q = 3;', 'src/fy.js');",
    "const reBuilt = editAnchor(SRC, new RegExp(['const', ' a'].join('')), 'x', 'src/fx.js');",
    // a g pattern in editAnchor's default mode means every match (the suites' own editAnchor); a bare edit of a g pattern is a TIDY
    // (counted, never judged: here it matches nothing, its normal state), and the word edit after it is judged on the text it leaves
    "const reGlobal = editAnchor(SRC, /return \\w;/g, 'return 6;', 'src/fx.js');",
    "const reTidy = SRC.replace(/zz+/g, '');",
    "const reTidyChain = SRC.replace(/zz+/g, '').replace('const zq = 0;', 'x');",
  ];
  // r7641 (2): the fixture's world module — its REPO in a form the census reads, imported by the fixture under another name
  const MODULES = { 'scripts/fx-world.mjs': "import path from 'node:path';\nexport const REPO = path.resolve(new URL('..', import.meta.url).pathname);\n" };
  const at = (needle) => LINES.findIndex((l) => l.startsWith(needle)) + 1;
  const r = censusOf('scripts/test-fixture-anchors.mjs', LINES.join('\n'), { readProduct: (rel) => PRODUCTS[rel] ?? null, readScript: (rel) => MODULES[rel] ?? null });
  const missAt = (line) => r.misses.filter((m) => m.line === line);
  const said = (m) => `«ANCHOR (${m.product}) at ${m.suite}:${m.line}: ${m.anchor} — found ${m.found} times, ${m.meant} meant»`;
  const mv = missAt(at('const moved')), tw = missAt(at('const twice')), ch = missAt(at('const chain')), vh = missAt(at('const viaHelper'));
  ok(mv.length === 1 && mv[0].found === 0 && mv[0].meant === 'once' && mv[0].product === 'src/fx.js' && mv[0].anchor.includes('const c = 3;'), `① CONTROL — an anchor MOVED is red by name: ${mv.map(said).join(' ') || '(nothing said)'}`, r.misses);
  ok(tw.length === 1 && tw[0].found === 2 && tw[0].meant === 'once', `① CONTROL — an anchor standing TWICE is red by name: ${tw.map(said).join(' ') || '(nothing said)'}`, r.misses);
  ok(ch.length === 1 && ch[0].found === 0 && ch[0].anchor.includes('const b = 2;'), `① CONTROL — a CHAIN whose second anchor the first edit removes is red by name, judged on the text the first leaves: ${ch.map(said).join(' ') || '(nothing said)'}`, r.misses);
  ok(vh.length === 1 && vh[0].found === 0, `① a closure helper's anchor is judged at the CALL that hands it (line ${at('const viaHelper')}, not the helper's own line ${at('const mut')}): ${vh.map(said).join(' ') || '(nothing said)'}`, r.misses);
  ok(!missAt(at('const good')).length && !missAt(at('const first')).length && !missAt(at('const bin')).length && !missAt(at('const bareTwice')).length && !missAt(at('const otherText')).length && !missAt(at('const deadLive')).length && !missAt(at('const chainGuard')).length && !missAt(at('const guardedOnce')).length && !missAt(at('const worldOk')).length && r.judged === 27,
    `① an anchor that stands once, a 'first' mode, a const anchor in a bare replace on a data/bin text, a bare .replace whose anchor stands twice (it cuts the first: at least once), an edit under a guard that stands on another file's text, a live sibling's edit: judged, no miss — ${r.judged} judged of the fixture's 27 (18 words, 9 patterns: r9403), ${r.misses.length} misses (the three controls, the helper's, a guarded anchor standing twice, a read through the imported root that moved, the three pattern controls and the word after a tidy)`, r);
  const famAt = (fam, line) => (r.unread[fam] || []).some((x) => x.line === line);
  ok(famAt('anchor', at('const computed')) && famAt('regexp', at('const reBuilt')) && !famAt('anchor', at('const reBuilt')) && famAt('regexp', at('const reTidy =')) && !missAt(at('const reTidy =')).length && famAt('source', at('const scratchCopy')) && famAt('guarded', at('const guarded')) && !missAt(at('const guarded')).length,
    `① what it cannot read is COUNTED by family: a computed anchor (${UNREAD.anchor.slice(0, 40)}…), a RegExp built from values (new RegExp of a computed word) and a bare edit of a g pattern (a tidy: r9403), a source not read from the tree's product files, and an edit under a test of its own anchor that does not stand (guarded: never a miss)`, r.unread);
  // 主开发 r9403: THE RegExp ANCHORS — a literal pattern (or a const bound to one, or new RegExp of literal words) is judged as a word is,
  // its matches counted as the suites' own helpers count them; each control its own red by name
  const reM = missAt(at('const reMoved')), reT = missAt(at('const re =')), reC = missAt(at('const reChain'));
  ok(reM.length === 1 && reM[0].found === 0 && reM[0].meant === 'once' && reM[0].product === 'src/fx.js' && reM[0].anchor === '/const c = \\d;\\n/' && !famAt('regexp', at('const reMoved')),
    `① CONTROL (r9403) — a RegExp anchor bound to a const that matches NOTHING in its product file (test-browser-share-model's (h) at the .436 candidate) is red by name: ${reM.map(said).join(' ') || '(nothing said)'}`, r.misses);
  ok(reT.length === 1 && reT[0].found === 2 && reT[0].meant === 'once' && reT[0].anchor === '/const \\w+/',
    `① CONTROL (r9403) — a RegExp anchor matching TWICE where its call means once is red by name: ${reT.map(said).join(' ') || '(nothing said)'}`, r.misses);
  ok(reC.length === 1 && reC[0].found === 0 && reC[0].anchor === '/const b = 2;/',
    `① CONTROL (r9403) — a CHAIN of patterns whose second the first edit removes is red by name, judged on the text the first leaves: ${reC.map(said).join(' ') || '(nothing said)'}`, r.misses);
  const reTc = missAt(at('const reTidyChain'));
  ok(reTc.length === 1 && reTc[0].found === 0 && reTc[0].anchor === '"const zq = 0;"' && famAt('regexp', at('const reTidyChain')),
    `① CONTROL (r9403) — a word edit after a TIDY (a bare edit of a g pattern, counted, never judged) is judged on the text the tidy leaves, red by name when it is not there: ${reTc.map(said).join(' ') || '(nothing said)'}`, r.misses);
  const reFine = ['const reOnce', 'const reAll', 'const reBare', 'const reWords', 'const reGlobal'];
  ok(reFine.every((n) => !missAt(at(n)).length && !famAt('regexp', at(n)) && !famAt('anchor', at(n))),
    `① a pattern standing once, an 'all' mode, a bare .replace standing twice (at least once), new RegExp of literal words and a g pattern in editAnchor's default mode standing twice (every match, as the suites' own editAnchor reads it): judged, no miss (${reFine.map((n) => `${n.slice(6)} ${missAt(at(n)).length}`).join(', ')})`, { misses: r.misses, unread: r.unread });
  // 主开发 r7555 (a): a guard judged on the text IT tested, and a guarded edit that does not apply told by its class
  const rowsAt = (needle) => r.skips.filter((k) => k.line === at(needle));
  const clsAt = (needle) => rowsAt(needle).map((k) => k.class).join(',') || '(no row)';
  const NEG = "if (!SRC.includes('const gone = 3;'))";
  ok(!rowsAt('const chainGuard').length && !rowsAt('const otherText').length && !famAt('guarded', at('const chainGuard')) && !missAt(at('const chainGuard')).length,
    `① a guard is judged on the text IT tested: a chain under a test of both its anchors (its first edit removes its own) and a guard on another file's text leave no «not applied» row (${rowsAt('const chainGuard').length + rowsAt('const otherText').length})`, r.skips);
  ok(clsAt('const deadLive') === 'live sibling' && clsAt('const deadSaid') === 'said' && clsAt('const deadSilent') === 'silent' && clsAt(NEG) === 'said' && clsAt('const guarded') === 'silent' && !missAt(at(NEG)).length,
    `① CONTROL — a guarded edit that does not apply is told by its CLASS: its guard's other branch builds a copy (${clsAt('const deadLive')}); a check of the copy's name (${clsAt('const deadSaid')}); a check only inside «if (copy)», which never runs without it (${clsAt('const deadSilent')}); the other branch of a «!» test that says it (${clsAt(NEG)}, and never a miss); nothing at all (${clsAt('const guarded')})`, r.skips);
  // 主开发 r7641: (1) a guard that stands no longer excuses the edit's count; (2) the root a suite imports from a local module is read
  const gt = missAt(at('const guardedTwice')), wm = missAt(at('const worldMoved'));
  ok(gt.length === 1 && gt[0].found === 2 && gt[0].meant === 'once' && !missAt(at('const guardedOnce')).length && !famAt('guarded', at('const guardedOnce')),
    `① CONTROL — a GUARDED edit whose guard stands is judged by its call's own rule (the guard asked only that the anchor be present): one standing twice is red by name, one standing once is judged: ${gt.map(said).join(' ') || '(nothing said)'}`, r.misses);
  ok(wm.length === 1 && wm[0].found === 0 && wm[0].product === 'src/fx.js' && !missAt(at('const worldOk')).length && !famAt('source', at('const worldOk')) && !famAt('source', at('const worldMoved')),
    `① CONTROL — the repo root a suite IMPORTS from a local module (its own REPO, read there, under another name here) reads the product: a moved anchor through it is red by name, one that stands is judged: ${wm.map(said).join(' ') || '(nothing said)'}`, r.misses);
}

console.log('①b edit tables and rows handed to a copy helper (主开发 r15460 / r15476), in memory');
{
  // the two lines of src/server/input-road.js that met in one tip, and the row of test-answer-road (its line 96) that quotes the first one's words
  const HEAD = '  const silent = () => activeSessions.get(sessionId) === session && !session._stdinAckReceived;\n', ADDED = '  const heard = () => !!bridge && activeSessions.get(sessionId) === session;\n';
  const PRODUCTS = { 'src/fx-one.js': 'let p = 1;\nlet q = 2;\nend();\n', 'src/fx-two.js': 'let r = 3;\nend();\n' };
  const MODULES = { 'scripts/lib/fx-bridge.mjs': "import { anchored } from '../scratch.mjs';\nexport const ROAD = 'src/fx-road.js', ONE = 'src/fx-one.js';\nexport function copyOf(tag, edit) {\n  const put = (rel) => (edit[rel] || []).reduce((t, [from, to]) => anchored(t, from, to, tag), read(rel));\n  put(ROAD); put(ONE);\n}\nexport const show = (tag, table) => { print(tag, table); };\n" };
  const judged = (lines, road = HEAD) => { const files = { ...PRODUCTS, 'src/fx-road.js': road }; return censusOf('scripts/test-fixture-table.mjs', lines.join('\n'), { readProduct: (rel) => files[rel] ?? null, readScript: (rel) => MODULES[rel] ?? null }); };
  const said = (r) => r.misses.map((m) => `«ANCHOR (${m.product}) at line ${m.line}: ${m.anchor} — found ${m.found} times, ${m.meant} meant»`).join(' ') || '(nothing said)';
  const count = (r, fam) => (r.unread[fam] || []).length;
  const IMPORT = "import { ROAD, ONE, copyOf, show } from './lib/fx-bridge.mjs';";
  const byItsId = (anchor) => [IMPORT, "const rt = await taken(copyOf('by-its-id', {", `  [ROAD]: [[${JSON.stringify(anchor)}, 'activeSessions.has(sessionId)']] }));`];
  const OLD = 'activeSessions.get(sessionId) === session', NEW = 'const silent = () => activeSessions.get(sessionId) === session';
  const base = judged(byItsId(OLD)), faulty = judged(byItsId(OLD), HEAD + ADDED), cured = judged(byItsId(NEW), HEAD + ADDED);
  ok(faulty.misses.length === 1 && faulty.misses[0].found === 2 && faulty.misses[0].meant === 'once' && faulty.misses[0].product === 'src/fx-road.js' && faulty.misses[0].line === 3 && base.judged === 1 && !base.misses.length && cured.judged === 1 && !cured.misses.length,
    `①b REPLAY — 51c916f5c over its base: a second line with the anchor's words, and test-answer-road's row (its line 96) is named, at the row's own line; before it (18d969b3b) and at 7d481e439, where the row quotes more of its line, nothing is: ${said(faulty)} / ${said(base)} / ${said(cured)} — the file's name and the copy helper both come from a module under scripts/lib/`, { base: base.misses, faulty: faulty.misses, cured: cured.misses });
  const chain = judged([IMPORT, "copyOf('x', { [ONE]: [['let p = 1;', 'let p = 5;'],", "  ['let p = 1;', 'gone'],", "  ['let q = 2;', 'let q = 5;']] });"]);
  ok(chain.judged === 3 && chain.misses.length === 1 && chain.misses[0].line === 3 && chain.misses[0].found === 0, `①b CONTROL — a file's rows are judged in their order, each on the text the row before it leaves: ${said(chain)}`, chain.misses);
  const other = judged([IMPORT, "const WORDS = { [ONE]: [['no such words', 'person', 'why']] };", 'for (const [f, rows] of Object.entries(WORDS)) use(f, rows);', "show('x', { [ONE]: [['no such words', 'b']] });"]);
  ok(!other.judged && !other.misses.length && count(other, 'source') === 1 && other.unread.source[0].line === 4, `①b a table of words that nothing edits by is no edit (nothing said, nothing counted); one handed to a function with no edit in it is COUNTED, never judged (${count(other, 'source')})`, other);

  const LOOP = ["import fs from 'node:fs';", "import path from 'node:path';", "const REPO = path.resolve(new URL('..', import.meta.url).pathname);", "const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');"];
  const mut = "const mut = (tag, pairs, rel = 'src/fx-one.js') => { let t = read(rel); for (const [from, to] of pairs) { if (t.split(from).length !== 2) throw new Error(tag); t = t.replace(from, to); } return t; };";
  const loop = judged([...LOOP, mut, "mut('a', [['let p = 1;', 'x'],", "  ['let z = 0;', 'y']]);", "const ROWS = [['end();', 'z']];", "mut('b', [...ROWS, ['let r = 3;', 'w']], 'src/fx-two.js');", "mut('c', rowsFrom(process.env.X));"]);
  ok(loop.judged === 4 && loop.misses.length === 1 && loop.misses[0].line === 7 && loop.misses[0].found === 0 && loop.misses[0].meant === 'once' && count(loop, 'anchor') === 1 && loop.unread.anchor[0].line === 10,
    `①b CONTROL — a helper that LOOPS over the rows it is handed: each row judged at the call, at its own line, against the file the call names (or the helper's default); a row that moved is red by name, rows built from values are counted (${count(loop, 'anchor')}): ${said(loop)}`, { judged: loop.judged, misses: loop.misses, unread: loop.unread });
  const two = "const both = (rows) => { let k = read('src/fx-one.js'), s = read('src/fx-two.js'); for (const [from, to] of rows) { const n = k.split(from).length - 1 + s.split(from).length - 1; if (n !== 1) throw new Error(from); if (k.includes(from)) k = k.replace(from, to); else s = s.replace(from, to); } return [k, s]; };";
  const pick = judged([...LOOP, two, "both([['let q = 2;', 'x'], ['let r = 3;', 'y']]);", "both([['end();', 'z']]);"]);
  ok(pick.judged === 3 && pick.misses.length === 1 && pick.misses[0].line === 7 && pick.misses[0].found === 2 && /fx-one\.js \+ src\/fx-two\.js/.test(pick.misses[0].product), `①b CONTROL — a helper that picks the file a row belongs to: the anchor is judged over its files together, as the helper counts it (one line in each of the two is two): ${said(pick)}`, { judged: pick.judged, misses: pick.misses });
}

console.log('② the tree — every literal anchor of every suite under scripts/, against the product file it edits');
// the suites read in WORKER THREADS of this one process (one slice each: the tree's ~1 400 parses are most of the time), summed here
const SUITES = fs.readdirSync(path.join(REPO, 'scripts')).filter((n) => /^test-.*\.mjs$/.test(n) && n !== 'test-anchor-census.mjs').sort();
const N = Math.max(1, Math.min(4, typeof os.availableParallelism === 'function' ? os.availableParallelism() : os.cpus().length));
const slices = Array.from({ length: N }, (_, k) => SUITES.filter((_, i) => i % N === k));
const WORKER = "const { parentPort, workerData: d } = require('worker_threads'); import(d.mod).then((m) => parentPort.postMessage({ ok: true, r: m.treeCensus(d.repo, d.names) }), (e) => parentPort.postMessage({ ok: false, error: String((e && e.stack) || e).slice(0, 600) }));";
const parts = await Promise.all(slices.map((names) => new Promise((res) => {
  const w = new Worker(WORKER, { eval: true, workerData: { mod: pathToFileURL(path.join(REPO, 'scripts/anchor-census.mjs')).href, repo: REPO, names } });
  w.once('message', (m) => { res(m); w.terminate(); });
  w.once('error', (e) => res({ ok: false, error: String((e && e.stack) || e).slice(0, 600) }));
})));
for (const [k, m] of parts.entries()) ok(m.ok === true, `② the census's worker ${k + 1} of ${N} read its slice (${slices[k].length} suites)`, m.ok ? undefined : m.error);
let judged = 0, read = 0, msParse = 0, msWalk = 0, products = 0;
const misses = [], unread = {}, skips = [];
for (const m of parts) {
  if (!m.ok) continue;
  const r = m.r;
  judged += r.judged; read += r.read; msParse += r.msParse; msWalk += r.msWalk; products = Math.max(products, r.products); misses.push(...r.misses); skips.push(...r.skips);
  for (const [fam, u] of Object.entries(r.unread)) { const a = (unread[fam] = unread[fam] || { count: 0, suites: new Set(), examples: [] }); a.count += u.count; u.suites.forEach((x) => a.suites.add(x)); for (const e of u.examples) if (a.examples.length < 3) a.examples.push(e); }
}
misses.sort((a, b) => (a.suite < b.suite ? -1 : a.suite > b.suite ? 1 : a.line - b.line));
// THE HELD MISSES (scripts/fixtures/anchor-census-held.json): an anchor a suite keeps absent ON PURPOSE, with its reason — printed,
// never red; an entry that no longer misses is red (the list only falls)
const HELD = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/anchor-census-held.json'), 'utf8')).held;
const isHeld = (m) => HELD.find((h) => h.suite === m.suite && h.anchor === m.full);
const open = misses.filter((m) => !isHeld(m)), held = misses.filter(isHeld);
for (const m of open) ok(false, `ANCHOR (${m.product}) at ${m.suite}:${m.line} (${m.family}): ${m.anchor} — found ${m.found} times, ${m.meant} meant`);
for (const m of held) console.log(`  HELD (absent on purpose — ${isHeld(m).why}): ${m.suite}:${m.line} ${m.anchor}`);
const stale = HELD.filter((h) => !misses.some((m) => m.suite === h.suite && m.full === h.anchor));
ok(!stale.length, `② every held entry still names a miss (the held list only falls): ${HELD.length} held, ${stale.length} no longer missing`, stale);
const notRead = Object.values(unread).reduce((k, u) => k + u.count, 0);
ok(judged > 0 && open.length === 0, `② the tree: ${judged} literal anchor(s) judged in ${read} of ${SUITES.length} suites — each stands as its call means (${open.length} miss(es), each its own red above; ${held.length} held on purpose); ${notRead} call(s) it cannot read, counted below`);
console.log("  WHAT IT CANNOT READ — counted by family, never silent (the debt a suite's own edit leaves this census):");
for (const [fam, why] of Object.entries(UNREAD)) {
  const u = unread[fam];
  if (!u || !u.count) continue;
  console.log(`    ${fam}: ${u.count} call(s) in ${u.suites.size} suite(s) — ${why}; e.g. ${u.examples.map((x) => `${x.suite}:${x.line}${x.why ? ` (${x.why})` : ''}`).join(', ')}`);
}
// 主开发 r7482 (4): the guarded edits that do not apply today — a control that builds less than it says when nothing says so: LISTED,
// never red. No printed line here says the launcher's skip word: a row that led with it would count as this suite's own skip
skips.sort((a, b) => (a.suite < b.suite ? -1 : a.suite > b.suite ? 1 : a.line - b.line));
// 主开发 r7555 (a): each by its class — SILENT (it builds nothing and nothing says so: the class of the stale controls), said by the
// suite (a check of the same guard or of the copy, or the other branch: that check reads red), beside a live sibling (not stale)
const byClass = Object.fromEntries(SKIP_CLASSES.map((c) => [c, skips.filter((x) => x.class === c)]));
console.log(`  GUARDED EDITS THAT DO NOT APPLY TODAY — ${skips.length} of the ${(unread.guarded && unread.guarded.count) || 0} guarded, each by its class (listed, never red): ${byClass.silent.length} SILENT (it builds nothing and nothing says so: the class of a stale control), ${byClass.said.length} said by the suite (a check of the same guard or of the copy, or the guard's other branch: that check reads red), ${byClass['live sibling'].length} beside a live sibling (the other branch builds the copy from today's form):`);
for (const c of SKIP_CLASSES) for (const x of byClass[c]) console.log(`    NOT APPLIED, ${c.toUpperCase()} ${x.suite}:${x.line} (${x.product}, ${x.family}): ${x.anchor} — ${x.why}${x.guard ? `; the guard ${x.guard}` : ''}${x.site && x.site.name ? `; the copy kept as ${x.site.name}` : ''}`);
console.log(`  the census's own time: ${Math.round(performance.now() - t0)} ms on ${N} worker thread(s) (${read} suites read, ${products} product files in the largest slice; the parse ${msParse} ms and the walk ${msWalk} ms summed over the workers)`);
report();
