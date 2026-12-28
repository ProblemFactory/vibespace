#!/usr/bin/env node
// test-ci-gate-tiers — a PART of THE RELEASE GATE'S OWN GATE (scripts/test-ci-gate.mjs: its head says what the gate guards and why).
// lane fast-tier-ratchet (2026-10-20) split the one 37 s process into seven ≤ 10 s suites, every section's text unchanged;
// the shared kit is scripts/ci-gate-kit.mjs. This part: §6 no fast suite claims a machine-global fixture + no-verdict honesty · §7 no literal date · §7b a leg never passes by its name · §8 lanes / the serial table / the impact scope / the full-tier clock · §8d the xpra window family's parts · §8i the everyGate mark, both ways · §8j an isolated fast run names the gated commit's own fast rows it did not run.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { SUITES, EXCLUDED, censusFindings, listSuiteFiles, heavyBlocker, machineGlobalFixtures, defaultLockPath, killedFromOutside, OUTSIDE_SIGNALS, scratchOrphans, judgeScratch, liveScratchPaths, SCRATCH_ROOT_RE, REAP_NAMES, reapReport, reapByHand, scratchRootsOf, ROOT_ENV, argvScratchRoots, PRODUCT_ROOT_RE, FAST_DISQUALIFIERS, FAST_MAX_MS, fastRuleFindings, FAST_SUM_CAP_MS } from './ci.mjs';
import { pathToFileURL } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { GIT_REDIRECTORS, gitEnvFrom } from './git-env.mjs';
import { REPO, GIT_ENV, ok, tmpDirs, mktmp, git, makeRepo, commit, STUB_SLICE, stubGateRepo, writeMarker, report } from './ci-gate-kit.mjs'; // the shared kit (lane fast-tier-ratchet: the gate is seven ≤ 10 s parts)

// THE HEAVY TWIN (B-e381 r6 — 主开发 r1063: each gate row states what it reads ALONE and stands under 10 s; this one read ~15 s
// alone on the test machine, its deepest legs going to a heavy twin as the consent-road suite did): the three censuses over the
// REAL table — §6's fixed-port / /tmp-path scan of every gated suite (~2 s), §8's four real-table selections (~4.5 s, one walk
// of the import graph) and its census of every heavy row's product input (~1.6 s) — run only under CI_GATE_TIERS_DEEP=1, which
// scripts/test-ci-gate-tiers-deep.mjs (a HEAVY row) sets before it runs this whole file. Every other leg stays here, the stub
// trees' legs of the same rules included (the product-input census keeps its own predicate control beside it, in the twin); the
// fast run says, at each place, where the census runs.
const DEEP = process.env.CI_GATE_TIERS_DEEP === '1';
const inTwin = (what) => console.log(`    (${what}: in the heavy twin test-ci-gate-tiers-deep — B-e381 r6)`);

try {

// ── §6 MACHINE-GLOBAL FIXTURES + "NO VERDICT" HONESTY (round 2) ──────────
// Two rules the round-2 findings turned into asserts.
//
// (a) A FAST-tier suite must not claim a name the whole BOX shares. The fast
//     tier is fail-fast (its one retry, B-3f38, runs beside the same squatter) and blocks the push directly, so one
//     squatter from any of this machine's ~160 checkouts of this repo turns an
//     unrelated push red. Measured: with a bare listener on :3991,
//     test-attach-ack — which the fast tier reached through the launcher
//     self-test's slice — hung to its budget. The rule covers the slice that
//     test-ci-heavy-launch launches too: it is fast-tier cost by transitivity.
// (b) A run that writes no verdict must say so at the START (so nobody spends
//     sixteen minutes to be told) and must not print "HEAVY GATE GREEN" at the
//     end (a claim about a commit that nobody recorded).
console.log('\n§6 machine-global fixtures + no-verdict honesty');
{
  const srcOf = (n) => { try { return fs.readFileSync(path.join(REPO, 'scripts', n + '.mjs'), 'utf-8'); } catch { return ''; } };
  // EVERY tier since 2.369.76 — the heavy tier's machine lock serialises HEAVY
  // RUNS, but the thing that turned 40ad936d red was not a second heavy run:
  // a verifier agent ran test-chat-paging from its own checkout while the
  // heavy tier ran it too, and both claimed `/tmp/vs-chatpage-smoke` + :3990
  // (one's `git worktree remove --force` deleted the other's tree mid-esbuild;
  // the retry's `worktree add` hit the path the other had just recreated).
  // A lock cannot cover a process that never takes it; a name nobody shares
  // can. scripts/scratch.mjs is the shared idiom (per-pid paths, free ports).
  if (!DEEP) inTwin('the fixed-port / /tmp-path scan of every gated suite');
  else {
    const scanned = SUITES.filter((s) => s.tier === 'fast' || s.tier === 'heavy');
    const offenders = scanned.map((s) => ({ s, f: machineGlobalFixtures(srcOf(s.name)) }))
      .filter(({ f }) => f.ports.length || f.paths.length);
    ok(!offenders.length, `no gated suite (either tier) claims a fixed port or /tmp path (${offenders.map(({ s, f }) => `${s.name}: ${[...f.ports, ...f.paths].join(' ')}`).join('; ') || `${scanned.length} suites clean`})`);
    ok(scanned.some((s) => s.tier === 'heavy') && scanned.some((s) => s.name === 'test-chat-paging'),
      'the scan covers the heavy tier (the suite that collided is in the scanned set)');
  }

  const launcherSrc = srcOf('test-ci-heavy-launch');
  const slice = (/const SLICE = '([^']+)'/.exec(launcherSrc) || [])[1];
  ok(!!slice && SUITES.some((s) => s.name === slice && s.tier === 'heavy'), `the launcher self-test's slice is a heavy suite (${slice})`);
  const sliceF = machineGlobalFixtures(srcOf(slice));
  ok(!sliceF.ports.length && !sliceF.paths.length,
    `…and it claims nothing machine-global either — the FAST tier pays for it (${[...sliceF.ports, ...sliceF.paths].join(' ') || 'clean'})`);
  ok(/--lock=/.test(launcherSrc), '…and it drives its OWN machine lock, so it never queues behind a real heavy run');

  // THE MACHINE LOCK MUST NAME THE MACHINE. `os.tmpdir()` follows TMPDIR, so a
  // lock derived from it is per-PROCESS-environment: two agents with different
  // TMPDIRs would each take "the machine lock" and neither would wait, while
  // the things it protects (a bound port, the literal `/tmp` checkouts the
  // suites claim) do not move with TMPDIR at all.
  const beforeTmp = process.env.TMPDIR;
  const lockDefault = defaultLockPath();
  try {
    process.env.TMPDIR = path.join(mktmp('tmpdir'), 'elsewhere');
    ok(defaultLockPath() === lockDefault, `TMPDIR does not move the machine lock (${lockDefault})`);
  } finally { if (beforeTmp === undefined) delete process.env.TMPDIR; else process.env.TMPDIR = beforeTmp; }
  ok(/(^|\/)vibespace-ci-heavy-\d+\.lock$/.test(lockDefault) && os.tmpdir !== undefined,
    '…and it is per-uid, so two users never fight over one file neither can unlink');

  // NEGATIVE CONTROLS — the detector must fire on the exact shapes that caused
  // the incident and stay quiet on the ones that replaced them. They live in
  // scripts/fixtures/machine-global-shapes/ rather than inline because the
  // assert above scans every fast-tier suite's SOURCE and this file is one:
  // a verbatim `const PORT = 3991` control made the suite report ITSELF as an
  // offender (first run of this section — a control has to read as data).
  const shape = (n) => fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'machine-global-shapes', n), 'utf-8');
  const flagged = machineGlobalFixtures(shape('flagged.js.txt'));
  ok(flagged.ports.includes(3991) && flagged.paths.includes('/tmp/vs-ack-smoke'),
    `NEG: the pre-fix test-attach-ack shape (fixed :3991 + a fixed /tmp worktree it force-removes) is detected (${flagged.paths.join(' ')})`);
  ok(flagged.ports.includes(18941) && flagged.ports.includes(18942),
    'NEG: a comma-declared fixed pair (the pre-fix test-proxy-post shape) is detected');
  ok(flagged.ports.includes(3993) && flagged.ports.includes(3989),
    'NEG: a literal bound through a NAME — listened on, or handed to a child as PORT — is detected too');
  const clean = machineGlobalFixtures(shape('clean.js.txt'));
  ok(!clean.ports.length && !clean.paths.length,
    `NEG: the replacement shapes (freePort, mkdtemp, per-pid paths) AND the two that must never be flagged (a /tmp fixture VALUE, a lowercase port: config field) are all quiet (${[...clean.ports, ...clean.paths].join(' ') || 'clean'})`);

  // "KILLED FROM OUTSIDE" MUST NOT LAUNDER A HANG — OR A CRASH (round 4).
  // A heavy run refuses to write a verdict when a child died on a signal it
  // did not send: that is how a superseded or Ctrl-C'd run stops stamping a
  // RED built from its own interruption. Two things must not get in under
  // that rule:
  //   · a suite that HANGS is killed by our own budget with the same SIGTERM,
  //     and that one IS a red — spawnSync reports ETIMEDOUT for its own kill;
  //   · a suite that CRASHES dies on a signal nobody sent it, and that is the
  //     most literal possible fact about the code under test. Measured on this
  //     box (scripts/ci.mjs quotes the numbers): a V8 heap-limit OOM exits
  //     {status:null, signal:'SIGABRT'} and an external-memory OOM is taken by
  //     the kernel as {status:null, signal:'SIGKILL'}. Reading either as
  //     supersession abandoned the tier at that suite and exited 0.
  // So OUTSIDE is an ALLOWLIST of the signals a supersede or an operator
  // sends, and everything else is a verdict about the suite.
  ok(killedFromOutside({ signal: 'SIGTERM' }) === true, 'a child killed by SIGTERM with no error of ours reads as killed from OUTSIDE (this is what supersession sends)');
  ok(killedFromOutside({ signal: 'SIGINT' }) === true && killedFromOutside({ signal: 'SIGHUP' }) === true,
    '…SIGINT (Ctrl-C) and SIGHUP (the terminal went away) too');
  ok(killedFromOutside({ signal: 'SIGABRT' }) === false,
    'NEG: SIGABRT does NOT — that is how a V8 heap-limit OOM dies, i.e. a fact about the code under test (measured: {status:null, signal:"SIGABRT"})');
  ok(killedFromOutside({ signal: 'SIGKILL' }) === false,
    'NEG: nor SIGKILL — the kernel OOM killer\'s signal; an operator\'s kill -9 is indistinguishable from here, and a wrong RED costs one re-run while a wrong "abandoned" is a silent green');
  ok(['SIGSEGV', 'SIGBUS', 'SIGILL', 'SIGFPE'].every((s) => killedFromOutside({ signal: s }) === false),
    'NEG: nor any native crash signal (SIGSEGV/SIGBUS/SIGILL/SIGFPE)');
  ok(killedFromOutside({ signal: 'SIGTERM', error: { code: 'ETIMEDOUT' } }) === false,
    'NEG: our OWN budget kill (ETIMEDOUT) does NOT — a hung suite is a red, never a "no verdict"');
  ok(killedFromOutside({ status: 1 }) === false && killedFromOutside({ status: 0 }) === false && killedFromOutside(null) === false,
    'NEG: an ordinary failure, an ordinary pass and a missing result are not signals');
  // The allowlist is the thing under test, so it is READ from the module
  // rather than re-spelled here: a signal added to it tomorrow has to be one
  // of the three a supersede/operator sends, and this states that out loud.
  ok(OUTSIDE_SIGNALS.join(',') === 'SIGTERM,SIGINT,SIGHUP',
    `the OUTSIDE set is exactly the signals somebody SENDS this run (${OUTSIDE_SIGNALS.join(', ')})`);
  ok(OUTSIDE_SIGNALS.every((s) => killedFromOutside({ signal: s }) === true),
    '…and every member of it really reads as outside (the list is not decorative)');

  // (b) THE DIRTY-TREE PATH, FOR REAL. A probe file makes this checkout dirty
  //     for the length of two runs; `finally` removes it.
  // THIS LEG DIRTIES THE REPOSITORY, so it must clean up on SIGNALS too, not
  // only in `finally`. Learned the hard way in this very round: a killed
  // process does not run `finally` (or `process.on('exit')`), and ci.mjs's own
  // per-suite budget kill is a SIGTERM — a stray probe then leaves the tree
  // dirty, which blocks the fast tier's green marker AND makes the next
  // in-place `npm run ci:heavy` refuse. It also self-heals a stale one, because
  // the previous run may have been the one that was killed.
  const probe = path.join(REPO, '.ci-gate-dirty-probe');
  const rmProbe = () => { try { fs.unlinkSync(probe); } catch {} };
  rmProbe();
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(sig, () => { rmProbe(); process.exit(143); });
  process.on('exit', rmProbe);
  const mdir = mktmp('dirty');
  try {
    fs.writeFileSync(probe, 'round-2 dirty-tree probe\n');
    const porcelain = spawnSync('git', ['-C', REPO, 'status', '--porcelain'], { encoding: 'utf-8', env: GIT_ENV }).stdout || '';
    ok(porcelain.includes('.ci-gate-dirty-probe'), 'the probe really makes this tree dirty (the two legs below are non-vacuous)');
    const t0 = Date.now();
    const refused = spawnSync(process.execPath, [path.join(REPO, 'scripts', 'ci.mjs'), '--heavy', '--markers=' + mdir, '--only=test-eml'],
      { cwd: REPO, encoding: 'utf-8', env: GIT_ENV, timeout: 120000 });
    const rout = (refused.stdout || '') + (refused.stderr || '');
    ok(refused.status === 2 && /REFUSED/.test(rout), `a dirty in-place heavy run is REFUSED (exit ${refused.status})`);
    // UP FRONT is the run's FIRST word (lane wall-clock-ratchet-down: `< 15000 ms` judged the machine): nothing precedes
    // the refusal in its output — no build, no suite line; the ms are information
    ok(rout.trim().startsWith('[ci:heavy] REFUSED'), `…UP FRONT, before the build and the suites — the refusal is the first line it says (${Date.now() - t0}ms — the whole point)`);
    ok(!/npm run build/.test(rout), '…so it does not spend a build first');
    ok(/--isolate|ci:heavy/.test(rout), '…and the refusal names the way to get a real verdict');
    ok(!fs.readdirSync(mdir).length, '…and writes no marker');

    rmProbe(); // the REAL checkout is dirty only for the refusal above (a spawn that stops before its build)

    // --dirty-ok RUNS the tier (build + suites) and so is driven in a STUB
    // repository whose scripts/ci.mjs is the real module, whose build is
    // `node -e 0` and whose one suite is a stub under a heavy-tier name
    // (B-f4cb, 2026-09-27: in this checkout the leg paid a real `npm run
    // build` — 5.9 s of a fast-tier suite — and kept the REAL tree dirty until
    // the child had captured it, the hazard the probe's signal handlers exist
    // for). What is under test is the gate's honesty about a dirty tree, which
    // is the same module in either repository.
    const stub = stubGateRepo('dirty-ok');
    fs.writeFileSync(path.join(stub.root, '.ci-gate-dirty-probe'), 'round-2 dirty-tree probe\n');
    const child = spawn(process.execPath, [path.join(stub.root, 'scripts', 'ci.mjs'), '--heavy', '--dirty-ok', '--markers=' + mdir, '--only=' + STUB_SLICE, '--lock=' + path.join(mdir, 'lock')],
      { cwd: stub.root, env: GIT_ENV, stdio: ['ignore', 'pipe', 'pipe'] });
    let aout = '';
    child.stdout.on('data', (d) => { aout += d; });
    child.stderr.on('data', (d) => { aout += d; });
    // lane race-sweep (B-2d49): the LAST EFFECT is the pipes' close — 'exit' may fire while the closing line is still in
    // flight to this process (node: "stdio streams might still be open"); the closing-line leg read it once under 4 lanes
    await new Promise((res) => child.on('close', (code) => res({ status: code })));
    ok(/--dirty-ok: this tree is dirty/.test(aout), 'the run announces the dirty tree as soon as it captures it');
    ok(/NO VERDICT will be written/i.test(aout), '--dirty-ok says NO VERDICT at the START of the run');
    ok(/NO VERDICT WRITTEN/.test(aout) && !/HEAVY GATE GREEN/.test(aout),
      '…and the closing line says NO VERDICT WRITTEN instead of "HEAVY GATE GREEN"');
    ok(new RegExp(STUB_SLICE).test(aout) && /npm run build/.test(aout), '…after really running the tier (the build and the suite ran — the leg is non-vacuous)');
    ok(!fs.existsSync(path.join(mdir, 'x')) && !fs.readdirSync(mdir).some((f) => /\.(green|red)$/.test(f)),
      '…and still writes no green/red marker');
  } finally { try { fs.unlinkSync(probe); } catch {} }

  // MARKER KINDS HAVE THREE READERS. ci.mjs writes them and names them in one
  // regex, GET /api/ci-heavy (src/server/ops-routes.js) re-spells that regex to
  // serve them, and the Diagnostics report renders the verdict words. `skipped`
  // was added in round 2, and a kind that only ever reaches the CLI is a
  // verdict the UI silently DROPS — the absence looks exactly like "nobody has
  // pushed lately", which is the failure mode invariant ⑪ exists to kill. So the
  // API leg is derived from ci.mjs's own list (a FIFTH kind added tomorrow has
  // to be served too), while the RENDERER leg names `skipped` on purpose: `pid`
  // is not a verdict there (an in-flight run is the RUNNING row), so "render
  // every kind" would be the wrong rule.
  {
    // ONE detector, used by the real files and by the controls below — a
    // negative control has to exercise the code under test, not a paraphrase.
    const readsKind = (src, k) => new RegExp(`\\(([a-z|]*\\|)?${k}(\\||\\))`).test(src);
    const ciSrc = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8');
    const kinds = (/\\\.\(([a-z|]+)\)\$/.exec(ciSrc) || [, ''])[1].split('|').filter(Boolean);
    ok(kinds.includes('green') && kinds.includes('red') && kinds.includes('skipped') && kinds.includes('pid'),
      `ci.mjs reads the marker kinds it writes (${kinds.join(', ') || 'NONE FOUND — the regex moved'})`);
    const ops = fs.readFileSync(path.join(REPO, 'src', 'server', 'ops-routes.js'), 'utf-8');
    const missing = kinds.filter((k) => !readsKind(ops, k));
    ok(!missing.length, `GET /api/ci-heavy reads every marker kind ci.mjs writes (missing: ${missing.join(', ') || 'none'})`);
    const rendersSkipped = (src) => /'skipped'/.test(src) && /SKIP/.test(src);
    const flows = fs.readFileSync(path.join(REPO, 'src', 'lib', 'setup-flows.js'), 'utf-8');
    ok(rendersSkipped(flows), 'the Diagnostics report renders the skipped kind (a verdict-less run is visible, not dropped)');

    // NEGATIVE CONTROLS. Both asserts above are greps, and a grep that matches
    // anything is not an assert: mutate each source the way the defect would
    // and require the SAME detector to name the missing kind.
    const opsPreFix = ops.replace(/\(green\|red\|pid\|skipped\)/g, '(green|red|pid)');
    ok(opsPreFix !== ops && kinds.filter((k) => !readsKind(opsPreFix, k)).join(',') === 'skipped',
      'NEG: an /api/ci-heavy that still reads only the pre-round-2 kinds is caught, and named ("skipped")');
    ok(!rendersSkipped(flows.replace(/'skipped'/g, "'green'")),
      'NEG: a Diagnostics renderer with the skipped branch removed is caught (that row would silently vanish from the report)');

    // …AND SO DOES THE `absent` FIELD (round 6). It is not a kind, it is what
    // makes `suites` mean something else: a run is isolated at a sha, and this
    // gate's table can name suites that sha never contained (measured: 42 of 97
    // at master~300), so a green row printing the total contradicts its own
    // record. Same three readers, same rule — one detector per reader, each with
    // the mutation that would drop it.
    const writesAbsent = (src) => /absent: absent\.length \? absent : undefined/.test(src);
    const servesAbsent = (src) => /absent: Array\.isArray\(rec\.absent\) \? rec\.absent\.length : 0/.test(src);
    const rendersAbsent = (src) => /r\.absent \?/.test(src) && /\{n\} not present at that commit/.test(src);
    ok(writesAbsent(ciSrc), 'ci.mjs records the suites the gated commit did not contain (marker field `absent`)');
    ok(servesAbsent(ops), '…GET /api/ci-heavy serves it');
    ok(rendersAbsent(flows), '…and the Diagnostics report renders it (a field that only reaches the CLI is the marker-kind lesson again)');
    ok(!servesAbsent(ops.replace(/absent: Array\.isArray\(rec\.absent\) \? rec\.absent\.length : 0, /, '')),
      'NEG: a route that drops the field is caught');
    ok(!rendersAbsent(flows.replace(/\$\{r\.absent \?/g, '${false ?')),
      'NEG: …as is a report that has the number and does not print it');
    // The CLI is the FOURTH reader, and it is the one an operator actually runs
    // — so this leg is FUNCTIONAL rather than a grep: a real marker through the
    // real `--status`, with a marker that has no absent list as the control.
    {
      const sdir = mktmp('status-absent');
      const sha = (spawnSync('git', ['-C', REPO, 'rev-parse', 'HEAD'], { encoding: 'utf-8', env: GIT_ENV }).stdout || '').trim();
      fs.mkdirSync(sdir, { recursive: true });
      fs.writeFileSync(path.join(sdir, `${sha}.green`), JSON.stringify({ sha, result: 'green', failed: [], suites: 97, absent: ['test-a', 'test-b'], endedAt: Date.now(), ms: 1000 }));
      const run = () => {
        const r = spawnSync(process.execPath, [path.join(REPO, 'scripts', 'ci.mjs'), '--status', '--markers=' + sdir, '--head=' + sha], { cwd: REPO, encoding: 'utf-8', env: GIT_ENV });
        return (r.stdout || '') + (r.stderr || '');
      };
      const withAbsent = run();
      ok(/97 suites/.test(withAbsent) && /2 not present at that commit/.test(withAbsent),
        'ci:status prints the absent count beside the suite total (the number is what makes "97 suites" true or false)');
      fs.writeFileSync(path.join(sdir, `${sha}.green`), JSON.stringify({ sha, result: 'green', failed: [], suites: 97, endedAt: Date.now(), ms: 1000 }));
      ok(!/not present at that commit/.test(run()),
        'CONTROL: a marker with no absent list says nothing about absence (the row is not decorated unconditionally)');
    }
  }

  // The block message must point at something REACHABLE. It used to offer "or
  // wait for the next push's background run" — but that run is launched BY a
  // push, and the push is what is being refused.
  // The red has to name a commit THIS repository knows (a marker for an
  // unknown sha is ignored on purpose), so it is HEAD — with the markers in a
  // temp dir, so no real push is ever blocked by this assert.
  const bdir = mktmp('blockmsg');
  const bA = (spawnSync('git', ['-C', REPO, 'rev-parse', 'HEAD'], { encoding: 'utf-8', env: GIT_ENV }).stdout || '').trim();
  writeMarker(bdir, bA, 'red', ['test-client-boot']);
  const blocked = spawnSync(process.execPath, [path.join(REPO, 'scripts', 'ci.mjs'), '--check-heavy', '--markers=' + bdir, '--head=' + bA],
    { cwd: REPO, encoding: 'utf-8', env: GIT_ENV });
  const bout = (blocked.stdout || '') + (blocked.stderr || '');
  ok(blocked.status === 1 && /PUSH BLOCKED/.test(bout), 'the block message is produced by a real red marker');
  ok(/npm run ci:heavy/.test(bout), '…and names npm run ci:heavy');
  ok(!/wait for the next push/.test(bout), '…and no longer offers the unreachable "wait for the next push\'s background run"');
}
// ── §7 NO GATE SUITE PINS A CALENDAR DATE THE PRODUCT COMPARES AGAINST NOW ──
// Third strike (2026-09-14): test-auto-resume ⑫ (2.369.93), test-quota-source
// (2.369.94) and test-codex-p2-wrapper (2.369.95) each carried the codex
// prose "try again at Sep 13th, 2026 8:36 PM" as a LITERAL, and each went red
// in a gate tier the day that instant passed — the parser answers 0 for a
// past reset, so the assert saw 1970 with nothing about the product changed.
// The fixed shape derives the instant from the clock and reproduces the
// prose; this census fails the next literal at build time instead of on the
// calendar. Whole-line comments are blanked first (two suites quote the old
// literal in prose); an inline `//` is NOT stripped because the sentence
// itself carries `https://`.
console.log('\n§7 no gate suite pins the codex prose reset as a literal date');
{
  const LITERAL = /try again at [A-Z][a-z]{2} \d{1,2}(st|nd|rd|th), \d{4} \d{1,2}:\d{2} (AM|PM)/;
  // A line may keep a literal ONLY with a declared reason on the same line
  // (`literal-date-ok: …`): a PAST date the parser must refuse, a parse handed
  // its OWN `now`, or an assert that never reads the instant. The exemption is
  // per LINE, never per file, and this census exempts ITSELF by name (its
  // controls below spell both shapes — since the gate's split, lane fast-tier-ratchet, ITSELF is this part's file).
  const codeOnly = (src) => src.split('\n').filter((l) => !/^\s*(\/\/|\*)/.test(l) && !/literal-date-ok:/.test(l)).join('\n');
  const files = fs.readdirSync(path.join(REPO, 'scripts')).filter((f) => /^test-.*\.mjs$/.test(f) && f !== path.basename(fileURLToPath(import.meta.url)));
  const offenders = files.filter((f) => LITERAL.test(codeOnly(fs.readFileSync(path.join(REPO, 'scripts', f), 'utf-8'))));
  ok(files.length > 100, `${files.length} suites censused (non-vacuous; this file exempts itself)`);
  ok(offenders.length === 0, `no suite pins the codex prose reset as a literal date${offenders.length ? ' — ' + offenders.join(', ') : ''}`);
  const derived = files.filter((f) => /try again at " \+ [A-Z_]+/.test(fs.readFileSync(path.join(REPO, 'scripts', f), 'utf-8')));   // `+ WHEN` / `+ SIX_DAYS_OUT`: the instant is a NAME, not a date
  ok(derived.length >= 3, `POSITIVE CONTROL: the three defused suites derive the instant (${derived.join(', ')})`);
  const declared = files.filter((f) => /literal-date-ok:/.test(fs.readFileSync(path.join(REPO, 'scripts', f), 'utf-8')));
  ok(declared.length >= 1, `declared per-line exceptions exist and are named (${declared.join(', ')}) — an exemption is paid for with a reason on the line`);
  ok(LITERAL.test(codeOnly('const WIRE = "… or try again at Sep 13th, 2026 8:36 PM.";')), 'NEG: a literal in code is flagged');
  ok(!LITERAL.test(codeOnly('  // said "try again at Sep 13th, 2026 8:36 PM", which was')), 'NEG: the same sentence in a whole-line comment is not');
  ok(!LITERAL.test(codeOnly('const WIRE = "… https://chatgpt.com/x or try again at " + WHEN + ".";')), 'NEG: the derived shape (with its https:// intact) is not');
}

// ── §7b A LEG NEVER PASSES BY ITS NAME (B-1747, lane bl-tests-e, 2026-11-17) ──
// Lane fable-52-cli-321 r5 (2026-11-10): thirteen new legs of test-status-bar-chips called ok(name, condition) against a
// helper defined ok(condition, name) — a non-empty string is truthy, so the suite read ALL PASS (67) and four census plants
// stayed green. Both orders live in the tree, every suite with its own copy. This census reads every script's OWN
// assertion helper — every name in scripts/lib/check.mjs HELPER_NAMES: ok, check, and since B-1747's remainder (2.369.412) the
// ck / leg / assert a shape survey found, and since B-1747 part 1 the pin / failPass families (judged by a verdict in the body) — (its order = the parameter its body tests, helperDefs) and fails a call whose
// CONDITION slot holds a string literal while its name slot does not: on 2.369.407 eight such legs, in test-record-shape,
// test-queue-steer (the catch of ⑪'s browser leg: a THROWING leg passed), test-voice-follow-chrome and
// test-path-field-chrome. The one helper (scripts/lib/check.mjs checker) THROWS on a non-boolean condition and a
// non-string name; the inline helpers without such a guard only FALL — a new suite imports the lib, the rest follow by
// attrition. This file exempts ITSELF by name (its plants below spell helpers inside strings).
console.log('\n§7b a leg never passes by its name: no swapped call anywhere, one guarded helper, the unguarded only fall');
{
  const C = await import('./lib/check.mjs');
  // The inline helpers without the swap guard, BY FILE (scripts/fixtures/unguarded-helpers.json — 1020 in 1016 files on
  // 2.369.407; 1030 in 1026 at 2.369.410; + 80 in 32 files = 1110 in 1041 when the census learned ck / leg / assert at 2.369.412 —
  // a first reading of helpers the tree already held, none new). ONE-WAY (主开发 2026-11-17, the batch-36 readers): a file that ADDS one is red by name — a new suite takes
  // `import { checker } from './lib/check.mjs'` — and the red prints the row that admits it on purpose; a file whose helper is
  // gone or guarded is NEVER red (forty-six lanes merge suites into one train), its stale row is only said.
  // B-1747 part 2 (lane bl-scratch, 2026-11-21): scripts/guard-inline-helpers.mjs, applied by the integrator, guards ~1100 of them
  // and LOWERS this list to the few it leaves by rule (plants, helpers handed on, exported…) — so the leg asks that the list was
  // READ (its «files» map), never that it is long.
  const LIST_JSON = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'unguarded-helpers.json'), 'utf-8'));
  const LIST_READ = !!LIST_JSON && typeof LIST_JSON.files === 'object' && LIST_JSON.files !== null && !Array.isArray(LIST_JSON.files), LISTED = LIST_READ ? LIST_JSON.files : {};
  const self = path.basename(fileURLToPath(import.meta.url));
  const dir = path.join(REPO, 'scripts');
  const files = [...fs.readdirSync(dir).filter((f) => f.endsWith('.mjs') && f !== self), ...fs.readdirSync(path.join(dir, 'lib')).filter((f) => f.endsWith('.mjs')).map((f) => 'lib/' + f)];
  let defs = 0; const unguarded = [], swapped = [], perFile = {}, unmarked = [], bareThrows = [], crashLines = [];   // r5674: the two shapes of a red with no line; r6024 the third
  for (const f of files) {
    const src = fs.readFileSync(path.join(dir, f), 'utf-8'), d = C.helperDefs(src);
    defs += d.length;
    for (const x of d) if (x.order !== 'unknown' && !x.guarded) { unguarded.push(`${f}:${x.line}`); (perFile[f] = perFile[f] || []).push(x.line); }
    for (const c of C.swappedCalls(src, d)) swapped.push(`${f}:${c.line} (a ${c.order} helper, :${c.defLine}) ${c.text.slice(0, 90)}`);
    for (const u of C.unmarkedHelpers(src, d)) unmarked.push(`${f}:${u.line} (its ${u.name} prints «${u.word}»)`);
    const bt = /^test-[\w.-]+\.mjs$/.test(f) ? C.bareAssertThrows(src) : null; if (bt) bareThrows.push(`${f}:${bt.line}`);   // suites only: a tool's own assert is no suite's red
    if (/^test-[\w.-]+\.mjs$/.test(f)) for (const x of C.unmarkedCrashLines(src)) crashLines.push(`${f}:${x.line} (it prints ${x.text.split('\n')[0].slice(0, 40)}…)`);   // r6024: suites only
  }
  ok(files.length > 1000 && defs > 900, `${files.length} scripts read, ${defs} inline ${C.HELPER_NAMES.join(' / ')} helpers found (non-vacuous; this file exempts itself)`);
  ok(swapped.length === 0, `no call hands its own helper a string where the condition goes${swapped.length ? ' — ' + swapped.slice(0, 12).join(' · ') : ''}`);
  // r5674 A FAILING LEG IS A LINE THE GATE COUNTS: the gate's red reader prints the lines that begin with «✗» — a helper whose failure
  // branch prints «FAIL x» / «BAD x», or a red that is a bare node:assert throw, leaves a red with no line by name (2.369.423's hosted
  // run read test-path-field-chrome so). THE COUNT IS ZERO and may not rise: each one is named
  ok(unmarked.length === 0, `no inline helper prints a failure without the gate's «✗» (${unmarked.length})${unmarked.length ? ' — ' + unmarked.join(' · ') : ''}`);
  ok(bareThrows.length === 0, `no suite's red is a bare node:assert throw with no marked line (${bareThrows.length})${bareThrows.length ? ' — ' + bareThrows.join(' · ') : ''}`);
  // r6024 THE CRASH LINE: a suite's catch that counts a red and prints its own line prints it with the mark (test-login-expiry, test-graduate-dial,
  // test-ui-scale and test-desktop-app-notify did not) — the count is ZERO and may not rise
  ok(crashLines.length === 0, `no suite's catch counts a red and prints a crash line without the gate's «✗» (${crashLines.length})${crashLines.length ? ' — ' + crashLines.join(' · ') : ''}`);
  const added = Object.entries(perFile).filter(([f, ls]) => ls.length > (LISTED[f] || 0)), fell = Object.keys(LISTED).filter((f) => (perFile[f] || []).length < LISTED[f]);
  ok(LIST_READ && added.length === 0, `the inline helpers without the swap guard only fall (${unguarded.length} in ${Object.keys(perFile).length} files, the list ${Object.values(LISTED).reduce((a, b) => a + b, 0)})${added.length ? ' — ADDED by ' + added.map(([f, ls]) => `${f}:${ls.join(',')} (import { checker } from './lib/check.mjs', or give the helper a guard line — if (typeof c !== 'boolean') throw new TypeError(…); on purpose: "${f}": ${ls.length} in scripts/fixtures/unguarded-helpers.json)`).join(' · ') : ''}`);
  if (fell.length) console.log(`    (${fell.length} listed file(s) no longer carry an unguarded helper — not red; drop their rows when convenient: ${fell.slice(0, 8).join(', ')}${fell.length > 8 ? ', …' : ''})`);
  // the one-way rule over plants: an added helper is red by name, a removed one is not
  const judge = (per, listed) => ({ added: Object.entries(per).filter(([f, ls]) => ls.length > (listed[f] || 0)).map(([f]) => f), fell: Object.keys(listed).filter((f) => (per[f] || []).length < listed[f]) });
  const jA = judge({ 'test-new.mjs': [7], 'test-old.mjs': [3] }, { 'test-old.mjs': 1 }), jB = judge({ 'test-old.mjs': [3, 9] }, { 'test-old.mjs': 1 }), jC = judge({}, { 'test-old.mjs': 1 });
  ok(jA.added.join() === 'test-new.mjs' && jB.added.join() === 'test-old.mjs' && jC.added.length === 0 && jC.fell.join() === 'test-old.mjs', 'ONE-WAY: a new file with its own helper, or a second helper in a listed file, is named; a file whose helper went is only said');

  // the census over planted texts (a helper spelled in pieces so no scanner reads THIS file's strings as one)
  const K = 'const', NF = `${K} ok = (n, c, e) => { if (c) { pass++; } else { fail++; } };\n`, CF = `${K} ok = (c, n, e) => { if (c) { pass++; } else { fail++; } };\n`;
  const kinds = (s) => C.helperDefs(s).map((x) => `${x.order}${x.guarded ? '+guard' : ''}`).join();
  ok(kinds(NF) === 'name-first' && kinds(CF) === 'cond-first', 'the order is the parameter the body tests: (n, c) testing c = name-first, (c, n) testing c = cond-first');
  // r5674's census over planted texts, a RED CONTROL PER SHAPE: the word alone (a ternary's failure arm, an else branch's line) is counted
  // and its marked form is not; a throw with no line is counted, and the same throw caught into a marked line is not
  { const W = (x) => x.join(''), F = W(['FA', 'IL']), B = W(['BA', 'D']), AS = W(['ass', 'ert']), IMP = `import ${AS} from 'node:${AS}/strict';\n`;
    const tern = (w) => `${K} ok = (name, cond) => { if (!cond) bad++; console.log(\`\${cond ? 'ok ' : '${w}'} \${name}\`); };\n`;
    const branch = (w) => `${K} check = (c, n) => {\n  if (c) pass++;\n  else { fail++; console.log(\`  ${w} \${n}\`); }\n};\n`;
    const words = (s) => C.unmarkedHelpers(s).map((u) => u.word).join();
    ok(words(tern(B)) === B && words(branch(F)) === F && words(tern('✗ ' + B)) === '' && words(branch('✗ ' + F)) === '' && words(`${K} ok = (c, n) => { if (!c) { fail++; console.log('  ✗ ' + n); } };\n`) === ''
      && words(branch('\\n' + F)) === F && words(branch('[' + F + ']')) === F && words(branch(F + 'URE')) === F + 'URE',
      'RED CONTROL (the word alone): a helper whose failure arm or branch prints the word without the mark is counted — a ternary\'s, an else branch\'s — and the marked form, as the lib\'s own, is not');
    const thrown = IMP + `${AS}.equal(1, 2);\n`, caught = IMP + `try {\n${AS}.equal(1, 2);\n} catch (e) {\n  console.log('  ✗ ' + e.message);\n  process.exitCode = 1;\n}\n`, unused = IMP + `const x = 1;\n`;
    const awaited = IMP + `await ${AS}.rejects(p);\n`, named = `import { strictEqual as eq } from 'node:${AS}';\nif (x) eq(1, 2);\n`, greenCatch = IMP + `try {\n${AS}.equal(1, 2);\n} catch (e) {\n  console.log('  ✗ ' + e.message);\n}\n`;
    const early = IMP + `try { x(); } catch (e) { console.log('  ✗ ' + e.message); process.exitCode = 1; }\n${AS}.ok(false);\n`;
    ok(!!C.bareAssertThrows(thrown) && C.bareAssertThrows(thrown).line === 2 && C.bareAssertThrows(caught) === null && C.bareAssertThrows(unused) === null
      && !!C.bareAssertThrows(awaited) && !!C.bareAssertThrows(named) && !!C.bareAssertThrows(greenCatch) && !!C.bareAssertThrows(early),
      'RED CONTROL (a throw with no line): a suite that calls node:assert — a statement, awaited, after an if, by a named import — with no catch after its last call printing «✗» AND setting the exit is counted at its first call; a catch that prints but leaves the run green, or one before the calls, exempts nothing; the same throw caught and marked is not counted, nor an import never called'); }
  // r6024's census over planted texts, a RED CONTROL PER SHAPE: a catch that counts a red and prints its own line unmarked is counted — the
  // shapes the four suites carried, and the other spellings of a red and a print — and its marked form is not; a catch in a string (a
  // generated child's) or a comment, one handing its failure to a helper, printing only the error or counting no red is not. THE WALK's
  // CONTROLS BITE (the read round's M1 / M2): each quote below has a partner that swallows the catch when misread — a ${…} holding a quote,
  // a brace and a backtick; a regex holding a quote; a regex holding backticks right after a comment
  { const X = (w) => `try {\n  run();\n} catch (e) {\n  fail++; console.error('  ${w} BROWSER: could not run - ' + e.message);\n}\n`;
    const lines = (s) => C.unmarkedCrashLines(s).map((x) => x.line).join();
    const thrown = "try { run(); } catch(e){ console.log('HARNESS THREW:', e.message); fail++; }\n";
    const exited = "try {\n  run();\n} catch (e) {\n  console.error('HARNESS ERROR:', e.message);\n  process.exit(1);\n}\n";
    const cb = "main().catch((e) => { console.error(`setup failed:\\n${e.message}`); process.exitCode = 1; });\n";
    const child = "const probe = `(async () => { x(); })().catch((e) => { console.log('@@' + e.message); process.exit(1); });\n`;\n";
    const tplSync = "const t = `a ${'}`'} c`;\ntry { y(); } catch (e) { fail++; console.log(`crash ${e.message}`); }\n";
    const reSync = "const r = /it's/; try { y(); } catch (e) { fail++; console.log('crash ' + e.message); }\n";
    const commentRe = "ok(/* a fence */ /^```/m.test(s), 'fenced');\ntry { go(); } catch (e) { fail++; console.log(`crash: ${e.message}`); }\n";
    const commented = "// a comment's catch (e) { fail++; console.log('no'); }\n";
    const escQ = "const q = 'it\\'s'; try { y(); } catch (e) { fail++; console.log('crash ' + e.message); }\n", reCls = "const r = /[/']/; try { y(); } catch (e) { fail++; console.log('crash ' + e.message); }\n";
    const division = "const h = w / 2, q = '/'; try { y(); } catch (e) { fail++; console.log('crash ' + e.message); }\n";
    const commaJoin = "try { y(); } catch (e) { const why = e.message // the reason\n  , n = ++fail; console.log('HARNESS: ' + why); }\n";
    const wordsComment = "try { y(); } catch (e) { // the leg (r6024) crashed\n  fail++; console.log('HARNESS THREW: ' + e.message); }\n";
    const wordsLiteral = "try { y(); } catch (e) { fail++; console.log('ok (' + e.message + ') crashed'); }\n";
    const asyncE = "x().catch(async e => { failed++; process.stderr.write('setup: ' + e.message + '\\n'); });\n";
    const bare = "try { a(); } catch { bad += 1; console.warn('broke'); }\n", exit2 = "try { a(); } catch (e) { console.error('boom'); process.exit(2); }\n";
    const markNoSpace = "try { a(); } catch (e) { fail++; console.log('✗' + e.message); }\n", markArg = "try { a(); } catch (e) { fail++; console.log('✗', e.message); }\n";
    const helper = "try { run(); } catch (e) { ok(false, 'it threw ' + e.message); console.log('\\nFAILED'); process.exit(1); }\n";
    const stack = "try { run(); } catch (e) { console.error(e); process.exit(1); }\n", quiet = "try { run(); } catch (e) { console.log('skipped: ' + e.message); }\n";
    ok(lines(X('x')) === '3' && lines(X('✗')) === '' && lines(thrown) === '1' && lines(thrown.replace("'HARNESS", "'  ✗ HARNESS")) === '' && lines(exited) === '3' && lines(exited.replace("'HARNESS", "'✗ HARNESS")) === ''
      && lines(cb) === '1' && lines(asyncE) === '1' && lines(bare) === '1' && lines(exit2) === '1' && lines(markNoSpace) === '1' && lines(markArg) === ''
      && lines(child) === '' && lines(child.slice(child.indexOf('`') + 1, child.lastIndexOf('`'))) === '1' && lines(commented) === ''
      && lines(helper) === '' && lines(stack) === '' && lines(quiet) === '',
      'RED CONTROL (the crash line): a catch that counts a red (fail++, failed++, bad += 1, exit(1) or (2), exitCode = 1) and prints its own line (log / error / warn / stderr.write) without «✗ » is counted at its catch — a statement with or without its parameter, a .catch callback, async — and its marked form is not («✗» with no space after it is no mark: the gate reads /^\\s*✗ /); the same catch inside a template (a generated child\'s) or a comment is not, nor one handing its failure to a helper, printing only the error, or counting no red');
    ok(lines(tplSync) === '2' && lines(reSync) === '1' && lines(commentRe) === '2' && lines(escQ) === '1' && lines(reCls) === '1' && lines(division) === '1' && lines(commaJoin) === '1'
      && lines(wordsComment) === '1' && lines(wordsLiteral) === '1'
      && C.codeAt(child, child.indexOf('.catch')) === false && C.codeAt(reSync, reSync.indexOf('catch')) === true && C.codeAt(commentRe, commentRe.indexOf('catch')) === true,
      'RED CONTROL (the walk, each part able to fail): a template\'s ${…} holding a quote, a brace and a backtick, a regex holding a quote, a regex of backticks right after a comment, an escaped quote, a regex whose class holds a slash and a quote, and a division before a quoted slash leave the catch after them in code (a walk that skips ${…}, ends it at its first brace, reads no regex, forgets the character before a comment, skips no escape, reads no class, or reads a division as a regex puts it inside a literal); a // comment before a top-level comma of the block ends at its line; codeAt says the same; a helper\'s name in a comment or in a literal\'s words exempts nothing');
    // THE REAL TEXTS (the read round's S2): each cured suite, its cure undone in memory, is counted once per undone line — the walk over
    // the whole real file stays in step up to its catch (a template's ${…} holding a regex in test-ui-scale once threw an earlier walk off)
    const UNDO = [['test-login-expiry.mjs', "console.error('  ✗ BROWSER", "console.error('  x BROWSER", 3], ['test-graduate-dial.mjs', "console.log('  ✗ HARNESS THREW:'", "console.log('HARNESS THREW:'", 1],
      ['test-ui-scale.mjs', "console.error('  ✗ HARNESS ERROR:'", "console.error('HARNESS ERROR:'", 1], ['test-desktop-app-notify.mjs', 'console.error(`  ✗ npm run build:bundles failed', 'console.error(`npm run build:bundles failed', 1]];
    const undone = UNDO.map(([f, cured, old, k]) => { const txt = fs.readFileSync(path.join(dir, f), 'utf-8'); return { f, k, seen: txt.split(cured).length - 1, now: C.unmarkedCrashLines(txt).length, before: C.unmarkedCrashLines(txt.split(cured).join(old)).length }; });
    ok(undone.every((x) => x.seen === x.k && x.now === 0 && x.before === x.k),
      `RED CONTROL (the real texts): each cured suite, its cure undone in memory, is counted once per line, and as it stands not at all — ${undone.map((x) => `${x.f} ${x.before} of ${x.k} undone (${x.seen} found, ${x.now} as it stands)`).join(' · ')}`); }
  ok(kinds(`${K} check = (name, cond, extra) => {\n  if (cond) { passed++; }\n  else { failed++; }\n};\nconst z = !name;\n`) === 'name-first', 'a multi-line body is read to its own closing brace — a later `!name` in the file is not its test');
  ok(kinds(`${K} ok = (c, n) => { if (typeof c !== 'boolean') throw new TypeError('x'); if (c) pass++; };\n`) === 'cond-first+guard' && kinds(`${K} ok = (c, n) => { if (typeof n !== 'string') throw new Error('x'); if (c) pass++; };\n`) === 'cond-first+guard',
    'a guard is a typeof refusal of the condition (≠ boolean) or of the name (≠ string)');
  ok(kinds(`${K} check = (s, act, pv) => { const present = new Set(s.requests); for (const a of act) step(a); };\n`) === 'unknown', 'a non-assertion check (no parameter tested as a condition) is unknown, never judged');
  ok(kinds(`${K} ok = (c, n) => { if (typeof n !== 'string') n = String(n); if (c) pass++; };\n`) === 'cond-first', 'a typeof test that COERCES is no guard (the swap still passes) — a guard throws or counts a fail');
  const sw = (s) => C.swappedCalls(s).map((c) => c.line).join();
  ok(sw(NF + "ok(x === 1, 'the leg');\n") === '2' && sw(CF + "ok('the leg', x === 1);\n") === '2', 'NEG: the swap is found both ways (a name-first helper handed (cond, \'name\'), a condition-first one handed (\'name\', cond))');
  ok(sw(NF + "ok(false,'the leg ran',  String(e));\n") === '2' && sw(NF + 'ok(a && b,\n  `every row ${rows.map((r) => `${r.k}`).join()} is judged`);\n') === '2', 'NEG: the shapes the release carried — a literal false in a catch, a multi-line template name with nested ${…}');
  ok(sw(NF + "ok('the leg', x === 1);\n" + "ok(`leg ${n}`, y > 2, 'detail');\n") === '' && sw(CF + "ok(x === 1, 'the leg');\nok(/a'b\\(/.test(s), 'regex');\nok(s === \"it's\", `t ${f({ a: 1 })}`);\n") === '',
    'the right orders pass — a regex holding a quote and a paren, a template with an object in its ${…}, a string compared in the condition');
  ok(sw(CF + "ok(c, name);\nok(f('x'), 'leg');\n") === '', 'a variable or a call in the condition slot is not a swap (the runtime guard owns those)');
  // B-1747's remainder (2.369.412): the names the shape survey found are read — a ck, leg or assert helper handed a swap is found
  // as an ok one is. RED CONTROL: the library as it was (ok / check only), a copy built from its names line, misses all three —
  // and still finds an ok swap (the copy is the old census, never a copy that reads nothing)
  const CK = `${K} ck = (n, c) => { if (c) { pass++; } else { fail++; } };\n`, LG = 'function le' + 'g(c, n) { if (c) { pass++; } else { fail++; } }\n';
  const AS = `${K} assert = (cond, name) => {\n  if (!cond) failed++;\n};\n`;
  ok(C.HELPER_NAMES.join() === 'ok,check,ck,leg,assert,pin,failPass' && sw(CK + "ck(x === 1, 'the leg');\n") === '2' && sw(LG + "leg('the leg', y);\n") === '2' && sw(AS + "assert('the leg', y);\n") === '4', 'NEG: a ck, leg or assert helper handed a swap is found (the names the shape survey found: ok, check, ck, leg, assert)');
  const LIB = fs.readFileSync(path.join(REPO, 'scripts', 'lib', 'check.mjs'), 'utf-8'), NAMES_LINE = "export const HELPER_NAMES = Object.freeze(['ok', 'check', 'ck', 'leg', 'assert', 'pin', 'failPass']);";
  ok(LIB.split(NAMES_LINE).length === 2, 'the anchor of the RED CONTROL (the names line) is in the source (scripts/lib/check.mjs)');
  if (LIB.split(NAMES_LINE).length === 2) {
    const OLD = await import(pathToFileURL(mutantCopies('cigate7b-lib', REPO).write('scripts/lib/check.mjs', LIB.replace(NAMES_LINE, "export const HELPER_NAMES = Object.freeze(['ok', 'check']);"), 'old-names')).href);
    ok(OLD.swappedCalls(NF + "ok(x === 1, 'the leg');\n").length === 1, 'the RED CONTROL proves itself first: the old copy still finds an ok helper\'s swap (it is the census as it was, not a copy that reads nothing)');
    ok(OLD.swappedCalls(CK + "ck(x === 1, 'the leg');\n").length === 0 && OLD.swappedCalls(LG + "leg('the leg', y);\n").length === 0 && OLD.swappedCalls(AS + "assert('the leg', y);\n").length === 0, 'RED CONTROL: the census as it was (ok / check only) reads no ck, leg or assert helper — their swaps pass unseen');
  }
  // B-1747 part 1 (lane bl-scratch, 2.369.415's list): THE pin AND failPass FAMILIES ARE READ — a definition of either name is
  // JUDGED only when its body states a verdict (scripts/lib/check.mjs VERDICT_RE); a pin that builds a row and a failPass that
  // keeps a simulated engine's backoff test a parameter too and are `unknown`, never judged. NEG: each family's assertion helper
  // handed a swap is found; each family's other shape is never judged. RED CONTROLS, one a family, PROVING THEMSELVES FIRST: the
  // census before part 1 (an anchored copy of the library without the two names) still finds a ck swap — and misses that family's
  const PIN_A = `${K} pin = (n, c) => {\n  if (!c) { console.error('  ✗ ' + n); process.exitCode = 1; } else console.log('  ✓ ' + n);\n};\n`;
  const PIN_D = `${K} pin = (f, re, words) => ({ f, re, words });\n`;
  const FP_A = `${K} failPass = (cond, name) => { if (!cond) failed++; else passed++; };\n`;
  const FP_S = `${K} failPass = (pv, code) => { W.backoff.failures++; if (!pv.wasInBackoff) W.backoff.epoch++; };\n`;
  ok(C.VERDICT_FAMILIES.join() === 'pin,failPass' && kinds(PIN_A) === 'name-first' && kinds(PIN_D) === 'unknown' && kinds(FP_A) === 'cond-first' && kinds(FP_S) === 'unknown',
    'the pin and failPass families are read: an assertion helper of each (a verdict in its body) is judged by its order; a pin that builds a row and a failPass that keeps a simulated backoff are unknown, never judged');
  ok(sw(PIN_A + "pin(x === 1, 'the leg');\n") === '4' && sw(FP_A + "failPass('the leg', y);\n") === '2' && sw(PIN_D + "pin('a', /x/, 'w');\n") === '',
    'NEG: a pin or failPass assertion helper handed a swap is found; a pin that builds a row, called with a string first, is not');
  {
    const { anchored } = await import('./scratch.mjs');
    const PRE1 = anchored(LIB, NAMES_LINE, "export const HELPER_NAMES = Object.freeze(['ok', 'check', 'ck', 'leg', 'assert']);", 'B-1747 part 1: the census before the pin / failPass families');
    const OLD1 = await import(pathToFileURL(mutantCopies('cigate7b-lib1', REPO).write('scripts/lib/check.mjs', PRE1, 'pre-part1')).href);
    ok(OLD1.swappedCalls(CK + "ck(x === 1, 'the leg');\n").length === 1, 'the part-1 RED CONTROLS prove themselves first: the census before part 1 still finds a ck helper\'s swap (it is that census, not a copy that reads nothing)');
    ok(OLD1.swappedCalls(PIN_A + "pin(x === 1, 'the leg');\n").length === 0, 'RED CONTROL (pin): the census before part 1 reads no pin helper — its swapped leg passed unseen');
    ok(OLD1.swappedCalls(FP_A + "failPass('the leg', y);\n").length === 0, 'RED CONTROL (failPass): the census before part 1 reads no failPass helper — its swapped leg passed unseen');
  }
  ok(sw(NF + "ok('a' === x, 'the leg');\n") === '2' && sw(CF + "ok('the leg', 'a' === x);\n") === '2', 'NEG: a condition that OPENS with a quote is still found in the name\'s place — the slot is judged as one whole literal, not by its first character');
  ok(sw(CF + "ok('k' in o, label);\n// never write ok('the leg', cond)\n * ok('in a doc block', x)\n") === '' && sw(CF + "ok(f(() => { return /a'b(/.test(s); }), 'leg');\nok('swapped', y);\n") === '3',
    'a condition that only opens with a quote is no swap, a call quoted in a whole-line comment is skipped, and a regex after `return` holding a quote and a paren does not end the scan early');

  // the one helper's guard, behaviourally — and its RED control: the same file with the guard lines removed lets the swap pass
  const lines = [], codes = [];
  const H = C.checker({ log: (l) => lines.push(l), err: (l) => lines.push(l), exit: (c) => { codes.push(c); return c; } });
  H.ok(true, 'a'); H.ok(false, 'b', { why: 1 });
  const throws = (f) => { try { f(); return false; } catch (e) { return e instanceof TypeError; } };
  ok(H.counts.pass === 1 && H.counts.fail === 1 && lines.join('|') === '  ✓ a|  ✗ b — {"why":1}', 'checker(): «  ✓ name» / «  ✗ name — detail», one count each');
  ok(throws(() => H.ok('the leg', true)) && throws(() => H.ok(1, 'n')) && throws(() => H.ok({}, 'n')) && throws(() => H.ok(undefined, 'n')) && throws(() => H.ok(true, '')) && throws(() => H.ok(true, 5)),
    'the swap THROWS (a name where the condition goes, a value where a comparison belongs, an empty or missing name) — a crash with a stack, never a green leg');
  H.report();
  ok(codes.join() === '1' && /^\n1 FAILED \(1 passed\)$/.test(lines[lines.length - 1]), 'report(): «n FAILED (m passed)» and exit 1 on a red');
  // r3928 (主开发 r3874 (2)): A FAILING LINE's LIST IS PRINTED WHOLE when a census opts in — its count, then one item a line, uncut;
  // the default keeps its one-line 800-character form (the RED control: the same long list through the default is cut)
  const wl = [], longItem = 'x'.repeat(900);
  const HW = C.checker({ whole: true, log: (l) => wl.push(l), err: (l) => wl.push(l), exit: (c) => c });
  HW.ok(false, 'w', [longItem, 'y']); HW.ok(false, 'v', { why: longItem });
  const dl = []; const HD = C.checker({ log: (l) => dl.push(l), err: (l) => dl.push(l), exit: (c) => c }); HD.ok(false, 'w', [longItem, 'y']);
  ok(wl[0] === `  ✗ w — 2 item(s): ${'x'.repeat(199)}…\n      1. ${longItem}\n      2. y` && wl[1] === `  ✗ v — {"why":"${longItem}"}` && C.wholeDetail(['a']) === ' — 1 item(s): a\n      1. a' && C.wholeDetail([]) === ' — 0 item(s):',
    'checker({ whole: true }) prints a failing list WHOLE — its count, then one item a line, uncut — and any other detail uncut (r3928)', { wl: wl.map((l) => l.length) });
  ok(C.wholeDetail(['Error: made\n    at one\n    at two', { a: 1 }]).split('\n')[0] === ' — 2 item(s): Error: made at one at two' && C.wholeDetail([{ a: 1 }]).startsWith(' — 1 item(s): {"a":1}\n'), '…and the first of them stands in the ✗ line, in one line: what a hosted proof shows of a red (r18840)', C.wholeDetail(['Error: made\n    at one', 'b']));
  ok(dl[0].length === '  ✗ w — '.length + 800 && !dl[0].includes('\n'), 'RED control: the default checker() cuts the same list at 800 characters on one line — the whole form is the opt-in\'s, not luck', { len: dl[0].length });
  const MC = mutantCopies('cigate7b-check', REPO), libSrc = fs.readFileSync(path.join(dir, 'lib/check.mjs'), 'utf-8');
  const unguardedSrc = libSrc.split('\n').filter((l) => !/^\s*if \(typeof (cond|name) !== /.test(l)).join('\n');
  ok(unguardedSrc.split('\n').length === libSrc.split('\n').length - 2, 'RED control: the copy without the two guard lines is the lib minus exactly two lines');
  const U = await import(pathToFileURL(MC.write('scripts/lib/check.mjs', unguardedSrc, 'unguarded')).href);
  const H2 = U.checker({ log: () => { }, err: () => { }, exit: () => { } });
  ok(!throws(() => H2.ok('the leg', true)) && H2.counts.pass === 1, 'RED control: without the guard the swapped call PASSES — the throw above is the guard\'s, not luck');
  ok(kinds(libSrc) === 'cond-first+guard' && kinds(unguardedSrc) === 'cond-first', 'the census reads the lib\'s own ok as a guarded condition-first helper, and the copy without the guard as an unguarded one');
}

