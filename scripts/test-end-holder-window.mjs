#!/usr/bin/env node
// test-end-holder-window — B-318f (主开发 r8919 / r8920, lane bl-chat-c): A CONVERSATION A PERSON ENDED IS ENDED — its wrapper is gone or
// said NOT PROVEN GONE, no file of it is written after the end is answered, and the answer comes LAST.
// A local dtach conversation: the create spawns the HOLDER (`dtach -c <socket> -E -r none <wrapper argv>`, the hub's own node-pty child),
// which forks the MASTER (its own session), which forks the WRAPPER. The release's end scanned ONCE (pidsMatchingCmdline), signalled each
// master it named by its number, removed the files and answered, all in one turn. Two windows: (A) the holder forks AFTER the scan: its
// master is never signalled and its wrapper writes its files after their removal; (B) the master is found but its wrapper is still
// starting: the wrapper's first record lands after the removal.
// THE SCENE: stand-ins this suite writes into its own scratch folder (node scripts, no real dtach). A HOLDER records its pid and start and
// is HELD before its fork on a gate file — a hangup or a stop while held is KEPT (recorded; the fork completes, as a signal landing after
// the fork would), only a SIGKILL ends it — then starts a detached MASTER whose command line carries the socket path. The MASTER is held
// the same way before it starts its WRAPPER (a second gate). The WRAPPER writes <id>.json and <id>.buf with writeFileSync at its start
// (data/bin/pty-wrapper.js's start writes) and ends when its master is gone (the pty's hangup).
// THE DOOR: the REAL ws kill (src/ws-handler.js registerWsHandler over a stand-in socket → convOps.endConversation → endSessionBody) over
// a session shaped as src/ws-create.js builds a local dtach conversation: its socketPath and sockName, the holder's handle as its pty and
// _holderId read in the spawn's own turn. The create itself is NOT driven (it needs a CLI the location law finds and the whole spawn
// ladder); its one new line is pinned by text below.
// THE LEGS (side by side, each its own conversation; each leg's time printed):
//   ① an ordinary conversation ends ok:true: nothing it started stands at the answer, no file, its pages hear the ending before the
//     'exited' and the answer comes after both; a STRANGER whose pid the identity reader says was reused between the scan and the
//     signal (its identity read is an earlier process's) is never signalled
//   ② window A (the holder held at its fork): the answer comes only once the holder is gone; released after the answer, nothing forks,
//     nothing stands, no file. A SECOND kill sent while the first waits gets the SAME answer, and the holder heard ONE hangup
//   ③ window B (the master held before its wrapper): the answer comes only once the master is gone; released, no wrapper, no file
//   ④ not proven gone (the identity reader answers «alive» for the wrapper): ok:false, reason not-proven-gone, its pid alone, its files
//     and its row kept, a kill after it joins with the same answer. THE LATER LOOK, on a copy whose ONLY edit is the look's pace: once
//     the wrapper reads gone, its files and its row go and its pages hear 'exited'; still «alive» at the look's end, the row and the
//     files stay and the ending is cleared (a new Terminate is a new end)
// RED CONTROLS (copies of src/ws-handler.js, scripts/mutant-copy.mjs, each anchored): THE RELEASE's ORDER (the one scan, the stop by
// number, the pty's hangup, the files, the answer, one turn) shows window A's master and wrapper standing after the answer and its
// file written after it, window B's file left, the stranger signalled; THE JOIN CUT shows a second hangup to the holder.
// THE ROUND's CURE (主开发 r8995, B-318f's full round), each with its RED (an anchored copy): ⑤ MUST 1 — while not proven gone the socket
// stand-in and the conversation's record stay (at the answer, after a look that gives up) and go after the look that sees all gone (RED:
// the unlink outside its guard); ⑥ MUST 2 — a conversation with no kept holder identity (restored): its first end keeps the one it read
// and lets the handle go; the handle's number then names a stand-in started AFTER that holder (what a reused pid is — this suite cannot
// make the kernel hand a number on): a second end never signals it (RED: the copy without the let-go); ⑦ (c) a process whose argument
// list merely holds the socket's path is never signalled — the scan takes a dtach (argv[0]) of its socket argument only (RED: the scan
// by substring); ⑧ (a) a throw after the mark answers the press and the kill joined to it BY NAME (RED: the door without its settle —
// the joined kill is never answered); ⑨ (e) the automation end's not_proven_gone with its pid; session-stdout's onExit and
// reattachLocalPty stand aside under an end (RED each: the copy without its guard); the page's «Ending…» mark drawn and taken down at
// the answer and at the ask's timeout (killSession's own text run over a stand-in socket, no DOM; RED: the release's timeout), the
// card's one mark and the row's word by text. The give-up's one notice and the row's word ride ④'s look.
// THE SHORT ROUND's CURE (主开发 r9058): ⑥ the handle let go is taken OFF the row — the latecomer the dead handle's number names hears
// nothing at the hub's stop (bridge-watch endAttachPtys), at the re-attach (reattachLocalPty) and at a second end (RED: the copy that
// keeps the handle — the stop's hangup reaches it); ⑩b (1) a row ended and not proven gone, its look given up, is never healed (onExit
// arms no ladder, the re-attach refuses — RED each: the guards for an end under way only) and takes no words (the chat send refused by
// name; a terminal's keys written nowhere, a live row's control written); ⑩ (2) an argument list not read after its identity: counted
// standing, unsignalled (RED: taken for «not ours»); ⑪ (4) the later look's clearing that broke is said once where notices are read and
// the row's word goes; ⑤ (6) the record's guard (RED: the record outside it)
// ⑫ WHAT WAS NOT READ IS READ AGAIN (row B-6bb9): a dtach whose command line could not be read at the end is no end told as done, in the local half and in
// a remote conversation's, whose local master is all that ends the far program. The later look reads it again, by its number and its start: this
// conversation's own is ended there, another conversation's falls out of what the end waits for; one that still cannot be read is told to the person
// and the record stays. RED: a look that only asks whether it lives; a remote half that keeps it to the journal. And the remote half signals by the
// start read WITH the row (RED: by the number alone). One read only at the last look is looked at once more before the person is told (RED: told in
// the turn it was signalled). ⑬ A DTACH STARTED THROUGH A SCRIPT bears the script's name: the end takes the name of the hub's own child beside
// dtach's, in both halves (RED: that name not asked)
// FAST, in-process + node children: every file under its own scratch folder, every process it started ended by identity in a finally.
import './scratch.mjs';   // FIRST (B-ba47): the re-home comes before any of its code (it loads the hub's ws handler)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';   // 主开发 r11152 / r11210: a stand-in's process number no process can hold

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const T_START = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (fn, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (fn()) return true; await sleep(20); } return !!fn(); };
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const PI = require(path.join(REPO, 'src/proc-identity.js'));
if (!PI.hasProc()) { console.log('SKIP (by name): this machine has no /proc — the stand-ins record their start from /proc/self/stat and the end judges identities there'); process.exit(0); }

// THE JOURNAL: the hub's own lines, kept to be read (and printed as they come)
const JOURNAL = [];
for (const k of ['log', 'warn']) { const orig = console[k].bind(console); console[k] = (...a) => { try { JOURNAL.push(a.map(String).join(' ')); } catch { } orig(...a); }; }

// THE IDENTITY READER's SEAMS, on the hub's own module object (the end reads PI.aliveIdentity / PI.identityOf through it); keyed by pid
// AND start, so another scene's process that took a pid later is never caught. STUCK: «alive», whatever the kernel says (④). STALE:
// the identity read for that process is an EARLIER process's (its start − 1): the pid was reused between the scan and the signal (①)
const REAL = { alive: PI.aliveIdentity, identityOf: PI.identityOf };
const STUCK = new Set(), STALE = new Set();
const keyOf = (id) => `${Number(id && id.pid)}:${Number(id && id.starttime)}`;
PI.aliveIdentity = (id, o) => (STUCK.has(keyOf(id)) ? true : REAL.alive(id, o));
PI.identityOf = (pid, o) => { const id = REAL.identityOf(pid, o); return id && STALE.has(keyOf(id)) ? { ...id, starttime: Number(id.starttime) - 1 } : id; };

// 主开发 r9058 (2): THE ARGUMENT-LIST READER's SEAM, on cli-identity's own module object BEFORE the hub's ws handler (and every copy) loads
// it — the handler takes procCmdline at its load. UNREAD: a pid whose argv cannot be read (null), as a `ps` that failed or timed out
// answers where no /proc is (and a read that broke where it is); keyed by pid, cleared right after the end that reads it
const CI = require(path.join(REPO, 'src/cli-identity.js'));
const REAL_CMDLINE = CI.procCmdline, UNREAD = new Set();
CI.procCmdline = (pid, o) => (UNREAD.has(Number(pid)) ? null : REAL_CMDLINE(pid, o));
// ⑫ …and the SCAN's, one conversation's own (by its socket: the other legs run beside it): these numbers it could not read; these it read with another start
const REAL_SCAN = CI.pidsMatchingCmdline, SCAN_UNREAD = new Map(), SCAN_START = new Map();
CI.pidsMatchingCmdline = async (sock, o) => {
  const r = await REAL_SCAN(sock, o), not = SCAN_UNREAD.get(sock) || [];
  return Object.assign(r.filter((p) => !not.includes(p)), { starts: new Map([...r.starts].map(([p, s]) => [p, SCAN_START.has(sock) ? SCAN_START.get(sock) : s])), unread: [...r.unread, ...not] });
};

const ROOT = scratch('end-holder-window');
const BIN = path.join(ROOT, 'bin'), BUF = path.join(ROOT, 'buffers'), SOCKS = path.join(ROOT, 'sockets');
for (const d of [BIN, BUF, SOCKS]) fs.mkdirSync(d, { recursive: true });

