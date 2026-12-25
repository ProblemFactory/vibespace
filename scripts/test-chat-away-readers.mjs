#!/usr/bin/env node
// WHAT READS «THE LAST CARD» OF A WINDOW THAT ENDS BEFORE THE CONVERSATION DOES (the long-conversation floor, unit 12's second page, commit 2a0; 主开发 r16897).
//
// A reader far up, or on a page jumped to, holds an older part: its last card is not the conversation's. Five readers of src/lib/chat-view.js took it for
// that while a turn ran on. In-process: the REAL methods over a small stand-in list of cards; no browser, no hub, no wait.
//   §1 THE SUB-AGENT COUNTERS (_liveCollabId, _liveCollabStats): away, no card is live and nothing is counted: the line says the hub's word, a head on the
//      screen stands at its span; a page being laid says nothing is live; back at the end (each road there) the last card grows again
//   §2 DICTATION (_cardsForDictation): at the end the newest forty cards; away, the cards ON THE SCREEN
//   §3 REVIEW (_syncReviewAvailability): away, the button stays as it is; back at the end it is told
//   §4 THE MESSAGE THE SIGN-IN CARD OFFERS TO SEND AGAIN (_waitingTurnText): away, none; back at the end it is read then (_atEndAgain)
// REDS: each cure taken out of a copy by a string-exact edit, judged on the witness its own leg names.
import { anchored } from './scratch.mjs';   // FIRST (B-ba47, §113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const leg = async (name, fn) => { try { await fn(); } catch (e) { ok(false, `${name}: the leg threw`, String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); } };   // a leg's own throw is that leg's red; every later leg still runs
const VIEW_JS = 'src/lib/chat-view.js', src0 = fs.readFileSync(path.join(REPO, VIEW_JS), 'utf8');
if (typeof globalThis.requestAnimationFrame !== 'function') globalThis.requestAnimationFrame = (f) => setTimeout(f, 0);
const { ChatView } = await import(pathToFileURL(path.join(REPO, VIEW_JS)).href);
const { collabHeadText, collabTrafficStats } = require('../src/collab-row.js');
const { dictationMessagesOf } = require('../src/voice-model.js');
const MU = mutantCopies('away-readers', REPO);
const without = async (tag, from, to) => (await import(pathToFileURL(MU.write(VIEW_JS, anchored(src0, from, to, `${tag}: the cure in ${VIEW_JS}`), tag, { esm: true })).href)).ChatView;

