#!/usr/bin/env node
// test-ci-gate-reaper — a PART of THE RELEASE GATE'S OWN GATE (scripts/test-ci-gate.mjs: its head says what the gate guards and why).
// lane fast-tier-ratchet (2026-10-20) split the one 37 s process into seven ≤ 10 s suites, every section's text unchanged;
// the shared kit is scripts/ci-gate-kit.mjs. This part: §9 the scratch-orphan reaper · §9b the singleton Desktop's X server · §9c a scratch root off the arguments · §9d the directory sweep · §10 the launcher once, for real.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { SUITES, EXCLUDED, censusFindings, listSuiteFiles, heavyBlocker, machineGlobalFixtures, defaultLockPath, killedFromOutside, OUTSIDE_SIGNALS, scratchOrphans, extraRootPatterns, scratchRootOf, judgeScratch, liveScratchPaths, SCRATCH_ROOT_RE, REAP_NAMES, reapReport, reapByHand, scratchRootsOf, ROOT_ENV, argvScratchRoots, PRODUCT_ROOT_RE, FAST_DISQUALIFIERS, FAST_MAX_MS, fastRuleFindings, FAST_SUM_CAP_MS , passwdHome } from './ci.mjs';
import { pathToFileURL } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';   // already loaded (ci.mjs and mutant-copy import it): the batch 34 controls' door
import { GIT_REDIRECTORS, gitEnvFrom } from './git-env.mjs';
import { REPO, GIT_ENV, ok, tmpDirs, mktmp, git, makeRepo, commit, STUB_SLICE, stubGateRepo, writeMarker, report } from './ci-gate-kit.mjs'; // the shared kit (lane fast-tier-ratchet: the gate is seven ≤ 10 s parts)
// batch 34 cure (the readers, 09:32Z): two fixtures here lie outside /tmp/vs-* on purpose (the configured-root leg's, the plain
// dir's: the built-in shape must not claim them), where no directory sweep looks — so a signal to the suite removes every
// fixture too, then is raised again (only a SIGKILL can leave them)
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.once(sig, () => { for (const d of tmpDirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } process.kill(process.pid, sig); });
import { REHOME_PREFIX } from './scratch.mjs';
import { SOCKET_BASE_PREFIX, PRODUCT_TMP_NAMES } from './scratch-run.mjs';   // 主开发 r9818 (3): the run's socket folder's prefix   // B-ba47 B2: the re-home root's prefix (§9b')
import { noProcessPid } from './lib/no-process.mjs';   // B-a2fc slice B (§9e): a number no process can hold, for the stand-in table's rows
import { birthRecordsUnder } from './scratch.mjs';   // B-a2fc slice B (§9e, r11581 F1): the real reader, wrapped by a counting one
import { idOf } from './lib/ends-by-identity.mjs';
import { heldEnds } from './lib/held-ends.mjs';   // B-a2fc (主开发 r15612 / r15639): what this suite starts ends by its handle, or by its number AND its start; an end that was not sent is a red
const { endOwn, endKnown, endLed } = heldEnds((name) => ok(false, name));

