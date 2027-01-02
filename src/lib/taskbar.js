import { startFileDownload } from './file-download.js';
import { createPopover, showContextMenu, showToast, uiScale } from './utils.js';
import { pathLine } from './taskbar-line.js'; // PURE (B-eece): a tile's second line that is a path → its head and its last folder
import { stripHidden, wheelScroll, stripKeys } from './taskbar-fit.js'; // PURE (lane desktop-small P2-2): the tiles the strip cuts, the wheel's sideways scroll; B-6cf9: the strip's two names
import { menuPlace } from './menu-place.js'; // PURE: THE ONE placement — the «+N» list beside its chip (lane desktop-small r2 ②)
import { groupClickVerdict, hoverVerdict, hoverStep, groupKeyVerdict, inFrontOf, GROUP_HOVER_INTENT_MS, GROUP_HOVER_LEAVE_MS } from './taskbar-group.js';
import { t } from './i18n.js';
import { windowWords, windowKindWords, windowTitle } from './window-types.js';
import { terminalOnly, windowListMark, landedAway } from './agent-meta.js'; // the harness table's own word for a plain shell (§78: no id branch here)
import { visualTabOrder } from './chain-layout.js'; // the chooser lists a group in its STRIP order (split tabs v2: left half, then right)
import { registerCommand, registerMenuItem, menuItems as contribMenuItems } from './contributions.js';
import { moreHolds } from '../phone-head.js'; // PURE (主开发 2026-11-18 23:09Z): the bar's ⋯ stands only when the window's menu holds a row
import { otherDesktopWindows, windowSign, loudest } from '../desktop-switch.js'; // lane desktop-switch-phone: the ⧉ list's «Other desktops» group (PURE)
import { paintTileNow, tileHover, tileLabel, tilesHearNow, waitLines } from './tile-now.js'; // row B-5418: what a window's conversation does now, on its tile
import { wearSign } from './mute-marks.js';
import { wheelWhileIn } from './drag-feed.js'; // the wheel is listened for only while the pointer is in the pane
import { warmthDrawn, warmthRows, paintTile, paintOverflowChip, paintListRow, byRowTimeLeft, tileIds } from './warmth-chrome.js'; // lane cache-warmth-band (q-059 r1b): the rings, the «+N» dot, the lists' bands

/** The ⧉ list's «Other desktops» group: folded (the active desktop's windows stay the list's view) until opened; this page's. */
let otherDesksOpen = false;
/** «By time left» (lane cache-warmth-band, q-059 r1b): ONE flag for the ⧉ list and the warmth summary's list — pressed by
 *  default (the design's one sort), this page's for its lifetime; only drawn while warmth is. */
let byTimeLeftOn = true;

/** Every other desktop's windows — the ones this page built there and the ones a held record lists that it has not built.
 *  A ROW IS A WINDOW THIS PAGE CAN SHOW (r8, userW inc-mw1ogdno-5jny — the r7 acceptance: a held copy of a conversation this page
 *  shows on another desktop was listed «… · Desk V»; its press switched to V, where a copy is never built, and nothing was said):
 *  a conversation this page shows or is still attaching is listed once, as THAT window — a copy of it (desktop-manager copiesOf,
 *  the doors' own verdict) is never offered. */
function otherDeskRows(app) {
  const dm = app.desktopManager, wm = app.wm;
  if (!dm || (dm.desktops || []).length < 2) return [];
  const zOf = (w) => parseInt(w.element?.style?.zIndex, 10) || 0;
  const built = [...wm.windows.values()].filter((w) => w._desktopId && !w._isStagePlaceholder && !(w._tabChain && w._tabChain.tabs[0] !== w.id))
    .map((w) => ({ id: w.id, title: w.title, desk: w._desktopId, z: zOf(w) }));
  const held = [];
  for (const d of dm.desktops) {
    const copies = new Set(dm.copiesOf?.(d.id) || []);
    for (const ws of dm._savedStates?.get(d.id)?.windows || []) {
      const id = ws && (ws.winId || ws.id);
      if (id && !wm.windows.has(id) && !copies.has(String(id))) held.push({ id, title: ws.title, desk: d.id, z: Number(ws.zIndex) || 0 });
    }
  }
  return otherDesktopWindows({ desktops: dm.desktops, activeId: dm.activeDesktopId, built, held });
}

/** A row of another desktop: switch there AND raise it. A built window = THE door (wm.revealWindow switches its desktop
 *  first, test-architecture §62); one its desktop's record holds that this page has not built = the desktop's deferred reveal
 *  (desktop-manager revealHeld): the switch builds it, then the door. A LOOK THAT GIVES UP SAYS SO (r8 — the r7 acceptance: the
 *  look polled 20 × 250 ms and stopped in silence, the person left on a desktop without the window): the reveal waits for as long
 *  as the window is still coming and says a failure ONCE (r6 R), never on a clock of its own. */
function goOtherDesk(app, r) {
  if (r.built) { app.wm.revealWindow(r.id); return; }
  const dm = app.desktopManager, row = (dm._savedStates?.get(r.deskId)?.windows || []).find((w) => w && String(w.winId || w.id) === String(r.id));
  dm.revealHeld(r.id, r.deskId, (row && ((row.openSpec && row.openSpec.name) || row.title)) || null);
}

// Resolve the sidebar SESSION object behind a session window (chat/terminal)
// — identity kept fresh in _openSpec by syncSessionIdentity. Non-session
// windows (files/editor/browser) return null: Rename/Task-Groups are
// session-level concepts.
export function sessionForWin(app, win) { // exported: the trailing bar's live-view button asks the same row (lane duo-build-1)
  if (!win || (win.type !== 'chat' && win.type !== 'terminal')) return null;
  if (win._endedFork || win._forkHeld) return null;   // 主开发 r13614 L2: a window HELD for the hub's word acts on nothing either · 主开发 r13459 A4 / r13471: an ended fork's window has NO row — its spec names the source (no Resume, Restart or Terminate of it from here)
  const row = win._frame ? win._placeholderOf : null;   // a frame (window-frame.js) is its row's conversation already
  const spec = win._openSpec || row?.openSpec || (row ? { serverId: row.serverSessionId, backendSessionId: row.backendSessionId } : {});
  const all = app.sidebar?._allSessions || [];
  // row B-34bd: the window's own live session FIRST — a fork's row shows its source's id until its first message, so by the id a press in the one's window was a press on the other
  return (spec.serverId && !landedAway(win) && all.find((s) => s.webuiId === spec.serverId))   // 主开发 r13622 P2: never a stale row of a landed fork's old session
    || (spec.backendSessionId && all.find((s) => s.sessionId === spec.backendSessionId)) || null;
}

/** P2-2 (lane phone-refusal-wrap — the duo walk: ✕ closed a working conversation's window without a word, the list still
 *  said working; a newcomer could not tell «closed the window» from «ended the conversation»). PURE: what a user's close
 *  of a session window says — the session still RUNNING (live on the hub, or in tmux) ⇒ it keeps running (a plain shell:
 *  the terminal does); ended, or not a session window ⇒ null (nothing to say). The window close stays ONE tap, no ask.
 *  `ends`: this very close ends it (a helper's own terminal, or the person's setting; the window says so, `_closeEnds`): then nothing keeps running, and nothing is said (row B-6631) */
export function closeKeepsWord(s, ends = false) {
  if (!s || ends || (s.status !== 'live' && s.status !== 'tmux')) return null;
  return terminalOnly(s.backend) ? 'Closed the window — the terminal keeps running' : 'Closed the window — the conversation keeps running';
}
// ONE toast per close burst: a group's Close (each member through requestClose) re-words the toast already up
let _closedSaid = null;
export function sayClosedKeepsRunning(word) {
  const now = Date.now();
  if (_closedSaid && _closedSaid.el.isConnected && now - _closedSaid.at < 1500) {
    _closedSaid.n++; _closedSaid.at = now;
    const b = _closedSaid.el.querySelector('.global-toast-body');
    if (b) b.textContent = t('Closed {n} windows — what ran in them keeps running', { n: _closedSaid.n });
    return _closedSaid.el;
  }
  _closedSaid = { el: showToast(t(word)), n: 1, at: now };
  return _closedSaid.el;
}

// "Switch window" submenu items (2.212.0, title-bar right-click). Scope from
// window.titlebarSwitchScope: 'overlap' (windows intersecting this one — the
// pre-2.212 behavior of the whole right-click) | 'desktop' (all windows on
// the active desktop) | 'all' (every window, cross-desktop entries labeled
// with their desktop name). Click routes through app.goToWinId (tab-chain +
// stage + desktop aware).
function switchWindowItems(app, selfId) {
  const scope = app.settings?.get('window.titlebarSwitchScope') || 'overlap';
  const wm = app.wm;
  const self = wm.windows.get(selfId);
  if (!self) return [];
  const dm = app.desktopManager;
  const activeDesk = dm?.activeDesktopId;
  const deskName = (id) => dm?.desktops?.find((d) => d.id === id)?.name || '';
  const selfRect = self.element.getBoundingClientRect();
  const items = [];
  for (const [wid, w] of wm.windows) {
    if (wid === selfId || w._isStagePlaceholder) continue;
    // tab-group GUESTS have no geometry of their own (content reparented into
    // the host element) — skip them in the geometric scope; the wider scopes
    // list them as direct jump-to-tab entries (goToWinId resolves host+tab).
    const isGuest = w._tabChain && w._tabChain.tabs[0] !== wid;
    if (scope === 'overlap') {
      if (isGuest || w._hiddenByDesktop || w._hiddenByStage || w.isMinimized) continue;
      if (!wm._rectsOverlap(selfRect, w.element.getBoundingClientRect())) continue;
    } else if (scope === 'desktop') {
      if (w._hiddenByStage) continue;
      if (activeDesk && w._desktopId && w._desktopId !== activeDesk) continue;
    }
    const otherDesk = scope === 'all' && w._desktopId && w._desktopId !== activeDesk && w._desktopId !== '__stage__';
    items.push({
      label: windowTitle(w) + (otherDesk ? `  — ${deskName(w._desktopId)}` : '') + (w.isMinimized ? ' ' + t('(minimized)') : ''),
      action: () => app.goToWinId(w.id),   // the window held, its id read at the press (r2355)
    });
  }
  if (!items.length) items.push({ caption: t('(no windows)') });
  return items;
}

