#!/usr/bin/env node
// A PRESS LANDS RIGHT — the page's rules, in-process (row B-54e3 unit 5, 主开发 r15242; seen in a real page: test-chat-press-lands-chrome).
//
// The REAL methods of src/lib/chat-view.js, src/lib/chat-view-seek.js and src/lib/chat-minimap.js over a small stand-in list of cards
// (what each reads of it: its cards by selector, a card's dataset). No browser, no hub, no timer waited for.
//   §1 THE MAP's ROW OF A LIVE TURN knows its card, its place and, once the hub says it, its line (chat-minimap knowTurn / learnLine /
//      rekeyTurn / shiftFrom / moveCard / lineNear; through the view's own `lines` op and re-key)
//   §2 A PRESS ON IT (chat-view-seek _jumpToFileTime): its drawn card, else its place, else the map asked again — never an empty number;
//      a jump that failed moves nothing; of two presses the newest lands
//   §3 A JUMP BY FILE LINE looks for its target before it empties the pane (_seekTeleport, jumpToFileMatch)
//   §4 SO DOES A JUMP BY INDEX, and the way back to the newest (chat-view jumpToIndex / jumpToBottom)
//   §5 EVERY CARD DRAWN BY A FILE LINE carries the id by which an edit finds it (_renderGapMsg → _editGapCard)
// REDS: each cure taken out of a copy by a string-exact edit, judged on the witness its own legs name.
import { anchored } from './scratch.mjs';   // FIRST (B-ba47, §113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const leg = async (name, fn) => { try { await fn(); } catch (e) { ok(false, `${name}: the leg threw`, String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); } };   // a leg's own throw is that leg's red; every later leg still runs
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
if (typeof globalThis.requestAnimationFrame !== 'function') globalThis.requestAnimationFrame = (f) => setTimeout(f, 0);   // a search jump waits two frames before it looks for its card
const VIEW_JS = 'src/lib/chat-view.js', SEEK_JS = 'src/lib/chat-view-seek.js', MAP_JS = 'src/lib/chat-minimap.js';
const { ChatView } = await import(pathToFileURL(path.join(REPO, VIEW_JS)).href);
const { ChatMinimap } = await import(pathToFileURL(path.join(REPO, MAP_JS)).href);
const MU = mutantCopies('press-lands', REPO);
/** the page with cures taken out: the seek module's copy installed over a child of the real view, or the view's own copy */
const seekWithout = async (tag, edits) => { let src = read(SEEK_JS); for (const [from, to] of edits) src = anchored(src, from, to, `${tag}: the cure in ${SEEK_JS}`); const { installChatSeek } = await import(pathToFileURL(MU.write(SEEK_JS, src, tag, { esm: true })).href); class V extends ChatView { } installChatSeek(V); return V; };
const viewWithout = async (tag, edits) => { let src = read(VIEW_JS); for (const [from, to] of edits) src = anchored(src, from, to, `${tag}: the cure in ${VIEW_JS}`); return (await import(pathToFileURL(MU.write(VIEW_JS, src, tag, { esm: true })).href)).ChatView; };

