// THE SUITES' ONE HUB BOOT (P0 of the client/server separation, 2026-11-17). Every suite that runs a hub starts it, reads
// its output and stops it HERE — so when the hub becomes several processes, this file changes, not two hundred suites.
// NOT a test-*.mjs on purpose (like scratch.mjs: the tier census would demand a tier). Its legs: scripts/test-hub-boot.mjs.
//
//   mintRoot(name) → root
//     A FRESH directory the helper creates itself (mkdtemp `/tmp/vs-<name>-h??????`), stamped with this run's record (the
//     gate's reaper reads the owner as alive). A hub runs ONLY in a root minted here, by this process: a root handed in by a
//     caller is refused unless the helper made it, so no run names another run's root. Refused BY NAME, the most precise name
//     first: a root that IS the filesystem root, a home, a network mount (the workspace mount), this checkout, the folder
//     holding this checkout (the lanes folder) or the temp folder; one that HOLDS any of them; one INSIDE a home, a network
//     mount or this checkout. A root inside the temp folder is the point (every mint is one), and a root inside the folder
//     holding the checkout is not refused either — the gate's own isolated worktree lives directly under the temp folder, so
//     that folder IS the temp folder there. A mount table that cannot be read refuses the mint (never «no mounts»).
//     The first mint ARMS, once: the exit event, and SIGTERM / SIGINT / SIGHUP — each runs the same end the exit runs (every
//     'exit' listener), then removes that signal's listeners and RAISES the same signal on its own process, so the suite still
//     DIES BY THE SIGNAL and its parent reads it (ci.mjs killedFromOutside tells «killed from outside» from a red by the signal,
//     never the code) — a suite ended by a signal leaves nothing; no suite carries a signal line of its own.
//   startHub({ root, tree, port, env, nodeArgs, args, log, keepLog }) → hub
//     spawns `node [...nodeArgs] server.js [...args]` in `tree` (inside `root`) with the suite's env + PORT. The env MUST carry a
//     HOME in the root (the hub's children are ended by it), and a device daemon root (VIBESPACE_DEVICE_ROOT /
//     VIBESPACE_AGENTD_ROOT), when given, must lie in the root too (resolved: a link out is refused), and the env must carry the per-run singleton-Desktop names (scratch.mjs vncEnv — test-architecture
//     §57's law, kept at the one boot site). The hub's stdout and stderr go to ONE file, `<root>/<log>.log` (default `hub`;
//     two hubs running at once in one root name two logs; `keepLog` = a path OUTSIDE the root the log is APPENDED to at the
//     end, before the root goes — a suite's kept artifact, on every road); its pid and start time are recorded at the spawn. Nothing is
//     stopped or cleaned at a start. Hubs that must outlive each other's stop take a root each.
//   hub.ready({ ms, path }) → true | false — waits (bounded, never throws) until GET <path> (default /api/home) answers.
//   hub.log() → what THIS start wrote to the log so far · hub.waitForLog(re, ms) → the first matching line | null
//   hub.stop({ signal, hubOnly, graceMs }) → { signalled: [{pid, via}], left: [{pid, why}] } — ends the hub and EVERYTHING IT STARTED
//     (r7620 (6): the hard signal, named or by default, is GRACED — SIGTERM first, up to graceMs; a suite that must stage a TRUE
//     crash asks graceMs: 0),
//     BY IDENTITY, never by a name, a pattern, a parent id or a working directory (the kill law):
//     ① the hub: the pid AND start time recorded at its spawn, re-read just before the signal;
//     ② (unless hubOnly — a restart leg whose sessions must outlive the hub) every process whose READABLE environ carries a
//        value the helper handed out and startHub checked: the HOME inside the root, or the daemon root inside the root (in
//        that order; both judged on resolved paths — a link out of the root is not inside, a link into it makes no insider).
//        A process whose cwd or argv alone lies in the root (a person's shell that cd'd in to watch the log, a suite's own
//        Chrome) is SAID on stderr and left alone. The start time is read before AND after that judgement (it belongs to one
//        process), and again just before the signal: one that changed is left alone and SAID. Passes repeat (≤ 3) until one
//        lists nothing new — a process forked between a list and its signal is caught by the next.
//     Before ANY read that can wait on a process (its environ, cwd, argv), the cheap facts come first: its owner (another user's
//     process is never read) and its state from the stat file — of the leader AND of every thread (/proc/<pid>/task/<tid>/stat, which
//     never blocks): a process with any thread in an uninterruptible wait (state D, e.g. wedged on a network mount) holds the lock an
//     environ read waits on, so it is NOT read: the passes go on, STUCK_WAIT_MS in all, until it waits no more and is judged like any other; still D then, SAID and left.
//   At exit (and after an armed signal): in every minted root, each hub, everything rooted; then ONE mount check — a mount point
//     inside the root, or a mount table that cannot be read, stops BOTH removals and is said — then every git worktree directly in
//     it (removed THROUGH GIT, with a scrubbed env), then the root. Synchronous end: it runs inside an 'exit' handler.
//
// THE RULES FOR EVERY SUITE ON THE HELPER (主开发, 2026-11-17 05:48Z; also in docs/kb-file-structure.md):
//   1. ONE root per suite, minted before anything of the suite exists; ONE git worktree per root (its removal can outlast the gate's
//      ten seconds between terminate and kill, and a removal cut short leaves a record in the real repository).
//   2. Everything the suite wants ended inherits the HOME or the daemon root startHub checked. A process started with a scrubbed
//      env (no such HOME) is only near — said and left — and the suite ends it itself, by its pid and start time. A CHILD SUITE (a
//      suite this suite runs, with its own mints) carries a HOME OUTSIDE its parent's root: its own end is its own.
//   3. No signal line of a suite's own after its first mint: work that must happen at a signal is registered BEFORE the mint and
//      is synchronous (the helper's listener ends the process in the middle of the emit). An 'exit' listener registered before
//      the mint is WRAPPED at the mint: if it throws, the throw is said and the helper's end still runs.
//   4. A suite that mounts anything under its root unmounts it itself (the end never removes over a mount).
//   5. No pattern, parent-id, group or pid-zero kill, anywhere.
//   6. Every wait is a bounded poll on a named effect.
//   7. Two hubs that must outlive each other's stop take a root each.
//   8. The env handed to startHub starts from strippedEnv() — no inherited daemon root, no vendor keys, no caller conversation
//      names (src/conversation-env.js; scratch.mjs removed them at import already — B-ba47's follow-up).
//   9. A browser or ANY other process a suite starts itself carries a HOME inside the root (主开发 10:04Z): the helper then ends it
//      by its environ and start time BEFORE the root is removed. At an exit the helper's end runs FIRST (it was registered at the
//      mint) and the suite's own kill by its handle runs after it (a no-op by then); a suite on the helper calls no rooted end of
//      its own and imports none (scratch.mjs endRootedProcesses / endDaemonsOf / endDaemonsAndWait) — the helper IS the rooted end.
//   THE ENDS REFUSE A ROOT THE HELPER DID NOT MINT: endRooted, endHub and finishRoot judge their root first — it must pass the
//   start's own refusals AND have the minted shape directly under the scratch root (/tmp/vs-<name>-h??????, a child suite's
//   reported root included); anything else (the scratch area itself, a home, an undefined joined into a path) is refused BY NAME
//   before a single read or signal.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { stampScratchRun } from './scratch-run.mjs';
import { withoutVendorKeys, daemonNamed, insideRoot as insideRootOf, cwdTarget, birthRecordsUnder } from './scratch.mjs';   // r8010: the ONE tie rule lives in scratch.mjs, beside daemonNamed; r8020 (1): the agent's birth records, read by the same rule
import { driverEnv, SESSION_NAMES } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r9627 / r9629, lane bl-ci): THE ONE SCRUB at the shared starter
import { runSocketBaseOrRefuse, SOCKET_BASE_ENV } from './lib/keeper-record-ends.mjs';   // 主开发 r9818: the run's own short socket folder
import { signalRoad, graceOnRoad } from './lib/ends-by-identity.mjs';   // r7620 (5): ONE deadline on a signal's road, shared by every graced end
const require = createRequire(import.meta.url);
const { FIXTURE_CWD_PREFIX, TMP_ROOTS } = require('../src/fixture-guard.js');
const { withoutConversationNames } = require('../src/conversation-env.js');

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** src/agentd/agentd.js ROOT: VIBESPACE_DEVICE_ROOT, else VIBESPACE_AGENTD_ROOT (scratch.mjs DAEMON_ROOT_ENV). */
export const DAEMON_ROOT_ENV = Object.freeze(['VIBESPACE_DEVICE_ROOT', 'VIBESPACE_AGENTD_ROOT']);
/** A network or FUSE file system — the workspace mount's kind (a bindfs view over an NFS share on a dev box). */
const NETWORK_FS = /^(?:nfs4?|cifs|smb3?|9p|ceph|glusterfs|fuse\..+)$/;

