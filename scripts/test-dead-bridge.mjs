#!/usr/bin/env node
// THE DEAD BRIDGE (lane-dead-bridge, the 2026-09-30 production incident) — HEAVY.
//
// THE SHAPE. The server died at 12:03:17 (a relayed EMFILE in a debounce timer
// with no try/catch) and systemd restarted it. One restored session — the busy
// one — delivered NOTHING for three hours while its CLI kept calling the API
// (an OTel api_request row a minute). At 15:05:14 the owner typed, "Broken pty
// stdin detected — re-attaching dtach locally" fired, and the whole backlog
// arrived at once and was taken as live.
//
// THE MECHANISM, reproduced here on the real binaries (dtach 0.9, node-pty):
//   ① node-pty's forkpty master has no FD_CLOEXEC — every process the server
//     spawns after an attach inherits that attach's pty master;
//   ② the crash path killed no attach pty, so with the masters held elsewhere
//     the old `dtach -a` clients survived, reparented, blocked writing to a pty
//     nobody reads;
//   ③ dtach's master waits in pty_activity() for ANY attached client to be
//     writable; the new server's attach is accepted and the master re-enters
//     pty_activity before reading its attach packet — never attached. Its own
//     6-byte clear-screen preamble is all it ever gets (the 09-09 probe reads
//     that as alive).
//
// LEGS:
//   §1 the premise on raw dtach + node-pty (no server): the leak, the orphan,
//      the dead attach, the cure's ORDER (attach first, then end the orphan).
//   §2 a worktree server + a stub claude that streams stamped records, posts
//      OTel api_request rows and has the server start long-lived jobs. FIRST
//      THE NEW LAW (r5405, since 20080c900): a plain job started through the
//      hub's starter holds no attach master; the hub killed, its attach client
//      ends; the restart streams unswept (RED a fork-the-hub copy of
//      src/jobs.js). THEN the leak as production can still make it — one
//      placed fault of the hub's starter after the attach, so the replacement
//      and the job it starts hold the master (its witness first): SIGKILL
//      mid-stream, restart ⇒ the boot sweep ends the orphan and the restored
//      session streams within seconds.
//   §3 the CONTROL: the same restart on a pre-fix copy (no sweep, no watch)
//      stays DARK while the CLI keeps working.
//   §4 the WATCH: a stuck client the sweep may not touch (its parent is
//      alive) — the restored bridge is dead; silence + the OTel witness ⇒ the
//      re-attach within N minutes; the backlog is judged LATE (lane-hot-switch's
//      gate) and ONE card says "lost at … restored at … N records caught up".
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, scratchHome, freePort, vncEnv, endRootedProcesses } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { markTimedOut } from './lib/timed-out.mjs';   // a wait that runs out says so: THE ONE MARK (test-ci-gate §2p)
import { verdictOf, gateOf } from './lib/check.mjs';
import { heldEnds } from './lib/held-ends.mjs';   // B-a2fc (主开发 r16016): an end that was not sent is a red of its own
import { idOf, procIds, endIds, PI } from './lib/ends-by-identity.mjs';   // B-1279: a job's processes by its own record (pid + start)
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 S1 (主开发 r9296 / r9519, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 S1 follow (主开发 r9608): the starts' own temp folder
// B-1279 S1 follow (主开发 r9608, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private
// /tmp/vt-XXXXXX lies under no root a start names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-dead-bridge'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const BL = require(path.join(REPO, 'src/bridge-liveness.js'));

let pass = 0, fail = 0, skipped = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra ? `\n      ${extra}` : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms, every = 100) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pred()) return true; await sleep(every); } return !!(await pred()); };

const ROOT = scratch('dbridge');
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(ROOT, { recursive: true });
const HOMEDIR = scratchHome('dbridge-home', fs);
const servers = new Set();
const worktrees = new Set();
// WHAT THE SCENES LET GO OF (lane bl-ci, 2026-12-22): §1's raw master, which dtach re-parents, with its writer, and the wrapper and the
// program of each job §2 and §3 start through the hub's starter show endRootedProcesses no lineage, so its law leaves them alone by name
// (scratch.mjs): ten processes stood after each run. The scenes KNOW them: each hands its own here as it starts them, a function
// that names them when they are to end — by pid and start time, read again at the signal
const letGo = [];
const letGoIds = () => letGo.flatMap((f) => { try { return f(); } catch { return []; } });
const stands = (id) => PI.aliveIdentity(id) === true && PI.stateOf(id.pid) !== 'Z';
/** a raw session of a scene, by what only this run made: its keeper by its socket, its program by its progress file (B-a2fc: the scenes
 *  ended these by a pattern over the socket's name, which said nothing of what it reached) */
const rawIds = (sock, prog) => procIds((p) => { const a = argvOf(p); return (/dtach$/.test(a[0] || '') && a[1] === '-n' && a[2] === sock) || (a[1] === WRITER && a[2] === prog); });
const { endKnown } = heldEnds((name, answer) => ok(false, name, JSON.stringify(answer)));
/** End what the scenes let go of so far, and say it: each stood until now, none stands after (5 s ceiling). Sync: `done` ends the process */
const endLetGo = (what) => { const ids = letGoIds(); letGo.length = 0; if (ids.length) endNow(what, ids); };
const endNow = (what, ids) => {
  const lived = ids.filter(stands).length, t0 = Date.now();
  endIds(ids, 'SIGKILL');
  while (ids.some(stands) && Date.now() - t0 < 5000) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
  const left = ids.filter(stands);
  ok(ids.length > 0 && lived === ids.length && !left.length, `THE END of ${what}: ${ids.length} processes no lineage leads to, ended by pid and start time — ${lived} stood until now, ${left.length} after${left.length ? ` (${left.map((x) => x.pid).join(', ')})` : ''}`);
};
const cleanup = () => {
  for (const s of servers) { try { s.kill('SIGKILL'); } catch { } }
  try { endIds(letGoIds(), 'SIGKILL'); } catch { }   // a signal's end, before the scenes' own
  try { endRootedProcesses(ROOT); } catch { }
  try { endRootedProcesses(HOMEDIR); } catch { }
  for (const wt of worktrees) { try { execFileSync('git', ['-C', REPO, 'worktree', 'remove', '--force', wt], { stdio: 'ignore' }); } catch { } }
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
  try { fs.rmSync(HOMEDIR, { recursive: true, force: true }); } catch { }
};
const done = () => {
  endLetGo('the jobs of §2 and §3');
  console.log(`\n${fail ? fail + ' FAILED (' + pass + ' passed' + (skipped ? ', ' + skipped + ' skipped' : '') + ')' : 'ALL PASS (' + pass + (skipped ? ', ' + skipped + ' skipped' : '') + ')'}`);
  cleanup();
  process.exit(fail ? 1 : 0);
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });

if (!fs.existsSync('/proc/self/fd')) { console.log('\ndead bridge'); skip('no /proc — the leak, the orphan and the sweep are all procfs facts'); done(); }
let DTACH = null; try { DTACH = execFileSync('/usr/bin/which', ['dtach'], { encoding: 'utf8' }).trim(); } catch { }
if (!DTACH) { console.log('\ndead bridge'); skip('dtach is not installed — no dtach session can be created here'); done(); }
const nodePty = require(path.join(REPO, 'node_modules/node-pty'));

// ── /proc helpers ────────────────────────────────────────────────────────────
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const ppidOf = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return Number(st.slice(st.lastIndexOf(')') + 2).split(' ')[1]); } catch { return null; } };
const commOf = (pid) => { try { return fs.readFileSync(`/proc/${pid}/comm`, 'utf8').trim(); } catch { return ''; } };
const argvOf = (pid) => { try { const a = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0'); if (a[a.length - 1] === '') a.pop(); return a; } catch { return []; } };
/** tty-index of every /dev/ptmx a process holds. */
const ptmxIndexes = (pid) => {
  const out = [];
  let fds = []; try { fds = fs.readdirSync(`/proc/${pid}/fd`); } catch { return out; }
  for (const fd of fds) {
    try {
      if (fs.readlinkSync(`/proc/${pid}/fd/${fd}`) !== '/dev/ptmx') continue;
      const m = /tty-index:\s*(\d+)/.exec(fs.readFileSync(`/proc/${pid}/fdinfo/${fd}`, 'utf8'));
      if (m) out.push(Number(m[1]));
    } catch { }
  }
  return out;
};
// r5387 (the train's first hosted proof at the candidate 4d78a1334 — every §2/§3 line red, the scene never formed): since 20080c900 (line 1069, «a job's start no
// longer forks the hub») a job's wrapper is a DETACHED start of the hub's STARTER, born at the hub's load — before any attach — so a job
// holds no attach master and the leak below never forms on that road. The product CAN still leak by its own road: a starter REPLACED
// after a fault is born AFTER the attach (node-pty's master has no FD_CLOEXEC, premise ①) and its detached starts inherit what it holds
// (src/server/child-starter-proc.js closes nothing inherited). THE PLANT (r5135 law 1): ONE fault of the server's starter after the
// attach — its process SIGKILLed; the hub replaces it at its next request (the job's start). Its WITNESS, read before the leak's line:
// a NEW starter pid, born after the attach, holding the attach's master; a plant never in force is a NAMED SKIP, never a red or a green
const starterIdOf = (serverPid) => procIds((p) => ppidOf(p) === serverPid && argvOf(p).some((a) => /child-starter-proc\.js$/.test(a)))[0] || null;   // this server's own child, with its start (B-a2fc)
const starterOf = (serverPid) => { const id = starterIdOf(serverPid); return id ? id.pid : null; };
const faultStarter = async (serverPid) => {
  const s0 = starterIdOf(serverPid);
  if (s0) { endKnown(s0, "the server's starter"); await until(() => !stands(s0), 5000); }
  return s0 ? s0.pid : null;
};
/** the plant in force: the server's starter now is a NEW one (≠ the one ended) that holds the attach's master `pts` */
/** r5405: a job's OWN processes — B-1279 (主开发 r8061): NAMED by the job's own record, never by reading every process's environment
 *  for its mark: the wrapper's first act is pid.json (its pid + start) in its run's folder under the server's data
 *  (<wt>/data/job-logs/<id>/<run>/pid.json); that wrapper, still that process, and its tree read from its own /proc entries.
 *  Waited for (a ceiling) until at least one shows */
const treeOf = (pid) => { const out = [], seen = new Set(), q = [Number(pid)]; while (q.length) { const x = q.shift(); if (seen.has(x)) continue; seen.add(x); let ts = []; try { ts = fs.readdirSync(`/proc/${x}/task`); } catch { } for (const t of ts) { let kids = []; try { kids = fs.readFileSync(`/proc/${x}/task/${t}/children`, 'utf8').trim().split(/\s+/).filter(Boolean).map(Number); } catch { } for (const c of kids) if (!seen.has(c)) { out.push(c); q.push(c); } } } return out; };
/** …the same as identities, for the end: the wrapper's by its record, its tree's read between two readings of that tree */
const jobIds = (id) => jobPids(id).map((p) => idOf(p)).filter((x) => x && jobPids(id).includes(x.pid));
const jobPids = (id) => {
  const out = [], d = path.join(wt, 'data', 'job-logs', String(id));
  let runs = []; try { runs = fs.readdirSync(d); } catch { return out; }
  for (const r of runs) {
    let st = null; try { st = JSON.parse(fs.readFileSync(path.join(d, r, 'pid.json'), 'utf8')); } catch { continue; }
    const pid = Number(st && st.pid), now = pid > 1 ? idOf(pid) : null;
    if (!now || st.starttime == null || String(now.starttime) !== String(st.starttime)) continue;
    for (const p of [pid, ...treeOf(pid)]) if (!out.includes(p)) out.push(p);
  }
  return out;
};
const markedOf = async (id, ms = 8000) => { let out = []; await until(() => (out = jobPids(id)).length > 0, ms, 100); return out; };
const plantInForce = (serverPid, killed, pts) => { const s = starterOf(serverPid); return { starter: s, inForce: !!s && s !== killed && pts != null && ptmxIndexes(s).includes(pts) }; };
const ptsIndexOfStdout = (pid) => { try { const m = /^\/dev\/pts\/(\d+)$/.exec(fs.readlinkSync(`/proc/${pid}/fd/1`)); return m ? Number(m[1]) : null; } catch { return null; } };
const ttyNrOf = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return Number(st.slice(st.lastIndexOf(')') + 2).split(' ')[4]); } catch { return 0; } };
/** every attach CLIENT of one socket: `dtach -a <sock>`, or the `dtach -c <sock>` that created the session and stayed
 *  attached — told from the master (same argv) by its controlling terminal (a master has none) */
const attachClientIds = (sock) => procIds((p) => attachClientsOf(sock).includes(p));   // the same, each with its start: for an end (B-a2fc)
const attachClientsOf = (sock) => fs.readdirSync('/proc').filter((n) => /^\d+$/.test(n)).map(Number)
  .filter((p) => commOf(p) === 'dtach').filter((p) => { const a = argvOf(p); return ['-a', '-c', '-A'].includes(a[1]) && a[2] === sock && ttyNrOf(p) > 0; });