// ── the cards ──
const T0 = Date.now() - 3600000, MIN = 60000;
const rows = (n, from) => Array.from({ length: n }, (_, i) => ({ dir: 'in', agentPath: `/root/a${i % 3}`, ts: from + i * MIN }));
const traffic = (id, n, from, turnIndex = 4) => ({ id, role: 'tool', turnIndex, content: [], collab: { rows: rows(n, from) } });
const said = (id, role, text, turnIndex = 1, more = {}) => ({ id, role, turnIndex, status: 'complete', content: [{ type: 'text', text }], ...more });
/** one card of the stand-in list: its record, its box, and the head of a traffic card */
class Card {
  constructor(m, box = { top: 0, height: 20 }) { this._rawMsg = m; this.box = box; this.dataset = {}; this.classList = { contains: (c) => c === 'chat-msg', add() { }, remove() { } }; this.head = m && m.collab ? { textContent: '' } : null; }
  getBoundingClientRect() { const { top, height } = this.box; return { top, height, bottom: top + height }; }
  querySelector(sel) { return sel === '.chat-collab-head' ? this.head : null; }
  get parentNode() { return this.list; }
  querySelectorAll() { return []; }
  remove() { this.list.cards = this.list.cards.filter((c) => c !== this); }
}
class List {
  constructor(cards = []) { this.cards = []; this.scrollTop = 0; this.scrollHeight = 900; this.clientHeight = 300; for (const c of cards) this.appendChild(c); }
  appendChild(el) { el.list = this; this.cards.push(el); return el; }
  get children() { return this.cards; }
  get childElementCount() { return this.cards.length; }
  getBoundingClientRect() { return { top: 100, bottom: 400, height: 300 }; }
  insertBefore(frag, ref) { const k = this.cards.indexOf(ref); for (const c of frag.cards) c.list = this; this.cards.splice(k < 0 ? 0 : k, 0, ...frag.cards); }
  get firstChild() { return this.cards[0] || null; }
  querySelector(sel) { if (sel === ':scope > .chat-msg:not(.chat-gap-msg)') return this.firstChild; throw new Error(`the stand-in list was asked «${sel}»: a selector it does not know`); }
  querySelectorAll(sel) { if ([':scope > .chat-msg', '.chat-msg, .chat-msg-system', '.chat-msg:not(.chat-gap-msg)'].includes(sel)) return [...this.cards]; throw new Error(`the stand-in list was asked «${sel}»: a selector it does not know`); }
}
const HUB = 'Running a command';
/** a view of `Of` over `msgs`, the cards [end - msgs.length, end) of `total`, while a turn runs: what the line says and what is asked of the hub is kept */
const viewOf = (Of, msgs, { end, total, ...over } = {}) => {
  const seen = { line: [], review: [], asks: [] }, list = new List(msgs.map((m) => new Card(m)));
  const v = Object.assign(Object.create(Of.prototype), {
    sessionId: 's', _messageList: list, _messages: [...msgs], _elements: new Map(list.cards.map((c) => [c._rawMsg.id, c])), _renderedMsgIds: new Set(msgs.map((m) => m.id)),
    _total: total, _windowStart: end - msgs.length, _windowEnd: end, _windowGen: 1, _residentGen: 0, _teleported: false, _pinned: end >= total, _loadingHistory: false, _canPaginate: true,
    _typingSince: Date.now(), _serverStreamLabel: HUB, _lastRecordCollab: false, _collabLabelShown: false, _collabTimer: null, _runs: [],
    _showTyping(text) { seen.line.push(text); }, _statusBar: { setReviewEnabled(on) { seen.review.push(on); } }, _getSessionIds: () => ({ backend: 'codex' }),
    _trace() { }, _beginHistoryLoad() { return () => { }; }, _hideHistoryStatus() { }, _showHistoryStatus(text) { throw new Error(`a page said: ${text}`); }, _reserveFreshHeights() { }, _updateRuns() { }, _trimTop() { }, _applyWheelCarry() { }, _dropWheelCarry() { }, _clearWheelCarry() { },
    _scheduleAxSync() { }, _liftLoadLock() { }, _forceScrollToBottom() { }, _resetGapAfterJump() { this._teleported = false; }, _noteUserNav() { }, _applyElementMarks() { }, _turnSeqNote() { }, _applyInitHealth() { }, _fillHole() { },
    _withViewportAnchor(fn) { fn(); return true; }, _trimBottom() { }, _historyAtOn: () => false, _updatePosIndicator() { }, _chatMinimap: { setViewport() { }, addTurn() { } }, _normEpoch: 'e1',
    _onCreateMessage(m) { this._messages.push(m); this._syncReviewAvailability(); const el = this._messageList.appendChild(new Card(m)); this._elements.set(m.id, el); const live = this._noteCollabHeadPainted(m.id, this._liveCollabId() === m.id); if (el.head) el.head.textContent = collabHeadText(collabTrafficStats(m.collab), { live }); },   // Review, then the renderer's own question (isCollabLive), each asked where the page asks it: the card stands in the list, the window's end has not moved
    async _fetchMessages(at, n) { seen.asks.push([at, n]); return { messages: this.hub.slice(at, at + n), at }; },
    async _fetchMessagePage(at, n) { seen.asks.push([at, n]); return { messages: this.hub.slice(at, at + n), at, total: this.hub.length }; },
    ...over,
  });
  return { v, seen, head: (id) => v._elements.get(id)?.head?.textContent ?? null, done: () => v._stopCollabTick() };
};
const ago = (text) => /last .+ ago/.test(text || ''), span = (text) => /over /.test(text || '') && !ago(text);

// the last card of the older part is a burst of an earlier turn: nine messages, long over
const OLD = [said('u1', 'user', 'look at the parser'), said('a1', 'assistant', 'I asked three helpers.'), traffic('old', 9, T0, 1)];

