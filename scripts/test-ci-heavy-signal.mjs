#!/usr/bin/env node
// A SIGNAL THE HEAVY GATE CAN SEE (B-1217 member 3, the coordinator's r1401 / r1427, 2026-11-21 — lane bl-ci). test-ci-heavy-launch's
// leg «…on SIGTERM it removes that checkout» went red then green on hosted runners. PLACED BY READING (11-21): everything heavyGate did between
// the scratch checkout and the build's spawnSync was synchronous, so a SIGTERM that landed there was only QUEUED (the build is an async
// child in the run's own `inflight` since r7553 — ③ below); the question asked before
// the build (`abandoned()`) could not see it, the build — spawned after the signal, outside the group that got it — ran to its end, and
// the checkout went only after it (past the leg's bound). The same at the build's own start: the question after the build was blind
// too, and a lane started a suite before the handler ran. The cure: scripts/ci.mjs `loopTurn()` (one whole turn of the event loop)
// before BOTH questions — then the questions as before.
// THE WINDOWS ARE PLACED, never loaded: a copy of ci.mjs in a STUB repository (ci-gate-kit's shape: the real module, a stub heavy suite)
// stalls where an env-named file says (it writes <file>.in on entry; each scene says the stall was reached):
//   VS_SIG_STALL_PRE   right after the scratch checkout is made (`wt = addScratchWorktree(sha, 'heavy')`) — before the question;
//   VS_SIG_STALL_BUILD at the build's own start — right before runBuildAsync's spawn (the heavy run's road since r7553) and right
//                      before runBuild's spawnSync (the red arms' road) — after the pre-build question, its child not yet born.
// The stub's build appends to a file and holds 3 s; its one suite appends to another and holds 3 s.
//   ①② THE WINDOW BEFORE THE BUILD: SIGTERM in the stall — the cure builds NOTHING and the checkout is gone at once; RED CONTROL
//       (the loop turn before the pre-build question cut AND the sync build — the async build's own first await is a second defense
//       there): the build RUNS after the signal and the checkout outlives the cure's bound.
//   ③④ THE BUILD'S OWN START: SIGTERM in the stall — the cure (r7553: the build an async child in `inflight`) ENDS THE BUILD and the
//       checkout goes inside the bound, no suite after; ③b RED CONTROL (the build in spawnSync, today's form — the .429 proof's red
//       of test-ci-heavy-launch (1b)): the stand-in's whole build is waited; ④ RED CONTROL (the sync build and the post-build loop
//       turn cut): a lane starts the suite and the signal kills it («⊘ test-eml STOPPED …»; «✗ test-eml FAILED» before r16435).
//   ⑤ THE CHECKOUT IS GONE ON THE THREE EXIT ROADS (r1427): a signal before the build (①), during it, after it — gone, unregistered,
//       the lock released, no verdict.
//   ⑥ the wiring: one loopTurn before each question, nothing else of heavyGate's order moved.
//   ⑧ a red found before the stop keeps its name in the closing (r16435), beside the suite the stop ended.
// Real processes: each scene a real `ci.mjs --heavy --isolate` over its own stub repository, lock and markers; all side by side.
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { checker } from './lib/check.mjs';
import { holdGroup, endGroup, signalGroup } from './lib/ends-by-identity.mjs';   // B-a2fc slice three (主开发 r12433): a group only through its record
import { anchored } from './scratch.mjs';
import { mktmp, tmpDirs, git, GIT_ENV, REPO } from './ci-gate-kit.mjs';

const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms = 10000, step = 25) => { const t = Date.now() + ms; while (Date.now() < t) { if (pred()) return true; await sleep(step); } return !!pred(); };
const kids = [], recs = new Map();   // r12433: each scene's gate's group record, taken in its spawn's own run
const alive = (c) => c.exitCode === null && c.signalCode === null;
// THE EXIT GUARD: every scene's gate is a detached group of OUR child — ended through its RECORD (r12433) while its handle says it
// lives, or while its record kept a member at its reap; no record (said): its own handle
const endAll = () => { for (const c of kids) { const g = recs.get(c); if (g && (alive(c) || (g.kept && g.kept.ids.length))) endGroup(g, 'SIGKILL'); else if (!g && alive(c)) { try { c.kill('SIGKILL'); } catch { } } } };
process.on('exit', () => { endAll(); for (const d of tmpDirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } });
for (const [sig, n] of [['SIGINT', 2], ['SIGTERM', 15]]) process.once(sig, () => { endAll(); process.exit(128 + n); });