// ── the stand-in list: cards in order; `wiped` = how many were taken out of it ──
class Card {
  constructor(d = {}, { gap = false, raw = null } = {}) { this.dataset = { ...d }; this.gap = gap; this._rawMsg = raw; this.isConnected = false; this.list = null; this.style = {}; const card = this; this.classList = { add(c) { if (c === 'chat-gap-msg') card.gap = true; }, remove() { } }; }
  remove() { if (!this.list) return; this.list.cards = this.list.cards.filter((x) => x !== this); this.list.wiped++; this.isConnected = false; this.list = null; }
  replaceWith(el) { const l = this.list; l.cards = l.cards.map((x) => (x === this ? el : x)); el.list = l; el.isConnected = true; this.list = null; this.isConnected = false; }
  querySelectorAll() { return []; }
  getBoundingClientRect() { return { top: 0, bottom: 20, height: 20 }; }
  scrollIntoView() { if (this.list) this.list.near = this; }
}
class List {
  constructor(cards) { this.cards = []; this.wiped = 0; this.near = null; this.scrollTop = 40; this.scrollHeight = 900; this.clientHeight = 300; for (const c of cards) this.appendChild(c); this.wiped = 0; }
  appendChild(el) { el.list = this; el.isConnected = true; this.cards.push(el); return el; }
  getBoundingClientRect() { return { top: 0, bottom: 300, height: 300 }; }
  querySelectorAll(sel) {
    if (sel === '.chat-gap-msg[data-line]') return this.cards.filter((c) => c.gap && c.dataset.line != null);
    if (sel === '.chat-gap-msg') return this.cards.filter((c) => c.gap);
    if (sel === '.chat-msg:not(.chat-gap-msg)') return this.cards.filter((c) => !c.gap);
    if (sel === '[data-msg-id], [data-card-id]') return this.cards.filter((c) => c.dataset.msgId != null || c.dataset.cardId != null);
    if (sel === '.chat-msg' || sel === '.chat-msg, .chat-msg-system') return [...this.cards];
    throw new Error(`the stand-in list was asked «${sel}»: a selector it does not know`);
  }
  get ids() { return this.cards.map((c) => c.dataset.msgId || c.dataset.cardId).join(' '); }
}
const T0 = 1766000000000;
const live = (n) => new Card({ msgId: `s:u:${n}`, ts: T0 + n * 60000 });
const SAID = { part: 'Couldn\'t load that part of the conversation', map: 'the minimap is drawn again', read: 'could not be read', tail: 'Couldn\'t load the latest messages' };
/** a view of `Of` over cards 7, 8 and 9 of a list of 300: what it says, asks and scrolls to is recorded; `answer(url)` = the hub's reply */
const viewOf = (Of, over = {}) => {
  const seen = { said: [], asks: [], landed: [], pins: [], teleports: [], indexJumps: [], maps: 0 };
  const list = new List([live(7), live(8), live(9)]);
  const v = Object.assign(Object.create(Of.prototype), {
    sessionId: 's', _messageList: list, _elements: new Map(list.cards.map((c) => [c.dataset.msgId, c])), _renderedMsgIds: new Set(), _messages: [{ id: 's:u:7' }, { id: 's:u:8' }, { id: 's:u:9' }],
    _total: 300, _windowStart: 250, _windowEnd: 300, _windowGen: 1, _residentGen: 0, _teleported: false, _gapMinimapActive: true, _gapMapFile: 'the-file', _loadingHistory: false,
    _noteUserNav() { }, _trace() { }, _traceExpect() { }, _reportVisibleTsRange() { }, _scheduleAxSync() { }, _updatePosIndicator() { }, _setStableHeights() { }, _stopGapSettle() { }, _clearWheelCarry() { }, _hideHistoryStatus() { },
    _beginHistoryLoad() { return () => { }; }, _showHistoryStatus(text) { seen.said.push(text); }, _setPinned(on) { seen.pins.push(on); }, _atLiveTail() { return false; }, _toListPx(d) { return d; }, _readerActs() { return []; },
    _scrollBtn: { classList: { remove() { }, add() { } } }, _gapQueryBase() { return 'cwd=x&id=y'; }, revealRecord() { return true; }, _applyElementMarks() { }, _tsOfRenderedEl() { return 0; },
    _scrollElStable(el) { seen.landed.push(el); },
    _installSeekSentinel() { return this._seekSentinel || (this._seekSentinel = {}); },
    _renderers: { renderUserMsg: (m) => new Card({}, { raw: m }), renderAssistantMsg: (m) => new Card({}, { raw: m }), renderToolMsg: (m) => new Card({}, { raw: m }), renderSystemMsg: () => null, addWrapToggles() { }, addOpenInEditorBtn() { } },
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
  ['if (!Number.isInteger(line)) {\n      line = await this._lineByMap(ts);', 'if (false) {\n      line = await this._lineByMap(ts);'],
  ["if (!(line >= 0)) { this._jumpMiss = 'place';", "if (false) { this._jumpMiss = 'place';"],
];
const NO_FAILED_WORD = [['if (!el && !this._atShowsWhole?.()) {', 'if (false) {']];
const NO_LOOK = [["(Number.isFinite(data.toLine) && data.toLine <= line - 50) ? 'not-reached' : null;", '(Number.isFinite(data.toLine) && data.toLine <= line - 50) ? null : null;'], ["if (!els.length) why = 'no-card';", ''], ["catch (e) { why = 'draw';", 'catch (e) {']];
const NO_ID = [['if (msg.id) { el.dataset.gapId = msg.id; el._gapMark = cardMark(msg); }', '']];

// ── §1 ──
console.log('§1 the map\'s row of a live turn');
const doc0 = globalThis.document;
globalThis.document = { createElement: () => ({ style: {}, className: '' }) };   // the marker a row is drawn as
const mapOf = () => Object.assign(Object.create(ChatMinimap.prototype), { _fullExtent: { fullTurns: [{ ts: T0, line: 10 }, { ts: T0 + 60000, line: 20 }], firstTs: T0, lastTs: T0 + 60000 }, _markerByTurn: new Map(), _minimap: { appendChild() { } }, updateThumb() { } });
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
  const map = full ? mapOf() : Object.assign(Object.create(ChatMinimap.prototype), { _fullExtent: null, _turnMap: [{ ts: T0, role: 'user', startIdx: 0 }], _total: 300, _markerByTurn: new Map(), _minimap: { classList: { contains: () => true } }, updateThumb() { } });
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
globalThis.document = doc0;
{
  const map = read(MAP_JS), view = read(VIEW_JS);
  ok((map.match(/this\._jumpToTime\((turn|pendingTurn)\.ts, \1\.line, \1\)/g) || []).length === 3 && (map.match(/this\._jumpToTime\(/g) || []).length === 3, 'wiring: the map\'s three presses (click, drag, the list\'s row) each hand the row itself');
  ok(/\(ts, line, turn\) => \{ this\._noteUserNav\('minimap-time'\); return this\._jumpToFileTime\(ts, line, turn\); \}/.test(view) && (view.match(/_chatMinimap\.knowTurn\?\.\(/g) || []).length === 2, 'wiring: the view passes the row on, and tells the map of a live turn on both roads one arrives by (the live append, a reconnect\'s catch-up)');
}

// ── §2 ──
console.log('\n§2 a press on that row');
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
/** the row's place holds it no longer; the map asked again answers `line` (undefined: it could not be drawn) */
const placeGone = (Of, line, over = {}) => {
  const x = viewOf(Of, {
    async jumpToIndex(idx, o) { x.seen.indexJumps.push([idx, o && o.id]); return null; }, async _initGapMinimap() { x.seen.maps++; if (line !== undefined) { this._gapMinimapActive = true; this._gapMapFile = 'the-file-now'; } },
    _chatMinimap: { lineNear: () => (line === undefined ? null : line) }, async _gapFetch(url) { x.seen.asks.push(url); return pageOf(4000, 4600); }, ...over });
  return x;
};
await leg('§2 its place holds it no longer', async () => {
  const { v, seen } = placeGone(ChatView, 4320);
  const r = await v._jumpToFileTime(TURN.ts, undefined, TURN);
  ok(!!r && r.dataset.line === 4320 && seen.maps === 1 && seen.asks.length === 1 && /startLine=4020&/.test(seen.asks[0]) && seen.said.length === 0, 'its place holds it no longer: the map is asked again, its row has a line now, and the press lands on that line\'s card', { line: r && r.dataset.line, maps: seen.maps, asks: seen.asks, said: seen.said });
  const failed = placeGone(ChatView, undefined), none = placeGone(ChatView, null);
  const rf = await failed.v._jumpToFileTime(TURN.ts, undefined, TURN), rn = await none.v._jumpToFileTime(TURN.ts, undefined, TURN);
  ok(rf === null && failed.seen.asks.length === 0 && failed.seen.landed.length === 0 && failed.seen.said.length === 1 && failed.seen.said[0].includes(SAID.read) && failed.v._gapMinimapActive === true && failed.v._gapMapFile === 'the-file', 'the map could not be read again: said, nothing moved, and the map that stands is kept with its file', { said: failed.seen.said, active: failed.v._gapMinimapActive, file: failed.v._gapMapFile });
  ok(rn === null && none.seen.asks.length === 0 && none.seen.landed.length === 0 && none.seen.said.length === 1 && none.seen.said[0].includes(SAID.map), 'the map read again holds no line for that time: said, nothing moved, no ask with an empty number', { said: none.seen.said, asks: none.seen.asks });
});
await leg('§2 the newest press', async () => {
  let go = null; const stales = [];
  const { v, seen } = viewOf(ChatView, { async jumpToIndex(idx, o) { await new Promise((r) => { go = r; }); stales.push(o.stale()); return false; } });
  const first = v._jumpToFileTime(TURN.ts, undefined, TURN);
  const second = await v._jumpToFileTime(T0 + 9 * 60000, undefined, { ts: T0 + 9 * 60000, id: 's:u:9', startIdx: 299 });
  go(); const r1 = await first;
  ok(stales.join() === 'true' && r1 === null && second.dataset.msgId === 's:u:9' && seen.landed.length === 1, 'two presses in flight: the older one is told it is stale and lands nowhere, the newest has landed', { stales, landed: seen.landed.length });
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

// ── §4 ──
console.log('\n§4 so does a jump by index, and the way back to the newest');
/** jumpToIndex / jumpToBottom up to the moment the pane is replaced (the rebuild after it is not this suite's): `wiped` = it got there */
const byIndex = async (Of, run, cards, { total = 300, over = {} } = {}) => {
  const x = viewOf(Of, { _total: 300, _fetches: 0, _releaseTailHold() { x.released = true; }, _resetGapAfterJump() { throw new Error('the pane is replaced'); },
    async _fetchMessages() { this._fetches++; this._total = total; return cards; }, async _fetchMessagePage() { this._fetches++; return { messages: cards }; }, ...over });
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
  const R = await viewWithout('index', [['if (!(at >= 0 && at < msgs.length)) return miss(msgs.length);', '']]), rn = await byIndex(R, (v) => v.jumpToIndex(200), [], { total: 30 });
  ok(rn.wiped && rn.list.cards.length === 0, 'RED (the target not looked for): the empty answer empties the pane', { wiped: rn.wiped, left: rn.list.cards.length });
});
await leg('§4 the way back', async () => {
  const none = await byIndex(ChatView, (v) => v.jumpToBottom(), []), fresh = await byIndex(ChatView, (v) => v.jumpToBottom(), [], { over: { _total: 0 } }), good = await byIndex(ChatView, (v) => v.jumpToBottom(), fifty);
  ok(none.kept && none.r === false && none.released === true && none.seen.said.length === 1 && none.seen.said[0].includes(SAID.tail), 'the newest messages answered empty in a conversation that has some: the pane stays, it is said, and the live messages held meanwhile are let go', { r: none.r, said: none.seen.said, released: none.released });
  ok(fresh.wiped && good.wiped, 'a conversation with no message yet, and one whose newest came: as before', { fresh: fresh.wiped, good: good.wiped });
  const R = await viewWithout('tail', [['if (!msgs.length && known > 0) {', 'if (false) {']]), rn = await byIndex(R, (v) => v.jumpToBottom(), []);
  ok(rn.wiped && rn.list.cards.length === 0, 'RED (no look): the empty answer empties the pane', { wiped: rn.wiped, left: rn.list.cards.length });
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

report();
