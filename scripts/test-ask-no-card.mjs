#!/usr/bin/env node
// A HELPER'S QUESTION STANDS WITHOUT ITS CARD (row B-54e3, unit 6 of the history window). The history window will let the oldest
// cards of a long conversation go; until now a helper's question lived ON the card of the call that started the helper, and one that
// found no such card waited out of sight: not in the waiting list, no chip, no For-you item, and a reply for it judged «unknown».
// Every scene drives the REAL parts — the normalizer, the live gate, the rebuild, src/server/helper-asks.js on a real For-you store
// and the real claude adapter — over made-up records of the measured shape (scripts/fixtures/helper-ask-2.1.281 holds the original).
//   ① listed, on the chip and in For you with no card at all; answered once; adopted by a late card exactly once
//   ② answered before its card came: the card comes to an answered question; a second reply says settled
//   ③ THE ANSWER ON ITS WAY WHEN THE CARD COMES: the press during a rebuild, its echo held behind it, the card not drawn yet or drawn already
//   ④ A RESTART BETWEEN THE QUESTION AND THE REPLY: listed, its minute not begun again, one For-you item over restart and adoption
//   ⑤ a live question before the history is read says nothing of the older ones
//   ⑥ answered before the restart: the wrapper's ring holds the question and our answer behind it — settled; an answer lost on its way: it waits again
//   ⑦ ONE RECORD IS ONE QUESTION: read twice, one; a request id begun again for another call, another one
//   ⑧ what became of request X after its card has gone — a main question too, and asked from the helper's own window; one nobody here ever saw is still written
//   ⑨ a helper that ended with no card here waits for nobody, by the order of the stream, whichever record says so; one woken again does
//   ⑩ bypass answered it: read again it waits for nobody
//   ⑪ a question that names its own call is adopted by that call; that helper's view is handed it
//   ⑫ questions of the same words, one adopted meanwhile: the one still waiting keeps an item, one item each, none before its minute
//   ⑬ the bounds: a settled question makes room before a waiting one, one let go while it waited is in the journal; the kept ends are the newest hundred
//   ⑭ a helper's own helper: its window, opened after the question, shows the buttons and hears of the answer and of a withdrawal
//   ⑮ the press on the chip or the For-you item: it opens in a box of its own with its buttons, never on another question's card
//   ⑯ A CONVERSATION BORN IN THIS HUB, its history never read again: answered, its item closes and its clock goes; after a restart, before
//      the read, a live question withdrawn closes while the older one stands, and an answer to that one closes it at once
//   ⑰ the person takes the browser over: a helper's browser command that waits with no card is answered «paused», as one on a card
//   ⑱ the For-you item holds the request itself, whole, as the page draws it; past the limit it says the cut
// RED CONTROLS: each scene is run again over a copy of the product with ONE edit, and the leg it holds must read otherwise there.
// PURE of processes: no child, no network, no real CLI; the time is a parameter, never waited for.
import { scratch, anchored } from './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const TODOS = 'src/user-todos.js', { UserTodoManager } = require(path.join(REPO, TODOS));
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
const { askingNow } = require(path.join(REPO, 'src/shown-clock.js'));
const BROWSER = require(path.join(REPO, 'src/server/browser-handback.js'));

// ── the product, and copies of it ──
const HELPER = 'src/helper-ask.js', MANAGER = 'src/message-manager.js', GATE = 'src/normalizers.js', DOOR = 'src/server/helper-asks.js';
const REAL = { H: require(path.join(REPO, HELPER)), MM: require(path.join(REPO, MANAGER)).MessageManager, N: require(path.join(REPO, GATE)), HA: require(path.join(REPO, DOOR)) };
const M = mutantCopies('ask-no-card', REPO);
/** the four files as ONE closed world of copies (each asks for the copy of the other), `edit` = {file: [[anchor, to], …]} */
function copyOf(tag, edit) {
  const text = (rel) => (edit[rel] || []).reduce((s, [from, to]) => anchored(s, from, to, `${tag} (${rel})`), read(rel));
  const at = (p) => `require(${JSON.stringify(p)})`;
  const h = M.write(HELPER, text(HELPER), tag, { same: true });
  const mm = M.write(MANAGER, anchored(text(MANAGER), "require('./helper-ask.js')", at(h), tag), tag);
  const n = M.write(GATE, anchored(anchored(text(GATE), "require('./message-manager')", at(mm), tag), "require('./helper-ask.js')", at(h), tag), tag);
  const ha = M.write(DOOR, anchored(anchored(text(DOOR), "require('../helper-ask.js')", at(h), tag), "require('../normalizers')", at(n), tag), tag);
  const N = require(n), MM = require(mm).MessageManager;
  N.NORMALIZERS.claude = MM;   // a rebuild makes its manager from the harness's own row, which names the tree's file: in this copy, the copy
  return { H: require(h), MM, N, HA: require(ha), P: pageOf(text) };
}

// ── the page: its two methods by their own text (its files are modules over a document), over a stand-in page ──
const VIEW = 'src/lib/chat-view.js', DRAW = 'src/lib/chat-renderers.js';
const PRESS_NAMES = ['t', 'showToast', 'setTimeout', 'createModalShell', 'pressVerdict', 'document', 'performance'];
const ROW_NAMES = ['document', 't', 'escHtml', 'UI_ICONS', 'requestPre', 'permissionClassOf', 'helperLabelOf', 'askState', 'isWaiting', 'askTarget', 'askSubject', 'helperAskHead', 'helperAskSettledWords', 'revealHidden'];
/** one method of a page class → (its names' values) => { [name]: the method } */
function methodOf(src, head, names = PRESS_NAMES) {
  const a = src.indexOf(`\n  ${head}`), b = a < 0 ? -1 : src.indexOf('\n  }\n', a);
  if (a < 0 || b < 0) throw new Error(`no method «${head}» in the page's source`);
  return new Function(...names, `return ({${src.slice(a, b + 5)}});`);
}
const pageOf = (text) => ({ jump: methodOf(text(VIEW), 'async jumpToPendingAsk('), find: methodOf(text(VIEW), '_askElement(', ['window']), box: methodOf(text(DRAW), 'openHeldAsk('), rows: methodOf(text(DRAW), 'renderHelperAsks(', ROW_NAMES) });
REAL.P = pageOf(read);
const { pressVerdict } = await import(pathToFileURL(path.join(REPO, 'src/lib/press-arm.js')).href);
const { saidLine, itemDetailLinesOf } = await import(pathToFileURL(path.join(REPO, 'src/lib/user-todos-layout.js')).href);
/** a For-you item's detail as the page draws it (its lines through the page's own reader, in English) */
const drawnDetail = (i) => itemDetailLinesOf(i, (l) => saidLine(l, (s, x) => String(s).replace(/\{(\w+)\}/g, (_, k) => (x && x[k] != null ? x[k] : '?')))).join('\n');
/** a page that shows conversation `w`: what it was told, what the press landed on, its boxes, its sentences */
function page(K, w) {
  const p = { clock: 0, boxes: [], landed: [], toasts: [], hears: [] };
  const node = () => ({ append() { }, addEventListener(_, fn) { this.click = fn; } });
  const shell = (opts) => {
    for (const b of p.boxes) b.overlay.isConnected = false;   // one id, one box: the older one is taken off the page (its onClose never runs)
    const b = { title: opts.title, kind: opts.kind, overlay: { isConnected: true }, body: node(), close() { if (b.overlay.isConnected) { b.overlay.isConnected = false; opts.onClose(); } } };
    p.boxes.push(b); return b;
  };
  const names = [(s) => s, (s) => { p.toasts.push(s); }, (fn, ms) => { if (!ms) fn(); }, shell, pressVerdict, { createElement: node }, { now: () => p.clock }];
  const el = (name) => ({ offsetWidth: 0, closest: () => null, classList: { remove() { }, add() { p.landed.push(name); } } });
  p.view = { ...K.P.jump(...names), _floorAt: () => 0, _pendingAsks: [], _askElement: (a) => (a && a.msgId && !a.lost ? el(a.requestId) : null), _setPinned() { }, _scrollElStable() { },
    _messageList: { querySelector: () => el('the first one on screen'), querySelectorAll: () => [] },
    _renderers: { ...K.P.box(...names), sessionId: w.id, ws: { onGlobal(h) { p.hears.push(h); return () => { p.hears = p.hears.filter((x) => x !== h); }; } }, renderHelperAsks(_, msg) { p.boxes.at(-1).ask = msg.helperAsks[0]; } } };
  p.tell = (sessionId = w.id) => { if (sessionId === w.id) p.view._pendingAsks = JSON.parse(JSON.stringify(waiting(w))); for (const h of [...p.hears]) h({ type: 'msg', sessionId }); };   // over the wire: never the hub's own objects
  /** the call's card stands on this page and the page's own finder looks at it: with a row for the question, or with none */
  p.hear = (m) => { for (const h of [...p.hears]) h({ sessionId: w.id, ...m }); };
  p.stands = (row) => { const c = { ...el('the card'), isConnected: true, querySelector: () => (row ? el('its row') : null) }; Object.assign(p.view, K.P.find({}), { _elements: new Map(), _messageList: { querySelector: () => c, querySelectorAll: () => [] } }); };
  p.open = () => p.boxes.filter((b) => b.overlay.isConnected).length;
  p.click = (cls) => { let kept = true; p.boxes.at(-1).body.click({ target: { closest: () => ({ classList: { contains: (c) => c === cls } }) }, stopPropagation() { kept = false; } }); return kept; };
  return p;
}