/** A path RESOLVED: its realpath, or — when it does not exist (yet, or any more) — its deepest existing ancestor's realpath with the
 *  rest appended, so a missing name under a link out of the root still resolves outside it. */
const real = (p) => { const r = path.resolve(String(p)); try { return fs.realpathSync(r); } catch { const d = path.dirname(r); return d === r ? r : path.join(real(d), path.basename(r)); } };
const isIn = (p, dir) => p === dir || p.startsWith(dir === '/' ? '/' : dir + '/');

/** The mount table's rows (/proc/self/mountinfo: field 5 = the mount point, already canonical — never resolved, a stale network
 *  mount would hang a stat; the fstype after « - »), or null when the table cannot be read. */
function mountRows(mountinfo = '/proc/self/mountinfo') {
  let t; try { t = fs.readFileSync(mountinfo, 'utf8'); } catch { return null; }
  const out = [];
  for (const line of t.split('\n')) {
    const [pre, post] = line.split(' - ');
    if (!post) continue;
    const mp = (pre.split(' ')[4] || '').replace(/\\([0-7]{3})/g, (_, o) => String.fromCharCode(parseInt(o, 8)));
    if (mp) out.push({ mp, fstype: post.split(' ')[0] });
  }
  return out;
}
/** The network / FUSE mount points of this machine — null when the mount table cannot be read. */
export function networkMounts(mountinfo) { const rows = mountRows(mountinfo); return rows && rows.filter((x) => NETWORK_FS.test(x.fstype)).map((x) => x.mp); }
/** Every mount point lying inside `dir` — null when the mount table cannot be read. */
export function mountsInside(dir, mountinfo) { const rows = mountRows(mountinfo); return rows && rows.map((x) => x.mp).filter((mp) => mp !== dir && isIn(mp, dir)); }

export const UNJUDGEABLE = 'a root the helper cannot judge: the mount table cannot be read';
/** WHY a root is refused by name, or null. Three rounds, the most precise name first: a root that IS the filesystem root, a home,
 *  a network mount, this checkout, the folder holding it or the temp folder; then one that HOLDS any of them; then one INSIDE a
 *  home, a network mount or this checkout (never «inside» the checkout's parent, never «inside» the temp folder). Homes and mount
 *  points are compared as written (never resolved); the root itself is resolved. */
export function refusalOf(root, { homes = null, mounts = null, checkout = REPO, temps = null, mountinfo } = {}) {
  const p = real(String(root || '/'));
  const M = mounts ?? networkMounts(mountinfo);
  if (!M) return UNJUDGEABLE;
  const C = real(checkout);
  const T = (temps ?? [os.tmpdir(), ...TMP_ROOTS]).map(real);
  // the filesystem root and a temp root are never a home (a HOME=/ or HOME=/tmp would otherwise refuse every mint)
  const H = (homes ?? [os.homedir(), process.env.HOME, '/root']).filter(Boolean).map((h) => path.resolve(h)).filter((h) => h !== '/' && !T.includes(h));
  const named = [
    ['the filesystem root', ['/']],
    ['a home', H],
    ['a network mount (the workspace mount)', M],
    ['this checkout', [C]],
    ['the folder holding this checkout (the lanes folder)', [path.dirname(C)]],
    ['the temp folder itself', T],
  ];
  const at = (why, x) => (x === '/' ? why : `${why} at ${x}`);   // the refusal names the entry that matched
  for (const [why, xs] of named) { const x = xs.find((v) => v === p); if (x !== undefined) return at(why, x); }
  for (const [why, xs] of named) { const x = xs.find((v) => isIn(v, p)); if (x !== undefined) return at(`a folder holding ${why.replace(/ itself$/, '')}`, x); }
  for (const [why, xs] of named.slice(1, 4)) { const x = xs.find((v) => isIn(p, v)); if (x !== undefined) return at(`inside ${why}`, x); }
  return null;
}

/** The env a suite hands its hub, stripped of what it must never inherit: the vendor keys (scratch.mjs withoutVendorKeys), a
 *  daemon root an enclosing run set (rule 8), and a caller conversation's names (src/conversation-env.js — B-ba47's follow-up),
 *  the process marks too: the suite's own process keeps them (scratch.mjs), a hub under test never inherits them (主开发 r863). */
export function strippedEnv(env = process.env) {
  const out = withoutConversationNames(withoutVendorKeys(env), { floorToo: true }).env;   // a mark's names AND the floor, the marks too
  for (const k of DAEMON_ROOT_ENV) delete out[k];
  return out;
}

/** THE MINTED SHAPE: /tmp/vs-<name>-h?????? directly under the scratch root (mkdtemp's six characters). */
const MINTED_SHAPE = new RegExp(`^${TMP_ROOTS[0].replace(/[/.]/g, '\\$&')}/${FIXTURE_CWD_PREFIX}[a-z0-9][a-z0-9-]{0,39}-h[A-Za-z0-9]{6}$`);
/** An end's root, judged before any read or signal: the start's own refusals, and the minted shape. → the resolved root, or a throw. */
function endsRoot(root, end) {
  const why = refusalOf(root);
  if (why) throw new Error(`hub-boot: ${end} refuses root ${JSON.stringify(root)} — it is ${why}`);
  const r = real(String(root || ''));
  if (!MINTED_SHAPE.test(r)) throw new Error(`hub-boot: ${end} refuses root ${JSON.stringify(root)} — it is no root the helper mints (${TMP_ROOTS[0]}/${FIXTURE_CWD_PREFIX}<name>-h??????)`);
  return r;
}

const MINTED = new Map();   // resolved root → { hubs: [] } — this process's mints only
let armed = false;
const SIGNALS = ['SIGTERM', 'SIGINT', 'SIGHUP'];
const OWN = {};   // the helper's own listener per signal — the only one it ever removes
let bySignal = false;   // the end runs on a signal's road: the gate's TERM → KILL window is ten seconds
let budgetEnd = 0;      // …and the WHOLE end shares ONE five-second budget on that road

/** A fresh root for one suite's hub(s): `/tmp/vs-<name>-h??????`, created here (mkdtemp), stamped with this run's record. The
 *  first mint arms the end: the exit event, and each of SIGTERM / SIGINT / SIGHUP — the same end, then the same signal raised on
 *  this process so it dies by it (endBySignal). */
