#!/usr/bin/env node
// A WINDOW DRAWN AGAIN FROM ANOTHER LIST (the long-conversation floor, unit 12's second page, commit 2a1; 主开发 r16897).
//
// The hub's list of a conversation begins at some line of its file. A hub begun again, a history read again: the list is made anew (another epoch) and may
// begin at another line. In-process: the REAL methods of src/lib/chat-view.js and src/lib/chat-view-seek.js over a stand-in list; §3 the real transcript
// service. No browser, no hub.
//   §1 THE START GOES WITH ITS LIST: a redraw from another list forgets the start, the map and the map's file (_fullViewReset, _reloadViewSlab), and a map
//      still on its way for the list before writes nothing (_askStill); the strip drawn from that map goes, and the older pages' own place with it:
//      no line between the two starts is left out
//   §2 A WHEEL AT THE TOP WHILE THE START IS NOT KNOWN (_awaitStart): the notch waits under a word and is answered; the wait has an end; where the
//      history is not loaded its own line alone speaks
//   §3 A WINDOW ASKS FOR ITS OWN CONVERSATION (`webuiId`): a fork that still shows its parent's id is answered from its own list
// REDS: each cure taken out of a copy by a string-exact edit, judged on the witness its own leg names.
import { anchored } from './scratch.mjs';   // FIRST (B-ba47, §113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { stripRows } from '../src/strip-rows.js';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker(), J = JSON.stringify;
const leg = async (name, fn) => { try { await fn(); } catch (e) { ok(false, `${name}: the leg threw`, String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); } };   // a leg's own throw is that leg's red; every later leg still runs
const VIEW_JS = 'src/lib/chat-view.js', SEEK_JS = 'src/lib/chat-view-seek.js', MAP_JS = 'src/lib/chat-minimap.js', SEARCH_JS = 'src/lib/chat-search.js', texts = new Map(), read = (rel) => { if (!texts.has(rel)) texts.set(rel, fs.readFileSync(path.join(REPO, rel), 'utf8')); return texts.get(rel); };
const { ChatView } = await import(pathToFileURL(path.join(REPO, VIEW_JS)).href), { ChatMinimap } = await import(pathToFileURL(path.join(REPO, MAP_JS)).href), { ChatSearch } = await import(pathToFileURL(path.join(REPO, SEARCH_JS)).href);
const MU = mutantCopies('list-made-anew', REPO);
const copyOf = async (rel, tag, edits) => { let src = read(rel); for (const [from, to] of edits) src = anchored(src, from, to, `${tag}: the cure in ${rel}`); return { src, mod: await import(pathToFileURL(MU.write(rel, src, tag, { esm: true })).href) }; };
const viewWithout = async (tag, edits) => { const { src, mod } = await copyOf(VIEW_JS, tag, edits); mod.ChatView.src = src; return mod.ChatView; };
const seekWithout = async (tag, edits) => { const { mod } = await copyOf(SEEK_JS, tag, edits); class V extends ChatView { } mod.installChatSeek(V); return V; };
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));

// ── the stand-in view: what it says, asks and pages is kept ──
const EARLIER = 'Loading earlier messages…', NONE = 'No earlier messages', FAILED = 'Couldn\'t load earlier messages', UNREAD = 'Could not check for earlier messages';
const mapReply = (start, file) => ({ ok: true, data: { fullTurns: [{ ts: 1, line: 4 }], firstTs: 1, lastTs: 9, tailStartLine: start, totalLines: 9000, file } });
const cards = (n, from = 0) => Array.from({ length: n }, (_, i) => ({ id: `s:u:${from + i}`, role: 'user', content: [] }));
const viewOf = (Of, over = {}) => {
  const seen = { asks: [], said: [], retry: null, loading: [], paged: [], pins: [] };
  const list = { scrollTop: 0, scrollHeight: 700, clientHeight: 700, querySelectorAll: () => [] };
  const v = Object.assign(Object.create(Of.prototype), {
    sessionId: 'w-1', _messageList: list, _messages: [], _elements: new Map(), _renderedMsgIds: new Set(), _canPaginate: true, _readOnly: false, _pinned: true, _loading: false, _teleported: false, _wheelCarry: 0, _wheelCarryDir: null,
    _gapQueryBase: () => 'backend=claude', _gapSidQ: () => '', _reportVisibleTsRange() { }, _setStableHeights() { }, _stopGapSettle() { }, _noHole() { }, _trace() { }, _observeHistoryGap() { },
    _installSeekSentinel() { return this._seekSentinel || (this._seekSentinel = { isConnected: true, _gapCursor: null }); },
    _chatMinimap: { render() { }, renderFullExtent() { seen.maps = (seen.maps || 0) + 1; }, setViewport() { } }, _renderers: { appendSystem() { } },
    _onCreateMessage(m) { this._messages.push(m); this._elements.set(m.id, m); }, _syncReviewAvailability() { }, _applyLiveMeta() { }, _redrawKeptLines() { }, _scrollToBottom() { }, _scheduleAttachFill() { }, _drainResetQueue() { }, _settleStruck() { }, _noteResidentMark() { },
    _setPinned(on) { seen.pins.push(on); this._pinned = on; }, _extendTop() { seen.paged.push('window'); }, _loadEarlierGap() { seen.paged.push(this._autoPagingBlocked() || `line, ${Math.round(this._wheelCarry)} px kept`); },
    _beginHistoryLoad(text) { seen.loading.push(text); return () => { seen.loading.push('done'); }; },
    _showHistoryStatus(text, o = {}) { seen.said.push(text); seen.retry = o.retry || null; this._historyStatusAbout = o.about || null; }, _hideHistoryStatus() { seen.said.push('(row gone)'); this._historyStatusAbout = null; },
    _gapFetch(url) { return new Promise((answer) => { seen.asks.push({ url, answer }); }); },
    ...over,
  });
  return { v, seen, list };
};
const draw = (v, epoch, n = 40) => v.loadHistory(cards(n), n, false, { normEpoch: epoch, turnMap: [{}] });
const slabOf = (epoch, n = 40) => ({ normEpoch: epoch, messages: cards(n), totalCount: n, turnMap: [{}] });
const startOf = (v) => `${v._gapBounds ? v._gapBounds.tailStartLine : null} of ${v._gapMapFile}`;
const quiet = (v) => clearTimeout(v._blankProbe);
globalThis.window = globalThis.window || globalThis;   // the page's own marks of a resize, read by _autoPagingBlocked

