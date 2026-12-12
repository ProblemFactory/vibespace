#!/usr/bin/env node
// test-harness-add-census — THE FENCE CENSUS OF A HARNESS IS ONE CHECKLIST (lane harness-add-census, 2026-10-20; the owner
// 「harness测试改进也做一下吧」; B-? measured on lane antigravity-harness §7 «Traps hit»: eleven fences met one red at a time).
// The engine is scripts/harness-fences.mjs (the generator scripts/harness-new.mjs imports the same row kinds). Here:
//   §1 the REAL registry over the real tree ⇒ green (or a real fence lacks an id today — add the row, never an exemption);
//      the fence TABLE printed (file → shape → the ids it names), the row kinds, the rules
//   §2 THE RED CONTROL: a minimal descriptor (`zz-probe`, the REQUIRED keys, a fake wrapper) register()ed in a FRESH
//      registry (this process, its src/ modules loaded again, the cache put back) ⇒ the census names EXACTLY the fences that lack it — every table site, every applicable row kind — and
//      the Antigravity lane's eleven traps are all among them, by file; the built-ins stay green beside it
//   §3 MUTANTS: a fence's row deleted for an existing id ⇒ RED naming the file and the row (a test's id list, a cli-registry
//      EXCLUDED row, a kb-features table row, the §78 family list); a dead exemption ⇒ RED; a rule's needle gone ⇒ RED
//   §4 the derivations cross-checked against the suites that pin them (the roster count); the scan's own controls (a
//      planted table is seen, the same text in a comment is not, two ids are no table); this suite is no fence itself
// B-7e49 (主开发 r11353): §2 THE RED CONTROL, §3's mutants (b)–(g) and §5's MUTANT run in the heavy twin test-harness-add-census-reds,
// moved word for word; both read the registry, the scan set, §1's census, the mutant runner and §5's generator plan from the one
// world scripts/harness-add-census-world.mjs. This file still goes red in the fast tier: §3 (a), a deleted fence row in a test's id
// list ⇒ RED naming the file and the row (the ONE cheap red kept here), §4's planted controls, and §5's inline-ok template RED.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { scratch } from './scratch.mjs';
import { census, harnessNames, FENCE_EXEMPT, ROW_KINDS, RULES, tableSites, mdTables } from './harness-fences.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { REPO, pass, fail, ok, read, DESCS, IDS, FILES, real, mutant, G, o, p, gen, run2 } from './harness-add-census-world.mjs';   // THE ONE WORLD of the suite and its heavy twin (B-7e49, 主开发 r11353)


