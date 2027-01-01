// THE MADE-UP HUB WHOSE CONVERSATIONS END (B-574d, 主开发 r15669 (4) / r15711 / r15881): one world for test-conversation-end (an end by itself,
// a Terminate on a disk that answers) and test-conversation-end-stands (one on a disk that stands or refuses, a stop, a kill, the mark). The
// REAL teardown (src/server/session-stdout.js), the REAL page door (src/ws-handler.js), the REAL store writer over a stand-in thread that runs
// the real jobs after a placed hold, the REAL start (src/server/boot-restore.js); made-up conversations in the suite's own folder, no agent
// started. IMPORTED FIRST: every synchronous call of this thread in that folder is counted from the import on, before a module under test loads.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from '../scratch.mjs';
import { mutantCopies } from '../mutant-copy.mjs';
import { NONE_FAKE } from './probe-walk-fakes.mjs';   // the start's look for a socket's owner, answered «nobody»
import { noProcessPid } from './no-process.mjs';   // a stand-in's process number no process can hold

export const require = createRequire(import.meta.url), REPO = path.resolve(new URL('../..', import.meta.url).pathname);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const until = async (fn, ms) => { const t = Date.now(); for (;;) { const r = fn(); if (r || Date.now() - t >= ms) return r; await sleep(10); } };
export const D = scratchDir('vs-conversation-end');
export const cleared = () => { try { fs.rmSync(D, { recursive: true, force: true }); } catch { } };

// EVERY SYNCHRONOUS CALL of this thread that names a path of the suite's data folder: counted by its name and, when `answersMs` is set, answered
// only after that long (the thread stands, as it does in the kernel for a slow folder)
const NAMES = ['readdirSync', 'statSync', 'lstatSync', 'existsSync', 'accessSync', 'mkdirSync', 'openSync', 'readFileSync', 'writeFileSync', 'appendFileSync', 'renameSync', 'copyFileSync', 'unlinkSync', 'rmSync',
  'realpathSync', 'linkSync', 'chmodSync', 'truncateSync', 'rmdirSync', 'opendirSync'];
const real = Object.fromEntries(NAMES.map((k) => [k, fs[k]])), cell = new Int32Array(new SharedArrayBuffer(4));
export const there = (...p) => real.existsSync(path.join(...p)), read = (rel) => real.readFileSync(path.join(REPO, rel), 'utf8');   // the suite's own looks: never counted, never slowed
const ACTS = new Set(['mkdirSync', 'writeFileSync', 'appendFileSync', 'renameSync', 'copyFileSync', 'unlinkSync', 'rmSync', 'linkSync', 'chmodSync', 'truncateSync', 'rmdirSync']);
export const actsOf = (list) => list.filter((c) => ACTS.has(c.k));
let calls = null, answersMs = 0;
for (const k of NAMES) fs[k] = Object.assign(function (...a) {
  if (calls && typeof a[0] === 'string' && a[0].startsWith(D + path.sep)) { calls.push({ k, p: path.relative(D, a[0]) }); if (answersMs) Atomics.wait(cell, 0, 0, answersMs); }
  return real[k].apply(this, a);
}, real[k]);
/** from now on the calls are counted, each answered after `ms` → the list being filled; watched(null) ends it */
export const watched = (on, ms = 0) => { calls = on ? [] : null; answersMs = on ? ms : 0; return calls; };

// THE HOLD OF A TURN: its wall less the time this thread stood ready and was not run (schedstat's second field) — a machine full of
// other work adds that wait to every wall, never to this number. Off Linux the wait is unknown and the wall stands
const waited = () => { try { return Number(real.readFileSync('/proc/thread-self/schedstat', 'utf8').trim().split(/\s+/)[1]) / 1e6; } catch { return 0; } };
export const held = (fn) => { const t = performance.now(), w = waited(); const r = fn(); return { r, hold: Math.round((performance.now() - t) - (waited() - w)) }; };
/** the longest the loop was held while it is watched, less the time this thread stood ready and was not run */
export function watchLoop() {
  let worst = 0, last = performance.now(), w = waited();
  const look = () => { const now = performance.now(), w1 = waited(); worst = Math.max(worst, now - last - 20 - (w1 - w)); last = now; w = w1; }, t = setInterval(look, 20);
  return () => { look(); clearInterval(t); return Math.max(0, Math.round(worst)); };
}

