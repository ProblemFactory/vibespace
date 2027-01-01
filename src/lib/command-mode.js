/**
 * Command Mode — Ctrl+\ prefix key (tmux-style).
 * Yellow [CMD] indicator in taskbar, 2s auto-exit.
 * Single keystrokes: arrows=snap, m=maximize, w=close, Tab=cycle, v/V=side by side
 * (toggle / swap), {/}=move the tab left / right, f/g/n/s/b/e=global.
 */

import { showInputDialog, showToast } from './utils.js';
import { t } from './i18n.js';
import { registerCommand, runCommand } from './contributions.js';

// ── COMMANDS (contributions registry, Plugin Ph1) ──
// Every action command mode can perform is a registered command, runnable by
// anything (a plugin menu row, a plugin keybinding) via runCommand(id, { app }).
// The PREFIX-KEY DISPATCH stays in this class and is NOT a registerKeybinding
// chord: it is stateful (arm → 2s auto-exit, digit accumulation), its checks
// are modifier-LENIENT (Ctrl+\ ignores shift; Ctrl+Alt+Left/Right ignores
// shift) while the registry matcher is strict, and its capture-listener ORDER
// relative to the palette listener is load-bearing — moving it would change
// behaviour. Titles are plain English (no menu shows them; wrap in t() at
// render time, like window-types' `label`).
// Keep this block self-contained (the gate suite extracts + replays it): it
// closes over registerCommand, showInputDialog, showToast and t only.
export function registerCommandModeCommands() {
  const activeWin = (app) => app.wm.windows.get(app.wm.activeWindowId);
  const snap = (side) => (c) => { const wm = c.app.wm; if (activeWin(c.app)) wm.snapToHalf(wm.activeWindowId, side); };
  const desktopStep = (app, dir) => {
    const dm = app.desktopManager;
    if (dm && dm.desktops.length > 1) {
      const idx = dm.desktops.findIndex(d => d.id === dm.activeDesktopId);
      const next = dir > 0 ? (idx + 1) % dm.desktops.length : (idx - 1 + dm.desktops.length) % dm.desktops.length;
      dm.switchTo(dm.desktops[next].id);
    }
  };
  const moveWinDesktop = (app, dir) => {
    const wm = app.wm;
    const dm = app.desktopManager;
    if (dm && dm.desktops.length > 1 && activeWin(app)) {
      const idx = dm.desktops.findIndex(d => d.id === dm.activeDesktopId);
      const next = dir > 0 ? (idx + 1) % dm.desktops.length : (idx - 1 + dm.desktops.length) % dm.desktops.length;
      dm.moveWindowToDesktop(wm.activeWindowId, dm.desktops[next].id, { speak: true }); // a Stage window's refusal is said (inc-muly2izg-cks3)
    }
  };
  registerCommand({ id: 'commandMode.toggle', title: 'Toggle command mode', run: (c) => c.app._commandMode?.toggle() });
  registerCommand({ id: 'activeWindow.snapLeft', title: 'Snap window left', run: snap('left') });
  registerCommand({ id: 'activeWindow.snapRight', title: 'Snap window right', run: snap('right') });
  registerCommand({ id: 'activeWindow.snapTop', title: 'Snap window top', run: snap('top') });
  registerCommand({ id: 'activeWindow.snapBottom', title: 'Snap window bottom', run: snap('bottom') });
  registerCommand({ id: 'activeWindow.toggleMaximize', title: 'Toggle maximize', run: (c) => { const wm = c.app.wm; if (activeWin(c.app)) { wm.witnessGeometry?.(wm.activeWindowId); wm.toggleMaximize(wm.activeWindowId); } } }); // the user's act: witnessed (verify r4 ③; snapToHalf stamps its own)
  registerCommand({ id: 'activeWindow.close', title: 'Close window', run: (c) => { const wm = c.app.wm; if (activeWin(c.app)) wm.requestClose(wm.frameOf?.(wm.activeWindowId) ?? wm.activeWindowId); } });
  registerCommand({
    id: 'activeWindow.cycle', title: 'Cycle windows',
    run: (c) => {
      const app = c.app, wm = app.wm;
      // Cycle only windows on the active desktop (and skip tab guests) —
      // focusing a _hiddenByDesktop window sent keyboard focus into an
      // invisible window with no desktop switch
      const cycleIds = [...wm.windows.entries()]
        .filter(([, w]) => !w._hiddenByDesktop && !(w._tabChain && w._tabChain.tabs[0] !== w.id))
        .map(([id]) => id);
      if (cycleIds.length > 0) {
        // (row B-5418: a chat that sits in its team's window is found by that window's frame, and the keys go to whoever sits in the frame that comes forward)
        const curIdx = cycleIds.indexOf(wm.frameOf?.(wm.activeWindowId) ?? wm.activeWindowId);
        const frame = cycleIds[(curIdx + 1) % cycleIds.length], nextId = wm._whoSits?.(frame) ?? frame;
        const nextWin = wm.windows.get(frame);
        if (nextWin && nextWin.isMinimized) { wm.witnessGeometry?.(nextId); wm.restore(nextId); } // the user's act: witnessed (verify r4 ③)
        else wm.focusWindow(nextId);
        const session = app.sessions.get(nextId);
        if (session) session.focus();
        else { const at = globalThis.document?.activeElement, was = at?.closest?.('.window'); if (was && was !== nextWin?.element) at.blur(); }   // …and where nobody takes them, the window behind has them no more: what is typed next was sent to a chat the person had left
      }
    },
  });
  registerCommand({ id: 'layout.freeform', title: 'Freeform layout', run: (c) => c.app.wm.applyLayout('freeform') });
  registerCommand({
    id: 'layout.customGrid', title: 'Custom grid…',
    run: (c) => {
      const wm = c.app.wm;
      showInputDialog({ title: 'Custom Grid', label: 'Grid (e.g. 3x3)', placeholder: '3x3', confirmText: 'Apply' }).then((input) => {
        if (!input) return;
        const match = input.match(/(\d+)\s*[x×X]\s*(\d+)/);
        if (match) wm.setGrid(parseInt(match[1]), parseInt(match[2]));
      });
    },
  });
  registerCommand({ id: 'session.new', title: 'New session', run: (c) => c.app.showNewSessionDialog() });
  registerCommand({ id: 'sidebar.toggle', title: 'Toggle sidebar', run: (c) => c.app.sidebar.toggle() });
  registerCommand({ id: 'browser.open', title: 'Open a web view', run: (c) => c.app.openBrowser() });
  registerCommand({ id: 'explorer.open', title: 'Open file explorer', run: (c) => c.app.openFileExplorer(undefined, { attended: true }) });   // B-23e5 (a): a person's command
  registerCommand({ id: 'desktop.next', title: 'Next desktop', run: (c) => desktopStep(c.app, +1) });
  registerCommand({ id: 'desktop.previous', title: 'Previous desktop', run: (c) => desktopStep(c.app, -1) });
  registerCommand({ id: 'activeWindow.moveToNextDesktop', title: 'Move window to next desktop', run: (c) => moveWinDesktop(c.app, +1) });
  registerCommand({ id: 'activeWindow.moveToPreviousDesktop', title: 'Move window to previous desktop', run: (c) => moveWinDesktop(c.app, -1) });
  // SIDE BY SIDE (split UX chunk 2, docs/design-split-ux.zh.md R1 ③): the
  // tmux-style verbs on the ACTIVE window's tab chain. A split is a layout OF a
  // ≥2-tab chain, so without one every verb SAYS so (never a silent no-op).
  // Entries are announced ⇒ the 5 s Undo toast (bindSplit).
  const groupOf = (app) => { const w = activeWin(app); const ch = w && w._tabChain; return ch && Array.isArray(ch.tabs) && ch.tabs.length >= 2 ? ch : null; };
  const needGroup = () => showToast(t('Group two windows first'));
  registerCommand({
    id: 'chain.toggleSplit', title: 'Toggle side by side',
    run: (c) => { const ch = groupOf(c.app); if (!ch) return needGroup(); if (ch.layout === 'split') c.app.wm.unbindSplit(ch); else c.app.wm.splitActive(ch, { announce: true }); },
  });
  registerCommand({
    id: 'chain.swapSides', title: 'Swap left and right',
    run: (c) => { const ch = groupOf(c.app); if (!ch) return needGroup(); if (ch.layout !== 'split') return showToast(t('Not shown side by side')); c.app.wm.swapSplit(ch); },
  });
  registerCommand({
    id: 'chain.unsplit', title: 'Unsplit',
    run: (c) => { const ch = groupOf(c.app); if (!ch) return needGroup(); if (ch.layout !== 'split') return showToast(t('Not shown side by side')); c.app.wm.unbindSplit(ch); },
  });
  // split tabs v2 (docs/design-split-ux.zh.md §8): move the ACTIVE tab one place
  // within its own list (its side in a split, the strip in tabs) — command mode
  // `{` / `}` and the registry chords Ctrl+Shift+PageUp / PageDown (app.js)
  registerCommand({
    id: 'chain.moveTabLeft', title: 'Move tab left',
    run: (c) => { if (!groupOf(c.app)) return needGroup(); c.app.wm.moveActiveTab(-1); },
  });
  registerCommand({
    id: 'chain.moveTabRight', title: 'Move tab right',
    run: (c) => { if (!groupOf(c.app)) return needGroup(); c.app.wm.moveActiveTab(1); },
  });
  // ctx.partnerId = the window to show on the right of the active one (a plugin row / palette)
  registerCommand({
    id: 'chain.splitBeside', title: 'Show side by side with…',
    run: (c) => { const wm = c.app.wm; const w = activeWin(c.app); const p = c.partnerId && wm.windows.get(c.partnerId); if (!w || !p || p === w) return needGroup(); wm.bindSplit(w, p, { side: 'right', announce: true, focus: 'anchor' }); }, // the focus stays on the active window (split r1)
  });
}
registerCommandModeCommands();
// end registerCommandModeCommands (scripts/test-contributions.mjs extracts the block above)

