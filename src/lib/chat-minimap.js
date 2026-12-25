/**
 * ChatMinimap — semantic scrollbar showing conversation structure.
 * User message markers (blue), compact markers (red), drag-to-jump with floating label.
 * TOC button (top of the track) opens a filterable outline of the person's own messages
 * (the rows nobody typed folded behind one chip — lane minimap-person-rows).
 */
import { createPopover, toLayoutPx, zoomOf } from './utils.js';   // THE ZOOM UNITS' ONE DOOR (主开发 r5808)
import { startPointerDrag } from './drag-feed.js'; // THE feed for every drag door (lane-drag-release verify r2 census)
import { t } from './i18n.js';
import { stampAt as when } from './page-time.js'; // lane ui-language: the ONE formatter of a time a person reads
import { noteSentence } from './chat-run-summary.js';
import { movedIndex } from '../queue-chips.js'; // PURE (lane midturn-order r2 F3): where an index lands when one card moved

// What a turn's drag label and outline row say (B-40f8): a VibeSpace note to the
// assistant (the Stop nudge, an injection turn — src/assistant-note.js turnPreviewOf
// marks it `note`) says its sentence in the device's language, never its raw text.
const turnText = (turn) => (turn.note ? t(noteSentence(turn.note)) : turn.preview || '');

