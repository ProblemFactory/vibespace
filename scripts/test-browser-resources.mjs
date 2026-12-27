#!/usr/bin/env node
// AGENT BROWSER P0 — THE REAL BINARY (docs/design-agent-browser-v2.zh.md §1.2,
// §3.2.3, §12.10). HEAVY tier: it launches real Chromium instances.
//
// TWO THINGS ONLY THE BINARY CAN ANSWER, and both are P0 deliverables:
//
//   ⓐ ZERO INTERFERENCE (§2's I1/I2, the reported harm). Two sessions driven
//     through the REAL resolver's environment must not see each other's tabs,
//     and one's `close --all` must not close the other's browser. Driven
//     beside a PRE-FIX CONTROL that reproduces today's shape.
//   ⓑ THE RESOURCE ENVELOPE at k = 1 / 4 / 12 (§12.10 calls this a P0 task and
//     says D13's ceiling is a proposal until it is done). §1.2's numbers were
//     measured on four IDLE HEADLESS leftovers from another suite; these are
//     measured with P0's exact environment, on a loaded page.
//   ⓔ (r3) a PROJECT-level `./agent-browser.json` fence survives the generated
//     config: today's arm, the product's arm, and round 2's user-only resolver
//     as the pre-fix control (which SUCCEEDS where it must be refused).
//   ⓕ (r3) the REMOTE composition on a host whose config names a profile: two
//     sessions both launch on per-key dirs the host chose; round 2's line (no
//     host decision) is the pre-fix control and reproduces the SingletonLock
//     collision; today's shape and a no-profile host are the bounds.
//   ⓖ (r4) a FENCED config never lands on rung C: with the generated config
//     unwritable (injected) the product lands on N and the fenced session
//     browses; round 3's patched copy lands on C and the CLI refuses the
//     command — `--allowed-domains is not supported with --profile`.
//   ⓗ (r4) a PIN reaches the running browser by REPLACING it: the pin leaves
//     chromium alone until the next command, which relaunches it on the pinned
//     directory with the page gone (`about:blank`, new pid); the no-pin control
//     keeps page and pid. Rounds 1-3 stated the opposite sentence.
//   ⓘ (r4) the HOME 38/39 pair: at 38 the CLI's own socket root fits; at 39 the
//     product's AGENT_BROWSER_SOCKET_DIR launches where round 3's environment
//     (the same pairs minus that one) is refused as "too long", and the bare
//     CLI's `default` name still works — the bound round 3 regressed from.
//
// THE PRE-FIX CONTROL DOES NOT TOUCH THE MACHINE'S OWN DEFAULT DAEMON. There is
// (routinely) a live headed chromium on the shared `default-profile` belonging
// to somebody else's agent, and `close --all` there is precisely the incident
// this work prevents. The control therefore gives BOTH arms the same PRIVATE
// namespace and no session name — byte-for-byte today's "two agents, one
// daemon, one default session" shape, with the shared user-data-dir held
// constant so the only variable is the two names.
//
// CHILD LIFETIME IS OWNED — BY THE RUN'S OWN FACTS, NEVER BY A WALK (§9's suite-hygiene rule; 主开发 r8251 (B) /
// r8271 / r8629). A browser suite is the easiest way to make the 2,089-leaked-fixture-process sweep worse, and this one runs on
// the owner's own machine, beside the owner's hub, under the same uid. So it walks NO process table and opens nothing
// of a process it did not make. A process is the run's when a record the run itself holds names it: its own spawn's
// handle; the daemon the DRIVER names for a session the run built (`session info --json`, its socket folder under the
// run's own folders); the browser a SingletonLock names in a user-data-dir under those folders, and the processes that
// browser lists of itself; ⓒ's pty wrapper's own record (the wrapper, its child, and its parent: the session's dtach
// master); the device daemon's own birth record. Each is kept with its start — read once off that one process's stat when
// the record carries none; a start earlier than the run's own is not ours — and judged again at every look. A NAMED
// process's own files (its stat, status, memory roll-up, open files and their kinds, cmdline) are read between two checks
// of its identity — no walk, and never its environment (主开发 r8629). THE END: on the green road the driver's own close of
// each session first (its result read; a failure said), then each named process still standing by its identity; ⓒ's
// conversations by the product's own end (the WebSocket's kill) before its hub's own stop. Every other road (the exit, the
// watchdog, a signal) is the hub door's (scripts/hub-boot.mjs, minted FIRST: its signal road holds for the whole run, and
// this suite has no signal line of its own), with this suite's synchronous end registered before the mint. The closing line
// says how many the run named and how many still stand after its end (any is the suite's own red).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync, execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, vncEnv, driverArgs, DRIVER_NAMES, freePort } from './scratch.mjs';
import { socketPlaces, driverEnv, SOCKET_BASE_ENV, HARNESS_OWN } from './lib/keeper-record-ends.mjs';   // 主开发 r9818 / r9827 (B-1279): every keeper and browser environment of this suite on the run's own short socket folder
import { idOf, endId, endChild, PI, graceOnRoad } from './lib/ends-by-identity.mjs'; // 主开发 r5980: a suite signals a process only by its pid AND its start time
import { DRIVER } from './scratch.mjs';   // the ONE sentence a driver-less skip begins with (主开发 r2095)
import { mutantCopies, copiesCensus, sweepLegacy } from './mutant-copy.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import * as HB_ from './hub-boot.mjs';   // the suites' ONE hub door (主开发 r8525): its mint (below) arms the end on every road, its startHub boots ⓒ's hub
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);
const BE = require('../src/server/browser-env.js');
const B = require('../src/browser-profiles.js');

