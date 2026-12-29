/**
 * ChatMinimap — semantic scrollbar showing conversation structure.
 * One drawing over a short list of rows (PURE src/strip-rows.js): the person's messages are bright lines, turns nobody typed a pale
 * ground, a compaction red, lines nobody could read dashed; drag-to-jump with floating label.
 * TOC button (top of the track) opens a filterable outline of the person's own messages
 * (the rows nobody typed folded behind one chip — lane minimap-person-rows).
 */
import { createPopover, toLayoutPx, zoomOf } from './utils.js';   // THE ZOOM UNITS' ONE DOOR (主开发 r5808)
import { startPointerDrag } from './drag-feed.js'; // THE feed for every drag door (lane-drag-release verify r2 census)
import { t } from './i18n.js';
import { stampAt as when } from './page-time.js'; // lane ui-language: the ONE formatter of a time a person reads
import { noteSentence, otherWord } from './chat-run-summary.js';
import { REACH, STRIP_PATHS, VIEW_X, kindOf, placeOf, stripRows, stripPaths, rowOf, stripOrder, stripPick } from '../strip-rows.js'; // PURE: the turns as rows of the strip, the rows as paths
import { movedIndex } from '../queue-chips.js'; // PURE (lane midturn-order r2 F3): where an index lands when one card moved

// What a turn's drag label and outline row say (B-40f8): a VibeSpace note to the
// assistant (the Stop nudge, an injection turn — src/assistant-note.js turnPreviewOf
// marks it `note`) says its sentence in the device's language, never its raw text.
const turnText = (turn) => (turn.note ? t(noteSentence(turn.note)) : turn.isCompact ? t('Context compacted') : turn.preview || '');
// …and a message of the person's without a word is a picture alone (the whole file's map marks it `picture`; the other two builders give such a turn no preview at all)
const turnWords = (turn) => turnText(turn) || (kindOf(turn) === 'own' ? t('(picture)') : '');

// THE MAP's «NOT KNOWN» (E5 unit 1, commit 3; lane bl-chat-c, 主开发 r9267 (4): «a turn the fold could not judge is drawn as not known,
// never as absent»). The turn fold's `unjudged` ({ code: 'line-unjudged', lines }: lines no road could judge — past the line bound, a
// fold's deadline; src/transcript-folds.js) in RUNS: the lines lying between the same two judged turns (by line) are ONE run. Its place is
// on TODAY's time axis (ruling (3): the axis is not touched, no turn moves): the middle of the ts of the judged turn before it and the one
// after it; a run before the first judged turn sits at that turn (the axis's start), one after the last at it (the axis's end), and with
// no judged turn at the axis's start. PURE → [{ n, ts, before, after }] in line order (`before` / `after`: the judged turns around it)
const unknownRunsOf = (ext) => {
  const lines = Array.isArray(ext?.unjudged?.lines) ? [...new Set(ext.unjudged.lines.filter(Number.isFinite))].sort((a, b) => a - b) : [];
  if (!lines.length) return [];
  const judged = (Array.isArray(ext.fullTurns) ? ext.fullTurns : []).filter((x) => x && Number.isFinite(x.line) && !x.mid).sort((a, b) => a.line - b.line);   // the fold's turns, in line order: not a line typed into a running turn (fileTurns) (a live turn carries no line until it learns its own: learnLine — it stands at the list's end by then)
  const runs = [];
  let k = 0;
  for (const line of lines) {
    while (k < judged.length && judged[k].line < line) k++;
    const last = runs[runs.length - 1];
    if (last && last.k === k) { last.n++; continue; }
    runs.push({ k, n: 1, before: judged[k - 1] || null, after: judged[k] || null });
  }
  for (const r of runs) r.ts = r.before && r.after ? (r.before.ts + r.after.ts) / 2 : r.after ? r.after.ts : r.before ? r.before.ts : Number(ext.firstTs) || 0;
  return runs;
};

// THE PERSON'S CONVERSATION (lane minimap-person-rows; the owner 2026-11-04: «这个消息历史里一大堆系统消息混在里面很难
// 检索»). The message list shows what the PERSON said: a turn nobody typed carries `other` (src/assistant-note.js
// personRow — every turn builder stamps it through turnPreviewOf: a VibeSpace note, another session's message, a
// background-task wake, a compaction summary …) and is folded behind ONE chip at the top of the list, listed only while
// the chip is on. Per device, default folded. The strip counts every turn in a row that tells whose it is, and the drag label names every one (B-40f8, r19473).
const SHOW_OTHER_KEY = 'vibespace.minimap.showOther';
const TOC_PAGE = 300;   // rows of the outline drawn at once
const DRAG_SLOP_PX = 4; // a press moved less than this is still a press
const readShowOther = () => { try { return localStorage.getItem(SHOW_OTHER_KEY) === '1'; } catch { return false; } };
const writeShowOther = (on) => { try { localStorage.setItem(SHOW_OTHER_KEY, on ? '1' : '0'); } catch {} };

