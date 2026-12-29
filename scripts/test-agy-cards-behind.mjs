#!/usr/bin/env node
// NO HISTORY WAITS FOR A HELPER'S CARD (row B-512b; lane lg-providers, 主开发 r19448). WHAT A PERSON MET: a chat opened answered its page after 32 ms and
// sent its history after 8066, the hub's loop free: an Antigravity conversation waited up to 10 s for its helpers' cards before the first answer.
// THE LAW: the last screen first; nothing that is not the conversation itself stands before the first answer. The store of helpers here does not answer
// before it is told to, which is after the history is out; a store that takes ten seconds is one of those.
//   ① A LIVE CONVERSATION: the descriptor's own warm, its own reader, the hub's own rebuild. The history is out in under 300 ms, the start's row says
//     that its card is still being read; the card comes to that very row, once, as an edit; no card is added, none moves, its steps come with it, and
//     what that helper wrote joins the conversation's files without a card at the end. REDS: today's wait; the card's files told as a birth now.
//   ② …with no late road of its own (session._acpLate): this list's own feed.
//   ③ A VIEW HISTORY WINDOW: its history first, its cards behind it, to that window alone; a window that is closed is sent nothing and holds nothing; an
//     older page of it (read over HTTP, names of its own) says nothing of the wait and takes the card by the call's id.
//   ④ «NOT FOUND», A CALL THAT FAILED (made once more), ONE THAT FAILED TWICE: the row says what is so. A CARD THAT CAME BY ANOTHER ROAD is not drawn twice; a
//     young row in a live conversation is its wrapper's; a row that left the list gets no card at the end; a helper that still works.
//   ⑤ A START THAT ONLY A LINE NAMES has its row at every reading: the places below it are the same with its card, without it, before it.
//   ⑥ THE SEARCH of a stopped conversation comes once, so it waits. RED: the search that does not.
//   ⑦ WHY IT TOOK SO LONG: what the asks of one call share is read once, the newest rows are asked first, a read that failed counts for each. RED: read for each.
//   ⑧ THE PAGE's own edit handler: a helper that still works takes its row too (RED: the page before), an older page's row is found by the call, a page still on its
//     way takes it; the words in three languages.
// Run: node scripts/test-agy-cards-behind.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string') throw new Error('ok(cond, name, extra?)'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : '')); } };
const ROOT = scratchDir('agy-cards-behind'), M = mutantCopies('agy-cards-behind', REPO);
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const FIX = path.join(REPO, 'scripts/fixtures/agy-store'), P = '9c0f0000-0000-4000-8000-0000000000a1', S = '49120000-0000-4000-8000-0000000000b1', S2 = '8af00000-0000-4000-8000-0000000000b2', SG = '.system_generated';
/** a home of this suite's own with the fixture's store in it; `steps` = what the conversation's own transcript says, none: there is no such file */
const homeOf = (name, steps = null) => {
  const home = path.join(ROOT, name), brain = path.join(home, '.gemini', 'antigravity-cli', 'brain'); fs.mkdirSync(brain, { recursive: true });
  fs.cpSync(path.join(FIX, 'brain'), brain, { recursive: true }); fs.copyFileSync(path.join(FIX, 'answer.json'), path.join(brain, P, SG, 'messages', 'c0000000-0000-4000-8000-0000000000c3.json'));
  if (steps) { fs.mkdirSync(path.join(brain, P, SG, 'logs'), { recursive: true }); fs.writeFileSync(path.join(brain, P, SG, 'logs', 'transcript.jsonl'), steps.map((x) => JSON.stringify(x)).join('\n') + '\n'); }
  return home;
};
const at = (s) => `2026-10-21T14:3${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}.000Z`, made = (id) => `Created the following subagent: {\n  "conversationId": "${id}"\n}`;
const step = (i, type, more = {}) => ({ step_index: i, source: type === 'USER_INPUT' ? 'USER_EXPLICIT' : 'MODEL', type, status: 'DONE', created_at: at(i), content: '', ...more });
const invoke = (role, prompt) => ({ name: 'invoke_subagent', args: { TypeName: 'self', Role: role, Prompt: prompt } });
/** two starts: the first helper has answered, the second still works */
const TWO = [step(0, 'USER_INPUT', { content: 'start two reviewers' }), step(5, 'PLANNER_RESPONSE', { tool_calls: [invoke('示例评审专家', 'review it'), invoke('Second reviewer', 'find the links')] }), step(6, 'GENERIC', { content: made(S) }), step(7, 'GENERIC', { content: made(S2) }),
  step(8, 'PLANNER_RESPONSE', { content: 'both started' }), step(9, 'USER_INPUT', { content: 'and now?' }), step(10, 'PLANNER_RESPONSE', { content: 'they are at it' })];