export class CommandMode {
  /**
   * @param {object} app - App instance for dispatching commands
   * @param {object} settings - SettingsManager
   */
  constructor(app, settings) {
    this.app = app;
    this.settings = settings;
    this._cmdMode = false;
    this._cmdTimer = null;
    this._cmdDigits = '';
    this._cmdDigitTimer = null;
    this._cmdIndicator = document.getElementById('cmd-indicator');
    this._setup();
  }

  _setup() {
    document.addEventListener('keydown', (e) => {
      const cctx = { app: this.app };
      // Ctrl+Alt+Left/Right: switch virtual desktops
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.ctrlKey && e.altKey && !e.metaKey) {
        const dm = this.app.desktopManager;
        const stage = this.app.stage;
        // Stage sits LEFT of the strip: Left from the leftmost desktop enters
        // it; Right from the stage leaves to the first desktop.
        if (stage?.isActive) {
          if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); stage.leave(dm.desktops[0]?.id); }
          return;
        }
        if (dm) {
          const idx = dm.desktops.findIndex(d => d.id === dm.activeDesktopId);
          if (e.key === 'ArrowLeft' && idx === 0 && stage?.enabled) {
            e.preventDefault(); e.stopPropagation(); stage.enter(); return;
          }
          if (dm.desktops.length > 1) {
            e.preventDefault(); e.stopPropagation();
            runCommand(e.key === 'ArrowRight' ? 'desktop.next' : 'desktop.previous', cctx);
          }
        }
        return;
      }

