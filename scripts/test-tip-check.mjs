#!/usr/bin/env node
// test-tip-check — THE ONE CHECK BEFORE A TIP IS HANDED OVER (主开发 r15196, lane bl-tests-a). FAST: a small repository of its own (a
// census suite, a suite with pins, three product files), then this tree's texts; no suite is run and no tree but the scratch one is written.
//   ① a diff that moves nothing a check reads: clean, each check said to hold the same as at the base
//   ② a new site with no row: the suite's OWN line, ✗, with its own list; GREEN: the row moved too; a list a function of the suite fills
//     and one its imported script holds are read as the suite reads them
//   ③ the pins: a text gone from the file, a text the suite counts, an anchor that must stand once and now stands twice, a pattern — each
//     named with its suite and line; NOT named: a count still as it was meant, a text the suite took up in this same diff
//   ④ what the read-only world refuses (a write, a child, a signal, a port) leaves its check with NO reading, by name, never a ✓; nothing
//     is written
//   ⑤ the small views say what the whole tree says, scene by scene (--whole is their control)
//   ⑥ every row of TABLES names a check that stands in its suite in this tree
// Run: node scripts/test-tip-check.mjs
import { scratch } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { gitEnvFrom } from './git-env.mjs';
import { tipCheck, pageOf, TABLES } from './tip-check.mjs';
import { readOnlyWorld } from './lib/suite-slice.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const ROOT = fs.realpathSync(scratch('tip-check'));
const git = (...a) => { const r = spawnSync('git', ['-c', 'user.name=fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...a], { cwd: ROOT, env: gitEnvFrom(process.env), encoding: 'utf8' }); if (r.status !== 0) throw new Error(`git ${a[0]}: ${r.stderr}`); return r.stdout.trim(); };
const put = (rel, text) => { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };

// ── the scratch repository ──
const A = "const fs = require('fs');\nmodule.exports = { a: () => fs.readFileSync('/x') };\n// the tail of the file, as it is\n// a word nobody quotes\n";
const B = "const keep = 'a line the suite quotes';\nconst twice = 1; // counted here\nconst also = 2; // counted here\nlet anchor = 'the anchor line';\nmodule.exports = { keep, twice, also, anchor };\n";
const LIB = "import fs from 'node:fs';\nexport const ROWS = { 'src/a.js': 1 };\nexport const listed = (dir) => fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort();\nexport const neverAsked = () => { throw new Error('not cut'); };\n";
const CENSUS = [
  "import fs from 'node:fs';", "import path from 'node:path';", "import { spawn } from 'node:child_process';", "import { ROWS, listed } from './lib/fx-rows.mjs';",
  "const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');",
  "let pass = 0; const ok = (c, name, d) => { if (c) { pass++; console.log('  ✓ ' + name); } else console.error('  ✗ ' + name + ' — ' + JSON.stringify(d)); };",
  "const section = async (fn) => { await fn(); };",
  "spawn('never-started-by-the-slice');",
  "await section(async () => {",
  "  const found = {}; const bad = [];",
  "  const take = (f) => { const n = fs.readFileSync(path.join(REPO, 'src', f), 'utf8').split('readFileSync(').length - 1; if (n) found['src/' + f] = n; };",
  "  for (const f of listed(path.join(REPO, 'src'))) take(f);",
  "  for (const [f, n] of Object.entries(found)) if (ROWS[f] !== n) bad.push(f + ': ' + n + ' site(s), its row says ' + (ROWS[f] || 0));",
  "  ok(bad.length === 0, 'FX every reading site has a row', bad);",
  "});",
  "ok(fs.existsSync(path.join(REPO, 'src')) && spawn('x') === 0, 'FX a check that starts a child');",
  "ok(fs.writeFileSync(path.join(REPO, 'planted.txt'), 'x') === undefined, 'FX a check that writes');",
  "ok(process.kill(1, 0) === true, 'FX a check that signals');", ''].join('\n');
const PINS = [
  "import fs from 'node:fs';", "const src = fs.readFileSync(new URL('../src/b.js', import.meta.url), 'utf8');", "const anchored = (t, a, b) => t.replace(a, b);", "const ok = (c) => c;",
  "ok(src.includes(\"const keep = 'a line the suite quotes';\"));",
  "ok(src.split('// counted here').length - 1 === 2);",
  "ok(src.split('// counted here').length >= 2);",
  "anchored(src, \"let anchor = 'the anchor line';\", 'x');",
  "ok(/module\\.exports = \\{ keep, twice/.test(src));",
  "const A = 'src/a.js', U = 'src/u.js'; ok(A && '// the tail of the file, as it is');",
  "ok(U && '// a usual line, wherever');",
  "const Y = 'src/y.js', Z = 'scripts/fixtures/y-release.txt'; ok(Y && Z && '// a line of the release, kept');", ''].join('\n');
git('init', '-q'); put('src/y.js', '// a line of the release, kept\nmodule.exports = 0;\n'); put('scripts/fixtures/y-release.txt', 'nothing kept yet\n'); put('src/a.js', A); put('src/b.js', B); put('src/c.js', "module.exports = 1;\n"); for (const x of ['u', 'v', 'w', 'x']) put(`src/${x}.js`, '// a usual line, wherever\nmodule.exports = 0;\n'); put('scripts/lib/fx-rows.mjs', LIB); put('scripts/test-fx-census.mjs', CENSUS); put('scripts/test-fx-pins.mjs', PINS);
git('add', '-A'); git('commit', '-qm', 'base'); const BASE = git('rev-parse', 'HEAD');
const T = [['test-fx-census', /^src\//, ['FX every reading site has a row']]];
const scene = async (edits, tables = T) => {
  for (const [rel, text] of Object.entries(edits)) put(rel, text);
  const small = await tipCheck({ root: ROOT, base: BASE, tables }), whole = await tipCheck({ root: ROOT, base: BASE, tables, whole: true });
  git('checkout', '-q', '--', '.');
  return { small, whole, said: small.tables.map((x) => x.said).join(), wsaid: whole.tables.map((x) => x.said).join(), pins: small.pins.finds.map((p) => `${p.suite}:${p.line} ${p.was}→${p.now}`) };
};

console.log('① a diff that moves nothing a check reads');
const still = await scene({ 'src/a.js': A.replace('a word nobody quotes', 'another word') });
ok(still.said === '=' && still.pins.length === 0 && /CLEAN/.test(pageOf(still.small)), `① a comment's words change: the check holds the same over the changed file as at the base (${still.said}), no pin, the page says CLEAN`, still.small);

console.log('② a table\'s row that did not move with the code');
const site = await scene({ 'src/a.js': A.replace("fs.readFileSync('/x')", "fs.readFileSync('/x') + fs.readFileSync('/y')") });
ok(site.said === '✗' && site.small.tables[0].line.includes('src/a.js: 2 site(s), its row says 1') && pageOf(site.small).includes('test-fx-census ✗ FX every reading site has a row'), `② a second site: the suite's own line, red, with its own list — ${site.small.tables[0].line}`, site.small.tables);
const moved = await scene({ 'src/a.js': A.replace("fs.readFileSync('/x')", "fs.readFileSync('/x') + fs.readFileSync('/y')"), 'scripts/lib/fx-rows.mjs': LIB.replace("'src/a.js': 1", "'src/a.js': 2") });
ok(moved.said === '✓', `② GREEN: the row in the suite's own imported script moved with it (${moved.said})`, moved.small.tables);
const other = await scene({ 'src/c.js': "require('fs').readFileSync('/z');\nmodule.exports = 1;\n" });
ok(other.said === '✗' && other.small.tables[0].line.includes('src/c.js: 1 site(s), its row says 0'), `② a file with no row at all is named: ${other.small.tables[0].line}`, other.small.tables);

console.log('③ the pins a suite holds of a changed file');
const line = (t) => PINS.split('\n').findIndex((l) => l.includes(t)) + 1, at = (t, n, m) => `scripts/test-fx-pins.mjs:${line(t)} ${n}→${m}`;
const gone = await scene({ 'src/b.js': B.replace('a line the suite quotes', 'another line') });
ok(gone.pins.join() === at('includes(', 1, 0), `③ a quoted line gone from its file is named with the suite and the line: ${gone.pins.join(', ')}`, gone.pins);
const counted = await scene({ 'src/b.js': `${B}const third = 3; // counted here\n` });
ok(counted.pins.join() === at('- 1 === 2', 2, 3), `③ a text counted against a number is named when the number no longer holds; the count that asks for «at least» still stands and is not: ${counted.pins.join(', ')}`, counted.pins);
const doubled = await scene({ 'src/b.js': `${B}let anchor = 'the anchor line';\n` });
ok(doubled.pins.join() === at('anchored(src', 1, 2), `③ an anchor that must stand once and now stands twice is named: ${doubled.pins.join(', ')}`, doubled.pins);
const pattern = await scene({ 'src/b.js': B.replace('{ keep, twice,', '{ twice, keep,') });
ok(pattern.pins.join() === at('module\\.exports', 1, 0), `③ a pattern that finds nothing now is named: ${pattern.pins.join(', ')}`, pattern.pins);
const taken = await scene({ 'src/b.js': B.replace('a line the suite quotes', 'another line'), 'scripts/test-fx-pins.mjs': PINS.replace("ok(src.includes(\"const keep = 'a line the suite quotes';\"));", "ok(src.replace('another line', \"= 'a line the suite quotes';\") !== src);") });
ok(taken.pins.length === 0, `③ a text the suite took up in this same diff (a red copy of the line it replaces) is no pin (${taken.pins.length})`, taken.pins);

const wide = await scene({ 'src/a.js': A.replace('// the tail of the file, as it is', '// the tail') });
ok(wide.pins.join() === at('the tail of', 1, 0), `③ a text of this file alone, held by the same suite, is named: ${wide.pins.join(', ')}`, wide.pins);
const spread = await scene({ 'src/u.js': 'module.exports = 0;\n' });
ok(spread.pins.length === 0, `③ a text that stands in three other files is a way of writing, no pin of this one (${spread.pins.length})`, spread.pins);
const dropped = await scene({ 'src/y.js': 'module.exports = 0;\n' }), kept = await scene({ 'src/y.js': 'module.exports = 0;\n', 'scripts/fixtures/y-release.txt': '// a line of the release, kept\n' });
ok(dropped.pins.join() === at('a line of the release', 1, 0) && kept.pins.length === 0, `③ a text the diff moves into a frozen copy the suite names (scripts/fixtures/) is held of that copy, no pin (${kept.pins.length}); dropped from both it is named: ${dropped.pins.join(', ')}`, { kept: kept.pins, dropped: dropped.pins });

console.log('④ what the read-only world refuses is no reading');
const before = JSON.stringify(fs.readdirSync(ROOT).sort());
const page = pageOf((await scene({ 'src/a.js': `${A}// more\n` }, [['test-fx-census', /^src\//, ['FX a check that writes']]])).small);
const w = readOnlyWorld(ROOT), R = await w.read('scripts/test-fx-census.mjs', ['FX a check that starts a child', 'FX a check that writes', 'FX a check that signals', 'FX no check says this']);
ok(/NOT READ:\n  test-fx-census «FX a check that writes»: it asks for what the read-only world refuses/.test(page) && R.every((x) => x.said === null) && /spawn/.test(R[0].why) && /writeFileSync/.test(R[1].why) && /process\.kill/.test(R[2].why) && /no check of the suite says/.test(R[3].why),
  `④ a check that starts a child, writes, signals, or does not stand has NO reading, by name: ${R.map((x) => x.why.slice(0, 90)).join(' | ')}`, R);
ok(JSON.stringify(fs.readdirSync(ROOT).sort()) === before && git('status', '--porcelain') === '', '④ nothing was written: the folder and the repository are as they were');

console.log('⑤ the small views against the whole tree');
const S = { still, site, moved, other, gone, counted }, green = (x) => x.replace(/=/g, '✓');
ok(Object.values(S).every((x) => green(x.said) === green(x.wsaid)), `⑤ the same verdict on every scene: ${Object.entries(S).map(([k, x]) => `${k} ${x.said}/${x.wsaid}`).join(', ')}`);

console.log('⑥ the table over this tree');
const by = new Map(); for (const [s, , words] of TABLES) by.set(s, [...(by.get(s) || []), ...words.map((x) => x.replace(/^\?/, ''))]);
const textOf = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), row = textOf('scripts/ci.mjs').split('\n').find((l) => l.includes("name: 'test-tip-check'")) || '';
const lost = [...by].flatMap(([s, words]) => { const t = textOf(`scripts/${s}.mjs`).replace(/\\(['"`])/g, '$1'); return words.filter((x) => !t.includes(x)).map((x) => `${s} «${x}»`); });
ok(TABLES.length >= 30 && lost.length === 0, `⑥ every one of the ${[...by.values()].flat().length} checks of the table stands in its suite (${by.size} suites) — a check that is reworded moves its words in TABLES`, lost);
ok([...by.keys()].every((s) => row.includes(`'scripts/${s}.mjs'`)), '⑥ the gate row of this suite reads every suite of the table: a reworded check brings this suite into that tip\'s gate', [...by.keys()].filter((s) => !row.includes(`'scripts/${s}.mjs'`)));

report();
