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
const heldOn = (gate, then) => { if (!gate || !fs.existsSync(gate)) return false; const t = setInterval(() => { if (!fs.existsSync(gate)) { clearInterval(t); then(); } }, 20); return true; };
`;
const STAND_INS = {
  // the HOLDER (dtach -c): held before its fork on VS_GATE1, a hangup or a stop KEPT while held (only a SIGKILL ends it); then the
  // detached MASTER (its own session, the socket path on its command line), and its own end if it kept a signal; unheld, a hangup or
  // a stop ends it (dtach's attach side)
  holder: HEAD + `const { sock, rest } = argOf();
let held = true, kept = 0;
for (const s of ['SIGHUP', 'SIGTERM']) process.on(s, () => { note('holder.sigs', s); if (held) { kept++; return; } process.exit(129); });
mark('holder.json', { pid: process.pid, start: startOf() });
const fork = () => {
  held = false;
  const m = spawn(process.execPath, [E.VS_MASTER_JS, '-c', sock, '-E', '-r', 'none', ...rest], { detached: true, stdio: 'ignore', cwd: D });
  m.unref();
  mark('holder.forked', { master: m.pid });
  if (kept) process.exit(129);
};
if (!heldOn(E.VS_GATE1, fork)) fork();
setInterval(() => { }, 1 << 30);
`,
  // the MASTER (dtach's forked master): its socket a plain file; held before it starts its WRAPPER on VS_GATE2 (a stop or a hangup kept
  // while held, only a SIGKILL ends it); then its own end if it kept a signal; unheld, a stop ends it
  master: HEAD + `const { sock, rest } = argOf();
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
  // a STRANGER: its command line carries the conversation's socket path (the scan names it); it records what it hears and runs on
  stranger: HEAD + `for (const s of ['SIGHUP', 'SIGTERM']) process.on(s, () => note('stranger.sigs', s));
mark('stranger.json', { pid: process.pid, start: startOf() });
setInterval(() => { }, 1 << 30);
`,
};
const BINS = {};
for (const [n, t] of Object.entries(STAND_INS)) { BINS[n] = path.join(BIN, n + '.cjs'); fs.writeFileSync(BINS[n], t); }

// ── THE MARKERS: each stand-in's own pid and start, as identities; what each one heard ───────────────────────────────────────────────
const BOOT = PI.bootIdOf();
const PARTS = ['holder', 'master', 'wrapper', 'stranger'], OWN = ['holder', 'master', 'wrapper'];
const SEEN = new Map();   // every identity a marker gave, kept in memory: the exit's own end reads it (the scratch folder may be gone by then)
const markOf = (dir, name) => { try { const o = JSON.parse(fs.readFileSync(path.join(dir, name + '.json'), 'utf8')); const id = o && o.pid > 1 ? { pid: o.pid, starttime: o.start, bootId: BOOT } : null; if (id) SEEN.set(path.join(dir, name), id); return id; } catch { return null; } };
const sigsOf = (dir, name) => { try { return fs.readFileSync(path.join(dir, name + '.sigs'), 'utf8').split('\n').filter(Boolean); } catch { return []; } };
const standingIn = (dir, parts = OWN) => parts.filter((p) => { const m = markOf(dir, p); return !!m && REAL.alive(m) === true; });
const lift = (f) => { try { fs.unlinkSync(f); } catch { } };
const sameAnswer = (x, y) => { const k = (o) => JSON.stringify(Object.keys(o || {}).sort().map((n) => [n, o[n]])); return !!x && !!y && k(x) === k(y); };