// ── §8 LANES, THE SERIAL TABLE, THE IMPACT SCOPE, THE FULL-TIER CLOCK (2026-09-15) ──
console.log('\n§8 lanes, the serial table, the impact scope, the full-tier clock');
{
  const ci = await import('./ci.mjs');
  const { SERIAL, laneCount, scheduleLanes, affectedSuites, suiteInputs, changedFiles, fullTierDue, FULL_EVERY_MS, textReadsOf, textReadList, TEXT_READ_BLIND, OWN_SLOW_BLIND } = ci;
  const heavy = SUITES.filter((s) => s.tier === 'heavy');
  ok(laneCount({ cpus: 32, env: {} }) === 4 && laneCount({ cpus: 64, env: {} }) === 4 && laneCount({ cpus: 16, env: {} }) === 2 && laneCount({ cpus: 4, env: {} }) === 2,
    'laneCount = clamp(cpus/8, 2, 4) (32 cpus ⇒ 4, 16 ⇒ 2, a 4-cpu runner ⇒ 2)');
  ok(laneCount({ cpus: 32, env: { VIBESPACE_CI_LANES: '1' } }) === 1 && laneCount({ cpus: 32, env: { VIBESPACE_CI_LANES: 'x' } }) === 4,
    'VIBESPACE_CI_LANES overrides it (1 = the sequential tier); a non-number is ignored');
  ok(SERIAL.length >= 1 && SERIAL.every((s) => heavy.some((h) => h.name === s.name) && (s.why || '').length > 20),
    `every SERIAL row names a HEAVY suite and says what machine-wide thing it claims (${SERIAL.map((s) => s.name).join(', ')})`);
  const plan = scheduleLanes(heavy, { timings: { 'test-eml': 50000 }, sourceOf: () => '' });
  ok(plan.parallel[0].name === 'test-eml', 'the previous marker\'s longest suite is scheduled FIRST');
  ok(plan.serial.length === SERIAL.length && plan.serial.every((s) => SERIAL.some((r) => r.name === s.name)) && plan.parallel.every((s) => !SERIAL.some((r) => r.name === s.name)),
    'the SERIAL rows are the serial lane and nothing else is');
  // FAST LANES (lane fast-budget, 2026-10-04): the fast tier's lane count, its serial lane and its closing report
  {
    const { fastLaneCount, scheduleFastLanes, fastTimingReport, FAST_SERIAL } = ci;
    const fastRows = SUITES.filter((s) => s.tier === 'fast');
    ok(fastLaneCount({ cpus: 32, env: {} }) === 4 && fastLaneCount({ cpus: 4, env: {} }) === 4 && fastLaneCount({ cpus: 2, env: {} }) === 2 && fastLaneCount({ cpus: 1, env: {} }) === 1
      && fastLaneCount({ cpus: 32, env: { VIBESPACE_CI_FAST_LANES: '1' } }) === 1 && fastLaneCount({ cpus: 32, env: { VIBESPACE_CI_FAST_LANES: 'x' } }) === 4,
      'fastLaneCount = min(4, cpus) — 4 on the 4-cpu runner — and VIBESPACE_CI_FAST_LANES overrides it (1 = the sequential tier; a non-number is ignored)');
    ok(FAST_SERIAL.every((r) => fastRows.some((s) => s.name === r.name) && (r.why || '').length > 20) && new Set(FAST_SERIAL.map((r) => r.name)).size === FAST_SERIAL.length,
      `every FAST_SERIAL row names a FAST suite once and says why it runs alone (${FAST_SERIAL.length} rows)`);
    const fp = scheduleFastLanes(fastRows, { sourceOf: () => '' });
    const timed = (s) => fastRuleFindings(s, '').measuredMs || 0;
    ok(fp.parallel.length + fp.serial.length === fastRows.length && fp.parallel.every((s) => !FAST_SERIAL.some((r) => r.name === s.name)) && FAST_SERIAL.every((r) => fp.serial.some((s) => s.name === r.name)),
      'the FAST_SERIAL rows are the fast serial lane, the rest are parallel, nothing dropped');
    ok(fp.serial[fp.serial.length - 1].name === 'test-fixture-isolation' && timed(fp.parallel[0]) === Math.max(...fp.parallel.map(timed)),
      `test-fixture-isolation runs LAST, and the parallel lanes start with the longest measured row (${fp.parallel[0].name})`);
    const rep = fastTimingReport([{ name: 'a', ms: 12000 }, { name: 'b', ms: 500 }, { name: 'c', ms: 10000 }]);
    ok(/the 3 slowest fast suites: a 12\.0 s · c 10\.0 s · b 0\.5 s/.test(rep[0]) && rep.length === 2 && /WARNING: a took 12\.0 s/.test(rep[1]),
      'the closing report names the slowest first and warns once per fast suite OVER 10 s (10.0 s is not over)');
  }
  // the flagged SHAPE comes from the fixture file, not a literal here — §6
  // scans this suite's own source (a verbatim control made it report itself)
  const flaggedSrc = fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'machine-global-shapes', 'flagged.js.txt'), 'utf-8');
  const flagged = scheduleLanes([{ name: 'test-x', tier: 'heavy' }], { serial: [], sourceOf: () => flaggedSrc });
  ok(flagged.serial.length === 1 && /machine-global fixture/.test(flagged.serial[0].serialWhy), 'a suite machineGlobalFixtures flags runs serially, with the reason');
  ok(scheduleLanes([{ name: 'a' }, { name: 'b' }], { serial: [], timings: { a: 1, b: 100 }, keepOrder: true }).parallel.map((s) => s.name).join() === 'a,b',
    '--only keeps the order given');
  ok(scheduleLanes([{ name: 'a' }, { name: 'b' }], { serial: [] }).parallel.map((s) => s.name).join() === 'b,a',
    'with no measurement the table order is read backwards (cheap→expensive ⇒ the late row first)');

  // IMPACT SCOPE over a stub tree: the graph, a literal, a prefix, reads:,
  // always:, a global input, and "could not tell".
  const root = mktmp('impact');
  const w = (rel, body) => { fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true }); fs.writeFileSync(path.join(root, rel), body); };
  w('src/a.js', "const b = require('./b.js');\nmodule.exports = b;\n");
  w('src/b.js', 'module.exports = 1;\n');
  w('src/r/q.js', 'module.exports = 2;\n');
  w('docs/x.md', '# x\n');
  w('server.js', '// boot\n');
  w('scripts/test-a.mjs', "import a from '../src/a.js';\nconsole.log(a);\n");
  w('scripts/test-c.mjs', "import fs from 'node:fs';\nconsole.log(fs.readFileSync('docs/x.md', 'utf8'));\n");
  w('scripts/test-boot.mjs', "// spawns server.js in a worktree\nconsole.log('server.js');\n");
  w('scripts/test-d.mjs', "console.log('pure');\n");
  w('scripts/test-always.mjs', "console.log('smoke');\n");
  w('scripts/test-r.mjs', "console.log('reads src/r by segments');\n");
  const S = [{ name: 'test-a' }, { name: 'test-c' }, { name: 'test-boot' }, { name: 'test-d' }, { name: 'test-always', always: true }, { name: 'test-r', reads: ['src/r/'] }];
  const sel = (changed) => affectedSuites({ suites: S, root, changed, range: 'x..y' }).selected.map((s) => s.name).sort().join(',');
  ok(sel(['src/b.js']) === 'test-a,test-always,test-boot', `a change two hops down the require graph selects the importer, the boot smoke (src/ is its input) and the always row (${sel(['src/b.js'])})`);
  ok(sel(['docs/x.md']) === 'test-always,test-c', 'a fixture named as a repo-relative literal selects its reader');
  const how = affectedSuites({ suites: S, root, changed: ['src/b.js'], range: 'x..y' }).why;
  ok(/^loads src\/b\.js/.test(how.get('test-a')) && /^boots the product \(src\/b\.js changed under src\/\)/.test(how.get('test-boot')) && /^always/.test(how.get('test-always')),
    `each selection says HOW the suite depends on the change, never a bare "reads" for a file it never opens (${how.get('test-a')} · ${how.get('test-boot')})`);
  ok(sel(['src/r/q.js']) === 'test-always,test-boot,test-r', 'a declared reads: prefix selects the suite whose path is built from segments');
  ok(sel(['README.md']) === 'test-always', 'a file nothing reads selects only the always rows');
  // lane affected-static-reach (q-036 P0): the BOOT reason narrows by static reach — a booting suite that derives no
  // reach runs on every product change ('all', said), the reach: false switch is the old rule, and THE BOOT SENTINEL is
  // ONE heavy row with always: true (every affected run carries it; it is in no other tier and not excluded)
  const rw = affectedSuites({ suites: S, root, changed: ['src/b.js'], range: 'x..y', why: true }).summary;
  ok(/✓ test-boot ← boots the product \(src\/b\.js changed under src\/\) — reach 'all' \(undeclared, derived empty\) ∩ src\/b\.js/.test(rw) && sel(['src/b.js']) === affectedSuites({ suites: S, root, changed: ['src/b.js'], range: 'x..y', reach: false }).selected.map((s) => s.name).sort().join(','),
    'a booting suite that derives no reach runs on every product change and --why says so; here the reach selects what the old rule does');
  // A DECLARED READ IS THE SUITE'S OWN (主开发 r12195, lane bl-ci): the boot rule reads a suite's code, so a census whose code names
  // server.js is marked as booting src/ before its declared reads are added; the reach rule then dropped it for a page module's
  // change («drives no browser ∌ … (a client module)») though it reads every product file's text — the no-undeclared-name suite,
  // the guard of the page modules, never ran for the ranges it guards. Its own stub tree; the same suite with no reads declared
  // is still dropped there (the reach rule is not off), and the reach: false switch selects both (the old rule)
  {
    const rr = mktmp('impact-reads');
    const wr = (rel, body) => { fs.mkdirSync(path.dirname(path.join(rr, rel)), { recursive: true }); fs.writeFileSync(path.join(rr, rel), body); };
    wr('server.js', '// boot\n');
    wr('src/lib/p.js', 'export const p = 1;\n');
    wr('scripts/test-census.mjs', "// reads every product file's text, and names the hub's own file in its report\nconsole.log('server.js');\n");
    const run = (reads, opts = {}) => affectedSuites({ suites: [{ name: 'test-census', ...(reads ? { reads } : {}) }], root: rr, changed: ['src/lib/p.js'], range: 'x..y', why: true, ...opts });
    const declared = run(['src/']), bare = run(null), old = run(null, { reach: false });
    ok(declared.selected.map((s) => s.name).join() === 'test-census' && /^declares reads|^boots the product/.test(declared.why.get('test-census'))
      && bare.selected.length === 0 && /✗ test-census — drives no browser ∌ src\/lib\/p\.js \(a client module\)/.test(bare.summary)
      && old.selected.map((s) => s.name).join() === 'test-census',
      `a suite that DECLARES reads of src/ is selected by a page module's change though its code names server.js (${declared.why.get('test-census') || 'dropped'}); with no reads declared the reach rule still drops it (${bare.selected.length} selected); the old rule (reach: false) selects it`);
  }
  // THE TEXT-READ LISTING (主开发 r12469 (1) / (3), lane bl-ci): a heavy suite that reads a changed product file AS TEXT is listed — each of
  // the four forms (a read on the line; a local reading helper; a reading helper a shared module exports; one hop through a name, in a
  // wrapper's base suite too); a LOAD of the file and a shared module's OWN mention are not; the listing prints its five blind lines first
  {
    const F = 'src/x.js', Q = String.fromCharCode(96);
    const T = {
      'scripts/test-tr-line.mjs': "import fs from 'node:fs';\nconst src = fs.readFileSync(path.join(REPO, 'src/x.js'), 'utf8');\n",
      'scripts/test-tr-local.mjs': "const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');\nconst n = read('src/x.js').split('x(').length;\n",
      'scripts/test-tr-lib.mjs': "import * as M from './lib/tr-mut.mjs';\nconst cp = M.mutate('src/x.js', [['a', 'b']]);\n",
      'scripts/lib/tr-mut.mjs': "export function mutate(rel, cuts) { const t = fs.readFileSync(path.join(REPO, rel), 'utf8'); return cuts.reduce((x, [a, b]) => x.replace(a, b), t); }\n",
      'scripts/test-tr-name.mjs': "const P = path.join(REPO, 'src/x.js');\nconst other = 1;\nconst text = fs.readFileSync(P, 'utf8');\n",
      'scripts/test-tr-wrapper.mjs': "import './scratch.mjs';\nawait import('./test-tr-name.mjs');\n",
      'scripts/test-tr-load.mjs': "const X = require('../src/x.js');\nconst Y = await import(" + Q + "${REPO}/src/x.js" + Q + ");\n",
      'scripts/test-tr-shared.mjs': "import { lineCount } from './lib/tr-count.mjs';\nconsole.log(lineCount());\n",
      'scripts/lib/tr-count.mjs': "export function lineCount() { return fs.readFileSync(path.join(REPO, 'src/x.js'), 'utf8').split('\\n').length; }\n",
    };
    const textOf = (rel) => T[rel] || '';
    const listed = (n) => textReadsOf(n, F, { textOf }).length > 0, how = (n) => (textReadsOf(n, F, { textOf })[0] || {}).how || '';
    ok(listed('test-tr-line') && /a read on the line/.test(how('test-tr-line'))
      && listed('test-tr-local') && /reading helper read/.test(how('test-tr-local'))
      && listed('test-tr-lib') && /reading helper mutate/.test(how('test-tr-lib'))
      && listed('test-tr-name') && /by the name P/.test(how('test-tr-name'))
      && listed('test-tr-wrapper'),
      `the text-read listing lists each of the four forms — a read on the line, a local reading helper, a reading helper a shared module exports, one hop through a name — and a wrapper through its base suite (${['test-tr-line', 'test-tr-local', 'test-tr-lib', 'test-tr-name'].map(how).join(' · ')})`);
    ok(!listed('test-tr-load') && !listed('test-tr-shared') && !listed('test-tr-other'),
      'a LOAD of the file (require, an import) is no text read; a shared module\'s OWN mention of the file is no read of the suite that imports it; a suite naming nothing is none');
    ok(textReadsOf('test-tr-line', 'src/y.js', { textOf }).length === 0, 'CONTROL: the same read names src/x.js only — asked for another changed file, nothing is listed');
    // the listing over a stub tree: the model's heavy list for src/x.js, narrowed to the suites that read it as text; its blind lines first
    const tr = mktmp('text-reads');
    const wt = (rel, body) => { fs.mkdirSync(path.dirname(path.join(tr, rel)), { recursive: true }); fs.writeFileSync(path.join(tr, rel), body); };
    wt('src/x.js', 'module.exports = 1;\n'); wt('server.js', '// boot\n');
    for (const n of ['test-tr-line', 'test-tr-load']) wt(`scripts/${n}.mjs`, T[`scripts/${n}.mjs`]);
    const TS = [{ name: 'test-tr-line', tier: 'heavy' }, { name: 'test-tr-load', tier: 'heavy' }];
    const l = textReadList({ suites: TS, root: tr, changed: [F], range: 'x..y' });
    ok(l.names.join() === 'test-tr-line' && l.rows.length === 1 && l.rows[0].file === F && /test-tr-line\.mjs:2 \(a read on the line\)|scripts\/test-tr-line\.mjs:2/.test(l.rows[0].at.map((x) => x.at).join())
      && l.head.length === 1 + TEXT_READ_BLIND.length && /CANNOT see/.test(l.head[0]) && TEXT_READ_BLIND.length === 5,
      `the listing over a stub tree names the text reader and not the loader of src/x.js, each row with its line, and prints its five blind lines at its head (${l.names.join(',') || 'none'}; ${l.head[0]})`);
  }
  // THE CHANGED SLOW SUITES (主开发 r15369 (4) / r15394 (2), lane bl-ci): over real history, each of the reasons that names a slow suite, one that
  // names none, and the newest finished reading AT THOSE VERY BYTES — one byte moved is «never read here». Each rule with its red copy.
  {
    const os = makeRepo('own-slow');
    const put = (files, msg) => { for (const [f, body] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(os, f)), { recursive: true }); fs.writeFileSync(path.join(os, f), body); } git(os, ['add', '-A', '-f']); git(os, ['commit', '-q', '-m', msg]); return git(os, ['rev-parse', 'HEAD']); };
    const base = (n) => `import './lib/os-legs.mjs';\nconsole.log(${n});\n`, own = (n) => `import './scratch.mjs';\nconsole.log(${n});\n`;
    const A = put({
      'scripts/scratch.mjs': "export const peers = ['scripts/test-os-base.mjs'];\n",   // a helper every suite loads, and it quotes a suite
      'scripts/lib/os-legs.mjs': 'export const legs = 1;\n', 'scripts/fixtures/os-stand': '#!/bin/sh\n', 'scripts/fixtures/os-world/data.json': '{}\n', 'src/x.js': '1\n', 'docs/a.md': 'a\n',
      'scripts/test-os-base.mjs': base(1), 'scripts/test-os-own.mjs': own(1), 'scripts/test-os-box.mjs': own(1), 'scripts/test-os-never.mjs': own(1),
      'scripts/test-os-hand.mjs': "import './scratch.mjs';\nawait import('./test-os-base.mjs');\n",
      'scripts/test-os-child.mjs': "spawnSync(process.execPath, [path.join(REPO, 'scripts', 'test-os-base.mjs')]);\n",
      'scripts/test-os-stand.mjs': "const bin = path.join(REPO, 'scripts', 'fixtures', 'os-stand');\nconst world = 'scripts/fixtures/os-world/';\n",
      'scripts/test-os-none.mjs': "import './scratch.mjs';\n// 'scripts/test-os-base.mjs' and 'scripts/fixtures/os-stand' are only spoken of here\nconst word = 'os-stand';\n",
    }, 'A');
    const B = put({ 'docs/a.md': 'b\n', 'src/x.js': '2\n', 'scripts/lib/os-legs.mjs': 'export const legs = 2;\n', 'scripts/fixtures/os-stand': '#!/bin/sh\ntrue\n', 'scripts/fixtures/os-world/data.json': '{"b":1}\n', 'scripts/test-os-base.mjs': base(2), 'scripts/test-os-own.mjs': own(2), 'scripts/test-os-box.mjs': own(2), 'scripts/test-os-never.mjs': own(2) }, 'B');
    const C = put({ 'src/x.js': '3\n' }, 'C: the product alone');
    const TS = ['own', 'hand', 'child', 'stand', 'none'].map((n) => ({ name: `test-os-${n}`, tier: 'heavy' })).concat({ name: 'test-os-box', tier: 'heavy', handed: 'driver' }, { name: 'test-os-never', tier: 'heavy', handed: ['cli-fence', 'vendor-turn'] }, { name: 'test-os-base', tier: 'fast' });
    const list = (m, tip, readings, more) => m.ownSlowList({ range: `${A}..${tip}`, suites: TS, root: os, readings, ...more });
    const whyOf = (l) => Object.fromEntries(l.rows.map((x) => [x.name.slice('test-os-'.length), x.why.map((w) => `${w.how} ${w.file.slice('scripts/'.length)}`).join(' + ')]));
    const l = list(ci, B, null), w = whyOf(l);
    ok(w.own === 'own test-os-own.mjs' && w.hand === 'legs lib/os-legs.mjs + hands itself to test-os-base.mjs' && w.child === 'legs lib/os-legs.mjs + runs or reads test-os-base.mjs' && w.stand === 'stand-in fixtures/os-stand + stand-in fixtures/os-world/data.json',
      `the changed slow suites, each by its reason: its own file; the suite it imports and that suite's legs; a suite it starts as a child; a stand-in with no ending, and one by its folder (${JSON.stringify(w)})`);
    ok(!('none' in w) && !('base' in w) && l.owed.join() === 'test-os-own,test-os-hand,test-os-child,test-os-stand' && l.boxOwed.join() === 'test-os-box' && l.rows.every((x) => x.reading === null) && l.head.length === 2 + OWN_SLOW_BLIND.length && /CANNOT see/.test(l.head[0]) && l.head.some((x) => /no file of readings was handed/.test(x)),
      `a suite that only speaks of a changed file in a comment, or whose helper quotes one, is not named, nor a fast one; with no file of readings every row is owed, the box row apart from the ones a test machine takes; the blind lines stand at the head (${l.owed.join(',')} · ${l.boxOwed.join(',')})`);
    const nobody = (x, m) => ({ box: x.boxOwed.join(), never: (x.never || []).join(), head: / · 1 never run, by standing word: no reading is owed/.test(x.head[0]), line: m.ownSlowSaid(x.rows.find((y) => y.name === 'test-os-never')) });
    const nb = nobody(l, ci);
    ok(nb.never === 'test-os-never' && nb.box === 'test-os-box' && nb.head && /never read here · run by nobody \(never:/.test(nb.line), `a changed suite whose door nobody runs is named, and owes no reading, on a test machine or the box (${JSON.stringify(nb)})`);
    const few = list(ci, B, null, { harnessMin: 2 });
    ok(!few.rows.some((x) => /hand|child/.test(x.name)) && few.rows.some((x) => x.name === 'test-os-own') && few.head.some((x) => x.includes('scripts/lib/os-legs.mjs (2)')),
      'a changed file that as many slow suites use as the harness bound names no suite, and is said at the head with its count; a suite\'s own change still names it');
    // the readings: at B, asked at C (the product alone moved) and at D (one byte of the legs)
    const D = put({ 'scripts/lib/os-legs.mjs': 'export const legs = 3;\n' }, 'D: one byte of the legs');
    const row = (n, rc, sha, zone, run) => `test-os-${n}\t${rc}\t1200\t${sha}\t${zone}\t${run}\t${git(os, ['rev-parse', `${sha}:scripts/test-os-${n}.mjs`])}`, R1 = 'b-20261222010000h-box', R2 = 'b-20261222020000h-both';
    const said = (x, n) => { const r = x.rows.find((y) => y.name === `test-os-${n}`); return !r ? 'absent' : r.reading ? `${r.reading.green ? 'green' : 'RED'} ${r.reading.run}` : 'never'; };
    const F = [row('own', 0, B, 'box', R2), row('own', 1, B, 'box', R1), row('hand', 0, B, 'box', R1), row('child', 0, B, 'box', R2), row('child', 1, B, 'UTC', R2), row('stand', 0, A, 'box', R2), `heavy-own-refused:${row('box', 0, B, 'box', R2)}`, `${row('box', 0, B, 'box', R1).slice(0, -40)}-`, ''].join('\n');
    git(os, ['checkout', '-q', '--detach', C]);
    const c = list(ci, C, F);
    ok(said(c, 'own') === `green ${R2}` && said(c, 'hand') === `green ${R1}` && c.owed.join() === 'test-os-child,test-os-stand', `a green reading at these very bytes is no debt, though the product moved since; the newest run wins, wherever its line stands (own ${said(c, 'own')}, hand ${said(c, 'hand')}; owed ${c.owed.join(',')})`);
    ok(said(c, 'child') === `RED ${R2}` && said(c, 'stand') === 'never' && said(c, 'box') === 'never' && c.head.some((x) => /1 line\(s\) in no known form/.test(x)), `a run red in one of its two zones is RED; a reading from before the change is none; a refused row's line is no reading and is counted, nor is one at a commit where the suite's file did not stand (child ${said(c, 'child')}, stand ${said(c, 'stand')}, box ${said(c, 'box')})`);
    // THE EXIT'S THREE WORDS (主开发 r15424): 0 alone is green; 2, a first-try red its retry turned green, is owed and said as such with its run
    const F3 = [row('own', 0, B, 'box', R2), row('child', 2, B, 'box', R2), row('child', 0, B, 'UTC', R2), row('hand', 1, B, 'box', R2), row('stand', 2, B, 'box', R2), row('stand', 124, B, 'UTC', R2), ''].join('\n');
    const words = (m) => { const x = list(m, C, F3), of = (n) => (/— (.*? at these bytes \([^,]+),/.exec(m.ownSlowSaid(x.rows.find((y) => y.name === `test-os-${n}`))) || [])[1] || 'none'; return { own: of('own'), child: of('child'), hand: of('hand'), stand: of('stand'), owed: x.owed.join() }; };
    const e = words(ci), at = `at these bytes (${R2}`;
    ok(e.own === `green ${at}` && e.child === `RED AT ITS FIRST TRY, green at its retry, ${at}` && e.hand === `RED ${at}` && e.stand === `RED ${at}` && e.owed === 'test-os-hand,test-os-child,test-os-stand',
      `an exit of 0 alone is green; a 2 is a first-try red, owed, said as such with its run; any other is red, beside a 2 too (${JSON.stringify(e)})`);
    git(os, ['checkout', '-q', 'main']);
    const d = list(ci, D, F);
    ok(said(d, 'hand') === 'never' && said(d, 'own') === `green ${R2}`, `one byte of its legs moved: the hand-over's reading is «never read here», the suite that does not load them keeps its green (hand ${said(d, 'hand')}, own ${said(d, 'own')})`);
    // a git that cannot answer (one ended at its bound has no exit of 0 either): said at the head, and nothing reads as green
    const deaf = (m) => { const x = m.ownSlowList({ range: `${A}..${D}`, changed: ['scripts/test-os-own.mjs'], suites: TS, root: os, gitRoot: mktmp('no-repo'), readings: F }); return { own: said(x, 'own'), owed: x.owed.join(), head: x.head.some((y) => /git could not compare their bytes: every row is said as never read/.test(y)) }; };
    const df = deaf(ci);
    ok(df.own === 'never' && df.owed === 'test-os-own' && df.head, `a git that gives no answer: the head says so, and the row is owed (${JSON.stringify(df)})`);
    // THE RED COPIES, one rule each
    const OSRC = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8'), OM = mutantCopies('ci-own-slow', REPO);
    const { anchored } = await import('./scratch.mjs');
    const copyOf = async (src, tag) => import(pathToFileURL(OM.write('scripts/ci.mjs', src, tag, { esm: true })).href);
    const helper = await copyOf(anchored(OSRC, 'if (!isSuite(f) || hand.has(rel)) seen.add(f);', 'seen.add(f);', 'helper-names'), 'helper-names');
    ok('none' in whyOf(list(helper, B, null)), 'RED «a helper\'s names count»: the suite that only loads the helper is named');
    const bytes = await copyOf(anchored(OSRC, 'r.files.length === 1 || r.files.every((f) => then.get(`${x.sha}:${f}`) === now.get(`${tip}:${f}`))', 'true', 'own-bytes-alone'), 'own-bytes-alone');
    ok(said(list(bytes, D, F), 'hand') === `green ${R1}`, 'RED «the suite\'s own bytes alone»: the reading from before its legs moved is told as green');
    const zones = await copyOf(anchored(OSRC, 'green: run.every((x) => x.rc === 0)', 'green: run.some((x) => x.rc === 0)', 'one-zone'), 'one-zone');
    git(os, ['checkout', '-q', '--detach', C]);
    ok(said(list(zones, C, F), 'child') === `green ${R2}`, 'RED «one green zone is enough»: the run red in UTC is told as green');
    const third = words(await copyOf(anchored(OSRC, 'green: run.every((x) => x.rc === 0)', 'green: run.every((x) => x.rc === 0 || x.rc === 2)', 'retry-is-green'), 'retry-is-green'));
    ok(third.child === `green ${at}` && !third.owed.includes('child'), `RED «a green retry is green»: the first-try red is told as green and owed by nobody (${third.child}; owed ${third.owed})`);
    const owes = nobody(list(await copyOf(anchored(OSRC, "const isNever = (r) => /^never:/.test(r.box || '');", 'const isNever = () => false;', 'never-is-owed'), 'never-is-owed'), B, null), ci);
    ok(owes.box === 'test-os-box,test-os-never' && owes.never === '', `RED «a row nobody runs is a box row like any other»: its reading stands owed for ever (${owes.box})`);
    const mute = deaf(await copyOf(anchored(OSRC, 'if (r.status !== 0 || out.length !== words.length) return null;', 'if (r.status !== 0 || out.length !== words.length) return new Map();', 'silent-git'), 'silent-git'));
    ok(!mute.head, `RED «no answer is an empty answer»: nothing says that git compared nothing (${JSON.stringify(mute)})`);
    const form = await copyOf(anchored(OSRC, 'const m = /^(test-[\\w.-]+)\\t', 'const m = /(test-[\\w.-]+)\\t', 'any-form'), 'any-form');
    ok(said(list(form, C, F), 'box') === `green ${R2}`, 'RED «any line that holds a suite\'s name»: the refused row is told as a green reading');
    // GUARDS (主开发 r15741, the sixth dry tip's test-tip-check ⑫): THE LISTING'S OWN TEXT QUOTES NO FOLDER. The gate's walk goes into every quoted path of a script, and a quoted
    // folder is every file under it: with the two folders' names in quotes in ci.mjs, each suite that reads ci.mjs hung on every library of legs and every stand-in, and a change of one
    // brought them all into the gate of any lane. The names are joined here, so that this file quotes none either.
    const LEGS = ['scripts', 'lib', ''].join('/'), STANDS = ['scripts', 'fixtures', ''].join('/'), rd = { name: 'test-os-reader', tier: 'fast' };
    const readers = (tag, text) => {
      const dir = mktmp(tag);
      for (const [f, body] of [['scripts/ci.mjs', text], [`${LEGS}os-legs.mjs`, 'export const legs = 1;\n'], [`${STANDS}os-stand`, '#!/bin/sh\n'], ['scripts/test-os-reader.mjs', "fs.readFileSync(path.join(REPO, 'scripts/ci.mjs'), 'utf-8');\n"]]) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), body); }
      const { files, prefixes } = suiteInputs(rd, { root: dir }), by = (f) => affectedSuites({ suites: [rd], root: dir, changed: [f], reach: false }).selected.length;
      return { ci: files.has('scripts/ci.mjs'), folders: [...prefixes].filter((p) => p.startsWith('scripts/')).sort().join(), legs: by(`${LEGS}os-legs.mjs`), stand: by(`${STANDS}os-stand`), own: by('scripts/ci.mjs') };
    };
    const quiet = readers('own-slow-walk', OSRC);
    ok(quiet.ci && quiet.folders === '' && quiet.legs === 0 && quiet.stand === 0 && quiet.own === 1, `a suite that reads ci.mjs hangs on ci.mjs and on no folder it writes: a change of one library of legs, or of one stand-in, does not bring it into the gate (${JSON.stringify(quiet)})`);
    const quoted = readers('own-slow-walk-red', anchored(OSRC, "/^scripts\\/lib\\//.test(f) ? 'legs' : /^scripts\\/fixtures\\//.test(f) ? 'stand-in'", `f.startsWith('${LEGS}') ? 'legs' : f.startsWith('${STANDS}') ? 'stand-in'`, 'quoted-folders'));
    ok(quoted.folders === [STANDS, LEGS].join() && quoted.legs === 1 && quoted.stand === 1, `RED «the two folders in quotes», as the listing first stood: the same suite is brought in by both (${JSON.stringify(quoted)})`);
    // the command: no range, or a file that is not there, lists nothing and says so (never the fast tier)
    const cli = (...a) => spawnSync(process.execPath, [path.join(REPO, 'scripts', 'ci.mjs'), ...a], { encoding: 'utf-8', env: GIT_ENV, timeout: 60000 });
    const bare = cli('--own-slow'), gone = cli('--own-slow', `--range=${A}..${B}`, `--readings=${path.join(os, 'no-such-file')}`);
    ok(bare.status === 2 && bare.stdout === '' && /wants --range/.test(bare.stderr) && gone.status === 2 && gone.stdout === '' && /ENOENT\) — nothing listed/.test(gone.stderr), `the command with no range, and with a readings file that is not there, exits 2 by name and lists nothing (${bare.status} · ${gone.status})`);
  }
  const sentinelRows = SUITES.filter((s) => s.name === 'test-boot-sentinel');
  ok(sentinelRows.length === 1 && sentinelRows[0].tier === 'heavy' && sentinelRows[0].always === true && !EXCLUDED.some((e) => e.name === 'test-boot-sentinel') && fs.existsSync(path.join(REPO, 'scripts/test-boot-sentinel.mjs')),
    'THE BOOT SENTINEL is in exactly one tier — heavy, always: true — and not excluded');
  ok(sel(['package-lock.json']) === S.map((s) => s.name).sort().join(','), 'a dependency bump is a global input: everything runs');
  const unknown = affectedSuites({ suites: S, root, changed: null, range: 'x..y' });
  ok(unknown.selected.length === S.length && /could not be listed/.test(unknown.summary), '"could not tell" selects EVERYTHING and says so (never "nothing changed")');
  // THE LOADER SHAPES THE WALK MISSED (2026-09-16, verifier): `require(REPO +
  // '/src/x.js')` is how 9 heavy suites load the module they test, and the
  // literal scan wanted the quote to be followed by `src/` — so a change to
  // src/conversation-index.js selected 67 suites and NOT test-conversation-index.
  w('scripts/test-cc.mjs', "const REPO = '.';\nconst { X } = require(REPO + '/src/b.js');\nconsole.log(X);\n");
  w('scripts/test-ct.mjs', "const REPO = '.';\nconst { X } = require(`${REPO}/src/b.js`);\nconsole.log(X);\n");
  w('scripts/test-ci.mjs', "const REPO = '.';\nconst m = await import(REPO + '/src/b.js');\nconsole.log(m);\n");
  w('scripts/test-cr.mjs', "const p = require.resolve('../src/b.js');\nconsole.log(p);\n");
  w('scripts/test-cq.mjs', "import { createRequire } from 'node:module';\nconst { X } = createRequire(import.meta.url)('../src/b.js');\nconsole.log(X);\n");
  const L = [{ name: 'test-cc' }, { name: 'test-ct' }, { name: 'test-ci' }, { name: 'test-cr' }, { name: 'test-cq' }, { name: 'test-d' }];
  const lsel = affectedSuites({ suites: L, root, changed: ['src/b.js'], range: 'x..y' });
  ok(lsel.selected.map((s) => s.name).sort().join() === 'test-cc,test-ci,test-cq,test-cr,test-ct',
    `require(REPO + '/src/x'), require(\`\${REPO}/src/x\`), import(REPO + '/src/x'), require.resolve('../src/x') and createRequire(...)('../src/x') all select the suite (${lsel.selected.map((s) => s.name).sort().join()})`);
  ok(['test-cc', 'test-ct', 'test-ci', 'test-cr', 'test-cq'].every((n) => /^loads src\/b\.js/.test(lsel.why.get(n) || '')), 'each says "loads" (a load, walked), never "names"');
  // A BARE IMPORT (主开发 r15404, lane bl-ci): `import './lib/side.mjs';` loads the file, and what its module-level lines load; what a
  // function of it would load is no input of the bare importer. A bare import of a product file is an edge, walked whole (r15418).
  {
    w('scripts/lib/side.mjs', "import { two } from './side-two.mjs';\nconst top = require('../../src/side-top.js');\nexport function later() {\n  return require('../../src/b.js');\n}\nconsole.log(two, top);\n");
    w('scripts/lib/side-two.mjs', 'export const two = 2;\n'); w('src/side-top.js', 'module.exports = 1;\n');
    w('scripts/test-side-bare.mjs', "import './lib/side.mjs';\nconsole.log('bare');\n");
    w('scripts/test-side-named.mjs', "import { later } from './lib/side.mjs';\nlater();\n");
    w('scripts/test-side-twin.mjs', "import './test-side-named.mjs';\n");
    w('src/side-page.js', "import './side-card.js';\n"); w('src/side-card.js', "import { d } from './side-deep.js';\nconsole.log(d);\n"); w('src/side-deep.js', 'export const d = 1;\n');
    w('scripts/test-side-page.mjs', "import * as page from '../src/side-page.js';\nconsole.log(page);\n");
    w('src/side-prod.js', "function start() {\n  return require('./side-lazy.js');\n}\nstart();\n"); w('src/side-lazy.js', 'module.exports = 1;\n');
    w('scripts/test-side-prod.mjs', "import '../src/side-prod.js';\n");
    const SB = ['test-side-bare', 'test-side-named', 'test-side-twin', 'test-side-page', 'test-side-prod'].map((name) => ({ name }));
    const by = (m, f) => { const a = m.affectedSuites({ suites: SB, root, changed: [f], range: 'x..y' }); return { sel: a.selected.map((s) => s.name.slice('test-side-'.length)).sort().join(), why: a.why.get('test-side-bare') || '' }; };
    const files = { helper: 'scripts/lib/side.mjs', itsImport: 'scripts/lib/side-two.mjs', itsTop: 'src/side-top.js', inFunction: 'src/b.js', page: 'src/side-deep.js', lazy: 'src/side-lazy.js' };
    const got = (m) => Object.fromEntries(Object.entries(files).map(([k, f]) => [k, by(m, f).sel])), g = got(ci);
    ok(g.helper === 'bare,named,twin' && g.itsImport === 'bare,named,twin' && g.itsTop === 'bare,named,twin' && g.inFunction === 'named,twin' && g.page === 'page' && g.lazy === 'prod' && /^loads scripts\/lib\/side\.mjs/.test(by(ci, files.helper).why),
      `a helper loaded by a bare import alone selects the suite, and so does what its module-level lines load; what one of its functions would load selects only the suite that is handed a name, and the twin that loads that suite whole; a page module's bare import is walked, and so is a suite's of a product file: what a function of that file loads selects it (${JSON.stringify(g)})`);
    const { anchored } = await import('./scratch.mjs');
    const BSRC = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8'), BM = mutantCopies('ci-bare-import', REPO), LEAF = "ops.push(['leaf', f]);";
    const copyOf = async (src, tag) => import(pathToFileURL(BM.write('scripts/ci.mjs', src, tag, { esm: true })).href);
    const blind = got(await copyOf(anchored(BSRC, 'for (const m of text.matchAll(BARE_IMPORT)) {', 'for (const m of []) {', 'no-bare-import'), 'no-bare-import'));
    ok(blind.helper === 'named' && blind.itsTop === 'named' && blind.page === '', `RED «the reader sees no bare import»: the helper's change leaves out the suite that loads it by that form alone (${JSON.stringify(blind)})`);
    const whole = got(await copyOf(anchored(BSRC, LEAF, "ops.push(['enq', f, 'import']);", 'walked-whole'), 'walked-whole'));
    ok(whole.helper === 'bare,named,twin' && whole.inFunction === 'bare,named,twin', `RED «a bare import is walked whole»: a file only a function of the helper would load selects the bare importer (${JSON.stringify(whole)})`);
    const flat = got(await copyOf(anchored(BSRC, "r.startsWith('scripts/') && !r.startsWith('scripts/test-')", "!r.startsWith('scripts/test-')", 'product-shallow'), 'product-shallow'));
    ok(flat.lazy === '' && flat.helper === g.helper, `RED «a product file is read shallow too»: what a function of it loads at its load selects nothing (${JSON.stringify(flat)})`);
    // WHAT A BARE IMPORT OF scratch.mjs LOADS, MEASURED ONCE (r15418): a real child, named as a suite is, loads it by that form alone and
    // prints, after its last end hook (its wrap of emit is the outermost), the files of this checkout in its require cache.
    const real = fs.realpathSync(REPO), list = ci.bareLoads(REPO, 'scripts/scratch.mjs');
    const atEnd = (tag, more = '') => {
      const kid = path.join(mktmp(tag), 'test-bare-child.mjs'), url = (rel) => JSON.stringify(pathToFileURL(path.join(REPO, rel)).href);
      fs.writeFileSync(kid, `import ${url('scripts/scratch.mjs')};\nimport fs from 'node:fs';\nimport { createRequire } from 'node:module';\nconst load = createRequire(${url('scripts/scratch.mjs')}), emit = process.emit;\n${more}`
        + "process.emit = function (name, ...rest) {\n  try { return emit.call(this, name, ...rest); } finally { if (name === 'exit') fs.writeSync(1, '\\nLOADED ' + JSON.stringify(Object.keys(load.cache)) + '\\n'); }\n};\n");
      const r = spawnSync(process.execPath, [kid], { encoding: 'utf-8', timeout: 60000 }), line = (r.stdout || '').split('\n').find((l) => l.startsWith('LOADED '));
      const files = line ? JSON.parse(line.slice('LOADED '.length)).map((f) => path.relative(real, fs.realpathSync(f))).filter((f) => !f.startsWith('..')) : [];
      return { exit: r.status, signal: r.signal, files, notIn: (l) => files.filter((f) => !l.includes(f)).join() };
    };
    const end = atEnd('bare-child');
    ok(end.exit === 0 && end.files.length >= 5 && end.files.includes('src/home-verdict.js') && end.notIn(list) === '',
      `a real child that loads scratch.mjs by a bare import alone: every one of the ${end.files.length} files of the checkout in its require cache after its last end hook is in bareLoads' list of ${list.length} (not in it: ${end.notIn(list) || 'none'}; exit ${end.exit}${end.signal ? ', ' + end.signal : ''})`);
    ok(end.notIn(list.filter((f) => f !== 'src/home-verdict.js')) === 'src/home-verdict.js', 'RED «the list without one of its entries»: the measure names the file left out');
    const hook = atEnd('bare-child-hook', "process.on('exit', () => load('../src/proc-identity.js'));\n");
    ok(hook.exit === 0 && hook.notIn(list) === 'src/proc-identity.js', `CONTROL: a file loaded inside an end hook is seen, and it is not in the list (${hook.notIn(list) || 'none'})`);
  }
  // …over the REAL table: the four measured misses, by name, and a census that
  // every heavy row without always:/reads: has at least one PRODUCT input
  // (src/, server.js, data/bin/) — a row with none is a suite the affected
  // tier can never select for a product change, so it would only ever run in
  // the 24 h full tier. Non-vacuity: the same predicate over a stub row that
  // reads nothing says so.
  if (!DEEP) inTwin('the four real-table selections and the census of every heavy row\'s product input');
  else {
    const realHeavy = SUITES.filter((s) => s.tier === 'heavy');
    const realMemo = new Map(); // ONE walk + ONE reach context for the four real-table selections (an unchanged tree)
    for (const [changedFile, suite] of [['src/conversation-index.js', 'test-conversation-index'], ['src/normalizers.js', 'test-session-brain-dark'], ['src/machine-probes.js', 'test-machine-probes'], ['src/routes/persistence.js', 'test-layout-history']]) {
      if (!realHeavy.some((s) => s.name === suite)) continue; // the row may leave the tier; the stub legs above pin the shapes
      const why = affectedSuites({ suites: realHeavy, changed: [changedFile], range: 'x..y', memo: realMemo }).why.get(suite);
      ok(!!why && /^loads /.test(why), `${changedFile} selects ${suite} (${why || 'MISSED — the measured defect'})`);
    }
    const isProduct = (p) => p === 'server.js' || p.startsWith('src/') || p.startsWith('data/bin/');
    const walkMemo = new Map(); // ONE walk of the table (ci.mjs suiteInputs: a memo lives for one computation over an unchanged tree)
    const inputless = (s, r) => { const { files, prefixes } = suiteInputs(s, { root: r, memo: walkMemo }); return ![...files, ...prefixes].some(isProduct); };
    const silent = realHeavy.filter((s) => !s.always && !(s.reads && s.reads.length) && inputless(s, REPO)).map((s) => s.name);
    ok(silent.length === 0, `every heavy row without always:/reads: has a PRODUCT input the affected tier can match (silent rows: ${silent.join(', ') || 'none'})`);
    ok(inputless({ name: 'test-d' }, root) && !inputless({ name: 'test-a' }, root), 'CONTROL: the census predicate flags a suite that reads no product file and passes one that does');
  }
  // THE SUITES' ONE HUB BOOT (lane boot-helper, 主开发 2026-11-17): a suite on scripts/hub-boot.mjs spawns no server.js itself —
  // the BOOT INPUTS reach it through the helper's own text (BOOTS_THE_PRODUCT matches its 'server.js'), which sits in every helper
  // suite's import closure. Pinned over the helper ALONE: a stub tree holding a suite that imports and calls startHub and the
  // helper's real bytes (its own imports absent, so nothing else is walked); the control is the same helper no longer spelling
  // the server's name — that suite then carries no boot input, the affected tier would never select it for a product change.
  {
    const hb = mktmp('helper-boot');
    const hw = (rel, body) => { fs.mkdirSync(path.dirname(path.join(hb, rel)), { recursive: true }); fs.writeFileSync(path.join(hb, rel), body); };
    const helperSrc = fs.readFileSync(path.join(REPO, 'scripts', 'hub-boot.mjs'), 'utf-8');
    hw('scripts/test-on-helper.mjs', "import { mintRoot, startHub } from './hub-boot.mjs';\nconst hub = startHub({ root: mintRoot('x'), tree: 't', port: 1 });\nawait hub.ready();\n");
    const bootOf = (helperText) => { hw('scripts/hub-boot.mjs', helperText); const { files, prefixes, via } = suiteInputs({ name: 'test-on-helper' }, { root: hb }); return { files: files.has('scripts/hub-boot.mjs'), boot: files.has('server.js') && ['src/', 'public/', 'data/bin/'].every((p) => prefixes.has(p)) && ['server.js', 'src/', 'public/', 'data/bin/'].every((p) => via.get(p) === 'boot') }; };
    const real = bootOf(helperSrc), blind = bootOf(helperSrc.replace(/server\.js/g, 'the-hub'));
    ok(real.files && real.boot && blind.files && !blind.boot,
      'a suite on the boot helper carries the BOOT INPUTS (server.js, src/, public/, data/bin/ — «boots the product») through scripts/hub-boot.mjs alone; CONTROL: the same helper no longer spelling the server\'s name — the suite still loads it and carries none', { real, blind });
  }
  // THE BOOT RULE READS CODE (B-1747's follow, 主开发 r7056 / r7058): scripts/lib/check.mjs quoted a build command in a COMMENT,
  // and from 11-29 every suite importing it «booted the product»; the guard generator's import spread that to a thousand suites
  // (the egress census's carried rows fell from 111 to 38). A stub tree: a suite on a pure helper whose only boot words stand in
  // comments (a // line and a /* */ block) carries no boot input; CONTROL: the same helper naming the build command in CODE (a
  // string) boots; RED: ci.mjs's walk with the rule reading the whole text again (a mutant copy) boots on the comment.
  {
    const cb = mktmp('comment-boot');
    const cw = (rel, body) => { fs.mkdirSync(path.dirname(path.join(cb, rel)), { recursive: true }); fs.writeFileSync(path.join(cb, rel), body); };
    cw('scripts/test-on-pure.mjs', "import { x } from './lib/pure.mjs';\nconsole.log(x);\n");
    const COMMENTED = "// a quoted log line: «npm run build:bundles failed», then server.js restarted\n/* esbuild ran in a `worktree add` */\nexport const x = 1;\n";
    const IN_CODE = "export const x = 1;\nexport const step = 'npm run build';\n", IN_URL = "export const x = 1;\nexport const page = 'http://127.0.0.1:1/server.js';\n";
    const bootsWith = (walk, helper) => { cw('scripts/lib/pure.mjs', helper); const { files } = walk({ name: 'test-on-pure' }, { root: cb }); return { walked: files.has('scripts/lib/pure.mjs'), boots: files.has('server.js') }; };
    const c = bootsWith(suiteInputs, COMMENTED), k = bootsWith(suiteInputs, IN_CODE), u = bootsWith(suiteInputs, IN_URL);
    ok(c.walked && !c.boots && k.walked && k.boots && u.walked && u.boots, `a file whose only boot words stand in a comment does not boot the product; CONTROLS: the same words in code still boot it, and so does a string with «//» before the word (a URL) (comment: ${JSON.stringify(c)} · code: ${JSON.stringify(k)} · url: ${JSON.stringify(u)})`);
    const CISRC = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8'), RULE = "if (BOOTS_THE_PRODUCT.test(stripComments(text))) ops.push(['boot']);";
    const OLD = await import(pathToFileURL(mutantCopies('ci-comment-boot', REPO).write('scripts/ci.mjs', CISRC.replace(RULE, "if (BOOTS_THE_PRODUCT.test(text)) ops.push(['boot']);"), 'whole-text', { esm: true })).href);
    const r = bootsWith(OLD.suiteInputs, COMMENTED);
    ok(CISRC.split(RULE).length === 2 && r.walked && r.boots, `RED «the rule reads the whole text»: the same comment-only helper boots the product (${JSON.stringify(r)})`);
  }
  // THE WALK'S QUEUE IS NEVER MOVED (主开发 r15648 / r15657, lane bl-tests-a). GUARDS: the walk's cost grows with what it walks and has no step — past
  // 16384 places an array cannot be cut at its head any more, so each take by shift() moves the whole of it, once for every name a suite reaches: measured
  // alone on the test machine, node 24 and 22, the listing took about twice as long. (The hosted machine read test-egress-census at 326 s, 15 before: that
  // factor was not reproduced, and no cause is claimed for it here.) No clock: a stub tree whose queue passes the line, and the longest array any shift()
  // moved while it was walked. RED: the walk with the take it had (a mutant copy); the answer is the same, order and all.
  {
    const LINE = 16384, lq = mktmp('long-queue'), helpers = Array.from({ length: 140 }, (_, k) => `scripts/lib/fx-${k}.mjs`), named = helpers.map((f) => `'${f}';\n`).join('');
    fs.mkdirSync(path.join(lq, 'scripts', 'lib'), { recursive: true });
    for (const f of ['scripts/test-long-queue.mjs', ...helpers]) fs.writeFileSync(path.join(lq, f), named);
    const walked = (walk) => {
      const { shift, push } = Array.prototype; let moved = 0, longest = 0, r;
      Array.prototype.shift = function () { if (this.length > moved) moved = this.length; return shift.call(this); };
      Array.prototype.push = function (...x) { const n = push.apply(this, x); if (n > longest) longest = n; return n; };
      try { r = walk({ name: 'test-long-queue' }, { root: lq }); } finally { Array.prototype.shift = shift; Array.prototype.push = push; }
      return { moved, longest, files: r.files.size, answer: JSON.stringify([[...r.files], [...r.prefixes], [...r.via]]) };
    };
    const { anchored } = await import('./scratch.mjs'), said = ({ moved, longest, files }) => JSON.stringify({ moved, longest, files });
    const TAKEN = 'for (let at = 0; at < queue.length; at++) {\n    const rel = queue[at];', src = anchored(fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8'), TAKEN, 'while (queue.length) {\n    const rel = queue.shift();', 'shifted');
    const SHIFTED = await import(pathToFileURL(mutantCopies('ci-long-queue', REPO).write('scripts/ci.mjs', src, 'shifted', { esm: true })).href);
    const g = walked(suiteInputs), s = walked(SHIFTED.suiteInputs);
    ok(g.files === helpers.length + 1 && g.longest > LINE && g.moved < LINE, `a walk whose queue passes ${LINE} places is read with no take that moves it (${said(g)})`);
    ok(s.moved > LINE && s.answer === g.answer, `RED «the queue is shifted»: the same walk moves an array past the line at each take (${said(s)}), and its answer is the same, order and all`);
  }
  // changedFiles over real history: a..b is the diff, a lone sha is its unpublished range.
  const repo = makeRepo('range');
  const A = commit(repo, 'src/one.js', '1\n', 'A');
  const B = commit(repo, 'src/two.js', '2\n', 'B');
  ok((changedFiles(`${A}..${B}`, repo).files || []).join() === 'src/two.js', 'changedFiles(a..b) lists what b changed since a');
  ok((changedFiles(B, repo).files || []).sort().join() === 'src/one.js,src/two.js', 'changedFiles(<sha>) with no remote-tracking ref lists the whole unpublished range');
  ok(changedFiles('nope..nope', repo).files === null, 'an unresolvable range answers null (the caller runs everything)');
  // THE GRAPH IS THE GATED COMMIT'S (2026-09-16, verifier): master checked out
  // with test-x importing src/a.js; branch feat rewires test-x to src/b.js (c1)
  // and then changes src/b.js (c2). Read from the CHECKOUT, c1..c2 selects
  // nothing — the defect; read from a worktree AT c2 (the range still answered
  // by the repository's objects) it selects test-x.
  const grepo = makeRepo('graph');
  commit(grepo, 'src/a.js', 'module.exports = 1;\n', 'a');
  commit(grepo, 'src/b.js', 'module.exports = 2;\n', 'b');
  commit(grepo, 'scripts/test-x.mjs', "import a from '../src/a.js';\nconsole.log(a);\n", 'test-x reads a');
  git(grepo, ['checkout', '-q', '-b', 'feat']);
  const c1 = commit(grepo, 'scripts/test-x.mjs', "import b from '../src/b.js';\nconsole.log(b);\n", 'c1: test-x now reads b');
  const c2 = commit(grepo, 'src/b.js', 'module.exports = 3;\n', 'c2: b changes');
  git(grepo, ['checkout', '-q', 'main']);
  const TX = [{ name: 'test-x' }];
  ok(affectedSuites({ range: `${c1}..${c2}`, suites: TX, root: grepo }).selected.length === 0,
    'CONTROL (the defect): read from the CHECKOUT (main), c1..c2 selects nothing — test-x@main imports src/a.js');
  const gwt = path.join(mktmp('graph-wt'), 'at-c2');
  git(grepo, ['worktree', 'add', '-q', '--detach', gwt, c2]);
  const atSha = affectedSuites({ range: `${c1}..${c2}`, suites: TX, root: gwt, gitRoot: grepo });
  ok(atSha.selected.map((s) => s.name).join() === 'test-x' && /^loads src\/b\.js/.test(atSha.why.get('test-x') || ''),
    `read from the tree AT the sha (root = the scratch worktree, gitRoot = the repository) the same range selects test-x (${atSha.why.get('test-x')})`);
  try { git(grepo, ['worktree', 'remove', '--force', gwt]); } catch { }
  const ciSrc = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8');
  ok(/wt = addScratchWorktree\(sha, 'heavy'\);[\s\S]*?impact = affectedSuites\(\{ range, suites: all, root: runRoot, gitRoot: repo(?:, why)? \}\);/.test(ciSrc)
    && !/impact = affectedSuites\(\{ range, suites: all \}\);/.test(ciSrc),
    'WIRING: heavyGate selects AFTER the scratch worktree exists, from root: runRoot with gitRoot: repo (never from the checkout up front)');

  // THE FULL-TIER CLOCK + THE BLOCK RULE FOR AN AFFECTED GREEN.
  const mdir = mktmp('full-clock');
  const write = (sha, kind, rec) => fs.writeFileSync(path.join(mdir, `${sha}.${kind}`), JSON.stringify({ sha, result: kind, failed: [], ...rec }));
  ok(fullTierDue(mdir).due === true, 'no marker ⇒ a FULL run is due');
  write('a'.repeat(40), 'green', { scope: 'affected', selected: ['x'], endedAt: Date.now() });
  ok(fullTierDue(mdir).due === true, 'an AFFECTED green does not count as the full run');
  write('b'.repeat(40), 'green', { endedAt: Date.now() - FULL_EVERY_MS - 60000 });
  ok(fullTierDue(mdir).due === true && /h old/.test(fullTierDue(mdir).why), 'a full green older than 24 h ⇒ due, saying its age');
  write('c'.repeat(40), 'green', { scope: 'full', endedAt: Date.now() - 60000 });
  ok(fullTierDue(mdir).due === false, 'a full green younger than 24 h ⇒ not due (the next push runs the affected tier)');
  // …AND IT MUST HAVE JUDGED EVERY SUITE IT NAMED, ON THIS LINE OF HISTORY
  // (2026-09-16, verifier): a full run at an old tag in which 108 of 110
  // suites were absent judged two, and a green on an unrelated branch says
  // nothing about the push — either used to satisfy the 24 h safety net.
  const adir = mktmp('full-absent');
  const aw = (sha, rec) => fs.writeFileSync(path.join(adir, `${sha}.green`), JSON.stringify({ sha, result: 'green', failed: [], scope: 'full', ...rec }));
  aw('d'.repeat(40), { suites: 110, absent: Array.from({ length: 108 }, (_, i) => `test-${i}`), endedAt: Date.now() - 60000 });
  ok(fullTierDue(adir).due === true && /judged 2 of 110 suites \(108 absent/.test(fullTierDue(adir).why),
    `a full green in which 108 of 110 suites were ABSENT is not the safety net, and says how many it judged (${fullTierDue(adir).why})`);
  aw('e'.repeat(40), { suites: 110, endedAt: Date.now() - 30000 });
  ok(fullTierDue(adir).due === false, 'CONTROL: a COMPLETE full green beside it counts');
  const lrepo = makeRepo('full-line');
  const L1 = commit(lrepo, 'src/l1.js', '1\n', 'L1');
  const L2 = commit(lrepo, 'src/l2.js', '2\n', 'L2');
  git(lrepo, ['checkout', '-q', '-b', 'other', L1]);
  const O = commit(lrepo, 'src/o.js', 'o\n', 'O (another line)');
  const ldir = mktmp('full-line-markers');
  const lw = (sha, rec) => fs.writeFileSync(path.join(ldir, `${sha}.green`), JSON.stringify({ sha, result: 'green', failed: [], scope: 'full', suites: 3, endedAt: Date.now() - 60000, ...rec }));
  lw(O);
  const otherLine = fullTierDue(ldir, Date.now(), { sha: L2, repoRoot: lrepo });
  ok(otherLine.due === true && /another line of history/.test(otherLine.why), `a full green on ANOTHER branch is not the safety net for this push (${otherLine.why})`);
  ok(fullTierDue(ldir).due === false, 'CONTROL: with no sha to relate it to (ci:status without --head), ancestry is not asked');
  lw(L1, { endedAt: Date.now() - 120000 });
  ok(fullTierDue(ldir, Date.now(), { sha: L2, repoRoot: lrepo }).due === false, 'an older full green on an ANCESTOR of the push counts (the newest QUALIFYING green is the one that matters)');
  const ddir = mktmp('full-desc-markers');
  fs.writeFileSync(path.join(ddir, `${L2}.green`), JSON.stringify({ sha: L2, result: 'green', failed: [], scope: 'full', suites: 3, endedAt: Date.now() - 60000 }));
  ok(fullTierDue(ddir, Date.now(), { sha: L1, repoRoot: lrepo }).due === false, '…and so does one on a DESCENDANT');
  ok(fullTierDue(ddir, Date.now(), { sha: 'f'.repeat(40), repoRoot: lrepo }).due === true, 'a push the repository cannot relate to the green (unknown sha) is due a full run');
  const launcherSrc = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8');
  ok(/const due = fullTierDue\(dir, Date\.now\(\), \{ sha \}\);/.test(launcherSrc), 'WIRING: heavyLaunch asks fullTierDue about the sha being pushed');
  const brepo = makeRepo('affected-block');
  const R = commit(brepo, 'src/r.js', '//r\n', 'R');
  const G = commit(brepo, 'src/g.js', '//g\n', 'G');
  const bdir = mktmp('affected-block-markers');
  const bw = (sha, kind, rec) => fs.writeFileSync(path.join(bdir, `${sha}.${kind}`), JSON.stringify({ sha, result: kind, failed: [], endedAt: Date.now(), ...rec }));
  bw(R, 'red', { failed: ['test-x'] });
  bw(G, 'green', { scope: 'affected', selected: ['test-y'] });
  ok(heavyBlocker({ dir: bdir, head: G, repoRoot: brepo })?.sha === R, 'an affected green that did NOT run the failing suite does not clear the red');
  bw(G, 'green', { scope: 'affected', selected: ['test-x', 'test-y'] });
  ok(heavyBlocker({ dir: bdir, head: G, repoRoot: brepo }) === null, '…an affected green that ran it does');
  bw(G, 'red', { scope: 'affected', selected: ['test-z'], failed: ['test-z'] });
  try { fs.unlinkSync(path.join(bdir, `${G}.green`)); } catch {}
  ok(heavyBlocker({ dir: bdir, head: G, repoRoot: brepo })?.sha === G, 'an affected RED blocks exactly like a full red');
}

// ── §8d THE XPRA WINDOW FAMILY (lane xpra-window-split, design q-038 step ②, 2026-10-14) ──
// test-desktop-xpra-window (3 207 lines; 1 385 s alone on the hub, 1 481–1 500 s on AIDev) was the desktop batch's FLOOR:
// no lane count moved the batch's wall below it. It is a FAMILY now — heavy parts split by §, each ≤ 8 min measured alone on
// the hub under a private display, on ONE boot (scripts/xpra-window-boot.mjs). Held here: every part is a heavy desktop row
// whose budget is 2× and whose why carries its wall from the checked-in batch table (ci-shard-timings.json `desktop`, ≤ 8 min);
// every part boots through the helper exactly once under its own name and re-implements none of the boot; every § marker of
// the giant is in exactly one part; the giant's name is gone. CONTROLS: each planted fault is named.
console.log('\n§8d the xpra window family — parts ≤ 8 min on one boot, every § in exactly one part');
{
  const C = await import('./ci.mjs');
  const readR = (f) => { try { return fs.readFileSync(path.join(REPO, f), 'utf-8'); } catch { return ''; } };
  const PART_MAX_MS = 8 * 60 * 1000;
  // the giant's § markers at its last sha (051622351): `// ── (n)`, `// ── §n`, `console.log('§n` — (2) never had one
  const GIANT = [1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
  const marks = (t) => new Set([...t.matchAll(/(?:\/\/ ── \(|\/\/ ── §|console\.log\('§)(\d+)\b/g)].map((m) => Number(m[1])));
  const familyFaults = (parts, tm, { helper = '' } = {}) => {
    const out = [];
    if (parts.length < 4) out.push(`only ${parts.length} parts`);
    for (const p of parts) {
      const ms = tm[p.name];
      if (!p.row || p.row.tier !== 'heavy') out.push(`${p.name}: not a heavy row`);
      else if (typeof ms !== 'number') out.push(`${p.name}: no measured time in the batch table`);
      else {
        if (ms > PART_MAX_MS) out.push(`${p.name}: ${Math.round(ms / 1000)} s — over 8 min (split it again)`);
        if (Math.abs(Number(p.row.budgetMs) - 2 * ms) > 1000) out.push(`${p.name}: budgetMs ${p.row.budgetMs} is not 2× its measured ${ms} ms`);
        if (!new RegExp(`\\b${Math.round(ms / 1000)} s\\b`).test(p.row.why || '')) out.push(`${p.name}: its why does not carry its measured ${Math.round(ms / 1000)} s`);
      }
      if (!/^import \{ bootXpraWindow \} from '\.\/xpra-window-boot\.mjs';$/m.test(p.text)) out.push(`${p.name}: does not import the boot helper`);
      const boots = [...p.text.matchAll(/\bbootXpraWindow\(\s*'([^']*)'\s*\)/g)];
      if (boots.length !== 1 || boots[0][1] !== p.name) out.push(`${p.name}: boots ${boots.length}× (${boots.map((b) => b[1]).join(', ')}) — once, under its own name`);
      for (const [re, what] of [[/--remote-debugging-port/, 'launches its own chrome'], [/scratch\('deskxpra-smoke'\)/, 'makes its own main worktree'], [/process\.on\('exit'/, 'tears down by itself']]) if (re.test(p.text)) out.push(`${p.name}: ${what} — the boot is the helper's`);
    }
    const where = new Map();
    for (const p of parts) for (const n of marks(p.text)) where.set(n, [...(where.get(n) || []), p.name]);
    for (const n of GIANT) { const w = where.get(n) || []; if (w.length !== 1) out.push(`§${n} is in ${w.length} parts${w.length ? ' (' + w.join(', ') + ')' : ''}`); }
    for (const n of where.keys()) if (!GIANT.includes(n)) out.push(`§${n} is no § of the giant`);
    if (!/^export async function bootXpraWindow\(/m.test(helper) || !/\bendRootedProcesses\(/.test(helper)) out.push('the helper exports no bootXpraWindow or never ends what its servers started (§57b)');
    return out;
  };
  const table = C.batchTimings(REPO) || {};
  const helper = readR('scripts/xpra-window-boot.mjs');
  const parts = SUITES.filter((s) => /^test-desktop-xpra-window-/.test(s.name)).map((row) => ({ name: row.name, row, text: readR(`scripts/${row.name}.mjs`) }));
  const disk = fs.readdirSync(path.join(REPO, 'scripts')).filter((f) => /^test-desktop-xpra-window-.*\.mjs$/.test(f)).map((f) => f.replace(/\.mjs$/, '')).sort();
  const faults = familyFaults(parts, table, { helper });
  ok(parts.length >= 4 && disk.join() === parts.map((p) => p.name).sort().join() && !faults.length,
    `the family: ${parts.length} heavy parts (${parts.map((p) => `${p.name.replace('test-desktop-xpra-window-', '')} ${Math.round((table[p.name] || 0) / 1000)} s`).join(', ')}), every § of the giant in exactly one, one boot each${faults.length ? ' — ' + faults.join(' | ') : ''}`);
  const longest = Math.max(...parts.map((p) => table[p.name] || 0));
  ok(longest > 60000 && longest <= PART_MAX_MS, `the family's floor: the longest part measured ${Math.round(longest / 1000)} s alone (≤ 480 s)`);
  ok(!SUITES.some((s) => s.name === 'test-desktop-xpra-window') && !fs.existsSync(path.join(REPO, 'scripts', 'test-desktop-xpra-window.mjs')),
    'the giant is gone: no row, no file (a runner would be a test-*.mjs the census must tier — and any tier runs the family twice)');
  ok(parts.every((p) => C.hostOf(p.row, p.text).host === 'desktop'), 'every part is DERIVED desktop from its own code (its ladder check names xpra) — the batch runs all of them');
  // CONTROLS: each planted fault is named
  if (parts.length >= 2) {
    const [a, b] = parts;
    const n0 = [...marks(a.text)][0];
    const dup = familyFaults([a, { ...b, text: b.text + `\n  // ── §${n0} a copy\n` }, ...parts.slice(2)], table, { helper });
    const own = familyFaults([{ ...a, text: a.text + "\nspawn(CHROME, ['--headless=new', '--remote-debugging-port=1']);\n" }, ...parts.slice(1)], table, { helper });
    const two = familyFaults([{ ...a, text: a.text.replace(/^import \{ bootXpraWindow \} from '\.\/xpra-window-boot\.mjs';$/m, '') }, ...parts.slice(1)], table, { helper });
    const over = familyFaults(parts, { ...table, [a.name]: 500000 }, { helper });
    const budget = familyFaults([{ ...a, row: { ...a.row, budgetMs: 3 * table[a.name] } }, ...parts.slice(1)], table, { helper });
    const lost = familyFaults(parts.slice(1), table, { helper });
    const noEnd = familyFaults(parts, table, { helper: helper.replace(/\bendRootedProcesses\(/g, 'endNothing(') });
    ok(dup.some((f) => new RegExp(`§${n0} is in 2 parts`).test(f)) && own.some((f) => /launches its own chrome/.test(f)) && two.some((f) => /does not import the boot helper/.test(f))
      && over.some((f) => /over 8 min/.test(f)) && budget.some((f) => /not 2×/.test(f)) && lost.some((f) => /is in 0 parts/.test(f)) && noEnd.some((f) => /§57b/.test(f)),
      'CONTROLS: a § in two parts, a part launching its own chrome, a part without the helper, a part over 8 min, a budget not 2×, a lost part\'s §§, a helper that ends nothing — each named');
  }
  // EVERY COPY ENDS WITH ITS CONTROL (B-a2fc, 主开发 r15855): a part's control runs a COPY of the hub, and the copy ends by the boot's one
  // checked end. Seven of the ten controls ended the hub ALONE (its handle killed): the device daemon of a copy that had built the device
  // bundle (three of the seven) leads a session of its own and stood until the exit — or past it, for a part ended hard at its budget.
  // Held over every test-desktop-* suite that boots here: a copy has a name, an `await copyEnds(<name>` a start, and no kill of its
  // own; the boot's finish() runs the teardown BEFORE its verdict line, so what it left is a check of the part. What the ends DO is
  // the heavy parts' own (…-close holds the red control)
  {
    const { anchored } = await import('./scratch.mjs');
    const users = SUITES.filter((s) => /^test-desktop-/.test(s.name)).map((s) => ({ name: s.name, text: readR(`scripts/${s.name}.mjs`) })).filter((u) => u.text.includes("from './xpra-window-boot.mjs'"));
    const copiesOf = (u) => {
      const code = u.text.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
      const count = (src) => [...code.matchAll(new RegExp(src, 'g'))].length;
      return { count, starts: count('\\bspawnCopy\\('), named: [...code.matchAll(/\bconst (\w+) = spawnCopy\(/g)].map((m) => m[1]) };
    };
    const copyFaults = (us, boot) => {
      const out = [];
      for (const u of us) {
        const { count, starts, named } = copiesOf(u);
        if (named.length !== starts) out.push(`${u.name}: ${starts - named.length} copy start(s) without a name`);
        for (const n of new Set(named)) {
          const s = named.filter((x) => x === n).length, e = count(`\\bawait copyEnds\\(${n}\\b`);
          if (e < s) out.push(`${u.name}: ${n} starts ${s}×, copyEnds ends it ${e}×`);
          if (count(`\\b${n}\\.kill\\(`)) out.push(`${u.name}: ${n} — its hub is killed alone`);
        }
      }
      const fin = (/^ {2}const finish = \(\) => \{\n[\s\S]*?^ {2}\};/m.exec(boot) || [''])[0], ends = fin.indexOf('\n    cleanup();\n'), says = fin.indexOf('console.log(failed ?');
      if (ends < 0 || says < 0 || ends > says) out.push('the boot: finish() does not run its teardown before the verdict line');
      return out;
    };
    const now = copyFaults(users, helper), copies = users.reduce((n, u) => n + copiesOf(u).starts, 0);
    ok(users.length >= 7 && copies >= 10 && !now.length, `every copy ends with its control: ${copies} hub copies in ${users.length} suites on this boot, each by the boot's checked end, and a part's teardown stands before its verdict${now.length ? ' — ' + now.join(' | ') : ''}`);
    const U = users.find((u) => u.name === 'test-desktop-xpra-window-seamless') || { name: 'none', text: '' }, rest = users.filter((u) => u !== U);
    const alone = copyFaults([...rest, { ...U, text: anchored(U.text, '      await copyEnds(sm);\n', "      try { sm.kill('SIGKILL'); } catch {}\n", 'the hub killed alone') }], helper);
    const bare = copyFaults([...rest, { ...U, text: anchored(U.text, 'const sm = spawnCopy(', 'spawnCopy(', 'a copy without a name') }], helper);
    const late = copyFaults(users, anchored(helper, '\n    cleanup();\n    for (const t', '\n    for (const t', 'no teardown before the verdict'));
    ok(alone.length === 2 && /sm starts 1×, copyEnds ends it 0×/.test(alone[0]) && /sm — its hub is killed alone/.test(alone[1]) && bare.length === 1 && /1 copy start\(s\) without a name/.test(bare[0]) && late.length === 1 && /finish\(\) does not run its teardown/.test(late[0]),
      `CONTROLS: a copy's hub killed alone, a copy without a name, a verdict line before the teardown — each named, and nothing else (${[...alone, ...bare, ...late].join(' | ')})`);
  }
}

// ── §8e THE FAST TIER LISTS EVERY RED WITH --keep-going (B-6e71) ──
// The 2026-11-06 .382 cut: the fast tier stopped at one standing red (a date fixture) and three lane reds behind it were
// never reached — a re-cut each. runFastLanes is fastGate's loop; driven here over PLANTED suites through the REAL
// runSuiteAsync (real children, two lanes + the serial lane). A slow row waits on a FILE, never a clock: keep-going
// releases it when the first red is seen (it must finish, not be killed); fail-fast never releases it (it is SIGTERMed).
// The control is a patched copy of ci.mjs without the keep-going branch: its keep-going run lists ONE red.
console.log('\n§8e the fast tier lists every red with --keep-going (B-6e71)');
{
  const ci = await import('./ci.mjs');
  const root = mktmp('keepgoing');
  fs.mkdirSync(path.join(root, 'scripts'), { recursive: true });
  const plant = (name, body) => fs.writeFileSync(path.join(root, 'scripts', name + '.mjs'), body);
  const release = path.join(root, 'release'); // ONE path (the runner's env is fixed at its import): each drive starts without it
  plant('test-kg-slow', `import fs from 'node:fs';\nconst t = setInterval(() => { if (fs.existsSync(${JSON.stringify(release)})) { clearInterval(t); console.log('ALL PASS (1)'); } }, 20);\n`);
  for (const n of ['test-kg-red1', 'test-kg-red2']) plant(n, `console.log('  ✗ planted ${n}');\nconsole.log('1 FAILED');\nprocess.exit(1);\n`);
  for (const n of ['test-kg-green1', 'test-kg-green2', 'test-kg-last']) plant(n, `console.log('ALL PASS (1)');\n`);
  const row = (name) => ({ name, tier: 'fast', budgetMs: 8000 });
  const plan = () => ({ parallel: ['test-kg-slow', 'test-kg-red1', 'test-kg-green1', 'test-kg-red2', 'test-kg-green2'].map(row), serial: [row('test-kg-last')] });
  const drive = async (M, tag, keepGoing) => {
    const failDir = path.join(root, `fail-${tag}`), rows = [], said = [], inflight = new Set();
    fs.rmSync(release, { force: true });
    const res = await M.runFastLanes(plan(), {
      lanes: 2, keepGoing, inflight, failDir, sha: 'kee9601e0000', log: (l) => said.push(l), refusal: () => 'the retry is §8f\'s (B-3f38)',
      run: (s, { lane }) => M.runSuiteAsync(s, { root, sha: 'kee9601e0000', lane, inflight }),
      after: async (r) => { rows.push(r.lines.join('\n')); if (keepGoing && /✗ test-kg-red1 FAILED/.test(r.lines[0])) fs.writeFileSync(release, '1'); },
    });
    return { ...res, rows, said, fails: fs.existsSync(failDir) ? fs.readdirSync(failDir).sort() : [] };
  };
  const kg = await drive(ci, 'kg', true);
  const names = (xs) => xs.map((t) => t.name).sort().join(',');
  ok(kg.reds.slice().sort().join(',') === 'test-kg-red1,test-kg-red2' && !kg.stoppedBy,
    `--keep-going: BOTH planted reds are listed by name (${kg.reds.join(', ')}), nothing stopped the tier`);
  ok(names(kg.timings) === 'test-kg-green1,test-kg-green2,test-kg-last,test-kg-slow' && !kg.rows.some((l) => /stopped \[lane/.test(l)) && !kg.said.some((l) => /\[ci\] stopping:/.test(l)),
    `…every green row ran — the slow one in flight at the first red FINISHED (not SIGTERMed), and the serial lane ran (${names(kg.timings)})`);
  ok(kg.fails.join(',') === 'kee9601e.test-kg-red1.1.log,kee9601e.test-kg-red2.1.log',
    `…and each red keeps its whole output in the fail-log dir (${kg.fails.join(', ')})`);
  const ff = await drive(ci, 'ff', false);
  ok(ff.reds.join(',') === 'test-kg-red1' && ff.stoppedBy === 'test-kg-red1' && ff.rows.some((l) => /test-kg-slow stopped \[lane 1\] — test-kg-red1 is red/.test(l))
    && !ff.rows.some((l) => /test-kg-red2|test-kg-last/.test(l)) && ff.said.some((l) => /\[ci\] stopping: test-kg-red1 is red — 1 suite\(s\) in flight/.test(l)),
    'FAIL-FAST stays the default of a bare run: the first red SIGTERMs the slow row («stopped», not judged), red2 and the serial lane never start');
  // the CONTROL: ci.mjs without the keep-going branch — the same keep-going run lists one red and stops
  const M = mutantCopies('ci-keepgoing', REPO);
  const src = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8'), CUT = '      if (!keepGoing && !stoppedBy) {\n';
  const mut = await import(pathToFileURL(M.write('scripts/ci.mjs', src.replace(CUT, '      if (!stoppedBy) {\n'), 'no-keep-going', { esm: true })).href);
  const kgMut = src.includes(CUT) ? await drive(mut, 'mut', true) : null;
  ok(!!kgMut && kgMut.reds.length === 1 && kgMut.stoppedBy === 'test-kg-red1',
    `CONTROL: a copy of ci.mjs without the keep-going branch lists ONE red under --keep-going (${kgMut ? kgMut.reds.join(', ') : 'the cut line is gone'}) — the legs above are red without the change`);
  // the flag reaches the tier: ci.mjs knows it (an unknown flag runs nothing) and main() hands it to fastGate
  const cli = (flag) => spawnSync(process.execPath, [path.join(REPO, 'scripts', 'ci.mjs'), flag, '--help'], { encoding: 'utf-8', env: { ...GIT_ENV, VS_NO_REAL_CLI: '1' }, timeout: 60000 });
  const known = cli('--keep-going'), typo = cli('--keep-goin');
  ok(known.status === 2 && !/does not know --keep-going/.test(known.stderr) && /--keep-going: every red listed/.test(known.stderr) && typo.status === 2 && /does not know --keep-goin /.test(typo.stderr),
    'ci.mjs KNOWS --keep-going (the usage says it; a typo of it is refused by name and runs nothing)');
  ok(/\n {2}fastGate\(\{ sha: str\('sha'\), isolate: !!arg\('isolate'\), keepGoing: !!arg\('keep-going'\), part \}\)/.test(src),   // B-7353: --fast-part's part rides the same call
    'WIRING: main() hands --keep-going to fastGate (and fastGate to runFastLanes — test-ci-gate §2i pins that line)');
  // B-d24c (3)'s follow-up (the coordinator's as-if-must): a keep-going part WITH a red still exits 1 — fastClosing is fastGate's
  // one closing road (a later edit gating that return on the flag would turn a red into a green); on the hosted runner ONE
  // `::error` line names every red on the run page, and only there
  const { fastClosing } = ci;
  const kgR = fastClosing({ reds: ['test-kg-red1', 'test-kg-red2'], keepGoing: true, ran: 6, hangDir: '/x', part: { i: 1, n: 2 }, env: { GITHUB_ACTIONS: 'true' } });
  const ffR = fastClosing({ reds: ['test-kg-red1'], keepGoing: false, ran: 6, hangDir: '/x', env: {} });
  const kgBox = fastClosing({ reds: ['test-kg-red1'], keepGoing: true, ran: 6, hangDir: '/x', env: {} });
  const kgG = fastClosing({ reds: [], flaky: ['test-kg-green1'], keepGoing: true, ran: 6, hangDir: '/x', env: { GITHUB_ACTIONS: 'true' } });
  const annOf = (r) => r.out.filter(([, l]) => l.startsWith('::error')).map(([, l]) => l);
  ok(kgR.code === 1 && ffR.code === 1 && kgBox.code === 1 && kgG.code === null && kgR.out.some(([w, l]) => w === 'err' && /--keep-going: 2 red of 6 suites that ran — test-kg-red1, test-kg-red2/.test(l)),
    'a planted red is EXIT 1 with --keep-going (on the runner and on a box) AND without — a part that ran to its end is never a green; no red, no exit code from the closing');
  ok(annOf(kgR).length === 1 && annOf(kgR)[0] === '::error title=fast 1/2::2 red: test-kg-red1, test-kg-red2' && !annOf(ffR).length && !annOf(kgBox).length && !annOf(kgG).length,
    'on the hosted runner ONE ::error line names every red on the run page (GITHUB_ACTIONS only; none on a box, none for a green)', annOf(kgR));
  // THE WIRING, from the lanes' end to the process's exit code (the adversarial read: the closing's three lines alone let an early
  // `return 0` before them, a dropped `env`/`part`, or main()'s `.then` swallowing a part's 1 stay green): fastGate hands EVERY
  // fact to fastClosing, nothing returns between the lanes' end and it, its 1 is returned, and main() exits with fastGate's code
  const wiredClosing = (x) => {
    const a = x.indexOf('} = await runFastLanes(plan, {'), b = x.indexOf('const closing = fastClosing(', a);
    return a > 0 && b > a && !/\breturn\b/.test(x.slice(a, b))
      && /\n\s*const closing = fastClosing\(\{ only, reds, stopped, flaky, skippedLegs, keepGoing, ran: fast\.length - absent\.length - skippedByName\.length, hangDir, part, env: process\.env, gap: gapW\.tail \}\);\n\s*for \(const \[w, l\] of closing\.out\) \(w === 'err' \? console\.error : console\.log\)\(l\);\n\s*if \(closing\.code === 1\) return 1;\n\s*if \(closing\.code === 4\) return 4;/.test(x) && /\n\s*const \{ reds, stopped, flaky, [^\n]*\} = await runFastLanes\(plan, \{\n/.test(x)
      // r16435: the build and the secret scan are asked for a stop from outside BEFORE their red line — its 4 is returned
      && /\n\s*const built = runBuild\(\{ cwd: runRoot \}\);\n\s*if \(!built\.ok && await stepStopped\('the build', built, \{ only, gap: gapW\.tail \}\)\) return 4;\n\s*if \(!built\.ok\) \{ [^\n]*build FAILED/.test(x)
      && /\n\s*const scanned = runSecretScan\(\{ cwd: runRoot, sha \}\);\n\s*if \(!scanned\.ok && await stepStopped\('the secret scan', scanned, \{ only, gap: gapW\.tail \}\)\) return 4;\n\s*if \(!scanned\.ok\) \{ [^\n]*secret-scan RED/.test(x)
      && (x.match(/\n {2}const cut = killedFromOutside\(r\);[^\n]*\n {2}log\(`\\n\$\{cut \? '⊘ [^\n]* STOPPED — no verdict' : '✗ [^\n]*\n/g) || []).length === 2 && (x.match(/return \{ ok: false, ms, killedFromOutside: cut \};/g) || []).length === 2
      && /\n {2}fastGate\(\{ sha: str\('sha'\), isolate: !!arg\('isolate'\), keepGoing: !!arg\('keep-going'\), part \}\)\n\s*\.then\(\(code\) => exitFlushed\(code\), /.test(x);
  };
  const heavyNames = (x) => /\n\s*if \(abandoned\(\)\) \{ if \(r\.killedFromOutside\) stoppedHere\.push\(stoppedName\(s\.name, r\)\); else untried\.push\(s\.name\); \}[^\n]*\n\s*abandonedWhy = abandoned\(\);\n\s*if \(abandonedWhy\) \{ [^\n]* break; \}\n/.test(x) && /\n\s*if \(heldNow && heldNow\.waitedMs && abandoned\(\)\) untried\.push\(s\.name\);[^\n]*\n\s*if \(heldNow && heldNow\.waitedMs\) \{ abandonedWhy = abandoned\(\);/.test(x)
    && x.includes('} else if ((stoppedHere.length || failed.length || untried.length) && process.env.GITHUB_ACTIONS) {') && x.includes('for (const a of [firstTryAnnotation(jobName, flaky), heavyRedAnnotation(jobName, failed), untriedAnnotation(jobName, untried), stoppedAnnotation(jobName, stoppedHere)]) if (a) console.log(a);')
    && x.includes("${untried.length ? ` — red on a first try, not tried again: ${untried.join(', ')}` : ''}");
  ok(heavyNames(src) && !heavyNames(src.replace('else untried.push(s.name); }', '}')) && !heavyNames(src.replace('(stoppedHere.length || failed.length || untried.length)', '(stoppedHere.length)')),
    'r16435 WIRING, the slow tier: where a stop breaks a lane, a suite the signal ended and a suite that ended red by itself each keep their name, in the closing and in the hosted job\'s lines — CONTROL: a break that names nothing, and a shard silent when only a red stood, are refused');
  ok(wiredClosing(src), 'WIRING: fastGate hands every fact to fastClosing (env, part and an isolated run\'s gap included), nothing returns between the lanes\' end and it, its 1 is returned, and main() exits with fastGate\'s code');
  // CONTROLS of the wiring pin — each mutant's anchor fails BY NAME when it is not in the source, and each mutant is refused
  const wiringMutants = [
    ['the exit on the flag', 'if (closing.code === 1) return 1;', 'if (closing.code === 1 && !keepGoing) return 1;'],
    ['an early return before the closing', '    const closing = fastClosing(', '    if (keepGoing) return 0;\n    const closing = fastClosing('],
    ['the annotation\'s env dropped', 'hangDir, part, env: process.env, gap: gapW.tail });', 'hangDir, part, env: {}, gap: gapW.tail });'],
    ['the part dropped', 'hangDir, part, env: process.env, gap: gapW.tail });', 'hangDir, part: null, env: process.env, gap: gapW.tail });'],
    ['the isolated run\'s gap dropped from the RED line (主开发 r3758 hold 2)', 'hangDir, part, env: process.env, gap: gapW.tail });', 'hangDir, part, env: process.env });'],
    ['the skipped legs dropped (B-4829 meets the closing here)', 'fastClosing({ only, reds, stopped, flaky, skippedLegs, keepGoing,', 'fastClosing({ only, reds, stopped, flaky, keepGoing,'],   // U1a: the call carries the named set first
    ['the stopped suites dropped (r16435: a stop would end as a green)', 'fastClosing({ only, reds, stopped, flaky, skippedLegs, keepGoing,', 'fastClosing({ only, reds, flaky, skippedLegs, keepGoing,'],
    ['a stop\'s 4 read as a pass (r16435)', 'if (closing.code === 4) return 4;', 'if (closing.code === 4) return 0;'],
    ['a stopped build told as a red (r16435)', "    if (!built.ok && await stepStopped('the build', built, { only, gap: gapW.tail })) return 4;\n", ''],
    ['a stopped secret scan told as a red (r16435)', "await stepStopped('the secret scan', scanned,", "await stepStopped('the secret scan', null,"],
    ['main() swallowing a part\'s 1', "part })\n    .then((code) => exitFlushed(code), ", "part })\n    .then((code) => exitFlushed(part ? 0 : code), "],
  ];
  for (const [what, from, to] of wiringMutants) {
    const there = src.split(from).length - 1 === 1;
    ok(there, `WIRING control «${what}»: its anchor is in scripts/ci.mjs once`, there ? undefined : 'the anchor of the control «' + what + '» is not in the source');
    ok(there && !wiredClosing(src.replace(from, to)), `WIRING control «${what}»: the mutant is refused by the pin`);
  }
  // B-6e71 (the hook now runs every fast call with --keep-going): A RUN WITH A RED NEVER WRITES THE GREEN MARKER the hook
  // trusts — the marker is called at ONE place in the whole file, inside fastGate, AFTER the closing's `return 1`; a run with a
  // red (keep-going or not) returns before it. The control writes it before the closing and is refused by name
  const markerAfterRed = (x) => {
    const g = x.slice(x.indexOf('async function fastGate('), x.indexOf('function writeGreenMarker('));
    const calls = (t) => (t.match(/(?<!function )\bwriteGreenMarker\(/g) || []).length;   // a CALL — never the definition's own name (U2 L4: it takes the run's records)
    const ret = g.indexOf('if (closing.code === 1) return 1;'), at = g.search(/(?<!function )\bwriteGreenMarker\(/);
    const ret4 = g.indexOf('if (closing.code === 4) return 4;');   // r16435: nor does a run with a suite stopped from outside
    return ret > 0 && at > ret && ret4 > ret && at > ret4 && calls(x) === 1 && calls(g) === 1 && (x.match(/'ci-green'/g) || []).length === 1;   // and the file is written by ONE literal
  };
  ok(markerAfterRed(src), 'B-6e71: the green marker is written at ONE place, inside fastGate, after `if (closing.code === 1) return 1;` and the stop\'s `return 4` — a run with a red, or with a suite stopped from outside, never reaches it');
  const earlyMark = src.replace('    const closing = fastClosing(', '    writeGreenMarker();\n    const closing = fastClosing(');
  ok(earlyMark !== src && !markerAfterRed(earlyMark), 'B-6e71 CONTROL: a copy that writes the marker before the closing is refused by the pin');
  // the annotation's message escapes %, CR and LF (GitHub's workflow-command rule); control: the unescaped line is not what it prints
  const escR = fastClosing({ reds: ['a%b\nc\rd'], env: { GITHUB_ACTIONS: 'true' } });
  ok(annOf(escR).length === 1 && annOf(escR)[0] === '::error title=fast::1 red: a%25b%0Ac%0Dd',
    'the ::error message escapes % → %25, LF → %0A, CR → %0D (a name can never break the workflow command)', annOf(escR));
}

// ── §8f A RED FAST SUITE IS RUN ONCE MORE, AND THE RETRY IS COUNTED (B-3f38) ──
// int361 2026-11-07: three load-sensitive fast legs reddened three master runs in a row, each green on a manual rerun;
// the heavy tier retries once and keeps a ledger, the fast tier stopped at the first red. Planted suites through the REAL
// runSuiteAsync: a flake (red on its first try only — a marker FILE, never a clock), a suite red on both tries, a red
// test-chat-e2e (the one real turn: never retried), a green. The control is a copy of ci.mjs whose retry is cut.
console.log('\n§8f a red fast suite runs once more — green again is FLAKY and counted, red again is red (B-3f38)');
{
  const ci = await import('./ci.mjs');
  const root = mktmp('fastretry');
  fs.mkdirSync(path.join(root, 'scripts'), { recursive: true });
  const plant = (name, body) => fs.writeFileSync(path.join(root, 'scripts', name + '.mjs'), body);
  const once = path.join(root, 'flake-seen');
  plant('test-rr-flaky', `import fs from 'node:fs';\nif (!fs.existsSync(${JSON.stringify(once)})) { fs.writeFileSync(${JSON.stringify(once)}, '1'); console.log('  ✗ planted flake (first try)'); console.log('1 FAILED'); process.exit(1); }\nconsole.log('ALL PASS (1)');\n`);
  plant('test-rr-red', `console.log('  ✗ planted red (every try)');\nconsole.log('1 FAILED');\nprocess.exit(1);\n`);
  plant('test-chat-e2e', `console.log('  ✗ planted real-turn red');\nconsole.log('1 FAILED');\nprocess.exit(1);\n`);
  plant('test-rr-green', `console.log('ALL PASS (1)');\n`);
  // batch 24's reader: THE STOP LANDING DURING A RETRY, placed by FILES — cut-a is red on its first try and its retry then waits for
  // ever; cut-b's first try waits until cut-a's retry has started, then both its tries are red: fail-fast stops on cut-b while
  // cut-a's retry is in flight (SIGTERMed — «stopped», judged by nobody) and cut-a is still NAMED red
  const cutFirst = path.join(root, 'cut-a-first'), cutRetrying = path.join(root, 'cut-a-retrying'), cutBFirst = path.join(root, 'cut-b-first');
  plant('test-rr-cut-a', `import fs from 'node:fs';\nif (!fs.existsSync(${JSON.stringify(cutFirst)})) { fs.writeFileSync(${JSON.stringify(cutFirst)}, '1'); console.log('  ✗ planted cut-a (first try)'); console.log('1 FAILED'); process.exit(1); }\nfs.writeFileSync(${JSON.stringify(cutRetrying)}, '1');\nsetInterval(() => { }, 1000);\nsetTimeout(() => process.exit(1), 30000);\n`); // (its own bound: never an orphan past 30 s)
  plant('test-rr-cut-b', `import fs from 'node:fs';\nconst red = (w) => { console.log('  ✗ planted cut-b (' + w + ')'); console.log('1 FAILED'); process.exit(1); };\nif (fs.existsSync(${JSON.stringify(cutBFirst)})) red('retry');\nfs.writeFileSync(${JSON.stringify(cutBFirst)}, '1');\nconst t = setInterval(() => { if (fs.existsSync(${JSON.stringify(cutRetrying)})) { clearInterval(t); red('first try'); } }, 10);\n`);
  const row = (name) => ({ name, tier: 'fast', budgetMs: 60000 }); // (80 % of it — the retry's own budget rule — is far past any planted try)
  const drive = async (M, tag, { keepGoing = true, names = ['test-rr-flaky', 'test-rr-red', 'test-chat-e2e', 'test-rr-green'], lanes = 1 } = {}) => {
    const failDir = path.join(root, `fail-${tag}`), ledger = path.join(root, `ledger-${tag}`, 'reruns.jsonl'), said = [], rows = [], inflight = new Set(), runs = [];
    for (const f of [once, cutFirst, cutRetrying, cutBFirst]) fs.rmSync(f, { force: true });
    const res = await M.runFastLanes({ parallel: names.map(row), serial: [] }, {
      lanes, keepGoing, inflight, failDir, ledger, sha: 'f1a4e3f38000', log: (l) => said.push(l),
      run: (s, { lane, attempt = 1 }) => { runs.push(`${s.name}#${attempt}`); return M.runSuiteAsync(s, { root, sha: 'f1a4e3f38000', lane, inflight }); },
      after: async (r) => { rows.push(r.lines.join('\n')); },
    });
    let lines = []; try { lines = fs.readFileSync(ledger, 'utf-8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { }
    return { ...res, said, rows, runs, lines, fails: fs.existsSync(failDir) ? fs.readdirSync(failDir).sort() : [] };
  };
  const a = await drive(ci, 'kg');
  ok(a.flaky.join(',') === 'test-rr-flaky' && a.reds.slice().sort().join(',') === 'test-chat-e2e,test-rr-red' && a.timings.some((t) => t.name === 'test-rr-flaky'),
    `the flake is FLAKY (green on its retry, counted, not red); the suite red twice is red (flaky: ${a.flaky.join(', ')} · red: ${a.reds.join(', ')})`);
  ok(a.runs.join(' ') === 'test-rr-flaky#1 test-rr-flaky#2 test-rr-red#1 test-rr-red#2 test-chat-e2e#1 test-rr-green#1'
    && a.said.some((l) => /^ {2}· test-chat-e2e is not retried — the one real turn: a retry would bill a second one/.test(l)),
    `ONE retry each, on its lane — never the real turn (test-chat-e2e: not retried, said why) (${a.runs.join(' ')})`);
  const L = Object.fromEntries(a.lines.map((x) => [x.suite, x]));
  ok(a.lines.length === 2 && L['test-rr-flaky']?.again.ok === true && L['test-rr-red']?.again.ok === false && L['test-rr-flaky'].sha === 'f1a4e3f38000' && L['test-rr-flaky'].lane === '1'
    && /planted flake \(first try\)/.test(L['test-rr-flaky'].first.tail[0] || '') && Array.isArray(L['test-rr-red'].again.load) && !L['test-chat-e2e'],
    `the ledger: ONE line per retried red — the suite, the sha, its lane, the first try's ✗ line, both loads, the second outcome (${a.lines.map((x) => `${x.suite} → ${x.again.ok ? 'green' : 'red'}`).join(' · ')})`);
  ok(a.said.some((l) => /^ {2}\[ci\] RERUN LEDGER test-rr-flaky: red \(load [\d.]+→[\d.]+\) → GREEN — FLAKY, counted \(load [\d.]+→[\d.]+\) — \S+reruns\.jsonl$/.test(l)) && a.said.some((l) => /^ {2}\[ci\] RERUN LEDGER test-rr-red: red .* → red again /.test(l)),
    '…said on the log in the heavy tier\'s words (rerunSaid — the ledger line of both tiers is ONE shape, rerunRecord)');
  ok(a.fails.join(',') === 'f1a4e3f3.test-chat-e2e.1.log,f1a4e3f3.test-rr-flaky.1.log,f1a4e3f3.test-rr-red.1.log,f1a4e3f3.test-rr-red.2.log',
    `every red try keeps its whole output, the try in its name (${a.fails.join(', ')})`);
  const ff = await drive(ci, 'ff', { keepGoing: false, names: ['test-rr-flaky', 'test-rr-green'] });
  ok(!ff.reds.length && !ff.stoppedBy && ff.flaky.join(',') === 'test-rr-flaky' && ff.timings.map((x) => x.name).join(',') === 'test-rr-flaky,test-rr-green',
    'FAIL-FAST: a flake no longer stops the tier — it is retried, counted, and the next row runs');
  const cut = await drive(ci, 'cut', { keepGoing: false, names: ['test-rr-cut-a', 'test-rr-cut-b'], lanes: 2 });
  const Lc = Object.fromEntries(cut.lines.map((x) => [x.suite, x]));
  ok(cut.stoppedBy === 'test-rr-cut-b' && cut.reds.join(',') === 'test-rr-cut-b,test-rr-cut-a' && cut.runs.slice().sort().join(' ') === 'test-rr-cut-a#1 test-rr-cut-a#2 test-rr-cut-b#1 test-rr-cut-b#2'
    && cut.rows.some((l) => /test-rr-cut-a stopped \[lane 1\] — test-rr-cut-b is red/.test(l)) && cut.said.some((l) => /^ {2}· test-rr-cut-a: red on its first try; its retry was stopped — test-rr-cut-b is red$/.test(l))
    && Lc['test-rr-cut-b']?.again.ok === false && !Lc['test-rr-cut-a'],
    `FAIL-FAST, a stop during a retry (batch 24's reader): cut-b, red on both tries, stops the tier while cut-a's retry runs — that retry is «stopped» and judged by nobody, cut-a stays NAMED red (${cut.reds.join(', ')}); the ledger has cut-b's line only`);
  {   // …and its CONTROL: the cut2 branch that only breaks (the batch-24 tip) drops cut-a from the reds
    const src24 = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8'), NAMED = "        if (cut2) { reds.push(s.name); log(`  · ${s.name}: red on its first try; its retry was stopped — ${cut2} is red`); break; }\n";
    const M24 = src24.includes(NAMED) ? await import(pathToFileURL(mutantCopies('ci-cut2', REPO).write('scripts/ci.mjs', src24.replace(NAMED, '        if (cut2) break;\n'), 'cut2-drop', { esm: true })).href) : null;
    const cut0 = M24 ? await drive(M24, 'cut0', { keepGoing: false, names: ['test-rr-cut-a', 'test-rr-cut-b'], lanes: 2 }) : null;
    ok(!!cut0 && cut0.stoppedBy === 'test-rr-cut-b' && cut0.reds.join(',') === 'test-rr-cut-b', `CONTROL: the cut2 branch that only breaks names ONE red (${cut0 ? cut0.reds.join(', ') : 'the anchor is gone'}) — the leg above is red without the cure`);
  }
  ok(ci.fastRetryRefusal({ name: 'test-x', budgetMs: 10000 }, { status: 1, ms: 8500, lines: ['', '  ✗ a leg', ''] }).includes('of its 10 s budget')
    && ci.fastRetryRefusal({ name: 'test-x', budgetMs: 10000 }, { status: 1, ms: 500, lines: ['', '  ✗ TIMEOUT (3 s) — a short bound inside a leg', ''] }) === '',
    'a red that ran > 80 % of its budget is not retried (batch 24\'s reader); a quick red is — a short «✗ TIMEOUT» inside a leg included (the load-sensitive leg the retry exists for)');
  ok(ci.fastRetryRefusal({ name: 'test-x' }, { killedFromOutside: true }).includes('did not send') && ci.fastRetryRefusal({ name: 'test-x' }, { error: { code: 'ETIMEDOUT' } }).includes('hung') && ci.fastRetryRefusal({ name: 'test-x' }, { status: 1, hangReport: '/x/f1a4e3f3.test-x.1.hang.json' }).includes('own watchdog') && ci.fastRetryRefusal({ name: 'test-x' }, { status: 1 }) === ''
    && ci.FAST_NO_RETRY.every((r) => SUITES.some((s) => s.name === r.name && s.tier === 'fast') && r.why.length > 20),
    'fastRetryRefusal: a suite killed from outside (the run is being torn down) or hung — to its budget or to its own watchdog (a hang report kept) — is not retried; a plain red is; every FAST_NO_RETRY row names a fast suite and why');
  // the CONTROL: ci.mjs with the retry cut — the flake is RED and nothing is counted
  const M = mutantCopies('ci-fastretry', REPO);
  const src = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8'), CUT = "      const no = stoppedBy ? `${stoppedBy} is red — the tier is stopping` : refusal(s, r);\n";
  const mut = src.includes(CUT) ? await import(pathToFileURL(M.write('scripts/ci.mjs', src.replace(CUT, "      const no = 'the retry cut (the control)';\n"), 'no-retry', { esm: true })).href) : null;
  const b = mut ? await drive(mut, 'mut') : null;
  ok(!!b && b.reds.includes('test-rr-flaky') && !b.flaky.length && !b.lines.length,
    `CONTROL: a copy of ci.mjs without the retry calls the flake RED and counts nothing (${b ? b.reds.join(', ') : 'the cut line is gone'}) — the legs above are red without the change`);
  ok(/ledger: path\.join\(repo, \.\.\.FAST_RERUNS\.split\('\/'\)\)/.test(src) && ci.FAST_RERUNS === 'data/ci-fast/reruns.jsonl' && /hang: \{ dir: hangDir, attempt \} \}\)/.test(src)
    && /const line = rerunRecord\(\{ sha, suite: s\.name, lane, first, again, held: heldNow \}\);/.test(src),
    'WIRING: fastGate keeps its ledger in data/ci-fast/reruns.jsonl, a retry\'s hang report is named by its try, and the heavy tier writes the same rerunRecord');
}
// ── §8g A VERSION BUMP IS NO DEPENDENCY CHANGE · EVERY SELECTION SAYS ITS ONE RULE (主开发 2026-11-17, the owner's «开发和测试太慢») ──
console.log('\n§8g a version-only bump is no global input; --rules names the one rule behind each selection');
{
  const { affectedSuites, versionOnlyChange, rulesReport } = await import('./ci.mjs');
  // ONE commit per state (a git spawn per file cost ~2 s here)
  const state = (repo, files, msg) => { for (const [f, body] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(repo, f)), { recursive: true }); fs.writeFileSync(path.join(repo, f), body); } git(repo, ['add', '-f', ...Object.keys(files)]); git(repo, ['commit', '-q', '-m', msg]); return git(repo, ['rev-parse', 'HEAD']); };
  const pj = (o = {}) => JSON.stringify({ name: 'x', version: '1.0.0', dependencies: { a: '1.0.0' }, scripts: { build: 'b' }, engines: { node: '>=22' }, ...o }, null, 2) + '\n';
  const lk = (v, dep = '1.0.0') => JSON.stringify({ name: 'x', version: v, lockfileVersion: 3, packages: { '': { name: 'x', version: v, dependencies: { a: dep } }, 'node_modules/a': { version: dep } } }, null, 2) + '\n';
  ok(versionOnlyChange('package.json', pj(), pj({ version: '1.0.1' })) && versionOnlyChange('package-lock.json', lk('1.0.0'), lk('1.0.1')),
    'PURE: a diff that moves only package.json\'s version — or the lock\'s two mirrored version lines — is version-only');
  ok(!versionOnlyChange('package.json', pj(), pj({ version: '1.0.1', dependencies: { a: '1.0.1' } })) && !versionOnlyChange('package.json', pj(), pj({ scripts: { build: 'c' } })) && !versionOnlyChange('package.json', pj(), pj({ engines: { node: '>=24' } }))
    && !versionOnlyChange('package-lock.json', lk('1.0.0'), lk('1.0.1', '1.0.1')) && !versionOnlyChange('package.json', pj(), '{ not json'),
    'PURE CONTROLS: a dependency, a script or an engine moved with the version, a lock whose dependency moved, a text that is not JSON — never version-only');
  // A REAL RANGE: the bump alone selects only the suite that DECLARES reads: package.json — never one whose product module loads it
  const vrepo = makeRepo('version');
  const v0 = state(vrepo, { 'src/a.js': "const v = require('../package.json').version;\nmodule.exports = v;\n", 'scripts/test-a.mjs': "import a from '../src/a.js';\nconsole.log(a);\n", 'scripts/test-b.mjs': "console.log('b');\n", 'package-lock.json': lk('1.0.0'), 'package.json': pj() }, 'the tree: a reads the version, test-a loads it');
  const v1 = state(vrepo, { 'package-lock.json': lk('1.0.1'), 'package.json': pj({ version: '1.0.1' }) }, 'the bump: package.json and its lock, the version only');
  const VS = [{ name: 'test-a' }, { name: 'test-b' }, { name: 'test-reads', reads: ['package.json'] }];
  const bump = affectedSuites({ range: `${v0}..${v1}`, suites: VS, root: vrepo });
  ok(bump.selected.map((s) => s.name).join() === 'test-reads' && bump.ruleOf.get('test-reads').rule === 'reads' && bump.ruleOf.get('test-reads').file === 'package.json',
    `a version-only bump of package.json AND its lock selects ONLY the suite that declares reads: package.json — not test-a, whose product module loads it (${bump.selected.map((s) => s.name).join() || 'nothing'})`);
  const v2 = state(vrepo, { 'package.json': pj({ version: '1.0.2', dependencies: { a: '2.0.0' } }) }, 'a dependency bump with the version');
  const dep = affectedSuites({ range: `${v1}..${v2}`, suites: VS, root: vrepo });
  ok(dep.selected.length === 3 && [...dep.ruleOf.values()].every((r) => r.rule === 'global' && r.file === 'package.json'), 'RED CONTROL: a dependency bump (with the version) still selects the WHOLE tier — every suite by the global rule');
  ok(affectedSuites({ range: v1, suites: VS, root: vrepo }).selected.length === 3, 'a lone-sha range has no single base to diff against: the global rule stands');
  // --rules: ONE rule per selected suite — own · closure · names · boot · reads · always (and global above)
  const rrepo = makeRepo('rules');
  const r0 = state(rrepo, { 'src/a.js': 'module.exports = 1;\n', 'src/b.js': 'module.exports = 2;\n', 'src/c.js': 'module.exports = 3;\n', 'scripts/test-closure.mjs': "import a from '../src/a.js';\nconsole.log(a);\n",
    'scripts/test-names.mjs': "const f = 'src/b.js';\nconsole.log(f);\n", 'scripts/test-boot.mjs': "const s = 'server.js';\nconsole.log(s);\n", 'scripts/test-own.mjs': "console.log(1);\n", 'scripts/test-reads.mjs': "console.log(1);\n" }, 'the suites');
  const r1 = state(rrepo, { 'src/a.js': 'module.exports = 11;\n', 'src/b.js': 'module.exports = 22;\n', 'src/c.js': 'module.exports = 33;\n', 'scripts/test-own.mjs': "console.log(2);\n" }, 'a, b, c and test-own move');
  const RS = [{ name: 'test-closure' }, { name: 'test-names' }, { name: 'test-boot' }, { name: 'test-own' }, { name: 'test-reads', reads: ['src/c.js'] }, { name: 'test-al', always: true }];
  const ru = affectedSuites({ range: `${r0}..${r1}`, suites: RS, root: rrepo, reach: false });
  const said = RS.map((s) => `${s.name}=${(ru.ruleOf.get(s.name) || {}).rule}`).join(' ');
  ok(said === 'test-closure=closure test-names=names test-boot=boot test-own=own test-reads=reads test-al=always' && ru.ruleOf.get('test-closure').file === 'src/a.js',
    `every selected suite carries the ONE rule that selected it and its input file (${said})`);
  const rep = rulesReport(['test-closure', 'test-own', 'test-al'], ru.ruleOf, { range: `${r0}..${r1}` });
  ok(JSON.stringify(rep.ruleLines) === JSON.stringify(['test-closure\tclosure\tsrc/a.js', 'test-own\town\tscripts/test-own.mjs', 'test-al\talways\t-']) && JSON.stringify(rep.ruleCount) === '{"closure":1,"own":1,"always":1}',
    'the --rules report: one «name · rule · file» line per suite and the count per rule');
  const ciSrc = fs.readFileSync(path.join(REPO, 'scripts/ci.mjs'), 'utf-8');
  ok(/const all = SUITES\.filter\(\(s\) => s\.tier === tier\);/.test(ciSrc) && /return rules \? \{ names, summary, \.\.\.rulesReport\(names, a\.ruleOf, \{ range \}\) \} : \{ names, summary \};/.test(ciSrc)
    && /tier: str\('tier'\) === 'fast' \? 'fast' : 'heavy', rules: !!arg\('rules'\)/.test(ciSrc) && /if \(l\.ruleLines\) \{[^\n]*console\.log\(l\.ruleLines\.join\('\\n'\)\); \} else console\.log\(l\.names\.join\(','\)\);/.test(ciSrc),
    'WIRING: --list-affected --tier=fast lists the FAST rows; --rules prints the report (the count on stderr); without it the comma-joined names as before');
}

// ── §8h A SKIP IS NOT A GREEN (B-4829) ──
// 2026-11-18: on a test machine with no sshd two heavy suites skipped their real road and ended rc 0 — and the green row
// kept only the LAST stdout line (80 characters), so a skip said mid-output read as a green and only a SKIP on the last
// line could be named. Planted suites through the REAL runSuiteAsync + runFastLanes: one says two SKIPs in the MIDDLE and
// ends ALL PASS; one says «<leg> SKIPPED: why» on stdout and its SKIP on stderr; one is red on its first try and green with
// a SKIP on its retry; one is a plain green whose lines carry SKIP inside a word or a sentence. The shapes are the tree's:
// a walk of every printed literal in scripts/ (a fixed-string scan of the tracked files) — every SKIP line counted, the
// sentences ABOUT a skip a one-way fixture. The control is a copy of ci.mjs whose green row is today's last-line rule.
console.log('\n§8h a green suite\'s SKIP lines are counted on its row and named at the close — a skip is never a green (B-4829)');
{
  const ci = await import('./ci.mjs');
  const { anchored } = await import('./scratch.mjs');
  const root = mktmp('skiplegs');
  fs.mkdirSync(path.join(root, 'scripts'), { recursive: true });
  const plant = (name, body) => fs.writeFileSync(path.join(root, 'scripts', name + '.mjs'), body);
  const once = path.join(root, 'flaky-seen');
  plant('test-sk-mid', "console.log('§1 planted');\nconsole.log('  ✓ leg one');\nconsole.log('  ⊘ SKIP the real road — no sshd on this machine');\nconsole.log('  ✓ leg three');\nconsole.log('  · SKIP (leg four: no xpra here)');\nconsole.log('\\nALL PASS (2)');\n");
  plant('test-sk-err', "console.log('  – corpus smoke SKIPPED: no rollouts on this machine');\nconsole.error('SKIP: no chrome binary on this machine');\nconsole.log('ALL PASS (0)');\n");
  plant('test-sk-flaky', `import fs from 'node:fs';\nif (!fs.existsSync(${JSON.stringify(once)})) { fs.writeFileSync(${JSON.stringify(once)}, '1'); console.log('  ✗ planted flake (first try)'); console.log('1 FAILED'); process.exit(1); }\nconsole.log('  ○ SKIP the retry leg — no dtach here');\nconsole.log('ALL PASS (1)');\n`);
  plant('test-sk-green', "console.log('  ✓ SKIP_AGENT_HOOKS is set in the child env');\nconsole.log('  ✓ a row the list scrolled away is SKIPPED by name, never sampled');\nconsole.log('  ✓ the wrapper record is SKIPPED (declared): no card');\nconsole.log('  ✓ a depth-1 read degrades to a named SKIP (the census)');\nconsole.log('ALL PASS (4)');\n");
  const row = (name) => ({ name, tier: 'fast', budgetMs: 8000 });
  const SHA = '5c1b4829a0000000';
  const drive = async (M, tag, names = ['test-sk-mid', 'test-sk-err', 'test-sk-flaky', 'test-sk-green']) => {
    const failDir = path.join(root, `fail-${tag}`), said = [], rows = [], inflight = new Set();
    fs.rmSync(once, { force: true });
    const res = await M.runFastLanes({ parallel: names.map(row), serial: [] }, {
      lanes: 1, keepGoing: true, inflight, failDir, sha: SHA, log: (l) => said.push(l), refusal: (s) => (s.name === 'test-sk-flaky' ? '' : 'no retry here (§8f\'s)'),
      run: (s, { lane }) => M.runSuiteAsync(s, { root, sha: SHA, lane, inflight }),
      after: async (r) => { rows.push(r.lines.join('\n')); },
    });
    return { ...res, failDir, said, rows, fails: fs.existsSync(failDir) ? fs.readdirSync(failDir).sort() : [] };
  };
  const rowOf = (x, n) => (x.rows.filter((l) => l.includes(`✓ ${n} (`)).pop() || '').trim();
  const a = await drive(ci, 'now');
  ok(/ — ALL PASS \(2\) · SKIP 2: the real road — no sshd on this machine$/.test(rowOf(a, 'test-sk-mid')),
    `a SKIP said in the MIDDLE of a green suite's output is on its ✓ row: «… — ALL PASS (2) · SKIP 2: first reason» (${rowOf(a, 'test-sk-mid')})`);
  const errOk = / — ALL PASS \(0\) · SKIP 2: corpus smoke SKIPPED: no rollouts on this machine$/.test(rowOf(a, 'test-sk-err')) && / — ALL PASS \(4\)$/.test(rowOf(a, 'test-sk-green'));
  ok(errOk, `…and a leg «SKIPPED» with its reason after a colon counts, and so does a SKIP said on stderr; a green whose lines carry SKIP only inside a word or a sentence keeps its plain row${errOk ? '' : ` (${rowOf(a, 'test-sk-err')} | ${rowOf(a, 'test-sk-green')})`}`);
  ok(a.flaky.join(',') === 'test-sk-flaky' && / — ALL PASS \(1\) · SKIP 1: the retry leg — no dtach here$/.test(rowOf(a, 'test-sk-flaky')),
    `…and a suite green on its RETRY is judged by the retry's output (${rowOf(a, 'test-sk-flaky')})`);
  ok(a.skippedLegs.map((x) => `${x.name}:${x.n}`).join(',') === 'test-sk-mid:2,test-sk-err:2,test-sk-flaky:1' && !a.reds.length && a.timings.length === 4,
    `runFastLanes NAMES every green that skipped a leg, with its count (${a.skippedLegs.map((x) => `${x.name} (${x.n})`).join(', ')}) — still green (4 timings, no red), never folded into the plain greens`);
  const midLog = path.join(a.failDir, '5c1b4829.test-sk-mid.skip.1.log'), errLog = path.join(a.failDir, '5c1b4829.test-sk-err.skip.1.log');
  ok(a.fails.join(',') === '5c1b4829.test-sk-err.skip.1.log,5c1b4829.test-sk-flaky.1.log,5c1b4829.test-sk-flaky.skip.2.log,5c1b4829.test-sk-mid.skip.1.log'
    && fs.readFileSync(midLog, 'utf-8').includes('  ✓ leg one\n  ⊘ SKIP the real road') && fs.readFileSync(errLog, 'utf-8').includes('── stderr ──\nSKIP: no chrome binary')
    && a.said.includes(`  [ci] test-sk-mid skipped 2 leg(s) — its whole output (try 1): ${midLog}`) && a.skippedLegs[0].file === midLog,
    `…and keeps each one's WHOLE output beside the red tries' (<sha8>.<suite>.skip.<try>.log — the retry's by its try: ${a.fails.join(', ')}), said on its own line; the plain green keeps none`);
  // the closing lines' words, both tiers (one door each: skipCount on the verdict line, skippedLegsSaid after it)
  ok(ci.skipCount(a.skippedLegs) === ' · SKIP 5 leg(s) in 3 suite(s): test-sk-mid (2), test-sk-err (2), test-sk-flaky (1)' && ci.skipCount([]) === ''
    && ci.skippedLegsSaid('ci:heavy', a.skippedLegs)[0] === `[ci:heavy] SKIPPED LEG(S) test-sk-mid (2): the real road — no sshd on this machine — its whole output: ${midLog}`,
    `the closing line carries the count BY SUITE («${ci.skipCount(a.skippedLegs).trim()}»), and one line per suite names its first reason and its kept output`);
  // a skip log is bounded with its commit's other files (pruneFailLogs reads «<suite>.skip» as the suite part)
  {
    const pd = mktmp('skipprune'), T0 = Date.now() / 1000 - 3600, K = ci.FAIL_LOGS_KEEP;
    for (let i = 0; i <= K; i++) { const n = path.join(pd, `${(0xb0000000 + i).toString(16)}.test-sk.skip.1.log`); fs.writeFileSync(n, 'x'); fs.utimesSync(n, T0 + i * 10, T0 + i * 10); }
    const gone = ci.pruneFailLogs(pd).map((f) => path.basename(f));
    ok(gone.join(',') === 'b0000000.test-sk.skip.1.log' && fs.readdirSync(pd).length === K, `a skip log is BOUNDED like a red's: ${K + 1} commits ⇒ the oldest one's file goes (${gone.join(', ')})`);
  }
  // THE TREE'S SHAPES (a walk, never a hand list): every printed literal in scripts/ that says SKIP / SKIPPED as a word —
  // (i) one whose first word (after at most one token with no letter in it: a bullet, «§3», «④») is SKIP is COUNTED by the
  // launcher; (ii) one the launcher does not count is a sentence ABOUT a skip and its file's row in
  // scripts/fixtures/skip-sentences.json holds it (ONE-WAY: a file that adds one is red by name, a fall is said);
  // (iii) a lowercase «— skipping …» line is the old shape of a skip: none may stay uncounted
  {
    const g = spawnSync('git', ['-c', 'grep.threads=2', 'grep', '-n', '-F', '-i', 'skip', '--', 'scripts/*.mjs'], { cwd: REPO, encoding: 'utf-8', env: GIT_ENV, maxBuffer: 64 << 20 });
    if (g.status !== 0) console.log(`  · SKIP the tree's SKIP shapes: git could not list this tree (${String(g.stderr || g.error || '').trim().slice(0, 120)})`);
    else {
      const WORD = /(?<![\w-])SKIP(?:PED)?(?![\w-])/, LOWER = /(?:^\s*\(?|[—–]\s*)skipping\b/, LIT = /([`'"])((?:\\.|(?!\1).)*)\1/g;
      const firstWord = (x) => { const t = x.trim().split(/\s+/); const i = t.length > 1 && !/[A-Za-z]/.test(t[0]) ? 1 : 0; return /^SKIP(?:PED)?(?![\w-])/.test(t[i] || ''); };
      const own = new Set(['scripts/ci.mjs', 'scripts/test-ci-gate-tiers.mjs']); // the rule's own file and this leg's planted near-misses
      let lead = 0, counted = 0; const missed = [], lower = [], sentences = {}, sentenceAt = {};
      for (const l of g.stdout.split('\n')) {
        const m1 = /^([^:]+):(\d+):(.*)$/.exec(l);
        if (!m1 || own.has(m1[1])) continue;
        for (const m of m1[3].matchAll(LIT)) {
          const okMsg = /\bok\w*\(\s*[^,]{0,40},\s*$/.test(m1[3].slice(0, m.index));
          const all = m[2].replace(/\$\{[^}]*\}/g, 'x').split('\\n').map((x, i) => (okMsg && !i ? '  ✓ ' : '') + x);
          for (const x of all) if (LOWER.test(x) && !ci.isSkipLine(x)) lower.push(`${m1[1]} line ${m1[2]} «${x.trim().slice(0, 70)}»`);
          const printed = all.filter((x) => WORD.test(x));
          if (!printed.length) continue;
          const heads = printed.filter(firstWord);
          if (heads.length) { lead++; for (const x of heads) if (!ci.isSkipLine(x)) missed.push(`${m1[1]} line ${m1[2]} «${x.trim().slice(0, 70)}»`); }
          if (printed.some((x) => ci.isSkipLine(x))) counted++;
          else { sentences[m1[1]] = (sentences[m1[1]] || 0) + 1; (sentenceAt[m1[1]] ||= []).push(`line ${m1[2]} «${printed[0].trim().slice(0, 70)}»`); }
        }
      }
      let FIX = {}; try { FIX = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'skip-sentences.json'), 'utf-8')).files || {}; } catch (e) { FIX = { '(unreadable)': e.message }; }
      const over = Object.entries(sentences).filter(([f, n]) => n > (FIX[f] || 0)).map(([f, n]) => `${f}: ${n} (its row ${FIX[f] || 0}) — ${sentenceAt[f].join('; ')}`);
      const fell = Object.entries(FIX).filter(([f, n]) => (sentences[f] || 0) < n).map(([f, n]) => `${f} ${n}→${sentences[f] || 0}`);
      const total = Object.values(sentences).reduce((x, y) => x + y, 0);
      console.log(`    the tree prints ${counted} SKIP literal(s) the launcher counts (${lead} with SKIP as the first word); ${total} sentence(s) about a skip in ${Object.keys(sentences).length} file(s)${fell.length ? `; FELL (only said — lower the rows): ${fell.join(', ')}` : ''}`);
      ok(lead >= 300 && !missed.length, `every SKIP line the tree's suites print is COUNTED by the launcher's rule (${lead} with SKIP first, by a walk of scripts/)${missed.length ? ` — NOT COUNTED: ${missed.slice(0, 12).join(' | ')}` : ''}`);
      ok(!over.length && typeof FIX['scripts/test-architecture.mjs'] === 'number', `…every literal it does NOT count is a sentence ABOUT a skip, held by its file's row of scripts/fixtures/skip-sentences.json — a new one is red by name (lead a skip with SKIP, or put its reason after «SKIPPED» and a colon)${over.length ? ` — NEW: ${over.join(' | ')} — live ${JSON.stringify(sentences)}` : ''}`);
      ok(!lower.length, `…and no lowercase «— skipping …» line is left uncounted (a skip says «· SKIP <leg>: <why>»)${lower.length ? ` — ${lower.slice(0, 12).join(' | ')}` : ''}`);
    }
  }
  // r907 (主开发 2026-11-21) — A QUOTED WORD IS DATA: the integrator's box tier counted «2 skipped legs» for test-ci-heavy-verdict,
  // a suite in which every leg ran — its two printed lines that QUOTE the word (its passedCountOf table, its census of the tree's
  // «nothing ran» closings, both as printed at 2.369.414). Today's counter counts them; the cure counts its own skip lines only
  {
    const TABLE = "    B-737b passedCountOf: «ALL PASS (0, 1 skipped)» → 0 · «ALL PASS (197 passed, 0 failed, 1 skipped)» → 197 · «ALL PASS (91; 52 red controls SKIPPED — not in this clone)» → 91 · «PASS — 0 passed, 0 failed» → 0";
    const SAID_THEN = "    B-737b the tree's own «nothing ran» closings without SKIP: none · the planted one: scratch/test-zz-own-words.mjs";   // as printed at 2.369.414
    const SAID_NOW = SAID_THEN.replace('without SKIP:', 'without «SKIP»:');   // the suite's words now quote it (test-ci-heavy-verdict)
    const OWN = ['  ⊘ SKIP the second leg — no peer here', '  – corpus smoke SKIPPED: no rollouts on this machine'];
    const release = (l) => ci.SKIP_LINE.test(l) || ci.SKIP_PHRASE.test(l);   // 2.369.414's isSkipLine, verbatim
    const said = fs.readFileSync(path.join(REPO, 'scripts', 'test-ci-heavy-verdict.mjs'), 'utf-8');
    const both = ci.skipsOf([TABLE, SAID_NOW, ...OWN].join('\n'));
    ok(ci.skipsOf([TABLE, SAID_NOW].join('\n')) === null && both && both.n === 2 && ci.quotedOut('a «SKIP: x» b') === 'a «» b'
      && said.includes('closings without «SKIP»: ${tree.length') && !said.includes('closings without SKIP:'),
      `r907: test-ci-heavy-verdict's two lines that QUOTE the word count 0 (the counter drops «…» spans; the suite's own sentence quotes «SKIP»), its own skip lines beside them still count (2)`, both);
    ok([TABLE, SAID_THEN].filter(release).length === 2 && release(TABLE) && !ci.isSkipLine(TABLE),
      `r907 CONTROL: the release's counter (SKIP_LINE || SKIP_PHRASE over the line as it is) counts BOTH lines as printed at 2.369.414 — the «2 skipped legs» the integrator read; the table's quote is the counter's to drop`, [TABLE, SAID_THEN].filter(release));
  }
  // the CONTROL: ci.mjs with today's last-line rule — the mid-output SKIP vanishes from the row, nothing is named or kept
  const M = mutantCopies('ci-skiplegs', REPO);
  const src = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8');
  let mutSrc = null, gone = '';
  try {
    mutSrc = anchored(src, /      if \(status === 0\) \{\n        const sk = skipsOf\(stdout, stderr\);[^\n]*\n[^\n]*\n        return;\n      \}\n/,
      () => "      if (status === 0) { resolve({ ok: true, ms, load, selfSkip, lines: [`  ✓ ${s.name} (${ms}ms) ${tag} ${ld} — ${(last || 'ok').slice(0, 80)}`] }); return; }\n", 'the green row (B-4829)');   // the release's last-line rule (2.369.410: B-479e's selfSkip beside it)
  } catch (e) { gone = e.message; }
  const mut = mutSrc ? await import(pathToFileURL(M.write('scripts/ci.mjs', mutSrc, 'last-line-rule', { esm: true })).href) : null;
  const b = mut ? await drive(mut, 'mut', ['test-sk-mid']) : null; // the control judges the mid-output skipper alone (one child, not five)
  ok(!!b && !rowOf(b, 'test-sk-mid').includes('SKIP') && / — ALL PASS \(2\)$/.test(rowOf(b, 'test-sk-mid')) && !b.skippedLegs.length && !b.fails.some((f) => f.includes('.skip.')),
    `CONTROL: a copy of ci.mjs on today's last-line rule prints the mid-output skipper as a plain green (${b ? rowOf(b, 'test-sk-mid') : gone}) and names and keeps nothing — the legs above are red without the change`);
  // WIRING: both tiers' closing lines carry the count; the heavy tier records every green that skipped (try 1 or the retry)
  // (the fast closing's two skip lines live in fastClosing since the keep-going cure moved onto 2.369.412 — read by behaviour:
  // a planted green with a skipped leg prints its SKIPPED LEG(S) line and no exit code; a planted red carries the count)
  // (exact SEQUENCES — the old source pin refused a guard dropped or a skip line gated on no red; the adversarial read: compare
  // the whole output, two skipping suites — the join and the kept-output suffix — and nothing printed for nothing)
  const SK2 = [{ name: 'test-sk-mid', n: 2, first: 'the real road', file: '' }, { name: 'test-sk-end', n: 1, first: 'no sshd', file: '/x/sk.log' }];
  const SKLINE = '\n[ci] SKIPPED LEG(S) test-sk-mid (2): the real road\n[ci] SKIPPED LEG(S) test-sk-end (1): no sshd — its whole output: /x/sk.log';
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const skSaid = ci.fastClosing({ reds: [], skippedLegs: SK2, env: {} });
  const skRed = ci.fastClosing({ reds: ['test-sk-red'], skippedLegs: SK2, env: {} });
  let noReds = ''; try { ci.fastClosing({ env: {} }); } catch (e) { noReds = e && e.name; }
  ok(/ suites ran; \$\{absent\.length\} not present at that commit` : ''\}\$\{skippedByName\.length \? ` — SKIPPED by name, not run and not passed: \$\{skippedByName\.join\(', '\)\}` : ''\}\$\{skipCount\(skippedLegs\)\}`\);/.test(src)
    && skSaid.code === null && same(skSaid.out, [['log', SKLINE]])
    && skRed.code === 1 && same(skRed.out, [['log', SKLINE], ['err', '\n✗ test-sk-red — release gate is RED, do not push · SKIP 3 leg(s) in 2 suite(s): test-sk-mid (2), test-sk-end (1)\n']])
    && same(ci.fastClosing({ reds: [], env: {} }).out, []) && noReds === 'TypeError'
    && /release gate is RED, do not push\$\{skipCount\(skippedLegs\)\}/.test(src)
    && /failed: \$\{failed\.join\(', '\)\}\$\{skipCount\(skippedLegs\)\}`/.test(src) && /not present at that commit` : ''\}\)\$\{skipCount\(skippedLegs\)\}`;/.test(src)
    && /if \(r\.ok && r\.skips\) skippedLegs\.push\(\{ name: s\.name, n: r\.skips\.n, first: r\.skips\.first, file: keepSkipLog\(s, r, tried\) \}\);/.test(src)
    && /r = again; tried = 2;/.test(src) && /for \(const l of skippedLegsSaid\('ci:heavy', skippedLegs\)\) console\.log\(l\);/.test(src) && /skippedLegs: skippedLegs\.length \?/.test(src),
    'WIRING: ALL GREEN, the fast RED line and the heavy GREEN / RED lines end with the count, a line per skipping suite follows, the heavy loop keeps the try that stood, the heavy marker carries skippedLegs');
}
// ── §8i THE EVERY-GATE MARK: A CENSUS IS READ WHERE ITS DEBT IS MADE (主开发 r2980 + r2981, lane bl-ci, 2026-11-23) ──
// On 2026-11-22 a heavy census (test-record-clear-census-interp) was red at the release candidate for a day: the lanes gate
// their own list and the census list, and a heavy row ran only at the box rows and the hosted run. ci.mjs now marks the heavy
// censuses of the tree (`everyGate: EVERY_GATE`): their suites list the tracked files and start nothing but git, and every
// lane gate and train pick runs them (no gate read the mark until each marked row also rode, `rides: 'every-gate'`, test-ci-gate
// §2 — 主开发 r6898). THE REAL TABLE, BOTH WAYS: every marked row passes the static check (everyGateOf), and
// every heavy row that passes it is marked, so a new census suite cannot stay unread. Stub tables hold each start kind, the
// helper closure (a binding's own declaration and what it names, never the rest of the helper), a twin, the git child that
// passes, and the blanker (a start word in a comment, a string, a template or a regex is no start).
console.log('\n§8i a heavy census of the tree carries the everyGate mark, and a marked row is one: held both ways over the real table');
{
  const ci = await import('./ci.mjs');
  const readAt = (root) => (rel) => { try { return fs.readFileSync(path.join(root, 'scripts', rel), 'utf8'); } catch { return null; } };
  const t0 = Date.now();
  const plan = ci.everyGatePlan(SUITES, { read: readAt(REPO) });
  console.log(`    ${plan.heavy} heavy rows, ${plan.judged} judged (a tree list or a twin in their text), in ${Date.now() - t0} ms`);
  for (const n of plan.marked) console.log(`    marked: ${n}${plan.verdicts.get(n) && plan.verdicts.get(n).pass ? '' : ' (FAILS: ' + ci.everyGateWhy(plan.verdicts.get(n)) + ')'}`);
  const memo = new Map();
  for (const n of ['test-ci-gate-tiers-deep', 'test-conversation-needs']) {   // the page's two others, by the check's own words
    const row = SUITES.find((s) => s.name === n);
    if (row) console.log(`    out: ${n}: ${ci.everyGateWhy(ci.everyGateOf(row, { read: readAt(REPO), memo }))}`);
  }
  ok(plan.problems.length === 0 && plan.marked.length >= 2 && plan.marked.every((n) => plan.pass.includes(n)),
    `THE REAL TABLE, both ways: every marked heavy row is a census of the tree and every heavy census of the tree is marked (${plan.marked.join(', ')})${plan.problems.length ? ': ' + plan.problems.join(' · ') : ''}`);
  ok(JSON.stringify(ci.everyGateNames(SUITES)) === JSON.stringify(plan.marked) && ci.everyGateNames().length === plan.marked.length,
    'the names the kit and the integrator read (everyGateNames, from the table at this tip) are the marked rows');

  // STUB TABLES: a census that lists the tree through a git child and starts nothing else
  const L = (...lines) => lines.join('\n') + '\n';
  const CENSUS = L("import fs from 'node:fs';", "import { spawnSync } from 'node:child_process';",
    "const ls = spawnSync('git', ['ls-files', '--', 'src'], { encoding: 'utf8' });",
    "const files = ls.stdout.split('\\n').filter(Boolean);", "console.log(files.length, fs.existsSync('.'));");
  const H = (name, extra = {}) => ({ name, tier: 'heavy', why: 'a stub', ...extra });
  const MARK = { everyGate: ci.EVERY_GATE };
  const planOf = (rows, files) => ci.everyGatePlan(rows, { read: (rel) => (Object.prototype.hasOwnProperty.call(files, rel) ? files[rel] : null) });
  const one = (files, extra = MARK, name = 'test-zz-census') => planOf([H(name, extra)], files);
  const said = (p, re) => p.problems.length === 1 && re.test(p.problems[0]);

  const bare = one({ 'test-zz-census.mjs': CENSUS }, {});
  ok(said(bare, /^test-zz-census: a census of the tree .* with no everyGate mark/) && bare.pass.join() === 'test-zz-census',
    `CONTROL: an UNMARKED census of the tree is red: a new census suite cannot stay unread (${bare.problems[0] || 'no problem'})`);
  const marked = one({ 'test-zz-census.mjs': CENSUS });
  ok(marked.problems.length === 0 && marked.marked.join() === 'test-zz-census', `the same census, marked, is green (its git child passes: ${marked.problems.join(' · ') || 'no problem'})`);

  const KINDS = [
    ['wait', 'await new Promise((r) => setTimeout(r, 5));'],
    ['child', "spawnSync(process.execPath, ['-e', '1']);"],
    ['worker', "const { Worker } = await import('node:worker_threads'); new Worker('x');"],
    ['socket', "import('node:net').then((net) => net.connect(sock));"],
    ['inspector', "import inspector from 'node:inspector';\nconst ses = new inspector.Session();"],
  ];
  for (const [kind, line] of KINDS) {
    const p = one({ 'test-zz-census.mjs': CENSUS + line + '\n' });
    ok(said(p, new RegExp(`^test-zz-census: marked everyGate, but it starts ${ci.EVERY_GATE_STARTS[kind].replace(/[()]/g, '\\$&')} \\(`)),
      `CONTROL: a marked census that starts ${ci.EVERY_GATE_STARTS[kind]} is red, by its kind and its line (${p.problems[0] || 'no problem'})`);
  }
  const noList = one({ 'test-zz-census.mjs': L("import fs from 'node:fs';", "console.log(fs.readFileSync('src/x.js', 'utf8').length);") });
  ok(said(noList, /marked everyGate, but it lists no tracked file of the tree/), `CONTROL: a marked suite that lists no tracked file of the tree is red (${noList.problems[0] || 'no problem'})`);

  // THE HELPER CLOSURE: the binding taken, and what its declaration names, transitively; never another export
  const HELPER = L("import { Worker } from 'node:worker_threads';", "import { execFileSync } from 'node:child_process';",
    "function inner() { return new Worker('x'); }", "export function countRows() { return inner(); }",
    "export function trackedFiles(repo, ...spec) { return execFileSync('git', ['-C', repo, 'ls-files', '-z', '--', ...spec], { encoding: 'utf8' }).split('\\0'); }");
  const viaHelper = one({ 'test-zz-census.mjs': L("import { trackedFiles, countRows } from './zz-helper.mjs';", "console.log(trackedFiles('.', 'src').length, countRows());"), 'zz-helper.mjs': HELPER });
  ok(said(viaHelper, /it starts a worker thread \(zz-helper\.mjs: countRows → inner line 3\)/),
    `CONTROL: a census whose helper binding reaches a worker through a second declaration is red, the road named (${viaHelper.problems[0] || 'no problem'})`);
  const helperGit = one({ 'test-zz-census.mjs': L("import { trackedFiles } from './zz-helper.mjs';", "console.log(trackedFiles('.', 'src').length);"), 'zz-helper.mjs': HELPER });
  ok(helperGit.problems.length === 0, `a census that takes only the helper's git reader (trackedFiles) is green: the helper's other export is not its road (${helperGit.problems.join(' · ') || 'no problem'})`);

  // A TWIN: a suite that runs another suite file is judged with it
  const twin = one({ 'test-zz-census.mjs': L("process.env.ZZ_DEEP = '1';", "await import('./test-zz-base.mjs');"), 'test-zz-base.mjs': CENSUS + "spawnSync('node', ['-e', '1']);\n" });
  ok(said(twin, /it starts a child that is not git \(twin test-zz-base line 6\)/), `CONTROL: a marked twin whose base suite starts a node child is red (${twin.problems[0] || 'no problem'})`);

  // THE BLANKER: a start word in a comment, a string, a template or a regex is no start
  const words = one({ 'test-zz-census.mjs': CENSUS + L("// a census never calls setTimeout(r, 5) or spawn('node')",
    "const RE = /setTimeout\\(|spawn\\(|new Worker\\(/;", "const said = 'it must not fetch(url) nor spawnSync(node)';",
    "const t = `setInterval(${files.length}) .listen(0) createServer(x)`;", "/* new WebSocket(u) */ console.log(RE.test(said), t);") });
  ok(words.problems.length === 0, `a start word inside a comment, a string, a template or a regex is no start (${words.problems.join(' · ') || 'no problem'})`);
  const BL = "const a = 'spawn(x)'; // setTimeout(\nconst b = /fork\\(/g; const c = `x${'git'}y`;\n";
  const blanked = ci.blankCode(BL);
  ok(blanked.split('\n').length === 3 && !/spawn|setTimeout|fork/.test(blanked) && blanked.includes("'git'") && blanked.length === BL.length && blanked.indexOf('const b') === BL.indexOf('const b'),
    `blankCode keeps every line and every column, and a short plain literal ('git'): ${JSON.stringify(blanked)}`);

  // THE MARK's OWN FORM: a heavy row's, in EVERY_GATE's words
  const fastMark = planOf([{ name: 'test-zz-census', tier: 'fast', why: 'a stub', ...MARK }], { 'test-zz-census.mjs': CENSUS });
  ok(said(fastMark, /^test-zz-census: everyGate on a fast row/), `CONTROL: the mark on a fast row is red (${fastMark.problems[0] || 'no problem'})`);
  const otherWords = one({ 'test-zz-census.mjs': CENSUS }, { everyGate: true });
  ok(said(otherWords, /^test-zz-census: everyGate says "true", not EVERY_GATE's words/), `CONTROL: a mark in other words is red (${otherWords.problems[0] || 'no problem'})`);
  // THE ROUND's BLIND SPOTS (r3098): each form a future marked suite could start something through, red here
  // (1) a module specifier is kept whatever its length: a twin or a helper past forty characters of path is still read
  const LONG = 'test-zz-census-twin-whose-name-is-past-forty';
  const longTwin = one({ 'test-zz-census.mjs': L(`await import('./${LONG}.mjs');`), [`${LONG}.mjs`]: CENSUS + "spawnSync('node', ['-e', '1']);\n" });
  ok(said(longTwin, new RegExp(`it starts a child that is not git \\(twin ${LONG} line 6\\)`)),
    `CONTROL: a marked suite whose twin's path is past forty characters is red, the twin read (${longTwin.problems[0] || 'no problem'})`);
  const LONGH = 'zz-a-helper-module-whose-path-is-past-forty.mjs';
  const longHelper = one({ 'test-zz-census.mjs': L(`import { countRows } from './${LONGH}';`, 'console.log(countRows());') + CENSUS, [LONGH]: HELPER });
  ok(said(longHelper, /it starts a worker thread \(zz-a-helper-module-whose-path-is-past-forty\.mjs: countRows → inner line 3\)/),
    `CONTROL: a helper whose path is past forty characters is still followed (${longHelper.problems[0] || 'no problem'})`);
  // (2) child_process under any name, a dotted or computed member, a process binding, a bare network module, an unbound helper import
  const FORMS = [
    ['child', "import { spawnSync as run } from 'node:child_process';\nrun('node', ['-e', '1']);"],
    ['child', "const { spawn: go } = require('child_process');\ngo('node');"],
    ['child', "import * as cp from 'node:child_process';\ncp.exec('node x');"],
    ['child', "import cp from 'node:child_process';\ncp['spawn']('node');"],
    ['child', "require('child_process').execSync('node x');"],
    ['child', "process.binding('spawn_sync');"],
    ['socket', "const https = require('https');\nhttps.get(url);"],
    ['socket', "import('http').then((h) => h.get(url));"],
    ['socket', 'globalThis.fetch(url);'],
    ['worker', "import('./zz-helper.mjs').then((m) => m.countRows());"],
  ];
  for (const [kind, text] of FORMS) {
    const p = one({ 'test-zz-census.mjs': CENSUS + text + '\n', 'zz-helper.mjs': HELPER });
    ok(p.problems.length === 1 && p.problems[0].startsWith('test-zz-census: marked everyGate, but it starts ') && p.problems[0].includes(ci.EVERY_GATE_STARTS[kind]),
      `CONTROL: ${JSON.stringify(text.split('\n').pop())} is a start, ${ci.EVERY_GATE_STARTS[kind]} (${p.problems[0] || 'no problem'})`);
  }
  const aliasGit = one({ 'test-zz-census.mjs': L("import { execFileSync as run } from 'node:child_process';", "console.log(run('git', ['ls-files', '-z'], { encoding: 'utf8' }).length);") });
  ok(aliasGit.problems.length === 0 && aliasGit.pass.join() === 'test-zz-census',
    `a child binding under another name, called with 'git' first and 'ls-files' in its arguments, is a green census (${aliasGit.problems.join(' · ') || 'no problem'})`);
  // (5) the tree list counts only as a git child's argument or a helper's binding
  const bareWord = one({ 'test-zz-census.mjs': L("const args = ['ls-files', '-z'];", "console.log(args.includes('ls-files'));") });
  ok(said(bareWord, /marked everyGate, but it lists no tracked file of the tree/), `CONTROL: the word 'ls-files' that no git child is handed is no listing (${bareWord.problems[0] || 'no problem'})`);
  const localFn = one({ 'test-zz-census.mjs': L('function trackedFiles() { return []; }', 'console.log(trackedFiles().length);') });
  // U3a (主开发 r5594 (3)): THE MARKED ROWS A RANGE CAN TURN RED — the everyGate rows among the heavy names the tree's own scope selects,
  // and nothing else: a heavy row with no mark, a fast row, a name twice, a name no row carries; the verb hands the kit exactly these
  { const ci = await import('./ci.mjs'), marked = ci.everyGateNames(), heavy0 = SUITES.find((x) => x.tier === 'heavy' && x.everyGate === undefined).name;
    const fast0 = SUITES.find((x) => x.tier === 'fast').name, sel = ci.everyGateSelected([heavy0, marked[0], fast0, marked[0], 'test-zz-no-row', ...marked.slice(1)]);
    ok(marked.includes('test-record-clear-census-interp') && JSON.stringify(sel) === JSON.stringify(marked.slice().sort()) && ci.everyGateSelected([heavy0, fast0]).length === 0 && ci.everyGateSelected(undefined).length === 0,
      `U3a: the marked rows a range can turn red are the everyGate rows among the heavy names the tree's own scope selects — ${marked.join(', ')} — never an unmarked heavy row, a fast row, a name twice or a name no row carries`);
    const CIX = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf8');
    ok(CIX.includes('    const { names } = everyGateFor({ range: rangeArg });') && CIX.includes("'dry-run', 'every-gate', 'false-rows',")
      && CIX.includes('  const a = affectedSuites({ range, suites: marked, root, changed, reach: false });')
      && CIX.indexOf("if (arg('every-gate')) {") < CIX.indexOf("if (arg('list-affected')) {") && /if \(!rangeArg\) \{ console\.error\('✗ --every-gate wants --range/.test(CIX),
      'WIRING: `ci.mjs --every-gate --range=<base>..<tip>` is a verb of the CLI (a known flag) — the marked rows by the scope\'s PATH rule (reach off); no range is refused, never the whole tier');
    // THE READ ROUND'S SCENES, driven in process over the real table (changed files handed in — no git): a src/server file only server.js
    // requires and a data/bin CLI no module spawns select the census; a docs file selects none; RED CONTROL: the static reach — the
    // verb's first form — drops the census for the src/server file the census walks but never spells
    // (over the real table: ~3.6 s alone — the heavy twin's, as §8's real-table selections are; the fast row keeps the pure legs)
    if (!DEEP) inTwin('U3a\'s every-gate selection over the real table — the read round\'s scenes and the static reach as their red');
    else {
      const CEN = 'test-record-clear-census-interp', at = (changed) => ci.everyGateFor({ range: 'a..b', changed }).names;
      const boot = at(['src/server/boot-phase.js']), bin = at(['data/bin/vibespace-job']), docs = at(['docs/kb-api.md']);
      const reached = ci.affectedSuites({ range: 'a..b', suites: SUITES.filter((x) => x.name === CEN), changed: ['src/server/boot-phase.js'] }).selected.map((x) => x.name);
      ok(boot.includes(CEN) && bin.includes(CEN) && !docs.includes(CEN) && !reached.includes(CEN),
        `U3a: a change the census can turn red selects it — a src/server file only server.js requires (${boot.join(', ') || 'none'}), a data/bin CLI no module spawns (${bin.join(', ') || 'none'}); a docs file does not (${docs.join(', ') || 'none'}); RED CONTROL: the static reach (the first form) drops it for the src/server file (${reached.join(', ') || 'none'})`);
    } }
  ok(said(localFn, /marked everyGate, but it lists no tracked file of the tree/), `CONTROL: a local function named trackedFiles is no listing, only a helper's binding is (${localFn.problems[0] || 'no problem'})`);
}
// ── §8m THE RANGE's SELF-HOSTED ROWS (主开发 r5714 (3), lane bl-ci, 2026-11-29): the heavy rows the hosted run never reads are read on the
// box and the kit before a push; the tree names them by its own scope over the range, each with its host and its stated time ──
console.log('\n§8m the range\'s self-hosted rows: named by the scope, each with its host and its stated time (none said as none)');
{ const ci = await import('./ci.mjs');
  const P = [{ name: 'test-zz-desk', tier: 'heavy', why: 'xpra · 12 s' }, { name: 'test-zz-bin', tier: 'heavy', why: 'binary — rclone · 900 ms' }, { name: 'test-zz-quiet', tier: 'heavy', why: 'a row that states no time' }];
  const rows = ci.selfHostedRows({ desktop: ['test-zz-quiet', 'test-zz-desk', 'test-zz-desk'], binary: ['test-zz-bin', 'test-zz-none'] }, P);
  ok(JSON.stringify(rows) === JSON.stringify([{ name: 'test-zz-bin', host: 'binary', statedMs: 900 }, { name: 'test-zz-desk', host: 'desktop', statedMs: 12000 }, { name: 'test-zz-none', host: 'binary', statedMs: null }, { name: 'test-zz-quiet', host: 'desktop', statedMs: null }])
    && ci.selfHostedRows({}, P).length === 0 && ci.selfHostedRows(undefined, P).length === 0,
    'every row named once, sorted, with its host and its stated time — a row that states none, and a name no row carries, read as NONE (never zero)');
  // THE HANDED DOORS (主开发 r7572): a selected row that carries the field prints its class in the host column — a hosted one too
  const PH = [...P, { name: 'test-zz-drv', tier: 'heavy', handed: 'driver', handedWhy: 'x', why: 'chrome · 40 s' }, { name: 'test-zz-fence', tier: 'heavy', handed: 'cli-fence', handedWhy: 'x', why: 'a fenced leg' },
    { name: 'test-zz-hosted', tier: 'heavy', why: 'hosted · 1 s' }, { name: 'test-zz-desk-drv', tier: 'heavy', handed: 'driver', handedWhy: 'x', why: 'xpra · 2 s' },
    { name: 'test-zz-turn', tier: 'heavy', handed: ['cli-fence', 'vendor-turn'], handedWhy: 'x', why: 'slow — 32 s' }];
  const hrows = ci.selfHostedRows({ desktop: ['test-zz-desk', 'test-zz-desk-drv'], binary: [], hosted: ['test-zz-drv', 'test-zz-fence', 'test-zz-hosted', 'test-zz-turn'] }, PH);
  ok(JSON.stringify(hrows.map((r) => [r.name, r.host, r.statedMs])) === JSON.stringify([['test-zz-desk', 'desktop', 12000], ['test-zz-desk-drv', 'handed:driver', 2000], ['test-zz-drv', 'handed:driver', 40000], ['test-zz-fence', 'by-word:cli-fence', null], ['test-zz-turn', 'never:cli-fence+vendor-turn', 32000]])
    && hrows.every((r) => Object.keys(r).join() === 'name,host,statedMs'),
    'r7572 / r7589: a selected row with the field prints its class (handed:<door> / by-word:<door> / never:<doors>) whatever its host — a hosted one too; a hosted row without it is never printed; three columns as today');
  const bare = ci.selfHostedRows({ desktop: ['test-zz-desk', 'test-zz-desk-drv'], binary: [], hosted: ['test-zz-drv', 'test-zz-fence', 'test-zz-hosted', 'test-zz-turn'] }, PH.map(({ handed, handedWhy, ...s }) => s));
  ok(JSON.stringify(bare.map((r) => [r.name, r.host])) === JSON.stringify([['test-zz-desk', 'desktop'], ['test-zz-desk-drv', 'desktop']]),
    'RED CONTROL (the same lists, the rows as they stood at .429 — no field): the hosted rows are named nowhere and the desktop driver row reads as desktop (the kit\'s) — the .429 proof\'s twelve');
  const CIX = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8');
  ok(CIX.includes("'self-hosted', 'serial-overlap', 'sha',") && CIX.indexOf("if (arg('self-hosted')) {") > 0 && CIX.indexOf("if (arg('self-hosted')) {") < CIX.indexOf("if (arg('list-affected')) {")
    && CIX.includes("for (const h of ['desktop', 'binary']) { const l = listAffected({ range: rangeArg, dir, tier: 'heavy', host: h }); byHost[h] = l.names; console.error(l.summary); }")
    && CIX.includes("if (!rangeArg) { console.error('✗ --self-hosted wants --range=<base>..<tip> — nothing listed'); return exitFlushed(2); }")
    && CIX.includes("{ const l = listAffected({ range: rangeArg, dir, tier: 'heavy', host: 'hosted' }); byHost.hosted = l.names; console.error(l.summary); }")
    && CIX.indexOf("byHost.hosted = l.names;") < CIX.indexOf('const rows = selfHostedRows(byHost)'),
    'WIRING: `ci.mjs --self-hosted --range=<base>..<tip>` is a known verb — the scope\'s own list for each self-hosted host (listAffected with --host), its rows by selfHostedRows; no range is refused, never the whole tier'); }

// ── §8l THE PLACED REDS (the release pipeline's U2, lane bl-ci, 主开发 r5490 line 5 / r5499; its laws L1–L4, r5567): a LINE of a suite —
// never a suite — whose red is placed as the environment's or the leg's own sits in scripts/fixtures/placed-reds.json with its record, its
// owner and the release it was first read red at. A run whose EVERY ✗ line is placed and which ENDED AS ITS SUITE'S OWN COUNTED RED AND AS
// NOTHING ELSE (L1), passing every check its green run must pass (L2), is PLACED — not red, not retried, never a green (L4: a kind of its
// own, by name and count on every line, marker and reader); an entry the census would red is honoured by no gate (L3). Each law a leg and a
// red: every red scene is ONE fact away from the placed one, and a mutant copy without the cure's guards places them. The real children (a
// teardown's throw in a real node, the heavy lane in a stub repository) are the heavy twin's: test-ci-heavy-verdict-real §9.
console.log('\n§8l the placed reds: L1 its own counted red · L2 never milder than a green · L3 the reader judges as the census, no law suite · L4 never GREEN bare');
{
  const C = await import('./ci.mjs');
  const S = { name: 'test-zz-placed', tier: 'fast', budgetMs: 60000 }, LINE = 'the planted scene control line reads its own number at its bound';
  const E = [{ suite: 'test-zz-placed', line: LINE, placed: 'a lane line by name', owner: 'lane zz, row B-0000', since: '2.369.423' }];
  // a red result as runSuiteAsync's: its stdout (and stderr), its FAILED line, how it ended (exit: status 1 by itself unless a case says)
  const red = (out, o = {}) => { const err = o.err || '';
    return { ok: false, ms: 5, load: [1, 1], full: out + (err ? '\n── stderr ──\n' + err : ''), lines: [o.line || `\n✗ ${o.name || 'x'} FAILED (5ms)`, out, err],
      exit: { status: 1, signal: null, error: null, lastOut: C.lastLineOf(out), lastErr: C.lastLineOf(err), lastAny: o.lastAny !== undefined ? o.lastAny : (C.lastOwnLineOf(err) || C.lastOwnLineOf(out)), ...(o.exit || {}) }, ...(o.extra || {}) }; };   // lastAny: stderr after stdout unless a case says
  const closed = (n, body, passed = 3) => `${body}\n\n${n} FAILED (${passed} passed)\n`;   // the suite's own closing, its last line
  const ONE = closed(1, `  ✓ a\n  ✗ ${LINE} −516 px`);
  const TRACE = "file:///x/test-zz-placed.mjs:40\n    throw new Error('teardown');\n    ^\n\nError: teardown\n    at Timeout._onTimeout (file:///x/test-zz-placed.mjs:40:11)\n    at listOnTimeout (node:internal/timers:594:17)\n\nNode.js v24.11.1";
  const pv = (r, e = E, s = S) => C.placedVerdict(s, r, e);
  const LAWS = ['test-ci-remote', 'test-ci-heavy-launch', 'test-ci-gate-tiers', ...C.PLACED_NEVER];
  // (1) THE VERDICT — what is PLACED (each the pair of the red scenes below: one fact apart), and every scene that is red as ever
  const placedCases = {
    'all its ✗ lines placed': [pv(red(ONE)), (v) => !!v && v.n === 1 && v.first.startsWith(LINE) && v.lines[0].entry === E[0] && v.passed === 3 && !v.skips && !v.selfSkip],
    'two placed lines': [pv(red(closed(2, `  ✗ ${LINE} 1\n  ✗ ${LINE} 2`))), (v) => !!v && v.n === 2 && v.lines.length === 2],
    'the other closing («m passed, n failed»)': [pv(red(`  ✗ ${LINE} 1\n3 passed, 1 failed\n`)), (v) => !!v && v.n === 1],
    'its closing on stderr, the last line there': [pv(red(`  ✗ ${LINE} 1\n`, { err: '1 FAILED (3 passed)\n' })), (v) => !!v && v.n === 1],
    'L2: its own skips counted as a green\'s': [pv(red(closed(1, `  SKIP: no display on this machine\n  ✗ ${LINE} 1`))), (v) => !!v && !!v.skips && v.skips.n === 1],
    'L2: a closing with NO passed leg is a whole-suite skip, as a green\'s': [pv(red(closed(1, `  ✗ ${LINE} 1`, 0))), (v) => !!v && /0 passed/.test(v.selfSkip || '')],
    'the runner\'s own reader line at the exit is not the suite\'s': [pv(red(ONE, { err: '[egress-sampler] 7 children not read by the egress reader (B-9dd0, each named): census ×7' })), (v) => !!v && v.n === 1],
  };
  const redCases = {
    'one line not placed': pv(red(closed(2, `  ✗ ${LINE} 1\n  ✗ another leg the table does not name`))),
    'L1: a throw AFTER the closing (a teardown\'s trace, exit 1)': pv(red(ONE, { err: TRACE })),
    'L1: a closing an exit handler printed after a throw skipped the later legs': pv(red(`  ✗ ${LINE} 1\n\n1 FAILED (3 passed)\n`, { err: 'TypeError: x is not a function\n    at run (file:///x/test-zz-placed.mjs:12:5)' })),
    'L1: an unhandled rejection after the closing': pv(red(ONE, { err: '[UnhandledPromiseRejection: This error originated either by throwing inside of an async function without a catch block]' })),
    'L1: a line AFTER the closing': pv(red(ONE + 'cleanup: 2 dirs left behind\n')),
    'L1: a line on stderr AFTER the closing on stdout (a teardown\'s message, no trace)': pv(red(ONE, { err: 'cleanup failed: EBUSY, resource busy or locked' })),
    'L1: the suite process\'s own uncaught mark (an exit listener\'s process.exit after a throw)': pv(red(ONE, { err: '[ci-uncaught] uncaughtException: a leg threw', lastAny: '1 FAILED (3 passed)' })),
    'L1: node\'s last words after a thrown non-Error': pv(red(ONE, { err: "x\n(Use `node --trace-uncaught ...` to show where the exception was thrown)\n\nNode.js v24.11.1", lastAny: '1 FAILED (3 passed)' })),
    'L1: exit 3 (a late exitCode)': pv(red(ONE, { exit: { status: 3 } })),
    'L1: a signal (no exit status)': pv(red(ONE, { exit: { status: null, signal: 'SIGKILL' }, line: '\n✗ x FAILED (5ms, SIGKILL)' })),
    'L1: a timeout (ETIMEDOUT)': pv(red(ONE, { exit: { error: 'ETIMEDOUT' }, line: '\n✗ x FAILED (5ms, ETIMEDOUT)' })),
    'L1: a spawn error (no exit at all)': pv({ ok: false, ms: 0, killedFromOutside: false, lines: ['\n✗ x FAILED (0ms, ENOENT) [lane 1]'], full: ONE }),
    'L1: a crash AFTER a placed line (no closing)': pv(red(`  ✗ ${LINE} 1\nTypeError: x is not a function\n    at file:///x.mjs:1:1\n`)),
    'L1: a closing that counts more failures than ✗ lines': pv(red(closed(2, `  ✗ ${LINE} 1`))),
    'L1: a ✗ line printed twice': pv(red(closed(1, `  ✗ ${LINE} 1\n  ✗ ${LINE} 1`))),
    'L1: a child\'s ✗ line interleaved': pv(red(closed(1, `  ✗ ${LINE} 1\n      ✗ a child run's own leg, printed in this suite's output`))),
    'L2: a socket past the loopback': pv(red(ONE, { extra: { egress: [{ host: 'api.example.invalid', port: 443, n: 1 }] } })),
    'L2: its egress reader did not load': pv(red(ONE, { extra: { egress: [{ host: C.EGRESS_UNLOADED, port: 0, n: 1 }] } })),
    'L2: its egress reader lost a host line': pv(red(ONE, { extra: { egress: [{ host: C.EGRESS_LOST, port: 0, n: 1 }] } })),
    'L2: a scene that did not form': pv(red(closed(1, `  ✗ ${LINE} — PRECONDITION NOT MET`))),
    'a crash with no ✗ line': pv(red('  ✓ a\nTypeError: x is not a function\n')),
    'a hang': pv(red(ONE, { extra: { hangReport: '/x' } })),
    'an outside kill': pv(red(ONE, { extra: { killedFromOutside: true } })),
    'another suite\'s entry': pv(red(ONE), E, { name: 'test-zz-other' }),
    'an empty table': pv(red(ONE), []),
    'a green': pv({ ok: true, full: `  ✗ ${LINE}\n` }),
    'a line too short to name one leg': pv(red(closed(1, '  ✗ a shorter line than forty chars')), [{ ...E[0], line: 'a shorter line than forty chars' }]),
    ...Object.fromEntries(LAWS.map((n) => [`L3: the law suite ${n}`, pv(red(ONE), [{ ...E[0], suite: n }], { name: n })])),
  };
  const wrongP = Object.entries(placedCases).filter(([, [v, want]]) => !want(v)).map(([k]) => k), wrongR = Object.entries(redCases).filter(([, v]) => v !== null).map(([k]) => k);
  ok(!wrongP.length, `placedVerdict PLACES: ${Object.keys(placedCases).join(' · ')}${wrongP.length ? ' — WRONG: ' + wrongP.join(', ') : ''}`);
  ok(!wrongR.length, `placedVerdict keeps RED (${Object.keys(redCases).length} scenes, each one fact from a placed one): ${Object.keys(redCases).join(' · ')}${wrongR.length ? ' — PLACED, WRONGLY: ' + wrongR.join(', ') : ''}`);
  // (2) THE LANES: only-placed is NOT red, NOT retried, a record of its own kind; one unplaced line is red and retried; THE RETRY ORDER —
  //     placed is asked of the first try only (a first try with an unplaced line stays red though its retry printed only placed lines)
  const OUT = { 'test-zz-placed': [ONE], 'test-zz-mixed': [closed(2, `  ✗ ${LINE} 1\n  ✗ another leg the table does not name`)], 'test-zz-order': [closed(2, `  ✗ ${LINE} 1\n  ✗ another leg the table does not name`), ONE] };
  const E2 = Object.keys(OUT).map((suite) => ({ ...E[0], suite }));
  const drive = async (placed) => {
    const runs = [], said = [];
    const res = await C.runFastLanes({ parallel: Object.keys(OUT).map((name) => ({ ...S, name })), serial: [] }, {
      placed, lanes: 1, keepGoing: true, log: (l) => said.push(l),
      run: async (s, { attempt = 1 } = {}) => { runs.push(`${s.name}#${attempt}`); return red(OUT[s.name][Math.min(attempt, OUT[s.name].length) - 1], { name: s.name }); },
      after: async () => {},
    });
    return { ...res, runs, said };
  };
  const w = await drive((s, r) => C.placedVerdict(s, r, E2)), wo = await drive(null);
  const rec = w.skippedLegs.find((x) => x.name === 'test-zz-placed');
  ok(JSON.stringify(w.reds) === JSON.stringify(['test-zz-mixed', 'test-zz-order']) && w.runs.join(' ') === 'test-zz-placed#1 test-zz-mixed#1 test-zz-mixed#2 test-zz-order#1 test-zz-order#2'
    && !!rec && rec.placed === true && rec.n === 1 && rec.lines[0].since === '2.369.423' && rec.lines[0].owner === E[0].owner && rec.lines[0].placed === E[0].placed
    && w.said.some((l) => /^ {2}⊘ test-zz-placed: 1 ✗ line\(s\) PLACED \(scripts\/fixtures\/placed-reds\.json\) — not a green and not retried/.test(l))
    && w.said.some((l) => l === `      · placed line «${LINE} −516 px» — placed since 2.369.423, cured by lane zz, row B-0000, its placement: a lane line by name`)
    && w.timings.some((t) => t.name === 'test-zz-placed' && t.placed === 1),
    `the lanes: the suite whose only red is placed is NOT red and NOT retried, its record a kind of its own (every line said with its since, owner and record); one with an unplaced line is red and retried; the RETRY ORDER: a first try with an unplaced line stays red though its retry printed only placed lines (${w.runs.join(' ')} · red: ${w.reds.join(', ')})`);
  ok(wo.reds.slice().sort().join(',') === 'test-zz-mixed,test-zz-order,test-zz-placed' && wo.runs.length === 6 && !wo.skippedLegs.length,
    `CONTROL: the same run without the table is red three times and retried three times (${wo.runs.join(' ')})`);
  // (L4) NEVER «GREEN» BARE: the tier's closing, the per-suite line, the red line, the fast marker, the hosted job's note, the mirror's reading
  const legs = w.skippedLegs, saidG = C.fastClosing({ reds: [], skippedLegs: legs, env: {} }), saidR = C.fastClosing({ reds: ['test-zz-mixed'], skippedLegs: legs, env: {} });
  const fastC = C.placedClosingOf('\nALL GREEN — fast gate passed in 9s (this working tree)', legs), heavyC = C.placedClosingOf('HEAVY GATE GREEN for abcdef12 in 9s (1 of 1 suites)', legs);
  const note = C.placedAnnotation('fast 1/2', legs), redLine = saidR.out[saidR.out.length - 1][1];
  ok(/^\nPLACED — fast gate passed in 9s \(this working tree\) · PLACED 1 line\(s\) in 1 suite\(s\): test-zz-placed \(1\) — NOT a green/.test(fastC) && !/GREEN/.test(fastC)
    && /^HEAVY GATE PLACED for abcdef12 .* · PLACED 1 line\(s\) in 1 suite\(s\): test-zz-placed \(1\) — NOT a green/.test(heavyC) && !/GREEN/.test(heavyC)
    && C.placedClosingOf('HEAVY GATE RED for abcdef12 in 9s — failed: test-zz-h', legs) === 'HEAVY GATE RED for abcdef12 in 9s — failed: test-zz-h · PLACED 1 line(s) in 1 suite(s): test-zz-placed (1)'
    && saidG.code === null && saidG.out.length === 1 && /^\n\[ci\] PLACED LINE\(S\) test-zz-placed \(1\) — still red/.test(saidG.out[0][1]) && !/SKIPPED LEG/.test(saidG.out[0][1])
    && saidR.code === 1 && / · PLACED 1 line\(s\) in 1 suite\(s\): test-zz-placed \(1\)\n$/.test(redLine) && !/ · SKIP /.test(redLine)
    && C.placedMarkField(legs) === 'placed:1:test-zz-placed=1' && note === '::warning title=ci-placed-reds::fast 1/2 (1): test-zz-placed=1'
    && JSON.stringify(C.placedInNotes([{ title: C.PLACED_TITLE, message: note.split('::')[2] }], 'fast 1/2 node 24')) === JSON.stringify({ placed: [{ name: 'test-zz-placed', n: 1 }] }),
    'L4: a run that used a placed line is said PLACED by name and count — the tier\'s closing («PLACED — …»), the heavy closing, a line per placed suite (never «SKIPPED LEG(S)»), the red line\'s count (never «· SKIP»), the fast marker\'s field, the hosted job\'s note and the mirror\'s reading of it');
  const bare = '\nALL GREEN — fast gate passed in 9s (this working tree)';
  ok(C.placedClosingOf(bare, []) === bare && C.placedMarkField([]) === '' && C.placedAnnotation('fast 1/2', []) === '' && C.fastClosing({ reds: [], skippedLegs: [], env: {} }).out.length === 0
    && C.skipCount(legs) === '' && C.skippedLegsSaid('ci', legs).length === 0,
    'CONTROL: a run with no placed line keeps its words (ALL GREEN, the bare marker, no note), and a placed record is never counted as a skip');
  const notes = (...m) => m.map((message) => ({ title: C.PLACED_TITLE, message }));
  ok(C.placedInNotes([], 'heavy 2/7').placed.length === 0 && C.placedInNotes(notes('heavy 3/7 (1): test-a=1'), 'heavy 2/7').placed.length === 0
    && !!C.placedInNotes(notes('heavy 2/7 (1): test-a=1', 'heavy 2/7 (1): test-b=1'), 'heavy 2/7').err && !!C.placedInNotes(notes('heavy 2/7 (3): test-a=1'), 'heavy 2/7').err
    && !!C.placedInNotes(notes('heavy 2/7 (1):'), 'heavy 2/7').err && !!C.placedInNotes({}, 'heavy 2/7').err,
    'the mirror\'s reading of a job\'s note: none = none placed, another job\'s note is not this one\'s; two notes, a count its names do not make, an empty list or no list is a job it cannot verify');
  // U2 FOLLOW (主开发 r5594): with ENTRIES every job prints its ONE note — «(0):» too — and the writer REQUIRES it (a copy with none: cannot verify),
  // reading every page; an EMPTY table prints nothing (the release's run page) and the writer asks nothing
  const pages = (n) => { const asked = []; const gh = (p) => { asked.push(p); const k = Number((/&page=(\d+)$/.exec(p) || [])[1]); return k && k <= n ? { json: Array.from({ length: k < n ? 100 : 3 }, (_, i) => ({ title: 'x', message: `p${k}-${i}` })) } : { json: [] }; };
    return { r: C.annotationPages(gh, 'repos/o/r/check-runs/1/annotations', Array.from({ length: 100 }, (_, i) => ({ title: 'x', message: `p1-${i}` }))), asked }; };
  const p3 = pages(3), short1 = C.annotationPages(() => ({ err: 'never asked' }), 'repos/o/r/check-runs/1/annotations', [{ title: 'x', message: 'one' }]), endless = pages(99);
  ok(C.placedAnnotation('fast 1/2', [], { always: true }) === '::notice title=ci-placed-reds::fast 1/2 (0):' && C.placedAnnotation('fast 1/2', []) === ''
    && JSON.stringify(C.placedInNotes(notes('fast 1/2 (0):'), 'fast 1/2', { required: true })) === JSON.stringify({ placed: [] })
    && /no «ci-placed-reds» annotation for fast 2\/2 .*a re-run copy carries none/.test(C.placedInNotes(notes('fast 1/2 (0):'), 'fast 2/2', { required: true }).err || '')
    && C.placedInNotes(notes('fast 1/2 (0):'), 'fast 2/2').placed.length === 0
    && !!p3.r.json && p3.r.json.length === 203 && p3.asked.length === 2 && !!short1.json && short1.json.length === 1 && /more than 3000 annotations/.test(endless.r.err || '') && endless.asked.length === 29,
    'U2 FOLLOW: with entries every job\'s note is printed («(0):» too) and REQUIRED — none is a copy the writer cannot verify; without, none = none placed; every page is read (a page of 100 asks the next), bounded at 30 pages');
  { const CI8 = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf8');
    ok(CI8.includes("placedAnnotation(part ? `fast ${part.i}/${part.n}` : 'fast', skippedLegs, { always: placedTable.entries.length > 0 })")
      && CI8.includes("placedAnnotation(shard ? `heavy ${shard.i}/${shard.n}` : 'heavy', placedLegs, { always: placedTable.entries.length > 0 })")
      && CI8.includes('  const placedOn = placedAt.entries.length > 0;\n') && CI8.includes('  if (placedOn) for (const job of (j.json.jobs || []).filter(')
      && CI8.includes('      const pn = placedInNotes(a.json, job.name, { required: true });') && CI8.includes('    const pn = placedInNotes(pg.json, job.name, { required: true });'),
      'WIRING: both runners print the always-on note when their table holds entries; the writer reads the COMMIT\'s table and asks the placed notes — and the other jobs — only when it holds entries, each REQUIRED'); }
  const HX = 'a'.repeat(40), hm = { kind: 'green', sha: HX, mtimeMs: 2000, scope: 'full', placed: [{ name: 'test-zz-h', n: 2, lines: [] }] };
  const ag = C.heavyAlreadyGreen({ markers: [hm], sha: HX, full: HX, commitTimeMs: 1000, scope: 'full', now: 3000 }), agBare = C.heavyAlreadyGreen({ markers: [{ ...hm, placed: undefined }], sha: HX, full: HX, commitTimeMs: 1000, scope: 'full', now: 3000 });
  const vrec = { sha: 'b'.repeat(40), attempt: 1, selected: ['test-zz-x'], jobs: ['heavy 1/7'] };
  const vs = C.heavyVerdictSaid({ ...vrec, placedOnRunner: [{ job: 'fast 1/2', name: 'test-zz-f', n: 1 }] }, 9, '/m/x.mirror.green'), vsBare = C.heavyVerdictSaid(vrec, 9, '/m/x.mirror.green');
  ok(!ag.skip && /PASSED WITH PLACED LINES · PLACED 2 line\(s\) in 1 suite\(s\): test-zz-h \(2\)/.test(ag.why) && agBare.skip === true
    && /PASSED WITH PLACED LINES \(not a green of those suites\) for b{40} .* — PLACED 1 line\(s\) on the runner: test-zz-f \(1, fast 1\/2\)/.test(vs) && !/is green/.test(vs) && / is green for b{40}/.test(vsBare),
    'L4: the heavy readers — a green that passed with placed lines is no «already green» (the tier runs again), and the mirror\'s verdict line says PASSED WITH PLACED LINES by name, count and job, never «is green»; CONTROL: without them both read as before');
  // (3) THE WIRING: both gates read the GATED tree's own table and hand the verdict only its HONOURED entries, before the retry; a red result
  //     carries every egress row and how it ended; both closings go through placedClosingOf, the markers carry the records, a placed time is no reading
  const CI = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf8');
  const fastG = CI.slice(CI.indexOf('async function fastGate('), CI.indexOf('function writeGreenMarker(')), heavyG = CI.slice(CI.indexOf('async function heavyGate('));
  const heavyAsk = heavyG.indexOf('const pl = !r.ok ? placedVerdict(s, r, placedTable.honoured) : null;'), heavyRetry = heavyG.indexOf('RETRY ONCE.');
  const L0 = CI.indexOf('export async function runFastLanes('), lanes = CI.slice(L0, L0 + 7000), red0 = CI.slice(CI.indexOf('export function runSuiteAsync('), CI.indexOf('function runSecretScan('));
  ok(/const placedTable = placedRedsAt\(runRoot\);/.test(fastG) && /placed: \(s, r\) => placedVerdict\(s, r, placedTable\.honoured\),/.test(fastG)
    && /const placedTable = placedRedsAt\(runRoot\), placedLegs = \[\];/.test(heavyG) && heavyAsk > 0 && heavyAsk < heavyRetry
    && lanes.indexOf('if (failDir) writeFailLog(failDir, sha, s, r, 1);') > 0 && lanes.indexOf('if (failDir) writeFailLog(failDir, sha, s, r, 1);') < lanes.indexOf('const pl = placed ? placed(s, r) : null;')
    && lanes.indexOf('const pl = placed ? placed(s, r) : null;') < lanes.indexOf('const no = stoppedBy ?') && (CI.match(/placedRedsAt\(/g) || []).length === 3
    && red0.includes('...(egressRows.length ? { egress: egressRows } : {})') && red0.includes('exit: { status, signal: signal || null, error: error ?')
    && /closingSay\(skippedLegs, console\.log\)\(`\\nALL GREEN — fast gate/.test(fastG) && fastG.includes('else writeGreenMarker(skippedLegs);')
    && heavyG.includes("console.log('\\n' + placedClosingOf(verdict, placedLegs) + (scope === 'affected'") && heavyG.includes('placed: placedLegs.length ? placedLegs.map(')
    && /ms: Object\.fromEntries\(timings\.filter\(\(t\) => !t\.placed\)/.test(CI),
    "the wiring: both gates read the GATED tree's own table and hand placedVerdict only its HONOURED entries, before the retry (the fast lanes after the first fail log); a red result carries every egress row and how it ended; both closings go through placedClosingOf; the fast marker gets the run's records, the heavy marker its placed list; a placed run's time is no reading");
  // (4) L3 — THE READER JUDGES AS THE CENSUS, at the tree's own version: a whole entry is honoured; a law suite's, an expired, a malformed
  //     one excuse nothing; a table that cannot be read honours nothing; a tree whose version is no version honours no entry
  const fast0 = SUITES.find((x) => x.tier === 'fast' && !C.placedNever(x.name)).name, V = '2.369.10', L2ND = 'a second planted line, expired, reads at its own bound now';
  const base = { suite: fast0, line: LINE, placed: 'a lane line by name', owner: 'lane zz, row B-0000', since: V };
  const tree = (entries, version = V, raw = null) => { const d = mktmp('placed'); fs.mkdirSync(path.join(d, 'scripts', 'fixtures'), { recursive: true });
    fs.writeFileSync(path.join(d, 'package.json'), JSON.stringify({ version })); if (entries || raw) fs.writeFileSync(path.join(d, C.PLACED_REDS_FILE), raw || JSON.stringify({ entries })); return d; };
  const read = C.placedRedsAt(tree([base, { ...base, suite: 'test-vendor-whitelist' }, { ...base, line: L2ND, since: '2.369.8' }, { ...base, line: L2ND + ' (no owner)', owner: '' }]));
  const said = C.placedTableSaid(read), S0 = { name: fast0 };
  ok(read.entries.length === 4 && read.honoured.length === 1 && read.honoured[0].line === LINE && read.refused.length === 3 && read.version === V
    && /4 entries — 1 honoured, 3 REFUSED/.test(said) && /LAW suite/.test(said) && /THIRD release/.test(said) && /no owner/.test(said)
    && !!C.placedVerdict(S0, red(closed(1, `  ✗ ${LINE} 1`)), read.honoured) && C.placedVerdict(S0, red(closed(1, `  ✗ ${L2ND} 1`)), read.honoured) === null
    && C.placedVerdict({ name: 'test-vendor-whitelist' }, red(ONE), read.honoured) === null,
    `L3: the reader judges each entry as the census does, at the tree's own version — the whole entry is honoured; the law suite's, the expired one and the malformed one are REFUSED by name and excuse nothing (${said.slice(0, 160)}…)`);
  const unread = C.placedRedsAt(tree(null, V, '{ not json')), none = C.placedRedsAt(tree(null)), noVer = C.placedRedsAt(tree([base], 'next'));
  ok(unread.honoured.length === 0 && /cannot be read/.test(unread.unreadable) && /placed reds: .* no entry is honoured/.test(C.placedTableSaid(unread))
    && none.entries.length === 0 && !none.unreadable && C.placedTableSaid(none) === ''
    && noVer.honoured.length === 0 && noVer.refused.length === 1 && /age cannot be judged/.test(noVer.refused[0].problems.join(' ')),
    'L3: a table that cannot be read honours NOTHING (said), no table is an empty one (nothing said), and a tree whose own version is no version honours no entry (its age cannot be judged)');
  // THE RED: a mutant copy without the cure's guards (exit status, trace, law name, the reader's judge) places the L1 / L3 scenes and honours every entry
  const GUARDS = ['  if (ex.status !== 1 || ex.signal || ex.error) return null;', '  if (UNCAUGHT_TRACE.test(full)) return null;', " || !entries.length || placedNever(s.name)) return null;", '    if (f.problems.length) out.refused.push({ entry: e, problems: f.problems });\n    else {'];
  const there = GUARDS.filter((g) => CI.split(g).length === 2);
  ok(there.length === GUARDS.length, `the mutant's ${GUARDS.length} anchors are each in scripts/ci.mjs once (${there.length})`);
  const { anchored } = await import('./scratch.mjs');
  const MUT = anchored(anchored(anchored(anchored(CI, GUARDS[0], '  // (the exit guard, gone)', 'U2 L1: the exit guard'), GUARDS[1], '  // (the trace guard, gone)', 'U2 L1: the trace guard'),
    GUARDS[2], ' || !entries.length) return null;', 'U2 L3: the law name'), GUARDS[3], '    {', 'U2 L3: the reader\'s judge');
  const OLD = await import(pathToFileURL(mutantCopies('cigate8l-placed', REPO).write('scripts/ci.mjs', MUT, 'u2-unguarded')).href);
  const oldRead = OLD.placedRedsAt(tree([base, { ...base, suite: 'test-vendor-whitelist' }, { ...base, line: L2ND, since: '2.369.8' }]));
  ok(!!OLD.placedVerdict(S, red(ONE, { err: TRACE, lastAny: '1 FAILED (3 passed)' }), E) && !!OLD.placedVerdict(S, red(ONE, { exit: { status: 3 } }), E) && !!OLD.placedVerdict({ name: 'test-vendor-whitelist' }, red(ONE), [{ ...E[0], suite: 'test-vendor-whitelist' }])
    && oldRead.honoured.length === 3,
    'RED CONTROL: without the guards a trace before an exit handler\'s closing, a late exit 3 and a law suite\'s entry are PLACED, and the reader honours the law suite\'s and the expired entry — red for L1 and L3');
  // M6 (the reader's round): a FULL heavy run that passed with placed lines is no FULL green — the daily net owes a full tier, said
  { const md = mktmp('placed-full'), SX = 'c'.repeat(40), now = Date.now();
    const put = (placed) => fs.writeFileSync(path.join(md, `${SX}.green`), JSON.stringify({ sha: SX, result: 'green', failed: [], scope: 'full', suites: 3, endedAt: now - 60000, ms: 1000, ...(placed ? { placed } : {}) }));
    put([{ name: 'test-zz-h', n: 1, lines: [] }]); const withP = C.fullTierDue(md, now); put(null); const bare = C.fullTierDue(md, now);
    ok(withP.due === true && /PASSED WITH PLACED LINES · PLACED 1 line\(s\) in 1 suite\(s\): test-zz-h \(1\)/.test(withP.why) && bare.due === false,
      `L4: a FULL heavy run that passed with placed lines is no FULL green — the daily net owes a full tier and says why (${withP.why}); CONTROL: the same run with none is the full green it was`); }
  // M7: the ⚙ Diagnostics report reads the heavy markers — the route carries the placed count, the row reads PLACED (n), never GREEN
  const OPS = fs.readFileSync(path.join(REPO, 'src', 'server', 'ops-routes.js'), 'utf8'), FLOWS = fs.readFileSync(path.join(REPO, 'src', 'lib', 'setup-flows.js'), 'utf8');
  const panelSays = (x) => x.includes("r.result === 'green' ? (r.placed ? `PLACED (${Number(r.placed)})` : 'GREEN')");
  ok(OPS.includes('placed: Array.isArray(rec.placed) ? rec.placed.reduce((a, x) => a + (Number(x && x.n) || 0), 0) : 0 };') && panelSays(FLOWS)
    && !panelSays("<td><b>${r.result === 'green' ? 'GREEN' : r.result === 'skipped' ? 'SKIP' : 'RED'}</b></td>"),   // stale-pins: kept (the row as it was — the control's own text)
    'L4: the Diagnostics report — /api/ci-heavy carries the placed count of each run, and its row reads PLACED (n) for a green that passed with placed lines; CONTROL: the row as it was (GREEN for every green) is refused by the pin');
  // THE CENSUS: the tree's own table, every fault of an entry by name — red at the THIRD release, said at the second
  const ver = JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf8')).version;
  const table = JSON.parse(fs.readFileSync(path.join(REPO, C.PLACED_REDS_FILE), 'utf8'));
  const real = C.placedRedsFindings(table.entries, { suites: SUITES, version: ver });
  for (const n of real.notes) console.log('    ' + n);
  ok(Array.isArray(table.entries) && !real.problems.length, `the placed-reds table (${C.PLACED_REDS_FILE}): ${table.entries.length} entr${table.entries.length === 1 ? 'y' : 'ies'}, every one whole, of a row of the table that is no law suite, a LINE, and not past its second release at ${ver}${real.problems.length ? ' — ' + real.problems.join(' · ') : ''}`);
  // the controls are planted against a FIXED release (2.369.10), so a minor's first patch never breaks them
  const planted = {
    'a field missing': [{ ...base, owner: '' }], 'a suite no row names': [{ ...base, suite: 'test-zz-no-such-suite' }], 'a line too short (a suite, not a line)': [{ ...base, line: 'short' }],
    'a since that is no version': [{ ...base, since: 'soon' }], 'the same line twice': [base, { ...base }], 'red at the third release': [{ ...base, since: '2.369.8' }],
    'placed at an earlier minor': [{ ...base, since: '2.368.40' }], 'a since in the future': [{ ...base, since: '2.369.11' }],
    ...Object.fromEntries(LAWS.map((n) => [`the law suite ${n}`, [{ ...base, suite: n }]])),
  };
  const missed = Object.entries(planted).filter(([, es]) => !C.placedRedsFindings(es, { suites: SUITES, version: V }).problems.length).map(([k]) => k);
  const lawWords = LAWS.filter((n) => !C.placedRedsFindings([{ ...base, suite: n }], { suites: SUITES, version: V }).problems.some((p) => p.includes(`${n} is a LAW suite`)));
  const second = C.placedRedsFindings([{ ...base, since: '2.369.9' }], { suites: SUITES, version: V }), noVersion = C.placedRedsFindings([base], { suites: SUITES, version: '' });
  ok(!missed.length && !lawWords.length && !second.problems.length && second.notes.length === 1 && noVersion.problems.length === 1 && !C.placedRedsFindings([base], { suites: SUITES, version: V }).problems.length,
    `CONTROL: every fault of an entry is red by name (${Object.keys(planted).join(', ')}${missed.length ? ' — NOT RED: ' + missed.join(', ') : ''}${lawWords.length ? ' — NOT NAMED A LAW SUITE: ' + lawWords.join(', ') : ''}); no version is red; the second release is said, not red; a whole entry of this release passes`);
  // THE TAKE'S LINE (--placed-delta): what the gated range did to the table — the entries that came, went, or moved their since
  const L3RD = 'a third planted line, it came in this range at its own bound';
  const d0 = C.placedTableDelta([base], [{ ...base, since: '2.369.11' }, { ...base, line: L3RD }]), dSame = C.placedTableDelta([base], [base]);
  ok(d0.came.length === 1 && d0.went.length === 0 && d0.moved.length === 1 && d0.moved[0].was === V && C.placedTableDelta([base], []).went.length === 1
    && /^\[ci\] placed reds over a\.\.b: 1 came, 0 went, 1 moved its since — 2 entries at the tip · CAME /.test(C.placedDeltaSaid('a..b', d0, 2)) && / · MOVED .* since 2\.369\.10 → 2\.369\.11/.test(C.placedDeltaSaid('a..b', d0, 2))
    && dSame.came.length + dSame.went.length + dSame.moved.length === 0 && /0 came, 0 went, 0 moved its since — 1 entry at the tip$/.test(C.placedDeltaSaid('a..b', dSame, 1))
    && /if \(arg\('placed-delta'\)\) return exitFlushed\(placedDeltaVerb\(str\('range'\)\)\);/.test(CI) && /const CI_FLAGS = Object\.freeze\(\[[^\]]*'placed-delta',[^\]]*'range',/.test(CI),
    'the take\'s line (`ci.mjs --placed-delta --range=<base>..<tip>`, a verb of the CLI): the entries that came, went, or MOVED their since (a since moved forward is said); CONTROL: an unchanged table says 0, 0, 0');
}

console.log('\n§8j an isolated fast run NAMES the gated commit\'s own fast rows that the running table does not run (主开发 r3754 / r3758)');
// An isolated fast tier takes its ROWS from the running table and its SOURCES from the gated commit: a release pushed from an
// older production checkout ran 850 of the release's 881 fast rows (2.369.418). The step now reads the gated commit's own table as
// TEXT and says, by name, the rows it did not run: in its opening line, under it, and on every closing line; an unreadable table is
// said, never a red and never a zero.
{
  const ci = await import('./ci.mjs');
  const T = (rows) => `export const SUITES = [\n${rows}\n];\nexport const EXCLUDED = [];\n`;
  const same8j = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const row = (n, tier) => `  { name: '${n}', tier: '${tier}', why: 'in-process · 1 s' },`;
  const BOOM = "  { name: 'test-zz-boom', tier: 'heavy', why: (() => { throw new Error('the gated table was evaluated'); })() },";   // a planted row: evaluating the array throws
  const running = [{ name: 'test-a', tier: 'fast' }, { name: 'test-b', tier: 'fast' }, { name: 'test-d', tier: 'heavy' }, { name: 'test-h', tier: 'heavy' }];
  // (1) the PURE reader over planted tables
  const g = ci.fastTableGap(running, T([row('test-a', 'fast'), row('test-c', 'fast'), row('test-d', 'fast'), row('test-h2', 'heavy'), "  { name: 'test-u', reads: ['src/'], tier: 'fast', why: 'x' },"].join('\n')));
  ok(g.ok === true && g.gatedFast === 3 && g.notRun.join(' ') === 'test-c test-d' && g.unknown.join(' ') === 'test-u',
    `PURE fastTableGap: a newer fast row and a row the running table has as heavy are NOT RUN; a newer heavy row and the running rows the gated table dropped are not named; a row shape the reader does not know is said apart (${JSON.stringify(g)})`);
  const same = ci.fastTableGap(running, T([row('test-a', 'fast'), row('test-b', 'fast'), row('test-d', 'heavy')].join('\n')));
  ok(same.ok === true && same.notRun.length === 0 && same.unknown.length === 0, `CONTROL: the running table's own rows name nothing (${JSON.stringify(same)})`);
  const noTable = ci.fastTableGap(running, 'export const OTHER = [];\n'), noText = ci.fastTableGap(running, null);
  ok(noTable.ok === false && noText.ok === false && noTable.notRun.length === 0, 'PURE fastTableGap: a text with no SUITES array, or no text at all, is an UNREADABLE table (ok false), never a gap of zero');
  const empty = ci.fastTableGap(running, T('')), helper = ci.fastTableGap(running, T("  row('test-c', 'fast'),")), spread = ci.fastTableGap(running, T([row('test-a', 'fast'), '  ...MORE_ROWS,'].join('\n'))), words = ci.fastTableGap(running, T("  { name: 'test-a', tier: 'fast', why: 'in-process · see ...later rows' },"));
  const mixed = ci.fastTableGap(running, T([row('test-a', 'fast'), "  row('test-c', 'fast'),"].join('\n'))), afterBracket = ci.fastTableGap(running, "export const SUITES = [...MORE_ROWS,\n" + row('test-c', 'fast') + "\n];\n");
  ok(empty.ok === false && helper.ok === false && spread.ok === false && mixed.ok === false && afterBracket.ok === false && words.ok === true && words.notRun.length === 0,
    'PURE fastTableGap: an EMPTY SUITES array, rows made by a helper (none read, or some beside read rows) and a row spread in from code (on its line, or right after the «[») are UNREADABLE too: their rows are not all known, never «every one in the running table»; a «...» inside a row\'s words is no spread (CONTROL)');
  // (2) the PURE words: the count and the names cut with «and N more», the whole list apart, NOT RUN BY THIS STEP in plain words
  const many = Array.from({ length: 14 }, (_, i) => `test-n${String(i).padStart(2, '0')}`);
  const w = ci.fastGapWords({ ok: true, gatedFast: 40, notRun: many, unknown: [] }, { shown: 12 });
  ok(/^14 fast row\(s\) of the gated commit's own table \(40 fast rows\) were NOT RUN BY THIS STEP/.test(w.head) && w.tail.includes('NOT RUN BY THIS STEP') && w.tail.includes('test-n11 and 2 more') && !w.tail.includes('test-n12')
    && many.every((n) => w.list.includes(n)) && /the commit's own table runs only where its own ci\.mjs runs the tier: the hosted fast jobs of a push to master or ci\/\*\* or of a pull request, the cut's whole tier/.test(w.tail),
    `PURE fastGapWords: the closing words carry the count and 12 names «and 2 more», the whole list is its own line, and the cover is said (${w.tail.slice(0, 140)}…)`);
  const un = ci.fastGapWords({ ok: false, gatedFast: 0, notRun: [], unknown: [] });
  const UN = "the gated commit's own table could not be read: the rows this step did not run are not known";
  ok(un.head === UN && un.tail === UN && un.list === '', 'PURE fastGapWords: an unreadable table is said in BOTH the opening and the closing words, never silent and never zero');
  const both = ci.fastGapWords({ ok: true, gatedFast: 5, notRun: ['test-p'], unknown: ['test-q'] });
  ok(/NOT RUN BY THIS STEP[^;]*: test-p; 1 row\(s\) of the gated commit's table have a shape this reader does not know[^;]*: test-q \(/.test(both.tail),
    `PURE fastGapWords: a fast row not run and a row of an unknown shape keep their OWN names after their own words (${both.tail.slice(0, 220)}…)`);
  const redGap = ci.fastClosing({ reds: ['test-r'], env: {}, gap: w.tail }), redNone = ci.fastClosing({ reds: ['test-r'], env: {} });
  ok(redGap.code === 1 && redGap.out.some(([k, l]) => k === 'err' && l.startsWith('\n✗ test-r — apart from these reds, 14 fast row(s)') && l.includes('NOT RUN BY THIS STEP') && l.includes('— release gate is RED, do not push'))
    && same8j(redNone.out, [['err', '\n✗ test-r — release gate is RED, do not push\n']]),
    'PURE fastClosing: an isolated run\'s RED closing line itself carries the gap (before «release gate is RED», so it still ends with the skip count); with no gap the line is as it was');
  const none = ci.fastGapWords({ ok: true, gatedFast: 2, notRun: [], unknown: [] }), inPlace = ci.fastGapWords(null);
  ok(none.tail === '' && /2 fast rows, every one in the running table/.test(none.head) && inPlace.head === '' && inPlace.tail === '' && inPlace.list === '',
    'PURE fastGapWords: no gap adds nothing to a closing line (the opening says the table was read); an in-place run (one table) says nothing');
  // (3) A SCRATCH PAIR OF COMMITS through the same git show road: the gated table's text THROWS if it is ever imported or run
  const THROWS = "throw new Error('the gated table was imported');\nprocess.exit(9);\n";
  const repo = makeRepo('fastgap');
  const textA = THROWS + T([row('test-zz-a', 'fast'), row('test-zz-b', 'fast'), BOOM].join('\n'));
  const A = commit(repo, 'scripts/ci.mjs', textA, 'A: the running table');
  const textB = THROWS + T([row('test-zz-a', 'fast'), row('test-zz-b', 'fast'), row('test-zz-new', 'fast'), BOOM].join('\n'));
  const B = commit(repo, 'scripts/ci.mjs', textB, 'B: one fast row more');
  commit(repo, 'scripts/test-zz-new.mjs', "console.log('ok');\n", 'B2: its suite');
  const B2 = git(repo, ['rev-parse', 'HEAD']);
  const tableOf = (text) => [...ci.tableTiersOf(text).tiers].map(([name, tier]) => ({ name, tier }));
  const atB = ci.fastTableGapAt(repo, B2, tableOf(textA)), ctl = ci.fastTableGapAt(repo, B2, tableOf(textB)), atA = ci.fastTableGapAt(repo, A, tableOf(textA));
  git(repo, ['rm', '-q', 'scripts/ci.mjs']); git(repo, ['commit', '-q', '-m', 'C: no table']);
  const C = git(repo, ['rev-parse', 'HEAD']);
  const atC = ci.fastTableGapAt(repo, C, tableOf(textA)), atNone = ci.fastTableGapAt(repo, '0123456789abcdef0123456789abcdef01234567', tableOf(textA));
  ok(atB.ok === true && atB.notRun.join(' ') === 'test-zz-new' && atB.gatedFast === 3 && B !== B2,
    `SCRATCH PAIR: the commit with one fast row more, read through git show against the older running table, names exactly that row (${JSON.stringify(atB)}); its text throws if imported or its array evaluated, and nothing threw`);
  ok(ctl.ok === true && ctl.notRun.length === 0 && atA.ok === true && atA.notRun.length === 0,
    'CONTROL: the same commit against its own table, and the older commit against its own, name nothing');
  ok(atC.ok === false && atNone.ok === false, 'SCRATCH PAIR: a commit with no scripts/ci.mjs, and a sha the repository does not have, are UNREADABLE tables (ok false), never a gap of zero');
  // (4) THE ANCHOR: fastGate reads the gap when isolated and carries it on its opening line, its list line and every closing line;
  // the reader imports and runs nothing of the gated commit
  const CI_TEXT = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf8');
  const wired = (src) => {
    const a = src.indexOf('async function fastGate('), b = src.indexOf('\nfunction writeGreenMarker', a);
    if (a < 0 || b < 0) return false;
    const body = src.slice(a, b);
    return body.includes('const gapW = fastGapWords(isolate ? fastTableGapAt(repo, sha) : null);')
      && /release gate — FAST tier[^\n]*\$\{gapW\.head \?/.test(body) && body.includes('if (gapW.list) console.log(gapW.list);')
      && /ALL GREEN — fast gate[^\n]*\$\{subject\}\$\{gapW\.tail \? ` — BUT \$\{gapW\.tail\}` : ''\}\$\{absent\.length \?/.test(body)
      && (body.match(/NO VERDICT — the fast tier could not gate[^\n]*\$\{gapW\.tail \?/g) || []).length === 2
      && /const closing = fastClosing\(\{[^\n]*, gap: gapW\.tail \}\);/.test(body)
      && /✗ build FAILED — release gate is RED, do not push\$\{gapW\.tail \? ` — \$\{gapW\.tail\}` : ''\}\\n`\); return 1; \}/.test(body)
      && /✗ secret-scan RED — release gate is RED, do not push [^\n]*\$\{gapW\.tail \? ` — \$\{gapW\.tail\}` : ''\}\\n`\); return 1; \}/.test(body);
  };
  const r0 = CI_TEXT.indexOf('export function fastTableGap('), r1 = CI_TEXT.indexOf('export function fastGapWords(', r0);
  const reader = r0 > 0 && r1 > r0 ? CI_TEXT.slice(r0, r1) : '';
  ok(wired(CI_TEXT) && reader !== '' && !/\bimport\(|\brequire\(|\bexec(?:File)?(?:Sync)?\(|\bspawn\(|\beval\(|\bnew Function\b|\bvm\.|process\.execPath|\bfork\(/.test(reader) && (reader.match(/spawnSync\(/g) || []).length === 1 && (reader.match(/spawnSync\('git'/g) || []).length === 1,
    'ANCHOR: fastGate reads the gated table when isolated and says the gap on its opening line, its list line and ON every closing line (green, the two no-verdict lines, the red closing, a failed build, a red secret scan); the reader runs only git show (no import, require, eval, Function, vm, exec, fork or node child)');
  ok(!wired(CI_TEXT.replace('fastGapWords(isolate ? fastTableGapAt(repo, sha) : null)', 'fastGapWords(null)')) && !wired(CI_TEXT.replace(" — BUT ${gapW.tail}", ''))
    && !wired(CI_TEXT.replace('if (gapW.list) console.log(gapW.list);', '')) && !wired(CI_TEXT.replace(', gap: gapW.tail });', ' });')),
    'CONTROL: the step that never reads the gated table, an ALL GREEN line without the gap, a run without the list line, or a red closing without the gap is refused by the anchor');
}
// ── §8k THE NAMED FAST SET (--fast-only; lane bl-ci, 主开发 r5490 / r5499 / r5501 — U1a): step A's set on the production checkout runs through
// the fast gate's own road — the build, the tree's secret scan, the same lane, one suite at a time. Every fault of its list is refused BY
// NAME before anything runs (it never falls back to the whole tier); its opening, green and red lines are of their own kind, so no reader of
// a whole tier's line or marker takes them for one; it writes no green marker; and with the switch absent the gate's own lines stand byte
// for byte. Each law a leg and a computed red (an implementation planted wrong, or the reader handed the wrong line).
console.log('\n§8k the named fast set (--fast-only): refused by name before anything runs, its own lines, no marker, nothing changed without it');
{
  const C = await import('./ci.mjs');
  const fastRows = SUITES.filter((r) => r.tier === 'fast'), heavyRow = SUITES.find((r) => r.tier === 'heavy'), excluded = EXCLUDED[0] && EXCLUDED[0].name;
  const [f1, f2] = [fastRows[0].name, fastRows[1].name];
  // (1) THE LIST: each fault refused BY NAME, a good list taken whole — a checker over an implementation, so a planted one is red
  const faultsOf = (impl) => {
    const out = [], want = [['', /empty/], [' , ,', /parses to no name/], [`${f1},${f1}`, /named twice/], [heavyRow.name, /heavy suite/], ['test-zz-no-such-suite', /no fast row/]];
    if (excluded) want.push([excluded, /no fast row/]);
    for (const [spec, re] of want) { const r = impl(spec); if (!r || !r.refusal || !re.test(r.refusal) || r.names) out.push(`«${spec}» not refused by name`); }
    const good = impl(`${f2}, ${f1}`);
    if (!good || good.refusal || JSON.stringify(good.names) !== JSON.stringify([f2, f1])) out.push('a good list not taken whole');
    return out;
  };
  const real = faultsOf((x) => C.fastOnlyNames(x, SUITES));
  const fallsBack = faultsOf((x) => { const r = C.fastOnlyNames(x, SUITES); return r.refusal && /empty|parses/.test(r.refusal) ? { names: fastRows.map((y) => y.name) } : r; });   // PLANTED: an empty list runs the whole tier
  const dropsHeavy = faultsOf((x) => { const r = C.fastOnlyNames(x, SUITES); return r.refusal && /heavy/.test(r.refusal) ? { names: [] } : r; });   // PLANTED: a heavy name dropped in silence
  ok(!real.length, `--fast-only's list: an empty one, one that parses to no name, a name twice, a heavy name, an unknown or an excluded name — each refused BY NAME; a good list taken whole${real.length ? ' — ' + real.join(' · ') : ''}`);
  ok(fallsBack.length === 2 && dropsHeavy.length === 1, `CONTROL: a list that falls back to the whole tier is red by name (${fallsBack.length} of 2), and a heavy name dropped in silence (${dropsHeavy.length} of 1)`);
  // (2) THE DISPATCHER refuses BEFORE anything runs: beside any other mode, the switch twice, the switch with no list
  const A = (...a) => C.fastOnlyArgs(a, SUITES);
  const combos = [['--fast-only=' + f1, '--heavy'], ['--fast-only=' + f1, '--fast-part=1/2'], ['--fast-only=' + f1, '--only=' + heavyRow.name], ['--fast-only=' + f1, '--fast-only=' + f2], ['--fast-only'], ['--fast-only', '--isolate'], ['--fast-only=' + f1, '--markers=/tmp/vs-zz-markers']];
  const missed = combos.filter((a) => !A(...a).refusal);
  ok(!missed.length && A('--isolate').given === false && JSON.stringify(A('--isolate', '--fast-only', `${f1},${f2}`).names) === JSON.stringify([f1, f2]),
    `the dispatcher refuses a named set beside another mode, given twice, or with no list, before anything runs; without it nothing is given${missed.length ? ' — NOT refused: ' + missed.map((a) => a.join(' ')).join(' | ') : ''}`);
  const MAIN = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf8'), mainBody = MAIN.slice(MAIN.indexOf('function main(argv) {'));
  const refuseAt = mainBody.indexOf('const fastOnly = fastOnlyArgs(argv);'), firstMode = mainBody.search(/if \(arg\('(?:heavy|list-affected|census|status|hosts|reap)'\)\)/);
  const OWN_CALL = /\n {2}if \(fastOnly\.names\) \{[^\n]*\n {4}fastGate\(\{ sha: str\('sha'\), isolate: !!arg\('isolate'\), keepGoing: !!arg\('keep-going'\), only: fastOnly\.names \}\)\n[^\n]*exitFlushed\(code\)[^\n]*\n {4}return;\n {2}\}\n {2}fastGate\(\{ sha: str\('sha'\), isolate: !!arg\('isolate'\), keepGoing: !!arg\('keep-going'\), part \}\)\n/;
  ok(refuseAt > 0 && firstMode > refuseAt && OWN_CALL.test(mainBody) && /if \(fastOnly\.refusal\) \{[^\n]*return exitFlushed\(2\); \}/.test(mainBody),
    "main reads the named set before its first mode branch and refuses with exit 2; the set has its OWN call, which returns before the tier's call, and the tier's call stands as it was");
  // (3) ITS OWN KIND: today's readers of a whole tier's lines and marker (the push road's step A and push script, quoted) take none of them
  const green = C.fastOnlyGreen({ ran: [f1, f2], secs: 12, sha: 'abcdef1234567890', isolate: true });
  const opening = C.fastOnlyOpening({ names: [f1, f2], tierSize: fastRows.length, isolate: true, sha: 'abcdef1234567890' });
  const red = C.fastClosing({ only: [f1, f2], reds: [f1], env: {}, gap: '2 fast row(s) of the gated commit are not run here' });
  const short = C.fastOnlyShort({ short: ['test-zz-gone'], named: 3, sha: 'abcdef1234567890', gap: '' });
  const WHOLE = [["step A's green", (t) => /^ALL GREEN — fast gate passed in [0-9]+s for /m.test(t)], ["step A's count", (t) => /release gate — FAST tier: build \+ [0-9]+ suites/.test(t)],
    ["the push script's marker check", (t) => String(t).trimStart().startsWith('ALL GREEN — fast gate passed')], ['a red reader', (t) => /release gate is RED/.test(t)]];
  const lines = [green, opening, short, ...red.out.map(([, l]) => l)];
  ok(!/fast tier: build \+ [0-9]+ suites/i.test(opening) && /^named fast set — the build and 2 suites by name/.test(opening),
    `the opening holds no run of «fast tier: build + N suites», with or without the release gate's prefix (${opening.slice(0, 80)})`);
  const taken = WHOLE.filter(([, r]) => lines.some((l) => r(l))).map(([k]) => k);
  const setReader = /^ONLY GREEN — the named fast set of [0-9]+ suite\(s\) passed in [0-9]+s for /m;   // the step-A set twin's own reader
  ok(!taken.length && setReader.test(green) && green.trimEnd().endsWith(`— NOT the fast tier: ${f1}, ${f2}`) && red.code === 1 && red.out.some(([k, l]) => k === 'err' && /apart from these reds, 2 fast row\(s\) of the gated commit are not run here — the NAMED fast set is RED \(not the fast tier\)/.test(l))
    && /SHORT at abcdef12: test-zz-gone did not run[^\n]* 2 of its 3 named suites ran/.test(short) && !setReader.test(short),
    `the named set's opening, green, red and SHORT lines are of their own kind: no whole-tier reader takes one (${taken.join(', ') || 'none'}), the set's own reader takes its green alone; the green names what it ran, the red carries the gap words, the short line names what did not run`);
  const tierLines = ['\nALL GREEN — fast gate passed in 12s for abcdef12 (isolated worktree at the commit being pushed)', 'release gate — FAST tier: build + 925 suites', '\n✗ test-a — release gate is RED, do not push\n'];
  const blind = WHOLE.filter(([, r]) => !tierLines.some((l) => r(l))).map(([k]) => k);
  ok(!blind.length && !setReader.test(tierLines[0]), `CONTROL: every whole-tier reader takes a whole tier's own line (none blind: ${blind.join(', ') || 'none'}), and the set's reader takes none of them`);
  // (4) NO MARKER, and NOTHING CHANGED without the switch: the set's branch returns before the readings record, the ALL GREEN line and the
  // marker; the gate's own lines stand byte for byte; the fast closing without the switch is the tier's own
  const gate = MAIN.slice(MAIN.indexOf('async function fastGate('), MAIN.indexOf('function writeGreenMarker('));   // (U2: it takes the run's records)
  const onlyAt = gate.indexOf('if (only) {   // --fast-only (U1a)'), readingsAt = gate.indexOf('if (!absent.length && !isolate && !part) {'), allGreenAt = gate.indexOf('ALL GREEN — fast gate');
  const KEPT = ['const cut = part ? fastPartPlan(tier, part.n, { sourceOf, root: runRoot }) : null;', 'if (cut) fast = cut.parts[part.i - 1];', 'if (!absent.length && !isolate && !part) {', 'else writeGreenMarker(skippedLegs);',
    "closingSay(skippedLegs, console.log)(`\\nALL GREEN — fast gate${part ? ` part ${part.i}/${part.n}` : ''} passed in", 'hangDir, part, env: process.env, gap: gapW.tail });',
    "console.log(`release gate — FAST tier${part ? ` PART ${part.i}/${part.n}", "    for (const [w, l] of closing.out) (w === 'err' ? console.error : console.log)(l);",
    'const built = runBuild({ cwd: runRoot });', "if (!built.ok) { console.error(`\\n✗ build FAILED — release gate is RED, do not push", 'if (absent.length === fast.length) {'];
  const changed = KEPT.filter((x) => !gate.includes(x)), branch = onlyAt > 0 ? gate.slice(onlyAt, readingsAt) : '';
  const shortAt = gate.indexOf('if (only && (absent.length || skippedByName.length)) {'), tierNoVerdictAt = gate.indexOf('if (absent.length === fast.length) {');
  ok(shortAt > 0 && shortAt < tierNoVerdictAt && /fastOnlyShort\([^\n]*\);\n\s*return 1;/.test(gate.slice(shortAt, tierNoVerdictAt)) && gate.includes('const lanes = only ? 1 : fastLaneCount();'),
    "a named set that ran SHORT is red (exit 1) before the tier's own NO VERDICT paths, and a named set runs ONE suite at a time whatever the lanes' variable says");
  ok(onlyAt > 0 && onlyAt < readingsAt && readingsAt < allGreenAt && /\n\s*return 0;\n\s*\}\n/.test(branch) && !branch.includes('writeGreenMarker') && !changed.length,
    `the named set returns before a whole tier's readings record, its ALL GREEN line and its green marker; the gate's own lines stand byte for byte${changed.length ? ' — CHANGED: ' + changed.join(' | ') : ''}`);
  // THE SELECTION LINE (the U1a round's must): the one line that narrows the tier to the named set — dropped, the switch would run the
  // WHOLE tier under the set's own lines. Its anchor is in the gate once; the pin holds it between the part's cut and the plan; its mutant is refused
  const SELECT = 'if (only) fast = tier.filter((s) => only.includes(s.name));';
  const selected = (g) => { const at = g.indexOf(SELECT); return g.split(SELECT).length === 2 && g.includes('if (cut) fast = cut.parts[') && at > g.indexOf('if (cut) fast = cut.parts[') && at < g.indexOf('const plan = scheduleFastLanes(fast'); };
  ok(gate.split(SELECT).length === 2, gate.split(SELECT).length === 2 ? 'the selection line\'s anchor is in the fast gate once' : 'the anchor of the selection pin is not in the fast gate once — the pin cannot be judged');
  ok(selected(gate) && !selected(gate.replace(SELECT, '')), 'the fast gate narrows the tier to the named set between the part\'s cut and the plan (its pin), and a gate without that line is refused by the pin (its mutant)');
  ok(JSON.stringify(C.fastClosing({ reds: ['test-a'], env: {} }).out) === JSON.stringify([['err', '\n✗ test-a — release gate is RED, do not push\n']]) && C.fastClosing({ reds: [], env: {} }).code === null,
    "without the switch the fast closing is the tier's own, byte for byte");
}

} finally {
  for (const d of tmpDirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
}

report();
