#!/usr/bin/env node
// A CHAT THAT IS CLEARED GOES ON WITH THE NEW CONVERSATION (row B-8656, the owner's yes of 2026-12-26, 主开发 r17938): the window holds that one, in the list there are two, and one line in the window opens the one before.
// The hub's half. Under the chat stand the real Task Group store, conversation ops and hook routes of scripts/lib/goes-on-world.mjs, the real reader of a chat's lines (src/server/stdout/claude-stream-json.js), the real list of its cards
// (src/normalizers.js) and the real store of the line (src/server/cleared-line.js); the program's own lines are made here, none is started, and no file of anybody is read:
//   ① a clear, step by step · ② the hook's call before the line, a program inside, the one that was left · ③ a plan accepted with a fresh start, in the middle of its turn · ④ what a person left the one before out of, while it is not on the disk ·
//   ⑤ lines that come late · ⑥ a start of the hub, also behind a list that a page has drawn, and an attach that waits meanwhile · ⑦ the line, and what stands above it · ⑧ the same list drawn anew · ⑨ the store of the line · ⑩ a chat on a paired machine · ⑪ what its program waits for, in For you · ⑫ what others send to the one before · ⑬ its program dies, and is started again · ⑭ what still waits for the one before · ⑮ its place in a team
// The page's half: scripts/test-cleared-chat-page.mjs. The law of a terminal: scripts/test-window-goes-on.mjs. Beside a rule, a copy of the product without it, red for it.
// Run: node scripts/test-cleared-chat.mjs
import { scratch, anchored, landingWriter } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { cid, CWD } from './lib/standing-world.mjs';
import { quietly, idOf, told, NOT_CARRIED, STATED_THERE, hubAgain, worldsIn } from './lib/goes-on-world.mjs';
import { sweepLanding, spellWatch } from './lib/park-landing.mjs';   // the park's landing after each fired timer, one text for every suite of the deliverer

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url), ROOT = scratch('cleared-chat');
const { ok, report } = checker({ whole: true });
const J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), same = (a, b) => J(a) === J(b);
const W = require('../src/window-standing.js'), SW = require('../src/server/window-standing.js'), CL = require('../src/server/stdout/claude-stream-json.js'), N = require('../src/normalizers.js'), LINE = require('../src/server/cleared-line.js'), WC = require('../src/window-conversation.js'), RD = require('../src/rewind-door.js'), { capsOf } = require('../src/backend-caps.js');
const HR = require('../src/server/history-release.js'), SS = require('../src/session-store.js'), COST = require('../src/cost-segments.js'), ROWS = require('../src/history-rows.js'), { harnessOf } = require('../src/harnesses/index.js');
const STAND = 'src/server/window-standing.js', STREAM = 'src/server/stdout/claude-stream-json.js', MANAGER = 'src/message-manager.js', STORE = 'src/server/cleared-line.js';
const MC = mutantCopies('cleared-chat', REPO), cutOf = (f, a, b, tag, ...more) => MC.load(f, more.reduce((t, [x, y]) => anchored(t, x, y, tag), anchored(read(f), a, b, tag)), tag);
const { world, cleared } = worldsIn(ROOT), stub = () => { }, uid = () => crypto.randomUUID();
const atOnce = { dirty: (file, { produce }) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, produce()); } };   // (the store writer itself: another suite's)

// ── the lines a chat's program writes ──
let nth = 0;
const says = (id, text, more = {}) => ({ type: 'assistant', session_id: id, uuid: uid(), timestamp: new Date().toISOString(), message: { id: `msg_${++nth}`, type: 'message', role: 'assistant', model: 'claude-opus-4-1', content: [{ type: 'text', text }], stop_reason: 'end_turn', ...more } });
const asks = (id, text) => ({ type: 'user', session_id: id, uuid: uid(), timestamp: new Date().toISOString(), message: { role: 'user', content: [{ type: 'text', text }] } });
const init = (id) => ({ type: 'system', subtype: 'init', session_id: id, uuid: uid(), cwd: '/world/work', tools: [], model: 'claude-opus-4-1' });
const ends = (id, total) => ({ type: 'result', subtype: 'success', session_id: id, uuid: uid(), is_error: false, num_turns: 1, result: '', total_cost_usd: total });
const clear = (from, to, trigger = 'clear') => ({ type: 'conversation_reset', session_id: from, new_conversation_id: to, ...(trigger ? { trigger } : {}), uuid: uid(), timestamp: new Date().toISOString() });
const owns = (id, total, since) => ({ ...ends(id, total), model_usage_since_last_result: { 'claude-opus-4-1': { costUSD: since } } });   // (…a result that says its own share, as the program writes it since 2.1.312)
/** the real reader of a window's records: its conversation's file and its program's last lines, or those lines alone */
const readerOf = (S = SS) => (s, id, { ringOnly = false } = {}) => new S.SessionMessages(s, id, { buffersDir: ROOT, ringOnly });
/** a wait for something that comes behind real reads, on no made-up clock: many seconds before it is given up → is it there */
const comes = async (is) => { const end = Date.now() + 60000; while (!is() && Date.now() < end) await new Promise((r) => { setTimeout(r, 4); }); return !!is(); };
/** a page with that window open → what it is sent, and a wait for the word that the list was let go */
const pageOn = (s) => { const got = []; s.clients.set({ readyState: 1, send: (t) => { got.push(JSON.parse(t)); } }, {}); return { got, drawn: async (n = 1) => { await comes(() => got.length >= n); return got.map((m) => m.type); } }; };
/** THE HUB'S OWN DOOR OF A PAGE (src/ws-handler.js) over a socket of this suite: `attach` → what the page is answered. `reader`: who reads the window's records */
const DOOR = 'src/ws-handler.js', doorOf = (active, { WSH = require('../' + DOOR), reader = readerOf() } = {}) => {
  const buffers = path.join(ROOT, 'door', 'buffers'), on = {}, h = {}, said = [], wss = { _heartbeatTimer: true, clients: new Set(), on: (ev, f) => { on[ev] = f; } }; fs.mkdirSync(buffers, { recursive: true });
  const has = { path, fs, os, hosts: null, telemetry: { record: stub }, activeSessionsPayload: () => [], serverNotice: stub, activeSessions: active, WS_OPEN: 1, BUFFERS_DIR: buffers, SOCKETS_DIR: buffers, readLayouts: () => ({}), writeLayouts: stub, readSessionMeta: () => null, writeSessionMeta: stub, resizeSessionToMin: stub, broadcastActiveSessions: stub, broadcastToSession: stub, refreshWebuiPids: stub, createSessionMessages: reader };
  WSH.registerWsHandler(wss, new Proxy(has, { has: () => true, get: (t, k) => (k in t ? t[k] : undefined) }));
  const sock = { readyState: 1, bufferedAmount: 0, send: (t) => { said.push(JSON.parse(t)); }, on: (ev, f) => { h[ev] = f; }, ping: stub, terminate: stub, close: stub }; wss.clients.add(sock); on.connection(sock);
  return { said, attach: async (id, more = {}) => { const n = said.length, answer = () => said.slice(n).find((m) => (m.type === 'attached' || m.type === 'error') && m.sessionId === id); h.message(J({ type: 'attach', sessionId: id, ...more })); await comes(answer); return answer() || {}; } };
};
/** the step is taken late: the line is fed behind what stands, as it was before a list was drawn anew for it */
const BEHIND = (tag) => cutOf(STAND, '{ ...before, late }', 'before', tag, ['if (late) chatOf(s).anew = true;', ''], ['if (late && W.nobodyOf(s)) drawnAnew(id, s);', '']);