export class ChatMinimap {
  /**
   * @param {HTMLElement} container - parent container for positioning
   * @param {HTMLElement} messageList - the message list element to sync with
   * @param {function(number):void} jumpToIndex - callback to jump to a message index
   */
  constructor(container, messageList, jumpToIndex, jumpToTime) {
    this._container = container;
    this._messageList = messageList;
    this._jumpToIndex = jumpToIndex;
    this._jumpToTime = jumpToTime; // (ts, line, turn) => void — used in full-extent (time-coordinate) mode; `turn` = the row itself: a live turn's row may have no line, and says its card and its place (knowTurn)
    this._total = 0;
    this._windowStart = 0;
    this._windowEnd = 0;
    this._turnMap = [];
    // Full-extent mode: whole-conversation markers in TIME coordinates, for
    // huge sessions whose middle isn't loaded. Set via renderFullExtent().
    this._fullExtent = null; // { fullTurns, firstTs, lastTs }
    this._thumbTsRange = null; // { topTs, botTs } — visible region in time

    // Create DOM elements
    this._minimap = document.createElement('div');
    this._minimap.className = 'chat-minimap hidden';
    // The strip is paint-only (design-accessibility-tree §3 row 3): aria-hidden, and the TOC button
    // below is the accessible path to the same turns and is a SIBLING (never inside this subtree).
    this._minimap.setAttribute('aria-hidden', 'true');
    container.appendChild(this._minimap);

    // THE DRAWING (主开发 r19473): the same ten elements for good, whatever the conversation's length — one svg, its seven paths, the
    // window's place, the lit mark. It was one element a turn, each a layer of its own: a page paid for all of them at every key and every
    // move of the pointer. The colours are the paths' own (chat.css), so a theme's change needs no code
    const SVG = 'http://www.w3.org/2000/svg';
    this._picture = document.createElementNS(SVG, 'svg');
    this._picture.setAttribute('class', 'chat-minimap-picture');
    this._picture.setAttribute('preserveAspectRatio', 'none');
    this._paths = Object.fromEntries(STRIP_PATHS.map((k) => {
      const path = document.createElementNS(SVG, 'path');
      path.setAttribute('class', 'chat-minimap-' + k);
      this._picture.appendChild(path);
      return [k, path];
    }));
    this._minimap.appendChild(this._picture);

    this._thumb = document.createElement('div');
    this._thumb.className = 'chat-minimap-thumb';
    this._minimap.appendChild(this._thumb);

    this._lit = document.createElement('div');   // the mark of the turn under the pointer
    this._lit.className = 'chat-minimap-marker-hover hidden';
    this._minimap.appendChild(this._lit);

    this._label = document.createElement('div');
    this._label.className = 'chat-minimap-label hidden';
    container.appendChild(this._label);

    this._litTurn = null;   // the turn under the pointer (its row object): the lit mark's, the label's
    this._height = 0;       // the strip's height in layout px, as last read (syncBounds)
    this._owed = false;     // a draw that was asked and not made
    this._rows = [];        // what is drawn (strip-rows.js)
    this._at = [];          // each turn's place in it
    this._order = null;     // the turns by their places: made when a pointer first asks after a draw
    this._runs = [];        // the whole file's lines nobody could read, their places found once, when the map came
    this._scrubbing = false;
    this._gone = new AbortController();   // the view went away: a drag under way ends, and jumps nowhere

    // TOC button: opens a filterable outline of the user's own messages —
    // the fastest way to find a spot you remember sending something at.
    this._tocBtn = document.createElement('button');
    this._tocBtn.className = 'chat-minimap-toc-btn hidden';
    this._tocBtn.innerHTML = '&#9776;';
    this._tocBtn.title = t('Your messages (outline)');
    this._tocBtn.addEventListener('click', (e) => { e.stopPropagation(); this._showToc(); });
    container.appendChild(this._tocBtn);

    // Sync bounds on message list resize
    // rAF-coalesced (2.339.1, browser-window drag-resize incident): during a
    // continuous resize this fired PER FRAME per chat window, and syncBounds
    // reads rects after layout then writes styles = an extra forced layout
    // per window per frame. One pass per frame is enough.
    this._ro = new ResizeObserver(() => {
      if (this._roRaf) return;
      this._roRaf = requestAnimationFrame(() => { this._roRaf = null; this.syncBounds(); });
    });
    this._ro.observe(messageList);

    this._setupDrag();
  }

  /** Update total message count and window position */
  setViewport(windowStart, windowEnd, total) {
    const totalChanged = total !== this._total;
    this._windowStart = windowStart;
    this._windowEnd = windowEnd;
    this._total = total;
    // By index a turn stands at startIdx / total: when total grows (live messages) every mark's true place moves up
    if (totalChanged && !this._fullExtent) this._owe();
    this.updateThumb();
  }

