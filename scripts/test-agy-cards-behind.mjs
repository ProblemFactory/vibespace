#!/usr/bin/env node
// NO HISTORY WAITS FOR A HELPER'S CARD (row B-512b; lane lg-providers, 主开发 r19448). WHAT A PERSON MET: a chat opened answered its page after 32 ms and
// sent its history after 8066, the hub's loop free: an Antigravity conversation waited up to 10 s for its helpers' cards before the first answer.
// THE LAW: the last screen first; nothing that is not the conversation itself stands before the first answer. The store of helpers here does not answer
// before it is told to, which is after the history is out; a store that takes ten seconds is one of those.
//   ① A LIVE CONVERSATION: the descriptor's own warm, its own reader, the hub's own rebuild. The history is out before that store has said a word, the start's row says
//     that its card is still being read; the card comes to that very row, once, as an edit; no card is added, none moves, its steps come with it, and
//     what that helper wrote joins the conversation's files without a card at the end. REDS: today's wait; the card's files told as a birth now.
//   ② …with no late road of its own (session._acpLate): this list's own feed.
//   ③ A WINDOW THAT STANDS ON NO LIVE LIST (a View History, an older page, the first page of the window that made the chat by a Resume): its history first, its
//     rows say «ask», and the window's ask by the calls brings each card to it alone; a page that is gone is sent nothing; an ask for a row nobody knows. A conversation
//     that RUNS keeps each step of its helpers once, whoever looks at its history (RED: twice); what an ended helper wrote stands in such a window at its second opening (RED: not yet).
//   ④ «NOT FOUND», A CALL THAT FAILED (before the list was drawn too; made once more), ONE THAT FAILED TWICE: the row says what is so. A CARD THAT CAME BY ANOTHER ROAD is not drawn twice; a
//     young row in a live conversation is its wrapper's; a row that left the list gets no card at the end; a helper that still worked at the look before
//     and has ended since, in a window's own list (RED: it goes on working there).
//   ⑤ A START THAT ONLY A LINE NAMES has its row at every reading: the places below it are the same with its card, without it, before it.
//   ⑥ THE SEARCH of a stopped conversation comes once, so it waits, a running one's ten seconds at most. RED: the search that does not.
//   ⑦ WHY IT TOOK SO LONG: what the asks of one call share is read once, the newest rows are asked first, a read that failed counts for each. RED: read for each.
//   ⑧ THE PAGE's own functions, by their text: a helper that still works takes its row too (RED: the page before), a row is found by its call, a page still on its
//     way takes it, a card said twice is drawn once, a reader's place under a row that the window's top edge cuts (RED), the ask: once a row, again on a new
//     socket; the words in three languages.
//   ⑨ THE FILES OF HELPERS THAT ENDED BEFORE are read behind the history too (RED: waited for).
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
const HD = require(path.join(REPO, 'src/server/journal-head.js')), ACPE = require(path.join(REPO, 'src/server/stdout/acp-events.js')), REG = require(path.join(REPO, 'src/server/artifact-registry.js'));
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
const fresh = () => { asks = []; BF._cardCache.clear(); BF._cardsInflight.clear(); BF._cardsFailed.clear(); BF._historyCache.delete(P); };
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
  ok(s._historyLoaded === true && asks.length === 1 && asks[0].ids.join() === KEY && mm.messages.length > 3, `the store of helpers has not answered, and the history is out (${ms} ms, ${mm.messages.length} cards)`, { ms, asks: asks.length, n: mm.messages.length });
  ok(said.reading === true && !said.card && ops.length === 0 && mm.cardsAwaited().length === 1, 'the start\'s row says that its card is still being read', said);
  answerAll(); await until(() => !mm.cardsAwaited().length); await sleep(20);
  const mine = edits(ops, row.id);
  ok(mine.length === 1 && row.taskInfo && row.taskInfo.subId === S && row.taskInfo.status === 'completed' && row.cardReading === false && mine[0].fields.cardReading === false && mine[0].fields.toolCallId === KEY && /88\/100/.test(mine[0].fields.content[0].output),
    'the card comes behind it, drawn once, in that very row, its answer in it', { edits: mine.length, row: row.taskInfo });
  const wrote = () => Object.values(s._artifacts || {}).filter((r) => /report\.md$/.test(r.path || ''));
  await until(() => wrote().length === 1); await sleep(20);
  const laid = ops.filter((o) => o.op === 'create');   // the card of the file that the helper wrote, at its own moment (row B-512b)
  ok(laid.length === 1 && laid[0].late === true && laid[0].message.noticeKind === 'artifact' && S_(ids(mm).filter((x) => x !== laid[0].message.id)) === S_(before) && !ops.some((o) => o.op === 'move'), 'beside the card of the file that the helper wrote nothing is added, and nothing moves', { before: before.length, now: mm.messages.length, ops: ops.map((o) => o.op) });
  ok(!frames.some((f) => f.type === 'subagent-message') && s.subagentBuffers.get(S).length === 13, 'that helper\'s thirteen steps wait where its card opens them, and none is told as news of a helper that works');
  ok(wrote().length === 1 && wrote()[0].via && wrote()[0].via.kind === 'subagent' && wrote()[0].writes === 1 && wrote()[0].firstAt === Date.parse('2026-10-21T14:32:31.950Z'), 'what it wrote stands among the conversation\'s files, of the time of its start, counted once', wrote());
  const again = await BF.afterTurn(s, {});
  ok(again.length === 0, 'the turn\'s end has nothing more to say of it', again.map((r) => r.kind));

  // RED: today's wait
  fresh();
  const WAIT = 'if (AGY_BACKFILL.readInPlace()) await cards;', D = M.load('src/harnesses/antigravity.js', anchored(src('src/harnesses/antigravity.js'), WAIT, 'await cards;', 'waits'), 'waits'), w = liveOf();
  const opened = open(w.s, D).then(() => 'out'); await until(() => asks.length === 1); const first = await Promise.race([opened, sleep(300).then(() => 'waiting')]);
  answerAll(); const then = await opened;
  ok(first === 'waiting' && then === 'out' && rowIn(w.s._normalizer).taskInfo.subId === S, 'RED (the cards waited for, as today): the history is not out while the store of helpers does not answer', { first, then });

  // RED: its steps told as news
  fresh();
  const NEWS = M.load('src/server/stdout/acp-events.js', anchored(src('src/server/stdout/acp-events.js'), 'msg.past === true ? () => { } : broadcastToSession', 'broadcastToSession', 'news'), 'news'), n = liveOf({ Events: NEWS });
  await open(n.s); answerAll(); await until(() => !n.s._normalizer.cardsAwaited().length);
  ok(n.frames.filter((f) => f.type === 'subagent-message' && f.subId === S).length === 13, 'RED (told as a helper that works): thirteen messages go to the page, whose card then says that it is responding', n.frames.length);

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
  ok(typeof s._acpLate === 'undefined' && reading === true && row.taskInfo && row.taskInfo.subId === S && edits(ops, row.id).length === 1 && S_(ids(mm)) === S_(before) && s.subagentBuffers.get(S).length === 13, 'its history is out at once, and the card comes to its row by this list\'s own feed, its steps kept for its timeline', { ms, reading,  ops: ops.map((o) => o.op) });
  // a history drawn anew meanwhile: the old list is told nothing, the new one asks for itself
  fresh();
  const two = liveOf(); await open(two.s); const old = two.s._normalizer; two.s._historyLoaded = false; await open(two.s); const now = two.s._normalizer;
  const told = asks.length; answerAll(); await until(() => !now.cardsAwaited().length);
  ok(old !== now && told === 1 && !rowIn(old).taskInfo && rowIn(now).taskInfo.subId === S && edits(two.ops, rowIn(now).id).length === 1, 'a history drawn anew while the card is read: one ask, and the card goes to the list that stands', { told, edits: two.ops.length });
}