// ── the copies ───────────────────────────────────────────────────────────
const SRC = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf8');
const stallOn = (env) => `{ const f = process.env.${env}; if (f && fs.existsSync(f)) { try { fs.writeFileSync(f + '.in', String(process.pid)); } catch { } while (fs.existsSync(f)) sleepSync(20); } }`;
const WT_LINE = "      wt = addScratchWorktree(sha, 'heavy');\n";
const BUILD_SPAWN = "  const r = spawnSync('npm', ['run', 'build'], { cwd, stdio: ['ignore', 'pipe', 'pipe'], timeout: BUILD_TIMEOUT_MS, encoding: 'utf-8', env: buildEnvOf(env, prep.npmDir) });\n";   // runBuild (the sync road: the red arms)
const BUILD_SPAWN_ASYNC = "    try { child = spawnImpl('npm', ['run', 'build'], { cwd, stdio: ['ignore', 'pipe', 'pipe'], env: buildEnvOf(env, prep.npmDir), detached: true }); }\n";   // runBuildAsync (r7553: the heavy run's road)
const ASYNC_CALL = ['noteChildResult(await runBuildAsync({ cwd: runRoot, reuse: !isolate, inflight }))', 'noteChildResult(runBuild({ cwd: runRoot, reuse: !isolate }))'];   // the heavy run's build call → today's sync form
const PRE_TURN = '    await loopTurn();\n    let abandonedWhy = abandoned();\n';
const POST_TURN = '    if (!abandonedWhy) await loopTurn();\n';
const planted = (src, tag) => anchored(anchored(anchored(src, WT_LINE, WT_LINE + '      ' + stallOn('VS_SIG_STALL_PRE') + '   // PLANTED: the window before the build\n', tag + ': pre'),
  BUILD_SPAWN, '  ' + stallOn('VS_SIG_STALL_BUILD') + '   // PLANTED: the build\'s own start (sync road)\n' + BUILD_SPAWN, tag + ': build'),
  BUILD_SPAWN_ASYNC, '    ' + stallOn('VS_SIG_STALL_BUILD') + '   // PLANTED: the build\'s own start (async road)\n' + BUILD_SPAWN_ASYNC, tag + ': build async');
const CURE = planted(SRC, 'the cure');
// ② cuts BOTH defenses of that window: the pre-build turn AND the async build (its first await is a turn too — the gate's red at
// 01b6fee17: with the turn cut alone the async build was ended at once, 7 ms, the checkout gone in 106 ms) — the form released on 11-21
const NO_PRE = planted(anchored(anchored(SRC, PRE_TURN, '    let abandonedWhy = abandoned();\n', 'no pre turn'), ASYNC_CALL[0], ASYNC_CALL[1], 'sync build for no pre turn'), 'no pre turn');
// r7553: today's sync build (spawnSync) — a SIGTERM at the build's own start waits the stand-in's whole build
const SYNC_BUILD = planted(anchored(SRC, ASYNC_CALL[0], ASYNC_CALL[1], 'sync build'), 'sync build');
// the 11-21 control: the sync build AND the post-build turn cut — a lane starts the suite (the async build's own await would see it)
const NO_POST = planted(anchored(anchored(SRC, ASYNC_CALL[0], ASYNC_CALL[1], 'sync build for no post turn'), POST_TURN, '', 'no post turn'), 'no post turn');

