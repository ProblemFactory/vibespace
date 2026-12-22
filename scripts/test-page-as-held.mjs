#!/usr/bin/env node
// EVERY PAGE READ BY FILE LINE IS AS THE HUB HOLDS IT (lane lg-vault-file, 主开发 r15902) — in-process, over made-up claude transcripts, the
// REAL claude normalizer fed the live stream's records, the product's own route (src/routes/sessions.js) and the REAL transcript service
// over its pool's workers. THREE ROADS bring a page by line: the JUMP and the NEWER page (startLine, whole) and the OLDER page of the at
// road (at=1, endLine); the first two with the range's cards (history.rangeCards on) and with the old slab (off).
//   §1 THE FOREIGN CONVERSATION: an ask whose `sid` names another conversation's session is given nothing of that one — no id, no question
//   §2 AN ASK IN THE CALL'S CARD, on the three roads: open, a helper's, allowed and running, denied — the card is the list's own card
//   §3 A MESSAGE TAKEN BACK: (a) no row in the file yet, (b) the row in the file and the range's cards, (c) the old slab over cards the
//      list does not hold — its marks are the range's marks, shape by shape, window by window; (d) a card drawn before the rewind
//   §4 A CONVERSATION BORN HERE: its typed messages under the list's own ids; its cards learn their lines from the first turn's end on, and
//      its pages keep the range's cards (the trap: a stamp that does not say «seeded» closes them for the whole load)
//   §5 THE WAITING ROW says where its card lies: the line of its call, or the nearest one before it; one op when it learns it
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const J = (x) => JSON.stringify(x);
const HOME = os.homedir(), CWD = path.join(HOME, 'work', 'harbour');
const CX = require(path.join(REPO, 'src/adapters/codex.js'));
const SS = require(path.join(REPO, 'src/session-store.js'));
const CL = require(path.join(REPO, 'src/server/card-lines.js'));
const RT = require(path.join(REPO, 'src/routes/sessions.js'));
const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
const pool = CX.transcriptPool();

// ── THE ROUTE as the hub mounts it, over the live set `LIVE`; `rangeOn` = history.rangeCards ──
const LIVE = new Map();
let rangeOn = true;
const setting = (k) => (k === 'history.rangeCards' ? rangeOn : undefined);
CL.wire({ serverSetting: setting });
RT.setup({ activeSessions: LIVE, webuiPids: new Set(), refreshWebuiPids: () => { }, createSessionMessages: (x) => new SS.SessionMessages(x, undefined, {}), BUFFERS_DIR: path.join(HOME, 'buffers'), PERMISSION_MODES: [], hosts: null, serverSetting: setting });
const handle = RT.router.stack.filter((x) => x.route && x.route.path === '/api/session-history-gap' && x.route.methods.get).pop().route.stack[0].handle;
const ask = async (w, query, { on = true, sid = w.sid } = {}) => {
  const was = rangeOn; rangeOn = on;
  let status = 200, body = null;
  const res = { status(n) { status = n; return res; }, json(x) { body = JSON.parse(J(x)); return res; }, set() { return res; }, setHeader() { }, on() { }, end() { } };   // what leaves the hub is its JSON, taken as it is said
  try { await handle({ query: { backend: 'claude', backendSessionId: w.conv, cwd: CWD, sid, ...query }, headers: {}, on() { } }, res); } finally { rangeOn = was; }
  return { status, ...(body || {}) };
};
/** the five cells of a kind: road → its answer for the lines [from, to) */
const ROADS = {
  'jump, range': (w, from, to, o) => ask(w, { at: '1', startLine: String(from), count: String(to - from), whole: '1' }, { on: true, ...o }),
  'jump, slab': (w, from, to, o) => ask(w, { startLine: String(from), count: String(to - from), whole: '1' }, { on: false, ...o }),
  'newer, range': (w, from, to, o) => ask(w, { at: '1', startLine: String(from + 1), count: '2000', whole: '1' }, { on: true, ...o }),
  'newer, slab': (w, from, to, o) => ask(w, { startLine: String(from + 1), count: '2000', whole: '1' }, { on: false, ...o }),
  'older by the at road': (w, from, to, o) => ask(w, { at: '1', endLine: String(to), count: String(to - from) }, { on: true, ...o }),
};

