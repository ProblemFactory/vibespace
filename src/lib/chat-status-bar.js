import { billingPillForms, billingPillHtml } from './title-chips.js'; // lane phone-chip: the billing pill's forms (its «对话设置» row says the full one)
import { escHtml, showInputDialog, showConfirmDialog, uiScale, showToast, fetchJson, askInit, copyText, absUrl, onOutsidePress, followContent, heldWordsOf } from './utils.js';
import { renderArtifactList } from './artifact-card.js'; // lane artifacts-model: the Artifacts chip's list
import { settingsDoor } from './need-line.js'; // B-5279: the door to ONE setting (the usage-reads-off chip opens its row)
import { chipSettingOf } from './settings-schema.js'; // B-8a5c: the setting the context chip's panel has a door to
import { outboxChipFace } from './outbox-feed.js'; // lane outbox-session-chip: the Outbox chip's words (the PURE verdict's numbers)
import { apiFateLookup, onApiCards } from './channel-api-card-view.js'; // B-d3d3: a raw API row's words say its proposal's fate (and follow the records while the menu is open)
import { UI_ICONS } from './icons.js';
import { panelPlace } from './menu-place.js'; // PURE (lane ui-controls-and-bugs): a panel keeps its natural width and slides — the width sweep's rule 4
import { systemSelect } from './design-home.js'; // lane design-systems-home: the design chip's "Design system" select
import { pagesChipGroups, pageOfDesign } from './pages-chip-model.js'; // PURE (lane pages-chip-groups): the Pages chip's two groups
import { BACKEND_META, getBackendMeta, backendFeatureCaps, permissionRulesCaps, autoResumeCapsFor, effortDisplay, effortLabel, effortOptions, effortSeedLevels, hasEffortMenu, effortVerdictFor, noteModelCatalog, modelLabelFor, responseStyleLabel, responseStyleCaps, styleAppliesLive, initHealthLabel, uiRow, declaresModelFacts, billingRow, statusBarRow } from './agent-meta.js';
import { windowOf, unreportedRows } from '../status-bar-facts.js'; // PURE (lane agy-status-bar-facts): the facts row's window table + what it lacks
import { t, tc } from './i18n.js';
import { chipArgsSay } from './mode-args-said.js'; // row B-4492: the default extra args name a permission mode too
import { modelFace, effortFace, permissionModeFace } from './strip-faces.js'; // PURE (lane mask-value-shape): a value's FACE on the strip — the value stays the protocol's
import { stampAt as when, num } from './page-time.js'; // lane ui-language: the ONE formatter of a time / number a person reads
import { permissionModeWords, permissionModeDanger, permissionModeNote } from './permission-mode-labels.js';
import { modelLabelWords, menuGroups, rowsElsewhere } from './value-words.js'; // lane ui-language pick 2: the effort / model chips and the model menu in words // lane ui-language: the lock chip and its menu in words, never the protocol value
import { shortWorkflowName } from '../workflow-name.js';
import { ROW_OF, DOORS, ONE_ROW_PX, SHORT_FORM_PX } from './strip-table.js'; // PURE (lane mask-value-shape, the strip's step two): the ONE table the bar draws from
// THE PHONE (lane phone-chat-composer): its media list — a desk window's short composer is never the phone's
const PHONE_MQ = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(VC_PHONE_MEDIA) : null;
/** THE SHORT DESK WINDOW (lane desktop-small P2-4 — a Quad cell kept 62–144 px of messages): a desk window shorter than
 *  this starts its composer at one line. The NARROW one is the strip's arrangement now (src/lib/strip-table.js — lane
 *  mask-value-shape): the SAME two rows below ONE_ROW_PX, the short forms at SHORT_FORM_PX; nothing behind ⋯ / ﹀. */
export const SHORT_WINDOW_PX = 300;
import { whoFacts, onlyLine } from './who-asks-view.js';   // whose mode it is, over the list of them
import { modeFromWords } from './notice-words.js'; // PURE (B-b79a): from when on a picked mode holds, under the mode's menu
const NO_ROOM = /the disk of this machine is full/, NO_DISK = /disk refused the record of a start/;   // B-a89e: src/agentd/agentd.js's two words for a start that its disk did not take
const INPUT_SHUT = /no longer takes what is sent to it/, INPUT_LATE = /did not read in time what was sent to it/;   // B-4f35: src/agentd/attach-cli.js's lines for a program that lives and has closed its input, or was given more than its machine holds for it
import { waitingChip } from '../helper-ask.js'; // PURE (lane S1): the waiting chip names who waits
import { billingAuthKey, placementNote, fallbackStripOf, fallbackPressToasts, notMadeWords } from './pool-priority-model.js'; // PURE: THE ONE billing re-render key + the placement note (the title chip's twin)
import { chipText as channelChipText, rowName as channelRowName, rowWords as channelRowWords, glyphFor as channelGlyphFor } from '../channel-touch.js'; // PURE (§26, B-099e): the channels chip's words
import { costBasisOf, costChipWords, addedKindsChipWords } from './chat-bar-words.js'; // PURE (lane door-healthy-chat): the cost's words + the record-kinds chip
import { attachDictation, voiceField } from './voice-input.js'; // lane voice-everywhere: the microphone on every message box
import { enterSubmits } from './chat-enter-keys.js';
import { MENU_EMPTY, resolvePick, sourceOf, namedModel } from '../model-providers.js'; // PURE (q-053 §3, lane models-at-session): the badge's list is THIS conversation's provider's
import { openAccountModelsDialog } from './account-models.js';
import { reportLine, refreshLabel, signInLabel, refusalText, rowsSig, opensFor, heldChoice, wholeReport } from './cli-models-words.js'; // PURE (lane agy-models-report): a CLI that reports its own models — the menu's line, its door, the explicit row
import { agoText as agoWords } from './user-todos-row.js'; // the client's relative-time helper, in the device's words
import { VC_PHONE_MEDIA } from '../viewport-class.js'; // lane duo-build-1: the phone paths' ONE media list (compact ∪ regular)
import { columnShape } from './side-column.js'; // B-78db slice 1b: the bar in the system's side column — the conversation's search and menu come here
import { wordOf } from './conv-now.js'; // row B-5418: what it does now, by the one word of every place
import { contextOf } from '../lock-context.js'; // B-6c55: a pick's 1M ask (PURE)
import { refusedByName } from '../device-acts.js'; // PURE, row B-0577: a machine's «no» to an ask nobody pressed, by its name
import { chipWords as stoppedChipWords } from '../stopped-by.js'; // B-87fd (1), r5637 (2): the pool's own stop, in the card's words (PURE)

/** Alias-tolerant model identity ('fable' vs 'claude-fable-5', a [1m] suffix) — the mismatch and the refusal chip (B-c643) ask the same. */
const modelCore = (v) => String(v || '').replace(/\[1m\]$/, '').trim().replace(/^claude-/, '');
const sameModel = (x, y) => { const a = modelCore(x), b = modelCore(y); return !!a && !!b && (a === b || a.startsWith(b) || b.startsWith(a)); };

/** The channels chip's glyph by the PURE glyphFor's closed answer (literal names — test-architecture §58). */
const CHANNEL_GLYPH = { mail: UI_ICONS.mail, chat: UI_ICONS.chat, robot: UI_ICONS.robot };

/** Gap kept between a status-bar dropdown and the right edge of the chat view
 *  (layout px). The panel is positioned OUT of the ≤768px bar's horizontal
 *  scroller, so whatever lands past the edge is unreachable, not merely ugly. */
const DROPDOWN_EDGE_PAD = 8;
/** The auto-continue words' old last sentence — «Click to cancel.» and its zh / ja forms (the dictionaries' own; test-control-says-why
 *  ⑤ reads every such key's rows against it): a press OPENS the chip's panel now and cancelling is the panel's row, so neither
 *  the tooltip nor the panel's line says it (lane ui-controls-and-bugs, the acceptance reader). */
export const CANCEL_TAIL = /\s*(?:Click to cancel\.|点击取消。|クリックで(?:取消|キャンセル|取り消し)。)\s*$/;
/** P2-17 PURE: how tall a status-bar panel may grow (LAYOUT px) — it opens UPWARD from its chip (bottom edge 4 px above
 *  the chip's top), so its room is the chip's top less the highest edge it must stay under: its container's top (a chat
 *  window clips what rises past it), the phone's top bar, the viewport — less the edge pad. Viewport px in, ÷ `scale`;
 *  never under `min` (a chip at a tiny window's top still opens a panel that scrolls). */
export function dropdownRoom({ anchorTop, containerTop = 0, barBottom = 0, scale = 1, pad = DROPDOWN_EDGE_PAD, min = 120 } = {}) {
  const ceiling = Math.max(0, Number(containerTop) || 0, Number(barBottom) || 0);
  const room = ((Number(anchorTop) || 0) - 4 - ceiling) / (scale || 1) - pad;
  return Math.max(min, Math.floor(room));
}

/** Width INTENT of the three panels that are more than a list of rows (layout
 *  px). They are arguments to showDropdown — never inline styles written after
 *  it returns, which is what defeated the clamp for two releases: showDropdown
 *  owns width AND placement, so the two are decided from the same numbers. */
const DESIGN_PANEL_W = { minWidth: 300, maxWidth: 440 };
const GOAL_PANEL_W = { minWidth: 240, maxWidth: 400 };
const GOAL_SET_PANEL_W = { minWidth: 280, maxWidth: 420 };

/** A STALLED Workflow run (src/workflow-disk.js) stays tracked and is re-asked on
 *  the View Workflow window's slow cadence (lane Q verify, 2026-09-26) — the
 *  card follows the run back to Running within one period of its next write. */
const WF_STALLED_POLL_MS = 15000;

/**
 * ChatStatusBar — status bar for chat mode sessions.
 * Shows model, permission mode, background tasks, context usage, cache ratio, cost.
 */
/** is a press at `t` the chip's own (its icon and its words too)? Not one on a door of its own that is drawn inside it: the thinking level in the model's chip opens its own menu */
export function ownPress(anchor, t) {
  const door = t?.closest?.('[data-door-part]');
  return t === anchor || (!!anchor.contains?.(t) && !(door && door !== anchor && anchor.contains(door)));
}

export class ChatStatusBar {
  /**
   * @param {object} ws - WsManager instance
   * @param {string} sessionId - session identifier
   * @param {object} opts
   * @param {string} [opts.backend] - backend identifier
   * @param {function} opts.getToolMsg - (toolCallId) => msg, looks up tool message for popup details
   * @param {function} opts.openSubagentViewer - ({ parentToolUseId, description }) => void
   * @param {function} opts.openInTempEditor - (text) => void
   * @param {function} [opts.startReview] - ({ target, delivery }) => void
   */
  constructor(ws, sessionId, { backend = 'claude', allowReview = false, getToolMsg, openSubagentViewer, openInTempEditor, startReview, onConfigChange, onOpenWorkflow, getWorkflowIds, onWorkflowVerdict = null, onDesignRequest = null, onOpenDesign = null, onPublishDesign = null, onRestartSession = null, pickedByHand = null, onBrowserAction = null, onJumpToAsk = null, onChannelOpen = null, channelRowWords: rowStateWords = null, onOpenArtifact = null, app = null, onOpenArtifactsWindow = null, onOpenOutbox = null, outbox = true, asksItself = null, oweLook = null }) {
    this._ws = ws;
    // §26 (B-099e): the conversations THIS TURN read or drafted (PURE chipView over the witness's ring — the
    // view hands it over) and the one door that opens one; null = the turn touched nothing (no chip)
    this._channelTouch = null;
    this._artifacts = null; // lane artifacts-model: the conversation's deliverables (GET /api/artifacts — view(rows)); null = none yet
    this._onOpenArtifact = onOpenArtifact;
    this._asksItself = asksItself; this._oweLook = oweLook;   // row B-0577: whose the window is, and where an ask it owes its person waits (late-focus.js)
    this._app = app; this._onOpenArtifactsWindow = onOpenArtifactsWindow; // lane artifacts-list-scale: the list's ⋯ doors + the ⤢ window
    this._outbox = null; this._outboxKey = ''; this._onOpenOutbox = onOpenOutbox; // lane outbox-session-chip: the conversation's proposals (outboxChipFace) + the filtered Outbox door
    this._onChannelOpen = onChannelOpen;
    this._channelRowStateWords = rowStateWords; // lane outbox-chip-door: a row's proposals' state (the Outbox card's words)
    this._channelMenu = null;
    // lane S1: the waiting chip names WHO waits (the server's pending asks, oldest
    // first) and its click goes there — null = the view cannot jump (no chip click)
    this._pendingAsks = [];
    this._onJumpToAsk = onJumpToAsk;
    this._onDesignRequest = onDesignRequest; // 2.366.0 design chip (null = view-only window: no chip)
    // lane design-window: this session's designs in the popover — Open (the Design window) / Publish… (its dialog)
    this._onOpenDesign = onOpenDesign;
    this._onPublishDesign = onPublishDesign;
    // agent browser P2 (§3.8 layer ③): the Browser chip's pair — what the agent
    // LAST USED vs what is PINNED — with labels resolved by the view; null =
    // no browser key (no chip). `onBrowserAction(what, ev)` = nudge|live|pin.
    this._browserProfile = null;
    this._onBrowserAction = onBrowserAction;
    this._outputStyle = '';        // CLI output style (Concise/…) — what the LIVE session is running with
    // Does the RUNNING WRAPPER serve the live style verb? undefined = not told
    // yet (the 'created' payload cannot know), false = it refused / its sidecar
    // says no. Harness caps alone are not enough — see styleAppliesLive.
    this._responseStyleLive = undefined;
    this._autoResume = null;       // {enabled, explicit, globalDefault, armed, resetsAt} from the server
    // The harness's OWN turn state (§2.5/§3.5): 'idle'|'running'|
    // 'requires_action', or null = this session has never reported one (old
    // CLI / spawned without CLAUDE_CODE_EMIT_SESSION_STATE_EVENTS / a harness
    // whose caps row says it cannot). null is NOT 'idle' — an unreported state
    // must never be drawn as a claim.
    this._turnState = null;
    this._pages = []; // pages published from this session (server truth via /api/pages + page-published)
    this._designs = []; // this session's designs (lane design-window: GET /api/designs, refreshed on designs-updated)
    this._sessionId = sessionId;
    this._backend = backend;
    this._onConfigChange = onConfigChange || null;
    this._onRestartSession = onRestartSession || null;
    this._pickedByHand = pickedByHand || null;   // row B-4492: () → the permission mode saved as picked by hand, '' = none
    this._servedModel = null; // actual serving model (per-turn) — fallback detection
    this._refusalFallback = null; // B-c643: the last safety-classifier reroute {from, to, category} — the ⚠ chip names it while `to` serves
    this._poolFallback = null; this._fbBusy = false; // (B-d578 r3918) the conversation's fallback fact (the live payload) and its one press in flight
    this._allowReview = allowReview;
    // (lane mask-value-shape) a conversation of its own HAS an Outbox: «Outbox · 0» from the first render; a subagent's viewer
    // (outbox: false) drafts under its parent's id and wears none (chat-view _wireOutboxChip)
    this._hasOutbox = outbox !== false;
    this._reviewEnabled = !allowReview;
    this._getToolMsg = getToolMsg;
    this._openSubagentViewer = openSubagentViewer;
    this._openInTempEditor = openInTempEditor;
    this._startReview = startReview || (() => {});
    this._onOpenWorkflow = onOpenWorkflow || null;
    this._getWorkflowIds = getWorkflowIds || (() => ({}));
    // the server's verdict on a tracked run → the view, so the Workflow CARD's
    // chip says what the window says (a stalled run is never "running")
    this._onWorkflowVerdict = onWorkflowVerdict;

    // Status state
    this._statusModel = '';
    // ONE BAR (lane fable-52-cli-321 round 13): the newest numbers a live session's facts carried — a stale frame changes no model field —
    // this bar's last pick (the API's refusal of it is said once, round 15: nothing is undone) and its press's hold
    this._askSeq = 0; this._servedSeq = 0;
    this._lastPick = null; this._pressAt = null;
    this._echoSeq = null;   // the live-echo count this bar has seen (null until its first facts — round 14)
    this._statusLastInputTokens = 0;
    this._statusLastCacheRead = 0;
    this._statusTurnMs = 0;       // lane agy-status-bar-facts: the last turn's own time (a harness whose row declares `duration`)
    this._statusTurnUsage = null; // …and its spend {input, output, thinking, cacheRead, total, calls} (agy's `usage` record)
    this._statusUnattributed = null; // W2: the spend of a result that closed no turn (agy) — in the total, given to no turn: SAID beside the last turn's figure
    this._statusCost = 0;
    this._statusContextWindow = 0;
    this._statusPermMode = '';
    this._pressBy = 'w' + Math.random().toString(36).slice(2, 12);   // names THIS window's mode presses: the hub says it back with a refusal or a loss, and that window alone says it to the person
    this._statusEffort = '';      // applies from the NEXT turn (what the chip shows)
    this._statusEffortLive = '';  // what the running / last turn actually ran at
    // seeded per backend (BACKEND_META.permissionModes) so an early click never
    // offers claude modes on a codex chat; the live list overrides on status
    this._permissionModes = BACKEND_META[backend]?.permissionModes ? [...BACKEND_META[backend].permissionModes] : null;
    this._activeTasks = null;
    // §2.6 round 4 — null = never told (no chip), [] = told and nothing broken
    this._initHealth = null;
    this._initHealthKey = undefined;
    this._goal = null;
    this._goalElapsed = 0;
    this._goalStatus = null;
    this.modeFrom = null;   // B-b79a: from when on a mode picked holds, by the running wrapper's own word (chat-view); null: it said none

    // Container reference (set via popupContainer setter for dropdown positioning)
    this._popupContainer = null;

    // Build DOM
    this._element = document.createElement('div');
    this._element.className = 'chat-status-bar';
    // KEYED CHIP ELEMENTS (design-accessibility-tree §3 row 8 (b)): one element
    // per chip KEY, created the first time the key renders and patched in place
    // on every render after — see _reconcile. The whole-bar innerHTML rebuild
    // this replaced re-created every chip's subtree on every context% / cost /
    // turn-state tick: an accessibility subtree remove+insert per window per
    // update (the "stale" 20 % of the owner's 50,150 nodes).
    this._chipEls = new Map();

    // Click handlers
    this._element.addEventListener('click', (e) => {
      this._onClick(e);
    });
    PHONE_MQ?.addEventListener?.('change', () => this.render());
    // the bar AND its window (a narrow / short desk window — lane desktop-small P2-4): the window is watched once it exists
    if (typeof ResizeObserver !== 'undefined') { this._sizeRO = new ResizeObserver(() => this._onSize()); this._sizeRO.observe(this._element); }
  }

  /** THE LAYOUT VERDICT — ONE place, read by render (the «后台» face), _arranged and _onSize: ONE row when the chat WINDOW is
   *  ONE_ROW_PX wide or more (the page's widths are window widths — the cure of 644a67ec2: the bar's own width is a few px
   *  narrower), else the two rows; the short forms at SHORT_FORM_PX or narrower; a desk window under SHORT_WINDOW_PX high is ONE
   *  row in its short forms (the strip yields to the messages). Outside a window (a test page, a detached
   *  bar) the bar's own width stands for it; an unmeasured bar is one row and decides nothing — its first size re-draws it. */
  _layout() {
    const bar = this._element;
    const win = typeof bar.closest === 'function' ? bar.closest('.window') : null;
    const w = (win ? win.offsetWidth : 0) || bar.clientWidth || 0;
    // THE STRIP YIELDS IN A SMALL WINDOW (主开发's ruling 2026-11-20 22:33Z: a chat window under SHORT_WINDOW_PX high keeps 45 %
    // of itself for messages): there the strip is ONE row in its short forms — every mark still on it, each cut inside itself
    const low = !!win && !PHONE_MQ?.matches && win.offsetHeight > 0 && win.offsetHeight < SHORT_WINDOW_PX;
    const one = !(w > 0) || w >= ONE_ROW_PX || low, short = w > 0 && (w <= SHORT_FORM_PX || (low && w < ONE_ROW_PX));
    return { w, one, short, low, key: `${one ? 1 : 2}${short ? 's' : ''}` };
  }
  /** A size change of the bar or its window: re-drawn when the arrangement's layout flips (one row ↔ the two rows, the
   *  short forms — strip-table.js); a desk window under SHORT_WINDOW_PX marks its view `chat-short` (the composer starts at
   *  one line — chat.css), so its messages keep ≥ 45 % of the window. */
  _onSize() {
    if (this._disposed || typeof this._element.closest !== 'function') return;
    const win = this._element.closest('.window');
    if (win && this._sizeRO && this._watchedWin !== win) { this._watchedWin = win; this._sizeRO.observe(win); }
    if (this._layout().key !== this._layoutKey) this.render(); else this._moreSoon();
    const view = this._element.closest('.chat-view');
    const short = !!win && !PHONE_MQ?.matches && win.offsetHeight > 0 && win.offsetHeight < SHORT_WINDOW_PX;
    if (view && view.classList.contains('chat-short') !== short) view.classList.toggle('chat-short', short);
  }

  /** The .chat-status-bar element */
  dispose() {
    this._disposed = true;
    if (this._sizeRO) { this._sizeRO.disconnect(); this._sizeRO = null; }
    if (this._wfTimer) { clearTimeout(this._wfTimer); this._wfTimer = null; }
    clearTimeout(this._remoteOld); this._remoteOld = null;
  }

  get element() { return this._element; }



  /** Available permission modes */
  get permissionModes() { return this._permissionModes; }


  /** Set the container for popup positioning (the .chat-view element) */
  set popupContainer(el) { this._popupContainer = el; }

  /** Remote transport state (2.125.0): the ssh pipe to the host-side keeper
      is reconnecting — the REMOTE session itself is fine, nothing is lost.
      Amber chip while reconnecting; cleared when the link stands again (its attach's own word, or the program's next byte), and by itself
      once the word is old (`left`, the hub's: src/server/input-road.js withAge): an older wrapper takes it back at that next byte alone. */
  setRemoteState(rs) {
    clearTimeout(this._remoteOld); this._remoteOld = null;
    if (rs && Number.isFinite(rs.left) && !this._disposed) this._remoteOld = setTimeout(() => this.setRemoteState(null), rs.left);
    const key = rs && rs.state === 'reconnecting' ? `r${rs.attempts || 0}` : (rs && rs.state === 'unprotected' ? 'u' : rs && rs.state === 'agent-held' ? 'h' : '');
    if (key === (this._remoteKey || '')) return;
    this._remoteKey = key;
    this._remoteState = key ? rs : null;
    this.render();
  }

  /** The Browser chip's facts (§3.8 ③): `{key, active, pinned, activeLabel,
   *  pinnedLabel}` or null. Drawn only when the session has a browser key AND
   *  something to say (a pin, or a use); amber when the two halves differ. */
  setBrowserProfile(v) { this._browserProfile = v && v.key && v.fact && v.words ? v : null; this.render(); } // lane S2: {key, fact, words} — THE browser fact and its words
  /** §26 (B-099e): the turn's touched conversations `{rows, latest}` (PURE chipView) or null. */
  /** WHOSE ROW THIS IS, in the window of a team: its name stands in front. Without it «Opus · every step is asked · context 32 %» below the one box was taken for the whole team's (three readers). What is 0 is not drawn there; in a chat's own window it stays, always at its place */
  setWhose(name) { const is = String(name || ''); if ((this._whose || '') === is) return; this._whose = is; if (is) this._element.dataset.whose = is; else delete this._element.dataset.whose; this.render(); }

