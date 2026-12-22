#!/usr/bin/env node
// THE HEAVY RUN, FOR REAL (2026-09-07, B-4c5a). scripts/test-ci-gate.mjs proves
// the gate's DECISIONS (census, block rule, hook control flow) in seconds; this
// suite proves the MACHINERY by actually doing it: `ci.mjs --heavy-launch`
// detaches a child, the child checks out an isolated worktree at the named sha,
// runs a slice of the heavy tier there, writes data/ci-heavy/<sha>.{green,red},
// removes its pid file and cleans the worktree up.
//
// THE SHARED REPOSITORY (主开发 r5113). The supersede legs need commits and branch tips the launcher judges in the repository
// its ci.mjs sits in (ci.mjs takes its repository from its own place; the one git environment strips GIT_DIR by law), so this
// suite writes there: TWO refs a run, named by its own process (its pid and that process's start mark, /proc/<pid>/stat field 22)
// — refs/heads/vs-ci-launch-live-<pid>-<mark> and refs/remotes/origin/vs-ci-launch-remote-<pid>-<mark> — removed in a finally.
// A run killed before its finally leaves them; the NEXT start removes its own refs of runs whose process is gone (that pid not
// running, or running with another start mark: a reused pid), by those two exact shapes only — never another ref. A leg proves
// nothing is left after a run, and after a run stopped mid-way (in a scratch repository of its own). KNOWN REMAINDER: the three
// commits it mints (commit-tree off HEAD~1) stay in the shared repository as unreachable objects: it keeps no automatic collection.
// HOW THE SWEEP JUDGES A RUN (round wf_a3ba42b9's smalls): its liveness is THIS process namespace's pid table and /proc (a run of the
// same repository in another pid namespace or on another machine would be judged gone: none shares this checkout today); it asks by
// process.kill(pid, 0), a PROBE that delivers no signal to anything; a ref with no readable start mark (`na`: /proc unreadable when it
// was named) and the mark-less legacy form are judged by the pid alone, so a reused pid keeps them until that pid ends (it errs safe).
//
// WHY IT WAS IN THE FAST TIER, AND WHY IT NO LONGER IS (B-f4cb, 2026-09-27).
// It costs a real worktree + build + suite per launch (5.5 s when written,
// 21.5 s after round 4, 131 s by 2.369.192 — it drives eight real heavy runs
// against stub repositories and this checkout). It was fast because the
// launcher is a SILENT-FAILURE path: if detaching breaks, nothing throws and
// nobody waits — the heavy tier simply never runs again and the only symptom
// is `npm run ci:status` staying empty, which looks exactly like "nobody has
// pushed lately"; a guard for that has to run on every push, not in the tier
// it is guarding. That guard still runs on every push: test-ci-gate §10
// launches the REAL `--heavy-launch` once in a stub repository (a pid file
// naming a separate child, a green marker naming the sha, pid file and
// worktree gone — well under a second). THIS suite, the full machinery with
// its supersede / lock / crash / already-green A/Bs, is HEAVY under THE TIER
// RULE (ci.mjs, above the table), and the Actions mirror runs it on every push.
//
// It runs with --markers pointed at a temp dir, so it never writes a marker
// that could block a real push, and with --lock pointed at a temp file, so it
// neither waits for the box's real heavy tier nor makes it wait (2026-09-07
// round 2: the machine lock is real infrastructure and a fast-tier suite must
// never queue behind sixteen minutes of somebody else's run).
//
// THE SLICE IT RUNS MUST CLAIM NOTHING (same round). It used to be
// test-attach-ack, which bound a fixed :3991 and force-removed a fixed
// /tmp/vs-ack-smoke — so this FAST-tier, fail-fast, no-retry, push-blocking
// suite went red whenever any other checkout on this box was mid-heavy-tier.
// Reproduced: a bare listener on :3991 and this suite's slice hangs to its
// budget. The slice is now a pure-logic heavy suite, and test-ci-gate §6
// asserts that — for this file's SLICE and for every fast-tier suite — via
// ci.mjs `machineGlobalFixtures`.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SUITES, SERIAL, machineGlobalFixtures } from './ci.mjs';
import { gitEnvFrom } from './git-env.mjs';
import { stampScratchRun } from './scratch-run.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { holdGroup, signalGroup, idOf } from './lib/ends-by-identity.mjs';   // B-a2fc, the group end (主开发 r12477 / r12482)
import { heldEnds } from './lib/held-ends.mjs';   // B-a2fc (主开发 r15612 / r15639): every end's answer is read; one that was not sent is a red of this suite
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// B-60d2: every stub tier here would sweep the REAL /tmp after each of its ~300 rows (≈ 1 500 walks — the int236 heavy timed out
// at 600 s); the sweep is test-ci-gate §9d's subject, on fixtures — the stubs (and the --heavy-launch legs) run with it off
const GIT_ENV = { ...gitEnvFrom(process.env), VIBESPACE_CI_DIR_SWEEP: 'off' };
let pass = 0, fail = 0;
const ok = (c, n) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n); } };
const { endHeld, endOwn, endKnown, endLed } = heldEnds((name) => ok(false, name));
// THE SECTIONS' CLOCK (主开发 r7260 (2) / r7261, lane bl-ci): each section prints its own seconds when the next begins, so a bound
// that ends this suite says where its time went (the box ended it at 1200 s three cuts in a row with nought red and no clock).
let sectionAt = Date.now(), sectionName = '(1)–(2) the launch, its supersede, park, abort and lock legs';
const section = (next) => { console.log(`  ⏱ ${sectionName}: ${((Date.now() - sectionAt) / 1000).toFixed(1)} s`); sectionAt = Date.now(); sectionName = next; };

const head = spawnSync('git', ['-C', REPO, 'rev-parse', 'HEAD'], { encoding: 'utf-8', env: GIT_ENV });
if (head.status !== 0) { console.log('SKIP: not a git checkout (no HEAD to name a marker after)'); process.exit(0); }
const SHA = head.stdout.trim();
// THE SUITE's OWN REFS IN THE SHARED REPOSITORY (r5113, the header): named by this process, swept at the start when their process is gone
const startMarkOf = (pid) => { try { const s = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return s.slice(s.lastIndexOf(')') + 2).split(' ')[19] || null; } catch { return null; } };
const RUN_MARK = `${process.pid}-${startMarkOf(process.pid) || 'na'}`;
const LAUNCH_REF_RE = /^refs\/(?:heads\/vs-ci-launch-live|remotes\/origin\/vs-ci-launch-remote)-(\d+)(?:-(\d+|na))?$/;   // the two names, exactly (the mark-less form: before r5113)
const processRuns = (pid, mark) => { try { process.kill(pid, 0); } catch (e) { if (!e || e.code !== 'EPERM') return false; } return !mark || mark === 'na' || startMarkOf(pid) === mark; };
function sweepStaleLaunchRefs(repoDir) {
  const out = spawnSync('git', ['-C', repoDir, 'for-each-ref', '--format=%(refname)', 'refs/heads/', 'refs/remotes/origin/'], { encoding: 'utf-8', env: GIT_ENV });
  const swept = [], kept = [];
  for (const ref of (out.stdout || '').split('\n').filter(Boolean)) {
    const m = LAUNCH_REF_RE.exec(ref); if (!m) continue;
    if (processRuns(Number(m[1]), m[2])) { kept.push(ref); continue; }
    if (spawnSync('git', ['-C', repoDir, 'update-ref', '-d', ref], { env: GIT_ENV }).status === 0) swept.push(ref);
  }
  return { swept, kept };
}
const sweptAtStart = sweepStaleLaunchRefs(REPO);
if (sweptAtStart.swept.length) console.log(`  · removed ${sweptAtStart.swept.length} ref(s) of earlier runs of this suite whose process is gone: ${sweptAtStart.swept.join(', ')}`);

// The slice to run inside the launched child. It is named explicitly (not
// "whatever is first") so that moving it out of the heavy tier fails HERE,
// loudly, instead of silently changing what this suite exercises. It must be
// PURE LOGIC — see the header: what is under test is the launcher, and a slice
// that binds a port or a fixed /tmp path makes this fast-tier suite fail for
// reasons that have nothing to do with the launcher.
const SLICE = 'test-eml';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ci-heavy-e2e-'));
stampScratchRun(dir);   // this suite owns its scratch root: the fake process table (6) hands the stub tier sits under it, and a seam is a LIVE test's (verify r2 R1)
// Our OWN machine lock, so this never queues behind (or blocks) the box's real
// heavy tier, and a 5 s wait budget so a leftover from a previous run of THIS
// suite fails loudly instead of hanging.
const LOCK = path.join(dir, 'lock');
const lockArgs = ['--lock=' + LOCK, '--lock-wait-ms=5000'];