// ── the record writer every leg uses: stamped JSON lines, its progress on disk ──
// `sync` = a blocking TTY write (node's own tty stdout is synchronous — the
// chat-wrapper's shape); in §2+ the stub CLI writes to a PIPE made non-blocking,
// like the real CLI whose writes queue in memory while it keeps working.
const WRITER = path.join(ROOT, 'writer.js');
fs.writeFileSync(WRITER, `
const fs = require('fs');
const prog = process.argv[2]; const every = Number(process.argv[3] || 5); const inlog = process.argv[4] || null; const blockFlag = process.argv[5] || null;
let n = 0; const pad = 'x'.repeat(400);
if (inlog) process.stdin.on('data', (d) => { try { fs.appendFileSync(inlog, String(d)); } catch {} });   // verify r1 ⑥: what reached the program's stdin
setInterval(() => {
  if (blockFlag && fs.existsSync(blockFlag)) { try { fs.writeFileSync(blockFlag + '.blocked', String(n)); } catch {} const nap = new Int32Array(new SharedArrayBuffer(4)); while (fs.existsSync(blockFlag)) Atomics.wait(nap, 0, 0, 5); try { fs.unlinkSync(blockFlag + '.blocked'); } catch {} }   // verify r2 ⑦: a wrapper blocked in a synchronous op reads no stdin and prints nothing — r4456: HELD until the test lifts its flag (never a fixed 8 s), «.blocked» marks the hold
  n++; process.stdout.write(JSON.stringify({ type: 'rec', n, t: Date.now(), pad }) + '\\n'); fs.writeFileSync(prog, n + ' ' + Date.now());
}, every);
`);
const progressOf = (f) => { try { const [n, t] = fs.readFileSync(f, 'utf8').split(' ').map(Number); return { n, t }; } catch { return { n: 0, t: 0 }; } };

/** attach through node-pty from THIS process; returns {p, text(), bytes(), maxN(), minN(), kill()} */
function attach(sock, { paused = false } = {}) {
  const p = nodePty.spawn(DTACH, ['-a', sock, '-E', '-r', 'winch'], { name: 'xterm-256color', cols: 120, rows: 30, env: { ...process.env, TERM: 'xterm-256color' } });
  let buf = '', bytes = 0, maxN = 0, minN = Infinity;
  const seen = new Set();
  p.onData((d) => { bytes += Buffer.byteLength(d); buf = (buf + d).slice(-400000); for (const m of d.matchAll(/"n":(\d+)/g)) { const v = Number(m[1]); if (seen.size < 20000) seen.add(v); if (v > maxN) maxN = v; if (v < minN) minN = v; } });
  let exited = false; p.onExit(() => { exited = true; });   // r14522 (1): its end is a FACT (node-pty reaped it), never a typed settle
  if (paused) { try { p.pause(); } catch { } }
  /** the numbers missing between minN and maxN (a torn line at a cut may hide one number — the parse needs the whole `"n":N`) */
  const gaps = () => { const g = []; for (let v = (minN === Infinity ? 0 : minN); v <= maxN && g.length < 50; v++) if (!seen.has(v)) g.push(v); return g; };
  return { p, pid: p.pid, bytes: () => bytes, maxN: () => maxN, minN: () => (minN === Infinity ? 0 : minN), gaps, text: () => buf, gone: () => exited, kill: () => { try { p.kill(); } catch { } } };
}

// 主开发 r14522 (1): THE PRODUCT'S CLOCKS, read from its modules (never typed here) — a window that stands where the product states
// nothing (§1's raw dtach runs no detector; §5's no-heal decision says nothing) is built from them, its margin named where it stands
const UI_SRC = fs.readFileSync(path.join(REPO, 'src/server/user-input.js'), 'utf8');
const SS_SRC = fs.readFileSync(path.join(REPO, 'src/server/session-stdout.js'), 'utf8');
const ROAD_SRC = fs.readFileSync(path.join(REPO, 'src/server/input-road.js'), 'utf8');   // the silence check and its two clocks live there (B-54e3)
const DETECT_MS = Number((/const STDIN_QUIET_MS = (\d+);/.exec(ROAD_SRC) || [])[1]);
const CONFIRM_MS = Number((/const STDIN_CONFIRM_MS = (\d+);/.exec(ROAD_SRC) || [])[1]);
const REPLAY_MS = Number((/function replayHeldInputs\([\s\S]*?\}, (\d+)\);/.exec(SS_SRC) || [])[1]);
const ATTACH_PROBE_MS = Number((/const ATTACH_PROBE_MS = (\d+);/.exec(SS_SRC) || [])[1]);
// A SECOND MESSAGE TYPED INSIDE THE FIRST ONE'S WINDOW (⑥ and ⑧) — the one clock no fact can place: the event it must follow (the
// first heal, then its replay) comes AFTER it is sent. The first heal comes CONFIRM_MS after the first stage and its replay REPLAY_MS
// after that; SPACING_MARGIN_MS past the replay the second detector asks, so by then the heal's new attach has spoken and the replay
// has landed; and the whole stays inside DETECT_MS, so the second message is typed while the first one's detector has not judged
// (the bridge still swallows it). At today's clocks: the release's 2 s
const SPACING_MARGIN_MS = 900, SPACING = CONFIRM_MS + REPLAY_MS + SPACING_MARGIN_MS;
ok(DETECT_MS > 0 && CONFIRM_MS > 0 && REPLAY_MS > 0 && ATTACH_PROBE_MS > 0 && SPACING < DETECT_MS, `the product's clocks, read from its modules: the detector's first stage ${DETECT_MS} ms, its confirm ${CONFIRM_MS} ms (src/server/input-road.js), the heal's replay ${REPLAY_MS} ms, the attach probe's window ${ATTACH_PROBE_MS} ms (src/server/session-stdout.js); the second message's spacing ${SPACING} ms (confirm + replay + a margin of ${SPACING_MARGIN_MS} ms) inside the first stage`);