// ── THE STAND-INS (CommonJS, run by this node) ──────────────────────────────────────────────────────────────────────────────────────
const HEAD = `'use strict';
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const E = process.env, D = E.VS_SCENE_DIR;
const startOf = () => { const t = fs.readFileSync('/proc/self/stat', 'utf8'); return Number(t.slice(t.lastIndexOf(')') + 2).split(' ')[19]); };
const mark = (name, o) => { const f = path.join(D, name); fs.writeFileSync(f + '.tmp', JSON.stringify(o)); fs.renameSync(f + '.tmp', f); };
const note = (name, line) => { try { fs.appendFileSync(path.join(D, name), line + '\\n'); } catch { } };
const argOf = () => { const a = process.argv.slice(2); return { sock: a[a.indexOf('-c') + 1], rest: a.slice(a.indexOf('none') + 1) }; };
// B-6bb9: the end reads the command line of a process the KERNEL calls dtach alone. A real dtach is called so from its exec, and its fork keeps
// the name; this node takes it by hand, and what starts a stand-in goes on only once it has it (a fork has no moment without its name)
const NAME = '/proc/self/comm', CALLED = E.VS_CALLED || 'dtach', asDtach = () => { try { fs.writeFileSync(NAME, CALLED); } catch { } };   // VS_CALLED: a dtach started through a script of that name
const namedDtach = (pid) => { const a = new Int32Array(new SharedArrayBuffer(4)); for (let i = 0; i < 2000 && fs.existsSync(NAME); i++) { let c = ''; try { c = fs.readFileSync('/proc/' + pid + '/comm', 'utf8').trim(); } catch { return; } if (c === CALLED) return; Atomics.wait(a, 0, 0, 5); } };
const heldOn = (gate, then) => { if (!gate || !fs.existsSync(gate)) return false; const t = setInterval(() => { if (!fs.existsSync(gate)) { clearInterval(t); then(); } }, 20); return true; };
`;
const STAND_INS = {
  // the HOLDER (dtach -c): held before its fork on VS_GATE1, a hangup or a stop KEPT while held (only a SIGKILL ends it); then the
  // detached MASTER (its own session, the socket path on its command line after -c, its program name `dtach` as dtach's forked master
  // has it — 主开发 r8995 (c): the end takes only a dtach of its socket), and its own end if it kept a signal; unheld, a hangup or
  // a stop ends it (dtach's attach side)
  holder: HEAD + `const { sock, rest } = argOf();
asDtach();
let held = true, kept = 0;
for (const s of ['SIGHUP', 'SIGTERM']) process.on(s, () => { note('holder.sigs', s); if (held) { kept++; return; } process.exit(129); });
mark('holder.json', { pid: process.pid, start: startOf() });
const fork = () => {
  held = false;
  const m = spawn(process.execPath, [E.VS_MASTER_JS, '-c', sock, '-E', '-r', 'none', ...rest], { detached: true, stdio: 'ignore', cwd: D, argv0: 'dtach' });
  m.unref();
  namedDtach(m.pid);
  mark('holder.forked', { master: m.pid });
  if (kept) process.exit(129);
};
if (!heldOn(E.VS_GATE1, fork)) fork();
setInterval(() => { }, 1 << 30);
`,
  // the MASTER (dtach's forked master): its socket a plain file; held before it starts its WRAPPER on VS_GATE2 (a stop or a hangup kept
  // while held, only a SIGKILL ends it); then its own end if it kept a signal; unheld, a stop ends it
  master: HEAD + `asDtach();
const { sock, rest } = argOf();
let held = true, kept = 0;
for (const s of ['SIGHUP', 'SIGTERM']) process.on(s, () => { note('master.sigs', s); if (held) { kept++; return; } process.exit(143); });
try { fs.writeFileSync(sock, ''); } catch { }
mark('master.json', { pid: process.pid, start: startOf() });
const start = () => {
  held = false;
  const w = spawn(rest[0], rest.slice(1), { stdio: 'ignore', cwd: D, env: { ...E, VS_MASTER_PID: String(process.pid) } });
  mark('master.forked', { wrapper: w.pid });
  if (kept) process.exit(143);
};
if (!heldOn(E.VS_GATE2, start)) start();
setInterval(() => { }, 1 << 30);
`,
  // the WRAPPER: pty-wrapper.js's start (its record and its buffer CREATED by writeFileSync), then its end once its master is gone
  wrapper: HEAD + `const [buf, meta] = process.argv.slice(2), master = Number(E.VS_MASTER_PID) || 0;
fs.writeFileSync(meta, JSON.stringify({ pid: process.pid, startedAt: Date.now() }));
fs.writeFileSync(buf, 'a stand-in buffer\\n');
mark('wrapper.json', { pid: process.pid, start: startOf() });
setInterval(() => { if (process.ppid !== master) process.exit(129); }, 20);
`,
  // a STRANGER: its command line is a dtach of the conversation's socket (`dtach … -c <socket>`: the scan names it); it records what it
  // hears and runs on
  stranger: HEAD + `asDtach();
for (const s of ['SIGHUP', 'SIGTERM']) process.on(s, () => note('stranger.sigs', s));
mark('stranger.json', { pid: process.pid, start: startOf() });
setInterval(() => { }, 1 << 30);
`,
  // a BYSTANDER (主开发 r8995 (c)): its argument list merely HOLDS the socket's path — not a dtach, not its socket argument; it records
  // what it hears and runs on. The kernel calls it dtach all the same (B-6bb9), so its command line IS read and the argument list alone
  // tells it apart
  bystander: HEAD + `asDtach();
for (const s of ['SIGHUP', 'SIGTERM']) process.on(s, () => note('bystander.sigs', s));
mark('bystander.json', { pid: process.pid, start: startOf() });
setInterval(() => { }, 1 << 30);
`,
  // a LATECOMER (主开发 r8995, MUST 2): started AFTER a holder that is gone — the process a number handed on names; it records a signal
  // and ends on it (a red copy's hangup is then over at once)
  latecomer: HEAD + `for (const s of ['SIGHUP', 'SIGTERM']) process.on(s, () => { note('latecomer.sigs', s); process.exit(129); });
mark('latecomer.json', { pid: process.pid, start: startOf() });
setInterval(() => { }, 1 << 30);
`,
};
const BINS = {};
for (const [n, t] of Object.entries(STAND_INS)) { BINS[n] = path.join(BIN, n + '.cjs'); fs.writeFileSync(BINS[n], t); }

// ── THE MARKERS: each stand-in's own pid and start, as identities; what each one heard ───────────────────────────────────────────────
const BOOT = PI.bootIdOf();
const PARTS = ['holder', 'master', 'wrapper', 'stranger', 'bystander', 'latecomer'], OWN = ['holder', 'master', 'wrapper'];
const SEEN = new Map();   // every identity a marker gave, kept in memory: the exit's own end reads it (the scratch folder may be gone by then)
const markOf = (dir, name) => { try { const o = JSON.parse(fs.readFileSync(path.join(dir, name + '.json'), 'utf8')); const id = o && o.pid > 1 ? { pid: o.pid, starttime: o.start, bootId: BOOT } : null; if (id) SEEN.set(path.join(dir, name), id); return id; } catch { return null; } };
const sigsOf = (dir, name) => { try { return fs.readFileSync(path.join(dir, name + '.sigs'), 'utf8').split('\n').filter(Boolean); } catch { return []; } };
const standingIn = (dir, parts = OWN) => parts.filter((p) => { const m = markOf(dir, p); return !!m && REAL.alive(m) === true; });
const lift = (f) => { try { fs.unlinkSync(f); } catch { } };
// 主开发 r8995 (B-318f's full round): the words the cure added (the give-up's notice, the broken end's toast)
const END_NOT_GONE_KEY = "“{name}” was ended, but after two minutes {n} of its processes are still not proven gone (pid {pids}) — its row stays; end them on this machine, or press Terminate again.";
const BROKE_KEY = 'Ending the conversation broke partway — some of its processes may still be running. Press Terminate again.';
const END_CLEAN_BROKE_KEY = '“{name}” was ended and its processes are gone, but clearing what it left broke ({error}).';   // 主开发 r9058 (4)
const sameAnswer = (x, y) => { const k = (o) => JSON.stringify(Object.keys(o || {}).sort().map((n) => [n, o[n]])); return !!x && !!y && k(x) === k(y); };

// ── THE HUB's WS HANDLER (the real one, and its copies), over one map of live sessions ─────────────────────────────────────────────────
const activeSessions = new Map(), EVENTS = [], SCENES = new Map();
const SENT = [];   // r12010 F6 (2): every message the hub sent the stand-in page (a refusal's frame among them)
const NOTICES = [], METAS_GONE = new Set();   // 主开发 r8995: the hub's notices (the give-up's one word) and the records it deleted (MUST 1)
const THROW_META = new Set();   // 主开发 r9058 (4): a record whose delete throws (the later look's own failure after all is gone)
const answered = (m) => {
  if (!m || m.type !== 'killed') return;
  const sc = SCENES.get(m.resolvedId) || SCENES.get(m.sessionId);
  if (!sc) return;
  sc.answers.push({ at: Date.now(), m, standing: standingIn(sc.dir), files: { json: fs.existsSync(sc.json), buf: fs.existsSync(sc.buf) },   // AT the answer
    sock: fs.existsSync(sc.sock), meta: METAS_GONE.has(sc.sockName), state: sc.session ? sc.session._endState : undefined });   // MUST 1 / (b): the socket, the record, the row's word
  EVENTS.push({ at: Date.now(), id: sc.id, type: 'answer' });
};
function handlerOf(WSH, tag) {
  // DTACH_CMD: the program the end's scan takes (argv[0]'s base name — the master stand-in runs as `dtach`); the create is not driven
  const ctx = new Proxy({ activeSessions, WS_OPEN: 1, BUFFERS_DIR: BUF, SOCKETS_DIR: SOCKS, DTACH_CMD: path.join(BIN, 'dtach'), NODE_CMD: process.execPath, fs, path, os,
    telemetry: { record() { } }, serverNotice: (id, text, o) => { NOTICES.push({ id, text, o, via: tag }); return 1; }, activeSessionsPayload: () => [], broadcastActiveSessions() { }, refreshWebuiPids() { }, deleteSessionMeta: (n) => { if (THROW_META.has(n)) throw new Error('the suite planted a record delete that throws'); METAS_GONE.add(n); },
    broadcastToSession: (s, id, m) => EVENTS.push({ at: Date.now(), id, type: m && m.type, via: tag }),
    readSessionMeta: () => ({}), writeSessionMeta: () => Promise.resolve(true), readLayouts: () => ({}), writeLayouts() { } },
    { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
  const on = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } };
  const own = WSH.registerWsHandler(wss, ctx);
  const h = {}, sock = { readyState: 1, bufferedAmount: 0, send: (t) => { let m = null; try { m = JSON.parse(t); } catch { m = null; } SENT.push({ via: tag, m }); answered(m); }, on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } };
  wss.clients.add(sock); on.connection(sock);
  return { tag, kill: (frame) => h.message(JSON.stringify({ type: 'kill', ...frame })), frame: (frame) => h.message(JSON.stringify(frame)), convOps: own && own.convOps };   // convOps: the automation door (⑨); frame: any other (⑩ a terminal's keys)
}

// ── ONE CONVERSATION: its holder spawned as the create spawns it, its session shaped as the create shapes it ─────────────────────────
const ENV0 = { PATH: process.env.PATH || '/usr/bin:/bin', HOME: process.env.HOME || ROOT };
let seq = 0;
async function scene(tag, H, { gate1 = false, gate2 = false, stranger = false, bystander = false, restored = false, called = '' } = {}) {
  const num = 7101 + seq++, id = `sess-${num}-1800000000000`, sockName = `cw-${num}-1800000000000`;
  const dir = path.join(ROOT, tag); fs.mkdirSync(dir, { recursive: true });
  const sc = { tag, id, dir, H, sockName, sock: path.join(SOCKS, sockName), json: path.join(BUF, id + '.json'), buf: path.join(BUF, id + '.buf'), g1: path.join(dir, 'gate1'), g2: path.join(dir, 'gate2'), answers: [], ptyKills: [], kids: [] };
  if (gate1) fs.writeFileSync(sc.g1, '');
  if (gate2) fs.writeFileSync(sc.g2, '');
  SCENES.set(id, sc);
  const env = { ...ENV0, VS_SCENE_DIR: dir, VS_MASTER_JS: BINS.master, VS_GATE1: sc.g1, VS_GATE2: sc.g2, VS_CALLED: called };
  const holder = spawn(process.execPath, [BINS.holder, '-c', sc.sock, '-E', '-r', 'none', process.execPath, BINS.wrapper, sc.buf, sc.json], { cwd: dir, env, stdio: 'ignore' });
  sc.kids.push(holder);
  const holderId = REAL.identityOf(holder.pid);   // as src/ws-create.js reads it: in the spawn's own turn
  // node-pty's kill is a hangup to its child through the handle — the release's road (the cure ends the holder by its identity instead)
  const duck = { pid: holder.pid, onData: () => ({ dispose() { } }), onExit: () => ({ dispose() { } }), write() { }, resize() { },
    kill: (sig) => { sc.ptyKills.push(sig || 'SIGHUP'); try { holder.kill(sig || 'SIGHUP'); } catch { } } };
  // the stranger: a dtach of this socket by its argument list (`dtach … -c <socket>`) — only its identity tells it is not the conversation's
  if (stranger) sc.kids.push(spawn(process.execPath, [BINS.stranger, '-c', sc.sock], { cwd: dir, env, stdio: 'ignore', argv0: 'dtach' }));
  // the bystander (主开发 r8995 (c)): a node whose argument list merely holds the socket's path
  if (bystander) sc.kids.push(spawn(process.execPath, [BINS.bystander, '--near', sc.sock], { cwd: dir, env, stdio: 'ignore' }));
  const want = ['holder', ...(gate1 ? [] : ['master', ...(gate2 ? [] : ['wrapper'])]), ...(stranger ? ['stranger'] : []), ...(bystander ? ['bystander'] : [])];
  sc.ready = await waitFor(() => want.every((p) => !!markOf(dir, p)), 8000) && !!holderId;
  sc.want = want;
  if (stranger) { const s = markOf(dir, 'stranger'); if (s) STALE.add(keyOf(s)); }
  // restored (MUST 2): a conversation restored at a start or attached again keeps no holder identity — its end reads it off the handle
  sc.session = { name: `end holder ${tag}`, mode: 'terminal', backend: 'claude', cwd: dir, clients: new Map(), buffer: '', createdAt: Date.now(), sockName, socketPath: sc.sock, pty: duck, ...(restored ? {} : { _holderId: holderId }) };
  activeSessions.set(id, sc.session);
  sc.end = (extra = {}) => H.kill({ sessionId: id, ...extra });
  return sc;
}