  /** what the strip shows, as src/strip-rows.js takes it (all but the height) */
  stripState() {
    const ext = this._fullExtent, turns = this._turnMap;
    return ext ? { mode: 'time', turns: ext.fullTurns, first: ext.firstTs, last: ext.lastTs, unknown: this._runs || [] }
      : { mode: 'index', turns, total: this._total || (turns.length ? turns[turns.length - 1].startIdx + 1 : 1) };
  }

  /** The strip stands beside the list, drawn at once: a map that came, or a list made anew */
  _show() {
    this._minimap.classList.remove('hidden');
    this._messageList.classList.add('chat-minimap-active');
    this._owed = true;
    this.syncBounds();   // it draws where the height is another one, or the draw is owed
  }

  /** THE ONE DRAW: the turns → rows → path texts. A draw at no height (a window behind another tab, a hidden desktop) stays owed: the picture
   *  before stands, and syncBounds draws once there is a height again, the same one or another. A suite's bare stand has no picture */
  _draw() {
    if (!this._paths || this._minimap.classList.contains('hidden')) return;
    this._owed = !(this._height > 0);
    if (this._owed) return;
    const state = this.stripState(), { rows, at } = stripRows({ ...state, height: this._height });
    this._rows = rows; this._at = at; this._order = null;
    const d = stripPaths(this._rows);
    this._picture.setAttribute('viewBox', `${VIEW_X.from} 0 ${VIEW_X.width} ${this._height}`);
    for (const k of STRIP_PATHS) if (this._paths[k].getAttribute('d') !== d[k]) this._paths[k].setAttribute('d', d[k]);
    this._light(this._litTurn);
  }

  /** …asked by what happens while the chat lives (a turn more, a card moved, a new total): one draw a frame, whatever came in it */
  _owe() {
    if (!this._paths) return;
    this._owed = true;
    this._frame ??= requestAnimationFrame(() => { this._frame = null; if (this._owed) this._draw(); });
  }

  /** the lit mark stands at `turn`'s place (null: nowhere). Every draw places it again: the turn's place moves with the others' */
  _light(turn) {
    if (!this._lit) return;
    const p = turn ? placeOf(turn, this.stripState()) : null;
    this._litTurn = turn || null;   // one that is no mark too: its words stand beside the pointer
    this._lit.classList.toggle('hidden', p === null);
    if (p === null) return;
    this._lit.dataset.kind = kindOf(turn);
    this._lit.style.top = Math.max(0, Math.min(this._height - 4, p * this._height - 1)) + 'px';
  }

  /** the list or the map was made anew: a lit turn that is none of its turns is let go, and its label with it (a drag's own next step says it anew) */
  _letGo(turns) {
    if (this._litTurn && turns?.includes(this._litTurn)) return;
    this._light(null);
    if (!this._scrubbing) this._label?.classList.add('hidden');
  }

  /**
   * Switch to whole-conversation view: markers span the entire file in TIME
   * coordinates (the only axis shared by loaded messages and the elided
   * middle). Called once when a history gap is detected.
   * @param {{fullTurns: Array, firstTs: number, lastTs: number}} ext
   */
  renderFullExtent(ext) {
    if (!ext?.fullTurns?.length && !unknownRunsOf(ext).length) return;   // E5 commit 3: a fold that judged no turn but left lines unjudged draws them NOT KNOWN — never an absent map
    this._fullExtent = ext;
    this._runs = unknownRunsOf(ext);   // E5 commit 3 (主开发 r9267 (4)): the fold's lines no road could judge, «not known» on TODAY's axis: placed once, never again from lines learned later
    this._letGo(ext.fullTurns);
    this._show();
    this._tocBtn.classList.remove('hidden');
    this.updateThumb();
  }

  /** THE LIST WAS MADE ANEW (chat-view-seek _forgetResident; 主开发 r16897 (2a1)): the map drawn is the list before's. Its rows go, the ones that came
   *  live among them; what the new load brings is drawn (`render`) till its own whole map is home, or for good where that ask fails */
  forgetExtent() {
    this._tocPop?.remove(); this._tocPop = null;   // its rows go by the old list's places, or by the old file's lines
    if (!this._fullExtent) return;
    this._fullExtent = null; this._thumbTsRange = null;
    this.render([]);
  }

  /** Report the visible viewport's time span (full-extent thumb positioning) */
  setVisibleTsRange(topTs, botTs) {
    this._thumbTsRange = (topTs && botTs) ? { topTs, botTs } : null;
    this.updateThumb();
  }

  /** the window is drawn from another file (B-1309 step A): the map of the old one goes whole; the new one's comes by the next probe */
  startOver() { this._fullExtent = null; this.render([]); }

