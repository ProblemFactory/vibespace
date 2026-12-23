#!/usr/bin/env node
// NOTHING OF A CONVERSATION STARTS BEFORE ITS RECORD IS ON THE DISK (B-54e3, the hub that stood still with its disk; 主开发 r15710 (3)): «the
// start waits for the landing with a bound; a start whose record does not land in the bound is refused by name to the person and leaves
// nothing behind». The REAL create (src/ws-create.js) over the REAL record door (src/server/session-stdout.js) and the REAL store writer, whose
// thread runs over a placed storage (its replace stands while a word stands beside the folder, or is refused by a code); the four starters of
// a process are stand-ins that read the folder at the moment they are called. Made-up conversations, scratch folders; every red a patched copy.
//   ① THE ORDER: a chat, a terminal, the daemon's pipe and the OpenCode serve's terminal: each starter finds the whole record on the disk,
//     marked as starting; the create made NO synchronous call on the folder; the mark is gone with the write after the start — RED: no landing
//     (the release: the starter finds nothing, and the record is written on the loop after it). The daemon that opens no pipe: dtach starts it,
//     the record stays and names no pipe — RED. A step that throws once a process runs leaves its record — RED. A paired machine's: the start keeps what was laid for it — RED: let go of the record alone
//   ② A STORAGE THAT STANDS: the hub's loop turns on, the page is told of the wait and of its end, the start comes once, after the landing.
//     Past the bound: refused by name, nothing started, and once the storage answers again the late record is taken away — RED: the bound
//     taken as a landing (it starts over nothing) · RED: the refused start's record not taken back (it stands for ever). The window closed and
//     its socket gone in the wait: the start comes all the same — RED: given up there. The hub STOPPED in the wait: nothing started, the
//     marked record is all it leaves, and the next hub takes it away — RED: no mark
//   ③ A STORAGE THAT REFUSES the write: refused by its code at once, nothing started, nothing left — RED: the code not read. An error with no
//     code is said by its name, to the person and to the journal, never by its words — RED
//   ④ A REFUSAL AFTER THE LANDING (the spawn throws; the serve opens no terminal): the record goes — RED. The serve opened its shell and a
//     later step throws: the shell is closed there and the record goes — RED each. On another machine what the start laid there and here goes
//     too, chat and terminal: by the dial road its bridge, its back-tunnel, its token file, its attach file; by ssh its token file (the
//     command itself is run, over a made-up home), its attach file — RED each road
//   ⑤ THE NEXT HUB: a record left at «starting» with nothing of it anywhere is taken away; one with a socket, a wrapper's file, a live
//     conversation, one taken up while it is looked at, a daemon's pipe, or a look that was refused, is kept, and so is a start of this very
//     process that still waits — RED each; the mark leaves with its next write
//   ⑥ THE WIRING: the landing stands before each of the four starters and before this machine's ladder; server.js hands the sockets' folder — RED each
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const KEEP = setInterval(() => { }, 1 << 30);   // the writer's thread and the door's timers never hold a process
const ROOT = scratch('first-record-lands');   // names the folder, makes none
fs.mkdirSync(ROOT, { recursive: true });

// ── THE FOLDER WATCHED: every synchronous call on it by this thread (the hub's loop), while a create runs
const plain = { readdirSync: fs.readdirSync, readFileSync: fs.readFileSync };   // the scenes' own looks, never counted
const SEEN = { dir: null, sync: [] }, NO_LOOK = new Set(), ON_LOOK = new Map();
for (const name of Object.keys(fs).filter((k) => k.endsWith('Sync') && typeof fs[k] === 'function')) {
  const real = fs[name];
  fs[name] = Object.assign(function (p, ...a) { if (SEEN.dir && typeof p === 'string' && (p === SEEN.dir || path.dirname(p) === SEEN.dir)) SEEN.sync.push(name); return real.call(this, p, ...a); }, real);
}
const realLook = fs.promises.lstat;
fs.promises.lstat = function (p, ...a) { if (ON_LOOK.has(p)) ON_LOOK.get(p)(); return NO_LOOK.has(p) ? Promise.reject(Object.assign(new Error('EACCES: the suite\'s placed refusal'), { code: 'EACCES' })) : realLook.call(fs.promises, p, ...a); };
// the create says a wait after 3 s: placed short in the scenes that wait
const QUICK = new Map(), realTimer = globalThis.setTimeout;
globalThis.setTimeout = Object.assign((f, ms, ...a) => realTimer(f, QUICK.has(ms) ? QUICK.get(ms) : ms, ...a), realTimer);
const sleep = (ms) => new Promise((r) => realTimer(r, ms));
const waitFact = async (pred, what, ms = 15000) => { const end = Date.now() + ms; let v = await pred(); while (!v && Date.now() < end) { await sleep(5); v = await pred(); } if (!v) console.log(`  · HARNESS: ${what} did not come within ${ms} ms`); return !!v; };