// ── THE COPIES (each anchored by name) ───────────────────────────────────────────────────────────────────────────────────────────────
const WS_REL = 'src/ws-handler.js', WS_SRC = read(WS_REL);
const M = mutantCopies('end-holder-window', REPO);
const RELEASE_SIGNAL = ['process', 'kill'].join('.');   // the release's stop by number, spelled so this file holds no call of it
// the release's road, line by line (the red copy's replacement — the release's own text, never a pin of the product's)
const RELEASE_ROAD = ['try {',
  '          for (const dpid of await pidsMatchingCmdline(session.socketPath, { program: DTACH_CMD })) {',   // B-6bb9: the scan's program, as it is asked for today; the rest is the release's
  '            if (dpid && dpid !== session.pty?.pid) {',   // stale-pins: kept (the release's own line)
  '              if (ownTree) readTree(dpid);',   // stale-pins: kept (the release's own line)
  `              try { ${RELEASE_SIGNAL}(dpid, 'SIGTERM'); } catch {}`,   // stale-pins: kept (the release's own line, the red copy's replacement)
  '            }',
  '          }',
  '        } catch {}'].join('\n');
const relSrc = anchored(anchored(WS_SRC, 'if (localDtach) standing = await endLocalDtach(); else standing = await endRemoteHalf();', RELEASE_ROAD, 'the release order: the one scan, the stop by number, one turn'),
  'if (session.pty && !holderOwn) session.pty.kill();', 'if (session.pty) session.pty.kill();', 'the release order: the pty\'s hangup after the scan');   // stale-pins: kept (the release's own text, the red copy's replacement)
const joinSrc = anchored(WS_SRC, 'if (js && js._ending) {', 'if (false && js) {', 'the join cut');
const lookSrc = anchored(WS_SRC, 'lookEveryMs: 5000, lookForMs: 120000, goneMs: 2000 }', 'lookEveryMs: 40, lookForMs: 600, goneMs: 2000 }', 'the later look\'s pace (its only edit)');
// 主开发 r8995 (B-318f's full round): the cure's REDs, each one anchored edit (the look's pace beside where a leg waits for the look)
const sockSrc = anchored(WS_SRC, "if (!standing.length) going.push(removeOffLoop(session.socketPath, `${data.sessionId}: its socket's file`));", "going.push(removeOffLoop(session.socketPath, `${data.sessionId}: its socket's file`));", 'MUST 1: the unlink outside its guard');
const lateCutSrc = anchored(lookSrc, 'const letGo = () => { if (session.pty && Number(session.pty.pid) === hp) session.pty = null; };', 'const letGo = () => { };', 'MUST 2 (r9058): the copy that keeps the handle (the look\'s pace kept)');
const scanCutSrc = anchored(WS_SRC, "if (!dtachOfSocket(argv, session.socketPath, DTACH_CMD, { joined: !PI.hasProc() })) continue;", '/* the scan by substring */', '(c): the scan by substring');
// 主开发 r9058: (2) an argv not read taken for «not ours» (the scan's own skip); (6) the record outside its guard
const unreadCutSrc = anchored(WS_SRC, 'if (argv == null) { unread.push(mid); continue; }', '', '(2): an argv not read taken for not ours');
const metaCutSrc = anchored(WS_SRC, 'if (session.sockName && !standing.length) going.push(deleteSessionMeta(session.sockName));', 'if (session.sockName) going.push(deleteSessionMeta(session.sockName));', 'MUST 1 (r9058 (6)): the record outside its guard');   // stale-pins: kept (the release's own text, the red copy's replacement)
const BROKE_AT = 'if (localDtach) standing = await endLocalDtach(); else standing = await endRemoteHalf();';
const brokeSrc = anchored(WS_SRC, BROKE_AT, `${BROKE_AT} if (localDtach) throw new Error('the suite planted a throw after the mark');`, '(a): a throw after the mark (the cure\'s door kept)');
const brokeCutSrc = anchored(brokeSrc, 'handleCreate, endSession: endSessionSettled, activeSessions,', 'handleCreate, endSession: endSessionBody, activeSessions,', '(a): the door without its settle');   // stale-pins: kept (the release's own text, a red copy's replacement)
const H_REAL = handlerOf(require(path.join(REPO, WS_REL)), 'real');
const H_REL = handlerOf(M.load(WS_REL, relSrc, 'release-order'), 'release');
const H_JOIN = handlerOf(M.load(WS_REL, joinSrc, 'join-cut'), 'join-cut');
const H_LOOK = handlerOf(M.load(WS_REL, lookSrc, 'look-pace'), 'look-pace');
const H_SOCK = handlerOf(M.load(WS_REL, sockSrc, 'sock-cut'), 'sock-cut');
const H_LATE_CUT = handlerOf(M.load(WS_REL, lateCutSrc, 'let-go-cut'), 'let-go-cut');
const H_UNREAD_CUT = handlerOf(M.load(WS_REL, unreadCutSrc, 'unread-cut'), 'unread-cut');
// ⑫ (row B-6bb9), each over the look's pace: the look that asks only whether what it could not read lives; the remote half that keeps it to the journal; the remote half's signal by the number alone
const H_ASK_ONLY = handlerOf(M.load(WS_REL, anchored(lookSrc, 'if (again.length) {', 'if (false && again.length) {', '⑫: the look that never reads again'), 'ask-only'), 'ask-only');
const H_TOLD_DONE = handlerOf(M.load(WS_REL, anchored(lookSrc, 'else standing = await endRemoteHalf();', 'else await endRemoteHalf();', '⑫: the remote half that keeps it to the journal'), 'told-done'), 'told-done');   // stale-pins: kept (the replacement is the older line, on purpose)
const H_BY_NUMBER = handlerOf(M.load(WS_REL, anchored(lookSrc, 'if (mid && (start === undefined || mid.starttime === start)) endRemoteMaster(mid);', 'if (mid) endRemoteMaster(mid);', '⑫: the start read with the row not asked'), 'by-number'), 'by-number');
// ⑬ (row B-6bb9): the name the hub's own child bears is not asked; ⑫ a look whose first is its last, and the one that tells the person in the same turn it signalled
const H_NO_NAME = handlerOf(M.load(WS_REL, anchored(WS_SRC, 'const as = hp ? shortNameOf(hp) : null,', 'const as = null,', '⑬: the name of the hub\'s own child not asked'), 'no-name'), 'no-name');
const lastSrc = anchored(WS_SRC, 'lookEveryMs: 5000, lookForMs: 120000, goneMs: 2000 }', 'lookEveryMs: 1000, lookForMs: 1, goneMs: 2000 }', '⑫: the first look is the last one');
const H_LAST = handlerOf(M.load(WS_REL, lastSrc, 'last-look'), 'last-look');
const H_LAST_CUT = handlerOf(M.load(WS_REL, anchored(lastSrc, '>= END_BOUNDS.lookForMs && !ended) {', '>= END_BOUNDS.lookForMs) {', '⑫: no look after the last one\'s signal'), 'last-look-cut'), 'last-look-cut');
const H_META_CUT = handlerOf(M.load(WS_REL, metaCutSrc, 'meta-cut'), 'meta-cut');
const H_SCAN = handlerOf(M.load(WS_REL, scanCutSrc, 'scan-cut'), 'scan-cut');
const H_BROKE = handlerOf(M.load(WS_REL, brokeSrc, 'broke'), 'broke');
const H_BROKE_CUT = handlerOf(M.load(WS_REL, brokeCutSrc, 'broke-cut'), 'broke-cut');
// r12021: the copy whose kill road marks a held conversation's hold on EVERY kill (not only one that joins an end under way)
const H_MARK_ANY = handlerOf(M.load(WS_REL, anchored(WS_SRC, "if (js && js._ending) { if (js._moveHold && typeof js._moveHold === 'object') js._moveHold.stopMet = true;", "if (js && js._moveHold && typeof js._moveHold === 'object') js._moveHold.stopMet = true; if (js && js._ending) {", 'r12021: the mark on every kill'), 'mark-any'), 'mark-any');
// r12010 F6 (2): the copy whose ws door has no held door (a frame reaches the handler under a move's hold)
const H_HELD_CUT = handlerOf(M.load(WS_REL, anchored(WS_SRC, 'if (refusedMoving(data)) return;', '/* the held door cut */', '(F6 2): the held door cut'), 'held-cut'), 'held-cut');
// session-stdout (⑨): the onExit's and the one re-attach's stand-aside, each guard cut in its own copy
const SS_REL = 'src/server/session-stdout.js', SS_SRC = read(SS_REL);
const EXIT_GUARD = '    if (session._ending || session._endState) { if (session.pty === ptyProcess) session.pty = null; return; }\n';
const REATTACH_GUARD = '  if (session._ending || session._endState) return false;';
const exitCutSrc = anchored(SS_SRC, EXIT_GUARD + '    const isCurrent = session.pty === ptyProcess;', '    const isCurrent = session.pty === ptyProcess;', '(e): onExit without its stand-aside');
const reattachCutSrc = anchored(SS_SRC, REATTACH_GUARD, '', '(e): the re-attach without its stand-aside');
// 主开发 r9058 (1): the guards as the round's cure had them — an end UNDER WAY only (a row ended and not proven gone was healed)
const exitEndedCutSrc = anchored(SS_SRC, EXIT_GUARD, '    if (session._ending) return;\n', '(1): onExit standing aside under an end under way only');   // stale-pins: kept (the round cure's own text, a red copy's replacement)
const reattachEndedCutSrc = anchored(SS_SRC, REATTACH_GUARD, '  if (session._ending) return false;', '(1): the re-attach standing aside under an end under way only');   // stale-pins: kept (the round cure's own text, a red copy's replacement)
const SO_REAL = require(path.join(REPO, SS_REL)), SO_EXIT_CUT = M.load(SS_REL, exitCutSrc, 'exit-cut'), SO_REATTACH_CUT = M.load(SS_REL, reattachCutSrc, 'reattach-cut');
const SO_EXIT_ENDED_CUT = M.load(SS_REL, exitEndedCutSrc, 'exit-ended-cut'), SO_REATTACH_ENDED_CUT = M.load(SS_REL, reattachEndedCutSrc, 'reattach-ended-cut');
// session-stdout's own create() over stand-ins (⑥ the re-attach door, ⑨ ⑩ the stand-asides): a re-attach that reaches its spawn is
// stopped by the suite's env seam, before it
const SPAWN_STOP = 'the suite stops a re-attach before its spawn', SO_META = path.join(ROOT, 'meta');
fs.mkdirSync(SO_META, { recursive: true });
const anyFn = () => new Proxy(function () { }, { get: (t, k) => (k === 'then' || typeof k === 'symbol' ? undefined : anyFn()), apply: () => undefined });
const ENGINE = new Proxy({ _vsuPending: new Map() }, { get: (t, k) => (k in t ? t[k] : anyFn()), has: () => true });
const soFor = (mod, am) => {
  const o = { envAsked: 0 };
  o.SO = mod.create({ rootDir: ROOT, BUFFERS_DIR: BUF, META_DIR: SO_META, DTACH_CMD: path.join(BIN, 'dtach'), USAGE_SCANNER_PATH: path.join(ROOT, 'none'), CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions: am, engine: ENGINE,
    checkClaudeGoalStatus() { }, broadcastToSession() { }, broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { }, daemonPtyShim: (h) => h, sbSeenFirst: () => true, getDeviceMgr: () => null, getHosts: () => null,
    getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), getTelemetry: () => null, getNoConvoRef: () => ({ map: new Map() }), getDeliver: () => ({ stashFor: () => ({}) }), getBrain: () => anyFn(), getPages: () => null, getPermissionRules: () => null,
    agentEnv: () => { o.envAsked++; throw new Error(SPAWN_STOP); } });
  return o;
};
const BW = require(path.join(REPO, 'src/server/bridge-watch.js'));   // ⑥ the hub's stop door (endAttachPtys)