export const SS_REL = 'src/server/session-stdout.js', WS_REL = 'src/ws-handler.js', WF_REL = 'src/server/wrapper-files.js', OPS_REL = 'src/server/conversation-ops.js', KEYS_REL = 'src/automation-keys.js', SS = path.join(REPO, SS_REL), KEYS = path.join(REPO, KEYS_REL);
const SSTXT = read(SS_REL), WSTXT = read(WS_REL), WFTXT = read(WF_REL), OPSTXT = read(OPS_REL);
export const copies = (suite) => {
  const M = mutantCopies(suite, REPO), of = (rel, text) => (edits, tag) => M.write(rel, edits.reduce((t, [a, b]) => anchored(t, a, b, tag), text), tag);
  return { ssCopy: (from, to, tag) => of(SS_REL, SSTXT)([[from, to]], tag), ssCopies: of(SS_REL, SSTXT), wsCopy: of(WS_REL, WSTXT), wfCopy: of(WF_REL, WFTXT), opsCopy: of(OPS_REL, OPSTXT), keysCopy: of(KEYS_REL, read(KEYS_REL)) };
};

export const activeSessions = new Map();
const engineOf = (mod, root, over = {}) => require(mod).create({
  rootDir: root, BUFFERS_DIR: path.join(root, 'buffers'), META_DIR: path.join(root, 'meta'), DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: '', CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(),
  activeSessions, engine: {}, checkClaudeGoalStatus() { }, broadcastToSession() { }, broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { },
  daemonPtyShim: (h) => h, agentEnv: () => process.env, sbSeenFirst() { }, getDeviceMgr: () => null, getHosts: () => null, getUsageHistory: () => null, getTelemetry: () => null,
  getNoConvoRef: () => null, getDeliver: () => null, getPages: () => null, getPermissionRules: () => null, ...over,
});
export const DAY_MS = 86400e3;
/** a hub's data folder with `kept` ended conversations of the last six days (a tail and its record each) */
export function hub(tag, kept = 0, { mod = SS, gapMs = null } = {}) {
  const root = path.join(D, tag), tombs = path.join(root, 'data', 'exit-tombs');
  for (const d of [tombs, ...['buffers', 'meta', 'sockets', 'member', 'agentd', `data/pool-links/${POOL}`].map((x) => path.join(root, x))]) fs.mkdirSync(d, { recursive: true });
  for (let i = 0; i < kept; i++) {
    const at = new Date(Date.now() - (i % 6) * DAY_MS - 60e3), base = path.join(tombs, `sess-kept-${i}`);
    for (const [f, text] of [[`${base}.tail`, 'the last words\n'], [`${base}.meta.json`, '{"childExitCode":0}']]) { fs.writeFileSync(f, text); fs.utimesSync(f, at, at); }
  }
  const h = { root, tombs, lines: [], heard: [], notices: [], lists: 0, convs: new Map(), say: null };
  h.eng = engineOf(mod, root, { tombSweepEveryMs: gapMs, broadcastToSession: (s, id, m) => h.say?.(id, m) });
  return h;
}
/** one conversation ends by itself: its live record and its wrapper's two files as a finished wrapper leaves them, then the terminal's own end */
export function end(h, id) {
  fs.writeFileSync(path.join(h.root, 'buffers', `${id}.buf`), `the words of ${id}\n`.repeat(4000));
  fs.writeFileSync(path.join(h.root, 'buffers', `${id}.json`), JSON.stringify({ pid: noProcessPid(1), childExitCode: 0 }));
  let exit = null; const session = { name: 'made up', mode: 'terminal', backend: 'shell', clients: new Map(), buffer: '', socketPath: path.join(h.root, `${id}.sock`), cwd: h.root, sockName: `cw-${id}` };
  fs.writeFileSync(path.join(h.root, 'meta', `cw-${id}.json`), JSON.stringify({ webuiSessionId: id, name: 'made up' }));
  activeSessions.set(id, session);
  h.eng.setupSessionPty(session, id, { pid: noProcessPid(2), onData() { }, onExit(cb) { exit = cb; }, write() { }, resize() { }, kill() { } }, { cleanupOnExit: true });
  const log = console.log, seen = watched(true, h.answersMs || 0); console.log = () => { };
  try { const m = held(() => exit({ exitCode: 0 })); return { hold: m.hold, calls: seen }; } finally { watched(null); console.log = log; }
}

