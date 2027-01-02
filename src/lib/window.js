import { attachPopoverClose, escHtml, showToast, uiScale } from './utils.js';
import { dragEndVerdict, releaseBox, resizeRelease, insideBox, releasePoint, reachable as reachableBox, RELEASE_KEEP } from './drag-end.js'; // lane desktop-small P2-1: the release keeps a title bar reachable, the named window comes back
import { captureOn, setDragShield, attachDragFeed, underPointer } from './drag-feed.js'; // ONE feed for every drag door (verify r1)
import { minOf, clampToMin, raiseToMin, keepInside, zoneBox, wholePx, frameBox } from './window-min-size.js';
import { cascadeBox } from './window-min-size.js'; // lane desktop-small: a new window never buries a title bar on show
/** A title bar narrower than this sets the word of the windows it covers aside (lane desktop-small P2-6 — _observeTitleWidth). */
const NARROW_TITLE_PX = 440;
import { fixedWindowPlacement } from './desktop-app-placement.js'; // lane app-window-fit-topleft (B-1f0b): where a window whose app fixed its size stands (PURE)
import { track } from './telemetry-client.js';
import { layIn, isFrame, fillFrame } from './window-frame.js'; // row B-b8f0: a window is born in its place; a frame that stands takes its content
import { bornByItself, becomesPersons, shownByPress, heightBack } from './late-focus.js'; // row B-0577: a window nobody opened asks the hub by itself until the person acts in it, or a press shows it
import { t } from './i18n.js';
import { saysMark } from './terminal-says-view.js'; // row B-1c52: a terminal's own word in its title bar
import { windowMark, wearSign } from './mute-marks.js'; // 主开发 r19459: the struck bell and the still point before the title
import { windowSign, loudest } from '../desktop-switch.js';
import { showWindowContextMenu, sessionForWin, closeKeepsWord, sayClosedKeepsRunning } from './taskbar.js';
import { installTabGroupMixin } from './tab-group.js';
import { windowTypeIcon, windowWords, windowTitle } from './window-types.js';
import { createAgentKindIcon, getAgentKindMeta, windowListMark, followListMarks } from './agent-meta.js';
import { HIDE_REASONS, hiddenReasons, windowMarks, revealDesktop } from './view-visibility.js';
import { placementNote, billingAuthKey } from './pool-priority-model.js'; // 2026-09-28: which rule placed a pooled conversation, in words (PURE); 2026-09-30 THE ONE billing re-render key
import { chipMode, chipWords, titleMinText, CHIP_MODES } from './title-chips.js'; // THE TITLE WINS (lane G): the billing chip's form per title bar / tab
import { stageRefusalWords, stageWindowKind } from './stage-rules.js'; // inc-muly2izg-cks3: the Stage's move refusal in words (PURE)
import { STAGE_ID } from './stage-manager.js';
import { displayedPanes, revealTab, pressTab } from './chain-layout.js'; // agent browser P7 (§4.6): a split's displayed panes on a narrow layout // PURE: which hiders hold a window's content off-screen (inc-mu6bfv1t-4drq)
import { VC_PHONE_MEDIA } from '../viewport-class.js'; // lane duo-build-1: the phone paths' ONE media list (compact ∪ regular)
import { headName } from '../phone-head.js'; // lane phone-six r2: a phone head's name (a path → its last segment)
import { badgeTail } from './account-tails.js'; // B-ba7d: the badge carries no key tail — the person's read does (by account id)

/** Show one of the billing chip's three forms (lane G): a class per form + data-mode. */
function setChipMode(chip, mode) {
  for (const m of CHIP_MODES) chip.classList.toggle('wab-' + m, m === mode);
  chip.dataset.mode = mode;
}

// The drag shield (`body.wm-dragging`), the pointer capture at a door and THE feed live in src/lib/drag-feed.js — one
// implementation for the title bar, the resize handle, the tab tear-off and the icon drag (verify r1).

class WindowManager {
  constructor(workspace) {
    this.workspace = workspace;
    // The workspace is a LAYOUT container, never a scroller — but an
    // overflow:hidden element is still PROGRAMMATICALLY scrollable, and the
    // browser's focus-scrolling scrolls it whenever focus lands inside a
    // window that extends past the workspace bottom (freeform windows may).
    // There is no scrollbar to undo it, so the whole workspace appeared
    // permanently shifted (tracer-diagnosed real report: scrollTop stuck at
    // 239, every window "pushed" by exactly that amount, correlated with
    // bottom-edge right-clicks). CSS overflow:clip forbids it; this listener
    // is the belt for engines/paths that scroll anyway.
    workspace.addEventListener('scroll', () => {
      if (workspace.scrollTop !== 0) workspace.scrollTop = 0;
      if (workspace.scrollLeft !== 0) workspace.scrollLeft = 0;
    }, { passive: true });
    this.windows = new Map(); this.zIndex = 100; this.activeWindowId = null;
    // Window z-indexes grow on every focus AND persist across reloads — left
    // unchecked they eventually pass the fixed chrome layers (snap indicator
    // 9990, theme editor 9999). Renumber preserving stacking order.
    this._normalizeZIndices = () => {
      const ordered = [...this.windows.values()].sort((a, b) => (parseInt(a.element.style.zIndex) || 0) - (parseInt(b.element.style.zIndex) || 0));
      let z = 100;
      for (const w of ordered) w.element.style.zIndex = z++;
      this.zIndex = z;
    };
    this.snapIndicator = document.getElementById('snap-indicator');
    this.gridOverlay = document.getElementById('grid-overlay');
    this.onWindowsChanged = null; this.windowCounter = 0;
    this.grid = null; // { rows, cols }
    this._overlapDebounceTimer = null;
    this._settings = null; // set by App after construction
    this._reflowScheduled = false;

    // Reflow grid-tracked windows when workspace resizes (sidebar toggle, browser resize)
    this._resizeObserver = new ResizeObserver(() => this._scheduleReflowWindows());
    this._resizeObserver.observe(workspace);

    // Install tab grouping methods (from tab-group.js mixin)
    installTabGroupMixin(this);
  }

  // Mobile: the sidebar is a full-screen overlay, so creating/focusing a
  // window with it open looks like a no-op (window lands BEHIND it — real
  // report: card menu → Properties "did nothing"). Any window navigation
  // yields the sidebar. Guard: layout restore / remote layout-sync apply
  // (layoutManager._restoring covers both) must not yank a sidebar the user
  // is browsing. Deliberately NOT guarded on desktopManager._restoring — it
  // stays true for 1s past switchTo's resolve, which would make cross-desktop
  // goToWindow (the sidebar's own 前往窗口) leave the sidebar open; on mobile
  // no other switchTo path can run while the sidebar is open.
  // lane phone-first-screen: the phone's ATTENTION PAGE (app.phoneHome, src/lib/user-todos-panel.js) yields here too —
  // it covers the window area the way the sidebar covers the screen. Its guard is NARROWER: only a remote apply in
  // progress (layoutManager._applying) keeps it up. It is shown only after the boot restore has resolved (app.ready), so
  // the boot's 5 s autosave tail (`_restoring` still true) is no restore — measured: "+" → Files in those seconds opened
  // the explorer BEHIND the page (test-mobile-gaps #6's long-press landed on the page).
  _mobileYieldSidebar() {
    const app = this.app;
    if (!app?.isMobile) return;
    if (app.phoneHome?.shown?.() && !app.layoutManager?._applying) app.phoneHome.hide();
    if (!app.sidebar?.isOpen) return;
    if (app.layoutManager?._restoring) return;
    app.sidebar.toggle(false);
  }

