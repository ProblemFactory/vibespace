#!/usr/bin/env node
// THE OLD CARDS STAY WHILE THE READER'S PAGE IS ON ITS WAY (the long-conversation floor, unit 12's second page, commit 2a prime; row B-54e3, 主开发 r16897, r16940).
//
// A hub that began again answers with the newest messages alone. Where the person reads further up, that answer waits: the window stands as it was, the page
// around their card is asked for, and both are laid in one task. In-process: the REAL methods of src/lib/chat-picture.js, chat-place.js, chat-view.js and
// chat-view-seek.js over the stand-in window of scripts/lib/chat-window-stand.mjs; the hub's pages are in the suite's own hand. No browser, no hub.
//   §1 WHERE THE NEW LIST SHOULD HAVE THE CARD (PURE seatOf, holds)
//   §2 IT WAITS: two hundred steps in one turn; the line of the file; a View History; who is asked nothing; a fault
//   §3 WHAT IS OUTSIDE THE LIST IS NEW AT ONCE, and once; the closed lists of the live facts and of the acts (ACTS, the table of them), read against the code
//   §4 THE ASKS: one at a time, eight seconds, the wheel, a list that moved meanwhile, the link cut and found, an ask that did not reach the hub, by line too;
//      a View History: cards that come late, its link, its list moved, and moved too often
//   §5 THE HANDS: marked text, a pointer or a finger that is down, a press (Allow on an old card), the four pagers, every door, one that led nowhere, a rewind, a window that is hidden
//   §6 THE SWAP: what was held is laid, the count, the edits on the page, the queue at its cap, an answer half given, the page's own sentences, a page of folded steps, a question they are answering
//   §7 A WINDOW DRAWN WHILE NOBODY SAW IT: asked for at its show, over its living newest cards; what ends it; hidden again, drawn again; what they had open; the link
// REDS: each cure taken out of a copy by a string-exact edit, judged on the witness its own leg names.
import { anchored } from './scratch.mjs';   // FIRST (B-ba47, §113): the re-home before any of the tree's modules
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { clock, run, takeClock, El, words, talk, slab, windowOf, LOST, near } from './lib/chat-window-stand.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const J = JSON.stringify;
const leg = async (name, fn) => { try { await fn(); } catch (e) { ok(false, `${name}: the leg threw`, String((e && e.stack) || e).split('\n').slice(0, 5).join(' | ')); } };   // a leg's own throw is that leg's red; every later leg still runs
const PICTURE_JS = 'src/lib/chat-picture.js', PLACE_JS = 'src/lib/chat-place.js', VIEW_JS = 'src/lib/chat-view.js', SEEK_JS = 'src/lib/chat-view-seek.js', texts = new Map(), read = (rel) => { if (!texts.has(rel)) texts.set(rel, fs.readFileSync(path.join(REPO, rel), 'utf8')); return texts.get(rel); };
const { ChatView } = await import(pathToFileURL(path.join(REPO, VIEW_JS)).href), PICTURE = await import(pathToFileURL(path.join(REPO, PICTURE_JS)).href);
const MU = mutantCopies('chat-picture', REPO);
const copyOf = async (rel, tag, edits) => { let src = read(rel); for (const [from, to] of edits) src = anchored(src, from, to, `${tag}: the cure in ${rel}`); return import(pathToFileURL(MU.write(rel, src, tag, { esm: true })).href); };
const without = async (tag, edits) => { const mod = await copyOf(PICTURE_JS, tag, edits); class V extends ChatView { } mod.installChatPicture(V); return V; };
const placeWithout = async (tag, edits) => { const mod = await copyOf(PLACE_JS, tag, edits); class V extends ChatView { } mod.installChatPlace(V); return V; };
const viewWithout = async (tag, edits) => (await copyOf(VIEW_JS, tag, edits)).ChatView;
const seekWithout = async (tag, edits) => { const mod = await copyOf(SEEK_JS, tag, edits); class V extends ChatView { } mod.installChatSeek(V); return V; };
const quiet = async (act) => { const print = console.error; console.error = () => { }; try { return await act(); } finally { console.error = print; } };
takeClock();   // from here on the time is the suite's own

// ── the hub: every page asked for waits for the suite's answer ──
const hub = { asks: [], most: 0 };
globalThis.fetch = (url, o = {}) => new Promise((res, rej) => {
  const q = new URL(url, 'http://hub').searchParams, ask = { url, road: url.startsWith('/api/session-messages?') ? 'place' : 'line', at: Number(q.get('offset')), n: Number(q.get('limit')), open: true, cut: false };
  ask.answer = (data) => { ask.open = false; res({ ok: true, status: 200, json: async () => data }); };
  ask.fail = () => { ask.open = false; rej(new TypeError('fetch failed')); };
  ask.refuse = (status) => { ask.open = false; res({ ok: false, status, json: async () => ({}) }); };
  o.signal?.addEventListener('abort', () => { if (!ask.open) return; ask.open = false; ask.cut = true; rej(new DOMException('cut', 'AbortError')); });
  if (!['offset', 'startLine', 'endLine', 'want', 'info'].some((k) => q.has(k))) return;   // a map, which a View History asks for by itself: no page, and this hub has none
  hub.asks.push(ask); hub.most = Math.max(hub.most, hub.asks.filter((a) => a.open).length);
});
const pageOf = (ask, conv) => ask.answer({ messages: conv.slice(ask.at, ask.at + ask.n).map((m) => ({ ...m })), total: conv.length });

// ── the page: what it hears of the hands, and its marked text. A card holds one piece of text, its own words ──
const ears = new Map(), textOf = (el) => (el.words = el.words || { parentNode: el, data: el._rawMsg.content[0].text, get length() { return this.data.length; } });
const rangeOf = () => ({ startContainer: null, startOffset: 0, endContainer: null, endOffset: 0, selectNodeContents(el) { this.startContainer = textOf(el); this.startOffset = 0; }, setStart(n, o) { this.startContainer = n; this.startOffset = o; }, setEnd(n, o) { this.endContainer = n; this.endOffset = o; }, toString() { return this.startContainer === this.endContainer ? this.startContainer.data.slice(this.startOffset, this.endOffset) : `${this.startContainer.data.slice(this.startOffset)}|${this.endContainer.data.slice(0, this.endOffset)}`; } });
const selection = { range: null, get rangeCount() { return this.range ? 1 : 0; }, get isCollapsed() { return !this.range; }, getRangeAt() { return this.range; }, removeAllRanges() { this.range = null; }, addRange(r) { this.range = r; } };
globalThis.document = {
  visibilityState: 'visible', querySelectorAll: () => [], createRange: rangeOf, createTreeWalker: (el) => { let n = textOf(el); return { nextNode() { const x = n; n = null; return x; } }; },
  addEventListener(type, f, o) { if (!ears.has(type)) ears.set(type, new Set()); ears.get(type).add(f); o?.signal?.addEventListener('abort', () => ears.get(type)?.delete(f)); },
};
globalThis.getSelection = () => selection; globalThis.getComputedStyle = (el) => ({ paddingTop: el.style.paddingTop, paddingBottom: el.style.paddingBottom });
const hand = (type, target = null, buttons = 0) => { for (const f of [...(ears.get(type) || [])]) f({ type, target, buttons }); };

// ── a window that was scrolled up far: it holds the newest `held` cards of its list, and the person reads line `line`, `px` from the edge ──
const mapOf = (conv) => conv.map((m, i) => ({ turnIndex: i, startIdx: i, ts: m.ts, role: m.role, preview: words(m.line).slice(0, 60) })).filter((r) => r.role === 'user');
const HAND = () => ({   // what a stand-in answers for the parts that are not the picture's; `log`: the order in which the facts and the operations outside the list were laid
  log: [], facts: [], blinks: 0, reattached: 0, met: [], _getSessionIds: () => ({ backend: 'claude', backendSessionId: 'conv', cwd: '/w' }), _resetJitterMs: () => 500,   // the longest an answer waits by itself
  _applyLiveMeta(f) { this.facts.push(f); this.log.push('facts'); }, _onMeta(op) { this.log.push(op.subtype); if (op.subtype === 'turn_complete' && !op.blinked) this._blinkTurn(); }, _blinkTurn() { this.blinks++; }, applyStatus() { }, _onGoalUpdated() { },
  _onServerStreamLabel(said, kind) { Object.assign(this, { _typingSince: 1, _serverStreamLabel: said, _serverStreamKind: kind }); }, _hideTyping() { this._typingSince = 0; }, _reattach() { this.reattached++; },
  _onEditMessage(id, fields) { const m = this._messages.find((x) => x.id === id); if (m) Object.assign(m, fields); for (const met of [...(this._gapOut || [])]) met(id, fields); }, _onMoveMessage() { },
  ...Object.fromEntries(['_noteEndedForkOf', '_noteRecordKind', '_liveInitModel', '_startCollabTick', '_noteResidentMark'].map((k) => [k, () => { }])),
});
const windowAt = (Of, conv, { held = 150, line = 80, px = -25, over = {} } = {}) => {
  hub.asks.length = 0; hub.most = 0; selection.range = null; ears.clear(); clock.jobs = [];   // the window of the scene before asks nothing more
  const w = windowOf(Of, { ...HAND(), ...over }); w.v._container.contains = (n) => w.list.contains(n);
  w.v.loadHistory(slab(conv, 1, { messages: conv.slice(-held).map((m) => ({ ...m })) }).messages, conv.length, false, { normEpoch: 1 }); w.v._chatMinimap._turnMap = mapOf(conv);
  Object.assign(w.v, { _normEpoch: 1, _seqEpoch: 1, _lastSeq: 5, facts: [], log: [] });
  w.go(3000).stand(line, px); w.seen.said.length = 0; w.old = new Set(w.list.children);
  return w;
};
/** …who reads line 80 far down the pane, two hundred pixels from its edge: a sentence of the page's own, which no list holds, stands above it */
const farDown = (Of, over) => { const w = windowAt(Of, talk(200), { over }), row = w.list.insertBefore(new El('div', 200, 'chat-msg chat-msg-system'), w.card(80)); w.old.add(row); w.stand(80, 200); return w; };
const flush = () => new Promise((go) => setImmediate(go));   // every answer that is home is read before the time goes on
const pass = async (w, ms, step = 16) => { for (let t = 0; t < ms; t += step) { run(step); w.paint(); await flush(); } return w; };
const answerOf = (conv, epoch, more = {}) => ({ type: 'attached', sessionId: 'win', opSeq: 10, turnMap: mapOf(conv), ...slab(conv, epoch), ...more });
const attach = async (w, answer) => { w.v._normEpoch = answer.normEpoch; w.v._armViewReset(answer); return pass(w, 520); };   // the answer of a hub that began again, and the half second it always waited
const live = (w, seq, op) => w.v._onOp({ type: 'msg', sessionId: 'win', seq, ...op });
const stands = (w) => !!w.v._picture && w.list.children.every((el) => w.old.has(el));   // the old cards, each its very element
const LOADS = 'Loading messages…';

// ── §1 ──
console.log('§1 where the new list should have the card');
await leg('§1 seatOf', async () => {
  const { seatOf } = PICTURE, T = Date.UTC(2026, 11, 23), row = (startIdx, min, preview) => ({ startIdx, ts: min == null ? null : T + min * 60000, preview }), map = [row(4, 10, 'first of all, look at the harbour'), row(40, 60, 'and now the boats'), row(90, 200, 'go on')];
  const turn = (min, said, n) => ({ ts: min == null ? null : T + min * 60000, words: said, n }), of = (turns, pos = null, ts = null) => seatOf({ pos, turns }, map, ts == null ? 0 : T + ts * 60000);
  ok(of([turn(60, 'words that are cut', 150)]) === 190, 'the same turn by its time, and as many cards behind it as in the old list: step 150 of a turn stands 150 behind it');
  ok(of([turn(63, 'and now the boats of the harbour', 7)]) === 47 && of([turn(70, 'and now the boats of the harbour', 7)], 12) === 12, 'by its words where another machine\'s clock is three minutes off; ten minutes off it is another turn of the same words');
  ok(of([turn(61, 'something else', 3), turn(200, 'go on', -2)]) === 88, 'the nearest turn is not in the new list: the next one says it, two cards above it');
  ok(seatOf({ pos: 77, turns: [turn(60, 'and now the boats', 1)] }, [], T) === 77 && seatOf({ pos: 77, turns: [] }, undefined, T) === 77, 'a list that has no map (a View History\'s answer): the old position');
  ok(of([], 70, 100) === 55 && of([], 70, 199) === 55 && of([], 70, 205) === 105, 'no turn is known to both: a few cards behind the turn that was the newest at the card\'s time');
  ok(of([], 70, 5) === 3 && seatOf({ pos: 70, turns: [] }, [row(0, 10, 'x')], T) === null, 'older than every turn of the new list: right above its first one; older than all of it: nowhere');
});
await leg('§1 holds', async () => {
  const { holds } = PICTURE, P = await import(pathToFileURL(path.join(REPO, PLACE_JS)).href), was = talk(60), mark = P.markerOf(was)(30), of = (now) => holds(P.finderOf(now), mark, now.length);
  ok(of(was.slice(20, 50)) === 10, 'a list that holds the card: its index');
  ok(of(was.slice(20, 50).filter((m) => m.line !== 30)) === 10 && of(was.slice(31, 60)) === -1 && of(was.slice(0, 30)) === -1, 'its card alone is gone from the middle of a list: the one in its place; a list that begins right below it, or ends right above it: not held, for its place is on another page');
});