// ── a stub repository: the module, its siblings, a build and a suite that say when they run ──
const STUB_SLICE = 'test-eml';   // a name the table puts in the HEAVY tier (ci-gate-kit's stub)
const RED_SLICE = 'test-mux';    // …and a second one, for the scene ⑧: a red before the stop
// THE STUB HOLDS ci.mjs's WHOLE STATIC CLOSURE (the coordinator's r1668): the module's siblings are READ off the tree, never a hand
// list. The hand list this suite had (3a6176298) lacked src/temp-sweepers.js, which scratch.mjs requires since r1213 (cced038ce). On
// the root every stub's ci.mjs then died at import, before any stall, and no scene formed. Every relative `from` / `import '…'` /
// `import(` / `require(` / `createRequire(…)(` specifier on a non-comment line, followed from scripts/ci.mjs; one that names no file is MISSING.
// RESOLVED AS NODE RESOLVES IT (the coordinator's r2225): a require may name a module without its extension — src/home-links.js
// (879a61a38, B-ba47 shape H) has `require('./home-verdict')` — so a specifier is the file itself, else it with .js / .json / .mjs /
// .cjs, else its folder's index.js; it is MISSING only when none of them is there (the literal rule named src/home-verdict missing).
const RESOLVE_TRIES = ['', '.js', '.json', '.mjs', '.cjs', '/index.js'];
function resolveSpec(rel, has) { for (const t of RESOLVE_TRIES) if (has(rel + t)) return rel + t; return rel; }
function closureOf(over = {}) {
  const has = (q) => over[q] !== undefined || (() => { try { return fs.statSync(path.join(REPO, q)).isFile(); } catch { return false; } })();
  const SPEC = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*|\)\s*\(\s*)(['"])(\.{1,2}\/[^'"]+)\1/g;
  const files = [], missing = [], seen = new Set(), todo = ['scripts/ci.mjs'];
  while (todo.length) {
    const f = todo.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    let text = over[f];
    if (text === undefined) { try { text = fs.readFileSync(path.join(REPO, f), 'utf8'); } catch { missing.push(f); continue; } }
    files.push(f);
    for (const line of text.split('\n')) {
      if (/^\s*(?:\/\/|\/?\*)/.test(line)) continue;
      for (const m of line.matchAll(SPEC)) todo.push(resolveSpec(path.posix.normalize(path.posix.join(path.posix.dirname(f), m[2])), has));
    }
  }
  return { files: files.sort(), missing: missing.sort() };
}
const CLOSURE = closureOf();
const SIBLINGS = CLOSURE.files.filter((f) => f !== 'scripts/ci.mjs');
function stub(tag, ciText, { redFirst = false } = {}) {
  const dir = mktmp('sig-' + tag), root = path.join(dir, 'repo');
  fs.mkdirSync(path.join(root, 'scripts'), { recursive: true });
  fs.writeFileSync(path.join(root, 'scripts', 'ci.mjs'), ciText);
  for (const f of SIBLINGS) { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.copyFileSync(path.join(REPO, f), path.join(root, f)); }
  const built = path.join(dir, 'built'), suite = path.join(dir, 'suite');
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ name: 'x', version: '0.0.0', private: true, scripts: { build: `node -e "require('fs').appendFileSync('${built}','b');setTimeout(()=>{},3000)"` } }) + '\n');
  fs.writeFileSync(path.join(root, 'scripts', STUB_SLICE + '.mjs'), `import fs from 'node:fs';\nfs.appendFileSync(${JSON.stringify(suite)}, 's');\nsetTimeout(() => console.log('ALL PASS (1)'), 3000);\n`);
  if (redFirst) fs.writeFileSync(path.join(root, 'scripts', RED_SLICE + '.mjs'), "console.log('  ✗ planted');\nconsole.log('1 FAILED (0 passed)');\nprocess.exit(1);\n");
  git(root, ['init', '-q', '-b', 'main']);
  git(root, ['config', 'user.email', 'gate@test.local']);
  git(root, ['config', 'user.name', 'gate test']);
  git(root, ['config', 'commit.gpgsign', 'false']);
  git(root, ['add', '-A']);
  git(root, ['commit', '-q', '-m', 'stub gate']);
  return { dir, root, only: redFirst ? `${RED_SLICE},${STUB_SLICE}` : STUB_SLICE, sha: git(root, ['rev-parse', 'HEAD']), built, suite, lock: path.join(dir, 'lock'), markers: path.join(dir, 'm'), out: path.join(dir, 'out.log') };
}
const wtOf = (st) => (spawnSync('git', ['-C', st.root, 'worktree', 'list', '--porcelain'], { encoding: 'utf8', env: GIT_ENV }).stdout || '').split('\n').filter((l) => l.startsWith('worktree ')).map((l) => l.slice(9)).find((p) => path.resolve(p) !== path.resolve(st.root)) || null;
function launch(st, env = {}) {
  const fd = fs.openSync(st.out, 'a');
  const c = spawn(process.execPath, [path.join(st.root, 'scripts', 'ci.mjs'), '--heavy', '--sha=' + st.sha, '--isolate', '--markers=' + st.markers, '--only=' + st.only, '--lock=' + st.lock],
    { cwd: st.root, env: { ...GIT_ENV, ...env }, detached: true, stdio: ['ignore', fd, fd] });
  fs.closeSync(fd);
  kids.push(c); recs.set(c, holdGroup(c));
  return { c, exited: new Promise((r) => c.on('exit', () => r(true))) };
}
const sigterm = (k) => { if (alive(k.c)) { const g = recs.get(k.c); if (g) signalGroup(g, 'SIGTERM'); else { try { k.c.kill('SIGTERM'); } catch { } } } };   // r12450: the scene's ONE SIGTERM through its record (no grace, no follow-up: the launcher's own end is the subject)
const verdictIn = (st) => { try { return fs.readdirSync(st.markers).filter((f) => /\.(green|red)$/.test(f)); } catch { return []; } };
const said = (st) => { try { return fs.readFileSync(st.out, 'utf8'); } catch { return ''; } };
/** after the signal: how long until the checkout is gone (null: not within `ms`), then the exit facts */
async function settle(st, k, wt, ms) {
  const t0 = Date.now();
  const gone = await until(() => !!wt && !fs.existsSync(wt), ms);
  const goneMs = gone ? Date.now() - t0 : null;
  await Promise.race([k.exited, sleep(ms)]);
  const r = { goneMs, unregistered: !wtOf(st), lockGone: !fs.existsSync(st.lock), verdict: verdictIn(st), built: fs.existsSync(st.built), suiteRan: fs.existsSync(st.suite), out: said(st) };
  if (alive(k.c)) { const g = recs.get(k.c); if (g) endGroup(g, 'SIGKILL'); else { try { k.c.kill('SIGKILL'); } catch { } } await Promise.race([k.exited, sleep(2000)]); }
  if (wt && fs.existsSync(wt)) { try { fs.rmSync(wt, { recursive: true, force: true }); } catch { } }
  spawnSync('git', ['-C', st.root, 'worktree', 'prune'], { env: GIT_ENV });
  return r;
}
const BOUND = 2000;   // the cure's bound: the checkout gone this soon after the signal (the build alone holds 3 s)