const HOME = homeOf('home'), HOME_VIEW = homeOf('home-view', TWO);
process.env.HOME = HOME;   // the machine login's store: this suite's own folder, never the machine's

const BF = require(path.join(REPO, 'src/agy-backfill.js')), AFS = require(path.join(REPO, 'src/agy-store-fs.js')), H = require(path.join(REPO, 'src/harnesses/antigravity.js')), N = require(path.join(REPO, 'src/normalizers.js'));
const HD = require(path.join(REPO, 'src/server/journal-head.js')), ACPE = require(path.join(REPO, 'src/server/stdout/acp-events.js')), REG = require(path.join(REPO, 'src/server/artifact-registry.js')), WH = require(path.join(REPO, 'src/ws-handler.js'));
const { AcpMessageManager } = require(path.join(REPO, 'src/acp-message-manager.js'));
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const JOURNAL = fs.readFileSync(path.join(FIX, 'journal-before-cards.jsonl'), 'utf8'), KEY = `${P}:6`, KEY2 = `${P}:7`, BUFS = path.join(ROOT, 'session-buffers'); fs.mkdirSync(BUFS, { recursive: true });
HD.noteLife = () => { };   // the attach's own line would look at the hub's folder: this suite names none
REG.configure({ activeSessions: () => new Map(), log: { log() { }, warn() { } } });
const realWarn = console.warn; console.warn = (...a) => { if (!/the subagent cards could not be read|its history is drawn from step/.test(String(a[0]))) realWarn(...a); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 8000) => { const end = Date.now() + ms; while (!f() && Date.now() < end) await sleep(4); return !!f(); };
const S_ = JSON.stringify;

/** THE STORE THAT DOES NOT ANSWER BEFORE IT IS TOLD: the hub's one door to the cards' worker, each call held here. `answer()` = what the worker itself would say */
const pool = BF._cardsPool();
let asks = [];
pool.call = (op, x) => new Promise((res, rej) => { asks.push({ ids: x.asks.map((a) => a.toolCallId), answer: (v = AFS.snapshotsOf) => res(v(x)), fail: () => rej(Object.assign(new Error('the worker is gone'), { code: 'EWORKER' })) }); });
const fresh = () => { asks = []; BF._cardCache.clear(); BF._cardsInflight.clear(); BF._historyCache.delete(P); };
const answerAll = (v) => { for (const a of asks.splice(0)) a.answer(v); };
const NONE = (x) => x.asks.map((a) => ({ toolCallId: a.toolCallId, snap: null, sig: 'L#', clean: true }));

/** a live conversation as the hub holds one: its ring, its pages' socket (`ops`), its stream's consumer with the late road */
const liveOf = ({ text = JOURNAL, late = true, Events = ACPE } = {}) => {
  const s = { backend: 'antigravity', backendSessionId: P, buffer: text, _accountId: null, clients: new Map(), cwd: '/home/u/workspace' }, ops = [], frames = [];
  s._normalizer = N.createMessageManager('antigravity', 'sess-1', { threadId: P }); s._normalizer.onOp((op) => ops.push(op));
  if (late) Events.create({ engine: { noteTurnEnd() { } }, deliverRef: null }).attach(s, 'sess-1', { onData() { } }, { feedLive: N.feedLive, broadcastToSession: (_, id, f) => frames.push(f), broadcastActiveSessions() { }, readSessionMeta: () => null, writeSessionMeta() { }, updateSessionTodos() { } });
  return { s, ops, frames };
};
/** an attach's road: the descriptor's warm, its reader, the rebuild → how long until the history stood */
const open = async (s, D = H) => {
  const t0 = Date.now();
  await D.store.warmTranscript(P, '', { session: s, attach: true });
  const sm = new BF.AgySessionMessages(s, 'sess-1', { buffersDir: BUFS });
  await N.rebuildHistory(s, 'sess-1', sm.raw());
  return Date.now() - t0;
};
const rowIn = (mm, key = KEY) => mm.messages.find((m) => m.toolCallId === key), ids = (mm) => mm.messages.map((m) => m.id);
const edits = (ops, id) => ops.filter((o) => o.op === 'edit' && o.id === id);

