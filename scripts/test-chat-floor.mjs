#!/usr/bin/env node
// A FLOOR, THE PAGE's HALF (E8 cut (ii), unit 12; 主开发 r16897 (2b); row B-54e3; lane lg-vault-file): the hub's list may begin later than the conversation, and a
// person reads up over that place as if it were not there. In-process: the REAL methods of the page (src/lib/chat-view.js, chat-view-seek.js, chat-floor.js,
// chat-needs-card.js, chat-search.js) over a stand-in window, and THE HUB's OWN TWO ROUTES over a conversation whose list was cut by the hub's own step (./lib/floor-page.mjs).
// No browser, no socket. THE WAY DOWN: test-chat-floor-down. Who cuts, and when: test-history-trim.
// THE ORACLE: the same conversation, its file loaded whole and never cut.
//   §1 THE FACT: who sets it, who raises it, what never moves it; at a rise nothing is asked for, no card goes and no door
//   §2 UP, over the floor: five windows, two states of the page's map, the range's cards and the old slab, every card once and in order; a rise while a page is on its way, by the op or by
//      the answer alone; a cut between two cards of one record; a window whose top was let go of, or that begins at the file's first line; the Retry of a page that failed; with no floor: a
//      file that was replaced, a paired machine's, a jumped view of a conversation held whole
//   §3 A PLACE THAT WAS KEPT: five targets round the floor, and each of those who hand a place on
//   §4 ANOTHER LIST ANSWERED, and an answer that does not say the word
//   §5 A REWIND ABOVE THE FLOOR: the door stands on what the list let go of, the press is taken by the hub's own verdict, and the marks reach every card that is drawn and a page on its way
//   §6 WHO MUST SAY WHERE THE LIST BEGINS
//   §7 THE TWO CENSUSES: every door by its caller, and every 0 beside a place; red copies that ADD one
// REDS: one cure taken out of a copy by a string-exact edit, judged on the witness its own leg names.
import { anchored } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { El } from './lib/chat-window-stand.mjs';
import { J, CWD, HUB, LIVE, routes, pool, mod, read, when, typed, said, agent, call, result, chat, loaded, born, sigs, KINDS, NAMES } from './lib/floor-hub.mjs';
import { MU, hub, toasts, spent, copyOf, viewWithout, seekWithout, floorWithout, needsWithout, Page, VIEW_JS, SEARCH_JS, MAP_JS, recs, WHOLE, idle, world, attached, opened, shown, drawn, lineNow, asksOf, below, up, toTop, faults } from './lib/floor-page.mjs';   // the page, the hub, the conversation of 200 lines

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { listName } = mod('src/history-seam.js');
const { ok, report } = checker();
const leg = async (name, fn) => { const t = performance.now(); try { await fn(); } catch (e) { ok(false, `${name}: the leg threw`, String((e && e.stack) || e).split('\n').slice(0, 5).join(' | ')); } finally { console.log(`    (${name}: ${Math.round(performance.now() - t)} ms)`); } };   // a leg's own throw is that leg's red; every later leg still runs