// ── THE PERSON's TERMINATE: the real end door (src/ws-handler.js) over the same made-up folders, no process anywhere ──────────────────────
const SWmod = require(path.join(REPO, 'src/store-writer.js')), STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs'));
export const WFmod = require(path.join(REPO, WF_REL)), POOL = 'pool-000000000001';
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
/** `W` is the hub's writer while `fn` runs */
export async function withWriter(W, fn) { const was = SWmod.storeWriter; SWmod.storeWriter = () => W; try { return await fn(W); } finally { SWmod.storeWriter = was; try { W.stop(); } catch { } } }
const mute = { warn() { }, log() { } };
/** a stand-in writer thread (the real jobs after a placed hold) is the hub's writer while `fn` runs */
export const withStand = (tag, fn, opts = {}) => { const S = STAND.make(path.join(D, `${tag}-ctl`)); return withWriter(SWmod.create({ log: mute, workerPath: S.path, ...opts }), (W) => fn(S, W)); };
/** a writer whose thread is lost for good at its first start: it has none */
export const threadless = (tag) => { const f = path.join(D, `${tag}-ends.cjs`); fs.writeFileSync(f, 'process.exit(7);\n'); return SWmod.create({ log: mute, workerPath: f, restartsMax: 0 }); };
export const quietly = (h) => { const w = console.warn, l = console.log; console.warn = (...a) => h.lines.push(a.map(String).join(' ')); console.log = (...a) => h.lines.push(a.map(String).join(' ')); return () => { console.warn = w; console.log = l; }; };
let seq = 0;
/** one conversation of a hub as a running one leaves it: its socket's file, its live record, its wrapper's two files, its row. `own`: no socket,
 *  its terminal wired as the hub wires it (it exits by itself, a turn after the hub ends it; `exit()`: now, with no end asked for) · `pooled`: on a pool, with its own link ·
 *  `cfg`: an attach config of its own · `far`: a chat on another machine (doorOf's), its socket the local half's · `pipe`: a chat this machine's own
 *  agent holds (no socket at all) · `heldThere`: a terminal on that machine whose program its holder keeps (B-fb3d) — with a socket (the local half's), or with `own` none */