export function mintRoot(name) {
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(String(name))) throw new Error(`hub-boot: mintRoot(): bad name ${JSON.stringify(name)}`);
  const root = real(fs.mkdtempSync(path.join(TMP_ROOTS[0], `${FIXTURE_CWD_PREFIX}${name}-h`)));
  const why = refusalOf(root);
  if (why) { fs.rmdirSync(root); throw new Error(`hub-boot: the minted root ${root} is ${why} — refused`); }
  stampScratchRun(root);
  MINTED.set(root, { hubs: [], since: bootTicks() - 2 });   // processes started before the mint cannot carry this root (rule 1)
  if (!armed) {
    armed = true;
    // the 'exit' listeners registered BEFORE the mint run before the helper's end: wrap each, so one that throws is SAID and the
    // emit goes on to the end (rule 3)
    for (const l of process.rawListeners('exit')) {
      process.removeListener('exit', l);
      process.on('exit', (...a) => { try { l(...a); } catch (e) { say(`a suite 'exit' listener threw (${e && e.message}) — the helper's end runs anyway`); } });
    }
    process.on('exit', endAll);
    for (const sig of SIGNALS) { OWN[sig] = () => endBySignal(sig); process.on(sig, OWN[sig]); }
  }
  return root;
}

/** An armed signal: the same end the exit runs (every 'exit' listener — this helper's end among them — and the end once more, so
 *  a suite listener that throws first cannot skip it), then the helper's own listener removed and the SAME signal raised on this
 *  process, so it dies by it and its parent reads the signal (a suite's own listener left in place answers it instead: the code). */
function endBySignal(sig) {
  const code = 128 + os.constants.signals[sig];
  process.exitCode = code; bySignal = true; budgetEnd = signalRoad(5000);   // r7620 (5): the road's one deadline (the lib's: endIdsGraced and scratch's rooted end read it too)
  try { process.emit('exit', code); } catch { /* a suite's 'exit' listener threw — the end still runs, below */ }
  try { endAll(); } catch { /* idempotent: a no-op when the emit already ran it */ }
  process.removeListener(sig, OWN[sig]);   // only the helper's own listener (a suite's, registered before the mint, stays)
  process.kill(process.pid, sig);
  process.exit(code);   // only when the signal did not end the process (its disposition was not the default)
}

/** The minted root `root` names (resolved), or a throw that names why it is refused. */
function ownRoot(root) {
  const why = refusalOf(root);
  if (why) throw new Error(`hub-boot: refusing root ${JSON.stringify(root)} — it is ${why}`);
  const r = real(String(root || ''));
  if (!MINTED.has(r)) throw new Error(`hub-boot: refusing root ${JSON.stringify(root)} — the helper did not mint it (mintRoot), so it may be another run's`);
  return r;
}

/** A /proc pid's state (field 3) and start time (clock ticks since boot, field 22) from its stat file — null when gone. */
function statFields(pid, procRoot = '/proc') {
  try { const st = fs.readFileSync(`${procRoot}/${pid}/stat`, 'latin1'); const f = st.slice(st.lastIndexOf(')') + 2).split(' '); return { state: f[0], ppid: Number(f[1]) || 0, starttime: Number(f[19]) }; } catch { return null; }
}
/** Any thread of `pid` in an uninterruptible wait (state D) — its task/<tid>/stat files, which never block. */
function anyThreadStuck(pid, procRoot = '/proc') {
  let tids = []; try { tids = fs.readdirSync(`${procRoot}/${pid}/task`); } catch { return false; }
  for (const tid of tids) { const f = statFields(`${pid}/task/${tid}`, procRoot); if (f && f.state === 'D') return true; }
  return false;
}
/** A /proc pid's start time — null when it is gone or unreadable. */
export function starttimeOf(pid, procRoot = '/proc') { const f = statFields(pid, procRoot); return f ? f.starttime : null; }
/** Now, in the stat file's clock: ticks (USER_HZ = 100) since boot — a process's start time compares to it. 0 when unreadable. */
const bootTicks = () => { try { return Math.floor(Number(fs.readFileSync('/proc/uptime', 'utf8').split(' ')[0]) * 100); } catch { return 0; } };
const commOf = (pid, procRoot) => { try { return fs.readFileSync(`${procRoot}/${pid}/comm`, 'utf8').trim(); } catch { return '?'; } };

/** Inside `r` on RESOLVED paths: the value as written AND what it resolves to both lie in `r` — a link out of the root is not
 *  inside, a link into it does not make an outsider an insider; a missing name is resolved through its existing ancestors. (The
 *  resolution runs only for a value already written inside the root — never a stat of an outside path.) */
const insideRoot = (v, r) => insideRootOf(v, r);   // r8010: by path segments, through no link — the ONE rule (scratch.mjs insideRoot), shared with scratch.mjs

/** THE ROOTED JUDGEMENT of one pid → { via: 'home' | 'daemon-root' | null, near: 'cwd' | 'argv' | null }. SELECTED (via) only by
 *  its READABLE environ: the HOME inside the root, else a daemon root inside the root — values the helper handed out. A cwd or an
 *  argv path in the root alone is `near`: said, never signalled. */
export function rootedVia(pid, r, procRoot = '/proc') {
  let env = null; try { env = fs.readFileSync(`${procRoot}/${pid}/environ`, 'utf8').split('\0'); } catch { /* not ours to read, or gone */ }
  const val = (k) => { const kv = env && env.find((x) => x.startsWith(k + '=')); return kv ? kv.slice(k.length + 1) : null; };
  if (env) {
    if (insideRoot(val('HOME'), r)) return { via: 'home', near: null };
    for (const k of DAEMON_ROOT_ENV) if (insideRoot(val(k), r)) return { via: 'daemon-root', near: null };
  }
  try { if (insideRoot(fs.readlinkSync(`${procRoot}/${pid}/cwd`).replace(/ \(deleted\)$/, ''), r)) return { via: null, near: 'cwd' }; } catch { /* unreadable */ }
  try {
    const toks = fs.readFileSync(`${procRoot}/${pid}/cmdline`, 'utf8').split('\0');
    if (toks.some((t) => insideRoot(t, r) || (t.includes('=') && insideRoot(t.slice(t.indexOf('=') + 1), r)))) return { via: null, near: 'argv' };
  } catch { /* gone */ }
  return { via: null, near: null };
}

/** r7706: THE HUB's KIN, recorded WHILE IT LIVES — its end (and a hub-only restart) orphans its detached children (their parent becomes
 *  1 or the session's reaper), so a lineage read after it finds nothing. Before the hub is signalled, every process born since the root
 *  whose parents lead to the hub (or to this process, or to one recorded) is recorded by its identity (pid:start): stat files only,
 *  nothing opened. A later listing counts a recorded identity as this run's. resolved root → Set('pid:starttime'). Exported for the
 *  legs (a stand-in table; it signals nothing). */
const KIN = new Map();
export function recordKin(r, hubPid, procRoot = '/proc') {
  const since = procRoot === '/proc' ? (MINTED.get(r)?.since || selfSince()) : 0;
  if (since == null) return;   // r7906: this run's start not read — nothing recorded
  let pids = []; try { pids = fs.readdirSync(procRoot).filter((d) => /^\d+$/.test(d)).map(Number); } catch { return; }
  const born = new Map();
  for (const p of pids) { const f = statFields(p, procRoot); if (f && f.starttime >= since) born.set(p, f); }
  const kin = KIN.get(r) || new Set(); KIN.set(r, kin);
  const kinPids = new Set([...kin].map((k) => Number(k.split(':')[0])));
  const leads = (q0) => { for (let q = q0, k = 0; q > 1 && k < 64; k++) { if (q === hubPid || q === process.pid || kinPids.has(q)) return true; const b = born.get(q); if (!b) return false; q = b.ppid; } return false; };
  for (const [p, f] of [...born].sort((a, b) => a[1].starttime - b[1].starttime)) if (p !== hubPid && leads(f.ppid)) { kin.add(`${p}:${f.starttime}`); kinPids.add(p); }
}
/** r7706: is `pid` NEAR the root — its cwd or an argv path in it (the facts the judgement says as «near»)? → 'cwd' | 'argv' | null.
 *  No environ read. */