// ═══ §1 THE PREMISE on raw dtach + node-pty ═══════════════════════════════════
console.log('\n§1 the premise — the leak, the orphan, the dead attach, the cure\'s order (raw dtach 0.9 + node-pty, no server)');
{
  const sock = path.join(ROOT, 'cw-raw');
  const prog = path.join(ROOT, 'raw.prog');
  const INLOG = path.join(ROOT, 'raw.in'), RAWBLOCK = path.join(ROOT, 'raw.block');   // r4456: ⑥'s program can be HELD (its block flag)
  // r14522 (1)/(3): a §1 wait waits on a FACT — a record, a preamble, a client's reaped end, the writer's stall — bounded at 15 s, its
  // expiry a named line printing what it waited for and what it read
  const seen1 = async (what, pred, read = () => '') => { if (!(await until(pred, 15000, 20))) ok(false, `§1 harness: ${what} — not seen within 15 s (read: ${read()})`); };
  // THE WRITER'S STALL, read off its own progress stamp (its count and the time of its last record): it writes one every RAW_TICK_MS,
  // so a stamp STALL_SEEN_MS old is a hundred ticks missed — a blocked tty write, never a late timer (a loaded box's timer lateness
  // stays far under it: the margin, named). A stall is an absence — no event states it — so this window is the writer's own tick × 100
  const RAW_TICK_MS = 5, STALL_SEEN_MS = RAW_TICK_MS * 100;
  const stalled = (what) => seen1(`${what}: the writer stalled (its stamp ${STALL_SEEN_MS} ms old)`, () => { const q = progressOf(prog); return q.t > 0 && Date.now() - q.t >= STALL_SEEN_MS; }, () => { const q = progressOf(prog); return `its last record ${q.n}, ${q.t ? Date.now() - q.t : '—'} ms ago`; });
  execFileSync(DTACH, ['-n', sock, '-E', '-r', 'none', process.execPath, WRITER, prog, String(RAW_TICK_MS), INLOG, RAWBLOCK]);
  letGo.push(() => rawIds(sock, prog));   // this run's own socket and progress file
  await until(() => fs.existsSync(sock), 3000);
  const healthy = attach(sock);
  await seen1('a healthy attach streams more than 20 records', () => healthy.maxN() > 20, () => `${healthy.maxN()} seen`);
  healthy.kill();
  await seen1('the healthy attach\'s client ended', () => healthy.gone(), () => `client ${healthy.pid}`);
  ok(healthy.maxN() > 20, `precondition: a healthy attach streams the writer's records (${healthy.maxN()} seen)`);

  // THE OLD SERVER: a node process that attaches through node-pty, then spawns a
  // long-lived child the way the server spawns a job or a mount, then dies by SIGKILL.
  const OLD = path.join(ROOT, 'oldserver.js');
  fs.writeFileSync(OLD, `
const pty = require(${JSON.stringify(path.join(REPO, 'node_modules/node-pty'))});
const cp = require('child_process'); const fs = require('fs'); const PI = require(${JSON.stringify(path.join(REPO, 'src/proc-identity.js'))});
const a = pty.spawn(${JSON.stringify(DTACH)}, ['-a', ${JSON.stringify(sock)}, '-E', '-r', 'winch'], { name: 'xterm-256color', cols: 120, rows: 30, env: process.env });
let maxN = 0; a.onData((d) => { for (const m of d.matchAll(/"n":(\\d+)/g)) { const v = Number(m[1]); if (v > maxN) maxN = v; } });   // verify r2: the last record the OLD server consumed
setInterval(() => { try { fs.writeFileSync(${JSON.stringify(path.join(ROOT, 'old.max'))}, String(maxN)); } catch {} }, 20);
setTimeout(() => {
  const h = cp.spawn('sleep', ['600'], { detached: true, stdio: 'ignore', cwd: ${JSON.stringify(ROOT)} }); h.unref();   // NOTHING passes the fd: it is inherited
  fs.writeFileSync(${JSON.stringify(path.join(ROOT, 'old.json'))}, JSON.stringify({ client: a.pid, holder: h.pid, born: { client: PI.identityOf(a.pid), holder: PI.identityOf(h.pid) } }));   // B-a2fc: each with its start, read by the process that started it
  setTimeout(() => process.kill(process.pid, 'SIGKILL'), 300);
}, 500);
`);
  spawnSync(process.execPath, [OLD], { stdio: 'ignore', timeout: 10000 });
  const old = JSON.parse(fs.readFileSync(path.join(ROOT, 'old.json'), 'utf8'));
  await stalled('the orphan formed');   // was a typed 2.5 s settle
  const clientPts = ptsIndexOfStdout(old.client);
  ok(clientPts != null && verdictOf(ptmxIndexes(old.holder).includes(clientPts)),
    `① THE LEAK: a child spawned AFTER the attach holds the attach's pty master (holder ${old.holder} holds ptmx tty-index ${clientPts}) — node-pty's forkpty master has no FD_CLOEXEC`,
    `holder ptmx: ${JSON.stringify(ptmxIndexes(old.holder))}, client pts: ${clientPts}`);
  const pp = ppidOf(old.client);
  ok(gateOf(alive(old.client)) && pp !== null,
    `② THE ORPHAN: the old server died by SIGKILL and its dtach -a client lives on (pid ${old.client}, reparented to ${pp} ${commOf(pp)}) — the master it writes to never hung up`);
  const v = BL.orphanAttachVerdict({ argv: argvOf(old.client), ppid: pp, parentComm: commOf(pp), ttyNr: ttyNrOf(old.client), socketsDir: ROOT, selfPid: process.pid });
  ok(v.orphan === true && v.socket === sock, `…and the PURE verdict on its REAL /proc row says orphan (${v.why})`, JSON.stringify(v));
  const p1 = progressOf(prog); await sleep(1200); const p2 = progressOf(prog);
  ok(p2.n === p1.n, `③ THE STALL: the writer inside the session is BLOCKED (record ${p1.n} → ${p2.n} in 1.2 s) — the master waits for the stuck orphan`);

  const fresh = attach(sock);
  // the window IS the product's: the attach probe's own ATTACH_PROBE_MS (read above, from its module) — what an attach shows inside
  // it is what the probe judges; no margin (the reading is the probe's window, not a guess at it)
  await sleep(ATTACH_PROBE_MS);
  ok(fresh.bytes() <= 6 && fresh.maxN() === 0,
    `④ THE DEAD BRIDGE: a fresh attach gets only its own ${fresh.bytes()}-byte clear-screen preamble in the attach probe's ${ATTACH_PROBE_MS} ms and no record — what the 09-09 attach probe reads as alive`,
    JSON.stringify(fresh.text().slice(0, 80)));
  const frozenAt = progressOf(prog).n;
  // THE CURE'S ORDER: the attach is already connected — end the orphan now.
  endKnown(old.born.client, 'the first orphan');
  const flowed = await until(() => fresh.maxN() > frozenAt + 50, 5000);
  ok(verdictOf(flowed), `⑤ attach FIRST, then end the orphan: the stuck attach is freed (records ${fresh.minN()}…${fresh.maxN()}, the writer was frozen at ${frozenAt})`);
  // The master held ONE read (≤ 4096 bytes) when the orphan died and drops it — that read is OLDER than everything still
  // in the pty's buffer, so what the writer wrote up to the freeze and after it arrives whole and in order.
  ok(fresh.minN() > 0 && fresh.minN() <= frozenAt && fresh.gaps().length <= 1,
    `…nothing the blocked writer wrote is lost: one unbroken run from ${fresh.minN()} (≤ the frozen ${frozenAt} — the pty's own buffer came through) to ${fresh.maxN()} (gaps: ${JSON.stringify(fresh.gaps())} — one torn line at the cut at most)`);
  // THE HOLE (verify r2, MEASURED): between the last record the OLD server consumed and the first the new client
  // receives lie the records the dead client swallowed (its pty + socket buffers) and the master's one held chunk —
  // never live, never in the catch-up's count; the CLI's own transcript / the wrapper's .buf hold them (the slab).
  const oldMax = Number((() => { try { return fs.readFileSync(path.join(ROOT, 'old.max'), 'utf8'); } catch { return '0'; } })());
  const hole = fresh.minN() - oldMax - 1;
  ok(oldMax > 0 && hole >= 0 && hole * 430 < 400e3,
    `THE HOLE a dead client swallows is bounded by its buffers: ${hole} record(s) (~${Math.round(hole * 430 / 1024)} KB) between the old server's last record ${oldMax} and the new client's first ${fresh.minN()} — in the transcript and the .buf, never live, never counted by the card`);
  fresh.kill();
  // CONTROL of the order: end the orphan FIRST, attach after — dtach discards every read while no client is attached.
  await seen1('the freed attach\'s client ended', () => fresh.gone(), () => `client ${fresh.pid}`);   // was a typed 300 ms
  const OLD2 = OLD.replace('.js', '2.js');
  fs.writeFileSync(OLD2, fs.readFileSync(OLD, 'utf8').replace(path.join(ROOT, 'old.json'), path.join(ROOT, 'old2.json')));
  spawnSync(process.execPath, [OLD2], { stdio: 'ignore', timeout: 10000 });
  const old2 = JSON.parse(fs.readFileSync(path.join(ROOT, 'old2.json'), 'utf8'));
  await stalled('the second orphan formed');   // was a typed 2.5 s settle
  const frozen2 = progressOf(prog).n;
  endKnown(old2.born.client, 'the second orphan');
  await sleep(400);                               // the gap a kill-then-attach order leaves (a spawn takes about this long under load)
  const late = attach(sock);
  await until(() => late.maxN() > 0, 4000);
  ok(late.minN() - frozen2 > 12, `CONTROL (the other order): end the orphan first, attach 400 ms later — ${late.minN() - frozen2 - 1} record(s) the unblocked writer poured out meanwhile are DISCARDED by the master (no client attached)`);
  late.kill();
  await seen1('the late attach\'s client ended', () => late.gone(), () => `client ${late.pid}`);   // was a typed 300 ms (below)
  // ⑥ THE DETECTOR'S RE-SEND (verify r1): a client that CONNECTED (it spoke its preamble) but was never attached
  // forwards the input into the master's socket queue, and the master reads that queue — attach, then the pushes —
  // AFTER the client dies: the input lands ONCE. The broken-stdin detector used to re-send it through the new
  // attach: TWICE (the 15:05 shape, reproduced). It re-sends only through a bridge that never spoke now.
  const OLD3 = OLD.replace('.js', '3.js');
  fs.writeFileSync(OLD3, fs.readFileSync(OLD, 'utf8').replace(path.join(ROOT, 'old.json'), path.join(ROOT, 'old3.json')));
  spawnSync(process.execPath, [OLD3], { stdio: 'ignore', timeout: 10000 });
  const old3 = JSON.parse(fs.readFileSync(path.join(ROOT, 'old3.json'), 'utf8'));
  await stalled('the third orphan formed');   // was a typed 2.5 s settle
  const typed = (mark) => { try { return (fs.readFileSync(INLOG, 'utf8').match(new RegExp(mark, 'g')) || []).length; } catch { return 0; } };
  const c1 = attach(sock);
  await seen1('the fresh attach\'s client spoke its preamble (connected)', () => c1.bytes() > 0, () => `${c1.bytes()} bytes`);   // was a typed 1 s
  ok(c1.bytes() <= 6 && verdictOf(alive(old3.client)), `⑥ setup: a fresh attach is connected but not attached (${c1.bytes()} bytes) while the orphan ${old3.client} holds the master — the stuck-master shape`);
  // the detector's window, modelled on raw dtach (no detector runs here, so nothing states it): the product's own first stage
  // DETECT_MS (read above, from its module), no margin — the reading is what the detector sees inside it; the second message and the
  // pointer line typed INSIDE it at SPACING (verify r2's placement; its words where SPACING is built)
  const t6 = Date.now(); c1.p.write('VSTYPED-once\r'); await sleep(SPACING);           // no ack, no byte…
  c1.p.write('VSTYPED-two\r'); c1.p.write('{"type":"_frame_file","path":"/x/VSPTR.json"}\r'); await sleep(Math.max(0, DETECT_MS - (Date.now() - t6)));   // verify r2: a second message and an image paste's pointer line typed INSIDE the window
  ok(typed('VSTYPED-once') === 0 && typed('VSTYPED-two') === 0 && typed('VSPTR') === 0 && c1.maxN() === 0, `⑥ setup: the detector's ${DETECT_MS} ms later none of the three inputs has reached the program and no record reached the client (the master never read the unattached client)`);
  c1.kill(); const c2 = attach(sock);                        // the heal's order: kill the old client, spawn the new one
  await until(() => c2.maxN() > 0, 4000);
  // r4456 (the flake census, round 2): each landing below is judged once it HAS landed (a 15 s bound, its expiry a named line), never at
  // a guessed 1.5 s; a duplicate is ruled out by an ORDER FACT (the control's later re-send lands after all of the dead client's queue)
  if (!(await until(() => typed('VSTYPED-once') >= 1 && typed('VSTYPED-two') >= 1 && typed('VSPTR') >= 1, 15000))) ok(false, '⑥ harness: the dead client\'s queued inputs never reached the program within 15 s of the heal');
  ok(typed('VSTYPED-once') === 1, `⑥ the queued input landed ONCE through the dead client's socket queue (${typed('VSTYPED-once')}×) — nothing to re-send`);
  const inOrder = (() => { try { return fs.readFileSync(INLOG, 'utf8').replace(/\r/g, '\n'); } catch { return ''; } })();
  ok(typed('VSTYPED-two') === 1 && typed('VSPTR') === 1 && verdictOf(/VSTYPED-once\nVSTYPED-two\n\{"type":"_frame_file","path":"\/x\/VSPTR.json"\}\n/.test(inOrder)),
    `⑥ …and so did the second message and the frame-file pointer line, in order, once each (two=${typed('VSTYPED-two')}× ptr=${typed('VSPTR')}×) — one image, not two`, JSON.stringify(inOrder.slice(0, 160)));
  // PLACED (law 1): the program HELD (its block flag: it reads no stdin) — the OLD 1.5 s wait reads the re-send not landed
  fs.writeFileSync(RAWBLOCK, '1');
  if (!(await until(() => fs.existsSync(RAWBLOCK + '.blocked'), 5000))) ok(false, '⑥ harness: the program never took its hold within 5 s');
  c2.p.write('VSTYPED-once\r'); await sleep(1500);   // the old wait, read under the hold
  const oldOnce = typed('VSTYPED-once');
  ok(oldOnce === 1, `⑥ PLACED: with the program held, the OLD 1.5 s wait reads the re-send not landed (${oldOnce}×) — the control on a clock would read red with the fault present`);
  fs.rmSync(RAWBLOCK, { force: true });   // the hold ends
  if (!(await until(() => typed('VSTYPED-once') >= 2, 15000))) ok(false, '⑥ harness: the re-send through the new attach never reached the program within 15 s of its hold\'s end');
  ok(typed('VSTYPED-once') === 2, `⑥ CONTROL: re-sending it through the new attach — what the detector did before verify r1 — delivers it TWICE (${typed('VSTYPED-once')}×)`);
  ok(typed('VSTYPED-two') === 1 && typed('VSPTR') === 1, `⑥ …and the second message and the pointer line are still once each after it landed (an order fact: nothing of the dead client's queue came later) (two=${typed('VSTYPED-two')}× ptr=${typed('VSPTR')}×)`);
  c2.kill();
  endKnown(old3.born.client, 'the third orphan');
  for (const [o, n] of [[old, 'first'], [old2, 'second'], [old3, 'third']]) endKnown(o.born.holder, `the ${n} holder`);
  for (const id of attachClientIds(sock)) endKnown(id, 'an attach client of §1');
  // ⑦ THE OTHER SHAPE the re-send rule must get right (verify r2): a HEALTHY master whose wrapper is blocked in a
  // synchronous op for 8 s (a huge .buf persist on a slow disk) — it reads no stdin and prints nothing, so the
  // detector fires (no ack, no byte) on a bridge that HAD spoken. The input already sits in the program's pty queue
  // through the attached client: the detector's sequence (kill the client, attach anew, re-send nothing) lands it
  // ONCE; the old unconditional re-send landed it TWICE here too.
  for (const resend of [false, true]) {
    const tag = resend ? 'B-ctl' : 'B';
    const sockB = path.join(ROOT, 'cw-raw-' + tag), progB = path.join(ROOT, tag + '.prog'), inB = path.join(ROOT, tag + '.in'), flag = path.join(ROOT, tag + '.block');
    execFileSync(DTACH, ['-n', sockB, '-E', '-r', 'none', process.execPath, WRITER, progB, String(RAW_TICK_MS), inB, flag]);
    await until(() => fs.existsSync(sockB), 3000);
    const b1 = attach(sockB); await until(() => b1.maxN() > 5, 4000);
    fs.writeFileSync(flag, '1');   // the wrapper is blocked from its next tick, HELD until the flag is lifted (r4456)
    if (!(await until(() => fs.existsSync(flag + '.blocked'), 5000))) ok(false, `⑦ harness (${tag}): the writer never took its hold within 5 s`);
    // the hold is a FACT (its «.blocked» mark): the writer's count read at it, and read again at the window's end — never a typed
    // 500 ms of its own
    const f1 = progressOf(progB).n;
    const typedB = () => { try { return (fs.readFileSync(inB, 'utf8').match(/VSTYPED-B/g) || []).length; } catch { return 0; } };
    const sentB = () => { try { return /VSSENT-B/.test(fs.readFileSync(inB, 'utf8')); } catch { return false; } };
    b1.p.write('VSTYPED-B\r'); await sleep(DETECT_MS);               // the detector's first stage, read from its module (no detector runs here: nothing states it), no margin
    const f2 = progressOf(progB).n;
    const quietSetup = f1 === f2 && typedB() === 0 && b1.maxN() > 5;
    b1.kill(); const b2 = attach(sockB);
    if (resend) { await sleep(500); try { b2.p.write('VSTYPED-B\r'); } catch { } }   // what the detector did before verify r1
    if (resend) {   // PLACED (law 1): the old wait (6.5 s after the attach), read while the writer is still held
      await sleep(6000);
      const oldB = typedB();
      ok(oldB === 0, `⑦ PLACED: with the writer held past it, the OLD 6.5 s wait reads the input ${oldB}× — the control on a clock would read red with the fault present`);
    }
    // r4510 (the round's should): the new attach is UP while the wrapper is still held (its client spoke its first bytes) before the hold ends
    if (!(await until(() => b2.bytes() > 0, 5000))) ok(false, `⑦ harness (${tag}): the new attach's client never spoke within 5 s`);
    fs.rmSync(flag, { force: true });   // the hold ends: the wrapper's synchronous op is over
    try { b2.p.write('VSSENT-B\r'); } catch { }   // an ORDER FACT: everything typed before it lands before it
    if (!(await until(() => sentB(), 15000))) ok(false, `⑦ harness (${tag}): the order mark typed after the hold never reached the program within 15 s`);
    const streams = await until(() => b2.maxN() > 0, 15000);
    if (!resend) ok(gateOf(quietSetup) && typedB() === 1 && verdictOf(streams), `⑦ a HEALTHY master, the wrapper blocked (writer ${f1}→${f2}, nothing typed reached it in the detector's ${DETECT_MS} ms): the fix's sequence lands the input ONCE (${typedB()}×) and the new attach streams`);
    else ok(gateOf(quietSetup) && typedB() === 2, `⑦ CONTROL: the old re-send through the new attach lands it TWICE here too (${typedB()}×) — the rule is right in both shapes`);
    b2.kill(); for (const id of attachClientIds(sockB)) endKnown(id, `an attach client of ⑦ (${tag})`);
    endNow(`⑦'s raw session (${tag})`, rawIds(sockB, progB));
  }
  endLetGo('§1, its raw master and its writer');
}