  createWindow({ title, type, x, y, width, height, syncId, openSpec, titleMeta, intoChain, quiet: asked = false, byItself = asked }) {   // `byItself` (row B-0577): nobody asked for this window — a quiet one, unless a person's one press opens many (Resume all)
    // A WINDOW IS BORN IN ITS PLACE (row B-b8f0): the record is asked for the id this one is given. A frame that stands under it takes the
    // content; a place that is said goes in as it is made, and such a window takes no front (layout.js layRow says once which one has it);
    // one whose frame the person closed while its opener was still asking is not made again
    const lm = this._app?.layoutManager, stands = syncId ? this.windows.get(syncId) : null, place = syncId ? lm?.placeOf?.(syncId) || null : null;
    if (isFrame(stands)) return fillFrame(this, stands, { title, type, openSpec, titleMeta });
    const unwanted = !!syncId && !place && !!lm?.frameGone?.(syncId), still = asked || !!place || unwanted;
    if (!still) this._mobileYieldSidebar(); // a QUIET open (below) changes nothing the user is looking at — the sidebar too
    const id = syncId || ('win-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6));
    if (type !== 'form') this.windowCounter++; // lane dialog-yield: a FORM (a dialog's small window, this client's own) never moves where the next window opens (nor does one the page takes back: stepBack)
    width = width || 700; height = height || 500;
    if (x === undefined) ({ left: x, top: y, width, height } = place?.gridBounds ? { left: 0, top: 0, width, height } : this._defaultPlacement(width, height));   // (a place that is said is laid below: no other window is measured for it)
    // BORN IN A CHAIN (agent browser P7, §4.6): `intoChain: { hostId, split, side, quiet }`
    // — the window is never painted standalone (no visible jump, no
    // created-then-merged autosave churn); it joins the host's chain below.
    const from = intoChain && intoChain.hostId && intoChain.hostId !== id ? (this.windows.get(intoChain.hostId) || null) : null;
    const born = from && !intoChain.seat && (from._seat || this.seated(from)) ? null : from;   // (what is opened from a window that sits in a frame's seat stands by itself: ./tab-group.js _seatOf)

    const el = document.createElement('div');
    el.className = 'window';
    el.style.cssText = `left:${x}px;top:${y}px;width:${width}px;height:${height}px;z-index:${this.zIndex++}${born || unwanted ? ';display:none' : ''}`;

    const titleBar = document.createElement('div'); titleBar.className = 'window-titlebar';
    const iconWrap = document.createElement('div'); iconWrap.className = 'window-icon-stack';
    const backendIconSlot = document.createElement('span'); backendIconSlot.className = 'window-backend-slot';
    const agentKindSlot = document.createElement('span'); agentKindSlot.className = 'window-agent-kind-slot';
    const iconSpan = document.createElement('span'); iconSpan.className = 'window-type-icon'; iconSpan.innerHTML = windowTypeIcon(type);
    iconWrap.append(backendIconSlot, agentKindSlot, iconSpan);
    const titleSpan = document.createElement('span'); titleSpan.className = 'window-title'; titleSpan.textContent = title;
    titleSpan.dataset.name = headName(title); // the regular class's head shows the name alone (style.css) — a path's last segment (lane phone-six r2)
    const controls = document.createElement('div'); controls.className = 'window-controls';
    // the four titlebar tooltips are human-visible chrome (a3 i18n: they were the last untranslated words on every window)
    controls.innerHTML = `<button class="win-btn win-overlap-btn" title="${escHtml(t('Show overlapping windows'))}" hidden></button><button class="win-btn win-minimize" title="${escHtml(t('Minimize'))}">─</button><button class="win-btn win-maximize" title="${escHtml(t('Maximize'))}">□</button><button class="win-btn win-close" title="${escHtml(t('Close'))}">✕</button>`;
    titleBar.append(iconWrap, titleSpan, controls);

    const content = document.createElement('div'); content.className = 'window-content';
    // the 8 resize handles are paint-only (design-accessibility-tree §3 row 2): empty divs, aria-hidden so none is a node
    for (const dir of ['n','s','e','w','ne','nw','se','sw']) {
      const h = document.createElement('div'); h.className = `resize-handle resize-${dir}`; h.dataset.dir = dir; h.setAttribute('aria-hidden', 'true'); el.appendChild(h);
    }
    el.append(titleBar, content); this.workspace.appendChild(el);

    const winInfo = { id, element: el, titleBar, titleSpan, iconSpan, iconWrap, backendIconSlot, agentKindSlot, content, title, type,
      isMaximized: false, isMinimized: false, prevBounds: null, onResize: null, onClose: null, exited: false, minWidth: null, minHeight: null, paneMinWidth: null,
      _typeIcon: windowTypeIcon(type), _tabChain: null, titleMeta: { ...(titleMeta || {}) }, _bornAt: Date.now(), // _bornAt: a record received before this instant cannot know the window (layout.js's apply)
      // All document-level listeners for this window register with this signal
      // and are removed together on close (they used to leak per window).
      _listenerCtl: new AbortController() };
    bornByItself(this.app, winInfo, byItself);
    this.windows.set(id, winInfo);
    if (place) { winInfo._front = () => this.activeWindowId === winInfo.id; layIn(this, winInfo, place); }   // `_front`: a window laid by a record takes the keys only in front (late-focus.js)
    this._applyTitleMeta(winInfo);
    this._setupDrag(winInfo); this._setupResize(winInfo); this._setupIconDrag(winInfo);
    this._observeTitleWidth(winInfo); // lane desktop-small P2-6: a narrow title bar sets the word of the windows it covers aside (24 px buttons)
    controls.querySelector('.win-overlap-btn').onclick = (e) => {
      e.stopPropagation();
      this._showOverlapSwitcher(winInfo, e.clientX, e.clientY);
    };
    controls.querySelector('.win-minimize').onclick = (e) => { e.stopPropagation(); this.witnessGeometry(winInfo.id); this.minimize(winInfo.id); }; // the user's act: witnessed (verify r4 ③)
    controls.querySelector('.win-maximize').onclick = (e) => { e.stopPropagation(); this.witnessGeometry(winInfo.id); this.toggleMaximize(winInfo.id); };
    controls.querySelector('.win-close').onclick = (e) => { e.stopPropagation(); this.requestCloseGroup(winInfo.id); }; // the FRAME's ✕: a group's ends every tab, asked first (B-a67c, tab-group.js); a lone window = requestClose
    el.addEventListener('mousedown', (e) => this._focusFromPointer(winInfo, e));
    titleBar.addEventListener('dblclick', (e) => { if (!e.target.closest('.window-controls')) { this.witnessGeometry(winInfo.id); this.toggleMaximize(winInfo.id); } });
    // Right-click on title bar (2.212.0): full window menu — the old direct
    // overlap-switcher popup now lives inside it as the "Switch window"
    // submenu (scope configurable via window.titlebarSwitchScope). The bar's
    // «Covers {n} windows» keeps the classic popup.
    titleBar.addEventListener('contextmenu', (e) => {
      if (e.target.closest('.window-controls')) return;
      e.preventDefault();
      const grouped = !!(winInfo._tabChain && winInfo._tabChain.tabs.length >= 2); // the FRAME's menu (a tab's own menu is the tab's — tab-group.js): its Close ends the group (B-a67c)
      if (this._app) showWindowContextMenu(this._app, winInfo.id, e.clientX, e.clientY, grouped ? { switchSubmenu: true, group: true, closeLabel: '\u2715 ' + t('Close group') } : { switchSubmenu: true });
      else this._showOverlapSwitcher(winInfo, e.clientX, e.clientY);
    });
    if (openSpec) winInfo._openSpec = openSpec;
    winInfo._inFront = () => this.inFront(winInfo);   // whoever makes it blink asks this, never its own element: one that sits in another's frame, or is a tab on show, has no frame of its own in front (./tab-group.js inFront)
    if (unwanted) { queueMicrotask(() => lm.closeUnwanted(winInfo)); return winInfo; }   // its opener gets a window to work on, nobody sees it, and it goes as that opener's turn ends
    if (place?.frame) { winInfo._frame = { out: null }; winInfo._placeholderOf = place.frame; }   // …its row: what it is saved as until it is filled
    else track('event', 'window-open:' + type);
    this._app?.stage?.onWindowCreated(winInfo); // stage aux binding / transient tag
    this._app?.layoutManager?.onWindowCreated?.(winInfo); // a pending tab chain naming it reconciles (lane split-restore-hidden)
    // MULTIVIEW D5 (a)/(b): `quiet` = a TAB that changes nothing on screen (the two shown panes stay; it pulses) —
    // a live view born beside a chat that is ALREADY in a split lands on its `side` and is never focused
    // lane artifacts-auto-open-quiet: `quiet` ASKED by the caller (`asked` — an AUTOMATIC open: the chat's doc birth) =
    // the focused window, the caret and the keyboard owner stay what they were, whatever the placement: shown beside the
    // source (no pane the user sees is hidden, not even for a frame: the source's pane stays the chain's active one), a
    // tab that arrives pulsing (D5 (a)'s mark — on a chain ALREADY split too: showing it would hide the other pane, which
    // may hold the caret; it lands on the side the source is NOT on), a free window drawn but not focused
    const quiet = !!(born && (intoChain.quiet || asked) && born._tabChain && born._tabChain.layout === 'split');
    const side = asked && !intoChain?.quiet ? (born?._tabChain?.split?.pair?.[1] === born?.id ? 'left' : 'right') : intoChain?.side === 'left' ? 'left' : 'right';
    const prevActive = this.activeWindowId;
    if (born) {
      if (quiet) this.addToTabChain(born._tabChain, winInfo, { side }, { show: false });
      else if (intoChain.split) this.bindSplit(born, winInfo, { side: intoChain.side || 'right', ...(asked ? { focus: 'anchor', quiet: true } : {}) });
      else if (born._tabChain) this.addToTabChain(born._tabChain, winInfo, { afterId: born.id }, { show: !asked }); // a TAB born right after its source (on the source's side in a split)
      else this.createTabChain(born, winInfo, { show: !asked });
    }
    if (still) { if (this.activeWindowId !== prevActive) { this.activeWindowId = prevActive; this.syncHiddenViews(); } }
    else if (!quiet) this.focusWindow(id);
    this._notify(); this._scheduleOverlapUpdate(); return winInfo;
  }

  // ── Grid Bounds Tracking ──
  // Store window position as fractions of workspace (0-1) so it scales with resize.
  // Set on grid snap or applyLayout. Updated on user resize. Cleared on manual drag or freeform.
  /** THE GEOMETRY WITNESS of a USER's act on a window (verify r2 ⑩ / r3 ① / r4 ③): `win._boundsAt`, read by the layout
   *  manager's held geometry (a record that cannot know the act neither undoes it nor swallows its save — actHeld).
   *  Stamped by the act itself and ONLY by it: the drag's / the resize's pointerup (below), and the maximize, minimize,
   *  restore, snap and move-mode placement the user asked for (the title-bar buttons and double-click, the taskbar and
   *  the window menu, command mode) — never by a record's apply, a replay, a preset or the boot (r3 ①: a witness stamped
   *  by what could have made the act held another client's move off this page; a replay-stamped witness would hold
   *  that client's un-maximize for a minute and re-send the old state over it). A grouped guest's act is its host's. */
  witnessGeometry(id) {
    const w = this.windows.get(id); if (!w) return;
    w._boundsAt = Date.now();
    const host = w._tabChain && this.windows.get(w._tabChain.tabs[0]);
    if (host && host !== w) host._boundsAt = w._boundsAt;
  }

  _captureGridBounds(win) {
    // Stage slot: geometry edits on the placeholder OR the hero persist the
    // shared slot record (user decision: hero resize edits the slot).
    if (win && (win._isStagePlaceholder || win._isStageHero)) {
      setTimeout(() => this._app?.stage?.onGeometryCaptured(win), 0);
    }
    // Skip grouped guests — they share host bounds via _syncChainBounds
    if (win._tabChain && win._tabChain.tabs[0] !== win.id) return;
    // LAYOUT px, never getBoundingClientRect: offsetLeft is layout px and gBCR
    // is viewport px — under the DPI zoom the mixed ratio recorded fractions
    // divided by the zoom, which poisoned layouts.json for every client (F1)
    const r = { width: this.workspace.offsetWidth, height: this.workspace.offsetHeight };
    if (!(r.width > 0) || !(r.height > 0)) return; // a workspace not laid out: no fractions (÷ 0), the old bounds kept
    // the box as laid out — or, for a window that is NOT rendered (a minimized one is display:none: every offset 0),
    // its inline px (inc-muhmqvzf-jodk r2: a capture there wrote {0,0,0,0} — a snap's own 220 ms capture after a
    // quick minimize, the autosave's first capture of a minimized window, a raise while minimized — and the reflow
    // that now places minimized windows would have put that window at the workspace's corner); neither ⇒ kept
    const b = this._layoutBoxOf(win.element);
    if (!b) return;
    // Quantize to 4 decimals: offsetLeft/Width are integer px, so raw
    // fractions carry viewport-dependent rounding noise — two clients would
    // never agree on the "same" bounds and layout-sync bounced forever.
    const q = (v) => Math.round(v * 10000) / 10000;
    win.gridBounds = {
      left: q(b.left / r.width),
      top: q(b.top / r.height),
      width: q(b.width / r.width),
      height: q(b.height / r.height),
    };
    // Keep the desktop previews honest: the drag path mutates preview rects
    // DIRECTLY (live tracking), which the switcher's digest guard cannot see —
    // a drag that ends back on the same bounds (re-snap to the same zone)
    // left the rect frozen mid-drag forever. Every bounds capture forces a
    // (debounced, digest-invalidating) re-render.
    this.app?.desktopManager?.refreshSwitcher?.();
  }

  _applyGridBounds(win) {
    if (!win.gridBounds) return;
    const r = this._sizeNow(); // layout px (F1)
    const b = win.gridBounds;
    // through the ONE placement (inc-muhmqvzf-jodk): a restored / synced / reflowed box below the window's minimum
    // (a narrower workspace — the sidebar opened, another client's wider screen) slides inside, never hangs past it.
    // Its edges on WHOLE layout px (r2, the verifier's low: 4-decimal fractions × 1450 wrote 727.03 / 778.94 px and the
    // pane on that fractional box left a device px of the picture under its edge; offsetLeft / offsetWidth are
    // integers, so the whole-px box round-trips through _captureGridBounds without drift)
    this._placeWindow(win, wholePx({ left: b.left * r.width, top: b.top * r.height, width: b.width * r.width, height: b.height * r.height }), 4);
    // a MINIMIZED window (display:none) is placed but measures nothing — restore() tells its view (its onResize)
    if (this._go) this._go.resized.add(win); else this._tellResized(win);   // a view measures itself: inside one act behind its last write, all of them together
  }

  _tellResized(win) { if (win.onResize && !win.isMinimized) win.onResize(); }

  _reflowWindows() {
    if (this._suppressReflow) return;
    // Skip on the phone paths (compact + regular) — the stylesheet places the window on show (lane duo-build-1: one rule)
    if (this._mobileLayout()) return;
    // THE SIZES ARE READ TOGETHER (the page follows the hand): the workspace's (oneGo) and each title bar's border before the first write, every window's width when all of them are placed. Read window by
    // window, each behind the box written just before, they laid the page out anew twice a window at every step of the sidebar's edge and of the browser's own
    const over = this.oneGo(), go = this._go || {}, bars = go.bars ||= new Map();
    for (const win of this.windows.values()) if (!win._hiddenByDesktop && !bars.has(win)) bars.set(win, this._barKeep(win));
    const reach = []; go.placed = new Map();
    try {
    for (const win of this.windows.values()) {
      // Skip grouped guests — they share the host's element
      if (win._tabChain && win._tabChain.tabs[0] !== win.id) continue;
      if (win._hiddenByDesktop) continue;
      // a MINIMIZED window is placed too (inc-muhmqvzf-jodk r2, the verifier's MAJOR): its box is the WM's, kept through
      // the minimize — skipped here, a workspace that narrowed while it was hidden (the sidebar opened) handed the
      // restore the old workspace's box (a right third of 1876 px at left 1252 on a 1450 px one: 422 CSS px past the
      // edge), which restore's capture then persisted as the window's fractions (a cascade on the next widening)
      if (win.fixedSize && this._placeFixed(win)) continue; // lane app-window-fit-topleft: larger than THIS workspace ⇒ its top-left, this client's (never captured)
      if (win.gridBounds && !win.isMaximized) this._applyGridBounds(win);
      if (win.minWidth || win.minHeight) this._applyOwnMin(win); // the workspace cap follows the workspace (r2)
      reach.push(win);
    }
    for (const win of reach) this._keepReachable(win); // a narrower / shorter workspace (the sidebar, the browser window) never buries a title bar — this client's fit, never captured (lane desktop-small P2-1)
    } finally { go.placed = null; over(); }
  }

  /** A VIEWPORT CLASS SWITCH (lane duo-build-1 — a fold / unfold / rotation across the phone line; src/lib/viewport-switch.js):
   *  every window takes the new class's rule, exactly as a fresh load at this size places it. The phone: ONE window on
   *  show — the active one, else the most recently used — and the stylesheet fills the workspace with it. The desktop:
   *  each window back on its gridBounds (a window never moved has none: its own box, kept inside this workspace — the
   *  phone's stylesheet only overrode it). Then every view re-measures — a ChatView laid out at the old width wraps at the new one (B-1d40: the
   *  desktop's geometry outlived a fold, the transcript ran off the left edge). Writes no layout. */
  refitForViewport(phone) {
    if (phone) {
      const a = this.windows.get(this.activeWindowId);
      if (!a || a.isMinimized || a._hiddenByDesktop || a._hiddenByStage) this._focusMostRecent();
    } else {
      for (const win of this.windows.values()) {
        if (win._tabChain && win._tabChain.tabs[0] !== win.id) continue; // a guest is drawn by its host
        if (win.gridBounds || win.isMaximized || win.fixedSize || win._hiddenByDesktop) continue;
        const own = this._layoutBoxOf(win.element);
        if (own) this._placeWindow(win, own);
      }
      this._reflowWindows();
    }
    this.syncHiddenViews();
    requestAnimationFrame(() => {
      for (const w of this.windows.values()) {
        if (!w.onResize || w.isMinimized || w._hiddenByDesktop) continue;
        try { w.onResize(); } catch (e) { console.warn('[viewport] a window did not re-measure:', e); }
      }
    });
  }

  _scheduleReflowWindows() {
    if (this._suppressReflow || this._reflowScheduled) return;
    this._reflowScheduled = true;
    requestAnimationFrame(() => {
      this._reflowScheduled = false;
      this._reflowWindows();
    });
  }

  _setupDrag(win) {
    const { element, titleBar } = win;
    let mouseDown = false, dragging = false, startX, startY, initL, initT;
    let shiftDragStart = -1;
    let tabMergeTarget = null;
    let mergeGhost = null; // floating ghost shown when hovering over a merge target
    let savedBounds = null; // window bounds saved before collapsing to ghost
    let deskPreviewTarget = null; // desktop preview element we're hovering over
    let deskMiniWin = null; // mini window rect inside the preview
    let deskSavedBounds = null; // window bounds saved before entering desktop preview
    // inc-muly2izg-cks3: a preview the Stage's rule REFUSES this window (a Stage window over a desktop, a desktop window
    // over the Stage) — it is marked and the refusal's words ride beside the pointer; a drop there puts the window
    // back and says why (the preview used to just not light up, the drop did nothing, nobody said anything)
    let deskRefusal = null, refusedPreview = null, refuseLabel = null, dragFromMax = false, dragFromPrev = null;
    const DRAG_THRESHOLD = 5;
    // lane-drag-release: the pointer the drag holds (captured by the title bar, else a document feed), the last point it
    // was seen at (an end without coordinates — blur, the page hidden, the capture lost — drops the window THERE)
    let feedState = { active: false, pointerId: null, captured: false }, feedEl = null, lastPoint = null;
    const shieldKey = 'drag:' + win.id; // this drag's hold on the shield (verify r2 #2: a set of holders, never a boolean)

    // Shake-to-bypass-snap: vigorously shaking the window for ≥1s during a drag
    // latches "grid snap off" for the REST of that drag — a mouse-only alternative
    // to holding Alt. Detected by counting per-frame direction reversals: ≥3
    // reversals inside a 500ms sliding window = "vigorous", and vigor sustained
    // for SHAKE_HOLD ms latches the bypass.
    const SHAKE_MIN_SPEED = 6;   // px/frame on an axis to count as intentional motion
    const SHAKE_WINDOW = 500;    // ms sliding window for the reversal count
    const SHAKE_REVERSALS = 3;   // reversals within the window ⇒ vigorous
    let shakeHoldMs = 1000;      // ms of sustained vigor ⇒ latch — from settings, read per drag
    let shakeBypass = false, shakeReversals = [], shakeActiveSince = 0;
    let shakeDirX = 0, shakeDirY = 0, shakeLastX = 0, shakeLastY = 0, shakeBadge = null;
    const resetShake = (e) => {
      shakeBypass = false; shakeReversals = []; shakeActiveSince = 0;
      shakeDirX = 0; shakeDirY = 0; shakeLastX = e.clientX; shakeLastY = e.clientY;
      const secs = this._settings?.get('layout.shakeBypassSeconds');
      shakeHoldMs = (typeof secs === 'number' && secs > 0 ? secs : 1) * 1000; // re-read each drag → live-adjustable
    };
    const clearShakeBadge = () => {
      if (shakeBadge) { shakeBadge.remove(); shakeBadge = null; }
      element.classList.remove('snap-bypassed');
    };
    const updateShake = (e) => {
      if (shakeBypass) return; // already latched — stays on for the rest of the drag
      if (!(this._settings?.get('layout.shakeBypassSnap') ?? true)) return;
      const now = e.timeStamp || performance.now();
      const mdx = e.clientX - shakeLastX, mdy = e.clientY - shakeLastY;
      shakeLastX = e.clientX; shakeLastY = e.clientY;
      let reversed = false;
      if (Math.abs(mdx) >= SHAKE_MIN_SPEED) { const s = Math.sign(mdx); if (shakeDirX && s !== shakeDirX) reversed = true; shakeDirX = s; }
      if (Math.abs(mdy) >= SHAKE_MIN_SPEED) { const s = Math.sign(mdy); if (shakeDirY && s !== shakeDirY) reversed = true; shakeDirY = s; }
      if (reversed) shakeReversals.push(now);
      const cutoff = now - SHAKE_WINDOW;
      while (shakeReversals.length && shakeReversals[0] < cutoff) shakeReversals.shift();
      if (shakeReversals.length >= SHAKE_REVERSALS) {
        if (!shakeActiveSince) shakeActiveSince = now;
        else if (now - shakeActiveSince >= shakeHoldMs) {
          shakeBypass = true; // latch — the drop handler now skips snap
          element.classList.add('snap-bypassed');
          this.snapIndicator.style.display = 'none';
          this._clearGridHighlight();
          if (shiftDragStart >= 0) shiftDragStart = -1;
          if (!shakeBadge) {
            shakeBadge = document.createElement('div');
            shakeBadge.className = 'snap-bypass-badge';
            shakeBadge.textContent = t('Grid snap off');
            document.body.appendChild(shakeBadge);
          }
        }
      } else {
        shakeActiveSince = 0; // vigor lapsed — the 1s must be continuous
      }
    };

    // ONE start for every drag of this window: the title bar's mousedown, and (seamless, round 3 lane B) a pointer
    // the app's own header bar handed over (beginDragFromPointer) — the same move and drop handlers from here on
    let dragFrom = null; // where the window stood when the drag began (F3's Undo puts a merged window back there)
    const beginAt = (x, y) => {
      mouseDown = true; dragging = false; tabMergeTarget = null;
      startX = x; startY = y;
      dragFrom = typeof this._rectSnap === 'function' ? this._rectSnap(win) : null; // the tab-group mixin's (absent on a bare WindowManager)
      dragFromMax = !!win.isMaximized; dragFromPrev = win.prevBounds || null; deskRefusal = null; // a refused drop puts it back as it stood
      initL = element.offsetLeft; initT = element.offsetTop;
      shiftDragStart = -1;
      resetShake({ clientX: x, clientY: y });
    };
    // the split button is a button, never a drag handle (split UX R1); nor a tab, the icon stack, the controls — nor the
    // two chips that act on a click, the mini-inbox badge and the billing chip (2.369.200 integration: the pointerdown door
    // CAPTURES the pointer, which retargets the click to the title bar — neither chip's click fired)
    const notADragHandle = (e) => !!(e.target && typeof e.target.closest === 'function' && (e.target.closest('.window-controls') || e.target.closest('.tab-item') || e.target.closest('.window-icon-stack') || e.target.closest('.tab-split-btn') || e.target.closest('.win-inbox-badge') || e.target.closest('.win-auth-badge') || e.target.closest('.phone-pane-close')));
    // THE DOOR (lane-drag-release): the press is a POINTER event and the title bar CAPTURES the pointer — the drag is
    // fed from the title bar from here on whatever the cursor crosses (an iframe, a canvas, another window, the page's
    // edge). The compat mousedown stays (the window's own focus listener reads it) and is cancelled only to stop the
    // native selection of the title text.
    titleBar.addEventListener('pointerdown', (e) => {
      if (notADragHandle(e) || e.button !== 0 || e.isPrimary === false || mouseDown) return;
      beginAt(e.clientX, e.clientY);
      notePoint(e);
      startFeed(titleBar, captureOn(titleBar, e));
    });
    titleBar.addEventListener('mousedown', (e) => { if (!notADragHandle(e) && e.button === 0) e.preventDefault(); });

    /** inc-muly2izg-cks3: mark the preview the Stage's rule refuses (`.stage-refuse`) and put the refusal's words beside
     *  the pointer (`.stage-refuse-label`, a status line); `preview` null = no refusal under the pointer. */
    const markRefusal = (preview, v = null, e = null) => {
      if (refusedPreview && refusedPreview !== preview) refusedPreview.classList.remove('stage-refuse');
      refusedPreview = preview || null;
      if (!preview) { if (refuseLabel) { refuseLabel.remove(); refuseLabel = null; } return; }
      preview.classList.add('stage-refuse');
      const w = stageRefusalWords(v, { t });
      if (!refuseLabel) {
        refuseLabel = document.createElement('div');
        refuseLabel.className = 'stage-refuse-label';
        refuseLabel.setAttribute('role', 'status');
        document.body.appendChild(refuseLabel);
      }
      refuseLabel.textContent = w ? w.line : '';
      // the drop won't snap — no snap zone / grid cell promised under a refusal
      this.snapIndicator.style.display = 'none'; this._clearGridHighlight();
      if (e) {
        // beside the pointer, kept INSIDE the viewport: the previews sit on the taskbar (bottom) or the toolbar (top) and
        // at either end — below / right of the pointer is off-screen there (viewport px measured, layout px written)
        const r = refuseLabel.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight;
        let x = e.clientX + 14, y = e.clientY + 18;
        if (x + r.width > vw - 4) x = e.clientX - 14 - r.width;
        if (y + r.height > vh - 4) y = e.clientY - 18 - r.height;
        x = Math.max(4, Math.min(x, vw - 4 - r.width)); y = Math.max(4, y);
        refuseLabel.style.left = (x / uiScale()) + 'px'; refuseLabel.style.top = (y / uiScale()) + 'px';
      }
    };

    const processMove = (e) => {
      if (!mouseDown) return;
      const dx = e.clientX - startX, dy = e.clientY - startY;

      // Start dragging only after threshold (prevents click-to-focus from snapping)
      if (!dragging) {
        if (Math.abs(dx) < DRAG_THRESHOLD && Math.abs(dy) < DRAG_THRESHOLD) return;
        dragging = true;
        setDragShield(true, shieldKey); // lane-drag-release: no window's content takes the pointer while this drag is in flight
        this._keepFree(win); // its frame of now, for the way back out of a snap this drag may end in
        // COORDINATE SPACES (the drag-drift bug, diagnosed from a live trace):
        // e.clientX/Y are VIEWPORT coords; style.left/top are WORKSPACE coords
        // (offset by the sidebar + toolbar). Every "center on cursor" re-anchor
        // must convert — raw clientX landed the window a full sidebar-width
        // away from the pointer whenever the sidebar was open, then it tracked
        // parallel at that offset for the whole drag.
        const wsr = this.workspace.getBoundingClientRect();
        if (win.isMaximized) {
          const prev = this._sizeBack(win.prevBounds), prevW = parseInt(prev.width) || 700;
          win.isMaximized = false; element.style.width = prev.width; element.style.height = prev.height;
    element.style.left = ((e.clientX - wsr.left) / uiScale() - prevW * ((e.clientX - wsr.left) / (this.workspace.offsetWidth * uiScale()))) + 'px'; element.style.top = '0px';
          initL = element.offsetLeft; initT = element.offsetTop;
          startX = e.clientX; startY = e.clientY;
          // the drag UN-MAXIMIZED the window — say so like every other un-maximize (restore / toggleMaximize): a seamless
          // desktop app's own header bar keeps its maximize / restore state from this (lane B fix r1 — without it the app
          // kept its restore glyph and its next click was dead)
          if (win.onResize) { try { win.onResize(); } catch {} }
        }
        // Restore pre-snap size when dragging out of a snap
        if (win._isSnapped && win._preSnapBounds) {
          const ps = this._sizeBack(win._preSnapBounds);
          element.style.width = ps.width; element.style.height = ps.height;
          // Center on cursor (in workspace space)
          initL = (e.clientX - wsr.left) / uiScale() - (parseInt(ps.width) || 350) / 2;
          initT = (e.clientY - wsr.top) / uiScale() - 15;
          element.style.left = initL + 'px'; element.style.top = initT + 'px';
          startX = e.clientX; startY = e.clientY;
          win._isSnapped = false;
        }
        element.classList.add('dragging');
        if (this.grid) this.gridOverlay.classList.add('dragging');
      }

      // Recompute against the CURRENT drag base — the un-snap/un-maximize
      // branches above re-anchor initL/startX mid-frame (center on cursor),
      // and applying the dx computed against the OLD startX offset the window
      // by however far the pointer had traveled since mousedown (with rAF
      // coalescing that's the whole first-frame sweep — the reported
      // "snapped window drifts away from the pointer").
      // Deltas arrive in VIEWPORT px; style.left/top are LAYOUT px — under the
      // body DPI zoom (ui scale) they differ by the zoom factor, so an
      // uncompensated delta made the window outrun (or lag) the cursor.
      element.style.left = (initL + (e.clientX - startX) / uiScale()) + 'px';
      element.style.top = (initT + (e.clientY - startY) / uiScale()) + 'px';

      // Shake detection runs on the raw cursor path (before any snap decision).
      updateShake(e);
      if (shakeBadge) { shakeBadge.style.left = (e.clientX / uiScale() + 14) + 'px'; shakeBadge.style.top = (e.clientY / uiScale() - 26) + 'px'; }

      // Live-update this window's rect in the active desktop preview
      if (!deskPreviewTarget) {
        // offsetLeft is LAYOUT px — ratio against offsetWidth (same space),
        // never getBoundingClientRect (viewport px, differs under the DPI zoom)
        const wsW = this.workspace.offsetWidth, wsH = this.workspace.offsetHeight;
        const srcRect = document.querySelector(`.desktop-preview.active .desktop-preview-win[data-win-id="${win.id}"]`);
        if (srcRect && wsW > 0 && wsH > 0) {
          srcRect.style.left = ((element.offsetLeft / wsW) * 100) + '%';
          srcRect.style.top = ((element.offsetTop / wsH) * 100) + '%';
        }
      }

      const snapEnabled = this._settings?.get('layout.enableDragSnap') ?? true;
      const shiftDragEnabled = this._settings?.get('layout.enableShiftDragSelection') ?? true;
      if (!e.altKey && !shakeBypass && snapEnabled && !win.fixedSize) { // a window whose app FIXES its size never snaps (lane app-fit-fixed)
        if (e.shiftKey && this.grid && shiftDragEnabled) {
          if (shiftDragStart < 0) shiftDragStart = this._getGridCell(e.clientX, e.clientY);
          const current = this._getGridCell(e.clientX, e.clientY);
          if (shiftDragStart >= 0 && current >= 0) this._showGridRangeHighlight(shiftDragStart, current);
        } else {
          if (shiftDragStart >= 0) { shiftDragStart = -1; this._clearGridHighlight(); }
          if (this.grid) this._showGridHighlight(e.clientX, e.clientY);
          else this._showSnap(e.clientX, e.clientY);
        }
      } else {
        this.snapIndicator.style.display = 'none';
        this._clearGridHighlight();
      }

      // Tab merge hit-test via shared helper (occluded icons don't match).
      const prevTarget = tabMergeTarget;
      // a tab GROUP dragged by its title bar moves as one window — it never merges
      // into another (the merge re-parented the host alone and orphaned every
      // other tab inside its hidden element; merge a group tab by tab)
      const under = underPointer(e.clientX, e.clientY, [element]);   // ONE look a picture, for the merge and for the desktops' squares below
      tabMergeTarget = win._tabChain || win._seat ? null : this._detectTabMergeTarget(e.clientX, e.clientY, win.id, [element], under);
      for (const [, w] of this.windows) w.element.classList.toggle('tab-drop-target', w === tabMergeTarget);
      // split UX R1 (docs/design-split-ux.zh.md): NO split zone — a window drag is move / snap / grid; the merge above is the one exception

      // Collapse window to ghost when over merge target, restore when leaving
      if (tabMergeTarget && !prevTarget) {
        // Entering merge zone — save bounds, hide window, show ghost
        savedBounds = { left: element.style.left, top: element.style.top, width: element.style.width, height: element.style.height };
        element.style.display = 'none';
        mergeGhost = document.createElement('div');
        mergeGhost.className = 'tab-ghost';
        const ghostIcon = win.backendIconSlot?.children.length ? win.backendIconSlot.children[0].cloneNode(true).outerHTML : (win._typeIcon || '');
        mergeGhost.innerHTML = `<span>${ghostIcon}</span><span>${escHtml(win.title)}</span>`;
        document.body.appendChild(mergeGhost);
      } else if (!tabMergeTarget && prevTarget && mergeGhost) {
        // Leaving merge zone — remove ghost, restore window
        mergeGhost.remove(); mergeGhost = null;
        element.style.display = '';
        if (savedBounds) {
          element.style.left = savedBounds.left; element.style.top = savedBounds.top;
          element.style.width = savedBounds.width; element.style.height = savedBounds.height;
          // Re-sync position to cursor (workspace space — see the un-snap note)
          const wr2 = this.workspace.getBoundingClientRect();
          initL = (e.clientX - wr2.left) / uiScale() - (parseInt(savedBounds.width) || 350) / 2;
          initT = (e.clientY - wr2.top) / uiScale() - 15;
          element.style.left = initL + 'px'; element.style.top = initT + 'px';
          startX = e.clientX; startY = e.clientY;
          savedBounds = null;
        }
      }
      if (mergeGhost) {
        mergeGhost.style.left = (e.clientX / uiScale() + 12) + 'px';
        mergeGhost.style.top = (e.clientY / uiScale() + 12) + 'px';
      }

      // Desktop preview: detect hover, collapse window into mini preview inside it
      let hoverPreview = under?.closest('.desktop-preview, .desktop-switch-row'); // a row of the compact switcher's list too (lane desktop-small r2 ①)
      this._app?.desktopManager?.dragHover?.(under); // held on the compact «Desktop k/N» button, its list springs open
      // Stage↔desktop drags are blocked BOTH directions: the stage preview is
      // not a drop target, and stage-view windows (placeholder/hero/aux) never
      // drag out to a desktop preview (real report: an escaped placeholder).
      // inc-muly2izg-cks3: the refusal SPEAKS — the preview is marked and the
      // words ride beside the pointer (PURE stage-rules.js via stage.moveVerdict)
      let refused = null;
      if (hoverPreview) {
        const toStage = hoverPreview.classList.contains('stage-preview');
        const v = this._app?.stage?.moveVerdict ? this._app.stage.moveVerdict(win, toStage ? STAGE_ID : (hoverPreview.dataset.desktopId || null))
          : (toStage ? { ok: false, code: 'onto-stage', kind: null } : { ok: true });
        if (!v.ok) { refused = hoverPreview; deskRefusal = v; }
        if (!v.ok || v.same || toStage) hoverPreview = null;
      }
      if (!refused) deskRefusal = null;
      markRefusal(refused, deskRefusal, e);

      const prevDeskTarget = deskPreviewTarget;
      deskPreviewTarget = hoverPreview || null;

      if (deskPreviewTarget && !prevDeskTarget) {
        // Entering a desktop preview — hide window, create mini rect inside preview
        deskSavedBounds = { left: element.style.left, top: element.style.top, width: element.style.width, height: element.style.height };
        element.style.visibility = 'hidden';
        element.style.pointerEvents = 'none';
        deskPreviewTarget.classList.add('desktop-preview-drop');
        // Hide this window's rect in the source (active) desktop preview
        const srcRect = document.querySelector(`.desktop-preview.active .desktop-preview-win[data-win-id="${win.id}"]`);
        if (srcRect) srcRect.style.visibility = 'hidden';
        deskMiniWin = document.createElement('div');
        deskMiniWin.className = 'desktop-preview-win desktop-preview-dragging';
        // Size: proportional to window's gridBounds (or default 40%x40%)
        const gb = win.gridBounds || { width: 0.4, height: 0.4 };
        deskMiniWin.style.width = (gb.width * 100) + '%';
        deskMiniWin.style.height = (gb.height * 100) + '%';
        deskPreviewTarget.appendChild(deskMiniWin);
      } else if (!deskPreviewTarget && prevDeskTarget) {
        // Left desktop preview — restore window, remove mini rect
        if (deskMiniWin) { deskMiniWin.remove(); deskMiniWin = null; }
        prevDeskTarget.classList.remove('desktop-preview-drop');
        element.style.visibility = '';
        element.style.pointerEvents = '';
        // Show this window's rect back in the source desktop preview
        const srcRect = document.querySelector(`.desktop-preview.active .desktop-preview-win[data-win-id="${win.id}"]`);
        if (srcRect) srcRect.style.visibility = '';
        if (deskSavedBounds) {
          // workspace space, not viewport — see the un-snap note
          const wr3 = this.workspace.getBoundingClientRect();
          initL = (e.clientX - wr3.left) / uiScale() - (parseInt(deskSavedBounds.width) || 350) / 2;
          initT = (e.clientY - wr3.top) / uiScale() - 15;
          element.style.left = initL + 'px'; element.style.top = initT + 'px';
          element.style.width = deskSavedBounds.width; element.style.height = deskSavedBounds.height;
          startX = e.clientX; startY = e.clientY;
          deskSavedBounds = null;
        }
      } else if (deskPreviewTarget && prevDeskTarget && deskPreviewTarget !== prevDeskTarget) {
        // Moved to a different preview — migrate mini rect
        prevDeskTarget.classList.remove('desktop-preview-drop');
        deskPreviewTarget.classList.add('desktop-preview-drop');
        if (deskMiniWin) deskPreviewTarget.appendChild(deskMiniWin);
      }

      // Position mini window inside preview based on cursor location
      if (deskMiniWin && deskPreviewTarget) {
        const pr = deskPreviewTarget.getBoundingClientRect();
        const gb = win.gridBounds || { width: 0.4, height: 0.4 };
        // Map cursor to 0-1 within preview, center the mini window on cursor
        const rx = Math.max(0, Math.min(1 - gb.width, (e.clientX - pr.left) / pr.width - gb.width / 2));
        const ry = Math.max(0, Math.min(1 - gb.height, (e.clientY - pr.top) / pr.height - gb.height / 2));
        deskMiniWin.style.left = (rx * 100) + '%';
        deskMiniWin.style.top = (ry * 100) + '%';
      }
    };

    // rAF-coalesce mousemove: processMove does one elementFromPoint hit-test
    // (underPointer: a style flip of the window's frame = forced synchronous recalc), a per-window
    // class toggle loop, and several getBoundingClientRect reads. Uncoalesced
    // mousemove fires at pointer rate (125-1000Hz) — with several live chat
    // windows that alone made dragging stutter. One processMove per frame is
    // visually identical (the compositor only paints per frame anyway).
    let pendingMoveEv = null, moveRaf = 0;
    const onMove = (e) => {
      if (!mouseDown) return;
      // a move with no button held = a release this page never saw (lane-drag-release: the end door, not a move)
      if (dragEndVerdict({ type: 'pointermove', buttons: e.buttons, pointerId: e.pointerId }, feedState).end) { endDrag(e, 'released-unseen'); return; }
      notePoint(e);
      pendingMoveEv = e;
      if (moveRaf) return;
      moveRaf = requestAnimationFrame(() => {
        moveRaf = 0;
        const ev = pendingMoveEv; pendingMoveEv = null;
        if (ev && mouseDown) processMove(ev);
      });
    };

    /** The drag's transient chrome, gone (the drop and the cancel share it). */
    const clearDragVisuals = () => {
      element.classList.remove('dragging');
      clearShakeBadge(); // remove the "snap off" indicator (all drop paths below may early-return)
      this.snapIndicator.style.display = 'none';
      for (const [, w] of this.windows) w.element.classList.remove('tab-drop-target');
      if (mergeGhost) { mergeGhost.remove(); mergeGhost = null; }
      document.querySelectorAll('.desktop-preview, .desktop-switch-row').forEach(p => p.classList.remove('desktop-preview-drop'));
      this._app?.desktopManager?.dragDone?.(); // a list the drag sprang open closes with it (r2 ①)
      markRefusal(null); // the refused preview's mark and the words beside the pointer (inc-muly2izg-cks3)
    };
    // SEAMLESS (round 3 lane B): a drag started from a pointer the app's header bar handed over is fed by POINTER
    // events (the pane cancelled its pointerdown, so the browser sends no compatibility mouse events for that press);
    // they drive the SAME onMove / endDrag and are removed with the drag (a per-drag controller, never a per-render one)
    let pointerFeed = null, cancelBounds = null;
    /** THE END DOOR (lane-drag-release): every way a drag ends comes through here ONCE — the pointer's release, its
     *  cancel, the capture lost, the window's blur, the page hidden, a move with no button held (dragEndVerdict names
     *  them). The feed is torn down, the shield lifted, the drag's chrome cleared and THE DROP APPLIED — where the
     *  pointer released, or where it was last seen when the end carries no point. A second call is a no-op. */
    const endDrag = (e, why = 'release') => {
      // Cancel any queued frame so processMove can't run after the drop
      if (moveRaf) { cancelAnimationFrame(moveRaf); moveRaf = 0; pendingMoveEv = null; }
      stopFeed();
      cancelBounds = null;
      if (!mouseDown) return;
      mouseDown = false;
      setDragShield(false, shieldKey);
      if (!dragging) return;
      dragging = false;
      win._lastDragEnd = why; // the end's cause (the suites read it)
      const pointed = e && Number.isFinite(e.clientX) && (why === 'release' || why === 'cancel' || why === 'released-unseen');
      e = pointed ? e : (lastPoint || { clientX: startX, clientY: startY, altKey: false, shiftKey: false });
      // THE HELD GEOMETRY's witness (verify r2 ⑩): a record received before this instant cannot know where the user
      // dropped the window. Stamped only by a press that DRAGGED (past the threshold): a click-to-focus on the title
      // bar dragged nothing, yet it held another client's move of that window off this page and this page's next
      // save wrote the old box over it (verify r3)
      win._boundsAt = Date.now();
      const refusal = deskRefusal; deskRefusal = null;
      clearDragVisuals();

      // inc-muly2izg-cks3: released over a preview the Stage's rule refuses — the window goes back where the drag began
      // (never a free drop over the toolbar) and the refusal is SAID; nothing moves between the Stage and a desktop
      if (refusal) {
        this._clearGridHighlight(); this.gridOverlay.classList.remove('dragging');
        if (deskMiniWin) { deskMiniWin.remove(); deskMiniWin = null; }
        deskPreviewTarget = null; deskSavedBounds = null; tabMergeTarget = null; savedBounds = null;
        element.style.visibility = ''; element.style.pointerEvents = '';
        this._putBackAfterRefusedDrop(win, dragFrom, { wasMax: dragFromMax, prev: dragFromPrev });
        this._app?.desktopManager?.sayStageRefusal?.(refusal);
        return;
      }

      // lane desktop-small r2 ①: released on a ROW of the compact switcher's list — the preview drop's road, the window
      // keeping the place it had when the drag began (slid wholly inside: reachable on that desktop)
      if (deskPreviewTarget && deskPreviewTarget.classList.contains('desktop-switch-row')) {
        const deskId = deskPreviewTarget.dataset.desktopId || null, deskName = deskPreviewTarget.querySelector('.dsc-name')?.textContent || '';
        this._clearGridHighlight(); this.gridOverlay.classList.remove('dragging');
        if (deskMiniWin) { deskMiniWin.remove(); deskMiniWin = null; }
        deskPreviewTarget = null; deskSavedBounds = null; tabMergeTarget = null; savedBounds = null;
        element.style.visibility = ''; element.style.pointerEvents = '';
        this._dropOnDeskRow(win, dragFrom, { id: deskId, name: deskName }, { wasMax: dragFromMax, prev: dragFromPrev });
        return;
      }
      // Desktop preview drop: if we have a mini window inside a preview, commit the move
      if (deskPreviewTarget && deskMiniWin) {
        const dm = this._app?.desktopManager;
        // Resolve the target by the preview's OWN desktop id — never by DOM
        // index: the Stage preview also matches `.desktop-preview` and sits
        // before the real ones, so an index map lands the window one desktop
        // to the right (real report). No id (Stage preview / unknown) ⇒ not a
        // desktop-move drop.
        const targetDeskId = deskPreviewTarget.dataset?.desktopId || null;
        const isOtherDesktop = dm && targetDeskId && dm.desktops.some((d) => d.id === targetDeskId) && targetDeskId !== dm.activeDesktopId;

        if (isOtherDesktop) {
          this._clearGridHighlight(); this.gridOverlay.classList.remove('dragging');
          // Update gridBounds from mini window position for the target desktop
          const ml = parseFloat(deskMiniWin.style.left) / 100;
          const mt = parseFloat(deskMiniWin.style.top) / 100;
          const gb = win.gridBounds || { width: 0.4, height: 0.4 };
          win.gridBounds = { left: ml, top: mt, width: gb.width, height: gb.height };
          deskMiniWin.remove(); deskMiniWin = null; deskPreviewTarget = null;
          element.style.visibility = ''; element.style.pointerEvents = '';
          if (deskSavedBounds) deskSavedBounds = null;
          dm.moveWindowToDesktop(win.id, targetDeskId);
          tabMergeTarget = null; savedBounds = null;
          return;
        }
        // Dropped on current desktop's preview — apply mini rect position
        if (!isOtherDesktop && deskMiniWin) {
          this._clearGridHighlight(); this.gridOverlay.classList.remove('dragging');
          const ml = parseFloat(deskMiniWin.style.left) / 100;
          const mt = parseFloat(deskMiniWin.style.top) / 100;
          const gb = win.gridBounds || { width: 0.4, height: 0.4 };
          win.gridBounds = { left: ml, top: mt, width: gb.width, height: gb.height };
          deskMiniWin.remove(); deskMiniWin = null; deskPreviewTarget = null;
          element.style.visibility = ''; element.style.pointerEvents = '';
          deskSavedBounds = null;
          this._applyGridBounds(win);
          setTimeout(() => { this._captureGridBounds(win); this._notify(); }, 250);
          tabMergeTarget = null; savedBounds = null;
          return;
        }
      }
      // Clean up desktop drag state — restore window to pre-drag position
      if (deskMiniWin) { deskMiniWin.remove(); deskMiniWin = null; }
      if (deskPreviewTarget) deskPreviewTarget.classList.remove('desktop-preview-drop');
      if (deskSavedBounds) {
        element.style.visibility = ''; element.style.pointerEvents = '';
        element.style.left = deskSavedBounds.left; element.style.top = deskSavedBounds.top;
        element.style.width = deskSavedBounds.width; element.style.height = deskSavedBounds.height;
        initL = parseInt(deskSavedBounds.left) || element.offsetLeft;
        initT = parseInt(deskSavedBounds.top) || element.offsetTop;
        deskSavedBounds = null;
      }
      deskPreviewTarget = null;

      // Tab merge takes priority over snap
      if (tabMergeTarget) {
        this._clearGridHighlight(); this.gridOverlay.classList.remove('dragging');
        element.style.display = '';
        if (savedBounds) { element.style.left = savedBounds.left; element.style.top = savedBounds.top; element.style.width = savedBounds.width; element.style.height = savedBounds.height; savedBounds = null; }
        // the slot under the pointer — in a split the HALF it is over (split tabs v2)
        this._mergeDrop(tabMergeTarget, win, { x: e.clientX, y: e.clientY, from: dragFrom }); // the ONE merge-drop body (tab-group.js) — the bridge to the explicit second step (split UX R1); F3 may land it side by side
        tabMergeTarget = null;
        return;
      }
      tabMergeTarget = null;
      savedBounds = null;

      const snapEnabled = this._settings?.get('layout.enableDragSnap') ?? true;
      const shiftDragEnabled = this._settings?.get('layout.enableShiftDragSelection') ?? true;
      let snapped = false;
      if (!e.altKey && !shakeBypass && snapEnabled && !win.fixedSize) { // a window whose app FIXES its size never snaps (lane app-fit-fixed)
        if (shiftDragStart >= 0 && e.shiftKey && this.grid && shiftDragEnabled) {
          const endCell = this._getGridCell(e.clientX, e.clientY);
          if (endCell >= 0) { this._snapToGridRange(win.id, shiftDragStart, endCell); snapped = true; }
          shiftDragStart = -1;
        } else if (this.grid) {
          this._snapToGrid(win.id, e.clientX, e.clientY); snapped = true;
        } else {
          const snap = this._getSnapZone(e.clientX, e.clientY);
          if (snap) { this._applySnap(win.id, snap); snapped = true; }
        }
      }
      if (snapped) {
        win._isSnapped = true;
      } else {
        // Free drop — clear pre-snap memory
        win._preSnapBounds = null;
        win._isSnapped = false;
      }
      this._keepReachable(win); // EVERY release keeps 80×32 of the title bar inside the workspace (lane desktop-small P2-1)
      this._clearGridHighlight(); this.gridOverlay.classList.remove('dragging');
      // Re-capture proportional bounds after final position (snap or free drop)
      setTimeout(() => {
        this._captureGridBounds(win);
        if (win._tabChain) this._syncChainBounds(win._tabChain);
        this._scheduleOverlapUpdate(); this._notify();
        if (win.onMoved) { try { win.onMoved(); } catch {} } // a MOVE (no resize): a device-pixel-exact surface re-snaps (the xpra view, 2.369.158)
      }, 250);
    };
    const notePoint = (e) => { if (e && Number.isFinite(e.clientX)) lastPoint = { clientX: e.clientX, clientY: e.clientY, altKey: !!e.altKey, shiftKey: !!e.shiftKey }; };
    const onEnd = (e) => {
      const v = dragEndVerdict({ type: e && e.type, buttons: e && e.buttons, pointerId: e && e.pointerId, hidden: typeof document !== 'undefined' && document.hidden === true }, feedState);
      if (!v.end) return;
      // THE OWNER GONE (verify r2 #1): the window closed mid-drag — closeWindow aborts its listener controller first, which
      // took the feed with it and left body.wm-dragging up for good; the drag is CANCELLED, never dropped (no snap, no
      // merge, no desktop move of a window that is leaving)
      if (v.why === 'owner-gone') { win._lastDragEnd = 'owner-gone'; win._cancelPointerDrag(); return; }
      endDrag(e, v.why);
    };
    /** THE FEED, on the element that captured the pointer (else the document): move / up / cancel / capture lost, the
     *  window's blur and the page's visibility — a per-drag controller torn down by the end door, and with the window's
     *  own listener controller when the window closes mid-drag. */
    const startFeed = (el, pointerId) => {
      stopFeed();
      feedState = { active: true, pointerId: pointerId == null ? null : pointerId, captured: pointerId != null };
      feedEl = pointerId != null ? el : null;
      pointerFeed = attachDragFeed({ el: feedEl, pointerId: feedState.pointerId, onMove, onEnd, signal: win._listenerCtl?.signal }); // ONE feed for every drag door (drag-feed.js)
    };
    const stopFeed = () => {
      if (pointerFeed) { pointerFeed.stop(); pointerFeed = null; } // the listeners gone, the capture released
      feedState = { active: false, pointerId: null, captured: false }; feedEl = null;
    };
    /** seamless: enter THIS drag from a pointer already down elsewhere (the app's header bar) — `press` = where the
     *  gesture began (the window follows the pointer from there), `at` = where the pointer is now (applied at once). */
    win._beginDragFromPointer = ({ press = null, at = null } = {}) => {
      if (mouseDown) return false;
      const p0 = press || at;
      if (!p0 || !Number.isFinite(p0.clientX) || !Number.isFinite(p0.clientY)) return false;
      cancelBounds = { left: element.style.left, top: element.style.top, width: element.style.width, height: element.style.height, isMaximized: win.isMaximized, prevBounds: win.prevBounds, isSnapped: win._isSnapped };
      beginAt(p0.clientX, p0.clientY);
      notePoint(p0);
      startFeed(titleBar, captureOn(titleBar, p0)); // the pane released its capture; a press carrying no pointerId feeds from the document
      if (at && (at.clientX !== p0.clientX || at.clientY !== p0.clientY)) onMove({ clientX: at.clientX, clientY: at.clientY, altKey: !!at.altKey, shiftKey: !!at.shiftKey, timeStamp: performance.now() });
      return true;
    };
    /** seamless (X's MOVERESIZE_CANCEL): end the drag with NO drop — the window goes back where it was. */
    win._cancelPointerDrag = () => {
      if (!mouseDown) return false;
      if (moveRaf) { cancelAnimationFrame(moveRaf); moveRaf = 0; pendingMoveEv = null; }
      stopFeed();
      mouseDown = false;
      setDragShield(false, shieldKey);
      if (dragging) {
        dragging = false;
        clearDragVisuals();
        if (deskMiniWin) { deskMiniWin.remove(); deskMiniWin = null; }
        const srcRect = document.querySelector(`.desktop-preview.active .desktop-preview-win[data-win-id="${win.id}"]`);
        if (srcRect) srcRect.style.visibility = '';
        this._clearGridHighlight(); this.gridOverlay.classList.remove('dragging');
      }
      element.style.display = ''; element.style.visibility = ''; element.style.pointerEvents = '';
      const b = cancelBounds; cancelBounds = null;
      if (b) {
        const wasMax = win.isMaximized;
        element.style.left = b.left; element.style.top = b.top; element.style.width = b.width; element.style.height = b.height; win.isMaximized = b.isMaximized; win.prevBounds = b.prevBounds; win._isSnapped = b.isSnapped;
        if (wasMax !== win.isMaximized && win.onResize) { try { win.onResize(); } catch {} } // a cancel that RE-maximizes says so too
      }
      tabMergeTarget = null; savedBounds = null; deskPreviewTarget = null; deskSavedBounds = null; shiftDragStart = -1; deskRefusal = null;
      return true;
    };
  }

  /** A drag released over a preview the Stage's rule refuses (inc-muly2izg-cks3): the window goes back exactly where
   *  the drag began — its rect, grid bounds and snap memory (`from` = the tab-group mixin's _rectSnap at the press),
   *  re-maximized when it was (the drag's un-maximize applied the pre-maximize size; that size goes back first so the
   *  re-maximize records it as prevBounds again). */
  _putBackAfterRefusedDrop(win, from, { wasMax = false, prev = null } = {}) {
    const el = win.element;
    if (from) {
      el.style.left = from.left; el.style.top = from.top; el.style.width = from.width; el.style.height = from.height;
      win.gridBounds = from.gridBounds ? { ...from.gridBounds } : win.gridBounds;
      win._isSnapped = !!from.isSnapped; win._preSnapBounds = from.preSnapBounds || null;
    }
    if (wasMax && !win.isMaximized) {
      if (prev) { el.style.left = prev.left; el.style.top = prev.top; el.style.width = prev.width; el.style.height = prev.height; }
      this.toggleMaximize(win.id);
      if (prev) win.prevBounds = prev;
    } else if (win.gridBounds && !win.isMaximized) this._applyGridBounds(win);
    if (win.onResize) { try { win.onResize(); } catch {} }
    this._scheduleOverlapUpdate(); this._notify();
  }

  /** A title-bar drag released on a ROW of the compact switcher's list (lane desktop-small r2 ①): the window goes back to
   *  where the drag began — its grid fraction slid wholly inside, its box kept reachable — and, a row of another desktop,
   *  moves there by the row's door (desktopManager.dropOnRow — a desktop deleted elsewhere is refused by name, r3 ③); the
   *  active desktop's row puts it back. */
  _dropOnDeskRow(win, from, desk, back) {
    const gb = from && from.gridBounds ? insideBox(from.gridBounds, { w: 1, h: 1 }) : null;
    this._putBackAfterRefusedDrop(win, gb ? { ...from, gridBounds: { left: gb.left, top: gb.top, width: gb.width, height: gb.height } } : from, back);
    this._keepReachable(win);
    const dm = this._app?.desktopManager;
    if (dm && desk.id && desk.id !== dm.activeDesktopId) dm.dropOnRow(win.id, desk.id, desk.name);
  }

  _snapVal(val, gridLines, threshold) {
    for (const gl of gridLines) {
      if (Math.abs(val - gl) < threshold) return gl;
    }
    return val;
  }

  _getGridLines() {
    if (!this.grid) return { x: [], y: [] };
    const r = { width: this.workspace.offsetWidth, height: this.workspace.offsetHeight }; // layout px (F1)
    const gap = 4;
    const { rows, cols } = this.grid;
    const cw = (r.width - gap * (cols + 1)) / cols;
    const ch = (r.height - gap * (rows + 1)) / rows;
    const x = [], y = [];
    for (let c = 0; c <= cols; c++) x.push(gap + c * (cw + gap));
    for (let rr = 0; rr <= rows; rr++) y.push(gap + rr * (ch + gap));
    return { x, y };
  }

  _setupResize(win) {
    // ONE resize for every start: a handle's pointerdown, and (seamless, round 3 lane B) a pointer the app's own window
    // edge handed over (beginResizeFromPointer). Fed from the HANDLE that captured the pointer (lane-drag-release —
    // else the document, the same rules), ended by ONE door: dragEndVerdict names the release, the cancel, the capture
    // lost, the window's blur, the page hidden, a move with no button held; the shield covers every window's content
    // meanwhile (a corner dragged inward over the window's OWN iframe used to lose every move: it could grow, not shrink)
    const startResize = (dir, sX, sY, { pointerId = null, el = null, at = null } = {}) => {
        if (win._resizeOp || win.fixedSize) return false; // lane app-fit-fixed: the app fixed the size — no handle, no edge drag
        const sW = win.element.offsetWidth, sH = win.element.offsetHeight, sL = win.element.offsetLeft, sT = win.element.offsetTop;
        const sBounds = { left: win.element.style.left, top: win.element.style.top, width: win.element.style.width, height: win.element.style.height };
        const SNAP_T = 15;

        const processMove = (e) => {
          // viewport→layout px under the DPI zoom (see the titlebar-drag note)
          const dx = (e.clientX - sX) / uiScale(), dy = (e.clientY - sY) / uiScale();
          let newL = sL, newT = sT, newW = sW, newH = sH;

          // the window's minimum (the .window floor, or its own — a desktop app's size constraints, 2.369.158):
          // the drag STOPS there, the opposite edge stays put (window-min-size.js)
          const min = this._ownMinOf(win); // capped at the workspace (r2): never a window the screen cannot hold
          if (dir.includes('e')) newW = Math.max(min.w, sW + dx);
          if (dir.includes('w')) { newW = Math.max(min.w, sW - dx); newL = sL + sW - newW; }
          if (dir.includes('s')) newH = Math.max(min.h, sH + dy);
          if (dir.includes('n')) { newH = Math.max(min.h, sH - dy); newT = sT + sH - newH; }

          if (this.grid && !e.altKey) {
            const gl = this._getGridLines();
            if (dir.includes('e')) { const snapped = this._snapVal(newL + newW, gl.x, SNAP_T); newW = snapped - newL; }
            if (dir.includes('w')) { const snapped = this._snapVal(newL, gl.x, SNAP_T); newW = newW + (newL - snapped); newL = snapped; }
            if (dir.includes('s')) { const snapped = this._snapVal(newT + newH, gl.y, SNAP_T); newH = snapped - newT; }
            if (dir.includes('n')) { const snapped = this._snapVal(newT, gl.y, SNAP_T); newH = newH + (newT - snapped); newT = snapped; }
          }

          ({ left: newL, top: newT, width: newW, height: newH } = clampToMin({ left: newL, top: newT, width: newW, height: newH }, dir, min)); // a grid snap never takes it below
          win.element.style.left = newL + 'px'; win.element.style.top = newT + 'px';
          win.element.style.width = newW + 'px'; win.element.style.height = newH + 'px';
          if (win.onResize) win.onResize();
        };
        // rAF-coalesce: win.onResize() per raw move means an xterm fit() reflow at pointer rate while resizing a
        // terminal — cap it per frame.
        let pendingEv = null, raf = 0, resized = false;
        const queueMove = (e) => {
          pendingEv = e; resized = true; // a press on the handle that never moved is not a resize (verify r3)
          if (raf) return;
          raf = requestAnimationFrame(() => { raf = 0; const ev = pendingEv; pendingEv = null; if (ev) processMove(ev); });
        };
        const capId = el ? captureOn(el, { pointerId }) : null;
        const feedState = { active: true, pointerId: capId, captured: capId != null };
        const shieldKey = 'resize:' + win.id; // this resize's hold on the shield (verify r2 #2)
        let feed = null; // attached below, once the handlers exist
        const detach = () => {
          win._resizeOp = null;
          feedState.active = false;
          if (raf) { cancelAnimationFrame(raf); raf = 0; pendingEv = null; }
          if (feed) { feed.stop(); feed = null; } // the listeners gone, the capture released
          setDragShield(false, shieldKey);
        };
        /** THE END DOOR of the resize: once (a second end is a no-op), whatever ended it. */
        const endResize = (why = 'release') => {
          if (!win._resizeOp) return;
          if (resized) this._keepReachable(win, dir); // r2 ③: the resize's release keeps the title bar too (a north edge past the top stops there)
          if (resized) win._boundsAt = Date.now(); // THE HELD GEOMETRY's witness (verify r2 ⑩): the resize is the user's, newer than any record received before it; a press that moved nothing holds nothing (verify r3)
          win._lastResizeEnd = why;
          detach();
          // Update gridBounds after resize (if window was grid-tracked, keep tracking with new proportions)
          if (win.gridBounds) this._captureGridBounds(win);
          if (win._tabChain) this._syncChainBounds(win._tabChain);
          if (win.onResize) win.onResize();
          this._scheduleOverlapUpdate();
          // Manual resize = new baseline for snap restore: one that stood in a cell, pulled by its edge, has a size of its own from here on, and a drag leaves it that
          if (resized) win._isSnapped = false;
          if (!win._isSnapped) {
            win._preSnapBounds = this._frameNow(win);
          }
          this._notify();
        };
        const onMove = (e) => {
          if (!feedState.active) return; // detached (a listener a fake document kept past its signal)
          if (dragEndVerdict({ type: 'pointermove', buttons: e.buttons, pointerId: e.pointerId }, feedState).end) { endResize('released-unseen'); return; }
          queueMove(e);
        };
        const onEnd = (e) => {
          const v = dragEndVerdict({ type: e && e.type, buttons: e && e.buttons, pointerId: e && e.pointerId, hidden: typeof document !== 'undefined' && document.hidden === true }, feedState);
          if (!v.end) return;
          if (v.why === 'owner-gone') { win._lastResizeEnd = 'owner-gone'; if (win._resizeOp) win._resizeOp.cancel(); return; } // the window closed mid-resize (verify r2 #1): back to its size, nothing committed
          endResize(v.why);
        };
        feed = attachDragFeed({ el: capId != null ? el : null, pointerId: capId, onMove, onEnd, signal: win._listenerCtl?.signal }); // ONE feed for every drag door (drag-feed.js)
        setDragShield(true, shieldKey);
        // X's MOVERESIZE_CANCEL: stop with the window back at its size before the gesture
        win._resizeOp = { cancel: () => { detach(); Object.assign(win.element.style, sBounds); if (win.onResize) win.onResize(); return true; } };
        if (at && (at.clientX !== sX || at.clientY !== sY)) processMove({ clientX: at.clientX, clientY: at.clientY, altKey: !!at.altKey });
        return true;
    };
    win._beginResizeFromPointer = (dir, { press = null, at = null } = {}) => {
      const p0 = press || at;
      if (!/^(n|s|e|w|ne|nw|se|sw)$/.test(String(dir)) || !p0 || !Number.isFinite(p0.clientX) || !Number.isFinite(p0.clientY)) return false;
      const handle = typeof win.element.querySelector === 'function' ? win.element.querySelector('.resize-handle.resize-' + dir) : null;
      return startResize(dir, p0.clientX, p0.clientY, { pointerId: p0.pointerId == null ? null : p0.pointerId, el: handle, at });
    };
    win.element.querySelectorAll('.resize-handle').forEach(handle => {
      // THE DOOR: a pointer press on the handle captures the pointer there (the compat mouse events are cancelled as
      // before — a handle press never focuses, never selects)
      handle.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || e.isPrimary === false) return;
        e.stopPropagation(); e.preventDefault();
        startResize(handle.dataset.dir, e.clientX, e.clientY, { pointerId: e.pointerId, el: handle });
      });
    });
  }

  /** SEAMLESS (round 3 lane B, docs/design-desktop-apps-seamless §3.3): the app's own header bar asked its window
   *  manager to MOVE the window (xpra `initiate-moveresize` direction 8) — enter this window's EXISTING title-bar drag
   *  from the pointer that is already down (grid snap, shake bypass, the tab-merge hit test, the desktop-preview drop:
   *  all as a title-bar drag). `press` / `at` are viewport points ({clientX, clientY}). A tab guest drags its chain's
   *  host (the title bar that carries the chain). Returns whether a drag started. */
  beginDragFromPointer(id, { press = null, at = null } = {}) {
    let win = this.windows.get(id); if (!win) return false;
    if (win._tabChain && win._tabChain.tabs[0] !== win.id) win = this.windows.get(win._tabChain.tabs[0]);
    if (!win || win.isMinimized || typeof win._beginDragFromPointer !== 'function') return false;
    this.focusWindow(win.id);
    return win._beginDragFromPointer({ press, at });
  }
  /** SEAMLESS: …to RESIZE it from an edge (directions 0–7 ⇒ 'nw' 'n' 'ne' 'e' 'se' 's' 'sw' 'w') — the resize handle's
   *  own path (the window's minimum, the grid-line snap, the chain bounds on release). */
  beginResizeFromPointer(id, dir, { press = null, at = null } = {}) {
    let win = this.windows.get(id); if (!win) return false;
    if (win._tabChain && win._tabChain.tabs[0] !== win.id) win = this.windows.get(win._tabChain.tabs[0]);
    if (!win || win.isMinimized || win.isMaximized || typeof win._beginResizeFromPointer !== 'function') return false;
    return win._beginResizeFromPointer(dir, { press, at });
  }
  /** SEAMLESS (MOVERESIZE_CANCEL): end a pointer-started move or resize of this window and put it back. */
  cancelPointerOp(id) {
    let win = this.windows.get(id); if (!win) return false;
    if (win._tabChain && win._tabChain.tabs[0] !== win.id) win = this.windows.get(win._tabChain.tabs[0]);
    if (!win) return false;
    const a = win._cancelPointerDrag ? win._cancelPointerDrag() : false;
    const b = win._resizeOp ? win._resizeOp.cancel() : false;
    return a || b;
  }

  /**
   * A window's OWN minimum size (layout px; 2.369.158 — a desktop-app window from its app's size
   * constraints; null clears it). The terminal's rule, per window: the inline min-width/min-height
   * holds it through snap zones, grid cells, presets, maximize and layout restore (a cell smaller than
   * the minimum leaves the window at its minimum, overlapping the next cell — never squeezed; in the last
   * column / row it slides back inside, never hanging past the workspace: `_placeWindow`), the
   * resize drag stops at it, and an open window below it is raised NOW (its top-left kept, or slid
   * up/left just enough to stay on the workspace). NEVER LARGER THAN THE WORKSPACE (r2): the minimum is
   * capped at the workspace box and re-capped when the workspace resizes — a minimum the screen cannot
   * hold leaves the content smaller than it wants, and the content scales (the desktop-app view's badge).
   * The ≤768 px phone layout ignores it (style.css) — there the content scales instead.
   */
  setMinSize(id, size) {
    const win = this.windows.get(id); if (!win) return;
    const w = size && Number(size.w) > 0 ? Math.ceil(size.w) : null, h = size && Number(size.h) > 0 ? Math.ceil(size.h) : null;
    if (win.minWidth === w && win.minHeight === h) return;
    win.minWidth = w; win.minHeight = h;
    this._applyOwnMin(win);
  }

  /**
   * THE APP FIXED ITS SIZE (lane app-fit-fixed, 2026-10-03 — the owner, WeChat's login in the top-left ~45 % of a blank
   * window and Inkscape's welcome cut at the bottom: 「对于自己定死尺寸的窗口我们应该遵循他们的尺寸并且禁止缩放」): `size` =
   * the window box {w, h} (layout px) that holds the app's fixed window exactly (desktop-app-window.js: the view's
   * fixed pane + the measured chrome). The window TAKES it and is not resizable while it holds: min = max inline (so
   * every path that writes a size lands on it, the .window floor included), `window-fixed-size` (style.css hides the
   * resize handles and the maximize button), no resize drag, no maximize, no snap or grid zone on a drag, and every
   * programmatic zone (a cell, a half, stored bounds, a layout) MOVES it without sizing it (_placeWindow). NEVER capped
   * at the workspace: a fixed window LARGER than the workspace in either dimension keeps the app's size and stands at
   * the workspace's top-left, its title bar held to the workspace's width (lane app-window-fit-topleft, _placeFixed),
   * the rest past the edge (movable; the window's Scale ▸ 1× is the lever); one that fits keeps its place, slid inside.
   * A maximized window is restored first. null releases it: the size it had before the lock comes back (slid inside),
   * resizable again. Returns whether it changed.
   */
  setFixedSize(id, size) {
    const win = this.windows.get(id); if (!win) return false;
    const w = size && Number(size.w) > 0 ? Math.ceil(size.w) : 0, h = size && Number(size.h) > 0 ? Math.ceil(size.h) : 0;
    const next = w && h ? { w, h } : null, cur = win.fixedSize || null;
    if (next ? !!cur && cur.w === w && cur.h === h : !cur) return false;
    const el = win.element;
    if (next && !cur) {
      if (win.isMaximized) this.toggleMaximize(win.id);
      win._preFixedSize = { width: el.style.width, height: el.style.height };
    }
    win.fixedSize = next;
    el.classList.toggle('window-fixed-size', !!next);
    const at = this._layoutBoxOf(el) || { left: el.offsetLeft, top: el.offsetTop };
    if (next) {
      el.style.minWidth = el.style.maxWidth = el.style.width = w + 'px';
      el.style.minHeight = el.style.maxHeight = el.style.height = h + 'px';
    } else {
      const p = win._preFixedSize || {}; win._preFixedSize = null;
      el.style.maxWidth = ''; el.style.maxHeight = ''; el.style.minWidth = ''; el.style.minHeight = '';
      if (p.width) el.style.width = p.width;
      if (p.height) el.style.height = p.height;
      this._applyOwnMin(win); // the app's own minimum (if any) is the window's again
    }
    if (!this._placeFixed(win, true) && !this._mobileLayout()) {
      const k = keepInside({ left: at.left, top: at.top, width: el.offsetWidth || w, height: el.offsetHeight || h }, this._workspaceBox());
      if (k.moved) { el.style.left = k.left + 'px'; el.style.top = k.top + 'px'; }
    }
    if (win.gridBounds) this._captureGridBounds(win);
    if (win._tabChain) this._syncChainBounds(win._tabChain);
    if (win.onResize) win.onResize();
    this._scheduleOverlapUpdate();
    this._notify();
    return true;
  }

  /**
   * WHERE A WINDOW WHOSE APP FIXED ITS SIZE STANDS (lane app-window-fit-topleft, B-1f0b): PURE fixedWindowPlacement over
   * its locked frame and the workspace. 'top-left' (larger than the workspace in either dimension) ⇒ the window at 0,0 of
   * #workspace — the most of it shows — and its title bar no wider than the room `barMax` leaves (the ✕ on screen at any
   * size); 'cascade' / 'none' ⇒ the bar free and the place the caller's (the lock slides it inside, as before). Asked at
   * the LOCK (`lock`, setFixedSize — captured and announced with it) and at a WORKSPACE REFLOW (the sidebar, the browser
   * window: _reflowWindows) only — never on a drag frame. The reflow's move is this client's, never captured nor
   * announced (the workspace-capped minimum's rule): a workspace that fits the window again gives it its stored place
   * back. Returns whether it placed the window.
   */
  _placeFixed(win, lock = false) {
    const el = win.element;
    const v = fixedWindowPlacement({ fixed: !!win.fixedSize, frame: win.fixedSize, workspace: this._workspaceBox(), phone: this._mobileLayout() });
    if (win.titleBar) {
      const bar = v.barMax ? `${Math.max(0, v.barMax - (el.clientLeft || 0))}px` : ''; // the bar starts inside the window's border
      if (win.titleBar.style.maxWidth !== bar) win.titleBar.style.maxWidth = bar;
    }
    if (v.act !== 'top-left') return false;
    const moved = parseFloat(el.style.left) !== v.left || parseFloat(el.style.top) !== v.top;
    if (moved) { el.style.left = v.left + 'px'; el.style.top = v.top + 'px'; }
    if (moved && !lock && win.onMoved) { try { win.onMoved(); } catch {} } // a MOVE: the xpra view re-snaps its device-pixel-exact surface
    return true;
  }

  /**
   * Resize a window to {w, h} (LAYOUT px) keeping its top-left (lane D (a): a desktop-app window after a Scale ▸
   * relaunch takes the size that shows the same app content at the new scale — desktop-app-window.js
   * fitAfterRelaunch): never below its own minimum, capped at the workspace and slid inside it (keepInside), the
   * grid bounds re-captured, onResize, and the layout notified (the sync carries it to every other client).
   * A maximized / minimized window, a tab chain (its size is the chain's) and the ≤768 px phone layout (the window
   * is the screen) are left alone — returns false. Sub-pixel sizes are kept (0.01 px) so a 0.75× pane stays exact.
   * B-92aa (r2217): it returns WHAT IT APPLIED — { w, h } (layout px; truthy) — computed by fitSizeFor below, the ONE answer.
   */
  resizeWindowTo(id, { w, h } = {}) {
    const fit = this.fitSizeFor(id, { w, h }); if (!fit) return false;
    const win = this.windows.get(id), el = win.element, ws = this._workspaceBox(), nw = fit.w, nh = fit.h;
    const k = keepInside({ left: el.offsetLeft, top: el.offsetTop, width: nw, height: nh }, ws);
    el.style.width = nw + 'px'; el.style.height = nh + 'px';
    if (k.moved) { el.style.left = k.left + 'px'; el.style.top = k.top + 'px'; }
    if (win.gridBounds) this._captureGridBounds(win);
    if (win.onResize) win.onResize();
    this._scheduleOverlapUpdate();
    this._notify();
    return { w: nw, h: nh };
  }
  /** B-92aa (the coordinator's r2217): the size resizeWindowTo WOULD apply to this window NOW — { w, h } layout px (its own
   *  minimum raised, 0.01 px, capped at the workspace) — or null when it refuses (maximized, minimized, a tab chain, a fixed
   *  size, the phone layout, no such window, no size asked). Reads only; resizeWindowTo applies exactly this answer, so a caller
   *  that plans on it (a relaunch's first map) plans on the size the window takes. */
  fitSizeFor(id, { w, h } = {}) {
    const win = this.windows.get(id); if (!win) return null;
    if (win.isMaximized || win.isMinimized || win._tabChain || win.fixedSize || this._mobileLayout()) return null;
    if (!(Number(w) > 0) || !(Number(h) > 0)) return null;
    const ws = this._workspaceBox(), min = this._ownMinOf(win);
    const q = (v) => Math.round(v * 100) / 100;
    let nw = Math.max(min.w, q(Number(w))), nh = Math.max(min.h, q(Number(h)));
    if (ws) { nw = Math.min(nw, ws.w); nh = Math.min(nh, ws.h); }
    return { w: nw, h: nh };
  }

  /** The workspace in layout px (F1). Inside one act (oneGo) it is the size read before that act's first write */
  _sizeNow() { return this._go?.size || { width: this.workspace.offsetWidth, height: this.workspace.offsetHeight }; }
  /** The two ends of what is marked on the page, or null. Looking at it lays the page out as reading a size does, so inside one act it is the look before that act's first write (and what _marksOf made of it since) */
  _markedNow() {
    if (this._go) return this._go.marked;
    const sel = typeof document !== 'undefined' && typeof document.getSelection === 'function' ? document.getSelection() : null;
    return sel && sel.rangeCount && !sel.isCollapsed ? [sel.anchorNode, sel.anchorOffset, sel.focusNode, sel.focusOffset] : null;
  }
  /** ONE ACT, ONE LOOK AT THE SIZE, ONE WORD (lane bl-storage, «the page follows the hand»: a switch of desktops). A size read behind a write makes the browser lay the whole page out in the middle of the
   *  click, once for every window that is placed; and each «windows changed» drew the task bar anew. From here till the answer is called the size is the one read now, and that word is said once, there */
  oneGo() {
    if (this._go) return () => { };
    const go = this._go = { size: this._sizeNow(), marked: this._markedNow(), resized: new Set(), told: false };
    return () => { if (this._go !== go) return; this._go = null; for (const win of go.resized) try { this._tellResized(win); } catch (e) { console.warn('[wm] a view did not take its new size', e); } if (go.told) this._notify(); };
  }
  /** The workspace box (layout px) a window's own minimum is capped at; null while the workspace is not laid out. */
  _workspaceBox() {
    const { width: w, height: h } = this._sizeNow();
    return w > 0 && h > 0 ? { w, h } : null;
  }
  // ── THE WAY BACK (the coordinator's r20144; window-min-size.js frameFrom): one road for a window that was maximized and for one that was snapped, whichever door did it ──
  /** the frame `win` stands in now, with the workspace it was drawn on */
  _frameNow(win) { const { left, top, width, height } = win.element.style; return { left, top, width, height, ws: this._workspaceBox() }; }
  /** A window that goes into a snap keeps the frame it had: the free one. One already snapped keeps the one it holds; of a maximized one it is the frame from before that, never the whole workspace; a tab has its frame's */
  _keepFree(win) {
    if ((win._isSnapped && win._preSnapBounds) || (win._tabChain && win._tabChain.tabs[0] !== win.id)) return;
    win._preSnapBounds = (win.isMaximized && win.prevBounds) || this._frameNow(win);
  }
  /** …and a snap that no drag made (a command, a layout of the whole desktop): it is snapped from here on, as behind a drag */
  _snapsFree(win) { if (win._tabChain && win._tabChain.tabs[0] !== win.id) return; this._keepFree(win); win._isSnapped = true; }
  /** the size of a kept frame on the workspace of now, as the style takes it */
  _sizeBack(frame) { const b = frameBox(frame, this._workspaceBox()); return b ? { width: b.width + 'px', height: b.height + 'px' } : { width: frame?.width || '', height: frame?.height || '' }; }
  /** A window's effective minimum: its own (or the floor), capped at the workspace (window-min-size.js minOf). */
  _ownMinOf(win) { return minOf(win, this._workspaceBox()); }
  /**
   * A window element's box (layout px) as laid out; for one that is NOT rendered (a minimized window is display:none —
   * every offset reads 0) its inline px, which the placement wrote (inc-muhmqvzf-jodk r2); null when neither is known —
   * never a box of zeros. One that glides to its place (a snap, _glideTo) has the box it glides to; not on the phone paths, where the stylesheet lays it over the screen whatever its style says.
   */
  _layoutBoxOf(el) {
    const to = !this._mobileLayout() && el._glidesTo; if (to && ['left', 'top', 'width', 'height'].every((k) => el.style[k] === to.style[k])) return { ...to.box };
    if (el.offsetWidth > 0 && el.offsetHeight > 0) return { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight };
    const px = (v) => (/^-?\d+(\.\d+)?(e-?\d+)?px$/.test(String(v || '')) ? parseFloat(v) : NaN);
    const b = { left: px(el.style.left), top: px(el.style.top), width: px(el.style.width), height: px(el.style.height) };
    return Object.values(b).every(Number.isFinite) && b.width > 0 && b.height > 0 ? b : null;
  }
  /** THE PAGE TOOK A WINDOW BACK BY ITSELF (layout.js _leaveFrame: a frame whose row is shown elsewhere here, a window that nobody waits for any more): it was no step of the cascade. The next new window stands
   *  one step behind the windows that were laid or opened, however many were made on the way (row B-b8f0). A total, no list of steps: a window opened while such a frame still stood shares its step with the next one */
  stepBack() { if (this.windowCounter > 0) this.windowCounter--; }
  /**
   * THE DEFAULT PLACEMENT of a new window (the cascade 40 + (n % 8) × 30) — ours, never the person's, so it is kept on
   * the workspace (inc-muhmqvzf-jodk: at UI 125 % a 963 px viewport's workspace is 685.6 layout px tall and the
   * cascade's 70 + a desktop app's 620 hung 4.4 px past it — #workspace clips, the app's bottom rows cut at rest):
   * capped at the workspace and slid up / left onto it (keepInside). The phone layout / a workspace not laid out: as is.
   */
  _defaultPlacement(width, height) {
    const o = (this.windowCounter % 8) * 30, box = { left: 40 + o, top: 40 + o, width, height };
    const ws = this._mobileLayout() ? null : this._workspaceBox();
    if (!ws) return box;
    // lane desktop-small (the walk's cascade at 1280×640, re-measured at all four viewports): the slid slot opened a window
    // on the SAME top as the one before — 30 px to the right, or exactly over it — and the earlier title bars showed 0–4 %.
    // PURE cascadeBox: the slot as before unless it would bury a title bar on show; then the first top below them
    return cascadeBox({ ...box, width: Math.min(width, ws.w), height: Math.min(height, ws.h) }, ws, this._barsOnShow());
  }
  /** The title bars of the windows on show on this desktop (layout px) — what a new window must not bury. */
  _barsOnShow() {
    const out = [];
    for (const w of this.windows.values()) {
      if ((w._tabChain && w._tabChain.tabs[0] !== w.id) || w.isMinimized || w._hiddenByDesktop || w._hiddenByStage) continue;
      const el = w.element; if (!el || !(el.offsetWidth > 0)) continue;
      out.push({ left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: (w.titleBar && w.titleBar.offsetHeight) || 32 });
    }
    return out;
  }
  /**
   * PUT A WINDOW INTO A ZONE — the ONE placement every sizing path goes through (inc-muhmqvzf-jodk, 2026-09-26: Chrome
   * in the right third of a 1×3 grid, its 502 px minimum wider than the 478 px cell, grew rightward from the cell's
   * left edge and #workspace — overflow: clip — cut its last 20 px, the app's ⋮ and our own ✕ with them): the snap
   * zones (drag + snapToHalf), a grid cell and a grid range, stored grid bounds (the workspace reflow, layout restore,
   * layout sync, desktop switches) and the restore from maximize. The zone raised to the window's own minimum (the
   * workspace-capped `_ownMinOf`, the .window floor included) with the growth slid toward the INSIDE (PURE
   * window-min-size.js `zoneBox`): the window overlaps its neighbour, never hangs past the workspace edge. `gap` = the
   * snap gutter kept at the edge. The ≤768 px phone layout (the window IS the screen) and a workspace not laid out
   * take the zone as given. Writes left / top / width / height (layout px) and returns the box.
   */
  _placeWindow(win, zone, gap = 0) {
    const el = win.element, ws = this._workspaceBox();
    if (win.fixedSize && !this._mobileLayout()) { // lane app-fit-fixed: a zone MOVES a window whose app fixed its size — never sizes it, never caps it
      const k = keepInside({ left: zone.left, top: zone.top, width: win.fixedSize.w, height: win.fixedSize.h }, ws);
      el.style.left = k.left + 'px'; el.style.top = k.top + 'px'; el.style.width = k.width + 'px'; el.style.height = k.height + 'px';
      return { left: k.left, top: k.top, width: k.width, height: k.height };
    }
    const box = ws && !this._mobileLayout() ? zoneBox(zone, this._ownMinOf(win), ws, gap) : { ...zone };
    el.style.left = box.left + 'px'; el.style.top = box.top + 'px'; el.style.width = box.width + 'px'; el.style.height = box.height + 'px';
    this._go?.placed?.set(win, box);
    return box;
  }

  /**
   * Apply a window's own minimum: the inline min-width/min-height (the workspace-capped value — re-applied
   * when the workspace resizes, so a larger screen gets the app's full minimum back) and, off the phone
   * layout and unless maximized, a window below it RAISED now and slid inside the workspace when it fits.
   */
  _applyOwnMin(win) {
    if (win.fixedSize) return; // lane app-fit-fixed: the app's fixed size owns min AND max (setFixedSize)
    const el = win.element, own = !!(win.minWidth || win.minHeight), min = this._ownMinOf(win);
    // measured BEFORE the inline min (which would already report the raised box); a window that is not rendered
    // (minimized = display:none ⇒ offset 0) is judged by its inline size — never "raised" from a zero measurement
    let before = this._go?.placed?.get(win) || { width: el.offsetWidth, height: el.offsetHeight };   // (placed a moment ago in this very act: the box it was given)
    if (!(before.width > 0) || !(before.height > 0)) before = { width: parseFloat(el.style.width) || Infinity, height: parseFloat(el.style.height) || Infinity };
    const mw = win.minWidth ? `${min.w}px` : '', mh = win.minHeight ? `${min.h}px` : '';
    if (el.style.minWidth !== mw) el.style.minWidth = mw;
    if (el.style.minHeight !== mh) el.style.minHeight = mh;
    if (!own || win.isMaximized || this._mobileLayout()) return;
    const r = raiseToMin(before, min);
    if (!r.raised) return;
    const ws = this._workspaceBox();
    const at = this._layoutBoxOf(el) || { left: el.offsetLeft, top: el.offsetTop }; // a hidden window: its inline px, never 0,0
    const k = keepInside({ left: at.left, top: at.top, width: r.width, height: r.height }, ws);
    el.style.width = r.width + 'px'; el.style.height = r.height + 'px';
    if (k.moved) { el.style.left = k.left + 'px'; el.style.top = k.top + 'px'; }
    // a minimum the WORKSPACE capped (this screen is smaller than the app needs — its picture scales here) is THIS
    // client's compromise (inc-muhmqvzf-jodk r2, the verifier's low): raised here, never captured into the shared
    // grid bounds nor announced — the layout sync moved another client's calculator 61 px when a 1280×800 client took
    // the seat; this client's own next placement raises it again (zoneBox)
    const full = minOf(win), local = full.w > min.w || full.h > min.h;
    if (win.gridBounds && !local) this._captureGridBounds(win);
    if (win._tabChain) this._syncChainBounds(win._tabChain);
    if (win.onResize) win.onResize();
    this._scheduleOverlapUpdate();
    if (!local) this._notify();
  }

  // ── Snap Zones ──
  _getSnapZone(cx, cy) {
    const r = this.workspace.getBoundingClientRect(), x = cx - r.left, y = cy - r.top, T = 30;
    if (x < T && y < T) return 'top-left'; if (x > r.width - T && y < T) return 'top-right';
    if (x < T && y > r.height - T) return 'bottom-left'; if (x > r.width - T && y > r.height - T) return 'bottom-right';
    if (x < T) return 'left'; if (x > r.width - T) return 'right';
    if (y < T) return 'top'; if (y > r.height - T) return 'bottom'; return null;
  }
  _getSnapZones(g) {
    const r = { width: this.workspace.offsetWidth, height: this.workspace.offsetHeight }; // layout px (F1)
    return {
      left:{left:g,top:g,width:r.width/2-g*1.5,height:r.height-g*2}, right:{left:r.width/2+g/2,top:g,width:r.width/2-g*1.5,height:r.height-g*2},
      top:{left:g,top:g,width:r.width-g*2,height:r.height/2-g*1.5}, bottom:{left:g,top:r.height/2+g/2,width:r.width-g*2,height:r.height/2-g*1.5},
      'top-left':{left:g,top:g,width:r.width/2-g*1.5,height:r.height/2-g*1.5}, 'top-right':{left:r.width/2+g/2,top:g,width:r.width/2-g*1.5,height:r.height/2-g*1.5},
      'bottom-left':{left:g,top:r.height/2+g/2,width:r.width/2-g*1.5,height:r.height/2-g*1.5}, 'bottom-right':{left:r.width/2+g/2,top:r.height/2+g/2,width:r.width/2-g*1.5,height:r.height/2-g*1.5},
    };
  }
  _showSnap(cx, cy) {
    const zone = this._getSnapZone(cx, cy);
    if (!zone) { this.snapIndicator.style.display = 'none'; return; }
    const z = this._getSnapZones(6)[zone]; const si = this.snapIndicator;
    si.style.display = 'block'; si.style.left = z.left+'px'; si.style.top = z.top+'px'; si.style.width = z.width+'px'; si.style.height = z.height+'px';
  }
  /** A PLACEMENT THE WINDOW GLIDES TO (0.2 s, style.css .snap-animating): its box is the one it goes to, from the first moment and for as long as its own style says so, whoever asks (row B-1c81). It was read off the
   *  picture by a clock, 220 ms later: on a busy page the glide had hardly begun, the box on the way was saved, and after a reload the window stood about where it had been before the snap */
  _glideTo(win, zone, gap) {
    const el = win.element; el.classList.add('snap-animating');
    const box = this._placeWindow(win, zone, gap), { left, top, width, height } = el.style; el._glidesTo = { box: wholePx(box), style: { left, top, width, height } }; return box;
  }
  _applySnap(winId, zone) {
    const win = this.windows.get(winId); if (!win) return;
    const z = this._getSnapZones(4)[zone], el = win.element;
    this._glideTo(win, z, 4); // a zone smaller than the window's minimum: slid inside (inc-muhmqvzf-jodk)
    win.isMaximized = false;
    setTimeout(() => { el.classList.remove('snap-animating'); if (win.onResize) win.onResize(); this._captureGridBounds(win); if (win._tabChain) this._syncChainBounds(win._tabChain); }, 220);
  }

  // ── Custom Grid ──
  setGrid(rows, cols) {
    this.grid = rows && cols ? { rows, cols } : null;
    this._renderGridOverlay();
    this._notify();
  }
  _renderGridOverlay() {
    const ov = this.gridOverlay; ov.innerHTML = '';
    if (!this.grid) { ov.classList.remove('active'); return; }
    ov.classList.add('active');
    ov.style.gridTemplateRows = `repeat(${this.grid.rows}, 1fr)`;
    ov.style.gridTemplateColumns = `repeat(${this.grid.cols}, 1fr)`;
    for (let i = 0; i < this.grid.rows * this.grid.cols; i++) {
      const cell = document.createElement('div'); cell.className = 'grid-cell'; cell.dataset.idx = i; ov.appendChild(cell);
    }
  }
  _getGridCell(cx, cy) {
    if (!this.grid) return -1;
    const r = this.workspace.getBoundingClientRect();
    const x = cx - r.left, y = cy - r.top;
    const col = Math.floor(x / (r.width / this.grid.cols));
    const row = Math.floor(y / (r.height / this.grid.rows));
    if (col < 0 || col >= this.grid.cols || row < 0 || row >= this.grid.rows) return -1;
    return row * this.grid.cols + col;
  }
  _showGridHighlight(cx, cy) {
    const idx = this._getGridCell(cx, cy);
    this.gridOverlay.querySelectorAll('.grid-cell').forEach((c, i) => c.classList.toggle('highlight', i === idx));
  }
  _clearGridHighlight() { this.gridOverlay.querySelectorAll('.grid-cell').forEach(c => c.classList.remove('highlight')); }

  _snapToGrid(winId, cx, cy) {
    let idx = this._getGridCell(cx, cy);
    // a release OUTSIDE every cell (over the taskbar, past an edge) takes the cell nearest the pointer — it used to take none
    // and the free drag's place stood: a window buried under the taskbar (lane desktop-small P2-1, PURE releasePoint)
    if (idx < 0 && this.grid) { const p = releasePoint({ x: cx, y: cy }, this.workspace.getBoundingClientRect()); idx = this._getGridCell(p.x, p.y); }
    if (idx < 0) return;
    const win = this.windows.get(winId); if (!win) return;
    this._positionToCell(win, idx, true);
    this._captureGridBounds(win); // Track as proportional bounds
  }

  snapActiveToCell(cellIdx) {
    const win = this.windows.get(this.activeWindowId);
    if (!win || !this.grid) return;
    const totalCells = this.grid.rows * this.grid.cols;
    if (cellIdx < 0 || cellIdx >= totalCells) return; // bounds check
    this._snapsFree(win);
    this.witnessGeometry(win.id); // command mode's digits — the user's act (verify r5 ③)
    this._positionToCell(win, cellIdx, true);
    setTimeout(() => this._captureGridBounds(win), 250);
  }

  // Snap a window to half the workspace without changing the grid
  snapToHalf(winId, side) {
    const win = this.windows.get(winId); if (!win) return;
    this.witnessGeometry(winId); // command mode's ← → ↑ ↓ — the user's act (verify r4 ③: a record deferred under the cooldown snapped it back)
    const r = { width: this.workspace.offsetWidth, height: this.workspace.offsetHeight }, g = 4; // layout px (F1)
    const el = win.element;
    const zones = {
      left:   { left: g, top: g, width: r.width / 2 - g * 1.5, height: r.height - g * 2 },
      right:  { left: r.width / 2 + g / 2, top: g, width: r.width / 2 - g * 1.5, height: r.height - g * 2 },
      top:    { left: g, top: g, width: r.width - g * 2, height: r.height / 2 - g * 1.5 },
      bottom: { left: g, top: r.height / 2 + g / 2, width: r.width - g * 2, height: r.height / 2 - g * 1.5 },
    };
    const z = zones[side]; if (!z) return;
    this._snapsFree(win); this._glideTo(win, z, g); // a half smaller than the window's minimum: slid inside (inc-muhmqvzf-jodk)
    win.isMaximized = false;
    setTimeout(() => { el.classList.remove('snap-animating'); if (win.onResize) win.onResize(); this._captureGridBounds(win); if (win._tabChain) this._syncChainBounds(win._tabChain); }, 220);
  }

  _showGridRangeHighlight(startIdx, endIdx) {
    const { cols } = this.grid;
    const r1 = Math.floor(startIdx / cols), c1 = startIdx % cols;
    const r2 = Math.floor(endIdx / cols), c2 = endIdx % cols;
    const minR = Math.min(r1, r2), maxR = Math.max(r1, r2);
    const minC = Math.min(c1, c2), maxC = Math.max(c1, c2);
    this.gridOverlay.querySelectorAll('.grid-cell').forEach((cell, i) => {
      const cr = Math.floor(i / cols), cc = i % cols;
      cell.classList.toggle('highlight', cr >= minR && cr <= maxR && cc >= minC && cc <= maxC);
    });
  }

  _snapToGridRange(winId, startIdx, endIdx) {
    const win = this.windows.get(winId); if (!win || !this.grid) return;
    const { rows, cols } = this.grid;
    const r1 = Math.floor(startIdx / cols), c1 = startIdx % cols;
    const r2 = Math.floor(endIdx / cols), c2 = endIdx % cols;
    const minR = Math.min(r1, r2), maxR = Math.max(r1, r2);
    const minC = Math.min(c1, c2), maxC = Math.max(c1, c2);

    const r = { width: this.workspace.offsetWidth, height: this.workspace.offsetHeight }, g = 4; // layout px (F1)
    const cw = (r.width - g * (cols + 1)) / cols;
    const ch = (r.height - g * (rows + 1)) / rows;

    const el = win.element;
    this._glideTo(win, { left: g + minC * (cw + g), top: g + minR * (ch + g), width: (maxC - minC + 1) * (cw + g) - g, height: (maxR - minR + 1) * (ch + g) - g }, g); // slid inside (inc-muhmqvzf-jodk)
    win.isMaximized = false;
    setTimeout(() => { el.classList.remove('snap-animating'); if (win.onResize) win.onResize(); this._captureGridBounds(win); if (win._tabChain) this._syncChainBounds(win._tabChain); }, 220);
  }

  _positionToCell(win, idx, animate) {
    if (!this.grid) return;
    const r = { width: this.workspace.offsetWidth, height: this.workspace.offsetHeight }, g = 4; // layout px (F1)
    const { rows, cols } = this.grid;
    const row = Math.floor(idx / cols), col = idx % cols;
    const cw = (r.width - g * (cols + 1)) / cols, ch = (r.height - g * (rows + 1)) / rows;
    const el = win.element;
    // a cell smaller than the window's minimum: the window overlaps its neighbour and, in the last column / row, slides
    // back inside — the owner's Chrome in the right third of a 1×3 grid (inc-muhmqvzf-jodk)
    const cell = { left: g + col * (cw + g), top: g + row * (ch + g), width: cw, height: ch };
    if (animate) this._glideTo(win, cell, g); else this._placeWindow(win, cell, g);
    win.isMaximized = false;
    if (animate) setTimeout(() => { el.classList.remove('snap-animating'); if (win.onResize) win.onResize(); }, 220);
    else if (win.onResize) win.onResize();
  }

  /** A press anywhere in a window. In a SPLIT host the press may land in the
   *  OTHER pane: that pane becomes the focused tab (`chain.active`, the strip's
   *  focus mark, `activeWindowId`) — before split tabs v2 a click in either pane
   *  focused the HOST whichever pane it hit, so the keyboard, command mode and
   *  the window menu acted on the wrong tab (inc-muhfb5al-jzk6 reader, M7). */
  _focusFromPointer(win, e) {
    const ch = win._tabChain;
    if (ch && ch.tabs[0] === win.id) {
      const pane = ch.layout === 'split' && ch.split && e && e.target && e.target.closest ? e.target.closest('.window-content.tab-split-pane') : null;
      const paneWin = pane ? ch.tabs.map((id) => this.windows.get(id)).find((w) => w && w.content === pane) : null;
      // PURE pressTab: the displayed pane under the pointer, else the tab ON SHOW — the title bar's own area keeps it,
      // and in a TABS group a press into the shown guest (its content lives in this element) names THAT guest, never
      // the hidden host (inc-muiq348r-jwb5: the phone's title, highlight and close button then acted on the host)
      const target = pressTab(ch, paneWin ? paneWin.id : null);
      if (target && target !== win.id && this.windows.has(target)) return this.focusWindow(target); // a guest: focusWindow raises the host on that tab
      if (ch.tabs[ch.active] !== win.id) this.switchTab(ch, 0); // the host's own pane of a split
    }
    this.focusWindow(win.id);
  }

  /** THE USER NAMED THIS WINDOW — show it AS ITSELF (inc-muiq348r-jwb5, the owner on a phone:
   *  "我在手机上怎么切换不到 vibespace 大开发这个 session？"). focusWindow raises a FRAME: for a tab
   *  group's HOST it never switched the group's tab (only a guest's focus did), so every door that
   *  named a host whose group showed a guest — the phone switcher's row, a sidebar card, the palette,
   *  the window list, go-to — changed nothing on screen while the title and the highlight said it did.
   *  This is the ONE door for "the user named a window": the member's own tab is shown (PURE
   *  revealTab — the host is a tab like any other; switchTab persists + broadcasts it exactly as a
   *  tab click, and never drags a partner pane on the phone), a minimized group is restored, the
   *  frame is raised. NOT for a press on the frame (`_focusFromPointer` keeps the tab on show) and
   *  NOT for a machine path: `replay` (a layout replay / remote apply — the record's `active`
   *  decides) only raises, as before. THE DESKTOP IS A HIDER TOO (userW inc-muv3qfo7-96tm: the Outbox
   *  button "did nothing" — its window was on another desktop): a frame on another desktop is gone to
   *  FIRST through this client's one switch door (dm.switchTo — the previews', Ctrl+\'s and the phone's
   *  desktop tabs' path; the active desktop is per client, nothing broadcast), the Stage asked through
   *  PURE revealDesktop; a reveal that cannot land says where the window is. `raise: false` = choose its
   *  tab only (Locate — a window found on ANOTHER desktop: its group shows it when the user goes there,
   *  the user is never moved). The census in test-architecture §62 holds every user-named call site
   *  (and every singleton's re-open, §62c) to this door. */
  /** WHO IS SHOWN IN A FRAME WITH A SEAT (./tab-group.js _seatOf): the frame named by itself is that one window with whoever sits in it, and showing it moves nobody out of the seat → the id of the one who sits there now, else `id` */
  _whoSits(id) { const w = this.windows.get(id), c = w && w._seat && w._tabChain; return c && c.tabs[0] === id && c.active > 0 ? c.tabs[c.active] : id; }
  revealWindow(id, { replay = false, raise = true, press = raise && !replay, _switched = false } = {}) {   // `press`: false where a reveal is no person's (the pages follow a resume) — row B-0577
    id = this._whoSits(id); const win = this.windows.get(id); if (!win) return false;
    if (press && this.seated?.(win)) this._seatOf(win._tabChain).front?.();   // …who sits in a team's window comes on show there, whichever part of it stood in front (row B-5418); a record's reveal turns nothing
    if (press) becomesPersons(win);   // …the person named it: what it asks from here on is theirs, and what it asked before is asked again
    // A REPLAY RAISES ONLY WHAT IS ON SHOW (B-2dbe — the storm r8 acceptance: a replay's raise of a window its desktop hides left
    // activeWindowId on it, and Ctrl+\ x acted on a window nobody saw); a PERSON's reveal goes there first (below) — the raise of a
    // window whose switch is still queued must stay (it is in front when that switch lands)
    if (replay) { if (!(win._hiddenByDesktop && !this._app?.stage?.isActive)) this.focusWindow(id); return true; }
    const ch = win._tabChain;
    const frame = (ch && this.windows.get(ch.tabs[0])) || win, dm = this._app?.desktopManager, stage = this._app?.stage;
    const go = dm ? revealDesktop({ raise, desktopId: frame._desktopId || null, activeId: dm.activeDesktopId, stageId: STAGE_ID, stageActive: !!stage?.isActive, stageEnabled: !!stage?.enabled,
      stageKind: stageWindowKind({ type: frame.type, isPlaceholder: !!frame._isStagePlaceholder, onStage: !!frame._onStage, desktopId: frame._desktopId }, STAGE_ID), intercept: !!stage?.shouldIntercept?.(win), switched: _switched }) : { act: 'none' };
    if (go.act === 'switch') {   // the window HELD, its id read when the switch lands (r2355: a switch takes kept rows back by re-keying — rekeyWindow)
      Promise.resolve(go.to === STAGE_ID ? stage.enter() : dm.switchTo(go.to)).then(() => this.revealWindow(win.id, { raise, press, _switched: true }), () => this.revealWindow(win.id, { raise, press, _switched: true }));
      return true;
    }
    if (go.act === 'tell') {
      const desk = frame._desktopId === STAGE_ID ? t('Stage') : (dm.desktops || []).find((d) => d.id === frame._desktopId)?.name || frame._desktopId;
      showToast(t('“{window}” is on “{desktop}”', { window: windowTitle(win), desktop: desk }), { type: 'info', duration: 5000 });
    }
    const i = revealTab(ch, id);
    if (!raise) {
      // choose its tab only (Locate of a window on ANOTHER desktop): the ACTIVE window stays what it was — switchTab
      // names the tab it shows as the active window, and that window is not on this screen (verify r1: Ctrl+\ x would
      // have closed a window on another desktop, the taskbar and the phone title named one nobody could see)
      const prev = this.activeWindowId;
      if (i >= 0) this.switchTab(ch, i);
      if (this.activeWindowId !== prev) { this.activeWindowId = prev; this.syncHiddenViews(); this._notify(); }
      return true;
    }
    if (i >= 0) this.switchTab(ch, i);
    const host = (ch && this.windows.get(ch.tabs[0])) || win;
    // the stage materializes FRAMES: a group member goes on stage as its host (a member's own element is never displayed)
    const focusId = ch && host.id !== id && this._app?.stage?.shouldIntercept?.(win) ? host.id : id;
    if (host.isMinimized) { this.witnessGeometry(focusId); this.restore(focusId); } // the user named it: its restore is the user's act (verify r4 ③)
    else this.focusWindow(focusId);
    this._bringBack?.(host); // a named window whose title bar is out of reach comes back INSIDE, not only raised (lane desktop-small P2-1)
    return true;
  }

  /** A window element's box (layout px) as its inline px say — what a drop / a placement WROTE (a snap's transition is still
   *  mid-flight in offsetLeft); else as laid out (_layoutBoxOf). */
  _inlineBoxOf(el) {
    const px = (v) => (/^-?\d+(\.\d+)?(e-?\d+)?px$/.test(String(v || '')) ? parseFloat(v) : NaN);
    const b = { left: px(el.style.left), top: px(el.style.top), width: px(el.style.width), height: px(el.style.height) };
    if (!Object.values(b).every(Number.isFinite)) return this._layoutBoxOf(el);
    if (el.offsetWidth > b.width) b.width = el.offsetWidth; // a CSS minimum wider than the inline size (the .window floor)
    return b;
  }
  /** THE RELEASE'S LAST WORD (lane desktop-small — P2-1 of the small-viewport walk: a Quad drag released over the taskbar
   *  left the window at y 553 of a 556 px workspace): the window keeps RELEASE_KEEP (80×32) of its title bar inside the
   *  workspace — PURE releaseBox, moved never resized. Asked at the end of every drop that leaves the window placed (the
   *  title-bar drag's snap / grid cell / free drop, the tab tear-off's), at every workspace reflow (this client's fit:
   *  never captured nor announced) and at the end of every resize (`dir` = its edge — r2 ③: PURE resizeRelease, the dragged
   *  edge stops at the top). A maximized window, the phone layout, a workspace not laid out: as is. */
  _keepReachable(win, dir = null) {
    if (!win || win.isMaximized || win._hiddenByDesktop || this._mobileLayout()) return false;
    const b = this._inlineBoxOf(win.element), ws = this._workspaceBox();
    if (!b || !ws) return false;
    const k = dir ? resizeRelease(b, ws, dir, this._barKeep(win), this._ownMinOf(win)) : releaseBox(b, ws, this._barKeep(win));
    if (!k.moved) return false;
    win.element.style.left = k.left + 'px'; win.element.style.top = k.top + 'px';
    if (dir) win.element.style.height = k.height + 'px';
    return true;
  }
  /** RELEASE_KEEP of the TITLE BAR, as the window's box must keep it: the bar sits inside the window's border. */
  _barKeep(win) {
    const read = this._go?.bars?.get(win); if (read) return read;   // …read before the first write of this act
    const el = win.element, bx = el.clientLeft || 0, by = el.clientTop || 0;
    return { w: RELEASE_KEEP.w + 2 * bx, h: RELEASE_KEEP.h + by };
  }
  /** A NARROW TITLE BAR (lane desktop-small P2-6 — the window buttons are 24×24 and 4 px apart now, 19 px more than the
   *  20 / 3 px row): under NARROW_TITLE_PX «Covers {n} windows» steps aside (style.css `.titlebar-narrow` — its act is the
   *  title menu's «Switch window»), so a narrow window's title and a split group's tabs (their doors) keep the room they
   *  had. ONE ResizeObserver over every title bar; a window's bar is unobserved when the window closes. Its own field —
   *  `_titleRO` is the tab-group mixin's (the split tail's observer: sharing the name silenced it, test-split-ux). */
  _observeTitleWidth(win) {
    if (typeof ResizeObserver !== 'function' || !win || !win.titleBar) return;
    if (!this._narrowTitleRO) {
      this._narrowTitleRO = new ResizeObserver((entries) => {
        for (const en of entries) { const bar = en.target, w = bar.offsetWidth, narrow = w > 0 && w < NARROW_TITLE_PX; if (bar.classList.contains('titlebar-narrow') !== narrow) bar.classList.toggle('titlebar-narrow', narrow); }
      });
    }
    this._narrowTitleRO.observe(win.titleBar);
    win._listenerCtl?.signal?.addEventListener?.('abort', () => this._narrowTitleRO.unobserve(win.titleBar), { once: true });
  }
  /** Can the person reach this window's title bar (the release's rule)? Nothing to reach — minimized, maximized, hidden,
   *  the phone layout, an unknown id — reads true (nothing to recover). The taskbar tile asks it before its minimize. */
  isReachable(id) {
    const w = this.windows.get(id), win = (w && w._tabChain && this.windows.get(w._tabChain.tabs[0])) || w;
    if (!win || win.isMinimized || win.isMaximized || win._hiddenByDesktop || win._hiddenByStage || this._mobileLayout()) return true;
    const b = this._inlineBoxOf(win.element), ws = this._workspaceBox();
    return !b || !ws || reachableBox(b, ws, this._barKeep(win));
  }
  /** THE RECOVERY LOOP (lane desktop-small P2-1 — a buried window's tile, clicked twice, minimized it and restored it to
   *  the same buried place; its window-list row only raised it): a window the person NAMED (every revealWindow door — the
   *  taskbar tile, the window list, the palette, a sidebar card) whose title bar is out of reach is brought wholly inside
   *  the workspace (PURE insideBox) — witnessed as the user's act, its grid bounds captured, the layout told. A reachable
   *  window (one the person left hanging partly off) stays where it is. */
  _bringBack(win) {
    if (!win || win.isMaximized || win.isMinimized || win._hiddenByDesktop || win._hiddenByStage || this._mobileLayout()) return false;
    const b = this._inlineBoxOf(win.element), ws = this._workspaceBox();
    if (!b || !ws || reachableBox(b, ws, this._barKeep(win))) return false;
    const k = insideBox(b, ws);
    if (!k.moved) return false;
    this.witnessGeometry(win.id);
    win.element.style.left = k.left + 'px'; win.element.style.top = k.top + 'px';
    if (win.gridBounds) this._captureGridBounds(win);
    if (win._tabChain) this._syncChainBounds(win._tabChain);
    if (win.onMoved) { try { win.onMoved(); } catch {} }
    this._scheduleOverlapUpdate(); this._notify();
    return true;
  }

  /** lane agent-window-no-steal (an agent's action may PLACE a window; only a person's action may FOCUS one): stack `id`'s
   *  frame directly UNDER the active window's frame — the person's window stays on top, focused, its caret where it was. No
   *  active window (an empty desk) ⇒ nothing to go under. Never focuses, never switches a desktop. */
  placeBehind(id) {
    const win = this.windows.get(id); if (!win) return false;
    const frameOf = (w) => (w && w._tabChain && this.windows.get(w._tabChain.tabs[0])) || w;
    const frame = frameOf(win), top = frameOf(this.windows.get(this.activeWindowId));
    if (!top || top === frame) return false;
    const z = parseInt(top.element.style.zIndex, 10) || 1;
    frame.element.style.zIndex = String(Math.max(1, z - 1));
    top.element.style.zIndex = String(Math.max(z, 2)); // the active frame keeps the higher number (a 1 would tie)
    frame.element.classList.remove('window-active', 'highlight-subtle', 'highlight-strong');
    this._scheduleOverlapUpdate?.();
    return true;
  }
  /** The quiet "it is there" of a window a non-human placed: its taskbar entry (and the phone's title) pulses, then keeps an
   *  accent mark until the person focuses it (focusWindow clears it) — no toast, no For-you. */
  markArrived(id) {
    const win = this.windows.get(id); if (!win) return;
    win.element.classList.add('window-arrived');
    this._notify();
  }

  // ── Layout Presets ──
  focusWindow(id, { _stageBypass = false } = {}) {
    const win = this.windows.get(id); if (!win) return;
    // Dynamic desktop (Stage): while the stage view is active, focusing a
    // session window MATERIALIZES it into the slot instead (the one choke
    // point every switch-to-session path funnels through — sidebar, taskbar,
    // palette, find/goto, createWindow's trailing focus). _stageBypass lets
    // the stage itself raise the hero without recursing.
    if (!_stageBypass && this._app?.stage?.shouldIntercept(win)) {
      this._app.stage.materialize(win);
      return;
    }
    this._mobileYieldSidebar();
    if (this.activeWindowId !== id) this._frontAt = performance.now();   // 主开发 r19332: when another window took the front (late-focus.js typedWindow)
    for (const tid of (win._tabChain ? win._tabChain.tabs : [win.id])) this.windows.get(tid)?.element.classList.remove('window-arrived'); // the person came to it — its group's frame shows it (markArrived)
    // If this window is a grouped guest, focus the host and switch to this tab
    if (win._tabChain && win._tabChain.tabs[0] !== win.id) {
      const idx = win._tabChain.tabs.indexOf(win.id);
      if (idx >= 0) this.switchTab(win._tabChain, idx);
      const hostId = win._tabChain.tabs[0];
      const host = this.windows.get(hostId);
      if (host) {
        this.windows.forEach(w => w.element.classList.remove('window-active', 'highlight-subtle', 'highlight-strong'));
        host.element.style.zIndex = this.zIndex++; host.element.classList.add('window-active'); this._scheduleOverlapUpdate?.();
        const intensity = this._settings?.get('window.activeHighlightIntensity') ?? 'normal';
        if (intensity === 'subtle') host.element.classList.add('highlight-subtle');
        else if (intensity === 'strong') host.element.classList.add('highlight-strong');
      }
      this.seenWhole?.(win, { front: true }); this.activeWindowId = id; this.syncHiddenViews(); this._notify();
      return;
    }
    this.windows.forEach(w => w.element.classList.remove('window-active', 'highlight-subtle', 'highlight-strong'));
    if (this.zIndex > 9000) this._normalizeZIndices();
    win.element.style.zIndex = this.zIndex++; win.element.classList.add('window-active'); this._scheduleOverlapUpdate?.();   // (who covers whom is another now)
    const intensity = this._settings?.get('window.activeHighlightIntensity') ?? 'normal';
    if (intensity === 'subtle') win.element.classList.add('highlight-subtle');
    else if (intensity === 'strong') win.element.classList.add('highlight-strong');
    this.seenWhole?.(win, { front: true }); this.activeWindowId = id; this.syncHiddenViews(); this._notify();
  }
  /** TELL EVERY CHAT VIEW WHICH HIDERS HOLD ITS WINDOW OFF-SCREEN (inc-mu6bfv1t-4drq,
   *  owner: "每次手机上切对话都会滚到对话历史里"). The desktop model suspends a hidden
   *  view (visibility:hidden, desktop-manager); the three display:none hiders
   *  this manager owns — the mobile inactive window, a grouped guest's hidden
   *  tab, a minimized window — never did, and display:none also ZEROES the
   *  scroller's scrollTop: the view then read "scrolled to the top, no input",
   *  unpinned, paged history in and trimmed the live tail (captured 3/3
   *  windows). ONE derivation (src/lib/view-visibility.js) over the classes
   *  this manager writes, called at every site that changes them (focus, tab
   *  switch, minimize/restore, a view registering, the breakpoint flipping);
   *  the view keeps a reason SET so every hider composes.
   *  inc-munl8jkl-gaih: the SAME derivation now also owns the element's marks
   *  (visibility / pointer-events / aria-hidden / a chat's content-visibility)
   *  and the two visibility hiders' reasons (a desktop, the Stage) — see
   *  setWindowHidden / _deriveHiders below. */
  syncHiddenViews() {
    const mobile = this._mobileLayout();
    for (const w of this.windows.values()) this._deriveHiders(w, mobile);
  }

  /** THE ONE DOOR A VISIBILITY HIDER USES (inc-munl8jkl-gaih, 2026-09-30, userW: a conversation brought onto the Stage
   *  from another desktop came up as an empty box that ignored clicks). A desktop that goes off screen, the Stage that
   *  parks or borrows a window — each only ADDS or REMOVES its reason here (`{desktop, stage}`, a key left out is left
   *  as it is); every mark on the element and the ChatView's suspension is then DERIVED, for the window's whole frame
   *  (a tab chain's members are drawn by its host). Before, each hider wrote the marks itself and the Stage's show
   *  forgot the desktop's content-visibility: the whole window, title bar included, went undrawn. test-stage-visibility
   *  holds every writer of the flags and of content-visibility / aria-hidden on a window to this door and the one
   *  derivation, by name. */
  setWindowHidden(win, reasons = {}) {
    if (!win) return;
    if (reasons && Object.prototype.hasOwnProperty.call(reasons, 'desktop')) win._hiddenByDesktop = !!reasons.desktop;
    if (reasons && Object.prototype.hasOwnProperty.call(reasons, 'stage')) win._hiddenByStage = !!reasons.stage;
    if (win._hiddenByDesktop || win._hiddenByStage) heightBack(win.element);   // r19315: a lent height ends here
    this.syncFrameHiders(win);
  }

  /** Re-derive one window's FRAME: the window and every member of the chain it shows in (a guest's content lives in
   *  its host's element, so a host's hider is its guests' hider). */
  syncFrameHiders(win) {
    if (!win) return;
    const mobile = this._mobileLayout();
    const ch = win._tabChain;
    const frame = [win, ...(ch && Array.isArray(ch.tabs) ? ch.tabs.map((id) => this.windows.get(id)) : [])];
    const seen = new Set();
    for (const w of frame) { if (w && !seen.has(w)) { seen.add(w); this._deriveHiders(w, mobile); } }
  }

  /** THE ONE DERIVATION of a window's hidden state: its reason set (view-visibility.js hiddenReasons — the FRAME's
   *  desktop / Stage / minimized flags, a guest being drawn through its host; the narrow layout; its own tab) → the
   *  element's marks (PURE windowMarks) and the ChatView's per-reason suspension. Nobody else writes those marks. */
  _deriveHiders(w, mobile = this._mobileLayout()) {
    if (!w) return null;
    const top = (w._tabChain && this.windows.get(w._tabChain.tabs[0])) || w; // a guest is displayed through its host
    // §4.6: on the narrow layout a split shows only its focused pane (CSS) — the other pane is a hidden tab
    const narrowHidden = !!(mobile && w._tabChain && w._tabChain.layout === 'split' && !displayedPanes(w._tabChain, { narrow: true }).includes(w.id));
    const reasons = hiddenReasons({
      desktop: !!top._hiddenByDesktop,
      stage: !!top._hiddenByStage,
      mobile,
      active: !!(top.element?.classList?.contains('window-active') || top.element?.classList?.contains('phone-pane')), // lane phone-six: a split's other pane is drawn too
      tabHidden: !!w.content?.classList?.contains('tab-hidden') || narrowHidden,
      minimized: !!top.isMinimized,
    });
    this._applyHiderMarks(w, windowMarks(reasons, { type: w.type }));
    const off = HIDE_REASONS.some((r) => reasons[r]);
    if (w._offScreen && !off) shownByPress(this._app, w);   // row B-0577: its tab, its desktop, its place in the task bar pressed — before its view is told it shows, so the show asks as the person
    if (off !== !!w._offScreen) this._marksOf(w, !off);
    w._offScreen = off;
    const sess = this._app?.sessions?.get(w.id);
    if (sess && typeof sess.setHidden === 'function') {
      for (const r of HIDE_REASONS) { try { sess.setHidden(r, reasons[r]); } catch { } }
    }
    return reasons;
  }

  /** WORDS MARKED IN A WINDOW THAT GOES OUT OF SIGHT ARE LET GO, AND GIVEN BACK AS IT IS SHOWN AGAIN (主开发 r19456 (3), r19511). The browser looks for the drawn
   *  place of a selection's ends in every frame, and where they are drawn no more it walks for them: a few words marked in a long chat, left on another
   *  desktop, slowed the pointer everywhere. A box and an editor keep their own (the browser takes the focus out of a hidden one by itself). Not given back
   *  where words were marked elsewhere meanwhile, where the person stands in a box, or where the text is drawn anew */
  _marksOf(w, shown) {
    const sel = typeof document !== 'undefined' && typeof document.getSelection === 'function' ? document.getSelection() : null, kept = w._marksKept; if (!sel) return;
    const boxed = (n) => !!(n && (n.nodeType === 1 ? n : n.parentElement)?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])'));
    if (shown) {
      w._marksKept = null;
      if (kept && !this._markedNow() && !boxed(document.activeElement) && kept[0].isConnected && kept[2].isConnected) try { sel.setBaseAndExtent(...kept); if (this._go) this._go.marked = kept; } catch { /* its text is a shorter one now */ }
      return;
    }
    const marked = this._markedNow();
    if (marked && w.content?.contains?.(marked[0]) && w.content.contains(marked[2]) && !boxed(marked[0]) && !(w.content.contains(document.activeElement) && boxed(document.activeElement))) {
      w._marksKept = marked;
      sel.removeAllRanges(); if (this._go) this._go.marked = null;
    }
  }

  /** Write the derived marks where the element differs (a stray mark is healed, an equal one is not touched — no
   *  style / accessibility invalidation for nothing). A window under a live title-bar drag LENDS its visibility and
   *  pointer-events to the drag's preview ghost (the drag over a desktop preview hides it and gives them back at the
   *  drop): a derivation that finds it shown never takes them back mid-drag. */
  _applyHiderMarks(w, m) {
    const el = w.element; if (!el || !el.style) return;
    const lent = !m.ariaHidden && !!el.classList?.contains?.('dragging');
    if (!lent) {
      if ((el.style.visibility || '') !== m.visibility) el.style.visibility = m.visibility;
      if ((el.style.pointerEvents || '') !== m.pointerEvents) el.style.pointerEvents = m.pointerEvents;
    }
    if ((el.style.contentVisibility || '') !== m.contentVisibility) el.style.contentVisibility = m.contentVisibility;
    const has = (name) => typeof el.getAttribute === 'function' && el.getAttribute(name) != null, undrawn = m.contentVisibility === 'hidden';
    if (has('data-undrawn') !== undrawn) undrawn ? el.setAttribute('data-undrawn', '') : el.removeAttribute('data-undrawn');   // style.css: what is inside an undrawn chat keeps its own visibility, so its return restyles the frame alone
    const aria = typeof el.getAttribute === 'function' && el.getAttribute('aria-hidden') === 'true';
    if (aria !== m.ariaHidden) {
      if (m.ariaHidden) el.setAttribute('aria-hidden', 'true'); // 2.369.144: a hidden window is not in the accessibility tree
      else el.removeAttribute('aria-hidden');
    }
  }

  // Move mode: window attaches to cursor, click to place (for recovering off-screen windows)
  startMoveMode(id) {
    const win = this.windows.get(id); if (!win) return;
    if (win.isMinimized) { this.witnessGeometry(id); this.restore(id); }
    this.focusWindow(id);
    const el = win.element;

    // lane ui-needs-a-button (window-manager-1): Esc puts the window back EXACTLY as it was — its style and its maximized / snapped state
    const before = { css: el.style.cssText, isMaximized: win.isMaximized, _isSnapped: win._isSnapped };
    // Restore from maximized state (same as normal drag-out-of-maximize)
    if (win.isMaximized && win.prevBounds) {
      win.isMaximized = false; Object.assign(el.style, this._sizeBack(win.prevBounds));
    }
    // Restore from snapped state
    if (win._isSnapped && win._preSnapBounds) {
      Object.assign(el.style, this._sizeBack(win._preSnapBounds)); win._isSnapped = false;
    }
    if (win.onResize) win.onResize();

    // Full-screen overlay blocks all other interaction during move
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99998;cursor:move';
    // lane ui-needs-a-button (window-manager-1): the mode SAYS what it is and how it ends (it was a silent overlay — no hint, no Esc)
    // reader follow-up #12: …and its «Cancel» is a button every input can press (a touch tablet has no Esc) — it does what Esc does
    const hint = document.createElement('div');
    hint.className = 'move-mode-hint';
    hint.setAttribute('role', 'status');
    const hintWords = document.createElement('span');
    hintWords.textContent = t('Moving the window: move the mouse to place it, click to drop it, Esc cancels');
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button'; cancelBtn.className = 'mounts-btn need-door move-mode-cancel'; cancelBtn.textContent = t('Cancel');
    hint.append(hintWords, cancelBtn);
    overlay.appendChild(hint);
    document.body.appendChild(overlay);
    el.style.zIndex = '99999'; // above overlay
    el.style.pointerEvents = 'none';

    const wr = this.workspace.getBoundingClientRect();
    // rAF-coalesced like every other drag path (project invariant): raw
    // mousemove fires at pointer rate and this handler interleaves layout
    // reads (offsetWidth/offsetLeft) with style writes — uncoalesced it
    // thrashed layout at up to 1000Hz (audit round-3). The preview rect is
    // resolved ONCE per move session, not per event.
    const srcRect = document.querySelector(`.desktop-preview.active .desktop-preview-win[data-win-id="${win.id}"]`);
    const srcBefore = srcRect ? { left: srcRect.style.left, top: srcRect.style.top } : null;   // a cancel puts the preview's rect back too
    let pendingEv = null, rafId = null;
    const processMove = () => {
      rafId = null;
      const e = pendingEv; if (!e) return;
      pendingEv = null;
      const w = el.offsetWidth || parseInt(el.style.width) || 350;
      // workspace-relative (pre-existing 2.100.3-class bug, review-flagged:
      // absolute clientX dropped the window a sidebar-width right)
      el.style.left = ((e.clientX - wr.left) / uiScale() - w / 2) + 'px';
      el.style.top = ((e.clientY - wr.top) / uiScale() - 15) + 'px';
      // Live-update desktop preview rect (layout-px ratio — see the drag note)
      const mwW = this.workspace.offsetWidth, mwH = this.workspace.offsetHeight;
      if (mwW > 0 && mwH > 0 && srcRect) {
        srcRect.style.left = ((el.offsetLeft / mwW) * 100) + '%';
        srcRect.style.top = ((el.offsetTop / mwH) * 100) + '%';
      }
    };
    const onMove = (e) => {
      pendingEv = e;
      if (!rafId) rafId = requestAnimationFrame(processMove);
    };
    const onClick = (e) => {
      if (e && e.target && typeof e.target.closest === 'function' && e.target.closest('.move-mode-cancel')) return;   // the Cancel button's own press
      e.preventDefault();
      e.stopImmediatePropagation();
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      pendingEv = null;
      overlay.remove();
      el.style.pointerEvents = '';
      el.style.zIndex = this.zIndex++;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mousedown', onClick, true);
      document.removeEventListener('keydown', onKey, true);
      this.witnessGeometry(win.id); // the placement click is the user's act (verify r4 ③)
      this._captureGridBounds(win);
      this._notify();
    };
    // Esc and «Cancel»: ONE end — the window back EXACTLY as it was, and its desktop-preview rect (processMove moved it live)
    const cancel = () => {
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      pendingEv = null;
      overlay.remove();
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mousedown', onClick, true);
      document.removeEventListener('keydown', onKey, true);
      el.style.cssText = before.css; win.isMaximized = before.isMaximized; win._isSnapped = before._isSnapped;   // back where it was
      if (srcRect && srcBefore) { srcRect.style.left = srcBefore.left; srcRect.style.top = srcBefore.top; }
      el.style.pointerEvents = '';
      if (win.onResize) win.onResize();
      this._notify();
    };
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault(); e.stopImmediatePropagation();
      cancel();
    };
    cancelBtn.onclick = (e) => { if (e) { e.preventDefault(); e.stopPropagation(); } cancel(); };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mousedown', onClick, true);
    document.addEventListener('keydown', onKey, true);
  }

  toggleMaximize(id) {
    let win = this.windows.get(id); if (!win) return;
    // For grouped guests, operate on host
    if (win._tabChain && win._tabChain.tabs[0] !== win.id) {
      win = this.windows.get(win._tabChain.tabs[0]);
      if (!win) return;
    }
    if (win.fixedSize && !win.isMaximized) return; // lane app-fit-fixed: a window whose app fixed its size is never maximized
    const el = win.element;
    if (win.isMaximized) {
      // the restored box through the ONE placement (inc-muhmqvzf-jodk): a pre-maximize zone below the window's minimum
      // (a bottom half, a grid cell) slides inside instead of hanging past the workspace; a non-px box as it was
      // the box is OURS, kept through the maximize on the workspace of THAT moment (its `ws`), never the person's drop
      // (r2, the verifier's MAJOR): a workspace that changed meanwhile (the sidebar opened) carries it to the one of
      // now — the same fractions, where the reflow put a visible twin — before the ONE placement; the stale px hung a
      // right third of 1876 px at left 1252 on a 1450 px workspace, 422 CSS px past it, then cascaded through the
      // captured fractions. The same workspace (or an older record without one): the px exactly as stored. One that came
      // with a record is the record's shares of the workspace of now (window-min-size.js frameBox)
      const p = win.prevBounds, box = frameBox(p, this._workspaceBox());
      if (box) this._placeWindow(win, box, 4);
      else { el.style.left=p.left; el.style.top=p.top; el.style.width=p.width; el.style.height=p.height; }
      win.isMaximized = false;
    }
    else { win.prevBounds=this._frameNow(win); el.style.left='0';el.style.top='0';el.style.width='100%';el.style.height='100%'; win.isMaximized = true; }
    setTimeout(() => {
      if (win.onResize) win.onResize();
      this._captureGridBounds(win);
      if (win._tabChain) this._syncChainBounds(win._tabChain);
    }, 50); this._notify(); this._scheduleOverlapUpdate();
  }
  /** Is the ≤768px layout in force? (one lazily-built matchMedia, shared
   *  with syncHiddenViews so the two never disagree about the breakpoint) */
  _mobileLayout() {
    if (!this._hideMq && typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      try {
        this._hideMq = window.matchMedia(VC_PHONE_MEDIA);
        this._hideMq.addEventListener?.('change', () => this.syncHiddenViews());
      } catch { this._hideMq = null; }
    }
    return !!this._hideMq?.matches;
  }
  minimize(id) {
    let win = this.windows.get(id); if (!win) return;
    // For grouped guests, minimize the host
    if (win._tabChain && win._tabChain.tabs[0] !== win.id) {
      win = this.windows.get(win._tabChain.tabs[0]);
      if (!win) return;
    }
    win.element.style.display='none'; win.isMinimized=true;
    // ≤768px (docs/design-mobile-gaps.md #10/#23, verifier r2): the TRUTH is
    // kept on every client — `isMinimized` rides captureState, so the phone's
    // next layout save says min:true like the desktop that asked. (The r1
    // guard REFUSED the minimize here instead; the phone then carried
    // min:false and its next save RESTORED every window a desktop client had
    // minimized — measured across two CDP clients.) What the phone changes is
    // only what IT displays: `.window.window-active {display:flex !important}`
    // beats the inline display:none, so a minimized ACTIVE window must also
    // stop being active — show the most recently used remaining one (or
    // nothing), exactly closeWindow's rule. The switcher's Minimized section
    // is the restore path; a window that cannot be shown is still carried.
    if (this._mobileLayout() && win.element.classList.contains('window-active')) this._focusMostRecent(win.id);
    this.syncHiddenViews(); this._notify(); this._scheduleOverlapUpdate();
  }
  /** Focus the most recently used window that can be displayed (highest
   *  z-index; never a guest, a minimized one, or one hidden by a desktop or
   *  the stage) — the ONE rule closeWindow and the phone's minimize share.
   *  `excludeId` = the window that just left the screen (its class is
   *  cleared here so `.window-active` cannot keep it displayed ≤768px). */
  _focusMostRecent(excludeId = null) {
    const ex = excludeId ? this.windows.get(excludeId) : null;
    ex?.element.classList.remove('window-active', 'highlight-subtle', 'highlight-strong');
    this.activeWindowId = null;
    let best = null, bestZ = -1;
    for (const [wid, w] of this.windows) {
      if (wid === excludeId || w._hiddenByDesktop || w._hiddenByStage || w.isMinimized) continue;
      if (w._tabChain && w._tabChain.tabs[0] !== w.id) continue; // skip tab guests
      const z = parseInt(w.element.style.zIndex) || 0;
      if (z > bestZ) { best = wid; bestZ = z; }
    }
    const group = best && this.windows.get(best)._tabChain;
    if (!best) return;
    const tab = group ? group.tabs[group.active] ?? best : best;   // a group comes to the front as the tab on show: named by its frame, its hidden first tab was the active window (a close, a phone's title, a tab's keys went there)
    this.focusWindow(tab !== best && this._app?.stage?.shouldIntercept?.(this.windows.get(tab)) ? best : tab);   // …but on the Stage by its frame, where that tab is a conversation: a close brings none there as its hero
  }
  restore(id) {
    let win = this.windows.get(id); if (!win) return;
    // For grouped guests, restore the host
    if (win._tabChain && win._tabChain.tabs[0] !== win.id) {
      win = this.windows.get(win._tabChain.tabs[0]);
      if (!win) return;
    }
    win.element.style.display=''; win.isMinimized=false; this.focusWindow(id); setTimeout(() => { if (win.onResize) win.onResize(); this._captureGridBounds(win); }, 50); this._scheduleOverlapUpdate();
  }
  /** Re-key a window to a different unique id (stage identity adoption: a
   *  session window created locally must CONVERGE onto the winId other
   *  clients/desktop records already use for that session — same precedent as
   *  the layout-restore ID remap; all UI references read winInfo.id live).
   *  Safe only for chain-less windows; returns false when it can't rekey. `inChain` (lane phone-resume-keeps-layout r3 C3 — a refused
   *  page's window that joined a tab group before the save takes its kept row's id): a member keeps its seat under the new id — every
   *  list of its chain names it, the strip is drawn again (its tabs' doors read the id they were drawn with). */
  rekeyWindow(oldId, newId, { inChain = false } = {}) {
    const win = this.windows.get(oldId);
    if (!win || !newId || newId === oldId || this.windows.has(newId) || (win._tabChain && !inChain)) return false;
    this.windows.delete(oldId);
    win.id = newId;
    this.windows.set(newId, win);
    if (this.activeWindowId === oldId) this.activeWindowId = newId; // the focused window keeps the focus under its new id (B-1d87: a person typing in it)
    this._app?._rekeyResumeMark?.(oldId, newId); // …and a resume's fence mark on it follows it (B-1d87's follow, r1377 (3))
    const c = win._tabChain;
    if (c) {
      const sw = (l) => { if (Array.isArray(l)) l.forEach((m, i) => { if (m === oldId) l[i] = newId; }); }; // in place: every member holds this chain
      for (const k of ['tabs', 'order', 'recent']) sw(c[k]);
      if (c.split && typeof c.split === 'object') for (const k of ['pair', 'left', 'right']) sw(c.split[k]);
      if (c._pulseTab && c._pulseTab.id === oldId) c._pulseTab.id = newId;
      this._renderTabBar?.(c);
      if (c.layout === 'split') this._applyChainLayout?.(c);
    }
    const sess = this._app?.sessions?.get(oldId);
    if (sess) { this._app.sessions.delete(oldId); this._app.sessions.set(newId, sess); }
    this.followIdChange(oldId, newId);   // r1793 / r1958: every open list and the phone's notes follow the new id (THE one rule, below)
    return true;
  }

  /** THE ONE RULE OF AN ID CHANGED IN PLACE (主开发 r1793 / r1958): the two roads that change a window's id in place — rekeyWindow
   *  (B-1d87's adoption, the Stage's) and layout.js's restore remap — call this AFTER the change (rekeyWindow: before the strip's
   *  rebuild, r2250 — a group button rebuilt then finds its open chooser by the new host id). Every open list's row that names
   *  the window by its stamp takes the new one (the phone's switcher rows; the desk's grouped chooser, «+N» and ⧉ rows), a grouped
   *  chooser opened for that host follows it (its title patch finds it by the host's id), and the phone's own notes follow
   *  (MobileNav.followRekey: the rows' waiting mark, the shown window, the split's pair). Every row's tap reads its window's id
   *  live, off the instance the change keeps — the stamp is what a patch and a press's «inside» test read. The STRIP is drawn again
   *  last (r2355): its tiles' and group buttons' handlers hold the ids they were built with, and its structure key is those ids — on
   *  BOTH roads (the remap drew nothing: a window a restore built after its batch kept a tile of its first id); inside a restore's
   *  batch (wm._restoring) the batch's one _notify draws it once at its end, never per window. */
  followIdChange(oldId, newId) {
    const o = String(oldId), n = String(newId);
    if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
      for (const row of document.querySelectorAll('.mobile-win-switcher [data-win-id], .overlap-switcher [data-win-id]')) if (row.dataset && row.dataset.winId === o) row.dataset.winId = n;
      for (const pop of document.querySelectorAll('.taskbar-group-chooser')) if (pop._chooser && pop._chooser.hostId === o) pop._chooser.hostId = n;
    }
    this._app?._mobileNav?.followRekey?.(o, n);
    if (!this._restoring) this._app?.updateTaskbar?.();   // r2355: the strip after the re-stamps (a group button rebuilt now finds its open chooser by the new host id — r2250)
  }
  /** A USER'S close of ONE window (a lone window's ✕, a tab ✕, the window menu, Ctrl+\\ x, the phone nav ✕; a WHOLE group's
   *  doors go through tab-group.js requestCloseGroup, which asks, then closes each member here — B-a67c): the window may answer
   *  first — `winInfo.onCloseRequest()` returning false keeps it (round 3 A2: a desktop-app window asks its APP to
   *  close, docs/design-desktop-apps-seamless §3.2). Programmatic closes (layout sync, a window closing itself) call
   *  closeWindow directly and are never vetoed. `opts.asked` = the person already answered a question that named this window
   *  (a group close's, which names what `winInfo.closeForGood()` reports — lane layout-stopped-window r4): a window that would
   *  ask the same question does not ask again. Returns true when the window closed. */
  requestClose(id, opts = {}) {
    const win = this.windows.get(id); if (!win) return false;
    if (this._app?._closeFenced?.(id, 'requestClose')) return false; // THE FENCE's dynamic half (lane phone-resume-keeps-layout r4 N5): a window in a resume's turn — refused, said
    if (win._seat && win._tabChain?.tabs[0] === id && !opts.asked) return this.requestCloseGroup(id);   // (a frame with a seat is closed in one way, from every door: whoever sits in it is put away, ./tab-group.js)
    if (typeof win.onCloseRequest === 'function') {
      let go = true;
      try { go = win.onCloseRequest(opts) !== false; } catch (e) { console.warn('[window] onCloseRequest threw — closing', e); }
      if (!go) return false;
    }
    const said = this._app ? closeKeepsWord(sessionForWin(this._app, win), !!win._closeEnds?.()) : null;   // read BEFORE the window goes (it names its session)
    this.closeWindow(id);
    if (said) sayClosedKeepsRunning(said);   // P2-2: ✕ on a running conversation's window says it keeps running — one toast, no ask
    return true;
  }
  /** THE ONE RETIREMENT of a closing window (inc-mukeyzpt-lpou). Every register that can bring a window back
   *  forgets it in the SAME tick as its removal: the stage; every cached desktop record — switchTo's
   *  merge-preserve (2.141.1) cannot tell "closed" from "not yet materialized" (both openSpec-backed + absent
   *  from wm.windows), so a stale record resurrected the closed window on the next desktop round trip (2.151.1:
   *  关闭→切桌面→切回来→窗口复活成history状态); and the layout manager's HELD CLOSE (a remote record older than
   *  this close never re-creates it). Both terminal deletions run it — closeWindow's free branch and
   *  removeFromTabChain — because the tab strip's ✕ reached removeFromTabChain without closeWindow and skipped
   *  the purge: the owner's closed side-by-side viewer came back as a free window after two desktop switches.
   *  `held: false` = a record-only id (nothing here to hold). */
  _retireWindow(id, { held = true } = {}) {
    if (this._app?._closeFenced?.(id, '_retireWindow')) return; // THE FENCE's dynamic half (r4 N5)
    this._app?.stage?.onWindowClosed(id);
    this._app?.desktopManager?.purgeClosedWindow(id);
    if (held) this._app?.layoutManager?.noteClosed?.(id, this.windows.get(id)?._desktopId);
  }
  closeWindow(id) {
    if (this._app?._closeFenced?.(id, 'closeWindow')) return; // THE FENCE's dynamic half (r4 N5): a window in a resume's turn closes only as its re-opening / a second view
    const win = this.windows.get(id);
    if (!win) { this._retireWindow(id, { held: false }); return; } // a record-only id still leaves every cached record
    win._listenerCtl?.abort(); // release document-level drag/icon listeners
    if (win._tabChain) {
      this.removeFromTabChain(win._tabChain, id);
      // the retirement and onClose run inside removeFromTabChain (the one chained deletion)
      return;
    }
    this._retireWindow(id);
    if (win.onClose) win.onClose(); win.element.remove(); this.windows.delete(id);
    // If closed window was active, focus the most recently used remaining window (highest z-index)
    if (this.activeWindowId === id) this._focusMostRecent();
    this._notify(); this._scheduleOverlapUpdate();
  }
  setTitle(id, t) {
    const win = this.windows.get(id); if (!win) return;
    if (win.title === t) return; // no-op guard: called per 5s identity sync for every window
    win.titleSpan._fitT = null;   // what _titleWidths kept goes with the words it measured: a bar that covers nothing any more is not measured again
    win.title = t; win.titleSpan.textContent = t; if (win.titleSpan.dataset) win.titleSpan.dataset.name = headName(t);
    // Update tab label if in a chain
    if (win._tabChain) {
      const host = this.windows.get(win._tabChain.tabs[0]);
      if (host) {
        const tabEl = host.titleBar.querySelector(`.tab-item[data-win-id="${id}"] .tab-label`);
        if (tabEl) { tabEl._fitT = null; tabEl.textContent = t; this._titleTab?.(tabEl.parentElement); }
      }
    }
    this._fitChipsSoon(win); // a new title may need the room the billing chip holds (or give it back)
    if (win._tabChain) this._labelSplitBtn?.(win._tabChain, this.windows.get(win._tabChain.tabs[0])?.titleBar.querySelector(':scope > .tab-split-btn')); // B-9cd4: the ⫿ words name a window — by its live name
    this._notify();
  }

  /** THE OWNERSHIP BADGE (agent browser P7, §4.6): `{ dots: [{ color, name, sessionId }] }`
   *  — the session(s) a window belongs to, drawn on the standalone title bar
   *  (a sibling after the title span; setTitle wipes the span's children) and
   *  on the window's TAB when grouped (rendered by _renderTabBar from
   *  `win._ownerBadge`). Colours are per-SESSION (chain-layout.ownerColor),
   *  never the task-group colour. null removes it. */
  setOwnerBadge(id, badge) {
    const win = this.windows.get(id); if (!win) return;
    const dots = badge && Array.isArray(badge.dots) ? badge.dots.filter(Boolean) : [];
    const key = dots.map((d) => `${d.color || ''}:${d.name || ''}`).join('|');
    win._ownerBadge = dots.length ? { dots } : null;
    let el = win.titleBar.querySelector(':scope > .win-owner-badge');
    if (!dots.length) { el?.remove(); }
    else if (!el || el.dataset.key !== key) {
      const fresh = this._ownerBadgeEl(win._ownerBadge);
      fresh.dataset.key = key;
      if (el) el.replaceWith(fresh); else win.titleSpan.insertAdjacentElement('afterend', fresh);
    }
    if (win._tabChain && win._ownerBadgeKey !== key) this._renderTabBar(win._tabChain);
    else if (win._ownerBadgeKey !== key) this._fitChipsSoon(win); // the title and the billing chip share what is left
    win._ownerBadgeKey = key;
  }

  /** THE MINI INBOX BADGE (design-user-inbox-reply §3, chunk 3) — setOwnerBadge's
   *  twin: `{ count, urgency }` = the open For-you ACTION items of the session
   *  this window shows (the panel module computes it after every broadcast and
   *  calls this; count 0 / null removes it). A `.win-inbox-badge` <button> is a
   *  SIBLING after the title span (setTitle writes the span's textContent), keyed
   *  `count:urgency` so an unchanged badge is never rebuilt; grouped in a tab
   *  chain it rides the window's TAB (_renderTabBar) and no standalone bar shows
   *  it. A click opens the session's mini inbox (app.openMiniInbox). */
  setInboxBadge(id, badge) {
    const win = this.windows.get(id); if (!win) return;
    const count = badge && Number.isFinite(Number(badge.count)) ? Math.max(0, Math.floor(Number(badge.count))) : 0;
    const urgency = count ? String((badge && badge.urgency) || 'normal') : '';
    const key = count ? `${count}:${urgency}` : '';
    win._inboxBadge = count ? { count, urgency } : null;
    this._placeInboxBadge(win);
    if (win._tabChain && (win._inboxBadgeKey || '') !== key) this._renderTabBar(win._tabChain);
    const moved = (win._inboxBadgeKey || '') !== key; win._inboxBadgeKey = key;
    if (moved && win._muted) this._app?.updateTaskbar?.();   // a muted one: its still point is this very item (mute-marks.js sync)
  }

  /** THE STRUCK BELL AND THE STILL POINT (主开发 r19459, mute-marks.js windowMark): before the title, or before the label of the window's tab; written
   *  again only when it says something else. A strip that is drawn anew brings its own (_renderTabBar) */
  placeMute(win) {
    if (!win) return;
    const own = win.titleBar.querySelector(':scope > .mute-mark'), tab = win._tabChain ? this.windows.get(win._tabChain.tabs[0])?.titleBar.querySelector(`.tab-item[data-win-id="${win.id}"]`) : null;
    if (win._tabChain) own?.remove();
    const had = win._tabChain ? tab?.querySelector(':scope > .mute-mark') : own, fresh = windowMark(win);
    if ((had ? had.dataset.key : '') === (fresh ? fresh.dataset.key : '')) return;
    had?.remove(); if (fresh) (win._tabChain ? tab?.querySelector(':scope > .tab-label') : win.titleSpan)?.before(fresh);
    this._fitChipsSoon(win);
  }

  /** A TERMINAL'S OWN WORD (row B-1c52): `says` { is, kind } of the live row → a dot and the word after the title, or the dot alone on the window's
   *  tab; null = nothing known: no mark. It moves with every turn, so a tab gets its dot in place and no strip is drawn anew for it. */
  setSays(id, says) {
    const win = this.windows.get(id); if (!win) return;
    const key = says ? `${says.is}:${says.kind || ''}` : '';
    if ((win._saysKey || '') === key) return;
    win._saysKey = key; win._says = says || null;
    this._placeSays(win);
    if (win._muted) this._app?.updateTaskbar?.();   // …and what a muted terminal asks is its still point
  }
  _placeSays(win) {
    if (!win) return;
    const own = win.titleBar.querySelector(':scope > .win-says'), says = win._says, chained = !!win._tabChain;
    const put = (box, title) => (box?.querySelector(':scope > .win-auth-badge') || title)?.insertAdjacentElement('afterend', saysMark(says));   // behind the billing chip, whichever of the two came first
    if (chained) {
      own?.remove();
      const tab = this.windows.get(win._tabChain.tabs[0])?.titleBar.querySelector(`.tab-item[data-win-id="${win.id}"]`);
      const had = tab?.querySelector(':scope > .win-says'); had?.remove(); if (says) put(tab, tab?.querySelector(':scope > .tab-label'));
      if (!had !== !says) this._fitChipsSoon(win);   // (a dot more, or less, beside its label)
      return;
    }
    if (!says && !own) return;
    if (!says) own.remove(); else if (own) own.replaceWith(saysMark(says)); else put(win.titleBar, win.titleSpan);
    this._fitChipsSoon(win); // the title and the billing chip share what is left
  }

  /** Put (or take off) the STANDALONE title-bar badge for `win`: none while the
   *  window is in a tab chain (the tab carries it), none at 0, rebuilt only when
   *  its key changed. Called by setInboxBadge and whenever a chain dissolves. */
  _placeInboxBadge(win) {
    if (!win) return;
    const el = win.titleBar.querySelector(':scope > .win-inbox-badge');
    const b = win._inboxBadge;
    if (!b || win._tabChain) { if (el) { el.remove(); if (!win._tabChain) this._fitChipsSoon(win); } return; }
    const key = `${b.count}:${b.urgency}`;
    if (el && el.dataset.key === key) return;
    const fresh = this._inboxBadgeEl(win.id, b);
    if (el) el.replaceWith(fresh); else win.titleSpan.insertAdjacentElement('afterend', fresh);
    this._fitChipsSoon(win); // the title and the billing chip share what is left
  }

  // Billing identity indicator in the TITLE BAR (mirrors the session card's
  // amber key badge): API-billed sessions show a key, unknown live ones a
  // dashed '?', subscription stays quiet. Synced from active-sessions via
  // app.syncSessionIdentity — auth can land seconds after window creation
  // (the CLI's init record) or change across a resume.
  setAuthBadge(id, auth) {
    const win = this.windows.get(id); if (!win) return;
    const key = billingAuthKey(auth, t); // THE ONE key (PURE, shared with the phone's status-bar chip): a census of what the chip prints
    win._authBadge = auth; // kept for re-apply after tab-bar rebuilds
    // No-op guard, but SELF-HEALING: tab-bar re-renders (switch/merge/detach/
    // drag) rebuild the tab DOM and destroy the badge span — with a pure key
    // guard it never came back until the billing identity changed (real
    // report: badges flaky on tabbed windows). Verify the badge actually
    // exists where it should before skipping.
    if (win._authBadgeKey === key) {
      if (!key) return;
      const there = win._tabChain
        ? !!this.windows.get(win._tabChain.tabs[0])?.titleBar.querySelector(`.tab-item[data-win-id="${id}"] .win-auth-badge`)
        : !!win.titleBar.querySelector(':scope > .win-auth-badge');
      if (there) return;
    }
    win._authBadgeKey = key;
    const KEY_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="8" r="3"/><path d="M8 8h6.5M12 8v2.5M14.5 8v2"/></svg>';
    const POOL_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5c1.5 1 4 1 6 0s4.5-1 6 0M2 8.5c1.5 1 4 1 6 0s4.5-1 6 0M2 11.5c1.5 1 4 1 6 0s4.5-1 6 0"/></svg>';
    // the subscription chip had no glyph (a name is its whole face) — its ICON form needs one: the sidebar card's crown
    const CROWN_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12.5h11M3 12.5L2 4.5l3.2 2.6L8 3l2.8 4.1L14 4.5l-1 8z"/></svg>';
    // Standalone: SIBLING right after the title span (setTitle wipes
    // titleSpan's children via textContent — same reason the bell icon
    // re-inserts). Tab group: sibling of the tab's label inside the tab item.
    const applyAfter = (anchorEl) => {
      if (!anchorEl || !anchorEl.parentElement) return;
      let el = anchorEl.parentElement.querySelector(':scope > .win-auth-badge');
      // ALWAYS render for a billed session (2.71.0 — the old badge only marked
      // API/unknown, so subscription windows showed nothing and you couldn't
      // tell which account a window bills to without the sidebar).
      if (!auth) { el?.remove(); return; }
      if (!el) {
        el = document.createElement('span');
        el.className = 'win-auth-badge';
        el.setAttribute('title', ''); // r13404 (c): its own tip alone — an empty title keeps the tab's (or the bar's) native hover text off the chip
        anchorEl.insertAdjacentElement('afterend', el);
      }
      const isApi = auth.source === 'api-key' || auth.source === 'api-console' || auth.source === 'api-other';
      const isUnknown = auth.source === 'unknown';
      const isPooled = auth.source === 'pooled';
      el.classList.toggle('unknown', isUnknown);
      el.classList.toggle('pooled', isPooled);
      el.classList.toggle('sub', !isApi && !isUnknown && !isPooled);
      // A remote session's CLI login is the HOST's, not this machine's — name
      // the machine on the chip and in the tooltip (2.188.0: a remote host-
      // login window was indistinguishable from a local one, and the tooltip's
      // "machine's own" pointed at the wrong box).
      const hn = auth.hostName;
      const machineTip = hn ? t('"{name}"’s own CLI login', { name: hn }) : t("The machine's own CLI login");
      let tip;
      // THE TITLE WINS (lane G, the owner 2026-09-25: "这个全部->UCI Max占据了绝大部分空间，都看不到窗口标题了"):
      // the chip carries all three of its forms — full (every word), compact (the glyph + the member's
      // SHORT name), icon (the glyph) — and CSS shows the one `_fitChip` picked for the room the title
      // leaves (PURE src/lib/title-chips.js). The words any form drops lead the tooltip, and the
      // click still opens the switcher that names them all.
      const glyph = (svg) => `<span class="wab-glyph">${svg}</span>`;
      let words;
      if (isPooled) {
        // Pooled pseudo-account: a distinct chip (never the API key), naming
        // the POOL + the real account it currently bills (inline if room, else
        // the tooltip carries it) — real report: pooled sessions read as API.
        const poolName = auth.name || t('Pool');
        words = chipWords({ name: poolName, target: auth.poolTarget || '' });
        const tgt = auth.poolTarget ? escHtml(auth.poolTarget) : '';
        el.innerHTML = glyph(POOL_SVG) + `<span class="wab-name">${escHtml(poolName)}</span>${tgt ? `<span class="wab-pool-tgt"> → ${tgt}</span>` : ''}<span class="wab-short">${escHtml(words.short)}</span>`;
        const how = placementNote(auth, t); // 2026-09-28: WHICH rule placed it — "全部 → UCI Max (priority #1)" / "(automatic)" / "(pinned)"
        if (how) words = { ...words, full: `${words.full} (${how})` };
        tip = words.full + ' · ' + t('Pooled account') + (auth.poolTarget ? '' : ' · ' + t('no target')) + (hn ? ' · ' + t('on "{name}"', { name: hn }) : '');
      } else if (isApi) {
        const nm = auth.name || (auth.source === 'api-console' ? 'Console' : 'API');
        words = chipWords({ name: nm });
        el.innerHTML = glyph(KEY_SVG) + `<span class="wab-name">${escHtml(nm)}</span><span class="wab-short">${escHtml(words.short)}</span>`;
        tip = t('API billing (pay per use)') + ` — ${auth.source === 'api-console' ? t('Console login') : (auth.name ? auth.name + (badgeTail(auth) ? ' (…' + badgeTail(auth) + ')' : '') : (auth.detail || t('API key')))}${hn ? ' · ' + t('on "{name}"', { name: hn }) : ''}${auth.guessed ? ' · ' + t('estimated from the login state at spawn') : ''}`;
      } else if (isUnknown) {
        words = { full: '', short: '' };
        el.innerHTML = glyph(KEY_SVG) + '?';
        tip = t('Billing identity unknown (started before tracking)');
      } else if (auth.source === 'login-account' && auth.pool) {
        // B-4373 unit C (主开发 r7362): a conversation of a MEMBER-BOUND pool (Antigravity) — «{pool} → {member}»: the pool its mark names and
        // the account it is bound to (the billing identity carries both: src/harnesses/antigravity.js)
        const poolName = String(auth.pool), member = auth.name || t('CLI login');
        words = chipWords({ name: poolName, target: member });
        el.innerHTML = glyph(POOL_SVG) + `<span class="wab-name">${escHtml(poolName)}</span><span class="wab-pool-tgt"> → ${escHtml(member)}</span><span class="wab-short">${escHtml(words.short)}</span>`;
        tip = words.full + ' · ' + t(auth.label || 'Subscription account') + (hn ? ' · ' + t('on "{name}"', { name: hn }) : '');
      } else {
        const label = auth.name || (hn ? t('CLI login') + ' @ ' + hn : t('CLI login'));
        words = chipWords({ name: label });
        el.innerHTML = glyph(CROWN_SVG) + `<span class="wab-name">${escHtml(label)}</span><span class="wab-short">${escHtml(words.short)}</span>`;
        tip = words.full + ' · ' + (auth.source === 'codex-subscription' ? t('ChatGPT account') + (hn ? ' · ' + t('on "{name}"', { name: hn }) : '')
          : auth.source === 'codex-cli' ? machineTip
          : auth.source === 'login-account' ? t(auth.label || 'Subscription account') + (hn ? ' · ' + t('on "{name}"', { name: hn }) : '')
          : auth.source === 'login-cli' ? machineTip
          : auth.name ? t('Subscription account') + (hn ? ' · ' + t('on "{name}"', { name: hn }) : '') : machineTip)
          + (auth.guessed ? ' · ' + t('estimated from the login state at spawn') : '');
      }
      el.dataset.tip = tip + ' · ' + t('Click to switch billing');
      // the new words need new measurements; the form it had is kept until the next frame decides (no flash of the full chip on every tab-bar rebuild)
      el.dataset.words = (isPooled ? 'pooled' : isApi ? 'api' : isUnknown ? 'unknown' : 'sub') + '\n' + words.full + '\n' + words.short;
      setChipMode(el, win._chipMode || 'full');
      el.onclick = (e) => { e.stopPropagation(); this.app?.showBillingSwitcher?.(win.id, el); };   // the window held, its id read at the press (r2355)
      this._fitChipsSoon(win);
    };
    if (win._tabChain) {
      // Grouped: the badge lives ONLY on this window's tab item. A leftover
      // standalone badge (inserted before the merge) reads as a meaningless
      // "global" chip to the left of the tabs (real report) — remove it.
      const host = this.windows.get(win._tabChain.tabs[0]);
      host?.titleBar.querySelector(':scope > .win-auth-badge')?.remove();
      win.titleBar.querySelector(':scope > .win-auth-badge')?.remove();
      const tabEl = host?.titleBar.querySelector(`.tab-item[data-win-id="${id}"] .tab-label`);
      applyAfter(tabEl);
    } else if (win.titleSpan.parentElement === win.titleBar) {
      applyAfter(win.titleSpan);
    }
  }

  // ── THE TITLE WINS (lane G, 2026-09-25) ─────────────────────────────────────
  // The billing chip's FORM is decided per title bar (a standalone window) or
  // per TAB (a grouped one) by the PURE rule src/lib/title-chips.js from
  // measured widths, all in LAYOUT px (offsetWidth + a canvas text measure —
  // never a viewport rect, so the UI scale never enters): the room the label
  // and the chip share = the label's width + the chip's width as drawn now,
  // less any overflow (the same number whatever form is showing ⇒ no
  // oscillation). Re-decided in ONE frame per burst: on a new chip / words
  // (setAuthBadge — the pool broadcast arrives through it), a new title
  // (setTitle, setTitleMeta), a sibling badge placed or removed, and a resize
  // of the host's title bar (ONE ResizeObserver for every bar; the tab strip
  // lives inside the bar and only changes with it or with a re-render, which
  // re-applies the chips). A bar not laid out (the ≤768 px phone layout hides
  // title bars; a minimized window) keeps the form it has.

  /** Re-decide the chip forms on `win`'s visible bar (its chain host's strip when grouped) in the next frame. */
  _fitChipsSoon(win) {
    if (!win || typeof requestAnimationFrame !== 'function') return;
    const host = win._tabChain ? this.windows.get(win._tabChain.tabs[0]) : win;
    if (!host || !(host.titleBar?.querySelector('.win-auth-badge') || host.titleBar?.querySelector('.win-overlap-btn:not([hidden])'))) return; // a bar with no billing chip that covers no window has nothing to decide (and is never observed)
    this._observeChipBar(host);
    (this._chipFitIds ||= new Set()).add(host.id);
    if (this._chipFitRaf) return;
    this._chipFitRaf = requestAnimationFrame(() => {
      this._chipFitRaf = 0;
      const ids = [...this._chipFitIds]; this._chipFitIds.clear();
      for (const hid of ids) { const w = this.windows.get(hid); if (w) this._fitChipsOf(w); }
    });
  }

  /** ONE ResizeObserver over every host title bar that carries a chip; unobserved when the window closes. */
  _observeChipBar(host) {
    if (typeof ResizeObserver !== 'function' || !host?.titleBar || host._chipObserved) return;
    if (!this._chipRO) {
      this._chipROHost = new WeakMap();
      this._chipRO = new ResizeObserver((entries) => {
        for (const en of entries) { const w = this.windows.get(this._chipROHost.get(en.target)); if (w) this._fitChipsSoon(w); }
      });
    }
    host._chipObserved = true;
    this._chipROHost.set(host.titleBar, host.id);
    this._chipRO.observe(host.titleBar);
    host._listenerCtl?.signal?.addEventListener('abort', () => { this._chipRO.unobserve(host.titleBar); host._chipObserved = false; }, { once: true });
  }

  /** Decide every chip on `win`'s host bar now: each TAB of a chain, else the standalone title bar. */
  _fitChipsOf(win) {
    const host = win._tabChain ? this.windows.get(win._tabChain.tabs[0]) : win;
    if (!host) return;
    if (host._tabChain) {
      for (const tab of host.titleBar.querySelectorAll(':scope > .tab-bar-tabs .tab-item')) { // split tabs v2: a split's tabs sit inside its two strip halves
        const chip = tab.querySelector(':scope > .win-auth-badge');
        if (chip) this._fitChip(tab, tab.querySelector(':scope > .tab-label'), chip, this.windows.get(tab.dataset.winId));
      }
    } else {
      const chip = host.titleBar.querySelector(':scope > .win-auth-badge');
      this._fitCovers(host, chip);
      if (chip) this._fitChip(host.titleBar, host.titleSpan, chip, host);
    }
  }

  /** «COVERS 2 WINDOWS» YIELDS FIRST (主开发 r20029: it took the room of the chip, and of a tab's door): its words stand where the whole title, the whole chip and a terminal's word stand beside them, else its sign alone, no wider than the
   *  buttons. Asked of the bar as it is WITH the words, whatever stood before, so it never goes to and fro. A bar of tabs has the sign alone, by the style sheet; one under NARROW_TITLE_PX has none. */
  _fitCovers(host, chip) {
    const bar = host.titleBar, btn = bar.querySelector('.win-overlap-btn'), says = bar.querySelector(':scope > .win-says'), word = says && says.querySelector('.win-says-word');
    if (!btn || btn.hidden || !bar.isConnected || !btn.offsetWidth) return;
    const w = chip ? this._chipWidths(chip, host) : null; btn.classList.remove('is-mark');
    const room = host.titleSpan.offsetWidth + (chip ? chip.offsetWidth : 0) + (says ? says.offsetWidth : 0) - Math.max(0, bar.scrollWidth - bar.clientWidth), need = this._titleWidths(host.titleSpan).full + (w ? w.full : 0) + (word ? says.firstElementChild.offsetWidth + 4 + word.scrollWidth : 0);
    btn.classList.toggle('is-mark', room + 0.5 < need);
  }

  /** One chip beside one label inside `box` (a .tab-item or a standalone .window-titlebar). */
  _fitChip(box, label, chip, owner) {
    if (!box || !label || !chip || !box.isConnected || !box.offsetWidth) return; // not laid out: keep the form it has
    const w = this._chipWidths(chip, owner);
    if (!w) return;
    const deficit = Math.max(0, box.scrollWidth - box.clientWidth); // an overflowing box: the chip cannot have what is clipped
    const availablePx = label.offsetWidth + chip.offsetWidth - deficit;
    const tw = this._titleWidths(label);
    const mode = chipMode({ availablePx, titlePx: tw.full, titleMinPx: tw.min, chipFullPx: w.full, chipCompactPx: w.compact });
    if (chip.dataset.mode !== mode) setChipMode(chip, mode);
    if (owner) owner._chipMode = mode;
  }

  /** The chip's natural width in each form (layout px), measured once per set of words and place
   *  (a tab's chip is drawn smaller than a title bar's) — kept on the WINDOW, because a chain's tab
   *  bar is rebuilt (and its chips re-created) on every identity sync. */
  _chipWidths(chip, owner) {
    const key = (chip.dataset.words || '') + '\n' + (chip.parentElement?.classList.contains('tab-item') ? 'tab' : 'bar');
    const holder = owner || chip;
    if (holder._chipFitW && holder._chipFitW.key === key) return holder._chipFitW;
    const cur = chip.dataset.mode || 'full';
    const out = { key };
    for (const m of CHIP_MODES) { setChipMode(chip, m); out[m] = chip.offsetWidth; }
    setChipMode(chip, cur);
    if (!(out.full > 0)) return null; // not rendered yet — measured on a later pass
    holder._chipFitW = out;
    return out;
  }

  /** What stands for a title that was measured: its length and a short number made of it, never its words. What is kept on an element outlives what the element draws, and a record that was
   *  cleared is nowhere in the page (row B-5418). */
  _titleMark(text) { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193); return `${text.length}:${h >>> 0}`; }

  /** The title's natural width and the width that shows its first TITLE_MIN_CHARS characters + the
   *  ellipsis (layout px, the label's own computed font; +2 px for the box's rounding). */
  _titleWidths(label) {
    const text = label.textContent || '', mark = this._titleMark(text);
    const cs = getComputedStyle(label);
    const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const c = label._fitT;
    if (c && c.mark === mark && c.font === font) return c;
    const ctx = (this._chipMeasureCtx ||= document.createElement('canvas').getContext('2d'));
    if (!ctx) return { mark, font, full: 0, min: 0 };
    ctx.font = font;
    const full = Math.ceil(ctx.measureText(text).width);
    const minText = titleMinText(text);
    const min = minText === text.replace(/\s+/g, ' ').trim() ? full : Math.ceil(ctx.measureText(minText).width) + 2; // a title that short shows whole
    label._fitT = { mark, font, full, min };
    return label._fitT;
  }

  _applyTitleMeta(win) {
    if (!win?.backendIconSlot || !win?.agentKindSlot) return;
    const meta = win.titleMeta || {};
    const backend = meta.backend || null;
    const agentKind = meta.agentKind || 'primary';
    win.backend = backend;
    win.agentKind = agentKind;
    win.backendIconSlot.innerHTML = '';
    win.agentKindSlot.innerHTML = '';
    if (backend) {
      // the harness's mark (a chat / terminal: the composite backend+mode icon), the type glyph hidden — THE ONE mark
      // every pick list draws too (agent-meta windowListMark, lane phone-take-photo)
      win.backendIconSlot.appendChild(windowListMark(win, { className: 'window-backend-icon', listed: false }));
      win.backendIconSlot.style.display = '';
      win.iconSpan.style.display = 'none';
    } else {
      win.backendIconSlot.style.display = 'none';
      win.iconSpan.style.display = '';
    }
    if (agentKind && agentKind !== 'primary') {
      const kindMeta = getAgentKindMeta(agentKind);
      win.agentKindSlot.style.display = '';
      win.agentKindSlot.appendChild(createAgentKindIcon(agentKind, {
        className: 'window-agent-kind-icon',
        title: kindMeta.label,
      }));
      win.element.dataset.agentKind = agentKind;
    } else {
      win.agentKindSlot.style.display = 'none';
      delete win.element.dataset.agentKind;
    }
    if (backend) win.element.dataset.backend = backend;
    else delete win.element.dataset.backend;
    followListMarks(win); // a list open while the harness became known (a restored row) wears it now
  }

  setTitleMeta(id, meta = {}) {
    const win = this.windows.get(id); if (!win) return;
    const nextMeta = { ...(win.titleMeta || {}) };
    for (const [key, value] of Object.entries(meta)) {
      if (value == null || value === '') delete nextMeta[key];
      else nextMeta[key] = value;
    }
    // No-op guard (setTitle's twin, lane badge-stale 2026-09-30): app.syncSessionIdentity writes EVERY session
    // window's meta on EVERY merge (the 5 s poll + every active-sessions frame). Unguarded, each call re-built the
    // icon slots, re-rendered the WHOLE tab strip of a grouped window — every tab's billing chip destroyed and
    // re-made from `_authBadge` (never the same node twice; a hover / a press on a tab lost every 5 s) — and
    // re-notified the manager (taskbar, autosave) per window per merge. A caller that wants a strip re-drawn
    // without a meta change calls _renderTabBar itself (desktop-app-window.js's app icon).
    const prevMeta = win.titleMeta || {};
    const prevKeys = Object.keys(prevMeta), nextKeys = Object.keys(nextMeta);
    if (prevKeys.length === nextKeys.length && nextKeys.every((k) => prevMeta[k] === nextMeta[k])) return;
    win.titleMeta = nextMeta;
    this._applyTitleMeta(win);
    if (win._tabChain) this._renderTabBar(win._tabChain);
    else this._fitChipsSoon(win); // the icon stack beside the title may have changed width
    this._notify();
  }

  applyLayout(layout) {
    if (layout === 'freeform') { this.setGrid(null); return; }

    const gridMap = {
      'maximize':      { rows: 1, cols: 1 },
      'two-vertical':  { rows: 1, cols: 2 },
      'two-horizontal':{ rows: 2, cols: 1 },
      'quad':          { rows: 2, cols: 2 },
      'three-columns': { rows: 1, cols: 3 },
    };
    let g = gridMap[layout];
    if (!g && layout.startsWith('grid-')) {
      const parts = layout.split('-');
      g = { rows: parseInt(parts[1]), cols: parseInt(parts[2]) };
    }
    if (!g || !g.rows || !g.cols) return;

    this.setGrid(g.rows, g.cols);

    // Skip grouped guests, minimized, and windows on other desktops
    const activeDesk = this._app?.desktopManager?.activeDesktopId;
    const visible = [...this.windows.values()].filter(w =>
      !w.isMinimized && !w._hiddenByDesktop && !w._hiddenByStage
      && !(w._tabChain && w._tabChain.tabs[0] !== w.id)
      && (!activeDesk || !w._desktopId || w._desktopId === activeDesk)
    );
    if (!visible.length) return;
    const totalCells = g.rows * g.cols;

    // Round-robin: all windows get a cell, wrapping around if more windows than cells
    visible.forEach((w, i) => {
      const cellIdx = i % totalCells;
      this._snapsFree(w);
      this.witnessGeometry(w.id); // a preset is the user's act on every window it places (verify r5 ③: a record deferred under the second after it put every window back)
      this._positionToCell(w, cellIdx, true);
      setTimeout(() => { this._captureGridBounds(w); if (w._tabChain) this._syncChainBounds(w._tabChain); }, 250);
    });
    // One-shot mode (layout.presetOneShot): the arrangement is a single
    // action — drop back to free-form once windows have settled, instead of
    // keeping the grid armed for every future drag.
    const oneShot = this._app?.settings?.get('layout.presetOneShot') === true;
    setTimeout(() => { this._scheduleOverlapUpdate(); this._notify(); if (oneShot) this.setGrid(null); }, 300);
  }
  // ── Overlap Switcher (middle-click on title bar) ──
  _rectsOverlap(a, b) {
    return !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
  }

  _showOverlapSwitcher(win, cx, cy) {
    document.querySelectorAll('.overlap-switcher').forEach(p => p.remove());
    const el = win.element;
    const rect = { left: el.offsetLeft, top: el.offsetTop, right: el.offsetLeft + el.offsetWidth, bottom: el.offsetTop + el.offsetHeight };

    const overlapping = [], zOf = (w) => parseInt(w.element.style.zIndex, 10) || 0, under = (w) => zOf(w) < zOf(win);   // (those its word counts)
    for (const [id, w] of this.windows) {
      if (id === win.id || w.isMinimized || w._hiddenByDesktop || w._hiddenByStage) continue;
      if (w._tabChain && w._tabChain.tabs[0] !== w.id) continue; // skip grouped guests
      const wEl = w.element;
      const wr = { left: wEl.offsetLeft, top: wEl.offsetTop, right: wEl.offsetLeft + wEl.offsetWidth, bottom: wEl.offsetTop + wEl.offsetHeight };
      if (under(w) && this._rectsOverlap(rect, wr)) overlapping.push(w);
    }
    if (!overlapping.length) return;

    const pop = document.createElement('div');
    pop.className = 'overlap-switcher';

    for (const w of overlapping) {
      const item = document.createElement('div');
      item.className = 'overlap-switcher-item';
      // waiting blink — hosts aggregate their grouped tabs (guests skipped above)
      const tabIds = w._tabChain ? w._tabChain.tabs : [w.id];
      wearSign(item, loudest(tabIds.map((tid) => windowSign(this.windows.get(tid)))));
      const icon = document.createElement('span');
      icon.appendChild(windowListMark(w, { className: 'window-backend-icon' })); // its harness's mark (lane phone-take-photo)
      icon.style.cssText = 'font-size:11px;flex-shrink:0;display:inline-flex;align-items:center';
      const label = document.createElement('span');
      label.textContent = windowTitle(w);
      item.append(icon, label);
      item.onclick = () => { this.revealWindow(w.id); pop.remove(); }; // the row names the host (its title) — show THAT tab
      pop.appendChild(item);
    }

    document.body.appendChild(pop);
    // Position at cursor, clamp to viewport
    requestAnimationFrame(() => {
      // clamp in VIEWPORT space (offset sizes ×Z), write layout px (F3)
      const pw = pop.offsetWidth * uiScale(), ph = pop.offsetHeight * uiScale();
      pop.style.left = (Math.min(cx, window.innerWidth - pw - 8) / uiScale()) + 'px';
      pop.style.top = (Math.min(cy, window.innerHeight - ph - 8) / uiScale()) + 'px';
    });

    attachPopoverClose(pop);
  }

  // ── Overlap Indicators ──
  _scheduleOverlapUpdate() {
    clearTimeout(this._overlapDebounceTimer);
    this._overlapDebounceTimer = setTimeout(() => this._updateOverlapIndicators(), 200);
  }

  _updateOverlapIndicators() {
    if (this._restoring) return;
    // _hiddenByDesktop windows are geometrically present (visibility:hidden) —
    // counting them named windows that the user can't see
    const allWins = [...this.windows.values()].filter(w => !w.isMinimized && !w._hiddenByDesktop && !w._hiddenByStage && !(w._tabChain && w._tabChain.tabs[0] !== w.id)), zOf = (w) => parseInt(w.element.style.zIndex, 10) || 0;
    // Build rects for all visible windows
    const rects = new Map();
    for (const w of allWins) {
      const el = w.element;
      rects.set(w.id, { left: el.offsetLeft, top: el.offsetTop, right: el.offsetLeft + el.offsetWidth, bottom: el.offsetTop + el.offsetHeight });
    }
    for (const w of allWins) {
      const btn = w.element.querySelector('.win-overlap-btn');
      if (!btn) continue;
      const myRect = rects.get(w.id);
      const n = allWins.filter((other) => other.id !== w.id && zOf(other) < zOf(w) && this._rectsOverlap(myRect, rects.get(other.id))).length;
      if ((btn._n || 0) === n) continue; btn._n = n;
      // said in words, and only where there is something to say: how many windows lie under this one, which is what nobody sees. (A pale square that always stood there was read as a broken button; «overlaps», said on the lower ones too, as windows kept inside)
      const said = n === 1 ? t('Covers 1 window ▾') : n ? t('Covers {n} windows ▾', { n }) : ''; btn.textContent = said; btn.hidden = !n; btn.title = [said.replace(/\s*▾$/, ''), t('Show overlapping windows')].filter(Boolean).join(' · '); this._fitChipsSoon(w);   // (the sign alone says the words at the pointer)
    }
  }

  // Tab grouping methods installed from tab-group.js mixin

  // RESTORE BATCH MODE (2.338.0, Windows freeze audit): the boot restore
  // loop creates N windows in one tick; each creation used to run the full
  // O(windows) bookkeeping (taskbar rebuild + desktop-switcher digest +
  // overlap rects with forced layout) = O(N²) at boot. While _restoring is
  // set both are suppressed; layout.js fires ONE _notify at the end.
  _notify() { if (this._restoring) return; if (this._go) { this._go.told = true; return; } if (this.onWindowsChanged) this.onWindowsChanged(); }
}

export { WindowManager };