function nearOf(pid, r, procRoot = '/proc') {
  try { if (insideRoot(cwdTarget(fs.readlinkSync(`${procRoot}/${pid}/cwd`)), r)) return 'cwd'; } catch { /* unreadable */ }
  try { const toks = fs.readFileSync(`${procRoot}/${pid}/cmdline`, 'utf8').split('\0'); return toks.some((t) => insideRoot(t, r) || (t.includes('=') && insideRoot(t.slice(t.indexOf('=') + 1), r))) ? 'argv' : null; } catch { return null; }
}
/** r7711 (主开发's word): THE SESSION KEEPER of this root — a dtach master (its command dtach) whose arguments name a socket under the
 *  root's own sockets folder (…/data/sockets/…). Selected by its command and arguments alone, NOTHING else opened: the masters
 *  re-parent away from the run (no lineage reaches them), and the wrappers and agent programs under one are placed by their parent. */
function sessionKeeperOf(pid, r, procRoot = '/proc') {
  let toks = []; try { toks = fs.readFileSync(`${procRoot}/${pid}/cmdline`, 'utf8').split('\0').filter(Boolean); } catch { return false; }
  // r7906: the sockets folder is tested on the part of the word AFTER the root (a root whose own path held …/data/sockets/ loosens nothing)
  return toks.length > 1 && path.basename(toks[0]) === 'dtach' && toks.slice(1).some((t) => insideRoot(t, r) && /(?:^|\/)data\/sockets\//.test(path.relative(r, path.resolve(t))));
}
/** r7906: THE DEVICE DAEMON's TIE to the root that needs NO environment — its working folder (the kernel's link) or its script (the
 *  word at the script's position) inside the root, by path segments. With the daemon's SHAPE (daemonNamed) it selects; nothing opened. */
function daemonTiedTo(pid, r, procRoot = '/proc') {
  try { if (insideRoot(cwdTarget(fs.readlinkSync(`${procRoot}/${pid}/cwd`)), r)) return true; } catch { /* unreadable */ }
  try { const a = fs.readFileSync(`${procRoot}/${pid}/cmdline`, 'utf8').split('\0').filter(Boolean); return a.length > 1 && insideRoot(a[1], r); } catch { return false; }
}
/** r7706 (1): THIS RUN's own start, in the stat file's clock, less hub-boot's 2-tick margin. r7906: null when unreadable — the
 *  judgement then reads NOTHING (never everything). */
const selfSince = () => { const f = statFields(process.pid); return f && f.starttime > 0 ? Math.max(0, f.starttime - 2) : null; };
/** The processes ROOTED in `root` (selected by the environ), never `self` or its ancestors — each {pid, starttime, via}; the
 *  cwd-only / argv-only ones go to `near` when given. The start time is read before AND after the judgement and must not move.
 *  PURE over `procRoot` (a fake /proc in the suite's legs). */
export function rootedProcesses(root, { procRoot = '/proc', self = process.pid, near = null, stuck = null, uid = process.getuid(), since: sinceIn = null } = {}) {
  const r = real(String(root));
  const skip = new Set();
  for (let q = self; q > 1 && !skip.has(q);) {
    skip.add(q);
    try { const st = fs.readFileSync(`${procRoot}/${q}/stat`, 'latin1'); q = Number(st.slice(st.lastIndexOf(')') + 2).split(' ')[1]); } catch { break; }
  }
  const out = [];
  // ONLY processes younger than the root (rule 1: the root is minted before anything of the suite exists — an older process's
  // environ was fixed before this root's name existed): on the real /proc, a start time before the mint is skipped before any
  // further read — the judgement reads a handful of processes, not the box's thousands
  // r7706 (1): a root this process did not mint is judged from THIS RUN's own start (nothing born before it can be the run's)
  const since = sinceIn != null ? Number(sinceIn) : procRoot === '/proc' ? (MINTED.get(r)?.since || selfSince()) : 0;
  if (since == null) { say(`this run's own start could not be read — nothing in ${r} judged (r7906: not read is never ours)`); return out; }
  let pids = []; try { pids = fs.readdirSync(procRoot).filter((d) => /^\d+$/.test(d)).map(Number); } catch { return out; }
  const born = [];
  for (const pid of pids) {
    if (skip.has(pid)) continue;
    // the cheap facts FIRST — the owner, then the state and start time from the stat file — before any read that can wait
    try { if (fs.lstatSync(`${procRoot}/${pid}`).uid !== uid) continue; } catch { continue; }   // another user's: never read
    const f = statFields(pid, procRoot);
    if (!f || f.starttime < since) continue;
    born.push({ pid, f });
  }
  // r7706 (2) / r7906: THE ENVIRONMENT IS OPENED ONLY of a process whose parents lead back to this run (this process, or one already
  // selected) or one of the hub's kin recorded while it lived — never a stranger's, never by a name. Parents before their children
  // (start order), so a child's lineage meets its parent's selection.
  born.sort((a, b) => a.f.starttime - b.f.starttime || a.pid - b.pid);
  const byPid = new Map(born.map((b) => [b.pid, b]));
  const chosen = new Set(), kin = KIN.get(r) || new Set();   // kin: the hub's processes recorded while it lived (recordKin)
  const births = born.length ? birthRecordsUnder(r, { procRoot }) : new Set();   // r8020 (1): the ONE process each agent's own birth record under the root names (pid:start, this boot)
  const leadsHere = (ppid) => { for (let q = ppid, k = 0; q > 1 && k < 64; k++) { if (q === self || chosen.has(q)) return true; const b = byPid.get(q); if (!b) return false; q = b.f.ppid; } return false; };
  for (const { pid, f } of born) {
    const st0 = f.starttime;
    if (f.state === 'D' || anyThreadStuck(pid, procRoot)) { if (stuck) stuck.push({ pid, starttime: st0, own: leadsHere(f.ppid) || [kin, births].some((known) => known.has(`${pid}:${st0}`)) }); continue; }   // an uninterruptible wait: its environ is not read; whether it is this run's by its parents or its records, which needs nothing of it opened
    // r7711: the session keeper by its command and arguments (nothing opened); a process of this run's lineage or recorded kin by the
    // environment it was handed; r7906: the device daemon by its SHAPE and a tie needing no environment (its working folder or its
    // script in the root), nothing opened; EVERY OTHER near process is said as near and left — its environment never opened
    const nr = nearOf(pid, r, procRoot);
    const keeper = !!nr && sessionKeeperOf(pid, r, procRoot), own = leadsHere(f.ppid) || kin.has(`${pid}:${st0}`);
    const rec = !keeper && !own && births.has(`${pid}:${st0}`);   // r8020 (1): named by the agent's own birth record — nothing of it opened
    const dn = !keeper && !own && !rec && daemonNamed(pid, procRoot);   // r8010 (3): the daemon's shape asked ONCE a process
    const j = keeper ? { via: 'session-socket', near: null } : own ? rootedVia(pid, r, procRoot) : rec ? { via: 'birth-record', near: null } : dn && daemonTiedTo(pid, r, procRoot) ? { via: 'daemon-shape', near: null } : { via: null, near: nr || (dn ? 'daemon' : null), opened: false };
    if (!j.via && !j.near) continue;
    if (starttimeOf(pid, procRoot) !== st0) continue;   // the judgement read another process than the start time did
    if (j.via) { out.push({ pid, starttime: st0, via: j.via }); chosen.add(pid); }
    else if (near && j.near) near.push({ pid, starttime: st0, near: j.near, opened: j.opened !== false });
  }
  return out;
}

const say = (line) => { try { fs.writeSync(2, `hub-boot: ${line}\n`); } catch { /* no stderr */ } };

/** Signal each {pid, starttime} ONLY while that pid is still there with that start time, read again just before the signal.
 *  → { signalled: [{pid, via}], left: [{pid, why}] }; a changed start time is SAID. */
export function endByIdentity(list, { signal = 'SIGKILL', procRoot = '/proc', kill = (pid, sig) => process.kill(pid, sig) } = {}) {
  const signalled = [], left = [];
  for (const { pid, starttime, via = null } of list) {
    if (!Number.isInteger(pid) || pid <= 0) { left.push({ pid, why: 'no pid' }); continue; }
    const now = starttimeOf(pid, procRoot);
    if (now === null) { left.push({ pid, why: 'gone' }); continue; }
    if (now !== starttime) { left.push({ pid, why: 'start time changed' }); say(`left pid ${pid} alone — listed with start time ${starttime}, it reads ${now} now (another process holds that pid)`); continue; }
    try { kill(pid, signal); signalled.push({ pid, via }); } catch (e) { left.push({ pid, why: e && e.code === 'EPERM' ? 'not ours to signal' : 'gone' }); }
  }
  return { signalled, left };
}

const settle = (ms) => { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); } catch { /* no wait */ } };