// ── §2 ──
console.log('§2 it waits');
// a long turn: the person's message at line 100, then two hundred steps; `thin`: the list the new hub makes of the file, sixty of the first hundred cards fewer
const STEPS = (n = 340) => talk(n, { odd: Object.fromEntries(Array.from({ length: 200 }, (_, k) => [101 + k, { role: 'assistant' }])) }), thin = (conv) => conv.filter((m) => m.line > 99 || m.line % 5 > 2);
const sceneOf = async (Of, grown = 340) => {   // `grown`: how long the conversation is by then
  const w = windowAt(Of, STEPS(), { line: 250 }), now = thin(STEPS(grown)), out = { was: w.at(250) }; await attach(w, answerOf(now, 2));
  Object.assign(out, { stands: stands(w), soon: w.at(250), ask: hub.asks[0]?.at ?? null, early: w.seen.said.join() }); await pass(w, 400); out.word = w.seen.said.join();
  if (hub.asks[0]) pageOf(hub.asks[0], now); const seen = []; for (let i = 0; i < 40; i++) { await pass(w, 16); seen.push(w.at(250)); }
  return Object.assign(out, { seen: [...new Set(seen)], swapped: !w.v._picture && !w.list.children.some((el) => w.old.has(el)), then: (await pass(w, 2500)).at(250), said: w.seen.said.join(), row: w.v._historyStatus, asks: hub.asks.length, w });
};
await leg('§2 two hundred steps in one turn', async () => {
  const good = await sceneOf(ChatView), brief = { ...good, w: 0 };
  ok(good.was === -25 && good.stands && good.soon === -25 && good.early === '', 'the hub began again, and its answer holds the newest fifty: the old cards stand, each its very element, and nothing is said in the first moment', brief);
  ok(good.ask === 170, 'the page is asked for around step 150 of its turn, counted in the NEW list, which is sixty cards shorter before it', brief);
  ok(good.word === LOADS && good.row === null, '«Loading messages…» after a third of a second, gone when the page is home', brief);
  ok(good.swapped && good.seen.join() === '-25' && near(good.then, -25) && good.said === LOADS && good.asks === 1 && good.w.v._windowStart === 170, 'the page is home: the new cards, the reader\'s own where it stood, in every picture between and two seconds later; one ask, and no word of a lost place', brief);
  const none = await sceneOf(await without('none', [['if (this._disposed || this._suspended || !list ||', 'if (true || this._disposed || this._suspended || !list ||'], ['      if (owed.sought || !owed.place.roads ||', '      if (true || owed.sought || !owed.place.roads ||']]));
  ok(none.then === null && none.said.includes(LOST) && none.ask === null, 'RED (the answer does not wait, commit 2a alone): the newest messages, and the sentence', { ...none, w: 0 });
  // the hub's list begins later than the page was asked for, and the answer says so: the window is laid there
  const late = async (Of) => { const w = windowAt(Of, STEPS(), { line: 250 }), now = thin(STEPS()); await attach(w, answerOf(now, 2)); await pass(w, 400); hub.asks[0].answer({ messages: now.slice(180, 220).map((m) => ({ ...m })), first: 180, total: now.length }); await pass(w, 640); return `${hub.asks[0].at} ${w.v._windowStart}-${w.v._windowEnd} ${near(w.at(250), -25)}`; };
  const begins = await late(ChatView), asked = await late(await without('pageasked', [['return { start: from, len:', 'return { start, len:']]));   // stale-pins: kept — the red copy's own text
  ok(begins === '170 180-220 true' && asked === '170 170-210 true', 'a page that begins ten cards later than asked: the window says where its cards stand; RED (by what was asked): every place ten cards off', { begins, asked });
  // the conversation went on by eighty cards: the answer's newest fifty have none of the old ones, which said above how far before them it stands; its turn says it
  const far = await sceneOf(ChatView, 420), pos = await sceneOf(await without('bypos', [['turn: seatOf(place.roads, P.answer.turnMap, place.mark.ts)', 'turn: place.roads.pos']]), 420);
  ok(far.ask === 170 && far.swapped && near(far.then, -25) && far.asks === 1 && far.said === LOADS, 'a list that has none of the old cards in its newest fifty: the page around step 150 of the turn all the same', { ...far, w: 0 });
  ok(pos.ask === 230 && pos.asks > 1, 'RED (its old position asked for): a page sixty cards farther on, which does not hold it, and one ask more', { ...pos, w: 0 });
});
const SEEK = {   // the by-line landing's own drawing, as far as it bears on the place
    _gapQueryBase: () => 'backend=claude&backendSessionId=conv', _foldedShort: () => false, _noWayToScroll: () => false, _sayNotChecked: () => null, _updatePosIndicator() { }, _standsAt: (el) => el,
    _renderGapMsg(m) { const el = new El('div', m.h, 'chat-msg chat-gap-msg'); el._rawMsg = m; el.dataset.gapId = m.id; el.dataset.line = String(m.srcLine); return el; }, _gapElForLine(line) { return this._messageList.children.find((el) => el.dataset.line === String(line)) || null; },
    _installSeekSentinel() { const el = new El('div', 20, 'chat-seek-sentinel'); this._messageList.insertBefore(el, this._messageList.children[0]); return el; },
};
const lined = (n) => talk(n).map((m) => ({ ...m, srcLine: m.line * 3 })), byLine = (w) => { const el = w.list.children.find((x) => x.dataset.gapId === 'win:u:rec-80'); return el ? Math.round(el.offsetTop - w.list.scrollTop) : null; };
await leg('§2 by the line of the file', async () => {
  const conv = lined(200), w = windowAt(ChatView, conv, { over: SEEK }); w.v._teleported = true;   // a page that was itself read by line: its cards have no place in the list
  await attach(w, answerOf(lined(205), 2, { turnMap: null })); const ask = hub.asks[0], asked = !!ask && ask.road === 'line' && /[?&]want=240(&|$)/.test(ask.url), stood = stands(w); live(w, 11, { op: 'create', message: { ...talk(206)[205] } });
  ask.answer({ messages: conv.slice(40, 120), fromLine: 120, toLine: 360, totalLines: 615 }); await pass(w, 100); const at = byLine(w); await pass(w, 2500);
  ok(stood && asked && at === -25 && near(byLine(w), -25) && w.v._teleported && !w.v._picture && w.v._newMsgCount === 1 && !w.seen.said.includes(LOST), 'a card with no place in either list, but with a line in the file: the page is read by that line, and the reader stands where they stood', { asked, came: w.v._newMsgCount, stood, at, said: w.seen.said, asks: hub.asks.map((a) => a.url) });
});
await leg('§2 by the line, though the map is of a file that is no more', async () => {
  // 主开发 r17893: the program went on under a new id, and the hub began again: the window is drawn anew from the new file's list, nobody pressed anything, and the map is still the old file's. The page is read to find a CARD: it is found
  // by its name in the file that stands, or not at all, so the ask carries no mark. RED: the map's old mark rides, the hub refuses the page, and the reader is taken to the newest messages
  const wentOn = async (Of) => {
    const conv = lined(200), w = windowAt(Of, conv, { over: SEEK }); Object.assign(w.v, { _teleported: true, _gapMinimapActive: true, _gapMapFile: 'the-old-file' });
    await attach(w, answerOf(lined(205), 2, { turnMap: null })); const ask = hub.asks[0], mark = ask ? new URL(ask.url, 'http://hub').searchParams.get('file') : undefined, stood = stands(w), at0 = byLine(w);
    if (ask) ask.answer(mark ? { refused: 'file-moved', file: 'the-new-file' } : { messages: conv.slice(40, 120), fromLine: 120, toLine: 360, totalLines: 615, file: 'the-new-file' });
    await pass(w, 2600); return { road: ask?.road, mark, stood, at0, at: byLine(w), lost: w.seen.said.includes(LOST), asks: hub.asks.length };
  };
  const g = await wentOn(ChatView), r = await wentOn(await seekWithout('mapmark', [['handed ?? (only || page ? null : this._gapMapFile);', 'handed ?? this._gapMapFile;']]));   // stale-pins: kept — the red copy's own text
  const laid = await wentOn(await seekWithout('mapmarklaid', [['handed ?? (only || page ? null : this._gapMapFile);', 'handed ?? (only ? null : this._gapMapFile);']]));   // stale-pins: kept — the red copy's own text
  ok(g.road === 'line' && g.mark === null && g.stood && near(g.at, -25) && !g.lost && g.asks === 1, 'the program went on under a new id and the hub began again: the reader stands where they stood, by one page asked for with no mark', g);
  ok(r.mark === 'the-old-file' && !near(r.at ?? NaN, -25) && laid.mark === null && laid.lost && !near(laid.at ?? NaN, -25), 'RED, each alone: the map\'s old mark rides, and the page is refused; none rides, but the page is held against the map\'s as it is laid: their place is lost', { r, laid });
});
await leg('§2 a list that begins at a floor', async () => {
  // the hub let the oldest cards of the new list go (chat-floor.js): what is asked by place is asked from there on, and a card before that by its line
  const floorAt = (at) => ({ historyFloor: { at, line: at * 3, file: null, epoch: 2 } }), asksUnder = async (Of, at) => { const w = windowAt(Of, lined(200), { over: SEEK }); await attach(w, answerOf(lined(205), 2, floorAt(at))); return hub.asks.map((a) => `${a.road} ${a.road === 'place' ? a.at : new URL(a.url, 'http://hub').searchParams.get('want')}`).join(); };
  const past = await asksUnder(ChatView, 65), before = await asksUnder(ChatView, 120), red = await without('nofloor', [['return (P.drawn ? this._historyFloor : P.answer?.historyFloor)?.at || 0;', 'return 0;']]), reds = [await asksUnder(red, 65), await asksUnder(red, 120)];
  ok(past === 'place 65' && before === 'line 240', 'their card stands fifteen places past the floor: the page is asked for from the floor on, not twenty places above the card; it stands before the floor: by its line in the file, and by no place', { past, before });
  ok(J(reds) === J(['place 60', 'place 60']), 'RED (the floor not looked at): places that the list let go of', reds);
  const whose = (Of, drawn) => Of.prototype._pictureFloor.call({ _historyFloor: { at: 7 } }, { drawn, answer: floorAt(9) }); ok(whose(ChatView, false) === 9 && whose(ChatView, true) === 7, 'the floor of the answer that waits; once that is drawn, the window\'s own, which may have risen since', [whose(ChatView, false), whose(ChatView, true)]);
  // the window knew a floor, and the hub began again with the whole list: a page that says nothing of a floor is a page of the list that comes
  const began2 = async (Of) => { let anew = 0; const w = windowAt(Of, talk(200), { over: { _reloadHistory() { anew++; } } }); w.v._historyFloor = { at: 20, line: 20, file: null, epoch: 1 }; await attach(w, answerOf(talk(205), 2)); pageOf(hub.asks[0], talk(205)); await pass(w, 200); return [hub.asks.length, w.at(80), anew]; };
  const whole = await began2(ChatView), other = await began2(await without('ownlist', [['quietRefusal: true, otherList: this._picture.answer?.inList || true, signal }', 'quietRefusal: true, signal }']]));
  ok(J(whole) === '[1,-25,0]' && other[2] === 1, 'a page of the list that comes, which begins at no floor, is no answer of another list; RED: the window is read anew once more', { whole, other });
  // room for what is missing above a short page is made only where a page up can come
  const more = (start, at) => ChatView.prototype._moreOn.call({ _teleported: false, _windowStart: start, _historyFloor: at ? { at } : null, _floorAt: ChatView.prototype._floorAt }, true);
  ok(!more(64, 64) && more(65, 64) && more(64, null) && !more(0, null), 'a window that begins where the list does has no page by place above it', [more(64, 64), more(65, 64), more(64, null), more(0, null)]);
});
await leg('§2 a View History, and who waits for nothing', async () => {
  const conv = talk(200), w = windowAt(ChatView, conv, { over: { _readOnly: true } }); w.v._reopenForce = true; w.v._reloadViewSlab({ messages: slab(conv, null).messages, totalCount: 200 }); const stood = stands(w), told = w.v.facts.length, its = hub.asks[0], ask = its?.at; if (its) pageOf(its, conv); await pass(w, 100);
  const nowhere = windowAt(await without('viewpos', [['  if (!rows.length) return roads.pos;', '  if (!rows.length) return null;']]), conv, { over: { _readOnly: true } }); nowhere.v._chatMinimap._turnMap = null; nowhere.v._reopenForce = true; nowhere.v._reloadViewSlab({ messages: slab(conv, null).messages, totalCount: 200 }); ok(hub.asks.length === 0 && nowhere.at(80) === null, 'RED (no turn, no place): a View History asks for nothing, and its reader stands at the end');
  ok(stood && ask === 60 && told === 0 && w.at(80) === -25 && !w.v._picture, 'a View History read anew waits the same way: its page is asked for by the old position, for its answer has no map', { stood, ask, told, at: w.at(80), picture: !!w.v._picture });
  const quietly = async (prepare, line = 80) => { const x = windowAt(ChatView, conv, { line }); prepare(x); await attach(x, answerOf(talk(203), 2)); return { asks: hub.asks.length, waits: !!x.v._picture }; };
  const got = { held: await quietly(() => { }, 170), end: await quietly((x) => x.wheel(1e9)), hidden: await quietly((x) => x.hide()), press: await quietly((x) => { x.v._endAsked = Date.now(); }) };
  ok(Object.values(got).every((x) => x.asks === 0 && !x.waits), 'nothing waits and nothing is asked: the answer holds their card; they follow the end; the window is hidden; they had pressed for the end', got);
  const bad = await quiet(async () => { const x = windowAt(ChatView, conv, { over: { _pictureLook() { throw new Error('a fault of the suite'); } } }); await attach(x, answerOf(talk(203), 2)); return x; });
  ok(!bad.v._picture && !bad.list.children.some((el) => bad.old.has(el)) && bad.v._total === 203, 'a fault in the picture costs the place, never the history: the answer is laid at once', { total: bad.v._total });
});
await leg('§2 a history of another file', async () => {
  // B-1309 step A: the copy a View History was drawn from is another file now, or its cards were drawn by the agent of its machine: the hub's list has places, but no line of theirs
  const conv = lined(200), scene = async (Of, over, { tele = false, hidden = false, twice = false } = {}) => {   // `tele`: a page read by line, whose cards have a line and no place; `hidden`: drawn anew twice while nobody sees it, first from the same file; `twice`: a second answer comes while the first waits, and no page has the card
    const w = windowAt(Of, conv, { over: { ...SEEK, _readOnly: true } }), forget = w.v._forgetCopy, gen = w.v._residentGen || 0; let gone = 0; w.v._forgetCopy = function () { gone++; return forget.call(this); };
    const answered = () => { w.v._reopenForce = true; w.v._reloadViewSlab({ messages: slab(conv, null).messages, totalCount: 200 }); if (over._copyStands === null) w.v._copyStands = true; };   // …the answer's own word of its copy, noted right behind it (chat-view _noteCopyStands)
    if (tele) { w.v._teleported = true; w.v._chatMinimap._turnMap = []; } if (hidden) { w.hide(); w.v._reopenForce = true; w.v._reloadViewSlab({ messages: slab(conv, null).messages, totalCount: 200 }); }
    Object.assign(w.v, over); answered(); const out = { stands: stands(w), jumps: (w.v._residentGen || 0) - gen, early: gone };
    if (hidden) { w.show(); await pass(w, 48); } if (twice) answered();
    for (let k = 0; k < 6; k++) { for (const a of hub.asks.filter((x) => x.open && x.road === 'place')) if (twice) a.answer({ messages: [], total: 200 }); else pageOf(a, conv); await pass(w, 32); }
    return { ...out, roads: hub.asks.map((a) => a.road).join(), agent: hub.asks.some((a) => /[?&]by=agent(&|$)/.test(a.url)), at: tele ? null : w.at(80), gone, owed: w.v._copyMoved === true, still: w.v._linesElsewhere(), said: w.seen.said.join() };
  };
  const MOVED = { _copyStands: null }, AGENT = { _ofAgent: true }, moved = await scene(ChatView, MOVED), agent = await scene(ChatView, AGENT);
  ok([moved, agent].every((x) => x.stands && x.roads === 'place' && !x.agent && x.jumps === 1 && x.early === 0 && x.at === -25 && !x.still), 'it waits as any: the page is asked of the hub by its place in the new list, a jump still out counts for nothing, and the reader stands where they stood', { moved, agent });
  ok(moved.gone === 1 && !moved.owed && agent.gone === 0, 'the old file\'s start and map go when the new cards are laid, not before, though the answer\'s own word is noted meanwhile; the agent\'s cards leave as at any redraw', { moved, agent });
  const seen = await scene(ChatView, MOVED, { tele: true }), drawn = await scene(ChatView, AGENT, { tele: true }), unseen = await scene(ChatView, MOVED, { tele: true, hidden: true }), again = await scene(ChatView, AGENT, { twice: true }), lost = [seen, drawn, unseen, again];
  ok(lost.every((x) => !x.roads.includes('line') && x.said.includes(LOST)) && again.stands && again.roads.includes('place'), 'a card that has a line alone, drawn anew once or twice, seen or not: a line of the old file is no place in this one, so it is asked for by none, and the one sentence says it', { seen, drawn, unseen, again });
  const lineRed = await without('otherline', [['const line = this._linesElsewhere() ? null : m.srcLine ??', 'const line = m.srcLine ??']]), red = [await scene(lineRed, MOVED, { tele: true }), await scene(lineRed, AGENT, { tele: true }), await scene(await placeWithout('owedline', [['if (roads && this._linesElsewhere?.()) roads.line = null;', '']]), MOVED, { tele: true, hidden: true }), await scene(await without('agentline', [[" this._linesOf = 'agent'; }", ' }']]), AGENT, { twice: true })];
  ok(red.every((x) => x.roads.split(',').includes('line')), 'RED, each alone (its line taken; the line of a place owed since the redraw before; whose lines they are, forgotten while the answer waited): that line asked for in the new file', red);
  const agentRed = await scene(await without('ofagent', [["      if (this._ofAgent) { this._ofAgent = false; this._linesOf = 'agent'; }", "      if (this._ofAgent) this._linesOf = 'agent';"]]), AGENT), keptRed = await scene(await viewWithout('movedlost', [['    if (moved) this._copyMoved = true;   // till the old slab goes', '    // till the old slab goes']]), MOVED);
  ok(agentRed.agent && keptRed.gone === 0, 'RED (still asked of the agent), RED (how the answer found it, forgotten while it waited): a page of the agent\'s list; the old file\'s map stays over the new cards', { agentRed, keptRed });
});

await leg('§2 the copy moved again, a live window, a session that ended', async () => {
  const conv = lined(200), at0 = -25, view = { ...SEEK, _readOnly: true, _reaskEvent() { }, _askOwedNow() { } }, answered = (w) => { w.v._reopenForce = true; w.v._reloadViewSlab({ messages: slab(conv, null).messages, totalCount: 200 }); w.v._copyStands = true; };
  const home = async (w) => { for (const a of hub.asks.filter((x) => x.open && x.road === 'place')) pageOf(a, conv); await pass(w, 100); return { at: w.at(80), roads: hub.asks.map((a) => a.road).join(), lost: w.seen.said.includes(LOST), owed: !!w.v._owedPlace, pending: !!w.v._resetPending || !!w.v._resetQueue }; };
  const well = (x, n) => near(x.at, at0) && x.roads === Array(n).fill('place').join() && !x.lost && !x.owed && !x.pending;
  // the hub's second word comes while the first answer waits, or while the window that was drawn from it is hidden (chat-view _onCopyMoved)
  const waits = async (Of) => { const w = windowAt(Of, conv, { over: view }); answered(w); w.v._onCopyMoved(); await pass(w, 32); const out = { cut: hub.asks[0].cut, stood: !w.v._picture && w.list.children.every((el) => w.old.has(el)) }; answered(w); return { ...out, ...await home(w) }; };
  const hid = async (Of) => { const w = windowAt(Of, conv, { over: view }); w.hide(); answered(w); w.v._onCopyMoved(); w.show(); await pass(w, 48); const early = hub.asks.length; answered(w); return { early, ...await home(w) }; };
  const first = await waits(ChatView), firstRed = await waits(await without('unheard', [['_pictureVoid() { const P = this._picture;', '_pictureVoid() { const P = null;']])), show = await hid(ChatView), showRed = await hid(await placeWithout('askedearly', [[' || this._copyMoved === true || !!this._resetPending;', ' || !!this._resetPending;']]));
  ok(first.cut && first.stood && well(first, 2) && show.early === 0 && well(show, 1), 'the hub says again that the copy moved: the answer that waits is older than that word, so nothing of it is laid and its ask is called off; hidden, nothing is asked at the show; and the next answer puts the reader back', { first, show });
  ok(!firstRed.cut && !firstRed.stood && showRed.early === 1, 'RED, each alone: a page of the newer file is asked for the older answer', { firstRed, showRed });
  // a live window: the hub let its history go for its copy moved (that word has no epoch; a release has), or a machine's agent drew it
  const alive = async (Of, before) => { const w = windowAt(Of, conv, { over: SEEK }); w.v._teleported = true; w.v._chatMinimap._turnMap = []; before(w.v); await attach(w, answerOf(lined(205), 2, { turnMap: null })); await pass(w, 50); return hub.asks.map((a) => a.road).join(); }, letGo = (v) => v._onHistoryLetGo({});
  const live = { copy: await alive(ChatView, letGo), agent: await alive(ChatView, (v) => { v._ofAgent = true; }), release: await alive(ChatView, (v) => v._onHistoryLetGo({ epoch: 9 })) }, liveRed = await alive(await viewWithout('letgo', [["if (!msg || msg.epoch == null) this._linesOf = 'copy';", '']]), letGo);
  ok(live.copy === '' && live.agent === '' && live.release === 'line' && liveRed === 'line', 'a live window whose copy moved, or whose cards are an agent\'s, asks for no line of theirs; one that was only released does; RED (the word unheard): it is asked for', { live, liveRed });
  // the session ends while its own answer waits, and the history's comes: that one is newer, and nothing of the first is owed any more
  const ends = async (Of, word) => { const w = windowAt(Of, conv, { over: { ...view, _readOnly: false } }); await attach(w, answerOf(lined(205), 2)); const stood = stands(w); w.v._readOnly = true; if (word) w.v._onCopyMoved(); await pass(w, 32); answered(w); return { stood, ...await home(w) }; };
  const over = await ends(ChatView, false), told = await ends(ChatView, true), overRed = await ends(await viewWithout('stillpending', [['    if (this._resetPending) { clearTimeout(this._resetTimer);', '    if (false) { clearTimeout(this._resetTimer);']]), false);
  ok([over, told].every((x) => x.stood && well(x, 2)) && overRed.pending && overRed.owed, 'the session ended while its answer waited: the history\'s own takes its place, and the reader stands where they stood; RED: the first is waited for as long as the window lives', { over, told, overRed });
  // a fork from an agent's card says whose it is as long as the card stands
  const forks = async (Of) => { const said = [], w = windowAt(Of, conv, { over: { ...SEEK, app: { forkFromMessage: (o) => said.push(o.byAgent) } } }), fork = () => w.v._forkFromMessage('rec-80', w.v._messages.at(-1)); w.v._ofAgent = true; await attach(w, answerOf(lined(205), 2)); const stood = stands(w); fork(); w.v._layPicture('door'); fork(); return { stood, said }; };
  const fork = await forks(ChatView), forkRed = await forks(await viewWithout('forkmute', [[" || this._linesOf === 'agent' || undefined,", ' || undefined,']]));
  ok(fork.stood && fork.said.join() === 'true,' && forkRed.said.join() === ',', 'a fork from an agent\'s card says whose it is while the answer waits, and no more once the hub\'s cards stand; RED: it does not', { fork, forkRed });
});
await leg('§2 a paired machine\'s copy landed anew', async () => {
  // B-1309 step A3: an answer says when the copy was read (its mark). Another mark than the cards were drawn under is another list, and no line of theirs is a place in it; every ask carries the newest, and is refused once a newer file landed
  const conv = lined(200), of = (Of, more) => windowAt(Of, conv, { over: { ...SEEK, _gapQueryBase: () => 'backend=claude&backendSessionId=conv&host=far', _residentMark: '41', _getSessionIds: () => ({ backend: 'claude', backendSessionId: 'conv', cwd: '/w', host: 'far' }), _noteResidentMark(msg) { return Of.prototype._noteResidentMark.call(this, msg); }, ...more } });
  const comes = async (w, mark, epoch) => { const answer = answerOf(lined(205), epoch, { residentMark: mark, ...(w.v._teleported ? { turnMap: null } : {}) }); w.v._noteResidentMark(answer); w.v._residentMovedFor = null; await attach(w, answer); }, told = () => hub.asks.map((a) => `${a.road} ${new URL(a.url, 'http://hub').searchParams.get('rs')}`).join();   // …as the window's own ear does ahead of the cards (chat-view)
  const byLines = async (Of, mark) => { const w = of(Of); w.v._teleported = true; w.v._chatMinimap._turnMap = []; await comes(w, mark, 2); return w; };
  await byLines(ChatView, '42'); const other = told(); await byLines(ChatView, '41'); const same = told(); await byLines(await without('othermark', [['this._listOther === true || ', '']]), '42'); const otherRed = told();
  ok(other === '' && same === 'line 41' && otherRed === 'line 42', 'a card that has a line alone: under another mark it is asked for by none, under the same one by that line; RED: the old file\'s line asked for in the new one', { other, same, otherRed });
  const refused = async (Of, lines) => { const w = lines ? await byLines(Of, '41') : of(Of); if (!lines) await comes(w, '42', 2); hub.asks[0].answer({ refused: 'resident-moved' }); await pass(w, 1500); const out = { asks: told(), stood: stands(w), again: w.v.reattached }; if (lines) return out; await comes(w, '43', 3); pageOf(hub.asks.at(-1), lined(205)); await pass(w, 100); return { ...out, then: told(), at: w.at(80), lost: w.seen.said.includes(LOST) }; };
  const place = await refused(ChatView, false), line = await refused(ChatView, true), placeRed = await refused(await without('asksagain', [[' || (P.live && this._residentMovedFor)) {', ') {']]), false), lineRed = await refused(await without('linemute', [["(miss.away || miss.code === 'resident-moved')", '(miss.away)']]), true);
  ok(place.asks === 'place 42' && place.stood && place.again === 1 && place.then === 'place 42,place 43' && near(place.at, -25) && !place.lost && line.asks === 'line 41' && line.stood && line.again === 1, 'the page is refused, for a newer file landed: the window attaches again, once, the old cards stand till that answer, nothing more is asked for the old one, and the reader stands where they stood', { place, line });
  ok(placeRed.asks !== 'place 42' && !lineRed.stood, 'RED, each alone: asked again under the mark that was refused; the older answer laid, and the reader at its end', { placeRed, lineRed });
  // a View History: its new cards are of the list its mark is of
  const saved = async (Of) => { const w = of(Of, { _readOnly: true }); w.v._reopenForce = true; w.v._reloadViewSlab({ messages: slab(conv, null).messages, totalCount: 200, residentMark: '42', sessionId: 'win' }); const waits = w.v._linesElsewhere(); pageOf(hub.asks[0], conv); await pass(w, 100); return { waits, then: w.v._linesElsewhere(), at: w.at(80) }; };
  const view = await saved(ChatView), viewRed = await saved(await viewWithout('otherstays', [['    this._listOther = false;\n    if (moved) {', '    if (moved) {']]));
  ok(view.waits && !view.then && near(view.at, -25) && viewRed.then, 'a saved history: no line of the old cards while they stand, and those of the new ones are lines again; RED: never again', { view, viewRed });
});
await leg('§2 a press on the map of another file', async () => {
  // both callbacks are chat-view's own, read out of its text; `went`: what each asks for behind the door
  const conv = lined(200), src = read(VIEW_JS), own = (head) => { const a = src.indexOf(head); return new Function(`return ${src.slice(a, src.indexOf('\n', a)).replace(/(,|\);)$/, '')};`); }, byNumber = own('(idx, turn) => { const of = this._gapMapFile'), byLine = own('(ts, line, turn) => { const at = this._mapLine'), ts = (line) => conv[line].ts;
  const press = async (Of, facts, { waits = true } = {}) => { const got = []; for (const act of [(v) => byNumber.call(v)(151), (v) => byLine.call(v)(ts(150), 450)]) { const w = windowAt(Of, conv, { over: { ...SEEK, _readOnly: true, _jumpToFileTime(...a) { got.push(`time ${(a[0] - ts(0)) / 60000} ${a[1]}`); }, jumpToIndex(at) { got.push(`place ${at}`); } } }); Object.assign(w.v, facts); if (waits) { w.v._reopenForce = true; w.v._reloadViewSlab({ messages: slab(conv, null).messages, totalCount: 200 }); w.v._copyStands = true; } act(w.v); got.push(!w.v._picture); } return got.join(); };
  const MOVED = { _copyStands: null }, moved = await press(ChatView, MOVED), same = await press(ChatView, {}), rest = await press(ChatView, { _ofAgent: true }, { waits: false }), red = [await press(await without('mapline', [['return this._picture && !this._picture.drawn && this._linesElsewhere() ? null : line;', 'return line;']]), MOVED), await press(await without('maptime', [['if (byTime) return { ts: r.ts };', '']]), MOVED)];
  ok(moved === 'time 150 null,true,time 150 null,true' && same === 'place 151,true,time 150 450,true' && rest === 'place 151,true,time 150 450,true', 'the old cards are of another file: a row of their map has no number and no line in the new one, so the turn is looked for by its time; of the same file, or with no answer waiting, it goes as it stands', { moved, same, rest });
  ok(red[0] === 'time 150 null,true,time 150 450,true' && red[1] === 'place 151,true,time 150 null,true', 'RED, each alone: the old line, the old number, taken in the new file', red);
});