// ── made-up records ──
let uN = 0, nS = 0;
const T0 = Date.UTC(2026, 11, 22, 6);
const uid = () => `9a9e0000-0000-4000-8000-${String(++uN).padStart(12, '0')}`;
const sess = () => `9a9e0000-0000-4000-9000-${String(++nS).padStart(12, '0')}`;
const at = () => new Date(T0 + uN * 1000).toISOString();
const PH = '00000000-0000-4000-8000-000000000001';   // the stdout's placeholder: no record's uuid
const typed = (text) => ({ type: 'user', uuid: uid(), timestamp: at(), message: { role: 'user', content: text } });
const said = (mid, text) => ({ type: 'assistant', uuid: uid(), timestamp: at(), message: { id: mid, role: 'assistant', model: 'claude-x', content: [{ type: 'text', text }] } });
const call = (mid, id, name, input) => ({ type: 'assistant', uuid: uid(), timestamp: at(), message: { id: mid, role: 'assistant', model: 'claude-x', content: [{ type: 'tool_use', id, name, input }] } });
const result = (id, content, bad = false) => ({ type: 'user', uuid: uid(), timestamp: at(), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content, ...(bad ? { is_error: true } : {}) }] } });
const older = (n, w = 'older') => Array.from({ length: n }, (_, i) => [typed(`${w} question ${i}`), said(`msg_${w}_${i}`, `${w} answer ${i}`)]).flat();
const DENIED = "The user doesn't want to proceed with this tool use. The tool use was rejected (eg. if it was a file edit, the new_string was NOT written to the file). STOP what you are doing and wait for the user to tell you how to proceed.";
const turnEnd = { type: 'result', subtype: 'success', is_error: false, duration_ms: 1, num_turns: 1, result: 'ok' };

// ── one conversation: its file, its live normalizer, its session in the hub's set ──
const bytesTo = (recs, k) => recs.slice(0, k).reduce((n, r) => n + Buffer.byteLength(J(r)) + 1, 0);
const write = (w, recs) => { fs.mkdirSync(path.dirname(w.fp), { recursive: true }); fs.writeFileSync(w.fp, recs.map((r) => J(r)).join('\n') + '\n'); w.recs = recs; };
/** `from`: the line the resident begins at (its stamp, seeded as a loaded conversation's is); null = born here, no stamp */
const world = (recs, { from = null, session = {}, live = true } = {}) => {
  const w = { sid: sess(), conv: sess() };
  w.fp = SS.transcriptPathOf(w.conv, CWD);
  write(w, recs);
  const mm = createMessageManager('claude', w.sid, { threadId: w.conv });
  w.mm = mm; w.n = 0;
  const st = fs.statSync(w.fp);
  w.session = { _normalizer: mm, backend: 'claude', claudeSessionId: w.conv, backendSessionId: w.conv, cwd: CWD, clients: new Map(), _normEpoch: 1000, _historyLoaded: true,
    ...(from === null ? {} : { _residentStart: { ino: st.ino, dev: st.dev, byte: bytesTo(recs, from), skipped: 0, runCut: null, held: false, seeded: true } }), ...session };
  if (live) LIVE.set(w.sid, w.session);
  return w;
};
/** the live stream of one record: a typed message through the page's send and the wrapper's stamp, every other record as the CLI prints it */
const feed = (w, rec) => {
  const text = rec.type === 'user' && typeof rec.message.content === 'string' ? rec.message.content : null;
  if (text === null) { w.mm.processLive({ ...rec, ...(rec.type === 'assistant' ? { uuid: PH } : {}) }); return; }
  const msgId = `w-${w.sid.slice(-4)}-${++w.n}`;
  w.mm.processLive({ type: 'user', message: { role: 'user', content: text }, msgId, timestamp: rec.timestamp, _fromWebui: true });
  w.mm.processLive({ type: 'frame_stamp', msg_id: msgId, cli_uuid: rec.uuid });
};
const opens = (w, id, tool, input, x = {}) => w.mm.processLive({ type: 'control_request', request_id: `q-${id}`, request: { subtype: 'can_use_tool', tool_name: tool, input, tool_use_id: id, ...x } });
const answers = (w, id, yes) => w.mm.processLive({ type: 'control_response', response: { subtype: 'success', request_id: `q-${id}`, response: yes ? { behavior: 'allow', updatedInput: {} } : { behavior: 'deny', message: 'no' } } });
const callCard = (cards, id) => (cards || []).find((m) => m && m.toolCallId === id) || null;
/** a card without its line, its keys in one order: what is compared */
const bare = (c) => { if (!c) return null; const { srcLine, ...rest } = JSON.parse(J(c)); return J(Object.fromEntries(Object.keys(rest).sort().map((k) => [k, rest[k]]))); };
const lineOf = (w, uuid) => w.recs.findIndex((r) => r.uuid === uuid);

