// scripts/lib/bridge-world.mjs — ONE CONVERSATION OF THE REAL PRODUCT BEHIND BRIDGES A SUITE DRIVES (rows B-54e3 and its follow, 主开发 r15349 /
// r15374): test-answer-road, test-press-road (-ends), test-press-mode (-behind, -late), test-stop-held (-askers), test-wish-road and test-continue-road stand on it. The product's half is its own files: the bridge wiring, the healer and the ladder of
// src/server/session-stdout.js, the stream readers, the normalizer, the asks' door, the presses' road, the typed message's sender. The suite's half:
// node-pty's spawn (a bridge it connects, silences and ends) and the program behind it, which reads what a bridge forwards.
// ON IMPORT, for the whole process: node-pty's spawn is the suite's; a wait of 500 ms or more runs FIFTY TIMES faster (`HEAL_MS` = more than one look
// of the detector on that clock); the product's own journal lines are kept in `journal`, not printed.
import { scratch, anchored } from '../scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from '../mutant-copy.mjs';
import { noProcessPid } from './no-process.mjs';

export const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const require = createRequire(import.meta.url);
export const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
export const realTimeout = globalThis.setTimeout;
globalThis.setTimeout = (f, ms, ...a) => realTimeout(f, ms >= 500 ? ms / 50 : ms, ...a);
export const sleep = (ms) => new Promise((r) => realTimeout(r, ms));
export const until = async (f, ms = 4000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await sleep(3); } return !!f(); };
export const HEAL_MS = 160;   // more than one look of the detector on this clock: (5000 + 600) / 50