console.log('— ① a live conversation: its history first');
{
  fresh();
  const { s, ops, frames } = liveOf(), ms = await open(s), mm = s._normalizer, row = rowIn(mm), before = ids(mm), said = { reading: row && row.cardReading, card: !!(row && row.taskInfo) };
  ok(ms < 300 && s._historyLoaded === true && asks.length === 1 && asks[0].ids.join() === KEY && mm.messages.length > 3, `the store of helpers has not answered, and the history is out (${ms} ms, ${mm.messages.length} cards)`, { ms, asks: asks.length, n: mm.messages.length });
  ok(said.reading === true && !said.card && ops.length === 0 && mm.cardsAwaited().length === 1, 'the start\'s row says that its card is still being read', said);
  answerAll(); await until(() => !mm.cardsAwaited().length); await sleep(20);
  const mine = edits(ops, row.id);
  ok(mine.length === 1 && row.taskInfo && row.taskInfo.subId === S && row.taskInfo.status === 'completed' && row.cardReading === false && mine[0].fields.cardReading === false && mine[0].fields.toolCallId === KEY && /88\/100/.test(mine[0].fields.content[0].output),
    'the card comes behind it, drawn once, in that very row, its answer in it', { edits: mine.length, row: row.taskInfo });
  const wrote = () => Object.values(s._artifacts || {}).filter((r) => /report\.md$/.test(r.path || ''));
  await until(() => wrote().length === 1); await sleep(20);
  ok(S_(ids(mm)) === S_(before) && !ops.some((o) => o.op === 'create' || o.op === 'move'), 'nothing is added and nothing moves', { before: before.length, now: mm.messages.length, ops: ops.map((o) => o.op) });
  ok(frames.filter((f) => f.type === 'subagent-message' && f.subId === S).length === 13 && s.subagentBuffers.get(S).length === 13, 'that helper\'s thirteen steps come with it');
  ok(wrote().length === 1 && wrote()[0].via && wrote()[0].via.kind === 'subagent' && wrote()[0].writes === 1 && wrote()[0].firstAt === Date.parse('2026-10-21T14:32:31.950Z'), 'what it wrote stands among the conversation\'s files, of the time of its start, counted once', wrote());
  const again = await BF.afterTurn(s, {});
  ok(again.length === 0, 'the turn\'s end has nothing more to say of it', again.map((r) => r.kind));

  // RED: today's wait
  fresh();
  const WAIT = 'if (AGY_BACKFILL.readInPlace()) await cards;', D = M.load('src/harnesses/antigravity.js', anchored(src('src/harnesses/antigravity.js'), WAIT, 'await cards;', 'waits'), 'waits'), w = liveOf();
  const opened = open(w.s, D).then(() => 'out'), first = await Promise.race([opened, sleep(600).then(() => 'waiting')]);
  answerAll(); const then = await opened;
  ok(first === 'waiting' && then === 'out' && rowIn(w.s._normalizer).taskInfo.subId === S, 'RED (the cards waited for, as today): the history is not out while the store of helpers does not answer', { first, then });

  // RED: its files told as a birth
  fresh();
  const E = M.load('src/server/stdout/acp-events.js', anchored(src('src/server/stdout/acp-events.js'), 'm.past === true && ended(m)', 'false', 'births').replace('ended(msg) && msg.past !== true', 'ended(msg)'), 'births'), b = liveOf({ Events: E });
  await open(b.s, H); answerAll(); await until(() => b.ops.some((o) => o.op === 'create'), 4000);
  ok(b.ops.some((o) => o.op === 'create' && o.message.noticeKind === 'artifact'), 'RED (told as a helper that ends now): a file of that day is a new card at the chat\'s end', b.ops.map((o) => o.op));
}

console.log('— ② …one with no late road of its own');
{
  fresh();
  const { s, ops } = liveOf({ late: false }), ms = await open(s), mm = s._normalizer, row = rowIn(mm), before = ids(mm);
  const reading = row.cardReading; answerAll(); await until(() => !mm.cardsAwaited().length);
  ok(typeof s._acpLate === 'undefined' && ms < 300 && reading === true && row.taskInfo && row.taskInfo.subId === S && edits(ops, row.id).length === 1 && S_(ids(mm)) === S_(before) && s.subagentBuffers.get(S).length === 13, 'its history is out at once, and the card comes to its row by this list\'s own feed, its steps kept for its timeline', { ms, reading, ops: ops.map((o) => o.op) });
  // a history drawn anew meanwhile: the old list is told nothing, the new one asks for itself
  fresh();
  const two = liveOf(); await open(two.s); const old = two.s._normalizer; two.s._historyLoaded = false; await open(two.s); const now = two.s._normalizer;
  const told = asks.length; answerAll(); await until(() => !now.cardsAwaited().length);
  ok(old !== now && told === 1 && !rowIn(old).taskInfo && rowIn(now).taskInfo.subId === S && edits(two.ops, rowIn(now).id).length === 1, 'a history drawn anew while the card is read: one ask, and the card goes to the list that stands', { told, edits: two.ops.length });
}