/** a helper's card on a page, its questions drawn on it again and again → the calls its permission buttons were drawn for, in order */
function drawnFor(K, ...lists) {
  const node = () => { const n = { children: [], dataset: {}, classList: { toggle() { } }, append(...x) { n.children.push(...x); }, appendChild(x) { n.children.push(x); }, querySelector: () => null }; return n; };
  let box = null; const drawn = [], card = { ...node(), querySelector: (q) => (q.endsWith('asks') ? box : null), prepend(b) { box = b; } };
  const H = K.H, own = K.P.rows({ createElement: node, createTextNode: node }, (s) => s, (s) => s, {}, node, () => '', H.helperLabelOf, H.askState, H.isWaiting, H.askTarget, H.askSubject, H.helperAskHead, H.helperAskSettledWords, H.revealHidden);
  own.renderPermissionOverlay = (_, msg) => { drawn.push(msg.permission.toolUseId); };
  for (const helperAsks of lists) own.renderHelperAsks({ querySelector: () => card }, { helperAsks });
  return drawn;
}

// ── the world: one For-you store, conversations, what their agents' stdin got ──
const dataDir = scratch('ask-no-card-todos');
fs.rmSync(dataDir, { recursive: true, force: true }); fs.mkdirSync(dataDir, { recursive: true });
process.on('exit', () => { try { fs.rmSync(dataDir, { recursive: true, force: true }); } catch { } });
const storeOf = (Store, dir) => { fs.mkdirSync(dir, { recursive: true }); return new Store({ dataDir: dir, onChange: () => { }, expirySweepMs: 0 }); };
let todos = storeOf(UserTodoManager, dataDir);
const adapterRegistry = { get: () => new ClaudeCodeAdapter() };
const MIN = 60 * 1000;
let seq = 0;

/** a conversation of `K`'s product; `from` = the one it was before the hub's restart (its saved map, its task records, its records) */
function world(K, from = null) {
  const id = from ? from.id : `conv-${++seq}`;
  const w = from ? { ...from, ops: [], deaf: false } : { K, id, written: [], ops: [], log: [], saves: 0, saved: null, deaf: false, act: new Map() };
  w.s = { _normalizer: new K.MM(id), _subNormalizers: new Map(), _taskRecords: from ? from.s._taskRecords : {}, _webuiId: id, name: 'a conversation', backend: 'claude', mode: 'chat', buffer: '',
    pty: { write: (x) => { const f = JSON.parse(x); w.written.push(f); if (!w.deaf) w.log.push(f); } },   // the wrapper keeps every answer it is handed in its ring (data/bin/chat-wrapper.js); `deaf` = a dead bridge: it never got it
    _helperAskedAt: from && from.saved ? JSON.parse(JSON.stringify(from.saved)) : null };
  w.s._normalizer.onOp((op) => w.ops.push(op));
  w.act = new Map([[id, w.s]]);
  K.HA.install({ userTodos: todos, sessionKeyFor: (s, i) => `claude:${i}`, activeSessions: w.act, log: { log() { }, warn(m) { console.error('    warn:', m); } },
    persistAskedAt: (s, map) => { w.saves++; w.saved = JSON.parse(JSON.stringify(map)); } });
  worlds.push(w);
  return w;
}
const worlds = [];
/** the live road: the stdout consumer keeps the task records, every record goes through the live gate and is in the wrapper's ring */
function feed(w, ...recs) {
  for (const r of recs) {
    if (r.type === 'system' && /^task_(started|notification)$/.test(r.subtype)) {
      const t = (w.s._taskRecords[r.tool_use_id] = w.s._taskRecords[r.tool_use_id] || {});
      t[r.subtype.slice(5)] = r; t.at = Date.now();
    }
    w.log.push(r);
    w.K.N.feedLive(w.s, r);
  }
}
/** the ring as a rebuild reads it: the agent's own records and, behind the questions, the answers the wrapper was handed */
const history = (w) => [...w.log];
/** the hub starts again: a new session object of the same conversation, its history read by the real rebuild */
async function restart(w, { during = null, records = history(w) } = {}) {
  const w2 = world(w.K, w);
  const done = w.K.N.rebuildHistory(w2.s, w2.id, records, { helperResults: [] });
  if (during) during(w2);
  await done;
  return w2;
}
const press = (w, rid, more = {}) => w.K.HA.answerFrame({ type: 'permission-response', sessionId: w.id, requestId: rid, approved: true, toolInput: { url: 'https://example.com/a' }, ...more }, { activeSessions: w.act, adapterRegistry, feedLive: w.K.N.feedLive });
const said = (r) => (r.ok ? 'written' : r.code);
const framesOf = (w, rid) => w.written.filter((f) => f.type === 'control_response' && f.response.request_id === rid).length;
const waiting = (w) => w.s._normalizer.pendingAsks();
const items = (w) => (todos.forSession(`claude:${w.id}`) || []).filter((i) => i.status === 'open' && i.action && i.action.type === 'helper-ask');
const itemOf = (w, rid) => items(w).filter((i) => i.action.requestId === rid);
const cardOf = (w, call = 'toolu_call_one') => w.s._normalizer.messages.find((m) => m.toolCallId === call) || null;
const later = (w, ms) => w.K.HA.sync(w.s, Date.now() + ms);