/** A CONVERSATION WITH FOUR ASKS: six older lines, the resident from line 6 */
const asksWorld = () => {
  const id = (k) => `toolu_${k}_${nS + 1}`;
  const D = id('den'), R = id('run'), H = id('hlp'), O = id('opn'), m1 = `msg_a${nS}`, m2 = `msg_b${nS}`;
  const recs = [...older(3), typed('sweep the deck'), said(m1, 'Sweeping.'), call(m1, D, 'Bash', { command: 'rm lamp' }), result(D, DENIED, true),
    call(m2, R, 'Bash', { command: 'make lantern' }), call(m2, H, 'Agent', { description: 'Polish the brass', prompt: 'polish it', subagent_type: 'general-purpose' }), call(m2, O, 'Bash', { command: 'open the hold' })];
  const w = world(recs, { from: 6 });
  feed(w, recs[6]); feed(w, recs[7]); feed(w, recs[8]);
  opens(w, D, 'Bash', { command: 'rm lamp' }); answers(w, D, false); feed(w, recs[9]);
  feed(w, recs[10]); opens(w, R, 'Bash', { command: 'make lantern' }); answers(w, R, true);
  feed(w, recs[11]);
  w.mm.processLive({ type: 'system', subtype: 'task_started', task_id: `ag${nS}`, tool_use_id: H, description: 'Polish the brass', task_type: 'local_agent' });
  opens(w, `inner_${nS}`, 'WebFetch', { url: 'https://example.com', prompt: 'read' }, { agent_id: `ag${nS}` });
  feed(w, recs[12]); opens(w, O, 'Bash', { command: 'open the hold' });
  return { ...w, w, ids: { D, R, H, O }, typedUuid: recs[6].uuid };
};

