#!/usr/bin/env node
// test-stale-pins — THE STALE-PIN SCAN IN THE TREE (主开发 r7353 / r7630, lane bl-ci, road (b)): scripts/stale-pins.mjs, a straight
// port of the scan every lane ran from outside the tree. Fast, git only: the suite builds its OWN scratch repository under its own
// scratch folder (git plumbing, no hook, no network; removed after) — no repository and no nested git folder is committed.
//   ① the port's PURE readers as the old tool read: regex chunks, escapes, Python's int / strip / code-point cut, the tokenizer
//   ② one range that holds every class: GONE (a line, and a regex over it), MOVED, GENERIC, KEPT, a multi-line pin judged whole,
//      text added and rewritten INSIDE the range (every commit walked) — the whole output, line by line, and its exit code
//      CONTROLS: a range that only adds names nothing (0); the kept pin without its mark is a finding
//   ③ the command line: its usage and refusal roads, each its exit code 2 and its words; --help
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
const runIn = (dir, argv, lanes = ROOT) => { const out = [], err = []; const code = SP.main(argv, { cwd: dir, lanes, out: (s) => out.push(s), err: (s) => err.push(s) }); return { code, out, err }; };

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
    '— KEPT (marked «stale-pins: kept»)',
    'scripts/test-pinner.mjs:5 [fast] GONE ⇐ src/a.js: «const keptOldLine = theOldWayOfDoingIt();»', `    const PIN_KEPT = 'const keptOldLine = theOldWayOfDoingIt();'; // ${SP.KEEP_MARK} — a deliberate absence check`,
  ];
  const diffAt = WANT.findIndex((w, k) => run.out[k] !== w);
  ok(run.code === 1 && diffAt === -1 && run.out.length === WANT.length + 1 && /^Each finding names text the range removed from the product/.test(run.out[WANT.length]),
    'every class in one range, line by line: GONE (a line and a regex over it), MOVED (now in another product file), a multi-line pin judged whole, text added and rewritten INSIDE the range (2 commits walked), GENERIC apart, KEPT apart — exit 1',
    { diffAt, got: run.out[diffAt], want: WANT[diffAt], code: run.code });
  ok(runIn(R.dir, ['--strict', c0, c2]).code === 1 && runIn(R.dir, ['--min', '60', c0, c2]).out[0].endsWith('0 finding(s)'), '--strict fails on a generic too; --min 60 judges none of these shorter texts');
  const adds = runIn(R.dir, [c0, c1]);
  ok(adds.code === 0 && adds.out.length === 1 && adds.out[0] === `stale-pins ${s(c0)}..${s(c1)}: 1 product file(s) touched, 2 scripts/ files read, 0 finding(s)`,
    'CONTROL: a range that only ADDS to the product names nothing — exit 0', adds);
  const c3 = R.commit({ 'scripts/test-pinner.mjs': PINNER.replace(' // ' + SP.KEEP_MARK + ' — a deliberate absence check', '') }, 'the mark taken off');
  const bare = runIn(R.dir, [c0, c3]);
  ok(bare.code === 1 && bare.out[0].endsWith('6 finding(s) + 1 generic') && bare.out.some((l) => l.startsWith('scripts/test-pinner.mjs:5 [fast] GONE')),
    'CONTROL: the same kept pin WITHOUT its mark is a finding (6, no kept group)', bare.out[0]);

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
