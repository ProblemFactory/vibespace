import { t } from './i18n.js';
import { metric } from './telemetry-client.js';
import { slabFailedWords, slabCardsToDraw, slabCardsToReplace, cardMark, holdNames, rangeNoteWords, notCheckedWords, notPlacedWords, probeFailedWords, isElsewhere } from './history-causes.js';   // E1 (主开发 r7081 (b)): a cause is a code word with its own sentence
import { anchorOf, anchorable, backRoad, rowCode } from '../history-at.js';   // PURE (E7 step one, 主开发 r9141): the window's anchor — its first card that carries an id
import { askState, isWaiting } from '../helper-ask.js';   // PURE (lane S1): is a question on a card still waiting for the person (_keepOpenAsk)
import { placeId } from '../history-seam.js';   // PURE: a card's name with its own file line
import { cardElOf, placeCardOf, hitCardOf } from './chat-search.js';   // E5 (主开发 r9267 (9)): a search hit's landing compares the card's id — the one compare

// THE CARD A PERSON IS READING STAYS WHERE IT IS WHEN HISTORY ARRIVES OR SETTLES ABOVE IT; every notch moves the view exactly
// its own distance, once (主开发 r2251 / r2395; the block's hosted run, test-chat-paging gap-up-hold-1). Measured (three probes,
// Chrome 154): the first hold up into unloaded history landed a screen and a half past the card being read, for two reasons.
// (1') THE SCROLL RANGE's END: after a jump the window's content can be shorter than the viewport (blank below it); a slab
// inserted above it leaves the range ending short of the reader's place (253–301 px), so no scrollTop puts the card back —
// what the range could not give back is taken from the carried notch landing with it (_applyWheelCarry's `less`). (2) THE
// SLAB's ROWS SETTLE ABOVE THE READER after the insert (+418, +258 px), and the browser's own scroll anchoring answered SOME
// of them: ONE AUTHORITY for the slab's settle — the list opts out of the browser's anchoring (`overflow-anchor: none`, as the
// channel list does for good, B-59ff) and a ResizeObserver over every row answers each size change of a row wholly above the
// READING LINE (the line read before the latest scroll burst, for GAP_SETTLE_RECENT_MS — and past it while a row that burst brought
// into view still owes its first real measure, B-bc22) by the same delta on scrollTop, in layout px
// at every zoom: a size answer only, so a person's own scroll or jump is never fought. Every other mover answers its own
// change and hands the rest to the watch (r2922's census: _watchGapSettle). Bounded: the slab leaves the DOM, a jump or a
// teleport, a newer slab, the view's dispose, or the first scroll or settle after this ceiling from the insert (read in a
// frame and in the observer's callback: no timer) — the batch that finds it past is still answered, then the browser's
// anchoring is back.
const GAP_SETTLE_CEIL_MS = 8000;
const GAP_SETTLE_RECENT_MS = 150;   // the line read before the latest scroll burst still holds this long after it (the floor: B-bc22 holds it longer by facts)
const GAP_SETTLE_BURST_MS = 50;   // scroll moves this close together are one burst (a notch and a write it caused)

/** 主开发 r16180, TWO PLACES OF THE FILE ARE TWO CARDS. The line a drawn older card was read from, for a compare with a page of `file`: null where the card
 *  says none, or was read from another file (a history that moved: its lines are not this one's) */
const gapLineOf = (el, file = null) => (el.dataset.line && (el._lineFile || null) === (file || null) ? Number(el.dataset.line) : null);
/** …a drawn older card gives its name up to a later place of the file: its own line in its name from here on, in its record too. The hub's list holds the
 *  later place and not this one (`inList`), so its «Rewind to here» goes: pressed, it would take the conversation back to the other. The record it had is
 *  told too: a menu that is open over the card presses with that one */
function nameByPlace(el) {
  const id = placeId(el.dataset.gapId, Number(el.dataset.line));
  el.dataset.gapId = id; el.dataset.cardId = id;
  for (const k of ['_rawMsg', '_gapRecord']) if (el[k]) { el[k].inList = false; el[k] = { ...el[k], id }; }
  el.querySelector?.(':scope > .chat-rewind-btn')?.remove();
  onlyTheLater(el);
}
/** …and what is still told of a call (its progress, its question, its helper's lines) finds its card by the call's id: the later place's alone */
function onlyTheLater(el) { if (/@L\d+$/.test(el.dataset.gapId || '')) delete el.dataset.toolId; }
/**
 * ChatView gap-seek mixin — the huge-JSONL continuous-scroll machinery
 * (sentinel, bidirectional slab loading, teleport jumps, stable-height
 * landings, visible-range reporting). Extracted from chat-view.js (2.92.0)
 * purely mechanically — see CLAUDE.md "huge sessions" for the design.
 * Installed on ChatView.prototype at chat-view.js module tail.
 */