// ── §1 ──
console.log('§1 the start goes with its list');
const LATE = [["      if (rec.door === 'probe' || rec.door === 'info') return !forgot;", "      if (rec.door === 'probe' || rec.door === 'info') return true;"]];
await leg('§1 a map still on its way', async () => {
  const run = async (Of) => {
    const { v, seen } = viewOf(Of); draw(v, 1); v._fullViewReset(slabOf(2)); const asks = seen.asks.length;
    seen.asks.at(-1).answer(mapReply(500, 'file-2')); await tick(); const own = startOf(v);
    seen.asks[0].answer(mapReply(200, 'file-1')); await tick(); quiet(v);
    return { asks, own, end: startOf(v), maps: seen.maps };
  };
  const now = await run(ChatView);
  ok(now.asks === 2 && now.own === '500 of file-2' && now.end === '500 of file-2' && now.maps === 1, 'the list is made anew while the map is on its way: the new load asks its own, and the old answer that comes last writes nothing', now);
  const red = await run(await seekWithout('late', LATE));
  ok(red.end === '200 of file-1', 'RED (only the switch\'s own asks are judged): the old answer brings the old start back, and the lines from 200 to 500 are on no page', red);
  const shut = await run(await seekWithout('shut', [...LATE, ['this._gapMinimapLoading = false; this._gapMinimapActive = false;', 'this._gapMinimapActive = false;']]));
  ok(shut.asks === 1, 'RED (its mark stays too, the release): the new load asks nothing, and takes the answer to the old ask for its own', shut);
});
await leg('§1 a map at home', async () => {
  const run = async (Of, epoch) => { const { v, seen } = viewOf(Of); draw(v, 1); seen.asks[0].answer(mapReply(200, 'file-1')); await tick(); v._fullViewReset(slabOf(epoch)); const out = { start: startOf(v), asks: seen.asks.length, known: v._hasEarlier() }; quiet(v); return out; };
  const anew = await run(ChatView, 2), same = await run(ChatView, 1), unsaid = await run(ChatView, 0);
  ok(anew.start === 'null of null' && anew.asks === 2, 'another epoch: the start, the map and its file are forgotten, one ask goes out for the new ones', anew);
  ok(same.start === '200 of file-1' && same.asks === 1 && same.known, 'the same epoch (a view healed from the list it holds): the start stands, the hub is asked nothing', same);
  ok(unsaid.start === 'null of null' && unsaid.asks === 2, 'an answer that names no epoch: no word that it is the same list, so forgotten too', unsaid);
  const red = await run(await viewWithout('kept', [['msg.normEpoch !== this._drawnEpoch) { this._forgetResident?.();', 'msg.normEpoch !== this._drawnEpoch) {']]), 2);
  ok(red.start === '200 of file-1' && red.asks === 1, 'RED (nothing forgotten): the new list is read above from the old one\'s start', red);
});
/** an element the strip needs: its children, its classes */
class Bit {
  constructor() { this.children = []; this.style = {}; const on = new Set(); this.classList = { add: (...c) => c.forEach((x) => on.add(x)), remove: (...c) => c.forEach((x) => on.delete(x)), contains: (c) => on.has(c) }; }
  appendChild(el) { el.up = this; this.children.push(el); return el; }
  remove() { if (this.up) this.up.children = this.up.children.filter((x) => x !== this); }
}
await leg('§1 the strip', async () => {
  const run = async (Of, Strip = ChatMinimap) => {
    const strip = new Bit(), thumb = strip.appendChild(new Bit()), page = new Bit(), map = Object.assign(Object.create(Strip.prototype), { _tocPop: page.appendChild(new Bit()), _minimap: strip, _thumb: thumb, _tocBtn: new Bit(), _messageList: new Bit(), _turnMap: [], _total: 0, _fullExtent: null, syncBounds() { } });
    const { v, seen } = viewOf(Of, { _chatMinimap: map }), drawn = () => `${map._fullExtent ? 'the file\'s map' : 'the list\'s'}, ${stripRows({ ...map.stripState(), height: 600 }).rows.length} marks`, where = () => `${thumb.style.height} high, ${page.children.length ? 'an outline open' : 'no outline'}`, turns = [0, 10, 20].map((i) => ({ role: 'user', startIdx: i, ts: 100 + i }));
    globalThis.document = { createElement: () => new Bit() };
    try {
      draw(v, 1); seen.asks[0].answer(mapReply(200, 'file-1')); await tick(); const before = drawn(), was = where();
      v._fullViewReset({ ...slabOf(2), turnMap: turns }); const between = drawn(); seen.asks[1].answer({ ok: false, code: 'device-unreachable' }); await tick();
      return { before, between, after: drawn(), was, where: where() };
    } finally { delete globalThis.document; quiet(v); }
  };
  const now = await run(ChatView), red = await run(await seekWithout('strip', [['this._chatMinimap?.forgetExtent?.(); ', '']]));
  ok(now.before === 'the file\'s map, 1 marks' && now.between === 'the list\'s, 3 marks' && now.after === now.between, 'the strip drawn from the old map goes with it: the new list\'s own turns are drawn, also where its map cannot be had', now);
  ok(red.between === red.before && red.after === red.before, 'RED (only the view forgets): the old map stands, takes no new turn, and a press on it goes by the old file\'s lines', red);
  const { mod } = await copyOf(MAP_JS, 'still', [["    this._tocPop?.remove(); this._tocPop = null;   // its rows go by the old list's places, or by the old file's lines\n", ''], ['    this.updateThumb();   // the window\'s place on this strip: it was set while the strip was hidden, or on the map before\n', '']]), still = await run(ChatView, mod.ChatMinimap);
  ok(now.was === '0 high, an outline open' && now.where === '100% high, no outline', 'the window\'s own place is drawn on the new strip, and an outline that stands open closes: its rows are the old file\'s', now);
  ok(still.where === now.was, 'RED (only the rows change): the old map\'s place, and an outline whose every row fails', still);
  // …and where the whole file's map was never drawn: the outline's rows go by the places of the list that is gone (主开发 r17530 (12))
  const open = (Strip) => { const page = new Bit(); Object.assign(Object.create(Strip.prototype), { _tocPop: page.appendChild(new Bit()), _fullExtent: null }).forgetExtent(); return page.children.length; }, TOC = "    this._tocPop?.remove(); this._tocPop = null;   // its rows go by the old list's places, or by the old file's lines\n", RET = '    if (!this._fullExtent) return;\n';
  const { mod: behind } = await copyOf(MAP_JS, 'behind', [[TOC + RET, RET + TOC]]), closes = [open(ChatMinimap), open(behind.ChatMinimap)];
  ok(closes.join() === '0,1', 'an outline over a strip of the list\'s own turns closes with the list; RED (looked at behind the whole map alone): it stands', closes);
});
await leg('§1 the older pages\' own place', async () => {
  const run = async (Of) => { const { v, seen } = viewOf(Of); draw(v, 1); seen.asks[0].answer({ ok: false, code: 'device-unreachable' }); await tick(); const s = v._installSeekSentinel(); Object.assign(s, { _gapCursor: 100, _gapFile: 'file-1' }); v._resetGapAfterJump(); quiet(v); return `${s._gapCursor} of ${s._gapFile}`; };
  const now = await run(ChatView), red = await run(await seekWithout('place', [['const s = this._gapMinimapActive ? this._installSeekSentinel() : this._seekSentinel;', 'if (!this._gapMinimapActive) return;\n    const s = this._installSeekSentinel();']]));   // stale-pins: kept — the red copy's own text
  ok(now === 'null of null', 'the map could not be had and older pages came all the same, up to line 100; the pane is drawn anew: the next older page begins at its first card', now);
  ok(red === '100 of file-1', 'RED (begun again only with a map at home, the release): it begins at line 100, and what lies between is on no page', red);
});
await leg('§1 a read-only view', async () => {
  const run = async (Of) => { const { v, seen } = viewOf(Of, { _readOnly: true }); draw(v, null); seen.asks[0].answer(mapReply(200, 'file-1')); await tick(); v._reloadViewSlab({ messages: cards(40, 7), totalCount: 47 }); const out = { start: startOf(v), asks: seen.asks.length }; quiet(v); return out; };
  const now = await run(ChatView), red = await run(await viewWithout('viewkept', [['this._resetGapAfterJump(); this._forgetResident?.(); this._search?.placesGone?.(); this._elements.clear();', 'this._resetGapAfterJump(); this._search?.placesGone?.(); this._elements.clear();']]));
  ok(now.start === 'null of null' && now.asks === 2, 'a view whose slab is replaced by another reading learns its start anew', now);
  ok(red.start === '200 of file-1' && red.asks === 1, 'RED (nothing forgotten)', red);
});
await leg('§1 the other doors', () => {
  const { v } = viewOf(ChatView), doors = ['up', 'later', 'tele', 'probe', 'info'], recs = doors.map((d) => v._askRecord(d));
  const before = doors.filter((d, i) => v._askStill(recs[i], { jumps: false })).join();
  const now = () => doors.filter((d, i) => v._askStill(recs[i], { jumps: false })).join(); v._gapRedraws = 1; const redrawn = now(); v._gapForgets = 1; const after = now();
  ok(before === doors.join() && redrawn === 'probe,info' && after === '', `a redraw of the same list crosses the page asks and a jump's, never the two that bring a start; a list forgotten crosses them all (${before} → ${redrawn} → ${after || 'none'})`);
});
await leg('§1 the same list drawn again', async () => {
  // 主开发 r17530 (9): a view healed from the list it holds, its map on its way: that answer is still this list's
  const run = async (Of) => { const { v, seen } = viewOf(Of); draw(v, 1); v._fullViewReset(slabOf(1)); const asks = seen.asks.length; seen.asks[0].answer(mapReply(200, 'file-1')); await tick(); quiet(v); return `${asks} ask(s), ${startOf(v)}`; };
  const now = await run(ChatView), red = await run(await seekWithout('any-redraw', [["if (rec.door === 'probe' || rec.door === 'info') return !forgot;", "if (rec.door === 'probe' || rec.door === 'info') return !gone;"]]));
  ok(now === '1 ask(s), 200 of file-1' && red.startsWith('2 ask(s), null of '), 'the same epoch while the map is on its way: nothing is asked again, and its answer is taken; RED (every redraw crosses it): a second ask of the whole file, and the first one\'s answer thrown away', [now, red]);
});
await leg('§1 «Open again»', async () => {
  // 主开发 r17789: pressed because the file moved under the window. What the hub answers with may be the list it had, whose epoch forgets nothing: the press does, with that answer. Till it is here
  // the window knows what it knew, and says that it loads: «No earlier messages» was a word about a file nobody had looked at
  const run = async (Of) => {
    const { v, seen } = viewOf(Of, { _reloadHistory() { }, _showResumeBar() { }, _clearAttachHold() { } }), word = () => `${seen.loading.filter((x) => x !== 'done').length - seen.loading.filter((x) => x === 'done').length} waiting`; draw(v, 1); seen.asks[0].answer(mapReply(200, 'file-1')); await tick();
    seen.loading.length = 0; v._atReopen(); const wait = `${v._hasEarlier() ? 'more above' : 'none above'}, ${word()}`; if (Of.dead) { v._seekSentinel._gapRetryAt = v._gapDownIdleUntil = Infinity; v._setReadOnly(); quiet(v); return `${word()}, ${v._seekSentinel._gapRetryAt === 0 && v._gapDownIdleUntil === 0 ? 'open' : 'shut'}`; }
    v._reloadWord?.(); v._fullViewReset(slabOf(1)); const asks = seen.asks.length; seen.asks[1]?.answer(mapReply(500, 'file-2')); await tick(); quiet(v); return `${wait}; ${asks} ask(s), ${startOf(v)}`;
  };
  const now = await run(ChatView), red = await run(await viewWithout('press-keeps', [['else if (this._reopened || !msg.normEpoch', 'else if (!msg.normEpoch']])), early = await run(await seekWithout('at-the-press', [['{ this._reopened = this._seqPoisoned = true;', '{ this._forgetResident(); this._reopened = this._seqPoisoned = true;']]));   // stale-pins: kept — the red copy's own text
  ok(now === 'more above, 1 waiting; 2 ask(s), 500 of file-2' && red.endsWith('; 1 ask(s), 200 of file-1'), 'the same list drawn again by that press: its start and its map are asked for anew; RED (kept, as at any redraw of the same list): the file that was is asked for, and refused, after every press', [now, red]);
  ok(early.startsWith('none above'), 'RED (forgotten at the press, before the hub answered): the wheel says «No earlier messages» till then, and for good where the hub refuses', early);
  class Dead extends ChatView { } Dead.dead = true; const kept = await viewWithout('word-kept', [["    if (!this._readOnly) this._reloadWord?.();   // …and what «Open again» waited for\n", '']]); kept.dead = true;
  const shut = await viewWithout('road-shut', [["    if (this._reopened) { this._gapDownIdleUntil = 0; if (this._seekSentinel) this._seekSentinel._gapRetryAt = 0; }", '    ']]); shut.dead = true;
  const ends = [await run(Dead), await run(kept), await run(shut)];
  ok(J(ends) === J(['0 waiting, open', '1 waiting, open', '0 waiting, shut']) && /if \(this\._disposed\) return;[^\n]*\n      this\._reloadWord\?\.\(\);/.test(read(VIEW_JS)), 'its word ends with the hub\'s answer, and with a refusal, and the roads up and down that the row had shut are open again; RED, twice: a window whose conversation is gone says «Loading messages…» for ever; its wheel does nothing, with no word', ends);
  /** while its answer is out the page of the card that is looked for is asked for by its line (chat-picture.js _pageByLine): the file it was pressed for is no more, and its mark would be refused */
  const asked = async (Of) => {
    const { v, seen } = viewOf(Of, { _reloadHistory() { } }), get = () => { void v._pageByLine(30, new AbortController().signal); const a = seen.asks.at(-1); a.answer({ ok: true, data: { messages: [], fromLine: 0, toLine: 600 } }); return `${/[?&]startLine=0&/.test(a.url) ? 'by its line' : a.url}, ${/[?&]file=/.test(a.url) ? 'with the mark' : 'no mark'}`; };
    draw(v, 1); seen.asks[0].answer(mapReply(200, 'file-1')); await tick(); const before = get(); v._atReopen(); const after = get(); await tick(); quiet(v); return [before, after];
  };
  const page = await asked(ChatView), old = await asked(await seekWithout('old-mark', [['handed ?? (only || page ? null : this._gapMapFile);', 'handed ?? this._gapMapFile;']]));   // stale-pins: kept — the red copy's own text
  ok(J(page) === J(['by its line, no mark', 'by its line, no mark']) && old[1] === 'by its line, with the mark', 'and the card a person was reading in a jumped view is looked for by its name in the file that stands, before the press and after it; RED: by the old file\'s mark, which the hub refuses: their place is lost', { page, old });
});
await leg('§1 what a search found', async () => {
  // 主开发 r17530 (14): its hits count the places of the list they were found in
  const run = async (Of) => {
    const of = (over = {}) => { let n = 0; const w = viewOf(Of, { _search: { placesGone: (otherFile) => { n += otherFile ? 10 : 1; } }, ...over }); return { ...w, n: () => n }; }, out = [];
    for (const [over, epoch] of [[{}, 2], [{}, 0], [{}, 1], [{ _listOther: true }, 1]]) { const w = of(); draw(w.v, 1); const drawn = w.n(); Object.assign(w.v, over); w.v._fullViewReset(slabOf(epoch)); quiet(w.v); out.push(w.n() - drawn); }
    const w = of({ _readOnly: true }); draw(w.v, null); w.v._reloadViewSlab({ messages: cards(40, 7), totalCount: 47 }); quiet(w.v); out.push(w.n());
    const m = of({ _readOnly: true, _copyMoved: true }); draw(m.v, null); m.v._reloadViewSlab({ messages: cards(40, 7), totalCount: 47 }); quiet(m.v); out.push(m.n()); return out.join();
  };
  const now = await run(ChatView), red = await run(await viewWithout('found', [['msg.normEpoch !== this._drawnEpoch) { this._forgetResident?.(); this._search?.placesGone?.(); }', 'msg.normEpoch !== this._drawnEpoch) { this._forgetResident?.(); }'], ['this._forgetResident?.(); this._search?.placesGone?.(); this._elements.clear();', 'this._forgetResident?.(); this._elements.clear();']]));   // stale-pins: kept — the red copy's own text
  ok(now === '1,1,0,10,1,11' && red === '0,0,0,10,0,10', 'another epoch, none said, a saved history\'s view read again: what was found is dropped; the same list redrawn: it stays; another file\'s: dropped with its lines, of a saved history\'s view too, whose slab then says it once more. RED (as released, for another file alone)', [now, red]);
  // …and the press that lets a newer list in itself (src/lib/chat-picture.js: a search is a door): its hit is gone to by its line in the file, which is the same in both lists
  const press = async (S, otherFile = false) => {
    const went = [], bar = Object.assign(Object.create(S.prototype), { _serverSearchResults: [{ id: 's:u:9', index: 12, line: 4304, lineOwn: true, ts: 5 }], _searchQuery: 'lamp', _messageList: { querySelectorAll: () => [] }, _updateSearchStatus() { }, _onNav() { this.placesGone(otherFile); if (otherFile) this.placesGone(); }, _getWindowBounds: () => ({ windowStart: 0, windowEnd: 0 }), _revealInEl() { }, _expandEl() { },
      _jumpToFileMatch: async (h) => { went.push(`line ${h.line}, ${Number.isFinite(h.index) ? `place ${h.index}` : 'no place'}`); return null; }, _jumpToIndex: async (i) => { went.push(`place ${i}`); return true; } });
    await bar._jumpToSearchResult(0); return `${went.join(' ') || 'nowhere'}; ${bar._pages.failed}`;
  };
  const { mod: By } = await copyOf(SEARCH_JS, 'old-place', [['      hit = { ...hit }; delete hit.index; delete hit.lineOwn;\n', '']]), { mod: Any } = await copyOf(SEARCH_JS, 'old-line', [['      if (this._pages?.otherFile) return;\n', '']]), { mod: Once } = await copyOf(SEARCH_JS, 'said-once', [['otherFile: otherFile || !!this._pages?.otherFile }', 'otherFile }']]);
  const p = [await press(ChatSearch), await press(ChatSearch, true), await press(By.ChatSearch), await press(Any.ChatSearch, true), await press(Once.ChatSearch, true)];
  ok(p[0] === 'line 4304, no place; drawn-anew' && p[1] === 'nowhere; drawn-anew', 'a hit pressed as the new list comes in: by its line, and the bar says that its results are out of date; another file\'s line is no place to go to', p);
  ok(p[2] === 'place 12; drawn-anew' && p[3] === 'line 4304, no place; drawn-anew' && p[4] === p[3], 'REDS (its place in the old list taken for one in the new; a line of the other file gone to; «another file» forgotten at the second word): a card nobody asked for', p);
});
await leg('§1 the Retry of a jump', async () => {
  // a jump to a place of the list that failed: its row goes with that list, and stays over the same list drawn again
  const run = async (Of, epoch) => { const { v, seen } = viewOf(Of, { _noteUserNav() { }, _fetchMessages: async () => { throw new Error('gone'); } }); draw(v, 1); await v.jumpToIndex(12); const row = seen.said.at(-1), retry = typeof seen.retry; v._fullViewReset(slabOf(epoch)); quiet(v); return `${row} ${retry} > ${seen.said.at(-1)}`; };
  const PART = 'Couldn\'t load that part of the conversation', now = [await run(ChatView, 2), await run(ChatView, 1)], red = await run(await viewWithout('no-place', [["kind: 'error', about: 'place', retry: again ||", "kind: 'error', retry: again ||"]]), 2);
  ok(now[0] === `${PART} function > (row gone)` && now[1] === `${PART} function > ${PART}` && red === `${PART} function > ${PART}`, 'its Retry counts by the list it failed in: the row goes when another list is drawn; RED: pressed later, it shows a card nobody asked for', [now, red]);
});
await leg('§1 a history that is not loaded', async () => {
  // 主开发 r17530 (11): whatever the cause, the answer that brings it asks; but a paired machine's copy that nobody could look at is drawn whole (row B-0577)
  const run = (Of) => [{ historyNotLoaded: 'not_shown' }, { historyNotLoaded: 'transcript_reader_restarting' }, { historyNotLoaded: 'transcript_reader_restarting', historyNotLoadedInfo: { readerCause: 'not-looked' } }, {}].map((meta) => { const { v, seen } = viewOf(Of); v._total = 40; v._probeTurns(meta); return seen.asks.length; }).join();
  const now = run(ChatView), red = run(await viewWithout('one-cause', [["!!meta?.historyNotLoaded && meta.historyNotLoadedInfo?.readerCause !== 'not-looked';", "meta?.historyNotLoaded === 'not_shown';"]]));   // stale-pins: kept — the red copy's own text
  ok(now === '0,0,1,1' && red === '0,1,1,1', 'no map is asked for before the history is there; RED (one cause alone): the whole file is read for a window that holds none of it', [now, red]);
});

