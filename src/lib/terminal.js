import { personChange } from './person-input.js'; // B-b589: a box that commits on change commits only what a person put there
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import { Unicode11Addon } from '@xterm/addon-unicode11';
import { WebglAddon } from '@xterm/addon-webgl';
import { THEMES } from './themes.js';
import { attachPopoverClose, showToast, uiScale, COUNTER_ZOOM, copyText } from './utils.js';
import { openTerminalLink, TERMINAL_LINK_HANDLER } from './terminal-links.js'; // lane signin-card-real-screen: ONE opener for both link roads (plain text + OSC-8)
import { UI_ICONS } from './icons.js';
import { asOnShow } from './window-frame.js'; // row B-b8f0: a terminal behind another tab has the size of the pane on show from its first line on
import { t } from './i18n.js';
import { byItselfSentence, heldOverText } from './stopped-why.js'; // B-882d's wider gap: HOW a process that ended by itself ended — the row's own sentence
import { themeWord } from './value-words.js'; // a theme's name in the reader's words (lane ui-language)
import { isConversationGone, whenRead } from './ws.js'; // row B-6cfa: which error is an end, and when one that is not read yet is asked for again
import { lateFocus, openClock, asksByItself, itselfWord } from './late-focus.js'; // B-c87d: a focus after an await goes through THE door (the keyboard stays where the person last put it)
import { keyboardOwned } from './keyboard-owner.js'; // lane J r2: a driven live view owns the keyboard — focus() stands down

const ERROR_AGAIN_MS = 10000;   // the same refusal is said once in so long

// Web fonts loaded via Google Fonts (always available)
const WEB_FONTS = [
  'Fira Code', 'JetBrains Mono', 'Source Code Pro', 'IBM Plex Mono', 'Inconsolata',
];