/**
 * Rebuild the taskbar items from the current window state.
 * Called as app.updateTaskbar() — the App method delegates here.
 */
// Collect visible entries + per-entry star prefix (one sidebar map instead
// of an Array.find per window) — updateTaskbar's and the frame's later text paint's ONE list (B-6cf9 follow)
function _stripEntries(app) {
  const activeDesk = app.desktopManager?.activeDesktopId;
  const webuiIdToSession = new Map();
  for (const s of app.sidebar?._allSessions || []) { if (s.webuiId) webuiIdToSession.set(s.webuiId, s); }
  const entries = [];
  for (const [id, win] of app.wm.windows) {
    // Skip grouped guests — only the host appears in taskbar
    if (win._tabChain && win._tabChain.tabs[0] !== id) continue;
    // Skip windows on other desktops
    if (activeDesk && win._desktopId && win._desktopId !== activeDesk) continue;
    const term = app.sessions.get(id);
    let starPrefix = '';
    if (term?.sessionId) {
      const match = webuiIdToSession.get(term.sessionId);
      if (match && app.sidebar.isStarred(match)) starPrefix = '\u2605 ';
    }
    // Tab group host → collect its tabs so the taskbar shows a stacked entry
    let group = null;
    if (win._tabChain && win._tabChain.tabs[0] === id) {
      const chain = win._tabChain;
      const tabWins = chain.tabs.map(tid => ({ id: tid, win: app.wm.windows.get(tid) })).filter(t => t.win);
      if (tabWins.length > 1 && !win._seat) group = { chain, tabWins, active: Math.min(chain.active, tabWins.length - 1) };
    }
    entries.push({ id, win, starPrefix, group });
  }
  return entries;
}
/** the strip's two names over its entries (PURE taskbar-fit.js stripKeys) */
const _stripNames = (entries) => stripKeys(entries.map((e) => ({ id: e.id, title: e.win.title, star: e.starPrefix,
  group: e.group ? { tabs: e.group.tabWins.map((x) => ({ id: x.id, title: x.win.title })), active: e.group.active } : null })));
export function updateTaskbar(app) {
  const container = document.getElementById('taskbar-items');
  const activeDesk = app.desktopManager?.activeDesktopId;
  const entries = _stripEntries(app);

  // Structure unchanged → update state classes in place. onWindowsChanged
  // fires on EVERY focus (each mousedown); a full innerHTML rebuild + listener
  // re-wiring per click was constant churn.
  // B-6cf9 (the coordinator's r1479): the strip has TWO names (PURE taskbar-fit.js stripKeys). Its STRUCTURE (the ids in
  // order, a group's tab ids and active tab) rebuilds the tiles; its TEXT (a title, a star, a group's tab titles) is
  // painted IN PLACE by paintTaskbarText — a title used to rebuild every tile, so a press whose down and up straddled it
  // had its up on a new element and fired no click. A press across a real STRUCTURE change may still be lost (kb-features).
  const { structure: structKey, text: textKey } = _stripNames(entries);
  if (container._structKey === structKey) {
    if (container._textKey !== textKey && _textPaintNow(app)) {   // B-6cf9 follow: at most once a frame (the first change at once)
      container._textKey = textKey;
      _paintTextInPlace(app, container, entries);
    }
    for (const el of container.children) _applyTaskbarItemState(app, el);
    app._tilesSoon?.();
  } else {
    container._structKey = structKey;
    container._textKey = textKey;
    for (const id of _hoverSpent) if (!entries.some((e) => e.id === id && e.group)) _hoverSpent.delete(id); // a group gone from the taskbar ends its visit
    container.innerHTML = '';
    tilesHearNow(app, sessionForWin);
    _rebuildTaskbarItems(app, container, entries);
  }
  const winCount = [...app.wm.windows.values()].filter(w => (!activeDesk || w._desktopId === activeDesk) && !app.wm.seated(w)).length;   // row B-5418: whoever sits in a team's window is no window more
  // Compact chip: window-stack icon + bare count; the wordy label lives in the tooltip
  const countEl = document.getElementById('active-count');
  countEl.textContent = winCount;
  const chip = document.getElementById('taskbar-status');
  chip.title = `${winCount} window${winCount === 1 ? '' : 's'} — click for window list`;
  chip.onclick = (e) => { e.stopPropagation(); showWindowList(app, chip); };
  if (container._fitKey !== structKey + textKey) { container._fitKey = structKey + textKey; fitSoon(app); }   // other tiles, or another title: which window is in front changes no width
}

// ── THE STRIP AT A SMALL SCREEN (lane desktop-small — P2-2 of the small-viewport walk: past ~8 windows the tiles ran on
//    under the tray, no scrollbar, no «+N», the wheel inert). The tiles keep a readable floor (style.css .taskbar-item
//    min-width = PURE TILE_MIN_PX); the tiles the strip cuts are counted on ONE «+N» chip right after it, which lists them;
//    a vertical wheel over the strip scrolls it sideways. Re-fitted at every taskbar update, scroll and strip resize. ──
let _fitRaf = 0;
/** THE FIT IS LOOKED AT IN THE NEXT PICTURE'S OWN FRAME, once, before it is drawn: read behind the writes of a press or a switch, the tiles' widths laid the whole page out in the middle of the click (lane bl-storage) */
function fitSoon(app) { if (_fitRaf) return; if (typeof requestAnimationFrame !== 'function') { fitTaskbarStrip(app); return; } _fitRaf = requestAnimationFrame(() => { _fitRaf = 0; fitTaskbarStrip(app); }); }
function _stripTiles(strip) {
  const sr = strip.getBoundingClientRect();
  return { sr, tiles: [...strip.children].filter((el) => el.classList.contains('taskbar-item')).map((el) => { const r = el.getBoundingClientRect(); return { id: el.dataset.winId, left: r.left - sr.left, width: r.width, el }; }) };
}
export function fitTaskbarStrip(app) {
  const strip = document.getElementById('taskbar-items');
  if (!strip) return;
  let chip = document.getElementById('taskbar-overflow');
  if (!chip) {
    chip = document.createElement('button');
    chip.id = 'taskbar-overflow'; chip.type = 'button'; chip.className = 'taskbar-overflow'; chip.hidden = true;
    chip.addEventListener('click', (e) => { e.stopPropagation(); showHiddenTiles(app, chip); });
    strip.after(chip);
  }
  if (!strip._fitWired) {
    strip._fitWired = true;
    // a vertical wheel scrolls the strip sideways (PURE wheelScroll) — it has no height to scroll
    wheelWhileIn(strip, (e, take) => {
      strip._bringIn = null;   // B-b13c: the person's own scroll ends a «+N» row's bring-in (it never pulls the strip back)
      const v = wheelScroll({ scrollLeft: strip.scrollLeft, max: strip.scrollWidth - strip.clientWidth, deltaX: e.deltaX, deltaY: e.deltaY, deltaMode: e.deltaMode, width: strip.clientWidth });
      if (v.used) { strip.scrollLeft = v.left; take(); }
    });
    strip.addEventListener('pointerdown', () => { strip._bringIn = null; }, { passive: true });   // …and so does a press / a drag on it
    const again = () => fitSoon(app);
    strip.addEventListener('scroll', again, { passive: true });
    if (typeof ResizeObserver === 'function') new ResizeObserver(again).observe(strip);
  }
  const { sr, tiles } = _stripTiles(strip);
  const { hidden } = stripHidden({ tiles, width: sr.width });
  chip.hidden = hidden.length === 0;
  chip.textContent = '+' + hidden.length;
  chip._hiddenIds = hidden; chip._warmthKey = ''; // the text above wiped the warmth dot: the chip's warmth is written again
  paintOverflowChip(app, chip);
  chip.title = t('{n} more windows — click for the list', { n: hidden.length });
  chip.setAttribute('aria-label', chip.title);
  bringTileIn(strip);   // B-b13c: the refit a «+N» row's own scroll started may have moved the strip's edge
}

/** B-b13c: the tile a «+N» row raised, brought into the strip WHOLE — by whole pixels rounded outward (a scroll offset is
 *  whole, the flex:1 strip's edge is not), and again at each refit for BRING_IN_MS: the row's scroll refits the strip, the
 *  chip's new count moves the strip's edge AFTER the scroll (1024×600: tile right 761 vs strip right 760.17). «Whole» is
 *  stripHidden's own (±0.5 px — the end of the range is whole pixels, the edge is not); at most three scrolls; the person's
 *  own wheel or press ends it. */
const BRING_IN_MS = 600;
function bringTileIn(strip) {
  const want = strip._bringIn;
  if (!want) return;
  const el = performance.now() <= want.until && want.tries > 0 ? [...strip.children].find((c) => c.dataset && c.dataset.winId === want.id) : null;
  if (!el) { strip._bringIn = null; return; }
  const r = el.getBoundingClientRect(), sr = strip.getBoundingClientRect();
  if (r.left >= sr.left - 0.5 && r.right <= sr.right + 0.5) return;   // whole (stripHidden's rule) — kept for the refit the chip's words may still start
  want.tries--;
  if (r.left < sr.left) strip.scrollLeft -= Math.ceil(sr.left - r.left) + 4;
  else strip.scrollLeft += Math.ceil(r.right - sr.right) + 4;
}

/** The «+N» chip's list: the windows whose tiles the strip cuts — a row raises its window (the tile's own activation) and
 *  scrolls its tile into the strip. */