// ═══ §5 B-c20d — A NEVER-SPOKE BRIDGE HOLDS EVERY INPUT; THE TERMINAL HEAL REPAINTS (raw dtach + the REAL session-stdout + user-input) ═══
// Found by verify r2 (held): the detector re-sent only ITS OWN input through a bridge that never spoke, and a SECOND
// message typed inside the first one's 5 s was never re-sent — the first re-send's ack (or the new attach's bytes)
// ended the second detector. And a terminal's clients kept the hole a dead client swallowed until a reload: the
// healer never repainted the .buf tail (the onExit ladder's re-attach does). The never-spoke bridge = the device
// channel that never opened: a duck that relays nothing. CONTROLS: copies of the real modules with b924041f's rule.
console.log('\n§5 B-c20d — a never-spoke bridge holds every input for the heal (in order); the terminal heal repaints the .buf tail');
{
  const MUT = mutantCopies('dbridge', REPO);
  const preSS = editAnchor(editAnchor(SS_SRC, "function reattachLocalPty(id, session, why, { kind = 'reattach' } = {}) {", "function reattachLocalPty(id, session, why, { kind = 'reattach', resend = null } = {}) {", "src/server/session-stdout.js"),
    'const replay = takeHeldInputs(session);', 'const replay = resend != null ? [resend] : [];', "src/server/session-stdout.js");
  const preUI = editAnchor(UI_SRC, 'heal: (why) => reattachLocalPty(sessionId, session, why) });', 'heal: (why, neverSpoke) => reattachLocalPty(sessionId, session, why, { resend: neverSpoke ? payloadLine : null }) });', "src/server/user-input.js");   // the detector itself lives in src/server/input-road.js (B-54e3), what a heal is told stays the sender's
  const noPaint = editAnchor(SS_SRC, /^\s*repaintFromBuf\(id, session\);[^\n]*\n/m, '', "src/server/session-stdout.js");
  ok(gateOf(/resend != null \? \[resend\]/.test(preSS)) && gateOf(/\{ resend: neverSpoke \? payloadLine : null \}/.test(preUI)) && noPaint !== SS_SRC, 'control setup: the pre-fix copies re-send the detector\'s OWN input only (b924041f\'s rule), the no-repaint copy lost exactly the healer\'s repaint line');
  const BUFS = path.join(ROOT, 'c20d-bufs'); fs.mkdirSync(BUFS, { recursive: true });
  const makeEng = (mod) => {
    const activeSessions = new Map(), frames = [];
    const eng = mod.create({ rootDir: REPO, BUFFERS_DIR: BUFS, META_DIR: path.join(ROOT, 'c20d-meta'), DTACH_CMD: DTACH, USAGE_SCANNER_PATH: '',
      CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions, engine: {}, checkClaudeGoalStatus() { },
      broadcastToSession: (s, id, m) => frames.push(m), broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { },
      daemonPtyShim: (h) => h, agentEnv: () => process.env, sbSeenFirst() { }, getDeviceMgr: () => null, getHosts: () => null, getUsageHistory: () => null,
      getTelemetry: () => null, getNoConvoRef: () => null, getDeliver: () => null, getPages: () => null, getPermissionRules: () => null });
    return { eng, activeSessions, frames };
  };
  // r4456 (the flake census, round 2 — the same shape as ⑥/⑦): each scene below waits for the landing its verdict counts, never a
  // guessed span; r14522: its absence / «once» reading no longer stands on the old span as a floor — on the decision below
  // 主开发 r14522 (1): THE DETECTOR'S OWN DECISION, read off what it ASKS — it states nothing when it decides «not silent», but its
  // first stage (DETECT_MS) and its confirm (CONFIRM_MS) each ask the sender's injected liveness question ptyQuietSince(session,
  // sentAt) for the send they judge: «quiet» at the first ask is followed by the confirm's ask, «spoke» ends it there; a heal is the
  // reattach the confirm then calls, in that same turn. A send's detector has DECIDED when its first ask answered «spoke» or its
  // second ask came (its silent() asks only while no _stdin_ack came: the WRITER of these scenes never sends one, so every judgement
  // asks — and a judgement missed is a wait that expires by name, never a pass). The bound of every wait is the product's clocks
  // (read above, from its modules) plus 15 s, its expiry a named line
  const BOUND = DETECT_MS + CONFIRM_MS + REPLAY_MS + 15000;
  const asksOf = () => { const asks = []; return { asks, wrap: (fn) => (s, since) => { const quiet = fn(s, since); asks.push({ since, quiet, at: Date.now() }); return quiet; } }; };
  const decided = (asks, t) => { const mine = asks.filter((a) => a.since >= t && a.since - t < 250); return mine.length >= 2 || (mine.length === 1 && mine[0].quiet === false); };
  const asksSaid = (asks, t0) => asks.map((a) => `${a.since - t0}:${a.quiet ? 'quiet' : 'spoke'}@${a.at - t0}`).join(' ');
  const waited = async (what, pred) => { const okd = await until(pred, BOUND, 50); if (!okd) ok(false, `§5 harness: ${what} — not reached within ${BOUND} ms (the product's clocks + 15 s)`); return okd; };
  const deadDuck = () => { const d = { _daemon: true, pid: -1, wrote: [], onData: () => ({ dispose() { } }), onExit: () => ({ dispose() { } }), write: (x) => d.wrote.push(x), resize() { }, kill() { } }; return d; };
  const adapterRegistry = { get: () => ({ formatChatInput: (t) => ({ stdinPayload: JSON.stringify({ type: 'user', text: t }), userMsg: null }) }) };
  const twoMessages = async (SSmod, UImod, tag) => {
    const sock = path.join(ROOT, 'cw-c20d-' + tag), inlog = path.join(ROOT, 'c20d-' + tag + '.in');
    execFileSync(DTACH, ['-n', sock, '-E', '-r', 'none', process.execPath, WRITER, path.join(ROOT, 'c20d-' + tag + '.prog'), '50', inlog]);
    await until(() => fs.existsSync(sock), 3000);
    const { eng, activeSessions } = makeEng(SSmod);
    const id = 'sess-c20d-' + tag;
    const session = { mode: 'chat', backend: 'vs-c20d', clients: new Map(), buffer: '', socketPath: sock, cwd: ROOT };
    activeSessions.set(id, session);
    const dead = deadDuck();
    eng.setupSessionPty(session, id, dead);
    const Q = asksOf();
    const send = UImod.createUserInputSender({ activeSessions, adapterRegistry, BUFFERS_DIR: BUFS, broadcastToSession() { }, feedLive() { }, autoResume: null,
      reattachLocalPty: eng.reattachLocalPty, ptyQuietSince: Q.wrap(eng.ptyQuietSince), writeSessionInput: eng.writeSessionInput, log() { } }).send;
    // THE SPACING IS PLACED, NOT A WAIT (r14522 (1); its words where SPACING is built): typed before the first one's detector judges,
    // judged after the first one's heal and replay — the event it must follow comes after it is sent, so no fact can place it
    const t1 = Date.now(); const r1 = send(id, 'VSC20D-one'); await sleep(SPACING);
    const t2 = Date.now(); const r2 = send(id, 'VSC20D-two');                       // INSIDE the first message's DETECT_MS
    const seen8 = (m) => { try { return (fs.readFileSync(inlog, 'utf8').match(new RegExp(m, 'g')) || []).length; } catch { return 0; } };
    // the fact: BOTH detectors have decided (and the replay it asks for has landed) — then the verdict; nothing can send either
    // message again after both decided (the heal's replay is the only other sender, and it ran)
    await waited(`⑧ (${tag}) both detectors decided and the replay landed`, () => decided(Q.asks, t1) && decided(Q.asks, t2) && seen8('VSC20D-one') >= 1 && (tag !== 'fix' || seen8('VSC20D-two') >= 1));
    const text = (() => { try { return fs.readFileSync(inlog, 'utf8'); } catch { return ''; } })();
    const n = (m) => (text.match(new RegExp(m, 'g')) || []).length;
    const out = { sent: !!(r1.ok && r2.ok), deadGot: dead.wrote.length, healed: session.pty !== dead, one: n('VSC20D-one'), two: n('VSC20D-two'), inOrder: text.indexOf('VSC20D-one') >= 0 && text.indexOf('VSC20D-one') < text.indexOf('VSC20D-two'), asks: asksSaid(Q.asks, t1), second: t2 - t1 };
    activeSessions.delete(id); try { session.pty?.kill?.(); } catch { }
    endNow(`⑧'s raw session (${tag})`, rawIds(sock, path.join(ROOT, 'c20d-' + tag + '.prog')));
    return out;
  };
  const fx = await twoMessages(require(path.join(REPO, 'src/server/session-stdout.js')), require(path.join(REPO, 'src/server/user-input.js')), 'fix');
  ok(gateOf(fx.sent) && fx.deadGot === 2 && verdictOf(fx.healed), `⑧ setup: both messages went into a bridge that never spoke (${fx.deadGot} writes swallowed) and the detector healed it`, JSON.stringify(fx));
  ok(fx.one === 1 && fx.two === 1 && verdictOf(fx.inOrder), `⑧ B-c20d: the heal replays EVERY input the never-spoke bridge was handed — the second message typed inside the first one's 5 s lands too, once each, in order (one=${fx.one}× two=${fx.two}×)`, JSON.stringify(fx));
  const ct = await twoMessages(MUT.load('src/server/session-stdout.js', preSS, 'pre'), MUT.load('src/server/user-input.js', preUI, 'pre'), 'ctl');
  ok(gateOf(ct.sent) && gateOf(ct.healed) && ct.one === 1 && ct.two === 0, `⑧ CONTROL (b924041f's rule): the detector re-sends only its own input — the second message is LOST (one=${ct.one}× two=${ct.two}×)`, JSON.stringify(ct));
  const repaint = async (SSmod, tag) => {
    const sock = path.join(ROOT, 'cw-c20dt-' + tag);
    execFileSync(DTACH, ['-n', sock, '-E', '-r', 'none', process.execPath, WRITER, path.join(ROOT, 'c20dt-' + tag + '.prog'), '600000']);
    await until(() => fs.existsSync(sock), 3000);
    const id = 'sess-c20dt-' + tag;
    fs.writeFileSync(path.join(BUFS, id + '.buf'), 'VSHOLE-before\r\nVSHOLE-swallowed-by-the-dead-client\r\n');   // the wrapper's tee holds what the dead client swallowed
    const { eng, activeSessions, frames } = makeEng(SSmod);
    const session = { mode: 'terminal', backend: 'shell', clients: new Map(), buffer: '', socketPath: sock, cwd: ROOT };
    activeSessions.set(id, session);
    eng.setupSessionPty(session, id, deadDuck());
    const healed = eng.reattachLocalPty(id, session, 'test: the watch heals a terminal');
    const painted = () => frames.some((f) => f.type === 'output' && /^\x1b\[2J\x1b\[3J\x1b\[H/.test(f.data || '') && /VSHOLE-swallowed-by-the-dead-client/.test(f.data || ''));
    // NO FLOOR (r14522 (1)): the heal repaints SYNCHRONOUSLY (repaintFromBuf runs inside reattachLocalPty, before it returns) —
    // when it returned the fact is there or it never comes: the .buf's text reaches a frame or session.buffer only through that
    // repaint (the new attach's program prints nothing of it). The fix's read still waits, bounded, should the repaint move off
    // the call; the control reads at once
    if (tag === 'fix') await waited(`⑨ (${tag}) the repaint`, () => painted() && /VSHOLE-swallowed/.test(session.buffer));
    const out = { healed, painted: painted(), buffer: /VSHOLE-swallowed/.test(session.buffer) };
    activeSessions.delete(id); try { session.pty?.kill?.(); } catch { }
    endNow(`⑨'s raw session (${tag})`, rawIds(sock, path.join(ROOT, 'c20dt-' + tag + '.prog')));
    return out;
  };
  const rp = await repaint(require(path.join(REPO, 'src/server/session-stdout.js')), 'fix');
  ok(gateOf(rp.healed) && gateOf(rp.painted) && verdictOf(rp.buffer), '⑨ B-c20d: a terminal heal repaints the .buf tail to its clients (clear + the hole the dead client swallowed) and re-seeds session.buffer — no reload needed', JSON.stringify(rp));
  const rc = await repaint(MUT.load('src/server/session-stdout.js', noPaint, 'nopaint'), 'ctl');
  ok(gateOf(rc.healed) && !rc.painted && !rc.buffer, '⑨ CONTROL: without the repaint the clients keep the hole until a reload (the pre-fix healer)', JSON.stringify(rc));
  // ⑩ verify r1: a never-spoke bridge that EXITS on its own (a device link that died before its preamble) — the onExit
  // ladder re-attaches at 1 s, and the inputs it was holding ride that re-attach. CONTROL: a copy without the carry (the
  // lane's first cut) re-attaches and the held message is gone.
  const noCarry = editAnchor(editAnchor(SS_SRC, /^\s*const carry = takeHeldInputs\(session\);[^\n]*\n/m, '', "src/server/session-stdout.js"), /^\s*if \(carry\.length\) session\._bridgeHeldInputs = [^\n]*\n/m, '', "src/server/session-stdout.js");
  const exitLadder = async (SSmod, tag) => {
    const sock = path.join(ROOT, 'cw-c20dx-' + tag), inlog = path.join(ROOT, 'c20dx-' + tag + '.in');
    execFileSync(DTACH, ['-n', sock, '-E', '-r', 'none', process.execPath, WRITER, path.join(ROOT, 'c20dx-' + tag + '.prog'), '300', inlog]);
    await until(() => fs.existsSync(sock), 3000);
    const { eng, activeSessions } = makeEng(SSmod);
    const id = 'sess-c20dx-' + tag;
    const session = { mode: 'chat', backend: 'vs-c20d', clients: new Map(), buffer: '', socketPath: sock, cwd: ROOT };
    activeSessions.set(id, session);
    const exits = new Set();
    const dead = { ...deadDuck(), onExit: (cb) => { exits.add(cb); return { dispose() { exits.delete(cb); } }; } };
    eng.setupSessionPty(session, id, dead);
    const Q = asksOf();
    const send = require(path.join(REPO, 'src/server/user-input.js')).createUserInputSender({ activeSessions, adapterRegistry, BUFFERS_DIR: BUFS, broadcastToSession() { }, feedLive() { }, autoResume: null,
      reattachLocalPty: eng.reattachLocalPty, ptyQuietSince: Q.wrap(eng.ptyQuietSince), writeSessionInput: eng.writeSessionInput, log() { } }).send;
    // the bridge exits once it HOLDS the input (the fact: it was handed the write), never after a typed 1.5 s — the ladder's step
    // reads whether that attach ever connected and how it ended, never how long it lived
    const t10 = Date.now(); const r = send(id, 'VSC20DX-one');
    await waited(`⑩ (${tag}) the bridge was handed the input`, () => dead.wrote.length >= 1);
    for (const cb of [...exits]) cb({ exitCode: 0 });   // the bridge exits having forwarded nothing
    const seen10 = () => { try { return (fs.readFileSync(inlog, 'utf8').match(/VSC20DX-one/g) || []).length; } catch { return 0; } };
    // the facts: the ladder re-attached and the detector DECIDED (the re-attach's program speaks, so its first ask reads «spoke»
    // and nothing is healed — gated below: a heal would replay the input on a road this scene does not judge); with the carry
    // (fix) the input landed. After those nothing can send it again: the carry rode the one re-attach, no heal was made
    await waited(`⑩ (${tag}) the ladder re-attached and the detector decided${tag === 'fix' ? ', the carried input landed' : ''}`, () => !!session.pty && session.pty !== dead && decided(Q.asks, t10) && (tag !== 'fix' || seen10() >= 1));
    const text = (() => { try { return fs.readFileSync(inlog, 'utf8'); } catch { return ''; } })();
    const mine10 = Q.asks.filter((a) => a.since >= t10 && a.since - t10 < 250);
    const out = { sent: r.ok, reattached: !!session.pty && session.pty !== dead, noHeal: mine10.length === 1 && mine10[0].quiet === false, one: (text.match(/VSC20DX-one/g) || []).length, asks: asksSaid(Q.asks, t10) };
    activeSessions.delete(id); try { session.pty?.kill?.(); } catch { }
    endNow(`⑩'s raw session (${tag})`, rawIds(sock, path.join(ROOT, 'c20dx-' + tag + '.prog')));
    return out;
  };
  const xf = await exitLadder(require(path.join(REPO, 'src/server/session-stdout.js')), 'fix');
  ok(gateOf(xf.sent) && gateOf(xf.reattached) && gateOf(xf.noHeal) && xf.one === 1, `⑩ verify r1: a never-spoke bridge that EXITS hands its held input to the onExit ladder's re-attach — it lands once (one=${xf.one}×)`, JSON.stringify(xf));
  const xc = await exitLadder(MUT.load('src/server/session-stdout.js', noCarry, 'nocarry'), 'ctl');
  ok(SS_SRC.length - noCarry.length > 200 && gateOf(xc.sent) && gateOf(xc.reattached) && gateOf(xc.noHeal) && xc.one === 0, `⑩ CONTROL (no carry — the lane's first cut): the ladder re-attaches and the held message is LOST (one=${xc.one}×)`, JSON.stringify(xc));
  // ⑪ verify r1: a heal racing the bridge's first byte — a real attach connects and forwards the input during a 6 s
  // event-loop stall, and the loop's next turn runs the TIMERS phase before the poll phase that reads its preamble.
  // The detector's confirm stage judges after that poll phase. CONTROL: a copy that judges at once replays the input
  // the bridge already forwarded — the CLI gets it twice (a second billed turn; b924041f's detector did the same).
  const noConfirm = editAnchor(editAnchor(fs.readFileSync(path.join(REPO, 'src/server/input-road.js'), 'utf8'), 'setTimeout(() => { if (silent()) setTimeout(() => {', 'setTimeout(() => { if (silent()) (() => {', "src/server/input-road.js"), '}, STDIN_CONFIRM_MS); }, STDIN_QUIET_MS);', '})(); }, STDIN_QUIET_MS);', "src/server/input-road.js");
  const uiNoConfirm = () => MUT.load('src/server/user-input.js', editAnchor(UI_SRC, "require('./input-road.js')", `require(${JSON.stringify(MUT.write('src/server/input-road.js', noConfirm, 'noconfirm'))})`, "src/server/user-input.js"), 'noconfirm');   // the sender beside the copy of the detector it calls
  // the stall must outlast the detector's first stage so its timer is DUE when the loop wakes (the timers phase runs before the
  // poll phase that reads the preamble): the product's DETECT_MS plus STALL_MARGIN_MS for a timer's lateness — a busy loop, so no
  // fact can end it (6 s at today's clock, as before)
  const STALL_MARGIN_MS = 1000, STALL_MS = DETECT_MS + STALL_MARGIN_MS;
  const stall = async (UImod, tag) => {
    const sock = path.join(ROOT, 'cw-c20ds-' + tag), inlog = path.join(ROOT, 'c20ds-' + tag + '.in');
    execFileSync(DTACH, ['-n', sock, '-E', '-r', 'none', process.execPath, WRITER, path.join(ROOT, 'c20ds-' + tag + '.prog'), '600000', inlog]);   // an idle CLI: prints nothing
    await until(() => fs.existsSync(sock), 3000);
    const { eng, activeSessions } = makeEng(require(path.join(REPO, 'src/server/session-stdout.js')));
    const id = 'sess-c20ds-' + tag;
    const session = { mode: 'chat', backend: 'vs-c20d', clients: new Map(), buffer: '', socketPath: sock, cwd: ROOT };
    activeSessions.set(id, session);
    const Q = asksOf();
    const send = UImod.createUserInputSender({ activeSessions, adapterRegistry, BUFFERS_DIR: BUFS, broadcastToSession() { }, feedLive() { }, autoResume: null,
      reattachLocalPty: eng.reattachLocalPty, ptyQuietSince: Q.wrap(eng.ptyQuietSince), writeSessionInput: eng.writeSessionInput, log() { } }).send;
    let r = null, first = null, t11 = 0;
    await new Promise((res) => setImmediate(() => { eng.attachToDtach(id, sock, session); first = session.pty; t11 = Date.now(); r = send(id, 'VSC20DS-one'); const t0 = Date.now(); while (Date.now() - t0 < STALL_MS) { } res(); }));
    const seen11 = () => { try { return (fs.readFileSync(inlog, 'utf8').match(/VSC20DS-one/g) || []).length; } catch { return 0; } };
    // the facts: the detector DECIDED (fix: its confirm asked after the poll phase read the preamble — «spoke», no heal; the
    // control: both asks at once, «quiet», the heal) and the input landed (once — or, the control, twice: the heal's replay). After
    // the decision nothing can send it again: the only re-sender is a heal, and the decision made it or not
    await waited(`⑪ (${tag}) the detector decided and the input landed ${tag === 'fix' ? 'once' : 'twice'}`, () => decided(Q.asks, t11) && seen11() >= (tag === 'fix' ? 1 : 2));
    const text = (() => { try { return fs.readFileSync(inlog, 'utf8'); } catch { return ''; } })();
    const out = { sent: !!(r && r.ok), healed: session.pty !== first, one: (text.match(/VSC20DS-one/g) || []).length, asks: asksSaid(Q.asks, t11), stall: STALL_MS };
    activeSessions.delete(id); try { session.pty?.kill?.(); } catch { }
    endNow(`⑪'s raw session (${tag})`, rawIds(sock, path.join(ROOT, 'c20ds-' + tag + '.prog')));
    return out;
  };
  const sf = await stall(require(path.join(REPO, 'src/server/user-input.js')), 'fix');
  ok(gateOf(sf.sent) && !sf.healed && sf.one === 1, `⑪ verify r1: after a ${STALL_MS} ms stall the detector judges once the bridge's preamble is read — no heal, the input reaches the CLI once (one=${sf.one}×)`, JSON.stringify(sf));
  const sc = await stall(uiNoConfirm(), 'ctl');
  ok(gateOf(/\}\)\(\); \}, STDIN_QUIET_MS\);/.test(noConfirm)) && gateOf(sc.sent) && gateOf(sc.healed) && sc.one === 2, `⑪ CONTROL (judged in the timers phase, no confirm): the heal replays an input the bridge already forwarded — the CLI got it TWICE (one=${sc.one}×)`, JSON.stringify(sc));
}