export function installChatSeek(ChatView) {
  Object.assign(ChatView.prototype, {
    /** E1 (主开发 r7081 (b)): a failed probe's cause in its own sentence — the view's «No earlier messages» row asks it here */
    _probeFailedWords(code) { return probeFailedWords(code); },
    _installSeekSentinel() {
    if (this._seekSentinel && this._seekSentinel.isConnected) return this._seekSentinel;
    const el = document.createElement('div');
    el.className = 'chat-gap-sentinel';
    el._isSeekSentinel = true;
    this._messageList.insertBefore(el, this._messageList.firstChild);
    this._seekSentinel = el;
    this._observeHistoryGap(el);
    this._trace?.('seek:sentinel', { kids: this._messageList.childElementCount, ws: this._windowStart, tp: this._teleported ? 1 : 0 });
    return el;
  },

    _setStableHeights(stable, { recenter = true, why = '' } = {}) {
    if (this._readOnly) return; // read-only views run without c-v permanently
    const has = this._container.classList.contains('chat-no-content-visibility');
    if (stable === has) return;
    if (stable) { this._container.classList.add('chat-no-content-visibility'); this._trace?.('stableHeights', { on: 1, why }); return; }
    this._container.classList.remove('chat-no-content-visibility');
    // `recenter:false` — the caller is mid-gesture (a gap slab dropped by the
    // top trim on the way back to the tail): no jump-target re-centering here
    if (!recenter) { this._trace?.('stableHeights', { on: 0, replay: 'none', why, st: Math.round(this._messageList.scrollTop), sh: this._messageList.scrollHeight }); return; }
    // Re-enabling content-visibility collapses never-c-v-rendered elements to
    // their 80px estimate ASYNCHRONOUSLY over the next frames — scrollHeight
    // shrinks massively and scrollTop clamps, so any delta-arithmetic
    // compensation fights the browser's own scroll anchoring and loses
    // (observed: viewport yanked ~1.5s after a minimap landing). Instead:
    // re-run the proven multi-frame centering on the JUMP TARGET itself —
    // idempotent per frame, converges after the collapse settles. Skipped if
    // the user already scrolled away from the landing (don't yank them back).
    const target = this._lastJumpTargetEl;
    const jumpAt = this._lastJumpAt || 0;
    const revealAt = this._search?._lastRevealAt || 0;
    const userScrolled = (this._lastUserScrollAt || 0) > Math.max(jumpAt, revealAt);
    // Search reveals target a RANGE inside a (possibly very tall) message —
    // replay that if it's the most recent positioning; else re-center the
    // jump target element.
    const replay = userScrolled ? 'userScrolled' : (revealAt > jumpAt && this._search?._lastRevealRun) ? 'reveal' : (target && target.isConnected) ? 'target' : 'none';
    this._trace?.('stableHeights', { on: 0, replay, st: Math.round(this._messageList.scrollTop), sh: this._messageList.scrollHeight });
    if (userScrolled) return;
    // THE VIEW'S OWN REPLAY IS NOBODY'S ACT (lane needs-card-tail r5 — the reveal arm wrote _lastRevealAt + _lastNavAt, and a
    // ↓ or a send pressed in this 1.6 s window was dropped as stale): it writes its own stamp, which no reader-act predicate
    // reads (chat-view _readerActs); the replayed reveal and jump target write none of theirs
    if (replay !== 'none') this._lastReplayAt = Date.now();
    if (replay === 'reveal') this._search._lastRevealRun();
    else if (replay === 'target') this._scrollElStable(target, { replay: true });
  },

    _maybeSeekLater() {
    if (!this._teleported || this._gapDownLoading) return;
    if (this._copyStands === null) return;   // the line it would go on from is the old list's (B-1309 step A: _onCopyMoved)
    if (!Number.isFinite(this._gapCursorDown)) return;
    if (Date.now() < (this._gapDownIdleUntil || 0)) return; // at file end; back off
    if (this._foldedRow?.full && this._placeTouched?.(this._foldedRow.full) === false) return;   // eight pages of steps were read by themselves (_foldedShort): a scroll that is nobody's act asks for no ninth
    this._loadLaterGap();
  },

    /** A PAGE READ BY LINE THAT FOLDS SHORT ASKS FOR THE NEXT ONE, as the window's own two roads grow by height (chat-view _extendTop, _extendBottom). Its
     *  steps stand folded, so 2,000 lines may be one line of a head: a turn of the wheel brought that line and no more, a finger at the edge got no
     *  further scroll event, and a jump among steps landed on a pane with nowhere to go. So where less than a view stands on the side asked for
     *  and steps of this page (`els`) are folded, the next page is asked at once, eight in a row at most, and 600 lines each, as the jump's own page: the
     *  cards of one press are drawn in little pieces of time (主开发 r17530 (5)). What the wheel is still owed (`due`) waits for it. Past the eighth
     *  below, only an act of the person asks on, made since it was asked (`full`, read in _maybeSeekLater). → is the next one to be asked */
    _foldedShort(dir, els, due = 0) {
      const list = this._messageList, row = this._foldedRow || (this._foldedRow = { up: 0, down: 0 });
      const there = dir === 'up' ? list.scrollTop : list.scrollHeight - list.scrollTop - list.clientHeight;
      const on = there < list.clientHeight && row[dir] < 7 && els.some((el) => el.classList.contains('chat-run-collapsed'));
      if (!on && dir === 'down' && row.down === 7) row.full = row.at;
      row[dir] = on ? row[dir] + 1 : 0;
      if (on) { if (dir === 'down') row.at = Date.now(); if (due > 0) this._addWheelCarry?.(dir, due); this._trace?.('gapFolded', { dir, there: Math.round(there), row: row[dir] }); }
      return on;
    },

    async _loadLaterGap({ quiet = false } = {}) {   // `quiet`: nobody pressed for it (chat-picture.js _fillRoom)
    if (this._picture && this._pictureStops()) return;   // the lines are those of a list that is gone (chat-picture.js)
      const _t0 = performance.now();
    let past = false, ended = false;   // the next lines are asked at once when this ask is over; or there are none (for now)
    const atEnd = () => { const l = this._messageList; return l.scrollHeight - l.scrollTop - l.clientHeight < 300; };   // …of a reader who still stands there
    const mine = this._gapDownLoading = {};   // THIS ask's mark: a page asked since keeps its own (its Retry asks beside one still out)
    try {
      const base = this._gapQueryBase();
      if (!base) return;
      this._trace?.('gapDown:req', { cursor: this._gapCursorDown });
      const asked = this._gapCursorDown, rec = this._askRecord('later', this._gapTeleFile);   // 主开发 r10016 (a): the ask's own record, taken as it is sent
      const r = await this._gapFetch(`/api/session-history-gap?${base}&startLine=${this._gapCursorDown}&count=${this._foldedRow?.down ? 600 : 2000}&whole=1${this._gapSidQ()}${this._atQ()}&follows=1${rec.file ? `&file=${encodeURIComponent(rec.file)}` : ''}`, quiet ? {} : null);   // E7 (r9141 (9)): the stamp's sid rides it, as every gap ask; step two: the file its lines belong to
      if (this._disposed || !this._teleported) return;
      if (!this._askStill(rec)) { this._trace?.('gapDown:stale', {}); return; }   // r10016 (a): a redraw / jump / forget crossed the wait — nothing written
      if (this._gapCursorDown !== asked) {   // the pane's end was dropped meanwhile (_trimGapDom): these lines are not the next ones any more; a reader back at the end is given those that are
        past = atEnd();
        this._trace?.('gapDown:trimmed', { asked, cursor: this._gapCursorDown }); return;
      }
      if (!r.ok) {
        this._trace?.('gapDown:fail', { cursor: this._gapCursorDown });
        // A FAILED fetch is not "reached the end of the file": leave the
        // down-cursor where it is, back off, and say so — reading the failure
        // as end-of-file silently froze downward browsing at the blip.
        if (quiet) return;   // …and a turn of the wheel asks for it at once
        this._gapDownIdleUntil = Date.now() + 5000;
        this._showHistoryStatus(t('Couldn\'t load newer messages'), {
          kind: 'error', autoHideMs: 6000,
          retry: () => { this._gapDownIdleUntil = 0; this._loadLaterGap(); },
        });
        return;
      }
      const data = r.data;
      // E7 step two (主开发 r9479 (3)): the teleported view's lines are lines of the file it jumped in — that file moved: said, with the press
      if (this._atJudge(rec, data) === 'moved') { this._gapDownIdleUntil = Infinity; this._trace?.('gapDown:moved', {}); this._atMovedRow(); return; }
      const msgs = data?.messages || [];
      if (Number.isFinite(data?.totalLines) && this._gapBounds) this._gapBounds.totalLines = data.totalLines;
      if (!msgs.length && this._atRoadEnded && data && data.gap === null) { this._gapDownIdleUntil = Infinity; this._trace?.('gapDown:ended', {}); this._atEndedRow(); return; }   // 主开发 r10462 (1)
      if (this._gapDownSaid) { this._gapDownSaid.remove(); this._gapDownSaid = null; }   // what was said of the file's end: its lines are asked again, and this answer speaks for them
      if (!msgs.length) {
        // 主开发 r16099: lines that draw no card (a helper's records, written among an older file's own) are not the file's end: past them, and on. At
        // the file's end the cursor stays (r16182): its last line may be half written, which reads as nothing, and is whole at the next ask
        const said = data?.toLine > this._gapCursorDown ? this._sayNotChecked?.(data, null, 'below', true) : null;   // 主开发 r16333: the hub's own cards of those lines, where it could not place them
        if (data?.toLine > this._gapCursorDown && data.toLine < data.totalLines) { this._gapCursorDown = data.toLine; past = atEnd(); }
        else { this._gapDownIdleUntil = Date.now() + 3000; this._gapDownSaid = said; ended = true; } // reached file end (for now)
        this._trace?.('gapDown:end', { cursor: this._gapCursorDown }); return;
      }
      const appended = [], held = new Map([...this._messageList.querySelectorAll('.chat-gap-msg[data-gap-id]')].map((g) => [g.dataset.gapId, g]));
      for (const msg of msgs) {
        if (msg.aside && held.has(String(msg.id))) continue;   // 主开发 r16001: two pages that meet beside a card of no record both bring it (src/card-homes.js layHeld)
        const above = held.get(String(msg.id));
        if (above && isElsewhere(msg, gapLineOf(above, data.file))) nameByPlace(above);   // 主开发 r16180: two places of the file are two cards, and the later one keeps the name, as on the road up (before it is drawn: what a person opened is kept by the name)
        const el = this._renderGapMsg(msg);
        if (el) { el._lineFile = data.file || null; this._messageList.appendChild(el); appended.push(el); } // below viewport — no compensation
      }
      this._sayNotChecked?.(data, appended[0] || null, 'below', !appended.length);   // before this page's first card
      this._reserveFreshHeights?.(appended);   // measured heights (see _loadEarlierGap)
      this._updateRuns?.();   // folded before the kept notch is given back (as above)
      const owed = this._wheelCarryDir === 'down' ? this._wheelCarry || 0 : 0, gave = this._applyWheelCarry?.('down', 'gapDown:carry');
      this._gapCursorDown = Number.isFinite(data.toLine) ? data.toLine : this._gapCursorDown;
      if (this._gapBounds && this._gapCursorDown >= this._gapBounds.totalLines) { this._gapDownIdleUntil = Date.now() + 3000; ended = true; }
      else if (this._foldedShort?.('down', appended, owed - (gave || 0))) past = true;
      this._trimGapDom('top');
      this._trace?.('gapDown:done', { n: msgs.length, cursor: this._gapCursorDown, st: Math.round(this._messageList.scrollTop), sh: this._messageList.scrollHeight });
      this._scheduleAxSync?.('gapDown'); // the reader's band lands with the slab (chat-view.js _syncAxExposure)
      this._reportVisibleTsRange();
      metric('gap-slab-load-ms', performance.now() - _t0);
    } finally {
      if (this._gapDownLoading === mine) this._gapDownLoading = false;
      if (past && !this._disposed) { if (quiet) this._loadLaterGap({ quiet }); else this._maybeSeekLater(); }
      else if (ended && this._noWayToScroll?.()) this._loadEarlierGap(this._seekSentinel, null, { via: 'folded', quiet });   // a jump among the last steps: what stands above fills the pane
      this._carryRoadOver?.('down');   // nothing landed and nothing asked again: no wheel px wait for a later page
    }
  },

    /** Is a jumped-to pane, its steps folded, so short that it cannot be scrolled at all? No key and no finger tells of an edge then */
    _noWayToScroll() { const l = this._messageList; return !!this._teleported && !this._disposed && l.scrollHeight - l.clientHeight <= 50 && !!l.querySelector(':scope > .chat-run-collapsed'); },

    /** …asked once more where the steps fold later than the page landed: nothing folds while the search bar is open, and it closes (chat-view.js) */
    _fillFolded() {
      if (!this._noWayToScroll()) return;
      this._foldedRow = null;
      if (!(this._gapCursorDown >= this._gapBounds?.totalLines)) this._maybeSeekLater(); else this._loadEarlierGap(this._seekSentinel, null, { via: 'folded' });
    },

    _trimGapDom(side, cap = 3400, keep = 2400) {
    const list = this._messageList;
    const els = list.querySelectorAll(':scope > .chat-gap-msg');
    if (els.length <= cap) return;
    // THE KEEP ZONE (inc-mubvu3a4-x8sb): like the window trims, a gap trim never
    // removes a card within a viewport of the viewport — by count from the far
    // side, stopping at the zone's edge (the cursor rewind below needs the
    // dropped set contiguous from that side, which stopping early keeps).
    const zone = this._keepZone();
    const pos = this._cardPositions(els);
    let n = 0;
    const want = els.length - keep;
    if (side === 'bottom') { for (let i = els.length - 1; i >= 0 && n < want; i--) { if (pos[i].top < zone.bottom) break; n++; } }
    else { for (let i = 0; i < els.length && n < want; i++) { if (pos[i].bottom > zone.top) break; n++; } }
    // 主开发 r15902: A CARD WITHOUT A FILE LINE (a call's) IS NEVER LOST BETWEEN TWO PAGES. The part dropped below begins at a card that has one, for
    // the next page is read from that line: a call before it would be in no page again, and it may hold a question that waits. …NOR IS A RECORD CUT IN TWO
    // (主开发 r16180: a call's card says its line now): the cards of one line go together, for the page that brings them back begins, or ends, at a line
    const lineAt = (i) => (els[i] && els[i].dataset.line) || null, lineFrom = (i) => { while (i < els.length && !lineAt(i)) i++; return lineAt(i); };
    if (side === 'bottom') while (n > 0 && (!lineAt(els.length - n) || lineAt(els.length - n) === lineAt(els.length - n - 1))) n--;
    else while (n > 0 && lineAt(n - 1) && lineAt(n - 1) === lineFrom(n)) n--;
    if (!n) { this._trace?.('trimGap', { side, removed: 0, why: 'zone', left: els.length, st: Math.round(list.scrollTop), sh: list.scrollHeight }); return; }
    if (side === 'bottom') {
      // dropping BELOW the viewport — no scroll shift; rewind the down-cursor
      let firstDroppedLine = null;
      for (let i = els.length - n; i < els.length; i++) {
        const l = Number(els[i].dataset.line);
        if (firstDroppedLine == null && Number.isFinite(l)) firstDroppedLine = l;
        els[i].remove();
      }
      const last = els[els.length - n - 1];
      if (last && last.dataset.noteOf === 'below') last.remove();   // a sentence about the cards just dropped
      if (Number.isFinite(firstDroppedLine)) { this._gapCursorDown = firstDroppedLine; this._gapDownIdleUntil = 0; }
      this._trace?.('trimGap', { side: 'bottom', removed: n, left: els.length - n, st: Math.round(list.scrollTop), sh: list.scrollHeight, cursorDown: this._gapCursorDown });
      this._scheduleAxSync?.('trimGap'); // the reader's band lands with the slab (chat-view.js _syncAxExposure)
    } else {
      // dropping ABOVE the viewport — element-anchored (see _withViewportAnchor)
      const before = list.scrollHeight;
      const stBefore = list.scrollTop;
      let lastKeptFirstLine = null;
      let top = n;   // the first card kept: the older cards go above it, whether it has a line or not
      const ok = this._withViewportAnchor(() => {
        for (let i = 0; i < n; i++) els[i].remove();
        for (; top < els.length && els[top].dataset.noteOf === 'above'; top++) els[top].remove();   // a sentence about the cards just dropped
      });
      const first = list.querySelector('.chat-gap-msg[data-line]');
      if (first) lastKeptFirstLine = Number(first.dataset.line);
      if (!ok) { this._traceExpect?.('trimGap:delta'); list.scrollTop -= (before - list.scrollHeight); }
      if (Number.isFinite(lastKeptFirstLine)) this._forgetOlder({ line: lastKeptFirstLine, anchor: els[top] || first });   // …and «the file's first line was read» goes with its cards
      this._trace?.('trimGap', { side: 'top', removed: n, left: els.length - n, anchored: ok, from: Math.round(stBefore), to: Math.round(list.scrollTop), shBefore: before, sh: list.scrollHeight, cursor: lastKeptFirstLine });
      this._scheduleAxSync?.('trimGap'); // the reader's band lands with the slab (chat-view.js _syncAxExposure)
    }
  },

    /** B-43f3 — A READER PUT BACK STAYS PUT: hold `el` at the viewport's `top` while the rebuilt window's heights resolve (the
     *  rows above the reading place: content-visibility's off-screen estimates replaced by their real sizes, a late-measured row —
     *  for about a second after a rebuild), as a jump holds its target (_scrollElStable's twelve frames and its 180/400/750 ms
     *  re-anchors) — never centred. `stop()` true (the person acted, a newer landing) lets go at once. A scroll written here is the
     *  landing's own (its guard and its expected write), never the reader's. `top` is a place on the screen, and the list may move on it meanwhile (the
     *  window dragged, a bar above it): it goes with the list. WHERE THE PERSON ACTS the guard goes too, and their scroll is judged as any other (the end
     *  followed again, an older page asked: 主开发 r16897 (2a)). A card that is drawn anew meanwhile (an answer that grows, a tool that ends) is held by its
     *  new element; one that has no height any more (folded into its run) is held by nothing */
    _holdReaderTop(el, top, { stop = null } = {}) {
    if (!el || !el.isConnected || !Number.isFinite(top)) return;
    const list = this._messageList, edge = () => list.getBoundingClientRect?.().top || 0, below = top - edge();
    this._programmaticScroll = true;
    clearTimeout(this._jumpGuardTimer);
    const judged = () => { this._programmaticScroll = false; if (stop && stop() && !this._disposed && !this._suspended) list.dispatchEvent?.(new Event('scroll')); };
    const guard = this._jumpGuardTimer = setTimeout(judged, 1100);
    let over = false;
    const hold = () => {
      if (stop && stop()) { if (!over && this._jumpGuardTimer === guard && !this._fsbActive) { over = true; clearTimeout(guard); judged(); } return false; }
      const at = this._cardNow(el); if (!at) return false;
      const d = at.getBoundingClientRect().top - edge() - below;
      if (Math.abs(d) >= 1) { this._traceExpect?.('needsPutBack'); list.scrollTop += this._toListPx(d); }   // THE ZOOM UNITS (主开发 r5703/r5808): a rect difference reaches scrollTop through the list's door
      return true;
    };
    let n = 0;
    const step = () => { if (hold() && ++n < 12) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    for (const d of [180, 400, 750]) setTimeout(hold, d);
  },

    /** the element that stands for `el`'s card now, where it has a height: itself, or the one drawn in its place; else null */
    _cardNow(el) { const id = el.dataset?.msgId, now = el.isConnected || !id ? el : this._elements?.get(id); return now && now.isConnected && now.offsetHeight > 0 ? now : null; },

    /** THE CARD A PERSON IS READING (主开发 r2251): the first visible message card at the viewport's top — never the seek
     *  sentinel, a run's header or footer, a folded card — and its offset from the top edge. */
    _gapReaderCard(at = null) {   // `at`: a line in the list's scroll space (B-3e8b's remainder: the settle watch's card); default the viewport's top
    const list = this._messageList, st = at == null ? list.scrollTop : at;
    for (const c of list.children || []) {
      const cl = c.classList;
      if (c._isSeekSentinel || !cl || !cl.contains('chat-msg') || cl.contains('chat-run-header') || cl.contains('chat-run-footer')) continue;
      if (c.offsetHeight > 0 && c.offsetTop + c.offsetHeight > st) return { el: c, top: c.offsetTop - st };
    }
    return null;
  },
    /** (2) THE SLAB's ROWS SETTLE ABOVE THE READER (主开发 r2251 / r2395 / r2922 — ONE AUTHORITY): for the slab's life the
     *  list opts out of the browser's scroll anchoring, so EVERY height change above the reading line is answered EXACTLY
     *  ONCE — by this watch, or by the mover that made it, never both, never neither (the census, kb-bugfix-invariants):
     *  · a row that settles with no writer of its own (a picture, a highlighted block, a card's state, a slab row) — a
     *    ResizeObserver over every row answers it by the same delta on scrollTop (a size answer only);
     *  · a mover that puts the reader back itself (the runs pass, every _withViewportAnchor mutation) — `flush` answers what
     *    was pending before it measures, and its stamped write re-seeds the watch after it (`wrote`, from _traceExpect);
     *  · every other stamped writer (a jump and its hold, a search reveal, the needs cards, the pinned follow) — the watch
     *    re-seeds after it; a navigation the reader chose (_noteUserNav) forgets the line it remembered;
     *  · a card replaced by a newer version of itself (_swapMessageEl) — `swap` carries the old card's height to the new one.
     *  Heights are read in ONE unit, layout px (offsetHeight, like offsetTop and scrollTop), at every chat font size and UI
     *  scale: a rect is in zoomed px. Whole numbers: under a zoom each changed row's answer is off by under one px (the two
     *  roundings together), and a row that grows by under half a px goes unseen — the worst case about one px a changed row,
     *  typically far less (contiguous rows' rounding telescopes). A row added meanwhile is seeded by its first report; a removed one leaves the observer.
     *  Bounded: the slab leaves (_dropGapSlab), a jump's reset, a teleport, the view's dispose, a newer slab, or the first
     *  scroll or settle after GAP_SETTLE_CEIL_MS from the insert (read in a frame and in the callback: no timer). */
    _watchGapSettle(reader = null, stands = null) {
    if (typeof ResizeObserver !== 'function') return;
    this._stopGapSettle('newSlab');
    const list = this._messageList, t0 = performance.now(), last = new WeakMap();
    // THE LINE THE PERSON WAS READING: a row a notch scrolls INTO view takes its real height within a frame or two (probe 5:
    // 33 ms after the notch, +209 and +258 px) — it lay above the line read before the notch, so its change is answered too.
    // The line is the one the view showed just BEFORE the latest scroll burst (moves ≤ GAP_SETTLE_BURST_MS apart are one
    // burst: another write inside it — the runs pass putting its anchor back, −27 px, measured — does not move the line),
    // held for GAP_SETTLE_RECENT_MS after the burst's last move; never older (a hold's notches come ~130 ms apart: the line
    // before the notch before would answer rows the person had already passed, −258 px, measured). An upward notch keeps the
    // card read before it exactly where the notch put it; a downward one, the card now at the top. Each answer moves the
    // remembered line with the content it moved; a navigation the reader chose forgets it (`nav`). Taken once a frame.
    // UNTIL THE PERSON's FIRST SCROLL the line is the landing reader card's — the view's top before the carried notch, in this
    // layout (B-3e8b's remainder, 主开发 r3898; measured: a row between the viewport's top and that card that grew before any
    // scroll — its picture loading — went unanswered, 209 px on the box, three rows' 676 px on the hosted runner). The first
    // scroll replaces it as below, exactly as before; with no reader card the line is the viewport's top, as before.
    // …but not of a card the landing took OUT of the view (E8 unit 8: a landing by line gives back up to four viewports): what is read now is
    // what the wheel asked to see, so the line is the view's top. Seeded with that card, the line lay up to three viewports BELOW the view,
    // and every row that grew down there, seen by no one, moved what was being read
    // …AND A CARD THAT STANDS BELOW THE VIEW's TOP is read from its own top. A page is asked at the very top, where the card stands under the
    // row of the road and the list's edge: with the line that much above it, the card right over it ended below the line, and a picture
    // loading there pushed what was read down, answered by no one. `stands`: the head of the closed run the card was folded into by this
    // page (_standsAt), put where the card was; the line is the head's top, and no card is kept for a rebuild (heads are made anew by it)
    const stand = reader && reader.el && (stands || reader.el);
    const seedLine = stand && stand.isConnected ? stand.offsetTop - (stand === reader.el ? Math.min(0, reader.top) : 0) : null, seedOut = seedLine != null && seedLine - list.scrollTop > list.clientHeight;
    const fr = { at: list.scrollTop, before: seedLine != null && !seedOut ? Math.max(list.scrollTop, seedLine) : list.scrollTop, moved: -Infinity, raf: 0, seed: reader && reader.el && !seedOut ? reader.el : null };
    let rebaseQueued = false, stW = 0;   // a stamped write not yet re-seeded (`wrote` → `rebase`, below)
    // THE RULE BESIDE THE CLOCK (B-bc22, 主开发 r5206 — r4599's law with facts for the clock: «while the rows that notch brought in
    // take their real height»). A row the LATEST burst up brought into view (between the view's top and the line read before it) may
    // still OWE its first real measure: a picture not loaded yet (an <img> not complete: its load OR its error is the fact, with its
    // natural size), or the row still skipped by the browser (content-visibility: auto — none of its children reads visible through
    // checkVisibility's contentVisibilityAuto; the fact is the row's contentvisibilityautostatechange). While such a row owes, the
    // line read before that burst holds past GAP_SETTLE_RECENT_MS, so its late real height is answered for the card read before
    // the burst. A row owes until its fact came AND its next measure was answered (or two frames passed with none). Only the latest
    // burst's rows hold (a new burst replaces the set: an older burst's row lies below the card read now, and its growth pushes
    // only what is below it). Bounded by the watch's own life: a fact that never comes (a request that never ends) holds no longer,
    // and that end writes nothing (the browser's anchoring is back, as when the clock ran out). A browser whose checkVisibility
    // lacks contentVisibilityAuto reads a skipped row as laid out (the clock, as before); a picture's state is read in every browser.
    const owed = new Set();
    // a row whose fact came is PAYING until its next measure is answered (or two frames pass with no size change); the rows of the
    // answer under way are ANSWERING (the RO records a row's new height before it answers, so owes() alone would let go of the very
    // growth the hold is for); the fact's two-frame callbacks are this watch's own, cancelled at its end (B-bc22's round, r5413)
    const paying = new Set(), factFrames = new Set();
    let answering = null;
    const owes = (el) => {
      if (!el.isConnected) return false;
      const kids = el.children;
      if (kids.length && typeof kids[0].checkVisibility === 'function') { let seen = false; for (const k of kids) if (k.checkVisibility({ contentVisibilityAuto: true })) { seen = true; break; } if (!seen) return true; }
      for (const img of el.getElementsByTagName('img')) if (!img.complete && !img.closest('details:not([open])')) return true;
      return false;
    };
    const noteOwed = (lo, hi) => { for (const el of list.children) { if (el._isSeekSentinel) continue; const top = el.offsetTop; if (top >= hi && el.offsetHeight > 0) break; if (el.offsetHeight > 0 && top + el.offsetHeight > lo && owes(el)) owed.add(el); } };
    // THE LINE AS THE FRAME WOULD RECORD IT (line 960's follow, 主开发 r4397 (2) / (3)) — the ONE reading of this record, for
    // every reader of the line (the answer below, the card a rebuild keeps): the record as the frame would leave it if it ran
    // NOW. A move the frame has not recorded yet — a rebuild's pass or an answer in the same animation frame as a notch, ordered
    // before the frame's own callback — is recorded as the frame records it (a new burst's line is where the view was before
    // it); a STAMPED write whose re-seed is still queued is recorded already (the re-seed shifts the record by the writer's own
    // move, never a person's). Nothing is written here.
    const asFrame = () => {
      const now = performance.now(), st = list.scrollTop, w = rebaseQueued ? st - stW : 0;
      let at = fr.at + w, before = fr.before + w, moved = fr.moved;
      if (Math.abs(st - at) >= 0.5) { if (now - moved > GAP_SETTLE_BURST_MS) before = at; moved = now; at = st; }
      return { st, at, before, moved };
    };
    // …and the same reading KEPT (the frame's own act; a writer of the list records first, so no move goes unrecorded)
    const record = () => {
      const was = fr.moved, f = asFrame(); fr.at = f.at; fr.before = f.before; fr.moved = f.moved; if (rebaseQueued) stW = f.st;
      if (f.moved !== was) {   // a move recorded: its burst's rows that owe a first real measure (B-bc22); a new burst replaces the set
        if (was === -Infinity || f.moved - was > GAP_SETTLE_BURST_MS) { owed.clear(); paying.clear(); }
        if (f.before > f.st) noteOwed(f.st, Math.min(f.before, f.st + list.clientHeight));   // what the scroll brought INTO VIEW: never a row below the view (a held PageUp, the Home key, a drag would else put rows that stay skipped into the set, and ask each of them every frame)
      }
      return f;
    };
    const lineOf = (f) => (f.moved === -Infinity || performance.now() - f.moved <= GAP_SETTLE_RECENT_MS || (f.before > f.st && H.owing()) ? Math.max(f.st, f.before) : f.st);
    const frame = () => {
      fr.raf = 0;
      record();
      if (this._disposed || performance.now() - t0 > GAP_SETTLE_CEIL_MS) this._stopGapSettle(this._disposed ? 'disposed' : 'ceiling');
    };
    const onScroll = () => { if (!fr.raf) fr.raf = requestAnimationFrame(frame); };
    list.addEventListener('scroll', onScroll, { passive: true });
    // answer a batch of changed rows (document order, each row's old top rebuilt from the deltas before it)
    const answer = (changed) => {
      if (!changed.length || this._disposed) return;
      changed.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      record();   // a notch not yet recorded is recorded first — the answer's own write below must not swallow it (r4397 (2))
      answering = changed; const st = list.scrollTop, line = H.line(); answering = null;
      let before = 0, d = 0;
      for (const c of changed) {
        const oldTop = c.el.offsetTop - before;
        if (oldTop + c.was <= line) d += c.h - c.was;   // wholly above the reading line: it moved everything read below it
        before += c.h - c.was;
      }
      if (d) { this._traceExpect?.('gapUp:settle'); list.scrollTop = st + d; fr.at = list.scrollTop; fr.before += d; if (rebaseQueued) stW = list.scrollTop; this._trace?.('gapUp:settle', { px: Math.round(d), rows: changed.length, line: Math.round(line - st), owed: owed.size }); }
      for (const c of changed) if (owed.has(c.el) && !owes(c.el)) { owed.delete(c.el); paying.delete(c.el); }   // its fact came and this measure answered it (B-bc22)
    };
    // a row's fact (a picture's load or error; the browser laying a skipped row out): it is paid once its next measure was answered —
    // by answer() above, or two frames later if its size did not change (B-bc22)
    const onFact = (e) => { let r = e.target; while (r && r.parentNode !== list) r = r.parentNode; if (!r || !owed.has(r)) return; paying.add(r);
      const a = requestAnimationFrame(() => { factFrames.delete(a); const b = requestAnimationFrame(() => { factFrames.delete(b); paying.delete(r); if (owed.has(r) && !owes(r)) owed.delete(r); }); factFrames.add(b); }); factFrames.add(a); };
    for (const type of ['load', 'error', 'contentvisibilityautostatechange']) list.addEventListener(type, onFact, true);
    const ro = new ResizeObserver((entries) => {
      const late = this._disposed || performance.now() - t0 > GAP_SETTLE_CEIL_MS, changed = [];
      for (const e of entries) {
        const el = e.target;
        if (!el.isConnected) { ro.unobserve(el); continue; }
        const was = last.get(el), h = el.offsetHeight;
        last.set(el, h);
        if (was === undefined || h === was) continue;
        changed.push({ el, was, h });
      }
      if (late) { owed.clear(); paying.clear(); }   // past the ceiling the hold is over: this last batch is answered by the clock (law 1)
      answer(changed);
      if (late) this._stopGapSettle(this._disposed ? 'disposed' : 'ceiling');
    });
    // what the movers ask (census above): pending answered BEFORE a mover measures; re-seeded AFTER a stamped write
    const rebase = () => {
      rebaseQueued = false;
      if (this._gapSettleRO !== ro) return;
      for (const el of list.children) if (!el._isSeekSentinel) { if (!last.has(el)) ro.observe(el); last.set(el, el.offsetHeight); }
      // the remembered line moves with the mover's OWN write (as the watch's answer moves it): a put-back of +X leaves the
      // content the line names X lower; a person's scroll in the same frame stays for the frame's own reading (fr.at moves alike)
      // — it DEPENDS on every stamped writer calling _traceExpect BEFORE its write (stW is read at the stamp; checked over every
      // writer at round wjyz36f09: a writer that stamped after its write would leave its own move unshifted)
      const moved = list.scrollTop - stW;
      fr.before += moved; fr.at += moved;
    };
    const H = this._gapSettle = {
      line: () => lineOf(asFrame()),   // the reading line the answer uses (above the line, a change moved what is read)
      flush: () => {
        const changed = [];
        for (const el of list.children) { const was = last.get(el); if (was === undefined) continue; const h = el.offsetHeight; if (h !== was) { last.set(el, h); changed.push({ el, was, h }); } }
        answer(changed);
      },
      wrote: (by) => { if (by === 'gapUp:settle' || rebaseQueued) return; rebaseQueued = true; stW = list.scrollTop; queueMicrotask(rebase); },   // (stamped BEFORE its write)
      // A NOTCH THE PAGE SCROLLS ITSELF IN THE LANDING's OWN FRAME (主开发 r17666; measured: a row's 209 px went unanswered) belongs to the
      // landing, as the carried ones do: nobody has seen it yet. The record goes along by `d` and the line stays the one the landing left,
      // so a row that takes its height between the view's top and the card read before is answered still. What the browser adds of the same
      // notch falls into the same burst. A card taken out of the view by it gives the line to the view's top, as at the landing (seedOut)
      notch: (d) => {
        fr.at += d; if (rebaseQueued) stW += d; fr.moved = performance.now();
        const f = asFrame(), under = f.before - f.st;
        if (under > list.clientHeight) fr.before -= under; else if (under > 0) noteOwed(f.st, f.before);
      },
      swap: (oldEl, newEl) => { const w = last.get(oldEl); if (w !== undefined) last.set(newEl, w); ro.observe(newEl); },
      nav: () => { fr.before = fr.at = list.scrollTop; fr.moved = -Infinity; fr.seed = null; owed.clear(); paying.clear(); },
      owing: () => {   // a row of the latest burst still owes its first real measure: its fact not come, being paid, in the answer under way, or its new height not yet delivered
        for (const el of owed) {
          if (!el.isConnected) { owed.delete(el); paying.delete(el); continue; }
          if (owes(el) || paying.has(el) || (answering && answering.some((c) => c.el === el)) || el.offsetHeight !== last.get(el)) return true;
          owed.delete(el);   // its fact came with no event and no size change: paid
        }
        return false; },   // a row the latest burst brought in still owes (B-bc22)
      // THE CARD BEING READ, for a runs rebuild while the slab settles (B-3e8b's remainder, 主开发 r3822 — measured: 267 ms after
      // a landing the rebuild put ITS anchor, the topmost element, back, and the card being read moved 27 px): the slab's own
      // reader card until the person scrolls again; then, as this watch's law reads it, the card read before the latest notch up
      // (or the card now at the top after one down) — never aged out while the slab lives. A navigation forgets it (null: the
      // rebuild's own anchor, as outside a slab's life). One lookup, at the rebuild that asks; nothing is added to a frame.
      card: () => {
        // read as the frame would record it (asFrame: line 960's round, measured once — a rebuild in the same animation frame,
        // before the frame's own callback, kept the card from before the previous notch, −30 px). Nothing is written here.
        const f = asFrame();
        const el = f.moved === -Infinity ? fr.seed : (this._gapReaderCard(Math.max(f.st, f.before)) || {}).el;
        return el && el.isConnected && el.parentNode === list && el.offsetParent !== null && el.offsetHeight > 0 ? el : null;
      },
    };
    const mo = typeof MutationObserver === 'function' ? new MutationObserver((recs) => { for (const r of recs) { for (const n of r.addedNodes) if (n.nodeType === 1) ro.observe(n); for (const n of r.removedNodes) if (n.nodeType === 1 && !n.isConnected) ro.unobserve(n); } }) : null;
    this._gapSettleRO = ro; this._gapSettleMO = mo;
    this._gapSettleOff = () => { list.removeEventListener('scroll', onScroll); for (const type of ['load', 'error', 'contentvisibilityautostatechange']) list.removeEventListener(type, onFact, true); owed.clear(); paying.clear(); for (const id of factFrames) cancelAnimationFrame(id); factFrames.clear(); if (fr.raf) cancelAnimationFrame(fr.raf); };
    list.style.overflowAnchor = 'none';   // ONE authority while the slab settles (B-59ff's property, for the slab's life only)
    for (const el of list.children) { if (el._isSeekSentinel) continue; last.set(el, el.offsetHeight); ro.observe(el); }
    mo?.observe(list, { childList: true });
  },
    _stopGapSettle(why) {
    const ro = this._gapSettleRO;
    if (!ro) return;
    this._gapSettleRO = null; this._gapSettle = null;
    try { ro.disconnect(); this._gapSettleMO?.disconnect(); this._gapSettleOff?.(); } catch { }
    this._gapSettleMO = null; this._gapSettleOff = null;
    if (this._messageList) this._messageList.style.overflowAnchor = '';   // the browser's own anchoring is back
    this._trace?.('gapUp:settleEnd', { why });
  },
    _maybeSeekEarlier() {
    if (!this._gapMinimapActive && !this._historyFloor) return;   // a map that brought turns, or a floor: either says that there is an older part
    const s = this._seekSentinel;
    // _gapRetryAt: a failed slab keeps the sentinel (so history stays
    // reachable) — without a backoff the scroll handler would re-fire the same
    // doomed request every frame while the user sits at the top.
    if (s && s.isConnected && !s._gapLoading && Date.now() >= (s._gapRetryAt || 0)
        && (s._gapCursor == null || s._gapCursor > 0)) {
      this._loadEarlierGap(s, null);   // AUTOMATIC: gated inside (_autoPagingBlocked)
    }
  },

    _resetGapAfterJump() {
    this._gapJumps = (this._gapJumps || 0) + 1;   // E7 step two (主开发 r9479 (5)): an await that a jump crossed schedules nothing (_atStill)
    this._stopGapSettle?.('gapReset');   // (2) ends with the slab
    this._trace?.('gapReset', { wasTeleported: this._teleported ? 1 : 0 });
    this._clearWheelCarry?.('gapReset');   // a carried notch is stale after a full-window jump (verifier r1)
    if (this._historyFinal || this._historyFinalRow) this._hideHistoryStatus?.();   // r9822 (d): a jump starts the road anew — the row that stopped it goes (standing, or waiting under a passing error)
    this._noHole?.();   // B-437e: every road that empties the window comes by here or by the teleport's landing
    this._edgeWhole?.();
    this._teleported = false;   // a full-window jump exits teleport mode
    this._gapCursorDown = null;
    clearTimeout(this._cvRestoreTimer);
    // Restore content-visibility for the live tail (we forced it off to stabilize
    // a jumped-to slab's scroll — the tail can be long, so it wants the culling).
    this._setStableHeights(false);
    // re-create it if a prior seek removed it; one that stands with no map home (its ask out, or failed) has paged by a start asked for itself: it begins again too
    const s = this._gapMinimapActive ? this._installSeekSentinel() : this._seekSentinel;
    this._forgetOlder();   // the window moved: the road asks again from its first card
    if (s) s._gapLoading = false;
  },

    async _loadEarlierGap(markerEl, btn, { auto = true, via = 'seek', quiet = false } = {}) {   // `quiet`: as _loadLaterGap; no press of a person's, and no gate
      const _t0 = performance.now();
    if (!markerEl || markerEl._gapLoading) return;
    if (this._picture && this._pictureStops()) return;   // as the newer page (chat-picture.js)
    // AUTOMATIC callers (the sentinel's IntersectionObserver and the
    // scroll/wheel-driven _maybeSeekEarlier) obey the same laws as the scroll
    // handler — suspended / just-resumed / pinned / settling / no recent user
    // input all mean "this is displacement, not intent" (inc-mtq5bpjt-0o0n:
    // this function was the ONE upward-paging entry point with no gate at all,
    // and a desktop resume drove it straight through the tail branch below).
    // The guard lives HERE, on the path that is alive in the failure state —
    // an explicit user gesture (retry click) passes auto:false and bypasses it.
    if (auto) {
      const why = this._autoPagingBlocked();
      if (why && !(via === 'folded' && (why === 'settling' || why === 'no-input'))) { this._trace?.('gapSkip', { why, via }); return; }   // (the page before folded short: the same act goes on, _foldedShort)
    }
    // Tail mode: load the registered tail to completion first — the sentinel
    // loads history BELOW line tailStartLine, which must sit above a fully
    // rendered tail. Teleport mode has no registered tail, so skip this.
    const atOn = this._historyAtOn() && !this._teleported;   // E7 STEP ONE (主开发 r9141): older pages by id, then by line — never the window's index pages
    const inList = !this._teleported && this._windowStart > this._floorAt();   // …past the place the hub's list begins at
    if (inList && !atOn) this._trace?.('gapUp:tail', { via, ws: this._windowStart });
    if (inList && !atOn) { await this._extendTop(); return; }
    // 主开发 r9822 (g) — its scene N, read on r10016's dry pick: the sentinel's wait (an info answer with no start, a failed page, a final
    // row) holds for EVERY automatic caller, the observer's too (it fired just after the answer and asked again at once); a press asks
    // at once. Under the switch alone — the switch off, the release's road
    if (auto && (this._historyAt === true || markerEl._gapRetryAt === Infinity) && Date.now() < (markerEl._gapRetryAt || 0)) { this._trace?.('gapSkip', { why: 'retry-wait', via }); return; }   // r10462 (4): after a final row nothing asks by itself
    const mine = markerEl._gapLoading = {};   // THIS ask's mark (主开发 r16875 (S3)): a jump forgets it, and the answer that comes after the jump never takes the mark of the page asked since, whose wheel px wait for it
    let late = false, more = false;   // `more`: this page folded short, the next is asked when this ask is over
    const epoch0 = markerEl._gapEpoch || 0, jumps0 = this._gapJumps || 0;   // r9479 (5): what an info await is checked against
    const origLabel = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = t('Loading…'); }
    const endLoad = this._beginHistoryLoad(t('Loading earlier messages…'));
    // Retry backoff for the sentinel's scroll-driven auto-load: without it a
    // persistent failure (host down, transcript unreadable) would re-fire on
    // every scroll frame.
    // E7 step two (主开发 r9479 (3)): `press` — 'retry' (the release's), 'reopen' (the window's own reload: a file that moved) or 'none' (a
    // cause final for this file — no Retry that cannot help); a row without a Retry is not asked again by itself (a jump starts anew)
    const failed = (retryable = true, code = null, { press = 'retry' } = {}) => {
      if (quiet && press === 'retry') return;   // a row that ends the road is said all the same
      if (press !== 'retry') markerEl._gapRetryAt = Infinity;
      else if (retryable) markerEl._gapRetryAt = Date.now() + 5000;
      this._showHistoryStatus(slabFailedWords(code), {   // E1 (主开发 r7081 (b)): the cause's own sentence (a code word from the hub)
        kind: 'error', code, final: press !== 'retry',   // r9822 (d): a row that stops the road for good stays until its press or a jump
        // an explicit retry CLICK is intent — never gated by _autoPagingBlocked
        ...(press === 'none' ? {} : press === 'reopen' ? { retry: () => this._atReopen(), retryLabel: t('Open again') } : { retry: () => this._pageUp({ press: true }) }),   // the ACT once more: the marker this page was asked by may be gone, and its place with it (chat-floor.js)
      });
    };
    try {
      const base = this._gapQueryBase();
      if (!base) return;
      // First fire: discover the boundary; cursor starts at the tail edge.
      // E7 (r9141 (6)): under «history-at» the first older page names the window's ANCHOR — its first card that carries an id — and the
      // hub answers the lines up to and INCLUDING that card's line; a window with no such card asks that page by index
      let atAnchor = null;
      if (atOn && markerEl._gapCursor == null) {
        if (!markerEl._gapReanchor && this._windowStart === 0 && this._gapBounds && this._gapBounds.tailStartLine === 0) { this._finishSeek(markerEl, btn); return; }   // the window holds the file's first line
        let gapA = markerEl.nextElementSibling;
        while (gapA && (gapA.classList?.contains('chat-run-header') || gapA.classList?.contains('chat-run-footer'))) gapA = gapA.nextElementSibling;
        markerEl._gapAnchor = gapA;
        atAnchor = markerEl._gapReanchor || anchorOf(this._messages);   // r9479: after a moved file, the topmost card the road drew (_atFileMoved)
        markerEl._gapReanchor = null;
        // 主开发 r9361 (NOT READ IS NEVER EMPTY AND NEVER THE END): a window with no anchor takes the road that CAN read — the hub's list
        // above it by index, else the LINE road from the resident's start, else the retry row by name (_atGoBack)
        if (!atAnchor) {
          this._trace?.('atUp:back', { code: 'no-anchor', first: 1 });
          await this._atGoBack(markerEl, btn, 'anchor-unplaced', null, failed, { auto, quiet });
          return;
        }
      }
      if (!atOn && markerEl._gapCursor == null) {
        if (this._historyFloor && this._windowStart === 0 && this._messages?.[0]?.srcLine === 0) { this._finishSeek(markerEl, btn); return; }   // the file's first line stands here (drawn before the list let go of it)
        let tailStartLine = this._olderFrom();
        if (!Number.isFinite(tailStartLine) && !this._historyFloor) {
          const recI = this._askRecord('info');   // 主开发 r10016 (a): its own record too
          const info = await this._gapFetch(`/api/session-history-gap?${base}&info=1${this._gapSidQ()}${auto || quiet ? '' : '&press=1'}`, quiet ? {} : null);   // r8097 (A): the stamp from the first ask; r8119 (3): a Retry's ask is a press
          if (!this._atStill(markerEl, epoch0, jumps0) || !this._askStill(recI)) { this._trace?.('gapUp:stale', { after: 'info' }); return; }   // E7 step two (r9479 (5)): a jump crossed the ask
          // Failure here used to look identical to "this session has no gap":
          // the button was REMOVED and earlier history became unreachable.
          if (!info.ok) { failed(true, info.code); return; }
          tailStartLine = this._historyFloor ? this._olderFrom() : info.data?.gap?.tailStartLine;   // (a floor came while it was out: this window's own line)
        }
        if (!Number.isFinite(tailStartLine) && this._historyFloor) { this._olderUnknown(markerEl); return; }
        if (!Number.isFinite(tailStartLine)) { if (btn) btn.remove(); return; }
        markerEl._gapCursor = tailStartLine;
        this._trace?.('gapUp:first', { tailStartLine, kids: this._messageList.childElementCount });
        // Insert new (older) slabs before this. NEVER anchor on a run-fold
        // header — _updateRuns destroys and rebuilds every header on each
        // pass, and a dead anchor used to fall back to insertBefore(null)
        // = APPEND, landing an older slab BELOW the live tail (review
        // finding). Members (.chat-msg) only ever get class-toggled — stable.
        let gapA = markerEl.nextElementSibling;
        while (gapA && (gapA.classList?.contains('chat-run-header') || gapA.classList?.contains('chat-run-footer'))) gapA = gapA.nextElementSibling;
        markerEl._gapAnchor = gapA;
      }
      if (!atAnchor && markerEl._gapCursor <= 0) { this._finishSeek(markerEl, btn); return; }
      // Teleport mode reads across the whole file (whole=1); tail mode stops at
      // tailStartLine (the registered tail lives below).
      const whole = this._teleported ? `&whole=1${this._atQ()}` : '';   // 主开发 r10016 (the table's find): a jumped view's older page carries the road's word as its newer page does — without it the hub keeps no gap for a file it holds whole and answers none
      // the slab lands on the sentinel EPOCH it was asked on: a `_dropGapSlab`
      // (the window left message 0 while this fetch was in flight) bumps it,
      // and a slab from the old epoch would re-create the stale gap above a
      // tail that no longer starts at 0 (verifier r1)
      const epoch = markerEl._gapEpoch || 0;
      this._trace?.('gapUp:req', { cursor: markerEl._gapCursor, via, whole: whole ? 1 : 0 });
      // E1 (主开发 r7068): the hub session id rides the ask (the probe and the «info» ask too since r8097 (A)) — the hub mints the slab's
      // ids in this conversation's own form (and the release's when it is not this conversation's); a person's press asks the machine
      const where = atAnchor ? `&at=1&before=${encodeURIComponent(atAnchor)}` : atOn ? `&at=1&endLine=${markerEl._gapCursor}` : `&endLine=${markerEl._gapCursor}${whole}`;   // E7: by id, then by line
      // 主开发 r10016 (a): THE ASK's OWN RECORD — the file it carries (the road's own mark, else its start's; a jumped view's, the file it
      // jumped in) and the counts, taken as it is sent; its reply is judged against this record alone (_atJudge)
      const rec = this._askRecord('up', this._atAskFile(markerEl));
      const asked = markerEl._gapCursor, floor0 = this._historyFloor;
      const r = await this._gapFetch(`/api/session-history-gap?${base}${where}&count=${via === 'folded' ? 600 : 2000}${this._gapSidQ()}${rec.file ? `&file=${encodeURIComponent(rec.file)}` : ''}${auto || quiet ? '' : '&press=1'}`, quiet ? {} : null);   // step two: the file its line belongs to
      if ((markerEl._gapEpoch || 0) !== epoch) { this._trace?.('gapUp:stale', { epoch, now: markerEl._gapEpoch }); return; }
      if (!this._askStill(rec)) { this._trace?.('gapUp:stale', { record: 1 }); return; }   // r10016 (a): a redraw / jump / forget crossed the wait: the window it was asked for is gone — nothing written
      if (markerEl._gapCursor !== asked) { late = this._messageList.scrollTop < 100; this._trace?.('gapUp:trimmed', { asked, cursor: markerEl._gapCursor }); return; }   // the pane's beginning was dropped meanwhile, as in _loadLaterGap
      // THE incident this whole function was hardened for: `.catch(()=>null)`
      // made a transient failure (server restart mid-scroll, remote slab
      // timing out) indistinguishable from a real reply, the cursor fell to 0
      // and _finishSeek REMOVED the sentinel — earlier history became
      // permanently unreachable for the window's lifetime and the conversation
      // appeared to begin at the blip, with no error at all. A failure now
      // leaves the cursor untouched and never reaches _finishSeek.
      if (!r.ok) { this._trace?.('gapUp:fail', { why: 'fetch', code: r.code || null }); failed(true, r.code || null); return; }
      const data = r.data;
      if (floor0 && floor0 === this._historyFloor && !this._teleported && data?.tailStartLine < floor0.line) {   // the hub's list begins EARLIER now, and a floor is never lowered: another list answered, and its page ends before this window begins
        if (this._listChanged(floor0).code !== 'resident-moved') failed(true, null); return;
      }
      // E7 STEP TWO (主开发 r9479, law 1): every answer of the road names the file its lines are lines of; a line asked of a file that moved
      // (an adoption, a replaced file) is refused by name — the road goes on BY ID in the present file, or the row opens it again
      // 主开发 r9822 MUST ONE: the road's position belongs to a file — its own last answer's, else the file its START came from (the probe's,
      // the info ask's). An answer that names ANOTHER file IS the file moved: a read BY ID there is that file's (its lines are taken and the
      // road's mark and start become that file's); an id it does not hold is the row with its press; anything else goes on by id
      // (_atFileMoved). A mark is taken only from an answer whose lines are taken, or from the refusal itself — never from one that read none
      // 主开发 r10016 MUST A: «another file» is another than the ask CARRIED (its record) — never the view's marks of the moment (a jumped
      // view's ask carries the file it jumped in; the live road's start may still be the old file's)
      if (data && data.refused !== 'file-moved' && this._atJudge(rec, data) === 'moved') {
        this._trace?.('atUp:movedByAnswer', { byId: atAnchor ? 1 : 0, unplaced: data.anchor === 'unplaced' ? 1 : 0 });
        if (atAnchor && data.anchor === 'unplaced') { this._atTakeStart(markerEl, data); failed(false, 'file-moved', { press: 'reopen' }); return; }   // r10016 R2: the start goes with its mark
        if (atAnchor && !data.refused && Number.isFinite(data.fromLine)) this._atTakeStart(markerEl, data);
        else { await this._atFileMoved(markerEl, btn, { ...data, refused: 'file-moved' }, failed, { atOn, quiet }); return; }
      }
      if (data && data.file && !this._teleported && (data.refused === 'file-moved' || Number.isFinite(data.fromLine))) markerEl._gapFile = data.file;   // the live road's (a jumped view keeps the file it jumped in)
      if (data && data.refused === 'file-moved') { await this._atFileMoved(markerEl, btn, data, failed, { atOn, quiet }); return; }
      if (!atOn && data && data.refused && this._atRefusalHeard?.(markerEl, btn, data, failed, quiet)) return;   // 主开发 r10339 LAW (2): a jumped view's page hears the road's refusals
      // E7 (r9141 (4) (7)): the hub sent this page back by NAME — the road closed (the setting, the harness, a paired machine), an id it
      // could not place, a range not ready inside the resident. The FIRST page (nothing drawn by the road yet) goes by index; a later one
      // keeps what is drawn and says so (a window is never redrawn under a person)
      if (atOn && data && (data.refused || data.anchor === 'unplaced')) {
        const code = data.refused || 'anchor-unplaced';
        this._trace?.('atUp:back', { code, cause: data.cause || data.why || null, first: atAnchor ? 1 : 0 });
        // the ROAD CLOSED (the owner turned history.rangeCards off): this view goes back to the index road whole — the older pages the road
        // drew are dropped (an index page above the window would draw their cards twice), the one place this step redraws: said in the kb
        // r9361: and at the window's top, where no index page can read, the release's road takes the ask again (the road is closed now)
        // (r9421: the road's cursor goes with its pages even when none was left to drop — a trimmed slab's line is not the release's ask)
        if (data.refused === 'history-at-off') { this._historyAt = false; this._atRoadEnded = true; if (!atAnchor) this._withViewportAnchor(() => this._dropGapSlab('history-at-off')); markerEl._gapCursor = null; if (this._windowStart > this._floorAt()) return this._extendTop(50, { index: true, quiet }); setTimeout(() => this._loadEarlierGap(markerEl, btn, { auto: false, via: 'history-at-off', quiet }), 0); return; }
        // r9479 (3): a re-anchor after a moved file whose id the present file does not hold — the row says so, with the press that opens it again
        if (data.anchor === 'unplaced' && markerEl._gapMoved) { markerEl._gapMoved = false; failed(false, 'file-moved', { press: 'reopen' }); return; }
        // 主开发 r9421 (c) / r9479 (2): the hub's PRESENT resident start fills a start the page does not know (_atAdoptStart)
        this._atAdoptStart(data);
        // 主开发 r9361, THE MUST (NOT READ IS NEVER EMPTY AND NEVER THE END) + r9421 (a): the FIRST page sent back, and a LATER page sent back
        // range-not-ready, take the road that CAN read (_atGoBack) — never nothing, never a promise that cannot come true
        if (atAnchor || data.refused === 'range-not-ready') { await this._atGoBack(markerEl, btn, code, data, failed, { later: !atAnchor, auto, quiet }); return; }
        failed(true, code); return;   // (a later page asks by line: only range-not-ready comes back for it)
      }
      const msgs = data?.messages || [];
      const scrollHeightBefore = this._messageList.scrollHeight;
      const scrollTopBefore = this._messageList.scrollTop;
      // Element-anchored viewport preservation (same estimate-vs-real
      // content-visibility flaw as _extendTop — see _withViewportAnchor).
      let firstInserted = null, said = null;
      const inserted = [];
      const reader = this._gapReaderCard();   // (1) the card a person is reading, and its offset from the top edge
      const anchoredOk = this._withViewportAnchor(() => {
        // A TAIL-MODE GAP SLAB RUNS WITH STABLE HEIGHTS (verifier r1, measured
        // in headless chrome on the §1c fixture): with content-visibility on,
        // the slab's visible cards flipped between their 80 px placeholder and
        // their real size on ALTERNATE FRAMES during a wheel (sh 4173 ↔ 18723,
        // 2,205 resize events in six frames, no write of ours) and native
        // scroll anchoring cancelled the wheel against the flips — a 2,800 px
        // fling moved the reader's card under 110 px, both directions; the
        // measured-heights reserve did not stop it, content-visibility OFF did
        // (0 resizes, the wheel delivered exactly). Folded members are
        // display:none, so the cost is the slab's visible cards. Turned on
        // INSIDE the anchored section so the restore covers the re-layout;
        // `_dropGapSlab` turns it off when the window leaves message 0, the
        // jumps through `_resetGapAfterJump`. Teleport keeps its own regime.
        if (!this._teleported) this._setStableHeights(true, { why: 'gapSlab' });
        // Dead anchor (removed by a runs pass / trim) → insert right after the
        // sentinel, i.e. at the TOP of history — never null (= list end, which
        // corrupted ordering by appending older records below the live tail).
        // E4 stage 1 (the ten lines §4 find 11; 主开发 r9089 (6)): an older card drawn before whose new copy differs is REPLACED IN PLACE by id
        // (the range's cards only: E1's slab answers as it stood) — BEFORE the place to insert is taken: the anchor and the reader's card
        // follow the new element, and a part the person opened stays open
        const replacedIds = new Set();   // r9142's scene find: a card replaced here is never drawn again — E1's draw rule keeps a «gap:» id (a view's form) out of its one-id check
        if (data && data.cards === 'range') {
          const drawnEls = new Map();
          for (const g of this._messageList.querySelectorAll('.chat-gap-msg[data-gap-id]')) drawnEls.set(g.dataset.gapId, g);
          const drawn = new Map([...drawnEls].map(([id, g]) => [id, g._gapMark || '']));
          for (const msg of slabCardsToReplace(msgs, drawn, { lines: new Map([...drawnEls].map(([id, g]) => [id, gapLineOf(g, data.file)])) })) {
            const old = drawnEls.get(String(msg.id)), el = old && old.isConnected ? this._redrawGapCard(old, msg, { mark: cardMark(msg) }) : null;
            if (!el) continue;
            replacedIds.add(String(msg.id));
            if (el === old) continue;   // r15270 (10): a question being answered stays under the person
            el._lineFile = (data && data.file) || null; if (Number.isFinite(msg.srcLine)) el.dataset.line = msg.srcLine;   // this page's file, and the line there
            if (reader && reader.el === old) reader.el = el;
          }
        }
        const insRef = markerEl._gapAnchor && markerEl._gapAnchor.parentNode === this._messageList
          ? markerEl._gapAnchor : markerEl.nextSibling;
        // E1 (主开发 r7068): ONE ID A CARD — a slab card whose id the page already holds (its window, or a slab drawn before) is not
        // drawn again (the release inserted every card: no id check)
        // 主开发 r11222 (1): by BOTH names of a typed message (its hash id and its record's: cardNames) — one card whichever this page took first
        // 主开发 r11411 R4 (b): the record's id a hash card WEARS is held apart from the ids — two folded sends (one record) are two cards
        // 主开发 r16180: …and by the LINE each is read from: one name at two lines is two places of the file, both drawn
        const held = new Map(), lines = new Map();
        for (const m of this._messages || []) holdNames(held, m);
        for (const g of this._messageList.querySelectorAll('.chat-gap-msg[data-gap-id]')) { holdNames(held, { id: g.dataset.gapId, uuid: g._gapUuid }); lines.set(g.dataset.gapId, gapLineOf(g, data && data.file)); }
        for (const msg of slabCardsToDraw(msgs, held, { lines })) {   // r8097: in the conversation's own id form only (src/lib/history-causes.js)
          if (msg && msg.id != null && replacedIds.has(String(msg.id))) continue;   // replaced in place above: one card
          const el = this._renderGapMsg(msg);
          if (!el) continue;
          el._lineFile = (data && data.file) || null;
          this._messageList.insertBefore(el, insRef);
          inserted.push(el);
          if (!firstInserted) firstInserted = el;
        }
        // MEASURED heights for the slab, like a window slab (verifier r1): with
        // content-visibility on, a gap slab's 80 px placeholders flipped to
        // their real size under the reader, and native scroll anchoring
        // answered every flip inside the frame — a 2,800 px fling moved the
        // reader's card under 110 px, in both directions, with an empty ring.
        this._reserveFreshHeights?.(inserted);
        // 主开发 r8943 (1) / (3), r9089 (5): an older page the hub drew BY ITSELF says so in plain words where it begins — past the budget
        // once among the drawn pages (it holds for them all), the late page and the lane's failed page at EACH such page; never only a code
        const words = rangeNoteWords(data && data.cards);
        const saidOnce = data && data.cards === 'over-budget' && !!this._messageList.querySelector('.chat-range-note[data-range-note="over-budget"]');
        if (words && !saidOnce) {
          const note = document.createElement('div'); note.className = 'chat-msg chat-msg-system chat-gap-msg chat-range-note'; note.dataset.rangeNote = data.cards; note.dataset.noteOf = 'above';
          const inner = document.createElement('div'); inner.className = 'chat-system'; inner.textContent = words; note.appendChild(inner);
          this._messageList.insertBefore(note, insRef);
        }
        said = this._sayNotChecked?.(data, insRef, 'above', !inserted.length && !replacedIds.size) || null;   // 主开发 r15902: at this page's own edge, where a reader going up meets it first
        // FOLD FIRST, as a page of the window does (inc-mub8xwrb-z57x): the steps of this page stand folded before the landing measures it. Folded
        // 180 ms later, the page shrank under a reader who had just been given what the wheel asked for
        this._updateRuns?.();
      });
      // Next (older) slab inserts above the one we just added
      if (firstInserted || said) markerEl._gapAnchor = firstInserted || said;   // a page of no new card: the older ones go above its sentence
      if (Number.isFinite(data?.fromLine)) {
        markerEl._gapCursor = data.fromLine;
        markerEl._gapRetryAt = 0;
        markerEl._gapMoved = false;   // the road reads the present file again
      } else {
        // 200 OK but no fromLine = `{gap:null}` — the server could not resolve
        // the transcript at all (remote cache still empty / file gone). That is
        // NOT "we reached line 0", so keep the cursor and let the user retry
        // instead of ending paging (the ?host= fix makes the remote case
        // resolvable, this is the belt).
        this._trace?.('gapUp:fail', { why: 'nofrom' });
        if (this._teleported && this._atRoadEnded && data && data.gap === null) { markerEl._gapRetryAt = Infinity; this._atEndedRow(); return; }   // 主开发 r10339 LAW (2): no Retry that cannot read
        failed();
        return;
      }
      metric('gap-slab-load-ms', performance.now() - _t0);
      if (!anchoredOk) {
        // fallback: old delta math (no usable anchor)
        this._traceExpect?.('gapUp:delta');
        this._messageList.scrollTop = scrollTopBefore + (this._messageList.scrollHeight - scrollHeightBefore);
      }
      // THE LANDING (inc-mubvu3a4-x8sb): every slab names its size, where the
      // cursor moved to, whether the anchor held, and the geometry it left —
      // the seek path shipped no evidence at all before this.
      // (1') THE READER's OWN CARD back where it was, as far as the scroll range allows; what its END could not give back
      // (the window's content shorter than the viewport) is taken from the carried notch landing with it, so the card ends
      // exactly one carried notch from where it was
      let rest = 0;
      if (reader && reader.el.isConnected) {
        const list = this._messageList, at = this._standsAt?.(reader.el) || reader.el, top = at === reader.el ? reader.top : Math.max(0, reader.top), d = (at.offsetTop - list.scrollTop) - top;   // folded with the steps this page brought above it: its head stands in its place, and in sight (deep inside a long card there is no such place in a head)
        if (Math.abs(d) >= 1) {
          this._traceExpect?.('gapUp:reader'); list.scrollTop += d;
          rest = Math.max(0, (at.offsetTop - list.scrollTop) - top);
          this._trace?.('gapUp:reader', { px: Math.round(d), rest: Math.round(rest) });
        }
      }
      // the carried wheel-up notch lands here too (the seek path used to eat it)
      const owed = this._wheelCarryDir === 'up' ? this._wheelCarry || 0 : 0, gave = this._applyWheelCarry?.('up', 'gapUp:carry', { less: rest });
      more = markerEl._gapCursor > 0 && !!this._foldedShort?.('up', inserted, owed - rest - (gave || 0));
      this._trace?.('gapUp:done', { n: msgs.length, from: data.fromLine, anchored: anchoredOk, st: Math.round(this._messageList.scrollTop), sh: this._messageList.scrollHeight, dsh: this._messageList.scrollHeight - scrollHeightBefore, kids: this._messageList.childElementCount });
      this._scheduleAxSync?.('gapUp'); // the reader's band lands with the slab (chat-view.js _syncAxExposure)
      // (2) the slab's rows settle above the reader: ONE authority answers each size change — a TAIL-MODE slab, the one that
      // runs with stable heights (a teleported view keeps content-visibility and its own landing regime: not measured, not changed)
      if (!this._teleported) this._watchGapSettle(reader, reader && this._standsAt ? this._standsAt(reader.el) : null);   // (2) seeded with (1)'s card: the card being read when the slab landed, or the head it stands folded in
      if (this._teleported) this._trimGapDom('bottom');
      if (markerEl._gapCursor <= 0) this._finishSeek(markerEl, btn);
    } catch (e) {
      // Anything thrown between the fetch and the insert (a renderer blowing up
      // on one record) used to leave the sentinel silently stuck.
      this._trace?.('gapUp:fail', { why: 'throw' });
      failed();
    } finally {
      endLoad();
      if (markerEl._gapLoading === mine) markerEl._gapLoading = false;
      if (btn && btn.isConnected) { btn.disabled = false; btn.textContent = origLabel; }
      if (more && !this._disposed) this._loadEarlierGap(markerEl, null, { via: 'folded', quiet }); else if (late && !this._disposed) this._maybeSeekEarlier();
      this._carryRoadOver?.('up');   // as in _loadLaterGap
    }
  },

    /** 主开发 r9361 / r9421: the road a page the hub sent back takes (src/history-at.js backRoad) — this view's window and resident */
    _atBackRoad({ later = false, cursor = null } = {}) { return backRoad({ windowStart: this._windowStart, first: this._floorAt(), olderFrom: this._olderFrom(), later, cursor }); },

    /** 主开发 r9361 / r9421: a page the hub sent back takes the road that CAN read — the hub's list above the window by index (a first page);
     *  the LINE road from the resident's start (asked again at once); (b) a page at the hub's first card that does not know that start asks
     *  for it ONCE (the release's own info ask) before it speaks; else the retry row, its sentence true for its cause (rowCode) — or, when
     *  the resident starts at line 0, the window holds the file's first line: that is the start, said as the start. */
    async _atGoBack(markerEl, btn, code, data, failed, { later = false, auto = false, quiet = false } = {}) {
      if (this._windowStart === 0 && !this._historyFloor && !(this._gapBounds && Number.isInteger(this._gapBounds.tailStartLine))) {
        const epoch = markerEl._gapEpoch || 0, jumps = this._gapJumps || 0;
        const learned = await this._atLearnStart(auto, quiet);
        if (!this._atStill(markerEl, epoch, jumps) || learned.stale) { this._trace?.('atUp:stale', { after: 'info' }); return; }   // r9479 (5): a jump crossed the ask — nothing scheduled
        if (!learned.ok) { failed(true, learned.code || null); return; }   // the info ask's own cause, by name
        if (learned.none) { markerEl._gapRetryAt = Date.now() + 5000; if (btn) btn.remove(); return; }   // r9479 (6): no start = the release's reading — no older history (once a press)
      }
      if (this._historyFloor && this._windowStart <= this._floorAt() && this._olderFrom() == null) { this._olderUnknown(markerEl); return; }
      const road = this._atBackRoad({ later, cursor: markerEl._gapCursor });
      this._trace?.('atUp:road', { code, road, later: later ? 1 : 0 });
      if (road === 'index') { this._extendTop(50, { index: true, quiet }); return; }   // (the caller's finally ends this load's span)
      if (road === 'line') { markerEl._gapCursor = this._olderFrom(); setTimeout(() => this._loadEarlierGap(markerEl, btn, { auto: false, via: 'history-at-line', quiet }), 0); return; }
      if (this._windowStart === 0 && this._gapBounds && this._gapBounds.tailStartLine === 0) { this._finishSeek(markerEl, btn); return; }
      const rc = this._atRowCode(code, data && data.why);
      if (rc === 'over-budget') { failed(false, rc, { press: 'none' }); return; }   // r9479 (3): final for this file — the row names the jump, no Retry
      failed(true, rc);
    },
    /** r9421 (b): the resident's start from the hub, ONCE (the release's info ask, under the road's word) → { ok, code? } */
    async _atLearnStart(auto = false, quiet = false) {
      const base = this._gapQueryBase();
      if (!base) return { ok: false };
      const rec = this._askRecord('info');
      const info = await this._gapFetch(`/api/session-history-gap?${base}&info=1${this._gapSidQ()}${this._atQ()}${auto || quiet ? '' : '&press=1'}`, quiet ? {} : null);
      if (!this._askStill(rec)) return { ok: true, stale: true };   // 主开发 r10016 (a): a crossed wait writes no start (the caller schedules nothing)
      if (!info.ok) return { ok: false, code: info.code || null };
      const t = info.data && info.data.gap ? info.data.gap.tailStartLine : null;
      if (Number.isInteger(t)) { this._gapBounds = { ...(this._gapBounds || {}), tailStartLine: this._ownStart(t) }; this._gapStartFile = (info.data.gap && info.data.gap.file) || null; }   // r9822: the start and the file it came from
      return Number.isInteger(t) ? { ok: true } : { ok: true, none: true };   // r9479 (6): an answer with no start (no transcript, the copy not taken yet)
    },
    /** r9421 (c) / 主开发 r9479 (2), THE BAND: the hub's present resident start FILLS a start the page does not know — a start the page
     *  KNOWS is the first line its window was drawn from and is never moved by an answer: the line road reads up to it, so lines between a
     *  LOWER present start and the window are FETCHED (the range up to the window's own first line) or refused by name (the row says
     *  why) — never a band no road reads and nothing mentions. A higher present start is read below the window by the same ask. */
    _atAdoptStart(data) { if (data && !this._historyFloor && Number.isInteger(data.tailStartLine) && data.file && !(this._gapBounds && Number.isInteger(this._gapBounds.tailStartLine))) { this._gapBounds = { ...(this._gapBounds || {}), tailStartLine: data.tailStartLine }; this._gapStartFile = data.file; } },   // 主开发 r10016 R2: never a start without its file
    /** r9479 (5): the sentinel's epoch and the jumps are what they were before an await — else the continuation schedules nothing */
    _atStill(markerEl, epoch, jumps) { return !this._disposed && (markerEl._gapEpoch || 0) === epoch && (this._gapJumps || 0) === jumps; },
    /** r9479 (law 1): the mark of the file the asked line belongs to — the road's own (its last answer), a teleported view's (its jump) */
    _atAskFile(markerEl) { return (this._teleported ? this._gapTeleFile : this._atHeldFile(markerEl)) || null; },
    /** 主开发 r10016 R2: a reply that names the present file takes the road's mark AND its start together (a start and its file are a pair) */
    _atTakeStart(markerEl, data) {
      if (!data || !data.file) return;
      markerEl._gapFile = data.file; this._gapStartFile = data.file;
      if (Number.isInteger(data.tailStartLine)) this._gapBounds = { ...(this._gapBounds || {}), tailStartLine: this._ownStart(data.tailStartLine) };
    },
    /** 主开发 r10016 (a), THE ASK's OWN RECORD — the check moves into the act: taken when an ask is SENT — `door` (up · later · tele ·
     *  info · probe), the file it carried and the counts that tell a redraw (_gapRedraws), a jump (_gapJumps) and a forget (_gapForgets);
     *  its reply is judged against this record alone (_atJudge), never against the view's file marks of the moment. `on`: the
     *  conversation's word historyAt. The switch off, the page is the release (its own checks alone), but for the START: that goes with its list whatever
     *  the switch says (_askStill) */
    _askRecord(door, file = null) { const sent = this._askSent || (this._askSent = {}); sent[door] = (sent[door] || 0) + 1;   // 主开发 r10339 LAW (1): its door's SEND count
      return { door, seq: sent[door], file: file || null, on: this._historyAt === true, redraws: this._gapRedraws || 0, jumps: this._gapJumps || 0, teleLands: this._gapTeleLands || 0, forgets: this._gapForgets || 0, copies: this._copyRedraws || 0 }; },
    /** the record still current: nothing redrew, forgot — or, unless `jumps` is false (the map's probe: its facts are the file's, not the
     *  window's), jumped — since its ask was sent. 主开发 r10339 LAW (1), OF OVERLAPPING JUMPS THE LAST ONE ASKED IS THE ONE THAT LANDS: an
     *  ask is stale when a NEWER ask of its own door was SENT, or when the window it was asked for is gone (a redraw, a forget, a jump of
     *  another kind) — a jump's own door never counts its OLDER asks' landings (a drag's replies in flight: the release point lands) */
    _askStill(rec, { jumps = true } = {}) {
      if (this._disposed || (rec && (rec.copies || 0) !== (this._copyRedraws || 0))) return false;   // B-1309 step A: asked of a file this window is no longer drawn from, the road's word or not
      if (!rec) return true;
      const forgot = rec.forgets !== (this._gapForgets || 0), gone = forgot || rec.redraws !== (this._gapRedraws || 0);
      if (forgot && (rec.door === 'probe' || rec.door === 'info')) return false;   // 主开发 r16897 (2a1), WHATEVER THE SWITCH SAYS: what these two bring is the START, and the start belongs to the list the window was drawn from. Each road that changes the list forgets; a redraw of the same one (a view healed) does not cross them
      if (!rec.on) return true;
      if (rec.seq != null && rec.seq !== ((this._askSent && this._askSent[rec.door]) || 0)) return false;   // a newer ask of its own door was sent
      if (gone) return false;
      if (!jumps) return true;
      if (rec.door === 'tele') return rec.jumps - (rec.teleLands || 0) === (this._gapJumps || 0) - (this._gapTeleLands || 0);   // a jump of another kind
      return rec.jumps === (this._gapJumps || 0);
    },
    /** THE JUDGE of a reply against its ask's record → 'stale' (a redraw, a jump or a forget crossed the wait: the reply writes nothing) ·
     *  'moved' (the hub refused the file the ask carried, or the reply names another file than it carried) · 'read' (lines of the file
     *  the ask carried — an ask that carried none reads the file the reply names) */
    _atJudge(rec, data, opts) {
      if (!this._askStill(rec, opts)) return 'stale';
      if (data && data.refused === 'file-moved') return 'moved';
      if (data && data.file && rec && rec.file && data.file !== rec.file) return 'moved';
      return 'read';
    },
    /** r9822 MUST ONE: the file the road's position belongs to — its own last answer's, else the file its start came from */
    _atHeldFile(markerEl) { return (markerEl && markerEl._gapFile) || this._gapStartFile || this._historyFloor?.file || null; },
    /** r9822 MUST TWO, THE LAW: A START BELONGS TO THE WINDOW IT WAS LEARNED FOR — a redraw of the window from an attach answer (a re-attach,
     *  the press «Open again», a full reset) forgets what the page knew of the resident: its start, the start's file, the map's file; the
     *  map's probe asks again (loadHistory → _initGapMinimap) and the road learns a start before a line is asked by it (the info ask). A probe
     *  still out for the list before blocks the new one no more: its mark goes with the rest, and the strip drawn from the old map (chat-minimap.js
     *  forgetExtent), and «No earlier messages» said of the old list, and the Retry of a jump to a place of it */
    _forgetResident() { this._gapForgets = (this._gapForgets || 0) + 1; this._chatMinimap?.forgetExtent?.(); if (this._historyStatusAbout === 'start' || this._historyStatusAbout === 'place') this._hideHistoryStatus?.(); this._noEarlierSaid = false; this._gapMinimapLoading = false; this._gapMinimapActive = false; this._gapBounds = null; this._gapStartFile = null; this._gapMapFile = null; this._trace?.('gap:forget', {}); },   // r10016 (a): counted — a reply asked before it writes nothing
    /** B-1309 step A: this window is drawn again from ANOTHER file (a history window: its copy moved; a live one: its list was read anew): the old
     *  one's lines, start, sentinel and map go, what a search found too, and an ask still out answers nobody (_askStill) — the new file's
     *  own probe asks again (loadHistory) */
    _forgetCopy() { this._copyRedraws = (this._copyRedraws || 0) + 1; this._forgetResident(); try { this._seekSentinel?.remove(); } catch { } this._seekSentinel = null; this._chatMinimap?.startOver?.(); this._search?.placesGone?.(true); },
    /** r9479 (law 1): a line asked of a file that moved. On the road: the next older page goes BY ID — the topmost card the road drew that
     *  carries a record's id (else the window's anchor) — in the present file, from its present start; an id it does not hold is said with
     *  the press (the refused branch). A teleported view: the row with the press. */
    async _atFileMoved(markerEl, btn, data, failed, { atOn = false, quiet = false } = {}) {
      this._trace?.('atUp:moved', { at: atOn ? 1 : 0 });
      const top = atOn ? this._atRoadTopId() : null;
      if (!top) { failed(false, 'file-moved', { press: 'reopen' }); return; }
      if (data.file) { markerEl._gapFile = data.file; this._gapStartFile = data.file; }   // r9822: the refusal names the present file — the road's now
      if (Number.isInteger(data.tailStartLine)) this._gapBounds = { ...(this._gapBounds || {}), tailStartLine: this._ownStart(data.tailStartLine) };   // the old file's lines are not this one's
      markerEl._gapMoved = true; markerEl._gapCursor = null; markerEl._gapReanchor = top;
      setTimeout(() => this._loadEarlierGap(markerEl, btn, { auto: false, via: 'file-moved', quiet }), 0);
    },
    _atRoadTopId() {
      for (const g of this._messageList.querySelectorAll(':scope > .chat-gap-msg[data-gap-id]')) if (anchorable(g._gapUuid)) return g._gapUuid;
      return anchorOf(this._messages);
    },
    /** r9479 (3): a file that moved under a teleported view's newer page — the row with the press that opens it again */
    _atMovedRow() { this._showHistoryStatus(slabFailedWords('file-moved'), { kind: 'error', final: true, retry: () => this._atReopen(), retryLabel: t('Open again') }); },
    /** r9479 (3): THE PRESS — the window's own reload (a live window re-attaches, a view re-sends its view request): nothing is drawn over
     *  what the person reads until they press */
    _atReopen() {
      this._trace?.('atUp:reopen', {});
      // r9822 MUST TWO: «open it again to read it as it is now» — a live window's re-attach REDRAWS from the hub's answer (the poisoned heal's
      // road: _fullViewReset, which forgets the resident); a view re-sends its view request (a different file redraws its slab)
      if (!this._readOnly) this._seqPoisoned = true;
      else this._reopenForce = true;   // 主开发 r10016 R5: a view's press forgets and redraws too, even when the slab it gets back is the one drawn
      this._reloadHistory({ press: true });
    },
    /** 主开发 r10339 LAW (2), EVERY DOOR THAT SENDS THE ROAD WORD HEARS EVERY REFUSAL THE ROAD CAN ANSWER — a jumped view's older page (it
     *  carries the word since r10016; the live road hears them in its own branch): «the road is off» (the owner's one rollback, while the
     *  page is open) ends the word for this page at once and the ask goes again ONCE without it — the release's whole-file page; a range
     *  not ready shows its cause's own row (over budget: final, no Retry; late: «try again in a moment», which can come true) → heard */
    _atRefusalHeard(markerEl, btn, data, failed, quiet = false) {
      if (data.refused === 'history-at-off') { this._historyAt = false; this._atRoadEnded = true; this._trace?.('atUp:off', { door: 'jumped' }); setTimeout(() => this._loadEarlierGap(markerEl, btn, { auto: false, via: 'history-at-off', quiet }), 0); return true; }
      if (data.refused === 'range-not-ready') { const rc = this._atRowCode('range-not-ready', data.why); this._trace?.('atUp:back', { code: 'range-not-ready', cause: data.why || null, jumped: 1 }); if (rc === 'over-budget') failed(false, rc, { press: 'none' }); else failed(true, rc); return true; }
      return false;
    },
    /** 主开发 r10339 LAW (2), as its table read it (JUP x HAO at be4e38d2a): the road ended under a jumped view of a conversation the hub holds
     *  WHOLE — the release keeps no gap there (it reads such a conversation by index, from its latest messages, and never jumps in it), so
     *  the ask without the word is answered none and no Retry can read: the row says so, final, its press the one that reads */
    _atEndedRow() { this._showHistoryStatus(t('This view was opened by a setting that has since been turned off, so it can\'t load more here — go to the latest messages to read the whole conversation'), { kind: 'error', final: true, retry: () => this._scrollBtn?.click(), retryLabel: t('Go to the latest messages') }); },   // its press IS the ↓ press (a named door of test-conversation-needs ⑩g: no new jump entry)
    /** 主开发 r10462 (1) (2): THE HUB SAID THE ROAD IS OFF (any door's reply, _gapFetch) — the page's word ends at once and the mark that the road
     *  ended here stands until an attach says the road is on; → whether this ask goes again without the word (an older page keeps its own road) */
    _atRoadOff(url) { this._historyAt = false; this._atRoadEnded = true; this._trace?.('atRoad:off', {}); return !/[?&](before|endLine)=/.test(String(url)); },
    /** 主开发 r10462 (3): a live window that holds every message of the conversation — no row stands beside it (a jump there lands by time) */
    _atShowsWhole() { return !this._teleported && this._windowStart === 0 && (this._messages || []).length >= (this._total || 0); },
    /** r9421 (a): the row's code word (src/history-at.js rowCode) */
    _atRowCode(code, why) { return rowCode(code, why); },

    _finishSeek(markerEl, btn) {
    this._atStart = true;   // the file's first line was read, by whichever road; one place forgets it again (chat-floor.js _forgetOlder)
    this._trace?.('seek:finish', { st: Math.round(this._messageList.scrollTop), sh: this._messageList.scrollHeight });
    if (btn) btn.remove();
    this._gapObserver?.unobserve(markerEl);
    if (markerEl._isSeekSentinel) markerEl.remove();
  },

    /** 主开发 r15270 (10): A CARD WHOSE QUESTION IS STILL OPEN IS NEVER DRAWN AGAIN UNDER THE PERSON. A redraw is a new element: the answer
     *  half-typed in the question's box, the options picked and the page of it went with the old one — and a helper's card is edited every few
     *  seconds while the helper runs. Such a card keeps its element: it takes the new record (a later redraw starts from it), each of its
     *  asks is patched as a live card's (renderHelperAsks: an ask whose state did not change keeps its node) and its state chip changes
     *  (chat-view _patchChipOn). A question of two buttons is kept as well (主开发 r15902: an older page shows it since then): the first press of
     *  a command with hidden characters arms the second, and a new button is not armed. Kept only while its own controls stand on it: a press
     *  turns them into its words at once, and when the hub did not take that answer, its edit must draw them again.
     *  → whether the card was kept; false: its question is over, or it holds none — drawn again as before */
    _keepOpenAsk(el, next) {
      const open = [...el.querySelectorAll('.chat-permission-inline')].filter((s) => s.querySelector('.chat-ask-form, .chat-perm-allow')).map((s) => String(s.dataset.requestId));
      if (!open.length) return false;
      const p = next.permission, asks = Array.isArray(next.helperAsks) ? next.helperAsks : [];
      const own = !!p && !p.resolved && !p.stale && (next.status == null || next.status === 'pending') && open.includes(String(p.requestId));   // the call's own question: over with the call
      if (!own && !asks.some((a) => open.includes(String(a.requestId)) && isWaiting(askState(a, next)))) return false;
      el._rawMsg = next;
      if (asks.length) this._renderers.renderHelperAsks(el, next);
      this._patchChipOn?.(el, next);
      if (next.rewound) this._markRewoundEl(el, next.rewound);   // taken back with its question open: the kept element wears the mark too (r16007)
      return true;
    },

    /** 主开发 r16001: a card an OLDER page had drawn is the list's now (a deliverable written again): the hub's edit says so (`movedOn`, before the card
     *  is born at the list's end), and the page's copy goes; the reader stays where they are. A page still on its way hears it as any edit: it may have
     *  been answered after the card's birth, and what it brings then is the list's card, which stays (`aside` says whose a copy is) */
    _dropGapCard(id) {
      const els = [...this._messageList.querySelectorAll('.chat-gap-msg')].filter((el) => el.dataset.gapId === String(id) && el._rawMsg?.aside === 'pages'), drop = () => { for (const el of els) el.remove(); };
      if (els.length && !this._pinned && this._withViewportAnchor) this._withViewportAnchor(drop); else drop();
      return els.length;
    },

    /** 主开发 r10571 (d) (lane lg-rewind): an edit for a card drawn on an OLDER page — never in this window's array. A result appended
     *  later reaches it IN PLACE: a range's card by its own id (the whole's ids), E1's slab card by its CALL's id (fields.farResult: the
     *  converter's word for a result whose call has no card in the window) — a still-running card only; a part opened stays open */
    _editGapCard(id, fields) {
      if (!this._messageList || !fields) return 0;
      if (fields.movedOn) { const gone = this._dropGapCard(id), { movedOn, ...since } = fields; if (!Object.keys(since).length) return gone; fields = since; }   // what the card said after its move is of the copy that stays
      let n = 0;
      try {
      const far = fields.farResult && typeof fields.farResult.toolCallId === 'string' ? fields.farResult : null;
      for (const old of [...this._messageList.querySelectorAll('.chat-gap-msg')]) {
        const m = old._gapRecord || old._rawMsg; if (!m || !old.isConnected) continue;
        let next = null;
        if (far) {
          if (m.toolCallId !== far.toolCallId || m.status !== 'pending') continue;
          const c0 = Array.isArray(m.content) && m.content[0] ? m.content[0] : {}, { toolCallId, ...res } = far;
          next = { ...m, status: far.status === 'error' ? 'error' : 'complete', toolStatus: far.status,
            content: [{ type: 'tool_result', toolCallId, toolName: c0.toolName || m.toolName, input: c0.input, ...res }] };
        } else {
          if (String(old.dataset.gapId || '') !== String(id)) continue;
          next = { ...m, ...fields };
        }
        if (this._redrawGapCard(old, next)) n++;
      }
      } catch (e) { this._trace?.('gapEdit:failed', { id: String(id), why: (e && e.message) || String(e) }); }   // never into the op loop: a throw there poisons the view's sequence
      return n;
  },

    /** THE ONE REDRAW OF A CARD DRAWN BY ITS FILE LINE, in place: an edit of it, a newer copy a later page brings (`mark`: that copy's own), the chat's look
     *  changed. A question being answered stays under the person, a part they opened stays open, and the element takes the old one's place by the
     *  one door every swap goes through (chat-view _swapMessageEl), so a card folded with its steps stays folded. → the element that stands, or null */
    _redrawGapCard(old, rec = old._gapRecord || old._rawMsg, { mark = old._gapMark } = {}) {
      if (!rec) return null;
      const id = old.dataset.gapId, next = id && String(rec.id) !== id ? { ...rec, id } : rec;   // re-keyed since it was drawn: its record's own id is the old one
      if (this._keepOpenAsk?.(old, next)) return old;
      const el = this._renderGapMsg(next); if (!el) return null;
      const opens = [...old.querySelectorAll('details')].map((d) => d.open);
      [...el.querySelectorAll('details')].forEach((d, i) => { if (opens[i]) d.open = true; });
      this._swapMessageEl(old, el);
      el._gapMark = mark; el._gapUuid = next.uuid || old._gapUuid || null;   // the swap laid the old card's over them
      if (this._seekSentinel?._gapAnchor === old) this._seekSentinel._gapAnchor = el;   // the next older page goes above it still
      return el;
    },

    /** 主开发 r15902: AN EDIT THAT COMES WHILE A PAGE IS BEING READ IS NOT LOST. The hub answers with its cards as they stand at that moment; what
     *  changes after it (the question answered in another window, the call's outcome, a message taken back) reaches this page by the socket,
     *  maybe before the answer does, and finds no card: the page then drew a question that is over, its buttons live, and no edit came again.
     *  So each ask keeps the edits of its time (chat-view _onEditMessage tells it every one, whether its card stands in the window or not; the
     *  laying itself tells nobody), one a card (a later one over an earlier), and lays them on the cards once its page is drawn:
     *  the drawing follows the answer in the same turn of the loop, this in the next. A card re-keyed meanwhile (`to`: REKEY_PAGE's row) takes
     *  its new id first. → the word that ends it */
    _editsMeanwhile() {
      const kept = new Map(), keys = [], out = this._gapOut || (this._gapOut = new Set());
      const met = (id, fields, to = null) => {
        const key = fields && fields.farResult ? `far:${fields.farResult.toolCallId}` : String(id), was = kept.get(key);
        if (to) { keys.push([id, to]); if (was) { kept.delete(key); kept.set(String(to), [to, was[1]]); } } else kept.set(key, [id, { ...(fields && fields.movedOn ? null : was && was[1]), ...fields }]);   // what was said before a move is of the copy that goes
      };
      out.add(met);
      return () => setTimeout(() => {
        out.delete(met);
        if (this._disposed) return;
        for (const [from, to] of keys) this._rekeyCard(from, to);
        for (const [id, fields] of kept.values()) this._editGapCard(id, fields);
      }, 0);
    },

  /** The FOURTH path that builds an element for a message (round 3): a seek
   *  slab's records. Its elements deliberately never enter `this._elements`
   *  (they are outside the virtual window's accounting), which is exactly why
   *  the round-2 hook — keyed to `_elements.set` — missed it, and a retraction
   *  reached through a gap slab rendered as ordinary live history. That is the
   *  §2.10 failure itself: past 34MB (JSONL_HEAD_BYTES + JSONL_TAIL_BYTES) the
   *  seek path is the ONLY way to read that history, the server's `gapSlab`
   *  normalizes the slab through the same message manager, and codex carries
   *  `thread_rolled_back` in the ROLLOUT — so `msg.rewound` genuinely arrives
   *  here. Marks are re-derived from view state like everywhere else. */
    _renderGapMsg(msg) {
    let el;
    switch (msg.role) {
      case 'user': el = this._renderers.renderUserMsg(msg); break;
      case 'assistant': el = this._renderers.renderAssistantMsg(msg); break;
      case 'tool': el = this._renderers.renderToolMsg(msg); break;
      case 'system': { const r = this._renderers.renderSystemMsg(msg); el = r?.el || null; break; }
      default: return null;
    }
    if (!el) return null;
    el.classList.add('chat-gap-msg');
    if (msg.id != null) el.dataset.cardId = String(msg.id);   // E5: a search hit's landing compares it (never the window's data-msg-id: its trims count those)
    // ROW B-54e3 unit 5 (主开发 r15242 (c)): EVERY CARD DRAWN BY A FILE LINE CARRIES THE ID BY WHICH AN EDIT FINDS IT (_editGapCard) — set here, on
    // every road that draws one: the older page alone set it, so an Allow given in another window, or the call's outcome, never changed the
    // card a jump (or a newer page below it) had brought. With it the mark of the copy drawn (E4: the replace rule) and its record's id
    // (E7 step two, 主开发 r9479: a road that moved files goes on from it, _atRoadTopId)
    if (msg.id) { el.dataset.gapId = msg.id; el._gapMark = cardMark(msg); }
    onlyTheLater(el);
    if (msg.role === 'system') el._gapRecord = msg;   // the renderer keeps a stub on such a card (renderSystemMsg): its details, and an edit of it, need the record
    el._gapUuid = msg.uuid || null;
    if (Number.isFinite(msg.srcLine)) el.dataset.line = msg.srcLine;
    if (msg.ts) el.dataset.ts = msg.ts;
    this._applyElementMarks(el, msg);
    this._renderers.addWrapToggles(el);
    this._renderers.addOpenInEditorBtn(el);
    return el;
  },

    /** 主开发 r15902: THE PAGE COULD NOT BE CHECKED FOR MESSAGES TAKEN BACK LATER (the hub's word `takenBack`, src/routes/sessions.js) — a person reads it on
     *  that page, on each of the three roads that draw one by file line. `of`: where the cards it speaks of stand — a trim that takes the last
     *  of them takes the sentence too (_trimGapDom); a jump's stands among its cards and names no side. `bare`: the page brought no card this window
     *  did not hold (主开发 r16333): nothing to doubt then, but the hub's own cards are missing all the same, and that is said; beside
     *  such a page's row no sentence stands twice (two pages of cards each keep their own). → the row, or null */
    _sayNotChecked(data, before, of = '', bare = false) {
      const beside = before ? [before, before.previousElementSibling] : [this._messageList.lastElementChild], stands = (w) => beside.some((el) => el && el.dataset.rangeNote === 'taken-back' && (bare || el.dataset.bare) && String(el.textContent).includes(w));
      const words = [bare ? null : notCheckedWords(data && data.takenBack), notPlacedWords(data && data.ownCards)].filter((w) => w && !stands(w)).join(' ');
      if (!words) return null;
      const row = document.createElement('div'), inner = document.createElement('div');
      row.className = 'chat-msg chat-msg-system chat-gap-msg chat-range-note'; row.dataset.rangeNote = 'taken-back'; if (of) row.dataset.noteOf = of; if (bare) row.dataset.bare = '1';
      inner.className = 'chat-system'; inner.textContent = words; row.appendChild(inner);
      this._messageList.insertBefore(row, before);
      return row;
    },

    _reportVisibleTsRange() {
    if (!this._gapMinimapActive) return;
    const list = this._messageList;
    const lr = list.getBoundingClientRect();
    // Teleport = browsing history, so every visible message is historical: any ts
    // past the conversation's last real turn is a Date.now() fallback the
    // normalizer stamped on slab records that lacked a timestamp (orphan tool
    // results). Ignore those or they'd stretch the thumb to the recent end.
    const ceil = this._teleported && this._convoLastTs ? this._convoLastTs + 1000 : Infinity;
    let minTs = null, maxTs = null;
    // Document order lets us skip both tails: resume near the last frame's
    // first-visible index instead of rect-measuring the whole above-viewport
    // prefix, and break at the first element below the viewport — this ran
    // getBoundingClientRect on EVERY rendered message per scroll frame
    // (thousands in a teleport slab; audit round-3).
    // A card folded with its steps has no box (its rect is 0 at 0): it is seen where its run's head is, so the heads are read with the cards
    // (told by its class: a rect is asked of what has one, or a page of steps would be measured whole in each scroll frame)
    const els = list.querySelectorAll('.chat-msg, .chat-run-header'), boxed = (r) => r.width > 0 || r.height > 0, inRun = (el) => el.classList.contains('chat-run-collapsed');
    let start = Math.min(this._visStartIdx || 0, Math.max(0, els.length - 1));
    // The remembered index may now be past the viewport (scrolled up) — walk
    // back while the element at start is still below the viewport top.
    for (let r; start > 0 && (inRun(els[start]) || (r = els[start].getBoundingClientRect(), !boxed(r) || r.bottom >= lr.top));) start--;
    let firstVisible = -1, head = null;
    for (let i = start; i < els.length; i++) {
      const el = els[i], isHead = el.classList.contains('chat-run-header'), folded = !isHead && inRun(el);
      if (folded && !head) continue;
      const rc = folded ? head : el.getBoundingClientRect();
      if (isHead) head = rc;
      else if (!folded && !boxed(rc)) continue;
      if (rc.top > lr.bottom) break; // document order: everything after is below the viewport
      if (rc.bottom < lr.top) continue; // above the viewport
      if (firstVisible < 0) firstVisible = i;
      if (isHead) continue;
      const ts = Number(el.dataset.ts) || this._tsOfRenderedEl(el);
      if (!ts || ts > ceil) continue;
      if (minTs == null || ts < minTs) minTs = ts;
      if (maxTs == null || ts > maxTs) maxTs = ts;
    }
    this._visStartIdx = firstVisible >= 0 ? firstVisible : 0;
    if (minTs != null) this._chatMinimap.setVisibleTsRange(minTs, maxTs);
  },

    _tsOfRenderedEl(el) {
    const id = el.dataset.msgId;
    if (!id) return 0;
    const m = this._messages.find(mm => mm.id === id);
    return m?.ts || 0;
  },

    /** r15242 (b): a press that scrolled inside the live window — the view follows the newest message only when it landed there (as the run
     *  bar's landing): it stayed «following», and the agent's next message took the reader off the turn they had pressed */
    _landedFollow() {
      const list = this._messageList;
      this._setPinned?.(!!this._atLiveTail?.(list.scrollTop, list.scrollHeight, list.clientHeight), 'jumpTime');
    },

    /** DOES THE HUB's LIST BEGIN AT ITS FILE's FIRST LINE (主开发 r16806)? Asked of the hub at the press, never remembered: the file grows, and the hub reads it again from a later line. true = it says there is no older part; false = there is
     *  one, or it is not known: the ask failed, a conversation that names no file yet, a history that is not in the list (kept back, not loaded: the page's own line says which) */
    async _listFromFirst() {
      const base = this._gapQueryBase();
      if (!base || this._historyNotShown || this._historyNotLoadedEl?.isConnected) return false;
      const rec = this._askRecord('info');   // its own record (r10016 (a)): crossed by a redraw, a jump or a newer ask of the start, the answer is not known
      const r = await this._gapFetch(`/api/session-history-gap?${base}&info=1&press=1${this._gapSidQ()}${this._atQ()}`), gap = this._askStill(rec) && r.ok && r.data ? r.data.gap : undefined;
      return gap === null || gap?.tailStartLine === 0;
    },

    /** a press that reads the file by its lines (chat-needs-card _anchorLine) begins from the map's turns: a page whose probe is on its way waits for it, one whose probe failed asks once more (a file the hub holds whole has none);
     *  a probe crossed by a redraw writes nothing, and the one that redraw sent is waited for */
    async _mapAsked() {
      const out = async () => { while (this._gapMinimapLoading && this._gapMinimapWait) await this._gapMinimapWait; };
      await out();
      if (!this._gapMinimapActive && this._gapQueryBase()) { await this._initGapMinimap({ press: true }); await out(); }
    },
    /** a page of the file's lines, READ and not drawn (chat-needs-card _anchorLine): the jump's own ask, of the file its map is of → { messages, from, to }, or { miss }: 'crossed' = the conversation was drawn anew, or a newer jump asked, while it was out (known where the page
     *  keeps the ask's record, history-at; else its caller's own question ends it); 'moved' = the file the map is of was replaced; 'read' = the read failed */
    async _readLines(line, count, file = null) {
      const base = this._gapQueryBase(), rec = this._askRecord('tele', file);
      const r = base ? await this._gapFetch(`/api/session-history-gap?${base}&startLine=${line}&count=${count}&whole=1&follows=1${this._gapSidQ()}${this._atQ()}${file ? `&file=${encodeURIComponent(file)}` : ''}`) : null, d = r && r.ok ? r.data : null;
      if (!this._askStill(rec)) return { miss: 'crossed' };
      return d && !d.refused && Array.isArray(d.messages) ? { messages: d.messages, from: d.fromLine, to: d.toLine } : { miss: d && d.refused === 'file-moved' ? 'moved' : 'read' };
    },

    /** r15242 (b): THE LINE OF A TURN WHOSE ROW HAS NONE, and whose place holds it no longer (the hub read the conversation again since): the
     *  map asked again — its rows are the file's, each with its line — and the row of that time. ASKED OVER THE MAP THAT STANDS (主开发 r15270
     *  (4)): nothing is emptied for it, so an ask that fails leaves the map and its file as they were, whatever crosses it. `over()` = a
     *  newer act came: the press lands nowhere and says nothing. No line: said, null — a map that was drawn holds no message of that time
     *  (one not in the saved history yet, or saved under another time), never «the history moved» (r15270 (5)) */
    async _lineByMap(ts, over, again) {
      const drawn0 = this._gapMapDraws || 0, drawn = () => (this._gapMapDraws || 0) !== drawn0;
      this._trace?.('jumpTime', { path: 'map' });
      const endLoad = this._beginHistoryLoad(t('Jumping to that point in the conversation…'));
      try {
        await this._initGapMinimap({ press: true, mapOnly: true, again: true });
        if (!drawn() && this._gapMinimapLoading && this._gapMinimapWait) await this._gapMinimapWait;   // r10339 (5): a probe in flight is waited for
      } finally { endLoad(); }
      if (this._disposed || over()) return null;
      const line = drawn() ? this._chatMinimap.lineNear(ts) : null;
      if (line == null) {
        if (drawn()) this._showHistoryStatus(t('Couldn\'t find that message in the saved history — the minimap is drawn again'), { kind: 'error', autoHideMs: 8000 });
        else this._showHistoryStatus(t('Couldn\'t jump there — the conversation history could not be read'), { kind: 'error', autoHideMs: 8000, retry: again });
      }
      return line;
    },

    async _jumpToFileTime(ts, line, turn = null) {
    this._noteUserNav('jumpToFileTime');   // minimap time landing: a reader act, not a re-measure
    // ROW B-54e3 unit 5 (主开发 r15242 (b)): A TURN MADE WHILE THE PAGE IS OPEN HAS NO LINE ON THE MAP until the hub says one (a typed message:
    // only while history.rangeCards is on). Its row (`turn`) names its card and the card's place in the hub's list (chat-minimap knowTurn): the
    // card itself where it is drawn, else its page by that place — the card looked for BY ITS ID before anything is cleared — else the map
    // asked again. Never an ask with an empty number. OF THESE PRESSES THE NEWEST LANDS (`press`), and any newer act of the
    // reader's — the way back to the latest, a search, a wheel — overtakes one still on its way (`over`, 主开发 r15270 (4): _readerActs, read
    // once the road's own stamps are written), as does a view drawn anew. `again`: this press, made once more by the Retry of a read that failed
    const press = (this._timePress = (this._timePress || 0) + 1);
    const acts = () => `${(this._readerActs?.() || []).join('|')} ${this._gapRedraws || 0}`, again = () => this._jumpToFileTime(ts, line, turn);
    let seen = acts();
    const over = () => press !== this._timePress || acts() !== seen;
    const own = turn && turn.id ? this._searchCardEl?.(turn.id) || null : null;
    if (own && this.revealRecord?.(own) !== false) {
      this._trace?.('jumpTime', { line, path: 'own' });
      this._scrollElStable(own); this._landedFollow?.(); this._reportVisibleTsRange();
      return own;
    }
    if (!Number.isInteger(line) && turn && turn.id && Number.isInteger(turn.startIdx)) {
      this._trace?.('jumpTime', { idx: turn.startIdx, path: 'place' });
      const going = this.jumpToIndex(turn.startIdx, { id: turn.id, stale: over, again });
      seen = acts();   // it stamped the press as its own
      const went = await going;
      if (went !== null) return went ? this._searchCardEl?.(turn.id) || null : null;   // landed; or failed and said, or a newer act came
    }
    // Already rendered in the live view? Just scroll (tight tolerance — beyond
    // ±2s the actual turn isn't rendered and we teleport instead).
    if (!this._teleported && this._scrollToNearestTs(ts, 2000)) { this._trace?.('jumpTime', { line, path: 'near' }); this._landedFollow?.(); return null; }
    if (!Number.isInteger(line)) {
      line = await this._lineByMap(ts, over, again);
      if (this._disposed || over() || line == null) return null;
    }
    let el = this._gapElForLine(line);
    if (el && Number(el.dataset?.line) !== line) el = null;   // row B-54e3: a loaded page may have left the line's record out, for it stands elsewhere in the file, and the card before it is another's: the jump finds it
    // A LINE THE HUB WAS ASKED FOR, AND HAD NO CARD AT, IS NOT READ AND DRAWN AGAIN AT EACH PRESS (主开发 r17127): what the jump came to is kept with the line and its file (`_cameTo`, the newest
    // one's), for as long as that card stands in the list
    const asked = line, file = this._gapMapFile || null, came = this._cameTo;
    if (!el && came && came.el.isConnected && came.file === file && came.lines.includes(line)) { el = came.el; line = came.line; }
    this._trace?.('jumpTime', { line, path: el ? 'loaded' : 'teleport' });
    if (!el) {
      this._teleAgainNext = again;   // r15270 (7)
      el = await this._seekTeleport(line);
      if (this._lastTeleportRefused) return null;   // r9822 (c): a jump refused on a moved file lands nowhere
      if (Number.isInteger(this._teleLine)) line = this._teleLine;
      if (el && Number(el.dataset?.line) !== asked) this._cameTo = { el, file, line, lines: [asked, line] };
      // r15242 (a): A JUMP THAT FAILED LEAVES THE PANE AS IT WAS — it scrolled to the drawn card nearest in time, a place nobody asked for.
      // Only a view that shows the whole conversation lands by time (r10462 (3)): that card is the turn's
      if (!el && !this._atShowsWhole?.()) {
        if (this._jumpMiss === 'empty') this._showHistoryStatus(t('Couldn\'t load that part of the conversation'), { kind: 'error', autoHideMs: 8000 });   // a read that failed said its own row, with its Retry
        return null;
      }
    }
    const target = el && Number(el.dataset.line) === line ? el : this._nearestElByTs(ts) || el;   // the line's own card, else the nearest in time (a record that draws none)
    if (target) {
      this._scrollElStable(target);
      this._reportVisibleTsRange();
    }
    return target;
  },

    _scrollElStable(el, { fit = false, replay = false } = {}) {
    if (!el || !el.isConnected) return;
    this._lastJumpTargetEl = el;
    // a replay (the c-v restore re-centring its target) is not a jump (r5); the stamp is a LANDING's — no reader-act
    // predicate reads it, only the resume's _positionedSince (lane needs-card-tail r6)
    if (!replay) this._lastJumpAt = Date.now();
    this._programmaticScroll = true;
    clearTimeout(this._jumpGuardTimer);
    this._jumpGuardTimer = setTimeout(() => { this._programmaticScroll = false; }, 1100);
    const list = this._messageList;
    this._trace?.('landStable', { st: Math.round(list.scrollTop), sh: list.scrollHeight });
    // THE HOLD LETS GO AT THE READER'S OWN ACT SINCE THIS LANDING (r1175: it had no stop — a person who scrolled within a
    // second of a jump was put back on its target by the frames and the three re-centres below): the view's ONE question for
    // every hold (chat-view _readerActedSince, B-43f3 / r2579 — the needs landing's gone() asks it too): a wheel, a touch, a
    // paging key, a navigation, a search reveal, and a press on the list's scrollbar (pressed since, or held now: a drag's
    // scrolls are not stamped while the guard above stands). The landing itself (the first centring, in this task) always
    // runs; once let go, the hold stays let go.
    const since = Date.now();
    let gone = false;
    const letGo = () => gone || (gone = !!this._disposed || !!this._readerActedSince?.(since));
    const center = () => {
      if (!el.isConnected) return;
      const lr = list.getBoundingClientRect();
      const rc = (this._standsAt?.(el) || el).getBoundingClientRect();   // a card folded with its steps has no place of its own (its rect is 0 at 0, and the hold ran the view up by it, twelve times)
      this._traceExpect?.('landStable');
      // `fit` (verify-r6 K1: an approval card is landed WHOLE — its request above its Allow): the element centred when it
      // fits the viewport, its top at the viewport's top when it does not; the default keeps the element's top at the
      // middle (every other jump — a search hit, a minimap turn — is unchanged)
      list.scrollTop += this._toListPx(rc.top - lr.top - (fit ? Math.max(0, (lr.height - rc.height) / 2) : lr.height / 2));   // THE ZOOM UNITS (主开发 r5703/r5808): all of it in rect px, then the list's door
    };
    let n = 0;
    const step = () => { if (n && letGo()) return; center(); if (++n < 12) requestAnimationFrame(step); };
    step();
    // content-visibility keeps computing off-screen heights for ~1s after the
    // jump, shifting the target after rAF convergence ends — re-center a few
    // more times on a timer to stay locked on.
    for (const d of [180, 400, 750]) setTimeout(() => { if (!letGo()) center(); if (d === 750) this._trace?.('landStable:end', { st: Math.round(list.scrollTop), sh: list.scrollHeight, connected: el.isConnected ? 1 : 0, letGo: gone ? 1 : 0 }); }, d);
  },

    async _seekTeleport(line) {
    this._teleLine = null;   // the line this jump came to, where the hub said another than the one asked (below): written once no newer act crossed it
    this._jumpMiss = null;   // 主开发 r9484 MUST 2: why THIS jump drew no card, when it is known — the search's bar says it (chat-search.js landMissWords)
    this._lastTeleportRefused = false;
    // 主开发 r10970 B4: the mark a search hit handed (jumpToFileMatch) is taken — and cleared — BEFORE the early return below, so a jump
    // that asks nothing never leaves it for the next, unrelated jump (which would carry it and be refused as moved)
    // E7 step four unit C (主开发 r11663): a HELD card's mark, handed by jumpToFileMatch the same way and taken, and cleared, here
    const heldMark = this._teleHeldNext || null;
    this._teleHeldNext = null;
    // 主开发 r15270 (7): the whole press this jump is a part of, handed the same way — its Retry makes THAT press again: it carries the card
    // and the file it was for, not a line alone
    const again = this._teleAgainNext || (() => this._seekTeleport(line));
    this._teleAgainNext = null;
    const held = !!heldMark, heldSince = heldMark && Number.isFinite(heldMark.since) ? heldMark.since : null;
    const only = this._teleOnlyNext || null, page = this._telePageNext || null;   // chat-picture.js, handed the same way: `only` { signal }: the page alone is read, quietly, and handed back; `page`: such a page, laid now
    this._teleOnlyNext = this._telePageNext = null;
    const stale = this._teleStaleNext || null;   // r16806: the landing's own question, handed the same way: did a newer press, or the reader, come first (chat-needs-card land)
    this._teleStaleNext = null;
    const handed = this._teleFileNext;
    this._teleFileNext = null;
    const base = this._gapQueryBase();
    if (!base) return null;
    if (!(line >= 0)) { this._jumpMiss = 'place'; this._trace?.('teleport:fail', { line, why: 'no-line' }); return null; }   // r15242 (b): never an ask with an empty number (the hub refuses it)
    // Small slab (~600 lines) centered on the target: fewer messages render far
    // faster and — critically — settle their real heights almost instantly, so
    // the scroll lands in one shot. Scrolling up seek-loads more on demand.
    let start = Math.max(0, line - 300), r = null;
    let landed = null;   // row B-54e3: the hub's word below
    let keep = '';   // 主开发 r16099: the word that keeps a message begun above the page (below)
    // E7 STEP FOUR UNIT C (主开发 r11663): a HELD card's line — the slab read never draws a line the hub holds (its range stops at the
    // resident's start), so this jump reads the AT road's older page ENDING PAST the line (at=1&endLine: the route's own parameter, no new
    // route) — it reaches into the resident, its cards named by the ids the conversation holds (card-lines asHeld). An older page like any
    // other: no holder is added (a page with the word is no older page), nothing is held past its answer
    const atRead = held === true && !!this._historyAtOn?.();
    if (atRead) start = Math.max(0, line + 1 - 600);
    this._trace?.('teleport:req', { line, start, ...(atRead ? { at: 1 } : {}) });
    const endLoad = only || page ? () => {} : this._beginHistoryLoad(t('Jumping to that point in the conversation…'));
    // 主开发 r10016 (a): the jump's own record — the map's file it carries, the counts (a stand-in view that has no record — test-conversation-needs's
    // — is read as the switch off, by its `?.` calls, as this road's other helpers)
    // 主开发 r10742 (1): a SEARCH HIT's jump carries the mark of the file its line was found in (the bar's: jumpToFileMatch hands it, once);
    // every other jump carries the map's
    const teleFile = handed || this._gapMapFile;
    const rec = this._askRecord?.('tele', teleFile) || { door: 'tele', file: teleFile || null, on: false };
    const still = (o) => !this._askStill || this._askStill(rec, o);
    if (page) { r = page.r; line = page.line; start = page.start; landed = page.landed; }
    if (!page) this._teleOut = (this._teleOut || 0) + 1;   // a jump is on its way: no step of the page itself is asked over it (chat-floor.js _stepDown)
    try { for (; !page;) {
      // unit C: a held card's read is the at road's ONE older page ending past its line (no short-page retry: it ends where it is asked)
      r = await this._gapFetch(`/api/session-history-gap?${base}${atRead ? `&at=1&endLine=${line + 1}&count=600${this._gapSidQ()}` : `&startLine=${start}&count=600&whole=1${this._gapSidQ()}${this._atQ()}${keep}`}&want=${line}${rec.file ? `&file=${encodeURIComponent(rec.file)}` : ''}`, only);   // E7 (r9141 (9)): the stamp's sid rides it; step two: the map's file
      // row B-54e3, unit B: a record its file holds twice stands on a jump's page at its first line; the hub answers round that one and says it, and the jump is for it from here on
      if (r.ok && Number.isInteger(r.data?.landed)) { this._trace?.('teleport:landed', { line, at: r.data.landed }); start = Math.max(0, start - line + r.data.landed); line = landed = r.data.landed; }
      if (atRead) break;   // unit C: the held read is one page
      // 主开发 r16099: a message begun above the page and going on past the line was left to the older page, the line with it: asked once more, as a page
      // that keeps the rest of such a message (`follows`: its cards under ids no other page has)
      if (!this._disposed && r.ok && !keep && r.data?.fromLine > line) { keep = '&follows=1'; this._trace?.('teleport:inside', { line, from: r.data.fromLine }); continue; }
      // E5 (主开发 r9267, its ten lines 6(e)): the route keeps the page's FIRST 4 MiB — when the lines above the target hold more, the
      // page ends before it (toLine ≤ line): asked ONCE more from the target's own line (the older lines load above it as any older page)
      if (this._disposed || !r.ok || start >= line || !(Number.isFinite(r.data?.toLine) && r.data.toLine <= line)) break;
      this._trace?.('teleport:short', { line, start, to: r.data.toLine });
      start = line;
    } } finally { if (!page) this._teleOut--; }
    endLoad();
    if (this._disposed) return null;
    if (only) return { r, line, start, landed };
    // r10016 (a): a redraw, another jump or a forget crossed this jump's wait — the newer act stands: this one lands nowhere, writes nothing
    if (!still()) {
      const newer = rec.seq != null && rec.seq !== ((this._askSent && this._askSent.tele) || 0);
      if (!newer) this._jumpMiss = 'crossed';   // the view drawn anew under the newest jump: its caller may look once more (chat-needs-card land); a newer jump's own word is never written over
      this._trace?.('teleport:stale', { line, newer: newer ? 1 : 0 }); this._lastTeleportRefused = true; return null;
    }
    if (stale && stale()) { this._trace?.('teleport:stale', { line, landing: 1 }); this._lastTeleportRefused = true; return null; }
    // 主开发 r11739 M1: a HELD read crossed by a newer act of the person since the search's press (the way back pressed in a live window,
    // a wheel, a minimap press that moved no slab) is stale too: that act stands — nothing drawn, and the search takes no fallback
    if (heldSince != null && this._readerActedSince?.(heldSince)) { this._trace?.('teleport:stale', { line, acted: 1 }); this._lastTeleportRefused = true; return null; }
    this._teleLine = landed;
    if (!r.ok) {
      this._jumpMiss = 'read';
      this._trace?.('teleport:fail', { line, why: 'fetch' });
      // unit C (r11663 (b)): a held card's read that failed says nothing here — its caller takes the index road, exact for a held card
      if (atRead) { this._lastTeleportRefused = false; return null; }
      // A minimap click / search jump that silently did nothing (the whole
      // teleport is the one jump primitive, so this is the entire "go there"
      // gesture) — say it failed instead of leaving the user clicking. Its Retry is the person's press again, stamped as it
      // starts like every door (lane needs-card-tail r8 — it called _seekTeleport bare and wrote no stamp: an older ↓, send
      // or needs card landing whose page answered after it took the reader off the slab it landed, and inside a resume the
      // re-tail yanked it back to the live tail)
      this._showHistoryStatus(t('Couldn\'t jump there — the conversation history could not be read'), {
        // r15270 (7): A PRESS OF A PERSON IS NEVER SILENT — a Retry whose page holds no card either says it here (a read that fails
        // again, a file that moved: the road's own row)
        kind: 'error', autoHideMs: 8000, retry: async () => {
          this._noteUserNav('teleportRetry'); this._jumpMiss = null;
          const el = await again();
          if (!el && this._jumpMiss === 'empty' && !this._lastTeleportRefused && !this._disposed) this._showHistoryStatus(t('Couldn\'t load that part of the conversation'), { kind: 'error', autoHideMs: 8000 });
          return el;
        },
      });
      this._lastTeleportRefused = false;   // r10339: each call says its own outcome as it returns (an older call's never names this one's)
      return null;
    }
    const data = r.data;
    // E7 step two (主开发 r9479 (4)): a click on a map of ANOTHER file never lands — the map is asked again, and the person is told
    const judged = this._atJudge ? this._atJudge(rec, data) : (data && data.refused === 'file-moved' ? 'moved' : 'read');
    // unit C (r11663 (b)): a held card's read refused (the file moved) or empty lands nowhere and says nothing — the index road follows
    if (atRead && (judged === 'moved' || !(data && Array.isArray(data.messages) && data.messages.length))) { this._trace?.('teleport:held-miss', { line, why: judged === 'moved' ? 'moved' : 'empty' }); this._lastTeleportRefused = false; return null; }
    if (judged === 'moved') {
      this._trace?.('teleport:moved', { line });
      this._lastTeleportRefused = true;
      // r9822 (b): the MAP alone is asked again (mapOnly: the window's start is not this probe's to move); 主开发 r10016 R6: the person is
      // told at once that the map is being drawn again, then the outcome when its probe has answered — true either way
      this._showHistoryStatus(t('Couldn\'t jump there: this conversation\'s saved history moved — the minimap is being drawn again'), { kind: 'error', autoHideMs: 8000 });
      this._gapMinimapActive = false; this._gapMapFile = null;
      // 主开发 r10339 (5): a sentence a person reads is true — a probe already in flight (two quick clicks after a move) is WAITED for, never
      // read as «could not be drawn»; and the outcome has a bound: past it the page says the map has not answered yet (true then)
      let mapBound = null;
      const mapDrawn = await Promise.race([(async () => { await this._initGapMinimap({ press: true, mapOnly: true }); if (this._gapMinimapLoading && this._gapMinimapWait) await this._gapMinimapWait; return true; })(), new Promise((res) => { mapBound = setTimeout(() => res(false), this._mapSayMs || 15000); })]);
      clearTimeout(mapBound);   // r10462 (5): the bound's timer ends with its race
      if (this._disposed || !still({ jumps: false })) { this._lastTeleportRefused = true; return null; }   // a redraw meanwhile drew its own map, or a newer jump was asked: nothing more to say
      this._showHistoryStatus(!mapDrawn ? t('Couldn\'t jump there: this conversation\'s saved history moved — the minimap has not answered yet') : this._gapMinimapActive ? t('Couldn\'t jump there: this conversation\'s saved history moved — the minimap is drawn again') : t('Couldn\'t jump there: this conversation\'s saved history moved, and the minimap could not be drawn again'), { kind: 'error', autoHideMs: 8000 });
      this._lastTeleportRefused = true;
      return null;
    }
    const msgs = data?.messages || [];
    if (!msgs.length) {
      this._jumpMiss = 'empty'; this._trace?.('teleport:fail', { line, why: 'empty' });   // r9484: a file with no gap answers {gap: null} — nothing drawn
      if (this._atRoadEnded && data && data.gap === null && this._atEndedRow) {   // r10339 / 主开发 r10462 (1) (3): the road ended — said, true where it stands
        if (!this._teleported && this._atShowsWhole?.()) { this._lastTeleportRefused = false; return null; }   // the view shows the whole conversation: the jump lands by time, no row
        if (this._teleported) this._atEndedRow();
        else this._showHistoryStatus(t('Couldn\'t jump there: the setting this jump used has been turned off — scroll up to read the earlier messages'), { kind: 'error', autoHideMs: 8000 });
        this._lastTeleportRefused = true; return null;
      }
      this._lastTeleportRefused = false; return null;
    }
    // ROW B-54e3 unit 5 (主开发 r15242 (a)): A JUMP LOOKS FOR ITS TARGET BEFORE IT EMPTIES THE PANE. The answer's cards are drawn first, off
    // the page; an answer that does not reach the asked line (within the 50 lines _gapElForLine takes for records that draw no card), one
    // that draws no card at all, or a card that cannot be drawn leaves the pane as it was, and its caller says it — each of these emptied
    // the view and landed on the slab's first card, or on nothing
    const els = [], tail = this._messageList.lastElementChild || null;
    let why = (Number.isFinite(data.fromLine) && data.fromLine > line + 50) || (Number.isFinite(data.toLine) && data.toLine <= line - 50) ? 'not-reached' : null;
    if (!why) {
      try { for (const msg of msgs) { const el = this._renderGapMsg(msg); if (el) { el._lineFile = data.file || null; els.push(el); } } if (!els.length) why = 'no-card'; }
      catch (e) { why = 'draw'; console.error('[chat] a card of the page a jump read could not be drawn', e); }
    }
    if (why) {
      // 主开发 r15270 (3): some cards put themselves into the list as they are built (an error, a full context, a refused model:
      // chat-renderers) — a slab that is not shown takes every one of them out again
      while (this._messageList.lastElementChild && this._messageList.lastElementChild !== tail) this._messageList.lastElementChild.remove();
      this._jumpMiss = 'empty'; this._trace?.('teleport:fail', { line, why, from: data.fromLine, to: data.toLine }); this._lastTeleportRefused = false; return null;
    }
    this._gapJumps = (this._gapJumps || 0) + 1;   // r9479 (5): the view is replaced — an await that crossed it schedules nothing
    this._gapTeleLands = (this._gapTeleLands || 0) + 1;   // 主开发 r10339 LAW (1): a jump's own door never counts it (a newer jump of the door still lands)
    if (this._historyFinal || this._historyFinalRow) this._hideHistoryStatus?.();   // 主开发 r10016 R4: a jump that LANDS ends a final row (the kb's word)
    this._gapTeleFile = data.file || null;   // the teleported view's lines are lines of this file (its newer and older pages carry it)
    // Replace the entire rendered view with this slab; keep + reset the sentinel.
    this._stopGapSettle?.('teleport');   // (2) ends: the whole view is replaced
    this._noteShown?.();   // B-437e: what stands last is noted while the window still ends there
    this._noHole?.();
    this._edgeWhole?.();
    this._clearWheelCarry?.('teleport');   // the reader chose a destination — no carried notch rides into it
    this._teleported = true;
    this._updatePosIndicator?.();   // 主开发 r9484 (e): the window's «a–b / n» pill reads no file position — hidden NOW (the jump's own scrolls are programmatic: the scroll handler never reached it, the pill read the window it left)
    this._gapCursorDown = Number.isFinite(data.toLine) ? data.toLine : null; // next NEWER slab starts here
    this._gapDownIdleUntil = 0;
    if (Number.isFinite(data.totalLines) && this._gapBounds) this._gapBounds.totalLines = data.totalLines;
    // Force stable heights while the jump lands: content-visibility's 80px
    // estimate is wildly off for code/tool cards, so with it ON the scroll chases
    // a target that keeps moving as real heights compute. Re-enabled (with scroll
    // compensation) once landed, so long browsing doesn't pile up thousands of
    // fully-laid-out elements.
    this._setStableHeights(true);
    clearTimeout(this._cvRestoreTimer);
    this._cvRestoreTimer = setTimeout(() => this._setStableHeights(false), 1600);
    this._messageList.querySelectorAll('.chat-msg, .chat-msg-system').forEach(el => el.remove());
    this._windowGen = (this._windowGen || 0) + 1;   // an extend still in flight drops its slab (B-172e ③)
    this._elements.clear();
    this._renderedMsgIds.clear();
    this._messages = [];
    const marker = this._installSeekSentinel();
    this._forgetOlder();   // r10016: the jumped view's road is new — no mark of the live road's rides it
    marker._gapCursor = Number.isFinite(data.fromLine) ? data.fromLine : start;
    marker._gapLoading = false;
    const firstInserted = els[0];
    for (const el of els) this._messageList.appendChild(el);   // drawn above (r15242 (a)); the sentinel stays first, the slab follows
    marker._gapAnchor = firstInserted;         // older slabs insert above this
    this._setPinned(false, 'teleport');        // a chosen destination (search / minimap time) — ↓ is "return to latest"
    this._scrollBtn.classList.remove('hidden'); // "return to latest" affordance
    const target = this._gapElForLine(line) || firstInserted;
    const said = this._sayNotChecked?.(data, target);   // 主开发 r15902: right above the card the person lands on — a jump's page begins hundreds of lines higher
    this._updateRuns?.();   // folded before the target's place is read: 180 ms later the target would move, or be folded itself
    if (said && target === firstInserted) marker._gapAnchor = said;   // it stays this page's: the older pages go above it
    // Scroll to the target SYNCHRONOUSLY (before the browser paints) so the jump
    // doesn't flash the top of the slab then visibly scroll down. Heights are
    // stable (content-visibility forced off above), so this lands correctly.
    if (target) {
      const lr = this._messageList.getBoundingClientRect();
      const rc = (this._standsAt?.(target) || target).getBoundingClientRect();
      this._traceExpect?.('teleport');
      this._messageList.scrollTop += this._toListPx(rc.top - lr.top - lr.height / 2);   // THE ZOOM UNITS (主开发 r5703/r5808): through the list's door
    }
    this._trace?.('teleport:done', { n: msgs.length, from: data.fromLine, to: data.toLine, st: Math.round(this._messageList.scrollTop), sh: this._messageList.scrollHeight, target: target ? 1 : 0 });
    this._scheduleAxSync?.('teleport'); // the reader's band lands with the slab (chat-view.js _syncAxExposure)
    this._foldedRow = null;   // a page of steps may fold to less than a view: its pane is filled, downward, or upward where the file ends
    if (data.toLine < data.totalLines) { if (this._foldedShort?.('down', els)) this._maybeSeekLater(); } else if (this._noWayToScroll?.()) this._loadEarlierGap(marker, null, { via: 'folded' });
    if (marker._gapCursor <= 0) this._finishSeek?.(marker);   // this very page was read from the file's first line on
    this._lastTeleportRefused = false;   // r10339: THIS call landed (an older call that ended stale meanwhile set the flag for itself)
    return target;
  },

    async jumpToFileMatch(match) {
    this._letSlabIn?.('jumpToFileMatch');   // never a card of the list that is gone (chat-picture.js)
    let line = match.line;
    // E5 (主开发 r9267 (9)): A HIT LANDS BY LINE AND AN ID COMPARE — the card whose id equals the hit's (its record part), never the card
    // nearest in time; the release's ±2 s time neighbour stays only for a hit that names no card (the old way's, a paired machine's)
    const byId = () => (match.id ? this._searchCardEl(match.id, match) : null);   // …nor one of another place of the file that wears its name (主开发 r16180)
    const settle = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    // Hold the programmatic-scroll guard across the jump + the caller's reveal so
    // scroll-driven auto-load can't yank a slab in under the target mid-reveal.
    this._programmaticScroll = true;
    clearTimeout(this._jumpGuardTimer);
    this._jumpGuardTimer = setTimeout(() => { this._programmaticScroll = false; }, 700);
    // Fast path: the match is already RENDERED in the live view (recent tail) —
    // just scroll to it. Replacing the live view with a read-only teleport slab
    // for something on screen was jarring. Tight ts tolerance: a rendered
    // element further off than ±2s means the actual record isn't rendered.
    if (!this._teleported) {
      const own = byId();
      const near = own || (match.id ? null : this._nearestElByTs(match.ts));
      const nts = near && !own ? (Number(near.dataset.ts) || this._tsOfRenderedEl(near)) : 0;
      if (near && (own || Math.abs(nts - match.ts) < 2000)) {
        this._trace?.('jumpMatch', { line, path: own ? 'own' : 'near' });
        this._scrollElStable(near);
        this._reportVisibleTsRange();
        return near;
      }
    }
    // row B-54e3: a jump that came to another line of the hit's record (`_teleLine`) tells the hit too, for whoever looks for its card next (src/lib/chat-search.js)
    let el = byId() || (match.held === true ? null : this._gapElForLine(line));          // fast path: already in the loaded slab (a HELD card: by id only — unit C, r11663 (a))
    if (el && match.id && Number(el.dataset?.line) !== line && el !== byId()) el = null;   // …nor the card before it, where a loaded page left the hit's record out (as _jumpToFileTime) or ends just before its line (round 731: an item just below the page of another landed on that page's last card, shown as its own): its own page is read
    const came = this._cameTo;   // …and what an earlier press came to for this line, as there
    if (!el && match.held !== true && came && came.el.isConnected && came.file === (match.file || null) && came.lines.includes(line)) { el = came.el; line = match.line = came.line; }
    this._trace?.('jumpMatch', { line, path: el ? 'loaded' : 'teleport' });
    const asked = !el;
    if (!el) { this._teleFileNext = match.file || null; this._teleHeldNext = match.held === true ? { since: match.since } : null; this._teleAgainNext = () => this.jumpToFileMatch(match.held === true ? { ...match, since: Date.now() } : match); this._teleStaleNext = match.stale || null; if (match.again) this._teleAgainNext = match.again; const sent = line, to = await this._seekTeleport(line); if (this._lastTeleportRefused) return null; if (Number.isInteger(this._teleLine)) line = match.line = this._teleLine; if (to && Number(to.dataset?.line) !== sent) this._cameTo = { el: to, file: match.file || null, line, lines: [sent, line] }; await settle(); }   // 主开发 r10742 (1): a hit's line belongs to the file the bar searched — its jump carries that mark (a moved file: the road's own «moved» row)   // E4's jump read: `startLine` 300 above the hit's line, whole=1; 主开发 r10016 R1: a search jump refused (a moved file) or crossed lands nowhere — never on a neighbour by time
    // r15242 (a): a jump that drew nothing (its cause in _jumpMiss) leaves the pane as it was — a hit that names no card is never landed on
    // the drawn card nearest in time, unless the view shows the whole conversation
    if (asked && this._jumpMiss && !match.id && !this._atShowsWhole?.()) return null;
    // unit C (r11663 (b)): a held card is found BY ID or not at all — its caller takes the index road (never a neighbour by time or line)
    if (match.held === true) { const own = byId(); if (own) { this._scrollElStable(own); this._reportVisibleTsRange(); } return own; }
    const target = byId() || (match.id ? this._searchCardEl(match.id, match, true) : this._nearestElByTs(match.ts)) || this._gapElForLine(line);
    if (target) { this._scrollElStable(target); this._reportVisibleTsRange(); }
    return target;
  },

    _scrollToNearestTs(ts, tolMs = Infinity) {
    let best = null, bestDiff = Infinity;
    for (const el of this._messageList.querySelectorAll('.chat-msg')) {
      const ets = Number(el.dataset.ts) || this._tsOfRenderedEl(el);
      if (!ets) continue;
      const d = Math.abs(ets - ts);
      if (d < bestDiff) { bestDiff = d; best = el; }
    }
    if (best && bestDiff <= tolMs) {
      this._programmaticScroll = true;
      this._traceExpect?.('nearTs');
      this._trace?.('nearTs', { diff: Math.round(bestDiff) });
      (this._standsAt?.(best) || best).scrollIntoView({ block: 'center' });
      setTimeout(() => { this._programmaticScroll = false; }, 60);
      this._reportVisibleTsRange();
      return true;
    }
    return false;
  },

    /** E5 (主开发 r9267 (9)): the drawn card whose id equals a search hit's — a window card or a jump read's (chat-search.js cardElOf); with the `hit`, the card
     *  of its own place in the file (主开发 r16180), and where a jump `landed` one by the name alone last */
    _searchCardEl(id, hit = null, landed = false) { return !hit ? cardElOf(this._messageList, id) : (landed ? hitCardOf : placeCardOf)(this._messageList, hit); },
  });
}