try {
  console.log('§1 THE FOREIGN CONVERSATION');
  {
    // a FORK: another conversation whose list was fed the same records (the same typed uuid, the same calls), its own questions open. Its
    // session's id rides an ask of the first conversation
    const A = asksWorld();
    const F = world(A.recs.map((r) => ({ ...r })), { from: 6 });
    for (const r of A.recs.slice(6)) feed(F, r);
    opens(F, A.ids.O, 'Bash', { command: 'open the hold' });
    LIVE.delete(A.sid);   // the first is open in no window of this hub: its page still names a session
    const out = {};
    for (const [road, go] of Object.entries(ROADS)) {
      const r = await go(A, 0, 13, { sid: F.sid }), cards = r.messages || [];
      out[road] = { n: cards.length, ids: cards.filter((m) => String(m.id).startsWith(F.sid)).length, asks: cards.filter((m) => m.permission || (m.helperAsks || []).length).length };
    }
    const vals = Object.values(out);
    ok(vals.every((x) => x.n > 0), 'a premise: each road answers the first conversation\'s cards', out);
    ok(F.mm.pendingAsks().length === 1 && vals.every((x) => x.ids === 0 && x.asks === 0),
      `an ask that names ANOTHER conversation's session is given nothing of it on any road: no card under its ids, no question (${vals.map((x) => x.ids + x.asks).join(' ')})`, out);
  }

  console.log('§2 AN ASK IN THE CALL\'S CARD, ON EVERY ROAD');
  const A2 = asksWorld();
  {
    const held = (k) => callCard(A2.mm.messages, A2.ids[k]);
    ok(held('O').permission && held('O').permission.resolved === null && held('D').permission.resolved === 'denied' && held('R').permission.resolved === 'allowed' && held('R').status === 'pending' && (held('H').helperAsks || []).length === 1 && A2.mm.pendingAsks().length === 2,
      'a premise: the list holds one open question, a helper\'s, one allowed and still running, one denied', { asks: A2.mm.pendingAsks() });
    const WORDS = { O: 'an open question', H: 'a helper\'s question on its call\'s card', R: 'allowed and still running', D: 'denied' };
    for (const [road, go] of Object.entries(ROADS)) {
      const r = await go(A2, 0, 13), cards = r.messages || [];
      for (const k of ['O', 'H', 'R', 'D']) {
        const got = callCard(cards, A2.ids[k]);
        ok(!!got && bare(got) === bare(held(k)), `${road}: ${WORDS[k]} — the page's card is the list's own`, { road: r.cards, got: got && { id: got.id, status: got.status, permission: got.permission, asks: (got.helperAsks || []).length }, status: r.status, error: r.error || r.refused });
      }
      const t = cards.find((m) => m.uuid === A2.typedUuid), h = A2.mm.messages.find((m) => m.uuid === A2.typedUuid);
      ok(!!t && bare(t) === bare(h) && t.srcLine === 6, `${road}: the typed message is the list's own card, with the line the file gives it (${t && t.srcLine})`, { got: t && t.id, held: h.id });
    }
  }

  console.log('§3 A MESSAGE TAKEN BACK');
  const marks = (cards) => (cards || []).filter((m) => m.noticeKind !== 'rewound').map((m) => `${String(m.id).slice(String(m.id).indexOf(':') + 1)}${m.rewound ? ' ' + m.rewound : ''}`);
  const cutRow = (o) => ({ type: 'last-prompt', lastPrompt: 'paint the hull', explicit: true, sessionId: 'x', ...o });
  {
    // (a) the CLI answered the press: the list has struck, the file has no row yet
    const recs = [...older(3), typed('paint the hull'), said('msg_r1', 'Painting.'), call('msg_r1', 'toolu_r1', 'Bash', { command: 'paint' }), result('toolu_r1', 'wet'), typed('and the mast'), said('msg_r2', 'The mast too.')];
    const w = world(recs, { from: 6 });
    for (const r of recs.slice(6)) feed(w, r);
    w.mm.processLive({ type: 'rewind_out', request_id: 'vsr-1', at: T0 + 90000 });
    w.mm.processLive({ type: 'control_response', response: { subtype: 'success', request_id: 'vsr-1', response: { rewound: true, targetMessageUuid: recs[6].uuid } } });
    const struck = w.mm.messages.filter((m) => m.rewound).length;
    ok(struck === 5, `a premise: the list struck the message and what followed it (${struck} cards)`, w.mm.messages.map((m) => [m.id, m.rewound]));
    for (const [road, go] of Object.entries(ROADS)) {
      const cards = ((await go(w, 0, 12)).messages || []).filter((m) => m.noticeKind !== 'rewound'), mine = cards.slice(-5);
      ok(mine.length === 5 && mine.every((m) => m.rewound === 'rollback'), `${road}: taken back, its row not written yet — the page's cards wear it (${mine.filter((m) => m.rewound).length} of 5)`, marks(cards));
    }
  }
  {
    // (b) and (c): the row is in the file; the resident begins below it, so the list holds none of these cards. THE TWIN: the slab's marks
    // are the range's, window by window, for each shape of a row
    const SHAPES = {
      'the message it names': (b) => [cutRow({ leafUuid: b[5].uuid, rewound: true, cutUuid: b[6].uuid })],
      'written twice (its twin)': (b) => [cutRow({ leafUuid: b[5].uuid, rewound: true, cutUuid: b[6].uuid }), ...older(1, 'between'), cutRow({ leafUuid: b[5].uuid, rewound: true, cutUuid: b[6].uuid })],
      'healed by the row behind it': (b) => [cutRow({ leafUuid: b[5].uuid, rewound: true, cutUuid: b[6].uuid }), cutRow({ leafUuid: b[11].uuid })],
      'only the last message kept': (b) => [cutRow({ leafUuid: b[7].uuid, rewound: true })],
      'a kept message that draws no card': (b) => [cutRow({ leafUuid: b[9].uuid, rewound: true })],
      'nothing kept': () => [cutRow({ leafUuid: null, rewound: true })],
      'a plain row that cuts nothing': (b) => [cutRow({ leafUuid: b[11].uuid })],
      'a message withdrawn': (b) => [{ type: 'tombstone', message: { type: 'assistant', uuid: b[7].uuid, message: { id: 'msg_t1' } } }],
    };
    const WINDOWS = [[0, 8], [4, 10], [7, 12], [8, 13]];   // before the message and into it · around it · inside it · from its call past the row
    const far = {};
    for (const [shape, rows] of Object.entries(SHAPES)) {
      const base = [...older(3, 'first'), typed('paint the hull'), said('msg_t1', 'Painting.'), call('msg_t1', `toolu_t${nS}`, 'Bash', { command: 'paint' }), result(`toolu_t${nS}`, 'wet'), typed('and the mast'), said('msg_t2', 'The mast too.')];
      const recs = [...base, ...rows(base), ...older(4, 'later')];
      const w = world(recs, { from: recs.length - 4 });
      const bad = [];
      let n = 0;
      for (const [a, b] of WINDOWS) {
        const range = await ROADS['jump, range'](w, a, b), slab = await ROADS['jump, slab'](w, a, b);
        if (range.cards !== 'range') bad.push(`[${a},${b}) the range did not answer: ${range.cards || range.error}`);
        const x = marks(range.messages), y = marks(slab.messages);
        n += x.filter((s) => / (rollback|superseded)$/.test(s)).length;
        if (J(x) !== J(y)) bad.push(`[${a},${b}) the range ${J(x.filter((s) => !y.includes(s)))}, the slab ${J(y.filter((s) => !x.includes(s)))}`);
      }
      far[shape] = n;
      ok(bad.length === 0, `the old slab wears the marks of the range — ${shape} (${n} marks over ${WINDOWS.length} windows)`, bad);
    }
    ok(['the message it names', 'written twice (its twin)', 'only the last message kept', 'nothing kept', 'a message withdrawn'].every((k) => far[k] > 0) && ['healed by the row behind it', 'a plain row that cuts nothing', 'a kept message that draws no card'].every((k) => far[k] === 0),
      'a premise: the range strikes where a row takes back, and nowhere under a healed row, a plain one, and one whose kept message draws no card', far);
  }
  {
    // (d) the page drew the card by line, THEN the rewind is made: the page's own strike (src/lib/chat-view.js _applyRewound, run as it stands)
    const src = read('src/lib/chat-view.js'), a = src.indexOf('  _applyRewound(data) {'), b = src.indexOf('\n  /**', a);
    const strike = new Function(`return ({ ${src.slice(a, b).trim()} });`)()._applyRewound;
    const el = (id) => ({ dataset: { gapId: id }, _rawMsg: { id }, isConnected: true, struck: null });
    const gap = [el('p:t:one'), el('p:t:two')], win = el('p:t:three');
    const view = { _messages: [{ id: 'p:t:three' }], _elements: new Map([['p:t:three', win]]), _markRewoundEl(x, kind) { x.struck = kind; }, _messageList: { querySelectorAll: (sel) => (sel.includes('chat-gap-msg') ? gap : []) } };
    strike.call(view, { ids: ['p:t:one', 'p:t:three'], kind: 'rollback' });
    ok(win.struck === 'rollback' && gap[0].struck === 'rollback' && gap[0]._rawMsg.rewound === 'rollback' && gap[1].struck === null,
      'a card the page drew by line and the rewind made after it: struck where it stands, as the window\'s own card is; its neighbour not', { win: win.struck, gap: gap.map((x) => x.struck) });
  }

  console.log('§4 A CONVERSATION BORN HERE');
  const settle = async (w) => { await CL.place(w.session, { background: true }); };   // what a turn's end starts (card-lines.turnEnded), awaited
  {
    const recs = [typed('hoist the sail'), said('msg_n1', 'Hoisting.'), call('msg_n1', 'toolu_n1', 'Bash', { command: 'hoist' }), result('toolu_n1', 'up'), said('msg_n2', 'It is up.')];
    const w = world(recs, { session: { _bornHere: true } });
    w.mm.recordsFromStart = true;
    for (const r of recs) feed(w, r);
    const t = () => w.mm.messages.find((m) => m.uuid === recs[0].uuid);
    for (const road of ['jump, range', 'newer, range', 'older by the at road']) {
      const r = await ROADS[road](w, road.startsWith('newer') ? -1 : 0, 5), got = (r.messages || []).find((m) => m.uuid === recs[0].uuid);
      ok(!!got && got.id === t().id, `${road}: a typed message of a conversation born here comes under the list's own id`, { got: got && got.id, held: t().id, cards: r.cards, error: r.error });
    }
    w.mm.processLive(turnEnd);
    await settle(w);
    const lines = w.mm.messages.filter((m) => m.role !== 'system').map((m) => m.srcLine);
    ok(J(lines) === J([0, 1, 2, 4]), `after its first turn's end its cards know their lines (${J(lines)})`, w.mm.messages.map((m) => [m.id, m.srcLine]));
    const r = await ROADS['jump, range'](w, 0, 5);
    ok(r.cards === 'range', `…and its pages are still the range's cards («${r.cards}»)`, { cards: r.cards, stamp: w.session._residentStart || null });
  }
  {
    const recs = [typed('hoist the flag'), said('msg_f1', 'Up it goes.')];
    const not = {};
    for (const [k, session] of Object.entries({ 'a resume, a fork or an adopted session': { _bornHere: false }, 'a paired machine\'s': { _bornHere: true, host: 'm1' } })) {
      const w = world(recs.map((r) => ({ ...r })), { session });
      w.mm.recordsFromStart = k.startsWith('a paired');
      for (const r of recs) feed(w, r);
      await settle(w);
      not[k] = { stamp: w.session._residentStart || null, lines: w.mm.messages.filter((m) => Number.isFinite(m.srcLine)).length };
    }
    ok(Object.values(not).every((x) => x.stamp === null && x.lines === 0), 'no stamp of its own is given to a conversation that was not born here, nor to a paired machine\'s', not);
  }

  console.log('§5 THE WAITING ROW SAYS WHERE ITS CARD LIES');
  {
    const recs = [...older(3), typed('open the hold'), said('msg_w1', 'Opening.'), call('msg_w2', 'toolu_w2', 'Bash', { command: 'open' })];
    const w = world(recs, { from: 6 });
    feed(w, recs[6]); feed(w, recs[7]);
    await settle(w);   // the cards of the turn before learn their lines
    feed(w, recs[8]); opens(w, 'toolu_w2', 'Bash', { command: 'open' });
    const row = () => w.mm.pendingAsks()[0] || {}, card = callCard(w.mm.messages, 'toolu_w2');
    ok(row().msgId === card.id && row().line === undefined && row().near === 7, `a waiting row whose card has no line yet names the nearest line before it (${row().near})`, row());
    const pages = [[], []];
    for (const p of pages) w.mm.onOp((op) => { if (op.op === 'meta' && op.subtype === 'pending-asks') p.push(op.data.asks); });
    const typedBefore = w.mm.messages.find((m) => m.uuid === recs[6].uuid).id;
    const got = await CL.placeNamed(w.session, [card.id]);   // the page's press (askAtNeed's own placing)
    ok(!!got.lines[card.id] && got.lines[card.id].line === 8 && got.lines[card.id].id === card.id && card.srcLine === 8, `a call that waits for a person is given its line at a press (${J(got.lines)}), its id as it was`, got);
    ok(row().line === 8 && row().near === undefined && pages.every((p) => p.length === 1 && p[0][0].line === 8), `…its waiting row says it, and every open page is told once (${pages.map((p) => p.length).join(', ')})`, { row: row(), pages });
    ok(w.mm.messages.find((m) => m.uuid === recs[6].uuid).id === typedBefore, 'a press for the call moves no other card\'s id');
    // a message still on its way (no turn has read it) keeps its id and has no line, as before
    const late = typed('and close it after'), msgId = 'w-late';
    write(w, [...recs, late]);
    w.mm.processLive({ type: 'user', message: { role: 'user', content: 'and close it after' }, msgId, timestamp: late.timestamp, _fromWebui: true, webui_copy: true });
    w.mm.processLive({ type: 'frame_stamp', msg_id: msgId, cli_uuid: late.uuid });
    const m = w.mm.messages.find((x) => x.uuid === late.uuid), id = m.id, afloat = CL.owedIds(w.mm).has(id);
    await CL.placeNamed(w.session, [id]);
    ok(afloat && m.id === id && !Number.isFinite(m.srcLine), 'a typed message still on its way is left whole: its id as it was, no line, though its record is in the file', { afloat, id: m.id, line: m.srcLine });
  }
} catch (e) { ok(false, 'the suite ran to its end', (e && e.stack) || String(e)); }
finally { try { pool.close(); } catch { } }
report();
