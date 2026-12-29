#!/usr/bin/env node
// A PRESS LANDS RIGHT — the page's rules, in-process (row B-54e3 unit 5, 主开发 r15242 / r15270; seen in a real page: test-chat-press-lands-chrome).
//
// The REAL methods of src/lib/chat-view.js, src/lib/chat-view-seek.js and src/lib/chat-minimap.js over a small stand-in list of cards
// (what each reads of it: its cards by selector, a card's dataset). No browser, no hub; three drags of 0.26 s are the only waits.
//   §1 THE MAP's ROW OF A LIVE TURN knows its card, its place and, once the hub says it, its line (chat-minimap knowTurn / learnLine /
//      rekeyTurn / shiftFrom / moveCard / lineNear; through the view's own `lines` op and re-key); a jumped view's and a reconnect's too
//   §2 A PRESS ON IT (chat-view-seek _jumpToFileTime): its drawn card, else its place, else the map asked again — never an empty number;
//      a jump that failed moves nothing; of two presses the newest lands, and any newer act of the reader's overtakes the map asked again
//      (the view's REAL _initGapMinimap), over the map that stands; a Retry makes the whole press again and is never silent
//   §3 A JUMP BY FILE LINE looks for its target before it empties the pane (_seekTeleport, jumpToFileMatch); a page not shown leaves no card
//      A page the hub could not check for messages taken back says so in words, on each road that draws one (_sayNotChecked); a trim of a
//      long page loses no call's card and leaves no sentence without its cards (_trimGapDom); what changes while a page is on its way is
//      laid on its cards (_editsMeanwhile); a stretch the file holds twice stands at each of its places, no two cards of one name (nameByPlace)
//   §4 SO DOES A JUMP BY INDEX, and the way back to the newest (chat-view jumpToIndex / jumpToBottom); the strip's drag (chat-minimap
//      _setupDrag) never asks past the last message
//   §5 EVERY CARD DRAWN BY A FILE LINE carries the id by which an edit finds it (_renderGapMsg → _editGapCard); a card whose question is
//      being answered is not drawn again under the person (_keepOpenAsk)
//   §6 WHAT THE CHAT HIDES IS NOT DRAWN: each element built with the class «hidden» has its own line in public/chat.css; a map with too
//      few turns goes whole (chat-minimap render)
//   §7 WHAT CAME WHILE THE PAGE WAS OUT OF TOUCH (chat-view _reattachCatchUp, B-437e): a page that did not draw it whole and in order
//      keeps a mark (`_missed`), and a rewind pressed on it is refused; the mark goes when the window is drawn anew
//   §8 THE LIST HAS TWO EDGES (主开发 r16782 / r16806): a window's edge moves by what came, never by what was asked (_extendTop, _extendBottom,
//      jumpToIndex), and a page up or down that came short is said; a For-you item's landing (chat-needs-card land) says «asked before the record was kept»
//      only where the hub says at that press that its list begins at the file's first line (_listFromFirst); it LOOKS BEFORE IT MOVES: the list, then the
//      file by its lines (foryou-actions filingLine), nothing drawn till the record is found; not found: nothing moved, and said
// REDS: each cure taken out of a copy by a string-exact edit, judged on the witness its own legs name.
import { anchored } from './scratch.mjs';   // FIRST (B-ba47, §113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { stripRows } from '../src/strip-rows.js';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const leg = async (name, fn) => { try { await fn(); } catch (e) { ok(false, `${name}: the leg threw`, String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); } };   // a leg's own throw is that leg's red; every later leg still runs
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const J = (x) => JSON.stringify(x);
if (typeof globalThis.requestAnimationFrame !== 'function') globalThis.requestAnimationFrame = (f) => setTimeout(f, 0);   // a search jump waits two frames before it looks for its card
const VIEW_JS = 'src/lib/chat-view.js', SEEK_JS = 'src/lib/chat-view-seek.js', MAP_JS = 'src/lib/chat-minimap.js', NEEDS_JS = 'src/lib/chat-needs-card.js', FORYOU_JS = 'src/foryou-actions.js', CAUSES_JS = 'src/lib/history-causes.js';
const { ChatView } = await import(pathToFileURL(path.join(REPO, VIEW_JS)).href);
const { ChatMinimap } = await import(pathToFileURL(path.join(REPO, MAP_JS)).href);
const { slabCardsToDraw } = await import(pathToFileURL(path.join(REPO, CAUSES_JS)).href);
const MU = mutantCopies('press-lands', REPO);
/** the page with cures taken out: the seek module's copy installed over a child of the real view, or the view's own copy */
const seekWithout = async (tag, edits) => { let src = read(SEEK_JS); for (const [from, to] of edits) src = anchored(src, from, to, `${tag}: the cure in ${SEEK_JS}`); const { installChatSeek } = await import(pathToFileURL(MU.write(SEEK_JS, src, tag, { esm: true })).href); class V extends ChatView { } installChatSeek(V); return V; };
const viewWithout = async (tag, edits) => { let src = read(VIEW_JS); for (const [from, to] of edits) src = anchored(src, from, to, `${tag}: the cure in ${VIEW_JS}`); return (await import(pathToFileURL(MU.write(VIEW_JS, src, tag, { esm: true })).href)).ChatView; };

// ── the stand-in list: cards in order; `wiped` = how many were taken out of it ──
class Card {
  constructor(d = {}, { gap = false, raw = null } = {}) { this.dataset = { ...d }; this.gap = gap; this._rawMsg = raw; this.isConnected = false; this.list = null; this.style = {}; const card = this, cls = new Set(); this.classList = { add(c) { if (c === 'chat-gap-msg') card.gap = true; else cls.add(c); }, remove(c) { cls.delete(c); }, contains: (c) => (c === 'chat-gap-msg' ? card.gap : cls.has(c)) }; }
  remove() { if (!this.list) return; this.list.cards = this.list.cards.filter((x) => x !== this); this.list.wiped++; this.isConnected = false; this.list = null; }
  replaceWith(el) { const l = this.list; l.cards = l.cards.map((x) => (x === this ? el : x)); el.list = l; el.isConnected = true; this.list = null; this.isConnected = false; }
  querySelectorAll(sel) { return sel === '.chat-permission-inline' ? this.slots || [] : []; }   // `slots`: the questions drawn on it (§5)
  getBoundingClientRect() { return { top: 0, bottom: 20, height: 20 }; }
  get parentNode() { return this.list; }
  set className(v) { if (/(^| )chat-gap-msg( |$)/.test(v)) this.gap = true; }   // a row the page builds itself (_sayNotChecked)
  appendChild(el) { this.words = el.textContent; return el; }
  get textContent() { return this.words || ''; }
  set textContent(v) { this.words = v; }
  get previousElementSibling() { return this.list ? this.list.cards[this.list.cards.indexOf(this) - 1] || null : null; }
  scrollIntoView() { if (this.list) this.list.near = this; }
}
class List {
  constructor(cards) { this.cards = []; this.wiped = 0; this.near = null; this.scrollTop = 40; this.scrollHeight = 900; this.clientHeight = 300; for (const c of cards) this.appendChild(c); this.wiped = 0; }
  appendChild(el) { this.cards = this.cards.filter((x) => x !== el); el.list = this; el.isConnected = true; this.cards.push(el); return el; }
  insertBefore(el, ref) { if (!ref) return this.appendChild(el); const k = this.cards.indexOf(ref); if (k < 0) throw new Error('put before a row the list does not hold'); el.list = this; el.isConnected = true; this.cards.splice(k, 0, el); return el; }
  get lastElementChild() { return this.cards[this.cards.length - 1] || null; }
  getBoundingClientRect() { return { top: 0, bottom: 300, height: 300 }; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) {
    if (sel === '.chat-gap-msg[data-line]') return this.cards.filter((c) => c.gap && c.dataset.line != null);
    if (sel === '.chat-gap-msg' || sel === ':scope > .chat-gap-msg') return this.cards.filter((c) => c.gap);
    if (sel === '.chat-gap-msg[data-gap-id]') return this.cards.filter((c) => c.gap && c.dataset.gapId != null);
    if (sel === '.chat-msg:not(.chat-gap-msg)') return this.cards.filter((c) => !c.gap);
    if (sel === '[data-card-id]') return this.cards.filter((c) => c.dataset.cardId != null);
    if (sel === '[data-msg-id], [data-card-id]') return this.cards.filter((c) => c.dataset.msgId != null || c.dataset.cardId != null);
    if (sel === '.chat-msg' || sel === '.chat-msg, .chat-msg-system') return [...this.cards];
    if (sel === ':scope > .chat-run-collapsed') return this.cards.filter((c) => c.classList.contains('chat-run-collapsed'));
    const noted = /^\.chat-range-note\[data-range-note="([\w-]+)"\]$/.exec(sel); if (noted) return this.cards.filter((c) => c.dataset.rangeNote === noted[1]);
    throw new Error(`the stand-in list was asked «${sel}»: a selector it does not know`);
  }
  get ids() { return this.cards.map((c) => c.dataset.msgId || c.dataset.cardId).join(' '); }
}
const T0 = 1766000000000;
const live = (n) => new Card({ msgId: `s:u:${n}`, ts: T0 + n * 60000 });
const SAID = { part: 'Couldn\'t load that part of the conversation', map: 'Couldn\'t find that message in the saved history', read: 'could not be read', tail: 'Couldn\'t load the latest messages' };
const GOING = 'Jumping to that point in the conversation…';
/** a view of `Of` over cards 7, 8 and 9 of a list of 300: what it says, asks and scrolls to is recorded; `answer(url)` = the hub's reply */
const viewOf = (Of, over = {}) => {
  const seen = { said: [], rows: [], loading: [], ended: 0, asks: [], landed: [], pins: [], indexJumps: [], maps: 0 };
  const list = new List([live(7), live(8), live(9)]);
  const v = Object.assign(Object.create(Of.prototype), {
    sessionId: 's', _messageList: list, _elements: new Map(list.cards.map((c) => [c.dataset.msgId, c])), _renderedMsgIds: new Set(), _messages: [{ id: 's:u:7' }, { id: 's:u:8' }, { id: 's:u:9' }],
    _total: 300, _windowStart: 250, _windowEnd: 300, _windowGen: 1, _residentGen: 0, _teleported: false, _gapMinimapActive: true, _gapMapFile: 'the-file', _loadingHistory: false, _canPaginate: true,
    _noteUserNav() { }, _trace() { }, _traceExpect() { }, _reportVisibleTsRange() { }, _scheduleAxSync() { }, _updatePosIndicator() { }, _setStableHeights() { }, _updateRuns() { }, _stopGapSettle() { }, _clearWheelCarry() { }, _hideHistoryStatus() { },
    _beginHistoryLoad(text) { let out = true; seen.loading.push(text); return () => { if (out) seen.ended++; out = false; }; }, _showHistoryStatus(text, o = {}) { seen.said.push(text); seen.rows.push({ text, ...o }); }, _setPinned(on) { seen.pins.push(on); }, _atLiveTail() { return false; }, _toListPx(d) { return d; },
    _scrollBtn: { classList: { remove() { }, add() { }, contains: () => false } }, _gapQueryBase() { return 'cwd=x&id=y'; }, revealRecord() { return true; }, _applyElementMarks() { }, _tsOfRenderedEl() { return 0; },
    _scrollElStable(el) { seen.landed.push(el); },
    _installSeekSentinel() { return this._seekSentinel || (this._seekSentinel = {}); },
    _renderers: { renderUserMsg: (m) => new Card({}, { raw: m }), renderAssistantMsg: (m) => new Card({}, { raw: m }), renderToolMsg: (m) => new Card(m.toolCallId ? { toolId: m.toolCallId } : {}, { raw: m }), renderSystemMsg: () => null, addWrapToggles() { }, addOpenInEditorBtn() { }, renderHelperAsks() { } },
    _chatMinimap: { lineNear: () => null },
    async _gapFetch(url) { seen.asks.push(url); return { ok: false, data: null }; },
    ...over,
  });
  return { v, seen, list };
};
/** the hub's page for [from, to): one user card every fourth line */
const pageOf = (from, to) => ({ ok: true, data: { fromLine: from, toLine: to, totalLines: 9000, messages: Array.from({ length: Math.ceil((to - from) / 4) }, (_, i) => ({ id: `s:u:L${from + i * 4}`, uuid: `uuid-${from + i * 4}`, role: 'user', srcLine: from + i * 4, ts: T0 - 9000000 + (from + i * 4) * 1000, content: [] })) } });

// THE CURES, taken out (the same texts the page suite takes out of its bundles)
const NO_ROW = [
  ['const press = (this._timePress = (this._timePress || 0) + 1);', 'const press = (this._timePress = (this._timePress || 0) + 1); turn = null;'],
  ['if (!Number.isInteger(line)) {\n      line = await this._lineByMap(ts, over, again);', 'if (false) {\n      line = await this._lineByMap(ts, over, again);'],
  ["if (!(line >= 0)) { this._jumpMiss = 'place';", "if (false) { this._jumpMiss = 'place';"],
];
const NO_FAILED_WORD = [['if (!el && !this._atShowsWhole?.()) {', 'if (false) {']];
const NO_LOOK = [["(Number.isFinite(data.toLine) && data.toLine <= line - 50) ? 'not-reached' : null;", '(Number.isFinite(data.toLine) && data.toLine <= line - 50) ? null : null;'], ["if (!els.length) why = 'no-card';", ''], ["catch (e) { why = 'draw';", 'catch (e) {']];
const NO_ID = [['if (msg.id) { el.dataset.gapId = msg.id; el._gapMark = cardMark(msg); }', '']];