// ── THE HUB's WS HANDLER (the real one, and its copies), over one map of live sessions ─────────────────────────────────────────────────
const activeSessions = new Map(), EVENTS = [], SCENES = new Map();
const answered = (m) => {
  if (!m || m.type !== 'killed') return;
  const sc = SCENES.get(m.resolvedId) || SCENES.get(m.sessionId);
  if (!sc) return;
  sc.answers.push({ at: Date.now(), m, standing: standingIn(sc.dir), files: { json: fs.existsSync(sc.json), buf: fs.existsSync(sc.buf) } });   // AT the answer
  EVENTS.push({ at: Date.now(), id: sc.id, type: 'answer' });
};
function handlerOf(WSH, tag) {
  const ctx = new Proxy({ activeSessions, WS_OPEN: 1, BUFFERS_DIR: BUF, SOCKETS_DIR: SOCKS, DTACH_CMD: BINS.holder, NODE_CMD: process.execPath, fs, path, os,
    telemetry: { record() { } }, serverNotice: () => 1, activeSessionsPayload: () => [], broadcastActiveSessions() { }, refreshWebuiPids() { }, deleteSessionMeta() { },
    broadcastToSession: (s, id, m) => EVENTS.push({ at: Date.now(), id, type: m && m.type, via: tag }),
    readSessionMeta: () => ({}), writeSessionMeta: () => Promise.resolve(true), readLayouts: () => ({}), writeLayouts() { } },
    { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
  const on = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } };
  WSH.registerWsHandler(wss, ctx);
  const h = {}, sock = { readyState: 1, bufferedAmount: 0, send: (t) => { let m = null; try { m = JSON.parse(t); } catch { m = null; } answered(m); }, on: (ev, fn) => { h[ev] = fn; }, ping() { }, terminate() { }, close() { } };
  wss.clients.add(sock); on.connection(sock);
  return { tag, kill: (frame) => h.message(JSON.stringify({ type: 'kill', ...frame })) };
}

// ── ONE CONVERSATION: its holder spawned as the create spawns it, its session shaped as the create shapes it ─────────────────────────
const ENV0 = { PATH: process.env.PATH || '/usr/bin:/bin', HOME: process.env.HOME || ROOT };
let seq = 0;
async function scene(tag, H, { gate1 = false, gate2 = false, stranger = false } = {}) {
  const num = 7101 + seq++, id = `sess-${num}-1800000000000`, sockName = `cw-${num}-1800000000000`;
  const dir = path.join(ROOT, tag); fs.mkdirSync(dir, { recursive: true });
  const sc = { tag, id, dir, H, sock: path.join(SOCKS, sockName), json: path.join(BUF, id + '.json'), buf: path.join(BUF, id + '.buf'), g1: path.join(dir, 'gate1'), g2: path.join(dir, 'gate2'), answers: [], ptyKills: [], kids: [] };
  if (gate1) fs.writeFileSync(sc.g1, '');
  if (gate2) fs.writeFileSync(sc.g2, '');
  SCENES.set(id, sc);
  const env = { ...ENV0, VS_SCENE_DIR: dir, VS_MASTER_JS: BINS.master, VS_GATE1: sc.g1, VS_GATE2: sc.g2 };
  const holder = spawn(process.execPath, [BINS.holder, '-c', sc.sock, '-E', '-r', 'none', process.execPath, BINS.wrapper, sc.buf, sc.json], { cwd: dir, env, stdio: 'ignore' });
  sc.kids.push(holder);
  const holderId = REAL.identityOf(holder.pid);   // as src/ws-create.js reads it: in the spawn's own turn
  // node-pty's kill is a hangup to its child through the handle — the release's road (the cure ends the holder by its identity instead)
  const duck = { pid: holder.pid, onData: () => ({ dispose() { } }), onExit: () => ({ dispose() { } }), write() { }, resize() { },
    kill: (sig) => { sc.ptyKills.push(sig || 'SIGHUP'); try { holder.kill(sig || 'SIGHUP'); } catch { } } };
  if (stranger) sc.kids.push(spawn(process.execPath, [BINS.stranger, '--near', sc.sock], { cwd: dir, env, stdio: 'ignore' }));
  const want = ['holder', ...(gate1 ? [] : ['master', ...(gate2 ? [] : ['wrapper'])]), ...(stranger ? ['stranger'] : [])];
  sc.ready = await waitFor(() => want.every((p) => !!markOf(dir, p)), 8000) && !!holderId;
  sc.want = want;
  if (stranger) { const s = markOf(dir, 'stranger'); if (s) STALE.add(keyOf(s)); }
  sc.session = { name: `end holder ${tag}`, mode: 'terminal', backend: 'claude', cwd: dir, clients: new Map(), buffer: '', createdAt: Date.now(), sockName, socketPath: sc.sock, pty: duck, _holderId: holderId };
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
  '          for (const dpid of await pidsMatchingCmdline(session.socketPath)) {',
  '            if (dpid && dpid !== session.pty?.pid) {',
  '              if (ownTree) readTree(dpid);',
  `              try { ${RELEASE_SIGNAL}(dpid, 'SIGTERM'); } catch {}`,   // stale-pins: kept (the release's own line, the red copy's replacement)
  '            }',
  '          }',
  '        } catch {}'].join('\n');
