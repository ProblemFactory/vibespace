import { createAgentKindIcon } from './agent-meta.js';
import { escHtml , uiScale, showToast, showContextMenu, showConfirmDialog } from './utils.js';
import { t } from './i18n.js';
import { saysMark } from './terminal-says-view.js'; // row B-1c52: …and its dot on the tab
import { windowMark, wearSign } from './mute-marks.js'; // 主开发 r19459: a muted conversation's bell on its tab
import { windowSign, windowWaits } from '../desktop-switch.js';
import { UI_ICONS } from './icons.js';
import { inboxCountText } from './title-chips.js'; // lane G: the inbox chip never grows past icon + '99+'
import { showWindowContextMenu } from './taskbar.js';
import { dragEndVerdict } from './drag-end.js';
import { paintTab } from './warmth-chrome.js'; // lane cache-warmth-band (q-059 r1b): a tab's own prompt-cache band
import { captureOn, setDragShield, attachDragFeed, startPointerDrag, underPointer, wheelWhileIn } from './drag-feed.js'; // ONE feed for every drag door (lane-drag-release verify r1)
import { normalizeChain, displayedPanes, clampRatio, splitColumns, paneMinPx, visualTabOrder, splitPartner, splitSideFor, chainFocusOf, ownerColor, chainSyncKey, showTab, enterSplit, insertTab, moveTab, removeTab, swapSides, SPLIT_RATIO_DEFAULT, holdRatio, heldRatio, releaseRatio, ratioDiffers, followFor, foldBackTarget, tabDragMode, closeAsks, groupCloseList } from './chain-layout.js';
import { VC_PHONE_MEDIA } from '../viewport-class.js'; // lane duo-build-1: the phone paths' ONE media list (compact ∪ regular)
import { windowTitle } from './window-types.js';
import { wheelScroll } from './taskbar-fit.js'; // r13466 (4): the taskbar strip's own PURE wheel — a vertical wheel over a one-row strip scrolls it sideways

/**
 * Tab grouping — mixin methods for WindowManager.
 * Adds tab chain support: drag window icon onto another to merge into tabs.
 *
 * Chain model: { tabs: [hostId, ...guestIds], active: index, layout, split }
 * All grouped windows share the same chain reference via win._tabChain.
 * tabs[0] is always the host (owns the physical .window element).
 *
 * SPLIT (agent browser P7, docs/design-agent-browser-v2.md §4.6): `layout`
 * 'tabs' | 'split' (missing = 'tabs') and `split: { pair, ratio, dir }` —
 * PURE src/lib/chain-layout.js owns the model; a split is another RENDERING
 * of the same chain: the host's element becomes a grid (title bar across,
 * pane / divider / pane below) and the pair's `content` elements lose
 * `.tab-hidden` together — no re-parenting, no second container, the window's
 * EXTERNAL geometry is unchanged (gridBounds / snap / desktops keep working).
 * `_normalizeChain` runs at EVERY chain mutation (create / add / detach /
 * restore / switch) so a pair member that left the chain collapses the layout
 * to tabs — never a dangling id (the §4.6 invariant, ONE place).
 *
 * SPLIT UX (docs/design-split-ux.zh.md, 2026-09-23 — the owner: "I wanted to
 * drag the window to the left and it went side by side"): NO DRAG EVER SPLITS.
 * A window drag = move / snap / grid; the tab MERGE (icon stack / tab bar) is
 * the one drag exception. A split is the explicit SECOND step after a merge —
 * the strip's ONE `.tab-split-btn` (the columns icon; in a split the same
 * button is the badge: Unsplit / Swap left and right), the toast that follows
 * a user merge (`_afterUserMerge`), the window menu (taskbar.js: Show side by
 * side ▸ Beside {name} (on the right) / Unsplit / Swap) and command mode (`v` / `V`).
 * The strip is drawn in VISUAL order (the left pane's tab on the left), each
 * pane tab underlined in its owner colour, a glyph between them; every
 * announced split can be undone for 5 s (`undoSplit`).
 *
 * SPLIT TABS v2 (docs/design-split-ux.zh.md §8, inc-muhfb5al-jzk6 — the owner:
 * "the tabs all sit on the left, I can't drag to reorder, I can only change the
 * right side"): every tab of a split belongs to a SIDE (PURE chain-layout.js:
 * `split.left` / `split.right`), the strip is TWO HALVES laid on the same grid
 * columns as the panes (the title bar is a CSS subgrid of the host — the halves
 * follow the divider with no per-frame JS), a tab click shows it on ITS side,
 * and a horizontal tab drag REORDERS (crossing the halves' boundary MOVES the
 * tab to the other side — never a new split). Every structural change goes
 * through ONE path: a PURE verb → _normalizeChain → _applyChainLayout →
 * _renderTabBar → _notify (the layout save + the multi-client key).
 */

// Window-kind icons live in the WINDOW-TYPE REGISTRY (window-types.js, Plugin
// Ph1): each owning module registers its kind + icon there; TYPE_ICONS is the
// live compatibility view over it (kept for pre-registry importers).
export { TYPE_ICONS } from './window-types.js';

// The right column's tail (v2 verify r1 ②, _fitSplitTail): the badge's reservation (style.css `--split-btn`
// default = its 24 px + margins) and the least room a tab of the right half keeps beside it.
const SPLIT_BTN_RESERVE_PX = 30;
const SPLIT_TAIL_TAB_PX = 40;
const _groupCloseAsks = new WeakMap(); // chain → the open group-close question (B-a67c: one per group)

/**
 * Install tab group methods onto a WindowManager instance.
 * Called once from WindowManager constructor.
 */
export function installTabGroupMixin(wm) {
  Object.assign(wm, tabGroupMethods);
}