function showHiddenTiles(app, chip) {
  const strip = document.getElementById('taskbar-items');
  if (!strip) return;
  const { sr, tiles } = _stripTiles(strip);
  const ids = new Set(stripHidden({ tiles, width: sr.width }).hidden);
  const pop = createPopover(chip, 'overlap-switcher taskbar-overflow-list');
  if (pop._closedByAnchor) return; // the chip pressed while its list was open: closed
  for (const tl of tiles) {
    if (!ids.has(tl.id)) continue;
    const win = app.wm.windows.get(tl.id);
    if (!win) continue;
    const item = document.createElement('div');
    item.className = 'overlap-switcher-item' + (tl.id === app.wm.activeWindowId && !win.isMinimized ? ' active' : '');
    item.dataset.winId = tl.id;
    const icon = document.createElement('span');
    icon.appendChild(windowListMark(win, { className: 'window-backend-icon' })); // its harness's mark (lane phone-take-photo)
    icon.style.cssText = 'font-size:11px;flex-shrink:0;display:inline-flex;align-items:center';
    const label = document.createElement('span');
    label.textContent = (win.isMinimized ? '\u229E ' : '') + windowTitle(win);
    item.append(icon, label);
    item.onclick = () => {
      pop.remove();
      activateWindow(app, win.id);   // r1958: the window's id read live, off the instance (an id changed in place while the list stood open)
      // then its tile into the strip — looked up afresh (the activation may have re-drawn the strip), the nearest edge
      requestAnimationFrame(() => { strip._bringIn = { id: win.id, until: performance.now() + BRING_IN_MS, tries: 3 }; bringTileIn(strip); });
    };
    pop.appendChild(item);
  }
  // THE ONE placement (PURE menuPlace — r2 ②: this list was self-placed with no cap, so 26 windows at 951×585 left its tail
  // unreachable): in the room on the chip's open side — above it on a bottom taskbar, below on a top one, never over it —
  // a list taller than that room capped there and scrolling (createPopover's own clamp follows)
  requestAnimationFrame(() => {
    if (!pop.isConnected) return;
    const Z = uiScale(), r = chip.getBoundingClientRect(), pr = pop.getBoundingClientRect(), up = r.top > window.innerHeight / 2;
    const room = up ? r.top - 2 : window.innerHeight - r.bottom - 2;
    const at = menuPlace({ x: r.right - pr.width, y: up ? room : 0, w: pr.width, h: pr.height, vw: window.innerWidth, vh: room, up });
    if (at.maxH != null) { pop.style.maxHeight = (at.maxH / Z) + 'px'; pop.style.overflowY = 'auto'; }
    pop.style.left = (at.left / Z) + 'px';
    pop.style.top = ((up ? at.top : r.bottom + 2 + at.top) / Z) + 'px';
  });
}

// B-6cf9 (the coordinator's r1479) — THE STRIP'S ONE TEXT PAINTER: what a tile SAYS and shows — its title line (the
// star first), its second line, its tooltip (a single tile) or its accessible name (a group), its icon — and, while a
// group's chooser is open, each of its rows' titles. The builders call it once; updateTaskbar calls it again when only the
// strip's TEXT name changed, so the tile stays the element a press went down on (a rebuild between a press's down and up
// fired no click). It writes text through textContent and attributes only — a title is a peer's text, never markup; the
// one markup it sets is the product's own type icon, as the builder always did. An icon is refilled only when ITS key
// changed (a press on an icon kept still keeps its element too); → true when an icon was refilled (its warmth ring went
// with it: the caller paints it again).
// The icon key only DETECTS a change (refill when it moved); _buildStackIcon's own key (`_typeIcon || type`) decides which
// layers a group's stack draws. They need not match: a window with no type icon refills its stack once more, nothing else
// (round wc34w0kxj's should — do not «align» one to the other)
const _tileIconKey = (w) => (w?.backendIconSlot?.children.length ? 'b:' + w.backendIconSlot.children[0].outerHTML : 't:' + (w?._typeIcon || ''));
// B-6cf9 FOLLOW (the coordinator's r1649; round wc34w0kxj's should): THE STRIP'S TEXT IS PAINTED AT MOST ONCE A FRAME. The first
// change of a frame paints at once (a rename reads in place the moment it is made, and a press across it keeps its tile); a
// burst's later changes wait for the next frame, whose callback runs the TEXT-ONLY painter (_paintTextLater below — never the
// whole updateTaskbar) over what the strip says THEN, and refits the strip after it — a title that ticks many times a second no
// longer walks the strip on every call. A frame = the next animation frame, or 100 ms when the page draws none (a hidden page
// still paints, later — and the frame request that lost is cancelled: a hidden page keeps every pending one until it is shown).
let _textPaintedThisFrame = false, _textPaintDue = false;
// (its one callback is named apart: test-late-focus §4 marks by NAME every function a timer is handed — the group chooser's own
// keydown helper is a `go`, and a timer's `go` here made that key handler's focus read as late)
const _nextFrame = (fn) => { let done = false, raf = 0; const _frameDone = () => { if (done) return; done = true; clearTimeout(t); if (raf) cancelAnimationFrame(raf); fn(); }; const t = setTimeout(_frameDone, 100); raf = requestAnimationFrame(_frameDone); };
function _textPaintNow(app) {
  if (!_textPaintedThisFrame) { _textPaintedThisFrame = true; _nextFrame(() => { _textPaintedThisFrame = false; }); return true; }
  if (!_textPaintDue) { _textPaintDue = true; _nextFrame(() => { _textPaintDue = false; _paintTextLater(app); }); }
  return false;
}
// the burst's later paint, on its frame: the TEXT ONLY, painted in place when the strip's structure is still the one drawn (a
// structure change runs its own updateTaskbar, which rebuilds), then REFITS the strip (a title that changes a tile's width moves
// the «+N» chip's count and list — round wvsbmpzjq's should). It reaches no tile or group builder: the late-focus census
// (test-late-focus §4) follows every call a frame callback makes within this file, and a rebuild's builders lead to the group
// chooser's keyboard focus. What it does reach moves no focus: the group stack icon's refill (_buildStackIcon) and the fit
// (fitTaskbarStrip, a frame callback's road already)
function _paintTextLater(app) {
  const container = document.getElementById('taskbar-items');
  if (!container) return;
  const entries = _stripEntries(app);
  const { structure, text } = _stripNames(entries);
  if (container._structKey !== structure || container._textKey === text || !_textPaintNow(app)) return;
  container._textKey = text;
  _paintTextInPlace(app, container, entries);
  fitTaskbarStrip(app);   // the refit (a tile's width follows its title) — its own comment keeps the suite's mutant anchor (updateTaskbar's last line) one of a kind
}
function _paintTextInPlace(app, container, entries) {
  const byId = new Map(entries.map((e) => [e.id, e]));
  for (const el of container.children) { const e = byId.get(el.dataset.winId); if (e && paintTaskbarText(app, el, e)) paintTile(app, el); } // a refilled icon takes its warmth ring again
}
/** B-eece (主开发 r10085): a tile's second line that is a PATH (PURE taskbar-line.js pathLine) is drawn as TWO spans — its head (a
 *  machine's label, the folders before the last) and its tail (the last folder) — and style.css cuts the head first: the last folder
 *  whole while the tile has room, the «…» right before it. No width is read by script. Every string is text (textContent). A line
 *  that is no path stays the one text the line above wrote. */
function pathSpans(el, home) {
  const p = pathLine(el.textContent, { home });
  el.classList.toggle('tb-path', !!p);
  if (!p) return;
  el.replaceChildren(...[['head', p.head], ['tail', p.tail]].filter((x) => x[1]).map(([k, s]) => { const x = document.createElement('span'); x.className = `tb-path-${k}`; x.textContent = s; return x; }));
}
function paintTaskbarText(app, item, { win, starPrefix, group }) {
  const title = item.querySelector(':scope > .taskbar-text > .taskbar-title');
  const subtitle = item.querySelector(':scope > .taskbar-text > .taskbar-subtitle');
  if (!title || !subtitle) return false;
  let refilled = false;
  if (group) {
    const activeTab = group.tabWins[group.active] || group.tabWins[0];
    title.textContent = starPrefix + windowWords(activeTab.win);
    subtitle.textContent = t('{n} windows', { n: group.tabWins.length });
    item._label = [activeTab.win.title, subtitle.textContent]; tileLabel(item);
    const stack = item.querySelector(':scope > .taskbar-icon-stack');
    const key = group.active + '|' + group.tabWins.map((x) => _tileIconKey(x.win)).join('|');
    if (stack && stack._iconKey !== key) { const fresh = _buildStackIcon(app, group); fresh._iconKey = key; stack.replaceWith(fresh); refilled = true; }
    const pop = _chooserOf(group.chain.tabs[0]);
    if (pop) for (const row of pop.querySelectorAll('.overlap-switcher-item[data-win-id]')) {
      const w = app.wm.windows.get(row.dataset.winId), label = row.querySelector(':scope > .taskbar-chooser-label');
      const words = w && label ? windowTitle(w) : null;   // a LIST row: the whole title, the folder kept (test-window-types' sites)
      if (words != null && label.textContent !== words) label.textContent = words;
    }
    return refilled;
  }
  item.title = tileHover(item, win); // full title — taskbar items truncate hard; what its conversation does under it
  // Split title: first part = name, second part = path (after " — ")
  const parts = win.title.split(' \u2014 ');
  // lane ui-plain-words M2b: a title-less window is named by its kind's words; the second line is the title's tail,
  // else the kind's words when they say something the first line does not (never the raw `type`: «stage-placeholder»)
  title.textContent = starPrefix + windowWords(win);
  const kindWords = windowKindWords(win.type);
  subtitle.textContent = parts[1] || (kindWords !== windowWords(win) ? kindWords : '');
  pathSpans(subtitle, app._localHome); // B-eece: a PATH keeps its END — its head and its last folder, the layout cuts (style.css .tb-path)
  const icon = item.querySelector(':scope > .taskbar-icon');
  const key = _tileIconKey(win);
  if (icon && icon._iconKey !== key) {
    icon._iconKey = key;
    // the window's backend+mode icon if available, else its type icon (the product's own SVG)
    if (win.backendIconSlot?.children.length) {
      const clone = win.backendIconSlot.children[0].cloneNode(true);
      clone.style.width = ''; clone.style.height = '';
      icon.replaceChildren(clone);
    } else {
      icon.innerHTML = win._typeIcon || '';
    }
    refilled = true;
  }
  return refilled;
}