// ── §1 the real registry ────────────────────────────────────────────────────────────────────────────────────────────
console.log('§1 the real registry over the real tree');
ok(FILES.length > 900 && gateOf(FILES.every((f) => /^(?:scripts|src)\//.test(f))) && !FILES.some((f) => f.startsWith('scripts/fixtures/')), `the scan set is git ls-files over scripts/** + src/** (${FILES.length} files; fixtures excepted)`);
ok(real.sites.length >= 30, `the tree holds ${real.sites.length} harness-keyed table sites (≥ 30: the census is non-vacuous)`, real.sites.length);
ok(verdictOf(real.ok), `every registered harness (${IDS.join(', ')}) is in every fence, or exempt with a reason — ${real.missing.length} missing, ${real.rows.length} row(s), ${real.dead.length} dead exemption(s), rules alive ${real.rules.filter((r) => r.alive).length}/${real.rules.length}`, real.checklist.filter((l) => !l.startsWith('rule · ')));
const byShape = {}; for (const s of real.sites) byShape[s.shape] = (byShape[s.shape] || 0) + 1;
console.log(`    the fence table (${real.sites.length} sites; shapes ${JSON.stringify(byShape)}):`);
for (const s of real.sites) console.log(`      ${s.file}:${s.line}  ${s.shape.padEnd(11)} ${s.decl.slice(0, 32).padEnd(32)} [${s.found.join(' ')}]${s.countPins.length ? '  pin ' + s.countPins.map((p) => p.text).join(',') : ''}`);
console.log(`    the row kinds (${ROW_KINDS.length}): ${ROW_KINDS.map((k) => k.kind).join(' · ')}`);
console.log(`    the rules (${RULES.length}): ${RULES.map((r) => path.basename(r.suite)).join(' · ')}`);
ok(verdictOf(FENCE_EXEMPT.every((e) => e.file && e.needle && Array.isArray(e.ids) && e.ids.length && e.ids.every((id) => IDS.includes(id)) && e.why && e.why.length > 20)), `every exemption names a file, a needle, registered ids and a reason (${FENCE_EXEMPT.length} rows)`);
ok(verdictOf(real.rules.every((r) => r.alive)), 'every rule\'s needle is alive in its suite (a renamed rule is noticed)', real.rules.filter((r) => !r.alive).map((r) => r.suite));
ok(gateOf(real.sites.some((s) => s.file === 'scripts/id-branch-census.mjs')) && gateOf(real.sites.some((s) => s.file === 'scripts/ci.mjs' && s.decl === 'REAL_PROGRAMS')) && verdictOf(real.sites.some((s) => s.file === 'src/backend-caps.js')), 'the fences the Antigravity lane never saw are sites: the §78 family list, the gate\'s real-program alternation, the caps registry');
ok(verdictOf(real.sites.some((s) => s.file === 'scripts/test-quota-source.mjs' && s.countPins.some((p) => p.n === IDS.length))), `a count pin beside a table is named with it (test-quota-source's ids().length === ${IDS.length})`);
{ // §1b the shapes by example: object / list / rows / regex / alternation
  const want = { object: 'src/backend-caps.js', list: 'scripts/test-quota-source.mjs', rows: 'src/lib/manage-agents.js', regex: 'scripts/test-global-search.mjs', alternation: 'scripts/ci.mjs' };
  ok(verdictOf(Object.entries(want).every(([shape, file]) => real.sites.some((s) => s.shape === shape && s.file === file))), `every table shape is found by example: ${Object.entries(want).map(([s, f]) => `${s} (${f})`).join(', ')}`);
}

// lane fable-52-cli-321 r6: a new harness's caps row DECLARES whether its server states the chat's model facts — harness-new's
// templates name the row (`modelFacts`), and every built-in row carries it as a boolean (the chip reads that row, never a key)
{
  const tpl = fs.readFileSync(path.join(REPO, 'scripts/harness-new.mjs'), 'utf8');
  const { BACKEND_CAPS } = (await import('node:module')).createRequire(import.meta.url)(path.join(REPO, 'src/backend-caps.js'));
  ok((tpl.match(/'modelFacts'/g) || []).length >= 2 && verdictOf(Object.values(BACKEND_CAPS).every((r) => typeof r.modelFacts === 'boolean')), 'the harness-add checklist names the `modelFacts` capability (both harness-new templates) and every built-in caps row declares it as a boolean', Object.keys(BACKEND_CAPS).filter((id) => typeof BACKEND_CAPS[id].modelFacts !== 'boolean'));
}

// ── §3 MUTANTS ──────────────────────────────────────────────────────────────────────────────────────────────────────
console.log('§3 MUTANTS: a deleted fence row, a dead exemption, a dead rule needle ⇒ RED by name');
{ // (a) a test's id list
  const rel = 'scripts/test-quota-source.mjs', src = read(rel), cut = src.replace("'opencode', 'antigravity']", "'opencode']");
  ok(cut !== src, '(a) the mutant text differs (the roster list loses antigravity)');
  const m = mutant({ [rel]: cut });
  ok(!m.ok && m.missing.length === 1 && m.missing[0].file === rel && m.missing[0].id === 'antigravity' && gateOf(m.checklist[0].startsWith(`${rel}:`)) && verdictOf(m.checklist[0].includes("add 'antigravity'")), '(a) RED: the file and the row are named, nothing else moves', m.checklist.slice(0, 2));
}

// ── §4 derivations + the scan's own controls ────────────────────────────────────────────────────────────────────────
console.log('§4 the derivations cross-checked; the scan\'s controls; this suite is no fence');
{
  const names = DESCS.map(harnessNames);
  const roster = RULES.find((r) => r.suite === 'scripts/test-codex-pool.mjs');
  const pinned = /count\(ma, \/\\\.sort\\\(rosterSort\\\)\/g\) === (\d+)/.exec(read(roster.suite));
  ok(gateOf(pinned) && Number(pinned[1]) === roster.derive(names), `the roster count test-codex-pool pins (${pinned && pinned[1]}) = the harnesses with creds (${roster.derive(names)}: ${names.filter((n) => n.hasCreds).map((n) => n.id).join(', ')})`);
  const ag = names.find((n) => n.id === 'antigravity'), cl = names.find((n) => n.id === 'claude'), sh = names.find((n) => n.id === 'shell');
  ok(ag.program === 'agy' && ag.keys.join(',') === 'antigravity,agy' && cl.program === 'claude' && cl.keys.join(',') === 'claude' && sh.program === null && sh.keys.join(',') === 'shell', 'harnessNames: the program is exe.command / acp.command (agy), the id for a chat harness without one, none for a terminal');
  ok(ag.category === 'Antigravity CLI' && cl.category === 'Claude' && sh.category === null && ag.brand === '/brand/antigravity.svg', 'harnessNames: the settings category (the i18n key the Settings window needs) and the brand come off the descriptor');
  ok(verdictOf(real.sites.find((s) => s.file === 'scripts/ci.mjs' && s.decl === 'REAL_PROGRAMS').found.includes('antigravity')), "a site keyed by PROGRAM names (ci.mjs REAL_PROGRAMS: agy) credits the harness whose program it is");
}
{ // the scan's controls
  const names = DESCS.map(harnessNames), four = IDS.slice(0, 4);
  const planted = `const T = { ${four.map((id) => `${id}: 1`).join(', ')} };\n`;
  const inComment = `// ${four.map((id) => `${id}: 1`).join(', ')}\nconst T = {};\n`;
  const two = `const T = [${IDS.slice(0, 2).map((id) => `'${id}'`).join(', ')}];\n`;
  const sw = `switch (x) { ${four.map((id) => `case '${id}': break;`).join(' ')} }\n`;
  const re = `const R = /^(${four.join('|')})$/;\n`;
  const rows = `const R = [${four.map((id) => `{ backend: '${id}', n: 1 }`).join(', ')}];\n`;
  ok(tableSites('src/zz.js', planted, names).length === 1 && tableSites('src/zz.js', planted, names)[0].shape === 'object' && tableSites('src/zz.js', planted, names)[0].found.length === 4, 'NEGATIVE CONTROL: a planted object keyed by four ids is a site (object, 4 found)');
  ok(tableSites('src/zz2.js', inComment, names).length === 0, '…the same words in a COMMENT are no table (acorn drops comments)');
  ok(tableSites('src/zz3.js', two, names).length === 0, '…a list of two ids is no table (three is the bound)');
  ok(tableSites('src/zz4.js', sw, names).length === 1 && tableSites('src/zz4.js', sw, names)[0].shape === 'switch', '…a switch on four ids is a site (switch)');
  ok(tableSites('src/zz5.js', re, names).length === 1 && tableSites('src/zz5.js', re, names)[0].shape === 'regex', '…a regex alternation of four ids is a site (regex)');
  ok(tableSites('src/zz6.js', rows, names).length === 1 && tableSites('src/zz6.js', rows, names)[0].shape === 'rows', '…rows carrying backend: ids are a site (rows)');
  const md = `| harness | x |\n|---|---|\n${four.map((id) => `| **${id}** (x) | y |`).join('\n')}\n`;
  ok(mdTables(md, names).length === 1 && mdTables(md, names)[0].ids.length === 4 && mdTables('| a | b |\n|---|---|\n| claude | 1 |\n', names).length === 0, '…a markdown table whose first cells name four ids is a harness table; one id is not');
}
ok(!real.sites.some((s) => /scripts\/(?:test-harness-add-census|harness-fences|harness-new)\.mjs$/.test(s.file)), 'this suite, the engine and the generator are no fence themselves (no id table of their own — they derive)');

// ── §5 THE GENERATOR (scripts/harness-new.mjs) ──────────────────────────────────────────────────────────────────────
console.log('§5 the generator: its plan satisfies every row kind in memory; the rows deleted ⇒ RED with the probe\'s checklist');
{
  ok(Object.keys(p.writes).length >= 6 && Object.keys(p.edits).length >= 8 && verdictOf(Object.keys(p.edits).every((f) => fs.existsSync(path.join(REPO, f)))), `the plan (in memory, nothing written): ${Object.keys(p.writes).length} new files, ${Object.keys(p.edits).length} edited tracked files — row kinds ${p.kinds.join(' · ')}`);
  const r = run2({ ...p.writes, ...p.edits });
  ok(r.rows.length === 0 && r.dead.length === 0 && verdictOf(r.rules.every((x) => x.alive)), 'the plan satisfies EVERY row kind (no row left for zz-gen; the built-ins untouched; no exemption died)', r.rows);
  ok(r.missing.length > 0 && gateOf(r.missing.every((m) => m.id === gen.id)) && r.missing.length === r.sites.length, `what is LEFT is exactly the id-keyed tables (${r.missing.length} sites — judgment no generator fakes: caps, META, settings, the suites' rosters)`);
  const refuses = (args) => { try { G.parseArgs(args); return false; } catch { return true; } };
  ok(gateOf(refuses(['ZZ-gen', '--label', 'x', '--wrapper', 'data/bin/x.js'])) && gateOf(refuses(['zz', '--wrapper', 'data/bin/x.js'])) && gateOf(refuses(['zz', '--label', 'x', '--kind', 'chat'])) && gateOf(refuses(['zz', '--label', 'x', '--kind', 'pty', '--bogus'])) && !refuses(['zz', '--label', 'x', '--kind', 'pty']) && G.descriptorOf(G.parseArgs(['zz', '--label', 'x', '--kind', 'pty'])).kind === 'terminal', 'the arguments are judged: a slug id, a label, a data/bin wrapper for a chat / acp harness, no unknown flag; pty = a terminal descriptor');
  const sk = G.skeletons(o);
  ok(gateOf(/module\.exports = \{/.test(sk['src/harnesses/zz-gen.js'])) && gateOf(['id', 'label', 'kind', 'caps', 'Adapter', 'adapterConfig', 'wrapper'].every((k) => new RegExp(`^  ${k}:`, 'm').test(sk['src/harnesses/zz-gen.js']))) && (sk['src/harnesses/zz-gen.js'].match(/TODO/g) || []).length >= 8 && verdictOf(/test-harness-contract/.test(sk['src/harnesses/zz-gen.js'])), 'the descriptor skeleton declares the REQUIRED keys and names the contract at every TODO');
  // B-1747 part 2 (the coordinator's r1347): the generated suite takes THE ONE GUARDED HELPER — it imports checker() and defines
  // no inline helper the census reads. RED: the generator's earlier template (an inline ok), anchored.
  const CC = await import('./lib/check.mjs'), { anchored } = await import('./scratch.mjs'), { mutantCopies } = await import('./mutant-copy.mjs');
  const testSk = (S) => S['scripts/test-zz-gen-harness.mjs'] || '', K = 'const';   // (the planted helper spelled in pieces: the census reads this file too)
  const guardedSk = (S) => /^import \{ checker \} from '\.\/lib\/check\.mjs';$/m.test(testSk(S)) && CC.helperDefs(testSk(S)).length === 0;
  const oldTpl = anchored(fs.readFileSync(path.join(REPO, 'scripts/harness-new.mjs'), 'utf8'), 'const { ok, report } = checker();', `let pass = 0, fail = 0;\n${K} ok = (c, n, e) => { if (c) { pass++; } else { fail++; console.error('  ✗ ' + n); } };`, 'the earlier template: an inline ok');
  const Gold = await import(pathToFileURL(mutantCopies('harness-add-tpl', REPO).write('scripts/harness-new.mjs', oldTpl, 'inline-ok')).href);
  ok(gateOf(guardedSk(sk)) && !guardedSk(Gold.skeletons(o)), 'the generated suite imports checker() and defines no inline helper (RED: the earlier template\'s inline ok)', { now: testSk(sk).split('\n').filter((l) => /checker|ok = /.test(l)), old: testSk(Gold.skeletons(o)).split('\n').filter((l) => /checker|ok = /.test(l)) });
}
console.log(`\n${fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`}`);
process.exit(fail ? 1 : 0);