console.log('— ③ a View History window');
const synthetic = () => ({ backend: 'antigravity', backendSessionId: P, claudeSessionId: P, agentKind: 'primary', cwd: '', buffer: '' });
/** …as src/ws-handler.js opens one (`id`: the window's; an older page over HTTP is drawn under 'api', by a list that has no road for a late card) */
const viewOf = async (id = 'view-1', { cardsLate = true } = {}) => {
  const t0 = Date.now(); await H.store.warmTranscript(P, '', { remote: false });
  const sm = new BF.AgySessionMessages(synthetic(), undefined, { buffersDir: BUFS }), mm = N.createMessageManager('antigravity', id, { threadId: P });
  if (cardsLate) mm.cardsLate = true;
  await N.convertWithCards(mm, sm.raw(), []);
  return { sm, mm, ms: Date.now() - t0 };
};
const wsOf = () => ({ readyState: 1, frames: [], send(f) { this.frames.push(JSON.parse(f)); } });
{
  process.env.HOME = HOME_VIEW; fresh();
  const v = await viewOf(), ws = wsOf(), r1 = rowIn(v.mm), r2 = rowIn(v.mm, KEY2), before = ids(v.mm);
  WH.lateCardsTo(ws, 'view-1', v.mm, P, null, null, null, v.sm._session);
  ok(v.ms < 300 && v.mm.messages.length >= 6 && r1.cardReading === true && r2.cardReading === true && ws.frames.length === 0 && ws._lateCards.size === 1, `its history is out at once (${v.ms} ms), both starts say that their cards are being read`, { ms: v.ms, n: v.mm.messages.length, r1: r1.cardReading, r2: r2.cardReading });
  const older = await viewOf('api', { cardsLate: false });
  ok(asks.length === 1 && !older.mm.messages.some((m) => m.cardReading) && !older.mm.cardsAwaited().length && rowIn(older.mm).id !== r1.id && rowIn(older.mm).toolCallId === KEY, 'an older page of it names its cards by itself, asks nothing again, and says nothing that nobody would take back');
  answerAll(); await until(() => ws._lateCards.size === 0);
  const f = ws.frames;
  ok(f.length === 2 && f.every((x) => x.type === 'msg' && x.sessionId === 'view-1' && x.op === 'edit' && x.fields.cardReading === false) && S_(f.map((x) => [x.id, x.fields.toolCallId]).sort()) === S_([[r1.id, KEY], [r2.id, KEY2]].sort()) && S_(ids(v.mm)) === S_(before) && ws._lateCards.size === 0,
    'its two cards come behind it, each to its own row, to that window alone; then the window\'s place here goes', f.map((x) => [x.op, x.id, x.fields && x.fields.toolCallId]));
  ok(r1.taskInfo.status === 'completed' && r2.taskInfo.status === 'running' && r2.taskInfo.subId === S2 && r2.status === 'pending', 'one has answered, the other still works', [r1.taskInfo.status, r2.taskInfo.status]);
  fresh();
  const c = await viewOf('view-2'), gone = wsOf(); WH.lateCardsTo(gone, 'view-2', c.mm, P, null, null, null, c.sm._session); WH.dropLateCards(gone, 'view-2'); answerAll(); await sleep(60);
  fresh();
  const d = await viewOf('view-3'), shut = wsOf(); WH.lateCardsTo(shut, 'view-3', d.mm, P, null, null, null, d.sm._session); shut.readyState = 3; answerAll(); await sleep(60);
  ok(gone.frames.length === 0 && gone._lateCards.size === 0 && shut.frames.length === 0, 'a window that is closed, or whose page is gone, is sent nothing');
  const w = src('src/ws-handler.js'), a = w.indexOf('            mm.cardsLate = true;'), b = w.indexOf('convertWithCards(mm, sm.raw(), browserCardsFor('), e = w.indexOf('viewMark, sm._session || null);');
  ok(a > 0 && a < b && b < e && w.indexOf('mm.cardsLate') === w.lastIndexOf('mm.cardsLate'), 'the window\'s own road in the hub says so before it draws, and gives the cards after its answer — wiring pin in ws-handler');
}

