// chat-floor.js: WHERE THE HUB's LIST BEGINS, THE PAGE's HALF (E8 cut (ii), unit 12; 主开发 r16897 (2b); lane lg-vault-file) ⇒ kb-file-structure «A FLOOR, THE PAGE's HALF».
// The hub may let the oldest cards of a long conversation go (src/server/history-floor.js). Its list then begins at THE FLOOR: `at`, a position, and `line`, that card's line
// in the file. Positions do not move, and what this window has drawn stays drawn: a floor bites only at an ASK. By position it is asked for from the floor on; what is older is
// read by its lines, as the part of a long file above the loaded one always was. Without a floor (history.trimWindow is off as shipped) `_historyFloor` is null, every «past the floor»
// reads «past 0», and no road here is another than before.
// Installed on ChatView.prototype at chat-view.js's module tail, as chat-view-seek.js is.
import { t } from './i18n.js';
import { finderOf, markerOf } from './chat-place.js';
import { isSummary, isClearLine } from '../rewind-door.js';

const whole = (n) => Number.isInteger(n);

export function installChatFloor(ChatView) {
  Object.assign(ChatView.prototype, {
    // ── THE FACT: `_historyFloor` = { at, line, file, epoch } | null. Written by these two alone ──
    /** WHOLE, none = null: an attach's answer in the step that lays its cards (or finds them laid), a window's first page, a view's list. No compare: that answer is the list */
    _floorSet(floor) {
      const was = this._historyFloor || null, next = floor && whole(floor.at) && floor.at > 0 && whole(floor.line) ? { at: floor.at, line: floor.line, file: floor.file || null, epoch: Number(floor.epoch) || 0 } : null;
      if (was && next && was.at === next.at && was.epoch === next.epoch) return;   // the same one: an ask that is out was sent under it
      this._historyFloor = next;
      if (next) this._floorStands(next);
    },
    /** RAISED, never lowered: the op, and an answer to an ask of this window's own. Only a floor of the list this window is DRAWN from: its epoch says so; where no epoch was
     *  said to the window, no redraw since the ask went out (`redraws`: what was counted then) → does the window know that floor now, or a later one */
    _floorRaise(floor, redraws = null) {
      if (!floor || !whole(floor.at) || !whole(floor.line)) return false;
      if (this._drawnEpoch ? floor.epoch !== this._drawnEpoch : redraws != null && redraws !== (this._gapRedraws || 0)) return false;
      if (floor.at > this._floorAt()) { this._floorSet(floor); this._trace?.('floor', { at: floor.at, line: floor.line, ws: this._windowStart, we: this._windowEnd }); }
      return true;
    },
    _floorAt() { return this._historyFloor ? this._historyFloor.at : 0; },
    /** AT A RISE NO ASK GOES OUT, NO CARD GOES AND NO DOOR («Rewind to here» stands on the messages the list let go of: the hub keeps a row of each, src/history-rows.js). One thing is looked
     *  at again: a start the page had learned that was the floor's own (the hub says where its list begins, and the page keeps the line of POSITION 0) */
    _floorStands(floor) { if (this._gapBounds && this._gapBounds.tailStartLine === floor.line) this._gapBounds = { ...this._gapBounds, tailStartLine: null }; },
    /** …and the start an answer says while a floor stands is the floor's: what the page keeps */
    _ownStart(said) { return this._historyFloor ? this._gapBounds?.tailStartLine ?? null : said; },
    /** A REWIND WENT ABOVE THE FLOOR. Its op names the cards of the hub's list; those that left it before are said from the first one taken back up to the floor, by place (`at`, `to`: this
     *  window's own) and by line (`line`, `toLine`: one drawn by its line in the file). Struck as the cut itself does it: no notice of an earlier rewind, no compaction's summary, nothing
     *  that is struck. A card the hub said its row of (`rowAt`) is judged by that place, whatever file its page was read from. One that knows no line (a card the hub laid among them) goes with
     *  the one before it. One of another file than the list's, and with no row, stands, where a floor tells the list's file: its line says nothing here */
    _strikeAbove({ at, to, line, toLine, kind }) {
      const stands = (m) => !!m && !m.rewound && m.noticeKind !== 'rewound' && !isSummary(m) && !isClearLine(m), file = this._historyFloor?.file || null;
      (this._messages || []).forEach((m, i) => {
        if (this._windowStart + i < at || this._windowStart + i >= to || !stands(m)) return;
        m.rewound = kind;
        const el = this._elements.get(m.id); if (el) this._markRewoundEl(el, kind);
      });
      let inside = false, n = 0;
      for (const el of this._messageList?.querySelectorAll?.('.chat-gap-msg') || []) {
        const rec = this._recordOf(el);
        if (rec?.inRows === true && Number.isInteger(rec.rowAt)) inside = rec.rowAt >= at && rec.rowAt < to;
        else if (el._lineFile && file && el._lineFile !== file) { inside = false; continue; }
        else if (el.dataset.line) inside = Number(el.dataset.line) >= line && Number(el.dataset.line) < toLine;
        if (!inside || el._gapSummary || !stands(rec)) continue;
        for (const m of [el._rawMsg, el._gapRecord]) if (m) m.rewound = kind;
        this._markRewoundEl(el, kind); n++;
      }
      return n;
    },
    /** A CARD OF BEFORE THE FLOOR COMES BACK AS A CREATE AT THE LIST's END (one the hub keeps beside its list, unit 14), by its own name, and this window may have it drawn still where it stood:
     *  by its place, or on a page of the older part. ONE CARD, ONCE, and the create is never passed over for its name: every later place counts it. Where the new one is drawn now, the old one
     *  goes, the card they read held; a window by place begins one later, so that every place from the floor on is said as before (no ask names one from before it). Where it is only counted
     *  (a reader away from the end) the copy that stands is told what the new one says, as by an edit: they may have answered it there a moment ago. It goes when a page brings the new place */
    _cameBack(msg, place = null) {
      const floor = this._historyFloor; if (!floor || !msg || place?.late || msg.srcLine >= floor.line) return;
      const i = this._messages.findIndex((m) => m.id === msg.id); if (i >= 0 && this._windowStart + i >= floor.at) return;   // drawn where it stands now: the same word, twice
      const els = [...this._messageList.querySelectorAll('.chat-gap-msg')].filter((el) => el.dataset.gapId === String(msg.id) && el.dataset.line < floor.line); if (i < 0 && !els.length) return;   // …and one read from past the floor is the new card itself, read before its word came
      const counted = !this._loadingHistory && (this._teleported || (!this._pinned && this._windowEnd < this._total && !(place?.at >= floor.at && place.at < this._windowEnd)));   // as _onCreateMessage decides it
      this._renderedMsgIds.delete(msg.id);
      this._trace?.('floor:cameBack', { own: i >= 0 ? 1 : 0, pages: els.length, counted: counted ? 1 : 0 });
      if (counted) { const { id, srcLine, ...says } = msg; this._onEditMessage(id, says); return; }   // …its line stays the one it was read from
      if (i >= 0 && this._loading && !this._loadingHistory) { this._windowGen = (this._windowGen || 0) + 1; if (this._room) this._room.gen = this._windowGen; }   // a page asked by the old places drops its slab, as at a card of the past (_onLateCard)
      const leaves = i >= 0 ? [this._elements.get(msg.id)] : els;
      const go = () => { if (i >= 0) { this._dropFromWindow(msg.id, i); this._windowStart += 1; } for (const el of els) el.remove(); };
      if (this._pinned) go(); else this._withViewportAnchor(go, leaves);
    },
    /** ANOTHER LIST ANSWERED: an ask went out under a floor, and an answer that knows of none came (the program ended and the file was read afresh, a hub that began again). Its cards
     *  stand nowhere here. The window is read anew, once for one floor; → the error its asker throws, by the name every asker is silent at. A second time: said, by the asker's own row */
    _listChanged(floor) {
      const key = `${floor.epoch}/${floor.at}`, again = this._floorAnew === key;
      this._trace?.('floor:otherList', { at: floor.at, again: again ? 1 : 0 });
      if (again) return new Error(t('Couldn\'t load that part of the conversation'));
      this._floorAnew = key;
      if (this._readOnly) this._reopenForce = true; else this._seqPoisoned = true;
      this._reloadHistory();
      return Object.assign(new Error(t('This window lost its place in the history, so it is drawn again from the newest messages.')), { code: 'resident-moved' });
    },

    // ── THE OLDER PART: what lies above the list, read by its lines ──
    /** THE LINE IT BEGINS AT FOR THIS WINDOW, the one place that says it. No floor: the line of position 0. A window that begins at the floor: the floor's line. One that begins before
     *  it (drawn while the list still had those cards): one line PAST its own first card that knows a line, for one record is drawn as several cards and the cut may lie between them; the
     *  page is laid over by the names that stand here. Not a person's message where another card is there: one handed to a running turn stands behind cards of LATER lines, and
     *  what lies between would be on no page. Never past the floor's line. null: not known */
    _olderFrom() {
      const floor = this._historyFloor;
      if (!floor) return whole(this._gapBounds?.tailStartLine) ? this._gapBounds.tailStartLine : null;
      if (!(this._windowStart < floor.at)) return floor.line;
      const known = (this._messages || []).filter((m) => whole(m?.srcLine)), own = known.find((m) => m.role !== 'user') || known[0];
      return own ? Math.min(own.srcLine + 1, floor.line) : null;
    },
    /** …OR THE RECORDS IT IS ASKED BY: the topmost card drawn that has one, and some that follow it (_atRoadNames), where no line of the file as it stands is known to be the one this list begins at (`stamped` false: the hub's list
     *  was read from another file, for the program went on in a copy of it or it was replaced, before this window opened or under it). The start told then is that of a list read now: asked
     *  by it, what lies between the two would be drawn twice, or be on no page. null: the line above is this list's own, or the answer that brought it named no file (a paired machine's, whose
     *  records the hub cannot look up; an agent whose cards name none): there the line is all there is, as it was */
    _olderByRecord() { return !this._teleported && this._gapBounds?.stamped === false && this._gapStartFile ? this._atRoadNames().join(',') || null : null; },
    /** …AND ITS ROAD IS FORGOTTEN, the one place that does it: at every jump and at every trim of the window's top. How far it was read (`_gapCursor`, `_atStart`: «the file's first line was
     *  read») was said of a window that began elsewhere: kept, the next page up went on from there and passed over what lies between. A page still on its way is dropped. `from` { line, anchor }:
     *  only its first cards went, and it goes on from the card that stands first now */
    _forgetOlder(from = null) {
      this._atStart = false;
      const s = from ? this._installSeekSentinel() : this._seekSentinel; if (!s) return;   // (none where the file's first line had been read)
      s._gapBare = null;
      if (from) { s._gapCursor = from.line; s._gapAnchor = from.anchor; return; }
      s._gapCursor = null; s._gapAnchor = null; s._gapFile = null; s._gapOver = null; s._gapShort = null; s._gapRetryAt = 0; s._gapEpoch = (s._gapEpoch || 0) + 1;
    },
    /** THE WAY UP, one choice for every act that asks for older messages: by position while the window begins past the list's own begin, else the older part. A floor is the proof that there
     *  is one, so its road needs no map. `press`: a Retry, the ACT once more by the road it takes now */
    _pageUp({ press = false, count = 50 } = {}) {
      if (!this._teleported && this._windowStart > this._floorAt()) return this._extendTop(count);
      if (!this._atStart && (this._historyFloor || this._gapMinimapActive)) this._installSeekSentinel();   // (none where the first line had been read, and the pages went at a trim)
      const s = this._seekSentinel;
      if (s?.isConnected && s._gapCursor != null && s._gapCursor <= 0) { this._finishSeek(s); return; }   // …and they stand above it still (_dropGapSlab)
      if (press && s && s.isConnected) { s._gapRetryAt = 0; return this._loadEarlierGap(s, null, { auto: false, via: 'retry' }); }
      this._maybeSeekEarlier();
    },
    /** no line to begin at (a window of cards that know none): said, with the press that has a road */
    _olderUnknown(markerEl) {
      markerEl._gapRetryAt = Infinity;
      this._showHistoryStatus(t('Couldn\'t load earlier messages'), { kind: 'error', final: true, retry: () => this._scrollBtn?.click(), retryLabel: t('Go to the latest messages') });
    },

    // ── DOWN, FROM A WINDOW THAT LIES WHOLLY BEFORE THE LIST ──
    /** the list begins past this window's last card: no page by place joins it any more, and what lies between is in the file's lines alone */
    _endsBelowFloor() { return !this._teleported && !!this._historyFloor && this._windowEnd < this._historyFloor.at; },
    /** THE LINK CAME BACK, AND THE LIST BEGINS PAST THIS WINDOW: nothing is asked for, no card of the answer would stand beside one of these. Who follows the end has the window drawn anew; for a reader
     *  the count is the hub's from now on, and where the window had held the conversation's end the mark says that it does no more: the next live card is counted, never drawn below the gap */
    _missedBelowFloor(hole, press, total) {
      const known = this._total, at = this._windowEnd;
      this._catchUp = null; this._shownTo = null;
      if (whole(total) && total > known) this._total = total;
      if (hole) hole.out = false; else if (at >= known) this._missed = { at, known, out: false };
      if (press || this._pinned) this._fillHole('missed-late');
      else { this._probeTurns?.(); this._chatMinimap?.setViewport?.(this._windowStart, at, this._total); this._updatePosIndicator?.(); this._syncScrollBtn?.(); }   // the strip's own rows, for no message came
      return Promise.resolve();
    },
    /** the reader's own card, and how far it stands from the pane's edge: the first at the edge, or, where that one knows no line (a card of the hub's own has none, and it may fill
     *  the pane), the next below it in the pane that does; with none there, the nearest above, which the landing puts AT the edge, whole (chat-place.js _landPlace): what follows
     *  it was drawn by no card with a line, so nothing unread is passed over → { line, el, place } | null */
    _spotWithLine() {
      const list = this._messageList, cards = this._placeCards(), here = this._readPlace(), at = here ? cards.findIndex((c) => String(c.m.id) === here.id) : -1;
      const stands = cards.map((c) => this._standsAt(c.el)), top = (i) => stands[i].offsetTop - list.scrollTop;
      let up = -1, down = -1; cards.forEach((c, i) => { if (!whole(c.m.srcLine) || !(stands[i].offsetHeight > 0)) return; if (i < at) up = i; else if (down < 0) down = i; });
      const k = up < 0 || (down >= 0 && top(down) < list.clientHeight) ? down : up;
      if (k < 0) return null;
      return { line: cards[k].m.srcLine, el: cards[k].el, place: this._markedPlace(k === at ? here : { id: String(cards[k].m.id), top: top(k), head: stands[k] !== cards[k].el }, cards) };
    },
    /** WHO FOLLOWS THE END GOES TO THE NEWEST. EVERYBODY ELSE's NEXT STEP DOWN IS THE JUMP BY LINE TO WHERE THEY STAND: the page around their own card is read by its line, alone, with no
     *  word of a jump; home, it takes the pane in one step, their card as far from the edge as it stood. From there the window is a jumped view like any other: down to the file's end by
     *  its lines, and there the newest messages stand counted on the arrow. NEVER BY ITSELF (`quiet`): a floor that rises under a window asks for nothing. ONE AT A TIME, under the
     *  pages' own lock: a turn of the wheel downward meanwhile goes on from the landing; one upward, a jump, a redraw end it, and nothing is drawn. What they had opened in the cards is
     *  open in the new ones, before the landing measures. Landed, the pane is theirs: nothing holds the card against a throw of the finger that goes on. → was a step taken (the lock is its own then) */
    async _stepDown({ quiet = false } = {}) {
      if (this._suspended || this._loading || this._picture || this._copyStands === null || this._teleOut) return false;   // …nor over a jump that is on its way
      if (this._pinned) {   // each notch of a wheel stamps the reader's place: only a press, or the end let go of, makes this ask stale
        const nav = () => this._readerActs({ scroll: false }).join('|'), was = nav();
        if (!this._toNewest) try { this._toNewest = true; await this.jumpToBottom({ user: false, stale: () => !this._pinned || nav() !== was }); } finally { this._toNewest = false; }
        return false;
      }
      if (quiet) return false;
      const floor = this._historyFloor, list = this._messageList, spot = this._spotWithLine();
      const miss = (o) => this._showHistoryStatus(t('Couldn\'t load more messages'), { kind: 'error', about: 'below', ...o });
      const newest = { retry: () => this._scrollBtn?.click(), retryLabel: t('Go to the latest messages') }, again = { retry: () => this._extendBottom() };
      if (!spot) { this._dropWheelCarry('down', 'stepDown:noLine'); miss(newest); return false; }
      this._loading = true;
      const endLoad = this._beginHistoryLoad(t('Loading messages…')), gen = this._windowGen, redraws = this._gapRedraws, stands = () => this._standsAt(spot.el).offsetTop - list.scrollTop, stood = stands(), acts = () => this._readerActs({ scroll: false }).join('|'), acted = acts();
      this._trace?.('stepDown', { line: spot.line, we: this._windowEnd, at: floor.at });
      try {
        this._teleFileNext = floor.file; this._teleOnlyNext = {};   // handed as chat-picture.js hands them: the page alone, quietly
        const tele = await this._seekTeleport(spot.line), data = tele?.r?.ok ? tele.r.data : null, msgs = data?.messages || [];
        if (this._disposed || this._suspended || this._picture || gen !== this._windowGen || redraws !== this._gapRedraws || acts() !== acted || (stands() > stood + 1 && list.scrollHeight - list.scrollTop - list.clientHeight > 1)) return true;   // a newer act stands, or they turned back: their card stands lower (not the list's own number, which a card above that shrinks changes too), and the list is no more at its end (a pane that grew, or a phone's bounce past it, moves the card there too)
        if (data?.tailStartLine < floor.line && floor === this._historyFloor) { if (this._listChanged(floor).code !== 'resident-moved') miss(again); return true; }   // as the page up by lines
        if (tele?.landed != null && tele.landed !== spot.line) { miss(newest); return true; }   // a stretch its file holds twice is drawn at its first place: they would be led through an older part
        const find = finderOf(msgs), on = [this._spotWithLine(), spot.el.isConnected ? spot : null].find((s) => s && find(s.place.mark) >= 0);   // they may have gone on a little; their own card, never one that stands in its stead
        if (!on || (data.file && floor.file && data.file !== floor.file)) { miss(again); return true; }
        const place = { ...on.place, top: on.place.head ? on.place.top : this._standsAt(on.el).offsetTop - list.scrollTop }, px = this._wheelCarryDir === 'down' ? this._wheelCarry || 0 : 0;
        this._teleFileNext = floor.file; this._telePageNext = tele;
        const was = this._placeCards(), mark = markerOf(was.map((c) => c.m)), kept = [this._placeOpen, this._placeAsks], text = this._textKept({ cards: was, mark }); this._keepWhatWasOpened(was, mark);
        this._seekTeleport(tele.line).catch((e) => { this._loadingHistory = false; console.error('[chat] the page a step down read could not be laid', e); this._reorderStale('step-down'); });   // its page in hand, it lays it in this very step
        if (!this._teleported) { [this._placeOpen, this._placeAsks] = kept; miss(again); return true; }
        this._openRest();
        const cards = this._placeCards(), i = finderOf(cards.map((c) => c.m))(place.mark);
        if (i >= 0) this._landPlace(place, cards, i);
        this._placeLanded = null;   // the pages down hold nothing either
        if (text) this._placeTry('mark', () => this._markAgain(text));   // words they had marked are marked on the new cards
        if (px > 0) { this._addWheelCarry('down', px); this._applyWheelCarry('down', 'stepDown:carry'); }   // the hand goes on
        if (this._search?.hasHighlight) this._search.applyHighlightLayer();
        this._reportVisibleTsRange();
        return true;
      } finally {
        endLoad();
        this._dropWheelCarry('down', 'stepDown:end');
        setTimeout(() => this._liftLoadLock(), 300);
      }
    },

    /** A PRESS ON THE STRIP AT A PLACE OLDER THAN THE LIST, where the strip knows no turn at or before it: the line at that share of the older part */
    async _jumpByShare(idx) {
      const floor = this._historyFloor; if (!floor || !(idx < floor.at)) return this.jumpToIndex(idx);
      this._teleAgainNext = () => this._jumpByShare(idx);
      const el = await this._seekTeleport(Math.floor((idx / floor.at) * floor.line));
      if (el) { this._scrollElStable(el); this._reportVisibleTsRange(); } else if (this._jumpMiss === 'empty' && !this._lastTeleportRefused && !this._disposed) this._showHistoryStatus(t('Couldn\'t load that part of the conversation'), { kind: 'error', autoHideMs: 8000 });
      return !!el;
    },
  });
}