// ── §1 ──
console.log('§1 the sub-agent counters of a reader far up');
await leg('§1 a record comes', async () => {
  const run = (Of) => { const w = viewOf(Of, OLD, { end: 60, total: 300 }); w.v._noteRecordKind({ collab: {} }); const out = { live: w.v._liveCollabId(), line: w.seen.line.join(' | '), ticks: !!w.v._collabTimer }; w.done(); return out; };
  const now = run(ChatView);
  ok(now.live === null && now.line === '' && !now.ticks, 'a sub-agent message comes while the reader is far up: no card of the older part is live, the line keeps the hub\'s word, no ticker runs', now);
  const noId = run(await without('live-id', '    if (this._loadingHistory || this._awayFromEnd()) return null;', '    if (this._loadingHistory) return null;'));
  ok(noId.live === 'old' && noId.ticks, 'RED (the last card of the window is the live one): the burst of an earlier turn ticks', noId);
  const noCount = run(await without('live-count', 'if (!msgs.length || this._awayFromEnd()) return null;', 'if (!msgs.length) return null;'));   // stale-pins: kept — the red copy's own text
  ok(/9 messages this turn/.test(noCount.line), 'RED (the window\'s last turn is counted): the line says nine messages «this turn», of a turn long over', noCount);
  const t = viewOf(ChatView, OLD, { end: 60, total: 60, _teleported: true }); t.v._noteRecordKind({ collab: {} });
  ok(t.v._liveCollabId() === null && !t.seen.line.length && !t.v._collabTimer, 'a page jumped to by a file line, whose own numbers are stale, is as far away'); t.done();
});
await leg('§1 the reader leaves the end', async () => {
  const run = (Of) => {
    const cards = [...OLD, said('u2', 'user', 'and now?', 4), traffic('now', 5, Date.now() - 6 * MIN)], w = viewOf(Of, cards, { end: 60, total: 60 });
    w.v._noteRecordKind({ collab: {} });
    const at = { live: w.v._liveCollabId(), line: w.seen.line.at(-1), head: w.head('now'), ticks: !!w.v._collabTimer };
    w.v._elements.delete('now'); w.v._messages = cards.slice(0, 3); w.v._windowEnd = 57; w.v._pinned = false;   // the trim of the window's end
    w.v._tickCollab();
    const away = { line: w.seen.line.at(-1), ticks: !!w.v._collabTimer }; w.done();
    return { at, away };
  };
  const now = run(ChatView);
  ok(now.at.live === 'now' && /5 messages this turn, last .+ ago/.test(now.at.line) && ago(now.at.head) && now.at.ticks, 'at the end, as ever: the last card is live, the line counts its turn, the ticker runs', now);
  ok(now.away.line === HUB && !now.away.ticks, 'the window lets its end go: the line says the hub\'s word again at the next second, the ticker stops', now.away);
  const red = run(await without('line-stays', 'if (liveId || this._awayFromEnd()) this._applyStreamLabel();', 'if (liveId) this._applyStreamLabel();'));   // stale-pins: kept — the red copy's own text
  ok(/5 messages this turn/.test(red.away.line) && !red.away.ticks, 'RED (the line is asked only while a card is live): the count stands still on the line, its age with it', red.away);
});
const LIVE = traffic('now', 5, Date.now() - 6 * MIN);
const DOWN = '      this._atEndAgain?.();   // read down to the end\n', NOW_LAID = 'if (this._loadingHistory || this._awayFromEnd()) return null;', LAID_OUT = 'if (this._awayFromEnd()) return null;';   // the ask behind the page below; the page being laid, and its red
await leg('§1 read down to the end', async () => {
  const hub = [...OLD, said('u2', 'user', 'and now?', 4), LIVE];
  const run = async (Of) => { const w = viewOf(Of, OLD, { end: 3, total: 5, hub, _lastRecordCollab: true }); await w.v._extendBottom(); const out = { live: w.v._liveCollabId(), head: w.head('now'), line: w.seen.line.at(-1), ticks: !!w.v._collabTimer }; w.done(); return out; };
  const now = await run(ChatView);
  ok(now.live === 'now' && ago(now.head) && now.ticks && /5 messages this turn/.test(now.line), 'the page below lands and the window ends where the conversation does: its last card grows again, the line counts', now);
  const red = await run(await without('down', DOWN, ''));
  ok(span(red.head) && !red.ticks, 'RED (nobody tells the ticker): the card that grows stands at a span until the next record', red);
});
await leg('§1 ↓', async () => {
  const run = async (Of, hub) => { const w = viewOf(Of, OLD, { end: 3, total: hub.length, hub, _lastRecordCollab: true }); const landed = await w.v.jumpToBottom(); const out = { landed, live: w.v._liveCollabId(), old: w.head('old'), head: w.head('now'), ticks: !!w.v._collabTimer }; w.done(); return out; };
  const hub = [...OLD, said('u2', 'user', 'and now?', 4), LIVE], over = [...OLD, said('u2', 'user', 'and now?', 4), LIVE, said('a2', 'assistant', 'They are done.', 4)];
  const ASK = '    this._atEndAgain?.();\n    if (this._search?.hasHighlight)', Red = await without('jump', ASK, '    if (this._search?.hasHighlight)'), Laid = await without('laid', NOW_LAID, LAID_OUT);
  const now = await run(ChatView, hub), red = await run(Red, hub);
  ok(now.landed === true && now.live === 'now' && ago(now.head) && span(now.old) && now.ticks, 'the way back to the newest: the last card grows, the burst before it stands at its span', now);
  ok(!red.ticks && span(red.head), 'RED (nobody tells the ticker): the card that grows stands at a span', red);
  const still = await run(ChatView, over), redStill = await run(Laid, over);
  ok(still.live === null && span(still.head) && span(still.old) && !still.ticks, 'with an answer behind the traffic nothing grows: both heads stand at their span, no ticker', still);
  ok(ago(redStill.head) && !redStill.ticks, 'RED (each card of the page is the last one while it is laid): the finished burst says «ago», and says it until the turn ends', redStill);
});
await leg('§1 a jump that reaches the end', async () => {
  const hub = [...OLD, said('u2', 'user', 'and now?', 4), LIVE], run = async (Of) => { const w = viewOf(Of, OLD.slice(0, 1), { end: 1, total: 5, hub }); const landed = await w.v.jumpToIndex(3, { land() { } }); const out = { landed, live: w.v._liveCollabId(), old: w.head('old'), head: w.head('now'), ticks: !!w.v._collabTimer }; w.done(); return out; };
  const now = await run(ChatView), red = await run(await without('index', '    this._updateRuns();\n    this._atEndAgain?.();\n', '    this._updateRuns();\n'));
  ok(now.landed === true && now.live === 'now' && ago(now.head) && span(now.old) && now.ticks, 'a place near the end is jumped to and the page holds the end: the last card grows, the burst before it stands at its span', now);
  ok(red.landed === true && span(red.head) && !red.ticks, 'RED (nobody tells the ticker): the card that grows stands at a span', red);
});
await leg('§1 a page above, while the window still ends at the end', async () => {
  const hub = [...OLD, said('u2', 'user', 'and now?', 4), said('a2', 'assistant', 'I am on it.', 4)];
  const run = async (Of) => { const w = viewOf(Of, hub.slice(3), { end: 5, total: 5, hub, _pinned: false }); globalThis.document = { createDocumentFragment: () => ({ cards: [], appendChild(el) { this.cards.push(el); } }) }; try { await w.v._extendTop(); } finally { delete globalThis.document; } const out = { cards: w.v._messages.map((m) => m.id).join(' '), old: w.head('old'), ticks: !!w.v._collabTimer }; w.done(); return out; };
  const now = await run(ChatView), red = await run(await without('laid-above', NOW_LAID, LAID_OUT));
  ok(now.cards === 'u1 a1 old u2 a2' && span(now.old) && !now.ticks, 'the burst of an earlier turn, drawn above, stands at its span', now);
  ok(ago(red.old), 'RED (each card of the page is the last one while it is laid): the burst of an earlier turn says «ago»', red);
});
/** a link that was cut comes back: the hub has two records more than the pane holds (`held`), `last` the later one */
const cut = async (Of, last, held = OLD) => {
  const n = held.length, hub = [...held, said('u3', 'user', 'and now?', 4), last], w = viewOf(Of, held, { end: n, total: n + 2, hub, _pinned: false }), rnd = Math.random; Math.random = () => 0;   // the catch-up's stagger
  try { await w.v._reattachCatchUp(); } finally { Math.random = rnd; }
  const out = { cards: w.v._messages.map((m) => m.id).join(' '), head: w.head('now'), ticks: !!w.v._collabTimer, review: w.seen.review.at(-1) }; w.done(); return out;
}, CAUGHT = '          this._atEndAgain?.();\n';
await leg('§1 a link that was cut', async () => {
  const now = await cut(ChatView, LIVE), red = await cut(await without('caught', CAUGHT, ''), LIVE);
  ok(now.cards === 'u1 a1 old u3 now' && ago(now.head) && now.ticks, 'what a cut link missed is drawn below: its last card grows', now);
  ok(span(red.head) && !red.ticks, 'RED (nobody tells the ticker): it stands at a span until the next record', red);
});

