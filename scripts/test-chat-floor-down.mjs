#!/usr/bin/env node
// A FLOOR, THE WAY DOWN (E8 cut (ii), unit 12; 主开发 r16897 (2c); row B-54e3; lane lg-vault-file): a window may lie wholly before the first card the hub's list still holds. What
// lies between is in the file's lines alone, so the next step down is a jump by line to where the reader stands, and who follows the end goes to the newest. In-process: the page's
// REAL methods over the hub's own two routes (./lib/floor-page.mjs). No browser, no socket. THE WAY UP: test-chat-floor.
// THE ORACLE: the same conversation, its file loaded whole and never cut.
//   §1 A READER: the ask, their card where it stood, every card once down to the file's end and up to its first line; an end one before the floor, at it, one past it;
//      a list cut while the page by place is on its way
//   §2 WHO FOLLOWS THE END, and a step nobody asked for
//   §3 WHERE THEY STAND: a card without a line at the pane's edge; no line at all
//   §4 WHILE IT IS ON ITS WAY: the wheel goes on, turns back, another jump, a second notch
//   §5 WHAT COMES IS NOT IT: a read that fails, another place, a page without their card, another file, a list that begins earlier
//   §6 THE LINK CAME BACK and the list begins past the window: a reader, who follows the end, a jumped view, a window that ends at the floor
//   §7 A CARD OF BEFORE THE FLOOR COMES BACK as a create at the list's end, its old copy drawn still: in a window across the floor, one wholly older, on an older page, in a jumped view
// REDS: one cure taken out of a copy by a string-exact edit, judged on the witness its own leg names.
import './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import { checker } from './lib/check.mjs';
import { J, pool, chat, loaded, sigs, say, typed, when } from './lib/floor-hub.mjs';
import { El } from './lib/chat-window-stand.mjs';
import { hub, spent, copyOf, viewWithout, floorWithout, Page, WHOLE, idle, world, attached, opened, shown, drawn, asksOf, below, up, toTop } from './lib/floor-page.mjs';   // the page, the hub, the conversation of 200 lines

const { ok, report } = checker();
const leg = async (name, fn) => { const t = performance.now(); try { await fn(); } catch (e) { ok(false, `${name}: the leg threw`, String((e && e.stack) || e).split('\n').slice(0, 5).join(' | ')); } finally { console.log(`    (${name}: ${Math.round(performance.now() - t)} ms)`); } };   // a leg's own throw is that leg's red; every later leg still runs

const LINE = (await world()).list().map((m) => m.srcLine);   // place → line
/** the reader's own card: the first at the pane's upper edge, by its line, and how far it stands from there */
const edge = (p) => { const l = p.list, el = l.children.find((c) => c._rawMsg && c.offsetTop + c.offsetHeight > l.scrollTop); return { line: el._rawMsg.srcLine, id: el._rawMsg.id, px: Math.round(el.offsetTop - l.scrollTop) }; };
/** where the card of a line stands now (null: it is not drawn) */
const at = (p, line) => { const el = p.list.children.find((c) => c._rawMsg?.srcLine === line); return el ? Math.round(el.offsetTop - p.list.scrollTop) : null; };
const toBottom = (p) => { p.list.scrollTop = p.list.scrollHeight; };
/** every height a real one, and the end of the window in the pane */
const ready = (p) => { p.list.box.classList.add('chat-no-content-visibility'); toBottom(p); p.seen.said.length = 0; p.asked0 = hub.asks.length; return p; };
/** the window of places 0 … 50, its reader at its end; the hub cut its list at place `F` since */
const lower = async (Of, F = 64, o = {}) => {
  const w = await world(), p = await opened(Of, w, o); await p.v.jumpToIndex(10); await idle(); p.v._loading = false;
  if (F != null) w.floor(LINE[F]);
  return ready(p);
};
/** ONE NOTCH DOWN at the end of what is drawn, as the page's wheel takes it at its bottom edge; `p.was`: where the reader stood, `p.now`: where that card stands after */
const notch = async (p) => {
  const v = p.v; toBottom(p); p.was = edge(p);
  if (v._teleported) { if (Number.isFinite(v._gapDownIdleUntil)) v._gapDownIdleUntil = 0; v._maybeSeekLater(); } else if (v._windowEnd < v._total) void v._extendBottom();
  await idle(); p.now = at(p, p.was.line); v._loading = false; return p;
};
/** …down to the end, by whichever road → how many notches */
const toEnd = async (p, lines = 200, most = 24) => { let n = 0; while (n < most && (p.v._teleported ? p.v._gapCursorDown < lines : p.v._windowEnd < p.v._total)) { await notch(p); n++; } return n; };
const roads = (p) => p.asks.slice(p.asked0).filter((a) => a.road !== 'info').map((a) => a.road);
/** is what is drawn one stretch of the conversation, each card once? */
const run = (p, all = WHOLE) => { const got = drawn(p), i = all.indexOf(got[0]); return i >= 0 && J(got) === J(all.slice(i, i + got.length)); };
/** the step was taken: one jump, for the line of the card they read; that card where it stood; no word of it; nothing left out, nothing asked for from before the floor */
const step = (p, all) => ({ asked: roads(p), line: Number(asksOf(p, 'jump')[0]?.q.want) === p.was.line, moved: p.now === null ? null : p.now - p.was.px, jumped: p.v._teleported, run: run(p, all), below: below(p), said: p.seen.said.slice() });
const STEP = J({ asked: ['jump'], line: true, moved: 0, jumped: true, run: true, below: 0, said: [] });
const HEAD = ["    if (this._endsBelowFloor()) return this._stepDown({ quiet });   // the list let go of what follows this window: by its lines, or to the newest (src/lib/chat-floor.js)\n", ''];

