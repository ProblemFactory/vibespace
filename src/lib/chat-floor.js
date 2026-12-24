// chat-floor.js: WHERE THE HUB's LIST BEGINS, THE PAGE's HALF (E8 cut (ii), unit 12; 主开发 r16897 (2b); lane lg-vault-file) ⇒ kb-file-structure «A FLOOR, THE PAGE's HALF».
// The hub may let the oldest cards of a long conversation go (src/server/history-floor.js). Its list then begins at THE FLOOR: `at`, a position, and `line`, that card's line
// in the file. Positions do not move, and what this window has drawn stays drawn: a floor bites only at an ASK. By position it is asked for from the floor on; what is older is
// read by its lines, as the part of a long file above the loaded one always was. NOBODY SETS A FLOOR YET (unit 14): without one `_historyFloor` is null, every «past the floor»
// reads «past 0», and no road here is another than before.
// Installed on ChatView.prototype at chat-view.js's module tail, as chat-view-seek.js is.
import { t } from './i18n.js';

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
    /** AT A RISE NO ASK GOES OUT AND NO CARD GOES. Two things are looked at again: a start the page had learned that was the floor's own (the hub says where its list begins, and
     *  the page keeps the line of POSITION 0), and the «Rewind to here» of the messages the list let go of */
    _floorStands(floor) {
      if (this._gapBounds && this._gapBounds.tailStartLine === floor.line) this._gapBounds = { ...this._gapBounds, tailStartLine: null };
      for (const btn of this._messageList?.querySelectorAll?.('.chat-rewind-btn') || []) {
        const card = btn.parentNode, msg = card && this._recordOf(card);
        if (msg && this._belowFloor(msg, card.classList.contains('chat-gap-msg'))) btn.remove();
      }
    },
    /** …and the start an answer says while a floor stands is the floor's: what the page keeps */
    _ownStart(said) { return this._historyFloor ? this._gapBounds?.tailStartLine ?? null : said; },
    /** is this card older than the list? One of the window's by its place, one drawn by its line (`byLine`) by that */
    _belowFloor(msg, byLine = false) {
      const floor = this._historyFloor; if (!floor) return false;
      if (byLine) return !(msg.srcLine >= floor.line);
      const i = (this._messages || []).findIndex((m) => m.id === msg.id);
      return i >= 0 && this._windowStart + i < floor.at;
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
    /** …AND ITS ROAD IS FORGOTTEN, the one place that does it: at every jump and at every trim of the window's top. How far it was read (`_gapCursor`, `_atStart`: «the file's first line was
     *  read») was said of a window that began elsewhere: kept, the next page up went on from there and passed over what lies between. A page still on its way is dropped. `from` { line, anchor }:
     *  only its first cards went, and it goes on from the card that stands first now */
    _forgetOlder(from = null) {
      this._atStart = false;
      const s = from ? this._installSeekSentinel() : this._seekSentinel; if (!s) return;   // (none where the file's first line had been read)
      if (from) { s._gapCursor = from.line; s._gapAnchor = from.anchor; return; }
      s._gapCursor = null; s._gapAnchor = null; s._gapFile = null; s._gapMoved = false; s._gapReanchor = null; s._gapRetryAt = 0; s._gapEpoch = (s._gapEpoch || 0) + 1;
    },
    /** THE WAY UP, one choice for every act that asks for older messages: by position while the window begins past the list's own begin, else the older part. A floor is the proof that there
     *  is one, so its road needs no map. `press`: a Retry, the ACT once more by the road it takes now */
    _pageUp({ press = false, count = 50, index = false } = {}) {
      if (!this._teleported && this._windowStart > this._floorAt()) return this._extendTop(count, { index });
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