/** ①–④: a SIGTERM while the gate sits in a placed stall */
async function stalled(ciText, tag, env) {
  const st = stub(tag, ciText), stall = path.join(st.dir, 'stall');
  fs.writeFileSync(stall, 'hold');
  const k = launch(st, { [env]: stall });
  const inStall = await until(() => fs.existsSync(stall + '.in'), 20000);
  console.log(`  · ${tag}: the placed stall (${env}) — ${inStall ? 'REACHED' : 'NOT reached'}`);
  const wt = wtOf(st), builtBefore = fs.existsSync(st.built);
  sigterm(k);
  await sleep(100);   // the signal is delivered (queued in the stalled, synchronous gate)
  fs.unlinkSync(stall);
  return { tag, inStall, wt: !!wt, builtBefore, ...(await settle(st, k, wt, 8000)) };
}
/** ⑤ the exit roads with no stall: a signal while the build runs, and while the suite runs */
async function road(tag, when, { redFirst = false } = {}) {
  const st = stub(tag, CURE, { redFirst });
  const k = launch(st, redFirst ? { VIBESPACE_CI_LANES: '1' } : {});   // ⑧: one lane, in the order given — the red has ended before the second suite starts
  const reached = await until(() => fs.existsSync(when === 'build' ? st.built : st.suite), 20000);
  console.log(`  · ${tag}: the ${when} is running — ${reached ? 'REACHED' : 'NOT reached'}`);
  const wt = wtOf(st);
  sigterm(k);
  return { tag, reached, wt: !!wt, ...(await settle(st, k, wt, 8000)) };
}