const tabGroupMethods = {

  // Mirror each grouped window's waiting blink onto its TAB header — a guest's
  // own titlebar is hidden inside the group, so without this the blink was
  // invisible until you happened to be on that tab. Called from the taskbar
  // update funnel (every waiting toggle passes through it); cheap class sync.
  refreshTabWaiting() {
    for (const [id, win] of this.windows) {
      const chain = win._tabChain;
      if (!chain || chain.tabs[0] !== id) continue; // hosts only
      const bar = win.titleBar?.querySelector('.tab-bar-tabs');
      if (!bar) continue;
      for (const tab of bar.querySelectorAll('.tab-item')) { // the halves (split tabs v2) nest the tabs one level down
        const tw = this.windows.get(tab.dataset?.winId);
        if (tw) wearSign(tab, windowSign(tw));
      }
    }
  },

  _syncChainBounds(chain) {
    const host = this.windows.get(chain.tabs[0]);
    if (!host) return;
    for (let i = 1; i < chain.tabs.length; i++) {
      const guest = this.windows.get(chain.tabs[i]);
      if (guest) guest.gridBounds = host.gridBounds ? { ...host.gridBounds } : null;
    }
  },

  /**
   * Hit-test for tab merge. Uses elementFromPoint so occluded icons don't
   * match. `sourceWinId` is excluded, and `hiddenEls` are seen past
   * (drag-feed.js underPointer: pass the ghost + source element for icon/tab
   * drags). `topEl` = what lies there, from a caller that has looked already.
   * Returns the target winInfo (chain host) or null.
   */
  _detectTabMergeTarget(clientX, clientY, sourceWinId, hiddenEls = [], topEl = underPointer(clientX, clientY, hiddenEls)) {
    const hitZoneEl = topEl?.closest('.window-icon-stack, .tab-bar-tabs, .tab-icon-wrap');
    if (!hitZoneEl) return null;
    const hitWinEl = hitZoneEl.closest('.window');
    if (!hitWinEl) return null;
    for (const [id, w] of this.windows) {
      if (id === sourceWinId) continue;
      if (w._tabChain && w._tabChain.tabs[0] !== w.id) continue; // skip guests
      if (w._hiddenByDesktop || w.isMinimized || w._seat) continue;
      if (w.element === hitWinEl) return w;
    }
    return null;
  },

  _setupIconDrag(winInfo) {
    const icon = winInfo.iconWrap || winInfo.iconSpan;
    if (!icon) return;
    let mouseDown = false, dragging = false, ghost = null, startX, startY;
    let targetWin = null, fromRect = null; // fromRect = where the window stood before the drag (F3's Undo puts it back)

    // THE DOOR (lane-drag-release verify r1): a POINTER press captured on the icon — the drag is fed from the icon
    // whatever the cursor crosses (another window's iframe / canvas used to swallow the document mouseup: the source
    // window stayed INVISIBLE with its ghost on screen). The compat mousedown stays, cancelled as before (no title-bar
    // drag, no selection, no focus change from the icon).
    let feed = null, feedState = { active: false, pointerId: null }, lastPoint = null;
    const shieldKey = 'icon:' + winInfo.id; // this drag's hold on the shield (verify r2 #2)
    icon.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.isPrimary === false || mouseDown) return;
      e.stopPropagation();
      mouseDown = true; dragging = false;
      startX = e.clientX; startY = e.clientY; lastPoint = { clientX: e.clientX, clientY: e.clientY };
      const pid = captureOn(icon, e);
      feedState = { active: true, pointerId: pid };
      if (feed) feed.stop();
      feed = attachDragFeed({ el: pid != null ? icon : null, pointerId: pid, onMove, onEnd, signal: winInfo._listenerCtl?.signal });
    });
    icon.addEventListener('mousedown', (e) => { if (e.button === 0) { e.stopPropagation(); e.preventDefault(); } });

    let prevVisibility = '';
    const processMove = (e) => {
      if (!mouseDown) return;
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (!dragging) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        dragging = true;
        setDragShield(true, shieldKey); // no window's content takes the pointer while the icon is dragged (verify r1)
        fromRect = this._rectSnap(winInfo);
        // Hide source window during icon drag — the ghost represents it
        prevVisibility = winInfo.element.style.visibility;
        winInfo.element.style.visibility = 'hidden';
        ghost = document.createElement('div');
        ghost.className = 'tab-ghost';
        const ghostIcon = winInfo.backendIconSlot?.children.length ? winInfo.backendIconSlot.children[0].cloneNode(true).outerHTML : (winInfo._typeIcon || '');
        ghost.innerHTML = `<span>${ghostIcon}</span><span>${escHtml(winInfo.title)}</span>`;
        document.body.appendChild(ghost);
      }
      // /uiScale(): ghost is a body child — layout px differ from viewport px
      // under the DPI zoom (see window.js drag note)
      ghost.style.left = (e.clientX / uiScale() + 12) + 'px';
      ghost.style.top = (e.clientY / uiScale() + 12) + 'px';

      targetWin = winInfo._seat ? null : this._detectTabMergeTarget(e.clientX, e.clientY, winInfo.id, [ghost]);
      for (const [, w] of this.windows) {
        w.element.classList.toggle('tab-drop-target', w === targetWin);
      }
    };
    // rAF-coalesce (same as window.js drags): _detectTabMergeTarget forces a
    // style recalc + hit-test per event — once per frame is enough.
    let pendingEv = null, raf = 0;
    const onMove = (e) => {
      if (!mouseDown) return;
      if (dragEndVerdict({ type: 'pointermove', buttons: e.buttons, pointerId: e.pointerId }, feedState).end) { onUp(e, 'released-unseen'); return; } // a move with no button = a release the page never saw
      if (Number.isFinite(e.clientX)) lastPoint = { clientX: e.clientX, clientY: e.clientY };
      pendingEv = e;
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; const ev = pendingEv; pendingEv = null; if (ev && mouseDown) processMove(ev); });
    };

    /** THE END DOOR of the icon drag (verify r1): once, whatever ended it — the release, its cancel, the capture lost,
     *  the window's blur, the page hidden, a move with no button (dragEndVerdict names them); the drop at the pointer's
     *  point, else where it was last seen. */
    const onUp = (e, why = 'release') => {
      if (raf) { cancelAnimationFrame(raf); raf = 0; pendingEv = null; }
      if (feed) { feed.stop(); feed = null; }
      feedState = { active: false, pointerId: null };
      if (!mouseDown) return;
      mouseDown = false;
      setDragShield(false, shieldKey);
      winInfo._lastIconDragEnd = why; // the end's cause (the suites read it)
      const pointed = e && Number.isFinite(e.clientX) && (why === 'release' || why === 'cancel' || why === 'released-unseen');
      e = pointed ? e : (lastPoint || { clientX: startX, clientY: startY });
      if (ghost) { ghost.remove(); ghost = null; }
      for (const [, w] of this.windows) w.element.classList.remove('tab-drop-target');
      if (dragging) {
        // Restore source window visibility
        winInfo.element.style.visibility = prevVisibility;
      }
      if (!dragging) return;
      dragging = false;
      if (why === 'owner-gone') { targetWin = null; return; } // the window closed mid-drag (verify r2 #1): no merge of a window that is leaving

      if (targetWin && targetWin.id !== winInfo.id) {
        if (winInfo._tabChain && winInfo._tabChain === targetWin._tabChain) return;
        if (winInfo._tabChain) this._detachFromChain(winInfo._tabChain, winInfo.id);
        this._mergeDrop(targetWin, winInfo, { x: e.clientX, y: e.clientY, from: fromRect }); // the ONE merge-drop body (the bridge to the explicit second step)
      }
      targetWin = null;
    };
    const onEnd = (e) => {
      const v = dragEndVerdict({ type: e && e.type, buttons: e && e.buttons, pointerId: e && e.pointerId, hidden: typeof document !== 'undefined' && document.hidden === true }, feedState);
      if (v.end) onUp(e, v.why);
    };
  },

  /** THE CHAIN WITNESS (lane desktop-move verify r5 ②): `win._chainAt` on every member of a group THIS PAGE changed — a merge,
   *  a side-by-side, an unsplit, a swap, a reorder, a tear-off (the member that left too), an Undo — read by the layout
   *  manager's chain loop (actHeld): a record older than the change, or one received before a save the server read carried
   *  it, neither breaks the group nor puts its older layout back (the r2 ⑩ class for the group itself: a merge dissolved
   *  300 ms after the drop and its save was swallowed). Stamped by the verbs below and ONLY by them — never by the apply
   *  (applyChainRecord / _detachFromChain / _ungroupLast) or a restore (restoreTabChain). */
  witnessChain(chain, extra = []) {
    const t = Date.now();
    for (const id of [...((chain && chain.tabs) || []), ...extra]) { const w = this.windows.get(id); if (w) w._chainAt = t; }
  },

  /** A FRAME WITH A PLACE OF ITS OWN FOR ITS GUESTS (the talk with one of a team is that conversation's own window: ./team-talk.js). Its host names an element of its content, `win._seat = { el, shown(id | null), front(), keeps(), leave(win) }`, and the guests are drawn in there, one at a time,
   *  beside what the host shows always. In every record it is an ordinary group of tabs, so it is saved, told to other pages, moved between desktops and built again as each of them is. Only its drawing is another: no strip, no halves, and nobody comes in by a drag.
   *  → the seat of this group | null */
  _seatOf(chain) { const host = chain && this.windows.get(chain.tabs[0]); return (host && host._seat) || null; },
  /** the window that a person sees `id` in: the frame, where it sits in one (who closes the window in front closes that), else itself → an id */
  frameOf(id) { const w = this.windows.get(id); return this.seated(w) ? w._tabChain.tabs[0] : id; },
  /** does this window sit in such a place */
  seated(win) { return !!(win && win._tabChain && win._tabChain.tabs[0] !== win.id && this._seatOf(win._tabChain)); },
  /** is the window that a person sees `win` in the one in front: itself, the group it is the tab on show of, or the frame it sits in, whoever is on show there. ON A PHONE only the one on show is: its list of rooms is out of sight behind that talk, so a mark is all that says who else waits. Whoever makes a window blink asks it (`winInfo._inFront`) */
  inFront(win) { const at = this.activeWindowId; return !!win && at != null && (at === win.id || (!this._app?.isMobile && !!(win._seat || this.seated(win)) && this.frameOf(at) === this.frameOf(win.id))); },
  /** A FRAME WITH A SEAT IS ONE WINDOW TO A PERSON, AND SEEN AS ONE: a press anywhere in it, and that it comes to the front, ends the blink of whoever sits in it, those behind the one on show as well. Each of them has a sign of its own, the task bar draws the loudest, and nothing a person
   *  could press reached one behind: the tile of a team's window blinked while that window was in front (the person's picture of 2027-01-02). What waits for an answer stays in For you. On a phone only the one on show is seen. `front`: it comes to the front, and whoever brings it there tells of the windows; on a page that nobody looks at, moved there by another page of theirs, it was seen by nobody */
  seenWhole(win, { front = false } = {}) {
    const c = win && win._tabChain, at = !c || !this._seatOf(c) ? [] : this._app?.isMobile ? [c.tabs[c.active]] : c.tabs; let moved = false; if (!at.length || (front && (document.hasFocus?.() === false || document.hidden))) return false;
    for (const id of at) { const w = this.windows.get(id); if (!w) continue; w._waitWhy?.clear(); if (windowWaits(w)) { w.element.classList.remove('window-waiting'); moved = true; } }
    if (moved && !front) this._notify(); return moved;
  },
  /** WHO IN THIS FRAME WAITS, whoever waits for an answer first → [windows]: what its tile says at the pointer, and where a press on the tile leads. [] of any window that is no such frame */
  whoWaits(win) { const c = win && win._seat && win._tabChain, asks = (w) => Number(!!(w._asks || w._waitWhy?.has('ask'))); return c && c.tabs[0] === win.id ? c.tabs.map((id) => this.windows.get(id)).filter((w) => w && windowSign(w) !== 'none').sort((a, b) => asks(b) - asks(a)) : []; },
  /** where a guest's content is drawn */
  _holdIn(hostWin, guestWin) { (hostWin._seat ? hostWin._seat.el : hostWin.element).appendChild(guestWin.content); },
  /** …and taken out of */
  _letGo(hostWin, guestWin) { (hostWin._seat ? hostWin._seat.el : hostWin.element).removeChild(guestWin.content); },

  createTabChain(hostWin, guestWin, { show = true } = {}) {
    // `recent` (most recent first) = the default side-by-side partner — LOCAL state: never persisted, never in the sync key
    // `show: false` (lane artifacts-auto-open-quiet — an automatic open): the HOST stays the shown, active tab; the guest pulses
    const chain = show ? { tabs: [hostWin.id, guestWin.id], active: 1, layout: 'tabs', recent: [guestWin.id, hostWin.id] } : { tabs: [hostWin.id, guestWin.id], active: 0, layout: 'tabs', recent: [hostWin.id, guestWin.id], _pulseTab: { id: guestWin.id, until: Date.now() + 2400 } };
    hostWin._tabChain = chain;
    guestWin._tabChain = chain;
    this.witnessChain(chain); // this page's act (verify r5 ②)
    // Enforce same desktop: guest inherits host's desktop
    if (hostWin._desktopId) guestWin._desktopId = hostWin._desktopId;
    // Host content hidden, guest content visible (guest = newly dragged in = active)
    (show ? hostWin : guestWin).content.classList.add('tab-hidden');
    this._holdIn(hostWin, guestWin);
    guestWin.element.style.display = 'none';
    guestWin.gridBounds = hostWin.gridBounds ? { ...hostWin.gridBounds } : null;
    if (show) this.activeWindowId = guestWin.id;
    this._normalizeChain(chain);
    this._applyChainLayout(chain);
    this._renderTabBar(chain);
    try { this._app?.stage?.onChainJoined?.(chain); } catch (err) { console.warn('[tab-group] stage onChainJoined failed', err); } // the FRAME is the hero (verify r2)
    this._notify();
  },

  /** Add `guestWin` to `chain` and show it. `placement` (optional) = where it
   *  lands in the strip: `{ afterId }` (right after that tab — on its side in a
   *  split), `{ side, index }` (a slot of a half / the strip, the merge drop's
   *  `_dropSlot`), or a legacy CHAIN index n (= after tabs[n]). A split with no
   *  placement puts it at the end of the RIGHT side (PURE insertTab). */
  addToTabChain(chain, guestWin, placement, { show = true } = {}) {
    const hostWin = this.windows.get(chain.tabs[0]);
    guestWin._tabChain = chain;
    // Enforce same desktop
    if (hostWin?._desktopId) guestWin._desktopId = hostWin._desktopId;
    if (!hostWin) return;
    const where = typeof placement === 'number' ? { afterId: chain.tabs[placement] ?? null } : (placement || {});
    insertTab(chain, guestWin.id, where);
    this.witnessChain(chain); // this page's act (verify r5 ②)
    guestWin.content.classList.add('tab-hidden');
    this._holdIn(hostWin, guestWin);
    guestWin.element.style.display = 'none';
    guestWin.gridBounds = hostWin.gridBounds ? { ...hostWin.gridBounds } : null;
    this._normalizeChain(chain);
    if (!show) {
      // MULTIVIEW D5 (a): a QUIET arrival — the new tab changes nothing on screen
      // (the two shown panes stay, `active` stays); it pulses once so it is seen
      chain._pulseTab = { id: guestWin.id, until: Date.now() + 2400 };
      this._applyChainLayout(chain);
      this._renderTabBar(chain);
      this._notify();
      return;
    }
    this._renderTabBar(chain);
    // Activate the tab that was just dropped — not the last one (dropping
    // between tabs used to light up an unrelated trailing tab)
    this.switchTab(chain, chain.tabs.indexOf(guestWin.id));
    try { this._app?.stage?.onChainJoined?.(chain); } catch (err) { console.warn('[tab-group] stage onChainJoined failed', err); } // the FRAME is the hero (verify r2)
    this._notify();
  },

  // ── SPLIT (§4.6) ──────────────────────────────────────────────────────
  /** The ONE validation of `split` against `tabs` (PURE chain-layout.js). */
  _normalizeChain(chain) { return normalizeChain(chain); },

  /** Render the chain's LAYOUT: which pane contents are displayed, the host's
   *  grid columns, the divider. Idempotent; every chain mutation ends here. */
  _applyChainLayout(chain) {
    if (!chain) return;
    const host = this.windows.get(chain.tabs[0]); if (!host) return;
    const seat = host._seat || null; if (seat && chain.layout === 'split') { chain.layout = 'tabs'; delete chain.split; }   // (a seat has no halves, whatever a record says)
    this._normalizeChain(chain);
    const split = chain.layout === 'split' ? chain.split : null;
    const shown = new Set(displayedPanes(chain)); if (seat) shown.add(host.id);
    for (const id of chain.tabs) {
      const w = this.windows.get(id); if (!w) continue;
      const c = w.content;
      c.classList.toggle('tab-hidden', !shown.has(id));
      const paneIdx = split ? split.pair.indexOf(id) : -1;
      c.classList.toggle('tab-split-pane', paneIdx >= 0);
      c.classList.toggle('tab-split-focus', paneIdx >= 0 && chain.tabs[chain.active] === id);
      c.style.gridColumn = paneIdx === 0 ? '1' : paneIdx === 1 ? '3' : '';
    }
    const el = host.element;
    let divider = el.querySelector(':scope > .tab-split-divider');
    if (split) {
      if (!divider) {
        divider = document.createElement('div');
        divider.className = 'tab-split-divider';
        divider.title = t('Drag to resize the panes — double-click to even them out, right-click for Unsplit / Swap');
        this._setupSplitDivider(chain, divider);
        el.appendChild(divider);
      }
      el.classList.add('tab-split');
      el.style.gridTemplateColumns = splitColumns(split.ratio, this._paneMins(split));
    } else {
      if (divider) divider.remove();
      el.classList.remove('tab-split');
      el.style.gridTemplateColumns = '';
    }
    this.syncHiddenViews?.(); // a pane's display just changed (inc-mu6bfv1t-4drq: every hider suspends)
    seat?.shown(chain.active > 0 ? chain.tabs[chain.active] : null);
  },

  /** Strip every split mark off a window that is leaving a chain / a host that is no longer one. */
  _clearSplitDom(win) {
    if (!win) return;
    win.element.classList.remove('tab-split', 'split-resizing');
    win.titleBar?.querySelector(':scope > .tab-split-btn')?.remove();
    win.titleBar?.classList.remove('split-btn-hidden');
    if (win.titleBar) { this._titleRO?.unobserve(win.titleBar); if (win.titleBar._vsTailHalf) { this._titleRO?.unobserve(win.titleBar._vsTailHalf); win.titleBar._vsTailHalf = null; } }
    win.element.style.gridTemplateColumns = '';
    win.element.querySelector(':scope > .tab-split-divider')?.remove();
    win.content.classList.remove('tab-split-pane', 'tab-split-focus');
    win.content.style.gridColumn = '';
  },

  _resizePanes(chain) {
    for (const id of displayedPanes(chain)) { const w = this.windows.get(id); if (w && w.onResize) w.onResize(); }
  },

  /** The split pair's OWN pane floors [left, right] (layout px; `winInfo.paneMinWidth`, 0 = none) — splitColumns turns
   *  them into the tracks' minimums. */
  _paneMins(split) {
    return split && Array.isArray(split.pair) ? split.pair.map((id) => { const w = this.windows.get(id); return (w && w.paneMinWidth) || 0; }) : [0, 0];
  },

  /** A window's OWN floor as a split PANE (layout px; null/0 clears — lane I verify r1, 2026-09-25: a bound live view
   *  dragged to the divider's clamp was 134 px beside a bar whose never-fold set was 169–222 px, its toggle cut and its
   *  ⋯ clipped out). While the window is a pane of a split its grid track never renders narrower (chain-layout.js
   *  splitColumns — capped at SPLIT_PANE_MIN_MAX so a host at the window floor still holds it); the divider stops there
   *  and the partner takes the rest; the ratio is untouched. A free window is unaffected (its floor is the .window
   *  320 px), a tab that is not a pane too; the value waits for the next split. Local to this client (never persisted:
   *  every client's view measures its own). The phone layout ignores the grid (style.css). */
  setPaneMinWidth(id, px) {
    const win = this.windows.get(id); if (!win) return;
    const v = paneMinPx(px) || null;
    if ((win.paneMinWidth || null) === v) return;
    win.paneMinWidth = v;
    const chain = win._tabChain;
    if (!chain || chain.layout !== 'split' || !chain.split || !chain.split.pair.includes(id)) return;
    const host = this.windows.get(chain.tabs[0]); if (!host) return;
    host.element.style.gridTemplateColumns = splitColumns(chain.split.ratio, this._paneMins(chain.split));
    requestAnimationFrame(() => this._resizePanes(chain)); // the partner pane just changed width
  },

  /** The divider drag — this repository's three laws: a PER-DRAG
   *  AbortController (a per-render one tears itself down mid-drag),
   *  rAF-coalesced moves, and ONE kind of pixel: the host's bounding rect and
   *  `clientX` are both VIEWPORT px, so the ratio is scale-free under the body
   *  zoom (inc-mtdrm922 — `clientWidth` is layout px and never enters). */
  _setupSplitDivider(chain, divider) {
    let ctl = null, raf = 0, pending = null;
    const host = () => this.windows.get(chain.tabs[0]);
    const end = () => { if (ctl) { ctl.abort(); ctl = null; } if (raf) { cancelAnimationFrame(raf); raf = 0; } pending = null; };
    const apply = (e) => {
      const h = host(); if (!h || chain.layout !== 'split') return;
      const r = h.element.getBoundingClientRect();
      if (!(r.width > 0)) return;
      this.setSplitRatio(chain, (e.clientX - r.left) / r.width, { notify: false });
    };
    divider.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || chain.layout !== 'split') return;
      e.preventDefault(); e.stopPropagation();
      end(); ctl = new AbortController();
      const startRatio = chain.split.ratio;
      divider.classList.add('dragging'); host()?.element.classList.add('split-resizing');
      const onMove = (ev) => { pending = ev; if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const x = pending; pending = null; if (x) apply(x); }); };
      // a drag that MOVED the divider holds its ratio until a save carries it (verify r1 ①: a record held for this
      // pointerup must not overwrite it — PURE holdRatio / heldRatio)
      const onUp = () => { const h = host(); end(); divider.classList.remove('dragging'); h?.element.classList.remove('split-resizing'); if (chain.layout === 'split' && chain.split && Math.abs(chain.split.ratio - startRatio) > 0.005) this._holdSplitRatio(chain); this._resizePanes(chain); this._notify(); };
      startPointerDrag(divider, e, { onMove, onEnd: onUp, signal: ctl.signal, shield: 'divider:' + chain.tabs[0] }); // THE feed (verify r2 census): captured on the divider, every end kind (blur / hidden / a release the page never saw used to leave the panes resizing)
    });
    divider.addEventListener('dblclick', (e) => { e.stopPropagation(); const r0 = chain.split ? chain.split.ratio : null; this.setSplitRatio(chain, SPLIT_RATIO_DEFAULT); if (chain.split && r0 !== null && Math.abs(chain.split.ratio - r0) > 0.005) this._holdSplitRatio(chain); });
    divider.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); this._showSplitMenu(chain, e.clientX, e.clientY); });
  },

  /** A USER's divider act (the drag's release, the double-click) — the one stamp site (a method so a chrome
   *  control can neuter it). Released by layout.js when the save carrying it leaves. */
  _holdSplitRatio(chain) { holdRatio(chain, Date.now()); },

  setSplitRatio(chain, ratio, { notify = true } = {}) {
    if (!chain || chain.layout !== 'split' || !chain.split) return;
    const host = this.windows.get(chain.tabs[0]); if (!host) return;
    chain.split.ratio = clampRatio(ratio);
    host.element.style.gridTemplateColumns = splitColumns(chain.split.ratio, this._paneMins(chain.split));
    if (notify) { this._resizePanes(chain); this._notify(); }
    else if (!this._splitResizeRaf) this._splitResizeRaf = requestAnimationFrame(() => { this._splitResizeRaf = 0; this._resizePanes(chain); });
  },

  /** Where a window stands NOW, as the undo snapshots record it: the element's
   *  inline rect + z + gridBounds + its snap memory (a snapped window restored
   *  by rect alone would forget it was snapped). */
  _rectSnap(w) {
    if (!w) return null;
    return { id: w.id, left: w.element.style.left, top: w.element.style.top, width: w.element.style.width, height: w.element.style.height, z: w.element.style.zIndex, gridBounds: w.gridBounds ? { ...w.gridBounds } : null, isSnapped: !!w._isSnapped, preSnapBounds: w._preSnapBounds || null };
  },

  /** A deep copy of the chain's persisted layout (the undo snapshots' `chainBefore`). */
  _chainLayoutSnap(chain) {
    const sp = chain.split;
    return { layout: chain.layout, order: [...(chain.order || chain.tabs)], split: sp ? { pair: [...sp.pair], ratio: sp.ratio, left: [...(sp.left || [])], right: [...(sp.right || [])] } : null, activeId: chain.tabs[chain.active] };
  },

  /** BIND: show `guestWin` beside `anchorWin` in ONE chain (the anchor's chain
   *  wins; the guest leaves its own). `side` is where the guest lands on a
   *  TABS chain — named by the CALLER's verb, never by a pointer position
   *  (split UX R2); on a chain that is ALREADY split the anchor keeps its side
   *  and the guest goes to the other one (PURE enterSplit — "beside" never
   *  covers the anchor). `announce` (a user's explicit act) snapshots BEFORE
   *  the mutation and offers Undo for 5 s (R5); the programmatic bind
   *  (`createWindow({intoChain})`) stays silent. `focus: 'anchor'` keeps the
   *  focus on the window the user ACTED ON — every user verb passes it (the
   *  strip's button, the window menu's "Beside {name}", command mode's
   *  splitBeside; split r1); the default 'guest' is the programmatic bind's and
   *  the live view's (whose guest IS the acted-on window). `freeRect` (F3, a
   *  merge that lands side by side) = where the guest stood BEFORE the merge:
   *  the snapshot treats it as a free window, so Undo puts it back there;
   *  `unsplitAction` adds the toast's second button (Unsplit — stay grouped);
   *  `unsplitOrder` (the merge's strip order at the drop) is where that Unsplit
   *  puts the tabs back — the slot the window was DROPPED on, the tabs
   *  setting's own result (v2 verify r1 ③) — while nothing else has moved. */
  bindSplit(anchorWin, guestWin, { side = 'right', announce = false, focus = 'guest', freeRect = null, unsplitAction = false, unsplitOrder = null, quiet = false } = {}) {
    if (!anchorWin || !guestWin || anchorWin.id === guestWin.id) return null;
    if (anchorWin.type === 'form' || guestWin.type === 'form') return null; // lane dialog-yield: a form is never a pane
    if (anchorWin._seat || guestWin._seat || this.seated(anchorWin)) return null;   // …nor is a frame with a seat, and in a seat there are no halves
    let snap = null;
    if (announce) {
      // the element that SHOWS a window right now: a chain guest is drawn by its host
      const shownBy = (w) => (w._tabChain ? this.windows.get(w._tabChain.tabs[0]) || w : w);
      const ac = anchorWin._tabChain;
      const guestWasFree = !!freeRect || !(ac && guestWin._tabChain === ac); // free, or in ANOTHER chain (it comes back out free where that group stood)
      snap = {
        anchorId: anchorWin.id, guestId: guestWin.id, guestWasFree,
        guestRect: freeRect || this._rectSnap(shownBy(guestWin)), hostRect: this._rectSnap(shownBy(anchorWin)),
        chainBefore: guestWasFree ? null : this._chainLayoutSnap(ac),
      };
    }
    if (guestWin._tabChain && guestWin._tabChain !== anchorWin._tabChain) this._detachFromChain(guestWin._tabChain, guestWin.id);
    let chain = anchorWin._tabChain;
    // `quiet` (createWindow's asked quiet — an automatic open): the guest joins as a quiet, pulsing tab, so the anchor's pane is never hidden on the way to the split
    if (!chain) { this.createTabChain(anchorWin, guestWin, { show: !quiet }); chain = anchorWin._tabChain; }
    else if (!chain.tabs.includes(guestWin.id)) this.addToTabChain(chain, guestWin, undefined, { show: !quiet });
    if (!chain) return null;
    this._withdrawMergeToast(chain); // the bridge's offer is taken — by this act, whichever entry made it
    enterSplit(chain, { anchorId: anchorWin.id, guestId: guestWin.id, side });
    this.witnessChain(chain); // this page's act (verify r5 ②)
    const focusWin = focus === 'anchor' ? anchorWin : guestWin;
    chain.active = Math.max(0, chain.tabs.indexOf(focusWin.id));
    this._normalizeChain(chain);
    this._applyChainLayout(chain);
    this._renderTabBar(chain);
    this.activeWindowId = focusWin.id;
    requestAnimationFrame(() => this._resizePanes(chain));
    this._noteChainAct([...chain.tabs]); // THE HELD CHAIN ACT (verify r5): a record that predates the split never undoes it
    this._notify();
    if (snap && chain.layout === 'split') {
      snap.chain = chain; snap.pairAfter = [...chain.split.pair];
      const nameOf = (id) => windowTitle(this.windows.get(id)); // closure 2: the full title as the release showed it; a title-less window by its kind, never its id
      const actions = [{ label: t('Undo'), run: () => this.undoSplit(snap) }];
      // F3's second button: stay grouped, as tabs (never silent when the split is already gone) — at the drop slot
      // while the strip is still the one this bind made (a later reorder is the user's and stays)
      const stripAfter = [...chain.order];
      const untouched = () => chain.order.length === stripAfter.length && chain.order.every((id, i) => id === stripAfter[i]);
      if (unsplitAction) actions.push({ label: t('Unsplit'), run: () => (chain.layout === 'split' ? this.unbindSplit(chain, { order: Array.isArray(unsplitOrder) && untouched() ? unsplitOrder : null }) : showToast(t('Not shown side by side'))) });
      showToast(t('Side by side: {left} | {right}', { left: nameOf(chain.split.pair[0]), right: nameOf(chain.split.pair[1]) }), { actions });
    }
    return chain;
  },

  /** UNBIND: back to tabs; nothing leaves the chain, nothing moves (the strip
   *  keeps "left then right" — the order normalize already holds). `order`
   *  (the merge-as-split toast's Unsplit only) = the strip to return to. */
  unbindSplit(chain, { order = null } = {}) {
    if (!chain || chain.layout !== 'split') return;
    chain.layout = 'tabs'; delete chain.split;
    this.witnessChain(chain); // this page's act (verify r5 ②)
    if (Array.isArray(order)) chain.order = order.map(String); // normalize keeps it only as a permutation of the members
    this._normalizeChain(chain);
    this._applyChainLayout(chain);
    this._renderTabBar(chain);
    requestAnimationFrame(() => this._resizePanes(chain));
    this._noteChainAct([...chain.tabs]); // THE HELD CHAIN ACT (verify r5)
    this._notify();
  },

  /** "Swap left and right": the SIDE LISTS change places with the pair (PURE
   *  swapSides; the sync key carries the cut and the pair order — other
   *  clients rebuild; the ratio stays the ratio). */
  swapSplit(chain) {
    if (!chain || chain.layout !== 'split') return;
    swapSides(chain);
    this.witnessChain(chain); // this page's act (verify r5 ②)
    this._normalizeChain(chain);
    this._applyChainLayout(chain);
    this._renderTabBar(chain);
    requestAnimationFrame(() => this._resizePanes(chain));
    this._noteChainAct([...chain.tabs]); // THE HELD CHAIN ACT (verify r5)
    this._notify();
  },

  /** THE ONE PATH FOR A STRIP MOVE (split tabs v2): the tab drag's drop, the
   *  keyboard move, a plugin. PURE moveTab (a reorder; crossing the boundary
   *  moves the tab to the other side, an emptied side ends the split — never a
   *  new split) → normalize → re-derive → notify. Returns whether anything
   *  changed (the structural key moved); a drop on its own slot is a no-op. */
  moveTabInChain(chain, id, { side = null, index = null } = {}) {
    if (!chain || !Array.isArray(chain.tabs) || !chain.tabs.includes(id)) return false;
    const before = chainSyncKey(chain);
    moveTab(chain, id, { side, index });
    this._normalizeChain(chain);
    if (chainSyncKey(chain) === before) return false;
    this.witnessChain(chain); // this page's act (verify r5 ②)
    this._applyChainLayout(chain);
    this._renderTabBar(chain);
    if (this.activeWindowId && !chain.tabs.includes(this.activeWindowId)) this.activeWindowId = chain.tabs[chain.active];
    requestAnimationFrame(() => this._resizePanes(chain));
    this._noteChainAct([...chain.tabs]); // THE HELD CHAIN ACT (verify r5)
    this._notify();
    return true;
  },

  /** Ctrl+Shift+PageUp / PageDown (and command mode `{` / `}`): move the ACTIVE
   *  window's tab one place left / right WITHIN ITS OWN LIST (its side in a
   *  split, the strip in tabs). At the list's edge nothing moves (false). */
  moveActiveTab(dir) {
    const w = this.windows.get(this.activeWindowId);
    const chain = w && w._tabChain;
    if (!chain || chain.tabs.length < 2) return false;
    this._normalizeChain(chain);
    const list = chain.layout === 'split' ? (chain.split.left.includes(w.id) ? chain.split.left : chain.split.right) : chain.order;
    const at = list.indexOf(w.id) + (dir < 0 ? -1 : 1);
    if (at < 0 || at >= list.length) return false;
    return this.moveTabInChain(chain, w.id, { side: chain.layout === 'split' ? (chain.split.left.includes(w.id) ? 'left' : 'right') : null, index: at });
  },

  /** The strip's button in the tabs state (command mode `v`, the merge toast's
   *  "Show side by side"): the ACTIVE tab beside its default partner (PURE
   *  splitPartner — the most recent other tab, else the next neighbour), EACH ON
   *  THE SIDE IT ALREADY SITS ON in the strip (PURE splitSideFor — a split never
   *  moves a tab across the strip; inc-mv4q1u6b-ksyh: "the active tab on the
   *  left" put the owner's right tab in the left pane); the focus stays on the
   *  active tab. */
  splitActive(chain, { announce = false } = {}) {
    if (!chain || chain.layout === 'split' || !Array.isArray(chain.tabs) || chain.tabs.length < 2 || this._seatOf(chain)) return null;
    const anchor = this.windows.get(chain.tabs[chain.active]);
    const guest = this.windows.get(splitPartner(chain, chain.recent));
    if (!anchor || !guest) return null;
    const at = splitSideFor(chain, anchor.id, guest.id);
    return this.bindSplit(anchor, guest, { side: at ? at.side : 'right', announce, focus: 'anchor' });
  },

  /** R5: put back what an announced bind changed — ONLY while nothing else has
   *  touched the group since (same chain object, still split, same pair, both
   *  windows alive and in it); otherwise SAY so (never a silent no-op). A guest
   *  that was free comes back out at its own rect, the host at its rect; a guest
   *  that was already a tab goes back to the chain's previous layout — its side
   *  lists and strip order too — nothing moves. */
  undoSplit(snap) {
    const chain = snap && snap.chain;
    const anchor = snap && this.windows.get(snap.anchorId), guest = snap && this.windows.get(snap.guestId);
    const pairSame = !!(chain && chain.split && Array.isArray(snap.pairAfter) && chain.split.pair[0] === snap.pairAfter[0] && chain.split.pair[1] === snap.pairAfter[1]);
    if (!chain || chain.layout !== 'split' || !pairSame || !this.windows.has(snap.anchorId) || !this.windows.has(snap.guestId) || anchor._tabChain !== chain || guest._tabChain !== chain) {
      showToast(t('Nothing to undo any more — the group changed'));
      return false;
    }
    const put = (r) => {
      const w = r && this.windows.get(r.id); if (!w) return;
      w.element.style.left = r.left; w.element.style.top = r.top; w.element.style.width = r.width; w.element.style.height = r.height;
      if (r.z) w.element.style.zIndex = r.z;
      w.gridBounds = r.gridBounds ? { ...r.gridBounds } : null;
      if ('isSnapped' in r) { w._isSnapped = !!r.isSnapped; w._preSnapBounds = r.preSnapBounds || null; }
    };
    if (snap.guestWasFree) {
      this._detachFromChain(chain, guest.id); // normalizes: a side left empty ⇒ tabs; a one-tab chain ungroups
      put({ ...snap.guestRect, id: guest.id });
      const host = this.windows.get(chain.tabs[0]) || anchor;
      put({ ...snap.hostRect, id: host.id });
      // a window dropped onto a chain ALREADY split (v2 verify r1 ④): the split goes back to its sides, order and
      // pair from BEFORE the drop — the detach alone would show the neighbour of the slot it left
      const b = snap.chainBefore;
      if (b && chain.tabs.length >= 2 && Array.isArray(b.order) && b.order.length === chain.tabs.length && b.order.every((id) => chain.tabs.includes(id))) this._restoreChainLayout(chain, b);
      this._normalizeChain(chain);
      requestAnimationFrame(() => { if (guest.onResize) guest.onResize(); this._resizePanes(chain); });
    } else {
      this._restoreChainLayout(chain, snap.chainBefore || { layout: 'tabs' });
    }
    this._noteChainAct([...chain.tabs, snap.guestId]); // THE HELD CHAIN ACT (verify r5)
    this._notify();
    return true;
  },

  /** Put a chain back to a `_chainLayoutSnap` (the undo snapshots): layout, strip order, sides + pair + ratio,
   *  the active tab — over the SAME members. */
  _restoreChainLayout(chain, b) {
    this.witnessChain(chain); // the Undo is this page's act (verify r5 ②)
    chain.layout = b.layout === 'split' && b.split ? 'split' : 'tabs';
    if (Array.isArray(b.order)) chain.order = [...b.order];
    if (chain.layout === 'split') chain.split = { pair: [...b.split.pair], ratio: b.split.ratio, dir: 'row', left: [...(b.split.left || [])], right: [...(b.split.right || [])] }; else delete chain.split;
    const ai = chain.tabs.indexOf(b.activeId);
    if (ai >= 0) chain.active = ai;
    this._normalizeChain(chain);
    this._applyChainLayout(chain);
    this._renderTabBar(chain);
    requestAnimationFrame(() => this._resizePanes(chain));
  },

  /** The two verbs of a split (the badge click and the divider's right-click). */
  _showSplitMenu(chain, x, y) {
    if (!chain || chain.layout !== 'split') return null;
    return showContextMenu(x, y, [
      { label: t('Unsplit'), action: () => this.unbindSplit(chain) },
      { label: t('Swap left and right'), action: () => this.swapSplit(chain) },
    ], 'taskbar-context-menu');
  },

  /** The bridge between the two steps (R1): called ONLY by the three user merge
   *  drops (icon drag / tab drag / title-bar drag, through their one body
   *  `_mergeDrop`) — never by restore, a remote sync or a programmatic chain.
   *  A target that was ALREADY split (either setting) ⇒ `_announceSplitJoin`
   *  (say so + Undo — v2 verify r1 ④). `window.mergeDropLayout` is read HERE,
   *  at the drop (split tabs v2, F3): 'split' lands the merge side by side at
   *  once — the dragged window beside the tab it joined, on the side of it it
   *  was DROPPED on in the strip (PURE splitSideFor, inc-mv4q1u6b-ksyh) —
   *  with a toast offering Undo (the dragged window back where it stood,
   *  `from`) and Unsplit (stay grouped as tabs, at the drop slot — r1 ③); the
   *  default 'tabs' keeps the two steps: the button pulses once (1.2 s; none
   *  under prefers-reduced-motion) and a toast offers the second step. */
  _afterUserMerge(chain, { dragged = null, from = null, before = null } = {}) {
    if (!chain || !Array.isArray(chain.tabs) || chain.tabs.length < 2) return;
    if (typeof matchMedia === 'function' && matchMedia(VC_PHONE_MEDIA).matches) return; // the phone shows one pane — nothing to offer
    const draggedWin = dragged && chain.tabs.includes(dragged.id) ? dragged : this.windows.get(chain.tabs[chain.active]);
    if (chain.layout === 'split') { this._announceSplitJoin(chain, { dragged: draggedWin, from, before }); return; } // the target was ALREADY split (either setting)
    if ((this._settings?.get('window.mergeDropLayout') ?? 'tabs') === 'split' && draggedWin) {
      const anchor = this.windows.get(splitPartner({ ...chain, active: chain.tabs.indexOf(draggedWin.id) }, chain.recent));
      const at = anchor && anchor !== draggedWin ? splitSideFor(chain, anchor.id, draggedWin.id) : null; // where it was dropped: a split never moves a tab across the strip
      if (at) { this.bindSplit(anchor, draggedWin, { side: at.side, announce: true, focus: 'guest', freeRect: from || null, unsplitAction: true, unsplitOrder: [...chain.order] }); return; }
    }
    chain._pulseUntil = Date.now() + 1200;
    const host = this.windows.get(chain.tabs[0]);
    const btn = host?.titleBar.querySelector(':scope > .tab-split-btn');
    if (btn) { btn.classList.remove('pulse'); void btn.offsetWidth; btn.classList.add('pulse'); }
    setTimeout(() => { const h = this.windows.get(chain.tabs[0]); h?.titleBar.querySelector(':scope > .tab-split-btn')?.classList.remove('pulse'); }, 1250);
    this._withdrawMergeToast(chain);
    // the toast is kept on the chain so a split taken ANY other way withdraws it
    // (bindSplit); should its action still run after the group changed (a remote
    // apply, a detach), it SAYS why — never a silent no-op (split r1)
    chain._mergeToast = showToast(t('Grouped as tabs'), { action: { label: t('Show side by side'), run: () => {
      chain._mergeToast = null;
      const alive = chain.tabs.length >= 2 && chain.tabs.every((id) => this.windows.get(id)?._tabChain === chain);
      if (!alive) return showToast(t('The tab group changed — nothing to show side by side'));
      if (chain.layout === 'split') return showToast(t('Already shown side by side'));
      this.splitActive(chain, { announce: true });
    } } });
  },

  /** THE THREE USER MERGE DROPS' ONE BODY (icon drag, tab drag, title-bar drag): the dragged window joins the
   *  target's chain at the slot under the pointer (a new chain when the target has none), then the bridge
   *  (_afterUserMerge) runs ONCE with the target chain's layout from BEFORE the drop (the undo of a drop onto a
   *  chain that was already split puts that layout back — v2 verify r1 ④). */
  _mergeDrop(targetWin, win, { x, y, from = null } = {}) {
    if (targetWin?.type === 'form' || win?.type === 'form') { showToast(t('A form stays a window of its own')); return; } // lane dialog-yield: a form is its dialog's size, never a tab
    // MULTIVIEW D3: the drop between two LIVE VIEWS OF THE SAME SESSION folds the
    // dragged one back into the other (PURE foldBackTarget over the target and,
    // when it heads a group, its members) — never a chain of two views of one session
    const fold = this._liveFoldTarget(targetWin, win);
    if (fold && this._app?.foldBackLive) { this._app.foldBackLive(win, fold); return; }
    const tc = targetWin._tabChain;
    const before = tc ? this._chainLayoutSnap(tc) : null;
    if (tc) this.addToTabChain(tc, win, this._dropSlot(targetWin, x, y)); // the strip slot under the pointer (in a split: its half)
    else this.createTabChain(targetWin, win);
    this._noteChainAct(win._tabChain ? [...win._tabChain.tabs] : [win.id]); // THE HELD CHAIN ACT (verify r5): a record that predates the merge never breaks it
    this._afterUserMerge(win._tabChain, { dragged: win, from, before }); // never from restore / sync; F3 may land it side by side
  },

  /** MULTIVIEW D3: the live view `win` folds back into, when the drop target (or
   *  a member of the group it heads) is another live view of the same session. */
  _liveFoldTarget(targetWin, win) {
    const facts = (w) => { let sid = null; try { sid = w?._browserLive?.state?.().sessionId || w?._openSpec?.sessionId || null; } catch { sid = w?._openSpec?.sessionId || null; } return { id: w?.id, type: w?.type, sessionId: sid }; };
    const members = targetWin?._tabChain ? targetWin._tabChain.tabs.map((id) => this.windows.get(id)).filter(Boolean) : [targetWin];
    const id = foldBackTarget(facts(win), members.map(facts));
    return id ? this.windows.get(id) || null : null;
  },

  /** A USER merge onto a chain that was ALREADY split (v2 verify r1 ④ — as shipped it was silent, under either
   *  setting): the dragged window joined the half under the pointer and is SHOWN there. Say so, naming the new
   *  pair, and offer Undo: the window back where it stood before the drag (`from`), the split back to its layout
   *  before the drop (`before`). The ordinary undo guards hold (the pair unchanged since, both alive). */
  _announceSplitJoin(chain, { dragged = null, from = null, before = null } = {}) {
    if (!dragged || !from || chain.layout !== 'split' || !chain.split) return;
    const si = chain.split.pair.indexOf(dragged.id);
    const other = si < 0 ? null : this.windows.get(chain.split.pair[1 - si]);
    const host = this.windows.get(chain.tabs[0]);
    if (!other || !host) return;
    const snap = { chain, anchorId: other.id, guestId: dragged.id, guestWasFree: true, guestRect: from, hostRect: this._rectSnap(host), chainBefore: before && before.layout === 'split' ? before : null, pairAfter: [...chain.split.pair] };
    const nameOf = (id) => windowTitle(this.windows.get(id)); // closure 2: the full title as the release showed it; a title-less window by its kind, never its id
    showToast(t('Side by side: {left} | {right}', { left: nameOf(chain.split.pair[0]), right: nameOf(chain.split.pair[1]) }), { actions: [{ label: t('Undo'), run: () => this.undoSplit(snap) }] });
  },

  /** Remove the post-merge toast of `chain` (if it is still up). */
  _withdrawMergeToast(chain) {
    const el = chain && chain._mergeToast;
    if (!el) return;
    chain._mergeToast = null;
    const stack = el.parentElement;
    el.remove();
    if (stack && stack.id === 'global-toasts' && !stack.children.length) stack.remove();
  },

  /** A pane tab's underline colour = the pane's OWNER colour: its badge's first
   *  dot, else the session's own colour, else a colour keyed on the window id
   *  (ownerSeq gives every id a slot). */
  _paneColorOf(win) {
    const dot = win?._ownerBadge?.dots?.[0]?.color;
    if (dot) return String(dot);
    const sid = this._app?.sessions?.get?.(win?.id)?.sessionId;
    return ownerColor(sid || win?.id || '');
  },

  /** The ownership badge element (§4.6): one dot per owner, names one per line in the title. */
  _ownerBadgeEl(badge) {
    const el = document.createElement('span');
    el.className = 'win-owner-badge';
    const dots = (badge && Array.isArray(badge.dots) ? badge.dots : []).slice(0, 6);
    for (const d of dots) {
      const dot = document.createElement('i');
      dot.className = 'win-owner-dot';
      dot.style.background = String(d.color || '');
      el.appendChild(dot);
    }
    el.title = dots.map((d) => String(d.name || d.sessionId || '')).join('\n');
    return el;
  },

  /** The MINI INBOX badge element (design-user-inbox-reply §3): a <button> with
   *  the inbox SVG (aria-hidden, icons.js) + the count as TEXT, coloured by
   *  `data-urgency`, labelled in plain words (never the session name — a peer-
   *  controlled string; the popover names the session as text). The mousedown
   *  stops HERE so the title bar's drag / focus and the For-you panel's
   *  outside-click closer never see it; the click opens this window's mini inbox. */
  _inboxBadgeEl(winId, badge) {
    const n = Math.max(0, Math.floor(Number(badge && badge.count) || 0));
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'win-inbox-badge';
    el.dataset.key = `${n}:${(badge && badge.urgency) || ''}`;
    el.dataset.urgency = String((badge && badge.urgency) || 'normal');
    el.innerHTML = UI_ICONS.inbox;
    const num = document.createElement('span');
    num.className = 'win-inbox-n';
    num.textContent = inboxCountText(n); // the number stays, never wider than 99+ (the label says the real count)
    el.appendChild(num);
    const label = t('{n} items from this agent', { n });
    el.title = label;
    el.setAttribute('aria-label', label);
    el.addEventListener('mousedown', (e) => e.stopPropagation());
    el.addEventListener('dblclick', (e) => e.stopPropagation());
    const owner = this.windows.get(winId);   // r2355: the window held — a lone window's title-bar badge is not drawn again on a re-key
    el.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); this._app?.openMiniInbox?.(el, owner ? owner.id : winId); });
    return el;
  },

  /** A window entered / left a chain (or its chain was re-rendered): `winInfo.onChainChanged` lets it re-decide what
   *  it shows — a seamless desktop-app window PAUSES in a chain (the tab bar lives in the title bar it would fold;
   *  docs/design-desktop-apps-seamless §3.3). Deferred a microtask so the chain's own bookkeeping has settled. */
  /** THE HELD CHAIN ACT's door (stage-blank verify r5): a chain the USER changed here — a tab torn off, a merge drop, a
   *  strip move, a split verb — is told to the layout manager, which holds it against a record that predates it
   *  (layout.js noteChainAct). Never from a restore, an apply or a close (those have their own ways). */
  _noteChainAct(ids) {
    const list = (ids || []).filter(Boolean).map(String);
    if (!list.length) return;
    const first = this.windows.get(list[0]);
    try { this._app?.layoutManager?.noteChainAct?.(list, first ? first._desktopId : null); } catch (err) { console.warn('[tab-group] noteChainAct failed', err); }
  },

  _notifyChainChange(ids) {
    queueMicrotask(() => { for (const id of ids) { const w = this.windows.get(id); if (w && typeof w.onChainChanged === 'function') { try { w.onChainChanged(); } catch (e) { console.warn('[tab-group] onChainChanged threw:', e); } } } });
  },

  _renderTabBar(chain) {
    const hostWin = this.windows.get(chain.tabs[0]);
    if (!hostWin) return;
    this._normalizeChain(chain); // the halves read the side lists (a pre-v2 record is repaired by rule — idempotent)
    this._notifyChainChange([...chain.tabs]);
    if (hostWin._seat) return;   // (what stands in a seat is told by the host's own list: its title bar stays its own)
    // Rebuilding the tab DOM destroys per-tab auth badges — re-apply them
    // after this render instead of waiting for the next identity broadcast.
    queueMicrotask(() => {
      // Purge the host's pre-merge standalone badge (it reads as a stray
      // "global" chip left of the tabs), then re-apply per-tab badges.
      hostWin.titleBar.querySelector(':scope > .win-auth-badge')?.remove();
      for (const tid of chain.tabs) {
        const w = this.windows.get(tid);
        if (w && w._authBadge !== undefined) this.setAuthBadge(tid, w._authBadge);
      }
    });
    // Tab-drag listeners are now scoped per-drag (created on mousedown, aborted
    // on mouseup in _setupTabDrag) instead of per-render, so re-rendering the
    // tab bar mid-drag no longer kills an in-flight drag.
    const titleBar = hostWin.titleBar;
    // the mini inbox badge rides each window's TAB while grouped — never a stray standalone one
    for (const tid of chain.tabs) this.windows.get(tid)?.titleBar.querySelector(':scope > .win-inbox-badge')?.remove();
    for (const tid of chain.tabs) this.windows.get(tid)?.titleBar.querySelector(':scope > .win-says')?.remove();   // row B-1c52: …nor a terminal's word (its dot is on its tab)
    // r13466 (2): a hand's scroll survives a redraw — the strip's (and each half's) position, read before the old strip goes
    const keptScroll = this._stripScrollOf(titleBar.querySelector('.tab-bar-tabs'));
    const existing = titleBar.querySelector('.tab-bar-tabs');
    if (existing) existing.remove();
    titleBar.querySelector(':scope > .tab-split-btn')?.remove();
    const standaloneIcon = titleBar.querySelector(':scope > .window-icon-stack');
    if (standaloneIcon) standaloneIcon.style.display = 'none';
    hostWin.titleSpan.style.display = 'none';

    const tabBar = document.createElement('div');
    tabBar.className = 'tab-bar-tabs';
    const wrap = this._settings?.get('window.tabWrap');
    if (wrap) tabBar.classList.add('tab-wrap');
    hostWin.element.classList.toggle('tab-wrap-mode', !!wrap);

    const isSplit = chain.layout === 'split' && chain.split && Array.isArray(chain.split.pair);
    const makeTab = (tabWinId) => {
      const tabWin = this.windows.get(tabWinId);
      if (!tabWin) return null;

      const tab = document.createElement('div');
      tab.className = 'tab-item';
      tab.dataset.winId = tabWinId;

      const iconWrap = document.createElement('span');
      iconWrap.className = 'tab-icon-wrap';
      const markWords = []; // r13404 (c): what the icon copy and the kind mark said rides the tab's ONE hover text (_titleTab)
      // Use composite backend+mode icon if available, else generic type icon
      if (tabWin.backendIconSlot?.children.length) {
        const clone = tabWin.backendIconSlot.children[0].cloneNode(true);
        markWords.push(...this._takeTitles(clone));
        iconWrap.appendChild(clone);
      } else {
        const icon = document.createElement('span');
        icon.className = 'tab-icon';
        icon.innerHTML = tabWin._typeIcon || '';
        iconWrap.appendChild(icon);
      }
      if (tabWin.titleMeta?.agentKind && tabWin.titleMeta.agentKind !== 'primary') {
        const kind = createAgentKindIcon(tabWin.titleMeta.agentKind, { className: 'tab-agent-kind-icon' });
        markWords.push(...this._takeTitles(kind));
        iconWrap.appendChild(kind);
      }
      if (markWords.length) tab.setAttribute('data-mark-words', markWords.join(' · '));
      const label = document.createElement('span');
      label.className = 'tab-label';
      label.textContent = tabWin.title;
      const closeBtn = document.createElement('button');
      closeBtn.className = 'tab-close';
      closeBtn.textContent = '\u2715';
      closeBtn.addEventListener('click', (e) => { e.stopPropagation(); this.requestClose(tabWinId); }); // a user close through the ONE door (the window may answer first) — requestClose → closeWindow → removeFromTabChain → the one retirement; the pre-fix direct removeFromTabChain skipped the purge (inc-mukeyzpt-lpou)

      // A grouped guest's own titlebar is hidden — the tab carries its
      // waiting blink (kept live by refreshTabWaiting via the taskbar funnel).
      wearSign(tab, windowSign(tabWin));
      if (chain._pulseTab && chain._pulseTab.id === tabWinId && Date.now() < chain._pulseTab.until) tab.classList.add('tab-arrived'); // MULTIVIEW D5 (a): a quiet arrival pulses
      const bell = windowMark(tabWin); tab.append(iconWrap, ...(bell ? [bell] : []), label);
      if (tabWin._says) tab.appendChild(saysMark(tabWin._says)); // row B-1c52: a terminal's own word, its dot (window.js _placeSays patches it)
      // §4.6: the OWNERSHIP badge (the session's own colour + name) rides the tab because the guest's title bar is hidden
      if (tabWin._ownerBadge && tabWin._ownerBadge.dots && tabWin._ownerBadge.dots.length) tab.appendChild(this._ownerBadgeEl(tabWin._ownerBadge));
      if (tabWin._inboxBadge && tabWin._inboxBadge.count) tab.appendChild(this._inboxBadgeEl(tabWinId, tabWin._inboxBadge));
      // lane live-bind-door: a window's DEFINING act rides its tab too — `_tabDoor()` (the live view's side-by-side door) is
      // built fresh at every render; shown on the active tab / a shown pane (style.css .tab-door), a guest's title bar never is
      const door = typeof tabWin._tabDoor === 'function' ? tabWin._tabDoor() : null;
      if (door) tab.appendChild(door);
      tab.appendChild(closeBtn);
      // a press SHOWS the tab — on its own side in a split (both halves switchable, split tabs v2)
      tab.addEventListener('mousedown', (e) => {
        if (e.target.closest('.tab-close')) return;
        e.stopPropagation();
        const idx = chain.tabs.indexOf(tabWinId);
        if (idx >= 0 && idx !== chain.active) this.switchTab(chain, idx, { pressed: true });
      });
      // right-click a tab = THAT tab's own window menu (it used to open the host's)
      tab.addEventListener('contextmenu', (e) => {
        if (!this._app) return;
        e.preventDefault(); e.stopPropagation();
        showWindowContextMenu(this._app, tabWinId, e.clientX, e.clientY, { switchSubmenu: true });
      });
      this._setupTabDrag(tab, tabWinId, chain);
      this._titleTab(tab); // r13284: the tab's hover text is the window's WHOLE title (the label shows only what fits)
      paintTab(this._app, tab); // lane cache-warmth-band: the tab's own warmth band, re-applied at every strip rebuild (its map; nothing new computed)
      return tab;
    };

    if (isSplit) {
      // SPLIT TABS v2: TWO HALVES, one per side, on the same grid columns as the
      // panes (the title bar is a subgrid of the host — style.css), the glyph on
      // the boundary over the divider. ≤768px the halves dissolve into ONE strip
      // (left then right) and the glyph hides (R6).
      tabBar.classList.add('tab-bar-split');
      for (const side of ['left', 'right']) {
        const half = document.createElement('div');
        half.className = 'tab-strip-half';
        half.dataset.side = side;
        for (const id of chain.split[side]) { const tab = makeTab(id); if (tab) half.appendChild(tab); }
        tabBar.appendChild(half);
        if (side === 'left') {
          // the divider's mirror on the halves' boundary — paint, not a node
          const glyph = document.createElement('span');
          glyph.className = 'tab-split-glyph';
          glyph.setAttribute('aria-hidden', 'true');
          tabBar.appendChild(glyph);
        }
      }
    } else {
      // tabs: ONE strip in the chain's strip order (PURE visualTabOrder)
      for (const id of visualTabOrder(chain)) { const tab = makeTab(id); if (tab) tabBar.appendChild(tab); }
    }
    this._markStrip(chain, tabBar);

    const controls = titleBar.querySelector('.window-controls');
    titleBar.insertBefore(tabBar, controls);
    this._wireStripScroll(titleBar, tabBar); // r13466 (4)(1): the one-row wheel; a scroll re-fits the marks
    // r13487 M2: the position this redraw owes rides the NEW strip until its frame puts it back — a second redraw in the same task
    // reads it first (_stripScrollOf), never the new strip's nought. M1: the frame puts it back only while no bring-in came since this
    // redraw and the shown tab is the one it was (a switch in the same task — addToTabChain — wins over the old position).
    tabBar._vsOwedScroll = keptScroll;
    const owedShown = this._shownKey(chain), owedSeq = chain._bringSeq || 0;
    // r13466: laid out, the strip takes back a hand's scroll (2); the shown tab's row is brought into view only when the SHOWN tab
    // changed (_keepShown, r13404 (b)); the marks of rows out of view and of narrow tabs are fitted (1)(3)
    requestAnimationFrame(() => {
      if (!tabBar.isConnected) return;
      const owed = tabBar._vsOwedScroll; tabBar._vsOwedScroll = null;
      if ((chain._bringSeq || 0) === owedSeq && this._shownKey(chain) === owedShown) this._restoreStripScroll(tabBar, owed);
      this._keepShown(chain, tabBar); this._fitStripMarks(titleBar);
    });

    // R1/R4: the ONE split button — the entry in the tabs state, the badge in the split state
    if (chain.tabs.length >= 2) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tab-split-btn';
      btn.innerHTML = UI_ICONS.columns;
      this._labelSplitBtn(chain, btn);
      btn.setAttribute('aria-pressed', isSplit ? 'true' : 'false');
      btn.classList.toggle('on', !!isSplit);
      if (!isSplit && chain._pulseUntil && Date.now() < chain._pulseUntil) btn.classList.add('pulse');
      btn.addEventListener('mousedown', (e) => { e.stopPropagation(); });
      btn.addEventListener('dblclick', (e) => { e.stopPropagation(); });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (chain.layout === 'split') { const r = btn.getBoundingClientRect(); this._showSplitMenu(chain, r.left, r.bottom + 2); }
        else this.splitActive(chain, { announce: true });
      });
      titleBar.insertBefore(btn, controls);
      // ONE observer for every host title bar: a < 260 px host hides the button; the CONTROLS' width is published
      // as --split-ctl (the right half's tail, the right column's floor); v2 verify r1 ②: the RIGHT HALF too — its
      // width follows the divider — and _fitSplitTail hides the badge while that column cannot hold it beside a tab
      if (typeof ResizeObserver === 'function') {
        this._titleRO = this._titleRO || new ResizeObserver((entries) => {
          const bars = new Set();
          for (const en of entries) {
            const el = en.target;
            if (el.classList.contains('window-controls')) (el.closest('.window') || el.parentElement)?.style.setProperty('--split-ctl', el.offsetWidth + 'px'); // on the HOST: its grid's right-column floor reads it too (splitColumns), the title bar inherits it
            else if (el.classList.contains('window-titlebar')) el._vsNarrow = en.contentRect.width < 260;
            const tb = el.classList.contains('window-titlebar') ? el : el.closest('.window-titlebar');
            if (tb) bars.add(tb);
          }
          for (const tb of bars) this._fitSplitTail(tb);
        });
        this._titleRO.observe(titleBar);
        if (controls) this._titleRO.observe(controls);
        const right = tabBar.querySelector(':scope > .tab-strip-half[data-side="right"]');
        if (titleBar._vsTailHalf && titleBar._vsTailHalf !== right) this._titleRO.unobserve(titleBar._vsTailHalf);
        titleBar._vsTailHalf = right || null;
        if (right) this._titleRO.observe(right);
      }
      this._fitSplitTail(titleBar); // a render that left the split (or entered it) re-decides without waiting for a resize
    }
  },

  /** The strip button's words (title + aria-label) from the chain AS IT IS NOW:
   *  in the tabs state they name splitPartner(chain, chain.recent) — the window
   *  the click WILL use — on the side the click WILL give it (splitSideFor). `recent` changes on every tab switch, so switchTab
   *  re-labels (split r1: a label computed once at render named a stale partner). */
  _labelSplitBtn(chain, btn) {
    if (!chain || !btn) return;
    const label = chain.layout === 'split' && chain.split && Array.isArray(chain.split.pair) // the same predicate as _renderTabBar's isSplit
      ? t('Shown side by side — click for Unsplit / Swap')
      : this._splitBtnWords(chain);
    btn.title = label;
    btn.setAttribute('aria-label', label);
  },

  _splitBtnWords(chain) {
    const partner = this.windows.get(splitPartner(chain, chain.recent));
    const name = String(partner?.title || '');
    return splitSideFor(chain, chain.tabs[chain.active], partner?.id)?.side === 'left'
      ? t('Show side by side — {name} on the left, this tab on the right', { name })
      : t('Show side by side — this tab on the left, {name} on the right', { name });
  },

  /** THE RIGHT COLUMN'S TAIL (v2 verify r1 ②). The ⫿ badge and the window
   *  controls share column 3 with the right half (style.css reserves them with
   *  a MARGIN — a padding would let the half paint its tabs under them). When
   *  that half — the room left for tabs — would be narrower than a tab with the
   *  badge beside it, the badge steps aside (`.split-btn-hidden`, the < 260 px
   *  host rule's class; the divider's right-click keeps Unsplit / Swap).
   *  Hysteresis for free: hidden, the half is the badge's reservation wider, so
   *  it returns only when the badge fits back beside a tab. Decided on the NEXT
   *  frame: the class resizes an observed element (the half), and deciding
   *  inside the observer's own delivery would loop it. */
  _fitSplitTail(tb) {
    if (!tb || tb._vsFitRaf) return;
    tb._vsFitRaf = requestAnimationFrame(() => {
      tb._vsFitRaf = 0;
      const half = tb.isConnected ? tb.querySelector(':scope > .tab-bar-split > .tab-strip-half[data-side="right"]') : null;
      const hidden = tb.classList.contains('split-btn-hidden');
      const tight = !!half && half.getClientRects().length > 0 && half.clientWidth - (hidden ? SPLIT_BTN_RESERVE_PX : 0) < SPLIT_TAIL_TAB_PX;
      tb.classList.toggle('split-btn-hidden', !!tb._vsNarrow || tight);
      this._fitStripMarks(tb); // r13466 (1)(3): a resize moves the rows and the tabs' widths
    });
  },

  /** The strip's PER-TAB state, in place, by window id (never by position —
   *  the strip is in visual order): `.active` = the focused tab; in a split
   *  each side's SHOWN tab is a `.tab-pane` (the old `.split-member` too) with
   *  its owner colour underline, the focused one also `.tab-split-focus`. The
   *  structure (which half, which order) is _renderTabBar's; a switch only
   *  re-marks — a press never rebuilds the strip under the pointer. */
  /** r13284 — A TAB's HOVER TEXT IS ITS WINDOW's WHOLE TITLE (the owner's report of 2026-12-17: five tabs each read «Al…», and
   *  nothing said which was which). ONE hover text, composed HERE: the whole title first; the prompt-cache warmth's words on the
   *  line under it, where it has any (warmth-chrome.js keeps them on the tab, `data-warmth-words`, and never on the label: an inner
   *  title hides the tab's, and the label is where a person rests the pointer to read a name); a pane shown side by side, its own
   *  note last. Set as TEXT (the title attribute, never markup), wherever the label's text or the words change: makeTab, the
   *  strip's marks (_markStrip), a title change (window.js setTitle), warmth's paint and its OFF. */
  _titleTab(tab) {
    if (!tab) return;
    const win = this.windows.get(tab.dataset.winId);
    const name = win ? String(win.title == null ? '' : win.title) : '';
    const lines = [name, tab.getAttribute('data-mark-words') || '', tab.getAttribute('data-warmth-words') || '', tab.classList.contains('tab-pane') ? t('Shown side by side') : ''].filter(Boolean);
    if (lines.length) tab.title = lines.join('\n'); else tab.removeAttribute('title');
  },

  _markStrip(chain, bar) {
    if (!chain || !bar) return;
    const isSplit = chain.layout === 'split' && chain.split && Array.isArray(chain.split.pair);
    const activeId = chain.tabs[chain.active];
    for (const tab of bar.querySelectorAll('.tab-item')) {
      const id = tab.dataset.winId;
      const shown = isSplit && chain.split.pair.includes(id);
      tab.classList.toggle('active', id === activeId);
      tab.classList.toggle('split-member', shown);
      tab.classList.toggle('tab-pane', shown);
      tab.classList.toggle('tab-split-focus', shown && id === activeId);
      if (shown) tab.style.setProperty('--pane-color', this._paneColorOf(this.windows.get(id)));
      else tab.style.removeProperty('--pane-color');
      this._titleTab(tab); // r13284: the whole title on every tab, a shown pane's own note under it
    }
    this._keepShown(chain, bar); // r13404 (b) / r13466 (2)
  },

  /** r13466 (2): the shown tab's row is brought into view only when the SHOWN tab (or a split's shown pair) changed since the last
   *  bring — a redraw keeps a hand's scroll (_restoreStripScroll). A wrapped strip only; a strip not laid out is left for the
   *  render's frame. `chain._keptShown` never leaves the page: the saved layout and its sync write a chain by its named fields
   *  (layout.js captureWin; chain-layout.js cloneChain). */
  _keepShown(chain, bar) {
    if (!chain || !bar || !bar.isConnected || !(bar.classList && bar.classList.contains('tab-wrap'))) return;
    const ids = chain.layout === 'split' && chain.split && Array.isArray(chain.split.pair) ? chain.split.pair : [chain.tabs[chain.active]];
    const key = ids.join('|');
    if (chain._keptShown === key) return;
    if (!bar.getClientRects().length) return; // r13487 (1): a strip with no layout (its window minimized) records nothing — the next redraw brings the row in
    chain._keptShown = key; chain._bringSeq = (chain._bringSeq || 0) + 1; // r13487 M1: a bring-in is counted; a redraw's frame never undoes one
    for (const id of ids) this._keepTabInView(bar, id);
  },

  /** the shown tab (or a split's shown pair) as one key */
  _shownKey(chain) {
    return (chain.layout === 'split' && chain.split && Array.isArray(chain.split.pair) ? chain.split.pair : [chain.tabs[chain.active]]).join('|');
  },

  /** r13466 (2): the strip's scroll as it stands (the strip's and each half's, by side), or null for no strip. */
  _stripScrollOf(bar) {
    if (bar && bar._vsOwedScroll) return bar._vsOwedScroll; // r13487 M2: a strip whose own redraw's frame has not run owes its predecessor's position
    return bar ? { top: bar.scrollTop, left: bar.scrollLeft, halves: Object.fromEntries([...bar.querySelectorAll(':scope > .tab-strip-half')].map((h) => [h.dataset.side, [h.scrollTop, h.scrollLeft]])) } : null;
  },

  /** r13466 (2): a redraw's new strip takes the old one's scroll back (the strip's and each half's, by side). */
  _restoreStripScroll(bar, kept) {
    if (!bar || !kept) return;
    bar.scrollTop = kept.top; bar.scrollLeft = kept.left;
    for (const h of bar.querySelectorAll(':scope > .tab-strip-half')) { const k = kept.halves[h.dataset.side]; if (k) { h.scrollTop = k[0]; h.scrollLeft = k[1]; } }
  },

  /** r13466 (4)(1): a vertical wheel over a ONE-ROW strip (or half) scrolls it sideways (the taskbar strip's own PURE wheelScroll);
   *  a strip that wraps (by its own computed mode) keeps the browser's up-and-down scroll, and a wheel with Ctrl or the command key
   *  is the browser's (r13487 (2)). Its scroll re-fits the marks. The listeners live on the strip's own nodes and go with them at
   *  the next redraw. */
  _wireStripScroll(tb, bar) {
    for (const box of [bar, ...bar.querySelectorAll(':scope > .tab-strip-half')]) {
      wheelWhileIn(box, (e, take) => {
        if (e.ctrlKey || e.metaKey) return; // r13487 (2): a pinch or a zoom is the browser's
        if (getComputedStyle(box).flexWrap !== 'nowrap') return; // r13487 (2): only a strip that does not wrap, by its own mode (the phone's never does)
        const v = wheelScroll({ scrollLeft: box.scrollLeft, max: box.scrollWidth - box.clientWidth, deltaX: e.deltaX, deltaY: e.deltaY, deltaMode: e.deltaMode, width: box.clientWidth });
        if (v.used) { box.scrollLeft = v.left; take(); e.stopPropagation(); }
      });
      box.addEventListener('scroll', () => this._fitStripMarksSoon(tb), { passive: true });
    }
  },

  /** r13466 (1)(3): a wrapped strip (or half) whose rows run past its view is marked at the edge that hides them (.tab-rows-above /
   *  .tab-rows-below — a thin inset shade, style.css); a tab narrower than its icon, its ✕ and its padding is marked .tab-narrow
   *  (a tab that is not shown hides its ✕ there, style.css). All read first, then written. It cannot loop inside the bar's own
   *  resize frame: a narrow tab's width is its row's, never its content's, and the ✕'s width is cached on the tab (_closeW), so
   *  hiding a ✕ moves neither side of the comparison; and no observed box (the bar, its controls, the right half) is sized by tabs. */
  _fitStripMarks(tb) {
    const bar = tb && tb.isConnected ? tb.querySelector(':scope > .tab-bar-tabs') : null;
    if (!bar) return;
    const wrapped = bar.classList.contains('tab-wrap');
    const boxes = [bar, ...bar.querySelectorAll(':scope > .tab-strip-half')].map((b) => ({ b, above: b.scrollTop > 0.5, below: b.scrollTop + b.clientHeight < b.scrollHeight - 0.5 }));
    const tabs = [...bar.querySelectorAll('.tab-item')].map((t) => {
      const ic = t.querySelector(':scope > .tab-icon-wrap'), cl = t.querySelector(':scope > .tab-close');
      if (cl && cl.offsetWidth) t._closeW = cl.offsetWidth;
      const cs = getComputedStyle(t);
      const need = (ic ? ic.offsetWidth : 0) + (t._closeW || 16) + (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) + (parseFloat(cs.columnGap) || 0);
      return { t, narrow: t.clientWidth < need };
    });
    for (const x of boxes) { x.b.classList.toggle('tab-rows-above', wrapped && x.above); x.b.classList.toggle('tab-rows-below', wrapped && x.below); }
    for (const x of tabs) x.t.classList.toggle('tab-narrow', wrapped && x.narrow);
  },
  _fitStripMarksSoon(tb) {
    if (!tb || tb._vsMarksRaf) return;
    tb._vsMarksRaf = requestAnimationFrame(() => { tb._vsMarksRaf = 0; this._fitStripMarks(tb); });
  },

  /** r13404 (c): an element copied into a tab keeps no title of its own — an inner title hides the tab's one hover text; its
   *  words are returned for that text (the harness and the mode of a conversation's icon, a sub-agent's kind). */
  _takeTitles(el) {
    const out = [];
    for (const e of [el, ...el.querySelectorAll('[title]')]) { const w = e.getAttribute('title'); if (w) out.push(w); e.removeAttribute('title'); }
    return out;
  },

  /** r13404 (b): a wrapped strip (or half) shows at most three rows and scrolls the rest (style.css); the shown tab's row is
   *  kept in its view. Nothing to do while every row is in view. */
  _keepTabInView(bar, id) {
    const tab = id ? [...bar.querySelectorAll('.tab-item')].find((x) => x.dataset.winId === id) : null;
    const box = tab && (tab.closest('.tab-strip-half') || tab.closest('.tab-bar-tabs'));
    if (!box || box.scrollHeight <= box.clientHeight + 1) return;
    const t = tab.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (t.top < b.top) box.scrollTop -= b.top - t.top;
    else if (t.bottom > b.bottom) box.scrollTop += t.bottom - b.bottom;
  },

  /** `pressed`: a person's press in the strip (never another device's layout, nor a view that shows a tab by itself). */
  switchTab(chain, index, { follow = true, pressed = false } = {}) {
    if (index < 0 || index >= chain.tabs.length) return;
    const hostWin = this.windows.get(chain.tabs[0]);
    if (!hostWin) return;
    this._normalizeChain(chain);
    const targetId = chain.tabs[index];
    const prevId = chain.tabs[chain.active];
    const shownBefore = displayedPanes(chain).join('|');
    // SPLIT TABS v2: the target is shown on ITS OWN side (PURE showTab) — a tab
    // of the left half on the left, of the right half on the right; the side's
    // previous pane stays in its list. (The retired D19 (a) replaced only the
    // non-anchor pane: the owner "can only change the right side".)
    showTab(chain, targetId);
    // MULTIVIEW D5 (c) (design-browser-multiview §3 (b)): the OTHER side follows to
    // this tab's partner (a chat ↔ its live view) — only when it shows a partnered
    // tab of that kind now (PURE followFor); a chat the user placed there never
    // moves, and the phone (one pane) never follows. Already-connected views:
    // nothing reconnects, a pane only changes which content is displayed.
    const followId = follow ? this._followPartner(chain, targetId) : null;
    if (followId) { showTab(chain, followId); chain.active = index; }
    // A PRESS ON ANOTHER TAB LEAVES THE BOX (r18889): the strip keeps the focus where it is, so a box in the pane that goes was hidden while it was still in use, and what saves
    // as it is left (./blur-commit.js) was not left. The caret is let go while its pane still stands; in a pane that stays shown (a split's other side) it stays.
    if (pressed) { const at = document.activeElement; if (at && chain.tabs.some((id) => !displayedPanes(chain).includes(id) && this.windows.get(id)?.content?.contains?.(at))) at.blur(); }
    const prevWin = this.windows.get(prevId);
    if (prevWin && !prevWin._seat && prevId !== targetId && !displayedPanes(chain).includes(prevId)) prevWin.content.classList.add('tab-hidden'); // a pane that stays shown never flaps hidden (its view would suspend)
    // the recent tabs (most recent first) = the default side-by-side partner (local, never persisted)
    chain.recent = [targetId, ...(prevId && prevId !== targetId ? [prevId] : []), ...(Array.isArray(chain.recent) ? chain.recent : []).filter((x) => x !== targetId && x !== prevId && chain.tabs.includes(x))].slice(0, 16);
    chain.active = index;
    const newWin = this.windows.get(chain.tabs[index]);
    if (newWin) {
      newWin.content.classList.remove('tab-hidden');
      // Switching to the tab acknowledges its waiting blink — its own titlebar
      // is hidden (the shared tab bar stands in), so the usual focus-clears
      // path doesn't reach it. The class IS the indicator contract (terminal
      // and chat both read/toggle it directly), so clearing here is consistent.
      newWin.element.classList.remove('window-waiting');
    }
    // the strip is in VISUAL order — re-mark by window id, in place (never a rebuild under the pointer)
    this._markStrip(chain, hostWin.titleBar.querySelector('.tab-bar-tabs'));
    this._fitChipsSoon?.(hostWin); // the active tab's label is drawn bolder — its billing chip re-decides (lane G: the title wins)
    this.activeWindowId = chain.tabs[index];
    this.syncHiddenViews?.(); // the guest's content just flipped display (inc-mu6bfv1t-4drq)
    this._applyChainLayout(chain); // re-derives every pane's display (a split keeps its pair shown) and syncs again
    this._labelSplitBtn(chain, hostWin.titleBar.querySelector(':scope > .tab-split-btn')); // `recent` moved ⇒ so did the default partner
    if (displayedPanes(chain).join('|') !== shownBefore) requestAnimationFrame(() => this._resizePanes(chain));
    this._notify();
  },

  /** MULTIVIEW D5 (c): the facts the PURE partner rule reads about ONE pane —
   *  its session and whether it is a chat (chat / terminal window) or a live
   *  view of an agent's browser. Derived from the windows, never stored. */
  _paneFacts(id) {
    const w = this.windows.get(id);
    if (!w) return {};
    if (w.type === 'browser-live') {
      let st = null; try { st = w._browserLive?.state?.() || null; } catch { st = null; }
      return { sessionId: (st && st.sessionId) || w._openSpec?.sessionId || null, kind: 'live', ended: !!(st && st.sessionEnded) };
    }
    if (w.type === 'chat' || w.type === 'terminal') return { sessionId: this._app?.sessions?.get?.(id)?.sessionId || null, kind: 'chat', ended: !!w.exited };
    return { sessionId: null, kind: w.type || null };
  },
  /** The partner the OTHER side should show after `id` was shown, or null (never on a narrow layout). */
  _followPartner(chain, id) {
    if (typeof matchMedia === 'function' && matchMedia(VC_PHONE_MEDIA).matches) return null;
    try { return followFor(chain, id, (x) => this._paneFacts(x)); } catch { return null; }
  },

  /** The strip SLOT under a pointer — `{ side, index, tabs, container }`: in a
   *  split the HALF the pointer is over (left / right of the glyph's centre =
   *  the divider's), else the one strip (side null); `index` = how many of that
   *  list's tabs (other than `excludeId`) come before the pointer — row-aware,
   *  so a wrapped strip (window.tabWrap) counts every row above as before. The
   *  merge drop (_dropSlot) and the tab-drag reorder share it. */
  _stripSlot(hostWin, clientX, clientY, excludeId = null) {
    const bar = hostWin?.titleBar.querySelector('.tab-bar-tabs');
    const chain = hostWin?._tabChain;
    if (!bar || !chain) return { side: null, index: null, tabs: [], container: null };
    let side = null, container = bar;
    if (chain.layout === 'split' && bar.classList.contains('tab-bar-split')) {
      const right = bar.querySelector('.tab-strip-half[data-side="right"]');
      const g = bar.querySelector('.tab-split-glyph')?.getBoundingClientRect();
      const cut = g && g.width > 0 ? g.left + g.width / 2 : (right ? right.getBoundingClientRect().left : Infinity);
      side = clientX < cut ? 'left' : 'right';
      container = bar.querySelector(`.tab-strip-half[data-side="${side}"]`) || bar;
    }
    const tabs = [...container.querySelectorAll('.tab-item')].filter((el) => el.dataset.winId !== excludeId);
    const cr = container.getBoundingClientRect();
    const y = cr.height > 2 ? Math.min(Math.max(clientY, cr.top + 1), cr.bottom - 1) : clientY;
    let index = 0;
    for (const el of tabs) { const r = el.getBoundingClientRect(); if (r.bottom <= y || (r.top <= y && r.left + r.width / 2 < clientX)) index++; }
    return { side, index, tabs, container };
  },

  /** Where a MERGE drop lands in a target chain's strip (the three user merge
   *  drops): the half and the slot under the pointer. */
  _dropSlot(targetWin, clientX, clientY) {
    const s = this._stripSlot(targetWin, clientX, clientY);
    return s.index === null ? {} : { side: s.side, index: s.index };
  },

  /** Is a horizontal tab drag a REORDER here? Not ≤768px (R6: the phone's one
   *  strip keeps today's gestures). */
  _stripReorderable() {
    return !(typeof matchMedia === 'function' && matchMedia(VC_PHONE_MEDIA).matches);
  },

  /** THE TAB DRAG. The first 8 px of movement decide (split tabs v2):
   *  mostly HORIZONTAL = a REORDER inside the strip (an insertion marker,
   *  rAF-coalesced, the drop = moveTabInChain; crossing the halves' boundary
   *  MOVES the tab to the other side; Esc cancels; never a split), otherwise
   *  the pre-v2 DETACH path verbatim (|dy| > 30 pulls the tab out as a window:
   *  move / snap / merge). A REORDER whose pointer leaves the strip's band by
   *  > 30 px TEARS the tab off into that detach path (inc-muly2izg-cks3: a
   *  diagonal pull out of the bar was a reorder for the whole drag — PURE
   *  chain-layout tabDragMode is the one rule). Every listener lives on a
   *  PER-DRAG AbortController (a per-render one would die mid-drag), and the
   *  reorder re-reads the strip by window id each frame. */
  _setupTabDrag(tabEl, winId, chain) {
    let mouseDown = false, startX = 0, startY = 0, detached = false;
    let mode = null; // null until the first 8 px: 'reorder' | 'detach'
    let mergeTarget = null;
    let mergeGhost = null;
    let savedBounds = null;
    let dragCtl = null;
    let marker = null;
    let feed = null, feedState = { active: false, pointerId: null }, lastPoint = null;
    const shieldKey = 'tab:' + winId; // this drag's hold on the shield (verify r2 #2)
    const endDrag = () => { if (feed) { feed.stop(); feed = null; } if (dragCtl) { dragCtl.abort(); dragCtl = null; } feedState = { active: false, pointerId: null }; };
    const endReorder = () => {
      if (marker) { marker.remove(); marker = null; }
      document.querySelectorAll('.tab-item.tab-reordering').forEach((el) => el.classList.remove('tab-reordering'));
    };

    // THE DOOR (lane-drag-release verify r1): a POINTER press, the pointer CAPTURED on the strip's TITLE BAR — the one
    // element that outlives the tear-off (the detach re-renders the tab bar and the tab element itself is rebuilt: a
    // capture on it would be lost under the user's finger); the drag is fed from there whatever the cursor crosses (a
    // release over another window's iframe / canvas used to leave the torn-off window armed with its highlight on).
    // Drag listeners live on a per-drag controller, NOT chain._tabCtl: detaching re-renders the tab bar (which aborts
    // _tabCtl) MID-DRAG, which used to kill onMove/onUp — freezing the drag and leaving the grid highlight stuck until
    // something else repainted it. The compat mousedown stays, cancelled (no selection); the tab's own mousedown shows it.
    // …nor the tab's click chips, the mini-inbox badge and the billing chip (2.369.200 integration: the capture on the title
    // bar retargets the click — neither chip's fired) and a window's door (lane live-bind-door)
    const notATabDrag = (e) => !!(e.target && typeof e.target.closest === 'function' && (e.target.closest('.tab-close') || e.target.closest('.win-inbox-badge') || e.target.closest('.win-auth-badge') || e.target.closest('.tab-door')));
    tabEl.addEventListener('pointerdown', (e) => {
      if (notATabDrag(e) || e.button !== 0 || e.isPrimary === false || mouseDown) return;
      if (chain.tabs.length <= 1) return;
      mouseDown = true; detached = false; mergeTarget = null; mode = null;
      startX = e.clientX; startY = e.clientY; lastPoint = { clientX: e.clientX, clientY: e.clientY, altKey: !!e.altKey };
      endDrag();
      const capEl = (typeof tabEl.closest === 'function' && tabEl.closest('.window-titlebar')) || tabEl;
      const pid = captureOn(capEl, e);
      feedState = { active: true, pointerId: pid };
      dragCtl = new AbortController();
      // the feed's owner = this drag AND the dragged window (verify r2 #1: a window closed mid-drag ends the drag it is in — owner-gone — instead of leaving its chrome and the shield behind)
      const own = this.windows.get(winId)?._listenerCtl?.signal;
      feed = attachDragFeed({ el: pid != null ? capEl : null, pointerId: pid, onMove, onEnd, signal: own && typeof AbortSignal.any === 'function' ? AbortSignal.any([dragCtl.signal, own]) : dragCtl.signal });
      document.addEventListener('keydown', onKey, { signal: dragCtl.signal, capture: true });
    });
    tabEl.addEventListener('mousedown', (e) => { if (!notATabDrag(e) && e.button === 0 && chain.tabs.length > 1) e.preventDefault(); });

    // Esc cancels a REORDER (nothing moved yet — the move happens on the drop)
    const onKey = (e) => {
      if (e.key !== 'Escape' || mode !== 'reorder' || !mouseDown) return;
      e.preventDefault(); e.stopPropagation();
      mouseDown = false; setDragShield(false, shieldKey);
      if (moveRaf) { cancelAnimationFrame(moveRaf); moveRaf = 0; pendingEv = null; }
      endReorder(); endDrag();
    };

    const reorderMove = (e) => {
      const host = this.windows.get(chain.tabs[0]);
      if (!host || host._tabChain !== chain || !chain.tabs.includes(winId)) { mouseDown = false; setDragShield(false, shieldKey); endReorder(); endDrag(); return; }
      const slot = this._stripSlot(host, e.clientX, e.clientY, winId);
      if (!slot.container) return;
      host.titleBar.querySelector(`.tab-item[data-win-id="${CSS.escape(winId)}"]`)?.classList.add('tab-reordering');
      if (!marker) {
        marker = document.createElement('div');
        marker.className = 'tab-insert-marker';
        marker.setAttribute('aria-hidden', 'true');
        document.body.appendChild(marker);
      }
      const ref = slot.tabs[slot.index], last = slot.tabs[slot.tabs.length - 1];
      const r = ref ? ref.getBoundingClientRect() : last ? last.getBoundingClientRect() : slot.container.getBoundingClientRect();
      const x = ref ? r.left : last ? r.right : r.left + 2;
      // a body child under the DPI zoom: viewport px ÷ uiScale (the ghost's rule)
      marker.style.left = ((x - 1) / uiScale()) + 'px';
      marker.style.top = ((r.top + 2) / uiScale()) + 'px';
      marker.style.height = (Math.max(12, r.height - 4) / uiScale()) + 'px';
      marker.dataset.side = slot.side || '';
      marker.dataset.index = String(slot.index);
    };

    const processMove = (e) => {
      if (!mouseDown) return;
      // THE ONE CLASSIFICATION (PURE chain-layout tabDragMode, inc-muly2izg-cks3): the first 8 px pick reorder or
      // detach; a REORDER whose pointer leaves the strip's band (the host's title bar) by > 30 px TEARS OFF — a tab
      // pulled diagonally out of the bar used to stay a reorder for the whole drag and never left the group
      const hostNow = this.windows.get(chain.tabs[0]);
      const band = mode === 'reorder' && hostNow && hostNow._tabChain === chain ? hostNow.titleBar.getBoundingClientRect() : null;
      const next = tabDragMode({ mode, dx: e.clientX - startX, dy: e.clientY - startY, y: e.clientY, band, reorderable: this._stripReorderable() });
      if (!next) return;
      if (mode === null) setDragShield(true, shieldKey); // verify r1: no window's content takes the pointer while a tab is dragged (reorder or tear-off)
      const tore = mode === 'reorder' && next === 'detach';
      mode = next;
      if (tore) endReorder(); // the insertion marker goes; the tab comes out under the pointer below
      if (mode === 'reorder') { reorderMove(e); return; }
      if (!detached && (tore || Math.abs(e.clientY - startY) > 30)) {
        detached = true;
        // the FRAME the tab leaves: the host — or, when the host itself is torn out, the tab that takes the frame over
        const frame = this.windows.get(chain.tabs[0] === winId ? chain.tabs[1] : chain.tabs[0]) || null;
        this._detachFromChain(chain, winId);
        const win = this.windows.get(winId);
        if (!win) { mouseDown = false; setDragShield(false, shieldKey); endDrag(); return; }
        // on the Stage the torn-off window belongs to the workspace of the frame it left (inc-muly2izg-cks3: an unbound
        // one was hidden by the next leave and never shown again by the enter)
        try { this._app?.stage?.onTornOff?.(win, frame); } catch (err) { console.warn('[tab-group] stage onTornOff failed', err); }
        this.witnessChain(chain, [winId]); // the tear-off is this page's act — the group it left AND the window that left (verify r5 ②: an older record re-grouped it)
        this._noteChainAct([winId, frame && frame.id]); // THE HELD CHAIN ACT (stage-blank verify r5): a record that predates the tear never re-forms the group
        // Raise to front so the detached window isn't hidden behind others
        // (especially the original tab chain host it came from).
        this.focusWindow(winId);
        // clientX/Y are viewport coords, style.left/top are workspace coords
        // (sidebar/toolbar offset) — same fix as window.js's un-snap re-anchor
        const w = parseInt(win.element.style.width) || 700;
        const wr0 = this.workspace.getBoundingClientRect();
        win.element.style.left = ((e.clientX - wr0.left) / uiScale() - w / 2) + 'px';
        win.element.style.top = ((e.clientY - wr0.top) / uiScale() - 15) + 'px';
        win.element.classList.add('dragging');
        if (this.grid) this.gridOverlay.classList.add('dragging');
      }
      if (!detached) return;
      const win = this.windows.get(winId);
      if (!win) return;

      // Hit-test merge targets first (takes priority over snap). Matches the
      // window.js titleBar-drag pattern: window follows cursor normally in
      // empty space, but collapses to a small ghost preview while hovering
      // another window's icon/tab bar.
      const prevMerge = mergeTarget;
      mergeTarget = this._detectTabMergeTarget(e.clientX, e.clientY, winId, [win.element, mergeGhost].filter(Boolean));
      for (const [, w] of this.windows) {
        w.element.classList.toggle('tab-drop-target', w === mergeTarget);
      }

      if (mergeTarget && !prevMerge) {
        // Entering merge zone: save window bounds, hide it, show ghost
        savedBounds = { left: win.element.style.left, top: win.element.style.top, width: win.element.style.width, height: win.element.style.height };
        win.element.style.display = 'none';
        mergeGhost = document.createElement('div');
        mergeGhost.className = 'tab-ghost';
        const ghostIcon = win.backendIconSlot?.children.length ? win.backendIconSlot.children[0].cloneNode(true).outerHTML : (win._typeIcon || '');
        mergeGhost.innerHTML = `<span>${ghostIcon}</span><span>${escHtml(win.title)}</span>`;
        document.body.appendChild(mergeGhost);
        this.snapIndicator.style.display = 'none';
        this._clearGridHighlight();
      } else if (!mergeTarget && prevMerge && mergeGhost) {
        // Leaving merge zone: remove ghost, restore window, re-sync to cursor
        mergeGhost.remove(); mergeGhost = null;
        win.element.style.display = '';
        if (savedBounds) {
          win.element.style.width = savedBounds.width;
          win.element.style.height = savedBounds.height;
          savedBounds = null;
        }
      }

      if (mergeGhost) {
        mergeGhost.style.left = (e.clientX / uiScale() + 12) + 'px';
        mergeGhost.style.top = (e.clientY / uiScale() + 12) + 'px';
      } else {
        // Not in merge zone: window follows cursor + snap/grid indicators
        // (cursor converted to workspace space — viewport coords drift by the
        // sidebar width otherwise)
        const w = parseInt(win.element.style.width) || 700;
        const wr1 = this.workspace.getBoundingClientRect();
        win.element.style.left = ((e.clientX - wr1.left) / uiScale() - w / 2) + 'px';
        win.element.style.top = ((e.clientY - wr1.top) / uiScale() - 15) + 'px';
        if (!e.altKey) {
          if (this.grid) this._showGridHighlight(e.clientX, e.clientY);
          else this._showSnap(e.clientX, e.clientY);
        }
      }
    };
    // rAF-coalesce the merge hit-test + highlight work (see window.js drag)
    let pendingEv = null, moveRaf = 0;
    const onMove = (e) => {
      if (!mouseDown) return;
      if (dragEndVerdict({ type: 'pointermove', buttons: e.buttons, pointerId: e.pointerId }, feedState).end) { onUp(e, 'released-unseen'); return; } // a move with no button = a release the page never saw
      if (Number.isFinite(e.clientX)) lastPoint = { clientX: e.clientX, clientY: e.clientY, altKey: !!e.altKey };
      pendingEv = e;
      if (moveRaf) return;
      moveRaf = requestAnimationFrame(() => { moveRaf = 0; const ev = pendingEv; pendingEv = null; if (ev && mouseDown) processMove(ev); });
    };
    const onEnd = (e) => {
      const v = dragEndVerdict({ type: e && e.type, buttons: e && e.buttons, pointerId: e && e.pointerId, hidden: typeof document !== 'undefined' && document.hidden === true }, feedState);
      if (v.end) onUp(e, v.why);
    };

    /** THE END DOOR of the tab drag (verify r1): once, whatever ended it (dragEndVerdict names it); the drop at the
     *  pointer's point, else where the pointer was last seen. */
    const onUp = (e, why = 'release') => {
      if (moveRaf) { cancelAnimationFrame(moveRaf); moveRaf = 0; pendingEv = null; }
      // Release the per-drag listeners first — the drag is over regardless of
      // which branch we take below (safe to abort the signal mid-handler).
      endDrag();
      if (!mouseDown) return;
      mouseDown = false;
      setDragShield(false, shieldKey);
      const w0 = this.windows.get(winId); if (w0) w0._lastTabDragEnd = why; // the end's cause (the suites read it)
      const pointed = e && Number.isFinite(e.clientX) && (why === 'release' || why === 'cancel' || why === 'released-unseen');
      e = pointed ? e : (lastPoint || { clientX: startX, clientY: startY, altKey: false });
      if (why === 'owner-gone') { // the torn window closed mid-drag (verify r2 #1): the drag's chrome goes, nothing is dropped
        endReorder(); mergeTarget = null; savedBounds = null;
        if (mergeGhost) { mergeGhost.remove(); mergeGhost = null; }
        for (const [, w] of this.windows) w.element.classList.remove('tab-drop-target');
        this.snapIndicator.style.display = 'none'; this.gridOverlay.classList.remove('dragging'); this._clearGridHighlight();
        return;
      }
      if (mode === 'reorder') {
        // THE DROP: the slot under the pointer, through the ONE mutation path
        const host = this.windows.get(chain.tabs[0]);
        const slot = host && host._tabChain === chain ? this._stripSlot(host, e.clientX, e.clientY, winId) : null;
        endReorder();
        if (slot && slot.index !== null && chain.tabs.includes(winId)) this.moveTabInChain(chain, winId, { side: slot.side, index: slot.index });
        return;
      }
      if (!detached) return;
      const win = this.windows.get(winId);
      if (!win) return;
      this._app?.layoutManager?.noteDrop?.(); // THE DROP (stage-blank verify r5 ⑤): the save waits for this drop's own capture (250 ms below) — the detach's notify had already armed it
      win.element.classList.remove('dragging');
      this.snapIndicator.style.display = 'none';
      this.gridOverlay.classList.remove('dragging');
      for (const [, w] of this.windows) w.element.classList.remove('tab-drop-target');
      // split UX R1: no drop ever splits — a tab dragged out is moved / snapped / merged, nothing else

      // Merge into another window's tab group takes priority over snap
      if (mergeTarget && mergeTarget.id !== winId) {
        if (mergeGhost) { mergeGhost.remove(); mergeGhost = null; }
        // Window still display:none from merge zone — addToTabChain/createTabChain
        // will manage it as a tab guest, so no need to restore.
        const fromRect = savedBounds ? { ...this._rectSnap(win), ...savedBounds } : this._rectSnap(win); // where the torn-out tab stood before the merge zone took it
        this._mergeDrop(mergeTarget, win, { x: e.clientX, y: e.clientY, from: fromRect }); // the ONE merge-drop body (F3 may land it side by side)
        mergeTarget = null;
        savedBounds = null;
        this._clearGridHighlight();
        return;
      }
      mergeTarget = null;

      // Not a merge drop — clean up any leftover ghost state
      if (mergeGhost) { mergeGhost.remove(); mergeGhost = null; }
      if (win.element.style.display === 'none') {
        win.element.style.display = '';
        if (savedBounds) {
          win.element.style.width = savedBounds.width;
          win.element.style.height = savedBounds.height;
          savedBounds = null;
        }
        // Reposition to cursor since window was hidden during merge hover
        // (workspace space — see the detach-site note)
        const w = parseInt(win.element.style.width) || 700;
        const wr2 = this.workspace.getBoundingClientRect();
        win.element.style.left = ((e.clientX - wr2.left) / uiScale() - w / 2) + 'px';
        win.element.style.top = ((e.clientY - wr2.top) / uiScale() - 15) + 'px';
      }
      savedBounds = null;

      this.witnessGeometry(winId); // the tear-off's drop is the user's act: its snap / grid cell / free place is held over an older record (verify r5 ③)
      let snapped = false; win._isSnapped = false; this._keepFree?.(win);   // torn off it stands free: what it was snapped to before it joined the group is over, and this is the frame it goes back to
      if (!e.altKey) {
        if (this.grid) { this._snapToGrid(winId, e.clientX, e.clientY); snapped = true; }
        else { const snap = this._getSnapZone(e.clientX, e.clientY); if (snap) { this._applySnap(winId, snap); snapped = true; } }
      }
      if (snapped) win._isSnapped = true;
      this._keepReachable?.(win); // the tear-off's drop keeps 80×32 of the title bar inside the workspace too (lane desktop-small P2-1)
      this._clearGridHighlight();
      setTimeout(() => { this._captureGridBounds(win); this._scheduleOverlapUpdate(); this._notify(); }, 250);
    };

  },

  _detachFromChain(chain, winId) {
    const idx = chain.tabs.indexOf(winId);
    if (idx < 0) return;
    const win = this.windows.get(winId);
    if (!win) return;
    // The detached window's standalone title bar needs its badge back.
    queueMicrotask(() => { if (win._authBadge !== undefined) this.setAuthBadge(winId, win._authBadge); });
    const hostWin = this.windows.get(chain.tabs[0]);
    const isHost = idx === 0;
    // §4.6: the split renders INSIDE the host's element — whoever leaves (and an
    // old host on promotion) sheds every split mark; the survivor re-derives.
    this._clearSplitDom(win);
    if (hostWin && hostWin !== win) this._clearSplitDom(hostWin);

    let promoted = null; // the guest that becomes the host when the host leaves
    if (isHost && chain.tabs.length > 1) {
      const newHostId = chain.tabs[1];
      const newHost = this.windows.get(newHostId);
      if (!newHost) return;
      for (let i = 1; i < chain.tabs.length; i++) {
        const gw = this.windows.get(chain.tabs[i]);
        if (gw && gw.id !== winId) {
          this._letGo(hostWin, gw);
          if (gw === newHost) newHost.element.appendChild(gw.content); else this._holdIn(newHost, gw);   // (a team's window that was one tab of an older group: the others come into its seat)
        }
      }
      newHost.element.style.left = hostWin.element.style.left;
      newHost.element.style.top = hostWin.element.style.top;
      newHost.element.style.width = hostWin.element.style.width;
      newHost.element.style.height = hostWin.element.style.height;
      newHost.element.style.zIndex = hostWin.element.style.zIndex;
      newHost.element.style.display = '';
      newHost.gridBounds = hostWin.gridBounds ? { ...hostWin.gridBounds } : null;
      newHost.isMaximized = hostWin.isMaximized;
      newHost.prevBounds = hostWin.prevBounds;
      newHost._isSnapped = !!hostWin._isSnapped; newHost._preSnapBounds = hostWin._preSnapBounds || null;   // (the group's frame is its box now: snapped as that was, never as it was itself before it joined)
      promoted = newHost;
    } else if (hostWin && hostWin.element.contains(win.content)) {
      this._letGo(hostWin, win);
      win.element.appendChild(win.content);
    }
    // PURE removeTab (split tabs v2): tabs[1] becomes the host when the host
    // leaves (the splice it always was); a shown pane is replaced ON ITS SIDE by
    // its neighbour, a side left empty ends the split, `active` stays on the
    // same window (a bare splice slid it onto the next one)
    removeTab(chain, winId);

    win.content.classList.remove('tab-hidden');
    win._tabChain = null;
    this._notifyChainChange([win.id]);
    if (hostWin && win.id !== hostWin.id) {
      win.element.style.left = hostWin.element.style.left;
      win.element.style.top = hostWin.element.style.top;
      win.element.style.width = hostWin.element.style.width;
      win.element.style.height = hostWin.element.style.height;
      win.element.style.zIndex = hostWin.element.style.zIndex;
      win.gridBounds = hostWin.gridBounds ? { ...hostWin.gridBounds } : null;
    }
    win.element.style.display = '';
    // inc-muly2izg-cks3 (the owner: "他那个拖动出标签栏了，然后窗口就消失了"): a guest is DRAWN BY ITS HOST — a hider that
    // marked the guest's own (display:none) element meanwhile never showed; it leaves with its frame's visibility.
    // On the Stage a leave hid the guest (visibility:hidden + pointer-events:none), the re-enter re-showed the host
    // only, and the tab pulled out of the bar became an INVISIBLE window (its taskbar button toggled, nothing showed).
    if (hostWin && hostWin !== win) this._matchFrameVisibility(win, hostWin);
    // …and a PROMOTED host (the host left) now draws the frame with its own element: it carries the frame's reasons, and
    // the one derivation re-marks the group with it on top (inc-munl8jkl-gaih — its own element was display:none until now)
    if (promoted) this._matchFrameVisibility(promoted, hostWin);
    // THE STAGE (verify r1 of inc-munl8jkl-gaih): a session left standing by the split that is neither the hero nor
    // bound — the one that left, or the frame that stays — is handed back (hidden its way); the drag's own focus then
    // materializes the dragged one. Every detach passes here (the drag, a close, a remote regroup): the ONE hook.
    try { this._app?.stage?.onChainSplit?.(win, promoted || (hostWin && hostWin !== win ? hostWin : null)); } catch (err) { console.warn('[tab-group] stage onChainSplit failed', err); }
    const standaloneIcon = win.titleBar.querySelector(':scope > .window-icon-stack');
    if (standaloneIcon) standaloneIcon.style.display = '';
    win.titleSpan.style.display = '';
    const existingTabBar = win.titleBar.querySelector('.tab-bar-tabs');
    if (existingTabBar) existingTabBar.remove();
    this._placeInboxBadge(win); // standalone again ⇒ its mini inbox badge is back on its own bar
    this._placeSays?.(win); this.placeMute?.(win);

    this._normalizeChain(chain); // a pair member that left ⇒ layout collapses to tabs (never a dangling id)
    if (chain.tabs.length <= 1) {
      this._ungroupLast(chain);
      // The remaining (now standalone) window's title bar needs its badge
      // back immediately — not on the next identity broadcast.
      const last = this.windows.get(chain.tabs[0]);
      queueMicrotask(() => { if (last && last._authBadge !== undefined) this.setAuthBadge(last.id, last._authBadge); });
    } else {
      const currentHost = this.windows.get(chain.tabs[0]);
      if (currentHost) {
        const activeWin = this.windows.get(chain.tabs[chain.active]);
        if (activeWin) activeWin.content.classList.remove('tab-hidden');
        this._applyChainLayout(chain);
        this._renderTabBar(chain);
      }
    }

    requestAnimationFrame(() => { if (win.onResize) win.onResize(); });
    this._notify();
  },

  /** A window leaving a chain takes its FRAME's visibility (inc-muly2izg-cks3): it carries exactly the frame's desktop
   *  and Stage reasons, through the ONE door (setWindowHidden) — the marks (inline visibility / pointer-events, the
   *  accessibility hide, a chat's content-visibility) and the view's suspension are DERIVED there, never written here
   *  (inc-munl8jkl-gaih: a mark written by two owners is the bug). A hidden frame ⇒ hidden the same way; a shown frame
   *  ⇒ every hider's mark goes. */
  _matchFrameVisibility(win, frame) {
    if (!win || !frame || win === frame || !win.element) return;
    this.setWindowHidden(win, { desktop: !!frame._hiddenByDesktop, stage: !!frame._hiddenByStage });
  },

  removeFromTabChain(chain, winId) {
    const win = this.windows.get(winId);
    if (!win) return;
    win._listenerCtl?.abort(); // release document-level listeners (also reached via tab ✕, not just closeWindow)
    this._retireWindow(winId); // THE ONE RETIREMENT (inc-mukeyzpt-lpou): every register forgets it before the removal, as closeWindow's free branch does
    this._detachFromChain(chain, winId);
    if (win.onClose) win.onClose();
    win.element.remove();
    this.windows.delete(winId);
    this._notify(); this._scheduleOverlapUpdate();
    // Closing the active tab: hand focus to the chain's new active tab (or the
    // MRU window if the chain dissolved) so keyboard commands / taskbar active
    // state don't point at a deleted id
    if (this.activeWindowId === winId) {
      this.activeWindowId = null;
      const next = chain.tabs[chain.active] ?? chain.tabs[0];
      if (next && this.windows.has(next)) {
        this.focusWindow(next);
      } else {
        let best = null, bestZ = -1;
        for (const [wid, w] of this.windows) {
          if (w._hiddenByDesktop || w.isMinimized) continue;
          if (w._tabChain && w._tabChain.tabs[0] !== w.id) continue;
          const z = parseInt(w.element.style.zIndex) || 0;
          if (z > bestZ) { best = wid; bestZ = z; }
        }
        if (best) this.focusWindow(best);
      }
    }
  },

  /** THE ONE GROUP CLOSE (B-a67c; the owner: "…点击整体的关闭要有个警告提示确认要关闭x个标签页吗，避免想关闭tab但点错").
   *  Every door that ends a WHOLE tab group calls this with a member's id — the frame's ✕ (window.js), the frame's own
   *  menu Close and the taskbar group's "Close group" (the window menu's `window.close` with `ctx.group`); nothing else
   *  closes every member (test-tab-close-confirm's census). A lone window (no chain, a chain of one) is its own close —
   *  `requestClose`, synchronously, never asked. A group asks first (PURE closeAsks) in the house dialog naming every
   *  tab in strip order; Cancel / Esc keeps every tab; the confirm closes exactly the tabs it named that are still in
   *  this group, each through the ONE user-close door (`requestClose` — a window may still answer first: a desktop app
   *  asks its app), the guests first and the host last (no frame hand-over per close). One question per group: a second
   *  door while it is open gets the same answer; a question that fails to open is a Cancel. → Promise<boolean> (true = the close went ahead). */
  requestCloseGroup(id) {
    const win = this.windows.get(id);
    if (!win) return Promise.resolve(false);
    const chain = win._tabChain && Array.isArray(win._tabChain.tabs) ? win._tabChain : null, seat = chain && this._seatOf(chain);
    if (seat) { const host = chain.tabs[0]; for (const tid of chain.tabs.slice(1).reverse()) { const w = this.windows.get(tid); if (w) seat.leave(w); } return Promise.resolve(this.requestClose(host, { asked: true })); }   // (a seat's frame is one window to who closes it: whoever sits in it is put away and runs on, so nobody is asked)
    const list = chain ? groupCloseList(chain, (tid) => this.windows.get(tid)?.title, (tid) => this.windows.has(tid)) : { ids: [id], names: [] };
    if (!chain || !closeAsks({ scope: 'group', members: list.ids.length, user: true })) return Promise.resolve(this.requestClose(id));
    const open = _groupCloseAsks.get(chain);
    if (open) return open;
    // a member whose close deletes it for good (a «Session unavailable» tile — layout.js closeForGood) is NAMED by this one
    // question and not asked again: all or nothing (lane layout-stopped-window r4 — it asked twice and could end partial)
    const gone = list.ids.map((tid) => { try { return this.windows.get(tid)?.closeForGood?.() || null; } catch { return null; } }).filter(Boolean);
    let q;
    try { q = this.confirmCloseGroup(gone.length ? { ...list, gone } : list); } catch (err) { console.warn('[tab-group] the group-close question failed — nothing closes', err); q = false; }
    const ask = Promise.resolve(q).catch((err) => { console.warn('[tab-group] the group-close question failed — nothing closes', err); return false; }).then((go) => {
      if (go !== true) return false;
      const named = new Set(list.ids);
      const doomed = chain.tabs.filter((tid) => named.has(tid)).reverse(); // still in THIS group; tabs[0] (the host) last
      for (const tid of doomed) if (this.windows.has(tid)) this.requestClose(tid, { asked: true });
      return true;
    }).finally(() => { if (_groupCloseAsks.get(chain) === ask) _groupCloseAsks.delete(chain); });
    _groupCloseAsks.set(chain, ask);
    return ask;
  },

  /** The question (B-a67c): "Close {n} tabs?" over the names the strip shows; "Close {n} tabs" (Enter) / Cancel (Esc). `gone` =
   *  the members whose close deletes them for good (r4): the same question says so, by name. */
  confirmCloseGroup({ names, gone = [] }) {
    const n = names.length;
    const message = !gone.length ? ''
      : gone.length === 1 ? t('“{name}” cannot be reopened: closing deletes it from this desktop’s layout for good. Only an older rollback point (Restore a previous layout…) still holds it.', { name: gone[0] })
        : t('{n} of these cannot be reopened ({names}): closing deletes them from this desktop’s layout for good. Only an older rollback point (Restore a previous layout…) still holds them.', { n: gone.length, names: gone.join(' · ') });
    return showConfirmDialog({ title: t('Close {n} tabs?', { n }), message, items: names, confirmText: t('Close {n} tabs', { n }), danger: true });
  },

  _ungroupLast(chain) {
    if (chain.tabs.length !== 1) return;
    const lastWin = this.windows.get(chain.tabs[0]);
    if (!lastWin) return;
    lastWin._tabChain = null;
    this._notifyChainChange([lastWin.id]);
    this._clearSplitDom(lastWin);
    lastWin.content.classList.remove('tab-hidden'); lastWin._seat?.shown(null);   // (the last one left a seat: its place says so)
    // its tab just came on show: the ONE derivation re-reads it (verify r2 of inc-munl8jkl-gaih — the survivor of a
    // 2-tab group whose tab was not the shown one kept its view SUSPENDED by a stale `tab` reason until some later
    // focus / tab switch derived again: drawn, but paging and pinning off)
    this.syncFrameHiders?.(lastWin);
    const standaloneIcon = lastWin.titleBar.querySelector(':scope > .window-icon-stack');
    if (standaloneIcon) standaloneIcon.style.display = '';
    lastWin.titleSpan.style.display = '';
    const tabBar = lastWin.titleBar.querySelector('.tab-bar-tabs');
    if (tabBar) tabBar.remove();
    this._placeInboxBadge(lastWin);
    this._placeSays?.(lastWin); this.placeMute?.(lastWin);
    lastWin.element.style.display = '';
    requestAnimationFrame(() => { if (lastWin.onResize) lastWin.onResize(); });
  },

  /** ANOTHER CLIENT changed only this chain's LAYOUT — the strip order, the
   *  sides, the pair, split ↔ tabs — over the same members and host (layout.js
   *  matched them): apply it IN PLACE, no re-parenting of any content (a
   *  rebuild reloads iframes and re-fits terminals for a tab click). `active`
   *  stays this client's (focus is per client) unless the new layout hides it,
   *  then the pane shown on its side takes it. Never notifies (the remote
   *  apply's user-dirty gate owns what leaves this client).
   *  THE RATIO (v2 verify r1 ①): a local divider drag the record could not
   *  have known — the record was held for that drag's pointerup — keeps its
   *  ratio (PURE heldRatio); every other local ratio yields to the record's.
   *  Returns true when a kept ratio differs from the record's: layout.js then
   *  re-arms ONE save, so the drag reaches the other clients and the disk. */
  applyChainRecord(chain, rec) {
    if (!chain || !rec) return false;
    const list = (a) => (Array.isArray(a) ? a.map(String) : undefined);
    const hadFocus = this.activeWindowId === chain.tabs[chain.active];
    const held = chain.layout === 'split' && rec.layout === 'split' ? heldRatio(chain, Date.now()) : null;
    chain.order = list(rec.order);
    chain.layout = rec.layout === 'split' ? 'split' : 'tabs';
    if (chain.layout === 'split' && rec.split) chain.split = { pair: Array.isArray(rec.split.pair) ? rec.split.pair.map(String) : [], ratio: held !== null ? held : rec.split.ratio, dir: 'row', left: list(rec.split.left), right: list(rec.split.right) };
    else delete chain.split;
    this._normalizeChain(chain);
    const kept = held !== null && chain.layout === 'split' && ratioDiffers(chain, rec);
    if (!kept) releaseRatio(chain); // the record already carries it, or the split it belonged to is gone
    if (chain.layout === 'split' && !chain.split.pair.includes(chain.tabs[chain.active])) {
      const id = chain.tabs[chain.active];
      chain.active = chain.tabs.indexOf(chain.split.pair[chain.split.left.includes(id) ? 0 : 1]);
    }
    if (hadFocus) this.activeWindowId = chain.tabs[chain.active];
    this._applyChainLayout(chain);
    this._renderTabBar(chain);
    requestAnimationFrame(() => this._resizePanes(chain));
    return kept;
  },

  /** B-9cd4: the focus on a rebuilt chain's member (PURE chainFocusOf) moves to its FRAME and names its active tab —
   *  a phone shows only the marked window, and the mark the boot left on a guest's hidden frame was a blank screen
   *  until a pick. Called before _applyChainLayout, which syncs the hidden views. null = nothing moves. */
  _focusChainFrame(focus) {
    if (!focus) return;
    this.windows.forEach((w) => w.element.classList.remove('window-active', 'highlight-subtle', 'highlight-strong'));
    const intensity = this._settings?.get('window.activeHighlightIntensity') ?? 'normal';
    this.windows.get(focus.frame).element.classList.add('window-active', ...(intensity === 'subtle' ? ['highlight-subtle'] : intensity === 'strong' ? ['highlight-strong'] : []));
    this.activeWindowId = focus.active;
  },

  /** Rebuild a chain from a persisted / remote record: `order` (the strip) and
   *  `split.left` / `split.right` (the sides) are copied as given — a record
   *  written before split tabs v2 has neither and normalize repairs it by rule;
   *  a member whose window did not come back simply drops out of every list. */
  restoreTabChain(tabIds, activeIndex, { layout, split, order } = {}) {
    if (!tabIds || tabIds.length < 2) return;
    const hostWin = this.windows.get(tabIds[0]);
    if (!hostWin) return;
    const list = (a) => (Array.isArray(a) ? a.map(String) : undefined);
    const chain = { tabs: [], active: activeIndex || 0, layout: layout === 'split' ? 'split' : 'tabs', order: list(order), split: split ? { pair: Array.isArray(split.pair) ? [...split.pair] : [], ratio: split.ratio, dir: 'row', left: list(split.left), right: list(split.right) } : undefined };
    chain.tabs.push(hostWin.id);
    hostWin._tabChain = chain;
    for (let i = 1; i < tabIds.length; i++) {
      const guestWin = this.windows.get(tabIds[i]);
      if (!guestWin) continue;
      chain.tabs.push(guestWin.id);
      guestWin._tabChain = chain;
      // a chain lives on ONE desktop — createTabChain / addToTabChain enforce it at creation; a restored record must too
      // (verify r3 of inc-munl8jkl-gaih: a record whose guest this page held on another desktop spanned two, and the next
      // detach copied the FRAME's desktop reason onto a window living on the desktop on show — hidden there for good)
      if (hostWin._desktopId && guestWin._desktopId !== hostWin._desktopId) guestWin._desktopId = hostWin._desktopId;
      guestWin.content.classList.add('tab-hidden');
      this._holdIn(hostWin, guestWin);
      guestWin.element.style.display = 'none';
      guestWin.gridBounds = hostWin.gridBounds ? { ...hostWin.gridBounds } : null;
    }
    const activeWin = this.windows.get(chain.tabs[chain.active]);
    if (activeWin) activeWin.content.classList.remove('tab-hidden');
    if (chain.active !== 0) hostWin.content.classList.add('tab-hidden');
    this._normalizeChain(chain); // a persisted pair whose member did not come back ⇒ tabs
    this._focusChainFrame(chainFocusOf(chain, this.activeWindowId)); // B-9cd4: a focused member ⇒ the FRAME carries the mark
    this._applyChainLayout(chain); // (syncs the hidden views — the mark just moved)
    try { this._app?.stage?.onChainJoined?.(chain, { restored: true }); } catch (err) { console.warn('[tab-group] stage onChainJoined failed', err); } // the FRAME is the hero (verify r2): a remote record that groups the hero under another session's host; `restored` (verify r3): a record re-forming the hero's own frame keeps the frame's home
    this._renderTabBar(chain);
    // like every other chain mutation: the taskbar (one GROUPED button, the
    // guests off it) re-derives now — a reload used to show the restored group
    // as separate single buttons until the first window event (lane K verify r1).
    // Silent inside a restore batch (wm._restoring); the autosave it schedules is
    // gated by the layout manager's own restore / anti-echo guards.
    this._notify();
  },
};