// ── §2 ──
console.log('§2 a wheel at the top while the start is not known');
const handlerOf = (src) => { const at = src.indexOf("this._messageList.addEventListener('wheel', (e) => {\n      if (!this._canPaginate) return;"), end = src.indexOf('}, { passive: true });', at); if (!(at > 0 && end > at)) throw new Error('the paging wheel listener is not found'); return new Function('e', src.slice(src.indexOf('{', at) + 1, end)); };   // the listener's own words, as test-chat-trim-guard takes them
const wheelOf = (Of) => { const on = handlerOf(Of.src || read(VIEW_JS)); return (v, deltaY) => on.call(v, { deltaY, deltaMode: 0 }); };
/** a window drawn anew from position 0, its map on its way, `n` notches up */
const atTop = (Of, n = 1, over = {}) => { const w = viewOf(Of, over); w.wheel = (dy) => wheelOf(Of)(w.v, dy); draw(w.v, 1); for (let i = 0; i < n; i++) w.wheel(-100); return w; };
const saidOf = (seen) => [...seen.loading, ...seen.said].join(' | ');
await leg('§2 the map comes', async () => {
  const run = async (Of) => { const w = atTop(Of, 2), first = saidOf(w.seen), pin = w.v._pinned; w.v._lastUserScrollAt = Date.now() - 60000; w.seen.asks[0].answer(mapReply(200, 'file-1')); await tick(5); quiet(w.v); return { first, pin, end: saidOf(w.seen), paged: w.seen.paged.join(), pinned: w.v._pinned }; };
  const now = await run(ChatView);
  ok(now.first === EARLIER && now.pin, 'two notches at the top while the map is out: one word, «Loading earlier messages…»; the view still follows', now);
  ok(now.paged === 'line, 200 px kept' && !now.pinned && now.end === `${EARLIER} | done`, 'the map comes a minute later: the page above is asked with both notches, the word goes, nothing else is said', now);
  const red = await run(await viewWithout('mute', [['if (this._startUnknown()) this._awaitStart(over); else this._noEarlier(roomUp < 10); return;', 'this._noEarlier(roomUp < 10); return;']]));
  ok(red.end === NONE && red.paged === '', 'RED (the release): «No earlier messages» of a conversation that has some, and no page', red);
  const old = await run(await viewWithout('old', [['    this._noteUserInput();   // the reader\'s own notch, kept for this moment: what an automatic page asks for (_autoPagingBlocked)\n', '']]));
  ok(old.paged === 'no-input', 'RED (the notch counts from when it was made): the page is held back as nobody\'s', old);
});
await leg('§2 nothing above', async () => {
  const w = atTop(ChatView); w.seen.asks[0].answer({ ok: true, data: { gap: null } }); await tick(5); w.wheel(-100); quiet(w.v);
  ok(saidOf(w.seen) === `${EARLIER} | done | ${NONE}` && !w.seen.paged.length && w.v._pinned && !w.v._wheelCarry, 'the answer says that nothing lies above: «No earlier messages», once, the view still follows, nothing is kept', { said: saidOf(w.seen), carry: w.v._wheelCarry });
});
await leg('§2 it fails', async () => {
  const w = atTop(ChatView); w.seen.asks[0].answer({ ok: false, code: 'device-unreachable' }); await tick(5); quiet(w.v);
  ok(w.seen.said.length === 1 && w.seen.said[0].startsWith(UNREAD) && typeof w.seen.retry === 'function' && !w.seen.paged.length, 'the ask fails: the row with its cause and its Retry', w.seen.said);
  // …and asked again by itself, a notch made meanwhile: the word takes the row's place, so its outcome is said where the row stood (主开发 r17530 (13))
  const again = async (Of) => { const x = atTop(Of); x.seen.asks[0].answer({ ok: false, code: 'device-unreachable' }); await tick(5); x.v._initGapMinimap(); x.wheel(-100); x.seen.asks[1].answer({ ok: false, code: 'device-unreachable' }); await tick(5); quiet(x.v); return `${x.seen.loading.length / 2} waits, ${x.seen.said.filter((s) => s.startsWith(UNREAD)).length} said`; };
  const now = await again(ChatView), red = await again(await viewWithout('once', [['if (!this._hasEarlier()) { this._noEarlierSaid = false; this._noEarlier(true); return; }', 'if (!this._hasEarlier()) { this._noEarlier(true); return; }']]));   // stale-pins: kept — the red copy's own text
  ok(now === '2 waits, 2 said' && red === '2 waits, 1 said', 'it fails a second time under a second notch: said again; RED (said once an arrival): the word goes, and nothing stands', [now, red]);
  // …and its Retry, a person's press, brings the page they pressed for, or the row again
  const pressed = async (Of, answer) => { const x = atTop(Of); x.seen.asks[0].answer({ ok: false, code: 'device-unreachable' }); await tick(5); x.v._lastUserScrollAt = Date.now() - 60000; x.seen.retry(); x.seen.asks[1].answer(answer); await tick(5); quiet(x.v); return `${/&press=1$/.test(x.seen.asks[1].url) ? 'a press' : 'by itself'}, ${x.seen.loading.length / 2} waits, ${x.seen.said.filter((s) => s !== '(row gone)').length} said, ${x.seen.paged.join() || 'no page'}`; };
  const none = await viewWithout('no-page', [['this._initGapMinimap({ press: true }); if (this._startUnknown()) this._awaitStart(0); } }); return; }', 'this._initGapMinimap({ press: true }); } }); return; }']]);
  const p = [await pressed(ChatView, mapReply(200, 'file-1')), await pressed(ChatView, { ok: false, code: 'device-unreachable' }), await pressed(none, mapReply(200, 'file-1')), await pressed(none, { ok: false, code: 'device-unreachable' })];
  ok(p[0] === 'a press, 2 waits, 1 said, line, 0 px kept' && p[1] === 'a press, 2 waits, 2 said, no page', 'Retry: the map comes and the older page is asked; it fails again and the row stands again', p);
  ok(p[2] === 'a press, 1 waits, 1 said, no page' && p[3] === p[2], 'RED (the map alone asked again): the row goes at the press, and nothing comes in its place either way', p);
});
await leg('§2 it never comes', async () => {
  const run = async (Of) => { const w = atTop(Of, 1, { _mapSayMs: 30 }); await tick(60); return w; };
  const w = await run(ChatView), said = saidOf(w.seen);
  ok(said === `${EARLIER} | done | ${FAILED}` && typeof w.seen.retry === 'function', 'past the bound the wait ends in words, with a Retry', said);
  w.v._mapSayMs = 5000; w.seen.retry(); const asked = w.seen.asks.map((a) => a.url).at(-1);
  ok(w.seen.asks.length === 2 && /&fullturnmap=1&press=1$/.test(asked) && w.seen.loading.at(-1) === EARLIER, 'Retry asks anew, as a person\'s press, and waits under the same word', asked);
  w.seen.asks[1].answer(mapReply(200, 'file-1')); await tick(5); quiet(w.v);
  ok(w.seen.paged.join() === 'line, 100 px kept', 'the second answer brings the page the notch was made for', w.seen.paged);
  const late = await run(ChatView); late.seen.asks[0].answer(mapReply(200, 'file-1')); await tick(5); quiet(late.v);
  ok(late.seen.said.at(-1) === '(row gone)' && !late.seen.paged.length && late.v._hasEarlier(), 'the first answer comes after all: the row goes, nothing moves by itself, the next notch pages', late.seen.said);
  const other = async (Of) => { const w = await run(Of); w.v._fullViewReset(slabOf(2)); quiet(w.v); return w.seen.said.at(-1); }, gone = await other(ChatView), kept = await other(await seekWithout('row', [["if (this._historyStatusAbout === 'start' || this._historyStatusAbout === 'place') this._hideHistoryStatus?.(); ", '']]));
  ok(gone === '(row gone)' && kept === FAILED, 'the window is drawn anew: the row goes with the list it spoke of; RED (left): it stands over the new one', [gone, kept]);
  const red = await run(await viewWithout('bound', [["setTimeout(() => ended('late'), this._mapSayMs || 15000)", 'null']])); quiet(red.v);
  ok(saidOf(red.seen) === EARLIER, 'RED (no bound): the word stands for ever', saidOf(red.seen));
  red.v._startWait.end();
});
await leg('§2 taken back', async () => {
  const back = atTop(ChatView); back.wheel(100); back.seen.asks[0].answer(mapReply(200, 'file-1')); await tick(5); quiet(back.v);
  const left = atTop(ChatView); left.v._clearWheelCarry('jump'); left.seen.asks[0].answer(mapReply(200, 'file-1')); await tick(5); quiet(left.v);
  const down = atTop(ChatView); down.list.scrollTop = 400; down.seen.asks[0].answer(mapReply(200, 'file-1')); await tick(5); quiet(down.v);
  const all = [back, left, down].map((w) => `${saidOf(w.seen)} / ${w.seen.paged.join()}`);
  ok(all.every((x) => x === `${EARLIER} | done / `), 'the wheel turned round, a jump made, or the view no longer at its top: nothing is paged and nothing said', all);
});
await leg('§2 the first answer after all', async () => {
  const run = async (Of) => { const w = atTop(Of, 1, { _mapSayMs: 30 }); await tick(60); w.v._mapSayMs = 5000; w.seen.retry(); w.seen.asks[0].answer(mapReply(200, 'file-1')); await tick(5); quiet(w.v); return { paged: w.seen.paged.join(), word: w.seen.loading.at(-1), end: () => w.v._startWait?.end() }; };
  const now = await run(ChatView), red = await run(await viewWithout('first', [['probeDone(); if (crossed && !this._gapMinimapLoading) this._startWait?.end(); else this._startWait?.look();', 'probeDone(); if (!this._gapMinimapLoading) this._startWait?.look();']])); red.end();
  ok(now.paged === 'line, 100 px kept' && now.word === 'done', 'past the bound a second ask is made, and the first one\'s answer comes: the notch is answered by it', now);
  ok(red.paged === '' && red.word === EARLIER, 'RED (the newest ask alone is waited for): the word stands over a start that is known', red);
});
await leg('§2 an answer that is no longer this list\'s', async () => {
  // 主开发 r17530 (10): the copy this window is drawn from was replaced while the notch waits, and its redraw is on its way: the answer knows nothing of what lies above
  const run = async (Of) => { const w = atTop(Of); w.v._copyRedraws = 1; w.seen.asks[0].answer(mapReply(200, 'file-1')); await tick(5); quiet(w.v); return saidOf(w.seen); };
  const now = await run(ChatView), red = await run(await viewWithout('stale-home', [['probeDone(); if (crossed && !this._gapMinimapLoading) this._startWait?.end(); else this._startWait?.look();', 'probeDone(); this._startWait?.look();']]));   // stale-pins: kept — the red copy's own text
  ok(now === `${EARLIER} | done` && red === `${EARLIER} | done | ${NONE}`, 'the wait ends with it and nothing is said; RED (taken for an answer): «No earlier messages» of a conversation that has some', [now, red]);
});
await leg('§2 the cards still settle', async () => {
  const run = async (Of) => { const w = atTop(Of, 1, { _lastStructuralAt: Date.now() - 1300 }); w.v._lastStructuralAt = Date.now() - 1300; w.seen.asks[0].answer(mapReply(200, 'file-1')); await tick(5); const word = w.seen.loading.at(-1); for (let i = 0; i < 100 && !w.seen.paged.length; i++) await tick(10); quiet(w.v); return { word, paged: w.seen.paged.join() }; };
  const now = await run(ChatView), red = await run(await viewWithout('settle', [["if (how === 'home' && settles > 0 && this._hasEarlier())", 'if (false)']]));
  ok(now.word === EARLIER && now.paged === 'line, 100 px kept', 'the window was just shown when the map comes: the word stands till its cards have settled, then the page is asked', now);
  ok(red.paged === 'settling', 'RED (asked at once): the page is held back, and the word had promised it', red);
  const turned = async (Of) => { const w = atTop(Of); w.v._lastStructuralAt = Date.now() - 1000; w.seen.asks[0].answer(mapReply(200, 'file-1')); await tick(5); const word = w.seen.loading.at(-1); w.wheel(100); await tick(5); quiet(w.v); return `${word} | ${w.seen.loading.at(-1)}, ${w.seen.paged.length} page(s)`; };
  const back = await turned(ChatView), stays = await turned(await viewWithout('stays', [['await Promise.race([gone, new Promise((res) => setTimeout(res, settles + 20))]);', 'await new Promise((res) => setTimeout(res, settles + 20));']]));
  ok(back === `${EARLIER} | done, 0 page(s)` && stays === `${EARLIER} | ${EARLIER}, 0 page(s)`, 'the wheel is turned round in that time: the word goes with the notch; RED (the time is waited out): it stands over nothing', [back, stays]);
});
await leg('§2 where the history is not loaded', async () => {
  const run = async (Of) => { const w = atTop(Of, 1, { _historyNotLoadedEl: { isConnected: true } }); const said = saidOf(w.seen); w.v._startWait?.end(); await tick(); quiet(w.v); return said; };
  const now = await run(ChatView), red = await run(await viewWithout('two-rows', [[' && !this._historyNotLoadedEl?.isConnected; }', '; }']]));
  ok(now === '' && red === EARLIER, 'its line stands with its own press: the wheel says nothing beside it; RED (not asked): a second word, and a second press after it', [now, red]);
});
await leg('§2 a list made anew', async () => {
  const w = atTop(ChatView); w.v._fullViewReset(slabOf(2)); await tick(5); const gone = saidOf(w.seen);
  w.seen.asks[0].answer(mapReply(200, 'file-1')); w.seen.asks[1].answer(mapReply(500, 'file-2')); await tick(5); const between = w.seen.paged.length;
  w.wheel(-100); quiet(w.v);
  ok(gone === `${EARLIER} | done` && between === 0 && w.seen.paged.length === 1 && startOf(w.v) === '500 of file-2', 'the window is drawn anew while the notch waits: the notch is gone with it, nothing is said; the next one pages from the new start', { gone, between, paged: w.seen.paged, start: startOf(w.v) });
  const run = async (Of) => { const x = atTop(Of); x.seen.asks[0].answer({ ok: true, data: { gap: null } }); await tick(5); x.v._fullViewReset(slabOf(2)); x.seen.asks[1].answer({ ok: false, code: 'device-unreachable' }); await tick(5); x.wheel(-100); quiet(x.v); return x.seen.said; };
  const now = await run(ChatView), red = await run(await seekWithout('said', [['this._noEarlierSaid = false; ', '']]));
  ok(now.length === 2 && now[0] === NONE && now[1].startsWith(UNREAD), 'the old list had nothing above it and that was said; the new one\'s map cannot be had: that is said too, with its Retry', now);
  ok(red.length === 1, 'RED (said once is said for good): a wheel that does nothing', red);
});