console.log('⓪ the stub repository: ci.mjs and its whole static closure');
{
  ok(CLOSURE.missing.length === 0 && SIBLINGS.length >= 8 && ['scripts/scratch.mjs', 'src/fixture-guard.js', 'scripts/git-env.mjs'].every((f) => SIBLINGS.includes(f)),
    `the stub holds ci.mjs's static closure, read off the tree: ${SIBLINGS.length} siblings (${SIBLINGS.join(', ')}), none named and missing`, CLOSURE);
  // stale-pins: kept — the hand list this suite had at 3a6176298, rebuilt for the control
  const HAND = ['scripts/git-env.mjs', 'scripts/scratch-run.mjs', 'scripts/scratch-sweep.mjs', 'scripts/scratch.mjs', 'src/fixture-guard.js', 'src/mount-path-class.js', 'scripts/affected-model.mjs', 'scripts/i18n-extract.mjs', 'scripts/reach-model.mjs', 'scripts/hang-report.mjs'];
  const lost = SIBLINGS.filter((f) => !HAND.includes(f));
  ok(lost.includes('src/temp-sweepers.js'),
    `…RED CONTROL: the 3a6176298 hand list, against this tree, lacks what the closure holds — ${lost.join(', ') || 'nothing'} (the root's red: scratch.mjs requires src/temp-sweepers.js since r1213)`, { lost });
  const planted = closureOf({ 'scripts/ci.mjs': fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf8') + "\nimport { z } from './zz-planted-sibling.mjs';\n// import './zz-in-a-comment.mjs';\n" });
  ok(planted.missing.join() === 'scripts/zz-planted-sibling.mjs',
    '…and a sibling a future ci.mjs adds is FOLLOWED: a planted import is named missing (one in a comment is not)', planted.missing);
  // r2225: a require WITHOUT its extension is the file Node loads, followed — never «missing»; the literal rule (rebuilt) named it missing
  const ext = closureOf({ 'scripts/ci.mjs': "const x = require('./zz-sib');\nconst y = require('./zz-dir');\n", 'scripts/zz-sib.js': '', 'scripts/zz-dir/index.js': '' });
  // stale-pins: kept — the e2e5adfed rule, the specifier taken literally, rebuilt for the control
  const literal = ['./zz-sib', './zz-dir'].map((sp) => path.posix.normalize(path.posix.join('scripts', sp))).filter((q) => !['scripts/zz-sib.js', 'scripts/zz-dir/index.js'].includes(q));
  ok(ext.missing.length === 0 && ext.files.includes('scripts/zz-sib.js') && ext.files.includes('scripts/zz-dir/index.js') && literal.length === 2,
    `…a require WITHOUT its extension is the file Node loads (./zz-sib → .js, ./zz-dir → its index.js), followed and never missing — RED CONTROL: the literal rule names ${literal.join(', ')} missing (the root's red: src/home-links.js's require('./home-verdict'))`, { ext, literal });
}

console.log('the scenes, side by side (each stall or step said when reached):');
const [preCure, preCtl, startCure, startCtl, startSync, during, after, redThenStop] = await Promise.all([
  stalled(CURE, 'pre-cure', 'VS_SIG_STALL_PRE'), stalled(NO_PRE, 'pre-no-turn', 'VS_SIG_STALL_PRE'),
  stalled(CURE, 'start-cure', 'VS_SIG_STALL_BUILD'), stalled(NO_POST, 'start-no-turn', 'VS_SIG_STALL_BUILD'), stalled(SYNC_BUILD, 'start-sync-build', 'VS_SIG_STALL_BUILD'),
  road('during-build', 'build'), road('after-build', 'suite'), road('red-then-stop', 'suite', { redFirst: true }),
]);
const brief = (r) => ({ ...r, out: r.out.split('\n').filter((l) => /stopping|✗|FAILED|build|VERDICT|ABORT/.test(l)).slice(0, 8) });
// A SCENE THAT DID NOT FORM IS RED BY NAME (r1668): its stub's own first error line is said, and the legs that judge it say NOT JUDGED
const diedOf = (r) => (r.out.split('\n').find((l) => /\b(?:Error|Cannot find module|MODULE_NOT_FOUND)\b/.test(l)) || '').trim().slice(0, 240);
const madeStall = (s, built = false) => s.inStall && s.wt && !s.builtBefore && (!built || s.built);
const notMade = (s) => ` — NOT MADE: ${diedOf(s) || 'the stall/step was never reached and the stub printed no error'}`;
const judged = (s, made, cond, name, data) => ok(made && cond, made ? name : name + ' — NOT JUDGED: its scene was not made (' + (diedOf(s) || 'no error printed') + ')', data);

console.log('①② the window before the build');
for (const s of [preCure, preCtl]) ok(madeStall(s), `${s.tag}: the scene was made — the gate stalled right after its scratch checkout, before any build, and was SIGTERMed there${madeStall(s) ? '' : notMade(s)}`, brief(s));
judged(preCure, madeStall(preCure), !preCure.built && preCure.goneMs !== null && preCure.goneMs < BOUND && preCure.unregistered && preCure.lockGone && preCure.verdict.length === 0 && /stopping: this run was terminated from outside \(SIGTERM\)/.test(preCure.out),
  `① THE CURE: one whole loop turn before the pre-build question — the queued SIGTERM is SEEN: NO build, the checkout gone in ${preCure.goneMs} ms (< ${BOUND}), unregistered, the lock released, no verdict, and the run says why`, brief(preCure));
judged(preCtl, madeStall(preCtl), preCtl.built && (preCtl.goneMs === null || preCtl.goneMs >= BOUND),
  `② RED CONTROL (the loop turn before the pre-build question cut AND the build in spawnSync, as released on 11-21): the build RUNS after the signal and the checkout outlives ${BOUND} ms (${preCtl.goneMs === null ? 'not gone in 8 s' : preCtl.goneMs + ' ms'}) — the leg's red, made at will`, brief(preCtl));

const SUITE_ROW = new RegExp(`(?:✗ ${STUB_SLICE} FAILED|⊘ ${STUB_SLICE} STOPPED|✓ ${STUB_SLICE} )`);   // a lane STARTED the suite: whatever became of it, its row stands
console.log('③④ the build\'s own start');
ok(madeStall(startCure), `${startCure.tag}: the scene was made — the gate stalled at the build's own start (before its child is born), was SIGTERMed there${madeStall(startCure) ? '' : notMade(startCure)}`, brief(startCure));
for (const s of [startCtl, startSync]) ok(madeStall(s, true), `${s.tag}: the scene was made — the gate stalled inside runBuild before its spawnSync, was SIGTERMed there, and the build (spawned after the signal) ran${madeStall(s, true) ? '' : notMade(s)}`, brief(s));
// r7553 (the .429 proof's first-try red of test-ci-heavy-launch (1b)): the build is an ASYNC child in the run's `inflight` — the queued
// signal's handler runs at the wait's first turn and ends it: the checkout and the lock go inside the bound, though the stand-in build holds 3 s
judged(startCure, madeStall(startCure), !startCure.suiteRan && !SUITE_ROW.test(startCure.out) && startCure.goneMs !== null && startCure.goneMs < BOUND && startCure.unregistered && startCure.lockGone && startCure.verdict.length === 0,
  `③ THE CURE: a SIGTERM at the build's own start (its child not yet born) ends the build itself — the checkout gone in ${startCure.goneMs} ms (< ${BOUND}; the stand-in holds 3 s), unregistered, the lock released, NO lane starts a suite, no verdict`, brief(startCure));
judged(startSync, madeStall(startSync, true), startSync.built && (startSync.goneMs === null || startSync.goneMs >= BOUND) && !startSync.suiteRan,
  `③b RED CONTROL (the build in spawnSync, today's form): the same signal waits the stand-in's whole build — the checkout outlives ${BOUND} ms (${startSync.goneMs === null ? 'not gone in 8 s' : startSync.goneMs + ' ms'}): the .429 proof's red, made at will`, brief(startSync));
judged(startCtl, madeStall(startCtl, true), SUITE_ROW.test(startCtl.out) || startCtl.suiteRan,
  '④ RED CONTROL (the build in spawnSync AND the loop turn before the post-build question cut, as released on 11-21): a lane STARTS the suite after the build and the signal kills it — its row stands in the log', brief(startCtl));

console.log('⑤ the checkout is gone on the three exit roads');
for (const s of [during, after]) judged(s, s.reached && s.wt, s.goneMs !== null && s.goneMs < BOUND + 3000 && s.unregistered && s.lockGone && s.verdict.length === 0,
  `${s.tag}: a SIGTERM while the ${s.tag === 'during-build' ? 'build' : 'suite'} runs — the checkout gone in ${s.goneMs} ms, unregistered, the lock released, no verdict`, brief(s));
ok(!!preCure.goneMs, '…and before the build: ① above');

// r16435 (lane bl-jobs): the slow tier ABORTS at a stop — and says what the stop ended and which reds it had already found
console.log('⑧ a stop takes no red\'s name away');
const abortLine = (s) => (s.out.split('\n').find((l) => l.startsWith('HEAVY TIER ABORTED')) || '').trim();
judged(redThenStop, redThenStop.reached && redThenStop.wt, abortLine(redThenStop).includes(` — stopped, no verdict: ${STUB_SLICE} — red before the stop: ${RED_SLICE}`) && redThenStop.verdict.length === 0 && redThenStop.unregistered && !new RegExp(`✗ ${STUB_SLICE} FAILED`).test(redThenStop.out),
  `⑧ a suite red on both its tries, then a SIGTERM while the next one runs: ABORTED, no verdict, the stopped suite and the red each named — «${abortLine(redThenStop).slice(0, 220)}»`, brief(redThenStop));
judged(after, after.reached && after.wt, abortLine(after).includes(` — stopped, no verdict: ${STUB_SLICE}`) && !/red before the stop/.test(abortLine(after)) && !/stopped, no verdict:|red before the stop/.test(abortLine(during)) && abortLine(during) !== '',
  '⑧ …with no red before it none is said, and a stop during the build names no suite', { after: abortLine(after), during: abortLine(during) });

console.log('⑦ the build\'s async road on its own (r7553)');
{
  const { runBuildAsync } = await import('./ci.mjs');
  const fakeNpm = (script) => (cmd, args, opts) => spawn(process.execPath, ['-e', script], opts);   // a stand-in for npm: the same options
  const cwd = mktmp('sig-build'), inflight = new Set();   // a folder of its own: a failed build's stamp removal never reaches a real tree
  const p1 = runBuildAsync({ cwd, log: () => {}, inflight, spawnImpl: fakeNpm('setTimeout(() => {}, 300)') });
  const seen = inflight.size, r1 = await p1;
  ok(seen === 1 && inflight.size === 0 && r1.ok === true, '⑦ the build is held in the run\'s own inflight while it runs and leaves it at its end (a 300 ms stand-in, green)', { seen, after: inflight.size, r1 });
  const r2 = await runBuildAsync({ cwd, log: () => {}, inflight, timeoutMs: 300, spawnImpl: fakeNpm('setTimeout(() => {}, 20000)') });
  ok(r2.ok === false && r2.killedFromOutside === false && inflight.size === 0, '⑦ its own bound ends its own child (as spawnSync\'s timeout did): a RED of the build — the stand-in would end GREEN after its 20 s — never an abort from outside (killedFromOutside false), out of inflight', { r2 });
  // the wait ends 250 ms after the build's own exit when a grandchild still holds its pipes (a chain that does not pass a signal on);
  // the grandchild holds them until the leg's own stop mark, then ends by itself — nothing outlives the leg
  const pid3 = path.join(cwd, 'pipes.pid'), stop3 = path.join(cwd, 'pipes.stop');
  const inner3 = "const fs = require('fs'), [pf, sf] = process.argv.slice(1); setInterval(() => { if (fs.existsSync(sf)) process.exit(0); }, 50); setTimeout(() => process.exit(0), 20000); fs.writeFileSync(pf + '.t', String(process.pid)); fs.renameSync(pf + '.t', pf)";   // node -e: argv[1] and argv[2] are its two arguments
  const r3 = await runBuildAsync({ cwd, log: () => {}, inflight, spawnImpl: fakeNpm(`require('child_process').spawn(process.execPath, ['-e', ${JSON.stringify(inner3)}, ${JSON.stringify(pid3)}, ${JSON.stringify(stop3)}], { stdio: 'inherit' }).unref(); process.exit(0)`) });
  const born3 = await until(() => { try { return /^[0-9]+$/.test(fs.readFileSync(pid3, 'utf8')); } catch { return false; } }, 5000), gpid3 = born3 ? Number(fs.readFileSync(pid3, 'utf8')) : 0;
  const held3 = gpid3 > 0 && (() => { try { process.kill(gpid3, 0); return true; } catch { return false; } })();   // signal 0: it still held the pipes when the wait ended
  fs.writeFileSync(stop3, 'stop');
  const gone3 = gpid3 > 0 && await until(() => { try { process.kill(gpid3, 0); return false; } catch { return true; } }, 5000);
  // r7653 (1): THE STAMP ONLY ON THE CLOSE ROAD — the same pipe-holding stand-in with reuse says it writes NO build stamp; a build whose
  // pipes closed (the 300 ms stand-in, reuse) never says it
  const said = (lines) => lines.some((l) => /NO build stamp/.test(l));
  const log5 = [], stop5 = path.join(cwd, 'pipes5.stop'), pid5 = path.join(cwd, 'pipes5.pid');
  const r5 = await runBuildAsync({ cwd, log: (l) => log5.push(l), reuse: true, inflight, spawnImpl: fakeNpm(`require('child_process').spawn(process.execPath, ['-e', ${JSON.stringify(inner3)}, ${JSON.stringify(pid5)}, ${JSON.stringify(stop5)}], { stdio: 'inherit' }).unref(); process.exit(0)`) });
  const born5 = await until(() => { try { return /^[0-9]+$/.test(fs.readFileSync(pid5, 'utf8')); } catch { return false; } }, 5000), gpid5 = born5 ? Number(fs.readFileSync(pid5, 'utf8')) : 0;
  fs.writeFileSync(stop5, 'stop');
  const gone5 = gpid5 > 0 && await until(() => { try { process.kill(gpid5, 0); return false; } catch { return true; } }, 5000);
  const log6 = [], r6 = await runBuildAsync({ cwd, log: (l) => log6.push(l), reuse: true, inflight, spawnImpl: fakeNpm('setTimeout(() => {}, 300)') });
  ok(r5.ok === true && said(log5) && gone5 && r6.ok === true && !said(log6), '⑦ (r7653) an exit-only end (a step still holds the pipes) writes NO build stamp and says so; the same build whose pipes closed never says it', { log5, log6, gone5 });
  ok(r3.ok === true && held3 && gone3, '⑦ a grandchild that holds the build\'s pipes does not hold the run: the wait ended after the build\'s own exit while the grandchild still lived (it ends only at the leg\'s own mark)', { r3, held3, gone3 });
  // THE BUILD's OWN GROUP: the run's kill (through inflight, as the handler sends it) reaches a grandchild of the chain too. The grandchild
  // writes a mark on its own SIGTERM (the run's kill reached it), and without one ends by itself a moment after its parent is gone (a
  // kill that reached only the build's own child): the leg tells which kill ended it, and leaves nothing running either way.
  const inner = "const fs = require('fs'), [pf, mf] = process.argv.slice(1), p0 = process.ppid; process.on('SIGTERM', () => { fs.writeFileSync(mf, 'SIGTERM'); process.exit(0); }); setInterval(() => { if (process.ppid !== p0) setTimeout(() => process.exit(0), 300); }, 50); setTimeout(() => process.exit(0), 20000); fs.writeFileSync(pf + '.t', String(process.pid)); fs.renameSync(pf + '.t', pf)";   // node -e: argv[1] and argv[2] are its two arguments
  const groupLeg = async (tag, spawnImpl, after = () => {}) => {
    const pidFile = path.join(cwd, tag + '.pid'), markFile = path.join(cwd, tag + '.term'), own = new Set();
    const p = runBuildAsync({ cwd, log: () => {}, inflight: own, spawnImpl: spawnImpl(`require('child_process').spawn(process.execPath, ['-e', ${JSON.stringify(inner)}, ${JSON.stringify(pidFile)}, ${JSON.stringify(markFile)}], { stdio: 'inherit' }); setTimeout(() => {}, 20000)`) });
    const born = await until(() => { try { return /^[0-9]+$/.test(fs.readFileSync(pidFile, 'utf8')); } catch { return false; } }, 5000);   // written whole (a rename)
    const gpid = born ? Number(fs.readFileSync(pidFile, 'utf8')) : 0, held = own.size;
    for (const c of own) { try { c.kill('SIGTERM'); } catch { } }   // the handler's own loop, as heavyGate runs it
    after();
    const r = await p;
    const gone = gpid > 0 && await until(() => { try { process.kill(gpid, 0); return false; } catch { return true; } }, 5000);   // signal 0: a look at our own grandchild, nothing sent
    return { born, gpid, held, gone, term: fs.existsSync(markFile), ok: r.ok, after: own.size };
  };
  const g4 = await groupLeg('group', fakeNpm);
  ok(g4.born && g4.gone && g4.term && g4.ok === false && g4.held === 1 && g4.after === 0, '⑦ the run\'s kill goes to the build\'s own process group: the chain\'s grandchild gets the SIGTERM itself (its mark) — the group its own detached spawn made', g4);
  let npmAlone = null;
  const g4r = await groupLeg('nogroup', (script) => (cmd, args, opts) => (npmAlone = spawn(process.execPath, ['-e', script], { ...opts, detached: false })), () => { try { npmAlone.kill('SIGTERM'); } catch { } });
  ok(g4r.born && g4r.gone && !g4r.term && g4r.ok === false, '⑦ RED CONTROL (the same build without its own group, ended through its own child\'s handle — npm alone, as a kill without the group reaches it): the grandchild never gets the SIGTERM (no mark; it ends by itself after its parent)', g4r);
}

console.log('⑥ the wiring');
{
  const hg = SRC.slice(SRC.indexOf('async function heavyGate('), SRC.indexOf('\n}\n', SRC.indexOf('async function heavyGate(')));
  const preAt = hg.indexOf(PRE_TURN), buildAt = hg.indexOf('noteChildResult(await runBuildAsync('), postAt = hg.indexOf(POST_TURN), askAt = hg.indexOf('abandonedWhy = abandonedWhy || abandoned();'), laneAt = hg.indexOf('const laneWorker = async');
  ok(/export const loopTurn = \(\) => new Promise\(\(res\) => setImmediate\(\(\) => setImmediate\(res\)\)\);/.test(SRC) && (hg.match(/await loopTurn\(\)/g) || []).length === 2,
    'ONE helper, loopTurn (two check phases: a whole poll phase between them), awaited twice in heavyGate');
  ok(preAt > 0 && preAt < buildAt && buildAt < postAt && postAt < askAt && askAt < laneAt,
    'its places: before the pre-build question, and after the build before the post-build question — before any lane; nothing else of heavyGate\'s order moved');
}
report();