// ── §3 ──
console.log('§3 what is outside the list');
/** EVERY ACT A PERSON CAN REACH WHILE THE OLD CARDS STAND (r16940 (c)). 'door': it goes somewhere in the conversation, so the new list is let in FIRST. Any other word says what the act
 *  names, a request, a record or the card's own words: never a position, so it works on the old card as on any. The product keeps the two stamped acts that are no door */
const ACTS = {
  // by the word the act is stamped with (chat-view _noteUserNav, _noteTailPress), or asked under (_letSlabIn)
  via: {
    jumpToIndex: 'door', jumpToBottom: 'door', jumpToAsk: 'door', jumpToFileTime: 'door', jumpToFileMatch: 'door', teleportRetry: 'door', minimap: 'door', 'minimap-time': 'door', search: 'door', 'search-reveal': 'door', needsLand: 'door', send: 'door', scrollBtn: 'door',
    needsOpen: 'a question, by its item', runBar: 'a run of the cards on the screen: it scrolls them',
  },
  // by the class of the button on a card
  button: {
    'chat-rewind-btn': 'a record: the hub looks for it in its own list, and says what it would take back', 'chat-fork-btn': 'a record', 'chat-agent-view-btn': 'a sub-agent', 'chat-workflow-view-btn': 'a run of a workflow', 'chat-browser-trace-btn': 'a call', 'chat-hook-edit': 'a file',
    'chat-perm-btn': 'a request', 'chat-ask-option': 'a request', 'chat-ask-nav-btn': 'a request', 'chat-ask-submit': 'a request', 'chat-resume-update': 'a request', 'chat-queue-chip': 'a message that waits', 'chat-undelivered-act': 'a message that was not delivered',
    'chat-refused-btn': 'the program', 'chat-ctx-compact-btn': 'the program', 'chat-reset-credit-btn': 'an account', 'mounts-btn': 'a session of the browser', 'chat-artifact-more': 'a file',
    'chat-open-editor-btn': 'its own words', 'chat-diagram-v': 'its own words', 'chat-msg-more': 'its own words', 'chat-lang-btn': 'its own words', 'chat-wrap-toggle': 'its own words', 'chat-thinking-copy': 'its own words', 'chat-peer-fold-arrow': 'its own words',
    'ut-act': 'an item: what is pressed or sent goes by its id', 'ut-opt': 'an item', 'ut-go': 'a session', 'ut-art': 'a file', 'ut-action-reset': 'an account',   // a For-you card's own (user-todos-row.js)
    'cad-look': 'an item', 'cad-all': 'an item', 'cad-jump': 'an item: its landing is a door (needsLand)', 'cn-line': 'an item',
  },
  // by its words in the menu of a long press (chat-view _showMsgMenu)
  menu: { 'Copy text': 'its own words', 'Open in editor': 'its own words', 'Fork from here': 'a record', 'Rewind to here': 'a record', 'Message details': 'its own words' },
};

