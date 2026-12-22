#!/usr/bin/env node
// AN ANSWER GOES BY THE TYPED MESSAGE'S ROAD (row B-54e3's follow, 主开发 r15349). Until this unit an Allow or a Deny was written bare: into a
// bridge that forwards nothing it was lost, while its card said «allowed» and the program waited on. Every scene drives the REAL parts — the
// bridge wiring, the healer and the ladder of src/server/session-stdout.js, the claude stream reader, the normalizer, src/server/helper-asks.js,
// src/server/bypass-auto-allow.js, the ws case of a mode press by its own text — over bridges the suite drives itself and a program that
// reads what a bridge forwards.
//   ① a bridge that spoke: written at the press, the card settles then, one heal when it stays silent and nothing written twice
//   ② one that never spoke: nothing written, nothing settled, a second press refused; the detector heals, the next bridge takes it ONCE; two that wait: one heal between them;
//      another conversation begun under the same id is not healed for it
//   ③ it connects late by itself: the answer goes at its first bytes, no heal; a bridge that speaks without the attach's preamble takes it too
//   ④ judged again before it goes: its question withdrawn, its id begun again for another call ⇒ nothing written, said
//   ⑤ no bridge at all: after one heal it is given up — every window told, the card drawn again, answered again, the old answer never sent;
//      THE PAGE'S HALF: its card flipped at the press, its own edit handler (src/lib/chat-view.js) brings the buttons back
//   ⑥ the re-attach ladder: an answer given while it runs goes at its connect; the ladder stopped ⇒ given up, and a later press refused by name
//   ⑦ the process ends: said as an ended conversation
//   ⑧ a helper's question answered from its own window: both windows told, its row counted as drawn again; its window is told behind a rebuild too
//   ⑨ the hub's own allow under bypass, read in a restore's catch-up: it goes at the connect and is written down then; taken back ⇒ neither;
//      a Deny pressed meanwhile on the card a rebuild drew is refused: one answer goes
//   ⑩ A PRESS THAT LEAVES BYPASS counts at the press: with a deaf bridge the next question is asked; refused ⇒ badge and allow come back together
//   ⑪ THE TAKEOVER'S OWN DENY (src/server/browser-handback.js): its card is marked «browser paused» when it went, never while it waits or once lost
//   ⑫ the wiring: the hub hands the road and the windows in; one detector; the words in zh and ja
// RED CONTROLS: copies of the product with ONE edit; the leg each holds must read otherwise there.
// PURE of processes: node-pty's spawn is the suite's own (a bridge it drives); every wait of 500 ms or more runs fifty times faster.
import { scratch, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const realTimeout = globalThis.setTimeout;
globalThis.setTimeout = (f, ms, ...a) => realTimeout(f, ms >= 500 ? ms / 50 : ms, ...a);
const sleep = (ms) => new Promise((r) => realTimeout(r, ms));
const until = async (f, ms = 4000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await sleep(3); } return !!f(); };
const HEAL_MS = 160;   // more than one look of the detector on this clock: (5000 + 600) / 50