// Terminal QUERY-RESPONSE sequences xterm.js auto-emits when an app queries the
// terminal: CPR/DECXCPR (\e[n;mR), DA1/DA2 (\e[?…c / \e[>…c), DSR-ok (\e[0n),
// DECRPM (\e[?n;m$y), OSC 4/10/11/12 color reports, DCS replies (XTVERSION/
// XTGETTCAP/DECRQSS/DA3). Used to drop re-answers during buffer replay — keep
// in sync with TERM_QUERY_RESP_RE in ws-handler.js (server-side arbitration).
const TERM_QUERY_RESP_RE = /\x1b\[\??\d+(?:;\d+){0,2}R|\x1b\[[?>][\d;]*c|\x1b\[0n|\x1b\[\?\d+;\d+\$y|\x1b\](?:4|1[0-2]);[^\x07\x1b]*(?:\x07|\x1b\\)|\x1bP[^\x1b]*\x1b\\/g;

// Detect monospace via canvas: in a monospace font, 'i' and 'M' have equal width
const _monoCtx = document.createElement('canvas').getContext('2d');
function _isMonospace(family) {
  _monoCtx.font = `72px "${family}", serif`;
  return Math.abs(_monoCtx.measureText('i').width - _monoCtx.measureText('M').width) < 1;
}

// Build font list: client local fonts (queryLocalFonts) → server fallback → web fonts
let _fontList = null;
const _fontListReady = _buildFontList();

async function _buildFontList() {
  const webSet = new Set(WEB_FONTS.map(f => f.toLowerCase()));
  let localMonoFonts = [];

  // Try client-side Local Font Access API (Chrome 103+)
  if (typeof queryLocalFonts === 'function') {
    try {
      const fonts = await queryLocalFonts();
      const families = [...new Set(fonts.map(f => f.family))];
      localMonoFonts = families.filter(f => !webSet.has(f.toLowerCase()) && _isMonospace(f)).sort();
    } catch {}
  }

  // Fallback to server-side fc-list (useful when client = server)
  if (!localMonoFonts.length) {
    try {
      const res = await fetch('/api/fonts');
      const data = await res.json();
      localMonoFonts = (data.fonts || []).filter(f => !webSet.has(f.toLowerCase()));
    } catch {}
  }

  // CJK monospace fallback chain for Chinese/Japanese/Korean characters
  const CJK_FALLBACK = '"Noto Sans Mono CJK SC","Noto Sans Mono CJK TC","Microsoft YaHei Mono","PingFang SC","Hiragino Sans",monospace';
  const list = [];
  for (const f of WEB_FONTS) list.push({ label: f, value: `"${f}",${CJK_FALLBACK}` });
  if (localMonoFonts.length) {
    list.push({ label: '──────────', value: '_sep', disabled: true });
    for (const f of localMonoFonts) list.push({ label: f, value: `"${f}",${CJK_FALLBACK}` });
  }
  list.push({ label: 'System Default', value: CJK_FALLBACK });
  _fontList = list;
  return list;
}

function getAvailableFonts() { return _fontList || [{ label: 'System Default', value: 'monospace' }]; }

/** A FILE DROPPED ON A TERMINAL → its path as a shell reads it, or null: none, or one of another machine, which is said.
 *  Cross-machine guard (audit 2.192.0): the explorer stamps the file's host; typing a remote-A path into a local (or other-host) terminal hands the agent a
 *  plausible-looking path that doesn't exist there — or a same-named DIFFERENT file on fleet machines with mirrored layouts. */
export function droppedPath(e, winInfo) {
  const filePath = e.dataTransfer?.getData('application/x-file-path') || e.dataTransfer?.getData('text/plain'); if (!filePath || !filePath.startsWith('/')) return null;
  const host = e.dataTransfer.getData('application/x-file-host') || '', mine = winInfo?._openSpec?.hostId || '';
  if (host !== mine) { showToast(t('That file lives on {host} — this terminal runs on {mine}; path not typed', { host: host || t('this machine'), mine: mine || t('this machine') }), { type: 'error' }); return null; }
  return filePath.replace(/([ '"\\$`!&(){}|;<>?*#~])/g, '\\$1');
}

try { window.__vsWebglCount = () => TerminalSession._webglCount || 0; } catch { }
class TerminalSession {
  constructor(winInfo, wsManager, sessionId, themeManager, onEditorRequest, overrides = {}, settings = null) {
    this.winInfo = winInfo; this.ws = wsManager; this.sessionId = sessionId;
    this.themeManager = themeManager; this.onEditorRequest = onEditorRequest;
    this.overrides = { theme: null, fontSize: null, fontFamily: null, ...overrides };
    this._settings = settings;

    const container = document.createElement('div'); container.className = 'terminal-container';
    // NET ZOOM 1 (2.369.118, userW: "the login terminal copies the wrong lines"):
    // xterm maps the mouse by `clientX - rect.left` (ZOOMED px under the body's
    // DPI zoom) over a cell size it measured in LAYOUT px, so a drag at row 20
    // selected row 20×scale — the exact class of inc-mtdrm922 (VNC pointer).
    // Counter-zoom the container; the font size below is scaled back up so
    // nothing visible changes (see _xtermPx). Measured on the standalone
    // harness: zoom 1.25 → row 25 before, row 20 after.
    container.style.zoom = COUNTER_ZOOM;
    winInfo.content.appendChild(container);

    const effectiveTheme = this.overrides.theme ? (THEMES[this.overrides.theme]?.terminal || themeManager.getTerminalTheme()) : themeManager.getTerminalTheme();
    const effectiveFontSize = this.overrides.fontSize || parseInt(localStorage.getItem('termFontSize')) || 14;
    const effectiveFont = this.overrides.fontFamily || localStorage.getItem('termFontFamily') || getAvailableFonts()[0]?.value || 'monospace';

    // Auto-detect light backgrounds and enforce minimum contrast if user hasn't set it
    let mcr = this._settings?.get('terminal.minimumContrastRatio') ?? 1;
    if (mcr <= 1) {
      // Check if terminal background is "light" (luminance > 0.5)
      const bg = effectiveTheme.background || '#000000';
      const hex = bg.replace('#', '');
      const r = parseInt(hex.substring(0, 2), 16) / 255;
      const g = parseInt(hex.substring(2, 4), 16) / 255;
      const b = parseInt(hex.substring(4, 6), 16) / 255;
      const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      if (L > 0.4) mcr = 4.5; // WCAG AA for light backgrounds
    }

    this.terminal = new Terminal({
      cursorBlink: false, cursorStyle: 'bar', cursorInactiveStyle: 'none',
      fontSize: this._xtermPx(effectiveFontSize), fontFamily: effectiveFont,
      lineHeight: 1.15, scrollback: 10000, allowProposedApi: true,
      theme: effectiveTheme,
      minimumContrastRatio: mcr,
      linkHandler: TERMINAL_LINK_HANDLER, // lane signin-card-real-screen: an OSC-8 link (the CLI's sign-in URL) opens with no native «dangerous link» confirm
    });
    this.fitAddon = new FitAddon();
    this.terminal.loadAddon(this.fitAddon);
    // lane door-signin-card: a handler so a link (the Claude sign-in URL, and
    // every other) opens in a NEW TAB through the product, never xterm's default
    // native "WARNING: This link could potentially be dangerous" confirm — D3 / C2,
    // which scared 3 of 7 naive testers off the sign-in link. http(s) only; noopener
    // so the opened tab cannot reach window.opener.
    this.terminal.loadAddon(new WebLinksAddon((event, uri) => openTerminalLink(uri)));
    const unicode11 = new Unicode11Addon();
    this.terminal.loadAddon(unicode11);
    this.terminal.unicode.activeVersion = '11';
    asOnShow(winInfo, () => this.terminal.open(container));   // (it measures its cells and its scroll bar once, as it is opened)
    // WebGL renderer: device-pixel-aligned cells. The default DOM renderer lays
    // rows out with browser-rounded letter spacing while fit() computes cols from
    // the UNROUNDED cell width — the accumulated fraction clipped the rightmost
    // column. WebGL removes that whole class of bugs (and repaints far faster =
    // less TUI flicker). Falls back to the DOM renderer when WebGL is unavailable.
    try {
      // CONTEXT CAP (2.338.0, Windows freeze audit): one WebGL2 context per
      // terminal with no ceiling — past Chrome's ~16-live-context limit the
      // oldest silently dies and falls back to the (much slower) DOM
      // renderer, and on Windows/ANGLE a burst of context creation stalls
      // the GPU process = the WHOLE page freezes. Terminals beyond the cap
      // start on the DOM renderer instead of evicting someone else's context.
      if ((TerminalSession._webglCount || 0) >= 12) throw new Error('webgl-cap');
      // terminal.webgl (2.369.137): the A/B lever for the owner's GPU-side
      // Windows freezes — off ⇒ new terminals start on the DOM renderer.
      if (this._settings?.get('terminal.webgl') === false) throw new Error('webgl-off');
      const webgl = new WebglAddon();
      TerminalSession._webglCount = (TerminalSession._webglCount || 0) + 1;
      webgl.onContextLoss(() => { try { webgl.dispose(); } catch {} if (this._webgl) { TerminalSession._webglCount--; this._webgl = null; } });
      this.terminal.loadAddon(webgl);
      this._webgl = webgl;
    } catch { this._webgl = null; }
    // Paint the container in the terminal theme background: cols/rows are whole
    // cells, so up to one cell of remainder is unavoidable — in window-chrome
    // color it read as "the TUI is smaller than the window"; in the terminal's
    // own background it's invisible.
    container.style.background = effectiveTheme.background || '#000';
    requestAnimationFrame(() => this.fit());
    setTimeout(() => this.fit(), 500);
    // FOUT fix (real report: "ugly font until I switch fonts a few times"): the
    // web fonts (Fira Code etc.) can finish loading AFTER the terminal's first
    // render, which already cached the FALLBACK glyph in the WebGL texture atlas
    // — and nothing rebuilds it until a manual font change. Once the configured
    // family is actually loaded, clear the atlas + refit so it repaints in the
    // real font (see _refreshOnFontReady for the cold-cache subtleties).
    this._refreshOnFontReady(effectiveFont, effectiveFontSize);
    // THE OTHER HALF of the same report (2.105.1 — the ugly font persisted on
    // fresh instances even after the FOUT fix): _fontList builds ASYNC
    // (queryLocalFonts + /api/fonts fetch). A first-visit terminal created
    // BEFORE it resolves fell back to bare 'monospace' — and KEPT it forever;
    // a manual font switch was the only cure, which is exactly the reported
    // workaround. If this terminal was created from the fallback, upgrade to
    // the real default the moment the list lands.
    if (!this.overrides.fontFamily && !localStorage.getItem('termFontFamily') && !_fontList) {
      _fontListReady.then((list) => {
        if (this._disposed || !this.terminal) return;
        const def = list?.[0]?.value;
        if (!def || this.terminal.options.fontFamily === def) return;
        this.terminal.options.fontFamily = def;
        try { this.terminal.clearTextureAtlas(); } catch {}
        this.fit();
        this._refreshOnFontReady(def, effectiveFontSize); // new family may still be mid-download
      });
    }
    // Device-pixel-ratio change (browser zoom, moving between monitors): glyph
    // atlas + measured cell size are stale — rebuild and refit.
    this._dprCleanup = null;
    const watchDpr = () => {
      const mq = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      const onChange = () => {
        try { this.terminal.clearTextureAtlas(); } catch {}
        this.fit();
        mq.removeEventListener('change', onChange);
        watchDpr(); // re-arm for the new ratio
      };
      mq.addEventListener('change', onChange);
      this._dprCleanup = () => mq.removeEventListener('change', onChange);
    };
    watchDpr();

    // Filter out focus in/out sequences (\e[I and \e[O) that xterm.js sends
    // when the terminal element gains/loses browser focus. These cause ^[[I^[[O
    // spam when clicking between terminal and other UI elements (e.g. split-pane editor).
    this.terminal.onData((data) => {
      let filtered = data.replace(/\x1b\[I|\x1b\[O/g, '');
      // While restored buffer content REPLAYS (attach), xterm.js re-ANSWERS
      // every query sequence stored in it (\e[6n cursor pos, \e]11;? bg color,
      // DA…) — those queries were answered live long ago; the re-answers just
      // echo as literal "^[]11;rgb:…^[[3;1R" junk at the prompt (real report).
      // Server-side ws-handler has the matching multi-client arbitration.
      if (this._replaying) filtered = filtered.replace(TERM_QUERY_RESP_RE, '');
      // While the Ctrl+G split editor is open, the CLI is blocked on the editor
      // subprocess with the tty back in COOKED+ECHO mode — but it left mouse
      // tracking enabled, so xterm keeps emitting SGR reports which the tty
      // ECHOES as literal "^[[<55;26;14M" junk (and buffers them as input for
      // the CLI to choke on later). Drop mouse reports for the duration.
      if (this.winInfo?._editorState) {
        filtered = filtered.replace(/\x1b\[<\d+;\d+;\d+[Mm]/g, '').replace(/\x1b\[M[\s\S]{3}/g, '');
      }
      if (!filtered) return;
      // Sticky Ctrl (mobile key row): the next typed letter becomes a control
      // byte — soft keyboards have no Ctrl, this is the standard workaround.
      if (this._ctrlSticky && filtered.length === 1) {
        const c = filtered.toLowerCase().charCodeAt(0);
        if (c >= 97 && c <= 122) filtered = String.fromCharCode(c - 96);
        this._setCtrlSticky(false);
      }
      // Auto-repin when user types while scrolled up (skip if split-pane editor is active)
      if (!this._pinned && !this.winInfo?._editorDoSave) this._repin();
      this._type(filtered);
    });

    // Paste image from clipboard via hidden contenteditable div
    // xterm.js v5 bypasses paste event; Clipboard API needs HTTPS.
    // Strategy: use attachCustomKeyEventHandler to intercept Ctrl+V BEFORE xterm,
    // redirect focus to a hidden contenteditable div which receives the real paste event.
    const pasteTarget = document.createElement('div');
    pasteTarget.contentEditable = 'true';
    pasteTarget.tabIndex = -1;
    pasteTarget.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;overflow:hidden';
    document.body.appendChild(pasteTarget);
    this._pasteTarget = pasteTarget;

    // xterm custom key handler — fires before xterm processes the key
    this.terminal.attachCustomKeyEventHandler((e) => {
      if (e.type !== 'keydown') return true;
      // Ctrl+V / Cmd+V: redirect to hidden div for image paste support
      if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
        pasteTarget.textContent = '';
        pasteTarget.focus();
        return false;
      }
      // Ctrl+G: always preventDefault to block browser "Find in page".
      // If split-pane editor is open, trigger Save & Close. Otherwise let xterm send to PTY.
      if ((e.ctrlKey || e.metaKey) && e.key === 'g') {
        e.preventDefault();
        if (this.winInfo?._editorDoSave) { this.winInfo._editorDoSave(); return false; }
      }
      // Ctrl+Shift+PageUp / PageDown in a TAB GROUP = move this tab (split tabs v2,
      // app.js registry chord): not xterm's — it bubbles to the one dispatcher.
      // Outside a group the terminal keeps it (xterm sends its own sequence).
      if (e.ctrlKey && e.shiftKey && !e.altKey && !e.metaKey && (e.key === 'PageUp' || e.key === 'PageDown') && this.winInfo?._tabChain && this.winInfo._tabChain.tabs.length >= 2) return false;
      // Ctrl+C / Cmd+C with selection: copy to clipboard (fallback for HTTP)
      if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
        const sel = this.terminal.getSelection();
        if (sel) {
          try { navigator.clipboard.writeText(sel); } catch {
            // Fallback: use textarea + execCommand for HTTP
            const ta = document.createElement('textarea');
            ta.value = sel; ta.style.cssText = 'position:fixed;left:-9999px';
            document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
          }
          this.terminal.clearSelection();
          return false; // don't send SIGINT
        }
        // No selection — let it through as SIGINT
      }
      return true;
    });

    let _pasteInFlight = false;
    pasteTarget.addEventListener('paste', (e) => {
      const items = e.clipboardData?.items;
      if (!items) { this.terminal.focus(); return; }

      for (const item of items) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          if (_pasteInFlight) return; // dedupe rapid re-triggers
          _pasteInFlight = true;
          const blob = item.getAsFile();
          const at = openClock();   // B-c87d: the upload began with the person's paste
          this._uploadImageBlob(blob).finally(() => {
            lateFocus({ focus: () => this.terminal.focus() }, { win: this.winInfo, since: at });
            setTimeout(() => { _pasteInFlight = false; }, 1000);
          });
          return;
        }
      }

      // No image — let xterm handle the text paste so it respects the app's
      // bracketed-paste MODE. Wrapping EVERY paste in \x1b[200~…\x1b[201~ broke
      // plain (non-TUI) stdin prompts like `claude auth login`'s "Paste code
      // here": the markers landed in the input as literal bytes AND there's no
      // submit newline, so the paste looked dead and then failed the code
      // exchange. terminal.paste() emits bracketed markers ONLY when the app set
      // \x1b[?2004h (TUIs do; plain prompts don't) → correct in both cases.
      const text = e.clipboardData.getData('text/plain');
      e.preventDefault();
      if (text) this.terminal.paste(text);
      this.terminal.focus();
    });

    // Pin-to-bottom: auto-scroll on new output unless user scrolled up
    this._pinned = true;
    this._claudeIdle = true; // assume idle initially — prevents false "waiting" blink on buffer replay
    const scrollBtn = document.createElement('button');
    scrollBtn.className = 'term-scroll-btn hidden';
    scrollBtn.textContent = '↓';
    scrollBtn.title = 'Scroll to bottom';
    scrollBtn.onclick = () => { this._repin(); };
    winInfo.content.appendChild(scrollBtn);

    // Detect user scroll via wheel — unpin on scroll up, re-pin on scroll to bottom.
    // Only meaningful on the NORMAL buffer: a fullscreen TUI on the alternate
    // screen (claude's flicker-free renderer, vim, htop) has no xterm scrollback —
    // the wheel is mouse-reported to the app, which scrolls its own content.
    container.addEventListener('wheel', () => {
      requestAnimationFrame(() => {
        if (this.terminal.buffer.active.type === 'alternate') return;
        const buf = this.terminal.buffer.active;
        const atBottom = buf.viewportY >= buf.baseY;
        if (atBottom && !this._pinned) this._repin();
        else if (!atBottom) { this._pinned = false; scrollBtn.classList.remove('hidden'); }
      });
    }, { passive: true });

    this.ws.on(sessionId, (msg) => {
      if (msg.type === 'output' && typeof this._behind === 'string') { this._behind += msg.data; return; }   // its history is still to be written (replayHistory)
      if (msg.type === 'output') {
        // Alternate screen: the freeze/queue machinery exists to stop main-screen
        // TUI redraws yanking the scrolled-up viewport — an alt-screen TUI owns
        // the whole viewport, so freezing its frames would just show a stale
        // screen. Always write through (and flush anything queued on the way in).
        if (this.terminal.buffer.active.type === 'alternate') {
          if (!this._pinned) { this._pendingOutput = (this._pendingOutput || '') + msg.data; this._repin(); }
          else this.terminal.write(msg.data);
        } else if (!this._pinned) {
          // Queue output while user is scrolled up — write all at once when re-pinned.
          // CAP the queue (audit 2.81.0): scrollback is 10k lines, so anything
          // beyond a few MB is discarded by xterm at repin anyway — but a busy
          // agent left unpinned for hours grew this string toward hundreds of
          // MB (one giant string, multi-second repin stall).
          this._pendingOutput = (this._pendingOutput || '') + msg.data;
          if (this._pendingOutput.length > 4_000_000) {
            this._pendingOutput = '\r\n\x1b[90m[… older output dropped while scrolled up …]\x1b[0m\r\n' + this._pendingOutput.slice(-2_000_000);
          }
        } else {
          this.terminal.write(msg.data, () => this.terminal.scrollToBottom());
        }
      } else if (msg.type === 'exited') {
        this._onExited(msg);   // B-882d's wider gap (主开发 r9208 (6)): its own method (below) — a suite drives the screen's lines and the overlay
      } else if (msg.type === 'error' && !winInfo.exited) {
        this._onSessionError(msg);   // row B-6cfa: one of them is an end
      } else if (msg.type === 'attached' && !winInfo.exited) {
        this._notRead(null);
        // Reconnect re-attach reply (app.js onStateChange loop): the server
        // sends the FULL session buffer, which used to be discarded here —
        // PTY output produced while this client was disconnected (incl. a
        // whole server-restart window, during which the wrapper kept writing
        // the .buf file) silently never reached xterm; normal-buffer shells
        // kept a permanent gap in scrollback with no marker. Repaint from the
        // buffer like the initial attach does — reset first, since the buffer
        // is the whole (rotated) history, not a delta.
        if (typeof msg.buffer === 'string' && msg.buffer) {
          clearTimeout(this._historyTimer); this._behind = null;   // the one that a new window still had to write is in this one
          this.terminal.reset();
          this._pendingOutput = ''; // anything queued pre-outage is inside the buffer
          this._pinned = true;
          this._suppressWaiting = true;
          // _replaying: drop xterm's auto-answers to query sequences stored in
          // the buffer (answered live long ago — re-answers echo as junk).
          this._replaying = true;
          this.terminal.write(msg.buffer, () => {
            this._suppressWaiting = false; this._replaying = false;
            this.terminal.scrollToBottom(); this.fit();
          });
        }
      } else if (msg.type === 'effective-size') {
        // Multi-device: PTY is sized to min of all clients — unless one client
        // took over via size-override, in which case the PTY is ITS size.
        this._effectiveSize = { cols: msg.cols, rows: msg.rows };
        this._effectiveClients = msg.clients || 0;
        this._effOverride = !!msg.override;
        // Blocked (a larger client took over): keep the local grid at its own
        // size — resizing xterm beyond the container would overflow; the content
        // is hidden behind the takeover overlay anyway.
        let d = null; try { d = this.fitAddon.proposeDimensions(); } catch {}
        const blocked = this._effOverride && d && (msg.cols > d.cols || msg.rows > d.rows);
        if (!blocked) this.terminal.resize(msg.cols, msg.rows);
        requestAnimationFrame(() => this._updateCapIndicator());
      }
    });

    // Detect Claude Code idle state via OSC 0 title updates
    // Claude uses ✳ (U+2733) as first char when idle, braille spinners (U+2800-28FF) when working
    this.terminal.parser.registerOscHandler(0, (data) => {
      const ch = data.charCodeAt(0);
      const wasIdle = this._claudeIdle;
      this._claudeIdle = (ch === 0x2733); // ✳

      const s = this._settings;
      const blinkBehavior = s?.get('terminal.waitingBlinkBehavior') ?? 'onlyUnfocused';
      if (this._claudeIdle && !wasIdle && !this._suppressWaiting) {
        if (blinkBehavior === 'always') {
          this._setWaiting(true);
        } else if (blinkBehavior === 'onlyUnfocused' && !winInfo.element.classList.contains('window-active') && !winInfo._inFront?.()) {   // (one that sits in a team's window is in front with it: row B-5418)
          this._setWaiting(true);
        }
        // 'never' → don't set waiting
      } else if (!this._claudeIdle && wasIdle) {
        this._setWaiting(false);
      }

      // Update window title from Claude Code's OSC 0 title (strip status prefix)
      const title = data.replace(/^[\u2800-\u28FF\u2733\u2734\u2735\u273B\u273C\u273D\u00B7✻✶✽] ?/, '').trim();
      // r13453: two writers of one title — the page's identity sync (setTitle, «name — folder») and the program (OSC 0) — so the
      // program's title stays the window's own title bar's and a tab keeps the session's name (setTitle here made a tab flip)
      if (title) { winInfo.title = title; winInfo.titleSpan.textContent = title; }
      return false;
    });

    // Bell notification: show 🔔 on title when terminal bells while window is not focused
    this.terminal.onBell(() => {
      if (winInfo.element.classList.contains('window-active') || winInfo._inFront?.()) return;
      this._setBell(true);
    });
    // Clear bell + waiting on focus
    winInfo.element.addEventListener('mousedown', () => { this._setBell(false); this._setWaiting(false, { seen: true }); });

    // Drop file from file explorer → type absolute path into terminal
    container.addEventListener('dragover', (e) => { e.preventDefault(); container.classList.add('drop-target'); });
    container.addEventListener('dragleave', () => container.classList.remove('drop-target'));
    container.addEventListener('drop', (e) => {
      e.preventDefault(); container.classList.remove('drop-target');
      const at = droppedPath(e, this.winInfo); if (at) this._type(at);
    });

    winInfo.onResize = () => this.fit();
    this._ro = new ResizeObserver(() => this.fit()); this._ro.observe(container);

    // Mobile: special key toolbar (hidden on desktop via CSS). Horizontally
    // scrollable; sticky Ctrl turns the next typed letter into a control byte;
    // arrows repeat on hold; 📋 pastes (incl. images) via _mobilePaste.
    const mobileKeys = document.createElement('div');
    mobileKeys.className = 'mobile-term-keys';
    const sendKey = (data) => this._type(data);
    const keys = [
      { label: 'Esc', data: '\x1b' },
      { label: 'Tab', data: '\t' },
      { label: '⇧Tab', data: '\x1b[Z', title: 'Shift+Tab — cycle permission modes' },
      { label: 'Ctrl', sticky: true, title: 'Sticky Ctrl: next letter becomes Ctrl+letter' },
      { label: '←', data: '\x1b[D', repeat: true },
      { label: '↓', data: '\x1b[B', repeat: true },
      { label: '↑', data: '\x1b[A', repeat: true },
      { label: '→', data: '\x1b[C', repeat: true },
      { icon: UI_ICONS.clipboard, paste: true, title: 'Paste (text or image)' },
      // "Copy screen" (docs/design-mobile-gaps.md #10/#54): xterm has no touch
      // text selection and .xterm is exempt from the long-press menu, so the
      // visible screen is otherwise uncopyable on a phone.
      { icon: UI_ICONS.copy, copy: true, title: t('Copy screen (the visible terminal text)') },
      { label: '^C', data: '\x03', title: 'Ctrl+C — interrupt' },
      { label: '^G', data: '\x07', title: 'Ctrl+G — open editor' },
      { label: '^R', data: '\x12', title: 'Ctrl+R — history search' },
      { label: '^Z', data: '\x1a' },
      { label: '^D', data: '\x04' },
      { label: '^\\', data: '\x1c', title: 'Ctrl+\\ — command mode' },
    ];
    for (const k of keys) {
      const btn = document.createElement('button');
      btn.className = 'mobile-term-key';
      if (k.icon) { btn.innerHTML = k.icon; btn.classList.add('mobile-term-key-icon'); } // SVG only (the icon law) — no emoji glyphs
      else btn.textContent = k.label;
      if (k.title) btn.title = k.title;
      if (k.sticky) {
        this._ctrlKeyBtn = btn;
        btn.onclick = (e) => { e.preventDefault(); this._setCtrlSticky(!this._ctrlSticky); this.terminal.focus(); };
      } else if (k.paste) {
        btn.onclick = (e) => { e.preventDefault(); this._mobilePaste(); };
      } else if (k.copy) {
        btn.className += ' mobile-term-copy';
        btn.onclick = (e) => { e.preventDefault(); this._copyScreen(); };
      } else if (k.repeat) {
        // Hold-to-repeat: 350ms delay then every 140ms
        let holdT = null, repT = null;
        const stop = () => { clearTimeout(holdT); clearInterval(repT); holdT = repT = null; };
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          sendKey(k.data);
          holdT = setTimeout(() => { repT = setInterval(() => sendKey(k.data), 140); }, 350);
        });
        for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) btn.addEventListener(ev, stop);
        btn.onclick = (e) => e.preventDefault();
      } else {
        btn.onclick = (e) => { e.preventDefault(); sendKey(k.data); this.terminal.focus(); };
      }
      mobileKeys.appendChild(btn);
    }
    winInfo.content.appendChild(mobileKeys);


    // Add settings gear icon to titlebar
    this._addSettingsButton(winInfo);
  }

  _repin() {
    this._pinned = true;
    this.winInfo.content.querySelector('.term-scroll-btn')?.classList.add('hidden');
    if (this._pendingOutput) {
      const pending = this._pendingOutput;
      this._pendingOutput = '';
      this.terminal.write(pending, () => this.terminal.scrollToBottom());
    } else {
      this.terminal.scrollToBottom();
    }
  }

  // Upload an image blob to the server (sets the X clipboard) then send Ctrl+V
  // so the CLI reads it — shared by desktop Ctrl+V paste and the mobile 📋 flow.
  // REMOTE sessions (B-65ec): the CLI reads the clipboard on ITS machine, so
  // the server instead lands the image as a file ON THE HOST and returns its
  // remote path — we type the shell-escaped path into the PTY (drag-drop model)
  // so the agent can Read it.
  _uploadImageBlob(blob) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const res = await fetch('/api/paste-image', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ dataUrl: reader.result, sessionId: this.sessionId }),
          });
          const data = await res.json();
          if (data.remotePath) {
            const escaped = data.remotePath.replace(/([ '"\\$`!&(){}|;<>?*#])/g, '\\$1');
            this._type(escaped + ' ');
          } else if (data.ready) {
            this._type('\x16');
          } else if (data.code === 'clipboard_no_program') {   // r1066: a picture the clipboard never took is said by name (was silent)
            showToast(t('Paste failed: the clipboard program is not installed on the machine VibeSpace runs on'), { type: 'error' });
          } else if (data.code === 'clipboard_no_display') {
            showToast(t('Paste failed: the clipboard of the screen VibeSpace runs on could not be opened'), { type: 'error' });
          } else if (data.code === 'clipboard_not_taken') {
            showToast(t('Paste failed: the clipboard did not take the picture'), { type: 'error' });
          } else if (data.code === 'clipboard_no_helper') {   // r1090: the helper could not ask — its own fault, never the clipboard's
            showToast(t('Paste failed: could not ask the clipboard — paste again'), { type: 'error' });
          } else if (data.error) {
            showToast(t('Paste failed: {msg}', { msg: data.error }), { type: 'error' });
          }
        } catch {
          // Mid-restart request window: fail LOUDLY — Ctrl+V silently doing
          // nothing was unreadable (restart audit #29); instantly retryable.
          showToast(t('Paste failed — server unreachable'), { type: 'error' });
        }
        resolve();
      };
      reader.onerror = () => resolve();
      reader.readAsDataURL(blob);
    });
  }

  /** Copy what is on screen right now (the viewport's rows, trailing blank
   *  lines dropped) — the phone's stand-in for drag-select + Ctrl+C. Reads
   *  xterm's buffer directly: no selection is made, so nothing on screen
   *  changes and a sticky selection can't linger. */
  _copyScreen() {
    const term = this.terminal;
    const buf = term.buffer.active;
    const lines = [];
    for (let i = 0; i < term.rows; i++) {
      const line = buf.getLine(buf.viewportY + i);
      lines.push(line ? line.translateToString(true) : '');
    }
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    const text = lines.join('\n');
    if (!text.trim()) { showToast(t('Nothing on screen to copy')); return; }
    copyText(text);
    showToast(t('Copied {n} lines', { n: lines.length }));
  }

  _setCtrlSticky(on) {
    this._ctrlSticky = on;
    if (this._ctrlKeyBtn) this._ctrlKeyBtn.classList.toggle('active', on);
  }

  // Mobile paste: prefer the async Clipboard API (HTTPS — reads images
  // directly); over HTTP fall back to a visible paste pad the user long-presses
  // → Paste into, which feeds the SAME paste-event pipeline as desktop Ctrl+V.
  async _mobilePaste() {
    const at = openClock();   // B-c87d: the paste began with the person's tap; the clipboard and the upload answer later
    const back = () => lateFocus({ focus: () => this.terminal.focus() }, { win: this.winInfo, since: at });
    try {
      if (navigator.clipboard?.read) {
        const items = await navigator.clipboard.read();
        for (const it of items) {
          const imgType = it.types.find(t => t.startsWith('image/'));
          if (imgType) { const blob = await it.getType(imgType); await this._uploadImageBlob(blob); back(); return; }
        }
        const text = await navigator.clipboard.readText();
        if (text) { this.terminal.paste(text); back(); return; } // paste() respects the app's bracketed-paste mode
      }
    } catch {} // permission denied / HTTP — fall through to the paste pad
    this._showPastePad({ since: at });   // B-c87d: the pad comes after the clipboard's answer — it takes the keys only through the door
  }

  _showPastePad({ since } = {}) {
    // B-c87d: shown after an await (the clipboard API refused): its focus asks the door from the paste's start; a press-made pad takes it now
    const take = (el) => lateFocus({ focus: () => el.focus() }, { win: this.winInfo, since: since ?? openClock() });
    if (this._pastePad?.isConnected) { take(this._pastePad); return; }
    const pad = document.createElement('div');
    pad.className = 'term-paste-pad';
    pad.contentEditable = 'true';
    pad.dataset.hint = 'Long-press here and tap Paste';
    const hide = () => { pad.remove(); this._pastePad = null; };
    pad.addEventListener('paste', (e) => {
      // Route through the SAME pipeline as desktop: image → upload+Ctrl+V,
      // text → bracketed paste
      const items = e.clipboardData?.items || [];
      e.preventDefault();
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          const at = openClock();   // B-c87d: the pad's upload began with the person's paste
          this._uploadImageBlob(blob).finally(() => lateFocus({ focus: () => this.terminal.focus() }, { win: this.winInfo, since: at }));
          hide();
          return;
        }
      }
      const text = e.clipboardData?.getData('text/plain');
      if (text) this.terminal.paste(text); // respects the app's bracketed-paste mode
      hide();
      this.terminal.focus();
    });
    pad.addEventListener('blur', () => setTimeout(() => { if (this._pastePad === pad) hide(); }, 8000));
    this.winInfo.content.appendChild(pad);
    this._pastePad = pad;
    take(pad);
  }

  _getGlobalFontSize() { return parseInt(localStorage.getItem('termFontSize')) || 14; }
  // The xterm font size is the VISUAL px × the UI scale: the container sits at
  // net zoom 1 (COUNTER_ZOOM in the constructor) so the glyphs must carry the
  // DPI zoom themselves. EVERY writer of `terminal.options.fontSize` goes
  // through here — a raw assignment would shrink the terminal by 1/scale.
  _xtermPx(visualPx) { const s = uiScale() || 1; return Math.round((visualPx || 14) * s * 100) / 100; }
  /** Re-derive the font size after the UI scale changed (app.js _refitAllTerminals). */
  rescale() {
    this.terminal.options.fontSize = this._xtermPx(this.overrides.fontSize || this._getGlobalFontSize());
    try { this.terminal.clearTextureAtlas(); } catch {}
    this.fit();
  }
  _getGlobalFontFamily() { return localStorage.getItem('termFontFamily') || getAvailableFonts()[0]?.value || 'monospace'; }

  _addSettingsButton(winInfo) {
    const controls = winInfo.element.querySelector('.window-controls');
    if (!controls) return;
    const btn = document.createElement('button');
    btn.className = 'win-btn'; btn.textContent = '⚙'; btn.title = 'Terminal settings';
    btn.style.fontSize = '11px';
    controls.insertBefore(btn, controls.firstChild);
    btn.onclick = (e) => { e.stopPropagation(); this._showSettings(btn); };
  }

  _showSettings(anchor) {
    document.querySelectorAll('.term-settings-popover').forEach(p => p.remove());

    const pop = document.createElement('div'); pop.className = 'term-settings-popover';
    // MUST be positioned — without position:fixed the top/right below are inert
    // (static flow dumps the popover at the bottom of <body>, off-screen).
    pop.style.position = 'fixed';
    pop.style.zIndex = '99999';
    pop.dataset.popover = '1';
    const rect = anchor.getBoundingClientRect();
    pop.style.top = ((rect.bottom + 4) / uiScale()) + 'px'; pop.style.right = ((window.innerWidth - rect.right) / uiScale()) + 'px';

    const opt = (v, l) => { const o = document.createElement('option'); o.value = v; o.textContent = l; return o; };

    // Theme selector (already has Global default)
    const themeLabel = document.createElement('label'); themeLabel.textContent = 'Theme';
    const themeSel = document.createElement('select');
    themeSel.appendChild(opt('', 'Default'));
    for (const name of Object.keys(THEMES)) { themeSel.appendChild(opt(name, themeWord(name, t))); }
    themeSel.value = this.overrides.theme || '';
    themeSel.onchange = () => { this.applyOverride('theme', themeSel.value || null); };

    // Font size with Default checkbox
    const sizeLabel = document.createElement('label'); sizeLabel.textContent = 'Font Size';
    const sizeRow = document.createElement('div'); sizeRow.className = 'popover-row';
    const sizeInput = document.createElement('input'); sizeInput.type = 'number'; sizeInput.min = 8; sizeInput.max = 28;
    const sizeDefault = document.createElement('label'); sizeDefault.className = 'settings-default-check';
    const sizeCheck = document.createElement('input'); sizeCheck.type = 'checkbox';
    sizeCheck.checked = !this.overrides.fontSize;
    sizeDefault.append(sizeCheck, document.createTextNode('Default'));

    sizeInput.value = this.overrides.fontSize || this._getGlobalFontSize();
    sizeInput.disabled = sizeCheck.checked;

    sizeCheck.onchange = () => {
      sizeInput.disabled = sizeCheck.checked;
      if (sizeCheck.checked) {
        this.applyOverride('fontSize', null);
        sizeInput.value = this._getGlobalFontSize();
      } else {
        this.applyOverride('fontSize', parseInt(sizeInput.value) || 14);
      }
    };
    sizeInput.onchange = personChange(sizeInput, () => {   // B-b589: a fill's number is never applied
      if (!sizeCheck.checked) this.applyOverride('fontSize', parseInt(sizeInput.value) || null);
    });
    sizeRow.append(sizeInput, sizeDefault);

    // Font family with Default option
    const fontLabel = document.createElement('label'); fontLabel.textContent = 'Font';
    const fontSel = document.createElement('select');
    fontSel.appendChild(opt('', 'Default'));
    for (const f of getAvailableFonts()) {
      const o = opt(f.value === '_sep' ? '' : f.value, f.label);
      if (f.disabled) { o.disabled = true; o.style.fontSize = '9px'; o.style.color = 'var(--text-dim)'; }
      fontSel.appendChild(o);
    }
    fontSel.value = this.overrides.fontFamily || '';
    fontSel.onchange = () => { this.applyOverride('fontFamily', fontSel.value || null); };

    pop.append(themeLabel, themeSel, sizeLabel, sizeRow, fontLabel, fontSel);
    document.body.appendChild(pop);

    attachPopoverClose(pop, anchor);
  }

  applyOverride(key, value) {
    this.overrides[key] = value;
    if (key === 'theme') {
      const t = value ? (THEMES[value]?.terminal || this.themeManager.getTerminalTheme()) : this.themeManager.getTerminalTheme();
      this.terminal.options.theme = t;
      this._syncContainerBg();
    } else if (key === 'fontSize') {
      this.terminal.options.fontSize = this._xtermPx(value || this._getGlobalFontSize());
      try { this.terminal.clearTextureAtlas(); } catch {}
      this.fit();
    } else if (key === 'fontFamily') {
      this.terminal.options.fontFamily = value || this._getGlobalFontFamily();
      try { this.terminal.clearTextureAtlas(); } catch {}
      this.fit();
    }
  }

  // Force a terminal redraw by briefly changing size (triggers SIGWINCH)
  forceRedraw() {
    try {
      const d = this.fitAddon.proposeDimensions();
      if (d?.cols > 1 && d?.rows > 0) {
        // Shrink by 1 col, then restore — two resizes = guaranteed SIGWINCH
        this.ws.send({ type: 'resize', sessionId: this.sessionId, cols: d.cols - 1, rows: d.rows });
        setTimeout(() => {
          this.ws.send({ type: 'resize', sessionId: this.sessionId, cols: d.cols, rows: d.rows });
          setTimeout(() => { if (this._pinned) this.terminal.scrollToBottom(); }, 300);
        }, 100);
      }
    } catch {}
  }

  // Rebuild the glyph atlas once the configured web font is actually loaded (see
  // the FOUT note at construction). No-ops gracefully where the Font Loading API
  // is absent. The family string may be a fallback list ("Fira Code", monospace)
  // — load() wants a single family, so try the first token.
  _refreshOnFontReady(family, size) {
    if (!family || typeof document === 'undefined' || !document.fonts?.check) return;
    const first = String(family).split(',')[0].trim().replace(/^["']|["']$/g, '');
    if (!first || first.toLowerCase() === 'monospace') return;
    const spec = `${size || 14}px "${first}"`;
    const repaint = () => {
      if (this._disposed || !this.terminal) return;
      try { this.terminal.clearTextureAtlas(); } catch {}
      this.fit();
    };
    // POLL for FontFace REGISTRATION (2.105.0, real report from a fresh
    // instance): on a COLD-CACHE first visit the Google Fonts CSS itself
    // hasn't loaded when the first terminal opens. In that window EVERY
    // fonts API lies: load(spec) resolves EMPTY immediately (no face to
    // load), fonts.ready resolves early ("no loads pending" ≠ "my font
    // arrived"), and check(spec) returns TRUE for an unregistered family
    // (no @font-face ⇒ "would render with a system fallback, nothing to
    // load" — verified live; it only returns false for a registered-but-
    // unloaded face). The one honest signal is REGISTRATION: the family
    // appears in document.fonts only once its CSS has landed. Poll for
    // that, then load(spec) for real, repaint when it delivers faces.
    // No face after 20s ⇒ it's a local/system font — the first paint was
    // already correct and no repaint is needed.
    const norm = (s) => String(s || '').replace(/^["']|["']$/g, '').toLowerCase();
    const findFace = () => {
      try { for (const f of document.fonts) { if (norm(f.family) === norm(first)) return f; } } catch {}
      return null;
    };
    const f0 = findFace();
    if (f0 && f0.status === 'loaded') return; // warm cache — first paint was right
    // Re-entry (font switch / list-upgrade): drop the previous watchers first.
    if (this._fontPollTimer) { clearInterval(this._fontPollTimer); this._fontPollTimer = null; }
    this._fontLoadingDoneCleanup?.();
    // EVENT-DRIVEN BACKSTOP (2.111.12, userW's onboarding report): on a slow
    // route to Google Fonts (cold cache + cross-border first visit) the CSS
    // lands AFTER the 20s poll cap below — registration is then never noticed
    // and the terminal stays wide-spaced FOREVER (fallback-measured cells,
    // web-font glyphs). document.fonts 'loadingdone' fires on every completed
    // font batch with NO time limit: heal whenever the font finally arrives.
    const onLoadingDone = () => {
      if (this._disposed || !this.terminal) { this._fontLoadingDoneCleanup?.(); return; }
      const f = findFace();
      if (f && f.status === 'loaded') {
        this._fontLoadingDoneCleanup?.();
        repaint(); setTimeout(repaint, 250);
      }
    };
    document.fonts.addEventListener('loadingdone', onLoadingDone);
    this._fontLoadingDoneCleanup = () => {
      document.fonts.removeEventListener('loadingdone', onLoadingDone);
      this._fontLoadingDoneCleanup = null;
    };
    let tries = 0;
    const timer = setInterval(() => {
      if (this._disposed || !this.terminal) { clearInterval(timer); return; }
      tries++;
      if (findFace()) {
        clearInterval(timer);
        try {
          document.fonts.load(spec).then((faces) => {
            if (faces.length) { repaint(); setTimeout(repaint, 250); } // settle pass
          }, () => {});
        } catch {}
        return;
      }
      if (tries >= 40) clearInterval(timer); // 20s cap: local/system font
    }, 500);
    this._fontPollTimer = timer;
  }

  fit() {
    if (this._fitTimer) clearTimeout(this._fitTimer);
    this._fitTimer = setTimeout(() => asOnShow(this.winInfo, () => {
      try {
        // Skip fit when container is hidden (e.g. minimized window) — fitting a 0-sized
        // container resizes the terminal to minimum (2×1) and corrupts _effectiveSize
        const container = this.terminal.element?.parentElement;
        if (!container || container.offsetWidth === 0 || container.offsetHeight === 0) return;

        const preserveScroll = this._settings?.get('terminal.preserveScrollOnFit');
        let bottomLine, wasAtBottom;
        if (preserveScroll) {
          const buf = this.terminal.buffer.active;
          bottomLine = buf.viewportY + this.terminal.rows;
          wasAtBottom = bottomLine >= buf.length;
        }

        this.fitAddon.fit();
        const d = this.fitAddon.proposeDimensions();
        if (d?.cols > 0 && d?.rows > 0) {
          this.ws.send({ type:'resize', sessionId:this.sessionId, cols:d.cols, rows:d.rows });
          if (this._effectiveSize) {
            const eCols = Math.min(d.cols, this._effectiveSize.cols);
            const eRows = Math.min(d.rows, this._effectiveSize.rows);
            if (eCols < d.cols || eRows < d.rows) {
              this.terminal.resize(eCols, eRows);
            }
          }
        }

        if (preserveScroll) {
          if (wasAtBottom) this.terminal.scrollToBottom();
          else this.terminal.scrollToLine(Math.max(0, bottomLine - this.terminal.rows));
        }
        requestAnimationFrame(() => this._updateCapIndicator());
      } catch {}
    }), 100);
  }

  // Multi-client size UI, its words through t(). Three states:
  // - CAPPED: a smaller client bounds the PTY below what this window fits →
  //   tmux-style hatched boundary + badge + "Use my size" takeover button.
  // - BLOCKED: a larger client took over (size-override) and the PTY exceeds
  //   this window → content hidden behind an overlay with "Resume here".
  // - OWNER: this client's override is active and fits exactly → subtle badge
  //   with a "Release" button back to the min-of-all-clients policy.
  _updateCapIndicator() {
    const container = this.terminal.element?.parentElement;
    if (!container) return;
    const removeCap = () => { if (this._capEls) { for (const el of this._capEls) el.remove(); this._capEls = null; } };
    const removeBlock = () => { if (this._blockEl) { this._blockEl.remove(); this._blockEl = null; } };
    let d = null;
    try { d = asOnShow(this.winInfo, () => this.fitAddon.proposeDimensions()); } catch {}
    const eff = this._effectiveSize;
    if (!eff || !d) { removeCap(); removeBlock(); return; }
    const override = !!this._effOverride;

    // ── BLOCKED: PTY larger than this window (only possible under override) ──
    if (override && (eff.cols > d.cols || eff.rows > d.rows)) {
      removeCap();
      if (!this._blockEl) {
        const ov = document.createElement('div');
        ov.className = 'term-blocked-overlay';
        const msg = document.createElement('div');
        msg.className = 'term-blocked-msg';
        const btn = document.createElement('button');
        btn.className = 'term-blocked-btn';
        btn.textContent = t('Resume here');
        btn.onclick = () => this.ws.send({ type: 'size-override', sessionId: this.sessionId });
        ov.append(msg, btn);
        container.appendChild(ov);
        this._blockEl = ov;
      }
      this._blockEl.querySelector('.term-blocked-msg').textContent =
        t('Taken over by a larger client ({cols}×{rows} — this window fits {w}×{h})', { cols: eff.cols, rows: eff.rows, w: d.cols, h: d.rows });
      return;
    }
    removeBlock();

    // ── CAPPED: PTY smaller than this window ──
    const capped = ((this._effectiveClients || 0) > 1 || override)
      && (eff.cols < d.cols || eff.rows < d.rows)
      && this.terminal.cols <= eff.cols && this.terminal.rows <= eff.rows;
    // ── OWNER: override active at exactly this window's size ──
    const owner = override && !capped;
    if (!capped && !owner) { removeCap(); return; }
    const screen = this.terminal.element?.querySelector('.xterm-screen');
    if (!screen) { removeCap(); return; }
    if (!this._capEls) {
      const mk = (cls) => { const el = document.createElement('div'); el.className = cls; container.appendChild(el); return el; };
      const badge = mk('term-cap-badge');
      badge.appendChild(document.createElement('span'));
      const btn = document.createElement('button');
      btn.className = 'term-cap-btn';
      badge.appendChild(btn);
      this._capEls = [mk('term-cap-strip'), mk('term-cap-strip'), badge];
    }
    const [right, bottom, badge] = this._capEls;
    const set = (el, l, t, w, h) => {
      const show = w > 5 && h > 5;
      el.style.display = show ? 'block' : 'none';
      if (show) { el.style.left = l + 'px'; el.style.top = t + 'px'; el.style.width = w + 'px'; el.style.height = h + 'px'; }
    };
    const label = badge.querySelector('span');
    const btn = badge.querySelector('.term-cap-btn');
    badge.style.display = 'flex';
    if (capped) {
      const cRect = container.getBoundingClientRect();
      const sRect = screen.getBoundingClientRect();
      set(right, sRect.right - cRect.left, sRect.top - cRect.top, cRect.right - sRect.right, sRect.height);
      set(bottom, sRect.left - cRect.left, sRect.bottom - cRect.top, cRect.width - (sRect.left - cRect.left), cRect.bottom - sRect.bottom);
      label.textContent = t('{cols}×{rows} — limited by a smaller client', { cols: eff.cols, rows: eff.rows });
      badge.title = t('Another attached client’s window fits only {cols}×{rows}; this window fits {w}×{h}. “Use my size” resizes the terminal to this window; the smaller client’s view is blocked, with “Resume here” on it.', { cols: eff.cols, rows: eff.rows, w: d.cols, h: d.rows });
      btn.textContent = t('Use my size');
      btn.onclick = () => this.ws.send({ type: 'size-override', sessionId: this.sessionId });
    } else {
      // owner: no strips (nothing is cut off here), just the release affordance
      right.style.display = 'none';
      bottom.style.display = 'none';
      label.textContent = t('Size override active ({cols}×{rows})', { cols: eff.cols, rows: eff.rows });
      badge.title = t('The terminal has this window’s size; the view of a smaller client is blocked. “Release” goes back to the size that every client can show.');
      btn.textContent = t('Release');
      btn.onclick = () => this.ws.send({ type: 'size-override', sessionId: this.sessionId, release: true });
    }
  }

  updateTheme(theme) {
    if (!this.overrides.theme) {
      this.terminal.options.theme = theme;
      this._syncContainerBg();
      // Re-check minimum contrast for new theme background
      const mcr = this._settings?.get('terminal.minimumContrastRatio') ?? 1;
      if (mcr <= 1) {
        const bg = theme.background || '#000000';
        const hex = bg.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16) / 255;
        const g = parseInt(hex.substring(2, 4), 16) / 255;
        const b = parseInt(hex.substring(4, 6), 16) / 255;
        const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        this.terminal.options.minimumContrastRatio = L > 0.4 ? 4.5 : 1;
      }
    }
  }

  // Keep the container painted in the active terminal background so the
  // whole-cell remainder around the grid is invisible (not window-chrome color)
  _syncContainerBg() {
    const bg = this.terminal.options.theme?.background;
    const container = this.terminal.element?.parentElement;
    if (bg && container) container.style.background = bg;
  }

  _setBell(on) {
    const titleSpan = this.winInfo.titleSpan;
    if (!titleSpan) return;
    const existing = titleSpan.querySelector('.bell-icon');
    if (on && !existing) {
      const bell = document.createElement('span');
      bell.className = 'bell-icon';
      bell.innerHTML = '<svg style="width:12px;height:12px;vertical-align:-1px" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M8 1.5a4.5 4.5 0 00-4.5 4.5c0 2.5-1.5 4-1.5 4h12s-1.5-1.5-1.5-4A4.5 4.5 0 008 1.5z"/><path d="M6.5 14a1.5 1.5 0 003 0"/></svg>';
      titleSpan.appendChild(bell);
    } else if (!on && existing) {
      existing.remove();
    }
  }

  /** THE waiting blink. IT HAS REASONS, and the set is the WINDOW's (lane needs-card-tail r12 — the r11 acceptance: only the
   *  chat view recorded one, so an ask answered elsewhere ended a terminal's «finished», and the CLI working again ended an
   *  unanswered ask's flash; user-todos-panel.js THE ANNOUNCE adds / drops 'ask'): idle adds 'turn'; working again drops
   *  'turn' — the blink goes only when no reason stands; `seen` (a press in the window, focus) acknowledges them all. */
  _setWaiting(on, { seen = false } = {}) {
    const el = this.winInfo.element, why = this.winInfo._waitWhy || (this.winInfo._waitWhy = new Set());
    if (!el.classList.contains('window-waiting')) why.clear(); // a reason outlives no blink (a tab switch cleared it)
    if (on) why.add('turn'); else if (seen) why.clear(); else why.delete('turn');
    el.classList.toggle('window-waiting', on || why.size > 0);
    if (this.winInfo._notifyChanged) this.winInfo._notifyChanged(); // update taskbar
  }

  /** what a person types, pastes or drops, to the program: nothing while the hub has not read this conversation (the line above the screen says so) */
  _type(data) { if (!this._unread) this.ws.send({ type: 'input', sessionId: this.sessionId, data }); }

  /** AN `error` FRAME THAT NAMES THIS CONVERSATION (row B-6cfa, 主开发 r18531). ONE of them is the end: a re-attach answered that nobody knows this conversation. It died
   *  WITH the server (pod recreation / hard restart killed dtach) — the window otherwise kept its frozen content and looked alive while the sidebar truthfully said 0
   *  running (real report: 左右不匹配): the same honest exited state as a live exit. Every other is the word on one act, or says that the hub has not read it yet: the
   *  window stays. Drawn as the end, each offered «Resume this session», a second program beside the one that runs */
  _onSessionError(msg) {
    if (isConversationGone(msg)) {
      this._notRead(null); this._writeHistory?.();
      this.terminal.write('\r\n\x1b[90m[Session ended while disconnected — resume it from the sidebar]\x1b[0m\r\n');
      this.winInfo.exited = true; if (this.winInfo._notifyChanged) this.winInfo._notifyChanged();
      this._showExitedOverlay(); return;
    }
    if (msg.code === 'session-meta-unread') { this._notRead(msg.why || 'record'); return; }
    const words = msg.i18n && msg.i18n.key ? t(msg.i18n.key, msg.i18n.params) : String(msg.message || msg.error || msg.code || ''), said = this._errorsSaid || (this._errorsSaid = new Map()), at = performance.now();
    if (!words || at - (said.get(words) ?? -ERROR_AGAIN_MS) < ERROR_AGAIN_MS) return;   // (a window that is drawn larger sends its size many times)
    if (said.size > 20) said.clear(); said.set(words, at); showToast(`${this.winInfo.name || this.winInfo.title || t('Terminal')}: ${words}`, { type: 'error' });
  }

  /** row B-6cfa: THE HUB HAS NOT READ THIS CONVERSATION YET (`why`: 'files' = they are being read · else its record could not be read), null = it has, or it is over. The
   *  window stays and says so above the screen, hands on nothing that is typed, and asks for it again by itself */
  _notRead(why) {
    const was = this._unread; was?.off(); if (!why) { if (was) { this._unread = null; was.el.remove(); } return; }
    if (!was) {
      const el = document.createElement('div'), box = this.winInfo.content; el.className = 'term-standing-bar'; el.dataset.standing = 'unread'; el.setAttribute('role', 'status'); box.insertBefore(el, box.firstChild);
      this._unread = { el, off: null };
    }
    this._unread.off = whenRead(this.ws, this.sessionId, () => { this.ws.send({ type: 'attach', sessionId: this.sessionId, ...itselfWord(asksByItself(this.winInfo)) }); requestAnimationFrame(() => { try { this.fit(); } catch { } }); });   // …as a socket that came back asks (app.js); each such answer brings one more ask
    const words = why === 'files' ? t('VibeSpace has started again and is still reading this conversation. Its program keeps running. What you type here is not sent; the window goes on by itself once the conversation is read.')
      : t('VibeSpace has started again and could not read what it keeps of this conversation. Its program keeps running. What you type here is not sent; the window goes on by itself after the next start that can read it.');
    if (this._unread.el.textContent !== words) this._unread.el.textContent = words;
  }

  /** THE 'exited' FRAME (B-882d's wider gap, 主开发 r9208 (6)): the constructor's handler, moved here as it was so a suite drives it — the
   *  classifier's CLI line in red, the re-attach ladder's end, how a process that ended by itself ended (the screen's line and the overlay),
   *  «[Process exited]», the window marked exited, the overlay. */
  _onExited(msg) {
    this._writeHistory?.();
    if (msg.detail) this.terminal.write('\r\n\x1b[31m' + String(msg.detail).replace(/[\x00-\x1f\x7f]+/g, ' ') + '\x1b[0m');
    // r6587 (4): the re-attach ladder's end — the terminal is told the same words as the chat window, in the person's language
    if (msg.reason === 'process_gone') this.terminal.write('\r\n\x1b[33m' + t('Session ended — its process ended outside VibeSpace; it answered none of five reconnects.') + '\x1b[0m');
    // B-882d's wider gap: the frame's `ended` (a local process that ended BY ITSELF) — HOW and WHEN, the row's sentence, said in the screen and
    // on the overlay in place of the bare «the process exited»; a frame without it (an older hub) draws what it drew before. Its copy here
    // leaves the record's `detail` out: the classifier's CLI line is the red line above, written ONCE (主开发 r9208 (4))
    const endedWords = msg.ended && typeof msg.ended === 'object' ? byItselfSentence({ ...msg.ended, detail: null }) : '';
    if (endedWords) this.terminal.write('\r\n\x1b[33m' + endedWords.replace(/[\x00-\x1f\x7f]+/g, ' ') + '\x1b[0m');
    this.terminal.write('\r\n\x1b[90m[Process exited]\x1b[0m\r\n');
    // 主开发 r16484: why a paired machine's terminal is over (the frame's `over`), on the overlay alone: the screen has the machine's own line of it
    this._exitedWords = endedWords || heldOverText(msg.over);
    this.winInfo.exited = true; if (this.winInfo._notifyChanged) this.winInfo._notifyChanged();
    // A TUI that exits from its ALTERNATE screen clears it on the way
    // out — the window is then PURE BLACK with one dim line (real
    // report: claude hit a usage-limit error, exited, and the user saw
    // a dead black window with no way forward). Prominent overlay with
    // the way out, parity with chat's resume bar.
    this._showExitedOverlay();
  }

  /** Prominent end-of-session overlay (2.206.0): a TUI exiting from its
   *  alternate screen leaves the window PURE BLACK — the dim "[Process
   *  exited]" line was invisible in practice, and unlike chat there was no
   *  resume affordance (real report: claude hit a usage-limit error and the
   *  user was left with a dead black window). Resume wiring comes from
   *  session-lifecycle via onSessionExited (identity lives in the window's
   *  openSpec); without it (ephemeral shells) only the message shows. */
  _showExitedOverlay() {
    if (this._exitOverlayEl || !this.winInfo?.content) return;
    const ov = document.createElement('div');
    ov.className = 'term-exit-overlay';
    const box = document.createElement('div');
    box.className = 'term-exit-box';
    const msg = document.createElement('div');
    msg.className = 'term-exit-msg';
    msg.textContent = this._exitedWords || t('Session ended — the process exited.');   // B-882d's wider gap: how it ended by itself, when the frame said
    box.appendChild(msg);
    if (typeof this.onSessionExited === 'function') {
      const btn = document.createElement('button');
      btn.className = 'term-cap-btn term-exit-resume';
      btn.textContent = t('Resume this session');
      btn.onclick = () => this.onSessionExited('resume');
      box.appendChild(btn);
    }
    const dismiss = document.createElement('button');
    dismiss.className = 'term-cap-btn term-exit-dismiss';
    dismiss.textContent = t('Dismiss');
    dismiss.onclick = () => { ov.remove(); this._exitOverlayEl = null; };
    box.appendChild(dismiss);
    ov.appendChild(box);
    this.winInfo.content.appendChild(ov);
    this._exitOverlayEl = ov;
  }

  /** The Resume press is in flight (another machine is asked): its button waits, so a second press starts nothing more → the end of the wait, which answers
   *  whether the overlay still stands (dismissed meanwhile: `false`) */
  exitWaits() {
    const b = this._exitOverlayEl?.querySelector('.term-exit-resume');
    if (!b) return () => true;
    b.disabled = true;
    return () => { b.disabled = false; return b.isConnected; };
  }
  /** …and must ask first which login it runs on (row B-a69b): `bar` stands in place of the overlay's Resume button, the overlay raised again if it was
   *  dismissed meanwhile; `null` = nothing to ask any more, the button is back */
  exitAsks(bar) {
    this._exitOverlayEl?.remove(); this._exitOverlayEl = null; this._showExitedOverlay();
    if (bar) this._exitOverlayEl?.querySelector('.term-exit-resume')?.replaceWith(bar);
  }

  focus() { if (!keyboardOwned()) (this.cards?.face === 'cards' ? this.cards : this.terminal).focus(); this._setBell(false); this._setWaiting(false, { seen: true }); } // lane J r2: a driven live view owns the keyboard — never steal it into a shell
  /** what hides the window (src/lib/view-visibility.js), told by the window manager: its Cards face is followed only while it can be seen */
  setHidden(reason, on) { this.cards?.setHidden(reason, on); }
  /** a chat setting that changes how cards are folded (src/lib/app.js asks every session) */
  _updateRuns() { this.cards?.view?._updateRuns?.(); }
  /** THE HISTORY A NEW WINDOW WAS HANDED is written once the window has its size (`after`). What the program says until then comes from behind its end: it waits, and is written behind
   *  it. (It was written at once, and the newest lines stood above the oldest.) */
  replayHistory(buf, after = 300) {
    this._suppressWaiting = true;
    // _replaying: suppress xterm's auto-answers to query sequences stored in the buffer (they were answered live long ago — the re-answers
    // echo as ^[]11;rgb:… junk; see onData)
    this._replaying = true; this._history = buf; this._behind = '';
    this._historyTimer = setTimeout(() => this._writeHistory(), after);
  }

  /** …now: also before the window itself says that the conversation is over */
  _writeHistory() {
    if (typeof this._behind !== 'string') return;
    clearTimeout(this._historyTimer); const buf = this._history, behind = this._behind; this._history = this._behind = null;
    this.terminal.write(buf, () => { this._suppressWaiting = false; this._replaying = false; this.terminal.scrollToBottom(); this.fit(); });
    if (behind) this.terminal.write(behind, () => this.terminal.scrollToBottom());
  }

  dispose() {
    this.cards?.dispose(); clearTimeout(this._historyTimer);
    this._notRead(null);
    if (this._fitTimer) { clearTimeout(this._fitTimer); this._fitTimer = null; }
    if (this._fontPollTimer) { clearInterval(this._fontPollTimer); this._fontPollTimer = null; }
    this._fontLoadingDoneCleanup?.();
    if (this._pastePad) { try { this._pastePad.remove(); } catch {} this._pastePad = null; }
    if (this._dprCleanup) this._dprCleanup();
    if (this._webgl) { try { this._webgl.dispose(); } catch {} TerminalSession._webglCount = Math.max(0, (TerminalSession._webglCount || 1) - 1); this._webgl = null; }
    if (this._capEls) { for (const el of this._capEls) el.remove(); this._capEls = null; }
    if (this._blockEl) { this._blockEl.remove(); this._blockEl = null; }
    if (this._exitOverlayEl) { this._exitOverlayEl.remove(); this._exitOverlayEl = null; }
    this._ro.disconnect(); this.terminal.dispose(); this.ws.off(this.sessionId);
    if (this._pasteTarget) this._pasteTarget.remove();
  }
}

export { TerminalSession, getAvailableFonts };
