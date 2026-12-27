// THE ONE WORLD of test-first-record-lands and test-start-laid-there (B-54e3, 主开发 r15710 (3) and r16862 (4); one file until the two of them took over ten seconds): the real create over the
// real record door and the real store writer, whose thread runs over a placed storage; the four starters of a process, a paired machine and its device are stand-ins. `tag` names the scratch
// folder and the patched copies. A suite ends it: `W.stop(); clearInterval(KEEP);`
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from '../scratch.mjs';
import { mutantCopies } from '../mutant-copy.mjs';
import { noProcessPid } from './no-process.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('../..', import.meta.url).pathname);

export function firstRecordWorld(tag) {
const KEEP = setInterval(() => { }, 1 << 30);   // the writer's thread and the door's timers never hold a process
const ROOT = scratch(tag);   // names the folder, makes none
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
const seat = { writer: W }; SWM.storeWriter = () => seat.writer;   // the door asks the module for the process's one writer at each use (a scene may place its own)
// what each door hands the index of its records (⑤ asks the read the fill makes)
const INDEX = require(path.join(REPO, 'src/server/session-records.js')), SERVED = new Map(), realServe = INDEX.serve;
INDEX.serve = (dir, o) => { SERVED.set(dir, o); return realServe(dir, o); };

// ── the four starters, each a stand-in: the OpenCode serve's is read by the create at its load
let ocOpen = null;
require(path.join(REPO, 'src/server/opencode-pty-bridge.js')).openOpencodePty = (...a) => ocOpen(...a);
const DOOR = 'src/server/session-stdout.js', CREATE = 'src/ws-create.js', WRITER = 'src/store-writer.js', M = mutantCopies(tag, REPO);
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
async function create(h, data = {}, { ws = WS, settings = {}, spawn = pretendPty, serve = null, noPipe = false, line = null, setup = null, far = null, machine = {}, agent = {}, device: acts = {}, bridge = {}, files = null, accounts = null, creator = {} } = {}) {   // the last six: what the machine, its agent, a paired one's device and bridge, the accounts and the creator say in a scene of test-start-laid-there
  const noop = () => undefined, looked = (by) => h.starts.push({ by, record: h.onDisk() });
  ocOpen = async () => { if (serve) serve(); looked('the serve'); return { ptyId: 'pty-made-up', shim: { ...pretendPty(), kill: () => { h.did.push('shell closed'); } } }; };
  // a device that does what the paired road asks of it, and keeps the word of each thing taken back; `heard` = what the page had been told by then
  h.asked = [];   // the machines a link was asked for, by their ids
  const gone = (what) => { h.did.push(what); h.heard = h.sent.map((m) => m.type).join(); };
  const device = { helloInfo: () => ({ nicePath: '/usr/bin/nice', platform: 'linux' }), refusalOf: async () => null, fsMkdir: async () => { }, fsWrite: async () => { }, placeSecret: async () => { }, reverseForward: async () => ({ port: 40999 }),
    reverseUnforward: async (port) => { gone(`tunnel ${port}`); }, runCmd: async (cmd, args) => { if (/^rm -f /.test(String(args && args[1]))) gone(`token ${args[3]}`); return { stdout: /__VS_SWEEP_END__\n$/.test(String(args && args[1])) ? '__VS_SWEEP_END__\n' : '/home/made-up', stderr: '', code: 0 }; },
    openPipeSession: async () => { looked('the daemon'); if (noPipe) throw new Error('the suite\'s daemon opens no pipe'); return { pid: noProcessPid(77), ready: Promise.resolve({ pid: noProcessPid(77) }), write() { }, kill() { }, resize() { }, onData: null, onExit: null }; }, ...acts };
  // `findKeeperFor`: the look for a program that runs there already is answered, as the real one always does (src/hosts.js): none
  const hosts = new Proxy({ get: (hid) => [DIAL, SSH].find((m) => m.id === hid) || null, sshArgs: () => ['made-up'], sshEnv: () => ({}), connectedDevice: () => device, device: async () => device, deviceBounded: async (hid) => { h.asked.push(hid || 'this machine'); return device; }, findKeeperFor: async () => null, ...machine }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' ? noop : undefined)) });
  const ctx = new Proxy({
    activeSessions: h.active, WS_OPEN: 1, sessionCounterRef: { value: 0 }, hosts, accounts, os, fs: files ? Object.assign(Object.create(fs), files) : fs, path, execFileSync: require('child_process').execFileSync, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
    adapterRegistry: createAdapterRegistry({ claudeCmd: '/opt/bin/claude', codexCmd: '/opt/bin/codex', chatWrapper: '/w/chat-wrapper.js', codexChatWrapper: '/w/codex-chat-wrapper.js', acpWrapper: '/w/acp-wrapper.js', acpCommands: { opencode: '/opt/bin/opencode', antigravity: '/opt/bin/agy' }, ptyWrapper: '/w/pty-wrapper.js', buffersDir: '/b' }),
    writeSessionMeta: h.SS.writeSessionMeta, readSessionMeta: h.SS.readSessionMeta, SOCKETS_DIR: h.SOCK, BUFFERS_DIR: h.BUF, PTY_WRAPPER: '/w/pty-wrapper.js', CHAT_WRAPPER: '/w/chat-wrapper.js',
    NODE_CMD: '/n/node', DTACH_CMD: '/stub/dtach', ENV_CMD: '/usr/bin/env', CLAUDE_CMD: '/opt/bin/claude', EDITOR_CMD: far ? far.editor : '/stub/editor/code', AGENT_BIN_DIR: '/stub/bin', PORT: 1, X_ENV: {},
    cliCmds: { forSpawn: async (b, c) => c }, USAGE_STATUSLINE_CMD: '/stub/vibespace-usage', userStatuslineCmd: () => '', serverSetting: (k) => settings[k], harnessSetting: noop, harnessDeclares: () => false, harnessSpawnSettings: () => ({}),
    integrationEnabled: () => true, readLayouts: () => ({}), getSyncStore: () => null, setupSessionPty: (s, id, p) => { if (setup) setup(); s.pty = p; },
    dialBridge: { ensure: async () => 41236, close: (sid) => { gone(`bridge ${sid}`); }, ...bridge }, agentdRemote: { lockedWhy: () => null, ensureAgentdOnHost: async () => { }, agentdDir: h.at('agentd'), attachBundle: '/a/attach.js', ...agent },
    pty: { spawn: (...a) => { looked('dtach'); return spawn(...a); } },
  }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' && /^[a-z]/.test(k) ? noop : undefined)) });
  const handler = ws.createWsCreateHandler({ ctx, agentEnv: () => { if (line) line(); return { PATH: '/usr/bin:/bin', HOME: '/home/u' }; }, crashLoopRef: { map: new Map() }, noConvoRef: { map: new Map() }, execFileAsync: far ? far.run : async () => ({ stdout: '', stderr: '' }),
    pickCodexThreadCandidate: () => null, getSessionKey: (s) => `${s.backend}:${s.backendSessionId}`, normalizeComparablePath: (p) => p });
  const socket = h.socket = { ...creator, readyState: 1, send: (t) => { if (socket.readyState === 1) h.sent.push(JSON.parse(t)); } };   // as the real one: closed, it sends nothing and throws nothing
  let threw = null;
  try { await handler(socket, { type: 'create', mode: 'chat', backend: 'claude', cwd: CWD, reqId: 'r1', name: 'made up', ...data }, new Set()); } catch (e) { threw = String((e && e.stack) || e).slice(0, 400); socket.send(JSON.stringify({ type: 'error', message: 'Internal error handling create', reqId: 'r1' })); }   // (a create that throws is told by its caller, src/ws-handler.js)
  const [id, session] = [...h.active.entries()][0] || [];
  return { id, session, threw, error: h.sent.find((m) => m.type === 'error') || null, words: h.sent.map((m) => (m.type === 'create-waiting' ? `${m.type}${m.done ? ' done' : ''}` : m.type)) };
}
const RUNS = '            if (!ocPty) held.unstarted = held.takeBack = null;';   // the create's word «it runs»
const attached = (h) => (h.has('agentd') ? plain.readdirSync(h.at('agentd')) : []);   // the attach's own files here
const told = (h, x) => ({ starts: h.starts.map((s) => ({ by: s.by, record: s.record && { id: s.record.webuiSessionId, starting: s.record.starting } })), sent: h.sent.slice(0, 6), threw: x.threw, left: h.names(), did: h.did });
// the writer at rest; a write it still owes is asked for as an act (`durable`), so that a scene does not wait out the half second between two paced writes of one file
const settled = () => waitFact(() => { const rows = W.stats(); for (const s of rows) if (s.dirty && !s.urgent) W.durable(s.file); return rows.every((s) => !s.inflight && !s.dirty); }, 'the writer at rest');

// the folder empties, or (a red copy's: it keeps its record) it is looked at a moment later
const emptied = (h, { stays = false } = {}) => (stays ? sleep(200) : waitFact(() => h.names().length === 0, 'the folder empty'));
  return { plain, SEEN, NO_LOOK, ON_LOOK, QUICK, sleep, waitFact, THREAD, SWM, makeWriter, W, seat, INDEX, SERVED, DOOR, CREATE, WRITER, M, text, red, REAL, WS, CWD, hubOf, DIAL, SSH, create, RUNS, attached, told, settled, emptied, KEEP };
}