try {
  console.log('§1 A READER');
  await leg('§1 the step, then to the end, then to the first line', async () => {
    const got = {}; for (const [name, o] of Object.entries({ 'the map of the file is home': {}, 'the map could not be read': { map: 'failed' } })) {
      const p = await notch(await lower(Page, 64, o)), one = step(p), n = await toEnd(p); await toTop(p);
      got[name] = [one, J(drawn(p)) === J(WHOLE), n < 24, p.v._teleported];
    }
    ok(Object.values(got).every(([one, ...rest]) => J(one) === STEP && J(rest) === '[true,true,true]'), 'a notch at the end of a window that lies wholly before the list: one jump by line to the card they read, which stands where it stood; no word of it; from there every card once, down to the file\'s end and up to its first line', got);
    // the same over a page that ends long before the file does: the way on is page by page, by its lines
    const p = await lower(Page); hub.jump = 60; await notch(p); const one = step(p), held = drawn(p).length, n = await toEnd(p), down = run(p) && drawn(p).at(-1) === WHOLE.at(-1); await toTop(p);
    ok(one.moved === 0 && one.jumped && one.run && one.asked.every((r) => r === 'jump') && one.said.length === 0 && n > 2 && held < 80 && down && J(drawn(p)) === J(WHOLE), 'a page of sixty lines: the way on goes page after page by the lines, to the file\'s end', { one, held, n, down });
    const reds = {
      'asked for by a place the list let go of': [await viewWithout('no-head', [HEAD]), (s) => s.below > 0],
      'read from the list\'s own first line': [await floorWithout('from-floor', [['const tele = await this._seekTeleport(spot.line)', 'const tele = await this._seekTeleport(floor.line)']]), (s) => !s.jumped],
      'their card is not put where it stood': [await floorWithout('not-put', [['        if (i >= 0) this._landPlace(place, cards, i);\n', '']]), (s) => s.moved !== 0],
    };
    const whole = []; for (const [what, [Of, off]] of Object.entries(reds)) { const q = await lower(Of); hub.jump = 60; await notch(q); if (!off(step(q))) whole.push([what, step(q)]); }
    ok(whole.length === 0, 'RED, three times: each rule taken out asks for what is not there, does not come to the card they read, or moves it', whole);
  });
  await leg('§1 the end one before the floor, at it, one past it', async () => {
    const got = {}; for (const F of [51, 50, 49]) { const p = await notch(await lower(Page, F)), one = roads(p), first = asksOf(p, 'list')[0]; await toEnd(p); got[F] = [one[0], first ? Number(first.q.offset) : null, p.now - p.was.px, run(p) && drawn(p).at(-1) === WHOLE.at(-1), below(p), p.seen.said.length]; }
    ok(J(got) === J({ 49: ['list', 50, 0, true, 0, 0], 50: ['list', 50, 0, true, 0, 0], 51: ['jump', null, 0, true, 0, 0] }), 'a window that ends where the list begins, or past it, is read on by place; one that ends a card before it, by line: every card once', got);
  });
  await leg('§1 the list is cut while the page is on its way', async () => {
    const rise = async (Of, F, when) => { const p = await lower(Of, null); let once = true; hub[when] = async (a) => { if (a.road === 'list' && once) { once = false; p.w.floor(LINE[F]); } }; await notch(p); hub.before = hub.after = null; return p; };
    const some = await rise(Page, 64, 'before'), none = await rise(Page, 128, 'before'), late = await rise(Page, 64, 'after');
    const two = J({ ...JSON.parse(STEP), asked: ['list', 'jump'] });
    ok(J(step(some)) === two && J(step(none)) === two, 'it let go of a part of the page asked for, or of all of it: the same notch goes on by the lines, their card where it stood, and no word', [step(some), step(none)]);
    ok(J(roads(late)) === '["list"]' && late.v._windowEnd === 100 && run(late) && late.now === late.was.px, 'cut after the answer had left: the page is laid', [roads(late), late.v._windowEnd]);
    const follows = async (Of) => { const p = await lower(Of, null), v = p.v; v._setPinned(true, 'the leg'); hub.before = async (a) => { if (a.road === 'list') { hub.before = null; p.w.floor(LINE[64]); } }; await v._extendBottom(); await idle(); return [roads(p), v._windowEnd, v._pinned, run(p) && drawn(p).at(-1) === WHOLE.at(-1), below(p), p.seen.said.length]; };
    const goes = await follows(Page), fails = await follows(await viewWithout('no-part-pinned', [['      if (page.at > from && gen === this._windowGen && this._endsBelowFloor()) { rose = true; break; }\n', '']]));
    ok(J(goes) === J([['list', 'list'], 144, true, true, 0, 0]) && fails[1] !== 144 && fails[5] === 1, 'cut under the page down of a window that follows the end: the newest are drawn, and it follows on; RED: it stops where it was, with «couldn\'t load»', [goes, fails]);
    const row = await rise(await viewWithout('no-part', [['      if (page.at > from && gen === this._windowGen && this._endsBelowFloor()) { rose = true; break; }\n', '']]), 64, 'before'), err = await rise(await viewWithout('no-all', [['      if (e?.code === HISTORY_FLOOR && e.known && gen0 === this._windowGen && this._endsBelowFloor()) { rose = true; return; }\n', '']]), 128, 'before');
    const ends = [], own = await lower(Page, null, { over: { _dropWheelCarry(d, why) { ends.push(why); } } }); hub.before = async (a) => { if (a.road === 'list') { hub.before = null; own.w.floor(LINE[64]); } }; await own.v._extendBottom(50, { quiet: true }); await idle();
    ok(J([roads(own), own.v._teleported, own.v._loading, own.seen.said.length, ends]) === J([['list'], false, true, 0, ['extendBottom:end']]), 'a page nobody asked for meets the cut: nothing more is asked for, and it ends as every page does (its lock is lifted a moment later, and a notch made meanwhile is heard)', [roads(own), own.v._loading, ends]);
    ok(!row.v._teleported && row.seen.said.length === 1 && !err.v._teleported && err.seen.said.length === 1, 'RED: the notch that met it ends in «couldn\'t load», nothing drawn', [step(row), step(err)]);
  });

  console.log('§2 WHO FOLLOWS THE END');
  await leg('§2 the newest, and nothing by itself', async () => {
    const end = async (Of, o) => { const p = await lower(Of); p.v._setPinned(true, 'the leg'); const nav = p.v._lastNavAt || 0; await p.v._extendBottom(50, o); await idle(); return [roads(p), p.v._teleported, p.v._pinned, p.v._windowEnd, run(p) && drawn(p).at(-1) === WHOLE.at(-1), below(p), (p.v._lastNavAt || 0) === nav, p.seen.said.length]; };
    const want = J([['list'], false, true, 144, true, 0, true, 0]), loud = await end(Page), quiet = await end(Page, { quiet: true });
    ok(J(loud) === want && J(quiet) === want, 'a window that follows the end and lies before the list, with or without a turn of the wheel: the newest are drawn, it follows them on, and no press is written', [loud, quiet]);
    const many = async (Of) => { const p = await lower(Of); p.v._setPinned(true, 'the leg'); for (let i = 0; i < 6; i++) void p.v._extendBottom(); await idle(); return [roads(p).length, p.v._windowEnd]; };
    const once = await many(Page), each = await many(await floorWithout('asks-anew', [['if (!this._toNewest) try {', 'try {']]));
    ok(J(once) === '[1,144]' && each[0] === 6, 'six notches in one breath: the newest are asked for once; RED: each asks anew, and the answer before it is nobody\'s', [once, each]);
    /** a swipe that goes on while they are on their way: each notch stamps where the reader stands, and asks */
    const swipe = async (Of, act) => { const p = await lower(Of), v = p.v; v._setPinned(true, 'the leg'); hub.before = async (a) => { if (a.road !== 'list') return; hub.before = null; await new Promise((r) => setTimeout(r, 3)); act(v); }; await v._extendBottom(); await idle(); return [roads(p).length, v._windowEnd, v._pinned]; };
    const turns = (v) => { v._notePositioning('wheel'); void v._extendBottom(); }, on = [await swipe(Page, turns), await swipe(Page, (v) => v._noteUserNav('the leg')), await swipe(Page, (v) => v._setPinned(false, 'the leg'))], dropped = await swipe(await floorWithout('any-stamp', [['{ user: false, stale: () => !this._pinned || nav() !== was }', '{ user: false }']]), turns);
    ok(J(on) === '[[1,144,true],[1,50,true],[1,50,false]]' && dropped[1] === 50, 'a wheel that goes on meanwhile takes nothing from it; a press elsewhere, and the end let go of, do; RED: the notch drops the answer and asks for nothing itself', [on, dropped]);
    const red = await end(await floorWithout('no-follower', [['      if (this._pinned) {   // each notch', '      if (false) {   // each notch']]));
    ok(red[1] === true && red[2] === false, 'RED: it is taken to the old lines by a jump, and follows no more', red);
    /** a step of the page's own, for a reader; and four states in which nothing is asked */
    const still = async (Of, set, o = {}) => { const p = await lower(Of), cards = p.list.children.slice(), st = p.list.scrollTop; set(p.v); await p.v._stepDown(o); await idle(); return [roads(p).length, p.list.children.length === cards.length && cards.every((c) => c.isConnected), p.list.scrollTop === st, p.seen.said.length]; };
    const NONE = '[0,true,true,0]', got = { 'nobody asked for it': await still(Page, () => { }, { quiet: true }), 'hidden': await still(Page, (v) => { v._suspended = true; }), 'a page is on its way': await still(Page, (v) => { v._loading = true; }), 'the old picture stands': await still(Page, (v) => { v._picture = {}; }), 'a list that is moving': await still(Page, (v) => { v._copyStands = null; }) };
    const own = await still(await floorWithout('by-itself', [['      if (quiet) return false;\n', '']]), () => { }, { quiet: true });
    ok(Object.values(got).every((x) => J(x) === NONE) && own[0] === 1, 'a reader\'s window asks for nothing by itself, nor in four other states; RED: it does', { got, own });
  });

  console.log('§3 WHERE THEY STAND');
  await leg('§3 a card without a line', async () => {
    /** the cards from the reader's own on, `n` of them, know no line of the file, as a card of the hub's own; `off`: how far above the window's end they read → p.up, p.down: the nearest above and below that do, each with its line and where it stands */
    const blank = async (Of, n, { off = 0, from = 0 } = {}) => {
      const p = await lower(Of), v = p.v, list = v._messages; p.list.scrollTop -= off; const i = list.findIndex((m) => m.id === edge(p).id), far = (m) => (m ? { m, line: m.srcLine, px: Math.round(v._elements.get(m.id).offsetTop - p.list.scrollTop) } : null);
      p.up = far(list[i + from - 1]); p.down = far(list[i + n]); list.slice(Math.max(0, i + from), i + n).forEach((m) => { m.srcLine = null; }); void v._extendBottom(); await idle(); return p;
    };
    /** which of the two was asked for, and where it stands now, against where it stood */
    const seen = (p, c) => [Number(asksOf(p, 'jump')[0]?.q.want) === c?.line, at(p, c?.line), c?.px, p.v._teleported, p.seen.said.length];
    const next = await blank(Page, 2), none = await blank(Page, 99), far = await blank(Page, 9, { off: 900 }), [a, b, c] = [seen(next, next.down), seen(none, none.up), seen(far, far.up)];
    ok(a[0] && a[1] === a[2] && a[2] > 0 && a[3] && !a[4], 'the card at the edge knows no line: the next below it in the pane that does is asked for, and stands where it stood', a);
    ok([b, c].every((x) => x[0] && x[1] === 0 && x[2] <= -90 && x[3] && !x[4]) && none.down === null && far.down.px >= 600, 'none in the pane does: the nearest above, which stands at the edge now, whole', [b, c, far.down?.px]);
    const wide = await blank(await floorWithout('any-below', [['const k = up < 0 || (down >= 0 && top(down) < list.clientHeight) ? down : up;', 'const k = down >= 0 ? down : up;']]), 9, { off: 900 });
    ok(!seen(wide, wide.up)[0] && seen(wide, wide.down)[0], 'RED: a card a screen further on is asked for in its stead', [seen(wide, wide.up), seen(wide, wide.down)]);
    const p = await blank(Page, 99, { from: -99 }); let clicks = 0; p.v._scrollBtn.click = () => { clicks++; };
    const row = p.v._historyStatus; row?.retry?.();
    ok(roads(p).length === 0 && !p.v._teleported && J(p.seen.said) === J(['Couldn\'t load more messages']) && clicks === 1 && p.v._loading === false, 'no card of the window knows its line: said, with the way to the newest; nothing is asked for', [roads(p), p.seen.said, clicks]);
  });

  await leg('§3 what they had opened', async () => {
    /** the last card of the window has a part that the person opened, 900 px long: they read far down in it */
    const read = async (Of) => {
      const w = await world(), p = await opened(Of, w); let marks = 0; const part = (open) => Object.assign(new El('details', 900, 'chat-tool-output'), { open }), plain = p.v._renderers.renderAssistantMsg;
      p.v._renderers.renderAssistantMsg = (m) => { const el = plain(m); if (m.srcLine === LINE[49]) el.appendChild(part(false)); return el; };
      await p.v.jumpToIndex(10); await idle(); p.v._loading = false; p.v._elements.get(p.v._messages.at(-1).id).appendChild(part(true)); w.floor(LINE[64]); ready(p); p.v._search = { hasHighlight: true, applyHighlightLayer() { marks++; } };
      await notch(p); const el = p.list.children.find((c) => c._rawMsg?.srcLine === LINE[49]); return [p.v._teleported, p.was.line === LINE[49] && p.was.px, p.now, el.querySelector('details')?.open, marks];
    };
    const got = await read(Page), red = await read(await floorWithout('closed', [[' this._keepWhatWasOpened(was, mark);', '']]));
    ok(J(got) === '[true,-390,-390,true,1]', 'a part they had opened is open in the new card, before the landing measures: the line they read stays; and a search\'s marks are on the new cards', got);
    ok(red[2] === 0 && red[3] === false, 'RED: the part is closed, and what they read is gone from the pane', red);
    /** words they had marked: taken by the cards that stand, and marked again (chat-picture.js, test-chat-picture §5) once the new ones are laid where they stood */
    const marked = async (Of) => { const seen = [], p = await lower(Of, 64, { over: { _textKept({ cards, mark }) { seen.push(cards.length, mark(3).id === String(cards[3].m.id)); return 'their words'; }, _markAgain(x) { seen.push(x, this._teleported, at(p, p.was.line) - p.was.px); } } }); await notch(p); return seen; };
    const words = await marked(Page), lost = await marked(await floorWithout('unmarked', [["        if (text) this._placeTry('mark', () => this._markAgain(text));   // words they had marked are marked on the new cards\n", '']]));
    ok(J(words) === J([50, true, 'their words', true, 0]) && lost.length === 2, 'words they had marked with the mouse are marked on the new cards, behind the landing; RED: the marking goes with the old ones', [words, lost]);
  });

  console.log('§4 WHILE IT IS ON ITS WAY');
  const P = Page.prototype, REAL = { over: { _applyWheelCarry: P._applyWheelCarry, _dropWheelCarry: P._dropWheelCarry, _clearWheelCarry: P._clearWheelCarry } };
  /** one notch, and what happens while its page is on its way */
  const meanwhile = async (Of, f) => { const p = await lower(Of, 64, REAL); let once = true; hub.before = async (a) => { if (a.road !== 'jump' || !once) return; once = false; p.cards = p.list.children.slice(); await f(p); }; await notch(p); hub.before = null; return p; };
  await leg('§4 the wheel goes on', async () => {
    const fling = (p) => { for (let i = 0; i < 3; i++) { p.v._addWheelCarry('down', 120); void p.v._extendBottom(); } };
    const got = await meanwhile(Page, fling), more = await meanwhile(Page, (p) => { for (let i = 0; i < 20; i++) p.v._addWheelCarry('down', 120); }), red = await meanwhile(await floorWithout('px-lost', [["if (px > 0) { this._addWheelCarry('down', px);", "if (false) { this._addWheelCarry('down', px);"]]), fling);
    ok(roads(got).length === 1 && got.now - got.was.px === -360 && !got.v._wheelCarry && got.v._placeLanded === null && run(got), 'three notches more: one ask, and the view stands 360 px further down, as the hand turned; nothing is kept for later', [step(got), got.v._wheelCarry]);
    ok(more.now !== null && more.now - more.was.px === -600, 'a long fling: a view\'s height at most, as at every page of the window', more.now - more.was.px);
    ok(red.now - red.was.px === 0, 'RED: the notches turned meanwhile are lost', red.now - red.was.px);
    const thrown = async (Of) => { const p = await notch(await lower(Of)); p.list.scrollTop += 40; await new Promise((r) => setTimeout(r, 40)); return at(p, p.was.line) - p.was.px; };   // a throw of the finger goes on with no act to its name
    const free = await thrown(Page), tied = await thrown(await floorWithout('held', [['        this._placeLanded = null;   // the pages down hold nothing either\n', '']]));
    ok(free === -40 && tied === 0, 'a throw of the finger goes on over the landing; RED: the card is taken back to where it stood', [free, tied]);
    await new Promise((r) => setTimeout(r, 60));
    ok(got.now === at(got, got.was.line), '…and nothing takes the card back to where it stood', [got.now, at(got, got.was.line)]);
  });
  await leg('§4 the heights come back', async () => {
    /** 1.6 s after the landing, as after any jump: the browser may put its estimates back for the cards that are not on the screen */
    const later = async (Of) => { const heights = [], p = await lower(Of, 64, { over: { _setStableHeights(on) { heights.push(on); } } }), real = globalThis.setTimeout, due = []; globalThis.setTimeout = (f, ms, ...a) => (ms === 1600 ? (due.push(f), 0) : real(f, ms, ...a)); try { await notch(p); } finally { globalThis.setTimeout = real; } const landed = heights.at(-1); due.at(-1)?.(); return [p.v._teleported, landed, heights.at(-1)]; };
    const { installChatPlace } = await copyOf('src/lib/chat-place.js', 'heights-stay', [["if (!this._teleported && [...list.children].some(", 'if ([...list.children].some(']]); class Stays extends Page { } installChatPlace(Stays);   // stale-pins: kept — the red copy's own text
    const got = await later(Page), red = await later(Stays);
    ok(J(got) === '[true,true,false]' && J(red) === '[true,true,true]', 'they are real ones for the landing, and the browser\'s own again after it; RED: every card of that window, and of each page read further down, is laid out whole for its life', [got, red]);
  });
  await leg('§4 a newer act', async () => {
    const ACTS = {
      'the wheel turned back': (p) => { p.list.scrollTop -= 200; },
      'a press that takes them elsewhere': (p) => { p.v._noteUserNav('the leg'); },
      'the window drawn anew': (p) => { p.v._windowGen = (p.v._windowGen || 0) + 1; },
      'the list drawn anew': (p) => { p.v._gapRedraws = (p.v._gapRedraws || 0) + 1; },
      'the window hidden': (p) => { p.v._suspended = true; },
      'the window closed': (p) => { p.v._disposed = true; },
    };
    const stands = (p) => [p.v._teleported, p.cards.every((c) => c.isConnected) && p.list.children.length === p.cards.length, p.seen.said.length], got = {}; for (const [name, f] of Object.entries(ACTS)) got[name] = stands(await meanwhile(Page, f));
    ok(Object.values(got).every((x) => J(x) === '[false,true,0]'), 'six acts while the page is on its way: it is not laid, and no word', got);
    const OUT = [['gen !== this._windowGen || redraws !== this._gapRedraws || acts() !== acted || (stands() > stood + 1 && list.scrollHeight - list.scrollTop - list.clientHeight > 1)) return true;', 'false) return true;']], any = await floorWithout('any-act', OUT), lost = {}; for (const name of Object.keys(ACTS).slice(0, 4)) lost[name] = stands(await meanwhile(any, ACTS[name]))[0];
    lost['the window hidden'] = stands(await meanwhile(await floorWithout('hidden-too', [['if (this._disposed || this._suspended || this._picture || gen !==', 'if (this._disposed || this._picture || gen !==']]), ACTS['the window hidden']))[0];
    ok(Object.values(lost).every((x) => x === true), 'RED: the page is laid over each of the five', lost);
    const shut = stands(await meanwhile(await floorWithout('closed-too', [['if (this._disposed || this._suspended || this._picture || gen !==', 'if (this._suspended || this._picture || gen !==']]), ACTS['the window closed'])); ok(shut[0] || shut[2] === 1, 'RED: a closed window is drawn, or told that its page could not be loaded', shut);
    const grows = (p) => { Object.defineProperty(p.list, 'clientHeight', { get: () => 640, configurable: true }); };   // the pane grows by forty px (a keyboard closes): the list, at its end, gives way
    const taller = await meanwhile(Page, grows), misread = await meanwhile(await floorWithout('grown-is-back', [[' && list.scrollHeight - list.scrollTop - list.clientHeight > 1)) return true;', ')) return true;']]), grows);
    ok(taller.v._teleported && taller.now === taller.was.px + 40 && run(taller) && !misread.v._teleported && misread.seen.said.length === 0, 'the pane grows meanwhile and the list, at its end, gives way: no turn back, the step lands; RED: it ends without a word', [step(taller), misread.v._teleported]);
    const shrinks = (p) => { const { list } = p, i = list.children.findIndex((c) => c._rawMsg?.srcLine === p.was.line); list.children[i - 1].h -= 60; list.st -= 60; list.children.at(-1).h += 80; };   // a card above grows short, and the browser holds what is read; the last one grows, so the list is not at its end
    const still = await meanwhile(Page, shrinks), fooled = await meanwhile(await floorWithout('by-number', [['stands = () => this._standsAt(spot.el).offsetTop - list.scrollTop', 'stands = () => -list.scrollTop']]), shrinks);
    ok(still.v._teleported && still.now === still.was.px && !fooled.v._teleported, 'a card above theirs grows short meanwhile: no turn back, the step lands; RED: it ends without a word', [step(still), fooled.v._teleported]);
    // a jump somebody pressed is on its way: the notch under it asks for nothing, and the jump lands
    const over = async (Of) => { const p = await lower(Of); let go; const held = new Promise((r) => { go = r; }); hub.before = async (a) => { if (a.road === 'jump' && Number(a.q.want) === 150) await held; }; const jump = p.v._seekTeleport(150); await new Promise((r) => setTimeout(r, 2)); void p.v._extendBottom(); await new Promise((r) => setTimeout(r, 5)); const n = asksOf(p, 'jump').length; go(); await jump; await idle(); return [n, p.v._teleported, at(p, 150) !== null && Math.abs(at(p, 150) - 300) <= 90, p.v._teleOut]; };
    const f = await lower(Page); f.v._setPinned(true, 'the leg'); f.v._teleOut = 1; await f.v._extendBottom(50, { quiet: true }); await idle(); ok(roads(f).length === 0, '…nor does the page of one who follows the end overtake it', roads(f));
    const one = await over(Page), both = await over(await floorWithout('over-a-jump', [['this._copyStands === null || this._teleOut) return false;', 'this._copyStands === null) return false;']]));
    ok(J(one) === '[1,true,true,0]' && both[0] === 2, 'a notch while a jump is on its way: that jump alone is asked for, and it lands; RED: two asks', [one, both]);
  });

  console.log('§5 WHAT COMES IS NOT IT');
  await leg('§5 five answers', async () => {
    const LOAD = 'Couldn\'t load more messages', stays = (p) => !p.v._teleported && p.now === p.was.px && run(p);
    /** one notch over such an answer → [the pane stays, what is said, the row's press]; then the row is pressed, the hub well again */
    const met = async (Of, set) => {
      const p = await lower(Of); let clicks = 0; p.v._scrollBtn.click = () => { clicks++; }; set(p); await notch(p);
      const out = [stays(p), p.seen.said.slice(), p.anew]; hub.fail = hub.after = null; const row = p.v._historyStatus; p.asked0 = hub.asks.length;
      if (row?.retry) { p.v._loading = false; row.retry(); await idle(); out.push(clicks ? 'the newest' : p.v._teleported && at(p, p.was.line) === p.was.px ? 'landed' : 'nothing'); }
      return out;
    };
    const jumpOnly = (f) => () => { hub.after = async (a, body) => { if (a.road === 'jump') f(body); }; };   // the hub's own answer, but for this
    const beside = (p) => { hub.after = async (a, body) => { if (a.road === 'jump') body.messages = body.messages.filter((m) => m.srcLine !== p.was.line); }; };
    const got = {
      'the read failed': await met(Page, () => { hub.fail = (a) => a.road === 'jump'; }),
      'another line of their record': await met(Page, jumpOnly((body) => { body.landed = LINE[20]; })),   // a stretch the file holds twice, by the hub's own word
      'a page without their card': await met(Page, jumpOnly((body) => { body.messages = body.messages.slice(-20); })),
      'a page with the cards round theirs alone': await met(Page, beside),
      'another file': await met(Page, jumpOnly((body) => { body.file = 'another'; })),
    };
    ok(J(got) === J({ 'the read failed': [true, [LOAD], 0, 'landed'], 'another line of their record': [true, [LOAD], 0, 'the newest'], 'a page without their card': [true, [LOAD], 0, 'landed'], 'a page with the cards round theirs alone': [true, [LOAD], 0, 'landed'], 'another file': [true, [LOAD], 0, 'landed'] }), 'the pane stays as it was and it is said, with a press that helps: the same step again, or, where their record\'s first place is another, the newest', got);
    /** the hub began again and holds the list from its first load on, with no floor */
    const { byte } = (await world()).session._residentStart, other = async (Of) => {
      const p = await lower(Of); p.w.session._historyFloor = null; p.w.session._residentStart = { ...p.w.session._residentStart, byte };
      const out = []; for (let i = 0; i < 2; i++) { await notch(p); out.push([stays(p), p.anew, p.seen.said.length]); } return out;
    };
    const anew = await other(Page), blind = await other(await floorWithout('other-list', [["if (data?.tailStartLine < floor.line && floor === this._historyFloor) {", 'if (false) {']]));
    ok(J(anew) === '[[true,1,0],[true,1,1]]' && blind[0][1] === 0, 'a list that begins earlier than the floor this window knows: laid nowhere, the window is read anew, once, and then it is said; RED: it is not', [anew, blind]);
    const fell = await lower(Page), told = console.error, heard = []; fell.v._installSeekSentinel = () => { throw new Error('the leg: it cannot be laid'); }; console.error = (...x) => heard.push(x.map(String).join(' ')); try { await notch(fell); } finally { console.error = told; }
    ok(fell.anew === 1 && heard.length === 1 && heard[0].includes('could not be laid'), 'a page that cannot be laid once the pane is empty: the window is drawn anew, never left so', [fell.anew, heard]);
    const twice = await met(await floorWithout('any-landing', [['        if (tele?.landed != null && tele.landed !== spot.line) { miss(newest); return true; }', '        ']]), jumpOnly((body) => { body.landed = LINE[20]; body.messages = body.messages.slice(0, 30); })), none = await met(await floorWithout('any-page', [["        if (!on || (data.file && floor.file && data.file !== floor.file)) { miss(again); return true; }\n", '        if (!on) return true;\n']]), jumpOnly((body) => { body.messages = body.messages.slice(-20); }));
    const near = await met(await floorWithout('its-stead', [['find(s.place.mark) >= 0', '(find(s.place.mark) >= 0 || find.instead(s.place.mark) >= 0)']]), beside);
    ok(near[1].length === 0 && !near[0], 'RED: a page without their card is laid by the card beside it, and the pane stands elsewhere', near);
    ok(twice[3] !== 'the newest' && none[1].length === 0, 'RED: its press asks for the same line once more; a page without their card, and no word of it', [twice, none]);
  });

  console.log('§6 THE LINK CAME BACK');
  const long = chat(400), LW = await loaded(long), ALL = sigs(LW, LW.list());
  /** a page that saw the conversation up to place `end`; the hub's list grew to 304 cards meanwhile, and was cut at place `F`. The attach says it, and the page asks for what it missed */
  const offline = async (Of, { end = 144, F = 200, pinned = false, press = false, jump = null, over = {}, before = null } = {}) => {   // `before`: what had happened to the window by then
    const w = await world(null, { of: long }), all = w.list(), saw = JSON.parse(J(all.slice(end - 50, end)));
    const p = await opened(Of, w, { map: null, said: { messages: saw, totalCount: end, normEpoch: w.session._normEpoch }, over: { _applyInitHealth() { }, _turnSeqNote() { }, _noHole: P._noHole, ...over } }), v = p.v, draw = v._onCreateMessage;
    v._onCreateMessage = function (m, place) { return !this._loadingHistory && (this._teleported || (!this._pinned && this._windowEnd < this._total)) ? P._onCreateMessage.call(this, m, place) : draw.call(this, m, place); };   // away from the end: the page's own word for a live card
    if (jump != null) { await v._seekTeleport(jump); await idle(); }
    if (before) await before(v);
    const hear = v._onOp; v._onOp = () => { }; w.floor(all[F].srcLine); v._onOp = hear;   // out of touch
    ready(p); if (pinned) v._setPinned(true, 'the leg'); p.cards = p.list.children.slice(); p.was = edge(p);
    v._floorSet({ ...w.session._historyFloor }); await v._reattachCatchUp({ press, total: w.mm().total }); await idle(); p.now = at(p, p.was.line); return p;
  };
  const kept = (p) => p.list.children.length === p.cards.length && p.cards.every((c) => c.isConnected) && p.now === p.was.px;
  await leg('§6 a window wholly older', async () => {
    const p = await offline(Page), v = p.v, one = [roads(p).length, kept(p), v._total, v._windowEnd, J(v._missed), p.anew, p.seen.said.length];
    ok(J(one) === J([0, true, 304, 144, J({ at: 144, known: 144, out: false }), 0, 0]), 'a hundred and sixty cards missed, fifty-six of them let go of: nothing is asked for, no card moves, the count is the hub\'s, and the page knows that it shows the end no more', one);
    say(p.w, typed(when(401), 'a word from another window')); const live = [kept(p), v._total, v._newMsgCount, v._holed()];
    ok(J(live) === '[true,305,1,true]', 'the next live message is counted on the arrow, not drawn below the gap', live);
    await notch(p); const s = step(p, ALL), n = await toEnd(p, 400);
    ok(J(s) === STEP && n < 24 && run(p, ALL) && drawn(p).at(-1) === ALL.at(-1) && v._missed === null, 'and down from there: by its lines, their card where it stood, every card once to the file\'s end', { s, n, missed: v._missed });
    const strips = async (Of) => { let turns = 0; await offline(Of, { over: { _probeTurns() { turns++; } } }); return turns; }, turns = await strips(Page), stale = await strips(await floorWithout('strip-stale', [['      else { this._probeTurns?.(); this._chatMinimap', '      else { this._chatMinimap']]));
    ok(turns === 2 && stale === 1, 'the strip asks for its rows anew, for no message came that could bring them (once at the load, once now); RED: once', [turns, stale]);
    /** the link was lost before, and that answer never came: the page keeps the mark it had, and an ask may go out for it again */
    const twice = async (Of) => { const p = await offline(Of, { before: (v) => { v._missed = { at: 144, known: 144, out: true }; } }); return [roads(p).length, kept(p), J(p.v._missed), p.v._total]; };
    const held = await twice(Page), stuck = await twice(await floorWithout('hole-out', [['if (hole) hole.out = false; else if (at >= known)', 'if (!hole && at >= known)']]));
    ok(J(held) === J([0, true, J({ at: 144, known: 144, out: false }), 304]) && JSON.parse(stuck[2]).out === true, 'the link lost a second time: the mark of the first loss stays, and is no ask that is out; RED: the way down waits for an answer that nobody sends', [held, stuck]);
    /** a window that did not show the end when the link was lost: it missed nothing there */
    const midway = async (Of) => { const p = await offline(Of, { before: async (v) => { await v.jumpToIndex(10); await idle(); v._loading = false; } }); return [roads(p).length, kept(p), p.v._windowEnd, p.v._total, p.v._holed()]; };
    const mid = await midway(Page), blamed = await midway(await floorWithout('any-end', [['else if (at >= known) this._missed =', 'else this._missed =']]));
    ok(J(mid) === J([0, true, 50, 304, false]) && blamed[4] === true, 'a window that ends far before the end missed nothing: it has no hole, only more below it; RED: it passes for one that waits for messages', [mid, blamed]);
    const red = await offline(await viewWithout('asks-over', [['    if (this._endsBelowFloor()) return this._missedBelowFloor(hole, press, total);', '    ']]));
    ok(roads(red).length === 1 && !run(red, ALL), 'RED: the newest are laid below the window, with fifty-six cards on no page', [roads(red), drawn(red).length]);
    const old = await offline(await floorWithout('no-mark', [['if (hole) hole.out = false; else if (at >= known) this._missed = { at, known, out: false };', 'if (hole) hole.out = false;']]));
    ok(old.v._holed() === false, 'RED: the page passes for one that has shown the end', J(old.v._missed));
  });
  await leg('§6 who follows the end, a press, a jumped view, the floor itself', async () => {
    const f = await offline(Page, { pinned: true }), g = await offline(Page, { press: true });
    ok(J([f, g].map((p) => [roads(p).length, p.anew, kept(p)])) === '[[0,1,true],[0,1,true]]', 'who follows the end, and who pressed for the missed ones: the window is drawn anew from the hub\'s list', [f, g].map((p) => [roads(p), p.anew, kept(p)]));
    const j = await offline(Page, { jump: 100 }), i = [kept(j), j.v._teleported, below(j), j.v._missed, j.seen.said.length];
    const asks = below(await offline(await viewWithout('catch-any', [['missedStart - 1, this._floorAt());', 'missedStart - 1);']]), { jump: 100 }));   // stale-pins: kept — the red copy's own text
    ok(J(i) === '[true,true,0,null,0]' && asks === 1, 'a jumped view: no card moves, and nothing before the floor is asked for; RED: a place that the list let go of', [i, asks]);
    const got = {}; for (const [name, end] of [['at the floor', 200], ['one past it', 201]]) { const p = await offline(Page, { end }); got[name] = [asksOf(p, 'list').map((a) => Number(a.q.offset)), p.v._windowEnd, run(p, ALL) && drawn(p).at(-1) === ALL.at(-1), p.now - p.was.px]; }
    ok(J(got) === J({ 'at the floor': [[200], 304, true, 0], 'one past it': [[200], 304, true, 0] }), 'a window that ends where the list begins, or one card past it: what was missed is laid below it', got);
  });

  console.log('§7 A CARD COMES BACK');
  const live = (Of) => ({ over: { _onCreateMessage: Of.prototype._onCreateMessage, _withViewportAnchor: Of.prototype._withViewportAnchor, _forceScrollToBottom() { this._messageList.scrollTop = this._messageList.scrollHeight; }, _applyInitHealth() { }, _turnSeqNote() { }, _scheduleScrollBtnSync() { } } });
  /** the card of line `line` (a call) stands at the end of the hub's list again, answered now, and is said as a create: what unit 14 will do with one it keeps beside the list */
  const again = (p, m) => { const mm = p.w.mm(), card = { ...JSON.parse(J(m)), status: 'complete', answered: 1 }; mm.messages.push(card); mm.messageIndex.set(card.id, card); p.v._onOp(JSON.parse(J({ op: 'create', message: card }))); return card; };
  /** its copies on the page: where each stands among the cards, and is it the answered one; and does every card from the floor on stand at the place the hub's list gives it */
  const copies = (p, id) => shown(p).map((m, i, all) => (m.id === id ? [i === all.length - 1 ? 'end' : 'above', m.answered || 0].join(' ') : null)).filter(Boolean);
  const placed = (p) => { const { v } = p, F = v._floorAt(), hubs = p.w.list(); return v._messages.length === v._windowEnd - v._windowStart && v._messages.every((m, i) => v._windowStart + i < F || m.id === hubs[v._windowStart + i - F]?.id); };
  const tuned = (p) => { p.v._renderers.patchRewindBtn = () => { }; return p; };
  /** the newest fifty, the floor among them (place 104, line 150), and the call of line 142 before it; its reader reads line `read`, `px` from the edge */
  const across = async (Of, read, px, pinned = false) => {
    const w = await world(), p = ready(tuned(await opened(Of, w, { map: null, ...live(Of) }))), m = w.list().find((x) => x.srcLine === 142), n = p.v._total; w.floor(150);
    if (pinned) p.v._setPinned(true, 'the leg'); else p.list.scrollTop += at(p, read) - px;
    p.was = pinned ? null : at(p, read); again(p, m); await idle();
    return { p, m, got: [copies(p, m.id), p.v._windowStart, p.v._windowEnd - n, p.v._total - n, placed(p), p.asks.length - p.asked0, p.seen.said.length] };
  };
  await leg('§7 a window across the floor that shows the end', async () => {
    const ONE = J([['end 1'], 95, 1, 1, true, 0, 0]);
    const above = await across(Page, 141, -10), own = await across(Page, 142, -40), next = own.p.list.children.find((c) => c._rawMsg?.srcLine === 144), end = await across(Page, null, 0, true);
    ok([above, own, end].every((x) => J(x.got) === ONE), 'the old copy goes and the new one stands at the end, once; it is counted, and each card from the floor on stands at the place the hub gives it', [above.got, own.got, end.got]);
    ok(at(above.p, 141) === -10 && Math.round(next.offsetTop - own.p.list.scrollTop) === 50 && end.p.v._pinned && end.p.list.scrollHeight - end.p.list.scrollTop - 600 < 2, 'what is read stays: the card at the edge, or, where that very card goes, the next one; who follows the end stands at it', [at(above.p, 141), next.offsetTop - own.p.list.scrollTop, end.p.list.scrollHeight - end.p.list.scrollTop - 600]);
    const over = await across(await viewWithout('passed-over', [['    this._cameBack(msg, place);   // from before the floor, back at the end\n', '']]), 141, -10);
    ok(J(over.got.slice(0, 4)) === J([['above 0'], 94, 0, 0]), 'RED: it is passed over for its name: never shown where it stands now, and not counted', over.got);
    const start = await across(await floorWithout('start-stays', [[' this._windowStart += 1;', '']]), 141, -10), moved = await across(await floorWithout('no-hold', [['this._withViewportAnchor(go, leaves)', 'this._withViewportAnchor(go)']]), 142, -40), to = moved.p.list.children.find((c) => c._rawMsg?.srcLine === 144);
    ok(!start.got[4] && Math.round(to.offsetTop - moved.p.list.scrollTop) !== 50, 'RED: every place of the window is one off; and the next card slides under the edge', [start.got, to.offsetTop - moved.p.list.scrollTop]);
  });
  await leg('§7 a reader away from the end', async () => {
    /** the window of places 0 … 50, a floor at place `F`, the call of line 62 (place 34) in the pane → it comes back */
    const away = async (Of, F) => { const p = tuned(await lower(Of, F, live(Of))), m = p.v._messages.find((x) => x.srcLine === 62), n = p.v._total; p.list.scrollTop += at(p, 62) - 200; const cards = p.list.children.length; again(p, m); await idle(); return { p, m, got: [copies(p, m.id), at(p, 62), p.list.children.length - cards, p.v._windowStart, p.v._windowEnd, p.v._total - n, p.v._newMsgCount, roads(p).length] }; };
    const TOLD = J([['above 1'], 200, 0, 0, 50, 1, 1, 0]), low = await away(Page, 64), mid = await away(Page, 40);
    ok(J(low.got) === TOLD && J(mid.got) === TOLD, 'a window wholly older, and one across that ends before the end: the new one is counted, and the copy they look at says what it says, where it stood', [low.got, mid.got]);
    const steps = []; while (steps.length < 12 && mid.p.v._windowEnd < mid.p.v._total) { await notch(mid.p); steps.push(mid.p.now - mid.p.was.px); }
    const cards = drawn(mid.p), its = cards.at(-1), rest = WHOLE.filter((s) => s !== its), i = rest.indexOf(cards[0]);
    ok(J(copies(mid.p, mid.m.id)) === '["end 1"]' && i >= 0 && J(cards.slice(0, -1)) === J(rest.slice(i)) && placed(mid.p) && steps.every((d) => d === 0) && below(mid.p) === 0, 'read on to the end: it stands there, once, every other card once and in its place; the page that brought it moved nothing', { steps, copies: copies(mid.p, mid.m.id), placed: placed(mid.p), n: cards.length });
    await notch(low.p); const jumped = low.p.v._teleported; for (let i = 0; i < 6 && at(low.p, 62) === null; i++) { low.p.list.scrollTop = 0; await up(low.p); }
    const old = shown(low.p).filter((m) => m.srcLine === 62);
    ok(jumped && run(low.p) && old.length === 1 && old[0].id !== low.m.id, 'and by the lines from a window wholly older, down and up again: the file\'s own cards, once, this one by the name of its place (its own is the list\'s now)', [jumped, run(low.p), old.map((m) => m.id), low.m.id]);
    const mute = await away(await floorWithout('not-told', [['if (counted) { const { id, srcLine, ...says } = msg; this._onEditMessage(id, says); return; }', 'if (counted) return;']]), 64), gone = await away(await floorWithout('taken-away', [['if (counted) { const { id, srcLine, ...says } = msg; this._onEditMessage(id, says); return; }', '']]), 64);
    ok(J(mute.got[0]) === '["above 0"]' && gone.got[0].length === 0, 'RED: the copy asks on for what was answered; or it goes from under their hand', [mute.got, gone.got]);
  });
  await leg('§7 the last card of a window goes as the page brings its new one', async () => {
    /** the window ends where the list begins, and its last card is the one that came back: which cards of the next page are taken for new ones */
    const last = async (Of) => {
      const fresh = [], set = live(Of); set.over._reserveFreshHeights = (els) => { fresh.push(els.map((el) => el._rawMsg.id)); };
      const p = tuned(await lower(Of, 50, set)), m = p.v._messages.at(-1), before = new Set(shown(p).map((x) => x.id)); again(p, m); await idle(); const n = p.v._windowEnd; fresh.length = 0; toBottom(p); await p.v._extendBottom(200); await idle();
      const all = fresh.flat(); return [n, copies(p, m.id), all.length === new Set(all).size && all.filter((id) => before.has(id) && id !== m.id).length === 0, placed(p)];
    };
    const got = await last(Page), red = await last(await viewWithout('by-the-last', [['      const stood = new Set(list.children);', '      const last = list.children.at(-1);'], ["      for (const el of list.children) if (!stood.has(el) && el.classList.contains('chat-msg')) fresh.push(el);\n", "      for (const el of list.children.slice(list.children.indexOf(last) + 1)) if (el.classList.contains('chat-msg')) fresh.push(el);\n"]]));
    ok(J(got) === '[50,["end 1"],true,true]' && red[2] === false, 'the page that brings it takes its own cards for new ones, each once, and none that stood there; RED (counted from the last card, which went): every card of the window is laid out as a new one', { got, red });
  });
  await leg('§7 copies drawn by the file\'s lines', async () => {
    const w = await world(), p = ready(tuned(await opened(Page, w, { ...live(Page) }))), m = w.list().find((x) => x.srcLine === 92), n = p.v._total; w.floor(150);
    p.list.scrollTop = 0; for (let i = 0; i < 6 && at(p, 92) === null; i++) { await up(p); p.list.scrollTop = 0; } const by = p.list.children.find((c) => c._rawMsg?.srcLine === 92)?.classList.contains('chat-gap-msg');
    p.list.scrollTop += at(p, 95) - 30; again(p, m); await idle();
    ok(by && J(copies(p, m.id)) === '["end 1"]' && at(p, 95) === 30 && p.v._windowStart === 94 && p.v._total === n + 1 && placed(p), 'an older page had drawn it: that copy goes, what is read stays, and the window begins where it did', [by, copies(p, m.id), at(p, 95), p.v._windowStart, p.v._total - n]);
    const jw = await world(), j = tuned(await opened(Page, jw, { ...live(Page) })), k = jw.list().find((x) => x.srcLine === 62), t = j.v._total; jw.floor(150); await j.v._seekTeleport(62); await idle(); ready(j); j.list.scrollTop += at(j, 62) - 200; const cards = j.list.children.length;
    again(j, k); await idle();
    ok(j.v._teleported && J(copies(j, k.id)) === '["above 1"]' && at(j, 62) === 200 && j.list.children.length === cards && j.v._total === t + 1 && j.v._newMsgCount === 1, 'a jumped view: counted, and the copy at its line says what the new one says', [copies(j, k.id), at(j, 62), j.list.children.length - cards, j.v._total - t, j.v._newMsgCount]);
  });
  await leg('§7 a page on its way, and a new record read before its word', async () => {
    /** the page of places 44 … 94 has left the hub; the list is cut, and the card of place 98 comes back before that page is home */
    const race = async (Of) => { const w = await world(), p = ready(tuned(await opened(Of, w, { map: null, ...live(Of) }))), m = w.list().find((x) => x.srcLine === 142); let sent = 0; hub.after = async (a) => { if (a.road !== 'list' || sent++) return; w.floor(150); again(p, m); }; await p.v._extendTop(); await idle(); hub.after = null; return [p.v._windowEnd - p.v._windowStart === p.v._messages.length, placed(p), copies(p, m.id)]; };
    const got = await race(Page), red = await race(await floorWithout('page-laid', [["if (i >= 0 && this._loading && !this._loadingHistory) {", 'if (false) {']]));
    ok(J(got) === '[true,true,["end 1"]]' && !red[0], 'a page asked for by the old places is dropped, as at a card of the past; RED: it is laid, and every place is one off', [got, red]);
    const w = await world(), j = tuned(await opened(Page, w, { ...live(Page) })); w.floor(150); await j.v._seekTeleport(162); await idle(); const m = shown(j).find((x) => x.srcLine === 162), n = j.v._total, { srcLine, ...born } = m; j.v._onOp(JSON.parse(J({ op: 'create', message: { ...born, answered: 1 } })));
    ok(J(copies(j, m.id)) === '["above 0"]' && j.v._total === n + 1, 'a record from past the floor, read by its line before its own word came: its copy is no older one, and is left as it was read', [copies(j, m.id), j.v._total - n]);
  });
  await leg('§7 the same word twice, and no floor', async () => {
    const p = ready(tuned(await opened(Page, await world(), { map: null, ...live(Page) }))), say2 = (line) => { const n = p.v._total, m = p.v._messages.find((x) => x.srcLine === line); p.v._onOp(JSON.parse(J({ op: 'create', message: { ...m, answered: 1 } }))); return [p.v._total - n, copies(p, m.id)]; };
    const none = say2(142); p.w.floor(150); const past = say2(162);
    ok(J([none, past]) === J([[0, ['above 0']], [0, ['above 0']]]), 'with no floor, and for a card that stands past it, a create of a card that is drawn is the same word twice: passed over, as ever', [none, past]);
  });
} catch (e) { ok(false, `the suite threw: ${e && e.stack}`); } finally { try { pool.close(); } catch { } }
console.log(Object.entries(spent).map(([k, v]) => `${k} ${Math.round(v)}`).join(' · '));
report();