// ── THE WIRING, read off the product's text ──────────────────────────────────────────────────────────────────────────────────────────
console.log('§0 the wiring');
{
  const wc = read('src/ws-create.js'), ss = read('src/server/session-stdout.js'), lc = read('src/lib/session-lifecycle.js');
  const iSpawn = wc.indexOf("createPty = pty.spawn(DTACH_CMD, ['-c', socketPath, '-E', '-r', 'none', ...r6Argv]"), iId = wc.indexOf("if (createPty) { try { session._holderId = require('./proc-identity').identityOf(createPty.pid); } catch { session._holderId = null; } }");
  ok(iSpawn > 0 && iId > iSpawn && iId - iSpawn < 800, 'ws-create: the holder\'s identity is read in its spawn\'s own turn, right after it (session._holderId)', { iSpawn, iId });
  // the stand-aside is the onExit's next guard after the stale-PTY one: within 800 characters (its comment names the end under way and, since
  // 主开发 r9058, the row ended and not proven gone — 579 at 95d5e8fed)
  const iExit = ss.indexOf('  ptyProcess.onExit((ev) => {'), iGone = ss.indexOf('    if (!activeSessions.has(id)) return;', iExit), iEnding = ss.indexOf(EXIT_GUARD, iExit);
  ok(iExit > 0 && iGone > iExit && iEnding > iGone && iEnding - iGone < 800 && ss.includes('  if (!activeSessions.has(id) || !session.socketPath) return false;\n' + REATTACH_GUARD),
    'session-stdout: an end under way, or a row ended and not proven gone, owns the session — its holder\'s exit lets the handle go and starts no re-attach ladder and no teardown, and the one re-attach refuses it', { iExit, iGone, iEnding });
  const body = WS_SRC.slice(WS_SRC.indexOf('const endSessionBody = async (data'), WS_SRC.indexOf('  const byOfWs = (ws) =>'));
  ok(body.length > 1000 && !/process\.kill\(/.test(body) && /PI\.signalIdentity\(holder, 'SIGHUP'/.test(body) && /for \(const m of masters\) PI\.signalIdentity\(m, 'SIGTERM'/.test(body),
    'ws-handler endSessionBody: no signal by a bare number — the holder, then each master, through proc-identity\'s signalIdentity');
  ok(/const END_BOUNDS = \{ holderMs: 2000, holderHardMs: 1000, namedMs: 2000, namedHardMs: 1000, pollMs: 25, noProcPollMs: 250, lookEveryMs: 5000, lookForMs: 120000, goneMs: 2000 \};/.test(WS_SRC),
    'the bounds: the holder 2 s then 1 s by force, every process named 2 s then 1 s by force, a 25 ms poll (250 ms where each look is a `ps` run); the later look every 5 s for 2 minutes; the word to the page waits 2 s at most for the socket\'s file and the record to go');
  const KEY = 'The conversation was ended, but {n} of its processes may still be running (pid {pids}) — VibeSpace checks again for two minutes and removes it once they are gone.';
  ok(lc.includes("m.reason === 'not-proven-gone'") && lc.includes(`t('${KEY}'`) && read('src/lib/i18n-zh.js').includes(JSON.stringify(KEY) + ':') && read('src/lib/i18n-ja.js').includes(JSON.stringify(KEY) + ':'),
    'the page that pressed Terminate says «not proven gone» in the person\'s words (its zh and ja rows)');
}

// ── THE LEGS ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const timed = async (name, fn) => { const t = Date.now(); const r = await fn(); r.legMs = Date.now() - t; r.name = name; return r; };
const legOrdinary = (name = '① ordinary', tag = 'ordinary', H = H_REAL, opts = { stranger: true, bystander: true }) => timed(name, async () => {
  const sc = await scene(tag, H, opts);
  const at = Date.now(); await sc.end({ endTree: true });
  const cleared = await filesGone(sc), clearedMs = Date.now() - at;
  const a = sc.answers[0];
  return { sc, a, cleared, clearedMs, ms: a ? a.at - at : null, ev: EVENTS.filter((e) => e.id === sc.id).map((e) => e.type), row: activeSessions.has(sc.id), after: standingIn(sc.dir), files: { json: fs.existsSync(sc.json), buf: fs.existsSync(sc.buf) },
    stranger: { alive: REAL.alive(markOf(sc.dir, 'stranger')) === true, heard: sigsOf(sc.dir, 'stranger') },
    bystander: { alive: REAL.alive(markOf(sc.dir, 'bystander')) === true, heard: sigsOf(sc.dir, 'bystander') } };
});
// the wrapper's own two files are gone (off the loop, B-574d r15669 (4)): waited for, bounded
const filesGone = (sc) => waitFor(() => !fs.existsSync(sc.json) && !fs.existsSync(sc.buf), 3000);
const legA = (name, tag, H, { second = false, stranger = false, hold = false } = {}) => timed(name, async () => {
  const sc = await scene(tag, H, { gate1: true, stranger });
  // r12010 F4: `hold` — a move's press holds the conversation (session._moveHold, src/server/conversation-move.js) while its end runs: the
  // second kill that JOINS that end (a person's Stop meeting the press) marks the hold (`stopMet`), so the press starts nothing again
  if (hold) sc.session._moveHold = { to: 'agy-bbbbbbbbbbbb', at: Date.now() };
  const at = Date.now(), p1 = sc.end();
  if (second) await sleep(150);
  await Promise.all([p1, second ? sc.end() : null]);
  const holder = markOf(sc.dir, 'holder');
  lift(sc.g1);   // THE GATE GOES only after the answer
  // bounded: the holder's identity gone (it can fork nothing more) — or, where it lived on, its fork and the wrapper's start
  const settled = await waitFor(() => REAL.alive(holder) !== true && (!fs.existsSync(path.join(sc.dir, 'holder.forked')) || !!markOf(sc.dir, 'wrapper')), 3000);
  return { sc, at, answers: sc.answers.slice(), ms: sc.answers[0] ? sc.answers[0].at - at : null, settled, holderSigs: sigsOf(sc.dir, 'holder'), forked: fs.existsSync(path.join(sc.dir, 'holder.forked')),
    after: standingIn(sc.dir), files: { json: fs.existsSync(sc.json), buf: fs.existsSync(sc.buf) }, strangerHeard: sigsOf(sc.dir, 'stranger'),
    stopMet: !!(sc.session._moveHold && sc.session._moveHold.stopMet === true) };   // r12010 F4
});
const legB = (name, tag, H, { hold = false } = {}) => timed(name, async () => {
  const sc = await scene(tag, H, { gate2: true });
  // r12021 (主开发's check): `hold` — the conversation a move's press holds, ended by ONE kill (the press's own end, no Stop): the kill
  // road's mark (stopMet) must never be set by it — the press then still names the account to start on
  if (hold) sc.session._moveHold = { to: 'agy-bbbbbbbbbbbb', at: Date.now() };
  const at = Date.now(); await sc.end();
  const master = markOf(sc.dir, 'master');
  lift(sc.g2);   // THE GATE GOES only after the answer
  const settled = await waitFor(() => REAL.alive(master) !== true && (!fs.existsSync(path.join(sc.dir, 'master.forked')) || !!markOf(sc.dir, 'wrapper')), 3000);
  return { sc, at, a: sc.answers[0], ms: sc.answers[0] ? sc.answers[0].at - at : null, settled, holderSigs: sigsOf(sc.dir, 'holder'), masterSigs: sigsOf(sc.dir, 'master'), forked: fs.existsSync(path.join(sc.dir, 'master.forked')),
    wrapper: !!markOf(sc.dir, 'wrapper'), after: standingIn(sc.dir), files: { json: fs.existsSync(sc.json), buf: fs.existsSync(sc.buf) },
    held: !!sc.session._moveHold, stopMet: !!(sc.session._moveHold && sc.session._moveHold.stopMet === true) };
});
const legNotGone = (name, tag, H, { then = 'join' } = {}) => timed(name, async () => {
  const sc = await scene(tag, H);
  const w = markOf(sc.dir, 'wrapper');
  if (w) STUCK.add(keyOf(w));   // THE SEAM: the identity reader answers «alive» for the wrapper
  const at = Date.now(); await sc.end();
  const a = sc.answers[0], out = { sc, w, a, ms: a ? a.at - at : null, rowAtAnswer: activeSessions.get(sc.id) === sc.session, ending: !!(sc.session._ending && typeof sc.session._ending.then === 'function'), stateAtAnswer: sc.session._endState };
  if (then === 'join') {
    await sc.end();
    out.join = { m: sc.answers[1] ? sc.answers[1].m : null, endings: EVENTS.filter((e) => e.id === sc.id && e.type === 'session-ending').length };
    out.said = JOURNAL.some((l) => l.includes(`[session] ${sc.id}: `) && l.includes('are not proven gone') && l.includes('looked at again every 5 s for 120 s'));   // B-ae8c: the conversation by its id alone (no name after it)
  } else if (then === 'gone') {
    if (w) STUCK.delete(keyOf(w));   // the wrapper reads gone now (it ended long ago)
    out.removed = await waitFor(() => !activeSessions.has(sc.id), 2500);
    const mine = EVENTS.filter((e) => e.id === sc.id).map((e) => e.type);
    out.exitedAfter = mine.indexOf('exited') > mine.indexOf('answer') && mine.indexOf('answer') >= 0;   // by the order of what was said, never by the clock
    out.sockGone = await waitFor(() => !fs.existsSync(sc.sock), 1000);   // MUST 1: the socket goes here (its unlink is off the loop)
    out.metaGone = METAS_GONE.has(sc.sockName);
    await filesGone(sc);
  } else if (then === 'out') {
    out.cleared = await waitFor(() => sc.session._ending === null, 2500);
    out.exited = EVENTS.some((e) => e.id === sc.id && e.type === 'exited');
    out.sockAfter = fs.existsSync(sc.sock); out.metaAfter = METAS_GONE.has(sc.sockName); out.state = sc.session._endState;   // MUST 1 / (b)
    out.notices = NOTICES.filter((n) => n.id === `end-not-gone:${sc.id}`);
  }   // 'answer': the answer alone (a red copy's)
  out.row = activeSessions.get(sc.id) === sc.session;
  out.files = { json: fs.existsSync(sc.json), buf: fs.existsSync(sc.buf) };
  if (w) STUCK.delete(keyOf(w));
  return out;
});

// ⑥ MUST 2: a restored conversation (no kept holder identity) ended not proven gone, its look given up (a pace-only copy); then the
// handle's number names a LATECOMER (started after that holder) and the three doors that may reach a handle are asked (主开发 r9058):
// the hub's stop (bridge-watch endAttachPtys: every row's handle hung up — over this row alone), the re-attach (session-stdout's own
// reattachLocalPty: the dead-bridge watch's and the broken-stdin heal's door, the end's mark cleared), and a second end
const legLatecomer = (name, tag, H) => timed(name, async () => {
  const sc = await scene(tag, H, { restored: true });
  const w = markOf(sc.dir, 'wrapper'), holder = markOf(sc.dir, 'holder'), handle = sc.session.pty;
  if (w) STUCK.add(keyOf(w));   // the first end answers not proven gone
  await sc.end();
  const first = sc.answers[0] ? sc.answers[0].m : null;
  const kept = !!holder && !!sc.session._holderId && keyOf(sc.session._holderId) === keyOf(holder), letGo = sc.session.pty === null;   // r9058: the handle OFF the row
  const cleared = await waitFor(() => sc.session._ending === null, 2500);   // the look gave up: a new Terminate is a new end
  if (w) STUCK.delete(keyOf(w));
  const late = spawn(process.execPath, [BINS.latecomer], { cwd: sc.dir, env: { ...ENV0, VS_SCENE_DIR: sc.dir }, stdio: 'ignore' });
  sc.kids.push(late);
  const lateUp = await waitFor(() => !!markOf(sc.dir, 'latecomer'), 4000);
  // THE NUMBER HANDED ON: the dead handle's number names the latecomer now — node-pty's kill is a hangup BY that number, so this
  // handle's kill reaches the latecomer (its own handle carries it here: the suite signals nothing by a number)
  handle.pid = late.pid;
  handle.kill = (sig) => { sc.ptyKills.push(sig || 'SIGHUP'); try { late.kill(sig || 'SIGHUP'); } catch { } };
  const doors = { stop: null, reattach: null };
  try { doors.stop = BW.create({ activeSessions: new Map([[sc.id, sc.session]]), BUFFERS_DIR: BUF, SOCKETS_DIR: SOCKS, reattachLocalPty: () => false }).endAttachPtys(); } catch (e) { doors.stop = String((e && e.message) || e); }
  const so = soFor(SO_REAL, new Map([[sc.id, sc.session]]));
  try { doors.reattach = so.SO.reattachLocalPty(sc.id, sc.session, 'the suite asks a re-attach (the dead-bridge watch, the broken-stdin heal)'); } catch (e) { doors.reattach = String((e && e.message) || e); }
  doors.envAsked = so.envAsked;
  await sleep(100);
  const heardAtDoors = sigsOf(sc.dir, 'latecomer').slice();
  await sc.end();
  const second = sc.answers[1] ? sc.answers[1].m : null;
  await sleep(100);
  const lm = markOf(sc.dir, 'latecomer');
  return { sc, first, second, kept, letGo, cleared, lateUp, doors, heardAtDoors, handleKills: sc.ptyKills.slice(), late: { alive: !!lm && REAL.alive(lm) === true, heard: sigsOf(sc.dir, 'latecomer') } };
});
// 主开发 r9058 (2): NOT READ IS NOT GONE — the master's argument list cannot be read after its identity was read (the seam answers null)
const legUnread = (name, tag, H) => timed(name, async () => {
  const sc = await scene(tag, H);
  const m = markOf(sc.dir, 'master');
  if (m) UNREAD.add(Number(m.pid));
  try { await sc.end(); } finally { if (m) UNREAD.delete(Number(m.pid)); }
  const a = sc.answers[0];
  return { sc, m, a, master: { alive: !!m && REAL.alive(m) === true, heard: sigsOf(sc.dir, 'master') }, sock: fs.existsSync(sc.sock), files: { json: fs.existsSync(sc.json), buf: fs.existsSync(sc.buf) }, row: activeSessions.get(sc.id) === sc.session };
});
// ⑫ (row B-6bb9): `who` could not be read by the scan ('master': this conversation's own; 'bystander': another's dtach), `remote`: a conversation on another machine, its local
// half ended here. `then`: 'read' = it can be read at the later look, 'never' = not then either; 'start' = the scan read the master, with another process's start
const legReadAgain = (name, tag, H, { who = 'master', remote = false, then = 'read', hears = false } = {}) => timed(name, async () => {
  const sc = await scene(tag, H, { bystander: who === 'bystander' });
  if (remote) sc.session.host = 'h-made-up';
  const m = markOf(sc.dir, who), pid = m ? Number(m.pid) : 0;
  if (then === 'start') SCAN_START.set(sc.sock, 1); else { SCAN_UNREAD.set(sc.sock, [pid]); UNREAD.add(pid); }
  const out = { sc, m };
  try {
    await sc.end();
    const a = sc.answers[0];
    Object.assign(out, { a, atAnswer: { alive: !!m && REAL.alive(m) === true, heard: sigsOf(sc.dir, who), row: activeSessions.get(sc.id) === sc.session, sock: a && a.sock, meta: a && a.meta } });
    if (then === 'read') UNREAD.delete(pid);
    out.over = then === 'start' ? true : await waitFor(() => !activeSessions.has(sc.id) || sc.session._ending === null, 6000);   // the row went, or the look gave up
  } finally { UNREAD.delete(pid); }
  if (then === 'start') await sleep(100);
  out.last = { row: activeSessions.get(sc.id) === sc.session, alive: !!m && REAL.alive(m) === true, heard: sigsOf(sc.dir, who), exited: EVENTS.some((e) => e.id === sc.id && e.type === 'exited'), meta: METAS_GONE.has(sc.sockName), notices: NOTICES.filter((n) => n.id === `end-not-gone:${sc.id}`).length };
  if (hears) { await waitFor(() => sigsOf(sc.dir, who).length > 0, 3000); out.last.heard = sigsOf(sc.dir, who); } // (signalled in this very turn: the program writes what it heard when it gets to run — under load, later than this reading)
  out.sockGone = out.last.row ? !fs.existsSync(sc.sock) : await waitFor(() => !fs.existsSync(sc.sock), 1000);
  return out;
});
// ⑬ (row B-6bb9): a dtach started through a script: the kernel calls the holder and its master by the script's name, not by dtach's
const legCalled = (name, tag, H, { remote = false, waitMs = 4000 } = {}) => timed(name, async () => {
  const sc = await scene(tag, H, { called: 'dt-by-script' });
  if (remote) sc.session.host = 'h-made-up';
  const m = markOf(sc.dir, 'master'); let comm = ''; try { comm = fs.readFileSync(`/proc/${m.pid}/comm`, 'utf8').trim(); } catch { }
  await sc.end();
  const gone = await waitFor(() => standingIn(sc.dir, ['master', 'wrapper']).length === 0, waitMs);
  return { sc, comm, a: sc.answers[0], gone, heard: sigsOf(sc.dir, 'master') };
});
// 主开发 r9058 (4): the later look sees all gone, and a step of its clearing throws (the record's delete, planted)
const legCleanBroke = (name, tag, H) => timed(name, async () => {
  const sc = await scene(tag, H);
  const w = markOf(sc.dir, 'wrapper');
  if (w) STUCK.add(keyOf(w));
  THROW_META.add(sc.sockName);
  await sc.end();
  const a = sc.answers[0];
  if (w) STUCK.delete(keyOf(w));
  const removed = await waitFor(() => !activeSessions.has(sc.id), 2500);
  THROW_META.delete(sc.sockName);
  return { sc, a, removed, state: sc.session._endState, exited: EVENTS.some((e) => e.id === sc.id && e.type === 'exited'), notices: NOTICES.filter((n) => n.id === `end-clean-broke:${sc.id}`), other: NOTICES.filter((n) => n.id === `end-not-gone:${sc.id}`) };
});
// ⑧ (a): a planted throw after the mark (the copy's only edit); a second kill sent while the first waits on its held holder joins it
const legBroke = (name, tag, H) => timed(name, async () => {
  const sc = await scene(tag, H, { gate1: true });
  const p1 = sc.end();
  await sleep(150);
  sc.end();   // joins the first end (its mark stands) — never awaited: in the red copy it waits for good
  await p1;
  const both = await waitFor(() => sc.answers.length >= 2, 1500);
  lift(sc.g1);
  return { sc, both, answers: sc.answers.map((x) => x.m), cleared: sc.session._ending === null, state: sc.session._endState, row: activeSessions.get(sc.id) === sc.session };
});
// ⑨ (e): the automation door's end of a conversation not proven gone (conversation-ops endConversation, its automation branch)
const legAuto = (name, tag, H) => timed(name, async () => {
  const sc = await scene(tag, H);
  const w = markOf(sc.dir, 'wrapper');
  if (w) STUCK.add(keyOf(w));
  let r = null, threw = null;
  try { r = await H.convOps.endConversation({ webuiId: sc.id }, { kind: 'automation', key: 'k-end-holder-window' }); } catch (e) { threw = String((e && e.message) || e); }
  if (w) STUCK.delete(keyOf(w));
  return { sc, w, r, threw, row: activeSessions.get(sc.id) === sc.session };
});

const endAll = () => {
  for (const sc of SCENES.values()) for (const p of PARTS) markOf(sc.dir, p);   // a marker not read yet (while the folder stands)
  for (const [what, m] of SEEN) { if (REAL.alive(m) === true) { try { PI.signalIdentity(m, 'SIGKILL', { what: `the suite's ${path.basename(what)}` }); } catch { } } }   // by its identity
  for (const sc of SCENES.values()) for (const k of sc.kids) { if (k.exitCode === null && k.signalCode === null) { try { k.kill('SIGKILL'); } catch { } } }   // its own child, by its handle
};
process.on('exit', endAll);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { endAll(); process.exit(130); });

console.log('§1 the legs, side by side (the long ones first; the short ones once the long ones\' first processes are gone)');
let R = {};
const threw = [];
try {
  const long = [legA('② window A — the holder held at its fork', 'a-cure', H_REAL, { second: true, hold: true }), legB('③ window B — the master held before its wrapper', 'b-cure', H_REAL, { hold: true }),
    legB('③ RED the mark on every kill', 'b-mark-any', H_MARK_ANY, { hold: true }),
    legA('RED the join cut', 'a-join-cut', H_JOIN, { second: true, hold: true }), legNotGone('④ not proven gone', 'not-gone', H_REAL, { then: 'join' }),
    legNotGone('④ the later look, gone', 'look-gone', H_LOOK, { then: 'gone' }), legNotGone('④ the later look, still there', 'look-out', H_LOOK, { then: 'out' })];
  await sleep(600);
  const short = [legOrdinary(), legA('RED the release, window A', 'a-release', H_REL, { stranger: true }), legB('RED the release, window B', 'b-release', H_REL)];
  await sleep(600);
  // 主开发 r8995 (B-318f's full round): the cure's legs and their REDs, a third wave (the box's load spread over the bounds' waits)
  const round = [legNotGone('⑤ RED the unlink outside its guard', 'sock-cut', H_SOCK, { then: 'answer' }), legLatecomer('⑥ a number handed on after its holder was let go', 'late', H_LOOK),
    legLatecomer('⑥ RED no let-go', 'late-cut', H_LATE_CUT), legOrdinary('⑦ RED the scan by substring', 'scan-cut', H_SCAN, { bystander: true }),
    legBroke('⑧ a throw after the mark', 'broke', H_BROKE), legBroke('⑧ RED the door without its settle', 'broke-cut', H_BROKE_CUT), legAuto('⑨ the automation end', 'auto', H_REAL),
    // 主开发 r9058: (6) the record's own red, (2) an argument list not read and its red, (4) the look's clearing that broke
    legNotGone('⑤ RED the record outside its guard', 'meta-cut', H_META_CUT, { then: 'answer' }), legUnread('⑩ an argument list not read after its identity', 'unread', H_REAL),
    legUnread('⑩ RED not read taken for not ours', 'unread-cut', H_UNREAD_CUT), legCleanBroke('⑪ the later look\'s clearing broke', 'clean-broke', H_LOOK)];
  // ⑫ (row B-6bb9): a fourth wave, once the bounds the others wait out are half over
  await sleep(600);
  const again = [legReadAgain('⑫ its own master, read again', 'again-own', H_LOOK), legReadAgain('⑫ another conversation\'s, read again', 'again-other', H_LOOK, { who: 'bystander' }), legReadAgain('⑫ RED only asked whether it lives', 'again-ask-only', H_ASK_ONLY),
    legReadAgain('⑫ a remote half, read again', 'again-remote', H_LOOK, { remote: true }), legReadAgain('⑫ a remote half, never read', 'again-never', H_LOOK, { remote: true, then: 'never' }), legReadAgain('⑫ RED a remote half told as done', 'again-told-done', H_TOLD_DONE, { remote: true, then: 'never' }),
    legReadAgain('⑫ a remote half, another start', 'again-start', H_LOOK, { remote: true, then: 'start' }), legReadAgain('⑫ RED by the number alone', 'again-by-number', H_BY_NUMBER, { remote: true, then: 'start' }),
    legReadAgain('⑫ read at the last look', 'again-last', H_LAST, { remote: true }), legReadAgain('⑫ RED told in the turn it was signalled', 'again-last-cut', H_LAST_CUT, { remote: true, hears: true }),
    legCalled('⑬ a dtach of another name', 'called', H_REAL), legCalled('⑬ a remote half of another name', 'called-remote', H_REAL, { remote: true }), legCalled('⑬ RED the name not asked', 'called-red', H_NO_NAME, { waitMs: 1200 })];
  for (const s of await Promise.allSettled([...long, ...short, ...round, ...again])) { if (s.status === 'fulfilled') R[s.value.sc.tag] = s.value; else threw.push(String((s.reason && s.reason.stack) || s.reason)); }
} finally {
  endAll();
  await waitFor(() => [...SCENES.values()].every((sc) => standingIn(sc.dir, PARTS).length === 0), 3000);
}
ok(threw.length === 0 && Object.keys(R).length === 34, `every leg ran to its end (${Object.keys(R).length} of 34)`, threw);
if (threw.length || Object.keys(R).length !== 34) { endAll(); report(); }
for (const r of Object.values(R)) console.log(`  · ${r.name}: the leg ${r.legMs} ms${r.ms != null ? `, the answer ${r.ms} ms after its kill` : ''}`);
const fixtures = Object.values(R).filter((r) => !r.sc.ready).map((r) => `${r.sc.tag} (wanted ${r.sc.want.join(', ')})`);
ok(fixtures.length === 0, 'fixture: every scene\'s stand-ins recorded themselves before its end was asked', fixtures);
for (const sc of SCENES.values()) activeSessions.delete(sc.id);

console.log('§2 ① an ordinary conversation');
{
  const r = R.ordinary, a = r.a;
  ok(!!a && a.m.ok === true && a.standing.length === 0 && r.cleared && r.after.length === 0 && !r.files.json && !r.files.buf && !r.row,
    `ended ok:true — at the answer nothing it started stands (answered in ${r.ms} ms), its files go off the loop (none left ${r.clearedMs} ms after the press); its row is gone`, { a, after: r.after, files: r.files, row: r.row });
  const iE = r.ev.indexOf('session-ending'), iX = r.ev.indexOf('exited'), iA = r.ev.indexOf('answer');
  ok(iE >= 0 && iX > iE && iA > iX, 'its pages hear the ending first, then \'exited\'; the answer comes last', r.ev);
  ok(r.stranger.alive && r.stranger.heard.length === 0, 'a stranger whose pid was reused between the scan and the signal (its identity read is an earlier process\'s) is never signalled', r.stranger);
  // ⑦ 主开发 r8995 (c): the scan takes a dtach (argv[0]: DTACH_CMD's base name) whose own socket argument is the path, and its children
  ok(r.bystander.alive && r.bystander.heard.length === 0, '⑦ (c) a process whose argument list merely HOLDS the socket\'s path (not a dtach, not its socket argument) is never signalled', r.bystander);
  const x = R['scan-cut'];
  ok(!!x.a && x.bystander.heard.includes('SIGTERM'), 'RED CONTROL (the scan by substring, a copy): that process is taken for a master and signalled', x.bystander);
}

console.log('§3 ② window A — the holder held at its fork');
{
  const r = R['a-cure'], [a1, a2] = r.answers;
  ok(!!a1 && a1.m.ok === true && a1.standing.length === 0 && !a1.files.json && !a1.files.buf, `the answer comes only once the holder is gone (${r.ms} ms: its hangup kept, its end by force) — ok:true, no file`, a1);
  ok(r.settled && !r.forked && r.after.length === 0 && !r.files.json && !r.files.buf, 'released after the answer: nothing forks, nothing it started stands, no <id>.json / <id>.buf', { forked: r.forked, after: r.after, files: r.files });
  ok(!!a1 && !!a2 && sameAnswer(a2.m, a1.m) && r.holderSigs.length === 1 && r.holderSigs[0] === 'SIGHUP', 'a SECOND kill sent while the first waits gets the SAME answer — and the holder heard ONE hangup (no second end)', { a1: a1 && a1.m, a2: a2 && a2.m, heard: r.holderSigs });
  ok(r.stopMet === true, 'r12010 F4: the conversation held by a move\'s press — the second kill that JOINS its end (a person\'s Stop meeting the press) marks the press\'s hold (stopMet): the press then starts nothing again (RED at 697dea69c: no mark)', { stopMet: r.stopMet });
  const j = R['a-join-cut'];
  ok(j.holderSigs.filter((s) => s === 'SIGHUP').length === 2, 'RED CONTROL (the join cut, a copy): the second kill starts a second end — the holder hears a second hangup', j.holderSigs);
  ok(j.stopMet === false, 'RED CONTROL (the join cut): no join — no mark on the hold', { stopMet: j.stopMet });
  const x = R['a-release'], xa = x.answers[0];
  ok(!!xa && xa.m.ok === true && !xa.files.json && x.forked && x.after.length > 0 && x.files.json && x.files.buf,
    `RED CONTROL (the release's order, a copy): answered ok:true at once (${x.ms} ms) — then the holder forked, ${x.after.join(' and ')} stood after the answer, and <id>.json / <id>.buf were written after it`, { atAnswer: xa, forked: x.forked, after: x.after, files: x.files });
  ok(x.strangerHeard.includes('SIGTERM'), 'RED CONTROL (the release\'s order): the stranger the scan named was signalled by its number', x.strangerHeard);
}

console.log('§4 ③ window B — the master held before its wrapper');
{
  const r = R['b-cure'];
  ok(!!r.a && r.a.m.ok === true && r.a.standing.length === 0 && !r.a.files.json && r.masterSigs.join() === 'SIGTERM' && r.holderSigs.join() === 'SIGHUP',
    `the holder first (its hangup), then the master (its stop kept, its end by force): the answer comes only once both are gone (${r.ms} ms)`, { a: r.a, master: r.masterSigs, holder: r.holderSigs });
  ok(r.settled && !r.forked && !r.wrapper && r.after.length === 0 && !r.files.json && !r.files.buf, 'released after the answer: no wrapper starts, nothing stands, no file', { forked: r.forked, after: r.after, files: r.files });
  ok(r.held === true && r.stopMet === false && !!r.a && r.a.m.ok === true, 'r12021 (主开发\'s check): a held conversation ended by ONE kill — the press\'s own end, no Stop — leaves the kill road\'s mark UNSET (the press still names the account to start on)', { held: r.held, stopMet: r.stopMet });
  const mk = R['b-mark-any'];
  ok(mk.held === true && mk.stopMet === true, 'r12021 RED CONTROL (a copy marking the hold on every kill): the press\'s own end marks it — the press would start nothing after a plain move', { held: mk.held, stopMet: mk.stopMet });
  const x = R['b-release'];
  ok(!!x.a && x.a.m.ok === true && !x.a.files.json && x.forked && x.wrapper && x.files.json && x.files.buf,
    `RED CONTROL (the release's order, a copy): answered ok:true at once (${x.ms} ms) — released, the wrapper started and its <id>.json / <id>.buf were left`, { atAnswer: x.a, forked: x.forked, files: x.files });
}

console.log('§5 ④ not proven gone — the identity reader answers «alive» for the wrapper');
{
  const r = R['not-gone'], a = r.a;
  ok(!!a && a.m.ok === false && a.m.reason === 'not-proven-gone' && JSON.stringify(a.m.pids) === JSON.stringify([r.w && r.w.pid]) && Object.keys(a.m).sort().join() === 'ok,pids,reason,resolvedId,sessionId,type',
    `ok:false, reason not-proven-gone, the pid alone (after its bounds: ${r.ms} ms)`, a && a.m);
  ok(!!a && a.files.json && a.files.buf && r.files.json && r.files.buf && r.rowAtAnswer && r.row && r.ending, 'its files and its row are KEPT, the ending still marked', { files: r.files, row: r.row, ending: r.ending });
  ok(!!a && !!r.join && sameAnswer(r.join.m, a.m) && r.join.endings === 1, 'a kill after it joins: the same answer, and no new end (its pages heard ONE ending)', r.join);
  ok(r.said === true, 'the journal says it, with the later look\'s pace (every 5 s for 120 s)');
  const g = R['look-gone'];
  ok(!!g.a && g.a.m.reason === 'not-proven-gone' && g.removed && !g.row && !g.files.json && !g.files.buf && g.exitedAfter, 'THE LATER LOOK (its pace sped in a copy): once the wrapper reads gone, its files and its row go and its pages hear \'exited\'', { removed: g.removed, files: g.files, exited: g.exitedAfter });
  const o = R['look-out'];
  ok(!!o.a && o.a.m.reason === 'not-proven-gone' && o.cleared && o.row && o.files.json && o.files.buf && !o.exited, '…still «alive» at the look\'s end: the row and its files stay, the ending is cleared (a new Terminate is a new end)', { cleared: o.cleared, row: o.row, files: o.files });
  // ⑤ 主开发 r8995 (B-318f's full round, MUST 1): THE SOCKET AND THE CONVERSATION's RECORD GO ONLY ONCE IT IS PROVEN GONE
  ok(!!a && a.sock && !a.meta && a.state === 'not-proven-gone', '⑤ MUST 1: at the not-proven-gone answer its SOCKET and its RECORD stay (a master that stands is reached by it; a start lists it again) — the row says «ended, not proven gone»', a && { sock: a.sock, meta: a.meta, state: a.state });
  ok(g.sockGone && g.metaGone, '⑤ …they go with the look that sees all gone', { sockGone: g.sockGone, metaGone: g.metaGone });
  ok(o.sockAfter && !o.metaAfter && o.state === 'not-proven-gone', '⑤ …after a look that gives up they still stand (the next start lists it again — the truth), and the row still says what it is', { sock: o.sockAfter, meta: o.metaAfter, state: o.state });
  const k = R['sock-cut'];
  ok(!!k.a && k.a.m.reason === 'not-proven-gone' && !k.a.sock, 'RED CONTROL (the unlink outside its guard, a copy): the socket is gone at the not-proven-gone answer', k.a && { sock: k.a.sock, reason: k.a.m.reason });
  const km = R['meta-cut'];   // 主开发 r9058 (6): the record's guard, its own red
  ok(!!km.a && km.a.m.reason === 'not-proven-gone' && km.a.meta === true, 'RED CONTROL (the record outside its guard, a copy): the conversation\'s record is deleted at the not-proven-gone answer', km.a && { meta: km.a.meta, reason: km.a.m.reason });
  // (b) 主开发 r8995: THE LATER LOOK NEVER GIVES UP SILENTLY — one notice where notices are read, by name and pids
  const n0 = o.notices[0], ni = n0 && n0.o && n0.o.i18n;
  ok(o.notices.length === 1 && n0.o.level === 2 && !!ni && ni.key === END_NOT_GONE_KEY && ni.params.name === o.sc.session.name && ni.params.n === 1 && ni.params.pids === String(o.w && o.w.pid) && n0.text.includes(o.sc.session.name),
    '(b) the look that gives up tells the person ONCE where notices are read (level 2, its key and params): the conversation\'s name and the pid still standing', o.notices);
}

console.log('§5b ⑥ MUST 2 — a number handed on after its holder was proven gone (a restored conversation)');
{
  const r = R.late, x = R['late-cut'];
  ok(!!r.first && r.first.reason === 'not-proven-gone' && r.kept && r.letGo && r.cleared, 'no holder identity kept: the first end reads it off the handle and KEEPS it on the conversation; the holder proven gone, its handle is LET GO — taken OFF the row (主开发 r9058); that end answers not proven gone and its look gives up', { first: r.first, kept: r.kept, letGo: r.letGo, cleared: r.cleared });
  ok(r.lateUp && r.doors.stop === 0 && r.doors.reattach === false && r.doors.envAsked === 0 && r.heardAtDoors.length === 0 && r.handleKills.length === 0,
    '(r9058) the handle\'s number naming a process started AFTER that holder: the hub\'s stop (endAttachPtys) hangs up no handle of that row, the re-attach (the dead-bridge watch\'s and the broken-stdin heal\'s door) refuses it — the latecomer hears nothing', { doors: r.doors, heard: r.heardAtDoors, kills: r.handleKills });
  ok(!!r.second && r.second.ok === true && r.late.alive && r.late.heard.length === 0, 'a second end: the latecomer never signalled (no identity is read off a handle let go)', { second: r.second, late: r.late });
  ok(x.lateUp && x.doors.stop === 1 && x.heardAtDoors.includes('SIGHUP') && x.handleKills.length >= 1, 'RED CONTROL (the copy that keeps the handle): the hub\'s stop hangs up the dead handle BY ITS NUMBER — the latecomer hears it (the re-attach door stands aside there by (1), its own red ⑩b)', { doors: x.doors, heard: x.heardAtDoors });
}

console.log('§5b2 ⑩ (2) not read is not gone · ⑪ (4) the later look\'s clearing that broke (主开发 r9058)');
{
  const r = R.unread, x = R['unread-cut'];
  ok(!!r.m && !!r.a && r.a.m.reason === 'not-proven-gone' && JSON.stringify(r.a.m.pids) === JSON.stringify([r.m.pid]) && r.master.alive && r.master.heard.length === 0 && r.sock && r.files.json && r.row,
    '⑩ the master\'s argument list not read after its identity: counted STANDING, unsignalled — the end answers not proven gone with its pid, keeps the socket, the files and the row', { a: r.a && r.a.m, master: r.master, sock: r.sock, files: r.files });
  ok(!!x.a && x.a.m.ok === true && x.master.alive && x.master.heard.length === 0 && !x.sock, 'RED CONTROL (not read taken for «not ours», a copy): answered ok:true and its socket removed while the master runs on, unsignalled', { a: x.a && x.a.m, master: x.master, sock: x.sock });
  const c = R['clean-broke'], n0 = c.notices[0], ni = n0 && n0.o && n0.o.i18n;
  ok(!!c.a && c.a.m.reason === 'not-proven-gone' && c.removed && c.exited && c.state === null && c.notices.length === 1 && n0.o.level === 2 && !!ni && ni.key === END_CLEAN_BROKE_KEY && ni.params.name === c.sc.session.name && /planted a record delete/.test(ni.params.error) && c.other.length === 0,
    '⑪ (4) the later look sees all gone and its record\'s delete throws: the rest still runs (the pages hear \'exited\', the row goes), the row\'s word no longer says «not proven gone», and the person is told ONCE where notices are read, by name, with what broke', { removed: c.removed, exited: c.exited, state: c.state, notices: c.notices });
}

console.log('§5b3 ⑫ what was not read is read again (row B-6bb9)');
{
  const notGone = (r) => !!r.a && r.a.m.ok === false && r.a.m.reason === 'not-proven-gone' && r.a.m.pids.includes(Number(r.m.pid)), kept = (r) => r.atAnswer.alive && r.atAnswer.heard.length === 0 && r.atAnswer.row && r.atAnswer.sock && !r.atAnswer.meta;
  const last = R['again-last'], lastCut = R['again-last-cut'], own = R['again-own'], other = R['again-other'], ask = R['again-ask-only'], far = R['again-remote'], never = R['again-never'], done = R['again-told-done'], start = R['again-start'], num = R['again-by-number'];
  ok(notGone(own) && kept(own) && own.over && !own.last.row && !own.last.alive && own.last.heard.includes('SIGTERM') && own.last.exited && own.last.meta && own.sockGone && own.last.notices === 0, '⑫ its own dtach, not read at the end: told «not proven gone», never signalled then; the later look reads it, ends it, and the row, the socket and the record go', { a: own.a && own.a.m, at: own.atAnswer, last: own.last });
  ok(notGone(other) && other.over && !other.last.row && other.last.alive && other.last.heard.length === 0 && other.last.exited && other.last.notices === 0, "⑫ another conversation's dtach, not read at the end: read again, it is nobody this end waits for — the row goes, and it hears nothing", { a: other.a && other.a.m, last: other.last });
  ok(ask.over && ask.last.row && ask.last.alive && ask.last.heard.length === 0 && ask.last.notices === 1, 'RED — a look that only asks whether it lives: the program runs on under a row «not proven gone» till the look gives up', ask.last);
  ok(notGone(far) && kept(far) && far.over && !far.last.row && !far.last.alive && far.last.heard.includes('SIGTERM') && far.last.exited && far.last.meta, "⑫ a remote conversation's local half, not read at the end: not told as ended, its row and its record stay; the later look reads it, ends it, and they go", { a: far.a && far.a.m, at: far.atAnswer, last: far.last });
  ok(notGone(never) && never.over && never.last.row && never.last.alive && never.last.heard.length === 0 && never.last.notices === 1 && !never.last.meta && !never.sockGone, '⑫ …one that cannot be read by the look either is never signalled: the person is told once, and the row, the socket and the record stay', { a: never.a && never.a.m, last: never.last });
  ok(!!done.a && done.a.m.ok === true && done.last.alive && done.last.meta, 'RED — a remote half that keeps it to the journal: told as ended, its record gone, while its program runs on', { a: done.a && done.a.m, last: done.last });
  ok(!!start.a && start.last.alive && start.last.heard.length === 0 && num.last.heard.includes('SIGTERM'), "⑫ a remote half signals by the start read WITH the row: a number that another process bears by then hears nothing; RED (the number alone): it does", { start: start.last, num: num.last });
  ok(notGone(last) && last.over && !last.last.row && !last.last.alive && last.last.heard.includes('SIGTERM') && last.last.exited && last.last.meta && last.last.notices === 0, '⑫ one that can be read only at the last look is ended there and looked at once more: its row and its record go, and the person is told nothing', { a: last.a && last.a.m, last: last.last });
  ok(lastCut.over && lastCut.last.row && lastCut.last.heard.includes('SIGTERM') && lastCut.last.notices === 1, 'RED — a last look that does not wait for what it signalled: the person is told of a program that is about to be gone, and the row stays', lastCut.last);
}

console.log('§5b4 ⑬ a dtach started through a script of another name (row B-6bb9)');
{
  const a = R.called, far = R['called-remote'], red = R['called-red'], done = (r) => !!r.a && r.a.m.ok === true && r.comm === 'dt-by-script';
  ok(done(a) && a.gone && a.a.standing.length === 0 && a.heard.includes('SIGTERM'), "⑬ a conversation whose dtach the kernel calls by a script's name is ended all the same: the name of the hub's own child is taken beside dtach's", { comm: a.comm, a: a.a, gone: a.gone, heard: a.heard });
  ok(done(far) && far.gone && far.heard.includes('SIGTERM'), "⑬ …a remote conversation's local half as well", { a: far.a, gone: far.gone, heard: far.heard });
  ok(done(red) && !red.gone && red.heard.length === 0, 'RED — the name not asked: told as ended, while its program runs on', { a: red.a, gone: red.gone, heard: red.heard });
}

console.log('§5c ⑧ (a) the end\'s promise always settles');
{
  const r = R.broke, x = R['broke-cut'], [a1, a2] = r.answers;
  ok(r.both && !!a1 && a1.ok === false && a1.reason === 'end-broke' && sameAnswer(a1, a2) && r.cleared && r.state === null && r.row,
    'a throw after the mark: the press AND the kill joined to it are answered by name (end-broke), the same answer; the mark and the row\'s word cleared (a new Terminate is a new end)', { answers: r.answers, cleared: r.cleared, state: r.state });
  ok(!x.both && x.answers.length === 0, 'RED CONTROL (the door without its settle, a copy): no «killed» answer comes — the joined kill waits for good', x.answers);
}

console.log('§5d ⑨ (e) the automation end, the stand-asides, the page\'s mark');
{
  const r = R.auto;
  ok(!r.threw && !!r.r && r.r.ok === false && r.r.code === 'not_proven_gone' && r.r.sessionId === r.sc.id && JSON.stringify(r.r.pids) === JSON.stringify([r.w && r.w.pid]) && r.row,
    'the automation door\'s end of a conversation not proven gone: refused not_proven_gone with its pid (never «not found»), its row kept', { r: r.r, threw: r.threw });
}
{
  // session-stdout's own create() over stand-ins (soFor, above); a re-attach that reaches its spawn is stopped by the suite's env seam
  const t0 = Date.now();
  let soSeq = 0;
  // ended (主开发 r9058 (1)): the row ENDED and not proven gone, its look given up — no end under way (`_ending` cleared), its word kept
  const standAside = (mod, { reattach = false, ended = false } = {}) => {
    const am = new Map(), id = `sess-${7301 + soSeq}-1800000000000`, sock = path.join(SOCKS, `cw-so-${++soSeq}`);
    fs.writeFileSync(sock, '');   // the socket stand-in, THERE (the onExit's detach road reads it; an end not proven gone keeps it)
    let onExit = null;
    const so = soFor(mod, am), SO = so.SO;
    const kills = [], duck = { onData: () => ({ dispose() { } }), onExit: (cb) => { onExit = cb; return { dispose() { } }; }, write() { }, resize() { }, kill: (sig) => { kills.push(sig || 'SIGHUP'); } };
    const session = { name: 'stand aside', mode: 'terminal', backend: 'claude', cwd: ROOT, clients: new Map(), buffer: '', createdAt: Date.now(), sockName: path.basename(sock), socketPath: sock, ...(ended ? { _ending: null, _endState: 'not-proven-gone' } : { _ending: new Promise(() => { }) }) };
    am.set(id, session);
    SO.setupSessionPty(session, id, duck);
    const out = { armed: typeof onExit === 'function' };
    if (!reattach) { try { if (onExit) onExit({ exitCode: 0, signal: 1 }); } catch (e) { out.threw = String((e && e.message) || e); } }
    else { try { out.r = SO.reattachLocalPty(id, session, 'the suite asks a re-attach'); } catch (e) { out.threw = String((e && e.message) || e); } }
    Object.assign(out, { pty: session.pty === duck, attempts: session._reattachAttempts || 0, kills: kills.slice(), envAsked: so.envAsked, row: am.get(id) === session });
    am.delete(id);   // a ladder a red copy armed finds the row gone and stops
    return out;
  };
  const e1 = standAside(SO_REAL), e0 = standAside(SO_EXIT_CUT), r1 = standAside(SO_REAL, { reattach: true }), r0 = standAside(SO_REATTACH_CUT, { reattach: true });
  ok(e1.armed && !e1.threw && !e1.pty && e1.attempts === 0 && e1.row, 'session-stdout onExit under an end: the holder\'s exit stands aside — its handle LET GO (off the row: an exit seen, 主开发 r9058), no re-attach ladder, no teardown', e1);
  ok(e0.armed && !e0.pty && e0.attempts === 1, 'RED CONTROL (onExit without its stand-aside, a copy): the holder\'s exit drops the handle and starts the re-attach ladder', e0);
  ok(r1.r === false && !r1.threw && r1.kills.length === 0 && r1.envAsked === 0 && r1.pty, 'session-stdout reattachLocalPty under an end: refused — the handle not hung up, no attach started', r1);
  ok(r0.threw === SPAWN_STOP && r0.kills.length === 1 && r0.envAsked === 1, 'RED CONTROL (the re-attach without its stand-aside, a copy): it hangs up the holder\'s handle and reaches the spawn of a new attach', r0);
  console.log(`  · ⑨ the two stand-asides and their REDs: ${Date.now() - t0} ms`);
  // ⑩b 主开发 r9058 (1): AN ENDED ROW IS NOT HEALED — ended, not proven gone, its look given up (no end under way): onExit and the one
  // re-attach (the dead-bridge watch's and the broken-stdin heal's door) stand aside as under an end; RED each: the guards as the round's
  // cure had them (an end under way only)
  const e2 = standAside(SO_REAL, { ended: true }), e3 = standAside(SO_EXIT_ENDED_CUT, { ended: true });
  const r2 = standAside(SO_REAL, { reattach: true, ended: true }), r3 = standAside(SO_REATTACH_ENDED_CUT, { reattach: true, ended: true });
  ok(e2.armed && !e2.threw && !e2.pty && e2.attempts === 0 && e2.row, '⑩b (1) a row ended and not proven gone (its look given up): its holder\'s exit lets the handle go and arms no re-attach ladder — nothing attaches to it by itself', e2);
  ok(e3.armed && e3.attempts === 1, 'RED CONTROL (onExit standing aside under an end under way only, a copy): that exit arms the re-attach ladder on the ended row', e3);
  ok(r2.r === false && !r2.threw && r2.kills.length === 0 && r2.envAsked === 0 && r2.pty, '⑩b (1) …and the re-attach (the dead-bridge watch\'s heal, the broken-stdin heal) refuses it: no hangup, no attach started', r2);
  ok(r3.threw === SPAWN_STOP && r3.kills.length === 1 && r3.envAsked === 1, 'RED CONTROL (the re-attach standing aside under an end under way only, a copy): it hangs up the ended row\'s handle and reaches the spawn of a new attach', r3);
  // typed words: the person's chat send (user-input, the For-you reply's door too) refused by name; a terminal's keys written nowhere
  const UI = require(path.join(REPO, 'src/server/user-input.js'));
  const am = new Map(), writes = [], sid = 'sess-7390-1800000000000';
  am.set(sid, { name: 'ended row', mode: 'chat', backend: 'claude', clients: new Map(), socketPath: path.join(SOCKS, 'cw-ui'), _ending: null, _endState: 'not-proven-gone', pty: { pid: noProcessPid(1), write: (x) => writes.push(x), kill() { } } });
  let sent = null; try { sent = UI.createUserInputSender({ activeSessions: am, BUFFERS_DIR: BUF }).send(sid, 'a word typed into an ended row'); } catch (e) { sent = { threw: String((e && e.message) || e) }; }
  ok(!!sent && sent.ok === false && sent.code === 'not_chat' && /was ended/.test(String(sent.error)) && writes.length === 0, '⑩b (1) typed words into the ended row go nowhere: the send is refused by name (not_chat, «this conversation was ended …»), nothing written', { sent, writes });
  const tsid = 'sess-7391-1800000000000', tw = [];
  activeSessions.set(tsid, { name: 'ended terminal', mode: 'terminal', backend: 'claude', clients: new Map(), socketPath: path.join(SOCKS, 'cw-tk'), _ending: null, _endState: 'not-proven-gone', pty: { pid: noProcessPid(1), write: (x) => tw.push(x), kill() { } } });
  const csid = 'sess-7392-1800000000000', cw = [];   // the control: the same frame into a live row IS written (the door reached)
  activeSessions.set(csid, { name: 'live terminal', mode: 'terminal', backend: 'claude', clients: new Map(), socketPath: path.join(SOCKS, 'cw-tc'), pty: { pid: noProcessPid(1), write: (x) => cw.push(x), kill() { } } });
  H_REAL.frame({ type: 'input', sessionId: tsid, data: 'ls\r' });
  H_REAL.frame({ type: 'input', sessionId: csid, data: 'ls\r' });
  await sleep(30);
  activeSessions.delete(tsid); activeSessions.delete(csid);
  ok(tw.length === 0 && cw.length === 1, '⑩b (1) …and a terminal\'s keys into it are written nowhere (the row\'s own word, «Ended, not proven gone», says why) — the same frame into a live row is written (the control)', { ended: tw, live: cw });
  // row B-437e unit 3b (主开发 r15702 (ii)): a page's own bytes for a CHAT conversation, a wrapper's verb spelled in them: refused by name, nothing
  // written. RED (a copy whose door does not ask the mode): the wrapper would read it and take the conversation back, asked by nobody
  const VERB = JSON.stringify({ type: 'rewind-thread', requestId: 'vsr-raw', beforeTurnId: 'turn-1' }) + '\n';
  const rawInto = async (H, rid) => { const got = [], from = SENT.length; activeSessions.set(rid, { name: 'live chat', mode: 'chat', backend: 'codex', clients: new Map(), socketPath: path.join(SOCKS, 'cw-raw'), pty: { pid: noProcessPid(1), write: (x) => got.push(x), kill() { } } });
    H.frame({ type: 'input', sessionId: rid, data: VERB }); await sleep(30); activeSessions.delete(rid); return { got, said: SENT.slice(from).filter((x) => x.via === H.tag && x.m && x.m.code === 'not-a-terminal').map((x) => x.m.sessionId) }; };
  const H_KEYS_CUT = handlerOf(M.load(WS_REL, anchored(WS_SRC, "if (session.mode === 'chat') { try { ws.send(JSON.stringify({ type: 'error', code: 'not-a-terminal',", "if (false) { try { ws.send(JSON.stringify({ type: 'error', code: 'not-a-terminal',", '3b: keys into a chat'), 'keys-cut'), 'keys-cut');
  const raw = await rawInto(H_REAL, 'sess-7393-1800000000000'), rawRed = await rawInto(H_KEYS_CUT, 'sess-7394-1800000000000');
  ok(raw.got.length === 0 && JSON.stringify(raw.said) === '["sess-7393-1800000000000"]', 'a page\'s raw bytes for a chat conversation are written nowhere, and the page is told by name', raw);
  ok(rawRed.got.length === 1 && rawRed.got[0] === VERB, 'RED CONTROL (the mode not asked, a copy): they reach the wrapper\'s input as they came', rawRed);
}
{
  // the page: killSession's OWN text (src/lib/session-lifecycle.js) run over a stand-in socket and sidebar — no DOM; the card by text
  const t0 = Date.now(), lc = read('src/lib/session-lifecycle.js'), head = '  killSession(webuiId, backendSessionId) {', i = lc.indexOf(head), j = i >= 0 ? lc.indexOf('\n  },', i) : -1;
  const body = i >= 0 && j > i ? lc.slice(i + head.length, j) : '', TIMEOUT_AT = 'onTimeout: () => { cancel(); down(); }', toasts = [];
  const tr = (k, p) => (p ? Object.entries(p).reduce((x, [a, b]) => x.split(`{${a}}`).join(String(b)), k) : k);
  const build = (text) => { try { return new Function('showToast', 't', `return function (webuiId, backendSessionId) {${text}\n};`)((m, o) => { toasts.push({ m, o }); }, tr); } catch { return null; } };
  const page = () => { const reqs = [], renders = []; return { reqs, renders, ws: { send() { }, request: (msg, match, opts) => { const r = { msg, match, opts, cancelled: 0 }; reqs.push(r); return () => { r.cancelled++; }; } }, sidebar: { _render: () => { renders.push(1); } } }; };
  const kill = body.includes(TIMEOUT_AT) ? build(body) : null, killRel = kill ? build(anchored(body, TIMEOUT_AT, 'onTimeout: () => cancel()', 'the release\'s timeout')) : null;   // stale-pins: kept (the release's own text, a red copy's replacement)
  const run = (fn, id, then) => { const app = page(); fn.call(app, id, null); const drawn = !!app._endingIds && app._endingIds.has(id) && app.renders.length === 1, r = app.reqs[0]; if (r) then(r); return { drawn, after: !!app._endingIds && app._endingIds.has(id), renders: app.renders.length, cancelled: r ? r.cancelled : -1 }; };
  ok(!!kill && !!killRel, 'the page\'s killSession text builds (and its release-timeout copy)');
  if (kill && killRel) {
    const ans = run(kill, 'sess-9301-1', (r) => r.match({ type: 'killed', sessionId: 'sess-9301-1', ok: true }));
    const late = run(kill, 'sess-9302-1', (r) => r.opts.onTimeout());
    const rel = run(killRel, 'sess-9303-1', (r) => r.opts.onTimeout());
    ok(ans.drawn && !ans.after && ans.renders === 2, 'the page\'s «Ending…» mark is drawn at the press and taken down at the hub\'s answer', ans);
    ok(late.drawn && !late.after && late.cancelled === 1, '…and taken down when the ask times out (cancelled) — never left drawn until a reload', late);
    ok(rel.drawn && rel.after && rel.cancelled === 1, 'RED CONTROL (the release\'s timeout, a copy of the text): the ask cancelled, the mark stays drawn', rel);
    toasts.length = 0;
    run(kill, 'sess-9304-1', (r) => r.match({ type: 'killed', sessionId: 'sess-9304-1', ok: false, reason: 'not-proven-gone', pids: [4242] }));
    run(kill, 'sess-9305-1', (r) => r.match({ type: 'killed', sessionId: 'sess-9305-1', ok: false, reason: 'end-broke' }));
    ok(toasts.length === 2 && toasts[0].o.type === 'warn' && toasts[0].m.includes('(pid 4242)') && toasts[1].o.type === 'error' && toasts[1].m === BROKE_KEY,
      'the answers are said where the person pressed: not proven gone (its pid, a warning), an end that broke (by name, an error)', toasts);
  }
  const card = read('src/lib/session-card.js'), side = read('src/lib/sidebar.js'), srv = read('server.js'), zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  ok((card.match(/tr\('Ending…'\)/g) || []).length === 1 && (card.match(/session-card-ending/g) || []).length === 1 && card.includes("s.ending === 'not-proven-gone' ? tr('Ended, not proven gone')") && /\n  const connLabel = s\.status === 'stopped' && s\.liveness === 'unknown'/.test(card),
    'the card (by text): ONE visible mark of an end — its sub-line, «Ending…» or «Ended, not proven gone»; the connection label carries no end word');
  ok(srv.includes('createdAt: s.createdAt, ending: s._endState || null,') && side.includes("  ending: { digest: (v) => v || '' },") && [END_NOT_GONE_KEY, END_CLEAN_BROKE_KEY, BROKE_KEY, 'Ended, not proven gone'].every((k) => zh.includes(JSON.stringify(k) + ':') && ja.includes(JSON.stringify(k) + ':')),
    'the row\'s word rides the active list (server.js `ending`, on an existing line; the sidebar carries it and gates its render on it); its words, the notice\'s and the broken end\'s have zh and ja rows');
  console.log(`  · ⑨ the page's mark and the card's pins: ${Date.now() - t0} ms`);
}

console.log('§5e r12010 F6 (2): ONE frame through the REAL ws door while a move\'s press holds the conversation');
{
  // a person's Enter (chat-input, its msgId and a reqId) on a chat conversation a move holds (session._moveHold — src/server/conversation-move.js
  // pressLive): refused BY NAME before anything reads its pty — scoped to the press, its handles echoed (the page puts the words back in the
  // box by msgId: src/lib/chat-view.js, its branch pinned in test-conversation-move ⑫; the page's own leg needs a browser page under a press
  // that stands still — not formed in a fast suite), nothing written. RED: a copy of the door without the held door
  const drive = async (H, id) => {
    const wrote = [];
    activeSessions.set(id, { name: 'held by a move', mode: 'chat', backend: 'antigravity', cwd: ROOT, clients: new Map(), buffer: '', createdAt: Date.now(),
      pty: { pid: noProcessPid(2), write: (d) => { wrote.push(d); return true; }, onData: () => ({ dispose() { } }), onExit: () => ({ dispose() { } }), resize() { }, kill() { } }, _moveHold: { to: 'agy-bbbbbbbbbbbb', at: Date.now() } });
    const n0 = SENT.length;
    try { await H.frame({ type: 'chat-input', sessionId: id, msgId: 'm-held-1', reqId: 'r-held-1', text: 'typed while it moves' }); } catch { }
    await sleep(80);
    activeSessions.delete(id);
    return { got: SENT.slice(n0).filter((x) => x.via === H.tag && x.m && x.m.sessionId === id).map((x) => x.m), wrote: wrote.length };
  };
  const p = await drive(H_REAL, 'sess-9401-1800000000000');
  const g = p.got.find((m) => m.code === 'conversation-moving') || null;
  ok(p.got.length === 1 && !!g && g.type === 'error' && g.scope === 'action' && g.msgId === 'm-held-1' && g.reqId === 'r-held-1' && g.of === 'chat-input' && g.error === 'It is being moved to another account — this was not sent to it. Send it again once it runs there.' && p.wrote === 0,
    'F6 (2): a person\'s send while a move holds the conversation — ONE refusal by name, its handles echoed (msgId, reqId, the act), nothing written into its pty', p);
  const c = await drive(H_HELD_CUT, 'sess-9402-1800000000000');
  ok(!c.got.some((m) => m.code === 'conversation-moving'), 'F6 (2) RED (the held door cut, a copy): no refusal by name — the send goes on to the handler', c);
}

console.log('§6 the copies and the processes');
for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 3 })) ok(c.pass, c.name, c.detail);
{
  const left = [...SCENES.values()].flatMap((sc) => standingIn(sc.dir, PARTS).map((p) => `${sc.tag}/${p}`));
  ok(left.length === 0, 'every process this suite started is gone (ended by its identity)', left);
}
console.log(`  · the suite: ${Date.now() - T_START} ms`);
report();
