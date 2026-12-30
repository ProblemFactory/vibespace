#!/usr/bin/env node
// THE RELEASE GATE'S OWN GATE, PART 11 OF 11 — §8c HOSTS (主开发 r10884 / r10893, lane bl-ci, 2026-12-09). test-ci-gate-shards read
// 8970 / 9084 ms alone at bf729ee06, inside one second of the fast bound. A never-lined probe (d04dd4058, run d04dd4058-20261209214027-both)
// marked each block: §8b took 3035 / 3061 ms and §8c 6086 / 6049 ms, most of it the push road's handed rows (about 3.0 s: their CLI
// children and a mutant copy of ci.mjs) and the CLI (about 2.2 s). §8c moves here whole, its text word for word; test-ci-gate-shards
// keeps §8b. What the parts share is scripts/ci-gate-kit.mjs.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import './scratch.mjs';   // THE ORDER (r1857): scratch.mjs is the first import after node's own
import { SUITES, EXCLUDED, censusFindings, listSuiteFiles, heavyBlocker, machineGlobalFixtures, defaultLockPath, killedFromOutside, OUTSIDE_SIGNALS, scratchOrphans, judgeScratch, liveScratchPaths, SCRATCH_ROOT_RE, REAP_NAMES, reapReport, reapByHand, scratchRootsOf, ROOT_ENV, argvScratchRoots, PRODUCT_ROOT_RE, FAST_DISQUALIFIERS, FAST_MAX_MS, fastRuleFindings, FAST_SUM_CAP_MS } from './ci.mjs';
import { pathToFileURL } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { GIT_REDIRECTORS, gitEnvFrom } from './git-env.mjs';
import { REPO, GIT_ENV, ok, tmpDirs, mktmp, git, makeRepo, commit, STUB_SLICE, stubGateRepo, writeMarker, report } from './ci-gate-kit.mjs'; // the shared kit (lane fast-tier-ratchet: the gate is seven ≤ 10 s parts)