await leg('§1 the line, back at the end', async () => {
  // 主开发 r17530 (6): a card the window has let go of goes on growing (an edit of it finds no card), and the last card may be no traffic: the line is asked once the end is there
  const hub = [...OLD, said('u2', 'user', 'and now?', 4), LIVE, said('a2', 'assistant', 'Two of them are back.', 4)];
  const run = async (Of) => {
    const w = viewOf(Of, OLD, { end: 3, total: 6, hub, _onEditMessage() { } }); w.v._noteRecordKind({ collab: {} }); w.v._onOp({ op: 'edit', id: 'now', fields: { collab: LIVE.collab } });
    const far = w.seen.line.length; await w.v._extendBottom(); const out = `${far} said far up, then ${w.seen.line.at(-1) || 'nothing'}`; w.done(); return out;
  };
  const now = await run(ChatView), kind = await run(await without('edit-kind', '|| op.fields);', ');')), anew = await run(await without('not-anew', '    this._startCollabTick();\n    this._applyStreamLabel();\n    if (this._statusBar)', '    this._startCollabTick();\n    if (this._statusBar)'));   // stale-pins: kept — the red copy's own text
  ok(/^0 said far up, then .*5 messages this turn/.test(now), 'the helpers\' messages grow while the reader is far up, and they read down: the line counts them at once', now);
  ok(kind.endsWith('then nothing') && anew.endsWith('then nothing'), 'REDS (an edit of a card that is not held taken for another record; the line not asked at the end): the hub\'s word stands till the next record', { kind, anew });
});