console.log('— ④ not found, failed, by another road, young, let go, still at work');
/** a list drawn while the store does not answer, and its late road by the module's own door, the second try near */
const listOf = async (how = {}) => {
  process.env.HOME = HOME; fresh();
  const s = { backend: 'antigravity', backendSessionId: P, buffer: how.text || JOURNAL, _accountId: null, ...(how.live ? { _acpLate() { } } : {}) }, ops = [];
  const read = BF.warmCards(s), mm = new AcpMessageManager('sess-4'); mm.cardsLate = true; mm.onOp((op) => ops.push(op));
  mm.convertHistory(new BF.AgySessionMessages(s, 'sess-4', { buffersDir: BUFS }).raw());
  let shown = true; const awaited = () => (shown ? mm.cardsAwaited() : null);
  const asked = BF.lateCards(s, { awaited, route: (recs) => { for (const r of recs) mm.processLive(r); }, retryMs: 30, log() { } });
  return { s, mm, ops, read, asked, row: rowIn(mm), leave: () => { shown = false; } };
};
{
  const none = await listOf(); const was = none.row.cardReading; answerAll(NONE); await until(() => !none.mm.cardsAwaited().length);
  ok(was === true && none.asked === true && none.row.cardReading === false && !none.row.taskInfo && S_(none.ops.map((o) => [o.op, o.id, o.fields])) === S_([['edit', none.row.id, { cardReading: false, toolCallId: KEY }]]), 'the store knows no such helper: the row says «being read» no more, and stands as it is', none.ops);
  const once = await listOf(); asks.splice(0)[0].fail(); await sleep(12); const mid = once.row.cardReading, quiet = once.ops.length; await until(() => asks.length === 1); answerAll(); await until(() => !once.mm.cardsAwaited().length);
  ok(mid === true && quiet === 0 && once.row.taskInfo && once.row.taskInfo.subId === S && once.ops.length === 1, 'a call that failed is made once more, the row says «being read» until then, and its card comes', { mid, quiet, ops: once.ops.length });
  const twice = await listOf(); asks.splice(0)[0].fail(); await until(() => asks.length === 1); asks.splice(0)[0].fail(); await until(() => !twice.mm.cardsAwaited().length); await sleep(80);
  ok(twice.row.cardReading === false && !twice.row.taskInfo && twice.ops.length === 1 && asks.length === 0, 'one that failed twice: the row says it no more, and nothing is asked a third time', { ops: twice.ops.length, asks: asks.length });
  const left = await listOf(); left.leave(); asks.splice(0)[0].fail(); await sleep(80);
  ok(asks.length === 0 && left.ops.length === 0, 'a list nobody shows any more asks for nothing');
  const own = await listOf(), card = AFS.snapshotsOf({ home: HOME, asks: [{ parentId: P, toolCallId: KEY, step: 6 }] })[0].snap.card;
  own.mm.processLive({ type: 'acp', kind: 'subagent', ts: at(40), ...card }); answerAll(); await sleep(60);
  ok(own.row.taskInfo.subId === S && own.ops.length === 1 && !own.mm.cardsAwaited().length, 'its wrapper\'s own card came first: it is drawn once', own.ops.map((o) => o.op));
  const young = await listOf({ live: true, text: JOURNAL.split('2026-10-21T14:32:31.950Z').join(new Date().toISOString()) });
  ok(young.asked === false && !young.row.cardReading && !young.mm.cardsAwaited().length, 'a start of a moment ago in a live conversation is its wrapper\'s to card: its row says nothing');
  answerAll(NONE);
  const away = await listOf(); away.mm.messages.splice(away.mm.messages.indexOf(away.row), 1); away.mm.messageIndex.delete(away.row.id); const n = away.mm.messages.length; answerAll(); await until(() => !away.mm.cardsAwaited().length);
  ok(away.mm.messages.length === n && away.ops.length === 0, 'a row that left the list meanwhile gets no card at the list\'s end', away.ops.map((o) => o.op));
  // a helper that still works, its card kept: read again behind the history, and it says so only where something changed
  process.env.HOME = HOME_VIEW; fresh();
  const kept = synthetic(); await BF.warmHistory(P, { session: kept }); const p0 = BF.warmCards(kept); answerAll(); await p0;
  const e2 = BF._cardCache.get(`\0${KEY2}`); e2.readAt = Date.now() - BF.REREAD_MS - 1;
  const v = await viewOf('view-4'), ws = wsOf(), r2 = rowIn(v.mm, KEY2); WH.lateCardsTo(ws, 'view-4', v.mm, P, null, null, null, v.sm._session);
  const drawn = r2.taskInfo && r2.taskInfo.status, waits = v.mm.cardsAwaited().map((x) => x.toolCallId).join(); answerAll(); await until(() => ws._lateCards.size === 0);
  ok(drawn === 'running' && !r2.cardReading && waits === KEY2 && ws.frames.length === 0 && ws._lateCards.size === 0, 'a helper that still works, read before: its card stands from the first, it is read again behind the history, and nothing new is said by nobody', { drawn, waits, frames: ws.frames.length });
}