/** THE GRACE BEFORE THE HARD END (lane bl-windows, 主开发 r7304 / r7311 — the dead display sockets): a process ended by SIGKILL leaves
 *  what only it would have removed (an X server: its socket and lock). An end whose signal is the hard one therefore sends SIGTERM to
 *  every identity first, waits SYNCHRONOUSLY (the exit hook stays synchronous: Atomics.wait in GRACE_STEP_MS steps) until every one
 *  is gone — the wait ENDS EARLY the moment nothing lives (r7311 (4)) — or GRACE_MS passed (on a signal's road: no more than what is
 *  left of the end's one 5 s budget, less a margin for the rest), then sends the hard signal to what still lives, each by identity
 *  read again. GONE = no such pid, another start time, or a ZOMBIE (state Z — a child of this very process, which nothing reaps
 *  inside an exit hook: never waited for). Any other signal (a TERM asked for, signal 0) is sent as before. → endByIdentity's
 *  { signalled, left } + `hard`: the identities that needed the hard signal. */
export const GRACE_MS = 2000, GRACE_STEP_MS = 20;
export const STUCK_WAIT_MS = 3000;   // how long one end waits, in all, for processes that wait for the disk before it calls them «unjudged» (it goes on the moment they wait no more)
export const NEAR_WAIT_MS = 200;   // r9166: the near ones' own short wait, when the end signalled nothing (ends the moment all are gone)
const aliveAs = (x, procRoot) => { const f = statFields(x.pid, procRoot); return !!f && f.starttime === x.starttime && f.state !== 'Z'; };
/** «LEFT» IS WHAT MAY STILL RUN (主开发 r8930 (a), lane bl-windows — test-deliveries-resume-hub's 432 red, placed): an end's `left` names the
 *  processes this end did not end and that may still run. One found GONE at its re-read just before its signal (no such pid any more:
 *  a child that ended with its parent, between the listing and its signal) ended by itself — nothing of it is left. The hard pass
 *  already dropped it (r7311); the soft pass and the no-grace road (a stop with graceMs: 0) kept it, so a restart's «left» named a
 *  child its own hub took with it. endByIdentity (the primitive) still answers every listed entry's fate, «gone» included. */
const leftMayRun = (h) => h.why !== 'gone';
export function endGraced(list, opts = {}) {
  const r = endGracedAll(list, opts);
  return { ...r, left: r.left.filter(leftMayRun) };
}
function endGracedAll(list, { signal = 'SIGKILL', procRoot = '/proc', kill, graceMs = GRACE_MS } = {}) {
  if (signal !== 'SIGKILL') return endByIdentity(list, { signal, procRoot, kill });
  const grace = graceOnRoad(graceMs);   // the signal's road: only what is left of its ONE deadline, the rest of the end keeps 1.5 s (r7620 (5))
  if (!grace) return { ...endByIdentity(list, { signal, procRoot, kill }), hard: [] };
  const soft = endByIdentity(list, { signal: 'SIGTERM', procRoot, kill });
  const sent = new Set(soft.signalled.map((s) => s.pid));
  let live = list.filter((x) => sent.has(x.pid));
  const until = Date.now() + grace;
  while (live.length && Date.now() < until) { settle(GRACE_STEP_MS); live = live.filter((x) => aliveAs(x, procRoot)); }
  const hard = live.length ? endByIdentity(live, { signal, procRoot, kill }) : { signalled: [], left: [] };
  return { signalled: soft.signalled, left: [...soft.left, ...hard.left.filter((h) => h.why !== 'gone')], hard: hard.signalled };
}

/** Everything rooted in `root`, ended by identity, pass after pass (≤ 3) until a pass lists nothing NEW — a process forked
 *  between a list and its signals shows in the next. `done` = the identities already ended (pid:starttime). A cwd-only or
 *  argv-only match is SAID once and left. */
