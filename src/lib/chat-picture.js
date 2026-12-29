import { t } from './i18n.js';
import { finderOf, markerOf } from './chat-place.js';
import { NOTICE_CLASS } from './connection-notice.js';

// THE OLD CARDS STAY WHILE THE READER'S PAGE IS ON ITS WAY (主开发 r16897 (2a prime), r16940; row B-54e3). A window is drawn anew from an answer that holds
// the newest messages alone. Where a person reads further up, that answer WAITS, as it always did for up to half a second (chat-view _armViewReset): the
// window stands as it was, every operation is held in its order, and the page around the card they read is asked for: by its place in the new list, or
// by its line in the file. When that page is home, the answer, the page over it and what was held are laid in ONE task, and commit 2a lands the reader.
// Eight seconds after the last ask the answer is laid without it (2a's road 4, with its one sentence).
// No ask of a window whose reader follows the end, that is hidden, or whose card the answer holds. A window drawn anew while it was HIDDEN has no old cards:
// it is shown at its end, alive, and the same asks go out over it (_askForPlace). ⇒ docs/kb-bugfix-invariants.md «THE OLD CARDS STAY …»

const PAGE = 50, ABOVE = 20;   // a page of the list, and how much of it stands above the card it is asked for (as jumpToIndex)
const WAIT_MS = 8000;   // from the last ask sent
const RETRY_MS = 1000;   // an ask that did not reach the hub is made again, inside those eight seconds
const MOVED_MS = 22000;   // the view asks for its whole list anew: that ask's own bound (chat-view _reloadHistory, twenty seconds)
const BACK_MS = 30000, MAY_MISS = new Set(['jumpToAsk', 'needsLand']);   // the doors that say themselves that they led nowhere, and within this
const HANDS_MS = 30000;   // text is marked, or a pointer is down: so long after the last pointer or key it waits for no hand
const REST_MS = 200;   // the list has come to rest: nothing is laid under a scroll (more than the 150 ms a place is written after)
const PRESS_MS = 1000;   // …nor right behind a press: the page may have been read before it, and its card would stand unanswered till the hub's own word
const ASKS = 2;   // by the list's places, for one card; then by its line
const SAME_MS = 2000, CLOCKS_MS = 5 * 60000, TURNS = 8, IN_TURN = 15;

/** the facts of an answer that are not of the list: they are laid at once, and not again with the cards, for they have moved on since
 *  (chat-view _applyLiveMeta's own keys, and the bar's; a leg reads that method against this list) */
export const LIVE_KEYS = ['permissionNotKnown', 'chatStatus', 'goal', 'goalStatus', 'goalElapsed', 'rewindOff', 'fileCheckpoints', 'queueSupported', 'queueVerbs', 'queueNotifSteer', 'queue', 'queueKnown', 'queueHeld', 'queueModeFrom', 'remoteState', 'responseStyleLive', 'undeliveredActs', 'turnState', 'inProgressTools', 'backgroundTasks', 'pendingAsks', 'recordKinds', 'autoResume', 'spawnOrigin', 'outputStyle', 'worktree', 'draftPictures', 'folderWithout', 'folderBrings', 'asksEach'];
/** …and the operations that are not: each runs the moment it comes, and never again. WHAT STAYS IN ITS ORDER, for the cards have a part in it: the program's
 *  commands (a card that names them is drawn with the new list), the task list (it reads the newest cards), a goal (it writes its line among them), a rewind */
export const OUTSIDE = ['pending-asks', 'queue', 'queue-result', 'queue-putback', 'model-answer', 'model-facts', 'model-lock', 'served-model', 'effort', 'usage', 'background-tasks', 'record-kinds', 'left-behind', 'rewind-kept-line', 'rewind-kept-lines'];
/** …and the operations that move the places a page is counted by */
const movesPlaces = (op) => op.op === 'move' || (op.op === 'create' && !!op.before) || (op.op === 'lines' && !!op.rekeys?.length);

/** EVERY ACT A PERSON CAN REACH WHILE THE OLD CARDS STAND (r16940 (c)) stands in a table with what it names: scripts/test-chat-picture.mjs, which reads the cards'
 *  buttons and the long press's menu against it. AN ACT THAT IS STAMPED IS A DOOR: it goes somewhere in the conversation, so the new list is let in FIRST, in
 *  that very task, and the act goes on over it as ever; no door finds its card among the old ones. But these two stay among the cards on the screen */
const STAYS = new Set(['needsOpen', 'runBar']);

/** where a list of `len` cards has the reader's, by its finder → its index; or the index of the one that stands in its place, where the cards around it say
 *  that its place is in this list; or −1 */
export function holds(find, mark, len) {
  const own = find(mark); if (own >= 0) return own;
  const i = find.instead(mark), at = i >= 0 ? find.about(mark) : null;
  return at != null && at >= 0 && at < len ? i : -1;
}
const plain = (s) => String(s || '').replace(/\s+/g, ' ').trim();
/** WHERE THE NEW LIST SHOULD HAVE THE CARD: the same turn there, and as many cards behind it as here. One arm for every program: no record is asked for, and
 *  a card drawn live has none (主开发 r16897, M7). `roads.turns`: the turns around it in the old list, the nearest first ({ ts, words, n }: `n` cards
 *  before it, less than none for one below); `roads.pos`: its old position, for a list that has no map. null: older than all of the list, or nothing says */