export function conv(h, { own = false, pooled = false, cfg = false, far = false, pipe = false, heldThere = false } = {}) {
  const n = 7300 + seq++, id = `sess-${n}-1800000000000`, sock = `cw-${n}-1800000000000`, name = `Made up ${n}`;
  const c = { id, sock, name, sockFile: path.join(h.root, 'sockets', sock), record: path.join(h.root, 'meta', `${sock}.json`), link: path.join(h.root, 'data', 'pool-links', POOL, id), cfg: path.join(h.root, 'agentd', `session-${id}.json`), exits: 0 };
  if (!own && !pipe) fs.writeFileSync(c.sockFile, '');
  if (pooled) fs.symlinkSync(path.join(h.root, 'member'), c.link);
  if (cfg) fs.writeFileSync(c.cfg, '{}');
  fs.writeFileSync(c.record, JSON.stringify({ webuiSessionId: id, createdAt: 1800000000000, name, cwd: '/made/up', backend: 'antigravity', mode: 'chat', backendSessionId: `a9e10000-0000-4000-8000-${String(n).padStart(12, '0')}` }));
  fs.writeFileSync(path.join(h.root, 'buffers', `${id}.buf`), 'the last words\n'); fs.writeFileSync(path.join(h.root, 'buffers', `${id}.json`), JSON.stringify({ pid: noProcessPid(3), childExitCode: 0 }));
  let exit = null;
  const pty = { pid: noProcessPid(4), onData: () => ({ dispose() { } }), onExit(cb) { exit = cb; return { dispose() { } }; }, write() { }, resize() { }, kill() { if (own) setImmediate(() => { c.exits++; exit?.({ exitCode: 0 }); }); } };
  c.session = { name, mode: far || pipe ? 'chat' : 'terminal', backend: 'shell', clients: new Map(), buffer: '', cwd: h.root, createdAt: Date.now(), sockName: sock, socketPath: own || pipe ? null : c.sockFile, pty,
    ...(pooled ? { _accountId: POOL } : {}), ...(cfg ? { _agentdCfgFile: c.cfg } : {}), ...(far ? { host: 'h-far', hostName: 'Far machine' } : {}), ...(pipe ? { agentdSession: true, keeperSid: id } : {}),
    ...(heldThere ? { host: 'h-far', hostName: 'Far machine', keeperSid: `h-${id}`, _dialDeviceId: 'd-far' } : {}) };
  c.exit = () => exit?.({ exitCode: 0 });
  activeSessions.set(id, c.session); h.convs.set(id, c);
  if (own) h.eng.setupSessionPty(c.session, id, pty, { cleanupOnExit: true });
  return c;
}
/** the hub's page door: a press, and every word the page or the conversation's pages heard — with what stood on the disk at that word. `far`: the
 *  machine a remote chat runs on: `asks` = its agent asked to stop it, `clears` = what the hub's stop of it runs there after; `answer` = its word
 *  (null: none) · `gate()`: it answers after it · `owe` false: that an end is owed cannot be written (`owed` = how often it was to be, each after
 *  `owing()`) · `unread`: the hub cannot read its machines now (`reads()` = what waits until it can) ·
 *  `ssh`: it is reached by ssh, and this is the folder of the `ssh` the hub finds (`asks` = its command lines built) · `holds`: the hub's own keeper of held
 *  programs over a machine of the suite's, in place of this one's word on them (test-end-not-confirmed) */