try {
  console.log('§1 THE FACT');
  /** a window and a floor that came some way → [what the page holds now, was a card taken or drawn, asks sent] */
  const heard = async (Of, how, { at = 60, o = {} } = {}) => {
    const w = await world(), p = await opened(Of, w, { map: null, ...o }), cards = p.list.children.slice(), n = hub.asks.length;
    const F = await how(p, w, at), f = p.v._historyFloor;
    return { knows: !!f && f.at === (F || w.session._historyFloor).at && f.line === (F || w.session._historyFloor).line, cards: J(cards.map((c) => c.isConnected)) === J(cards.map(() => true)) && p.list.children.length === cards.length, asked: hub.asks.length - n, p, w };
  };
  /** the page hears no op from here on: what it learns, it learns from the answer named */
  const deaf = (p) => { p.v._onOp = () => { }; };
  const WAYS = {
    'the op': async (p, w, at) => { w.floor(at); },
    'the op, while the newest page is read': async (p, w, at) => { p.v._tailHold = { ops: [] }; w.floor(at); const f = p.v._historyFloor; p.kept = p.v._tailHold.ops.length; p.v._tailHold = null; return f || w.session._historyFloor; },
    'an attach that finds its cards drawn': async (p, w, at) => { deaf(p); w.floor(at); p.lay(); },
    'an attach that lays its cards': async (p, w, at) => { deaf(p); w.floor(at); p.v._total = -1; const said = attached(w); p.v._messageList.querySelectorAll('.chat-msg').forEach((el) => el.remove()); p.v._messages = []; p.v._elements.clear(); p.v._renderedMsgIds.clear(); p.lay(said); return w.session._historyFloor; },
    'a resume by its missed frames': async (p, w, at) => { deaf(p); w.floor(at); p.v._applyHeldResume({ type: 'attached', slab: 'held', replay: [], normEpoch: w.session._normEpoch, historyFloor: { ...w.session._historyFloor } }); },
  };
  await leg('§1 the ways', async () => {
    const got = {}; for (const [name, how] of Object.entries(WAYS)) { const x = await heard(Page, how); got[name] = [x.knows, x.asked, name.includes('lays') || x.cards]; }
    ok(Object.values(got).every((x) => J(x) === '[true,0,true]'), 'the page knows where the hub\'s list begins by each of five ways, asks for nothing at it and takes no card away', got);
    const reds = {
      'the op': await viewWithout('no-op', [["      } else if (op.op === 'historyFloor') {\n        this._floorRaise(op.historyFloor);\n", '']]),
      'the op, while the newest page is read': await viewWithout('no-held-op', [["this._tailHold.ops.push(op); if (op.op === 'historyFloor') this._floorRaise(op.historyFloor); return;", 'this._tailHold.ops.push(op); return;']]),   // stale-pins: kept — the red copy's own text
      'an attach that finds its cards drawn': await viewWithout('no-skip', [["n: messages.length }); this._floorSet(meta?.historyFloor);", 'n: messages.length });']]),
      'an attach that lays its cards': await viewWithout('no-lay', [['    this._floorSet(meta?.historyFloor);   // where the hub\'s list begins, with the cards', '    // where the hub\'s list begins, with the cards']]),
      'a resume by its missed frames': await viewWithout('no-resume', [['    this._floorSet(msg.historyFloor);   // before the replay', '    // before the replay']]),
    };
    const lost = {}; for (const [name, Of] of Object.entries(reds)) lost[name] = (await heard(Of, WAYS[name])).knows;
    ok(Object.values(lost).every((x) => x === false), 'RED, each way\'s own line taken out: the page does not know it', lost);
    // the two that need a socket, or the maker of a window, by their text: where the same list is attached again and its missed messages are asked for; and a resumed conversation's first page
    const view = read(VIEW_JS), life = read('src/lib/session-lifecycle.js');
    ok(view.includes('      this._floorSet(msg.historyFloor);\n      this._reattachCatchUp({ total: msg.totalCount });\n') && /\$\{hostId \? '' : `&historyFloor=\$\{HISTORY_FLOOR\}&names=1`\}`, askInit\(/.test(life) && life.includes('chatView.loadHistory(data.messages, data.total, undefined, data.historyFloor ? { historyFloor: data.historyFloor } : undefined);'), 'by their text: a link that came back over the same list, and the first page of a conversation that is resumed', null);
  });
  await leg('§1 what moves it', async () => {
    const w = await world(60), p = await opened(Page, w, { map: null }), F = { ...p.v._historyFloor }, v = p.v, now = () => v._historyFloor.at;
    const lower = v._floorRaise({ ...F, at: F.at - 8, line: F.line - 10 }), kept = now(), other = v._floorRaise({ ...F, at: F.at + 8, line: F.line + 10, epoch: F.epoch + 1 }), still = now(), junk = [v._floorRaise(null), v._floorRaise({ at: 'x', line: 3 })], higher = v._floorRaise({ ...F, at: F.at + 8, line: F.line + 10 });
    ok(lower === true && kept === F.at && other === false && still === F.at && J(junk) === '[false,false]' && higher === true && now() === F.at + 8, 'it is raised and never lowered; the floor of another list, by its epoch, and what is no floor, move nothing', { lower, kept, other, still, junk, higher, now: now() });
    // a window no epoch was said to (an older hub): the floor counts only while no redraw came since the ask went out
    const q = await opened(Page, w, { map: null, epoch: false }), n = q.v._gapRedraws || 0, G = { ...q.v._historyFloor }, same = q.v._floorRaise({ ...G, at: G.at + 1 }, n), after = q.v._floorRaise({ ...G, at: G.at + 9 }, n - 1);
    ok(same === true && after === false && q.v._historyFloor.at === G.at + 1, 'a window that was told no epoch: the floor an answer says counts while the window was not drawn anew since the ask', { same, after });
    const none = await opened(Page, await world(), { map: null });
    ok(none.v._historyFloor === null && none.v._floorAt() === 0, 'a list that was never cut: there is none', none.v._historyFloor);
    const red = async (tag, edits, f) => { const x = await opened(await floorWithout(tag, edits), w, { map: null }); return f(x.v, x.v._historyFloor); };
    const down = await red('lowered', [['if (floor.at > this._floorAt()) { this._floorSet(floor);', 'if (true) { this._floorSet(floor);']], (y, g) => { y._floorRaise({ ...g, at: g.at - 8, line: g.line - 10 }); return y._historyFloor.at === g.at; });
    const any = await red('any-list', [['if (this._drawnEpoch ? floor.epoch !== this._drawnEpoch : redraws != null && redraws !== (this._gapRedraws || 0)) return false;', '']], (y, g) => y._floorRaise({ ...g, at: g.at + 8, epoch: g.epoch + 1 }));
    ok(down === false && any === true, 'RED: a floor that came late moves it down; any list\'s floor is taken', { down, any });
  });
  await leg('§1 at a rise', async () => {
    /** the page had learned, from a hub that cut without saying it, that «its list begins at line 60»; and three cards wear the rewind's button */
    const rise = async (Of) => {
      const w = await world(), p = await opened(Of, w, { newest: 140 }), v = p.v; v._gapBounds = { ...v._gapBounds, tailStartLine: 60 };
      const wears = [30, 60, 90].map((line) => p.list.children.find((el) => el._rawMsg?.srcLine === line)); for (const el of wears) el.appendChild(new El('button', 0, 'chat-rewind-btn'));
      const n = hub.asks.length, cards = p.list.children.length; w.floor(60);
      return { start: v._gapBounds.tailStartLine, buttons: wears.map((el) => el.children.filter((c) => c.classList.contains('chat-rewind-btn')).length), asked: hub.asks.length - n, gone: cards - p.list.children.length };
    };
    const got = await rise(Page), start = await rise(await floorWithout('start-kept', [['if (this._gapBounds && this._gapBounds.tailStartLine === floor.line)', 'if (false)']]));
    ok(J(got) === J({ start: null, buttons: [1, 1, 1], asked: 0, gone: 0 }), 'a start that was the floor\'s own is forgotten, a message older than it keeps its «Rewind to here» (§5); nothing is asked for and no card goes', got);
    ok(start.start === 60, 'RED: the floor\'s line stands for the line of place 0', { start: start.start });
  });

  console.log('§2 UP, OVER THE FLOOR');
  const long = chat(400), LW = await loaded(long), ALL = sigs(LW, LW.list());   // twice as long: more cards than a window keeps, and a jump's page that has something above it
  /** the five windows: `newest` cards drawn; the list was cut at line `at` before (`late` false) or after they were drawn; `jump`: the window was then taken to that place */
  const WINDOWS = { 'past the floor': { at: 60 }, 'at the floor': { at: 60, newest: 112 }, 'across the floor': { at: 60, newest: 130, late: true }, 'wholly older': { at: 100, late: true, jump: 10 }, 'begun between two cards of one record': { at: 60, newest: 124, late: true } };
  const scene = async (Of, name, o = {}) => {
    const { at, newest = 50, late = false, jump = null } = WINDOWS[name], w = await world(late ? null : at), p = await opened(Of, w, { newest, ...o });
    if (jump != null) { await p.v.jumpToIndex(jump); await idle(); p.v._loading = false; }
    if (late) w.floor(at);
    p.asked0 = hub.asks.length; p.acts = await toTop(p); return p;
  };
  await leg('§2 five windows', async () => {
    const start = {};
    for (const [name, x] of Object.entries(WINDOWS)) { const w = await world(x.late ? null : x.at), p = await opened(Page, w, { newest: x.newest || 50, map: null }); if (x.jump != null) await p.v.jumpToIndex(x.jump); if (x.late) w.floor(x.at); start[name] = [p.v._windowStart, p.v._windowEnd, p.v._floorAt(), shown(p)[0].srcLine]; }
    ok(J(start) === J({ 'past the floor': [94, 144, 32, 137], 'at the floor': [32, 144, 32, 60], 'across the floor': [14, 144, 32, 37], 'wholly older': [0, 50, 64, 20], 'begun between two cards of one record': [20, 144, 32, 44] }), 'a premise: where each window stands, the place the list begins at, and the line of the first card drawn', start);
    const MAPS = { 'the map of the file is home': {}, 'the map could not be read': { map: 'failed' } }, OFF = Object.fromEntries(Object.entries(MAPS).map(([how, o]) => [`each page drawn by the hub itself; ${how}`, { ...o, cards: false }]));
    for (const [how, o] of Object.entries({ ...MAPS, ...OFF })) {
      const bad = {}; for (const name of Object.keys(WINDOWS)) { const p = await scene(Page, name, o), f = faults(p); if (f.length || p.acts >= 24) bad[name] = [p.acts, f]; }
      ok(Object.keys(bad).length === 0, `${how}: from each of the five windows up to the first line, every card once and in its order; the end is said once; no ask names a place before the floor`, bad);
    }
  });
  await leg('§2 its reds', async () => {
    const reds = {
      'the list\'s own first line for every window': [await floorWithout('own-line', [['      if (!(this._windowStart < floor.at)) return floor.line;\n', '      return floor.line;\n']]), 'wholly older', {}],
      'not one line past the window\'s first card': [await floorWithout('one-past', [['return own ? Math.min(own.srcLine + 1, floor.line) : null;', 'return own ? own.srcLine : null;']]), 'begun between two cards of one record', {}],
      'up by position while the window begins past place 0': [await floorWithout('by-zero', [['if (!this._teleported && this._windowStart > this._floorAt()) return this._extendTop(count);', 'if (!this._teleported && this._windowStart > 0) return this._extendTop(count);']]), 'at the floor', {}],
      'the older part only where a map of the file came': [await seekWithout('by-map', [['if (!this._teleported && !this._gapMinimapActive && !this._historyFloor) return;', 'if (!this._teleported && !this._gapMinimapActive) return;']]), 'at the floor', { map: 'failed' }],
      'an older part only where a map of the file came': [await viewWithout('no-earlier', [['this._windowStart > 0 || this._historyFloor) return true;', 'this._windowStart > 0) return true;']]), 'wholly older', { map: 'failed' }],   // stale-pins: kept — the red copy's own text
      'a page asked for from before the floor': [await viewWithout('from-zero', [['askedFrom = Math.max(this._floorAt(), top - slab);', 'askedFrom = Math.max(0, top - slab);']]), 'past the floor', {}],   // stale-pins: kept — the red copy's own text
      'the end of the file is no fact': [await seekWithout('no-end', [['    this._atStart = true;   // the file\'s first line was read', '    // the file\'s first line was read']]), 'at the floor', {}],
    };
    const whole = []; for (const [what, [Of, name, o]] of Object.entries(reds)) { const p = await scene(Of, name, o); if (!faults(p).length && p.acts < 24) whole.push(what); }
    ok(whole.length === 0, `RED, ${Object.keys(reds).length} times: each rule taken out leaves a stretch out, reads one twice, asks for what is not there, or never comes to the end`, whole);
  });
  await leg('§2 a rise while a page is on its way', async () => {
    /** the newest fifty drawn, one notch up; the hub cuts its list at line `at` when the ask is there (`when` before) or after it was answered → the page */
    const rise = async (Of, at, when, { early = false, ...o } = {}) => {   // `early`: the answer is home before the hub's own word of it is
      const w = await world(), p = await opened(Of, w, o), hear = p.v._onOp, late = []; let once = true; if (early) p.v._onOp = (op) => { late.push(op); };
      hub[when] = async (a) => { if (a.road !== 'list' || !once) return; once = false; w.floor(at); };
      await up(p); hub.before = hub.after = null; if (early) { p.late = late.length; p.v._onOp = hear; for (const op of late) p.v._onOp(op); }
      p.first = [p.v._windowStart, asksOf(p, 'list').length, asksOf(p, 'lines').length, p.seen.said.slice(), shown(p).length]; p.acts = await toTop(p); return p;
    };
    const short = await rise(Page, 100, 'before'), none = await rise(Page, 140, 'before'), late = await rise(Page, 60, 'after'), blind = await rise(Page, 140, 'before', { map: 'failed' });
    ok(short.first[0] === 64 && faults(short).length === 0, 'the list let go of a part of the page asked for: what it still holds is laid, and the next notch goes on by the lines', [short.first, faults(short)]);
    ok(none.first[0] === 94 && none.first[1] === 1 && none.first[2] === 1 && none.first[3].length === 0 && none.first[4] > 50 && faults(none).length === 0, 'it let go of all of it: the same notch goes on by the lines of the file, one ask more, and no row is said', [none.first, faults(none)]);
    ok(faults(late).length === 0 && faults(blind).length === 0, 'the list was cut after the answer left; and where the page has no map of the file', [faults(late), faults(blind)]);
    const E = { early: true }, part = await rise(Page, 100, 'before', E), all = await rise(Page, 140, 'before', E), mute = await rise(await viewWithout('answer-mute', [['const known = !otherList && !!data?.historyFloor && this._floorRaise(data.historyFloor, redraws0);', 'const known = false;']]), 140, 'before', E);
    ok(part.late === 1 && all.late === 1 && J([part.first, all.first]) === J([short.first, none.first]) && faults(part).length === 0 && faults(all).length === 0, 'the answer comes before the hub\'s word that its list was cut: the page learns it from the answer, and the two go the same way', [part.first, faults(part), all.first, faults(all)]);
    ok(mute.first[3].length === 1 && mute.first[4] === 50, 'RED (what an answer says of the floor is not heard): «couldn\'t load», with nothing drawn', mute.first);
    const row = await rise(await viewWithout('no-second-road', [['      if (e?.code === HISTORY_FLOOR && e.known) { older = gen0 === this._windowGen; return; }', '']]), 140, 'before');
    ok(row.first[3].length === 1 && row.first[4] === 50, 'RED: the notch that met it ends in «couldn\'t load», with nothing drawn', row.first);
    // a road that was closed for a line it did not know: a window whose cards know no line says so, with the way that is left
    const w = await world(), p = await opened(Page, w, { newest: 130, map: null }); for (const m of p.v._messages) m.srcLine = null; w.floor(60); await up(p);
    ok(p.seen.said.length === 1 && /earlier messages/.test(p.seen.said[0]) && hub.asks.slice(p.asked0).length === 0, 'no card of the window knows its line: said, and nothing is asked for', [p.seen.said, hub.asks.length - p.asked0]);
  });
  await leg('§2 the Retry of a page that failed', async () => {
    /** a page by place fails (or comes shorter than what stands above), the list lets go of all of it, and its Retry is pressed */
    const place = async (Of, short) => {
      const w = await world(), p = await opened(Of, w); if (short) hub.after = async (a, body) => { if (a.road === 'list') body.messages = body.messages.slice(0, -5); }; else hub.fail = (a) => a.road === 'list';
      await up(p); hub.after = hub.fail = null; const n = p.seen.said.splice(0).length, again = p.v._historyStatus.retry; w.floor(140); p.v._loading = false; again(); await idle(); p.v._loading = false;
      const went = [n, asksOf(p, 'lines').length, shown(p).length > 50]; await toTop(p); return [went, faults(p)];
    };
    const KEPT = 'this._pageUp({ press: true, count })', THEN = 'this._extendTop(count)', got = [await place(Page, false), await place(Page, true)];
    const red = [await place(await viewWithout('retry-road', [[`: ${KEPT}),`, `: ${THEN}),`]]), false), await place(await viewWithout('retry-road-short', [[`about: 'above', retry: () => ${KEPT} });`, `about: 'above', retry: () => ${THEN} });`]]), true)];
    ok(got.every((x) => J(x) === '[[1,1,true],[]]') && red.every((x) => J(x[0]) === '[1,0,false]'), 'pressed after the list let go of that page: the act goes on by the lines of the file; RED (the road it had then): nothing moves', { got, red });
    /** WITH NO FLOOR: the row of a failed page by lines stands while they read on to the first line by the wheel, go down till the first cards are let go of, and press it then */
    const lines = async (Of) => {
      const p = await opened(Of, await world(null, { of: long })), v = p.v; await v._seekTeleport(390); await idle(); v._loading = false; hub.fail = (a) => a.road === 'lines'; await up(p); hub.fail = null;
      const again = v._historyStatus.retry, n = p.seen.said.splice(0).length; v._seekSentinel._gapRetryAt = 0; await toTop(p); const whole = J(drawn(p)) === J(ALL); p.seen.said.length = 0; v._noEarlierSaid = false;
      p.list.scrollTop = p.list.scrollHeight; v._trimGapDom('top', 30, 20); const cut = drawn(p)[0] !== ALL[0]; again(); await idle(); v._loading = false; const first = v._hasEarlier(); p.list.scrollTop = 0; await toTop(p); return [n, whole, cut, first, J(drawn(p)) === J(ALL), p.seen.said.join(' | ')];
    };
    const free = await lines(Page), old = await lines(await seekWithout('old-marker', [['{ retry: () => this._pageUp({ press: true }) }),', '{ retry: () => { markerEl._gapRetryAt = 0; this._loadEarlierGap(markerEl, btn, { auto: false }); } }),']]));   // stale-pins: kept — the red copy's own text
    ok(J(free) === '[1,true,true,true,true,"No earlier messages"]' && old[3] === false && old[4] === false, 'the cards that were let go of are read again; RED (the marker that page was asked by): «No earlier messages» over them', { free, old });
    /** a press asks at once, where a turn of the wheel waits after a failure */
    const atOnce = async (Of) => { const p = await opened(Of, await world(60), { newest: 112 }); hub.fail = (a) => a.road === 'lines'; await up(p); hub.fail = null; const n = asksOf(p, 'lines').length; p.v._historyStatus.retry(); await idle(); return [n, asksOf(p, 'lines').length - n, shown(p).length > 112]; };
    const press = await atOnce(Page), waits = await atOnce(await floorWithout('by-the-wheel', [['if (press && s && s.isConnected) { s._gapRetryAt = 0; return', 'if (false) { s._gapRetryAt = 0; return']]));
    ok(J(press) === '[1,1,true]' && J(waits) === '[1,0,false]', 'its page is asked at once; RED (by way of the wheel\'s own door): it waits five seconds, and nothing says so', { press, waits });
  });
  await leg('§2 a window that begins at the file\'s first line', async () => {
    /** the hub's list was loaded from the first line on, all of it is drawn, and the list is cut since: what this window begins with is the conversation's own first message */
    const whole = async (Of, o = {}) => { const w = await world(null, { from: 0 }), p = await opened(Of, w, { newest: WHOLE.length, ...o }); w.floor(60); const n = shown(p).length; await toTop(p); return [n === WHOLE.length, asksOf(p, 'lines').length, faults(p)]; };
    const got = [await whole(Page), await whole(Page, { cards: false })], red = await whole(await seekWithout('asks-above-first', [['        if (this._historyFloor && this._windowStart === 0 && this._messages?.[0]?.srcLine === 0) { this._finishSeek(markerEl, btn); return; }', '        ']]));
    ok(got.every((x) => J(x) === '[true,0,[]]') && red[1] > 0, 'nothing is asked for above it, and the end is said; RED: a page is asked for from before the first line', { got, red });
    // with no floor: the first line stays read over an attach that redraws nothing and over the map's own look, and a jump whose page begins at it has read it
    const p = await opened(Page, await world()), v = p.v; await toTop(p); const top = v._hasEarlier(); p.lay(); const same = v._hasEarlier(); v._gapMinimapActive = false; v._gapMinimapLoading = false; await v._initGapMinimap(); await idle(); const mapped = [v._hasEarlier(), !!v._seekSentinel?.isConnected];
    const j = await opened(Page, await world()); await j.v._seekTeleport(30); await idle(); const n = asksOf(j, 'lines').length;
    ok(J([top, same, mapped]) === '[false,false,[false,false]]' && drawn(j)[0] === WHOLE[0] && j.v._hasEarlier() === false && n === 0, 'the first line stays read where nothing was let go of; a jump whose own page begins there has read it, and asks for no more', [top, same, mapped, j.v._hasEarlier(), n]);
  });
  await leg('§2 a window whose top was let go of', async () => {
    /** read to the first line, then the older cards go (the window is trimmed at its top, as on the way down): the notches after it read them again. The end is said once an arrival at the top: the pane left it */
    const again = async (Of, o = {}) => { const p = await scene(Of, 'at the floor', o); p.seen.said.length = 0; p.v._noEarlierSaid = false; p.v._dropGapSlab('trimTop'); const left = shown(p).length, first = p.v._hasEarlier(); p.acts = await toTop(p); return [left, first, faults(p)]; };
    const got = [await again(Page), await again(Page, { map: 'failed' })], red = await again(await floorWithout('end-kept', [['      this._atStart = false;\n      const s', '      const s']]));
    ok(got.every((x) => J(x) === '[112,true,[]]'), 'they are read again, up to the first line, and the end is said again', got);
    ok(red[1] === false && red[2].length > 0, 'RED (the end remembered for a window that is no more): «No earlier messages», and forty lines are on no page', red);
    /** a page by lines is on its way when the window's own top goes: it began at the floor, and begins thirty cards later */
    const crossed = async (Of) => {
      const w = await world(60), p = await opened(Of, w, { newest: 112 }); let once = true;
      hub.before = async (a) => { if (a.road !== 'lines' || !once) return; once = false; const v = p.v, go = v._messages.slice(0, 30); for (const m of go) { v._elements.get(m.id).remove(); v._elements.delete(m.id); v._renderedMsgIds.delete(m.id); } v._messages = v._messages.slice(30); v._windowStart += 30; v._dropGapSlab('trimTop'); };
      await up(p); const one = drawn(p), hole = J(one) !== J(WHOLE.slice(WHOLE.length - one.length));
      p.acts = await toTop(p); return [hole, faults(p)];
    };
    const over = await crossed(Page), gap = await crossed(await viewWithout('cursor-kept', [['    if (!els.length) { this._forgetOlder(); return 0; }', '    if (!els.length) return 0;']]));   // stale-pins: kept — the red copy's own text
    ok(J(over) === '[false,[]]' && gap[0] === true, 'a page that was on its way for the window that was is not laid over the one that is; RED (its road not forgotten where no older card was drawn yet): it is, with thirty cards missing between', [over, gap]);
  });
  await leg('§2 a file that was replaced', async () => {
    // 主开发 r17789 («no card moves and nothing is missing without a word»): the hub's list was read from a file that is not the one that stands now (the program went on in a copy of it). No line of
    // that one is known to be where this list begins: EVERY first older page is asked by the record that stands on top, not the one after the refusal alone. `late`: replaced under the window, else
    // before it opened (the hub tells the facts of a file it would hold whole too, where the list's start is no line of it); read to the first line, its older cards let go of, and read again
    const replace = (w) => { fs.copyFileSync(w.fp, `${w.fp}.new`); fs.renameSync(`${w.fp}.new`, w.fp); }, FACTS = routes('facts-always', null, [['always: !ref.host && (pageAsk || ', 'always: !ref.host && (true || pageAsk || ']]).gap;
    const climb = async (Of, late, door = null, cards = true) => {
      const w = await world(), own = HUB.gap; if (door) HUB.gap = door; if (!late) replace(w);
      try {
        const p = await opened(Of, w, { newest: 144, cards }); if (late) replace(w); await toTop(p); const first = faults(p); p.seen.said.length = 0; p.v._noEarlierSaid = false;
        p.v._dropGapSlab('trimTop'); const left = shown(p).length; await toTop(p); return [first, left, faults(p), asksOf(p, 'lines').filter((a) => a.q.before).length];
      } finally { HUB.gap = own; }
    };
    const NOID = [["&& this._gapStartFile ? this._atRoadNames().join(',') || null : null; },", '&& this._gapStartFile ? null : null; },']], LINED = [['tailStartLine: this._ownStart(data.tailStartLine), stamped: false }', 'tailStartLine: this._ownStart(data.tailStartLine), stamped: true }']];
    const got = [await climb(Page, true), await climb(Page, false), await climb(Page, true, null, false), await climb(Page, false, null, false)], red = [await climb(await floorWithout('no-record', NOID), true), await climb(await floorWithout('no-record-open', NOID), false), await climb(await seekWithout('lined', LINED), true)];
    ok(got.every((x) => J(x) === '[[],144,[],2]'), 'replaced under the window, and before it opened: up to the first line, each card once and in order, and again after the older cards were let go of; each climb asks one page by a record; so too where the older pages are drawn each by itself (a list whose earlier part had not been read as it opened)', got);
    ok(red.every((x) => x[0].length > 0 && x[2].length > 0 && x[3] === 0), 'RED, three times (the start another load of that file would have, line 0, taken for this list\'s): «No earlier messages», with twenty lines above it on no page', red);
    /** …replaced BETWEEN two older pages: the record asked by is the topmost card that stands, a card of the page before, so no page is read twice. `over`: a window that is only read has no list of its
     *  own to go on from: its row says that the history moved, with the press that opens it again, and it asks no page by a record */
    const between = async (Of, over = {}) => {
      const w = await world(null, { from: 60 }), p = await opened(Of, w, { newest: 112, over }); await up(p); const one = shown(p).length; replace(w); const n = asksOf(p, 'lines').length;
      if (over._readOnly) await up(p); else await toTop(p);
      const since = asksOf(p, 'lines').slice(n); return { one, stood: shown(p).length, first: since[0]?.said || null, by: since.filter((a) => a.q.before).length, asks: since.length, bad: over._readOnly ? p.seen.said.map((s) => (/saved history moved/.test(s) ? 'moved' : s)).join() : faults(p) };
    };
    const mid = await between(Page), low = await between(await seekWithout('own-names-alone', [["[...this._messageList.querySelectorAll(':scope > .chat-gap-msg[data-gap-id]')].map((g) => g._gapUuid)", '[]']]));
    ok(mid.one > 112 && mid.first === 'file-moved' && mid.by === 1 && J(mid.bad) === '[]' && mid.stood === WHOLE.length && low.asks > mid.asks, 'replaced between two older pages: the next one is asked by the topmost card of the page before, and the climb ends at the first line, each card once; RED (by the window\'s own cards alone): the page before is read a second time', { mid, low });
    const view = await between(Page, { _readOnly: true }), eager = await between(await seekWithout('a-view-by-record', [['!this._teleported && !this._readOnly && this._atRoadNames()', '!this._teleported && this._atRoadNames()']]), { _readOnly: true });
    ok(view.one > 112 && view.first === 'file-moved' && view.by === 0 && view.stood === view.one && view.bad === 'moved' && eager.by === 1 && eager.bad !== 'moved', 'a window that is only read, its file replaced between two older pages: what it shows stands, and its row says that the history moved; RED (a page by a record there too): cards of another copy above those of this one', { view, eager });
    const NOTE = "|| (seam.stamp ? seam.stamp.byte > 0 : seam.by === 'live' && activeSessions.get(req.query.sid)._historyLoaded === true && namesRecords(ref.backend))), mark:", UNSAID = routes('facts-unsaid', null, [[NOTE, '), mark:']]).gap, blank = await climb(Page, false, UNSAID);
    ok(blank[0].length > 0 && blank[3] === 0, 'RED (the hub tells no facts of a file it would hold whole, of whichever list): «No earlier messages» in a window that was opened after it was replaced, with twenty lines on no page', blank);
    /** a chat whose program went on with a saved conversation by a flag of its own (`--continue`): the list holds what was said since, from line 120 on, and says no start */
    const goneOn = async (door = null) => { const w = await born(recs, { from: 120 }), own = HUB.gap; if (door) HUB.gap = door; try { const p = await opened(Page, w, { newest: w.list().length }); await toTop(p); return [WHOLE.length - shown(p).length, faults(p)]; } finally { HUB.gap = own; } };
    const since = await goneOn(), unmarked = await goneOn(routes('facts-unstamped', null, [[NOTE, '|| (seam.stamp && seam.stamp.byte > 0)), mark:']]).gap);
    ok(J(since) === '[0,[]]' && unmarked[0] > 0, 'a chat begun with a flag that goes on with a saved conversation: what was said before it is read above it, up to the first line, each card once; RED (no facts where the list says no start): «No earlier messages», with that on no page', { since, unmarked });
    /** the file that stands holds the topmost record twice (the program wrote a stretch of it again at the end), or not at all: the window is placed by those that follow */
    const other = async (Of, made, { cut = 0, press = false, door = null, stores } = {}) => {
      const w = await world(null, { stores }), p = await opened(Of, w, { newest: w.list().length }), v = p.v; if (cut) { for (const m of v._messages.splice(-cut)) { v._elements.get(m.id).remove(); v._elements.delete(m.id); v._renderedMsgIds.delete(m.id); } v._windowEnd -= cut; }   // `cut`: its newest cards let go of, as at a page above
      const L = fs.readFileSync(w.fp, 'utf8').split('\n').filter(Boolean); fs.writeFileSync(`${w.fp}.new`, `${made(L).join('\n')}\n`); fs.renameSync(`${w.fp}.new`, w.fp);
      await toTop(p); const said = () => p.seen.said.map((s) => (/saved history moved/.test(s) ? 'moved' : s)).join(), got = [asksOf(p, 'lines').length, faults(p).length, said(), shown(p).length]; if (!press) return got;
      const own = HUB.gap; if (door) HUB.gap = door;   // the row's own press, and the list it had is the answer
      try { v._historyStatus.retry(); p.seen.said.length = 0; v._fullViewReset(attached(w, 144)); await v._initGapMinimap(); await idle(); v._setPinned(false, 'wheelUp'); v._noEarlierSaid = false; p.list.scrollTop = 0; await toTop(p); return [...got, said(), shown(p).length]; } finally { HUB.gap = own; }
    };
    const AGAIN = (L) => [...L, ...L.slice(15, 41)], LEFT = (L) => [...L.slice(0, 20), ...L.slice(21)], TOP = await floorWithout('topmost-alone', [["this._atRoadNames().join(',') || null", 'this._atRoadNames()[0] || null']]);
    const stood = [await other(Page, AGAIN), await other(Page, LEFT)], lone = [await other(TOP, AGAIN), await other(TOP, LEFT)];
    ok(J(stood.map((x) => x.slice(0, 2))) === '[[2,0],[2,0]]' && lone[0][0] > 6 && lone[1][1] > 0, 'its topmost record twice in that file, or in it no more: one page, by the records that follow it, and nothing is missing; RED (the topmost alone): at its last place, every page of the list is read again; or «its saved history moved», with twenty lines on no page', { stood, lone });
    /** …or it begins later than the window (a copy made at the last compaction): the window's first forty records are not in it, a deeper one places it, and its pages bring nothing new */
    const LATER = (L) => L.slice(60), HEAD = (L) => [J({ ...JSON.parse(L[60]), uuid: 'f1000000-0000-4000-8000-00000000c0de', timestamp: new Date(when(400)).toISOString(), isCompactSummary: true, message: { role: 'user', content: 'This session is being continued from a previous conversation: what was said, in short' } }), ...LATER(L)];   // …with the program's summary at its head, or nothing of its own
    const later = [await other(Page, LATER), await other(Page, HEAD, { press: true })], blind = await other(await seekWithout('short-end', [['if (markerEl._gapShort) {', 'if (false) {']]), LATER), any = await other(await seekWithout('any-card', [['Number(msg.ts) < markerEl._gapShort?.ts', 'true']]), HEAD), stub = await other(await seekWithout('by-element', [['(!msg.aside && Number(msg.ts) < markerEl._gapShort?.ts)', '(!el._rawMsg.aside && !(Number(el._rawMsg.ts) >= markerEl._gapShort?.ts))']]), HEAD), unsaid = await other(Page, HEAD, { press: true, door: UNSAID });
    ok(J(later.map((x) => x.slice(2))) === '[["moved",144],["moved",145,"moved",145]]', 'the file that stands begins later than the window: its first line is no beginning of the conversation, and the row says that its history moved, once; so too where that file has the program\'s summary at its head, and behind the row\'s own press', later);
    ok([blind[2], any[2], stub[2], unsaid[4]].every((x) => x === 'No earlier messages'), 'RED, four times (the mark not read; any new card taken for an older one; its time asked of the element, which keeps a stub of a summary; the facts of a file the hub would hold whole not told): «No earlier messages», with the messages before it on no page', { blind, any, stub, unsaid });
    /** a window that shows the first part of its list alone, and that list stands in the file a second time: the road begins at the last place, and goes up through all of the list first */
    const AFTER = (L) => [...L, ...L.slice(20)], held = await other(Page, AFTER, { cut: 60 }), byLine = await other(await seekWithout('list-by-lines', [["got.filter((m) => !m.inList && m.aside !== 'list')", 'got']]), AFTER, { cut: 60 });
    ok(held[1] === 0 && held[3] === 100 && byLine[1] > 0, 'what the hub\'s list holds comes by its place, never by the lines of that road; RED: the list\'s newer cards stand above the window\'s first', { held, byLine });
    const GROUP = { cut: 61, stores: (s) => KINDS[NAMES[0]].fill(s, when(180) + 10000, 'a word from the group') }, own = await other(Page, AFTER, GROUP), alone0 = await other(await seekWithout('own-by-lines', [[" && m.aside !== 'list'", '']]), AFTER, GROUP);
    ok(J(own) === J(held) && alone0[1] > 0 && alone0[3] === held[3] + 1, '…and so does a card of the hub\'s own, which no line of the file holds; RED: a group\'s message stands alone above the window\'s first card', { own, alone0 });
    /** the session is gone and its window stayed: the hub says the release's names, which no card here wears. The list began at line 44, one record drawn as two cards */
    const stayed = async (Of, { from = 44, made = null } = {}) => { const w = await world(null, { from }), own = HUB.gap, n = w.list().length; LIVE.delete(w.sid); HUB.gap = FACTS; if (made) { fs.writeFileSync(`${w.fp}.new`, `${made(fs.readFileSync(w.fp, 'utf8').split('\n').filter(Boolean)).join('\n')}\n`); fs.renameSync(`${w.fp}.new`, w.fp); } try { const p = await opened(Of, w, { newest: n }); await toTop(p); const bad = faults(p); return [asksOf(p, 'lines').filter((a) => a.q.before).length, bad, ...(bad.length ? [asksOf(p, 'lines').map((a) => a.q.endLine || 'before'), shown(p).slice(12, 22).map((m) => [m.id, m.srcLine, m.uuid])] : [])]; } finally { HUB.gap = own; } };
    const alone = await stayed(Page), twice = await stayed(await seekWithout('held-twice', [['msgs = markerEl._gapOver ? pastHeld(', 'msgs = false ? pastHeld(']]));
    ok(J(alone) === '[1,[]]' && twice[1][0]?.n?.join() === `${WHOLE.length + 2},${WHOLE.length}`, 'a window whose session is gone: the cards of the record it asked by stand once; RED (drawn as they come, for their names are not this window\'s): that record\'s two cards stand twice', { alone, twice });
    /** …and its file holds every record of the list a second time, so its road begins at the last place, pages below the first card that stands here */
    const TWICE = { from: 20, made: (L) => [...L, ...L.slice(20)] }, over = await stayed(Page, TWICE), once = await stayed(await seekWithout('first-page-alone', [['msgs = markerEl._gapOver ? pastHeld(', 'msgs = before ? pastHeld(']]), TWICE);
    ok(J(over.slice(0, 2)) === '[1,[]]' && once[1][0]?.n?.[0] > WHOLE.length, 'every page of that road is held against what stood here: each card once; RED (the first page alone): the window\'s own cards stand once more above themselves', { over, once });
    /** …and where its list began inside an answer of three parts: it numbered them from its own first one, the page from the message's */
    const CAUSES_JS = 'src/lib/history-causes.js', part = (id, text) => ({ id, role: 'assistant', content: [{ type: 'text', text }] }), page = ['one', 'two', 'three'].map((x, i) => part(`gap:m:msg_x${i ? `.${i}` : ''}`, x)), stands = [part('s-1:m:msg_x', 'three'), part('s-1:m:msg_x.1', 'four')];
    const parts = (M) => M.pastHeld(page, stands).map((c) => c.content[0].text).join(), said3 = parts(await import(pathToFileURL(path.join(REPO, CAUSES_JS)).href)), names3 = parts(await copyOf(CAUSES_JS, 'by-name', [["(!c.content || (name === r && !r.startsWith(':m:')) ? name === r : says(c, m, name === r))", 'name === r']]));   // stale-pins: kept — the red copy's own text
    ok(said3 === 'one,two' && names3 === 'three', 'a list that began inside an answer: its parts are told by their words, so the first two are drawn and the third stands once; RED (by their names alone): the first two are on no page, and the third stands twice', [said3, names3]);
    /** …and a person's message whose record the file holds a second time: the converter numbers that one, in the window's own names and in the release's */
    const X = 'f1000000-0000-4000-8000-00000000beef', typed = (id, text) => ({ ...part(id, text), role: 'user', uuid: X }), here = [typed(`s-1:u:${X}`, 'go on')], AT = [typed(`gap:u:${X}.1`, 'go on'), typed(`s-1:u:${X}.1`, 'go on'), typed(`s-1:u:${X}.1`, 'another part')];
    const kept = (M, d) => M.pastHeld(AT, d).map((c) => c.content[0].text).join(), LIB = await import(pathToFileURL(path.join(REPO, CAUSES_JS)).href), byNo = await copyOf(CAUSES_JS, 'by-number', [['(/^:[mu]:/.test(r) ?', "(r.startsWith(':m:') ?"]]);   // stale-pins: kept — the red copy's own text
    ok(kept(LIB, here) === 'another part' && kept(LIB, [{ id: here[0].id, uuid: X }]) === 'go on,go on,another part' && kept(byNo, here) === 'go on,go on,another part', 'a message whose record the file holds twice stands once, told by its words; one that stands here without its words is judged by its name; RED (its number is part of its name): it stands twice', [kept(LIB, here), kept(byNo, here)]);
    /** a paired machine's conversation: its answers name no file and say no stamp, and the hub can look up none of its records */
    const far = async (Of) => {
      const w = await world(), real = globalThis.fetch; globalThis.fetch = async (url) => { const r = await real(String(url).replace('&host=machine-b', '')), said = await r.json(); return { ...r, json: async () => (said.ceiling ? { ...said, ceiling: 'current' } : said) }; };
      try { const p = await opened(Of, w, { newest: 144, over: { _getSessionIds: () => ({ backend: 'claude', backendSessionId: w.conv, cwd: CWD, host: 'machine-b' }) } }); await toTop(p); return [asksOf(p, 'lines').filter((a) => a.q.before).length, asksOf(p, 'lines').some((a) => a.q.mark || a.q.file), faults(p)]; } finally { globalThis.fetch = real; }
    };
    const there = await far(Page), asked = await far(await floorWithout('any-start', [[' && this._gapStartFile ? this._atRoadNames()', ' ? this._atRoadNames()']]));   // stale-pins: kept — the red copy's own text
    ok(J(there) === '[0,false,[]]' && asked[0] > 0, 'a paired machine\'s: by its lines, as it was, and no mark is asked for; RED (by a record wherever no stamp is said): the machine\'s file is asked for a record nobody can look up', { there, asked });
  });
  await leg('§2 a jumped view of a conversation held whole', async () => {
    // it has no map of its file (memory answers), and a hit the list does not hold is jumped to by its line all the same: the wheel goes on from there
    const jumped = async (Of) => { const p = await opened(Of, await world(null, { from: 0, of: long })), v = p.v, map = v._gapMinimapActive; await v._seekTeleport(390); await idle(); v._loading = false; const part = drawn(p)[0] !== ALL[0]; await toTop(p); return [!!map, part, J(drawn(p)) === J(ALL), p.seen.said.join(' | ')]; };
    const got = await jumped(Page), red = await jumped(await seekWithout('map-first', [['if (!this._teleported && !this._gapMinimapActive && !this._historyFloor) return;', 'if (!this._gapMinimapActive && !this._historyFloor) return;']]));   // stale-pins: kept — the red copy's own text
    ok(J(got) === '[false,true,true,"No earlier messages"]' && red[2] === false && red[3] === '', 'the wheel reads on above the jump\'s page, up to the first line; RED (an older part only where a map of the file came): nothing comes, and nothing is said', { got, red });
  });
  await leg('§2 older cards that were let go of', async () => {
    /** a jumped view whose page reaches the file's first line, then down till its first cards were let go of; and up again. With a floor at line `at`, and without one */
    const jumped = async (Of, at) => {
      const w = await world(at), p = await opened(Of, w), v = p.v; await v._seekTeleport(100); await idle(); v._loading = false; await toTop(p);
      const end = [v._atStart, drawn(p)[0] === WHOLE[0]]; p.seen.said.length = 0; v._noEarlierSaid = false;
      p.list.scrollTop = p.list.scrollHeight; const n = shown(p).length; v._trimGapDom('top', 30, 20); const went = n - shown(p).length, first = v._hasEarlier();
      p.list.scrollTop = 0; await toTop(p); return [...end, went > 0, first, faults(p)];
    };
    const kept = [["this._forgetOlder({ line: lastKeptFirstLine, anchor: els[top] || first });", "{ const s = this._seekSentinel; if (s) { s._gapCursor = lastKeptFirstLine; s._gapAnchor = els[top] || first; } }"]];
    const got = [await jumped(Page, null), await jumped(Page, 60)], red = await jumped(await seekWithout('trim-kept', kept), null);
    ok(got.every((x) => J(x) === '[true,true,true,true,[]]') && red[3] === false && red[4].length > 0, 'a jumped view that was read to the first line and let go of its first cards on the way down: they are read again on the way up, with a floor and without one; RED: «No earlier messages», and they are on no page', { got, red });
    /** the older cards stay (one of them is still on the screen), and the window's own first ones went below them */
    const stays = async (Of) => {
      const p = await scene(Of, 'at the floor'), v = p.v, go = v._messages.slice(0, 30); p.seen.said.length = 0; v._noEarlierSaid = false;
      for (const m of go) { v._elements.get(m.id).remove(); v._elements.delete(m.id); v._renderedMsgIds.delete(m.id); } v._messages = v._messages.slice(30); v._windowStart += 30;
      const left = v._dropGapSlab('trimTop', { top: -1e9, bottom: 1e9 }), first = v._hasEarlier(); await toTop(p); return [left, first, faults(p)];
    };
    /** …and through the window's own door: four hundred lines, more cards than a window keeps, trimmed at the top by its own hand while they read at its end */
    const trimmed = async (Of) => {
      const w = await world(60, { of: long }), p = await opened(Of, w, { newest: w.list().length }), v = p.v; await toTop(p); const n = v._messages.length, whole = J(drawn(p)) === J(ALL); p.seen.said.length = 0; v._noEarlierSaid = false;
      p.list.box.classList.add('chat-no-content-visibility'); p.list.scrollTop = p.list.scrollHeight; v._trimTop(); const cut = n - v._messages.length, one = J(drawn(p)) === J(ALL.slice(-shown(p).length)), first = v._hasEarlier();
      p.list.scrollTop = 0; await toTop(p, 60); const all = drawn(p); return [whole, cut > 0, one, first, all.length > 60 && J(all) === J(ALL.slice(0, all.length)), below(p)];
    };
    const door = await trimmed(Page), kept2 = await trimmed(await viewWithout('older-stay', [['!this._teleported && this._windowStart <= this._floorAt();\n      anchored', '!this._teleported && this._windowStart <= 0;\n      anchored']]));   // stale-pins: kept — the red copy's own text
    ok(J(door) === '[true,true,true,true,true,0]' && kept2[2] === false, 'its own trim takes the older cards with the first ones of the window: one stretch is left, and all of it is read again; RED (a floor is not asked for): the older ones stay over a hole', { door, kept2 });
    const both = await stays(Page), hole = await stays(await viewWithout('stay-end', [["if (this._atStart) this._forgetOlder({ line: 0, anchor: els[0] }); return 0; }", 'return 0; }']]));
    ok(J(both) === '[0,true,[]]' && hole[1] === false && hole[2].length > 0, 'the window\'s own first cards went and the older ones above them stayed: what lies between is read again, by its place; RED: «No earlier messages», with thirty cards missing', { both, hole });
  });
  await leg('§2 a message handed to a running turn, another list, another window', async () => {
    /** the message of line 40 stands behind the cards of lines 41 and 42, as one handed to a running turn does; the window begins at it, and the list is cut after */
    const behind = async (Of) => {
      const w = await world(), list = w.mm().messages, i = list.findIndex((m) => m.srcLine === 40), [m] = list.splice(i, 1); list.splice(i + 2, 0, m);
      const p = await opened(Of, w, { newest: list.length - i - 2 }), one = shown(p)[0].srcLine, free = p.v._atRoadNames()[0]; w.floor(60); const under = p.v._atRoadNames()[0]; await toTop(p); p.by = [free, under].map((u) => list.find((x) => x.uuid === u).role).join();
      const d = drawn(p); behind.by = p.by; return [one, WHOLE.filter((x) => !d.includes(x)).length, d.length === new Set(d).size];
    };
    const mid = await behind(Page), lost = await behind(await floorWithout('first-card', [["known.find((m) => m.role !== 'user') || known[0];", 'known[0];']]));
    await behind(Page); const by = behind.by; await behind(await seekWithout('any-top', [['const own = this._messages || [], top = this._historyFloor ? Math.max(', 'const own = this._messages || [], top = false ? Math.max(']]));
    ok(by === 'user,assistant' && behind.by === 'user,user', 'the record such a window is asked by, in a file that is not its list\'s: with no floor that message, for the list holds what stands above it; under one the first card of another kind; RED: that message, and what was let go of between is on no page', [by, behind.by]);
    ok(J(mid) === '[40,0,true]' && lost[1] > 0, 'a window that begins at such a message: what stands above it is read, though its lines are later ones; RED: it is on no page', { mid, lost });
    /** the hub began again and holds the list from its first load on, with no floor: a page by lines */
    const again = async (Of) => {
      const w = await world(), was = w.session._residentStart; w.floor(100); const p = await opened(Of, w, { newest: 80 }), n = shown(p).length;
      w.session._historyFloor = null; w.session._residentStart = was; await up(p); const one = [p.anew, shown(p).length - n, p.seen.said.length]; p.v._seekSentinel._gapRetryAt = 0; await up(p); return [one, [p.anew, shown(p).length - n, p.seen.said.length]];
    };
    const other = await again(Page), blind = await again(await seekWithout('other-lines', [["if (floor0 && floor0 === this._historyFloor && !this._teleported && data?.tailStartLine < floor0.line) {", 'if (false) {']]));
    ok(J(other) === '[[1,0,0],[1,0,1]]' && blind[0][0] === 0 && blind[0][1] > 0, 'a page by lines of a list that begins earlier than the floor this window knows: laid nowhere, the window is read anew, once, and then it is said; RED: it is laid, with the lines between on no page', { other, blind });
    /** the list lets go of all that was asked for, and the person has jumped meanwhile */
    const left = async (Of) => { const w = await world(), p = await opened(Of, w); hub.before = async (a) => { if (a.road === 'list') { w.floor(140); p.v._windowGen = (p.v._windowGen || 0) + 1; } }; await up(p); return asksOf(p, 'lines').length; };
    const gone = await left(Page), asks = await left(await viewWithout('any-window', [['older = gen0 === this._windowGen; return; }', 'older = true; return; }']]));
    ok(gone === 0 && asks === 1, 'a window that was drawn anew while the page was on its way asks for no older page; RED: it does', [gone, asks]);
  });

  console.log('§3 A PLACE THAT WAS KEPT');
  const LINE = (await world()).list().map((m) => m.srcLine);   // place → line
  /** the strip's two answers to a press, as the view hands them over: read out of its own text */
  const strip = (v, edits = []) => {
    const src = edits.reduce((s, [from, to]) => anchored(s, from, to, 'the strip'), read(VIEW_JS)), a = src.indexOf('new ChatMinimap(container, this._messageList,'), z = src.indexOf('\n    this._chatMinimap.listFrom = ', a);
    if (a < 0 || z < 0) throw new Error('the strip\'s callbacks are not where they were');
    return new Function('ChatMinimap', 'container', `return ${src.slice(a, z)}`).call(v, class { constructor(box, list, byPlace, byLine) { Object.assign(this, { byPlace, byLine }); } }, null);
  };
  const turnAt = (i) => { let k = i; while (k > 0 && LINE[k] % 10 !== 0) k--; return { startIdx: k, ts: when(LINE[k]), line: LINE[k] }; };   // the question at or before a place
  /** a press at place `i` of the strip, with the turn it stands in or none → [the line landed on, asks by place, the first place asked for, what was said] */
  const press = async (Of, i, { turn = turnAt(i), at = 100, edits = [], during = null, map = 'known', o = {} } = {}) => {
    const w = await world(at), p = await opened(Of, w, { map, ...o }); if (during != null) { let once = true; hub.before = async (a) => { if (a.road === 'list' && once) { once = false; w.floor(during); } }; }
    await strip(p.v, edits).byPlace(i, turn); await idle(); const list = asksOf(p, 'list');
    return Object.assign([lineNow(p), list.length, list.length ? Number(list[0].q.offset) : null, p.seen.said.join(' | ')], { p });
  };
  await leg('§3 the strip', async () => {
    const F = 64, got = {}; for (const i of [F - 1, F, F + 1, F + 19, F + 20, F + 21]) got[i - F] = await press(Page, i);
    ok(J(got) === J({ '-1': [90, 0, null, ''], 0: [LINE[64], 1, 64, ''], 1: [LINE[65], 1, 64, ''], 19: [LINE[83], 1, 64, ''], 20: [LINE[84], 1, 64, ''], 21: [LINE[85], 1, 65, ''] }), 'a press one place before the floor lands on its turn, by the file\'s lines; at the floor, one, nineteen, twenty and twenty-one after it: on the card of that place, asked for from the floor on', got);
    const noTurn = await press(Page, F - 1, { turn: null }), far = await press(Page, 20, { turn: null }), noLine = await press(Page, 40, { turn: { startIdx: 40, ts: when(70) } });
    ok(noTurn[0] >= 94 && noTurn[0] < 100 && noTurn[1] === 0 && Math.abs(far[0] - 31) <= 3 && noLine[0] === 70 && noLine[3] === '', 'a place no turn is known for: the line at that share of the older part; a turn whose line is not known: the map of the file is asked for it', { noTurn: noTurn.slice(), far: far.slice(), noLine: noLine.slice() });
    // the turn of a place: the list's first one is not the turn of a place before the list
    const text = read(MAP_JS), a = text.indexOf('const getTurnAtIdx = (idx) => {'), body = text.slice(a, text.indexOf('\n    };\n', a) + 7), turnOf = (src) => new Function(`${src}; return getTurnAtIdx;`).call({ _turnMap: [{ startIdx: 64 }, { startIdx: 68 }], listFrom: () => 64 });
    const know = turnOf(body), any = turnOf(anchored(body, 'if (this._turnMap[0].startIdx > idx && idx < (this.listFrom?.() || 0)) return null;', '', 'the turn of a place'));
    ok(a > 0 && know(63) === null && know(64).startIdx === 64 && know(70).startIdx === 68 && any(63).startIdx === 64, 'the strip knows no turn for a place before the first one it holds; RED: it takes that first one', [know(63), know(64), any(63)]);
    // the list is cut while the page is on its way: what comes begins after the target, or nothing comes
    const cutShort = await press(Page, 60, { at: 40, during: 100 }), refused = await press(Page, 30, { at: 40, during: 140 });
    ok(J(cutShort) === J([90, 1, 40, '']) && J(refused) === J([LINE[30] - LINE[30] % 10, 1, 16, '']), 'the list is cut while the press\'s page is on its way: it lands on its turn all the same', { cutShort: cutShort.slice(), refused: refused.slice() });
    // a page that could not be read, and its Retry after the list was cut
    const w = await world(), p = await opened(Page, w); hub.fail = (x) => x.road === 'list'; await strip(p.v).byPlace(30, turnAt(30)); const row = p.seen.said.slice(); hub.fail = null; w.floor(100); await p.v._historyStatus.retry(); await idle();
    ok(row.length === 1 && lineNow(p) === turnAt(30).line, 'its page failed, the list was cut, and Retry is pressed: the press lands by the road it has now', { row, at: lineNow(p) });
    const reds = {
      'asked for by a place the list let go of': (await press(await viewWithout('jump-zero', [['Math.max(this._floorAt(), targetIdx - 20);', 'Math.max(0, targetIdx - 20);']]), F + 1))[2] < F,   // stale-pins: kept — the red copy's own text
      'no second road': (await press(Page, F - 1, { edits: [['this.jumpToIndex(at, { older: () => (turn ? this._jumpToFileTime(turn.ts, turn.line, turn, of) : this._jumpByShare(at)) });', 'this.jumpToIndex(at);']] }))[0] === null,   // stale-pins: kept — the red copy's own text
      'a page that begins after the target': (await press(await viewWithout('jump-late', [['    if (older && targetIdx < from) return older();', '    ']]), 60, { at: 40, during: 100 }))[0] === null,
      'a refusal': (await press(await viewWithout('jump-refused', [['      if (older && e?.code === HISTORY_FLOOR) return older();\n', '']]), 30, { at: 40, during: 140 }))[0] === null,
    };
    ok(Object.values(reds).every((x) => x === true), 'RED: a place before the floor asked for; the press ends in «couldn\'t load that part» three ways', reds);
  });
  await leg('§3 a search hit, the waiting question', async () => {
    const { ChatSearch } = await import(pathToFileURL(path.join(REPO, SEARCH_JS)).href);
    /** a hit found at a place of the list, and the list cut since */
    const hit = async (Search, retry = false) => {   // `retry`: its page could not be read, the list is cut then, and the row's Retry is pressed
      const w = await world(), card = JSON.parse(J(w.list()[30])), p = await opened(Page, w), said = []; if (retry) hub.fail = (a) => a.road === 'list'; else w.floor(100); p.asked0 = hub.asks.length;
      const s = Object.assign(Object.create(Search.prototype), { _messageList: p.list, _serverSearchResults: [{ id: card.id, index: 30, line: card.srcLine, ts: card.ts, lineOwn: true }], _searchResultIdx: 0, _getWindowBounds: () => ({ windowStart: p.v._windowStart, windowEnd: p.v._windowEnd }), _expandEl() { }, _revealInEl(el) { said.push(['in', el?._rawMsg.srcLine]); }, _revealNearest(el) { said.push(['near', el?._rawMsg.srcLine]); }, _sayLandMiss(why) { said.push(['miss', why]); }, _jumpToIndex: (i, o) => p.v.jumpToIndex(i, o), _jumpToFileMatch: (m) => p.v.jumpToFileMatch(m) });
      await s._jumpToSearchResult(0); await idle(); if (retry) { hub.fail = null; said.length = 0; w.floor(100); p.v._historyStatus.retry(); await idle(); } return [said, card.srcLine, below(p)];
    };
    const [said, at, asks] = await hit(ChatSearch), red = await hit((await copyOf(SEARCH_JS, 'hit-kept', [['      if (below) { delete hit.index; delete hit.lineOwn; return this._jumpToSearchResult(idx); }', '      ']])).ChatSearch);
    ok(J(said) === J([['in', at]]) && asks === 0 && J(red[0]) !== J(said), 'a hit found at a place the list let go of since is shown by its line; RED: another card is shown for it, or none', { said, at, red: red[0] });
    const anew = await hit(ChatSearch, true), closure = await hit((await copyOf(SEARCH_JS, 'hit-closure', [[', again: () => (results === this._serverSearchResults ? this._jumpToSearchResult(idx) : this._jumpToIndex(msgIndex)) });', ' });']])).ChatSearch, true);
    ok(J(anew[0]) === J([['in', at]]) && anew[2] === 0 && closure[0].length === 0, 'its page failed, the list was cut, and Retry is pressed: the hit is looked for anew; RED (the road of a press that is over): nothing is shown and nothing said', { anew, closure });
    /** the chip of a waiting question whose card the list let go of; `row`: what the hub's row says of it */
    const WAITS = 'This question is still waiting for an answer, but its place in this conversation could not be found.', GONE = 'Nothing to answer is on screen — the request may have been settled already';
    const chip = async (Of, row, { retry = false } = {}) => {
      const w = await world(), card = JSON.parse(J(w.list()[30])), p = await opened(Of, w); if (retry) hub.fail = (a) => a.road === 'list'; else w.floor(100); p.asked0 = hub.asks.length;
      Object.assign(p.v, { _pendingAsks: row ? [{ requestId: 'q1', msgId: card.id, ...row(card) }] : [], _askElement(a) { return (a && p.list.children.find((el) => el._rawMsg?.id === a.msgId)) || null; } });
      const r = await p.v.jumpToPendingAsk('q1'); await idle(); if (retry) { const one = [r, toasts.length, p.seen.said.length]; hub.fail = null; w.floor(100); p.v._historyStatus.retry(); await idle(); return [one, lineNow(p) === card.srcLine, below(p), toasts.join(' | ')]; }
      return [r, lineNow(p) === card.srcLine, below(p), toasts.join(' | ')];
    };
    const line = (c) => ({ msgIndex: 30, line: c.srcLine, at: c.ts }), chips = [await chip(Page, line), await chip(Page, () => ({ msgIndex: 30 })), await chip(Page, null)], chipRed = await chip(await viewWithout('chip', [['    if (!el && a && this._historyFloor && Number.isInteger(a.line) && this._canPaginate !== false) {', '    if (false) {']]), line);
    ok(J(chips) === J([[true, true, 0, ''], [false, false, 0, WAITS], [false, false, 0, GONE]]) && J(chipRed) === J([false, false, 0, WAITS]), 'the chip of a question whose card is older than the list lands on it by the line its row names; a row that names none: it is said that the question waits, and that its place could not be found; no question waits: that; RED (no road by line): said, though the line stood there', { chips, chipRed });
    const chip2 = await chip(Page, line, { retry: true }), spentPress = await chip(await viewWithout('chip-closure', [[', again: () => this.jumpToPendingAsk(requestId) })', ' })']]), line, { retry: true });
    ok(J(chip2) === J([[false, 0, 1], true, 0, '']) && spentPress[1] === false, 'its page could not be read: said once, by that row; the list is cut, and its Retry lands on the card; RED (the road of a press that is over): nothing moves', { chip2, spentPress });
    /** …the list was read anew while its page was on its way: that jump ends without a word; `settled`: and nothing waits any more */
    const meanwhile = async (Of, settled) => {
      const w = await world(), card = w.list()[30], p = await opened(Of, w); Object.assign(p.v, { _pendingAsks: [{ requestId: 'q1', msgId: card.id, ...line(card) }], _askElement: () => null });
      hub.before = async (a) => { if (a.road === 'list') { hub.before = null; p.v._residentGen = (p.v._residentGen || 0) + 1; if (settled) p.v._pendingAsks = []; } };
      const r = await p.v.jumpToPendingAsk('q1'); await idle(); return `${r} ${toasts.join(' | ')}`;
    };
    const quiet = [await meanwhile(Page, false), await meanwhile(Page, true)], still = [await meanwhile(await viewWithout('chip-said', [["requestId) }) === false && this._historyStatusAbout === 'place';", 'requestId) }) === false;']]), false), await meanwhile(await viewWithout('chip-waits', [['showToast(a && (this._pendingAsks || []).some((x) => String(x.requestId) === String(a.requestId)) ? t(', 'showToast(a ? t(']]), true)];
    ok(J(quiet) === J([`false ${WAITS}`, `false ${GONE}`]) && J(still) === J(['false ', `false ${WAITS}`]), 'its jump ended without a word: the press says that the question waits; settled meanwhile: that nothing waits; REDS: nothing at all is said; a settled question «still waits»', { quiet, still });
  });
  await leg('§3 the item of For you, and the way back from it', async () => {
    const it = (line, more = {}) => ({ id: `ut-${line}`, status: 'resolved', kind: 'action', urgency: 'normal', sessionKey: 'claude:y', origin: 'agent', by: 'agent', text: 'Ship it?', createdAt: when(line) + 20000, ...more });
    /** its landing over the real window; `boxed` false: what it lands on cannot be shown; `reads`: the line the person read */
    const land = async (NC, item, { at = 100, newest = 50, late = false, boxed = true, reads = null, map = 'known', Of = Page, of = recs } = {}) => {
      const w = await world(late ? null : at, { of }), p = await opened(Of, w, { newest, map, over: { app: { _inboxModel: { todos: { open: [], resolved: [item] } } }, _noteTailPress() { }, _doorMissed() { } } }), shows = [], held = [];
      hub.fail = null; if (late) w.floor(at); p.asked0 = hub.asks.length; p.v._holdReaderTop = (el, top) => { held.push([el._rawMsg.srcLine, top]); };
      const nc = Object.assign(new NC(p.v), { keys: () => ['claude:y'], render() { }, _cardOf: () => null, _onScreen: (id) => p.v._elements.has(id), _dockMark: () => true, _show(el) { if (boxed && el) shows.push(el._rawMsg.srcLine); return boxed && !!el; }, _readerLine: () => { const el = p.list.children.find((c) => c._rawMsg?.srcLine === reads); return el ? { el, top: 40 } : null; } });
      const r = await nc.land(item); await idle(); return Object.assign([r, shows.join(), below(p), toasts.join(' | ')], { p, held });
    };
    const NC = await needsWithout('needs'), old = await land(NC, it(51)), inList = await land(NC, it(110)), blind = await land(NC, it(51), { map: 'failed' });
    ok(J(old) === J(['record', '51', 0, '']) && J(inList) === J(['record', '110', 0, '']) && blind[1] === '51' && blind[2] === 0, 'an item filed in the older part lands on its record by the lines; one in the list by its place; where the map of the file could not be read before, it is asked once more', { old: old.slice(), inList: inList.slice(), blind: blind.slice() });
    // filed a minute after the list begins, by a call nine minutes older, which the list let go of
    const asked = chat(200, { 92: (t) => agent(t, 'msg_ask', [{ type: 'tool_use', id: 'toolu_ask', name: 'Bash', input: { command: 'vibespace-ask "Ship it?"' } }]), 93: (t) => result(t, 'toolu_ask') }), filer = await land(NC, it(101), { of: asked });
    ok(J(filer) === J(['record', '92', 0, '']), 'an item filed right behind the place the list begins at lands on the call that filed it, which stands before that place, and not on the message beside it', filer.slice());
    // nothing to show there: the person is put back on the line they read, which the list let go of
    const back = await land(NC, it(5), { at: 60, newest: 130, late: true, boxed: false, reads: 50 }), red = await land(await needsWithout('no-way-back', [['stale: gone, land: () => land(), older }));', 'stale: gone, land: () => land() }));']]), it(5), { at: 60, newest: 130, late: true, boxed: false, reads: 50 });
    ok(J(back.held) === '[[50,40]]' && back[2] === 0 && red.held.length === 0, 'what it lands on cannot be shown: the person stands again at the line they read, by its line in the file; RED: they stand at another place', { back: back.held, said: back[3], red: red.held });
    const walk = await land(await needsWithout('walks', [['from = view._historyFloor ? view._historyFloor.line : view._gapBounds?.stamped', 'from = view._gapBounds?.stamped']]), it(51));   // stale-pins: kept — the red copy's own text
    ok(asksOf(old.p, 'list').length === 0 && asksOf(walk.p, 'list').length > 0, 'the list is not read for an item that is older than it; RED: it is walked first', [asksOf(old.p, 'list').length, asksOf(walk.p, 'list').length]);
  });
  await leg('§3 to the newest, and what was missed', async () => {
    let limit = null;   // how many cards the last one's first ask was for
    const tail = async (Of, { at = 140, known = null, during = null } = {}) => { const w = await world(), p = await opened(Of, w); await p.v.jumpToIndex(10); await idle(); if (known) p.v._total = known; if (during) { let once = true; hub.before = async (a) => { if (a.road === 'list' && once) { once = false; w.floor(at); } }; } else w.floor(at); p.asked0 = hub.asks.length; const r = await p.v.jumpToBottom(); await idle(); limit = Number(asksOf(p, 'list')[0]?.q.limit); return [r, p.v._windowStart, p.v._windowEnd, shown(p).at(-1)?.srcLine, below(p), p.seen.said.join(' | ')]; };
    const got = [await tail(Page), await tail(Page, { known: 60 }), await tail(Page, { known: 60, during: true })], want = [true, 96, 144, 199, 0, ''];
    ok(J(got) === J([want, want, [true, 96, 144, 199, 0, '']]), 'the way to the newest from a window older than the list: from the floor on; where this window counted fewer cards than the floor, and where the list is cut under the ask: the hub\'s word says how long it is, and the page is asked for by that', got);
    const red = await tail(await viewWithout('tail-zero', [['let start = Math.max(this._floorAt(), known - windowSize);', 'let start = Math.max(0, known - windowSize);']]));   // stale-pins: kept — the red copy's own text
    ok(red[4] > 0, 'RED: it asks for places the list let go of', red);
    const once = await tail(await viewWithout('tail-refused', [['.catch((e) => { if (e?.code === HISTORY_FLOOR && Number.isFinite(e.total)) return { messages: [], at: start, total: e.total }; throw e; });', ';']]), { known: 60, during: true }), none = await viewWithout('tail-less', [['Math.max(this._historyFloor ? 1 : 0, known - start), { applyTotal: false })', 'known - start, { applyTotal: false })']]), few = []; for (const Of of [Page, none]) { await tail(Of, { known: 60 }); few.push(limit); }   // stale-pins: kept — the red copies' own text
    ok(once[2] !== 144 && once[5] !== '', 'RED: the refusal\'s own count not heard: «couldn\'t load the latest messages»', once);
    ok(few[0] === 1 && few[1] < 0, 'where this window counted less than the floor one card is asked for, and the answer says how many there are; RED: fewer than none are asked for', few);
    /** the window ends exactly where the list begins, and the link comes back */
    const catchUp = async (Of) => { const w = await world(), p = await opened(Of, w); await p.v.jumpToIndex(26); await idle(); p.v._loading = false; w.floor(90); p.asked0 = hub.asks.length; Object.assign(p.v, { _noHole() { }, _syncScrollBtn() { } }); await p.v._reattachCatchUp(); await idle(); return [p.v._windowStart, p.v._windowEnd, J(drawn(p)) === J(WHOLE.slice(WHOLE.length - 144 + 6, WHOLE.length - 144 + p.v._windowEnd)), below(p), p.seen.said.join(' | ')]; };
    const met = await catchUp(Page), miss = await catchUp(await viewWithout('catch-one', [['missedStart - 1, this._floorAt());', 'missedStart - 1);']]));   // stale-pins: kept — the red copy's own text
    ok(met[1] > 56 && met[2] === true && met[3] === 0 && met[4] === '' && (miss[1] === 56 || miss[3] > 0), 'what was missed is asked for from the window\'s end where the list begins there: no card stands there to lay the answer over; RED: one place before it is asked for', { met, miss });
    /** what was missed is asked for, twenty cards at a time here, and the list lets go of all of that while the ask is out */
    const refused = async (Of, pinned = false) => {
      const p = await opened(Of, await world()), v = p.v; await v.jumpToIndex(10); await idle(); v._loading = false; const ask = v._fetchMessages, n = shown(p).length; v._fetchMessages = (o, k, x) => ask.call(v, o, 20, x); v._syncScrollBtn = () => { }; if (pinned) v._setPinned(true, 'the leg');
      hub.before = async (a) => { if (a.road === 'list') { hub.before = null; p.w.floor(140); } }; p.asked0 = hub.asks.length; await v._reattachCatchUp({ total: 144 }); await idle(); return [asksOf(p, 'list').length, p.anew, shown(p).length - n, p.seen.said.length];
    };
    const reads = await refused(Page), follows = await refused(Page, true), rowed = await refused(await viewWithout('missed-row', [["      if (e?.code === HISTORY_FLOOR) return this._endsBelowFloor() ?", '      if (false) return this._endsBelowFloor() ?']]));
    ok(J([reads, follows]) === '[[1,0,0,0],[1,1,0,0]]' && J(rowed) === '[1,0,0,1]', 'what was missed is let go of while the ask for it is out: a reader stays where they are, who follows the end has the window drawn anew, and no row offers what is refused for good; RED: it does', { reads, follows, rowed });
    const plain = async (Of) => { const p = await opened(Of, await world()); hub.before = async (a) => { if (a.road === 'list') { hub.before = null; p.w.floor(140); } }; const r = await p.v.jumpToIndex(60); await idle(); return [r, p.anew, p.seen.said.length, !!p.v._historyStatus?.retry, shown(p).length]; };
    const jump = await plain(Page), dead = await plain(await viewWithout('jump-row', [["      if (e?.code === HISTORY_FLOOR) { this._showHistoryStatus(e.message,", '      if (false) { this._showHistoryStatus(e.message,']]));
    ok(J(jump) === '[false,1,1,false,50]' && J(dead) === '[false,0,1,true,50]', 'a plain jump to a place that is let go of on the way: said, with no Retry of it, and the window is drawn anew; RED: a Retry that meets the same word each time', { jump, dead });
  });

  console.log('§4 ANOTHER LIST ANSWERED');
  await leg('§4', async () => {
    /** the hub's list was made anew and never cut: its answers know of no floor */
    const other = async (Of) => { const w = await world(60), p = await opened(Of, w); w.session._historyFloor = null; await up(p); const one = [p.anew, p.seen.said.slice(), shown(p).length]; await up(p); return [one, [p.anew, p.seen.said.length, shown(p).length]]; };
    const got = await other(Page), red = await other(await viewWithout('any-answer', [['if (floor0 && !otherList && !data?.historyFloor && floor0 === this._historyFloor) throw this._listChanged(floor0);', '']]));
    ok(J(got[0]) === '[1,[],50]' && J(got[1]) === '[1,1,50]', 'an answer that knows of no floor, to a window that went out under one: it is laid nowhere, the window is read anew, once; the second time it is said', got);
    ok(red[0][0] === 0 && red[0][2] > 50, 'RED: its cards are laid by places that count another list', red);
    // 主开发 r19488: AN ASK BY POSITION NAMES ITS LIST. This one begins at line 20 of its file, as one that was loaded from the newest part does. Its program ends, and the next ask is answered from the file read afresh, from its
    // first line: the same place is a card twenty lines earlier. Or the window was drawn of the whole file, and another page's attach has loaded the hub's list from line 20 since
    const lists = async (Of, { ended = false, of = null, name = true } = {}) => {
      const w = await world(), p = await opened(Of, w), n = shown(p).length, own = listName(w.session._residentStart); p.v._inList = !name ? null : of === null ? own : own.replace(/\.\d+/, `.${of}`);
      if (ended) LIVE.delete(w.sid);
      try { await up(p); } finally { LIVE.set(w.sid, w.session); }
      const now = shown(p).map((m) => m.srcLine).filter(Number.isInteger); return [p.anew, now.length > n - 5 && shown(p).length - n, now.every((l, i) => !i || l >= now[i - 1]) && now[0] < now.at(-1) - 60, asksOf(p, 'list').at(-1)?.said || null];
    };
    const kept = await lists(Page), over = await lists(Page, { ended: true }), loadedAnew = await lists(Page, { of: 0 });
    ok(kept[0] === 0 && kept[1] > 40 && kept[2] && kept[3] === null, 'while the hub holds the list the window was drawn from, a page up is that list\'s', kept);
    ok(J([over, loadedAnew].map((x) => [x[0], x[1], x[3]])) === J([[1, 0, 'resident-moved'], [1, 0, 'resident-moved']]), 'another list would answer, for its program ended or a second page loaded it otherwise: nothing is laid, and the window is drawn anew at its place', { over, loadedAnew });
    const mute = await viewWithout('names-none', [["    if (inList) query.set('in', inList);\n", '']]), wrong = await lists(mute, { ended: true }), other2 = await lists(mute, { of: 0 });
    ok(wrong[0] === 0 && wrong[1] > 0 && other2[0] === 0 && other2[1] > 0, 'RED (the ask names none): the cards of the other list are laid above its own, without a word', { wrong, other2 });
    // A FORK FROM ONE MESSAGE: until it has an id of its own, its older pages and its strip come out of the conversation it was forked from, which goes on behind that message (chat-view.js _cutAtFork)
    const forked = async (Of, { landed = false } = {}) => {
      const wf = await world(), p = await opened(Of, wf), id = p.v._getSessionIds().backendSessionId, all = wf.mm().total, cut = 120, line = wf.mm().messages[cut - 1].srcLine; Object.assign(p.v, { _forkPoint: { of: landed ? 'another' : id, total: cut, line, ts: Number(wf.mm().messages[cut - 1].ts) }, _total: cut });
      const page = await p.v._fetchMessagePage(100, 50), below = await p.v._fetchMessagePage(130, 50), map = { turns: wf.mm().turnMap(), total: all }, strip = { fullTurns: [{ line: 3, ts: 1 }, { line, ts: 2 }, { line: line + 1, ts: 3 }], lastTs: Infinity }; p.v._cutAtFork?.(id, map); p.v._cutAtFork?.(id, strip);
      return [page.messages.length === Math.min(50, all - 100) ? 'the page' : page.messages.length, page.total === all ? 'all' : page.total, below.messages.length > 0 ? 'more' : 0, p.v._total === all ? 'all' : p.v._total, map.turns.every((x) => x.startIdx < cut), strip.fullTurns.length, strip.lastTs === Infinity, [line, line + 1, undefined].map((l) => !!p.v._behindFork?.(id, l)).join()];
    };
    const atFork = await forked(Page), own = await forked(Page, { landed: true }), past = await forked(await viewWithout('as-the-source-goes-on', [['    this._cutAtFork(backendSessionId, data, offset, totalAsked);\n', '']]));
    ok(J(atFork) === '[20,120,0,120,true,2,false,"false,true,false"]', 'a fork from one message: a page ends at that message, and so do the window\'s count, its strip and what a search finds', atFork); ok(J(own) === '["the page","all","more","all",false,3,true,"false,false,false"]', '…and once it has an id of its own nothing is cut', own); ok(past[0] === 'the page' && past[3] === 'all', 'RED (as the conversation it was forked from goes on): the window leads down into messages that the fork does not have', past);
    // an ask that names another window's conversation is told nothing of the floor, and one that says no word neither: refused by name, never an empty page
    const w = await world(140), p = await opened(Page, w, { sid: 'f1000000-0000-4000-9000-00000000dead' }); p.v._historyFloor = null; p.v._windowStart = 94; await up(p);
    ok(p.seen.said.length === 1 && /earlier messages/.test(p.seen.said[0]) && shown(p).length === 48 && hub.asks.at(-1).said === 'history-floor' && hub.asks.at(-1).status === 409, 'an ask the hub refuses by the bare word: said with a Retry, never «No earlier messages»', [p.seen.said, shown(p).length, hub.asks.at(-1)]);
    p.v._historyStatus.retry(); ok(p.anew === 1, '…and its Retry reads the window anew: by its own places it would meet the same word', p.anew);
  });

  console.log('§5 A REWIND ABOVE THE FLOOR');
  await leg('§5', async () => {
    const RQ = mod('src/server/rewind-requests.js'), HUMAN = { kind: 'human' }, of = (p) => p.list.children.filter((el) => el._rawMsg);
    /** a window that can press: its asks go to the hub's own verdict, what it is told stands in `told` */
    const pressing = async (Of, w, o = {}) => {
      const told = []; Object.assign(w.session, { mode: 'chat', pty: { write() { } } });
      const p = await opened(Of, w, { ...o, over: { _chatInput: { isStreaming: false }, _confirmRewind(msg, plan, m) { this._rewindInFlight = false; told.push(['asks', m.taken, m.turns]); }, _sayRewindRefusal(why) { this._rewindInFlight = false; told.push([why]); },
        ws: { connected: true, request(q, heard) { const { type, sessionId, reqId, ...ask } = q; heard({ type: 'rewind-result', sessionId, reqId, ...RQ.requestRewind({ session: w.session, by: HUMAN, ...ask }) }); return () => { }; } } } });
      return Object.assign(p, { told });
    };
    /** the hub's half of a press that was confirmed, and the program's yes */
    const rewind = (w, line) => { const id = w.names.get(line), r = RQ.requestRewind({ session: w.session, msgId: id, lastSeenUuid: w.newest, by: HUMAN }); if (!r.ok) throw new Error(`the rewind was refused: ${r.reason}`); w.mm().processLive({ type: 'control_response', response: { subtype: 'success', request_id: r.requestId, response: { rewound: true, targetMessageUuid: w.recs[line].uuid } } }); };
    const ready = async (o = {}) => { const w = await world(null, o); w.names = new Map(w.list().map((m) => [m.srcLine, m.id])); w.newest = w.list().filter((m) => m.role === 'user' && m.uuid).at(-1).uuid; return w; };
    /** which lines are drawn as taken back */
    const struck = (p) => of(p).map((el) => [p.v._recordOf(el), el]).filter(([, el]) => el.classList.contains('chat-msg-rewound')).map(([m]) => m.srcLine), linesOf = (p, from) => of(p).map((el) => p.v._recordOf(el)).filter((m) => Number.isInteger(m?.srcLine) && m.srcLine >= from).map((m) => m.srcLine);

    // A LIST CUT AT LINE 60 UNDER A WINDOW THAT BEGINS AT LINE 37, the older part read by its lines up to the first one: the hub held lines 20 to 59 and has a row of each
    const w = await ready(), p = await pressing(Page, w, { newest: 130 }); w.floor(60); await toTop(p);
    const v = p.v, card = (line) => p.v._recordOf(of(p).find((el) => p.v._recordOf(el)?.srcLine === line)), knows = [10, 25, 30, 50, 60, 90].map((line) => [line, v._messages.includes(card(line)), card(line).inRows === true, v._rewindHeld(card(line))]);
    ok(J(knows) === J([[10, false, false, false], [25, false, true, true], [30, false, true, true], [50, true, false, true], [60, true, false, true], [90, true, false, true]]), 'a message can be rewound to where the hub knows it: every card of this window, and one drawn by its line that the hub has a row of; not one from before the list was loaded', knows);
    toasts.length = 0; for (const line of [10, 30, 50, 90]) v._rewindFromMessage(card(line));
    ok(toasts.length === 1 && /too far back/.test(toasts[0]) && p.told.length === 3 && p.told.every((x) => x[0] === 'asks') && p.told[0][1] > p.told[1][1] && p.told[1][1] > p.told[2][1] && p.told[0][2] === 33, 'pressed: the hub\'s own verdict answers with how much goes, for one drawn by its line, for one of this window that its list let go of, and for one it holds; the one from before the load says that it is too far back', { toasts: toasts.slice(), told: p.told });
    rewind(w, 30);
    ok(J(struck(p)) === J(linesOf(p, 30)) && linesOf(p, 30).length === linesOf(p, 0).length - 24 && struck(p).includes(36) && struck(p).includes(50) && struck(p).includes(190), 'its yes: every card from that message on is drawn as taken back, those drawn by their line, those of this window from before the floor, and the list\'s; none before it', { struck: struck(p).slice(0, 12), n: [struck(p).length, linesOf(p, 0).length] });
    // …while an older page is on its way: it was read before the rewind
    const meanwhile = async (Of) => { const y = await ready(), q = await pressing(Of, y, { newest: 130 }); y.floor(60); let done = false; hub.after = async (a) => { if (a.road === 'lines' && !done) { done = true; rewind(y, 30); } }; await up(q); return [done, J(struck(q)) === J(linesOf(q, 30)), linesOf(q, 0)[0] < 30]; };
    const late = await meanwhile(Page);
    ok(J(late) === '[true,true,true]', 'a page that was on its way is drawn with the marks too', late);
    // ONE LONG TURN ALONE STAYS IN THE LIST: the window holds no message to the agent
    const quiet = chat(200, Object.fromEntries(Array.from({ length: 149 }, (_, k) => [51 + k, (t) => (!k ? said(t, 'msg_q0', 'still at it') : k % 2 ? call(t, `msg_q${k}`, `toolu_q${k}`) : result(t, `toolu_q${k - 1}`))]))), alone = async (Of) => { const y = await ready({ of: quiet }), q = await pressing(Of, y, { newest: 50 }); y.floor(60); await toTop(q); const none = !q.v._messages.some((m) => m.role === 'user'); q.v._rewindFromMessage(q.v._recordOf(of(q).find((el) => q.v._recordOf(el)?.srcLine === 30))); return [none, q.told.map((x) => x[0])]; };
    const one = await alone(Page);
    ok(J(one) === '[true,["asks"]]', 'where the window holds no message to the agent, one long turn alone, it names the last card it has shown, and the press is taken', one);
    // what a cut above the list leaves standing, and whose lines it speaks of: by hand, over the pages of one window
    const byHand = async (Of, base = 0) => {   // `base`: how many rows stand in front of those that left (src/history-rows.js): a page is told places less that many
      const y = await ready({ of: chat(200, { 31: (t) => ({ ...typed(t, 'This session is being continued from a previous conversation that ran out of context.'), isCompactSummary: true }) }) }), q = await opened(Of, y, { newest: 130 }); y.floor(60); await toTop(q);
      const el = (line) => of(q).find((x) => Number(x.dataset.line) === line || q.v._recordOf(x)?.srcLine === line), names = {}; for (const line of [29, 30, 31, 32, 34, 35, 36, 37, 59, 60]) names[line] = el(line);   // a summary's element keeps a stub of its record: its line stands on it
      delete names[32].dataset.line; for (const m of [names[34]._rawMsg, names[34]._gapRecord]) if (m) m.noticeKind = 'rewound'; for (const line of [35, 36]) names[line]._lineFile = 'another:file:1';
      for (const line of [30, 31, 32, 35]) for (const m of [names[line]._rawMsg, names[line]._gapRecord]) if (m) delete m.rowAt;   // the hub said no row of these: the line speaks
      const rows = y.mm()._leftRows, at = Array.from(rows.lines.subarray(0, rows.n)).indexOf(30);
      for (const m of new Set(of(q).flatMap((x) => [x._rawMsg, x._gapRecord]))) if (m && Number.isInteger(m.rowAt)) m.rowAt -= base;
      q.v._applyRewound({ ids: [], above: { at: at - base, line: 30, to: rows.n - base, toLine: 60 }, kind: 'rollback' });
      return Object.entries(names).filter(([, x]) => x.classList.contains('chat-msg-rewound')).map(([line]) => Number(line));
    };
    const hand = await byHand(Page);
    ok(J(hand) === '[30,32,36,37,59]', 'a compaction\'s summary (31), an earlier rewind\'s notice (34) and a card of another file that the hub has no row of (35) stay as they are; one of another file whose row it said (36) goes by its place; one that knows no line (32) goes with the one before it; the list\'s own first card (60) is not said by it', hand);
    const below = await byHand(Page, 1000);
    ok(J(below) === '[30,32,36]', 'the same where the places are below nought, of cards that stood above the list from the first (src/server/short-load.js): and none of the window\'s own (from 37 on) goes with them', below);

    const REDS = {
      'the hub\'s row not asked': [await viewWithout('rows-unasked', [['return msg.inList === true || msg.inRows === true; }', 'return msg.inList === true; }']]), async (Of) => { const y = await ready(), q = await pressing(Of, y, { newest: 130 }); y.floor(60); await toTop(q); return q.v._rewindHeld(q.v._recordOf(of(q).find((x) => q.v._recordOf(x)?.srcLine === 30))); }, false],
      'the marks by place left out': [await floorWithout('not-by-place', [['(this._messages || []).forEach((m, i) => {', '[].forEach((m, i) => {']]), byHand, [30, 32, 36]],
      'the marks by line left out': [await floorWithout('not-by-line', [['Number(el.dataset.line) >= line && Number(el.dataset.line) < toLine;', 'false;']]), byHand, [36, 37, 59]],
      'a card of another file judged by its file alone': [await floorWithout('row-unread', [['if (rec?.inRows === true && Number.isInteger(rec.rowAt)) inside', 'if (false) inside']]), byHand, [30, 32, 37, 59]],
      'a summary taken along': [await floorWithout('summary-too', [[' || el._gapSummary || ', ' || ']]), byHand, [30, 31, 32, 36, 37, 59]],
      'whatever file': [await floorWithout('any-file', [['if (el._lineFile && file && el._lineFile !== file)', 'if (false)']]), byHand, [30, 32, 35, 36, 37, 59]],
      'a page on its way not told': [await viewWithout('way-untold', [['if (above) this._onEditMessage(`above:${above.at}`, { struckAbove: { ...above, kind } });', 'if (above) this._strikeAbove({ ...above, kind });']]), meanwhile, [true, false, true]],
      'no card named where the window has no message': [await viewWithout('no-card-named', [['...((!seen || this._awayFromEnd()) && this._shownTo ?', '...(this._awayFromEnd() && this._shownTo ?']]), alone, [true, ['page-behind']]],   // stale-pins: kept — the red copy's own text
    };
    for (const [what, [Of, scene5, want]] of Object.entries(REDS)) { const got = await scene5(Of); ok(J(got) === J(want), `RED: ${what}`, got); }
  });

  console.log('§6 WHO MUST SAY WHERE THE LIST BEGINS');
  await leg('§6', async () => {
    const { filingIndex } = await import(pathToFileURL(path.join(REPO, 'src/foryou-actions.js')).href), threw = async (f) => { try { await f(); return 'nothing'; } catch (e) { return e.constructor.name; } };
    const got = await threw(() => filingIndex({ createdAt: 5 }, async () => ({ rows: [], at: 0 }), { start: 10 }));
    ok(got === 'TypeError', 'the one that works without the page: the place the list begins at has no default', got);
    /** a walk up through a list that begins at place 32, for an item older than it → what it says, and the lowest place it asked for */
    const walk = async (first) => { const rows = Array.from({ length: 300 }, (_, i) => ({ id: `r${i}`, ts: 1e12 + i * 60000, role: 'user', content: [] })); let low = Infinity; const r = await filingIndex({ id: 'x', createdAt: 1e12 + 5 * 60000 + 1000 }, async (o, n) => { low = Math.min(low, o); return { rows: rows.slice(Math.max(o, 32), o + n), at: Math.max(o, 32) }; }, { first, start: 200, end: 300, total: 300, rows: rows.slice(200), fromFirst: async () => true }); return [r, low]; };
    const up = await walk(32), red = await walk(0);
    ok(J(up) === '[null,32]' && red[1] < 32, 'an item older than the list is «not known» to the walk, never «before the first record»; told that the list begins at 0 it asks for places that are gone', { up, red });
    /** an item filed just past the place the list begins at, whose own words stand on the page (`says`) or not: walked to from a window before that place, and from one after it */
    const near = async (of, says, [start, end], at) => { const rows = Array.from({ length: 300 }, (_, i) => ({ id: `r${i}`, ts: 1e12 + i * 60000, role: i === at ? 'tool' : 'user', content: [], ...(i === at && says ? { out: 'Filed for you (ut-near00001)' } : {}) })); return of({ id: 'ut-near00001', createdAt: 1e12 + at * 60000 + 900 }, async (o, n) => ({ rows: rows.slice(Math.max(o, 100), Math.max(o + n, 101)), at: Math.max(o, 100) }), { first: 100, start, end, total: 300, rows: rows.slice(start, end) }); };
    const four = (of) => Promise.all([near(of, true, [40, 90], 105), near(of, false, [40, 90], 105), near(of, true, [150, 200], 100), near(of, false, [150, 200], 100)]), own = await four(filingIndex), deaf2 = await four(MU.load('src/foryou-actions.js', anchored(read('src/foryou-actions.js'), "{ resolved: true }).how === 'named';", "{ resolved: true }).how === 'no such';", 'the page that names it'), 'names').filingIndex);
    ok(J(own) === '[105,null,100,null]' && J(deaf2) === '[null,null,null,null]', 'beside a part that was not read, the record that names the item is its place, and a neighbour in time is not; RED: neither is', { own, deaf2 });
    /** …five minutes behind that place, and twenty: walked up to, and in a window that begins there */
    const later = (of) => Promise.all([near(of, false, [150, 200], 105), near(of, false, [150, 200], 120), near(of, false, [100, 150], 105), near(of, true, [100, 150], 105), near(of, false, [100, 150], 120), near(of, false, [101, 150], 105)]);
    const away = await later(filingIndex), sure = await later(MU.load('src/foryou-actions.js', anchored(read('src/foryou-actions.js'), 'return t > at - FILED_WINDOW_MS && !named(rs); };', 'return t > at - SKEW_MS && !named(rs); };', 'the call that filed it'), 'sure').filingIndex);
    ok(J(away) === '[null,120,null,105,120,105]' && J(sure) === '[105,120,105,105,120,105]', 'filed less than a quarter of an hour behind the place the list begins at: the call that filed it may stand before that, so its neighbour in time is not its place; RED: it is', { away, sure });
  });

  console.log('§7 THE TWO CENSUSES');
  // Over every file the page is bundled from. A SITE is a file and the method it stands in, with how many of its kind stand there; a site in no row, or one more of them, is red: say in its row what a floor does to it.
  // WHAT NEITHER SEES: a place under another name (`const a = this._windowStart; if (!a)`), one made from a fraction (the strip: §3), one read out of a field that is in no row of the last door
  const FILES = [...fs.readdirSync(path.join(REPO, 'src/lib')).filter((f) => f.endsWith('.js')).sort().map((f) => `src/lib/${f}`), 'src/history-at.js', 'src/foryou-actions.js', 'src/queue-chips.js', 'src/strip-rows.js'];
  const bare = (text) => text.split('\n').map((l) => (/^\s*(\/\/|\*|\/\*)/.test(l) ? '' : l.replace(/(^|[;{}),\s])\/\/ .*$/, '$1'))).join('\n');
  const HEAD = /^(?: {2}| {4})(?:static )?(?:async )?(?:get |set )?([\w$]+)\([^\n]*\) ?\{|^(?:export )?(?:default )?(?:async )?function ([\w$]+)|^(?:export )?const ([\w$]+) = (?:async )?\(/gm, WORD = new Set(['if', 'for', 'while', 'switch', 'catch', 'function', 'return', 'else', 'super']);
  const sources = (planted = []) => FILES.map((f) => { const text = bare(f === VIEW_JS && planted.length ? anchored(read(f), '\n  // Handle normalized message ops from server (create/edit/meta)\n', `\n${planted.map((x, i) => `  _planted${i}(idx) {\n    ${x}\n  }\n`).join('')}`, 'a planted asker') : read(f)); return { name: f.split('/').pop(), text, heads: [...text.matchAll(HEAD)].map((m) => [m.index, m[1] || m[2] || m[3]]).filter(([, n]) => !WORD.has(n)) }; });
  /** «file method» → how many of the kind stand there */
  const sites = (texts, rx) => { const out = {}; for (const { name, text, heads } of texts) for (const m of text.matchAll(rx)) { let at = '(top)'; for (const [i, n] of heads) { if (i > m.index) break; at = n; } const key = `${name} ${at}`; out[key] = (out[key] || 0) + 1; } return out; };
  const rowsOf = (groups) => { const out = {}; for (const list of Object.values(groups)) for (const row of list) { const [, key, n] = /^(\S+ \S+)(?: ×(\d+))?$/.exec(row); if (key in out) throw new Error(`two rows for ${key}`); out[key] = Number(n || 1); } return out; };
  const differ = (got, rows) => [...new Set([...Object.keys(got), ...Object.keys(rows)])].filter((k) => got[k] !== rows[k]).map((k) => `${k}: ${got[k] || 0} there, ${rows[k] || 0} in the rows`);
  const DOORS = {
    'asks for a page of the list by place': [/(?<!async )\b_fetchMessages\s*\(|(?<!async )\b_fetchMessagePage\s*\(|\/api\/session-messages\?/g, {
      'from the floor on, laid where the answer says it begins': ['chat-view.js _extendTop', 'chat-view.js jumpToIndex', 'chat-view.js jumpToBottom ×2', 'chat-view.js _reattachCatchUp', 'chat-needs-card.js _anchorIndex', 'chat-needs-card.js _anchorLine'],
      'the one reader of an answer: it sends the word, and hears the floor': ['chat-view.js _fetchMessagePage', 'chat-view.js _fetchMessages'],
      'from the window\'s own end on; where a floor passed it, the way down by the lines comes first (test-chat-floor-down)': ['chat-view.js _extendBottom'],
      'of the list that comes, which is not this window\'s yet (`otherList`)': ['chat-picture.js _pageByPlace'],
      'the map of what the list holds: it names no place': ['chat-view.js _probeTurns'],
      'a view of a saved history: its own list has no floor': ['chat-view.js _startReadOnlyPolling'],
      'the first page of a conversation that is resumed, and a fork\'s preview: neither names a place': ['session-lifecycle.js createSession ×2'],
    }],
    'jumps to a place': [/(?<!async )\b_?jumpToIndex\s*(?:\(|: \()/g, {
      'hands on its second road (`older`)': ['chat-said.js talkWhole', 'chat-view.js constructor', 'chat-view.js jumpToPendingAsk', 'chat-needs-card.js land ×2', 'chat-search.js _jumpToSearchResult ×2'],   // (the second: the Retry of a hit whose list of hits is another one now)
      'its own Retry, which keeps that road': ['chat-view.js jumpToIndex'],
      'names its card: a list that let go of it answers null, and the map of the file is asked': ['chat-view-seek.js _jumpToFileTime'],
      'lays a page that is home: nothing is asked': ['chat-picture.js _pageOverSlab'],
      'only past the floor': ['chat-floor.js _jumpByShare'],
      'handed over to the bar and to the strip': ['chat-view.js _mountSearch ×2', 'chat-minimap.js _setupDrag', 'chat-minimap.js _showToc'],
    }],
    'moves the window\'s edges': [/\b(?:_windowStart|_windowEnd)\s*(?:[-+]?=)(?!=)|\b_windowEnd(?:\+\+|--)/g, {
      'by what came, or what went': ['chat-view.js loadHistory ×2', 'chat-view.js _extendTop', 'chat-view.js _extendBottom', 'chat-view.js _trimEdge ×2', 'chat-view.js jumpToIndex ×2', 'chat-view.js jumpToBottom ×2', 'chat-view.js _reattachCatchUp ×2', 'chat-view.js _startReadOnlyPolling'],
      'by a live card: places do not move': ['chat-view.js _onCreateMessage ×3', 'chat-view.js _onMoveMessage ×6'],
      'by a card of before the floor that comes back at the list\'s end: its old copy goes, and the window begins one later': ['chat-floor.js _cameBack'],
      'begins': ['chat-view.js constructor ×2', 'chat-minimap.js constructor ×2', 'chat-minimap.js setViewport ×2'],
    }],
    'counts the list: a floor takes nothing from the count': [/\._total\s*(?:[-+]?=)(?!=)|\._total(?:\+\+|--)/g, {
      'as the hub said, or by a live card': ['chat-view.js constructor', 'chat-view.js loadHistory', 'chat-view.js _fetchMessagePage', 'chat-view.js jumpToIndex', 'chat-view.js jumpToBottom', 'chat-view.js _onCreateMessage ×5', 'chat-view.js _onLateCard', 'chat-view.js _reattachCatchUp', 'chat-floor.js _missedBelowFloor', 'chat-minimap.js constructor', 'chat-minimap.js setViewport', 'chat-minimap.js addTurn', 'chat-minimap.js insertTurn'],
    }],
    'says where the older part goes on from': [/\b_gapCursor\s*=(?!=)/g, {
      'its first line for this window (`_olderFrom`), then what each page answers': ['chat-view-seek.js _loadEarlierGap ×2'],
      'a jumped view\'s, by the page it drew': ['chat-view-seek.js _seekTeleport'],
      'forgotten, or put at the card that stands first now: the one place; and a file that moved': ['chat-floor.js _forgetOlder ×2', 'chat-view-seek.js _atFileMoved'],
    }],
    'lets go of cards that are drawn': [/\bels\[\w+\]\.remove\(\)|\bdrop\(els\[|\bof els\) el\.remove\(\)|querySelectorAll\('\.chat-msg, \.chat-msg-system'\)\.forEach/g, {
      'all of them, and the road up is forgotten in the same step': ['chat-view.js _layViewSlab', 'chat-view.js _fullViewReset', 'chat-view.js jumpToIndex', 'chat-view.js jumpToBottom', 'chat-view-seek.js _seekTeleport', 'chat-view.js _dropGapSlab'],
      'the first of those read by line: the road goes on from the card that stands first now; the last: the road down': ['chat-view-seek.js _trimGapDom ×3'],
      'the window\'s own at one edge, which moves with them; the older ones above go as well (`_dropGapSlab`)': ['chat-view.js _trimEdge ×2'],
      'one that stands beside the pages, and names no line': ['chat-view-seek.js _dropGapCard'],
      'one that stands at the list\'s end from now on, once: no road begins at it': ['chat-floor.js _cameBack'],
    }],
    'reads or writes the line of place 0': [/\btailStartLine\b/g, {
      'what a floor does to it stands there': ['chat-floor.js _floorStands ×2', 'chat-floor.js _ownStart', 'chat-floor.js _olderFrom ×2', 'chat-needs-card.js _aboveList', 'chat-view-seek.js _listFromFirst'],
      'does another list answer: against the floor\'s own line, as the page up by lines': ['chat-floor.js _stepDown'],
      'the first cursor and the end: a floor is asked first (`_olderFrom`); the info ask only where there is none, and what it says is kept': ['chat-view-seek.js _loadEarlierGap ×11'],
      'what an answer says, kept through `_ownStart`: under a floor it is the floor\'s own line': ['chat-view-seek.js _startElsewhere ×3', 'chat-view.js _initGapMinimap ×3'],
    }],
    'sets or raises the floor': [/\b(?:_floorSet|_floorRaise)(?:\?\.)?\(|\b_historyFloor\s*=(?!=)/g, {
      'the two that write it': ['chat-floor.js _floorSet ×2', 'chat-floor.js _floorRaise ×2'],
      'an attach and a first page; the op, twice; a page\'s answer': ['chat-view.js loadHistory ×2', 'chat-view.js _reattach', 'chat-view.js _applyHeldResume', 'chat-view.js _onOp ×2', 'chat-view.js _fetchMessagePage'],
    }],
    'says that the file\'s first line was read': [/\b_atStart\s*=(?!=)/g, { 'one that sets it, one that forgets it': ['chat-view-seek.js _finishSeek', 'chat-floor.js _forgetOlder'] }],
    'keeps a place over a wait': [/\bthis\.(?:_missed|_catchUp|_teleAgainNext|_place|_owedPlace|_cameTo|_lineHit)\s*=(?!=)/g, {
      'a line of the file, or the press itself': ['chat-floor.js _jumpByShare', 'chat-view-seek.js _jumpToFileTime ×2', 'chat-view-seek.js _seekTeleport', 'chat-view-seek.js jumpToFileMatch ×3', 'chat-needs-card.js land'],
      'the person\'s own card, by its names and its line, with its place as one road of several': ['chat-picture.js _beginPicture', 'chat-picture.js _laySought ×4', 'chat-picture.js _doorMissed', 'chat-place.js _placeTry', 'chat-place.js _notePlace ×2', 'chat-place.js _placeHides ×2', 'chat-place.js _readTheReader ×5', 'chat-place.js _settle ×6', 'chat-place.js _placeOver'],
      'the window\'s end when the link was lost: laid only where the answer begins with the card that stands there; where the list begins past it, never': ['chat-view.js _noHole ×2', 'chat-view.js _reattachCatchUp ×4', 'chat-floor.js _missedBelowFloor ×2'],
    }],
  };
  const PLACE = '(?:_windowStart|windowStart|start|top|from|newStart|idx|msgIndex|targetIdx|startIdx|_windowEnd|windowEnd|insertAt|known|nextOffset|offset|at)', OF = '(?:[\\w$]+(?:\\?\\.|\\.))*';
  const NET = {
    'compared with 0': [new RegExp(`(?<![\\w$.])${OF}${PLACE}\\s*(?:<=|>=|===|!==|<|>)\\s*0(?![\\w.])|(?<![\\w$.])0\\s*(?:<=|>=|===|!==|<|>)\\s*${OF}${PLACE}(?![\\w$])`, 'g'), {
      'the floor stands beside it': ['chat-view.js _hasEarlier', 'chat-view.js _startUnknown', 'chat-view-seek.js _loadEarlierGap', 'chat-floor.js _floorSet'],
      'is there a place at all (a number, a hit), never which': ['chat-view.js jumpToIndex ×2', 'chat-view.js _mapLiveTurn', 'chat-view.js _onCreateMessage ×4', 'chat-needs-card.js land ×3', 'chat-picture.js holds', 'chat-picture.js _placeRoads', 'chat-search.js _jumpToSearchResult'],
      'does the window show the whole conversation: one with a floor begins past 0, or ends before the end': ['chat-view.js constructor', 'chat-place.js _openRest', 'chat-view-seek.js _atShowsWhole'],
      'were any cards counted at all': ['chat-view.js jumpToBottom'],
      'the walk\'s own: how far it read, against `first`': ['foryou-actions.js filingIndex ×4'],
      'an index in an array; and does the window begin past 0: then where a cut began that reaches its first card is not known, at a floor neither (a rewind goes above it)': ['chat-view.js _settleStruck ×2'],
      'an index in an array, a text or a queue, an instant': ['chat-view.js _liveCollabStats', 'chat-view-seek.js _reportVisibleTsRange', 'chat-input.js sentInstantOf', 'chat-input.js _moveQueueRow', 'chat-input.js _bindQueueDrag', 'chat-renderers.js url', 'chat-run-summary.js commandHeadWords', 'chat-search.js _scrollToRange', 'foryou-actions.js announceWords ×2'],
    }],
    'never below 0': [new RegExp(`Math\\.max\\(\\s*0\\s*,[^;\\n]*?(?<![\\w$])${PLACE}(?![\\w$])`, 'g'), {
      'the walk\'s start, as it was told it': ['foryou-actions.js filingIndex'],
      'a place of the list that comes, which was read whole': ['chat-picture.js seatOf'],
      'a line of the file': ['chat-view-seek.js _seekTeleport'],
      'pixels, and an index among the cards that are drawn': ['chat-minimap.js _setupDrag', 'chat-needs-card.js openCard ×2', 'chat-place.js markerOf ×2', 'chat-place.js _placeIn', 'chat-place.js _landPlace', 'chat-view-seek.js _loadEarlierGap ×2', 'chat-view.js _rerenderVisible'],
      'how long ago an instant was': ['session-lifecycle.js _persistAccountOnCreate'],
      'how many of a page\'s cards a fork has: the page\'s place, as the hub said it or as it was asked for, against the fork\'s point, both of the conversation it was forked from': ['chat-view.js _cutAtFork'],
    }],
    '0 where it is not known': [new RegExp(`(?<![\\w$.])${OF}${PLACE}\\)?\\s*(?:\\|\\||\\?\\?)\\s*0(?![\\w.])`, 'g'), {
      'the window\'s own edge, which is a number from its first day': ['chat-view.js _reattachCatchUp', 'chat-view.js _startReadOnlyPolling', 'chat-needs-card.js land', 'chat-needs-card.js _anchorIndex', 'chat-picture.js _placeRoads'],
      'the walk\'s start, as it was told it': ['foryou-actions.js filingIndex'],
      'an ask by position always has one; the strip\'s answer, which has no cards, is asked for with none': ['chat-view.js _cutAtFork'],
      'an instant': ['chat-view.js jumpToPendingAsk', 'chat-renderers.js _browserStartNote', 'chat-renderers.js _browserResumeOffer', 'chat-renderers.js _noteBrowserCard', 'history-reask.js reaskAt'],
    }],
    'read as a yes or a no': [/(?:!|&& |\|\| |if \(|\()(?:this\.|view\.|v\.|a\.|turn\.)?(?:_windowStart|windowStart|msgIndex|targetIdx|newStart)\s*(?=\)|&&|\|\||\? )/g, {
      'the window\'s own edge beside its 0 (above)': ['chat-view.js _reattachCatchUp', 'chat-needs-card.js land', 'chat-picture.js _placeRoads'],
      'is it a number': ['chat-view.js jumpToPendingAsk'], 'only handed on': ['chat-search.js _jumpToSearchResult'],
    }],
  };
  // the net is laid over the files of the conversation's own page; the doors are looked for in every file
  const inPage = (x) => /^(?:chat-|session-lifecycle|history-|foryou|queue-chips|user-todos)/.test(x.name);
  const count = (planted) => { const all = sources(planted), page = all.filter(inPage), out = {}; for (const [name, [rx, rows]] of Object.entries(DOORS)) out[name] = differ(sites(all, rx), rowsOf(rows)); for (const [name, [rx, rows]] of Object.entries(NET)) out[name] = differ(sites(page, rx), rowsOf(rows)); return out; };
  await leg('§7', async () => {
    const now = count([]); for (const [name, off] of Object.entries(now)) ok(off.length === 0, `${name}: every site has its row, and every row its site`, off);
    const PLANTS = {
      'asks for a page of the list by place': 'return this._fetchMessages(0, 50);', 'jumps to a place': 'return this.jumpToIndex(3);', 'moves the window\'s edges': 'this._windowStart = 0;', 'counts the list: a floor takes nothing from the count': 'this._total--;', 'says where the older part goes on from': 'this._seekSentinel._gapCursor = 0;', 'lets go of cards that are drawn': 'els[0].remove();',
      'reads or writes the line of place 0': 'return this._gapBounds.tailStartLine;', 'sets or raises the floor': 'this._historyFloor = null;', 'says that the file\'s first line was read': 'this._atStart = true;', 'keeps a place over a wait': 'this._missed = { at: this._windowEnd };',
      'compared with 0': 'return this._windowStart === 0;', 'never below 0': 'return Math.max(0, idx - 20);', '0 where it is not known': 'return idx || 0;', 'read as a yes or a no': 'if (this._windowStart) return idx;',
    };
    const seen = count(Object.values(PLANTS)), silent = Object.keys(PLANTS).filter((name, i) => !(seen[name] || []).some((x) => x.startsWith(`chat-view.js _planted${i}: 1 there`)));
    ok(silent.length === 0 && J(Object.keys(PLANTS).sort()) === J([...Object.keys(DOORS), ...Object.keys(NET)].sort()), 'RED, one for each kind: a new asker planted in the view has no row, and is named', silent);
  });
} catch (e) { ok(false, `the suite threw: ${e && e.stack}`); } finally { try { pool.close(); } catch { } }
console.log(Object.entries(spent).map(([k, v]) => `${k} ${Math.round(v)}`).join(' · '));
report();