export function endRooted(root, { signal = 'SIGKILL', procRoot = '/proc', kill, done = new Set(), uid, held = procRoot === '/proc' ? process.env : null, graceMs = GRACE_MS, reread = true, stuckMs = procRoot === '/proc' ? STUCK_WAIT_MS : 0 } = {}) {   // reread (r9166): false = the release's form, a red control only; held (r7531): the env whose hang report the held rows go beside — a fake /proc hands nothing unless a leg names one
  root = endsRoot(root, 'endRooted');   // before a single read or signal
  const signalled = [], left = [], said = new Set(), nearSeen = [];
  // A WAIT FOR THE DISK IS SHORT, AS A RULE, AND MOSTLY SOMEBODY ELSE'S: another run's git that read the disk in the tenth of a second of the
  // three passes was «left, unjudged», and a suite that wants nothing left was red for it (test-deliveries-resume-hub in the public run of
  // 2.369.468; forced, it is that very line). So the passes go on, STUCK_WAIT_MS in all, until nobody waits: one that waits no more is judged by
  // the usual road. Left, unjudged, is who still waits then: this run's own, or one that waited from the first look on.
  let stuck = [], waited = false, first = null, until = 0;
  const keyOf = (x) => `${x.pid}:${x.starttime}`, waits = (x) => { const f = statFields(x.pid, procRoot); return !!f && f.starttime === x.starttime && (f.state === 'D' || anyThreadStuck(x.pid, procRoot)); };
  const sayNear = (n) => {
    if (n.near === 'daemon') { say(`left pid ${n.pid} (${commOf(n.pid, procRoot)}) alone — the device daemon's shape, but nothing this run holds ties it to ${root} (no lineage, no recorded kin, no birth record under it names it, neither its working folder nor its script inside): its environment was never opened (r7914)`); return; }
    left.push({ pid: n.pid, why: `its ${n.near} only` });
    say(n.opened === false
      ? `left pid ${n.pid} (${commOf(n.pid, procRoot)}) alone — its ${n.near === 'cwd' ? 'working directory' : 'argv'} lies in ${root}, but it is not this run's (no lineage to it, not its session keeper): its environment was never opened`
      : `left pid ${n.pid} (${commOf(n.pid, procRoot)}) alone — its ${n.near === 'cwd' ? 'working directory' : 'argv'} lies in ${root}, but its environ carries no HOME or daemon root the helper handed out`);
  };
  for (let pass = 0; pass < 3 || (stuck.length && Date.now() < until); pass++) {
    if (pass) { settle(50); while (Date.now() < until && stuck.some(waits)) settle(GRACE_STEP_MS); }
    const near = []; stuck = [];
    const fresh = rootedProcesses(root, { procRoot, near, stuck, ...(uid !== undefined ? { uid } : {}) }).filter((x) => !done.has(`${x.pid}:${x.starttime}`));
    if (stuck.length && !first) { first = new Set(stuck.map(keyOf)); until = Date.now() + graceOnRoad(stuckMs); }
    for (const n of near) {
      if (said.has(`${n.pid}:${n.starttime}`)) continue;
      said.add(`${n.pid}:${n.starttime}`);
      // B-574d's placement (主开发 r7011 / r7012, lane lg-store-writes): an identity THIS stop already signalled (pid AND start time — the done
      // map's own form) is never REPORTED left — SIGKILLed and mid-exit, a process's memory goes before its files, so its environ reads empty
      // while its cwd still lies in the root (the hub, signalled first by endHub). Only the report changes, never who is signalled; a NEW
      // process that took the pid (another start time) and a cwd-only stranger never signalled are still left and said
      if (done.has(`${n.pid}:${n.starttime}`)) continue;
      // r7914 (the coordinator's ruling): the daemon's SHAPE that nothing this run holds ties to the root — SAID and left, its environment
      // never opened; it is no process of this root, so it is not in `left` (on the hub box it is a person's own device agent)
      if (reread) { nearSeen.push(n); continue; }   // r9166: said only if it still stands after the graced end's wait (below)
      sayNear(n);
    }
    if (!fresh.length && !stuck.length) break;   // a pass that found a process in an uninterruptible wait looks again
    for (const x of fresh) done.add(`${x.pid}:${x.starttime}`);
    const r = endGraced(fresh, { signal, procRoot, kill, graceMs });   // r7311: SIGTERM first, a bounded synchronous wait, the hard end after
    if (fresh.length) waited = true;
    signalled.push(...r.signalled); left.push(...r.left);
  }
  // r9166 (主开发, (B)): THE NEAR ONES READ ONCE MORE, after the graced end's wait (when this end signalled nothing, a short bounded
  // wait of its own, NEAR_WAIT_MS, that ends the moment every one is gone) — each said «left alone» and counted only while it is still
  // that process (its pid and start read again: a number reused meanwhile is not said); one that left during the wait gets no line
  if (nearSeen.length) {
    const stands = (n) => { const f = statFields(n.pid, procRoot); return !!f && String(f.starttime) === String(n.starttime) && f.state !== 'Z'; };
    if (!waited) { const until = Date.now() + NEAR_WAIT_MS; while (Date.now() < until && nearSeen.some(stands)) settle(GRACE_STEP_MS); }
    for (const n of nearSeen) if (stands(n)) sayNear(n);
  }
  const late = stuck.filter((x) => !x.own && !first.has(keyOf(x))); stuck = stuck.filter((x) => !late.includes(x));
  for (const x of late) say(`pid ${x.pid} (${commOf(x.pid, procRoot)}) waits for the disk just now (state D); it did not when this end first looked, and nothing this run holds leads to it: not judged, and not counted as left`);
  for (const x of stuck) {
    left.push({ pid: x.pid, why: 'in an uninterruptible wait' });
    say(`left pid ${x.pid} (${commOf(x.pid, procRoot)}) unjudged — it is in an uninterruptible wait (state D, e.g. on a network mount), so its environ was not read`);
  }
  if (held) heldNote(stuck, { procRoot, env: held });
  return { signalled, left };
}

/** THE TRY's HELD PROCESSES, HANDED TO ITS RUNNER (主开发 r7527 / r7531, lane bl-ci): each process this pass LEFT in an
 *  uninterruptible wait is written by the pid and start it read — {pid, starttime, comm}, one JSON line each — beside the
 *  try's hang report (<sha8>.<suite>.<try>.hang.json → .held.json, the name the runner gave the suite in
 *  VIBESPACE_SUITE_HANG_REPORT). Before a retry the runner reads exactly these again, never a walk. No hang report named (an
 *  older runner, a hand run) or nothing held: nothing written. Synchronous (the exit hook's road). → the file, or null. */
export function heldNote(stuck, { procRoot = '/proc', env = process.env } = {}) {
  const hang = env && env.VIBESPACE_SUITE_HANG_REPORT;
  if (!stuck || !stuck.length || typeof hang !== 'string' || !/\.hang\.json$/.test(hang)) return null;
  const file = hang.replace(/\.hang\.json$/, '.held.json');
  try { fs.appendFileSync(file, stuck.map((x) => JSON.stringify({ pid: x.pid, starttime: x.starttime, comm: commOf(x.pid, procRoot) })).join('\n') + '\n'); return file; } catch { return null; }
}

/** THE STOP, pure over `procRoot` / `kill`: the hub by the identity recorded at its spawn, then (unless hubOnly) everything
 *  rooted in its root. → { signalled: [{pid, via}], left: [{pid, why}] } */
export function endHub({ pid, starttime, root, hubOnly = false, signal = 'SIGKILL', procRoot = '/proc', kill, graceMs = GRACE_MS } = {}) {
  root = endsRoot(root, 'endHub');   // before a single read or signal — the hub's own too
  recordKin(root, pid, procRoot);   // r7706: its children's lineage, recorded while the hub lives (its end orphans them)
  const own = starttime == null ? { signalled: [], left: [{ pid, why: 'no start time recorded at its spawn' }] }
    : endGraced([{ pid, starttime, via: 'the hub' }], { signal, procRoot, kill, graceMs });   // r7311: the hub too — SIGTERM first
  if (hubOnly) return own;
  const rest = endRooted(root, { signal, procRoot, kill, graceMs, done: new Set([`${pid}:${starttime}`]) });
  return { signalled: [...own.signalled, ...rest.signalled], left: [...own.left, ...rest.left] };
}

/** Every git worktree directly in `root` (a `.git` FILE naming its gitdir) removed through git — its record in the checkout's
 *  .git/worktrees goes with it. Synchronous (the exit hook). → the dirs removed. */