function _rebuildTaskbarItems(app, container, entries) {
  for (const { id, win, starPrefix, group } of entries) {
    const item = document.createElement('div'); item.className = 'taskbar-item';
    item.dataset.winId = id;
    // Tab group → render a stacked entry (Windows-style) instead of a single icon
    if (group) { _buildGroupItem(app, container, item, win, starPrefix, group); continue; }
    if (_idsOf(win, id).includes(app.wm.activeWindowId) && !win.isMinimized) item.classList.add('active');
    if (win.isMinimized) item.classList.add('minimized');
    wearSign(item, loudest(_idsOf(win, id).map((x) => windowSign(app.wm.windows.get(x))))); // THE ONE decision of what a wait shows (desktop-switch.js waitSign — the phone's doors ask it too)
    if (win.element.classList.contains('window-arrived')) item.classList.add('arrived'); // an agent placed it (window.js markArrived)
    // Icon (the window's backend+mode icon, else its type icon) and the text column (title + subtitle): drawn by THE ONE
    // painter below (B-6cf9) — the same call paints them IN PLACE when only a title or a star changes later
    const icon = document.createElement('span');
    icon.className = 'taskbar-icon';
    const textCol = document.createElement('div');
    textCol.className = 'taskbar-text';
    const title = document.createElement('div');
    title.className = 'taskbar-title';
    const subtitle = document.createElement('div');
    subtitle.className = 'taskbar-subtitle';
    textCol.append(title, subtitle);
    item.append(icon, textCol);
    paintTaskbarText(app, item, { win, starPrefix, group: null });
    paintTile(app, item); // lane cache-warmth-band: the tile's warmth ring (before the icon), from the tick's map
    paintTileNow(app, item, sessionForWin); // row B-5418: what its conversation does now, at the tile's end
    item._why = (w) => waitLines(app, w, sessionForWin); item.addEventListener('pointerenter', () => { const w = app.wm.windows.get(id); if (w) item.title = tileHover(item, w); }); // …and why it blinks, read as the pointer comes: who waits changes while the tile blinks on
    // Draggable: allow dropping onto desktop previews
    item.draggable = true;
    item.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/window-id', id);
      e.dataTransfer.effectAllowed = 'move';
    });
    item.addEventListener('dragend', () => app.desktopManager?.dragDone?.()); // its drag over — a sprung desktop list closes (lane desktop-small r3 ①)
    item.addEventListener('click', () => {
      // B-6cf9 follow (round wc34w0kxj's should): the window AT THE ACT, by its id — never the object this tile was built with
      // (a title change no longer rebuilds the tile, so a build-time object could outlive the window it named)
      const w = app.wm.windows.get(id);
      if (!w) return;
      // the focused window's tile minimizes it — unless its title bar is out of reach: then the click brings it back (lane desktop-small P2-1)
      if (!w.isMinimized && _idsOf(w, id).includes(app.wm.activeWindowId) && app.wm.isReachable?.(id) !== false) { app.wm.witnessGeometry?.(id); app.wm.minimize(id); } // the user's act: witnessed (verify r4 ③)
      else activateWindow(app, id); // restore a minimized one, else focus + raise (the grouped button's activation too)
    });
    // Right-click context menu for window recovery
    item.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      showWindowContextMenu(app, id, e.clientX, e.clientY);
    });
    container.appendChild(item);
  }
}