// A throwaway REPOSITORY whose scripts/ci.mjs is the real module — or a copy of
// it with one guard reverted — and whose "heavy suites" are stubs we control.
// It is the only honest way to drive a tier whose suites sleep, crash or flake
// on demand: the real heavy suites cannot be asked to do any of those, and a
// control arm has to be the REAL module with exactly one thing changed.
const GIT_ID = { GIT_AUTHOR_NAME: 'x', GIT_AUTHOR_EMAIL: 'x@x', GIT_COMMITTER_NAME: 'x', GIT_COMMITTER_EMAIL: 'x@x' };
function stubGateRepo(tag, { ciSource, suites, commits = 1 }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), `vs-ci-${tag}-`));
  fs.mkdirSync(path.join(root, 'scripts'), { recursive: true });
  fs.writeFileSync(path.join(root, 'scripts', 'ci.mjs'), ciSource);
  fs.copyFileSync(path.join(REPO, 'scripts/git-env.mjs'), path.join(root, 'scripts', 'git-env.mjs'));   // r14931 (4): sources named whole
  fs.copyFileSync(path.join(REPO, 'scripts/scratch-run.mjs'), path.join(root, 'scripts', 'scratch-run.mjs')); // ci.mjs's other sibling (B-1d08: the run record its reaper reads)
  for (const f of ['scripts/scratch-sweep.mjs', 'scripts/scratch.mjs', 'src/fixture-guard.js', 'src/conversation-env.js', 'src/home-verdict.js', 'src/hub-env-knobs.json', 'src/home-links.js', 'src/server-root.js', 'src/temp-sweepers.js', 'src/mount-path-class.js', 'scripts/affected-model.mjs', 'scripts/i18n-extract.mjs', 'scripts/reach-model.mjs', 'scripts/hang-report.mjs']) { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.copyFileSync(path.join(REPO, f), path.join(root, f)); } // B-60d2: the dir sweep's siblings (as test-ci-gate's stub)
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ name: 'x', version: '0.0.0', private: true, scripts: { build: 'node -e "0"' } }) + '\n');
  for (const [name, src] of Object.entries(suites)) fs.writeFileSync(path.join(root, 'scripts', name + '.mjs'), src);
  const genv = { ...GIT_ENV, ...GIT_ID };
  spawnSync('git', ['init', '-q', root], { env: GIT_ENV });
  const shas = [];
  for (let i = 0; i < commits; i++) {
    if (i) fs.writeFileSync(path.join(root, 'commit-' + i), String(i));
    spawnSync('git', ['-C', root, 'add', '-A'], { env: genv });
    spawnSync('git', ['-C', root, 'commit', '-q', '-m', 'c' + i], { env: genv });
    shas.push((spawnSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf-8', env: genv }).stdout || '').trim());
  }
  return { root, shas, sha: shas[0], lock: path.join(root, 'lock'), markers: () => { try { return fs.readdirSync(path.join(root, 'data', 'ci-heavy')); } catch { return []; } } };
}
const worktreesBefore = spawnSync('git', ['-C', REPO, 'worktree', 'list'], { encoding: 'utf-8', env: GIT_ENV }).stdout || '';

try {
  ok(verdictOf(SUITES.some((s) => s.name === SLICE && s.tier === 'heavy')), `${SLICE} is in the heavy tier (this suite runs it through the launcher)`);
  const sliceFixtures = machineGlobalFixtures(fs.readFileSync(path.join(REPO, 'scripts', SLICE + '.mjs'), 'utf-8'));
  ok(!sliceFixtures.ports.length && !sliceFixtures.paths.length,
    `${SLICE} claims no machine-global port or /tmp path (${[...sliceFixtures.ports, ...sliceFixtures.paths].join(', ') || 'clean'})`);

  const t0 = Date.now();
  const launch = spawnSync(process.execPath, [path.join(REPO, 'scripts', 'ci.mjs'), '--heavy-launch', SHA, '--markers=' + dir, '--only=' + SLICE, ...lockArgs],
    { cwd: REPO, encoding: 'utf-8', env: GIT_ENV, timeout: 60000 });
  ok(launch.status === 0, `--heavy-launch returns immediately (exit ${launch.status}, ${Date.now() - t0}ms)`);
  ok(Date.now() - t0 < 20000, `…and it does NOT wait for the run (${Date.now() - t0}ms — the hook must not stall the push)`);

  const pidFile = path.join(dir, `${SHA}.pid`);
  ok(verdictOf(fs.existsSync(pidFile)), 'a pid file names the detached child while it runs');
  const pidRec = JSON.parse(fs.readFileSync(pidFile, 'utf-8'));
  ok(pidRec.pid > 0 && pidRec.pid !== process.pid, `the run is a SEPARATE process (pid ${pidRec.pid})`);
  ok(verdictOf(fs.existsSync(path.join(dir, `${SHA}.log`))), 'its output goes to <sha>.log');

  // Wait for a verdict. The child does: worktree add → npm run build → one
  // heavy suite. Generous, because this box also runs other agents' gates.
  const deadline = Date.now() + 8 * 60 * 1000;
  const marker = () => ['green', 'red'].map((k) => path.join(dir, `${SHA}.${k}`)).find((p) => fs.existsSync(p));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  while (!marker() && Date.now() < deadline) await sleep(1000);
  const found = marker();
  ok(!!found, `the detached run finished and wrote a marker (${Math.round((Date.now() - t0) / 1000)}s)`);
  if (found) {
    const rec = JSON.parse(fs.readFileSync(found, 'utf-8'));
    ok(rec.sha === SHA, 'the marker names the sha it was launched for');
    ok(rec.isolated === true, 'the run was ISOLATED (a marker that names a commit must have tested that commit)');
    ok(gateOf(Array.isArray(rec.partial)) && rec.partial.join() === SLICE, `the record says which slice ran (${(rec.partial || []).join()})`);
    ok(rec.result === (rec.failed.length ? 'red' : 'green'), 'green/red matches the recorded failure list');
    ok(typeof rec.ms === 'number' && rec.ms > 0 && verdictOf(Array.isArray(rec.timings)), 'the record carries a duration and per-suite timings');
    ok(rec.result === 'green', `the slice passed inside the isolated worktree (${rec.failed.join(', ') || 'no failures'})`);
    const log = fs.readFileSync(path.join(dir, `${SHA}.log`), 'utf-8');
    ok(gateOf(log.includes('HEAVY tier')) && verdictOf(log.includes(SLICE)), 'the log records what ran');
  }
  // "THE RUN FINISHED" AND "THE RUN HAS TIDIED UP" ARE TWO MOMENTS (round 4).
  // The marker is written inside heavyGate's `try` and `cleanup()` is its
  // `finally`, so between the marker appearing and the pid file / worktree
  // going away there is a window — and the window contains a `git worktree
  // remove --force` plus a `git worktree prune` against a repository this box
  // shares with ~160 checkouts. Reading the end state ONCE, immediately after
  // the marker, made these asserts a coin toss under load: measured failing
  // inside a full `npm run ci` run and passing in isolation seconds later,
  // which is a FALSE RED that blocks a push — the exact thing this whole split
  // exists to remove. So wait for the state being asserted, bounded, and say
  // how long it took (a cleanup that suddenly needs 25 s is a real finding).
  const waitFor = async (pred, ms = 30000) => {
    const t = Date.now();
    for (;;) { if (pred()) return Date.now() - t; if (Date.now() - t >= ms) return null; await sleep(50); }
  };
  const pidGoneMs = await waitFor(() => !fs.existsSync(pidFile));
  ok(pidGoneMs !== null, `the pid file is removed when the run ends (a dead pid must never read as "in flight"; ${pidGoneMs === null ? '>30000' : pidGoneMs}ms after the marker)`);

  // OUR worktree is gone. Deliberately NOT "no vs-ci-heavy- registration
  // exists" and NOT a line count: `git worktree list` is shared by every
  // checkout of this repository (~160 on this box), so another agent's heavy
  // run — or any of them adding a worktree while this suite runs — used to
  // fail this assert for reasons that have nothing to do with the launcher.
  // The child names its worktree after its own sha and pid, so we can ask
  // about exactly the one we caused.
  const ourWt = `vs-ci-heavy-${SHA.slice(0, 8)}-${pidRec.pid}`;
  const wtGoneMs = await waitFor(() => {
    const listed = spawnSync('git', ['-C', REPO, 'worktree', 'list'], { encoding: 'utf-8', env: GIT_ENV }).stdout || '';
    return !listed.includes(ourWt) && !fs.existsSync(path.join(os.tmpdir(), ourWt));
  });
  ok(wtGoneMs !== null,
    `the isolated worktree is cleaned up (${ourWt}: no registration, no directory; ${wtGoneMs === null ? '>30000' : wtGoneMs}ms after the marker)`);
  ok(verdictOf(worktreesBefore.includes(REPO)) || worktreesBefore.length > 0, 'the before/after worktree listing was readable (the assert above is non-vacuous)');

  // A second launch for a sha that is already running must not start a twin.
  fs.writeFileSync(pidFile, JSON.stringify({ sha: SHA, pid: process.pid, startedAt: Date.now() }));
  const twin = spawnSync(process.execPath, [path.join(REPO, 'scripts', 'ci.mjs'), '--heavy-launch', SHA, '--markers=' + dir, '--only=' + SLICE, ...lockArgs],
    { cwd: REPO, encoding: 'utf-8', env: GIT_ENV, timeout: 60000 });
  ok(verdictOf(/already running/.test(twin.stderr || '')), 'a second launch for an in-flight sha is refused, out loud');
  fs.unlinkSync(pidFile);

  // ── ONE HEAVY TIER PER MACHINE (2026-09-07 round 2) ────────────────────
  // Reproduced before the fix: two `--heavy-launch` calls ~20 ms apart for
  // DIFFERENT shas each started a full heavy tier, and the two runs ate each
  // other's ports and /tmp checkouts until the loser stamped a red that
  // blocked the next push. Here the two mechanisms are exercised for real.
  {
    // (1) SUPERSEDE, WITH BOTH OF ITS NEGATIVE CONTROLS DECIDED BY THE SAME
    //     LAUNCH so none of the three can pass vacuously:
    //       · an in-flight run for an ANCESTOR of the sha being pushed is
    //         killed — the newer commit subsumes it;
    //       · a run for a commit that is NOT an ancestor but IS the tip of a
    //         live branch is left alone — superseding it would throw away a
    //         verdict nobody is replacing, so it queues on the machine lock;
    //       · (2026-09-15) a run for a commit on NO branch — amended or rebased
    //         away, nothing can push it — is superseded like an ancestor:
    //         measured on d0e7a8d4's log, 40 of its 74 minutes were spent
    //         waiting behind exactly such a run;
    //       · a pid that does not READ as a heavy run is never killed, even
    //         for an ancestor. Superseding SIGTERMs a process GROUP, so the
    //         cost of a recycled pid (or of a pid file an older ci.mjs wrote
    //         without a `cmd`) is somebody else's work. Reading trusts;
    //         killing demands positive evidence.
    //     The two that must DIE or SURVIVE as heavy runs are real, parked
    //     `ci.mjs --heavy` processes (waiting on a lock somebody else holds),
    //     not stand-ins: the predicate under test reads /proc, so the fixture
    //     has to be the thing.
    // 主开发 r12482 (2): this scene's runs are ORPHANED on purpose (the launcher under test reads them through /proc inside a blocking
    // spawnSync; a killed run that were the suite's own child would stand there unreaped). So the shim — the one party that held the
    // handle — prints the IDENTITY of what it spawned, taken in its spawn's own run while that handle is unreaped (pid, kernel start,
    // boot); the suite keeps it beside the number (shimIds) and ends the run by it, never by the bare number
    const shimIds = new Map();
    const detach = (argv) => {
      const r = spawnSync(process.execPath, ['-e',
        'const {spawn}=require("child_process");const PI=require(process.argv[3]);const a=JSON.parse(process.argv[1]);const c=spawn(a[0],a.slice(1),{detached:true,stdio:"ignore",cwd:process.argv[2]});const id=c.exitCode===null&&c.signalCode===null?PI.identityOf(c.pid):null;c.unref();console.log(JSON.stringify({pid:c.pid,starttime:id?id.starttime:null,bootId:id?id.bootId:null}))',
        JSON.stringify(argv), REPO, path.join(REPO, 'src', 'proc-identity.js')], { encoding: 'utf-8', env: GIT_ENV });
      let id = null; try { id = JSON.parse((r.stdout || '').trim()); } catch { /* said below: no identity, nothing signalled */ }
      const pid = Number(id && id.pid);
      if (Number.isInteger(pid) && pid > 1) shimIds.set(pid, id);
      return pid;
    };
    // 主开发 r12482 (1): a process the suite spawns ITSELF, detached, holding the handle — its group's record (holdGroup) in the spawn's run
    const ownSleeper = () => { const c = spawn(process.execPath, ['-e', 'setTimeout(()=>{},120000)'], { detached: true, stdio: 'ignore', cwd: REPO, env: GIT_ENV }); return { c, g: holdGroup(c) }; };
    const endSleeper = (o) => (o.g ? endHeld(o.g, 'a sleeper of this suite') : endOwn(o.c, 'a sleeper of this suite (no record of its group)'));
    const sleeper = () => detach([process.execPath, '-e', 'setTimeout(()=>{},120000)']);
    const parkDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ci-heavy-park-'));
    const parkLock = path.join(parkDir, 'lock');
    const parkHolder = sleeper();
    fs.writeFileSync(parkLock, JSON.stringify({ pid: parkHolder, sha: 'f'.repeat(40), startedAt: Date.now() }));
    const parkedHeavy = (forSha) => detach([process.execPath, path.join(REPO, 'scripts', 'ci.mjs'),
      '--heavy', '--sha=' + forSha, '--isolate', '--markers=' + parkDir, '--only=' + SLICE, '--lock=' + parkLock, '--lock-wait-ms=600000']);

    const p1 = spawnSync('git', ['-C', REPO, 'rev-parse', 'HEAD~1'], { encoding: 'utf-8', env: GIT_ENV });
    const p2 = spawnSync('git', ['-C', REPO, 'rev-parse', 'HEAD~2'], { encoding: 'utf-8', env: GIT_ENV });
    // The "not an ancestor" control has to be a commit this repo KNOWS —
    // `deadbeef…` would be skipped by the unknown-commit branch and never
    // reach the ancestry test at all, which is exactly the kind of control
    // that passes without testing anything. `commit-tree` mints a real,
    // dangling commit off HEAD~1: it exists, and HEAD does not descend from it.
    const mintEnv = { ...GIT_ENV, GIT_AUTHOR_NAME: 'gate test', GIT_AUTHOR_EMAIL: 'gate@test.local', GIT_COMMITTER_NAME: 'gate test', GIT_COMMITTER_EMAIL: 'gate@test.local' };
    const minted = spawnSync('git', ['-C', REPO, 'commit-tree', 'HEAD^{tree}', '-p', (p1.stdout || '').trim() || 'HEAD', '-m', 'test-ci-heavy-launch: a commit HEAD does not descend from'],
      { encoding: 'utf-8', env: mintEnv });
    // A SECOND dangling commit: this one stays on no branch (the abandoned
    // shape), while the first is made the tip of a throwaway LOCAL BRANCH so
    // it reads as live. Per-pid name; deleted below.
    const minted2 = spawnSync('git', ['-C', REPO, 'commit-tree', 'HEAD^{tree}', '-p', (p1.stdout || '').trim() || 'HEAD', '-m', 'test-ci-heavy-launch: an ABANDONED commit (on no branch)'],
      { encoding: 'utf-8', env: mintEnv });
    const liveRef = `refs/heads/vs-ci-launch-live-${RUN_MARK}`;   // r5113: named by this process (pid + start mark)
    // A THIRD dangling commit, reachable ONLY from a remote-tracking ref that
    // is not origin/master (2026-09-16, verifier): the shape of a branch that
    // was pushed and then had its LOCAL branch deleted — routine worktree
    // cleanup here — whose verdict is still wanted. Per-pid name; deleted below.
    const minted3 = spawnSync('git', ['-C', REPO, 'commit-tree', 'HEAD^{tree}', '-p', (p1.stdout || '').trim() || 'HEAD', '-m', 'test-ci-heavy-launch: a commit reachable ONLY from a remote-tracking ref'],
      { encoding: 'utf-8', env: mintEnv });
    const remoteRef = `refs/remotes/origin/vs-ci-launch-remote-${RUN_MARK}`;
    if (p1.status === 0 && p2.status === 0 && minted.status === 0 && minted2.status === 0 && minted3.status === 0) {
      const OLD = p1.stdout.trim(), OLD2 = p2.stdout.trim();
      const NOTANC = minted.stdout.trim();
      const ABANDONED = minted2.stdout.trim();
      const REMOTE = minted3.stdout.trim();
      spawnSync('git', ['-C', REPO, 'update-ref', liveRef, NOTANC], { env: GIT_ENV });
      spawnSync('git', ['-C', REPO, 'update-ref', remoteRef, REMOTE], { env: GIT_ENV });
      try {   // r5113: the two refs are removed in a finally, whatever a leg below throws
      const refsContaining = (s) => (spawnSync('git', ['-C', REPO, 'for-each-ref', '--contains', s, 'refs/heads/', 'refs/remotes/'], { encoding: 'utf-8', env: GIT_ENV }).stdout || '').trim();
      ok(gateOf(refsContaining(NOTANC).includes(liveRef)) && refsContaining(ABANDONED) === '',
        `the live control is the tip of a local branch (${liveRef.slice(11)}) and the abandoned control is on NO branch (${ABANDONED.slice(0, 8)}) — the two shapes the launcher must tell apart`);
      ok(gateOf(refsContaining(REMOTE).includes(remoteRef)) && !refsContaining(REMOTE).includes('refs/heads/') && !/refs\/remotes\/origin\/master/.test(refsContaining(REMOTE)),
        `the remote-only control is reachable from ${remoteRef.slice(13)} and from no local branch and not origin/master (${REMOTE.slice(0, 8)})`);
      ok(spawnSync('git', ['-C', REPO, 'merge-base', '--is-ancestor', NOTANC, SHA], { env: GIT_ENV }).status !== 0
        && spawnSync('git', ['-C', REPO, 'cat-file', '-e', NOTANC + '^{commit}'], { env: GIT_ENV }).status === 0,
        `the NON-ancestor control is a commit this repo knows but HEAD does not descend from (${NOTANC.slice(0, 8)}) — so it reaches the ancestry test`);
      const vpid = parkedHeavy(OLD);       // a real heavy run for an ancestor ⇒ must die
      const opid = parkedHeavy(NOTANC);    // a real heavy run, not an ancestor, a LIVE branch tip ⇒ must live
      const apid = parkedHeavy(ABANDONED); // a real heavy run for a sha on NO branch ⇒ must die (2026-09-15)
      const rpid = parkedHeavy(REMOTE);    // a real heavy run for a sha ONLY a remote-tracking ref reaches ⇒ must live (2026-09-16)
      const spid = sleeper();              // NOT a heavy run, but an ancestor ⇒ must live
      // The parked runs must actually BE parked heavy runs before we judge them.
      const reads = (pid) => { try { return fs.readFileSync(`/proc/${pid}/cmdline`, 'utf-8').replace(/\0/g, ' '); } catch { return ''; } };
      for (let i = 0; i < 100 && !(reads(vpid).includes('ci.mjs') && reads(opid).includes('ci.mjs') && reads(apid).includes('ci.mjs') && reads(rpid).includes('ci.mjs')); i++) await sleep(50);
      ok(gateOf(reads(vpid).includes('--heavy')) && gateOf(reads(opid).includes('--heavy')) && gateOf(reads(apid).includes('--heavy')) && verdictOf(reads(rpid).includes('--heavy')),
        'the supersede fixtures are REAL parked `ci.mjs --heavy` processes (the predicate reads /proc)');
      ok(!reads(spid).includes('ci.mjs'), '…and the sleeper fixture deliberately is not one');
      for (const [s, p] of [[OLD, vpid], [NOTANC, opid], [ABANDONED, apid], [REMOTE, rpid], [OLD2, spid]]) {
        fs.writeFileSync(path.join(dir, `${s}.pid`), JSON.stringify({ sha: s, pid: p, startedAt: Date.now() }));
      }
      const sup = spawnSync(process.execPath, [path.join(REPO, 'scripts', 'ci.mjs'), '--heavy-launch', SHA, '--markers=' + dir, '--only=' + SLICE, ...lockArgs],
        { cwd: REPO, encoding: 'utf-8', env: GIT_ENV, timeout: 60000 });
      const serr = sup.stderr || '';
      ok(verdictOf(/superseded the run for/.test(serr)), `an in-flight run for an ANCESTOR is superseded, out loud (${serr.trim().split('\n').find((l) => /superseded/.test(l)) || 'silent'})`);
      ok(!fs.existsSync(path.join(dir, `${OLD}.pid`)), '…its pid file is removed (it is no longer in flight)');
      let dead = false;
      for (let i = 0; i < 100 && !dead; i++) { try { process.kill(vpid, 0); await sleep(50); } catch { dead = true; } }
      ok(verdictOf(dead), `…and the process it named is gone (pid ${vpid})`);
      let oAlive = false; try { process.kill(opid, 0); oAlive = true; } catch { }
      ok(gateOf(oAlive) && verdictOf(fs.existsSync(path.join(dir, `${NOTANC}.pid`))),
        'NEG: the SAME launch leaves the run for a NON-ancestor that is a LIVE branch tip alone (pid alive, pid file kept) — two branches may be pushed');
      let aDead = false;
      for (let i = 0; i < 100 && !aDead; i++) { try { process.kill(apid, 0); await sleep(50); } catch { aDead = true; } }
      ok(gateOf(aDead) && !fs.existsSync(path.join(dir, `${ABANDONED}.pid`)) && verdictOf(/on no local branch/.test(serr)),
        `…and SUPERSEDES the run for a sha on NO branch, saying why (pid ${apid} gone, pid file removed) — the 40-minute wait behind an amended-away sha`);
      let sAlive = false; try { process.kill(spid, 0); sAlive = true; } catch { }
      ok(gateOf(sAlive) && verdictOf(/NOT superseding/.test(serr)),
        'NEG: …and refuses to kill an ANCESTOR whose pid does not read as a heavy run, out loud (queues instead)');
      let rAlive = false; try { process.kill(rpid, 0); rAlive = true; } catch { }
      ok(gateOf(rAlive) && verdictOf(fs.existsSync(path.join(dir, `${REMOTE}.pid`))),
        `NEG (2026-09-16): the SAME launch leaves the run for a sha reachable ONLY from a remote-tracking ref alone (pid ${rpid} alive, pid file kept) — pushed, local branch deleted, verdict still wanted`);
      // r12482 (2): each orphaned run by the identity its shim took at its spawn: its group is listed only while the leader is still that
      // process, the leader ends, then each it led by its own number and start; a leader that is gone (the one the launcher superseded) gets NOTHING
      for (const p of [opid, apid, rpid, spid, parkHolder]) endLed(shimIds.get(p) || { pid: p }, 'an orphaned run of this scene');   // no identity from its shim: nothing signalled, a red by name
      console.log('  · (r12477 (ii)) UNDER-KILL, named: a member a parked run forked before its leader went is not signalled (the run has no container of its own); a parked run waits on its lock and forks nothing, and the row\'s stood-after read is the net');
      for (const s of [NOTANC, ABANDONED, REMOTE, OLD2]) { try { fs.unlinkSync(path.join(dir, `${s}.pid`)); } catch { } }
      } finally {
      spawnSync('git', ['-C', REPO, 'update-ref', '-d', liveRef], { env: GIT_ENV });
      spawnSync('git', ['-C', REPO, 'update-ref', '-d', remoteRef], { env: GIT_ENV });
      }
      const leftHere = (spawnSync('git', ['-C', REPO, 'for-each-ref', '--format=%(refname)', 'refs/heads/', 'refs/remotes/origin/'], { encoding: 'utf-8', env: GIT_ENV }).stdout || '').split('\n').filter((r) => LAUNCH_REF_RE.test(r) && r.endsWith('-' + RUN_MARK));
      ok(leftHere.length === 0, `NOTHING IS LEFT in the shared repository after the run: its two refs (…-${RUN_MARK}) removed in its finally${leftHere.length ? ' — left: ' + leftHere.join(', ') : ''}`);
      // The launch we just made is real; let it finish before the temp dir goes.
      for (let i = 0; i < 300 && fs.existsSync(path.join(dir, `${SHA}.pid`)); i++) await sleep(1000);
    } else {
      // A shallow CI checkout has no HEAD~2, and a runner with no git identity
      // cannot mint the control commit. SKIP loudly rather than pretend.
      console.log(`  – SKIP supersede legs: need HEAD~1/HEAD~2 and a mintable control commit (rev-parse ${p1.status}/${p2.status}, commit-tree ${minted.status}/${minted2.status}/${minted3.status}: ${(minted.stderr || '').trim().slice(0, 80)})`);
      endKnown(shimIds.get(parkHolder) || { pid: parkHolder }, 'the lock\'s holder');   // r12482 (2): the lock's holder by the identity its shim took, never the bare number
    }
    try { fs.rmSync(parkDir, { recursive: true, force: true }); } catch { }

    // (1a') A RUN STOPPED MID-WAY (主开发 r5113): a run killed before its finally leaves its two refs; the next start's sweep removes them
    // — and ONLY them: a running run's refs stay, a reused pid's are removed, every other name is never read. In a scratch repository of
    // the suite's own (the shared repository is never this leg's stage)
    {
      const sr = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ci-launch-refs-'));
      const idEnv = { ...GIT_ENV, GIT_AUTHOR_NAME: 'gate test', GIT_AUTHOR_EMAIL: 'gate@test.local', GIT_COMMITTER_NAME: 'gate test', GIT_COMMITTER_EMAIL: 'gate@test.local' };
      const g = (args, input) => spawnSync('git', ['-C', sr, ...args], { encoding: 'utf-8', env: idEnv, input });
      const D0 = ownSleeper(), L0 = ownSleeper(), dead = D0.c.pid, live = L0.c.pid;   // r12482 (1): the suite's own, by their handles
      try {
        g(['init', '-q']);
        const tree = (g(['hash-object', '-t', 'tree', '-w', '--stdin'], '').stdout || '').trim();
        const c = (g(['commit-tree', tree, '-m', 'a stand-in tip'], '').stdout || '').trim();
        for (let i = 0; i < 100 && !(startMarkOf(dead) && startMarkOf(live)); i++) await sleep(20);
        const dm = startMarkOf(dead), lm = startMarkOf(live);
        const name = (pid, mark) => [`refs/heads/vs-ci-launch-live-${pid}-${mark}`, `refs/remotes/origin/vs-ci-launch-remote-${pid}-${mark}`];
        const DEAD = name(dead, dm), LIVE = name(live, lm), REUSED = [`refs/heads/vs-ci-launch-live-${live}-${Number(lm) + 1}`], LEGACY = [`refs/heads/vs-ci-launch-live-${dead}`];
        const FOREIGN = ['refs/heads/vs-ci-launch-live-x', `refs/heads/vs-ci-launch-livery-${dead}-${dm}`, `refs/heads/feature-${dead}-${dm}`, `refs/remotes/upstream/vs-ci-launch-remote-${dead}-${dm}`];
        for (const r of [...DEAD, ...LIVE, ...REUSED, ...LEGACY, ...FOREIGN]) g(['update-ref', r, c]);
        endSleeper(D0);   // THE PLACED STOP: the run ends before its finally (through its record; the wait below sees it reaped)
        let gone = false;
        for (let i = 0; i < 200 && !gone; i++) { try { process.kill(dead, 0); await sleep(25); } catch { gone = true; } }
        if (!gone) ok(false, `HARNESS: the stopped run (pid ${dead}) was still there after 5 s — the sweep leg cannot judge`);
        const has = (r) => g(['rev-parse', '-q', '--verify', r]).status === 0;
        ok(gateOf(gone) && verdictOf([...DEAD, ...LEGACY].every(has)), 'a run stopped mid-way (killed before its finally) LEAVES its refs — the state the next start must clear');
        const sw = sweepStaleLaunchRefs(sr);
        ok(gateOf(gone) && ![...DEAD, ...LEGACY, ...REUSED].some(has) && [...sw.swept].sort().join(',') === [...DEAD, ...LEGACY, ...REUSED].sort().join(','),
          `the next start's sweep removes the stopped run's refs, the mark-less legacy one and a REUSED pid's (same pid, another start mark) — exactly those (${sw.swept.length})`, );
        ok(gateOf(LIVE.every(has)) && gateOf(FOREIGN.every(has)) && verdictOf(LIVE.every((r) => sw.kept.includes(r))),
          'NEG: a RUNNING run\'s refs stay (its pid runs with its own mark), and every other name — a look-alike, another prefix, another remote — is never touched');
      } finally {
        for (const o of [D0, L0]) endSleeper(o);
        try { fs.rmSync(sr, { recursive: true, force: true }); } catch { }
      }
    }

    // (1b) A SUPERSEDED RUN CLEANS UP AFTER ITSELF. Superseding SIGTERMs a run
    //      that is minutes into its tier, and node's default SIGTERM does not
    //      run `finally` — so the killed run would leave a full checkout in
    //      /tmp, a `git worktree list` registration that `worktree prune`
    //      cannot remove (the directory still exists), and the machine lock
    //      held. Drive it directly so the kill lands AFTER the worktree exists.
    {
      const kdir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ci-heavy-kill-'));
      const klock = path.join(kdir, 'lock');
      // r12482 (1): the suite spawns the heavy run ITSELF, detached, and holds the handle (its judgments below are on files, each awaited)
      const kc = spawn(process.execPath, [path.join(REPO, 'scripts', 'ci.mjs'), '--heavy', '--sha=' + SHA, '--isolate', '--markers=' + kdir, '--only=' + SLICE, '--lock=' + klock], { detached: true, stdio: 'ignore', cwd: REPO, env: GIT_ENV });
      const kG = holdGroup(kc);
      const kpid = kc.pid;
      const wtName = `vs-ci-heavy-${SHA.slice(0, 8)}-${kpid}`;
      // os.tmpdir(), not machineTmpDir(): a scratch CHECKOUT should follow
      // TMPDIR (it is per-run scratch, named by sha+pid). Only the LOCK has to
      // be a machine-wide name, which is why exactly one of them ignores it.
      const wtPath = path.join(os.tmpdir(), wtName);
      // WAIT UNTIL THE CHILD IS PAST `git worktree add`, NOT MERELY INSIDE IT.
      // Measured while mutation-testing this leg: killing during the add made
      // the "checkout removed" assert pass with the handlers DELETED, because
      // GIT cleans up its own interrupted add — the leg was measuring git, not
      // us. heavyGate symlinks node_modules only after the add SUCCEEDS, so
      // that symlink is the "the checkout is now ours to leak" signal. (A/B
      // with the corrected timing: handlers on ⇒ gone/unregistered/unlocked;
      // handlers off ⇒ all three left behind.)
      let appeared = false;
      for (let i = 0; i < 400 && !appeared; i++) { try { fs.lstatSync(path.join(wtPath, 'node_modules')); appeared = true; } catch { await sleep(50); } }
      ok(verdictOf(appeared), `a running heavy child really has an isolated checkout to leak, past \`worktree add\` (${wtName})`);
      if (appeared) {
        ok(verdictOf(fs.existsSync(klock)), '…and really holds the machine lock while it runs');
        // ONE SIGTERM (what superseding does), through its record; the one-signal road's answer is read here (heldEnds has no such verb)
        if (kG) { const r = signalGroup(kG, 'SIGTERM'); if (!r.ok) ok(false, `END NOT SENT: SIGTERM to the group of the running heavy child — ${r.why}`); } else endOwn(kc, 'the running heavy child (no record of its group)', 'SIGTERM');
        let gone = false;
        for (let i = 0; i < 200 && !gone; i++) { gone = !fs.existsSync(wtPath); if (!gone) await sleep(50); }
        ok(verdictOf(gone), '…and on SIGTERM (this is what superseding does) it removes that checkout');
        const wlist = spawnSync('git', ['-C', REPO, 'worktree', 'list'], { encoding: 'utf-8', env: GIT_ENV }).stdout || '';
        ok(!wlist.includes(wtName), '…leaves no registration behind in `git worktree list`');
        let lockGone = false;
        for (let i = 0; i < 100 && !lockGone; i++) { lockGone = !fs.existsSync(klock); if (!lockGone) await sleep(50); }
        ok(verdictOf(lockGone), '…and releases the machine lock (a killed run must not block the tier forever)');
        ok(!fs.readdirSync(kdir).some((f) => /\.(green|red)$/.test(f)), '…and writes NO verdict (it never finished)');
      }
      if (kG) endHeld(kG, 'the heavy child that was stopped'); else endOwn(kc, 'the heavy child that was stopped (no record of its group)');   // r12482 (1): whatever of it is left, through its record
      try { fs.rmSync(kdir, { recursive: true, force: true }); } catch { }
    }

    // (1c) A SUPERSEDED RUN STOPS AND CLAIMS NOTHING — the production path.
    //      heavyGate is spawnSync from top to bottom, so the SIGTERM handler
    //      cannot preempt it; the abort is a synchronous QUESTION asked between
    //      suites, and the launcher's removal of our pid file is the answer.
    //      Without it a superseded run finished the tier and stamped a marker
    //      whose build had been KILLED — a RED for the very commit the newer
    //      run replaced (measured while mutation-testing (1b)).
    {
      const sdir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ci-heavy-sup-'));
      const slock = path.join(sdir, 'lock');
      spawnSync(process.execPath, [path.join(REPO, 'scripts', 'ci.mjs'), '--heavy-launch', SHA, '--markers=' + sdir, '--only=' + SLICE, '--lock=' + slock, '--lock-wait-ms=5000'],
        { cwd: REPO, encoding: 'utf-8', env: GIT_ENV, timeout: 60000 });
      const spidFile = path.join(sdir, `${SHA}.pid`);
      ok(verdictOf(fs.existsSync(spidFile)), 'a launched run has a pid file — the thing superseding removes');
      // Remove it while the run is still working (its build alone takes ~2 s).
      try { fs.unlinkSync(spidFile); } catch { }
      // Wait for the run to CLOSE. `/HEAVY/` alone matches its own opening
      // line ("release gate — HEAVY tier: …"), so it has to be the summary.
      const readLog = () => { try { return fs.readFileSync(path.join(sdir, `${SHA}.log`), 'utf-8'); } catch { return ''; } };
      let done = false;
      for (let i = 0; i < 600 && !done; i++) { done = /HEAVY (GATE|TIER) (GREEN|RED|ABORTED|SKIPPED)/.test(readLog()); if (!done) await sleep(50); }
      const slog = readLog();
      ok(verdictOf(done), `the superseded run reached its closing line (${(slog.trim().split('\n').pop() || '(no output)').slice(0, 90)})`);
      ok(verdictOf(/stopping: superseded by a newer push/.test(slog)), `…and removing it makes the run STOP, saying why (${(slog.match(/stopping: [^\n]*/) || ['(never said)'])[0]})`);
      ok(!fs.readdirSync(sdir).some((f) => /\.(green|red)$/.test(f)),
        `…and it writes NO verdict for a commit whose run it did not finish (${fs.readdirSync(sdir).join(' ')})`);
      ok(verdictOf(/NO VERDICT WRITTEN/.test(slog)), '…and its closing line says so');
      ok(gateOf(/HEAVY TIER ABORTED/.test(slog)) && !/HEAVY (GATE|TIER) GREEN/.test(slog),
        '…and calls itself ABORTED, never GREEN — a tier that ran zero suites did not pass, and "HEAVY TIER GREEN" is quotable out of context');
      try { fs.rmSync(sdir, { recursive: true, force: true }); } catch { }
    }

    // (1d) SUPERSESSION MUST FREE THE MACHINE — SO IT NEVER RETRIES THE SUITE
    //      IT JUST KILLED. Superseding SIGTERMs the process GROUP, so the suite
    //      in flight dies of OUR kill; retry-once then re-ran it — a whole heavy
    //      suite (up to its budget) — before the loop top asked `abandoned()`
    //      again, and the superseded run HELD the machine lock throughout while
    //      the newer run printed "waiting up to 40 min for the machine". That is
    //      the opposite of why supersession kills instead of queueing (round 2
    //      ①a). Measured in a throwaway repo with a 90 s heavy stub, superseded
    //      6 s in; the verdict never changed (a signalled run writes none either
    //      way), the COST did.
    //
    //      It runs against a stub REPOSITORY — its own git history, its own
    //      ci.mjs copy, its own lock, one instant and one sleeping "heavy"
    //      suite — because the real tier's suites cannot be made to sleep, and
    //      the control arm has to be the REAL module with this one fix reverted.
    {
      const SLOW = (SUITES.find((x) => x.tier === 'heavy' && x.name !== SLICE) || {}).name;
      const CI_SRC = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8');
      const GUARD = /\n\s*abandonedWhy = abandoned\(\);\n\s*if \(abandonedWhy\) \{ console\.log\(`\\n\[ci:heavy\] stopping: \$\{abandonedWhy\}`\); break; \}\n(\s*\/\/ RETRY ONCE)/;
      const preFix = CI_SRC.replace(GUARD, '\n$1');
      ok(!!SLOW && gateOf(GUARD.test(CI_SRC)) && preFix !== CI_SRC,
        `the ask-before-retry guard is present and the control's patch applies (slow slice: ${SLOW})`);

      const stubRepo = (ciSource) => {
        // The sleeping suite announces itself so the supersede lands while it
        // is really running, instead of at a guessed moment.
        const r = stubGateRepo('supersede', { ciSource, commits: 2, suites: {
          [SLOW]: `import fs from 'node:fs';\nfs.writeFileSync(process.env.VS_SUPERSEDE_SENTINEL, String(process.pid));\nsetTimeout(() => console.log('ALL PASS (1)'), 10000);\n`,
          [SLICE]: "console.log('ALL PASS (1)');\n",
        } });
        return { root: r.root, A: r.shas[0], B: r.shas[1], lock: r.lock, sentinel: path.join(r.root, 'started') };
      };

      // ONE arm, used for the product and for the pre-fix control: launch a run
      // for A whose only suite sleeps, wait until that suite is really running,
      // then push a DESCENDANT — the production supersede path.
      const arm = async (ciSource, patience = 400) => {
        const r = stubRepo(ciSource);
        const env = { ...GIT_ENV, VS_SUPERSEDE_SENTINEL: r.sentinel };
        const ciOf = (...a) => spawnSync(process.execPath, [path.join(r.root, 'scripts', 'ci.mjs'), ...a, '--lock=' + r.lock, '--lock-wait-ms=20000'],
          { cwd: r.root, encoding: 'utf-8', env, timeout: 60000 });
        ciOf('--heavy-launch', r.A, '--only=' + SLOW);
        for (let i = 0; i < 200 && !fs.existsSync(r.sentinel); i++) await sleep(50);
        const started = fs.existsSync(r.sentinel);
        const pidRec = (() => { try { return JSON.parse(fs.readFileSync(path.join(r.root, 'data', 'ci-heavy', `${r.A}.pid`), 'utf-8')); } catch { return null; } })();
        const aId = pidRec ? idOf(pidRec.pid) : null;   // the run's birth, read with its number: the end below never goes by the number alone
        const sup = ciOf('--heavy-launch', r.B, '--only=' + SLICE);
        const logA = () => { try { return fs.readFileSync(path.join(r.root, 'data', 'ci-heavy', `${r.A}.log`), 'utf-8'); } catch { return ''; } };
        // The polls exit the moment they are satisfied, so the product arm's
        // budget is generous (a loaded box must not make a fast-tier suite
        // flaky); the control arm is given 2 s, long enough to catch the retry
        // in the act and far short of the 10 s suite it is re-running.
        let closed = false;
        for (let i = 0; i < patience && !closed; i++) { closed = /HEAVY (GATE|TIER) (GREEN|RED|ABORTED|SKIPPED)/.test(logA()); if (!closed) await sleep(50); }
        const markers = () => { try { return fs.readdirSync(path.join(r.root, 'data', 'ci-heavy')); } catch { return []; } };
        let bDone = false;
        for (let i = 0; i < patience && !bDone; i++) { bDone = markers().some((f) => f === `${r.B}.green` || f === `${r.B}.red`); if (!bDone) await sleep(50); }
        const bPid = (() => { try { return JSON.parse(fs.readFileSync(path.join(r.root, 'data', 'ci-heavy', `${r.B}.pid`), 'utf-8')).pid; } catch { return null; } })();
        const bId = bPid ? idOf(bPid) : null;
        const out = { started, closed, bDone, log: logA(), sup: (sup.stdout || '') + (sup.stderr || ''),
          lockHolder: (() => { try { return JSON.parse(fs.readFileSync(r.lock, 'utf-8')).pid; } catch { return null; } })(),
          aPid: pidRec && pidRec.pid, markers: markers(), root: r.root, A: r.A, B: r.B };
        // Leave nothing running or checked out: the pre-fix arm is killed
        // mid-retry ON PURPOSE, so its own cleanup never runs. Each isolated
        // worktree is named after the sha and the pid that made it, so this
        // removes OURS and can never touch another run's (round 2 ④).
        for (const [pid, id, sha2] of [[out.aPid, aId, r.A], [bPid, bId, r.B]]) {
          if (!pid) continue;
          // no birth: the run was over before its start was read. UNDER-KILL, named (r12477 (ii)): once the run itself is over, a
          // member of its group left behind is not signalled (the stub suite it may leave ends by itself after 10 s)
          if (id) endLed(id, 'a run of the stub repository');
          try { fs.rmSync(path.join(os.tmpdir(), `vs-ci-heavy-${sha2.slice(0, 8)}-${pid}`), { recursive: true, force: true }); } catch { }
        }
        return out;
      };

      const good = await arm(CI_SRC);
      ok(gateOf(good.started) && verdictOf(/superseded the run for/.test(good.sup)), 'the sleeping suite was really running when the newer push superseded it');
      ok(!/retrying once/.test(good.log), '…and the superseded run does NOT re-run the suite our own SIGTERM just killed');
      ok(gateOf(good.closed) && verdictOf(/stopping: /.test(good.log)), `…it stops instead, saying why (${(good.log.match(/stopping: [^\n]*/) || ['(never said)'])[0]})`);
      ok(!good.markers.some((f) => new RegExp(`^${good.A}\\.(green|red)$`).test(f)), '…and still claims nothing for the commit it did not finish');
      ok(verdictOf(good.bDone), '…and the MACHINE IS FREED: the superseding run gets the lock and finishes (this is what supersession is for)');
      try { fs.rmSync(good.root, { recursive: true, force: true }); } catch { }

      // NEGATIVE CONTROL: the same fixture against the REAL module with this
      // one guard reverted — it must re-run the killed suite and sit on the
      // lock while the newer run waits, or the assertions above prove nothing.
      const bad = await arm(preFix, 40);  // 2 s: long enough to catch the retry, far short of the 10 s suite
      ok(verdictOf(bad.started), 'NEG: the pre-fix arm reached the same starting point');
      ok(verdictOf(/retrying once/.test(bad.log)), 'NEG: without the guard the superseded run RETRIES the suite it was killed in');
      ok(!bad.bDone && bad.lockHolder === bad.aPid,
        `NEG: …and holds the machine lock meanwhile, so the newer run waits (holder pid ${bad.lockHolder}, superseded pid ${bad.aPid})`);
      try { fs.rmSync(bad.root, { recursive: true, force: true }); } catch { }
    }

    // (1e) …AND RETRY-ONCE STILL RETRIES. (1d) added a question immediately
    //      before the retry, so the control it needs is the case it must NOT
    //      change: a suite that fails for its OWN reasons, with nobody
    //      superseding anything, must still be re-run — and a pass on the
    //      second try is recorded as FLAKY, which is the entire reason
    //      retry-once exists. Same stub repository, run in the FOREGROUND (no
    //      supersede, no kill), with a suite that fails once and then passes.
    {
      const SLOW = (SUITES.find((x) => x.tier === 'heavy' && x.name !== SLICE) || {}).name;
      // The marker lives OUTSIDE the checkout: --isolate runs the suite in a
      // fresh worktree, so anything written inside it is invisible to the retry.
      const { root, sha } = stubGateRepo('retry', {
        ciSource: fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8'),
        suites: { [SLOW]: `import fs from 'node:fs';\nconst m = process.env.VS_FLAKY_MARKER;\nif (fs.existsSync(m)) { console.log('ALL PASS (1)'); } else { fs.writeFileSync(m, '1'); console.log('1 FAILED (0 passed)'); process.exit(1); }\n` },
      });
      const r = spawnSync(process.execPath, [path.join(root, 'scripts', 'ci.mjs'), '--heavy', '--sha=' + sha, '--isolate',
        '--only=' + SLOW, '--lock=' + path.join(root, 'lock'), '--lock-wait-ms=20000'],
        { cwd: root, encoding: 'utf-8', env: { ...GIT_ENV, VS_FLAKY_MARKER: path.join(root, 'flaky-marker') }, timeout: 120000 });
      const out = (r.stdout || '') + (r.stderr || '');
      ok(verdictOf(/retrying once/.test(out)), 'a suite that fails on its OWN is still retried (the guard added in (1d) does not swallow the flaky path)');
      const marker = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, 'data', 'ci-heavy', `${sha}.green`), 'utf-8')); } catch { return null; } })();
      ok(!!marker && r.status === 0, `…and a pass on the second try is a GREEN verdict, not a red (exit ${r.status})`);
      ok(!!marker && verdictOf((marker.flaky || []).includes(SLOW)), `…recorded as FLAKY, never laundered into a plain green (${marker && JSON.stringify(marker.flaky)})`);
      // THE RERUN LEDGER + THE LOAD STAMP (lane ci-aidev-desktop-batch, q-038 ④): the rerun is one ledger line beside the
      // markers (both outcomes, both loads, the first run's ✗ lines) and said in the log; every suite line carries its load
      const ledger = (() => { try { return fs.readFileSync(path.join(root, 'data', 'ci-heavy', 'reruns.jsonl'), 'utf-8').trim().split('\n').map((l) => JSON.parse(l)); } catch { return []; } })();
      ok(ledger.length === 1 && ledger[0].suite === SLOW && ledger[0].again.ok === true && gateOf(Array.isArray(ledger[0].first.load)) && ledger[0].first.load.length === 2 && ledger[0].sha === sha,
        `…and ONE line in data/ci-heavy/reruns.jsonl: the suite, red → green, both loads (${JSON.stringify(ledger[0] || null).slice(0, 160)})`);
      ok(verdictOf(new RegExp(`RERUN LEDGER ${SLOW}: red \\(load [\\d.]+→[\\d.]+\\) → GREEN — FLAKY, counted`).test(out)), '…said in the log, never silent');
      ok(gateOf(new RegExp(`✓ ${SLOW} \\(\\d+ms\\) \\[lane \\w+\\] load [\\d.]+→[\\d.]+ — ALL PASS`).test(out)) && verdictOf(new RegExp(`✗ ${SLOW} FAILED \\(\\d+ms\\) \\[lane \\w+\\] load [\\d.]+→[\\d.]+`).test(out)),
        'every suite line (✓ and ✗) carries the box\'s 1-min loadavg at its start → end');
      try { fs.rmSync(root, { recursive: true, force: true }); } catch { }
    }

    // (1e2) THE DESKTOP BATCH'S LANES (lane ci-aidev-desktop-batch): --serial-overlap=1 starts the serial lane beside the
    //       last parallel suite instead of after it (CONTROL: without it, after), and VIBESPACE_CI_LANE_ROOT gives each
    //       lane its own HOME / XDG_RUNTIME_DIR (0700) / session bus and no DISPLAY. A stub parallel suite that runs 4 s
    //       and the first real SERIAL row as a stub that stamps when it starts (ci.mjs SERIAL, read — not a name: lane
    //       cpu-ratio-controls took test-exit-run off the clock and out of the serial lane, int272).
    {
      const SER = (SERIAL.find((x) => SUITES.some((y) => y.name === x.name && y.tier === 'heavy')) || {}).name;
      ok(!!SER, `a heavy SERIAL row to stand in for (${SER})`);
      const PAR = (SUITES.find((x) => x.tier === 'heavy' && x.name !== SLICE && x.name !== SER) || {}).name;
      const stamp = (who) => `fs.appendFileSync(process.env.VS_OVERLAP_LOG, JSON.stringify({ who: ${JSON.stringify(who)}, at: Date.now(), home: process.env.HOME, run: process.env.XDG_RUNTIME_DIR, display: process.env.DISPLAY || null, bus: process.env.DBUS_SESSION_BUS_ADDRESS || null }) + '\\n');\n`;
      const IMP = "import fs from 'node:fs';\n";
      const arm = (extra, laneRoot) => {
        const s = stubGateRepo('overlap', { ciSource: fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8'),
          suites: { [PAR]: IMP + stamp('par') + `await new Promise((r) => setTimeout(r, 4000));\n` + stamp('par-end') + "console.log('ALL PASS (1)');\n", [SER]: IMP + stamp('ser') + "console.log('ALL PASS (1)');\n" } });
        const log = path.join(s.root, 'overlap.jsonl');
        const r = spawnSync(process.execPath, [path.join(s.root, 'scripts', 'ci.mjs'), '--heavy', '--sha=' + s.sha, '--isolate', '--only=' + PAR + ',' + SER, '--lock=' + s.lock, '--lock-wait-ms=20000', ...extra],
          // no lane root = NONE, even when the caller's own run has one (B-88e5's whole measure: the test machine's heavy runner sets
          // VIBESPACE_CI_LANE_ROOT and laneEnv hands every suite the runner's env, so the control inherited a root): spawn drops an undefined key
          { cwd: s.root, encoding: 'utf-8', env: { ...GIT_ENV, VS_OVERLAP_LOG: log, VIBESPACE_CI_LANES: '2', DISPLAY: ':77', VIBESPACE_CI_LANE_ROOT: laneRoot || undefined }, timeout: 120000 });
        const rows = (() => { try { return fs.readFileSync(log, 'utf-8').trim().split('\n').map((l) => JSON.parse(l)); } catch { return []; } })();
        const at = (w) => (rows.find((x) => x.who === w) || {}).at;
        const out = { status: r.status, out: (r.stdout || '') + (r.stderr || ''), rows, ser: at('ser'), parEnd: at('par-end') };
        try { fs.rmSync(s.root, { recursive: true, force: true }); } catch { }
        return out;
      };
      const LR = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ci-lanes-'));
      const ov = arm(['--serial-overlap=1'], LR);
      ok(ov.status === 0 && gateOf(ov.ser) && gateOf(ov.parEnd) && ov.ser < ov.parEnd && verdictOf(/serial lane starts at \d+s beside 1 parallel suite\(s\) still in flight \(--serial-overlap=1\)/.test(ov.out)),
        `--serial-overlap=1: the serial lane (${SER}) started BESIDE the last parallel suite, ${ov.parEnd && ov.ser ? ov.parEnd - ov.ser : '?'} ms before it ended — and says so`);
      const p = ov.rows.find((x) => x.who === 'par') || {}, sr = ov.rows.find((x) => x.who === 'ser') || {};
      let mode = 0; try { mode = fs.statSync(p.run).mode & 0o777; } catch { }
      ok(p.home === path.join(LR, 'lane-1', 'home') && p.run === path.join(LR, 'lane-1', 'run') && mode === 0o700 && p.display === null && sr.home === path.join(LR, 'lane-S', 'home'),
        `VIBESPACE_CI_LANE_ROOT: each lane's suites run with its own HOME + XDG_RUNTIME_DIR (0700) and no DISPLAY (lane 1: ${p.home}; the serial lane: ${sr.home})`);
      const haveDbus = spawnSync('sh', ['-c', 'command -v dbus-daemon'], { encoding: 'utf-8' }).status === 0;
      ok(!haveDbus || (p.bus === 'unix:path=' + path.join(LR, 'lane-1', 'run', 'bus') && verdictOf(/lane env: a private HOME \+ XDG_RUNTIME_DIR \+ session bus per lane under .* \(2 of 2 buses up\)/.test(ov.out))),
        `…and its own session bus, started for the lanes and ended after them (${haveDbus ? p.bus : 'SKIP: no dbus-daemon on this box'})`);
      fs.rmSync(LR, { recursive: true, force: true });
      const ctl = arm([], null);
      ok(ctl.status === 0 && gateOf(ctl.ser) && gateOf(ctl.parEnd) && ctl.ser >= ctl.parEnd && verdictOf(new RegExp(`parallel lanes drained in \\d+s — serial lane: ${SER}`).test(ctl.out)),
        'CONTROL: without --serial-overlap the serial lane runs AFTER the parallel lanes drain (alone, as measured)');
      ok((ctl.rows.find((x) => x.who === 'par') || {}).display === ':77', `CONTROL: with no lane root the suite inherits the caller's env (DISPLAY :77 here; the caller's own run ${GIT_ENV.VIBESPACE_CI_LANE_ROOT ? 'HAS a lane root, not handed on' : 'has no lane root'})`);
    }

    // (1f) A SUITE THAT CRASHES IS A VERDICT, NOT A SUPERSESSION (round 4).
    //      `killedFromOutside` read ANY signal except our own ETIMEDOUT as
    //      "somebody terminated this run", so a suite dying of a V8 heap-limit
    //      OOM (measured on this box: {status:null, signal:'SIGABRT'}), a
    //      native crash (SIGSEGV) or the kernel OOM killer ({signal:'SIGKILL'})
    //      abandoned the tier AT that suite: every later suite skipped, NO
    //      marker written, and — because `failed` is empty for an abandoned run
    //      — exit 0. The Actions heavy job's only signal IS the exit code
    //      (`--heavy --dirty-ok`, the runner is thrown away), so it showed a
    //      GREEN tick for a tier that crashed and ran nothing after; locally
    //      nothing blocked the next push either.
    //      Driven on a stub REPOSITORY because no real heavy suite can be asked
    //      to abort, and the control arm is the REAL module with exactly the two
    //      guards this round added reverted.
    {
      const heavyNames = SUITES.filter((s) => s.tier === 'heavy' && s.name !== SLICE).map((s) => s.name);
      const [OOM, RED] = heavyNames;
      const CI_SRC = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8');
      const NARROW = "export const killedFromOutside = (r) => !!(r && r.signal && OUTSIDE_SIGNALS.includes(r.signal) && !(r.error && r.error.code === 'ETIMEDOUT'));";
      const WIDE = "export const killedFromOutside = (r) => !!(r && r.signal && !(r.error && r.error.code === 'ETIMEDOUT'));";
      const ABORT_EXIT = '    if (abandonedWhy) return 4;\n';
      const preFix = CI_SRC.replace(NARROW, WIDE).replace(ABORT_EXIT, '');
      ok(!!OOM && !!RED && gateOf(CI_SRC.includes(NARROW)) && gateOf(CI_SRC.includes(ABORT_EXIT))
        && preFix !== CI_SRC && !preFix.includes(NARROW) && !preFix.includes(ABORT_EXIT),
        `both round-4 guards are present and the pre-fix control's patch applies (crashing slice: ${OOM}, red slice: ${RED})`);

      // `--only` preserves the ORDER GIVEN, so the crash really is first and
      // "the second suite ran" is a statement about not abandoning the tier.
      const suites = {
        // A V8 heap-limit OOM aborts the process; process.abort() raises the
        // same signal in 3 ms instead of minutes and gigabytes.
        [OOM]: 'process.abort();\n',
        [RED]: "console.log('1 FAILED (0 passed)');\nprocess.exit(1);\n",
      };
      const crashArm = (ciSource) => {
        const s = stubGateRepo('crash', { ciSource, suites });
        // ONE lane: the pre-fix control's "RED never runs" is a statement
        // about ORDER, which only the sequential tier makes.
        const r = spawnSync(process.execPath, [path.join(s.root, 'scripts', 'ci.mjs'), '--heavy', '--sha=' + s.sha, '--isolate',
          '--only=' + OOM + ',' + RED, '--lock=' + s.lock, '--lock-wait-ms=20000'],
          { cwd: s.root, encoding: 'utf-8', env: { ...GIT_ENV, VIBESPACE_CI_LANES: '1' }, timeout: 180000 });
        const out = (r.stdout || '') + (r.stderr || '');
        const red = s.markers().find((f) => f === `${s.sha}.red`);
        return { status: r.status, out, markers: s.markers(), root: s.root,
          rec: red ? JSON.parse(fs.readFileSync(path.join(s.root, 'data', 'ci-heavy', red), 'utf-8')) : null };
      };

      const crash = crashArm(CI_SRC);
      ok(verdictOf(/SIGABRT/.test(crash.out)), `the crashing suite really died on a signal (${(crash.out.match(/✗ [^\n]*SIG[^\n]*/) || ['NO SIGNAL — this leg is vacuous'])[0].trim()})`);
      ok(!!crash.rec, 'a CRASHED suite is a fact about the code under test: the tier writes a RED marker');
      ok(!!crash.rec && gateOf(crash.rec.failed.includes(OOM)) && verdictOf(crash.rec.failed.includes(RED)),
        `…naming BOTH — the crash no longer abandons the tier before the next suite runs (${JSON.stringify((crash.rec || {}).failed)})`);
      ok(crash.status === 1, `…and the run exits 1 = RED (got ${crash.status})`);
      try { fs.rmSync(crash.root, { recursive: true, force: true }); } catch { }

      const preCrash = crashArm(preFix);
      ok(!preCrash.markers.some((f) => /\.(green|red)$/.test(f)),
        `NEG: reading ANY signal as "outside" abandons the tier at the crash and writes no verdict (${preCrash.markers.join(' ') || 'no markers'})`);
      ok(gateOf(/stopping: this run was terminated from outside/.test(preCrash.out)) && verdictOf(/ABORTED/.test(preCrash.out)),
        'NEG: …it calls a crash a termination and stops there');
      ok(!new RegExp(`✓ ${RED}|✗ ${RED} FAILED`).test(preCrash.out), `NEG: …so ${RED} never runs at all`);
      ok(preCrash.status === 0,
        'NEG: …and it EXITS 0 — the green Actions tick for a tier that crashed and ran nothing (the defect, end to end)');
      try { fs.rmSync(preCrash.root, { recursive: true, force: true }); } catch { }

      // …AND AN ABORTED TIER NEVER EXITS 0, whatever abandoned it. A missing
      // pid file is the supersede signal the launcher sends (it unlinks ours),
      // so pointing --pid-file at a path that does not exist is the production
      // abort with no 16-minute wait attached.
      const abortArm = (ciSource) => {
        const s = stubGateRepo('abort', { ciSource, suites: { [SLICE]: "console.log('ALL PASS (1)');\n" } });
        const r = spawnSync(process.execPath, [path.join(s.root, 'scripts', 'ci.mjs'), '--heavy', '--sha=' + s.sha, '--isolate',
          '--only=' + SLICE, '--lock=' + s.lock, '--lock-wait-ms=20000', '--pid-file=' + path.join(s.root, 'never-written.pid')],
          { cwd: s.root, encoding: 'utf-8', env: GIT_ENV, timeout: 180000 });
        const out = (r.stdout || '') + (r.stderr || '');
        try { fs.rmSync(s.root, { recursive: true, force: true }); } catch { }
        return { status: r.status, out, markers: s.markers() };
      };
      const aborted = abortArm(CI_SRC);
      ok(gateOf(/HEAVY TIER ABORTED/.test(aborted.out)) && !aborted.markers.some((f) => /\.(green|red)$/.test(f)),
        'a superseded run stops, says ABORTED and writes no verdict');
      ok(aborted.status === 4, `…and exits 4 = ABORTED, never 0 (got ${aborted.status}) — Actions cannot show a green tick for it`);
      const preAborted = abortArm(CI_SRC.replace(ABORT_EXIT, ''));
      ok(preAborted.status === 0,
        'NEG: without that one line the same abandoned run exits 0, i.e. reports success for a tier that ran nothing');
    }

    // THE LOCK LEGS STAND ON A STUB REPOSITORY (主开发 r7261, lane bl-ci): their subject is the module's lock and its markers —
    // exit 3 and a skipped note while a live holder keeps the lock, a dead holder's lock stolen and the green written — never this
    // checkout's build. On this checkout the stolen-lock run was the suite's SECOND real build (223 s on the box at load 10.2, the
    // first launch's own log); the stub's build is `node -e "0"`, its slice a pass stub, its ci.mjs the real module.
    const LS = stubGateRepo('lock', { ciSource: fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8'), suites: { [SLICE]: "console.log('ALL PASS (1)');\n" }, commits: 1 });
    // (2) THE MACHINE LOCK: a second heavy run does not start while another
    //     holds it, and says NO VERDICT WRITTEN instead of stamping one.
    const heldLock = path.join(dir, 'held.lock');
    const H0 = ownSleeper(), hpid = H0.c.pid;   // r12482 (1): the holder is the suite's own, by its handle
    fs.writeFileSync(heldLock, JSON.stringify({ pid: hpid, sha: 'f'.repeat(40), startedAt: Date.now() }));
    const waitDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ci-heavy-lock-'));
    const t2 = Date.now();
    const blocked = spawnSync(process.execPath, [path.join(LS.root, 'scripts', 'ci.mjs'), '--heavy', '--sha=' + LS.sha, '--isolate', '--markers=' + waitDir, '--only=' + SLICE, '--lock=' + heldLock, '--lock-wait-ms=2000'],
      { cwd: LS.root, encoding: 'utf-8', env: GIT_ENV, timeout: 120000 });
    const bout = (blocked.stdout || '') + (blocked.stderr || '');
    ok(blocked.status === 3, `a heavy run that never gets the machine lock exits 3 = did not run (got ${blocked.status})`);
    ok(gateOf(/HEAVY TIER SKIPPED/.test(bout)) && verdictOf(/NO VERDICT WRITTEN/.test(bout)), '…and says SKIPPED / NO VERDICT WRITTEN, never "GATE GREEN"');
    ok(!fs.existsSync(path.join(waitDir, `${LS.sha}.green`)) && !fs.existsSync(path.join(waitDir, `${LS.sha}.red`)),
      '…and writes NO green/red marker (a run that did not happen claims nothing)');
    ok(verdictOf(fs.existsSync(path.join(waitDir, `${LS.sha}.skipped`))), '…but leaves a `skipped` note so ci:status can say the commit has no verdict');
    ok(Date.now() - t2 >= 2000, `…after actually waiting for its budget (${Date.now() - t2}ms ≥ 2000)`);
    endSleeper(H0);
    await new Promise((r) => { if (H0.c.exitCode !== null || H0.c.signalCode !== null) r(); else H0.c.once('exit', r); });   // r12482 (1): reaped before the control reads a DEAD holder
    // NEGATIVE CONTROL: the same command with a DEAD holder steals the stale
    // lock and runs — otherwise one crashed run would block the tier forever.
    fs.writeFileSync(heldLock, JSON.stringify({ pid: hpid, sha: 'f'.repeat(40), cmd: 'ci.mjs', startedAt: Date.now() }));
    const stolen = spawnSync(process.execPath, [path.join(LS.root, 'scripts', 'ci.mjs'), '--heavy', '--sha=' + LS.sha, '--isolate', '--markers=' + waitDir, '--only=' + SLICE, '--lock=' + heldLock, '--lock-wait-ms=2000'],
      { cwd: LS.root, encoding: 'utf-8', env: GIT_ENV, timeout: 300000 });
    ok(stolen.status === 0 && verdictOf(fs.existsSync(path.join(waitDir, `${LS.sha}.green`))),
      `NEG: a lock whose holder is DEAD is stolen and the tier runs (exit ${stolen.status})`);
    ok(!fs.existsSync(path.join(waitDir, `${LS.sha}.skipped`)), '…and the green verdict replaces the earlier skipped note');
    ok(!fs.existsSync(heldLock), 'the machine lock is released when the run ends');
    fs.rmSync(waitDir, { recursive: true, force: true });
    try { spawnSync('git', ['-C', LS.root, 'worktree', 'prune'], { env: GIT_ENV }); } catch { }
    try { fs.rmSync(LS.root, { recursive: true, force: true }); } catch { }
  }

  // 主开发 r14404 (lane bl-tests-a): THE TABLE, CUT ONCE. (4)'s cut (主开发 r7260 / r7314: the REAL ci.mjs whose fast rows are cut, IN
  // THE TABLE's TEXT, to seven fixed by position) is lifted here word for word, so (3) takes it too: (3)'s three stub tiers ran a stub
  // of EVERY fast row (1225 at 2.369.451, 108.2 s of this row's own clock) where its legs read ONE probe row — the first in tier order,
  // which the cut keeps. Both sections call it; each says its own red by name when the table's anchors move.
  const cutTable = () => {
      const CI_SRC_FULL = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8');
      const FAST_ALL = SUITES.filter((s) => s.tier === 'fast').map((s) => s.name);
      const KEEP = [...new Set([...FAST_ALL.slice(0, 3), ...(FAST_ALL.includes('test-chat-e2e') ? ['test-chat-e2e'] : []), ...FAST_ALL.slice(-3)])];
      const TABLE_HEAD = '\nexport const SUITES = [\n', TABLE_END = '\n];\n\n// Suites that are in NEITHER tier';
      const cutAt = CI_SRC_FULL.split(TABLE_HEAD).length === 2 && CI_SRC_FULL.split(TABLE_END).length === 2;
      if (!cutAt) return { CI_SRC_FULL, FAST_ALL, KEEP, cutAt };
      const ROW_RE = /^  \{ name: '([a-z0-9-]+)', tier: 'fast'/;
      const h = CI_SRC_FULL.indexOf(TABLE_HEAD) + TABLE_HEAD.length, e = CI_SRC_FULL.indexOf(TABLE_END);
      const kept = CI_SRC_FULL.slice(h, e).split('\n').filter((l) => { const m = ROW_RE.exec(l); return !m || KEEP.includes(m[1]); });
      const CI_SRC_A = CI_SRC_FULL.slice(0, h) + kept.join('\n') + CI_SRC_FULL.slice(e);
      const fastNames = FAST_ALL.filter((n) => KEEP.includes(n));
      const keptRows = kept.filter((l) => ROW_RE.test(l)).map((l) => ROW_RE.exec(l)[1]);
      return { CI_SRC_FULL, FAST_ALL, KEEP, cutAt, ROW_RE, kept, CI_SRC_A, fastNames, keptRows };
  };

  section('(3) the fast tier gates a commit');
  // ── (3) THE FAST TIER ALSO GATES A COMMIT, NOT JUST "THIS TREE" (round 5)
  //     The hook now runs `ci.mjs --isolate --sha=<x>` when a pushed ref's tip
  //     is not HEAD; test-ci-gate proves the hook ASKS for that, against a stub
  //     ci.mjs. Nothing proved ci.mjs HONOURS it — so this drives the REAL
  //     fastGate on a stub repository and reads which TREE the suites saw.
  //     Two commits: the base, and a HEAD that adds `marker-b`. Isolated at the
  //     base, the probe suite must NOT see marker-b; run in place it must.
  {
    const CUT3 = cutTable(), FAST_ALL3 = SUITES.filter((s) => s.tier === 'fast').map((s) => s.name);   // 主开发 r14404: (4)'s cut, not every fast row
    ok(verdictOf(CUT3.cutAt && CUT3.fastNames[0] === FAST_ALL3[0]),
      `(3) runs its three stub tiers over the cut table — ${CUT3.cutAt ? CUT3.fastNames.length : 'NOT CUT, all'} of the ${FAST_ALL3.length} fast rows, the probe row (the first in tier order) kept (主开发 r14404)`);
    const fastNames = CUT3.cutAt ? CUT3.fastNames : FAST_ALL3;
    const PROBE = fastNames[0];
    const suites = {};
    for (const n of fastNames) suites[n] = "console.log('ALL PASS (1)');\n";
    suites[PROBE] = "import fs from 'node:fs';\nfs.appendFileSync(process.env.VS_FAST_PROBE, JSON.stringify({ cwd: process.cwd(), sawMarkerB: fs.existsSync('marker-b') }) + '\\n');\nconsole.log('ALL PASS (1)');\n";
    const CI_SRC_F = CUT3.cutAt ? CUT3.CI_SRC_A : fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8');   // the table's TEXT cut too: no gap line
    const fastArm = (ciSource, args) => {
      const s = stubGateRepo('fastiso', { ciSource, suites, commits: 1 });
      fs.writeFileSync(path.join(s.root, 'marker-b'), 'b\n');
      spawnSync('git', ['-C', s.root, 'add', '-A'], { env: { ...GIT_ENV, ...GIT_ID } });
      spawnSync('git', ['-C', s.root, 'commit', '-q', '-m', 'adds marker-b'], { env: { ...GIT_ENV, ...GIT_ID } });
      // OUTSIDE the checkout, like (1e)'s flaky marker: a file written into the
      // repo makes the tree DIRTY, and a dirty tree earns no green marker — the
      // in-place control below asserts it does earn one.
      const probeFile = path.join(dir, `fast-probe-${path.basename(s.root)}.ndjson`);
      const r = spawnSync(process.execPath, [path.join(s.root, 'scripts', 'ci.mjs'), ...args.map((a) => a.replace('%SHA%', s.sha))],
        { cwd: s.root, encoding: 'utf-8', env: { ...GIT_ENV, VS_FAST_PROBE: probeFile }, timeout: 300000 });
      let probe = null;
      try { probe = JSON.parse(fs.readFileSync(probeFile, 'utf-8').trim().split('\n')[0]); } catch { }
      const marked = fs.existsSync(path.join(s.root, '.git', 'ci-green'));
      const out = (r.stdout || '') + (r.stderr || '');
      try { spawnSync('git', ['-C', s.root, 'worktree', 'prune'], { env: GIT_ENV }); } catch { }
      try { fs.rmSync(s.root, { recursive: true, force: true }); } catch { }
      return { status: r.status, out, probe, marked, root: s.root, base: s.sha };
    };
    const iso = fastArm(CI_SRC_F, ['--isolate', '--sha=%SHA%']);
    ok(iso.status === 0 && !!iso.probe, `the fast tier runs with --isolate --sha (exit ${iso.status})`);
    ok(!!iso.probe && iso.probe.sawMarkerB === false && iso.probe.cwd !== iso.root,
      `…in a scratch worktree AT that commit: the suites ran in ${iso.probe ? path.basename(iso.probe.cwd) : '?'} and did NOT see the file HEAD adds`);
    ok(verdictOf(/ALL GREEN[^\n]*isolated worktree at the commit being pushed/.test(iso.out)),
      '…and the closing line NAMES its subject, so "ALL GREEN" is never about a tree nobody is publishing');
    ok(!iso.marked && verdictOf(/green marker not written/.test(iso.out)),
      '…and it writes NO .git/ci-green: it did not gate the tree the marker would let the next push skip');
    // The in-place run is the control: same module, same repo, no --isolate.
    const inplace = fastArm(CI_SRC_F, []);
    ok(inplace.status === 0 && !!inplace.probe && inplace.probe.sawMarkerB === true && inplace.probe.cwd === inplace.root,
      'CONTROL: without --isolate the same module runs in the working tree (it sees the file HEAD adds)');
    ok(gateOf(inplace.marked) && verdictOf(/ALL GREEN[^\n]*\(this working tree\)/.test(inplace.out)),
      '…names THAT subject instead, and earns the green marker');
    // NEGATIVE CONTROL: the real module with the one line that isolates removed
    // — the hook would still pass --isolate --sha and the tier would still gate
    // the working tree, silently.
    const NEUTER = ["    if (isolate) { wt = addScratchWorktree(sha, 'fast'); runRoot = wt; }",
      "    if (false) { wt = addScratchWorktree(sha, 'fast'); runRoot = wt; }"];
    ok(verdictOf(CI_SRC_F.includes(NEUTER[0])), 'the pre-fix control patches a line that is really in ci.mjs (otherwise it proves nothing)');
    const neutered = fastArm(CI_SRC_F.replace(...NEUTER), ['--isolate', '--sha=%SHA%']);
    ok(!!neutered.probe && neutered.probe.sawMarkerB === true,
      'NEG: with that one line removed, --isolate --sha runs the tier against the WORKING TREE again (the defect)');
  }

  section('(4) absences');
  // ── (4) A SUITE THE GATED COMMIT DOES NOT CONTAIN IS AN ABSENCE (round 6)
  //     Both tiers take the suite TABLE from the ci.mjs that is RUNNING and the
  //     suite SOURCES from the commit being gated, and `--isolate --sha=<x>`
  //     makes those two different commits. A name the table has and the commit
  //     does not used to be `node <scratch>/scripts/<name>.mjs` ⇒
  //     MODULE_NOT_FOUND ⇒ RED, and the fast tier is fail-fast, so the push was
  //     hard-blocked. Reproduced with the REAL module against REAL history
  //     before the fix: `--isolate --sha=5d54ffe5` (master's tip) died on
  //     test-ci-gate after 51 green suites — master is missing exactly the two
  //     fast suites this branch adds, so once this gate ships, every branch and
  //     tag that predates it is unpushable (measured: master's tip 2 of 73 fast
  //     suites absent, master~300 42 of 73, tag v2.30.0 all 73).
  absences: {   // a labeled block: a missed cut anchor STOPS this section after its named red (主开发 r7314)
    // WHAT THIS SECTION PROTECTS: a suite the RUNNING table names and the GATED commit lacks is an ABSENCE under --isolate —
    // skipped, named and counted, never a MODULE_NOT_FOUND red — while in place it stays red, a present failing suite stays red,
    // and a commit holding none of them gets NO VERDICT. THE TABLE, CUT (主开发 r7260 (2) / r7261, lane bl-ci): the stub
    // repository's ci.mjs is the REAL module whose fast rows are cut to SEVEN — the first three in tier order, the real-turn row,
    // the last three (the absent one last) — so each stub tier runs seven stubs, not one per fast row: written at 73 rows, the
    // section ran three whole tiers of 1022 stubs at 1023, and grew with every row. The seven are fixed by position, so the count
    // cannot grow with the table.
    const CUT4 = cutTable(), { CI_SRC_FULL, FAST_ALL, KEEP, cutAt } = CUT4;   // 主开发 r14404: the cut, lifted (above (3))
    // THE CUT IS MADE IN THE TABLE's TEXT (主开发 r7314, the cut's own heavy read): an isolated run reads the GATED commit's table
    // from its ci.mjs TEXT (fastTableGapAt) — a cut made only at run time left that text naming every fast row, and every closing
    // line carried «apart from these reds, … NOT RUN BY THIS STEP» (the isolated red's control read it as a different line). Each
    // fast row of the table is ONE line (`  { name: '<n>', tier: 'fast', …`): the rows outside the seven are dropped from the text,
    // so the running table and the gated table are the same seven and no gap is said.
    ok(verdictOf(cutAt), 'the cut finds the ONE head and the ONE end of the real suite table in ci.mjs (a moved anchor STOPS this section here, by name)');
    if (!cutAt) { console.log('  (4) STOPPED: the table\'s anchors moved — no stub tier runs over the whole table (the cost the cut removed)'); break absences; }
    const { kept, CI_SRC_A, fastNames, keptRows } = CUT4;
    // what bites: the text holds EXACTLY the kept rows, and the gap leg below reads «— N of <that count> suites ran» exact
    ok(JSON.stringify(keptRows) === JSON.stringify(fastNames) && fastNames.length === KEEP.length,
      `the table's text keeps exactly ${fastNames.length} of its ${FAST_ALL.length} fast rows (the first three, the real-turn row, the last three — fixed by position, whatever the table grows to): ${fastNames.join(', ')}`);
    ok(verdictOf(FAST_ALL.includes('test-chat-e2e')), 'the real-turn row test-chat-e2e is a FAST row (its NO VERDICT control below reads it; if it leaves the fast tier this line says so by name, never a control that drops out)');
    const PASS_STUB = "console.log('ALL PASS (1)');\n";
    const FAIL_STUB = "console.log('1 FAILED (0 passed)');\nprocess.exit(1);\n";
    // The absent one is the LAST in the tier order, so everything before it
    // really ran: an assert that passes because the tier stopped early would
    // prove the opposite of what it says.
    const ABSENT = fastNames[fastNames.length - 1];
    const fastStub = (tag, { ciSource, present, failing = null }) => {
      const suites = {};
      for (const n of present) suites[n] = n === failing ? FAIL_STUB : PASS_STUB;
      return stubGateRepo(tag, { ciSource, suites, commits: 1 });
    };
    const runFast = (s, args, envExtra = {}) => {
      const r = spawnSync(process.execPath, [path.join(s.root, 'scripts', 'ci.mjs'), ...args.map((a) => a.replace('%SHA%', s.sha))],
        { cwd: s.root, encoding: 'utf-8', env: { ...GIT_ENV, ...envExtra }, timeout: 300000 });
      const out = (r.stdout || '') + (r.stderr || '');
      try { spawnSync('git', ['-C', s.root, 'worktree', 'prune'], { env: GIT_ENV }); } catch { }
      try { fs.rmSync(s.root, { recursive: true, force: true }); } catch { }
      return { status: r.status, out };
    };

    const present = fastNames.filter((n) => n !== ABSENT);
    const gap = runFast(fastStub('absent', { ciSource: CI_SRC_A, present }), ['--isolate', '--sha=%SHA%']);
    ok(gap.status === 0, `an isolated run whose commit is missing a suite this table names is GREEN, not a blocked push (exit ${gap.status})`);
    ok(gateOf(new RegExp(`⊘ ${ABSENT} — SKIPPED: not present at`).test(gap.out)) && verdictOf(new RegExp(`SKIPPED \\(absent at [0-9a-f]{8}[^\\n]*\\): ${ABSENT}`).test(gap.out)),
      `…and it NAMES the suite it did not run, twice: at the moment it skipped it and in the closing summary (${ABSENT})`);
    ok(gateOf(new RegExp(`ALL GREEN[^\\n]*— \\d+ of ${fastNames.length} suites ran; 1 not present at that commit`).test(gap.out)) && !/NOT RUN BY THIS STEP/.test(gap.out),
      `…and "ALL GREEN" carries the count, so it is never a sentence about ${fastNames.length} suites when ${fastNames.length - 1} ran`);
    // SCOPING CONTROL: the same missing file with NO --isolate is still a RED.
    // In place the table and the tree come from one checkout, so a missing file
    // means this tree disagrees with its own table — the skip must not reach it.
    const inplaceGap = runFast(fastStub('absent-inplace', { ciSource: CI_SRC_A, present }), []);
    ok(inplaceGap.status === 1 && verdictOf(/release gate is RED/.test(inplaceGap.out)),
      `CONTROL: the same absent suite in an IN-PLACE run is still RED (exit ${inplaceGap.status}) — a tree that disagrees with its own table is a defect, not an absence`);
    // CONTROL: a suite that EXISTS at the target and fails is still a RED —
    // the fix must not turn "isolated" into "lenient".
    const isoRed = runFast(fastStub('absent-red', { ciSource: CI_SRC_A, present: fastNames, failing: fastNames[0] }), ['--isolate', '--sha=%SHA%']);
    ok(isoRed.status === 1 && verdictOf(new RegExp(`✗ ${fastNames[0]} — release gate is RED`).test(isoRed.out)),
      `CONTROL: a suite that EXISTS at the gated commit and FAILS is still RED under --isolate (exit ${isoRed.status})`);
    // …and a commit that contains NONE of them claims nothing (an old tag).
    // Measured for real: `--isolate --sha=<v2.30.0>` ⇒ 73 of 73 absent, 0.8 s.
    const allGone = runFast(fastStub('absent-all', { ciSource: CI_SRC_A, present: [] }), ['--isolate', '--sha=%SHA%']);
    ok(allGone.status === 0 && gateOf(/NO VERDICT — the fast tier could not gate/.test(allGone.out)) && !/ALL GREEN/.test(allGone.out),
      `a commit containing NONE of the suites gets NO VERDICT, never a vacuous ALL GREEN — and is not blocked (exit ${allGone.status})`);
    // (lane claude-steer-inject r7c) …and so under VS_NO_REAL_CLI=1, which every acceptance / integration run sets: the
    // by-name skip of the real-turn row applies only to a suite PRESENT at the commit (r6 skipped it before the absence
    // check, so an all-absent commit counted one skip and claimed ALL GREEN) — and a skip by name never counts as a run
    const allGoneNoCli = runFast(fastStub('absent-all-nocli', { ciSource: CI_SRC_A, present: [] }), ['--isolate', '--sha=%SHA%'], { VS_NO_REAL_CLI: '1' });
    ok(allGoneNoCli.status === 0 && gateOf(/NO VERDICT — the fast tier could not gate[^\n]*none of its/.test(allGoneNoCli.out)) && !/ALL GREEN/.test(allGoneNoCli.out) && !/○ SKIPPED test-chat-e2e/.test(allGoneNoCli.out),
      `(r7c) under VS_NO_REAL_CLI=1 a commit containing NONE of the suites is still NO VERDICT — the absent real-turn row stays absent, never a by-name skip (exit ${allGoneNoCli.status})`);
    if (fastNames.includes('test-chat-e2e')) {
      const onlyE2e = runFast(fastStub('only-e2e-nocli', { ciSource: CI_SRC_A, present: ['test-chat-e2e'] }), ['--isolate', '--sha=%SHA%'], { VS_NO_REAL_CLI: '1' });
      ok(onlyE2e.status === 0 && gateOf(/○ SKIPPED test-chat-e2e — VS_NO_REAL_CLI=1/.test(onlyE2e.out)) && gateOf(/NO VERDICT — [^\n]*SKIPPED by name/.test(onlyE2e.out)) && !/ALL GREEN/.test(onlyE2e.out),
        `(r7c) …and a commit whose ONLY present suite is the real-turn row, skipped by name: nothing ran ⇒ NO VERDICT, never «ALL GREEN — 1 of N ran» (exit ${onlyE2e.status})`);
    }
    // NEGATIVE CONTROL: the real module with the existence check removed.
    const NEUTER_A = ["  if (absentIsSkip && !fs.existsSync(path.join(root, 'scripts', s.name + '.mjs'))) {",
      '  if (false) {'];
    ok(verdictOf(CI_SRC_A.includes(NEUTER_A[0])), 'the pre-fix control patches a line that is really in ci.mjs (otherwise it proves nothing)');
    const preAbsent = runFast(fastStub('absent-neg', { ciSource: CI_SRC_A.replace(...NEUTER_A), present }), ['--isolate', '--sha=%SHA%']);
    ok(preAbsent.status === 1 && verdictOf(/MODULE_NOT_FOUND|Cannot find module/.test(preAbsent.out)),
      `NEG: without the check the same push is RED with MODULE_NOT_FOUND (exit ${preAbsent.status}) — the defect, hard-blocking every older ref`);

    // …AND THE HEAVY TIER, WHICH IS ISOLATED ON EVERY RUN.
    const heavyNames = SUITES.filter((s) => s.tier === 'heavy').map((s) => s.name);
    const [H_PRESENT, H_ABSENT] = heavyNames;
    const runHeavy = (s, only) => {
      const r = spawnSync(process.execPath, [path.join(s.root, 'scripts', 'ci.mjs'), '--heavy', '--sha=' + s.sha, '--isolate',
        '--only=' + only, '--lock=' + path.join(s.root, 'lock'), '--lock-wait-ms=20000'],
        { cwd: s.root, encoding: 'utf-8', env: GIT_ENV, timeout: 300000 });
      let rec = null;
      for (const k of ['green', 'red']) { try { rec = JSON.parse(fs.readFileSync(path.join(s.root, 'data', 'ci-heavy', `${s.sha}.${k}`), 'utf-8')); } catch { } }
      const out = (r.stdout || '') + (r.stderr || '');
      try { spawnSync('git', ['-C', s.root, 'worktree', 'prune'], { env: GIT_ENV }); } catch { }
      try { fs.rmSync(s.root, { recursive: true, force: true }); } catch { }
      return { status: r.status, out, rec };
    };
    const hGap = runHeavy(stubGateRepo('absent-heavy', { ciSource: CI_SRC_A, suites: { [H_PRESENT]: PASS_STUB }, commits: 1 }), `${H_PRESENT},${H_ABSENT}`);
    ok(hGap.status === 0 && !!hGap.rec && hGap.rec.result === 'green',
      `the heavy tier also skips a suite absent at the sha instead of stamping a RED for it (exit ${hGap.status}, marker ${hGap.rec && hGap.rec.result})`);
    ok(!!hGap.rec && (hGap.rec.absent || []).join() === H_ABSENT && verdictOf((hGap.rec.timings || []).every((t) => t.name !== H_ABSENT)),
      `…and the MARKER says which ones (absent: ${hGap.rec && JSON.stringify(hGap.rec.absent)}), so "N suites" is not a claim about a suite that was never there`);
    ok(verdictOf(/HEAVY GATE GREEN[^\n]*1 of 2 suites ran; 1 not present at that commit/.test(hGap.out)), '…as does the closing line the operator reads');
    const hAllGone = runHeavy(stubGateRepo('absent-heavy-all', { ciSource: CI_SRC_A, suites: { [H_PRESENT]: PASS_STUB }, commits: 1 }), H_ABSENT);
    ok(!hAllGone.rec && gateOf(/every suite in this run is absent/.test(hAllGone.out)) && verdictOf(/NO VERDICT WRITTEN/.test(hAllGone.out)),
      'a heavy run in which EVERY suite was absent writes NO marker and says so (a green for zero suites is the vacuous verdict `--only` already refuses on a typo)');
  }

  section('(5) lanes');
  // ── (5) LANES (2026-09-15): the same stub tier over 3 lanes and over 1 —
  //     the marker records the lane count and every suite's lane, and the
  //     parallel wall is a fraction of the sequential one.
  {
    const heavyNames = SUITES.filter((s) => s.tier === 'heavy' && s.name !== SLICE).map((s) => s.name);
    const [A1, A2, A3] = heavyNames;
    const CI_SRC_L = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8');
    const SLEEPER = "setTimeout(() => console.log('ALL PASS (1)'), 1500);\n";
    const laneArm = (lanes) => {
      const s = stubGateRepo('lanes', { ciSource: CI_SRC_L, suites: { [A1]: SLEEPER, [A2]: SLEEPER, [A3]: SLEEPER } });
      const t = Date.now();
      const r = spawnSync(process.execPath, [path.join(s.root, 'scripts', 'ci.mjs'), '--heavy', '--sha=' + s.sha, '--isolate',
        '--only=' + [A1, A2, A3].join(','), '--lock=' + s.lock, '--lock-wait-ms=20000'],
        { cwd: s.root, encoding: 'utf-8', env: { ...GIT_ENV, VIBESPACE_CI_LANES: String(lanes) }, timeout: 180000 });
      const out = (r.stdout || '') + (r.stderr || '');
      let rec = null;
      try { rec = JSON.parse(fs.readFileSync(path.join(s.root, 'data', 'ci-heavy', `${s.sha}.green`), 'utf-8')); } catch { }
      // the suites' own wall, read off the run's lane summary (the build and
      // the worktree add are the same in both arms)
      const suitesMs = (() => { const m = /lanes: \d+ parallel \((\d+)s\)/.exec(out); return m ? Number(m[1]) * 1000 : null; })();
      try { fs.rmSync(s.root, { recursive: true, force: true }); } catch { }
      return { status: r.status, out, rec, ms: Date.now() - t, suitesMs };
    };
    const par = laneArm(3), seq = laneArm(1);
    ok(par.status === 0 && !!par.rec && par.rec.lanes === 3, `three 1.5 s stubs over 3 lanes: GREEN, marker says lanes: 3 (exit ${par.status})`);
    ok(!!par.rec && new Set((par.rec.timings || []).map((t) => t.lane)).size === 3 && (par.rec.timings || []).length === 3,
      `…and every suite's timing names its lane (${JSON.stringify((par.rec && par.rec.timings || []).map((t) => t.lane))})`);
    ok(gateOf(/\[lane [123]\]/.test(par.out)) && verdictOf(/3 parallel lane\(s\)/.test(par.out)), 'the log tags each suite line with its lane and announces the lane count');
    ok(seq.status === 0 && !!seq.rec && seq.rec.lanes === 1 && verdictOf((seq.rec.timings || []).every((t) => t.lane === '1')), 'CONTROL: VIBESPACE_CI_LANES=1 is the sequential tier (every suite on lane 1)');
    ok(par.suitesMs !== null && seq.suitesMs !== null && par.suitesMs <= 3000 && seq.suitesMs >= 4000,
      `the parallel suites' wall is one stub, the sequential one is three (parallel ${par.suitesMs}ms, sequential ${seq.suitesMs}ms)`);
  }

  section('(6) the lanes reap');
  // ── (6) THE LANES REAP (2026-09-16, the 2.369.104 integration): master wired
  //     the scratch-orphan reaper into the SYNC runner only, and the heavy tier
  //     runs every suite through runSuiteAsync — so a merged tier would have
  //     reaped nothing between suites (the verifier reproduced 0 calls inside
  //     laneWorker). A stub suite leaves a detached node behind under a
  //     scratch dir it then removes (the exact leak shape: 504 device daemons)
  //     and a second one under a scratch dir that STAYS — the control that the
  //     lanes' sweep is the evidence-based rule, not "kill what the suite spawned".
  //     B-1d08 (2026-09-29): the leak is judged OLD (past the stale floor) and the
  //     stray a suite plants must never be one another run's sweep could take — so the
  //     two real processes are named nowhere as scratch on the machine (cwd /, no scratch
  //     env) and the stub SUITE writes their rows into a FAKE process table the stub
  //     tier's lanes judge (`VIBESPACE_CI_REAP_PROCFS`), under its own sweep lock
  //     (`VIBESPACE_CI_REAPER_LOCK`): the leak 30 min old under a removed dir, the
  //     control seconds old under a dir that stays. VERIFY r2 (R2): a seam LISTS and
  //     never signals (a table's word about a pid is not the kernel's), so the leg reads
  //     the lanes' verdict off the log and finds the leak still alive; the kill itself is
  //     gated in-process by test-scratch-reaper (§5/§5b, the `procRoot` option).
  {
    const heavyNames = SUITES.filter((s) => s.tier === 'heavy' && s.name !== SLICE).map((s) => s.name);
    const [R1] = heavyNames;
    const CI_SRC_R = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8');
    const pidsFile = path.join(dir, 'orphans.json');
    const procfs = path.join(dir, 'reap-procfs'), reapLock = path.join(dir, 'reap.lock');
    const ORPHAN_STUB = `import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
const PROCFS = process.env.VIBESPACE_CI_REAP_PROCFS;
const leave = () => { const c = spawn(process.execPath, ['-e', 'setTimeout(()=>{},120000)'], { cwd: '/', detached: true, stdio: 'ignore', env: { PATH: process.env.PATH } }); c.unref(); return c.pid; };
const row = (pid, name, ppid, cwd, bornMs) => { const d = path.join(PROCFS, String(pid)); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, 'stat'), pid + ' (' + name + ') S ' + ppid + ' ' + pid + ' ' + pid + ' 0 -1 4194560 0 0 0 0 0 0 0 0 20 0 1 0 12345 0 0'); fs.writeFileSync(path.join(d, 'cmdline'), name + '\\0leaked.js\\0'); fs.writeFileSync(path.join(d, 'environ'), ''); fs.symlinkSync(cwd, path.join(d, 'cwd')); fs.utimesSync(d, bornMs / 1000, bornMs / 1000); };
const goneDir = path.join('/tmp', 'vs-reapstub-gone-' + process.pid + '-nowhere'), kept = fs.mkdtempSync(path.join('/tmp', 'vs-reapstub-kept-' + process.pid + '-'));
const st = (pid) => { try { const t = fs.readFileSync('/proc/' + pid + '/stat', 'latin1'); return Number(t.slice(t.lastIndexOf(')') + 2).split(' ')[19]); } catch { return 0; } };
const out = { gone: leave(), kept: leave(), keptDir: kept }; out.goneStart = st(out.gone); out.keptStart = st(out.kept);
row(1, 'systemd', 0, '/', Date.now());
row(out.gone, 'node', 1, goneDir, Date.now() - 30 * 60 * 1000);
row(out.kept, 'node', 1, kept, Date.now());
fs.writeFileSync(process.env.VS_TEST_ORPHAN_PIDS, JSON.stringify(out));
console.log('ALL PASS (1)');
`;
    const s = stubGateRepo('reap', { ciSource: CI_SRC_R, suites: { [R1]: ORPHAN_STUB } });
    const r = spawnSync(process.execPath, [path.join(s.root, 'scripts', 'ci.mjs'), '--heavy', '--sha=' + s.sha, '--isolate',
      '--only=' + R1, '--lock=' + s.lock, '--lock-wait-ms=20000'],
      { cwd: s.root, encoding: 'utf-8', env: { ...GIT_ENV, VIBESPACE_CI_LANES: '2', VS_TEST_ORPHAN_PIDS: pidsFile, VIBESPACE_CI_REAP_PROCFS: procfs, VIBESPACE_CI_REAPER_LOCK: reapLock }, timeout: 180000 });
    const out = (r.stdout || '') + (r.stderr || '');
    let o = null; try { o = JSON.parse(fs.readFileSync(pidsFile, 'utf-8')); } catch { }
    const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
    ok(r.status === 0 && !!o && o.gone > 0 && o.kept > 0, `the stub tier ran GREEN over the lanes and left two detached processes behind (exit ${r.status})`);
    // r8616 / r8622 (lane bl-ci): THE RUNNER's OWN REAPER LINES, SAID — box row 2386 (1b25c6b07) read both legs below red and the file
    // could not say why: the reaper prints them only when ITS OWN lock holder answers (REAPER_LOCK_WAIT_MS + 3 s) and the seam's scratch
    // root reads a live owner. A reaper that SKIPPED («[ci] scratch reaper SKIPPED — …», its lock) judged nothing: NOT FORMED, said by
    // name with its own reason, the law not judged in this run (its row is asked again); a seam REFUSED («scratch reaper skipped: …
    // refused …», the lanes' catch) reaches the legs and stays red
    const reaperLines = out.split('\n').map((l) => l.trim()).filter((l) => /\[ci\] scratch reaper|scratch reaper skipped|\[ci\] reaping /.test(l));
    console.log(`  · the runner's own reaper lines (${reaperLines.length}): ${reaperLines.map((l) => l.slice(0, 220)).join(' | ') || 'none'}`);
    // r8897 (the short round wf_192948de-8d7, both readers' should): NOT FORMED only when EVERY reaper call of the run judged nothing —
    // each call prints «judging the FAKE process table» when it judges, or its own skip line; one call that judged (the launch's, or the
    // one between suites) and found nothing leaves the legs to be judged, and they red. A NOT FORMED is a ✗ line: the gate counts it
    // red, never a green and never placed (ci.mjs placedVerdict: a ✗ naming NOT FORMED is not placeable), and its row is asked again
    const reaperFormed = (lines) => { const judged = lines.filter((l) => /\[ci\] scratch reaper: judging the FAKE process table/.test(l)).length, skipped = lines.filter((l) => /\[ci\] scratch reaper skipped — /i.test(l)); return { judged, skipped: skipped.length, first: skipped[0] || null, notFormed: skipped.length > 0 && judged === 0 && !lines.some((l) => /listed under the test seam/.test(l)) }; };
    {
      const J = '[ci] scratch reaper: judging the FAKE process table /tmp/vs-x/p (VIBESPACE_CI_REAP_PROCFS, a test seam)', S = '[ci] scratch reaper skipped — the lock holder did not answer: nothing judged, nothing signalled';   // the reaper's own skip line (its case read either way)
      const all = reaperFormed([S, S]), one = reaperFormed([J, S]), none = reaperFormed([]);
      ok(all.notFormed === true && one.notFormed === false && none.notFormed === false, `PLANTED: every reaper call judging nothing is NOT FORMED; one call that judged beside one that judged nothing is no NOT FORMED (its legs are judged and red); no reaper line at all is no NOT FORMED (the legs red) — ${JSON.stringify({ all: all.notFormed, one: one.notFormed, none: none.notFormed })}`);
    }
    const formed = reaperFormed(reaperLines);
    if (formed.notFormed) ok(false, `NOT FORMED: every one of the stub tier's ${formed.skipped} reaper call(s) judged nothing between suites — its own first line «${formed.first.slice(0, 200)}» — so the lanes' judgement of the orphan is not judged in this run: no reading, the row is asked once more`);
    else {
    // verify r2 (R2, 2026-09-29): a test seam LISTS and never signals — the lanes JUDGE the leak between suites and print it
    // with its evidence; the real process the stub left is still alive (this suite ends it below, by pid + starttime)
    ok(!!o && gateOf(alive(o.gone)) && verdictOf(/\[ci\] scratch reaper: 1 victim\(s\) listed under the test seam, none signalled/.test(out)), `the orphan whose scratch dir is GONE (30 min old) is judged by the lanes between suites and printed — and NOT signalled: a seam is dry (pid ${o && o.gone} alive)`);
    ok(verdictOf(/\[ci\] reaping 1 scratch orphan process\(es\) from 1 finished scratch dir\(s\): \/tmp\/vs-reapstub-gone-/.test(out)), '…and the log says so, naming the dir (the sync runner\'s exact line)');
    }
    ok(!!o && verdictOf(alive(o.kept)), `CONTROL: the detached process whose scratch dir STAYS (young, a possible run in flight) is spared (pid ${o && o.kept})`);
    // end what the stub planted — by pid AND the starttime it recorded (a recycled number is somebody else's); a start it could not read (0) is a red by name
    if (o) { for (const [pid, st0] of [[o.kept, o.keptStart], [o.gone, o.goneStart]]) { if (pid > 0) endKnown({ pid, starttime: st0 || null }, 'a process the stub left behind'); } try { fs.rmSync(o.keptDir, { recursive: true, force: true }); } catch { } }
    try { fs.rmSync(procfs, { recursive: true, force: true }); } catch { }
    try { fs.rmSync(s.root, { recursive: true, force: true }); } catch { }
  }

  section('(7) the affected tier, end to end');
  // ── (7) THE AFFECTED TIER, END TO END, PUSHED FROM ANOTHER CHECKOUT
  //     (2026-09-16, verifier): the selection used to be computed from the
  //     working tree BEFORE the scratch worktree existed. A branch rewires a
  //     heavy-named suite onto src/b.js (c1) and then changes src/b.js (c2);
  //     the tier is run for c2 from the BASE checkout, where that suite still
  //     imports nothing — the old code selected nothing but the always rows.
  {
    const heavyNames = SUITES.filter((s) => s.tier === 'heavy' && !s.always && !(s.reads && s.reads.length) && s.name !== SLICE).map((s) => s.name);
    const [X1, X2] = heavyNames;
    const CI_SRC_X = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8');
    const PASS = "console.log('ALL PASS (1)');\n";
    const s = stubGateRepo('affected', { ciSource: CI_SRC_X, suites: { [X1]: PASS, [X2]: PASS } });
    const genv = { ...GIT_ENV, ...GIT_ID };
    const w = (rel, body) => { fs.mkdirSync(path.dirname(path.join(s.root, rel)), { recursive: true }); fs.writeFileSync(path.join(s.root, rel), body); };
    const commitAll = (msg) => { spawnSync('git', ['-C', s.root, 'add', '-A'], { env: genv }); spawnSync('git', ['-C', s.root, 'commit', '-q', '-m', msg], { env: genv }); return (spawnSync('git', ['-C', s.root, 'rev-parse', 'HEAD'], { encoding: 'utf-8', env: genv }).stdout || '').trim(); };
    w('src/b.js', 'module.exports = 1;\n');
    const base = commitAll('base: src/b.js, no suite reads it');
    spawnSync('git', ['-C', s.root, 'checkout', '-q', '-b', 'feat'], { env: genv });
    w(`scripts/${X1}.mjs`, "await import('../src/b.js');\n" + PASS);
    const c1 = commitAll(`c1: ${X1} now reads src/b.js`);
    w('src/b.js', 'module.exports = 2;\n');
    const c2 = commitAll('c2: src/b.js changes');
    spawnSync('git', ['-C', s.root, 'checkout', '-q', '--detach', base], { env: genv }); // the "other checkout": the base, where X1 reads nothing
    const r = spawnSync(process.execPath, [path.join(s.root, 'scripts', 'ci.mjs'), '--heavy', '--sha=' + c2, '--isolate', '--affected', `--range=${c1}..${c2}`,
      '--lock=' + s.lock, '--lock-wait-ms=20000'], { cwd: s.root, encoding: 'utf-8', env: { ...GIT_ENV, VIBESPACE_CI_LANES: '2' }, timeout: 180000 });
    const out = (r.stdout || '') + (r.stderr || '');
    let rec = null; try { rec = JSON.parse(fs.readFileSync(path.join(s.root, 'data', 'ci-heavy', `${c2}.green`), 'utf-8')); } catch { }
    ok(r.status === 0 && !!rec && rec.scope === 'affected', `the affected tier for c2, run from the base checkout, is GREEN with scope: affected (exit ${r.status}, ${rec && rec.scope})`);
    ok(!!rec && gateOf((rec.selected || []).includes(X1)) && !(rec.selected || []).includes(X2),
      `…and it selected the suite that reads src/b.js AT c2 and not its sibling — the graph is the gated commit's, not the checkout's (selected: ${rec && (rec.selected || []).join(', ')})`);
    ok(gateOf(new RegExp(`· ${X1} ← loads src/b\\.js`).test(out)) && out.indexOf('impact scope') > out.indexOf('release gate — HEAVY tier'),
      'the log says why, and says it after the header (the selection is made after checkout, not up front)');
    try { spawnSync('git', ['-C', s.root, 'worktree', 'prune'], { env: GIT_ENV }); } catch { }
    try { fs.rmSync(s.root, { recursive: true, force: true }); } catch { }
  }

  section('(8) already green is not relaunched');
  // ── (8) ALREADY GREEN IS NOT RELAUNCHED (B-3ccf, 2.369.164): a hand-run
  //     `npm run ci:heavy` before the push left <sha>.green, and the hook's
  //     `--heavy-launch` for that very sha started the SAME tier again
  //     (2.369.102: 35 min holding the machine lock). The launcher asks the
  //     marker first; a RED, a PARTIAL, a STALE (older than the commit) or a
  //     narrower-scoped green still relaunches. End to end in a stub repo
  //     (the real module), then every arm of the pure decision.
  {
    const mod = await import('./ci.mjs');
    const decide = mod.heavyAlreadyGreen;
    ok(typeof decide === 'function', 'ci.mjs exports heavyAlreadyGreen (the launcher\'s pure decision)');
    const CI_SRC_G = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8');
    const s = stubGateRepo('already-green', { ciSource: CI_SRC_G, suites: { [SLICE]: "console.log('ALL PASS (1)');\n" } });
    const md = path.join(s.root, 'data', 'ci-heavy');
    fs.mkdirSync(md, { recursive: true });
    const ctMs = Number((spawnSync('git', ['-C', s.root, 'show', '-s', '--format=%ct', s.sha], { encoding: 'utf-8', env: GIT_ENV }).stdout || '').trim()) * 1000;
    const plant = (kind, rec, mtimeMs) => {
      for (const k of ['green', 'red']) { try { fs.unlinkSync(path.join(md, `${s.sha}.${k}`)); } catch { } }
      const f = path.join(md, `${s.sha}.${kind}`);
      fs.writeFileSync(f, JSON.stringify({ sha: s.sha, result: kind, failed: kind === 'red' ? [SLICE] : [], scope: 'full', suites: 1, endedAt: mtimeMs, ...rec }) + '\n');
      fs.utimesSync(f, mtimeMs / 1000, mtimeMs / 1000);
      return f;
    };
    const pidOf = () => { try { return JSON.parse(fs.readFileSync(path.join(md, `${s.sha}.pid`), 'utf-8')).pid; } catch { return null; } };
    const launchG = () => spawnSync(process.execPath, [path.join(s.root, 'scripts', 'ci.mjs'), '--heavy-launch', s.sha, '--only=' + SLICE, '--lock=' + s.lock, '--lock-wait-ms=20000'],
      { cwd: s.root, encoding: 'utf-8', env: GIT_ENV, timeout: 60000 });
    // A launched child is waited out (it runs one stub suite); one that still
    // stands is then ended with the group it leads at that moment. UNDER-KILL,
    // named (r12477 (ii)): a child of it forked before it went, or while the
    // group is being listed, is not signalled — at that point of a run only a
    // git of its own clean-up, which ends by itself.
    const settle = async () => {
      const pid = pidOf(), id = pid ? idOf(pid) : null;   // its birth, read with its number
      for (let i = 0; i < 1200 && fs.existsSync(path.join(md, `${s.sha}.pid`)); i++) await sleep(50);
      if (id) endLed(id, 'the launched child');
      if (pid) { try { fs.rmSync(path.join(os.tmpdir(), `vs-ci-heavy-${s.sha.slice(0, 8)}-${pid}`), { recursive: true, force: true }); } catch { } }
      try { fs.unlinkSync(path.join(md, `${s.sha}.pid`)); } catch { }
      try { fs.unlinkSync(path.join(md, `${s.sha}.log`)); } catch { }
    };
    const t0 = Math.max(Date.now(), ctMs + 2000);

    // FRESH FULL GREEN ⇒ no child.
    const gf = plant('green', {}, t0);
    const before = fs.readFileSync(gf, 'utf-8');
    const r1 = launchG();
    ok(r1.status === 0 && verdictOf(new RegExp(`heavy already GREEN for ${s.sha.slice(0, 8)} \\(\\d+ min old\\), not relaunching`).test(r1.stderr || '')),
      `a fresh FULL green for exactly this sha: "heavy already GREEN for ${s.sha.slice(0, 8)} (<age>), not relaunching", exit 0 (exit ${r1.status}: ${(r1.stderr || '').trim().split('\n').pop()})`);
    ok(!fs.existsSync(path.join(md, `${s.sha}.pid`)) && !fs.existsSync(path.join(md, `${s.sha}.log`)) && !/launched the/.test(r1.stderr || ''),
      '…and NO child was spawned (no pid file, no log, no "launched" line)');
    ok(gateOf(fs.existsSync(gf)) && fs.readFileSync(gf, 'utf-8') === before, '…and the green marker is left exactly as it was');
    await settle();

    // STALE GREEN (older than the commit it names) ⇒ launches.
    plant('green', {}, ctMs - 3600 * 1000);
    const r2 = launchG();
    const p2 = pidOf();
    ok(r2.status === 0 && gateOf(/launched the FULL tier/.test(r2.stderr || '')) && p2 > 0 && !/already GREEN/.test(r2.stderr || ''),
      `a STALE green (mtime an hour before the commit) is not evidence: the launcher starts a run (pid ${p2})`);
    await settle();

    // FRESH RED ⇒ launches.
    plant('red', {}, t0);
    const r3 = launchG();
    const p3 = pidOf();
    ok(r3.status === 0 && gateOf(/launched the FULL tier/.test(r3.stderr || '')) && p3 > 0, `a fresh RED marker still relaunches (pid ${p3})`);
    await settle();

    // FRESH PARTIAL GREEN ⇒ launches.
    plant('green', { partial: [SLICE] }, t0);
    const r4 = launchG();
    const p4 = pidOf();
    ok(r4.status === 0 && gateOf(/launched the FULL tier/.test(r4.stderr || '')) && p4 > 0, `a fresh PARTIAL green (--only) still relaunches (pid ${p4})`);
    await settle();
    try { spawnSync('git', ['-C', s.root, 'worktree', 'prune'], { env: GIT_ENV }); } catch { }
    try { fs.rmSync(s.root, { recursive: true, force: true }); } catch { }

    // The pure decision, every arm.
    if (typeof decide === 'function') {
      const SH = 'a'.repeat(40), CT = 1_000_000_000_000, NOW = CT + 600_000;
      const G = (x = {}) => ({ sha: SH, kind: 'green', scope: 'full', mtimeMs: CT + 60_000, file: '/x/' + SH + '.green', ...x });
      const d = (markers, x = {}) => decide({ markers, sha: SH, full: SH, commitTimeMs: CT, scope: 'full', now: NOW, ...x });
      ok(d([G()]).skip === true && d([G()]).age === '9 min old', 'pure: a fresh FULL green skips, with its age');
      ok(d([G({ sha: 'b'.repeat(40) })]).skip === false, 'pure: a green for ANOTHER sha does not');
      ok(decide({ markers: [G()], sha: SH.slice(0, 8), full: SH, commitTimeMs: CT, scope: 'full', now: NOW }).skip === true, 'pure: a short sha resolved to the full one matches its marker');
      ok(d([G({ mtimeMs: CT - 1 })]).skip === false && d([G({ mtimeMs: CT })]).skip === false, 'pure: a green not NEWER than the commit time does not');
      ok(d([G()], { commitTimeMs: 0 }).skip === false, 'pure: an unknown commit time claims nothing (never skip on a missing fact)');
      ok(d([G({ partial: ['x'] })]).skip === false, 'pure: a PARTIAL green does not');
      ok(d([{ sha: SH, kind: 'red', mtimeMs: CT + 60_000 }]).skip === false, 'pure: a RED does not');
      ok(d([G(), { sha: SH, kind: 'red', mtimeMs: CT + 90_000 }]).skip === false && d([G({ mtimeMs: CT + 90_000 }), { sha: SH, kind: 'red', mtimeMs: CT + 60_000 }]).skip === true,
        'pure: a green and a red for one sha — the NEWER decides');
      ok(d([G()], { scope: 'affected', range: 'x..y' }).skip === true, 'pure: a FULL green covers an AFFECTED launch');
      const A = G({ scope: 'affected', range: 'x..y' });
      ok(d([A], { scope: 'affected', range: 'x..y' }).skip === true, 'pure: an AFFECTED green covers an AFFECTED launch over the SAME range');
      ok(d([A], { scope: 'affected', range: 'w..y' }).skip === false, 'pure: …but not one over a different range');
      ok(d([A], { scope: 'full', range: 'x..y' }).skip === false, 'pure: …and never a launch the 24 h net made FULL');
      ok(d([G({ mtimeMs: NOW - 3 * 3600_000 })], { commitTimeMs: NOW - 4 * 3600_000 }).age === '3 h old', 'pure: an old green says its age in hours');
    }
  }

  // An unknown commit is refused rather than stamped.
  const bogus = spawnSync(process.execPath, [path.join(REPO, 'scripts', 'ci.mjs'), '--heavy-launch', 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef', '--markers=' + dir],
    { cwd: REPO, encoding: 'utf-8', env: GIT_ENV, timeout: 60000 });
  ok(verdictOf(/unknown commit/.test(bogus.stderr || '')), 'launching for a commit this repo does not know is refused, out loud');

  // --only with a name that is not a heavy suite must be LOUD: silently
  // running zero suites and stamping a GREEN marker is the worst outcome.
  const typo = spawnSync(process.execPath, [path.join(REPO, 'scripts', 'ci.mjs'), '--heavy', '--sha=' + SHA, '--markers=' + dir, '--only=test-typo-not-a-suite'],
    { cwd: REPO, encoding: 'utf-8', env: GIT_ENV, timeout: 60000 });
  ok(typo.status === 2 && verdictOf(/not a heavy suite/.test(typo.stderr || '')), 'a typo in --only exits loudly instead of stamping a vacuous green');
} finally {
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
  try { spawnSync('git', ['-C', REPO, 'worktree', 'prune'], { env: GIT_ENV }); } catch {}
}

section('—');
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