  setArtifacts(v) {
    this._artifacts = v && v.ok && ((v.count || 0) + (v.codeCount || 0)) > 0 ? v : null;
    this._app?._mobileNav?.bar?.update?.(); // the regular class's trailing bar wears the count (lane duo-build-1)
    this.render();
    this._refillDesignList(); // lane pages-chip-groups: the presented pages ride this feed — an open Pages popover follows
    const open = this._artifacts && (this._popupContainer || this._element?.parentElement)?.querySelector?.('.chat-artifacts-panel'); // lane artifacts-list-scale: an open list follows, patched in place
    if (open && open._afList) open._afList.update(this._artifacts);
  }
  /** lane outbox-session-chip: the conversation's Outbox — the PURE verdict `outboxChipOf` (src/outbox-chip.js) over the client's
   *  Outbox rows (outbox-feed `conversationOutbox`); no proposal drafted here ⇒ no chip. Repaints only when its words change. */
  /** lane outbox-chip-door: a row's state words, patched in place — the feed's change reaches an open menu too. */
  _paintChannelRowStates() {
    const menu = this._channelMenu;
    if (!menu || !menu.isConnected) { this._channelMenu = null; if (this._apiMenuOff) { this._apiMenuOff(); this._apiMenuOff = null; } return; }
    const apiFateOf = apiFateLookup();   // B-d3d3: an API row's fate moves with the records (a decision writes no touch)
    for (const it of menu.querySelectorAll('.chat-status-channel-row')) {
      const r = it._row, said = it.querySelector('.chat-status-channel-words');
      if (said && r && r.ops && r.ops.api && r.proposalId) { const text = channelRowWords(r, t, { apiFateOf }); if (said.textContent !== text) said.textContent = text; }
      const box = it.querySelector('.chat-status-channel-states');
      const words = (this._channelRowStateWords && this._channelRowStateWords(it._row)) || [];
      const key = JSON.stringify(words);
      if (box.dataset.said === key) continue;
      box.dataset.said = key;
      box.replaceChildren(...words.map((w) => { const s = document.createElement('span'); s.className = w.cls; s.textContent = w.text; return s; }));
    }
  }
  /** B-d3d3 (the readers' should, 00:05Z): the open Channels menu follows the API records THEMSELVES — a decision's outbox
   *  push can land before the records' read, and the menu said «awaiting you» until reopened; let go once the menu is gone. */
  _followApiRecords() {
    if (!this._apiMenuOff) this._apiMenuOff = onApiCards(this._app || null, () => this._paintChannelRowStates());
  }
  setOutbox(v) {
    this._paintChannelRowStates();
    const face = outboxChipFace(v);
    const key = face ? JSON.stringify([face.text, face.waiting, face.cls, face.tip]) : '';
    if (key === this._outboxKey) return;
    this._outboxKey = key;
    this._outbox = face;
    this.render();
  }
  setChannelTouches(v) { this._channelTouch = v && v.latest && Array.isArray(v.rows) && v.rows.length ? v : null; this.render(); }
  /** Billing identity chip (mobile — windows have no title bar there, so the
      title-bar badge's click-to-switch has no home; this is its stand-in). */
  setBilling(auth, onSwitch) {
    if (onSwitch) this._onBillingSwitch = onSwitch;
    // THE ONE key (PURE, shared with the title-bar chip, lane billing-chip 2026-09-30): the old
    // `${source}:${name}` named the POOL only, so a per-session switch / pin / gather changed the
    // member this chip prints ("⣿ pool → member") and the chip never repainted on the phone
    const key = billingAuthKey(auth, t);
    if (key === this._billingKey) return;
    this._billingKey = key;
    this._billing = auth;
    this.render();
  }

  // ── Public API ──

  applyStatus(status) {
    if (!status) return;
    // ONE BAR, MASTER'S FIELDS (lane fable-52-cli-321 round 13): a status names the model as master's did; a LIVE session's numbered facts (a
    // status that DECLARES them — its harness's capability row) WRITE the same fields master's code reads: the model it wants (the ask, else
    // the CLI's own, else the record's last — model-ask decides), the served model only when the server numbered it AFTER the ask (the one
    // judgement the facts own: master's mismatch over these fields says «fallback» only then). A status older than the newest numbers
    // seen — older in EITHER number; a transcript's carries none — changes no model field, WHOLE (round 14): nothing is translated at an
    // end, a wall, a reconnect or a start. THE LOCK ROAD IS MASTER'S (round 14): the lock comes on master's roads only (the attach status,
    // the model-lock op — master's lines below), and WHILE A LOCK STANDS the chip reads the last served model as master's F1 does.
    const declared = status.modelFacts === true;
    const askN = declared ? Number(status.askSeq) || 0 : 0, servedN = declared ? Number(status.servedSeq) || 0 : 0;
    let fresh = askN >= this._askSeq && servedN >= this._servedSeq;
    // a FRAME the server sent before it took this bar's press (in flight during it) never overwrites the press: the hold ends only on a
    // newer ASK number (the hub took a press) or the press's own answer (rounds 14–15); an ATTACH status — it always carries the lock's
    // lines (`modelLocked`), a facts frame never does — is a new attach, never in flight: it applies and ends the hold
    const attach = 'modelLocked' in status;
    if (declared && fresh && this._pressAt) { if (attach || askN > this._pressAt.ask) this._pressAt = null; else fresh = false; }
    const lockedNow = status.modelLocked != null ? !!status.modelLocked : !!this._modelLocked;
    if (declared && fresh && status.askRefused && this._lastPick === status.askRefused) {
      // the API refused the model this bar picked (its 404 naming it): A REFUSAL CHANGES NOTHING A PERSON SET (round 15) — the chip, the
      // saved config and the lock are master's after it (the refused ask stands, amber as master draws it); the pressing page says it once
      const pk = this._lastPick; this._lastPick = null;
      showToast(lockedNow ? t('The API refused {model} — the lock still asks for it; unlock or pick another', { model: pk }) : t('The API refused {model} — pick another model', { model: pk }), { type: 'error' });
    }
    if (fresh) {
      this._askSeq = askN;
      // (WHILE A LOCK STANDS the chip's model is master's road — the pick, the live init, the live echo — and at an ATTACH the attach's own
      // model, else (it names none) the CLI's last report the hub saw live — rounds 14–15)
      if (declared) { const w = lockedNow ? (attach ? status.model || status.cliModel : status.model) : (status.want || status.model); if (w) this._statusModel = w; }
      else if (status.lastAsked || status.model) this._statusModel = status.lastAsked || status.model; // law B: a transcript names master's model — the newest turn's ASKED model where its record states one (rounds 14–15) — and judges nothing
    }
    if (declared && fresh) {
      // UNLOCKED: the served model numbered after the ask (the order judgement). WHILE A LOCK STANDS: master's F1 over the served model
      // master's page knows — its own served-model op (setServedModel) — below
      this._servedSeq = servedN;
      this._judgedServed = status.served || null;
      // the press is let go when THE PICK is served — the served model is the one the CLI reported for it (the want) — never by a record
      // of the turn in flight on the old model (round 16: a pick made mid-turn is still this page's to say when the API refuses it)
      const core = (m) => String(m || '').toLowerCase().replace(/\s*\[1m\]$/, '');
      if (status.served && this._lastPick && core(status.served) === core(status.want)) this._lastPick = null;
      // the CLI's LIVE echo, once (master's echo road — its setModel as the record arrived): WHILE A LOCK STANDS it moves the chip's model;
      // unlocked, the want already names it. The first facts this bar holds set the count: an echo older than the page moves nothing
      const echoN = Number(status.echoSeq) || 0;
      if (this._echoSeq != null && echoN > this._echoSeq && lockedNow && status.echoModel) this._statusModel = status.echoModel;
      this._echoSeq = Math.max(this._echoSeq || 0, echoN);
    }
    if (status.contextWindow) this._statusContextWindow = status.contextWindow;
    if (status.lastUsage) {
      const u = status.lastUsage;
      this._statusLastInputTokens = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
      this._statusLastCacheRead = u.cache_read_input_tokens || 0;
    }
    if (status.total_cost_usd) this._statusCost = status.total_cost_usd;
    if (status.permissionMode) {
      this._statusPermMode = status.permissionMode;
      this._permModePrev = undefined;   // the mode in force, as setPermMode's: a yes told while this page was away leaves no older mode to go back to
    }
    if (typeof status.permissionModeNamed === 'string') this._statusPermNamed = status.permissionModeNamed;
    // a told list REPLACES the seed only when it names a mode (lane agy-harness-fixes-2): `[]` is truthy, and a status whose
    // journal head the ring cut said `[]` — the chip then opened an empty menu; the harness's declared modes stay
    if (status.permissionModes?.length) this._permissionModes = status.permissionModes;
    // TWO effort facts (2.369.62): the chip shows what applies GOING FORWARD
    // (`effortNext` — which is also what the optimistic click below sets), the
    // tooltip names the running turn's own value when it differs. A store that
    // only knows one of them (claude: the last COMMANDED value) still sets both.
    if (status.effort) this._statusEffortLive = status.effort;
    if (status.effortNext !== undefined && status.effortNext !== null) this._statusEffort = status.effortNext || '';
    else if (status.effort) this._statusEffort = status.effort;
    if (status.modelLocked != null) this._modelLocked = !!status.modelLocked;
    // 'in' not truthy: the server always sends lockedModel (null after an
    // unlock) — a truthy guard left other clients showing the stale target
    if ('lockedModel' in status) this._lockedModel = status.lockedModel || null;
    this._syncServed();   // (the served model a live session's facts decide — at every render too: a press with no frame back, round 15)
    if (status.lockMoved) this._servedBeforeLock = true; // F1: the lock moved (chat-view's model-lock op) — the served fact standing now is older than it
    if (status.sandbox) this._statusSandbox = status.sandbox;
    if (status.totalUsage) this._statusTotalUsage = status.totalUsage;
    if (status.turnMs) this._statusTurnMs = status.turnMs;
    if (status.turnUsage) this._statusTurnUsage = status.turnUsage;
    if ('unattributed' in status) this._statusUnattributed = status.unattributed || null;
    this.render();
  }

  updateUsage(usageData) {
    const u = usageData;
    // BELT (2.369.97): a reading that counts nothing is not a reading — keep
    // the last real one rather than blanking the context% chip (the producers
    // already drop the CLI's `<synthetic>` rejection record; this guards any
    // other feed). Codex cumulative totals still apply below when present.
    const total = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
    if (!total && !u.totals) return;
    // a reading with totals but no last call (agy without its transcript) keeps the context it had — a sum is no context
    if (total) {
      this._statusLastInputTokens = total;
      this._statusLastCacheRead = u.cache_read_input_tokens || 0;
    }
    if (u.totals) this._statusTotalUsage = u.totals; // Codex / agy: the conversation's running total (the odometer)
    if (u.turnMs) this._statusTurnMs = u.turnMs;     // agy: the turn's own time
    if (u.turn) this._statusTurnUsage = u.turn;      // agy: the turn's own spend
    if ('unattributed' in u) this._statusUnattributed = u.unattributed || null;   // agy (W2): a result that closed no turn — said, never folded into a turn
    // Codex live sessions learn the window from token_count events — without
    // this a freshly-created session showed "123k/?" until the next re-attach
    // (2.368.15, owner: "context length为啥无法获取到").
    if (u.contextWindow) this._statusContextWindow = u.contextWindow;
    this.render();
  }

  /** LIVE effort update (2.369.62) — the normalizer's `meta/effort` op, fired
   *  by every carrier of the two facts (a turn's own turn_context, the
   *  wrapper's status record, codex's thread_settings_applied). Without this
   *  the chip only moved on the clicking client's optimistic write, and a
   *  `/effort` typed into the chat (or another attached client's pick) needed
   *  a re-attach to show. `live` null = this record says nothing about the
   *  running turn; leave what we knew. */
  setEffort(live, next) {
    if (live) this._statusEffortLive = String(live);
    if (next !== undefined) this._statusEffort = next ? String(next) : (live ? String(live) : '');
    this.render();
  }

  /** WHICH FACT the spawn's model/effort came from (B-6b6d) — server-stated at
   *  create/attach ({model, effort} of 'chosen'|'conversation'|'instance'|
   *  'harness'), never derived here. Carries-the-key guarded like every other
   *  live-meta setter: a payload that says nothing must not erase what we knew. */
  setSpawnOrigin(o) {
    if (!o || typeof o !== 'object') return;
    this._spawnOrigin = { model: o.model || null, effort: o.effort || null };
    this.render();
  }

  updateTask(taskInfo, toolCallId, content) {
    if (!this._activeTasks) this._activeTasks = new Map();
    if (taskInfo.status !== 'running') {
      // keep a short visible history (2.233.0, real report: 20 accumulated
      // rows with no way to tell what finished) — the popup shows a dim
      // "recently finished" tail with the outcome; the chip counts RUNNING
      const prev = this._activeTasks.get(toolCallId);
      if (prev) {
        if (!this._doneTasks) this._doneTasks = [];
        this._doneTasks.unshift({ ...prev, status: taskInfo.status, closedBy: taskInfo.closedBy || null, finishedAt: Date.now(), toolCallId });
        if (this._doneTasks.length > 12) this._doneTasks.length = 12;
      } else {
        // A LATER VERDICT on a row already in the tail (2026-09-21): the harness
        // drops a task from its level set ~2 records BEFORE the outcome record,
        // so the tail first holds the soft `finished` (closedBy level) and the
        // real completed/failed lands afterwards — patch the row in place.
        const row = this._doneTasks?.find((r) => r.toolCallId === toolCallId);
        if (row) { row.status = taskInfo.status; row.closedBy = taskInfo.closedBy || null; }
      }
      this._activeTasks.delete(toolCallId);
    } else {
      const block = content?.[0];
      const task = { ...taskInfo };
      if (block?.type === 'tool_call') {
        task.toolName = block.toolName;
        task.command = block.input?.command || '';
      }
      this._activeTasks.set(toolCallId, task);
      if (this._doneTasks) this._doneTasks = this._doneTasks.filter((r) => r.toolCallId !== toolCallId);   // it runs (again): no «recently finished» row says otherwise
    }
    this.render();
  }

  // ── Running dynamic-workflow chips (2.81.0, user request: 状态栏可快速查看
  // 正在执行的工作流). Tracked from Workflow tool results ("Run ID: wf_…");
  // a light poll against /api/workflow keeps agent counts fresh and drops the
  // chip the moment the run leaves 'running'. Click → the workflow detail
  // window (live view). Poll only runs while chips exist.
  trackWorkflow(runId, name, summary = null) {
    if (!runId) return;
    if (!this._workflows) this._workflows = new Map();
    if (this._workflows.has(runId)) return;
    this._workflows.set(runId, { runId, name: name || runId, summary: summary || null, agents: 0, done: 0, probed: false });
    this.render();
    this._pollWorkflows();
  }

  _pollWorkflows() {
    if (this._wfTimer || !this._workflows?.size) return;
    const tick = async () => {
      this._wfTimer = null;
      if (this._disposed || !this._workflows?.size) return;
      const ids = this._getWorkflowIds() || {};
      const now = Date.now();
      for (const [runId, wf] of [...this._workflows]) {
        // a STALLED run is re-asked on the window's slow cadence (15 s), not every tick
        if (wf.stalled && now - (wf.checkedAt || 0) < WF_STALLED_POLL_MS - 1000) continue; // (a timer's jitter never skips a whole period)
        if (wf.refused && now - (wf.checkedAt || 0) < WF_STALLED_POLL_MS - 1000) continue;   // …and so is one whose machine did not let the window look by itself (row B-0577)
        wf.checkedAt = now;
        const own = this._asksItself?.() !== false;   // row B-0577: its window's word
        try {
          const r = await fetch(`/api/workflow?runId=${encodeURIComponent(runId)}&claudeSessionId=${encodeURIComponent(ids.claudeId || '')}&cwd=${encodeURIComponent(ids.cwd || '')}${ids.host ? `&host=${encodeURIComponent(ids.host)}` : ''}`, askInit({ byItself: own }));
          if (r.status === 404) { this._workflows.delete(runId); continue; }
          const d = await r.json().catch(() => null);
          if (!r.ok) { wf.refused = refusedByName(d); if (wf.refused && own) this._oweLook?.(() => this._workflowsAgain()); continue; }   // no answer: the last numbers stand — and a look refused by itself is owed to the window's person
          wf.refused = false;
          // a STALLED run (src/workflow-disk.js: no result, no snapshot, nothing
          // written for 10 min) leaves the running chip, and its verdict goes to
          // the card; any other answer clears it
          if (d) { try { this._onWorkflowVerdict?.(runId, d.status === 'stalled' ? { status: 'stalled', stall: d.stall || null } : null); } catch { /* the view is going away */ } }
          // …but it STAYS TRACKED (lane Q verify, 2026-09-26): a stalled run can
          // write again (a quiet stretch ended, a resume under the same runId) —
          // dropped, its card kept "Stalled" while the window said Running. Only a
          // terminal answer or a 404 lets go of a run.
          if (d && d.status === 'stalled') { wf.stalled = true; continue; }
          if (!d || (d.status && d.status !== 'running')) { this._workflows.delete(runId); continue; }
          wf.stalled = false;
          wf.agents = d.agentCount || 0;
          wf.done = d.doneCount || 0;
          // the live skeleton says 'Workflow' when no persisted script names the
          // run (a scriptPath launch) — never let that placeholder overwrite the
          // name the launch ack carried (2.369.136)
          if (d.workflowName && d.workflowName !== 'Workflow') wf.name = d.workflowName;
          wf.probed = true;
        } catch { /* transient — keep the chip */ }
      }
      this.render();
      if (this._workflows.size && !this._wfTimer) this._wfTimer = setTimeout(tick, [...this._workflows.values()].some((w) => !w.stalled && !w.refused) ? 8000 : WF_STALLED_POLL_MS);
    };
    this._wfTimer = setTimeout(tick, 1200);
  }

  /** its person came to the window (row B-0577): the runs it could not look at are asked about at once */
  _workflowsAgain() {
    if (this._disposed) return;
    for (const wf of this._workflows?.values() || []) if (wf.refused) { wf.refused = false; wf.checkedAt = 0; }
    clearTimeout(this._wfTimer); this._wfTimer = null; this._pollWorkflows();
  }

  /** The tracked runs the ⛭ chip shows — a stalled run is tracked (re-asked)
   *  but never drawn as running (lane Q verify, 2026-09-26). */
  _runningWorkflows() { return [...(this._workflows?.values() || [])].filter((w) => !w.stalled); }

  setTasks(tasks) {
    const next = new Map();
    for (const [toolCallId, taskInfo] of Object.entries(tasks || {})) {
      if (taskInfo?.status !== 'running') continue;
      // a running WORKFLOW belongs to the ⛭ chip (the existing workflow display:
      // View Workflow window, phase progress), never to the task rows (2.369.147)
      const rid = [taskInfo.runId, taskInfo.id].map((v) => (v == null ? '' : String(v))).find((v) => /^wf_/.test(v)) || null; // only a REAL run id reaches the chip — a short harness id opened a window that said 'valid runId required'
      if (taskInfo.type === 'workflow' && rid) { this.trackWorkflow(rid, shortWorkflowName(taskInfo.summary || taskInfo.description), taskInfo.summary || taskInfo.description || null); continue; }
      next.set(toolCallId, { ...taskInfo });
    }
    this._activeTasks = next.size ? next : null;
    this.render();
  }

  /** The harness's LEVEL signal (claude `background_tasks_changed` = the FULL
   *  live set, design-unknown-records 2026-09-21): drives the chip's count and
   *  the popup's "reported by the harness" rows. It closes NOTHING here — the
   *  reconcile (a BACKGROUNDED task the set no longer names → the soft
   *  `finished`, closedBy level) has ONE owner, the normalizer, whose taskInfo
   *  edit reaches `updateTask` like every other outcome; a client-side twin
   *  closed FOREGROUND rows too (the set never names a plain Bash — r3 2026-09-21).
   *  null = the harness never published one (the chip then counts the
   *  card-derived set as before). */
  setBackgroundTasks(list) {
    if (!Array.isArray(list)) { this._bgTasks = null; this.render(); return; }
    const rows = [];
    for (const t of list) {
      if (!t || typeof t !== 'object' || t.id == null) continue;
      // a Workflow the harness names WITH a run id ⇒ the ⛭ chip (the existing display); one
      // without ⇒ a row that says so (2.369.147, owner: "接到已有的工作流展示方案")
      if (t.type === 'workflow' && t.runId && /^wf_/.test(String(t.runId))) { this.trackWorkflow(String(t.runId), shortWorkflowName(t.summary || t.description), t.summary || t.description || null); continue; }
      rows.push({ id: String(t.id), type: t.type || null, description: String(t.description || ''), runId: t.runId ? String(t.runId) : null });
    }
    this._bgTasks = rows;
    this.render();
  }

  /** A completed turn: `cost` is the conversation's figure folded on the server (src/cost-segments.js — the CLI reports a
   *  running total per process) and REPLACES the shown one, never adds (2.369.402: the sum read $63,854 for a few hundred). */
  turnCost(cost, modelUsage) {
    if (cost) { this._statusCost = cost; }
    if (modelUsage) {
      const info = Object.values(modelUsage)[0];
      if (info?.contextWindow) this._statusContextWindow = info.contextWindow;
      if (!this._statusModel) this._statusModel = Object.keys(modelUsage)[0] || '';
    }
    this.render();
  }

  setModel(model) {
    this._statusModel = model;
    this.render();
  }

  // Actual serving model from the latest assistant turn — when it diverges
  // from the commanded/reported one, the harness auto-fell-back (e.g. fable
  // overloaded → opus). Alias-tolerant compare ('fable' vs 'claude-fable-5').
  setServedModel(model) {
    this._masterServed = model;   // what master's page knows (its op) — a LOCKED chip's F1 reads it (round 14)
    if (this._judgedServed !== undefined && !this._modelLocked) return;   // unlocked under a live session's facts: the order-judged served model stands
    if (this._servedModel === model) return;
    this._servedModel = model;
    this._servedBeforeLock = false;
    this.render();
  }

  /** A press's id (round 13): it rides the set-model frame, and the server's answer names it. */
  _pressId() { return `mp-${(this._pressSeq = (this._pressSeq || 0) + 1)}-${Math.random().toString(36).slice(2, 8)}`; }
  /** THE SERVER'S ANSWER to this bar's set-model frame (`model-answer` {ok, facts}, or the door's refusal {ok:false}): its facts are
   *  facts, and it ends its press's hold; a refusal undoes nothing (round 15 — nothing was shown or saved: the door's rule is the bar's). */
  answerModel(a) {
    if (!a) return;
    if (this._pressAt && (a.answer == null || a.answer === this._pressAt.reqId)) this._pressAt = null;   // ITS answer ends the press's hold
    if (a.ok && a.facts) this.applyStatus(a.facts);
  }
  /** The served model the chip judges, where a live session's facts stand: UNLOCKED, the one numbered after the ask (the order judgement),
   *  or — a pick not answered yet — what master's page knows; WHILE A LOCK STANDS, master's F1 over master's served-model op (round 14).
   *  Derived at every render: a Lock or a pick with no frame back (an ended window) reads it at once (round 15). */
  _syncServed() {
    if (this._judgedServed === undefined) return;
    this._servedModel = this._modelLocked || this._pressAt ? (this._masterServed || null) : this._judgedServed;
  }
  /** The Lock row — by the harness's CAPABILITY row (it re-pins a lock), and wherever a lock stands so it can be lifted (round 11's one
   *  ruled difference from master: a harness that cannot keep a lock is never offered one). */
  _lockRowOffered() { return (!!uiRow(this._backend).modelLock && declaresModelFacts(this._backend)) || !!this._modelLocked; }

  /** THE LOCKED CHIP (lane fable-52-cli-321, F1). LOCKED with a known target ⇒ the served model is held against the LOCK
   *  TARGET (an alias lock family-wide, a full id exactly) — never against the model a DRAWN record set (an old init or /model
   *  echo met on a scroll up rewrote `_statusModel`, and the owner's 🔒 fable[1m] served by 5.2 read amber «claude-fable-5-2»).
   *  Every client holds the CURRENT target: the server tells each one live when the lock moves (stream-wall lockFrame → the
   *  `model-lock` op → applyStatus). A served model the target holds is never amber; one it does not hold is amber once it was
   *  served after the lock last moved — a served fact OLDER than that move (the lock re-targeted while it stood) is judged as
   *  before, against the model last reported, until the next served model. Unlocked, or a lock whose target an older meta never
   *  named ⇒ exactly as before. */
  _lockTarget() { return this._modelLocked && this._lockedModel ? this._lockedModel : null; }

  _modelMismatch() {
    const target = this._lockTarget();
    if (!target || this._servedBeforeLock) {
      if (!this._servedModel || !this._statusModel) return false;
      if (target && sameModel(this._servedModel, target)) return false;
      return !sameModel(this._servedModel, this._statusModel);
    }
    return !!this._servedModel && !sameModel(this._servedModel, target);
  }