// Shared per-window context menu (taskbar items, group items, window-list
// rows). Opens upward only when invoked in the lower half of the screen
// (bottom taskbar); downward otherwise \u2014 a top-docked taskbar or a
// window-count chip moved into the toolbar must not push the menu off-screen.
// opts.onAction(kind) fires after any action ('move'|'minimize'|'desktop'|
// 'close') so a hosting popover can refresh itself instead of going stale.
// ── WINDOW COMMANDS + the 'window' MENU (contributions registry, Plugin Ph1).
//    The title-bar / taskbar / window-list right-click menu is the
//    registrations below, rendered by menuItems('window', ctx) in the
//    hand-built order (scripts/test-contributions.mjs diffs it against a
//    verbatim copy of the pre-registry builder over a state matrix). Window
//    verbs are `window.*` commands over ctx.id; the session block reuses the
//    `session.*` commands session-card.js registers (same semantics: restart /
//    resume / locate / properties over ctx.s) plus two window-flavoured ones
//    (rename via the sidebar, terminate WITHOUT the card's confirm — as before).
//    ctx = { app, id, win, s (the sidebar session behind a chat/terminal
//    window, else null), switchSubmenu, closeLabel, group (the menu is a WHOLE
//    tab group's — its Close ends every tab, asked first: B-a67c) }. Items carry `kind`; the
//    renderer fires onAction(kind) after each action (children inherit their
//    parent's kind — Task Groups / Move to Desktop — never the Switch-window
//    submenu, which had none).
//    Keep this block self-contained (the gate suite extracts + replays it):
//    it closes over registerCommand, registerMenuItem, t, switchWindowItems only. ──
export function registerWindowMenu() {
  const M = 'window';
  const hasSess = (c) => !!c.s;
  const live = (c) => hasSess(c) && c.s.status === 'live';
  // the regular class (lane duo-build-1, SPEC-v3 §2.4): a column is a level of the list, not a window — no window-manager
  // verbs (move, minimize, side by side, find, desktops) and no Close (leave = pick another row; end = terminate / archive)
  const wmVerbs = (c) => c.app._vc !== 'regular';
  registerCommand({ id: 'window.move', title: () => t('Move'), run: (c) => c.app.wm.startMoveMode(c.id) });
  registerCommand({ id: 'window.minimizeOrRestore', title: (c) => (c.win.isMinimized ? t('Restore') : t('Minimize')), run: (c) => { c.app.wm.witnessGeometry?.(c.id); c.win.isMinimized ? c.app.wm.restore(c.id) : c.app.wm.minimize(c.id); } }); // the user's act: witnessed (verify r4 ③)
  registerCommand({ id: 'window.renameSession', title: () => t('Rename…'), run: (c) => c.app.sidebar?.renameSession?.(c.s, c.s.name) });
  registerCommand({ id: 'window.terminateSession', title: () => t('Terminate session'), run: (c) => c.app.endConversation(c.s.webuiId, undefined, { endTree: true }) });   // B-70f9 ②: a person's end (its jobs named) · B-c134: a person's Terminate ends the background tree
  registerCommand({ id: 'window.close', title: () => t('Close'), run: (c) => (c.group ? c.app.wm.requestCloseGroup(c.id) : c.app.wm.requestClose(c.id)) }); // ctx.group = a WHOLE group's menu (the frame's, the taskbar group's): asked first (B-a67c)
  // P2-2: Close and Terminate never read alike — a running session's window Close says it keeps running and is not red
  const closeStyle = (c) => (c.closeKeeps ? '' : 'color:var(--red, #e55)');
  // Title-bar variant (2.212.0): the whole right-click used to BE the overlap
  // switcher — now it's a submenu whose scope is user-configurable.
  // lane phone-six (主开发 2026-11-17, the switcher row's yield — phone-head.js ROW_YIELD_LADDER): what a phone switcher row
  // could not draw beside the window's name (its Split door, its billing chip) is HERE, first, under the words the row showed
  registerMenuItem({ menu: M, group: 'navigation', order: 1, id: 'window/phone-row-yielded', when: (c) => !!c.rowYielded?.length, expand: (c) => c.rowYielded });
  registerMenuItem({ menu: M, group: 'navigation', order: 2, when: (c) => !!c.rowYielded?.length, separator: true });
  // 主开发 r6999 / r7003 — THE PASTE DOOR on every width: a Files window's own menu offers «Paste N items into «folder»» (the folder
  // the window shows, by its name) while the clipboard holds something — absent without (no greyed entry); the explorer's one _paste
  // A GROUP's menu (its frame, its taskbar button: ctx.group) holds the HOST tab as c.win — the folder is the tab ON SHOW's, never a
  // hidden tab's. The offer is made when the menu is drawn (its folder frozen: verify-r6 E1) and the press pastes THAT offer.
  const pasteWin = (c) => { const ch = c.group && c.win && c.win._tabChain; const w = ch && Array.isArray(ch.tabs) && ch.tabs.length >= 2 ? c.app?.wm?.windows?.get(ch.tabs[ch.active]) : c.win; return w && w.type === 'files' && w._explorer && typeof w._explorer.pasteOffer === 'function' ? w : null; };
  const PASTE_OFFERS = new WeakMap();   // ctx → { w, o }: the same ctx draws the row and runs it (contributions.js menuItems)
  const pasteOffer = (c) => { if (!PASTE_OFFERS.has(c)) { const w = pasteWin(c); PASTE_OFFERS.set(c, { w, o: w ? w._explorer.pasteOffer() : null }); } return PASTE_OFFERS.get(c).o; };   // r7421 (1): asked ONCE per drawn menu — its row, its rule and its title read that one offer
  registerCommand({ id: 'window.filesPaste', title: (c) => pasteOffer(c)?.label || t('Paste'), run: (c) => { const k = PASTE_OFFERS.get(c); return k && k.o ? k.w._explorer._paste(k.o.here, k.o.clip) : undefined; } });   // no offer drawn: nothing (never a paste nobody was offered)
  registerMenuItem({ menu: M, group: 'navigation', order: 4, id: 'window/files-paste', command: 'window.filesPaste', when: (c) => !!pasteOffer(c) });
  registerMenuItem({ menu: M, group: 'navigation', order: 5, when: (c) => !!pasteOffer(c), separator: true });
  registerMenuItem({ menu: M, group: 'navigation', order: 10, id: 'window/switch-window', when: (c) => !!c.switchSubmenu, label: () => t('Switch window'), children: (c) => switchWindowItems(c.app, c.id) });
  registerMenuItem({ menu: M, group: 'navigation', order: 20, when: (c) => !!c.switchSubmenu, separator: true });
  registerMenuItem({ menu: M, group: '1_window', order: 10, command: 'window.move', kind: 'move', when: wmVerbs, label: (c, title) => '✥ ' + title });
  registerMenuItem({ menu: M, group: '1_window', order: 20, command: 'window.minimizeOrRestore', kind: 'minimize', when: wmVerbs, label: (c, title) => (c.win.isMinimized ? '□ ' : '– ') + title });
  // Session windows: rename + Task Group binding straight from the window
  // chrome (2.212.0, user request) — same semantics as the session card menu.
  registerMenuItem({ menu: M, group: '1_window', order: 30, command: 'window.renameSession', kind: 'rename', when: hasSess });
  const activeGroups = (c) => (c.app.sidebar?._tasks || []).filter((tg) => !tg.archived);
  registerMenuItem({
    menu: M, group: '1_window', order: 40, id: 'window/task-groups', kind: 'groups', when: hasSess, label: () => t('Task Groups'),
    children: (c) => { // an empty list drops the submenu (registry rule) — the legacy `if (groups.length)`
      const sb = c.app.sidebar;
      const explicitIds = new Set((sb._getSessionTasks?.(c.s) || []).map((tg) => tg.id));
      const folderIds = new Set((sb._getSessionTaskGroups?.(c.s) || []).map((tg) => tg.id));
      return activeGroups(c).map((tg) => ({
        label: (explicitIds.has(tg.id) ? '✓ ' : folderIds.has(tg.id) ? '◇ ' : ' ') + tg.title + (!explicitIds.has(tg.id) && folderIds.has(tg.id) ? t(' (folder)') : ''),
        action: () => { explicitIds.has(tg.id) || folderIds.has(tg.id) ? sb._taskUnbind(tg.id, c.s) : sb._taskBind(tg.id, c.s); },   // row B-34bd: one that is in by a folder is taken out too
      }));
    },
  });
  // SIDE BY SIDE (split UX chunk 2, docs/design-split-ux.zh.md R1 ②/R2): the
  // verb NAMES the side — "Beside {name} (on the right)" puts THIS window on the
  // left and the named tab on the right; no pointer position ever picks it. Offered
  // only inside a ≥2-tab group (a split is a layout OF a tab chain — merge first),
  // never on a phone (one pane shown, R6). A split chain offers its two verbs
  // instead. Every entry is announced ⇒ undoable for 5 s (bindSplit's toast).
  const chainOf = (c) => (c.win && c.win._tabChain && Array.isArray(c.win._tabChain.tabs) ? c.win._tabChain : null);
  const inTabsGroup = (c) => { const ch = chainOf(c); return !!(ch && ch.layout !== 'split' && ch.tabs.length >= 2 && ch.tabs.includes(c.id) && !c.app.isMobile && !c.app.wm._seatOf?.(ch)); };
  const inSplit = (c) => { const ch = chainOf(c); return !!(ch && ch.layout === 'split' && ch.split); };
  const nameOfWin = (w) => windowWords(w);
  registerCommand({ id: 'window.unsplit', title: () => t('Unsplit'), run: (c) => c.app.wm.unbindSplit(chainOf(c)) });
  registerCommand({ id: 'window.swapSides', title: () => t('Swap left and right'), run: (c) => c.app.wm.swapSplit(chainOf(c)) });
  registerMenuItem({
    menu: M, group: '1_window', order: 50, id: 'window/side-by-side', kind: 'split', when: (c) => inTabsGroup(c) && wmVerbs(c), label: () => t('Show side by side'),
    children: (c) => chainOf(c).tabs.filter((tid) => tid !== c.id).map((tid) => c.app.wm.windows.get(tid)).filter(Boolean)
      .map((w) => ({ label: t('Beside {name} (on the right)', { name: nameOfWin(w) }), action: () => c.app.wm.bindSplit(c.win, w, { side: 'right', announce: true, focus: 'anchor' }) })), // the focus stays on the window right-clicked (split r1)
  });
  registerMenuItem({ menu: M, group: '1_window', order: 50, command: 'window.unsplit', kind: 'split', when: (c) => inSplit(c) && wmVerbs(c) });
  registerMenuItem({ menu: M, group: '1_window', order: 55, command: 'window.swapSides', kind: 'split', when: (c) => inSplit(c) && !c.app.isMobile });
  // a window that shows ONE file (every viewer kind, the hex viewer, the code editor) downloads it — the same helper as its button (lane viewer-download)
  registerCommand({ id: 'window.download', title: () => t('Download'), run: (c) => startFileDownload(c.win._fileDownload) });
  registerMenuItem({ menu: M, group: '1_window', order: 60, command: 'window.download', kind: 'download', when: (c) => !!(c.win && c.win._fileDownload) });
  // Common SESSION ops on the window chrome (owner UX 2.369.8: restart after a
  // style pick meant a sidebar hunt; the title menu is right here)
  registerMenuItem({ menu: M, group: '2_session', order: 0, when: hasSess, separator: true });
  registerMenuItem({ menu: M, group: '2_session', order: 10, id: 'window/restart-session', command: 'session.restart', kind: 'restart', when: live, label: () => '⟳ ' + t('Restart session') });
  registerMenuItem({ menu: M, group: '2_session', order: 20, command: 'window.terminateSession', kind: 'terminate', when: live, style: 'color:var(--red, #e55)' });
  registerMenuItem({ menu: M, group: '2_session', order: 10, id: 'window/resume-session', command: 'session.restart', kind: 'resume', when: (c) => hasSess(c) && c.s.status !== 'live' && !!c.s.sessionId && c.s.ownCopy !== true, label: () => t('Resume session') });
  // FORK WHERE THE PERSON LOOKS (lane think-tools-phone, 主开发 2026-11-17 — the owner: «另外右键菜单我怎么找不到fork»): the card's own
  // command, under the card's own condition — it lives on the command (src/lib/session-card.js session.fork `when`: the harness can
  // fork, never an external process), so this row adds only «a conversation's window». scripts/lib/session-menu-parity.js holds the two
  // menus to one table (scripts/test-locate-verdict.mjs).
  registerMenuItem({ menu: M, group: '2_session', order: 25, command: 'session.fork', kind: 'fork', when: hasSess });
  registerMenuItem({ menu: M, group: '2_session', order: 28, command: 'session.toggleMute', kind: 'mute', when: hasSess });
  registerMenuItem({ menu: M, group: '2_session', order: 30, command: 'session.locate', kind: 'locate', when: (c) => hasSess(c) && wmVerbs(c) });
  // AGENT BROWSER — the live view from the session's OWN window (lane I, 2026-09-25: the owner was told to open it "from
  // the menu" and looked here; only the sidebar card had it). Offered on a live local session whose conversation HAS a
  // browser — one running now (`browserInput`) or used since its start (`browserProfileActive`: null = never) — and it
  // opens the live view BOUND beside this window (open-or-focus: an existing view is bound / brought forward, never a
  // second viewer; browser-live-window.js openBrowserLiveBeside).
  const hasBrowser = (c) => live(c) && !!c.app._browserProfiles && !!c.s.webuiId && !!c.s.browserKey && !c.s.host && (c.s.browserProfileActive != null || !!c.s.browserInput);
  registerCommand({ id: 'window.browserLive', title: () => t('Agent browser — live view'), run: (c) => c.app.openBrowserLiveBeside(c.win, c.s.webuiId) });
  registerMenuItem({ menu: M, group: '2_session', order: 35, command: 'window.browserLive', kind: 'browser-live', when: hasBrowser });
  registerMenuItem({ menu: M, group: '2_session', order: 40, command: 'session.properties', kind: 'props', when: hasSess, label: () => t('Session properties…') });
  registerMenuItem({ menu: M, group: '2_session', order: 50, when: hasSess, separator: true });
  registerMenuItem({ menu: M, group: '3_close', order: 10, id: 'window/move-to-desktop', kind: 'desktop', when: wmVerbs, label: () => '➤ ' + t('Move to Desktop'), children: (c) => c.app.desktopManager?.getDesktopMenuItems(c.id) || [] });
  registerMenuItem({ menu: M, group: '3_close', order: 20, command: 'window.close', kind: 'close', when: wmVerbs, label: (c) => c.closeLabel, style: closeStyle });
}
registerWindowMenu();
// end registerWindowMenu (scripts/test-contributions.mjs extracts the block above)

/** THE WINDOW MENU'S CTX — ONE builder for the menu itself and for the question whether it holds a row (the regular
 *  class's ⋯ stands only then: windowMenuHolds). null when the window is gone. */
function windowMenuCtx(app, id, { closeLabel = null, switchSubmenu = false, group = false, rowYielded = null } = {}) {
  const win = app.wm.windows.get(id);
  if (!win) return null;
  const sess = sessionForWin(app, win);
  const closeKeeps = !closeLabel && !group && !!closeKeepsWord(sess, !!win._closeEnds?.());   // P2-2: a running session's window — its Close is not its Terminate
  closeLabel = closeLabel || '✕ ' + (closeKeeps ? t('Close window — it keeps running') : t('Close'));
  const ctx = { app, get id() { return win.id; }, win, s: sess, switchSubmenu, closeLabel, group: !!group };   // r2355: the id read off the window held (a menu left open across a re-key acts on the window)
  ctx.rowYielded = Array.isArray(rowYielded) ? rowYielded : null;   // lane phone-six: what a phone switcher row yielded (window/phone-row-yielded)
  ctx.closeKeeps = closeKeeps;   // closeStyle reads it (the line above is test-tab-close-confirm's pin)
  return ctx;
}

/** The window menu's items for window `id` as the menu would draw them now (the 'window' registry over windowMenuCtx);
 *  null when the window is gone. */
export function windowMenuRows(app, id) {
  const ctx = windowMenuCtx(app, id);
  return ctx ? contribMenuItems('window', ctx) : null;
}

/** Does window `id`'s menu hold a row — a reason for the bar's ⋯ to stand (PURE phone-head.js moreHolds: the folded ⚙'s
 *  own row is none; 主开发 2026-11-18 23:09Z: a files window's ⋯ opened an empty menu in the regular class)? */
export function windowMenuHolds(app, id) {
  return moreHolds(windowMenuRows(app, id));
}

export function showWindowContextMenu(app, id, x, y, { closeLabel = null, onAction, switchSubmenu = false, group = false, rowYielded = null } = {}) {
  // Items come from the 'window' MENU REGISTRY (registerWindowMenu above; a
  // plugin adds rows through the same call). Every kinded action — and each
  // child of a kinded submenu — reports onAction(kind) after it runs.
  const ctx = windowMenuCtx(app, id, { closeLabel, switchSubmenu, group, rowYielded });
  if (!ctx) return;
  const wrapAct = (item, kind = item.kind) => {
    const out = { ...item };
    if (kind && typeof item.action === 'function') out.action = () => { item.action(); onAction?.(kind); };
    if (Array.isArray(item.children)) out.children = item.children.map((ch) => wrapAct(ch, kind));
    return out;
  };
  const menuItems = contribMenuItems('window', ctx).map((it) => wrapAct(it));
  // opened in the lower half (a title bar near the taskbar, a tile): upward when there is room — PURE menuPlace keeps it
  // inside the viewport either way (lane desktop-small P2-3: a bottom-anchored menu used to run off the top, Move first)
  return showContextMenu(x, y, menuItems, 'taskbar-context-menu', { up: y > window.innerHeight / 2 });
}