// ── THE STORAGE: the store writer's REAL thread body over a placed file system. A record's replace stands while `<hub>/stands` stands (it says
//    `stood` when it begins to), is refused with the code `<hub>/refuses` holds, and says `landed` once it is done
const THREAD = path.join(ROOT, 'placed-storage.cjs');
fs.writeFileSync(THREAD, `'use strict';
const { parentPort, workerData } = require('worker_threads');
const FS = require('fs'), P = require('path');
const W = require(${JSON.stringify(path.join(REPO, 'src/store-writer-worker.js'))});
const S = workerData && workerData.sab ? new Int32Array(workerData.sab) : null, nap = new Int32Array(new SharedArrayBuffer(4));
const placed = Object.create(FS);
placed.renameSync = (a, b) => {
  const dir = P.dirname(String(b)), hub = P.dirname(dir), at = (n) => P.join(hub, n);
  if (P.basename(dir) !== 'session-meta') return FS.renameSync(a, b);
  if (FS.existsSync(at('stands'))) { FS.writeFileSync(at('stood'), ''); for (let k = 0; k < 6000 && FS.existsSync(at('stands')); k++) Atomics.wait(nap, 0, 0, 5); }
  if (FS.existsSync(at('refuses'))) { const code = FS.readFileSync(at('refuses'), 'utf8'); throw Object.assign(new Error(code + ': the suite\\'s placed refusal'), { code }); }
  const r = FS.renameSync(a, b); FS.writeFileSync(at('landed'), ''); return r;
};
W.serve(parentPort, S, placed);
`);
const SWM = require(path.join(REPO, 'src/store-writer.js'));
const makeWriter = () => SWM.create({ log: { log() { }, warn() { }, error() { } }, workerPath: THREAD }), W = makeWriter();
let writer = W; SWM.storeWriter = () => writer;   // the door asks the module for the process's one writer at each use (a scene may place its own)
// what each door hands the index of its records (⑤ asks the read the fill makes)
const INDEX = require(path.join(REPO, 'src/server/session-records.js')), SERVED = new Map(), realServe = INDEX.serve;
INDEX.serve = (dir, o) => { SERVED.set(dir, o); return realServe(dir, o); };

// ── the four starters, each a stand-in: the OpenCode serve's is read by the create at its load
let ocOpen = null;
require(path.join(REPO, 'src/server/opencode-pty-bridge.js')).openOpencodePty = (...a) => ocOpen(...a);
const DOOR = 'src/server/session-stdout.js', CREATE = 'src/ws-create.js', WRITER = 'src/store-writer.js', M = mutantCopies('first-record-lands', REPO);
const text = (rel) => plain.readFileSync(path.join(REPO, rel), 'utf8');
const red = (rel, from, to, tag) => M.load(rel, anchored(text(rel), from, to, tag), tag);
const REAL = require(path.join(REPO, DOOR)), WS = require(path.join(REPO, CREATE));
const { createAdapterRegistry } = require(path.join(REPO, 'src/adapters/index.js'));
const CWD = path.join(ROOT, 'work'); fs.mkdirSync(CWD);

