#!/usr/bin/env node
// test-tip-check — THE ONE CHECK BEFORE A TIP IS HANDED OVER (主开发 r15196, lane bl-tests-a). FAST: a small repository of its own (a
// census suite, a suite with pins, three product files), then this tree's texts; no suite is run and no tree but the scratch one is written.
//   ① a diff that moves nothing a check reads: clean, each check said to hold the same as at the base
//   ② a new site with no row: the suite's OWN line, ✗, with its own list; GREEN: the row moved too; a list a function of the suite fills
//     and one its imported script holds are read as the suite reads them
//   ③ the pins: a text gone from the file, a text the suite counts, an anchor that must stand once and now stands twice, a pattern — each
//     named with its suite and line; NOT named: a count still as it was meant, a text the suite took up in this same diff, one
//     an edit puts in, a file's name, a branch of a pattern
//   ④ what the read-only world refuses (a write, a child, a signal, a port) leaves its check with NO reading, by name, never a ✓; nothing
//     is written; and a page with one is not CLEAN
//   ⑤ the small views say what the whole tree says, scene by scene (--whole is their control)
//   ⑥ every row of TABLES names a check that stands in its suite in this tree
//   ⑦ A CUT READING IS NOT CLEAN (r15312): at the time bound the page never says CLEAN, its LAST line says NOT READ with the count and the
//     first names, and the exit is 3 — 1 stays a find's, cut or not; the small scripts' pins are read before the long ones'
//   ⑧ A NAME ONE MODULE AWAY (r15460): a suite that takes its file's name and its copy helper from a module of scripts/lib/ is asked, its
//     anchor in a table that now stands twice is named by the real census (test-anchor-census), its quoted line gone by the pins; a file only a
//     function of that module names is not taken for the suite's
//   ⑨ THE SECRETS (r15432): a refused shape in the first commit of a range is named with that commit when the tip holds it no more, one not
//     committed yet too; the page never prints it; a scan that cannot read is NOT READ, never clean
//   ⑩ a new start of a display server with no row is named (the real test-x-display-leftovers, over its own files)
//   ⑪ RUN FIRST is a hint: the page stays CLEAN and the exit 0; a suite with a row of the table is judged, not hinted at
//   ⑫ THE GATE ROW OF THIS SUITE (r15650 / r15657): a suite of the table that changes brings this one into the gate; a suite that reads
//     scripts/ci.mjs is not walked through this row into the suites of the table, nor chosen for a change in what they load
//   ⑬ AN ANSWER THAT COMES LATER NOW (r18323, scripts/lib/late-replies.mjs): a function of src/ became async and a call reads its answer in place:
//     each way to read it is a find in its own words, each way to wait for it and each other function of that name says nothing, what the text
//     cannot tell is for the eye; on the page a find is exit 1, an eye's row is none, a reading that failed is NOT READ
//   ⑭ ONE NAME TWICE IN ONE PLACE (r19318, scripts/lib/named-twice.mjs): a key of a table, a member of a class, a function of a body that stands once more
//     than at the base is a find with both its lines, in a suite, the product and a program of data/bin/; what the base held twice is none
// Run: node scripts/test-tip-check.mjs
import { scratchDir } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { gitEnvFrom } from './git-env.mjs';
import { tipCheck, pageOf, exitOf, stalePins, secretsOf, lateOf, twiceOf, NEVER, TABLES } from './tip-check.mjs';
import { lateReplies } from './lib/late-replies.mjs';
import { readOnlyWorld } from './lib/suite-slice.mjs';
import { SUITES, suiteInputs, affectedSuites } from './ci.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const ROOT = fs.realpathSync(scratchDir('tip-check'));
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const gitIn = (cwd) => (...a) => { const r = spawnSync('git', ['-c', 'user.name=fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...a], { cwd, env: gitEnvFrom(process.env), encoding: 'utf8' }); if (r.status !== 0) throw new Error(`git ${a[0]}: ${r.stderr}`); return r.stdout.trim(); }, git = gitIn(ROOT);
const put = (rel, text) => { const f = path.join(ROOT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };

// ── the scratch repository ──
const A = "const fs = require('fs');\nmodule.exports = { a: () => fs.readFileSync('/x') };\n// the tail of the file, as it is\n// a word nobody quotes\n// its rows stand in lib/fx-rows.mjs\n";
const B = "const keep = 'a line the suite quotes';\nconst twice = 1; // counted here\nconst also = 2; // counted here\nlet anchor = 'the anchor line';\nmodule.exports = { keep, twice, also, anchor };\n";
const LIB = "import fs from 'node:fs';\nexport const ROWS = { 'src/a.js': 1 };\nexport const listed = (dir) => fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort();\nexport const neverAsked = () => { throw new Error('not cut'); };\n";
const CENSUS = [
  "import fs from 'node:fs';", "import path from 'node:path';", "import { spawn } from 'node:child_process';", "import { ROWS, listed } from './lib/fx-rows.mjs';",
  "const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');",
  "let pass = 0; const ok = (c, name, d) => { if (typeof c !== 'boolean') throw new TypeError(name); if (c) { pass++; console.log('  ✓ ' + name); } else console.error('  ✗ ' + name + ' — ' + JSON.stringify(d)); };",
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
  "ok(process.kill(1, 0) === true, 'FX a check that signals');",
  "for (const f of Object.keys(ROWS)) if (f) ok(fs.existsSync(path.join(REPO, f)), 'FX a loop without braces: ' + f);",
  "const ck = (name, c) => { ok(c, name); }; let seen = 0;",
  "const plant = (n) => { fs.writeFileSync('planted.txt', n); ok(true, 'FX a planted copy ' + n); }; plant('one');",
  "ck('FX a check function of its own', ++seen === 1);",
  "ok((await import(path.join(REPO, 'src/lib/page.js'))).default.rows.length === 2, 'FX a table of a page module');",
  "{ var kept = { a: 1, taken: 2 }; delete kept.taken; }",
  "ok(Object.keys(kept).join() === 'a', 'FX a var of another block, a key taken out of it');",
  "for (const f of ['src/none.js', 'src/a.js']) { if (f === 'src/none.js') continue; ok(fs.existsSync(path.join(REPO, f)), 'FX a loop that skips: ' + f); }",
  "const filled = new Map(); for (const f of ['src/none.js', 'src/a.js']) { const is = fs.existsSync(path.join(REPO, f)); ok(typeof is === 'boolean', 'FX a check on the way: ' + f); if (!is) { continue; } filled.set(f, 1); }",
  "ok([...filled.keys()].join() === 'src/a.js', 'FX a table filled in a loop that checks on the way');", ''].join('\n');
const PINS = [
  "import fs from 'node:fs';", "const src = fs.readFileSync(new URL('../src/b.js', import.meta.url), 'utf8');", "const anchored = (t, a, b) => t.replace(a, b);", "const ok = (c) => c;",
  "ok(src.includes(\"const keep = 'a line the suite quotes';\"));",
  "ok(src.split('// counted here').length - 1 === 2);",
  "ok(src.split('// counted here').length >= 2);",
  "anchored(src, \"let anchor = 'the anchor line';\", 'x');",
  "ok(/module\\.exports = \\{ keep, twice/.test(src));",
  "const A = 'src/a.js', U = 'src/u.js'; ok(A && '// the tail of the file, as it is');",
  "ok(U && '// a usual line, wherever');",
  "ok(src.replace('let anchor = ', 'const also = 2; // counted here') !== src);",
  "const EDITS = [[\"const twice = 1; // counted here\", \"const also = 2; // counted here\"]]; ok(EDITS && A && 'lib/fx-rows.mjs');",
  "const copyOf = (a, b) => src.split(a).join(b); ok(copyOf(\"const twice = 1; // counted here\", \"const also = 2; // counted here\"));",
  "ok(src !== \"const also = 2; // counted here\"); // stale-pins: kept",
  "ok(!/(?:let not_there_at_all|const also = 2); [/]{2} counted/.test(src));",
  "const Y = 'src/y.js', Z = 'scripts/fixtures/y-release.txt'; ok(Y && Z && '// a line of the release, kept');", ''].join('\n');
git('init', '-q'); put('src/lib/page.js', "const rows = ['x', 'y'];\nexport const other = 1;\nexport default { rows };\n"); put('src/y.js', '// a line of the release, kept\nmodule.exports = 0;\n'); put('scripts/fixtures/y-release.txt', 'nothing kept yet\n'); put('src/a.js', A); put('src/b.js', B); put('src/c.js', "module.exports = 1;\n"); for (const x of ['u', 'v', 'w', 'x']) put(`src/${x}.js`, '// a usual line, wherever\nmodule.exports = 0;\n'); put('scripts/lib/fx-rows.mjs', LIB); put('scripts/test-fx-census.mjs', CENSUS); put('scripts/test-fx-pins.mjs', PINS);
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
const taken = await scene({ 'src/b.js': B.replace('a line the suite quotes', 'another line'), 'scripts/test-fx-pins.mjs': PINS.replace("ok(src.includes(\"const keep = 'a line the suite quotes';\"));", "ok(src.split('another line').join(\"= 'a line the suite quotes';\") !== src);") });
ok(taken.pins.length === 0, `③ a text the suite took up in this same diff (a red copy of the line it replaces) is no pin (${taken.pins.length})`, taken.pins);
const putIn = await scene({ 'src/b.js': B.replace('const also = 2;', 'const also = 1 + 1;'), 'src/a.js': A.replace('its rows stand in lib/fx-rows.mjs', 'its rows') });
ok(putIn.pins.length === 0, `③ no pin of what an edit of the suite puts IN (a replace's second text, the second of an edits' row or a copy's call whose first stands), of a line the suite marks as kept, of a file's name, of one branch of a pattern: all gone from their files (${putIn.pins.length})`, putIn.pins);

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
ok(/WITHOUT A READING:\n  test-fx-census «FX a check that writes»: it asks for what the read-only world refuses/.test(page) && !/CLEAN/.test(page) && /^NOT READ: 1 — 1 check\(s\) \(test-fx-census «FX a check that writes»\)/.test(page.split('\n').at(-1)) && R.every((x) => x.said === null) && /spawn/.test(R[0].why) && /writeFileSync/.test(R[1].why) && /process\.kill/.test(R[2].why) && /no check of the suite says/.test(R[3].why),
  `④ a check that starts a child, writes, signals, or does not stand has NO reading, by name: ${R.map((x) => x.why.slice(0, 90)).join(' | ')}`, R);
ok(JSON.stringify(fs.readdirSync(ROOT).sort()) === before && git('status', '--porcelain') === '', '④ nothing was written: the folder and the repository are as they were');

const forms = ['FX a loop without braces: ', 'FX a check function of its own', 'FX a table of a page module', 'FX a var of another block', 'FX a loop that skips: ', 'FX a table filled in a loop'], F = await w.read('scripts/test-fx-census.mjs', forms);
ok(F.every((x) => x.said === '✓'), `④ and what only looks unreadable is read: a loop without braces, a check function under the suite's own name beside a planted copy that writes, a page's own module, a var another block declares and takes a key out of, what a loop skips, a table filled in a loop that checks on its way — ${F.map((x) => x.said || x.why).join(' ')}`, F);
const one = await w.told('scripts/test-fx-census.mjs', forms); w.forget('scripts/test-fx-census.mjs'); const two = await w.told('scripts/test-fx-census.mjs', forms);
ok(typeof one === 'string' && one.length > 0 && one === two, '④ a suite whose tree is kept while its rows last says the same as one read anew');

console.log('⑤ the small views against the whole tree');
const S = { still, site, moved, other, gone, counted }, green = (x) => x.replace(/=/g, '✓');
ok(Object.values(S).every((x) => green(x.said) === green(x.wsaid)), `⑤ the same verdict on every scene: ${Object.entries(S).map(([k, x]) => `${k} ${x.said}/${x.wsaid}`).join(', ')}`);

const NAMERS = "import fs from 'node:fs';\nconst ok = (c, n) => console.log(`  ${c ? '✓' : '✗'} ${n}`);\nfor (const f of ['data/bin/built.js', 'src/a.js']) { let s = ''; try { s = fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'); } catch { } if (!s.includes('a quoted line')) ok(false, `ANCHOR (${f}) found 0 times`); }\n";
const built = await scene({ 'src/a.js': `${A}// more\n`, 'scripts/test-fx-namers.mjs': NAMERS }, [['test-fx-namers', /^src\//, ['?ANCHOR ('], 'namers']]); fs.rmSync(path.join(ROOT, 'scripts/test-fx-namers.mjs'));
ok(built.said === '✗' && built.small.tables[0].line === '✗ ANCHOR (src/a.js) found 0 times' && built.small.tables[0].more.length === 0, `⑤ an anchor on a file only the build makes is not judged here, one on a file of the tree is: ${[built.small.tables[0].line, ...(built.small.tables[0].more || [])].join(' | ')}`, built.small.tables);

console.log('⑥ the table over this tree');
const by = new Map(); for (const [s, , words] of TABLES) by.set(s, [...(by.get(s) || []), ...words.map((x) => x.replace(/^\?/, ''))]);
const textOf = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), READS = (SUITES.find((s) => s.name === 'test-tip-check') || {}).reads || [], MINE = [...by.keys()].map((s) => `scripts/${s}.mjs`);
const lost = [...by].flatMap(([s, words]) => { const t = textOf(`scripts/${s}.mjs`).replace(/\\(['"`])/g, '$1'); return words.filter((x) => !t.includes(x)).map((x) => `${s} «${x}»`); });
ok(TABLES.length >= 30 && lost.length === 0, `⑥ every one of the ${[...by.values()].flat().length} checks of the table stands in its suite (${by.size} suites) — a check that is reworded moves its words in TABLES`, lost);
ok(READS.length === MINE.length && MINE.every((f) => READS.includes(f)), `⑥ the gate row of this suite reads the suites of the table, all ${MINE.length} and no other (${READS.length}): scripts/ci.mjs takes their names from the table's own lines`, { missing: MINE.filter((f) => !READS.includes(f)), more: READS.filter((f) => !MINE.includes(f)) });

console.log('⑦ a cut reading is not clean');
const last = (r) => pageOf(r).split('\n').at(-1), quiet = { 'src/a.js': A.replace('a word nobody quotes', 'another word') }, broken = { 'src/b.js': B.replace('a line the suite quotes', 'another line') };
const under = async (edits, o) => { for (const [rel, text] of Object.entries(edits)) put(rel, text); const r = await tipCheck({ root: ROOT, base: BASE, tables: T, ...o }); git('checkout', '-q', '--', '.'); return r; };
const pinsCut = await under(quiet, { pinsMost: 0 }), rowsCut = await under(quiet, { most: 0, pinsMost: 60 }), redCut = await under(broken, { most: 0, pinsMost: 60 });
ok(exitOf(still.small) === 0 && last(still.small).startsWith('read: ') && exitOf(gone.small) === 1, `⑦ read whole and clean: exit ${exitOf(still.small)}, no NOT READ; a find: exit ${exitOf(gone.small)}`);
ok(exitOf(pinsCut) === 3 && !/CLEAN/.test(pageOf(pinsCut)) && last(pinsCut).startsWith('NOT READ: 3 — the pins of 3 script(s), cut at the time bound (fx-rows, test-fx-pins, test-fx-census)'), `⑦ the pins cut at their bound: exit ${exitOf(pinsCut)}, never the word CLEAN, the last line: ${last(pinsCut)}`, pageOf(pinsCut));
ok(exitOf(rowsCut) === 3 && !/CLEAN/.test(pageOf(rowsCut)) && last(rowsCut).startsWith('NOT READ: 1 — 1 check(s) (test-fx-census «FX every reading site has a row»)'), `⑦ a check the bound was reached before: exit ${exitOf(rowsCut)}, by name: ${last(rowsCut)}`, pageOf(rowsCut));
ok(exitOf(redCut) === 1 && redCut.pins.finds.length === 1 && last(redCut).startsWith('NOT READ: 1 — '), `⑦ a find in a cut reading is a find (exit ${exitOf(redCut)}), and its last line still says what was not read`, pageOf(redCut));
const cli = (...a) => { put('src/a.js', quiet['src/a.js']); const r = spawnSync(process.execPath, [path.join(REPO, 'scripts/tip-check.mjs'), `--tree=${ROOT}`, `--base=${BASE}`, ...a], { encoding: 'utf8', env: gitEnvFrom(process.env) }); git('checkout', '-q', '--', '.'); return r; }, full = cli(), cut0 = cli('--most=0');
ok(full.status === 0 && /CLEAN/.test(full.stdout) && cut0.status === 3 && !/CLEAN/.test(cut0.stdout) && /^NOT READ: 3 — the pins of /.test(cut0.stdout.trim().split('\n').at(-1)), `⑦ the command itself: exit ${full.status} read whole, exit ${cut0.status} cut`, [full.stdout, full.stderr, cut0.stdout, cut0.stderr]);
ok(pageOf(still.small).split('\n')[1].endsWith(NEVER) && last(still.small).includes('nor what only two units together break'), '⑦ the head of a clean page says what is never read here, its last line that a break only two units make together is outside a range');
{
  put('src/b.js', broken['src/b.js']); put('scripts/test-fx-long.mjs', `${PINS}// ${'long '.repeat(4000)}\n`); const world = Object.assign(readOnlyWorld(ROOT), { root: ROOT }), order = [], seen = world.textOf; world.textOf = (f) => { order.push(path.basename(f)); return seen(f); };
  const P = stalePins({ world, base: BASE, changed: ['src/b.js'], scripts: ['scripts/test-fx-long.mjs', 'scripts/test-fx-pins.mjs'] }); git('checkout', '-q', '--', '.'); fs.rmSync(path.join(ROOT, 'scripts/test-fx-long.mjs'));
  ok(P.read === 2 && order.slice(-2).join() === 'test-fx-pins.mjs,test-fx-long.mjs' && P.left.length === 0, `⑦ the small script's pins are read before the long one's: ${order.slice(-2).join(', then ')}`, order);
}

// ── the additions of r15432 / r15460, each over a small repository of its own that holds the REAL suite the row names ──
const here = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), rowsOf = (...s) => TABLES.filter(([x]) => s.includes(x)), reds = (r) => r.tables.filter((x) => x.said === '✗').map((x) => x.line);
const made = (name, files) => {
  const dir = path.join(ROOT, name), g = gitIn(dir), write = (edits) => { for (const [rel, text] of Object.entries(edits)) { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); } };
  write(files); g('init', '-q'); g('add', '-A'); g('commit', '-qm', 'base'); const base = g('rev-parse', 'HEAD');
  const read = (tables) => tipCheck({ root: dir, base, tables });
  return { dir, g, base, write, read, with: async (edits, tables = []) => { write(edits); g('add', '-A'); const r = await read(tables); g('reset', '-q', '--hard'); return r; } };
};

console.log('⑧ a file named one module away');
const WAS = 'activeSessions.get(sessionId) === session', ROADS = `const silent = () => ${WAS};\nmodule.exports = { silent };\n`;
const step = made('step', {
  'src/road.js': ROADS, 'src/z.js': "const z = 'held one module away';\nmodule.exports = z;\n", 'src/c.js': 'module.exports = 1;\n',
  'scripts/lib/fx-names.mjs': "import fs from 'node:fs';\nimport { anchored } from '../scratch.mjs';\nexport const ROAD = 'src/road.js', ZED = 'src/z.js';\nexport const boot = () => 'src/c.js';\nconst read = (rel) => fs.readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8');\nexport function copyOf(tag, edit) {\n  const put = (rel) => (edit[rel] || []).reduce((t, [from, to]) => anchored(t, from, to, tag), read(rel));\n  put(ROAD);\n}\n",
  'scripts/test-fx-road.mjs': `import { ROAD, copyOf } from './lib/fx-names.mjs';\nexport const copy = copyOf('by-its-id', { [ROAD]: [['${WAS}', 'activeSessions.has(sessionId)']] });\n`,
  'scripts/test-fx-step.mjs': "import fs from 'node:fs';\nimport { ZED } from './lib/fx-names.mjs';\nif (!fs.readFileSync(new URL('../' + ZED, import.meta.url), 'utf8').includes(\"const z = 'held one module away';\")) process.exitCode = 1;\n",
  'scripts/test-fx-boot.mjs': "import { boot } from './lib/fx-names.mjs';\nif (boot() === 'module.exports = 1;') process.exitCode = 1;\n",
  'scripts/test-fx-words.mjs': "import fs from 'node:fs';\nconst said = fs.readdirSync('src').filter((f) => fs.readFileSync('src/' + f, 'utf8').includes('_turnLive'));\nif (said.length) process.exitCode = 1;\n",
  'scripts/ci.mjs': "  { name: 'test-fx-words', tier: 'fast', why: 'in-process' },\n", 'scripts/fixtures/anchor-census-held.json': '{ "held": [] }\n',
  ...Object.fromEntries(['scripts/test-anchor-census.mjs', 'scripts/anchor-census.mjs', 'scripts/channels-engine-src.mjs', 'scripts/lib/check.mjs'].map((f) => [f, here(f)])),
});
const CENSUSED = rowsOf('test-anchor-census'), onceMore = await step.with({ 'src/road.js': `${ROADS}const heard = () => ${WAS};\n` }, CENSUSED), beside = await step.with({ 'src/road.js': `${ROADS}// another line\n` }, CENSUSED);
ok(exitOf(onceMore) === 1 && reds(onceMore).length === 1 && reds(onceMore)[0].startsWith('✗ ANCHOR (src/road.js) at scripts/test-fx-road.mjs:2 (an edit table') && reds(onceMore)[0].includes('found 2 times, once meant') && exitOf(beside) === 0 && !reds(beside).length,
  `⑧ a line with the words of an anchor that a suite holds in a table, the file's name and the copy helper imported from scripts/lib/: the census is asked for that suite and names its row — ${reds(onceMore).join(' | ')}; a line without them: exit ${exitOf(beside)}`, { reds: reds(onceMore), page: pageOf(onceMore), beside: pageOf(beside) });
const away = await step.with({ 'src/z.js': "const z = 'moved';\nmodule.exports = z;\n" }), byBoot = await step.with({ 'src/c.js': 'module.exports = 2;\n' }), pinned = (r) => r.pins.finds.map((p) => `${p.suite}:${p.line} ${p.was}→${p.now}`).join();
ok(pinned(away) === 'scripts/test-fx-step.mjs:3 1→0' && exitOf(away) === 1 && pinned(byBoot) === '' && exitOf(byBoot) === 0, `⑧ a quoted line gone from a file the suite names through that module is a stale pin: ${pinned(away)}; a file only a FUNCTION of the module names (a harness that boots it) is no name of the suite's (${pinned(byBoot) || 'none'})`, { away: away.pins, byBoot: byBoot.pins });

console.log('⑨ the secrets of the range');
{
  const SHAPE = ['xo', 'xb-', '1234567890-', '123456789012-', 'aB3'.repeat(8)].join(''), told = (r) => r.secrets.finds.map((x) => `${x.rule} ${x.file}:${x.line} ${x.commit ? (x.commit === first ? 'the first commit' : x.commit) : 'not committed'}`).join();
  let first = null; const loose = await step.with({ 'src/c.js': `module.exports = 1; // ${SHAPE}\n` }), looseSaid = told(loose);
  step.write({ 'src/c.js': `module.exports = 1; // ${SHAPE}\n` }); step.g('commit', '-qam', 'one'); first = step.g('rev-parse', 'HEAD'); step.write({ 'src/c.js': 'module.exports = 1; // taken out\n' }); step.g('commit', '-qam', 'two');
  const gone = await step.read([]), page = pageOf(gone); step.g('reset', '-q', '--hard', step.base);
  ok(told(gone) === 'slack-token src/c.js:1 the first commit' && exitOf(gone) === 1 && page.includes('S · THE SECRETS') && page.includes(`src/c.js:1 (commit ${first.slice(0, 9)})`) && !/CLEAN/.test(page) && !page.includes(SHAPE), `⑨ a refused shape in the first commit of the range, which its tip holds no more, is a find with that commit's name (exit ${exitOf(gone)}), and the page does not print it: ${told(gone)}`, page);
  ok(looseSaid === 'slack-token src/c.js:1 not committed' && exitOf(loose) === 1 && !pageOf(loose).includes(SHAPE), `⑨ … and one that is not committed yet: ${looseSaid}`, looseSaid);
  const blind = { ...byBoot, secrets: secretsOf({ root: step.dir, from: 'f'.repeat(40), at: step.base, loose: () => '' }) }, end = pageOf(blind).split('\n').at(-1);
  ok(!byBoot.secrets.error && !byBoot.secrets.finds.length && exitOf(byBoot) === 0 && exitOf(blind) === 3 && !/CLEAN/.test(pageOf(blind)) && /^NOT READ: 1 — the secret scan of the range \(the range's base f+ is not a commit/.test(end), `⑨ a scan that cannot read is NOT READ (exit ${exitOf(blind)}), never clean: ${end.slice(0, 120)}`, pageOf(blind));
}

console.log('⑩ a display server started with no row');
{
  const SUITE = 'scripts/test-x-display-leftovers.mjs', rows = [...here(SUITE).matchAll(/^ {6}'(scripts\/[\w-]+\.mjs)':/gm)].map((m) => m[1]), shown = made('shown', Object.fromEntries([SUITE, ...rows].map((f) => [f, here(f)]))), XROW = rowsOf('test-x-display-leftovers');
  const bare = await shown.with({ 'scripts/measure-planted.mjs': `import { ${'spawn'} } from 'node:child_process';\nexport const x = ${'spawn'}('${'X' + 'vfb'}', [':9']);\n` }, XROW), same = await shown.with({ [rows[0]]: `${here(rows[0])}// one more line\n` }, XROW);
  ok(rows.length >= 13 && exitOf(bare) === 1 && reds(bare).length === 1 && reds(bare)[0].includes('"unrowed":["scripts/measure-planted.mjs"]') && exitOf(same) === 0, `⑩ a script that starts a display server and has no row in the list of test-x-display-leftovers is named (${(reds(bare)[0] || '').replace(/"stale".*/, '…')}); a file with its row, changed elsewhere: exit ${exitOf(same)}`, { bare: pageOf(bare), same: pageOf(same) });
}

console.log('⑪ run first, a hint');
const hinted = await step.with({ 'src/c.js': 'module.exports = 1; // _turnLive\n' }), rowed = await step.with({ 'src/c.js': 'module.exports = 1; // _turnLive\n' }, [['test-fx-words', /^src\//, ['?no such words']]]), hint = pageOf(hinted).split('\n').find((l) => l.startsWith('RUN FIRST')) || '';
ok(exitOf(hinted) === 0 && /· CLEAN ·/.test(pageOf(hinted)) && hint.startsWith('RUN FIRST (a hint, no verdict): test-fx-words («_turnLive», src/c.js)') && !/RUN FIRST/.test(pageOf(byBoot)) && rowed.first.length === 0, `⑪ a word a fast suite searches the source for comes into a changed file: the page names the suite, stays CLEAN, exit ${exitOf(hinted)} — «${hint.slice(0, 90)}»; no such word, or the suite has a row of the table: no hint`, { page: pageOf(hinted), rowed: rowed.first });

console.log('⑫ the gate row of this suite');
{
  // GUARDS: a check reworded in its suite needs its words in TABLES moved in the same tip, so a change of that suite has to bring this one into the gate.
  // Asked of a row that has these reads and no text of its own: whatever else selects this suite says nothing here.
  const asked = (reads, f) => affectedSuites({ suites: [{ name: 'test-fx-no-text', tier: 'fast', reads }], changed: [f], reach: false }).selected.length;
  const brought = MINE.filter((f) => asked(READS, f) === 1), without = MINE.filter((f) => asked(READS.filter((x) => x !== f), f) === 1);
  ok(MINE.length > 0 && brought.length === MINE.length, `⑫ each of the ${MINE.length} suites of the table, changed alone, brings this suite into the gate by its row's reads (${brought.length})`, MINE.filter((f) => !brought.includes(f)));
  ok(without.length === 0, `⑫ RED: the list without that suite does not (${without.length})`, without);
  // GUARDS: the gate's walk goes into every path a script writes, so suites written in this row as paths take every suite that reads scripts/ci.mjs into
  // them, and through them into nearly the whole tree: each walk takes longer, and a change in what they load brings in all those suites too.
  const CI = 'scripts/ci.mjs', LOADED = 'scripts/lib/fx-loaded.mjs', text = here(CI), rowOf = (l) => l.startsWith("  { name: '"), own = (l) => l.startsWith("  { name: 'test-tip-check',");
  const others = text.split('\n').filter((l) => rowOf(l) && !own(l)).join('\n'), elsewhere = MINE.filter((f) => others.includes(`'${f}'`));   // a suite another row writes is that row's
  const walked = (name, t) => {
    const dir = path.join(ROOT, name), set = (rel, body) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), body); };
    for (const f of MINE) set(f, elsewhere.includes(f) ? '// a suite of the table\n' : `import x from './lib/fx-loaded.mjs';\nif (!x) process.exitCode = 1;\n`);
    set(LOADED, 'export default 1;\n'); set(CI, t); set('scripts/test-fx-reader.mjs', `import fs from 'node:fs';\nif (!fs.readFileSync('${CI}', 'utf8')) process.exitCode = 1;\n`);
    const reader = { name: 'test-fx-reader', tier: 'fast' }, { files } = suiteInputs(reader, { root: dir });
    return { ci: files.has(CI), into: MINE.filter((f) => files.has(f) && !elsewhere.includes(f)).length, chosen: affectedSuites({ suites: [reader], root: dir, changed: [LOADED], reach: false }).selected.length };
  };
  const written = text.replace(/^( {2}\{ name: 'test-tip-check', tier: 'fast', reads: )[\w$]+/m, (m, head) => `${head}[${MINE.map((f) => `'${f}'`).join(', ')}]`);
  const now = walked('walk-now', text), red = walked('walk-red', written), all = MINE.length - elsewhere.length;
  ok(now.ci && now.into === 0 && now.chosen === 0, `⑫ a suite that reads scripts/ci.mjs is walked into it, through this row into no suite of the table (${now.into} of ${all}; ${elsewhere.length} more are written by another row), and not chosen for a change in a file they load (${now.chosen})`, now);
  ok(written !== text && red.ci && red.into === all && red.chosen === 1, `⑫ RED: with the suites written in the row as paths, as it stood, it is walked into all of them (${red.into} of ${all}) and chosen for that change (${red.chosen})`, { edited: written !== text, ...red });
}

console.log('⑬ an answer that comes later now, and who reads it in place');
{
  const READY = [
    "const fs = require('fs');", 'function ready(dir) { return { ok: fs.existsSync(dir) }; }', 'function told(dir) { return ready(dir); }', 'function maybe(x) { return { x }; }',
    'class Box { get(k) { return { k }; } #rows() { return []; } size() { return this.#rows().length; } }', 'const make = () => ({ ready, seat: (d) => ready(d) });',
    'async function slow() { return { a: 1 }; }', "function pick(k) { switch (k) { case 'none': break; case 'far': return { k }; default: return { k: 1 }; } }", 'function index() { return new Map(); }', 'function get(id) { return { id }; }',
    'module.exports = { ready, told, maybe, Box, make, slow, pick, index, get };', ''].join('\n');
  const LATER = READY.replace('function ready(', 'async function ready(').replace('{ return { x }; }', '{ if (!x) return; return Promise.resolve({ x }); }').replace('{ get(k)', '{ async get(k)').replace('#rows() {', 'async #rows() {').replace('{ a: 1 }', '{ a: 2 }').replace('return { k }; default: return { k: 1 };', 'return Promise.resolve({ k }); default: return Promise.resolve({ k: 1 });').replace('function get(', 'async function get(');
  const HEAD = "import * as R from '../src/ready.js';\nimport { ready, told, maybe, Box, make, slow, pick, index, ready as asked } from '../src/ready.js';\nconst ok = (c) => { if (!c) process.exitCode = 1; };\n";
  const FOUND = {   // a line of a suite → the words of its find
    member: ["ok(ready('/x').ok);", '.ok'], index: ["ok([1][ready('/x')]);", 'an index'], pattern: ["const { ok: fine } = ready('/x'); ok(fine);", 'taken apart'], test: ["if (ready('/x')) ok(1);", 'a test'], and: ["if (process.argv[9] && ready('/x')) ok(1);", 'a test'],
    or: ["ok((ready('/x') || {}).ok);", 'a test'], orKept: ["const r = ready('/x') || {}; ok(r.ok);", 'kept in «r», read as .ok'], not: ["const no = !ready('/x'); ok(no);", '!'], compare: ["const same = ready('/x') === 1; ok(same);", '==='], sum: ["let n = 1; n += ready('/x'); ok(n);", '+='], spread: ["const l = [...ready('/x')]; ok(l);", '...'],
    text: ["ok(`${ready('/x')}`);", 'in a text'], loop: ["for (const x of ready('/x')) ok(x);", 'for … of'], sw: ["switch (ready('/x')) { default: ok(1); }", 'a switch'], check: ["ok(ready('/x'));", "a check's own ok(…)"], json: ["ok(JSON.stringify(ready('/x')) === '{}');", 'handed to JSON.stringify'],
    filter: ["ok(['/x'].filter((d) => ready(d)).length);", 'the answer of a .filter'], name: ["const r = ready('/x');\nok(r.ok);", 'kept in «r», read as .ok'], part: ["const r = ready('/x');\nconst { ok: a } = r; ok(a);", 'kept in «r», read as taken apart'], late: ["let r = null; try { r = ready('/x'); } catch { }\nok(r.ok);", 'kept in «r», read as .ok'],
    after: ["const r = ready('/x'); ok(r.ok);\nawait r;", 'kept in «r», read as .ok'], hands: ["ok(told('/x').ok);", '.ok'], alias: ["ok(asked('/x').ok);", '.ok'], space: ["ok(R.ready('/x').ok);", '.ok'], call: ["ok(ready.call(null, '/x').ok);", '.ok'], made: ["ok(make().seat('/x').ok);", '.ok'],
    box: ["ok(new Box().get('k').k);", '.k'], given: ["export const f = (eng) => ok(eng.told('/x').ok);", '.ok'], helper: ["const h = (d) => ready(d);\nok(h('/x').ok);", '.ok'], twin: ["{ const ready = (d) => R.ready(d);\nok(ready('/x').ok); }", '.ok'], loaded: ["const { ready: got } = (await import('../src/ready.js'));\nok(got('/x').ok);", '.ok'],
  };
  const NOTHING = {
    waits: "ok((await ready('/x')).ok);", then: "ready('/x').then((r) => ok(r.ok), () => ok(0));", all: "const [a, b] = await Promise.all([ready('/x'), told('/y')]); ok(a.ok && b.ok);", each: "const l = await Promise.all(['/x'].map((d) => ready(d))); ok(l[0].ok);", kept: "const r = ready('/x'); ok(1); ok((await r).ok);",
    asks: "const r = process.argv[9] ? ready('/x') : null; if (r) await r;", either: "const r = ready('/x') || null; if (r) await r;", over: "let r = ready('/x'); r = await r; ok(r.ok);", scope: "{ const r = ready('/x'); await r; }\n{ const r = { ok: 1 }; ok(r.ok); }", shade: "const r = ready('/x'); await r; ok([{ ok: 1 }].every((r) => r.ok));", stamp: "const r = ready('/x'); r.at = 1; await r; ok(r.at);",
    other: "{ const { ready } = await import('../src/other.js'); ok(ready().ok); }\n{ const { ready } = await import('../src/ready.js'); ok((await ready('/x')).ok); }", own: "{ const ready = () => ({ ok: 1 }); ok(ready().ok); }", held: "const door = { ready: () => ({ ok: 1 }) }; ok(door.ready().ok);", lib: "import path from 'node:path'; ok(path.told('/x').ok);",
    marked: "ok(ready('/x') !== null); // late-replies: kept", put: "const o = {}; o.r = ready('/x'); ok(o);", old: "ok(slow().a);", swap: "let a = ready('/x'), b = ready('/y');\n[a, b] = await Promise.all([a, b]); ok(a.ok && b.ok);", table: "const m = index(); ok(m.get('a') === undefined);", back: "export const f = () => ready('/x');",
  };
  const EYE = { times: ["ok(maybe(1).x);", 'times'], two: ["export const f = (eng) => ok(eng.ready('/x').ok);", 'two'], word: ["export const f = (eng) => ok(eng.get('k').k);", 'own'], cases: ["ok(pick('far').k);", 'times'], standIn: ["const eng = R.default; eng.told = () => ({ ok: 1 });\nok(eng.told('/x').ok);", 'two'] };
  const suites = Object.fromEntries([...Object.entries(FOUND), ...Object.entries(EYE)].map(([k, [t]]) => [k, t]).concat(Object.entries(NOTHING)).map(([k, t]) => [`scripts/test-fx-${k}.mjs`, `${HEAD}${t}\n`]));
  const REST = { 'src/other.js': 'const ready = () => ({ ok: true });\nmodule.exports = { ready };\n', 'src/uses.js': "const { ready } = require('./ready.js');\nmodule.exports = async (d) => (await ready(d)).ok;\n", 'src/gives.js': "const R = require('./ready.js');\nmodule.exports = { given: (d) => R.told(d) };\n",
    'scripts/test-fx-far.mjs': "import { given } from '../src/gives.js';\nif (!given('/x').ok) process.exitCode = 1;\n", 'scripts/test-fx-bare.mjs': "const words = 'ready', told = (d) => ({ ok: d });\nexport const f = (eng) => eng.items(words).ok && told(1).ok;\n" };
  const asks = (tip, was) => lateReplies({ names: Object.keys(tip), changed: Object.keys(tip).filter((f) => tip[f] !== was[f]), now: (f) => tip[f] || '', was: (f) => was[f] || '' });
  const BEFORE = { 'src/ready.js': READY, ...REST, ...suites }, R = asks({ ...BEFORE, 'src/ready.js': LATER }, BEFORE), of = (l) => { const m = {}; for (const x of l) { const k = x.file.replace(/^scripts\/test-fx-|\.mjs$/g, ''); m[k] = [...(m[k] || []), x]; } return m; }, red = of(R.red), eye = of(R.eye);
  const missed = Object.entries(FOUND).filter(([k, [, words]]) => !(red[k] && red[k].length === 1 && red[k][0].kind === words)).map(([k]) => `${k}: ${(red[k] || eye[k] || []).map((x) => x.kind + (x.why || '')).join() || 'nothing'}`);
  ok(missed.length === 0, `⑬ each of ${Object.keys(FOUND).length} ways to read the answer in place is a find in its own words: a member, a pattern, a test behind an &&, a loop, a check that is handed it, a name it is kept in, a function that hands it on, a renamed import, a method, a handle nobody names`, missed);
  const false_ = Object.keys(NOTHING).filter((k) => red[k] || eye[k]).map((k) => `${k}: ${[...(red[k] || []), ...(eye[k] || [])].map((x) => x.kind).join()}`);
  ok(false_.length === 0 && !red.bare && !eye.bare, `⑬ each of ${Object.keys(NOTHING).length} lines that wait for it, hand it on, or mean another function of that name says nothing: another block's name, another module's, the suite's own, a package's, a line that says it keeps the promise`, false_);
  ok(Object.entries(EYE).every(([k, [, why]]) => !red[k] && eye[k] && eye[k].length === 1 && eye[k][0].why === why), '⑬ for the eye, no find: a function that answers later only at times (a bare return beside a promise), a name another function has that answers at once, a name the language has', { red, eye });
  ok(red['src/ready.js'].length === 1 && red['src/ready.js'][0].name === '#rows' && red.far.length === 1 && red.far[0].by === 'told' && red.far[0].of === 'src/gives.js' && R.red.length === Object.keys(FOUND).length + 2, `⑬ the product too: a private method read in place by its own class; and a suite two steps away, that knows only the file which hands the answer on: ${[...red['src/ready.js'], ...red.far].map((x) => `${x.file}:${x.line} ${x.name} ${x.kind}`).join(' | ')}`, R.red.length);
  // the roads between two files, in suites that spell neither the function's file nor its name as the file's
  const SHELF = "const R = 1;\nfunction items() { return [R]; }\nfunction rows() { const out = items(); return out; }\nlet kept = null;\nconst once = () => kept || (kept = items());\nmodule.exports = Object.freeze({ items, rows, once });\n", OK = 'const ok = (c) => { if (!c) process.exitCode = 1; };\n';
  const ROADS = {
    'src/shelf.js': SHELF, 'src/hall.js': "const { rows } = require('./shelf.js');\nmodule.exports = { rows };\n", 'src/lib/barrel.js': "export { rows as lines } from '../shelf.js';\n", 'src/lib/all.js': "export * from '../shelf.js';\n", 'src/plugs/index.js': "module.exports = require('../shelf.js');\n",
    'src/alias.js': "const { items: check } = require('./shelf.js');\nmodule.exports = { count: (d) => check(d) };\n", 'src/door.js': "const S = require('./shelf.js');\nmodule.exports = { door: (deps) => ({ items: (d) => deps.shelf.items(d), S }) };\n",
    'src/disk.js': "const fs = require('fs'), fsp = fs.promises;\nfunction words(f) { return fs.readFileSync(f, 'utf8'); }\nmodule.exports = { words, fsp };\n", 'src/net.js': 'function answerOf(u) { return { u }; }\nmodule.exports = { answerOf };\n',
    'src/names.js': "function list() { return [1]; }\nmodule.exports = { listed: list };\n",
    'src/base.js': 'class Base { seats() { return [1]; } }\nmodule.exports = { Base };\n', 'src/view.js': "const { Base } = require('./base.js');\nfunction seats() { return []; }\nclass View extends Base { all() { return { n: this.seats().length }; } }\nmodule.exports = { View, seats };\n",
    'scripts/lib/fx-world.mjs': "import * as S from '../../src/shelf.js';\nexport const world = () => S;\n",
  };
  const ROAD_SUITES = {   // a name → [its text, the words of its find]
    rows: ["import { rows } from '../src/shelf.js';", 'ok(rows().length);', '.length'], once: ["import { once } from '../src/shelf.js';", 'ok(once().length);', '.length'], hall: ["import { rows } from '../src/hall.js';", 'ok(rows().length);', '.length'], barrel: ["import { lines } from '../src/lib/barrel.js';", 'ok(lines().length);', '.length'],
    all: ["import { rows } from '../src/lib/all.js';", 'ok(rows().length);', '.length'], folder: ["import { createRequire } from 'node:module';", "const P = createRequire(import.meta.url)('../src/plugs'); ok(P.rows().length);", '.length'], alias: ["import { count } from '../src/alias.js';", 'ok(count().length);', '.length'],
    door: ["import { door } from '../src/door.js';", 'const d = door({}); ok(d.items().length);', '.length'], disk: ["import { words } from '../src/disk.js';", "ok(words('/x').length);", '.length'], net: ["import { answerOf } from '../src/net.js';", "ok(answerOf('/x').u);", '.u'], names: ["import { listed } from '../src/names.js';", 'ok(listed().length);', '.length'],
    world: ["import { world } from './lib/fx-world.mjs';", 'world(); export const f = (eng) => ok(eng.rows().length);', '.length'],
  };
  const roadsWas = { ...ROADS, ...Object.fromEntries(Object.entries(ROAD_SUITES).map(([k, [head, line]]) => [`scripts/test-fx-${k}.mjs`, `${head}\n${OK}${line}\n`])) };
  const roads = asks({ ...roadsWas, 'src/shelf.js': SHELF.replace('function items(', 'async function items('), 'src/disk.js': ROADS['src/disk.js'].replace("fs.readFileSync(f, 'utf8')", "fsp.readFile(f, 'utf8')"), 'src/net.js': ROADS['src/net.js'].replace('return { u }', 'return fetch(u)'), 'src/names.js': ROADS['src/names.js'].replace('function list(', 'async function list('), 'src/view.js': ROADS['src/view.js'].replace('function seats(', 'async function seats(') }, roadsWas), roadRed = of(roads.red);
  const lost = Object.entries(ROAD_SUITES).filter(([k, [, , words]]) => !(roadRed[k] && roadRed[k].length === 1 && roadRed[k][0].kind === words)).map(([k]) => `${k}: ${[...(roadRed[k] || []), ...(of(roads.eye)[k] || [])].map((x) => x.kind + (x.why || '')).join() || 'nothing'}`);
  ok(lost.length === 0 && roads.red.length === Object.keys(ROAD_SUITES).length && roads.eye.every((x) => x.file === 'src/view.js' && x.why === 'two'), `⑬ over ${Object.keys(ROAD_SUITES).length} roads between two files: an unchanged function that keeps the answer in a name before it returns it, one that keeps it for good, a file that gives another's functions on (by a list, a barrel, export *, a folder's index), a renamed require, a function given out under another name, a delegate of the same name, a promise of the disk's or the net's, a world in scripts/lib/; a base class's method of the name is for the eye`, { lost, red: roads.red.length, eye: roads.eye });
  const NEAR = "export const from = './test-fx-a.mjs', f = (eng) => eng.make(1).n;\n";
  const none = asks({ ...BEFORE, 'src/ready.js': `${READY}// another word\n` }, BEFORE), own = asks({ 'scripts/test-fx-a.mjs': "const make = async (n) => ({ n });\nif (make(1).n !== 1) process.exitCode = 1;\n", 'scripts/test-fx-b.mjs': NEAR }, { 'scripts/test-fx-a.mjs': "const make = (n) => ({ n });\nif (make(1).n !== 1) process.exitCode = 1;\n", 'scripts/test-fx-b.mjs': NEAR });
  const gone = asks({ 'src/new.js': LATER, 'src/ready.js': "module.exports = require('./new.js');\n", 'scripts/test-fx-m.mjs': `${HEAD}ok(ready('/x').ok);\n` }, { 'src/ready.js': READY, 'scripts/test-fx-m.mjs': `${HEAD}ok(ready('/x').ok);\n` });
  ok(!none.late.length && !none.red.length && !none.eye.length && own.red.map((x) => `${x.file}:${x.line}`).join() === 'scripts/test-fx-a.mjs:2' && !own.eye.length && gone.red.filter((x) => /^scripts/.test(x.file)).map((x) => `${x.name} ${x.of}`).join() === 'ready src/new.js',
    "⑬ GREEN: with the functions as they were nothing is named; a suite's own helper that became async is asked for in that suite alone; a function that moved to another file as it became async is still the one its callers read", { none, own, gone });

  const late = made('late', { 'src/ready.js': READY, 'src/other.js': REST['src/other.js'], 'data/bin/fx-tool': "#!/usr/bin/env node\nconst { ready } = require('../../src/ready.js');\nif (!ready('/x').ok) process.exitCode = 1;\n", 'scripts/test-fx-hands.mjs': suites['scripts/test-fx-hands.mjs'], 'scripts/test-fx-two.mjs': suites['scripts/test-fx-two.mjs'], 'scripts/test-fx-waits.mjs': suites['scripts/test-fx-waits.mjs'] });
  const now = await late.with({ 'src/ready.js': LATER }), page = pageOf(now), still = await late.with({ 'src/ready.js': `${READY}// another word\n` });
  ok(exitOf(now) === 1 && !/CLEAN/.test(page) && now.late.red.length === 3 && page.includes('3 answer(s) read before they come') && page.includes('\nD · ANSWERS READ BEFORE THEY COME') && page.includes('\n  scripts/test-fx-hands.mjs:4 told(…) .ok — src/ready.js, which hands on ready\n') && page.includes('\n  data/bin/fx-tool:3 ready(…) .ok — src/ready.js\n') && /^BY EYE \(a hint, no verdict; [^\n]*ready of src\/ready\.js \(another function of that name answers at once\) at scripts\/test-fx-two\.mjs:4 \.ok$/m.test(page),
    `⑬ on the page: the finds with their line and whose function it is, a program of data/bin/ among them, what is for the eye in one line; exit ${exitOf(now)}`, page);
  ok(exitOf(still) === 0 && still.late.names.length === 0 && /· CLEAN ·/.test(pageOf(still)) && !/BY EYE/.test(pageOf(still)), `⑬ GREEN: the same tree with the function as it was: CLEAN, exit ${exitOf(still)}`, pageOf(still));
  const eyeOnly = await late.with({ 'src/ready.js': READY.replace('function ready(', 'async function ready('), 'scripts/test-fx-hands.mjs': `${HEAD}ok((await told('/x')).ok);\n`, 'data/bin/fx-tool': '#!/usr/bin/env node\n' });
  ok(exitOf(eyeOnly) === 0 && /· CLEAN ·/.test(pageOf(eyeOnly)) && /BY EYE/.test(pageOf(eyeOnly)), `⑬ what is only for the eye leaves the page CLEAN and the exit ${exitOf(eyeOnly)}`, pageOf(eyeOnly));
  const failed = lateOf({ world: { root: late.dir, textOf: () => LATER, git: () => ({ status: 0 }) }, base: late.base, changed: ['src/ready.js'] }), blind = { ...still, late: failed }, dumb = await late.with({ 'src/ready.js': `${LATER}const = ;\n` });
  ok(typeof failed.error === 'string' && exitOf(blind) === 3 && !/CLEAN/.test(pageOf(blind)) && last(blind).startsWith('NOT READ: 1 — the answers that come later now (') && dumb.late.dumb.join() === 'src/ready.js' && exitOf(dumb) === 3 && !/CLEAN/.test(pageOf(dumb)) && last(dumb).startsWith('NOT READ: 1 — ') && last(dumb).includes('the answers and the names in 1 file(s) no parser reads (src/ready.js)'), `⑬ a reading that failed, or a changed file no parser reads, is NOT READ (exit ${exitOf(blind)} / ${exitOf(dumb)}), never clean: ${last(dumb).slice(0, 90)}`, [failed, pageOf(blind), pageOf(dumb)]);
}

console.log('⑭ one name twice in one place');
{
  // the table two lanes put a line into: each side alone holds the name once, and git lays both
  const TABLE = "export const REDS = {\n  first: 1,\n  second: 2,\n};\nexport class Door { open() { return 1; } get at() { return 1; } set at(v) { } }\nexport function make() { function go() { return 1; } return go; }\nexport const OLD = { k: 1, k: 2 };\n";
  const twice = made('twice', { 'scripts/lib/fx-table.mjs': TABLE, 'src/map.js': 'module.exports = { a: 1 };\n', 'data/bin/fx-prog': '#!/usr/bin/env node\nconst t = { a: 1 };\nconsole.log(t);\n' });
  const tail = (r) => pageOf(r).split('\n').at(-1), finds = (r) => r.twice.red.map((x) => `${x.file}:${x.line} ${x.place} ${x.name} <${x.first}`);
  const one = await twice.with({ 'scripts/lib/fx-table.mjs': TABLE.replace('  second: 2,', '  second: 2,\n  first: 3,') }), page = pageOf(one);
  ok(finds(one).join() === 'scripts/lib/fx-table.mjs:4 key first <2' && exitOf(one) === 1 && !/CLEAN/.test(page) && page.includes('1 name(s) twice in one place') && page.includes('\nN · ONE NAME TWICE IN ONE PLACE') && page.includes('  scripts/lib/fx-table.mjs:4 a key of one object literal «first» — it stood already at line 2, and that line is lost'),
    `⑭ a name laid a second time into a suite's table is a find with both its lines, exit ${exitOf(one)}; the one that stood twice before the range is none`, page);
  const three = await twice.with({ 'scripts/lib/fx-table.mjs': TABLE.replace('get at() {', 'open() { return 2; } get at() {').replace('return go;', 'function go() { return 2; } return go;').replace('k: 2 }', 'k: 2, k: 3 }'), 'src/map.js': "module.exports = { a: 1, 'a': 2 };\n", 'data/bin/fx-prog': '#!/usr/bin/env node\nconst t = { a: 1, a: 2 };\nconsole.log(t);\n' });
  ok(finds(three).sort().join(' | ') === ['data/bin/fx-prog:2 key a <2', 'scripts/lib/fx-table.mjs:5 member open <5', 'scripts/lib/fx-table.mjs:6 function go <6', 'scripts/lib/fx-table.mjs:7 key k <7', 'src/map.js:1 key a <1'].join(' | '),
    '⑭ a member of one class, a function of one body, a key once more than at the base, the product and a program of data/bin/ without an ending: each a find', finds(three));
  const still = await twice.with({ 'scripts/lib/fx-table.mjs': TABLE.replace('  second: 2,', '  second: 2,\n  third: 3,').replace('const OLD', 'const MORE = { first: 1 };\nexport const OLD') });
  ok(finds(still).length === 0 && exitOf(still) === 0 && /· CLEAN ·/.test(pageOf(still)), `⑭ GREEN: a new name, a getter beside its setter, one name in two literals, the base's own doubled one: CLEAN, exit ${exitOf(still)}`, pageOf(still));
  const failed = twiceOf({ world: { root: twice.dir, textOf: () => TABLE, git: () => { throw new Error('no git'); } }, base: twice.base, changed: ['scripts/lib/fx-table.mjs'] }), blind = { ...still, twice: failed };
  ok(failed.error === 'no git' && exitOf(blind) === 3 && !/CLEAN/.test(pageOf(blind)) && tail(blind).startsWith('NOT READ: 1 — the names that stand twice ('), `⑭ a reading that failed is NOT READ (exit ${exitOf(blind)}), never clean`, [failed, tail(blind)]);
}

report();