// THE MAP's «NOT KNOWN» (E5 unit 1, commit 3; lane bl-chat-c, 主开发 r9267 (4): «a turn the fold could not judge is drawn as not known,
// never as absent»). The turn fold's `unjudged` ({ code: 'line-unjudged', lines }: lines no road could judge — past the line bound, a
// fold's deadline; src/transcript-folds.js) in RUNS: the lines lying between the same two judged turns (by line) are ONE run. Its place is
// on TODAY's time axis (ruling (3): the axis is not touched, no turn moves): the middle of the ts of the judged turn before it and the one
// after it; a run before the first judged turn sits at that turn (the axis's start), one after the last at it (the axis's end), and with
// no judged turn at the axis's start. PURE → [{ n, ts, before, after }] in line order (`before` / `after`: the judged turns around it)
const unknownRunsOf = (ext) => {
  const lines = Array.isArray(ext?.unjudged?.lines) ? [...new Set(ext.unjudged.lines.filter(Number.isFinite))].sort((a, b) => a - b) : [];
  if (!lines.length) return [];
  const judged = (Array.isArray(ext.fullTurns) ? ext.fullTurns : []).filter((x) => x && Number.isFinite(x.line)).sort((a, b) => a.line - b.line);   // the fold's turns, in line order (a live turn carries no line until it learns its own: learnLine — it stands at the list's end by then)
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
// the chip is on. Per device, default folded. The strip's markers and the drag label keep every turn (B-40f8).
const SHOW_OTHER_KEY = 'vibespace.minimap.showOther';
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
    // The strip is paint-only (design-accessibility-tree §3 row 3, lean form): one marker div per
    // user turn of the WHOLE conversation, uncapped — the one subtree that grew with the
    // conversation's length, not the rendered window. aria-hidden on the strip; the TOC button
    // below is the accessible path to the same turns and is a SIBLING (never inside this subtree).
    this._minimap.setAttribute('aria-hidden', 'true');
    container.appendChild(this._minimap);

    this._thumb = document.createElement('div');
    this._thumb.className = 'chat-minimap-thumb';
    this._minimap.appendChild(this._thumb);

    this._label = document.createElement('div');
    this._label.className = 'chat-minimap-label hidden';
    container.appendChild(this._label);

    this._markerByTurn = new Map(); // turn object → marker el (hover highlight)
    this._hoverMarker = null;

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
    // Markers are positioned as startIdx/total — when total grows (live
    // messages), their true positions shift up; without this they stayed at
    // their first-render percentages and drifted ever further off
    if (totalChanged && !this._fullExtent && !this._minimap.classList.contains('hidden')) {
      this._repositionMarkers();
    }
    this.updateThumb();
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
    this._minimap.classList.remove('hidden');
    this._messageList.classList.add('chat-minimap-active');
    this.syncBounds();
    for (const el of [...this._minimap.children]) { if (el !== this._thumb) el.remove(); }
    this._markerByTurn.clear();
    const span = Math.max(1, ext.lastTs - ext.firstTs);
    for (const turn of ext.fullTurns) {
      const top = Math.max(0, Math.min(100, ((turn.ts - ext.firstTs) / span) * 100));
      const marker = document.createElement('div');
      marker.className = 'chat-minimap-marker ' + (turn.isCompact ? 'chat-minimap-compact' : 'chat-minimap-user-mark');
      marker.style.top = top + '%';
      this._minimap.appendChild(marker);
      this._markerByTurn.set(turn, marker);
    }
    this._drawUnknown(ext);   // E5 commit 3 (主开发 r9267 (4)): the fold's lines no road could judge, a «not known» mark each run
    this._tocBtn.classList.remove('hidden');
    this.updateThumb();
  }

  /** THE LIST WAS MADE ANEW (chat-view-seek _forgetResident; 主开发 r16897 (2a1)): the map drawn is the list before's. Its rows go, the ones that came
   *  live among them; what the new load brings is drawn (`render`) till its own whole map is home, or for good where that ask fails */
  forgetExtent() {
    this._tocPop?.remove(); this._tocPop = null;   // its rows go by the old list's places, or by the old file's lines
    if (!this._fullExtent) return;
    this._fullExtent = null; this._thumbTsRange = null;
    for (const el of [...this._minimap.children]) { if (el !== this._thumb) el.remove(); }
    this._markerByTurn.clear();
    this.render([]);
  }

  /** E5 commit 3 (above, unknownRunsOf): each run of the fold's unjudged lines as ONE «not known» mark on TODAY's axis — never a person's
   *  mark, no turn moved, no axis changed. Kept in _markerByTurn by its RUN (its own ts, never a turn): a live turn's re-span
   *  (appendFullTurn, unchanged) moves it with the turns; the hover asks only a turn */
  _drawUnknown(ext) {
    const span = Math.max(1, ext.lastTs - ext.firstTs);
    for (const run of unknownRunsOf(ext)) {
      const marker = document.createElement('div');
      marker.className = 'chat-minimap-marker chat-minimap-unknown';
      marker.style.top = Math.max(0, Math.min(100, ((run.ts - ext.firstTs) / span) * 100)) + '%';
      marker.title = t('{n} line(s) could not be read here, so it is not known whether they hold a message of yours', { n: run.n });
      this._minimap.appendChild(marker);
      this._markerByTurn.set(run, marker);
    }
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
    if (this._fullExtent) return; // full-extent markers take over once a gap exists
    if (!turnMap?.length || turnMap.length < 3) {
      // too few turns for a map: a strip that stood (another history in the same view) goes whole — its rows, its list's button, and the list's own scroll bar is back
      this._minimap.classList.add('hidden');
      this._tocBtn?.classList.add('hidden');
      this._messageList?.classList.remove('chat-minimap-active');
      this._turnMap = turnMap || [];
      return;
    }
    this._turnMap = turnMap;
    this._minimap.classList.remove('hidden');
    this._messageList.classList.add('chat-minimap-active');
    this.syncBounds();

    // Remove old markers (keep thumb)
    for (const el of [...this._minimap.children]) {
      if (el !== this._thumb) el.remove();
    }

    this._markerByTurn.clear();
    const total = this._total || turnMap[turnMap.length - 1].startIdx + 1;
    for (const turn of turnMap) {
      if (turn.role !== 'user') continue;
      const top = (turn.startIdx / total) * 100;
      const marker = document.createElement('div');
      marker.className = 'chat-minimap-marker';
      marker.style.top = top + '%';
      if (turn.isCompact) {
        marker.classList.add('chat-minimap-compact');
      } else {
        marker.classList.add('chat-minimap-user-mark');
      }
      this._minimap.appendChild(marker);
      this._markerByTurn.set(turn, marker);
    }
    this._tocBtn.classList.remove('hidden');
    this.updateThumb();   // the window's place on this strip: it was set while the strip was hidden, or on the map before
  }

  /** Add a single turn incrementally (for live messages) */
  addTurn(turn, total) {
    if (this._fullExtent) return; // full-extent markers own the minimap once a gap exists
    if (!turn || turn.role !== 'user') return;
    this._turnMap.push(turn);
    this._total = total || this._total;
    // Show minimap if we now have enough turns
    if (this._turnMap.length >= 3 && this._minimap.classList.contains('hidden')) {
      this._minimap.classList.remove('hidden');
      this._messageList.classList.add('chat-minimap-active');
      this.syncBounds();
      // Full re-render for first display
      this.render(this._turnMap);
      return;
    }
    if (this._minimap.classList.contains('hidden')) return;
    const t = this._total || this._turnMap[this._turnMap.length - 1].startIdx + 1;
    const top = (turn.startIdx / t) * 100;
    const marker = document.createElement('div');
    marker.className = 'chat-minimap-marker';
    marker.style.top = top + '%';
    if (turn.isCompact) marker.classList.add('chat-minimap-compact');
    else marker.classList.add('chat-minimap-user-mark');
    this._minimap.appendChild(marker);
    this._markerByTurn.set(turn, marker);
    // Reposition existing markers since total changed
    this._repositionMarkers();
  }

  // ── THE DELIVERY ORDER (lane midturn-order r2 F3): a marker follows its card. The server places a card ABOVE a person's
  // unread message (a create's `at`) and moves a message where it was read (a `move` op): the turns' indices change with
  // them, so live = the reload's turnMap. Full-extent markers sit by time, never by index — untouched. ──
  /** A card was inserted at index `at`: every turn at or after it is one index later. */
  shiftFrom(at) {
    if (!Number.isInteger(at)) return;
    if (this._fullExtent) { for (const t of this._fullExtent.live || []) if (t.startIdx >= at) t.startIdx++; return; }   // the markers sit by time; a live turn's row keeps its card's place (knowTurn)
    let n = 0;
    for (const t of this._turnMap) if (t.startIdx >= at) { t.startIdx++; n++; }
    if (n && !this._minimap.classList.contains('hidden')) this._repositionMarkers();
  }
  /** A card moved from → to: its turn moves with it, the turns between shift by one — the list and the markers in order. */
  moveCard(from, to) {
    if (!Number.isInteger(from) || !Number.isInteger(to) || from === to) return;
    if (this._fullExtent) { for (const t of this._fullExtent.live || []) t.startIdx = movedIndex(t.startIdx, from, to); return; }   // as shiftFrom
    let n = 0;
    for (const t of this._turnMap) { const s = movedIndex(t.startIdx, from, to); if (s !== t.startIdx) { t.startIdx = s; n++; } }
    if (!n) return;
    this._turnMap.sort((a, b) => a.startIdx - b.startIdx);
    if (!this._minimap.classList.contains('hidden')) this.render(this._turnMap);
  }
  /** A live turn whose card was inserted ABOVE later turns (chat-view hands only the person's rows, as to addTurn): it takes
   *  its place in the list, never appended past them. */
  insertTurn(turn, total) {
    if (this._fullExtent || !turn) return;
    const i = this._turnMap.findIndex((t) => t.startIdx > turn.startIdx);
    if (i < 0) { this.addTurn(turn, total); return; }
    this._turnMap.splice(i, 0, turn);
    this._total = total || this._total;
    if (this._turnMap.length >= 3) { this._minimap.classList.remove('hidden'); this._messageList.classList.add('chat-minimap-active'); this.render(this._turnMap); }
  }

  /** Reposition all markers after total count changes */
  _repositionMarkers() {
    const t = this._total || 1;
    const userTurns = this._turnMap.filter(tt => tt.role === 'user');
    let i = 0;
    // Markers are appended in turn order — walk both lists once (the old
    // indexOf-inside-loop version was O(n²) and ran per new user turn)
    for (const el of this._minimap.children) {
      if (el === this._thumb) continue;
      if (i < userTurns.length) el.style.top = (userTurns[i].startIdx / t) * 100 + '%';
      i++;
    }
  }

  /**
   * Full-extent mode: register a NEW live turn and re-render. Without this the
   * timeline froze at init time — new messages have ts beyond lastTs, so the
   * thumb pinned to 100% and marker positions compressed ever more wrongly as
   * the live session grew.
   */
  appendFullTurn(turn, { once = false } = {}) {
    if (!this._fullExtent || !turn?.ts) return;
    const ext = this._fullExtent;
    if (once && ext.fullTurns.some((r) => r.ts === turn.ts)) return; // B-4735: a catch-up's turn the full extent already holds
    const rec = { ts: turn.ts, preview: turn.preview, isCompact: turn.isCompact, note: turn.note, line: turn.line, other: turn.other };
    ext.fullTurns.push(rec);
    if (turn.ts > ext.lastTs) ext.lastTs = turn.ts;
    // Incremental: ONE new marker + reposition existing ones (the span end
    // moved). Rebuilding everything (renderFullExtent) removed + recreated one
    // DOM node per user turn in the WHOLE file on every live user message
    // (audit round-3).
    const span = Math.max(1, ext.lastTs - ext.firstTs);
    for (const [t, marker] of this._markerByTurn) {
      marker.style.top = Math.max(0, Math.min(100, ((t.ts - ext.firstTs) / span) * 100)) + '%';
    }
    const marker = document.createElement('div');
    marker.className = 'chat-minimap-marker ' + (rec.isCompact ? 'chat-minimap-compact' : 'chat-minimap-user-mark');
    marker.style.top = Math.max(0, Math.min(100, ((rec.ts - ext.firstTs) / span) * 100)) + '%';
    this._minimap.appendChild(marker);
    this._markerByTurn.set(rec, marker);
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

  /** the file's turns, each with its line, in the file's order (chat-needs-card _anchorLine); none: this map is not the whole file's */
  fileTurns() { return (this._fullExtent?.fullTurns || []).filter((row) => Number.isInteger(row.line)).sort((a, b) => a.line - b.line); }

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
    let dragging = false;
    let jumpTimer = null;
    let pendingJumpIdx = null;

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

    // Full-extent (time) mode: map a Y fraction to the nearest full-file turn
    const tsAtFrac = (f) => this._fullExtent ? this._fullExtent.firstTs + f * Math.max(1, this._fullExtent.lastTs - this._fullExtent.firstTs) : 0;
    const getFullTurnAtY = (e) => {
      const ext = this._fullExtent; if (!ext?.fullTurns.length) return null;
      const targetTs = tsAtFrac(getFracAtY(e));
      let best = ext.fullTurns[0];
      for (const t of ext.fullTurns) { if (t.ts <= targetTs) best = t; else break; }
      return best;
    };

    const updateLabel = (e, turn) => {
      if (!turn || !this._label) return;
      const containerRect = this._container.getBoundingClientRect();
      const d = new Date(turn.ts);
      const now = new Date();
      const isToday = d.toDateString() === now.toDateString();
      const time = when(d);   // the ONE formatter: today drops the date (lane ui-language)
      const preview = turnText(turn);
      // Two-line card: dim time on top, message preview below (textContent —
      // previews are raw user text)
      this._label.innerHTML = '';
      const tEl = document.createElement('div'); tEl.className = 'chat-minimap-label-time'; tEl.textContent = time;
      this._label.appendChild(tEl);
      if (preview) { const pEl = document.createElement('div'); pEl.className = 'chat-minimap-label-preview'; pEl.textContent = preview; this._label.appendChild(pEl); }
      this._label.classList.remove('hidden');
      this._label.style.top = toLayoutPx(this._label, e.clientY - containerRect.top) + 'px'; // viewport→layout px, through the door (r5808)
      // Emphasize the hovered turn's marker so the eye can track it
      const marker = this._markerByTurn.get(turn) || null;
      if (this._hoverMarker && this._hoverMarker !== marker) this._hoverMarker.classList.remove('chat-minimap-marker-hover');
      if (marker) marker.classList.add('chat-minimap-marker-hover');
      this._hoverMarker = marker;
    };

    const scheduleJump = (idx) => {
      pendingJumpIdx = idx;
      if (!jumpTimer) {
        jumpTimer = setTimeout(() => {
          jumpTimer = null;
          if (pendingJumpIdx != null) this._jumpToIndex(pendingJumpIdx, getTurnAtIdx(pendingJumpIdx));
          pendingJumpIdx = null;
        }, 100);
      }
    };

    const onMove = (e) => {
      if (this._fullExtent) {
        const turn = getFullTurnAtY(e);
        updateLabel(e, turn);
        if (dragging && turn) scheduleFullJump(turn);
        return;
      }
      const idx = getIdxAtY(e);
      updateLabel(e, getTurnAtIdx(idx));
      if (dragging) scheduleJump(idx);
    };

    // Debounced jump in time mode (drag): seek to the turn's file line
    let fullJumpTimer = null, pendingTurn = null;
    const scheduleFullJump = (turn) => {
      pendingTurn = turn;
      if (!fullJumpTimer) {
        fullJumpTimer = setTimeout(() => {
          fullJumpTimer = null;
          if (pendingTurn && this._jumpToTime) this._jumpToTime(pendingTurn.ts, pendingTurn.line, pendingTurn);
          pendingTurn = null;
        }, 150);
      }
    };

    // THE DOOR (verify r2 census): a pointer press captured on the minimap; the one feed ends the scrub on every end kind (a
    // release over another window's iframe used to never arrive — the next move kept jumping the chat)
    this._minimap.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.isPrimary === false || dragging) return;
      dragging = true;
      if (this._fullExtent) {
        const turn = getFullTurnAtY(e);
        if (turn && this._jumpToTime) this._jumpToTime(turn.ts, turn.line, turn);
        updateLabel(e, turn);
      } else {
        const idx = getIdxAtY(e);
        this._jumpToIndex(idx, getTurnAtIdx(idx));
        updateLabel(e, getTurnAtIdx(idx));
      }
      startPointerDrag(this._minimap, e, { onMove, onEnd: () => {
        dragging = false;
        this._label.classList.add('hidden');
        if (jumpTimer) { clearTimeout(jumpTimer); jumpTimer = null; }
        if (fullJumpTimer) { clearTimeout(fullJumpTimer); fullJumpTimer = null; }
      } });
    });
    this._minimap.addEventListener('mousedown', (e) => { if (e.button === 0) e.preventDefault(); }); // the compat press: no selection

    this._minimap.addEventListener('mousemove', (e) => {
      if (dragging) return;
      updateLabel(e, this._fullExtent ? getFullTurnAtY(e) : getTurnAtIdx(getIdxAtY(e)));
    });

    this._minimap.addEventListener('mouseleave', () => {
      if (!dragging) this._label.classList.add('hidden');
      if (this._hoverMarker) { this._hoverMarker.classList.remove('chat-minimap-marker-hover'); this._hoverMarker = null; }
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
    const renderRows = (f) => {
      list.innerHTML = '';
      const q = (f || '').toLowerCase();
      const listed = showOther ? turns : turns.filter((tt) => !tt.other);
      filter.placeholder = t('Filter {n} messages…', { n: listed.length }); // counts what is listed
      if (unknownLines) filter.placeholder += ' · ' + t('{n} line(s) not known', { n: unknownLines });   // E5 commit 3: apart from the messages
      chip.textContent = showOther ? t('System & other sources ×{n} · Hide', { n: folded }) : t('System & other sources ×{n} · Show', { n: folded });
      chip.setAttribute('aria-pressed', String(showOther));
      chip.classList.toggle('on', showOther);
      const pending = runAt.slice();
      const unknownRow = ({ n }) => {   // E5 commit 3: a run's row, its words short — the mark's title in full
        const row = document.createElement('div');
        row.className = 'chat-minimap-toc-row unknown';
        row.title = t('{n} line(s) could not be read here, so it is not known whether they hold a message of yours', { n });
        const time = document.createElement('span');
        time.className = 'chat-minimap-toc-time';
        const text = document.createElement('span');
        text.className = 'chat-minimap-toc-text';
        text.textContent = t('Not known: {n} line(s) could not be read here', { n });
        row.append(time, text);
        list.appendChild(row);
      };
      for (const turn of listed) {
        while (pending.length && pending[0].pos <= idxOf.get(turn)) unknownRow(pending.shift().r);
        const preview = turnText(turn);
        if (q && !preview.toLowerCase().includes(q)) continue;
        const row = document.createElement('div');
        row.className = 'chat-minimap-toc-row' + (turn.isCompact ? ' compact' : '') + (turn.other ? ' other' : '');
        const d = new Date(turn.ts);
        const time = document.createElement('span');
        time.className = 'chat-minimap-toc-time';
        time.textContent = turn.ts ? when(d) : '';
        const text = document.createElement('span');
        text.className = 'chat-minimap-toc-text';
        text.textContent = preview || t('(empty)');
        row.append(time, text);
        row.onclick = () => {
          pop.remove();
          if (this._fullExtent) { if (this._jumpToTime) this._jumpToTime(turn.ts, turn.line, turn); }
          else this._jumpToIndex(turn.startIdx, turn);
        };
        list.appendChild(row);
      }
      while (pending.length) unknownRow(pending.shift().r);
      if (!list.children.length) {
        const empty = document.createElement('div');
        empty.className = 'chat-minimap-toc-row';
        empty.style.opacity = '0.5';
        empty.textContent = !q && !showOther && folded ? t('Nothing you typed here — the button above lists the rest') : t('No matches'); // a conversation of deliveries only (a worker) opens on this, never on «No matches»
        list.appendChild(empty);
      }
    };
    renderRows('');
    filter.addEventListener('input', () => renderRows(filter.value));
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      showOther = !showOther;
      writeShowOther(showOther);
      renderRows(filter.value);
      list.scrollTop = list.scrollHeight;
      filter.focus();
    });
    filter.addEventListener('keydown', (e) => { if (e.key === 'Escape') { pop.remove(); } e.stopPropagation(); });
    // Start at the bottom — recent messages are what users usually remember
    requestAnimationFrame(() => { list.scrollTop = list.scrollHeight; filter.focus(); });
  }

  dispose() {
    if (this._ro) this._ro.disconnect();
    if (this._minimap) this._minimap.remove();
    if (this._label) this._label.remove();
    if (this._tocBtn) this._tocBtn.remove();
  }
}