      // Ctrl+\ toggles command mode (if enabled in settings)
      if (e.key === '\\' && e.ctrlKey && !e.altKey && !e.metaKey && (this.settings.get('toolbar.showCommandMode') ?? true)) {
        e.preventDefault();
        e.stopPropagation();
        runCommand('commandMode.toggle', cctx);
        return;
      }

      if (!this._cmdMode) return;
      this._resetTimer();
      const key = e.key;

      if (key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.exit(); return; }

      // Digit accumulation for cell snap
      if (key >= '0' && key <= '9') {
        e.preventDefault(); e.stopPropagation();
        this._cmdDigits += key;
        clearTimeout(this._cmdDigitTimer);
        this._cmdDigitTimer = setTimeout(() => this._executeCellSnap(), 500);
        return;
      }

      if (this._cmdDigits) {
        clearTimeout(this._cmdDigitTimer);
        this._executeCellSnap();
        if (!this._cmdMode) return;
      }

      e.preventDefault(); e.stopPropagation();

      switch (key) {
        case 'ArrowLeft': runCommand('activeWindow.snapLeft', cctx); this.exit(); break;
        case 'ArrowRight': runCommand('activeWindow.snapRight', cctx); this.exit(); break;
        case 'ArrowUp': runCommand('activeWindow.snapTop', cctx); this.exit(); break;
        case 'ArrowDown': runCommand('activeWindow.snapBottom', cctx); this.exit(); break;
        case 'm': runCommand('activeWindow.toggleMaximize', cctx); this.exit(); break;
        case 'w': runCommand('activeWindow.close', cctx); this.exit(); break;
        case 'Tab': runCommand('activeWindow.cycle', cctx); break; // Stay in command mode for Tab
        case 'f': runCommand('layout.freeform', cctx); this.exit(); break;
        case 'g': this.exit(); runCommand('layout.customGrid', cctx); break;
        case 'n': this.exit(); runCommand('session.new', cctx); break;
        case 's': runCommand('sidebar.toggle', cctx); this.exit(); break;
        case 'b': runCommand('browser.open', cctx); this.exit(); break;
        case 'e': runCommand('explorer.open', cctx); this.exit(); break;
        // d = switch to next desktop, D (shift+d) = switch to previous
        case 'd': runCommand('desktop.next', cctx); this.exit(); break;
        case 'D': runCommand('desktop.previous', cctx); this.exit(); break;
        // [ = move active window to prev desktop, ] = next desktop
        case '[': runCommand('activeWindow.moveToPreviousDesktop', cctx); this.exit(); break;
        case ']': runCommand('activeWindow.moveToNextDesktop', cctx); this.exit(); break;
        // v = side by side on / off for the active tab group, V (shift+v) = swap left and right
        case 'v': runCommand('chain.toggleSplit', cctx); this.exit(); break;
        case 'V': runCommand('chain.swapSides', cctx); this.exit(); break;
        // { / } = move the active tab left / right within its list (split tabs v2)
        case '{': runCommand('chain.moveTabLeft', cctx); break; // stay in command mode: a tab often moves several places
        case '}': runCommand('chain.moveTabRight', cctx); break;
        default: this.exit(); break;
      }
    }, true); // capture phase
  }

  toggle() { if (this._cmdMode) this.exit(); else this.enter(); }

  enter() {
    this._cmdMode = true;
    this._cmdDigits = '';
    clearTimeout(this._cmdDigitTimer);
    this._cmdIndicator.classList.add('active');
    // Show the available keys while armed — command mode was undiscoverable
    // lane ui-language (the walk's desktops-and-tabs-5): the keys' words in the reader's language — the key glyphs stay
    this._cmdIndicator.textContent = t('[CMD] ←↑↓→ snap · m max · w close · Tab cycle · v split · {} move tab · f free · g grid · n new · s sidebar');
    this._resetTimer();
  }

  exit() {
    this._cmdMode = false;
    this._cmdDigits = '';
    clearTimeout(this._cmdTimer);
    clearTimeout(this._cmdDigitTimer);
    this._cmdIndicator.classList.remove('active');
    this._cmdIndicator.textContent = '[CMD]';
  }

  _resetTimer() {
    clearTimeout(this._cmdTimer);
    this._cmdTimer = setTimeout(() => this.exit(), 2000);
  }

  _executeCellSnap() {
    const cellIdx = parseInt(this._cmdDigits, 10) - 1;
    this._cmdDigits = '';
    if (cellIdx >= 0) this.app.wm.snapActiveToCell(cellIdx);
    this.exit();
  }
}