// Group-aware item state: a tab-group item is active/waiting if ANY of its tabs
// is, minimized if the host (which all tabs share) is. Stored tab ids let the
// in-place update path (no rebuild) stay correct without re-reading the chain.
/** the windows a tile or a line of the list speaks for: a tab group's, and of a frame with a seat (tab-group.js _seatOf), which is one window here, whoever sits in it */
const _idsOf = (win, id) => (win && win._seat && win._tabChain && win._tabChain.tabs[0] === id ? win._tabChain.tabs : [id]);
function _applyTaskbarItemState(app, el) {
  const hostId = el.dataset.winId;
  const win = app.wm.windows.get(hostId);
  if (!win) return;
  const ids = el.dataset.groupTabs ? el.dataset.groupTabs.split(',') : _idsOf(win, hostId);
  el.classList.toggle('active', ids.includes(app.wm.activeWindowId) && !win.isMinimized);
  el.classList.toggle('minimized', win.isMinimized);
  wearSign(el, loudest(ids.map((tid) => windowSign(app.wm.windows.get(tid)))));
  el.classList.toggle('arrived', ids.some(tid => app.wm.windows.get(tid)?.element.classList.contains('window-arrived')));
}

function _cloneTabIcon(win) {
  if (win.backendIconSlot?.children.length) {
    const clone = win.backendIconSlot.children[0].cloneNode(true);
    clone.style.width = ''; clone.style.height = '';
    return clone;
  }
  const span = document.createElement('span');
  span.innerHTML = win._typeIcon || '';
  return span;
}

// Stacked icon: the unique tab icons (active tab frontmost) offset like a card
// stack. A single unique icon gets a faded ghost behind so it still reads as a
// stack.
function _buildStackIcon(app, group) {
  const stack = document.createElement('span');
  stack.className = 'taskbar-icon taskbar-icon-stack';
  const activeIdx = group.active;
  const order = [activeIdx, ...group.tabWins.map((_, i) => i).filter(i => i !== activeIdx)];
  const seen = new Set();
  const layers = [];
  for (const i of order) {
    const w = group.tabWins[i].win;
    const key = w.backendIconSlot?.children.length
      ? 'b:' + w.backendIconSlot.children[0].outerHTML
      : 't:' + (w._typeIcon || w.type || '');
    if (seen.has(key)) continue;
    seen.add(key);
    layers.push(w);
    if (layers.length >= 3) break;
  }
  if (layers.length === 1) layers.push(layers[0]); // ghost duplicate behind
  for (let j = layers.length - 1; j >= 0; j--) {
    const layer = document.createElement('span');
    layer.className = 'stack-layer' + (j > 0 ? ' stack-ghost' : '');
    layer.style.transform = `translate(${j * 3}px, ${j * 3}px)`;
    layer.style.zIndex = String(10 - j);
    layer.appendChild(_cloneTabIcon(layers[j]));
    stack.appendChild(layer);
  }
  return stack;   // (no number on it: at the corner of an icon everybody reads one as messages that were not read; how many windows it is stands in words on the tile's second line)
}

// THE activation a taskbar button performs (lane K): restore a minimized window
// (a tab restores its chain's host), else focus + raise it; the session inside
// takes the keyboard. A single window's click when it is not the focused one,
// and a GROUP's click when the group is behind (its active tab), both come here.
export function activateWindow(app, id) {
  const win = app.wm.windows.get(id);
  if (!win) return;
  const waits = app.wm.whoWaits?.(win)?.[0]; // a team's window that blinks opens at whoever waits in it (row B-5418), a question before a turn that is over
  app.wm.revealWindow(waits ? waits.id : id); // THE door for a named window (inc-muiq348r-jwb5): its own tab, the group restored, raised
  const session = app.sessions.get(app.wm._whoSits?.(id) ?? id); if (session) session.focus();
}

// ── THE GROUPED BUTTON (lane K, 2026-09-25 — the owner: every click on a grouped
//    button popped the chooser, "这个体验比较差"). The rules are PURE
//    (src/lib/taskbar-group.js); this reads the world for them. CLICK = activate
//    the group, or the chooser when the group is already in front; HOVER with
//    intent on a fine pointer = the same chooser, non-modal; Enter/Space = the
//    click rule, ArrowUp = the chooser. Right-click = the window menu, as before.
function _groupInFront(app, hostId) {
  const host = app.wm.windows.get(hostId);
  const chain = host?._tabChain;
  if (!host || !chain) return false;
  const activeDesk = app.desktopManager?.activeDesktopId;
  return inFrontOf({
    focusedId: app.wm.activeWindowId, hostId, tabIds: chain.tabs, minimized: !!host.isMinimized,
    sameDesktop: !host._hiddenByDesktop && !host._hiddenByStage && (!activeDesk || !host._desktopId || host._desktopId === activeDesk),
  });
}
// A drag of any kind: a held primary button, a window / tab drag, a split divider, a window resize.
function _dragInProgress(app, buttons = 0) {
  if (buttons & 1) return true;
  if (document.querySelector('.window.dragging, .tab-ghost, .split-resizing')) return true;
  for (const w of app.wm.windows.values()) if (w._resizeOp) return true;
  return false;
}
// The chooser open for this group (either mode), or null.
function _chooserOf(hostId) {
  const pop = document.querySelector('.taskbar-group-chooser');
  return pop && pop._chooser && pop._chooser.hostId === hostId ? pop : null;
}
// Another popover or menu on screen — a HOVER chooser (this group's or a
// neighbour's) is not one: it yields to the next hover. The window list, every
// context menu and every createPopover carry [data-popover]; the quota/For-you
// popups are toggled by class instead. (Every class named here is one the tree
// PRODUCES — test-taskbar-group §7's census; `.taskbar-window-list` never was.)
function _otherPopoverOpen() {
  if (document.querySelector('.usage-popup:not(.hidden)')) return true;
  for (const el of document.querySelectorAll('[data-popover]')) {
    if (el._chooser && el._chooser.mode === 'hover') continue;
    if (el.getClientRects().length) return true;
  }
  return false;
}
const _finePointer = () => !!window.matchMedia?.('(any-pointer: fine)').matches;
// THE HOVER VISIT per GROUP (host id), never per button element: a rebuild replaces the element under a resting pointer
// (no pointerleave reaches the detached one), and the rebuilt button must know the visit is already spent (hoverStep)
const _hoverSpent = new Set();
// …and a pointer MOVING anywhere but that group's button ends its visit ('away') even when no pointerleave reached the
// live element (it left while the button was being rebuilt). A RESTING pointer sends no pointermove, so a rebuild under
// it keeps the visit. ONE capture listener for the app's life, idle while no visit is spent.
let _visitWatch = false;
function _watchHoverVisits() {
  if (_visitWatch) return;
  _visitWatch = true;
  document.addEventListener('pointermove', (e) => {
    if (!_hoverSpent.size) return;
    const on = e.target?.closest?.('.taskbar-group')?.dataset.winId;
    for (const id of [..._hoverSpent]) if (id !== on && !hoverStep({ spent: true }, 'away').spent) _hoverSpent.delete(id);
  }, { capture: true, passive: true });
}