  /** Render turn map markers */
  render(turnMap) {
    if (this._fullExtent) return; // the whole file's map takes over once a gap exists
    this._letGo(turnMap || []);
    if (!turnMap?.length || turnMap.length < 3) {
      // too few turns for a map: a strip that stood (another history in the same view) goes whole — its rows, its list's button, and the list's own scroll bar is back
      this._minimap.classList.add('hidden');
      this._tocBtn?.classList.add('hidden');
      this._messageList?.classList.remove('chat-minimap-active');
      this._turnMap = turnMap || [];
      return;
    }
    this._turnMap = turnMap;
    this._show();
    this._tocBtn.classList.remove('hidden');
    this.updateThumb();   // the window's place on this strip: it was set while the strip was hidden, or on the map before
  }

  /** Add a single turn incrementally (for live messages) */
  addTurn(turn, total) {
    if (this._fullExtent) return; // the whole file's map owns the strip once a gap exists
    if (!turn || turn.role !== 'user') return;
    this._turnMap.push(turn);
    this._total = total || this._total;
    // the third turn brings the strip
    if (this._turnMap.length >= 3 && this._minimap.classList.contains('hidden')) { this.render(this._turnMap); return; }
    this._owe();
  }

  // ── THE DELIVERY ORDER (lane midturn-order r2 F3): a marker follows its card. The server places a card ABOVE a person's
  // unread message (a create's `at`) and moves a message where it was read (a `move` op): the turns' indices change with
  // them, so live = the reload's turnMap. The whole file's map stands by time, never by index — untouched. ──
  /** A card was inserted at index `at`: every turn at or after it is one index later. */
  shiftFrom(at) {
    if (!Number.isInteger(at)) return;
    if (this._fullExtent) { for (const t of this._fullExtent.live || []) if (t.startIdx >= at) t.startIdx++; return; }   // the markers sit by time; a live turn's row keeps its card's place (knowTurn)
    let n = 0;
    for (const t of this._turnMap) if (t.startIdx >= at) { t.startIdx++; n++; }
    if (n) this._owe();
  }
  /** A card moved from → to: its turn moves with it, the turns between shift by one — the list and the marks in order. */
  moveCard(from, to) {
    if (!Number.isInteger(from) || !Number.isInteger(to) || from === to) return;
    if (this._fullExtent) { for (const t of this._fullExtent.live || []) t.startIdx = movedIndex(t.startIdx, from, to); return; }   // as shiftFrom
    let n = 0;
    for (const t of this._turnMap) { const s = movedIndex(t.startIdx, from, to); if (s !== t.startIdx) { t.startIdx = s; n++; } }
    if (!n) return;
    this._turnMap.sort((a, b) => a.startIdx - b.startIdx);
    this._owe();
  }
  /** A live turn whose card was inserted ABOVE later turns (chat-view hands only the person's rows, as to addTurn): it takes
   *  its place in the list, never appended past them. */
  insertTurn(turn, total) {
    if (this._fullExtent || !turn) return;
    const i = this._turnMap.findIndex((t) => t.startIdx > turn.startIdx);
    if (i < 0) { this.addTurn(turn, total); return; }
    this._turnMap.splice(i, 0, turn);
    this._total = total || this._total;
    if (this._turnMap.length >= 3 && this._minimap.classList.contains('hidden')) this.render(this._turnMap); else this._owe();
  }

  /**
   * Full-extent mode: register a NEW live turn. Without this the timeline froze
   * at init time — new messages have ts beyond lastTs, so the thumb pinned to
   * 100% and the marks' places went ever more wrong as the live session grew.
   */
  appendFullTurn(turn, { once = false } = {}) {
    if (!this._fullExtent || !turn?.ts) return;
    const ext = this._fullExtent;
    if (once && ext.fullTurns.some((r) => r.ts === turn.ts)) return; // B-4735: a catch-up's turn the full extent already holds
    const rec = { ts: turn.ts, preview: turn.preview, isCompact: turn.isCompact, note: turn.note, line: turn.line, other: turn.other };
    ext.fullTurns.push(rec);
    if (turn.ts > ext.lastTs) ext.lastTs = turn.ts;
    this._owe();
    this.updateThumb();
  }