/** A chat in a window of one hub: started into two groups, its first conversation known. `feed`: a line of its program, through the hub's own reader · `late`: such lines count as late · `lists`: how often the pages were told of the list */
async function chat(tag, { HUBS = SW, CLM = CL, STOREM = LINE, AR, outs = {}, win = {}, lines = true, dir = null, keeps = true, O = null } = {}) {
  const c = { lists: 0, late: false, types: new Set(['system', 'assistant', 'user', 'result', 'conversation_reset']) };
  c.w = world(tag, { HUBS, AR, O, carries: true, outs: { broadcast: () => { c.lists++; }, cleared: (_id, s, x, before) => STOREM.told(s, x, before), drawsAnew: (id, s) => HR.drawAnew(s, id), ...outs } });
  HR.wire({ activeSessions: c.w.active, createSessionMessages: readerOf(), harnessOf, rebuildHistory: N.rebuildHistory, serverSetting: () => null, hosts: null });
  c.dir = dir || path.join(ROOT, tag, 'lines'); c.store = keeps ? STOREM.install({ dataDir: c.dir, writer: atOnce, log: stub }) : STOREM.install(null);
  const s = c.s = c.w.open('sess-1', { mode: 'chat', gave: STATED_THERE, ...win }); c.A = idOf(s);
  s._normalizer = N.createMessageManager('claude', 'sess-1'); s._normalizer.recordsFromStart = true; s._historyLoaded = true; s.buffer = ''; c.ops = []; s._normalizer.onOp((o) => { c.ops.push(o); });
  const reads = (sock) => c.w.records.get(sock) || {}, patch = (sock, p) => { c.w.records.set(sock, { ...reads(sock), ...JSON.parse(J(p)) }); return Promise.resolve(true); };
  let hear = null;
  if (lines) CLM.create({ activeSessions: c.w.active, CLAUDE_STREAM_TYPES: c.types, _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: '/nonexistent', checkClaudeGoalStatus: stub, noteModelSeen: stub, sbSeenFirst: () => true, hosts: null, usageHistory: null,
    engine: new Proxy({ _vsuPending: new Map(), modelsMatch: () => false, resolveUsageKey: () => '__g__', usageEstimator: { noteLive: stub }, recordIsLate: (s, m) => (typeof c.late === 'function' ? c.late(s, m) : c.late) }, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' ? stub : undefined) }) })
    .attach(s, 'sess-1', { onData: (cb) => { hear = cb; }, onExit: stub, write: stub, kill: stub, resize: stub, pid: noProcessPid() }, { feedLive: N.feedLive, broadcastToSession: stub, broadcastActiveSessions: () => { c.lists++; }, readSessionMeta: reads, writeSessionMeta: patch, patchSessionMeta: patch, updateSessionTodos: stub, applyTaskToolUpdate: stub, emitTaskListTodos: stub });
  c.feed = (...msgs) => quietly(async () => { for (const m of msgs) hear(J(m) + '\n'); });
  c.pass = (ms) => quietly(() => c.w.clk.pass(ms));
  c.stands = () => [idOf(s), W.standsAt(s) || null, s._nextWaits === true]; c.has = (id) => [c.w.listed(id), c.w.saved(id)[1]];
  c.cards = (m = s._normalizer) => m.messages.map((x) => (x.noticeKind === 'harness-informational' && x.content[0].say === 'cleared' ? `| ${x.content[0].params.id} «${x.content[0].params.name}» ${x.content[0].params.of}` : `${x.role} ${(x.content || []).map((b) => b.text || '').join('')}`));
  return c;
}
/** …and a word said in it, answered */
const spoken = async (tag, o) => { const c = await chat(tag, o); await c.w.start('sess-1', c.A, 'startup'); await c.w.prompt('sess-1', c.A); await c.feed(init(c.A), asks(c.A, 'mend the pier'), says(c.A, 'the pier is mended'), ends(c.A, 2)); await c.pass(60000); return c; };

console.log('— ① A CLEAR, STEP BY STEP');
{
  const c = await spoken('clear'), X = cid('next'), lists = c.lists, was = c.stands(), CF = require('../src/copied-from.js'), moves = []; CF.onIdChange((e) => moves.push([e.oldId, e.newId])); await c.feed(clear(c.A, X));
  ok(same(was, [c.A, null, false]) && same(c.stands(), [X, null, true]), 'in the turn the clear\'s own line is read the window holds the conversation that begins, and that one waits for its first word', { was, now: c.stands(), X });
  ok(same(c.s._letGoThreads, [c.A]) && c.s.name === 'The pier' && c.s._nameExplicit === true && WC.wentOnIn(c.s) === null, 'the one before is let go by its id, the name given by hand goes along, and nothing says any more that the window «went on»', { gone: c.s._letGoThreads, name: c.s.name, went: WC.wentOnIn(c.s) });
  ok(c.lists > lists, 'the pages are told of their list at once, so there are two rows from here on', { before: lists, after: c.lists });
  const rec = c.w.records.get('cw-sess-1'); ok(rec.claudeSessionId === X && same(rec.letGoThreads, [c.A]) && rec.nextWaits === true && rec.nobody === null, 'and the window\'s own record says so: a start of the hub has the new one', { id: rec.claudeSessionId, gone: rec.letGoThreads, waits: rec.nextWaits, nobody: rec.nobody });
  ok(same(c.has(X), [[], null]) && same(c.has(c.A), [['Harbour', 'Lighthouse'], 'The pier']), 'before a word is said to it, it is in no group and nothing is saved with it; the one before keeps all it had', { X: c.has(X), A: c.has(c.A) });
  const hears = told(await c.w.start('sess-1', X, 'clear')), first = await c.w.prompt('sess-1', X);
  ok(same(hears, ['Harbour', 'Lighthouse']) && typeof first === 'string' && same(c.stands(), [X, null, false]) && same(c.has(X), [['Harbour', 'Lighthouse'], 'The pier']), 'its start call is told the groups of the window\'s start, and with its first prompt it is a member of both, under that name', { hears, X: c.has(X), now: c.stands() });
  await c.feed(init(X), asks(X, 'paint it'), says(X, 'it is painted')); ok(same(c.stands(), [X, null, false]) && same(c.s._letGoThreads, [c.A]), 'and its turns leave the window where it is', c.stands());
  const heard = moves.splice(0); CF.idAdopted(c.s, c.A, X, 'copy'); CF.onIdChange(null); ok(same(heard, []) && same(moves, [[c.A, X]]), 'a clear is no change of a conversation\'s id: the one ear of such changes, by which access and kept words go along, hears nothing of it (it hears one that is told)', { heard, moves });
  const Y = cid('after'); await c.feed(clear(X, Y), says(Y, 'a third one')); ok(same(c.stands(), [Y, null, false]) && same(c.s._letGoThreads, [c.A, X]) && same(c.has(Y), [['Harbour', 'Lighthouse'], 'The pier']), 'cleared again, and answered with no hook\'s word of a prompt: the answer is that word, and the third one is a member too', { now: c.stands(), gone: c.s._letGoThreads, Y: c.has(Y) });
  const other = async (tag, o) => { const d = await spoken(tag, o), x = cid('q'); d.w.tg.bind(d.w.gid.Quay, 'claude:' + d.A); await d.feed(clear(d.A, x)); return String(await d.w.prompt('sess-1', x)); }, SAYS = (what) => `This conversation began in a ${what} that ran another one before it. ${NOT_CARRIED}`;
  const q1 = await other('a-third-group'), q2 = await other('a-third-group-red', { AR: MC.load('src/agent-routes.js', anchored(read('src/agent-routes.js'), "${WS.saysFor(s) ? 'chat' : 'terminal'}", 'terminal', 'any-window'), 'any-window').setupAgentRoutes });
  ok(q1.includes(SAYS('chat')) && q2.includes(SAYS('terminal')), 'the one before was put in a third group by hand: the new one hears that it is not in it, in the words of a chat (RED: a chat is called a terminal)', { q1: q1.slice(0, 300) });
  const torn = async (tag, o) => { const d = await spoken(tag, o), x = cid('t'), { records } = d.w, set = records.set, seen = []; records.set = (k, v) => { seen.push([(v.nobody || {}).named === x, same(v.letGoThreads, [d.A])]); return set.call(records, k, v); }; await d.feed(clear(d.A, x)); delete records.set; return [seen.length > 0, seen.filter(([nobody, gone]) => nobody && !gone).length]; };
  const inOne = await torn('one-change'), inTwo = await torn('one-change-red', { HUBS: cutOf(STAND, 'enter(id, s, x, { noted: false })', 'enter(id, s, x)', 'two-changes') });
  ok(same(inOne, [true, 0]) && inTwo[1] > 0, 'that the window left the one and that it is nobody for the other stand in the record in one change: a hub that ends in between finds both or neither (RED, in two: a window that is nobody and names no conversation it left)', { inOne, inTwo });
  const deaf = await spoken('clear-red', { CLM: cutOf(STREAM, "if (msg.type === 'conversation_reset' || (!msg.parent_tool_use_id && !msg.isSidechain && ((msg.type === 'system' && msg.subtype === 'init') || msg.type === 'assistant'))) { try { require('../window-standing.js')", "if (false) { try { require('../window-standing.js')", 'nobody-is-told') }), Z = cid('red'); await deaf.feed(clear(deaf.A, Z)); await deaf.pass(5000);
  ok(same(deaf.stands(), [deaf.A, null, false]), 'RED (a reader that tells nobody of that line): the window keeps the conversation that was left', deaf.stands());
  // THE NAME: given by hand it goes along; one the program made does not
  const named = async (name) => { const d = await chat('name-' + name.replace(/\W/g, '-'), { win: { gave: null, name } }), x = cid('n'); await d.feed(says(d.A, 'a word'), clear(d.A, x)); const at = [d.s.name, d.s._nameExplicit]; await d.w.prompt('sess-1', x); return [...at, d.w.saved(x)[1]]; };
  const hand = await named('Our boat'), plain = await named('Session 1');
  ok(same(hand, ['Our boat', true, 'Our boat']) && same(plain, ['Session', false, null]), 'a name typed for the window goes along and is saved with the next one at its first word; a window with none keeps its plain one', { hand, plain });
  const lost = await (async () => { const d = await chat('name-red', { win: { gave: null, name: 'Our boat' }, HUBS: cutOf(STAND, 'if (s._nameExplicit === true) n.name = s.name;', '', 'no-name-goes') }), x = cid('n'); await d.feed(says(d.A, 'a word'), clear(d.A, x)); return [d.s.name, d.s._nameExplicit]; })();
  ok(same(lost, ['Session', false]), 'RED (the name is not handed on): the window loses it', lost);
}

{
  // WHAT IT SPENT GOES ALONG in the sums of a member (the turn log, src/server/turn-log.js): the clear's own step says so, each time
  const TURNS = require('../src/server/turn-log.js'), spent = async (tag, o) => {
    const log = TURNS.install(TURNS.create({ dir: path.join(ROOT, tag, 'turns'), writer: landingWriter(), log: stub })), c = await spoken(tag, o), X = cid('n'), Y = cid('n'), at = Date.now();
    await c.feed(clear(c.A, X), init(X), asks(X, 'paint it'), says(X, 'painted'), ends(X, 3)); await c.feed(clear(X, Y)); const B = await log.book(0); TURNS.install(null);
    return [B.memberOf(c.A, at - 60e3) === Y, B.memberOf(X, at) === Y, B.memberOf(c.A, at + 3600e3) === c.A];
  };
  const goes = await spent('spent'), red = await spent('spent-red', { HUBS: cutOf(STAND, 'TURNS.moved(s, before.id, x);', '', 'spent-apart') });
  ok(same(goes, [true, true, true]) && same(red, [false, false, true]), 'cleared twice: what each conversation spent until its clear counts for the one the chat has now; the first one, taken up again later, counts for itself (RED, a step that does not say so: three members)', { goes, red });
}

console.log('— ② THE HOOK\'S CALLS');
{
  const c = await spoken('hook-first'), X = cid('next'); let answer = null; const call = c.w.start('sess-1', X, 'clear').then((t) => { answer = told(t); }); await c.pass(12); const early = answer; await c.feed(clear(c.A, X)); await c.pass(1); await call;
  ok(early === null && same(answer, ['Harbour', 'Lighthouse']), 'the new conversation\'s own start call, some ms before the line that names it: it waits for that line, and is told what the window\'s start gave', { early, answer });
  const d = await spoken('hook-inside'), Z = cid('inside'); let said = null; const t0 = d.w.clk.now(); d.w.prompt('sess-1', Z).then((t) => { said = [d.w.clk.now() - t0, t]; }); await d.pass(400); const waits = said; await d.pass(500);
  let again = null; const t1 = d.w.clk.now(); d.w.prompt('sess-1', Z).then(() => { again = d.w.clk.now() - t1; }); await d.pass(1);
  ok(waits === null && !!said && said[0] === W.CALL_MS && again === 0 && same(d.stands(), [d.A, null, false]), 'a program inside the chat, with a conversation of its own: no line comes, so its call is answered once that is over, the window stays, and its next call is not kept waiting', { waits, first: said && said[0], again });
  const two = async (tag, HUBS = SW) => { const h = await spoken(tag, { HUBS }), P = cid('p'), Q = cid('q'), took = async (x) => { let ms = null; const at = h.w.clk.now(); h.w.prompt('sess-1', x).then(() => { ms = h.w.clk.now() - at; }); await h.pass(1000); return ms; }, out = []; for (const x of [P, Q, P, Q]) out.push(await took(x)); return out; };
  const in2 = await two('hook-two'), in2Red = await two('hook-two-red', cutOf(STAND, 'remember(c.inside, call.id, now());', 'c.inside.clear(); remember(c.inside, call.id, now());', 'one-at-a-time'));
  ok(same(in2, [W.CALL_MS, W.CALL_MS, 0, 0]) && in2Red[2] === W.CALL_MS && in2Red[3] === W.CALL_MS, 'two programs inside at once: each is kept waiting at its first call alone (RED, one remembered at a time: each puts the other out, and every call waits)', { in2, in2Red });
  // …and a call whose wait is over leaves nothing behind: a chat may start such programs all its life
  const kept = async (tag, was) => { const h = await spoken(tag, { HUBS: cutOf(STAND, 'c.waits = c.waits.filter((r) => r !== own); return v;', was + 'globalThis.__waitsLeft = c.waits.length; return v;', tag) }); for (let i = 0; i < 3; i++) { h.w.prompt('sess-1', cid('i' + i)).then(() => { }); await h.pass(1000); } const n = globalThis.__waitsLeft; delete globalThis.__waitsLeft; return n; };
  const none = await kept('waits-counted', 'c.waits = c.waits.filter((r) => r !== own); '), all = await kept('waits-stay', ''); ok(none === 0 && all === 3, 'three programs inside, each with its own conversation: once their waits are over nothing of them is kept (RED, never taken out: three)', { none, all });
  const left = await c.w.prompt('sess-1', c.A), tools = await c.w.hook('GET /api/agent/stop-check', 'sess-1', c.A);
  ok(left === '' && same(c.stands().slice(0, 2), [X, null]) && !!tools, 'a late call of the one that was left hears nothing of this window\'s, and moves nothing', { left, now: c.stands() });
}

console.log('— ③ A PLAN ACCEPTED WITH A FRESH START, IN THE MIDDLE OF ITS TURN');
{
  const run = async (tag, o) => { const c = await spoken(tag, o), X = cid('plan'); c.s._isStreaming = true; c.s._taskRecords = { toolu_on: { agentId: 'a1' }, toolu_done: { agentId: 'a2', notification: { status: 'completed' } }, toolu_waits: { notification: { type: 'system', subtype: 'task_notification', task_id: 'a5', tool_use_id: 'toolu_waits', status: 'completed', waiting_on_agents: true } } }; await c.feed(clear(c.A, X, 'plan_mode_exit')); return { c, X }; };
  const { c, X } = await run('plan'), { c: ended } = await run('plan-waits-red', { HUBS: cutOf(STAND, 'r && (!r.notification || helperWaits(r.notification))', 'r && !r.notification', 'a-wait-is-an-end') });
  ok(same(c.stands(), [X, null, false]) && same(c.has(X), [['Harbour', 'Lighthouse'], 'The pier']), 'it goes on by itself, so that is its first word: the next one holds the window, the groups and the name in the same turn', { now: c.stands(), X: c.has(X) });
  ok(c.s._isStreaming === true && same(Object.entries(c.s._taskRecords || {}).map(([k, r]) => [k, r.cid]), [['toolu_on', c.A], ['toolu_waits', c.A]]) && same(Object.keys(ended.s._taskRecords || {}), ['toolu_on']), 'the turn still runs; a helper that still runs stays with the window and knows the conversation its log lies under, one that waits for its own helpers too, the one that ended does not (RED, a wait taken for an end: the one that waits is gone as well)', { turn: c.s._isStreaming, helpers: c.s._taskRecords, red: ended.s._taskRecords });
  // both roads that read a helper's log go by it: the window of a log that still runs, and the files a helper delivered (its side file names the call that began it)
  const SUB = require('../src/server/subagent-transcript.js'), HT = 'src/harnesses/helper-transcripts.js', here = path.join(process.env.HOME, '.claude', 'projects', CWD.replace(/[/._]/g, '-')), logOf = (id, a) => path.join(here, id, 'subagents', `agent-${a}.jsonl`);
  for (const [id, a, call] of [[c.A, 'a1', 'toolu_on'], [X, 'a3', 'toolu_new']]) { const f = logOf(id, a); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, '{}\n'); fs.writeFileSync(f.replace(/\.jsonl$/, '.meta.json'), J({ toolUseId: call, agentType: 'a helper' })); }
  const live = [await SUB.logUnder(c.s, 'toolu_on', 'a1', here), await SUB.logUnder(c.s, 'toolu_new', 'a3', here), await SUB.logUnder({ ...c.s, mode: 'terminal' }, 'toolu_on', 'a1', here)];
  ok(same(live, [c.A, X, '']), 'the live view of a helper that ran on past the clear opens the log that lies under the one it began in, a new one\'s under the new; a window that is no chat goes the way it went', { live, A: c.A, X });
  const over = (H, began) => H.claude({ type: 'user', session_id: X, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_on', content: 'done' }, { type: 'tool_result', tool_use_id: 'toolu_new', content: 'done' }] }, tool_use_result: { agentId: 'a1' } }, { sessionId: X, cwd: CWD, runs: new Map(), ...(began ? { began: (call) => ((c.s._taskRecords || {})[call] || {}).cid || null } : {}) });
  const gave = (await over(require('../' + HT), true)).map((x) => x.file), lost = (await over(require('../' + HT), false)).map((x) => x.file);
  ok(same(gave, [logOf(c.A, 'a1'), logOf(X, 'a3')]) && same(lost, [logOf(X, 'a3')]) && /began: \(call\) => \(\(session\._taskRecords \|\| \{\}\)\[call\] \|\| \{\}\)\.cid \|\| null/.test(read('src/server/artifact-registry.js')), 'and what it delivered is read from there too, beside the new one\'s (RED, asked by the one the window has now alone: its files are nobody\'s)', { gave, lost });
  // …at a page's own ask for that view, of a hub that was started since (it holds the helper's last words alone, and reads the rest of its log)
  fs.writeFileSync(logOf(c.A, 'a1'), J({ ...says(c.A, 'a step of the helper'), timestamp: '2026-12-26T10:00:00.000Z' }) + '\n');
  const viewed = async (WSH) => { SUB._resetForTest(); const s = { ...c.s, cwd: CWD, clients: new Map(), _subNormalizers: null, subagentBuffers: new Map([['toolu_on', []]]), _helperRearm: new Map([['toolu_on', { agentId: 'a1', earlier: 1, partial: false, pending: false, told: 1, trimmed: 0, bytes: 0, sizes: [], notShown: null }]]) }, a = await quietly(() => doorOf(new Map([['sess-1', s]]), { WSH }).attach('sub-toolu_on', { parentSessionId: 'sess-1', claudeSessionId: X, cwd: CWD })); return [J(a.messages || null).includes('a step of the helper'), (a.earlierNotShown || {}).n || 0]; };
  const v1 = await viewed(), v2 = await viewed(cutOf(DOOR, 'under = await T.logUnder(sess, toolUseId, rq.agentId, exactDir);', "under = '';", 'the-one-held-now'));
  ok(same(v1, [true, 0]) && same(v2, [false, 1]), 'and its window, opened again: the whole log (RED, looked for under the one held now: its earlier part is not found)', { v1, v2 });
  ok(same(W.helperRan(c.s, 'toolu_on'), [c.A, X]) && same(W.helperRan(c.s, 'toolu_done'), [X, c.A]), 'a helper\'s card above the line: its log is looked for under the one it began in first, else under the one held now and then the one before', { on: W.helperRan(c.s, 'toolu_on'), done: W.helperRan(c.s, 'toolu_done') });
}

{
  // the program's own words for why it was cleared (src/record-shape.js, read out of its text), and none: a person's `/clear` and the first steps of a new user wait for a first word, the others go on by themselves
  const by = {}; for (const why of ['clear', 'onboarding', 'plan_mode_exit', 'fresh_session', '']) { const c = await spoken('why-' + (why || 'none')), X = cid('n'); await c.feed(clear(c.A, X, why)); by[why || 'none'] = [same(c.stands(), [X, null, true]), same(c.stands(), [X, null, false]), c.has(X)[0].length, c.w.saved(X)[1]]; }
  const waits = [true, false, 0, null], goes = [false, true, 2, 'The pier'];
  ok(same(by, { clear: waits, onboarding: waits, plan_mode_exit: goes, fresh_session: goes, none: goes }), 'each of the program\'s own words: `clear` and `onboarding` wait for the first word, and nothing is given or saved before it; `plan_mode_exit`, `fresh_session` and a line that names no reason have it at once', by);
  // a conversation brought back whose very first line is a clear: that line's new id is no copy the program made of it
  const back = async (tag, CLM = CL) => { const c = await chat(tag, { CLM, win: {} }), X = cid('n'); Object.assign(c.s, { _resumeSpawn: true, _sawFirstId: false, forkedFrom: [] }); c.s._normalizer.recordsFromStart = false; await c.feed({ ...clear(c.A, X), session_id: X }); return { forked: (c.s.forkedFrom || []).length, gone: (c.s._letGoThreads || []).includes(c.A), line: c.cards().filter((x) => x.startsWith('| ')).length, now: same(c.stands().slice(0, 2), [X, null]) }; };
  const own = await back('brought-back'), red = await back('brought-back-red', cutOf(STREAM, " && !(msg.type === 'conversation_reset' && msg.session_id === msg.new_conversation_id)", '', 'a-copy-by-its-first-line'));
  ok(same(own, { forked: 0, gone: true, line: 1, now: true }) && red.forked === 1 && red.gone === false, 'brought back, and cleared before a line of it was read: the one before is let go, with a line in the window (RED, taken for a copy the program made: the window says it was branched, and nothing leads back)', { own, red });
}

console.log('— ④ WHAT A PERSON LEFT THE ONE BEFORE OUT OF');
{
  // `state.r`: what the store answers for the next one; `state.go`: its landing
  const run = async (tag, r, o = {}) => { const st = { r, asked: [], go: null }, outs = { along: (_id, left, x) => { st.asked.push([left[0], x]); return st.r; }, landing: () => new Promise((res) => { st.go = res; }), ...(o.outs || {}) }; const c = await spoken(tag, { ...o, outs }); const X = cid('next'); await c.feed(clear(c.A, X)); return { c, X, st }; };
  const gate = (c, p = '/api/agent/session-status') => { let on = 0, no = null; const res = { status: (n) => ({ json: (b) => { no = [n, b.code, b.error]; } }) }; SW.current().gate({ path: p, headers: { authorization: 'Bearer ' + c.s.agentToken }, body: {} }, res, () => { on++; }); return on ? 'in' : no; };
  const a = await run('on-its-way', 'not_landed'), mid = a.c.stands(), shut = gate(a.c); a.st.r = true; a.st.go(); await a.c.pass(1);
  ok(same(a.st.asked[0], [a.c.A, a.X]) && same(mid, [null, 'checking', false]) && shut[0] === 409 && /^This chat has just begun a new conversation/.test(shut[2]), 'what the one before is left out of is on its way to the disk for the new one: for that long the window is nobody, and a tool\'s call is told to try again, in a chat\'s own words', { asked: a.st.asked[0], mid, shut });
  ok(same(a.c.stands(), [a.X, null, true]) && gate(a.c) === 'in', 'it is there: the window is the new one\'s, by itself', a.c.stands());
  const b = await run('locked', 'vault_locked'), held = [b.c.stands(), (W.standingShown(b.c.s) || {}).out, gate(b.c)[1]], early = await b.c.w.prompt('sess-1', b.X); b.st.r = true; await quietly(async () => { SW.current().payAll(); }); await b.c.pass(1);
  ok(same(held, [[null, 'went-on', false], 'locked', 'window_went_on']) && /This chat went on with a new conversation/.test(early) && same(b.c.stands(), [b.X, null, false]) && same(b.c.has(b.X)[0], ['Harbour', 'Lighthouse']), 'a locked vault: nobody till the unlock, the agent is told so once, and the unlock gives it the window, its groups and the word it was already given', { held, early, now: b.c.stands(), has: b.c.has(b.X) });
  const l = await run('list', 'EIO'), no = l.c.stands(); l.st.r = true; await l.c.w.prompt('sess-1', l.X); ok(same(no, [null, 'went-on', false]) && same(l.c.stands(), [l.X, null, false]), 'a list that would not take it: tried again at its next prompt', { no, now: l.c.stands() });
  const over = await run('restart', 'EIO'), rec = over.c.w.records.get('cw-sess-1'), back = hubAgain(over.c.w, 'sess-1'), nobody = [idOf(back), W.standsAt(back), (W.nobodyOf(back) || {}).name]; over.st.r = true; await quietly(async () => { const p = SW.current().askAll(); await over.c.w.clk.pass(5000); await p; });
  ok(rec.nobody && rec.nobody.named === over.X && same(nobody, [null, 'went-on', 'The pier']) && idOf(back) === over.X && back.name === 'The pier', 'the hub starts anew meanwhile: nobody still, by its record, and taken as soon as it can be, under the name it had', { rec: rec.nobody, nobody, now: idOf(back), name: back.name });
  const red = await run('locked-red', 'vault_locked', { HUBS: cutOf(STAND, '    if (!leftOut(id, s, { id: x, kind, after: W.leftWith(n) })) return false;', '', 'taken-before-it-is-left-out') });
  ok(same(red.c.stands(), [red.X, null, true]), 'RED (taken without asking): the new one has the window while a person\'s narrower word is not on the disk for it', red.c.stands());
  // its window is cleared once more while the first of them waits
  const t = await run('twice', 'EIO'), Y = cid('third'); await t.c.feed(clear(t.X, Y)); const second = [t.c.stands(), (W.nobodyOf(t.c.s) || {}).named]; t.st.r = true; await t.c.w.prompt('sess-1', Y);
  ok(same(second, [[null, 'went-on', false], Y]) && same(t.c.stands(), [Y, null, false]) && t.st.asked.some(([, x]) => x === Y) && same(t.c.has(Y), [['Harbour', 'Lighthouse'], 'The pier']), 'cleared once more while it waits: the window waits for the third one then, and that one has the groups and the name', { second, now: t.c.stands(), Y: t.c.has(Y) });
}

{
  // …and what its program made in the second one meanwhile is the second one's
  const passed = async (tag, HUBS = SW, typed = '') => { const st = { r: 'EIO' }, c = await spoken(tag, { HUBS, outs: { along: () => st.r } }), X = cid('x'), Y = cid('y'); await c.feed(clear(c.A, X)); Object.assign(c.s, { _goal: 'of the second one', _todos: [{ content: 'its step' }], _taskRecords: { toolu_b: { agentId: 'a9' }, toolu_c: { agentId: 'a8', notification: { status: 'completed' } } }, ...(typed ? { name: typed, _nameExplicit: true } : {}) });
    await c.feed(clear(X, Y)); const now = [c.s._goal, c.s._todos, Object.entries(c.s._taskRecords || {}).map(([k, r]) => [k, r.cid === X])], rec = c.w.records.get('cw-sess-1'); st.r = true; await c.w.prompt('sess-1', Y); return { now, helpers: Object.keys(rec.taskRecords || {}), has: [idOf(c.s) === Y, c.s.name, c.w.saved(Y)[1]] }; };
  const p1 = await passed('passed-by'), p2 = await passed('passed-by-named', SW, 'Typed'), p3 = await passed('passed-by-red', cutOf(STAND, 'sides = passedBy(id, s, n.named); ', '', 'nothing-of-it-ends'));
  ok(same(p1, { now: [null, null, [['toolu_b', true]]], helpers: ['toolu_b'], has: [true, 'The pier', 'The pier'] }) && same(p2.has, [true, 'Typed', 'Typed']), 'its goal, its steps and the helper that ended go with it, the helper that runs on knows whose log it has; a name typed for the window meanwhile goes along', { p1, p2: p2.has });
  ok(p3.now[0] === 'of the second one' && same(p3.now[2].map(([, is]) => is), [false, false]), 'RED (nothing of it ends): the third one shows the goal of the second, and a running helper\'s log is looked for under the first', p3);
}

console.log('— ⑤ LINES THAT COME LATE');
{
  const lateOnes = async (tag, HUBS = SW, n = 1) => { const asked = [], c = await spoken(tag, { HUBS, outs: { along: (_id, left, x) => { asked.push(x); return true; } } }), X = cid('x'), Y = cid('y'), page = pageOn(c.s); asked.length = 0; c.late = true; await c.feed(clear(c.A, X), says(X, 'a word'), owns(X, 2.5, 0.5), clear(X, Y), says(Y, 'another'), owns(Y, 3.25, 0.75)); const soon = c.stands(); await c.pass(999); const still = c.stands(); await c.pass(2); const told = await quietly(() => page.drawn(n));
    const lines = [X, Y].flatMap((id) => c.store.cards({ conversationId: id })).map(({ record: r }) => `| ${r.before.id} «${r.before.name}» ${r.of}`); return { c, X, Y, asked, soon, still, lines, told, all: c.cards(), above: c.s._normalizer.messages.filter((m) => m.beforeClear === true).length, costs: COST.costShown(c.s._normalizer.costState()) }; };
  const l = await lateOnes('late'), { c, X, Y } = l;
  ok(same(l.soon, [c.A, null, false]) && same(l.still, l.soon) && idOf(c.s) === Y, 'lines of a while ago, read in one go: each says what was so then, and the last of them is what is so now, taken a second behind it', { soon: l.soon, now: c.stands() });
  const lr = await lateOnes('late-red', cutOf(STAND, 'late.slice(has + 1)', 'late.slice(-1)', 'the-last-alone'));
  ok(same(c.s._letGoThreads, [c.A, X]) && same([...new Set(l.asked)], [X, Y]) && same(c.has(X), [['Harbour', 'Lighthouse'], 'The pier']) && same(l.lines, [`| ${c.A} «The pier» ${X}`, `| ${X} «The pier» ${Y}`]), 'the one in between was the window\'s own too: what the one before was left out of is written for it as well, a word was said to it, so it is a member of the groups, and the line of the last one opens it', { gone: c.s._letGoThreads, asked: l.asked, X: c.has(X), lines: l.lines });
  ok(!lr.asked.includes(lr.X) && same(lr.c.has(lr.X)[0], []) && same(lr.lines, [`| ${lr.c.A} «The pier» ${lr.Y}`]), 'RED (the last of them alone): nobody asks what the one in between is left out of, and no line leads to it', { asked: lr.asked.length, lines: lr.lines });
  // WHERE THE LINE STANDS THEN: the new one has said its words already, so a line laid behind them would call them the old one's
  ok(same(l.all, [`| ${X} «The pier» ${Y}`, 'assistant another']) && l.above === 0 && same(l.told, ['history-let-go']) && c.s._historyLoaded === false, 'the window\'s list is drawn anew: the line first of all, and behind it what the last conversation said, none of it marked as from before; the open page is told once, and asks for the whole of it', { all: l.all, above: l.above, told: l.told });
  ok(Math.abs(l.costs - 0.75) < 1e-9 && Math.abs(COST.costShown(c.w.records.get('cw-sess-1').costKept) - 0.75) < 1e-9, 'and its cost is counted from its own results, in the window\'s record too', { now: l.costs, kept: c.w.records.get('cw-sess-1').costKept });
  const lb = await lateOnes('late-behind', BEHIND('late-behind'), 0);
  ok(same(lb.all.slice(-2), [`| ${lb.c.A} «The pier» ${lb.X}`, `| ${lb.X} «The pier» ${lb.Y}`]) && lb.above >= 4 && lb.costs === 0, 'RED (the line fed behind what stands): both lines at the end, and all the words of the new one are marked as from before the clear', { all: lb.all, above: lb.above, costs: lb.costs });
  // the start of the hub has taken that very step before the late line is judged: once is enough
  const both = async (tag, r, HUBS = SW) => { const d = await spoken(tag, { HUBS, outs: { along: () => r } }), x = cid('h'), page = pageOn(d.s); d.s.cwd = CWD; d.w.pc.talk(x, { at: d.w.clk.now(), more: '' }); d.late = true; await d.feed(clear(d.A, x)); d.s._lockSaidId = x; d.s._cliSaidId = null; await quietly(async () => { const p = SW.current().askAll(); await d.w.clk.pass(20); const at = [idOf(d.s) === x || (W.nobodyOf(d.s) || {}).named === x]; d.s._goal = 'of this one'; await d.w.clk.pass(6000); await p; d.at = at; await page.drawn(); }); return [...d.at, d.cards().filter((y) => y.startsWith('| ')).length, same(d.s._letGoThreads, [d.A]), d.s._goal || null]; };
  const h1 = await both('late-start', true), h2 = await both('late-start-nobody', 'EIO'), h3 = await both('late-start-red', 'EIO', cutOf(STAND, 'const has = late.findIndex((y) => y.id === W.heldIdOf(s) || y.id === (W.nobodyOf(s) || {}).named);', 'const has = -1;', 'nobody-looks'));
  ok(same(h1, [true, 1, true, 'of this one']) && same(h2, h1) && h3[3] === null, 'a start of the hub took the step to it already: the late line changes nothing, also while the window is nobody (RED, nobody looks: the step is taken twice, and the goal it was given meanwhile is gone)', { h1, h2, h3 });
  // by the hub's own judge of such a line (src/record-lateness.js, as src/server/usage-pool-engine.js asks it), from the time the program wrote on it
  const LATE = require('../src/record-lateness.js'), real = (s, m) => { const v = LATE.judge(null, m, Date.now(), { remote: !!s.host }).verdict; return v === 'late'; }, stamped = async (ago) => { const d = await spoken('stamp-' + ago), x = cid('s'); d.late = real; await d.feed({ ...clear(d.A, x), timestamp: new Date(Date.now() - ago).toISOString() }); const at = idOf(d.s) === x; await d.pass(1001); return [at, idOf(d.s) === x]; };
  const fresh = await stamped(500), old = await stamped(LATE.LATE_MS + 60000); ok(same(fresh, [true, true]) && same(old, [false, true]) && /const v = recordLateness\.judge\(session && session\._recordClock, msg, now, \{ remote \}\);/.test(read('src/server/usage-pool-engine.js')), 'its own time says which: half a second ago is taken in the line\'s own turn; one from a backlog is judged a second behind the last', { fresh, old });
  const back = await spoken('late-home'), B = cid('b'); back.late = true; await back.feed(clear(back.A, B), clear(B, back.A)); await back.pass(3000); ok(idOf(back.s) === back.A && !(back.s._letGoThreads || []).length, 'the last of them names the one the window holds: nothing happens', back.stands());
  // a turn that names a conversation nobody spoke of: its clear was in no line this hub has
  const turn = async (tag, o = {}, held = false) => { const d = await spoken(tag, o), z = cid('z'); if (held) d.w.open('sess-2', { mode: 'chat' }), d.w.active.get('sess-2').claudeSessionId = d.w.active.get('sess-2').backendSessionId = z; await d.feed(init(z), says(z, 'here')); const at = idOf(d.s); await d.pass(1500); return [at === d.A, idOf(d.s) === z, d.s._nextWaits === true]; };
  const free = await turn('turn'), taken = await turn('turn-held', {}, true);
  ok(same(free, [true, true, false]) && same(taken, [true, false, false]), 'a turn that names one nobody spoke of: judged a second later, and taken as spoken to; one that another window holds is left alone', { free, taken });
}

console.log('— ⑥ A START OF THE HUB');
{
  const starts = async (tag, { lock = true, answered = false, went = null, file = true, HUBS } = {}) => {
    const c = await spoken(tag, HUBS ? { HUBS } : {}), X = cid('x'); c.s.cwd = CWD; if (file) c.w.pc.talk(X, { at: c.w.clk.now(), more: answered ? J({ type: 'assistant', message: { role: 'assistant' } }) + '\n' : '' }); if (went) c.w.parts.savePicks([{ key: 'claude:' + X, config: { model: 'haiku' } }]);
    const t = hubAgain(c.w, 'sess-1'); if (lock) t._lockSaidId = X; if (went) t._wentOn = { id: X, saved: true }; t._cliSaidId = null;
    await quietly(async () => { const p = SW.current().askAll(); await c.w.clk.pass(5000); await p; }); return { c, X, t, now: [idOf(t) === X, t._nextWaits === true, c.w.listed(X)] }; };
  const quiet = await starts('boot'), worked = await starts('boot-worked', { answered: true }), before = await starts('boot-before', { lock: false, went: true });
  ok(same(quiet.now, [true, true, []]) && same(worked.now, [true, false, ['Harbour', 'Lighthouse']]), 'cleared while no hub listened: its program\'s own lock says so, and the window takes the step now; whether it was spoken to its own file says', { quiet: quiet.now, worked: worked.now });
  const blank = await starts('boot-blank', { file: false }), blankRed = await starts('boot-blank-red', { file: false, HUBS: cutOf(STAND, 'spoken: head ? head.answered : !(f && f.gone),', 'spoken: !head || head.answered,', 'no-file-is-a-word') });
  ok(same(blank.now, [true, true, []]) && blankRed.now[1] === false, 'one that surely has no file yet has not a word in it: it waits for the first one (RED: it counts as spoken to, and is paid what is owed to a conversation that nobody can open)', { blank: blank.now, red: blankRed.now });
  ok(before.now[0] === true && (before.c.w.state().sessionConfigs['claude:' + before.X] || {}).model === 'haiku', 'cleared under the release before, whose record says so beside the id it held: the same step, once, and what was saved with the new one since stands', { now: before.now, saved: before.c.w.state().sessionConfigs['claude:' + before.X] });
  const line = quiet.c.store.cards({ conversationId: quiet.X })[0]; ok(!!line && line.record.before.id === quiet.c.A && line.record.before.name === 'The pier', 'and the line is kept for it too: its window begins with it', line || null);
  // A PRESS BEFORE THAT STEP IS TAKEN: the hub listens, and has it from the program's lock already, or from a late line, that it runs another one. `late`: how long before the press that line was read · `held`: another window holds that one
  const pressed = async (tag, { HUBS, late = null, held = false } = {}) => {
    const c = await spoken(tag, HUBS ? { HUBS } : {}), X = cid('x'); c.s.cwd = CWD; c.w.pc.talk(X, { at: c.w.clk.now(), more: '' }); if (held) { const o = c.w.open('sess-2', { mode: 'chat' }); o.claudeSessionId = o.backendSessionId = X; }
    const s = late === null ? hubAgain(c.w, 'sess-1') : c.s; if (late === null) { s._cliSaidId = null; s._lockSaidId = X; } else { c.late = true; await c.feed(clear(c.A, X)); await c.pass(late); }
    const yet = SW.current().goesYet('sess-1', s); let is = null; await quietly(async () => { const p = SW.current().askNow('sess-1', s).then((r) => { is = [r, idOf(s) === X ? 'the next' : 'the one before']; }); for (let i = 0; i < 9; i++) await c.w.clk.pass(100); await p; }); return [yet, ...is, SW.current().goesYet('sess-1', s)];
  };
  const early = await pressed('press-early'), behind = await pressed('press-behind', { late: 500 }), just = await pressed('press-just', { late: 0 }), theirs = await pressed('press-theirs', { held: true }), blind = await pressed('press-red', { HUBS: cutOf(STAND, '    if (goesYet(id, s)) {', '    if (false) {', 'a-press-asks-not') });
  ok(same(early, [true, 'own', 'the next', false]) && same(behind, early) && same(just, [true, 'unread', 'the one before', true]), 'a Restart pressed in that moment waits for the step, and hears of the new conversation; where the step is still to come after that wait, it hears that nothing can be said yet, and nothing ends', { early, behind, just });
  ok(same(theirs, [false, 'own', 'the one before', false]) && same(blind, [true, 'own', 'the one before', true]), 'a conversation that another window holds is never taken, so there it goes on as ever (RED, the step is not waited for: the Restart is told the one that was cleared)', { theirs, blind });
  const red = await starts('boot-red', { HUBS: cutOf(STAND, 'chats.map(([id, s]) => (stands(id, s) ?', '[].map(([id, s]) => (stands(id, s) ?', 'no-chat-is-asked') }); ok(red.now[0] === false, 'RED (a start that asks the terminals alone): the window goes back to the conversation that was cleared', red.now);
}

{
  // …BEHIND A HISTORY THAT A PAGE HAS DRAWN ALREADY (the hub listens before it takes the step): a chat cleared under the release before, talked on in since, its window open. Its two files on this suite's own disk, the program's last lines, the real reader and the real list
  const fileFor = (id, recs) => { const f = path.join(process.env.HOME, '.claude', 'projects', CWD.replace(/[/._]/g, '-'), `${id}.jsonl`); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, recs.map((r) => J({ ...r, sessionId: id, cwd: CWD }) + '\n').join('')); };
  const at = (n, r) => ({ ...r, timestamp: `2026-12-26T10:00:0${n}.000Z` }), S0 = readerOf();
  const drawnThen = async (tag, { HUBS, S = SS, ring = null, share = true } = {}) => {
    const c = await spoken(tag, HUBS ? { HUBS } : {}), X = cid('x'), t = hubAgain(c.w, 'sess-1'); HR.wire({ activeSessions: c.w.active, createSessionMessages: ring || readerOf(S), harnessOf, rebuildHistory: N.rebuildHistory, serverSetting: () => null, hosts: null });
    const before = [at(0, asks(c.A, 'mend the pier')), at(1, says(c.A, 'the pier is mended'))], first = [at(2, asks(X, 'the first of all')), at(3, says(X, 'yes'))], last = [at(4, asks(X, 'paint it')), at(5, says(X, 'it is painted'))]; fileFor(c.A, before); fileFor(X, [...first, ...last]);
    Object.assign(t, { cwd: CWD, _wentOn: { id: X, saved: true }, _cliSaidId: null, clients: new Map(), _historyLoaded: false, buffer: [...before, ends(c.A, 2), clear(c.A, X), ...last, share ? owns(X, 2.5, 0.5) : ends(X, 2.5)].map((r) => J(r) + '\n').join(''), _normalizer: N.createMessageManager('claude', 'sess-1') });
    const page = pageOn(t), epoch = () => t._normEpoch, attach = async () => { const sm = S0(t, 'sess-1'); await sm.rawAsync(); await N.rebuildHistory(t, 'sess-1', sm.raw(), { of: sm.readId, fromStart: sm.fromStart === true }); return c.cards(t._normalizer); };
    return quietly(async () => { const stood = await attach(), was = epoch(), p = SW.current().askAll(); await c.w.clk.pass(5000); await p; await page.drawn(HUBS ? 0 : 1); const m = page.got[0] || null, now = c.cards(t._normalizer), cost = COST.costShown(t._normalizer.costState()), loaded = t._historyLoaded, moved = !!m && m.epoch === epoch() && epoch() > was, whole = m ? await attach() : null, mm = t._normalizer;
      return { c, X, t, stood, now, cost, loaded, moved, told: page.got.map((x) => x.type), whole, kept: c.w.records.get('cw-sess-1').costKept, marked: mm.messages.filter((x) => x.beforeClear === true).length, point: RD.rewindPointOf(capsOf('claude').checkpoints, mm.messages.find((x) => x.role === 'user' && J(x.content).includes('paint it'))) }; });
  };
  const d = await drawnThen('boot-drawn'), LINE1 = `| ${d.c.A} «The pier» ${d.X}`, LAST = ['user paint it', 'assistant it is painted'], OLD = ['user mend the pier', 'assistant the pier is mended'];
  ok(same(d.stood, [...OLD, ...LAST]) && same(d.now, [LINE1, ...LAST]) && same(d.told, ['history-let-go']) && d.moved && d.loaded === false, 'a page was served first, with the old one\'s file and the new one\'s words under it: the step lets that list go, the line stands first, and the page is told and asks again', { stood: d.stood, now: d.now, told: d.told, moved: d.moved });
  ok(same(d.whole, [LINE1, 'user the first of all', 'assistant yes', ...LAST]) && d.marked === 0 && d.point === true, 'then it has the whole of the new conversation behind the line, from its own file; nothing of it is marked, and its words can be rewound to', { whole: d.whole, marked: d.marked, point: d.point });
  ok(Math.abs(d.cost - 0.5) < 1e-9 && Math.abs(COST.costShown(d.kept) - 0.5) < 1e-9, 'its cost is its own results\' alone', { cost: d.cost, kept: d.kept });
  const r = await drawnThen('boot-drawn-red', { HUBS: BEHIND('boot-behind') }); ok(same(r.now, [...OLD, ...LAST, LINE1.replace(d.c.A, r.c.A).replace(d.X, r.X)]) && r.marked === 4 && r.point === false && r.whole === null, 'RED (the line fed behind what stands): it is the last card, the new one\'s words pass for the old one\'s, and none of its prompts can be rewound to', { now: r.now, marked: r.marked, point: r.point });
  const RING = MC.load('src/session-store.js', anchored(read('src/session-store.js'), 'const parsed = sinceCleared(', 'const parsed = ((recs) => recs)(', 'the ring uncut'), 'ring-uncut'), u = await drawnThen('boot-uncut', { S: RING }); ok(same(u.now.slice(1), [...OLD, ...LAST]), 'RED (the program\'s last lines are taken whole): what was said before the clear stands under the line', u.now);
  const mute = await drawnThen('boot-mute-ring', { ring: () => ({ rawAsync: async () => { throw Object.assign(new Error('no ring'), { code: 'EIO' }); } }) }); ok(mute.loaded === false && mute.moved && same(mute.told, ['history-let-go']) && same(mute.whole, [LINE1.replace(d.c.A, mute.c.A).replace(d.X, mute.X), 'user the first of all', 'assistant yes', ...LAST]), 'its program\'s last lines cannot be read just then: the list is let go all the same, and the page\'s next ask has all of it', { told: mute.told, whole: mute.whole });
  const old = await drawnThen('boot-old-program', { share: false }); ok(old.cost === 0 && COST.costSince([]) === null && COST.costSince([ends(old.X, 2.5)]) === null && Math.abs(COST.costShown(COST.costSince([owns(old.X, 2.5, 0.5), owns(old.X, 3.5, 1)])) - 1.5) < 1e-9 && COST.costShown(COST.costSince([owns(old.X, 0.25, 0.25)])) === 0.25, 'a program too old to say each result\'s own share: counted from the step on', { cost: old.cost });
  // A LIST WHOSE OLDEST CARDS WENT (src/server/history-floor.js): a row of each stays, and the places of the others count on over them. Cleared live, by the clear's own line
  const cutThen = async (tag, { HUBS = null, NM = null } = {}) => {
    const c = await spoken(tag, HUBS ? { HUBS } : {}), X = cid('x'), mm = c.s._normalizer, rows = new ROWS.HistoryRows({ lead: 'sess-1:' }), gone = mm.messages.slice(0, 2), went = gone.every((m, i) => rows.stage(m, i)) && rows.commit() === 2 && gone[1].role === 'user'; c.s.clients = new Map(); c.s.cwd = CWD;
    if (NM) { NM.setClearedSource(c.store.cards); HR.wire({ activeSessions: c.w.active, createSessionMessages: readerOf(), harnessOf, rebuildHistory: NM.rebuildHistory, serverSetting: () => null, hosts: null }); }
    fileFor(c.A, [at(0, asks(c.A, 'mend the pier')), at(1, says(c.A, 'the pier is mended'))]); fileFor(X, [at(2, asks(X, 'paint it'))]); Object.assign(mm, { messages: mm.messages.slice(2), _headCut: 2, _leftRows: rows }); c.s._historyFloor = { at: 2, line: 1, file: 'f', epoch: 0 };
    const page = pageOn(c.s); await c.feed(clear(c.A, X), init(X), asks(X, 'paint it')); await quietly(() => page.drawn(HUBS ? 0 : 1)); await c.feed(says(X, 'it is painted')); const now = c.s._normalizer, plan = RD.rewindPlanOf(capsOf('claude').checkpoints, now.messages, gone[1].id, { rows: now._leftRows });
    return { went, line: `| ${c.A} «The pier» ${X}`, now: c.cards(now), told: page.got.map((x) => x.type), at: [now._headCut, now._leftRows ? now._leftRows.n : null, c.s._historyFloor], known: plan.reason !== 'target-not-found' };
  };
  const MODEL = 'system Model: claude-opus-4-1', q = await cutThen('cut-list'), qr = await cutThen('cut-list-red', { HUBS: cutOf(STAND, 'if (s._normalizer && s._normalizer._headCut > 0) late = true;', '', 'a-cut-list-goes-on') });
  ok(q.went && same(q.now, [q.line, MODEL, ...LAST]) && same(q.told, ['history-let-go']) && same(q.at, [0, null, null]) && !q.known, 'the oldest cards of a long chat had gone from its list, and it is cleared: the list is drawn anew at once, so nothing of the one before is counted or rewound to any more', q);
  ok(qr.went && qr.at[0] === 2 && qr.at[1] === 2 && same(qr.now, [OLD[1], qr.line, ...LAST]) && qr.known, 'RED (that list goes on): the rows of the one before stay under the new one, whose first place is behind them, and a prompt of the one before is still one to go back to', qr);
  const qt = await cutThen('cut-list-untimed', { NM: MC.load('src/normalizers.js', anchored(read('src/normalizers.js'), 'isClearedCard(due[0]) || (', '(', 'the line by a time'), 'line-by-a-time') }); ok(same(qt.now, [MODEL, qt.line, ...LAST]), 'RED (the line laid before the first record that says a time): what its program said of itself first, with no time, stands above the line', qt.now);
  // AN ATTACH THAT WAITS WHILE THE CHAT IS CLEARED, over the hub's own door: it is cleared inside the read. `loaded`: a page that attaches again, to a list that stands
  const inside = async (tag, { WSH, loaded = false } = {}) => {
    const d = await spoken(tag), x = cid('n'); d.s.cwd = CWD; d.s.clients = new Map(); fileFor(d.A, [at(0, asks(d.A, 'mend the pier')), at(1, says(d.A, 'the pier is mended'))]); fileFor(x, [at(2, asks(x, 'paint it')), at(3, says(x, 'it is painted', { model: 'claude-haiku-4-5' }))]);
    if (!loaded) { d.s._historyLoaded = false; d.s._normalizer = N.createMessageManager('claude', 'sess-1'); } let first = true;
    const reader = (s, id, o) => { const r = readerOf()(s, id, o), real = r.rawAsync.bind(r); r.rawAsync = async (how) => { const got = await real(how); if (first) { first = false; await d.feed(clear(d.A, x)); } return got; }; return r; };
    const a = await quietly(() => doorOf(d.w.active, { WSH, reader }).attach('sess-1')); return { list: d.cards({ messages: a.messages || [] }), of: (a.chatStatus || {}).model || null, line: `| ${d.A} «The pier» ${x}`, once: !first };
  };
  const i1 = await inside('cleared-inside'), i2 = await inside('cleared-inside-red', { WSH: cutOf(DOOR, '!settleSaid && sm.readOfAnother?.(); j++', '!settleSaid && false; j++', 'read-once') });
  ok(i1.once && same(i1.list, [i1.line, 'user paint it', 'assistant it is painted']) && i1.of === 'claude-haiku-4-5' && i2.once && J(i2.list).includes('mend the pier'), 'a page asks for the list, and the chat is cleared while its file is read: the page is answered with the new conversation (RED, read once: with the file of the one before)', { i1, i2: i2.list });
  const l1 = await inside('cleared-inside-loaded', { loaded: true }), l2 = await inside('cleared-inside-loaded-red', { loaded: true, WSH: cutOf(DOOR, 'const another = sm.readOfAnother?.() === true;', 'const another = false;', 'its-status-stands') });
  ok(l1.once && l1.of === 'claude-haiku-4-5' && l2.once && l2.of === 'claude-opus-4-1' && same(l1.list.slice(-1), [l1.line]), 'a page that attaches again to a list that stands: what is said of the conversation, its model among it, is read of the new one too (RED: of the one before)', { l1, l2: l2.of });
  // …and the reader by itself: what it read is the old one's file
  const c = await spoken('reads-then-cleared'), N1 = cid('n'); c.s.cwd = CWD; fileFor(c.A, [at(0, asks(c.A, 'mend the pier')), at(1, says(c.A, 'the pier is mended'))]); fileFor(N1, [at(2, asks(N1, 'paint it'))]); const sm = S0(c.s, 'sess-1'); await sm.rawAsync(); const own = [sm.readId === c.A, sm.readOfAnother()], words = () => J(sm.raw()).includes('mend the pier'), held = words();
  await c.feed(clear(c.A, N1)); const gone = sm.readOfAnother(); await sm.rawAsync(); const recs = sm.raw();
  ok(same(own, [true, false]) && held && gone && sm.readId === N1 && !sm.readOfAnother() && !words() && J(recs).includes('paint it'), 'an attach read the old one\'s file, and the chat is cleared before its list is made: the reader says so once, and reads the new one\'s', { own, gone, id: sm.readId === N1 });
  const named = c.s.claudeSessionId; c.s.claudeSessionId = c.s.backendSessionId = cid('fork'); const other = sm.readOfAnother(); c.s.claudeSessionId = c.s.backendSessionId = named; ok(other === false, 'an id that changed with nothing let go (a fork that has its own by now): what was read stands', other);
  await quietly(() => N.rebuildHistory(c.s, 'sess-1', [at(0, asks(c.A, 'mend the pier'))], { of: c.A })); const whose = c.cards(); await quietly(() => N.rebuildHistory(c.s, 'sess-1', [at(0, asks(c.A, 'mend the pier'))])); const anybody = c.cards();
  ok(same(whose, ['user mend the pier']) && anybody.length === 2 && anybody[0].startsWith('| '), 'and a list made of records that are named as the old one\'s has no line above them (RED, not named: they stand under the line, as the new one\'s)', { whose, anybody });
  // a list that begins farther down in its file, and leaves no card to its older pages: what those bring comes to stand above the line, so it does not say that the clear was here
  const S1 = MC.load('src/normalizers.js', anchored(read('src/normalizers.js'), '(isClearedCard(c)) due[k] = { ...c, record: { ...c.record, begun: true } };', '(false) due[k] = c;', 'the clear was here'), 'the-clear-was-here'); S1.setClearedSource(c.store.cards);
  const said = async (byte, NM = N) => { const r = S0(c.s, 'sess-1'), m = NM.createMessageManager('claude', 'view-3'); await r.rawAsync(); const whole = r._residentStart.byte; if (byte) r._residentStart = { ...r._residentStart, byte }; await quietly(() => NM.convertWithCards(m, r.raw(), NM.browserCardsFor({ conversationId: N1 }))); const b = m.messages[0].content[0]; return [whole, b.say, b.params.begun === true, b.text.split('. ')[0]]; };
  const b1 = await said(0), b2 = await said(512), b3 = await said(512, S1);
  ok(same(b1, [0, 'cleared', false, 'Cleared']) && same(b2, [0, 'cleared', true, 'This conversation began at a clear']) && same(b3, b1), 'drawn from the beginning of its file, the line says «Cleared»; from farther down, with older cards still to come above it, that the conversation began at a clear (RED: it says that the clear was in the middle)', { b1, b2, b3 });
  // the wrapper's side file, as the readers of the hub take it: the steps of the one before are not the new one's
  const side = path.join(ROOT, 'sess-1.json'), steps = (S = SS) => { const x = readerOf(S)(c.s, 'sess-1'); return x.taskState().todos.length; }; fs.writeFileSync(side, J({ startedAt: 1, goal: 'the pier', goalSetAt: 2, todos: [{ content: 'planks', status: 'in_progress' }] }));
  // (the start's own fold of what it read lies inside the hub's closure: its text, over the product's own helpers)
  const B = require('../src/server/boot-restore.js'), brT = read('src/server/boot-restore.js'), foldAt = brT.indexOf('function wrapperReadFold('), foldT = brT.slice(foldAt, brT.indexOf('\n}\n', foldAt) + 2);
  const fold = (text) => new Function('sideSince', 'sideTurn', 'resumeLoadingOf', 'restoreBufOf', 'answersOf', 'require', `${text}\nreturn wrapperReadFold;`)(WC.sideSince, require('../src/turn-state.js').sideTurn, B.resumeLoadingOf, B.restoreBufOf, B.answersOf, require)({ mode: 'chat', letGoAt: c.s._letGoAt }, { buf: null, sidecar: side }, fs.readFileSync(side, 'utf8'), null), T1 = steps(), T2 = steps(MC.load('src/session-store.js', anchored(read('src/session-store.js'), 'const wMeta = sideSince(this.wrapperMeta(), this._session && this._session._letGoAt);', 'const wMeta = this.wrapperMeta();', 'steps as they are'), 'steps-as-they-are'));
  const f1 = fold(foldT), f2 = fold(anchored(foldT, "sideSince(JSON.parse(sidecarText), sessionMode === 'chat' ? meta.letGoAt : 0)", 'JSON.parse(sidecarText)', 'side-as-it-is')), of = (x) => [x.wrapperGoal || null, (x.wrapperTodos || {}).total || 0]; fs.rmSync(side);
  ok(T1 === 0 && T2 === 1 && same(of(f1), [null, 0]) && of(f2)[0] === 'the pier', 'an older wrapper\'s side file, read for the list of steps and at a start of the hub: neither the steps nor the goal of the one before (RED twice, taken as it is)', { T1, T2, f1: of(f1), f2: of(f2) });
}
{
  // a disk that does not answer for one chat's file keeps the terminals of that start waiting for no longer than a look
  const MUTE = 'new Promise(() => { }).catch(', stuck = async (tag, to) => { const c = await spoken(tag, { HUBS: cutOf(STAND, 'within(chatBack(id, s).catch(', to, tag) }); c.s._lockSaidId = cid('x'); c.s._cliSaidId = null; let over = false; await quietly(async () => { SW.current().askAll().then(() => { over = true; }); await c.w.clk.pass(4900); const early = over; await c.w.clk.pass(60000); c.over = [early, over]; }); return c.over; };
  const s1 = await stuck('boot-mute', `within(${MUTE}`), s2 = await stuck('boot-mute-red', `((p) => p)(${MUTE}`); ok(same(s1, [false, true]) && same(s2, [false, false]), 'one chat\'s file does not answer: the start goes on to the terminals behind its bound (RED, with no bound: it never does)', { s1, s2 });
}

console.log('— ⑦ THE LINE, AND WHAT STANDS ABOVE IT');
{
  const c = await spoken('line'), X = cid('x'); c.s._normalizer._goalState = { goal: 'the pier' }; c.ops.length = 0; await c.feed(clear(c.A, X)); const mm = c.s._normalizer, at = mm.messages.findIndex((m) => (m.content || [])[0] && m.content[0].say === 'cleared'), above = mm.messages.slice(0, at);
  ok(at === mm.messages.length - 1 && at > 0 && c.cards()[at] === `| ${c.A} «The pier» ${X}`, 'one line behind what stands there, with the id and the name of the conversation before it and the id of the one that begins', c.cards());
  const mine = above.find((m) => m.role === 'user'), point = (m) => RD.rewindPointOf(capsOf('claude').checkpoints, m);
  ok(above.every((m) => m.beforeClear === true && m.srcLine == null) && mm.messages[at].beforeClear !== true, 'each card above it says that it is of the one before, and has no place in the new one\'s file', above.map((m) => [m.role, m.beforeClear, m.srcLine]));
  ok(point({ ...mine, beforeClear: undefined }) === true && point(mine) === false, 'and none of them is a point to rewind to: this window\'s program does not hold it any more', { before: point({ ...mine, beforeClear: undefined }), now: point(mine) });
  ok(c.ops.some((o) => o.op === 'create' && o.message && o.message.content[0].say === 'cleared') && c.ops.some((o) => o.op === 'meta' && o.subtype === 'todos' && same(o.data, [])), 'the open pages hear of the line and of the empty list of steps', c.ops.map((o) => [o.op, o.subtype || null]));
  ok(mm.recordsFromStart === true && !mm._goalState && mm.olderDues === null, 'the list stands as one that began with the new conversation: no older page, no goal', { whole: mm.recordsFromStart, goal: mm._goalState });
  const cost = () => { const st = mm.costState(); return st ? st.done + (st.last || 0) : null; }, nought = cost(); await c.feed(asks(X, 'paint it'), says(X, 'done'), ends(X, 2.5)); const goesOn = cost();
  ok(nought === 0 && Math.abs(goesOn - 0.5) < 1e-9 && c.w.records.get('cw-sess-1').costKept.done === -2, 'it has cost nothing yet, and then its own share of the program\'s running total; the record holds that for a start of the hub', { nought, goesOn, kept: c.w.records.get('cw-sess-1').costKept });
  const restarts = await (async () => { const d = await spoken('line-cost'), x = cid('x'); await d.feed(clear(d.A, x), says(x, 'a word'), ends(x, 0.25)); const st = d.s._normalizer.costState(); return st.done + st.last; })(); ok(Math.abs(restarts - 0.25) < 1e-9, 'a program whose total begins anew at a clear: that total', restarts);
  // the order of the lines as Claude Code 2.1.358 writes them behind a typed clear (主开发 r17985): the clear's own, the start call, a turn's first line and a result, with no turn between them
  const q = await spoken('line-order'), N1 = cid('n1'); await q.feed(clear(q.A, N1)); await q.w.start('sess-1', N1, 'clear'); await q.feed(init(N1), { ...ends(N1, 2), num_turns: 0 }); await q.pass(2000);
  ok(same(q.stands(), [N1, null, true]) && same(q.has(N1), [[], null]) && q.cards().at(-1) === `| ${q.A} «The pier» ${N1}` && q.s._normalizer.initsHeard === 2, 'the program\'s own lines behind a clear are nobody\'s word: the new one waits for its first still, and is in no group yet; the line is the last card, for its first record says what the one before said, and such a record makes none (row B-54e3)', { now: q.stands(), has: q.has(N1), last: q.cards().slice(-2), heard: q.s._normalizer.initsHeard });
  await q.feed({ ...init(N1), model: 'claude-haiku-4-5' }); const byModel = q.cards().at(-1); await q.feed({ ...init(N1), tools: ['Lamp'] });
  ok(byModel === `| ${q.A} «The pier» ${N1}` && same(q.cards().slice(-2), [byModel, 'system Model: claude-opus-4-1']) && same(q.stands(), [N1, null, true]), '…nor does one that differs in the model alone (test-first-record: the pages hear that by the hub\'s own words); one whose tools changed has its card, under the line, and is nobody\'s word either', { byModel, now: q.stands(), last: q.cards().slice(-2) });
  // before a word
  const e = await chat('line-empty'), Y = cid('y'), Z = cid('z'); await e.feed(clear(e.A, Y)); const none = e.cards(); await e.feed(says(Y, 'hello'), clear(Y, Z)); const one = e.cards();
  ok(same(none, []) && one.at(-1) === `| ${Y} «The pier» ${Z}` && one.length === 2 && idOf(e.s) === Z, 'cleared before its first word there is no conversation a person would open, and no line; the next one has it', { none, one });
  const t = await spoken('line-twice'), P = cid('p'), Q = cid('q'); await t.feed(clear(t.A, P)); await t.feed(clear(P, Q)); const lines = t.cards().filter((x) => x.startsWith('| '));
  ok(same(lines, [`| ${t.A} «The pier» ${P}`, `| ${t.A} «The pier» ${Q}`]) && t.store.cards({ conversationId: Q })[0].record.before.id === t.A, 'cleared twice with no word between: both lines open the one that was spoken to, never the empty one', lines);
  const RMM = cutOf(MANAGER, 'for (const m of line ? this.messages.slice(0, this.messages.indexOf(line)) : this.messages.filter((x) => !this._afloat.includes(x))) { m.beforeClear = true; if (Number.isFinite(m.srcLine)) m.srcLine = null; }', '', 'nothing-says-so'), r = new RMM.MessageManager('sess-1'); r.processLive(says(c.A, 'above')); r.processLive(LINE.recordOf({ id: X, before: c.A, name: 'x' }));
  ok(r.messages.length === 2 && r.messages[0].beforeClear === undefined, 'RED (a list that marks nothing): the cards above pass for the new conversation\'s', r.messages.map((m) => m.beforeClear));
}
{
  // what a search finds (the real index and its worker, over an index of its own): a word said before the clear and not in the index yet as it came, and one whose row could not follow its card's new name, are never the new conversation's; and a card
  // of a group that is kept for the older pages is found with the conversation it was shown to: the kept ones of the new one count from one again
  const GC = require('../src/group-card.js'), keeps = (mm, count, text) => { const at = Date.now(), group = { id: 'g-0000000a', name: 'the shed', at, from: 'Ada' }, D = mm.olderDues = new N.Dues(); mm.artifactSlab = { slabFirstAt: 1, slabLastAt: 1 }; D.rev = count; D.set(GC.cardId('sess-1', group), { id: GC.cardId('sess-1', group), c: GC.ringCards([{ k: GC.cardKey(group), at, card: { fromName: 'Ada', text, group, shownAt: at } }])[0], at, came: at }); };
  const SEARCH = 'src/server/search-index.js', WORKER = 'src/search-index-worker.js', MOVE = "function rekeyMessages({ sid, host = '', moves = [] } = {}) {\n", workerFile = MC.write(WORKER, anchored(read(WORKER), MOVE, `${MOVE}  throw new Error('this worker moves no row');\n`, 'no-move'), 'no-move');
  const finds = async (tag, SI = require('../src/server/search-index.js')) => {
    const homeDir = path.join(ROOT, tag, 'home'), dataDir = path.join(ROOT, tag, 'data'); for (const d of [homeDir, dataDir]) fs.mkdirSync(d, { recursive: true });
    const c = await spoken(tag), X = cid('x'), ix = SI.create({ dataDir, homeDir, workerFile, log: { log: stub, warn: stub, error: stub }, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 0 });
    const hits = async (q = 'lantern') => ((await ix.search({ q })).hits || []).map((h) => (h.sid === c.A ? 'before' : h.sid === X ? 'new' : h.sid)).sort(), until = async (is) => { for (let i = 0; i < 1500; i++) { if (await is()) return true; await new Promise((r) => { setTimeout(r, 4); }); } return false; };
    const have = async (last) => ((await until(async () => (await hits(last)).length > 0)) ? hits() : 'not in time');   // (rows go to the worker in one line: the last word is in ⇒ so is all before it)
    const held = setInterval(() => { }, 1000);   // (the index holds no process open by itself)
    try {
      ix.start(); await c.feed(asks(c.A, 'light the lantern'), says(c.A, 'the lantern is burning'), ends(c.A, 3)); keeps(c.s._normalizer, 40, 'a lantern in the shed'); ix.noteLive(c.s); const out = [await have('burning')];
      await c.feed(asks(c.A, 'one more lantern'), says(c.A, 'two of a kind'), ends(c.A, 4), clear(c.A, X), asks(X, 'a lantern for the buoy'), says(X, 'it hangs'), ends(X, 5)); ix.noteLive(c.s); out.push(await have('buoy'));
      const above = c.s._normalizer.messages.find((m) => m.beforeClear === true && J(m.content).includes('light the lantern')); ix.noteRekeys(c.s, [{ from: 'sess-1:h:gone', to: above.id }]); out.push(await until(() => (ix.stats().moveFailed || 0) >= 1));
      await c.feed(asks(X, 'and a lantern for the mole'), says(X, 'that too'), ends(X, 6)); keeps(c.s._normalizer, 0, 'a lantern in the boathouse'); ix.noteLive(c.s); out.push(await have('mole')); return out;
    } finally { clearInterval(held); await ix.close({ final: true }); }
  };
  const own = await finds('search'), asks0 = await finds('search-red-1', cutOf(SEARCH, 'if (m.beforeClear === true) return false;', '', 'it-asks-nothing')), counted = await finds('search-red-2', cutOf(SEARCH, 'aside: mm.olderDues ? cur.aside || 0 : 0,', 'aside: cur.aside || 0,', 'the-count-goes-on'));
  const were = ['before', 'before', 'before'], first = [were, [...were, 'new'], true];
  ok(same(own, [...first, [...were, 'new', 'new', 'new']]), 'a search finds each word with the conversation it was said to, also one on a card kept for the older pages; one said in the moment before the clear is not the new one\'s (it is read from the file of the one before)', own);
  ok(same(asks0[1], [...were, 'new', 'new']), 'RED (the index asks no card whose it is): words of the conversation before are found in the new one', asks0);
  ok(same(counted, [...first, [...were, 'new', 'new']]), 'RED (the count of the kept cards goes on over a clear): a card the new conversation keeps for its older pages is not found', counted);
  // …and THE CLEAR AS THE FIRST THING THE INDEX HEARS of a list drawn from its file (the hub has just started, the person opens the chat and types /clear): that first walk asks the index which cards stand there (row B-07ae), under the new one's name
  const firstHeard = async (tag, SI = require('../src/server/search-index.js')) => {
    const homeDir = path.join(ROOT, tag, 'home'), dataDir = path.join(ROOT, tag, 'data'); for (const d of [homeDir, dataDir]) fs.mkdirSync(d, { recursive: true });
    const c = await spoken(tag), X = cid('x'), ix = SI.create({ dataDir, homeDir, workerFile, log: { log: stub, warn: stub, error: stub }, exitHook: false, bootDelayMs: 1e9, liveDebounceMs: 0 }), until = async (is) => { for (let i = 0; i < 1500; i++) { if (await is()) return true; await new Promise((r) => { setTimeout(r, 4); }); } return false; };
    const hits = async (q) => ((await ix.search({ q })).hits || []).map((h) => (h.sid === X ? 'new' : h.sid === c.A ? 'before' : h.sid)), held = setInterval(() => { }, 1000);
    try {
      ix.start(); await quietly(() => N.rebuildHistory(c.s, 'sess-1', [{ ...asks(c.A, 'light the lantern'), timestamp: '2026-12-26T10:00:00.000Z' }, { ...says(c.A, 'the lantern is burning'), timestamp: '2026-12-26T10:00:05.000Z' }], { fromStart: true }));
      const new_ = !c.s._searchIx, drawn = c.cards(); await c.feed(clear(c.A, X)); ix.noteLive(c.s); const walked = await until(() => !!c.s._searchIx && c.s._searchIx.walking === false);
      await c.feed(asks(X, 'a lantern for the buoy'), says(X, 'it hangs'), ends(X, 5)); ix.noteLive(c.s); const came = await until(async () => (await hits('hangs')).length > 0);
      return { new_, drawn: drawn.length, above: c.s._normalizer.messages.filter((m) => m.beforeClear === true).length, walked, came, hits: await hits('lantern') };
    } finally { clearInterval(held); await ix.close({ final: true }); }
  };
  const heard1 = await firstHeard('search-first'), all1 = await firstHeard('search-first-red', cutOf(SEARCH, ' && m.beforeClear !== true && mayStand(m)', ' && mayStand(m)', 'asks-for-all')), scene1 = { new_: true, drawn: 2, above: 2, walked: true, came: true };
  ok(same(heard1, { ...scene1, hits: ['new'] }), 'the clear is the first thing the index hears of a list drawn from its file: only what was said to the new conversation is found in it', heard1);
  ok(same(all1, { ...scene1, hits: ['new', 'new', 'new'] }), 'RED (the first walk asks for every card): the index has none of those above the line under the new name, so all their words are written as the new conversation\'s', all1);
}

console.log('— ⑧ THE SAME LIST DRAWN ANEW');
{
  const c = await spoken('anew'), X = cid('x'); await c.feed(clear(c.A, X)); const file = [{ ...asks(X, 'paint it'), timestamp: '2026-12-26T10:00:00.000Z' }, { ...says(X, 'it is painted'), timestamp: '2026-12-26T10:00:05.000Z' }];
  await quietly(() => N.rebuildHistory(c.s, 'sess-1', file, { fromStart: true })); const drawn = c.cards();
  ok(same(drawn, [`| ${c.A} «The pier» ${X}`, 'user paint it', 'assistant it is painted']), 'the line stands first of all, before the new conversation\'s own first card, and nothing of the one before is drawn', drawn);
  // a view of that conversation in a window of its own
  const mm = N.createMessageManager('claude', 'view-1'); await quietly(() => N.convertWithCards(mm, file, N.browserCardsFor({ conversationId: X }))); const older = N.createMessageManager('claude', 'view-2'); await quietly(() => N.convertWithCards(older, [asks(c.A, 'mend the pier')], N.browserCardsFor({ conversationId: c.A })));
  ok(c.cards(mm)[0] === drawn[0] && c.cards(mm).length === 3 && same(c.cards(older), ['user mend the pier']), '…and so in a view of its history; the one before has no such line', { view: c.cards(mm), older: c.cards(older) });
  // the ring of the program's lines, and the wrapper's side file, hold both
  const P = { type: 'control_request', request_id: 'r1' }, ring = [says(c.A, 'one'), P, clear(c.A, X), says(X, 'two')], kept = WC.sinceCleared(ring, c.s);
  ok(same(kept, [ring[1], ring[3]]) && same(WC.sinceCleared(ring, { claudeSessionId: c.A }), ring), 'of the program\'s last lines those behind the clear are the new one\'s, and a question that is still open; a window that was not cleared has them all', kept.map((x) => x.type));
  const RUNS = { type: 'system', subtype: 'background_tasks_changed', tasks: [{ task_id: 'b1', task_type: 'local_bash', description: 'the tide' }] }, on = [says(c.A, 'one'), RUNS, clear(c.A, X), says(X, 'two')], runs = WC.sinceCleared(on, c.s), unsaid = cutOf('src/window-conversation.js', ' || runsOn(r)', '', 'what-runs-is-dropped').sinceCleared(on, c.s);
  ok(same(runs, [RUNS, on[3]]) && same(unsaid, [on[3]]), 'nor is its word of what runs in the background lost, which it says again only when that changes (RED, dropped with the rest: a list drawn anew would not know that a command still runs)', { runs: runs.map((x) => x.subtype || x.type), unsaid: unsaid.map((x) => x.subtype || x.type) });
  // WHAT STILL WAITS (主开发 r18599): while a turn ran a person sent /clear and two tasks behind it. The first ran in the new conversation, its file has it; then the hub starts again and draws the list from that file and the program's last lines
  const PIC = { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'iVBORw0KGgo' } }, T = (n) => `2026-12-26T10:00:0${n}.000Z`, row = (id) => ({ id: `q-${id}`, msgId: id, preview: id, text: id, ts: 1, kind: 'user', from: null }), queue = (...ids) => ({ type: 'queue_changed', items: ids.map(row) });
  const typed = (id, n, ...more) => [{ type: 'user', message: { role: 'user', content: [{ type: 'text', text: id }, ...more] }, msgId: id, cliUuid: uid(), handNo: 0, _fromWebui: true, webui_copy: true, timestamp: T(n) }, { type: 'queued_input', msg_id: id, turn_id: null }];
  const waiting = (tag, since, S = SS, M = null) => {
    const d = cid(tag), first = typed('task one', 2), own = { ...asks(d, 'task one'), uuid: first[0].cliUuid, timestamp: T(5) }, answer = { ...says(d, 'one is done'), timestamp: T(6) }, f = path.join(process.env.HOME, '.claude', 'projects', CWD.replace(/[/._]/g, '-'), `${d}.jsonl`); fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, (since ? [own, answer] : []).map((r) => J({ ...r, sessionId: d, cwd: CWD }) + '\n').join(''));
    const buffer = [asks(c.A, 'mend the pier'), says(c.A, 'the pier is mended'), queue('/clear'), ...first, queue('/clear', 'task one'), ...typed('task two', 3, PIC), queue('/clear', 'task one', 'task two'), queue('task one', 'task two'), clear(c.A, d), ...(since ? [queue('task two'), own, answer] : [])].map((r) => J(r) + '\n').join('');
    const list = M ? new M(tag) : N.createMessageManager('claude', tag); list.convertHistory(new S.SessionMessages({ cwd: CWD, backend: 'claude', mode: 'chat', claudeSessionId: d, backendSessionId: d, buffer }, tag).raw()); return { cards: c.cards(list), strip: (list._queue || []).map((x) => x.msgId), pictures: list.messages.filter((x) => x.webuiMsgId === 'task two' && J(x.content).includes('"image"')).length };
  };
  const behindOne = waiting('waits-later', true), rightThen = waiting('waits-at-once', false), LEAVES = MC.load('src/session-store.js', anchored(read('src/session-store.js'), 'session, owedIn);', 'session);', 'what waits is not asked for'), 'what-waits-left'), lost = waiting('waits-red', true, LEAVES), lostAll = waiting('waits-red-at-once', false, LEAVES);
  ok(same(behindOne, { cards: ['user task one', 'assistant one is done', 'user task two'], strip: ['task two'], pictures: 1 }) && same(rightThen, { cards: ['user task one', 'user task two'], strip: ['task one', 'task two'], pictures: 1 }), 'a message that still waits, typed before the clear, has its card in the list drawn anew, with its picture, below what ran, and its row in the strip; one that ran is there once, and nothing else of the one before', { behindOne, rightThen });
  const BARE = cutOf('src/message-manager.js', "if (!this._queuePublished) this._queuePublished = (records || []).some((r) => !!r && r.type === 'queue_changed');", '', 'the-queue-is-not-known'), stray = waiting('waits-stray', true, SS, BARE.MessageManager || BARE);
  ok(same(stray.cards, ['system Queued — runs after the current turn', ...behindOne.cards]), 'RED (the list does not look whether its wrapper publishes the queue): a line «Queued» of its own stands above everything', stray.cards);
  ok(same(lost, { cards: ['user task one', 'assistant one is done'], strip: ['task two'], pictures: 0 }) && same(lostAll, { cards: [], strip: [], pictures: 0 }), 'RED (what waits is left out with the rest): its row stands without a card, and right behind the clear nothing says that anything waits', { lost, lostAll });
  // cleared while the list of the one before is in the making (a page has just asked for it): that list is empty until its first card is laid, and yet a conversation was led there
  const inMaking = async (tag, STOREM = LINE) => { const d = await spoken(tag, { STOREM }), x = cid('x'); await quietly(async () => { const p = N.rebuildHistory(d.s, 'sess-1', [asks(d.A, 'mend the pier'), says(d.A, 'the pier is mended')], { of: d.A, fromStart: true }), empty = d.cards().length, q = d.feed(clear(d.A, x), asks(x, 'paint it')); await p; await q; d.empty = empty; }); return [d.empty, d.cards(), `| ${d.A} «The pier» ${x}`]; };
  const HAD = ['user mend the pier', 'assistant the pier is mended'], m1 = await inMaking('in-the-making'), m2 = await inMaking('in-the-making-red', cutOf(STORE, 'late || !!session._rebuildQueue || !nothingSaid(mm)', 'late || !nothingSaid(mm)', 'an-empty-list-is-no-talk'));
  ok(m1[0] === 0 && same(m1[1], [...HAD, m1[2], 'user paint it']) && m2[0] === 0 && same(m2[1], [...HAD, 'user paint it']), 'cleared while the list is being drawn: the line comes behind the cards of the one before (RED, an empty list taken for one with no word in it: no line at all)', { m1, m2: m2[1] });
  // VibeSpace's own notices stand in no file, so the window keeps them: those of the one before are not laid under the line, but one that waits for a press is
  const notices = async (tag, HUBS = SW) => {
    const d = await spoken(tag, { HUBS }), x = cid('x'), own = (text, more = {}) => N.feedPeerCard(d.s, { fromName: 'VibeSpace', text, kind: 'notification', ...more }); own('the pier went to another account'); own('a reset is on offer', { resetCredit: { available: 1, mode: 'ask', accountKey: 'acc-p' } });
    await d.feed(clear(d.A, x)); const r = d.s._noticeCards, holds = r && [r.list.length, r.dropped, r.bytes === r.list.reduce((n, e) => n + e.size, 0)]; own('the boat is new'); await quietly(() => N.rebuildHistory(d.s, 'sess-1', file, { fromStart: true })); const all = J(d.s._normalizer.messages.map((m) => m.content));
    return { holds, first: d.cards()[0].startsWith('| '), shown: ['another account', 'on offer', 'the boat is new'].map((w) => all.includes(w)) };
  };
  const n1 = await notices('own-notices'), n2 = await notices('own-notices-red', cutOf(STAND, "f === '_noticeCards' ? waitingOf(s[f]) : ", "f === '_noticeCards' ? s[f] : ", 'every-notice-stays'));
  ok(n1.first && same(n1.holds, [1, 0, true]) && same(n1.shown, [false, true, true]) && same(n2.shown, [true, true, true]), 'a notice of VibeSpace said before the clear is not drawn under the line, one that waits for a press still is, and one said since (RED, all of them kept: the old one stands in the new conversation)', { n1, n2 });
  const SIDE = { startedAt: 100, goal: 'the pier', goalStatus: 'active', goalSetAt: 150, todos: [{ content: 'a' }], streaming: true }, old = WC.sideSince(SIDE, 200), heard = WC.sideSince({ ...SIDE, clearedAt: 200 }, 199), later = WC.sideSince({ ...SIDE, goalSetAt: 250 }, 200);
  ok(old.goal === null && same(old.todos, []) && old.streaming === true && later.goal === 'the pier' && heard.goal === 'the pier' && WC.sideSince(SIDE, 0) === SIDE, 'an older wrapper that did not hear the clear: its goal and its steps are the one\'s before, but a goal set since; what it says of the turn stands', { old, later: later.goal });
}

console.log('— ⑨ THE STORE OF THE LINE');
{
  const dir = path.join(ROOT, 'store'), file = path.join(dir, 'cleared-lines.json'), open = (o = {}) => LINE.create({ dataDir: dir, writer: atOnce, log: stub, now: () => 5, ...o }), A = cid('a'), B = cid('b'), C = cid('c'), D = cid('d');
  const one = open(), first = one.note(B, { before: A, name: 'N'.repeat(400) }), skip = one.note(C, { before: B, spoken: false }), none = one.note(D, { before: cid('x'), spoken: false }); one.stop();
  ok(first.before.id === A && first.before.name.length === LINE.NAME_MAX && skip.before.id === A && none === null, 'a line names the one before; where nobody spoke to that one, the one before it; with none at all there is no line', { skip: skip.before.id, none });
  const two = open(), back = two.cards({ conversationId: B })[0]; two.stop(); ok(!!back && back.type === 'cleared' && back.record.uuid === `vscleared-${B}` && same(two.cards({ conversationId: A }), []) && same(two.cards({ session: { _nobody: { named: C } } }).length, 1), 'after a start of the hub it is there again, by the conversation, by a window that holds it and by one that is nobody for a moment', back || null);
  ok(same([two.begun({ claudeSessionId: B }), two.begun({ _nobody: { named: C } }), two.begun({ claudeSessionId: A }), two.begun(null)], [{ of: B, before: A }, { of: C, before: A }, null, null]) && read('src/ws-handler.js').includes("begunAtClear: require('./server/cleared-line.js').begunAtClear(session),"), 'a page that attaches is told in two ids that the conversation of this window began at a clear, and behind which one: the line itself may lie above what it is handed', true);
  fs.writeFileSync(file, '{"v":1,"lines":[{"id":"' + B + '","before":"' + B + '","at":1},{"id":"../x","before":"' + A + '","at":1},{"id":"' + C + '","before":"' + A + '","at":"x"}]}'); const odd = open(); ok(same([B, C, '../x'].map((x) => odd.cards({ conversationId: x }).length), [0, 0, 0]), 'a line that names itself, a path or no moment is none', true); odd.stop();
  fs.rmSync(file); fs.mkdirSync(file); const said = [], held = open({ log: (l) => said.push(l) }), mem = held.note(B, { before: A, name: 'pier' }); ok(!!mem && held.cards({ conversationId: B }).length === 1 && said.length === 1 && fs.statSync(file).isDirectory(), 'its file cannot be read: that is said once, the line stands in memory, and nothing is written over the file', said); held.stop(); fs.rmdirSync(file);
  let last = null; const many = open({ writer: { dirty: (_file, { produce }) => { last = produce; } } }); for (let i = 0; i < LINE.MAX + 3; i++) many.note(`conv-${String(i).padStart(6, '0')}`, { before: A }); ok(many.cards({ conversationId: 'conv-000002' }).length === 0 && many.cards({ conversationId: 'conv-000003' }).length === 1 && JSON.parse(last()).lines.length === LINE.MAX, `it holds ${LINE.MAX}, and those noted first go`, true); many.stop();
  const red = cutOf(STORE, 'const was = spoken ? null : rows.get(before)', 'const was = null', 'an-empty-one-is-named').create({ dataDir: path.join(ROOT, 'store-red'), writer: atOnce, log: stub }); red.note(B, { before: A }); ok(red.note(C, { before: B, spoken: false }) === null, 'RED (the one before is not asked for): cleared twice, and the way back is gone', true); red.stop();
}

console.log('— ⑩ A CHAT ON A PAIRED MACHINE');
{
  let asked = 0; const c = await spoken('there', { win: { host: 'm1' } }); c.w.parts.deviceOf = () => { asked++; return null; }; const X = cid('x'); await c.feed(clear(c.A, X)); const t = hubAgain(c.w, 'sess-1'); await quietly(async () => { const p = SW.current().askAll(); await c.w.clk.pass(2000); await p; });
  ok(idOf(c.s) === X && idOf(t) === X && asked === 0, 'the same by the same line: its machine is not asked, nor after a start of the hub', { now: idOf(c.s), again: idOf(t), asked });
}
console.log('— ⑪ WHAT ITS PROGRAM WAITS FOR, IN FOR YOU');
{
  // as server.js wires it (src/server/window-standing.js wire), over the real store of For you and the real closer of a helper's items (src/server/helper-asks.js): a helper that still runs asks, and the chat is cleared before anybody answers
  const { UserTodoManager } = require('../src/user-todos.js'), ASKS = require('../src/server/helper-asks.js'), H = require('../src/helper-ask.js'), keyOf = (s, id) => (idOf(s) ? 'claude:' + idOf(s) : `webui:${id}`);
  const run = async (tag, { HUBS = SW, out = true } = {}) => {
    const c = await spoken(tag), dataDir = path.join(ROOT, tag, 'cards'), st = { out, held: false }; fs.mkdirSync(dataDir, { recursive: true });
    const cards = new UserTodoManager({ dataDir, expirySweepMs: 0 }), no = () => { if (st.held) throw Object.assign(new Error('held unread'), { code: 'store_unread' }); }, seen = { rekey: (...a) => { no(); return cards.rekey(...a); }, parkedAsksTo: (...a) => { no(); return cards.parkedAsksTo(...a); } };
    const w = HUBS.wire({ ...c.w.reads(), broadcast: stub, sessionStatus: { rekey: () => 0 }, userTodos: seen, grants: () => ({ moveConversation: () => ({ ok: true }), leaveOutAlong: () => (st.out ? { ok: true } : { ok: false, code: 'vault_locked' }), leavesOut: () => false, leftOutWaits: () => null, leftOutOwed: () => [] }),
      windows: () => ({ dropSession: stub }), autoResume: { forget: stub }, exitProxy: { onSessionEnd: stub, rejudgeAll: stub }, serverNotice: () => 1 }); SW.install(w);
    const asked = (id, requestId, session) => cards.add('claude:' + id, { ...H.inboxItemFor({ toolName: 'Bash', requestId, input: { command: 'make ' + requestId } }, { label: requestId, sessionId: session }), origin: 'agent', by: 'agent', kind: 'action', urgency: 'high' }).id;
    const ids = { waits: asked(c.A, 'r1', 'sess-1'), hidden: asked(c.A, 'r2', 'sess-1'), over: asked(c.A, 'r3', 'sess-1'), other: asked(c.A, 'r4', 'sess-2'), own: cards.add('claude:' + c.A, { text: 'Which pier?', origin: 'agent' }).id };
    cards.setStatus(ids.hidden, 'dismissed', 'user'); cards.setStatus(ids.over, 'done', 'agent');
    const X = cid('next'), at = () => Object.fromEntries(Object.entries(ids).map(([k, id]) => [k, { [`claude:${c.A}`]: 'before', [`claude:${X}`]: 'now', 'webui:sess-1': 'window' }[cards.get(id).sessionKey]]));
    return { c, X, st, cards, ids, at };
  };
  const a = await run('asks'), was = a.at(); await a.c.feed(clear(a.c.A, a.X)); const now = a.at();
  ok(same(was, { waits: 'before', hidden: 'before', over: 'before', other: 'before', own: 'before' }) && same(now, { waits: 'now', hidden: 'now', over: 'before', other: 'before', own: 'before' }), 'the approval that is open, and one a person hid, stand under the conversation the window holds now, where they can be answered; one that is over, another window\'s, and a card the one before filed itself stay with it', { was, now });
  const asks = ASKS.install({ userTodos: a.cards, sessionKeyFor: keyOf, activeSessions: a.c.w.active, log: { log: stub, warn: stub } }); a.c.s._webuiId = 'sess-1'; asks.sync(a.c.s);
  ok(a.cards.get(a.ids.waits).status === 'done' && a.cards.get(a.ids.own).status === 'open', 'and it is answered: its item closes, as before a clear', { waits: a.cards.get(a.ids.waits).status, own: a.cards.get(a.ids.own).status });
  const b = await run('asks-nobody', { out: false }); await b.c.feed(clear(b.c.A, b.X)); const mid = [W.standsAt(b.c.s), b.at().waits, b.at().own]; b.st.out = true; await quietly(async () => { SW.current().payAll(); }); await b.c.pass(1);
  ok(same(mid, ['went-on', 'window', 'before']) && same([idOf(b.c.s) === b.X, b.at().waits, b.at().own], [true, 'now', 'before']), 'while the window is nobody it stands under the window\'s name, and it goes to the next one with the window', { mid, now: b.at() });
  const h = await run('asks-held'); h.st.held = true; await h.c.feed(clear(h.c.A, h.X)); const kept = h.at().waits; h.st.held = false; await h.c.w.start('sess-1', h.X, 'clear'); ok(kept === 'before' && h.at().waits === 'now', 'For you could not be written at that moment: it is made up for at the next call', { kept, now: h.at().waits });
  const red = await run('asks-red', { HUBS: cutOf(STAND, 'if (W.saysFor(s)) asksGo(id, s); broadcast(); }', 'broadcast(); }', 'asks-stay') }); await red.c.feed(clear(red.c.A, red.X)); red.c.s._webuiId = 'sess-1'; ASKS.install({ userTodos: red.cards, sessionKeyFor: keyOf, activeSessions: red.c.w.active, log: { log: stub, warn: stub } }).sync(red.c.s);
  ok(red.at().waits === 'before' && red.cards.get(red.ids.waits).status === 'open', 'RED (it stays under the one that was left): a press on it leads to a conversation that has ended, and answered in its window it stands open for good', { at: red.at().waits, status: red.cards.get(red.ids.waits).status });
  // …and by that wiring a list is drawn anew where the step comes late, or its oldest cards went: the page that shows it is told
  const anew = async (tag, o, n) => { const r = await run(tag, o), page = pageOn(r.c.s); r.c.s._normalizer._headCut = 1; await r.c.feed(clear(r.c.A, r.X)); const said = await quietly(() => page.drawn(n)); await r.c.pass(1); return [said, r.c.s._historyLoaded === true, idOf(r.c.s) === r.X]; };
  const d1 = await anew('wired-anew', {}, 1), d2 = await anew('wired-anew-red', { HUBS: cutOf(STAND, "drawsAnew: (id, s) => require('./history-release.js').drawAnew(s, id), ", '', 'nobody-draws') }, 0);
  ok(same(d1, [['history-let-go'], false, true]) && same(d2, [[], true, true]), 'as the hub wires it, the list of such a chat is let go and its page is told (RED, that word is not wired: the page keeps the list of the one before)', { d1, d2 });
  ASKS.install({}); SW.install(null);
}

console.log('— ⑫ WHAT OTHERS SEND TO THE ONE BEFORE');
{
  // the real deliverer (src/server/conversation-deliver.js) before the chat; the registry of the programs and the inbox are stood in for, and `names` is the conversation the chat's program is registered under: its record may be a moment behind its own line
  const DV = 'src/server/conversation-deliver.js', run = async (tag, by = require('../' + DV)) => {
    const c = await spoken(tag), k = { now: c.w.clk.now(), timers: [] }, dir = path.join(ROOT, tag, 'deliver'), st = { names: c.A, takes: false }, posts = [], woken = [], money = { taken: 0, back: 0, spent: 0 }, logs = [], spells = spellWatch(logs); fs.mkdirSync(dir, { recursive: true });
    const D = by.create({ dataDir: dir, activeSessions: c.w.active, serverSetting: () => undefined, log: (...a) => { logs.push(a.join(' ')); }, renderBatch: require('../src/agent-routes.js').renderMsgStash, getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true,
      authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: `h${++money.taken}` }), noteSpend() { money.spent++; }, releaseSpend() { money.back++; },
      peerMsg: { findPeer: (x) => (x === st.names ? { name: x, pid: 4242, socketPath: '/dev/null' } : null), postToPeer: async (_p, text) => { if (!st.takes) return { ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5003 }; posts.push(['one', 'two', 'three'].find((w) => text.includes(`word ${w}`)) || text); return { ok: true, phase: 'written' }; }, postChannelEvent: async () => ({ ok: false }) },
      retryClock: { now: () => k.now, setTimeout: (fn, ms) => { const t = { at: k.now + Math.max(0, ms), fn }; k.timers.push(t); return t; }, clearTimeout: (t) => { const i = k.timers.indexOf(t); if (i >= 0) k.timers.splice(i, 1); } } });
    D.registerEndedWake(async (x) => { woken.push(x); return { ok: true, outcome: 'delivered', sessionId: 'sess-8' }; });
    const later = async (ms) => { const end = k.now + ms; for (;;) { const t = k.timers.filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0]; if (!t) break; k.timers.splice(k.timers.indexOf(t), 1); k.now = Math.max(k.now, t.at); t.fn(); await sweepLanding(D, path.join(dir, 'msg-retry.json'), spells, { what: 'what waits, ⑫' }); } k.now = end; };
    const one = await D.deliverToConversation(c.A, 'word one', { kind: 'notification', fromName: 'Background Work', spendReason: 'job-notification', retry: { producer: 'test', meta: { jobId: 'jb-1' } } }); st.takes = true;
    const X = cid('next'); await c.feed(clear(c.A, X)); const two = await D.deliverToConversation(c.A, 'word two', { kind: 'peer', fromName: 'another agent' }), soon = posts.slice(); st.names = X;
    await later(3600000); const three = await D.deliverToConversation(X, 'word three', { kind: 'peer', fromName: 'another agent' });
    return { parked: one.parked === true, two: [two.ok, two.notRunning === true], soon, posts, woken, money, waits: [D.stashCount(c.A), D.stashCount(X), D.retryPeek(c.A).length], three: three.ok };
  };
  const a = await quietly(() => run('sent')), red = await quietly(() => run('sent-red', cutOf(DV, 'now: () => clock.now() });', 'now: () => 0 });', 'the-moment-is-not-known')));
  ok(a.parked && same(a.two, [false, true]) && same(a.soon, []) && a.three === true && same(a.posts, ['three']), 'a message for the one before, sent as its chat is cleared, while the program is registered under that one still: its sender hears that it is not running, and nothing goes into the chat; one for the new conversation goes there', a);
  ok(same(a.waits, [1, 0, 0]) && same(a.woken, []) && a.money.back === a.money.taken - a.money.spent && a.money.spent === 1, 'one that waited from before the clear waits with the conversation it was for, as with any that ended; nobody is woken for it, and what was set aside for that turn is given back', { waits: a.waits, woken: a.woken, money: a.money });
  ok(red.soon[0] === 'two', 'RED (the moment behind the line is not known): the words for the one before are read by the new conversation', red.soon);
}