export function seatOf(roads, map, ts = 0) {
  const rows = (Array.isArray(map) ? map : []).filter((r) => r && Number.isFinite(r.startIdx)), near = (r, u, ms) => !u.ts || !r.ts || Math.abs(r.ts - u.ts) <= ms;
  for (const u of roads.turns) {
    const w = plain(u.words), same = (r) => { const p = plain(r.preview); return !!w && !!p && (w.startsWith(p) || p.startsWith(w)); };
    const r = rows.find((x) => u.ts && x.ts && near(x, u, SAME_MS)) || rows.find((x) => same(x) && near(x, u, CLOCKS_MS)); if (r) return Math.max(0, r.startIdx + u.n);
  }
  if (!rows.length) return roads.pos;
  const before = ts ? rows.filter((r) => r.ts && r.ts <= ts) : []; if (!ts) return roads.pos;
  if (!before.length) return rows[0].startIdx > 0 ? rows[0].startIdx - 1 : null;
  const i = rows.indexOf(before[before.length - 1]); return Math.min(rows[i].startIdx + IN_TURN, rows[i + 1] ? rows[i + 1].startIdx - 1 : Infinity);
}

/** THE VIEW'S HALF, installed on ChatView.prototype at chat-view.js's tail. Its state, `_picture` (null: none stands): { live, lay() (draws the kept answer),
 *  answer, cards + mark(i) (the old cards: they do not change), place (the reader's, by its card), slab and pages (lists of the new one read so far: { start,
 *  len, find }), near / turn / line (where to ask), asks, n and out (the ask on its way, by its number), outrun (the list's places moved since it was sent), waits (the next one is
 *  made in a second), ends (why it is over; the hands may hold it), ops (a View History's: what came for the new list), stale (a newer answer begins in a moment) }. `drawn`: the other form, over cards that are drawn already: { owed (the place it is for), since, late + met (the
 *  edits told to a page on its way) }; it holds no operation, and the person's first act ends it */