  /** A LIVE TURN's ROW KNOWS ITS CARD (row B-54e3 unit 5, 主开发 r15242 (b)). The full extent's rows come from the file, each with its
   *  line; a turn made while the page is open is appended with none, and a press on it asked the hub for «line undefined» — refused, and
   *  the view was moved to the drawn card nearest in time. Its row keeps its card's id, the card's place in the hub's list (shiftFrom and
   *  moveCard keep it true, as the strip's) and the card's line where it has one: a press goes by the line, else by the place, never by an
   *  empty number (chat-view-seek _jumpToFileTime). A row that has a line already (the file's own, a catch-up's turn it holds) is left. */
  knowTurn(card, place) {
    const ext = this._fullExtent;
    if (!ext || !card || !card.id || !Number.isInteger(place)) return;
    for (let i = ext.fullTurns.length - 1; i >= 0; i--) {
      const row = ext.fullTurns[i];
      if (row.ts !== card.ts || row.id || Number.isFinite(row.line)) continue;
      row.id = card.id; row.startIdx = place;
      if (Number.isInteger(card.srcLine)) row.line = card.srcLine;
      (ext.live || (ext.live = [])).push(row);
      return;
    }
  }
  /** whether the map holds a row for the turn of that instant (chat-view _mapLiveTurn) */
  holdsTurn(ts) { return (this._fullExtent ? this._fullExtent.fullTurns : this._turnMap).some((row) => row.ts === ts); }
  /** the hub said a card's file line (its `lines` op, chat-view _onLinesOp): the row of that card learns it */
  learnLine(id, line) { for (const row of this._fullExtent?.live || []) if (row.id === id) row.line = line; }
  /** a re-key moved a card's id (chat-view REKEY_PAGE): its row's id moves with it */
  rekeyTurn(from, to) { for (const row of this._fullExtent?.live || []) if (row.id === from) row.id = to; }
  /** the file line of the row nearest `ts` (within two seconds) that has one, or null (chat-view-seek _lineByMap) */
  lineNear(ts) {
    let best = null;
    for (const row of this._fullExtent?.fullTurns || []) if (Number.isInteger(row.line) && Math.abs(row.ts - ts) <= 2000 && (!best || Math.abs(row.ts - ts) < Math.abs(best.ts - ts))) best = row;
    return best ? best.line : null;
  }

  /** the file's turns, each with its line, in the file's order (chat-needs-card _anchorLine); none: this map is not the whole file's. What was typed into a turn that
   *  ran (`mid`) begins none, and whether its record bears the time it was typed or the time it was read is not known here: no card is placed by it */
  fileTurns() { return (this._fullExtent?.fullTurns || []).filter((row) => Number.isInteger(row.line) && !row.mid).sort((a, b) => a.line - b.line); }

  /** Sync minimap position/height to match message list within the container */
  syncBounds() {
    if (!this._minimap || !this._messageList) return;
    const listRect = this._messageList.getBoundingClientRect();
    const containerRect = this._container.getBoundingClientRect();
    // THE ZOOM UNITS (主开发 r5808): a rect length reaches a style length through the door — at a UI scale not 100 % the strip's
    // top and height were scaled twice (the rect is zoomed, and the style px are zoomed again when painted)
    const z = zoomOf(this._minimap);
    this._minimap.style.top = toLayoutPx(this._minimap, listRect.top - containerRect.top, z) + 'px';
    this._minimap.style.height = toLayoutPx(this._minimap, listRect.height, z) + 'px';
    if (this._tocBtn) this._tocBtn.style.top = (toLayoutPx(this._tocBtn, listRect.top - containerRect.top) + 4) + 'px';
    const high = Math.floor(toLayoutPx(this._minimap, listRect.height, z));   // 0 where the window is hidden: read as such, so the same height come back is a change
    if (high !== this._height || this._owed) { this._height = high; this._draw(); }
  }

  updateThumb() {
    if (!this._thumb || this._minimap.classList.contains('hidden')) return;
    if (this._fullExtent) {
      // Time-coordinate thumb: where the visible messages sit on the timeline.
      // Live messages can be NEWER than the lastTs captured at init (assistant/
      // tool growth doesn't add user turns) — clamping against the stale span
      // pushed the thumb to top:100% (overflowing below the track). Use the
      // visible bottom as the effective end of the timeline instead.
      const { firstTs, lastTs } = this._fullExtent;
      const r = this._thumbTsRange;
      if (!r) { this._thumb.style.height = '0'; return; }
      const effLast = Math.max(lastTs, r.botTs);
      const span = Math.max(1, effLast - firstTs);
      const top = Math.max(0, Math.min(100, ((r.topTs - firstTs) / span) * 100));
      const bot = Math.max(0, Math.min(100, ((r.botTs - firstTs) / span) * 100));
      const h = Math.max(2, bot - top);
      this._thumb.style.top = Math.min(top, 100 - h) + '%';
      this._thumb.style.height = h + '%';
      return;
    }
    if (!this._total) return;
    const top = (this._windowStart / this._total) * 100;
    const height = Math.max(5, ((this._windowEnd - this._windowStart) / this._total) * 100);
    this._thumb.style.top = top + '%';
    this._thumb.style.height = height + '%';
  }