/** the page's own ask (chat-view `_askCards`, by its text) over a window's rows → what it sends */
const VIEW = src('src/lib/chat-view.js'), asker = (() => { const a = VIEW.indexOf('  _askCards({ anew = false } = {}) {'); return new Function(`return ({ ${VIEW.slice(a, VIEW.indexOf('\n  }\n', a) + 4).trim()} });`)()._askCards; })();
const win = (messages, host = '', more = {}) => ({ sessionId: 'w1', _messages: messages, sent: [], _getSessionIds: () => ({ backend: 'antigravity', backendSessionId: P, host }), get ws() { return { send: (m) => this.sent.push(m) }; }, _askCards: asker, ...more });

console.log('— ③ a window that stands on no live list');
const synthetic = () => ({ backend: 'antigravity', backendSessionId: P, claudeSessionId: P, agentKind: 'primary', cwd: '', buffer: '' });
/** …as src/ws-handler.js opens a View History (`id`: the window's; an older page over HTTP, or the first one of a window that made its chat, is drawn under 'api') */
const viewOf = async (id = 'view-1', session = null, files = null) => {
  await H.store.warmTranscript(P, '', { remote: false, ...(session ? { session } : {}) });
  const sm = new BF.AgySessionMessages(session || synthetic(), undefined, { buffersDir: BUFS }), mm = N.createMessageManager('antigravity', id, { threadId: P });
  mm.cardsLate = 'ask';
  await N.convertWithCards(mm, sm.raw(), [], files ? { artifacts: N.artifactDeriveOpts({ backend: 'antigravity', cwd: '/home/u/workspace' }) } : {});
  return { sm, mm };
};
/** what a window asks and hears (src/ws-handler.js `cards-ask`) */
const askOf = (calls, session = synthetic(), X = N) => { const got = { ops: [], there: true }; got.asked = X.helperCardsAsked(session, calls, (op) => got.ops.push(JSON.parse(JSON.stringify(op))), () => got.there); return got; };
{
  process.env.HOME = HOME_VIEW; fresh();
  const v = await viewOf(), r1 = rowIn(v.mm), r2 = rowIn(v.mm, KEY2);
  ok(v.mm.messages.length >= 6 && asks.length === 1 && r1.cardReading === 'ask' && r2.cardReading === 'ask' && !r1.taskInfo, 'a View History is out while the store is silent, and both starts say that their cards are being read, and that the window asks', { n: v.mm.messages.length, r1: r1.cardReading, r2: r2.cardReading });
  const w = askOf([KEY, KEY2]); await w.asked; const early = w.ops.length, calls = asks.length; answerAll(); await until(() => w.ops.length === 2);
  const of = (k) => w.ops.find((o) => o.fields && o.fields.toolCallId === k);
  ok(early === 0 && calls === 1 && w.ops.length === 2 && w.ops.every((o) => o.op === 'edit' && o.fields.cardReading === false) && of(KEY).fields.taskInfo.subId === S && of(KEY).fields.taskInfo.status === 'completed' && of(KEY2).fields.taskInfo.subId === S2 && of(KEY2).fields.taskInfo.status === 'running' && of(KEY2).fields.status === 'pending',
    'its ask reads nothing anew: each card comes when the store answers, once, named by its call; one helper has answered, the other still works', w.ops.map((o) => [o.op, o.fields && o.fields.toolCallId]));
  const kept = askOf([KEY]); await until(() => kept.ops.length === 1);
  ok(kept.ops.length === 1 && kept.ops[0].fields.taskInfo.subId === S && asks.length === 0, 'asked again (a new socket): the card that is kept, at once');
  const none = askOf([`${P}:99`, 'no call', 7, `../${KEY}`]); await until(() => asks.length === 1); const only = asks[0].ids.join(); answerAll(); await until(() => none.ops.length === 1); const junk = askOf('all of it'), empty = askOf([]); await junk.asked; await empty.asked; await sleep(20);
  ok(only === `${P}:99` && JSON.stringify(none.ops.map((o) => o.fields)) === JSON.stringify([{ cardReading: false, toolCallId: `${P}:99` }]) && !junk.ops.length && !empty.ops.length && !asks.length, 'a start that the store does not know: its row says it no more; what is no call at all is not asked for', { only, ops: none.ops });
  fresh(); await viewOf('view-2'); const gone = askOf([KEY]); await gone.asked; gone.there = false; answerAll(); await sleep(60);
  ok(gone.ops.length === 0, 'a page that is gone is sent nothing');
  await N.helperCardsAsked({ backend: 'opencode', backendSessionId: 'ses_1', buffer: '' }, [KEY], () => { throw new Error('nobody'); });
  // THE WINDOW THAT MAKES THE CHAT BY A RESUME: the conversation runs and its list here is not loaded, so its first page is this one, under its account's session
  fresh(); const run = synthetic(); const fed = []; run._acpLate = (recs) => fed.push(...recs); run._normalizer = N.createMessageManager('antigravity', 'sess-r', { threadId: P });
  const first = await viewOf('api', run), a = askOf([KEY, KEY2], run); await a.asked; answerAll(); await until(() => a.ops.length === 2);
  ok(rowIn(first.mm).cardReading === 'ask' && a.ops.length === 2 && run._normalizer.messages.length === 0 && fed.length > 13 && fed.every((r) => r.kind === 'sub' && r.past === true) && fed.filter((r) => r.subId === S).length === 13, 'the first page of a resumed chat: its two cards come to that window\'s rows, none to the list of the hub, which is told the helpers\' steps alone, for their timelines', { ops: a.ops.length, list: run._normalizer.messages.length, fed: fed.map((r) => r.kind).join() });
  // A CONVERSATION THAT RUNS, its wrapper writing its helpers' steps: they came by its stream; or the hub was started since and only its ring names them; or its start is a moment old. A View History asks for the same card
  const subs = AFS.snapshotsOf({ home: HOME_VIEW, asks: [{ parentId: P, toolCallId: KEY, step: 6 }] })[0].snap.subs.map((x) => ({ type: 'acp', kind: 'sub', ...x })), { feed } = require(path.join(REPO, 'src/server/acp-subagents.js'));
  const held = async (how, X = BF) => {
    const real = { cardsFor: H.store.cardsFor, lateCards: H.store.lateCards }, now = TWO.map((x) => ({ ...x, created_at: new Date().toISOString() }));
    process.env.HOME = how === 'young' ? homeOf(`home-young-${X === BF}`, now) : HOME_VIEW; fresh(); X._cardsPool().call = pool.call; X._historyCache.delete(P); X._cardCache.clear();
    const { s } = liveOf({ text: how === 'ring' ? subs.slice(0, 10).map((x) => JSON.stringify(x)).join('\n') + '\n' : '' });
    if (how === 'stream') for (const x of subs) feed(s, 'sess-1', x, () => { });
    H.store.cardsFor = (a, b) => X.cardsFor(a, b); H.store.lateCards = (a, b) => X.lateCards(a, b);
    try { const w = askOf([KEY], s); await w.asked; answerAll(); await until(() => w.ops.length === 1); await sleep(10); return { card: (w.ops[0].fields.taskInfo || {}).status, steps: ((s.subagentBuffers && s.subagentBuffers.get(S)) || []).length }; }
    finally { Object.assign(H.store, real); }
  };
  const its = [await held('stream'), await held('ring'), await held('young'), await held('nobody')], B2 = M.load('src/agy-backfill.js', anchored(src('src/agy-backfill.js'), 'theirs = live && !fed && wrappers(session, e);', 'theirs = false;', 'fed twice'), 'fed-twice'), twice = [await held('stream', B2), await held('ring', B2), await held('young', B2)];
  ok(subs.length === 13 && its.every((x) => x.card === 'completed') && its.map((x) => x.steps).join() === '13,0,0,13', 'a View History of a chat that runs: the window has the card, and the chat\'s own record of that helper holds each step once: the thirteen that came stay thirteen, those that its wrapper writes are left to it, and one that nobody wrote is given them', its);
  ok(twice.map((x) => x.steps).join() === '26,13,13', 'RED (fed whatever is there): twenty-six, and its timeline shows each message twice; or thirteen beside those that its wrapper writes', twice);
  // WHAT AN ENDED HELPER WROTE, in a window of its own: its transcript is read behind the ask, so the second opening draws the file's card
  const second = async (X, name) => {
    process.env.HOME = homeOf(name, TWO); fresh(); const drawn = (v) => v.mm.messages.filter((m) => m.noticeKind === 'artifact').length, r0 = REG.helperReadStats().read;
    const one = await viewOf('files-1', null, true), w = askOf([KEY, KEY2], synthetic(), X); await w.asked; answerAll(); await until(() => w.ops.length === 2); const began = await until(() => REG.helperReadStats().read > r0, X === N ? 8000 : 300);
    if (began) await REG.helperPrefetch(synthetic(), [{ type: 'acp', kind: 'subagent', ...AFS.snapshotsOf({ home: process.env.HOME, asks: [{ parentId: P, toolCallId: KEY, step: 6 }] })[0].snap.card, home: process.env.HOME }], { above: 'whole' });   // (in the one line of those reads: behind the one that began)
    const reads = REG.helperReadStats().read - r0, two = await viewOf('files-2', null, true); return { one: drawn(one), reads, two: drawn(two) };
  };
  const NR = M.load('src/normalizers.js', anchored(src('src/normalizers.js'), 'if (ended.length && artifactHelperPrefetch)', 'if (false)', 'third'), 'third'); NR.setArtifactHelperSource(REG.helperOps, REG.helperPrefetch, REG.learnHelpers);
  const files = await second(N, 'home-second'), later = await second(NR, 'home-third');
  ok(files.one === 0 && files.reads === 1 && files.two === 1, 'what that helper wrote is read behind the ask, once, and its card stands at the second opening', files);
  ok(later.one === 0 && later.reads === 0 && later.two === 0, 'RED (read by the second opening alone): not before the third', later);
  await until(() => !BF._cardsInflight.size || (answerAll(), false));
  const wsh = src('src/ws-handler.js'), ts = src('src/transcript-service.js'), at0 = wsh.indexOf("            mm.cardsLate = 'ask';");
  ok(at0 > 0 && at0 < wsh.indexOf('convertWithCards(mm, sm.raw(), browserCardsFor(') && /case 'cards-ask': \{[\s\S]*?helperCardsAsked\(of \|\| \{[^}]*\}, data\.calls, \(op\) => \{ if \(ws\.readyState === WS_OPEN\) ws\.send\(JSON\.stringify\(\{ type: 'msg', sessionId: data\.sessionId, \.\.\.op \}\)\); \}/.test(wsh) && ts.indexOf("mm.cardsLate = 'ask';") > 0 && ts.indexOf("mm.cardsLate = 'ask';") < ts.indexOf('mm.convertHistoryAsync(sm.raw())'),
    'the hub draws both lists with that word and answers the window\'s ask to it alone — wiring pins in ws-handler and transcript-service');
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
  // …and what was «not found» is looked for again after a minute: its row says nothing of that, and a card that is there now takes it
  { const e = BF._cardCache.get(`\0${KEY}`); e.neg.at = 0; e.readAt = 0; const s = { backend: 'antigravity', backendSessionId: P, buffer: JOURNAL, _accountId: null }, ops = []; BF.warmCards(s); const mm = new AcpMessageManager('sess-4'); mm.cardsLate = true; mm.onOp((op) => ops.push(op)); mm.convertHistory(new BF.AgySessionMessages(s, 'sess-4', { buffersDir: BUFS }).raw());
    const row = rowIn(mm), said = row.cardReading, waits = mm.cardsAwaited().length, out = asks.length; BF.lateCards(s, { awaited: () => mm.cardsAwaited(), route: (recs) => { for (const r of recs) mm.processLive(r); } }); answerAll(); await until(() => !mm.cardsAwaited().length);
    ok(out === 1 && !said && waits === 1 && row.taskInfo && row.taskInfo.subId === S && ops.length === 1, '…looked for again a minute later: the row says nothing of it, and the card that is there now takes it', { out, said, waits, ops: ops.length }); }
  const once = await listOf(); asks.splice(0)[0].fail(); await sleep(12); const mid = once.row.cardReading, quiet = once.ops.length; await until(() => asks.length === 1); answerAll(); await until(() => !once.mm.cardsAwaited().length);
  ok(mid === true && quiet === 0 && once.row.taskInfo && once.row.taskInfo.subId === S && once.ops.length === 1, 'a call that failed is made once more, the row says «being read» until then, and its card comes', { mid, quiet, ops: once.ops.length });
  const twice = await listOf(); asks.splice(0)[0].fail(); await until(() => asks.length === 1); asks.splice(0)[0].fail(); await until(() => !twice.mm.cardsAwaited().length); await sleep(80);
  ok(twice.row.cardReading === false && !twice.row.taskInfo && twice.ops.length === 1 && asks.length === 0, 'one that failed twice: the row says it no more, and nothing is asked a third time', { ops: twice.ops.length, asks: asks.length });
  // …and one that failed BEFORE the list was drawn: nothing was out any more when the rows were laid
  process.env.HOME = HOME; fresh();
  { const s = { backend: 'antigravity', backendSessionId: P, buffer: JOURNAL, _accountId: null }, p = BF.warmCards(s), ops = []; asks.splice(0)[0].fail(); await p; const mm = new AcpMessageManager('sess-4'); mm.cardsLate = true; mm.onOp((op) => ops.push(op)); mm.convertHistory(new BF.AgySessionMessages(s, 'sess-4', { buffersDir: BUFS }).raw());
    const row = rowIn(mm), said = row.cardReading; BF.lateCards(s, { awaited: () => mm.cardsAwaited(), route: (recs) => { for (const r of recs) mm.processLive(r); }, retryMs: 30, log() { } }); await until(() => asks.length === 1); answerAll(); await until(() => !mm.cardsAwaited().length);
    ok(said === true && row.taskInfo && row.taskInfo.subId === S && ops.length === 1, 'a call that had failed before the list was drawn: the row says «being read» all the same, the call is made once more, and its card comes', { said, ops: ops.length }); }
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
  // A HELPER THAT STILL WORKED AT THE LOOK BEFORE, its card kept as it was then. The next View History draws that card at once; the window asks for it by the page's own rule, and what it is now takes its row
  const WORKS = (x) => AFS.snapshotsOf(x).map((g) => (g.toolCallId === KEY ? { ...g, snap: { ...g.snap, final: false, card: { ...g.snap.card, status: 'running', result: '' } } } : g)), old = () => { for (const k of [KEY, KEY2]) { const e = BF._cardCache.get(`\0${k}`); e.readAt = Date.now() - BF.REREAD_MS - 1; if (e.neg) e.neg.at = 0; } };
  const next = async (first, Mgr = null) => {
    process.env.HOME = HOME_VIEW; fresh(); await viewOf('view-4'); answerAll(first); await until(() => !BF._cardsInflight.size); old();
    let mm; if (Mgr) { await H.store.warmTranscript(P, '', {}); mm = new Mgr('view-5'); mm.cardsLate = 'ask'; mm.convertHistory(new BF.AgySessionMessages(synthetic(), undefined, { buffersDir: BUFS }).raw()); } else mm = (await viewOf('view-5')).mm;
    const row = rowIn(mm), was = { card: row.taskInfo ? row.taskInfo.status : null, says: row.cardReading || null, other: rowIn(mm, KEY2).cardReading || null }, page = win(mm.messages); page._askCards(); await sleep(15);
    const calls = page.sent.length ? page.sent[0].calls : [], w = askOf(calls); await w.asked; answerAll(); await until(() => (!calls.length || w.ops.length === 2) && !BF._cardsInflight.size);   // (what it answers is kept before the next scene begins anew)
    const op = w.ops.find((o) => o.fields.toolCallId === KEY), of2 = w.ops.find((o) => o.fields.toolCallId === KEY2), r2 = rowIn(mm, KEY2);
    return { was, calls: calls.length, now: op && op.fields.taskInfo ? op.fields.taskInfo.status : null, answer: !!op && /88\/100/.test((op.fields.content && op.fields.content[0].output) || ''), same: !!of2 && !!of2.fields.taskInfo && S_([r2.status, r2.content, r2.taskInfo]) === S_([of2.fields.status, of2.fields.content, of2.fields.taskInfo]) };
  };
  const ended = await next(WORKS), there = await next(NONE), Quiet = M.load('src/acp-message-manager.js', anchored(src('src/acp-message-manager.js'), "if (known && this.cardsLate !== 'ask') return;", 'if (known) return;', 'as then'), 'as-then').AcpMessageManager, still = await next(WORKS, Quiet);
  ok(ended.was.card === 'running' && ended.was.says === 'again' && ended.was.other === 'again' && ended.calls === 2 && ended.now === 'completed' && ended.answer && ended.same, 'a helper that still worked at the look before and has ended since: its card stands from the first, as it was; the window asks, and its end and its answer take the row; of one that still works the answer says what is drawn', ended);
  ok(there.was.card === null && there.was.says === 'again' && there.calls === 2 && there.now === 'completed', 'a start that had no helper at the look before and has one now: its card takes the row', there);
  ok(still.was.card === 'running' && still.was.says === null && still.calls === 0 && still.now === null, 'RED (its row says nothing, and nobody asks): it goes on working in that window for as long as it is open', still);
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
  const look = async (X) => { process.env.HOME = HOME_VIEW; fresh(); let out = null; const p = svcOf(X).searchIndexed({ backend: 'antigravity', sessionId: P, cwd: '' }, '88/100').then((r) => { out = r.matches.length; }); await until(() => asks.length === 1); await sleep(80); const silent = out; answerAll(); await p; return [silent, out]; };
  const now = await look(T); ok(now[0] === null && now[1] === 1, 'it answers once, so it waits for the cards, and finds what a helper answered', now);
  const X = M.load('src/transcript-service.js', anchored(src('src/transcript-service.js'), 'store?.cardsForOnce?.(', 'store?.nobody?.(', 'search'), 'search'); process.env.HOME = HOME_VIEW; fresh();
  const red = await svcOf(X).searchIndexed({ backend: 'antigravity', sessionId: P, cwd: '' }, '88/100'); const silent = asks.length; answerAll(); await until(() => !BF._cardsInflight.size);   // (what it answers is kept before the next scene begins anew)
  ok(red.matches.length === 0 && silent === 1, 'RED (it does not wait): the helper\'s answer is not found, the store still silent, and nothing says why', { matches: red.matches.length, silent });
  const bound = async (session) => { const real = BF.warmCards; let ms = null; BF.warmCards = async (_, o) => { ms = o.waitMs; }; try { await H.store.cardsForOnce(P, { session }); } finally { BF.warmCards = real; } return ms; }, bounds = [await bound(null), await bound(synthetic())];
  ok(bounds.join() === '60000,10000', 'a stopped conversation\'s search waits a minute at most, a running one\'s ten seconds', bounds);
  process.env.HOME = HOME_VIEW; fresh();
  const page = await Promise.race([svcOf(T).page({ backend: 'antigravity', sessionId: P, cwd: '' }, { offset: 0, limit: 50 }), sleep(8000).then(() => null)]);
  ok(!!page && page.messages.length >= 6 && page.messages.some((m) => m.toolCallId === KEY) && asks.length === 1 && page.messages.filter((m) => m.cardReading === 'ask').length === 2, 'a page of its history does not, and its rows say that the window asks', page && page.messages.length);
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
  const parent = path.join(HOME_VIEW, '.gemini', 'antigravity-cli', 'brain', P, SG, 'logs', 'transcript.jsonl'), opens = (F) => { const real = fs.openSync; let n = 0, out = null; fs.openSync = (p, ...a) => { if (String(p) === parent) n++; return real(p, ...a); }; try { out = F.snapshotsOf({ home: HOME_VIEW, asks: at2.map(({ subId, ...x }) => x) }); } finally { fs.openSync = real; } return { n, found: out.filter((x) => x.snap && x.snap.subId === S).length }; };
  const now = count(AFS), red = count(M.load('src/agy-store-fs.js', anchored(src('src/agy-store-fs.js'), 'const read = { ...store, rows:', 'const read = store, unused = { ...store, rows:', 'each'), 'each')), sick = count(AFS, 'messages');
  ok(now.messages === 1 && now.subagents === 1 && now.found === 3 && now.clean.every((x) => x === true), 'three asks of one call read the conversation\'s messages once and its folder of helpers once', now);
  ok(red.messages === 3 && red.subagents === 3 && red.found === 3, 'RED (read for each ask): three times each, for the same three cards', red);
  const by1 = opens(AFS), by3 = opens(M.load('src/agy-store-fs.js', anchored(src('src/agy-store-fs.js'), 'shared.has(rel) && max === undefined ?', 'false ?', 'transcript'), 'transcript'));
  ok(by1.found === 3 && by3.found === 3 && by3.n > by1.n && by3.n % by1.n === 0, `starts whose helper no id names look for it in the conversation's transcript: read once a call (${by1.n} openings of it; RED, for each: ${by3.n})`, { by1, by3 });
  ok(sick.clean.every((x) => x === false), 'a read that failed counts for each ask that uses it: none is kept as the last word', sick);
  fresh(); process.env.HOME = HOME;
  const many = Array.from({ length: 20 }, (_, i) => ({ toolCallId: `${P}:${100 + i}`, parentId: P, step: 100 + i, ts: null })), p = BF.refreshAsync({ backend: 'antigravity', backendSessionId: P, buffer: '', _accountId: null }, many);
  await sleep(5); const first = asks.map((a) => a.ids); answerAll(NONE); await p;
  ok(first.map((x) => x.length).join() === '8,8,4' && first[0].includes(`${P}:119`) && first[2].includes(`${P}:100`), 'the newest starts are asked first: they stand on the last screen', first.map((x) => [x[0], x.length]));
}

console.log('— ⑧ the page');
{
  const { POINT_FIELDS } = require(path.join(REPO, 'src/rewind-door.js'));
  const part = (text, head, end) => { const a = text.indexOf(head), b = text.lastIndexOf('\n  /**', text.indexOf(end, a)); if (a < 0 || b < a) throw new Error(`no such part of the page: ${head}`); return text.slice(a, b).trim(); };
  const editOf = (text) => new Function('POINT_FIELDS', 'ChatRenderers', `return ({ ${part(text, '  _onEditMessage(id, fields) {', '  _setWorkflowVerdict(')} });`)(POINT_FIELDS, {})._onEditMessage;
  const told = (edit, fields, { id = 'view-1:rk', pinned = true, twice = false, reading = true, card = {} } = {}) => {
    const m = { id, role: 'tool', status: 'complete', toolCallId: KEY, toolName: 'other', cardReading: reading, content: [{ type: 'tool_result', toolCallId: KEY, toolName: 'other', input: {} }], ...card }, acts = [];
    const v = { _messages: [{ id: 'view-1:a', role: 'user', content: [] }, m], _elements: new Map([[id, { offsetTop: 10 }]]), _messageList: { scrollTop: 0 }, _pinned: pinned, _syncReviewAvailability() { }, _updateRuns() { }, _patchAgentChip() { }, _freezeAgentStatus() { }, _thawAgentStatus() { }, _statusBar: { updateTask() { } }, _scrollToBottom: () => acts.push('end'), _scheduleScrollBtnSync() { }, _editGapCard: () => acts.push('elsewhere'),
      _withViewportAnchor: (f) => { acts.push('held'); f(); }, _swapMessageEl: (_, el) => acts.push(el.says), _renderers: { renderToolMsg: (x) => ({ says: x.taskInfo ? `card ${x.taskInfo.status}` : x.cardReading ? 'being read' : 'row' }) }, _onEditMessage: edit };
    v._onEditMessage('view-1:rk', fields); if (twice) v._onEditMessage('cards:rk', JSON.parse(JSON.stringify(fields))); return { acts: acts.join(), msg: v._messages[1] };
  };
  const runs = { status: 'pending', toolName: 'Agent', content: [{ type: 'tool_call', toolCallId: KEY, toolName: 'Agent', input: {} }], taskInfo: { subId: S2, type: 'agent', status: 'running' }, cardReading: false, toolCallId: KEY }, done = { ...runs, status: 'complete', taskInfo: { subId: S, type: 'agent', status: 'completed' } }, nothing = { cardReading: false, toolCallId: KEY };
  const now = editOf(VIEW), before = editOf(anchored(VIEW, "    if (('exitCard' in fields && !fields.status) || 'cardReading' in fields) {", "    if ('exitCard' in fields && !fields.status) {", 'the page before'));
  ok(told(now, runs).acts === 'card running,end' && told(now, done).acts === 'card completed,end' && told(now, nothing).acts === 'row,end', 'a row that waited is drawn again, once: with the card of a helper that has ended, of one that still works, and with none', [told(now, runs), told(now, done), told(now, nothing)].map((x) => x.acts));
  ok(!told(before, runs).acts.includes('card') && !told(before, nothing).acts.includes('row'), 'RED (the page before): the card of a helper that still works is not drawn, and the row goes on saying «being read»', [told(before, runs).acts, told(before, nothing).acts]);
  ok(told(now, done, { twice: true }).acts === 'card completed,end' && told(now, runs, { twice: true }).acts === 'card running,end' && told(now, nothing, { twice: true }).acts === 'row,end', 'a card that is said twice, to the list and to the window that asked, is drawn once', told(now, done, { twice: true }).acts);
  const { cardReading: _r, toolCallId: _t, ...stood } = runs, anew = [told(now, done, { reading: 'again', card: stood }), told(now, runs, { reading: 'again', card: stood }), told(now, nothing, { reading: 'again' })];
  ok(anew.map((x) => x.acts).join('|') === 'card completed,end||' && anew.every((x) => x.msg.cardReading === false), 'a card that was only looked at anew is drawn again where it has changed, and stands untouched where it has not', anew.map((x) => x.acts));
  ok(told(now, done, { pinned: false }).acts === 'held,card completed', 'a reader who went up: the card is laid by the page\'s own hold of a place');
  // …AND THAT HOLD, by its own text, over a list whose places are counted: three cards of 100, the window's top edge in the middle of the first, which becomes a card of 260
  const holdOf = (text) => { const a = text.indexOf('  _withViewportAnchor(fn, leaves = null) {'), h = new Function(`return ({ ${text.slice(a, text.indexOf('\n  }\n', a) + 4).trim()} });`)()._withViewportAnchor; if (a < 0) throw new Error('no such part of the page'); return h; };
  const cut = (text, top) => {
    const list = { children: [], scrollTop: top }, el = (id, h) => ({ id, offsetHeight: h, classList: { contains: () => false }, get offsetTop() { let y = 0; for (const c of list.children) { if (c === this) return y; y += c.offsetHeight; } return -1; }, get isConnected() { return list.children.includes(this); }, offsetParent: {} });
    const row = el('row', 100), next = el('next', 100), card = el('card', 260); list.children.push(row, next, el('last', 900));
    const m = { id: 'view-1:rk', role: 'tool', status: 'complete', toolCallId: KEY, cardReading: true, content: [{}] }, v = { _messages: [m], _elements: new Map([[m.id, row]]), _messageList: list, _pinned: false, _withViewportAnchor: holdOf(text), _trace() { }, _syncReviewAvailability() { }, _scheduleScrollBtnSync() { }, _renderers: { renderToolMsg: () => card }, _swapMessageEl: (a, b) => { list.children[list.children.indexOf(a)] = b; }, _onEditMessage: editOf(text) };
    const was = next.offsetTop - list.scrollTop; v._onEditMessage(m.id, done); return next.offsetTop - list.scrollTop - was;
  };
  const LEAVES = 'el.offsetTop < this._messageList.scrollTop ? [el] : null';
  ok(cut(VIEW, 50) === 0 && cut(VIEW, 100) === 0 && cut(anchored(VIEW, LEAVES, 'null', 'holds nobody'), 50) === 160, 'what a reader has under the row stays where it is, also where the window\'s top edge cuts the row itself; RED (the row that goes holds the place): it moves by what the card is taller', [cut(VIEW, 50), cut(VIEW, 100), cut(anchored(VIEW, LEAVES, 'null', 'holds nobody'), 50)]);
  // THE ASK
  const rowsOf = (...says) => says.map((x, i) => ({ id: `m${i}`, role: 'tool', toolCallId: `${P}:${i}`, cardReading: x }));
  const w1 = win(rowsOf('ask', true, false, 'ask', undefined)); w1._askCards(); w1._askCards(); await sleep(15); const once = w1.sent.length; w1._askCards(); await sleep(15); const still = w1.sent.length; w1._messages.push(...rowsOf('ask', 'ask', 'ask', 'ask', 'ask', 'ask').slice(5)); w1._askCards(); await sleep(15); const more = w1.sent.length; w1._askCards({ anew: true }); await sleep(15); w1._cardsAsked.delete(`${P}:3`); w1._askCards(); await sleep(15);
  const w2 = win(rowsOf('ask'), 'm1'), w3 = win(rowsOf(true, false)); w2._askCards(); w3._askCards(); await sleep(15);
  ok(once === 1 && JSON.stringify(w1.sent[0]) === JSON.stringify({ type: 'cards-ask', sessionId: 'w1', backend: 'antigravity', backendSessionId: P, calls: [`${P}:0`, `${P}:3`] }) && still === 1 && more === 2 && w1.sent[1].calls.join() === `${P}:5` && w1.sent.length === 4 && w1.sent[2].calls.length === 3 && w1.sent[3].calls.join() === `${P}:3` && !w2.sent.length && !w3.sent.length,
    'a window asks for the rows that say so, all in one ask behind the drawing, once a row, for a later page\'s alone, for all that still wait on a new socket, and for a row that was laid anew; none for a list that is given them, none for another machine\'s', w1.sent);
  const w4 = win(rowsOf(true, false, 'again', 'ask', undefined), '', { _readOnly: true }), w5 = win(rowsOf(true, 'again')); w4._askCards(); w5._askCards(); await sleep(15);
  ok(w4.sent.length === 1 && w4.sent[0].calls.join() === [0, 2, 3].map((i) => `${P}:${i}`).join() && w5.sent.length === 1 && w5.sent[0].calls.join() === `${P}:1`, 'a read-only window asks for every row that still waits, also one that its list was to be given: it is none of that list\'s windows, or is one no more', [w4.sent, w5.sent]);
  const says = (t) => VIEW.split(t).length === 2;
  ok(says('if (msg.cardReading && (msg.cardReading !== true || this._readOnly)) { this._cardsAsked?.delete(msg.toolCallId); this._askCards?.(); }') && /  _setReadOnly\(\) \{[\s\S]{0,900}?this\._readOnly = true;[^\n]*\n[^\n]*\n    this\._askCards\?\.\(\);/.test(VIEW) && says('if (up) { this._copyHere(); this._askCards({ anew: true }); }') && says('if (this._cardsAsked) this._askCards({ anew: true });'), 'where it is asked: as such a row is drawn, as a window becomes read-only, and on a new socket of a history\'s window and of a chat\'s — wiring pins in chat-view');
  const older = told(now, done, { id: 'api:rk' });
  ok(older.acts === 'card completed,end' && older.msg.id === 'api:rk' && older.msg.taskInfo.subId === S, 'a row of an older page, which has a name of its own, is found by its call', older.acts);
  const a = VIEW.indexOf('  async _fetchMessages(offset, limit'), fetchSrc = VIEW.slice(a, VIEW.indexOf('\n  }\n', a) + 4).trim();
  const fetches = new Function(`return ({ ${fetchSrc} });`)()._fetchMessages, w = { _readOnly: true, _fetchMessagePage: async () => { for (const met of w._gapOut) met('view-1:rk', done); return { messages: [{ id: 'api:rk', role: 'tool', toolCallId: KEY }, { id: 'api:b', role: 'user' }] }; } };
  const page = await fetches.call(w, 0, 50);
  ok(page.messages[0].id === 'api:rk' && page.messages[0].taskInfo && page.messages[0].taskInfo.subId === S && !page.messages[1].taskInfo, 'a page still on its way when the card comes takes it', page.messages);
  const R = src('src/lib/chat-renderers.js'), WORDS = 'The card of this subagent is still being read', langs = [];
  for (const l of ['zh', 'ja']) langs.push((await import(path.join(REPO, `src/lib/i18n-${l}.js`))).default[WORDS]);
  ok(R.includes(`if (msg.cardReading && msg.cardReading !== 'again' && !(msg.taskInfo && msg.taskInfo.subId)) html += \`<div class="chat-sub-none chat-sub-reading">\${escHtml(t('${WORDS}'))}</div>\`;`) && langs.every((x) => typeof x === 'string' && x && x !== WORDS), 'the row\'s own words, in three languages', langs);
}

console.log('— ⑨ the files of helpers that ended before');
{
  // the card in hand, its helper's own transcript (what it wrote) not read yet: the hub's reader of it held
  const CX = require(path.join(REPO, 'src/adapters/codex.js')), real = CX.readJsonlBoundedParsedPagedAsync, held = [];
  const scene = async (behind) => {
    // (what was read of it is kept by the file's size and time: each scene has a home of its own, and so a file of its own)
    process.env.HOME = homeOf(`home-files-${behind}`); fresh(); held.length = 0; REG._setHelperPrefetchMsForTest(400); H.helperFilesBehind = behind;
    const { s, ops } = liveOf(), p = BF.warmCards(s); answerAll(); await p;
    CX.readJsonlBoundedParsedPagedAsync = (...a) => new Promise((res) => held.push(() => res(real(...a))));
    try {
      let out = 'waiting'; const opened = open(s).then(() => { out = 'out'; }); await until(() => held.length === 1 || out === 'out'); await sleep(60);
      const first = out; await opened; const row = !!(rowIn(s._normalizer) || {}).taskInfo; for (const go of held.splice(0)) go(); const had = () => Object.values(s._artifacts || {}).filter((r) => /report\.md$/.test(r.path || '')); await until(() => { for (const go of held.splice(0)) go(); return had().length === 1; }, behind ? 8000 : 600);
      return { first, row, files: had().map((r) => r.writes).join(), ops: ops.map((o) => o.op).join() };
    } finally { CX.readJsonlBoundedParsedPagedAsync = real; REG._setHelperPrefetchMsForTest(2000); H.helperFilesBehind = true; }
  };
  const now = await scene(true), red = await scene(false);
  ok(H.helperFilesBehind === true && now.first === 'out' && now.row && now.files === '1' && now.ops === 'create', 'the history goes out with that helper\'s card while its transcript is still being read; what it wrote joins the conversation\'s files behind it, once, and its card its place among the others', now);
  ok(red.first === 'waiting', 'RED (without the harness\'s word): the history waits for that read', red);
}

console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} (${pass} passed)`);
process.exit(fail ? 1 : 0);