// Render a stacked tab-group taskbar item: click activates the group (the chooser
// when it is already in front), hover shows the chooser, right click acts on the
// whole group (host).
function _buildGroupItem(app, container, item, hostWin, starPrefix, group) {
  item.classList.add('taskbar-group');
  item.dataset.groupTabs = group.tabWins.map(t => t.id).join(',');
  _applyTaskbarItemState(app, item);
  const stack = document.createElement('span'); stack.className = 'taskbar-icon taskbar-icon-stack';   // filled by the painter (B-6cf9)
  item.appendChild(stack);
  const textCol = document.createElement('div'); textCol.className = 'taskbar-text';
  const title = document.createElement('div'); title.className = 'taskbar-title';
  const subtitle = document.createElement('div'); subtitle.className = 'taskbar-subtitle';
  textCol.append(title, subtitle);
  item.appendChild(textCol);
  // no native tooltip: the hover chooser lists every title (a tooltip would sit
  // over it); the keyboard / screen reader get the button's name (the painter writes it)
  item.tabIndex = 0;
  item.setAttribute('role', 'button');
  item.setAttribute('aria-haspopup', 'menu');
  item.setAttribute('aria-expanded', 'false');
  paintTaskbarText(app, item, { win: hostWin, starPrefix, group });
  paintTile(app, item); // lane cache-warmth-band: the group tile's ring = the worst live tier over its tabs
  paintTileNow(app, item, sessionForWin);

  const hostId = group.chain.tabs[0];
  // a REBUILD under an open chooser (a tab added, closed or made active re-keys the STRUCTURE; a title change no
  // longer does — B-6cf9 paints it in place)
  // hands it this button: aria-expanded, the Esc focus return and the
  // outside-mousedown exclusion follow the live button, never a detached one
  _chooserOf(hostId)?._chooser.reanchor(item);
  const liveChain = () => app.wm.windows.get(hostId)?._tabChain || null; // never the build-time object (a layout sync may swap it)
  const activeTabOf = (chain) => chain.tabs[Math.min(chain.active, chain.tabs.length - 1)] || hostId;
  // hover intent: armed by MOVEMENT over the button (a bare pointerenter is also Chrome re-targeting a RESTING pointer —
  // this button rebuilt under it, its hover recompute after a layout change), once per visit; cancelled by leaving,
  // pressing, dragging; re-judged when it fires (a drag or a menu may have begun). The visit is the GROUP's (hoverStep)
  let timer = null, armed = false, enteredAt = 0, lastButtons = 0, fine = false;
  const cancelIntent = () => { armed = false; if (timer) { clearTimeout(timer); timer = null; } };
  const hoverNow = (intentMs) => hoverVerdict({ pointerFine: fine, touch: !!app.isTouch, dragging: _dragInProgress(app, lastButtons), popoverOpen: _otherPopoverOpen(), intentMs });
  const fire = () => {
    timer = null;
    if (!armed || !item.isConnected) return;
    const elapsed = performance.now() - enteredAt;
    const v = hoverNow(elapsed);
    if (v === 'wait') { timer = setTimeout(fire, Math.max(1, GROUP_HOVER_INTENT_MS - elapsed)); return; }
    armed = false;
    const chain = liveChain();
    if (v === 'open' && chain) showTabGroupList(app, item, chain, { hover: true });
  };
  _watchHoverVisits();
  const step = (ev) => {
    const r = hoverStep({ spent: _hoverSpent.has(hostId) }, ev);
    if (r.spent) _hoverSpent.add(hostId); else _hoverSpent.delete(hostId);
    if (r.act === 'cancel') cancelIntent();
    return r.act;
  };
  const armFrom = (e) => {
    cancelIntent();
    fine = (e.pointerType === 'mouse' || e.pointerType === 'pen') && _finePointer(); // a mouse or a pen hovers; a touch never arms
    if (hoverNow(0) !== 'wait') return;
    armed = true; enteredAt = performance.now();
    timer = setTimeout(fire, GROUP_HOVER_INTENT_MS);
  };
  // enter AND move ask hoverStep (the ONE rule): an enter never arms — the visit's first MOVEMENT does, once
  item.addEventListener('pointerenter', (e) => {
    lastButtons = e.buttons;
    _chooserOf(hostId)?._chooser.keep(); // back onto the button from its own chooser
    if (step('enter') === 'arm' && !_chooserOf(hostId)) armFrom(e);
  });
  item.addEventListener('pointermove', (e) => {
    lastButtons = e.buttons;
    if (step('move') === 'arm' && !_chooserOf(hostId)) armFrom(e); // a chooser already open spends the visit without arming
  });
  item.addEventListener('pointerleave', () => { step('leave'); _chooserOf(hostId)?._chooser.leave(); });
  item.addEventListener('pointerdown', () => step('press')); // a press is not a hover — and the visit stays spent until the pointer leaves, through a rebuild

  item.draggable = true;
  item.addEventListener('dragstart', (e) => {
    step('press');
    const open = _chooserOf(hostId); if (open && open._chooser.mode === 'hover') open.remove();
    e.dataTransfer.setData('text/window-id', hostId);
    e.dataTransfer.effectAllowed = 'move';
  });
  item.addEventListener('dragend', () => app.desktopManager?.dragDone?.()); // its drag over — a sprung desktop list closes (lane desktop-small r3 ①)
  const act = (verdict, { keyboard = false } = {}) => {
    const chain = liveChain();
    if (!chain) return;
    if (verdict === 'activate') { _chooserOf(hostId)?.remove(); activateWindow(app, activeTabOf(chain)); }
    else if (verdict === 'chooser') showTabGroupList(app, item, chain, { keyboard });
  };
  item.addEventListener('click', (e) => {
    cancelIntent();
    // `dragging` from THIS event only (a primary button still held): a leaked drag class must never eat a click
    act(groupClickVerdict({ inFront: _groupInFront(app, hostId), pointerType: e.pointerType || '', dragging: !!(e.buttons & 1), popoverOpen: !!_chooserOf(hostId) }));
  });
  item.addEventListener('keydown', (e) => {
    if (e.target !== item || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
    const v = groupKeyVerdict({ key: e.key, inFront: _groupInFront(app, hostId) });
    if (!v) return;
    e.preventDefault();
    cancelIntent();
    act(v, { keyboard: true });
  });
  item.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    step('press');
    _chooserOf(hostId)?.remove();
    showWindowContextMenu(app, hostId, e.clientX, e.clientY, { closeLabel: '\u2715 ' + t('Close group'), group: true }); // its Close ends every tab, asked first (B-a67c)
  });
  container.appendChild(item);
}

// THE CHOOSER: the tabs of a group, anchored above its taskbar button; a row
// activates THAT tab (focus + raise + switch the chain's active tab).
// opts.hover = opened by hover intent — non-modal (no focus moves), closes
// GROUP_HOVER_LEAVE_MS after the pointer leaves the button + chooser; a click or
// a key on the button PINS it (then it closes on a row, Esc or a click elsewhere).
// opts.keyboard = the focus goes to the active row (Arrow keys / Home / End /
// Enter / Space / Esc inside). Esc closes it in every mode.
export function showTabGroupList(app, anchor, chain, { hover = false, keyboard = false } = {}) {
  const hostId = chain.tabs[0];
  const existing = _chooserOf(hostId);
  if (existing && existing._chooser.anchor === anchor) { // already open for this button: never re-created (no flicker)
    if (!hover) existing._chooser.pin({ keyboard });
    return existing;
  }
  const pop = createPopover(anchor, 'overlap-switcher taskbar-group-chooser');
  pop.setAttribute('role', 'menu');
  pop.setAttribute('aria-label', t('Windows in this group'));
  const rows = [];
  const focusRow = () => requestAnimationFrame(() => { // after createPopover's reveal frame (a hidden subtree takes no focus)
    if (pop.isConnected) (rows.find((r) => r.classList.contains('active')) || rows[0])?.focus();
  });
  let leaveTimer = null;
  const state = pop._chooser = {
    hostId, anchor, mode: hover ? 'hover' : 'click',
    keep() { if (leaveTimer) { clearTimeout(leaveTimer); leaveTimer = null; } },
    leave() {
      if (state.mode !== 'hover') return;
      state.keep();
      leaveTimer = setTimeout(() => { leaveTimer = null; if (state.mode === 'hover') pop.remove(); }, GROUP_HOVER_LEAVE_MS);
    },
    pin({ keyboard: kb = false } = {}) { state.keep(); state.mode = 'click'; pop.dataset.mode = 'click'; if (kb) focusRow(); },
    reanchor(el) { state.anchor = el; el.setAttribute?.('aria-expanded', 'true'); pop._closeExclude?.push(el); },
    // after a row's window menu acted: re-list from the LIVE chain (a tab
    // closed, renamed, split), or close when the group is gone from here
    relist() {
      const live = app.wm.windows.get(state.hostId)?._tabChain, el = state.anchor;   // the host's id as it stands NOW (r2250: followIdChange moves it; the one captured at open named no window after a re-key)
      pop.remove();
      if (live && live.tabs[0] === state.hostId && live.tabs.length > 1 && el.isConnected) showTabGroupList(app, el, live);
    },
  };
  pop.dataset.mode = state.mode;
  // the rows follow the group's STRIP (visualTabOrder — split tabs v2: a split's left half, then its right; a
  // reordered strip its own order), never the chain's internal array; the active row is marked by window id
  const activeId = chain.tabs[Math.min(chain.active, chain.tabs.length - 1)];
  for (const tid of visualTabOrder(chain)) {
    const win = app.wm.windows.get(tid);
    if (!win) continue;
    const item = document.createElement('div');
    item.className = 'overlap-switcher-item';
    item.setAttribute('role', 'menuitem');
    item.tabIndex = -1;
    item.dataset.winId = tid;
    if (tid === activeId) { item.classList.add('active'); item.setAttribute('aria-current', 'true'); }
    // carry the waiting blink into the list — the stacked icon only says "one
    // of these is waiting"; the row says WHICH
    wearSign(item, windowSign(win));
    const icon = document.createElement('span');
    icon.style.cssText = 'flex-shrink:0;display:inline-flex;align-items:center';
    icon.appendChild(_cloneTabIcon(win));
    const label = document.createElement('span');
    label.className = 'taskbar-chooser-label';   // B-6cf9: the strip's painter writes a tab's new title here while the list is open
    label.textContent = windowTitle(win);
    item.append(icon, label);
    paintTile(app, item); // lane cache-warmth-band: the row's own ring (its tab's conversation)
    paintTileNow(app, item, sessionForWin); // …and what it does now
    item.onclick = () => {
      app.wm.revealWindow(win.id); // the row names THIS tab — the host's own row included; its id read live (r1958: an id changed in place)
      const session = app.sessions.get(win.id);
      if (session) session.focus();
      pop.remove();
    };
    // right-click = THAT tab's window menu, as a window-list row does; the
    // chooser stays beneath it PINNED (the pointer leaves it for the menu) and
    // re-lists after the action — a Move takes the whole screen: it closes
    item.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      state.pin();
      showWindowContextMenu(app, win.id, e.clientX, e.clientY, {
        onAction: (kind) => { if (pop.isConnected) (kind === 'move' ? pop.remove() : state.relist()); },
      });
    });
    rows.push(item);
    pop.appendChild(item);
  }
  pop.addEventListener('pointerenter', () => state.keep());
  pop.addEventListener('pointerleave', () => state.leave());
  pop.addEventListener('keydown', (e) => {
    const i = rows.indexOf(document.activeElement);
    const go = (j) => { e.preventDefault(); rows[(j + rows.length) % rows.length]?.focus(); };
    if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i < 0 ? rows.length - 1 : i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(rows.length - 1);
    else if ((e.key === 'Enter' || e.key === ' ') && i >= 0) { e.preventDefault(); rows[i].click(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); pop.remove(); state.anchor.focus?.(); } // the LIVE button (a rebuild re-anchors)
  });
  // Esc closes it wherever the keyboard is — also inside a terminal, where the
  // global Esc handler stands aside; never swallowed (the terminal still gets it)
  const ctl = new AbortController();
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.isComposing && !pop.contains(e.target)) pop.remove(); }, { capture: true, signal: ctl.signal });
  // ONE cleanup whichever path removed it (a row, Esc, a click elsewhere, the
  // leave timer, createPopover's dedup, an activation): EVERY listener the
  // chooser caused goes with it — its own Esc listener and createPopover's
  // outside-click close (`_closeCtl`: a hover chooser opens and closes with no
  // click at all, so nothing else would ever remove that one — lane K verify r1
  // measured 3 → 33 document mousedown listeners over 30 hovers, each holding
  // its detached chooser)
  anchor.setAttribute?.('aria-expanded', 'true');
  const mo = new MutationObserver(() => {
    if (pop.isConnected) return;
    mo.disconnect(); ctl.abort(); pop._closeCtl?.abort(); state.keep();
    // the LIVE button (a rebuild re-anchors); a re-list already opened the next
    // chooser on the same button: it stays expanded
    if (_chooserOf(state.hostId)?._chooser.anchor !== state.anchor) state.anchor.setAttribute?.('aria-expanded', 'false');   // its host as it stands now (r2250)
  });
  mo.observe(pop.parentNode, { childList: true });
  requestAnimationFrame(() => {
    if (!pop.isConnected) return;
    // viewport px in, layout px out (a fixed body child under the UI-scale zoom)
    const Z = uiScale();
    const rect = state.anchor.getBoundingClientRect(), pr = pop.getBoundingClientRect();
    pop.style.left = (Math.max(4, Math.min(rect.left, window.innerWidth - pr.width - 4)) / Z) + 'px';
    // Prefer above (bottom taskbar); flip below when the anchor is near the
    // top edge (top-docked taskbar)
    const above = rect.top - pr.height - 4;
    pop.style.top = ((above >= 4 ? above : rect.bottom + 4) / Z) + 'px';
    if (keyboard) focusRow();
  });
  return pop;
}