const ROOT = scratch('answer-road');
fs.rmSync(ROOT, { recursive: true, force: true });
for (const d of ['buffers', 'meta', 'sockets']) fs.mkdirSync(path.join(ROOT, d), { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const say = { log: console.log, warn: console.warn };
console.warn = () => { }; console.log = (...a) => { if (!/^\[/.test(String(a[0]))) say.log(...a); };   // the product's own journal lines

// ── the bridges: node-pty's spawn answers with the suite's own ──
const PD = require(path.join(REPO, 'src/pty-duck.js'));
const nodePty = createRequire(path.join(REPO, 'src/server/session-stdout.js'))('node-pty');
const PREAMBLE = '\x1b[H\x1b[J';
let bridgeSeq = 0, spawned = [], nextBridge = () => bridge();
nodePty.spawn = () => { const b = nextBridge(); spawned.push(b); return b; };
/** a bridge the suite drives: it forwards to `prog` once it connected (`leaks`: it forwards from birth and is never heard — a link dead one way) */
function bridge({ prog = null, leaks = false } = {}) {
  const data = PD.ptyListeners(), exits = PD.ptyListeners();
  const b = { pid: noProcessPid(++bridgeSeq), written: [], up: false, onData: (cb) => data.on(cb), onExit: (cb) => exits.on(cb), resize() { }, kill() { b.killed = true; },
    write(x) { b.written.push(String(x)); if ((b.up || leaks) && prog) prog.read(String(x)); },
    say(...recs) { for (const r of recs) data.emit(JSON.stringify(r) + '\n'); }, connect(words = PREAMBLE) { b.up = true; data.emit(words); }, end: (e = { exitCode: 1 }) => exits.emit(e) };
  return b;
}
/** the program behind the bridge: it keeps the questions it asked, and says of an answer to any other what the wrappers say («unknown/expired») */
const program = () => { const p = { asks: new Set(), got: [], stale: [] }; p.read = (x) => { let f = null; try { f = JSON.parse(x); } catch { return; } const id = f.response && f.response.request_id; if (f.type !== 'control_response' || !id) return; p.got.push(f); if (!p.asks.delete(id)) p.stale.push(id); }; return p; };

// ── the product, and copies of it ──
const ROAD = 'src/server/input-road.js', SS = 'src/server/session-stdout.js', ANSWER = 'src/server/permission-answer.js', DOOR = 'src/server/helper-asks.js', BYPASS = 'src/server/bypass-auto-allow.js', STREAM = 'src/server/stdout/claude-stream-json.js';
const N = require(path.join(REPO, 'src/normalizers.js')), H = require(path.join(REPO, 'src/helper-ask.js'));
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
const adapter = new ClaudeCodeAdapter(), adapterRegistry = { get: () => adapter };
const REAL = { SS: require(path.join(REPO, SS)), HA: require(path.join(REPO, DOOR)), D: require(path.join(REPO, BYPASS)) };
const M = mutantCopies('answer-road', REPO);
/** the answers' files as ONE closed world of copies, `edit` = {file: [[anchor, to], …]} */
function copyOf(tag, edit) {
  const text = (rel) => (edit[rel] || []).reduce((s, [from, to]) => anchored(s, from, to, `${tag} (${rel})`), read(rel));
  const at = (p) => `require(${JSON.stringify(p)})`;
  const r = M.write(ROAD, text(ROAD), tag, { same: true });
  const ss = M.write(SS, anchored(text(SS), "require('./input-road.js')", at(r), tag), tag, { same: true });
  const pa = M.write(ANSWER, anchored(text(ANSWER), "require('./input-road.js')", at(r), tag), tag, { same: true });
  const ha = M.write(DOOR, anchored(text(DOOR), "require('./permission-answer')", at(pa), tag), tag, { same: true });
  const d = M.write(BYPASS, anchored(text(BYPASS), "require('./helper-asks')", at(ha), tag), tag, { same: true });
  return { SS: require(ss), HA: require(ha), D: require(d) };
}

const engine = new Proxy({ _vsuPending: new Map(), usageEstimator: { noteLive() { } } }, { get: (t, k) => (k in t ? t[k] : () => undefined), has: () => true });
let seq = 0;
/** one conversation of `K`'s product on a bridge that spoke, its windows' frames and its cards' ops */
function world(K = REAL, { mode = 'default', road = true } = {}) {
  const id = `conv-${++seq}`, act = new Map(), frames = [], ops = [], prog = program();
  const sock = path.join(ROOT, 'sockets', 'cw-' + id); fs.writeFileSync(sock, '');
  const E = K.SS.create({ rootDir: REPO, BUFFERS_DIR: path.join(ROOT, 'buffers'), META_DIR: path.join(ROOT, 'meta'), DTACH_CMD: 'never-run-here', USAGE_SCANNER_PATH: '',
    CLAUDE_STREAM_TYPES: new Set(['system', 'assistant', 'user', 'result', 'control_request', 'control_response', 'control_cancel_request', '_stdin_ack']), _seenStreamTypes: new Set(), activeSessions: act, engine, checkClaudeGoalStatus() { },
    broadcastToSession: (s, i, m) => frames.push(JSON.parse(JSON.stringify(m))), broadcastActiveSessions() { }, noteModelSeen() { }, noteHarnessModels() { }, recordUsageAttribution() { }, daemonPtyShim: (h) => h, agentEnv: () => ({}), sbSeenFirst: () => true,
    getDeviceMgr: () => null, getHosts: () => null, getUsageHistory: () => null, getTelemetry: () => null, getNoConvoRef: () => ({ map: new Map() }), getDeliver: () => null, getPages: () => null, getPermissionRules: () => null, getBrain: () => null });
  const s = { mode: 'chat', backend: 'claude', name: 'a conversation', clients: new Map(), buffer: '', socketPath: sock, cwd: ROOT, _webuiId: id, _permissionMode: mode, _normalizer: N.createMessageManager('claude', id), _subNormalizers: new Map() };
  s._normalizer.onOp((op) => ops.push(op));
  act.set(id, s);
  K.HA.install({ activeSessions: act, log: { log() { }, warn() { } }, broadcast: (x, i, m) => frames.push(JSON.parse(JSON.stringify(m))), road: road ? { activeSessions: act, reattachLocalPty: E.reattachLocalPty, ptyQuietSince: E.ptyQuietSince } : null });
  const w = { K, E, id, s, act, frames, ops, prog, sock,
    on: (b, o = {}) => { E.setupSessionPty(s, id, b, o); return b; },
    press: (rid, approved = true, more = {}) => K.HA.answerFrame({ type: 'permission-response', sessionId: id, requestId: rid, approved, ...more }, { activeSessions: act, adapterRegistry, feedLive: N.feedLive }),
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
const CMD = 'npm run build';
const callOf = (tuid, name = 'Bash', input = { command: CMD }, extra = {}) => ({ type: 'assistant', uuid: 'u-' + tuid, session_id: 's', message: { id: 'm-' + tuid, role: 'assistant', content: [{ type: 'tool_use', id: tuid, name, input }] }, ...extra });
const askOf = (rid, tuid, extra = {}) => ({ type: 'control_request', request_id: rid, request: { subtype: 'can_use_tool', tool_name: 'Bash', input: { command: CMD }, permission_suggestions: [], tool_use_id: tuid, ...extra } });
const cancelOf = (rid) => ({ type: 'control_cancel_request', request_id: rid });
/** the question is asked, then its bridge is replaced by one that has not connected → that bridge */
const deafAfterAsk = (w, rid = 'R1', tuid = 'T1', b = bridge({ prog: w.prog })) => { w.ask(w.first, rid, tuid); return w.on(b); };

console.log('— ① a bridge that spoke: written at the press, as before; a silence heals it once and writes nothing again —');
{
  const w = world(); w.ask(w.first, 'R1', 'T1');
  await sleep(2);   // the question's last byte and the press fall in two milliseconds, as they do for a person: a byte in the press's own counts as one after it
  const waits = w.waits().join(), r = w.press('R1');
  ok(waits === 'R1' && r.ok === true && r.held === undefined && w.prog.got.length === 1 && w.prog.stale.length === 0, 'the answer is on the program\'s stdin when the press returns, nothing held', { waits, r, got: w.prog.got.length });
  ok(w.card('T1').permission.resolved === 'allowed' && w.waits().length === 0 && w.kept() === 1, 'the card, the waiting list and the record settle with it', { p: w.card('T1').permission.resolved, kept: w.kept() });
  ok(await until(() => spawned.length === 1), 'no ack and no byte for the detector\'s time ⇒ the ONE healer re-attaches (until this unit an answer had no detector)', spawned.length);
  spawned[0].connect(); await sleep(HEAL_MS);
  ok(w.prog.got.length === 1 && spawned.length === 1 && w.told().length === 0, 'the healed bridge is handed nothing again: what a connected client was given is read after it dies', { got: w.prog.got.length, spawned: spawned.length });
  w.done();
  const a = world(); a.ask(a.first, 'R1', 'T1'); a.press('R1'); a.first.say({ type: '_stdin_ack' }); await sleep(HEAL_MS);
  ok(spawned.length === 0 && a.s._stdinAckReceived === true, 'an ack inside that time ⇒ no heal');
  a.done();
}

console.log('— ② a bridge that never spoke is handed nothing: the answer waits, the detector heals, the next bridge takes it once —');
const silentScene = async (K, { b, road } = {}) => {
  const w = world(K, { road }), deaf = deafAfterAsk(w, 'R1', 'T1', b ? b(w) : undefined);
  const r = w.press('R1');
  const at = { held: r.held === true, card: w.card('T1').permission.resolved || 'open', waits: w.waits().join(), kept: w.kept(), deaf: deaf.written.length, got: w.prog.got.length };
  const second = w.press('R1', false);
  const healed = await until(() => spawned.length > 0, 1500);
  if (healed) spawned[0].connect();
  await until(() => w.prog.got.length > 0, 300); await sleep(HEAL_MS);
  const end = { heals: spawned.length, got: w.prog.got.map((f) => f.response.response.behavior).join(), stale: w.prog.stale.length, card: w.card('T1').permission.resolved || 'open', kept: w.kept(), told: w.told().length };
  w.done();
  return { at, second: [second.ok, second.code, second.words], end };
};
{
  const x = await silentScene(REAL);
  ok(x.at.held && x.at.deaf === 0 && x.at.got === 0, 'at the press nothing is written into it', x.at);
  ok(x.at.card === 'open' && x.at.waits === 'R1' && x.at.kept === 0, 'nothing settles at the press: the card, the waiting list (so its For-you item) and the record stand as the question left them', x.at);
  ok(x.second[0] === false && x.second[1] === 'permission-settled' && x.second[2] === H.answerRefusalWords('allowed'), 'a second press, a Deny from another window, is refused: «Already answered — allowed»', x.second);
  ok(x.end.heals === 1 && x.end.got === 'allow' && x.end.stale === 0 && x.end.card === 'allowed' && x.end.kept === 1 && x.end.told === 0, 'one heal; the bridge that connects takes the answer ONCE; the card and the record settle then', x.end);
  const bare = await silentScene(REAL, { road: false });
  ok(bare.at.card === 'allowed' && bare.at.deaf === 1 && bare.end.got === '' && bare.end.heals === 0, 'RED (the release: a bare write): the card says allowed at once and the program never hears it', bare);
  // 主开发 r15349 (3): THE PROGRAM THAT WOULD READ BOTH — a link dead one way (it forwards, and is never heard)
  const leak = (w) => bridge({ prog: w.prog, leaks: true }), one = await silentScene(REAL, { b: leak });
  ok(one.end.got === 'allow' && one.end.stale === 0, 'a link that forwards and is never heard: the program reads ONE answer — the hub never sends an id twice, so no «unknown request» notice comes of its own doing', one.end);
  const both = await silentScene(copyOf('typed-hold', { [ROAD]: [["  const a = { line, still, sent, gone, lost };\n", "  const a = { line, still, sent, gone, lost }; session.pty?.write(line + '\\n');\n"]] }), { b: leak });
  ok(both.end.got === 'allow,allow' && both.end.stale === 1, 'RED (an answer held as a typed message is, written now AND at the heal): the program reads it twice and calls the second unknown', both.end);
  // 主开发 r15374 (e): their watches ripen in one turn, each with the dead bridge it began with
  const pair = async (K) => {
    const w = world(K); deafAfterAsk(w); w.prog.asks.add('R2'); N.feedLive(w.s, callOf('T2')); N.feedLive(w.s, askOf('R2', 'T2'));
    w.press('R1'); w.press('R2', false);
    await until(() => spawned.length > 0, 1500); await sleep(8);
    const heals = spawned.length; spawned.at(-1).connect(); await sleep(HEAL_MS); w.done();
    return { heals, after: spawned.length, got: w.prog.got.map((f) => f.response.request_id + ' ' + f.response.response.behavior).join() };
  };
  const p = await pair(REAL);
  ok(p.heals === 1 && p.after === 1 && p.got === 'R1 allow,R2 deny', 'two answers wait on one dead bridge: ONE heal, and it takes both', p);
  const rp = await pair(copyOf('heals-anew', { [ROAD]: [['      if (session.pty && session.pty !== bridge) { look(true); return; }', '      ']] }));
  ok(rp.heals === 2, 'RED (each heals by itself): the second kills the bridge the first has just opened and opens another', rp);
  // (f): the conversation ended and another was begun under its id
  const taken = async (K) => { const w = world(K); deafAfterAsk(w); w.press('R1'); w.act.set(w.id, { ...w.s, pty: w.first }); await sleep(HEAL_MS); w.done(); return spawned.length; };
  const mine = await taken(REAL), rt = await taken(copyOf('by-its-id', { [ROAD]: [['activeSessions.get(sessionId) === session', 'activeSessions.has(sessionId)']] }));
  ok(mine === 0 && rt === 1, 'another conversation under the same id is not healed for an answer the old one owed; RED (asked by the id alone): it is', { mine, rt });
}

console.log('— ③ the bridge connects by itself: the answer goes at its first bytes —');
{
  const w = world(), late = deafAfterAsk(w);
  w.press('R1'); late.connect();
  ok(w.prog.got.length === 1 && w.card('T1').permission.resolved === 'allowed', 'at the first bytes, in that turn', w.prog.got.length);
  late.say({ type: '_stdin_ack' }); await sleep(HEAL_MS);
  ok(spawned.length === 0 && w.told().length === 0, 'its watch ends with it: no heal, nothing said', spawned.length);
  w.done();
  const b = world(), other = deafAfterAsk(b);
  b.press('R1'); other.connect('a banner first\r\n');
  const atOnce = b.prog.got.length, came = await until(() => b.prog.got.length === 1, 1000);
  ok(atOnce === 0 && came && b.card('T1').permission.resolved === 'allowed', 'first bytes that are not the attach\'s: it waits half a second (a refused attach ends within that) and goes', { atOnce, came });
  b.done();
  const c = world(), two = deafAfterAsk(c, 'R1', 'T1'); c.prog.asks.add('R2'); N.feedLive(c.s, callOf('T2')); N.feedLive(c.s, askOf('R2', 'T2'));
  c.press('R1'); c.press('R2', false); two.connect();
  ok(c.prog.got.map((f) => f.response.request_id + ' ' + f.response.response.behavior).join() === 'R1 allow,R2 deny' && c.waits().length === 0, 'two answers wait: both go, in the order given', c.prog.got.map((f) => f.response.request_id));
  c.done();
}

console.log('— ④ judged again before it goes —');
const againScene = (K, meanwhile) => { const w = world(K), late = deafAfterAsk(w); w.press('R1'); meanwhile(w); late.connect(); const x = { got: w.prog.got.length, card: w.card('T1').permission.resolved || 'open', told: w.told(), words: w.frames.filter((f) => f.type === 'error').map((f) => f.message), w }; w.done(); return x; };
{
  const withdrawn = (w) => N.feedLive(w.s, cancelOf('R1'));
  const x = againScene(REAL, withdrawn);
  ok(x.got === 0 && x.card === 'cancelled' && x.told.length === 1 && x.told[0][0] === 'permission-settled' && x.words[0] === H.answerRefusalWords('cancelled'), 'its question was withdrawn meanwhile: nothing written, the card keeps its end, every window is told as a late press is', { got: x.got, card: x.card, told: x.told, words: x.words });
  const again = (w) => { w.prog.asks.add('R1'); N.feedLive(w.s, callOf('T9')); N.feedLive(w.s, askOf('R1', 'T9')); };
  const y = againScene(REAL, again);
  ok(y.got === 0 && !y.w.card('T9').permission.resolved && y.words[0] === H.answerRefusalWords('unknown'), 'its id asks about another call now: the old answer is not that one\'s — nothing written, the new question stands open', { got: y.got, words: y.words });
  y.w.act.set(y.w.id, y.w.s); const mine = y.w.press('R1', false); y.w.done();
  ok(mine.ok === true && y.w.prog.got.length === 1 && y.w.prog.got[0].response.response.behavior === 'deny', '…and that one is answered on its own', mine);
  const blind = copyOf('not-judged-again', { [ROAD]: [['if (a.still && !a.still()) { tell(a.gone); continue; }', '']] });
  const rx = againScene(blind, withdrawn), ry = againScene(blind, again);
  ok(rx.got === 1 && ry.got === 1, 'RED (not judged again): the withdrawn question is answered, and the old Allow runs the other call', { withdrawn: rx.got, again: ry.got });
}

console.log('— ⑤ no bridge connects: one heal, then it is given up, said, and the question is open again —');
const goneScene = async (K) => {
  const w = world(K); deafAfterAsk(w); w.ops.length = 0;
  w.press('R1');
  const told = await until(() => w.told().length > 0, 2500), x = { told: w.told(), words: w.frames.filter((f) => f.type === 'error').map((f) => f.message), heals: spawned.length, card: w.card('T1').permission.resolved || 'open', edits: w.ops.filter((o) => o.op === 'edit' && o.fields.permission && !o.fields.permission.resolved).length, given: told };
  const again = w.press('R1', false);   // the person says No this time
  spawned.at(-1).connect(); await sleep(HEAL_MS);
  x.again = again.ok; x.got = w.prog.got.map((f) => f.response.response.behavior).join(); w.done();
  return x;
};
{
  const x = await goneScene(REAL);
  ok(x.given && x.heals === 1 && x.told.length === 1 && x.told[0][0] === 'permission-undelivered' && x.words[0] === H.answerRefusalWords('undelivered'), 'one heal, one more look, then the conversation\'s windows are told that the answer did not reach the agent', { told: x.told, heals: x.heals, words: x.words });
  ok(x.card === 'open' && x.edits >= 1, 'the card never settled, and it is drawn again so that the page that pressed shows its buttons', { card: x.card, edits: x.edits });
  ok(x.again === true && x.got === 'deny', 'answered again, the new answer alone goes when a bridge connects: a given-up Allow never comes after a No', x.got);
  const keeps = await goneScene(copyOf('never-let-go', { [ROAD]: [['  const l = take(session);\n', '  const l = owed.get(session) || [];\n']] }));
  ok(keeps.got !== 'deny' && /allow/.test(keeps.got), 'RED (given up but kept): the old Allow goes too', keeps.got);
  // THE PAGE'S HALF (主开发 r15374 (g)): the page's own edit handler by its own text, over a card its button flipped; the edits as the wire carries them
  const VIEW = read('src/lib/chat-view.js'), POINT_FIELDS = require(path.join(REPO, 'src/rewind-door.js')).POINT_FIELDS;
  const editOf = (src) => { const a = src.indexOf('  _onEditMessage(id, fields) {'), b = src.lastIndexOf('\n  /**', src.indexOf('  _setWorkflowVerdict(', a)); if (a < 0 || b < a) throw new Error('no edit handler in the page'); return new Function('POINT_FIELDS', 'ChatRenderers', `return ({ ${src.slice(a, b).trim()} });`)(POINT_FIELDS, {})._onEditMessage; };
  const pageScene = async (K, edit) => {
    const w = world(K); deafAfterAsk(w);
    const card = JSON.parse(JSON.stringify(w.card('T1'))), drawn = [];
    const view = { _messages: [card], _elements: new Map([[card.id, {}]]), _pinned: false, _syncReviewAvailability() { }, _updateRuns() { }, _renderers: { renderPermissionOverlay: (_, m) => drawn.push(m.permission.resolved || 'buttons') }, _onEditMessage: edit };
    w.s._normalizer.onOp((op) => { if (op.op === 'edit') view._onEditMessage(op.id, JSON.parse(JSON.stringify(op.fields))); });
    card.permission.resolved = 'allowed';   // what the button does, before the hub has said anything
    w.press('R1'); const atPress = drawn.join();
    await until(() => w.told().length > 0, 2500); w.done();
    return { atPress, drawn: drawn.join(), now: view._messages[0].permission.resolved || 'open' };
  };
  const pg = await pageScene(REAL, editOf(VIEW));
  ok(pg.atPress === '' && pg.drawn === 'buttons' && pg.now === 'open', 'the page that pressed: its card said allowed; the lost answer\'s edit draws its buttons again', pg);
  const pgOff = await pageScene(REAL, editOf(anchored(VIEW, '    if (fields.permission) {\n      const el = this._elements.get(id);\n', '    if (false) {\n      const el = this._elements.get(id);\n', 'the page draws no permission edit')));
  const pgHub = await pageScene(copyOf('card-not-drawn-again', { [DOOR]: [['    over();\n    redrawAsk(session, rid);\n', '    over();\n']] }), editOf(VIEW));
  ok(pgOff.drawn === '' && pgHub.drawn === '' && pgHub.now === 'allowed', 'RED (the page draws no such edit · the hub sends none): the card stays without buttons, «allowed» over a question that waits', { pgOff, pgHub });
}

console.log('— ⑥ the re-attach ladder —');
{
  const w = world(); w.ask(w.first, 'R1', 'T1');
  w.first.end();                                   // the attach ended, its socket file stands: the ladder's first try waits
  await until(() => !!w.s._ladder && !w.s.pty, 500);
  const r = w.press('R1'), none = w.s.pty === null;
  await until(() => spawned.length === 1, 1000); spawned[0]?.connect();
  ok(none && r.held === true && w.prog.got.length === 1 && w.card('T1').permission.resolved === 'allowed' && !w.s._ladder, 'an answer given between two bridges waits and goes at the ladder\'s connect (the release refused it, and its card had said allowed)', { none, r, got: w.prog.got.length });
  w.done();
  const g = world(); g.ask(g.first, 'R1', 'T1');
  nextBridge = () => { const b = bridge({ prog: g.prog }); realTimeout(() => b.end(), 1); return b; };   // every attach is refused: it ends with no first bytes
  g.first.end(); await until(() => !!g.s._ladder && !g.s.pty, 500); g.ops.length = 0; g.press('R1');
  const stopped = await until(() => g.s._ladder && g.s._ladder.stopped, 4000);
  ok(stopped && g.told().length === 1 && g.told()[0][0] === 'permission-undelivered' && !g.card('T1').permission.resolved, 'the ladder stopped after its tries: the waiting answer is given up then', { stopped, told: g.told() });
  const later = g.press('R1');
  ok(later.ok === false && later.code === 'permission-unrouted' && /could not be reconnected/.test(later.words) && g.ops.filter((o) => o.op === 'edit' && o.fields.permission).length >= 2, 'a press after that is refused by name, its card drawn again', later.words);
  g.done();
}

console.log('— ⑦ the process ends while an answer waits —');
{
  const w = world(), deaf = deafAfterAsk(w);
  w.press('R1'); fs.rmSync(w.sock, { force: true }); deaf.end({ exitCode: 0 });
  const said = w.frames.filter((f) => f.type === 'error');
  ok(said.length === 1 && said[0].message === H.answerRefusalWords('parent-ended') && w.prog.got.length === 0, 'said as what it is, while the windows still listen: the conversation ended', said.map((f) => f.message));
  w.done();
}

console.log('— ⑧ a helper\'s question, answered from the helper\'s own window —');
{
  const w = world();
  w.first.say(callOf('CALL', 'Agent', { description: 'a helper', prompt: 'p' }), callOf('H1', 'Bash', { command: CMD }, { parent_tool_use_id: 'CALL' }), askOf('Rh', 'H1', { agent_id: 'ag1' }));
  w.first.say({ type: 'system', subtype: 'task_started', task_id: 'ag1', tool_use_id: 'CALL', task_type: 'local_agent', description: 'a helper' });
  const card = w.card('CALL'), ask = () => (card.helperAsks || []).find((a) => a.requestId === 'Rh');
  const listed = !!ask();
  w.on(bridge({ prog: w.prog })); w.ops.length = 0;
  const r = w.K.HA.answerFrame({ type: 'permission-response', sessionId: 'sub-CALL', requestId: 'Rh', approved: true }, { activeSessions: w.act, adapterRegistry, feedLive: N.feedLive });
  await until(() => w.told().length > 1, 2500);
  ok(listed && r.held === true && w.told().map((t) => t[1]).sort().join() === [w.id, 'sub-CALL'].sort().join(), 'the conversation\'s windows and the helper\'s are both told', { listed, r, told: w.told() });
  const edit = w.ops.filter((o) => o.op === 'edit' && o.fields.helperAsks).at(-1);
  ok(!!edit && ask().redrawn === 1 && !ask().resolved, 'its row is sent again and counted (`redrawn`): a page keeps a row whose state did not change', { redrawn: ask()?.redrawn });
  w.done();
  // 主开发 r15374 (c): lost while the conversation's cards are being rebuilt — and the question's record has left the ring by then, so the
  // rebuilt cards know nothing of it: the helper's own window still shows it, and only this edit brings its buttons back
  const behind = async (NN) => {
    const v = world(), call = callOf('CALL', 'Agent', { description: 'a helper', prompt: 'p' }), began = { type: 'system', subtype: 'task_started', task_id: 'ag1', tool_use_id: 'CALL', task_type: 'local_agent', description: 'a helper' };
    const view = N.createMessageManager('claude', 'sub-CALL'), own = []; v.s._subNormalizers.set('CALL', view);
    for (const r of [callOf('H1', 'Bash', { command: CMD }, { parent_tool_use_id: 'CALL' }), askOf('Rh', 'H1', { agent_id: 'ag1' })]) view.processLive(r);
    view.onOp((op) => { if (op.op === 'edit' && op.fields.permission) own.push(op.fields.permission.resolved || 'buttons'); });
    const rebuilt = NN.rebuildHistory(v.s, v.id, [call, began], { helperResults: [] }), at = NN.redrawAsk(v.s, 'Rh');
    await rebuilt; v.done();
    return { at, own: own.join() };
  };
  const bh = await behind(N), rb = await behind(require(M.write('src/normalizers.js', anchored(read('src/normalizers.js'), "else if (e.kind === 'ask-redraw') redrawInViews(session, mm, e.requestId);", "else if (e.kind === 'ask-redraw') applyAskRedraw(mm, e.requestId);", 'the parent alone'), 'the-parent-alone')));
  ok(bh.at === 0 && bh.own === 'buttons' && rb.own === '', 'told behind a rebuild, the helper\'s own window is told too; RED (the conversation\'s window alone): it is not', { bh, rb });
}

console.log('— ⑨ the hub\'s own allow under bypass, read in a restore\'s catch-up —');
const caught = (K, recs, meanwhile = () => { }) => {
  const w = world(K, { mode: 'bypassPermissions' }); w.prog.asks.add('R1');
  const b = w.on(bridge({ prog: w.prog }), { catchUp: { text: recs.map((r) => JSON.stringify(r) + '\n').join(''), drop: '' } });
  const lines = () => w.s._normalizer.messages.filter((m) => m.content?.[0]?.say === 'bypass-auto-allow').length;
  const at = { written: b.written.length, count: w.s._autoAllowed || 0, lines: lines(), waits: w.waits().join() };
  meanwhile(w); b.connect();
  const x = { at, got: w.prog.got.length, count: w.s._autoAllowed || 0, lines: lines(), waits: w.waits().join() }; w.done(); return x;
};
{
  const x = caught(REAL, [callOf('T1'), askOf('R1', 'T1')]);
  ok(x.at.written === 0 && x.at.count === 0 && x.at.lines === 0 && x.at.waits === '', 'its bridge has not connected: nothing written, nothing written down, no card yet', x.at);
  ok(x.got === 1 && x.count === 1 && x.lines === 1 && x.waits === '', 'at the connect it goes once, and is counted and drawn then', x);
  const back = caught(REAL, [callOf('T1'), askOf('R1', 'T1'), cancelOf('R1')]);
  ok(back.got === 0 && back.count === 0 && back.lines === 0 && back.waits === '', 'the program took the question back in that same text: no allow, no line, no card', back);
  const left = caught(REAL, [callOf('T1'), askOf('R1', 'T1')], (w) => { w.s._permissionMode = 'default'; });
  ok(left.got === 0 && left.count === 0 && left.waits === 'R1', 'the mode left bypass before it went: the question is asked', left);
  // 主开发 r15374 (d): a rebuild reads the question in the ring and draws its card while the hub's allow waits
  const drawn = (K) => {
    const w = world(K, { mode: 'bypassPermissions' }), b = w.on(bridge({ prog: w.prog })), q = askOf('R1', 'T1'); w.prog.asks.add('R1'); N.feedLive(w.s, callOf('T1'));
    const allowed = K.D.door(w.s, w.id, q, { feedLive: N.feedLive, serverSetting: () => true, log: { log() { }, warn() { } } });
    N.feedLive(w.s, q); const open = w.waits().join(), no = w.press('R1', false); b.connect();
    const x = { allowed, open, no: [no.ok, no.code, no.words], got: w.prog.got.map((f) => f.response.response.behavior).join(), stale: w.prog.stale.length, waits: w.waits().join() }; w.done(); return x;
  };
  const d = drawn(REAL), rd = drawn(copyOf('beside-it', { [DOOR]: [['  if (res && res.held) noteOnTheWay(session, data.requestId, !!data.approved);\n', '']] }));
  ok(d.allowed && d.open === 'R1' && d.no[0] === false && d.no[1] === 'permission-settled' && d.no[2] === H.answerRefusalWords('allowed') && d.got === 'allow' && d.waits === '', 'a Deny pressed on that card is refused as a second press is; the one allow goes and settles it', d);
  ok(rd.no[0] === true && rd.got === 'allow,deny' && rd.stale === 1, 'RED (the hub\'s allow stands in no map of answers on their way): the Deny is written beside it', rd);
}

console.log('— ⑩ a press that leaves bypass —');
/** the ws case of a mode press, by its own text */
const wsCase = (() => { const t = read('src/ws-handler.js'), a = t.indexOf("        case 'set-permission-mode': {"), b = t.indexOf('\n        }\n', a); if (a < 0 || b < 0) throw new Error('no set-permission-mode case'); return new Function('data', 'activeSessions', 'adapterRegistry', `switch (data.type) {\n${t.slice(a, b + 11)}\n}`); })();
const modeScene = (D, after = () => { }, { deaf = true } = {}) => {
  const w = world(REAL, { mode: 'bypassPermissions' }), b = deaf ? w.on(bridge({ prog: w.prog })) : w.first;
  const press = (mode) => { wsCase({ type: 'set-permission-mode', sessionId: w.id, mode }, w.act, adapterRegistry); return [...w.s._pendingModeReqs.keys()].at(-1); };
  const reply = (rid, good) => w.s.pty.say({ type: 'control_response', response: good ? { subtype: 'success', request_id: rid, response: {} } : { subtype: 'error', request_id: rid, error: 'the mode was refused' } });
  let k = 0;
  /** the next question, handed to the hub's door as the stream reader hands it → is a card open for it? */
  const asked = () => { const rid = `Q${++k}`, call = callOf('T' + rid), rec = askOf(rid, 'T' + rid); w.prog.asks.add(rid); N.feedLive(w.s, call); if (!D.door(w.s, w.id, rec, { feedLive: N.feedLive, serverSetting: () => true, log: { log() { }, warn() { } } })) N.feedLive(w.s, rec); return w.waits().includes(rid); };
  const x = after({ w, b, press, reply, asked }); w.done(); return x;
};
{
  const leave = ({ press, asked, w }) => { const before = asked(); press('default'); return { before, after: asked(), badge: w.s._permissionMode }; };
  const x = modeScene(REAL.D, leave);
  ok(x.before === false && x.after === true && x.badge === 'bypassPermissions', 'the bridge is deaf, no reply ever comes: the question after the press is ASKED, not allowed', x);
  const old = copyOf('mode-by-the-reply', { [BYPASS]: [[" || leavingBypass(session)) return null;", ') return null;']] });
  const rx = modeScene(old.D, leave);
  ok(rx.before === false && rx.after === false, 'RED (the release: the mode the program last named): the hub goes on allowing after the press', rx);
  const noBridge = modeScene(REAL.D, ({ w, press, asked }) => { w.s.pty = null; press('default'); w.s.pty = w.first; return asked(); });
  ok(noBridge === true, 'pressed while there is no bridge at all: noted the same');
  const refused = modeScene(REAL.D, ({ w, press, reply, asked }) => { const rid = press('plan'), during = asked(); reply(rid, false); return new Promise((res) => setImmediate(() => res({ during, after: asked(), mode: w.s._permissionMode, ack: w.frames.filter((f) => f.type === 'permission-mode-ack').map((f) => f.ok) }))); }, { deaf: false });
  const r = await refused;
  ok(r.during === true && r.after === false && r.mode === 'bypassPermissions' && r.ack.join() === 'false', 'the program refuses the change: its answer turns the badge back (the page\'s ack) and the allowing with it', r);
  const took = modeScene(REAL.D, ({ w, press, reply, asked }) => { reply(press('default'), true); return { asked: asked(), mode: w.s._permissionMode, left: w.s._pendingModeReqs.size }; }, { deaf: false });
  ok(took.asked === true && took.mode === 'default' && took.left === 0, 'it takes the change: asked by its mode from there on', took);
  const back = ({ w, press, reply, asked }) => { press('default'); const rid = press('bypassPermissions'), meanwhile = asked(); reply(rid, true); return { meanwhile, after: asked(), left: w.s._pendingModeReqs.size }; };
  const lost = modeScene(REAL.D, back, { deaf: false });
  ok(lost.meanwhile === false && lost.after === false && lost.left === 0, 'a press that was never answered, then bypass chosen again and answered: allowed as before — the lost press holds nothing off', lost);
  ok(read(STREAM).split('for (const rid of [...session._pendingModeReqs.keys()]) { session._pendingModeReqs.delete(rid); if (rid === msg.response.request_id) break; }').length === 2, 'the reader takes the presses before an answered one off with it');
}

console.log('— ⑪ the takeover\'s own deny —');
/** the person takes the browser while a page command of the agent waits for a yes, its bridge deaf; then the bridge connects (`goes`), or none
 *  does and the person says No on the card that opened again */
const HANDBACK = 'src/server/browser-handback.js', KEY = 'bk-0123abcd', CLICK = 'vibespace-browser click @e1';
const sweepScene = async (BR, goes) => {
  const w = world(), marks = [], log = []; w.s._browserKey = KEY; w.prog.asks.add('R1');
  w.first.say(callOf('T1', 'Bash', { command: CLICK }), askOf('R1', 'T1', { input: { command: CLICK } })); w.on(bridge({ prog: w.prog }));
  const approvals = { pending: N.pendingPermissions, pendingHelpers: N.pendingHelperApprovals, note: (s, rid, by) => { marks.push(rid); return N.notePermissionStale(s, rid, by); },
    answer: (sessionId, _, data, wentLater) => w.K.HA.answerFrame({ ...data, sessionId }, { activeSessions: w.act, adapterRegistry, feedLive: N.feedLive }, { serverDeny: true, wentLater }) };
  const keeper = { onInput: () => () => { }, onConfirmation: () => () => { }, setFor: () => ({ attachments: [] }), profile: (id) => ({ id, label: 'Work' }) };
  const out = BR.create({ keeper, activeSessions: w.act, approvals, deliver: { deliverToConversation: async () => ({ ok: true }) }, log: { log: (l) => log.push(l), warn() { } } })
    .sweepStale({ kind: 'takeover', browserKey: KEY, profileId: null, sessionId: w.id, state: {} }, 'takeover');
  const p = () => w.card('T1').permission, by = () => (p().staleBy ? p().staleBy.code : null);
  const x = { out: [out.waiting, out.stale.length, out.why], at: [p().resolved || 'open', by(), marks.length], line: log.join() };
  if (goes) w.s.pty.connect();
  else {
    await until(() => H.isWaiting(w.K.HA.settledState(w.s, 'R1')), 2500);   // given up: the question waits again
    x.lost = [p().resolved || 'open', by(), marks.length, w.told().length];
    x.no = w.press('R1', false).ok; w.s.pty.connect();
  }
  Object.assign(x, { end: [p().resolved || 'open', by(), marks.length], got: w.prog.got.map((f) => f.response.response.behavior + (/browser_paused/.test(f.response.response.message || '') ? ' paused' : '')).join() });
  w.done(); return x;
};
{
  const BR = require(path.join(REPO, HANDBACK)), went = await sweepScene(BR, true);
  ok(went.out.join() === '1,0,' && went.at.join() === 'open,,0' && /0 pending browser approval\(s\) answered stale \(browser_paused\), 1 waiting for a connection to the conversation, 0 left alone/.test(went.line), 'while it waits its card stands open without the mark, and the journal says that it waits', went);
  ok(went.end.join() === 'denied,browser_paused,1' && went.got === 'deny paused', 'it went at the connect: the program reads the deny, and its card says «browser paused»', went);
  const lost = await sweepScene(BR, false);
  ok(lost.lost.join() === 'open,,0,0' && lost.no === true && lost.end.join() === 'denied,,0' && lost.got === 'deny', 'lost: its card opens again with no mark and nobody is told of a press; the person\'s own Deny reads as a Deny', lost);
  const early = await sweepScene(require(M.write(HANDBACK, anchored(read(HANDBACK), '      if (r && r.ok && r.held) out.waiting++;', '      if (false) out.waiting++;', 'marked at the press'), 'marked-at-the-press')), false);
  ok(early.at.join() === 'open,browser_paused,1' && early.end.join() === 'denied,browser_paused,1', 'RED (marked while it waits): the person\'s own Deny reads as «browser paused»', early);
}

console.log('— ⑫ the wiring and the words —');
{
  const hub = read('server.js'), ui = read('src/server/user-input.js');
  ok(hub.split('road: { activeSessions, reattachLocalPty, ptyQuietSince }, broadcast: broadcastToSession,').length === 2, 'server.js hands the road and the conversation\'s windows to the asks');
  ok(/watchStdin\(\{ activeSessions, sessionId, session, ptyQuietSince, heal: \(why\) => reattachLocalPty\(sessionId, session, why\) \}\);/.test(ui) && !/_stdinAckReceived/.test(ui), 'the typed message calls the same detector and has none of its own');
  const words = H.answerRefusalWords('undelivered');
  ok(['zh', 'ja'].every((l) => read(`src/lib/i18n-${l}.js`).includes(`\n  ${JSON.stringify(words)}: "`)), 'the new sentence is in zh and ja', words);
  ok(/const answerWords = msg\.settled && answerRefusalWords\(msg\.settled\) === msg\.message \? answerRefusalWords\(msg\.settled, t\) : null;/.test(read('src/lib/chat-view.js')), 'the page says a refused answer in the person\'s language');
}
console.log = say.log; console.warn = say.warn;
report();