export function installChatPicture(ChatView) {
  Object.assign(ChatView.prototype, {
    /** THE ANSWER IS HERE: does it wait? `lay`: how it is drawn, for a View History; a live window's stands in `_resetPending`, so every operation is held */
    _holdPicture(answer, lay = null) {
      const said = this._saidOver(this._picture), stood = this._picture?.stood || null;
      this._dropPicture();
      if (this._placeTry('picture', () => this._beginPicture(answer, lay, stood))) { this._pictureStep(); return true; }
      if (!said.length) return false;
      if (lay) lay(); else this._fullViewReset(answer);
      this._sayAgain(said);
      return true;
    },
    /** THE PAGE'S OWN SENTENCES written among the old cards («Session ended …», the messages that never reached it): they are in no list, and a redraw sweeps
     *  them. They stand below the new cards as they stood below the old ones */
    _saidOver(P) { return P?.stood ? [...this._messageList.children].filter((el) => !P.stood.has(el) && el.classList.contains('chat-msg-system') && !el.dataset.msgId && !el.dataset.gapId && el !== this._historyNotLoadedEl && !el.classList.contains(NOTICE_CLASS)) : []; },
    _sayAgain(said) { for (const el of said) this._messageList.appendChild(el); if (said.length && this._pinned) this._scrollToBottom(); },
    _beginPicture(answer, lay, stood) {
      const msgs = answer.messages, list = this._messageList;
      if (this._disposed || this._suspended || !list || !list.clientHeight || this._canPaginate === false || !msgs || !msgs.length || answer.historyNotLoaded || this._historyNotShown || this._tailHold) return false;
      if (this._followsEnd() || (this._owedPlace && !this._owedPlace.held)) return false;   // …and where a place is owed, these are not the reader's cards
      if (this._clearedAway?.(msgs, answer)) this._listOther = true;   // (row B-8656: cleared while this page was away: its cards name lines of the file before)
      const cards = this._placeCards(), mark = markerOf(cards.map((c) => c.m)), settled = Date.now() >= (this._resumeSettleUntil || 0);
      const place = this._markedPlace((settled && this._readPlace()) || this._placeNow(), cards, mark); if (!place || !place.roads) return false;
      const total = answer.totalCount || msgs.length;
      const P = { live: !lay, answer, lay: lay || (() => this._fullViewReset(this._resetPending || answer)), cards, mark, total, slab: { start: total - msgs.length, len: msgs.length, find: finderOf(msgs) }, pages: [], n: 0, out: 0, told: typeof answer.opSeq === 'number' ? answer.opSeq : -1, ops: lay ? [] : null, moved: 0, press: 0, hand: Date.now(), down: false, touch: false, rows: answer.queueKnown !== false && 'queue' in answer, ends: null, since: Date.now(), stood: stood || new Set(list.children) };
      this._pictureFor(P, this._place = place);
      if (holds(P.slab.find, place.mark, P.slab.len) >= 0 || !this._pictureNext(P)) return false;
      if (P.live) {
        // WHAT IS NOT OF THE LIST IS NEW AT ONCE: the bar, the queue, the questions, the line of the running turn
        const { opSeq, slab, leftBehind, ...facts } = answer;   // the position belongs to the cards
        if (answer.chatStatus) this.applyStatus(answer.chatStatus);
        if (answer.goal != null) { this._onGoalUpdated(answer.goal, answer.goalElapsed); if (answer.goalStatus) this._statusBar.setGoalStatus(answer.goalStatus); }
        this._applyLiveMeta(facts);
        for (const d of Array.isArray(leftBehind) ? leftBehind : []) this._sayLeftBehind(d || {});
        if (answer.isStreaming) this._onServerStreamLabel(answer.streamingLabel || t('thinking...'), answer.streamingKind || null, answer.streamingSays); else this._hideTyping();
        const kept = { ...answer }; for (const k of [...LIVE_KEYS, 'leftBehind']) delete kept[k];
        this._resetPending = kept;
        this._resetQueue = (this._resetQueue || []).map((h) => (h.epoch === this._normEpoch ? { op: this._pictureOp(h.op, P), epoch: h.epoch } : h));
      } else this._noteResidentMark?.(answer);   // its pages are pages of the new reading
      if (!P.live || this._ofAgent) this._residentGen = (this._residentGen || 0) + 1;   // …and a jump still out counts by the places of the old one (chat-view _placesVoid)
      if (this._ofAgent) { this._ofAgent = false; this._linesOf = 'agent'; }   // the new list is the hub's, whoever drew the cards that stand: its pages are asked of the hub (B-1309 step A)
      this._windowGen = (this._windowGen || 0) + 1; this._gapRedraws = (this._gapRedraws || 0) + 1;   // a page of the old list still on its way writes nothing
      this._hearHands(P);
      this._picture = P;
      this._trace?.('picture:begin', { live: P.live ? 1 : 0, total, near: P.near, turn: P.turn, line: P.line });
      return true;
    },
    /** the person's hands while it stands: a pointer or a finger that is down in this window, when they last did anything, and when they last pressed. A finger is told by
     *  its touch: where it pans, the browser takes the scroll and says that its pointer is over. What it lies on may leave the page meanwhile, and the end of the touch is
     *  told to that element alone: it is heard there too */
    _hearHands(P) {
      P.hands = new AbortController(); if (typeof document === 'undefined' || !document.addEventListener) return;
      const heard = (e) => {
        if (!P.down && !this._container?.contains(e.target)) return;   // work in another window holds nothing here
        P.hand = Date.now(); if (e.type === 'click') P.press = P.hand;
        if (e.type === 'touchstart') for (const type of ['touchend', 'touchcancel']) e.target?.addEventListener?.(type, heard, { passive: true, signal: P.hands.signal });
        if (e.touches) P.down = P.touch = e.touches.length > 0; else if (!P.touch && e.type.startsWith('pointer')) P.down = e.type !== 'pointerup' && e.type !== 'pointercancel' && e.buttons > 0;
      };
      for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchmove', 'touchend', 'touchcancel', 'click', 'keydown']) document.addEventListener(type, heard, { capture: true, passive: true, signal: P.hands.signal });
    },
    /** the cards that stand are of another file than the list that comes (a paired machine's copy landed anew: `_listOther`, step A3), or a machine's agent drew them
     *  and counted their lines (B-1309 step A): such a line is no place in that list. `_linesOf` ('agent', while an answer waits; 'copy', a live window's let go) goes with those cards (chat-place _spendPlace) */
    _linesElsewhere() { return this._copyMoved === true || this._listOther === true || this._ofAgent === true || !!this._linesOf; },
    /** what a card's place is asked by, taken while its own list stands (chat-place _markedPlace): its position and the turns around it, and its file line */
    _placeRoads(cards, i) {
      const { el, m } = cards[i], at = this._teleported ? -1 : (this._messages || []).findIndex((x) => x.id === m.id), pos = at >= 0 ? (this._windowStart || 0) + at : null;
      const mapped = pos == null ? [] : (this._chatMinimap?._turnMap || []).filter((r) => r && r.role === 'user' && Number.isFinite(r.startIdx)).map((r) => ({ ts: r.ts, words: r.preview, n: pos - r.startIdx }));
      const drawn = pos == null || mapped.length ? [] : this._messages.flatMap((x, k) => (x.role === 'user' ? [{ ts: x.ts, words: (x.content || []).map((b) => (b && b.text) || '').join(' ').slice(0, 200), n: at - k }] : []));
      const line = this._linesElsewhere() ? null : m.srcLine ?? (el.dataset.line === undefined ? null : Number(el.dataset.line));
      return { pos, turns: [...mapped, ...drawn].sort((a, b) => Math.abs(a.n) - Math.abs(b.n)).slice(0, TURNS), line: Number.isInteger(line) && line >= 0 ? line : null };
    },
    /** they read `place` now: where it is asked for, from the start; but where the eight seconds are over, nothing is asked any more */
    _pictureFor(P, place) {
      Object.assign(P, { place, asks: 0, lined: false, again: false, failed: false, ends: P.ends === 'late' ? 'late' : null, turn: seatOf(place.roads, P.answer.turnMap, place.mark.ts), line: place.roads.line });
      this._pictureNear(P);
    },
    /** …and what the lists read so far say of it, the newest first */
    _pictureNear(P) { P.near = null; for (const l of [P.slab, ...P.pages]) { const at = l.start == null ? null : l.find.about(P.place.mark); if (at != null) P.near = l.start + at; } },
    /** the next ask: a place no list read so far reaches over; then its line; null: no road is left */
    _pictureNext(P) {
      const unread = (at) => Number.isInteger(at) && at >= this._pictureFloor(P) && at < P.total && ![P.slab, ...P.pages].some((l) => l.start != null && at >= l.start && at < l.start + l.len);
      if (P.asks < ASKS) for (const at of [P.near, P.turn]) if (unread(at)) return { at };
      return !P.lined && P.line != null ? { line: P.line } : null;
    },
    /** where the list begins that is asked: the answer's that waits, or, where it is drawn already, this window's own */
    _pictureFloor(P) { return (P.drawn ? this._historyFloor : P.answer?.historyFloor)?.at || 0; },
    _pictureStep() { this._placeTry('picture', () => this._pictureLook()); },
    /** WHAT NOW? Asked at its beginning, when a page came, and when the reader moved: the newest place wins, whatever was asked for */
    _pictureLook() {
      const P = this._picture; if (!P || P.stale) return;
      if (P.drawn) { if (this._handOver(P)) { this._pictureEnds('hand'); return; } } else {
        if (this._followsEnd()) { this._pictureEnds('end'); return; }   // scrolled down to the end of the old cards: they follow
        const place = this._markedPlace(this._placeNow(), P.cards, P.mark);
        if (place && place.roads && (place.id !== P.place.id || P.ends === 'end')) this._pictureFor(P, place);   // …or they were at the end a moment ago, and came back
      }
      const has = (l) => holds(l.find, P.place.mark, l.len) >= 0;
      if (has(P.slab)) { this._pictureEnds('slab'); return; }
      if (P.pages.some(has)) { this._pictureEnds('page'); return; }
      if (P.out || P.ends || P.waits) return;   // ONE ask on its way at a time; or it is over, and waits for the hands; or the next one is made in a second
      const next = this._pictureNext(P);
      if (next) this._pictureAsk(P, next); else this._pictureEnds('lost');
    },
    /** ONE ASK, by its number, and the eight seconds from it. Nobody pressed: no row and no toast of its own, but «Loading messages…» where it takes long */
    _pictureAsk(P, { at = null, line = null }) {
      const n = P.out = ++P.n, ctl = P.ask = new AbortController();
      P.byLine = line != null; P.outrun = false; if (P.byLine) P.lined = true; else P.asks++;
      if (!P.word) P.word = this._beginHistoryLoad(t('Loading messages…'));
      if (P.failed) P.failed = false; else this._pictureBound(P);   // made again: its eight seconds go on
      this._trace?.('picture:ask', { n, at, line });
      const home = (page, e) => this._placeTry('picture', () => {
        if (this._picture !== P || P.out !== n) return;   // an older one, or nobody waits any more
        P.out = 0;
        if (e) this._trace?.('picture:miss', { n, why: e.code || e.message || String(e) });
        if (e?.code === 'resident-moved') {
          if (this._reopenForce || (P.live && this._residentMovedFor)) { P.waits = true; this._pictureBound(P, MOVED_MS); return; }   // the window asks for its list anew by itself (_residentMoved; a live one of a paired machine attaches again), and that answer takes the place of this one
          if (!P.live) { this._trace?.('picture:end', { why: 'refused' }); this._dropPicture(); return; }   // it asks no more (the third move in a minute): its row says so and has the Retry, over the cards that stand
        }
        if (e instanceof TypeError || e?.away) { P.failed = true; this._pictureAgain(P); return; }   // it did not reach the hub, or no hub was there to answer
        if (page?.len) { P.pages.push({ ...page, outrun: P.outrun }); this._pictureNear(P); }
        this._pictureLook();
      });
      (line != null ? this._pageByLine(line, ctl.signal) : this._pageByPlace(at, ctl.signal)).then((page) => home(page, null), (e) => home(null, e || new Error('no answer')));
    },
    /** the ask that came to nothing is made once more in a second, and is none of those it has. While the link is lost it waits on, and has its eight seconds from
     *  the first ask after */
    _pictureAgain(P) {
      if (P.byLine) P.lined = false; else P.asks = Math.min(ASKS, P.asks) - 1;
      const soon = () => { clearTimeout(P.retry); P.waits = true; P.retry = setTimeout(() => { if (this._picture !== P) return; if (this._linkLost()) { P.failed = false; this._pictureBound(P); soon(); return; } P.waits = false; this._pictureStep(); }, RETRY_MS); };
      soon();
    },
    /** no link to the hub: a live window is told so, a View History is not (chat-view's own listener) */
    _linkLost() { return !!this._disconnected || this.ws?.connected === false; },
    async _pageByPlace(at, signal) {
      const start = Math.max(this._pictureFloor(this._picture), at - ABOVE), { messages, at: from } = await this._fetchMessagePage(start, PAGE, { applyTotal: false, quietRefusal: true, otherList: this._picture.answer?.inList || true, signal });
      return { start: from, len: messages.length, find: finderOf(messages), messages };
    },
    async _pageByLine(line, signal) {
      this._teleOnlyNext = { signal };
      const tele = await this._seekTeleport(line), miss = tele?.r && !tele.r.ok && !signal.aborted ? tele.r : null; if (miss && (miss.away || miss.code === 'resident-moved')) throw Object.assign(new Error(miss.error || 'no answer'), { away: miss.away, code: miss.code });
      const messages = tele?.r?.ok ? tele.r.data?.messages || [] : [];
      return { start: null, len: messages.length, find: finderOf(messages), tele };
    },
    _pictureBound(P, ms = WAIT_MS) {
      clearTimeout(P.bound);
      P.bound = setTimeout(() => this._placeTry('picture', () => {
        if (this._picture !== P) return;
        if (this._linkLost()) { if (P.out) { P.out = 0; P.ask?.abort(); this._pictureAgain(P); } this._pictureBound(P); return; }   // no hub to wait for: the old cards stand, as in any window whose link is lost, till it is back
        P.ask?.abort(); P.out = 0;
        this._pictureEnds('late');
      }), ms);
    },
    /** it is over, for `why`; the hands may hold it a while */
    _pictureEnds(why) {
      const P = this._picture; P.ends = why; P.waits = false; clearTimeout(P.bound); clearTimeout(P.retry); P.word?.(); P.word = null;   // never «Loading messages…» once the page is home
      if (P.out) { P.ask?.abort(); P.out = 0; }
      this._pictureSwap();
    },
    /** NOTHING IS LAID UNDER A HAND: not under a scroll, not while text is marked or a pointer is down, till thirty seconds after the last pointer or key; nor in the
     *  second behind a press. And a question they clicked into meanwhile is where they are now; answered in that second, it is the card they read, which may still be asked for */
    _pictureSwap() {
      const P = this._picture; if (!P || !P.ends) return;
      if (P.drawn) { if (P.ends !== 'page' || P.again || this._handOver(P) || !this._pageOutrun(P)) this._laySought(P, P.ends); return; }   // these are not the reader's cards: a hand ends it
      const now = Date.now(); clearTimeout(P.swap);
      if (now - P.moved < REST_MS || now - P.press < PRESS_MS || ((P.down || this._markedText()) && now - P.hand < HANDS_MS)) { P.swap = setTimeout(() => this._placeTry('picture', () => this._pictureSwap()), REST_MS); return; }
      const at = P.ends === 'late' || P.ends === 'end' ? null : this._markedPlace(this._placeNow(), P.cards, P.mark);
      if (at?.roads && at.id !== P.place.id) { this._pictureFor(P, at); this._pictureStep(); return; }
      if (P.ends === 'page' && !P.again && this._pageOutrun(P)) return;
      this._layPicture(P.ends);
    },
    /** the page's own places moved since it was asked for (a card laid before a message that waits, a card that moved or came late, one that took its record's
     *  name): it is asked for once more, once */
    _pageOutrun(P) {
      const i = P.pages.findIndex((l) => holds(l.find, P.place.mark, l.len) >= 0), page = P.pages[i]; if (page.start == null || !page.outrun) return false;   // lines of the file do not move
      P.again = true; P.ends = null; P.pages.splice(i, 1);
      this._pictureAsk(P, { at: page.start + holds(page.find, P.place.mark, page.len) });
      return true;
    },

    /** THE SWAP, ONE TASK: the kept answer is drawn by its own road (which takes the reader's place first, and lays what was held), the page over it, and the
     *  reader is landed (chat-place _spendPlace). A door keeps no place, nor does who followed
     *  the old cards to their end */
    _layPicture(why) {
      const P = this._picture; if (!P) return false;
      if (P.drawn) return this._laySought(P, why);
      if (this._placeTimer && !this._suspended) this._notePlace();   // moved a moment ago, not written yet
      const off = why === 'door' || !!this._pinned;
      const place = off ? null : this._markedPlace(this._placeNow(), P.cards, P.mark) || P.place, has = (l) => holds(l.find, place.mark, l.len) >= 0 && !(why === 'hidden' && l.outrun);   // hidden: a page the list outran is asked for again at the show
      const page = place && !has(P.slab) ? [...P.pages].reverse().find(has) || null : null, text = off || this._suspended ? null : this._textKept(P), label = { on: !!this._typingSince, words: this._serverStreamLabel, kind: this._serverStreamKind };
      this._noteShown?.(); const shown = (this._resetQueue || []).some(({ op }) => op.op === 'create' && op.message?.role === 'user') ? null : this._shownTo || null;
      const late = [], met = (id, fields, to = null) => { late.push([id, fields, to]); };
      if (P.rows) { const waits = new Set([...(this._queue || []).map((it) => String(it?.msgId || '')), ...(this._queueHeld || [])]); for (const m of P.answer.messages) if (m.queueState === 'queued' && !waits.has(this._msgIdOf(m))) m.queueState = null; }   // the queue was laid ahead of these cards: one that waits no more does not come back as «Queued»
      this._endPicture(P); this._clearWheelCarry?.('picture'); const said = this._saidOver(P);   // a wheel turned at the top of the old cards owes the new ones nothing
      const laid = this._laying = { why, page, place, has: (mark) => holds((page || P.slab).find, mark, (page || P.slab).len) >= 0, late, ops: P.ops, past: 0 }; if (page) (this._gapOut || (this._gapOut = new Set())).add(met);
      try { P.lay(); } finally { this._laying = null; this._gapOut?.delete(met); this._sayAgain(said); }
      if (P.live) { if (label.on) this._onServerStreamLabel(label.words || t('thinking...'), label.kind || null); else this._hideTyping(); }   // the turn's line is what it was a moment ago, not what the kept answer said
      if (page) {
        this._shownTo = shown;   // the newest messages were never on the screen
        const came = this._total - P.total - laid.past;   // `past`: cards of the past, no new messages (chat-view _onLateCard counts them)
        if (came > 0 && !this._pinned && this._awayFromEnd()) { this._newMsgCount = came; this._scrollBtn.innerHTML = `↓ <span class="chat-scroll-badge">${came}</span>`; this._scrollBtn.classList.remove('hidden'); }
      }
      if (text) this._placeTry('mark', () => this._markAgain(text));
      this._trace?.('picture:end', { why, page: page ? (page.start == null ? 'line' : 'place') : null, ms: Date.now() - P.since });
      return true;
    },
    /** the page over the answer's own cards, in the same task: nobody sees those. Then the edits and the lines that were held, on this page's cards: it may be older than they */
    _pageOverSlab() {
      const { page, late, ops } = this._laying || {};
      for (const op of (ops || []).splice(0)) try { this._onOp(op); } catch (e) { console.error('[chat] an op held for the list failed to apply', e); }   // a View History's, on the list they were counted in
      if (!page) return;
      const drawn = page.tele ? (this._telePageNext = page.tele, this._seekTeleport(page.tele.line)) : this.jumpToIndex(page.start, { page, land: () => { } });
      Promise.resolve(drawn).catch((e) => { this._loadingHistory = false; this._seqPoisoned = true; console.error('[chat] the reader\'s page could not be drawn', e); });
      for (const [id, fields, to] of late.splice(0)) { if (to) this._rekeyCard(id, to); else if (Number.isInteger(fields?.srcLine)) this._onLinesOp({ lines: { [id]: fields.srcLine } }); else if (fields && !fields.movedOn) this._onEditMessage(id, fields); }
    },

    /** A WINDOW DRAWN WHILE NOBODY SAW IT, or before its history came: the reader's cards are gone, the newest stand, and their own is not among them. The
     *  window stands at its end as one that follows it, alive, and the page around their card is asked for by the same roads. Home, it is laid as a jump's
     *  page is, and a question half answered here is kept through it. A turn of the wheel or a press ends it, and the one sentence says so; a door ends it without a
     *  word; hidden again, the place stays owed */
    _askForPlace(owed) {
      if (this._picture?.drawn) return true;
      if (owed.sought || !owed.place.roads || this._canPaginate === false) return false;
      const msgs = this._messages || [], late = [], P = { drawn: true, owed, lay: () => this._sayPlaceLost(), answer: { turnMap: owed.map || this._chatMinimap?._turnMap }, total: this._total, slab: { start: this._teleported ? null : this._windowStart, len: msgs.length, find: finderOf(msgs) }, pages: [], n: 0, out: 0, since: Date.now(), late, met: (id, fields, to = null) => { late.push([id, fields, to]); } };
      this._pictureFor(P, owed.place); if (!this._pictureNext(P)) return false;
      (this._gapOut || (this._gapOut = new Set())).add(P.met);
      this._setPinned(true, 'placeSought'); this._scrollToBottom();
      this._picture = P;
      this._trace?.('picture:begin', { drawn: 1, total: P.total, near: P.near, turn: P.turn, line: P.line });
      this._pictureStep();
      return true;
    },
    /** did they do anything here since: the place moved with their scroll, or a press that moved nothing? */
    _handOver(P) { return this._owedPlace !== P.owed || P.owed.held || this._placeTouched(P.since); },
    /** …and it is over: `page`, laid now; hidden or `full` (a newer answer comes): owed on; a hand: they read here; else road 4 */
    _laySought(P, why) {
      const { owed } = P; if (this._placeTimer && !this._suspended) this._notePlace();   // moved a moment ago, not written yet
      const hand = why === 'hand' || (why !== 'hidden' && why !== 'door' && this._handOver(P)), page = why === 'page' && !hand ? [...P.pages].reverse().find((l) => holds(l.find, P.place.mark, l.len) >= 0) : null;
      this._endPicture(P);
      this._trace?.('picture:end', { drawn: 1, why: hand ? 'hand' : why, page: page ? (page.start == null ? 'line' : 'place') : null, ms: Date.now() - P.since });
      if (why === 'hidden' || why === 'full' || this._owedPlace !== owed) return true;
      owed.sought = true;
      if (page) {
        const cards = this._placeCards(); this._keepWhatWasOpened(cards, markerOf(cards.map((c) => c.m)));   // these cards go: what is typed in one of them does not
        this._clearWheelCarry?.('picture'); this._noteShown?.(); this._laying = { why, page, late: P.late }; try { this._spendPlace(); } finally { this._laying = null; }
      } else if (why === 'door') { this._owedPlace = null; this._place = null; this._placeTry('open', () => this._openAgain(false, true)); }   // they chose another place
      else if (hand) { this._owedPlace = null; if (!owed.held) this._place = null; this._openRest(); this._sayPlaceLost(); } else this._settle(null);
      return true;
    },

    /** AN OPERATION COMES while it stands. One that moves the list's places outruns the page on its way. A View History has no queue: the cards of the past that are
     *  told to it (chat-view _onLateCard) are counted in the new list, and wait for it. → it waits */
    _pictureMeets(op) { const P = this._picture; if (!P) return false; if (movesPlaces(op)) this._outruns(P); if (!P.ops || op.op === 'meta') return false; P.ops.push(op); return true; },
    _outruns(P) { P.outrun = true; for (const l of P.pages) l.outrun = true; },
    /** AN OPERATION THAT IS HELD: what is not of the list runs now, once (its number stays in the queue, for the window has it); a turn that ends says so
     *  outside the window at once, and its running line goes */
    _pictureOp(op, P = this._picture) {
      if (movesPlaces(op)) this._outruns(P);
      if (P.stale || (typeof op.seq === 'number' && op.seq <= P.told)) return op;   // stale: a newer answer begins in a moment, its facts first and this one behind them
      if (op.op === 'create' && op.message?.content?.[0]?.initData?.model) {   // a turn that begins names its model: said now, for the word that corrects it, or the person's own pick, comes behind it and is said at once too (chat-view _onLiveOp does so)
        if (typeof op.seq === 'number') P.told = op.seq;
        this._placeTry('outside', () => this._liveInitModel(op.message)); return { ...op, modelSaid: true };
      }
      if (op.op !== 'meta') return op;
      const outside = OUTSIDE.includes(op.subtype); if (!outside && op.subtype !== 'turn_complete') return op;
      if (typeof op.seq === 'number') P.told = op.seq;
      if (op.subtype === 'queue') P.rows = true;
      this._placeTry('outside', () => { if (outside) this._onMeta(op); else { this._hideTyping(); this._blinkTurn(); } });
      return outside ? { op: 'seen', seq: op.seq } : { ...op, blinked: true };
    },
    /** A PAGE IS ASKED FOR while it stands (chat-view _extendTop, _extendBottom; chat-view-seek's two). Over the old cards none is: an old position is another card in the new
     *  list. Over cards that are drawn already the person's own wheel ends the wait, though it could move nothing: they read here, and the page is theirs. → none is asked */
    _pictureStops() { const P = this._picture; if (P?.drawn && this._handOver(P)) this._laySought(P, 'hand'); return !!this._picture; },
    /** A DOOR: the new list first, where the act is one */
    _letSlabIn(via) {
      const P = this._picture; if (!P || !this._isDoor(via)) return false;
      const place = P.drawn ? P.owed.place : this._markedPlace(this._placeNow(), P.cards, P.mark) || P.place;
      this._openLeft = null; this._placeTry('door', () => this._layPicture('door'));   // a card that cannot be drawn costs the act nothing
      this._leftBy = MAY_MISS.has(via) ? { place, map: P.answer.turnMap, open: this._openLeft, gen: this._windowGen, at: Date.now() } : null;
      return true;
    },
    _isDoor(via) { return !STAYS.has(via); },
    /** A DOOR THAT LED NOWHERE (nothing to answer any more, a record that is not drawn here): they stand at the newest messages, which they did not ask for.
     *  They are put back where they read, by the same asks, where they stand there still */
    _doorMissed() {
      const L = this._leftBy; this._leftBy = null;
      if (!L || this._disposed || this._suspended || this._picture || this._owedPlace || L.gen !== this._windowGen || Date.now() - L.at > BACK_MS || (this._lastPositionAt || 0) > L.at || !(this._fsbActive || this._seesTheEnd())) return;   // on its way there: a door that finds nothing says so in the very task that let the new list in
      this._owedPlace = { place: L.place, held: false, since: Date.now(), sought: false, map: L.map }; this._placeOpen = L.open; this._settlePlace();
    },
    /** A PRESS ON THE MAP names a place in the list that map was drawn for: the new list is let in, and the place is the same one there, as many cards behind the
     *  same turn (seatOf); where the new list says nothing of it (a View History's answer has no map), its own number. A number of another file is none: the
     *  turn is looked for by its time (chat-view-seek _jumpToFileTime) */
    _mapSeat(idx) {
      const P = this._picture, r = P && !P.drawn && [...(this._chatMinimap?._turnMap || [])].reverse().find((x) => x && Number.isFinite(x.startIdx) && x.startIdx <= idx); if (!r) return idx;
      const byTime = r.ts && !P.answer.turnMap?.length && this._linesElsewhere(); this._letSlabIn('minimap'); if (byTime) return { ts: r.ts };
      return seatOf({ turns: [{ ts: r.ts, words: r.preview, n: idx - r.startIdx }], pos: idx }, P.answer.turnMap, r.ts) ?? idx;
    },
    /** …and one on the map of the whole file names a line, read before the press lets the new list in: a line of another file is none either */
    _mapLine(line) { return this._picture && !this._picture.drawn && this._linesElsewhere() ? null : line; },
    /** hidden while it stands: the answer is let in now, the place stays owed to the show */
    _pictureHides() { if (this._picture) this._placeTry('picture', () => this._layPicture('hidden')); },   // a card that cannot be drawn costs the hide nothing
    /** the link was lost and is back, and the hub had every operation since: the ask it cut is made again */
    _pictureBack() { const P = this._picture; if (!P) return; if (P.out) { P.out = 0; P.ask?.abort(); P.asks = 0; P.lined = false; } P.failed = P.waits = false; clearTimeout(P.retry); this._pictureStep(); },
    /** THE HUB SAYS THE COPY IS ANOTHER FILE BY NOW (chat-view _onCopyMoved): the answer that waits is older than that word, and so is every page asked for it.
     *  The old cards stand till the next answer; over cards drawn while nobody saw them the place stays owed to it; a live window's own answer, its session
     *  ended meanwhile, is let in as at a hide */
    _pictureVoid() { const P = this._picture; if (P) this._placeTry('picture', () => { if (P.drawn) this._laySought(P, 'full'); else if (P.live) this._layPicture('hidden'); else this._dropPicture(); }); },
    /** a newer answer is about to begin its own: this one asks nothing more, and its pages are of a list that is gone */
    _pictureStale() { const P = this._picture; if (!P) return; P.stale = true; P.ends = null; P.pages = []; P.out = 0; P.ask?.abort(); clearTimeout(P.bound); clearTimeout(P.swap); clearTimeout(P.retry); },
    _endPicture(P) { if (P.met) this._gapOut?.delete(P.met); clearTimeout(P.bound); clearTimeout(P.swap); clearTimeout(P.retry); P.ask?.abort(); P.hands?.abort(); P.word?.(); P.word = null; if (this._picture === P) this._picture = null; },
    _dropPicture() { if (this._picture) this._endPicture(this._picture); },

    /** the text the person has marked in the list, or null */
    _markedText() {
      const sel = typeof getSelection === 'function' ? getSelection() : null, r = sel && sel.rangeCount && !sel.isCollapsed ? sel.getRangeAt(0) : null;
      return r && this._messageList.contains(r.startContainer) && this._messageList.contains(r.endContainer) ? r : null;
    },
    /** …by its two cards, and how many letters into each */
    _textKept(P) {
      const r = this._markedText(); if (!r) return null;
      const end = (node, off) => { const i = P.cards.findIndex((c) => c.el.contains(node)); if (i < 0) return null; const upTo = document.createRange(); upTo.selectNodeContents(P.cards[i].el); upTo.setEnd(node, off); return { mark: P.mark(i), at: upTo.toString().length }; };
      const from = end(r.startContainer, r.startOffset), to = end(r.endContainer, r.endOffset); return from && to ? { from, to, text: r.toString() } : null;
    },
    /** marked again where its cards stand now, and only where they say the same */
    _markAgain({ from, to, text }) {
      const cards = this._placeCards(), find = finderOf(cards.map((c) => c.m)), r = document.createRange();
      const spot = ({ mark, at }, last) => { const c = cards[find(mark)], walk = c && document.createTreeWalker(c.el, 4); for (let n = walk && walk.nextNode(), left = at; n; left -= n.length, n = walk.nextNode()) if (left < n.length || (last && left === n.length)) return [n, left]; return null; };
      const a = spot(from, false), b = spot(to, true); if (!a || !b) return;
      r.setStart(...a); r.setEnd(...b); if (r.toString() !== text) return;
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
    },

    /** TOO SHORT A PAGE: fifty cards may fold to a few lines, and the reader's card then cannot stand where it stood. What is missing stands there as empty room
     *  (`at` as far below the pane's edge as `top` says), while there is more to read on that side, and the pages' own rule fills it. Where it is made above, what
     *  the pane has too little of below is made as well, or the cards that come above would push the reader's down. The room goes as the cards come, and
     *  what is seen never moves: only what the list can give without it is taken away; what no card fills goes with the person's own scroll */
    _roomFor(at, top) {
      const list = this._messageList, up = top - at.offsetTop; if (up >= 1 && !this._moreOn(true)) return false;
      const cs = getComputedStyle(list), last = [...list.children].reverse().find((c) => c.offsetHeight > 0), bottom = parseFloat(cs.paddingBottom) || 0, down = list.clientHeight - top - (last.offsetTop + last.offsetHeight + bottom - at.offsetTop);
      const R = { gen: this._windowGen, above: up >= 1 ? up : 0, below: down >= 1 && (up >= 1 || this._moreOn(false)) ? down : 0, top: parseFloat(cs.paddingTop) || 0, bottom }; if (!R.above && !R.below) return false;
      this._room = R; this._roomDrawn(R); this._trace?.('place:room', { above: R.above, below: R.below });
      setTimeout(() => this._fillRoom(R), 0);
      return true;
    },
    _moreOn(above) { return above ? (this._teleported ? this._hasEarlier() : this._windowStart > this._floorAt()) : this._teleported ? Number.isFinite(this._gapCursorDown) && !(this._gapBounds?.totalLines <= this._gapCursorDown) : this._windowEnd < this._total; },
    _roomDrawn(R) { const s = this._messageList.style; s.paddingTop = R.above > 0 ? `${R.top + R.above}px` : ''; s.paddingBottom = R.below > 0 ? `${R.bottom + R.below}px` : ''; },
    _roomShrinks(all = false) {
      const R = this._room, list = this._messageList; if (!R) return;
      if (all || R.gen !== this._windowGen || this._pinned) { this._room = null; this._roomDrawn({ above: 0, below: 0 }); return; }
      const above = Math.min(R.above, Math.max(0, list.scrollTop)), below = Math.min(R.below, Math.max(0, list.scrollHeight - list.scrollTop - list.clientHeight)); if (!(above >= 1 || below >= 1)) return;
      const el = [...list.children].find((c) => c.offsetHeight > 0 && c.dataset && (c.dataset.msgId || c.dataset.gapId)), top = el ? el.offsetTop - list.scrollTop : 0;
      R.above -= above; R.below -= below; this._roomDrawn(R);
      if (el && above >= 1) this._putAt(el, top);
      if (R.above < 1 && R.below < 1) this._room = null;
    },
    async _fillRoom(R) {
      const on = () => this._room === R && !this._disposed && !this._suspended && !this._picture && R.gen === this._windowGen;
      const free = async () => { for (let n = 0; n < 60 && on() && this._loading; n++) await new Promise((go) => setTimeout(go, 50)); return on() && !this._loading; };
      const quiet = true;   // nobody pressed: a page that does not come says nothing, and a turn of the wheel asks for it
      try {
        if (R.below >= 1 && await free()) { if (!this._teleported) await this._extendBottom(50, { quiet }); else if (!this._gapDownLoading) await this._loadLaterGap({ quiet }); if (on()) this._roomShrinks(); }
        if (R.above >= 1 && await free()) { if (!this._teleported) await this._extendTop(50, { quiet }); else await this._loadEarlierGap(this._installSeekSentinel(), null, { auto: false, via: 'place', quiet }); if (on()) this._roomShrinks(); }
      } catch (e) { this._trace?.('place:roomLeft', { why: (e && e.message) || String(e) }); }
    },
  });
}