export function doorOf(h, mod = path.join(REPO, WS_REL), { far = {} } = {}) {
  h.say = (id, m) => { const c = h.convs.get(id); h.heard.push({ id, type: m && m.type, m, at: performance.now(), sock: !!c && there(c.sockFile), record: !!c && there(c.record) }); };
  Object.assign(far, { asks: 0, clears: 0, owed: 0 });
  const agent = { killPipeSession: async () => { far.asks++; await (typeof far.gate === 'function' ? far.gate() : far.gate); return far.answer || null; }, runCmd: async () => { far.clears++; return {}; } };
  const dialBridge = { close() { }, holds: far.holds || { stop: async () => { far.asks++; await (typeof far.gate === 'function' ? far.gate() : sleep(20)); return far.answer === undefined ? { answer: 'ENDED', pid: null } : far.answer; }, owe: async () => { far.owed++; await far.owing?.(); return far.owe !== false; }, ending: (sid, work) => work() } };   // `heldThere`: the machine's word on the program it kept
  const hosts = { get: () => ({ name: 'Far machine', transport: far.ssh ? 'ssh' : 'dial' }), sshArgs: () => { far.asks++; return ['far-machine']; }, sshEnv: () => ({ PATH: far.ssh }), held: () => !!far.unread, whenRead: (fn) => { far.reads = fn; }, deviceBounded: async () => agent, device: async () => agent, invalidateDiscovery() { } };
  // no pool of the list for the keeper of the links (B-54e3 U1c): a stand-in has none, and what these suites ask is the link's file
  const accounts = Object.assign(Object.create(AccountManager.prototype), { dataDir: path.join(h.root, 'data'), _state: { accounts: [{ id: POOL, type: 'pooled' }] }, _save() { }, _poolOfLinks: () => null, _overtakes: () => null });
  const ctx = new Proxy({ activeSessions, WS_OPEN: 1, BUFFERS_DIR: path.join(h.root, 'buffers'), SOCKETS_DIR: path.join(h.root, 'sockets'), DTACH_CMD: 'dtach', NODE_CMD: process.execPath, fs, path, os, telemetry: { record() { } }, hosts, dialBridge, accounts,
    serverNotice: (key, text, o) => { h.notices.push({ key, text, o }); return 1; }, activeSessionsPayload: () => [], broadcastActiveSessions() { h.lists++; }, refreshWebuiPids() { }, broadcastToSession: (s, id, m) => h.say(id, m), readLayouts: () => ({}), writeLayouts() { },
    deleteSessionMeta: h.eng.deleteSessionMeta, readSessionMeta: h.eng.readSessionMeta, writeSessionMeta: h.eng.writeSessionMeta }, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) });
  const on = {}, hears = {}, wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, fn) => { on[ev] = fn; } };
  const { convOps } = require(mod).registerWsHandler(wss, ctx);
  const page = { readyState: 1, bufferedAmount: 0, send: (t) => { let m = null; try { m = JSON.parse(t); } catch { return; } h.say(m.resolvedId || m.sessionId, m); }, on: (ev, fn) => { hears[ev] = fn; }, ping() { }, terminate() { }, close() { } };
  wss.clients.add(page); on.connection(page);
  const all = (id, type) => h.heard.filter((x) => x.id === id && x.type === type);
  return { press: (id, more = {}) => hears.message(JSON.stringify({ type: 'kill', sessionId: id, ...more })), all, told: (id) => all(id, 'killed')[0] || null, far, ops: convOps };
}
/** THE NEXT START of a hub over this folder (the real boot, the process's own writer): the conversations it lists as stopped */
export async function start(h) {
  const bin = path.join(D, 'bin'), p0 = process.env.PATH; fs.mkdirSync(bin, { recursive: true });
  for (const b of ['fuser', 'pgrep']) fs.writeFileSync(path.join(bin, b), NONE_FAKE, { mode: 0o755 });   // no process holds any socket here
  const e = engineOf(SS, h.root), back = quietly(h); process.env.PATH = `${bin}:${p0}`;
  try {
    const A = require(path.join(REPO, 'src/server/boot-restore.js')).create({ rootDir: h.root, PORT: 0, BUFFERS_DIR: path.join(h.root, 'buffers'), META_DIR: path.join(h.root, 'meta'), SOCKETS_DIR: path.join(h.root, 'sockets'), DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
      activeSessions: new Map(), sessionCounterRef: { value: 0 }, attachToDtach() { }, setupSessionPty() { }, readSessionMeta: e.readSessionMeta, writeSessionMeta: e.writeSessionMeta, deleteSessionMeta: e.deleteSessionMeta,
      broadcastToSession() { }, broadcastActiveSessions() { }, refreshWebuiPids() { }, sbNoteServerOp() { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note() { } });
    await A.probeSockets(); A.restoreSessions(); await A.stoppedSettled();
    return (await A.stoppedSessions()).map((r) => r.name);
  } finally { process.env.PATH = p0; back(); }
}
/** what an end left in the two folders a start reads: sockets' files, live records (never the kept copies) */
export const left = (h) => ({ sockets: fs.readdirSync(path.join(h.root, 'sockets')).length, records: fs.readdirSync(path.join(h.root, 'meta')).filter((f) => f.endsWith('.json')).length });
/** the red copies' two edits: a press that waits 300 ms (never two seconds), and the live record removed on the hub's loop, as the release did */
export const SHORT = ['goneMs: 2000 }', 'goneMs: 300 }'], ON_LOOP = ["  return WF.removeOffLoop(fp, what).then((r) => { metaGoing.delete(fp); return r; });", '  metaGoing.delete(fp); try { fs.unlinkSync(fp); } catch { } return Promise.resolve({ removed: true, why: null });'];
export const LINK_ON_LOOP = ['data.sessionId, (f) => removeOffLoop(f, `${data.sessionId}: its pool link`));', 'data.sessionId, (f) => { try { fs.unlinkSync(f); } catch { } });'];