/** The «By time left» head row of a warmth list (lane cache-warmth-band): its words, ONE toggle (aria-pressed). */
function warmthHead(words, rerender) {
  const head = document.createElement('div'); head.className = 'wl-head';
  const name = document.createElement('span'); name.className = 'wl-head-name'; name.textContent = words;
  const sort = document.createElement('button'); sort.type = 'button'; sort.className = 'wl-sort';
  sort.textContent = t('By time left'); sort.setAttribute('aria-pressed', byTimeLeftOn ? 'true' : 'false');
  sort.onclick = (e) => { e.stopPropagation(); byTimeLeftOn = !byTimeLeftOn; rerender(); };
  head.append(name, sort);
  return head;
}

/** THE WARMTH SUMMARY'S LIST (lane cache-warmth-band, q-059 r1b — the chip beside For-you): every conversation with a
 *  known warmth on every desktop, by time left (expired last; unknown not listed) or, unpressed, by desktop; a row is the
 *  window list's own jump (goOtherDesk: a built window through THE door, a held one after the switch). The order is fixed
 *  at open and at a press — the tick patches each row's band and words in place, nothing moves under the pointer. */
function renderEveryDesktop(app, pop, place) {
  const dm = app.desktopManager, rows = warmthRows(app);
  // a built row's WINDOW, held from the open: the row's stamp and its tap read that window's id live (r2250 — an id changed in place
  // while the list stood open; a press on the head draws the rows again from this list)
  const winOf = new Map(rows.filter((r) => r.built).map((r) => [r, app.wm.windows.get(r.id)]));
  const idOf = (r) => winOf.get(r)?.id || r.id;
  const deskName = (id) => (dm?.desktops || []).find((d) => d.id === id)?.name || '';
  const render = () => {
    pop.innerHTML = '';
    pop.appendChild(warmthHead(t('Every desktop') + ' \u00B7 ' + rows.length, render));
    const items = rows.map((r) => {
      const item = document.createElement('div');
      item.className = 'overlap-switcher-item';
      item.dataset.winId = idOf(r); item.dataset.desktopId = r.deskId || '';
      const icon = document.createElement('span');
      icon.appendChild(windowListMark(r.mark, { className: 'window-backend-icon' })); // its harness's mark (lane phone-take-photo)
      icon.style.cssText = 'font-size:11px;flex-shrink:0;display:inline-flex;align-items:center';
      const label = document.createElement('span'); label.className = 'wl-name'; label.textContent = r.title;
      const dk = document.createElement('span'); dk.className = 'dk'; dk.textContent = deskName(r.deskId);
      item.append(icon, label, dk);
      paintListRow(app, item, { key: r.key }, label);
      item.onclick = () => { pop.remove(); goOtherDesk(app, { id: idOf(r), deskId: r.deskId, built: r.built }); };
      return item;
    });
    const deskAt = (id) => { const i = (dm?.desktops || []).findIndex((d) => d.id === id); return i < 0 ? Infinity : i; };
    const order = byTimeLeftOn ? byRowTimeLeft(app) : (a, b) => deskAt(a.dataset.desktopId) - deskAt(b.dataset.desktopId);
    for (const item of items.sort(order)) pop.appendChild(item);
    place();
  };
  render();
}

/**
 * Show a popover listing all open windows (triggered by "x active" click). `opts.all` (lane cache-warmth-band): the
 * warmth summary's list — every conversation on every desktop.
 */
export function showWindowList(app, anchor, opts = {}) {
  if (!opts.all && !app.wm.windows.size && !otherDeskRows(app).length) return;
  const pop = createPopover(anchor, 'overlap-switcher');
  if (opts.all && pop._closedByAnchor) return; // the chip pressed while its list was open: closed
  if (opts.all) pop.classList.add('warmth-list');

  const place = () => requestAnimationFrame(() => {
    if (!pop.isConnected) return;
    const rect = anchor.getBoundingClientRect();
    pop.style.left = Math.max(4, Math.min(rect.right - pop.offsetWidth, innerWidth - pop.offsetWidth - 4)) + 'px';
    // Prefer opening above the anchor (bottom taskbar); flip below when
    // there's no room -- e.g. the chip was moved into the top toolbar
    const above = rect.top - pop.offsetHeight - 4;
    pop.style.top = (above >= 4 ? above : rect.bottom + 4) + 'px';
  });

  if (opts.all) { renderEveryDesktop(app, pop, place); return; }

  const render = () => {
    pop.innerHTML = '';
    const activeDesk = app.desktopManager?.activeDesktopId;
    const warm = warmthDrawn(app); // lane cache-warmth-band: off ⇒ the list is exactly as before (no head, no band, no id)
    if (warm) pop.appendChild(warmthHead('', render)); // the toggle alone (the list is the active desktop's, as before)
    const rows = [];
    let count = 0;
    for (const [id, win] of app.wm.windows) {
      // Skip grouped guests -- only the host appears in the list
      if (win._tabChain && win._tabChain.tabs[0] !== id) continue;
      if (activeDesk && win._desktopId && win._desktopId !== activeDesk) continue;
      count++;
      const item = document.createElement('div');
      item.className = 'overlap-switcher-item';
      if (_idsOf(win, id).includes(app.wm.activeWindowId) && !win.isMinimized) item.classList.add('active');
      // waiting blink — for a tab-group host, aggregate over ALL its tabs
      // (guests are skipped from this list, so the host row speaks for them)
      const tabIds = win._tabChain ? win._tabChain.tabs : [id];
      wearSign(item, loudest(tabIds.map((tid) => windowSign(app.wm.windows.get(tid)))));

      const icon = document.createElement('span');
      icon.appendChild(windowListMark(win, { className: 'window-backend-icon' })); // its harness's mark (lane phone-take-photo)
      icon.style.cssText = 'font-size:11px;flex-shrink:0;display:inline-flex;align-items:center';
      if (win.isMinimized) icon.style.opacity = '0.4';
      const label = document.createElement('span');
      label.textContent = (win.isMinimized ? '\u229E ' : '') + windowTitle(win);
      item.append(icon, label);
      if (warm) { item.dataset.winId = id; paintListRow(app, item, { ids: tabIds }, label); rows.push(item); } // a host row: its tabs' worst
      item.onclick = () => {
        app.wm.revealWindow(win.id); // the row is labelled with the HOST's title — show the host's tab, never the guest under its name (its id read live: r1958)
        const session = app.sessions.get(win.id);
        if (session) session.focus();
        pop.remove();
      };
      // Right-click: same per-window menu as the taskbar item. The list stays
      // open under the menu (attachPopoverClose ignores clicks inside other
      // popovers) and refreshes in place after the action -- except Move,
      // which takes over the whole screen, so the list gets out of the way.
      item.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        // its id read live, as the row's tap (r2250: the id captured in the loop opened no menu after a re-key, and said nothing)
        showWindowContextMenu(app, win.id, e.clientX, e.clientY, { onAction: (kind) => { if (!pop.isConnected) return; if (kind === 'move') pop.remove(); else render(); } });
      });
      pop.appendChild(item);
    }
    if (warm && byTimeLeftOn) for (const item of rows.sort(byRowTimeLeft(app))) pop.appendChild(item); // «By time left»: ascending, expired then unknown last
    // lane desktop-switch-phone: the OTHER desktops' windows, folded under the active desktop's (its filter above stays the
    // default view) — a window on another desktop is one press away: the switch, then the raise
    const others = otherDeskRows(app);
    if (others.length) {
      const head = document.createElement('div');
      head.className = 'overlap-switcher-item overlap-switcher-group' + (otherDesksOpen ? ' open' : '');
      head.setAttribute('role', 'button'); head.setAttribute('aria-expanded', otherDesksOpen ? 'true' : 'false');
      head.innerHTML = `<span class="osg-chev">${otherDesksOpen ? '\u25BE' : '\u25B8'}</span>`;
      head.append(document.createTextNode(t('Other desktops ({n})', { n: others.length })));
      head.onclick = (e) => { e.stopPropagation(); otherDesksOpen = !otherDesksOpen; render(); };
      pop.appendChild(head);
      if (otherDesksOpen) for (const r of others) {
        const item = document.createElement('div');
        item.className = 'overlap-switcher-item overlap-switcher-other';
        item.dataset.winId = r.id; item.dataset.desktopId = r.deskId;
        const label = document.createElement('span');
        label.textContent = r.title + ' \u00B7 ' + r.deskName;
        item.append(label);
        if (warm) paintListRow(app, item, { ids: tileIds(app, r.id) }, label); // a group's host row: its tabs' worst (built or held — r2 H2)
        const w = r.built ? app.wm.windows.get(r.id) : null;   // a built row's WINDOW: its tap reads the id live (r2250 — the rule re-stamps this row)
        item.onclick = () => { pop.remove(); goOtherDesk(app, w ? { ...r, id: w.id } : r); };
        pop.appendChild(item);
      }
    }
    if (!count && !others.length) { pop.remove(); return; }
    place();
  };
  render();
}