console.log('— ⑬ ITS PROGRAM DIES, AND IS STARTED AGAIN ONCE BY ITSELF');
{
  // the real judge of such an end (src/server/unexpected-exit.js), asked as the teardown asks it: behind the note of what the run had, and behind the window's own end. One page is open, and is asked to start the conversation again
  const UE = 'src/server/unexpected-exit.js', OPS = require('../src/server/conversation-ops.js'), keyFor = (s, id) => (idOf(s) ? 'claude:' + idOf(s) : `webui:${id}`);
  const dies = async (tag, { by = require('../' + UE), out = true, boot = false, spoke = false, ...o } = {}) => {
    const c = await spoken(tag, { ...o, outs: { along: () => out } }), X = cid('next'), asked = [], items = []; await c.feed(clear(c.A, X, spoke ? 'plan_mode_exit' : 'clear'));
    if (boot) hubAgain(c.w, 'sess-1');
    by.install({ userTodos: { add: (key, x) => { items.push([key, x.text.replace(/\d\d:\d\d/, 'HH:MM')]); return {}; } }, sessionKeyFor: keyFor, activeSessions: c.w.active, clients: () => [{ readyState: 1, send: (m) => { asked.push(JSON.parse(m).session); } }], log: { log: stub, warn: stub }, now: c.w.clk.now });
    const end = (id) => quietly(async () => { const s = c.w.active.get(id); OPS.noteRun(c.w.active, id, s); SW.current().ended(id, s); c.w.active.delete(id); by.onExit(s, id, { code: 1, suffix: '' }, { midTurn: true }); });
    const held = idOf(c.w.active.get('sess-1')); await end('sess-1'); const takes = await OPS.takesOf(c.w.active, 'claude', X), first = asked.map((x) => [x.backendSessionId, x.name, x.serverId]);
    const again = c.w.open('sess-2', { mode: 'chat', gave: STATED_THERE }); again.claudeSessionId = again.backendSessionId = first.length ? first[0][0] : X; by.tick(); const says = items.slice(); await end('sess-2');
    by.install({}); return { c, X, held, takes: takes && takes.from, first, says, asked: asked.length, items };
  };
  const wantOf = (r) => [[[r.X, 'The pier', 'sess-1']], [['claude:' + r.X, '"The pier" exited unexpectedly at HH:MM and was restarted; say continue if you need it']]], got = (r) => [r.first, r.says];
  const a = await dies('dies'), b = await dies('dies-boot', { boot: true }), n = await dies('dies-nobody', { out: 'EIO' }), p = await dies('dies-plan', { spoke: true });
  ok(a.held === a.X && b.held === b.X && same(got(a), wantOf(a)) && same(got(b), wantOf(b)) && same(got(p), wantOf(p)), 'cleared a moment ago, before the last start of the hub, or by a plan accepted with a fresh start: the NEW conversation is started again, under the name it has, and For you says so under that one', { a: got(a), b: got(b), p: got(p) });
  ok(a.takes === a.c.A && b.takes === b.c.A && a.c.w.saved(a.X)[1] === null, 'before a word was said to it nothing is saved with it, and that start takes how the one before it was saved to run (that its program finds such a conversation: 主开发 r17985, measured)', { a: a.takes, b: b.takes, A: a.c.A });
  ok(n.held === null && same(got(n), wantOf(n)), 'it dies within the second of the clear, before the window could hold the new one: that one still', { held: n.held, got: got(n) });
  ok([a, b, n, p].every((r) => r.asked === 1 && /exited unexpectedly again at HH:MM and was not restarted/.test((r.items[1] || [])[1] || '')), 'and once is once: it dies again, and nothing is started by itself', [a, b, n, p].map((r) => [r.asked, r.items[1]]));
  const deaf = await dies('dies-red', { CLM: cutOf(STREAM, "if (msg.type === 'conversation_reset' || (!msg.parent_tool_use_id && !msg.isSidechain && ((msg.type === 'system' && msg.subtype === 'init') || msg.type === 'assistant'))) { try { require('../window-standing.js')", "if (false) { try { require('../window-standing.js')", 'nobody-is-told-of-it') });
  ok(deaf.first[0][0] === deaf.c.A, 'RED (the window keeps the one it had): the conversation that was cleared is started again', deaf.first);
  const none = await dies('dies-red-nobody', { out: 'EIO', by: cutOf(UE, 'next = (waits && waits.named) || null;', 'next = null;', 'nobody-has-none') });
  ok(none.first.length === 0 && /before it had a conversation to resume/.test((none.says[0] || [])[1] || ''), 'RED (a window that is nobody has none): nothing is started, and For you says that there was nothing to start', { first: none.first, says: none.says });
}
console.log('— ⑭ WHAT STILL WAITS FOR THE ONE BEFORE');
{
  // the real deliverer and the real count of what waits (src/server/stash-handover.js), as the hub's list of live windows asks them; the notices of background jobs are numbers of this suite. `row`: what the window's row carries, `here`: the ended one's own
  const SH = require('../src/server/stash-handover.js'), HAND = 'src/server/stash-handover.js', DELIVER = require('../src/server/conversation-deliver.js'), words = require('../src/agent-routes.js').renderMsgStash;
  const counts = (w, tag, { by = SH, lines = LINE, deliver = DELIVER, read = true } = {}) => {   // (`read`: the jobs' notices are read; `heard`: the changes the deliverer tells the hub of, `lists`: how often the list of live windows went out for it)
    const jm = { read, waits: [], peekNotifs: () => [], notifCount: (id) => jobs.get(id) || 0, notifCids: () => [...jobs.keys()], afterRead: (fn) => { if (jm.read) { fn(); return true; } jm.waits.push(fn); return false; } }, heard = [], lists = [];
    const dir = path.join(ROOT, tag, 'waits'), jobs = new Map(), still = { now: w.clk.now, setTimeout: () => ({}), clearTimeout: stub }; fs.mkdirSync(dir, { recursive: true });
    const D = deliver.create({ dataDir: dir, activeSessions: w.active, onStashChange: (id) => { heard.push(id); }, serverSetting: () => undefined, log: stub, renderBatch: words, getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true, authorizeSpend: () => ({ ok: false }), noteSpend: stub, releaseSpend: stub, peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false }), postChannelEvent: async () => ({ ok: false }) }, retryClock: still });
    const view = by.create({ activeSessions: w.active, getDeliver: () => D, getJobs: () => jm, broadcastSessions: () => { lists.push(1); }, debounceMs: 1, beforeOf: (s) => lines.beforeOf(s), renderMsgStash: words, renderNotifStash: () => '', log: { log: stub, warn: stub } });
    return { jobs, jm, heard, lists, D, row: (id = 'sess-1') => view.waitsBefore(w.active.get(id)), here: (id) => (view.waitingAll()[id] || {}).n || 0, mail: (id) => quietly(() => D.stashFor(id, { source: 'agent', kind: 'notification', fromName: 'Outbox', text: 'the reply you drafted was sent' })) };
  };
  const c = await spoken('waits'), X = cid('next'), q = counts(c.w, 'waits'); await c.feed(clear(c.A, X)); const none = q.row(); await q.mail(c.A); const one = q.row(); q.jobs.set(c.A, 2); const three = q.row(), its = q.here(c.A);
  ok(none === null && same(one, [{ id: c.A, n: 1, name: 'The pier' }]) && same(three, [{ id: c.A, n: 3, name: 'The pier' }]) && its === 3 && q.D.stashCount(X) === 0, 'nothing waits, and the window says nothing; a reply that the one before drafted is sent, and two jobs of it are done: the window says that three wait for it, the very number that its own row says, and the new one is handed none of them', { none, one, three, its });
  // the hub starts anew, and then the window is started again: that one let nothing go itself, and the kept line tells which one was before it
  const back = hubAgain(c.w, 'sess-1'), boot = q.row(); c.w.active.delete('sess-1'); const s2 = c.w.open('sess-2', { mode: 'chat' }); s2.claudeSessionId = s2.backendSessionId = X; const again = q.row('sess-2');
  const redLine = cutOf(STORE, 'new Map((store ? store.chain(session) : [])', 'new Map([]', 'its-own-list-alone'); redLine.install({ dataDir: c.dir, writer: atOnce, log: stub }); const deaf = counts(c.w, 'waits-red', { lines: redLine }); deaf.jobs.set(c.A, 2); const lost = deaf.row('sess-2'); redLine.install(null);
  // …and a fork of the new one, that waits for its first message: it shows the new one's id, and has no conversation of its own yet
  const s4 = c.w.open('sess-4', { mode: 'chat' }); Object.assign(s4, { claudeSessionId: X, backendSessionId: X, _forkRequested: true, _forkSourceId: X, forkedFrom: [X] }); const fork = q.row('sess-4'), borrows = cutOf(STORE, 'if (STANDS.heldIdOf(session) && !addressableId(session)) return [];', '', 'by-the-id-it-shows');
  borrows.install({ dataDir: c.dir, writer: atOnce, log: stub }); const lent = counts(c.w, 'waits-fork', { lines: borrows }); lent.jobs.set(c.A, 2); const forkRed = lent.row('sess-4'); borrows.install(null); c.w.active.delete('sess-4');
  ok(fork === null && same(forkRed, [{ id: c.A, n: 2, name: 'The pier' }]), 'a fork that waits for its first message says nothing of what stood before the one it came from (RED, by the id it shows: that window says it too)', { fork, red: forkRed });
  ok(same(back._letGoThreads, [c.A]) && same(boot, three) && !s2._letGoThreads && same(again, three) && lost === null, 'behind a start of the hub, and in the window that was started again on the new one, the same (RED, the kept lines are not asked: a window started again says nothing)', { boot, again, lost });
  // the one before is opened again: it is told itself what waits for it
  const s3 = c.w.open('sess-3', { mode: 'chat' }); s3.claudeSessionId = s3.backendSessionId = c.A; const runs = q.row('sess-2'), loud = counts(c.w, 'waits-loud', { by: cutOf(HAND, 'if (!n || !news || (live ||= runningCids()).has(id)) continue;', 'if (!n || !news) continue;', 'it-runs-again') }); loud.jobs.set(c.A, 2); const both = loud.row('sess-2'); c.w.active.delete('sess-3');
  ok(runs === null && same(q.row('sess-2'), three) && same(both, [{ id: c.A, n: 2, name: 'The pier' }]), 'the one before runs again in a window of its own: nothing is said here until it ends (RED, nobody asks whether it runs: said here while it is told so itself)', { runs, both });
  // two clears, one behind the other
  const d = await spoken('waits-twice'), Y = cid('x'), Z = cid('y'); await d.feed(clear(d.A, Y)); await d.w.prompt('sess-1', Y); await d.feed(init(Y), asks(Y, 'paint it'), says(Y, 'it is painted')); await d.feed(clear(Y, Z)); const p = counts(d.w, 'waits-twice'); await p.mail(d.A); p.jobs.set(Y, 2); const two = p.row(); p.jobs.delete(Y); const rest = p.row();
  ok(same(two, [{ id: Y, n: 2, name: 'The pier' }, { id: d.A, n: 1, name: 'The pier' }]) && same(rest, [{ id: d.A, n: 1, name: 'The pier' }]), 'cleared twice: each that has something is named with its own number, the newest first; where nothing waits any more, that one is gone from it', { two, rest });
  hubAgain(d.w, 'sess-1')._letGoThreads = null; p.jobs.set(Y, 2); ok(same(p.row(), two), 'and by the kept lines alone the same two, in that order', p.row());
  // a terminal keeps no line, and a chat on a paired machine is asked nothing there
  LINE.install(null); const t = await cleared('waits-terminal'), went = [LINE.leftSince(`claude:${t.A}`, 5, t.w.active.values()), LINE.leftSince(`claude:${t.A}`, 5, [])], e = counts(t.w, 'waits-terminal'); e.jobs.set(t.A, 1); const plain = e.row(), codex = { backend: 'codex', mode: 'terminal', backendSessionId: cid('k'), _letGoThreads: [t.A] }, still = { ...codex, backend: 'antigravity' };
  ok(t.own === true && same(plain, [{ id: t.A, n: 1 }]) && same(LINE.beforeOf(codex), [{ id: t.A, name: '' }]) && same(LINE.beforeOf(still), []) && same(went, ['went_on', null]), 'in a terminal, by what the window let go: the page has the name, and a wake is told that it was left, while that window stands; a Codex one too (row B-9a0f); a program whose window goes on with no conversation has none before', { plain, codex: LINE.beforeOf(codex), still: LINE.beforeOf(still), went });
  let asked = 0; const h = await spoken('waits-there', { win: { host: 'm1' } }), hx = cid('x'); h.w.parts.deviceOf = () => { asked++; return null; }; await h.feed(clear(h.A, hx)); const o = counts(h.w, 'waits-there'); o.jobs.set(h.A, 4); ok(same(o.row(), [{ id: h.A, n: 4, name: 'The pier' }]) && asked === 0, 'and for a chat on a paired machine by this hub\'s own lists: that machine is not asked', { row: o.row(), asked });
  const S = read('server.js'), has = (line) => S.split(line).length === 2; ok(has('function waitsBeforeOf(s) { try { return stashView.waitsBefore(s) || undefined; } catch { return undefined; } }') && has(' waitsBefore: waitsBeforeOf(s),'), '(by the text) the hub\'s list of live windows carries it, asked anew each time that list goes out: also when what waits changes', true);
  // ONE OF THE THREE LISTS CANNOT BE READ: the sum may be too small, so nothing is said until it reads, and then the list of live windows goes out again
  const g = await spoken('waits-held'), gx = cid('x'); await g.feed(clear(g.A, gx)); const TWO = [{ id: g.A, n: 2, name: 'The pier' }], blind = cutOf(HAND, 'if (!before.length || !countsAll()) return null;', 'if (!before.length) return null;', 'what-is-there-to-see'), mute = cutOf('src/server/conversation-deliver.js', '    stashChanged(null);   // row B-8656: a window says how much', '    // row B-8656: a window says how much', 'the-parks-lift-is-not-heard');
  /** `file` of the deliverer is a folder at the start (it cannot be read), and an empty list later */
  const held = async (file, tag, o) => {
    const at = path.join(ROOT, `held-${tag}`, 'waits', file); fs.mkdirSync(at, { recursive: true }); const x = await quietly(async () => counts(g.w, `held-${tag}`, o)); x.jobs.set(g.A, 2); if (!(file === 'msg-stash.json' ? x.D.stashHeld() : x.D.retryHeldState())) throw new Error(`NOT FORMED: ${file} can be read`);
    const before = x.row(); fs.rmdirSync(at); fs.writeFileSync(at, '{}'); x.heard.length = 0; await g.pass(600000); await quietly(async () => { if (file === 'msg-stash.json') await x.D.stashReadAgain(); else { await x.D.noteTurnEnd(null); await x.D._retryReading(); } }); return [before, x.row(), x.heard.includes(null)];
  };
  const kept = await held('msg-stash.json', 'kept'), parked = await held('msg-retry.json', 'parked'), sum = await held('msg-stash.json', 'kept-red', { by: blind }), unheard = await held('msg-retry.json', 'parked-red', { deliver: mute });
  ok(same(kept, [null, TWO, true]) && same(parked, [null, TWO, true]), 'the messages kept for conversations, or those that are tried again, cannot be read just now: no number is said that may be too small; they read again, the list goes out, and the window says it', { kept, parked });
  ok(same(sum[0], TWO) && same(unheard, [null, TWO, false]), 'RED twice: nobody asks whether all of it could be read, and a number is said that may be too small; or nobody hears that the second list reads again, and the line comes with the next change of something else', { sum, unheard });
  // the notices of background jobs are read a moment after the hub begins to answer
  const early = async (tag, by = SH) => { const x = counts(g.w, tag, { read: false, by }); await x.mail(g.A); x.jobs.set(g.A, 0); const a = [x.row(), x.row()], n = x.jm.waits.length; x.jobs.set(g.A, 1); x.jm.read = true; x.lists.length = 0; for (const fn of x.jm.waits.splice(0)) fn(); await new Promise((r) => setTimeout(r, 30)); return [a, n, x.lists.length, x.row()]; };
  const e1 = await early('waits-early'), e1r = await early('waits-early-red', cutOf(HAND, 'if (!now) changed(); }', '}', 'the-read-is-not-heard'));
  ok(same(e1, [[null, null], 1, 1, TWO]) && same(e1r, [[null, null], 1, 0, TWO]), 'and so behind a start of the hub, until the notices of the background jobs are read: asked for once, and then the list goes out by itself (RED, that read is heard by nobody)', { e1, red: e1r });
  // WAS IT LEFT, for a wake (scripts/test-wake-follows-conversation.mjs ⑪ has the whole road): by the kept lines, and by the windows that stand
  const f = await spoken('left-since'), fx = cid('x'), day = 86400000, ask = (id, ended = 0, live = f.w.active, backend = 'claude') => LINE.leftSince(`${backend}:${id}`, ended, live.values()); await f.feed(clear(f.A, fx));
  const left = [ask(f.A), ask(f.A, 5), ask(f.A, 0, new Map()), ask(f.A, 5, new Map())], not = [ask(f.A, Date.now() + day), ask(f.A, Date.now() + day, new Map()), ask(fx), ask(f.A, 0, f.w.active, 'codex'), LINE.leftSince('')], s5 = f.w.open('sess-5', { mode: 'chat' }); s5.claudeSessionId = s5.backendSessionId = f.A; const again5 = ask(f.A);
  ok(left.every((x) => x === 'cleared') && not.every((x) => x === null) && again5 === null, 'the conversation before a clear was left, also once its window is gone, and behind an end from before; not where an end came later, not the one that runs, no other program\'s, and not while it runs again in a window of its own', { left, not, again5 });
}