  /** (B-d578 r3918) the conversation's OWN fallback fact (the live payload's poolFallback) — its words and its one press */
  setPoolFallback(f) {
    const next = f && (f.on || f.can) ? f : null;
    if (JSON.stringify(next) === JSON.stringify(this._poolFallback)) return;
    this._poolFallback = next; this.render();
  }
  /** the press: ONE request naming THIS conversation; held only while it is in flight; its reply in the pool row's own words */
  async _fbPress() {
    const fs = fallbackStripOf(this._poolFallback, t);
    if (!fs || !fs.request || this._fbBusy) return;
    this._fbBusy = true; this.render();
    let r = null;
    try { r = await fetchJson(fs.request.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fs.request.body) }); } finally { this._fbBusy = false; this.render(); }
    if (!r || r.error || r.ok === false) { showToast(t('Could not move it — {reason}', { reason: (r && (r.error || r.code)) || t('server unreachable') }), { type: 'error' }); return; }
    const none = notMadeWords(r, t); if (none) { showToast(none, { type: 'info', duration: 8000 }); return; }   // (主开发 r16849) what the conversation says at that instant, never «queued»
    const where = r.toLabel || r.to, said = fs.request.kind === 'to' || Number(r.already) > 0   // a «Move back» too, wherever it is on its way to (主开发 r16801)
      ? (Number(r.already) > 0   // (r4199 (4)) pressed after another page did: already on its way — never «could not move it»
        ? [{ text: where ? t('This conversation is already on its way to {provider}', { provider: where }) : t('This conversation is already on its way — it says in its own line where it went'), type: 'info' }]   // (r4204) the place the HUB answered, never the one this page assumed; none, where the hub cannot say it yet (B-b189)
        : [{ text: t('This conversation is queued to move to {provider} — it restarts there now if it is idle, or when its turn is over', { provider: fs.request.provider }), type: 'success' }])
      : fallbackPressToasts(r, t);
    for (const m of said) showToast(m.text, { type: m.type, duration: m.type === 'success' ? undefined : 8000 });
  }
  /** B-c643: a safety-classifier reroute (the `model-refusal-fallback` notice's
   *  side effect, live or rebuilt). While its `to` is the served model the ⚠
   *  chip says "refusal (category)" and its tooltip names the reroute — it used
   *  to blame capacity/overload, and only the one-time notice said why. */
  setRefusalFallback(f) {
    const next = f && f.to ? { from: f.from || null, to: f.to, category: f.category || null } : null;
    if (JSON.stringify(next) === JSON.stringify(this._refusalFallback)) return;
    this._refusalFallback = next;
    this.render();
  }

  setPermMode(mode) {
    this._statusPermMode = mode;
    // any authoritative set (ack, init sideEffect, attach) says the mode in
    // force: the badge has nothing to go back to — a stale prev otherwise
    // corrupted a later revert (review-confirmed multi-pick/multi-client
    // scenarios). Whose a later refusal is, the press's own name says (`_pressBy`)
    this._permModePrev = undefined;
    this.render();
  }

  /** The mode the agent program NAMED at its start (B-2063 A): the chip's word while no mode is picked here; a pick stands before it. */
  setPermModeNamed(mode) { this._statusPermNamed = mode || ''; this.render(); }

  /** This window went into a run that stood already, and nobody has read which mode it is in (B-a69b, 主开发 r16880). It stands beside the mode: a mode that is told or picked is
   *  drawn, and a pick the program refused leaves the chip at «Not known» again */
  setPermNotKnown(on) { this._statusPermNotKnown = on === true; this.render(); }

  /** Undo the optimistic dropdown pick after a refused set_permission_mode. */
  revertPermMode() {
    if (this._permModePrev !== undefined) {
      this._statusPermMode = this._permModePrev;
      this._permModePrev = undefined;
      this.render();
    }
  }

  setGoal(goal, elapsedMs) {
    if (goal) {
      this._goal = goal;
      if (elapsedMs) this._goalElapsed = elapsedMs;
    } else {
      this._goal = null;
      this._goalElapsed = 0;
      this._goalStatus = null;
    }
    this.render();
  }

  /** THE CHAT WAS CLEARED (row B-8656, chat-cleared.js): its goal, the context it filled and what it cost were the conversation's before. The model, the mode, the effort and the account are the running program's, and stay */
  cleared() {
    this._goal = null; this._goalElapsed = 0; this._goalStatus = null;
    this._statusLastInputTokens = 0; this._statusLastCacheRead = 0; this._statusCost = 0;
    this.render();
  }

  setGoalStatus(status) {
    this._goalStatus = status;
    this.render();
  }

  /** Pages published from this session (status-bar design chip + popover). */
  setPages(pages, { unread = null } = {}) { this._pages = Array.isArray(pages) ? pages.slice() : []; this._pagesUnread = unread || null; this.render(); this._refillDesignList(); }   // r3107: `unread` — the list is held, said in the chip
  /** This session's designs (lane design-window: GET /api/designs?sessionId, re-read on `designs-updated`) — the
   *  chip's count and the popover's list above the pages, both followed live. */
  setDesigns(designs) { this._designs = Array.isArray(designs) ? designs.filter((d) => d && typeof d.dir === 'string' && d.dir).slice(0, 200) : []; this.render(); this._refillDesignList(); }
  /** page-published broadcast: publish / republish / visibility change /
   *  removal (page.removed) — the chip AND an open popover list follow. */
  notePagePublished(page) {
    if (!page || !page.id) return;
    const i = this._pages.findIndex((p) => p.id === page.id);
    if (page.removed) { if (i >= 0) this._pages.splice(i, 1); }
    else if (i >= 0) this._pages[i] = page; else this._pages.push(page);
    this.render();
    this._refillDesignList();
  }
  /** lane pages-chip-groups: the chip's model — own pages, the pages shown here (the artifact feed's presented rows), designs. */
  _pagesChip() {
    const presented = ((this._artifacts && this._artifacts.items) || []).filter((b) => b && b.kind === 'page' && b.presented);
    return pagesChipGroups({ own: this._pages, presented, designs: this._designs, t });
  }
  _refillDesignList() {
    const list = this._designListEl;
    if (list && list.isConnected) {
      // lane pages-chip-groups: two groups, each under its head line (own, then shown here); KEYED — a row whose words did
      // not change keeps its element, a changed one is replaced in place, never a whole repaint while the popover is open
      const want = [];
      if (this._pagesUnread) want.push({ key: 'pages-unread', sig: this._pagesUnread, make: () => { const h = document.createElement('div'); h.className = 'empty-hint empty-hint-inline chat-pages-held'; h.textContent = this._pagesUnread; return h; } });   // r3107
      for (const g of this._pagesChip().groups) {
        if (!g.rows.length) continue;
        want.push({ key: 'head:' + g.key, sig: g.label, make: () => { const h = document.createElement('div'); h.className = 'chat-design-group-head'; h.textContent = g.label; return h; } });
        for (const r of g.rows) want.push({ key: r.key, sig: r.sig, make: () => (r.group === 'own' ? this._designPageRow(r.page) : this._shownPageRow(r)) });
      }
      const have = new Map();
      for (const el of [...(list.children || [])]) if (el._pcKey) have.set(el._pcKey, el); else el.remove();
      let at = list.firstChild || null;
      for (const w of want) {
        let el = have.get(w.key);
        if (el && el._pcSig !== w.sig) { if (el === at) at = at.nextSibling; el.remove(); el = null; }
        if (!el) { el = w.make(); el._pcKey = w.key; el._pcSig = w.sig; }
        have.delete(w.key);
        if (el !== at) list.insertBefore(el, at); else at = at.nextSibling;
      }
      for (const el of have.values()) el.remove();
      list.classList.toggle('hidden', !want.length);
    }
    const dl = this._designsEl;
    if (dl && dl.isConnected) {
      dl.replaceChildren();
      for (const d of this._designs.slice().sort((a, b) => (b.openedAt || b.createdAt || 0) - (a.openedAt || a.createdAt || 0))) dl.appendChild(this._designRow(d));
      dl.classList.toggle('hidden', !this._designs.length);
    }
  }

  /** What the live session was SPAWNED with (attach payload) + the pending-wait state. */
  setOutputStyle(v) { this._outputStyle = v || ''; this.render(); }

  /** SESSION HEALTH (§2.6, round 4) — the init frame's non-working MCP
      servers / config entries / plugins, given a home that survives the
      transcript scrolling away. Fed by BOTH paths so a window that opens
      later agrees with one that watched the session start: the live init
      record's side effect, and `chatStatus.initFrame` on attach/HTTP.
      Rows in, rows out — the CALLER runs initHealthIssues (the one
      classifier), this only displays. An EMPTY array is a real answer
      ("nothing is reported broken now") and clears the chip; the caller is
      responsible for never turning an ABSENT frame into one. */
  setInitHealth(issues) {
    const rows = Array.isArray(issues) ? issues : [];
    const key = rows.map((i) => `${i.kind}\u0000${i.name}\u0000${i.detail}`).join('\u0001');
    if (key === this._initHealthKey) return;
    this._initHealthKey = key;
    this._initHealth = rows;
    this.render();
    this._tellStartFacts();
  }

  /** The ONE spelling of a health row — shared with the init card. */
  _healthLabel(issue) { return initHealthLabel(issue); }
  /** THE HOMES OFF THE STRIP read these (lane mask-value-shape, page §4): Session Properties says them in words. */
  initHealthRows() { return (this._initHealth || []).map((i) => this._healthLabel(i)); }
  /** …in PLAIN words (page §1: «The GitHub tool isn't connected: it failed when this conversation started, so the agent can't
   *  use it.» — the tool's own name, never «MCP plugin:x:y»; the cure of 644a67ec2): {words, row} — the protocol row (verbatim,
   *  initHealthRows) one hover away. */
  initHealthWords() {
    const nameOf = (i) => { const n = String((i && i.name) || ''); const k = n.split(':').filter(Boolean); return k.length ? k[k.length - 1] : n; };
    const wordsOf = (i) => {
      const name = nameOf(i), d = String((i && i.detail) || '');
      if (i && i.kind === 'plugin') return t('The {name} plugin isn\u2019t working: it failed to load when this conversation started.', { name: name || '?' });
      if (i && i.kind === 'mcp-config') return name ? t('The {name} tool\u2019s settings could not be read, so the agent can\u2019t use it.', { name }) : t('A tool\u2019s settings could not be read, so the agent can\u2019t use it.');
      if (d === 'needs-auth') return t('The {name} tool needs you to sign in before the agent can use it.', { name: name || '?' });
      if (d === 'pending') return t('The {name} tool was still connecting when this conversation started.', { name: name || '?' });
      if (d === 'failed' || !d) return t('The {name} tool isn\u2019t connected: it failed when this conversation started, so the agent can\u2019t use it.', { name: name || '?' });
      // the status vocabulary is OPEN (initHealthIssues): a state this table does not know is said as its own word, never as «failed»
      return t('The {name} tool wasn\u2019t connected when this conversation started (its state: {status}), so the agent can\u2019t use it.', { name: name || '?', status: d });
    };
    return (this._initHealth || []).map((i) => ({ kind: i && i.kind, words: wordsOf(i), row: this._healthLabel(i) }));
  }
  addedKindsWords() { return addedKindsChipWords(this._addedKinds, t); }
  /** A start fact changed: an open Properties window of this conversation re-reads it. */
  _tellStartFacts() { if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') window.dispatchEvent(new CustomEvent('vs-start-facts', { detail: { sessionId: this._sessionId } })); }

  /** A pick that has not taken effect yet (spawn-only key): shown on the chip
   *  so the choice is VISIBLY saved — 2.368.0 dropped it silently and the
   *  inert chip was the only symptom the owner had. */
  setOutputStylePending(v) { this._outputStylePending = v === undefined ? undefined : (v || ''); this.render(); }
  /** The RUNNING wrapper's own advert (attach payload) or the server's refusal
   *  — the second half of "can this session be re-styled live". */
  setResponseStyleLive(v) { this._responseStyleLive = (v === undefined || v === null) ? undefined : !!v; this.render(); }
  setAutoResume(st) { this._autoResume = st || null; this.render(); }
  /** Background Work notifications HELD for THIS conversation (design §13
   *  5b ①): the composed sentence (jobs-layout heldText) or '' — the chip
   *  shows the head, the tooltip the whole reason; it clears on drain. */
  setJobsHeld(text) {
    const next = text ? String(text) : '';
    if (next === (this._jobsHeld || '')) return;
    this._jobsHeld = next;
    this.render();
  }
  /** The harness's authoritative turn state. `null`/undefined = not reported —
   *  keeps the chip off entirely rather than asserting 'idle'. */
  setTurnState(v) {
    const next = (v === 'idle' || v === 'running' || v === 'requires_action') ? v : null;
    if (next === this._turnState) return;
    this._turnState = next;
    this.render();
  }

  /** EVERY ask the user can answer in this conversation (lane S1) — the chip's words + its target. */
  /** lane door-healthy-chat: the kinds of record the agent's CLI added (the normalizer's `record-kinds`) — never cards in the
   *  chat; ONE quiet chip here. */
  setAddedKinds(kinds) {
    const list = Array.isArray(kinds) ? kinds.filter((k) => k && k.name) : [];
    const sig = list.map((k) => `${k.kind}:${k.name}:${k.cli || ''}`).join('|');
    if (sig === (this._addedKindsSig || '')) return;
    this._addedKindsSig = sig; this._addedKinds = list;
    this.render();
    this._tellStartFacts();
  }
  /** lane door-healthy-chat: whether this conversation's usage is billed (its `auth`, desktop and phone alike) — the cost chip's words. */
  setCostBasis(auth) {
    const basis = costBasisOf(auth);
    if (basis === (this._costBasis ?? null)) return;
    this._costBasis = basis;
    this.render();
  }

  /** `lead`: the name of its lead, where all that it waits for lies there (./lead-asks.js leadHas) · `moment`: with whom it lies is said in a moment (`undecided` there) */
  setPendingAsks(asks, lead = '', moment = false) {
    const next = Array.isArray(asks) ? asks : [];
    const sig = `${lead}|${moment}|${next.map((a) => `${a.kind}:${a.requestId}:${a.label || ''}`).join('|')}`;
    if (sig === this._pendingAsksSig) return;
    this._pendingAsksSig = sig;
    this._pendingAsks = next; this._leadHas = lead; this._asksMoment = moment;
    this.render();
  }

  setReviewEnabled(enabled) {
    if (this._lay && this._reviewEnabled === !!enabled) return;   // (drawn, and nothing new: it is asked at every message of a history, and the bar was drawn once for each, 主开发 r19458)
    this._reviewEnabled = !!enabled;
    this.render();
  }

  render() {
    this._syncServed();
    this._lay = this._layout();   // THE layout verdict, read ONCE per render (the «后台» face and _arranged read it — one window width read, not three)
    const fmtK = (n) => n >= 1000000 ? (n / 1000000).toFixed(1) + 'm' : n >= 1000 ? Math.round(n / 1000) + 'k' : String(n);
    // Semantic tier colors — theme vars (CSS vars work in inline styles), never
    // hardcoded hexes; "orange" is the midpoint between the red and yellow tiers.
    const tierRed = 'var(--red, #e55)';
    const tierYellow = 'var(--yellow, #e5c07b)';
    const tierOrange = `color-mix(in srgb, ${tierRed} 50%, ${tierYellow})`;
    const tierGreen = 'var(--green, #3fb950)';
    // The chip SET as descriptors, in bar order: `chip(key, cls, title, html,
    // {style, attrs})` — key = the chip's identity across renders (one element
    // per key, see _reconcile), cls/title/style/attrs = the <span>'s attributes
    // as RAW strings (set through setAttribute — no HTML escaping on the way),
    // html = the chip's inner markup (escHtml'd exactly as before, it still
    // reaches innerHTML). The descriptor list is what the old join(' ') was.
    const chips = [];
    const chip = (key, cls, title, html, extra) => chips.push({ key, cls, title, html, style: extra?.style || '', attrs: extra?.attrs || null });
    // a mark the table puts INSIDE a door (lane mask-value-shape, the strip's step two): its descriptor, kept for that door's panel
    const doorRows = [];
    const inDoor = (key, cls, title, html, extra) => doorRows.push({ key, cls, title, html, style: extra?.style || '', attrs: extra?.attrs || null, value: extra?.value ?? null, live: extra?.live !== false });

    // Chat search, phone face (design-mobile-gaps #4): a keyboard shortcut has
    // no touch equivalent; the chip is display:none above 768px.

    // Model + effort badges — separate clickable segments, both ALWAYS
    // rendered: when a value hasn't been reported/commanded we say so
    // explicitly ("?") instead of hiding or guessing.
    {
      const target = this._lockTarget(); // F1: a lock with a known target names the served model, else that target
      const want = target || this._statusModel;
      const known = !!this._statusModel; // the CLI's report — a lock target shown in its place is not one (the label, not the title)
      const mismatch = this._modelMismatch();
      const locked = !!this._modelLocked;
      const refusal = mismatch && this._refusalFallback && sameModel(this._refusalFallback.to, this._servedModel) ? this._refusalFallback : null; // B-c643
      const title = refusal
        ? t('Safety-classifier fallback: {from} flagged a message{category}, so {served} is answering instead of {model}. Your model setting is unchanged. Click to re-pick.', { from: refusal.from || '?', category: refusal.category ? ` (${refusal.category})` : '', served: this._servedModel, model: want })
        : mismatch
        ? t('Auto-fallback: the harness is serving {served} instead of {model} (capacity/overload). Click to re-pick.', { served: this._servedModel, model: want })
        : known
          ? t('Model (as last reported by the CLI) — click to change')
          : t('Model not reported by the CLI yet — click to set');
      const lockTip = locked ? ' \u00b7 ' + (declaresModelFacts(this._backend) ? t('LOCKED — retries {model} after any fallback', { model: this._lockedModel || this._statusModel || '?' }) : t('LOCKED by an earlier version — this harness never retries a model; unlock it from the model menu')) : '';   // a harness that never re-pins (round 11): its standing lock says what it is
      const why = refusal ? ` \u00b7 ${escHtml(t('refusal'))}${refusal.category ? ` (${escHtml(refusal.category)})` : ''}` : '';
      // ONE construction, two spellings: `f` words a model id BEFORE it is escaped — the face never runs over markup (the lock
      // icon, the refusal span), only over the id's own text (the cure's readers, 主开发 07:52Z)
      const labelOf = (f) => (locked
        ? UI_ICONS.lock + (mismatch ? `\u26a0 ${escHtml(f(this._servedModel))}${why}` : escHtml(f((target && (this._servedModel || target)) || this._statusModel || '?')))
        : (mismatch ? `\u26a0 ${escHtml(f(this._servedModel))}${why}` : (known ? escHtml(f(modelLabelFor(this._backend, this._statusModel) || this._statusModel)) : t('model: ?'))));
      const label = labelOf((x) => x), faced = labelOf((x) => (x == null ? x : modelFace(x)));
      const rawAttr = label.replace(/<[^>]*>/g, '').replace(/"/g, '&quot;');   // the raw spelling: one hover on the label away
      chip('model', `chat-status-model chat-status-clickable${known || target ? '' : ' chat-status-dim'}${mismatch ? ' chat-status-model-fallback' : ''}${locked ? ' chat-status-model-locked' : ''}`, title + lockTip, `<span class="chat-status-model-label" data-raw="${rawAttr}"${faced !== label ? ` title="${rawAttr}"` : ''}>${faced}</span>`);   // the FACE (page §4: «Fable 1M»), the raw label in data-raw, on the label's own hover and in the door's menu (the cure of 644a67ec2, MUST 4)   // the label its own part: the model door also holds the thinking level (lane mask-value-shape)
      // NO effort menu ⇒ NO effort chip (lane effort-menu-per-harness): a harness whose CLI takes no effort
      // (ui.effortLevels null — opencode) shows nothing, never a «?» that opens another harness's ladder.
      if (hasEffortMenu(this._backend)) {
        const eKnown = !!this._statusEffort;
        // The DELEGATION mode reads as a downgrade unless the tooltip names the
        // level the model really reasons at (2.369.62 — codex 'ultra' runs the
        // model at the catalog's multi_agent_reasoning_effort, and every other
        // readout honestly says that level). The chip keeps the picked word.
        const eShown = effortDisplay(this._backend, this._statusEffort, { model: this._servedModel || this._statusModel });
        const eLive = this._statusEffortLive && this._statusEffortLive !== this._statusEffort
          ? effortDisplay(this._backend, this._statusEffortLive, { model: this._servedModel || this._statusModel })
          : '';
        // THREE ways a harness knows its effort (ui.effortReport): per turn (codex), the last COMMAND (claude), or nothing
        // at all (antigravity, null) — there the chip is what the session ASKED its CLI for at start (the create's --effort
        // or a later pick, which restarts agy with it), and «?» only when nothing was asked either (lane effort-menu-per-harness).
        const eReport = uiRow(this._backend).effortReport;
        const eTitle = eKnown
          ? (eReport === 'per-turn'
            ? t('Reasoning effort (as reported per turn) — click to change (applies from the next turn)')
            : eReport === 'commanded'
              ? t('Reasoning effort (as last commanded — the CLI does not report it back) — click to change')
              : t('Reasoning effort as asked at start (the CLI reports no per-turn effort) — click to change'))
          : (eReport
            ? t('Reasoning effort not set/reported — click to change')
            : t('No effort was asked at start and the CLI reports none — its own default applies. Click to change'));
        // Two lines, never one blended sentence: what the chip's value MEANS,
        // then what is actually in effect. The wording must be true whether or
        // not a turn is running (this bar has no streaming flag): a pick applies
        // from the NEXT turn, so the previous value stays in effect until one
        // starts — that is the same sentence in both states.
        // WHERE the value came from (B-6b6d), stated by the server at spawn —
        // 'conversation' is the whole point of the resume ladder and is invisible
        // otherwise (the conversation's own value and the instance default are
        // frequently the same string, so the chip alone cannot tell you).
        const eOriginLine = {
          conversation: () => t('Carried over from this conversation\u2019s last turn (the instance default applies to new sessions only)'),
          instance: () => t('From the instance default \u2014 this conversation had no recorded value'),
          harness: () => t('Not set by VibeSpace \u2014 the agent\u2019s own config decides'),
        }[(this._spawnOrigin && this._spawnOrigin.effort) || ''];
        const eFull = (eShown && eShown !== this._statusEffort ? eShown + ' · ' : '') + eTitle
          + (eLive ? '\n' + t('{effort} is still in effect until the next turn starts', { effort: eLive }) : '')
          + (eOriginLine ? '\n' + eOriginLine() : '');
        // THE MODEL DOOR (lane mask-value-shape, the strip's step two — the owner: «切换模型/思考…需要时刻看到»): the thinking level is
        // drawn INSIDE the model chip, its own part with its own class (a press on it opens its own menu; the rest of the chip
        // opens the models) — one door on the strip, both values read on its face. The table: effort = in:model.
        // THE MODEL / EFFORT VERDICT (lane lg-providers, 主开发 r5749): a model whose own slug FIXES its effort shows that level as a
        // fact — its face, the model named in the title; its menu offers no second choice (src/effort-verdict.js)
        const faceOf = (v) => { const f = effortFace(v, tc), of = tc('level', 'Effort'); return `${f.includes(of) ? '' : `<span class="chat-status-says">${escHtml(of)} </span>`}${escHtml(f)}`; };   // («High» alone beside a model: nobody could say of what)
        const eModelId = this._servedModel || this._statusModel || '', eModel = effortVerdictFor(this._backend, { model: eModelId });
        const effortPart = eModel.kind === 'fixed'
          ? `<span class="chat-status-effort chat-status-clickable" data-door-part="effort" data-raw="${escHtml(eModel.fixed)}" title="${escHtml(t('Set by the model: {model} carries its own effort ({level}) — there is no second choice', { model: eModelId, level: eModel.fixed }))}">${faceOf(eModel.fixed)}</span>`
          : eModel.kind === 'none'
            ? `<span class="chat-status-effort chat-status-clickable chat-status-dim" data-door-part="effort" data-raw="" title="${escHtml(t('This model takes no separate effort — its own level applies'))}">${escHtml(t('effort: set by the model'))}</span>`
          : `<span class="chat-status-effort chat-status-clickable${eKnown ? '' : ' chat-status-dim'}" data-door-part="effort" data-raw="${eKnown ? escHtml(this._statusEffort) : ''}" title="${escHtml((eKnown ? this._statusEffort + ' — ' : '') + eFull)}">${eKnown ? faceOf(this._statusEffort) : escHtml(t('effort: not reported'))}</span>`;   // its FACE (page §4: «超强推理»), the raw value first in its title and in data-raw
        const mc = chips.find((c) => c.key === 'model');
        if (mc) mc.html += ` <span class="chat-status-door-sep" aria-hidden="true">\u00b7</span> ${effortPart}`;
      }
    }

    // TURN STATE, third value (§2.5). idle/running are ALREADY said by the
    // composer's spinner, so drawing them here would be a second voice for the
    // same fact; 'requires_action' is the one this product could never say —
    // today it is guessed from "is a permission card on screen", which is blind
    // to every other reason the CLI parks a turn (an MCP elicitation, a
    // request_user_dialog, a tool waiting on the host). Drawn ONLY when the
    // harness itself reported it, never inferred, never on a backend id.
    // lane S1 (B-6e95, both naive-user studies): the chip said "waiting for you" and nothing on any
    // screen could be clicked — a helper's ask was dropped. It now NAMES who waits (src/helper-ask.js
    // waitingChip) and, when there is a card to answer, its click goes there (ChatView.jumpToPendingAsk).
    // An unanswered ask is ITSELF the harness's word (its own control_request) — so the chip also stands
    // on it alone: after a server restart the turn state is unknown until the next record, while the
    // helper still waits (a restart used to hide the only pointer to it).
    if (this._leadHas) chip('turnstate', 'chat-status-turnstate', t('Its lead: {name}', { name: this._leadHas }), `${UI_ICONS.hourglass} <span class="chat-status-words">${escHtml(wordOf('lead'))}</span>`);
    else if (!this._asksMoment && (this._turnState === 'requires_action' || this._pendingAsks.length)) {
      const wc = waitingChip(this._pendingAsks, t);
      const canJump = wc.clickable && typeof this._onJumpToAsk === 'function';
      chip('turnstate', `chat-status-turnstate chat-status-needs-action${canJump ? ' chat-status-clickable' : ''}`, wc.title, `${UI_ICONS.hourglass} <span class="chat-status-words">${escHtml(t('waiting for you'))}</span>`);
    }
    // lane chat-needs-you-card (the owner 2026-10-26: «这个界面里是不是应该有个地方能让我看到需要approve？»): THIS conversation's own
    // For-you items — a channel watch's approval, an ask with its choices, a secret to paste — are cards in the chat; the
    // chip names how many wait and of what kind, and its click lands the newest card whole and flashes it (S1's jump)

    // SESSION HEALTH (§2.6, round 4) — the init frame's non-working MCP servers / config entries / plugins. lane mask-value-shape
    // (the strip's step two, page §4 — the owner's arrangement): NOT a strip mark any more; its home is Session Properties, in
    // words (initHealthRows(), told by the 'vs-start-facts' event), beside the init CARD's own rows. Why it had a PINNED home:
    // a card is a record at a POSITION (no card for an init that repeats, or hundreds of cards before an attach's tail-50) — the
    // Properties window is that position-free home now. Absent frame ⇒ untouched (ABSENT ≠ CLEAN, see initHealthIssues).

    // HELD Background Work notifications (design §13 5b ①): the one-line chip
    // the incident lacked — the head ("3 notifications held") on the bar, the
    // reason in the tooltip; it disappears when the stash drains
    if (this._jobsHeld) {
      const head = this._jobsHeld.split(' — ')[0];
      inDoor('held', 'chat-status-held', this._jobsHeld, `${UI_ICONS.clock} ${escHtml(head)}`);
    }

    // Goal indicator — always rendered so there's a discoverable entry point
    // for SETTING a goal, not just viewing one (dim \u{1F3AF} when no goal active)
    if (this._goal) {
      const elapsed = this._fmtElapsed(this._goalElapsed || 0);
      // Codex sends lowercase active/paused/blocked/complete — normalize case
      const status = (this._goalStatus || '').toLowerCase();
      // Codex statuses beyond the basic four: usageLimited (rate limit hit —
      // resumes only via explicit reactivation), budgetLimited (token budget)
      const statusIcon = status === 'active' ? UI_ICONS.play : status === 'paused' ? UI_ICONS.pause : status === 'blocked' ? UI_ICONS.block : status === 'complete' ? UI_ICONS.check
        : status === 'usagelimited' ? UI_ICONS.hourglass : status === 'budgetlimited' ? UI_ICONS.coin : '';
      const statusHint = status === 'usagelimited' ? t(' — paused by usage limit, click → Continue Goal to resume')
        : status === 'budgetlimited' ? t(' — token budget exhausted, click → Continue Goal to resume') : '';
      const shortGoal = this._goal.length > 30 ? this._goal.substring(0, 30) + '…' : this._goal;
      inDoor('goal', 'chat-status-goal chat-status-clickable', this._goal + statusHint, `${UI_ICONS.goal}${statusIcon ? ' ' + statusIcon : ''} <span class="chat-goal-timer">${elapsed}</span> ${escHtml(shortGoal)}`);
    } else {
      inDoor('goal', 'chat-status-goal chat-status-goal-empty chat-status-clickable', t('Set a goal \u2014 the agent keeps working until the condition is met'), UI_ICONS.goal, { value: t('Not set') });   // its «对话设置» row says so in words
    }

    // Response style (2.368.0 outputStyle, generalized 2.369.58): the chip is
    // drawn for any harness whose caps row lists style VALUES, and the tooltip
    // tells the truth about WHEN a change lands — `live` harnesses (codex
    // personality via thread/settings/update) apply from the next turn, the
    // spawn-only ones (claude --settings outputStyle) need a restart. Never a
    // backend id.
    const feats = backendFeatureCaps(this._backend);
    const rsCaps = responseStyleCaps(this._backend);
    if (rsCaps.values.length) {
      const os = this._outputStyle;
      const pend = this._outputStylePending;
      // A pick that has not landed is PENDING for every harness — including a
      // live-capable one whose running wrapper refused the verb (r2 review: the
      // saved pick was then invisible AND unappliable).
      const liveNow = styleAppliesLive(rsCaps, this._responseStyleLive);
      const hasPend = pend !== undefined && (pend || '') !== (os || '');
      const label = hasPend ? escHtml(pend || t('agent default')) + ' ' + UI_ICONS.hourglass : escHtml(os || t('style: default'));
      const tip = hasPend
        ? (liveNow
          ? t('Response style \u201c{v}\u201d is saved for this conversation \u2014 the agent is still on {cur}; pick it again to apply it now', { v: pend || t('agent default'), cur: os || t('agent default') })
          : t('Response style \u201c{v}\u201d is saved and applies on the next resume (now running: {cur})', { v: pend || t('agent default'), cur: os || t('agent default') }))
        : rsCaps.live
          ? (os ? t('Response style: {v} \u2014 click to change it right now (applies from the next turn)', { v: os })
               : t('Response style: whatever this agent\u2019s own config says \u2014 click to pick one (applies from the next turn)'))
          : (os ? t('Response style: {v} \u2014 set at spawn; a change applies on the next resume', { v: os })
               : t('Response style: the agent default \u2014 click to pick (applies on the next resume)'));
      inDoor('style', `chat-status-style chat-status-clickable${(os || hasPend) ? '' : ' chat-status-dim'}`, tip, label);
    }

    // (B-d578 r3918) THE CONVERSATION's OWN PRESS: its words (where it runs, the bill) and — only when it can act — ONE button BESIDE them
    { const fs = fallbackStripOf(this._poolFallback, t);
      if (fs) chip('fallback', 'chat-status-fallback', fs.words, `<span class="chat-status-fb-words">${escHtml(fs.words)}</span>${fs.press ? ` <button type="button" class="agent-btn chat-status-fb-press"${this._fbBusy ? ' disabled' : ''}>${escHtml(fs.press)}</button>` : ''}`); }
    // Auto-continue after a usage limit (2.368.0; GENERIC since 2026-09-08).
    // Shown for any harness that can BOTH classify a limit and restart a turn
    // — `caps.autoResume.supported`, the derived row, never a backend id — and
    // it turns loud (amber, with the time) once a wait is actually armed.
    this._autoResumePoolStop = false;   // r5656 (1): true only while the chip below says the pool's own stop (its press: the tip, no act)
    // r15151: a harness continued ONLY where its pool moved it (caps `only`): no timed wait, so its own words; drawn only where a pool holds
    // the conversation (statusFor `applies` — elsewhere the switch would do nothing)
    const atMove = autoResumeCapsFor(this._backend).only === 'bound-move';
    if (autoResumeCapsFor(this._backend).supported && this._autoResume && this._autoResume.applies !== false) {
      const a = this._autoResume;
      // the reset in the page's one format — a reset tomorrow carries its date (lane ui-language; the local is named apart
      // from the page-time import `when`: the pool lines below call it inside a closure)
      const resetAt = a.armed && a.resetsAt ? when(a.resetsAt) : '';
      // A WATCH (the reset is past the 26h ceiling) promises no TIME — only
      // that a reading saying the quota is back will continue the session. The
      // chip must not print a clock it cannot keep.
      let title = a.armed
        ? (a.watch
          ? t('Usage limit hit — the reset is too far out to wait for, but this session will continue by itself as soon as the quota is back. Click to cancel.')
          : t('Usage limit hit — this session will continue by itself at {t}. Click to cancel.', { t: resetAt }))
        : (a.enabled ? t('Auto-continue is ON: if the quota runs out with no account to switch to, this session waits for the reset and continues. Click to turn off.')
          : t('Auto-continue is OFF: a usage limit leaves this session waiting for you. Click to turn on.'));
      if (atMove) title = a.armed ? t('Moved to another account — this conversation goes on there in a moment. Click to cancel.')
        : a.enabled ? t('Auto-continue is ON: when the pool moves this conversation to another account at a limit, it goes on there by itself. Click to turn off.')
          : t('Auto-continue is OFF: when the pool moves this conversation to another account at a limit, nothing is sent until you type. Click to turn on.');
      // B-73fe (2026-09-17, owner "7am 重置却提示 12pm"): a POOL wait says WHOSE
      // reset the clock is (the soonest member + its bucket) and why the member
      // that rejected this session is not it (its other bucket under the floor).
      // The server sends the STRUCTURE (statusFor().cause); the words are ours.
      const c = a.armed && !a.watch && a.cause && a.cause.scope === 'pool' && a.cause.soonest && a.cause.soonest.name ? a.cause : null;
      if (c) {
        const clock = (ms) => when(ms, { words: true });   // the pool lines are sentences («… resets at {t}»): the words form
        const s = c.soonest, sb = s.bucket && s.bucket.label ? s.bucket : null, r = c.rejector;
        const lines = [];
        if (r && r.name && r.ownWall && r.ownWall.unknownWindow && r.id !== s.id) lines.push(t('{m}: its limit window is unknown (it has no 5-hour limit).', { m: r.name }));
        else if (r && r.name && r.ownWall && r.ownWall.label && r.ownWall.resetsAt && r.id !== s.id) {
          const f = Array.isArray(r.floor) && r.floor.length ? r.floor[0] : null;
          lines.push(f && f.label
            ? t('{m}: {b} resets at {t}, but its {f} has {rem}% left (under the {line}% floor, counted as spent).', { m: r.name, b: r.ownWall.label, t: clock(r.ownWall.resetsAt), f: f.label, rem: Math.round(Number(f.remaining) || 0), line: f.line })
            : t('{m}: {b} resets at {t}.', { m: r.name, b: r.ownWall.label, t: clock(r.ownWall.resetsAt) }));
        }
        // r8321 (3): the wall the rejector was booked on is a GUESS (its refusal named no limit) — said, never as a fact
        if (r && r.name && r.ownWall && r.ownWall.label && r.ownWall.guess && r.id !== s.id) lines.push(r.ownWall.guess === 'unnamed'
          ? t('{m}: refused for {b} without a named limit — kept off it for that model until its reset.', { m: r.name, b: r.ownWall.label })
          : t('{m}: its {b} limit is a guess — Anthropic refused without naming a limit; other models still use it.', { m: r.name, b: r.ownWall.label }));
        lines.push(sb
          ? t('Earliest usable account: {m} ({b} resets at {t}). This session continues by itself then, or sooner if any account frees up. Click to cancel.', { m: s.name, b: sb.label, t: clock(sb.resetsAt || a.resetsAt) })
          : t('Earliest usable account: {m} (resets at {t}). This session continues by itself then, or sooner if any account frees up. Click to cancel.', { m: s.name, t: clock(a.resetsAt) }));
        title = lines.join(' ');
      }
      // r5879 (bl-windows): A REFUSED TRY of an account that cannot bill — the continue was the test, and the limit stated its reset:
      // one plain sentence (not an alarm); the server sends the facet (`cause.tried`), the words are ours
      if (a.armed && !a.watch && a.cause && a.cause.tried && a.resetsAt) title = t('Tried at the reset; the account is still limited. Next try at {t}, the time its limit states.', { t: when(a.resetsAt, { words: true }) });
      // ON must LOOK on (owner: "几乎没有视觉反馈"): accent + a label, not a
      // one-shade opacity change. Icon is clock+play — the hourglass belongs
      // to the style chip next door (pending pick) and two adjacent
      // hourglasses meaning different things read as one broken widget.
      // lane cli-self-measure (law G4): the hub's own check of a new Claude Code holds members of this pool — the check and its
      // minutes, never a reset days away (the server drops the facet the moment that check ends)
      const ck = a.armed && a.cause && a.cause.checking ? a.cause.checking : null;
      if (ck) title = t('Claude Code {v} is being checked on this machine (about {n} min) — this session continues by itself when it passes, if those accounts can take it. Click to cancel.', { v: String(ck.cli || '?'), n: String(ck.typicalMin || 5) });
      // r3004 / r3104 (lane bl-loop-b): THE RECORD OF WAITING CONTINUES — unread: nothing continues by itself until it reads (never
      // «continues at»); damaged at its read: a continue THIS stopped conversation was promised may be lost (where its damaged bytes
      // are kept, by their base name, and what the person can do)
      const heldAr = typeof a.held === 'string' && !!a.held;
      const titleBeforeRecord = title;   // r5656 (2): what the record's sentence (unread or damaged, not armed) is put BEFORE, just below
      if (heldAr) title = a.armed ? t('Usage limit hit — the record of waiting continues could not be read, so this session does not continue by itself until it reads; VibeSpace reads it again every few minutes.')
        : t('The record of waiting continues could not be read — nothing continues by itself until it reads; VibeSpace reads it again every few minutes.') + ' ' + title;
      else if (typeof a.lost === 'string' && a.lost) title = t('The record of waiting continues was damaged; its damaged bytes are kept beside it as {copy}. If this session was waiting to continue, it does not continue by itself: continue it yourself, or mend its file by hand and restart VibeSpace.', { copy: a.lost }) + ' ' + title;
      // row B-5418: its time has come, and nobody can say whether a turn runs there (a start of VibeSpace, its wrapper's file gone): said, never «continues at»
      const unsure = a.armed && !heldAr && a.unsure === true;
      if (unsure) title = t('Usage limit hit — it is not known whether this conversation is working right now, so it does not continue by itself. Send a message to go on.');
      // B-87fd (1), 主开发 r5637 (2): THE POOL's OWN STOP is said HERE, where the open conversation says it waits — the card's own words
      // (stopped-by chipWords over the MARK the server hands: statusFor's `stopped`), on row 1; nothing is armed and no control is new
      const poolStop = !a.armed && a.stopped && a.stopped.kind === 'pool-waits' ? stoppedChipWords(a.stopped, t) : null;
      // r5656 (1): the pool's stop is NOT drawn armed (nothing continues it by itself: the arm serves a usage limit only), and its press
      // says its tip with no act (below); (2) a record unread or damaged keeps its sentence first
      if (poolStop) title = title.slice(0, title.length - titleBeforeRecord.length) + poolStop.tip;   // (not armed) the record's sentence, if any, then the pool's
      this._autoResumePoolStop = !!poolStop;
      const arState = a.armed ? ' chat-status-autoresume-armed' : poolStop ? '' : (a.enabled ? ' chat-status-autoresume-on' : ' chat-status-dim');
      // lane ui-controls-and-bugs (the walk's MAJOR: a bare «09:22 PM», one press turned it off): the chip SAYS what it means —
      // «21:22 自动继续» / «自动继续：关» — and a press opens it (below), never acts at once
      // THE STRIP'S ARRANGEMENT (lane mask-value-shape — the owner's angle on the strip, 2026-11-14): an auto-continue that is
      // OFF (or on, not armed) is a row of «对话设置», its words its present value there; ARMED, with its time, it is row 1's
      const offWords = ' ' + escHtml(t('Auto-continue: off'));
      const arLabel = a.armed && (heldAr || unsure) ? ' ' + escHtml(t('waiting')) : a.armed ? (ck ? ' ' + escHtml(t('checking…')) : a.watch || atMove ? ' ' + escHtml(t('waiting')) : ' ' + escHtml(t('continues at {t}', { t: resetAt }))) : (a.enabled ? ' ' + escHtml(t('auto')) : offWords);
      title = title.replace(CANCEL_TAIL, '');   // a press OPENS the panel now and cancelling is its own row: the old «Click to cancel.» is not said (the acceptance reader)
      this._autoResumeTitle = title;   // the panel's first line (the reset, whose account) — the same words as the tooltip
      (a.armed || poolStop ? chip : inDoor)('autoresume', `chat-status-autoresume chat-status-clickable${arState}`, title, `${UI_ICONS.autoContinue}<span class="chat-status-words">${poolStop ? ' ' + escHtml(poolStop.text) : arLabel}</span>`);   // ARMED: its time on row 1; else a row of «对话设置»
      // B-5279 (主开发 r4896 / r4932): the door refused (the reads are off, or the settings could not be read) and the wall named no
      // reset — the ladder asks no more, so THIS conversation continues when a person resumes it: said here, beside the wall's own chip, to the person only, with its TRUE reason; the chip's whole face opens the setting
      if (a.readsOff && !a.armed) { const held = a.readsOff === 'refresh-held'; chip('readsoff', 'chat-status-readsoff chat-status-clickable', held ? t('The settings could not be read, so usage is not read and this conversation continues when you resume it — press to open Settings.') : t('Usage reads are off, so this conversation continues when you resume it — press to open the setting.'), held ? `<span class="chat-status-words" data-reads-off-door="1" title="${escHtml(t('The settings could not be read, so usage is not read and this conversation continues when you resume it — press to open Settings.'))}">${UI_ICONS.autoContinue} ${escHtml(t('Settings could not be read'))}</span>` : `<span class="chat-status-words" data-reads-off-door="1" title="${escHtml(t('Usage reads are off, so this conversation continues when you resume it — press to open the setting.'))}">${UI_ICONS.autoContinue} ${escHtml(t('Usage reads are off'))}</span>`, { attrs: { 'data-reads-off-door': '1' } }); }
    }

    // Design canvas entry (2.366.0): rendered like the goal chip — the
    // discoverable way to ask for a design drafted by the agent and HOSTED
    // by this VibeSpace; the count = pages published from this session
    if (this._onDesignRequest) {
      const pc = this._pagesChip(); // F2: a published design is ONE; lane pages-chip-groups: + the pages shown here
      const n = pc.chipCount, dTitle = this._pagesUnread ? `${pc.tip}\n${this._pagesUnread}` : pc.tip;   // r3107: held — the tooltip says why
      inDoor('design', `chat-status-design chat-status-clickable${n ? '' : ' chat-status-design-empty'}`, dTitle, `${UI_ICONS.design}${n ? ` ${n}` : ''}`);   // lane mask-value-shape: inside 产出
    }

    // Browser chip (agent browser P2, §3.8 layer ③; lane S2): THE browser fact's words — the browser this
    // conversation uses now, and when the pin says otherwise BOTH in one sentence ("pinned work · running nothing —
    // work could not start"), amber. The words are src/browser-fact.js's; this chip never derives its own answer.
    if (this._browserProfile && this._browserProfile.words && this._browserProfile.words.show) {
      const { fact: f, words: w } = this._browserProfile;
      // P3 (§4.3): while the USER drives, the chip says so before anything else —
      // the agent's browser commands are refused until the handback
      const driving = f.input === 'user';
      const shown = driving ? t('You are driving') : w.line;
      // lane H: say whether a browser of this conversation is RUNNING right now
      const running = f.live ? t('Running now — click for the live view') : t('Not running — the agent’s next browser command starts it');
      const tip = (driving ? t('You took over the agent’s window of this browser — the agent is paused until you hand back; other conversations keep working in their own windows') + '\n' : '') + w.tooltip + '\n' + running;
      // the three browser faces (design-browser-faces direction B): the chip names WHOSE browser this is — the agent's — on its window-with-a-dot glyph (the globe is the web view's); the tooltip's first line carries the same prefix
      const face = t('Agent browser') + ' · ';
      // lane S4: the words sit in their own span so the phone's sticky chip can cut them to fit (chat.css ≤768px); lane S2: amber = the browser fact's words say so
      chip('browser', `chat-status-browser chat-status-clickable${driving ? ' driving' : (w.amber ? ' amber' : '')}`, face + tip, `${UI_ICONS.browserLive} <span class="chat-status-browser-text">${escHtml(face + String(shown || ''))}</span>`);
    }

    // Channels chip (§26, B-099e): the conversation this turn read or drafted last — "Channels · <title>"; a click
    // opens it (several this turn ⇒ a menu, drafted first). The title is a vendor's / an agent's string: escHtml.
    if (this._channelTouch) {
      const v = this._channelTouch;
      const glyph = CHANNEL_GLYPH[channelGlyphFor(v.latest.icon)] || UI_ICONS.chat;
      const tip = v.rows.length > 1 ? t('{n} conversations this turn read or drafted — click for the list', { n: v.rows.length }) : t('The conversation this turn read or drafted — click to open it');
      chip('channels', 'chat-status-channels chat-status-clickable', tip, `${glyph} <span class="chat-status-channels-text">${escHtml(channelChipText(v, t))}</span>`);
    }

    // lane artifacts-model: the Artifacts chip (keyed) — the files the agent made here, documents first, code folded.
    // lane mask-value-shape (the strip's step two, page.md §4): 产出 is ALWAYS on row 2, even at zero — its count is the
    // registry's ONE count (lane artifacts-registries: a published page and a design are cards of it already — adding the
    // design chip's count would count them twice); its panel groups them by kind, «＋ 新建设计» inside
    {
      const v = this._artifacts;
      const n = v ? v.count || 0 : 0;
      const viewOnly = !v && !this._onDesignRequest;   // a view-only window (history, a viewer) never loads the files: no number it cannot know
      if (n || !this._whose) chip('artifacts', 'chat-status-artifacts chat-status-clickable', t('Files the agent made in this conversation — click for the list'), `${UI_ICONS.memo || ''} <span class="chat-status-artifacts-text">${escHtml(viewOnly ? tc('strip', 'Artifacts') : t('Artifacts · {n}', { n }))}</span>`);
    }

    // lane outbox-session-chip: the Outbox chip (keyed) BESIDE Artifacts — «Outbox · N» = every proposal this conversation drafted (its messages and its API calls);
    // the accent + «M waiting» while M await the owner; a click opens the Outbox filtered to this conversation
    // (lane mask-value-shape — the cure of 644a67ec2: the table's place is «always findable»: before any draft it reads «Outbox · 0»)
    if (this._outbox || (this._hasOutbox && !this._whose)) {
      const o = this._outbox || { cls: 'chat-status-outbox chat-status-clickable', tip: t('Outbox — what this conversation drafted for you to send; nothing yet'), text: t('Outbox · {n}', { n: 0 }), waiting: '' };
      chip('outbox', o.cls, o.tip, `${UI_ICONS.outbox || ''} <span class="chat-status-outbox-text">${escHtml(o.text)}</span>${o.waiting ? ` <span class="chat-status-outbox-wait">${escHtml(o.waiting)}</span>` : ''}`);
    }

    // Remote reconnect chip — amber, only while the ssh pipe is down
    if (this._remoteState && this._remoteState.state === 'unprotected') {
      // B-0845: session predates the keeper (2.124.0) — claude hangs bare off
      // the ssh pipe; one network wobble kills it. Rebuild = terminate+resume.
      chip('remote', 'chat-status-remote', t('This session was created before disconnect protection existed — a network drop can kill it. Terminate and Resume the session to rebuild it protected.'), `⚠ ${escHtml(t('no disconnect protection'))}`);
    } else if (this._remoteState && (this._remoteState.state === 'vault-locked' || /\(vault_locked\)|the vault is locked/.test(String(this._remoteState.lastError || '')))) {
      // lane vault-e2e-password-fix-r2 (verify RED-2): the link waits for the VAULT — a state, not a failure; the chip is its door
      chip('remote', 'chat-status-remote chat-status-vault-wait chat-status-clickable', t('This session waits for the vault — unlock it with the second password (Unlock… at the top of the page; For you names what is waiting on it); it reconnects by itself and nothing is lost.'), `${UI_ICONS.lock || ''} ${escHtml(t('waiting for the vault to be unlocked'))}`);
    } else if (this._remoteState && this._remoteState.state === 'agent-held') {
      // row B-0577: that machine's list said no, so this is no dropped connection: said as it is, on the chip itself; a press says the whole of it (a phone shows no hover)
      chip('remote', 'chat-status-remote chat-status-agent-held chat-status-clickable', t('This conversation is not reached: VibeSpace’s agent does not run on that machine now, and the machine’s Hub automation does not let VibeSpace start it by itself. A message you send in this conversation starts it.'), `<span class="chat-status-words">${escHtml(t('not reached · Hub automation'))}</span>`);
    } else if (this._remoteState && NO_ROOM.test(String(this._remoteState.lastError || ''))) {
      // B-a89e: no dropped connection either, said as the one above is: on the chip itself, whole at a press, first on a phone's line
      chip('remote', 'chat-status-remote chat-status-agent-held chat-status-clickable', t('The disk of that machine is full, so the agent was not started there. VibeSpace tries again by itself; it starts once there is room.'), `<span class="chat-status-words">${escHtml(t('not started · disk full there'))}</span>`);
    } else if (this._remoteState && NO_DISK.test(String(this._remoteState.lastError || ''))) {
      chip('remote', 'chat-status-remote chat-status-agent-held chat-status-clickable', t('The disk of that machine takes no writes, so the agent was not started there. VibeSpace tries again by itself; it starts once the disk does.'), `<span class="chat-status-words">${escHtml(t('not started · its disk refuses'))}</span>`);
    } else if (this._remoteState) {
      const n = this._remoteState.attempts || 0;
      // Name the concrete failure (2.228.1): "reconnecting (9)…" alone is
      // undiagnosable — the wrapper now forwards the transport child's last
      // stderr line (e.g. "connect to host X port 22: Connection timed out"),
      // which tells host-address problems apart from transient drops.
      const err = this._remoteState.lastError;
      const tip = INPUT_SHUT.test(String(err || '')) ? t('The agent there no longer takes what is sent to it. It still runs, and what it says still arrives here. To go on, end the conversation and resume it.')   // B-4f35: src/agentd/attach-cli.js's own line, in the page's words
        : INPUT_LATE.test(String(err || '')) ? t('The agent there was busy and more was sent to it than its machine keeps waiting. It still runs. What it did not take in comes back into the input box.')
        : t('The connection to the remote host dropped — reconnecting. The session keeps running on the host; nothing is lost.') + (err ? `\n${t('Last error:')} ${err}` : '');
      chip('remote', 'chat-status-remote', tip, `⟳ ${escHtml(t('host reconnecting'))}${n > 1 ? ` (${n})` : ''}…`);
    }

    // Billing identity chip — only rendered when fed (app gates it to mobile)
    if (this._billing) {
      const a = this._billing;
      const isApi = a.source === 'api-key' || a.source === 'api-console' || a.source === 'api-other';
      const isPooled = a.source === 'pooled';
      // remote session: its CLI login is the HOST's — name the machine.
      // codex bills the ChatGPT login, not the claude CLI's (2.368.16).
      const glogin = t(billingRow(this._backend).cliLogin);
      const label = a.source === 'unknown' ? '?'
        : isPooled ? '⣿ ' + (a.name || t('Pool')) + (a.poolTarget ? ' → ' + a.poolTarget : '')
        : a.source === 'login-account' && a.pool ? '⣿ ' + String(a.pool) + ' → ' + (a.name || glogin)   // B-4373 unit C (r7362): a member-bound pool's conversation — the pool and the account it is bound to
        : (a.name || (isApi ? (a.source === 'api-console' ? 'Console' : 'API')
          : (a.hostName ? glogin + ' @ ' + a.hostName : glogin)));
      const how = isPooled ? placementNote(a, t) : ''; // WHICH rule placed it — "(pinned)" / "(priority #1)" / "(automatic)", the title chip's words
      const tip = (isPooled ? t('Pooled account') + (a.poolTarget ? ' · ' + t('currently billing {name}', { name: a.poolTarget }) + (how ? ` (${how})` : '') : ' · ' + t('no target'))
          : isApi ? t('API billing (pay per use)') : a.source === 'unknown' ? t('It cannot be seen here who pays') : (a.hostName && !a.name ? t('"{name}"’s own CLI login', { name: a.hostName }) : t('Subscription account')))
        + (a.hostName && (a.name || isApi) ? ' · ' + t('on "{name}"', { name: a.hostName }) : '')
        + (a.guessed ? ' · ' + t('estimated from the login state at spawn') : '')
        + ' · ' + t('Click to switch billing');
      // lane phone-chip (B-e5ff): a pill is WHOLE, never cut — a row of «对话设置» now (lane mask-value-shape): its present
      // value there is the FULL form's words; the full words in title + aria-label
      const forms = billingPillForms({ kind: a.source === 'unknown' ? 'unknown' : isPooled ? 'pooled' : isApi ? 'api' : 'subscription', name: isPooled ? (a.name || t('Pool')) : label, target: isPooled ? (a.poolTarget || '') : '' });
      inDoor('billing', `chat-status-billing chat-status-clickable${isApi ? ' api' : ''}${isPooled ? ' pooled' : ''}`, forms.tip + ' — ' + tip, billingPillHtml(forms, escHtml), { attrs: { 'aria-label': forms.tip }, value: forms.full });
    }

    // Permission mode (always show, click to change; Codex sandbox policy in tooltip). None picked ⇒ the mode the agent program NAMED at its
    // start (B-2063 A: an Antigravity chat with none picked said the raw word «default» while the program ran in a mode of its own)
    const permNamed = this._statusPermMode ? '' : (this._statusPermNamed || '');
    const permUnread = !this._statusPermMode && !permNamed && this._statusPermNotKnown === true;   // «Default» would name a mode its program may not run in
    // …and of a program whose own setting decides then, and has not said its mode yet (Claude Code says it with the first message), no mode is claimed: «Own setting»
    const permOwn = !this._statusPermMode && !permNamed && !permUnread && !!(BACKEND_META[this._backend]?.permissionModeFaces || {})[''];
    const permMode = this._statusPermMode || permNamed || (permUnread || permOwn ? '' : 'default');
    // the mode's FACE (page §4: «全部放行»; 主开发's ruling 23:41Z: a label drawn for a value is chrome — the VALUE stays the
    // protocol's), its sentence and the raw value in the title
    const permLabel = permUnread ? t('Not known') : permissionModeFace(BACKEND_META[this._backend]?.permissionModeFaces, permMode, tc, t);
    const permWords = permUnread ? t('This window went back into a program that was already running, and nobody has read which permission mode it runs in: it may ask for nothing. Pick a mode to set one.')
      : permNamed ? t('No mode is picked here; the agent program started in this one') : permissionModeWords(this._backend, permMode, t);
    const permTitle = (permWords ? permWords + (permMode ? ' · ' + permMode : '') + ' — ' : (permMode ? permMode + ' — ' : '')) + (this._statusSandbox ? t('Click to change permission mode \u00B7 sandbox: {sandbox}', { sandbox: this._statusSandbox }) : t('Click to change permission mode'));
    chip('perm', `chat-status-perm chat-status-clickable${permissionModeDanger(this._backend, permMode) ? ' danger' : ''}`, permTitle, `<span class="chat-status-words">${escHtml(permLabel)}</span>`, { attrs: { 'data-raw': permMode } });

    // THE «后台» DOOR (lane mask-value-shape, the strip's step two — page.md §4): background tasks AND running workflows
    // behind ONE door on row 2 (the table: tasks = the door, wf = in:tasks). Its face says the ONE item's own sentence at the
    // one-row width (cut inside the chip, the whole in its tip), else «后台 n» — the short form «n» (CSS, chat-status-short);
    // its panel lists the tasks and every running workflow (each opens its run). The harness's LEVEL signal
    // (setBackgroundTasks), when published, is the tasks' truth, the card-derived running set the fallback.
    {
      const tasks = this._bgTasks?.length ? this._bgTasks.map((r) => ({ description: r.description })) : [...(this._activeTasks?.values() || [])];
      // a helper that waits for its own helpers is still one of them, whether the harness's set names it or not (row B-939e)
      if (this._bgTasks?.length) for (const x of this._activeTasks?.values() || []) if (x.waits && !this._bgTasks.some((r) => r.id === String(x.id))) tasks.push(x);
      const wfs = this._runningWorkflows();
      const listedWf = new Set((this._bgTasks || []).filter((r) => r.type === 'workflow').map((r) => r.description));
      const wfRows = wfs.filter((w) => !listedWf.has(w.summary) && !listedWf.has(w.name));
      const n = tasks.length + wfRows.length;
      if (n > 0) {
        const one = n === 1 ? (tasks.length ? (shortWorkflowName(tasks[0].description) || tasks[0].description || '') : String(wfRows[0].name || '')) : '';
        const tip = [...tasks.map((x) => x.description), ...wfRows.map((w) => (w.summary ? `${w.name} — ${w.summary}` : w.name))].filter(Boolean).join('\n');
        const word = `<span class="chat-status-door-word">${escHtml(t('Background work'))}</span>`;
        const face = one && this._lay.one   // the verdict itself (this render's), never the class the last render wrote
          ? `${word}<span class="chat-status-door-sep">:</span> <span class="chat-status-door-title">${escHtml(one)}</span>`
          : `${word} <span class="chat-status-door-count">${num(n)}</span>`;
        chip('tasks', 'chat-status-tasks chat-status-clickable', tip, `${UI_ICONS.refresh} ${face}`, { attrs: { 'data-door': 'background' } });
      }
    }

    if (feats.review && this._allowReview) {
      const reviewClass = this._reviewEnabled ? 'chat-status-clickable' : 'chat-status-dim';
      const reviewTitle = this._reviewEnabled
        ? t('Start Codex review')
        : t('Review becomes available after the first completed assistant turn');
      inDoor('review', `chat-status-review ${reviewClass}`, reviewTitle, `\u2713 ${escHtml(t('Review'))}`, this._reviewEnabled ? undefined : { value: t('After the first reply'), live: false });   // not yet: its value says so, a press is no silent nothing
    }

    // THE FACTS ROW (lane agy-status-bar-facts): context / cache / odometer / model / turn time are drawn for what this
    // harness's ui.statusBar declares — never on an id — and the facts it lacks say «not reported» (one chip, below).
    // A 'table' row names the window per model (antigravity: agy's stream names none).
    const facts = statusBarRow(this._backend);
    const ctxWindow = this._statusContextWindow || windowOf(facts, this._servedModel || this._statusModel);
    // Context: used tokens without a fake percentage when the window is unknown
    if (facts.context && !ctxWindow && this._statusLastInputTokens) {
      const usedK = fmtK(this._statusLastInputTokens);
      if (facts.context === 'table') chip('ctx-unknown', 'chat-status-ctx chat-status-clickable chat-status-dim', t("Context used last turn: {used} tokens. The model's context window is unknown (it is not in this harness's window table), so no percentage is shown.", { used: usedK }), `<span class="chat-status-words">${escHtml(usedK)}/${escHtml(t('window unknown'))}</span>`);
      else chip('ctx-unknown', 'chat-status-ctx chat-status-clickable chat-status-dim', t('Context used last turn: {used} tokens. The context window size was not reported by the CLI, so no percentage is shown.', { used: usedK }), `<span class="chat-status-words">${escHtml(usedK)}/?</span>`);
    }
    // Context % with pie chart
    if (facts.context && ctxWindow && this._statusLastInputTokens) {
      const pct = Math.min(100, Math.round((this._statusLastInputTokens / ctxWindow) * 100));
      const color = pct > 95 ? tierRed : pct > 85 ? tierOrange : pct > 70 ? tierYellow : tierGreen;
      const deg = Math.round(pct * 3.6);
      const usedK = fmtK(this._statusLastInputTokens);
      const totalK = fmtK(ctxWindow);
      let ctxTitle = t('Context: {used} of {total} tokens', { used: usedK, total: totalK });
      if (!this._statusContextWindow) ctxTitle += ' \u00B7 ' + t("the model's documented window (this harness's window table)");
      if (this._statusTotalUsage) {
        const u = this._statusTotalUsage;
        ctxTitle += ' \u00B7 ' + t('session total: {total} (in {inp}, cached {cached}, out {out}{reasoning})', {
          total: fmtK(u.total_tokens || 0), inp: fmtK(u.input_tokens || 0), cached: fmtK(u.cached_input_tokens || 0),
          out: fmtK(u.output_tokens || 0), reasoning: u.reasoning_output_tokens ? t(', reasoning {n}', { n: fmtK(u.reasoning_output_tokens) }) : '',
        });
      }
      chip('ctx', 'chat-status-ctx chat-status-clickable', ctxTitle, `<span class="chat-status-ctx-pie" style="background:conic-gradient(${color} ${deg}deg, var(--bg-input) ${deg}deg)"></span> <span class="chat-status-door-word">${escHtml(t('Context'))}</span> <span class="chat-status-says">${escHtml(tc('context', 'used'))}</span> <span style="color:${color}">${pct}%</span>`, { attrs: { 'data-door': 'context', 'data-used': usedK, 'data-total': totalK } });   // lane mask-value-shape: the bracket lives in the door's panel
    }

    // THE CONTEXT DOOR IS ALWAYS THERE (the cure of 644a67ec2, MUST 5): before the first usage reading — a fresh conversation, a
    // restore with a spend and no reading — its face says so, and its panel holds what it holds («not reported», the spend)
    if (!chips.some((c) => c.key === 'ctx' || c.key === 'ctx-unknown')) {
      chip('ctx-unknown', 'chat-status-ctx chat-status-clickable chat-status-dim', facts.context ? t('No context reading yet — it is said after the first reply') : t('This agent does not report its context'),
        `<span class="chat-status-ctx-pie" style="background:var(--bg-input)"></span> <span class="chat-status-door-word">${escHtml(t('Context'))}</span> ?`, { attrs: { 'data-door': 'context' } });
    }

    // Cache ratio
    if (facts.cache && this._statusLastCacheRead != null && this._statusLastInputTokens) {
      const cacheTotal = this._statusLastInputTokens;
      const cachePct = cacheTotal > 0 ? Math.round((this._statusLastCacheRead / cacheTotal) * 100) : 0;
      const cacheColor = cachePct >= 80 ? tierGreen : cachePct >= 50 ? tierYellow : tierOrange;
      const cacheTip = t('Prompt cache hit rate (last turn): {pct}% of input tokens were read from cache ({read} of {total}). Higher = cheaper + faster.', { pct: cachePct, read: fmtK(this._statusLastCacheRead), total: fmtK(cacheTotal) });
      inDoor('cache', '', cacheTip, `${UI_ICONS.bolt}${cachePct}%`, { style: `color:${cacheColor}` });
      inDoor('cache-k', 'chat-status-dim', cacheTip, `[${fmtK(this._statusLastCacheRead)}]`);
    }
    // THE ODOMETER (lane agy-status-bar-facts): the conversation's running token total as the harness counts it, with
    // the thinking share (codex's reasoning tokens, agy's thinking tokens) — the facts row's `odometer`
    if (facts.odometer && this._statusTotalUsage && this._statusTotalUsage.total_tokens) {
      const u = this._statusTotalUsage;
      const think = u.reasoning_output_tokens || 0;
      const thinkPart = think ? t(', thinking {n} = {pct}% of the total', { n: fmtK(think), pct: Math.round((think / u.total_tokens) * 100) }) : '';
      inDoor('odometer', 'chat-status-dim', t('Token total of this conversation, as the harness counts it: {total} (in {inp}, cached {cached}, out {out}{thinking})', { total: fmtK(u.total_tokens), inp: fmtK(u.input_tokens || 0), cached: fmtK(u.cached_input_tokens || 0), out: fmtK(u.output_tokens || 0), thinking: thinkPart }), `\u03A3${escHtml(fmtK(u.total_tokens))}`);
    }
    // THE TURN'S TIME (+ its spend in the title) — the facts row's `duration`
    if (facts.duration && this._statusTurnMs) {
      const tu = this._statusTurnUsage;
      let tip = t('The last turn took {time}', { time: this._fmtElapsed(this._statusTurnMs) });
      if (tu && tu.total != null) tip += ' \u00B7 ' + t('it spent {total} tokens (in {inp}, cached {cached}, out {out}){calls}', { total: fmtK(tu.total || 0), inp: fmtK(tu.input || 0), cached: fmtK(tu.cacheRead || 0), out: fmtK(tu.output || 0), calls: !tu.calls ? '' : tu.calls === 1 ? t(' over one model call') : t(' over {n} model calls', { n: tu.calls }) });
      // W2 (r10251): THE PER-TURN ROW's THIRD STATE — a result that closed no turn: its spend is in the total, the absence SAID here
      const un = this._statusUnattributed;
      if (un) tip += ' \u00B7 ' + (un.foreign ? t('then a result that named another conversation closed no turn — its tokens are that conversation\'s, not counted here') : un.total != null ? t('then a result that closed no turn spent {total} tokens — counted in the conversation\'s total, given to no turn', { total: fmtK(un.total || 0) }) : t('then a result that closed no turn — its tokens are counted in the conversation\'s total, given to no turn'));
      inDoor('turn-time', 'chat-status-dim', tip, `${UI_ICONS.clock}${escHtml(this._fmtElapsed(this._statusTurnMs))}`);
    }
    // W2's follow (主开发 r10383 (4)): THE ABSENCE IS SAID EVEN WITH NO TURN TIME YET — the conversation's first result closed no turn
    else if (facts.duration && this._statusUnattributed) {
      const un = this._statusUnattributed;
      const tip = un.foreign ? t('No turn time yet; a result that named another conversation closed no turn — its tokens are that conversation\'s, not counted here') : un.total != null ? t('No turn time yet; a result that closed no turn spent {total} tokens — counted in the conversation\'s total, given to no turn', { total: fmtK(un.total || 0) }) : t('No turn time yet; a result that closed no turn — its tokens are counted in the conversation\'s total, given to no turn');
      inDoor('turn-time', 'chat-status-dim', tip, `${UI_ICONS.clock}${escHtml('—')}`);
    }
    // WHAT THIS HARNESS DOES NOT REPORT — said once, never a blank (the facts row's missing keys)
    const lacks = unreportedRows(facts);
    if (lacks.length) {
      const FACT_WORDS = { context: t('context used'), cache: t('cache hit rate'), odometer: t('token total'), model: t('model it ran on'), duration: t('turn time') };
      inDoor('unreported', 'chat-status-unreported chat-status-dim', t('Not reported by this harness: {facts}', { facts: lacks.map((k) => FACT_WORDS[k]).join(', ') }), escHtml(t('not reported')));
    }

    // THE COST, IN WORDS (lane door-healthy-chat — the naive studies' W3/C21: a bare «$0.47 → $5.35» every tester read as
    // "am I being charged?"): the figure with what it is and whether it is billed — «This chat ≈ $0.24 · included in your
    // subscription». The colour tiers warn only where the figure can be a bill (an API key, or nobody knows); a
    // subscription's figure is quiet.
    if (this._statusCost > 0) {
      const cw = costChipWords(this._statusCost, this._costBasis ?? null, t, (v) => num(v, { minimumFractionDigits: 2, maximumFractionDigits: 2 })); // the page's number formatter (ui-language page-time)
      const costColor = cw.tone === 'quiet' ? 'var(--text-dim)' : cw.tone === 'unknown' ? tierOrange /* B-d578 P1-b: no figure to tier — the price is unknown */ : this._statusCost > 5 ? tierRed : this._statusCost > 1 ? tierOrange : tierGreen;
      // its context-panel row says the FIGURE (its title has none); an account whose basis nobody knows is SAID as unknown there
      // (主开发's ruling 23:41Z: only per-use billing puts the spend on the door's face)
      inDoor('cost', 'chat-status-cost', cw.title, escHtml(cw.text), { style: `color:${costColor}`, value: (this._costBasis ?? null) === null ? t('{text} · whether it is billed is not known', { text: cw.text }) : cw.text });
      // the table's place (strip-table.js `onDoorWhen: 'billedPerUse'`): on the context door's face ONLY on an account known to be
      // billed per use (an API key) — a subscription's figure, and one whose account nobody knows, are the context panel's
      if ((this._costBasis ?? null) === 'api') { const cx = chips.find((c) => c.key === 'ctx' || c.key === 'ctx-unknown'); if (cx) cx.html += ` <span class="chat-status-cost" style="color:${costColor}">${escHtml(cw.text)}</span>`; }
    }
    // THE KINDS OF RECORD THE AGENT'S CLI ADDED (lane door-healthy-chat): never cards in the flow. lane mask-value-shape (page
    // §4): not a strip mark any more — ⚙ Diagnostics holds their cause (the builds without a record table), Session Properties
    // their names (addedKindsWords()).

    // THE STRIP'S ONE TABLE (lane mask-value-shape, the strip's step two — the owner's arrangement of 2026-11-14): the marks
    // in the table's fixed order, row 1 (always seen) then row 2 (always findable, the settings door last); ONE row at
    // ONE_ROW_PX and above, the SAME two rows below it; nothing behind «show more» (the ⋯ fold is gone).
    // «⚙ 对话设置» — ALWAYS row 2's last: the low-frequency things inside, each its present value (its panel: _onClick)
    chip('settings', 'chat-status-settings chat-status-clickable', t('Conversation settings'), `${UI_ICONS.sliders || ''} <span class="chat-status-door-word">${escHtml(t('Conversation settings'))}</span><span class="chat-status-door-short">${escHtml(t('Settings'))}</span>`, { attrs: { 'data-door': 'settings' } });   // its ▾: chat.css (a door looks like a door)
    this._doorRows = doorRows; this._moreSoon();
    this._reconcile(this._arranged(chips));
  }

  /** THE SMALL WORDS THAT SAY WHAT A VALUE IS («Effort High», «Context used 32%»: chat-status-says) are there while there is room, and go first: where more of the marks is hidden with them than without them, the strip is as it was before them. Looked at once
   *  for each width and each text, in the next picture's own frame; a strip that nobody sees is asked nothing */
  _moreSoon() {
    if (this._moreRaf || typeof requestAnimationFrame !== 'function') return;
    this._moreRaf = requestAnimationFrame(() => {
      this._moreRaf = 0; const bar = this._element; if (this._disposed || !bar.isConnected || bar.closest('[data-undrawn]')) return;
      const w = bar.clientWidth, key = `${w}|${bar.textContent}`; if (!w || key === this._moreKey) return; this._moreKey = key;
      const hidden = () => { let sum = 0; for (const e of bar.querySelectorAll(':scope > [data-chip], :scope > [data-chip] > span')) { const d = e.scrollWidth - e.clientWidth; if (d > 1 && e.clientWidth > 0) sum += d; } return sum; };   // how much, not how many: a long title is cut either way; the marks too: some hold bare text
      bar.classList.remove('chat-status-terse'); const had = hidden(); if (!had) return; bar.classList.add('chat-status-terse'); if (hidden() >= had) bar.classList.remove('chat-status-terse');
    });
  }

  /** THE IN-PLACE UPDATE (design-accessibility-tree §3 row 8 (b), §8 lean set):
   *  every chip is a <span> keyed by its descriptor's `key`, created ONCE and
   *  kept across renders — a render patches only what differs (class / title /
   *  style / data attributes via setAttribute, the inner markup via innerHTML
   *  when the string changed), moves an element only when its position
   *  changed, and removes the elements whose key left the set. Same node
   *  object across 20 context%/cost ticks; a chip that appears or disappears
   *  is inserted at / removed from its place without touching its neighbours.
   *  The bar's own delegated click listener (_onClick, `closest`) is the ONE
   *  handler binding — nothing is bound per chip, so nothing is re-bound. */
  /** The descriptors in the table's order (src/lib/strip-table.js): row 1, a row break below ONE_ROW_PX, row 2. A mark the
   *  table places inside a door is drawn right after that door, one placed in a home off the strip at row 2's end — until
   *  its door / home is built (never lost on the way). Writes the bar's layout classes (one row / two rows / short forms). */
  _arranged(chips) {
    const bar = this._element;
    const { w, one, short } = this._lay || this._layout();   // this render's verdict (render() reads it once)
    const rank = (key) => {
      const r = ROW_OF[key];
      if (!r) return [2, 2000];
      if (r.place === 'row1') return [1, r.order];
      if (r.place === 'row2') return [2, r.order];
      const d = r.place.startsWith('in:') ? ROW_OF[r.place.slice(3)] : null;
      return d ? [d.place === 'row1' ? 1 : 2, d.order + r.order / 1000] : [2, 1000 + r.order];
    };
    const ordered = chips.map((c, i) => ({ c, i, k: rank(c.key) })).sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1] || a.i - b.i).map((x) => x.c);
    const firstRow2 = ordered.findIndex((c) => rank(c.key)[0] === 2);
    const mark = (key, cls) => ({ key, cls, title: '', html: '', style: '', attrs: { 'aria-hidden': 'true' } });
    if (!one && firstRow2 > 0) ordered.splice(firstRow2, 0, mark('row-break', 'chat-status-rowbreak'));
    // (B-d578 r4199) THE FALLBACK LINE — where a person reads whose bill a conversation runs on and finds its one press — is never
    // squeezed beside the chips: on the two rows it is a ROW OF ITS OWN, the strip's first (chat.css wraps it whole); on the one row
    // it stands in its place and never gives way (the other marks do)
    if (!one) { const iFb = ordered.findIndex((c) => c.key === 'fallback'); if (iFb >= 0) { const [fb] = ordered.splice(iFb, 1); ordered.unshift(fb, mark('row-break-fallback', 'chat-status-rowbreak')); } }
    else if (one && w > 0) {   // the ONE row (the artboard at 960): a hairline between the classes — before row 2, before «⚙ 对话设置»
      const iSet = ordered.findIndex((c) => c.key === 'settings');
      if (iSet > 0) ordered.splice(iSet, 0, mark('class-line-iii', 'chat-status-classline'));
      if (firstRow2 > 0 && (iSet < 0 || firstRow2 < iSet)) ordered.splice(firstRow2, 0, mark('class-line-ii', 'chat-status-classline'));
    }
    // B-5279 (主开发 r4942's pictures: at 390 px the mark was cut to its icon and «…», both reasons alike): THE READS-OFF LINE — why this
    // conversation waits for a person — is read whole like the fallback line: on the two rows a ROW OF ITS OWN, the strip's first
    // (its own statement AFTER the fallback's if / else-if chain — between them it took that chain's else)
    if (!one) { const iRo = ordered.findIndex((c) => c.key === 'readsoff'); if (iRo >= 0) { const [ro] = ordered.splice(iRo, 1); ordered.unshift(ro, mark('row-break-readsoff', 'chat-status-rowbreak')); } }
    // row B-0577: …and why this conversation is not reached, the same: beside the other marks a phone showed a piece of it
    if (!one) { const iHd = ordered.findIndex((c) => c.key === 'remote' && /\bchat-status-agent-held\b/.test(c.cls || '')); if (iHd >= 0) { const [hd] = ordered.splice(iHd, 1); ordered.unshift(hd, mark('row-break-held', 'chat-status-rowbreak')); } }
    // in the window of a team, on two rows: whose row it is and the door to its settings stand on the first, the values below; the name beside them cut each of them short
    if (!one && this._whose) { const iS = ordered.findIndex((c) => c.key === 'settings'); if (iS >= 0) { const [st] = ordered.splice(iS, 1); ordered.unshift(st, mark('row-break-whose', 'chat-status-rowbreak')); } }
    const lay = { 'chat-status-one-row': one, 'chat-status-two-rows': !one, 'chat-status-short': short };
    if (bar.classList) for (const [c, on] of Object.entries(lay)) if (bar.classList.contains(c) !== on) bar.classList[on ? 'add' : 'remove'](c);   // (a host with no classList — a fake DOM — draws the same order)
    this._layoutKey = `${one ? 1 : 2}${lay['chat-status-short'] ? 's' : ''}`;
    return ordered;
  }

  _reconcile(chips) {
    const bar = this._element;
    const seen = new Set();
    let i = 0;
    for (const c of chips) {
      if (seen.has(c.key)) continue; // a duplicate key would fight over one element — first wins
      seen.add(c.key);
      let rec = this._chipEls.get(c.key);
      if (!rec) {
        const el = document.createElement('span');
        el.setAttribute('data-chip', c.key);
        rec = { el, cls: null, title: null, style: null, html: null, attrs: null };
        this._chipEls.set(c.key, rec);
      }
      const el = rec.el;
      if (rec.cls !== c.cls) { if (c.cls) el.setAttribute('class', c.cls); else el.removeAttribute('class'); rec.cls = c.cls; }
      if (rec.title !== c.title) { if (c.title) el.setAttribute('title', c.title); else el.removeAttribute('title'); rec.title = c.title; }
      if (rec.style !== c.style) { if (c.style) el.setAttribute('style', c.style); else el.removeAttribute('style'); rec.style = c.style; }
      // data-* attributes: set what the descriptor names, drop what it no longer does
      const prevAttrs = rec.attrs || {}, nextAttrs = c.attrs || {};
      for (const k of Object.keys(prevAttrs)) if (!(k in nextAttrs)) el.removeAttribute(k);
      for (const [k, v] of Object.entries(nextAttrs)) if (prevAttrs[k] !== v) el.setAttribute(k, v);
      rec.attrs = c.attrs ? { ...c.attrs } : null;
      if (rec.html !== c.html) { el.innerHTML = c.html; rec.html = c.html; }
      // position: the i-th child must be this element (insertBefore MOVES a
      // node already in the bar; a null reference appends)
      if (bar.children[i] !== el) bar.insertBefore(el, bar.children[i] || null);
      i++;
    }
    for (const [key, rec] of this._chipEls) {
      if (seen.has(key)) continue;
      rec.el.remove();
      this._chipEls.delete(key);
    }
  }



  // ── Private ──

  /** Design popover (2.366.0; lane design-window 2026-10-02): brief · public toggle · Create (NEVER disabled — the
   *  Claude CLI kit and its status line are gone: the agent makes the design with vibespace-design, no kit to wait
   *  for), then this session's DESIGNS (Open = the Design window · Publish…), then the pages published from this
   *  session (rows unchanged: Open / Copy link / visibility). DOM built with textContent — titles, dirs and page
   *  names are agent-chosen strings. */
  _renderDesignPopover(dropdown) {
    const box = document.createElement('div');
    box.style.cssText = 'display:flex;flex-direction:column;gap:8px;padding:4px';
    const ta = document.createElement('textarea');
    ta.className = 'chat-design-brief';
    ta.rows = 3;
    ta.placeholder = t('What should be designed? (a landing page, a poster, a settings screen…)');
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap';
    const pubLabel = document.createElement('label');
    pubLabel.className = 'chat-design-public';
    const pubCb = document.createElement('input');
    pubCb.type = 'checkbox';
    pubLabel.append(pubCb, document.createTextNode(' ' + t('Public link (anyone with the link)')));
    // lane design-ask: ticked by default — the agent asks 3–6 questions in the Design window before it draws
    const askLabel = document.createElement('label');
    askLabel.className = 'chat-design-public chat-design-ask';
    const askCb = document.createElement('input');
    askCb.type = 'checkbox';
    askCb.checked = true;
    askLabel.append(askCb, document.createTextNode(' ' + t('Ask me a few questions first')));
    const sys = systemSelect(); // lane design-systems-home: the design system the new design follows (the default preselected)
    const go = document.createElement('button');
    go.className = 'btn-create chat-design-go';
    go.textContent = t('Create design');
    go.onclick = () => {
      const brief = ta.value.trim();
      if (!brief) { ta.focus(); return; }
      // THE BRIEF LIVES ONLY IN THIS TEXTAREA (round-5 audit): closing the
      // dropdown first meant a REFUSED send — a queued-message edit owns the
      // chat input — took the typed brief with it, right after a toast told
      // the user to finish that edit and come back.
      const s = sys.value();
      if (this._onDesignRequest(brief, { public: pubCb.checked, ask: askCb.checked, system: s === null ? undefined : (s || (sys.hasDefault() ? 'none' : undefined)) }) === false) return;
      dropdown.remove();
    };
    row.append(askLabel, pubLabel, sys.el, go);
    box.append(voiceField(ta, attachDictation(ta)), row);
    const designs = document.createElement('div');
    designs.className = 'chat-design-designs' + (this._designs.length ? '' : ' hidden');
    this._designsEl = designs; // refilled in place on designs-updated while the popover is open
    box.appendChild(designs);
    const list = document.createElement('div');
    list.className = 'chat-design-pages hidden'; // _refillDesignList shows it when a page is not a design's
    this._designListEl = list; // refilled in place on page-published while the popover is open
    box.appendChild(list);
    const all = document.createElement('button'); // lane design-systems-home: the Design window's home (every design, every system)
    all.type = 'button';
    all.className = 'chat-design-all';
    all.textContent = t('All designs…');
    all.onclick = () => { dropdown.remove(); this._onOpenDesign?.({ host: '', dir: '' }); };
    box.appendChild(all);
    dropdown.appendChild(box);
    this._refillDesignList(); // AFTER the append: _refillDesignList bails on a
    // detached node (that guard exists for broadcasts arriving with no popover
    // open), so filling first left the chip saying "1" over an empty popover
    // — owner-caught. Guards must not sit on the path that has to run.
    setTimeout(() => ta.focus(), 0);
  }

  /** One design of this session: its title (or folder) · Open (the Design window) · Publish… (its dialog). */
  _designRow(d) {
    const row = document.createElement('div');
    row.className = 'chat-design-page chat-design-design';
    const name = document.createElement('span');
    name.className = 'chat-design-page-name';
    const dir = String(d.dir || '');
    name.textContent = d.title || dir.replace(/\/+$/, '').split('/').pop() || dir;
    name.title = (d.host ? d.host + ':' : '') + dir;
    const open = document.createElement('button');
    open.className = 'btn-cancel';
    open.textContent = t('Open');
    open.onclick = () => this._onOpenDesign?.(d);
    const pub = document.createElement('button');
    pub.className = 'btn-cancel';
    pub.textContent = t('Publish…');
    pub.onclick = () => this._onPublishDesign?.(d);
    row.append(name, open, pub);
    // accept-fixes F2: ONE row per design — its publication's actions (Copy link · Public/Private · Unpublish) ride the
    // design's own row; the pages list below never repeats that page (it was a second row with the same title)
    const page = this._pageOfDesign(d);
    if (page) { row.classList.add('chat-design-published'); name.title += '\n' + absUrl(page.url || page.path); row.append(...this._pageActs(page)); }
    return row;
  }
  /** The published page of one design (its srcKey `<host|local>:<dir>`, or the id GET /api/designs named) — from the
   *  live pages list only (an unpublished page leaves it at once). */
  _pageOfDesign(d) { return pageOfDesign(d, this._pages); }
  /** lane pages-chip-groups: a page shown here (another conversation's): its name · whose / "no longer published" · Open · Copy link. */
  _shownPageRow(r) {
    const row = document.createElement('div');
    row.className = 'chat-design-page chat-design-shown' + (r.gone ? ' chat-design-gone' : '');
    const href = absUrl(r.url);
    const name = document.createElement('span');
    name.className = 'chat-design-page-name';
    name.textContent = r.name;
    name.title = href;
    const who = document.createElement('span');
    who.className = 'chat-design-page-who';
    who.textContent = r.words;
    const open = document.createElement('button');
    open.className = 'btn-cancel';
    open.textContent = t('Open');
    open.onclick = () => window.open(href, '_blank', 'noopener');
    const copy = document.createElement('button');
    copy.className = 'btn-cancel';
    copy.textContent = t('Copy link');
    copy.onclick = () => { copyText(href); showToast(t('Link copied')); };
    row.append(name, who, open, copy);
    return row;
  }

  _designPageRow(p) {
    const row = document.createElement('div');
    row.className = 'chat-design-page';
    const abs = (p) => absUrl(p.url || p.path); // the server's absolute URL wins; else the instance URL, else this browser's origin
    const name = document.createElement('span');
    name.className = 'chat-design-page-name';
    name.textContent = p.name || p.id;
    name.title = abs(p);
    const open = document.createElement('button');
    open.className = 'btn-cancel';
    open.textContent = t('Open');
    open.onclick = () => window.open(abs(p), '_blank', 'noopener');
    row.append(name, open, ...this._pageActs(p));
    return row;
  }
  /** A published page's own acts — Copy link · Public/Private · Unpublish (its row, or its design's row). */
  _pageActs(p) {
    const abs = (p) => absUrl(p.url || p.path);
    const copy = document.createElement('button');
    copy.className = 'btn-cancel';
    copy.textContent = t('Copy link');
    copy.onclick = () => { copyText(abs(p)); showToast(t('Link copied')); };
    const vis = document.createElement('button');
    vis.className = 'btn-cancel';
    const paint = () => {
      vis.textContent = p.public ? t('Public · make private') : t('Private · make public'); // lane ui-plain-words design-doc-2: the state, then what the press does
      vis.title = p.public ? t('Anyone with the link can view — click to make private') : t('Viewers must be logged in — click to make public');
    };
    paint();
    vis.onclick = async () => {
      const r = await fetchJson('/api/pages/' + encodeURIComponent(p.id), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ public: !p.public }) });
      if (!r || r.error) { showToast(t('Update failed: {err}', { err: heldWordsOf(r) || (r && r.error) || 'network' }), { type: 'error' }); return; }
      if (r.page) { p.public = !!r.page.public; paint(); this.notePagePublished(r.page); }
    };
    // B-f694: the take-down the agent's `vibespace-page unpublish` does (the explorer's Publish page… dialog had it;
    // this list had only the visibility toggle). The id + name are captured BEFORE the confirm (test-approval-census §1).
    const unpub = document.createElement('button');
    unpub.className = 'btn-cancel';
    unpub.textContent = t('Unpublish');
    unpub.onclick = async () => {
      const page = { ...p }, label = p.name || p.id;
      if (!await showConfirmDialog({ title: t('Unpublish'), message: t('Unpublish "{name}"? Anyone who opens its link is told the page was taken down.', { name: label }), confirmText: t('Unpublish'), danger: true })) return;
      const r = await fetchJson('/api/pages/' + encodeURIComponent(page.id), { method: 'DELETE' });
      if (!r || r.error) { showToast(t('Unpublish failed: {err}', { err: heldWordsOf(r) || (r && r.error) || 'network' }), { type: 'error' }); return; }
      showToast(t('Page unpublished'));
      this.notePagePublished({ ...page, removed: true });
    };
    return [copy, vis, unpub];
  }

  _fmtElapsed(ms) {
    const s = Math.floor(ms / 1000);
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m${String(s % 60).padStart(2, '0')}s`;
    const h = Math.floor(m / 60);
    return `${h}h${String(m % 60).padStart(2, '0')}m`;
  }

  _onClick(e) {
    // B-5279: the usage-reads-off chip's door — the setting's own row in Settings (need-line settingsDoor), never a menu path
    const roDoor = e.target.closest('[data-reads-off-door]');
    if (roDoor) { e.stopPropagation(); const d = settingsDoor(this._app, 'accounts.onDemandQuotaRefresh'); if (d) d.run(); return; }
    if (e.target.closest('.chat-status-fb-press')) { e.stopPropagation(); this._fbPress(); return; }   // (B-d578 r3918) the conversation's own press — the BUTTON, never its words
    { const held = e.target.closest('.chat-status-agent-held'); if (held) { e.stopPropagation(); showToast(held.title, { duration: 12000 }); return; } }   // row B-0577
    if (e.target.closest('.chat-status-vault-wait')) { e.stopPropagation(); window.dispatchEvent(new CustomEvent('vs-vault-door')); return; }   // r2: the vault's door
    if (e.target.closest('.chat-status-turnstate.chat-status-clickable')) { e.stopPropagation(); this._onJumpToAsk?.(); return; } // lane S1: go to the card that waits
    const bChip = e.target.closest('.chat-status-billing');
    if (bChip && this._onBillingSwitch) {
      e.stopPropagation();
      this._onBillingSwitch(bChip);
      return;
    }
    const container = this._popupContainer || this._element.parentElement;
    // THE ONE PLACE A STATUS-BAR PANEL GETS ITS WIDTH AND ITS PLACE (round 5
    // r2). A caller states its width INTENT — `showDropdown(el, {minWidth,
    // maxWidth})` — and never touches `dropdown.style` afterwards: three call
    // sites used to (design 300/440, goal 240/400, set-a-goal 280/420) and each
    // one silently un-did the clamp below, because the clamp had already run
    // against the panel's pre-content 130px CSS min-width. Measured at 375×667:
    // design landed at right 537 and set-a-goal at 517 on a page whose
    // documentElement.scrollWidth === clientWidth === 375 — 162px / 142px of a
    // panel that no gesture can reach. Widths are LAYOUT px (see below).
    const showDropdown = (anchor, { minWidth = 0, maxWidth = Infinity } = {}) => {
      const existing = container.querySelector('.chat-status-dropdown');
      if (existing) { existing.remove(); return null; }
      // The bottom/left math is relative to the container — which is only what
      // position:absolute resolves against if the container is itself
      // positioned. A static container silently re-anchors the dropdown to
      // some ancestor and it lands off-screen (invisible "dead" click).
      if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
      const dropdown = document.createElement('div');
      dropdown.className = 'chat-status-dropdown';
      dropdown.dataset.popover = '1'; // app-wide Escape-dismiss protocol (app.js removes [data-popover])
      const rect = anchor.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      dropdown.style.position = 'absolute';
      dropdown.style.bottom = ((containerRect.bottom - rect.top + 4) / uiScale()) + 'px';
      container.appendChild(dropdown);
      // KEEP THE PANEL INSIDE THE CONTAINER. The ≤768px status bar is a
      // single swipeable nowrap row, but the panel is absolutely positioned
      // OUT of that scroller — anything past the viewport is unreachable
      // (measured at 375×667: the health panel landed at right 443.7 with
      // documentElement.scrollWidth === clientWidth === 375, i.e. 68.7px of
      // it could not be scrolled to by any gesture). So clamp the offset to
      // what still fits, and CAP THE WIDTH rather than the content: the panel
      // is `overflow: hidden`, so a row that cannot fit must WRAP, never clip.
      // Both numbers are LAYOUT px — offsetWidth/min-width are unzoomed while
      // getBoundingClientRect is not (the 2.369.5 uiScale class) — and the cap
      // never goes below the panel's own min-width, which would win anyway.
      // That min-width is the WIDER of the CSS one and the caller's intent, so
      // the offset is chosen for the width the panel is actually going to
      // reach; and it is itself capped at what fits, so an intent bigger than
      // the container (a phone, a narrow tiled window) narrows the panel
      // instead of hanging it off the edge — a min-width nobody can see is not
      // a minimum, it is a hidden panel.
      const scale = uiScale();
      const containerW = containerRect.width / scale;
      const cssMinW = parseFloat(getComputedStyle(dropdown).minWidth) || 0;
      const wantMinW = Math.max(minWidth, cssMinW);
      const wantLeft = (rect.left - containerRect.left) / scale;
      // A container with no measurable width can only yield garbage bounds —
      // clamping there would size the panel to 0 and hide it, which is a worse
      // answer than the caller's own intent. Bounds only bind when they exist.
      const room = containerW - DROPDOWN_EDGE_PAD;
      const bounded = room > 0;
      const minW = bounded ? Math.min(wantMinW, room) : wantMinW;
      if (minW) dropdown.style.minWidth = minW + 'px';
      const left = bounded ? Math.max(0, Math.min(wantLeft, containerW - minW - DROPDOWN_EDGE_PAD)) : Math.max(0, wantLeft);
      dropdown.style.left = left + 'px';
      const cap = bounded ? Math.min(maxWidth, Math.max(minW, containerW - left - DROPDOWN_EDGE_PAD)) : maxWidth;
      if (Number.isFinite(cap)) dropdown.style.maxWidth = cap + 'px';
      // P2-17 (lane phone-refusal-wrap — the duo walk: the model picker 621 px tall, max-height none, overflow hidden; at
      // 385×571 its top stood at y −92, Effort / Output style / Lock off the screen; at 594×368 nine rows unreachable):
      // AND ITS HEIGHT — the room above the chip, under the top of its container, the phone's top bar and the viewport
      // (dropdownRoom, PURE); the panel scrolls inside it (chat.css max-height: var(--dd-room)). LAYOUT px.
      const nav = typeof document.getElementById === 'function' ? document.getElementById('mobile-nav') : null;
      // B-78db: a VERTICAL bar (the regular class's trailing bar; the bar in the Duo's side column) is no top bar — its bottom is the
      // screen's, and it left the panel its 120 px floor (the door's last rows under the panel's fold); only a top bar is a ceiling
      const navR = nav && typeof nav.getClientRects === 'function' && nav.getClientRects().length && nav.getBoundingClientRect().width >= nav.getBoundingClientRect().height ? nav.getBoundingClientRect() : null;
      if (typeof dropdown.style.setProperty === 'function') dropdown.style.setProperty('--dd-room', dropdownRoom({ anchorTop: rect.top, containerTop: containerRect.top, barBottom: navR ? navR.bottom : 0, scale }) + 'px');
      // an outside press closes it — THE ONE closer (utils.js onOutsidePress: capture-phase pointerdown, so a press
      // into an app's picture counts too); its own rule kept: a press on the chip, its icon and its words too, is the toggle's (ownPress), and a
      // press in another [data-popover] still closes it (it never honoured the chained-popover rule)
      onOutsidePress(dropdown, () => dropdown.remove(), { ignore: (t) => ownPress(anchor, t), nested: false });
      // A PANEL KEEPS ITS NATURAL WIDTH AND SLIDES (lane ui-controls-and-bugs — the width sweep's rule 4: the health panel,
      // filled AFTER the clamp above ran, was squeezed to a 130 px strip at the right edge of a 320 px window). Once the caller
      // has filled it — and again whenever its content changes — it is measured as wide as its content wants (up to the
      // caller's max and the room), then slid left until that width fits (PURE panelPlace). LAYOUT px.
      if (bounded) {
        const settle = () => {
          if (!dropdown.isConnected) return;
          dropdown.style.left = '0px'; dropdown.style.maxWidth = Math.min(maxWidth, room) + 'px';
          const at = panelPlace({ wantLeft, containerW, natW: dropdown.offsetWidth, minW, maxW: maxWidth, pad: DROPDOWN_EDGE_PAD });
          dropdown.style.left = at.left + 'px';
          if (Number.isFinite(at.maxW)) dropdown.style.maxWidth = at.maxW + 'px';
        };
        followContent(dropdown, settle);   // once filled, and again whenever its content changes (utils.js — one helper)
      }
      return dropdown;
    };
    // THE DOORS (lane mask-value-shape): below `container` and `showDropdown` — they open panels with them (the cure of
    // 644a67ec2: placed above, both presses threw in the const's temporal dead zone)
    // THE CONTEXT DOOR (lane mask-value-shape): its panel says the window used, then each detail as its own sentence
    { const ctxEl = e.target.closest('.chat-status-ctx');
      if (ctxEl) {
        e.stopPropagation();
        const dropdown = showDropdown(ctxEl, { minWidth: 260, maxWidth: 420 });
        if (!dropdown) return;
        const add = (cls, text, tip) => { const d = document.createElement('div'); d.className = `chat-status-dropdown-item chat-status-ctx-row ${cls}`; d.textContent = text; if (tip && tip !== text) d.title = tip; dropdown.appendChild(d); };
        if (ctxEl.dataset.used) add('chat-status-ctx-window', t('Context: {used} of {total} tokens', { used: ctxEl.dataset.used, total: ctxEl.dataset.total }));
        else if (ctxEl.title) add('chat-status-ctx-window', ctxEl.title);
        const order = (k) => (ROW_OF[k] ? ROW_OF[k].order : 99);
        for (const r of [...(this._doorRows || [])].filter((x) => ROW_OF[x.key] && ROW_OF[x.key].place === 'in:ctx' && x.key !== 'cache-k').sort((x, y) => order(x.key) - order(y.key))) add(`chat-status-ctx-${r.key}`, r.value ?? r.title ?? '', r.title);   // moved, not lost: each detail's own sentence, the spend its figure
        // row B-8a5c: THE DOOR TO THE WINDOW'S SETTING, last — where this harness's table names one. It says the SETTING's value and
        // says so (`Setting: …`): the hub keeps no record of the size this conversation was started with
        const setting = typeof this._app?.openSettingAt === 'function' && this._app.settings ? chipSettingOf(this._backend, 'context', (k) => this._app.settings.get(k)) : null;
        if (setting) {
          const item = document.createElement('div');
          item.className = 'chat-status-dropdown-item chat-status-settings-row chat-status-clickable chat-status-ctx-setting';
          item.dataset.setting = setting.key;
          item.title = t('The setting\'s value: it counts at a conversation\'s next start or Restart. A press opens the setting.');
          const lab = document.createElement('span'); lab.className = 'chat-status-settings-label'; lab.textContent = setting.label;
          const val = document.createElement('span'); val.className = 'chat-status-settings-value'; val.textContent = t('Setting: {value}', { value: setting.words }) + ' ›';
          item.append(lab, val);
          item.onclick = (ev) => { ev.stopPropagation(); dropdown.remove(); this._app.openSettingAt(setting.key); };
          dropdown.appendChild(item);
        }
        return;
      }
    }
    // «⚙ 对话设置» (lane mask-value-shape, the strip's step two): ONE door for the low-frequency things — each row its
    // present value; a press runs THAT member's own menu, opened at the door (its handler below is given the door as its
    // element: `closest` answers only the member's own selector)
    { const setEl = e.target.closest('.chat-status-settings');
      if (setEl) {
        e.stopPropagation();
        const dropdown = showDropdown(setEl, { minWidth: 260, maxWidth: 380 });
        if (!dropdown) return;
        const LABEL = { style: t('Output style'), autoresume: t('Continue after a usage limit'), goal: t('Goal'), review: t('Review'), held: t('Held notifications'), billing: t('Who pays') };
        const textOf = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.textContent.replace(/\s+/g, ' ').trim(); };
        const order = (k) => (ROW_OF[k] ? ROW_OF[k].order : 99);
        const mine = (k) => !!ROW_OF[k] && (ROW_OF[k].place === `in:${DOORS.settings}` || ROW_OF[k].alsoIn === DOORS.settings);
        for (const r of [...(this._doorRows || [])].filter((x) => mine(x.key)).sort((x, y) => order(x.key) - order(y.key))) {
          const item = document.createElement('div');
          const live = r.key !== 'held' && r.live !== false;   // the held notices are a state, never a door; a row not available yet says so
          item.className = `chat-status-dropdown-item chat-status-settings-row${live ? ' chat-status-clickable' : ''}`;
          item.dataset.row = r.key;
          if (r.title) item.title = r.title;
          const lab = document.createElement('span'); lab.className = 'chat-status-settings-label'; lab.textContent = LABEL[r.key] || r.key;
          const val = document.createElement('span'); val.className = 'chat-status-settings-value'; val.textContent = (r.value ?? textOf(r.html)) + (live ? ' ›' : '');
          item.append(lab, val);
          if (live) item.onclick = (ev) => {
            ev.stopPropagation(); dropdown.remove();
            const sel = `.chat-status-${r.key}`;
            this._onClick({ target: { closest: (q) => (q === sel ? setEl : null) }, stopPropagation() {}, preventDefault() {} });
          };
          dropdown.appendChild(item);
        }
        // THE CONVERSATION'S OWN THINGS AT THE BOTTOM (B-78db slice 1b — 主开发 r3949, the owner: «针对当前对话的还是放在底部，全局的才
        // 放在右侧栏»): where the bar stands in the system's side column (side-column.js columnShape) the column holds global things
        // only — this conversation's search and its window's menu (the ⋯ that stood there) are this door's last two rows
        const mineWin = columnShape() ? [...(this._app?.sessions || [])].find(([, v]) => v?._statusBar === this) : null;
        if (mineWin) {
          const [, view] = mineWin, held = this._app?.wm?.windows?.get?.(mineWin[0]);   // the WINDOW held — its id read when the row acts
          const act = (cls, label, run) => {
            const item = document.createElement('div');
            item.className = `chat-status-dropdown-item chat-status-settings-row chat-status-clickable ${cls}`;
            const lab = document.createElement('span'); lab.className = 'chat-status-settings-label'; lab.textContent = label;
            const val = document.createElement('span'); val.className = 'chat-status-settings-value'; val.textContent = '›';
            item.append(lab, val);
            item.onclick = (ev) => { ev.stopPropagation(); dropdown.remove(); run(); };
            dropdown.appendChild(item);
          };
          if (view?._search?.open) act('chat-status-col-search', t('Search this conversation'), () => view._search.open());
          if (held) act('chat-status-col-window', t('This window'), () => this._app?._mobileNav?.bar?.windowMenuAt?.(held.id, setEl));
          // the OUTER display (主开发 r4115 (b)): the compact bar's ✕ left the top row — the close of the window on show is this
          // conversation's own control, so it is its own row here: two presses, the ✕'s own act (never three, through the menu)
          if (held && columnShape() === 'outer' && this._app?.wm) act('chat-status-col-close', t('Close window'), () => this._app.wm.requestClose(held.id));
        }
        return;
      }
    }

    // ── the doors end ── (lane mask-value-shape: the old ⛭ workflow chips are gone — the «后台» door's panel lists the runs)
    // Browser chip (§3.8 ③) -> both facts as a row + the one-click nudge
    // (zero-spend: the reminder rides the user's next message), the live
    // view, and the pin picker. The nudge row exists only when they differ.
    const brEl = e.target.closest('.chat-status-browser');
    if (brEl && this._browserProfile && this._browserProfile.words) {
      e.stopPropagation();
      const dropdown = showDropdown(brEl, { minWidth: 240, maxWidth: 380 });
      if (!dropdown) return;
      const { fact: f, words: w } = this._browserProfile;
      // lane S2: the menu says THE fact in the chip's own words — the line, then what it is made of
      const facts = document.createElement('div');
      facts.className = 'chat-status-dropdown-note chat-status-browser-facts';
      facts.textContent = w.line;
      facts.title = w.tooltip;
      dropdown.appendChild(facts);
      const sub = document.createElement('div');
      sub.className = 'chat-status-dropdown-note chat-status-browser-pinned';
      sub.textContent = t('Using: {name} — {state}', { name: w.name, state: w.state }) + ' · ' + t('Pinned: {p}', { p: w.pinned });
      dropdown.appendChild(sub);
      const row = (cls, text, title, act) => { const it = document.createElement('div'); it.className = 'chat-status-dropdown-item ' + cls; it.textContent = text; if (title) it.title = title; it.onclick = (ev) => { ev.stopPropagation(); dropdown.remove(); act(ev); }; dropdown.appendChild(it); };
      if (f.input === 'user') row('chat-status-browser-handback', t('Hand back to the agent'), t('An explicit handback is announced into the conversation (a billed turn) with the current URL'), (ev) => this._onBrowserAction?.('handback', ev));
      // the zero-spend reminder: only while the agent is on something other than the pin (its last command said so)
      if (f.pinned && (f.differs === 'agent_elsewhere' || f.differs === 'other_attached' || f.differs === 'pin_pending') && f.lastUsed) row('chat-status-browser-nudge', t('Remind on next message'), t('The reminder rides your next message — no billed turn'), (ev) => this._onBrowserAction?.('nudge', ev));
      row('chat-status-browser-live', t('Open live view'), '', (ev) => this._onBrowserAction?.('live', ev));
      row('chat-status-browser-pin', t('Change pin…'), '', (ev) => this._onBrowserAction?.('pin', ev));
      return;
    }
    // lane artifacts-model: Artifacts chip -> the deliverables (documents first, "Code (n)" folded); a row opens beside the chat
    const afEl = e.target.closest('.chat-status-artifacts');
    if (afEl && !this._artifacts && this._onDesignRequest) {   // lane mask-value-shape: no file yet — 产出's panel is the designs and pages
      e.stopPropagation();
      const dropdown = showDropdown(afEl, DESIGN_PANEL_W);
      if (!dropdown) return;
      this._renderDesignPopover(dropdown);
      return;
    }
    if (afEl && !this._artifacts && !this._onDesignRequest && this._onOpenArtifactsWindow) {   // a view-only window never loads the files itself: its 产出 opens the conversation's Artifacts window (the server's list — the top bar's own door, so a tablet that yields that button loses nothing; 主开发 r918)
      e.stopPropagation();
      this._onOpenArtifactsWindow();
      return;
    }
    if (afEl && !this._artifacts && !this._onDesignRequest) {   // (the cure of 644a67ec2) a view-only window at zero with no window to open: the door says so
      e.stopPropagation();
      const dropdown = showDropdown(afEl);
      if (!dropdown) return;
      const note = document.createElement('div'); note.className = 'chat-status-dropdown-note chat-status-artifacts-none'; note.textContent = t('This window shows the record only — it does not load the files the conversation made');
      dropdown.appendChild(note);
      return;
    }
    if (afEl && this._artifacts) {
      e.stopPropagation();
      const dropdown = showDropdown(afEl, { minWidth: 300, maxWidth: 420 });
      if (!dropdown) return;
      // lane artifacts-list-scale (design 021 E1): BOUNDED — the room above the chip in its container (layout px) caps the panel; it scrolls inside
      dropdown.style.setProperty('--af-room', Math.max(160, (afEl.getBoundingClientRect().top - container.getBoundingClientRect().top) / uiScale() - 8) + 'px'); // the room above the chip INSIDE its container (a chat window clips what rises past its top)
      renderArtifactList(dropdown, this._artifacts, { onOpen: (b) => this._onOpenArtifact?.(b), close: () => dropdown.remove(), app: this._app, onExpand: this._onOpenArtifactsWindow ? () => this._onOpenArtifactsWindow() : null,
        // the Design entry folded into the deliverables (P1): a new design = the design request in THIS popover; All designs… = the Design window's home
        onNewDesign: this._onDesignRequest ? () => { dropdown.replaceChildren(); dropdown.classList.remove('chat-artifacts-panel'); this._renderDesignPopover(dropdown); } : null,
        onAllDesigns: this._onDesignRequest && this._onOpenDesign ? () => this._onOpenDesign({ host: '', dir: '' }) : null });
      return;
    }
    // lane outbox-session-chip: Outbox chip -> the Outbox window, filtered to this conversation (the window's own view state)
    const obEl = e.target.closest('.chat-status-outbox');
    if (obEl && (this._outbox || this._hasOutbox)) {   // (lane mask-value-shape) at zero too: the Outbox window filtered to this conversation says it holds nothing
      e.stopPropagation();
      this._onOpenOutbox?.();
      return;
    }
    // Channels chip (§26) -> the turn's conversations, drafted first; ONE conversation opens at once
    const chEl = e.target.closest('.chat-status-channels');
    if (chEl && this._channelTouch) {
      e.stopPropagation();
      const rows = this._channelTouch.rows;
      if (rows.length === 1) { this._onChannelOpen?.(rows[0]); return; }
      const dropdown = showDropdown(chEl, { minWidth: 260, maxWidth: 440 });
      if (!dropdown) return;
      const head = document.createElement('div');
      head.className = 'chat-status-dropdown-note';
      head.textContent = t('This turn read or drafted:');
      dropdown.appendChild(head);
      const apiFateOf = apiFateLookup();   // B-d3d3: one lookup for the menu
      for (const r of rows) {
        const it = document.createElement('div');
        it.className = 'chat-status-dropdown-item chat-status-channel-row';
        it.dataset.key = r.key;
        const name = document.createElement('div');
        name.className = 'chat-status-channel-name';
        name.textContent = channelRowName(r);
        const words = document.createElement('div');
        words.className = 'chat-status-dim chat-status-channel-words';
        words.textContent = channelRowWords(r, t, { apiFateOf });
        const states = document.createElement('div');
        states.className = 'chat-status-channel-states';
        const sub = document.createElement('div');
        sub.className = 'chat-status-channel-sub';
        sub.append(words, states);
        it._row = r;
        it.append(name, sub);
        it.onclick = (ev) => { ev.stopPropagation(); dropdown.remove(); this._onChannelOpen?.(r); };
        dropdown.appendChild(it);
      }
      this._channelMenu = dropdown;
      this._paintChannelRowStates();
      this._followApiRecords();
      return;
    }
    // Session-health chip -> the same rows the init card lists. Touch has no
    // hover, so the tooltip alone would make this fact unreadable on the very
    // surface (≤768px) where the init card is hardest to scroll back to.
    // Background tasks click -> popup
    const taskEl = e.target.closest('.chat-status-tasks');
    if (taskEl && (this._activeTasks?.size || this._bgTasks?.length || this._runningWorkflows().length)) {
      e.stopPropagation();
      const dropdown = showDropdown(taskEl);
      if (!dropdown) return;
      // lane mask-value-shape (the «后台» door): the running workflows the harness did not report as tasks, each opens its run
      { const listedWf = new Set((this._bgTasks || []).filter((r) => r.type === 'workflow').map((r) => r.description));
        for (const w of this._runningWorkflows().filter((x) => !listedWf.has(x.summary) && !listedWf.has(x.name))) {
          const item = document.createElement('div');
          item.className = 'chat-status-dropdown-item chat-task-detail chat-status-clickable chat-status-wf-row';
          item.dataset.wfRun = w.runId;   // the run it opens, as the old ⛭ chip carried it
          const prog = w.probed && w.agents ? ` ${w.done}/${w.agents}` : '';
          item.innerHTML = `<div class="chat-task-title">⛭ ${escHtml(String(w.name || ''))}${escHtml(prog)}</div><div class="chat-status-dim">${escHtml(w.summary || t('Workflow running — click for the live view'))}</div>`;
          item.onclick = (ev) => { ev.stopPropagation(); dropdown.remove(); this._onOpenWorkflow?.(w.runId, w.name); };
          dropdown.appendChild(item);
        } }
      // the harness's own level set first — rows the cards never learned about
      // (a task launched by a sub-agent, a task whose launch ack was lost)
      const known = new Set([...(this._activeTasks?.values() || [])].map((t) => String(t.id)));
      // 2.369.147 (owner: "这个看起来是个 workflow? 为啥展示成了后台任务? 而且也点不开"): a
      // harness row that IS a Workflow says so, opens the run when its id is
      // known (the wf chip's tracked runs, matched by the run's name line), and
      // rows of one run are collapsed — the CLI's set can name a killed run and
      // its resumed successor by two ids under the same description.
      const seenBg = new Map();
      for (const r of (this._bgTasks || [])) { if (!known.has(r.id)) seenBg.set(`${r.type || ''}\u0000${r.description || r.id}`, r); }
      for (const r of seenBg.values()) {
        const isWf = r.type === 'workflow';
        const wf = isWf ? [...(this._workflows?.values() || [])].find((w) => w.summary === r.description || w.name === r.description) : null;
        const item = document.createElement('div');
        item.className = 'chat-status-dropdown-item chat-task-detail' + (wf ? ' chat-status-clickable' : '');
        const icon = isWf ? '⛭' : (r.type === 'agent' ? UI_ICONS.robot : UI_ICONS.tasks);
        const sub = isWf ? (wf ? t('Workflow — reported by the harness') : t('Workflow — reported by the harness (run id unknown)')) : t('reported by the harness');
        item.innerHTML = `<div class="chat-task-title">${icon} ${escHtml(r.description || r.id)}</div><div class="chat-status-dim">${escHtml(sub)}</div>`;
        if (wf) item.onclick = (ev) => { ev.stopPropagation(); dropdown.remove(); this._onOpenWorkflow?.(wf.runId, wf.name); };
        dropdown.appendChild(item);
      }
      if (!this._activeTasks?.size) return;
      for (const [toolUseId, task] of this._activeTasks) {
        const item = document.createElement('div');
        item.className = 'chat-status-dropdown-item chat-task-detail';
        const icon = task.type === 'agent' ? UI_ICONS.robot : UI_ICONS.tasks;
        let detail = `<div class="chat-task-title">${icon} ${escHtml(task.description)}</div>`;
        if (task.waits) detail += `<div class="chat-status-dim">${escHtml(t('waits for its own helpers'))}</div>`;
        else if (task.lastTool) detail += `<div class="chat-status-dim">${escHtml(t('Running: {tool}', { tool: task.lastTool }))}</div>`;
        item.innerHTML = detail;
        item.onclick = (ev) => {
          ev.stopPropagation(); dropdown.remove();
          { const rid = [task.runId, task.id].map((v) => (v == null ? '' : String(v))).find((v) => /^wf_/.test(v)); if (task.type === 'workflow' && rid) { this._onOpenWorkflow?.(rid, task.summary || task.description); return; } } // 2.369.147: a Workflow task opens its run, not the editor
          if (task.type === 'agent') {
            this._openSubagentViewer({
              parentToolUseId: toolUseId,
              threadId: task.receiverThreadIds?.[0] || '',
              description: task.description,
              agentRole: task.agentRole || '',
              agentNickname: task.agentNickname || '',
            });
          } else {
            // Open command input + output in editor
            const toolMsg = this._getToolMsg(toolUseId);
            const block = toolMsg?.content?.[0];
            const input = block?.input || {};
            const toolName = task.toolName || block?.toolName || 'Bash';
            const command = task.command || input.command || JSON.stringify(input, null, 2);
            const output = task.resultText || block?.output || '';
            let text = `[${toolName}] ${task.description}\n\n--- ${t('Command')} ---\n${command}\n`;
            if (output) text += `\n--- ${t('Output')} ---\n${output}\n`;
            this._openInTempEditor(text);
          }
        };
        dropdown.appendChild(item);
      }
      // Recently finished tail (2.233.0): outcome at a glance — the check/
      // cross prefix is the completion state the popup previously never showed
      if (this._doneTasks?.length) {
        const hdr = document.createElement('div');
        hdr.className = 'chat-status-dim chat-task-done-hdr';
        hdr.textContent = t('Recently finished');
        dropdown.appendChild(hdr);
        for (const dt of this._doneTasks.slice(0, 8)) {
          const row = document.createElement('div');
          row.className = 'chat-status-dropdown-item chat-task-detail chat-task-done';
          const ok = dt.status === 'completed';
          // `finished` = the level-set's soft close: the harness dropped the task
          // from its live set and no outcome record has landed (yet) — neither ✓ nor ✗
          const soft = dt.status === 'finished';
          row.innerHTML = `<div class="chat-task-title">${ok ? '<span class="tdone-ok">✓</span>' : (soft ? '<span class="tdone-soft">○</span>' : '<span class="tdone-bad">✗</span>')} ${escHtml(dt.description || '')}</div>`;
          row.title = ok ? t('completed') : (soft ? t('finished (outcome not reported)') : escHtml(String(dt.status)));
          dropdown.appendChild(row);
        }
      }
      return;
    }

    // Design chip → brief + public toggle + this session's published pages
    const designEl = e.target.closest('.chat-status-design');
    if (designEl && this._onDesignRequest) {
      e.stopPropagation();
      const dropdown = showDropdown(designEl, DESIGN_PANEL_W);
      if (!dropdown) return;
      this._renderDesignPopover(dropdown);
      return;
    }

    // Goal click -> popup with full text + controls
    const goalEl = e.target.closest('.chat-status-goal');
    if (goalEl && this._goal) {
      e.stopPropagation();
      const dropdown = showDropdown(goalEl, GOAL_PANEL_W);
      if (!dropdown) return;
      const content = document.createElement('div');
      content.style.cssText = 'display:flex;flex-direction:column;gap:8px;padding:4px';
      const text = document.createElement('div');
      text.style.cssText = 'font-size:12px;white-space:pre-wrap;word-break:break-word;color:var(--text)';
      text.textContent = this._goal;
      const elapsed = document.createElement('div');
      elapsed.style.cssText = 'font-size:11px;color:var(--text-dim)';
      const statusLabel = this._goalStatus ? ` · ${this._goalStatus}` : '';
      elapsed.textContent = t('Pursued for {time}', { time: this._fmtElapsed(this._goalElapsed || 0) }) + statusLabel;
      const actions = document.createElement('div');
      actions.style.cssText = 'display:flex;gap:6px';
      const isActive = (this._goalStatus || '').toLowerCase() === 'active';
      if (!isActive) {
        const continueBtn = document.createElement('button');
        continueBtn.className = 'chat-perm-btn chat-perm-allow';
        continueBtn.textContent = t('Continue Goal');
        continueBtn.onclick = () => {
          dropdown.remove();
          this._ws.send({ type: 'set-goal', sessionId: this._sessionId, goal: this._goal });
        };
        actions.append(continueBtn);
      }
      const clearBtn = document.createElement('button');
      clearBtn.className = 'chat-perm-btn chat-perm-deny';
      clearBtn.textContent = t('Clear');
      clearBtn.onclick = () => { dropdown.remove(); this._ws.send({ type: 'set-goal', sessionId: this._sessionId, goal: null }); };
      actions.append(clearBtn);
      content.append(text, elapsed, actions);
      dropdown.appendChild(content);
      return;
    }

    // No active goal → set-a-goal popup (the only entry point besides typing /goal)
    if (goalEl && !this._goal) {
      e.stopPropagation();
      const dropdown = showDropdown(goalEl, GOAL_SET_PANEL_W);
      if (!dropdown) return;
      const content = document.createElement('div');
      content.style.cssText = 'display:flex;flex-direction:column;gap:8px;padding:4px';
      const hint = document.createElement('div');
      hint.style.cssText = 'font-size:11px;color:var(--text-dim)';
      hint.textContent = t('The agent keeps working until this condition is met:');
      const input = document.createElement('textarea');
      input.className = 'filter-input chat-ask-custom'; // filter-input themes it like .chat-input (bg-input/border/radius/focus-accent)
      input.rows = 2;
      input.placeholder = t('e.g. all tests in tests/ pass');
      input.style.cssText = 'resize:vertical;font-size:12px;width:100%;margin:0';
      const submit = () => {
        const goal = input.value.trim();
        if (!goal) return;
        dropdown.remove();
        this._ws.send({ type: 'set-goal', sessionId: this._sessionId, goal });
      };
      input.onkeydown = (ev) => { if (enterSubmits(ev) && !ev.shiftKey) { ev.preventDefault(); submit(); } ev.stopPropagation(); };
      const actions = document.createElement('div');
      actions.style.cssText = 'display:flex;gap:6px;align-items:center';
      const setBtn = document.createElement('button');
      setBtn.className = 'chat-perm-btn chat-perm-allow';
      setBtn.textContent = t('Set Goal');
      setBtn.onclick = submit;
      actions.append(setBtn);
      const resumeLink = document.createElement('button');
      resumeLink.className = 'chat-perm-btn';
      resumeLink.textContent = t('Resume previous');
      resumeLink.title = t('Re-activate the last cleared/completed goal');
      resumeLink.onclick = () => { dropdown.remove(); this._ws.send({ type: 'set-goal', sessionId: this._sessionId, action: 'resume' }); };
      actions.append(resumeLink);
      content.append(hint, voiceField(input, attachDictation(input)), actions);
      dropdown.appendChild(content);
      setTimeout(() => input.focus(), 0);
      return;
    }

    const reviewEl = e.target.closest('.chat-status-review');
    if (reviewEl && backendFeatureCaps(this._backend).review && this._allowReview && this._reviewEnabled) {
      e.stopPropagation();
      const dropdown = showDropdown(reviewEl);
      if (!dropdown) return;
      const reviewOptions = [
        { label: t('Working tree'), target: { type: 'uncommittedChanges' }, delivery: 'inline' },
        { label: t('Working tree (detached)'), target: { type: 'uncommittedChanges' }, delivery: 'detached' },
        { label: t('Base branch…'), kind: 'baseBranch', delivery: 'inline' },
        { label: t('Base branch… (detached)'), kind: 'baseBranch', delivery: 'detached' },
        { label: t('Commit…'), kind: 'commit', delivery: 'inline' },
        { label: t('Commit… (detached)'), kind: 'commit', delivery: 'detached' },
        { label: t('Custom…'), kind: 'custom', delivery: 'inline' },
        { label: t('Custom… (detached)'), kind: 'custom', delivery: 'detached' },
      ];
      for (const option of reviewOptions) {
        const item = document.createElement('div');
        item.className = 'chat-status-dropdown-item';
        item.textContent = option.label;
        item.onclick = async (ev) => {
          ev.stopPropagation();
          dropdown.remove();
          let target = option.target || null;
          if (option.kind === 'baseBranch') {
            const branch = await showInputDialog({ title: t('Review vs Branch'), label: t('Base branch to review against'), value: 'main', confirmText: t('Review') });
            if (!branch) return;
            target = { type: 'baseBranch', branch: branch.trim() };
          } else if (option.kind === 'commit') {
            const sha = await showInputDialog({ title: t('Review Commit'), label: t('Commit SHA to review'), confirmText: t('Review') });
            if (!sha) return;
            target = { type: 'commit', sha: sha.trim() };
          } else if (option.kind === 'custom') {
            const instructions = await showInputDialog({ title: t('Custom review'), label: t('Review instructions'), confirmText: t('Review'), multiline: true, decorate: (ta) => { const d = attachDictation(ta); voiceField(ta, d); return d; } });
            if (!instructions) return;
            target = { type: 'custom', instructions: instructions.trim() };
          }
          if (!target) return;
          this._startReview({ target, delivery: option.delivery || 'inline' });
        };
        dropdown.appendChild(item);
      }
      return;
    }

    // Effort click -> dropdown (mid-session reasoning-effort switch)
    const arEl = e.target.closest('.chat-status-autoresume');
    if (arEl) {
      e.stopPropagation();
      // lane ui-controls-and-bugs: a press OPENS the chip — what it means (the reset, whose account) and ONE door — never turns it off unasked
      const dropdown = showDropdown(arEl, { minWidth: 240, maxWidth: 380 });
      if (!dropdown) return;
      const on = !(this._autoResume && (this._autoResume.armed || this._autoResume.enabled));
      const note = document.createElement('div');
      note.className = 'chat-status-dropdown-note chat-status-autoresume-note';
      note.textContent = this._autoResumeTitle || '';
      // r5656 (1): under the pool's own stop the panel says its tip and offers NO act — turning auto-continue on would answer «this session
      // will resume itself when the limit resets», untrue for a pool's stop (the card draws no switch for it either: stopped-by chipWords)
      if (this._autoResumePoolStop) { dropdown.append(note); return; }
      const act = document.createElement('div');
      act.className = 'chat-status-dropdown-item chat-status-autoresume-act';
      act.textContent = on ? t('Turn auto-continue on') : t('Turn auto-continue off');
      act.onclick = (ev) => {
        ev.stopPropagation(); dropdown.remove();
        this._ws.send({ type: 'auto-resume', sessionId: this._sessionId, enabled: on });
        this._onConfigChange?.({ autoResume: on });   // survives the next resume
        showToast(on ? (autoResumeCapsFor(this._backend).only === 'bound-move' ? t('Auto-continue on: when the pool moves this conversation at a limit, it goes on by itself') : t('Auto-continue on: this session will resume itself when the limit resets'))
          : t('Auto-continue off'));
      };
      dropdown.append(note, act);
      return;
    }

    const styleEl = e.target.closest('.chat-status-style');
    if (styleEl) {
      e.stopPropagation();
      const dropdown = showDropdown(styleEl);
      if (!dropdown) return;
      // The rows ARE the harness's own vocabulary (backend-caps mirror) — the
      // menu never carries a hardcoded list, so a harness that adds a value
      // gets it here for free. The empty row is "no choice": the key is not
      // sent at all and the agent's own config decides.
      const caps = responseStyleCaps(this._backend);
      const STYLES = [{ v: '', label: t('agent default') }, ...caps.values.map((v) => ({ v, label: responseStyleLabel(this._backend, v) }))];
      // rebuildable so a pick can surface the restart row IN PLACE (owner UX
      // 2.369.8: "切换了style还没重启, 在菜单里给个重启按钮")
      const renderStyleRows = () => {
        dropdown.innerHTML = '';
        const pending = this._outputStylePending;
        // The restart row exists whenever THIS SESSION cannot take the change
        // live — the harness caps row AND the running wrapper's advert, never a
        // backend id (2.369.58: gating on caps alone left every codex session
        // that predates the live switch with a refusal, no restart row, and an
        // invisible saved pick).
        if (!styleAppliesLive(caps, this._responseStyleLive) && this._onRestartSession && pending !== undefined && (pending || '') !== (this._outputStyle || '')) {
          const go = document.createElement('div');
          go.className = 'chat-status-dropdown-item chat-status-restart-row';
          go.textContent = '\u27F3 ' + t('Restart now to apply (Terminate + Resume)');
          go.onclick = (ev) => { ev.stopPropagation(); dropdown.remove(); this._onRestartSession(); };
          dropdown.appendChild(go);
        }
        for (const s of STYLES) {
          const item = document.createElement('div');
          item.className = 'chat-status-dropdown-item' + ((s.v || '') === (this._outputStyle || '') ? ' active' : '');
          item.textContent = s.label;
          item.onclick = (ev) => {
            ev.stopPropagation();
            this._onConfigChange?.({ outputStyle: s.v || null });   // survives the next resume either way
            if (styleAppliesLive(caps, this._responseStyleLive)) {
              // LIVE: ASK the running agent. Nothing is claimed yet — the chip
              // wears the pending pick and the SUCCESS TOAST fires on the
              // server's `response-style-updated` echo (chat-view), because the
              // switch can still be refused ('style-wrapper-old') and the old cut
              // toasted success right on top of that refusal (r2 review).
              this._ws?.send({ type: 'set-response-style', sessionId: this._sessionId, style: s.v || '' });
              this._outputStylePending = s.v || '';
            } else {
              this._outputStylePending = s.v || '';                 // the chip shows the saved-but-not-yet-live pick
              showToast(s.v ? t('Response style \u201c{v}\u201d applies on the next resume', { v: s.v }) : t('Response style cleared \u2014 applies on the next resume'));
            }
            renderStyleRows();                                      // keep the menu open — the restart row just appeared
            this.render();
          };
          dropdown.appendChild(item);
        }
        const note = document.createElement('div');
        note.className = 'chat-status-dropdown-note';
        note.textContent = styleAppliesLive(caps, this._responseStyleLive)
          ? t('This agent applies a style change to the running session, from its next turn.')
          : caps.live
            ? t('This session\u2019s agent started before live style switching \u2014 restart it to apply a change.')
            : t('A running session cannot change style \u2014 the CLI only reads it at startup.');
        dropdown.appendChild(note);
      };
      renderStyleRows();
      return;
    }

    const effortEl = e.target.closest('.chat-status-effort');
    if (effortEl) {
      e.stopPropagation();
      const dropdown = showDropdown(effortEl);
      if (!dropdown) return;
      // THE MODEL / EFFORT VERDICT (lane lg-providers, 主开发 r5749): a model whose own slug fixes its effort has NO second control —
      // the menu says the level as a fact (no pick); a model that takes none says so (src/effort-verdict.js)
      {
        const fx = effortVerdictFor(this._backend, { model: this._servedModel || this._statusModel || '' });
        if (fx.kind !== 'choose') {
          const item = document.createElement('div');
          item.className = 'chat-status-dropdown-item chat-status-fact';   // a fact, not a pick (never the menus' «loading» dim)
          item.textContent = fx.kind === 'fixed' ? t('{level} — set by the model', { level: effortFace(fx.fixed, tc) }) : t('Set by the model');
          dropdown.appendChild(item);
          return;
        }
      }
      const pickE = (effort, label) => {
        this._ws.send({ type: 'set-effort', sessionId: this._sessionId, effort });
        // Mid-session picks persist as this session's per-session config, so
        // the NEXT resume starts with the same effort (user-requested).
        this._onConfigChange?.({ effort: effort || null });
        // Optimistic — claude never reports effort back (apply_flag_settings is
        // success-blind); codex confirms via turn_context on the next turn.
        this._statusEffort = effort || '';
        // …and the ORIGIN is now this pick (B-6b6d). The server re-authors it
        // too (ws set-effort), but the tooltip must not keep saying "carried
        // over from this conversation's last turn" about a value the user just
        // changed by hand — the same client/server pair as the chip value.
        this._spawnOrigin = { ...(this._spawnOrigin || {}), effort: 'chosen' };
        this.render();
      };
      const addItems = (levels) => {
        for (const lv of levels) {
          const item = document.createElement('div');
          item.className = 'chat-status-dropdown-item' + ((lv.value || '') === (this._statusEffort || '') ? ' active' : '');
          item.textContent = lv.label;
          item.onclick = (ev) => { ev.stopPropagation(); dropdown.remove(); pickE(lv.value); };
          dropdown.appendChild(item);
        }
      };
      if (uiRow(this._backend).effortLevels === 'model-catalog') {
        // Effort levels are MODEL-SPECIFIC since GPT-5.6 (sol/terra go up to
        // ultra, luna to max, older models stop at xhigh) — prefer the current
        // model's reported levels from the models cache, fall back to the union
        // of all models, then to the classic ladder if the fetch fails.
        const codexLadder = (levels) => [{ value: '', label: t('Auto (model default)') },
          ...levels.map(v => ({ value: v, label: effortLabel(this._backend, v, { model: this._statusModel || '' }) }))]; // 'ultra' carries its delegation hint when the served model reports it; a level our table has no words for, the CLI's own (B-0444 H7)
        const loading = document.createElement('div');
        loading.className = 'chat-status-dropdown-item chat-status-dim';
        loading.textContent = t('Loading…');
        dropdown.appendChild(loading);
        // B-0444: the conversation's OWN list — the home its CLI runs under (?session=); not a running conversation of this hub: the
        // harness's whole list (the JOIN of every home)
        fetch(`/api/available-models?session=${encodeURIComponent(this._sessionId || '')}`).then(r => r.json()).then(async data => {
          // r11618 F2: the conversation's own answer feeds the ladder only when its rows carry levels — another machine's rows and a
          // provider account's carry none: then the whole list, as the release read it
          if (!(Array.isArray(data?.models) && data.models.some(m => Array.isArray(m?.efforts) && m.efforts.length))) data = { models: (await fetch('/api/available-models').then(r => r.json()))?.[this._backend] || [], whole: true };
          if (!dropdown.isConnected) return;
          loading.remove();
          const models = (data.models || []).filter(m => m.id);
          if (data.whole === true) noteModelCatalog(this._backend, models); // per-model multiAgentEffort for the effort tooltip (2.369.62) — r11671 S1: the page's SHARED catalogue is noted from a WHOLE read alone; a conversation's own answer feeds its own ladder and nothing else
          const rank = ['minimal', 'low', 'medium', 'high', 'xhigh', 'max', 'ultra'];
          const cur = models.find(m => m.id === this._statusModel);
          let levels = (cur?.efforts?.length ? cur.efforts : [...new Set(models.flatMap(m => m.efforts || []))])
            .sort((a, b) => (rank.indexOf(a) + 1 || 99) - (rank.indexOf(b) + 1 || 99));
          if (!levels.length) levels = ['minimal', 'low', 'medium', 'high', 'xhigh'];
          addItems(codexLadder(levels));
        }).catch(() => {
          if (!dropdown.isConnected) return;
          loading.remove();
          addItems(codexLadder(['minimal', 'low', 'medium', 'high', 'xhigh']));
        });
      } else {
        // Async population: show a Loading row immediately (a bare empty box
        // reads as a dead click), and NEVER vanish on fetch failure — the
        // effort enum is stable, so fall back to THIS harness's seed ladder.
        // ASKED PER BACKEND (lane effort-menu-per-harness): the answer used to be
        // claude's for every backend, so an Antigravity conversation offered
        // ultracode — agy has no such level and the pick was dropped silently.
        const ladder = (levels, extras) => effortOptions(this._backend, levels, extras ?? uiRow(this._backend).effortExtras, { head: { value: '', label: t('Default (reset)') }, capitalize: false });
        const loading = document.createElement('div');
        loading.className = 'chat-status-dropdown-item chat-status-dim';
        loading.textContent = t('Loading…');
        dropdown.appendChild(loading);
        fetch(`/api/session-options?backend=${encodeURIComponent(this._backend || 'claude')}`).then(r => r.json()).then(data => {
          if (!dropdown.isConnected) return;
          loading.remove();
          // "ultracode" isn't an effortLevel — it's a separate mode (xhigh +
          // dynamic-workflow orchestration) claude DECLARES (ui.effortExtras);
          // the server answers it gated on the CLI, for claude only, appended
          // after the levels the way the CLI's own /effort UI does. The adapter
          // wires it via the ultracode settings key, not effortLevel.
          addItems(ladder(data?.effortLevels?.length ? data.effortLevels : effortSeedLevels(this._backend), data?.effortExtras));
        }).catch(() => {
          if (!dropdown.isConnected) return;
          loading.remove();
          addItems(ladder(effortSeedLevels(this._backend)));
        });
      }
      return;
    }

    // Model click -> dropdown (mid-session model switch)
    const modelEl = e.target.closest('.chat-status-model');
    if (modelEl) {
      e.stopPropagation();
      const dropdown = showDropdown(modelEl);
      if (!dropdown) return;
      const backend = this._backend || 'claude'; // the real id — META/model lists are per backend since P4
      const pick = (model) => {
        // ONE WAY TO PRESS (round 13): master's pick on every page — shown and saved at once; its id rides the frame (the answer names
        // it); only an id the hub's door accepts is shown or saved (round 11 — the door's own rule, model-providers namedModel)
        const reqId = this._pressId(), named = !!namedModel(model);
        // (BEFORE the frame leaves — its answer may come back inside the send)
        if (named) this._lastPick = model;   // the API's refusal of it is said once by this page (round 15)
        // a live session's facts stand (round 14): a frame in flight never overwrites this press; until its answer the pick is judged
        // against the served model master's page knows (_syncServed)
        if (named && (this._askSeq || this._servedSeq)) this._pressAt = { ask: this._askSeq, reqId };
        this._ws.send({ type: 'set-model', sessionId: this._sessionId, model, reqId });
        if (!named) return;
        // changing the model while LOCKED re-targets the lock (A4 sub-item:
        // the tooltip kept naming the old target while the server retried the
        // new one) — the server's retarget branch does the same with data.model
        if (this._modelLocked) this._lockedModel = model;
        // CHANGING THE MODEL JUDGES THE EFFORT AGAIN (lane lg-providers, 主开发 r5749 (3)): an effort the new model does not take falls
        // to automatic here too (the hub drops it before the model reaches the CLI and says why) — the saved pair never carries it
        // into the next resume
        const reEffort = this._statusEffort ? effortVerdictFor(this._backend, { model, effort: this._statusEffort, asHub: true }) : null;   // r5979 (d): cleared only where the hub resets
        if (reEffort && reEffort.changed) { this._statusEffort = ''; this._onConfigChange?.({ effort: null }); }
        this._onConfigChange?.({ model, ...(this._modelLocked ? { lockModel: model, lockContext: contextOf(model) || undefined } : {}) });   // B-6c55: the pick IS the ask — its [1m] (or none) beside the lock, also where no server answers
        // optimistic; the CLI's own confirmation (set_model echo / codex
        // turn_context) overwrites this with the RESOLVED id
        this._statusModel = model;
        this.render();
      };
      const addModelItems = (models, via = pick) => {
        for (const g of menuGroups(models, t)) {   // 主开发 r15580: what the build in use stated above, VibeSpace's own list under one heading
          if (g.head) {
            const head = document.createElement('div');
            head.className = 'chat-status-dropdown-item chat-status-dim chat-status-models-head';
            head.textContent = g.head;
            head.onclick = (ev) => ev.stopPropagation();   // words, not a row: a press on them picks nothing and keeps the menu
            dropdown.appendChild(head);
          }
          for (const m of g.rows) {
            const item = document.createElement('div');
            item.className = 'chat-status-dropdown-item' + (m.stated ? ' chat-status-model-stated' : '') + (m.id === this._statusModel ? ' active' : '');
            item.textContent = modelLabelWords(m, t) || m.id;
            item.dataset.model = m.id;
            item.onclick = (ev) => { ev.stopPropagation(); dropdown.remove(); via(m.id); };
            dropdown.appendChild(item);
          }
        }
        const custom = document.createElement('div');
        custom.className = 'chat-status-dropdown-item chat-status-model-custom';
        custom.textContent = t('Custom\u2026');
        custom.onclick = async (ev) => {
          ev.stopPropagation(); dropdown.remove();
          const v = await showInputDialog({ title: t('Set model'), label: t('Model ID or alias'), confirmText: t('Set') });
          if (v && v.trim()) via(v.trim());
        };
        dropdown.appendChild(custom);
      };
      // q-053 §3 (lane models-at-session): THIS conversation's provider's list — its account's (a pooled one: the member it
      // bills now). The head names the provider and where its rows come from; a pick is RE-RESOLVED against that provider
      // (an alias lands on its row's id; an id it does not serve is refused by name, never sent); none ⇒ ONE line + its door.
      let repaintLine = null; // the drawn menu's report line (lane agy-models-report): an unchanged answer repaints it alone
      // round 2 law E, the chat's half: the conversation's model that the list does not have is KEPT, marked, said — the same words as the New
      // Session field; pressing it changes nothing
      const addHeld = (words) => {
        if (!words) return;
        const held = document.createElement('div');
        held.className = 'chat-status-dropdown-item active chat-status-models-held';
        held.textContent = words;
        held.onclick = (ev) => { ev.stopPropagation(); dropdown.remove(); };
        dropdown.appendChild(held);
      };
      // THE LINE of whose list this is, one per drawing of the rows; another machine is said by its NAME, which this page may not have read yet, or
      // read before it changed: asked for (names that are fresh are answered at once), and the line said again
      const linePainter = (by) => {
        let repLine = null, last = null;
        const paint = (r) => {
          last = r;
          const line = reportLine(r, { t, ago: (ts) => agoWords(ts, t), harness: by, machine: r && r.host ? this._app?.hostName?.(r.host) || r.host : '' });
          if (!line) return;
          if (!repLine) { repLine = document.createElement('div'); dropdown.appendChild(repLine); }
          repLine.className = 'chat-status-dropdown-item chat-status-dim chat-status-models-src' + (line.tone === 'warn' ? ' chat-status-models-src-warn' : '');
          repLine.textContent = line.text;
          return line;
        };
        repaintLine = (r) => { if (dropdown.isConnected) paint(r); };
        return (r) => {
          const line = paint(r);
          if (line && r.host) this._app?._ensureHostNames?.()?.then?.(() => { if (dropdown.isConnected && repLine && repLine.isConnected) paint(last); }).catch?.(() => { });
          return line;
        };
      };
      const providerItems = (data) => {
        const p = data.provider, rep = data.report;
        if (p) {
          const src = sourceOf(p);
          const head = document.createElement('div');
          head.className = 'chat-status-dropdown-item chat-status-dim chat-status-provider';
          head.dataset.provider = p.id;
          // a machine whose program was not asked: whose list it is stands in the line below, never «Listed by …» here
          head.textContent = rep && rep.host && rep.asked === false ? t(p.label) : `${t(p.label)} \u00b7 ${t(src.key, { ...src.params, harness: src.params.harness ? (getBackendMeta(src.params.harness)?.label || src.params.harness) : '' })}`;
          dropdown.appendChild(head);
        }
        if (data.empty) {
          const none = document.createElement('div');
          none.className = 'chat-status-dropdown-item chat-status-models-none';
          none.textContent = t(MENU_EMPTY);
          none.onclick = (ev) => { ev.stopPropagation(); dropdown.remove(); if (data.account) openAccountModelsDialog({ accountId: data.account.id, name: data.account.name }); };
          dropdown.appendChild(none);
          return;
        }
        // lane agy-models-report: a CLI that reports its own models — ONE line says whose list this is (and a failure's door)
        const by = rep ? (rep.by || data.backend) : '';
        const paintLine = linePainter(by);
        if (rep && paintLine(rep)?.door === 'sign-in') {
          const si = document.createElement('div');
          si.className = 'chat-status-dropdown-item chat-status-models-signin-row';
          si.textContent = signInLabel(t, by);
          si.onclick = (ev) => { ev.stopPropagation(); dropdown.remove(); window.dispatchEvent(new CustomEvent('vs-cli-models-sign-in', { detail: { backend: data.backend, account: rep.account } })); };
          dropdown.appendChild(si);
        }
        addHeld(heldChoice(rep, data.models, this._statusModel, { t, harness: by }));
        addModelItems(data.models.filter(m => m.id), (want) => {
          const r = resolvePick(p, want);
          if (!r.ok) { showToast(t('{provider} does not serve the model “{model}”', { provider: t(p.label), model: want }), { type: 'error' }); return; }
          pick(r.model);
        });
        if (opensFor(rep)) { // the explicit row — the menu stays open: the CLI's answer redraws it (the dirty re-read below)
          const rf = document.createElement('div');
          rf.className = 'chat-status-dropdown-item chat-status-models-refresh';
          rf.textContent = refreshLabel(t, by);
          rf.onclick = async (ev) => {
            ev.stopPropagation();
            let r = null;
            try { r = await fetch('/api/cli-models/refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ backend: data.backend, account: rep.account }) }).then((x) => x.json()); } catch { r = null; }
            if (!r || !r.ok) { showToast(refusalText(r, t, by), { type: 'error' }); return; }
            if (dropdown.isConnected) paintLine({ ...rep, listing: true });
          };
          dropdown.appendChild(rf);
        }
      };
      // #6 model LOCK v2: record a TARGET model — the server re-pins it at
      // every turn end where the served model drifted, so a safety-reroute
      // completes its turn on the fallback but every subsequent turn retries
      // the original (the user's '总是变成opus 4.8' fix). Claude only — codex
      // has no fallback mechanism (a toggle would falsely imply protection).
      if (this._lockRowOffered()) {
        const lockItem = document.createElement('div');
        lockItem.className = 'chat-status-dropdown-item' + (this._modelLocked ? ' active' : '');
        lockItem.classList.add('chat-status-dropdown-lock');
        lockItem.innerHTML = (this._modelLocked ? UI_ICONS.unlock : UI_ICONS.lock) + '<span>' + escHtml(this._modelLocked ? t('Unlock model') : t('Lock to this model (auto-retry after fallback)')) + '</span>';
        lockItem.onclick = (ev) => {
          ev.stopPropagation(); dropdown.remove();
          const nowLock = !this._modelLocked;
          if (nowLock && !this._statusModel) { showToast(t('Model not reported yet — send a message first, then lock'), { type: 'error' }); return; }
          this._modelLocked = nowLock;
          this._lockedModel = nowLock ? (this._statusModel || null) : null;
          // v2: the lock records a TARGET model — the server re-pins it after
          // any fallback at turn end. No set-model is issued at lock time.
          this._ws.send({ type: 'set-model', sessionId: this._sessionId, lock: nowLock, lockModel: nowLock ? (this._statusModel || undefined) : undefined });
          // Persist the target as the session's model config too, so a resume
          // spawns on it and the lock re-arms with the right target.
          this._onConfigChange?.({ modelLock: nowLock, lockModel: nowLock ? this._statusModel : undefined, ...(nowLock && this._statusModel ? { model: this._statusModel } : {}), ...(nowLock ? {} : { lockContext: undefined }) });   // B-6c55: an unlock clears the fact (the server's frame names a Lock's)
          this.render();
        };
        dropdown.appendChild(lockItem);
        const sep = document.createElement('div'); sep.className = 'chat-status-dropdown-sep'; dropdown.appendChild(sep);
      }
      // Loading row while the model list fetches; on failure fall back to the
      // CLI alias ladder (+ Custom\u2026) instead of silently vanishing.
      const loading = document.createElement('div');
      loading.className = 'chat-status-dropdown-item chat-status-dim';
      loading.textContent = t('Loading\u2026');
      dropdown.appendChild(loading);
      // lane agy-models-report (E1, round 2 law G): the menu's GET first (it never lists), THEN — only for a report of THIS
      // machine's CLI (opensFor: another machine's is not read, nothing is sent; any other harness has no report) — THIS
      // OPENING, the person's act: ONE POST, the server's door keeps the floors; a listing it started reads «Asking …». The
      // re-read after the CLI answered (the dirty push) rebuilds the rows only when a row changed — the field's rule.
      const menuUrl = `/api/available-models?session=${encodeURIComponent(this._sessionId || '')}`;
      let rowEls = [], drawnSig = null;
      const sigOf = (d) => `${rowsSig(d)}|${this._statusModel || ''}|${d?.report?.lastError?.code === 'signed-out' ? 'door' : ''}`;
      const drawRows = (data) => { const before = new Set(dropdown.children); providerItems(data); rowEls = [...dropdown.children].filter((c) => !before.has(c)); drawnSig = sigOf(data); };
      fetch(menuUrl).then(r => r.json()).then(async data => {
        // not a running conversation of this hub (or an older one): the harness's whole list, as before
        if (!Array.isArray(data?.models)) data = await fetch('/api/available-models').then(r => r.json());
        if (!dropdown.isConnected) return;
        loading.remove();
        if (Array.isArray(data?.models) && (data.report || data.pushed)) {   // B-0444: a list of the conversation's home is re-read on the push too
          if (this._modelMenuDirty) window.removeEventListener('vs-available-models-dirty', this._modelMenuDirty);
          const onDirty = (ev) => {
            if (!dropdown.isConnected) { window.removeEventListener('vs-available-models-dirty', onDirty); return; }
            if (ev.detail?.backend !== data.backend) return;
            fetch(menuUrl).then(r => r.json()).then((d2) => {
              if (!dropdown.isConnected || !Array.isArray(d2?.models)) return;
              if (sigOf(d2) === drawnSig) { if (d2.report) repaintLine?.(d2.report); return; } // no row changed: the line only
              for (const c of rowEls) c.remove();
              drawRows(d2);
            }).catch(() => { });
          };
          this._modelMenuDirty = onDirty;
          window.addEventListener('vs-available-models-dirty', onDirty);
        }
        if (!Array.isArray(data?.models)) {   // that whole list: the same line and the same two rules as a running conversation's menu (主开发 r15579 (3), (4))
          const host = this._getWorkflowIds()?.host || '', all = (data?.[backend] || []).filter(m => m.id), rows = host ? rowsElsewhere(all) : all;
          const rep = wholeReport(data?.reports, backend, host);
          if (rep) { linePainter(rep.by)(rep); addHeld(heldChoice(rep, rows, this._statusModel, { t, harness: rep.by })); }
          return addModelItems(rows);
        }
        drawRows(data);
        if (opensFor(data.report)) {
          fetch('/api/cli-models/open', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ session: this._sessionId || '' }) })
            .then((x) => x.json()).then((o) => { if (o && o.listing) repaintLine?.({ ...data.report, listing: true }); }).catch(() => { });
        }
      }).catch(() => {
        if (!dropdown.isConnected) return;
        loading.remove();
        // per-backend offline fallback — a codex session must never list claude models
        addModelItems((getBackendMeta(backend)?.fallbackModels || []).map(id => ({ id })));
      });
      return;
    }

    // Permission mode click -> dropdown
    const el = e.target.closest('.chat-status-perm');
    if (!el) return;
    e.stopPropagation();
    const modes = this._permissionModes?.length ? this._permissionModes : ['default', 'acceptEdits', 'bypassPermissions', 'plan', 'auto'];
    const dropdown = showDropdown(el);
    if (!dropdown) return;
    const only = onlyLine(t, whoFacts(this._app, this._sessionId), { waits: this._pendingAsks.length > 0 }); if (only) dropdown.appendChild(only);   // (主开发 r19889: a person who took a helper for their own conversation put it into the mode that never asks)
    for (const mode of modes) {
      const item = document.createElement('div');
      item.className = 'chat-status-dropdown-item chat-status-perm-item' + (mode === this._statusPermMode ? ' active' : '') + (permissionModeDanger(this._backend, mode) ? ' danger' : '');
      // what it does, in the reader's words, and behind it the program's own word for it, VERBATIM and small (主开发 r19980; it stood first since 2026-11-14): «dontAsk» read alone sounds like «just do it». A mode this page has no words for is that word
      const said = permissionModeWords(this._backend, mode, t), note = permissionModeNote(this._backend, mode, t); if (note) item.title = note;
      if (said) { const words = document.createElement('span'); words.className = 'chat-status-perm-words'; words.textContent = said; item.appendChild(words); }
      const val = document.createElement('span');
      val.className = 'chat-status-perm-value';
      val.textContent = mode;
      item.appendChild(val);
      item.onclick = (ev) => {
        ev.stopPropagation();
        dropdown.remove();
        // Optimistic badge; the pre-switch value is kept so the server's
        // permission-mode-ack can revert cleanly when the CLI refuses
        // (bypassPermissions on a non-bypass-capable launch — 2.195.0).
        // Only the FIRST of rapid re-picks captures prev — a second pick
        // before the ack must not make "revert" restore the refused mode
        // (review-confirmed).
        if (this._permModePrev === undefined) this._permModePrev = this._statusPermMode;
        this._ws.send({ type: 'set-permission-mode', sessionId: this._sessionId, mode, by: this._pressBy });
        this._statusPermMode = mode;
        this.render();
      };
      dropdown.appendChild(item);
    }
    // WHAT WAS ALLOWED BEFOREHAND can be looked at from here (主开发 r19992): three who had never seen the page searched this menu for it. It stands in the conversation's Properties, and the press reads it there. No such line for a program that keeps no
    // rules to read, nor for a conversation of another machine: they lie there
    const mine = permissionRulesCaps(this._backend).source ? (this._app?.sidebar?._allSessions || []).find((x) => x && x.webuiId === this._sessionId) : null;
    if (mine && !mine.host) {
      const look = document.createElement('div');
      look.className = 'chat-status-dropdown-item chat-status-perm-rules';
      look.textContent = t('See what was allowed beforehand…');
      look.onclick = (ev) => { ev.stopPropagation(); dropdown.remove(); this._app.openSessionProps(mine, { section: 'rules' }); };
      dropdown.appendChild(look);
    }
    // B-b79a: from when on a pick holds, where the RUNNING wrapper says it (`modeFrom`, set by the chat view: an older one lives on over an update and does not keep it): the turn that runs goes on under its own
    const words = modeFromWords(this.modeFrom, t);
    if (words) {
      const note = document.createElement('div');
      note.className = 'chat-status-dropdown-note';
      note.textContent = words;
      dropdown.appendChild(note);
    }
    // row B-4492: how long a mode picked here holds, where the default extra args name one too (a history window starts nothing: nothing is said)
    const byHand = this._pickedByHand?.() || '', says = this._onRestartSession ? chipArgsSay(this._app?.settings, this._backend, { picked: byHand || this._statusPermMode || '', hand: !!byHand }) : '';
    if (says) { const note = document.createElement('div'); note.className = 'chat-status-dropdown-note chat-status-perm-args'; note.textContent = says; dropdown.appendChild(note); }
  }
}