// ═══ the worktree server + the stub CLI (§2–§4) ═══════════════════════════════
const VNC_ENV = await vncEnv();   // per-run singleton-Desktop display + port (test-architecture §57)
const wt = path.join(ROOT, 'wt');
worktrees.add(wt);
execFileSync('git', ['-C', REPO, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) {   // overlay the WORKING tree (a pre-commit run tests what will be committed)
  execFileSync('rm', ['-rf', path.join(wt, f)]);
  execFileSync('cp', ['-r', path.join(REPO, f), path.join(wt, f)]);
}
fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
const FIXED_SERVER = fs.readFileSync(path.join(wt, 'server.js'), 'utf8');
// r5405 THE NEW LAW's RED: a copy of src/jobs.js that forks the hub again — the starter's hand-off line cut (the release's road:
// every job's wrapper a fork of the hub, which inherits the attach's master); the server's own text unchanged
const FIXED_JOBS = fs.readFileSync(path.join(wt, 'src', 'jobs.js'), 'utf8');
const FORK_JOBS = editAnchor(FIXED_JOBS, 'if (!vj) { this._askStart(job, argv, specPath, trigger); return; }', '/* red copy: the job forks the hub */', 'src/jobs.js');
// THE PRE-FIX CONTROL: the same tree without the boot sweep + the watch (the one line that starts both)
const SWEEP_LINE_RE = /^.*bridgeWatch\.bootSweep\(\); bridgeWatch\.start\(\);.*$/m;
const CONTROL_SERVER = FIXED_SERVER.replace(SWEEP_LINE_RE, '  /* control: no boot sweep, no dead-bridge watch */');
ok(CONTROL_SERVER !== FIXED_SERVER && !/bridgeWatch\.bootSweep/.test(CONTROL_SERVER), 'control setup: the patched copy lost exactly the boot-sweep + watch line');

const BIN = path.join(ROOT, 'bin');
const PROJ = path.join(ROOT, 'proj');
fs.mkdirSync(BIN, { recursive: true }); fs.mkdirSync(PROJ, { recursive: true });
const STUB_PROG = path.join(ROOT, 'stub.prog');
const STUB_EXIT = path.join(ROOT, 'stub.exit');
const STUB_SLOW = path.join(ROOT, 'stub.slow');   // r4456: while it exists the stub writes one record in 20 ticks (the master's stall held back)
const STUB_SID = crypto.randomUUID();   // a random conversation id — no transcript is ever written under it
// THE STUB CLI: stamps every assistant record at EMISSION (as claude 2.1.281 does), a rate_limit_event every 50, an
// OTel api_request a second (the witness), and — once — asks the server to start a long-lived Background Work job,
// the production shape of the process that inherited the attach's pty master. Its stdout is a pipe made NON-blocking,
// like the real CLI: while the bridge is dead its records queue in memory and it keeps working.
fs.writeFileSync(path.join(BIN, 'claude'), `#!${process.execPath}
const fs = require('fs'), http = require('http');
const args = process.argv.slice(2);
if (!args.includes('--output-format')) { if (args.includes('--version')) console.log('2.1.281 (Claude Code)'); process.exit(0); }
try { process.stdout._handle.setBlocking(false); } catch {}
const sid = ${JSON.stringify(STUB_SID)};
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
out({ type: 'system', subtype: 'hook_started', session_id: sid, hook_name: 'SessionStart' });
out({ type: 'system', subtype: 'init', session_id: sid, cwd: process.cwd(), model: 'claude-fable-5', apiKeySource: 'none', tools: [], mcp_servers: [] });
let n = 0, tick = 0; const pad = 'x'.repeat(700);
setInterval(() => {
  if ((tick++ % 20) && fs.existsSync(${JSON.stringify(STUB_SLOW)})) return;   // r4456: SLOWED while the leg's flag exists
  n++;
  out({ type: 'assistant', timestamp: new Date().toISOString(), session_id: sid, uuid: require('crypto').randomUUID(), message: { id: 'msg_vsrec_' + n, type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'VSREC ' + n + ' ' + pad }], stop_reason: null, usage: { input_tokens: 1, output_tokens: 1 } } });
  if (n % 50 === 0) out({ type: 'rate_limit_event', session_id: sid, uuid: require('crypto').randomUUID(), rate_limit_info: { status: 'allowed_warning', rateLimitType: 'five_hour', resetsAt: Math.floor(Date.now() / 1000) + 3600, utilization: 0.5 } });
  // the counter is RENAMED into place: a rewrite in place (O_TRUNC, then the write) left a reader an empty file — mirror-216 read it as 0
  fs.writeFileSync(${JSON.stringify(STUB_PROG + '.tmp')}, n + ' ' + Date.now() + ' ' + process.pid); fs.renameSync(${JSON.stringify(STUB_PROG + '.tmp')}, ${JSON.stringify(STUB_PROG)});
}, 20);
process.on('exit', (code) => { try { fs.writeFileSync(${JSON.stringify(STUB_EXIT)}, String(code)); } catch {} });
const EP = process.env.OTEL_EXPORTER_OTLP_ENDPOINT, HDR = process.env.OTEL_EXPORTER_OTLP_HEADERS || '';
fs.writeFileSync(${JSON.stringify(path.join(ROOT, 'stub.env'))}, JSON.stringify({ otel: !!EP, api: process.env.VIBESPACE_API || null, token: !!process.env.VIBESPACE_SESSION_TOKEN }));
let req = 0;
if (EP) setInterval(() => {
  req++;
  const at = { event: 'api_request', ts: new Date().toISOString() };
  const body = JSON.stringify({ resourceLogs: [{ resource: { attributes: [{ key: 'service.version', value: { stringValue: '2.1.281' } }] }, scopeLogs: [{ logRecords: [{ timeUnixNano: String(Date.now() * 1e6), body: { stringValue: 'claude_code.api_request' }, attributes: [
    { key: 'event.name', value: { stringValue: 'api_request' } }, { key: 'session.id', value: { stringValue: sid } },
    { key: 'event.timestamp', value: { stringValue: at.ts } }, { key: 'request_id', value: { stringValue: 'req_vsstub_' + req } } ] }] }] }] });
  const i = HDR.indexOf('='); const u = new URL(EP + '/v1/logs');
  const r = http.request({ hostname: u.hostname, port: u.port, path: u.pathname, method: 'POST', headers: { 'Content-Type': 'application/json', [HDR.slice(0, i)]: HDR.slice(i + 1) } }, (res) => res.resume());
  r.on('error', () => {}); r.end(body);
}, 1000);
`, { mode: 0o755 });

const PORT = await freePort();
const SETTINGS = path.join(wt, 'data', 'settings.json');
const setMinutes = (m) => fs.writeFileSync(SETTINGS, JSON.stringify({ 'session.deadBridgeMinutes': m }));
const bootEnv = { ...driverEnv({
  ...process.env, ...VNC_ENV, PORT: String(PORT), HOME: HOMEDIR, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '',
  CLAUDE_CMD: path.join(BIN, 'claude'), PATH: [BIN, path.dirname(process.execPath), '/usr/local/bin', '/usr/bin', '/bin'].join(':'),
}), TMPDIR: SCRUB_TMP };
for (const k of Object.keys(bootEnv)) if (/^(VIBESPACE_API|VIBESPACE_SESSION_TOKEN|VIBESPACE_JOB_TOKEN|CLAUDE_WEBUI_|AGENT_BROWSER_)/.test(k)) delete bootEnv[k];
let journal = '';
function boot(src = FIXED_SERVER, jobs = FIXED_JOBS) {
  fs.writeFileSync(path.join(wt, 'server.js'), src);
  fs.writeFileSync(path.join(wt, 'src', 'jobs.js'), jobs);   // r5405: the red copy of the new law is one boot's own
  const c = spawn(process.execPath, ['server.js'], { cwd: wt, env: bootEnv, stdio: ['ignore', 'pipe', 'pipe'] });
  servers.add(c);
  c.jr = '';
  c.stdout.on('data', (d) => { c.jr += d; journal += d; });
  c.stderr.on('data', (d) => { c.jr += d; journal += d; });
  c.on('exit', () => servers.delete(c));
  return c;
}
const ready = (c) => until(() => c.jr.includes('Ready.'), 60000, 100);
async function stop(c, sig) { if (!c || c.exitCode !== null) return; const gone = new Promise((r) => c.once('exit', r)); try { c.kill(sig); } catch { } await Promise.race([gone, sleep(10000)]); }
const { WebSocket } = await import('ws');
async function connect() {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  const st = { ws, frames: [], maxRec: 0, recs: new Set(), cards: [], lagged: 0 };
  ws.on('message', (d) => {
    const txt = String(d);
    let m = null; try { m = JSON.parse(txt); } catch { return; }
    if (st.frames.length < 400) st.frames.push({ type: m.type, sessionId: m.sessionId });
    if (m.type === 'lagged') st.lagged++;
    for (const x of txt.matchAll(/VSREC (\d+)/g)) { const v = Number(x[1]); st.recs.add(v); if (v > st.maxRec) st.maxRec = v; }
    if (/records? caught up/.test(txt)) st.cards.push(txt);
  });
  await new Promise((res, rej) => { ws.on('open', res); ws.on('error', rej); });
  return st;
}
// the stub's counter as EVIDENCE: "ok" with its record, or WHY there is none — a missing or unreadable counter is not "0 records"
// (mirror-216: one read caught the stub's in-place rewrite empty, Number('') = 0, and §3's control printed "the CLI wrote 1648 → 0")
let stubLast = null;
const stubRead = () => {
  let txt;
  try { txt = fs.readFileSync(STUB_PROG, 'utf8'); } catch (e) { return { state: e.code === 'ENOENT' ? 'missing' : e.code || String(e) }; }
  const m = /^(\d+) (\d+) (\d+)$/.exec(txt);
  if (!m) return { state: txt ? `unparsable (${JSON.stringify(txt.slice(0, 40))})` : 'empty' };
  return (stubLast = { state: 'ok', n: Number(m[1]), t: Number(m[2]), pid: Number(m[3]) });
};
const stubN = () => { const r = stubRead(); return r.state === 'ok' ? r.n : NaN; };
/** r4456 (the flake census, round 2): THE MASTER's STALL, waited on — the wrapper's .buf (persisted at most every 2 s while it
 *  runs) unchanged for 2.5 s while the CLI keeps writing; a 60 s bound whose expiry is a named harness line, never a fixed 9 s. */
const bufMtimeOf = (bufFile) => { try { return fs.statSync(bufFile).mtimeMs; } catch { return null; } };
/** r4510: a buffer file that is not there is said by a named harness line (never a thrown stat) → its mtime or null */
const bufMtime = (bufFile, what) => { const m = bufMtimeOf(bufFile); if (m == null) ok(false, `harness: ${what}: the wrapper's buffer file ${path.basename(bufFile)} is not there`); return m; };
const stallOf = async (bufFile, what, boundMs = 60000) => {
  const t0 = Date.now(); let win = null;
  while (Date.now() - t0 < boundMs) {
    const m = bufMtimeOf(bufFile), n = stubN();
    if (m == null) win = null;   // r4510: no buffer file yet — never a stall
    else if (!win || m !== win.m) win = { m, n, at: Date.now() };
    else if (Date.now() - win.at >= 2500 && n > win.n) return true;
    await sleep(250);
  }
  ok(false, `harness: ${what}: the master never stalled on the orphan within ${boundMs / 1000} s (${bufMtimeOf(bufFile) == null ? 'no buffer file' : 'the .buf kept changing, or the CLI stopped'})`);
  return false;
};
/** THE FIX's rule (§2), one helper (r4510): a restored session STREAMS when its client saw records past every anchor + 20 — the
 *  anchors include one read AFTER the stall: what the CLI wrote after it waits in the CLI's memory, never in the buffer file the
 *  attach replays as its history slab, so the slab alone can never pass it */
const streamsPast = (c, anchors) => c.maxRec > Math.max(...anchors) + 20;
// the sentence a stopped stub fails with: its counter, its pid, its exit
const stubState = () => {
  const r = stubRead(), pid = stubLast && stubLast.pid;
  const exit = fs.existsSync(STUB_EXIT) ? fs.readFileSync(STUB_EXIT, 'utf8') : null;
  // kill(pid, 0) answers for a zombie too (mirror-216's kill-the-stub control: the wrapper, blocked on the stalled master, never reaps it)
  const st = (() => { try { const t = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return t[t.lastIndexOf(')') + 2]; } catch { return null; } })();
  return `its counter ${r.state === 'ok' ? `sits at ${r.n}, written ${((Date.now() - r.t) / 1000).toFixed(1)} s ago` : `file is ${r.state}`}; `
    + (pid ? `its pid ${pid} is ${st === null ? 'GONE' : st === 'Z' ? 'a ZOMBIE (dead, unreaped — the wrapper above it is stuck on the master)' : `ALIVE (state ${st})`}` : 'its pid was never read')
    + (exit !== null ? `; it exited with code ${exit}` : pid && (st === null || st === 'Z') ? '; no exit record (ended by a signal)' : '');
};
const sockDir = path.join(wt, 'data', 'sockets');

// ═══ §2 SIGKILL mid-stream → the boot sweep ═══════════════════════════════════
console.log('\n§2 a real server, a stub CLI streaming stamped records, SIGKILL mid-stream, restart → the boot sweep');
let SID = null, SOCK = null;
e2e: {
  setMinutes(3);
  let A = boot(); if (!ok(verdictOf(await ready(A)), 'boot A: the post-fix worktree server is Ready', A.jr.slice(-1500))) break e2e;
  let c1 = await connect();
  c1.ws.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: PROJ, cols: 120, rows: 30, reqId: 'r1' }));
  const created = await until(() => c1.frames.find((f) => f.type === 'created'), 20000);
  SID = created ? c1.frames.find((f) => f.type === 'created').sessionId : null;
  if (!ok(!!SID, `setup: a chat session was created (${SID})`, JSON.stringify(c1.frames.slice(0, 20)))) break e2e;
  c1.ws.send(JSON.stringify({ type: 'attach', sessionId: SID, cols: 120, rows: 30 }));
  ok(verdictOf(await until(() => c1.maxRec >= 40, 20000)), `setup: the server streams the stub's records live (${c1.maxRec} seen)`);
  SOCK = path.join(sockDir, fs.readdirSync(sockDir).find((f) => f.startsWith('cw-')));
  const env = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'stub.env'), 'utf8')); } catch { return {}; } })();
  ok(gateOf(env.otel) && gateOf(env.api) && verdictOf(env.token), `setup: the CLI was spawned with the OTel exporter + the agent API (its witness and its job door) — ${JSON.stringify(env)}`);
  // the long-lived process the server spawns AFTER the attach — a Background Work job, as in production
  const metaFile = fs.readdirSync(path.join(wt, 'data', 'session-meta')).find((f) => f.startsWith(path.basename(SOCK)));
  const token = JSON.parse(fs.readFileSync(path.join(wt, 'data', 'session-meta', metaFile), 'utf8')).agentToken;
  const startHolder = async (name) => {
    let out = {};
    for (let i = 0; i < 40; i++) {   // "jobs engine starting — retry shortly" right after a boot
      const r = await fetch(`http://127.0.0.1:${PORT}/api/agent/jobs`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ kind: 'task', name, note: '', context: null, schedule: null, access: { view: 'group', control: 'session' }, stopWithOwner: false, cmd: { argv: ['sleep', '900'], cwd: PROJ }, untilOutput: null, timeoutMs: null, stdinOpen: false, notifyUser: false, notifyOk: false, restart: 'never', ports: [], publish: false }) });
      out = await r.json().catch(() => ({}));
      if (!(out && /starting/.test(String(out.error || '')))) break;
      await sleep(500);
    }
    if (out && out.job && out.job.id) letGo.push(() => jobIds(out.job.id));
    return out && /starting/.test(String(out.error || '')) ? markTimedOut(out, 40 * 500, `startHolder ${name} (the jobs engine past «starting»)`) : out;   // a wait that runs out says so (r1372; test-ci-gate §2p)
  };
  // ── r5405 THE NEW LAW (since 20080c900): a PLAIN job started through the hub's starter holds NO master of the attach — read on
  // NAMED processes (the starter, found — its birth not assumed; the job's own processes, by its own record: B-1279), never «nothing seen in a span»;
  // the hub killed, its attach client ENDS with it (waited on the fact, a ceiling) and the restart streams with no boot-sweep line.
  // RED: the fork-the-hub copy of src/jobs.js (FORK_JOBS) — its plain job's own processes hold the restarted hub's attach master
  {
    const client0 = attachClientsOf(SOCK).find((p) => ppidOf(p) === A.pid), pts0 = client0 ? ptsIndexOfStdout(client0) : null;
    const st0 = starterOf(A.pid);
    ok(!!st0 && pts0 != null && !ptmxIndexes(st0).includes(pts0), `THE NEW LAW (r5405): the hub's starter ${st0} (found by its argv; its birth not assumed) holds no master of the attach (tty ${pts0})`);
    const jp = await startHolder('plain-a');
    const named = jp && jp.job ? await markedOf(jp.job.id) : [];
    ok(named.length > 0 && verdictOf(named.every((p) => !ptmxIndexes(p).includes(pts0))), `THE NEW LAW: a PLAIN job started through the starter holds no master of the attach — its own processes, named by its own record (${jp && jp.job && jp.job.id}: ${named.map((p) => `${p} ${commOf(p)}`).join(', ') || 'none found'}), hold none of tty ${pts0}`);
    const anchor0 = stubN();
    c1.ws.close(); await stop(A, 'SIGKILL');
    ok(client0 != null && verdictOf(await until(() => !alive(client0), 10000)), `THE NEW LAW: the hub killed, its attach client ${client0} ENDS with it (no orphan; waited on the fact, 10 s ceiling)`);
    A = boot(FIXED_SERVER, FORK_JOBS);   // the restart, on THE RED COPY (only src/jobs.js differs: a job's start forks the hub again)
    if (!ok(verdictOf(await ready(A)), 'boot A′ (the fork-the-hub copy of src/jobs.js) is Ready', A.jr.slice(-1500))) break e2e;
    c1 = await connect(); c1.ws.send(JSON.stringify({ type: 'attach', sessionId: SID, cols: 120, rows: 30 }));
    ok(gateOf(await until(() => c1.maxRec > anchor0 + 20, 20000)) && !/\[bridge\] boot: ended \d+ orphaned/.test(A.jr), `THE NEW LAW: the restart streams with no boot-sweep line — nothing was orphaned (record ${c1.maxRec}, past ${anchor0} read at the kill)`);
    const clientR = attachClientsOf(SOCK).find((p) => ppidOf(p) === A.pid), ptsR = clientR ? ptsIndexOfStdout(clientR) : null;
    const jr = await startHolder('plain-red');
    const namedR = jr && jr.job ? await markedOf(jr.job.id) : [];
    ok(ptsR != null && verdictOf(namedR.some((p) => ptmxIndexes(p).includes(ptsR))), `RED (the fork-the-hub copy: the starter's hand-off line cut): its plain job's own processes HOLD the attach master (tty ${ptsR}: ${namedR.filter((p) => ptmxIndexes(p).includes(ptsR)).map((p) => `${p} ${commOf(p)}`).join(', ') || 'none'})`);
    c1.ws.close(); await stop(A, 'SIGTERM');   // a clean stop ends the red hub's own attach (no orphan for the scene below)
    A = boot(); if (!ok(verdictOf(await ready(A)), 'boot A″ (the post-fix server) is Ready', A.jr.slice(-1500))) break e2e;
    c1 = await connect(); c1.ws.send(JSON.stringify({ type: 'attach', sessionId: SID, cols: 120, rows: 30 }));
    ok(verdictOf(await until(() => c1.maxRec > stubN() - 200 && c1.maxRec > 0, 20000)), `setup: A″ streams the restored session (record ${c1.maxRec})`);
  }
  const killedA = await faultStarter(A.pid);   // THE PLANT (r5387): one fault of A's starter after the attach — the job's start replaces it
  const j1 = await startHolder('holder-a');
  ok(gateOf(j1) && gateOf(j1.job) && verdictOf(j1.job.id), `setup: the server started a long-lived job after the attach (${j1 && j1.job && j1.job.id})`, JSON.stringify(j1).slice(0, 300));
  await sleep(1500);
  const clientA = attachClientsOf(SOCK).find((p) => ppidOf(p) === A.pid);
  const ptsA = clientA ? ptsIndexOfStdout(clientA) : null;
  const plantA = plantInForce(A.pid, killedA, ptsA);
  if (!plantA.inForce) { skip(`§2–§4 SCENE NOT FORMED (r5387, law 1): the plant was not in force — A's starter ${killedA || '(none found)'} ended, its replacement ${plantA.starter || '(none)'} ${plantA.starter ? `holds ${JSON.stringify(ptmxIndexes(plantA.starter))}, not the attach's tty ${ptsA}` : 'never started'}`); SID = null; await stop(A, 'SIGTERM'); break e2e; }
  ok(verdictOf(plantA.inForce), `PLANT IN FORCE (the witness): A's starter ${killedA} ended after the attach; its replacement ${plantA.starter}, born after it, holds the attach master (tty ${ptsA})`);
  const holders = fs.readdirSync('/proc').filter((n) => /^\d+$/.test(n)).map(Number).filter((p) => p !== A.pid && ptsA != null && ptmxIndexes(p).includes(ptsA));
  ok(holders.length > 0, `THE LEAK in the product: the server's attach pty master (tty ${ptsA}) is held by ${holders.length} other process(es) it started after the attach — the starter replaced after a fault, and the job it started (${holders.slice(0, 4).map((p) => `${p} ${commOf(p)}`).join(', ')})`);
  const before = c1.maxRec;
  const BUF = path.join(wt, 'data', 'session-buffers', SID + '.buf');
  // r4456 PLACED (law 1): the stall HELD BACK (the CLI slowed: the orphan's buffers fill ~20× slower) — the OLD 9 s wait then measures
  // a .buf still being written, and the MEASURED leg would read red with nothing wrong
  fs.writeFileSync(STUB_SLOW, '1');
  c1.ws.close();
  await stop(A, 'SIGKILL');
  await sleep(9000);   // the OLD wait (the orphan's buffers fill at ~35 KB/s at the CLI's full pace)
  ok(gateOf(clientA) && gateOf(alive(clientA)) && ppidOf(clientA) !== A.pid, `after SIGKILL the old attach client ${clientA} is an ORPHAN (alive, reparented to ${ppidOf(clientA)} ${commOf(ppidOf(clientA))})`);
  const s1 = stubN(); await sleep(1500); const s2 = stubN();
  ok(s2 > s1, `…and the CLI keeps WORKING meanwhile (the stub's record ${s1} → ${s2}) — its non-blocking stdout queues in memory`);
  { const p1 = bufMtime(BUF, '§2 placed'); await sleep(2500); const p2 = bufMtime(BUF, '§2 placed');
    ok(p1 !== p2, `PLACED: with the stall held back (the CLI slowed), the OLD 9 s wait measures a .buf still being written (${p1} → ${p2}) — the MEASURED leg on a clock would read red with nothing wrong`); }
  fs.rmSync(STUB_SLOW, { force: true });   // the CLI at its full pace again: the orphan fills
  await stallOf(BUF, '§2 (A\'s orphan)');   // THE CURE: the leg waits on the stall itself
  const sStall = stubN();   // r4510: THE FIX's anchor read AFTER the stall (the slab the next attach replays holds nothing past it)
  const bufM1 = bufMtime(BUF, '§2 MEASURED');
  await sleep(2500);
  const bufM2 = bufMtime(BUF, '§2 MEASURED');
  ok(bufM1 != null && bufM1 === bufM2, 'MEASURED: the wrapper\'s buffer FILE is frozen while the master stalls (its synchronous TTY write blocks its whole event loop — the .buf witness is blind to THIS shape; the OTel witness is not)');

  const B = boot();
  ok(verdictOf(await ready(B)), 'boot B (post-fix) is Ready');
  const swept = await until(() => /\[bridge\] boot: ended \d+ orphaned dtach attach client/.test(B.jr), 8000);
  ok(gateOf(swept) && !alive(clientA), `the BOOT SWEEP ended the orphan ${clientA} (journal: ${JSON.stringify((B.jr.match(/\[bridge\] boot:[^\n]*/) || [''])[0].slice(0, 160))})`);
  const c2 = await connect();
  c2.ws.send(JSON.stringify({ type: 'attach', sessionId: SID, cols: 120, rows: 30 }));
  const flows = await until(() => streamsPast(c2, [before, s2, sStall]), 15000);
  ok(verdictOf(flows), `THE FIX: the restored session streams with ZERO input (record ${c2.maxRec}, past ${Math.max(before, s2, sStall)}: the kill, and the stall — its history slab holds nothing past it)`);
  c2.ws.close();

  // ═══ §3 the CONTROL: the same restart on the pre-fix copy stays dark ═══
  console.log('\n§3 CONTROL — the same restart without the sweep and the watch stays DARK');
  const sEarly3 = stubN();   // r4510: an EARLY anchor (read before the stall, B still live: every record from here to the stall is in the slab)
  const killedB = await faultStarter(B.pid);   // THE PLANT (r5387), for B as for A: its starter faulted once after its attach
  const j2 = await startHolder('holder-b');   // B's own attach master must outlive B too (a job B started after its attach)
  ok(gateOf(j2) && verdictOf(j2.job), 'control setup: server B started its own long-lived job after its attach');
  await sleep(1200);
  const clientB = attachClientsOf(SOCK).find((p) => ppidOf(p) === B.pid);
  const plantB = plantInForce(B.pid, killedB, clientB ? ptsIndexOfStdout(clientB) : null);
  if (!plantB.inForce) { skip(`§3–§4 SCENE NOT FORMED (r5387, law 1): the plant was not in force for B — its starter ${killedB || '(none found)'} ended, its replacement ${plantB.starter || '(none)'} holds no master of B's attach`); SID = null; await stop(B, 'SIGTERM'); break e2e; }
  ok(verdictOf(plantB.inForce), `control PLANT IN FORCE (the witness): B's starter ${killedB} ended after its attach; its replacement ${plantB.starter} holds B's attach master`);
  await stop(B, 'SIGKILL');
  await stallOf(path.join(wt, 'data', 'session-buffers', SID + '.buf'), '§3 (B\'s orphan)');
  const sStall3 = stubN();   // …and the one read after it   // r4456: the control's dark restore needs the stall itself, never a fixed 9 s
  ok(gateOf(clientB) && verdictOf(alive(clientB)), `control setup: B's attach client ${clientB} is an orphan too`);
  const C = boot(CONTROL_SERVER);
  ok(verdictOf(await ready(C)), 'boot C (the pre-fix copy) is Ready');
  const c3 = await connect();
  c3.ws.send(JSON.stringify({ type: 'attach', sessionId: SID, cols: 120, rows: 30 }));
  await sleep(4000);                               // the attach slab (history from the wrapper's buffer file) lands first
  // r4510 RED CONTROL (THE FIX's anchor, over this DARK restore — the pre-fix copy never streams): judged by the early anchor alone,
  // the history slab passes it — «streams» read green with the session dark; judged by THE FIX's rule (an anchor after the stall), RED
  ok(gateOf(streamsPast(c3, [sEarly3])) && !streamsPast(c3, [sEarly3, sStall3]), `RED CONTROL (THE FIX's anchor): over a restore that never streams, the slab alone passes the early anchor (${c3.maxRec} > ${sEarly3} + 20) and never the anchor read after the stall (${c3.maxRec} ≤ ${sStall3} + 20)`, JSON.stringify({ slabMax: c3.maxRec, sEarly3, sStall3 }));
  // the precondition is EVIDENCE, not a sleep: the stub writes 500 more records (≤ 25 s), and the silence is judged over that span
  const n0 = stubN(), live0 = c3.maxRec, t0 = Date.now();
  const wrote = await until(() => stubN() > n0 + 500, 25000, 250);
  const n1 = stubN(), span = ((Date.now() - t0) / 1000).toFixed(1), dark = c3.maxRec;
  ok(verdictOf(wrote), wrote ? `control precondition: the stub CLI keeps writing while the bridge is dark (record ${n0} → ${n1} in ${span} s)`
    : `control precondition: the stub CLI STOPPED writing while the bridge is dark (record ${n0} → ${n1} in ${span} s) — ${stubState()}`);
  ok(dark <= live0, `THE CONTROL: over those ${span} s the pre-fix restore delivers NO new record (${dark} seen, ${live0} before)`);
  ok(verdictOf(attachClientsOf(SOCK).includes(clientB)), `THE CONTROL: the orphan ${clientB} still holds the master`);
  c3.ws.close();
  await stop(C, 'SIGTERM');   // the clean shutdown ends C's own attach pty (no new orphan); B's orphan stays for §4's sweep
  ok(!/\[bridge\]/.test(C.jr), 'control: the pre-fix copy never swept or healed anything');
}

// ═══ §4 THE WATCH: a stuck client the sweep may not touch ═══════════════════════
console.log('\n§4 the watch — silence + the CLI\'s own witness ⇒ re-attach; the backlog is late; one card');
watch: {
  if (!SID || !SOCK) { skip('§4 needs §2\'s session'); break watch; }
  setMinutes(2.1);
  const D = boot();
  if (!ok(verdictOf(await ready(D)), 'boot D (post-fix) is Ready')) break watch;
  await until(() => /\[bridge\] boot: ended/.test(D.jr), 6000);
  const c4 = await connect();
  c4.ws.send(JSON.stringify({ type: 'attach', sessionId: SID, cols: 120, rows: 30 }));
  ok(verdictOf(await until(() => c4.maxRec > stubN() - 200 && c4.maxRec > 0, 20000)), `D swept B's orphan and streams (record ${c4.maxRec})`);
  c4.ws.close();
  // A PERSON'S OWN ATTACH that stops reading (its parent — this process — is alive: the sweep must leave it alone)
  const paused = attach(SOCK, { paused: true });
  await sleep(1500);
  await stop(D, 'SIGTERM');   // the clean shutdown ends D's attach: the paused client is the only one left, and it fills
  await stallOf(path.join(wt, 'data', 'session-buffers', SID + '.buf'), '§4 (the paused client)');   // r4456: the stall itself, never a fixed 12 s
  const w1 = stubN();
  ok(gateOf(alive(paused.pid)) && w1 > 0, `setup: the paused client ${paused.pid} is attached and full; the CLI keeps writing (record ${w1})`);
  const E = boot();
  if (!ok(verdictOf(await ready(E)), 'boot E (post-fix, session.deadBridgeMinutes = 2.1) is Ready')) break watch;
  const eReady = Date.now();
  const c5 = await connect();
  c5.ws.send(JSON.stringify({ type: 'attach', sessionId: SID, cols: 120, rows: 30 }));
  await sleep(20000);
  ok(!/\[bridge\] boot: ended/.test(E.jr) && verdictOf(alive(paused.pid)), 'the boot sweep left the paused client alone (its parent lives — a person\'s attach is never ended)');
  const darkMax = c5.maxRec;
  ok(stubN() > w1 + 500 && darkMax < w1, `the restored bridge is DEAD: 20 s after Ready no new record reached the server (${darkMax} seen, the CLI is at ${stubN()})`);
  const healed = await until(() => /dead bridge: no output for/.test(E.jr), 2.1 * 60e3 + 60000, 500);
  const healLine = (E.jr.match(/\[[^\]]*\] dead bridge:[^\n]*/) || [''])[0];
  ok(gateOf(healed) && verdictOf(/API request/.test(healLine)), `THE WATCH healed it ${Math.round((Date.now() - eReady) / 1000)} s after Ready, on the OTel witness: ${JSON.stringify(healLine.slice(0, 200))}`);
  const flowed = await until(() => c5.maxRec > w1 + 1000, 20000);
  ok(verdictOf(flowed), `…and the backlog flows (record ${c5.maxRec}; the CLI wrote ${w1} before the restart)`);
  const late = await until(() => /records arriving [^\n]* late — a stalled bridge's backlog/.test(E.jr), 15000);
  ok(verdictOf(late), `THE LATE GATE (lane-hot-switch): the backlog was judged late — ${JSON.stringify((E.jr.match(/\[stream\][^\n]*stalled bridge's backlog[^\n]*/) || [''])[0].slice(0, 200))}`);
  const settled = await until(() => /\[bridge\] [^\n]*: heal caught up \d+ record/.test(E.jr), 40000, 500);
  const cu = (E.jr.match(/\[bridge\] [^\n]*: heal caught up (\d+) record\(s\) \/ \d+ byte\(s\) — (\d+) of them stamped/) || []);
  ok(gateOf(settled) && Number(cu[1]) > 1000 && Number(cu[2]) > 100, `THE CATCH-UP was counted through the late rule: ${cu[1]} record(s), ${cu[2]} stamped > 2 min before they arrived`);
  const card = (E.jr.match(/\[bridge\] [^\n]*: card — ([^\n]*)/) || [])[1] || '';
  ok(verdictOf(/^The connection to this conversation's output was lost at \d\d:\d\d and restored at \d\d:\d\d — \d+ records caught up \(they are shown, not re-run\)\.$/.test(card)), `THE CARD: ${JSON.stringify(card)}`);
  ok(c5.cards.length >= 1 || c5.lagged > 0, `…and it reached the chat (${c5.cards.length} card frame(s)${c5.lagged ? `; the client was told it lagged ${c5.lagged}×` : ''})`);
  const after = c5.maxRec; await sleep(4000);
  ok(c5.maxRec > after, `after the catch-up the bridge STAYS live with the paused client still attached (${after} → ${c5.maxRec})`);
  ok((E.jr.match(/dead bridge: no output for/g) || []).length === 1, 'exactly one heal — the budget and the settle kept it from repeating');
  paused.kill();
  c5.ws.close();
  await stop(E, 'SIGTERM');
}

// ── §6 r6510 THE RE-ATTACH LADDER ENDS (主开发 r6507 / r6510, lane bl-chat-c) ─────────────────────────────────────────────
// A session whose dtach master was ended from outside (its socket file left behind) was re-attached about once a second FOR GOOD:
// each refused `dtach -a` brought its own line as bytes, any byte reset the counter, the five-try bound never came. Now an attach is
// CONNECTED iff its first six bytes are dtach's post-connect preamble; an attach that ended without it, by its own exit, asks the
// restore's rungs (boot-restore's socketOwnedNow — REAL here: fuser and pgrep through the hub's starter); five in a row refused by a
// GONE master record the session STOPPED the boot's way (keepGoneStopped), start nothing, and never touch the socket file.
// THE KILL LAW: the leg ends its OWN master by its pid and start time, read again at the signal (scripts/lib/ends-by-identity.mjs
// procIds / endIds) — a judge that names this run's own scratch socket; no bare pid is signalled.
console.log('\n§6 r6510 THE RE-ATTACH LADDER ENDS — a real dtach master ended from outside, its socket file left: recorded STOPPED, nothing started, the socket untouched');
{
  const EBI = await import('./lib/ends-by-identity.mjs');
  const MUT6 = mutantCopies('dbridge-ladder', REPO);
  const SSF = 'src/server/session-stdout.js', SS6 = fs.readFileSync(path.join(REPO, SSF), 'utf8');
  // RED 1 — the release's rule, in ONE edit: any first bytes read as connected (the release reset the counter on any byte)
  const anyByte = editAnchor(SS6, '    if (!connected) return;\n    connectedPtys.add(ptyProcess);\n', '    connectedPtys.add(ptyProcess);\n', SSF);
  // RED 2 — «never connected» ALONE taken as gone (the rungs not asked): a live master refused for another reason would be ENDED
  const noRungs = editAnchor(SS6, "        Promise.resolve().then(() => judge(session.socketPath)).then((v) => step(v === false ? 'gone' : v === true ? 'owned' : 'no-answer'), () => step('no-answer'));\n", "        step('gone');\n", SSF);
  const SOCKS = path.join(ROOT, 'lad-sockets'), META = path.join(ROOT, 'lad-meta'), BUF6 = path.join(ROOT, 'lad-bufs'), LOG6 = path.join(ROOT, 'lad-attaches.log');
  for (const d of [SOCKS, META, BUF6]) fs.mkdirSync(d, { recursive: true });
  // the attach program the engine runs: the real dtach, each invocation counted (a refused one or a live one alike)
  const COUNTED = path.join(ROOT, 'lad-dtach-counted.sh');
  fs.writeFileSync(COUNTED, `#!/bin/sh\necho "$2" >> '${LOG6}'\nexec '${DTACH}' "$@"\n`, { mode: 0o755 });
  // a live master's attach refused for ANOTHER reason (not its master gone): the attach program ends at once, never connecting
  const REFUSER = path.join(ROOT, 'lad-dtach-refuser.sh');
  fs.writeFileSync(REFUSER, `#!/bin/sh\necho "$2" >> '${LOG6}'\necho "dtach: the attach was refused for another reason"\nexit 1\n`, { mode: 0o755 });
  const attachesOf = (sock) => { try { return fs.readFileSync(LOG6, 'utf8').split('\n').filter((l) => l === sock).length; } catch { return 0; } };
  // r14522 (1): the ladder's own count, read from its module (never typed here) — the red below waits until the attaches pass it
  const LADDER_GONE_MAX = Number((/const LADDER_GONE_MAX = (\d+);/.exec(SS6) || [])[1]);
  ok(LADDER_GONE_MAX > 0, `§6 the ladder's end, read from its module: ${LADDER_GONE_MAX} gone attaches in a row (${SSF})`);
  const stoppedOf = (sockName) => { try { return JSON.parse(fs.readFileSync(path.join(META, sockName + '.json.stopped'), 'utf8')); } catch { return null; } };
  const masterIds = (sock) => EBI.procIds((pid) => { const a = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0'); return /dtach$/.test(a[0] || '') && a[1] === '-n' && a[2] === sock; });
  const BRm6 = require(path.join(REPO, 'src/server/boot-restore.js'));
  const UIm = require(path.join(REPO, 'src/server/user-input.js'));
  const adapterRegistry6 = { get: () => ({ formatChatInput: (t) => ({ stdinPayload: JSON.stringify({ type: 'user', text: t }), userMsg: null }) }) };
  let n6 = 0;
  const scene = async (SSmod, { attachCmd, tag }) => {
    const k = ++n6, sockName = `cw-lad-${tag}-${k}`, sock = path.join(SOCKS, sockName), cid = `lad-${tag}-${k}-0000`;
    fs.writeFileSync(path.join(META, sockName + '.json'), JSON.stringify({ webuiSessionId: 'sess-' + sockName, name: 'Ladder ' + tag, cwd: ROOT, backend: 'vs-lad', mode: 'chat', backendSessionId: cid, accountId: 'acct-lad', taskIds: ['T-lad'], createdAt: Date.now() }));
    execFileSync(DTACH, ['-n', sock, '-E', '-r', 'none', '/bin/cat']);   // a REAL master (its program ends when its pty closes)
    await until(() => fs.existsSync(sock), 3000);
    const activeSessions = new Map(), frames = [], started = [];
    const eng = SSmod.create({ rootDir: REPO, BUFFERS_DIR: BUF6, META_DIR: META, DTACH_CMD: attachCmd, USAGE_SCANNER_PATH: '',
      CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions, engine: {}, checkClaudeGoalStatus() { },
      broadcastToSession: (s, id, m) => frames.push(m), broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { },
      daemonPtyShim: (h) => h, agentEnv: () => process.env, sbSeenFirst() { }, getDeviceMgr: () => null, getHosts: () => null, getUsageHistory: () => null,
      getTelemetry: () => null, getNoConvoRef: () => null, getDeliver: () => null, getPages: () => null, getPermissionRules: () => null });
    // the restore's REAL instance over the same live list and folders — it provides the ladder's two parts (no line of server.js)
    BRm6.create({ rootDir: ROOT, PORT: 0, BUFFERS_DIR: BUF6, META_DIR: META, SOCKETS_DIR: SOCKS, DTACH_CMD: DTACH, NODE_CMD: process.execPath, CHAT_WRAPPER: '',
      activeSessions, sessionCounterRef: { value: 0 }, attachToDtach: (...a) => started.push(['attach', a[0]]), setupSessionPty: (...a) => started.push(['setup', a[1]]),
      readSessionMeta: (sf) => { try { return JSON.parse(fs.readFileSync(path.join(META, sf + '.json'), 'utf8')); } catch { return null; } },
      writeSessionMeta: () => started.push(['write-meta']), deleteSessionMeta: () => started.push(['delete-meta']),
      broadcastToSession: () => { }, broadcastActiveSessions: () => { }, refreshWebuiPids: () => { }, sbNoteServerOp: () => { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => { } });
    const id = 'sess-' + sockName;
    const session = { mode: 'chat', backend: 'vs-lad', clients: new Map(), buffer: '', socketPath: sock, sockName, cwd: ROOT, backendSessionId: cid, name: 'Ladder ' + tag };
    activeSessions.set(id, session);
    const send = UIm.createUserInputSender({ activeSessions, adapterRegistry: adapterRegistry6, BUFFERS_DIR: BUF6, broadcastToSession() { }, feedLive() { }, autoResume: null,
      reattachLocalPty: () => { }, ptyQuietSince: eng.ptyQuietSince, writeSessionInput: eng.writeSessionInput, log() { } }).send;
    return { sock, sockName, id, cid, session, activeSessions, frames, started, eng, send, exited: () => frames.filter((f) => f.type === 'exited') };
  };
  // (a) THE LOCAL ROAD — a live attach, then its master SIGKILLed from outside
  for (const [name, SSmod, want] of [['the ladder', require(path.join(REPO, SSF)), true], ['RED CONTROL (a copy: any first bytes read as connected — the release\'s «any byte resets»)', MUT6.load(SSF, anyByte, 'any-byte'), false]]) {
    const S = await scene(SSmod, { attachCmd: COUNTED, tag: want ? 'gone' : 'gone-red' });
    S.eng.attachToDtach(S.id, S.sock, S.session);
    // r6587 (3): wait on the FACT — this attach CONNECTED (its first six bytes, the engine's own judgment), never a span
    const live = await until(() => !!S.session.pty && attachesOf(S.sock) === 1 && S.eng.attachConnected(S.session.pty), 5000);
    const ino0 = fs.statSync(S.sock).ino, meta0 = fs.readFileSync(path.join(META, S.sockName + '.json'), 'utf8');
    const ids = masterIds(S.sock), hit = EBI.endIds(ids, 'SIGKILL');   // THE KILL LAW: its own master, by pid and start time
    const dropped = await until(() => !S.session.pty, 5000);
    const r = S.send(S.id, 'typed while it reconnects');
    if (want) {
      const ended = await until(() => S.exited().length > 0, 40000, 200);
      // NO ABSENCE WINDOW (r14522 (1)): the ladder's end states itself — «exited», the session out of the live list in the same
      // call, then its stopped record (the store may write it a moment later: waited on, bounded, its expiry a named line). After
      // that NO attach can start: every step of the ladder (its timer and its next decision) first asks that the session is still
      // the live list's — so the count read now is the last one, and the «no sixth» reading needs no typed 1.5 s
      const k = (await until(() => !!stoppedOf(S.sockName), 15000, 50)) ? stoppedOf(S.sockName) : null;
      if (!k) ok(false, `(e) harness: the ladder ended (${S.exited().length} «exited») but its stopped record ${S.sockName}.json.stopped did not appear within 15 s`);
      const n = attachesOf(S.sock);
      ok(gateOf(live) && ids.length === 1 && hit.length === 1 && verdictOf(dropped), `(a) a LIVE attach, then its master ended from outside — found by this run's own socket and signalled by its pid and start time (${ids.length} master, ${hit.length} signalled)`, JSON.stringify({ live, ids: ids.length, hit: hit.length, dropped }));
      ok(r.ok === false && r.code === 'reconnecting', `(h) a message typed while the ladder runs is REFUSED BY NAME («${r.error}») — never typed into an attach a gone master refuses`, JSON.stringify(r));
      ok(gateOf(ended) && S.exited().length === 1 && S.exited()[0].reason === 'process_gone' && n === 6 && attachesOf(S.sock) === n,
        `(a) THE LADDER ENDS: the live attach and then FIVE refused attaches (${n} in all: no sixth), each judged GONE by the real rungs — «exited» once (${S.exited()[0] && S.exited()[0].reason})`, JSON.stringify({ ended, attaches: n, after: attachesOf(S.sock), exited: S.exited() }));
      ok(!!k && k.stopReason === 'process-gone' && k.status === 'stopped' && k.name === 'Ladder gone' && k.accountId === 'acct-lad' && JSON.stringify(k.taskIds) === JSON.stringify(['T-lad']),
        '(e) …recorded STOPPED as the boot\'s dead-socket road records it — its name, account and groups — under its own reason «process-gone»', JSON.stringify(k));
      ok(gateOf(fs.existsSync(S.sock)) && fs.statSync(S.sock).ino === ino0 && fs.readFileSync(path.join(META, S.sockName + '.json'), 'utf8') === meta0 && S.started.length === 0 && !S.activeSessions.has(S.id),
        '(e) …and NOTHING started or removed: the socket file is the one that stood (inode for inode), the live record as it was, no attach / pty / meta write asked of the restore, the session out of the live list', JSON.stringify({ sock: fs.existsSync(S.sock), started: S.started }));
    } else {
      // the red's FACT, never a typed 16 s: the attaches pass the ladder's end by two (LADDER_GONE_MAX + 2: the live one, the gone
      // run that should have ended it, and two more) — the ladder as built can never get there: it ends at its LADDER_GONE_MAX-th
      // gone attach and makes five tries at most. Bounded at 40 s (the fix's own wait), its expiry a named line that prints the count
      const past = LADDER_GONE_MAX + 2, t6 = Date.now();
      const went = await until(() => attachesOf(S.sock) > past || S.exited().length > 0, 40000, 100);
      const n = attachesOf(S.sock);
      if (!went) ok(false, `${name} harness: ${n} attaches in 40 s (waited for more than ${past}, or an «exited») — the red never formed`);
      ok(S.exited().length === 0 && n > past && verdictOf(S.activeSessions.has(S.id)), `${name}: the dead master's session is STILL re-attached past the ladder's end (${n} attaches in ${Date.now() - t6} ms, more than ${past} — one a second, for good) and never told «exited» (${S.exited().length})`, JSON.stringify({ attaches: n, past, exited: S.exited().length }));
    }
    S.activeSessions.delete(S.id); try { S.session.pty?.kill?.(); } catch { }
  }
  // (c) A LIVE master whose attach is refused for ANOTHER reason — never ended
  for (const [name, SSmod, want] of [['the ladder', require(path.join(REPO, SSF)), true], ['RED CONTROL (a copy: «never connected» alone taken as gone — the rungs not asked)', MUT6.load(SSF, noRungs, 'no-rungs'), false]]) {
    const S = await scene(SSmod, { attachCmd: REFUSER, tag: want ? 'live' : 'live-red' });
    S.eng.attachToDtach(S.id, S.sock, S.session);
    if (want) {
      const stopped = await until(() => S.session._ladder && S.session._ladder.stopped, 40000, 200);
      const r = S.send(S.id, 'is it there');
      ok(gateOf(stopped) && S.exited().length === 0 && gateOf(S.activeSessions.has(S.id)) && gateOf(fs.existsSync(S.sock)) && masterIds(S.sock).length === 1 && !fs.existsSync(path.join(META, S.sockName + '.json.stopped')),
        `(c) a LIVE master whose attaches are refused for another reason is NEVER ended: the real rungs name its holder, the ladder stops after its tries (${attachesOf(S.sock)} attaches), the session, its socket and its master stay`, JSON.stringify({ ladder: S.session._ladder, exited: S.exited().length }));
      ok(r.ok === false && r.code === 'attach_failed' && verdictOf(/its process still owns its socket/.test(r.error || '')), `(c) …and a send says why BY NAME («${r.error}»)`, JSON.stringify(r));
    } else {
      const ended = await until(() => S.exited().length > 0, 25000, 200);
      ok(gateOf(ended) && masterIds(S.sock).length === 1, `${name}: the LIVE session is ENDED (${S.exited()[0] && S.exited()[0].reason}) while its master still runs — the rungs are what keep a live session`, JSON.stringify({ ended, master: masterIds(S.sock).length }));
    }
    S.activeSessions.delete(S.id);
    EBI.endIds(masterIds(S.sock), 'SIGKILL');
  }
  ok(verdictOf(MUT6.files.every((f) => !f.startsWith(REPO))), '§6 the copies live outside the tree');
}

done();