let pass = 0, fail = 0, skipped = 0;
const ok = (c, n) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n); } return !!c; };
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// 主开发 r10356 (D) (B-1279): EVERY START OF THE DRIVER THROUGH THE ONE SCRUB — each start's env compared at EVERY start against the env it
// was handed before (r10228's form): the names the scrub adds said by name as GAINED (the run's own socket folder, VIBESPACE_BROWSER_SOCKET_BASE;
// a temp folder of the run's own where none was named), a value it sets said by name as CHANGED (TMPDIR → the run's own; the version ask's
// HOME → a home of the run's own, never the caller's); anything else (a name lost, another name gained or changed, the kept names reordered) red.
// 主开发 r11113: THE SCRUB's OWN NAMES ARE READ FROM THE SCRUB's FILE (scripts/lib/keeper-record-ends.mjs), never a second copy of its list:
// the run's socket folder (SOCKET_BASE_ENV), the temp folder it sets from its `tmp`, and the harness's own names it hands back (HARNESS_OWN —
// VIBESPACE_CSP_REPORTS_FILE, set in every suite's process at import by scripts/scratch.mjs). The train's hosted run 48527786303 read this
// leg red on that name alone at the version ask (its env before is a NAMED set: PATH, HOME, LANG)
const RES_ENV = { said: new Map(), bad: [] }, RES_GAINS = Object.freeze([SOCKET_BASE_ENV, 'TMPDIR', ...HARNESS_OWN]);
function resEnvFaults(before, after, { tmp, home = null } = {}) {
  const kb = Object.keys(before), ka = Object.keys(after), out = [];
  for (const k of kb) if (!(k in after)) out.push(`lost ${k}`);
  for (const k of ka) if (!(k in before) && !RES_GAINS.includes(k)) out.push(`gained ${k}`);
  for (const k of kb) if (k in after && after[k] !== before[k] && !(k === 'TMPDIR' && after[k] === tmp) && !(k === 'HOME' && home && after[k] === home)) out.push(`changed ${k}`);
  if ('TMPDIR' in after && after.TMPDIR !== tmp) out.push('its TMPDIR not the run\'s own named one');
  const kept = (ks, other) => ks.filter((k) => k in other && !(home && k === 'HOME')).join(' ');
  if (kept(kb, after) !== kept(ka, before)) out.push('the kept names in another order');
  return out;
}
const resSig = (before, after) => { const g = Object.keys(after).filter((k) => !(k in before)), c = Object.keys(before).filter((k) => k in after && after[k] !== before[k]); return [g.length ? `GAINED ${g.join(' ')}` : '', c.length ? `CHANGED ${c.join(' ')}` : ''].filter(Boolean).join('; ') || 'byte for byte'; };
function resEnvLeg(call, before, after, opts = {}) {
  const kind = `${call.split(' (')[0]} — ${resSig(before, after)}`, n = (e) => Object.keys(e || {}).join(' '), k = (RES_ENV.said.get(kind) || 0) + 1; RES_ENV.said.set(kind, k);
  if (k === 1) { console.log(`  · r10356 ${kind}: names BEFORE ${n(before)}`); console.log(`  · r10356 ${kind}: names AFTER  ${n(after)}`); }
  const f = resEnvFaults(before, after, opts); if (f.length) { RES_ENV.bad.push(`${call}: ${f.join(', ')}`); ok(false, `r10356: the driver's env at ${call} differs beyond the scrub's own names — ${f.join(', ')} (before: ${n(before)} · after: ${n(after)})`); }
  return after;
}
const done = () => {
  if (RES_ENV.said.size) {   // 主开发 r10356 (D): THE COUNT (every kind with its starts) and the comparison's PLANTED RED
    ok(RES_ENV.bad.length === 0, `r10356: each driver start's env compared at its own start — only the scrub's own names gained or set: ${[...RES_ENV.said].map(([k, c]) => `${k} ${c}`).join(' · ')}`);
    const E = (...kv) => Object.fromEntries(kv), T = '/run/t', H = '/run/h', B0 = E(['PATH', '/p'], ['HOME', '/h'], ['TMPDIR', '/t']);   // planted envs, handed to nothing (no home literal)
    const lost = resEnvFaults(B0, { PATH: '/p', TMPDIR: T }, { tmp: T }), other = resEnvFaults(B0, { ...B0, TMPDIR: T, DISPLAY: ':1' }, { tmp: T }), elsewhere = resEnvFaults(B0, { ...B0, TMPDIR: '/elsewhere' }, { tmp: T }),
      homeNot = resEnvFaults(B0, E(['PATH', '/p'], ['HOME', H], ['TMPDIR', T]), { tmp: T }), fine = resEnvFaults(B0, { ...B0, TMPDIR: T, [SOCKET_BASE_ENV]: '/s', ...Object.fromEntries(HARNESS_OWN.map((k) => [k, '/run/own'])) }, { tmp: T }), homeOk = resEnvFaults(B0, E(['PATH', '/p'], ['TMPDIR', T], ['HOME', H]), { tmp: T, home: H });
    ok(lost.includes('lost HOME') && other.includes('gained DISPLAY') && elsewhere.some((x) => /not the run's own/.test(x)) && homeNot.includes('changed HOME') && fine.length === 0 && homeOk.length === 0 && HARNESS_OWN.length > 0, `r10356 RED: a name lost, a name the scrub does not add, a temp folder not the run's own, a HOME changed where none was asked — each red; the scrub's own names gained (read from its file, r11113: ${RES_GAINS.join(' ')}), and the version ask's HOME made the run's own, silent (${JSON.stringify({ lost, other, elsewhere, homeNot, fine })})`);
  }
  console.log(`\n${fail ? fail + ' FAILED (' + pass + ' passed' + (skipped ? ', ' + skipped + ' skipped' : '') + ')' : 'ALL PASS (' + pass + (skipped ? ', ' + skipped + ' skipped' : '') + ')'}`);
  process.exit(fail ? 1 : 0);
};

// ── is the tool here at all? SKIP WITH EVIDENCE, never a silent pass ────────
// 2.369.198: resolved the way the PRODUCT resolves it (browser-facts, past the VibeSpace shim), and that binary's
// directory goes FIRST on this suite's PATH — every bare `agent-browser` below (and each `sh -c` "host" line) stands for
// the CLI itself. The push shell's PATH has data/bin first, where the name is the shim (exit 2): the bare-name probe
// skipped this whole suite on every post-push heavy run.
{
  const F = require('../src/browser-facts.js');
  const real = (() => { try { return F.binaryResolver('agent-browser', process.env)(); } catch { return null; } })();
  if (real) { process.env.PATH = `${path.dirname(real)}:${process.env.PATH || ''}`; console.log(`agent-browser: ${real} (its directory first on this suite's PATH)`); }
}
// a NAMED set (the second fence read's should on line 95): PATH, HOME and LANG only — no display, bus or runtime folder of the row's
// 主开发 r10356 (D): the version ask through the one scrub — its own root (removed after it): a temp folder and a home of the run's own,
// never the caller's home (the env it was handed before, kept for the comparison only, built with no home literal)
const VER_ROOT = scratch('browser-res-ver'), VER_TMP = path.join(VER_ROOT, 'tmp'), VER_HOME = path.join(VER_ROOT, 'h'); fs.mkdirSync(VER_TMP, { recursive: true, mode: 0o700 });
const VER_BEFORE = Object.fromEntries([['PATH', process.env.PATH], ['HOME', process.env.HOME], ...(process.env.LANG ? [['LANG', process.env.LANG]] : [])]);
const v = spawnSync('agent-browser', ['--version'], { env: resEnvLeg('version ask', VER_BEFORE, driverEnv({ PATH: process.env.PATH, ...(process.env.LANG ? { LANG: process.env.LANG } : {}) }, { roots: [VER_ROOT], tmp: VER_TMP, home: VER_HOME }), { tmp: VER_TMP, home: VER_HOME }), encoding: 'utf8', timeout: 15000 });
try { fs.rmSync(VER_ROOT, { recursive: true, force: true }); } catch { }
if (v.error || v.status !== 0) {
  console.log('\nagent-browser (real binary)');
  skip(`${DRIVER.skip} agent-browser is not runnable here — \`agent-browser --version\` ${v.error ? 'failed: ' + (v.error.code || v.error.message) : 'exited ' + v.status}. `
    + 'The environment half (which variables, which resolved directory, the ladder, the floor) is asserted without it in test-browser-profiles; '
    + 'what CANNOT be checked without it is whether two real browsers actually stop seeing each other, and what k=1/4/12 cost on this box.');
  done();
}
const INSTALLED = String(v.stdout || '').trim();

// ── THE END ON EVERY ROAD, REGISTERED BEFORE THE MINT (scripts/hub-boot.mjs rules 1 and 3; the review of wce2cf85a, its should
// on law 5). This suite carries NO signal line of its own: the hub door's mint just below arms the exit AND SIGTERM / SIGINT /
// SIGHUP for the whole run — each runs every 'exit' listener (this one first: it is registered before the mint), then the door's
// own end (ⓒ's hub and what it started), then RAISES the same signal, so the gate reads a death by that signal inside its ten
// seconds. scratch.mjs removes ROOT and HB after this end (its closer, wherever it was armed, runs behind a prepended listener). Every command of the run is an async spawn (drive, below): the loop is free when a signal lands.
let END_SAID = false, C_HUB = null;   // the run said its own closing line · ⓒ's hub (hub-boot's handle), once it boots
// FIRST of every 'exit' listener (the second fence read's should on line 109): scratch.mjs arms its closer at IMPORT when a runner
// hands the driver, and the mint below wraps every earlier listener in place, so the closer's own move-to-last no longer finds it:
// registered after it, this end would run after the driver's folder, ROOT and HB were removed (no binary for the driver's own
// close, no lock left to name a browser). Prepended, it runs before them on every road through exit.
process.prependListener('exit', (code) => { try { endAtExit(code); } catch (e) { try { console.error(`  · the end at exit threw: ${(e && e.message) || e}`); } catch { } } });
const HROOT = HB_.mintRoot('bres-c');   // ONE root, minted before anything of the suite exists (rule 1): ⓒ's hub, its worktree, its data folder

// ── ownership: what the run itself holds, and nothing else (主开发 r8251 (B); the law is written out below) ──
// THE TAG IS SHORT ON PURPOSE (r3). The CLI's daemon socket lives at
// `$HOME/.agent-browser/namespaces/<ns>/run/<session>.sock` and refuses any path
// over 103 bytes (measured: "Socket path would be 104 bytes (max 103)"). Round
// 2's `'vsres' + pid` made a 27-char name the day this box's pids reached seven
// digits and every leg went red at once. `'r' + pid.toString(36)` is ≤ 6 chars,
// so `vs-bk-<8 hex>-<tag>` is ≤ 21 and the path stays ≤ 92 from a 14-char HOME.
const TAG = 'r' + process.pid.toString(36);
const ROOT = scratch('browser-res');
// Fixture HOMEs must be SHORT for the same reason (`/tmp/vs-browser-res-<pid>/home-e`
// alone is 33 bytes and pushes the socket path past 103): a second scratch root
// with two-letter names, removed with everything else on exit.
const HB = scratch('bh');
// 主开发 r8251 (B) 7: the RUNTIME folder and the TEMP folder every session of the suite's own env runs under are the
// run's own (never the machine's XDG_RUNTIME_DIR, never its /tmp): a daemon's socket folder then lies under a folder of
// the run (`<HB>/x/agent-browser` is one byte shorter than the fixture HOME's own root, so the socket path stays inside
// the 103-byte cap the TAG paragraph above measures), and the CLI's ephemeral user-data-dirs land where the run may look.
const XDG_OWN = path.join(HB, 'x'); fs.mkdirSync(XDG_OWN, { recursive: true, mode: 0o700 });
const TMP_OWN = path.join(HB, 't'); fs.mkdirSync(TMP_OWN, { recursive: true, mode: 0o700 });
// THE USER HOME legs ⓐ / ⓑ run under (the 2.369.196 integration, a heavy RED on a gate run with a scratch HOME):
// they used to inherit the INVOKING user's ~/.agent-browser/config.json — this box's owner has `args: --no-sandbox,
// headed: true, profile: …/default-profile` there, and without it Chrome dies at launch ("No usable sandbox!": this
// kernel refuses the unprivileged sandbox) — so the legs passed on the owner's HOME and nowhere else. The fixture
// mirrors that config's SHAPE (the no-sandbox arg a user here needs, `headed: true` the generated config must
// override, a named default profile neither session may land on) under this suite's own root.
const USER_HOME = path.join(HB, 'u');
fs.mkdirSync(path.join(USER_HOME, '.agent-browser'), { recursive: true });
fs.writeFileSync(path.join(USER_HOME, '.agent-browser', 'config.json'), JSON.stringify({ args: driverArgs('--no-sandbox'), headed: true, profile: path.join(USER_HOME, '.agent-browser', 'default-profile') }));
const REPO_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(path.join(ROOT, 'data', 'session-meta'), { recursive: true });
const DATA = path.join(ROOT, 'data');

// OWNERSHIP IS DECIDED BY A FACT THE RUN HOLDS (主开发 r8251 (B) / r8271 / r8629; r2's history kept). An agent-browser
// DAEMON's cmdline is the bare binary path with NO arguments — measured, `/…/agent-browser/bin/agent-browser-linux-x64`
// and nothing else — so a cmdline-only rule leaked one daemon per run: round 1 left 13 of them behind on a clean pass
// while printing "reaped 168 process(es) this suite started", and the leg-ⓐ control daemon (whose env carried no idle
// timeout) never expired at all — 22 orphans from 10 earlier runs were sitting on this box, up to 3,190 s old, each
// pointing at a scratch dir that had already been deleted. Rounds 2-5 answered that by reading the environment of EVERY
// process on the machine; this suite runs on the owner's machine, so that road is closed. What names a process now:
//   · a SESSION is an environment the run built and handed the driver — register(env) keeps it, BEFORE the command runs;
//   · its DAEMON is the pid the DRIVER itself names for that session (`session info --json`), taken only when the socket
//     folder it answers lies under ROOT or HB (path segments, links resolved);
//   · a BROWSER is the pid a SingletonLock ("<host>-<pid>", read with readlink) names in a user-data-dir under ROOT or
//     HB: the generated config's `profile` (AGENT_BROWSER_CONFIG) or AGENT_BROWSER_PROFILE — the session's own —, and
//     the fixture HOME's own config profile, a host's per-key folder under that HOME, the CLI's ephemeral dirs under the
//     TMPDIR the run handed it — shared, so one is the session's only when its browser is first named by that session's
//     look; a dir counts once its lock names a pid whose start is not earlier than the run's (and not later than the lock);
//   · a browser's PROCESSES are its OWN list of them (CDP SystemInfo.getProcessInfo over its DevTools port), asked in ⓑ and
//     before every close and end of a live browser — a live browser that does not answer is NOT FORMED, the end line's red;
//   · ⓒ's sessions are named by their pty wrapper's own record under the hub's data folder (data/bin/pty-wrapper.js:
//     pid + pidStart, childPid + childStart — the folder lies in the hub door's minted root, a root of the run's), each
//     session's dtach master as its wrapper's PARENT (the product's own rule, src/server/boot-restore.js), the device daemon
//     by its own birth record (agentd.birth); its server boots through scripts/hub-boot.mjs startHub and ends with the
//     hub's own stop (主开发 r8525: the shared helper's end; the hub counted here by its recorded pid and start);
//   · the run's OWN SPAWNS (every driver command, every host line) by their handles;
//   · at the END, every driver daemon whose OWN session socket stands under the run's roots, by the driver's answer for that very
//     socket (主开发 r8720: row 2426 left one that a leg's command started after its session's named daemon had ended).
// A record with no start (a lock, the driver's answer, a browser's list) has its start read ONCE off that one process's
// stat (idOf) at the first look and compared at every look after; a start EARLIER than the run's own is left out.
const RUN_START = (() => { const me = idOf(process.pid); return me ? Number(me.starttime) : NaN; })();
const HOST = os.hostname();
const DIRS = new Set();                    // every user-data-dir a lock of one of the run's own browsers named
const NAMED = new Map();                   // `${pid}:${start}` → { id, as, by, … }: every process a record of the run named
const LATEST = new Map();                  // pid → the key of the newest record that named it
const realOf = (p) => { try { return fs.realpathSync(p); } catch { return null; } };
/** `p` lies inside `root` by path segments, both with their links resolved (a path that is not there is inside nothing). */
function inside(p, root) {
  const a = typeof p === 'string' && path.isAbsolute(p) ? realOf(p) : null, r = realOf(root);
  if (!a || !r) return false;
  const rel = path.relative(r, a);
  return rel !== '' && !path.isAbsolute(rel) && rel.split(path.sep)[0] !== '..';
}
// THE RUN's OWN FOLDERS: its two scratch roots AND the hub door's minted root — ⓒ's hub, its worktree and its data folder, where
// the pty wrappers write their records (the review's first must: a reader confined to ROOT and HB named no session of ⓒ)
const underRun = (p) => inside(p, ROOT) || inside(p, HB) || inside(p, HROOT);
/** A pid a record of the run names → its kept identity, or null. `start`: the record's own identity (a wrapper's token,
 *  a lock's reading); none ⇒ read ONCE now, at the first look. A later look compares (the same start = the same process).
 *  A start earlier than the run's own: not ours. */
function nameOf(pid, as, by, start = null, extra = {}) {
  pid = Number(pid);
  if (!Number.isInteger(pid) || pid <= 1 || pid === process.pid) return null;
  const kept = NAMED.get(LATEST.get(pid));
  if (kept) { const now = start || idOf(pid); if (now && String(now.starttime) === String(kept.id.starttime)) return kept.id; }
  const id = start || idOf(pid);
  if (!id || !Number.isFinite(Number(id.starttime)) || !(Number(id.starttime) >= RUN_START)) return null;
  const key = `${pid}:${id.starttime}`;
  if (!NAMED.has(key)) NAMED.set(key, { id, as, by, ...extra });
  LATEST.set(pid, key);
  return id;
}
/** The run's own spawn, named by its handle (the start read in the spawn's own tick). */
function nameSpawn(child, by, extra = {}) {
  const id = child && Number.isInteger(child.pid) ? idOf(child.pid) : null;
  if (!id) return;
  const key = `${child.pid}:${id.starttime}`;
  NAMED.set(key, { id, as: 'spawn', by, handle: child, ...extra }); LATEST.set(child.pid, key);
}
/** still answering with its kept start (an unproven verdict counts as standing) — a spawn: its handle has no exit yet */
const standing = (r) => (r.handle ? r.handle.exitCode === null && r.handle.signalCode === null : PI.aliveIdentity(r.id) !== false);
const alive = (r) => !!r && PI.aliveIdentity(r.id) === true;
/** standing, judged by the kept identity alone — the exit road's: an exit hook turns no loop, so a spawn's handle never hears its exit there */
const standingNow = (r) => PI.aliveIdentity(r.id) !== false;
const SESSIONS = new Map();                // the names that place a session → { env, envs, dirs, daemon, label }
const PLACE = ['HOME', 'XDG_RUNTIME_DIR', 'AGENT_BROWSER_SOCKET_DIR', 'AGENT_BROWSER_NAMESPACE', 'AGENT_BROWSER_SESSION'];
/** Every environment the run hands the driver is registered (the names that place its daemon), before the command runs. */
function register(env) {
  const key = JSON.stringify(PLACE.map((k) => (env[k] == null ? null : String(env[k]))));
  let s = SESSIONS.get(key);
  if (!s) {
    s = { key, env, envs: [], dirs: new Set(), daemon: null, dirty: true, label: String(env.AGENT_BROWSER_SESSION || env.AGENT_BROWSER_NAMESPACE || `the default session of the fixture HOME ${path.basename(String(env.HOME || ''))}`) };
    SESSIONS.set(key, s);
  }
  if (!s.envs.includes(env)) s.envs.push(env);
  s.env = env;
  return s;
}
/** a JSON file under the run's own folders (nothing else is read) */
const readJson = (f) => { if (!underRun(f)) return null; try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const subdirs = (d) => { if (!underRun(d)) return []; try { return fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => path.join(d, e.name)); } catch { return []; } };
/** The user-data-dirs a session's browser may run on, every one under the run's own folders: `own` = the session's own
 *  (its generated config's profile, its AGENT_BROWSER_PROFILE, a dir its lock named before), `shared` = its HOME's and TMPDIR's. */
function dirsOf(s) {
  const own = new Set(s.dirs), shared = new Set();
  for (const e of s.envs) {
    const c = e.AGENT_BROWSER_CONFIG ? readJson(String(e.AGENT_BROWSER_CONFIG)) : null;
    if (c && typeof c.profile === 'string') own.add(c.profile);
    if (e.AGENT_BROWSER_PROFILE) own.add(String(e.AGENT_BROWSER_PROFILE));
    if (e.HOME) {
      const cfgDir = path.join(String(e.HOME), '.agent-browser');
      const u = readJson(path.join(cfgDir, 'config.json'));
      if (u && typeof u.profile === 'string') shared.add(u.profile);
      for (const d of subdirs(path.join(String(e.HOME), '.vibespace', 'browser-profiles'))) shared.add(d);
    }
    if (e.TMPDIR) for (const d of subdirs(String(e.TMPDIR))) shared.add(d);
  }
  return { own: [...own].filter(underRun), shared: [...shared].filter((d) => !own.has(d) && underRun(d)) };
}
/** The pid a user-data-dir's SingletonLock names ("<host>-<pid>", read with readlink) and the lock's own time — or null. */
function lockOf(dir) {
  const f = path.join(dir, 'SingletonLock');
  let t = null, at = NaN;
  try { t = fs.readlinkSync(f); at = fs.lstatSync(f).mtimeMs; } catch { return null; }
  const m = /^(.+)-(\d+)$/.exec(String(t));
  return m && m[1] === HOST ? { pid: Number(m[2]), at } : null;
}
/** The browser a lock under the run's folders names — kept when its start is not earlier than the run's AND not later
 *  than the lock itself (a pid that came back as another process after its lock was written is not the lock's writer).
 *  The dir is then one of the run's (DIRS), and the session's when it is its own or its browser is first named now. */
function nameLock(dir, s, mine) {
  if (!underRun(dir)) return null;
  const L = lockOf(dir); if (!L) return null;
  const now = idOf(L.pid); if (!now) return null;
  const born = PI.wallStartOf(now.starttime);
  if (born == null || !(born <= L.at + 2000)) return null;
  const k0 = LATEST.get(L.pid);
  const id = nameOf(L.pid, 'chromium', `${dir}/SingletonLock`, now);
  if (!id) return null;
  DIRS.add(dir);
  if (s && (mine || LATEST.get(L.pid) !== k0)) s.dirs.add(dir);
  return { pid: L.pid, dir, id };
}
/** The daemon the DRIVER names for a session (`session info --json` asks the daemon on the session's own socket) — kept
 *  only when the socket folder it answers lies under the run's own folders, with the idle bound the session's env hands it
 *  (ⓓ reads it). `r` = that command's result. → its identity, or null */
function daemonFrom(s, r) {
  const out = String((r && r.stdout) || '').trim();
  let d = null;
  for (const t of [out, out.split('\n').pop()]) { try { d = JSON.parse(t).data; break; } catch { } }
  if (!d || typeof d !== 'object' || d.active !== true || !Number.isInteger(d.pid) || !underRun(String(d.socketDir || ''))) return null;
  const tagged = [s.env.AGENT_BROWSER_SESSION, s.env.AGENT_BROWSER_NAMESPACE].some((x) => String(x || '').includes(TAG));
  const idle = s.env.AGENT_BROWSER_IDLE_TIMEOUT_MS == null ? null : String(s.env.AGENT_BROWSER_IDLE_TIMEOUT_MS);
  const id = nameOf(d.pid, 'daemon', `the driver's own answer (session info) for ${s.label}`, null, { tagged, idle });
  if (id) s.daemon = id;
  return id;
}
/** the driver asked through the run's own async spawn (the loop stays free: a signal is answered while it runs) */
async function daemonOf(s, ms = 30000) { s.dirty = false; return daemonFrom(s, await ab(s.env, ['session', 'info', '--json'], ms)); }
/** the same ask, SYNCHRONOUS — only the watchdog's end asks it (a timer's road, under its own bound) */
function daemonOfSync(s, ms) { s.dirty = false; return daemonFrom(s, spawnSync('agent-browser', ['session', 'info', '--json'], { env: resEnvLeg(`session info (${s.label})`, s.env, driverEnv(s.env, { roots: [HB, ROOT, HROOT], tmp: TMP_OWN }), { tmp: TMP_OWN }), encoding: 'utf8', timeout: ms })); }
/** every lock in the dirs a session's browser may run on (nothing reaches the driver) → the session */
function lookLocks(s) {
  const { own, shared } = dirsOf(s);
  for (const d of own) nameLock(d, s, true);
  for (const d of shared) nameLock(d, s, false);
  return s;
}
/** One look at a session: the daemon its driver names (`ask`), and every lock in the dirs its browser may run on. */
async function look(env, { ask = true, ms = 30000 } = {}) {
  const s = register(env);
  if (ask) await daemonOf(s, ms);
  return lookLocks(s);
}
/** which sessions a look-all asks (the second fence read's flag on line 311 said this file and the end's law disagreed on the ask: the
 *  law the end now follows is the socket one below — `session info` is launch-free, asked only where a daemon's own socket stands) */
// the second fence read's should on line 311: a look-all asks a session only while it ran a driver command since its last ask
// (`dirty`: set by drive, cleared by an ask and by the session's own close). A session whose NAMED daemon ended is not asked here —
// THE END's ASK BY SOCKET below is what finds a daemon a later command of it started (row 2426: ⓐ's control read A's title after the
// shared daemon's close; that read started a fresh daemon, which no ask named and which stood after the run)
const askable = (s) => s.dirty && !(s.daemon && PI.aliveIdentity(s.daemon) === false);
// THE END's ASK, BY SOCKET (主开发 r8720 / r8679 / r8685 — the law of scripts/lib/keeper-record-ends.mjs holdSocketDaemons at lane
// bl-tests-a's f760b7068, MIRRORED here: that file is not in this tree): every driver daemon whose OWN session socket stands under the
// run's roots (<socket root>/namespaces/<ns>/run/<session>.sock, a socket, reached through no link) is asked of the driver's own
// launch-free answer (session info --json: a session with no daemon answers active:false and none is started) — whether or not a
// record names it; the end asks only where a daemon's socket stands. The sockets are read again after the asks: one that appeared, and
// a session that answered «none», are asked once more. The end asks so after its last command and takes its verdict after that ask.
function socketsUnderRun(depth = 6) {
  const out = new Map();
  const walk = (d, n) => {
    let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of es) {
      if (!e.isDirectory()) continue;   // a link is no directory here: never followed
      const q = path.join(d, e.name);
      if (e.name === 'namespaces') {
        let nss = []; try { nss = fs.readdirSync(q, { withFileTypes: true }); } catch { nss = []; }
        for (const ns of nss) {
          if (!ns.isDirectory()) continue;
          const rd = path.join(q, ns.name, 'run'); let ss = []; try { ss = fs.readdirSync(rd, { withFileTypes: true }); } catch { ss = []; }
          for (const x of ss) if (x.name.endsWith('.sock') && x.isSocket()) out.set(path.join(rd, x.name), { socketDir: d, ns: ns.name, session: x.name.slice(0, -'.sock'.length) });
        }
      } else if (n > 0) walk(q, n - 1);
    }
  };
  for (const r of [ROOT, HB]) walk(r, depth);
  return out;
}
/** the session the run handed the driver whose own socket that is (its socket root, namespace and session name; an unnamed one is the
 *  driver's «default») — its env and its bound then name the daemon — or null */
function sessionOfSocket(x) {
  const root = realOf(x.socketDir), same = [], unnamed = [];
  for (const s of SESSIONS.values()) {
    const e = s.env;
    const r = e.AGENT_BROWSER_SOCKET_DIR ? String(e.AGENT_BROWSER_SOCKET_DIR) : e.XDG_RUNTIME_DIR ? path.join(String(e.XDG_RUNTIME_DIR), 'agent-browser') : path.join(String(e.HOME || ''), '.agent-browser');
    if (realOf(r) !== root || String(e.AGENT_BROWSER_NAMESPACE || 'default') !== x.ns) continue;
    if (String(e.AGENT_BROWSER_SESSION || '') === x.session) same.push(s);
    else if (!e.AGENT_BROWSER_SESSION) unnamed.push(s);   // the driver's own name for a session the env names not
  }
  return same.length === 1 ? same[0] : !same.length && unnamed.length === 1 ? unnamed[0] : null;
}
/** a socket no session of the run's names: the ask's env is the socket's own names (and the bound every daemon of the run carries) */
const socketEnv = (x) => ({ PATH: process.env.PATH, HOME: USER_HOME, ...LANG_SET, AGENT_BROWSER_SOCKET_DIR: x.socketDir, AGENT_BROWSER_NAMESPACE: x.ns, AGENT_BROWSER_SESSION: x.session, AGENT_BROWSER_IDLE_TIMEOUT_MS: String(B.DEFAULT_IDLE_TIMEOUT_MS) });
/** the driver's answer for a socket no session names → the daemon's identity (named by its socket), or null */
function daemonOfSocketFrom(x, r) {
  const out = String((r && r.stdout) || '').trim();
  let d = null;
  for (const t of [out, out.split('\n').pop()]) { try { d = JSON.parse(t).data; break; } catch { } }
  if (!d || typeof d !== 'object' || d.active !== true || !Number.isInteger(d.pid) || !underRun(String(d.socketDir || ''))) return null;
  return nameOf(d.pid, 'daemon', `its own socket ${x.ns}/${x.session} under the run's roots (the driver's answer, session info)`, null, { tagged: [x.ns, x.session].some((v) => v.includes(TAG)), idle: null, sock: x });
}
const SOCKET_ASK_MS = 3000;
async function askSocket(x) {
  const s = sessionOfSocket(x);
  if (s) return daemonOf(s, SOCKET_ASK_MS);
  return daemonOfSocketFrom(x, await ab(socketEnv(x), ['session', 'info', '--json'], SOCKET_ASK_MS));
}
function askSocketSync(x) {
  const s = sessionOfSocket(x);
  if (s) return daemonOfSync(s, SOCKET_ASK_MS);
  return daemonOfSocketFrom(x, spawnSync('agent-browser', ['session', 'info', '--json'], { env: resEnvLeg('session info (a socket no session names)', socketEnv(x), driverEnv(socketEnv(x), { roots: [HB, ROOT, HROOT], tmp: TMP_OWN }), { tmp: TMP_OWN }), encoding: 'utf8', timeout: SOCKET_ASK_MS }));
}
/** the two passes (the asks, then the sockets read again: what appeared, and what answered «none», once more) → { sockets, asked } */
async function askBySockets(untilMs = 30000) {
  const until = Date.now() + untilMs, first = socketsUnderRun(), none = [];
  for (const [k, x] of first) { if (Date.now() >= until) break; if (!(await askSocket(x))) none.push(k); }
  const second = socketsUnderRun(), again = [...new Set([...none, ...[...second.keys()].filter((k) => !first.has(k))])].filter((k) => second.has(k));
  for (const k of again) { if (Date.now() >= until) break; await askSocket(second.get(k)); }
  return { sockets: first.size, asked: first.size + again.length };
}
function askBySocketsSync(untilMs) {
  const until = Date.now() + untilMs, first = socketsUnderRun(), none = [];
  for (const [k, x] of first) { if (Date.now() >= until) break; if (!askSocketSync(x)) none.push(k); }
  const second = socketsUnderRun(), again = [...new Set([...none, ...[...second.keys()].filter((k) => !first.has(k))])].filter((k) => second.has(k));
  for (const k of again) { if (Date.now() >= until) break; askSocketSync(second.get(k)); }
}
async function lookAll({ ask = true, ms = 30000, untilMs = 60000 } = {}) {
  const until = Date.now() + untilMs;
  for (const s of [...SESSIONS.values()]) { if (ask && askable(s) && Date.now() < until) await daemonOf(s, ms); lookLocks(s); }
}
function lookAllSync({ ask = false, ms = 5000, untilMs = 20000 } = {}) {
  const until = Date.now() + untilMs;
  for (const s of [...SESSIONS.values()]) { if (ask && askable(s) && Date.now() < until) daemonOfSync(s, Math.max(500, Math.min(ms, until - Date.now()))); lookLocks(s); }
}
/** The live browser of a session — the newest one a lock in its dirs names that still answers with its kept start. Locks
 *  only: nothing reaches the driver (ⓗ reads it between a pin and the next command). → { pid, dir, key } or null */
function chromeOf(env) {
  const s = lookLocks(register(env));
  let best = null;
  for (const dir of s.dirs) {
    const L = lockOf(dir); if (!L) continue;
    const key = LATEST.get(L.pid), r = NAMED.get(key);
    if (!r || r.as !== 'chromium' || !alive(r)) continue;
    if (!best || Number(r.id.starttime) > Number(best.id.starttime)) best = { pid: L.pid, dir, id: r.id, key };
  }
  return best ? { pid: best.pid, dir: best.dir, key: best.key } : null;
}
// A BROWSER's OWN LIST OF ITS PROCESSES (主开发 r8251 (B) 2): over its DevTools port — the one its profile's DevToolsActivePort names
// (line 1 the port, line 2 the browser's own path), else the driver's `get cdp-url` — the browser-level socket answers CDP
// SystemInfo.getProcessInfo ({type, id: the pid, cpuTime} each); an answer counts only when it lists the very browser whose
// SingletonLock named it. Asked in ⓑ (the envelope) and before every close and end of a live browser (closeSession, endRun), so
// what a browser started is named before it goes; a live browser that does not answer is kept in UNLISTED: the end's NOT FORMED.
const { WebSocket } = await import('ws');
const cdpAsk = (url, method) => new Promise((res) => {
  let settled = false, t = null, w = null;
  try { w = new WebSocket(url, { perMessageDeflate: false }); } catch (e) { res({ ok: false, why: `its socket could not be opened: ${(e && e.message) || 'error'}` }); return; }
  const fin = (v) => { if (settled) return; settled = true; clearTimeout(t); try { w.terminate(); } catch { } res(v); };
  t = setTimeout(() => fin({ ok: false, why: 'no answer in 10 s' }), 10000);
  w.on('open', () => w.send(JSON.stringify({ id: 1, method })));
  w.on('message', (d) => { let m = null; try { m = JSON.parse(String(d)); } catch { return; } if (!m || m.id !== 1) return; fin(m.error ? { ok: false, why: `${method} answered ${JSON.stringify(m.error).slice(0, 160)}` } : { ok: true, result: m.result }); });
  w.on('error', (e) => fin({ ok: false, why: `its socket: ${(e && (e.code || e.message)) || 'error'}` }));
  w.on('close', () => fin({ ok: false, why: 'its socket closed with no answer' }));
});
const UNLISTED = new Map();                // a live named browser's key → why its own list could not be read (the end line's NOT FORMED)
/** → { ok: true, list, via, url, pid, dir, key } | { ok: false, why, pid, dir, key } | { ok: false, none: true, why } (no live browser) */
const listOf = async (env) => {
  const c = chromeOf(env);
  if (!c) return { ok: false, none: true, why: `no SingletonLock under the run's folders names a live browser of ${register(env).label}` };
  const no = (why) => ({ ok: false, why, pid: c.pid, dir: c.dir, key: c.key });
  let url = null, via = '';
  try {
    const [port, at] = fs.readFileSync(path.join(c.dir, 'DevToolsActivePort'), 'utf8').split('\n').map((x) => x.trim());
    if (/^\d+$/.test(port) && /^\/devtools\/browser\//.test(at || '')) { url = `ws://127.0.0.1:${port}${at}`; via = 'its DevToolsActivePort'; }
  } catch { }
  if (!url) {
    const r = await ab(env, ['get', 'cdp-url'], 30000), said = (String(r.stdout || '') + String(r.stderr || '')).trim();
    const m = /ws:\/\/[^\s"'\/]+\/devtools\/browser\/[^\s"']+/.exec(said);
    if (!m) return no(`no DevToolsActivePort in its profile, and \`get cdp-url\` answered «${said.slice(0, 160)}»`);
    url = m[0]; via = '`get cdp-url`';
  }
  const ans = await cdpAsk(url, 'SystemInfo.getProcessInfo');
  if (!ans.ok) return no(`${via} → ${url}: ${ans.why}`);
  const list = Array.isArray(ans.result && ans.result.processInfo) ? ans.result.processInfo.filter((p) => p && Number.isInteger(p.id) && p.id > 1) : [];
  if (!list.length) return no(`${via} → ${url} answered no processInfo (${JSON.stringify(ans.result || null).slice(0, 160)})`);
  if (!list.some((p) => p.id === c.pid)) return no(`${via} → ${url} listed ${list.length} process(es), none of them the browser its lock names (pid ${c.pid}) — another browser answered`);
  return { ok: true, list, via, url, pid: c.pid, dir: c.dir, key: c.key };
};
/** a live browser's own list, each process it names NAMED (its start read once) → that answer + `ids` (the identities named); a live
 *  browser that did not answer is kept in UNLISTED by its key until a later list of it is read */
async function nameListOf(env) {
  const L = await listOf(env);
  if (L.none) return { ...L, ids: [] };
  if (!L.ok) { UNLISTED.set(L.key, `${register(env).label} (pid ${L.pid}): ${L.why}`); return { ...L, ids: [] }; }
  UNLISTED.delete(L.key);
  const ids = [];
  for (const p of L.list) { const id = nameOf(p.id, 'listed', `the browser's own list (SystemInfo.getProcessInfo) of ${L.dir}`); if (id) ids.push(id); }
  return { ...L, ids };
}
/** The RETIRED rule, kept as a PURE string check: leg ⓓ's negative control runs it on ONE named daemon's command line. */
const cmdlineOurs = (s) => s.includes(TAG) || [...DIRS].some((u) => u && s.includes('--user-data-dir=' + u));
// PATCHED COPIES of the ORCH module — the branch's pre-fix-control idiom, as
// in test-browser-profiles: written OUTSIDE the tree (scripts/mutant-copy.mjs:
// this process's scratch dir, `require` re-bound on line 1 to the real
// module's path, so relative requires resolve as a sibling's); ⓙ measures that
// while they exist. They used to be gitignored siblings (src/server/vs-browser-mut-*).
const MUTBR = mutantCopies('bres', REPO_DIR);
sweepLegacy(REPO_DIR, ['src/server'], /^vs-browser-mut-(\d+)-/);   // what a pre-fix run stranded (dead PIDs only)
const beSrc0 = fs.readFileSync(path.join(REPO_DIR, 'src/server/browser-env.js'), 'utf8');
function mutantBE(edits) {
  let src = beSrc0, hits = 0;
  for (const [from, to] of edits) {
    if (src.split(from).length !== 2) return { err: 'needle not exactly once: ' + from.slice(0, 70) };
    src = src.split(from).join(to); hits++;
  }
  return { mod: MUTBR.load('src/server/browser-env.js', src), hits };
}
/** Every socket-dir root the CLI writes under, INCLUDING the per-namespace
 *  subdirectory. Round 1 read only the top level while the CLI keeps namespaced
 *  state one level down in `namespaces/` — 180 stale `vs-bk-*-vsres*` dirs
 *  (1.5 MB) from 12 earlier runs were still there. */
function sockDirs() {
  // the binary's own root precedence (SOCKET_DIR > $XDG_RUNTIME_DIR/agent-browser > $HOME/.agent-browser) over every
  // environment the run handed the driver — and only a folder under the run's own ROOT / HB (主开发 r8251 (B) 7): never
  // the machine's XDG_RUNTIME_DIR, never os.homedir()
  const roots = new Set([path.join(USER_HOME, '.agent-browser'), path.join(XDG_OWN, 'agent-browser')]);
  for (const s of SESSIONS.values()) {
    for (const e of s.envs) {
      const r = e.AGENT_BROWSER_SOCKET_DIR ? String(e.AGENT_BROWSER_SOCKET_DIR) : e.XDG_RUNTIME_DIR ? path.join(String(e.XDG_RUNTIME_DIR), 'agent-browser') : e.HOME ? path.join(String(e.HOME), '.agent-browser') : null;
      if (r) roots.add(r);
    }
  }
  return [...roots].filter(underRun).flatMap((r) => [r, path.join(r, 'namespaces')]);
}
function strayNamespaceDirs() {
  const out = [];
  for (const d of sockDirs()) {
    let names = []; try { names = fs.readdirSync(d); } catch { continue; }
    for (const f of names) if (f.includes(TAG)) out.push(path.join(d, f));
  }
  return out;
}
/** THE SIGNALS (主开发 r8251 (B) 5): each process a record of the run named that still stands, by its identity (endId over its pid and
 *  its kept start). A daemon's process group is signalled ONLY while its leader still answers with its kept start — signalIdentity
 *  reads it AT that signal; once a leader is gone, each remaining named process goes one by one by its own identity; the run's own
 *  spawn by its handle. Nothing by a walk, nothing by a root folder. NEVER the ⓒ hub, and nothing of ⓒ while its hub has not been
 *  stopped (the review's should on law 3, the red roads): those are the hub's own stop's and the hub door's exit end's, which runs
 *  right after this one. `ask`: each session's daemon asked of the driver first (synchronous, bounded by `askMs` — the watchdog's
 *  road); the locks are always read again. `close` (ms): the driver's OWN close of each session whose daemon still answers, FIRST,
 *  its result read and said (synchronous, bounded as a whole — the exit and watchdog roads; the green road's end is endRun, below).
 *  → how many signals landed */
function reap({ ask = false, askMs = 20000, close = 0, socketsMs = 0 } = {}) {
  try { lookAllSync({ ask, ms: 5000, untilMs: askMs }); } catch { }
  if (socketsMs > 0) { try { askBySocketsSync(socketsMs); } catch { } }   // THE END's ASK BY SOCKET, before the closes
  if (close > 0) { try { closeAllSync(close); } catch { } }
  if (socketsMs > 0) { try { askBySocketsSync(socketsMs); } catch { } }   // …and after them, the last ask: what a close bore is named
  let n = 0;
  const recs = [...NAMED.values()].filter(oursToSignal);
  for (const r of recs) if (r.as === 'daemon' && endId(r.id, 'SIGKILL', { group: true }).ok) n++;
  for (const r of recs) if (r.as !== 'daemon' && (r.handle ? endChild(r.handle, 'SIGKILL') : endId(r.id, 'SIGKILL')).ok) n++;
  for (const f of strayNamespaceDirs()) { try { fs.rmSync(f, { recursive: true, force: true }); } catch { } }
  return n;
}
/** ⓒ's hub runs: booted, and not yet ended by its own stop */
const hubRuns = () => !!C_HUB && !C_HUB.stopped;
/** the suite's own to signal: never the ⓒ hub, and nothing of ⓒ while its hub runs (those are the hub door's) */
const oursToSignal = (r) => !r.isHub && !(r.ofC && hubRuns());
/** a failed close's words (its exit, its signal or its error, and its last line) — null when it closed */
const closeWords = (r) => (r.status === 0 ? null : `${r.error ? 'failed: ' + (r.error.code || r.error.message) : r.signal ? 'ended by ' + r.signal : 'exit ' + r.status} — «${(String(r.stdout || '') + String(r.stderr || '')).trim().split('\n').pop().slice(0, 160)}»`);
/** the driver's OWN close of every session whose daemon still answers — synchronous, bounded as a whole (the exit and watchdog roads) */
function closeAllSync(budgetMs) {
  const until = Date.now() + budgetMs;
  for (const s of [...SESSIONS.values()]) {
    if (!s.daemon || PI.aliveIdentity(s.daemon) !== true) continue;
    if (Date.now() >= until) { console.log(`  · the driver's own close: its ${Math.round(budgetMs / 1000)} s are spent — what still stands goes by its identity`); break; }
    const r = spawnSync('agent-browser', ['close', '--all'], { env: resEnvLeg(`close --all (${s.label})`, s.env, driverEnv(s.env, { roots: [HB, ROOT, HROOT], tmp: TMP_OWN }), { tmp: TMP_OWN }), encoding: 'utf8', timeout: Math.max(500, Math.min(5000, until - Date.now())) });
    const w = closeWords(r); if (w) console.log(`  · the driver's own close of ${s.label}: ${w}`);
  }
  for (const r of socketDaemons()) {   // a daemon named by its socket alone
    if (Date.now() >= until) break;
    const c = spawnSync('agent-browser', ['close', '--all'], { env: resEnvLeg('close --all (a socket no session names)', socketEnv(r.sock), driverEnv(socketEnv(r.sock), { roots: [HB, ROOT, HROOT], tmp: TMP_OWN }), { tmp: TMP_OWN }), encoding: 'utf8', timeout: Math.max(500, Math.min(5000, until - Date.now())) });
    const w = closeWords(c); if (w) console.log(`  · the driver's own close of the session ${r.sock.ns}/${r.sock.session} (named by its socket): ${w}`);
  }
}
/** the live daemons named by their socket alone (no session of the run's names that socket) */
const socketDaemons = () => [...NAMED.values()].filter((r) => r.as === 'daemon' && r.sock && PI.aliveIdentity(r.id) === true);
/** THE END AT EXIT — every road out (the loop's end, process.exit, a throw, the watchdog, and through the hub door a signal): the
 *  driver's own close first unless a signal's five seconds run (a code above 128 — the door's road gives them to the signals), the
 *  signals, a bounded synchronous wait on their effect, the closing line when the run did not reach its own (scratch's closer
 *  removes the run's folders right after it).
 *  Synchronous throughout (an exit hook). */
function endAtExit(code) {
  const bySignal = Number(code) > 128;
  reap({ close: bySignal ? 0 : 10000, socketsMs: bySignal ? 0 : 6000 });   // a signal's five seconds go to the signals
  const mine = () => [...NAMED.values()].filter((r) => oursToSignal(r) && standingNow(r));
  const until = Date.now() + graceOnRoad(bySignal ? 1500 : 3000);
  while (mine().length && Date.now() < until) { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20); } catch { break; } }
  if (!END_SAID) {
    END_SAID = true;
    const left = mine(), door = [...NAMED.values()].filter((r) => !oursToSignal(r) && standingNow(r)).length;
    console.log(`\n  · the run named ${NAMED.size}; standing after its end: ${left.length}${door ? ` (and ${door} of ⓒ left to the hub door's own end, which runs next)` : ''} — said at its exit, code ${code}`);
    if (left.length) console.error(`  ✗ nothing the run named stands after its end — ${left.map((r) => `pid ${r.id.pid} (${r.as}, named by ${r.by})`).join('; ')}`);
  }
  // ROOT and HB are removed by scratch's closer right after this end (the second fence read's note on line 475: on a signal's road
  // the door's five seconds go to the hub's end, not to two folder trees)
}
// the suite's own clock (scripts/suite-watchdog.mjs, the two-clock rule): it fires before the gate's budget, names the leg, and
// ends — this suite owns its children: the driver asked (≤ 10 s) and its own close (≤ 8 s) inside the clock's 30 s margin, then
// the signals; its process.exit then runs the end at exit (the closing line, the folders) and the hub door's.
const WATCHDOG = armWatchdog({ exit: (code) => { try { reap({ ask: true, askMs: 8000, close: 8000, socketsMs: 5000 }); } catch { } process.exit(code); } });

// ── the environment under test comes from the REAL resolver ────────────────
// HEADLESS THROUGH THE PRODUCT'S OWN KNOB, not through a flag. The fixture user's (this machine's owner's shape)
// user config is `headed: true`, and a `--headed false` on `open` alone makes
// the LAUNCH headless while every later command still resolves headed — the
// daemon then answers about a browser that is not the one we opened (measured:
// `get title` came back empty for a session that was demonstrably alive). The
// generated config is the one place that settles it for every verb, which is
// also why `browser.headed` is a setting rather than a spawn flag.
const resolver = BE.create({
  dataDir: DATA,
  homeDir: USER_HOME, // the fixture user (above) — never the invoking user's own agent-browser config
  serverSetting: (k) => (k === 'browser.headed' ? false : undefined),
  // The socket base is this run's own (r4): a long HOME on the box running
  // this would otherwise make the product create the production per-uid dir.
  socketDirBase: path.join(HB, 'sb'),
  log: { warn() { }, log() { } },
});
// LAW 6 (the review of wce2cf85a, its must): the browsers' environment is a NAMED set — PATH (the driver's folder first), the
// fixture user's HOME, the run's own runtime and temp folders, LANG, and the AGENT_BROWSER_* names the resolver hands — never a
// spread of this process's own: no session bus, no display, no X authority, nothing of the invoking shell rides into a daemon or a
// Chrome (the sibling real-driver suites drop the same names). Headless stays the PRODUCT's knob (the generated config's
// headed:false over the fixture user's headed:true, the paragraph above); with no display handed, a session that fell back to the
// user's own config could open no window on anybody's screen.
const LANG_SET = process.env.LANG ? { LANG: process.env.LANG } : {};
async function envFor(key) {
  const r = await resolver.envFor({ browserKey: key, integrationOn: true });
  const e = { PATH: process.env.PATH, HOME: USER_HOME, XDG_RUNTIME_DIR: XDG_OWN, TMPDIR: TMP_OWN, ...LANG_SET }; // the fixture user's HOME (its config.json), never the invoking user's; the run's own runtime and temp folders (r8251 (B) 7)
  for (const p of r.pairs) { const i = p.indexOf('='); e[p.slice(0, i)] = p.slice(i + 1); }
  // The tag keeps this run's session and namespace names its own (the socket-dir sweep reads it; the TAG paragraph says why it is short).
  e.AGENT_BROWSER_SESSION = `${e.AGENT_BROWSER_SESSION}-${TAG}`;
  e.AGENT_BROWSER_NAMESPACE = `${e.AGENT_BROWSER_NAMESPACE}-${TAG}`;
  return { env: e, variant: r.variant };
}
/** THE RUN's OWN SPAWN of a program (the driver, or a host line under sh) — ASYNC: this process's loop stays free while it runs, so a
 *  signal is answered at once on the hub door's road, inside the gate's TERM → KILL window (the review's should on law 5: a spawnSync
 *  of up to 120 s ran no end at all); named by its handle the moment it exists (an end ends a client still running by that handle);
 *  bounded by `ms` (node's own timeout: SIGTERM to the child by its handle). → spawnSync's shape: { status, signal, stdout, stderr, error } */
function drive(file, args, { env, ms = 120000, cwd } = {}) {
  return new Promise((res) => {
    let child = null;
    const fin = (err, so, se) => res({
      status: err ? (Number.isInteger(err.code) ? err.code : null) : 0, signal: (err && err.signal) || null,
      stdout: String(so || ''), stderr: String(se || ''), error: err && !Number.isInteger(err.code) ? (err.killed ? { code: 'ETIMEDOUT' } : err) : null,
    });
    if (file === 'agent-browser' && env && !(args[0] === 'session' && args[1] === 'info')) { const s = register(env); s.dirty = args[0] !== 'close'; }   // askable, above (a launch-free ask registers no session)
    try { child = execFile(file, args, { env, cwd, encoding: 'utf8', timeout: ms }, fin); } catch (e) { res({ status: null, signal: null, stdout: '', stderr: '', error: e }); return; }
    nameSpawn(child, `the run's own spawn: ${file} ${args.slice(0, 2).join(' ').slice(0, 60)}`);
  });
}
const ab = (env, args, ms = 120000) => drive('agent-browser', args, { env, ms });
async function open(env, url) {
  // OWNERSHIP IS A RECORD OF THE RUN's, NEVER "IT IS NEW" (r5, heavy RED on e0108c05: a chromium another suite started
  // between a before-snapshot and a scan was claimed as ours — the dirs leg counted three and k=1 read 41). The session is
  // registered before the command; after it, the driver names its daemon and the locks name its browser (look).
  register(env);
  const r = await ab(env, ['open', url]);
  await look(env);
  return r;
}
/** THE DRIVER's OWN CLOSE of a session (`close --all` with that session's own env) — the review's should on law 3: its live browser's
 *  own list asked FIRST (what it started is named before it goes), the close bounded, its RESULT READ: a failed close is SAID. */
async function closeSession(env, where, ms = 60000) {
  await nameListOf(env);
  const r = await ab(env, ['close', '--all'], ms);
  const w = closeWords(r); if (w) console.log(`  · the driver's own close of ${where}: ${w}`);
  return r;
}
/** THE GREEN ROAD's END (ⓑ's start, ⓓ, the end): each session's daemon asked again (askable: unless it ended) and every lock read; then, per session, the
 *  driver's OWN close first (closeSession: the live browser's list, the close, its result said) while its daemon still answers — a
 *  live browser with no answering daemon has its list asked too; a bounded poll on the closes' effect; THEN each named process still
 *  standing goes by its identity (reap). → { n: standing at its start, closed, signalled } */
async function endRun() {
  await lookAll({ ask: true, ms: 10000, untilMs: 60000 });
  await askBySockets(30000);   // THE END's ASK BY SOCKET (主开发 r8720): every daemon whose own socket stands under the run's roots
  const n = [...NAMED.values()].filter((r) => oursToSignal(r) && standing(r)).length;
  let closed = 0;
  const until = Date.now() + 150000;
  for (const s of [...SESSIONS.values()]) {
    if (s.daemon && PI.aliveIdentity(s.daemon) === true && Date.now() < until) { if ((await closeSession(s.env, s.label, 30000)).status === 0) closed++; }
    else if (chromeOf(s.env)) await nameListOf(s.env);
  }
  for (const r of socketDaemons()) {   // a daemon named by its socket alone: the driver's own close through that socket's names, its result said
    if (Date.now() >= until) break;
    const c = await ab(socketEnv(r.sock), ['close', '--all'], 30000);
    const w = closeWords(c); if (w) console.log(`  · the driver's own close of the session ${r.sock.ns}/${r.sock.session} (named by its socket): ${w}`); else closed++;
  }
  for (let i = 0; i < 20 && [...NAMED.values()].some((r) => oursToSignal(r) && standing(r)); i++) await sleep(250);
  await askBySockets(30000);   // the LAST ask, after the end's last command (a close, a list): what it bore is named, the verdict after it
  const signalled = reap();
  return { n, closed, signalled };
}

console.log(`\nagent-browser ${INSTALLED} — floor ${B.FLOOR_VERSION} (${B.floorVerdict(INSTALLED).state})`);
const page = (t) => `data:text/html,<title>${t}</title><h1>${t}</h1>`;

// ═══ ⓐ zero interference, with a PRE-FIX control ═══════════════════════════
console.log('\nⓐ two sessions, one machine (I1 + I2)');
{
  const A = await envFor('bk-11110001'), Bv = await envFor('bk-11110002');
  ok(A.variant === 'D' && Bv.variant === 'D', `the resolver landed both on variant D (the ephemeral one) — got ${A.variant}/${Bv.variant}`);
  ok(A.env.AGENT_BROWSER_NAMESPACE !== Bv.env.AGENT_BROWSER_NAMESPACE, 'setup: two namespaces');

  const tA = `VSA${TAG}`, tB = `VSB${TAG}`;
  const oA = await open(A.env, page(tA)), oB = await open(Bv.env, page(tB));
  if (!ok(oA.status === 0 && oB.status === 0, `both browsers opened (A ${oA.status}, B ${oB.status})`)) {
    console.error('      A stderr: ' + String(oA.stderr || '').slice(0, 300));
    console.error('      B stderr: ' + String(oB.stderr || '').slice(0, 300));
  } else {
    // THE RESOLVED DIRECTORIES, off the live browsers' own SingletonLocks — the gate §9 asks for, here against the real
    // process rather than our own file (a dir counts once its lock names a browser born in this run, r8251 (B)).
    const dirs = [...new Set([...register(A.env).dirs, ...register(Bv.env).dirs])];
    ok(dirs.length === 2, `two sessions resolved TWO user-data-dirs (${dirs.length}): ${dirs.map((d) => path.basename(d)).join(' , ')}`);
    ok(!dirs.some((d) => d.includes('default-profile')), 'and neither is the machine\'s shared default-profile (variant B is what that would be)');

    const listA = String((await ab(A.env, ['tab', 'list'])).stdout || '');
    const listB = String((await ab(Bv.env, ['tab', 'list'])).stdout || '');
    ok(!listB.includes(tA), 'B does not see A\'s tab (I2: a tab has exactly one owner)');
    ok(!listA.includes(tB), 'A does not see B\'s tab');

    await closeSession(Bv.env, 'session B of ⓐ');
    const after = String((await ab(A.env, ['get', 'title'])).stdout || '').trim();
    ok(verdictOf(after.includes(tA)), `A survives B's \`close --all\` (the command a tidying agent reaches for first) — A still on "${after}"`);
  }

  // PRE-FIX CONTROL — today's shape, reproduced inside our OWN namespace so it
  // can never reach the machine's real default daemon.
  const ctlNs = `vs-ctl-${TAG}`;
  const ctlConfig = path.join(path.dirname(A.env.AGENT_BROWSER_CONFIG), `ctl-${TAG}.json`);
  // HEADLESS BY THE PRODUCT's OWN KNOB (law 6, the review's must): the generated configs say headed:false over the fixture user's
  // headed:true (browser.headed — the paragraph above the resolver), and the control's config, A's generated one without A's kept
  // directory, says it too — written out, so the control's browser asks no window whatever the copy held
  { const c = JSON.parse(fs.readFileSync(A.env.AGENT_BROWSER_CONFIG, 'utf8')); delete c.profile; c.headed = false; fs.writeFileSync(ctlConfig, JSON.stringify(c), { mode: 0o600 }); }
  const genA = readJson(A.env.AGENT_BROWSER_CONFIG), genB = readJson(Bv.env.AGENT_BROWSER_CONFIG), genCtl = readJson(ctlConfig);
  ok(!!genA && genA.headed === false && !!genB && genB.headed === false && !!genCtl && genCtl.headed === false,
    `setup: every browser of ⓐ asks a HEADLESS one — both generated configs and the control's say headed:false over the fixture user's headed:true (the product's own knob; got ${genA && genA.headed} / ${genB && genB.headed} / ${genCtl && genCtl.headed})`);
  const ctlEnv = () => {
    // the same NAMED set as envFor (law 6) — and NO AGENT_BROWSER_SESSION: ← THE MISSING NAME, the whole point
    const e = { PATH: process.env.PATH, HOME: USER_HOME, XDG_RUNTIME_DIR: XDG_OWN, TMPDIR: TMP_OWN, ...LANG_SET };   // the run's own runtime and temp folders (r8251 (B) 7)
    e.AGENT_BROWSER_NAMESPACE = ctlNs;         // ← shared, as today: one daemon
    e.AGENT_BROWSER_CONFIG = ctlConfig;        // user-data-dir held constant (A's config WITHOUT A's kept directory — lane browser-resume §3.9: A's own browser still runs on it)
    // …but the MISSING NAME is the only variable under test. Round 1 copied
    // `process.env` and set nothing else, so the control daemon inherited NO
    // idle timeout and a missed reap became a PERMANENT orphan (measured: one
    // per run, 14 of them alive on this box). Every daemon this file starts
    // carries the same bound the product gives a real session — leg ⓓ asserts
    // it, and the reap is still what actually collects them.
    e.AGENT_BROWSER_IDLE_TIMEOUT_MS = String(B.DEFAULT_IDLE_TIMEOUT_MS);
    return e;
  };
  const cA = ctlEnv(), cB = ctlEnv();
  const uA = `VSCA${TAG}`, uB = `VSCB${TAG}`;
  await open(cA, page(uA)); await open(cB, page(uB));
  const cListA = String((await ab(cA, ['tab', 'list'])).stdout || '');
  ok(gateOf(cListA.includes(uB)) && !cListA.includes(uA),
    'PRE-FIX CONTROL: with no session name, the second agent TOOK OVER the first\'s tab (the reported symptom)');
  await closeSession(cB, `the pre-fix control's second agent (ⓐ)`);
  const cAfter = String((await ab(cA, ['get', 'title'])).stdout || '').trim();
  ok(!cAfter.includes(uA), `PRE-FIX CONTROL: and its \`close --all\` killed the other agent's browser too (A now "${cAfter || '<gone>'}")`);
}

// ═══ ⓑ the resource envelope, k = 1 / 4 / 12 ══════════════════════════════
console.log('\nⓑ k = 1 / 4 / 12 concurrent isolated browsers (§12.10)');
{
  // LEG ⓐ'S BROWSERS ARE NOT PART OF THIS MEASUREMENT. Round 1 left them
  // running and k=1 read 41 processes / 4.3 GB — four browsers wearing one
  // browser's label, which makes every per-k delta below a fiction.
  const carried = await endRun();
  let carriedLeft = [];
  for (let i = 0; i < 12; i++) { carriedLeft = [...NAMED.values()].filter((r) => oursToSignal(r) && standing(r)); if (!carriedLeft.length) break; await sleep(250); }
  ok(carried.n > 0 && carriedLeft.length === 0,
    `leg ⓐ's ${carried.n} processes are reaped before k is measured — ${carried.closed} session(s) by the driver's own close, ${carried.signalled} signal(s) after it (a polluted k=1 makes every row below a fiction)${carriedLeft.length ? ' — still standing: ' + carriedLeft.map((r) => `${r.id.pid} (${r.as})`).join(', ') : ''}`);
  // THE ENVELOPE IS EACH BROWSER's OWN LIST OF ITS PROCESSES (主开发 r8251 (B) 2 — nameListOf, above) and the daemon the driver named
  // for it: a fact NOT YET MEASURED on the driver's build, so a browser that does not list them is NOT FORMED, a RED (主开发 r8629:
  // never a skip). Each NAMED process's own figures — its own files, no walk (r8629) — read between two checks of its identity: Rss
  // and Pss off its memory roll-up (smaps_rollup; VmRSS off its status where the roll-up cannot be read), its open files (its fd
  // folder), and which of them are inotify instances (each link's kind, read with readlink) with their watches (that fd's fdinfo).
  const figuresOf = (id) => {
    const zero = { rss: 0, pss: 0, fds: 0, ino: 0, wd: 0 };
    if (PI.aliveIdentity(id) !== true) return zero;
    const f = { ...zero }, at = `/proc/${id.pid}`;
    let rolled = false;
    try { for (const line of fs.readFileSync(`${at}/smaps_rollup`, 'utf8').split('\n')) { const m = /^(Rss|Pss):\s+(\d+) kB/.exec(line); if (m) { rolled = true; if (m[1] === 'Rss') f.rss = Number(m[2]); else f.pss = Number(m[2]); } } } catch { }
    if (!rolled) { try { const m = /^VmRSS:\s+(\d+)\s+kB/m.exec(fs.readFileSync(`${at}/status`, 'utf8')); f.rss = m ? Number(m[1]) : 0; } catch { } }
    let fds = []; try { fds = fs.readdirSync(`${at}/fd`); } catch { }
    f.fds = fds.length;
    for (const n of fds) {
      let kind = ''; try { kind = fs.readlinkSync(`${at}/fd/${n}`); } catch { continue; }
      if (kind !== 'anon_inode:inotify') continue;
      f.ino++;
      let fi = ''; try { fi = fs.readFileSync(`${at}/fdinfo/${n}`, 'utf8'); } catch { }
      f.wd += (fi.match(/^inotify wd:/gm) || []).length;
    }
    return PI.aliveIdentity(id) === true ? f : zero;
  };

  const KS = [1, 4, 12];
  const rows = [];
  const fails = [];
  const opened = [];
  let notFormed = null, measure = null;
  const sample = async () => {
    let procs = 0, daemons = 0;
    const sum = { rss: 0, pss: 0, fds: 0, ino: 0, wd: 0 };
    const add = (id) => { const f = figuresOf(id); procs++; for (const k of Object.keys(sum)) sum[k] += f[k]; };
    for (const env of opened) {
      const s = register(env);
      if (s.daemon && PI.aliveIdentity(s.daemon) === true) { daemons++; add(s.daemon); }
      if (notFormed) continue;
      const L = await nameListOf(env);
      if (!L.ok) { notFormed = L.why; continue; }
      if (!measure) measure = L;
      for (const id of L.ids) add(id);
    }
    return { procs, daemons, rssMB: +(sum.rss / 1024).toFixed(1), pssMB: +(sum.pss / 1024).toFixed(1), fds: sum.fds, inotify: sum.ino, watches: sum.wd };
  };
  // THE PAGE IS THE RUN's OWN (主开发 r8720, row 2426's three reds): the twelve opened https://example.com, a page outside the run —
  // under the driver's names rule (every name to the loopback, the fixture config's last resolver switch) that is the loopback's port
  // 443, where nothing of the run listens (row 2426: «Navigation failed: net::ERR_CONNECTION_REFUSED» × 12), and a green there rested
  // on something outside the run answering. The page is now served by this run's own loopback server and opened BY A HOST NAME on its
  // port, so a load proves the name went to the loopback (the server counts the requests whose Host is that name) and nothing leaves.
  const http = await import('node:http');
  const PAGE_HOST = 'example.com';
  const pageHits = [];
  const pageSrv = http.createServer((q, s) => {
    if (String(q.headers.host || '').split(':')[0] === PAGE_HOST && String(q.url || '').startsWith('/k/')) pageHits.push(q.url);
    s.setHeader('content-type', 'text/html; charset=utf-8'); s.end(`<title>VS ENVELOPE ${TAG}</title><h1>VS ENVELOPE</h1>`);
  });
  await new Promise((res) => pageSrv.listen(0, '127.0.0.1', res));
  const PAGE_URL = (i) => `http://${PAGE_HOST}:${pageSrv.address().port}/k/${i}`;
  const t0 = Date.now();
  for (let i = 0; i < Math.max(...KS); i++) {
    const { env } = await envFor(`bk-2222${String(i).padStart(4, '0')}`);
    const r = await open(env, PAGE_URL(i));
    if (r.status !== 0) fails.push({ i, status: r.status, err: String(r.stderr || '').slice(0, 160) });
    else opened.push(env);
    const k = i + 1;
    if (KS.includes(k)) {
      const s = await sample(); s.k = k; s.elapsedS = Math.round((Date.now() - t0) / 1000); rows.push(s);
    }
  }
  const k1 = rows.find((r) => r.k === 1), k12 = rows.find((r) => r.k === 12);
  // A ZERO THAT COMES FROM DOING NO WORK PROVES NOTHING: round 1 of this
  // measurement grepped for the session tag, which chromium's cmdline never
  // carries (variant D's dir is a random /tmp uuid), found 0 processes and
  // reported a clean sheet.
  ok(fails.length === 0, `all 12 browsers opened (${fails.length} failed${fails.length ? ': ' + JSON.stringify(fails[0]) : ''})`);
  const hitK = new Set(pageHits.map((u) => u.split('/')[2]));
  ok(hitK.size === Math.max(...KS),
    `each of the 12 pages was served by the run's OWN loopback server, asked BY THE NAME ${PAGE_HOST} (${hitK.size} of 12 asked so): the names rule sent the name to the loopback, nothing left the box`);
  pageSrv.close();
  // LAW 6, THE NETWORK (the review's should): ⓑ opens a real host name twelve times, and each browser stays on the box only while its
  // OWN command line carries the driver's names rule (scripts/scratch.mjs DRIVER_NAMES: every name to the loopback) as its LAST
  // resolver switch (Chrome keeps the last copy of a switch) — read off each NAMED browser's own cmdline, between two checks of its
  // identity (the switch's name is taken from the one rule, never spelled in this file: chrome-store-census's names census)
  const namesKey = DRIVER_NAMES.slice(0, DRIVER_NAMES.indexOf('=') + 1);
  const cut = [], uncut = [];
  for (const env of opened) {
    const c = chromeOf(env), rec = c ? NAMED.get(c.key) : null;
    let argv = null;
    if (rec && alive(rec)) { try { argv = fs.readFileSync(`/proc/${c.pid}/cmdline`, 'utf8').split('\0'); } catch { argv = null; } if (!alive(rec)) argv = null; }
    const rules = (argv || []).filter((a) => a.startsWith(namesKey));
    if (argv && rules.length && rules[rules.length - 1] === DRIVER_NAMES) cut.push(c.pid);
    else uncut.push(`${register(env).label}: ${!c ? 'NOT FORMED — no live browser named' : !argv ? `NOT FORMED — pid ${c.pid}'s cmdline not read` : `its last resolver switch is ${rules.length ? '«' + rules[rules.length - 1] + '»' : 'absent'}`}`);
  }
  ok(opened.length > 0 && uncut.length === 0,
    `every ⓑ browser (${cut.length} of ${opened.length}) runs with the driver's names rule as its LAST resolver switch («${DRIVER_NAMES}»): ${PAGE_HOST} resolves to the loopback, nothing leaves the box${uncut.length ? ' — ' + uncut.slice(0, 3).join('; ') : ''}`);
  const box = {
    cpus: os.cpus().length, model: (os.cpus()[0] || {}).model,
    totalMemGB: +(os.totalmem() / 1024 ** 3).toFixed(1), kernel: os.release(),
    inotifyMaxUserInstances: (() => { try { return +fs.readFileSync('/proc/sys/fs/inotify/max_user_instances', 'utf8').trim(); } catch { return null; } })(),
    agentBrowser: INSTALLED, variant: 'D', headed: false, page: `http://${PAGE_HOST}:<the run's own port>/k/<i>`,
  };
  console.log('  · box: ' + JSON.stringify(box));
  if (measure) {
    const kinds = {}; for (const p of measure.list) kinds[p.type] = (kinds[p.type] || 0) + 1;
    console.log(`  · THE MEASURE (r8251 (B)): the browser lists its own processes over its DevTools port (${measure.via}) — ${measure.list.length} at k=1: ${Object.entries(kinds).map(([t, n]) => `${t} ×${n}`).join(', ')}`);
  }
  if (notFormed || !measure) {
    ok(false, `NOT FORMED: ⓑ's envelope — the browser did not list its processes over its DevTools port (${notFormed || 'no browser was asked: none opened'}); the POSITIVE CONTROL «k=1 found processes», «each extra browser really costs a browser», RSS / PSS / open files / inotify instances per k and the inotify bound are NOT judged (主开发 r8629: a measure the run cannot form is a red, never a skip)`);
    for (const r of rows) console.log(`  · k=${r.k}: ${r.k} browser(s), their processes not listed · +${r.elapsedS}s`);
  } else if (ok(!!k1 && k1.procs > 0, `POSITIVE CONTROL: k=1 found ${k1 ? k1.procs : 0} OS processes — the browser's own list and ${k1 ? k1.daemons : 0} daemon (a zero here would make every number below meaningless)`)) {
    for (const r of rows) console.log(`  · k=${r.k}: procs ${r.procs} (the browsers' own lists + ${r.daemons} daemon(s)) · RSS ${r.rssMB} MB · PSS ${r.pssMB} MB · fds ${r.fds} · inotify instances ${r.inotify} (${r.watches} watches) · +${r.elapsedS}s`);
    const perBrowser = (k12.procs - k1.procs) / 11;
    ok(perBrowser >= k1.procs * 0.5,
      `each extra browser really costs a browser (${perBrowser.toFixed(1)} processes each between k=1 and k=12, against ${k1.procs} for the first)`);
    // THE CEILING D13 ASKS ABOUT is inotify INSTANCES against a per-uid limit
    // this box has already hit (122/128 reddened suites once). What it is HERE is
    // the measurement P0 owes: the instances the named processes hold (each fd's own kind).
    ok(box.inotifyMaxUserInstances === null || k12.inotify <= box.inotifyMaxUserInstances,
      `k=12 holds ${k12.inotify} inotify instance(s) (${k12.watches} watches) against this uid's limit of ${box.inotifyMaxUserInstances}`);
  }
}

// ═══ ⓒ END TO END: does the environment reach a REAL spawned session? ══════
// The two legs above prove the resolver's environment isolates two browsers.
// This one proves the PRODUCT puts that environment into a session at all —
// read off the environment the spawned session's own shell PRINTS into its own
// terminal (r8251 (B): the run types `env` there through the server's WebSocket),
// because a composition that never reaches the spawn is a feature nobody has
// (this repo's own recurring "unstaged wiring" / "lost export" class). It also
// carries an AMBIENT `AGENT_BROWSER_PROFILE` into the server's own env, which
// must NOT come out the other side.
console.log('\nⓒ two real sessions on a real server (the exit criterion)');
{
  const { WebSocket } = await import('ws');
  const { execFileSync } = await import('node:child_process');
  const net = await import('node:net');
  // 主开发 r8525: the ⓒ server boots through the suites' ONE hub door (scripts/hub-boot.mjs startHub, in the root the door minted at
  // the top — HROOT) and ends with the hub's own stop; the hub's end (the hub by its recorded pid and start, then what it started
  // under the root's HOME) is the shared helper's, unchanged — this suite signals nothing of the hub itself, on any road
  const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
  const hroot = HROOT;
  const wt = path.join(hroot, 'wt'), hhome = path.join(hroot, 'home');
  // the hub's HOME holds the driver's line from its first launch (test-architecture §47g, scripts/chrome-store-census.mjs): the
  // no-sandbox arg a user here needs, no profile (so the sessions land on the generated config's own rung, as before)
  fs.mkdirSync(path.join(hhome, '.agent-browser'), { recursive: true });
  fs.writeFileSync(path.join(hhome, '.agent-browser', 'config.json'), JSON.stringify({ args: driverArgs('--no-sandbox') }));
  // LAW 6 (the review's must): the hub — and through it its two sessions — runs on the run's OWN runtime and temp folders, under its
  // root; no session bus and no display of the invoking shell rides in (at its env, below)
  const hxdg = path.join(hroot, 'x'), htmp = path.join(hroot, 't');
  for (const d of [hxdg, htmp]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
  // freePort is scratch.mjs's — 主开发 r14041: the helper's pick (scratch.mjs: the band, claimed for this process's life)
  const PORT = await freePort();
  let hub = null, ws = null, sids = [];
  const msgs = [], outs = new Map();   // every message; each session's terminal output, as it came
  // THE SUITE OWNS WHAT ITS SERVER STARTED (2026-09-25): the two shell sessions run under dtach, DETACHED by
  // design, with cwd /tmp — killing the server ended none of them (140 dtach + pty-wrapper + zsh from 20 runs were alive).
  // 主开发 r8251 (B) 6 / r8629: each is named by its pty wrapper's OWN record under the hub's data folder (data/session-buffers/<id>.json
  // — data/bin/pty-wrapper.js writes pid + pidStart, then childPid + childStart), its dtach master as that wrapper's parent, the device
  // daemon (when the hub started one) by its own birth record; each session is ended by the PRODUCT's own road (the WebSocket's
  // kill) BEFORE the hub's own stop.
  const BUFS = path.join(wt, 'data', 'session-buffers');
  const AGENTD_STATE = path.join(hhome, '.vibespace', 'agentd', 'state');   // src/agentd/client.js: <HOME>/.vibespace/agentd/state (strippedEnv hands no daemon root)
  const C_SESS = new Map();                // session id → { wrapper, child, master }: the identities its records named
  const C_DEV = { daemon: null, pidOnly: false };
  const tokenId = (pid, t, boot) => (/^l\d+$/.test(String(t || '')) ? PI.identityFromToken(Number(pid), String(t), String(boot || '')) : null);
  const nameWrappers = () => {
    let fsn = []; try { fsn = fs.readdirSync(BUFS).filter((f) => f.endsWith('.json')); } catch { }
    for (const f of fsn) {
      const rec = readJson(path.join(BUFS, f)); if (!rec || typeof rec !== 'object') continue;
      const sid = f.slice(0, -'.json'.length), by = `the pty wrapper's own record ${f}`, got = C_SESS.get(sid) || {};
      if (Number(rec.pid) > 1) {
        const w = nameOf(rec.pid, 'pty wrapper', by, tokenId(rec.pid, rec.pidStart, rec.pidBoot), { ofC: true });
        if (w) got.wrapper = w;
        // ITS DTACH MASTER — the product's own rule (src/server/boot-restore.js, 主开发 r5523): a dtach master forks its program, so a
        // session's master is its wrapper's PARENT, read off the wrapper's own stat while the wrapper answers with its recorded birth
        // (judged before AND after the read: the parent read is that very process's); the master's start read once, then kept
        if (w && !got.master && PI.aliveIdentity(w) === true) {
          const pp = PI.ppidOf(Number(rec.pid));
          if (pp > 1 && pp !== Number(hub && hub.pid) && PI.aliveIdentity(w) === true) {
            const m = nameOf(pp, 'dtach master', `the parent of the pty wrapper of ${f} (read off its own stat while it answered with its recorded birth)`, null, { ofC: true });
            if (m) got.master = m;
          }
        }
      }
      if (Number(rec.childPid) > 1) { const c = nameOf(rec.childPid, 'its child', by, tokenId(rec.childPid, rec.childStart, rec.childBoot), { ofC: true }); if (c) got.child = c; }
      C_SESS.set(sid, got);
    }
    // THE DEVICE DAEMON, when the hub started one: its OWN birth record (src/agentd/agentd.js writes <state>/agentd.birth at its start —
    // pid, start, boot); a pid file with no birth record names nothing, and is said (the teardown's NOT FORMED below)
    const b = readJson(path.join(AGENTD_STATE, 'agentd.birth'));
    if (b && Number(b.pid) > 1) { const d = nameOf(b.pid, 'device daemon', 'its own birth record agentd.birth', tokenId(b.pid, b.start, b.boot), { ofC: true }); if (d) C_DEV.daemon = d; }
    else if (fs.existsSync(path.join(AGENTD_STATE, 'agentd.pid'))) C_DEV.pidOnly = true;
  };
  const endC = async () => {
    try { nameWrappers(); } catch { }
    // THE PRODUCT's OWN END FIRST (the review's should on law 3): each session ended by the WebSocket's kill — the page's own
    // Terminate — its «killed» answer READ (a refusal or no answer is SAID), then its processes awaited by their kept identities
    if (ws && ws.readyState === 1 && sids.length) {
      for (const sid of sids) { try { ws.send(JSON.stringify({ type: 'kill', sessionId: sid })); } catch { } }
      const answer = (sid) => msgs.find((m) => m && m.type === 'killed' && m.sessionId === sid) || null;
      for (let i = 0; i < 75 && sids.some((sid) => !answer(sid)); i++) await sleep(200);   // at most 15 s
      for (const sid of sids) {
        const m = answer(sid);
        if (!m || m.ok !== true) console.log(`  · the product's own end of session ${sid}: ${m ? `answered ok:false (${m.reason || 'no reason given'})` : 'no «killed» answer within 15 s'} — what it ran ends with the hub's own stop`);
      }
      const theirs = [...NAMED.values()].filter((r) => r.ofC && !r.isHub && r.as !== 'device daemon');
      for (let i = 0; i < 40 && theirs.some(standing); i++) await sleep(250);   // at most 10 s
    }
    try { if (ws) ws.close(); } catch { }
    // the hub's own stop (the shared helper's end: the hub graced, then what it started under the root's HOME) — its answer read
    if (hub && !hub.stopped) {
      let r = null; try { r = hub.stop(); } catch (e) { console.log(`  · the hub's own stop threw: ${(e && e.message) || e}`); }
      if (r && Array.isArray(r.left) && r.left.length) console.log(`  · the hub's own stop left ${r.left.length}: ${r.left.map((x) => `pid ${x.pid} (${x.why})`).join('; ').slice(0, 300)}`);
    }
  };
  try {
    execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore' });
    // Overlay the WORKING TREE (a worktree checks out HEAD, so a pre-commit run
    // would otherwise smoke the PREVIOUS release). data/ stays the worktree's
    // own empty dir — the #127 isolation is the whole point.
    for (const f of ['src', 'public', 'server.js', 'package.json']) {
      execFileSync('rm', ['-rf', path.join(wt, f)]);
      execFileSync('cp', ['-r', path.join(repo, f), path.join(wt, f)]);
    }
    fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
    const env = { ...HB_.strippedEnv(process.env), ...VNC_ENV, HOME: hhome, XDG_RUNTIME_DIR: hxdg, TMPDIR: htmp, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', HOST: '127.0.0.1',   // the loopback only: a hub with no sign-in (the second fence read's should on line 853)
      AGENT_BROWSER_PROFILE: path.join(hroot, 'ambient-should-never-appear') };   // under the run's root (its should on line 95)
    for (const k of ['DBUS_SESSION_BUS_ADDRESS', 'DISPLAY', 'WAYLAND_DISPLAY', 'XAUTHORITY']) delete env[k];   // law 6: no session bus, no display (the four the sibling real-driver suites drop)
    hub = HB_.startHub({ root: hroot, tree: wt, port: PORT, env, log: 'hub-c' });
    C_HUB = hub;
    if (Number(hub.pid) > 1) nameOf(hub.pid, 'the ⓒ hub', 'hub-boot\'s own record of its start', tokenId(hub.pid, 'l' + hub.starttime, PI.bootToken()), { ofC: true, isHub: true });
    if (!(await hub.ready({ ms: 40000 }))) throw new Error('boot timeout\n' + String(hub.log() || '').slice(-800));
    ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
    await new Promise((r) => ws.on('open', r));
    ws.on('message', (d) => { try { const m = JSON.parse(d); msgs.push(m); if (m && m.type === 'output' && m.sessionId) outs.set(m.sessionId, (outs.get(m.sessionId) || '') + String(m.data || '')); } catch { } });
    for (const r of ['e1', 'e2']) ws.send(JSON.stringify({ type: 'create', backend: 'shell', mode: 'terminal', cwd: '/tmp', cols: 80, rows: 24, reqId: r }));
    await new Promise((res, rej) => {
      const t = setInterval(() => { if (msgs.filter((m) => m.type === 'created').length >= 2) { clearInterval(t); res(); } }, 200);
      setTimeout(() => { clearInterval(t); rej(new Error('no created replies: ' + JSON.stringify(msgs.map((m) => m.type)))); }, 25000);
    });
    sids = msgs.filter((m) => m.type === 'created').map((m) => m.sessionId);
    ok(sids.length === 2, `two real sessions created (${sids.join(', ')})`);
    // 主开发 r8251 (B) 6: THE SESSION PRINTS ITS OWN ENVIRONMENT — the run types into its own terminal through the server's
    // WebSocket and reads the answer off that terminal's output; no process's environment file is opened. Each answer line's
    // marker is BUILT by the shell (printf joins «<<VS» and «ENV>>»), so the typed line's own echo never reads as an answer.
    const ENV_ASK = String.raw`env | while IFS= read -r l; do case "$l" in AGENT_BROWSER_*|CLAUDE_WEBUI_SESSION_ID=*) printf '<<VS%s>>%s\n' ENV "$l";; esac; done; printf '<<VS%s>>\n' END`;
    const plain = (t) => String(t).replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '').replace(/\x1b\[[0-9;?]*[ -\/]*[@-~]/g, '').replace(/\x1b[()][0-9A-Za-z]|\x1b[=>78DEHM]/g, '');
    const envOf = async (sid) => {
      // the shell's prompt first (its output still for 800 ms, at most 15 s), then the ask; the answer ends at its END marker (at most 20 s)
      let last = -1, still = 0;
      for (let i = 0; i < 75 && still < 4; i++) { await sleep(200); const n = (outs.get(sid) || '').length; still = n > 0 && n === last ? still + 1 : 0; last = n; }
      const from = (outs.get(sid) || '').length;
      ws.send(JSON.stringify({ type: 'input', sessionId: sid, data: ENV_ASK + '\r' }));
      let text = '';
      for (let i = 0; i < 100; i++) { await sleep(200); text = plain((outs.get(sid) || '').slice(from)); if (text.includes('<<VSEND>>')) break; }
      if (!text.includes('<<VSEND>>')) return { env: null, said: text.replace(/\s+/g, ' ').slice(-200) || '<nothing>' };
      const env = {};
      for (const line of text.split(/\r\n|\r|\n/)) {
        const i = line.indexOf('<<VSENV>>'); if (i < 0) continue;
        const kv = line.slice(i + '<<VSENV>>'.length), j = kv.indexOf('=');
        if (j > 0) env[kv.slice(0, j)] = kv.slice(j + 1);
      }
      return { env, said: '' };
    };
    await new Promise((r) => setTimeout(r, 3000));
    const a1 = await envOf(sids[0]), a2 = await envOf(sids[1]);
    const e1 = a1.env, e2 = a2.env;
    try { nameWrappers(); } catch { }   // the sessions' processes, by their wrappers' own records (the reap and the end count)
    if (ok(!!e1 && !!e2 && e1.CLAUDE_WEBUI_SESSION_ID === sids[0] && e2.CLAUDE_WEBUI_SESSION_ID === sids[1],
      `both sessions PRINTED their own environment into their own terminals, each naming its own session id (the control: we read the real thing)${a1.said || a2.said ? ' — the terminal said: ' + (a1.said || a2.said) : ''}`)) {
      ok(verdictOf(/^vs-bk-[0-9a-f]{8}$/.test(e1.AGENT_BROWSER_SESSION || '')), `session 1 really got AGENT_BROWSER_SESSION=${e1.AGENT_BROWSER_SESSION}`);
      ok(e1.AGENT_BROWSER_NAMESPACE === e1.AGENT_BROWSER_SESSION, 'and the matching namespace (§3.2.4: context AND daemon socket)');
      ok(Number(e1.AGENT_BROWSER_IDLE_TIMEOUT_MS) > 0, `and an EXPLICIT idle timeout (${e1.AGENT_BROWSER_IDLE_TIMEOUT_MS} ms)`);
      ok(!!e1.AGENT_BROWSER_CONFIG && verdictOf(fs.existsSync(e1.AGENT_BROWSER_CONFIG)), 'and a generated config that EXISTS on disk');
      // lane browser-resume (§3.9): rung D's user-data-dir is the conversation's OWN kept directory (named by its key)
      ok(JSON.parse(fs.readFileSync(e1.AGENT_BROWSER_CONFIG, 'utf8')).profile === path.join(wt, 'data', 'browser-profiles', String(e1.AGENT_BROWSER_SESSION).replace(/^vs-/, '')), '…whose user-data-dir is the conversation\'s OWN kept directory (data/browser-profiles/<key>, variant D — lane browser-resume §3.9)');
      ok(e1.AGENT_BROWSER_SESSION !== e2.AGENT_BROWSER_SESSION,
        `THE EXIT CRITERION: two live sessions on one instance carry DIFFERENT browsers (${e1.AGENT_BROWSER_SESSION} vs ${e2.AGENT_BROWSER_SESSION})`);
      ok(e1.AGENT_BROWSER_PROFILE === undefined && !String(e1.AGENT_BROWSER_CONFIG).includes('ambient-should-never-appear'),
        'and the AMBIENT AGENT_BROWSER_PROFILE the server itself was launched with did NOT reach the session');
      const metaDir = path.join(wt, 'data', 'session-meta');
      const keys = (fs.existsSync(metaDir) ? fs.readdirSync(metaDir) : []).filter((f) => f.endsWith('.json'))
        .map((f) => { try { return JSON.parse(fs.readFileSync(path.join(metaDir, f), 'utf8')).browserKey; } catch { return null; } })
        .filter(Boolean);
      ok(keys.length === 2 && new Set(keys).size === 2, `both browser keys are RECORDED in session-meta (${keys.join(', ')}) — a resume has something to find`);
      ok(verdictOf(keys.every((k) => `vs-${k}` === e1.AGENT_BROWSER_SESSION || `vs-${k}` === e2.AGENT_BROWSER_SESSION)),
        'and the recorded keys are the ones the processes actually got');
    }
  } catch (e) {
    ok(false, 'end-to-end server leg: ' + (e && e.message));
  } finally { await endC(); }
  // THE TEARDOWN (the parent's measure, over the NAMED processes — 主开发 r8629): every process ⓒ's sessions run as is named — each
  // session's pty wrapper, its child and its dtach master (and the device daemon by its own birth record, when the hub started one) —
  // and none of them, nor the hub, still stands after the product's own end and the hub's own stop: a survivor would be the
  // 2026-09-25 leak. Each is judged by its kept start, never a listing.
  const unnamed = sids.flatMap((sid) => [['wrapper', 'pty wrapper'], ['child', 'child'], ['master', 'dtach master']].filter(([k]) => !(C_SESS.get(sid) || {})[k]).map(([, w]) => `${sid}'s ${w}`));
  const formedC = sids.length === 2 && unnamed.length === 0 && !C_DEV.pidOnly;
  ok(formedC, formedC
    ? `ⓒ names every process its two sessions run as — each one's pty wrapper and child (the wrapper's own record) and its dtach master (the wrapper's parent)${C_DEV.daemon ? ', and the device daemon (its own birth record)' : ''}`
    : `NOT FORMED: ⓒ's teardown cannot be judged whole — ${[sids.length !== 2 ? `${sids.length} session(s) created` : '', unnamed.length ? `not named: ${unnamed.join(', ')}` : '', C_DEV.pidOnly ? 'a device daemon\'s pid file stands with no birth record (agentd.birth): it is named by nothing' : ''].filter(Boolean).join(' · ')}`);
  const namedC = [...NAMED.values()].filter((r) => r.ofC);
  let leftC = [];
  for (let i = 0; i < 12; i++) { await sleep(250); leftC = namedC.filter(standing); if (!leftC.length) break; }
  ok(namedC.length > 0 && leftC.length === 0,
    `the teardown ends every process the ⓒ run named — ${namedC.length}: ${namedC.map((r) => r.as).join(', ') || 'none'} (${leftC.length ? 'standing: ' + leftC.map((r) => `${r.id.pid} (${r.as}, ${r.by})`).join('; ') : 'none standing'})`);
}

// ═══ ⓔ THE PROJECT-LEVEL FENCE REACHES THE GENERATED CONFIG (r3) ══════════
// The CLI reads `./agent-browser.json` in the invocation directory at HIGHER
// priority than the user file, and AGENT_BROWSER_CONFIG replaces both. Round 2
// layered only the user file, so a project-level fence was deleted from every
// local session with nothing in the journal. Three arms, one local http server,
// one variable each: ARM A is today (no VibeSpace env, cwd = the project) and
// must be REFUSED; ARM B is the product's resolver at the same cwd and must be
// refused too; the PRE-FIX CONTROL is a patched copy of the real resolver with
// the layering call put back to round 2's user-only read, and it must SUCCEED —
// that success is finding ① for this file.
console.log('\nⓔ a project-level agent-browser.json fence survives the generated config (r3)');
{
  const http = await import('node:http');
  const HOME_E = path.join(HB, 'e'), PROJ_E = path.join(ROOT, 'proj-e'), DATA_E = path.join(ROOT, 'data-e');
  fs.mkdirSync(path.join(HOME_E, '.agent-browser'), { recursive: true }); fs.mkdirSync(PROJ_E, { recursive: true }); fs.mkdirSync(DATA_E, { recursive: true });
  fs.writeFileSync(path.join(HOME_E, '.agent-browser', 'config.json'), JSON.stringify({ args: driverArgs('--no-sandbox'), headed: false }));   // NO fence at user level
  fs.writeFileSync(path.join(PROJ_E, 'agent-browser.json'), JSON.stringify({ allowedDomains: ['example.com'] }));                 // the fence, project level
  const srv = http.createServer((q, s) => s.end('<title>FENCE PROBE PAGE</title><h1>FENCE PROBE PAGE</h1>'));
  await new Promise((res) => srv.listen(0, '127.0.0.1', res));
  const url = `http://127.0.0.1:${srv.address().port}/`;
  const REFUSED = /not in the allowed domains list/;
  const baseEnv = (ns) => ({ PATH: process.env.PATH, HOME: HOME_E, TMPDIR: TMP_OWN, AGENT_BROWSER_SESSION: `${ns}-${TAG}`, AGENT_BROWSER_NAMESPACE: `${ns}-${TAG}`, AGENT_BROWSER_IDLE_TIMEOUT_MS: String(B.DEFAULT_IDLE_TIMEOUT_MS) });
  // ASYNC (as every spawn of this file is now — drive): the probe page is served by THIS process, and a spawnSync would block the
  // loop the server needs to answer — the refused arms never reach the network, so only the control (which does) would time out
  // on Page.navigate and look like a pass-by-error.
  const openAt = async (env) => {
    register(env);   // the run's own session, before the command (r8251 (B)); looked at after it
    const r = await drive('agent-browser', ['open', url], { env, ms: 120000, cwd: PROJ_E });
    await look(env);
    return r.stdout + r.stderr;
  };
  // ARM A — today
  const a = await openAt(baseEnv('vs-arm-a'));
  ok(verdictOf(REFUSED.test(a)), `ARM A (today, no VibeSpace env, cwd = the project): the project fence REFUSES the navigation — "${a.trim().split('\n').pop().slice(0, 90)}"`);
  // ARM B — the product's resolver, handed the session's cwd
  const withPairs = (env, pairs) => { const e = { ...env }; for (const p of pairs) { const i = p.indexOf('='); const k = p.slice(0, i); if (k === 'AGENT_BROWSER_SESSION' || k === 'AGENT_BROWSER_NAMESPACE') continue; e[k] = p.slice(i + 1); } return e; };
  const resE = BE.create({ dataDir: DATA_E, homeDir: HOME_E, socketDirBase: path.join(HB, 'sb'), log: { warn() { }, log() { } } });
  const rb = await resE.envFor({ browserKey: 'bk-e0e0e001', integrationOn: true, cwd: PROJ_E });
  ok(rb.variant === 'D' && gateOf(rb.projectConfig) && rb.projectConfig.path === path.join(PROJ_E, 'agent-browser.json'), 'setup: the resolver landed on D and reports the project file it layered');
  const b = await openAt(withPairs(baseEnv('vs-arm-b'), rb.pairs));
  ok(verdictOf(REFUSED.test(b)), `ARM B (the product resolver at the same cwd): STILL refused — the fence rode into the generated config — "${b.trim().split('\n').pop().slice(0, 90)}"`);
  // PRE-FIX CONTROL — round 2's resolver, one replacement, same cwd, same files
  const pre = mutantBE([[
    '    const eff = await layered(read, ask);\n    const user = eff.config;',
    '    const eff = { config: await userConfig(ask), user: await userConfig(ask), project: { path: null, keys: [], error: null } };\n    const user = eff.config;',
  ]]);
  if (ok(!pre.err && pre.hits === 1, `PRE-FIX CONTROL: the layering call is exactly ONE site in the real module (the replacement hits once) ${pre.err || ''}`)) {
    const preR = pre.mod.create({ dataDir: path.join(ROOT, 'data-e-pre'), homeDir: HOME_E, socketDirBase: path.join(HB, 'sb'), log: { warn() { }, log() { } } });
    const rp = await preR.envFor({ browserKey: 'bk-e0e0e002', integrationOn: true, cwd: PROJ_E });
    const c = await openAt(withPairs(baseEnv('vs-arm-pre'), rp.pairs));
    ok(gateOf(/FENCE PROBE PAGE/.test(c)) && !REFUSED.test(c), `PRE-FIX CONTROL (round 2's user-only layering, same cwd): the navigation SUCCEEDS — the project fence was silently gone — "${c.trim().split('\n').pop().slice(0, 60)}"`);
    ok((rp.dropped || []).length === 0, '…and round 2 reported `dropped: []`, so nothing reached the journal about it');
    await closeSession(withPairs(baseEnv('vs-arm-pre'), rp.pairs), `ⓔ's pre-fix arm`);
  }
  srv.close();
}

// ═══ ⓖ A FENCED CONFIG NEVER LANDS ON C — the binary's verdict (r4) ═════════
// Rung C is `AGENT_BROWSER_PROFILE`, and the CLI refuses `--allowed-domains`
// beside a profile at the argument check. With the generated config unwritable
// (injected at the seam the fast suite uses) round 3 landed on C and every
// command in the fenced session was refused; the product now lands on N and
// the fenced session browses. ONE local http server, the fence naming it.
console.log('\nⓖ a fenced session whose generated config cannot be written (r4)');
{
  const http = await import('node:http');
  const HOME_G = path.join(HB, 'g');
  fs.mkdirSync(path.join(HOME_G, '.agent-browser'), { recursive: true });
  fs.writeFileSync(path.join(HOME_G, '.agent-browser', 'config.json'), JSON.stringify({ args: driverArgs('--no-sandbox'), headed: false, allowedDomains: ['127.0.0.1'] }));
  const srv = http.createServer((q, s) => s.end('<title>FENCE C PROBE</title><h1>FENCE C PROBE</h1>'));
  await new Promise((res) => srv.listen(0, '127.0.0.1', res));
  const url = `http://127.0.0.1:${srv.address().port}/`;
  // The CONFIG cannot be written; the C rung's own `.cwd` record still can —
  // the seam the fast suite plants a directory at, injected here at the writer.
  const injected = (f, o) => { if (f.endsWith('.json')) throw new Error('ENOSPC (injected)'); return BE.writeJsonAtomic(f, o); };
  const envOf = (pairs, tag = true) => {
    const env = { PATH: process.env.PATH, HOME: HOME_G, TMPDIR: TMP_OWN, AGENT_BROWSER_IDLE_TIMEOUT_MS: String(B.DEFAULT_IDLE_TIMEOUT_MS) };
    for (const p of pairs) { const i = p.indexOf('='); env[p.slice(0, i)] = p.slice(i + 1); }
    if (tag && env.AGENT_BROWSER_SESSION) { env.AGENT_BROWSER_SESSION += '-' + TAG; env.AGENT_BROWSER_NAMESPACE += '-' + TAG; }
    return env;
  };
  // async like §ⓔ: the probe page is served by THIS process
  const openWith = async (env) => {
    register(env);   // the run's own session, before the command (r8251 (B)); looked at after it
    const r = await ab(env, ['open', url]);
    await look(env);
    await closeSession(env, `ⓖ's ${register(env).label}`);
    return r.stdout + r.stderr;
  };
  const mkG = (mod, name) => mod.create({ ...socketPlaces(), dataDir: path.join(ROOT, name), homeDir: HOME_G, env: {}, socketDirBase: path.join(HB, 'sb'), writeJson: injected, log: { warn() { }, log() { } } });
  const rg = await mkG(BE, 'data-g').envFor({ browserKey: 'bk-e0e0e0f1', integrationOn: true });
  ok(rg.variant === 'N' && !rg.pairs.some((p) => p.startsWith('AGENT_BROWSER_PROFILE=')), `THE FIX: generated config unwritable + a FENCED config ⇒ variant N, no PROFILE pair (got ${rg.variant})`);
  const g = await openWith(envOf(rg.pairs));
  ok(gateOf(/FENCE C PROBE/.test(g)) && !/not supported with --profile/.test(g), `THE FIX: the fenced session's browser WORKS on rung N — "${g.trim().split('\n').pop().slice(0, 70)}"`);
  // PRE-FIX CONTROL: round 3's resolver — the fence not an input of the C rung
  const pre = mutantBE([['    const fenced = !!fence;', '    const fenced = false;']]);
  if (ok(!pre.err && pre.hits === 1, `PRE-FIX CONTROL is a patched copy of the real module with exactly ONE replacement ${pre.err || ''}`)) {
    const rp = await mkG(pre.mod, 'data-g-pre').envFor({ browserKey: 'bk-e0e0e0f2', integrationOn: true });
    ok(rp.variant === 'C' && verdictOf(rp.pairs.some((p) => p.startsWith('AGENT_BROWSER_PROFILE='))), 'PRE-FIX CONTROL: round 3 lands on C and exports AGENT_BROWSER_PROFILE beside the fence');
    const c = await openWith(envOf(rp.pairs));
    ok(verdictOf(/not supported with --profile/.test(c)), `PRE-FIX CONTROL: …and the CLI refuses the command — "${c.trim().split('\n').pop().slice(0, 100)}"`);
  }
  // BOUND: the bare CLI on the same HOME works (fenced, so the local page is allowed)
  const b = await openWith(envOf([], false));
  ok(verdictOf(/FENCE C PROBE/.test(b)), `BOUND (bare CLI, same HOME): "${b.trim().split('\n').pop().slice(0, 60)}"`);
  srv.close();
}

// ═══ ⓗ A PIN REACHES THE RUNNING BROWSER BY REPLACING IT (r4) ═════════════
// Rounds 1-3 stated, in three source comments, the kb and the route's own
// return value, that a re-point "does NOT reach a browser that is already
// running — it takes effect on the NEXT browser launch". Measured on 0.32.0
// through the shipped resolver, the next COMMAND relaunches chromium onto the
// pinned directory and the live page is gone.
console.log('\nⓗ a mid-task pin: the next command relaunches the browser (r4)');
{
  const HOME_H = path.join(HB, 'p');
  fs.mkdirSync(path.join(HOME_H, '.agent-browser'), { recursive: true });
  fs.writeFileSync(path.join(HOME_H, '.agent-browser', 'config.json'), JSON.stringify({ args: driverArgs('--no-sandbox'), headed: false }));
  const resH = BE.create({ ...socketPlaces(), dataDir: path.join(ROOT, 'data-h'), homeDir: HOME_H, env: {}, socketDirBase: path.join(HB, 'sb'), log: { warn() { }, log() { } } });
  const arm = async (key, pinTo) => {
    const r = await resH.envFor({ browserKey: key, integrationOn: true });
    const env = { PATH: process.env.PATH, HOME: HOME_H, TMPDIR: TMP_OWN };
    for (const p of r.pairs) { const i = p.indexOf('='); env[p.slice(0, i)] = p.slice(i + 1); }
    env.AGENT_BROWSER_SESSION += '-' + TAG; env.AGENT_BROWSER_NAMESPACE += '-' + TAG;
    const opened = await open(env, 'data:text/html,<title>PIN PROBE PAGE</title><h1>PIN PROBE PAGE</h1>');
    // the chromium MAIN process and its dir: the browser the session's SingletonLock names (r8251 (B)) — read off locks
    // only, so nothing reaches the driver between the pin and the next command
    const chromeBefore = chromeOf(env);
    let pr = null, chromeMid = null;
    if (pinTo) { pr = await resH.repointPin(key, pinTo); chromeMid = chromeOf(env); }
    const url = String((await ab(env, ['get', 'url'])).stdout || '').trim();
    const title = String((await ab(env, ['get', 'title'])).stdout || '').trim();
    await look(env);
    const chromeAfter = chromeOf(env);
    await closeSession(env, `ⓗ's ${pinTo ? 'pinned' : 'control'} arm`);
    return { variant: r.variant, opened: String(opened.stdout || ''), chromeBefore, pr, chromeMid, url, title, chromeAfter };
  };
  const ctl = await arm('bk-e0e0e0a1', null);
  ok(ctl.variant === 'D' && gateOf(ctl.chromeBefore) && gateOf(ctl.chromeAfter) && ctl.chromeBefore.pid === ctl.chromeAfter.pid && verdictOf(/PIN PROBE PAGE/.test(ctl.title)),
    `CONTROL (no pin): the next command answers the open page on the SAME chromium (pid ${ctl.chromeBefore && ctl.chromeBefore.pid}, title "${ctl.title}")`);
  const pin = await arm('bk-e0e0e0a2', path.join(HOME_H, '.agent-browser', 'vs-bp-pinned'));
  ok(gateOf(pin.pr) && gateOf(pin.pr.ok) && pin.pr.appliesFrom === B.PIN_APPLIES_FROM, 'the pin applied, and its answer names the measured moment');
  ok(gateOf(pin.chromeMid) && gateOf(pin.chromeBefore) && pin.chromeMid.pid === pin.chromeBefore.pid && pin.chromeMid.dir === pin.chromeBefore.dir,
    `right after the pin, with no command sent, the running chromium is UNTOUCHED (pid ${pin.chromeBefore && pin.chromeBefore.pid}, ephemeral dir)`);
  ok(pin.url === 'about:blank' && pin.title === '', `the NEXT command answers about:blank with an empty title — the open page is GONE (url "${pin.url}", title "${pin.title}")`);
  ok(gateOf(pin.chromeAfter) && gateOf(pin.chromeBefore) && pin.chromeAfter.pid !== pin.chromeBefore.pid && pin.chromeAfter.dir === pin.pr.target,
    `…because the CLI RELAUNCHED chromium (pid ${pin.chromeBefore && pin.chromeBefore.pid} → ${pin.chromeAfter && pin.chromeAfter.pid}) onto the pinned directory`);
  ok(!/next browser launch/.test(String(pin.pr && pin.pr.appliesFrom)), 'the retired sentence ("next browser launch, never a running browser") is not what the route returns');
}

// ═══ ⓘ THE HOME 38/39 PAIR: the socket-root remedy on the real binary (r4) ══
// Our names put the daemon socket at |HOME| + 65 bytes under the CLI's own
// root, against a 103-byte cap: 38 fits, 39 does not — and round 3's
// environment failed EVERY command at 39 where the bare CLI's `default` name
// still worked. The product now sets AGENT_BROWSER_SOCKET_DIR at an owned 0700
// directory when, and only when, that root is over the limit. UNTAGGED names
// (the tag would change the byte count under test); ownership is the driver's
// own answer for the arm's env (`session info --json`: its socket under the
// fixture HOME, under HB — r8251 (B)), and the env carries NO XDG_RUNTIME_DIR
// (a bare ssh login's shape).
console.log('\nⓘ HOME 38 vs 39: the fifth variable launches where round 3 was refused (r4)');
{
  const uid = process.getuid();
  const H38 = path.join(HB, 'a'.repeat(38 - HB.length - 1));
  const H39 = H38 + 'b';
  for (const h of [H38, H39]) { fs.mkdirSync(path.join(h, '.agent-browser'), { recursive: true }); fs.writeFileSync(path.join(h, '.agent-browser', 'config.json'), JSON.stringify({ args: driverArgs('--no-sandbox'), headed: false })); }
  ok(H38.length === 38 && H39.length === 39, `setup: HOME lengths ${H38.length} and ${H39.length}`);
  const base = path.join(HB, 'sb');
  const sdir = path.join(base, `vs-ab-${uid}`);
  const mkR = (home) => BE.create({ ...socketPlaces(), dataDir: path.join(ROOT, 'data-i-' + home.length), homeDir: home, env: {}, socketDirBase: base, log: { warn() { }, log() { } } });
  const envOf = (home, pairs, drop = []) => {
    const env = { PATH: process.env.PATH, HOME: home, AGENT_BROWSER_IDLE_TIMEOUT_MS: String(B.DEFAULT_IDLE_TIMEOUT_MS) };
    for (const p of pairs) { const i = p.indexOf('='); env[p.slice(0, i)] = p.slice(i + 1); }
    for (const k of drop) delete env[k];
    return env;
  };
  // LAW 6 / LAW 4 (the review's must): every arm runs on a temp folder of ⓘ's OWN under HB — the bare arm's config names no
  // profile, so its browser's user-data-dir is the CLI's ephemeral one, made in that folder: under the run's roots, where its
  // SingletonLock names it. TMPDIR is no part of the socket path under test (SOCKET_DIR > $XDG_RUNTIME_DIR/agent-browser >
  // $HOME/.agent-browser): the HOME lengths and the byte counts stay exactly as they were, and still no XDG_RUNTIME_DIR
  const TMP_I = path.join(HB, 'ti'); fs.mkdirSync(TMP_I, { recursive: true, mode: 0o700 });
  const tabList = async (env0) => { const env = { ...env0, TMPDIR: TMP_I }; register(env); const r = await drive('agent-browser', ['tab', 'list'], { env, ms: 90000 }); await look(env); return { status: r.status, out: (r.stdout + r.stderr).trim(), env }; };
  // the driver's own close of an arm's session, with that session's own env — its idle bound too (a client whose bound differs
  // restarts the daemon: src/browser-profiles.js, lane P verify r2 F2)
  const closeAll = (env) => closeSession({ AGENT_BROWSER_IDLE_TIMEOUT_MS: String(B.DEFAULT_IDLE_TIMEOUT_MS), ...env, TMPDIR: TMP_I }, `ⓘ's session on the ${String(env.HOME || '').length}-byte HOME`);
  const r38 = await mkR(H38).envFor({ browserKey: 'bk-e0e0e0b1', integrationOn: true });
  ok(r38.variant === 'D' && !r38.pairs.some((p) => p.startsWith('AGENT_BROWSER_SOCKET_DIR=')), 'a 38-char HOME gets four pairs — the CLI\'s own root fits at exactly 103 bytes');
  const e38 = envOf(H38, r38.pairs);
  const t38 = await tabList(e38);
  ok(t38.status === 0 && verdictOf(/\[t1\]/.test(t38.out)), `HOME 38: \`tab list\` launches and answers (${t38.out.split('\n').pop().slice(0, 50)})`);
  await closeAll(e38);
  const r39 = await mkR(H39).envFor({ browserKey: 'bk-e0e0e0b2', integrationOn: true });
  const p39 = Object.fromEntries(r39.pairs.map((p) => [p.slice(0, p.indexOf('=')), p.slice(p.indexOf('=') + 1)]));
  ok(p39.AGENT_BROWSER_SOCKET_DIR === sdir && gateOf(r39.socket) && r39.socket.bytes === 104, `a 39-char HOME gets the FIFTH pair (the CLI's own root would be ${r39.socket && r39.socket.bytes} bytes)`);
  const e39 = envOf(H39, r39.pairs);
  const t39 = await tabList(e39);
  ok(t39.status === 0 && verdictOf(/\[t1\]/.test(t39.out)), `THE FIX: HOME 39 + AGENT_BROWSER_SOCKET_DIR — \`tab list\` launches and answers (${t39.out.split('\n').pop().slice(0, 50)})`);
  let info = null; try { info = JSON.parse(String((await ab(t39.env, ['session', 'info', '--json'], 30000)).stdout || '')).data; } catch { }
  ok(!!info && info.active === true && verdictOf(String(info.socketDir).startsWith(sdir + '/')), `…and its live daemon's socket really sits under our directory (${info && info.socketDir})`);
  await closeAll(e39);
  const pre = await tabList(envOf(H39, r39.pairs, ['AGENT_BROWSER_SOCKET_DIR']));
  ok(gateOf(/is too long/.test(pre.out)) && verdictOf(/104 bytes \(max 103\)/.test(pre.out)), `PRE-FIX CONTROL: the same session WITHOUT the fifth variable is refused at its first command — "${pre.out.split('\n')[0].slice(0, 90)}" (round 3's regression)`);
  const bare = await tabList({ PATH: process.env.PATH, HOME: H39, AGENT_BROWSER_IDLE_TIMEOUT_MS: String(B.DEFAULT_IDLE_TIMEOUT_MS) });
  ok(bare.status === 0 && verdictOf(/\[t1\]/.test(bare.out)), `BOUND: the bare CLI's \`default\` name still works at 39 (${bare.out.split('\n').pop().slice(0, 50)}) — the shape round 3 regressed from`);
  // …and its browser is NAMED (law 4): the SingletonLock of the CLI's ephemeral dir under ⓘ's own TMPDIR names it — a browser on a
  // folder outside the run's roots would be named by nothing: NOT FORMED, a red
  const bareDirs = [...register(bare.env).dirs].filter((d) => inside(d, TMP_I));
  ok(bareDirs.length > 0, bareDirs.length
    ? `…and the bare arm's browser is NAMED by the SingletonLock of its ephemeral dir under ⓘ's own TMPDIR (${bareDirs.map((d) => path.basename(d)).join(', ')})`
    : `NOT FORMED: the bare arm's browser — no SingletonLock under ⓘ's own TMPDIR (${TMP_I} holds ${subdirs(TMP_I).map((d) => path.basename(d)).join(', ') || 'no folder'}) names it, and a folder outside the run's own is not looked at`);
  await closeAll(bare.env);
}

// ═══ ⓕ THE REMOTE RUNG, DRIVEN THROUGH THE REAL COMPOSITION (r3) ═════════
// A remote session's shell line is `buildRemoteExec(...)`; this leg runs that
// exact line under `sh` with a fixture HOME whose config NAMES a profile — the
// shape on which round 2's three-names-alone remote rung was measured to make
// the SECOND browser fail to launch (chromium's ProcessSingleton). The host
// decides its rung inside the line (`browser:` fragment), so two sessions must
// both launch on two per-key directories; round 2's line (no fragment) is the
// pre-fix control and must reproduce the collision; today's shape (no VibeSpace
// env at all) is the bound that nothing regresses against.
console.log('\nⓕ two remote-shaped sessions on a host whose config names a profile (r3)');
{
  const { buildRemoteExec } = require('../src/remote-shell.js');
  const shq = (x) => `'${String(x).replace(/'/g, `'"'"'`)}'`;
  const HOME_F = path.join(HB, 'f'), PROJ_F = path.join(ROOT, 'proj-f');
  fs.mkdirSync(path.join(HOME_F, '.agent-browser'), { recursive: true }); fs.mkdirSync(PROJ_F, { recursive: true });
  const hostCfg = (o) => fs.writeFileSync(path.join(HOME_F, '.agent-browser', 'config.json'), JSON.stringify({ ...o, args: driverArgs(String(o.args || '').split(',').filter(Boolean)) }));   // B-8695: the driver's line through its ONE builder
  hostCfg({ args: '--no-sandbox', headed: false, profile: path.join(HOME_F, 'shared-profile') });
  const page = (t) => `data:text/html,<title>${t}</title>`;
  const resF = BE.create({ dataDir: path.join(ROOT, 'data-f'), homeDir: HOME_F, socketDirBase: path.join(HB, 'sb'), log: { warn() { }, log() { } } });
  const lineFor = async (key, url, { fragment = true } = {}) => {
    const r = await resF.envFor({ browserKey: key, integrationOn: true, remote: true });
    const pairs = r.pairs.map((p) => (p.startsWith('AGENT_BROWSER_SESSION=') || p.startsWith('AGENT_BROWSER_NAMESPACE=')) ? `${p}-${TAG}` : p);
    return { line: buildRemoteExec({ cwd: PROJ_F, shq, browser: fragment ? r.remotePrelude : '', parts: [...pairs.map(shq), 'agent-browser', shq('open'), shq(url)] }), pairs, variant: r.variant, prelude: r.remotePrelude };
  };
  // 主开发 r8251 (B) 4: the CLI makes a host's ephemeral user-data-dirs in the temp folder — the run hands the lines one of
  // its own, and the no-profile bound below measures whether the driver honoured it (the dirs appear under it)
  const TMP_F = path.join(HB, 'tf'); fs.mkdirSync(TMP_F, { recursive: true, mode: 0o700 });
  // each line's session = the env its agent-browser runs with (the pairs the line exports, over the line's own env):
  // registered before the line runs, looked at after it (the driver's answer for its daemon, the locks for its browser)
  const lineEnv = (pairs) => { const e = { PATH: process.env.PATH, HOME: HOME_F, TMPDIR: TMP_F }; for (const p of pairs) { const i = p.indexOf('='); e[p.slice(0, i)] = p.slice(i + 1); } return e; };
  const runLine = async (line, pairs) => { const own = lineEnv(pairs); register(own); const r = await drive('sh', ['-c', line], { env: { PATH: process.env.PATH, HOME: HOME_F, TMPDIR: TMP_F }, ms: 120000 }); await look(own); return { out: (r.stdout + r.stderr).trim(), status: r.status }; };
  // the driver's own close of a line's session, with the env its agent-browser ran with (the pairs the line exports, over its own env)
  const closeAll = (pairs) => { const env = lineEnv(pairs); return closeSession(env, `ⓕ's session ${env.AGENT_BROWSER_SESSION || env.AGENT_BROWSER_NAMESPACE || '(default)'}`); };
  const KA = 'bk-f0f0f0a1', KB = 'bk-f0f0f0b2';
  const A = await lineFor(KA, page('REMOTE-A')), Bl = await lineFor(KB, page('REMOTE-B'));
  ok(A.variant === 'H' && gateOf(A.prelude.includes('AGENT_BROWSER_PROFILE=')) && verdictOf(/-name 'vs-bk-\*'/.test(A.line)), 'setup: the resolver answered H and the real composition carries the host-decision fragment');
  const OWNEDbefore = new Set(DIRS);
  const ra = await runLine(A.line, A.pairs), rbb = await runLine(Bl.line, Bl.pairs);
  ok(ra.status === 0 && verdictOf(/REMOTE-A/.test(ra.out)), `THE FIX: session A launches (${ra.out.split('\n').pop().slice(0, 80)})`);
  ok(rbb.status === 0 && gateOf(/REMOTE-B/.test(rbb.out)) && !/SingletonLock/.test(rbb.out), `THE FIX: session B launches TOO on the same profile-naming host (${rbb.out.split('\n').pop().slice(0, 80)})`);
  const newDirs = [...DIRS].filter((d) => !OWNEDbefore.has(d));   // the dirs whose SingletonLock first named a browser of these two lines
  const scratch = path.join(HOME_F, '.vibespace', 'browser-profiles');
  ok(newDirs.length === 2 && verdictOf(newDirs.every((d) => d.startsWith(scratch + '/vs-bk-'))),
    `both chromiums resolved a PER-KEY dir under ~/.vibespace/browser-profiles (${newDirs.map((d) => path.basename(d)).join(', ')}) — rung C, decided on the "host"`);
  ok(gateOf(fs.existsSync(path.join(scratch, 'vs-' + KA))) && verdictOf(fs.existsSync(path.join(scratch, 'vs-' + KB))), 'and the CLI created those directories itself (nothing of ours pre-created them)');
  const lockA = path.join(scratch, 'vs-' + KA, 'SingletonLock');
  ok(gateOf(fs.lstatSync(lockA).isSymbolicLink()) && !fs.existsSync(lockA), 'while a browser runs its SingletonLock is a DANGLING symlink — the shape the sweep tests with -L');
  await closeAll(A.pairs); await closeAll(Bl.pairs);
  // PRE-FIX CONTROL — round 2's line: the same composition with no fragment
  const A0 = await lineFor('bk-f0f0f0c3', page('R2-A'), { fragment: false }), B0 = await lineFor('bk-f0f0f0d4', page('R2-B'), { fragment: false });
  ok(!A0.line.includes('AGENT_BROWSER_PROFILE') && verdictOf(A0.line.includes('AGENT_BROWSER_NAMESPACE=')), 'PRE-FIX CONTROL: round 2\'s line — the three names, no host decision');
  const c1 = await runLine(A0.line, A0.pairs), c2 = await runLine(B0.line, B0.pairs);
  ok(c1.status === 0 && verdictOf(/R2-A/.test(c1.out)), `PRE-FIX CONTROL: the first session launches (${c1.out.split('\n').pop().slice(0, 60)})`);
  ok(c2.status !== 0 && verdictOf(/SingletonLock|ProcessSingleton|exited early/.test(c2.out)),
    `PRE-FIX CONTROL: the SECOND fails to launch — ${(c2.out.match(/SingletonLock[^\n]{0,60}|ProcessSingleton[^\n]{0,40}/) || ['<no singleton error>'])[0]}`);
  await closeAll(A0.pairs); await closeAll(B0.pairs);
  // TODAY'S SHAPE — no VibeSpace env at all: both launch in one shared daemon
  const today = (t) => runLine(`cd ${shq(PROJ_F)}; exec env ${shq('AGENT_BROWSER_NAMESPACE=vs-ctl2-' + TAG)} ${shq('AGENT_BROWSER_IDLE_TIMEOUT_MS=' + B.DEFAULT_IDLE_TIMEOUT_MS)} agent-browser open ${shq(page(t))}`,
    ['AGENT_BROWSER_NAMESPACE=vs-ctl2-' + TAG, 'AGENT_BROWSER_IDLE_TIMEOUT_MS=' + B.DEFAULT_IDLE_TIMEOUT_MS]);
  const t1 = await today('TODAY-1'), t2 = await today('TODAY-2');
  ok(t1.status === 0 && t2.status === 0, 'BOUND (today): with no per-session names both invocations succeed — the shared daemon, the shape round 2 regressed from');
  await closeAll(['AGENT_BROWSER_NAMESPACE=vs-ctl2-' + TAG, 'AGENT_BROWSER_IDLE_TIMEOUT_MS=' + B.DEFAULT_IDLE_TIMEOUT_MS]);   // the session's own env, its idle bound too (a client whose bound differs restarts the daemon)
  // BOUND — a host that names NO profile: the fragment exports nothing, both launch ephemeral
  hostCfg({ args: '--no-sandbox', headed: false });
  const N1 = await lineFor('bk-f0f0f0e5', page('NOPROF-1')), N2 = await lineFor('bk-f0f0f0e6', page('NOPROF-2'));
  const ownedN = new Set(DIRS);
  const n1 = await runLine(N1.line, N1.pairs), n2 = await runLine(N2.line, N2.pairs);
  const ephemeral = [...DIRS].filter((d) => !ownedN.has(d));
  ok(n1.status === 0 && n2.status === 0, `BOUND (no profile named): both browsers launch (${n1.out.split('\n').pop().slice(0, 40)} · ${n2.out.split('\n').pop().slice(0, 40)})`);
  // the dirs are seen only where the run may look: under the TMPDIR it handed the CLI, or a per-key folder under the fixture HOME
  // (the regression this bound guards) — the parent's ONE assert, unconditional (主开发 r8629): dirs the run cannot see are NOT
  // FORMED, a red, never a skip
  const inTmp = ephemeral.filter((d) => inside(d, TMP_F));
  ok(ephemeral.length === 2 && verdictOf(ephemeral.every((d) => !d.startsWith(scratch))), ephemeral.length
    ? `BOUND (no profile named): the fragment exports nothing and both browsers launch on the CLI's own ephemeral dirs (${ephemeral.length}, ${inTmp.length} of them under the TMPDIR the run handed it: ${ephemeral.map((d) => path.relative(HB, d).slice(0, 32)).join(', ')})`
    : `NOT FORMED: BOUND (no profile named) — «two ephemeral dirs» and «neither under ~/.vibespace/browser-profiles»: no SingletonLock under the TMPDIR the run handed the driver (${TMP_F} holds ${subdirs(TMP_F).map((d) => path.basename(d)).join(', ') || 'no folder'}) or a per-key folder names a browser of these two lines — a folder outside the run's own is not looked at`);
  await closeAll(N1.pairs); await closeAll(N2.pairs);
}

// ═══ ⓓ THE SUITE REAPS WHAT IT STARTED (r2) ════════════════════════════════
// Round 1's closing line CLAIMED this and could not check it: ownership matched
// a cmdline, and a daemon's cmdline is the bare binary path. This leg asserts
// the CONSEQUENCE, with the retired rule beside it as a live control — so the
// day the cmdline test alone would suffice, the positive control goes red and
// says so rather than quietly passing. (r8251 (B): the processes are the ones the
// run's own records name — never a walk; the control reads each named daemon's own cmdline; the idle bound is seen on a
// daemon's own end — r8629.)
console.log('\nⓓ ownership: this suite reaps every process it started');
{
  // THE IDLE BOUND, SEEN ON A DAEMON's OWN END (the review's flag on ⓓ; 主开发 r8629 — the environment of no process is read, a named
  // one's neither): a daemon the driver names for a session the run hands a SHORT bound, then left alone — no command, no signal —
  // ENDS BY ITSELF, seen by its identity alone. With the assert below it (every daemon the driver named was named for an environment
  // handing it a positive bound: the variable this one honoured), a missed reap expires instead of living for ever.
  const HOME_Q = path.join(HB, 'q');
  fs.mkdirSync(path.join(HOME_Q, '.agent-browser'), { recursive: true });
  fs.writeFileSync(path.join(HOME_Q, '.agent-browser', 'config.json'), JSON.stringify({ args: driverArgs('--no-sandbox'), headed: false }));
  const IDLE_Q = 5000;
  const envQ = { PATH: process.env.PATH, HOME: HOME_Q, TMPDIR: TMP_OWN, ...LANG_SET, AGENT_BROWSER_SESSION: `vs-idle-${TAG}`, AGENT_BROWSER_NAMESPACE: `vs-idle-${TAG}`, AGENT_BROWSER_IDLE_TIMEOUT_MS: String(IDLE_Q) };
  const oq = await open(envQ, page(`IDLE${TAG}`));
  const dq = register(envQ).daemon, t0 = Date.now();
  const stood = !!dq && PI.aliveIdentity(dq) === true;
  let endedMs = null;
  while (stood && Date.now() - t0 < IDLE_Q + 30000) { await sleep(250); if (PI.aliveIdentity(dq) === false) { endedMs = Date.now() - t0; break; } }
  if (ok(oq.status === 0 && stood, oq.status === 0 && stood
    ? `setup: the idle probe's daemon is named by the driver's own answer (pid ${dq.pid}) and stands after its last command`
    : `NOT FORMED: the idle probe — ${oq.status !== 0 ? `its open exited ${oq.status} (${String(oq.stderr || '').trim().split('\n').pop().slice(0, 120)})` : 'the driver named no standing daemon for it'}: the bound cannot be seen`)) {
    ok(endedMs !== null && endedMs >= IDLE_Q / 2,
      `THE BOUND IS THE DAEMON's OWN: handed AGENT_BROWSER_IDLE_TIMEOUT_MS=${IDLE_Q} and left alone, the daemon ENDED BY ITSELF ${endedMs === null ? `— NOT within ${(IDLE_Q + 30000) / 1000} s` : `${(endedMs / 1000).toFixed(1)} s after its last command`} (its identity read; nothing signalled, nothing asked)`);
  }

  await lookAll();   // every session the run handed the driver: the daemon the driver names now, every lock under the run's folders
  const before = [...NAMED.values()].filter(alive);
  ok(before.length > 0, `POSITIVE CONTROL: ${before.length} process(es) the run's records name are alive to reap (a zero here would make the assert below vacuous)`);
  // NEGATIVE CONTROL (r8251 (B) 3; the parent's «of ours, the ones INVISIBLE to the cmdline rule», over the NAMED daemons — r8629):
  // every daemon the driver names that still stands has its own cmdline read, between two checks of its identity; round 1's rule is
  // blind to each whose line is the bare binary
  const daemonsUp = before.filter((r) => r.as === 'daemon');
  const blind = [];
  for (const r of daemonsUp) {
    let cl = null; try { cl = fs.readFileSync(`/proc/${r.id.pid}/cmdline`, 'utf8').split('\0').join(' ').trim(); } catch { cl = null; }
    if (cl !== null && alive(r) && !cmdlineOurs(cl)) blind.push({ r, cl });
  }
  ok(blind.length > 0,
    `NEGATIVE CONTROL: ${blind.length} of the ${daemonsUp.length} standing daemon(s) the driver itself names are INVISIBLE to round 1's cmdline-only rule — `
    + `${blind.length ? `e.g. pid ${blind[0].r.id.pid} (${blind[0].r.by}), whose cmdline is "${blind[0].cl.slice(-46)}"` : 'none'}: their names live only in the environment the run handed them`);
  // Every daemon we start carries a bound — read off the environment each daemon was NAMED for, and every environment the run handed
  // the driver (r8251 (B) 3: no process's environment is read); the probe above shows the bound is the daemon's own
  const daemonsNamed = [...NAMED.values()].filter((r) => r.as === 'daemon');
  const unbound = daemonsNamed.filter((r) => !(Number(r.idle) > 0));
  ok(daemonsNamed.length > 0 && unbound.length === 0,
    `every daemon the driver named (${daemonsNamed.length}) was named for an environment handing it a POSITIVE AGENT_BROWSER_IDLE_TIMEOUT_MS (${unbound.length} without one${unbound.length ? ': ' + unbound.map((r) => `pid ${r.id.pid} (${r.by})`).join(', ') : ''})`);
  const handed = [...SESSIONS.values()].flatMap((s) => s.envs.map((e) => ({ s, e })));
  const noBound = handed.filter(({ e }) => !(Number(e.AGENT_BROWSER_IDLE_TIMEOUT_MS) > 0));
  ok(handed.length > 0 && noBound.length === 0,
    `every environment this suite handed the driver (${handed.length}, ${SESSIONS.size} sessions) carries a POSITIVE AGENT_BROWSER_IDLE_TIMEOUT_MS (${noBound.length} without one`
    + `${noBound.length ? ': ' + noBound.map(({ s }) => s.label).join(', ') : ''}) — a missed reap expires instead of living for ever`);

  const nsBefore = strayNamespaceDirs();
  ok(nsBefore.length > 0, `POSITIVE CONTROL: ${nsBefore.length} socket-dir entr(ies) of ours exist to sweep, ${nsBefore.filter((f) => f.includes('/namespaces/')).length} of them under namespaces/ (round 1 read only the top level)`);

  const end = await endRun();
  let left = [];
  for (let i = 0; i < 6; i++) { await sleep(500); left = [...NAMED.values()].filter(standing); if (!left.length) break; }
  ok(left.length === 0,
    `after the end, NO process a record of the run named survives — the daemons the driver named, the browsers their locks named, the processes a browser listed, ⓒ's wrappers, their children and dtach masters, the run's own spawns (${end.n} standing at the end's start: ${end.closed} session(s) closed by the driver's own close, ${end.signalled} signal(s) after it${left.length ? '; survivors ' + left.map((r) => `${r.id.pid} (${r.as}, named by ${r.by})`).join(', ') : ''})`);
  const nsLeft = strayNamespaceDirs();
  ok(nsLeft.length === 0, `and no socket-dir entry of ours survives either (${nsLeft.length ? nsLeft.join(', ') : 'none'})`);
}


// ── ⓙ THE TREE IS NEVER WRITTEN (B-0220 generalized, batch r1) ──
// Measured HERE, while every patched copy this run made still exists (the exit
// handlers remove them — a census taken after exit passes on the pre-fix
// placement too). The copies used to be SIBLINGS inside src/ (gitignored, so
// a plain `git status` never saw them) and any suite scanning src/ beside this
// one counted them as product code; they are written to this process's scratch
// dir now (scripts/mutant-copy.mjs).
console.log('\nⓙ the patched copies never touch the tree');
for (const r of copiesCensus(MUTBR.files, MUTBR.dir, REPO_DIR, { minCopies: 2 })) ok(verdictOf(r.pass), 'ⓙ ' + r.name + (r.pass ? '' : ' — ' + r.detail));

// ── THE END LINE (主开发 r8251 (B) 8; the review's should on law 4): how many processes a record of the run named — the daemons the
// driver named, the browsers their SingletonLocks named, the processes a browser listed of itself, ⓒ's wrappers, their children and
// their dtach masters, the run's own spawns — and how many still answer with the same start after the end (the driver's own close
// first, then the signals): any is the suite's own red, each listed with the record that named it. N above nought is the line's own
// positive control; a live browser whose own list could not be read is NOT FORMED (what it started is named by nothing). On every
// other road (the exit, the watchdog, a signal) the end at exit says the same line.
const fin = await endRun();
let standingAfter = [];
for (let i = 0; i < 12; i++) { standingAfter = [...NAMED.values()].filter(standing); if (!standingAfter.length) break; await sleep(250); }
console.log(`\n  · reaped ${fin.n} further process(es) this suite named (${fin.closed} session(s) by the driver's own close, ${fin.signalled} signal(s) after it)`);
console.log(`  · the run named ${NAMED.size}; standing after its end: ${standingAfter.length}`);
END_SAID = true;
const byRecord = [...NAMED.values()].filter((r) => r.as !== 'spawn');   // the second fence read's should on line 1322: the run's own client spawns prove nothing here
ok(byRecord.length > 0, `POSITIVE CONTROL of the end line: ${byRecord.length} of the ${NAMED.size} process(es) the run named were named by a RECORD (daemons, browsers, listed processes, ⓒ's), not by a spawn's handle — a nought would make «standing after its end: 0» say nothing`);
ok(UNLISTED.size === 0, UNLISTED.size
  ? `NOT FORMED: ${UNLISTED.size} live browser(s) did not list their own processes when asked, so what each started is named by nothing — ${[...UNLISTED.values()].slice(0, 4).join(' · ').slice(0, 600)}`
  : 'every live browser the run named listed its own processes before it went (what each started was named)');
ok(standingAfter.length === 0, `nothing the run named stands after its end${standingAfter.length ? ' — ' + standingAfter.map((r) => `pid ${r.id.pid} (${r.as}, named by ${r.by})`).join('; ') : ''}`);
WATCHDOG.clear();   // the second fence read's should on line 1298: the suite's own clock stays armed over the final end
done();