console.log('— ⑤ a start that only a line names');
{
  // the journal of a wrapper that wrote no row for a start, only its line, twice (row B-2063); the conversation's own transcript has the call
  const homeL = homeOf('home-line', [step(0, 'USER_INPUT', { content: 'please start a subagent' }), step(5, 'PLANNER_RESPONSE', { tool_calls: [invoke('示例评审专家', 'review it')] }), step(6, 'GENERIC', { content: made(S) }), step(7, 'PLANNER_RESPONSE', { content: 'started' })]);
  const line = JOURNAL.split('\n').filter(Boolean).filter((l) => !l.includes('"toolCallId"')).flatMap((l) => (l.includes('"noticeKind":"subagents"') ? [l, l] : [l])).join('\n') + '\n';
  const list = (mm) => mm.messages.filter((m) => m.noticeKind !== 'artifact'), words = (mm) => list(mm).map((m) => (m.toolCallId ? 'start' : m.role)).join();   // (a file's card has its own rule: where the card is in hand it is laid by its time)
  const draw = async (answer) => {
    process.env.HOME = homeL; fresh();
    const { s, ops } = liveOf({ text: line }); let first = null;
    await BF.warmHistory(P, { session: s });
    if (answer === 'before') { const p = BF.warmCards(s); answerAll(); await p; }
    await open(s); const mm = s._normalizer; first = { row: { ...rowIn(mm) }, words: words(mm) };
    if (answer !== 'before') { answerAll(answer === 'none' ? NONE : undefined); await until(() => !mm.cardsAwaited().length); }
    return { first, n: list(mm).length, row: rowIn(mm), words: words(mm), ops: ops.map((o) => o.op).join() };
  };
  const behind = await draw('behind'), before = await draw('before'), none = await draw('none');
  ok(behind.first.row.cardReading === true && behind.first.row.content[0].input && behind.row.taskInfo.subId === S && behind.ops === 'edit' && behind.words === behind.first.words, 'it has a row that says its card is being read, and the card takes it', { first: behind.first, ops: behind.ops });
  ok(before.first.row.taskInfo.subId === S && before.ops === '' && none.ops === 'edit' && !none.row.taskInfo && new Set([behind.words, before.words, none.words, before.first.words]).size === 1, 'the list has the same places with the card in hand, behind it, and with none', { behind: behind.words, before: before.words, none: none.words });
  const B = M.load('src/agy-backfill.js', anchored(src('src/agy-backfill.js'), 'if (byNotice) { out.push(rowOfStart(byNotice, r.ts)); reading(byNotice.toolCallId, r.ts); continue; }', 'if (byNotice) continue;', 'no row'), 'no-row');
  process.env.HOME = homeL; const s = { backend: 'antigravity', backendSessionId: P, buffer: line, _accountId: null }; await B.warmHistory(P, { session: s });
  const mm = new AcpMessageManager('sess-5'); mm.cardsLate = true; mm.convertHistory(new B.AgySessionMessages(s, 'sess-5', { buffersDir: BUFS }).raw());
  ok(!rowIn(mm) && list(mm).length === behind.n - 1, 'RED (no row till its card is read): the places below it move by one when it is', { n: mm.messages.length, with: behind.n });
}