// ── §2 ──
console.log('§2 what dictation takes its words from');
await leg('§2', async () => {
  const names = ['above.js', 'folded.js', 'first.js', 'second.js', 'below.js'], boxes = [{ top: 40, height: 50 }, { top: 0, height: 0 }, { top: 80, height: 100 }, { top: 180, height: 300 }, { top: 480, height: 40 }];
  const run = (Of, end) => { const w = viewOf(Of, names.map((n) => said(n, 'assistant', `see ${n}`)), { end, total: 300 }); w.v._messageList.cards.forEach((c, i) => { c.box = boxes[i]; }); w.v._messageList.cards.splice(3, 0, Object.assign(new Card(null, { top: 175, height: 5 }))); return dictationMessagesOf(w.v._cardsForDictation()).map((m) => m.text).join(' | '); };
  const away = run(ChatView, 60), end = run(ChatView, 300);
  ok(away === 'see first.js | see second.js', `far up, the words are of the cards on the screen, a part of one counted, a folded one not (${away})`);
  ok(end === names.map((n) => `see ${n}`).join(' | '), `at the end, the newest cards, as ever (${end})`);
  const red = run(await without('dictation', '    if (!this._awayFromEnd()) return this._messages.slice(-40);\n', '    return this._messages.slice(-40);\n'), 60);
  ok(red.endsWith('see below.js') && red.includes('above.js'), `RED (the window's last forty): the words are of cards nobody is looking at (${red})`);
  const many = viewOf(ChatView, Array.from({ length: 60 }, (_, i) => said(`m${i}`, 'assistant', `m${i}`)), { end: 60, total: 300 }); many.v._messageList.cards.forEach((c, i) => { c.box = { top: 100 + i, height: 1 }; });
  const few = many.v._cardsForDictation();
  ok(few.length === 40 && few.at(-1).id === 'm59', 'never more than forty, the lowest ones');
  ok(src0.split('messages: this._cardsForDictation() }),').length === 2 && src0.split('_cardsForDictation').length === 3, 'the message box asks this one reader');
});