/** one hub over its own folders; `sent` and `starts` are filled while a create runs */
let nth = 0;
const hubOf = (door = REAL, { boundMs = null } = {}) => {
  const dir = path.join(ROOT, 'hub-' + (++nth)), at = (n) => path.join(dir, n), META = at('session-meta'), BUF = at('session-buffers'), SOCK = at('sockets'), active = new Map();
  for (const d of [META, BUF, SOCK]) fs.mkdirSync(d, { recursive: true });
  const SS = door.create({ rootDir: dir, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, activeSessions: active, engine: {}, getHosts: () => null, ...(boundMs ? { firstLandMs: boundMs } : {}) });
  const names = () => plain.readdirSync(META).filter((n) => n.endsWith('.json')).sort();
  return { SS, META, BUF, SOCK, active, at, names, sent: [], starts: [], did: [],
    onDisk: () => { const l = names(); try { return l.length === 1 ? JSON.parse(plain.readFileSync(path.join(META, l[0]), 'utf8')) : null; } catch { return null; } },
    put: (n, body = '') => fs.writeFileSync(at(n), body), drop: (n) => fs.rmSync(at(n), { force: true }), has: (n) => fs.existsSync(at(n)) };
};
/** THE REAL CREATE, down to a starter; `spawn` = what the pty's stand-in does after it looked at the folder */
const DIAL = { id: 'dial-made-up', name: 'made-up machine', deviceId: 'dev-made-up', transport: 'dial' }, SSH = { id: 'ssh-made-up', name: 'made-up box' };
const pretendPty = () => ({ pid: noProcessPid(4646), onData() { }, onExit() { }, write() { }, resize() { }, kill() { } });
async function create(h, data = {}, { ws = WS, settings = {}, spawn = pretendPty, serve = null, noPipe = false, line = null, setup = null, far = null } = {}) {
  const noop = () => undefined, looked = (by) => h.starts.push({ by, record: h.onDisk() });
  ocOpen = async () => { if (serve) serve(); looked('the serve'); return { ptyId: 'pty-made-up', shim: { ...pretendPty(), kill: () => { h.did.push('shell closed'); } } }; };
  // a device that does what the paired road asks of it, and keeps the word of each thing taken back
  const device = { helloInfo: () => ({ nicePath: '/usr/bin/nice', platform: 'linux' }), refusalOf: async () => null, fsMkdir: async () => { }, fsWrite: async () => { }, placeSecret: async () => { }, reverseForward: async () => ({ port: 40999 }),
    reverseUnforward: async (port) => { h.did.push(`tunnel ${port}`); }, runCmd: async (cmd, args) => { if (/^rm -f /.test(String(args && args[1]))) h.did.push(`token ${args[3]}`); return { stdout: '/home/made-up', stderr: '', code: 0 }; },
    openPipeSession: async () => { looked('the daemon'); if (noPipe) throw new Error('the suite\'s daemon opens no pipe'); return { pid: noProcessPid(77), ready: Promise.resolve({ pid: noProcessPid(77) }), write() { }, kill() { }, resize() { }, onData: null, onExit: null }; } };
  const hosts = new Proxy({ get: (hid) => [DIAL, SSH].find((m) => m.id === hid) || null, sshArgs: () => ['made-up'], sshEnv: () => ({}), connectedDevice: () => device, device: async () => device, deviceBounded: async () => device }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' ? noop : undefined)) });
  const ctx = new Proxy({
    activeSessions: h.active, WS_OPEN: 1, sessionCounterRef: { value: 0 }, hosts, accounts: null, os, fs, path, execFileSync: require('child_process').execFileSync, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
    adapterRegistry: createAdapterRegistry({ claudeCmd: '/opt/bin/claude', codexCmd: '/opt/bin/codex', chatWrapper: '/w/chat-wrapper.js', codexChatWrapper: '/w/codex-chat-wrapper.js', acpWrapper: '/w/acp-wrapper.js', acpCommands: { opencode: '/opt/bin/opencode', antigravity: '/opt/bin/agy' }, ptyWrapper: '/w/pty-wrapper.js', buffersDir: '/b' }),
    writeSessionMeta: h.SS.writeSessionMeta, readSessionMeta: h.SS.readSessionMeta, SOCKETS_DIR: h.SOCK, BUFFERS_DIR: h.BUF, PTY_WRAPPER: '/w/pty-wrapper.js', CHAT_WRAPPER: '/w/chat-wrapper.js',
    NODE_CMD: '/n/node', DTACH_CMD: '/stub/dtach', ENV_CMD: '/usr/bin/env', CLAUDE_CMD: '/opt/bin/claude', EDITOR_CMD: far ? far.editor : '/stub/editor/code', AGENT_BIN_DIR: '/stub/bin', PORT: 1, X_ENV: {},
    cliCmds: { forSpawn: async (b, c) => c }, USAGE_STATUSLINE_CMD: '/stub/vibespace-usage', userStatuslineCmd: () => '', serverSetting: (k) => settings[k], harnessSetting: noop, harnessDeclares: () => false, harnessSpawnSettings: () => ({}),
    integrationEnabled: () => true, readLayouts: () => ({}), getSyncStore: () => null, setupSessionPty: (s, id, p) => { if (setup) setup(); s.pty = p; },
    dialBridge: { ensure: async () => 41236, close: (sid) => { h.did.push(`bridge ${sid}`); } }, agentdRemote: { lockedWhy: () => null, ensureAgentdOnHost: async () => { }, agentdDir: h.at('agentd'), attachBundle: '/a/attach.js' },
    pty: { spawn: () => { looked('dtach'); return spawn(); } },
  }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' && /^[a-z]/.test(k) ? noop : undefined)) });
  const handler = ws.createWsCreateHandler({ ctx, agentEnv: () => { if (line) line(); return { PATH: '/usr/bin:/bin', HOME: '/home/u' }; }, crashLoopRef: { map: new Map() }, noConvoRef: { map: new Map() }, execFileAsync: far ? far.run : async () => ({ stdout: '', stderr: '' }),
    pickCodexThreadCandidate: () => null, getSessionKey: (s) => `${s.backend}:${s.backendSessionId}`, normalizeComparablePath: (p) => p });
  const socket = h.socket = { readyState: 1, send: (t) => { if (socket.readyState === 1) h.sent.push(JSON.parse(t)); } };   // as the real one: closed, it sends nothing and throws nothing
  let threw = null;
  try { await handler(socket, { type: 'create', mode: 'chat', backend: 'claude', cwd: CWD, reqId: 'r1', name: 'made up', ...data }, new Set()); } catch (e) { threw = String((e && e.stack) || e).slice(0, 400); }
  const [id, session] = [...h.active.entries()][0] || [];
  return { id, session, threw, error: h.sent.find((m) => m.type === 'error') || null, words: h.sent.map((m) => (m.type === 'create-waiting' ? `${m.type}${m.done ? ' done' : ''}` : m.type)) };
}
const RUNS = '            if (!ocPty) held.unstarted = held.takeBack = null;';   // the create's word «it runs»
const attached = (h) => (h.has('agentd') ? plain.readdirSync(h.at('agentd')) : []);   // the attach's own files here
const told = (h, x) => ({ starts: h.starts.map((s) => ({ by: s.by, record: s.record && { id: s.record.webuiSessionId, starting: s.record.starting } })), sent: h.sent.slice(0, 6), threw: x.threw, left: h.names(), did: h.did });
const settled = () => waitFact(() => W.stats().every((s) => !s.inflight && !s.dirty), 'the writer at rest');

// the folder empties, or (a red copy's: it keeps its record) it is looked at a moment later
const emptied = (h, { stays = false } = {}) => (stays ? sleep(200) : waitFact(() => h.names().length === 0, 'the folder empty'));

const SCENES = [
  ['a chat in dtach', 'dtach', {}, {}],
  ['a terminal in dtach', 'dtach', { mode: 'terminal' }, {}],
  ['a chat in the daemon\'s pipe', 'the daemon', {}, { settings: { 'agentd.localPipeSessions': true } }],
  ['a terminal of the OpenCode serve', 'the serve', { mode: 'terminal', backend: 'shell', opencodePty: true }, {}],
];
const NO_LANDING = red(CREATE, 'const land = writeSessionMeta.first;', 'const land = null;', 'no-landing');
console.log('① the order: each starter finds the record on the disk; the create makes no synchronous call on its folder');
for (const [what, by, data, opts] of SCENES) {
  const h = hubOf(); SEEN.dir = h.META; SEEN.sync = [];
  const x = await create(h, data, opts); const calls = SEEN.sync; SEEN.dir = null;
  const s = h.starts[0], r = s && s.record;
  ok(h.starts.length === 1 && s.by === by && !!r && r.webuiSessionId === x.id && r.cwd === CWD && Number(r.starting) > 0 && (r.agentdPipe === true) === (by === 'the daemon') && x.words.includes('created') && calls.length === 0,
    `${what}: started once, by ${by}, over its whole record on the disk (marked as starting); ${calls.length} synchronous calls on the folder`, { ...told(h, x), calls });
  await settled(); const d = h.onDisk();
  ok(!!d && d.webuiSessionId === x.id && !('starting' in d), `${what}: the write after the start leaves the record unmarked`, d && { id: d.webuiSessionId, starting: d.starting });
}
{
  const h = hubOf(); SEEN.dir = h.META; SEEN.sync = [];
  const x = await create(h, {}, { ws: NO_LANDING }); const calls = SEEN.sync; SEEN.dir = null;
  ok(h.starts.length === 1 && h.starts[0].record === null && calls.length >= 1 && x.words.includes('created'), `RED (no landing, the release): the process is started over nothing, and its record is then written on the hub's loop (${calls.length} synchronous calls)`, { ...told(h, x), calls });
}
{
  const pipeless = async (ws) => { const h = hubOf(); const x = await create(h, {}, { ws, noPipe: true, settings: { 'agentd.localPipeSessions': true } }); await settled(); return { h, x }; };
  const g = await pipeless(WS), d = g.h.onDisk();
  ok(g.h.starts.map((s) => s.by).join() === 'the daemon,dtach' && g.h.starts.every((s) => !!s.record) && g.x.words.includes('created') && !!d && d.webuiSessionId === g.x.id && !('starting' in d) && !('agentdPipe' in d), 'the daemon opens no pipe: dtach starts it, its record stays, unmarked, and names no pipe', { ...told(g.h, g.x), d });
  const r = await pipeless(red(CREATE, 'recordOf({ pipe: !!r6Handle })', 'recordOf({ pipe: r6Wanted })', 'pipe-as-wanted')), d2 = r.h.onDisk() || {};
  ok(r.h.starts.length === 2 && d2.agentdPipe === true, 'RED (the pipe that was wanted written down): the record of a dtach conversation names a pipe', { ...told(r.h, r.x), d2 });
  const thrown = async (ws, end) => { const h = hubOf(); const x = await create(h, {}, { ws, setup: () => { throw new Error('the suite\'s step that fails after the start'); } }); await settled(); await emptied(h, end); return { h, x, left: h.names() }; };
  const t = await thrown(WS, { stays: true }), tr = await thrown(red(CREATE, RUNS, '', 'runs-unsaid'));
  ok(t.h.starts.length === 1 && !!t.x.threw && t.left.length === 1 && tr.h.starts.length === 1 && !!tr.x.threw && tr.left.length === 0, `dtach runs and a later step throws: its record stays (${t.left.length}); RED (the start not told that it runs): the record of a running process goes (${tr.left.length})`, { t: told(t.h, t.x), tr: told(tr.h, tr.x) });
  const far = async (ws, acts) => { const h = hubOf(); const x = await create(h, { hostId: DIAL.id }, { ws }); await settled(); if (acts) await waitFact(() => h.did.length >= acts && attached(h).length === 0, 'the take-back'); return { h, x, files: attached(h) }; };
  const p = await far(WS), q = await far(red(CREATE, RUNS, '            if (!ocPty) held.unstarted = null;', 'laid-not-let-go'), 3), dp = p.h.onDisk();
  ok(p.h.starts.length === 1 && p.h.starts[0].by === 'dtach' && !!p.h.starts[0].record && p.x.words.includes('created') && !!dp && dp.host === DIAL.id && p.h.did.length === 0 && p.files.length === 1, 'a chat on a paired machine: started once over its record; its bridge, its back-tunnel, its token file and its attach file stay', { ...told(p.h, p.x), files: p.files });
  ok(q.h.starts.length === 1 && q.h.did.length === 3 && q.files.length === 0, `RED (what was laid not let go at the start): a running conversation loses it (${q.h.did.length} acts, ${q.files.length} files left)`, { ...told(q.h, q.x), files: q.files });
}

console.log('② a storage that stands');
const NO_START = 'Not started: the conversation’s record could not be saved within {s} s because the disk is slow. Nothing is running — start it again in a moment.';
const TAKEN = '  if (await W.durable(fp, { timeoutMs: landFirstRecord.boundMs })) return', LEFT = '  dropFirstRecord(sockName);\n  return { ok: false, slow:';
QUICK.set(3000, 30);
{
  const h = hubOf(); h.put('stands');
  let turns = 0; const beat = setInterval(() => { turns++; }, 5);
  const p = create(h);
  const stood = await waitFact(() => h.has('stood'), 'the write to stand in the storage'), t0 = turns;
  const said = await waitFact(() => h.sent.some((m) => m.type === 'create-waiting'), 'the word of the wait'), startsThen = h.starts.length;
  await waitFact(() => turns > t0 + 3, 'the loop\'s turns');
  h.drop('stands');
  const x = await p; clearInterval(beat);
  const w = h.sent.find((m) => m.type === 'create-waiting') || {};
  ok(stood && said && startsThen === 0 && turns > t0 + 3 && h.starts.length === 1 && !!h.starts[0].record && x.words.join(',').startsWith('create-waiting,create-waiting done,') && x.words.includes('created'),
    'while it stands: the loop turns on, nothing is started, the page is told of the wait; the landing ends the wait and the start comes once', { ...told(h, x), startsThen, turns: turns - t0 });
  ok(w.what === 'record' && w.reqId === 'r1' && w.ms === 27000, `the word of the wait names what is waited for and what is left of the bound (${w.ms} ms of 30000 after 3000)`, w);
}
const pastBound = async (door, end = {}) => {
  const h = hubOf(door, { boundMs: 700 }); h.put('stands');
  const p = create(h); await waitFact(() => h.has('stood'), 'the write to stand in the storage');
  const x = await p, startsThen = h.starts.map((s) => s.record);
  h.drop('stands'); await waitFact(() => h.has('landed'), 'the late write'); await settled(); await emptied(h, end);
  return { h, x, startsThen, left: h.names() };
};
{
  const g = await pastBound(REAL), e = g.x.error || {};
  ok(g.startsThen.length === 0 && g.h.active.size === 0 && e.code === 'record-not-saved' && e.reqId === 'r1' && !!e.i18n && e.i18n.key === NO_START && Number.isFinite(e.i18n.params.s) && !e.message.includes('{'), `past the bound: refused by name, nothing started («${e.message}»)`, told(g.h, g.x));
  ok(g.h.has('landed') && g.left.length === 0, 'the storage answers again: the late record lands and is taken away — nothing is left', { left: g.left });
  const r1 = await pastBound(red(DOOR, TAKEN, '  await W.durable(fp, { timeoutMs: landFirstRecord.boundMs }); if (W) return', 'bound-as-landing'), { stays: true });
  ok(r1.startsThen.length === 1 && r1.startsThen[0] === null, 'RED (the bound taken as a landing): the process is started over nothing', told(r1.h, r1.x));
  const r2 = await pastBound(red(DOOR, LEFT, LEFT.replace('  dropFirstRecord(sockName);\n', ''), 'not-taken-back'), { stays: true });
  ok(r2.startsThen.length === 0 && r2.left.length === 1, `RED (the refused start's record not taken back): it stands on the disk with nothing running (${r2.left.length})`, told(r2.h, r2.x));
}
{
  const away = async (ws) => {
    const h = hubOf(); h.put('stands'); const p = create(h, {}, { ws });
    await waitFact(() => h.has('stood') && h.sent.some((m) => m.type === 'create-waiting'), 'the wait'); h.socket.readyState = 3; const n = h.sent.length;
    h.drop('stands'); const x = await p; await settled(); return { h, x, after: h.sent.length - n, d: h.onDisk() };
  };
  const DONE = '            if (told) waitSaid({ done: true });\n';
  const g = await away(WS), r = await away(red(CREATE, DONE, DONE + '            if (ws.readyState !== 1) return;\n', 'given-up'));
  ok(g.h.starts.length === 1 && !!g.h.starts[0].record && !g.x.threw && g.after === 0 && g.h.active.size === 1 && !!g.d && !('starting' in g.d), 'the window is closed and its socket gone in the wait: the start comes once, over its record; the conversation is there when the person comes back', { ...told(g.h, g.x), d: g.d });
  ok(r.h.starts.length === 0 && !!r.d && Number(r.d.starting) > 0, 'RED (given up at a closed socket): nothing runs and its record stands', { ...told(r.h, r.x), d: r.d });
}
{
  // a stop of the hub writes what is owed and ends the process in one turn: the folder is taken as it stands THERE, and the next hub reads that
  const stopped = async (door, end = {}) => {
    const h = hubOf(door), next = hubOf(), X = makeWriter(); let at = null;
    writer = Object.assign(Object.create(X), { durable: (...a) => { const p = X.durable(...a); if (!at) { X.exitFlush(); fs.cpSync(h.META, next.META, { recursive: true }); at = { starts: h.starts.length, record: next.onDisk() }; } return p; } });
    try { await create(h); } finally { writer = W; X.stop(); }
    const warn = console.warn; console.warn = () => { };
    try { await INDEX.recordsOf(next.META).whole(); await emptied(next, end); await settled(); } finally { console.warn = warn; }
    return { at: at || {}, left: next.names() };
  };
  const g = await stopped(REAL), r = await stopped(red(DOOR, ", starting: Date.now() }", ' }', 'no-mark'), { stays: true });
  ok(g.at.starts === 0 && !!g.at.record && Number(g.at.record.starting) > 0 && g.left.length === 0, 'the hub is stopped in the wait: nothing was started, the marked record is all it leaves, and the next hub takes it away', g);
  ok(r.at.starts === 0 && !!r.at.record && r.left.length === 1, `RED (no mark): the next hub keeps the record of a conversation that never ran (${r.left.length})`, r);
}
QUICK.clear();

console.log('③ a storage that refuses the write');
{
  const CODE = 'code: why.code || null };';
  const h = hubOf(); h.put('refuses', 'ENOSPC');
  const x = await create(h), e = x.error || {};
  ok(h.starts.length === 0 && h.active.size === 0 && e.code === 'record-not-saved' && !!e.i18n && e.i18n.params.why === 'ENOSPC' && e.message.includes('(ENOSPC)'), `refused by its code («${e.message}»), nothing started`, told(h, x));
  h.drop('refuses'); await settled();
  ok(h.names().length === 0, 'nothing is left, and nothing is written later', h.names());
  const h1 = hubOf(red(DOOR, CODE, 'code: null };', 'code-unread')); h1.put('refuses', 'ENOSPC'); const x1 = await create(h1);
  ok(!!x1.error && !x1.error.message.includes('ENOSPC'), `RED (the code not read): «${x1.error && x1.error.message}»`, told(h1, x1));
  // an error that carries no code: the bytes of the record could not be made
  const WORDS = 'made-up words of /a/folder/of/a/person';
  const uncoded = async (door, wrote = null) => {
    const h2 = hubOf(door), warn = console.warn, lines = [], log = (...a) => { lines.push(a.map(String).join(' ')); };
    const X = (wrote || SWM).create({ log: { log, warn: log, error: log }, workerPath: THREAD }); writer = Object.assign(Object.create(X), { dirty: (f, o) => X.dirty(f, { ...o, produce: () => { throw new RangeError(WORDS); } }) });
    console.warn = log;
    try { const x2 = await create(h2); await settled(); return { h: h2, x: x2, words: String((x2.error || {}).message), lines, line: lines.filter((l) => l.includes('not started')).join('\n') }; } finally { console.warn = warn; writer = W; X.stop(); }
  };
  const u = await uncoded(REAL), ur = await uncoded(REAL, red(WRITER, '(e.code || e.name)) || word)', '(e.code || e.message)) || word)', 'message-said'));
  ok(u.h.starts.length === 0 && u.words.includes('(RangeError)') && !u.words.includes(WORDS) && u.line.includes('(RangeError)') && u.lines.some((l) => l.includes('not written (RangeError; attempt 1)')) && !u.lines.some((l) => l.includes(WORDS)), `an error with no code: said by its name to the person («${u.words}»), to the journal («${u.line}») and in the writer's own line there`, { ...told(u.h, u.x), lines: u.lines });
  ok(ur.words.includes(WORDS) && ur.lines.filter((l) => l.includes(WORDS)).length >= 2, 'RED (the writer says an error by its message): the error\'s own words reach the person and both lines', { words: ur.words, lines: ur.lines });
}

console.log('④ a refusal after the landing takes the record back, and what was laid on a paired machine');
{
  const throws = () => { throw new Error('the suite\'s spawn that fails'); };
  const scene = async (ws, data, opts, end) => { const h = hubOf(); const x = await create(h, data, { ws, ...opts }); await settled(); await emptied(h, end); return { h, x, left: h.names() }; };
  const BACK = 'try { held.unstarted?.(); } catch { } ';
  const g = await scene(WS, {}, { spawn: throws }), s = await scene(WS, { mode: 'terminal', backend: 'shell', opencodePty: true }, { serve: throws });
  ok(g.h.starts.length === 1 && !!g.h.starts[0].record && /Failed to spawn session/.test((g.x.error || {}).message || '') && g.left.length === 0, 'the spawn throws after the landing: said, and the record goes', told(g.h, g.x));
  ok(s.h.starts.length === 0 && (s.x.error || {}).code === 'opencode-pty-failed' && s.left.length === 0, 'the serve opens no terminal: said, and the record goes', told(s.h, s.x));
  const r = await scene(red(CREATE, BACK, '', 'record-stays'), {}, { spawn: throws }, { stays: true });
  ok(r.left.length === 1, `RED (the record not taken back): it stands with nothing running (${r.left.length})`, told(r.h, r.x));

  // the serve opened its shell, and a later step of the start throws: while its line is made, and once the shell is handed to the session
  const SERVE = { mode: 'terminal', backend: 'shell', opencodePty: true }, OPENED = 'const record = held.unstarted; held.unstarted = () => { try { ocPty.shim.kill(); } catch { } record?.(); };';
  const late = async (ws, where, end) => { const h = hubOf(); const x = await create(h, SERVE, { ws, [where]: () => { if (h.starts.length) throws(); } }); await settled(); await emptied(h, end); return { h, x, left: h.names(), closed: h.did.join() }; };
  const l1 = await late(WS, 'line'), l2 = await late(WS, 'setup');
  ok(l1.h.starts.length === 1 && /Failed to spawn session/.test((l1.x.error || {}).message || '') && l1.closed === 'shell closed' && l1.left.length === 0 && l2.h.starts.length === 1 && !!l2.x.threw && l2.closed === 'shell closed' && l2.left.length === 0, 'the serve opened its shell and a later step throws (its line; its hand-over to the session): the shell is closed there, once, and the record goes', { l1: { ...told(l1.h, l1.x), left: l1.left }, l2: { ...told(l2.h, l2.x), left: l2.left } });
  const s1 = await late(red(CREATE, OPENED, 'held.unstarted = null;', 'opened-is-done'), 'line', { stays: true }), s2 = await late(red(CREATE, RUNS, '            held.unstarted = held.takeBack = null;', 'runs-too-early'), 'setup', { stays: true });
  ok(s1.closed === '' && s1.left.length === 1 && s2.closed === '' && s2.left.length === 1, 'RED (let go when the shell opens · let go before a session holds it): the shell stays open there and the record stands', { s1: told(s1.h, s1.x), s2: told(s2.h, s2.x) });

  // the record does not land AFTER another machine's ladder laid its pieces: a dial machine, by what is asked of its device; an ssh one, by what
  // the command does — a made-up home that the start's token file is laid in, where another conversation's lies
  const LAID = red(CREATE, ' if (held.takeBack) Promise.resolve().then(held.takeBack).catch(() => { });', '', 'laid-stays'), OTHER = '.tok-another';
  const dial = async (ws, mode, { stays = false } = {}) => { const h = hubOf(); h.put('refuses', 'EIO'); const x = await create(h, { hostId: DIAL.id, mode }, { ws }); if (stays) await sleep(200); else await waitFact(() => h.did.length >= 3 && attached(h).length === 0, 'the take-back'); return { h, x, files: attached(h) }; };
  for (const mode of ['chat', 'terminal']) {
    const p = await dial(WS, mode), kinds = p.h.did.map((d) => d.split(' ')[0]).sort().join(',');
    ok(p.h.starts.length === 0 && (p.x.error || {}).code === 'record-not-saved' && kinds === 'bridge,token,tunnel' && p.h.did.includes('tunnel 40999') && p.files.length === 0, `a ${mode} on a paired machine: its bridge, its back-tunnel and its token file are taken back, and the attach's file here (${p.h.did.length} acts, ${p.files.length} files left)`, { ...told(p.h, p.x), files: p.files });
    const q = await dial(LAID, mode, { stays: true });
    ok(q.h.did.length === 0 && q.files.length === 1, `RED (nothing taken back there): ${q.h.did.length} acts, the attach's file stays`, { ...told(q.h, q.x), files: q.files });
  }
  const farHome = (h) => {
    const home = h.at('far'), bin = path.join(home, '.vibespace/bin'), editor = h.at('editor/code'); fs.mkdirSync(bin, { recursive: true }); fs.writeFileSync(path.join(bin, OTHER), ''); fs.mkdirSync(path.dirname(editor)); fs.writeFileSync(editor, '');
    const far = { editor, laid: null, there: () => plain.readdirSync(bin).sort().join(), run: async (cmd, args) => {
      const last = String(args[args.length - 1]);
      if (cmd === 'tar' && last.startsWith('.tok-')) { fs.copyFileSync(path.join(args[args.length - 2], last), path.join(bin, last)); far.laid = far.there(); }   // the ship: the token file as the start laid it
      else if (last.startsWith('sh -c ')) execFileSync('/bin/sh', ['-c', last], { env: { HOME: home, PATH: process.env.PATH }, timeout: 20000 });   // a command of the one builder: run there
      return '';
    } };
    return far;
  };
  const ssh = async (ws, mode, { stays = false } = {}) => { const h = hubOf(), far = farHome(h); h.put('refuses', 'EIO'); const x = await create(h, { hostId: SSH.id, mode }, { ws, far }); if (stays) await sleep(200); else await waitFact(() => far.there() === OTHER && attached(h).length === 0, 'the take-back'); return { h, x, laid: String(far.laid), there: far.there(), files: attached(h) }; };
  for (const [mode, n] of [['chat', 1], ['terminal', 0]]) {   // (n: a chat's attach file; a terminal's line needs none)
    const p = await ssh(WS, mode), q = await ssh(LAID, mode, { stays: true });
    ok(p.h.starts.length === 0 && (p.x.error || {}).code === 'record-not-saved' && p.laid.split(',').length === 2 && p.there === OTHER && p.files.length === 0, `a ${mode} over ssh: its own token file goes from that machine and another conversation's stays; the attach's file here goes too (${p.files.length} left)`, { ...told(p.h, p.x), laid: p.laid, there: p.there, files: p.files });
    ok(q.there === q.laid && q.laid.split(',').length === 2 && q.files.length === n, 'RED (nothing taken back there): its token file stays', { ...told(q.h, q.x), laid: q.laid, there: q.there, files: q.files });
  }
}

console.log('⑤ the next hub: a record left at «starting»');
{
  const kept = (h) => h.names().map((n) => n.slice(5, -5)).join('');
  const scene = async (door, want) => {
    const h = hubOf(door), left = (n, over = {}) => fs.writeFileSync(path.join(h.META, `cw-1-${n}.json`), JSON.stringify({ webuiSessionId: `sess-1-${n}`, name: 'made up', cwd: CWD, starting: 1, ...over }));
    left(1); left(2); left(3); left(4); left(5); left(6, { starting: undefined }); left(7, { agentdPipe: true }); left(8); left(9);
    fs.writeFileSync(path.join(h.SOCK, 'cw-1-2'), ''); fs.writeFileSync(path.join(h.BUF, 'sess-1-3.buf'), ''); fs.writeFileSync(path.join(h.BUF, 'sess-1-4.json'), '{}');
    h.active.set('sess-1-5', { sockName: 'cw-1-5' }); NO_LOOK.add(path.join(h.SOCK, 'cw-1-8'));
    ON_LOOK.set(path.join(h.BUF, 'sess-1-9.json'), () => { h.active.set('sess-1-9', { sockName: 'cw-1-9' }); });   // taken up while it is looked at
    const warn = console.warn; let lines = 0; console.warn = (...a) => { if (/: the last run/.test(a.map(String).join(' '))) lines++; };
    try { await INDEX.recordsOf(h.META).whole(); await waitFact(() => kept(h) === want, `the folder of «${want}»`); await sleep(50); await settled(); } finally { console.warn = warn; }
    return { h, lines, kept: kept(h) };
  };
  const g = await scene(REAL, '23456789');
  ok(g.kept === '23456789' && g.lines === 1, `taken away: the one with nothing of it anywhere, said once (${g.lines}); kept: a socket, a wrapper's buffer, its side file, a live conversation, an unmarked record, a daemon's pipe, a look refused, one taken up during its look («${g.kept}»)`, g.kept);
  await g.h.SS.patchSessionMeta('cw-1-2', { apiKeySource: 'made-up' }); W.flushSync([path.join(g.h.META, 'cw-1-2.json')]);
  const two = JSON.parse(plain.readFileSync(path.join(g.h.META, 'cw-1-2.json'), 'utf8'));
  ok(two.apiKeySource === 'made-up' && !('starting' in two), 'a kept one\'s next write leaves it unmarked', two);
  const LOOKS = "  for (const p of [path.join(SOCKETS_DIR, sockName), path.join(BUFFERS_DIR, id + '.buf'), path.join(BUFFERS_DIR, id + '.json')]) if (!(await absent(p))) return;\n";
  const r1 = await scene(red(DOOR, LOOKS, '', 'no-look'), '567'), r2 = await scene(red(DOOR, "(e) => !!e && e.code === 'ENOENT')", '() => true)', 'any-error-is-absent'), '2345679');
  ok(r1.kept === '567' && r2.kept === '2345679', `RED (no look at its files): records of running conversations go («${r1.kept}») · RED (a refused look read as «not there»): «${r2.kept}»`, { r1: r1.kept, r2: r2.kept });
  const r3 = await scene(red(DOOR, "  if (ours()) return;\n  console.warn(`[session] ${sockName}: the last run", "  console.warn(`[session] ${sockName}: the last run", 'asked-once'), '2345678');
  ok(r3.kept === '2345678', `RED (asked only before the looks): the one taken up meanwhile loses its record («${r3.kept}»)`, r3.kept);
  // a start of THIS process that still waits for its landing, and the read made for the fill comes back with its marked record (the fill passes
  // over a record the door holds: that read is asked for here by hand)
  const own = async (door, { judged = false } = {}) => {
    const h = hubOf(door, judged ? { boundMs: 15000 } : {}); h.put('stands'); const p = create(h); await waitFact(() => h.has('stood'), 'the write to stand in the storage');
    const o = SERVED.get(h.META), sock = path.basename(o.texts()[0][0], '.json'), warn = console.warn; console.warn = () => { };
    try { await o.readOff(sock); if (judged) await p; h.drop('stands'); return { h, x: await p }; } finally { console.warn = warn; }   // (the red copy's start waits for no landing any more: it is over before the storage answers)
  };
  const w = await own(REAL), wr = await own(red(DOOR, 'startingHere.has(sockName) || ', '', 'own-start-judged'), { judged: true });
  ok(w.h.starts.length === 1 && !!w.h.starts[0].record && w.x.words.includes('created'), 'a start of this process still waiting while its record is read: left alone, it starts once over its record', told(w.h, w.x));
  ok(wr.h.starts.length === 1 && !wr.h.starts[0].record, 'RED (its own starts not known): the record is taken away under the start that waits for it, which then runs over none', told(wr.h, wr.x));
}

console.log('⑥ the wiring');
{
  const LAND = 'got = await land(sockName, recordOf(', STARTERS = ['await spawnFor(null)[sessionMode](', 'await openOpencodePty({', 'await dm.openPipeSession({', 'pty.spawn(DTACH_CMD, '];
  const first = (src) => { const at = (x) => { const i = src.indexOf(x); return i > 0 && src.indexOf(x, i + 1) < 0 ? i : -1; }, land = at(LAND); return land > 0 && STARTERS.every((x) => at(x) > land); };
  const src = text(CREATE), later = anchored(src, LAND, '', 'landing-out') + LAND;
  ok(first(src) && !first(later), 'the landing stands before this machine\'s ladder and before each of the four starters, each one place; RED (a copy with the landing behind them): said');
  const FOLDERS = 'BUFFERS_DIR, META_DIR, SOCKETS_DIR, DTACH_CMD, USAGE_SCANNER_PATH,', hands = (x) => x.includes(FOLDERS), hub = text('server.js');
  ok(hands(hub) && !hands(anchored(hub, FOLDERS, 'BUFFERS_DIR, META_DIR, DTACH_CMD, USAGE_SCANNER_PATH,', 'no-sockets')), 'server.js hands the record door the sockets\' folder; RED (a copy without it): said');
}
W.stop(); clearInterval(KEEP);
report();