const NAME = path.basename(process.argv[1] || 'bridge-world', '.mjs').replace(/^test-/, '');
export const ROOT = scratch(NAME);
fs.rmSync(ROOT, { recursive: true, force: true });
for (const d of ['buffers', 'meta', 'sockets']) fs.mkdirSync(path.join(ROOT, d), { recursive: true });
const BUFFERS_DIR = path.join(ROOT, 'buffers');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
export const journal = [];
const own = { log: console.log, warn: console.warn };
console.warn = (...a) => { journal.push(a.join(' ')); };
console.log = (...a) => { if (/^\[/.test(String(a[0]))) journal.push(a.join(' ')); else own.log(...a); };
/** the suite's last lines are its own again */
export const giveConsoleBack = () => { console.log = own.log; console.warn = own.warn; };

// ── the bridges: node-pty's spawn answers with the suite's own ──
const PD = require(path.join(REPO, 'src/pty-duck.js'));
const nodePty = createRequire(path.join(REPO, 'src/server/session-stdout.js'))('node-pty');
const PREAMBLE = '\x1b[H\x1b[J';
let bridgeSeq = 0, nextBridge = () => bridge();
export let spawned = [];   // (a live binding) what the healer and the ladder opened in the scene that runs
export const setNextBridge = (f) => { nextBridge = f; };
nodePty.spawn = () => { const b = nextBridge(); spawned.push(b); return b; };
/** a bridge the suite drives: it forwards to `prog` once it connected (`leaks`: it forwards from birth and is never heard — a link dead one way; `slow`: it connects late, and what was written into it before that goes then) */
export function bridge({ prog = null, leaks = false, slow = false } = {}) {
  const data = PD.ptyListeners(), exits = PD.ptyListeners();
  const early = [], b = { pid: noProcessPid(++bridgeSeq), written: [], up: false, onData: (cb) => data.on(cb), onExit: (cb) => exits.on(cb), resize() { }, kill() { b.killed = true; },
    write(x) { b.written.push(String(x)); if ((b.up || leaks) && prog) prog.read(String(x), b); else if (slow) early.push(String(x)); },
    say(...recs) { for (const r of recs) data.emit(JSON.stringify(r) + '\n'); }, connect(words = PREAMBLE) { b.up = true; for (const x of early.splice(0)) prog.read(x, b); data.emit(words); }, end: (e = { exitCode: 1 }) => exits.emit(e) };
  return b;
}
/** The program behind the bridge, its wrapper with it. It keeps the questions it asked, and says of an answer to any other what the wrappers say
 *  («unknown/expired»); `lines` = everything it read, in order, by its kind. `acks` = how its wrapper says that it read a line, a moment later:
 *  'named' (the line's own id, every wrapper of today) · 'plain' (no id, an older one) · null (nothing: the oldest, or one that is stuck). */
export const program = ({ acks = null } = {}) => {
  const p = { asks: new Set(), got: [], stale: [], lines: [], acks };
  p.read = (x, b) => {
    let f = null; try { f = JSON.parse(x); } catch { return; }
    p.lines.push(f.type === 'control_request' ? [f.request.subtype, f.request.mode || f.request.model].filter(Boolean).join(' ') : f.type === 'control_response' ? 'answer ' + f.response.response.behavior : f.type);
    if (p.acks) setImmediate(() => b.say({ type: '_stdin_ack', ...(p.acks === 'named' ? { msg_id: f.webui_msg_id || f.request_id || null } : {}) }));
    const id = f.response && f.response.request_id;
    if (f.type !== 'control_response' || !id) return;
    p.got.push(f); if (!p.asks.delete(id)) p.stale.push(id);
  };
  return p;
};

// ── the product, and copies of it ──
export const ROAD = 'src/server/input-road.js', SS = 'src/server/session-stdout.js', ANSWER = 'src/server/permission-answer.js', DOOR = 'src/server/helper-asks.js', BYPASS = 'src/server/bypass-auto-allow.js',
  STREAM = 'src/server/stdout/claude-stream-json.js', CODEX_STREAM = 'src/server/stdout/codex-events.js', ACP_STREAM = 'src/server/stdout/acp-events.js', READERS = 'src/server/stdout/index.js', PRESS = 'src/server/press-road.js', TYPED = 'src/server/user-input.js', CLAUDE = 'src/adapters/claude-code.js';
const { CodexAdapter } = require(path.join(REPO, 'src/adapters/codex.js'));
export const N = require(path.join(REPO, 'src/normalizers.js')), H = require(path.join(REPO, 'src/helper-ask.js'));
const harnesses = require(path.join(REPO, 'src/harnesses/index.js'));
export const CHATS = harnesses.chatHarnessIds();   // every program that holds a chat, by the product's own register
const codex = new CodexAdapter({}), others = Object.fromEntries(CHATS.filter((b) => b !== 'claude' && b !== 'codex').map((b) => { const h = harnesses.get(b); return [b, new h.Adapter(h.adapterConfig({}))]; })), load = (at) => { const adapter = new (require(at[CLAUDE]).ClaudeCodeAdapter)({ buffersDir: BUFFERS_DIR }); return { SS: require(at[SS]), IR: require(at[ROAD]), HA: require(at[DOOR]), D: require(at[BYPASS]), PR: require(at[PRESS]), UI: require(at[TYPED]), adapter, adapterRegistry: { get: (b) => ({ codex, ...others }[b] || adapter) } }; };
export const REAL = load(Object.fromEntries([SS, ROAD, DOOR, BYPASS, PRESS, TYPED, CLAUDE].map((f) => [f, path.join(REPO, f)])));
export const M = mutantCopies(NAME, REPO);
/** the road's files as ONE closed world of copies, `edit` = {file: [[anchor, to], …]} */
export function copyOf(tag, edit) {
  const at = {}, spelled = { [ROAD]: ["require('./input-road.js')"], [PRESS]: ["require('./press-road.js')"], [ANSWER]: ["require('./permission-answer')"], [DOOR]: ["require('./helper-asks')"] };
  const put = (rel, needs = {}) => {
    let s = (edit[rel] || []).reduce((t, [from, to]) => anchored(t, from, to, `${tag} (${rel})`), read(rel));
    for (const [need, said] of Object.entries(needs)) s = anchored(s, said || spelled[need][0], `require(${JSON.stringify(at[need])})`, `${tag} (${rel} reaches ${need})`);
    at[rel] = M.write(rel, s, tag, { same: true });
  };
  put(ROAD); put(PRESS, { [ROAD]: null }); for (const r of [STREAM, CODEX_STREAM, ACP_STREAM]) put(r, { [ROAD]: r === ACP_STREAM ? "require('../input-road.js')" : "require('../../server/input-road.js')" });
  put(READERS, { [STREAM]: "require('./claude-stream-json.js')", [CODEX_STREAM]: "require('./codex-events.js')", [ACP_STREAM]: "require('./acp-events.js')" });
  put(SS, { [ROAD]: null, [READERS]: "require('./stdout/index.js')" }); put(ANSWER, { [ROAD]: null }); put(DOOR, { [ANSWER]: null, [ROAD]: null }); put(BYPASS, { [DOOR]: null });
  put(TYPED, { [ROAD]: null, [PRESS]: null }); put(CLAUDE);
  return load(at);
}

const engine = new Proxy({ _vsuPending: new Map(), usageEstimator: { noteLive() { } } }, { get: (t, k) => (k in t ? t[k] : () => undefined), has: () => true });
let seq = 0;
/** One conversation of `K`'s product on a bridge that spoke, its windows' frames and its cards' ops, its input box (`box()`, over a stand-in of the drafts store). `sidecar` = what its wrapper wrote beside its
 *  buffer (by itself it says nothing of what it can do); `acks` = `program`'s. */
export function world(K = REAL, { mode = 'default', backend = 'claude', road = true, acks = null, draws = false, sidecar = { pid: noProcessPid(800) } } = {}) {
  const id = `conv-${++seq}`, act = new Map(), frames = [], ops = [], prog = program({ acks });
  const kept = new Map(), drafts = { version: 0, get: (k) => kept.get(k), set(k, v) { kept.set(k, v); this.version++; } };
  const sock = path.join(ROOT, 'sockets', 'cw-' + id); fs.writeFileSync(sock, '');
  const side = path.join(BUFFERS_DIR, id + '.json'), writeSide = (o) => fs.writeFileSync(side, JSON.stringify(o));
  writeSide(sidecar);   // always one: without it the product looks for the wrapper among the machine's processes
  const E = K.SS.create({ rootDir: REPO, BUFFERS_DIR, META_DIR: path.join(ROOT, 'meta'), DTACH_CMD: 'never-run-here', USAGE_SCANNER_PATH: '',
    CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result', 'control_request', 'control_response', 'control_cancel_request', '_stdin_ack']), _seenStreamTypes: new Set(), activeSessions: act, engine, checkClaudeGoalStatus() { },
    broadcastToSession: (s, i, m) => frames.push(JSON.parse(JSON.stringify(m))), broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { }, daemonPtyShim: (h) => h, agentEnv: () => ({}), sbSeenFirst: () => true,
    getDeviceMgr: () => null, getHosts: () => null, getUsageHistory: () => null, getTelemetry: () => null, getNoConvoRef: () => ({ map: new Map() }), getDeliver: () => null, getPages: () => null, getPermissionRules: () => null, getBrain: () => null, getSyncStore: () => drafts });
  const s = { mode: 'chat', backend, name: 'a conversation', clients: new Map(), buffer: '', socketPath: sock, cwd: ROOT, _webuiId: id, _permissionMode: mode, _normalizer: N.createMessageManager(backend, id), _subNormalizers: new Map() };
  s._normalizer.onOp((op) => ops.push(op));
  act.set(id, s);
  const tell = (x, i, m) => frames.push(JSON.parse(JSON.stringify(m))), theRoad = { activeSessions: act, reattachLocalPty: E.reattachLocalPty, ptyQuietSince: E.ptyQuietSince };
  K.HA.install({ activeSessions: act, log: { log() { }, warn() { } }, broadcast: tell, road: road ? theRoad : null });
  K.PR.install(road ? { road: theRoad, broadcast: tell, buffersDir: BUFFERS_DIR, heldBack: (i) => typed.heldBack(i) } : null);
  let begun = 0;
  const typed = K.UI.createUserInputSender({ noteTurnSending: () => { begun++; }, landBoundMs: 600000, activeSessions: act, adapterRegistry: K.adapterRegistry, BUFFERS_DIR, broadcastToSession: tell, feedLive: draws ? N.feedLive : () => { }, autoResume: null, reattachLocalPty: E.reattachLocalPty, ptyQuietSince: E.ptyQuietSince, writeSessionInput: E.writeSessionInput, takeUngiven: E.takeUngiven, giveBack: E.giveBack, unpin: E.unpin, log() { }, framesDir: path.join(ROOT, 'frames') });
  const w = { K, E, id, s, act, frames, ops, prog, sock, writeSide,
    on: (b, o = {}) => { E.setupSessionPty(s, id, b, o); return b; },
    press: (rid, approved = true, more = {}) => K.HA.answerFrame({ type: 'permission-response', sessionId: id, requestId: rid, approved, ...more }, { activeSessions: act, adapterRegistry: K.adapterRegistry, feedLive: N.feedLive }),
    type: (text, more) => typed.send(id, text, more), typed, begun: () => begun,   // `begun`: how often a send said that a turn begins with it
    box: (v) => { if (v !== undefined) drafts.set('chat:' + id, v); return drafts.get('chat:' + id) || ''; },
    ask: (b, rid, tuid, extra) => { prog.asks.add(rid); b.say(callOf(tuid), askOf(rid, tuid, extra)); },
    card: (tuid) => s._normalizer.messages.find((m) => m.toolCallId === tuid),
    waits: () => s._normalizer.pendingAsks().map((a) => String(a.requestId)),
    told: () => frames.filter((f) => f.type === 'error').map((f) => [f.code, f.sessionId, f.requestId]),
    kept: () => s.buffer.split('\n').filter((l) => l.includes('"control_response"')).length,
    done() { act.delete(id); } };
  spawned = []; nextBridge = () => bridge({ prog });
  w.first = w.on(bridge({ prog })); w.first.connect();
  return w;
}
export const CMD = 'npm run build';
export const callOf = (tuid, name = 'Bash', input = { command: CMD }, extra = {}) => ({ type: 'assistant', uuid: 'u-' + tuid, session_id: 's', message: { id: 'm-' + tuid, role: 'assistant', content: [{ type: 'tool_use', id: tuid, name, input }] }, ...extra });
export const askOf = (rid, tuid, extra = {}) => ({ type: 'control_request', request_id: rid, request: { subtype: 'can_use_tool', tool_name: 'Bash', input: { command: CMD }, permission_suggestions: [], tool_use_id: tuid, ...extra } });
export const cancelOf = (rid) => ({ type: 'control_cancel_request', request_id: rid });
/** the question is asked, then its bridge is replaced by one that has not connected → that bridge */
export const deafAfterAsk = (w, rid = 'R1', tuid = 'T1', b = bridge({ prog: w.prog })) => { w.ask(w.first, rid, tuid); return w.on(b); };
export const NAMED = { pid: noProcessPid(900), streaming: true, caps: { receipts: true } };
/** test-wish-road and test-continue-road: a conversation whose wrapper names the lines it reads; `pick` = the ws case's own calls */
export const conv = (K = REAL, { acks = 'named', sidecar = NAMED, ...more } = {}) => {
  const w = world(K, { acks, sidecar, ...more }), A = K.adapter;
  w.pick = (kind, v) => K.PR.pressWish(w.s, w.id, kind, kind === 'model' ? A.formatSetModel(v) : A.formatSetEffort(v));
  w.deaf = () => w.on(bridge({ prog: w.prog }));
  w.codes = () => w.told().map((t) => t[0]).join();
  w.lines = () => w.prog.lines.map((l) => l.replace('set_model ', '').replace('apply_flag_settings', 'effort')).join();
  return w;
};
/** test-press-road and test-press-mode: a conversation in a turn; `stop` = the press of a person's page */
export const inTurn = (K = REAL, { acks = 'named', sidecar = NAMED, ...more } = {}) => {
  const w = world(K, { acks, sidecar, ...more }), said = [];
  Object.assign(w.s, { _isStreaming: true, _turnOpenedAt: 1000, _childPid: noProcessPid(901) });
  w.stop = (o = { person: true }) => K.PR.pressStop(w.s, w.id, K.adapter, { say: (x) => said.push(x), ...o });
  w.second = () => said.length;   // the second step was reached
  w.codes = () => w.told().map((t) => t[0]).join();
  w.marks = () => [w.s._turnPersonStop === true, (w.s._stopAskedAt || 0) > 0].join();   // «stopped by the person», «a Stop is settling»
  w.lines = () => w.prog.lines.join();
  w.deaf = () => w.on(bridge({ prog: w.prog }));
  return w;
};
/** every line the program reads, as it is (`prog.lines` keeps the kinds alone) */
export const reads = (w, f) => { const read0 = w.prog.read; w.prog.read = (x, b) => { let r = null; try { r = JSON.parse(x); } catch { } if (r) f(r); read0(x, b); }; };
/** …and of the messages the words: `words` */
export const hears = (w) => { w.words = []; reads(w, (f) => { const c = f.type === 'user' ? f.message.content : f.type === 'chat-input' ? f.text : null; if (c !== null) w.words.push(typeof c === 'string' ? c : c.map((b) => b.text || `(${b.type})`).join(' ')); }); return w; };
/** the next bridges connect by themselves in the first moment of their life, before typed lines are replayed through them */
export const opens = (w, then = () => { }) => setNextBridge(() => { const b = bridge({ prog: w.prog }); realTimeout(() => { b.connect(); then(); }, 1); return b; });
/** test-stop-held and -askers: its connection is replaced while a picked mode is on its way. The pick went into one that nobody reads, and what is typed from now on waits in the hub until it was given to this one */
export const PICK = 'set_permission_mode acceptEdits', replace = (w) => { w.on(bridge()).connect(); w.K.PR.pressMode(w.s, w.id, w.K.adapterRegistry.get(w.s.backend), 'acceptEdits'); w.on(bridge({ prog: w.prog })).connect(); opens(w); return w; };
export const replaced = (K, { runs = true, backend = 'claude', ...more } = {}) => { const w = hears(inTurn(K, { draws: true, backend, ...more })); if (!runs) w.s._isStreaming = false; w.stop = (o = { person: true }) => K.PR.pressStop(w.s, w.id, K.adapterRegistry.get(backend), o); return replace(w); };
/** the program has read that many lines, and there was time for one more */
export const settled = async (w, n) => { await until(() => w.prog.lines.length >= n, 1500); await sleep(HEAL_MS); };
/** …or end by themselves: a master that refuses */
export const refuses = (w) => setNextBridge(() => { const b = bridge({ prog: w.prog }); realTimeout(() => b.end(), 1); return b; });
/** a piece of a file by its two ends: gone ⇒ the suite says so */
export const cut = (src, from, to) => { const a = src.indexOf(from), z = src.indexOf(to, a); if (a < 0 || z < 0) throw new Error(`not in the file: ${from}`); return src.slice(a, z); };