  _setupDrag() {
    const getFracAtY = (e) => {
      const rect = this._minimap.getBoundingClientRect();
      return Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    };
    // the index under the pointer, never past the last message: at the strip's bottom edge (and dragged below it) the fraction is 1, the
    // total itself — no message — and the jump refused it, said in red at every step of the drag (主开发 r15270 (1))
    const getIdxAtY = (e) => { const n = this._total || 1; return Math.min(n - 1, Math.floor(getFracAtY(e) * n)); };

    const getTurnAtIdx = (idx) => {
      if (!this._turnMap.length) return null;
      if (this._turnMap[0].startIdx > idx && idx < (this.listFrom?.() || 0)) return null;   // older than the hub's list: which turn stands there is not known here, and the first one of the list is not it
      let best = this._turnMap[0];
      for (const t of this._turnMap) {
        if (t.startIdx <= idx) best = t;
        else break;
      }
      return best;
    };

    // Full-extent (time) mode: THE ONE PICK of the label, the lit mark, the press and the drag (r19473): the person's own message near the pointer, else
    // the turn at or before it (PURE stripPick)
    const getFullTurnAtY = (y) => {
      const turns = this._fullExtent?.fullTurns || [], height = this._height;
      this._order ??= stripOrder(turns.slice(0, this._at.length), this._at);
      return turns[stripPick({ order: this._order, at: this._at, y, height })] || null;
    };

    const near = (row, y, px = REACH) => y >= row.y - px && y <= row.y + row.h + px;
    const rowAt = (kind, y) => this._rows?.find((r) => r.kind === kind && near(r, y, 1)) || null;

    /** WHAT A HAND MEANS → { y, turn }, by the list with the place too: { y, idx, turn }. ON A RED MARK, which stands beside the band, it means that compaction,
     *  whoever's message is near (r19532, as every mark was pressed before r19473); where the mark is several, the last of them at or before the hand */
    const meantAt = (e) => {
      const y = getFracAtY(e) * this._height, red = e.target && e.target === this._paths?.compact ? rowAt('compact', y) : null;
      const pressed = red ? this.stripState().turns[red.of.filter((i) => this._at[i] * this._height <= y).pop() ?? red.of[0]] : null;
      if (this._fullExtent) return { y, turn: pressed || getFullTurnAtY(y) };
      const idx = pressed ? pressed.startIdx : getIdxAtY(e);
      return { y, idx, turn: pressed || getTurnAtIdx(idx) };
    };

    const updateLabel = (e, { y, turn }) => {
      if (!this._label) return;
      const said = [];
      this._light(turn);   // the turn's mark lights up, so the eye can find it on the strip
      if (turn) {
        // Two-line card: dim time on top, message preview below (textContent — previews are raw user text)
        const preview = turnWords(turn);
        const kind = kindOf(turn), who = kind === 'own' ? t('You') : kind ? otherWord(turn.other, t) : '';
        said.push(['time', when(new Date(turn.ts)) + (who ? ' · ' + who : '')]);   // the ONE formatter: today drops the date (lane ui-language)
        if (preview) said.push(['preview', preview]);
        const mark = kind === 'own' ? rowOf(this._rows, kind, this.stripState().turns.indexOf(turn)) : null;   // one mark may stand for several
        if (mark && mark.n > 1 && near(mark, y)) said.push(['note', t('{n} more of yours here', { n: mark.n - 1 })]);
      }
      const red = rowAt('compact', y);   // the red mark at the hand's height is said whichever turn is meant there, one compaction or many
      if (red && (red.n > 1 || kindOf(turn) !== 'compact')) said.push(['note', red.n > 1 ? t('{n} compactions here', { n: red.n }) : t('Context compacted')]);
      const unread = this._fullExtent ? rowAt('unknown', y) : null;   // lines nobody could read (E5 commit 3): said beside the turn that a press there goes to
      if (unread) said.push(['note', t('{n} line(s) could not be read here, so it is not known whether they hold a message of yours', { n: unread.n })]);
      if (!said.length) { this._label.classList.add('hidden'); return; }
      this._label.classList.remove('hidden');
      this._label.replaceChildren(...said.map(([what, words]) => { const el = document.createElement('div'); el.className = 'chat-minimap-label-' + what; el.textContent = words; return el; }));
      const containerRect = this._container.getBoundingClientRect();
      this._label.style.top = toLayoutPx(this._label, e.clientY - containerRect.top) + 'px'; // viewport→layout px, through the door (r5808)
    };

    // A PRESS JUMPS AT ONCE, A DRAG GOES ALONG WITH THE HAND: at most once in 100 ms by the list, in 150 ms by time (a seek to the turn's line in the file),
    // and never again to where this press went last. It begins where the hand has really moved: a press that shakes is one jump (r19532)
    let dragging = false, moved = false, pressY = 0, gone = null, owed = null, timer = null;
    const byList = (m) => m.idx !== undefined;
    const go = (m) => { gone = m; if (byList(m)) this._jumpToIndex(m.idx, m.turn); else this._jumpToTime?.(m.turn.ts, m.turn.line, m.turn); };
    const goOwed = () => { clearTimeout(timer); const m = owed; timer = owed = null; if (m && !(gone && gone.idx === m.idx && gone.turn === m.turn)) go(m); };

    const onMove = (e) => {
      if (!moved && Math.abs(e.clientY - pressY) < DRAG_SLOP_PX) return;
      moved = true;
      const m = meantAt(e);
      updateLabel(e, m);
      if (byList(m) || m.turn) { owed = m; timer ||= setTimeout(goOwed, byList(m) ? 100 : 150); }
    };

    // THE DOOR (verify r2 census): a pointer press captured on the minimap; the one feed ends the scrub on every end kind (a
    // release over another window's iframe used to never arrive — the next move kept jumping the chat)
    this._minimap.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.isPrimary === false || dragging) return;
      dragging = this._scrubbing = true; moved = false; pressY = e.clientY; gone = null;
      const m = meantAt(e);
      if (byList(m) || m.turn) go(m);
      updateLabel(e, m);
      startPointerDrag(this._minimap, e, { onMove, onEnd: (ev, why) => {
        dragging = this._scrubbing = false;
        this._light(null);
        this._label.classList.add('hidden');
        // THE HAND LETS GO (主开发 r19511): the jump that still waited is made at once, to what the label named last, and none comes later. None at all where
        // the chat's window went away under the hand (dispose)
        if (why === 'owner-gone') owed = null;
        goOwed();
      }, signal: this._gone?.signal });
    });
    this._minimap.addEventListener('mousedown', (e) => { if (e.button === 0) e.preventDefault(); }); // the compat press: no selection

    this._minimap.addEventListener('mousemove', (e) => {
      if (e.target !== this._paths?.compact && !this._minimap.classList.contains('wide')) this._minimap.classList.add('wide');   // never taken back while the hand stays: the marks would go from under it
      if (!dragging) updateLabel(e, meantAt(e));
    });

    this._minimap.addEventListener('mouseleave', () => {
      this._minimap.classList.remove('wide');
      if (!dragging) { this._light(null); this._label.classList.add('hidden'); }
    });
  }

  // Outline popover: the person's messages (time + preview), filterable, click to
  // jump; the rows nobody typed behind the fold chip. Works in both coordinate modes.
  _showToc() {
    const turns = this._fullExtent
      ? this._fullExtent.fullTurns
      : this._turnMap.filter(t => t.role === 'user');
    // E5 commit 3 (主开发 r9267 (4)): the fold's lines no road could judge — ONE row a run, where it lies among the turns, whatever the
    // filter holds (not read is never «no match»); the lines not known are counted apart from the messages
    const runs = this._fullExtent ? unknownRunsOf(this._fullExtent) : [];
    if (!turns.length && !runs.length) return;
    const idxOf = new Map(turns.map((x, i) => [x, i]));
    const runAt = runs.map((r) => ({ r, pos: r.after ? idxOf.get(r.after) : r.before ? idxOf.get(r.before) + 1 : 0 })).sort((a, b) => a.pos - b.pos);
    const unknownLines = runs.reduce((sum, r) => sum + r.n, 0);
    const folded = turns.filter((tt) => tt.other).length;
    let showOther = readShowOther();
    const pop = this._tocPop = createPopover(this._tocBtn, 'chat-minimap-toc');
    const filter = document.createElement('input');
    filter.className = 'chat-minimap-toc-filter';
    pop.appendChild(filter);
    // THE FOLD CHIP: the list's first row, outside its scroller (the list opens at the bottom — a chip inside it would
    // start scrolled away); absent when nothing is folded
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chat-minimap-toc-fold';
    if (folded) pop.appendChild(chip);
    const list = document.createElement('div');
    list.className = 'chat-minimap-toc-list';
    pop.appendChild(list);
    // THE LIST DRAWS WHAT IS SEEN (r19473): its rows stand in parts, each an empty box about as tall as its rows till the reader comes near it. So its bar is
    // the whole conversation's, and one pull to its top reaches the first message (r19532). The filter and the counts ask all of them
    let rows = [], parts = [];   // the rows the filter leaves, oldest first ({ turn } | { run }); the parts: { box, of: its rows, drawn }
    const turnAt = new WeakMap();   // a row of the list → its turn
    const rowEl = (cls, when_, words) => {
      const row = document.createElement('div');
      row.className = 'chat-minimap-toc-row' + cls;
      const time = document.createElement('span');
      time.className = 'chat-minimap-toc-time';
      time.textContent = when_;
      const text = document.createElement('span');
      text.className = 'chat-minimap-toc-text';
      text.textContent = words;
      row.append(time, text);
      return row;
    };
    const drawRow = ({ turn, run }) => {
      if (run) {   // E5 commit 3: a run's row, its words short — the label's sentence in full in its title
        const row = rowEl(' unknown', '', t('Not known: {n} line(s) could not be read here', { n: run.n }));
        row.title = t('{n} line(s) could not be read here, so it is not known whether they hold a message of yours', { n: run.n });
        return row;
      }
      const row = rowEl((turn.isCompact ? ' compact' : '') + (turn.other ? ' other' : ''), turn.ts ? when(new Date(turn.ts)) : '', turnWords(turn) || t('(empty)'));
      turnAt.set(row, turn);
      return row;
    };
    const drawPart = (part) => { part.drawn = true; part.box.style.height = ''; part.box.append(...part.of.map(drawRow)); };
    const drawNear = () => {
      for (const part of parts) {
        if (part.drawn) continue;
        const head = part.box.offsetTop, foot = head + part.box.offsetHeight, eye = list.scrollTop, seen = list.clientHeight;
        if (foot < eye - seen || head > eye + 2 * seen) continue;
        const below = list.scrollHeight - eye;
        drawPart(part);
        if (foot <= eye) list.scrollTop = list.scrollHeight - below;   // it stands above what is read, and is a little taller or lower than its box was: the row under the reader's eye stays there
      }
    };
    const toEnd = () => { list.scrollTop = list.scrollHeight; };   // recent messages are what users usually remember
    const renderRows = (f) => {
      const q = (f || '').toLowerCase();
      const listed = showOther ? turns : turns.filter((tt) => !tt.other);
      filter.placeholder = t('Filter {n} messages…', { n: listed.length }); // counts what is listed
      if (unknownLines) filter.placeholder += ' · ' + t('{n} line(s) not known', { n: unknownLines });   // E5 commit 3: apart from the messages
      chip.textContent = showOther ? t('System & other sources ×{n} · Hide', { n: folded }) : t('System & other sources ×{n} · Show', { n: folded });
      chip.setAttribute('aria-pressed', String(showOther));
      chip.classList.toggle('on', showOther);
      const pending = runAt.slice();
      rows = []; parts = [];
      for (const turn of listed) {
        while (pending.length && pending[0].pos <= idxOf.get(turn)) rows.push({ run: pending.shift().r });
        if (!q || turnWords(turn).toLowerCase().includes(q)) rows.push({ turn });
      }
      while (pending.length) rows.push({ run: pending.shift().r });
      list.innerHTML = '';
      for (let to = rows.length; to > 0; to -= TOC_PAGE) parts.unshift({ box: document.createElement('div'), of: rows.slice(Math.max(0, to - TOC_PAGE), to), drawn: false });
      list.append(...parts.map((part) => part.box));
      const newest = parts[parts.length - 1];
      if (newest) {
        drawPart(newest);
        const tall = newest.box.offsetHeight / newest.of.length || 40;
        for (const part of parts) if (!part.drawn) part.box.style.height = Math.round(tall * part.of.length) + 'px';
      }
      if (!rows.length) {
        const empty = document.createElement('div');
        empty.className = 'chat-minimap-toc-row';
        empty.style.opacity = '0.5';
        empty.textContent = !q && !showOther && folded ? t('Nothing you typed here — the button above lists the rest') : t('No matches'); // a conversation of deliveries only (a worker) opens on this, never on «No matches»
        list.appendChild(empty);
      }
      toEnd();
    };
    renderRows('');
    list.addEventListener('scroll', drawNear, { passive: true });
    list.addEventListener('click', (e) => {
      const turn = turnAt.get(e.target.closest('.chat-minimap-toc-row'));
      if (!turn) return;
      pop.remove();
      if (this._fullExtent) { if (this._jumpToTime) this._jumpToTime(turn.ts, turn.line, turn); }
      else this._jumpToIndex(turn.startIdx, turn);
    });
    let typed = null;   // one drawing a frame, however fast the keys come
    filter.addEventListener('input', () => { typed ??= requestAnimationFrame(() => { typed = null; renderRows(filter.value); }); });
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      showOther = !showOther;
      writeShowOther(showOther);
      renderRows(filter.value);
      filter.focus();
    });
    filter.addEventListener('keydown', (e) => { if (e.key === 'Escape') { pop.remove(); } e.stopPropagation(); });
    requestAnimationFrame(() => { toEnd(); filter.focus(); });
  }

  dispose() {
    this._gone?.abort();
    if (this._ro) this._ro.disconnect();
    if (this._frame) cancelAnimationFrame(this._frame);
    this._tocPop?.remove();   // its rows press into this view
    if (this._minimap) this._minimap.remove();
    if (this._label) this._label.remove();
    if (this._tocBtn) this._tocBtn.remove();
  }
}