// ── §1 ──
console.log('§1 the map\'s row of a live turn');
const doc0 = globalThis.document;
globalThis.document = { createElement: () => ({ style: {}, className: '' }) };   // the marker a row is drawn as
const mapOf = () => Object.assign(Object.create(ChatMinimap.prototype), { _fullExtent: { fullTurns: [{ ts: T0, line: 10 }, { ts: T0 + 60000, line: 20 }], firstTs: T0, lastTs: T0 + 60000 }, _minimap: { appendChild() { } }, updateThumb() { } });
await leg('§1', async () => {
  const m = mapOf(), rows = m._fullExtent.fullTurns, at = T0 + 300000;
  m.appendFullTurn({ ts: at, turnIndex: 2, preview: 'hello', startIdx: 300 });
  const bare = { ...rows[2] };
  m.knowTurn({ id: 's:h:1', ts: at }, 300);
  ok(bare.line === undefined && bare.id === undefined && rows[2].id === 's:h:1' && rows[2].startIdx === 300 && rows[2].line === undefined, 'a turn made while the page is open: its row has no line; it is told its card and the card\'s place in the hub\'s list', { bare, row: rows[2] });
  m.shiftFrom(300); const one = rows[2].startIdx; m.shiftFrom(305); const same = rows[2].startIdx; m.moveCard(310, 299); const two = rows[2].startIdx;
  ok(one === 301 && same === 301 && two === 302, `a card put in or moved above it: the place follows (301, still 301, 302)`, { one, same, two });
  // through the view's own op: the re-key of the card, then its line
  const v = Object.assign(Object.create(ChatView.prototype), { _messages: [{ id: 's:h:1' }], _elements: new Map(), _chatMinimap: m, _readOnly: false });
  v._onLinesOp({ rekeys: [{ from: 's:h:1', to: 's:u:R' }], lines: { 's:u:R': 4321 } });
  ok(rows[2].id === 's:u:R' && rows[2].line === 4321, 'the hub\'s op re-keys the card and says its file line: the row has both', rows[2]);
  m.knowTurn({ id: 's:u:other', ts: T0 }, 5);
  ok(rows[0].id === undefined && rows[0].line === 10 && m._fullExtent.live.length === 1, 'a row of the file (it has its line) is left as it is', { row: rows[0], live: m._fullExtent.live.length });
  m.appendFullTurn({ ts: at + 60000, startIdx: 303 }); m.knowTurn({ id: 's:u:S', ts: at + 60000, srcLine: 4400 }, 303);
  ok(rows[3].line === 4400, 'a card that came with its line: the row has it at once', rows[3]);
  ok(m.lineNear(at + 1500) === 4321 && m.lineNear(at + 2500) === null && m.lineNear(T0 - 10) === 10, 'the line of a time: the nearest row within two seconds that has one, else none', [m.lineNear(at + 1500), m.lineNear(at + 2500), m.lineNear(T0 - 10)]);
  const strip = Object.assign(Object.create(ChatMinimap.prototype), { _fullExtent: null }); strip.knowTurn({ id: 'x', ts: T0 }, 1); strip.learnLine('x', 1); strip.rekeyTurn('x', 'y');
  ok(strip.lineNear(T0) === null, 'a strip by index (no whole-conversation map): nothing to tell, nothing thrown');
});
/** a person's message that comes while the reader stands in history (`far`), or whose card the slab read after it already holds: the map's rows of its instant */
const NEW_TURN = { id: 's:u:new', role: 'user', ts: T0 + 20 * 60000, turnIndex: 9, content: [{ type: 'text', text: 'sent from up there' }] };
const arrives = (Of, { full, far }) => {
  const map = full ? mapOf() : Object.assign(Object.create(ChatMinimap.prototype), { _fullExtent: null, _turnMap: [{ ts: T0, role: 'user', startIdx: 0 }], _total: 300, _minimap: { classList: { contains: () => true } }, updateThumb() { } });
  const held = Array.from({ length: 50 }, (_, i) => ({ id: `s:x:${i}` })).concat([NEW_TURN]);
  const { v, list } = viewOf(Of, { _chatMinimap: map, _gapMinimapActive: full, _applyInitHealth() { }, _turnSeqNote() { }, _newMsgCount: 0, ...(far ? { _teleported: true } : { _messages: held, _windowStart: 250, _total: 301, _windowEnd: 301, _renderedMsgIds: new Set([NEW_TURN.id]) }) });
  const before = list.ids;
  v._onCreateMessage({ ...NEW_TURN }); if (!far) v._onCreateMessage({ ...NEW_TURN });
  const rows = (full ? map._fullExtent.fullTurns : map._turnMap).filter((x) => x.ts === NEW_TURN.ts);
  return { n: rows.length, place: rows[0] && rows[0].startIdx, id: rows[0] && rows[0].id, still: list.ids === before };
};
await leg('§1 a turn the reader did not see arrive', async () => {
  const far = arrives(ChatView, { full: true, far: true }), sent = arrives(ChatView, { full: true, far: false }), strip = [arrives(ChatView, { full: false, far: true }), arrives(ChatView, { full: false, far: false })];
  ok(far.n === 1 && far.place === 300 && far.id === NEW_TURN.id && far.still && sent.n === 1 && sent.place === 300 && sent.id === NEW_TURN.id, 'a message that came while the reader stood in history, and one sent from there (its card already drawn when its own word is replayed, twice): one row each on the whole-conversation map, with its card and place; the pane is not touched', { far, sent });
  ok(strip.every((x) => x.n === 1 && x.place === 300), 'the same on the map of an ordinary conversation', strip);
  const R = await viewWithout('mapless', [['if (this._renderedMsgIds.has(msg.id)) { this._mapLiveTurn?.(msg); return; }', 'if (this._renderedMsgIds.has(msg.id)) return;'], ['      this._mapLiveTurn?.(msg, insertAt >= 0 ? insertAt : this._total - 1);\n', '']]);
  const red = [arrives(R, { full: true, far: true }), arrives(R, { full: true, far: false }), arrives(R, { full: false, far: true }), arrives(R, { full: false, far: false })];
  ok(red.every((x) => x.n === 0), 'RED (as released): neither has a row on either map — there is nothing to press', red);
});
await leg('§1 a card put in above it while the reader stands in history', async () => {
  const above = (Of) => {
    const map = mapOf(); map.appendFullTurn({ ts: NEW_TURN.ts, startIdx: 299 }); map.knowTurn(NEW_TURN, 299);
    const { v } = viewOf(Of, { _chatMinimap: map, _applyInitHealth() { }, _turnSeqNote() { }, _newMsgCount: 0, _teleported: true });
    v._onCreateMessage({ id: 's:a:above', role: 'assistant', ts: NEW_TURN.ts - 1000, content: [] }, { at: 299, before: NEW_TURN.id });
    return { place: map._fullExtent.live[0].startIdx, total: v._total };
  };
  const g = above(ChatView), R = await viewWithout('shift', [['if (insertAt >= 0) this._chatMinimap?.shiftFrom?.(insertAt);', 'if (insertAt >= 0 && !this._teleported) this._chatMinimap?.shiftFrom?.(insertAt);']]), r = above(R);
  ok(g.place === 300 && g.total === 301 && r.place === 299, 'the hub puts an answer\'s card above it while a jumped view is on the screen: its place follows (299 → 300); RED (a jumped view left out): it stays one card off', { g, r });
});
await leg('§1 a reconnect\'s catch-up', async () => {
  const catchUp = async (Of) => {
    const map = Object.assign(Object.create(ChatMinimap.prototype), { _fullExtent: null, _turnMap: [{ ts: NEW_TURN.ts, role: 'user', startIdx: 300 }], _total: 301, _minimap: { classList: { contains: () => true } }, setViewport() { }, updateThumb() { } });
    const { v, seen } = viewOf(Of, { _chatMinimap: map, _gapMinimapActive: false, _total: 301, _pinned: false, _onCreateMessage() { }, async _fetchMessages(from) { return { messages: [{ id: 's:u:9', role: 'user', ts: live(9).ts }, NEW_TURN].slice(from - 299), at: from }; } });   // the hub's list from the place it is asked for: 299 is the last card that stands here
    const rnd = Math.random; Math.random = () => 0;   // the catch-up's stagger
    try { await v._reattachCatchUp(); } finally { Math.random = rnd; }
    return { rows: map._turnMap.filter((x) => x.ts === NEW_TURN.ts).length, said: seen.said };
  };
  const g = await catchUp(ChatView), R = await viewWithout('catchup', [[' && !this._chatMinimap.holdsTurn?.(m.ts)) this._chatMinimap.addTurn(', ') this._chatMinimap.addTurn(']]), r = await catchUp(R);
  ok(g.rows === 1 && g.said.length === 0 && r.rows === 2, 'a message the map was told of already, read again by a reconnect: one row; RED (not asked): two', { g, r });
  // …and one from a list that begins later than the place asked from: the map is told where it stands
  const placed = async (Of) => { const told = [], { v } = viewOf(Of, { _chatMinimap: { addTurn: (x) => told.push(x.startIdx), setViewport() { } }, _gapMinimapActive: false, _total: 303, _pinned: false, _syncScrollBtn() { }, _onCreateMessage() { }, _fetchMessages: async () => ({ messages: [{ ...NEW_TURN }], at: 302 }) }), rnd = Math.random; Math.random = () => 0; try { await v._reattachCatchUp(); } finally { Math.random = rnd; } return told.join(); };
  const own = await placed(ChatView), off = await placed(await viewWithout('turnasked', [['const next = Math.max(missedStart, at), came', 'const next = missedStart, came']]));
  ok(own === '302' && off === '300', 'its place on the map is the answer\'s; RED (counted from where it was asked): two cards off', { own, off });
});
globalThis.document = doc0;
{
  const map = read(MAP_JS), view = read(VIEW_JS);
  ok((map.match(/this\._jumpToTime(?:\?\.)?\((turn|m\.turn)\.ts, \1\.line, \1\)/g) || []).length === 2 && (map.match(/this\._jumpToTime(?:\?\.)?\(/g) || []).length === 2, 'wiring: the map\'s presses (the one jump of a click and a drag, the list\'s row) each hand the row itself');
  ok(/\(ts, line, turn\) => \{ const at = this\._mapLine \? this\._mapLine\(line\) : line, of = this\._gapMapFile \|\| null; this\._noteUserNav\('minimap-time'\); return this\._jumpToFileTime\(ts, at, turn, of\); \}/.test(view) && (view.match(/_chatMinimap\.knowTurn\?\.\(/g) || []).length === 2, 'wiring: the view passes the row on, and tells the map of a live turn on both roads one arrives by (the live append, a reconnect\'s catch-up)');
}

// ── §2 ──
console.log('\n§2 a press on that row');
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const TURN = { ts: T0 + 900000, id: 's:u:42', startIdx: 280 };
const asksNoLine = (asks) => asks.filter((u) => /startLine=(NaN|undefined|null|)(&|$)/.test(u)).length;
await leg('§2 its own card', async () => {
  const { v, seen, list } = viewOf(ChatView), own = list.cards[1];
  const r = await v._jumpToFileTime(own.dataset.ts, undefined, { ts: own.dataset.ts, id: 's:u:8', startIdx: 298 });
  ok(r === own && seen.landed[0] === own && seen.asks.length === 0 && seen.pins.join() === 'false', 'its card is drawn: the view goes to that very card, asks nothing, and no longer follows the newest', { ids: list.ids, asks: seen.asks, pins: seen.pins });
});
await leg('§2 its place', async () => {
  const { v, seen, list } = viewOf(ChatView, { async jumpToIndex(idx, o) { seen.indexJumps.push([idx, o.id, o.stale()]); list.appendChild(new Card({ msgId: TURN.id })); return true; } });
  const r = await v._jumpToFileTime(TURN.ts, undefined, TURN);
  ok(!!r && r.dataset.msgId === TURN.id && JSON.stringify(seen.indexJumps) === '[[280,"s:u:42",false]]' && seen.asks.length === 0, 'not drawn: the page of its place in the hub\'s list is read, the card looked for by its id', { jumps: seen.indexJumps, asks: seen.asks });
});
/** the whole-conversation map a view stands on, its drawing left out: what it is given is kept, and how often */
const fileMap = () => Object.assign(Object.create(ChatMinimap.prototype), { _fullExtent: { fullTurns: [], live: [] }, _minimap: { children: [] }, render() { }, drawn: 0, renderFullExtent(x) { this._fullExtent = { ...x, live: [] }; this.drawn++; } });
/** the hub's map of the file as it is now: `line` = the pressed turn's, saved 1.2 s off the card's own time; null = it holds no such turn; undefined = the read failed */
const mapReply = (line) => (line === undefined ? { ok: false, data: null, code: 'storage' } : { ok: true, data: { fullTurns: [{ ts: T0 - 9000000, line: 0 }, ...(line === null ? [] : [{ ts: TURN.ts + 1200, line }])], firstTs: T0 - 9000000, lastTs: TURN.ts + 1200, tailStartLine: 8000, totalLines: 9000, file: 'the-file-now' } });
/** the row's place holds it no longer (jumpToIndex answers null); the map asked again — the view's REAL _initGapMinimap — is answered `line` */
const placeGone = (Of, line, over = {}) => {
  const x = viewOf(Of, {
    async jumpToIndex(idx, o) { x.seen.indexJumps.push([idx, o && o.id]); return null; }, _chatMinimap: fileMap(),
    async _gapFetch(url) { if (/[?&]fullturnmap=1/.test(url)) { x.seen.maps++; return x.mapAnswer ? x.mapAnswer() : mapReply(line); } x.seen.asks.push(url); return pageOf(4000, 4600); }, ...over });
  return x;
};
const mapStands = (x) => x.v._gapMinimapActive === true && x.v._gapMapFile === 'the-file' && x.v._chatMinimap.drawn === 0 && !x.v._gapProbeFailed;
await leg('§2 its place holds it no longer', async () => {
  const { v, seen } = placeGone(ChatView, 4320);
  const r = await v._jumpToFileTime(TURN.ts, undefined, TURN);
  ok(!!r && r.dataset.line === 4320 && seen.maps === 1 && seen.asks.length === 1 && /startLine=4020&/.test(seen.asks[0]) && /file=the-file-now/.test(seen.asks[0]) && seen.said.length === 0 && seen.loading.length === 2 && seen.loading.every((x) => x === GOING), 'its place holds it no longer: the map is asked again (the loading row stands meanwhile, as on every road), its row has a line now, and the press lands on that line\'s card', { line: r && r.dataset.line, maps: seen.maps, asks: seen.asks, said: seen.said, loading: seen.loading });
  const failed = placeGone(ChatView, undefined), none = placeGone(ChatView, null);
  const rf = await failed.v._jumpToFileTime(TURN.ts, undefined, TURN), rn = await none.v._jumpToFileTime(TURN.ts, undefined, TURN), kept = mapStands(failed);
  ok(rf === null && failed.seen.asks.length === 0 && failed.seen.landed.length === 0 && failed.seen.said.length === 1 && failed.seen.said[0].includes(SAID.read) && kept, 'the map could not be read again: said, nothing moved, and the map that stands is kept with its file', { said: failed.seen.said, active: failed.v._gapMinimapActive, file: failed.v._gapMapFile });
  failed.mapAnswer = () => mapReply(4320); const back = await failed.seen.rows[0].retry();
  ok(!!back && back.dataset.line === 4320 && failed.seen.said.length === 1 && failed.seen.indexJumps.length === 2 && failed.seen.indexJumps[1][1] === TURN.id, 'its Retry makes the whole press again, the card named by its id: with the map answered it lands, nothing more said', { line: back && back.dataset.line, jumps: failed.seen.indexJumps });
  ok(rn === null && none.seen.asks.length === 0 && none.seen.landed.length === 0 && none.seen.said.length === 1 && none.seen.said[0].includes(SAID.map) && !/moved/.test(none.seen.said[0]) && none.v._chatMinimap.drawn === 1, 'the map read again holds no message of that time (it is not in the saved history yet): said so — not that the history moved —, nothing else moved, no ask with an empty number', { said: none.seen.said, asks: none.seen.asks });
});
/** a press whose map is being asked again when `act` comes; → what the press said and where it went */
const crossed = async (Of, line, act) => {
  let go = null; const answer = new Promise((r) => { go = r; });
  const x = placeGone(Of, line, { _noteUserNav() { this._lastNavAt = (this._lastNavAt || 0) + 1; } }); x.mapAnswer = async () => { await answer; return mapReply(line); };
  const going = x.v._jumpToFileTime(TURN.ts, undefined, TURN); await tick();
  const other = act(x); go();
  return { ...x, r: await going, other: await other };
};
const NINE = { ts: T0 + 9 * 60000, id: 's:u:9', startIdx: 299 };
const ACTS = {
  'a press on another row': (x) => x.v._jumpToFileTime(NINE.ts, undefined, NINE), 'the way back to the newest': (x) => x.v._noteUserNav('jumpToBottom'), 'a wheel': (x) => { x.v._lastPositionAt = 7; },   // stale-pins: kept — the acts' own names
  'a search\'s landing': (x) => { x.v._search = { _lastRevealAt: 7 }; },
};
await leg('§2 overtaken while the map is asked again', async () => {
  const bad = [];
  for (const [name, act] of Object.entries(ACTS)) for (const line of [4320, null, undefined]) {
    const x = await crossed(ChatView, line, act), own = name === 'a press on another row' ? 1 : 0;
    if (!(x.r === null && x.seen.said.length === 0 && x.seen.asks.length === 0 && x.seen.landed.length === own && (line !== undefined || mapStands(x)))) bad.push({ name, line, said: x.seen.said, asks: x.seen.asks.length, landed: x.seen.landed.length, file: x.v._gapMapFile });
  }
  ok(bad.length === 0, `a newer act of the reader's (${Object.keys(ACTS).join(', ')}) comes first, whatever the map answers (a line, none, a failed read): the older press lands nowhere and says nothing`, bad);
  const R = await seekWithout('over', [['if (this._disposed || over()) return null;', 'if (this._disposed) return null;']]), r = await crossed(R, null, ACTS['a wheel']);
  ok(r.seen.said.length === 1, 'RED (the newer act not asked for): the overtaken press says its sentence over the reader\'s own move', r.seen.said);
  // two such presses, one ask of the map, and it fails
  const two = async (Of) => { const x = await crossed(Of, undefined, (y) => y.v._jumpToFileTime(TURN.ts + 60000, undefined, { ...TURN, id: 's:u:43', startIdx: 281, ts: TURN.ts + 60000 })); return { maps: x.seen.maps, said: x.seen.said, stands: mapStands(x), active: x.v._gapMinimapActive, file: x.v._gapMapFile }; };
  const g = await two(ChatView), E = await seekWithout('emptied', [['await this._initGapMinimap({ press: true, mapOnly: true, again: true });', 'this._gapMinimapActive = false; this._gapMapFile = null; await this._initGapMinimap({ press: true, mapOnly: true });']]), e = await two(E);
  ok(g.maps === 1 && g.said.length === 1 && g.said[0].includes(SAID.read) && g.stands, 'two such presses at once and a read that fails: one ask, the newest says it, and the map stands with its file', g);
  ok(e.active === false && e.file === null, 'RED (the map emptied for the ask): the failed read leaves the view with no map and no file', e);
});
// 主开发 r17893: A PRESS THE PAGE ITSELF CROSSED LANDS — it is made once more, by itself, once
const MOVED_SAID = 'saved history moved';
/** a view on the map of a file that is no more: a page asked by its mark is refused, the map asked again is the present file's, where the pressed turn stands at line 4320; `redrawAt` = the asks for a page while which the window is drawn anew */
const oldMap = (Of, { file = 'the-file', refuse = (url) => /[?&]file=the-file(&|$)/.test(url), redrawAt = [], over = {} } = {}) => {
  const x = viewOf(Of, { _chatMinimap: fileMap(), _gapMapFile: file, async _gapFetch(url) {
    if (/[?&]fullturnmap=1/.test(url)) { x.seen.maps++; if (x.gate) await x.gate; return mapReply(4320); }
    x.seen.asks.push(`${(/[?&]startLine=(\d+)/.exec(url) || [])[1]} ${(/[?&]file=([^&]*)/.exec(url) || [])[1] || 'no mark'}`);
    if (redrawAt.includes(x.seen.asks.length)) x.v._gapRedraws = (x.v._gapRedraws || 0) + 1;
    return refuse(url) ? { ok: true, data: { refused: 'file-moved', file: 'the-file-now' } } : pageOf(4000, 4600);
  }, _noteUserNav() { this._lastNavAt = (this._lastNavAt || 0) + 1; }, ...over });
  return x;
};
const at = (r) => (r ? r.dataset.line ?? r.dataset.msgId : null);
await leg('§2 the same press once more', async () => {
  const x = oldMap(ChatView), r = await x.v._jumpToFileTime(TURN.ts, 4000);
  ok(at(r) === 4320 && x.seen.asks.join() === '3700 the-file,4020 the-file-now' && x.seen.maps === 1 && x.seen.said.length === 0 && x.seen.loading.length === x.seen.ended && x.v._gapMapFile === 'the-file-now', 'the map was of a file that is no more: the map is drawn again and the press goes on to the turn\'s line in it, with no word but the loading row\'s', { r: at(r), ...x.seen, landed: x.seen.landed.length });
  const again = oldMap(ChatView, { refuse: () => true }), r2 = await again.v._jumpToFileTime(TURN.ts, 4000);
  ok(r2 === null && again.seen.asks.length === 2 && again.seen.landed.length === 0 && again.list.wiped === 0 && again.seen.said.length === 2 && again.seen.said.every((s) => s.includes(MOVED_SAID)), 'refused a second time: once, and no more — it is said, and the pane stands', { asks: again.seen.asks, said: again.seen.said });
  const f = oldMap(await seekWithout('one-press', [['this._teleOnceNext = !second;', 'this._teleOnceNext = false;']])), rf = await f.v._jumpToFileTime(TURN.ts, 4000);
  ok(rf === null && f.seen.asks.length === 1 && f.seen.said.length === 2 && f.seen.said[1].includes(MOVED_SAID), 'RED (as released): the first press is refused, and the person presses again', { asks: f.seen.asks, said: f.seen.said });
  // the window drawn anew while the page, the map or the place was read
  const page = oldMap(ChatView, { file: 'the-file-now', redrawAt: [1] }), rp = await page.v._jumpToFileTime(TURN.ts, 4320);
  const map = await crossed(ChatView, 4320, (y) => { y.v._gapRedraws = 1; });
  const place = viewOf(ChatView, { async jumpToIndex(idx, o) { place.seen.indexJumps.push(idx); if (place.seen.indexJumps.length === 1) { await tick(); this._gapRedraws = 1; return !o.stale(); } place.list.appendChild(new Card({ msgId: TURN.id })); return true; } }), rl = await place.v._jumpToFileTime(TURN.ts, undefined, TURN);
  ok(at(rp) === 4320 && page.seen.asks.join() === '4020 the-file-now,4020 the-file-now' && page.seen.said.length === 0 && at(map.r) === 4320 && map.seen.maps === 2 && map.seen.said.length === 0 && at(rl) === TURN.id && place.seen.indexJumps.join() === '280,280' && place.seen.said.length === 0,
    'the window drawn anew while the page of its line, the map or the page of its place was read: the press lands all the same', { page: [at(rp), page.seen.asks, page.seen.said], map: [at(map.r), map.seen.maps, map.seen.said], place: [at(rl), place.seen.indexJumps, place.seen.said] });
  const twice = oldMap(ChatView, { file: 'the-file-now', redrawAt: [1, 2] }), rt = await twice.v._jumpToFileTime(TURN.ts, 4320);
  ok(rt === null && twice.seen.asks.length === 2 && twice.seen.landed.length === 0 && twice.seen.said.length === 1 && twice.seen.said[0].includes(SAID.part) && typeof twice.seen.rows[0].retry === 'function', 'drawn anew a second time: it is said, with a Retry', { asks: twice.seen.asks, said: twice.seen.said });
  const Q = await seekWithout('no-more', [["      if (second) { this._showHistoryStatus(t('Couldn\\'t load that part", "      if (true) return null;\n      if (second) { this._showHistoryStatus(t('Couldn\\'t load that part"]]), q = oldMap(Q, { file: 'the-file-now', redrawAt: [1] }), rq = await q.v._jumpToFileTime(TURN.ts, 4320), qm = await crossed(Q, 4320, (y) => { y.v._gapRedraws = 1; });
  ok(rq === null && q.seen.asks.length === 1 && q.seen.said.length === 0 && qm.r === null && qm.seen.said.length === 0, 'RED (as released): it ends there without a word', { asks: q.seen.asks, said: q.seen.said, map: qm.seen.said });
  // never over a newer act: one that comes while the map is asked again
  const bad = [];
  for (const [name, act] of Object.entries(ACTS)) {
    let go = null; const y = oldMap(ChatView); y.gate = new Promise((res) => { go = res; });
    const going = y.v._jumpToFileTime(TURN.ts, 4000); await tick(); const other = act(y); go(); const ry = await going; await other;
    if (!(ry === null && y.seen.asks.length === 1 && y.seen.said.length === 0 && y.seen.landed.length === (name === 'a press on another row' ? 1 : 0))) bad.push({ name, asks: y.seen.asks, said: y.seen.said, landed: y.seen.landed.length });
  }
  ok(bad.length === 0, `never over a newer act (${Object.keys(ACTS).join(', ')}): the press is not made again, and says nothing`, bad);
});
await leg('§2 a second press while the first is made again', async () => {
  /** the map asked again is held; `act` = what the reader presses meanwhile, `then` = what is let come behind the map */
  const meanwhile = async (Of, act, then = () => { }) => {
    let go = null; const x = oldMap(Of); x.gate = new Promise((res) => { go = res; });
    const first = x.v._jumpToFileTime(TURN.ts, 4000); await tick(); const second = act(x); await tick(); const held = x.seen.asks.join(); go(); await tick(); then();
    const got = [at(await first), at(await second)]; clearTimeout(x.v._jumpGuardTimer); clearTimeout(x.v._cvRestoreTimer);
    return { got: got.join(), held, asks: x.seen.asks.join(), maps: x.seen.maps, said: x.seen.said.length };
  };
  const row = (x) => x.v._jumpToFileTime(TURN.ts, 4100), g = await meanwhile(ChatView, row), r = await meanwhile(await seekWithout('mark-gone', [['this._gapMinimapActive = false;   // the strip stands', 'this._gapMinimapActive = false; this._gapMapFile = null;   // the strip stands']]), row);
  ok(g.got === ',4320' && g.held === '3700 the-file,3800 the-file' && g.asks === '3700 the-file,3800 the-file,4020 the-file-now' && g.maps === 1 && g.said === 0, 'a second press while the map is asked again: its line is of the old file, so it is refused by that file\'s mark, waits for the same map and goes on to its turn; the first one ends', g);
  ok(r.held === '3700 the-file,3800 no mark' && r.got === ',4100' && r.said === 0, 'RED (the mark let go with the map): the old line is asked for in the new file, and the press lands on another message with no word', r);
  // …and a jump of another kind: a search hit that names no card, its page on the way as the map comes
  const hit = async (Of) => { let page = null; const gate = new Promise((res) => { page = res; }); return meanwhile(Of, (x) => { const read1 = x.v._gapFetch; x.v._gapFetch = async function (url) { const a = await read1.call(this, url); if (/startLine=3900&/.test(url)) await gate; return a; }; x.v._noteUserNav('search'); return x.v.jumpToFileMatch({ line: 4200, ts: T0 - 4800000, file: 'the-file-now' }); }, () => page()); };
  const h = await hit(ChatView), hRed = await hit(await seekWithout('over-its-word', [["if (once && !overtaken()) this._jumpMiss = 'crossed';", "if (once) this._jumpMiss = 'crossed';"]]));
  ok(h.got === ',4200' && h.said === 0 && hRed.got === ',', 'a hit pressed meanwhile lands: the older press writes nothing over what became of the newer jump; RED: the hit\'s page is drawn, and the hit is said not to be shown', { h, hRed });
});
await leg('§2 refused for good, it is said with its Retry', async () => {
  const kinds = (x) => x.seen.rows.map((y) => typeof y.retry).join();
  /** refused twice, or the map not read again: what the rows offer, and where the Retry goes once the file, or the map, is there */
  const twice = async (Of) => { let shut = true; const x = oldMap(Of, { refuse: (url) => shut || /[?&]file=the-file(&|$)/.test(url) }), r = await x.v._jumpToFileTime(TURN.ts, 4000), rows = kinds(x); shut = false; return `${at(r)} ${rows} ${at(await x.seen.rows.at(-1).retry?.())}`; };
  const mapless = async (Of) => { let away = true; const x = oldMap(Of), read1 = x.v._gapFetch; x.v._gapFetch = async function (url) { return away && /[?&]fullturnmap=1/.test(url) ? mapReply(undefined) : read1.call(this, url); }; const r = await x.v._jumpToFileTime(TURN.ts, 4000), rows = kinds(x); away = false; return `${at(r)} ${rows} ${at(await x.seen.rows.at(-1).retry?.())}`; };
  const R = await seekWithout('no-hand', [['retry: once === null ? null : again });', 'retry: null });']]), g = [await twice(ChatView), await mapless(ChatView)], r = [await twice(R), await mapless(R)];
  ok(g.join(' · ') === 'null undefined,function 4320 · null function 4320', 'a press refused a second time, and one whose map did not come: said, and its Retry makes the press again, which lands', g);
  ok(r.join(' · ') === 'null undefined,object null · null object null', 'RED (the hand not given): said, with nothing to press', r);
  const x = oldMap(ChatView), h = await x.v.jumpToFileMatch({ line: 4000, ts: T0 - 5000000, id: 's:u:none', file: 'the-file' }); clearTimeout(x.v._jumpGuardTimer);
  ok(h === null && x.seen.rows.length === 2 && x.seen.rows.every((y) => !y.retry), 'a hit whose line is of a file that is no more: its search begins again by itself, and a Retry by the old mark would be refused: none is offered', x.seen.rows.map((y) => [y.text, typeof y.retry]));
});
await leg('§2 a line goes with the file it is a line of', async () => {
  // the hub's answer for a list of another file waits to be laid (chat-picture.js `_picture`), and a press lays it: the map of before is forgotten with the list it was drawn for
  const lays = { _noteUserNav() { this._lastNavAt = (this._lastNavAt || 0) + 1; if (this._picture) { this._picture = null; this._gapMapFile = null; this._gapMinimapActive = false; } } };
  const NO_WAIT = ["onceMore(!this._gapMinimapActive || (this._picture && !this._picture.drawn) ? null", 'onceMore(!this._gapMinimapActive ? null'], NO_FILE = ['this._teleOnceNext = !second; this._teleFileNext = of;', 'this._teleOnceNext = !second;'];
  const what = (x, r) => ({ at: at(r), asks: x.seen.asks.join(), maps: x.seen.maps, said: x.seen.said.length });
  // it comes while the page of the press is read: that ask is crossed, and the same press made again lays the list
  const under = async (Of) => { const x = oldMap(Of, { redrawAt: [1], over: lays }), read1 = x.v._gapFetch; x.v._gapFetch = async function (url) { const r = await read1.call(this, url); if (x.seen.asks.length === 1 && !x.seen.maps) this._picture = {}; return r; }; return what(x, await x.v._jumpToFileTime(TURN.ts, 4000)); };
  const u = await under(ChatView), uSaid = await under(await seekWithout('no-wait', [NO_WAIT])), uRed = await under(await seekWithout('no-wait-no-file', [NO_WAIT, NO_FILE]));
  ok(u.at === 4320 && u.asks === '3700 the-file,4020 the-file-now' && u.maps === 1 && u.said === 0, 'a list of another file came while the page was read: the press goes on by the map of that file', u);
  ok(uSaid.at === null && uSaid.asks === '3700 the-file,3700 the-file' && uSaid.said > 0 && uRed.at === 4000 && uRed.asks === '3700 the-file,3700 no mark' && uRed.said === 0, 'RED: the old line handed on is refused by its file, and said; without its file it lands on another message, with no word', { uSaid, uRed });
  // it waits already when the person presses: the door itself lays it
  const door = (src) => { const a = src.indexOf('(ts, line, turn) => { const at = this._mapLine'); return new Function(`return ${src.slice(a, src.indexOf('\n', a)).replace(/\);$/, '')};`); }, VIEW = read(VIEW_JS), pressed = async (src) => { const x = oldMap(ChatView, { over: lays }); x.v._picture = {}; return what(x, await door(src).call(x.v)(TURN.ts, 4000)); };
  const w = await pressed(VIEW), wRed = await pressed(anchored(VIEW, 'return this._jumpToFileTime(ts, at, turn, of); }', 'return this._jumpToFileTime(ts, at, turn); }', 'the door hands no file'));
  ok(w.at === 4320 && w.asks === '3700 the-file,4020 the-file-now' && w.said === 0 && wRed.at === 4000 && wRed.asks === '3700 no mark', 'a press on the map while such a list waits: refused by the file its line is of, and made once more by the map of the new one; RED: another message', { w, wRed });
  // its Retry, when the map was drawn anew meanwhile
  const later = async (Of) => { let n = 0; const x = oldMap(Of), read1 = x.v._gapFetch; x.v._gapFetch = async function (url) { return n++ ? read1.call(this, url) : { ok: false, data: null }; }; await x.v._jumpToFileTime(TURN.ts, 4000); x.v._gapMapFile = 'the-file-now'; return what(x, await x.seen.rows[0].retry()); };
  const l = await later(ChatView), lRed = await later(await seekWithout('retry-no-file', [['again = () => this._jumpToFileTime(ts, line, turn, of);', 'again = () => this._jumpToFileTime(ts, line, turn);']]));
  ok(l.at === 4320 && l.asks === '3700 the-file,4020 the-file-now' && lRed.at === 4000 && lRed.asks === '3700 the-file-now', 'the Retry of such a press carries the file too; RED: the old line, asked for in the new file', { l, lRed });
  // a card that stands here with that number, of a page of another file
  const beside = async (Of) => { const x = oldMap(Of), el = new Card({ line: 4000, msgId: 's:u:other' }, { gap: true }); el._lineFile = 'the-file-now'; x.list.appendChild(el); return what(x, await x.v._jumpToFileTime(TURN.ts, 4000)); };
  const b = await beside(ChatView), bRed = await beside(await seekWithout('any-file', [['|| (of && el._lineFile && el._lineFile !== of))) el = null;', ')) el = null;']]));
  ok(b.at === 4320 && b.asks === '3700 the-file,4020 the-file-now' && bRed.at === 4000 && bRed.asks === '', 'a drawn card with that number in another file is not the line\'s; RED: the press goes to it', { b, bRed });
  // …nor a search hit's
  const besideHit = async (Of) => { const x = oldMap(Of, { over: { _teleported: true } }), el = new Card({ line: 4320, msgId: 's:u:other', ts: T0 - 4740000 }, { gap: true }); el._lineFile = 'the-file'; x.list.appendChild(el); const r = await x.v.jumpToFileMatch({ line: 4320, ts: T0 - 4680000, file: 'the-file-now' }); clearTimeout(x.v._jumpGuardTimer); clearTimeout(x.v._cvRestoreTimer); return `${at(r)} ${x.seen.asks.join()}`; };
  const bh = await besideHit(ChatView), bhRed = await besideHit(await seekWithout('any-file-hit', [['if (el && match.file && el._lineFile && el._lineFile !== match.file && el !== byId()) el = null;', '']]));
  ok(bh === '4320 4020 the-file-now' && bhRed === '4320 ', 'a hit in the file as it stands, and a drawn card of that number of the old one: the hit\'s own page is read; RED: the old card is taken for it, and nothing is asked', { bh, bhRed });
  // the map's other door, by a place in the list: it lets the waiting list in as it asks where that place is now, so the file is taken first
  const byPlace = async (src) => { const x = oldMap(ChatView, { over: { ...lays, _mapSeat(idx) { this._noteUserNav(); return idx; }, async jumpToIndex(idx, o) { return o.older(); } } }), a = src.indexOf('(idx, turn) => { const '); x.v._picture = {}; return what(x, await new Function(`return ${src.slice(a, src.indexOf('\n', a)).replace(/,$/, '')};`).call(x.v)(280, { ts: TURN.ts, line: 4000 })); };
  const p = await byPlace(VIEW), pRed = await byPlace(anchored(VIEW, 'const of = this._gapMapFile || null, at = this._mapSeat?.(idx) ?? idx;', 'const at = this._mapSeat?.(idx) ?? idx, of = this._gapMapFile || null;', 'the list let in first'));
  ok(p.at === 4320 && p.asks === '3700 the-file,4020 the-file-now' && p.said === 0 && pRed.at === 4000 && pRed.asks === '3700 no mark', 'a press by place whose turn the hub\'s list let go of, while such a list waits: its line goes with the file of the map it was pressed on; RED: with none, and it lands on another message', { p, pRed });
  // a waiting question's line is told by the hub, of the file as it stands: the map's mark, which may be the old file's, is not handed with it
  const chip = async (Of) => { const x = oldMap(Of, { over: { _historyFloor: { at: 10, line: 8000 }, _floorAt: () => 10, _askElement: () => null, _pendingAsks: [{ requestId: 'q', msgId: null, msgIndex: null, line: 4320, at: T0 - 4680000 }] } }); try { await x.v.jumpToPendingAsk('q'); } catch { /* its toast has no page to stand on */ } clearTimeout(x.v._jumpGuardTimer); clearTimeout(x.v._cvRestoreTimer); return x.seen.asks[0]; };
  const c = await chip(ChatView), cRed = await chip(await viewWithout('chip-mark', [["ts: Number(a.at) || 0, file: '' });", 'ts: Number(a.at) || 0, file: this._gapMapFile || null });']]));
  ok(c === '4020 no mark' && cRed === '4020 the-file', 'the chip of a waiting question asks by its line alone; RED: with the mark of the map, and it is refused', { c, cRed });
});
await leg('§2 the newest press', async () => {
  let go = null; const stales = [];
  const { v, seen } = viewOf(ChatView, { async jumpToIndex(idx, o) { await new Promise((r) => { go = r; }); stales.push(o.stale()); return false; } });
  const first = v._jumpToFileTime(TURN.ts, undefined, TURN);
  const second = await v._jumpToFileTime(T0 + 9 * 60000, undefined, { ts: T0 + 9 * 60000, id: 's:u:9', startIdx: 299 });
  go(); const r1 = await first;
  ok(stales.join() === 'true' && r1 === null && second.dataset.msgId === 's:u:9' && seen.landed.length === 1, 'two presses in flight: the older one is told it is stale and lands nowhere, the newest has landed', { stales, landed: seen.landed.length });
});
await leg('§2 the near road, and a press at the newest', async () => {
  /** the newest card's own row pressed: with its line (the road by time) or by its card; `at` = the view stands at the newest message */
  const near = async (Of, at, turn = null) => { const x = viewOf(Of, { _atLiveTail: () => at }); await x.v._jumpToFileTime(NINE.ts + (turn ? 0 : 500), turn ? undefined : 7000, turn); return { pins: x.seen.pins.join(), at: x.list.near && x.list.near.dataset.msgId, landed: x.seen.landed.length, asks: x.seen.asks.length }; };
  const up = await near(ChatView, false), tail = await near(ChatView, true), own = await near(ChatView, true, NINE);
  ok(up.at === 's:u:9' && up.asks === 0 && up.pins === 'false', 'a row with a line whose card is drawn (within two seconds): scrolled to, nothing asked, and the view no longer follows the newest', up);
  ok(tail.at === 's:u:9' && tail.pins === 'true' && own.landed === 1 && own.pins === 'true', 'a press that lands at the newest message goes on following it, by either road', { tail, own });
  const R = await seekWithout('near', [["path: 'near' }); this._landedFollow?.(); return null; }", "path: 'near' }); return null; }"]]), S = await seekWithout('tail', [['this._setPinned?.(!!this._atLiveTail?.(list.scrollTop, list.scrollHeight, list.clientHeight), \'jumpTime\');', 'this._setPinned?.(false, \'jumpTime\');']]);
  const r = await near(R, false), s = await near(S, true);
  ok(r.pins === '' && s.pins === 'false', 'REDS: the follow not judged on the near road — the agent\'s next message takes the reader off the turn; the follow always ended — a reader at the newest is left behind', { r, s });
});
await leg('§2 a Retry carries what the press carried', async () => {
  /** the page of the row's place failed; the Retry reads that place again and it holds other cards now */
  const place = async (Of) => {
    let n = 0; const x = viewOf(Of, {
      _chatMinimap: fileMap(), _resetGapAfterJump() { throw new Error('the pane is replaced'); }, async _fetchMessages(at) { if (!n++) throw new Error('Server error 503'); return { messages: Array.from({ length: 40 }, (_, i) => ({ id: `s:u:other${i}` })), at }; },
      async _gapFetch(url) { if (/[?&]fullturnmap=1/.test(url)) { x.seen.maps++; return mapReply(4320); } x.seen.asks.push(url); return pageOf(4000, 4600); } });
    const first = await x.v._jumpToFileTime(TURN.ts, undefined, TURN), row = x.seen.rows[0]; let r = null, wiped = false;
    try { r = await row.retry(); } catch (e) { if (e.message !== 'the pane is replaced') throw e; wiped = true; }
    return { first, text: row.text, line: r && r.dataset && r.dataset.line, wiped, said: x.seen.said.length };
  };
  const g = await place(ChatView), P = await viewWithout('retry', [["kind: 'error', about: 'place', retry: again || (() => this.jumpToIndex(targetIdx, { older })),", "kind: 'error', retry: () => this.jumpToIndex(targetIdx),"]]), p = await place(P);
  ok(g.first === null && g.text.includes(SAID.part) && !g.wiped && g.line === 4320 && g.said === 1, 'the page of its place failed, and by the Retry that place holds other cards: the Retry still looks for THAT message and lands on it', g);
  ok(p.wiped, 'RED (the index alone): the Retry replaces the pane with a page that does not hold the message', p);
  /** a search hit of another file than the map's: its page failed; the Retry's page is empty */
  const hit = async (Of) => { let n = 0; const x = viewOf(Of, { async _gapFetch(url) { x.seen.asks.push(url); return n++ ? { ok: true, data: { messages: [] } } : { ok: false, data: null }; } }); await x.v.jumpToFileMatch({ line: 4320, ts: T0 - 5000000, id: 's:u:hit', file: 'the-hits-file' }); await x.seen.rows[0].retry(); clearTimeout(x.v._jumpGuardTimer); return { files: x.seen.asks.map((u) => (/[?&]file=([^&]*)/.exec(u) || [])[1]), said: x.seen.said, kept: x.list.wiped === 0 }; };
  const h = await hit(ChatView), F = await seekWithout('hitfile', [['this._teleAgainNext = () => this.jumpToFileMatch(match); ', '']]), Q = await seekWithout('silent', [["if (!el && this._jumpMiss === 'empty' && !this._lastTeleportRefused && !this._disposed) this._showHistoryStatus(", 'if (false) this._showHistoryStatus(']]), f = await hit(F), q = await hit(Q);
  ok(h.files.join() === 'the-hits-file,the-hits-file' && h.said.length === 2 && h.said[1].includes(SAID.part) && h.kept, 'a search hit\'s Retry carries the hit and its file, and says it when that page comes back with no card', h);
  ok(f.files.join() === 'the-hits-file,the-file' && q.said.length === 1, 'REDS: the line alone — the Retry reads another file\'s line; no word — the press answers with silence', { f: f.files, q: q.said });
});
const failedJump = async (Of, over = {}) => { const x = viewOf(Of, over); const r = await x.v._jumpToFileTime(T0 - 5000000, 4320); return { ...x, r }; };
await leg('§2 a jump that failed', async () => {
  const refused = await failedJump(ChatView), empty = await failedJump(ChatView, { async _gapFetch() { return { ok: true, data: { messages: [] } }; } });
  ok(refused.r === null && refused.seen.landed.length === 0 && refused.list.wiped === 0 && refused.seen.said.length === 1 && refused.seen.said[0].includes(SAID.read), 'the hub refused the jump\'s page: the pane keeps its cards and its place, and one line says it', { said: refused.seen.said, landed: refused.seen.landed.length, wiped: refused.list.wiped });
  ok(empty.r === null && empty.seen.landed.length === 0 && empty.list.wiped === 0 && empty.seen.said.length === 1 && empty.seen.said[0].includes(SAID.part), 'the jump\'s page came back empty: the same, with its own line', { said: empty.seen.said });
  const whole = await failedJump(ChatView, { _windowStart: 0, _total: 3, async _gapFetch() { return { ok: true, data: { messages: [] } }; } });
  ok(!!whole.r && whole.r.dataset.msgId === 's:u:7' && whole.seen.said.length === 0, 'a view that shows the whole conversation lands by time, nothing said (主开发 r10462 (3), kept)', { r: whole.r && whole.r.dataset, said: whole.seen.said });
  const hit = viewOf(ChatView); const rh = await hit.v.jumpToFileMatch({ line: 4320, ts: T0 - 5000000 }).catch((e) => e);
  ok(rh === null && hit.seen.landed.length === 0 && hit.list.wiped === 0, 'a search hit that names no card, its page refused: never landed on the drawn card nearest in time', { r: String(rh), landed: hit.seen.landed.length });
  clearTimeout(hit.v._jumpGuardTimer);
});
await leg('§2 the reds', async () => {
  const R = await seekWithout('row', NO_ROW), x = viewOf(R);
  await x.v._jumpToFileTime(TURN.ts, undefined, TURN);
  ok(asksNoLine(x.seen.asks) === 1 && x.seen.indexJumps.length === 0, 'RED (the row not handed on, as released): the press asks the hub for a line that is no number', x.seen.asks);
  const F = await seekWithout('failed', NO_FAILED_WORD), y = await failedJump(F);
  ok(y.seen.landed.length === 1 && y.seen.landed[0].dataset.msgId === 's:u:7', 'RED (no check of the jump\'s outcome): the refused jump moves the view to the drawn card nearest in time', { landed: y.seen.landed.map((c) => c.dataset.msgId) });
});

// ── §3 ──
console.log('\n§3 a jump by file line looks for its target before it empties the pane');
const teleport = async (Of, answer, over = {}) => { const x = viewOf(Of, { async _gapFetch(url) { x.seen.asks.push(url); return typeof answer === 'function' ? answer(url) : answer; }, ...over }); const before = x.list.ids; let threw = null, r = null; try { r = await x.v._seekTeleport(4320); } catch (e) { threw = String(e && e.message); } clearTimeout(x.v._cvRestoreTimer); return { ...x, r, threw, kept: x.list.ids === before && x.list.wiped === 0 && x.v._teleported === false }; };
const NO_CARDS = { _renderGapMsg: () => null }, CANNOT_DRAW = { _renderGapMsg() { throw new Error('this card cannot be drawn'); } };
await leg('§3', async () => {
  const good = await teleport(ChatView, pageOf(4020, 4620));
  ok(!!good.r && good.r.dataset.line === 4320 && good.list.wiped === 3 && good.list.cards.length === 150 && good.v._teleported === true && good.v._gapCursorDown === 4620, 'a page that holds the line: the pane is replaced by it, the line\'s own card is the landing', { line: good.r && good.r.dataset.line, wiped: good.list.wiped, cards: good.list.cards.length });
  const far = await teleport(ChatView, pageOf(200, 800)), past = await teleport(ChatView, pageOf(6000, 6600));
  ok(far.kept && far.r === null && far.v._jumpMiss === 'empty' && far.v._lastTeleportRefused === false && past.kept && past.r === null, 'a page of another part of the file (all of it before the line, or after it): the pane keeps its very cards', { far: [far.kept, far.v._jumpMiss], past: past.kept });
  const near = await teleport(ChatView, pageOf(3700, 4300));
  ok(!near.kept && !!near.r && near.r.dataset.line === 4296, 'a page that ends within 50 lines of it (the records between draw no card): it lands, as before', { r: near.r && near.r.dataset.line });
  const bare = await teleport(ChatView, pageOf(4020, 4620), NO_CARDS), err0 = console.error; let logged = 0; console.error = () => { logged++; };
  const broken = await teleport(ChatView, pageOf(4020, 4620), CANNOT_DRAW).finally(() => { console.error = err0; });
  ok(bare.kept && bare.v._jumpMiss === 'empty' && broken.kept && broken.threw === null && broken.v._jumpMiss === 'empty' && logged === 1, 'a page that draws no card, a card that cannot be drawn: the pane keeps its cards, and the jump answers instead of throwing', { bare: bare.kept, broken: [broken.kept, broken.threw], logged });
  const x = viewOf(ChatView), none = await x.v._seekTeleport(undefined);
  ok(none === null && x.seen.asks.length === 0 && x.v._jumpMiss === 'place', 'no line at all: nothing is asked', x.seen.asks);
  const R = await seekWithout('look', NO_LOOK), rf = await teleport(R, pageOf(200, 800)), rb = await teleport(R, pageOf(4020, 4620), NO_CARDS);
  ok(rf.list.wiped === 3 && !!rf.r && rf.r.dataset.line < 800 && rb.list.wiped === 3 && rb.list.cards.length === 0, 'RED (the target not looked for): the page of another part replaces the pane and the jump lands on a card nobody asked for; the page with no card leaves it blank', { far: [rf.list.wiped, rf.r && rf.r.dataset.line], bare: [rb.list.wiped, rb.list.cards.length] });
});
/** the hub's answer round line 1200, the first line of the record whose second place is line 4320 (row B-54e3, unit B) */
const roundFirst = (from, to) => { const p = pageOf(from, to); return { ...p, data: { ...p.data, landed: 1200 } }; };
await leg('§3 a line that is a record\'s second place: the jump goes on with the line the hub names', async () => {
  const g = await teleport(ChatView, roundFirst(900, 1500)), want = (x) => x.seen.asks.map((u) => [+(/[?&]startLine=(\d+)/.exec(u) || [])[1], +(/[?&]want=(\d+)/.exec(u) || [])[1]].join('/')).join(' ');
  ok(want(g) === '4020/4320' && !!g.r && g.r.dataset.line === 1200 && g.v._teleLine === 1200 && g.v._jumpMiss === null && g.v._teleported === true, 'the ask says the line it wants; the answer stands round the record\'s first line, and that line\'s card is the landing', { asks: want(g), line: g.r && g.r.dataset.line, tele: g.v._teleLine });
  const cut = await teleport(ChatView, (url) => (/[?&]startLine=1200&/.test(url) ? pageOf(1200, 1500) : roundFirst(900, 1100)));
  ok(want(cut) === '4020/4320 1200/1200' && !!cut.r && cut.r.dataset.line === 1200, 'a page that ended before it is asked once more from THAT line', want(cut));
  const plain = await teleport(ChatView, pageOf(4020, 4620));
  ok(plain.v._teleLine === null && !!plain.r && plain.r.dataset.line === 4320, 'a line with one place: nothing is said, nothing moves', plain.v._teleLine);
  // a search's hit told before the hub knew which lines are second places: it learns the line, for whoever looks for its card next (chat-search.js)
  const hit = async (Of) => { const row = { line: 4320, ts: T0 - 5000000, id: 's:u:none' }, x = viewOf(Of, { async _gapFetch(url) { x.seen.asks.push(url); return roundFirst(900, 1500); } }), r = await x.v.jumpToFileMatch(row); clearTimeout(x.v._jumpGuardTimer); clearTimeout(x.v._cvRestoreTimer); return { line: row.line, at: r && r.dataset.line }; };
  const h = await hit(ChatView), H = await hit(await seekWithout('hitline', [['if (Number.isInteger(this._teleLine)) line = match.line = this._teleLine; ', '']]));
  ok(h.line === 1200 && h.at === 1200 && H.line === 4320 && H.at !== 1200, 'a hit goes there too and holds the line from then on; RED (not told): its card is looked for at the line it no longer stands on', { h, H });
  // the minimap's press on such a line: the line's own card is the landing, never the card nearest in time
  const time = async (Of) => { const x = viewOf(Of, { async _gapFetch(url) { x.seen.asks.push(url); return roundFirst(900, 1500); } }), r = await x.v._jumpToFileTime(T0 - 9000000 + 1300 * 1000, 4320); clearTimeout(x.v._jumpGuardTimer); clearTimeout(x.v._cvRestoreTimer); return r && r.dataset.line; };
  const m = await time(ChatView), M = await time(await seekWithout('timeline', [['if (Number.isInteger(this._teleLine)) line = this._teleLine;', '']]));
  ok(m === 1200 && M === 1300, 'a press on the minimap lands on it too; RED (the press not told): the card nearest in time', { m, M });
  const D = await teleport(await seekWithout('landed', [["if (r.ok && Number.isInteger(r.data?.landed)) {", 'if (false) {']]), roundFirst(900, 1500));
  ok(D.r === null && D.kept && D.v._jumpMiss === 'empty', 'RED (the hub\'s word not read): the page round the first line is taken for another part of the file, and the jump lands nowhere', { r: D.r && D.r.dataset.line, miss: D.v._jumpMiss, kept: D.kept });
});
await leg('§3 …where two jumps cross, and inside a part that is loaded', async () => {
  // two hits pressed one right behind the other: the older one's answer comes first and names another line — of ITS record, never of the newer hit
  const cross = async (Of) => {
    const send = {}, x = viewOf(Of, { _gapFetch(url) { x.seen.asks.push(url); return new Promise((r) => { send[(/[?&]want=(\d+)/.exec(url) || [])[1]] = r; }); } }), hit = (line) => ({ line, ts: T0 - 5000000, id: `s:u:L${line}` });
    const one = hit(4320), two = hit(6000), p = x.v.jumpToFileMatch(one), q = x.v.jumpToFileMatch(two);
    await new Promise((r) => setTimeout(r, 0)); send[4320](roundFirst(900, 1500)); const first = await p; send[6000](pageOf(5700, 6300)); const last = await q;
    clearTimeout(x.v._jumpGuardTimer); clearTimeout(x.v._cvRestoreTimer);
    return { first: first && first.dataset.line, last: last && last.dataset.line, lines: [one.line, two.line] };
  };
  const c = await cross(ChatView), C = await cross(await seekWithout('early', [['line = landed = r.data.landed; }', 'line = landed = this._teleLine = r.data.landed; }'], ['    this._teleLine = landed;\n', '']]));
  ok(c.first === null && c.last === 6000 && c.lines.join() === '4320,6000' && C.lines[1] === 1200, 'of two jumps the newer one lands on its own card, its hit keeps its own line; RED (the line written as the answer comes): the newer hit is told the older one\'s', { c, C });
  // the loaded part [4200, 4500) holds no card at 4320: that record stands at line 1200. The card before it is another message's
  const inside = async (Of, press, bare = 4320) => {
    const x = viewOf(Of, { _teleported: true, async _gapFetch(url) { x.seen.asks.push(url); return roundFirst(900, 1500); } });
    x.list.cards = []; for (let l = 4200; l < 4500; l += 4) if (l !== bare) x.list.appendChild(new Card({ line: l, cardId: `s:u:L${l}`, ts: T0 - 9000000 + l * 1000 }, { gap: true }));
    x.list.wiped = 0; const r = await press(x.v); clearTimeout(x.v._jumpGuardTimer); clearTimeout(x.v._cvRestoreTimer); return { at: r && Number(r.dataset.line), asks: x.seen.asks.length };
  };
  const byMap = (v) => v._jumpToFileTime(T0 - 9000000 + 4320 * 1000, 4320), byHit = (v) => v.jumpToFileMatch({ line: 4320, ts: T0 - 5000000, id: 's:u:once' });
  const m = await inside(ChatView, byMap), h = await inside(ChatView, byHit), own = await inside(ChatView, byMap, null);
  const M = await inside(await seekWithout('loaded-map', [['if (el && (Number(el.dataset?.line) !== line || (of && el._lineFile && el._lineFile !== of))) el = null;', '']]), byMap), H = await inside(await seekWithout('loaded-hit', [['if (el && match.id && Number(el.dataset?.line) !== line && el !== byId()) el = null;', '']]), byHit);
  ok(m.at === 1200 && m.asks === 1 && h.at === 1200 && h.asks === 1 && own.at === 4320 && own.asks === 0, 'a line the loaded part passed over: the hub is asked, and the jump lands at the record\'s own place; a line whose card is loaded asks nothing', { m, h, own });
  ok(M.asks === 0 && M.at !== 1200 && H.asks === 0 && H.at !== 1200, 'REDS (the card before it taken for it): the press lands on another message, by either road', { M, H });
  // THE SAME PRESS ONCE MORE (主开发 r17127): what the hub had for the line stands on the screen, and is not read and drawn again. A line whose record draws no card (the page it asked for has none there),
  // and one whose record stands elsewhere; by the map and by a hit; another line is asked for, and so is this one in another file or once the card it came to has gone
  const twice = async (Of, press, answer, between = () => { }) => { const x = viewOf(Of, { _teleported: true, _gapMapFile: 'f1', async _gapFetch(url) { x.seen.asks.push(url); return answer; } }), at = []; for (let i = 0; i < 2; i++) { if (i) between(x); const r = await press(x.v); clearTimeout(x.v._jumpGuardTimer); clearTimeout(x.v._cvRestoreTimer); at.push(r && Number(r.dataset.line)); } return `${at.join(' ')} / ${x.seen.asks.length}`; };
  const none = { ...pageOf(4020, 4620) }; none.data = { ...none.data, messages: none.data.messages.filter((m) => m.srcLine !== 4320) }; const there = roundFirst(900, 1500), hit2 = (v) => v.jumpToFileMatch({ line: 4320, ts: T0 - 5000000, id: 's:u:once', file: 'f1' });
  const two = [await twice(ChatView, byMap, none), await twice(ChatView, hit2, none), await twice(ChatView, byMap, there), await twice(ChatView, hit2, there)], again2 = [await twice(ChatView, byMap, none, (x) => { x.v._gapMapFile = 'f2'; }), await twice(ChatView, byMap, none, (x) => { x.v._cameTo.el.remove(); })];
  ok(two.every((x) => / 1$/.test(x) && x.split(' ')[0] === x.split(' ')[1]) && again2.every((x) => / 2$/.test(x)), 'a second press on such a line lands where the first did and asks nothing; a line of another file, or a card that has gone, is asked for again', { two, again2 });
  const KM = await twice(await seekWithout('press-forgets', [['if (el && Number(el.dataset?.line) !== asked) this._cameTo = { el, file: of, line, lines: [asked, line] };', '']]), byMap, none), KH = await twice(await seekWithout('hit-forgets', [[' if (to && Number(to.dataset?.line) !== sent) this._cameTo = { el: to, file: match.file || null, line, lines: [sent, line] };', '']]), hit2, none);
  ok(/ 2$/.test(KM) && / 2$/.test(KH), 'REDS (what the jump came to not kept): six hundred lines are read and drawn once more at each press', { KM, KH });
});
/** cards that put themselves into the list as they are built (chat-renderers: an error, a full context, a refused model): every tenth of a page's; `boom` = the line whose card cannot be drawn */
const selfAdding = (boom) => ({ _renderGapMsg(m) { const el = new Card({ line: m.srcLine }, { gap: true, raw: m }); if (m.srcLine % 40 === 20) this._messageList.appendChild(el); if (m.srcLine === boom) throw new Error('this card cannot be drawn'); return el; } });
await leg('§3 cards that add themselves to the list', async () => {
  const quiet = async (Of) => { const err0 = console.error; console.error = () => { }; try { const x = await teleport(Of, pageOf(4020, 4620), selfAdding(4200)); return { ids: x.list.ids, tele: x.v._teleported }; } finally { console.error = err0; } };
  const g = await quiet(ChatView), R = await seekWithout('selfadded', [['while (this._messageList.lastElementChild && this._messageList.lastElementChild !== tail) this._messageList.lastElementChild.remove();', '']]), r = await quiet(R), whole = await teleport(ChatView, pageOf(4020, 4620), selfAdding(null)), lines = whole.list.cards.map((c) => c.dataset.line);
  ok(g.ids === 's:u:7 s:u:8 s:u:9' && g.tele === false && r.ids.split(' ').length === 3 + 5, 'a page whose draw fails half-way: every card it had put into the pane is taken out again; RED (left in): five of them stand under the newest message', { g, r: r.ids });
  ok(lines.length === 150 && new Set(lines).size === 150 && lines.every((n, i) => i === 0 || n > lines[i - 1]), 'a page that is shown holds each of its cards once, in the file\'s order', { n: lines.length, first: lines.slice(0, 4) });
});
await leg('§3 a page the hub could not check for messages taken back later', async () => {
  // 主开发 r15902 (2): the hub's word `takenBack` on a page ends as words a person reads ON THAT PAGE, on each road that draws one by file line
  const TAKEN = { takenBack: 'unread' }, OWN = { ownCards: 'unread' }, unread = (p, word) => ({ ...p, data: { ...p.data, ...word } });
  const walk = async (Of, { say = TAKEN, from = 4020 } = {}) => {
    const doc = globalThis.document; globalThis.document = { createElement: () => new Card() };
    try {
      const page = (a, b) => (say ? unread(pageOf(a, b), say) : pageOf(a, b));
      const x = await teleport(Of, (url) => (/[?&]endLine=/.test(url) ? page(from - 600, from) : /[?&]startLine=4920|[?&]startLine=4620/.test(url) ? page(from + 600, from + 1200) : page(from, from + 600)),
        { _withViewportAnchor(fn) { fn(); return true; }, _gapReaderCard: () => null, _reserveFreshHeights() { }, _applyWheelCarry() { }, _finishSeek() { } });
      await x.v._loadLaterGap();
      await x.v._loadEarlierGap(x.v._seekSentinel, null, { auto: false });
      const c = x.list.cards;
      return { n: c.length, landed: x.r && x.r.dataset.line, words: [...new Set(c.filter((y) => y.dataset.rangeNote === 'taken-back').map((y) => y.words))], at: c.flatMap((y, i) => (y.dataset.rangeNote === 'taken-back' ? [`${c[i - 1] ? c[i - 1].dataset.line ?? 'a row' : 'none'}|${c[i + 1] ? c[i + 1].dataset.line ?? 'a row' : 'none'}`] : [])), said: x.seen.said };
    } finally { globalThis.document = doc; }
  };
  const g = await walk(ChatView), quiet = await walk(ChatView, { say: false }), top = await walk(ChatView, { from: 4320 });
  ok(g.landed === 4320 && J(g.at) === J(['4016|4020', '4316|4320', '4616|4620']) && g.words.length === 1 && /^This page could not be checked for messages taken back later/.test(g.words[0]),
    'a jump\'s page, its older page and its newer page, none of them checked: a sentence stands on each — at the older page\'s edge, right above the card landed on, before the newer page\'s first card', g);
  ok(quiet.at.length === 0 && quiet.n === 450 && g.n === 453, 'pages that were checked say nothing', { quiet: [quiet.n, quiet.at], g: g.n });
  ok(J(top.at) === J(['4316|a row', 'a row|4320', '4916|4920']), 'the landing on its page\'s first card: the sentence stays that page\'s, the older page goes above it', top);
  const CALLS = { older: ["said = this._sayNotChecked?.(data, insRef, 'above', !inserted.length && !replacedIds.size) || null;", 'said = null;'], jump: ['const said = this._sayNotChecked?.(data, target);', 'const said = null;'], newer: ["this._sayNotChecked?.(data, appended[0] || null, 'below', !appended.length);", 'null;'] }, out = {};
  for (const [road, edit] of Object.entries(CALLS)) out[road] = (await walk(await seekWithout(`unsaid-${road}`, [edit]))).at;
  ok(J(out) === J({ older: ['4316|4320', '4616|4620'], jump: ['4016|4020', '4616|4620'], newer: ['4016|4020', '4316|4320'] }), 'REDS (the word not said on one road): that road\'s page is silent, the two others speak', out);
  // 主开发 r16001 / r16333: …AND THE HUB's OWN CARDS, WHERE THEIR PLACE WAS NOT LEARNT (`ownCards`): one word or both, one row on each of the three roads
  const own = await walk(ChatView, { say: OWN }), both = await walk(ChatView, { say: { ...TAKEN, ...OWN } }), mute = await walk(await seekWithout('own-unsaid', [[', notPlacedWords(data && data.ownCards)]', ']']]), { say: OWN });
  ok(J(own.at) === J(g.at) && own.words.length === 1 && /^VibeSpace's own cards could not be placed on this page/.test(own.words[0]) && J(both.at) === J(g.at) && J(both.words) === J([`${g.words[0]} ${own.words[0]}`]),
    'the hub\'s own cards could not be placed: the three pages say so at the same places, and one that says both words has both sentences in one row', { own, both });
  ok(mute.at.length === 0 && mute.n === 450, 'RED (the word left out of the sentence): cards are missing on three pages and nothing says it', mute.at);
});
/** a jump's page around line 4320 with two calls (whose cards say no file line, as another agent's may) between 4304 and 4320, on the stand-in list; `then` = the hub's next page */
const ROAD = { _withViewportAnchor(fn) { fn(); return true; }, _gapReaderCard: () => null, _reserveFreshHeights() { }, _applyWheelCarry() { }, _finishSeek() { }, _keepZone: () => ({ top: 1, bottom: -1 }), _cardPositions: (els) => els.map(() => ({ top: 0, bottom: 0 })) };
const lineCard = (n) => ({ id: `s:u:L${n}`, uuid: `uuid-${n}`, role: 'user', srcLine: n, ts: T0 - 9000000 + n * 1000, content: [] });
const callOf = (k, x = {}) => ({ id: `s:t:toolu_${k}`, role: 'tool', ts: T0, status: 'pending', toolCallId: `toolu_${k}`, content: [{ type: 'tool_use', toolCallId: `toolu_${k}` }], ...x });
const MAPS = 'the-file';   // the file the view's map was drawn from (viewOf): a jump carries it, and a page that names another one is refused as moved (src/lib/chat-view-seek.js _atJudge)
const pageWith = (fromLine, toLine, messages, x = {}) => ({ ok: true, data: { fromLine, toLine, totalLines: 9000, messages, ...x } });
const names = (list) => list.cards.map((c) => c.dataset.line ?? (c.dataset.rangeNote ? 'said' : String(c.dataset.gapId).slice(-1))).join(' ');
const withDoc = async (fn) => { const doc = globalThis.document; globalThis.document = { createElement: () => new Card() }; try { return await fn(); } finally { globalThis.document = doc; } };
await leg('§3 a trim of a long page', async () => withDoc(async () => {
  const MID = [lineCard(4300), lineCard(4304), callOf('A'), callOf('B'), lineCard(4320), lineCard(4324)];
  /** the page's end dropped (the reader goes up), then the newer page read again from where it was dropped */
  const below = async (Of) => { const x = await teleport(Of, (url) => (/startLine=4320&/.test(url) ? pageWith(4320, 4620, MID.slice(4)) : pageWith(4020, 4620, MID)), ROAD); x.v._trimGapDom('bottom', 0, 3); const cut = names(x.list), cursor = x.v._gapCursorDown; await x.v._loadLaterGap(); return { cut, cursor, again: names(x.list) }; };
  /** its beginning dropped (the reader goes down), then the older page read again */
  const above = async (Of) => { const x = await teleport(Of, (url) => (/endLine=/.test(url) ? pageWith(4020, 4320, MID.slice(0, 4)) : pageWith(4020, 4620, MID)), ROAD); x.v._trimGapDom('top', 0, 4); const cut = names(x.list), cursor = x.v._seekSentinel._gapCursor; await x.v._loadEarlierGap(x.v._seekSentinel, null, { auto: false }); return { cut, cursor, again: names(x.list) }; };
  const ALL = '4300 4304 A B 4320 4324', b = await below(ChatView), a = await above(ChatView);
  ok(b.cut === '4300 4304 A B' && b.cursor === 4320 && b.again === ALL, 'the page\'s end is dropped between two calls: the part dropped begins at a card with a file line, and read again every card stands once, in order', b);
  ok(a.cut === 'A B 4320 4324' && a.cursor === 4320 && a.again === ALL, 'its beginning is dropped right before the calls: the older page read again goes above them, each card once', a);
  const R = await seekWithout('trim', [["if (side === 'bottom') while (n > 0 && (!lineAt(els.length - n) || lineAt(els.length - n) === lineAt(els.length - n - 1))) n--;\n    else while (n > 0 && lineAt(n - 1) && lineAt(n - 1) === lineFrom(n)) n--;", ''], ['this._forgetOlder({ line: lastKeptFirstLine, anchor: els[top] || first });', 'this._forgetOlder({ line: lastKeptFirstLine, anchor: first });']]), rb = await below(R), ra = await above(R);   // stale-pins: kept — the red copy's own text
  ok(rb.again === '4300 4304 A 4320 4324' && ra.again === 'A B 4300 4304 4320 4324', 'RED (as released): the second call is on no page any more, though it may hold a question that waits; the older cards stand below the calls', { rb, ra });
  // 主开发 r16180: a call's card says its file line now, so one line may hold several cards: a cut between two of them would bring one a second time, or lose it
  const ONE = [lineCard(4300), { id: 's:m:msg_T', role: 'assistant', srcLine: 4304, ts: T0, status: 'complete', content: [{ type: 'text', text: 'hauling' }] }, callOf('A', { srcLine: 4304 }), lineCard(4320), lineCard(4324)], EACH = '4300 4304 4304 4320 4324';
  const inside = async (Of, side) => {
    const x = await teleport(Of, (url) => { const b = +(/startLine=(\d+)&/.exec(url) || [])[1], e = +(/endLine=(\d+)/.exec(url) || [])[1]; return b > 4300 ? pageWith(b, 4620, ONE.filter((m) => m.srcLine >= b)) : e ? pageWith(4020, e, ONE.filter((m) => m.srcLine < e)) : pageWith(4020, 4620, ONE); }, ROAD);
    x.v._trimGapDom(side, 0, side === 'bottom' ? 2 : 3); const cut = names(x.list); await (side === 'bottom' ? x.v._loadLaterGap() : x.v._loadEarlierGap(x.v._seekSentinel, null, { auto: false })); return { cut, again: names(x.list) };
  };
  const low = await inside(ChatView, 'bottom'), high = await inside(ChatView, 'top'), LOW = await seekWithout('cut-below', [[' || lineAt(els.length - n) === lineAt(els.length - n - 1))) n--;', ')) n--;']]), HIGH = await seekWithout('cut-above', [['else while (n > 0 && lineAt(n - 1) && lineAt(n - 1) === lineFrom(n)) n--;', '']]), lowRed = await inside(LOW, 'bottom'), highRed = await inside(HIGH, 'top');
  ok(low.cut === '4300 4304 4304' && low.again === EACH && high.cut === '4304 4304 4320 4324' && high.again === EACH, 'a record that drew words and a call is dropped or kept whole, and read again each card stands once', { low, high });
  ok(lowRed.again === '4300 4304 4304 4304 4320 4324' && highRed.again === '4300 4304 4320 4324', 'REDS (cut between the two): its words stand twice below, and are on no page above', { lowRed, highRed });
}));
// 主开发 r16099: a page that brings no card (a helper's records, written among an older file's own) was taken for the file's end, and nothing below it could be scrolled to
await leg('§3 lines below that draw no card', async () => withDoc(async () => {
  /** a jump's page down to line 4620, then the reader goes on down: `next` = the hub's page by its first line → the lines asked, what stands, the cursor, whether it
   *  rests. `at` = where the reader stands when a page comes (600: at the pane's end); `then` = the hub's pages when the end is looked at once more */
  const go = async (Of, next, { at = 600, then = null } = {}) => {
    let has = next; const x = await teleport(Of, (url) => has[(/startLine=(\d+)&/.exec(url) || [])[1]] || pageWith(4020, 4620, [lineCard(4316), lineCard(4320)]), { ...ROAD, _gapBounds: { totalLines: 9000 } });
    const down = async () => { x.list.scrollTop = at; await x.v._loadLaterGap(); for (let i = 0; i < 50 && x.v._gapDownLoading; i++) await new Promise((r) => setImmediate(r)); };
    await down(); if (then) { has = then; x.v._gapDownIdleUntil = 0; await down(); }
    return { asked: x.seen.asks.filter((u) => u.includes('&follows=1')).map((u) => +/startLine=(\d+)&/.exec(u)[1]).join(' '), cards: names(x.list), cursor: x.v._gapCursorDown, rests: x.v._gapDownIdleUntil > Date.now() };
  };
  const BARE = { 4620: pageWith(4620, 6620, []), 6620: pageWith(6620, 8620, [lineCard(6700)]) };
  const on = await go(ChatView, BARE), end = await go(ChatView, { 4620: pageWith(4620, 9000, []) }), stands = await go(ChatView, { 4620: pageWith(4620, 4620, []) });
  ok(J(on) === J({ asked: '4620 6620', cards: '4316 4320 6700', cursor: 8620, rests: false }), 'a page with no card: the next one is asked from where it ended, by itself, and its card stands', on);
  ok(J(end) === J({ asked: '4620', cards: '4316 4320', cursor: 4620, rests: true }) && J(stands) === J({ asked: '4620', cards: '4316 4320', cursor: 4620, rests: true }), 'the file\'s last line reached, or no line gained: one ask, and it rests', { end, stands });
  const red = await go(await seekWithout('bare', [['if (data?.toLine > this._gapCursorDown && data.toLine < data.totalLines) {', 'if (false) {']]), BARE);
  ok(J(red) === J({ asked: '4620', cards: '4316 4320', cursor: 4620, rests: true }), 'RED (as released): the page is taken for the file\'s end, and the card below it is never reached', red);
  // 主开发 r16182: THE FILE's LAST LINE, HALF WRITTEN, is a line that reads as nothing: the cursor stays before it, and it is read when it is whole
  const REST = { 4621: pageWith(4621, 4621, [], { totalLines: 4621 }) }, TORN = { ...REST, 4620: pageWith(4620, 4621, [], { totalLines: 4621 }) }, WHOLE = { ...REST, 4620: pageWith(4620, 4621, [lineCard(4620)], { totalLines: 4621 }) };
  const torn = await go(ChatView, TORN, { then: WHOLE }), past = await go(await seekWithout('past-the-end', [['if (data?.toLine > this._gapCursorDown && data.toLine < data.totalLines) {', 'if (data?.toLine > this._gapCursorDown) {']]), TORN, { then: WHOLE });
  ok(J(torn) === J({ asked: '4620 4620', cards: '4316 4320 4620', cursor: 4621, rests: true }), 'the last line of a file still being written: the page brings nothing and rests, and the next one brings the line, whole', torn);
  ok(past.cards === '4316 4320' && past.cursor === 4621, 'RED (the cursor moved past it): the line is on no later page of that view', past);
  // …and the next page is asked at once only for a reader who still stands at the end
  const left = await go(ChatView, BARE, { at: 0 }), walks = await go(await seekWithout('no-look', [['this._gapCursorDown = data.toLine; past = atEnd(); }', 'this._gapCursorDown = data.toLine; past = true; }']]), BARE, { at: 0 });
  ok(J(left) === J({ asked: '4620', cards: '4316 4320', cursor: 6620, rests: false }) && walks.asked === '4620 6620', 'a reader who went up meanwhile: no page more, and the next step down goes on from there; RED (not looked at): the lines below are walked all the same', { left, walks });
}));
// 主开发 r16180: TWO PLACES OF THE FILE ARE TWO CARDS (a program started again writes a stretch of its conversation once more, ids and all): the later one keeps the name
await leg('§3 a stretch the file holds twice', async () => withDoc(async () => {
  const say = (line, text = 'the lamp is lit') => ({ id: 's:m:msg_A', role: 'assistant', srcLine: line, ts: T0 + line, status: 'complete', content: [{ type: 'text', text }] }), run = (line) => callOf('A', { srcLine: line });
  const at = (list) => list.cards.map((c) => `${c.dataset.line} ${c.dataset.gapId === c.dataset.cardId ? c.dataset.cardId : 'TWO NAMES'}`);
  const JUMP = pageWith(4020, 4620, [lineCard(4300), say(4304), run(4308), lineCard(4320)]), DOWN = pageWith(4620, 5220, [say(4700), run(4704)]);
  /** a jump to the stretch's second place, a page down to its third, an edit of the call by its name, then a page up to its first */
  const walk = async (Of) => {
    const x = await teleport(Of, (url) => (/endLine=/.test(url) ? pageWith(3420, 4020, [say(3500), run(3504)]) : /follows=1/.test(url) ? DOWN : JUMP), ROAD);
    await x.v._loadLaterGap(); const n = x.v._editGapCard('s:t:toolu_A', { status: 'complete' }), done = x.list.cards.filter((c) => c._rawMsg.toolCallId && c._rawMsg.status === 'complete').map((c) => c.dataset.line).join();
    await x.v._loadEarlierGap(x.v._seekSentinel, null, { auto: false });
    return { cards: at(x.list), n, done, calls: x.list.cards.filter((c) => c.dataset.toolId).map((c) => c.dataset.line).join() };
  };
  const g = await walk(ChatView), HIGH = ['3500 s:m:msg_A@L3500', '3504 s:t:toolu_A@L3504'], REST = ['4300 s:u:L4300', '4304 s:m:msg_A@L4304', '4308 s:t:toolu_A@L4308', '4320 s:u:L4320', '4700 s:m:msg_A', '4704 s:t:toolu_A'];
  ok(J(g.cards) === J([...HIGH, ...REST]) && g.n === 1 && g.done === '4704', 'a jump, a page down and a page up meet one message and one call at three places of the file: each stands three times, no two of one name, the lowest under the name an edit comes by', g);
  const every = await walk(await seekWithout('calls-by-id', [["function onlyTheLater(el) { if (/@L\\d+$/.test(el.dataset.gapId || '')) delete el.dataset.toolId; }", 'function onlyTheLater() { }']]));
  ok(g.calls === '4704' && every.calls === '3504,4308,4704', 'what is still told of the call finds the lowest card alone by the call\'s id; RED (each keeps it): the first of three cards takes it', { calls: g.calls, red: every.calls });
  const up = await walk(await seekWithout('name-up', [['slabCardsToDraw(msgs, held, { lines })', 'slabCardsToDraw(msgs, held)']])), down = await walk(await seekWithout('name-down', [['if (above && isElsewhere(msg, gapLineOf(above, data.file))) nameByPlace(above);', '']]));   // stale-pins: kept — the red copy's own text
  ok(J(up.cards) === J(REST), 'RED (a page up by the name alone, as released): the first place is not drawn', up);
  ok(down.n === 2 && down.done === '4308,4704', 'RED (a page down that names nothing): two cards of one name, and an edit of the call changes both', down);
  // …and the range's newer copy of a card replaces that card, never another place's
  const swap = async (Of) => { const x = await teleport(Of, (url) => (/endLine=/.test(url) ? pageWith(3420, 4020, [say(3500, 'the lamp is out')], { cards: 'range' }) : JUMP), ROAD); await x.v._loadEarlierGap(x.v._seekSentinel, null, { auto: false }); return x.list.cards.filter((c) => c._rawMsg.role === 'assistant').map((c) => `${c.dataset.line} ${c._rawMsg.content[0].text}`); };
  const s = await swap(ChatView), r = await swap(await seekWithout('replace-by-name', [[', { lines: new Map([...drawnEls].map(([id, g]) => [id, gapLineOf(g, data.file)])) }', '']]));
  ok(J(s) === J(['3500 the lamp is out', '4304 the lamp is lit']) && J(r) === J(['3500 the lamp is out']), 'a page of the range that brings the name with other words from another line: both stand; RED (replaced by the name alone): the first one stands in the second one\'s place, whose words are gone', { s, r });
  // 主开发 r17530: …AND A CARD THAT GIVES ITS NAME UP SAYS NO MORE THAT THE HUB's LIST HOLDS IT, for the list has the other place: its record, the one it had (a menu open over it presses
  // with that), and its «Rewind to here»; and so a card drawn above under its own line's name
  const held = (line) => ({ ...say(line), inList: true }), answers = () => ({ jump: pageWith(4020, 4620, [lineCard(4300), held(4304), lineCard(4320)]), down: pageWith(4620, 5220, [held(4700)]), up: pageWith(3420, 4020, [held(3500)]) });
  const word = async (Of) => {
    const HELD = answers(), x = await teleport(Of, (url) => (/endLine=/.test(url) ? HELD.up : /follows=1/.test(url) ? HELD.down : HELD.jump), ROAD), mid = x.list.cards.find((c) => c.dataset.line === 4304), before = mid._rawMsg; let button = true;
    mid.querySelector = (sel) => (sel === ':scope > .chat-rewind-btn' ? { remove() { button = false; } } : null);
    await x.v._loadLaterGap(); await x.v._loadEarlierGap(x.v._seekSentinel, null, { auto: false });
    return `${x.list.cards.filter((c) => c._rawMsg.role === 'assistant').map((c) => `${c.dataset.line} ${c._rawMsg.inList}`).join(', ')}; the button ${button ? 'stays' : 'goes'}; the menu's record ${before.inList}`;
  };
  const TOLD = "if (el[k]) { el[k].inList = false; el[k].inRows = false; el[k] = { ...el[k], id }; }", wd = await word(ChatView), W0 = {
    record: await word(await seekWithout('word-kept', [[TOLD, 'if (el[k]) el[k] = { ...el[k], id };']])), menu: await word(await seekWithout('menu-kept', [[TOLD, 'if (el[k]) el[k] = { ...el[k], id, inList: false };']])),   // stale-pins: kept — the red copy's own text
    button: await word(await seekWithout('button-kept', [["  el.querySelector?.(':scope > .chat-rewind-btn')?.remove();\n", '']])),
  };
  ok(wd === "3500 false, 4304 false, 4700 true; the button goes; the menu's record false", 'three places of one message, each said to be in the hub\'s list: the lowest alone keeps the word, and the one that was drawn with it loses its button', wd);
  ok(W0.record.includes('4304 true') && W0.record.includes('record true') && W0.menu.includes('4304 false') && W0.menu.includes('record true') && W0.button.includes('the button stays'), 'REDS (its record keeps the word; the record of an open menu keeps it; the button stays): each would take the conversation back to the lower place', W0);
  const above = (draw) => draw([held(3500)], new Set(['s:m:msg_A']), { lines: new Map([['s:m:msg_A', 4304]]) }).map((m) => `${m.id} ${m.inList}`).join();
  const { slabCardsToDraw: keepsWord } = await import(pathToFileURL(MU.write(CAUSES_JS, anchored(read(CAUSES_JS), ', ...(msg.inList ? { inList: false } : {})', '', `the word of a card drawn above, in ${CAUSES_JS}`), 'above-word', { esm: true })).href);
  ok(above(slabCardsToDraw) === 's:m:msg_A@L3500 false' && above(keepsWord) === 's:m:msg_A@L3500 true', 'a card drawn above under its own line\'s name says so from the start; RED (the word carried over): it is taken for the list\'s card', [above(slabCardsToDraw), above(keepsWord)]);
  // …and the card put in the old one's place says the line of THIS page, beside this page's file: a file that moved has it at another line
  const moved = async (Of) => { const x = await teleport(Of, (url) => (/endLine=/.test(url) ? pageWith(3420, 4020, [say(3500, 'the lamp is out')], { cards: 'range', file: MAPS }) : JUMP), ROAD); for (const c of x.list.cards) c._lineFile = 'f:before'; await x.v._loadEarlierGap(x.v._seekSentinel, null, { auto: false }); return x.list.cards.filter((c) => c._rawMsg.role === 'assistant').map((c) => `${c.dataset.line} ${c._lineFile}`).join(); };
  const lm = await moved(ChatView), rlm = await moved(await seekWithout('old-line', [[' if (Number.isFinite(msg.srcLine)) el.dataset.line = msg.srcLine;   // this page\'s file, and the line there', '']]));
  ok(lm === `3500 ${MAPS}` && rlm === `3500 ${MAPS},4304 ${MAPS}`, 'a card replaced by a page of another file says that file and its line there; RED (the line kept): a line of the one file beside the name of the other, and the card is drawn a second time', { lm, rlm });
  // …and lines compare within ONE file alone: every card of a page says the file its line counts in, so the pages of one file keep its places apart; a card drawn from another
  // file (a history that moved while it was open: the road goes on by a record's id in the present one) goes by the name, so what was carried over is not drawn again
  const within = async (Of, before = null) => {
    const x = await teleport(Of, (url) => (/endLine=/.test(url) ? pageWith(3420, 4020, [say(3500)], { file: MAPS }) : /follows=1/.test(url) ? pageWith(4620, 5220, [say(4700)], { file: MAPS }) : pageWith(4020, 4620, [lineCard(4300), say(4304), lineCard(4320)], { file: MAPS })), ROAD);
    if (before) for (const c of x.list.cards) c._lineFile = before; else await x.v._loadLaterGap();
    await x.v._loadEarlierGap(x.v._seekSentinel, null, { auto: false });
    return { said: at(x.list).filter((c) => c.includes('msg_A')).join(', '), files: [...new Set(x.list.cards.map((c) => String(c._lineFile)))].join() };
  };
  const THREE = '3500 s:m:msg_A@L3500, 4304 s:m:msg_A@L4304, 4700 s:m:msg_A', one = await within(ChatView), other = await within(ChatView, 'f:before');
  const NOFILE = { jump: ['if (el) els.push(ofPage(el, data));', 'if (el) els.push(el);'], down: ['if (el) { this._messageList.appendChild(ofPage(el, data));', 'if (el) { this._messageList.appendChild(el);'] }, unsaid = {};
  for (const [road, edit] of Object.entries(NOFILE)) unsaid[road] = (await within(await seekWithout(`file-unsaid-${road}`, [edit]))).said;
  const any = await within(await seekWithout('any-file', [['el.dataset.line && (el._lineFile || null) === (file || null) ? ', 'el.dataset.line ? ']]), 'f:before');
  ok(one.said === THREE && one.files === MAPS && other.said === '4304 s:m:msg_A', 'pages that say which file their lines count in: a message stands at its three places of one file; one that is drawn from another file already is not drawn again', { one, other });
  ok(unsaid.jump !== THREE && unsaid.down !== THREE && any.said === '3500 s:m:msg_A@L3500, 4304 s:m:msg_A', 'REDS (a jump\'s cards, or a page down\'s, that say no file: a place is lost or two cards share a name; a line of another file read as this one\'s: the message is drawn once more)', { unsaid, any });
}));
// finds of the readers of that cure: a page that comes after its end of the pane was dropped, and a jump into the middle of one very long message
await leg('§3 a page that crosses a trim, a line inside a long message', async () => withDoc(async () => {
  const CARDS = [lineCard(4304), lineCard(4316), lineCard(4320), lineCard(4324)];
  const settle = async (busy) => { for (let i = 0; i < 50 && busy(); i++) await new Promise((r) => setImmediate(r)); };
  /** the newer page is on its way while the pane's end is dropped from line 4320; `at` = where the reader stands when it comes (600: at the end again). Then the
   *  lines below are asked by itself (`self`), or by the reader's next step */
  const crossed = async (Of, next, at = 40) => {
    let answer = null; const x = await teleport(Of, pageWith(4020, 4620, CARDS), ROAD);
    x.v._gapFetch = (url) => (/startLine=4320&/.test(url) ? new Promise((r) => setImmediate(() => r(pageWith(4320, 4620, CARDS.slice(2))))) : new Promise((r) => { answer = () => r(next); }));
    const going = x.v._loadLaterGap(); x.v._trimGapDom('bottom', 0, 2); x.list.scrollTop = at; answer(); await going;
    const cursor = x.v._gapCursorDown, self = !!x.v._gapDownLoading; await settle(() => x.v._gapDownLoading); if (cursor === 4320 && !self) await x.v._loadLaterGap();
    return { cursor, self, cards: names(x.list) };
  };
  /** the older page is on its way while the pane's beginning is dropped up to line 4320 */
  const crossedUp = async (Of, at = 500) => {
    let answer = null; const x = await teleport(Of, pageWith(4020, 4620, CARDS), { ...ROAD, _autoPagingBlocked: () => null }), s = x.v._seekSentinel; s.isConnected = true;
    x.v._gapFetch = (url) => (/endLine=4320&/.test(url) ? new Promise((r) => setImmediate(() => r(pageWith(4020, 4320, CARDS.slice(0, 2))))) : new Promise((r) => { answer = () => r(pageWith(3420, 4020, [lineCard(3500)])); }));
    const going = x.v._loadEarlierGap(s, null, { auto: false }); x.v._trimGapDom('top', 0, 2); x.list.scrollTop = at; answer(); await going;
    const cursor = s._gapCursor, self = !!s._gapLoading; await settle(() => s._gapLoading); if (cursor === 4320 && !self) await x.v._loadEarlierGap(s, null, { auto: false });
    return { cursor, self, cards: names(x.list) };
  };
  const PAGE = pageWith(4620, 5220, [lineCard(4700)]), BARE = pageWith(4620, 5220, []), all = (self) => J({ cursor: 4320, self, cards: '4304 4316 4320 4324' });
  const a = await crossed(ChatView, PAGE), b = await crossed(ChatView, BARE), c = await crossed(ChatView, PAGE, 600), u = await crossedUp(ChatView), w = await crossedUp(ChatView, 0);
  ok(J(a) === all(false) && J(b) === all(false) && J(u) === all(false), 'a page asked before that end of the pane was dropped, below or above, is not drawn beyond the cut: the dropped cards are read again, each once', { a, b, u });
  ok(J(c) === all(true) && J(w) === all(true), 'and a reader who stands at that end again when it comes is given them at once, with no step more', { c, w });
  const NOT = await seekWithout('unasked', [['        past = atEnd();\n', ''], ['late = this._messageList.scrollTop < 100;', '']]), rc = await crossed(NOT, PAGE, 600), rw = await crossedUp(NOT, 0);
  ok(J(rc) === all(false) && J(rw) === all(false), 'RED (dropped, and nothing asked): the reader who stands there is given nothing before the next step', { rc, rw });
  const R = await seekWithout('crossed', [['if (this._gapCursorDown !== asked) {', 'if (false) {'], ['if (markerEl._gapCursor !== asked) {', 'if (false) {']]), ra = await crossed(R, PAGE), rb = await crossed(R, BARE), ru = await crossedUp(R);
  ok(ra.cards === '4304 4316 4700' && ra.cursor === 5220 && rb.cursor === 5220 && !rb.cards.includes('4320') && ru.cards === '3500 4320 4324' && ru.cursor === 3420, 'RED (as released, and for a page with no card): the page goes beyond the cut and the cursor past it; the dropped cards are on no page any more', { ra, rb, ru });
  /** a message begun above the jump's page goes on far past the line: the hub leaves it to the older page, unless the page says it keeps it */
  const inside = async (Of) => { const x = await teleport(Of, (url) => (url.includes('&follows=1') ? pageWith(4020, 4620, CARDS) : pageWith(4500, 4620, [lineCard(4504)])), ROAD); return { asks: x.seen.asks.length, line: x.r && x.r.dataset.line, kept: x.kept, from: x.v._seekSentinel && x.v._seekSentinel._gapCursor }; };
  const i = await inside(ChatView), ri = await inside(await seekWithout('inside', [["keep = '&follows=1'; this._trace?.('teleport:inside', { line, from: r.data.fromLine }); continue;", '']]));
  ok(J(i) === J({ asks: 2, line: 4320, kept: false, from: 4020 }), 'a jump whose line lies in such a message asks once more, as a page that keeps it: the line\'s own card is the landing, and the older page ends above it', i);
  ok(ri.asks === 1 && ri.line === null && ri.kept === true, 'RED (not asked again): the page begins far past the line, and the press is answered with nothing', ri);
}));
// steps stand folded on a page read by line too (chat-view _updateRuns), so a page of 600 lines may be one line of a head
await leg('§3 a page that folds short', async () => withDoc(async () => {
  /** the list by its heights: a card 20 px, a run of folded steps 20 px whole (its head); it scrolls within them */
  class Folds extends List {
    get scrollHeight() { return this.cards.reduce((h, c, i) => h + (folded(c) && i && folded(this.cards[i - 1]) ? 0 : 20), 0); }
    set scrollHeight(v) { }
    get scrollTop() { return Math.max(0, Math.min(this.st || 0, this.scrollHeight - this.clientHeight)); }
    set scrollTop(v) { this.st = v; this.st = this.scrollTop; }
  }
  const folded = (c) => c.classList.contains('chat-run-collapsed');
  /** a view whose hub answers `pages(from, to)`, 600 lines an ask; the file ends at `total` */
  const view = (Of, pages, total = 90000, first = 4020) => {
    const x = viewOf(Of, { ...ROAD, _applyWheelCarry: Of.prototype._applyWheelCarry, _gapBounds: { totalLines: total }, _autoPagingBlocked: () => 'no-input',   // nobody has just turned the wheel: the jump, or the page before, is what asks
      _withViewportAnchor(fn) { const l = x.list, below = l.scrollHeight - l.scrollTop; fn(); l.scrollTop = l.scrollHeight - below; return true; },
      _updateRuns() { for (const c of x.list.cards) if (c._rawMsg && c._rawMsg.role === 'tool') c.classList.add('chat-run-collapsed'); },
      async _gapFetch(url) { const n = (k) => +(new RegExp(`${k}=(\\d+)&`).exec(url) || [])[1], to = n('endLine'), from = Number.isFinite(to) ? Math.max(0, to - 600) : x.seen.asks.length ? n('startLine') : first, end = Math.min(total, Number.isFinite(to) ? to : from + 600); x.seen.asks.push(Number.isFinite(to) ? 'up' : 'down'); (x.seen.counts || (x.seen.counts = [])).push(+/count=(\d+)/.exec(url)[1]); return pageWith(from, end, pages(from, end), { totalLines: total }); } });
    x.list = x.v._messageList = new Folds(x.list.cards); return x;
  };
  const steps = (from, to) => Array.from({ length: 10 }, (_, i) => callOf(`f${from + i * 50}`, { srcLine: from + i * 50, ts: T0 + from + i, status: 'complete' })).filter((m) => m.srcLine < to), texts = (from) => Array.from({ length: 40 }, (_, i) => lineCard(from + i * 4));
  const idle = async (x) => { for (let i = 0; i < 80; i++) await new Promise((r) => setImmediate(r)); clearTimeout(x.v._cvRestoreTimer); return { asks: x.seen.asks.slice(1).join(' '), cards: x.list.cards.length, high: x.list.scrollHeight }; };
  const lines = async (Of, total, line = 4320) => { const x = view(Of, steps, total, line - 300); await x.v._seekTeleport(line); await idle(x); const row = x.seen.counts.join(); x.seen.counts = []; if (total > line + 300) await x.v._loadLaterGap(); else await x.v._loadEarlierGap(x.v._seekSentinel, null, { auto: false }); return [row, x.seen.counts[0]]; };
  const jump = async (Of, pages, total) => { const x = view(Of, pages, total); await x.v._seekTeleport(4320); return idle(x); };
  const DOWN = (n) => Array(n).fill('down').join(' '), UP = (n) => Array(n).fill('up').join(' ');
  const text = (at) => (from) => (from === at ? texts(from) : steps(from, 1e9));
  const near = await jump(ChatView, text(5220)), none = await jump(ChatView, steps), last = await jump(ChatView, text(2820), 4620);
  ok(near.asks === DOWN(2) && near.high === 820, 'a jump among steps: its page is one line of a head, and the pages below it are asked by themselves till there is something to scroll', near);
  ok(none.asks === DOWN(7) && none.high === 20, 'steps and nothing else: eight pages, the jump\'s own among them, and no more', none);
  ok(last.asks === UP(2) && last.high === 820, 'a jump among the last steps of the file: nothing stands below, so the pages above it fill the pane', last);
  // 主开发 r17530 (5): how many lines a page of such a row asks for, and the first page after it, which a person asks for
  const less = [await lines(ChatView, 90000), await lines(ChatView, 9620, 9320)], much = [await lines(await seekWithout('long-pages', [['${this._foldedRow?.down ? 600 : 2000}', '${2000}'], ["${via === 'folded' ? 600 : 2000}", '${2000}']]), 90000)];
  ok(less[0][0] === Array(8).fill(600).join() && less[0][1] === 2000 && /^600(,600)+$/.test(less[1][0]) && less[1][1] === 2000 && much[0][0] === `600${',2000'.repeat(7)}`, 'the pages that are asked by themselves are as long as the jump\'s own, 600 lines, below it or above; the next one a person asks for is 2,000 again; RED: fourteen thousand lines for one press', { less, much });
  /** a reader at the top of a page of texts turns the wheel 120 px up; the page above is steps, the one above that holds texts */
  const wheel = async (Of) => {
    const x = view(Of, (from) => (from === 3420 ? steps(from, 1e9) : texts(from))); await x.v._seekTeleport(4320); await idle(x); x.seen.asks.length = 1;
    x.list.scrollTop = 0; const below = x.list.scrollHeight; Object.assign(x.v, { _wheelCarry: 120, _wheelCarryDir: 'up', _foldedRow: null });
    await x.v._loadEarlierGap(x.v._seekSentinel, null, { via: 'folded' }); const i = await idle(x);
    return { asks: i.asks, moved: x.list.scrollHeight - x.list.scrollTop - below, left: x.v._wheelCarry };
  };
  const w = await wheel(ChatView);
  ok(J(w) === J({ asks: UP(2), moved: 120, left: 0 }), 'a turn of the wheel above which steps stand folded: the next page is asked for the same turn, and the reader is moved by the 120 px turned, no more and no less', w);
  const R = await seekWithout('short', [["if (this._foldedShort?.('down', els)) this._maybeSeekLater();", ''], ["else if (this._noWayToScroll?.()) this._loadEarlierGap(marker, null, { via: 'folded' });", 'else { }'], ["more = markerEl._gapCursor > 0 && !!this._foldedShort?.('up', inserted, owed - rest - (gave || 0));", '']]);
  const rn = await jump(R, text(5220)), rl = await jump(R, text(2820), 4620), rw = await wheel(R);
  ok(rn.asks === '' && rn.high === 20 && rl.asks === '' && rl.high === 20, 'RED (nothing asked): the jump lands on one line of a head in an empty pane that cannot be scrolled', { rn, rl });
  ok(rw.asks === UP(1) && rw.moved === 20, 'RED: the wheel brings the head and stops there, 100 px short', rw);
  /** the eight are read; a scroll comes that nobody made (heights that fall back to estimates); then the wheel is turned */
  const after = async (Of) => { const x = view(Of, steps); await x.v._seekTeleport(4320); await idle(x); x.seen.asks.length = 1; x.v._maybeSeekLater(); const own = (await idle(x)).asks; x.seen.asks.length = 1; x.v._lastUserScrollAt = Date.now() + 1; x.v._maybeSeekLater(); return { own, turned: (await idle(x)).asks }; };
  const af = await after(ChatView), ra = await after(await seekWithout('own-scroll', [['if (this._foldedRow?.full && this._placeTouched?.(this._foldedRow.full) === false) return;', '']]));
  ok(J(af) === J({ own: '', turned: DOWN(8) }) && ra.own === DOWN(8), 'behind the eighth page a scroll that nobody made asks for nothing, and a turn of the wheel reads on; RED (whose scroll it is not asked): eight more for the same press', { af, ra });
  /** …and a wheel turned while the eighth is on its way: the scroll it makes once that page stands is theirs */
  const during = async (Of) => { const x = view(Of, steps), f = x.v._gapFetch, rest = async () => { do await new Promise((r) => setTimeout(r, 12)); while (Date.now() <= (x.v._lastUserScrollAt || 0) + 1); }; x.v._gapFetch = async (u) => { const r = await f.call(x.v, u); if (x.seen.asks.length === 8) { x.v._lastUserScrollAt = Date.now() + 1; await rest(); } return r; }; await x.v._seekTeleport(4320); await idle(x); await rest(); await rest(); await idle(x); const eight = x.seen.asks.length; x.v._maybeSeekLater(); await idle(x); return [eight, x.seen.asks.length]; };
  const du = await during(ChatView), rd = await during(await seekWithout('as-it-landed', [['row.full = row.at;', 'row.full = Date.now();']]));
  ok(J(du) === J([8, 16]) && J(rd) === J([8, 8]), 'a wheel turned while the eighth page is on its way reads on too; RED (only what comes behind its landing counts): it is not heard', { du, rd });
  const E = await seekWithout('row-no-end', [['row[dir] < 7 && ', '']]), re = await jump(E, steps, 12000);
  ok(re.asks.split(' ').filter((a) => a === 'down').length > 8, 'RED (no bound): a long stretch of steps is read to its end for one jump', re.asks.split(' ').length);
  // 主开发 r17530 (4): nothing folds while the search bar is open. It closes, the page's steps fold, and the pane is asked once more whether it scrolls
  const closes = async (Of, pages, total) => { const x = view(Of, pages, total), fold = x.v._updateRuns; x.v._updateRuns = () => { }; await x.v._seekTeleport(4320); const open = (await idle(x)).asks; (x.v._updateRuns = fold)(); x.v._fillFolded(); return { open, ...(await idle(x)) }; };
  const cn = await closes(ChatView, text(5220)), cl = await closes(ChatView, text(2820), 4620), cr = await closes(await seekWithout('bar-closed', [['if (!this._noWayToScroll()) return;\n', 'return;\n']]), text(5220));
  ok(J(cn) === J({ open: '', ...near }) && J(cl) === J({ open: '', ...last }) && cr.asks === '' && cr.high === 20, 'a hit found among steps, and the bar closed: the pages that fill the pane are asked then, below it, or above it at the file\'s end; RED (not asked): one line of a head, and nothing to scroll', { cn, cl, cr });
  ok(read(VIEW_JS).includes('new MutationObserver(() => { this._updateRuns(); this._keptHeight?.(); if (this._search._bar.classList.contains(\'hidden\')) this._fillFolded?.(); });'), 'wiring: the bar\'s own watcher asks it, behind the fold and as the bar closes: at no other change of the bar is a height read');
  // …a page below that reaches the file's end and folds too: what stands above fills the pane
  const over = await jump(ChatView, text(2820), 5000), stuck = await jump(await seekWithout('end-below', [["else if (ended && this._noWayToScroll?.()) this._loadEarlierGap(this._seekSentinel, null, { via: 'folded', quiet });", '']]), text(2820), 5000);
  ok(over.asks === 'down up up' && over.high === 820 && stuck.asks === 'down' && stuck.high === 20, 'steps down to the file\'s last line: the page below is read, then the two above it; RED (nothing asked at the end): one line of a head', { over, stuck });
  /** …and a reader at the bottom turns it 120 px down: the page below is steps, the one under that holds texts */
  const turn = async (Of) => {
    const x = view(Of, (from) => (from === 4620 ? steps(from, 1e9) : texts(from))); await x.v._seekTeleport(4320); await idle(x); x.seen.asks.length = 1;
    x.list.scrollTop = 1e9; const at = x.list.scrollTop; Object.assign(x.v, { _wheelCarry: 120, _wheelCarryDir: 'down', _foldedRow: null });
    await x.v._loadLaterGap(); const i = await idle(x); return { asks: i.asks, moved: x.list.scrollTop - at, left: x.v._wheelCarry };
  };
  const td = await turn(ChatView), tr = await turn(await seekWithout('debt-below', [["this._foldedShort?.('down', appended, owed - (gave || 0))", "this._foldedShort?.('down', appended)"]]));
  ok(J(td) === J({ asks: DOWN(2), moved: 120, left: 0 }) && tr.moved === 20, 'the same turn downward: 120 px, over two pages; RED (what is owed not said): it stops at the head, 100 px short', { td, tr });
}));
await leg('§3 a place among folded steps is its head\'s', async () => withDoc(async () => {
  // a card folded with its steps has no box: every place it says is 0. Whoever puts a card somewhere asks for where it stands (chat-view _standsAt): the head of its run
  const shut = (c) => c.classList.contains('chat-run-collapsed');
  class Box extends Card {
    get offsetParent() { return this.list && !shut(this) ? this.list : null; }
    get offsetTop() { return this.offsetParent ? 20 * this.list.cards.filter((c) => !shut(c)).indexOf(this) : 0; }
    getBoundingClientRect() { const top = this.offsetParent ? this.offsetTop - this.list.scrollTop : 0, height = this.offsetParent ? 20 : 0; return { top, bottom: top + height, height }; }
  }
  class Boxes extends List {
    get scrollHeight() { return 20 * this.cards.filter((c) => !shut(c)).length; }
    set scrollHeight(v) { }
    get scrollTop() { return Math.max(0, Math.min(this.st || 0, this.scrollHeight - 300)); }
    set scrollTop(v) { this.st = v; this.st = this.scrollTop; }
  }
  const box = (m) => new Box(m.toolCallId ? { toolId: m.toolCallId } : {}, { raw: m }), TEXTS = (from) => Array.from({ length: 20 }, (_, i) => lineCard(from + i * 4)), STEPS = (from) => Array.from({ length: 10 }, (_, i) => callOf(`p${from + i * 4}`, { srcLine: from + i * 4, ts: T0 + from + i * 4, status: 'complete' }));
  /** the page a jump to line 4320 brings; two steps or more stand folded under one head */
  const landed = async (Of, page) => {
    const x = viewOf(Of, { ...ROAD, _readerActedSince: () => false, _renderers: { renderUserMsg: box, renderToolMsg: box, addWrapToggles() { }, addOpenInEditorBtn() { } }, async _gapFetch(url) { return pageWith(...(/endLine=/.test(url) ? [3420, 4020, [...TEXTS(3420), ...STEPS(3900)]] : [4020, 4620, page])); } });
    x.list = x.v._messageList = new Boxes([]);
    x.v._updateRuns = () => {
      for (const r of x.v._runs || []) r.header.remove(); const members = x.list.cards.filter((c) => c._rawMsg?.role === 'tool'); x.v._runs = []; if (members.length < 2) return;
      for (const c of members) c.classList.add('chat-run-collapsed'); const header = new Box(); x.list.insertBefore(header, members[0]); x.v._runs.push({ open: false, members, header });
    };
    await x.v._seekTeleport(4320); clearTimeout(x.v._cvRestoreTimer); return { ...x, head: () => x.v._runs[0].header.getBoundingClientRect().top };
  };
  const wait = globalThis.setTimeout, AMONG = [...TEXTS(4020), ...STEPS(4300), ...TEXTS(4440)];
  const places = async (Of) => {
    const x = await landed(Of, AMONG), at = [x.head()], own = x.list.cards.find((c) => c.dataset.line === 4320); delete x.v._scrollElStable;
    globalThis.setTimeout = (f, ms, ...a) => (ms >= 180 ? 0 : wait(f, ms, ...a));   // the hold's twelve frames, without its later looks
    try { x.list.scrollTop = 0; x.v._scrollElStable(own); for (let i = 0; i < 20; i++) await new Promise((r) => wait(r, 1)); } finally { globalThis.setTimeout = wait; }
    at.push(x.head()); x.v._scrollToNearestTs(T0 + 4320); at.push(x.list.near === x.v._runs[0].header ? 'its head' : 'a card with no box');
    const y = await landed(Of, [callOf('own', { srcLine: 4020, ts: T0 + 4020, status: 'complete' }), ...TEXTS(4300)]), reads = y.list.cards[0]; y.list.scrollTop = 0; y.v._gapReaderCard = () => ({ el: reads, top: 0 }); await y.v._loadEarlierGap(y.v._seekSentinel, null, { auto: false });
    return [...at, shut(reads) ? y.head() : 'not folded'].join(' · ');
  };
  const g = await places(ChatView), r = await places(await seekWithout('no-head', [['(this._standsAt?.(target) || target).getBoundingClientRect()', 'target.getBoundingClientRect()'], ['(this._standsAt?.(el) || el).getBoundingClientRect()', 'el.getBoundingClientRect()'], ['(this._standsAt?.(best) || best).scrollIntoView', 'best.scrollIntoView'], ['at = this._standsAt?.(reader.el) || reader.el, top', 'at = reader.el, top']]));
  ok(g === '150 · 150 · its head · 0', 'a jump to a step that folds, its hold, a jump by time, and a reader whose step folds with the ones a page brings above it: the head stands in the middle, stays there, is what is scrolled to, and stands where they read', g);
  ok(r === '400 · 400 · a card with no box · 400', 'RED (the card itself asked): the pane runs up by half its height at every look, to its first card', r);
}));
await leg('§3 the sentence goes with its cards', async () => withDoc(async () => {
  const UNREAD = { takenBack: 'unread' }, page = pageWith(4020, 4620, [lineCard(4316), lineCard(4320), lineCard(4324)]);
  const run = async (Of) => {
    const go = async (next, then) => { const x = await teleport(Of, (url) => (/endLine=|startLine=4620&/.test(url) ? next : page), ROAD); await then(x); return names(x.list); };
    const up = (x) => x.v._loadEarlierGap(x.v._seekSentinel, null, { auto: false }), down = (x) => x.v._loadLaterGap();
    return {
      above: await go(pageWith(3420, 4020, [lineCard(4000), lineCard(4004)], UNREAD), async (x) => { await up(x); x.v._trimGapDom('top', 0, 4); }),
      below: await go(pageWith(4620, 5220, [lineCard(4700), lineCard(4704)], UNREAD), async (x) => { await down(x); x.v._trimGapDom('bottom', 0, 4); }),
      part: await go(pageWith(3420, 4020, [lineCard(4000), lineCard(4004)], UNREAD), async (x) => { await up(x); x.v._trimGapDom('top', 0, 5); }),
      held: await go(pageWith(3420, 4020, [lineCard(4316)], UNREAD), up), none: await go(pageWith(4620, 5220, [{ id: 's:s9', role: 'system', srcLine: 4700, content: [] }], UNREAD), down),
    };
  };
  const g = await run(ChatView), OWN = '4316 4320 4324';   // the jump's own page
  ok(g.above === OWN && g.below === OWN && g.part === `4004 said ${OWN}`, 'an older page and a newer one, not checked, dropped again by the trim: the sentence goes with the last of its cards, and stays while one stands', g);
  ok(g.held === OWN && g.none === OWN, 'an older page whose cards stand here already, and a newer one that draws no card: no sentence without cards', g);
  const R = await run(await seekWithout('sentence', [["if (last && last.dataset.noteOf === 'below') last.remove();", ''], ["for (; top < els.length && els[top].dataset.noteOf === 'above'; top++) els[top].remove();", ''], ["'above', !inserted.length && !replacedIds.size)", "'above')"], ["'below', !appended.length)", "'below')"]]));
  ok(R.above === `said ${OWN}` && R.below === `${OWN} said` && R.held === `said ${OWN}` && R.none === `${OWN} said`, 'RED (said without looking for its cards): it stands alone on each of the four', R);
}));
await leg('§3 a page of no new card, the hub\'s own cards not placed', async () => withDoc(async () => {
  // 主开发 r16333: nothing to doubt on such a page, and still what is missing is missing: said whenever the answer carries the word, on the way up and down; once
  // where the next page says it too; and the older cards go above it
  const LOST = { ownCards: 'unread' }, PAGE = pageWith(4020, 4620, [lineCard(4316), lineCard(4320), lineCard(4324)]), HELD = pageWith(3420, 4020, [lineCard(4316)], { ...LOST, takenBack: 'unread' });
  const NOCARD = pageWith(4620, 5220, [{ id: 's:s9', role: 'system', srcLine: 4700, content: [] }], LOST), BARE = pageWith(5220, 5820, [], LOST), END = pageWith(4620, 4620, [], LOST);
  const go = async (Of, pages, road) => {
    const left = [...pages], x = await teleport(Of, (url) => { const from = +(/startLine=(\d+)&/.exec(url) || [])[1]; return /endLine=/.test(url) || from >= 4620 ? left.shift() || pageWith(from, from, []) : PAGE; }, ROAD);
    for (let i = 0; left.length && i < 4; i++) { x.v._gapDownIdleUntil = 0; await (road === 'up' ? x.v._loadEarlierGap(x.v._seekSentinel, null, { auto: false }) : x.v._loadLaterGap()); for (let k = 0; k < 50 && x.v._gapDownLoading; k++) await new Promise((r) => setImmediate(r)); }   // past a page of no card the road asks on by itself (r16099)
    return { list: names(x.list), words: x.list.cards.filter((c) => c.dataset.rangeNote).map((c) => c.words) };
  };
  const older = pageWith(2820, 3420, [lineCard(3000), lineCard(3004)], LOST), whole = pageWith(2820, 3420, [lineCard(3000), lineCard(3004)]), newer = pageWith(5220, 5820, [lineCard(5300)], LOST);
  const g = { up: await go(ChatView, [HELD], 'up'), upTwice: await go(ChatView, [HELD, HELD], 'up'), upThen: await go(ChatView, [HELD, whole], 'up'), upBoth: await go(ChatView, [HELD, older], 'up'),
    down: await go(ChatView, [NOCARD], 'down'), downBare: await go(ChatView, [NOCARD, BARE], 'down'), downThen: await go(ChatView, [NOCARD, newer], 'down'), empty: await go(ChatView, [{ ...BARE, data: { ...BARE.data, fromLine: 4620, toLine: 5220 } }], 'down'), end: await go(ChatView, [END], 'down') };
  const OWN = '4316 4320 4324', lists = Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.list]));
  ok(J(lists) === J({ up: `said ${OWN}`, upTwice: `said ${OWN}`, upThen: `3000 3004 said ${OWN}`, upBoth: `3000 3004 said ${OWN}`, down: `${OWN} said`, downBare: `${OWN} said`, downThen: `${OWN} said 5300`, empty: `${OWN} said`, end: OWN }),
    'an older page whose cards stand here already, a newer one that draws no card, one of no card at all: the sentence stands at that page\'s edge, once beside the next page\'s, the older cards above it; the file\'s end has no page to speak of', lists);
  ok(Object.values(g).every((x) => x.words.every((w) => /^VibeSpace's own cards could not be placed/.test(w))), 'such a page doubts no card: of two words it says the one that speaks of what is missing', g.up.words);
  // …of two sentences the one that does not stand there yet is laid; and a page of no card at all is passed by, so its sentence stands above the cards of the next one
  const both = pageWith(2820, 3420, [lineCard(3000), lineCard(3004)], { ...LOST, takenBack: 'unread' }), below = pageWith(5220, 5820, [lineCard(5300)]), bare0 = pageWith(4620, 5220, [], LOST);
  const mix = await go(ChatView, [HELD, both], 'up'), passed = await go(ChatView, [bare0, below], 'down'), two = await go(ChatView, [bare0, BARE], 'down');
  ok(mix.list === `3000 3004 said said ${OWN}` && /^This page could not be checked/.test(mix.words[0]) && !/VibeSpace's own/.test(mix.words[0]) && /^VibeSpace's own/.test(mix.words[1]), 'a page of cards above such a page, both words in its answer: its own row says the one that does not stand beside it', mix);
  const mute = await go(await seekWithout('passed-silent', [["data?.toLine > this._gapCursorDown ? this._sayNotChecked?.(data, null, 'below', true) : null;", 'null;']]), [bare0, below], 'down');
  ok(passed.list === `${OWN} said 5300` && two.list === `${OWN} said` && mute.list === `${OWN} 5300`, 'a newer page of no card at all: its sentence stands where its lines are, above the next page\'s cards, once for two such pages; RED (passed by in silence): nothing says it', { passed, two, mute });
  // …but the file's last lines are asked again (r16182), so what was said of them goes with the next answer
  const last = pageWith(4620, 5220, [], { ...LOST, totalLines: 5220 }), filled = pageWith(4620, 5220, [lineCard(4700)], { totalLines: 5220 }), found = await go(ChatView, [last, filled], 'down'), late = await go(ChatView, [last, last], 'down');
  const LEFT = await seekWithout('said-stays', [['if (this._gapDownSaid) { this._gapDownSaid.remove(); this._gapDownSaid = null; }', '']]), stays = await go(LEFT, [last, filled], 'down');
  ok(found.list === `${OWN} 4700` && late.list === `${OWN} said` && stays.list === `${OWN} said 4700`, 'the file\'s last lines with no card: found at the next ask, the cards come and the sentence is gone; not found, it stands once; RED (left standing): it says of the cards below it that they are missing', { found, late, stays });
  const SILENT = await seekWithout('bare-silent', [['      if (!words) return null;\n      const row', '      if (!words || bare) return null;\n      const row']]), UNDER = await seekWithout('under', [['if (firstInserted || note || said) markerEl._gapAnchor = firstInserted || note || said;', 'if (firstInserted) markerEl._gapAnchor = firstInserted;']]);   // stale-pins: kept — the red copy's own text
  const s = [await go(SILENT, [HELD], 'up'), await go(SILENT, [NOCARD], 'down')].map((x) => x.list), u = (await go(UNDER, [HELD, whole], 'up')).list;
  ok(J(s) === J([OWN, OWN]) && u === `said 3000 3004 ${OWN}`, 'REDS: such a page left silent (as in the first form): cards are missing and nothing says it; the older cards laid under its sentence', { s, u });
  // …and the sentence of a page the hub drew by itself (its earlier part was still being read) is the topmost of such a page as well: the next page's cards go above it
  const LATE = pageWith(3420, 4020, [{ ...lineCard(4316), taskInfo: { type: 'agent', status: 'running' } }], { cards: 'late' }), above = await go(ChatView, [LATE, whole], 'up'), NOTED = await seekWithout('noted-under', [['if (firstInserted || note || said) markerEl._gapAnchor = firstInserted || note || said;', 'if (firstInserted || said) markerEl._gapAnchor = firstInserted || said;']]), beneath = await go(NOTED, [LATE, whole], 'up');   // stale-pins: kept — the red copy's own text
  ok(above.list === `3000 3004 said ${OWN}` && beneath.list === `said 3000 3004 ${OWN}`, 'a page drawn by itself, all its cards standing here already: the older ones go above its sentence too; RED (that sentence passed over): under it', { above, beneath });
}));
await leg('§3 a page drawn before the walk was home is put right while it stands', async () => withDoc(async () => {
  // 主开发 r18016 (2): the jump's page, then two older ones the hub drew by itself (`late`), each with a helper whose end lies farther down, so it «runs». The page asks the same lines again by itself (its waits are
  // told here, not waited for); the first comes right at once, the second only at its second ask. Where a jump took them from the screen nothing more is asked
  const helper = (n, status) => ({ ...lineCard(n), taskInfo: { type: 'agent', status } }), JUMP = pageWith(4020, 4620, [lineCard(4320)]);
  const put = async (Of, { jumped = false } = {}) => {
    const due = [], real = globalThis.setTimeout, asked = {}, page = (a, b, m, by) => pageWith(a, b, m, { cards: by });
    const x = await teleport(Of, (url) => {
      const end = (/endLine=(\d+)/.exec(url) || [])[1], n = asked[end] = (asked[end] || 0) + 1; if (!end) return JUMP;
      const home = n > (end === '4020' ? 1 : 2), st = home ? 'completed' : 'running', by = home ? 'range' : 'late';
      return end === '4020' ? page(3420, 4020, [helper(4000, st), lineCard(4004)], by) : page(2820, 3420, [helper(3000, st), lineCard(3004)], by);
    }, ROAD);
    globalThis.setTimeout = (fn, ms, ...a) => ([2000, 6000, 20000].includes(ms) ? due.push({ fn, ms }) : real(fn, ms, ...a));
    const at = () => `${names(x.list)} · ${x.list.cards.filter((c) => c._rawMsg && c._rawMsg.taskInfo).map((c) => c._rawMsg.taskInfo.status).join(' ')}`, seen = [];
    try {
      for (let i = 0; i < 2; i++) await x.v._loadEarlierGap(x.v._seekSentinel, null, { auto: false });
      seen.push(at()); if (jumped) x.v._gapJumps++;
      const n0 = x.seen.asks.length;
      for (let k = 0; due.length && k < 8; k++) { const d = due.shift(); await d.fn(); seen.push(`${d.ms} ${at()}`); }
      return { seen, asks: x.seen.asks.length - n0 };
    } finally { globalThis.setTimeout = real; }
  };
  const g = await put(ChatView), away = await put(ChatView, { jumped: true });
  ok(J(g) === J({ seen: ['3000 3004 4000 4004 said 4320 · running running', '2000 3000 3004 4000 4004 said 4320 · running completed', '2000 3000 3004 4000 4004 said 4320 · running completed', '6000 3000 3004 4000 4004 4320 · completed completed'], asks: 3 }),
    'two older pages drawn before the walk was home: one sentence for both; each is asked again by itself and its helper drawn as the whole conversation has it, where it stands; the sentence goes with the last of them', g);
  ok(away.asks === 0 && away.seen.length === 3, 'a jump in between: nothing is asked for cards that stand no more', away);
  const LEFT = await put(await seekWithout('not-put-right', [['      this._putRight?.(q, data);\n      // Next (older) slab', '      // Next (older) slab']])), EARLY = await put(await seekWithout('said-with-the-first', [['if (!waits.size && !this._disposed) for', 'if (!this._disposed) for']]));   // stale-pins: kept — the red copies' own text
  ok(J(LEFT) === J({ seen: ['3000 3004 4000 4004 said 4320 · running running'], asks: 0 }) && EARLY.seen[1] === '2000 3000 3004 4000 4004 4320 · running completed', 'REDS: never asked again: both helpers run for good; the sentence taken away with the first: the second runs and nothing says it may be over', { LEFT, EARLY: EARLY.seen });
  // AN ANSWER OF THE WALK COVERS A PART OF THE PAGE (it holds so many bytes and no more, and a page of big records has more): what it covers is put right, the lines of the helpers left over are asked at
  // once, from the lowest of them up, and the sentence stands till the last of them is right. The stand-in's answer covers 120 lines (`covers`), and after `spent` asks none comes any more
  const part = async (Of, { lines = [3430, 3600, 4000], covers = 120, spent = Infinity } = {}) => {
    const due = [], real = globalThis.setTimeout, seen = [], at = () => `${x.list.cards.filter((c) => c._rawMsg && c._rawMsg.taskInfo).map((c) => c._rawMsg.taskInfo.status).join(' ')}${/said/.test(names(x.list)) ? ' · said' : ''}`;
    let x = null, first = true; x = await teleport(Of, (url) => {
      const end = Number((/endLine=(\d+)/.exec(url) || [])[1]), count = Number((/[?&]count=(\d+)/.exec(url) || [])[1]); if (!end) return JUMP;
      if (first) { first = false; return pageWith(3420, 4020, [...lines.map((n) => helper(n, 'running')), lineCard(4004)], { cards: 'late' }); }
      seen.push(`${end} ${count} · ${at()}`); if (seen.length > spent) return { ok: false }; const from = Math.max(0, end - Math.min(count, covers));
      return pageWith(from, end, lines.filter((n) => n >= from && n < end).map((n) => helper(n, 'completed')), { cards: 'range' });
    }, ROAD);
    globalThis.setTimeout = (fn, ms, ...a) => ([2000, 6000, 20000].includes(ms) ? due.push({ fn, ms }) : real(fn, ms, ...a));
    try { await x.v._loadEarlierGap(x.v._seekSentinel, null, { auto: false }); for (let k = 0; due.length && k < 8; k++) await due.shift().fn(); return [...seen, at()]; } finally { globalThis.setTimeout = real; }
  };
  const inParts = await part(ChatView), ONCE_OVER = await part(await seekWithout('put-right-by-a-part', [['now ? [...ids].filter(([, line]) => !(line < now.fromLine || line >= now.toLine)).map(([id]) => id) : []', 'now ? [...ids.keys()] : []']]));   // stale-pins: kept — the red copy's own text
  ok(J(inParts) === J(['4020 2000 · running running running · said', '3601 181 · running running completed · said', '3431 11 · running completed completed · said', 'completed completed completed']) && J(ONCE_OVER) === J(['4020 2000 · running running running · said', 'running running completed']),
    'a page of big records, put right in parts: three asks one behind another, each for the lines left over, and the sentence goes with the last; RED (the first answer taken for the whole page): two helpers run for good and nothing says so', { inParts, ONCE_OVER });
  // 主开发 r18081: …AND NONE OF THE RUNNING CARDS MAY STAND IN THE FIRST PART. That answer is the walk's all the same: the lines that end at the lowest card left are asked at once; only an answer that is not the walk's is waited for
  const ABOVE = ['4020 2000 · running · said', '3431 11 · running · said', 'completed'], above = await part(ChatView, { lines: [3430] }), WAITED = await part(await seekWithout('part-without-a-card-waited-for', [['          if (!now) { this._putRight(ask', '          if (!covered.size) { this._putRight(ask']]), { lines: [3430] });   // stale-pins: kept — the red copy's own text
  ok(J(above) === J(ABOVE) && J(WAITED) === J(['4020 2000 · running · said', '4020 2000 · running · said', '4020 2000 · running · said', 'running · said']),
    'the one helper stands above the lines the first answer covers: two asks, the helper ended, the sentence gone; RED (such an answer taken for none): the same lines asked three times, and it runs for good', { above, WAITED });
  const same = await part(ChatView, { lines: [3430], covers: 0, spent: 6 }), ROUND = await part(await seekWithout('same-lines-again', [['          if (p.toString() === ask) return;', '']]), { lines: [3430], covers: 0, spent: 6 });   // stale-pins: kept — the red copy's own text
  ok(J(same) === J(['4020 2000 · running · said', '3431 11 · running · said', 'running · said']) && ROUND.length > 7, `an answer that says nothing of the lines it was asked for: those lines are not asked a second time, the sentence stays; RED: ${ROUND.length - 1} asks, as long as answers come`, { same, ROUND });
  // A PAGE IS GIVEN UP when its third answer is not the walk's either: nothing more is asked, and the sentence stands as long as its cards stand so. Taken off by a trim, or read again since as the walk draws them (its
  // helper may run in truth), they hold it no longer: it goes with the other page's last helper
  const two = async (Of, { trim = false, again = false } = {}) => {
    const due = [], real = globalThis.setTimeout, asks = [], running = (a, b, n, by, st) => pageWith(a, b, [helper(n, st), lineCard(n + 4)], { cards: by }); let last = false;
    const x = await teleport(Of, (url) => {
      const end = Number((/endLine=(\d+)/.exec(url) || [])[1]); if (!end) return JUMP; asks.push(end);
      return end === 4020 ? running(3420, 4020, 4000, last ? 'range' : 'late', last ? 'completed' : 'running') : running(2820, end, 3000, end === 3420 ? 'late' : 'range', 'running');
    }, ROAD), up = () => x.v._loadEarlierGap(x.v._seekSentinel, null, { auto: false }), at = () => `${names(x.list)} · ${x.list.cards.filter((c) => c._rawMsg && c._rawMsg.taskInfo).map((c) => c._rawMsg.taskInfo.status).join(' ')}`;
    globalThis.setTimeout = (fn, ms, ...a) => ([2000, 6000, 20000].includes(ms) ? due.push({ fn, ms }) : real(fn, ms, ...a));
    try {
      await up(); await up(); for (let k = 0; k < 8 && due.length && due[0].ms < 20000; k++) await due.shift().fn();
      if (due.length === 2) await due.pop().fn();   // the upper page's third, home before the lower one's
      if (trim) x.v._trimGapDom('top', 0, 4); if (again) await up();
      last = true; if (due.length) await due.shift().fn(); return { asks: asks.join(' '), at: at(), left: due.length };
    } finally { globalThis.setTimeout = real; }
  };
  const G = '4020 3420 4020 3420 4020 3420 3420', given = await two(ChatView), cut = await two(ChatView, { trim: true }), anew = await two(ChatView, { trim: true, again: true });
  ok(J(given) === J({ asks: `${G} 4020`, at: '3000 3004 4000 4004 said 4320 · running completed', left: 0 }), 'the third answer not the walk\'s either: that page is asked for no more, and the sentence stays for it when the other one is right', given);
  ok(J(cut) === J({ asks: `${G} 4020`, at: '4000 4004 4320 · completed', left: 0 }) && J(anew) === J({ asks: `${G} 4000 4020`, at: '3000 3004 4000 4004 4320 · running completed', left: 0 }), 'such a page trimmed off the screen, and read again as the walk draws it: it holds the sentence of the other no longer', { cut, anew });
  const HELD = await two(await seekWithout('trimmed-page-holds', [['for (const w of [...waits]) if (!w.standing().length) waits.delete(w); ', '']]), { trim: true }), KEPT = await two(await seekWithout('page-read-again-holds', [["ids.has(g.dataset.gapId) && g._drawnBy !== 'range' && ", 'ids.has(g.dataset.gapId) && ']]), { trim: true, again: true });   // stale-pins: kept — the red copies' own text
  ok(HELD.at === '4000 4004 said 4320 · completed' && KEPT.at === '3000 3004 4000 4004 said 4320 · running completed', 'REDS: the sentence stands over cards that are right, for good', { HELD, KEPT });
  // THE WAITS END WITH THE WINDOW: up to 28 s of them held a closed view, its page and its messages
  {
    const due = [], gone = [], real = globalThis.setTimeout, clear = globalThis.clearTimeout, late = pageWith(3420, 4020, [helper(4000, 'running')], { cards: 'late' }), x = await teleport(ChatView, (url) => (/endLine=/.test(url) ? late : JUMP), ROAD);
    let shut = false; const y = await teleport(ChatView, (url) => { if (shut) y.v._disposed = true; return /endLine=/.test(url) ? late : JUMP; }, ROAD);
    globalThis.setTimeout = (fn, ms, ...a) => { if (![2000, 6000, 20000].includes(ms)) return real(fn, ms, ...a); const d = { fn, ms }; due.push(d); return d; }; globalThis.clearTimeout = (t) => (due.includes(t) ? gone.push(t.ms) : clear(t));
    let n = -1; try { await x.v._loadEarlierGap(x.v._seekSentinel, null, { auto: false }); x.v._endLateWaits(); x.v._disposed = true; const n0 = x.seen.asks.length; await due[0].fn(); n = x.seen.asks.length - n0;
      await y.v._loadEarlierGap(y.v._seekSentinel, null, { auto: false }); shut = true; await due[1].fn(); } finally { globalThis.setTimeout = real; globalThis.clearTimeout = clear; }
    const V = read('src/lib/chat-view.js'), at = V.indexOf('\n  dispose() {'), ends = V.slice(at, V.indexOf('\n  }\n', at)).includes('    this._endLateWaits?.();');
    ok(due.length === 2 && J(gone) === '[2000]' && !x.v._lateWaits && n === 0 && ends, 'the window closes: the wait is taken back, one that fires in that moment asks nothing, an ask on its way then is followed by none, and the view\'s own end calls it', { due: due.map((d) => d.ms), gone, n, ends });
  }
}));
await leg('§3 a page says who drew the one it joins', async () => withDoc(async () => {
  // 主开发 r18016, rule (a): what completes a card over the edge of two pages is drawn by one of them, so each ask by lines says who drew the page it joins: the walk of the whole conversation, or the hub by itself; where that page
  // is of a hub that says neither, and at the window's own list, nothing is said. A page of no new card counts as the page it is, and a card drawn anew keeps the word
  const JUMP = (by) => pageWith(4020, 4620, [lineCard(4316), lineCard(4320)], by ? { cards: by } : {}), said = (urls) => urls.map((u) => (/[?&]meets=(\w+)/.exec(u) || [0, 'none'])[1]).join(' ');
  const asks = async (Of, first, up) => {
    const x = await teleport(Of, (url) => (/endLine=4020&/.test(url) ? pageWith(3420, 4020, up === 'bare' ? [lineCard(4316)] : up === 'empty' ? [] : [lineCard(4000)], { cards: up === 'bare' ? 'lane' : up === 'empty' ? 'over-budget' : up }) : /endLine=/.test(url) ? pageWith(2820, 3420, [lineCard(3000)], { cards: 'range' }) : /startLine=4620&/.test(url) ? pageWith(4620, 5220, [lineCard(4700)], { cards: 'lane' }) : /startLine=/.test(url) && x0.n++ ? pageWith(5220, 5820, [lineCard(5300)], { cards: 'range' }) : JUMP(first)), ROAD);
    const n = x.seen.asks.length, more = (d) => (d === 'up' ? x.v._loadEarlierGap(x.v._seekSentinel, null, { auto: false }) : x.v._loadLaterGap());
    await more('up'); const top = x.list.cards.find((c) => c.dataset.gapId === 's:u:L4000'); if (top) x.v._seekSentinel._gapAnchor = x.v._redrawGapCard(top) || top; await more('up'); const ups = said(x.seen.asks.slice(n)), m = x.seen.asks.length;
    for (let i = 0; i < 2; i++) { x.v._gapDownIdleUntil = 0; await more('down'); } return `${said(x.seen.asks.slice(0, n))} · ${ups} · ${said(x.seen.asks.slice(m))}`;
  }, x0 = { n: 0 };
  const run = async (Of, ...a) => { x0.n = 0; return asks(Of, ...a); };
  const g = [await run(ChatView, 'range', 'lane'), await run(ChatView, 'late', 'range'), await run(ChatView, 'range', 'bare'), await run(ChatView, null, 'range'), await run(ChatView, 'range', 'empty')];
  ok(J(g) === J(['none · range hub · range hub', 'none · hub range · hub hub', 'none · range hub · range hub', 'none · none range · none hub', 'none · range hub · range hub']), 'a jump\'s own ask names no page; the older and the newer pages behind it name the one they join, a page of no new card, one that left neither card nor sentence (主开发 r18081) and a card drawn anew among them', g);
  const R = await run(await seekWithout('meets-unsaid', [["const meetsQ = (el) => (el && el._drawnBy ? `&meets=${el._drawnBy}` : '');", "const meetsQ = () => '';"]]), 'range', 'lane'), B = await run(await seekWithout('bare-unnamed', [['      if (!firstInserted && (note || said)) (note || said)._drawnBy = drawnBy(data);\n', '']]), 'range', 'bare'), S = await run(await viewWithout('redrawn-unnamed', [[' if (oldEl._drawnBy) newEl._drawnBy = oldEl._drawnBy;', '']]), 'range', 'lane');   // stale-pins: kept — the red copies' own text
  const E = await run(await seekWithout('empty-unnamed', [['markerEl._gapBare = firstInserted || note || said ? null : { _drawnBy: drawnBy(data) };', 'markerEl._gapBare = null;']]), 'range', 'empty');   // stale-pins: kept — the red copy's own text
  ok(R === 'none · none none · none none' && B === 'none · range none · range hub' && S === 'none · range none · range hub' && E === 'none · range range · range hub', 'REDS: the word never said; a page of no new card, and a card drawn anew, that name nobody; a page that left nothing, and the card of the page below it is asked', { R, B, S, E });
}));
await leg('§3 what changes while a page is on its way', async () => {
  // the hub answers with its cards as they stand; the edit made after that comes by the socket BEFORE the page is drawn
  const Q = { requestId: 'r1', toolName: 'Bash', resolved: null }, SENT = { id: 's:h:1', uuid: 'uuid-sent', role: 'user', srcLine: 4312, ts: T0, content: [] };
  const QUIET = { ...ROAD, _markRewoundEl() { }, _syncReviewAvailability() { }, _updateRuns() { } };
  /** `inWindow`: the call A stands in the live window too when the jump is asked (its page reaches 300 lines below the target) */
  const cross = async (Of, { inWindow = false } = {}) => {
    let answer = null; const f0 = globalThis.fetch, x = viewOf(Of, { ...QUIET, ...(inWindow ? { _messages: [{ id: 's:u:9' }, callOf('A', { permission: Q })] } : {}) });
    delete x.v._gapFetch;   // the view's own door
    globalThis.fetch = (url) => { x.seen.asks.push(url); return new Promise((r) => { answer = () => r({ ok: true, json: async () => JSON.parse(J(pageWith(4020, 4620, [SENT, lineCard(4316), callOf('A', { permission: Q }), callOf('B', { permission: Q }), lineCard(4320)]).data)) }); }); };
    try {
      const going = x.v._seekTeleport(4320); await tick();
      x.v._onEditMessage('s:t:toolu_A', { permission: { ...Q, resolved: 'allowed' } });
      x.v._onEditMessage('s:t:toolu_A', { status: 'complete' });
      x.v._applyRewound({ ids: ['s:u:L4316'], kind: 'rollback' });
      x.v._onLinesOp({ rekeys: [{ from: 's:h:1', to: 's:u:uuid-sent' }] });
      answer(); await going; await tick(5);
    } finally { globalThis.fetch = f0; clearTimeout(x.v._cvRestoreTimer); }
    const of = (id) => (x.list.cards.find((c) => c.dataset.gapId === id) || {})._rawMsg || {};
    return { a: [of('s:t:toolu_A').permission && of('s:t:toolu_A').permission.resolved, of('s:t:toolu_A').status], b: of('s:t:toolu_B').permission && of('s:t:toolu_B').permission.resolved, back: of('s:u:L4316').rewound || null, sent: x.list.cards.map((c) => c.dataset.gapId).filter((id) => /s:h:1|uuid-sent/.test(id)).join(), n: x.list.cards.length, left: x.v._gapOut ? x.v._gapOut.size : 0 };
  };
  const g = await cross(ChatView), R = await viewWithout('unlaid', [['finally { layEdits?.(); }', 'finally { }']]), r = await cross(R);
  ok(J(g.a) === J(['allowed', 'complete']) && g.b === null && g.back === 'rollback' && g.sent === 's:u:uuid-sent' && g.n === 5 && g.left === 0,
    'the question answered in another window and run, a message taken back, a card re-keyed, all while a jump\'s page is on its way: the page drawn after them shows each as it is now; the question nobody answered stays open', g);
  ok(J(r.a) === J([null, 'pending']) && r.back === null && r.sent === 's:h:1', 'RED (nothing kept): the page shows a question that is over, its buttons live, and no edit comes again', r);
  // 主开发 r16007: THE CALL STANDS IN THE LIVE WINDOW when the jump is asked: its edit is laid there, and the page on its way must hear it too
  const W = await viewWithout('window-only', [['    for (const met of this._gapOut || []) met(id, fields);', '    if (!this._messages.some((m) => m.id === id)) for (const met of this._gapOut || []) met(id, fields);']]);   // stale-pins: kept — the red copy's own text
  const w = await cross(ChatView, { inWindow: true }), wr = await cross(W, { inWindow: true }), wo = await cross(W);
  ok(J(w.a) === J(['allowed', 'complete']) && w.b === null && w.back === 'rollback' && w.n === 5 && w.left === 0, 'the same with the call in the live window when the jump is asked: the page shows its question answered', w);
  ok(J(wr.a) === J([null, 'pending']) && J(wo.a) === J(['allowed', 'complete']), 'RED (a page on its way told only of the cards the window does not hold): a settled question with live Allow and Deny, though the window had it right', { wr, wo });
  // every edit is told once, whichever way it goes, and the laying of one page's edits tells no other page
  const told = [], y = viewOf(ChatView, QUIET); y.v._gapOut = new Set([(id) => told.push(id)]);
  y.v._onEditMessage('s:u:7', { delivery: 'read' }); y.v._onEditMessage('s:u:elsewhere', { delivery: 'read' }); y.v._editGapCard('s:u:laid', { delivery: 'read' });
  ok(told.join() === 's:u:7,s:u:elsewhere', 'a page on its way is told each edit once, of a card in the window or not; laying another page\'s edits tells it nothing', told);
  // THE TWO OTHER ROADS lay them after their draw as the jump does
  const road = async (Of, which, edit = { permission: { ...Q, resolved: 'allowed' } }, card = {}) => withDoc(async () => {
    const x = await teleport(Of, pageWith(4020, 4620, [lineCard(4316), lineCard(4320), lineCard(4324)]), QUIET), f0 = globalThis.fetch; let answer = null;
    delete x.v._gapFetch;   // the view's own door
    const page = which === 'older' ? pageWith(3420, 4020, [lineCard(4000), callOf('A', { permission: Q, ...card })]) : pageWith(4620, 5220, [lineCard(4700), callOf('A', { permission: Q, ...card })]);
    globalThis.fetch = () => new Promise((r) => { answer = () => r({ ok: true, json: async () => JSON.parse(J(page.data)) }); });
    try {
      const going = which === 'older' ? x.v._loadEarlierGap(x.v._seekSentinel, null, { auto: false }) : x.v._loadLaterGap();
      for (let i = 0; !answer && i < 50; i++) await tick();
      for (const e of [].concat(edit)) x.v._onEditMessage('s:t:toolu_A', e);
      answer(); await going; await tick(20);
    } finally { globalThis.fetch = f0; }
    const m = (x.list.cards.find((c) => c.dataset.gapId === 's:t:toolu_A') || {})._rawMsg;
    return m ? (m.permission.resolved || 'open') : 'not drawn';
  });
  const LATER = await seekWithout('drawn-later', [["      if (!this._askStill(rec)) { this._trace?.('gapDown:stale', {}); return; }", "      await new Promise((r) => setTimeout(r, 5)); if (!this._askStill(rec)) { this._trace?.('gapDown:stale', {}); return; }"],
    ["      if ((markerEl._gapEpoch || 0) !== epoch) {", "      await new Promise((r) => setTimeout(r, 5)); if ((markerEl._gapEpoch || 0) !== epoch) {"]]);
  const both = [await road(ChatView, 'older'), await road(ChatView, 'newer')], lost = [await road(LATER, 'older'), await road(LATER, 'newer')];
  ok(both.join() === 'allowed,allowed', 'an older page and a newer one: a question answered while the page is on its way is drawn answered', both);
  ok(lost.join() === 'open,open', 'RED (a wait between the answer and the draw): the edits are laid before the cards stand, and are lost', lost);
  // 主开发 r16001: a card an older page drew MOVED ON to the end of the list (a file written again): the hub says so before the list's card is born
  const movedOf = (aside) => withDoc(async () => {
    const x = await teleport(ChatView, pageWith(4020, 4620, [lineCard(4316), callOf('A', { permission: Q, aside }), lineCard(4324)]), QUIET); let anchored = 0;
    x.v._withViewportAnchor = (fn) => { anchored++; fn(); return true; }; x.v._pinned = false;
    x.v._onEditMessage('s:t:toolu_A', { movedOn: true });
    return { left: x.list.cards.map((c) => c.dataset.gapId), anchored };
  });
  const moved = await movedOf('pages'), stays = await movedOf('list');
  ok(moved.left.join() === 's:u:L4316,s:u:L4324' && moved.anchored === 1, 'a card that moved on leaves the older page alone, the reader held where they are', moved);
  const onWay = [await road(ChatView, 'older', { movedOn: true }, { aside: 'pages' }), await road(ChatView, 'newer', { movedOn: true }, { aside: 'pages' })];
  ok(onWay.join() === 'not drawn,not drawn', '…and the page that brings it from before it moved', onWay);
  // the page answered AFTER the card was born in the list brings the list's own: it stays
  const born = [await road(ChatView, 'older', { movedOn: true }, { aside: 'list' }), await road(ChatView, 'newer', { movedOn: true }, { aside: 'list' })];
  ok(stays.left.join() === 's:u:L4316,s:t:toolu_A,s:u:L4324' && born.join() === 'open,open', '…while the list\'s own card on a page stays: it is where the card moved to', { stays, born });
  // …and what it said after the move is of that copy: kept in one with the move while the page was on its way
  const since = [await road(ChatView, 'older', { movedOn: true, permission: { ...Q, resolved: 'allowed' } }, { aside: 'list' }), await road(ChatView, 'older', { movedOn: true, permission: { ...Q, resolved: 'allowed' } }, { aside: 'pages' })];
  ok(since.join() === 'allowed,not drawn', 'an edit that followed the move reaches the list\'s own card on the page, and draws no copy that went', since);
  const before = await road(ChatView, 'older', [{ permission: { ...Q, resolved: 'denied' } }, { movedOn: true }], { aside: 'list' });
  ok(before === 'open', 'an edit from before the move is of the copy that went: the list\'s newer card on the page keeps its own', before);
  // two pages read downward that meet beside a card of no record both bring it: drawn once. An agent may use one call's id twice: both are drawn
  const meet = async (Of) => withDoc(async () => {
    const own = { id: 's:n:7', role: 'user', ts: T0, content: [], aside: 'list' }, x = await teleport(Of, pageWith(4020, 4620, [lineCard(4320), callOf('A', { status: 'complete' }), own]), QUIET);
    x.v._gapFetch = async () => pageWith(4620, 5220, [own, lineCard(4700), callOf('A', { status: 'complete' })]);
    await x.v._loadLaterGap(); return names(x.list);
  });
  const TWICE = await seekWithout('repeats', [['if (msg.aside && held.has(String(msg.id))) continue;', '']]), m1 = await meet(ChatView), m2 = await meet(TWICE), times = (s, id) => s.split(' ').filter((n) => n === id).length;
  ok(times(m1, '7') === 1 && times(m1, 'A') === 2 && times(m2, '7') === 2, 'two pages that meet beside a card of no record: it is drawn once, and a call\'s id used twice is two cards; RED (repeats drawn): twice', { m1, m2 });
});
await leg('§3 a search hit that names no card', async () => {
  const hit = async (Of) => { const x = viewOf(Of), r = await x.v.jumpToFileMatch({ line: 4320, ts: T0 - 5000000 }); clearTimeout(x.v._jumpGuardTimer); return { r: r && r.dataset.msgId, landed: x.seen.landed.map((c) => c.dataset.msgId) }; };
  const g = await hit(ChatView), R = await seekWithout('hit', [['if (asked && this._jumpMiss && !match.id && !this._atShowsWhole?.()) return null;', '']]), r = await hit(R);
  ok(g.r === null && g.landed.length === 0 && r.r === 's:u:7', 'its page failed: nothing is landed on; RED (the failure not read): the drawn card nearest in time is', { g, r });
});

// ── §4 ──
console.log('\n§4 so does a jump by index, and the way back to the newest');
/** jumpToIndex / jumpToBottom up to the moment the pane is replaced (the rebuild after it is not this suite's): `wiped` = it got there */
const byIndex = async (Of, run, cards, { total = 300, over = {} } = {}) => {
  const x = viewOf(Of, { _total: 300, _fetches: 0, _releaseTailHold() { x.released = true; }, _resetGapAfterJump() { throw new Error('the pane is replaced'); },
    async _fetchMessages(at) { this._fetches++; this._total = total; return { messages: cards, at }; }, async _fetchMessagePage(at) { this._fetches++; return { messages: cards, at }; }, ...over });
  const before = x.list.ids; let r, wiped = false;
  try { r = await run(x.v); } catch (e) { if (e.message !== 'the pane is replaced') throw e; wiped = true; }
  return { ...x, r, wiped, kept: !wiped && x.list.ids === before };
};
const fifty = Array.from({ length: 50 }, (_, i) => ({ id: `s:u:${180 + i}` }));
await leg('§4 the index', async () => {
  const none = await byIndex(ChatView, (v) => v.jumpToIndex(200), [], { total: 30 });
  ok(none.kept && none.r === false && none.seen.said.length === 1 && none.seen.said[0].includes(SAID.part) && none.v._total === 300, 'an empty answer (the hub\'s list is shorter now): the pane keeps its cards and its count, and says it', { r: none.r, said: none.seen.said, total: none.v._total });
  const short = await byIndex(ChatView, (v) => v.jumpToIndex(200), fifty.slice(0, 12));
  ok(short.kept && short.r === false && short.seen.said.length === 1, 'an answer that ends before the asked card: the same', { r: short.r, said: short.seen.said });
  const gone = await byIndex(ChatView, (v) => v.jumpToIndex(200, { id: 's:u:elsewhere' }), fifty), there = await byIndex(ChatView, (v) => v.jumpToIndex(200, { id: 's:u:183' }), fifty);
  ok(gone.kept && gone.r === null && gone.seen.said.length === 0 && there.wiped, 'asked for a card by its id: a page without it changes nothing and says nothing (null: its caller has another road), a page with it at another place lands', { gone: gone.r, said: gone.seen.said, there: there.wiped });
  const nan = await byIndex(ChatView, (v) => v.jumpToIndex(undefined), fifty), good = await byIndex(ChatView, (v) => v.jumpToIndex(200), fifty);
  ok(nan.kept && nan.r === false && nan.v._fetches === 0 && nan.seen.said.length === 1 && good.wiped, 'an index that is no number asks nothing and is said; a page that holds the card replaces the pane', { nan: [nan.r, nan.v._fetches], good: good.wiped });
  const below = { over: { async _fetchMessages() { throw Object.assign(new Error('below'), { code: 'history-floor' }); } } }, byId = (v) => v.jumpToIndex(200, { id: 's:u:200' }), left = await byIndex(ChatView, byId, [], below), bare = await byIndex(ChatView, (v) => v.jumpToIndex(200), [], below), dead = await byIndex(await viewWithout('belowrow', [['if (id != null && e?.code === HISTORY_FLOOR) return miss(0);', '']]), byId, [], below);
  ok(left.kept && left.r === null && left.seen.said.length === 0 && bare.kept && bare.r === false && bare.seen.said.length === 1 && dead.r === false && dead.seen.said.length === 1, 'a card the hub\'s list has no more: asked for by its id, null as above; by its place alone, said. RED: said, with a Retry that is refused each time, and the other road never taken', { left: left.r, bare: bare.r, dead: [dead.r, dead.seen.said] });
  const R = await viewWithout('index', [['if (!(at >= 0 && at < msgs.length)) return miss(msgs.length);', '']]), rn = await byIndex(R, (v) => v.jumpToIndex(200), [], { total: 30 });
  ok(rn.wiped && rn.list.cards.length === 0, 'RED (the target not looked for): the empty answer empties the pane', { wiped: rn.wiped, left: rn.list.cards.length });
});
await leg('§4 the way back', async () => {
  const none = await byIndex(ChatView, (v) => v.jumpToBottom(), []), fresh = await byIndex(ChatView, (v) => v.jumpToBottom(), [], { over: { _total: 0 } }), good = await byIndex(ChatView, (v) => v.jumpToBottom(), fifty);
  ok(none.kept && none.r === false && none.released === true && none.seen.said.length === 1 && none.seen.said[0].includes(SAID.tail), 'the newest messages answered empty in a conversation that has some: the pane stays, it is said, and the live messages held meanwhile are let go', { r: none.r, said: none.seen.said, released: none.released });
  ok(fresh.wiped && good.wiped, 'a conversation with no message yet, and one whose newest came: as before', { fresh: fresh.wiped, good: good.wiped });
  const quiet = await byIndex(ChatView, (v) => v.jumpToBottom({ user: false }), []), sent = await byIndex(ChatView, (v) => v.jumpToBottom({ user: false, send: true }), []), L = await viewWithout('loud', [["if (user || send) this._showHistoryStatus(t('Couldn\\'t load the latest messages')", "this._showHistoryStatus(t('Couldn\\'t load the latest messages')"]]), rl = await byIndex(L, (v) => v.jumpToBottom({ user: false }), []);
  ok(quiet.kept && quiet.r === false && quiet.seen.said.length === 0 && sent.seen.said.length === 1 && rl.seen.said.length === 1, 'asked by the view itself (a resume\'s landing) the same empty answer is not said, a send\'s is; RED (always said): a red line nobody\'s press caused', { quiet: quiet.seen.said, sent: sent.seen.said, red: rl.seen.said });
  const R = await viewWithout('tail', [['if (!msgs.length && known > 0) {', 'if (false) {']]), rn = await byIndex(R, (v) => v.jumpToBottom(), []);
  ok(rn.wiped && rn.list.cards.length === 0, 'RED (no look): the empty answer empties the pane', { wiped: rn.wiped, left: rn.list.cards.length });
});
/** jumpToIndex run to its end over a hub's list of `total` cards (`bare` = an id that draws none): what it asked, said and landed on */
const wholeRoad = (Of, total, bare = null, first = 0) => {   // `first`: the hub's list begins there, and an answer that begins later than it was asked for says so
  const hub = Array.from({ length: total }, (_, i) => ({ id: `s:u:${i}`, ts: T0 + i * 1000 }));
  const x = viewOf(Of, { _total: total, _windowStart: Math.max(0, total - 50), _windowEnd: total, _resetGapAfterJump() { }, _updateRuns() { }, async _fetchMessages(from, n) { const at = Math.max(from, first); return { messages: hub.slice(at, from + n), at }; },
    _onCreateMessage(m) { if (m.id === bare) return; const el = new Card({ msgId: m.id, ts: m.ts }); this._messageList.appendChild(el); this._elements.set(m.id, el); } });
  return x;
};
await leg('§4 the landing is the asked card\'s own element', async () => {
  const land = async (Of) => { const x = wholeRoad(Of, 300, 's:u:180'); const r = await x.v.jumpToIndex(200); return { r, at: x.seen.landed.map((c) => c.dataset.msgId).join(), cards: x.list.cards.length }; };
  const g = await land(ChatView), R = await viewWithout('ownel', [['const targetEl = this._elements.get(msgs[at].id) || allMsgs[at] || null;', 'const targetEl = allMsgs[at] || null;']]), r = await land(R);
  ok(g.r === true && g.at === 's:u:200' && g.cards === 49 && r.at === 's:u:201', 'a page whose first record draws no card: the asked card is landed on; RED (counted among the drawn): its neighbour is', { g, r });
});
await leg('§4 the count', async () => {
  const none = await byIndex(await viewWithout('count', [['if (this._total < this._windowEnd) this._total = total0;', '']]), (v) => v.jumpToIndex(200), [], { total: 30 });
  ok(none.kept && none.v._total === 30, 'RED (the count not put back after an answer that moved nothing): a pane drawn to card 300 of a list said to hold 30', { total: none.v._total, end: none.v._windowEnd });
});
await leg('§4 a drag on the strip', async () => {
  /** the REAL drag door of the index strip (400 px high, its bottom at 500) over the REAL jump: pressed inside, dragged to the bottom edge, then below it */
  const drag = async (Map_, total) => {
    const x = wholeRoad(ChatView, total), on = {}, jumps = [];
    const strip = { getBoundingClientRect: () => ({ top: 100, height: 400 }), addEventListener: (k, f) => { on[k] = f; }, setPointerCapture() { }, releasePointerCapture() { } };
    Object.assign(Object.create(Map_.prototype), { _minimap: strip, _total: total, _turnMap: [], _fullExtent: null, _label: { classList: { add() { }, remove() { } } }, _jumpToIndex: (i) => { jumps.push([i, x.v.jumpToIndex(i)]); } })._setupDrag();
    globalThis.document = { hidden: false, addEventListener() { } };   // the feed listens for the page's visibility
    try {
      on.pointerdown({ button: 0, isPrimary: true, pointerId: 1, clientY: 480 });
      for (const clientY of [500, 900]) { on.pointermove({ type: 'pointermove', buttons: 1, pointerId: 1, clientY }); await tick(130); }   // the strip jumps at most every 100 ms
      on.pointerup({ type: 'pointerup', buttons: 0, pointerId: 1, clientY: 900 });
    } finally { globalThis.document = doc0; }
    await Promise.all(jumps.map((j) => j[1]));
    return { asked: jumps.map((j) => j[0]).join(), said: x.seen.said, at: x.seen.landed.length ? x.seen.landed[x.seen.landed.length - 1].dataset.msgId : null };
  };
  const long = await drag(ChatMinimap, 300), short = await drag(ChatMinimap, 12);
  ok(long.asked === '285,299' && long.at === 's:u:299' && long.said.length === 0, 'to the strip\'s bottom edge and past it, a conversation of 300 cards: the last message, asked for once, nothing said', long);
  ok(short.asked === '11' && short.at === 's:u:11' && short.said.length === 0, 'a conversation of twelve: the same', short);
  const M = (await import(pathToFileURL(MU.write(MAP_JS, anchored(read(MAP_JS), 'return Math.min(n - 1, Math.floor(getFracAtY(e) * n)); };', 'return Math.floor(getFracAtY(e) * n); };', `the cure in ${MAP_JS}`), 'edge', { esm: true })).href)).ChatMinimap, r = await drag(M, 300);
  ok(r.asked === '285,300' && r.said.length === 1 && r.said.every((s) => s.includes(SAID.part)), 'RED (the total itself asked for): the same drag says «couldn\'t load» below the edge', r);
});

// ── §5 ──
console.log('\n§5 an edit finds every card drawn by a file line');
const CALL = { id: 's:t:toolu_1', uuid: 'uuid-call', role: 'tool', srcLine: 4320, ts: T0, status: 'pending', toolCallId: 'toolu_1', content: [{ type: 'tool_use', toolCallId: 'toolu_1' }] };
const edited = async (Of) => {
  const x = await teleport(Of, { ok: true, data: { fromLine: 4020, toLine: 4620, totalLines: 9000, messages: [...pageOf(4020, 4320).data.messages, CALL] } });
  const n = x.v._editGapCard(CALL.id, { status: 'complete' });
  const el = x.list.cards.find((c) => c._rawMsg && c._rawMsg.toolCallId === 'toolu_1');
  return { n, status: el && el._rawMsg.status, gapId: el && el.dataset.gapId, uuid: el && el._gapUuid, line: el && el.dataset.line };
};
await leg('§5', async () => {
  const g = await edited(ChatView);
  ok(g.n === 1 && g.status === 'complete' && g.gapId === CALL.id && g.uuid === 'uuid-call' && g.line === 4320, 'a call\'s card a jump brought: the edit (an Allow given in another window, its outcome) changes that card in place', g);
  const R = await seekWithout('id', NO_ID), r = await edited(R);
  ok(r.n === 0 && r.status === 'pending', 'RED (the id not set where a card is drawn): the edit finds no card, the screen keeps the old state', r);
});
await leg('§5 a card re-keyed since it was drawn', async () => {
  const after = async (Of) => { const x = await teleport(Of, pageWith(4020, 4620, [lineCard(4316), { ...lineCard(4320), id: 's:h:1' }])); x.v._onLinesOp({ rekeys: [{ from: 's:h:1', to: 's:u:R' }] }); const press = x.list.cards[1]._rawMsg.id; x.v._editGapCard('s:u:R', { delivery: 'read' }); const c = x.list.cards[1]; return { press, gap: c.dataset.gapId, card: c.dataset.cardId, rec: c._rawMsg.id, edit: c._rawMsg.delivery }; };
  const REC = " if (g._rawMsg && g._rawMsg.id === from) g._rawMsg.id = to; }", BELT = ['next = id && String(rec.id) !== id ? { ...rec, id } : rec;', 'next = rec;'];
  const { installChatSeek } = await import(pathToFileURL(MU.write(SEEK_JS, anchored(read(SEEK_JS), ...BELT, 'the drawn name'), 'oldid', { esm: true })).href), V = await viewWithout('oldrec', [[REC, ' }']]);
  class W extends V { } installChatSeek(W);
  const g = await after(ChatView), kept = await after(V), r = await after(W);
  ok(J(g) === J({ press: 's:u:R', gap: 's:u:R', card: 's:u:R', rec: 's:u:R', edit: 'read' }) && J(kept) === J({ ...g, press: 's:h:1' }) && r.rec === 's:h:1', 'the re-key moves both names of the card and the record a press reads, at once; an edit after it draws the card again under its new id. REDS: the record not moved: a rewind pressed before any edit names a message the hub no longer knows (the redraw alone takes the drawn name); neither: one pressed after it too', { g, kept, r });
});
await leg('§5 an answer half typed', async () => {
  const ASK = { requestId: 'r1', toolName: 'AskUserQuestion' };
  /** the call's card a jump brought, a helper's question on it with a half-typed answer in its box; then `edits`, one after another */
  const typed = async (Of, edits, { controls = '.chat-ask-form', first = { helperAsks: [ASK] } } = {}) => {
    const x = await teleport(Of, { ok: true, data: { fromLine: 4020, toLine: 4620, totalLines: 9000, messages: [...pageOf(4020, 4320).data.messages, CALL] } }), chips = [], asked = [], marks = [];
    x.v._markRewoundEl = (el, kind) => { marks.push(`${el === card}:${kind}`); };
    x.v._patchChipOn = (el, m) => { chips.push(m.taskInfo && m.taskInfo.toolUses); }; x.v._renderers.renderHelperAsks = (el, m) => { asked.push(m.helperAsks.length); };
    const card = x.list.cards.find((c) => c._rawMsg && c._rawMsg.toolCallId === 'toolu_1'), box = { value: 'half an ans' };
    card._rawMsg = { ...card._rawMsg, ...first }; card.slots = [{ dataset: { requestId: 'r1' }, querySelector: (s) => (s.split(', ').includes(controls) ? box : null) }];   // stale-pins: kept — the red copy's own text
    const stays = edits.map((f) => { const n = x.v._editGapCard(CALL.id, f), now = x.list.cards.find((c) => c._rawMsg && c._rawMsg.toolCallId === 'toolu_1'); return n === 1 && now === card; });
    return { stays: stays.join(), chips: chips.join(), asked: asked.join(), marks: marks.join(), uses: card._rawMsg.taskInfo && card._rawMsg.taskInfo.toolUses };
  };
  const RUNS = [{ taskInfo: { status: 'running', toolUses: 3 } }, { taskInfo: { status: 'running', toolUses: 4 } }], OVER = [{ helperAsks: [{ ...ASK, resolved: 'allowed' }] }];
  const g = await typed(ChatView, [...RUNS, ...OVER]), own = await typed(ChatView, [...RUNS, { permission: { ...ASK, resolved: 'allowed' } }], { first: { permission: ASK } }), ran = await typed(ChatView, [{ status: 'complete' }], { first: { permission: ASK } }), ended = await typed(ChatView, [{ taskInfo: { status: 'completed' } }]), plain = await typed(ChatView, [...RUNS, ...OVER], { controls: '.chat-perm-allow' });
  ok(g.stays === 'true,true,false' && g.uses === 4 && g.chips === '3,4' && g.asked === '1,1', 'a helper\'s question is being answered on an older card and the helper goes on working: the card keeps its element (its box and what is typed in it), its record and its state line follow; once the question is over it is drawn again', g);
  ok(own.stays === 'true,true,false' && ran.stays === 'false' && ended.stays === 'false', 'the same for the call\'s own question; a call that ran and a helper that ended with the question still open on the card are drawn again as before', { own, ran, ended });
  const F = await seekWithout('formonly', [["s.querySelector('.chat-ask-form, .chat-perm-allow')", "s.querySelector('.chat-ask-form')"]]), f = await typed(F, RUNS, { controls: '.chat-perm-allow' });   // stale-pins: kept — the red copy's own text
  ok(plain.stays === 'true,true,false' && f.stays === 'false,false', 'a question of two buttons, Allow and Deny, is kept as well (the first press of a command with hidden characters arms the second); RED (only a form kept): a new button at every edit, never armed', { plain, f });
  const BACK = [{ rewound: 'rollback' }], struck = await typed(ChatView, BACK), U = await seekWithout('unmarked', [['if (next.rewound) this._markRewoundEl(el, next.rewound);', '']]), un = await typed(U, BACK);
  ok(struck.stays === 'true' && struck.marks === 'true:rollback' && un.stays === 'true' && un.marks === '', 'a message taken back while its question is still open: the element is kept and wears the mark; RED (kept as it was): the record says taken back, the screen does not', { struck, un });
  // the press turned the buttons into its words at once; the hub did not take the answer and draws the question again
  const AGAIN = [{ permission: { ...ASK, resolved: null, redrawn: 1 } }], pressed = { controls: null, first: { permission: { ...ASK, resolved: 'allowed' } } };
  const back = await typed(ChatView, AGAIN, pressed), K = await seekWithout('everyask', [[".filter((s) => s.querySelector('.chat-ask-form, .chat-perm-allow'))", '']]), k = await typed(K, AGAIN, pressed);
  ok(back.stays === 'false' && k.stays === 'true', 'an answer the hub did not take: the question is drawn again with its buttons; RED (kept whatever stands on it): the card says «allowed» and cannot be answered any more', { back, k });
  const R = await seekWithout('typed', [['if (this._keepOpenAsk?.(old, next)) return old;', '']]), r = await typed(R, RUNS);
  ok(r.stays === 'false,false', 'RED (drawn again under the person): a new element, the typed words gone with the old one', r);
  ok((read(SEEK_JS).match(/this\._keepOpenAsk\?\.\(old, next\)/g) || []).length === 1 && (read(SEEK_JS).match(/this\._redrawGapCard\(old, /g) || []).length === 2 && /this\._redrawGapCard\?\.\(g\)/.test(read(VIEW_JS)), 'wiring: the one redraw asks it, and every road that draws an older card again goes through that redraw (an edit, a page of the range read again, the compact mode switched)');
});

await leg('§5 a card drawn again in place', async () => {
  // a sent file's link, a tool's state: the card's element is made anew by the view's one swap (_swapMessageEl), which knows an older card's page too
  const again = async (Of) => {
    const x = await teleport(Of, pageWith(4020, 4620, [lineCard(4316), CALL], { file: MAPS })), old = x.list.cards.find((c) => c._rawMsg && c._rawMsg.toolCallId === 'toolu_1'), el = new Card({ toolId: 'toolu_1' }, { raw: old._rawMsg });
    Object.assign(x.v, { _runExpanded: new Set(), _runStickyOpen: new Set() }); x.v._swapMessageEl(old, el); const stands = el.list === x.list;
    const said = (c) => ({ line: c.dataset.line, file: c._lineFile, gap: c.dataset.gapId, card: c.dataset.cardId, mark: !!c._gapMark && c._gapMark === old._gapMark, uuid: c._gapUuid, older: c.gap }), n = x.v._editGapCard(CALL.id, { status: 'complete' });
    return { was: said(old), now: said(el), stands, n };
  };
  const g = await again(ChatView), R = await viewWithout('swap-forgets', [["if (oldEl._lineFile) newEl._lineFile = oldEl._lineFile;", ''], ['newEl.dataset.gapId = oldEl.dataset.gapId; newEl.dataset.cardId = oldEl.dataset.cardId || oldEl.dataset.gapId; newEl._gapMark = oldEl._gapMark; newEl._gapUuid = oldEl._gapUuid;', '']]), r = await again(R);
  ok(g.was.file === MAPS && g.was.gap === CALL.id && J(g.now) === J(g.was) && g.stands && g.n === 1, 'an older card made anew in place keeps its line, the file it counts in, the names it is found by and the mark of its copy, and the next edit finds it', g);
  ok(r.now.file === undefined && r.now.gap === undefined && r.n === 0, 'RED (as before): it has a line of no known file and no name, and an edit of the call finds no card', r);
});

await leg('§5 a system card\'s record', async () => {
  // the renderer leaves a stub on a system card (chat-renderers renderSystemMsg): the page keeps the hub's record beside it, for its details and for every redraw (主开发 r17530 (1))
  const walk = async (Of) => {
    const NOTE = { id: 's:s:N', uuid: 'uuid-n', role: 'system', srcLine: 4320, ts: T0, content: [{ type: 'text', text: 'the reel is wound' }] }, x = await teleport(Of, pageWith(4020, 4620, [lineCard(4316), NOTE])); Object.assign(x.v, { _runExpanded: new Set(), _runStickyOpen: new Set(), _markRewoundEl() { }, _settleLateRewind() { } });
    x.v._renderers.renderSystemMsg = (m) => ({ el: new Card({}, { raw: { id: m.id, role: 'system' } }) }); await x.v._seekTeleport(4320); clearTimeout(x.v._cvRestoreTimer);
    const card = () => x.list.cards.find((c) => c.dataset.cardId === NOTE.id), rec = () => x.v._recordOf(card()), text = () => rec()?.content?.[0].text ?? 'nothing';
    const details = text(); x.v._applyRewound({ ids: [NOTE.id], kind: 'rollback' }); x.v._redrawGapCard(card()); const struck = String(rec()?.rewound), n = x.v._editGapCard(NOTE.id, { status: 'complete' });
    return `${details} · ${struck} · ${n} ${rec()?.status} ${text()}`;
  };
  const g = await walk(ChatView), stub = await walk(await viewWithout('stub-struck', [['for (const m of [el._rawMsg, el._gapRecord]) if (m) m.rewound = kind;', 'if (el._rawMsg) el._rawMsg.rewound = kind;']])), none = await walk(await seekWithout('no-record', [["if (msg.role === 'system') el._gapRecord = msg;", '']]));   // stale-pins: kept — the red copy's own text
  ok(g === 'the reel is wound · rollback · 1 complete the reel is wound', 'a notice drawn by its file line: its details are the hub\'s record, a message taken back keeps its mark when the chat\'s look is switched, and an edit keeps its words', g);
  ok(stub.split(' · ')[1] === 'undefined' && none.startsWith('nothing · '), 'REDS (the mark on the stub alone: gone at the next redraw; no record kept: no details)', { stub, none });
});

// ── §6 ──
console.log('\n§6 what the chat hides is not drawn');
const CSS = read('public/chat.css');
/** the elements the chat and its map build with the class `hidden` that no line of the stylesheet hides (the project has no global one) */
const unhidden = (css) => [VIEW_JS, MAP_JS].flatMap((f) => [...read(f).matchAll(/className = '([a-z-]+) hidden'/g)].map((m) => m[1])).filter((c) => !css.includes(`.${c}.hidden { display: none; }`));
await leg('§6', async () => {
  const n = [VIEW_JS, MAP_JS].reduce((s, f) => s + (read(f).match(/className = '[a-z-]+ hidden'/g) || []).length, 0);
  ok(n >= 8 && unhidden(CSS).length === 0, `each of the ${n} elements they build hidden has its own line in the stylesheet`, unhidden(CSS));
  const cut = (c) => anchored(CSS, `.${c}.hidden { display: none; }\n`, '', `${c}: its line in public/chat.css`);
  ok(unhidden(cut('chat-pos-indicator')).join() === 'chat-pos-indicator' && unhidden(cut('chat-minimap')).join() === 'chat-minimap', 'RED (a line taken out): the position pill, the map, named');
  /** a map that stood with five turns, then another history of two in the same view, then one message */
  const again = (Map_) => {
    const cls = (on = []) => { const s = new Set(on); return { add: (c) => s.add(c), remove: (c) => s.delete(c), contains: (c) => s.has(c) }; };
    const turns = (k) => Array.from({ length: k }, (_, i) => ({ role: 'user', ts: T0 + i * 1000, startIdx: i }));
    const m = Object.assign(Object.create(Map_.prototype), { _fullExtent: null, _turnMap: [], _total: 5, _thumb: null, _minimap: { classList: cls(['hidden']) }, _tocBtn: { classList: cls(['hidden']) }, _messageList: { classList: cls() }, syncBounds() { } });
    const now = () => [!m._minimap.classList.contains('hidden'), !m._tocBtn.classList.contains('hidden'), m._messageList.classList.contains('chat-minimap-active'), m._turnMap.length].join();
    globalThis.document = { createElement: () => { const c = cls(); return { style: {}, className: '', classList: c }; } };
    try { m.render(turns(5)); const five = now(); m.render(turns(2)); const two = now(); m.addTurn({ role: 'user', ts: T0 + 9000, startIdx: 2 }, 3); return { five, two, three: now(), marks: stripRows({ ...m.stripState(), height: 600 }).rows.map((r) => r.kind).join() }; } finally { globalThis.document = doc0; }
  };
  const g = again(ChatMinimap);
  ok(g.five === 'true,true,true,5' && g.two === 'false,false,false,2' && g.three === 'true,true,true,3' && g.marks === 'own,own,own', 'a history of two messages in a view that showed five: the map, its list\'s button and its rows go, the list\'s own scroll bar is back; the third message draws the map of three', g);
  const M = (await import(pathToFileURL(MU.write(MAP_JS, anchored(anchored(read(MAP_JS), "      this._messageList?.classList.remove('chat-minimap-active');\n", '', 'the scroll bar'), '      this._turnMap = turnMap || [];\n', '', 'the rows'), 'few', { esm: true })).href)).ChatMinimap, r = again(M);
  ok(r.two === 'false,false,true,5' && r.three === 'true,true,true,6', 'RED (both taken out): no scroll bar at all, and the next message draws the five old rows again', r);
});

console.log('\n§7 what came while the page was out of touch');
await leg('§7', async () => {
  // Every way the fetch of it can go, and what the window does meanwhile: the hub's own list, asked for from the page's last card. Each row: is it marked while it is out | after | the
  // cards past the window's first end | its end / the count | how it is drawn anew, if it is | does the row with Retry stand
  const words = (text) => [{ type: 'text', text }], M = [{ id: 'u1', role: 'user', ts: 5000, turnIndex: 3, content: words('missed while offline') }, { id: 'a1', role: 'assistant', ts: 5001, content: words('the reply') }, { id: 'u2', role: 'user', ts: 5002, turnIndex: 4, content: words('one more') }];
  const H = Array.from({ length: 10 }, (_, i) => ({ id: 'h' + i, role: 'assistant' })), hub = (...more) => [...H, ...more], CUT = { id: 'cut', role: 'system', noticeKind: 'rewound', ts: 5003, content: [] }, LIVE = { id: 'L', role: 'user', ts: 5004, content: [] }, NEXT = { id: 'N', role: 'assistant', ts: 5005 };
  const holeOf = async (CV, list, { known = 10, end = 10, pinned = false, meanwhile = null, since = null, far = false, retry = null, again = null, twice = false, first = 0 } = {}) => {
    const seen = { anew: [], out: null, press: null, asks: 0 }; let page = list;
    const v = Object.assign(Object.create(CV.prototype), { _messages: H.slice(0, end), _windowStart: 0, _windowEnd: end, _total: known, _shownTo: 'x', _missed: null, _teleported: far, _disposed: false, _readOnly: false, _pinned: pinned, _search: null, _gapMinimapActive: false,
      async _fetchMessages(from, n) { if (seen.out === null) seen.out = v._missed?.out ? 'marked' : ''; if (++seen.asks === 1) { meanwhile?.(v, live); if (twice) { await v._reattachCatchUp(); throw new Error('gone'); } } if (!page) throw new Error('gone'); v._total = Math.max(v._total, page.length); const at = Math.max(from, first); return { messages: page.slice(at, from + n), at }; },
      _onCreateMessage(m) { if (!v._messages.some((x) => x.id === m.id)) v._messages.push(m); }, _updatePosIndicator() { }, _scrollToBottom() { }, _setStableHeights() { }, _syncScrollBtn() { }, _trace() { }, _chatMinimap: { addTurn() { }, appendFullTurn() { }, setViewport() { } },
      _showHistoryStatus(text, o) { v._historyStatusAbout = o.about; seen.press = o.retry; }, _hideHistoryStatus() { v._historyStatusAbout = null; seen.press = null; }, _reorderStale(why) { seen.anew.push(why); v._seqPoisoned = true; }, jumpToBottom() { seen.anew.push('the end'); } });
    const live = (m) => { v._messages.push(m); v._windowEnd++; v._total++; };   // as _onCreateMessage draws a live card at the window's end
    const rnd = Math.random; Math.random = () => 0;
    try {
      await v._reattachCatchUp(); since?.(v, live);
      if (retry) { const press = seen.press; page = retry; v._hideHistoryStatus(); await press(); }
      if (again) { page = again; await v._reattachCatchUp(); }
    } finally { Math.random = rnd; }
    const cards = v._messages.slice(end).map((m) => m.id);
    return [seen.out, v._missed && (v._missed.out ? 'out' : 'left'), cards.length > 9 ? `${cards.length} cards` : cards.join(), `${v._windowEnd}/${v._total}`, seen.anew.join(), seen.press && 'row'].map((x) => x || '-').join(' | ');
  };
  const comesLive = (v, live) => live(LIVE), endsAt = (n) => (v) => { v._messages.length = n; v._windowEnd = n; };
  const anew = (cards) => (v) => { v._resetGapAfterJump(); v._messages = cards; v._windowEnd = cards.length; v._total = 13; };   // a jump, a rebuild: the window emptied by the page's own road and drawn from the hub's list
  const WAYS = [
    ['drawn whole', hub(...M), {}, 'marked | - | u1,a1,u2 | 13/13 | - | -'],
    ['none came', hub(), {}, 'marked | - | - | 10/10 | - | -'],
    ['an answer without the very card asked from (no id of the conversation yet, a list that got shorter)', [], {}, 'marked | left | - | 10/10 | - | -'],
    ['more than one page holds, the reader higher up: an older part now', hub(...Array.from({ length: 250 }, (_, i) => ({ id: 'n' + i, role: 'assistant' }))), {}, 'marked | - | 199 cards | 209/260 | - | -'],
    ['more than one page holds, the end followed', hub(...Array.from({ length: 250 }, (_, i) => ({ id: 'n' + i, role: 'assistant' }))), { pinned: true }, 'marked | - | 199 cards | 209/260 | missed-late | -'],
    ['a card came live above them, the reader higher up', hub(...M), { meanwhile: comesLive }, 'marked | left | L | 11/13 | - | -'],
    ['…and then back at the end', hub(...M), { meanwhile: comesLive, since: (v) => v._setPinned(true, 'tail') }, 'marked | left | L | 11/13 | missed | -'],
    ['…and away, and back once more: asked for once', hub(...M), { meanwhile: comesLive, since: (v) => { for (const on of [true, false, true]) v._setPinned(on, 'tail'); } }, 'marked | left | L | 11/13 | missed | -'],
    ['…and then back at the end, the connection gone', hub(...M), { meanwhile: comesLive, since: (v) => { v._disconnected = true; v._setPinned(true, 'tail'); } }, 'marked | left | L | 11/13 | - | -'],
    ['…and then paged down past them, and the connection lost and back once more', hub(...M), { meanwhile: comesLive, since: (v, live) => { v._messages.push(M[1], M[2]); v._windowEnd = v._total = 14; live(NEXT); }, again: hub(...M, LIVE, NEXT) }, 'marked | left | L,a1,u2,N | 15/15 | - | -'],
    ['a card came live above them, the end followed', hub(...M, LIVE), { meanwhile: comesLive, pinned: true }, 'marked | left | L | 11/14 | missed-late | -'],
    ['nothing missed but the live card itself', hub(LIVE), { meanwhile: comesLive, pinned: true }, 'marked | - | L | 11/11 | - | -'],
    ['nothing missed, a card live after the answer was cut', hub(), { meanwhile: comesLive, pinned: true }, 'marked | - | L | 11/11 | - | -'],
    ['they went above a message that waits, the reader higher up', [...H.slice(0, 9), M[1], H[9]], {}, 'marked | left | - | 10/11 | - | -'],
    ['they went above two that wait, the end followed', [...H.slice(0, 8), M[1], H[8], H[9]], { pinned: true }, 'marked | left | - | 10/11 | missed-late | -'],
    ['one went above the waiting message live, meanwhile', [...H.slice(0, 9), M[1], H[9]], { meanwhile: (v) => { v._messages.splice(9, 0, M[1]); v._windowEnd++; v._total++; }, pinned: true }, 'marked | - | h9 | 11/11 | - | -'],
    ['two cards changed places meanwhile', hub(M[0]), { meanwhile: (v) => { v._messages.push(v._messages.splice(8, 1)[0]); } }, 'marked | left | - | 10/11 | - | -'],
    ['the window drawn anew at the end meanwhile', hub(...M), { meanwhile: anew(hub(...M)) }, 'marked | - | u1,a1,u2 | 13/13 | - | -'],
    ['the window drawn anew at an older part meanwhile', hub(...M), { meanwhile: anew(H.slice(0, 4)) }, 'marked | - | - | 4/13 | - | -'],
    ['the reader paged up meanwhile', hub(...M), { meanwhile: endsAt(4) }, 'marked | left | - | 4/13 | - | -'],
    ['its last card went past its end meanwhile, the end followed', hub(...M), { meanwhile: endsAt(9), pinned: true }, 'marked | left | - | 9/13 | missed-late | -'],
    ['a window that ended in an older part', hub(...M), { end: 8 }, '- | - | h8,h9,u1,a1,u2 | 13/13 | - | -'],
    ['…and its fetch failed', null, { end: 8 }, '- | - | - | 8/10 | - | row'],
    ['a window at a far place of the history', hub(...M), { far: true }, '- | - | - | 10/13 | - | -'],
    ['not come', null, {}, 'marked | left | - | 10/10 | - | row'],
    ['not come, Retry brings them', null, { retry: hub(...M) }, 'marked | - | u1,a1,u2 | 13/13 | - | -'],
    ['not come, a card live since, Retry', null, { since: comesLive, retry: hub(...M, LIVE) }, 'marked | left | L | 11/11 | missed-late | -'],
    ['not come, the conversation ended since, Retry', null, { since: (v, live) => { live(LIVE); v._readOnly = true; }, retry: hub(...M, LIVE) }, 'marked | left | L | 11/11 | the end | -'],
    ['not come, the connection lost and back once more', null, { again: hub(...M) }, 'marked | - | u1,a1,u2 | 13/13 | - | -'],
    ['…and a cut among them, the count known already', null, { since: (v) => { v._total = 14; }, again: hub(...M, CUT) }, 'marked | left | - | 10/14 | missed-cut | row'],
    ['asked for twice, the first answer fails last', hub(...M), { twice: true }, 'marked | - | u1,a1,u2 | 13/13 | - | -'],
    ['a cut among them', hub(...M, CUT), {}, 'marked | left | - | 10/14 | missed-cut | -'],
    ['the hub\'s list begins later than the card asked from: what lies between is in no list', hub(...M), { first: 11 }, 'marked | left | - | 10/13 | - | -'],
    ['…right where the window ends, one of them above a message that waits', [...H.slice(0, 9), M[0], M[1], H[9]], { first: 10 }, 'marked | left | - | 10/12 | - | -'],
    ['…and no card stands here yet', hub(...M), { known: 0, end: 0, first: 5 }, 'marked | left | - | 0/13 | - | -'],
    ['…with a cut behind what the page had counted', hub(...M, CUT), { known: 12, first: 12 }, '- | left | - | 10/14 | missed-cut | -'],
    ['an older cut, in what the window had let go', [...H.slice(0, 8), CUT, H[9], ...M], { end: 8 }, '- | - | cut,h9,u1,a1,u2 | 13/13 | - | -'],
  ], wrong = [];
  for (const [what, list, o, want] of WAYS) { const got = await holeOf(ChatView, list, o); if (got !== want) wrong.push(`${what}: ${got}`); }
  ok(wrong.length === 0, `what came while the page was out of touch, ${WAYS.length} ways: marked while it is out; drawn only where it fits below what stands here, and let go of then; else the window is drawn anew where the reader follows the end, or comes back to it, and a reader higher up stays`, wrong);
  const wayOf = (CV, what) => { const w = WAYS.find((x) => x[0] === what); return holeOf(CV, w[1], w[2]).then((got) => (got === w[3] ? '' : got)); };
  for (const [what, from, to, tag, way] of [
    ['no mark', '    if (hole || (!this._teleported && missedStart >= knownTotal)) this._missed = ask;\n', '', 'nohole', 'not come'],
    ['marked for an older part too', '(!this._teleported && missedStart >= knownTotal)', '!this._teleported', 'holeany', '…and its fetch failed'],
    ['drawn without asking whether they fit', 'const fits = this._windowEnd >= missedStart && at === from && msgs.length >= missedStart - from && own.every((m, i) => !msgs[i] || msgs[i].id === m.id);', 'const fits = true;', 'anyfit', 'they went above two that wait, the end followed'],
    ['a window drawn anew judged by the old ask', 'if (this._catchUp && !this._teleported) {', 'if (!this._teleported) {', 'oldask', 'the window drawn anew at an older part meanwhile'],
    ['an ask that is over still says it failed', 'if (this._disposed || this._catchUp !== ask) return;', 'if (this._disposed) return;', 'lateask', 'asked for twice, the first answer fails last'],
    ['the second ask counts from the new total', 'const knownTotal = hole ? hole.known : this._total;', 'const knownTotal = this._total;', 'oldknown', '…and a cut among them, the count known already'],
    ['drawn below the window wherever it begins', 'at === from && ', '', 'anyplace', '…and no card stands here yet'],
    ['a cut told by the place that was asked for', ' && at + i >= knownTotal);', ' && from + i >= knownTotal);', 'cutasked', '…with a cut behind what the page had counted'],   // stale-pins: kept — the red copy's own text
    ['any cut taken for a new one', " && at + i >= knownTotal);", ");", 'anycut', 'an older cut, in what the window had let go'],
    ['back at the end, nothing done', "    else if (this._missed && !this._missed.out && !this._seqPoisoned) this._fillHole('missed');", '', 'nopin', '…and then back at the end'],
    ['…asked for at every return', ' && !this._missed.out && !this._seqPoisoned)', ' && !this._missed.out)', 'everypin', '…and away, and back once more: asked for once'],
    ['…asked for with no connection', ' else if (this._disconnected) this._seqPoisoned = true;', '', 'nolinepin', '…and then back at the end, the connection gone'],
    ['asked from an end that has moved past the hole', 'if (hole && hole.at !== missedStart) {', 'if (false) {', 'pasthole', '…and then paged down past them, and the connection lost and back once more'],
  ]) { const got = await wayOf(await viewWithout(tag, [[from, to]]), way); ok(got !== '', `RED (${what}): «${way}»: ${got}`); }
  // the row that offered to fetch them goes with the hole; another's stays. And a card counted while a page of the history was on its way stays counted
  const rowOf = (about, Of = ChatView) => { let gone = 0; const v = Object.assign(Object.create(Of.prototype), { _missed: { known: 10, out: false }, _behindSaid: true, _historyStatusAbout: about, _setStableHeights() { }, _trace() { }, _hideHistoryStatus() { gone++; } }); v._resetGapAfterJump(); return `${v._missed} ${v._behindSaid} ${gone}`; };
  ok(rowOf('missed') === 'null false 1' && rowOf(null) === 'null false 0', 'every road that empties the window lets go of the hole and takes down its row, never another\'s', [rowOf('missed'), rowOf(null)]);
  const Keeps = await seekWithout('edgerow2', [['    this._edgeWhole?.();\n    this._teleported = false;', '    this._teleported = false;']]), edges = [rowOf('above'), rowOf('below'), rowOf('above', Keeps), rowOf('below', Keeps)];
  ok(edges.join() === 'null false 1,null false 1,null false 0,null false 0', '…and the row of either edge of the window that was; RED: «couldn\'t load more messages» stands over the newest message, where no page can come to take it down', edges);
  const countOf = async (CV, came, said) => { const v = Object.assign(Object.create(CV.prototype), { _total: 10, _getSessionIds: () => ({ backend: 'claude', backendSessionId: 'x', cwd: '/w' }) }), f0 = globalThis.fetch; globalThis.fetch = async () => { v._total += came; return { ok: true, json: async () => ({ messages: [], total: said }) }; }; try { await v._fetchMessagePage(5, 5); } finally { globalThis.fetch = f0; } return v._total; };
  const counts = [await countOf(ChatView, 1, 10), await countOf(ChatView, 0, 7), await countOf(ChatView, 0, 12)].join(), Older = await viewWithout('oldtotal', [['this._total = this._total > totalAsked ? Math.max(this._total, data.total) : data.total;', 'this._total = data.total;']]), redCount = await countOf(Older, 1, 10);
  ok(counts === '11,7,12' && redCount === 10, `a message counted while a page was on its way stays counted, the hub's own count is taken otherwise (${counts}); RED (the page's older count): ${redCount}, and the window passes for the end`, [counts, redCount]);
});

// ── §8 ──
console.log('\n§8 the two edges of the hub\'s list');
await leg('§8 a window\'s edge moves by what came', async () => {
  /** a window of the cards from `at[0]` to `at[1]` of a hub's 300, paged once each way by a hub that answers at most `most` a page, the first ones of what was asked, or (`late`) the last ones, and says that it begins later: the edges, what was drawn, how many rows
   *  with a Retry, how many asks */
  const paged = async (Of, way, most, at = [100, 150], { pane = way === 'up' ? 5000 : 300, count = 50, over = {}, late = false } = {}) => {
    const drawn = [], asks = [], tall = { childElementCount: 0, children: [], scrollTop: 0, scrollHeight: 5000, clientHeight: pane, querySelector: () => null, insertBefore() { } };
    const { v, seen } = viewOf(Of, { _messageList: tall, _windowStart: at[0], _windowEnd: at[1], _total: 300, async _fetchMessages(from, n) { asks.push(`${from}+${n}`); const first = late ? from + Math.max(0, n - most) : from; return { messages: Array.from({ length: Math.min(n, most) }, (_, i) => ({ id: first + i })), at: first }; },
      _onCreateMessage(m) { drawn.push(m.id); }, _renderDetached(m) { drawn.push(m.id); return {}; }, _withViewportAnchor(f) { f(); return true; },
      _reserveFreshHeights() { }, _updateRuns() { }, _trimTop() { }, _trimBottom() { }, _applyWheelCarry() { }, _dropWheelCarry() { }, _liftLoadLock() { }, ...over });
    const doc = globalThis.document; globalThis.document = { createDocumentFragment: () => ({ appendChild() { } }) };
    try { await (way === 'up' ? v._extendTop(count) : v._extendBottom()); } finally { globalThis.document = doc; }
    return { v, seen, asks, drawn: drawn.sort((a, b) => a - b), at };
  };
  const page = async (Of, way, most, where, o) => {
    const { v, seen, asks, drawn, at } = await paged(Of, way, most, where, o);
    const [lo, hi] = way === 'up' ? [v._windowStart, at[0]] : [at[1], v._windowEnd];
    return `${v._windowStart}-${v._windowEnd} ${drawn.length === hi - lo && drawn.every((id, i) => id === lo + i) ? 'whole' : 'a hole'} ${seen.rows.filter((r) => typeof r.retry === 'function').map((r) => r.text).join('|') || 'silent'} ${asks.join()}`;
  };
  const DOWN = 'Couldn\'t load more messages', UP = 'Couldn\'t load earlier messages';
  const down = [await page(ChatView, 'down', 50), await page(ChatView, 'down', 30), await page(ChatView, 'down', 0), await page(ChatView, 'down', 50, [200, 270])], up = [await page(ChatView, 'up', 200, [40, 90]), await page(ChatView, 'up', 30), await page(ChatView, 'up', 0)], LATE = { late: true }, begins = [await page(ChatView, 'up', 30, [100, 150], LATE), await page(ChatView, 'down', 30, [100, 150], LATE)];
  ok(down[0] === '100-200 whole silent 150+50' && down[1] === `100-180 whole ${DOWN} 150+50` && down[2] === `100-150 whole ${DOWN} 150+50` && down[3] === '200-300 whole silent 270+30', 'a page down of 50, of 30 (less than was asked), of none, and the list\'s last 30: the window ends with what came, and what is short inside the list is said, with its Retry', down);
  ok(up[0] === '0-90 whole silent 0+40' && up[1] === `100-150 whole ${UP} 50+50` && up[2] === `100-150 whole ${UP} 50+50`, 'the same page up: one that ends before the window\'s first card is not laid on it, no further page is asked for over the gap, and it is said', up);
  ok(begins[0] === '70-150 whole silent 50+50' && begins[1] === `100-150 whole ${DOWN} 150+50`, 'an answer that begins later than it was asked for, by its own word (the hub\'s list begins there): up, it reaches the window and is laid on it, and nothing older is asked for by its place; down, it does not, and that is said', begins);
  const E = await viewWithout('askedend', [['const end = Math.max(from, Math.min(this._total, from + msgs.length));', 'const end = asked;']]), S = await viewWithout('askedstart', [['const newStart = top - msgs.length;', 'const newStart = askedFrom;']]), anyUp = await viewWithout('anyup', [['const whole = page.at + page.messages.length === top, ', 'const whole = true, ']]), anyDown = await viewWithout('anydown', [['msgs = page.at === from ? page.messages : [];', 'msgs = page.messages;']]);
  const red = [await page(E, 'down', 30), await page(E, 'down', 0), await page(S, 'up', 30, [100, 150], LATE), await page(S, 'up', 0)], laid = [await page(anyUp, 'up', 30), await page(anyDown, 'down', 30, [100, 150], LATE)];
  ok(red[0] === '100-200 a hole silent 150+50' && red[1] === '100-200 a hole silent 150+50' && /^0-150 a hole silent /.test(red[2]) && / a hole /.test(red[3]), 'RED (the edge by what was asked): cards drawn nowhere and never asked for', red);
  ok(/^70-150 a hole silent /.test(laid[0]) && /^100-180 a hole /.test(laid[1]), 'RED (laid on wherever it lies): cards with a stretch missing between them and the window, and every place beyond is off by it', laid);
  const mute = [await page(await viewWithout('mutedown', [["if (end < asked && end < this._total) {", 'if (false) {']]), 'down', 0), await page(await viewWithout('muteup', [['if (!whole) {', 'if (false) {']]), 'up', 0)];
  ok(mute.every((x) => / silent /.test(x)), 'RED (a short page not said): the page that brought nothing ends in silence', mute);
  // a pane that is far from full asks on while pages come whole; behind a short one it asks nothing more
  const full = { pane: 5000 }, on = await page(ChatView, 'down', 200, [100, 150], full), stop = await page(ChatView, 'down', 30, [100, 150], full), goes = await page(await viewWithout('goesdown', [['retry: () => this._extendBottom(count) }); break; }', 'retry: () => this._extendBottom(count) }); }']]), 'down', 30, [100, 150], full);
  ok(on === '100-300 whole silent 150+50,200+100' && stop === `100-180 whole ${DOWN} 150+50` && goes.split(' ').pop().split(',').length > 1, 'a pane that is not full yet pages on by itself, and stops at the page that came short; RED: it asks on below the gap', { on, stop, goes });
  // the Retry of a page that came short, or not at all, is the ask that failed, by its place in the list and of as many cards
  const pressed = async (Of, over) => { const x = await paged(Of, 'up', 30, [100, 150], { count: 40, over }), calls = []; x.v._extendTop = (n, o) => { calls.push(J([n, o])); }; Object.assign(x.v, { _installSeekSentinel() { return this._seekSentinel = { isConnected: true }; }, _loadEarlierGap() { calls.push('by line'); } }); x.seen.rows[0].retry(); return calls.join(); };
  const gone = { async _fetchMessages() { throw new Error('gone'); } }, same = [await pressed(ChatView), await pressed(ChatView, gone)], bare = await viewWithout('bareretry', [['retry: () => this._pageUp({ press: true, count }) }); break; }', 'retry: () => this._pageUp({ press: true }) }); break; }'], [': this._pageUp({ press: true, count })),', ': this._pageUp({ press: true })),']]), other = [await pressed(bare), await pressed(bare, gone)];   // stale-pins: kept — the red copy's own text
  ok(same.every((x) => x === '[40,null]') && other.every((x) => x === '[50,null]'), 'its Retry asks for the same stretch of the list; RED: for another one', { same, other });
  // a card that comes live while cards below the window are missing: counted at the ↓, not drawn under the gap
  const comes = async (Of) => { const { v } = await paged(Of, 'down', 30, [100, 150], { over: { _pinned: false, _newMsgCount: 0, _applyInitHealth() { }, _turnSeqNote() { }, _mapLiveTurn() { } } }); v._total = 200; if (v._windowEnd > 200) v._windowEnd = 200; delete v._onCreateMessage; try { v._onCreateMessage({ id: 'live', role: 'assistant', content: [] }); } catch { } return `${v._renderedMsgIds.has('live') ? 'drawn' : 'counted'} ${v._newMsgCount} ${v._windowEnd}/${v._total}`; };
  const later = await comes(ChatView), under = await comes(E);
  ok(later === 'counted 1 180/201' && /^drawn 0 /.test(under), 'a card that comes live then is counted, with the way down to it; RED (the edge by what was asked): the window passes for the end, and the card is drawn under twenty that stand nowhere', { later, under });
  // the count the answer says is the last word: a list that is shorter now than it was counted ends there, and nothing is said of more
  const fewer = async () => { const x = viewOf(ChatView, { _messageList: { childElementCount: 0, children: [], scrollTop: 0, scrollHeight: 5000, clientHeight: 300 }, _windowStart: 100, _windowEnd: 150, _total: 300, async _fetchMessages(at) { this._total = 160; return { messages: Array.from({ length: 10 }, (_, i) => ({ id: 150 + i })), at }; }, _onCreateMessage() { }, _reserveFreshHeights() { }, _updateRuns() { }, _trimTop() { }, _applyWheelCarry() { }, _dropWheelCarry() { }, _liftLoadLock() { } }); await x.v._extendBottom(); return `${x.v._windowEnd} ${x.seen.rows.length}`; };
  ok(await fewer() === '160 0', 'a list shorter than it was counted: the window ends at its end, and that is no short page', await fewer());
  // …and one that is shorter than the window: the end stays with the cards that are drawn (round 731)
  const shrunk = async (Of) => { const { v, seen } = await paged(Of, 'down', 0, [100, 150], { over: { async _fetchMessages(at) { this._total = 120; return { messages: [], at }; } } }); return `${v._windowEnd} ${seen.rows.length}`; };
  const stands = await shrunk(ChatView), backed = await shrunk(await viewWithout('backed', [['const end = Math.max(from, Math.min(this._total, from + msgs.length));', 'const end = Math.min(this._total, from + msgs.length);']]));   // stale-pins: kept — the red copy's own text
  ok(stands === '150 0' && backed === '120 0', 'a list shorter than the window: its end stays below the cards that are drawn; RED: thirty drawn cards stand past the end, and every place under them is thirty off', { stands, backed });
  // a page that comes whole takes down the row its own edge had put up, of a page that came short or not at all; the other edge's row stands
  const rowOver = async (Of, way, first, then = way) => {
    let n = 0; const over = { _showHistoryStatus(text, o = {}) { this._historyStatusAbout = o.about || null; this.row = text; }, _hideHistoryStatus() { this._historyStatusAbout = null; this.row = null; }, async _fetchMessages(from, k) { const all = Array.from({ length: k }, (_, i) => ({ id: from + i })); if (++n > 1) return { messages: all, at: from }; if (first === null) throw new Error('gone'); return { messages: all.slice(0, first), at: from }; }, _liftLoadLock() { this._loading = false; } };
    const { v } = await paged(Of, way, 0, [100, 150], { over }), said = v.row, doc = globalThis.document; globalThis.document = { createDocumentFragment: () => ({ appendChild() { } }) };
    v._messageList.clientHeight = then === 'up' ? 5000 : 300; v._messageList.scrollTop = 0; v._loading = false;   // the lock a page leaves for 300 ms is lifted
    try { await (then === 'up' ? v._extendTop(50) : v._extendBottom()); } finally { globalThis.document = doc; }
    return `${said ? 'said' : 'silent'}, then ${v.row ? 'stands' : 'gone'}`;
  };
  const ways = [['down', 30], ['down', null], ['up', 30], ['up', null]], over = [], stay = []; for (const [w, k] of ways) over.push(await rowOver(ChatView, w, k));
  for (const [tag, w, cut] of [['rowbelow', 'down', "this._edgeWhole?.('below');"], ['rowabove', 'up', "this._edgeWhole?.('above');"]]) stay.push(await rowOver(await viewWithout(tag, [[cut, '']]), w, 30));
  const across = await rowOver(ChatView, 'down', 30, 'up');
  ok(over.every((x) => x === 'said, then gone') && across === 'said, then stands' && stay.every((x) => x === 'said, then stands'), 'the page that comes whole takes down the row its edge had put up, not the other edge\'s; RED: «couldn\'t load» stands over a window that has everything, till it is pressed', { over, across, stay });
  const jump = async (Of) => { const x = wholeRoad(Of, 300), all = x.v._fetchMessages; x.v._fetchMessages = async (from, n) => all.call(x.v, from, Math.min(n, 30)); const r = await x.v.jumpToIndex(200); return `${r} ${x.v._windowStart}-${x.v._windowEnd} ${x.list.cards.length}`; };
  const j = await jump(ChatView), rj = await jump(await viewWithout('jumpend', [['const end = from + msgs.length;', 'const end = asked;']]));
  ok(j === 'true 180-210 30' && rj === 'true 180-230 30', 'a jump by position whose page is shorter than asked: the window ends with it; RED: twenty cards below it are never asked for', { j, rj });
});
/** the page's needs cards with their toasts kept (`landSaid`), and with cures taken out */
const landSaid = globalThis.__landSaid = [];
const needsWithout = async (tag, edits = []) => { let src = anchored(read(NEEDS_JS), "import { escHtml, showToast } from './utils.js';", "import { escHtml } from './utils.js'; const showToast = (text) => { globalThis.__landSaid.push(text); };", 'the toast'); for (const [from, to] of edits) src = anchored(src, from, to, `${tag}: the cure in ${NEEDS_JS}`); return (await import(pathToFileURL(MU.write(NEEDS_JS, src, tag, { esm: true })).href)).NeedsCards; };
const KEPT = /^Asked before this conversation's record was kept/;
await leg('§8 «no record» is said only of the file\'s first line', async () => {
  const LIST = Array.from({ length: 250 }, (_, i) => ({ id: `s:u:${i}`, ts: T0 + i * 1000, role: 'assistant', content: [{ type: 'text', text: 'x' }] })), item = { id: 'ut-ask0000040', status: 'open', kind: 'action', urgency: 'normal', sessionKey: 'claude:y', origin: 'agent', by: 'agent', text: 'Ship it?', createdAt: T0 - 3 * 3600e3 };
  const ofPart = [{ id: 's:h:cut', ts: T0 - 1000, role: 'system', content: [{ type: 'text', text: 'x', say: 'earlier-not-here' }] }, ...LIST.slice(1)];
  /** the landing of an item filed before the list's first card; `gap` = the hub's word on where that list begins (undefined: it could not say), `start` = where the drawn window begins */
  const end = async (NC, gap, { Of = ChatView, list = LIST, start = 200, over = {} } = {}) => {
    landSaid.length = 0; let asks = 0;
    const x = viewOf(Of, { _gapMinimapActive: false, _total: 250, _windowStart: start, _windowEnd: 250, _messages: list.slice(start), _pinned: true, _lastNavAt: 0, app: { _inboxModel: { todos: { open: [item], resolved: [] } } }, _noteTailPress() { }, _scrollToBottom() { },
      async _fetchMessages(o, n) { return { messages: list.slice(o, o + n), at: o }; }, async _gapFetch(url) { if (/[?&]info=1&/.test(url)) asks++; return gap === undefined ? { ok: false, data: null, code: 'storage' } : { ok: true, data: { gap } }; }, ...over });
    const nc = Object.assign(new NC(x.v), { keys: () => ['claude:y'], render() { }, _cardOf: () => null, _onScreen: () => false, _dockMark() { return true; } });
    const r = await nc.land(item.id);
    return `${r} ${landSaid.map((s) => (KEPT.test(s) ? 'kept' : s === SAID.part ? 'unread' : s === 'The record that filed it is not drawn in this chat' ? 'unfound' : s)).join('|') || 'silent'} ${asks}`;
  };
  const NC = await needsWithout('said'), kept = { over: { _historyNotShown: true } }, unread = { over: { _historyNotLoadedEl: { isConnected: true } } };
  /** the conversation redrawn while the hub is asked, from a history read again (what was learned of the list is forgotten with it): the answer is of a list that is gone */
  const crossed = (times) => ({ over: { async _gapFetch() { if (times-- > 0) { this._gapRedraws = (this._gapRedraws || 0) + 1; this._gapForgets = (this._gapForgets || 0) + 1; } return { ok: true, data: { gap: null } }; } } });
  const told = [await end(NC, null), await end(NC, { tailStartLine: 0, ceiling: 'stamp' }), await end(NC, null, { start: 0 })], dark = [await end(NC, { tailStartLine: 6000 }), await end(NC, { tailStartLine: 6000 }, { start: 0 }), await end(NC, { tailStartLine: 0 }), await end(NC, undefined)], away = [await end(NC, null, kept), await end(NC, null, unread), await end(NC, null, { list: ofPart }), await end(NC, null, { list: ofPart, start: 0 })];
  ok(told.every((x) => x === 'end kept 1'), 'the hub says there is no older part, or that the list this window is drawn from begins at line 0: «asked before the record was kept»', told);
  ok(J(dark) === J(['null unfound 1', 'null unfound 1', 'null unfound 1', 'null unread 1']), 'its list begins further down the file, or nobody can say where (line 0 as the file stands now, with no list to go by), or it could not say: not known, and the sentence is not said', dark);
  const over = [await end(NC, null, crossed(1)), await end(NC, null, crossed(9))];
  ok(J(over) === J(['end kept 0', 'null unread 0']), 'the conversation drawn again while the hub was asked: the answer is of the list before it, so it is asked once more; drawn again under that one too, the sentence is not said: that part could not be loaded', over);
  ok(away.every((x) => x === 'null unfound 0'), 'a history kept back or not loaded (the list is the program\'s own output till then), a conversation whose earlier part is not here, in the window or on the page read: the same, and the hub is not asked', away);
  const red = {
    released: await end(await needsWithout('released', [['const fromFirst = async () => !cut && await view._listFromFirst?.();', 'const fromFirst = async () => true;']]), { tailStartLine: 6000 }),
    failed: await end(NC, undefined, { Of: await seekWithout('failed', [['gap = this._askStill(rec) && r.ok && r.data ? r.data.gap : undefined;', 'gap = r.data ? r.data.gap : null;']]) }),
    crossed: await end(NC, null, { ...crossed(9), Of: await seekWithout('crossed', [['gap = this._askStill(rec) && r.ok && r.data ?', 'gap = r.ok && r.data ?']]) }),
    kept: await end(NC, null, { ...kept, Of: await seekWithout('kept', [[' || this._historyNotShown || this._historyNotLoadedEl?.isConnected) return false;', ' || this._historyNotLoadedEl?.isConnected) return false;']]) }),
    unread: await end(NC, null, { ...unread, Of: await seekWithout('unread', [[' || this._historyNotLoadedEl?.isConnected) return false;', ') return false;']]) }),
    window: await end(await needsWithout('cutwindow', [['let cut = cutOff(view._messages);', 'let cut = false;']]), null, { list: ofPart, start: 0 }),
    page: await end(await needsWithout('cutpage', [['cut = cut || cutOff(page.messages);', '']]), null, { list: ofPart }),
  };
  ok(Object.values(red).every((x) => /^end kept /.test(x)), 'RED (as released; a failed ask, an answer crossed by a redraw, a history kept back, one not loaded, a missing part in the window, on the page): the false sentence', red);
});

// ── §8, the landing ──
const { filingLine, turnSpan } = (await import(pathToFileURL(path.join(REPO, FORYOU_JS)).href)).default, { leanRecord } = await import(pathToFileURL(path.join(REPO, NEEDS_JS)).href);
const secondOf = (line) => T0 - 9000000 + line * 1000;
/** A SAVED CONVERSATION of 9000 lines, a second a line, a record every fourth line: a person's turn every 400, the agent's cards between, its ask filed by the CLI at each line of `filed`.
 *  `twice` = [from, to, at]: the program wrote those lines once more at `at`, ids and times and all */
const savedOf = ({ filed = [], twice = null } = {}) => Array.from({ length: 2250 }, (_, k) => {
  const line = k * 4, own = twice && line >= twice[2] && line < twice[2] + twice[1] - twice[0] ? line - twice[2] + twice[0] : line;
  const m = { id: `s:u:L${own}`, uuid: `uuid-${own}`, srcLine: line, ts: secondOf(own), role: own % 400 ? 'assistant' : 'user', content: [{ type: 'text', text: 'x' }] };
  return filed.includes(own) ? { ...m, role: 'tool', toolName: 'Bash', toolCallId: `t${own}`, content: [{ type: 'tool_use', input: { command: 'vibespace-ask "Ship it?"' }, output: '' }] } : m;
});
const askAt = (line, over = {}) => ({ id: 'ut-ask0000040', status: 'open', kind: 'action', urgency: 'normal', sessionKey: 'claude:y', origin: 'agent', by: 'agent', text: 'Ship it?', createdAt: line === null ? secondOf(0) - 3 * 3600e3 : secondOf(line) + 1200, ...over });
const turnsOf = (saved) => saved.filter((m) => m.role === 'user').map((m) => ({ ts: m.ts, line: m.srcLine }));
const CUT_CARD = { id: 's:h:cut', ts: secondOf(0) - 1000, role: 'system', content: [{ type: 'text', text: 'x', say: 'earlier-not-here' }] };
await leg('§8 the record by the file\'s lines', async () => {
  /** the landing's read over that file: where it says the record is, and the pages it asked for */
  const find = async (fn, at, { saved = savedOf({ filed: [at] }), turns = turnsOf(saved), page = null, ...o } = {}) => {
    const reads = [];
    const readLines = async (line, count) => { reads.push(`${line}+${count}`); const to = Math.min(9000, line + count); const p = { from: line, to, rows: saved.filter((m) => m.srcLine >= line && m.srcLine < to).map((m) => ({ ...leanRecord(m), line: m.srcLine })) }; return page ? page(p, line) : p; };
    const r = await fn(askAt(at), readLines, { turns, until: secondOf(8996), ...o });
    return `${r && typeof r === 'object' ? `${r.id}@${r.line}` : r} ${reads.join(' ')}`;
  };
  const fromLine = (n) => (p) => ({ ...p, from: n, rows: p.rows.filter((r) => r.line >= n) });
  const above = await find(filingLine, 2404), last = await find(filingLine, 5996), before = await find(filingLine, null), span = turnSpan(askAt(2404), turnsOf(savedOf()));
  ok(above === 's:u:L2404@2404 1200+600 1800+600 2400+401' && last === 's:u:L5996@5996 4800+600 5400+601' && before === '-1 0+1' && span.from === 1200 && span.next === 2800, 'read from the last turn begun a quarter of an hour before the filing to the first turn after it, that one with it, and no line further: the asks filed at lines 2404 and 5996; one filed before the file\'s first line, which was read: no record', { above, last, before, span });
  // what a page may be instead: cut short (the hub's bound), begun lower than asked, failed; more pages than the bound; a map with no lines; a file whose earlier part is not here
  const cut = await find(filingLine, 2412, { turns: [{ ts: secondOf(1200), line: 2400 }], page: (p, line) => ({ ...p, to: line + 8, rows: p.rows.filter((r) => r.line < line + 8) }) });
  const low = await find(filingLine, null, { page: fromLine(40) }), none = await find(filingLine, 2404, { page: () => null }), threw = await find(filingLine, 2404, { page: () => { throw new Error('gone'); } }), short = await find(filingLine, null, { page: (p) => ({ ...p, holes: true }) });
  let ran = 0; const far = await find(filingLine, 5992, { turns: [{ ts: secondOf(0), line: 0 }], pages: 2, onCut: () => ran++ }), bare = await find(filingLine, 404, { turns: [{ ts: secondOf(404) }] }), newest = await find(filingLine, 8996);
  ok(cut === 's:u:L2412@2412 2400+600 2408+600 2416+600', 'pages that end before they were asked to, in the last turn of the map: read on from where each ended, until a record past the filing', cut);
  ok(low === 'null 0+1 1+600' && short === 'null 0+1' && [none, threw].every((x) => x === 'null 1200+600') && far === 'null 0+600 600+600' && ran === 1 && bare === 's:u:L404@404 0+600' && newest === 'null ',
    'a page that did not reach the first line, a file whose earlier part is not here, a read that failed, one that would take more pages than the bound (told apart: that part was not read), a filing later than all the page knows: not known, never «no record»; turns with no line: read from the first', { low, short, none, threw, far, ran, bare, newest });
  // a stretch the program wrote a second time, far below its first place and right behind it
  const twice = await find(filingLine, 2404, { saved: savedOf({ filed: [2404], twice: [1200, 2800, 4800] }) }), near = await find(filingLine, 2404, { saved: savedOf({ filed: [2404], twice: [2400, 2600, 2600] }) });
  const part = { saved: savedOf({ filed: [2404], twice: [800, 1200, 2800] }) }, tail = { saved: savedOf({ filed: [2404], twice: [800, 1200, 2408] }) }, ended = await find(filingLine, 2404, part), behind = await find(filingLine, 2404, tail), READ = '1200+600 1800+600 2400+600';
  ok(twice === above && near === above && ended === `s:u:L2404@2404 ${READ}` && behind === ended, 'a stretch written a second time, whole, right behind its first place, or a part of it that ends long before the filing, at the next turn or right behind the filing: the place it was first written at', { twice, near, ended, behind });
  // a map drawn of a file that was rewritten since: the line it names for the next turn stands above the filing now; a turn that went on for hours, and one whose older half is a stretch written again
  const old = { turns: [{ ts: secondOf(1200), line: 1200 }, { ts: secondOf(2800), line: 2400 }] }, hours = { turns: [{ ts: secondOf(0), line: 0 }], end: 9000 }, mixed = { turns: [{ ts: secondOf(2000), line: 2000 }], end: 9000, saved: savedOf({ filed: [4004], twice: [600, 2000, 4800] }) };
  // …a stretch of that very turn written again below the filing, which passes for the turn's older half; a map with no line at all; one whose turns stand below the filing now
  const same = { ...mixed, saved: savedOf({ filed: [5004], twice: [2400, 3400, 5200] }) }, passed = '5500+20 7250+20 6375+20 5500+600 6100+600';
  let above2 = 0; const fromFront = await find(filingLine, 5004, same), noTurn = await find(filingLine, 404, { turns: [{ ts: secondOf(404) }], end: 9000 }), below = await find(filingLine, 2404, { turns: [{ ts: secondOf(1200), line: 3000 }, { ts: secondOf(2800), line: 3400 }], onCut: () => above2++ });
  ok(fromFront === `s:u:L5004@5004 ${passed} 2000+600 2600+600 3200+600 3800+600 4400+600 5000+600` && noTurn === 's:u:L404@404 0+600' && below === 'null 3000+401' && above2 === 1, 'what the halves led to is older than any call of the item\'s: the turn is read from its front; no turn with a line: nothing is halved; the first page read begins past the filing: what stands above was not read, and that is told apart', { fromFront, noTurn, below, above2 });
  const long = [await find(filingLine, 2604, old), await find(filingLine, 5992, hours), await find(filingLine, 4004, mixed)];
  ok(long[0] === 's:u:L2604@2604 1200+600 1800+601 2401+600' && long[1] === 's:u:L5992@5992 4500+20 6750+20 5625+20 4500+600 5100+600 5700+600' && long[2] === 's:u:L4004@4004 5500+20 3750+20 2875+20 2875+600 3475+600', 'read on past a line of an old map until a record past the filing; a turn of hours passed by halves; a stretch written again in it is no proof of the time before it', long);
  // a record saved without a time (it is given the clock's at each reading); a call made before the turn its item was filed in; one name on two pages; a card the hub laid in, which stands on no line
  const change = (saved, line, over) => saved.map((m) => (m.srcLine === line ? { ...m, ...over } : m)), untimed = change(savedOf({ filed: [2404] }), 2008, { ts: secondOf(99999) }), named = change(change(savedOf({ filed: [2404] }), 2404, { id: 's:u:same' }), 1240, { id: 's:u:same' });
  const laidPage = (p) => ({ ...p, rows: p.rows.flatMap((r) => (r.line === 2404 ? [r, leanRecord({ id: 's:hub:1', ts: secondOf(2404) + 100, role: 'system', content: [] })] : [r])) });
  const odd = { untimed: await find(filingLine, 2404, { saved: untimed }), early: await find(filingLine, 2508, { saved: savedOf({ filed: [2388] }) }), named: await find(filingLine, 2404, { saved: named }), laid: await find(filingLine, 2404, { saved: savedOf(), page: laidPage }) };
  ok(odd.untimed === above && odd.early === 's:u:L2388@2388 1600+600 2200+601' && odd.named === 's:u:same@2404 1200+600 1800+600 2400+401' && odd.laid === above, 'a card with no time of its own ends no reading; a call two minutes before its item, above the next turn, is that item\'s; of two records of one name the one of the placed time; a card on no line is no place', odd);
  const src = read(FORYOU_JS), without = (tag, from, to) => MU.load(FORYOU_JS, anchored(src, from, to, `${tag}: the rule in ${FORYOU_JS}`), tag).filingLine;
  const reds = {
    firstline: await find(without('firstline', 'return first === 0 && !holes ? -1 : null;', 'return !holes ? -1 : null;'), null, { page: fromLine(40) }),
    holes: await find(without('holes', 'return first === 0 && !holes ? -1 : null;', 'return first === 0 ? -1 : null;'), null, { page: (p) => ({ ...p, holes: true }) }),
    firstplace: await find(without('firstplace', ' && tsOf(x) > since) { from', ') { from'), 2404, part),
    nearplace: await find(without('nearplace', 'const hit = own && rows.find((r) => r.id === own.id && tsOf(r) === tsOf(own));', 'const hit = own;'), 2404, { saved: savedOf({ filed: [2404], twice: [2400, 2600, 2600] }) }),
    onepage: await find(without('onepage', 'whole = p.rows.some((r) => tsOf(r) > at + SKEW_MS && tsOf(r) <= until);', 'whole = true;'), 2404),
    bound: await find(without('bound', 'whole = p.rows.some(', 'whole = line > next || p.rows.some('), 2604, old),
    halves: await find(without('halves', 'hi - line > 2 * page && ', 'false && '), 5992, hours),
    copied: await find(MU.load(FORYOU_JS, anchored(anchored(src, 'x >= since && ', '', 'copied: the turn\'s own time'), 'if (halved && hit !== undefined && ', 'if (false && ', 'copied: the second look'), 'copied').filingLine, 4004, mixed),
    ended: await find(without('ended', '.sort((a, b) => tsOf(a) - tsOf(b))', ''), 2404, part),
    behind: await find(without('behind', '.sort((a, b) => tsOf(a) - tsOf(b))', ''), 2404, tail),
    same: await find(without('same', 'if (halved && hit !== undefined && ', 'if (false && '), 5004, same),
    above: await (async () => { let n = 0; const r = await find(without('unreadabove', 'if (first !== 0) onCut?.();', ''), 2404, { turns: [{ ts: secondOf(1200), line: 3000 }, { ts: secondOf(2800), line: 3400 }], onCut: () => n++ }); return `${r} ${n}`; })(),
    untimed: await find(without('untimed', 'tsOf(r) > at + SKEW_MS && tsOf(r) <= until);', 'tsOf(r) > at + SKEW_MS);'), 2404, { saved: untimed }),
    early: await find(without('early', 'if (tsOf(x) <= at - FILED_WINDOW_MS && ', 'if (tsOf(x) <= at - SKEW_MS && '), 2508, { saved: savedOf({ filed: [2388] }) }),
    named: await find(without('named', 'r.id === own.id && tsOf(r) === tsOf(own)', 'r.id === own.id'), 2404, { saved: named }),
    laid: await find(without('laid', 'r.id != null && Number.isInteger(r.line)', 'r.id != null'), 2404, { saved: savedOf(), page: laidPage }),
  };
  ok(reds.firstline === '-1 0+1 1+600' && reds.holes === '-1 0+1', 'RED (the first line not asked for; the missing files not): «no record» though a part above was never read', [reds.firstline, reds.holes]);
  ok(reds.firstplace === 's:u:L1196@3196 2800+401' && reds.nearplace === 's:u:L2404@2604 1200+600 1800+600 2400+401', 'RED (the last turn in the file taken for the newest): a card that has nothing to do with the item; (the last of two places taken): the second place', [reds.firstplace, reds.nearplace]);
  ok(/^s:u:L(2396|2400)@/.test(reds.bound) && / 1800\+601$/.test(reds.bound) && reds.halves.split(' ').length === 11 && /^s:u:L5992@/.test(reds.halves) && /^s:u:L1996@6196 /.test(reds.copied), 'RED (the map\'s line believed): the last card above it; (a long turn read from its front): ten large pages for six asks; (any older time taken for a proof, and what it led to believed): a card of the stretch written again', [reds.bound, reds.halves, reds.copied]);
  ok(reds.ended === `s:u:L996@2996 ${READ}` && reds.behind === `s:u:L1196@2804 ${READ}` && reds.same === `s:u:L3396@6196 ${passed}` && reds.above === 'null 3000+401 0', 'RED (judged in the order of the file\'s lines): the copy\'s last card, twenty minutes older than the ask; (the halves believed): a card of the copy; (the lines above not told apart): nobody learns that they were not read', [reds.ended, reds.behind, reds.same, reds.above]);
  ok(reds.onepage === 's:u:L1796@1796 1200+600' && reds.untimed === 's:u:L2396@2396 1200+600 1800+600' && /^s:u:L2508@2508 /.test(reds.early) && /^s:u:same@1240 /.test(reds.named) && /^s:hub:1@undefined /.test(reds.laid), 'RED (one page taken for enough; a card with no time taken for a record past the filing; begun at the last turn; by the name alone; the laid card kept): another record than the one that filed it, and no word of doubt', reds);
});
await leg('§8 every asker lays a page where the answer says it begins', async () => {
  // the ask itself: the place of the first card by the hub's own word, else where it was asked for; a page below the hub's list is refused by name, on both of its forms, and is no empty page
  const said = async (CV, body, status = 200) => { const v = Object.assign(Object.create(CV.prototype), { _total: 10, _getSessionIds: () => ({ backend: 'claude', backendSessionId: 'x', cwd: '/w' }) }), f0 = globalThis.fetch;
    globalThis.fetch = async () => ({ ok: status < 400, status, json: async () => { if (body === null) throw new Error('no such body'); return body; } });
    try { const p = await v._fetchMessages(5, 5); return `${p.messages.length} from ${p.at}`; } catch (e) { return [e.code || e.message, e.bare, e.floor && e.floor.at, e.total].filter((x) => x != null).join(' '); } finally { globalThis.fetch = f0; } };
  const two = { messages: [{}, {}], total: 9 }, below = { messages: [], total: 300, refused: 'history-floor', first: 40, historyFloor: { at: 40, line: 9 } }, g = [await said(ChatView, two), await said(ChatView, { ...two, first: 7 }), await said(ChatView, below), await said(ChatView, { error: 'x', code: 'history-floor' }, 409), await said(ChatView, { error: 'x', code: 'other' }, 409), await said(ChatView, null, 409)];
  const empty = await said(await viewWithout('floorempty', [['if (data && data.refused === HISTORY_FLOOR) throw floorRefusal(data, known);', '']]), below), number = await said(await viewWithout('floorbare', [['if (res.status === 409 && ', 'if (false && ']]), { error: 'x', code: 'history-floor' }, 409);
  ok(J(g) === J(['2 from 5', '2 from 7', 'history-floor false 40 300', 'history-floor true', 'Server error 409', 'Server error 409']) && empty === '0 from 40' && number === 'Server error 409', 'the answer\'s place, and the refusal by its name (what was said with it kept); RED (not read): an empty page, which reads as «No earlier messages»; (its bare form not read): a number', { g, empty, number });
  // a jump by position: the asked card is found among what came by the answer's own place, and the window begins there
  const jumped = async (Of, to = 200) => { const x = wholeRoad(Of, 300, null, 190), r = await x.v.jumpToIndex(to); return `${r} ${x.seen.landed.map((c) => c.dataset.msgId).join()} ${x.v._windowStart}-${x.v._windowEnd} ${x.seen.said.length}`; };
  const j = [await jumped(ChatView), await jumped(ChatView, 185)], rj = [await jumped(await viewWithout('placeasked', [[': targetIdx - from;', ': targetIdx - start;']])), await jumped(await viewWithout('startasked', [['this._windowStart = from;', 'this._windowStart = start;']]))];   // stale-pins: kept — the red copy's own text
  ok(j[0] === 'true s:u:200 190-230 0' && j[1] === 'false  250-300 1' && rj[0] === 'true s:u:210 190-230 0' && rj[1] === 'true s:u:200 180-230 0', 'a jump to card 200 answered from card 190 on: that card, in a window that begins at 190; to one that lies before the answer: the pane stays, and it is said. RED (by what was asked): the tenth card after it; a window that says ten cards more than it has', { j, rj });
  // the way back to the newest, counted too short by the page: the refusal says how long the list is
  const tail = async (Of, word = { total: 300 }) => { const asks = [], x = wholeRoad(Of, 250); Object.assign(x.v, { _releaseTailHold() { }, _forceScrollToBottom() { }, async _fetchMessagePage(o, n) { asks.push(`${o}+${n}`); if (o + n <= 260) throw Object.assign(new Error('below'), { code: 'history-floor', ...word }); const at = Math.max(o, 260); return { messages: Array.from({ length: o + n - at }, (_, i) => ({ id: `s:u:${at + i}`, ts: T0 })), at, total: 300 }; } }); const r = await x.v.jumpToBottom(); return `${r} ${asks.join()} ${x.v._windowStart}-${x.v._windowEnd} ${x.seen.said.length}`; };
  const t2 = [await tail(ChatView), await tail(ChatView, {})], rt = [await tail(await viewWithout('tailfloor', [['if (e?.code === HISTORY_FLOOR && Number.isFinite(e.total)) return { messages: [], at: start, total: e.total }; throw e;', 'throw e;']])), await tail(await viewWithout('tailasked', [['({ messages: msgs, at: start } = page);', 'msgs = page.messages;']]))];
  ok(t2[0] === 'true 200+50,250+50 260-300 0' && t2[1] === 'false 200+50 200-250 1' && rt[0] === 'false 200+50 200-250 1' && rt[1] === 'true 200+50,250+50 250-290 0', 'the way back to the newest where the hub\'s list begins later than the whole page: asked again by the length the refusal says, and laid where that answer begins; refused with no length: said. RED: «couldn\'t load the latest» at every press; a window ten cards off', { t2, rt });
  // the needs card's walk: rows a minute apart, the list begins at `first`, `half` = the hub answers half of what it was asked
  const rows = Array.from({ length: 600 }, (_, i) => ({ id: `r${i}`, ts: T0 + i * 60000, role: 'assistant', content: [] })), filed = (i) => askAt(0, { createdAt: rows[i].ts + 500 }), { filingIndex } = (await import(pathToFileURL(path.join(REPO, FORYOU_JS)).href)).default;
  const walk = async (fn, place, [start, end], first = 0, half = false) => { const reads = [], lean = rows.map(leanRecord), r = await fn(filed(place), async (o, n) => { reads.push(`${o}+${n}`); if (o + n <= first) throw new Error('below'); const at = Math.max(o, first); return { rows: lean.slice(at, half ? at + n / 2 : o + n), at }; }, { first: 0, start, end, total: 600, rows: lean.slice(start, end) }); return `${r} ${reads.join()}`; };
  const DOWN = [300, 350], UP = [500, 550], w = [await walk(filingIndex, 460, DOWN, 400), await walk(filingIndex, 560, DOWN, 400), await walk(filingIndex, 400, UP, 350), await walk(filingIndex, 200, UP, 350), await walk(filingIndex, 400, UP, 0, true), await walk(filingIndex, 405, DOWN, 400)], plain = [await walk(filingIndex, 460, DOWN), await walk(filingIndex, 400, UP)];
  ok(J(w) === J(['460 350+200', '560 350+200,550+50', '400 300+200', 'null 300+200,150+200', 'null 300+200', 'null 350+200']) && J(plain) === J(['460 350+200', '400 300+200']), 'the needs card\'s walk to the record that filed an item: down over a stretch the list no longer has, and up to where it begins; what lies above that is not known, never «no record»; a page that ends before the records already read is no road either, nor one whose first card is less than a quarter of an hour older than the item (the call that filed it may stand in the stretch that was not read); a list from its first card on: the same as ever', { w, plain });
  const src = read(FORYOU_JS), other = (tag, from, to) => MU.load(FORYOU_JS, anchored(src, from, to, `${tag}: the place in ${FORYOU_JS}`), tag).filingIndex;
  const rw = [await walk(other('walkgap', 'if (p.at !== from) { ctx = []; got = []; base = p.at; gap = true; }', ''), 460, DOWN, 400), await walk(other('walkon', 'from = p.at + rs.length;', 'from += rs.length;'), 560, DOWN, 400), await walk(other('walkup', 'top = p.at;', 'top = from;'), 400, UP, 350), await walk(other('walkshort', ' || p.at + rs.length !== top) return null;', ') return null;'), 400, UP, 0, true), await walk(other('walkcall', 'if (gap && !named(got) && !(t1 && t1 <= at - FILED_WINDOW_MS)) return null;', ''), 405, DOWN, 400)];   // stale-pins: kept — the red copy's own text
  ok(rw[0] === '410 350+200' && rw[1] === '610 350+200,500+100' && rw[2] === '350 300+200' && rw[3] === '399 300+200' && rw[4] === '405 350+200', 'RED (each place by what was asked): fifty cards off, one past the list\'s end, fifty off; (the gap not seen): the last card before it; (the call not thought of): the card at the filing, as if it were proved', rw);
  // …and where that walk starts from the list's end, of a window drawn by its lines
  const starts = async (NC) => { const v = { _floorAt: () => 0, _teleported: true, _total: 300, _messages: [], async _fetchMessages(o, n) { const at = Math.max(o, 250); return { messages: rows.slice(at, o + n), at }; } }; return Object.assign(Object.create(NC.prototype), { view: v, _aboveList: () => false, _records: () => [] })._anchorIndex(filed(270)); };
  const at0 = await starts(await needsWithout('startplace')), rs0 = await starts(await needsWithout('startasks', [['({ rows, at: start } = await readPage(start, total - start));', '({ rows } = await readPage(start, total - start));']]));
  ok(at0 === 270 && rs0 === 120, 'the walk\'s start at the list\'s end, answered from card 250 on: the record is card 270; RED: card 120', { at0, rs0 });
});
/** THE LANDING of an item filed at line `at`, over the REAL view's own roads: the hub's list begins at line `from` of the file (0: it holds the file whole), its last fifty cards drawn, the reader at the end. `answer(what, n)` = the hub's
 *  reply in place of the true one (undefined: the true one); `box` false: what is landed on has no box; `acted` = the reader wheels while that ask is out; `listFails` = a page of the list cannot be read; `mapped` = the page's map is drawn
 *  before the press ('late': it is asked, and comes behind the first page of the list); `mapOf` = what it says otherwise; `crossed` = the asks under which the conversation is drawn anew, one each time, its map gone with it and asked for by that drawing unless `asks` is false (it drew what is no list of the hub's); `sameMs` = that act is stamped in the landing's own millisecond; `slow` = the ask of the map that takes its time (the first, the second); `item` = the item's own facts; `over` = the view's */
const landOn = async (NC, at, { Of = ChatView, from = 6000, filed = [at], answer = null, box = true, acted = null, listFails = false, mapped = false, mapOf = {}, crossed = [], asks = true, slow = 0, sameMs = false, item = {}, over = {} } = {}) => {
  const saved = savedOf({ filed }), held = saved.filter((m) => m.srcLine >= from), out = { asks: [], shown: [], marks: 0, navs: [], ends: 0, back: 0, lists: 0 }, it = askAt(at, item), open = it.status === 'open';
  landSaid.length = 0;
  let comes, maps = 0; const came = new Promise((r) => { comes = r; }), cuts = [...crossed], tick = () => new Promise((r) => setTimeout(r, 3));
  // THE READER'S ACT IS LATER THAN THE LANDING'S MARK WHATEVER THE CLOCK SAYS (主开发 r17872): only a LATER stamp counts, and a wait of 3 ms does not make one. Node counts a
  // timer from its loop's own last look at the clock, so behind 3 ms of work it is due at once, in the mark's own millisecond (the hosted runner, once: the record's page came down on the reader)
  const acts = async (v) => { await tick(); v._lastPositionAt = sameMs ? v._lastNavAt : Date.now() + 1; await tick(); };
  const x = viewOf(Of, { _gapMinimapActive: false, _gapMapFile: null, _total: held.length, _windowStart: held.length - 50, _windowEnd: held.length, _messages: held.slice(-50), _elements: new Map(), _pinned: true, _chatMinimap: fileMap(), _lastNavAt: 0,
    app: { _inboxModel: { todos: { open: open ? [it] : [], resolved: open ? [] : [it] } } }, _noteUserNav(via) { out.navs.push(via); this._lastNavAt = Date.now(); }, _noteTailPress() { }, _scrollToBottom() { out.ends++; }, async jumpToBottom() { out.back++; this._teleported = false; return true; }, _updateRuns() { },
    _onCreateMessage(m) { const el = new Card({ msgId: m.id, ts: m.ts, line: m.srcLine }); this._messageList.appendChild(el); this._elements.set(m.id, el); this._messages.push(m); },
    async _fetchMessages(o, n) { out.lists++; if (listFails) throw new Error('storage'); if (mapped === 'late') { comes(); await tick(); } if (acted === 'list') await acts(this); return { messages: held.slice(o, o + n), at: o }; },
    async _gapFetch(url) {
      const q = new URLSearchParams(url.split('?')[1]), line = Number(q.get('startLine')), what = q.get('info') === '1' ? 'info' : q.get('fullturnmap') === '1' ? 'map' : line, to = Math.min(9000, line + Number(q.get('count')));
      out.asks.push(what);
      if (what === 'map' && ++maps === slow) await tick();
      if (what === 'info' && mapped === 'later') setTimeout(comes, 3);
      if (what === 'map' && (mapped === 'late' || mapped === 'later')) await came;
      if (cuts[0] === what) { cuts.shift(); this._gapRedraws = (this._gapRedraws || 0) + 1; this._forgetResident(); if (asks) this._initGapMinimap(); }
      if (acted === what) await acts(this);
      const own = answer ? answer(what, out.asks.length, out) : undefined;
      if (own !== undefined) return own;
      if (!from) return { ok: true, data: { gap: null } };   // a file the hub holds whole has no older part, no map and no page by its lines
      if (what === 'info') return { ok: true, data: { gap: { tailStartLine: from, totalLines: 9000 } } };
      if (what === 'map') return { ok: true, data: { fullTurns: turnsOf(saved), firstTs: secondOf(0), lastTs: secondOf(8996), tailStartLine: from, totalLines: 9000, ceiling: 'stamp', file: 'the-file', ...mapOf } };
      return { ok: true, data: { fromLine: line, toLine: to, tailStartLine: from, totalLines: 9000, file: 'the-file', messages: saved.filter((m) => m.srcLine >= line && m.srcLine < to) } };
    }, ...over });
  const nc = Object.assign(new NC(x.v), { keys: () => ['claude:y'], render() { }, _cardOf: () => null, _onScreen: (id) => x.v._elements.has(id), _dockMark() { out.marks++; return true; }, _show(el) { if (box) out.shown.push(Number(el.dataset.line)); return box; } });
  const land = async (what = it) => { const r = await nc.land(what); clearTimeout(x.v._cvRestoreTimer); clearTimeout(x.v._jumpGuardTimer); return r; };
  if (mapped) { const p = x.v._initGapMinimap({ press: true }); if (mapped === true) await p; }
  const res = await land();
  return { ...x, ...out, out, land, res, said: landSaid.join(' | '), kept: x.list.wiped === 0 };
};
const NO_BOX = 'The record that filed it is not drawn in this chat';
await leg('§8 the landing looks before it moves', async () => {
  const NC = await needsWithout('looks'), hit = await landOn(NC, 2404), by = await landOn(NC, 2404, { mapped: true }), inside = await landOn(NC, 7004), before = await landOn(NC, null), whole = await landOn(NC, null, { from: 0 });
  ok(hit.res === 'record' && hit.shown.join() === '2404' && hit.said === '' && hit.v._teleported === true && hit.asks.join() === 'info,map,1200,1800,2400,2104' && hit.navs.join() === 'jumpToAsk' && hit.out.ends === 0 && hit.out.marks === 1, 'an ask filed above the list: read by the file\'s lines, then the page round its record is drawn and that record shown; the strip, where it is answered, is marked', { res: hit.res, shown: hit.shown, said: hit.said, asks: hit.asks, navs: hit.navs, marks: hit.out.marks });
  ok(by.res === 'record' && by.asks.join() === 'map,1200,1800,2400,2104' && by.lists === 0, 'the page\'s map says the record lies above the list: no page of the list is read for it', { asks: by.asks, lists: by.lists });
  ok(inside.res === 'record' && inside.shown.join() === '7004' && inside.asks.length === 0 && inside.v._teleported === false && inside.v._windowStart === 231, 'one that stands in the list: by its place there, as before', { res: inside.res, shown: inside.shown, asks: inside.asks, at: inside.v._windowStart });
  ok(before.res === 'end' && KEPT.test(before.said) && before.asks.join() === 'info,map,0' && before.kept && whole.res === 'end' && KEPT.test(whole.said) && whole.asks.join() === 'info', 'filed before the file\'s first line, which was read; the same where the hub holds the file whole: said, at the end', [before, whole].map((x) => [x.res, x.said, x.asks]));
  const failed = { ok: false, data: null, code: 'storage' }, noPage = { answer: (what) => (what === 2400 ? failed : undefined) }, unread = { answer: (what) => (what === 0 ? failed : undefined) }, fewer = { answer: (what) => (what === 0 ? { ok: true, data: { fromLine: 0, toLine: 1, tailStartLine: 6000, messages: [CUT_CARD, savedOf()[0]] } } : undefined) };
  const stays = (x) => x.res === null && x.kept && x.v._windowStart === x.v._total - 50 && x.out.ends === 0 && x.out.back === 0;
  const dark = [await landOn(NC, 2404, noPage), await landOn(NC, null, unread), await landOn(NC, 2404, { answer: (what) => (what === 'map' ? failed : undefined) }), await landOn(NC, 2404, { from: 0, listFails: true })];
  ok(dark.every((x) => stays(x) && x.said === SAID.part && x.out.marks === 1), 'a page above that cannot be read, the file\'s first page, the map, a page of the list of a file the hub holds whole: nothing moves, the strip is marked, and it is said that the part could not be loaded', dark.map((x) => [x.res, x.said, x.out.marks, x.asks]));
  const away = [await landOn(NC, null, fewer), await landOn(NC, 2404, { over: { _historyNotShown: true } })];
  ok(away.every((x) => stays(x) && x.said === NO_BOX && x.out.marks === 1) && away[1].asks.length === 0, 'an earlier file of the conversation that is not here; a history kept back that is on its way (the file is not asked: that history draws the window anew): nothing moves, and it is said that the record is not drawn here', away.map((x) => [x.res, x.said, x.asks]));
  const old = await landOn(NC, null, { item: { status: 'done', resolvedBy: 'replied', resolvedAt: T0 } }), noList = await landOn(NC, 2404, { listFails: true });
  ok(stays(old) && old.said === NO_BOX && old.out.marks === 0 && noList.res === 'record' && noList.said === '' && noList.asks.join() === 'map,1200,1800,2400,2104', 'an ANSWERED item with no record: the reader stays, and it is said; a page of the list that cannot be read: the file says where the record stands', { old: [old.res, old.said, old.out.ends], noList: [noList.res, noList.said, noList.asks] });
  const again = await hit.land();
  ok(again === 'record' && hit.out.shown.join() === '2404,2404' && hit.out.back === 0 && hit.out.asks.length === 6 && hit.out.marks === 2, 'pressed again on that page: its record is shown again and the strip marked again, and nothing is read', { again, shown: hit.out.shown, back: hit.out.back, asks: hit.out.asks, marks: hit.out.marks });
  // …and a record the file holds twice: the hub shows the lower place (its word `landed`), and that is what the next press looks for
  const TWICE = { answer: (what) => (what === 2104 ? { ok: true, data: { fromLine: 4904, toLine: 5504, landed: 5204, tailStartLine: 6000, totalLines: 9000, file: 'the-file', messages: savedOf({ filed: [2404], twice: [2400, 2600, 5200] }).filter((m) => m.srcLine >= 4904 && m.srcLine < 5504) } } : undefined) };
  const pair = async (N) => { const x = await landOn(N, 2404, TWICE), n = x.out.asks.length; return `${x.res} ${await x.land()} ${x.out.shown.join()} ${x.out.asks.length - n}`; };
  const low = await pair(NC), first1 = await pair(await needsWithout('asked-line', [['this._lineHit = { ...hit, line: asked.line, filing };', 'this._lineHit = { ...hit, filing };']]));
  ok(low === 'record record 5204,5204 0' && !first1.endsWith(' 0'), 'a record that stands at two places: its lower one is shown, and pressed again it is shown with nothing read; RED (the line asked for kept): the second press reads the file again', { low, first1 });
  // a reader on a page read by its lines presses another item: the list is read from its end while that page stays, and only a record that was found takes them off it
  const other = { id: 'ut-ask0000041', createdAt: secondOf(8900) + 1200 }, far = async (N) => { const x = await landOn(N, 2404, { filed: [2404, 8900] }), wiped = x.list.wiped, none = await x.land(askAt(null, { id: 'ut-ask0000042', status: 'done' })), stood = x.v._teleported === true && x.list.wiped === wiped && x.out.back === 0; const r = await x.land({ ...askAt(8900), ...other }); return `${none} ${stood} ${landSaid.join(' | ')} ${r} ${x.out.shown.join()} ${x.v._teleported} ${x.out.back}`; };
  const jumped = await far(NC), rows = await far(await needsWithout('slab', [['if (view._teleported) { // a page drawn by its lines', 'if (false) { // a page drawn by its lines']]));
  ok(jumped === `null true ${NO_BOX} record 2404,8900 false 0` && rows === `null true ${NO_BOX} record 2404,8900 true 0`, 'from a page read by its lines: an item with no record leaves them on it; one of the list\'s last fifty opens the list at its place, with no way over the live end. RED (the window that page replaced taken for loaded): the list\'s own record is drawn as a page of old lines', { jumped, rows });
  // …one whose record stands a few lines below that page (round 731): the page ends before its line, so its own is read, and the card drawn last is not taken for it
  const below = async (o) => { const x = await landOn(NC, 2404, { filed: [2404, 2724], ...o }), n = x.out.asks.length, r = await x.land(askAt(2724, { id: 'ut-ask0000044' })); return `${x.res} ${r} ${x.out.shown.join()} ${landSaid.join('|')} ${x.out.asks.slice(n).join()}`; };
  const next = await below({}), taken2 = await below({ Of: await seekWithout('neighbour', [['if (el && match.id && Number(el.dataset?.line) !== line && el !== byId()) el = null;', '']]) });
  ok(next === 'record record 2404,2724  1600,2200,2424' && taken2 === 'record record 2404,2700  1600,2200', 'an item recorded just below the page another one opened: its own page is read and its record shown; RED (the last card drawn, at most 50 lines above, taken for it): a card that has nothing to do with it, shown as its own', { next, taken2 });
  // …and behind a fresh reading the card before the line does stand for a record that draws none: shown, at each press
  const undrawn = { answer: (what) => (what === 2104 ? { ok: true, data: { fromLine: 2104, toLine: 2704, tailStartLine: 6000, totalLines: 9000, file: 'the-file', messages: savedOf().filter((m) => m.srcLine >= 2104 && m.srcLine < 2704 && m.srcLine !== 2404) } } : undefined) };
  const beside = await landOn(NC, 2404, undrawn), twice = await beside.land(), none2 = await landOn(NC, 2404, { ...undrawn, Of: await seekWithout('nobody', [[' : this._nearestElByTs(match.ts)) || this._gapElForLine(line);', ' : this._nearestElByTs(match.ts));']]) });
  ok(beside.res === 'record' && twice === 'record' && beside.out.shown.join() === '2400,2400' && beside.said === '' && none2.res === null && none2.said === NO_BOX, 'a record that its own page draws as nothing: the card before it, the second time too; RED: «not drawn», on a page that holds its place', { beside: [beside.res, twice, beside.out.shown, beside.said, beside.out.asks], none: [none2.res, none2.said] });
  // a row of the window's edge («couldn't load more messages») goes with the window that a jump by a line replaces
  const swept = async (Of) => { const x = await landOn(NC, 2404, { Of, over: { _historyStatusAbout: 'above', _hideHistoryStatus() { this._historyStatusAbout = null; } } }); return `${x.v._teleported} ${x.v._historyStatusAbout}`; }, gone2 = await swept(ChatView), hangs = await swept(await seekWithout('edgerow', [["    this._edgeWhole?.();\n    this._clearWheelCarry?.('teleport');", "    this._clearWheelCarry?.('teleport');"]]));
  ok(gone2 === 'true null' && hangs === 'true above', 'the row of an edge goes with its window; RED: its Retry stands over the page of old lines, and lays cards of the list above them', { gone2, hangs });
  // a waiting question whose row names its line and no place in the list (none, or −1 as the hub writes it); one whose line's page comes with no card: the search goes on
  const row = { requestId: 'r1', msgId: 's:u:L2404', msgIndex: null, line: 2404, at: secondOf(2404) }, own = await landOn(NC, 2404, { item: { action: { type: 'main-ask', requestId: 'r1' } }, over: { _pendingAsks: [row] } }), placed = await landOn(NC, 7004, { item: { action: { type: 'main-ask', requestId: 'r1' } }, over: { _pendingAsks: [{ ...row, msgId: 's:u:L7004', msgIndex: 251, line: 7004 }] } });
  const minus = await landOn(NC, 2404, { item: { action: { type: 'main-ask', requestId: 'r1' } }, over: { _pendingAsks: [{ ...row, msgIndex: -1 }] } });
  const lost = { answer: (what) => (what === 3304 ? { ok: true, data: { fromLine: 3304, toLine: 3904, tailStartLine: 6000, messages: [] } } : undefined), item: { action: { type: 'main-ask', requestId: 'r1' } }, over: { _pendingAsks: [{ ...row, msgId: 's:u:gone', line: 3604 }] } }, second = await landOn(NC, 2404, lost), first = await landOn(await needsWithout('firstrung', [['last ? unfound() : undefined', 'unfound()']]), 2404, lost);
  ok(minus.res === 'record' && minus.asks.join() === '2104' && minus.lists === 0 && second.res === 'record' && second.shown.join() === '2404' && second.said === '' && second.asks.join() === '3304,info,map,1200,1800,2400,2104' && first.res === null && first.said === NO_BOX, 'its place written as −1: the same; a line whose page holds no card: the record is looked for; RED: given up at that line', { minus: [minus.res, minus.asks], second: [second.res, second.shown, second.asks], first: [first.res, first.said] });
  const others = { ...lost, answer: null }, third = await landOn(NC, 2404, others), taken = await landOn(await needsWithout('anycard', [['got && !last && hit.id != null && !view._searchCardEl(hit.id) ? null : got;', 'got;']]), 2404, others);
  ok(third.res === 'record' && third.shown.join() === '2404' && third.said === '' && third.out.back === 1 && taken.res === 'record' && taken.shown.join() === '3604', 'a line whose page holds other cards, none of the question\'s name: the reader is put back and the record is looked for; RED: the card that stands at that line is shown for it', { third: [third.res, third.shown, third.said, third.asks, third.out.back], taken: [taken.res, taken.shown] });
  ok(own.res === 'record' && own.shown.join() === '2404' && own.asks.join() === '2104' && own.lists === 0 && placed.res === 'record' && placed.asks.length === 0, 'a waiting question whose row names its own line: that line, and nothing is searched; one with a place in the list: by its place', { own: [own.res, own.asks, own.lists], placed: [placed.res, placed.asks] });
  const red = {
    released: await landOn(await needsWithout('released2', [['const at = await this._anchorLine(item, gone, read);', 'const at = null;']]), 2404),
    unknown: await landOn(await needsWithout('unknown', [['if (at === -1) {', 'if (!at || at === -1) {']]), 2404, noPage),
    fewer: await landOn(await needsWithout('fewer', [["holes: p.messages.some((m) => m?.content?.[0]?.say === 'earlier-not-here')", 'holes: false']]), null, fewer),
    silent: await landOn(await needsWithout('silent', [['if (idx !== -1 || !isCard) return unfound();', '']]), null, { item: { status: 'done', resolvedBy: 'replied', resolvedAt: T0 } }),
    words: await landOn(await needsWithout('words', [["else read[p?.miss === 'crossed' ? 'crossed' : 'failed'] = true;", "else if (p?.miss === 'crossed') read.crossed = true;"]]), 2404, noPage),
    walked: await landOn(await needsWithout('walked', [['&& !this._aboveList(item)) idx', ') idx'], ["if (this._aboveList(item)) throw new Error('above the list');", '']]), 2404, { mapped: true }),
    kept: await landOn(await needsWithout('kept2', [[' || view._historyNotShown) return null;', ') return null;']]), 2404, { over: { _historyNotShown: true } }),
    searched: await landOn(await needsWithout('searched', [['if (ask && Number.isInteger(ask.line)', 'if (false && Number.isInteger(ask.line)']]), 2404, { item: { action: { type: 'main-ask', requestId: 'r1' } }, over: { _pendingAsks: [row] } }),
  };
  ok(red.released.res === null && red.released.said === NO_BOX && red.unknown.res === 'end' && KEPT.test(red.unknown.said) && red.fewer.res === 'end' && KEPT.test(red.fewer.said), 'RED (the file not read; a failed read taken for «no record»; the missing file not looked at): not found, though it stands in the file; «asked before the record was kept», where that is not known', [red.released, red.unknown, red.fewer].map((x) => [x.res, x.said]));
  ok(red.silent.res === 'end' && red.silent.said === '' && red.silent.out.ends === 1 && red.words.said === NO_BOX && red.walked.lists === 4 && red.kept.v._teleported === true && red.searched.asks.length === 6, 'RED (an answered item taken to the live end, as released: no word; a read that failed said as one that found nothing; the list walked for a record above it; a kept-back history not waited for: its coming takes the page away; the row\'s line not read: the file searched)', { silent: [red.silent.res, red.silent.said, red.silent.out.ends], words: red.words.said, walked: [red.walked.lists, red.walked.asks], kept: red.kept.res, searched: red.searched.asks });
  const two = await landOn(await needsWithout('again', [['const drawn = view._teleported && this._lineHit?.filing === filing ?', 'const drawn = false ?']]), 2404); await two.land();
  ok(two.out.asks.length > 6, 'RED (the landed record not looked for): the second press reads the file again', { asks: two.out.asks });
});
await leg('§8 what the landing waits for, and what crosses it', async () => {
  const NC = await needsWithout('waits'), byMap = '1200,1800,2400,2104', on = (x) => [x.res, x.shown, x.said, x.asks, x.lists], right = (x, asks, lists, at = '2404') => x.res === 'record' && x.shown.join() === at && x.said === '' && x.asks.join() === asks && (lists === undefined || x.lists === lists);
  // the page's map comes while the list is read; its ask had failed before the press; it fails again
  const failed = { ok: false, data: null, code: 'storage' }, before = { over: { _gapProbeFailed: { code: 'storage' } } }, late = await landOn(NC, 2404, { mapped: 'late' }), retried = await landOn(NC, 2404, before), twice = await landOn(NC, 2404, { ...before, answer: (what) => (what === 'map' ? failed : undefined) });
  const rl = await landOn(await needsWithout('lateread', [["if (this._aboveList(item)) throw new Error('above the list');", '']]), 2404, { mapped: 'late' }), rr = await landOn(await needsWithout('nomap', [['if (view._gapProbeFailed) read.probe = Promise.resolve(view._mapAsked?.()).catch(() => { });', '']]), 2404, before);
  ok(right(late, `map,${byMap}`, 1) && right(retried, `map,${byMap}`, 1) && twice.res === null && twice.said === SAID.part && twice.asks.join() === 'map,info', 'the map that comes while the list is read ends that walk after its first page; one that failed before the press is asked again beside that page, once', { late: on(late), retried: on(retried), twice: on(twice) });
  ok(rl.lists === 4 && rr.lists === 4, 'RED (the map looked at only at the start; a failed one left): the whole list is read for a record above it', [on(rl), on(rr)]);
  // a machine that does not answer the map holds up no record the list has: how many pages of the list were read by the time it says no
  const mute = async (N) => { let seen = null; const x = await landOn(N, 7004, { ...before, answer: (what, _, out) => (what === 'map' ? new Promise((r) => setTimeout(() => { seen = out.lists; r(failed); }, 20)) : undefined) }); await new Promise((r) => setTimeout(r, 30)); return `${x.res} ${x.shown.join()} ${seen > 0 ? 'meanwhile' : 'behind it'}`; };
  const m1 = await mute(NC), rm1 = await mute(await needsWithout('mapfirst', [['if (view._gapProbeFailed) read.probe = Promise.resolve(view._mapAsked?.()).catch(() => { });', 'if (view._gapProbeFailed) await (read.probe = Promise.resolve(view._mapAsked?.()).catch(() => { }));']]));
  ok(m1 === 'record 7004 meanwhile' && rm1 === 'record 7004 behind it', 'the map asked again and not answered yet: the list is read meanwhile, and its record shown; RED: nothing is read till the machine has answered', [m1, rm1]);
  // the reader leaves while the list is read
  const left = await landOn(NC, 2404, { acted: 'list' }), rleft = await landOn(await needsWithout('readon', [["if (stale()) throw new Error('the landing is over');", '']]), 2404, { acted: 'list' });
  ok(left.res === null && left.said === '' && left.lists === 1 && left.asks.length === 0 && rleft.lists === 4, 'the reader moves while a page of the list is on its way: no further page is asked, and nothing is said; RED: the list is read to its first card for nobody', [on(left), on(rleft)]);
  // the page's own probe is still out when the list has been read; the conversation is drawn anew while the map is on its way, with a map of its own on the way then, and with none
  const slowly = await landOn(NC, 2404, { mapped: 'later' }), anew = await landOn(NC, 2404, { crossed: ['map'], slow: 2 }), nomap = await landOn(NC, 2404, { crossed: ['map'], asks: false });
  const noWait = ['const out = async () => { while (this._gapMinimapLoading && this._gapMinimapWait) await this._gapMinimapWait; };', 'const out = async () => { };'], blind = ['else if ((view._gapRedraws || 0) !== read.redraws) read.crossed = true;', ''];
  const rsl = await landOn(NC, 2404, { mapped: 'later', Of: await seekWithout('nowait', [noWait]) }), ra = await landOn(await needsWithout('blind', [blind]), 2404, { crossed: ['map'], slow: 2, Of: await seekWithout('nowait2', [noWait]) }), rn2 = await landOn(await needsWithout('blind2', [blind]), 2404, { crossed: ['map'], asks: false });
  ok(right(slowly, `map,info,${byMap}`, 4) && right(anew, `info,map,map,${byMap}`, 4) && right(nomap, `info,map,info,map,${byMap}`, 8), 'a map still on its way is waited for, the one of a conversation drawn anew too; where that drawing asked for none, the landing looks once more over what stands now', { slowly: on(slowly), anew: on(anew), nomap: on(nomap) });
  ok([rsl, ra, rn2].every((x) => x.res === null && x.said === NO_BOX), 'RED (not waited for; the drawing not looked at): «not drawn», where nobody looked', [on(rsl), on(ra), on(rn2)]);
  // an old map whose turns stand below the filing now: the lines above them were not read
  const lower = { mapped: true, mapOf: { fullTurns: [{ ts: secondOf(1200), line: 3000 }, { ts: secondOf(2800), line: 3400 }] } }, deep = await landOn(NC, 2404, lower), rd = await landOn(await needsWithout('nocut', [['onCut: () => { read.failed = true; } });', '});']]), 2404, lower);
  ok(deep.res === null && deep.said === SAID.part && rd.said === NO_BOX, 'a map that says the filing lies above the first line it leads to: the part could not be loaded; RED: «not drawn»', [on(deep), on(rd)]);
  // a page that ends where it began (the file's last line half written; a file shorter now than its map): what stands behind it was not read
  const stuck = { answer: (what) => (what === 2400 ? { ok: true, data: { fromLine: 2400, toLine: 2400, tailStartLine: 6000, totalLines: 9000, file: 'the-file', messages: [] } } : undefined) }, stood = await landOn(NC, 2404, stuck);
  let told = 0, mutes = 0; const noStep = (p, line) => (line === 1800 ? { ...p, to: line, rows: [] } : p), walk = async (fn, onCut) => J(await fn(askAt(2404), async (line, count) => noStep({ from: line, to: line + count, rows: savedOf({ filed: [2404] }).filter((m) => m.srcLine >= line && m.srcLine < line + count).map((m) => ({ ...leanRecord(m), line: m.srcLine })) }, line), { turns: turnsOf(savedOf()), until: secondOf(8996), onCut }) ?? null);
  const step = [await walk(filingLine, () => told++), await walk(MU.load(FORYOU_JS, anchored(fs.readFileSync(path.join(REPO, FORYOU_JS), 'utf8'), 'if (!(Number(p.to) > line)) { onCut?.(); return undefined; }', 'if (!(Number(p.to) > line)) return undefined;', 'nostep: the word'), 'nostep').filingLine, () => mutes++)];
  ok(stood.res === null && stood.kept && stood.said === SAID.part && step.join() === 'null,null' && told === 1 && mutes === 0, 'a page of the file that ends where it began: the part could not be loaded; RED: nobody learns that the reading stopped there, and «not drawn» is said', { stood: on(stood), step, told, mutes });
  // a list with no stamp of its first line: the map says where one read now would begin
  const young = { mapped: true, mapOf: { tailStartLine: 7600, ceiling: 'current' } }, own = await landOn(NC, 7004, young), ro = await landOn(await needsWithout('stamped', [['view._gapBounds?.stamped ? view._gapBounds.tailStartLine : null', 'view._gapBounds?.tailStartLine']]), 7004, young);
  ok(right(own, 'map', undefined, '7004') && own.v._teleported === false && ro.v._teleported === true, 'a list read long ago begins higher up than the map says: it is read, and the record stands in it, with its card; RED: a page of old lines, where no card can stand', { own: on(own), red: on(ro) });
  // the conversation is drawn anew while the record's page, or a page of the reading, is on its way; time and again
  const jump = await landOn(NC, 2404, { crossed: [2104] }), read = await landOn(NC, 2404, { crossed: [1800] }), ever = await landOn(NC, 2404, { crossed: [2104, 2104] });
  const rj = await landOn(NC, 2404, { crossed: [2104], Of: await seekWithout('crossjump', [["if (!newer) this._jumpMiss = 'crossed';", '']]) }), rc = await landOn(await needsWithout('crossread', [['    if (read.crossed) return relook();\n', '']]), 2404, { crossed: [1800] });
  ok(right(jump, `info,map,${byMap},map,${byMap}`) && right(read, `info,map,1200,1800,map,${byMap}`) && ever.res === null && ever.said === SAID.part, 'the conversation drawn anew under the landing: it looks once more over what stands now; again, and it is said', { jump: on(jump), read: on(read), ever: on(ever) });
  ok(rj.res === null && rj.said === '' && rj.shown.length === 0 && rc.res === null && rc.said === NO_BOX, 'RED (the jump that does not name why; the crossed reading taken for one that found nothing): the press ends in silence; «not drawn», where nobody looked', { jump: on(rj), read: on(rc) });
  // the file was replaced since the map was drawn: its lines are the old one's
  const moves = (times) => { let n = 0; return (what) => (what === 1200 && ++n <= times ? { ok: true, data: { refused: 'file-moved' } } : undefined); };
  const moved = await landOn(NC, 2404, { answer: moves(1) }), still = await landOn(NC, 2404, { answer: moves(9) }), rm = await landOn(await needsWithout('moved', [["if (p?.miss === 'moved' && !tries) moved = true; else ", '']]), 2404, { answer: moves(1) });
  ok(right(moved, `info,map,1200,map,${byMap}`) && still.res === null && still.said === SAID.part && still.asks.join() === 'info,map,1200,map,1200' && rm.said === SAID.part, 'the file moved: the map is asked again, once, and the reading begins again; RED: the item cannot be reached, press after press', { moved: on(moved), still: on(still), red: on(rm) });
  // no record, proved by the file, behind a page of the list that failed; the place in the list holds another record by the time of the jump
  const done = { listFails: true, item: { status: 'done', resolvedBy: 'replied', resolvedAt: T0 } }, none = await landOn(NC, null, done), rn = await landOn(await needsWithout('proof', [['idx = -1; read.failed = false; }', 'idx = -1; }']]), null, done);
  ok(none.res === null && none.said === NO_BOX && rn.said === SAID.part, 'the file\'s first line read, and no record: «not drawn», whatever a page of the list did; RED: «couldn\'t load», though everything was read', [on(none), on(rn)]);
  const shifted = async (N) => { let n = 0; const list = savedOf({ filed: [7004] }).filter((m) => m.srcLine >= 6000); return landOn(N, 7004, { over: { async _fetchMessages(o, k) { return { messages: o === 231 && ++n === 1 ? list.slice(o + 60, o + 60 + k) : list.slice(o, o + k), at: o }; } } }); };
  const moves2 = await shifted(NC), rs = await shifted(await needsWithout('byplace', [[', id: rec ? rec.id : null,', ',']]));
  ok(moves2.res === 'record' && moves2.shown.join() === '7004' && moves2.said === '' && moves2.list.wiped === 3 && rs.res === null, 'the list\'s places moved between the look and the jump: looked for once more, and nothing is emptied for the first; RED: the window is rebuilt at another record, and «not drawn» is said', { moves: [...on(moves2), moves2.list.wiped], red: on(rs) });
  // from a page read by its lines, an item filed in the newest turn, above the list: what the map knows of ends before it
  const newestAsks = [], tail = async (N) => { const x = await landOn(N, 1204, { filed: [1204, 5004], mapOf: { fullTurns: [{ ts: secondOf(0), line: 0 }, { ts: secondOf(2000), line: 2000 }], lastTs: secondOf(2000) } }); x.asked = x.out.asks.length; const r = await x.land({ ...askAt(5004), id: 'ut-ask0000043' }); newestAsks.push(x.out.asks.slice(x.asked).filter(Number.isInteger).join()); return `${x.res} ${r} ${x.out.shown.join()} ${landSaid.join('|')}`; };
  const t = await tail(NC), unbound = await tail(await needsWithout('unbound', [[', end: view._gapBounds?.totalLines, onCut:', ', onCut:']])), rt = await tail(await needsWithout('newest', [['if (view._teleported && !stale() && ', 'if (false && ']]));
  const lastGone = async (N) => { const list = savedOf({ filed: [1204, 5004] }).filter((m) => m.srcLine >= 6000), x = await landOn(N, 1204, { filed: [1204, 5004], mapOf: { fullTurns: [{ ts: secondOf(0), line: 0 }, { ts: secondOf(2000), line: 2000 }], lastTs: secondOf(2000) }, over: { async _fetchMessages(o, k) { if (k === 1) throw new Error('storage'); return { messages: list.slice(o, o + k), at: o }; } } }); const r = await x.land({ ...askAt(5004), id: 'ut-ask0000043' }); return `${r} ${landSaid.join('|')}`; };
  const lg = await lastGone(NC), rlg = await lastGone(await needsWithout('lastgone', [['catch { read.failed = true; }', 'catch { }']]));
  ok(lg === `null ${SAID.part}` && rlg === `null ${NO_BOX}`, 'that card cannot be read: the part could not be loaded; RED: «not drawn»', [lg, rlg]);
  ok(t === 'record record 1204,5004 ' && rt === `record null 1204 ${NO_BOX}`, 'pressed from a page read by its lines, an item of the newest turn: the list\'s last card says how far the conversation goes; RED: «not drawn», though the same press from the live end finds it', [t, rt]);
  ok(newestAsks[0] === '5500,3750,4625,3750,4350,4950,4704' && unbound === t && newestAsks[1] === '2000,2600,3200,3800,4400,5000,4704', 'that turn, which went on for hours, is passed by halves: the landing hands on where the file ends; RED: it is read from its front, up to forty large pages of it', newestAsks);
});
await leg('§8 the door waits for a kept-back history', async () => {
  /** model.jump's own landing (user-todos-actions landOnFiling), read out of the page's text and run on a clock the leg turns: at which of its looks it hands the item to the view, whose history comes at look `comes` */
  const src = read('src/lib/user-todos-actions.js'), a = src.indexOf('  let doorGen = 0;'), z = src.indexOf('\n  };\n', a);
  const looks = (text, comes) => {
    let at = null, next = null, n = 0;
    const v = { _historyNotShown: comes > 0, _messages: [{ id: 1 }], async landOnItem() { at = n; } }, app = { sessions: new Map([['w1', v]]), foryouRows: { keysForWin: () => ['claude:y'] } };
    new Function('app', 'loaded', 'setTimeout', `${text}\nreturn landOnFiling;`)(app, true, (f) => { next = f; })(askAt(2404));
    while (next && at === null) { const f = next; next = null; if (++n > comes) v._historyNotShown = false; f(); }
    return at;
  };
  const own = src.slice(a, z + 6), cut = anchored(own, 'if (v._historyNotShown && n < 36) continue;', '', 'the wait for a kept-back history');
  ok(a > 0 && z > a && looks(own, 0) === 1 && looks(own, 5) === 6 && looks(own, 99) === 37 && looks(cut, 5) === 1, 'a window shown just now: the landing waits for its history, and lands without it when none comes in nine seconds; RED: it lands at once, and the history draws the window anew over it', [looks(own, 0), looks(own, 5), looks(own, 99), looks(cut, 5)]);
});
await leg('§8 the landing\'s jump', async () => {
  const NC = await needsWithout('jump'), failed = { ok: false, data: null, code: 'storage' };
  const acted = await landOn(NC, 2404, { acted: 2104 }), S = await seekWithout('landstale', [["if (stale && stale()) { this._trace?.('teleport:stale', { line, landing: 1 }); this._lastTeleportRefused = true; return null; }", '']]), rs = await landOn(NC, 2404, { Of: S, acted: 2104 });
  ok(acted.res === null && acted.kept && acted.said === '' && acted.shown.length === 0 && rs.res === null && !rs.kept, 'the reader moves while the record\'s page is on its way: they stay where they are; RED (the landing\'s question not handed on): the pane is emptied under them', { acted: [acted.res, acted.kept, acted.said], red: [rs.res, rs.kept] });
  const same = await landOn(NC, 2404, { acted: 2104, sameMs: true });
  ok(same.res === 'record' && !same.kept, 'RED (the act stamped in the landing\'s own millisecond, as the hosted runner did it once): it is no later act, and the page comes down on the reader', { same: [same.res, same.kept] });
  // …and while the map, or a page of the file, is read: no further page is asked, nothing is jumped to
  const early = [await landOn(NC, 2404, { acted: 'map' }), await landOn(NC, 2404, { acted: 2400 })], G = await needsWithout('gone', [['    if (gone()) return null;\n    if (read.crossed) return relook();\n', '    if (read.crossed) return relook();\n']]), L = await needsWithout('reads', [['const p = stale() ? null : await view._readLines', 'const p = await view._readLines']]);
  const rg = await landOn(G, 2404, { acted: 2400 }), rl = await landOn(L, 2404, { acted: 'map' });
  ok(early.every((x) => x.res === null && x.kept && x.said === '' && x.navs.length === 0) && early[0].asks.join() === 'info,map' && early[1].asks.join() === 'info,map,1200,1800,2400' && !rg.kept && rl.asks.length === 5, 'the reader moves while the file is read: they stay where they are; RED: the pane is emptied under them; the file read on for nobody', { early: early.map((x) => [x.res, x.kept, x.asks]), gone: [rg.res, rg.kept], reads: rl.asks });
  // the page fails: the pane stays, the row says it, and its Retry is the whole press again
  const twice = async (Of) => { let n = 0; const x = await landOn(NC, 2404, { Of, answer: (what) => (what === 2104 && ++n === 1 ? failed : undefined) }); const first = [x.res, x.kept, x.said, x.seen.rows.length, x.out.shown.length]; await x.seen.rows[0].retry(); clearTimeout(x.v._cvRestoreTimer); clearTimeout(x.v._jumpGuardTimer); return `${J(first)} ${x.out.shown.join()}`; };
  const t2 = await twice(ChatView), ra = await twice(await seekWithout('landagain', [['if (match.again) this._teleAgainNext = match.again; ', '']]));
  ok(t2 === '[null,true,"",1,0] 2404' && ra === '[null,true,"",1,0] ', 'the page round the record could not be read: the pane stays, one row says it, and its Retry lands on the record; RED (the row\'s own Retry, which carries the first press): it is taken for an older press than itself, and nothing happens', { t2, ra });
  // …the same for a record that stands in the list: the page at its place fails, and the Retry is the press again, by the record's name; the bare one goes to a number
  const byPlace = async (N) => {
    let n = 0; const list = savedOf({ filed: [7004] }).filter((m) => m.srcLine >= 6000), x = await landOn(N, 7004, { over: { async _fetchMessages(o, k) { if (o === 231 && ++n === 1) throw new Error('storage'); return { messages: list.slice(o, o + k), at: o }; } } });
    const first = [x.res, x.kept, x.said, x.seen.rows.length, x.out.shown.length], real = x.v.jumpToIndex, by = []; x.v.jumpToIndex = function (i, o) { by.push(o && o.id ? 'by its name' : 'by the number'); return o && o.land ? real.call(this, i, o) : Promise.resolve(false); };
    await x.seen.rows[0].retry(); clearTimeout(x.v._cvRestoreTimer); clearTimeout(x.v._jumpGuardTimer); return `${J(first)} ${by.join()} ${x.out.shown.join()}`;
  };
  const p2 = await byPlace(NC), rp = await byPlace(await needsWithout('placeagain', [[', again: () => this.land(item), older: () => null }));\n      if (landed) return landed;', ', older: () => null }));\n      if (landed) return landed;']]));
  ok(p2 === '[null,true,"",1,0] by its name 7004' && rp === '[null,true,"",1,0] by the number ', 'the page at its place in the list could not be read: the row\'s Retry lands on the record; RED: it opens the number, whatever stands there by then, and shows no record', { p2, rp });
  // the one row for all that is read goes at every end of the landing: found, not found, a page that failed, crossed time and again, left
  const ends = async (N) => { const out = []; for (const [at, o] of [[2404, {}], [null, {}], [2404, { answer: (what) => (what === 2400 ? failed : undefined) }], [2404, { crossed: [1800] }], [2404, { crossed: [2104, 2104] }], [2404, { acted: 2400 }], [2404, { acted: 'list' }]]) { const x = await landOn(N, at, o); out.push(x.seen.loading.length > 0 && x.seen.loading.length === x.seen.ended); } return out; };
  const shut = await ends(NC), open = await ends(await needsWithout('rowstays', [['    } finally { endLoad?.(); }\n    if (gone()) return null;', '    } finally { }\n    if (gone()) return null;']]));
  ok(shut.every((x) => x === true) && open.every((x) => x === false), '«Jumping to that point…» goes at every end of the landing; RED: it stands for ever', { shut, open });
  const bare = await landOn(NC, 2404, { box: false }), empty = await landOn(NC, 2404, { answer: (what) => (what === 2104 ? { ok: true, data: { fromLine: 2104, toLine: 2704, tailStartLine: 6000, messages: [] } } : undefined) });
  ok(bare.res === null && bare.said === NO_BOX && bare.out.back === 1 && empty.res === null && empty.said === NO_BOX && empty.kept && empty.out.back === 0, 'the record is found and has nothing drawn: said, and the reader is put back at the end they were at; its page comes with no card at all: said, and nothing moved', { bare: [bare.res, bare.said, bare.out.back], empty: [empty.res, empty.said, empty.kept] });
});

await leg('the end is said', async () => {
  const way = async (Of) => { const said = [], list = { st: 0, get scrollTop() { return this.st; }, set scrollTop(x) { this.st = Math.min(x, 900); }, scrollHeight: 1000, clientHeight: 100 }; Object.assign(Object.create(Of.prototype), { _messageList: list, _windowStart: 250, _windowEnd: 300, _total: 300, _gapMinimapActive: true, _trace() { }, _traceExpect() { }, _reportVisibleTsRange() { said.push(`times ${list.scrollTop}`); }, _updatePosIndicator() { said.push('pill'); }, _chatMinimap: { setViewport: (...p) => said.push(p.join()) } })._forceScrollToBottom(); await tick(200); return said.join(' '); };
  const e = [await way(ChatView), await way(await viewWithout('endsaid', [['this._fsbActive = false; this._placeShown?.(); requestAnimationFrame(', 'this._fsbActive = false; requestAnimationFrame(']])), await way(await viewWithout('endtimes', [['    if (this._gapMinimapActive) this._reportVisibleTsRange?.();\n    this._updatePosIndicator();', '    this._updatePosIndicator();']]))];
  ok(J(e) === J(['250,300,300 times 900 pill', '', '250,300,300 pill']), 'the way to the newest message ends, and where the window stands is said once, there: its place in the list, the times on show, the pill (r19532); RED (not said): nothing, till the reader scrolls; (not the times): the strip of a long conversation keeps the place before', e);
});

report();