// ── the records ──
const uuid = (n) => `5a000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
let un = 0;
const use = (id, name, input, parent = null) => ({ type: 'assistant', uuid: uuid(++un), session_id: 'conv', ...(parent ? { parent_tool_use_id: parent } : {}), message: { id: `msg_${id}`, type: 'message', role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'tool_use', id, name, input }] } });
const CALL = 'toolu_call_one', HELPER_ONE = 'a5a0000000000001';
const callRec = (id = CALL, words = 'Read the page') => use(id, 'Agent', { description: words, subagent_type: 'general-purpose', run_in_background: true, prompt: 'read it' });
const started = (id = CALL, task = HELPER_ONE, words = 'Read the page') => ({ type: 'system', subtype: 'task_started', task_id: task, tool_use_id: id, description: words, subagent_type: 'general-purpose', is_backgrounded: true, task_type: 'local_agent', uuid: uuid(++un), session_id: 'conv' });
const ended = (id = CALL, task = HELPER_ONE, status = 'completed') => ({ type: 'system', subtype: 'task_notification', task_id: task, tool_use_id: id, status, summary: 'done', uuid: uuid(++un), session_id: 'conv' });
const answer = (rid, behavior = 'allow') => ({ type: 'control_response', response: { subtype: 'success', request_id: rid, response: { behavior, updatedInput: {} } } });
const ask = (rid, { agent = HELPER_ONE, call = `toolu_${rid}`, url = 'https://example.com/a', names = null } = {}) => ({ type: 'control_request', request_id: rid, ...(names ? { parent_tool_use_id: names } : {}),
  request: { subtype: 'can_use_tool', tool_name: 'WebFetch', input: { url, prompt: 'the title' }, description: url, permission_suggestions: [{ type: 'addRules', destination: 'localSettings', rules: [{ toolName: 'WebFetch', ruleContent: 'domain:example.com' }], behavior: 'allow' }], tool_use_id: call, ...(agent ? { agent_id: agent } : {}) } });
const bash = (rid, command, agent = HELPER_ONE) => ({ type: 'control_request', request_id: rid, request: { subtype: 'can_use_tool', tool_name: 'Bash', input: { command }, tool_use_id: `toolu_${rid}`, agent_id: agent } });

// ═══ THE SCENES — each answers its facts, the same for the product and for a copy ═══
const SCENES = {
  one(K) {
    const w = world(K), o = {};
    feed(w, ask('req-one'));
    const p = waiting(w), chip = K.H.waitingChip(p, (s, x) => s.replace(/\{(\w+)\}/g, (_, k) => (x && x[k] != null ? x[k] : '?')));
    const level = () => w.ops.filter((x) => x.op === 'meta' && x.subtype === 'pending-asks');
    o.listed = p.map((a) => [a.kind, a.requestId, a.msgId, a.msgIndex, a.toolName, a.target]);
    o.told = level().map((x) => x.data.asks.length);
    o.chip = [chip.clickable, chip.title];
    o.asking = askingNow(w.s);
    later(w, 30 * 1000); o.early = items(w).length;
    later(w, MIN + 1000);
    o.item = items(w).map((i) => [i.text, i.action.requestId]);
    feed(w, callRec(), started());
    o.card = (cardOf(w).helperAsks || []).map((a) => [a.requestId, a.resolved]);
    o.listedOnCard = waiting(w).map((a) => [a.requestId, a.msgId === cardOf(w).id, a.label]);
    o.toldAgain = level().length;
    o.edits = w.ops.filter((x) => x.op === 'edit' && x.fields.helperAsks).length;
    feed(w, started());   // the helper is started again (a message to it): no second adoption
    later(w, 2 * MIN);
    o.cardAfter = cardOf(w).helperAsks.length; o.items = items(w).length;
    o.first = said(press(w, 'req-one')); o.second = said(press(w, 'req-one'));
    o.frames = framesOf(w, 'req-one'); o.end = [waiting(w).length, items(w).length, cardOf(w).helperAsks[0].resolved];
    return o;
  },
  two(K) {
    const w = world(K), o = {};
    feed(w, ask('req-two'));
    later(w, MIN + 1000);
    o.filed = items(w).length;
    o.first = said(press(w, 'req-two', { approved: false })); o.gone = [waiting(w).length, items(w).length];
    o.second = said(press(w, 'req-two'));
    feed(w, callRec(), started());
    o.card = (cardOf(w).helperAsks || []).map((a) => [a.requestId, a.resolved]);
    o.third = said(press(w, 'req-two')); o.frames = framesOf(w, 'req-two'); o.end = [waiting(w).length, items(w).length];
    return o;
  },
  /** the press lands while the rebuild runs: its echo waits behind the history, in which the card stands */
  async three(K) {
    const w = world(K), o = {};
    feed(w, ask('req-three'));
    later(w, MIN + 1000);
    feed(w, callRec(), started());
    const w2 = await restart(w, { during: (x) => {
      o.held = Array.isArray(x.s._rebuildQueue);
      o.first = said(press(x, 'req-three')); o.queued = (x.s._rebuildQueue || []).length;
      o.second = said(press(x, 'req-three'));
    } });
    o.card = (cardOf(w2).helperAsks || []).map((a) => [a.requestId, a.resolved]);
    o.end = [waiting(w2).length, items(w2).length]; o.third = said(press(w2, 'req-three')); o.frames = framesOf(w2, 'req-three');
    // the same press when the card is drawn already and still waits, its echo behind the rebuild; a sync in between takes nothing back
    const v = world(K); feed(v, callRec(), started(), ask('req-drawn')); v.s._rebuildQueue = [];
    const pressed = [said(press(v, 'req-drawn'))]; later(v, 0); pressed.push(said(press(v, 'req-drawn')), waiting(v).length);
    const echo = v.s._rebuildQueue; v.s._rebuildQueue = null; for (const e of echo) K.N.feedLive(v.s, e.msg);
    o.drawn = [...pressed, framesOf(v, 'req-drawn'), waiting(v).length];
    return o;
  },
  async four(K) {
    const w = world(K), o = {};
    feed(w, ask('req-four'));
    const at = waiting(w)[0].at;
    o.saved = Object.entries(w.saved || {}).map(([k, v]) => [k, v === at]);
    // its minute began 45 s ago
    w.saved = { 'req-four': at - 45 * 1000 };
    const w2 = await restart(w);
    o.listed = waiting(w2).map((a) => [a.requestId, a.msgId, a.at === at - 45 * 1000]);
    later(w2, 10 * 1000); o.early = items(w2).length;
    later(w2, 16 * 1000); o.item = items(w2).map((i) => i.action.requestId);
    // the hub starts once more, and this time the card is there: the same request, now with its helper's name
    feed(w2, callRec(), started());
    const w3 = await restart(w2);
    later(w3, 2 * MIN);
    o.oneItem = items(w3).map((i) => i.action.requestId);
    o.first = said(press(w3, 'req-four')); o.second = said(press(w3, 'req-four')); o.frames = framesOf(w3, 'req-four');
    o.end = [waiting(w3).length, items(w3).length];
    return o;
  },
  async five(K) {
    const w = world(K), o = {};
    feed(w, ask('req-older', { url: 'https://example.com/c' }), ask('req-old'));
    later(w, MIN + 1000);
    o.filed = itemOf(w, 'req-old').length;   // the one item of the two (the same words) points at the newest
    const old = w.saved['req-old'];
    // the hub is back, nobody has opened the conversation: its history is not read, and another helper asks now
    const w2 = world(K, w);
    feed(w2, ask('req-new', { agent: 'a5a0000000000002', url: 'https://example.com/b' }));
    o.stands = itemOf(w2, 'req-old').length; o.clock = [w2.saved['req-old'] === old, Number.isFinite(w2.saved['req-new'])];
    o.twice = [said(press(w2, 'req-older')), said(press(w2, 'req-older'))]; o.frames = framesOf(w2, 'req-older');   // an open page answers one of the unread
    await K.N.rebuildHistory(w2.s, w2.id, history(w2), { helperResults: [] });
    o.both = waiting(w2).map((a) => a.requestId).sort(); o.kept = [itemOf(w2, 'req-old').length, w2.saved['req-old'] === old];
    return o;
  },
  async six(K) {
    const w = world(K), o = {};
    feed(w, ask('req-six'), ask('req-lost', { url: 'https://example.com/b' }));
    o.first = said(press(w, 'req-six'));
    w.deaf = true; o.lost = said(press(w, 'req-lost'));   // written to a dead bridge: the wrapper, and so the agent, never got it
    o.saved = Object.keys(w.saved || {});
    const w2 = await restart(w);
    later(w2, 2 * MIN);
    o.listed = waiting(w2).map((a) => a.requestId); o.items = items(w2).map((i) => i.action.requestId);
    o.second = said(press(w2, 'req-six')); o.view = said(w2.K.HA.answerFrame({ type: 'permission-response', sessionId: `sub-${CALL}`, requestId: 'req-six', approved: true, toolInput: {} }, { activeSessions: w2.act, adapterRegistry, feedLive: K.N.feedLive }));
    o.again = said(press(w2, 'req-lost')); o.frames = [framesOf(w2, 'req-six'), framesOf(w2, 'req-lost')];
    const w3 = await restart(w2); o.end = [waiting(w3).length, said(press(w3, 'req-lost'))];
    return o;
  },
  seven(K) {
    const w = world(K), o = {};
    const q = ask('req-seven');
    feed(w, q, JSON.parse(JSON.stringify(q)));
    o.heldOnce = waiting(w).length;
    feed(w, ask('req-seven', { call: 'toolu_another', url: 'https://example.com/b' }));   // the id begun again for another call
    o.newest = waiting(w).map((a) => [a.requestId, a.toolUseId, a.target]);
    o.told = w.ops.filter((x) => x.op === 'meta' && x.subtype === 'pending-asks').map((x) => x.data.asks.map((a) => a.toolUseId).join());   // …and the page is told of the other call
    feed(w, callRec(), started());
    const twin = ask('req-seven', { call: 'toolu_another', url: 'https://example.com/b' });
    feed(w, twin);
    o.cardOnce = (cardOf(w).helperAsks || []).map((a) => a.toolUseId);
    o.first = said(press(w, 'req-seven')); feed(w, twin);
    o.settledStays = [waiting(w).length, cardOf(w).helperAsks.length];
    feed(w, ask('req-seven', { call: 'toolu_third', url: 'https://example.com/c' }));
    o.third = waiting(w).map((a) => a.toolUseId); o.answerable = said(press(w, 'req-seven')); o.frames = framesOf(w, 'req-seven');
    // on the page: the row of a request id begun again is drawn anew, for its own call; one unchanged keeps its row
    const row = { requestId: 'req-r', toolName: 'WebFetch', input: { url: 'https://example.com/a' }, toolUseId: 'toolu_a', resolved: null };
    o.rows = drawnFor(K, [row], [{ ...row }], [{ ...row, toolUseId: 'toolu_b' }]);
    o.drawnAgain = drawnFor(K, [row], [{ ...row, redrawn: 1 }], [{ ...row, redrawn: 1 }]);   // its answer was not taken: the hub sends the ask as it stands, counted
    return o;
  },
  eight(K) {
    const w = world(K), o = {};
    feed(w, use('toolu_main', 'WebFetch', { url: 'https://example.com/a', prompt: 'the title' }), ask('req-main', { agent: null, call: 'toolu_main' }), callRec(), started(), ask('req-help'));
    // BY HAND, and it stays so: the step that lets a list's oldest cards go (src/server/history-floor.js) refuses a card whose question still waits, which is
    // this very scene. What is held here is the answer's own road, whatever took the card away
    const gone = (call) => {   // out of the list, the positions kept
      const mm = w.s._normalizer, i = mm.messages.findIndex((m) => m.toolCallId === call), m = mm.messages[i];
      mm.messages.splice(i, 1); mm.messageIndex.delete(m.id); mm._headCut++;
    };
    o.asked = waiting(w).map((a) => a.kind).sort();
    o.first = [said(press(w, 'req-main')), said(press(w, 'req-help'))];
    gone('toolu_main'); gone(CALL);
    o.cards = [cardOf(w, 'toolu_main'), cardOf(w)];
    o.second = [said(press(w, 'req-main')), said(press(w, 'req-help'))]; o.frames = [framesOf(w, 'req-main'), framesOf(w, 'req-help')];
    o.unknown = said(press(w, 'req-nobody-saw')); o.unknownAgain = said(press(w, 'req-nobody-saw'));
    o.view = ['req-help', 'req-main'].map((rid) => said(press(w, rid, { sessionId: `sub-${CALL}` })));   // the helper's window, open since before, answers late; a main question is not that window's
    return o;
  },
  async nine(K) {
    const o = {};
    const scene = (end, q = ask('req-nine')) => { const w = world(K); feed(w, q); later(w, MIN + 1000); const had = items(w).length; feed(w, ...[end].flat()); return [had, waiting(w).length, items(w).length, said(press(w, 'req-nine')), framesOf(w, 'req-nine')]; };
    o.notified = scene(ended());
    o.updated = scene({ type: 'system', subtype: 'task_updated', task_id: HELPER_ONE, patch: { status: 'killed' }, uuid: uuid(++un), session_id: 'conv' });
    o.goesOn = scene({ type: 'system', subtype: 'task_updated', task_id: HELPER_ONE, patch: { description: 'another line' }, uuid: uuid(++un), session_id: 'conv' });
    // the transcript's own record of an end; an end that names the call alone, in either record; a word that it runs takes no end back
    const told = (id, of) => ({ type: 'queue-operation', operation: 'enqueue', content: `<task-notification>\n<${of}>${id}</${of}>\n<status>completed</status>\n</task-notification>` });
    const byCall = () => ask('req-nine', { agent: null, names: CALL }), moved = (status) => ({ type: 'system', subtype: 'task_updated', task_id: HELPER_ONE, patch: { status }, uuid: uuid(++un), session_id: 'conv' });
    o.transcript = scene(told(HELPER_ONE, 'task-id'));
    o.byCall = [scene({ ...ended(), task_id: undefined }, byCall()), scene(told(CALL, 'tool-use-id'), byCall())];
    o.runs = [scene([moved('killed'), moved('running')]), scene(moved('running'))];
    // it ended while the hub was away: its end stands behind the question in the ring, and nowhere else
    const z = world(K); feed(z, ask('req-down')); z.log.push(ended()); const z2 = await restart(z); o.down = [waiting(z2).length, said(press(z2, 'req-down'))];
    // woken again: the end of its earlier run is among the task records kept beside the session, stamped with its newest record's time
    const w = world(K);
    feed(w, ended()); feed(w, ask('req-woken')); w.s._taskRecords[CALL].at += 1000;   // …it worked on after the question
    o.woken = waiting(w).map((a) => a.requestId);
    const w2 = await restart(w); o.wokenAfter = waiting(w2).map((a) => a.requestId); o.press = said(press(w2, 'req-woken'));
    return o;
  },
  async ten(K) {
    const w = world(K), o = {};
    const auto = (rid, agent) => ({ type: 'system', subtype: 'vs_auto_allow', request_id: rid, tool: 'WebFetch', head: 'https://example.com/a', reason_type: 'rule', reason: 'a rule', tool_use_id: `toolu_${rid}`, ...(agent ? { agent_id: agent } : {}) });
    // live, bypass answers and the question reaches no card: it stands in the ring, our answer and the quiet line behind it
    w.log.push(use('toolu_req-main-auto', 'WebFetch', { url: 'https://example.com/a', prompt: 'x' }), ask('req-main-auto', { agent: null }), answer('req-main-auto'), auto('req-main-auto', null), ask('req-auto'), answer('req-auto'), auto('req-auto', HELPER_ONE), ask('req-real', { agent: 'a5a0000000000002' }));
    const w2 = await restart(w);
    later(w2, 2 * MIN);
    o.listed = waiting(w2).map((a) => a.requestId); o.items = items(w2).map((i) => i.action.requestId); o.asking = askingNow(w2.s);
    return o;
  },
  eleven(K) {
    const w = world(K), o = {};
    feed(w, ask('req-named', { agent: null, names: CALL }), ask('req-both', { agent: 'a5a0000000000009', names: CALL, url: 'https://example.com/b' }));
    o.listed = waiting(w).map((a) => a.requestId);
    const view = new K.MM(`sub-${CALL}`);
    view.processLive(use('toolu_req-named', 'WebFetch', { url: 'https://example.com/a', prompt: 'the title' }));
    o.seeded = K.N.seedHelperView(w.s, CALL, view);
    o.button = view.messages.filter((m) => m.permission && !m.permission.resolved).map((m) => m.permission.requestId);
    feed(w, callRec());   // the call's card, and no word yet of which helper runs under it
    o.card = (cardOf(w).helperAsks || []).map((a) => a.requestId);
    o.places = waiting(w).map((a) => a.msgId === cardOf(w).id);
    return o;
  },
  twelve(K) {
    const w = world(K), o = {};
    feed(w, ask('req-a'), ask('req-b', { agent: 'a5a0000000000011' }));
    later(w, MIN + 1000);
    o.shared = items(w).map((i) => [i.text, i.action.requestId]);   // the item points at the newest of the two
    feed(w, callRec(), started());   // the older one's helper has its card and its name now
    feed(w, { type: 'control_cancel_request', request_id: 'req-b' });
    o.left = items(w).map((i) => [i.action.requestId, /Read the page/.test(i.text)]);
    feed(w, { type: 'control_cancel_request', request_id: 'req-a' }); o.end = items(w).length;
    // filed with no name, then its card came; a younger one of the same helper has an item by its name: each closes its own
    const v = world(K);
    feed(v, ask('req-c')); later(v, MIN + 1000); feed(v, callRec(), started(), ask('req-d', { url: 'https://example.com/b' })); later(v, 3 * MIN);
    o.two = items(v).map((i) => i.action.requestId).sort(); o.first = said(press(v, 'req-d')); o.one = items(v).map((i) => i.action.requestId);
    // an item with no name closes while a helper with a name has only just asked: its minute is its own
    const u = world(K);
    feed(u, ask('req-f', { agent: 'a5a0000000000012' })); later(u, MIN + 1000); feed(u, callRec(), started(), ask('req-g'));
    feed(u, { type: 'control_cancel_request', request_id: 'req-f' }); o.young = items(u).length; later(u, MIN + 1000); o.due = items(u).map((i) => i.action.requestId);
    return o;
  },
  thirteen(K) {
    const w = world(K), o = {};
    for (let i = 0; i < 20; i++) feed(w, ask(`req-m${i}`, { url: `https://example.com/${i}` }));
    press(w, 'req-m7');
    feed(w, ask('req-m20', { url: 'https://example.com/20' }));
    const ids = waiting(w).map((a) => a.requestId);
    o.waits = [ids.length, ids.includes('req-m0'), ids.includes('req-m20')]; o.settled = said(press(w, 'req-m7'));
    const v = world(K);
    for (let i = 0; i < 50; i++) feed(v, ask(`req-h${i}`, { agent: `a5a00000000001${String(i).padStart(2, '0')}` }));
    press(v, 'req-h3');
    feed(v, ask('req-h50', { agent: 'a5a0000000000200' }));
    const vs = waiting(v).map((a) => a.requestId); o.helpers = [vs.length, vs.includes('req-h0'), vs.includes('req-h50')];
    const e = world(K);
    for (let i = 0; i < 120; i++) { feed(e, ask(`req-e${i}`, { agent: `a5a0000000000${300 + i}` })); press(e, `req-e${i}`); }
    feed(e, ask('req-last', { agent: 'a5a0000000000999' }));
    o.ends = [said(press(e, 'req-e19')), said(press(e, 'req-e20')), said(press(e, 'req-e119')), Object.keys(e.saved)];
    const c = world(K);
    feed(c, callRec(), started());
    for (let i = 0; i < 20; i++) feed(c, ask(`req-k${i}`, { url: `https://example.com/${i}` }));
    press(c, 'req-k7'); feed(c, ask('req-k20', { url: 'https://example.com/20' }));
    const cs = waiting(c).map((a) => a.requestId); o.onCard = [cs.length, cs.includes('req-k0'), cs.includes('req-k20')];
    // all of them waiting: the oldest goes, and the journal has it by a count (the 1st, the 2nd, the 4th…); above, nothing of the kind was said
    const was = console.warn, heard = []; console.warn = (...a) => { heard.push(a.join(' ')); };
    const lines = (fill, conv = world(K)) => { heard.length = 0; fill(conv); return heard.map((x) => (/ waiting_ask_let_go: (\d+) so far/.exec(x) || [])[1] || x); };
    try {
      o.letGo = [
        lines((x) => { for (let i = 0; i < 23; i++) feed(x, ask(`req-n${i}`, { url: `https://example.com/${i}` })); }),
        lines((x) => { for (let i = 0; i < 51; i++) feed(x, ask(`req-p${i}`, { agent: `a5a0000000000${400 + i}` })); }),
        lines((x) => { feed(x, callRec(), started()); for (let i = 0; i < 21; i++) feed(x, ask(`req-q${i}`, { url: `https://example.com/${i}` })); }),
        lines((x) => { for (let i = 0; i < 30; i++) { feed(x, ask(`req-t${i}`, { url: `https://example.com/${i}` })); press(x, `req-t${i}`); } }),
      ];
    } finally { console.warn = was; }
    return o;
  },
  fourteen(K) {
    const w = world(K), o = {}, IN = 'toolu_call_inner', INNER = 'a5a0000000000077', at = (x) => `https://example.com/${x}`;
    feed(w, callRec(), started(), started(IN, INNER, 'Look it up'));   // the inner helper's call card is in the outer helper's window, never in this list
    feed(w, ask('req-in', { agent: INNER }), ask('req-in-two', { agent: INNER, url: at('b') }), ask('req-in-fresh', { agent: INNER, call: 'toolu_fresh', url: at('c') }));
    // its window is opened now: its calls, then what the parent holds for it (the fetch asked again under a fresh id binds to its call by the url)
    const view = new K.MM(`sub-${IN}`), fetches = [['toolu_req-in', 'a'], ['toolu_req-in-two', 'b'], ['toolu_page', 'c']];
    for (const [id, x] of fetches) view.processLive(use(id, 'WebFetch', { url: at(x), prompt: 'the title' }));
    w.s._subNormalizers.set(IN, view);
    const states = () => view.messages.filter((m) => m.permission).map((m) => [m.permission.requestId, m.permission.resolved || null]);
    o.seeded = K.N.seedHelperView(w.s, IN, view); o.buttons = states();
    const from = (rid) => said(K.HA.answerFrame({ type: 'permission-response', sessionId: `sub-${IN}`, requestId: rid, approved: true, toolInput: {} }, { activeSessions: w.act, adapterRegistry, feedLive: K.N.feedLive }));
    o.first = from('req-in'); feed(w, { type: 'control_cancel_request', request_id: 'req-in-two' });
    o.after = states().slice(0, 2); o.second = from('req-in'); o.frames = framesOf(w, 'req-in');
    o.before = waiting(w).map((a) => a.requestId);
    K.N.noteHelperResults(w.s, { type: 'user', parent_tool_use_id: IN, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_page', content: 'the title', is_error: false }] } });
    o.refetch = waiting(w).map((a) => a.requestId);
    return o;
  },
  async fifteen(K) {
    const w = world(K), p = page(K, w), o = {}, LONE = { agent: 'a5a0000000000015' };
    feed(w, callRec(), started(), ask('req-lone', LONE), ask('req-card', { url: 'https://example.com/b' })); p.tell();
    o.landed = [await p.view.jumpToPendingAsk('req-lone'), p.open(), [...p.landed]];
    const b = p.boxes[0] || {}; o.whole = b.ask ? [b.kind, b.ask.requestId, b.ask.input.url, b.ask.suggestions.length, b.ask.resolved] : null;
    if (b.ask) { p.clock = 100; o.early = [p.click('chat-perm-allow'), p.click('chat-perm-deny'), p.toasts.length]; p.clock = 900; o.still = p.click('chat-perm-allow'); }
    // the press was lost on its way: listed still, the box opened again has its buttons
    if (b.ask) { b.ask.resolved = 'allowed'; await p.view.jumpToPendingAsk('req-lone'); o.again = [p.open(), p.boxes.at(-1).ask.resolved, p.toasts.length]; }
    p.tell('conv-of-another'); p.tell(); o.stands = [p.open(), p.hears.length];
    if (b.ask) p.boxes.at(-1).ask.resolved = 'allowed';
    press(w, 'req-lone'); p.tell(); o.closed = [p.open(), p.hears.length, p.toasts.slice(1)];
    await p.view.jumpToPendingAsk(); o.card = [p.open(), [...p.landed]];
    // answered in another window while its box stands here: it closes and says so
    const v = world(K), q = page(K, v); feed(v, ask('req-else', LONE)); q.tell(); await q.view.jumpToPendingAsk(); press(v, 'req-else'); q.tell(); o.elsewhere = [q.open(), q.toasts];
    // a listed question whose card cannot be found is never another's; with no list at all (an older server) the first one on screen is
    const r = page(K, v); r.view._pendingAsks = [{ kind: 'main', requestId: 'req-far', msgId: 'm-far', msgIndex: null, lost: true }]; o.lost = [await r.view.jumpToPendingAsk(), [...r.landed], r.toasts.length];
    r.view._pendingAsks = []; o.older = [await r.view.jumpToPendingAsk(), [...r.landed]];
    // the call's card is on screen and holds no row for the question the hub lists with none: the box; a row drawn there, or a question listed on that card: the card
    const x = world(K); feed(x, ask('req-bare', { agent: null, names: CALL })); o.bare = [];
    for (const [row, listed] of [[false], [true], [false, [{ kind: 'helper', requestId: 'req-z', msgId: 'm-z', msgIndex: null, parentToolUseId: CALL }]]]) {
      const d = page(K, x); d.tell(); d.stands(row); if (listed) d.view._pendingAsks = listed;
      await d.view.jumpToPendingAsk(); o.bare.push([d.open(), ...d.landed]);
    }
    // the request id begins again for another call while the box of the first stands: that box closes, the next one shows the new request
    const z = world(K), y = page(K, z); feed(z, ask('req-twin', LONE)); y.tell(); await y.view.jumpToPendingAsk();
    feed(z, ask('req-twin', { ...LONE, call: 'toolu_second', url: 'https://example.com/b' })); y.tell(); o.begun = [y.open(), y.toasts.length];
    await y.view.jumpToPendingAsk(); o.begunNext = [y.open(), y.boxes.at(-1)?.ask?.input.url ?? null];
    // an answer that reached nobody, or was not sent: the question waits still and the box has its buttons again; one refused as answered keeps its line
    o.refused = [];
    for (const code of ['permission-undelivered', 'permission-unrouted', 'permission-mismatch', 'permission-settled']) {
      const f = world(K), d = page(K, f); feed(f, ask('req-lost', LONE)); d.tell(); await d.view.jumpToPendingAsk();
      const box = d.boxes[0]; if (!box) { o.refused.push(null); continue; }   // a copy whose press opens no box: judged by its own facts
      box.ask.resolved = 'allowed'; d.hear({ type: 'error', code, requestId: 'req-of-another' }); const other = box.ask.resolved;
      d.hear({ type: 'error', code, requestId: 'req-lost' }); o.refused.push([other, box.ask.resolved, d.open(), d.toasts.length]);
    }
    // the For-you item says the way there
    const u = world(K); feed(u, callRec(), started(), ask('req-u', LONE), ask('req-v')); later(u, MIN + 1000);
    o.item = ['req-u', 'req-v'].map((x) => (itemOf(u, x)[0].detail.includes('on the helper\'s card') ? 'its card' : itemOf(u, x)[0].detail.includes('the request opens there with Allow and Deny') ? 'the chip' : 'neither'));
    o.words = [null, 'm-1'].map((msgId) => K.H.inboxItemFor({ requestId: 'req-w', toolName: 'Bash', msgId, input: { command: 'x'.repeat(K.H.INBOX_SUBJECT_MAX + 50) } })).map((i) => [i.detail, ...i.i18n.detail.map((l) => l.key)].map((s) => /card/.test(s)));   // which of its sentences name a card
    return o;
  },
  sixteen(K) {
    const o = {}, keys = (w) => Object.keys(w.saved || {}), held = (w) => [items(w).map((i) => i.action.requestId), keys(w)];
    const w = world(K);
    feed(w, ask('req-born')); later(w, MIN + 1000); o.filed = held(w);
    press(w, 'req-born'); o.closed = held(w);
    feed(w, callRec(), started(), ask('req-carded')); later(w, MIN + 1000); press(w, 'req-carded'); o.carded = held(w);
    // the hub starts again and nobody opens the conversation; the new question has the older one's very words, so one item stands for both
    const v = world(K); feed(v, ask('req-older')); later(v, MIN + 1000);
    const v2 = world(K, v), other = { agent: 'a5a0000000000016' };
    feed(v2, ask('req-live', other)); later(v2, MIN + 1000); o.both = held(v2);
    feed(v2, { type: 'control_cancel_request', request_id: 'req-live' }); o.withdrawn = held(v2);
    feed(v2, ask('req-next', other)); later(v2, MIN + 1000);
    o.press = said(press(v2, 'req-older')); o.handedOn = held(v2);
    press(v2, 'req-next'); o.end = held(v2);
    return o;
  },
  seventeen(K) {
    const w = world(K), o = {}, IN = 'toolu_call_inner', INNER = 'a5a0000000000077', KEY = 'bk-0123abcd', CHILD = `${KEY}.1`, CLICK = 'vibespace-browser click @e1';
    feed(w, started(IN, INNER, 'Look it up'), bash('req-lone', CLICK, 'a5a0000000000015'), bash('req-inner', CLICK, INNER), ask('req-page', { agent: 'a5a0000000000015' }));
    // the inner helper works in a browser of its own, bound to its call; the other one in the conversation's
    Object.assign(w.s, { _browserKey: KEY, _browserHelpers: { tasks: {}, witnesses: [{ id: 'w1', parent: IN, open: false, mints: [CHILD], handle: CHILD, overlapped: false }], children: [{ handle: CHILD, witness: 'w1', orphan: false }] } });
    const quiet = { log() { }, warn() { } }, keeper = { onInput: () => () => { }, onConfirmation: () => () => { }, setFor: () => ({ attachments: [] }), profile: (id) => ({ id, label: 'Work' }) };
    const approvals = { pending: K.N.pendingPermissions, pendingHelpers: K.N.pendingHelperApprovals, note: K.N.notePermissionStale,
      answer: (sessionId, _, data, wentLater) => K.HA.answerFrame({ ...data, sessionId }, { activeSessions: w.act, adapterRegistry, feedLive: K.N.feedLive }, { serverDeny: true, wentLater }) };
    const announcer = BROWSER.create({ keeper, activeSessions: w.act, approvals, deliver: { deliverToConversation: async () => ({ ok: true }) }, log: quiet });
    const taken = (browserKey) => announcer.sweepStale({ kind: 'takeover', browserKey, profileId: null, sessionId: w.id, state: {} }, 'takeover').stale.map((x) => x.requestId);
    o.mine = taken(KEY); o.word = /browser_paused/.test(JSON.stringify(w.written.at(-1) || '')); o.late = [said(press(w, 'req-lone')), framesOf(w, 'req-lone')];
    o.inner = taken(CHILD); o.left = waiting(w).map((a) => a.requestId);
    return o;
  },
  eighteen(K) {
    const w = world(K), o = {}, OTHER = 'a5a0000000000018', LONG = `echo start\n${'echo a line of words; '.repeat(70)}rm -r ./out`, OVER = 'echo a line of words; '.repeat(280);
    const shown = (i) => { const d = i ? drawnDetail(i) : ''; return (s) => [String(i && i.detail).includes(s), d.includes(s), /cut here — \d+ more characters/.test(d)]; };
    feed(w, callRec(), started(), bash('req-on', LONG), bash('req-off', LONG, OTHER)); later(w, MIN + 1000);
    o.whole = ['req-on', 'req-off'].map((rid) => [itemOf(w, rid).length, ...shown(itemOf(w, rid)[0])(LONG)]);
    const v = world(K); feed(v, bash('req-over', OVER)); later(v, MIN + 1000); o.over = shown(items(v)[0])(OVER.slice(0, K.H.INBOX_SUBJECT_MAX));
    // two questions of the same words share one item: it shows the request of the one it points at
    const u = world(K); feed(u, bash('req-x', 'echo one'), bash('req-y', 'echo two', OTHER)); later(u, MIN + 1000);
    const at = () => items(u).map((i) => [i.action.requestId, /echo \w+/.exec(drawnDetail(i))?.[0] || null]);
    o.shared = at(); press(u, 'req-y'); o.handed = at();
    return o;
  },
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const run = async (K, name) => SCENES[name](K);

try {
  console.log('① listed, on the chip and in For you with no card; adopted once');
  const r1 = await run(REAL, 'one');
  ok(same(r1.listed, [['helper', 'req-one', null, null, 'WebFetch', 'https://example.com/a']]) && same(r1.told, [1]) && r1.asking === true, '① a helper\'s question that finds no card is in the waiting list at once, with no card to go to, and the page is told of it once; the conversation reads as asking (it is not let go)', r1);
  ok(r1.chip[0] === true && /needs your approval to use WebFetch/.test(r1.chip[1]), '① the waiting chip names the tool', r1.chip);
  ok(r1.early === 0 && same(r1.item, [['A helper needs your approval to use WebFetch', 'req-one']]), '① after its minute ONE For-you item stands for it', { early: r1.early, item: r1.item });
  ok(same(r1.card, [['req-one', null]]) && same(r1.listedOnCard, [['req-one', true, 'Read the page']]) && r1.toldAgain === 2 && r1.edits === 1, '① the late card takes it, in one edit, and the page is told where it stands now', r1);
  ok(r1.cardAfter === 1 && r1.items === 1, '① ONCE: the helper started again adopts nothing twice, and For you still holds one item', r1);
  ok(r1.first === 'written' && r1.second === 'permission-settled' && r1.frames === 1 && same(r1.end, [0, 0, 'allowed']), '① answered once: the second reply says settled, one frame reached the agent, nothing waits, the item is closed', r1);

  console.log('② answered before its card came');
  const r2 = await run(REAL, 'two');
  ok(r2.filed === 1 && r2.first === 'written' && same(r2.gone, [0, 0]) && r2.second === 'permission-settled', '② answered with no card anywhere: written, out of the list and of For you, the second reply says settled', r2);
  ok(same(r2.card, [['req-two', 'denied']]) && r2.third === 'permission-settled' && r2.frames === 1 && same(r2.end, [0, 0]), '② the late card comes to a question already answered: it shows the answer, no button, and still one frame', r2);

  console.log('③ the answer on its way when the card comes');
  const r3 = await run(REAL, 'three');
  ok(r3.held === true && r3.first === 'written' && r3.queued >= 1 && r3.second === 'permission-settled', '③ a press while the history is being read: written, its echo held behind the rebuild; a second press then says settled', r3);
  ok(same(r3.card, [['req-three', 'allowed']]) && same(r3.end, [0, 0]) && r3.third === 'permission-settled' && r3.frames === 1, '③ the card the rebuild draws takes the question AND its answer: nothing waits, one frame in all', r3);
  ok(same(r3.drawn, ['written', 'permission-settled', 1, 1, 0]), '③ the card drawn already and still waiting while the echo stands behind the rebuild: a second press says settled all the same, one frame; then nothing waits', r3.drawn);

  console.log('④ a restart of the hub between the question and the reply');
  const r4 = await run(REAL, 'four');
  ok(same(r4.saved, [['req-four', true]]) && same(r4.listed, [['req-four', null, true]]), '④ after the restart it is listed, still with no card, and it waits since it was asked', r4);
  ok(r4.early === 0 && same(r4.item, ['req-four']), '④ its minute did not begin again: nothing at +10 s, filed at +16 s (45 s had passed before)', r4);
  ok(same(r4.oneItem, ['req-four']), '④ a second start, its card there now: the SAME request has one For-you item, though its words have a name now', r4);
  ok(r4.first === 'written' && r4.second === 'permission-settled' && r4.frames === 1 && same(r4.end, [0, 0]), '④ answered once after the restarts', r4);

  console.log('⑤ a live question before the history is read');
  const r5 = await run(REAL, 'five');
  ok(r5.filed === 1 && r5.stands === 1 && same(r5.clock, [true, true]), '⑤ a new question of a conversation nobody opened yet closes no older question\'s item and drops no older clock', r5);
  ok(same(r5.twice, ['written', 'permission-settled']) && r5.frames === 1, '⑤ one of the unread questions answered meanwhile from an open page: written once, the second press says settled', r5);
  ok(same(r5.both, ['req-new', 'req-old']) && same(r5.kept, [1, true]), '⑤ …and once the history is read both wait, the older with its own clock and its one item', r5);

  console.log('⑥ answered before the restart');
  const r6 = await run(REAL, 'six');
  ok(r6.first === 'written' && r6.lost === 'written' && same(r6.saved, []), '⑥ two answers pressed, one of them on a dead bridge; the session\'s own file holds the clocks of what waits, and nothing of an answer', r6);
  ok(same(r6.listed, ['req-lost']) && same(r6.items, ['req-lost']), '⑥ the ring says which one was answered: that one is not asked again; the one whose answer was lost waits again, on the chip and in For you', r6);
  ok(r6.second === 'permission-settled' && r6.view === 'permission-settled' && r6.again === 'written' && same(r6.frames, [1, 2]), '⑥ a reply to the answered one — the chat\'s or the helper\'s own window\'s — says settled and writes nothing; the lost one is answered', r6);
  ok(same(r6.end, [0, 'permission-settled']), '⑥ …and after one more start neither waits', r6);

  console.log('⑦ one record is one question');
  const r7 = await run(REAL, 'seven');
  ok(r7.heldOnce === 1 && same(r7.cardOnce, ['toolu_another']) && same(r7.settledStays, [0, 1]), '⑦ the same record read twice is one question — held, on its card, and once answered it does not come back', r7);
  ok(same(r7.newest, [['req-seven', 'toolu_another', 'https://example.com/b']]) && same(r7.third, ['toolu_third']) && r7.answerable === 'written' && r7.frames === 2, '⑦ a request id begun again for another call is another question: it takes the old row\'s place and can be answered', r7);
  ok(same(r7.rows, ['toolu_a', 'toolu_b']), '⑦ on the page the row of that request id is drawn anew, its buttons for the new call; an unchanged one keeps its row', r7.rows);
  ok(same(r7.drawnAgain, ['toolu_a', 'toolu_a']), '⑦ an answer that was not taken: the ask comes again as it stands, counted, and its row has its buttons again — once', r7.drawnAgain);
  ok(same(r7.told, ['toolu_req-seven', 'toolu_another']), '⑦ with no card its row carries the question itself, so the page is told of the other call too', r7.told);

  console.log('⑧ what became of request X after its card has gone');
  const r8 = await run(REAL, 'eight');
  ok(same(r8.asked, ['helper', 'main']) && same(r8.first, ['written', 'written']) && same(r8.cards, [null, null]) && same(r8.second, ['permission-settled', 'permission-settled']) && same(r8.frames, [1, 1]), '⑧ both cards out of the list: a second reply to the main question and to the helper\'s says settled, nothing more is written', r8);
  ok(r8.unknown === 'written' && r8.unknownAgain === 'written', '⑧ a request nobody here ever saw is still the agent\'s to judge: written, each time (a question is never made unanswerable)', r8);
  ok(same(r8.view, ['permission-settled', 'permission-unrouted']), '⑧ a late reply from the helper\'s own window for the question whose card has gone hears «settled»; a main question is not that window\'s to answer', r8.view);

  console.log('⑨ a helper that ended with no card here');
  const r9 = await run(REAL, 'nine');
  ok(same(r9.notified, [1, 0, 0, 'permission-settled', 0]) && same(r9.updated, [1, 0, 0, 'permission-settled', 0]), '⑨ its own end record (either kind) ends the wait: out of the list and of For you, a press writes nothing', r9);
  ok(same(r9.goesOn, [1, 1, 1, 'written', 1]), '⑨ …a record of it that is no end ends nothing', r9);
  ok(same(r9.transcript, [1, 0, 0, 'permission-settled', 0]) && same(r9.byCall, [[1, 0, 0, 'permission-settled', 0], [1, 0, 0, 'permission-settled', 0]]), '⑨ the transcript\'s own record of an end says the same, and an end that names the call alone, in either record', r9);
  ok(same(r9.runs, [[1, 0, 0, 'permission-settled', 0], [1, 1, 1, 'written', 1]]), '⑨ «running» is no end: it ends nothing, and it brings no ended question back', r9.runs);
  ok(same(r9.down, [0, 'permission-settled']), '⑨ an end that came while the hub was away stands behind the question in the ring: it waits for nobody', r9);
  ok(same(r9.woken, ['req-woken']) && same(r9.wokenAfter, ['req-woken']) && r9.press === 'written', '⑨ a helper woken again: the question it asked since then waits, live and after a restart, whatever the kept end of its earlier run says', r9);

  console.log('⑩ bypass answered it');
  const r10 = await run(REAL, 'ten');
  ok(same(r10.listed, ['req-real']) && same(r10.items, ['req-real']) && r10.asking === true, '⑩ read again at a start, a question bypass answered waits for nobody — a helper\'s with no card as a main one\'s; one that truly waits stands, and the conversation reads as asking', r10);

  console.log('⑪ a question that names its own call');
  const r11 = await run(REAL, 'eleven');
  ok(same(r11.listed, ['req-named', 'req-both']) && r11.seeded === 2 && same(r11.button, ['req-named']), '⑪ held, it is handed to that helper\'s own window, whose card shows its buttons', r11);
  ok(same(r11.card, ['req-named', 'req-both']) && same(r11.places, [true, true]), '⑪ the call\'s card takes both at once, no helper id needed', r11);

  console.log('⑫ two questions of the same words, one adopted');
  const r12 = await run(REAL, 'twelve');
  ok(same(r12.shared, [['A helper needs your approval to use WebFetch', 'req-b']]) && same(r12.left, [['req-a', true]]) && r12.end === 0, '⑫ they share one item; the one withdrawn closes it, and the other — its helper named since — has its own', r12);
  ok(same(r12.two, ['req-c', 'req-d']) && r12.first === 'written' && same(r12.one, ['req-c']), '⑫ two questions of one helper, one filed before its card had a name: each has its own item, the answered one closes its own', r12);
  ok(r12.young === 0 && same(r12.due, ['req-g']), '⑫ an item that closes hands nothing to a question whose minute is not over', r12);

  console.log('⑬ the bounds');
  const r13 = await run(REAL, 'thirteen');
  ok(same(r13.waits, [20, true, true]) && r13.settled === 'permission-settled' && same(r13.helpers, [50, true, true]), '⑬ past 20 questions of a helper, and past 50 helpers, a settled one makes room: no waiting one is lost, and what became of the one let go is still known', r13);
  ok(same(r13.ends, ['written', 'permission-settled', 'permission-settled', ['req-last']]), '⑬ the kept ends are the newest hundred, of questions long let go; in the session\'s own file stands the one that waits', r13);
  ok(same(r13.onCard, [20, true, true]), '⑬ on a card the same: past 20 the answered one goes, never one that waits', r13);
  ok(same(r13.letGo, [['1', '2'], ['1'], ['1'], []]), '⑬ all of them waiting, the oldest goes and the journal has it: of one helper, of fifty helpers, on a card; a settled one that goes is no line', r13.letGo);

  console.log('⑭ a helper\'s own helper');
  const r14 = await run(REAL, 'fourteen');
  ok(r14.seeded === 3 && same(r14.buttons, [['req-in', null], ['req-in-two', null], ['req-in-fresh', null]]), '⑭ its window, opened after the questions, is handed all three by the helper\'s id (their records name no call): each card has its buttons', r14);
  ok(r14.first === 'written' && same(r14.after, [['req-in', 'allowed'], ['req-in-two', 'cancelled']]) && r14.second === 'permission-settled' && r14.frames === 1, '⑭ answered in that window: written once, and the window is told of the answer and of the agent\'s withdrawal', r14);
  ok(same(r14.before, ['req-in-fresh']) && same(r14.refetch, []), '⑭ a fetch asked again under a fresh id is settled by its call\'s own result: nothing waits', r14);

  console.log('⑮ the press on the chip, or on the For-you item, for a question with no card');
  const r15 = await run(REAL, 'fifteen');
  ok(same(r15.landed, [true, 1, []]) && same(r15.whole, ['decision', 'req-lone', 'https://example.com/a', 1, null]), '⑮ it opens in a box of its own, the whole request with its buttons; the card of ANOTHER question on screen is not landed on', r15);
  ok(same(r15.early, [false, true, 1]) && r15.still === true, '⑮ an Allow pressed as the box opens answers nothing and says so, a Deny does; once it sat still it answers', r15);
  ok(same(r15.again, [1, null, 1]) && same(r15.stands, [1, 1]), '⑮ an answer lost on its way: listed still, the box opened again has its buttons; another conversation\'s news leaves it', r15);
  ok(same(r15.closed, [0, 0, []]) && same(r15.card, [0, ['req-card']]), '⑮ answered here, it closes without a word and listens no more; the next press lands on the question that has a card', r15);
  ok(same(r15.elsewhere, [0, ['This question is no longer waiting for an answer']]), '⑮ answered in another window, it closes and says so', r15);
  ok(same(r15.lost, [false, [], 1]) && same(r15.older, [true, ['the first one on screen']]), '⑮ a listed question whose card is not found is said, never another\'s; with no list (an older server) the first one on screen is, as before', r15);
  ok(same(r15.item, ['the chip', 'its card']), '⑮ the For-you item names the way that is there: the chip that opens it, or the helper\'s card', r15);
  ok(same(r15.bare, [[1], [0, 'its row'], [0, 'the card']]), '⑮ the call\'s card on screen with no row for the question: its box, never the bare card; a row drawn there, or a question listed on that card, lands there', r15.bare);
  ok(same(r15.begun, [0, 1]) && same(r15.begunNext, [1, 'https://example.com/b']), '⑮ its request id begun again for another call: the box of the old request closes and says so, the next one shows the new request', { begun: r15.begun, next: r15.begunNext });
  ok(same(r15.refused, [['allowed', null, 1, 0], ['allowed', null, 1, 0], ['allowed', null, 1, 0], ['allowed', 'allowed', 1, 0]]), '⑮ an answer that reached nobody or was not sent: the open box has its buttons again, for its own question alone; one refused as answered keeps its line', r15.refused);
  ok(same(r15.words, [[false, false, false, false], [true, false, true, true]]), '⑮ the item of a question with no card names no card, a request over the limit either', r15.words);
  const wayOut = [null, 'm-1'].flatMap((msgId) => REAL.H.inboxItemFor({ requestId: 'r', toolName: 'Bash', msgId, input: { command: 'x'.repeat(9000) } }).i18n.detail.map((l) => JSON.stringify(l.key) + ':'));
  ok(wayOut.length === 6 && ['zh', 'ja'].every((l) => { const d = read(`src/lib/i18n-${l}.js`); return wayOut.every((k) => d.includes(k)); }), '⑮ every sentence of the item is in the Chinese and the Japanese words', wayOut);

  console.log('⑯ a conversation born in this hub, and one not read since the restart');
  const r16 = await run(REAL, 'sixteen');
  ok(same(r16.filed, [['req-born'], ['req-born']]) && same(r16.closed, [[], []]) && same(r16.carded, [[], []]), '⑯ its history never read again: a question answered closes its For-you item and leaves no clock behind, with its card or without', r16);
  ok(same(r16.both, [['req-older'], ['req-older', 'req-live']]) && same(r16.withdrawn, [['req-older'], ['req-older']]), '⑯ after a restart, before the read: a live question of the same words takes no item from the older one, and withdrawn it goes alone', r16);
  ok(r16.press === 'written' && same(r16.handedOn, [['req-next'], ['req-next']]) && same(r16.end, [[], []]), '⑯ …the older one answered from an open page closes at once: its item is the waiting one\'s now, and with that one\'s answer nothing is left', r16);

  console.log('⑰ the person takes the browser over');
  const r17 = await run(REAL, 'seventeen');
  ok(same(r17.mine, ['req-lone']) && r17.word === true && same(r17.late, ['permission-settled', 1]), '⑰ a browser command waiting with no card is answered «paused»: an Allow pressed after the hand back runs nothing on a page the person changed', r17);
  ok(same(r17.inner, ['req-inner']) && same(r17.left, ['req-page']), '⑰ a helper in a browser of its own is judged by that one, its call known by the task records; a question that is no browser command stays', r17);

  console.log('⑱ the For-you item holds the request itself');
  const r18 = await run(REAL, 'eighteen');
  ok(same(r18.whole, [[1, true, true, false], [1, true, true, false]]), '⑱ a request of many lines is in the item whole, in the store and as the page draws it, with a card and without', r18.whole);
  ok(same(r18.over, [true, true, true]), '⑱ one over the limit shows its beginning and says how much is cut', r18.over);
  ok(same(r18.shared, [['req-y', 'echo two']]) && same(r18.handed, [['req-x', 'echo one']]), '⑱ an item two questions share shows the request of the one it points at, and the other\'s when that one is answered', { shared: r18.shared, handed: r18.handed });

  // ═══ THE RED CONTROLS ═══
  console.log('RED CONTROLS: one edit of the product each, the same scene');
  /** [the scene, what the copy lost, the edits, the facts that must read otherwise there] */
  const REDS = [
    ['one', 'the held questions out of the waiting list (the road before this unit)', { [MANAGER]: [['return pendingAsksOf(cards, { held, indexOf:', 'return pendingAsksOf(cards, { indexOf:']] }, ['listed', 'told', 'asking', 'item']],
    ['one', 'the signature blind to the place (the page is never told where the question stands now)', { [HELPER]: [["${a.msgId == null ? ':no card:' + (a.toolUseId || '') : ''}$", '$']] }, ['toldAgain']],
    ['one', 'the held one kept after its adoption', { [MANAGER]: [['if (rest.length) held.set(key, rest); else held.delete(key);', '']] }, ['listedOnCard']],
    ['two', 'an answer to a held question tells nobody', { [MANAGER]: [['a.resolved = next.state; if (emit) this._syncPendingAsks();', 'a.resolved = next.state;']] }, ['gone']],
    ['three', 'the answer\'s end not kept at the press', { [DOOR]: [['  keepAnswered(target.session, data.requestId, state, !!shaped.data.approved);', '  void keepAnswered;']] }, ['second', 'frames']],
    ['four', 'an open item is not the request\'s filing', { [DOOR]: [['    if (open.some(mine)) return true;', '']] }, ['oneItem']],
    ['four', 'the restored clock not read', { [MANAGER]: [['((this._askedAt && Number(this._askedAt[ask.requestId])) || this._replayAt || 0)', '0']] }, ['listed', 'item']],
    ['five', 'nothing held back for a history not read', { [DOOR]: [["  if (!mm) return new Map();\n  if (!restored.has(session))", "  return new Map();\n  if (!restored.has(session))"]] }, ['stands', 'clock']],
    ['five', 'an unread question not known to wait', { [DOOR]: [['  for (const rid of notReadYet(session, now).keys()) now.set(rid, true);', '  ']] }, ['twice', 'frames']],
    ['six', 'what became of a question saved over the restart, and believed', { [DOOR]: [["  for (const [rid, e] of st) if (e && Number.isFinite(e.at) && e.at > 0) map[rid] = e.at;", "  for (const [rid, e] of st) if (e && Number.isFinite(e.at) && e.at > 0) map[rid] = e.at;\n  for (const [rid, k] of endsOf(session)) map[rid] = k;"]], [MANAGER]: [['resolved: null, at:', "resolved: ((this._askedAt || {})[ask.requestId] || {}).state || null, at:"]] }, ['saved', 'listed', 'items', 'again']],
    ['six', 'an answer in the ring settles no question held with no card', { [MANAGER]: [['    const a = this.heldAskById(rid);', '    const a = null;']] }, ['listed', 'second', 'view', 'frames']],
    ['seven', 'a question known by its request id alone', { [HELPER]: [["String(a.requestId) === String(b.requestId) && (a.toolUseId || null) === (b.toolUseId || null)", 'String(a.requestId) === String(b.requestId)']] }, ['newest', 'third']],
    ['seven', 'every record a new question', { [HELPER]: [['(list.some((a) => sameAsk(a, ask)) ? list : [...list.filter((a) => a.requestId !== ask.requestId), ask])', '[...list, ask]']] }, ['heldOnce', 'cardOnce', 'settledStays']],
    ['eight', 'the kept end not asked for a request no card knows', { [DOOR]: [['return kept ? kept.state : here;', 'return here;']] }, ['second', 'frames']],
    ['nine', 'a helper\'s end with no card passed over', { [MANAGER]: [['{ a.over = status; n++; }', '{ n++; }']] }, ['notified', 'updated', 'down']],
    ['nine', 'the task records kept beside the session end a question too', { [MANAGER]: [['if (this._replayAt != null || status', 'if (status']] }, ['wokenAfter', 'press']],
    ['ten', 'the emptied set of cards left standing', { [MANAGER]: [['if (!this._askIds.size) this._askIds = null;', '']] }, ['asking']],
    ['eleven', 'the call a question names never looked up', { [MANAGER]: [['        this._adoptHelperOrphans(null, emit, block.id);', '']] }, ['card', 'places']],
    ['eleven', 'the helper\'s window not handed a held question', { [MANAGER]: [['for (const a of this._heldAsks()) if ((a.parentToolUseId === parentToolUseId', 'for (const a of []) if ((a.parentToolUseId === parentToolUseId']] }, ['seeded', 'button']],
    ['twelve', 'a twin known by its present words alone', { [DOOR]: [["(textOf(x) === it.text || (due(x) && textOf({ ...x, label: '' }) === it.text))", 'textOf(x) === it.text']] }, ['left']],
    ['twelve', 'a question with an item of its own given another\'s', { [DOOR]: [['x && !own(x) && ', 'x && ']] }, ['one']],
    ['twelve', 'the minute not asked', { [DOOR]: [['(due(x) && textOf(', '(textOf(']] }, ['young']],
    ['thirteen', 'the oldest let go, waiting or not', { [HELPER]: [['out.splice(k < 0 ? 0 : k, 1);', 'out.splice(0, 1);']], [MANAGER]: [['orph.delete(over ? over[0] : orph.keys().next().value);', 'orph.delete(orph.keys().next().value);']] }, ['waits', 'helpers', 'onCard']],
    ['thirteen', 'the kept ends without a bound', { [DOOR]: [['while (m.size > KEPT_ENDS_MAX) m.delete(m.keys().next().value);', '']] }, ['ends']],
    ['fourteen', 'the helper\'s id not asked of the task records at the opening', { [GATE]: [['mm.helperAskRecordsFor(parentToolUseId, helperIdOf(session, parentToolUseId))', 'mm.helperAskRecordsFor(parentToolUseId)']] }, ['seeded', 'buttons', 'after']],
    ['fourteen', 'no way back to the helper\'s window', { [GATE]: [['  return held ? held.parentToolUseId || helperParentFromTaskRecords(held.agentId, session._taskRecords) : null;', '  return null;']] }, ['after']],
    ['fourteen', 'a fetch asked again known by its call id alone', { [GATE]: [[', agentId: helperIdOf(session, parentToolUseId) }', ' }']] }, ['refetch']],
    ['fifteen', 'the press as it was: the first card on screen', { [VIEW]: [['if (!el && a && a.ask) return', 'if (false) return'], ['if (!el && !a) {', 'if (!el) {']] }, ['landed', 'whole', 'lost']],
    ['fifteen', 'the row without its ask', { [HELPER]: [[', ask: a });', ' });']] }, ['landed', 'whole']],
    ['fifteen', 'an Allow that counts at once', { [DRAW]: [["if (b && !b.classList.contains('chat-perm-deny') &&", 'if (false &&']] }, ['early']],
    ['fifteen', 'the listed ask itself marked by the press', { [DRAW]: [['let ask = { ...held, resolved: null };', 'let ask = held;']] }, ['again']],
    ['fifteen', 'the box left standing', { [DRAW]: [['close(); }, 0);', '}, 0);']] }, ['closed', 'elsewhere']],
    ['fifteen', 'closed without a word', { [DRAW]: [['if (!ask.resolved) showToast(', 'if (false) showToast(']] }, ['elsewhere']],
    ['fifteen', 'the item sends to a card that is not there', { [HELPER]: [['ask && ask.msgId === null ?', 'false ?']] }, ['item', 'words']],
    ['seven', 'the signature blind to the call of a question with no card', { [HELPER]: [["':no card:' + (a.toolUseId || '')", "':no card'"]] }, ['told']],
    ['fifteen', 'the bare card of the call taken for its place', { [VIEW]: [['(a.ask ? null : card)', 'card']] }, ['bare']],
    ['fifteen', 'the box blind to the call of its question', { [VIEW]: [[' && (x.toolUseId || null) === (a.toolUseId || null)));', '));']] }, ['begun']],
    ['fifteen', 'the box deaf to an answer that was not taken', { [DRAW]: [['&& ask.resolved && waits()) { ask =', '&& false) { ask =']] }, ['refused']],
    ['eighteen', 'the waiting list\'s row filed without its request', { [DOOR]: [['input: asked.input, description: asked.description', 'input: undefined']] }, ['whole', 'over', 'shared', 'handed']],
    ['three', 'a waiting card believed while a rebuild holds its answer back', { [DOOR]: [['if (here != null && !(H.isWaiting(here) && (session._rebuildQueue || given))) return here;', 'if (here != null) return here;']] }, ['drawn']],
    ['three', 'a kept end taken back while a rebuild holds its answer back', { [DOOR]: [['if (!session._rebuildQueue) for (const rid of now.keys())', 'for (const rid of now.keys())']] }, ['drawn']],
    ['seven', 'the row signed by its state alone', { [DRAW]: [["`${state} ${ask.toolUseId || ''} ${ask.redrawn || ''}`", "`${state} ${ask.redrawn || ''}`"]] }, ['rows']],
    ['seven', 'the row blind to being drawn again', { [DRAW]: [["`${state} ${ask.toolUseId || ''} ${ask.redrawn || ''}`", "`${state} ${ask.toolUseId || ''}`"]] }, ['drawnAgain']],
    ['eight', 'the kept end not told to the helper\'s window', { [DOOR]: [[' || !!endsOf(session).get(rid)?.helper;', ';']] }, ['view']],
    ['nine', 'the transcript\'s end record passed over', { [MANAGER]: [['if (!taskMsg) this._endHeldAsks(', 'if (false) this._endHeldAsks(']] }, ['transcript', 'byCall']],
    ['nine', 'an end known by the helper\'s id alone', { [MANAGER]: [[' || (callId && a.parentToolUseId === callId)) { a.over', ') { a.over']] }, ['byCall']],
    ['nine', 'any status taken for an end', { [MANAGER]: [[" || status === 'running' || status === 'pending') return;", ') return;']] }, ['runs']],
    ['thirteen', 'one let go in silence', { [MANAGER]: [['if (isWaiting(askState(a, card))) { const n', 'if (false) { const n']] }, ['letGo']],
    ['sixteen', 'every clock taken for one of a history not read (the round\'s must)', { [DOOR]: [['[...restored.get(session)]', 'Object.entries(savedOf(session))'], [' && !endsOf(session).has(rid)));', '));']] }, ['closed', 'carded', 'withdrawn']],
    ['sixteen', 'one answered before the read still unread', { [DOOR]: [[' && !endsOf(session).has(rid)));', '));']] }, ['handedOn']],
    ['sixteen', 'nothing closed until the read', { [DOOR]: [['    if (known == null && !session._rebuildQueue) sync(session);', '']] }, ['handedOn']],
    ['sixteen', 'the item of the same words taken from the unread one', { [DOOR]: [['    if (open.some((x) => x && x.text', '    if ([].some((x) => x && x.text']] }, ['both', 'withdrawn']],
    ['seventeen', 'a question with no card out of the takeover\'s sight', { [GATE]: [['ask = hit ? hit.ask : a.ask;', 'ask = hit ? hit.ask : null;']] }, ['mine', 'late', 'inner']],
    ['seventeen', 'the inner helper taken for one in the conversation\'s browser', { [GATE]: [['a.parentToolUseId || helperParentFromTaskRecords(a.agentId, session._taskRecords) || null }', 'a.parentToolUseId || null }']] }, ['mine', 'inner']],
  ];
  const whole = { one: r1, two: r2, three: r3, four: r4, five: r5, six: r6, seven: r7, eight: r8, nine: r9, ten: r10, eleven: r11, twelve: r12, thirteen: r13, fourteen: r14, fifteen: r15, sixteen: r16, seventeen: r17, eighteen: r18 };
  let n = 0;
  for (const [scene, lost, edit, facts] of REDS) {
    const K = copyOf(`red-${++n}`, edit);
    const r = await run(K, scene);
    const still = facts.filter((f) => same(r[f], whole[scene][f]));
    ok(still.length === 0, `RED CONTROL (${scene}) ${lost}: ${facts.join(', ')} read${facts.length === 1 ? 's' : ''} otherwise`, { still, copy: Object.fromEntries(facts.map((f) => [f, r[f]])) });
  }
  // the store is one file of its own: a copy that cuts a request like any other word, under the same scene
  const Cut = require(M.write(TODOS, anchored(read(TODOS), "k === 'request' ? REQUEST_PARAM_MAX : 600", '600', 'red-store'), 'red-store')).UserTodoManager, real = todos;
  todos = storeOf(Cut, path.join(dataDir, 'cut')); const cut = await run(REAL, 'eighteen'); todos = real;
  ok(same(cut.whole, [[1, true, false, false], [1, true, false, false]]), 'RED CONTROL (eighteen) a request kept to 600 characters like any other word: the page draws a part of it, with no word of the cut', cut.whole);
  ok(M.files.length === REDS.length * 4 + 1 && M.files.every((f) => !f.startsWith(REPO + path.sep)), `the ${M.files.length} copies stand outside the tree`, M.files.slice(0, 3));
} catch (e) {
  ok(false, `the suite ran to its end — ${e && e.stack ? String(e.stack).slice(0, 700) : e}`);
}
for (const w of worlds) { try { w.K.HA.forget(w.s); } catch { } }   // every armed minute dies with its conversation
report();