// ── §3 ──
console.log('§3 a window asks for its own conversation');
await leg('§3 the page\'s asks', async () => {
  const run = async (Of, readOnly) => {
    const urls = [], f0 = globalThis.fetch, { v } = viewOf(Of, { sessionId: 'w fork', _readOnly: readOnly, _getSessionIds: () => ({ backend: 'claude', backendSessionId: 'c-1', cwd: '/w' }) });
    globalThis.fetch = async (u) => { if (String(u).startsWith('/api/session-messages')) urls.push(String(u)); return { ok: true, json: async () => ({ messages: [], total: 60, turns: [] }) }; };
    try { v.loadHistory(cards(60), 60, false, { normEpoch: 1 }); await v._fetchMessagePage(0, 50); } finally { globalThis.fetch = f0; }
    quiet(v); return urls.map((u) => `${/turnmap=1/.test(u) ? 'map' : 'page'} ${new URL(u, 'http://x').searchParams.get('webuiId')}`).join(', ');
  };
  const live = await run(ChatView, false), view = await run(ChatView, true);
  ok(live === 'map w fork, page w fork', `a live window names itself at the turn map and at each page (${live})`);
  ok(view === 'map null, page null', `a saved history's view names no conversation: there is none of its own (${view})`);
  const red = await run(await viewWithout('noid', [["(!this._readOnly || floor0)) { query.set('webuiId', this.sessionId);", '(!this._readOnly || floor0)) {']]), false);
  ok(red === 'map w fork, page null', `RED (the release's page ask): ${red}`);
});
await leg('§3 the hub\'s answer', async () => {
  const { createTranscriptService } = require('../src/transcript-service.js');
  const conv = (name, n) => { const all = Array.from({ length: n }, (_, i) => ({ id: `${name}:${i}` })); return { backend: 'claude', claudeSessionId: 'c-1', backendSessionId: 'c-1', cwd: '/w', host: null, _historyLoaded: true, _normalizer: { total: n, messages: all, slice: (o, l) => all.slice(o, o + l), turnMap: () => [{ of: name }] } }; };
  const svc = createTranscriptService({ activeSessions: new Map([['w-parent', conv('parent', 9)], ['w-fork', conv('fork', 5)]]), createSessionMessages() { throw new Error('a file was read'); }, hosts: null });
  const ref = (webuiId) => ({ backend: 'claude', sessionId: 'c-1', cwd: '/w', webuiId }), page = async (id) => { const p = await svc.page(ref(id), { offset: 0, limit: 2 }), m = await svc.turnmap(ref(id)); return `${p.messages[0].id} of ${p.total}, map ${m.turns[0].of}`; };
  const own = await page('w-fork'), parent = await page('w-parent'), none = await page(undefined);
  ok(own === 'fork:0 of 5, map fork' && parent === 'parent:0 of 9, map parent', `two live conversations under one id: each window is answered from its own list (${own}; ${parent})`);
  ok(none === 'parent:0 of 9, map parent', `RED (the ask without the window's own id, the release): the fork's window is handed its parent's cards (${none})`);
});

report();
