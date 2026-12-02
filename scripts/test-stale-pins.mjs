#!/usr/bin/env node
// test-stale-pins — THE STALE-PIN SCAN IN THE TREE (主开发 r7353 / r7630, lane bl-ci, road (b)): scripts/stale-pins.mjs, a straight
// port of the scan every lane ran from outside the tree. Fast, git only: the suite builds its OWN scratch repository under its own
// scratch folder (git plumbing, no hook, no network; removed after) — no repository and no nested git folder is committed.
//   ① the port's PURE readers as the old tool read: regex chunks, escapes, Python's int / strip / code-point cut, the tokenizer
//   ② one range that holds every class: GONE (a line, and a regex over it), MOVED, GENERIC, KEPT, a multi-line pin judged whole,
//      text added and rewritten INSIDE the range (every commit walked) — the whole output, line by line, and its exit code
//      CONTROLS: a range that only adds names nothing (0); the kept pin without its mark is a finding
//   ③ the command line: its usage and refusal roads, each its exit code 2 and its words; --help
//   ④ THE ONE CHANGE (r7630): a script that pins ANOTHER script's text — the witness made at run time, two commits: suite A's regex
//      over a line of suite B, B's line wrapped — SCRIPT · GONE; a line moved to another script (MOVED), a common line (GENERIC), a
//      fixture's row, a bare kept mark (no reason: keeps nothing), a kept mark with its reason; B's own literal of its old line is never
//      judged against B. RED: the product-only list (the port's) names nothing.
//   ⑤ THE MEMORY LAW (主开发 r7739, the kit's cost probe died ENOBUFS over a train): each distinct version read once, in bounded
//      reads — the same lines whatever the read size; a range past the bound refused BY NAME (exit 2), never a child's buffer error.
import './scratch.mjs';   // FIRST: its re-home at import (a suite's HOME, never the person's)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scratchDir } from './scratch.mjs';
import { gitEnvFrom } from './git-env.mjs';
import { checker } from './lib/check.mjs';
import * as SP from './stale-pins.mjs';

const { ok, report } = checker();
const HERE = path.dirname(fileURLToPath(import.meta.url));
const TOOL = path.join(HERE, 'stale-pins.mjs');
const ROOT = scratchDir('stale-pins');
const ID = { GIT_AUTHOR_NAME: 'stale pins', GIT_AUTHOR_EMAIL: 'pins@test.local', GIT_COMMITTER_NAME: 'stale pins', GIT_COMMITTER_EMAIL: 'pins@test.local', GIT_AUTHOR_DATE: '2026-01-01T00:00:00Z', GIT_COMMITTER_DATE: '2026-01-01T00:00:00Z' };
const ENV = { ...gitEnvFrom(process.env), ...ID };

/** a scratch repository of the suite's own: files written, then committed by plumbing (no hook runs) */
function repoAt(name) {
  const dir = path.join(ROOT, name);
  fs.mkdirSync(dir, { recursive: true });
  const G = (args) => { const r = spawnSync('git', ['-C', dir, ...args], { encoding: 'utf8', env: ENV }); if (r.status !== 0) throw new Error(`git ${args[0]}: ${r.stderr}`); return r.stdout.trim(); };
  G(['init', '-q']);
  let head = null;
  const put = (files) => { for (const [rel, text] of Object.entries(files)) { const p = path.join(dir, rel); if (text === null) { fs.rmSync(p, { force: true }); continue; } fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); } };
  const commit = (files, msg) => { put(files); G(['add', '-A']); const tree = G(['write-tree']); head = G(['commit-tree', tree, ...(head ? ['-p', head] : []), '-m', msg]); G(['update-ref', 'HEAD', head]); return head; };
  return { dir, commit };
}
const runIn = (dir, argv, lanes = ROOT, extra = {}) => { const out = [], err = []; const code = SP.main(argv, { cwd: dir, lanes, out: (s) => out.push(s), err: (s) => err.push(s), ...extra }); return { code, out, err }; };