try {

// ── §9 THE SCRATCH-ORPHAN REAPER (2.369.104) — decided over a FAKE proc root ──
// 2026-09-16: 504 leaked vibespace-device daemons + 552 scratch node processes
// + 2,137 orphaned dtach clients (86 GB, load 15) — every worktree server a
// suite boots spawns a DETACHED device daemon the suite's teardown never sees.
// The rule is evidence-based (a scratch root under /tmp/vs-* AND either the dir
// is gone or every member is unowned and stale); each branch has a row here.
// THE OWNER'S HOME in the reaper fixtures (§9–§9c) is a literal outside /tmp, never `os.homedir()` ("Clear content…"
// verify r3, 2026-09-28): a gate run under a SCRATCH HOME of the product's own /tmp/vs-* shape (the round's rule for
// zero vendor calls) made every "production" process in these fixtures rooted in an EXISTING scratch dir — spared,
// and the reaper leg red on a machine-dependent fact (the runner's HOME), never on the product
const HOME_OF_OWNER = '/home/cigate-owner';
console.log('\n§9 the scratch-orphan reaper');
{
  const root = mktmp('procroot');
  const plain = fs.mkdtempSync(path.join(os.tmpdir(), 'cigate9-plain-')); tmpDirs.push(plain);   // a tmp dir WITHOUT the vs- prefix (this suite's own mktmp dirs are scratch-shaped, deliberately)
  // the scratch dirs are minted under literal /tmp with the vs- prefix (per pid — never a shared name)
  const scratch = (tag) => { const d = fs.mkdtempSync(`/tmp/vs-cigate9-${tag}-${process.pid}-`); tmpDirs.push(d); return d; };
  const sLive = scratch('live'), sOld = scratch('old'), sYoung = scratch('young');
  const sGone = `/tmp/vs-cigate9-gone-${process.pid}-nowhere`;
  ok(SCRATCH_ROOT_RE.test(sLive) && SCRATCH_ROOT_RE.test(sGone) && SCRATCH_ROOT_RE.test(root) && !SCRATCH_ROOT_RE.test(plain), 'the scratch-root shape is the one scripts/scratch.mjs mints (this suite\'s own mktmp dirs included; a tmp dir without the prefix is not it)');
  // B-7f97: THE VERDICT DOES NOT FOLLOW THE MACHINE'S TEMP FOLDER — a test machine gives each suite a private TMPDIR
  // (/tmp/vt-XXXXXX): the kit's mktmp still mints the /tmp/vs-* shape, so a process rooted in one of its dirs names a scratch
  // root (the §9d evidence legs and the session-bus leg stand on it). CONTROL: the kit as it was (os.tmpdir()) under that
  // TMPDIR mints outside the shape — such a dir names no root, the three legs went red there (red)
  {
    const KIT = fs.readFileSync(path.join(REPO, 'scripts/ci-gate-kit.mjs'), 'utf8');
    const IMP = "import { createRequire } from 'node:module';\n", AT = 'fs.mkdtempSync(path.join(SCRATCH_TMP, `vs-cigate-${tag}-`))';
    ok(KIT.includes(IMP) && KIT.includes(AT), 'CONTROL kit-tmp: the patched lines are in ci-gate-kit.mjs');
    const MK = mutantCopies('cigate9-kit', REPO);
    const asWas = await import(pathToFileURL(MK.write('scripts/ci-gate-kit.mjs', KIT.replace(IMP, IMP + "import os from 'node:os';\n").replace(AT, 'fs.mkdtempSync(path.join(os.tmpdir(), `vs-cigate-${tag}-`))'), 'tmpdir')).href);
    const priv = fs.mkdtempSync(path.join(os.tmpdir(), 'cigate9-privtmp-')); tmpDirs.push(priv);
    const before = process.env.TMPDIR; let now = '', then = '';
    try { process.env.TMPDIR = priv; now = mktmp('privtmp'); then = asWas.mktmp('privtmp'); tmpDirs.push(then); } finally { if (before === undefined) delete process.env.TMPDIR; else process.env.TMPDIR = before; }
    ok(SCRATCH_ROOT_RE.test(now) && !now.startsWith(priv + '/') && JSON.stringify(scratchRootsOf({ cwd: path.join(now, 'work') })) === JSON.stringify([now]), `under a private TMPDIR the kit's dir is still scratch-shaped and names its root (${now})`);
    ok(then.startsWith(priv + '/') && !SCRATCH_ROOT_RE.test(then) && scratchRootsOf({ cwd: path.join(then, 'work') }).length === 0, `CONTROL: the kit as it was mints under that TMPDIR — outside the shape, no root named (red) (${then})`);
  }
  const NOW = Date.now(), OLD = NOW - 30 * 60 * 1000;
  const mk = (pid, { name, argv, ppid, cwd, env = {}, born = NOW }) => {
    const d = path.join(root, String(pid)); fs.mkdirSync(d);
    fs.writeFileSync(path.join(d, 'stat'), `${pid} (${name.slice(0, 15)}) S ${ppid} ${pid} ${pid} 0 -1 4194560 0 0 0 0 0 0 0 0 20 0 1 0 12345 0 0`);
    fs.writeFileSync(path.join(d, 'cmdline'), (argv || [name]).join('\0') + '\0');
    fs.writeFileSync(path.join(d, 'environ'), Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\0') + '\0');
    fs.symlinkSync(cwd, path.join(d, 'cwd'));
    fs.utimesSync(d, born / 1000, born / 1000);
  };
  mk(1, { name: 'systemd', argv: ['/usr/lib/systemd/systemd', '--user'], ppid: 0, cwd: '/' });
  mk(100, { name: 'vibespace-device', argv: ['vibespace-device'], ppid: 1, cwd: sGone, env: { HOME: sGone, VIBESPACE_AGENTD_ROOT: sGone + '/agentd-root' }, born: OLD });   // dir gone ⇒ reap (B-1d08: once past the stale floor)
  mk(101, { name: 'vibespace-device', argv: ['vibespace-device'], ppid: 1, cwd: sGone, env: { HOME: sGone } });   // B-1d08 (c): the same shape, YOUNG — a run in flight that removed its dir first, or a stray a suite planted ⇒ spared
  mk(201, { name: 'node', argv: ['node', '/tmp/x/scripts/ci.mjs', '--heavy'], ppid: 1, cwd: sLive, born: OLD });   // a gate RUNNER in its own isolated worktree: never a candidate
  mk(200, { name: 'node', argv: ['node', 'server.js'], ppid: 201, cwd: sLive, born: OLD });                       // its suite's server ⇒ owned ⇒ keep
  mk(202, { name: 'vibespace-device', argv: ['vibespace-device'], ppid: 1, cwd: sLive, env: { HOME: sLive }, born: OLD });   // that server's detached daemon: same root, group has a live member ⇒ keep
  mk(300, { name: 'node', argv: ['node', 'server.js'], ppid: 1, cwd: sOld, born: OLD });                          // dir exists, reparented, 30 min ⇒ reap
  mk(310, { name: 'node', argv: ['node', 'wrapper.js'], ppid: 300, cwd: sOld, born: OLD });                       // child of an orphan (depth 2) ⇒ reap with it
  mk(301, { name: 'node', argv: ['node', 'server.js'], ppid: 1, cwd: sYoung });                                   // reparented but YOUNG ⇒ may be a run in flight ⇒ keep
  const prodCwd = path.join(HOME_OF_OWNER, 'workspace', 'vibespace');   // a checkout under the home dir — NOT `REPO`, which is itself a /tmp/vs-* scratch worktree when this suite runs inside one (an integration worktree, the isolated heavy tier)
  mk(400, { name: 'node', argv: ['node', 'server.js'], ppid: 1, cwd: prodCwd, env: { HOME: HOME_OF_OWNER }, born: OLD });   // PRODUCTION shape: no scratch root ⇒ never a candidate
  mk(500, { name: 'dtach', argv: ['dtach', '-a', sGone + '/data/sockets/cw-1'], ppid: 1, cwd: '/', env: { HOME: sGone }, born: OLD });   // orphan attach client, root via HOME ⇒ reap
  // LANE H VERIFY r1 (2026-09-25): CANDIDACY IS EVIDENCE, NEVER A NAME. The field: two leaked
  // `agent-browser-linux-x64` daemons (ppid systemd --user, cwd a checkout, AGENT_BROWSER_SOCKET_DIR
  // under a GONE /tmp/vs-browser-live-*) and a `headless_shell` were dropped by a name gate that ran
  // BEFORE the roots were read, while `--reap` said "no scratch orphans" (1045 daemons/Chromes, 47 GB).
  const sGone2 = `/tmp/vs-cigate9-gone2-${process.pid}-nowhere`, sGone3 = `/tmp/vs-cigate9-gone3-${process.pid}-nowhere`, sGone4 = `/tmp/vs-cigate9-gone4-${process.pid}-nowhere`;
  mk(601, { name: 'sleep', argv: ['sleep', '3600'], ppid: 1, cwd: sGone, born: OLD });                            // an unlisted name, orphaned under a GONE root ⇒ reap (evidence, whatever the name)
  mk(700, { name: 'agent-browser-linux-x64', argv: ['/opt/ab/bin/agent-browser-linux-x64'], ppid: 1, cwd: sGone, born: OLD });   // the leaked daemon, rooted by its cwd ⇒ reap
  mk(701, { name: 'headless_shell', argv: ['/opt/chrome/headless_shell', '--headless', `--user-data-dir=${sGone2}/prof`, '--no-sandbox'], ppid: 1, cwd: '/', born: OLD });   // a Chrome: cwd `/`, its ONLY root the --user-data-dir ⇒ reap
  mk(702, { name: 'agent-browser-linux-x64', argv: ['/opt/ab/bin/agent-browser-linux-x64'], ppid: 1, cwd: prodCwd, env: { HOME: HOME_OF_OWNER, AGENT_BROWSER_SOCKET_DIR: sGone3 + '/sock', AGENT_BROWSER_PROFILE: sGone3 + '/prof', AGENT_BROWSER_CONFIG: sGone3 + '/cfg.json' }, born: OLD });   // the FIELD shape: cwd a checkout, only the env roots ⇒ reap
  mk(703, { name: 'chrome', argv: ['/opt/chrome/chrome', '--type=renderer'], ppid: 701, cwd: '/', env: { AGENT_BROWSER_SOCKET_DIR: sGone2 + '/sock' }, born: OLD });   // a Chrome child: walks up through its fellow member to init ⇒ reap
  // THE OWNED-SHELL CONTROL (the pin that used to say "an unlisted executable is never a candidate
  // even under a gone scratch root", flipped): a user's shell whose cwd is a deleted scratch dir,
  // parented by a LIVE terminal outside the group, is owned by somebody alive ⇒ never listed.
  mk(610, { name: 'gnome-terminal-server', argv: ['/usr/libexec/gnome-terminal-server'], ppid: 1, cwd: HOME_OF_OWNER, env: { HOME: HOME_OF_OWNER } });
  mk(600, { name: 'zsh', argv: ['zsh'], ppid: 610, cwd: sGone4, env: { HOME: HOME_OF_OWNER }, born: OLD });
  // a suite IN FLIGHT whose own scratch dir is already gone: its server is owned by the live runner ⇒ spared
  mk(110, { name: 'node', argv: ['node', 'server.js'], ppid: 201, cwd: sGone4, born: OLD });
  // the dir EXISTS and the group is stale + unowned: only the executables a suite starts (the name allowlist
  // survives ONLY for this rule — the dir is still there, the name is the one extra fact that it is a suite's)
  mk(320, { name: 'agent-browser-linux-x64', argv: ['/opt/ab/bin/agent-browser-linux-x64'], ppid: 1, cwd: sOld, born: OLD });
  const list = scratchOrphans({ procRoot: root, now: NOW, self: 999999 });
  const pids = list.map((o) => o.pid).sort((a, b) => a - b);
  const EXPECT = [100, 300, 310, 500, 601, 700, 701, 702, 703];
  ok(JSON.stringify(pids) === JSON.stringify(EXPECT), `reaped exactly the gone-dir daemon, the stale orphan tree, the orphan dtach client, the orphans of every name under a gone root and the agent-browser/Chrome shapes (got ${JSON.stringify(pids)})`);
  ok(JSON.stringify(scratchRootsOf({ cwd: '/', env: { AGENT_BROWSER_CONFIG: '/tmp/vs-a-1/c.json', HOME: '/tmp/vs-h-1' }, argv: ['x', '--user-data-dir', '/tmp/vs-u-1/p'] })) === JSON.stringify(['/tmp/vs-h-1', '/tmp/vs-a-1', '/tmp/vs-u-1']) && ROOT_ENV.includes('AGENT_BROWSER_SOCKET_DIR') && ROOT_ENV.includes('AGENT_BROWSER_PROFILE') && ROOT_ENV.includes('AGENT_BROWSER_CONFIG'), 'the ROOTS a process names: cwd, HOME, the device/agentd roots, AGENT_BROWSER_SOCKET_DIR/_PROFILE/_CONFIG and a --user-data-dir (both spellings), in that order');
  ok(['agent-browser-linux-x64', 'headless_shell'].every((n) => list.some((o) => o.name === n && o.why === 'scratch dir gone')) && list.find((o) => o.pid === 702).root === sGone3 && list.find((o) => o.pid === 701).root === sGone2, 'the agent-browser daemon and the headless_shell are BOTH listed \'scratch dir gone\' — one rooted only by env AGENT_BROWSER_SOCKET_DIR (cwd a checkout), one only by --user-data-dir (cwd /)');
  ok(!pids.includes(600), 'THE OWNED-SHELL CONTROL: a `zsh` under a gone scratch root whose parent is a LIVE process outside the group (its terminal) is owned ⇒ never listed');
  ok(!pids.includes(110), 'a gone root lists only what nobody alive outside the group owns: a server its live runner still parents is spared (the next sweep after the runner exits takes it)');
  ok(pids.includes(300) && !pids.includes(320), 'the name allowlist survives ONLY for the not-gone/stale rule: a stale unowned group under an EXISTING dir gives up its node processes, never an unlisted executable');
  ok(list.find((o) => o.pid === 100).why === 'scratch dir gone' && /^orphaned 30 min/.test(list.find((o) => o.pid === 300).why), 'each verdict says which rule fired');
  ok(!pids.includes(200) && !pids.includes(202) && !pids.includes(201), 'a suite in flight (owned by a live runner) keeps its server AND its detached daemon');
  ok(!pids.includes(301), 'a reparented process younger than the stale floor is a possible run in flight and is spared');
  ok(!pids.includes(101) && /^young: /.test((judgeScratch({ procRoot: root, now: NOW, self: 999999 }).spared.find((o) => o.pid === 101) || {}).why || ''), 'B-1d08 (c): a reparented process under a GONE root that is younger than the stale floor is spared too, and says why (incident ①: one fast tier reaped the stray another run\'s suite had just planted under a dir it had already removed)');
  ok(!pids.includes(400), 'the production server (cwd in a checkout, HOME the real home) is never a candidate');
  ok(pids.includes(601) && !REAP_NAMES.has('sleep') && !REAP_NAMES.has('agent-browser-linux-x64'), 'an unlisted executable IS a candidate under a gone scratch root when nobody alive owns it (the name is not evidence; the root and the ownership are)');
  const spared = scratchOrphans({ procRoot: root, now: NOW, self: 999999, staleMs: 24 * 3600 * 1000 });
  ok(!spared.some((o) => o.pid === 300) && !spared.some((o) => o.pid === 100) && !spared.length, 'the stale floor is a parameter, and every rule answers to it (B-1d08 (c)): a 24 h floor spares the reparented tree AND the 30-min-old rows under a gone dir');
  const asSelf = scratchOrphans({ procRoot: root, now: NOW, self: 310 });
  ok(!asSelf.some((o) => o.pid === 310 || o.pid === 300), 'this process and its ancestors are never candidates (a reaper does not reap itself)');
  const wired = fs.readFileSync(path.join(REPO, 'scripts/ci.mjs'), 'utf-8');
  // lane fast-budget (2026-10-04): the fast tier runs over lanes too — its laneWorker sweeps after every suite like the heavy one,
  // and the sync runner this pin used to hold (`const ms = Date.now() - t; try { reapScratchOrphans({}); }`) is gone
  const fastAt = wired.indexOf('async function fastGate('), fastBody = fastAt < 0 ? '' : wired.slice(fastAt, wired.indexOf('\n}\n', fastAt));
  ok(/runSuiteAsync\(/.test(fastBody) && /console\.log\(r\.lines\.join\('\\n'\)\);\n(?:\s*\/\/[^\n]*\n)*\s*try \{ await reapScratchOrphansAsync\(\{\}\); \}/.test(fastBody) && !/function runSuite\(/.test(wired), 'WIRING: every suite of the FAST tier\'s lanes is followed by a sweep (the async twin), and no sync suite runner is left to skip one');
  // r13492 M1: a launch asked on a moved clock is refused by name BEFORE the sweep — it starts nothing, and a reaper reading a moved
  // clock would judge every age span-old; every launch that starts still sweeps first
  ok(/function heavyLaunch\(sha, \{ dir, only, lock, lockWaitMs, range \} = \{\}\) \{\n(?:\s*if \(clockMoved\(\)\) \{ console\.error\(`\[ci:heavy\] not launching: [^\n]*return 2; \}[^\n]*\n)?\s*const d = markerDir\(dir\);\n\s*try \{ reapScratchOrphans\(/.test(wired), 'WIRING: a heavy launch sweeps before it starts');
  // …AND THE LANES (2026-09-16): the heavy tier runs every suite through runSuiteAsync from laneWorker, never through runSuite — the sync pin above would stay green while the lanes reaped nothing (the verifier's integration finding)
  ok(/console\.log\(r\.lines\.join\('\\n'\)\);\n(?:\s*\/\/[^\n]*\n)*\s*try \{ await reapScratchOrphansAsync\(\{\}\); \}/.test(wired), 'WIRING: every LANE sweeps after each suite completes (the async twin — the sync reaper would block the other lanes)');
  ok(typeof (await import('./ci.mjs')).reapScratchOrphansAsync === 'function', '…and the async twin is exported');
  ok(/if \(arg\('reap'\)\)/.test(wired), 'WIRING: `--reap` runs the sweep by hand');
  // B-a965 (2026-09-24): a sweep NAMES EVERY PID IT KILLS. A stray `ci.mjs --help` reaped
  // 34 processes under 22 roots (one of them a lane's own detached servers under
  // /tmp/vs-work) and the log said only which roots — nothing to attribute a dead
  // server to. Each victim carries its command head + ppid; both reapers print
  // one line per pid through the ONE report function.
  const report = reapReport(list);
  ok(report.length === list.length + 1 && /^\[ci\] reaping 9 scratch orphan process\(es\) from 4 finished scratch dir\(s\)/.test(report[0]), `the report is the head line + one line per victim (got ${report.length} lines for ${list.length} victims: ${report[0]})`);
  ok(list.every((o) => report.some((l) => l.includes(`pid ${o.pid} `) && l.includes(o.root) && l.includes(o.why))), 'every victim line names the pid, its root and the rule that fired');
  ok(report.some((l) => /pid 500 \(ppid 1\) dtach: dtach -a \S+cw-1 — root/.test(l)), 'a victim line carries the command head (argv[0..3]) — what the dead process WAS, not only its name');
  ok(/export function reapScratchOrphans\([^)]*\) \{\n\s*const seam = opts\.procRoot \? null : procRootSeam\(\);[^\n]*\n(?:\s*\/\/[^\n]*\n)*\s*const table = seam \|\| opts\.procRoot;[^\n]*\n\s*if \(!hasProcRoot\(table\)\) return \[\];[^\n]*\n\s*const lock = acquireReaperLock\(\{ lockPath, waitMs: lockWaitMs \}\);\n\s*if \(!lock\.ok\) \{ log\(skipLine\(lock\.why\)\);[^\n]*\n\s*if \(seam\) log\(seamLine\(seam\)\);\n\s*try \{\n\s*const list = scratchOrphans\(\{ \.\.\.opts, procRoot: table \}\);\n\s*if \(!list\.length\) return list;\n\s*for \(const line of reapReport\(list\)\) log\(line\);/.test(wired) && /export async function reapScratchOrphansAsync\([^)]*\) \{\n\s*const seam = opts\.procRoot \? null : procRootSeam\(\);[^\n]*\n(?:\s*\/\/[^\n]*\n)*\s*const table = seam \|\| opts\.procRoot;[^\n]*\n\s*if \(!hasProcRoot\(table\)\) return \[\];[^\n]*\n\s*const lock = await acquireReaperLockAsync\(\{ lockPath, waitMs: lockWaitMs \}\);\n\s*if \(!lock\.ok\) \{ log\(skipLine\(lock\.why\)\);[^\n]*\n\s*if \(seam\) log\(seamLine\(seam\)\);\n\s*try \{\n\s*const list = scratchOrphans\(\{ \.\.\.opts, procRoot: table \}\);\n\s*if \(!list\.length\) return list;\n\s*for \(const line of reapReport\(list\)\) log\(line\);/.test(wired), 'WIRING: BOTH reapers (sync + the lanes\' async twin) resolve the test seam first (a refused one throws — verify r1 K7), hand that ONE resolution to the judge (verify r3 T3: announced = judged), take the sweep lock (a skip is said), announce a fake table, then print the per-pid report before the first SIGTERM (B-1d08)');
  // `--reap` BY HAND PRINTS EVERY VICTIM (lane H verify r1): the operator sees what it killed. Driven over a
  // fake proc root whose ONE victim is a real process this suite started (never anything else on the box):
  // a detached `sleep` (reparented, so its reaper is init, not us), named as the field daemon.
  const victim = Number(spawnSync('bash', ['-c', 'sleep 120 >/dev/null 2>&1 & echo $!'], { encoding: 'utf-8' }).stdout.trim());
  const victimId = idOf(victim);   // taken right at its start: the end below never goes by the number alone
  const root2 = mktmp('procroot-reap');
  const mk2 = (pid, { name, argv, ppid, cwd, env = {} }) => { const d = path.join(root2, String(pid)); fs.mkdirSync(d); fs.writeFileSync(path.join(d, 'stat'), `${pid} (${name.slice(0, 15)}) S ${ppid} ${pid} ${pid} 0 -1 4194560 0 0 0 0 0 0 0 0 20 0 1 0 12345 0 0`); fs.writeFileSync(path.join(d, 'cmdline'), (argv || [name]).join('\0') + '\0'); fs.writeFileSync(path.join(d, 'environ'), Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\0') + '\0'); fs.symlinkSync(cwd, path.join(d, 'cwd')); fs.utimesSync(d, OLD / 1000, OLD / 1000); };
  const lock2 = path.join(root2, 'reaper.lock');   // this leg's OWN sweep lock (B-1d08) — never contends with a real tier's sweep
  mk2(1, { name: 'systemd', argv: ['/usr/lib/systemd/systemd', '--user'], ppid: 0, cwd: '/' });
  if (Number.isInteger(victim) && victim > 1) {
    mk2(victim, { name: 'agent-browser-linux-x64', argv: ['/opt/ab/bin/agent-browser-linux-x64'], ppid: 1, cwd: prodCwd, env: { AGENT_BROWSER_SOCKET_DIR: sGone3 + '/sock' } });
    const dryLines = []; reapByHand({ dryRun: true, procRoot: root2, self: 999999, log: (m) => dryLines.push(m) });
    const aliveNow = (p) => { try { process.kill(p, 0); return true; } catch { return false; } };
    ok(dryLines.some((l) => l.includes(`pid ${victim} (ppid 1) agent-browser-linux-x64: /opt/ab/bin/agent-browser-linux-x64 — root ${sGone3} — scratch dir gone`)) && /--dry-run: 1 process\(es\) listed above, none signalled/.test(dryLines[dryLines.length - 1]) && aliveNow(victim), '`--reap --dry-run` prints the per-pid report and signals nothing (the victim still runs)', dryLines);
    const lines = []; reapByHand({ procRoot: root2, self: 999999, log: (m) => lines.push(m), graceMs: 2000, lockPath: lock2 });
    let dead = false; for (let i = 0; i < 40 && !(dead = !aliveNow(victim)); i++) spawnSync('sleep', ['0.05']);
    ok(/^\[ci\] reaping 1 scratch orphan process\(es\) from 1 finished scratch dir\(s\)/.test(lines[0] || '') && lines.some((l) => l.includes(`pid ${victim} (ppid 1) agent-browser-linux-x64`) && l.includes('scratch dir gone')) && /^\[ci\] reaped 1 of 1 scratch orphan process\(es\)$/.test(lines[lines.length - 1] || '') && dead, `\`--reap\` BY HAND names every pid it kills (head + one line per victim, before the first SIGTERM) and closes with the count — the victim is gone`, lines);
    endKnown(victimId, 'the stand-in the reap by hand was to end');
  } else ok(false, `could not start the reap leg's own victim process (got ${JSON.stringify(victim)})`);
  // lane race-sweep (B-8b81): main() exits once its output has left — `exitFlushed`, never a bare process.exit (test-scratch-reaper §6b)
  ok(/if \(arg\('reap'\)\) return exitFlushed\(reapByHand\(\{ dryRun: !!arg\('dry-run'\) \}\)\);/.test(wired) && /export function reapByHand\([^)]*\) \{[\s\S]{0,400}for \(const line of verdictReport\(judgeScratch\(\{ \.\.\.opts, procRoot: seam \|\| opts\.procRoot \}\)\)\) log\(line\);[\s\S]{0,200}const list = reapScratchOrphans\(\{ log, \.\.\.opts \}\);/.test(wired), 'WIRING: `--reap` goes through reapByHand — the verdicts printed through the operator\'s log on both paths, `--dry-run` signalling nothing');
  // NEGATIVE CONTROLS (scripts/mutant-copy.mjs, each copy ONE edit, loaded beside the real modules): the legs above can go red.
  const M9 = mutantCopies('cigate9-reaper', REPO);
  const src9 = fs.readFileSync(path.join(REPO, 'scripts/ci.mjs'), 'utf-8');
  const mutant9 = async (tag, from, to) => { if (!src9.includes(from)) throw new Error(`ANCHOR GONE ${JSON.stringify(String(from).slice(0, 80))} — the control's anchor is not in the source — move it with the product line (B-0d3e)`); const f = M9.write('scripts/ci.mjs', src9.replace(from, to), tag); return import(pathToFileURL(f).href); };
  const pidsOf = (mod) => (mod && mod.scratchOrphans ? mod.scratchOrphans({ procRoot: root, now: NOW, self: 999999 }).map((o) => o.pid).sort((a, b) => a - b) : null);
  const cA = await mutant9('name-gate', "    const claims = scratchRootClaims(i); if (!claims.length) continue;", "    if (!reapNamed(i.a0)) continue; const claims = scratchRootClaims(i); if (!claims.length) continue;");
  const pA = pidsOf(cA);
  ok(pA && !pA.includes(700) && !pA.includes(701) && !pA.includes(702) && !pA.includes(601) && pA.includes(100), `CONTROL (a): the pre-fix NAME GATE before the evidence (a copy) drops the agent-browser daemons, the headless_shell and the unlisted orphan — exactly the field leak (got ${JSON.stringify(pA || cA)})`);
  const cB = await mutant9('old-roots', "export const ROOT_ENV = ['HOME', 'VIBESPACE_DEVICE_ROOT', 'VIBESPACE_AGENTD_ROOT', 'AGENT_BROWSER_SOCKET_DIR', 'AGENT_BROWSER_PROFILE', 'AGENT_BROWSER_CONFIG'];", "export const ROOT_ENV = ['HOME', 'VIBESPACE_DEVICE_ROOT', 'VIBESPACE_AGENTD_ROOT'];");
  const pB = pidsOf(cB);
  ok(pB && !pB.includes(702) && pB.includes(700), `CONTROL (b): a copy whose roots are the pre-fix four (cwd/HOME/device/agentd) never sees the field daemon rooted only by AGENT_BROWSER_SOCKET_DIR (got ${JSON.stringify(pB || cB)})`);
  // (verify r2: the flag is ALSO read off the joined cmdline now — this control drops BOTH readings, one copy)
  const uddNul = "if (a.startsWith('--user-data-dir=')) cands.push({ p: a.slice('--user-data-dir='.length), via: '--user-data-dir', dir: true });", uddJoined = "  if (joined) for (const m of argv.join(' ').matchAll(UDD_JOINED_RE)) cands.push({ p: m[1], via: '--user-data-dir', dir: true });\n";
  // (2.369.180, lanes N + H integrated: lane N's argv roots are a THIRD reading of the same flag — `--user-data-dir=<scratch>`
  // is a `<flag>=` element — so the copy drops that line too; without it the control proves nothing)
  const argvRootsLine = "  cands.push(...argvScratchClaims(argv, { joined })); // lane N: a root named only in the arguments (dtach / pty-wrapper)\n";
  const cU = src9.includes(uddNul) && src9.includes(uddJoined) && src9.includes(argvRootsLine) ? await import(pathToFileURL(M9.write('scripts/ci.mjs', src9.replace(uddNul, 'if (false) cands.push(a);').replace(uddJoined, '').replace(argvRootsLine, ''), 'no-udd')).href) : { missing: 'a --user-data-dir reading line' };
  const pU = pidsOf(cU);
  ok(pU && !pU.includes(701) && pU.includes(700), `CONTROL (c): a copy that ignores --user-data-dir never sees the headless_shell whose cwd is / (got ${JSON.stringify(pU || cU)})`);
  const cO = await mutant9('gone-lists-all', "          if (!orphaned(i)) kept.push(at(i, { why: 'owned by a live process outside the root' }));", "          if (false) kept.push(at(i, { why: 'owned by a live process outside the root' }));");
  const pO = pidsOf(cO);
  ok(pO && pO.includes(600) && pO.includes(110), `CONTROL (d): a copy whose gone rule lists every member regardless of ownership reaps the user's owned shell and the in-flight server — the owned-shell leg can go red (got ${JSON.stringify(pO || cO)})`);
  // ── LANE H VERIFY r2 (2026-09-25): three more holes in the evidence ──────────────────────────────────────────
  // M2: the product's OWN socket-dir fallback `/tmp/vs-ab-<uid>` (src/browser-profiles.js socketDirDecision, the long-home
  //     remedy) has the scratch shape, and AGENT_BROWSER_SOCKET_DIR is a ROOT — a production browser rooted there was a
  //     candidate (listed 'scratch dir gone' when a tmp cleaner took the dir, 'orphaned' by name when it did not).
  // L3: a Chrome that rewrote its process title has ONE space-joined /proc cmdline (a CfT build: 1 NUL, measured on 12 of
  //     this box's Chromes) — its --user-data-dir root was invisible, and /usr/bin/google-chrome's a0 fails the `chrome*` rule.
  // L7: a sub-agent's browser under one gone root whose parent is itself a victim under ANOTHER gone root was spared for a sweep.
  {
    const CI = await import('./ci.mjs');
    const root3 = mktmp('procroot-r2');
    const mk3 = (pid, { name, argv, raw = null, comm = null, ppid, cwd, env = {}, born = OLD }) => {
      const d = path.join(root3, String(pid)); fs.mkdirSync(d);
      fs.writeFileSync(path.join(d, 'stat'), `${pid} (${(comm || name).slice(0, 15)}) S ${ppid} ${pid} ${pid} 0 -1 4194560 0 0 0 0 0 0 0 0 20 0 1 0 12345 0 0`);
      fs.writeFileSync(path.join(d, 'cmdline'), raw != null ? raw : (argv || [name]).join('\0') + '\0');   // `raw` = a title-rewritten Chrome: ONE string, no NUL at all
      if (comm) fs.writeFileSync(path.join(d, 'comm'), comm + '\n');
      fs.writeFileSync(path.join(d, 'environ'), Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\0') + '\0');
      fs.symlinkSync(cwd, path.join(d, 'cwd'));
      fs.utimesSync(d, born / 1000, born / 1000);
    };
    const PROD_AB = '/tmp/vs-ab-4242';   // the product's fallback shape for a uid no one on this box has — never created, never deleted; its presence is the `exists` parameter
    const sGone5 = `/tmp/vs-cigate9-gone5-${process.pid}-nowhere`, sGone6 = `/tmp/vs-cigate9-gone6-${process.pid}-nowhere`, sGone7 = `/tmp/vs-cigate9-gone7-${process.pid}-nowhere`, sGone8 = `/tmp/vs-cigate9-gone8-${process.pid}-nowhere`;
    const sOld3 = scratch('old3');
    mk3(1, { name: 'systemd', argv: ['/usr/lib/systemd/systemd', '--user'], ppid: 0, cwd: '/' });
    // M2: a production daemon + its Chrome whose ONLY root is the product's socket-dir fallback (cwd a checkout, 20 min old, ppid systemd)
    mk3(801, { name: 'agent-browser-linux-x64', argv: ['/opt/ab/bin/agent-browser-linux-x64'], ppid: 1, cwd: prodCwd, env: { HOME: HOME_OF_OWNER, AGENT_BROWSER_SOCKET_DIR: PROD_AB } });
    mk3(802, { name: 'chrome', argv: ['/opt/google/chrome/chrome', '--headless=new', '--user-data-dir=/tmp/agent-browser-chrome-0000'], ppid: 801, cwd: prodCwd, env: { HOME: HOME_OF_OWNER, AGENT_BROWSER_SOCKET_DIR: PROD_AB } });
    mk3(803, { name: 'chrome', argv: ['/opt/google/chrome/chrome'], ppid: 1, cwd: prodCwd, env: { AGENT_BROWSER_SOCKET_DIR: '/tmp/vs-ab-u' } });
    // L3: a CfT Chrome's title-rewritten cmdline (no NUL) rooted ONLY by its --user-data-dir under a gone root, both spellings
    mk3(811, { name: 'chrome', raw: `/home/u/.agent-browser/browsers/chrome-151.0.7922.34/chrome --headless=new --no-first-run --user-data-dir=${sGone5}/prof --window-size=1280,720`, ppid: 1, cwd: prodCwd });
    mk3(813, { name: 'chrome', raw: `/opt/cft/chrome --headless --user-data-dir ${sGone6}/prof --no-sandbox`, ppid: 1, cwd: '/' });
    // L3: /usr/bin/google-chrome under an EXISTING stale scratch dir: a0 'google-chrome', its /proc comm 'chrome' — the name rule
    mk3(812, { name: 'google-chrome', comm: 'chrome', argv: ['/usr/bin/google-chrome', '--headless=new', `--user-data-dir=${sOld3}/prof`], ppid: 1, cwd: prodCwd });
    // L7: a parent (agent-browser under gone root 7) and its Chrome child (only root: its --user-data-dir under gone root 8)
    mk3(140, { name: 'agent-browser-linux-x64', argv: ['/opt/ab/bin/agent-browser-linux-x64'], ppid: 1, cwd: sGone7 });
    mk3(141, { name: 'chrome', argv: ['/opt/google/chrome/chrome', `--user-data-dir=${sGone8}/prof`], ppid: 140, cwd: prodCwd });
    const present = (d) => d === PROD_AB || d === '/tmp/vs-ab-u' || fs.existsSync(d);
    const absent = (d) => (d === PROD_AB || d === '/tmp/vs-ab-u') ? false : fs.existsSync(d);
    const list3 = (mod, exists) => mod.scratchOrphans({ procRoot: root3, now: NOW, self: 999999, exists });
    const r3p = list3(CI, present), r3g = list3(CI, absent);
    const ids = (l) => l.map((o) => o.pid).sort((a, b) => a - b);
    ok(![801, 802, 803].some((p) => ids(r3p).includes(p)) && ![801, 802, 803].some((p) => ids(r3g).includes(p)), `r2 M2: a production daemon + Chrome rooted ONLY in the product's socket-dir fallback /tmp/vs-ab-<uid> (and /tmp/vs-ab-u) is never listed — dir present (got ${JSON.stringify(ids(r3p))}) AND dir gone (got ${JSON.stringify(ids(r3g))})`);
    const B0 = createRequire(import.meta.url)('../src/browser-profiles.js');
    const prodDir = B0.socketDirDecision({ browserKey: 'bk-00000001', home: '/home/' + 'x'.repeat(60), uid: 1000 }).dir;
    ok(JSON.stringify(scratchRootsOf({ env: { AGENT_BROWSER_SOCKET_DIR: '/tmp/vs-ab-1000' } })) === '[]' && JSON.stringify(scratchRootsOf({ env: { AGENT_BROWSER_SOCKET_DIR: prodDir } })) === '[]' && prodDir === '/tmp/vs-ab-1000' && JSON.stringify(scratchRootsOf({ cwd: '/tmp/vs-ab-1000/namespaces/vs-bk-1/run' })) === '[]', `r2 M2: scratchRootsOf answers [] for the product's own root — the literal AND the one browser-profiles.socketDirDecision computes (${prodDir}), a path under it too`);
    ok(JSON.stringify(scratchRootsOf({ cwd: '/tmp/vs-abc-77' })) === '["/tmp/vs-abc-77"]' && JSON.stringify(scratchRootsOf({ cwd: '/tmp/vs-ab-1000x' })) === '["/tmp/vs-ab-1000x"]', 'r2 M2: …only the product\'s exact shape is excluded (a `vs-abc-<n>` / `vs-ab-<n>x` scratch dir is still scratch)');
    let scratchAbThrew = false; try { (await import('./scratch.mjs')).scratch('ab'); } catch { scratchAbThrew = true; }
    ok(scratchAbThrew, 'r2 M2: scripts/scratch.mjs refuses to mint `vs-ab-<pid>` — a suite can never take the product\'s shape');
    const o811 = r3g.find((o) => o.pid === 811), o813 = r3g.find((o) => o.pid === 813), o812 = r3g.find((o) => o.pid === 812);
    ok(o811 && o811.name === 'chrome' && o811.root === sGone5 && o811.why === 'scratch dir gone' && o813 && o813.root === sGone6, `r2 L3: a title-rewritten Chrome (ONE space-joined cmdline, no NUL) is rooted by its --user-data-dir (both spellings) and named 'chrome' — listed 'scratch dir gone' (got ${JSON.stringify([o811, o813])})`);
    ok(o812 && o812.name === 'google-chrome' && /^orphaned/.test(o812.why), `r2 L3: /usr/bin/google-chrome (a0 'google-chrome', /proc comm 'chrome') passes the stale rule's name check through its comm (got ${JSON.stringify(o812)})`);
    ok(ids(r3g).includes(140) && ids(r3g).includes(141), `r2 L7: a Chrome under one gone root whose parent is itself a victim under ANOTHER gone root is listed in the SAME sweep (got ${JSON.stringify(ids(r3g))})`);
    // CONTROLS (M9, one edit each): the pre-fix rules
    const cE = await mutant9('admits-vs-ab', '    if (!m || PRODUCT_ROOT_RE.test(m[0])) continue;', '    if (!m) continue;');
    const pE = cE && cE.scratchOrphans ? ids(list3(cE, absent)) : null;
    ok(pE && pE.includes(801) && pE.includes(802), `CONTROL (e): a copy whose root rule admits /tmp/vs-ab-<uid> lists the production daemon and its Chrome when the dir is gone (got ${JSON.stringify(pE || cE)})`);
    // (2.369.180: the copy also reads lane N's argv roots EXACTLY — their joined branch reads a title's words too)
    const cF = src9.includes(uddJoined) && src9.includes(argvRootsLine) ? await import(pathToFileURL(M9.write('scripts/ci.mjs', src9.replace(uddJoined, '').replace(argvRootsLine, argvRootsLine.replace('{ joined }', '{ joined: false }')), 'no-joined')).href) : { missing: 'the joined --user-data-dir / argv-roots reading line' };
    const pF = cF && cF.scratchOrphans ? ids(list3(cF, absent)) : null;
    ok(pF && !pF.includes(811) && pF.includes(141), `CONTROL (f): a copy that reads --user-data-dir off NUL-separated argv only never sees the title-rewritten Chrome (got ${JSON.stringify(pF || cF)})`);
    const cG = await mutant9('no-comm', 'const reapNamedProc = (i) => reapNamed(i.a0) || (!!i.comm && reapNamed(i.comm));', 'const reapNamedProc = (i) => reapNamed(i.a0);');
    const pG = cG && cG.scratchOrphans ? ids(list3(cG, absent)) : null;
    ok(pG && !pG.includes(812) && pG.includes(811), `CONTROL (g): a copy whose name rule reads only argv[0] spares /usr/bin/google-chrome under the stale rule (got ${JSON.stringify(pG || cG)})`);
    const cH = await mutant9('one-pass', 'if (!inGroup.has(p.pid)) return victimPids.has(p.pid);', 'if (!inGroup.has(p.pid)) return false;');
    const pH = cH && cH.scratchOrphans ? ids(list3(cH, absent)) : null;
    ok(pH && pH.includes(140) && !pH.includes(141), `CONTROL (h): a copy whose ownership walk does not know this sweep's victims spares the child for a sweep (got ${JSON.stringify(pH || cH)})`);
  }
  // ── LANE H VERIFY r3 (2026-09-25) ──────────────────────────────────────────────────────────────────────────────
  // MINOR 2: a NUL-separated argv is read EXACTLY — the joined-string scan (a title-rewritten Chrome, ONE string) runs
  //          only when the cmdline has NO NUL; a flag merely MENTIONED inside another argument (`sh -c '…'`, a script's
  //          code) roots nothing (r2 ran the joined scan over every argv).
  // LOW 4:   the fixpoint is bounded by the candidates — a chain of 10 gone groups is listed in ONE sweep (a cap of 8
  //          listed 8, the rest the next sweep).
  {
    const CI = await import('./ci.mjs');
    const root4 = mktmp('procroot-r3');
    const mk4 = (pid, { name, argv, raw = null, ppid, cwd, env = {}, born = OLD }) => {
      const d = path.join(root4, String(pid)); fs.mkdirSync(d);
      fs.writeFileSync(path.join(d, 'stat'), `${pid} (${name.slice(0, 15)}) S ${ppid} ${pid} ${pid} 0 -1 4194560 0 0 0 0 0 0 0 0 20 0 1 0 12345 0 0`);
      fs.writeFileSync(path.join(d, 'cmdline'), raw != null ? raw : (argv || [name]).join('\0') + '\0');
      fs.writeFileSync(path.join(d, 'environ'), Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\0') + '\0');
      fs.symlinkSync(cwd, path.join(d, 'cwd'));
      fs.utimesSync(d, born / 1000, born / 1000);
    };
    const g4 = (n) => `/tmp/vs-cigate9-r3gone${n}-${process.pid}-nowhere`;
    mk4(1, { name: 'systemd', argv: ['/usr/lib/systemd/systemd', '--user'], ppid: 0, cwd: '/' });
    for (let i = 0; i < 10; i++) mk4(900 + i, { name: 'sleep', argv: ['sleep', '600'], ppid: i === 0 ? 1 : 899 + i, cwd: g4(i) });
    mk4(950, { name: 'sh', argv: ['sh', '-c', `exec chrome --user-data-dir=${g4(50)}/p`], ppid: 1, cwd: prodCwd });   // MENTIONS the flag inside ONE argument
    mk4(951, { name: 'chrome', raw: `/opt/chrome --headless --user-data-dir=${g4(51)}/p --window-size=1`, ppid: 1, cwd: prodCwd });   // a title-rewritten Chrome (no NUL)
    mk4(952, { name: 'chrome', argv: ['/opt/chrome', `--user-data-dir=${g4(52)}/pro file`, '--headless'], ppid: 1, cwd: prodCwd });   // NUL argv, a SPACE in the value
    const ids4 = (mod) => (mod && mod.scratchOrphans ? mod.scratchOrphans({ procRoot: root4, now: NOW, self: 999999, exists: (d) => fs.existsSync(d) }).map((o) => o.pid).sort((a, b) => a - b) : null);
    const l4 = ids4(CI);
    const chain = Array.from({ length: 10 }, (_, i) => 900 + i);
    ok(l4 && chain.every((p) => l4.includes(p)), `r3 LOW 4: a chain of 10 gone groups (each one's parent the previous one's victim) is listed in ONE sweep — ${l4 ? chain.filter((p) => l4.includes(p)).length : 0} of 10 (got ${JSON.stringify(l4)})`);
    ok(l4 && !l4.includes(950) && l4.includes(951) && l4.includes(952), `r3 MINOR 2: a NUL-separated argv that only MENTIONS --user-data-dir inside one argument (sh -c '…') roots nothing; a title-rewritten Chrome (no NUL) is still rooted off its words; a NUL argv whose value has a space is rooted by the exact element (got ${JSON.stringify(l4)})`);
    const eq4 = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    ok(eq4(scratchRootsOf({ argv: ['sh', '-c', 'exec chrome --user-data-dir=/tmp/vs-q-1/p'] }), []) && eq4(scratchRootsOf({ argv: ['/opt/chrome --user-data-dir=/tmp/vs-q-1/p --x'] }), ['/tmp/vs-q-1']) && eq4(scratchRootsOf({ argv: ['/opt/chrome', '--user-data-dir=/tmp/vs-q-2/a b'] }), ['/tmp/vs-q-2']) && eq4(scratchRootsOf({ argv: ['x', 'y --user-data-dir=/tmp/vs-q-3/p'], joined: true }), ['/tmp/vs-q-3']), 'r3 MINOR 2: scratchRootsOf reads the words of a cmdline only when it was ONE string (`joined`; default: a one-element argv), the exact elements otherwise');
    // CONTROLS (M9, one edit each)
    const cI = await mutant9('cap-8', 'const maxRounds = [...groups.values()].reduce((n, m) => n + m.length, 0) + 1;', 'const maxRounds = 8;');
    const pI = ids4(cI);
    ok(pI && chain.filter((p) => pI.includes(p)).length === 8, `r3 LOW 4 CONTROL: a copy capped at 8 rounds lists ${pI ? chain.filter((p) => pI.includes(p)).length : '?'} of the chain of 10 in one sweep — the leg above can go red (got ${JSON.stringify(pI || cI)})`);
    const cJ = await mutant9('joined-always', "  if (joined) for (const m of argv.join(' ').matchAll(UDD_JOINED_RE)) cands.push({ p: m[1], via: '--user-data-dir', dir: true });", "  for (const m of argv.join(' ').matchAll(UDD_JOINED_RE)) cands.push({ p: m[1], via: '--user-data-dir', dir: true });");
    const pJ = ids4(cJ);
    ok(pJ && pJ.includes(950), `r3 MINOR 2 CONTROL: a copy that scans the joined words of EVERY argv (r2) roots the sh -c that only mentions the flag and lists it (got ${JSON.stringify(pJ || cJ)})`);
  }
  for (const r of copiesCensus(M9.files, M9.dir, REPO, { minCopies: 6, label: '§9 ' })) ok(r.pass, r.name + (r.pass ? '' : ' — ' + r.detail));
}

// ── §9b THE SINGLETON DESKTOP'S X SERVER IS A DISPLAY SERVER LIKE ANY OTHER (2026-09-25, the heavy RED on 69720f2b) ──
// src/vnc.js starts `Xtigervnc` — its argv[0] on Debian (`Xvnc` is only a symlink) — so a scratch server's leaked
// singleton under a GONE scratch dir was never a candidate: observed live, pid 3490924 (`/usr/bin/Xtigervnc :7`,
// cwd a deleted /tmp/vs-deskapp-smoke-*) held the machine-global :7/5901 and another run's server adopted it 40 s
// later. The incident's shape over a fake proc root, the stale rule (where the NAME is still the one extra fact)
// with the pre-fix name set in a patched copy as the control, and one DRY RUN on the real /proc: a reparented
// process whose argv[0] is Xtigervnc under a scratch dir whose owner is gone is LISTED once past the stale floor
// (scratchOrphans signals nothing; B-1d08: the dir is kept, its run record names an exited owner).
console.log('\n§9b the reaper judges the singleton Desktop\'s X server (Xtigervnc)');
{
  const root = mktmp('procroot9b');
  const sc = (tag) => { const d = fs.mkdtempSync(`/tmp/vs-cigate9b-${tag}-${process.pid}-`); tmpDirs.push(d); return d; };
  const sStale = sc('stale'), sLive = sc('live');
  const sGone = `/tmp/vs-cigate9b-gone-${process.pid}-nowhere`, hGone = `/tmp/vs-cigate9b-gonehome-${process.pid}-nowhere`;
  const NOW = Date.now(), OLD = NOW - 30 * 60 * 1000;
  const mk = (pid, { name, argv, ppid, cwd, env = {}, born = NOW }) => {
    const d = path.join(root, String(pid)); fs.mkdirSync(d);
    fs.writeFileSync(path.join(d, 'stat'), `${pid} (${name.slice(0, 15)}) S ${ppid} ${pid} ${pid} 0 -1 4194560 0 0 0 0 0 0 0 0 20 0 1 0 12345 0 0`);
    fs.writeFileSync(path.join(d, 'cmdline'), (argv || [name]).join('\0') + '\0');
    fs.writeFileSync(path.join(d, 'environ'), Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\0') + '\0');
    fs.symlinkSync(cwd, path.join(d, 'cwd'));
    fs.utimesSync(d, born / 1000, born / 1000);
  };
  const XARGV = (disp, port) => ['/usr/bin/Xtigervnc', disp, '-localhost', '-SecurityTypes', 'None', '-UseBlacklist', '0', '-rfbport', String(port), '-geometry', '1920x1080', '-depth', '24'];
  mk(1, { name: 'systemd', argv: ['/usr/lib/systemd/systemd', '--user'], ppid: 0, cwd: '/' });
  mk(700, { name: 'Xtigervnc', argv: XARGV(':7', 5901), ppid: 1, cwd: sGone, env: { HOME: hGone }, born: OLD });                 // THE INCIDENT: a leaked singleton, its scratch dir gone ⇒ reap
  mk(710, { name: 'Xtigervnc', argv: XARGV(':15021', 34021), ppid: 1, cwd: sStale, env: { HOME: sStale }, born: OLD });        // dir exists, reparented, 30 min ⇒ reap BY NAME (the stale rule)
  mk(731, { name: 'node', argv: ['node', 'scripts/test-desktop-app-window.mjs'], ppid: 1, cwd: '/home/u/checkout', born: OLD }); // a live suite …
  mk(730, { name: 'node', argv: ['node', 'server.js'], ppid: 731, cwd: sLive, born: OLD });                                     // … its server …
  mk(732, { name: 'Xtigervnc', argv: XARGV(':15022', 34022), ppid: 1, cwd: sLive, env: { HOME: sLive }, born: OLD });           // … and the Xvnc that server started (detached): the group has a live member ⇒ keep
  mk(740, { name: 'Xtigervnc', argv: XARGV(':7', 5901), ppid: 1, cwd: path.join(HOME_OF_OWNER, 'workspace', 'vibespace'), env: { HOME: HOME_OF_OWNER }, born: OLD }); // PRODUCTION's singleton: no scratch root ⇒ never
  const pids = scratchOrphans({ procRoot: root, now: NOW, self: 999999 }).map((o) => o.pid).sort((a, b) => a - b);
  ok(REAP_NAMES.has('Xtigervnc') && REAP_NAMES.has('Xvnc') && REAP_NAMES.has('Xvfb') && REAP_NAMES.has('x11vnc'), 'every X/picture server a suite can start is a judged name (Xtigervnc, Xvnc, Xvfb, x11vnc)');
  ok(JSON.stringify(pids) === JSON.stringify([700, 710]), `reaped exactly the incident's leaked singleton (gone dir) and the stale reparented one (got ${JSON.stringify(pids)})`);
  ok(!pids.includes(732) && !pids.includes(740), 'a live suite\'s Xvnc and the PRODUCTION singleton (cwd a checkout, HOME the real home) are never candidates');
  // CONTROL: the pre-fix name set in a patched copy of ci.mjs — the stale row is invisible to it
  const M = mutantCopies('cigate9b', REPO);
  const ciSrc = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf8');
  const preFix = ciSrc.replace("'Xvnc', 'Xtigervnc', 'x11vnc'", "'Xvnc', 'x11vnc'");
  ok(preFix !== ciSrc, 'CONTROL: the patched copy really drops Xtigervnc from REAP_NAMES');
  const pre = await import(M.write('scripts/ci.mjs', preFix, 'no-xtigervnc', { esm: true }));
  const prePids = pre.scratchOrphans({ procRoot: root, now: NOW, self: 999999 }).map((o) => o.pid);
  ok(!prePids.includes(710) && !pre.REAP_NAMES.has('Xtigervnc'), `CONTROL: without the name the stale leaked Xtigervnc is never a candidate (pre-fix listed ${JSON.stringify(prePids.sort((a, b) => a - b))})`);
  // THE DRY RUN on the real /proc: a process whose argv[0] IS Xtigervnc (a `sleep` under that name — nothing is
  // started on a display), reparented through a short-lived parent, rooted in a scratch dir whose OWNER is gone.
  // B-1d08: the root STAYS, with a run record naming a process that has exited — a suite never plants a process
  // under a root it has removed (every sweep on the box, another lane's fast tier or a tier on older code, would take
  // it at once: incident ①). The listing moves the CLOCK past the stale floor instead; with the real clock the same
  // seconds-old process is spared.
  const dry = sc('dry');
  const deadOwner = Number(String(spawnSync(process.execPath, ['-e', 'console.log(process.pid)'], { encoding: 'utf8', timeout: 10000 }).stdout || '').trim());
  fs.writeFileSync(path.join(dry, '.vs-run.json'), JSON.stringify({ v: 1, run: 'cigate9b-dead-owner', pid: deadOwner, starttime: 1, bootId: '', createdAt: Date.now() }) + '\n');
  const kid = spawnSync(process.execPath, ['-e', "const c = require('child_process').spawn('sleep', ['60'], { argv0: 'Xtigervnc', cwd: process.argv[1], detached: true, stdio: 'ignore' }); c.unref(); console.log(c.pid);", dry], { encoding: 'utf8', timeout: 10000 });
  const dpid = Number(String(kid.stdout || '').trim()), dryId = idOf(dpid);
  try {
    const argv0 = (() => { try { return fs.readFileSync(`/proc/${dpid}/cmdline`, 'utf8').split('\0')[0]; } catch { return null; } })();
    const listed = scratchOrphans({ now: Date.now() + 11 * 60 * 1000 }).find((o) => o.pid === dpid);
    ok(deadOwner > 0 && dpid > 0 && argv0 === 'Xtigervnc' && !!listed && listed.name === 'Xtigervnc' && /^owner gone: run cigate9b-dead-owner pid \d+ (is gone|was reused)/.test(listed.why) && listed.root === dry,
      `DRY RUN on the real /proc, the clock past the stale floor: the reparented "Xtigervnc" (pid ${dpid}) under ${dry}, whose run record names an exited owner, is listed — ${listed ? listed.why : 'NOT listed'} (nothing signalled)`);
    const young = judgeScratch({}).spared.find((o) => o.pid === dpid);
    ok(!!young && /^young: /.test(young.why), `…and with the real clock the same seconds-old process is SPARED (${young ? young.why : 'not among the spared'}): a young orphan may be a run in flight or a stray planted on purpose`);
    let alive = true; try { process.kill(dpid, 0); } catch { alive = false; }
    ok(alive, '…and listing signalled nothing: the process is still alive until this suite ends it');
  } finally { if (dpid > 0) endKnown(dryId, 'the stand-in under an X server\'s name'); }
}

// ── §9b' A RE-HOMED SUITE'S HOME IS EVERY CHILD'S (B-ba47 B2 — the second hosted run, 主开发 2026-11-15 11:17Z item 3: «a
// suite's own planted names and records reach its own children exactly as on master») ──
// scripts/scratch.mjs runs a suite handed a home outside every temp root on a root of its own (REHOME_PREFIX), stamped with the
// suite's run — and every process the suite starts inherits it as HOME. On the runner this suite's own DRY RUN pair (§9b) went
// red twice: its planted stray (cwd = a root whose record names an exited owner) was spared «its root's owner is alive» by
// the live re-home root its HOME named. The re-home root decides only for a process that names no root of its own.
console.log("\n§9b' a re-homed suite's home is every child's: it decides only for a process naming no root of its own");
{
  const root = mktmp('procroot-rehome');
  const NOW = Date.now(), OLD = NOW - 30 * 60 * 1000;
  const mk = (pid, { name, argv, ppid, cwd, env = {}, born = NOW, starttime = 12345 }) => {
    const d = path.join(root, String(pid)); fs.mkdirSync(d);
    fs.writeFileSync(path.join(d, 'stat'), `${pid} (${name.slice(0, 15)}) S ${ppid} ${pid} ${pid} 0 -1 4194560 0 0 0 0 0 0 0 0 20 0 1 0 ${starttime} 0 0`);
    fs.writeFileSync(path.join(d, 'cmdline'), (argv || [name]).join('\0') + '\0');
    fs.writeFileSync(path.join(d, 'environ'), Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\0') + '\0');
    fs.symlinkSync(cwd, path.join(d, 'cwd'));
    fs.utimesSync(d, born / 1000, born / 1000);
  };
  const made = (pre) => { const d = fs.mkdtempSync(pre); tmpDirs.push(d); return d; };
  const record = (dir, run, pid, starttime) => fs.writeFileSync(path.join(dir, '.vs-run.json'), JSON.stringify({ v: 1, run, pid, starttime, bootId: '', createdAt: NOW }) + '\n');
  const hLive = made(`${REHOME_PREFIX}cigate9r-live-${process.pid}-`), hGone = `${REHOME_PREFIX}cigate9r-gone-${process.pid}-nowhere`;
  const sDead = made(`/tmp/vs-cigate9r-dead-${process.pid}-`), sPlain = made(`/tmp/vs-cigate9r-plain-${process.pid}-`);
  record(hLive, 'cigate9r-suite', 50, 12345);       // the re-home root: the live suite's run
  record(sDead, 'cigate9r-dead-owner', 77777, 1);   // a root the suite planted: its owner has exited (no pid 77777 in this table)
  mk(1, { name: 'systemd', argv: ['/usr/lib/systemd/systemd', '--user'], ppid: 0, cwd: '/' });
  mk(50, { name: 'node', argv: ['node', 'scripts/test-x.mjs'], ppid: 1, cwd: '/w', env: { HOME: hLive }, born: OLD });   // the live re-homed suite
  mk(60, { name: 'Xtigervnc', argv: ['Xtigervnc'], ppid: 1, cwd: sDead, env: { HOME: hLive }, born: OLD });                // THE HOSTED RED's shape
  mk(61, { name: 'vibespace-device', argv: ['vibespace-device'], ppid: 1, cwd: '/', env: { HOME: hLive }, born: OLD });     // names only the re-home root
  mk(62, { name: 'vibespace-device', argv: ['vibespace-device'], ppid: 1, cwd: '/', env: { HOME: hGone }, born: OLD });     // only a GONE re-home root
  mk(63, { name: 'node', argv: ['node', 'server.js'], ppid: 1, cwd: '/', env: { HOME: hLive, VIBESPACE_DEVICE_ROOT: sDead + '/device' }, born: OLD });   // a root variable of its own
  mk(64, { name: 'node', argv: ['node', 'server.js'], ppid: 1, cwd: sPlain, env: { HOME: hLive }, born: OLD });              // its own root holds no record
  const judge = (mod) => { const v = mod.judgeScratch({ procRoot: root, now: NOW, self: 999999 }); const of = (pid) => v.victims.find((o) => o.pid === pid) || v.spared.find((o) => o.pid === pid) || v.ignored.find((o) => o.pid === pid) || null; return { v, of, out: (pid) => v.victims.some((o) => o.pid === pid) }; };
  const legs = (mod) => { const { of, out } = judge(mod); return [
    { name: "B2: the HOSTED RED's shape — a stray whose cwd root's record names an exited owner, its HOME the live re-home root — is judged by its OWN root: listed «owner gone»", good: out(60) && /^owner gone: run cigate9r-dead-owner pid 77777 is gone/.test(of(60).why) && of(60).root === sDead },
    { name: 'B2: a root variable of its own (VIBESPACE_DEVICE_ROOT) decides the same way — listed «owner gone»', good: out(63) && /^owner gone: run cigate9r-dead-owner/.test(of(63).why) },
    { name: "B2: its own root WITHOUT a record is judged as that root (the record-less rule: stale, unowned, a suite's executable)", good: out(64) && of(64).root === sPlain && /^orphaned 30 min/.test(of(64).why) },
    { name: 'B2: a process naming ONLY the live re-home root is the run\'s — spared «its root\'s owner is alive»', good: !out(61) && /^its root's owner is alive \(run cigate9r-suite pid 50 is alive\)/.test((of(61) || {}).why || '') },
    { name: 'B2: a process naming ONLY a GONE re-home root stays attributable — listed «scratch dir gone»', good: out(62) && of(62).why === 'scratch dir gone' && of(62).root === hGone },
  ]; };
  const CI = await import('./ci.mjs');
  for (const l of legs(CI)) ok(l.good, l.name);
  ok(REHOME_PREFIX === '/tmp/vs-rehome-' && SCRATCH_ROOT_RE.test(hLive), "the re-home root is the scratch-root shape the reaper reads (/tmp/vs-rehome-…, scripts/scratch.mjs's REHOME_PREFIX)");
  // 主开发 r9818 (3) (B-1279): THE RUN's OWN SHORT SOCKET FOLDER's prefix is the GATE's own — the reaper's scratch shape, no product row's
  // (PRODUCT_TMP_NAMES), and no file of the product names it (src/ and server.js, read whole); RED: a product row of that prefix is seen
  const skMade = SOCKET_BASE_PREFIX + 'Ab3dEf', skHead = SOCKET_BASE_PREFIX.slice('/tmp/'.length);
  const prodNames = (rows) => rows.filter((r) => r.prefix.startsWith(skHead) || skHead.startsWith(r.prefix));
  const srcFiles = ['server.js', ...fs.readdirSync(path.join(REPO, 'src'), { recursive: true }).map((f) => path.join('src', String(f)))].filter((f) => /\.(c?js|mjs|json)$/.test(f));
  const srcNaming = srcFiles.filter((f) => { try { return fs.readFileSync(path.join(REPO, f), 'utf8').includes(skHead); } catch { return false; } });
  ok(SOCKET_BASE_PREFIX === '/tmp/vs-sk-' && SCRATCH_ROOT_RE.test(skMade) && prodNames(PRODUCT_TMP_NAMES).length === 0 && srcNaming.length === 0 && srcFiles.length > 200
    && prodNames([...PRODUCT_TMP_NAMES, { prefix: 'vs-sk-', name: /vs-sk-[A-Za-z0-9]{6}/ }]).length === 1,
    `主开发 r9818 (3): the run's own short socket folder (${SOCKET_BASE_PREFIX}<random>) is the reaper's scratch shape and no prefix of the product's (no row of PRODUCT_TMP_NAMES, none of ${srcFiles.length} product files names it); RED: a product row of that prefix is seen`, { srcNaming });
  // CONTROL: the rule taken out (a copy) — the re-home root spares the hosted red's shape and the root variable's: RED as it must
  const Mr = mutantCopies('cigate9r', REPO);
  const srcR = fs.readFileSync(path.join(REPO, 'scripts/ci.mjs'), 'utf-8');
  const cut = "    if (claims.some((c) => !rehomeHome(c))) for (let k = claims.length - 1; k >= 0; k--) if (rehomeHome(claims[k])) claims.splice(k, 1);\n";
  const pre = srcR.includes(cut) ? await import(Mr.write('scripts/ci.mjs', srcR.replace(cut, ''), 'no-rehome-rule', { esm: true })) : null;
  const red = pre ? legs(pre).filter((l) => !l.good).map((l) => l.name) : null;
  ok(!!red && red.length === 3 && red.every((n) => /HOSTED RED|root variable|WITHOUT a record/.test(n)) && /^its root's owner is alive/.test(judge(pre).of(60).why),
    `CONTROL: the rule taken out (a copy) — the hosted red's shape, the root variable's and the record-less root's are spared «its root's owner is alive» by the re-home root: RED as it must (${red ? red.length : 'no copy: the line is not in ci.mjs'} legs red)`, red);
  for (const row of copiesCensus(Mr.files, Mr.dir, REPO)) ok(row.pass, row.name, row.detail);
}

// ── §9c A ROOT NAMED ONLY IN THE ARGUMENTS (2026-09-25, test-browser-resources' leak) ──
// A worktree server's terminal sessions run with the REAL HOME and cwd `/` or `/tmp`: their scratch root is only in
// their argv (`dtach -c /tmp/vs-browser-res-<pid>/wt/data/sockets/cw-…`, `node …/wt/data/bin/pty-wrapper.js …`) —
// 140 of them from 20 runs were alive and never a candidate. The rule reads a root off any argv token (its start or
// after `=`, a space-joined title too) and never the product's own `/tmp/vs-ab-<uid>`; CONTROL = a patched copy of
// ci.mjs without the argv roots, where the incident's rows are invisible again.
console.log('\n§9c the reaper reads a scratch root off the arguments (dtach / pty-wrapper with the real HOME)');
{
  const root = mktmp('procroot9c');
  const sGone = `/tmp/vs-cigate9c-gone-${process.pid}-nowhere`;
  const sLive = fs.mkdtempSync(`/tmp/vs-cigate9c-live-${process.pid}-`); tmpDirs.push(sLive);
  const NOW = Date.now(), OLD = NOW - 30 * 60 * 1000, REALHOME = HOME_OF_OWNER;
  const mk = (pid, { name, argv, ppid, cwd, env = {}, born = NOW }) => {
    const d = path.join(root, String(pid)); fs.mkdirSync(d);
    fs.writeFileSync(path.join(d, 'stat'), `${pid} (${name.slice(0, 15)}) S ${ppid} ${pid} ${pid} 0 -1 4194560 0 0 0 0 0 0 0 0 20 0 1 0 12345 0 0`);
    fs.writeFileSync(path.join(d, 'cmdline'), (argv || [name]).join('\0') + '\0');
    fs.writeFileSync(path.join(d, 'environ'), Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\0') + '\0');
    fs.symlinkSync(cwd, path.join(d, 'cwd'));
    fs.utimesSync(d, born / 1000, born / 1000);
  };
  mk(1, { name: 'systemd', argv: ['/usr/lib/systemd/systemd', '--user'], ppid: 0, cwd: '/' });
  mk(800, { name: 'dtach', argv: ['/usr/bin/dtach', '-c', `${sGone}/wt/data/sockets/cw-1-1790380819409`, '-E', '-r', 'none', '-z', 'node', `${sGone}/wt/data/bin/pty-wrapper.js`], ppid: 1, cwd: '/', env: { HOME: REALHOME }, born: OLD });   // THE LEAK: dir gone, root only in argv ⇒ listed
  mk(810, { name: 'node', argv: ['node', `${sGone}/wt/data/bin/pty-wrapper.js`, `${sGone}/wt/data/session-buffers/cw-1.buf`], ppid: 800, cwd: '/tmp', env: { HOME: REALHOME }, born: OLD });                  // its pty-wrapper ⇒ listed with it
  mk(820, { name: 'dtach', argv: ['/usr/bin/dtach', '-c', `${sLive}/wt/data/sockets/cw-2-1790380819410`], ppid: 1, cwd: '/', env: { HOME: REALHOME } });                                                // dir PRESENT + young (a run in flight) ⇒ not
  mk(830, { name: 'chrome', argv: ['/opt/google/chrome/chrome', '--type=renderer', `--user-data-dir=/tmp/vs-ab-${process.getuid?.() ?? 1000}/profiles/x`, '--lang=en-US'], ppid: 1, cwd: '/', env: { HOME: REALHOME }, born: OLD }); // PRODUCTION's socket-dir root ⇒ never
  mk(840, { name: 'node', argv: ['node', 'server.js'], ppid: 1, cwd: path.join(REALHOME, 'workspace', 'vibespace'), env: { HOME: REALHOME }, born: OLD });                                                  // production server ⇒ never
  const pids = scratchOrphans({ procRoot: root, now: NOW, self: 999999 }).map((o) => o.pid).sort((a, b) => a - b);
  ok(JSON.stringify(argvScratchRoots(['dtach', '-c', `${sGone}/wt/data/sockets/cw-1`])) === JSON.stringify([sGone])
    && JSON.stringify(argvScratchRoots([`/opt/chrome --user-data-dir=${sGone}/p --x`])) === JSON.stringify([sGone])
    && JSON.stringify(argvScratchRoots(['chrome', '--user-data-dir', sGone])) === JSON.stringify([sGone])
    && argvScratchRoots(['x', '/tmp/vs-ab-1000/s', '/tmp/vs-ab-u/t', '/home/u/tmp/vs-q-1', 'a/tmp/vs-q-2']).length === 0
    && argvScratchRoots(['sh', '-c', 'exec chrome --user-data-dir=/tmp/vs-q-1/p']).length === 0 && JSON.stringify(argvScratchRoots(['x', '-auth=/tmp/vs-q-4/a'])) === '["/tmp/vs-q-4"]'
    && PRODUCT_ROOT_RE.test('/tmp/vs-ab-1000') && !PRODUCT_ROOT_RE.test('/tmp/vs-abc-1'),
    'argvScratchRoots: an element\'s START or a `<flag>=` element, a space-joined title word by word; never a path MENTIONED inside another argument (lane H r3 MINOR 2, 2.369.180), never the product\'s /tmp/vs-ab-<uid>, never mid-path');
  ok(JSON.stringify(pids) === JSON.stringify([800, 810]), `the leaked dtach and its pty-wrapper (real HOME, root only in argv, dir gone) are listed — and nothing else (got ${JSON.stringify(pids)})`);
  ok(!pids.includes(820) && !pids.includes(830) && !pids.includes(840), 'a young session under a PRESENT scratch dir, a production Chrome under /tmp/vs-ab-<uid> and the production server are never candidates');
  // CONTROL: ci.mjs without the argv roots (the pre-fix candidate set) — the incident's rows are invisible
  const M = mutantCopies('cigate9c', REPO);
  const ciSrc = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf8');
  const preFix = ciSrc.replace('  cands.push(...argvScratchClaims(argv, { joined })); // lane N: a root named only in the arguments (dtach / pty-wrapper)\n', ''); // scratchRootClaims without the argv roots (2.369.180: lane H's function carries them)
  ok(preFix !== ciSrc, 'CONTROL: the patched copy really drops the argv roots from the candidate roots');
  const pre = await import(M.write('scripts/ci.mjs', preFix, 'no-argv-roots', { esm: true }));
  const prePids = pre.scratchOrphans({ procRoot: root, now: NOW, self: 999999 }).map((o) => o.pid);
  ok(!prePids.includes(800) && !prePids.includes(810), `CONTROL: without the argv roots the leaked dtach + pty-wrapper are never candidates (pre-fix listed ${JSON.stringify(prePids)})`);
  // CONTROL: without the product-root exclusion the production Chrome row IS listed (so the row above proves the exclusion)
  const noExcl = ciSrc.replace('if (!PRODUCT_ROOT_RE.test(r) && !out.some((c) => c.p === r + slash))', 'if (!out.some((c) => c.p === r + slash))').replace('    if (!m || PRODUCT_ROOT_RE.test(m[0])) continue;', '    if (!m) continue;');
  ok(noExcl.split('PRODUCT_ROOT_RE.test(').length === ciSrc.split('PRODUCT_ROOT_RE.test(').length - 2, 'CONTROL: the second patched copy really drops BOTH /tmp/vs-ab-<uid> exclusions (argv roots + the candidate roots)');
  const ne = await import(M.write('scripts/ci.mjs', noExcl, 'no-product-root', { esm: true }));
  ok(ne.scratchOrphans({ procRoot: root, now: NOW, self: 999999 }).some((o) => o.pid === 830), 'CONTROL: without the exclusion the production Chrome under /tmp/vs-ab-<uid> would be reaped');
}

// ── §9d THE DIRECTORY SWEEP (B-60d2, 2026-10-07) — the dirs the reaper's evidence frees, and a suite ends what it made ──
// /tmp (tmpfs = RAM + swap) held 30 of 62 GB: 13 986 `vs-*` dirs older than a day. The process reaper never touched a
// directory. scripts/scratch-sweep.mjs dirVerdict is PURE (the table below); its driver runs over a fixture tree here
// (prefixes = a fixture root, `now` shifted a day on); patched copies prove each keep rule is load-bearing.
console.log('\n§9d the directory sweep (B-60d2)');
{
  const SW = await import('./scratch-sweep.mjs');
  const SC = await import('./scratch.mjs');
  const NOW = Date.now(), H = 3600 * 1000, OLD = NOW - 25 * H;
  const base = { now: NOW, mtimeMs: OLD, liveRoots: [] };
  const V = (o) => SW.dirVerdict({ ...base, ...o });
  ok(V({ path: '/tmp/vs-leak-12', name: 'vs-leak-12' }).verdict === 'reap', 'a minted, unheld dir whose newest write is a day old ⇒ reap');
  ok(V({ path: '/tmp/vs-work/verify-quota-r3', name: 'verify-quota-r3' }).verdict === 'reap', 'a verify workspace /tmp/vs-work/<lane> is a declared unit (scratch.mjs SCRATCH_SWEEP)');
  ok(/no minted prefix/.test(V({ path: '/tmp/other-12', name: 'other-12' }).why) && /no minted prefix/.test(V({ path: '/var/tmp/vs-x-1', name: 'vs-x-1' }).why) && /no minted prefix/.test(V({ path: '/tmp/vs-a/b', name: 'b' }).why), 'no minted prefix under a declared root ⇒ keep (a name, /var/tmp, a nested dir)');
  for (const p of ['/tmp/vs-ab-1000', '/tmp/vs-ab-u', '/tmp/vs-dev-1000', '/tmp/vs-work']) ok(/production root/.test(V({ path: p, name: path.basename(p) }).why), `a production root is never reaped: ${p}`);
  ok(/production root/.test(V({ path: '/tmp/vs-wt-1', name: 'vs-wt-1', keepList: ['/tmp/vs-wt-1/repo'] }).why), 'a dir CONTAINING the repo (keepList) ⇒ keep');
  ok(/^held/.test(V({ path: '/tmp/vs-x-1', name: 'vs-x-1', liveRoots: ['/tmp/vs-x-1/home/.cache'] }).why) && V({ path: '/tmp/vs-x-1', name: 'vs-x-1', liveRoots: ['/tmp/vs-x-10'] }).verdict === 'reap', 'a live process naming a path beneath it ⇒ keep (a sibling sharing the name head holds nothing)');
  ok(/^young/.test(V({ path: '/tmp/vs-x-1', name: 'vs-x-1', mtimeMs: NOW - 23 * H }).why), 'a newest write < 24 h ago ⇒ keep');
  ok(/symlink/.test(V({ path: '/tmp/vs-x-1', name: 'vs-x-1', symlink: true, isDir: false }).why) && /not a directory/.test(V({ path: '/tmp/vs-x-1', name: 'vs-x-1', isDir: false }).why), 'a symlink / a file ⇒ keep');
  ok(/owner is alive/.test(V({ path: '/tmp/vs-x-1', name: 'vs-x-1', owner: { alive: true, why: 'pid 7 alive' } }).why), "its run record's owner alive ⇒ keep");
  ok(/unknown/.test(V({ path: '/tmp/vs-x-1', name: 'vs-x-1', mtimeMs: null }).why), 'an unreadable tree ⇒ keep');
  // THE DRIVER over a fixture root, `now` a day on: the leak reaped; the held, the young-inside, the symlink, the unprefixed kept
  const FX = mktmp('sweep9d');
  const mkd = (n, files = 1) => { const d = path.join(FX, n); fs.mkdirSync(path.join(d, 'sub'), { recursive: true }); for (let i = 0; i < files; i++) fs.writeFileSync(path.join(d, 'sub', `f${i}`), 'x'.repeat(5000)); return d; };
  const leak = mkd('vs-leak-1', 3), held = mkd('vs-held-1'), youngIn = mkd('vs-younginside-1'), plainD = mkd('notvs-1');
  const TARGET = mktmp('sweep9d-target'); fs.writeFileSync(path.join(TARGET, 'precious'), 'keep me');
  fs.symlinkSync(TARGET, path.join(FX, 'vs-link-1'));
  const LATER = NOW + 25 * H;
  fs.utimesSync(path.join(youngIn, 'sub', 'f0'), LATER / 1000, LATER / 1000);   // its dir is old, one file beneath it is new
  const prefixes = [{ under: FX, prefix: 'vs-' }];
  const lines = [];
  const dry = SW.sweepScratchDirs({ prefixes, production: [], now: LATER + 1000, liveRoots: [held + '/sub'], dryRun: true, log: (l) => lines.push(l), readOwner: () => null });
  ok(dry.reaped.length === 1 && fs.existsSync(leak) && /dry run, nothing removed/.test(lines.at(-1)), 'the dry run names the one leak and removes nothing');
  lines.length = 0;
  const res = SW.sweepScratchDirs({ prefixes, production: [], now: LATER + 1000, liveRoots: [held + '/sub'], log: (l) => lines.push(l), readOwner: () => null });
  ok(!fs.existsSync(leak) && fs.existsSync(held) && fs.existsSync(youngIn) && fs.existsSync(plainD) && fs.existsSync(path.join(TARGET, 'precious')) && fs.lstatSync(path.join(FX, 'vs-link-1')).isSymbolicLink(), 'the driver reaps the leak only: held, young-inside (newest mtime in the TREE), unprefixed and the symlink (and what it points at) stay');
  ok(new RegExp(`^\\[ci\\] reaped dir ${leak.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} — newest write \\d+ h ago, no live process names it — \\d+ KB$`).test(lines[0] || ''), `ONE line per reaped root: ${lines[0]}`);
  ok(/^\[ci\] dir sweep: reaped 1 dir\(s\), \d+ KB \(vs-leak 1 \/ \d+ KB\); kept 3 /.test(lines.at(-1) || ''), `the summary line: ${lines.at(-1)}`);
  let refused = ''; try { SW.removeUnit(path.join(FX, 'vs-link-1'), { prefixes }); } catch (e) { refused = e.message; }
  ok(/symlink/.test(refused) && fs.existsSync(path.join(TARGET, 'precious')), 'removeUnit refuses a symlink even when told to');
  // CONTROLS — patched copies of the module, each without one keep rule, reap what it must not
  const SWSRC = fs.readFileSync(path.join(REPO, 'scripts/scratch-sweep.mjs'), 'utf8');
  const MUT = mktmp('sweep9d-mut'), M9d = mutantCopies('cigate9d', REPO);
  const mutant = async (tag, from, to) => {
    ok(SWSRC.includes(from), `CONTROL ${tag}: the patched line is in scratch-sweep.mjs`);
    return import(pathToFileURL(M9d.write('scripts/scratch-sweep.mjs', SWSRC.replace(from, to), tag)).href);
  };
  const CISRC = fs.readFileSync(path.join(REPO, 'scripts/ci.mjs'), 'utf-8');
  const mutant9 = async (tag, from, to) => { ok(CISRC.includes(from), `CONTROL ${tag}: the patched line is in ci.mjs`); return import(pathToFileURL(M9d.write('scripts/ci.mjs', CISRC.replace(from, to), tag)).href); };
  const mAge = await mutant('no-age', "if (age < staleMs) return keep(", "if (false) return keep(");
  ok(mAge.dirVerdict({ ...base, path: '/tmp/vs-x-1', name: 'vs-x-1', mtimeMs: NOW - H }).verdict === 'reap', 'CONTROL: without the age rule a dir written an hour ago is reaped (red)');
  const mHeld = await mutant('no-held', "if (held) return keep(", "if (false) return keep(");
  ok(mHeld.dirVerdict({ ...base, path: '/tmp/vs-x-1', name: 'vs-x-1', liveRoots: ['/tmp/vs-x-1/home'] }).verdict === 'reap', 'CONTROL: without the held rule a dir a live process names is reaped (red)');
  const mLink = await mutant('follows', "if (symlink) return keep(", "if (false) return keep(");
  ok(mLink.dirVerdict({ ...base, path: '/tmp/vs-x-1', name: 'vs-x-1', symlink: true }).verdict === 'reap', 'CONTROL: without the symlink rule a link is judged as its target (red)');
  const mTree = await mutant('own-mtime', "if (st.isDirectory()) for (const e of fs.readdirSync(d)) stack.push(path.join(d, e));", "");
  ok(mTree.treeFacts(youngIn, { stopAt: LATER - H }).young === false && SW.treeFacts(youngIn, { stopAt: LATER - H }).young === true, "CONTROL: judging the dir's OWN mtime misses the new file beneath it (red); the tree walk sees it");
  // A SUITE ENDS WHAT IT MADE: scratch.mjs registers a suite's mint and removes it at exit; keepScratch opts out; a helper is never a suite
  const scratchUrl = pathToFileURL(path.join(REPO, 'scripts/scratch.mjs')).href;
  const body = (tag) => `import { scratchDir, keepScratch } from ${JSON.stringify(scratchUrl)};\nconst a = scratchDir('cigate9d-${tag}-a'), b = keepScratch(scratchDir('cigate9d-${tag}-b'));\nconsole.log(JSON.stringify([a, b]));\n${tag === 'throw' ? "throw new Error('a red suite');" : ''}`;
  for (const [file, tag, ends] of [['test-fx9d.mjs', 'ok', true], ['test-fx9d-red.mjs', 'throw', true], ['helper-fx9d.mjs', 'helper', false]]) {
    const f = path.join(MUT, file); fs.writeFileSync(f, body(tag));
    const r = spawnSync(process.execPath, [f], { encoding: 'utf8', timeout: 20000 });
    let made = []; try { made = JSON.parse(r.stdout.trim().split('\n')[0]); } catch { }
    ok(made.length === 2 && fs.existsSync(made[0]) === !ends && fs.existsSync(made[1]), `${file}: ${ends ? 'its scratch dir is gone after exit' + (tag === 'throw' ? ' (a throw too)' : '') + ', the keepScratch one stays' : 'a helper (not a scripts/test-*.mjs) keeps what it made'}`);
    for (const d of made) tmpDirs.push(d);
  }
  let refusedEnd = ''; try { SC.endScratchAtExit('/home/someone/data'); } catch (e) { refusedEnd = e.message; }
  ok(/not a \/tmp\/vs-\* scratch dir/.test(refusedEnd), 'endScratchAtExit refuses a path that is not a scratch dir');
  // r5870 (lane bl-vault): A SUITE's FOLDER IS REMOVABLE AT ITS END, WHATEVER ITS LEGS DID TO THE MODES — the vault run fixture's shape
  // (scripts/vault-run-world.mjs: a read-only `ghbin`, 0555, a file in it); RED: the release's end (rm -rf, its error swallowed) leaves
  // the folder standing with that bin, as 525 `vs-vault-run-<pid>` folders stood on the build machine
  const roBody = (url) => `import { scratchDir } from ${JSON.stringify(url)};\nimport fs from 'node:fs';\nimport path from 'node:path';\nconst a = scratchDir('cigate9d-ro');\nconst bin = path.join(a, 'ghbin'); fs.mkdirSync(bin, { recursive: true }); fs.writeFileSync(path.join(bin, 'gh'), 'x', { mode: 0o555 }); fs.chmodSync(bin, 0o555);\nfs.writeFileSync(path.join(a, 'other.txt'), 'y');\nconsole.log(JSON.stringify([a]));\n`;
  const runRo = (url, file) => { const f = path.join(MUT, file); fs.writeFileSync(f, roBody(url)); const r = spawnSync(process.execPath, [f], { encoding: 'utf8', timeout: 20000 }); let made = []; try { made = JSON.parse(r.stdout.trim().split('\n')[0]); } catch { } return { made, stderr: String(r.stderr || '').slice(0, 400) }; };
  const ro = runRo(scratchUrl, 'test-fx9d-ro.mjs');
  ok(ro.made.length === 1 && !fs.existsSync(ro.made[0]), 'r5870: a suite whose folder holds a READ-ONLY bin (0555, a file in it — the vault run fixture\'s shape) leaves NOTHING at its end', ro);
  const SCSRC = fs.readFileSync(path.join(REPO, 'scripts/scratch.mjs'), 'utf8');
  const END_NOW = SCSRC.slice(SCSRC.indexOf('function endAll() {'), SCSRC.indexOf('  ENDS.clear();\n}\n', SCSRC.indexOf('function endAll() {')) + '  ENDS.clear();\n}\n'.length);
  const END_REL = "function endAll() { for (const d of ENDS) { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 3, retryDelay: 50 }); } catch { } } ENDS.clear(); }\n";   // the release's end, carried
  ok(END_NOW.startsWith('function endAll() {') && END_NOW.includes('removeOwnTree(d)'), 'CONTROL: the end\'s text is in scratch.mjs (it removes through removeOwnTree)');
  const relScratch = M9d.write('scripts/scratch.mjs', SCSRC.replace(END_NOW, END_REL), 'scratch-end-release');
  const ror = runRo(pathToFileURL(relScratch).href, 'test-fx9d-ro-red.mjs');
  ok(ror.made.length === 1 && fs.existsSync(path.join(ror.made[0], 'ghbin', 'gh')), 'RED (the release\'s end: rm -rf, its error swallowed): the folder STANDS with its read-only bin — the shape of the 525', ror);
  for (const d of [...ro.made, ...ror.made]) if (fs.existsSync(d)) SC.removeOwnTree(d);   // this suite's own leftovers, removed by the cure itself
  // THE SWEEP (the one safe way for the 525 that stand: the sweep's own verdict a unit, then its removal): a unit whose own folder lost
  // its write bit is REAPED — its folders given their owner's rwx back, lstat-walked, a link inside never followed (its target untouched)
  const roScene = () => {
    const fx = mktmp('sweep9d-ro'), unit = path.join(fx, 'vs-roleft-77'), out = mktmp('sweep9d-ro-out');
    fs.writeFileSync(path.join(out, 'precious'), 'keep me'); fs.chmodSync(out, 0o755);
    fs.mkdirSync(path.join(unit, 'ghbin'), { recursive: true }); fs.writeFileSync(path.join(unit, 'ghbin', 'gh'), 'x'); fs.symlinkSync(out, path.join(unit, 'ghbin', 'out-link')); fs.chmodSync(path.join(unit, 'ghbin'), 0o555);
    return { fx, unit, out };
  };
  const rs = roScene(), l2 = [];
  const s2 = SW.sweepScratchDirs({ prefixes: [{ under: rs.fx, prefix: 'vs-' }], production: [], now: LATER + 1000, liveRoots: [], log: (l) => l2.push(l), readOwner: () => null });
  ok(s2.reaped.length === 1 && !s2.failed.length && !fs.existsSync(rs.unit) && fs.readFileSync(path.join(rs.out, 'precious'), 'utf8') === 'keep me' && (fs.statSync(rs.out).mode & 0o777) === 0o755, 'r5870: a unit holding a READ-ONLY folder is REAPED by the sweep — the link inside it never followed (its target\'s file and mode untouched)', l2);
  const UNIT_NOW = "  const r = removeOwnTree(p, { rm, ...(lstat ? { lstat } : {}) });   // r5962: a mount point in it ⇒ left for a person, said. r5870: a unit whose own folders lost their write bit is removed too (lstat-walked, no link followed)\n  if (r !== true) throw r;\n";
  const mRm = await mutant('rm-only', UNIT_NOW, "  rm(p, { recursive: true, force: true, maxRetries: 3, retryDelay: 50 });\n");
  const rs2 = roScene(), l2r = [];
  const s2r = mRm.sweepScratchDirs({ prefixes: [{ under: rs2.fx, prefix: 'vs-' }], production: [], now: LATER + 1000, liveRoots: [], log: (l) => l2r.push(l), readOwner: () => null });
  ok(s2r.failed.length === 1 && fs.existsSync(path.join(rs2.unit, 'ghbin', 'gh')), 'RED (the release\'s removeUnit: a plain rm): the read-only unit cannot be reaped — it stands', l2r);
  SC.removeOwnTree(rs2.unit);
  // r5962 THE WALK NEVER ENTERS ANOTHER FILE SYSTEM: a unit holding a mount point (a stand-in reply for ONE entry's device, the seam)
  // is never handed to the remover — the entry not listed, not changed, nothing removed, the unit left and SAID by name; RED: the walk
  // as it was (9a059234e's, the seam alone added), its first removal refused (placed): it lists the mount, gives a folder INSIDE it
  // its owner's bits back and removes through it
  const mntScene = () => {
    const fx = mktmp('sweep9d-mnt'), unit = path.join(fx, 'vs-mnt-5'), mnt = path.join(unit, 'mnt');
    fs.mkdirSync(path.join(mnt, 'ro'), { recursive: true }); fs.writeFileSync(path.join(unit, 'a.txt'), 'a'); fs.writeFileSync(path.join(mnt, 'inner.txt'), 'another file system\'s'); fs.writeFileSync(path.join(mnt, 'ro', 'f'), 'f'); fs.chmodSync(path.join(mnt, 'ro'), 0o555);
    const lstat = (q) => { const s = fs.lstatSync(q); return path.resolve(String(q)) !== mnt ? s : { ...s, dev: s.dev + 1, mode: s.mode, isDirectory: () => s.isDirectory(), isSymbolicLink: () => s.isSymbolicLink(), isFile: () => s.isFile() }; };   // the seam: mnt is ANOTHER device
    return { fx, unit, mnt, lstat };
  };
  const ms = mntScene();
  let rmCalls = 0; const rmSpy = (...a) => { rmCalls++; return fs.rmSync(...a); };
  const mr = SC.removeOwnTree(ms.unit, { rm: rmSpy, lstat: ms.lstat });
  const roMode = (sc) => fs.statSync(path.join(sc.mnt, 'ro')).mode & 0o777;
  ok(mr !== true && mr.code === 'EXDEV' && /^a mount point stands in it: mnt — not removed, left for a person$/.test(mr.message) && rmCalls === 0 && fs.existsSync(path.join(ms.unit, 'a.txt')) && fs.existsSync(path.join(ms.mnt, 'inner.txt')) && roMode(ms) === 0o555,
    'r5962: a folder holding a MOUNT POINT (another device, the seam) is never handed to the remover — the mount not listed, not changed (a folder in it still 0555), nothing removed, the folder left and SAID («a mount point stands in it: mnt»)', { mr: mr && mr.message, rmCalls, ro: roMode(ms).toString(8) });
  const SCSRC2 = fs.readFileSync(path.join(REPO, 'scripts/scratch.mjs'), 'utf8');
  const FN_NOW = SCSRC2.slice(SCSRC2.indexOf('export function removeOwnTree('), SCSRC2.indexOf('\n}\n', SCSRC2.indexOf('export function removeOwnTree(')) + 3);
  const FN_9A0 = "export function removeOwnTree(dir, { rm = fs.rmSync, lstat = fs.lstatSync } = {}) {\n  const opts = { recursive: true, force: true, maxRetries: 3, retryDelay: 50 };\n  try { rm(dir, opts); return true; } catch (e) { if (!e || (e.code !== 'EACCES' && e.code !== 'EPERM')) return e || new Error('removal failed'); }\n  for (const stack = [dir]; stack.length;) {\n    const d = stack.pop();\n    let st = null; try { st = lstat(d); } catch { continue; }\n    if (!st.isDirectory()) continue;\n    if ((st.mode & 0o700) !== 0o700) { try { fs.chmodSync(d, (st.mode & 0o7777) | 0o700); } catch { continue; } }\n    let names = []; try { names = fs.readdirSync(d); } catch { continue; }\n    for (const n of names) stack.push(path.join(d, n));\n  }\n  try { rm(dir, opts); return true; } catch (e) { return e; }\n}\n";   // 9a059234e's walk, carried (a depth-1 clone may lack that commit), the lstat seam alone added
  ok(FN_NOW.startsWith('export function removeOwnTree(') && FN_NOW.includes('st.dev !== root.dev'), 'CONTROL: the walk\'s text is in scratch.mjs (it reads the root\'s device)');
  const SC9 = await import(pathToFileURL(M9d.write('scripts/scratch.mjs', SCSRC2.replace(FN_NOW, FN_9A0), 'walk-as-it-was')).href);
  const ms2 = mntScene();
  let first = true; const rmFirstRefused = (...a) => { if (first) { first = false; throw Object.assign(new Error('EACCES: a placed first refusal'), { code: 'EACCES' }); } return fs.rmSync(...a); };
  const ro2Before = roMode(ms2), mr2 = SC9.removeOwnTree(ms2.unit, { rm: rmFirstRefused, lstat: ms2.lstat });
  ok(ro2Before === 0o555 && mr2 === true && !fs.existsSync(path.join(ms2.mnt, 'inner.txt')), 'RED (the walk as it was): it entered the mount — gave a folder INSIDE it its owner\'s bits back and removed THROUGH it (another file system\'s file gone)', { mr2: mr2 === true ? 'removed' : mr2 && mr2.message });
  // …and the SWEEP: such a unit is left and said in its family's one counted line; the unit, its own file and the mount's stand
  const ms3 = mntScene(), l4 = [];
  const s4 = SW.sweepScratchDirs({ prefixes: [{ under: ms3.fx, prefix: 'vs-' }], production: [], now: LATER + 1000, liveRoots: [], log: (l) => l4.push(l), readOwner: () => null, lstat: ms3.lstat });
  ok(s4.failed.length === 1 && !s4.reaped.length && fs.existsSync(path.join(ms3.mnt, 'inner.txt')) && fs.existsSync(path.join(ms3.unit, 'a.txt')) && l4.some((l) => /^\[ci\] dir sweep: could not reap 1 vs-mnt dir\(s\) — a mount point stands in it: mnt — not removed, left for a person \(the first: /.test(l)), 'r5962: the dir sweep leaves a unit holding a mount point and SAYS it in its family\'s one counted line', l4);
  for (const sc of [ms, ms3]) { fs.chmodSync(path.join(sc.mnt, 'ro'), 0o755); SC.removeOwnTree(sc.unit); }   // this suite's own scenes, the seam gone: removed
  // r5981 (lane bl-vault, found by lane bl-browser-a): THE GATE's REAPER AND SWEEP NEVER TAKE A FOLDER OR A PROCESS OF THE PRODUCT, AND
  // THE LIST OF THE PRODUCT's OWN CANNOT FALL BEHIND THE PRODUCT — ONE list (scripts/scratch-run.mjs PRODUCT_TMP_NAMES) both read
  {
    const RUN = await import('./scratch-run.mjs'), CI5 = await import('./ci.mjs');
    ok(RUN.PRODUCT_OWNER_FILE === createRequire(import.meta.url)('../src/owner-mark.js').OWNER_FILE && RUN.PRODUCT_TMP_NAMES.filter((r) => r.mark).every((r) => r.mark === RUN.PRODUCT_OWNER_FILE), 'r5981: the owner mark\'s name the list reads (carried in scripts/scratch-run.mjs) IS src/owner-mark.js OWNER_FILE — a moved mark is red here', RUN.PRODUCT_OWNER_FILE);
    ok(CI5.PRODUCT_ROOT_RE === RUN.PRODUCT_ROOT_RE && SC.SCRATCH_SWEEP.production[0] === RUN.PRODUCT_ROOT_RE, 'r5981: ONE list — the reaper\'s PRODUCT_ROOT_RE and the sweep\'s production root are the same object, made from PRODUCT_TMP_NAMES (never two copies)');
    // THE CENSUS: every `vs-…` name in a product source that builds a path under the temp folder is a row, or said not to be a folder
    const NOT_A_TMP_FOLDER = Object.freeze({
      'vs-bk-': 'a browser profile backup (src/browser-profiles.js), swept inside ~/.vibespace/browser-profiles — and an agent browser\'s session name under its socket root (src/browser-attach.js), never a folder of the temp root',
      'vs-bk-00000000': 'the socket name\'s length sample under the agent browser\'s socket root (src/browser-attach.js SOCKET_TAIL_BYTES)',
      'vs-bp-00000000': 'the same sample\'s namespace name (src/browser-attach.js)',
      'vs-stop-follow-': 'an interrupt\'s request id (data/bin/chat-wrapper.js), not a path',
      'vs-stop-again-': 'an interrupt\'s request id (data/bin/chat-wrapper.js, B-2f5a: a Stop that came too early, given once more), not a path',
      'vs-stop-hold-': 'an interrupt\'s request id (data/bin/chat-wrapper.js, B-fcd6: the held Stop handed on), not a path — the twin of the entry above',
      'vs-hold-': 'the request id of the interrupt a hold sends (data/bin/chat-wrapper.js, a turn that the program began by itself), not a path',
      'vs-jump-': 'a jump\'s interrupt request id (data/bin/chat-wrapper.js, B-60a0 U3: a peer\'s «now»), not a path',
      'vs-jump-flags-': 'the request id of the settings frame a jump\'s restart hands the new CLI (data/bin/chat-wrapper.js, B-60a0 U3), not a path',
      'vs-fastbin': 'the name src/mounts.js hands a shell script as its own name (fastBinCopyArgv, B-bcb8 slice 2): an argument word, never a path',
      'vs-wire-probe-': 'src/fixture-guard.js\'s table of a TEST tool\'s HOME prefix it guards by name — a folder the product never makes',
      'vs-vault-decrypt-': 'the vault decrypt\'s memory place under $XDG_RUNTIME_DIR (src/server/vault-files.js placeNameOf, B-0830 U3a (b)) — never a folder of the temp root; its start sweep removes that exact path (the file\'s temp token is the act\'s mkdtemp INSIDE that place)',
    });
    const TMP_TOKEN = /os2?\.tmpdir\(\)|\btmpdir\(\)|['"`]\/tmp\b|\/tmp\/vs-|\btmpBase\b|\bTMP_BASE\b|\bTMPDIR\b|\brunRoot\(\)|mkdtemp/;
    const VS_TOKEN = /(?<=['"`/])vs-[a-z][a-z0-9]*(?:-[a-z0-9]+)*-?/g;
    const codeOf = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => (/['"`][^'"`\n]*\/\/|:\/\//.test(l) ? l : l.replace(/\/\/.*$/, ''))).join('\n');
    const census = (files) => {
      const unknown = [], seen = new Map();
      for (const [f, text] of files) {
        const c = codeOf(text); if (!TMP_TOKEN.test(c)) continue;
        for (const m of c.matchAll(VS_TOKEN)) {
          const tok = m[0]; if (NOT_A_TMP_FOLDER[tok]) continue;
          const row = RUN.PRODUCT_TMP_NAMES.find((r) => tok === r.prefix || tok.startsWith(r.prefix));
          if (row) { if (!seen.has(row.prefix)) seen.set(row.prefix, new Set()); seen.get(row.prefix).add(f); } else unknown.push(`${tok} (${f})`);
        }
      }
      return { unknown: [...new Set(unknown)], seen };
    };
    const listed = String(spawnSync('git', ['ls-files', 'server.js', 'src', 'data/bin'], { cwd: REPO, encoding: 'utf8', env: GIT_ENV }).stdout || '').split('\n').filter((f) => f && !f.startsWith('src/lib/') && (/\.(c?js|mjs)$/.test(f) || f.startsWith('data/bin/')));
    const files = listed.map((f) => { try { const b = fs.readFileSync(path.join(REPO, f)); return b.includes(0) ? null : [f, b.toString('utf8')]; } catch { return null; } }).filter(Boolean);
    const cs = census(files);
    const dead = RUN.PRODUCT_TMP_NAMES.filter((r) => !(cs.seen.get(r.prefix) || new Set()).has(r.file)).map((r) => `${r.prefix} (${r.file})`);
    ok(files.length > 300 && !cs.unknown.length && !dead.length, `r5981 THE CENSUS: every name the product's ${files.length} hub-side sources build under the temp folder with the scratch prefix is a row of the one list (${RUN.PRODUCT_TMP_NAMES.length} rows, each found in its own file) or said not to be a folder`, { unknown: cs.unknown, dead });
    const planted = census([...files, ['src/zz-planted-root.js', "const d = path.join(os.tmpdir(), `vs-newroot-${process.getuid()}`);\n"]]);
    ok(planted.unknown.includes('vs-newroot- (src/zz-planted-root.js)'), 'CONTROL: a planted product line making a THIRD folder under the temp folder (vs-newroot-<uid>) turns the census red, by its name and file', planted.unknown);
    // r6054: the refusal judges the NAME (its folder begins with a row's prefix), never the minted string against a row's whole shape —
    // planted process numbers of five, six and seven digits; RED: the tip's form (cb1bc65b5's, carried), whose refusal of a made-for-one-act
    // name (`key` ⇒ vs-key-<pid>, the shape vs-key-[A-Za-z0-9]{6}) depended on the pid having six digits
    const PIDS = [12345, 123456, 1234567];
    const tipForm = (name, pid) => RUN.PRODUCT_TMP_NAMES.find((r) => !r.mark && new RegExp(`^(?:${r.name.source})$`).test(`vs-${name}-${pid}`)) || null;
    const byName = PIDS.map(() => !!SC.productRowOfName('key')), byTip = PIDS.map((pid) => !!tipForm('key', pid));
    let keyThrew = ''; try { SC.scratch('key'); } catch (e) { keyThrew = e.message; }
    ok(byName.every(Boolean) && /folder begins with vs-key-/.test(keyThrew) && ['tok', 'pvtest', 'hostkey', 'agentd-stage', 'dev-anything', 'vault-run'].every((n) => !!SC.productRowOfName(n)) && !SC.productRowOfName('keys') && !SC.productRowOfName('device-durable'),
      'r6054: a suite\'s name whose folder would BEGIN with a product row\'s prefix is refused whatever its process number (planted 5, 6 and 7 digits) — `keys` / `device-durable` stay free', { byName, keyThrew });
    ok(JSON.stringify(byTip) === JSON.stringify([false, true, false]), 'RED (the tip\'s form: the minted string against the whole shape): `key` refused ONLY with a six-digit pid — a refusal by a process number', byTip);
    let cmThrew = ''; try { SC.scratch('cm'); } catch (e) { cmThrew = e.message; }
    ok(/would mint \/tmp\/vs-cm-<pid> — its folder begins with vs-cm-, the product's own ssh connection sharing's control folder/.test(cmThrew), 'r5981: scripts/scratch.mjs refuses to mint a product shape (scratch(\'cm\') ⇒ /tmp/vs-cm-<pid>) — no suite hides under it', cmThrew);
    // THE REAPER: a product process rooted ONLY in each of the two (and the device's, and a marked sweeper folder) is never a candidate
    const rootP = mktmp('procroot-r5981');
    const mkP = (pid, { name, argv, ppid, cwd, env = {}, born = OLD }) => {
      const d = path.join(rootP, String(pid)); fs.mkdirSync(d);
      fs.writeFileSync(path.join(d, 'stat'), `${pid} (${name.slice(0, 15)}) S ${ppid} ${pid} ${pid} 0 -1 4194560 0 0 0 0 0 0 0 0 20 0 1 0 12345 0 0`);
      fs.writeFileSync(path.join(d, 'cmdline'), argv.join('\0') + '\0');
      fs.writeFileSync(path.join(d, 'environ'), Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\0') + '\0');
      fs.symlinkSync(cwd, path.join(d, 'cwd')); fs.utimesSync(d, born / 1000, born / 1000);
    };
    const home = path.join(HOME_OF_OWNER, 'workspace', 'vibespace');
    mkP(1, { name: 'systemd', argv: ['/usr/lib/systemd/systemd', '--user'], ppid: 0, cwd: '/' });
    mkP(951, { name: 'ssh', argv: ['ssh', '-o', 'ControlMaster=auto', '-o', 'ControlPath=/tmp/vs-cm-4242/cm-%C', '-o', 'ControlPersist=600', '-fN', 'host-made-up'], ppid: 1, cwd: home, env: { HOME: HOME_OF_OWNER } });   // a detached ControlMaster
    mkP(952, { name: 'rclone', argv: ['rclone', 'mount', 'made-up:', '/mnt/made-up', '--rc', '--rc-addr=/tmp/vs-mounts-4242/m1.sock'], ppid: 1, cwd: home, env: { HOME: HOME_OF_OWNER } });   // a mount's daemon
    mkP(953, { name: 'node', argv: ['node', '/home/cigate-owner/.vibespace/agentd/current/agentd.js', '/tmp/vs-dev-4242/d-0a1b2c3d.sock'], ppid: 1, cwd: home, env: { HOME: HOME_OF_OWNER } });   // the device agent
    mkP(954, { name: 'node', argv: ['node', 'made-up-tool.js'], ppid: 1, cwd: '/tmp/vs-vault-run-q1w2e3', env: { HOME: HOME_OF_OWNER } });   // a run of the product's vault door, its folder MARKED
    mkP(955, { name: 'node', argv: ['node', 'made-up-tool.js'], ppid: 1, cwd: '/tmp/vs-vault-run-4242', env: { HOME: HOME_OF_OWNER } });   // the 525's shape: NO mark — not the product's
    const MARKED = '/tmp/vs-vault-run-q1w2e3';
    const exists5 = (q) => q === MARKED || q === MARKED + '/.owner';   // a tmp cleaner took every other folder; the marked one stands with its mark
    const ids5 = (mod) => mod.scratchOrphans({ procRoot: rootP, now: NOW, self: 999999, exists: exists5 }).map((o) => o.pid).sort((a, b) => a - b);
    const got = ids5(CI5);
    ok(![951, 952, 953, 954].some((x) => got.includes(x)) && got.includes(955), 'r5981: a ControlMaster rooted in /tmp/vs-cm-<uid>, a mount daemon in /tmp/vs-mounts-<uid>, the device agent in /tmp/vs-dev-<uid> and a run in a MARKED vault-run folder are NEVER candidates (their folders gone or not); the unmarked shape of the 525 still is', got);
    const CIT = fs.readFileSync(path.join(REPO, 'scripts/ci.mjs'), 'utf8');
    const IMP = 'SCRATCH_ROOT_RE, PRODUCT_ROOT_RE, productMarkedRow, SCRATCH_ROOTS_ENV,', EXP = 'export { PRODUCT_ROOT_RE };';
    ok(CIT.includes(IMP) && CIT.includes(EXP), 'CONTROL: the list\'s import and export are in ci.mjs');
    const relList = M9d.write('scripts/ci.mjs', CIT.replace(IMP, 'SCRATCH_ROOT_RE, productMarkedRow, SCRATCH_ROOTS_ENV,').replace(EXP, 'export const PRODUCT_ROOT_RE = /^\\/tmp\\/vs-ab-(?:\\d+|u)$/;'), 'r5981-release-list');
    const gotR = ids5(await import(pathToFileURL(relList).href));
    ok([951, 952, 953].every((x) => gotR.includes(x)), 'RED (the release\'s list: the agent browser\'s shape alone): the ControlMaster, the mount daemon and the device agent are CANDIDATES', gotR);
    const MARK_NOW = CIT.slice(CIT.indexOf('    const marked = claims.filter('), CIT.indexOf('\n', CIT.indexOf('    if (marked.length)')) + 1);
    const noMark = M9d.write('scripts/ci.mjs', CIT.replace(MARK_NOW, ''), 'r5981-no-mark');
    ok(MARK_NOW.length > 80 && ids5(await import(pathToFileURL(noMark).href)).includes(954), 'RED (no read of the owner mark): the run in the MARKED vault-run folder is a candidate');
    // THE SWEEP: such a folder is never reaped — by its shape (the one list's rows) or by its owner mark; the 525's unmarked shape is
    const FX5 = mktmp('sweep9d-prod'), mkU = (n, mark) => { const d = path.join(FX5, n); fs.mkdirSync(path.join(d, 'sub'), { recursive: true }); fs.writeFileSync(path.join(d, 'sub', 'f'), 'x'); if (mark) fs.writeFileSync(path.join(d, '.owner'), '{"pid":1}'); return d; };
    const uCm = mkU('vs-cm-4242'), uMn = mkU('vs-mounts-4242'), uMk = mkU('vs-vault-run-q1w2e3', true), uOld = mkU('vs-vault-run-4242');
    const sw5 = (mod, production) => { const l = []; const r = mod.sweepScratchDirs({ prefixes: [{ under: FX5, prefix: 'vs-' }], production, now: LATER + 1000, liveRoots: [], log: (x) => l.push(x), readOwner: () => null, dryRun: true }); return { reaped: r.reaped.map((x) => path.basename(x.path)).sort(), l }; };
    const s5 = sw5(SW, [RUN.productRootRe(FX5)]);
    ok(JSON.stringify(s5.reaped) === JSON.stringify(['vs-vault-run-4242']), 'r5981: the dir sweep never reaps /…/vs-cm-<uid>, /…/vs-mounts-<uid> (the one list\'s rows) nor a vault-run folder holding its owner mark — the 525\'s unmarked shape it still reaps (a dry run here)', s5);
    const s5r = sw5(SW, [RUN.productRootRe(FX5, RUN.PRODUCT_TMP_NAMES.filter((r) => r.prefix !== 'vs-cm-' && r.prefix !== 'vs-mounts-'))]);
    ok(s5r.reaped.includes('vs-cm-4242') && s5r.reaped.includes('vs-mounts-4242'), 'RED (the list without the two rows): both folders are reaped', s5r.reaped);
    const SWT = fs.readFileSync(path.join(REPO, 'scripts/scratch-sweep.mjs'), 'utf8'), SWMARK = SWT.slice(SWT.indexOf('      { const row = st.isDirectory() && !st.isSymbolicLink() ? productMarkedRow('), SWT.indexOf('\n', SWT.indexOf('      { const row = st.isDirectory() && !st.isSymbolicLink() ? productMarkedRow(')) + 1);
    const swNoMark = await import(pathToFileURL(M9d.write('scripts/scratch-sweep.mjs', SWT.replace(SWMARK, ''), 'r5981-sweep-no-mark')).href);
    ok(SWMARK.length > 80 && sw5(swNoMark, [RUN.productRootRe(FX5)]).reaped.includes('vs-vault-run-q1w2e3'), 'RED (the sweep without the owner mark\'s read): the product\'s MARKED folder is reaped');
  }
  // A CLASS THE SWEEP CANNOT REMOVE IS ONE LINE WITH ITS COUNT (the first folder and its reason), never a line a folder
  const failScene = () => { const fx = mktmp('sweep9d-fail'); for (const n of ['vs-stuck-1', 'vs-stuck-2', 'vs-stuck-3']) fs.mkdirSync(path.join(fx, n, 'sub'), { recursive: true }); return fx; };
  const refuse = () => { throw Object.assign(new Error('EACCES: permission denied, a placed refusal'), { code: 'EACCES' }); };
  const f3 = failScene(), l3 = [];
  const s3 = SW.sweepScratchDirs({ prefixes: [{ under: f3, prefix: 'vs-' }], production: [], now: LATER + 1000, liveRoots: [], log: (l) => l3.push(l), readOwner: () => null, rm: refuse });
  const fl3 = l3.filter((l) => /could not reap/.test(l));
  ok(s3.failed.length === 3 && fl3.length === 1 && /^\[ci\] dir sweep: could not reap 3 vs-stuck dir\(s\) — EACCES: permission denied, a placed refusal \(the first: \/.*vs-stuck-\d\)$/.test(fl3[0]) && /3 refused/.test(l3.at(-1) || ''), 'r5870: three units the sweep cannot remove (a placed refusal) are ONE line with their count, the first folder and its reason — the summary counts them', l3);
  const SWSRC2 = fs.readFileSync(path.join(REPO, 'scripts/scratch-sweep.mjs'), 'utf8');
  const PUSH_NOW = "res.failed.push({ path: p, name, family: familyOf(name), why: e.message }); continue; }   // r5870: said ONCE a family below, with its count";
  const FAM_NOW = SWSRC2.slice(SWSRC2.indexOf('  // r5870: a class the sweep CANNOT remove is ONE line'), SWSRC2.indexOf('  log(sweepSummary(res, { dryRun }));'));
  ok(SWSRC2.includes(PUSH_NOW) && FAM_NOW.length > 80, 'CONTROL: the failure lines\' text is in scratch-sweep.mjs');
  const mLine = await import(pathToFileURL(M9d.write('scripts/scratch-sweep.mjs', SWSRC2.replace(PUSH_NOW, "res.failed.push({ path: p, why: e.message }); log(`[ci] dir sweep: could not reap ${p} — ${e.message}`); continue; }").replace(FAM_NOW, ''), 'line-a-folder')).href);
  const f3r = failScene(), l3r = [];
  mLine.sweepScratchDirs({ prefixes: [{ under: f3r, prefix: 'vs-' }], production: [], now: LATER + 1000, liveRoots: [], log: (l) => l3r.push(l), readOwner: () => null, rm: refuse });
  ok(l3r.filter((l) => /could not reap/.test(l)).length === 3, 'RED (the release\'s driver): a line a folder — three lines for three', l3r);
  // B-0d6d: THE ROOTS ARE REMOVED LAST — a suite's own exit hooks still read their roots (a fake's launches.log names the pids
  // it kills): one added in the turn of the first mint, one a turn later in the SAME turn as the exit; by process.exit, by an
  // uncaught throw, past a hook that throws and at the loop's end; two copies of the module in one process (the real one + a twin) end both roots.
  // RED controls: the closer armed alone (the old order) runs first and the hooks read removed roots; without the emit's
  // finally a throwing hook leaves the roots on disk
  const SCRSRC = fs.readFileSync(path.join(REPO, 'scripts/scratch.mjs'), 'utf8');
  const MOVE = "process.removeListener('exit', endAll); process.on('exit', endAll);\n", FIN = 'try { return emit.call(this, event, ...rest); } finally { endAll(); }';
  ok(SCRSRC.includes(MOVE) && SCRSRC.includes(FIN), 'CONTROL B-0d6d: the patched lines are in scratch.mjs');
  const orderBody = (urls) => `import fs from 'node:fs';\n${urls.map((u, i) => `import { scratchDir as m${i} } from ${JSON.stringify(u)};`).join('\n')}\nconst roots = [${urls.map((_, i) => `m${i}('cigate9d-order${i}')`).join(', ')}];\nfor (const r of roots) fs.writeFileSync(r + '/launches.log', '1');\nconst seen = [];\nconst read = (tag) => () => seen.push(tag + ':' + roots.every((r) => fs.existsSync(r + '/launches.log')));\nprocess.on('exit', read('same-turn'));\nawait new Promise((r) => setTimeout(r, 5));\nprocess.once('exit', read('later'));\nprocess.on('exit', () => console.log(JSON.stringify({ roots, seen })));\nif (process.argv[2] === 'hook-throws') process.on('exit', () => { throw new Error('a hook that throws'); });\nif (process.argv[2] === 'throw') throw new Error('a red suite'); else if (process.argv[2] !== 'natural') process.exit(0);\n`;
  const twinUrl = pathToFileURL(M9d.write('scripts/scratch.mjs', SCRSRC, 'twin', { same: true })).href;
  const oldUrl = pathToFileURL(M9d.write('scripts/scratch.mjs', SCRSRC.replace(MOVE, ''), 'old-order')).href;
  const noFinUrl = pathToFileURL(M9d.write('scripts/scratch.mjs', SCRSRC.replace(FIN, 'return emit.call(this, event, ...rest);'), 'no-finally')).href;   // the move kept, the finally gone (a copy that parses)
  const runOrder = (file, urls, road) => new Promise((res) => {
    const f = path.join(MUT, file); fs.writeFileSync(f, orderBody(urls));
    const c = spawn(process.execPath, [f, road], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = '';
    const t = setTimeout(() => endOwn(c, `the child ${file} at its 20 s bound`), 20000);
    c.stdout.on('data', (d) => { out += d; }); c.on('close', (code) => { clearTimeout(t); let o = null; try { o = JSON.parse(out.trim().split('\n').pop()); } catch { } if (o) for (const d of o.roots) tmpDirs.push(d); res({ code, o }); });
  });
  const [ord, ordThrow, ordHook, ordOld, ordNoFin, ordNat] = await Promise.all([runOrder('test-fx9d-order.mjs', [scratchUrl, twinUrl], 'exit'), runOrder('test-fx9d-order-throw.mjs', [scratchUrl], 'throw'),
    runOrder('test-fx9d-order-hook.mjs', [scratchUrl], 'hook-throws'), runOrder('test-fx9d-order-old.mjs', [oldUrl], 'exit'), runOrder('test-fx9d-order-nofin.mjs', [noFinUrl], 'hook-throws'),
    runOrder('test-fx9d-order-natural.mjs', [scratchUrl], 'natural')]);
  const readAll = (r, code) => r.code === code && r.o?.seen.join() === 'same-turn:true,later:true' && r.o.roots.every((d) => !fs.existsSync(d));
  ok(readAll(ord, 0) && ord.o.roots.length === 2, `B-0d6d: by process.exit, a suite's exit hooks (the mint's turn; a later turn, the exit's own) read their roots, gone after the exit — two copies in one process too: ${JSON.stringify(ord)}`);
  ok(readAll(ordThrow, 1), `B-0d6d: …and by an uncaught throw: ${JSON.stringify(ordThrow)}`);
  ok(readAll(ordNat, 0), `B-0d6d: …and when the event loop runs out (no process.exit): ${JSON.stringify(ordNat)}`);
  ok(readAll(ordHook, ordHook.code), `B-0d6d: …and past an exit hook that throws (the listeners after it never run — the emit's finally removes the roots; the exit code is Node's own): ${JSON.stringify(ordHook)}`);
  ok(ordNoFin.o?.seen.join() === 'same-turn:true,later:true' && ordNoFin.o.roots.every((d) => fs.existsSync(d)), `CONTROL B-0d6d: without the emit's finally a throwing hook leaves the roots on disk (red): ${JSON.stringify(ordNoFin)}`);
  // B-d8e3: A FOLDER THIS PROCESS DID NOT MAKE IS NOT ITS FOLDER — a leftover at the pid-keyed name (an earlier run under a
  // recycled pid) is left alone and the run takes a fresh name beside it, the same for every ask; RED control: the old
  // scratch() hands the leftover over
  const ASIDE = 'if (fs.existsSync(p)) p = leftoverAside(p);';
  ok(SCRSRC.includes(ASIDE), 'CONTROL B-d8e3: the patched line is in scratch.mjs');
  const reuseBody = (url) => `import fs from 'node:fs';\nimport path from 'node:path';\nimport { createRequire } from 'node:module';\nimport { scratch } from ${JSON.stringify(url)};\nconst { FIXTURE_CWD_PREFIX, TMP_ROOTS } = createRequire(${JSON.stringify(path.join(REPO, 'scripts', 'x.mjs'))})('../src/fixture-guard.js');\nconst left = path.join(TMP_ROOTS[0], FIXTURE_CWD_PREFIX + 'cigate9d-reuse-' + process.pid);\nfs.mkdirSync(left); fs.writeFileSync(path.join(left, 'an-old-run'), '');\nconst p = scratch('cigate9d-reuse'), q = scratch('cigate9d-reuse');\nconsole.log(JSON.stringify({ left, p, q, leftKept: fs.existsSync(path.join(left, 'an-old-run')), pFree: !fs.existsSync(p) }));\n`;
  const runReuse = (file, url) => new Promise((res) => {
    const f = path.join(MUT, file); fs.writeFileSync(f, reuseBody(url));
    const c = spawn(process.execPath, [f], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = '', err = '';
    const t = setTimeout(() => endOwn(c, `the child ${file} at its 20 s bound`), 20000);
    c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
    c.on('close', (code) => { clearTimeout(t); let o = null; try { o = JSON.parse(out.trim().split('\n').pop()); } catch { } if (o) for (const d of [o.left, o.p]) tmpDirs.push(d); res({ code, o, err: err.trim().slice(0, 300) }); });
  });
  const oldReuseUrl = pathToFileURL(M9d.write('scripts/scratch.mjs', SCRSRC.replace(ASIDE, ''), 'old-reuse')).href;
  const [reuse, reuseOld] = await Promise.all([runReuse('test-fx9d-reuse.mjs', scratchUrl), runReuse('test-fx9d-reuse-old.mjs', oldReuseUrl)]);
  ok(reuse.code === 0 && !!reuse.o && reuse.o.p !== reuse.o.left && reuse.o.p.startsWith(reuse.o.left + '-') && reuse.o.p === reuse.o.q && reuse.o.leftKept && reuse.o.pFree && /already exists and this process did not make it/.test(reuse.err),
    `B-d8e3: a leftover at the pid-keyed name is left alone and said; the run takes a fresh name that does not exist, the same for every ask: ${JSON.stringify(reuse)}`);
  ok(!!reuseOld.o && reuseOld.o.p === reuseOld.o.left, `CONTROL B-d8e3: the old scratch() hands the leftover over as the run's own folder (red): ${JSON.stringify(reuseOld.o)}`);
  // batch 34 cure (the readers, 09:32Z): CSP_REPORTS_FILE steps aside the same way — a child suite plants a leftover at ITS OWN
  // pid-keyed csp-reports folder (a killed run's report lines in it), then imports scratch.mjs (the name is decided at import);
  // RED control: the old line hands the leftover over (the next run reads another run's reports)
  const CSP_ASIDE = 'return fs.existsSync(d) ? leftoverAside(d) : d;';
  ok(SCRSRC.includes(CSP_ASIDE), 'CONTROL batch 34 cure: the patched CSP line is in scratch.mjs');
  const cspBody = (url) => `import fs from 'node:fs';\nimport path from 'node:path';\nimport { createRequire } from 'node:module';\nconst { FIXTURE_CWD_PREFIX, TMP_ROOTS } = createRequire(${JSON.stringify(path.join(REPO, 'scripts', 'x.mjs'))})('../src/fixture-guard.js');\nconst left = path.join(TMP_ROOTS[0], FIXTURE_CWD_PREFIX + 'csp-reports-' + process.pid);\nfs.mkdirSync(left); fs.writeFileSync(path.join(left, 'csp-reports.jsonl'), '{"an-old-run":1}\\n');\nconst { CSP_REPORTS_FILE } = await import(${JSON.stringify(url)});\nconst dir = path.dirname(CSP_REPORTS_FILE);\nconsole.log(JSON.stringify({ left, dir, leftKept: fs.readFileSync(path.join(left, 'csp-reports.jsonl'), 'utf8') === '{"an-old-run":1}\\n' }));\n`;
  const runCsp = (file, url) => new Promise((res) => {
    const f = path.join(MUT, file); fs.writeFileSync(f, cspBody(url));
    const c = spawn(process.execPath, [f], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = '', err = '';
    const t = setTimeout(() => endOwn(c, `the child ${file} at its 20 s bound`), 20000);
    c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
    c.on('close', (code) => { clearTimeout(t); let o = null; try { o = JSON.parse(out.trim().split('\n').pop()); } catch { } if (o) for (const d of [o.left, o.dir]) tmpDirs.push(d); res({ code, o, err: err.trim().slice(0, 300) }); });
  });
  const oldCspUrl = pathToFileURL(M9d.write('scripts/scratch.mjs', SCRSRC.replace(CSP_ASIDE, 'return d;'), 'old-csp')).href;
  const [csp, cspOld] = await Promise.all([runCsp('test-fx9d-csp.mjs', scratchUrl), runCsp('test-fx9d-csp-old.mjs', oldCspUrl)]);
  const leftAfter = (() => { try { return fs.readFileSync(path.join(csp.o?.left || '/nonexistent', 'csp-reports.jsonl'), 'utf8') === '{"an-old-run":1}\n'; } catch { return false; } })();   // after the child's exit hooks ran
  ok(csp.code === 0 && !!csp.o && csp.o.dir !== csp.o.left && csp.o.dir.startsWith(csp.o.left + '-') && csp.o.leftKept && leftAfter && /already exists and this process did not make it/.test(csp.err), `batch 34 cure: a leftover csp-reports folder at the pid-keyed name is left alone; the run's reports go to a fresh folder beside it: ${JSON.stringify(csp)}`);
  ok(!!cspOld.o && cspOld.o.dir === cspOld.o.left, `CONTROL batch 34 cure: the old CSP line hands the leftover over — this run would read another run's reports (red): ${JSON.stringify(cspOld.o)}`);
  ok(ordOld.o?.seen.join() === 'same-turn:false,later:false' && ordOld.o.roots.every((d) => !fs.existsSync(d)), `CONTROL B-0d6d: the closer armed alone (the old order) runs first — the hooks read removed roots (red): ${JSON.stringify(ordOld)}`);
  // THE EVIDENCE: a live process's cwd and XDG_RUNTIME_DIR are held paths (real /proc); a private session bus under a
  // record-less root is a suite's executable; a verify workspace's lane dir is its own root (item 4: dpi-measure)
  const hc = mktmp('sweep9d-heldcwd'), hx = mktmp('sweep9d-heldxdg');
  const sl = spawn('sleep', ['30'], { cwd: hc, env: { PATH: process.env.PATH, XDG_RUNTIME_DIR: hx + '/run' }, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 150));
  const live = liveScratchPaths({ procRoot: '/proc' });
  endOwn(sl, 'the sleep whose cwd is held');
  ok(live.includes(hc) && live.includes(hx + '/run'), 'liveScratchPaths (real /proc) carries a live process\'s cwd and its XDG_RUNTIME_DIR');
  ok(JSON.stringify(scratchRootsOf({ cwd: '/', env: { HOME: '/tmp/vs-work/dpi-measure/run-1/home', XDG_RUNTIME_DIR: '/tmp/vs-work/dpi-measure/run-1/xdg' } })) === '["/tmp/vs-work/dpi-measure"]' && JSON.stringify(scratchRootsOf({ cwd: '/tmp/vs-work' })) === '["/tmp/vs-work"]', 'a verify workspace lane dir is its own root (/tmp/vs-work/<lane>), XDG_RUNTIME_DIR names it');
  const proc9d = mktmp('procroot9d'), dpi = mktmp('dpi9d');
  const mkp = (pid, { name, ppid, cwd = '/', env = {}, born = NOW - 30 * 60 * 1000 }) => {
    const d = path.join(proc9d, String(pid)); fs.mkdirSync(d);
    fs.writeFileSync(path.join(d, 'stat'), `${pid} (${name.slice(0, 15)}) S ${ppid} ${pid} ${pid} 0 -1 4194560 0 0 0 0 0 0 0 0 20 0 1 0 12345 0 0`);
    fs.writeFileSync(path.join(d, 'cmdline'), `/usr/bin/${name}\0`); fs.writeFileSync(path.join(d, 'environ'), Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\0') + '\0');
    fs.symlinkSync(cwd, path.join(d, 'cwd')); fs.utimesSync(d, born / 1000, born / 1000);
  };
  mkp(1, { name: 'systemd', ppid: 0 });
  const xdgEnv = { HOME: HOME_OF_OWNER, XDG_RUNTIME_DIR: dpi + '/run-1/xdg' };
  mkp(50, { name: 'dbus-run-session', ppid: 1, env: xdgEnv }); mkp(51, { name: 'xdg-desktop-portal', ppid: 1, env: xdgEnv }); mkp(52, { name: 'gvfsd', ppid: 1, env: xdgEnv }); mkp(53, { name: 'sleep', ppid: 1, env: xdgEnv });
  const j = judgeScratch({ procRoot: proc9d, now: NOW, self: 999999 });
  const vp = j.victims.map((o) => o.pid).sort();
  ok(JSON.stringify(vp) === '[50,51,52]' && j.spared.some((o) => o.pid === 53), `a stale private session bus rooted only by XDG_RUNTIME_DIR under a record-less scratch root is reaped (dbus-run-session / xdg-desktop-portal / gvfsd); the name still narrows (sleep spared): ${vp}`);
  const preBus = await mutant9('no-bus', "ROOT_ENV.push('XDG_RUNTIME_DIR');", '');
  ok(!preBus.scratchOrphans({ procRoot: proc9d, now: NOW, self: 999999 }).length, 'CONTROL: without XDG_RUNTIME_DIR as a root the session bus names no root — nothing reaped, its dir held for ever (red)');
  // B-f397: AN ACCEPTANCE'S SCRATCH ROOTS, BY CONFIGURATION — a lanes box's acceptance boots its hubs and Chromes inside its own
  // worktree (`…/wt-accept-<lane>/.rev-shell/`, `…/.chrome-<n>/`); VIBESPACE_CI_SCRATCH_ROOTS names those patterns and the reaper
  // judges them by their directory (dir-gone) and their record's owner (owner-gone) — NEVER the record-less name rule: an acceptance
  // in flight looks exactly like its stray (detached, hours old, parented to the user manager). RED control: unset (the old
  // reaper) — not one of them names a root. Bad patterns are refused by name; a root holding the checkout is never one
  {
    const acc = fs.mkdtempSync(path.join(os.tmpdir(), 'cigate9d-accept-')); tmpDirs.push(acc);   // NOT /tmp/vs-*: the built-in shape must not claim it
    const rev = path.join(acc, 'wt-accept-x', '.rev-shell'), chr = path.join(acc, 'wt-accept-x', '.chrome-1'), rec = path.join(acc, 'wt-accept-z', '.rev-rec');
    for (const d of [path.join(rev, 'run'), chr, path.join(rec, 'run')]) fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(rec, '.vs-run.json'), JSON.stringify({ v: 1, run: 'acc-dead', pid: 999990, starttime: 12345, bootId: null, createdAt: NOW - 3 * 3600 * 1000 }));   // its owner is in no table: gone
    mkp(60, { name: 'dtach', ppid: 1, cwd: path.join(rev, 'run') }); mkp(61, { name: 'node', ppid: 60, cwd: path.join(rev, 'run') });
    mkp(62, { name: 'chrome', ppid: 1 }); fs.writeFileSync(path.join(proc9d, '62', 'cmdline'), `/usr/bin/chrome\0--user-data-dir=${chr}\0`);
    mkp(63, { name: 'sleep', ppid: 1, cwd: path.join(rev, 'run') });
    mkp(64, { name: 'node', ppid: 1, cwd: path.join(acc, 'wt-accept-y', '.rev-gone', 'run') });
    mkp(65, { name: 'sleep', ppid: 1, cwd: path.join(rec, 'run') });
    const mine = (j) => j.victims.filter((o) => o.pid >= 60 && o.pid <= 65).map((o) => `${o.pid}:${o.rule}`).sort().join(' ');
    const prev = process.env.VIBESPACE_CI_SCRATCH_ROOTS;
    try {
      delete process.env.VIBESPACE_CI_SCRATCH_ROOTS;
      const before = judgeScratch({ procRoot: proc9d, now: NOW, self: 999999 });
      process.env.VIBESPACE_CI_SCRATCH_ROOTS = `${acc}/wt-accept-*/.rev-*:${acc}/wt-accept-*/.chrome-*`;
      const after = judgeScratch({ procRoot: proc9d, now: NOW, self: 999999 });
      const spared = [60, 61, 62, 63].every((pid) => after.spared.some((o) => o.pid === pid && /configured root .* no run record/.test(o.why)));
      ok(mine(after) === '64:dir-gone 65:owner-gone' && spared,
        `B-f397: VIBESPACE_CI_SCRATCH_ROOTS's roots are judged by their directory and their record — an orphan under a GONE root and one under a root whose record's owner is gone (any name) are listed; a record-less root's dtach + chat-wrapper + Chrome (an acceptance in flight looks the same) are spared and said: ${mine(after)}`);
      ok(mine(before) === '' && ![60, 61, 62, 63, 64, 65].some((pid) => [...before.spared, ...before.ignored].some((o) => o.pid === pid)), `CONTROL B-f397: unset (the old reaper), not one of them names a root (red): «${mine(before)}»`);
      const ex = extraRootPatterns(`rel/x-*:/a/*:/srv/l/wt-accept-*/fixed:/srv/../x/*:${acc}/wt-accept-x/*:/srv/l/wt-accept-*/.rev-*`);
      ok(ex.ok.length === 1 && ex.refused.map((r) => r.why.split(' (')[0]).join('|') === 'not absolute|fewer than three segments|no * in its last segment|a . or .. segment|no name of two characters before the * of its last segment',
        `B-f397: a pattern that is relative, too short, without a * last, with a .. or with a bare * last is refused by name: ${JSON.stringify(ex.refused.map((r) => r.why))}`);
      // train-410 gate cure (主开发 17:07Z): THE LAW — a configured root that is, holds or lies inside the home, the checkout or the
      // gate's cwd is never a root — is tested WHEREVER the gate put the checkout. The production gate runs every fast row in its own
      // isolated worktree /tmp/vs-ci-fast-<sha>-<pid>: a pattern spelled from that path is too short (refused by name), and the path
      // lies under the BUILT-IN root, which the reader answers first (the gate's own worktree is a run with a record — by design).
      // (a) THE HOME, with a stand-in the leg controls (the reader takes the home from the environment at call time): a home inside
      //     this leg's own folder, deep enough for a lawful pattern — a path inside it is no root. CONTROL: the same pattern with the
      //     home elsewhere answers that root (the leg can go red).
      {
        const homes = path.join(acc, 'hh-homes'), H = path.join(homes, 'hh-scratch-home'), elsewhere = path.join(acc, 'hh-elsewhere');
        for (const d of [H, elsewhere]) fs.mkdirSync(d, { recursive: true });
        const prevHome = process.env.HOME;
        try {
          process.env.VIBESPACE_CI_SCRATCH_ROOTS = `${homes}/hh*`;
          process.env.HOME = H; const inHome = scratchRootOf(path.join(H, 'x'));
          process.env.HOME = elsewhere; const away = scratchRootOf(path.join(H, 'x'));
          ok(extraRootPatterns().ok.length === 1 && inHome === null && away === H,
            `train-410 gate cure (a): a configured root that IS the home is never a root (${inHome}); CONTROL — the same pattern with the home elsewhere answers that root (${away})`);
        } finally { if (prevHome === undefined) delete process.env.HOME; else process.env.HOME = prevHome; }
      }
      // (b) THE CHECKOUT, wherever the gate put it: the leg names the case and asserts what the reader must say THERE —
      //     lawful   (deep enough, outside the built-in root): the pattern accepted, a path inside the checkout is no root;
      //     refused  (too shallow, or a character outside the name set): the pattern refused BY ITS NAMED REASON — no configured
      //              root can name the checkout; under the built-in root the reader answers that root;
      //     built-in (deep enough, under /tmp/vs-<name>): the pattern accepted, and the reader answers the BUILT-IN root first.
      const REASONS = /^(?:not absolute|an empty segment|a \. or \.\. segment|fewer than three segments|no \* in its last segment|no name of two characters|a character outside)/;
      const checkoutCase = (ck) => {
        const pattern = `${path.dirname(ck)}/${path.basename(ck).slice(0, 2)}*`, p = extraRootPatterns(pattern), b = SCRATCH_ROOT_RE.exec(ck);
        return p.refused.length ? { case: 'refused', pattern, why: p.refused[0].why, builtIn: b ? b[0] : null } : b ? { case: 'built-in', pattern, builtIn: b[0] } : { case: 'lawful', pattern, builtIn: null };
      };
      const sayOf = (ck) => {   // → { ok, words } for a checkout at `ck` (the reader is asked about a path inside it)
        const c = checkoutCase(ck); process.env.VIBESPACE_CI_SCRATCH_ROOTS = c.pattern;
        const got = scratchRootOf(path.join(ck, 'scripts')), accepted = extraRootPatterns().ok.length;
        if (c.case === 'lawful') return { c, ok: accepted === 1 && got === null, words: `lawful: deep enough and outside the built-in root — ${c.pattern} accepted, a path inside the checkout is no root (${got})` };
        if (c.case === 'refused') return { c, ok: REASONS.test(c.why) && accepted === 0 && got === c.builtIn, words: `refused: ${c.pattern} is refused by its named reason («${c.why}») — no configured root can name this checkout${c.builtIn ? `; it lies under the built-in root, which the reader answers first (${got})` : ` (${got})`}` };
        return { c, ok: accepted === 1 && got === c.builtIn, words: `built-in: ${c.pattern} accepted, but the checkout lies under the built-in root — the reader answers that root first (${got}), never the configured pattern` };
      };
      const ck = path.resolve(REPO), here = sayOf(ck);
      ok(here.ok, `B-f397: a configured root that IS this checkout is never a root — this checkout (${ck}) is ${here.words}`);
      // the cases this box's checkout is not in, through the leg's own helper with stand-in checkouts (the reader is pure on paths
      // here: the production gate's worktree shape, a deeper checkout under the built-in root, a shallow one outside it)
      const standIns = [['/tmp/vs-ci-fast-0123abcd-4242', 'refused'], ['/tmp/vs-ci-fast-0123abcd-4242/wt/checkout', 'built-in'], ['/srv/co', 'refused']].map(([p, want]) => ({ p, want, ...sayOf(p) }));
      ok(standIns.every((x) => x.c.case === x.want && x.ok) && standIns[0].c.builtIn === '/tmp/vs-ci-fast-0123abcd-4242' && standIns[2].c.builtIn === null,
        `train-410 gate cure (b): the cases a gate may put its checkout in, each answered as the law says — ${standIns.map((x) => `${x.p} → ${x.words}`).join(' | ')}`);
      // batch 34 cure (主开发 09:32Z, as if a must): THE GUARD THAT KEEPS THE HOME (and the workspace mount under it) FROM EVER BEING
      // A ROOT HAS ITS OWN RED CONTROL — the HOME variable, the account's REAL home under a scratch HOME, and the gate's cwd; each a
      // mutant of scripts/scratch-run.mjs (where scratchRootOf lives since the reach cure; ci.mjs re-exports it) that drops that guard
      // from the kept list goes red (it names the folder a root). Pure: no folder is read. Built through anchored(): a moved line fails by name.
      const RUNSRC = fs.readFileSync(path.join(REPO, 'scripts/scratch-run.mjs'), 'utf-8');
      const mutantRun = async (tag, from, to) => import(pathToFileURL(M9d.write('scripts/scratch-run.mjs', anchored(RUNSRC, from, to, `test-ci-gate-reaper batch 34 ${tag}`), tag)).href);
      const KEPT = '[os.homedir(), process.env.HOME, passwdHome(), ';
      const noVar = await mutantRun('no-home-var', KEPT, '[passwdHome(), '), noReal = await mutantRun('no-home-real', KEPT, '[os.homedir(), process.env.HOME, '), noCk = await mutantRun('no-checkout', "passwdHome(), path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), process.cwd()]", 'passwdHome(), process.cwd()]'), noCwd = await mutantRun('no-cwd', ', process.cwd()].filter(Boolean)', '].filter(Boolean)');
      const homes = path.join(acc, 'hh-homes'), H = path.join(homes, 'hh-scratch-home'), C = path.join(acc, 'cc-cwds', 'cc-gate-cwd');
      for (const d of [H, C]) fs.mkdirSync(d, { recursive: true });
      const prevHome = process.env.HOME, cwd0 = process.cwd(), realHome = passwdHome();   // the reader's own read (scratch-run.mjs, §68's one reasoned site), never a second one
      try {
        process.env.HOME = H;   // os.homedir() answers HOME while it is set: a scratch HOME
        process.env.VIBESPACE_CI_SCRATCH_ROOTS = `${homes}/hh*`;
        ok(scratchRootOf(path.join(H, 'x')) === null && noVar.scratchRootOf && noVar.scratchRootOf(path.join(H, 'x')) === H,
          `batch 34 cure: a configured root that IS the HOME is never a root; CONTROL — the HOME guard dropped, it is (${noVar.scratchRootOf ? noVar.scratchRootOf(path.join(H, 'x')) : JSON.stringify(noVar)})`);
        const inReal = realHome ? `${realHome}/zz-vs-never/zz-a-root` : null;   // made-up names inside the account's real home: the pattern is judged, nothing is read
        if (realHome) process.env.VIBESPACE_CI_SCRATCH_ROOTS = `${realHome}/zz-vs-never/zz-a*`;   // one level deeper: three segments even for a home of /root
        if (!realHome || extraRootPatterns().ok.length !== 1) console.log(`  ○ SKIP batch 34 cure (b): ${!realHome ? 'this uid has no passwd entry — the reader keeps no real home either, only the variable' : "the account's real home cannot be spelled as a pattern (/ or a character outside the pattern set), so no configured root can name a folder inside it"}`);
        else ok(scratchRootOf(path.join(inReal, 'x')) === null && noReal.scratchRootOf && noReal.scratchRootOf(path.join(inReal, 'x')) === inReal,
          `batch 34 cure: under a scratch HOME the account's REAL home still holds no root; CONTROL — judged by the variable alone, a pattern inside it names a root (${noReal.scratchRootOf ? (noReal.scratchRootOf(path.join(inReal, 'x')) === inReal ? 'it does' : 'it does not') : JSON.stringify(noReal)})`);
        if (prevHome === undefined) delete process.env.HOME; else process.env.HOME = prevHome;
        process.chdir(C);
        process.env.VIBESPACE_CI_SCRATCH_ROOTS = `${path.dirname(C)}/cc*`;
        ok(scratchRootOf(path.join(C, 'x')) === null && noCwd.scratchRootOf && noCwd.scratchRootOf(path.join(C, 'x')) === C,
          `batch 34 cure: a configured root that IS the gate's cwd is never a root; CONTROL — the cwd guard dropped, it is (${noCwd.scratchRootOf ? noCwd.scratchRootOf(path.join(C, 'x')) : JSON.stringify(noCwd)})`);
        // the CHECKOUT guard's own control (the readers, 09:4xZ), by the checkout's CASE (the train-410 gate rule, (b) above): only a
        // LAWFUL checkout reaches the kept list — from C (away from it), a mutant without the checkout entry names it. A refused or
        // built-in checkout never reaches the list (no configured root can name it / the built-in root answers first, asserted in (b)):
        // the control says that case and has nothing to hold there
        process.env.VIBESPACE_CI_SCRATCH_ROOTS = here.c.pattern;
        const nearK = (a, b) => a === b || a.startsWith(b + '/') || b.startsWith(a + '/');
        const ckHeld = [os.homedir(), process.env.HOME, realHome].filter(Boolean).map((p) => path.resolve(p)).some((h) => nearK(ck, h));
        if (here.c.case !== 'lawful') console.log(`  ○ batch 34 cure (checkout control): this checkout is «${here.c.case}» — it never reaches the kept list, so the checkout guard has nothing to hold here (asserted in (b) above)`);
        else if (ckHeld) console.log('  ○ batch 34 cure (checkout control): this checkout lies in a home, so the home guard holds it as well — the checkout guard alone cannot be shown here');
        else ok(scratchRootOf(path.join(ck, 'scripts')) === null && noCk.scratchRootOf && noCk.scratchRootOf(path.join(ck, 'scripts')) !== null,
          `batch 34 cure: away from the checkout, a configured root that IS the (lawful) checkout is still never a root; CONTROL — the checkout guard dropped, it is (${noCk.scratchRootOf ? noCk.scratchRootOf(path.join(ck, 'scripts')) : JSON.stringify(noCk)})`);
      } finally { process.chdir(cwd0); if (prevHome === undefined) delete process.env.HOME; else process.env.HOME = prevHome; }
    } finally { if (prev === undefined) delete process.env.VIBESPACE_CI_SCRATCH_ROOTS; else process.env.VIBESPACE_CI_SCRATCH_ROOTS = prev; }
  }
  // B-f397 (the stamp door, 2026-11-20): an acceptance STAMPS each root it makes — `node scripts/scratch-run.mjs stamp <root> --owner
  // <pid>` — so the reaper judges its processes by that owner, as every root's. The owner is required (the root's long-lived process);
  // no owner, a dead owner, a folder no pattern names, a folder BENEATH a root and a missing root are refused by name, nothing written.
  // Every fact judged is printed (the refusals' words, the record, the owner's state while it runs and after its exit event)
  {
    const SR = await import('./scratch-run.mjs');
    const acc2 = fs.mkdtempSync(path.join(os.tmpdir(), 'cigate9e-stamp-')); tmpDirs.push(acc2);   // NOT /tmp/vs-*: only the pattern names it
    const root = path.join(acc2, 'wt-accept-s', '.rev-shell'), beneath = path.join(root, 'run'), plain = path.join(acc2, 'wt-accept-s', 'plain');
    for (const d of [beneath, plain]) fs.mkdirSync(d, { recursive: true });
    const owner = spawn('sleep', ['30'], { stdio: 'ignore' });
    const dead = spawnSync('true');   // a pid whose process has ended before any stamp
    const env = { ...process.env, VIBESPACE_CI_SCRATCH_ROOTS: `${acc2}/wt-accept-*/.rev-*` };
    const stamp = (args) => { const r = spawnSync(process.execPath, [path.join(REPO, 'scripts/scratch-run.mjs'), 'stamp', ...args], { env, encoding: 'utf8', timeout: 20000 }); return { code: r.status, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() }; };
    try {
      const refusals = {
        noOwner: stamp([root]),
        deadOwner: stamp([root, '--owner', String(dead.pid)]),
        notRoot: stamp([plain, '--owner', String(owner.pid)]),
        beneath: stamp([beneath, '--owner', String(owner.pid)]),
        missing: stamp([path.join(acc2, 'wt-accept-s', '.rev-none'), '--owner', String(owner.pid)]),
      };
      const written = [root, plain, beneath].filter((d) => fs.existsSync(path.join(d, SR.RUN_RECORD)));
      const good = stamp([root, '--owner', String(owner.pid)]);
      const rec = SR.readRunRecord(root), whileAlive = rec ? SR.runOwnerState(rec) : null;
      const exited = new Promise((res) => owner.once('exit', res)); endOwn(owner, 'the stamped root\'s owner'); await exited;   // the owner ends: its exit event, the fact
      const afterEnd = rec ? SR.runOwnerState(rec) : null;
      const said = Object.fromEntries(Object.entries(refusals).map(([k, v]) => [k, `${v.code}: ${v.err}`]));
      console.log(`    B-f397 stamp door — refusals ${JSON.stringify(said)} · written before the stamp ${JSON.stringify(written)} · stamped ${good.code}: ${good.out} · the owner while it runs: ${whileAlive && whileAlive.why} · after its exit: ${afterEnd && afterEnd.why}`);
      ok(Object.values(refusals).every((v) => v.code === 2 && /^scratch-run stamp: refused — /.test(v.err)) && /no --owner/.test(refusals.noOwner.err) && /no live process/.test(refusals.deadOwner.err) && /no scratch root the reaper names/.test(refusals.notRoot.err) && /no scratch root the reaper names/.test(refusals.beneath.err) && /does not exist/.test(refusals.missing.err) && !written.length,
        `B-f397: the stamp door refuses by name — no owner, a dead owner, a folder no pattern names, a folder BENEATH a root, a missing root — and writes nothing (${Object.keys(said).join(', ')})`);
      ok(good.code === 0 && rec && rec.pid === owner.pid && JSON.parse(good.out || '{}').pid === owner.pid && whileAlive && whileAlive.alive === true && afterEnd && afterEnd.alive === false,
        `B-f397: a configured root stamped with its long-lived owner — the reaper's own owner test reads it ALIVE while the owner runs (${whileAlive && whileAlive.why}) and GONE once it has ended (${afterEnd && afterEnd.why})`);
      // CONTROL: WHY THE OWNER IS REQUIRED — a record naming a process that ended at once (the stamping command's own pid, an agent's
      // one-shot shell) reads GONE at the next sweep, and the acceptance's live processes would be judged orphans
      const oneShot = SR.makeRunRecord({ pid: dead.pid }), oneShotState = SR.runOwnerState(oneShot);
      ok(oneShotState.alive === false, `CONTROL B-f397: a record owned by a one-shot process is GONE at once (${oneShotState.why}) — why --owner names the root's long-lived process`);
      // a SERVICE MANAGER as the owner is refused (under env.sh a command's $PPID is the user manager: alive for ever, the root never
      // judged) — the door in-process over a fake /proc table whose owner is a `systemd` of this user
      const fakeProc = path.join(acc2, 'proc'); fs.mkdirSync(path.join(fakeProc, '4242'), { recursive: true });
      fs.writeFileSync(path.join(fakeProc, '4242', 'stat'), '4242 (systemd) S 1 4242 4242 0 -1 4194560 0 0 0 0 0 0 0 0 20 0 1 0 12345 0 0\n');
      fs.writeFileSync(path.join(fakeProc, '4242', 'status'), `Name:\tsystemd\nUid:\t${process.getuid()}\t${process.getuid()}\t${process.getuid()}\t${process.getuid()}\n`);
      const prevR = process.env.VIBESPACE_CI_SCRATCH_ROOTS, errs = [];
      let mgr = null;
      try { process.env.VIBESPACE_CI_SCRATCH_ROOTS = env.VIBESPACE_CI_SCRATCH_ROOTS; mgr = await SR.stampCli(['stamp', root, '--owner', '4242'], { procRoot: fakeProc, out: () => {}, err: (s) => errs.push(String(s).trim()) }); }
      finally { if (prevR === undefined) delete process.env.VIBESPACE_CI_SCRATCH_ROOTS; else process.env.VIBESPACE_CI_SCRATCH_ROOTS = prevR; }
      console.log(`    B-f397 stamp door — a service manager as the owner: ${mgr}: ${errs.join(' | ')}`);
      ok(mgr === 2 && /a service manager never ends/.test(errs.join(' ')) && SR.readRunRecord(root).pid === owner.pid, `B-f397: a service manager as the owner (a \`systemd\` of this user) is refused by name and the root keeps its record (${errs.join(' | ')})`);
    } finally { endOwn(owner, 'the stamped root\'s owner'); }
  }
}

// ── §9e THE AGENT's OWN BIRTH RECORD UNDER A ROOT WHOSE OWNER IS GONE (B-a2fc slice B, 主开发 r11469) ──
// A device agent writes <its root>/state/agentd.birth (pid, start, boot). The reaper reads those records under a root whose owner is
// gone and judges the process each names, by that identity, as it judges the root's other members (owned or young: kept). The legs
// over a stand-in table use numbers no process can hold (scripts/lib/no-process.mjs); the ONE leg that signals ends a stand-in sleep
// this suite starts, judged over a table that lists only its two own sleeps.
console.log('\n§9e an agent\'s own birth record under a root whose owner is gone (B-a2fc slice B)');
{
  const N9 = Date.now(), OLD9 = N9 - 30 * 60 * 1000, P = (k) => noProcessPid(900 + k), BOOT9 = 'b9e-this-boot';
  const record9 = (dir, run, pid, starttime) => fs.writeFileSync(path.join(dir, '.vs-run.json'), JSON.stringify({ v: 1, run, pid, starttime, bootId: '', createdAt: N9 }) + '\n');
  const birth9 = (dir, pid, start, boot = BOOT9) => { fs.mkdirSync(path.join(dir, 'state'), { recursive: true }); fs.writeFileSync(path.join(dir, 'state', 'agentd.birth'), JSON.stringify({ pid, start: `l${start}`, boot })); };
  const T9 = mktmp('procroot9e'), dead9 = mktmp('agents9e-dead'), live9 = mktmp('agents9e-live');
  const mk9 = (pid, { name, argv, ppid, cwd = '/', env = {}, born = OLD9 }) => {
    const d = path.join(T9, String(pid)); fs.mkdirSync(d);
    fs.writeFileSync(path.join(d, 'stat'), `${pid} (${name.slice(0, 15)}) S ${ppid} ${pid} ${pid} 0 -1 4194560 0 0 0 0 0 0 0 0 20 0 1 0 12345 0 0`);
    fs.writeFileSync(path.join(d, 'cmdline'), (argv || [name]).join('\0') + '\0');
    fs.writeFileSync(path.join(d, 'environ'), Object.entries(env).map(([k, v]) => `${k}=${v}`).join('\0') + '\0');
    fs.symlinkSync(cwd, path.join(d, 'cwd')); fs.utimesSync(d, born / 1000, born / 1000);
  };
  fs.mkdirSync(path.join(T9, 'sys', 'kernel', 'random'), { recursive: true }); fs.writeFileSync(path.join(T9, 'sys', 'kernel', 'random', 'boot_id'), BOOT9 + '\n');   // the table's own boot
  mk9(P(1), { name: 'node', argv: ['node', 'run.mjs'], ppid: P(0) }); record9(live9, 'agents9e-live', P(1), 12345);   // the live root's owner: alive in the table
  record9(dead9, 'agents9e-dead', P(2), 12345);   // the dead root's owner: in no table — gone
  mk9(P(14), { name: 'bash', argv: ['bash'], ppid: P(0) });   // a live process outside every root: the parent of the owned agent
  // an «agent»: its cwd and HOME name the LIVE root first (the names road spares it there); its root variable and argv name its folder under `under`
  const agent = (k, under, sub, extra = {}) => mk9(P(k), { name: 'vibespace-devic', argv: ['node', path.join(under, sub, 'current', 'agentd.js')], ppid: P(0), cwd: live9, env: { HOME: live9, VIBESPACE_AGENTD_ROOT: path.join(under, sub) }, ...extra });
  agent(10, dead9, 'a1'); birth9(path.join(dead9, 'a1'), P(10), 12345);                        // its record under the dead root, its identity now
  agent(11, dead9, 'a2'); birth9(path.join(dead9, 'a2'), P(11), 99999);                        // a record whose start is not the number's now (a number reused)
  agent(12, dead9, 'a3', { born: N9 }); birth9(path.join(dead9, 'a3'), P(12), 12345);          // young: under the stale floor
  agent(13, dead9, 'a4', { ppid: P(14) }); birth9(path.join(dead9, 'a4'), P(13), 12345);       // owned: its parent lives outside the root
  agent(15, live9, 'a5'); birth9(path.join(live9, 'a5'), P(15), 12345);                        // its record under the LIVE root
  agent(16, dead9, 'a6'); birth9(path.join(dead9, 'a6'), P(16), 12345, 'b9e-another-boot');    // a record of another boot
  // 主开发 r11559: A RECORD NEVER ADDS A ROOT THE PROCESS DOES NOT NAME ITSELF — three records under the dead root naming processes that
  // do not name it: one naming no root at all, one naming only the live root, one spared as a folder of the product by its mark
  const MARKED9 = '/tmp/vs-vault-run-e9a2fc', ex9 = (q) => q === MARKED9 || q === MARKED9 + '/.owner' || fs.existsSync(q);   // the product's folder, declared present with its owner mark
  mk9(P(17), { name: 'sleep', argv: ['sleep', '3600'], ppid: P(0) }); birth9(path.join(dead9, 'a7'), P(17), 12345);
  mk9(P(18), { name: 'node', argv: ['node', 'tool.js'], ppid: P(0), cwd: live9, env: { HOME: live9 } }); birth9(path.join(dead9, 'a8'), P(18), 12345);
  mk9(P(19), { name: 'node', argv: ['node', 'tool.js'], ppid: P(0), cwd: MARKED9 }); birth9(path.join(dead9, 'a9'), P(19), 12345);
  // r11581 F3: a process the record names that is ALREADY IN A GROUP (its cwd a gone root, its root variable the dead one), and one on
  // the IGNORED list (its only claim a gone root never shown to be a folder): each stays where the names road put it
  const gone9 = mktmp('agents9e-gone'), goneB9 = mktmp('agents9e-goneb'); for (const d of [gone9, goneB9]) fs.rmSync(d, { recursive: true, force: true });   // two scratch roots that are GONE: minted by the kit, then removed (no raw mint)
  mk9(P(20), { name: 'vibespace-devic', argv: ['node', 'agentd.js'], ppid: P(0), cwd: gone9, env: { VIBESPACE_AGENTD_ROOT: path.join(dead9, 'a20') } }); birth9(path.join(dead9, 'a20'), P(20), 12345);
  mk9(P(21), { name: 'node', argv: ['node', goneB9], ppid: P(0) }); birth9(path.join(dead9, 'a21'), P(21), 12345);   // the root itself as an argument: never shown to be a folder (a path below it would be)
  // r11581 F1: a SECOND dead root whose only claimer is in its group (no process spared by a live owner names it): never read
  const deadX9 = mktmp('agents9e-deadx'); record9(deadX9, 'agents9e-deadx', P(6), 12345);
  mk9(P(23), { name: 'node', argv: ['node', 'x.js'], ppid: P(0), cwd: deadX9 }); birth9(path.join(deadX9, 'a23'), P(23), 12345);
  const verdict9 = (mod) => { const v = mod.judgeScratch({ procRoot: T9, now: N9, self: 999999, exists: ex9 }); const of = (k) => v.victims.find((o) => o.pid === P(k)) || v.spared.find((o) => o.pid === P(k)) || v.ignored.find((o) => o.pid === P(k)) || null; return { v, of, out: (k) => v.victims.some((o) => o.pid === P(k)) }; };
  const tip9 = verdict9({ judgeScratch });
  const a1 = tip9.of(10);
  ok(tip9.out(10) && a1.root === dead9 && a1.via === 'its birth record' && a1.rule === 'owner-gone' && reapReport([a1]).join('\n').includes('named by its birth record'),
    `an agent whose own record lies under a root whose owner is gone is that root's victim, named by its record, whatever root its cwd and HOME name first: ${JSON.stringify(a1 && { root: a1.root === dead9 ? 'the dead root' : a1.root, via: a1.via, rule: a1.rule, why: a1.why })}`);
  ok(!tip9.out(11) && /its root's owner is alive/.test((tip9.of(11) || {}).why || ''), 'a record whose start is not its number\'s start now names nothing (a number reused): the agent stands judged by its names, as before');
  ok(!tip9.out(16) && /its root's owner is alive/.test((tip9.of(16) || {}).why || ''), 'a record of another boot names nothing: judged by its names, as before');
  ok(!tip9.out(12) && /^young: /.test((tip9.of(12) || {}).why || '') && (tip9.of(12) || {}).root === dead9, 'named by its record but younger than the stale floor: kept in the dead root\'s group, as its other members are');
  ok(!tip9.out(13) && (tip9.of(13) || {}).why === 'owned by a live process outside the root', 'named by its record but owned by a live process outside the root: kept, as its other members are');
  ok(!tip9.out(15) && /its root's owner is alive/.test((tip9.of(15) || {}).why || ''), 'a record under a root whose owner is alive is not read: the agent is that live run\'s');
  const saidOf = (v, k) => (v.said || []).filter((l) => l.includes(`under ${dead9} names pid ${P(k)},`)).length;
  ok(!tip9.out(17) && !tip9.of(17) && saidOf(tip9.v, 17) === 1, 'r11559 (B1, B3): a record naming a process that names no root: it stays out of every list, as before, and the sweep SAYS so once — the record adds no root');
  ok(!tip9.out(18) && /its root's owner is alive/.test((tip9.of(18) || {}).why || '') && saidOf(tip9.v, 18) === 1, 'r11559 (B1, B3): a record naming a process whose names are the live root\'s only: spared there, as before, and said once');
  ok(!tip9.out(19) && /a folder of the product/.test((tip9.of(19) || {}).why || '') && saidOf(tip9.v, 19) === 1, 'r11559 (B2, B3): a record naming a process spared as a folder of the product by its mark: never undone, and said once');
  ok(tip9.v.said.length === 4 && saidOf(tip9.v, 21) === 1 && (await import('./ci.mjs')).verdictReport(tip9.v).slice(0, 4).join('\n') === tip9.v.said.join('\n'), `the said lines lead the dry run's report (4: ${JSON.stringify(tip9.v.said.map((l) => l.replace(dead9, '<dead root>')))})`);
  const rows20 = [...tip9.v.victims, ...tip9.v.spared].filter((o) => o.pid === P(20));
  ok(rows20.length === 1 && rows20[0].root === gone9 && rows20[0].via === 'cwd' && saidOf(tip9.v, 20) === 0, `r11581 F3: a process the record names that is already in a group (its cwd a gone root) stays in that group, judged there by its own name, and is not said (it names the dead root): ${JSON.stringify(rows20.map((o) => ({ root: o.root === gone9 ? 'the gone root' : o.root, via: o.via })))}`);
  ok(tip9.v.ignored.some((o) => o.pid === P(21)) && !tip9.out(21) && ![...tip9.v.spared].some((o) => o.pid === P(21)), 'r11581 F3: a process on the ignored list that a record names stays on the ignored list, only said');
  // r11581 F2: SAID ONCE A RUN — the same table judged again in this process says nothing more
  const again9 = judgeScratch({ procRoot: T9, now: N9, self: 999999, exists: ex9 });
  ok(again9.said.length === 0 && again9.victims.some((o) => o.pid === P(10)), `r11581 F2: a second sweep over the same records says nothing again (said once a run), and judges as before (${again9.said.length} said)`);
  // r11581 F1: THE READER IS ASKED ONLY FOR A ROOT B2 COULD USE — a counting reader around the real one
  const asked9 = [], counting9 = (root, o) => { asked9.push(root); return birthRecordsUnder(root, o); };
  judgeScratch({ procRoot: T9, now: N9, self: 999999, exists: ex9, readBirths: counting9 });
  ok(asked9.length === 1 && asked9[0] === dead9 && !asked9.includes(deadX9) && !asked9.includes(live9), `r11581 F1: the reader is asked for the ONE dead root a process spared by a live owner names, never for a dead root no such process names (its record under it unread), never for a live root: asked ${JSON.stringify(asked9.map((r) => (r === dead9 ? 'the dead root' : r === deadX9 ? 'the second dead root' : r)))}`);
  const CISRC9 = fs.readFileSync(path.join(REPO, 'scripts/ci.mjs'), 'utf-8'), M9e = mutantCopies('cigate9e', REPO);
  const READ9 = 'let named = new Set(); try { named = readBirths(ri.root, { procRoot }); } catch { }';
  ok(CISRC9.includes(READ9), 'CONTROL: the reaper\'s birth-record read is in ci.mjs (the anchor of the release\'s copy below)');
  const rel9 = await import(pathToFileURL(M9e.write('scripts/ci.mjs', CISRC9.replace(READ9, 'let named = new Set();'), 'no-birth')).href);
  const relV = verdict9(rel9);
  ok(!relV.out(10) && /its root's owner is alive/.test((relV.of(10) || {}).why || ''), `CONTROL (the release's reaper, no record read): the same agent is spared by the live root its cwd names — left standing (red): ${JSON.stringify(relV.of(10) && relV.of(10).why)}`);
  const B1 = "if (!(namesOf.get(pid) || new Set()).has(ri.root)) {", B2 = '      if (!sparedLive.has(pid)) continue;\n';
  ok(CISRC9.includes(B1) && CISRC9.includes(B2), 'CONTROL: the record\'s two bounds (B1 the process names the root itself, B2 only a row its live owner spared) are in ci.mjs');
  const built9 = verdict9(await import(pathToFileURL(M9e.write('scripts/ci.mjs', CISRC9.replace(B1, 'if (false) {').replace(B2, ''), 'record-alone')).href));
  ok(built9.out(17) && built9.out(18) && built9.out(19), `CONTROL (the record alone, as first built — r11559's find): the process naming no root, the one naming the live root only and the one spared by the product's mark each become the dead root's victims (red): ${JSON.stringify([17, 18, 19].map((k) => built9.out(k)))}`);
  ok(built9.v.victims.filter((o) => o.pid === P(20)).length === 2, 'CONTROL (r11581 F3, the record alone): the process already in a group is taken into the dead root too — judged twice (red)');
  ok(built9.out(21), 'CONTROL (r11581 F3, the record alone): the process on the ignored list becomes the dead root\'s victim (red)');
  const WANT9 = ' || !wanted.has(ri.root)) continue;';
  ok(CISRC9.includes(WANT9), 'CONTROL: F1\'s bound on the roots read is in ci.mjs');
  const walkAll9 = await import(pathToFileURL(M9e.write('scripts/ci.mjs', CISRC9.replace(WANT9, ') continue;'), 'walk-every-dead-root')).href);
  const askedAll9 = []; walkAll9.judgeScratch({ procRoot: T9, now: N9, self: 999999, exists: ex9, readBirths: (root, o) => { askedAll9.push(root); return birthRecordsUnder(root, o); } });
  ok(askedAll9.includes(deadX9), `CONTROL (r11581 F1, the walk as first built: every dead root read): the second dead root's records are read too (red): ${askedAll9.length} root(s) asked`);
  const SAID9 = 'if (!BIRTH_SAID_IN_RUN.has(key))';
  ok(CISRC9.includes(SAID9), 'CONTROL: F2\'s once-a-run memory is in ci.mjs');
  const sweepSaid9 = await import(pathToFileURL(M9e.write('scripts/ci.mjs', CISRC9.replace(SAID9, 'if (true)'), 'said-every-sweep')).href);
  const s1 = sweepSaid9.judgeScratch({ procRoot: T9, now: N9, self: 999999, exists: ex9 }).said.length, s2 = sweepSaid9.judgeScratch({ procRoot: T9, now: N9, self: 999999, exists: ex9 }).said.length;
  ok(s1 === 4 && s2 === 4, `CONTROL (r11581 F2, said once a sweep): the second sweep says the same ${s2} lines again (red)`);
  // THE ONE LEG THAT SIGNALS: two stand-in sleeps this suite starts — a live root's owner (cwd /, no root named), and an «agent» whose
  // cwd and HOME name that live root while its record lies under a root whose owner is gone. The table lists only those two (their own
  // /proc entries, linked), so nothing else on the machine is judged, and the agent's parent — this suite — is outside it.
  const T9b = mktmp('procroot9e-real'), deadB = mktmp('agents9e-deadb'), liveB = mktmp('agents9e-liveb');
  const startOf = (pid) => Number(fs.readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ').pop().split(' ')[19]);   // stat field 22
  const owner9 = spawn('sleep', ['60'], { cwd: '/', env: { PATH: process.env.PATH }, stdio: 'ignore' });
  const stand9 = spawn('sleep', ['60'], { cwd: liveB, env: { PATH: process.env.PATH, HOME: liveB, VIBESPACE_AGENTD_ROOT: path.join(deadB, 'agentd') }, stdio: 'ignore' });
  const ended9 = (c, ms) => new Promise((r) => { if (c.exitCode !== null || c.signalCode) return r(c.signalCode || c.exitCode); const t = setTimeout(() => r(null), ms); c.once('exit', (code, sig) => { clearTimeout(t); r(sig || code); }); });
  try {
    await new Promise((r) => setTimeout(r, 150));
    for (const c of [owner9, stand9]) fs.symlinkSync(`/proc/${c.pid}`, path.join(T9b, String(c.pid)));
    const bootB = fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim();   // the machine's boot, the table's too (src/proc-identity.js reads a table by it)
    fs.mkdirSync(path.join(T9b, 'sys', 'kernel', 'random'), { recursive: true }); fs.writeFileSync(path.join(T9b, 'sys', 'kernel', 'random', 'boot_id'), bootB + '\n');
    record9(liveB, 'agents9e-liveb', owner9.pid, startOf(owner9.pid));
    record9(deadB, 'agents9e-deadb', P(3), 12345);
    birth9(path.join(deadB, 'agentd'), stand9.pid, startOf(stand9.pid), bootB);
    const lock9 = path.join(mktmp('lock9e'), 'reaper.lock');
    const reap9 = (mod) => { const lines = []; const list = mod.reapScratchOrphans({ procRoot: T9b, now: Date.now(), staleMs: 0, self: 999999, graceMs: 1500, lockPath: lock9, log: (m) => lines.push(m) }); return { list, lines }; };
    const relB = reap9(rel9);
    const standingB = (await ended9(stand9, 300)) === null && fs.existsSync(`/proc/${stand9.pid}`);
    ok(relB.list.length === 0 && standingB, `CONTROL (the release's reaper over the same two stand-ins): nothing listed, the stand-in agent still runs (red): ${relB.lines.join(' | ') || 'no line'}`);
    const tipB = reap9(await import('./ci.mjs'));
    const sig9 = await ended9(stand9, 3000), ownerStands = owner9.exitCode === null && !owner9.signalCode;
    ok(tipB.list.length === 1 && tipB.list[0].pid === stand9.pid && tipB.list[0].via === 'its birth record' && sig9 === 'SIGTERM' && ownerStands && tipB.lines.some((l) => l.includes('named by its birth record')),
      `the reaper ends the stand-in agent its record names (SIGTERM, by its number and start re-read), and nothing else: listed ${JSON.stringify(tipB.list.map((o) => o.pid === stand9.pid ? 'the agent' : o.pid))}, its end ${sig9}, the owner sleep ${ownerStands ? 'still runs' : 'ENDED'}`);
  } finally { endOwn(owner9, 'the live root\'s owner'); endOwn(stand9, 'the stand-in agent'); }
  // r11581 F3: THROUGH THE REAL READER over real processes — three stand-in sleeps this suite starts, each spared by the live root its
  // cwd and HOME name while its root variable names a dead root: one whose record is of another boot; one whose STATE FOLDER under the
  // dead root is a link into another tree; one whose FOLDER above the state is such a link. Judged over a table of their own linked
  // /proc entries (with the machine's boot): never signalled. None is named, so each stays spared by its live root.
  const TR9 = mktmp('procroot9e-rr'), deadR9 = mktmp('agents9e-deadr'), liveR9 = mktmp('agents9e-liver'), other9 = mktmp('agents9e-other');
  const ownerR9 = spawn('sleep', ['60'], { cwd: '/', env: { PATH: process.env.PATH }, stdio: 'ignore' });
  const sl9 = (sub) => spawn('sleep', ['60'], { cwd: liveR9, env: { PATH: process.env.PATH, HOME: liveR9, VIBESPACE_AGENTD_ROOT: path.join(deadR9, sub) }, stdio: 'ignore' });
  const sBoot9 = sl9('agentd-boot'), sState9 = sl9('agentd-statelink'), sDir9 = sl9('agentd-dirlink');
  try {
    await new Promise((r) => setTimeout(r, 150));
    for (const c of [ownerR9, sBoot9, sState9, sDir9]) fs.symlinkSync(`/proc/${c.pid}`, path.join(TR9, String(c.pid)));
    const bootR9 = fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim();
    fs.mkdirSync(path.join(TR9, 'sys', 'kernel', 'random'), { recursive: true }); fs.writeFileSync(path.join(TR9, 'sys', 'kernel', 'random', 'boot_id'), bootR9 + '\n');
    record9(liveR9, 'agents9e-liver', ownerR9.pid, startOf(ownerR9.pid)); record9(deadR9, 'agents9e-deadr', P(5), 12345);
    birth9(path.join(deadR9, 'agentd-boot'), sBoot9.pid, startOf(sBoot9.pid), 'b9e-another-boot');   // its record: of another boot
    birth9(path.join(other9, 'agentd-s'), sState9.pid, startOf(sState9.pid), bootR9); fs.mkdirSync(path.join(deadR9, 'agentd-statelink'));
    fs.symlinkSync(path.join(other9, 'agentd-s', 'state'), path.join(deadR9, 'agentd-statelink', 'state'));   // its state folder: a link into another tree
    birth9(path.join(other9, 'agentd-d'), sDir9.pid, startOf(sDir9.pid), bootR9);
    fs.symlinkSync(path.join(other9, 'agentd-d'), path.join(deadR9, 'agentd-dirlink'));   // its folder above the state: a link into another tree
    const judgeR9 = (readBirths) => { const v = judgeScratch({ procRoot: TR9, now: Date.now(), staleMs: 0, self: 999999, ...(readBirths ? { readBirths } : {}) }); return { v, out: (c) => v.victims.some((o) => o.pid === c.pid), spared: (c) => v.spared.some((o) => o.pid === c.pid && /its root's owner is alive/.test(o.why)) }; };
    const real9 = judgeR9(null);
    ok([sBoot9, sState9, sDir9].every((c) => !real9.out(c) && real9.spared(c)), `r11581 F3: through the REAL reader, a record of another boot names nothing, a state folder linked into another tree is not read, a folder linked into another tree is not walked — each agent stays spared by its live root: ${JSON.stringify([sBoot9, sState9, sDir9].map((c) => real9.out(c)))}`);
    // the stand-in readers of the two reds: one that follows links (the real reader's tie cut), one that skips the boot (its boot check cut)
    const standIn9 = ({ follow, boot }) => (root, { procRoot: pr }) => {
      const out = new Set();
      const walk = (d, k) => {
        if (k > 5) return;
        let b = null; try { b = JSON.parse(fs.readFileSync(path.join(d, 'state', 'agentd.birth'), 'utf8')); } catch { }
        if (b && (!boot || b.boot === bootR9)) { let st = 0; try { st = Number(fs.readFileSync(path.join(pr, String(b.pid), 'stat'), 'utf8').split(') ').pop().split(' ')[19]); } catch { } if (st && `l${st}` === b.start) out.add(`${b.pid}:${st}`); }
        let ents = []; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { }
        for (const e of ents) { const q = path.join(d, e.name); let dir = e.isDirectory(); if (!dir && follow && e.isSymbolicLink()) { try { dir = fs.statSync(q).isDirectory(); } catch { } } if (dir && e.name !== 'state') walk(q, k + 1); }
      };
      walk(root, 0);
      return out;
    };
    const linkRed9 = judgeR9(standIn9({ follow: true, boot: true }));
    ok(linkRed9.out(sState9) && linkRed9.out(sDir9), 'CONTROL (r11581 F3, a reader that follows links): the agents whose records lie in another tree become the dead root\'s victims (red)');
    const bootRed9 = judgeR9(standIn9({ follow: false, boot: false }));
    ok(bootRed9.out(sBoot9), 'CONTROL (r11581 F3, a reader that skips the boot): the agent whose record is of another boot becomes the dead root\'s victim (red)');
  } finally { endOwn(ownerR9, 'the live root\'s owner'); for (const c of [sBoot9, sState9, sDir9]) endOwn(c, 'a stand-in agent'); }
  for (const r of copiesCensus(M9e.files, M9e.dir, REPO)) ok(r.pass, r.name, r.detail);
}

// ── §10 THE LAUNCHER, ONCE, FOR REAL (B-f4cb, 2026-09-27) ────────────────
// test-ci-heavy-launch (131 s: eight real launches, each a worktree + a real
// build + a suite) moved to the heavy tier by THE TIER RULE. Its header named
// why it had been fast: the launcher is a SILENT-FAILURE path — if detaching
// breaks, nothing throws, the heavy tier simply never runs again and
// `ci:status` stays empty, which looks exactly like "nobody pushed lately"; a
// guard for that has to run on every push, not in the tier it guards. This is
// that guard, kept on every push at stub cost: the REAL `--heavy-launch` in a
// stub repository returns at once, names a SEPARATE detached child in a pid
// file, and that child checks out an isolated worktree, runs the slice, writes
// a green marker naming the sha, removes its pid file and its worktree.
console.log('\n§10 the launcher, once, for real (a stub repository)');
{
  ok(SUITES.some((s) => s.name === STUB_SLICE && s.tier === 'heavy'), `${STUB_SLICE} is a heavy-tier name (the stub legs run it through --only)`);
  ok(SUITES.some((s) => s.name === 'test-ci-heavy-launch' && s.tier === 'heavy'), 'the full launcher battery lives in the heavy tier (this is its push-blocking pin)');
  const st = stubGateRepo('launch');
  const md = path.join(st.root, 'data', 'ci-heavy');
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [path.join(st.root, 'scripts', 'ci.mjs'), '--heavy-launch', st.sha, '--only=' + STUB_SLICE, '--lock=' + path.join(st.root, 'lock'), '--lock-wait-ms=20000'],
    { cwd: st.root, encoding: 'utf-8', env: GIT_ENV, timeout: 60000 });
  const launchMs = Date.now() - t0;
  ok(r.status === 0 && /launched the FULL tier/.test(r.stderr || ''), `--heavy-launch detaches a run and returns (exit ${r.status}, ${launchMs} ms: ${(r.stderr || '').trim().split('\n').pop()})`);
  const pidFile = path.join(md, `${st.sha}.pid`);
  let pidRec = null; try { pidRec = JSON.parse(fs.readFileSync(pidFile, 'utf-8')); } catch { }
  const runId = pidRec ? idOf(pidRec.pid) : null;   // the run's birth, read with its number; null: it was over before this read
  ok(!!pidRec && pidRec.pid > 0 && pidRec.pid !== process.pid, `a pid file names the SEPARATE detached child (pid ${pidRec && pidRec.pid})`);
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
  const markerOf = () => ['green', 'red'].map((k) => path.join(md, `${st.sha}.${k}`)).find((f) => fs.existsSync(f));
  for (let i = 0; i < 1200 && !markerOf(); i++) await sleep(50);
  const found = markerOf();
  let rec = null; try { rec = JSON.parse(fs.readFileSync(found, 'utf-8')); } catch { }
  ok(!!rec && rec.result === 'green' && rec.sha === st.sha && rec.isolated === true && (rec.partial || []).join() === STUB_SLICE,
    `the detached child wrote a GREEN marker naming the sha, isolated, the slice it ran (${Math.round((Date.now() - t0) / 100) / 10} s; ${rec ? `${rec.result} ${String(rec.sha).slice(0, 8)} isolated=${rec.isolated} partial=${(rec.partial || []).join()}` : 'no marker'})`);
  for (let i = 0; i < 600 && fs.existsSync(pidFile); i++) await sleep(50);
  ok(!fs.existsSync(pidFile), 'the pid file is removed when the run ends (a dead pid must never read as "in flight")');
  const ourWt = pidRec ? `vs-ci-heavy-${st.sha.slice(0, 8)}-${pidRec.pid}` : '(none)';
  let wtGone = false;
  for (let i = 0; i < 600 && !wtGone; i++) {
    const listed = spawnSync('git', ['-C', st.root, 'worktree', 'list'], { encoding: 'utf-8', env: GIT_ENV }).stdout || '';
    wtGone = !listed.includes(ourWt) && !fs.existsSync(path.join(os.tmpdir(), ourWt));
    if (!wtGone) await sleep(50);
  }
  ok(wtGone, `the child's isolated worktree is cleaned up (${ourWt}: no registration, no directory)`);
  // over by now in a green run (its marker is in, its worktree gone): only one still standing is ended, with the group it leads. UNDER-KILL,
  // named: once the run itself is over, a member of its group left behind is not signalled (its one stub suite had ended before the marker)
  if (runId) endLed(runId, 'the launched run');
  if (pidRec) { try { fs.rmSync(path.join(os.tmpdir(), ourWt), { recursive: true, force: true }); } catch { } }
}
} finally {
  for (const d of tmpDirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
}

report();