console.log('— ⑥ the search of a stopped conversation');
{
  const T = require(path.join(REPO, 'src/transcript-service.js'));
  const svcOf = (X) => X.createTranscriptService({ activeSessions: new Map(), hosts: null, createSessionMessages: (s) => new BF.AgySessionMessages(s, undefined, { buffersDir: BUFS }) });
  const look = async (X) => { process.env.HOME = HOME_VIEW; fresh(); const p = svcOf(X).searchIndexed({ backend: 'antigravity', backendSessionId: P, cwd: '' }, '88/100').then((r) => r.matches.length), first = await Promise.race([p, sleep(250).then(() => 'waiting')]); answerAll(); return [first, await p]; };
  const now = await look(T), WAITS = "store?.cardsForOnce?.(", red = await look(M.load('src/transcript-service.js', anchored(src('src/transcript-service.js'), WAITS, 'store?.nobody?.(', 'search'), 'search'));
  ok(now[0] === 'waiting' && now[1] === 1, 'it answers once, so it waits for the cards, and finds what a helper answered', now);
  ok(red[0] === 0, 'RED (it does not wait): the helper\'s answer is not found, and nothing says why', red);
  process.env.HOME = HOME_VIEW; fresh();
  const page = await Promise.race([svcOf(T).page({ backend: 'antigravity', backendSessionId: P, cwd: '' }, { offset: 0, limit: 50 }), sleep(1500).then(() => null)]);
  ok(!!page && page.messages.length >= 6 && page.messages.some((m) => m.toolCallId === KEY) && !page.messages.some((m) => m.cardReading), 'a page of its history does not', page && page.messages.length);
  answerAll();
}

console.log('— ⑦ what one call reads');
{
  const at2 = [{ parentId: P, toolCallId: KEY, step: 6, subId: S }, { parentId: P, toolCallId: `${P}:16`, step: 6, subId: S }, { parentId: P, toolCallId: `${P}:26`, step: 6, subId: S }], room = path.join(HOME, '.gemini', 'antigravity-cli', 'brain', P, SG);
  const count = (F, broken = null) => {
    const real = fs.readdirSync, n = { messages: 0, subagents: 0 }; let out = null;
    fs.readdirSync = (p, ...a) => { const k = String(p) === path.join(room, 'messages') ? 'messages' : String(p) === path.join(room, 'subagents') ? 'subagents' : null; if (k) { n[k]++; if (k === broken) throw Object.assign(new Error('bad disk'), { code: 'EIO' }); } return real(p, ...a); };
    try { out = F.snapshotsOf({ home: HOME, asks: at2 }); } finally { fs.readdirSync = real; }
    return { ...n, clean: out.map((x) => x.clean), found: out.filter((x) => x.snap && x.snap.card.status === 'completed' && /88\/100/.test(x.snap.card.result)).length };
  };
  const now = count(AFS), red = count(M.load('src/agy-store-fs.js', anchored(src('src/agy-store-fs.js'), 'const read = { ...store, rows:', 'const read = store, unused = { ...store, rows:', 'each'), 'each')), sick = count(AFS, 'messages');
  ok(now.messages === 1 && now.subagents === 1 && now.found === 3 && now.clean.every((x) => x === true), 'three asks of one call read the conversation\'s messages once and its folder of helpers once', now);
  ok(red.messages === 3 && red.subagents === 3 && red.found === 3, 'RED (read for each ask): three times each, for the same three cards', red);
  ok(sick.clean.every((x) => x === false), 'a read that failed counts for each ask that uses it: none is kept as the last word', sick);
  fresh(); process.env.HOME = HOME;
  const many = Array.from({ length: 20 }, (_, i) => ({ toolCallId: `${P}:${100 + i}`, parentId: P, step: 100 + i, ts: null })), p = BF.refreshAsync({ backend: 'antigravity', backendSessionId: P, buffer: '', _accountId: null }, many);
  await sleep(5); const first = asks.map((a) => a.ids); answerAll(NONE); await p;
  ok(first.map((x) => x.length).join() === '8,8,4' && first[0].includes(`${P}:119`) && first[2].includes(`${P}:100`), 'the newest starts are asked first: they stand on the last screen', first.map((x) => [x[0], x.length]));
}