const card = (line) => ({ ...talk(line + 1)[line] }), LATER = 205, NEXT = () => talk(LATER);
const outside = async (Of) => {
  const w = windowAt(Of, talk(200)); await attach(w, answerOf(talk(203), 2, { pendingAsks: [{ id: 'q-1' }], queue: ['a message that waits'], isStreaming: true, streamingLabel: 'reading' }));
  const first = w.v.log.join(), label = w.v._typingSince ? w.v._serverStreamLabel : null;
  live(w, 11, { op: 'meta', subtype: 'pending-asks' }); live(w, 12, { op: 'meta', subtype: 'queue' }); live(w, 13, { op: 'create', message: card(203) }); live(w, 14, { op: 'meta', subtype: 'turn_complete' }); live(w, 15, { op: 'meta', subtype: 'init' });
  const during = { log: w.v.log.join(), blinks: w.v.blinks, cards: stands(w), typing: !!w.v._typingSince }; pageOf(hub.asks[0], talk(203)); await pass(w, 100);
  return { first, label, during, after: w.v.log.join(), blinks: w.v.blinks, again: Object.keys(w.v.facts[1] || {}).filter((k) => PICTURE.LIVE_KEYS.includes(k)).join(), had: Object.keys(w.v.facts[0] || {}).includes('pendingAsks'), seq: w.v._lastSeq, typing: !!w.v._typingSince, at: w.at(80) };
};
await leg('§3 at once, and once', async () => {
  const good = await outside(ChatView);
  ok(good.first === 'facts' && good.had && good.label === 'reading', 'the answer\'s questions, queue, status and running line are laid at once, while its cards wait', good);
  ok(good.during.log === 'facts,pending-asks,queue' && good.during.blinks === 1 && good.during.cards && !good.during.typing, 'a question and a queue that come meanwhile are laid the moment they come, and a turn that ends says so on the taskbar, and its running line goes; the rest is held', good);
  ok(good.after === 'facts,pending-asks,queue,facts,turn_complete,init' && good.blinks === 1 && good.again === '' && good.seq === 15 && !good.typing && good.at === -25, 'at the swap none of them is laid a second time, neither the older facts of the answer over them; the line of the turn that ended stays away; the window has every operation', good);
  const line = await outside(await without('lineleft', [['else { this._hideTyping(); this._blinkTurn(); }', 'else this._blinkTurn();']]));
  const late = await outside(await without('late', [['const outside = OUTSIDE.includes(op.subtype);', 'const outside = false;']])), twice = await outside(await without('twice', [['      return outside ? { op: \'seen\', seq: op.seq } : { ...op, blinked: true };\n', '      return op;\n']])), stale = await outside(await without('stale', [["for (const k of [...LIVE_KEYS, 'leftBehind']) delete kept[k];", '']]));
  ok(late.during.log === 'facts' && line.typing && twice.after.split('pending-asks').length === 3 && twice.blinks === 2 && stale.again !== '', 'RED (held with the cards; run again at the swap; the kept answer whole; the line of a turn that ended left standing): a question that shows seconds late; twice; the older list over the newer one; «reading» over a turn that is over', { late: late.during, twice: twice.after, stale: stale.again, line: line.typing });
});
await leg('§3 whatever is of no card', async () => {
  // each subtype that _onMeta answers: laid when it comes, or held with the cards, for one reason that is named
  const src = read(VIEW_JS), from = src.indexOf('\n  _onMeta(op) {'), body = src.slice(from, src.indexOf('\n  }\n', from)), known = [...new Set([...body.matchAll(/op\.subtype === '([\w-]+)'/g)].map((m) => m[1]))], HELD = { rewound: 'marks cards', 'rewind-answer': 'marks cards', 'rewind-off': 'their buttons', 'undelivered-acts': 'their buttons', 'compacted-away': 'their buttons', 'slash-commands': 'a card of the list names them too', todos: 'read beside the newest cards', goal_status: 'writes its line in the list', turn_complete: 'says so at once, and closes the turn among the cards' };
  const none = known.filter((k) => !PICTURE.OUTSIDE.includes(k) && !(k in HELD)), both = PICTURE.OUTSIDE.filter((k) => k in HELD || !known.includes(k)), gone = Object.keys(HELD).filter((k) => !known.includes(k));
  ok(known.length > 15 && !none.length && !both.length && !gone.length && /if \(!op\.blinked\) this\._blinkTurn\(\);/.test(body), 'every word the page hears beside its cards has its row: laid the moment it comes, or held, and why; and a turn that said so on the taskbar at once says it no second time', { none, both, gone });
  const picks = async (Of) => { const left = [], w = windowAt(Of, talk(200), { over: { _sayLeftBehind(d) { left.push(d.at); } } }); await attach(w, answerOf(NEXT(), 2, { leftBehind: [{ at: 7 }] })); const soon = left.join(); live(w, 11, { op: 'meta', subtype: 'model-answer', data: { ok: true } }); live(w, 12, { op: 'meta', subtype: 'effort' }); const log = w.v.log.join(); pageOf(hub.asks[0], NEXT()); await pass(w, 100); return { soon, log, after: w.v.log.join(), left: left.join() }; };
  const good = await picks(ChatView), red = await picks(await without('pickheld', [[" 'model-answer',", ''], [" 'effort',", '']]));
  ok(good.soon === '7' && good.left === '7' && good.log === 'facts,model-answer,effort' && good.after === 'facts,model-answer,effort,facts' && red.log === 'facts', 'a picked model and an effort are answered while the old cards stand, what a stopped agent left running is named, each once; RED (held with the cards): the pick stands unanswered till the swap', { good, red });
});
await leg('§3 the model the bar names', async () => {
  // a turn begins elsewhere and names the model it runs on; the person picks another one, or the hub's facts correct it, behind it
  const names = async (Of) => {
    let bar = 'none'; const w = windowAt(Of, talk(200), { over: { _statusBar: { setModel(m) { bar = m; }, setGoalStatus() { } }, _liveInitModel: ChatView.prototype._liveInitModel, _onMeta(op) { if (op.subtype === 'model-facts') bar = op.model; } } }); await attach(w, answerOf(NEXT(), 2));
    const begins = { op: 'create', message: { ...card(205), role: 'system', content: [{ type: 'text', text: 'begun', initData: { model: 'a-1' } }] } }, said = []; live(w, 11, begins); said.push(bar); live(w, 12, { op: 'meta', subtype: 'model-facts', model: 'b-2' }); said.push(bar); live(w, 11, begins); said.push(bar);   // (a link that was cut tells it once more)
    const waits = stands(w); pageOf(hub.asks[0], NEXT()); await pass(w, 100); return { waits, laid: !w.v._picture, said: [...said, bar].join(), came: w.v._total };
  };
  const good = await names(ChatView), red = await names(await without('modelheld', [["if (op.op === 'create' && op.message?.content?.[0]?.initData?.model) {", 'if (false) {']]));
  ok(good.waits && good.laid && good.said === 'a-1,b-2,b-2,b-2' && good.came === 206 && red.said === 'none,b-2,b-2,a-1', 'the turn\'s model is said when it comes, and the word behind it stands, at the swap too; RED (said with its card): the bar falls back to the model that was corrected', { good, red });
});
await leg('§3 the queue is newer than the cards', async () => {
  // the answer's own card of a message says «Queued»; the queue's word that it was taken comes while that card waits
  const conv = () => talk(LATER, { odd: { 204: { role: 'user', queueState: 'queued', webuiMsgId: 'm-9' } } }), chips = async (Of, items, more = {}) => { const w = windowAt(Of, talk(200), { over: { _onMeta(op) { if (op.subtype === 'queue') this._queue = op.items; } } }); w.v._queue = [{ msgId: 'm-9' }]; await attach(w, answerOf(conv(), 2, { queue: [{ msgId: 'm-9' }], ...more })); if (items) live(w, 11, { op: 'meta', subtype: 'queue', items }); w.v._noteUserNav('jumpToBottom'); return w.v._messages.at(-1).queueState; };
  const taken = await chips(ChatView, []), waits = await chips(ChatView, [{ msgId: 'm-9' }]), guess = await chips(ChatView, null, { queue: [], queueKnown: false }), red = await chips(await without('chipstays', [['if (P.rows) {', 'if (false) {']]), []);
  ok(taken === null && waits === 'queued' && guess === 'queued' && red === 'queued', 'a message the queue let go of meanwhile is not drawn as «Queued»; one that waits is, and so is any while the hub only guesses at its queue; RED: it says «Queued» till the next word of the queue', { taken, waits, guess, red });
});
await leg('§3 a newer answer is about to begin', async () => {
  const order = async (Of) => { const w = windowAt(Of, talk(200)); await attach(w, answerOf(talk(203), 2)); w.v._armViewReset(answerOf(talk(203), 2, { opSeq: 20 })); const from = w.v.log.length; live(w, 21, { op: 'meta', subtype: 'pending-asks' }); await pass(w, 520); return w.v.log.slice(from).join(); };
  const good = await order(ChatView), red = await order(await without('early', [['if (P.stale || (typeof op.seq === ', 'if ((typeof op.seq === ']]));
  ok(good === 'facts,pending-asks' && red === 'pending-asks,facts', 'a question that comes in the half second before the newer answer begins is laid behind that answer\'s facts; RED (at once): its older list is laid over the question', { good, red });
});
await leg('§3 the closed lists', async () => {
  const src = read(VIEW_JS), body = src.slice(src.indexOf('\n  _applyLiveMeta(meta) {'), src.indexOf('\n  }\n', src.indexOf('\n  _applyLiveMeta(meta) {'))), keys = [...new Set([...body.matchAll(/'(\w+)' in meta\b/g)].map((m) => m[1]))], position = ['opSeq', 'slab', 'normEpoch', '__rxTick'];
  const gone = keys.filter((k) => !PICTURE.LIVE_KEYS.includes(k) && !position.includes(k)), spare = PICTURE.LIVE_KEYS.filter((k) => !keys.includes(k) && !['chatStatus', 'goal', 'goalStatus', 'goalElapsed'].includes(k));
  ok(keys.length > 15 && gone.length === 0 && spare.length === 0, 'every fact _applyLiveMeta reads of an answer is a row of LIVE_KEYS, but the position in the list and the moment it came', { read: keys.length, gone, spare });
  const acts = ACTS, files = ['chat-renderers', 'artifact-card', 'browser-proposal-card', 'subagent-card', 'mermaid-render', 'chat-needs-card', 'user-todos-row'].map((f) => [f, read(`src/lib/${f}.js`)]), found = [];
  for (const [f, s] of files) {
    for (const m of s.matchAll(/<button\b[^>]*?class="([^"$]+)/g)) found.push([f, m[1]]);
    for (const m of s.matchAll(/(\w+) = document\.createElement\('button'\)/g)) { const c = new RegExp(`\\b${m[1]}\\.className = [\`']([^'\`$]+)`).exec(s.slice(m.index, m.index + 600)); if (c) found.push([f, c[1]]); else if (!/\bclassName = cls\b/.test(s.slice(m.index, m.index + 200))) found.push([f, `(no class, at ${m.index})`]); }
    for (const m of s.matchAll(/\bmkBtn\('([^']+)'/g)) found.push([f, m[1]]);
    if (/\btextBtn\(/.test(s)) found.push([f, 'mounts-btn']);   // channel-chrome.js btn, the house text button
  }
  const dock = /^af-/, open = found.filter(([, c]) => !c.split(/\s+/).some((x) => x in acts.button || dock.test(x)));   // af-…: the Artifacts window's own, on no card
  ok(found.length > 30 && open.length === 0, 'every button a card draws has its row: a door, or what it names (r16940 (c)); one added without a row is red here', { found: found.length, open });
  const shown = Object.keys(acts.button).filter((k) => !found.some(([, c]) => c.split(/\s+/).includes(k)));
  ok(shown.length === 0, '…and no row names a button that no card draws', shown);
  const at = src.indexOf('\n  _showMsgMenu(msg, x, y) {'), menu = [...src.slice(at, src.indexOf('\n  }\n', at)).matchAll(/label: t\('([^']+)'\)/g)].map((m) => m[1]);
  ok(menu.length === 5 && [...menu].sort().join() === Object.keys(acts.menu).sort().join(), 'the rows of a long press\'s menu, one by one', menu);
  const stamps = [...new Set(fs.readdirSync(path.join(REPO, 'src/lib')).filter((f) => /^chat-.*\.js$/.test(f) && f !== 'chat-picture.js').flatMap((f) => [...read(`src/lib/${f}`).matchAll(/(?:_noteUserNav|_noteTailPress|_letSlabIn|_onNav)(?:\?\.)?\('([\w-]+)'/g)].map((m) => m[1])))];
  ok(stamps.length > 10 && stamps.every((s) => s in acts.via), 'every act the view stamps, or lets the new list in for, has its row', stamps.filter((s) => !(s in acts.via)));
  const heads = [['the arrow', /this\._letSlabIn\?\.\('scrollBtn'\);/], ['a send', /this\._letSlabIn\?\.\('send'\);/], ['a question\'s card', /this\._letSlabIn\?\.\('jumpToAsk'\);/], ['the end', /async jumpToBottom\([^\n]*\n[^\n]*\n\s+this\._letSlabIn\?\.\('jumpToBottom'\);/]], bare = heads.filter(([, re]) => !re.test(src)).map(([n]) => n);
  ok(bare.length === 0 && /async jumpToFileMatch\(match\) \{\n\s+this\._letSlabIn\?\.\('jumpToFileMatch'\);/.test(read('src/lib/chat-view-seek.js')), 'the doors let the new list in before they look for anything: the arrow, a send, a question\'s card, the end, a hit of the search', bare);
  const misses = [/The record that filed it is not drawn in this chat'\), \{ type: 'info' \}\); view\._doorMissed\?\.\(\);/, /Couldn\\'t load that part of the conversation'\), \{ type: 'info' \}\); view\._doorMissed\?\.\(\);/].filter((re) => !re.test(read('src/lib/chat-needs-card.js'))).length;
  ok(misses === 0 && /if \(this\._show\(el\)\) \{ view\._leftBy = null; return true; \}/.test(read('src/lib/chat-needs-card.js')) && /this\._doorMissed\?\.\(\); if \(!said\) showToast\([^\n]*t\('Nothing to answer is on screen[^\n]*return false; \}/.test(src), 'the doors that can lead nowhere say so: a question that is settled, a record that is not drawn here, one whose page did not come', misses);
});

// ── §4 ──
console.log('§4 the asks');
const begun = async (Of = ChatView, o = {}, more = {}) => { const w = windowAt(Of, talk(200), o); await attach(w, answerOf(NEXT(), 2, more)); return w; };
await leg('§4 one at a time', async () => {
  const scrolls = async (Of) => { const w = await begun(Of); w.stand(130, -10); await flush(); const during = { asks: hub.asks.length, cards: stands(w) }; pageOf(hub.asks[0], NEXT()); await pass(w, 32); const second = hub.asks[1]?.at ?? null, still = stands(w); if (hub.asks[1]) pageOf(hub.asks[1], NEXT()); await pass(w, 100); return { during, second, still, at: w.at(130), most: hub.most, asks: hub.asks.length, picture: !!w.v._picture }; };
  const good = await scrolls(ChatView), red = await scrolls(await without('many', [['      if (P.out || P.ends || P.waits) return;   // ONE ask', '      if (P.ends) return;   // ONE ask']]));
  ok(good.during.asks === 1 && good.during.cards && good.second === 110 && good.still && good.at === -10 && good.most === 1 && good.asks === 2 && !good.picture, 'they scroll on among the old cards while a page is on its way: nothing more is asked till it is home, then the page of where they read NOW, and there they stand', good);
  ok(red.most > 1, 'RED (asked at each stop): two at a time', red);
  const w = await begun(), gone = w.v._picture; w.stand(170, -8); await flush();
  ok(!w.v._picture && gone && hub.asks.length === 1 && hub.asks[0].cut && w.at(170) === -8 && !w.old.has(w.card(170)) && !w.seen.said.includes(LOST), 'they scroll to a card the new list holds already: it is laid, they stand there, and the page on its way is called off', { at: w.at(170), cut: hub.asks[0].cut });
  const turns = async (Of) => { const x = await begun(Of), at = x.list.scrollTop, to = (px) => { x.v._notePositioning('wheel'); x.list.scrollTop = px; }; to(1e9); await pass(x, 170, 10); const cut = hub.asks[0].cut; to(at); await pass(x, 600, 10); return { cut, stands: stands(x), ask: hub.asks[1]?.at ?? null, at: x.at(80) }; };
  const back = await turns(ChatView), left = await turns(await without('endfor', [["place.id !== P.place.id || P.ends === 'end'", 'place.id !== P.place.id']]));
  ok(back.cut && back.stands && back.ask === 60 && back.at === -25 && !left.stands, 'they turn the wheel to the end of the old cards and in the same breath back to their card: they follow nothing, and their page is asked for again; RED (the end kept): the new list is laid over them', { back, left });
  const end = await begun(); end.wheel(1e9); await flush();
  ok(!end.v._picture && end.v._pinned && end.end() && !end.old.has(end.list.children[0]) && !end.seen.said.includes(LOST), 'they scroll down to the end of the old cards: they follow the conversation again, over the new ones', { pinned: end.v._pinned });
});
await leg('§4 eight seconds', async () => {
  const waits = async (Of) => { const w = await begun(Of); await pass(w, 7300, 50); const before = stands(w); await pass(w, 900); return { before, after: !!w.v._picture, lost: w.seen.said.includes(LOST), cut: hub.asks[0].cut, end: w.end(), pinned: w.v._pinned, row: w.v._historyStatus?.dataset.kind ?? null }; };
  const good = await waits(ChatView), red = await waits(await without('forever', [['const WAIT_MS = 8000;', 'const WAIT_MS = 800000;']]));
  ok(good.before && !good.after && good.lost && good.cut && good.end && good.pinned, 'no page within eight seconds: the newest messages and the one sentence, and the ask is called off', good);
  ok(red.after && !red.lost, 'RED (no bound): the old cards stand for good', red);
  const w = await begun(); await pass(w, 5000, 50); w.stand(130, -10); pageOf(hub.asks[0], NEXT()); await pass(w, 7000, 50); const still = stands(w); await pass(w, 1500, 50);
  ok(still && hub.asks.length === 2 && !w.v._picture && w.seen.said.includes(LOST), 'a new page had to be asked for where they scrolled to: the eight seconds are counted from that ask', { still, asks: hub.asks.length });
  const lost = await begun(); pageOf(hub.asks[0], NEXT().map((m) => ({ ...m, id: m.id.replace('rec-', 'other-'), content: [{ type: 'text', text: `other words, ${m.line}` }] }))); await pass(lost, 100); const next = hub.asks.length;
  ok(!lost.v._picture && lost.seen.said.includes(LOST) && next === 1, 'the page came without their card, and nothing says where else it could be: no second ask of the same page, the newest messages and the sentence', { asks: next, said: lost.seen.said });
});
await leg('§4 the list moved meanwhile', async () => {
  const moved = async (Of, op) => { const w = await begun(Of); live(w, 11, op); pageOf(hub.asks[0], NEXT()); await pass(w, 32); const again = hub.asks[1]?.at ?? null, still = !!w.v._picture; live(w, 12, op); if (hub.asks[1]) pageOf(hub.asks[1], NEXT()); await pass(w, 100); return { again, still, asks: hub.asks.length, at: w.at(80), picture: !!w.v._picture }; };
  const MOVE = { op: 'move', id: 'win:u:rec-90', before: 'win:u:rec-70' }, good = [await moved(ChatView, MOVE), await moved(ChatView, { op: 'create', before: 'win:u:rec-70', message: card(210) }), await moved(ChatView, { op: 'lines', rekeys: [['a', 'b']] })], plain = await moved(ChatView, { op: 'create', message: card(210) }), red = await moved(await without('once', [['      if (P.ends === \'page\' && !P.again && this._pageOutrun(P)) return;\n', '']]), MOVE);
  ok(good.every((x) => x.again === 60 && x.still && x.asks === 2 && x.at === -25 && !x.picture), 'a card moved, one laid before a message that waits, one that took its record\'s name, while the page was read: the page is asked for once more, and once only', good);
  ok(plain.asks === 1 && plain.at === -25 && red.asks === 1, 'a new message at the end moves nothing on the page: one ask; RED (never again): a page whose places are not the list\'s any more', { plain, red });
});
await leg('§4 the link cut and found', async () => {
  const cut = async (Of) => { const w = await begun(Of); live(w, 11, { op: 'create', message: card(205) }); w.v._disconnected = true; hub.asks[0].fail(); await pass(w, 20000, 100); return w; };
  const w = await cut(ChatView), apart = { stands: stands(w), asks: hub.asks.length, said: w.seen.said.includes(LOST) }; w.v._disconnected = false; w.v._normEpoch = 2; await attach(w, answerOf(talk(207), 2, { opSeq: 20 })); const asked = hub.asks[1]?.at ?? null, still = stands(w); pageOf(hub.asks[1], talk(207)); await pass(w, 100);
  ok(apart.stands && apart.asks === 1 && !apart.said, 'the link goes while the page is on its way: the old cards stand as long as it is gone, and nothing is asked of a hub that is not there', apart);
  ok(asked === 60 && still && w.at(80) === -25 && !w.v._picture && w.v._total === 207 && !w.seen.said.includes(LOST), 'it is back with a newer answer: that one waits in its place, the card is asked for again, and the reader stands where they stood; what was held for the older answer is in the newer one', { asked, at: w.at(80), total: w.v._total });
  const held = await cut(ChatView); held.v._disconnected = false; held.v._armViewReset({ type: 'attached', sessionId: 'win', slab: 'held', normEpoch: 2, replay: [{ type: 'msg', sessionId: 'win', seq: 11, op: 'create', message: card(205) }, { type: 'msg', sessionId: 'win', seq: 12, op: 'create', message: card(206) }] }); await flush(); const at = hub.asks[1]?.at ?? null; if (hub.asks[1]) pageOf(hub.asks[1], NEXT()); await pass(held, 100);
  ok(at === 60 && held.at(80) === -25 && held.v._total === 207 && held.v._newMsgCount === 2, 'it is back and the hub had every operation since: they are held with the others, one of them already here is laid once, and the card is asked for again', { at, total: held.v._total, count: held.v._newMsgCount });
  const red = await cut(await without('nolink', [['if (e instanceof TypeError || e?.away) {', 'if (false) {']]));
  ok(red.seen.said.includes(LOST) || hub.asks.length > 1, 'RED (a cut link taken for an answer): asked again and again of nobody, and the place given up', { asks: hub.asks.length, said: red.seen.said });
});

await leg('§4 an ask that did not reach the hub', async () => {
  const fails = async (Of) => { const w = await begun(Of); hub.asks[0].fail(); await pass(w, 500); const soon = hub.asks.length; await pass(w, 700); const again = hub.asks[1]?.at ?? null; if (hub.asks[1]) pageOf(hub.asks[1], NEXT()); await pass(w, 7500, 50); return { soon, again, asks: hub.asks.length, at: w.at(80), said: w.seen.said.includes(LOST) }; };
  const good = await fails(ChatView), red = await fails(await without('noretry', [['P.waits = false; this._pictureStep(); }, RETRY_MS);', '}, RETRY_MS);']]));
  ok(good.soon === 1 && good.again === 60 && good.asks === 2 && near(good.at, -25) && !good.said, 'the link stands and one ask is lost on its way: it is made once more a second later, and they stand where they stood', good);
  ok(red.asks === 1 && red.said, 'RED (left to the next attach, which does not come): the place is given up', red);
  const never = async (Of) => { const w = await begun(Of); let gone = null; for (let t = 0; t < 14000; t += 100) { for (const a of hub.asks) if (a.open) a.fail(); await pass(w, 100, 50); if (!w.v._picture && gone == null) gone = t; } return { gone, asks: hub.asks.length, said: w.seen.said.filter((x) => x === LOST).length }; };
  const end = await never(ChatView), on = await never(await without('anew', [['if (P.failed) P.failed = false; else this._pictureBound(P);', 'P.failed = false; this._pictureBound(P);']]));
  ok(end.gone != null && end.gone < 8500 && end.asks < 10 && end.said === 1, 'every ask is lost: one a second, and the eight seconds are over all the same', end);
  ok(on.gone === null, 'RED (the eight seconds begin with each): the old cards stand for good', on);
});
await leg('§4 an ask nobody answered', async () => {
  // a proxy in front of a hub that begins again (502), a reader that is on its way back, by the place and by the line: none of them is an answer
  const asks = async (Of, line, act) => {
    const w = windowAt(Of, line ? lined(200) : talk(200), { over: line ? SEEK : {} }); if (line) w.v._teleported = true;
    await attach(w, answerOf(line ? lined(205) : NEXT(), 2, line ? { turnMap: null } : {})); act(hub.asks[0]); await flush(); w.v._notePositioning('wheel'); w.list.scrollTop += 3; await pass(w, 500); const soon = hub.asks.length; await pass(w, 700); const again = hub.asks[1];
    if (again) { if (line) again.answer({ messages: lined(200).slice(40, 120), fromLine: 120, toLine: 360, totalLines: 615 }); else pageOf(again, NEXT()); } await pass(w, 500); return { soon, road: again?.road ?? null, asks: hub.asks.length, at: line ? byLine(w) : w.at(80), said: w.seen.said.includes(LOST) };
  };
  const fail = (a) => a.fail(), gate = (a) => a.refuse(502), soon = (a) => a.answer({ notLoaded: 'transcript_reader_restarting' }), place = [await asks(ChatView, false, fail), await asks(ChatView, false, gate), await asks(ChatView, false, soon)], line = [await asks(ChatView, true, fail), await asks(ChatView, true, gate)], good = (road) => (x) => x.soon === 1 && x.road === road && x.asks === 2 && near(x.at, -28) && !x.said;
  ok(place.every(good('place')) && line.every(good('line')), 'an ask that was lost, or that nobody was there to answer, by the place and by the line of the file: it is made once more a second later, however they scroll meanwhile, and they stand where they stood', { place, line });
  const twice = await asks(await without('gateway', [['if (e instanceof TypeError || e?.away) {', 'if (e instanceof TypeError) {']]), false, gate), given = await asks(await without('lineonce', [["if (miss && (miss.away || miss.code === 'resident-moved')) throw", 'if (false) throw']]), true, fail), hasty = await asks(await without('hasty', [['      if (P.out || P.ends || P.waits) return;', '      if (P.out || P.ends) return;']]), false, fail);
  ok(twice.soon > 1 && given.asks === 1 && given.said && hasty.soon > 1, 'RED (the proxy\'s word taken for an answer; the line\'s; the second not waited for): the same page twice in one moment; the place given up; asked at each turn of the wheel', { twice, given, hasty });
});
const HISTORY = { _readOnly: true, _residentMark: 'mark-1', _reloadHistory() { this.reloads = (this.reloads || 0) + 1; } }, reread = (w, conv) => { w.v._reopenForce = true; w.v._reloadViewSlab({ messages: slab(conv, null).messages, totalCount: conv.length }); };
await leg('§4 cards that come late to a View History', async () => {
  const comes = async (Of) => {
    const moves = [], w = windowAt(Of, talk(200), { over: { ...HISTORY, _onMoveMessage(o) { moves.push([o.id, o.to, this._total, !!this._picture].join()); } } }), draw = w.v._onCreateMessage; w.v._onCreateMessage = function (m, place) { if (place) this._onLateCard(m, place); else draw.call(this, m); }; reread(w, talk(200));
    live(w, undefined, { op: 'create', late: true, before: 'win:u:rec-70', at: 70, message: { ...card(300), id: 'win:b:1' } }); const during = { moves: moves.length, total: w.v._total, cards: stands(w) }; pageOf(hub.asks[0], talk(200)); await pass(w, 50); const again = hub.asks[1]?.at ?? null; if (hub.asks[1]) pageOf(hub.asks[1], talk(200)); await pass(w, 100);
    return { during, again, moves: moves.join(' '), total: w.v._total, count: w.v._newMsgCount, at: w.at(80), said: w.seen.said.includes(LOST) };
  };
  const good = await comes(ChatView), red = await comes(await without('lateview', [['P.ops.push(op); return true; }', 'return false; }']]));
  ok(good.during.moves === 0 && good.during.total === 200 && good.during.cards, 'a card of the past that the hub places in the new list, while the old cards stand: it waits', good);
  ok(good.moves === 'win:b:1,70,201,false' && good.total === 201 && good.again === 60 && near(good.at, -25) && good.count === 0 && !good.said, '…and is laid on the new list, once, counted there, and is no new message; the page read before it came is asked for once more', good);
  ok(red.total === 200, 'RED (laid on the old cards): the new list never hears of it, and the window counts one short', red);
});
await leg('§4 the link of a View History', async () => {
  const cut = async (Of, away = 20000) => { const w = windowAt(Of, talk(200), { over: { ...HISTORY, ws: { connected: true } } }); reread(w, talk(200)); w.v.ws.connected = false; hub.asks[0].fail(); await pass(w, away, 50); const apart = { stands: stands(w), asks: hub.asks.length, said: w.seen.said.includes(LOST) }; w.v.ws.connected = true; await pass(w, 1100, 50); const again = hub.asks[1]?.at ?? null; if (hub.asks[1]?.open) pageOf(hub.asks[1], talk(200)); await pass(w, 100); return { apart, again, at: w.at(80) }; };
  const good = await cut(ChatView), red = await cut(await without('viewlink', [['return !!this._disconnected || this.ws?.connected === false;', 'return !!this._disconnected;']]));
  ok(good.apart.stands && good.apart.asks === 1 && !good.apart.said && good.again === 60 && near(good.at, -25), 'a View History, which nobody tells that its link is gone: the old cards stand as long as it is, nothing is asked, and the page is asked for a second after it is back', good);
  ok(red.apart.said, 'RED (the link not looked at): the place is given up in eight seconds', red);
  const last = await cut(ChatView, 7050), over = await cut(await without('nobound', [['P.failed = false; this._pictureBound(P); soon(); return;', 'P.failed = false; soon(); return;']]), 7050);
  ok(last.apart.stands && last.again === 60 && near(last.at, -25) && over.at === null, 'it is back in the last of the eight seconds: they are counted from the first ask after it; RED (from the ask it cut): the place is given up in the half second before the page is asked for', { last, over });
});
await leg('§4 the list they read moved', async () => {
  const moves = async (Of) => { const w = windowAt(Of, talk(200), { over: { _readOnly: true, _residentMark: 'mark-1', _reloadHistory() { this.reloads = (this.reloads || 0) + 1; } } }); w.v._reopenForce = true; w.v._reloadViewSlab({ messages: slab(talk(200), null).messages, totalCount: 200 }); hub.asks[0].answer({ refused: 'resident-moved' }); await pass(w, 100); w.v._notePositioning('wheel'); w.list.scrollTop += 3; await pass(w, 12000, 50); const waits = stands(w), said = w.seen.said.includes(LOST), next = NEXT(), idle = hub.asks.length === 1;
    w.v._reopenForce = true; w.v._reloadViewSlab({ messages: slab(next, null).messages, totalCount: LATER }); if (hub.asks[1]) pageOf(hub.asks[1], next); await pass(w, 100); return { waits, idle, said, reloads: w.v.reloads || 0, at: w.at(80), total: w.v._total }; };
  const good = await moves(ChatView), red = await moves(await without('nowait', [['{ P.waits = true; this._pictureBound(P, MOVED_MS); return; }', '{ P.waits = true; return; }']])), asks = await moves(await without('refused', [['{ P.waits = true; this._pictureBound(P, MOVED_MS); return; }', '{ this._pictureBound(P, MOVED_MS); return; }']]));
  ok(good.waits && good.idle && !good.said && good.reloads === 1 && near(good.at, -28) && good.total === LATER, 'the hub says that the list of a View History has moved: the window asks for its whole list anew, the old cards stand till that is home, twelve seconds here, and the reader is put into it', good);
  ok(!asks.idle, 'RED (a turn of the wheel asks meanwhile): the list that refused is asked again', asks);
  ok(red.said, 'RED (the eight seconds of the page go on): the older list is laid, its reader at the end, just before the newer one comes', red);
  const often = async (Of) => { const w = windowAt(Of, talk(200), { over: { ...HISTORY, _movedTooOften: () => true } }); reread(w, talk(200)); hub.asks[0].answer({ refused: 'resident-moved' }); await pass(w, 23000, 100); return { cards: w.list.children.every((el) => w.old.has(el)), at: w.at(80), picture: !!w.v._picture, reloads: w.v.reloads || 0, retry: !!w.v._historyStatus?.retry, said: w.seen.said.includes(LOST) }; };
  const row = await often(ChatView), over = await often(await without('often', [['if (this._reopenForce || (P.live && this._residentMovedFor)) { P.waits = true;', '{ P.waits = true;']]));
  ok(row.cards && row.at === -25 && !row.picture && row.reloads === 0 && row.retry && !row.said, 'its list moves again and again, and the window asks for it no more by itself: the row that says so stands with its Retry, over the cards they read', row);
  ok(over.said && !over.retry, 'RED (an answer waited for that nobody asked for): twenty-two seconds later the older list, its reader at the end, and the Retry written over', over);
});
await leg('§4 what was held is laid once', async () => {
  const drains = (Of) => { const got = [], v = Object.assign(Object.create(Of.prototype), { _trace() { }, _onOp(op) { got.push(op.seq); } }); v._drainResetQueue([500, 9, 11, 11, 12].map((seq) => ({ op: { op: 'create', seq }, epoch: 2 })), { normEpoch: 2, opSeq: 10 }); return got.join(); };
  ok(drains(ChatView) === '500,11,12' && drains(await viewWithout('seen', [['|| laid.has(op.seq))', ')']])) === '500,11,11,12', 'an operation that a replay brings a second time is laid once, one the answer holds not at all, and a high number of the older list among them takes none away; RED (not kept): twice', drains(ChatView));
});

// ── §5 ──
console.log('§5 the hands');
const mark = (w, line, from, to) => { const r = rangeOf(); r.setStart(textOf(w.card(line)), from); r.setEnd(textOf(w.card(line)), to); selection.addRange(r); };
await leg('§5 marked text', async () => {
  const marks = async (Of) => { const w = await begun(Of); mark(w, 81, 5, 20); const said = selection.range.toString(); pageOf(hub.asks[0], NEXT()); await pass(w, 10000, 100); const ten = stands(w), row = w.v._historyStatus; hand('keydown', w.card(80)); await pass(w, 25000, 100); const later = stands(w); await pass(w, 6000, 100); const r = selection.range; return { ten, row, later, picture: !!w.v._picture, at: w.at(80), said, now: r && w.list.contains(r.startContainer) ? r.toString() : null, own: !!r && r.startContainer.parentNode === w.card(81) }; };
  const good = await marks(ChatView);
  ok(good.ten && good.row === null && good.later, 'they have marked words on a card: the page is home, «Loading messages…» is gone, and the old cards stand, thirty seconds past the last key', good);
  ok(!good.picture && good.at === -25 && good.now === good.said && good.own, 'then the new cards are laid, and the same words are marked on the new card', good);
  const red = await marks(await without('nohands', [['((P.down || this._markedText()) && now - P.hand < HANDS_MS)', 'false']])), lost = await marks(await without('nomark', [['if (text) this._placeTry(\'mark\', () => this._markAgain(text));', '']]));
  ok(!red.ten && lost.now === null, 'RED (nobody asked; the mark not made again): the cards go under the marked words; the words are marked no more', { red, lost });
  const w = await begun(); hand('pointerdown', w.card(80), 1); pageOf(hub.asks[0], NEXT()); await pass(w, 3000, 100); const down = stands(w); hand('pointerup'); await pass(w, 400);
  ok(down && !w.v._picture && w.at(80) === -25, 'a pointer that is down in the window (a drag that begins, a press that is held): the same, till it is up', { down, at: w.at(80) });
  const pressed = async (Of) => { const o = await begun(Of); hand('pointerdown', o.card(80), 1); pageOf(hub.asks[0], NEXT()); await pass(o, 1000, 100); return stands(o); };
  ok(await pressed(ChatView) && !await pressed(await without('nopointer', [['((P.down || this._markedText())', '((this._markedText())']])), 'RED (marked text alone holds it): the cards go under the pointer');
  const x = await begun(); hand('pointermove', w.card(80), 1); pageOf(hub.asks[0], NEXT()); await pass(x, 400);
  ok(!x.v._picture && ears.get('pointerdown').size === 0, 'a drag that began in another window holds nothing; and when it is over no ear is left on the page', { ears: ears.get('pointerdown').size });
  const away = async (Of) => { const o = await begun(Of), other = new El('div'); mark(o, 81, 5, 20); pageOf(hub.asks[0], NEXT()); let ms = 0; for (; ms < 60000 && o.v._picture; ms += 1000) { hand('pointermove', other); hand('keydown', other); await pass(o, 1000, 100); } return ms; };
  const works = await away(ChatView), forever = await away(await without('anyhand', [['if (!P.down && !this._container?.contains(e.target)) return; ', '']]));
  ok(works > 25000 && works < 33000 && forever === 60000, 'their words stay marked here and they work in another window: thirty seconds, then the new cards are laid; RED (every hand on the page heard): never', { works, forever });
  const rolls = async (Of) => { const o = await begun(Of); pageOf(hub.asks[0], NEXT()); let under = 0; for (let i = 0; i < 12; i++) { o.v._notePositioning('wheel'); o.list.scrollTop += 9; await pass(o, 48); if (o.v._picture) under++; } await pass(o, 400); return { under, laid: !o.v._picture, at: o.at(80) }; };
  const scrolls = await rolls(ChatView), rolled = await rolls(await without('norest', [['now - P.moved < REST_MS || ', '']]));
  ok(scrolls.under === 12 && scrolls.laid && scrolls.at === -25 - 108 && rolled.under < 12, 'the list still moves when the page is home: nothing is laid under the scroll, and they stand where it came to rest; RED (nobody waits for it): the cards go in the middle of it', { scrolls, rolled });
});
await leg('§5 a finger on the glass, and a press', async () => {
  // a finger that pans: the browser takes the scroll and says that its pointer is over; the touch goes on
  const touch = (type, target, n) => { for (const f of [...(ears.get(type) || [])]) f({ type, target, buttons: 0, touches: Array.from({ length: n }, () => ({})) }); };
  const pans = async (Of) => { const w = await begun(Of), at = w.card(80); hand('pointerdown', at, 1); touch('touchstart', at, 1); hand('pointercancel', at); w.v._notePositioning('touch'); w.list.scrollTop += 9; pageOf(hub.asks[0], NEXT()); await pass(w, 1000); const rests = stands(w); touch('touchend', at, 0); await pass(w, 400); return { rests, laid: !w.v._picture, at: w.at(80) }; };
  const finger = await pans(ChatView), pen = await pans(await without('penonly', [['if (e.touches) P.down = P.touch = e.touches.length > 0; else if', 'if']]));
  ok(finger.rests && finger.laid && near(finger.at, -34) && !pen.rests, 'they drag the old cards on a phone and pause, the finger on the glass: nothing is laid under it, and it is laid when it leaves; RED (its pointer asked, not its touch): laid under the finger', { finger, pen });
  const goes = async (Of) => { const own = {}, w = await begun(Of), at = Object.assign(new El('button', 0, 'chip'), { addEventListener(type, f) { own[type] = f; } }), holds = w.v._container.contains; w.v._container.contains = (n) => n === at || holds(n); touch('touchstart', at, 1); pageOf(hub.asks[0], NEXT()); await pass(w, 400); const rests = stands(w); own.touchend?.({ type: 'touchend', target: at, touches: [] }); await pass(w, 400); return { rests, laid: !w.v._picture }; };
  const chip = await goes(ChatView), lost = await goes(await without('gone', [["if (e.type === 'touchstart') for (const type of", 'if (false) for (const type of']]));
  ok(chip.rests && chip.laid && lost.rests && !lost.laid, 'what the finger lies on leaves the page (a chip that is drawn anew): the end of the touch is told to it alone, and is heard; RED: the old cards stand on, as under a finger', { chip, lost });
  const taps = async (Of) => { const w = await begun(Of), at = w.card(80); hand('pointerdown', at, 1); hand('pointerup', at); hand('click', at); pageOf(hub.asks[0], NEXT()); await pass(w, 700); const soon = stands(w); await pass(w, 800); return { soon, laid: !w.v._picture, at: w.at(80) }; };
  const tap = await taps(ChatView), hasty = await taps(await without('hastypress', [['now - P.press < PRESS_MS || ', '']]));
  ok(tap.soon && tap.laid && near(tap.at, -25) && !hasty.soon, 'a press on an old card: a second goes by before the new ones are laid, for their page may have been read before it; RED (at once)', { tap, hasty });
});
await leg('§5 Allow on an old card', async () => {
  // the product's own prompt and its own press (chat-renderers renderPermissionOverlay), on a card with room for it; the hub's page was read before the press
  class Box extends El { set innerHTML(v) { for (const c of [...this.children]) c.remove(); for (const m of String(v).matchAll(/<(button|div|span|pre)[^>]*? class="([^"]+)"/g)) this.appendChild(new Box(m[1], 0, m[2])); } get innerHTML() { return ''; } addEventListener(type, f) { this.on = { ...this.on, [type]: f }; } press() { this.on?.click?.({ currentTarget: this }); } }
  const { ChatRenderers } = await import(pathToFileURL(path.join(REPO, 'src/lib/chat-renderers.js')).href), ask = () => ({ role: 'tool', status: 'pending', toolName: 'Bash', toolCallId: 'toolu_a', permission: { requestId: 'ask-7', toolName: 'Bash', input: { command: 'ls' } } });
  const allows = async (Of) => {
    const sent = [], w = windowAt(Of, talk(200, { odd: { 82: ask() } })), R = Object.assign(Object.create(ChatRenderers.prototype), { ws: { send: (f) => sent.push([f.type, f.requestId, f.approved].join()) }, sessionId: 'win', _onPermissionResolve() { w.v._hideTyping(); w.v._updateRuns(); } }), make = document.createElement; document.createElement = (tag) => new Box(tag);
    try {
      const el = w.card(82), msg = el._rawMsg; el.appendChild(new El('div', 0, 'chat-tool-use')); R.renderPermissionOverlay(el, msg); await attach(w, answerOf(talk(LATER, { odd: { 82: ask() } }), 2));
      const button = el.querySelector('.chat-perm-allow'), stood = stands(w); hand('pointerdown', button, 1); hand('pointerup', button); hand('click', button); button.press(); const old = msg.permission.resolved, still = stands(w);
      pageOf(hub.asks[0], talk(LATER, { odd: { 82: ask() } })); await pass(w, 700); const waits = stands(w); live(w, 11, { op: 'edit', id: 'win:u:rec-82', fields: { permission: { ...ask().permission, resolved: 'allowed' } } }); await pass(w, 1000);
      const now = w.v._messages.find((m) => m.line === 82); return { stood, old, still, waits, laid: !w.v._picture, there: !!now, fresh: now !== msg && w.card(82) !== el, now: now?.permission?.resolved ?? null, sent, at: w.at(80), lost: w.seen.said.includes(LOST) };
    } finally { document.createElement = make; }
  };
  const good = await allows(ChatView), deaf = await allows(await without('editlost', [['for (const [id, fields, to] of late.splice(0)) {', 'for (const [id, fields, to] of []) {']]));
  ok(good.stood && good.old === 'allowed' && good.still && good.sent.join() === 'permission-response,ask-7,true', 'Allow pressed on an old card while the reader\'s page is on its way: one answer goes out, with that request\'s name, and the old cards stand, the pressed one saying «Allowed»', good);
  ok(good.waits && good.laid && good.fresh && good.now === 'allowed' && good.sent.length === 1 && near(good.at, -25) && !good.lost, 'the page was read before the press: it waits for the hub\'s word, which lies on the new card as it is laid; nothing is sent a second time, and the reader stands where they stood', good);
  ok(deaf.laid && deaf.there && deaf.now === null, 'RED (the word not laid on the page): the new card asks again', deaf);
});
await leg('§5 every door', async () => {
  const { via } = ACTS, doors = Object.keys(via).filter((k) => via[k] === 'door'), others = Object.keys(via).filter((k) => via[k] !== 'door'), bad = [];
  const press = async (Of, word) => { const w = await begun(Of); w.v._noteUserNav(word); const got = { picture: !!w.v._picture, fresh: !w.list.children.some((el) => w.old.has(el)), owed: !!w.v._owedPlace, last: w.v._messages.at(-1).line, cut: !!hub.asks[0]?.cut }; await pass(w, 300); return { ...got, said: w.seen.said.includes(LOST) }; };
  for (const word of [...doors, 'an act of tomorrow']) { const x = await press(ChatView, word); if (x.picture || !x.fresh || x.owed || x.last !== LATER - 1 || !x.cut || x.said) bad.push([word, x]); }
  ok(Object.keys(via).every((k) => ChatView.prototype._isDoor(k) === doors.includes(k)) && doors.length > 10 && bad.length === 0, `each of ${doors.length} doors, and an act that stands in no row: the new list is there in that very task, no place is owed, the ask is called off, and no word of a lost place`, bad);
  const stay = []; for (const word of others) { const x = await press(ChatView, word); if (!x.picture) stay.push(word); }
  ok(others.length === 2 && stay.length === 0, 'an act that names a question or a run of the cards on the screen leaves them standing', stay);
  const red = await press(await without('nodoor', [['if (!P || !this._isDoor(via)) return false;', 'return false;']]), 'jumpToAsk');
  ok(red.picture && !red.fresh, 'RED (no door lets it in): the act goes on among the cards of a list that is gone', red);
  const w = await begun(); w.v._pinned = false; const p = w.v.jumpToIndex(20); await flush(); const at = hub.asks.at(-1)?.at, list = w.v._total; if (hub.asks.at(-1)?.open) pageOf(hub.asks.at(-1), NEXT()); await p; await pass(w, 50);
  ok(!w.v._picture && at === 0 && list === LATER && !!w.card(20), 'a jump to a place in the list: over the new one, by its own count', { at, list });
  // the map of the old list: line 150 stands at 150 there and at 90 in the new one. The callback is chat-view's own, read out of its text
  const onMap = async (Of) => { const m = windowAt(Of, STEPS(), { line: 250, over: { _probeTurns(meta) { this.mapped = meta?.turnMap || null; } } }), fresh = answerOf(thin(STEPS()), 2); await attach(m, fresh); const src = read(VIEW_JS), a = src.indexOf('(idx, turn) => { const of = this._gapMapFile'), press = new Function(`return ${src.slice(a, src.indexOf('\n', a)).replace(/,$/, '')};`).call(m.v);
    const p = press(150); await flush(); const ask = hub.asks.at(-1); if (ask.open) pageOf(ask, thin(STEPS())); await p; await pass(m, 50); return { at: ask.at, card: !!m.card(150), map: m.v.mapped === fresh.turnMap }; };
  const good = await onMap(ChatView), asWas = await onMap(await without('mapidx', [['return seatOf({ turns: [{ ts: r.ts, words: r.preview, n: idx - r.startIdx }], pos: idx }, P.answer.turnMap, r.ts) ?? idx;', 'return idx;']]));
  ok(good.at === 70 && good.card && good.map && asWas.at === 130 && !asWas.card, 'a press on the map of the old list lands on the card it named, by its turn, and the map is drawn anew from the new list; RED (its number taken as it is): sixty cards off', { good, asWas });
  // the four pagers, each in a window where it has something to ask for
  const PAGES = { _extendTop: (v) => v._extendTop(), _extendBottom: (v) => { v._windowEnd = 180; return v._extendBottom(); }, _loadLaterGap: (v) => { Object.assign(v, { _teleported: true, _gapCursorDown: 10 }); return v._loadLaterGap(); }, _loadEarlierGap: (v) => { v._teleported = true; return v._loadEarlierGap(Object.assign(v._installSeekSentinel(), { _gapCursor: 100 }), null, { auto: false }); } };
  const pages = async (Of, name) => { const w = windowAt(Of, lined(200), { over: { ...SEEK, _dropWheelCarry() { }, _liftLoadLock() { this._loading = false; } } }); await attach(w, answerOf(lined(205), 2)); const had = hub.asks.length; Promise.resolve(PAGES[name](w.v)).catch(() => { }); await flush(); return hub.asks.length - had; };
  const OPEN = { _extendTop: await viewWithout('toppage', [['if (this._picture && this._pictureStops()) return;   // an old position', 'if (false) return;   // an old position']]), _extendBottom: await viewWithout('endpage', [['if (this._picture && this._pictureStops()) return;   // as _extendTop', 'if (false) return;   // as _extendTop']]), _loadLaterGap: await seekWithout('laterpage', [['if (this._picture && this._pictureStops()) return;   // the lines are those', 'if (false) return;   // the lines are those']]), _loadEarlierGap: await seekWithout('olderpage', [['if (this._picture && this._pictureStops()) return;   // as the newer page', 'if (false) return;   // as the newer page']]) };
  const shut = [], ajar = []; for (const name of Object.keys(PAGES)) { shut.push(await pages(ChatView, name)); ajar.push(await pages(OPEN[name], name)); }
  ok(shut.join() === '0,0,0,0' && ajar.every((n) => n === 1), 'the older and the newer pages, by place and by line, ask nothing meanwhile: an old position is another card in the new list; RED, each alone: it asks', { shut, ajar });
  // a jump that was pressed before the answer came, and whose page comes home while the old cards stand
  const early = async (Of) => { const w = windowAt(Of, talk(200)), p = w.v.jumpToIndex(20); await flush(); await attach(w, answerOf(NEXT(), 2)); const waits = !!w.v._picture; pageOf(hub.asks[0], NEXT()); await p; return { waits, picture: !!w.v._picture, card: !!w.card(20), total: w.v._total }; };
  const pressedBefore = await early(ChatView), under = await early(await viewWithout('jumpunder', [["    this._letSlabIn?.('jumpToIndex');", '    ']]));
  ok(pressedBefore.waits && !pressedBefore.picture && pressedBefore.card && pressedBefore.total === LATER && under.picture, 'a jump pressed before the hub answered lands over the new list; RED (the new list not let in): among the old cards, and is taken away again', { pressedBefore, under });
  const top = async (Of) => { const w = await begun(Of); w.v._noEarlier(true); return w.seen.said.filter((x) => /No earlier/.test(x)).length; };
  ok(await top(ChatView) === 0 && await top(await viewWithout('topsaid', [['|| this._historyInFlight || this._picture) return;', '|| this._historyInFlight) return;']])) === 1, 'a wheel at the top of the old cards is told nothing of an end: what lies above them is in the new list; RED: «No earlier messages»');
});
await leg('§5 a rewind is no door', async () => {
  const odd = { 80: { uuid: 'rec-80' }, 198: { uuid: 'rec-198' } }, press = async (Of) => { const sent = [], w = windowAt(Of, talk(200, { odd }), { over: { _chatInput: { isStreaming: false }, _shownTo: 'win:u:rec-199', ws: { connected: true, request(frame) { sent.push(frame); return () => { }; } } } }); await attach(w, answerOf(NEXT(), 2)); try { w.v._rewindFromMessage(w.card(80)._rawMsg); } catch { /* the red copy's toast has no page to stand on */ } return { sent: sent.map((f) => [f.type, f.msgId, f.dryRun, f.lastSeenUuid].join()), stands: stands(w), at: w.at(80) }; };
  const good = await press(ChatView), red = await press(await viewWithout('rewound', [["    if (this._disposed) return;                                         // a closed view asks nothing\n", "    if (this._disposed) return;\n    this._layPicture?.('door');\n"]]));
  ok(good.sent.join() === 'rewind,win:u:rec-80,true,rec-198' && good.stands && good.at === -25, '«Rewind to here» on an old card: it names its message, and the newest one it has shown; the hub is asked what that would take back, and the old cards stand', good);
  ok(red.sent.length === 0 && !red.stands, 'RED (the new list let in first): it holds the newest messages alone, so the message is «too far back», and the place is gone', red);
});
await leg('§5 a door that led nowhere', async () => {
  // `end`: the new list is there, on its way to its end
  const back = async (via, then = () => { }) => { const w = await begun(); w.v._noteTailPress?.(via); const end = !w.v._picture && !!w.v._fsbActive && w.v._messages.at(-1).line === LATER - 1; await then(w); w.v._doorMissed(); await pass(w, 50); const ask = hub.asks[1]; if (ask) pageOf(ask, NEXT()); await pass(w, 100); return { end, ask: ask?.at ?? null, at: w.at(80), said: w.seen.said.includes(LOST), owed: !!w.v._owedPlace }; };
  const asks = await back('jumpToAsk'), item = await back('needsLand'), others = [await back('jumpToBottom'), await back('jumpToAsk', (w) => w.wheel(w.list.scrollTop - 300)), await back('jumpToAsk', (w) => pass(w, 31000, 500)), await back('jumpToAsk', (w) => w.v._noteUserNav('search'))];
  ok([asks, item].every((x) => x.end && x.ask === 60 && near(x.at, -25) && !x.said && !x.owed), 'a question that is settled by now, a record that is not drawn here: the press let the new list in for nothing, and they are put back where they read', { asks, item });
  ok(others.every((x) => x.end && x.ask === null && x.at === null && !x.owed), 'who asked for the end, scrolled since, pressed half a minute ago or went on is left where they are', others);
  // the chip itself, its real press: `box` opens the question in a box of its own; `card` stands for the question's card at the end of the list
  const bare = { classList: { add() { }, remove() { } }, closest: () => null }, chip = async (w, asks) => { w.v._pendingAsks = asks; try { await w.v.jumpToPendingAsk(); } catch { /* the toast has no page to stand on */ } await flush(); }, OPEN = { over: { _askElement: (a) => (a && a.card ? bare : null), _scrollElStable() { this._forceScrollToBottom(); } } };   // the question's card: the last one
  const presses = async (w, asks) => { const before = hub.asks.length; await chip(w, asks); const ask = hub.asks[before]; if (ask) pageOf(ask, NEXT()); await pass(w, 100); return { ask: ask?.at ?? null, at: w.at(80), said: w.seen.said.filter((x) => x === LOST).length, owed: !!w.v._owedPlace }; }, isBack = (x) => x.ask === 60 && near(x.at, -25) && x.said === 0 && !x.owed;
  const gone = await presses(await begun(), []), early = await presses(await begun(await without('toosoon', [['!(this._fsbActive || this._seesTheEnd())', '!this._seesTheEnd()']])), []), box = await begun(); box.v._renderers.openHeldAsk = () => 'box'; const boxed = await presses(box, [{ requestId: 'r', ask: {} }]);
  ok(isBack(gone) && isBack(boxed), 'the chip pressed: nothing is left to answer, or the question opens in a box of its own and names no place: they are put back where they read', { gone, boxed });
  ok(early.ask === null && early.at === null, 'RED (asked whether they stand at the end before the window has gone there): they are left at the newest messages', early);
  const lands = async (Of) => { const w = await begun(Of, OPEN); await chip(w, [{ requestId: 'r', card: true }]); const first = hub.asks.length; await pass(w, 300); await pass(w, 4700, 100); return { first, ...await presses(w, []) }; };
  const landed = await lands(ChatView), thrown = await lands(await viewWithout('leftby', [["    this._leftBy = null;\n    // A READER ACT IS STAMPED", '    // A READER ACT IS STAMPED']]));
  ok(landed.first === 1 && landed.ask === null && landed.at === null && thrown.ask === 60, 'the chip led to its question; pressed again some seconds later it finds nothing: they stay where it took them. RED (the first press not over): they are taken far up again', { landed, thrown });
});
await leg('§5 hidden while it stands', async () => {
  const hides = async (Of, desktop) => { const w = await begun(Of); w.hide(desktop); const now = { picture: !!w.v._picture, owed: w.v._owedPlace?.place.id ?? null, cut: hub.asks[0].cut, total: w.v._total }; await pass(w, 500); return { ...now, asks: hub.asks.length, said: w.seen.said.includes(LOST) }; };
  const good = [await hides(ChatView, false), await hides(ChatView, true)], red = await hides(await without('nohide', [['_pictureHides() { if (this._picture)', '_pictureHides() { if (false)']]), false);
  const throws = async (Of) => { const w = await begun(Of, { over: { _sayShown(on) { this.told = on; }, _fullViewReset() { throw new Error('a card of the suite that cannot be drawn'); } } }); let out = null; await quiet(async () => { try { w.hide(); } catch (e) { out = e.message; } }); return { out, told: w.v.told, picture: !!w.v._picture, cut: hub.asks[0].cut }; };
  const calm = await throws(ChatView), loud = await throws(await without('hidethrows', [["this._placeTry('picture', () => this._layPicture('hidden'));", "this._layPicture('hidden');"]]));
  ok(calm.out === null && calm.told === false && !calm.picture && calm.cut && loud.out !== null, 'a card of the new list cannot be drawn as the window is hidden: the hide goes on to its end; RED: it stops there, and whoever hides the windows with it', { calm, loud });
  const over = await begun(); over.v._dropPicture(); ok(!over.v._picture && hub.asks[0].cut && ears.get('pointerdown').size === 0 && ears.get('touchstart').size === 0 && /this\._resetOverflow = false; this\._dropPicture\?\.\(\);/.test(read(VIEW_JS)), 'a window closed in the middle: its ask is called off, and no ear is left on the page', { cut: hub.asks[0].cut });
  ok(good.every((x) => !x.picture && x.owed === 'win:u:rec-80' && x.cut && x.total === LATER && x.asks === 1 && !x.said), 'hidden by a tab or by a desktop: the new list is laid at once, the page is called off, the place stays owed to the show, and nothing is said to nobody', good);
  ok(red.picture, 'RED (it stands on): a hidden window that keeps an answer, and asks', red);
  const w = await begun(); mark(w, 81, 5, 20); pageOf(hub.asks[0], NEXT()); await pass(w, 300); const waits = stands(w); w.hide(); const laid = !w.v._picture && w.v._windowStart === 60; w.show().go(3000);
  ok(waits && laid && near(w.at(80), -25) && !w.seen.said.includes(LOST), 'the page was home and waited for the hands: it is laid as the window is hidden, and its show lands the reader on their card', { waits, laid, at: w.at(80) });
  const outrun = async (Of) => { const x = windowAt(Of, talk(200), { over: { _probeTurns(meta) { this._chatMinimap._turnMap = meta?.turnMap || []; } } }); await attach(x, answerOf(NEXT(), 2)); mark(x, 81, 5, 20); pageOf(hub.asks[0], NEXT()); await pass(x, 300); live(x, 11, { op: 'move', id: 'win:u:rec-90', before: 'win:u:rec-70' }); x.hide(); const old = x.v._windowStart === 60; x.show(); await pass(x, 100); return { old, ask: hub.asks[1]?.at ?? null }; };
  const anew = await outrun(ChatView), stale = await outrun(await without('hidold', [["&& !(why === 'hidden' && l.outrun);", ';']]));
  ok(!anew.old && anew.ask === 60 && stale.old, '…but not one whose places are not the list\'s any more: it is asked for again at the show; RED: it is laid as it is', { anew, stale });
});

// ── §6 ──
console.log('§6 the swap');
await leg('§6 what came meanwhile', async () => {
  const came = async (roles) => { const w = await begun(); w.v._shownTo = null; roles.forEach((role, i) => live(w, 11 + i, { op: 'create', message: { ...card(205 + i), role } })); pageOf(hub.asks[0], NEXT()); await pass(w, 100); return { count: w.v._newMsgCount, badge: /chat-scroll-badge">(\d+)</.exec(w.v._scrollBtn.innerHTML || '')?.[1] ?? null, shown: w.v._shownTo, total: w.v._total, end: w.v._windowEnd, at: w.at(80) }; };
  const good = await came(['assistant', 'assistant', 'tool']), mine = await came(['assistant', 'user']);
  ok(good.count === 3 && good.badge === '3' && good.total === 208 && good.end === 110 && good.at === -25, 'three messages came while the old cards stood: they are counted on the arrow at the swap, and the reader does not move', good);
  const uncounted = await without('nocount', [['if (came > 0 &&', 'if (false &&']]), silent = await begun(uncounted); live(silent, 11, { op: 'create', message: card(205) }); pageOf(hub.asks[0], NEXT()); await pass(silent, 100);
  ok(silent.v._newMsgCount === 0, 'RED (not counted): the arrow says nothing of the message that came', silent.v._newMsgCount);
  const owes = async (Of) => { const told = [], w = await begun(Of, { over: { _clearWheelCarry(why) { told.push(why); } } }); told.length = 0; pageOf(hub.asks[0], NEXT()); await pass(w, 100); return told.includes('picture'); };
  ok(await owes(ChatView) && !await owes(await without('owed', [["      this._endPicture(P); this._clearWheelCarry?.('picture');", '      this._endPicture(P);']])), 'a wheel turned at the top of the old cards owes the new ones nothing; RED: it is paid to them');
  ok(good.shown === 'win:u:rec-199' && mine.shown === null, 'what this page has shown ends where the old cards ended; a message of the person\'s own from elsewhere takes that note away, so nothing unread is ever cut', { good: good.shown, mine: mine.shown });
});
await leg('§6 a question they are answering', async () => {
  // the last turn is sixty-eight folded steps and a question: the window stands at its end and follows nothing (the waiting chip brought them), and the card at the pane's edge is older than the answer's fifty
  const odd = { ...Object.fromEntries(Array.from({ length: 68 }, (_, k) => [130 + k, { step: true }])), 199: { permission: { requestId: 'ask-1' }, status: 'pending', role: 'tool', toolCallId: 'toolu_q', h: 200 } }, conv = () => talk(200, { odd });
  const types = async (Of, when) => {
    const w = windowAt(Of, conv()); w.wheel(1e9); w.v._setPinned(false, 'jumpToAsk'); const el = w.card(199), was = w.at(199), box = el.querySelector('.chat-ask-form'), into = () => { document.activeElement = box; hand('pointerdown', box, 1); hand('pointerup', box); hand('click', box); };
    try { if (when === 'before') into(); await attach(w, answerOf(conv(), 2)); const waits = !!w.v._picture; if (when === 'meanwhile') into(); box.value = 'half an ans'; if (waits) pageOf(hub.asks[0], conv()); await pass(w, 1600); return { waits, laid: !w.v._picture, kept: w.card(199) === el && el.isConnected && el.moved === 0, was, at: w.at(199), value: w.card(199)?.querySelector('.chat-ask-form')?.value ?? null, lost: w.seen.said.includes(LOST) }; }
    finally { document.activeElement = null; }
  };
  const nobody = [['const list = this._messageList, at = this._suspended || typeof document', 'return null; const list = this._messageList, at = this._suspended || typeof document']], first = await types(ChatView, 'before'), then = await types(ChatView, 'meanwhile'), red = [await types(await placeWithout('nocaret', nobody), 'before'), await types(await placeWithout('nocaret2', nobody), 'meanwhile')];
  ok(!first.waits && first.laid && first.kept && near(first.at, first.was) && first.value === 'half an ans' && !first.lost, 'the caret stands in the question: its card is their place, which the answer holds, so nothing waits, and that very element is never taken out of the page, and stands where it stood', first);
  ok(then.waits && then.laid && then.kept && near(then.at, then.was) && then.value === 'half an ans' && !then.lost, '…and so where they click into it while the old cards stand: the page round the edge\'s card is home, and is not laid over it', then);
  ok(red.every((x) => x.laid && !x.kept), 'RED (the card at the pane\'s edge is the place): the question goes in the middle of a word, and the keyboard with it', red);
  const jumps = await types(await placeWithout('noaskroom', [['(this._laying?.page || place.asked) && ', 'this._laying?.page && ']]), 'before');
  ok(jumps.kept && jumps.was - jumps.at > 100, 'RED (no room above the newest messages, which fold to a few lines): it jumps up under the caret', jumps);
  // the ask for the edge's card did not reach the hub; they click into the question before it is made again, and answer within the second: they read on where they read
  const quick = async (Of, turn = 0) => {   // `turn`: they scroll a little to Submit first, so the place written last names the question
    const w = windowAt(Of, conv()); w.wheel(1e9); w.v._setPinned(false, 'jumpToAsk'); const box = w.card(199).querySelector('.chat-ask-form');
    try { await attach(w, answerOf(conv(), 2)); hub.asks[0].fail(); await pass(w, 900); document.activeElement = box; hand('pointerdown', box, 1); hand('pointerup', box); hand('click', box); if (turn) { w.v._notePositioning('wheel'); w.list.scrollTop -= turn; } await pass(w, 300); const ends = w.v._picture?.ends ?? null; document.activeElement = null; const top = w.v._readPlace(), line = w.v._messages.find((m) => m.id === top.id).line; box.parentNode.remove(); await pass(w, 900); const again = hub.asks.length; if (hub.asks[1]) pageOf(hub.asks[1], conv()); await pass(w, 300); return { ends, again, by: Math.abs((w.at(line) ?? 1e6) - top.top) <= 2, lost: w.seen.said.includes(LOST) }; }
    finally { document.activeElement = null; }
  };
  const reads0 = await quick(ChatView), gives = await quick(await without('caretalone', [['this._markedPlace(this._placeNow(), P.cards, P.mark);\n      if (at?.roads', 'this._markedPlace(this._caretPlace(), P.cards, P.mark);\n      if (at?.roads']]));
  ok(reads0.ends === 'slab' && reads0.again === 2 && reads0.by && !reads0.lost, 'answered before the new list was laid: the card they read is asked for again, and they stand there', reads0);
  ok(gives.ends === 'slab' && gives.lost, 'RED (the question alone looked at): «This window lost its place», though nobody had asked for it again', gives);
  // …the same with a turn of the wheel before the press
  const LEFT = ['return at?.asked && !this._suspended ? edge || at : at;', 'return at;'], OWN = ['chosen = laying?.place || null,', 'chosen = null,'];
  const turned = await quick(ChatView, 100), named = await quick(await placeWithout('leftasked', [LEFT]), 100), thrown = await quick(await placeWithout('leftasked2', [LEFT, OWN]), 100);
  ok(turned.ends === 'slab' && turned.again === 2 && turned.by && !turned.lost, 'they pick an option, scroll a little and press Submit: the question the place still names is left, and they stand at the card they read', turned);
  ok(!named.by && thrown.lost, 'RED (the place as it was written): at the question that asks no more; and where the landing reads its own place: at the end, with «This window lost its place»', { named, thrown });
  // what stands above grows between the look and the laying, and no scroll tells of it: the landing goes by the card the laying chose, not by the one that is at the edge now
  const grown = async (Of) => { const w = await begun(Of); w.v._notePositioning('wheel'); w.list.scrollTop = w.card(155).offsetTop + 5; await pass(w, 240); const ends = w.v._picture?.ends ?? null; Object.assign(w.card(148), { seen: true, h: 2080 }); await pass(w, 400); return { ends, laid: !w.v._picture, at: w.at(155), lost: w.seen.said.includes(LOST) }; };
  const chose = await grown(ChatView), its = await grown(await placeWithout('ownread', [OWN]));
  ok(chose.ends === 'slab' && chose.laid && near(chose.at, -5) && !chose.lost, 'the place the laying chose is the one the landing reads', chose);
  ok(its.ends === 'slab' && its.lost, 'RED (read once more by the landing): a card nobody asked for, and the sentence', its);
  // …but where the page that is home has the card at the edge as well, that one stands where it stands on the screen now
  const taller = async (Of) => { const w = await begun(Of), el = w.card(79), h = el.h + 300; Object.assign(el, { seen: true, h }); const was = w.at(79); pageOf(hub.asks[0], talk(LATER, { odd: { 79: { h } } })); await pass(w, 100); return { was, laid: !w.v._picture, at: w.at(79), lost: w.seen.said.includes(LOST) }; };
  const both = await taller(ChatView), leaps = await taller(await placeWithout('oldpx', [['!!read && (!chosen || read.id === chosen.id || laying.has(read.mark));', '!!read && (!chosen || read.id === chosen.id);']]));
  ok(both.laid && near(both.at, both.was) && !both.lost, 'what stands above the card they read grew by 300 px while its page was on its way: nothing moves when it is laid', both);
  ok(leaps.laid && Math.abs(leaps.at - leaps.was) > 250, 'RED (always the card the laying chose, as far from the edge as it was): the window leaps by what grew', leaps);
  // a window just shown, its heights not settled yet: nothing at its edge is read, but the caret stands in the question
  const settles = async (Of) => {
    const w = windowAt(Of, conv()); w.wheel(1e9); w.wheel(w.list.scrollTop - 100); const el = w.card(199), was = w.at(199); document.activeElement = el.querySelector('.chat-ask-form');
    try { w.hide(true); w.go(300); w.show(true); await attach(w, answerOf(conv(), 2)); const soon = clock.now < w.v._resumeSettleUntil, asks = hub.asks.length; if (asks) pageOf(hub.asks[0], conv()); await pass(w, 200); return { soon, asks, kept: w.card(199) === el && el.isConnected && el.moved === 0, was, at: w.at(199), lost: w.seen.said.includes(LOST) }; }
    finally { document.activeElement = null; }
  };
  // three words say it, each enough alone: the picture's beginning, the place it hands over, and the landing's own; the red has none of them
  const written = async () => { const V = await without('unsettled', [['(settled && this._readPlace()) || this._placeNow(), cards, mark)', '(settled && this._readPlace()) || this._place, cards, mark)']]); (await copyOf(PLACE_JS, 'unsettled2', [OWN, ['this._markedPlace(chosen || (owed ? owed.place : this._placeNow()), cards, mark)', 'this._markedPlace(chosen || (owed ? owed.place : this._place), cards, mark)']])).installChatPlace(V); return V; };   // stale-pins: kept — the red copy's own text
  const shown = await settles(ChatView), unread = await settles(await written());
  ok(shown.soon && shown.kept && near(shown.at, shown.was) && !shown.lost, 'drawn anew while the heights of a window just shown settle: the question under the caret is the place there too', shown);
  ok(unread.soon && unread.lost, 'RED (the place as it was written): nobody asks for the card at the edge, and they are thrown to the end with «This window lost its place»', unread);
  // …they scroll to Submit and press it, and in that second a door that may lead nowhere: it is the card at the edge it would bring them back to
  const answered = async (Of) => { const w = windowAt(Of, conv()); w.wheel(1e9); w.v._setPinned(false, 'jumpToAsk'); const box = w.card(199).querySelector('.chat-ask-form'); try { await attach(w, answerOf(conv(), 2)); document.activeElement = box; hand('pointerdown', box, 1); hand('pointerup', box); hand('click', box); w.v._notePositioning('wheel'); w.list.scrollTop -= 100; await pass(w, 200); const stood = !!w.v._picture; document.activeElement = null; const top = w.v._readPlace().id; box.parentNode.remove(); w.v._noteTailPress('jumpToAsk'); return { stood, top, back: w.v._leftBy?.place.id ?? null }; } finally { document.activeElement = null; } };
  const leaves = await answered(ChatView), stays = await answered(await without('doorplace', [['P.drawn ? P.owed.place : this._markedPlace(this._placeNow(), P.cards, P.mark)', 'P.drawn ? P.owed.place : this._markedPlace(this._place, P.cards, P.mark)']]));   // stale-pins: kept — the red copy's own text
  ok(leaves.stood && leaves.back === leaves.top && stays.back === 'win:u:rec-199', 'a door behind the answer remembers the card at the edge; RED (the place as it was written): the question they have answered', { leaves, stays });
  // a permission they had opened and read on above; the window is hidden, and it is answered on a phone: its card is a step like the others now, and folds with them
  const steps = (n, more) => talk(n, { odd: { ...Object.fromEntries(Array.from({ length: 6 }, (_, k) => [190 + k, { step: true }])), 196: { role: 'tool', toolCallId: 'toolu_q', ...more } } });
  const elsewhere = async (Of, newest) => {
    const w = windowAt(Of, steps(206, { permission: { requestId: 'ask-1' }, status: 'pending', h: 200 })); w.stand(188, -20); const box = w.card(196).querySelector('.chat-ask-form'); document.activeElement = box; w.stand(188, -30);
    try { const seen = w.at(196), was = w.at(188); w.hide(); document.activeElement = null; w.v._normEpoch = 2; w.v._fullViewReset(answerOf(steps(206, { step: true }), 2, { messages: steps(206, { step: true }).slice(-newest) })); w.go(300); w.show(); await pass(w, 100); return { seen, was, at: w.at(188), open: w.v._runs.some((r) => r.open), lost: w.seen.said.includes(LOST) }; }
    finally { document.activeElement = null; }
  };
  const away = await elsewhere(ChatView, 100), none = await elsewhere(ChatView, 12), unfolds = await elsewhere(await placeWithout('askedstill', [['if (own >= 0 && place.asked && !cards[own].el.querySelector(ASKED)) {', 'if (false) {']]), 100);
  ok(away.seen > 0 && away.seen < 600 && near(away.at, away.was) && !away.open && !away.lost && !none.open && !none.lost, 'answered elsewhere while the window was hidden: they stand at the card they read, and the run it folded into stays shut, where that card is not there too', { away, none });
  ok(unfolds.open, 'RED (the question is the place though nobody asks any more): the whole run is opened over what they read', unfolds);
  // who clicked into it once, and reads far above it since
  const far = async (Of) => { const w = windowAt(Of, conv()); document.activeElement = w.card(199).querySelector('.chat-ask-form'); try { await attach(w, answerOf(conv(), 2)); if (hub.asks[0]) pageOf(hub.asks[0], conv()); await pass(w, 100); return { asks: hub.asks.length, at: w.at(80) }; } finally { document.activeElement = null; } };
  const reads = await far(ChatView), dragged = await far(await placeWithout('anycaret', [['return top < list.clientHeight && top + el.offsetHeight > 0 ? ', 'return true ? ']]));
  ok(reads.asks === 1 && near(reads.at, -25) && dragged.at === null, 'the caret was left in a question far below what they read: they stand where they read; RED (seen or not): at the question', { reads, dragged });
  // a reply typed into a For-you card is made a draft while its card still stands
  const stash = async (Of) => { const got = [], w = await begun(Of, { over: { app: { foryouRows: { stash(list) { got.push(list.children.some((el) => w0.has(el))); } } } } }), w0 = w.old; got.length = 0; pageOf(hub.asks[0], NEXT()); await pass(w, 100); return got[0] ?? null; };
  ok(await stash(ChatView) === true && await stash(await placeWithout('nostash', [['this.app?.foryouRows?.stash?.(this._messageList);', '']])) === null, 'what is typed into a For-you card among the old cards is made its draft before they go; RED: nobody is told');
});
await leg('§6 an edit older than the page', async () => {
  const edits = async (Of) => { const w = await begun(Of); live(w, 11, { op: 'edit', id: 'win:u:rec-82', fields: { note: 'answered on the phone' } }); live(w, 12, { op: 'edit', id: 'win:u:rec-204', fields: { note: 'at the end' } }); pageOf(hub.asks[0], NEXT()); await pass(w, 100); return w.v._messages.find((m) => m.line === 82)?.note ?? null; };
  const good = await edits(ChatView), red = await edits(await without('noedits', [['for (const [id, fields, to] of late.splice(0)) {', 'for (const [id, fields, to] of []) {']]));
  ok(good === 'answered on the phone' && red === null, 'the page was read before an edit of one of its cards came: the edit lies on that card when it is shown; RED (laid on the list alone, where that card is not): the card says what it said before', { good, red });
});
await leg('§6 the lines said while the old cards stand', async () => {
  // 主开发 r18335: a load says its cards' lines once, right behind the attach's answer; the page around the reader's card was read before that, and is laid over the cards that heard it
  const lines = async (Of) => { const w = await begun(Of); live(w, 11, { op: 'lines', lines: { 'win:u:rec-82': 1082, 'win:u:rec-204': 1204 } }); const waits = stands(w); pageOf(hub.asks[0], NEXT()); await pass(w, 100); return { waits, line: w.v._messages.find((m) => m.line === 82)?.srcLine ?? null, el: w.card(82)?.dataset.line ?? null, at: w.at(80), out: w.v._gapOut?.size ?? 0 }; };
  const good = await lines(ChatView), red = await lines(await viewWithout('untold', [['      for (const met of this._gapOut || []) met(id, { srcLine: line });\n', '']])), half = await lines(await without('as-edits', [['else if (Number.isInteger(fields?.srcLine)) this._onLinesOp({ lines: { [id]: fields.srcLine } }); ', '']]));
  ok(good.waits && good.line === 1082 && good.el === '1082' && near(good.at, -25) && good.out === 0, 'the word is held with the rest, and the page that is laid wears its line, on the card and on its element', good);
  ok(red.waits && red.line === null && red.el === null, 'RED (the asks on their way are not told): it is spent on the newest cards, and nobody says it again', red);
  ok(half.line === 1082 && half.el === null, 'RED (taken for an edit): the element says no line', half);
});
await leg('§6 the queue at its cap', async () => {
  const full = async (Of, home) => { const w = await begun(Of); if (home) { mark(w, 81, 5, 20); pageOf(hub.asks[0], NEXT()); await pass(w, 300); } for (let i = 0; i < 10000; i++) live(w, 11 + i, { op: 'edit', id: 'none', fields: {} }); const at = { stands: stands(w), asked: w.v.reattached }; live(w, 10011, { op: 'edit', id: 'none', fields: {} }); const now = { picture: !!w.v._picture, asked: w.v.reattached, poisoned: !!w.v._seqPoisoned }; await pass(w, 200); return { at, now, reader: w.at(80), lost: w.seen.said.includes(LOST), end: w.end() }; };
  const good = await full(ChatView, false), page = await full(ChatView, true), red = await full(await (async () => (await copyOf(VIEW_JS, 'nocap', [['if (this._picture) this._layPicture(\'full\'); return; }', 'return; }']])).ChatView)(), false);
  ok(good.at.stands && good.at.asked === 0 && !good.now.picture && good.now.asked === 1 && good.now.poisoned && good.lost && good.end, 'ten thousand operations are held; the next one ends the picture in order: the new list and what was held are laid, the list is asked for anew at once, and a place that is not in it is given up by its one sentence, never in silence', good);
  ok(!page.now.picture && page.now.asked === 1 && page.reader === -25 && !page.lost, '…and where the page was home already the reader stands on their card', page);
  ok(red.now.picture && red.now.asked === 0, 'RED (the picture not told): it stands on, and what comes is dropped', red.now);
});
await leg('§6 an answer half given', async () => {
  const odd = { 198: { permission: { requestId: 'ask-1' }, status: 'pending', role: 'tool', toolCallId: 'toolu_q' } }, next = () => talk(LATER, { odd });
  const give = async (Of) => {
    const w = windowAt(Of, talk(200, { odd })), el = w.card(198); el.querySelector('.chat-ask-form').value = 'half an ans'; await attach(w, answerOf(next(), 2)); pageOf(hub.asks[0], next()); await pass(w, 100); const away = !w.card(198) && !el.isConnected && w.at(80) === -25;
    const p = w.v.jumpToBottom(); await flush(); pageOf(hub.asks.at(-1), next()); await p; await pass(w, 400); const now = w.card(198); return { away, same: now === el, value: now?.querySelector('.chat-ask-form')?.value ?? null, asks: w.list.querySelectorAll('.chat-ask-form').length };
  };
  const good = await give(ChatView), red = await give(await placeWithout('aside', [['this._placeAsks = waits || wait.length ? wait : null;', 'this._placeAsks = waits ? wait : null;']]));   // stale-pins: kept — the red copy's own text
  ok(good.away && good.same && good.value === 'half an ans' && good.asks === 1, 'a question at the end that they were answering is not on the page of where they read: it is kept aside, and stands again as they left it when they come back to the end', good);
  ok(red.value === '', 'RED (dropped with the old cards): another box, and nothing in it', red);
});
await leg('§6 a page of folded steps', async () => {
  // around their card the new page holds steps alone, which fold: two lines and the card, where the pane has six hundred pixels
  const odd = Object.fromEntries(Array.from({ length: 70 }, (_, k) => [50 + k, { step: true }]).filter(([i]) => i !== 80)), next = () => talk(LATER, { odd });
  const over = {
    async _extendBottom() { this.downs = (this.downs || 0) + 1; this._loadingHistory = true; for (const m of next().slice(this._windowEnd, this._windowEnd + 40)) this._onCreateMessage(m); this._loadingHistory = false; this._windowEnd += 40; this._updateRuns(); },
    async _extendTop() { this.tops = (this.tops || 0) + 1; const first = this._messageList.children[0], st = this._messageList.scrollTop; let h = 0; for (const m of next().slice(this._windowStart - 40, this._windowStart).filter((x) => !x.step)) { const el = new El('div', m.h, 'chat-msg'); el._rawMsg = m; el.seen = true; el.dataset.msgId = m.id; this._messageList.insertBefore(el, first); h += m.h; } this._windowStart -= 40; this._messageList.scrollTop = st + h; },
  };
  const folds = async (Of) => { const w = farDown(Of, over); await attach(w, answerOf(next(), 2)); pageOf(hub.asks[0], next()); const seen = []; await flush(); for (let i = 0; i < 30; i++) { run(4); await flush(); if (!w.v._picture) seen.push(w.at(80)); } await pass(w, 2500); return { seen: [...new Set(seen)], then: w.at(80), room: w.list.style.paddingTop + w.list.style.paddingBottom, left: !!w.v._room, tops: w.v.tops || 0, downs: w.v.downs || 0, traced: w.seen.traces.filter(([x]) => x === 'place:room').map(([, m]) => m) }; };
  const good = await folds(ChatView), red = await folds(await placeWithout('noroom', [['(this._laying?.page || place.asked) && this._roomFor(at, top)', 'false && this._roomFor(at, top)']]));
  ok(good.traced.length === 1 && good.traced[0].above === 170 && good.traced[0].below === 150 && good.seen.join() === '200' && near(good.then, 200), 'the page folds to less than a view, and their card could not stand where it stood: empty room holds its place on both sides, in every picture, and the cards that come above it push nothing', good);
  ok(good.tops === 1 && good.downs === 1 && good.room === '' && !good.left, 'the pages below and above are asked for by themselves, once each, and the room is gone when they are there', good);
  ok(!red.seen.includes(200), 'RED (no room): the card jumps to the top of the pane', red);
});

await leg('§6 what the page said meanwhile', async () => {
  const says = async (Of, how) => { const w = await begun(Of), row = w.list.appendChild(new El('div', 30, 'chat-msg chat-msg-system')); await how(w); await pass(w, 100); return { there: w.list.children.at(-1) === row, picture: !!w.v._picture, fresh: !w.list.children.some((el) => w.old.has(el)) }; };
  const page = async (w) => { pageOf(hub.asks[0], NEXT()); await pass(w, 50); }, door = async (w) => { w.v._noteUserNav('jumpToBottom'); }, newer = async (w) => { await attach(w, answerOf(NEXT(), 3, { messages: NEXT().slice(-150) })); };
  const good = [await says(ChatView, page), await says(ChatView, door), await says(ChatView, newer)], red = [await says(await without('unsaid', [['this._gapOut?.delete(met); this._sayAgain(said); }', 'this._gapOut?.delete(met); }']]), page), await says(await without('unsaid2', [['      if (!said.length) return false;\n', '      return false;\n']]), newer)];
  ok(good.every((x) => x.there && !x.picture && x.fresh), 'a sentence of the page\'s own among the old cards (the session ended, a message never reached it) stands below the new ones: after the page, after a door, after a newer answer that holds their card', good);
  ok(red.every((x) => !x.there), 'RED (swept with the old cards): nobody reads it', red);
});
await leg('§6 a page nobody pressed for', async () => {
  const gap = { _gapQueryBase: () => 'backend=claude&backendSessionId=conv' }, fails = async (road, o) => { const w = windowAt(ChatView, talk(200), { over: { _gapQueryBase: () => 'backend=claude&backendSessionId=conv', _dropWheelCarry() { }, _liftLoadLock() { this._loading = false; } } }); Object.assign(w.v, road === '_loadLaterGap' ? { _teleported: true, _gapCursorDown: 10 } : { _windowEnd: 180 }); const p = w.v[road](...(road === '_loadLaterGap' ? [o] : [50, o])); await flush(); hub.asks.find((a) => a.open)?.fail(); await p; await pass(w, 50); return w.seen.said.filter((x) => /^Couldn/.test(x)).length; };
  const got = [await fails('_extendBottom', { quiet: true }), await fails('_extendBottom', {}), await fails('_loadLaterGap', { quiet: true }), await fails('_loadLaterGap', {}), await fails('_extendTop', { quiet: true }), await fails('_extendTop', {})], seek = read(SEEK_JS);
  ok(got.join() === '0,1,0,1,0,1' && seek.split("${auto || quiet ? '' : '&press=1'}").length === 3 && !seek.includes("${auto ? '' : '&press=1'}"), 'a page the empty room asked for and did not get writes no row, and is no press of a person\'s; the same page asked for by a scroll says so', got);   // stale-pins: kept — asked to be gone
  // the road each side of the empty room is filled by: of a page that was read by line, by line
  const fills = async (Of) => { const all = []; for (const o of [{}, { _teleported: true }]) { const went = [], w = windowAt(Of, talk(200), { over: { ...gap, _roomShrinks() { }, _installSeekSentinel: () => new El('div'), _extendTop(n, x) { went.push(`top ${x.quiet}`); }, _extendBottom(n, x) { went.push(`bottom ${x.quiet}`); }, _loadLaterGap(x) { went.push(`later ${x.quiet}`); }, _loadEarlierGap(m, b, x) { went.push(`earlier ${x.quiet}`); } } }); const R = w.v._room = { gen: w.v._windowGen, above: 100, below: 100, top: 0, bottom: 0 }; Object.assign(w.v, o); await w.v._fillRoom(R); all.push(went.join()); } return all.join(' | '); };
  const sides = await fills(ChatView), byPlace = await fills(await without('fillbyplace', [['if (!this._teleported) await this._extendTop(50, { quiet });', 'if (true) await this._extendTop(50, { quiet });']]));
  ok(sides === 'bottom true,top true | later true,earlier true' && byPlace === 'bottom true,top true | later true,top true', 'empty room is filled by the road the page was read by, quiet on both sides: by place, by line; RED (always by place): the pages above a page read by line are asked for by a number it does not have', { sides, byPlace });
  // an act that stays among these cards, while the room stands
  const stays = async (Of) => { const odd = Object.fromEntries(Array.from({ length: 70 }, (_, k) => [50 + k, { step: true }]).filter(([i]) => i !== 80)), next = talk(LATER, { odd }), hangs = () => new Promise(() => { }), w = farDown(Of, { _extendTop: hangs, _extendBottom: hangs }); await attach(w, answerOf(next, 2)); pageOf(hub.asks[0], next); await pass(w, 100); const was = w.at(80), room = !!w.v._room; w.v._placeOver('runBar'); const now = w.at(80); w.v._loading = true; w.v._onLateCard({ id: 'win:b:2' }, { at: 10, before: null }); w.v._loading = false; w.v._roomShrinks(); return { was, room, now, left: !!w.v._room, late: w.at(80) }; };
  const good = await stays(ChatView), red = await stays(await placeWithout('allroom', [['this._roomShrinks(this._isDoor?.(via) !== false);', 'this._roomShrinks(true);']]));
  ok(good.room && good.was === 200 && good.now === 200 && good.left && red.now !== 200, 'a press that stays among these cards takes no room from above them; RED (all of it at once): the text jumps up', { good, red });
  const jumps = await stays(await viewWithout('lateroom', [['if (this._room) this._room.gen = this._windowGen; }', '}']]));
  ok(good.late === 200 && jumps.late !== 200, 'a card of the past is placed above while a page is on its way: the room stays; RED (it is of another count now): it goes at once, and the text jumps up', { good, jumps });
});

// ── §7 ──
console.log('§7 a window drawn while nobody saw it');
const MAPS = { _probeTurns(meta) { this._chatMinimap._turnMap = meta?.turnMap || []; } }, count = (w) => w.seen.said.filter((x) => x === LOST).length;
const unseen = async (Of, { desktop = false, conv = talk(200), next = NEXT(), line = 80, over = {} } = {}) => { const w = windowAt(Of, conv, { line, over: { ...MAPS, ...over } }); w.hide(desktop); await attach(w, answerOf(next, 2)); w.asked = hub.asks.length; w.unseen = w.v._owedPlace?.place.id ?? null; w.show(desktop); await pass(w, 48); w.fresh = [...w.list.children]; return w; };
const same = (w) => w.fresh.every((el) => w.list.children.includes(el));   // the cards that stood at the show stand still
await leg('§7 behind a lost link', async () => {
  // the page that catches up lies up to 400 ms before it is drawn, so that many windows are not drawn at once: what is said in that while is said of its cards too
  const back = async (Of) => { const w = windowAt(Of, talk(200)), rnd = Math.random; Math.random = () => 0.9; let early; try { w.v._reattachCatchUp({ total: 205 }); await flush(); pageOf(hub.asks[0], NEXT()); await pass(w, 100); early = !w.card(203); live(w, 6, { op: 'lines', lines: { 'win:u:rec-203': 1203 } }); live(w, 7, { op: 'edit', id: 'win:u:rec-204', fields: { note: 'answered on the phone' } }); await pass(w, 500); } finally { Math.random = rnd; }
    const of = (n) => w.v._messages.find((m) => m.line === n) || {}; return { early, last: w.v._messages.at(-1).line, line: of(203).srcLine ?? null, note: of(204).note ?? null }; };
  const good = await back(ChatView), red = await back(await viewWithout('lies-outside', [[', rest: Math.random() * 400 }).then(({ messages: msgs, at }) => {', ' }).then((page) => new Promise((res) => setTimeout(() => res(page), Math.random() * 400))).then(({ messages: msgs, at }) => {']]));
  ok(good.early && good.last === 204 && good.line === 1203 && good.note === 'answered on the phone', 'a line and an edit of what was missed, said while the page lies: on its cards when they are drawn', good);
  ok(red.early && red.last === 204 && red.line === null && red.note === null, 'RED (it lies outside its ask): both pass it by', red);
});
await leg('§7 shown again', async () => {
  const shows = async (Of, desktop) => { const w = await unseen(Of, { desktop }), at = { hidden: w.asked, owed: w.unseen, ask: hub.asks[0]?.at ?? null, end: w.end(), pinned: w.v._pinned, said: count(w), old: w.fresh.some((el) => w.old.has(el)) };
    live(w, 11, { op: 'create', message: card(205) }); await pass(w, 32); at.alive = w.v._messages.at(-1).line === 205 && w.end(); live(w, 12, { op: 'edit', id: 'win:u:rec-85', fields: { late: 1 } }); live(w, 13, { op: 'lines', lines: { 'win:u:rec-86': 1086 } }); if (hub.asks[0]) pageOf(hub.asks[0], NEXT()); await pass(w, 32);
    return { ...at, at: w.at(80), then: (await pass(w, 3000)).at(80), total: w.v._total, last: w.v._windowEnd, late: w.v._messages.find((m) => m.line === 85)?.late ?? null, line: w.card(86)?.dataset.line ?? null, saidThen: count(w), asks: hub.asks.length, picture: !!w.v._picture, follows: w.v._pinned }; };
  const good = [await shows(ChatView, false), await shows(ChatView, true)], rec = (x) => x.hidden === 0 && x.owed === 'win:u:rec-80';
  ok(good.every((x) => rec(x) && x.ask === 60 && x.end && x.pinned && x.said === 0 && !x.old), 'hidden by a tab or by a desktop, drawn anew out of sight: nothing is asked till its show; then it stands at its newest messages, says nothing, and the page around their card is asked for', good);
  ok(good.every((x) => x.alive), 'the window is alive meanwhile: a message that comes is drawn at its end', good);
  ok(good.every((x) => near(x.at, -25) && near(x.then, -25) && x.saidThen === 0 && x.asks === 1 && !x.picture && !x.follows && x.total === 206 && x.last === 110), 'the page is home: their own card where it stood, two seconds later too; one ask, no word of a lost place', good);
  ok(good.every((x) => x.late === 1 && x.line === '1086'), 'an edit of a card on that page, told while it was on its way, is on the card, and so is a line', good.map((x) => [x.late, x.line]));
  const never = await shows(await placeWithout('nolive', [["      if (this._placeTry('sought', () => this._askForPlace?.(owed))) return;", '      if (false) return;']]), false), deaf = await shows(await without('nomet', [['      (this._gapOut || (this._gapOut = new Set())).add(P.met);\n', '']]), false);
  ok(never.asks === 0 && never.saidThen === 1 && never.then === null, 'RED (nobody asks at the show): the newest messages and the sentence', never);
  ok(deaf.late === null && deaf.line === null && near(deaf.at, -25), 'RED (neither kept for the page): its cards stand without them', deaf);
  // a long conversation, whose minimap shows the whole file: its rows name lines, and no places in the list
  const long = thin(STEPS(420)), far = async (Of) => { const w = await unseen(Of, { conv: STEPS(), next: long, line: 250,   // eighty messages came since: none of the cards it knew is among the newest fifty
      over: { _probeTurns(meta) { this._chatMinimap._turnMap = (meta?.turnMap || []).map(({ startIdx, ...row }) => ({ ...row, line: startIdx * 3 })); } } }), ask = hub.asks[0]; if (ask) pageOf(ask, long); await pass(w, 100); return { ask: ask?.at ?? null, at: w.at(250) }; };
  const turns = await far(ChatView), rows = await far(await placeWithout('nomap', [['if (this._owedPlace && msg?.turnMap?.length) this._owedPlace.map = msg.turnMap;', '']]));
  ok(turns.ask === 170 && near(turns.at, -25) && rows.ask === 230, 'the list lost sixty cards before their turn, and the minimap shows the whole file: the page is asked for by the turns the answer named; RED (the minimap\'s rows taken): its old position', { turns, rows });
});
await leg('§7 what ends it', async () => {
  const wheels = async (Of) => { const w = await unseen(Of); w.wheel(w.list.scrollTop - 900); await flush(); const st = w.list.scrollTop, cut = hub.asks[0].cut; if (hub.asks[0].open) pageOf(hub.asks[0], NEXT()); await pass(w, 400); return { cut, same: same(w), stood: Math.abs(w.list.scrollTop - st) < 2, said: count(w), owed: !!w.v._owedPlace, picture: !!w.v._picture, asks: hub.asks.length }; };
  const good = await wheels(ChatView), red = await wheels(await without('deaf', [['_handOver(P) { return this._owedPlace !== P.owed || P.owed.held || this._placeTouched(P.since); }', '_handOver() { return false; }']]));
  ok(good.cut && good.same && good.stood && good.said === 1 && !good.owed && !good.picture && good.asks === 1, 'they turn the wheel among the newest cards: they read here now, the ask is called off, and the one sentence is said, once', good);
  ok(!red.same, 'RED (their hand not heard): the page is laid over the cards they read', red);
  const w = await unseen(ChatView); w.v._lastUserScrollAt = clock.now; pageOf(hub.asks[0], NEXT()); await pass(w, 100);
  ok(same(w) && count(w) === 1 && !w.v._picture && !w.v._owedPlace, 'a press that moves nothing: the same, when the page comes', { said: w.seen.said });
  const doors = async (word) => { const x = await unseen(ChatView); x.v._noteUserNav(word); const at = { picture: !!x.v._picture, owed: !!x.v._owedPlace, cut: hub.asks[0].cut, same: same(x) }; await pass(x, 400); return { ...at, said: count(x) }; };
  const all = [await doors('jumpToAsk'), await doors('jumpToBottom')], here = await doors('runBar');
  ok(all.every((x) => !x.picture && !x.owed && x.cut && x.same && x.said === 0), 'a door: the ask is called off, the cards that stand are the new list\'s and stay, and no word of a lost place', all);
  ok(!here.picture && !here.owed && here.cut && here.same && here.said === 1, 'a press that names one of these cards: they read here now, and the one sentence says so', here);
  const chip = async (Of) => { const x = await unseen(Of); x.v._pendingAsks = []; try { await x.v.jumpToPendingAsk(); } catch { /* the toast has no page to stand on */ } await flush(); const ask = hub.asks[1]?.at ?? null; if (hub.asks[1]) pageOf(hub.asks[1], NEXT()); await pass(x, 100); return { cut: hub.asks[0].cut, ask, at: x.at(80), said: count(x), owed: !!x.v._owedPlace }; };
  const missed = await chip(ChatView), stuck = await chip(await without('stuck', [["else if (why === 'door') { this._owedPlace = null; this._place = null; this._placeTry('open', () => this._openAgain(false, true)); }", "else if (why === 'door') return true;"]]));
  ok(missed.cut && missed.ask === 60 && near(missed.at, -25) && missed.said === 0 && !missed.owed && stuck.ask === null && stuck.owed, 'the chip pressed meanwhile, and nothing is left to answer: their page is asked for again, and they stand where they read; RED (the place left owing): they stay at the end, and are told of a lost place some other day', { missed, stuck });
  // the newest fifty fold to three lines: a wheel moves nothing there, and no scroll tells of it
  const folded = async (Of) => { const odd = Object.fromEntries(Array.from({ length: 48 }, (_, k) => [156 + k, { step: true }])), x = await unseen(Of, { next: talk(LATER, { odd }) }); x.v._notePositioning('wheel'); void x.v._extendTop(); await flush(); return { picture: !!x.v._picture, cut: hub.asks[0].cut, page: hub.asks[1]?.at ?? null, said: count(x) }; };
  const turned = await folded(ChatView), still = await folded(await without('deafwheel', [["if (P?.drawn && this._handOver(P)) this._laySought(P, 'hand'); ", '']]));
  ok(!turned.picture && turned.cut && turned.page === 105 && turned.said === 1 && still.picture && still.page === null, 'the newest cards fold to less than a view, and they turn the wheel: it ends the wait, the sentence is said, and the older page is asked for; RED (a scroll alone is heard): nothing for up to eight seconds', { turned, still });
  const outruns = async (Of) => { const x = await unseen(Of); live(x, 11, { op: 'move', id: 'win:u:rec-90', before: 'win:u:rec-70' }); pageOf(hub.asks[0], NEXT()); await pass(x, 32); const again = hub.asks[1]?.at ?? null; if (hub.asks[1]) pageOf(hub.asks[1], NEXT()); await pass(x, 100); return { again, asks: hub.asks.length, at: x.at(80), said: count(x) }; };
  const moved = await outruns(ChatView), old = await outruns(await without('drawnonce', [["this._handOver(P) || !this._pageOutrun(P)) this._laySought(P, P.ends); return; }", 'true) this._laySought(P, P.ends); return; }']]));
  ok(moved.again === 60 && moved.asks === 2 && near(moved.at, -25) && moved.said === 0 && old.asks === 1, 'a card is moved while their page is read: it is asked for once more; RED: a page whose places are not the list\'s any more', { moved, old });
  const late = async (Of) => { const x = await unseen(Of); await pass(x, 7300, 50); const before = { said: count(x), picture: !!x.v._picture }; await pass(x, 1200, 50); return { before, said: count(x), picture: !!x.v._picture, end: x.end(), pinned: x.v._pinned, cut: hub.asks[0].cut, same: same(x), asks: hub.asks.length }; };
  const bound = await late(ChatView);
  ok(bound.before.picture && bound.before.said === 0 && !bound.picture && bound.said === 1 && bound.end && bound.pinned && bound.cut && bound.same && bound.asks === 1, 'no page within eight seconds: they stand at the newest messages, and the one sentence says why', bound);
  const lost = await begun(); await pass(lost, 9000, 50); const once = hub.asks.length;
  ok(once === 1 && count(lost) === 1 && !lost.v._picture, 'the old cards stood the eight seconds for nothing: nothing is asked a second time over the new ones', { once, said: lost.seen.said });
  const oddly = await begun(await placeWithout('again', [["sought: !!this._laying && this._laying.why !== 'hidden' }", 'sought: false }']])); await pass(oddly, 9000, 50);
  ok(hub.asks.length === 2 && !!oddly.v._picture, 'RED (that it was asked for is not kept): eight seconds more, for the same page', { asks: hub.asks.length });
});
await leg('§7 hidden again, and drawn again', async () => {
  const w = await unseen(ChatView); w.hide(); const gone = { picture: !!w.v._picture, cut: hub.asks[0].cut, owed: w.v._owedPlace?.place.id ?? null }; await pass(w, 9000, 50); const quietly = hub.asks.length, said = count(w); w.show(); await pass(w, 48); const again = hub.asks[1]?.at ?? null; if (hub.asks[1]) pageOf(hub.asks[1], NEXT()); await pass(w, 100);
  ok(!gone.picture && gone.cut && gone.owed === 'win:u:rec-80' && quietly === 1 && said === 0 && again === 60 && near(w.at(80), -25) && count(w) === 0, 'hidden while its page is on its way: the ask is called off, nothing is said to nobody, and the next show asks again', { gone, quietly, said, again, at: w.at(80) });
  const x = await unseen(ChatView); await attach(x, answerOf(talk(207), 3)); const anew = { cut: hub.asks[0].cut, asks: hub.asks.length, at: hub.asks.at(-1).at, fresh: !same(x), said: count(x) }; pageOf(hub.asks.at(-1), talk(207)); await pass(x, 100);
  ok(anew.cut && anew.asks === 2 && anew.at === 60 && anew.fresh && anew.said === 0 && near(x.at(80), -25) && x.v._total === 207, 'the hub begins again once more while the page is on its way: the window is drawn from the newer answer, and their card is asked for in that list', { anew, at: x.at(80), total: x.v._total });
  const holed = async (Of) => { const y = await unseen(Of, { over: { _reorderStale() { this.healed = (this.healed || 0) + 1; } } }); y.v._fillHole('a message was missed'); return y.v.healed || 0; };
  ok(await holed(ChatView) === 1 && await holed(await viewWithout('nohole', [['_fillHole(why) { if (this._picture && !this._picture.drawn) return;', '_fillHole(why) { if (this._picture) return;']])) === 0, 'a message missed meanwhile is fetched at once, for these cards are the list\'s; RED (waited for, as under old cards): it is not');
});
await leg('§7 the link goes while its page is on its way', async () => {
  const cut = async (Of, act, back) => { const w = await unseen(Of); w.v._disconnected = true; act(hub.asks[0]); await pass(w, 20000, 100); const apart = { picture: !!w.v._picture, asks: hub.asks.length, said: count(w) }; w.v._disconnected = false; await back(w); const again = hub.asks[1]?.at ?? null; if (hub.asks[1]?.open) pageOf(hub.asks[1], NEXT()); await pass(w, 100); return { apart, again, at: w.at(80), said: count(w) }; };
  const later = (w) => pass(w, 1100, 50), told = async (w) => { w.v._pictureBack(); await flush(); }, good = [await cut(ChatView, (a) => a.fail(), later), await cut(ChatView, () => { }, later), await cut(ChatView, (a) => a.fail(), told)];
  ok(good.every((x) => x.apart.picture && x.apart.asks === 1 && x.apart.said === 0), 'a phone shown again in the moment its link comes back: the ask is lost, or is never answered. As long as there is no link nothing is asked and nothing is given up', good);
  ok(good.every((x) => x.again === 60 && near(x.at, -25) && x.said === 0), 'the link is back: the page is asked for within a second, or at once where the hub says that it had every operation since', good);
  ok(/_applyHeldResume\(msg\); this\._pictureBack\?\.\(\);\n\s+return;/.test(read(VIEW_JS)), 'the answer that brings the missed operations alone tells it so, behind them');
  const deaf = await cut(await without('nowatch', [['if (this._linkLost()) { P.failed = false; this._pictureBound(P); soon(); return; }', 'if (this._linkLost()) return;']]), (a) => a.fail(), later);
  ok(deaf.again === null, 'RED (the link looked at once, and no more): it is back, and nobody asks', deaf);
});
await leg('§7 an answer half given', async () => {
  const odd = { 198: { permission: { requestId: 'ask-1' }, status: 'pending', role: 'tool', toolCallId: 'toolu_q' } }, conv = () => talk(200, { odd }), next = () => talk(LATER, { odd });
  // hidden and drawn anew: the question is among the newest cards, and stands there as they left it when their own page comes; or the chip led nowhere, and the page comes back
  const give = async (Of, how) => {
    const w = windowAt(Of, conv(), { over: MAPS }), el = w.card(198); el.querySelector('.chat-ask-form').value = 'half an ans';
    if (how === 'hidden') { w.hide(); await attach(w, answerOf(next(), 2)); w.show(); await pass(w, 48); } else { await attach(w, answerOf(next(), 2)); w.v._noteTailPress('jumpToAsk'); w.v._doorMissed(); await pass(w, 48); }
    const there = w.card(198) === el, ask = hub.asks.findLast((a) => a.open); pageOf(ask, next()); await pass(w, 100); const at = w.at(80), away = !w.card(198) && !el.isConnected;
    const p = w.v.jumpToBottom(); await flush(); pageOf(hub.asks.at(-1), next()); await p; await pass(w, 400); const now = w.card(198); return { there, ask: ask.at, at, away, same: now === el, value: now?.querySelector('.chat-ask-form')?.value ?? null, forms: w.list.querySelectorAll('.chat-ask-form').length };
  };
  const good = [await give(ChatView, 'hidden'), await give(ChatView, 'missed')], lost = await without('halfgone', [['this._keepWhatWasOpened(cards, markerOf(cards.map((c) => c.m)));   // these cards go', '// these cards go']]), red = [await give(lost, 'hidden'), await give(lost, 'missed')];
  ok(good.every((x) => x.there && x.ask === 60 && near(x.at, -25) && x.away && x.same && x.value === 'half an ans' && x.forms === 1), 'a question at the end that they were answering, and their page is laid over it: it is kept aside, and stands again as they left it when they come back to the end', good);
  ok(red.every((x) => x.value === ''), 'RED (dropped with those cards): another box, and nothing in it', red);
});
await leg('§7 a door, and what they had open where they read', async () => {
  // line 78 is a question they were answering, line 80 has a part they opened: both on the page they read alone. The chip led nowhere, or they go to that very question
  const odd = { 78: { permission: { requestId: 'ask-2' }, status: 'pending', role: 'tool', toolCallId: 'toolu_r' }, 80: { parts: ['chat-tool'] } }, conv = () => talk(200, { odd }), next = () => talk(LATER, { odd });
  const door = async (Of, hidden, goes) => {
    const w = windowAt(Of, conv(), { over: MAPS }); w.card(78).querySelector('.chat-ask-form').value = 'half an ans'; w.card(80).querySelector('details').open = true; w.go(50);
    if (hidden) { w.hide(); await attach(w, answerOf(next(), 2)); w.show(); await pass(w, 48); } else await attach(w, answerOf(next(), 2));
    let p = null; if (goes) p = w.v.jumpToIndex(78); else { w.v._noteTailPress('jumpToAsk'); w.v._doorMissed(); } await flush(); const ask = hub.asks.findLast((a) => a.open); if (ask) pageOf(ask, next()); await p; await pass(w, 300);
    return { ask: ask?.at ?? null, value: w.card(78)?.querySelector('.chat-ask-form')?.value ?? null, open: w.card(80)?.querySelector('details').open ?? null, forms: w.list.querySelectorAll('.chat-ask-form').length };
  };
  const good = [await door(ChatView, false, false), await door(ChatView, true, false)], went = [await door(ChatView, false, true), await door(ChatView, true, true)];
  ok(good.every((x) => x.ask === 60 && x.value === 'half an ans' && x.open === true && x.forms === 1), 'the chip led nowhere: they are put back where they read, their half answer stands in its box and the part they had opened is open, over old cards and in a window drawn while hidden', good);
  ok(went.every((x) => x.ask != null && x.value === 'half an ans' && x.forms === 1), 'the door led to that very question: it stands there as they left it', went);
  const gone = [await door(await placeWithout('doorshut', [[" || this._laying?.why === 'door') {", ') {']]), false, false), await door(await without('drawnshut', [['this._openAgain(false, true)', 'this._openAgain(false, false)']]), true, false), await door(await placeWithout('keptnear', [['const cards = this._placeCards().filter(({ el }) => !this._placeKeeps(el)), find = finderOf(cards.map((c) => c.m)), own', 'const cards = this._placeCards(), find = finderOf(cards.map((c) => c.m)), own']]), true, false)], shut = await door(await without('leftshut', [['this._placeOpen = L.open; ', '']]), false, false);   // stale-pins: kept — the red copy's own text
  ok(gone.every((x) => x.value === '') && shut.open === false && shut.value === 'half an ans', 'RED (let go at the door; the kept question taken for a card of the new list, beside their place; the opened part not kept for the way back): another box, and nothing in it; the part is shut', { gone, shut });
  const top = read(VIEW_JS), at = top.indexOf('\n  async _extendTop('); ok(/this\._askBack\?\.\(\);/.test(top.slice(at, top.indexOf('\n  }\n', at))), 'read up to it by the wheel: the older page asks for it as well');
});
await leg('§7 what they had open, and a history that came late', async () => {
  const conv = () => talk(200, { odd: { 80: { parts: ['chat-tool'] } } }), next = () => talk(LATER, { odd: { 80: { parts: ['chat-tool'] } } });
  const opens = async (Of) => { const w = windowAt(Of, conv(), { over: MAPS }); w.card(80).querySelector('details').open = true; w.go(50).hide(); await attach(w, answerOf(next(), 2)); w.show(); await pass(w, 48); pageOf(hub.asks[0], next()); await pass(w, 100); return { at: w.at(80), open: w.card(80)?.querySelector('details').open ?? null, kept: !!w.v._placeOpen }; };
  const good = await opens(ChatView), red = await opens(await placeWithout('shut', [['this._openAgain(waits || this._placeStillAsked())', 'this._openAgain(waits)']]));   // stale-pins: kept — the red copy's own text
  ok(good.open === true && near(good.at, -25) && !good.kept && red.open === false, 'a part of their card that they had opened is open on the page that was asked for; RED (dropped at the redraw nobody saw): it is shut', { good, red });
  const w = windowAt(ChatView, talk(200), { over: { ...MAPS, _sayHistoryNotLoaded() { } } }); w.hide(); w.v._historyNotShown = true; await attach(w, answerOf(NEXT().slice(-6), 2, { totalCount: 6, turnMap: null, historyNotLoaded: 'not_shown' })); w.show(); await pass(w, 100); const few = { asks: hub.asks.length, owed: !!w.v._owedPlace, said: count(w) };
  w.v._historyNotShown = false; await attach(w, answerOf(NEXT(), 3)); const ask = hub.asks[0]?.at ?? null; if (hub.asks[0]) pageOf(hub.asks[0], NEXT()); await pass(w, 100);
  ok(few.asks === 0 && few.owed && few.said === 0 && ask === 60 && near(w.at(80), -25) && count(w) === 0, 'the hub hands the few cards it has: nothing is asked. Its whole history comes, without their card among the newest: their page is asked for then', { few, ask, at: w.at(80) });
});

report();