console.log('— ⑮ ITS PLACE IN A TEAM GOES ALONG');
{
  const OPSF = 'src/server/conversation-ops.js', GF = 'src/task-groups.js', TR = require('../src/team-record.js'), OPS = require('../' + OPSF), ACTS = require('../src/server/team-acts.js');
  /** a chat that is of a team beside another one, `leads` it or not, and is spoken to. `at()`: who leads · who is on the list · whose window went on */
  const inTeam = async (tag, { leads = true, ...o } = {}) => {
    const c = await spoken(tag, o), tg = c.w.tg, B = 'claude:' + cid('mate'), A = 'claude:' + c.A, T = tg.createTeam({ title: 'The crew' }).id; tg.setTeamLead(T, leads ? A : B); tg.bind(T, leads ? B : A, { by: 'person' });
    tg.writeLed(T, 'a trial', (l) => TR.withMember(l, A, { for: 'keeps the whole' }, 1)); c.follows = []; OPS.provide({ teamActs: { ...ACTS.create({ tasks: () => tg, verbs: {}, sessions: () => c.w.active, keyOf: (s) => (idOf(s) ? 'claude:' + idOf(s) : null) }), sharesFollow: async () => { c.follows.push(tg.sharesOwed().map((x) => [x.from, x.to, x.owed])); } } });   // (the real words of a place: src/team-told.js; what follows in the grants: test-team-gives ⑩)
    return Object.assign(c, { T, A2: A, B, at: () => { const l = tg.ledOf(T); return [l.lead, [...tg.get(T).sessions].sort(), l.members.filter((m) => m.goneOn).map((m) => [m.key, m.goneOn]), (l.members.find((m) => m.key === l.lead) || {}).for || null]; } });
  };
  const list = (...keys) => [...keys].sort();
  const c = await inTeam('team'), X = cid('fresh'), KX = 'claude:' + X; await c.w.prompt('sess-1', c.A); await c.feed(clear(c.A, X)); const waits = c.at(); await c.w.start('sess-1', X, 'clear'); const first = await c.w.prompt('sess-1', X), second = await c.w.prompt('sess-1', X);
  ok(same(waits, [c.A2, list(c.A2, c.B), [], 'keeps the whole']) && same(c.at(), [KX, list(c.A2, c.B, KX), [[c.A2, KX]], 'keeps the whole']), 'the lead\'s chat is cleared: with the first word the new conversation leads, and the old one stays as an ordinary member', { waits, now: c.at() });
  ok(same(c.follows, [[[c.A2, KX, 'all']]]), 'in that very turn, before its browser is judged for the new one, what others let it use is asked to follow; once', c.follows);
  ok(/You lead the team "The crew"/.test(first) && !first.includes('was put in the Task Group "The crew"') && !/The crew/.test(second), '…it hears so with that word, once, and nobody tells it that it is not of that team', { first: first.slice(0, 400), again: second.slice(0, 200) });
  const m = await inTeam('team-member', { leads: false }), Y = cid('fresh'), KY = 'claude:' + Y; await m.feed(clear(m.A, Y)); await m.w.prompt('sess-1', Y); const its = m.w.tg.ledOf(m.T).members.find((r) => r.key === KY) || {};
  ok(same(m.at().slice(0, 3), [m.B, list(m.A2, m.B, KY), [[m.A2, KY]]]) && its.for === 'keeps the whole', 'a member\'s chat the same: whoever leads leads on, and what it is here for goes along', { at: m.at(), its });
  // …cleared twice before a word, and once more after one
  const n = await inTeam('team-twice'), [N1, N2, N3] = [cid('n1'), cid('n2'), cid('n3')]; await n.feed(clear(n.A, N1), clear(N1, N2)); await n.w.prompt('sess-1', N2); const two = n.at(); await n.feed(clear(N2, N3)); await n.w.prompt('sess-1', N3);
  ok(two[0] === 'claude:' + N2 && !two[1].includes('claude:' + N1) && n.at()[0] === 'claude:' + N3 && same(n.at()[2], [[n.A2, 'claude:' + N3], ['claude:' + N2, 'claude:' + N3]]), 'cleared twice before a word it goes to the one that is spoken to; cleared again, to the next', { two, now: n.at() });
  // WHAT A PERSON DID STANDS: a start of the hub asks for every window again
  const kept = async (tag, does, GM) => { const d = await inTeam(tag), x = cid('k'), K = 'claude:' + x; if (GM) Object.setPrototypeOf(d.w.tg, GM.prototype); await d.feed(clear(d.A, x)); await d.w.prompt('sess-1', x); does(d, K); const was = d.at(); hubAgain(d.w, 'sess-1'); d.w.ops.settleBirthGroups(); return [same(d.at(), was), was[0] === K, d.at()[1].includes(K)]; };
  const BACK = (d) => d.w.tg.setTeamLead(d.T, d.A2), OUT = (d, K) => d.w.tg.unbind(d.T, K, { by: 'person' }), ONCE = 'if (((t.led && t.led.members) || []).some((m) => m && m.goneOn && sameConversation(m.key, from) && (sameConversation(m.goneOn, to) || (clearedAt > 0 && Number(m.goneAt) >= clearedAt)))) continue;', everyTime = cutOf(GF, ONCE, '', 'moved-each-time').TaskGroupManager;
  const st = [await kept('team-back', BACK), await kept('team-out', OUT)], stR = [await kept('team-back-red', BACK, everyTime), await kept('team-out-red', OUT, everyTime)];
  ok(same(st, [[true, false, true], [true, false, false]]) && stR[0][0] === false, 'the person gave the lead back to the old one, or took the new one out: a start of the hub changes neither (RED, moved at each ask: the lead goes over again)', { st, stR });
  const early = async (tag, GM) => { const d = await inTeam(tag), x = cid('e'), K = 'claude:' + x; if (GM) Object.setPrototypeOf(d.w.tg, GM.prototype); await d.feed(clear(d.A, x)); d.w.tg.bind(d.T, K, { by: 'person' }); d.w.tg.unbind(d.T, K, { by: 'person' }); await d.w.prompt('sess-1', x); return [d.at()[0] === d.A2, d.at()[1].includes(K)]; };
  const e1 = await early('team-early'), e2 = await early('team-early-red', cutOf(GF, "leftWithout(t.left, [to], { by: 'agent' }); if (back && back.held.length) continue;", "leftWithout(t.left, [to], { by: 'person' });", 'back-in-by-itself').TaskGroupManager);
  ok(same(e1, [true, false]) && e2[1] === true, 'taken out by hand before its first word it stays out, and the place where it was (RED: the clear puts it back)', { e1, e2 });
  // the first conversation is opened again in a window of its own and cleared there as well: what place it had goes to that window's next one, and a start of the hub, which asks the first window too, takes nothing back
  const both = async (tag, timed) => { const d = await inTeam(tag, { leads: false }), x = cid('x'), y = cid('y'), at0 = Date.now(); await d.feed(clear(d.A, x)); await d.w.prompt('sess-1', x); const s2 = d.w.open('sess-2', { mode: 'chat' }); Object.assign(s2, { claudeSessionId: y, backendSessionId: y, _begunId: y, _letGoThreads: [d.A], _letGoAt: Date.now() + 5 }); d.w.ops.settleBirthGroups();
    const was = d.at(), went = was[2].some(([k, to]) => k === d.A2 && to === 'claude:' + y); hubAgain(d.w, 'sess-1')._letGoAt = timed ? at0 : 0; d.w.ops.settleBirthGroups(); return [went, same(d.at(), was)]; };
  const b2 = await both('team-both', true), b2r = await both('team-both-red', false); ok(same(b2, [true, true]) && same(b2r, [true, false]), 'the first one, opened again and cleared in another window: a start of the hub leaves its place where it went last (RED, nobody knows when a window was cleared: the first window takes it back)', { b2, red: b2r });
  // THE GROUPS CANNOT BE READ as the word is said: the place is owed, and goes along once they are read
  const h = await inTeam('team-held'), Z = cid('h'), held = h.w.tg.unreadState; await h.feed(clear(h.A, Z)); h.w.tg.unreadState = () => ({ why: 'a trial' }); await h.w.prompt('sess-1', Z); const then = h.at()[0]; delete h.w.tg.unreadState; h.w.ops.settleBirthGroups();
  ok(typeof held === 'function' && then === h.A2 && h.at()[0] === 'claude:' + Z, 'while the Task Groups cannot be read nothing moves, and it goes along at the next change of the list after that', { then, now: h.at()[0] });
  // RED: nobody tells the store
  const r = await inTeam('team-red', { O: cutOf(OPSF, "if (word === 'own') try { if (tasks.placeMovesOn(from, key, { clearedAt: Number(s._letGoAt) || 0 }).length)", 'if (false) try { if (tasks.placeMovesOn(from, key, { clearedAt: Number(s._letGoAt) || 0 }).length)', 'the-place-stays') }), Q = cid('r'); await r.feed(clear(r.A, Q)); await r.w.prompt('sess-1', Q);
  ok(r.at()[0] === r.A2, 'RED (the place stays with the conversation): the team is led by one that no window shows', r.at()); OPS.provide({ teamActs: null });
}