console.log('— ⑧ the page');
{
  const VIEW = src('src/lib/chat-view.js'), { POINT_FIELDS } = require(path.join(REPO, 'src/rewind-door.js'));
  const part = (text, head, end) => { const a = text.indexOf(head), b = text.lastIndexOf('\n  /**', text.indexOf(end, a)); if (a < 0 || b < a) throw new Error(`no such part of the page: ${head}`); return text.slice(a, b).trim(); };
  const editOf = (text) => new Function('POINT_FIELDS', 'ChatRenderers', `return ({ ${part(text, '  _onEditMessage(id, fields) {', '  _setWorkflowVerdict(')} });`)(POINT_FIELDS, {})._onEditMessage;
  const told = (edit, fields, { id = 'view-1:rk', pinned = true } = {}) => {
    const m = { id, role: 'tool', status: 'complete', toolCallId: KEY, toolName: 'other', cardReading: true, content: [{ type: 'tool_result', toolCallId: KEY, toolName: 'other', input: {} }] }, acts = [];
    const v = { _messages: [{ id: 'view-1:a', role: 'user', content: [] }, m], _elements: new Map([[id, { was: true }]]), _pinned: pinned, _syncReviewAvailability() { }, _updateRuns() { }, _patchAgentChip() { }, _freezeAgentStatus() { }, _thawAgentStatus() { }, _statusBar: { updateTask() { } }, _scrollToBottom: () => acts.push('end'), _scheduleScrollBtnSync() { }, _editGapCard: () => acts.push('elsewhere'),
      _withViewportAnchor: (f) => { acts.push('held'); f(); }, _swapMessageEl: (_, el) => acts.push(el.says), _renderers: { renderToolMsg: (x) => ({ says: x.taskInfo ? `card ${x.taskInfo.status}` : x.cardReading ? 'being read' : 'row' }) }, _onEditMessage: edit };
    v._onEditMessage('view-1:rk', fields); return { acts: acts.join(), msg: v._messages[1] };
  };
  const runs = { status: 'pending', toolName: 'Agent', content: [{ type: 'tool_call', toolCallId: KEY, toolName: 'Agent', input: {} }], taskInfo: { subId: S2, type: 'agent', status: 'running' }, cardReading: false, toolCallId: KEY }, done = { ...runs, status: 'complete', taskInfo: { subId: S, type: 'agent', status: 'completed' } }, nothing = { cardReading: false, toolCallId: KEY };
  const now = editOf(VIEW), before = editOf(anchored(VIEW, "    if ('cardReading' in fields) {", "    if (false) {", 'the page before'));
  ok(told(now, runs).acts === 'card running,end' && told(now, done).acts === 'card completed,end' && told(now, nothing).acts === 'row,end', 'a row that waited is drawn again, once: with the card of a helper that has ended, of one that still works, and with none', [told(now, runs), told(now, done), told(now, nothing)].map((x) => x.acts));
  ok(!told(before, runs).acts.includes('card') && !told(before, nothing).acts.includes('row'), 'RED (the page before): the card of a helper that still works is not drawn, and the row goes on saying «being read»', [told(before, runs).acts, told(before, nothing).acts]);
  ok(told(now, done, { pinned: false }).acts === 'held,card completed', 'a reader who went up is held in place');
  const older = told(now, done, { id: 'api:rk' });
  ok(older.acts === 'card completed,end' && older.msg.id === 'api:rk' && older.msg.taskInfo.subId === S, 'a row of an older page, which has a name of its own, is found by its call', older.acts);
  const a = VIEW.indexOf('  async _fetchMessages(offset, limit'), fetchSrc = VIEW.slice(a, VIEW.indexOf('\n  }\n', a) + 4).trim();
  const fetches = new Function(`return ({ ${fetchSrc} });`)()._fetchMessages, w = { _readOnly: true, _fetchMessagePage: async () => { for (const met of w._gapOut) met('view-1:rk', done); return { messages: [{ id: 'api:rk', role: 'tool', toolCallId: KEY }, { id: 'api:b', role: 'user' }] }; } };
  const page = await fetches.call(w, 0, 50);
  ok(page.messages[0].id === 'api:rk' && page.messages[0].taskInfo && page.messages[0].taskInfo.subId === S && !page.messages[1].taskInfo, 'a page still on its way when the card comes takes it', page.messages);
  const R = src('src/lib/chat-renderers.js'), WORDS = 'The card of this subagent is still being read', langs = [];
  for (const l of ['zh', 'ja']) langs.push((await import(path.join(REPO, `src/lib/i18n-${l}.js`))).default[WORDS]);
  ok(R.includes(`if (msg.cardReading && !(msg.taskInfo && msg.taskInfo.subId)) html += \`<div class="chat-sub-none chat-sub-reading">\${escHtml(t('${WORDS}'))}</div>\`;`) && langs.every((x) => typeof x === 'string' && x && x !== WORDS), 'the row\'s own words, in three languages', langs);
}

console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} (${pass} passed)`);
process.exit(fail ? 1 : 0);