try {
  console.log('① the PURE readers, as the old tool read');
  ok(JSON.stringify(SP.regexChunks('computeTheAlphaValue\\(41\\) \\+ 1')) === JSON.stringify(['computeTheAlphaValue(41) + 1']), 'a regex source read as its fixed text: an escaped metacharacter is its own text');
  ok(JSON.stringify(SP.regexChunks('ab\\sc[0-9]+de{2}f(?:gh|ij)k.l')) === JSON.stringify(['ab', 'c', 'd', 'f', 'gh', 'ij', 'k', 'l']), 'a class, an escape class, a quantifier (its character not fixed), a group and an alternation each end a chunk');
  ok(SP.jsUnescape('\\x41\\u0042\\u{43}\\n\\q') === 'ABC\nq' && SP.jsUnescape('\\u{41') === 'u{41', 'escapes: \\x, \\u, \\u{…}, \\n, any other letter itself — and the one difference said: \\u{ with no brace reads as u (the old tool looped)');
  ok(SP.pyInt(' 1f ', 16) === 31 && SP.pyInt('0x1f', 16) === 31 && SP.pyInt('1_f', 16) === 31 && SP.pyInt('1g', 16) === null && SP.pyInt('16', 10) === 16 && SP.pyInt('', 10) === null,
    'Python\'s int(): surrounding spaces, a 0x prefix (base 16), underscores between digits; a stray letter or nothing is no number');
  ok(SP.pyStrip('\x1c abc \x85') === 'abc' && SP.cpLen('a😀b') === 3 && SP.cpCut('a😀bc', 2) === 'a😀', 'Python\'s strip and a code-point measure and cut (never a split pair)');
  const lit = SP.literals("const a = 'x' / 2; const r = /y\\/z/g; const t = `p${q}r`; // 'not this'\n/* 'nor this' */ return /w/;");
  ok(JSON.stringify(lit.map(([, k, raw]) => [k, raw])) === JSON.stringify([['str', 'x'], ['re', 'y\\/z'], ['tpl', 'p'], ['tpl', 'r'], ['re', 'w']]),
    'the tokenizer: a division after a value is no regex; a regex after an operator or `return` is; a template in pieces; comments skipped', lit);

  console.log('② one range that holds every class');
  const A0 = ['const alphaSetting = computeTheAlphaValue(41) + 1;', 'function movedHelperThing(arg) { return arg * 2; }', "const sharedBoiler = require('node:fs-shared-helper');",
    'const keptOldLine = theOldWayOfDoingIt();', 'const firstOfTwo = 1;', 'const secondOfTwo = 2;', 'module.exports = {};', ''].join('\n');
  const PINNER = ["const PIN_GONE = 'const alphaSetting = computeTheAlphaValue(41) + 1;';", 'const PIN_RE = /computeTheAlphaValue\\(41\\) \\+ 1/;',
    "const PIN_MOVE = 'function movedHelperThing(arg) { return arg * 2; }';", 'const PIN_GEN = "const sharedBoiler = require(\'node:fs-shared-helper\');";',
    "const PIN_KEPT = 'const keptOldLine = theOldWayOfDoingIt();'; // " + SP.KEEP_MARK + ' — a deliberate absence check',
    'const PIN_MULTI = `const firstOfTwo = 1;', 'const secondOfTwo = 2;`;', "const PIN_MID = 'const midRangeValue = buildTheMiddle(7);';", ''].join('\n');
  const R = repoAt('classes');
  const c0 = R.commit({ 'src/a.js': A0, 'src/b.js': '// b\n', 'src/c.js': "const sharedBoiler = require('node:fs-shared-helper');\n",
    'scripts/ci.mjs': "export const SUITES = [\n  { name: 'test-pinner', tier: 'fast', why: 'x' },\n];\n", 'scripts/test-pinner.mjs': PINNER }, 'base');
  const c1 = R.commit({ 'src/a.js': A0 + 'const midRangeValue = buildTheMiddle(7);\n' }, 'the range adds a line');
  const c2 = R.commit({ 'src/a.js': ['const firstOfTwo = 1;', 'const betweenThem = 0;', 'const secondOfTwo = 2;', 'module.exports = {};', 'const midRangeValue = buildTheMiddle(8);', ''].join('\n'),
    'src/b.js': '// b\nfunction movedHelperThing(arg) { return arg * 2; }\n' }, 'the range removes, moves and rewrites');
  const run = runIn(R.dir, [c0, c2]);
  const s = (x) => x.slice(0, 9);
  const WANT = [
    `stale-pins ${s(c0)}..${s(c2)}: 2 product file(s) touched, 2 commit(s) walked, 2 scripts/ files read, 5 finding(s) + 1 generic + 1 kept`,
    '— FINDINGS (GONE / MOVED)',
    'scripts/test-pinner.mjs:1 [fast] GONE ⇐ src/a.js: «const alphaSetting = computeTheAlphaValue(41) + 1;»', "    const PIN_GONE = 'const alphaSetting = computeTheAlphaValue(41) + 1;';",
    'scripts/test-pinner.mjs:2 [fast] GONE ⇐ src/a.js: «computeTheAlphaValue(41) + 1»', '    const PIN_RE = /computeTheAlphaValue\\(41\\) \\+ 1/;',
    'scripts/test-pinner.mjs:3 [fast] MOVED ⇐ src/a.js: «function movedHelperThing(arg) { return arg * 2; }» — now in src/b.js', "    const PIN_MOVE = 'function movedHelperThing(arg) { return arg * 2; }';",
    'scripts/test-pinner.mjs:6 [fast] GONE ⇐ src/a.js: «const firstOfTwo = 1;\\nconst secondOfTwo = 2;»', '    const PIN_MULTI = `const firstOfTwo = 1;',
    'scripts/test-pinner.mjs:8 [fast] GONE ⇐ src/a.js: «const midRangeValue = buildTheMiddle(7);»', "    const PIN_MID = 'const midRangeValue = buildTheMiddle(7);';",
    '— GENERIC (common text — fails only with --strict)',
    'scripts/test-pinner.mjs:4 [fast] GENERIC ⇐ src/a.js: «const sharedBoiler = require(\'node:fs-shared-helper\');» — 1 other product file(s) held it at BASE too',
    '    const PIN_GEN = "const sharedBoiler = require(\'node:fs-shared-helper\');";',
    '— KEPT (marked «stale-pins: kept» with its reason)',
    'scripts/test-pinner.mjs:5 [fast] GONE ⇐ src/a.js: «const keptOldLine = theOldWayOfDoingIt();»', `    const PIN_KEPT = 'const keptOldLine = theOldWayOfDoingIt();'; // ${SP.KEEP_MARK} — a deliberate absence check`,
  ];
  const diffAt = WANT.findIndex((w, k) => run.out[k] !== w);
  ok(run.code === 1 && diffAt === -1 && run.out.length === WANT.length + 1 && /^Each finding names text the range removed from the product/.test(run.out[WANT.length]),
    'every class in one range, line by line: GONE (a line and a regex over it), MOVED (now in another product file), a multi-line pin judged whole, text added and rewritten INSIDE the range (2 commits walked), GENERIC apart, KEPT apart — exit 1',
    { diffAt, got: run.out[diffAt], want: WANT[diffAt], code: run.code });
  ok(runIn(R.dir, ['--min', '60', c0, c2]).out[0].endsWith('0 finding(s)'), '--min 60 judges none of these shorter texts');
  const G = repoAt('generic');
  const SHARED = "const sharedBoilerTwo = require('node:fs-other-helper');";
  const g0 = G.commit({ 'src/a.js': SHARED + '\nmodule.exports = 1;\n', 'src/c.js': SHARED + '\n', 'scripts/test-p2.mjs': 'const PIN = "' + SHARED + '";\n' }, 'generic: before');
  const g1 = G.commit({ 'src/a.js': 'module.exports = 1;\n' }, 'generic: the common line leaves one file');
  const gen = runIn(G.dir, [g0, g1]), genStrict = runIn(G.dir, ['--strict', g0, g1]);
  ok(gen.code === 0 && gen.out[0].endsWith('0 finding(s) + 1 generic') && genStrict.code === 1, 'a range whose only finding is GENERIC: exit 0 — and 1 with --strict', { gen: gen.out[0], strict: genStrict.code });
  const adds = runIn(R.dir, [c0, c1]);
  ok(adds.code === 0 && adds.out.length === 1 && adds.out[0] === `stale-pins ${s(c0)}..${s(c1)}: 1 product file(s) touched, 2 scripts/ files read, 0 finding(s)`,
    'CONTROL: a range that only ADDS to the product names nothing — exit 0', adds);
  const c3 = R.commit({ 'scripts/test-pinner.mjs': PINNER.replace(' // ' + SP.KEEP_MARK + ' — a deliberate absence check', '') }, 'the mark taken off');
  const bare = runIn(R.dir, [c0, c3]);
  ok(bare.code === 1 && bare.out[0].endsWith('6 finding(s) + 1 generic') && bare.out.some((l) => l.startsWith('scripts/test-pinner.mjs:5 [fast] GONE')),
    'CONTROL: the same kept pin WITHOUT its mark is a finding (6, no kept group)', bare.out[0]);

  console.log('④ THE ONE CHANGE: a script that pins another script\'s text');
  const W = repoAt('witness');
  const CI_ROWS = "export const SUITES = [\n  { name: 'test-a', tier: 'fast', why: 'x' },\n];\n";
  const A = ["const RE = /fetchTheThing\\(alpha, beta\\) === 'expected-value'/;", "const MOVED_PIN = 'function scriptHelperThatMoves(x) { return x + 1; }';",
    "const GEN_PIN = 'const sharedCommonLineHere = makeIt(1);';", "const ROW_PIN = 'a fixture row that a suite pins by name';",
    "const BARE_PIN = 'const removedWithoutReason = makeTheOldThing(3);'; // " + SP.KEEP_MARK,
    "const KEPT_PIN = 'const removedWithReason = makeTheOldThing(4);'; // " + SP.KEEP_MARK + ' — the old form is checked absent', ''].join('\n');
  const B1 = ["ok(fetchTheThing(alpha, beta) === 'expected-value', 'the leg');", 'function scriptHelperThatMoves(x) { return x + 1; }', 'const sharedCommonLineHere = makeIt(1);',
    'const removedWithoutReason = makeTheOldThing(3);', 'const removedWithReason = makeTheOldThing(4);', ''].join('\n');
  const B2 = ["ok(guard(fetchTheThing(alpha, beta)) === 'expected-value', 'the leg');", "const SELF = 'ok(fetchTheThing(alpha, beta) === \\'expected-value\\'';", ''].join('\n');
  const w0 = W.commit({ 'scripts/ci.mjs': CI_ROWS, 'scripts/test-a.mjs': A, 'scripts/test-b.mjs': B1, 'scripts/test-d.mjs': 'const sharedCommonLineHere = makeIt(1);\n',
    'scripts/fixtures/rows.txt': 'a fixture row that a suite pins by name\nanother row\n', 'src/z.js': '// the product, untouched\n' }, 'the witness: before');
  const w1 = W.commit({ 'scripts/test-b.mjs': B2, 'scripts/test-c.mjs': 'function scriptHelperThatMoves(x) { return x + 1; }\n', 'scripts/fixtures/rows.txt': 'another row\n' }, 'the witness: B wrapped');
  const wit = runIn(W.dir, [w0, w1]);
  const WANT4 = [
    `stale-pins ${s(w0)}..${s(w1)}: 0 product file(s) touched, 2 scripts/ file(s) touched, 5 scripts/ files read, 0 finding(s) + 4 script + 1 generic + 1 kept`,
    '— SCRIPT (text another script held — GONE / MOVED)',
    "scripts/test-a.mjs:1 [fast] SCRIPT · GONE ⇐ scripts/test-b.mjs: «fetchTheThing(alpha, beta) === 'expected-value'»", "    const RE = /fetchTheThing\\(alpha, beta\\) === 'expected-value'/;",
    'scripts/test-a.mjs:2 [fast] SCRIPT · MOVED ⇐ scripts/test-b.mjs: «function scriptHelperThatMoves(x) { return x + 1; }» — now in scripts/test-c.mjs', "    const MOVED_PIN = 'function scriptHelperThatMoves(x) { return x + 1; }';",
    'scripts/test-a.mjs:4 [fast] SCRIPT · GONE ⇐ scripts/fixtures/rows.txt: «a fixture row that a suite pins by name»', "    const ROW_PIN = 'a fixture row that a suite pins by name';",
    `scripts/test-a.mjs:5 [fast] SCRIPT · GONE ⇐ scripts/test-b.mjs: «const removedWithoutReason = makeTheOldThing(3);» — its «${SP.KEEP_MARK}» mark gives no reason, so it keeps nothing: write why in the same comment`,
    `    const BARE_PIN = 'const removedWithoutReason = makeTheOldThing(3);'; // ${SP.KEEP_MARK}`,
    '— GENERIC (common text — fails only with --strict)',
    'scripts/test-a.mjs:3 [fast] SCRIPT · GENERIC ⇐ scripts/test-b.mjs: «const sharedCommonLineHere = makeIt(1);» — 1 other scripts/ file(s) held it at BASE too', "    const GEN_PIN = 'const sharedCommonLineHere = makeIt(1);';",
    '— KEPT (marked «stale-pins: kept» with its reason)',
    'scripts/test-a.mjs:6 [fast] SCRIPT · GONE ⇐ scripts/test-b.mjs: «const removedWithReason = makeTheOldThing(4);»', `    const KEPT_PIN = 'const removedWithReason = makeTheOldThing(4);'; // ${SP.KEEP_MARK} — the old form is checked absent`,
  ];
  const at4 = WANT4.findIndex((w, k) => wit.out[k] !== w);
  ok(wit.code === 1 && at4 === -1 && wit.out.length === WANT4.length + 1 && /from another script/.test(wit.out[WANT4.length]),
    'THE WITNESS (two commits made here): suite A\'s regex over suite B\'s wrapped line is SCRIPT · GONE; a line moved to another script SCRIPT · MOVED; a fixture\'s row SCRIPT · GONE; a bare kept mark keeps nothing (said); a common line GENERIC apart; a mark with its reason KEPT — exit 1',
    { at4, got: wit.out[at4], want: WANT4[at4], code: wit.code });
  const OLD_LINE = "ok(fetchTheThing(alpha, beta) === 'expected-value'";
  const selfForms = SP.literals(B2).flatMap(([, k, raw]) => SP.forms(k, raw));
  ok(B1.includes(OLD_LINE) && !B2.includes(OLD_LINE) && selfForms.includes(OLD_LINE) && !wit.out.some((l) => l.startsWith('scripts/test-b.mjs:')),
    'NEVER AGAINST ITS OWN FILE: suite B\'s own literal of its removed line (held at BASE, gone at TIP — a finding by the rule) is not a row: B is the self-reading census\'s subject');
  const prodOnly = SP.scan({ repo: W.dir, base: w0, tip: w1, holders: SP.PRODUCT });
  ok(prodOnly.code === 0 && prodOnly.lines.length === 1 && prodOnly.lines[0] === `stale-pins ${s(w0)}..${s(w1)}: 0 product file(s) touched, 5 scripts/ files read, 0 finding(s)`,
    'RED CONTROL (the product-only list, the port\'s): the same range names NOTHING — exit 0', prodOnly.lines);
  const KM = SP.KEEP_MARK;
  ok(SP.keptOf('x(); // ' + KM).reason === false && SP.keptOf(`/* ${KM} — this script's own snippet */`).reason === true && SP.keptOf('// the old form, checked absent — ' + KM).reason === true && SP.keptOf('x();').marked === false
    && SP.keptOf(`x(); // ${KM} ${KM}`).reason === false && SP.keptOf(`x(); // src/* — ${KM}`).reason === true && SP.keptOf(`x(); /* ${KM} */ runTheRest();`).reason === false
    && SP.keptOf(`ok(c, 'the old line gone — ${KM}'), runTheRest();`).reason === true,
    'the kept mark\'s reason is read in its own comment, before or after it (a `//` comment to the line\'s end); two marks are no reason; code after a closed comment is none; a mark in a leg\'s name reads its own literal');

  console.log('⑤ THE MEMORY LAW: each distinct version read once, in bounded reads; a range past the bound refused by name');
  const oneByOne = SP.scan({ repo: R.dir, base: c0, tip: c3, batchBytes: 1 }), allAtOnce = SP.scan({ repo: R.dir, base: c0, tip: c3 });
  ok(JSON.stringify(oneByOne.lines) === JSON.stringify(allAtOnce.lines) && oneByOne.code === allAtOnce.code && allAtOnce.stats.distinct < allAtOnce.stats.versions && allAtOnce.stats.bytes < SP.MEMORY_BOUND_BYTES,
    `the same lines whether each distinct version is its own read or one read holds them all — ${allAtOnce.stats.versions} versions held as ${allAtOnce.stats.distinct} distinct objects, ${allAtOnce.stats.bytes} bytes of git's answers`, allAtOnce.stats);
  const named = (r) => r.code === 2 && r.out.length === 0 && /^stale-pins: the range is past the scan's memory bound \(/.test(r.err[0] || '') && !/ENOBUFS/.test(r.err.join(' '));
  const child = runIn(R.dir, [c0, c3], ROOT, { memoryBound: 16 }), held = runIn(R.dir, [c0, c3], ROOT, { memoryBound: 2048 });
  ok(named(child) && named(held), 'a range past the bound is refused BY NAME with exit 2 — when a git answer passes it (a 16-byte bound) and when the answers held pass it (2 KiB) — never a child\'s buffer error', { child: child.err, held: held.err });
  ok(runIn(R.dir, [c0, c3]).code === 1, 'CONTROL: the default bound (1 GiB) judges the same range (its findings, exit 1)');

  console.log('③ the command line');
  const cli = (argv, cwd) => spawnSync(process.execPath, [TOOL, ...argv], { cwd, encoding: 'utf8', env: gitEnvFrom(process.env) });
  const plain = path.join(ROOT, 'not-a-repo');
  fs.mkdirSync(plain, { recursive: true });
  const roads = [
    [['--min', '4', 'a', 'b'], plain, 'stale-pins: --min is at least 8'],
    [['--min', 'x', 'a', 'b'], plain, 'stale-pins: --min takes a number'],
    [['--zz', 'a', 'b'], plain, 'stale-pins: unknown option --zz (see --help)'],
    [['a'], plain, 'stale-pins: usage: stale-pins.mjs [--repo DIR] [--min N] [--strict] BASE TIP'],
    [['a', 'b'], plain, 'stale-pins: not inside a git repository (use --repo)'],
    [['--repo', R.dir, c0, c2], plain, `stale-pins: ${fs.realpathSync(R.dir)} is not under ${SP.LANES} — this tool reads the lanes repository only`],
  ].map(([argv, cwd, want]) => { const r = cli(argv, cwd); return { argv: argv.join(' '), status: r.status, said: (r.stderr || '').trim(), want, out: r.stdout }; });
  const wrong = roads.filter((r) => r.status !== 2 || r.said !== r.want || r.out !== '');
  ok(!wrong.length, `every usage and refusal road ends 2 with its own words, nothing on stdout (${roads.length}: --min under 8, --min not a number, an unknown option, one revision, no repository, a repository outside the lanes root)`, wrong);
  const help = cli(['--help'], plain);
  ok(help.status === 0 && help.stdout.startsWith('stale-pins — before you line') && help.stdout.includes('usage: stale-pins.mjs'), '--help prints the tool\'s own words (exit 0)');
} finally {
  fs.rmSync(ROOT, { recursive: true, force: true });
}
report();