export function removeWorktrees(root, { timeout = bySignal ? Math.max(250, budgetEnd - Date.now()) : 60000 } = {}) {   // on a signal's road: what is left of the end's one 5 s budget
  const gone = [];
  let ents = []; try { ents = fs.readdirSync(root, { withFileTypes: true }); } catch { return gone; }
  for (const e of ents) {
    if (!e.isDirectory()) continue;
    const dir = path.join(root, e.name);
    let gitdir = null; try { gitdir = /^gitdir: (.+)$/m.exec(fs.readFileSync(path.join(dir, '.git'), 'utf8'))?.[1] || null; } catch { continue; }
    if (!gitdir) continue;
    const r = spawnSync('git', ['--git-dir', path.resolve(dir, gitdir), 'worktree', 'remove', '--force', dir], { stdio: 'ignore', timeout, env: { PATH: process.env.PATH, HOME: process.env.HOME || os.homedir(), GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' } });   // a scrubbed env: no GIT_DIR / GIT_WORK_TREE / GIT_COMMON_DIR of an enclosing hook
    if (r.status === 0) gone.push(dir);
    else say(`could not remove the worktree ${dir} through git (${r.error && r.error.code === 'ETIMEDOUT' ? `timed out after ${timeout} ms` : `status ${r.status}`}) — its record may remain in the repository`);
  }
  return gone;
}

/** The end of a root's files: ONE mount check first — a mount point inside the root, or a mount table that cannot be read, stops
 *  BOTH removals and is said — then its git worktrees (through git), then the root. → true when removed. */
export function finishRoot(root, { mountinfo, stuck = [] } = {}) {
  root = endsRoot(root, 'finishRoot');   // before a single read or removal
  const inside = mountsInside(root, mountinfo);
  if (inside === null) { say(`left ${root} in place, its worktrees too — the mount table cannot be read, so a mount inside it cannot be ruled out`); return false; }
  if (inside.length) { say(`left ${root} in place, its worktrees too — ${inside[0]} is mounted inside it`); return false; }
  removeWorktrees(root);
  fs.rmSync(root, { recursive: true, force: true });
  for (const x of stuck) if (starttimeOf(x.pid) === x.starttime) say(`removed ${root} while pid ${x.pid} (left unjudged in an uninterruptible wait) still lived`);
  return true;
}

/** The exit hook: in every minted root, each hub by its identity, then everything rooted there, then its files (finishRoot). */
function endAll() {
  for (const [root, m] of MINTED) {
    for (const h of m.hubs) try { if (!h.stopped) h.stop({ hubOnly: true }); } catch { /* best effort at exit */ }
    for (const h of m.hubs) if (h.keepLog) try { fs.appendFileSync(h.keepLog, h.log()); } catch (e) { say(`could not keep ${h.logFile} at ${h.keepLog} (${e && e.code})`); }   // the kept artifact, before the root goes
    let stuck = [];
    try { stuck = endRooted(root).left.filter((x) => x.why === 'in an uninterruptible wait').map((x) => ({ pid: x.pid, starttime: starttimeOf(x.pid) })); } catch { /* best effort at exit */ }
    try { finishRoot(root, { stuck }); } catch { /* best effort at exit */ }
  }
  MINTED.clear();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// THE PORT GAP (主开发 r7330 / r7331, lane bl-tests-a; the class of record line 2859): a caller takes its port by binding 0 and
// closing it, and the hub binds that port only seconds later (the worktree, the copies, the build). In that gap any other process can
// take it: the hub then ends on its own, naming «address in use», while the other process answers on the port. TWO cures here, both in
// this boot function: (1) READY is the hub's OWN listening line in its own log («running at http://localhost:<port>», server.js) — never
// any answer on the port, which a stranger can give; (2) a hub that ended on its own naming «address in use» is booted again on the
// SAME port once the taker has let go — at most TAKEN_TRIES times, each said with the seconds waited, then a red BY NAME (never a hang,
// never a silent pass). The same port, because 74 of the 81 scripts that boot here hold their own port number from the top of their
// file (a NEW port would leave them asking the old one: the road for the class's third time, with the product road — the hub choosing
// its port and saying the one it bound — beside it).
export const TAKEN_TRIES = 3, TAKEN_WAIT_MS = 10000;
// B-5139 (主开发 r8533 — by the coordinator's word in this file of lane bl-windows'): a hub booted through the door listens on the
// LOOPBACK unless its env names a host (server.js falls to every interface of the machine, and a suite's hub runs with sign-in off)
export const HUB_HOST = '127.0.0.1';
const ownLine = (port) => new RegExp(`running at http://localhost:${port}(?!\\d)`);
const PORT_TAKEN = /EADDRINUSE|address already in use/;
/** Is `port` free to bind on `host` (the hub's own HOST: HUB_HOST, the loopback, by default) — asked every 100 ms until `ms`; → the seconds waited, or null */
async function portLetGo(port, host, ms) {
  const t0 = Date.now();
  for (;;) {
    const free = await new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen({ port, host, exclusive: true }, () => s.close(() => res(true))); });
    if (free) return (Date.now() - t0) / 1000;
    if (Date.now() - t0 >= ms) return null;
    await sleep(100);
  }
}

/** 主开发 r9806 / r9818 (B-1279): every hub this starter starts is handed the run's OWN short socket folder (made at this first ask) as
 *  VIBESPACE_BROWSER_SOCKET_BASE — its keeper's sockets never fall back to the machine's shared folder; a start that names its own keeps it.
 *  A VALUE, handed as a plain property of the hub's env (test-architecture §113 resolves a literal's spreads, never a spread of a call);
 *  undefined where the folder could not be made (said once) — Node's spawn drops an undefined value, so no name is handed */
export const hubSocketBase = (env = {}) => (env && env[SOCKET_BASE_ENV]) || runSocketBaseOrRefuse('a hub the shared starter starts (startHub)') || undefined;
/** 主开发 r10069 (B-1279): THE HUB's OWN REFUSAL of the socket folder it was handed — its journal line (src/server/mounts-plugins-wiring.js
 *  hubSocketBase: «[browser] VIBESPACE_BROWSER_SOCKET_BASE is not used — <why>: …», said at its boot, before its listening line) means its
 *  browsers fall back to the machine's shared short folder: a RED of the start (ready answers false, notReady names the line) → line | null */
export const socketBaseRefusedLine = (log) => String(log || '').split('\n').find((l) => l.includes(`[browser] ${SOCKET_BASE_ENV} is not used — `)) || null;
export function startHub({ root, tree, port, env = process.env, nodeArgs = [], args = [], log = 'hub', keepLog = null, startLine = null, takenTries = TAKEN_TRIES, takenWaitMs = TAKEN_WAIT_MS } = {}) {
  if (!root) throw new Error('hub-boot: a minted root is required (mintRoot)');
  const r = ownRoot(root);
  const t = real(String(tree || ''));
  if (!tree || !isIn(t, r) || t === r) throw new Error(`hub-boot: the tree ${JSON.stringify(tree)} must lie in the minted root ${r}`);
  if (!fs.existsSync(path.join(t, 'server.js'))) throw new Error(`hub-boot: no server.js in the tree ${t}`);
  if (!Number.isInteger(Number(port)) || Number(port) <= 0) throw new Error(`hub-boot: a port is required — got ${JSON.stringify(port)}`);
  if (env.HOME == null || env.HOME === '') throw new Error(`hub-boot: the env must carry a HOME in the minted root ${r} — the hub's children are ended by it`);
  for (const k of ['HOME', ...DAEMON_ROOT_ENV]) if (env[k] != null && !insideRoot(String(env[k]), r)) throw new Error(`hub-boot: the env's ${k} (${env[k]}) must lie in the minted root ${r}`);
  if (!env.VIBESPACE_VNC_DISPLAY || !env.VIBESPACE_VNC_PORT) throw new Error('hub-boot: the env must carry the per-run singleton-Desktop names VIBESPACE_VNC_DISPLAY + VIBESPACE_VNC_PORT (scratch.mjs vncEnv — test-architecture §57)');
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(String(log))) throw new Error(`hub-boot: bad log name ${JSON.stringify(log)}`);
  const logFile = path.join(r, `${log}.log`);
  const keep = keepLog ? path.resolve(String(keepLog)) : null;
  if (keep && (isIn(keep, r) || insideRoot(keep, r))) throw new Error(`hub-boot: keepLog ${keep} lies in the minted root ${r} — it would go with the root`);
  if (MINTED.get(r).hubs.some((h) => !h.stopped && h.logFile === logFile)) throw new Error(`hub-boot: a running hub of this root still writes ${logFile} — name another log`);
  // THE ONE SCRUB AT THE SHARED STARTER (B-1279, 主开发 r9627 / r9629, lane bl-ci — this file granted for this ONE change): the hub is
  // handed the caller's env THROUGH driverEnv (scripts/lib/keeper-record-ends.mjs) — the session's display, bus, session type and
  // XAUTHORITY never — with a temp folder and a runtime folder of the minted root's own: <root>/tmp and <root>/xr (the shortest names
  // the tree already uses under a root; 0700; gone with the root, which this helper ends and removes). THE CALLER'S OWN NAMES SURVIVE:
  // the starter cannot see which name a suite set, so it tells them by value — a session name whose value DIFFERS from this process's
  // own was SET by the caller and is handed as set; one EQUAL to this process's own was INHERITED and is dropped; a TMPDIR or an
  // XDG_RUNTIME_DIR the caller names under the root stands as named (no folder of the starter's own is made for it).
  // TWO THINGS IT DOES NOT PROMISE (主开发 r10000 (2) / (3)): a TMPDIR or an XDG_RUNTIME_DIR the caller sets OUTSIDE the root is handed on
  // as set, in silence, and hub.tmp names it — no folder of the run's own is promised for it until the door refuses it by name (B-1279
  // U4); and the by-value rule's one blind shape — a suite that writes a session name into its OWN process's env first and then starts
  // its hub loses that name, since it then reads as inherited (no caller does it today) — a session name; a TMPDIR or an XDG_RUNTIME_DIR
  // under the root is kept by its path whoever wrote it.
  const setByCaller = Object.fromEntries(SESSION_NAMES.filter((k) => env[k] != null && env[k] !== process.env[k]).map((k) => [k, env[k]]));
  const named = (k) => setByCaller[k] != null || (env[k] != null && insideRoot(String(env[k]), r));
  const hubTmp = named('TMPDIR') ? null : path.join(r, 'tmp'), hubXr = named('XDG_RUNTIME_DIR') ? null : path.join(r, 'xr');
  for (const d of [hubTmp, hubXr]) if (d) { fs.mkdirSync(d, { recursive: true, mode: 0o700 }); fs.chmodSync(d, 0o700); }
  const hubEnv = { ...setByCaller, ...driverEnv(env, { roots: [r], tmp: hubTmp, xdg: hubXr }) };   // the caller's own first: the scrub drops what lies outside the root, so what the caller set stands as set
  let from = null, childFrom = 0, child, reboots = 0;
  // A PIPED hub (the separation, 主开发 r1341): `startLine` = the ONE line of its start pipe — handed on fd 3, named by the start
  // word VIBESPACE_START_FD, written at once (the hub reads it at its line 5 and closes its end); its value is on no argv and in
  // no environment. Without it the spawn is today's, byte for byte.
  const piped = startLine != null;
  const spawnChild = () => {   // one start of the hub; a re-boot after «address in use» starts it again the same way, on the same port
    const fd = fs.openSync(logFile, 'a');
    childFrom = fs.fstatSync(fd).size; if (from == null) from = childFrom;
    try { child = spawn(process.execPath, [...nodeArgs, 'server.js', ...args], { cwd: t, env: { ...hubEnv, HOST: hubEnv.HOST || HUB_HOST, PORT: String(port), VIBESPACE_BROWSER_SOCKET_BASE: hubSocketBase(hubEnv), ...(piped ? { VIBESPACE_START_FD: '3' } : {}) }, stdio: piped ? ['ignore', fd, fd, 'pipe'] : ['ignore', fd, fd] }); }
    finally { fs.closeSync(fd); }
    if (piped && child.stdio[3]) { const line = String(startLine); child.stdio[3].on('error', () => { }); child.stdio[3].write(line.endsWith('\n') ? line : line + '\n'); }
  };
  spawnChild();
  const said = (words) => { try { fs.appendFileSync(logFile, `[hub-boot] ${words}\n`); } catch { } try { fs.writeSync(2, `hub-boot: ${words}\n`); } catch { } };
  const childLog = () => { try { const b = fs.readFileSync(logFile); return b.subarray(Math.min(childFrom, b.length)).toString('utf8'); } catch { return ''; } };
  /** the hub ended on its own naming «address in use»: wait for the taker to let go, then start it again on the same port → true; or
   *  say why not and → false (the tries spent, or the port still taken at the bound) */
  const rebootTaken = async () => {
    if (!PORT_TAKEN.test(childLog())) return false;
    if (reboots >= takenTries) { hub.notReady = `the hub ended on its own ${reboots + 1} times naming «address in use» on port ${port} — another process kept taking the port between its choosing and the hub's bind; booted nothing (${takenTries} re-boots spent)`; said(hub.notReady); return false; }
    const waited = await portLetGo(Number(port), env.HOST || HUB_HOST, takenWaitMs);
    if (waited == null) { hub.notReady = `the hub ended on its own naming «address in use» on port ${port}, and the taker held the port past ${(takenWaitMs / 1000).toFixed(1)} s — booted nothing`; said(hub.notReady); return false; }
    reboots++;
    said(`the hub on port ${port} ended on its own naming «address in use» (the port was taken between its choosing and the hub's bind); the taker let go after ${waited.toFixed(1)} s — booting it again on the same port (re-boot ${reboots} of ${takenTries})`);
    spawnChild();
    hub.pid = child.pid; hub.starttime = child.pid ? starttimeOf(child.pid) : null; hub.child = child; hub.reboots = reboots;
    return true;
  };
  const hub = {
    tmp: hubEnv.TMPDIR || null,   // the temp folder the starter handed the hub (主开发 r9859): a reader of the hub's temp places (src/server/hub-tmp.js) asks THIS, never its own os.tmpdir()
    pid: child.pid, starttime: child.pid ? starttimeOf(child.pid) : null, port: Number(port), root: r, tree: t, logFile, keepLog: keep, child, stopped: false, reboots: 0, notReady: null,
    url: (p = '') => `http://127.0.0.1:${port}${p}`,
    // READY = the hub's OWN listening line in its own log (r7331), and then an answer on `path` — an answer alone is never ready: a
    // stranger on the port gives one. A hub that ends first: «address in use» → booted again (rebootTaken), anything else → not ready,
    // its end named in `notReady`.
    async ready({ ms = 120000, path: p = '/api/home' } = {}) {
      const until = Date.now() + ms, own = ownLine(port);
      for (;;) {
        const text = childLog(), up = own.test(text), refusedLine = up ? socketBaseRefusedLine(text) : null;   // 主开发 r10069: the hub refused its socket folder. ONE reading of its log answers both questions: with one for each, a hub that says both lines between the two was ready
        if (refusedLine) { if (!hub.notReady) hub.notReady = `HARNESS (主开发 r10069): the hub REFUSED the socket folder it was handed — its own line: «${refusedLine.trim()}» — a red of the start (its browsers would fall back to the machine's shared short folder)`; return false; }
        if (up) { try { await fetch(hub.url(p)); return true; } catch { /* its line said, its answer not yet */ } }
        if (child.exitCode !== null || child.signalCode) {
          if (await rebootTaken()) continue;
          if (!hub.notReady) hub.notReady = `the hub ended before it was ready (code ${child.exitCode}, signal ${child.signalCode}${own.test(childLog()) ? '; after its listening line' : '; before its listening line'}) — its last words: ${childLog().trim().split('\n').slice(-3).join(' ⏎ ').slice(0, 300)}`;
          return false;
        }
        if (Date.now() >= until) { if (!hub.notReady) hub.notReady = `HARNESS: no listening line of its own («running at http://localhost:${port}») within ${ms} ms`; return false; }
        await sleep(250);
      }
    },
    log() { try { const b = fs.readFileSync(logFile); return b.subarray(Math.min(from, b.length)).toString('utf8'); } catch { return ''; } },   // every start of it, re-boots included
    async waitForLog(re, ms = 30000) {
      const until = Date.now() + ms;
      for (;;) {
        const line = hub.log().split('\n').find((l) => re.test(l));
        if (line != null) return line;
        if (Date.now() >= until) return null;
        await sleep(100);
      }
    },
    stop({ signal = 'SIGKILL', hubOnly = false, graceMs = GRACE_MS } = {}) {   // r7620 (6): the hard signal is GRACED (SIGTERM first); graceMs: 0 = a true crash
      hub.stopped = true;
      return endHub({ pid: hub.pid, starttime: hub.starttime, root: r, hubOnly, signal, graceMs });
    },
  };
  MINTED.get(r).hubs.push(hub);
  return hub;
}