console.log('— ⑯ WORDS THAT WERE TYPED BEFORE THE CLEAR, AND COME BEHIND IT (row B-f5dc)');
{
  const INPUT = 'src/server/user-input.js', ad = new (require('../src/adapters/claude-code.js').ClaudeCodeAdapter)();
  /** a page's message to this window → [what became of it, its code, the conversation that runs now, what reached the program] */
  const sends = (c, { createUserInputSender }) => { const wrote = []; Object.assign(c.s, { pty: {}, backend: 'claude' }); const send = createUserInputSender({ activeSessions: c.w.active, adapterRegistry: { get: () => ad }, BUFFERS_DIR: path.join(ROOT, 'typed', 'data', 'buffers'), broadcastToSession: stub, feedLive: stub, autoResume: null, reattachLocalPty: stub, ptyQuietSince: () => false, writeSessionInput: (_s, l) => { wrote.push(l); }, log: stub }).send;
    return (typedIn, text = 'and the pier') => { const n = wrote.length, r = send('sess-1', text, { msgId: uid(), origin: 'ws', typedIn }); return [r.ok, r.code || null, r.now || null, wrote.length - n]; }; };
  const REAL = require('../' + INPUT), run = async (tag, M) => { const c = await spoken(tag), say = sends(c, M), X = cid('typed-' + tag), before = say(c.A), A = c.A; await c.feed(clear(A, X)); return { c, X, A, before, late: say(A), none: say(null), again: say(X), other: say(cid('elsewhere')) }; };
  const r = await run('typed-in', REAL);
  ok(same(r.before, [true, null, null, 1]) && same(r.late, [false, 'cleared_since', r.X, 0]), 'a message from a page that still shows the one before the clear goes back, with the one that runs now; nothing of it reaches the program', { before: r.before, late: r.late });
  ok(same([r.none, r.again, r.other], [[true, null, null, 1], [true, null, null, 1], [true, null, null, 1]]), 'one that says the new one goes, and so does one that says nothing (a page of before this, a reply from For you) or an id this window never had', [r.none, r.again, r.other]);
  await r.c.w.start('sess-1', r.X, 'clear'); const say2 = sends(r.c, REAL), Y = cid('typed-twice'); await r.c.w.prompt('sess-1', r.X); await r.c.feed(clear(r.X, Y)); ok(same([say2(r.A), say2(r.X)], [[false, 'cleared_since', Y, 0], [false, 'cleared_since', Y, 0]]), 'cleared twice: whichever of the two it was typed in', [say2(r.A), say2(r.X)]);
  const red = await run('typed-in-red', cutOf(INPUT, 'if (typedIn && hasLeft(session, typedIn)) return', 'if (false) return', 'goes-all-the-same')); ok(same(red.late, [true, null, null, 1]), 'RED (nobody asks where it was typed): the words go into the new conversation', red.late);
}
LINE.install(null);
report();