const relSrc = anchored(anchored(WS_SRC, 'if (localDtach) standing = await endLocalDtach(); else await endRemoteHalf();', RELEASE_ROAD, 'the release order: the one scan, the stop by number, one turn'),
  'if (session.pty && !holderOwn) session.pty.kill();', 'if (session.pty) session.pty.kill();', 'the release order: the pty\'s hangup after the scan');   // stale-pins: kept (the release's own text, the red copy's replacement)
const joinSrc = anchored(WS_SRC, 'if (js && js._ending) {', 'if (false && js) {', 'the join cut');
const lookSrc = anchored(WS_SRC, 'lookEveryMs: 5000, lookForMs: 120000 }', 'lookEveryMs: 40, lookForMs: 600 }', 'the later look\'s pace (its only edit)');
const H_REAL = handlerOf(require(path.join(REPO, WS_REL)), 'real');
const H_REL = handlerOf(M.load(WS_REL, relSrc, 'release-order'), 'release');
const H_JOIN = handlerOf(M.load(WS_REL, joinSrc, 'join-cut'), 'join-cut');
const H_LOOK = handlerOf(M.load(WS_REL, lookSrc, 'look-pace'), 'look-pace');

// ── THE WIRING, read off the product's text ──────────────────────────────────────────────────────────────────────────────────────────
console.log('§0 the wiring');
{
  const wc = read('src/ws-create.js'), ss = read('src/server/session-stdout.js'), lc = read('src/lib/session-lifecycle.js');
  const iSpawn = wc.indexOf("createPty = pty.spawn(DTACH_CMD, ['-c', socketPath, '-E', '-r', 'none', ...r6Argv]"), iId = wc.indexOf("if (createPty) { try { session._holderId = require('./proc-identity').identityOf(createPty.pid); } catch { session._holderId = null; } }");
  ok(iSpawn > 0 && iId > iSpawn && iId - iSpawn < 800, 'ws-create: the holder\'s identity is read in its spawn\'s own turn, right after it (session._holderId)', { iSpawn, iId });
  const iExit = ss.indexOf('  ptyProcess.onExit((ev) => {'), iGone = ss.indexOf('    if (!activeSessions.has(id)) return;', iExit), iEnding = ss.indexOf('    if (session._ending) return;', iExit);
  ok(iExit > 0 && iGone > iExit && iEnding > iGone && iEnding - iGone < 400 && /if \(!activeSessions\.has\(id\) \|\| !session\.socketPath\) return false;\n  if \(session\._ending\) return false;/.test(ss),
    'session-stdout: an end under way owns the session — its holder\'s exit starts no re-attach ladder and no teardown, and the one re-attach refuses it', { iExit, iGone, iEnding });
  const body = WS_SRC.slice(WS_SRC.indexOf('const endSessionBody = async (data'), WS_SRC.indexOf('  const byOfWs = (ws) =>'));
  ok(body.length > 1000 && !/process\.kill\(/.test(body) && /PI\.signalIdentity\(holder, 'SIGHUP'/.test(body) && /for \(const m of masters\) PI\.signalIdentity\(m, 'SIGTERM'/.test(body),
    'ws-handler endSessionBody: no signal by a bare number — the holder, then each master, through proc-identity\'s signalIdentity');
  ok(/const END_BOUNDS = \{ holderMs: 2000, holderHardMs: 1000, namedMs: 2000, namedHardMs: 1000, pollMs: 25, noProcPollMs: 250, lookEveryMs: 5000, lookForMs: 120000 \};/.test(WS_SRC),
    'the bounds: the holder 2 s then 1 s by force, every process named 2 s then 1 s by force, a 25 ms poll (250 ms where each look is a `ps` run); the later look every 5 s for 2 minutes');
  const KEY = 'The conversation was ended, but {n} of its processes may still be running (pid {pids}) — VibeSpace checks again for two minutes and removes it once they are gone.';
  ok(lc.includes("m.reason === 'not-proven-gone'") && lc.includes(`t('${KEY}'`) && read('src/lib/i18n-zh.js').includes(JSON.stringify(KEY) + ':') && read('src/lib/i18n-ja.js').includes(JSON.stringify(KEY) + ':'),
    'the page that pressed Terminate says «not proven gone» in the person\'s words (its zh and ja rows)');
}

// ── THE LEGS ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const timed = async (name, fn) => { const t = Date.now(); const r = await fn(); r.legMs = Date.now() - t; r.name = name; return r; };
const legOrdinary = () => timed('① ordinary', async () => {
  const sc = await scene('ordinary', H_REAL, { stranger: true });
  const at = Date.now(); await sc.end({ endTree: true });
  const a = sc.answers[0];
  return { sc, a, ms: a ? a.at - at : null, ev: EVENTS.filter((e) => e.id === sc.id).map((e) => e.type), row: activeSessions.has(sc.id), after: standingIn(sc.dir), files: { json: fs.existsSync(sc.json), buf: fs.existsSync(sc.buf) },
    stranger: { alive: REAL.alive(markOf(sc.dir, 'stranger')) === true, heard: sigsOf(sc.dir, 'stranger') } };
});
const legA = (name, tag, H, { second = false, stranger = false } = {}) => timed(name, async () => {
  const sc = await scene(tag, H, { gate1: true, stranger });
  const at = Date.now(), p1 = sc.end();
  if (second) await sleep(150);
  await Promise.all([p1, second ? sc.end() : null]);
  const holder = markOf(sc.dir, 'holder');
  lift(sc.g1);   // THE GATE GOES only after the answer
  // bounded: the holder's identity gone (it can fork nothing more) — or, where it lived on, its fork and the wrapper's start
  const settled = await waitFor(() => REAL.alive(holder) !== true && (!fs.existsSync(path.join(sc.dir, 'holder.forked')) || !!markOf(sc.dir, 'wrapper')), 3000);
  return { sc, at, answers: sc.answers.slice(), ms: sc.answers[0] ? sc.answers[0].at - at : null, settled, holderSigs: sigsOf(sc.dir, 'holder'), forked: fs.existsSync(path.join(sc.dir, 'holder.forked')),
    after: standingIn(sc.dir), files: { json: fs.existsSync(sc.json), buf: fs.existsSync(sc.buf) }, strangerHeard: sigsOf(sc.dir, 'stranger') };
});
const legB = (name, tag, H) => timed(name, async () => {
  const sc = await scene(tag, H, { gate2: true });
  const at = Date.now(); await sc.end();
  const master = markOf(sc.dir, 'master');
  lift(sc.g2);   // THE GATE GOES only after the answer
  const settled = await waitFor(() => REAL.alive(master) !== true && (!fs.existsSync(path.join(sc.dir, 'master.forked')) || !!markOf(sc.dir, 'wrapper')), 3000);
  return { sc, at, a: sc.answers[0], ms: sc.answers[0] ? sc.answers[0].at - at : null, settled, holderSigs: sigsOf(sc.dir, 'holder'), masterSigs: sigsOf(sc.dir, 'master'), forked: fs.existsSync(path.join(sc.dir, 'master.forked')),
    wrapper: !!markOf(sc.dir, 'wrapper'), after: standingIn(sc.dir), files: { json: fs.existsSync(sc.json), buf: fs.existsSync(sc.buf) } };
});
const legNotGone = (name, tag, H, { then = 'join' } = {}) => timed(name, async () => {
  const sc = await scene(tag, H);
  const w = markOf(sc.dir, 'wrapper');
  if (w) STUCK.add(keyOf(w));   // THE SEAM: the identity reader answers «alive» for the wrapper
  const at = Date.now(); await sc.end();
  const a = sc.answers[0], out = { sc, w, a, ms: a ? a.at - at : null, rowAtAnswer: activeSessions.get(sc.id) === sc.session, ending: !!(sc.session._ending && typeof sc.session._ending.then === 'function') };
  if (then === 'join') {
    await sc.end();
    out.join = { m: sc.answers[1] ? sc.answers[1].m : null, endings: EVENTS.filter((e) => e.id === sc.id && e.type === 'session-ending').length };
    out.said = JOURNAL.some((l) => l.includes(`[session] ${sc.id} `) && l.includes('are not proven gone') && l.includes('looked at again every 5 s for 120 s'));
  } else if (then === 'gone') {
    if (w) STUCK.delete(keyOf(w));   // the wrapper reads gone now (it ended long ago)
    out.removed = await waitFor(() => !activeSessions.has(sc.id), 2500);
    const mine = EVENTS.filter((e) => e.id === sc.id).map((e) => e.type);
    out.exitedAfter = mine.indexOf('exited') > mine.indexOf('answer') && mine.indexOf('answer') >= 0;   // by the order of what was said, never by the clock
  } else {
    out.cleared = await waitFor(() => sc.session._ending === null, 2500);
    out.exited = EVENTS.some((e) => e.id === sc.id && e.type === 'exited');
  }
  out.row = activeSessions.get(sc.id) === sc.session;
  out.files = { json: fs.existsSync(sc.json), buf: fs.existsSync(sc.buf) };
  if (w) STUCK.delete(keyOf(w));
  return out;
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
  const long = [legA('② window A — the holder held at its fork', 'a-cure', H_REAL, { second: true }), legB('③ window B — the master held before its wrapper', 'b-cure', H_REAL),
    legA('RED the join cut', 'a-join-cut', H_JOIN, { second: true }), legNotGone('④ not proven gone', 'not-gone', H_REAL, { then: 'join' }),
    legNotGone('④ the later look, gone', 'look-gone', H_LOOK, { then: 'gone' }), legNotGone('④ the later look, still there', 'look-out', H_LOOK, { then: 'out' })];
  await sleep(600);
  const short = [legOrdinary(), legA('RED the release, window A', 'a-release', H_REL, { stranger: true }), legB('RED the release, window B', 'b-release', H_REL)];
  for (const s of await Promise.allSettled([...long, ...short])) { if (s.status === 'fulfilled') R[s.value.sc.tag] = s.value; else threw.push(String((s.reason && s.reason.stack) || s.reason)); }
} finally {
  endAll();
  await waitFor(() => [...SCENES.values()].every((sc) => standingIn(sc.dir, PARTS).length === 0), 3000);
}
ok(threw.length === 0 && Object.keys(R).length === 9, `every leg ran to its end (${Object.keys(R).length} of 9)`, threw);
if (threw.length || Object.keys(R).length !== 9) { endAll(); report(); }
for (const r of Object.values(R)) console.log(`  · ${r.name}: the leg ${r.legMs} ms${r.ms != null ? `, the answer ${r.ms} ms after its kill` : ''}`);
const fixtures = Object.values(R).filter((r) => !r.sc.ready).map((r) => `${r.sc.tag} (wanted ${r.sc.want.join(', ')})`);
ok(fixtures.length === 0, 'fixture: every scene\'s stand-ins recorded themselves before its end was asked', fixtures);
for (const sc of SCENES.values()) activeSessions.delete(sc.id);

console.log('§2 ① an ordinary conversation');
{
  const r = R.ordinary, a = r.a;
  ok(!!a && a.m.ok === true && a.standing.length === 0 && !a.files.json && !a.files.buf && r.after.length === 0 && !r.files.json && !r.files.buf && !r.row,
    `ended ok:true — at the answer nothing it started stands and no file is left (answered in ${r.ms} ms); its row is gone`, { a, after: r.after, files: r.files, row: r.row });
  const iE = r.ev.indexOf('session-ending'), iX = r.ev.indexOf('exited'), iA = r.ev.indexOf('answer');
  ok(iE >= 0 && iX > iE && iA > iX, 'its pages hear the ending first, then \'exited\'; the answer comes last', r.ev);
  ok(r.stranger.alive && r.stranger.heard.length === 0, 'a stranger whose pid was reused between the scan and the signal (its identity read is an earlier process\'s) is never signalled', r.stranger);
}

console.log('§3 ② window A — the holder held at its fork');
{
  const r = R['a-cure'], [a1, a2] = r.answers;
  ok(!!a1 && a1.m.ok === true && a1.standing.length === 0 && !a1.files.json && !a1.files.buf, `the answer comes only once the holder is gone (${r.ms} ms: its hangup kept, its end by force) — ok:true, no file`, a1);
  ok(r.settled && !r.forked && r.after.length === 0 && !r.files.json && !r.files.buf, 'released after the answer: nothing forks, nothing it started stands, no <id>.json / <id>.buf', { forked: r.forked, after: r.after, files: r.files });
  ok(!!a1 && !!a2 && sameAnswer(a2.m, a1.m) && r.holderSigs.length === 1 && r.holderSigs[0] === 'SIGHUP', 'a SECOND kill sent while the first waits gets the SAME answer — and the holder heard ONE hangup (no second end)', { a1: a1 && a1.m, a2: a2 && a2.m, heard: r.holderSigs });
  const j = R['a-join-cut'];
  ok(j.holderSigs.filter((s) => s === 'SIGHUP').length === 2, 'RED CONTROL (the join cut, a copy): the second kill starts a second end — the holder hears a second hangup', j.holderSigs);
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
}

console.log('§6 the copies and the processes');
for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 3 })) ok(c.pass, c.name, c.detail);
{
  const left = [...SCENES.values()].flatMap((sc) => standingIn(sc.dir, PARTS).map((p) => `${sc.tag}/${p}`));
  ok(left.length === 0, 'every process this suite started is gone (ended by its identity)', left);
}
console.log(`  · the suite: ${Date.now() - T_START} ms`);
report();