// ── §3 ──
console.log('§3 the Review button');
await leg('§3', async () => {
  const asked = [said('u1', 'user', 'one'), said('u2', 'user', 'two', 2)], run = (Of, end, msgs = asked) => { const w = viewOf(Of, msgs, { end, total: 300 }); w.v._syncReviewAvailability(); return w.seen.review.join(); };
  ok(run(ChatView, 60) === '' && run(ChatView, 300) === 'false' && run(ChatView, 300, OLD) === 'true', 'an older part with no finished answer in it leaves the button as it is; at the end it is told, as ever', [run(ChatView, 60), run(ChatView, 300), run(ChatView, 300, OLD)]);
  const red = run(await without('review', '    if (this._awayFromEnd()) return;   // an older part says nothing of the conversation: the button stays as it is\n', ''), 60);
  ok(red === 'false', 'RED (any window answers): the button goes grey over a conversation that can be reviewed', red);
  const hub = [...asked, said('a2', 'assistant', 'Here it is.', 2)], down = async (Of) => { const w = viewOf(Of, asked, { end: 2, total: 3, hub }); await w.v._extendBottom(); return `${w.v._messages.length} cards, told ${w.seen.review.at(-1)}`; };
  const read = await down(ChatView), quiet = await down(await without('review-down', DOWN, ''));
  ok(read === '3 cards, told true' && quiet === '3 cards, told undefined', 'the first finished answer comes while the reader is away, and they read down to it: the button is told; RED (nobody asks once the end is there): grey under a finished answer', [read, quiet]);
  const answer = said('a3', 'assistant', 'Done.', 4), bare = (x) => `${x.cards.endsWith('a3')} ${x.review}`, back = bare(await cut(ChatView, answer, asked)), lost = bare(await cut(await without('review-caught', CAUGHT, ''), answer, asked));
  ok(back === 'true true' && lost === 'true undefined', 'the first finished answer comes while the link is cut: the button is told; RED: not', [back, lost]);
});

// ── §4 ──
console.log('§4 the message the sign-in card offers to send again');
await leg('§4', async () => {
  const part = [said('u1', 'user', 'first question', 1, { typed: true }), said('a1', 'assistant', 'answered'), said('u2', 'user', 'delete the old branch', 2, { typed: true })], run = (Of, end) => viewOf(Of, part, { end, total: 300 }).v._waitingTurnText();
  ok(run(ChatView, 60) === '' && run(ChatView, 300) === 'delete the old branch', 'far up, the last message of the older part is no waiting one: nothing is offered; at the end it is', [run(ChatView, 60), run(ChatView, 300)]);
  const red = run(await without('waiting', "return this._awayFromEnd() ? '' : waitingTurnOf(this._messages || []);", 'return waitingTurnOf(this._messages || []);'), 60);   // stale-pins: kept — the red copy's own text
  ok(red === 'delete the old branch', 'RED (the window\'s last message): one press sends an old message again', red);
  // 主开发 r17530 (7): …and once they are back at the end the card is told what waits there, one time, as long as it stands
  const hub = [...part.slice(0, 2), said('u2', 'user', 'delete the old branch', 2, { typed: true }), said('u3', 'user', 'and tag it', 3, { typed: true })];
  const back = async (Of, stands = true) => { let told = 0; const w = viewOf(Of, part, { end: 3, total: 4, hub, _waitingText: '', _waitingOwed: true, _signInHost: { isConnected: stands }, _signInCard: { waitingCame() { told++; } } }); w.v._atEndAgain(); const early = told; await w.v._extendBottom(); w.v._atEndAgain(); w.done(); return `${early} ${told} «${w.v._waitingText}»`; };
  const now = [await back(ChatView), await back(ChatView, false)], never = await back(await without('not-owed', 'if (this._waitingOwed && !this._awayFromEnd()', 'if (false && !this._awayFromEnd()'));
  ok(now[0] === '0 1 «and tag it»' && now[1] === '0 0 «»' && never === '0 0 «»', 'the sign-in was asked for while they were far up: back at the end the card offers the message that waits, told once; a card that is gone is told nothing; RED (read at the wall alone): «Connected», and nothing to press', [now, never]);
  ok(src0.includes('    this._waitingText = this._waitingTurnText(); // taken AT THE WALL — what was waiting when it hit\n    this._waitingOwed = this._awayFromEnd();') && src0.includes('onConnected: () => { if (this._signinLive && !this._waitingText && !this._waitingOwed) this._resendWaiting(); },'), 'wiring: the wall owes it to a reader far up alone, and while it is owed the conversation is not started again without it');
});

report();