try {

// ── §8c HOSTS: the heavy tier on two runners (lane ci-aidev-desktop-batch, design q-038 step ①, 2026-10-14) ──
// The hosted Actions shards run what a hosted runner can; the self-hosted DESKTOP batch (AIDev, ci-remote.mjs --batch
// desktop) runs the suites that drive xpra / Xvfb / x11vnc / LibreOffice or a real binary the hosted image lacks. The
// split is DERIVED from each suite's code (ci.mjs hostOf) — this section holds it to a partition, every self-hosted
// suite to the program that put it there, the provision script to a row per program, the hosted shards to THE SHARD
// LAW (packed by need, each need inside the job's bound — r9742), the hub to its LOAD RULE (4 lanes; no full tier by day), the lanes to their
// private env; and PRINTS the derivation against the design's census with a computed reason per differing name.
console.log('\n§8c hosts — the self-hosted desktop batch + the hosted shards partition the tier, each shard inside its bound; the hub\'s LOAD RULE');
{
  const C = await import('./ci.mjs');
  const heavy = SUITES.filter((s) => s.tier === 'heavy');
  const srcMemo = new Map();   // THE SHARD LAW's plans read the hosted set's sources several times: each file is read ONCE (the row's 10 s rule)
  const srcOf = (name) => { if (!srcMemo.has(name)) { let x = ''; try { x = fs.readFileSync(path.join(REPO, 'scripts', name + '.mjs'), 'utf-8'); } catch { } srcMemo.set(name, x); } return srcMemo.get(name); };
  const fxMemo = new Map(), fxOf = (src) => { if (!fxMemo.has(src)) fxMemo.set(src, machineGlobalFixtures(src)); return fxMemo.get(src); };   // …and each one's fixtures are judged once
  const readR = (f) => { try { return fs.readFileSync(path.join(REPO, f), 'utf-8'); } catch { return ''; } };
  const names = (l) => l.map((s) => s.name);
  // THE FIVE ci.mjs CHILDREN, STARTED TOGETHER (主开发 r13177, the speed units, lane bl-ci): each asks the CLI its one real question in a
  // fresh child of its own — the same argv, cwd and env as when they ran one after another — and is AWAITED where its answer is judged
  // below, so they overlap each other and the in-process plans; they share no state (each only reads the tree)
  const cliAsync = (args) => new Promise((resolve) => {
    let stdout = '', stderr = '';
    const c = spawn(process.execPath, [path.join(REPO, 'scripts', 'ci.mjs'), ...args], { cwd: REPO, env: { ...process.env, ...GIT_ENV }, stdio: ['ignore', 'pipe', 'pipe'] });
    c.stdout.setEncoding('utf-8'); c.stderr.setEncoding('utf-8'); c.stdout.on('data', (d) => { stdout += d; }); c.stderr.on('data', (d) => { stderr += d; });
    c.on('error', (e) => resolve({ status: null, stdout, stderr: `${stderr}${e && e.message}` }));
    c.on('close', (status) => resolve({ status, stdout, stderr }));
  });
  const N0 = (C.workflowShardsAt(readR('.github/workflows/ci.yml')) || {}).n || 0;   // the slice-4 child's shard count (the same read as N below)
  const KIDS = { askOk: cliAsync(['--list-affected', '--range=HEAD..HEAD', '--host=handed:driver']), askBy: cliAsync(['--list-affected', '--range=HEAD..HEAD', '--host=by-word:cli-fence']),
    hosts: cliAsync(['--hosts']), laptop: cliAsync(['--heavy', '--host=laptop', '--shard', '1/6', '--dry-run']), d4: cliAsync(['--heavy', '--host=hosted', '--shard', `4/${N0}`, '--dry-run']) };
  const plan = C.hostPlan(heavy, { sourceOf: srcOf });
  const three = [...names(plan.desktop), ...names(plan.binary), ...names(plan.hosted)];
  ok(three.length === heavy.length && new Set(three).size === heavy.length && heavy.every((s) => three.includes(s.name)) && plan.self.length === plan.desktop.length + plan.binary.length,
    `the hosts PARTITION the heavy tier: ${plan.desktop.length} desktop + ${plan.binary.length} binary (self-hosted ${plan.self.length}) + ${plan.hosted.length} hosted = ${heavy.length}, each once`);
  ok(plan.desktop.length >= 25 && plan.binary.length >= 5 && plan.hosted.length >= 200 && names(plan.desktop).filter((n) => /^test-desktop-xpra-window-/.test(n)).length >= 4 && names(plan.binary).includes('test-opencode-s9'),
    'non-vacuous: the xpra giant\'s parts are desktop, the real opencode serve is binary, most of the tier is hosted');
  ok(!plan.problems.length, `no row's host declaration is refused (${plan.problems.join(' | ') || 'none declared wrong'})`);
  const unnamed = plan.self.filter((s) => { const v = plan.verdicts.get(s.name); return v.declared ? !v.why : !v.programs.length; });
  ok(!unnamed.length, `every self-hosted suite names the program that puts it there (or declares what it reaches) — ${unnamed.map((s) => s.name).join(', ') || plan.self.length + ' suites'}`);
  // the provision script: a PROGRAMS row for every program the self-hosted set runs
  const prov = readR('scripts/ci-provision-aidev.sh');
  const rowsOf = (txt) => { const m = /PROGRAMS='([^']*)'/.exec(txt); return m ? m[1].split('\n').map((l) => l.trim().split(/\s+/)[0]).filter(Boolean) : []; };
  const needed = [...new Set(plan.self.flatMap((s) => plan.verdicts.get(s.name).programs))].sort();
  ok(needed.length >= 6 && needed.every((p) => rowsOf(prov).includes(p)), `scripts/ci-provision-aidev.sh has a PROGRAMS row for every program the self-hosted set runs (${needed.join(', ')}${needed.filter((p) => !rowsOf(prov).includes(p)).length ? ' — MISSING ' + needed.filter((p) => !rowsOf(prov).includes(p)).join(', ') : ''})`);
  const XP = ['xp', 'ra'].join('');
  const cut = prov.replace(new RegExp(`(PROGRAMS='|\\n)${XP} ${XP}\\n`), '$1');
  ok(rowsOf(cut).length > 5 && needed.filter((p) => !rowsOf(cut).includes(p)).join() === XP, `CONTROL: the provision list without its ${XP} row is red for ${XP} alone`);
  ok(/apparmor_restrict_unprivileged_userns = 0/.test(prov) && /\/etc\/sysctl\.d\//.test(prov) && /apt-mark hold/.test(prov) && /fonts-noto-core/.test(prov),
    'the provision persists the ONE sysctl (B-4260 userns), pins + holds xpra, installs the hub\'s default sans (fonts-noto-core)');
  // the design's census, printed with a computed reason per differing name
  const q = readR('scripts/fixtures/ci-hosts-q038.txt').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const diff = C.hostDesignDiff(plan, q);
  for (const x of diff.onlyThere) console.log(`    − ${x.name}: ${x.why}`);
  for (const x of diff.onlyHere) console.log(`    + ${x.name}: ${x.why}`);
  for (const x of diff.split) console.log(`    = ${x.name}: split by § into ${x.parts.join(', ')}`);
  ok(q.length === 67 && [...diff.onlyThere, ...diff.onlyHere].every((x) => x.why && !/not a heavy suite/.test(x.why)),
    `the design's census (${q.length}) vs the derivation: ${diff.onlyThere.length} there only, ${diff.onlyHere.length} here only — each with its computed reason (printed above)`);
  const xw = diff.split.find((x) => x.name === 'test-desktop-xpra-window');
  ok(!!xw && xw.parts.length >= 4 && xw.parts.every((p) => names(plan.desktop).includes(p)) && !diff.onlyHere.some((x) => xw.parts.includes(x.name)),
    `the design's xpra giant reads as SPLIT (q-038 ②): ${xw ? xw.parts.length + ' parts, each desktop, none listed as a newer suite' : 'NOT FOUND'}`);
  const gone = C.hostDesignDiff(plan, [...q, 'test-not-a-suite-anywhere']).onlyThere.find((x) => x.name === 'test-not-a-suite-anywhere');
  const offSide = C.hostDesignDiff({ ...plan, self: plan.self.filter((s) => s.name !== (xw && xw.parts[0])) }, q).onlyThere.find((x) => x.name === 'test-desktop-xpra-window');
  ok(!!gone && /not a heavy suite/.test(gone.why) && !!offSide && /NOT self-hosted/.test(offSide.why),
    'CONTROL: a listed name with no suite and no family is still "not a heavy suite"; a family part off the self-hosted side is named');
  // the rule through its own shapes — ASSEMBLED, so this file's text runs none of them (THE TIER RULE reads it too)
  const P_ = { cx: ['co', 'dex'].join(''), oc: ['open', 'code'].join(''), bw: ['bw', 'rap'].join(''), rc: ['rcl', 'one'].join(''), fz: '/dev/' + 'fuse', cv: ['command', '-v'].join(' '), xs: ['startX', 'Server'].join('') };
  const H = (code, row = {}) => C.hostOf(row, code);
  ok(H(`const p = spawn('${XP}', ['start', ':9']);`).host === 'desktop' && H(`await D.${P_.xs}({ bin: 'X' });`).host === 'desktop',
    'NEG: a suite whose code names a desktop program (or starts an X server through desktop-display) is desktop');
  ok(H(`execSync('${P_.cv} ${P_.cx}');`).programs.join() === P_.cx && H(`spawn('${P_.oc}', ['serve']);`).programs.join() === P_.oc && H(`dm.open({ cmd: '${P_.bw}' });`).programs.join() === P_.bw
    && H(`const R = path.join(repo, 'data/bin/${P_.rc}');`).programs.join() === P_.rc && H(`fs.existsSync('${P_.fz}')`).programs.join() === P_.rc && H(`execSync('${P_.cv} ${P_.cx}');`).host === 'binary',
    'NEG: a binary by a probe, a literal command, a cmd: field, a path ending in it, /dev/fuse — binary');
  const cmt = H(`// no ${XP} on this box\nconst a = 1;`);
  ok(cmt.host === 'hosted' && cmt.mentions.includes(XP) && H(`effortDisplay('${P_.cx}', 'ultra'); const m = { backend: '${P_.oc}' };`).host === 'hosted',
    'NON-HITS: a program named only in a comment, a harness id, a backend name — hosted (the design census\'s over-reads)');
  ok(H('', { host: 'desktop', hostWhy: 'reaches it through src/desktop-display.js' }).host === 'desktop'
    && /toward the self-hosted side only/.test(H(`spawn('${XP}');`, { host: 'hosted' }).problems.join()) && H(`spawn('${XP}');`, { host: 'hosted' }).host === 'desktop'
    && /without a hostWhy/.test(H('', { host: 'binary' }).problems.join()) && /none of/.test(H('', { host: 'laptop', hostWhy: 'x' }).problems.join()),
    'a DECLARED host moves a suite toward the self-hosted side only; \'hosted\' over a derived verdict, a reasonless or unknown host is a problem (and moves nothing)');
  // A STAND-IN's FACT, DECLARED AND PROVEN (主开发 r10695, lane bl-ci): planted both ways. The program named ONLY as a facts key, a read of
  // that key and the path literal that is its value, under a declaration: hosted; the same code with no declaration: desktop, as today;
  // the same word in a start, in a probe, as a call's value: desktop AND a problem; a declaration the code names nowhere, or one with
  // no standInWhy: a problem. Every shape ASSEMBLED, so this file's text names no program a run.
  { const SI = { standIn: [XP], standInWhy: 'a stand-in display keeper is handed bins.' + XP + ' as a fact; nothing starts it' };
    const FACT = `const keeper = K.create({ facts: async () => ({ bins: { ${XP}: '/usr/bin/${XP}', xauth: '/usr/bin/xauth' } }) });\nif (!f.bins.${XP}) say('none');\nconst b = f.bins['${XP}'];\n`;
    const fact = H(FACT, SI), bare = H(FACT);
    ok(bare.host === 'desktop' && fact.host === 'hosted' && !fact.problems.length && fact.standIn.join() === XP && !fact.programs.includes(XP),
      `A STAND-IN's FACT (r10695): a program named ONLY as a facts key, a read of that key and the path literal its value is dropped by its row's declaration — hosted (${fact.host}); with no declaration the same code is ${bare.host}, as today`);
    const inStart = H(FACT + `spawn('${XP}', ['start']);\n`, SI), inProbe = H(FACT + `execSync('${P_.cv} ${XP}');\n`, SI), asValue = H(FACT + `launch({ bin: '${XP}' });\n`, SI);
    const none = H('const a = 1;\n', SI), noWhy = H(FACT, { standIn: [XP] }), notDesk = H(FACT, { standIn: ['no-such-program'], standInWhy: 'x' });
    ok([inStart, inProbe, asValue].every((v) => v.host === 'desktop' && !v.standIn.length && v.problems.some((x) => /names it otherwise/.test(x)))
      && /names it nowhere/.test(none.problems.join()) && /without a standInWhy/.test(noWhy.problems.join()) && noWhy.host === 'desktop' && /no desktop program/.test(notDesk.problems.join()),
      'CONTROL: the same word in a start, in a probe, as a call\'s value keeps the verdict desktop AND makes the declaration a problem; a declaration the code names nowhere, one with no standInWhy (which drops nothing), one naming no desktop program — each a problem'); }
  // A DECLARATION HOLDS ONLY WHERE EVERY START IS THE NODE BINARY ITSELF (主开发 r10884, lane bl-ci): a read of the key handed to a start
  // had every mention in a fact's form, so it passed; now every start of the code is read, and one whose program is not the node binary
  // itself makes the declaration a problem. Planted both ways, every start word and module name ASSEMBLED from pieces.
  { const SI = { standIn: [XP], standInWhy: 'a stand-in display keeper is handed bins.' + XP + ' as a fact; nothing starts it' };
    const SP = ['sp', 'awn'].join(''), SPS = SP + 'Sync', EF = ['exec', 'File'].join(''), EX = ['ex', 'ec'].join(''), FK = ['fo', 'rk'].join('');
    const CPM = ['node:child', 'process'].join('_'), NODE = ['process', 'execPath'].join('.'), read = `f.bins.${XP}`;
    const FACT = `const keeper = K.create({ facts: async () => ({ bins: { ${XP}: '/usr/bin/${XP}' } }) });\nconst f = await keeper.facts();\n`;
    const straightCode = FACT + `${SP}(${read}, ['--start']);\n`, namedCode = FACT + `const bin = ${read};\n${SPS}(bin, []);\n`;
    const straight = H(straightCode, SI), named = H(namedCode, SI);
    const inForms = C.standInRead(straightCode, XP).other.length === 0 && C.standInRead(namedCode, XP).other.length === 0;
    const notNode = (v) => v.host === 'desktop' && !v.standIn.length && v.problems.some((x) => /not the node binary itself/.test(x));
    ok(inForms && notNode(straight) && notNode(named) && !straight.problems.some((x) => /names it otherwise/.test(x)),
      `A START WHOSE PROGRAM IS NOT THE NODE BINARY (r10884): a read of the key handed straight to a start, or kept in a name and the name started — every mention in a fact's form (${inForms}) — keeps the verdict (${straight.host} / ${named.host}) and makes the declaration a problem`);
    const holds = H(FACT + `${SP}(${NODE}, [stub]);\n${SPS}(${NODE}, ['-e', '0']);\n${FK}(path.join(dir, 'keeper.mjs'), []);\n`, SI);
    ok(holds.host === 'hosted' && !holds.problems.length && holds.standIn.join() === XP,
      `HELD: a suite of stand-ins whose every start is the node binary itself (a ${SP} and a ${SPS} of ${NODE}, a ${FK}) keeps its declaration — ${holds.host}`);
    const others = [
      H(FACT + `import { ${SP} as run } from '${CPM}';\nrun(${read});\n`, SI),
      H(FACT + `import * as cp from '${CPM}';\ncp.${EF}(${read}, []);\n`, SI),
      H(FACT + `const cp = require('${CPM}');\ncp.${EX}(${NODE} + ' keeper.mjs');\n`, SI),
      H(FACT + `const run = promisify(${EF});\nawait run(${read});\n`, SI),
      H(FACT + `${FK}('keeper.mjs', [], { execPath: ${read} });\n`, SI),
    ];
    const bare = H(straightCode);
    ok(others.every(notNode) && bare.host === 'desktop' && !bare.problems.length,
      `CONTROL: each other start form makes the declaration a problem — a name bound from child_process, a member ${EF}, an ${EX} of a line naming ${NODE} (a shell, never the node binary), a start name handed on, a ${FK} with an execPath of its own; with no declaration the same code is desktop with no problem, as today`); }
  // A STAND-IN OF AN AGENT PROGRAM, DECLARED AND PROVEN (主开发 r19540, lanes bl-ci + bl-design): the row's declaration drops the program only where the
  // shared check (scripts/lib/standin-reach.mjs) is asked in the suite's own text, for that name, in front of its first start. Every program's name and
  // start word ASSEMBLED, as above. The text that the census accepts is then RUN, as a suite of its own over folders of this one.
  { const oc = P_.oc, cx = P_.cx, SP = ['sp', 'awn'].join(''), NODE = ['process', 'execPath'].join('.'), SI = { standIn: [oc], standInWhy: 'a script of the suite answers for it' };
    const HEAD = `import fs from 'node:fs';\nimport path from 'node:path';\nimport { ${SP} } from '${['node:child', 'process'].join('_')}';\n`, IMP = `import { standInsOnly } from './lib/standin-reach.mjs';\n`;
    const MADE = `const ROOT = process.argv[2], BIN = path.join(ROOT, 'bin'), env = { PATH: BIN + path.delimiter + process.argv[3] };\nfs.mkdirSync(BIN); fs.writeFileSync(path.join(BIN, '${oc}'), '#!/bin/sh\\n', { mode: 0o755 });\n`;
    const ASK = `standInsOnly({ names: ['${oc}'], searchPath: env.PATH, roots: [ROOT] });\n`, GO = `${SP}(${NODE}, ['-e', 'require("fs").writeFileSync(process.argv[1], "")', path.join(ROOT, 'started')], { env });\n`;
    const good = HEAD + IMP + MADE + ASK + GO, held = H(good, SI), bare = H(good);
    ok(held.host === 'hosted' && held.standIn.join() === oc && !held.programs.length && !held.problems.length && bare.host === 'binary' && bare.programs.join() === oc && !bare.problems.length,
      `A STAND-IN OF AN AGENT PROGRAM (r19540): declared, and the shared check asked for it before the first start — ${held.host}; the same code with no declaration is ${bare.host}`);
    const made = H(HEAD + IMP + `const ROOT = process.argv[2], BIN = path.join(ROOT, 'bin'), envFor = (shape) => ({ PATH: BIN, SHAPE: shape }), F = path.join(BIN, '${oc}');\n` + ASK.replace('env.PATH', "[envFor('a').PATH, envFor('b').PATH]") + GO.replace('{ env }', "{ env: { ...envFor('a'), PORT: '1' } }"), SI);
    ok(made.host === 'hosted' && made.standIn.join() === oc && !made.problems.length, `…and where a function makes the environment, asked over what it makes${made.problems.length ? ' — ' + made.problems.join(' | ') : ''}`);
    const RED = [
      ['the call left out', HEAD + IMP + MADE + GO, /not called at the start of a line/], ['the call behind the first start', HEAD + IMP + MADE + GO + ASK, /behind the first start \(line 7\)/],
      ['behind a helper that starts', HEAD + IMP + `const run = (a) => ${SP}(${NODE}, a, { env });\n` + MADE + ASK, /behind the first start/], ['the check not imported', HEAD + MADE + ASK + GO, /not imported/],
      ['asked for another name', HEAD + IMP + MADE + ASK.replace(oc, cx) + GO, new RegExp(`asked without ${oc}`)], ['in a comment', HEAD + IMP + MADE + '// ' + ASK + GO, /not called/],
      ['in a function nobody has to call', HEAD + IMP + MADE + `const ask = () => {\n  ${ASK}};\n` + GO, /not called/], ['as the text of a string', HEAD + IMP + MADE + 'const said = `\n' + ASK + '`;\n' + GO, /not called/],
      ['over a path of its own', HEAD + IMP + MADE + ASK.replace('env.PATH', "'/nowhere'") + GO, /not called/], ['over an environment that no start is handed', HEAD + IMP + MADE + 'const other = { PATH: BIN };\n' + ASK.replace('env.PATH', 'other.PATH') + GO, /no start is handed that environment/],
    ].map(([what, code, why]) => ({ what, v: H(code, SI), why }));
    const soft = RED.filter(({ v, why }) => !(v.host === 'binary' && !v.standIn.length && v.programs.join() === oc && v.problems.some((p) => /not proven/.test(p) && why.test(p))));
    ok(!soft.length, `RED, ${RED.length} ways a declaration is not proven: ${RED.map((r) => r.what).join(' · ')}: each a problem by name, and nothing is dropped${soft.length ? ' — NOT: ' + soft.map((r) => `${r.what} (${r.v.host}; ${r.v.problems.join(' | ')})`).join('; ') : ''}`);
    const REACH = [['a start by its bare name', `${SP}('${oc}', [], { env });\n`], ['a probe for it', `const has = '${P_.cv} ${oc}';\n`], ['a path of the machine', `const own = '/opt/tools/bin/${oc}';\n`]].map(([what, line]) => [what, H(good + line, SI)]);
    ok(REACH.every(([, v]) => v.host === 'binary' && !v.standIn.length && v.problems.some((p) => /reaches for the program itself/.test(p))), `RED: what the search path does not answer for beside a proven call — ${REACH.map(([w]) => w).join(' · ')}`);
    ok(/names it nowhere/.test(H(HEAD + IMP + ASK + GO.replace(oc, ''), { ...SI, standIn: [cx] }).problems.join()) && /without a standInWhy/.test(H(good, { standIn: [oc] }).problems.join()) && H(good, { standIn: [oc] }).host === 'binary', 'CONTROL: a declaration that the code names nowhere, one with no standInWhy');
    const WAYS = [`const c = root + '/npm/bin/${oc}';`, `const c = path.join(BIN, '${oc}');`, `const c = path.join(fs.realpathSync(os.tmpdir()), 'bin', '${oc}');`, 'const c = `${BIN}/' + oc + '`;', `const c = 'npm/bin/' + '${oc}';`];
    const NONE = [`const ids = ['${cx}', '${oc}'];`, `const f = path.join(home, '${cx}', 'sessions');`, `const m = { backend: '${oc}' };`];
    ok(WAYS.every((c) => H(c).programs.join() === oc) && NONE.every((c) => H(c).host === 'hosted'), 'a path that ends in the program is read in each way it is written: whole, joined, over a nested call, behind a template\'s folder, two words added; a harness id, a backend name and a folder on the way are none');
    const other = C.AGENT_PROGRAMS.filter((p) => p !== oc && p !== cx).map((p) => [p, H(good.replaceAll(oc, p), { ...SI, standIn: [p] }), H((HEAD + IMP + MADE + GO).replaceAll(oc, p), { ...SI, standIn: [p] })]);
    ok(other.length === 3 && other.every(([p, y, n]) => y.standIn.join() === p && !y.problems.length && y.host === 'hosted' && !n.standIn.length && n.problems.length === 1), `${other.map(([p]) => p).join(', ')} put no suite on a host; a row declares them by the same proof`);
    // THE LIST OF THOSE THAT STOOD BEFORE only falls: each name on it is a heavy suite that still writes that path and does not declare it, and without the list it would be read by its path
    const on = Object.keys(C.STANDIN_OWED), off = on.filter((n) => !heavy.some((s) => s.name === n) || (plan.verdicts.get(n).owed || []).join() !== C.STANDIN_OWED[n].join()), unread = on.filter((n) => H(srcOf(n)).host === 'hosted');
    ok(on.length <= 4 && !off.length && !unread.length, `the ${on.length} suites that stood before keep their host until each declares its stand-in; the list only falls (22 at r19540, 4 behind the seventeen that lay one and one that only looked)${off.length ? ' — A STALE NAME: ' + off.join(', ') : ''}${unread.length ? ' — NOT READ: ' + unread.join(', ') : ''}`);
    // the accepted text as a suite: alone it goes on to its start; with a program of that name in a folder that is not its own it ends red, and nothing was started
    const top = mktmp('standin'), sdir = path.join(top, 'scripts'), away = path.join(top, 'machine'), empty = path.join(top, 'bare'); for (const d of [sdir, away, empty]) fs.mkdirSync(d);
    fs.symlinkSync(path.join(REPO, 'scripts/lib'), path.join(sdir, 'lib')); fs.writeFileSync(path.join(sdir, 'planted.mjs'), good); fs.writeFileSync(path.join(away, oc), '#!/bin/sh\n', { mode: 0o755 });
    const run = (name, folder) => new Promise((done) => { const root = path.join(top, name); fs.mkdirSync(root); let out = ''; const c = spawn(process.execPath, [path.join(sdir, 'planted.mjs'), root, folder], { cwd: top, stdio: ['ignore', 'pipe', 'pipe'] }); c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; }); c.on('close', (rc) => done({ rc, out, started: fs.existsSync(path.join(root, 'started')) })); });
    const [alone, reach] = await Promise.all([run('alone', empty), run('reach', away)]);
    ok(alone.rc === 0 && alone.started && reach.rc === 1 && !reach.started && reach.out.includes(`a real «${oc}» lies in reach`) && /NOTHING WAS STARTED/.test(reach.out), 'THE ACCEPTED TEXT, RUN: with only its stand-in in reach it goes on to its start; RED with a program of that name in a folder outside its scratch: it ends by name, and nothing was started' + (alone.rc === 0 && reach.rc === 1 && !reach.started ? '' : ` — ${JSON.stringify({ alone, reach }).split(top).join('…').slice(0, 900)}`)); }
  for (const [n, h] of [['test-desktop-xpra-window-open', 'desktop'], ['test-opencode-s9', 'binary'], ['test-node-bootstrap', 'binary'], ['test-channels-i18n', 'hosted'], ['test-toast-pass-through', 'hosted']]) {
    ok(plan.verdicts.get(n) && plan.verdicts.get(n).host === h, `CONTROL: ${n} is ${h} (${plan.verdicts.get(n) && (plan.verdicts.get(n).programs.join(',') || 'names none it runs')})`);
  }
  // THE HANDED DOORS (主开发 r7567 / r7572, lane bl-ci): a heavy suite whose code opens a door no runner hands by itself says so in its
  // row (`handed` + `handedWhy`) — the range's self-hosted list selects it and the push road asks a box row or a no-road line for it.
  // An opener without its field, a stale field, a door outside the table: each RED by name. Every door's shape below is ASSEMBLED —
  // this file's own text opens none (the kill-law ring, §113's caller census and THE TIER RULE read it too).
  { const hp = C.handedPlan(heavy, { sourceOf: srcOf }), by = (d) => hp.byDoor[d] || [];
    console.log(`    doors: ${C.DOORS.map((d) => `${d.door} ${by(d.door).length} (${d.road})`).join(' · ')}`);
    ok(!hp.problems.length, `every heavy suite that opens a door names it in its row (handed + handedWhy) — no stale field, no door outside the table${hp.problems.length ? ' — RED: ' + hp.problems.join(' | ') : ''}`);
    ok(by('driver').length >= 20 && by('cli-fence').length >= 5 && by('vendor-turn').length >= 1 && by('kernel').length >= 1 && by('docker').length >= 2 && by('ssh-machine').length >= 1,
      `non-vacuous: the doors are opened where the .429 proof found them (${C.DOORS.map((d) => `${d.door} ${by(d.door).length}`).join(', ')})`);
    // the .429 proof's twelve «ran no leg there» names (主开发 r7566): each carries its road now
    const TWELVE = ['app-install', 'browser-bind-stall', 'browser-daemon', 'browser-dialog-chrome', 'browser-environment-measure', 'browser-live-fit', 'browser-paired-scope', 'browser-resources', 'browser-share', 'graduate-dial', 'sign-in-notice-cli', 'vault-focus-pin-kernel'].map((n) => 'test-' + n);
    const cls12 = TWELVE.map((n) => [n, C.handedClassOf(SUITES.find((s) => s.name === n))]);
    ok(cls12.every(([, c]) => !!c), `the twelve the .429 verdict named each carry their road: ${cls12.map(([n, c]) => `${n.slice(5)} ${c}`).join(', ')}`);
    const clsOf = (n) => C.handedClassOf(SUITES.find((s) => s.name === n)) || '';
    ok(C.DOORS.map((d) => `${d.door}=${d.road}`).join() === 'driver=box,cli-fence=by-word,vendor-turn=never,kernel=by-word,docker=box,ssh-machine=box' && C.DOORS.every((d) => C.HANDED_ROADS.includes(d.road))
      && by('cli-fence').every((n) => /^(by-word|never):/.test(clsOf(n))) && by('kernel').every((n) => clsOf(n).startsWith('by-word:')) && by('vendor-turn').every((n) => clsOf(n).startsWith('never:'))
      && clsOf('test-stdout-registry') === 'never:cli-fence+vendor-turn',
      'THE LAW in the table: the driver, docker and the ssh machine to the box; the fence and the kernel BY WORD; a REAL turn of the vendor\'s program NEVER (主开发 r7589: test-stdout-registry\'s wire leg — the suite partial by law)');
    const { REAL_DRIVER_RE } = await import('./lib/ends-by-identity.mjs');
    ok(C.DOORS[0].door === 'driver' && C.DOORS[0].re.source === REAL_DRIVER_RE.source, 'the driver\'s door IS the kill-law census\'s ring (the same three shapes, one definition)');
    const Q = "'", OPEN = {
      driver: `import { ${['DRI', 'VER'].join('')} } from ${Q}${['.', '/scratch', '.mjs'].join('')}${Q};`,
      'cli-fence': `const c = ${['handed', 'Cli', 'Candidates'].join('')}('claude');`,
      kernel: `const K = process.env.${['VIBESPACE', 'FOCUS', 'PIN', 'KERNEL'].join('_')};`,
      docker: `spawnSync(${Q}${['dock', 'er'].join('')}${Q}, ['info']);`,
      'ssh-machine': `const H = process.env.${['T', 'HOST'].join('_')};`,
      'vendor-turn': `execFileSync(process.execPath, [path.join(REPO, 'scripts/${['probe', 'claude', 'stdout'].join('-')}.mjs')]);`,
    };
    const HD = (code, row = {}) => C.handedOf(row, code);
    const per = Object.entries(OPEN).map(([d, code]) => [d, HD(code), HD(code, { handed: d, handedWhy: 'what it reaches, through what' })]);
    ok(per.length === C.DOORS.length && per.every(([d, bare, kept]) => bare.opens.join() === d && bare.problems.length === 1 && bare.problems[0].includes(`opens the ${d} door`) && !kept.problems.length && kept.cls === C.handedClassOf({ handed: d })),
      `CONTROL, per door: an opener with no field is RED by name (${per.map(([d, b]) => `${d} ${b.problems.length}`).join(', ')}); the same code with its field and its reason is quiet`);
    ok(Object.values(OPEN).every((code) => !HD(`// ${code}\nconst a = 1;`).opens.length && !HD(`/* ${code} */\nconst a = 1;`).problems.length),
      'NON-HIT: a door named only in a comment opens nothing (quiet)');
    ok(/a stale field/.test(HD('const a = 1;', { handed: 'docker', handedWhy: 'x' }).problems.join()) && /no door of the table/.test(HD('', { handed: 'laptop', handedWhy: 'x' }).problems.join())
      && /without a handedWhy/.test(HD(OPEN.docker, { handed: 'docker' }).problems.join()) && HD('', { handed: 'laptop', handedWhy: 'x' }).cls === null,
      'CONTROL: a stale field (its code opens no such door), a door outside the table, a field without its reason — each RED; a name outside the table prints no class');
    ok(C.handedClassOf({ handed: 'driver' }) === 'handed:driver' && C.handedClassOf({ handed: 'kernel' }) === 'by-word:kernel' && C.handedClassOf({ handed: ['docker', 'cli-fence'] }) === 'by-word:docker+cli-fence'
      && C.handedClassOf({ handed: ['cli-fence', 'vendor-turn'] }) === 'never:cli-fence+vendor-turn' && C.handedClassOf({}) === null,
      'the class a row prints: «handed:<door>» on the box road, «by-word:<doors>» when any door is by word, «never:<doors>» when any door is never run, none without a field');
  }
  // THE PUSH ROAD's HANDED ROWS (主开发 r9464 / r9477, lane bl-ci): the road's earlier-tip rule asks --list-affected with --host set to
  // the class --self-hosted printed; a handed class is asked AS WHAT IT IS (exact match), the rest still refused by name
  {
    const H = (n, handed) => ({ name: `test-h-${n}`, tier: 'heavy', ...(handed ? { handed, handedWhy: 'what it reaches, through what' } : {}) });
    const rows = [H('drv', 'driver'), H('drv2', 'driver'), H('two', ['driver', 'docker']), H('dock', 'docker'), H('ssh', 'ssh-machine'), H('fence', 'cli-fence'), H('kern', 'kernel'), H('plain', null)];
    const listedBy = (F, want) => F(rows, want).map((s) => s.name.slice(7)).join(',');
    const L = { driver: listedBy(C.hostFilter, 'handed:driver'), two: listedBy(C.hostFilter, 'handed:driver+docker'), docker: listedBy(C.hostFilter, 'handed:docker'), ssh: listedBy(C.hostFilter, 'handed:ssh-machine') };
    console.log(`    the push road's handed classes, each asked as what it is, listed: handed:driver → ${L.driver}; handed:driver+docker → ${L.two}; handed:docker → ${L.docker}; handed:ssh-machine → ${L.ssh}`);
    ok(L.driver === 'drv,drv2' && L.two === 'two' && L.docker === 'dock' && L.ssh === 'ssh',
      'a handed class asked AS WHAT IT IS lists exactly its rows — a row of two doors never stands for a row of one (handed:driver leaves «two» out), nor the reverse (handed:driver+docker leaves «drv» out)', L);
    const refusedBy = (want) => { try { C.hostFilter(rows, want); return null; } catch (e) { return String(e.message); } };
    const R = { byWord: refusedBy('by-word:cli-fence'), never: refusedBy('never:vendor-turn'), noDoor: refusedBy('handed:nosuch'), notBox: refusedBy('handed:kernel'), empty: refusedBy('handed:'), malformed: refusedBy('handed:driver+'), noRunner: refusedBy('laptop') };
    ok(/coordinator's word/.test(R.byWord || '') && /partial by law/.test(R.never || '') && /no door of the table/.test(R.noDoor || '') && /not the box/.test(R.notBox || '') && /handed:<door>/.test(R.empty || '') && /handed:<door>/.test(R.malformed || '') && /--host wants/.test(R.noRunner || ''),
      'still REFUSED, each by its words: by-word:… (the coordinator\'s word only), never:… (partial by law), a door outside the table, a door whose road is not the box, an empty class, a malformed one, a name that is no runner', R);
    const askOk = await KIDS.askOk, askBy = await KIDS.askBy;   // started at the block's head (r13177)
    ok(askOk.status === 0 && askBy.status === 2 && /coordinator's word/.test(askBy.stderr || ''),
      `the road's own question at the CLI: --list-affected --host=handed:driver answers (exit ${askOk.status}); --host=by-word:cli-fence exits ${askBy.status} with its words`, { ok: (askOk.stderr || '').slice(-300), by: (askBy.stderr || '').slice(-300) });
    // RED: a copy of ci.mjs without the new branch — today's refusal of every handed class (the eighteen rows of .436's cut worded by hand)
    const CISRC = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8'), BRANCH = '  if (isHandedClass(want)) {   // r9477';
    const OLD = CISRC.split(BRANCH).length === 2 ? await import(pathToFileURL(mutantCopies('ci-handed-host', REPO).write('scripts/ci.mjs', CISRC.replace(BRANCH, '  if (false) {   // r9477'), 'no-handed-branch', { esm: true })).href) : null;
    let oldWords = null; try { OLD && OLD.hostFilter(rows, 'handed:driver'); } catch (e) { oldWords = String(e.message); }
    ok(!!OLD && /--host wants/.test(oldWords || ''), `RED (a copy of ci.mjs without the handed branch): handed:driver is refused as no runner («${(oldWords || '').slice(0, 90)}») — the leg above goes red on it`);
  }
  // the hosted half: THE SHARD LAW (主开发 r9739 / r9742, lane bl-ci, 2026-12-07 — hosted run 47773300761 lost heavy 4/7 and 7/7 to
  // the runner's 60-min cut, no verdict, no log): the hosted shards are PACKED by each one's NEED — the job's setup, its suites over
  // the lanes, its serial group, its longest suite once more (a red's second try) — and EVERY need fits inside the job's own bound,
  // read from ci.yml and STATED HERE: 60 min. A suite's time is the larger of the checked-in runner time (scripts/fixtures/
  // ci-shard-timings.json, refreshed from each hosted run's first GREEN tries) and its row's «· N s»; a suite with neither is red, never 0.
  // The need is a packing ESTIMATE, not an upper bound: a red retried at once in its lane, a try run to its hang budget, three reds or a
  // suite slower than its file can pass it — the job's deadline (ci.mjs, test-ci-shard-deadline) ends such a shard OUT OF TIME, red.
  const tm = C.shardTimings(REPO);
  const hosted = plan.hosted;
  const WF = readR('.github/workflows/ci.yml'), BOUND = C.workflowHeavyBoundAt(WF), N = (C.workflowShardsAt(WF) || {}).n || 0;
  ok(BOUND === 60, `the heavy-shards job's own bound, read from ci.yml, is the 60 min this census states (read ${BOUND}) — a bound moved there is red here until this statement moves with it, never in silence`);
  ok(C.workflowHeavyBoundAt(WF.replace(/(\n  heavy-shards:\n[\s\S]*?\n    timeout-minutes: )60\n/, '$175\n')) === 75 && C.workflowHeavyBoundAt('jobs:\n  fast:\n    timeout-minutes: 25\n    steps:\n') === null,
    'CONTROL: the reader reads a raised bound (75), so the statement above goes red on it; a workflow with no heavy-shards job states none');
  ok(!!tm && hosted.every((s) => C.shardTimeOf(s, tm) !== null), `every hosted suite has a time on the runner — the file's, or its row's «· N s» (${tm ? hosted.filter((s) => s.name in tm).length : 0} of ${hosted.length} in the file)`);
  const lp = C.heavyShardPlan(hosted, N, { sourceOf: srcOf, fixtures: fxOf, timings: tm || {} });
  const law = C.shardLawFindings(lp, BOUND * 60000);
  for (const l of law.table) console.log('    ' + l);
  if (law.long.length) console.log(`    split candidates (over ${C.HEAVY_LONG_SUITE_MS / 60000} min on the runner — printed, never red): ${law.long.join(', ')}`);
  const needMax = (p) => Math.max(...p.needs.map((x) => x.ms)), minOf = (ms) => (ms / 60000).toFixed(1);
  ok(N > 0 && !law.bad.length, `THE SHARD LAW: each of the ${N} hosted shards needs at most ${BOUND} min — the setup ${C.HEAVY_SHARD_SETUP_MS / 60000} min + its suites over ${C.HEAVY_SHARD_LANES} lanes + its serial group + its longest once more: the worst ${N ? minOf(needMax(lp)) : '?'} min${law.bad.length ? ' — ' + law.bad.join(' | ') : ''}`);
  ok(!C.shardCensus(hosted, lp.shards, lp.serial).length && lp.serial.every((n) => lp.shards[0].some((s) => s.name === n)) && lp.shards.every((x) => x.length),
    `${N} hosted shards (packed by need): ${lp.shards.map((x) => x.length).join(' + ')} = ${hosted.length}, each once, the serial group (${lp.serial.join(', ')}) whole in shard 1`);
  ok(needMax(lp) / Math.min(...lp.needs.map((x) => x.ms)) < 1.1, `the packing balances the needs: ${lp.needs.map((x) => minOf(x.ms)).join(' / ')} min (max/min < 1.1)`);
  const judged = (p) => ({ ...p, needs: p.shards.map((list) => C.shardNeedOf(list, { serial: p.serial, timeOf: lp.timeOf })), untimed: [], timeOf: lp.timeOf });
  // RED (r9742's leg): TONIGHT's PLAN — the packing as it ran (LPT by the file's sums, seven shards), under the times as refreshed
  const tonight = judged(C.shardPlan(hosted, 7, { sourceOf: srcOf, fixtures: fxOf, timings: tm || {} })), tonightBad = C.shardLawFindings(tonight, BOUND * 60000).bad;
  ok(tonightBad.length >= 1, `RED: tonight's plan (LPT by the file's sums, 7 shards) under the refreshed times breaks the law — ${tonightBad.length} shard(s) over ${BOUND} min, the worst ${minOf(needMax(tonight))} min`);
  const nine = C.heavyShardPlan(hosted, 9, { sourceOf: srcOf, fixtures: fxOf, timings: tm || {} });
  ok(!C.shardLawFindings(nine, BOUND * 60000).bad.length, `GREEN: nine shards packed by need hold it — the worst ${minOf(needMax(nine))} min`);
  const fnv = judged(C.shardPlan(hosted, N, { sourceOf: srcOf, fixtures: fxOf }));
  ok(needMax(fnv) > needMax(lp), `CONTROL: the name-hash split of the same set needs more (the worst ${minOf(needMax(fnv))} min vs ${minOf(needMax(lp))})`);
  const sp = (p) => p.shards.map((x) => x.map((y) => y.name).sort().join()).join('|');
  ok(sp(C.heavyShardPlan([...hosted].reverse(), N, { sourceOf: srcOf, fixtures: fxOf, timings: tm || {} })) === sp(lp), 'the SAME table and times give the SAME split (every matrix job agrees) — not a function of the table order');
  const grown = C.heavyShardPlan([...hosted, { name: 'test-zz-added-suite', tier: 'heavy' }], N, { sourceOf: srcOf, fixtures: fxOf, timings: tm || {} });
  ok(grown.shards.every((x, k) => lp.shards[k].every((y) => x.some((z) => z.name === y.name))), 'a suite with NO time takes its name-hash slot and moves no timed one…');
  ok(C.shardLawFindings(grown, BOUND * 60000).bad.some((x) => x.startsWith('test-zz-added-suite: no runner time')), '…and is RED by name: no runner time and no «· N s», it would count 0 s (never nought)');
  // a suite's time: the file's, or its row's STATEMENT when larger — never statedMsOf's fallback to a why's first number
  const W = { name: 'test-zz-w', why: 'chrome — a leg that once ran 1080 s before its split' };
  ok(C.statementMsOf(W) === null && C.statedMsOf(W) === 1080000 && C.shardTimeOf(W, { 'test-zz-w': 20000 }) === 20000
    && C.shardTimeOf({ name: 'test-zz-s', why: 'chrome · 90 s' }, { 'test-zz-s': 20000 }) === 90000 && C.shardTimeOf({ name: 'test-zz-n', why: 'none' }, {}) === null,
    'a suite\'s runner time: the larger of the file\'s and its row\'s «· N s»; a why\'s first number that is no statement («ran 1080 s») is not read; neither ⇒ null');
  // THE REFRESH (r9742 (7)): a time rises on ONE reading; it is lowered only on TWO, both below it — a refresh never makes a red green by itself
  const RF = C.refreshShardTimes({ a: 100, b: 100, c: 100, d: 100 }, { a: [150], b: [60], c: [60, 70], e: [5] });
  ok(RF.ms.a === 150 && RF.ms.b === 100 && RF.ms.c === 70 && RF.ms.d === 100 && RF.ms.e === 5 && RF.lowered.length === 1 && RF.lowered[0].readings.join() === '60,70' && RF.kept.length === 1 && RF.kept[0].name === 'b' && RF.added.join() === 'e',
    'the refresh: raised on one reading (a 100 → 150); ONE reading lower is kept (b stays 100); TWO readings lower it to the larger (c 100 → 70, said with 60 and 70); an unread suite keeps its time (d); a new one is added (e)');
  // THE QUICK LAW (主开发 r18664): the hosted fast parts against their own job's bound, on the slowest machine seen (ci.mjs fastPartLaw)
  { const FB = C.workflowJobBoundAt(WF, 'fast'), FP = C.workflowFastPartsAt(WF), quickRows = C.SUITES.filter((s) => s.tier === 'fast');
    ok(FB === 28 && !!FP, `the fast job's own bound, read from ci.yml, is the 28 min this census states (read ${FB}), its suites cut from outside at ${FB - C.HEAVY_DEADLINE_ROOM_MS / 60000}; a bound moved there is red here until this statement moves with it`);
    const ql = C.fastPartLaw(quickRows, FP ? FP.n : 1, FB, { sourceOf: srcOf, fixtures: fxOf });
    for (const l of ql.table) console.log('    ' + l);
    console.log(`    room over the ${FP ? FP.n : '?'} parts: ${Math.round(ql.roomMs / 1000)} s of quick suites more, by their hosted times (a statement weighs ${ql.ratio.toFixed(2)} times itself there)`);
    ok(!!FP && !ql.bad.length, `THE QUICK LAW: each of the ${FP ? FP.n : '?'} hosted fast parts ends before its job's cut on the slowest machine seen — the worst ${minOf(needMax(ql))} of ${minOf(ql.cutMs)} min${ql.bad.length ? ' — ' + ql.bad.join(' | ') : ''}`);
    // a tier of the size it had when a part was cut (2.369.463: 1570 rows, 8138 s by their medians), PLANTED: two parts break the law, four hold it
    const as463 = Array.from({ length: 1570 }, (_, i) => ({ name: `test-zz-q${i}`, tier: 'fast', why: 'in-process · 3.2 s' })), at463 = { ms: Object.fromEntries(as463.map((s) => [s.name, 5183])), why: '' };
    const cutIn = (n, rows = as463, hosted = at463) => C.fastPartLaw(rows, n, 28, { sourceOf: () => '', hosted }), in2 = cutIn(2), in4 = cutIn(4);
    ok(in2.bad.length === 2 && /^fast 1\/2: need .* OVER by .* one more part/.test(in2.bad[0]) && in2.roomMs === 0 && !in4.bad.length && in4.roomMs > 0,
      `RED: the tier as it stood when fast 1/2 was cut, in TWO parts: both over, by name (${minOf(needMax(in2))} of ${minOf(in2.cutMs)} min); GREEN: the same tier in four (${minOf(needMax(in4))} min, room for ${Math.round(in4.roomMs / 1000)} s)`);
    const extra = (s) => Array.from({ length: Math.round(s / 5.183) }, (_, i) => ({ name: `test-zz-m${i}`, tier: 'fast', why: 'in-process · 3.2 s' }));
    const upTo = cutIn(4, [...as463, ...extra(in4.roomMs / 1000 * 0.98)]), past = cutIn(4, [...as463, ...extra(in4.roomMs / 1000 * 1.05)]);
    ok(!upTo.bad.length && past.bad.length > 0, `the room it says is the room there is, for rows with NO hosted median yet (each weighs its statement ${upTo.ratio.toFixed(2)} times): 98 % of it fits, 105 % is red`, { upTo: upTo.bad, past: past.bad.length });
  }
  // B-9ab7 THE IN-SHARD ORDER ON A FRESH RUNNER: no markers there, so the order is the checked-in times (markers win per suite), else
  // the time the row states — never the table position for a suite that has a time anywhere
  { const has = typeof C.orderTimings === 'function' && typeof C.statedMsOf === 'function';
    ok(has, 'the heavy gate\'s order has its times door (orderTimings + statedMsOf)');
    const OT = has ? C.orderTimings : (m) => ({ ...(m || {}) });
    const fx = ['a', 'b', 'c', 'd'].map((name) => ({ name, tier: 'heavy', why: name === 'd' ? 'slow — 1200 s alone' : 'slow — 1 s' })), times = { a: 900e3, b: 10e3, c: 500e3 };
    const statedFx = Object.fromEntries(fx.map((s) => [s.name, has ? C.statedMsOf(s) : null]).filter(([, ms]) => ms !== null));
    const ordOf = (timings) => C.scheduleLanes(fx, { timings }).parallel.map((s) => s.name).join();
    ok(ordOf(OT({}, times, statedFx)) === 'd,a,c,b', `a fresh runner (no marker) starts the LONGEST first: the checked-in times, and a suite with none by the time its row states (d, 1200 s) — ${ordOf(OT({}, times, statedFx))}`);
    ok(ordOf(times) !== ordOf({}) && ordOf({}) === 'd,c,b,a', `CONTROL — markers only, the base: the table read backwards (${ordOf({})}), the 900 s suite LAST`);
    ok(ordOf(OT({ b: 2000e3 }, times, statedFx)) === 'b,d,a,c' && has && C.statedMsOf({ why: 'chrome — ~503 s measured' }) === 503000 && C.statedMsOf({ why: 'a 50 ms census over every row · 45 s' }) === 45000 && C.statedMsOf({ why: 'in-process · 250 ms' }) === 250 && C.statedMsOf({ why: 'a census over 2.369.403\'s rows' }) === null,
      'a suite\'s own marker time wins; statedMsOf reads a why\'s «· N s» statement, else its first «N ms | s | min» (a version number is no time)');
    const lead = lp.shards.map((sh) => {
      const statedSh = Object.fromEntries(sh.map((s) => [s.name, has ? C.statedMsOf(s) : null]).filter(([, ms]) => ms !== null));
      const par = C.scheduleLanes(sh, { timings: OT({}, tm || {}, statedSh), sourceOf: srcOf, fixtures: fxOf }).parallel;
      const t = (s) => ((tm || {})[s.name] ?? statedSh[s.name] ?? 0);
      const want = [...par].sort((x, y) => t(y) - t(x)).slice(0, 2).map((s) => s.name).sort().join(), got = par.slice(0, 2).map((s) => s.name).sort().join();
      return { want, got };
    });
    ok(lead.every((l) => l.want === l.got), `on a fresh runner every hosted shard STARTS its TWO longest (checked-in times, else the row's): ${lead.map((l) => l.got.replace(/test-/g, '')).join(' | ')}`);
    const ci = readR('scripts/ci.mjs');
    ok(/const plan = scheduleLanes\(heavy, \{ timings: orderTimings\(previousTimings\(dir\), shardTimings\(runRoot\), stated\),/.test(ci) && /const stated = Object\.fromEntries\(heavy\.map\(\(s\) => \[s\.name, statedMsOf\(s\)\]\)/.test(ci),
      'WIRING: the heavy gate orders its lanes by the markers, else the tree\'s checked-in runner times, else the rows\' stated times'); }
  // the two runners together: the hosted shards + the self-hosted batch = the tier, each suite once
  const together = [...lp.shards.flat().map((s) => s.name), ...names(plan.self)];
  ok(together.length === heavy.length && new Set(together).size === heavy.length, `the ${N} hosted shards + the desktop batch run ${together.length} = the ${heavy.length} heavy suites, each exactly once`);
  const wf = readR('.github/workflows/ci.yml');
  const hostedRun = /node scripts\/ci\.mjs --heavy --dirty-ok --host=hosted --shard \$\{\{ matrix\.shard \}\}\/9/;
  ok(hostedRun.test(wf) && /shard:\s*\[1, 2, 3, 4, 5, 6, 7, 8, 9\]/.test(wf) && /branches: \[master, 'ci\/\*\*'\]/.test(wf), 'ci.yml runs the HOSTED half as 9 shards — THE SHARD LAW (r9742), its ninth since r19072 — and a ci/** push gets the same mirror');
  ok(!hostedRun.test(wf.replace('--host=hosted ', '')), 'CONTROL: a workflow without --host=hosted fails that census (it would rerun the self-hosted suites as skips)');
  // the hub's LOAD RULE: 4 lanes, forced or not; only a second machine's run goes past it
  ok(C.HUB_MAX_LANES === 4 && C.laneCount({ cpus: 32, env: { VIBESPACE_CI_LANES: '8' } }) === 4 && C.laneCount({ cpus: 128, env: {} }) === 4
    && C.laneCount({ cpus: 32, env: { VIBESPACE_CI_LANES: '3' } }) === 3 && C.laneCount({ cpus: 32, env: { VIBESPACE_CI_LANES: '8', VIBESPACE_CI_REMOTE_RUN: 'r1' } }) === 8,
    'the hub\'s LOAD RULE: at most 4 lanes even when VIBESPACE_CI_LANES asks 8; a second machine\'s run (VIBESPACE_CI_REMOTE_RUN) takes its 8');
  const at = (h) => new Date(2026, 9, 14, h, 30);
  ok(/--allow-hub-full/.test(C.hubFullRefusal({ full: true, env: {}, now: at(13) }) || '') && C.hubFullRefusal({ full: true, env: {}, now: at(7) }) !== null
    && C.hubFullRefusal({ full: true, env: {}, now: at(23) }) !== null && C.hubFullRefusal({ full: true, env: {}, now: at(6) }) === null && C.hubFullRefusal({ full: true, env: {}, now: at(0) }) === null,
    'a FULL tier on the hub by day (07:00–24:00 local) is refused, naming --allow-hub-full; at night it runs');
  ok([C.hubFullRefusal({ full: false, env: {}, now: at(13) }), C.hubFullRefusal({ full: true, allow: true, env: {}, now: at(13) }), C.hubFullRefusal({ full: true, env: { VIBESPACE_CI_REMOTE_RUN: 'r' }, now: at(13) }), C.hubFullRefusal({ full: true, env: { GITHUB_ACTIONS: 'true' }, now: at(13) })].every((x) => x === null),
    'NON-HITS: a scoped run, --allow-hub-full, a second machine\'s run, a hosted runner');
  const ciSrc = readR('scripts/ci.mjs');
  const gateAt = ciSrc.indexOf('hubFullRefusal({ full: !only && !shard && !host && !range'), lockAt = ciSrc.indexOf('const held = acquireMachineLock(lockPath');
  ok(gateAt > 0 && lockAt > gateAt && /if \(dayNo && range\) \{ scope = 'affected'/.test(ciSrc),
    'the gate refuses at t=0 (before the machine lock / a build); the push launcher runs the AFFECTED tier by day instead of a due FULL one');
  // a lane's private env (the desktop batch's VIBESPACE_CI_LANE_ROOT)
  const LR = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ci-gate-lane-'));
  try {
    const base = { PATH: '/bin', HOME: '/home/real', DISPLAY: ':0', WAYLAND_DISPLAY: 'w-0', DBUS_SESSION_BUS_ADDRESS: 'unix:path=/run/user/1000/bus', XDG_RUNTIME_DIR: '/run/user/1000' };
    const e = C.laneEnv(3, { root: LR, env: base });
    ok(e.HOME === path.join(LR, 'lane-3', 'home') && e.XDG_RUNTIME_DIR === path.join(LR, 'lane-3', 'run') && (fs.statSync(e.XDG_RUNTIME_DIR).mode & 0o777) === 0o700
      && !('DISPLAY' in e) && !('WAYLAND_DISPLAY' in e) && !('DBUS_SESSION_BUS_ADDRESS' in e) && e.PATH === '/bin',
      'a lane\'s env: its own HOME + XDG_RUNTIME_DIR (0700), no DISPLAY, and never the caller\'s session bus when its own is not up');
    fs.writeFileSync(path.join(LR, 'lane-3', 'run', 'bus'), '');
    ok(C.laneEnv(3, { root: LR, env: base }).DBUS_SESSION_BUS_ADDRESS === 'unix:path=' + path.join(LR, 'lane-3', 'run', 'bus') && C.laneEnv(1, { root: '', env: base }) === base,
      '…its own bus once up; with no lane root the env is the caller\'s, untouched');
  } finally { fs.rmSync(LR, { recursive: true, force: true }); }
  // the CLI: --hosts prints the partition + the diff; a bad --host is a loud exit 2 (never a run of nothing)
  const hr = await KIDS.hosts;   // the five children: started at the block's head (r13177), each judged here as before
  ok(hr.status === 0 && new RegExp(`hosts: ${heavy.length} heavy suites = ${plan.desktop.length} desktop \\+ ${plan.binary.length} binary`).test(hr.stdout) && /the design's census \(q-038, 67 names\)/.test(hr.stdout)
    && /\ndoors: driver \d+ \(box\) · cli-fence \d+ \(by-word\) · vendor-turn \d+ \(never\) · kernel \d+ \(by-word\) · docker \d+ \(box\) · ssh-machine \d+ \(box\)/.test(hr.stdout),
    '`ci.mjs --hosts` prints the partition, the design diff and the doors with their roads (exit 0)');
  ok((await KIDS.laptop).status === 2, '--host=laptop is a loud exit 2');
  // ONE slice through the CLI is enough to hold it to the in-process split above (the partition is asserted there)
  const d4 = N0 === N ? await KIDS.d4 : { status: null, stdout: `the child asked 4/${N0}, this read says ${N}` };
  const listed4 = d4.status === 0 ? d4.stdout.split('\n').filter((l) => /^  test-/.test(l)).map((l) => l.trim()) : [];
  ok(listed4.length > 20 && listed4.slice().sort().join() === names(lp.shards[3]).sort().join() && /\(--host=hosted\) — the shard law: need \d+\.\d min/.test(d4.stdout),
    `--heavy --host=hosted --shard 4/${N} --dry-run lists exactly slice 4 of the need-packing (${listed4.length} suites), its need said — the matrix job and this gate cut the same split`);
  // the refresh's CLI (--shard-timings --dry-run) and THE JOB's DEADLINE end to end: scripts/test-ci-shard-deadline.mjs (its child runs at once)
}

} finally {
  for (const d of tmpDirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
}

report();
