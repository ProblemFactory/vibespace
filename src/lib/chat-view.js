import { isScopedRefusal, whenRead } from './ws.js';   // 主开发 r11325 G2: the ONE test of a scoped refusal (re-exported below for the opening's waiter)
import { workflowNameFromAck, shortWorkflowName } from '../workflow-name.js';
import { quietOpenVerdict, teachVerdict, TAUGHT_KEY } from './artifact-auto-open.js'; // lane artifacts-auto-open-quiet: the doc's automatic open is quiet
import { agentUpdateDoor, agentUpdateAction, isAgentOld } from './agent-update-door.js';   // B-bd27: «Update its agent…» on the row that says a machine's agent is too old
import { copyText, escHtml, showToast, showConfirmDialog, keptHereWords, collectDroppedFiles, showImageOverlay, askInit, fetchJson, showContextMenu, onOutsidePress, hostsHeldWords, pagesListHeldWords, uiScale, toLayoutPx, lastPersonAct, driveAwayWords } from './utils.js';
import { installChatSeek } from './chat-view-seek.js';
import { installChatPicture } from './chat-picture.js';   // 主开发 r16897 (2a prime): the old cards stay while the reader's page is on its way
import { installChatFloor } from './chat-floor.js';   // E8 cut (ii): the hub's list may begin later than the conversation
import { installChatCleared, isClearedLine, beforeClearWords } from './chat-cleared.js';   // row B-8656: a chat that was cleared goes on with a new conversation
import { installChatPlace } from './chat-place.js';   // 主开发 r16897 (2a): where a reader stands, kept over a redraw
import { turnWaitStep, turnSeq } from '../desktop-switch.js'; // lane phone-take-photo r2/r3 (主开发 ①): the finished turn's mark, the same on every client, ended by the turn sequence (PURE)
import { metric, track } from './telemetry-client.js';
import { stripAnsi } from './highlight.js';
import { ChatMinimap } from './chat-minimap.js';
import { landedAway } from './agent-meta.js';   // 主开发 r13622 P2: the one reader of a fork that landed while the page was away
import { ChatSearch } from './chat-search.js';
import { ChatRenderers, toolDisplayName, formatSleepRemaining, formatSettleRemaining, isCompactSummaryText, resumeLoadingWords, resumeEndedWords, forkLoadNeverLanded, toUserHtml } from './chat-renderers.js';
import { fmtElapsed } from './subagent-card.js'; // lane agy-subagent-cards: a running subagent card's elapsed time
import { whoFacts } from './who-asks-view.js';   // who asks, on this chat's cards
import { liesOf, liesWords, leadHas, undecided, answerTo, answeredWords, onAnswers } from './lead-asks.js';   // …and what its lead has to do with it
import { wrapperWords, activityWords } from './notice-words.js';   // B-a134: a sentence the Codex wrapper sent as a code
import { sayWait } from './wait-words.js'; // B-f3d9 U2b (主开发 r10243 (2)): a wait's words — the running turn's age, the starts the stream showed
import { ChatInput } from './chat-input.js';
import { ChatStatusBar } from './chat-status-bar.js';
import { defaultArgsSay } from './mode-args-said.js';   // row B-4492: the default extra args name a permission mode too
import { UI_ICONS } from './icons.js';
import { t, tc } from './i18n.js';
import { undeliveredActsFor } from './undelivered-acts.js';   // B-5a4d root unit 3: the PURE rule of a «not delivered» chip's acts
import { confirmModel, drawnOf, filesOutcomeWords, pressRefusalWords, keptLineModel, keptOrderOf, putBackDoorWords, putBackPlanWords, putBackOutcomeWords } from './rewind-files-words.js'; // B-437e U3: the files tier's page (PURE)
import { beforeSwitchConfirmWords, beforeChainConfirmWords } from './file-checkpoints-words.js';   // row B-437e U1: a message from before the files switch took effect
import { pressVerdict } from './press-arm.js'; // B-ef04: a card row that opens a conversation counts a press only on what sat still
/** B-ef04: the transcript's rows that OPEN A CONVERSATION — a channel card's row, a peer's name — a press on one that the list just
 *  moved under a still pointer is refused */
const MOVED_PRESS_ROWS = '.chat-channel-touch, .chat-peer-name';
/** the cure: a row by a KEY that outlives a re-render — a channel row's own key, else its record and its words (a peer's name is
 *  rebuilt by innerHTML when its message re-renders) — so no node is kept and a redrawn row is the same row */
const pressKeyOf = (row) => (!row ? null : row.dataset?.key ? 'k:' + row.dataset.key : 'm:' + (row.closest?.('[data-msg-id]')?.dataset?.msgId || '') + '|' + (row.textContent || ''));
import { stampAt as when, num, span, stampSpan, clockOf, dateOf, dayAndTime } from './page-time.js';
import { reaskNext, retryAtOf, endsNotFound } from './history-reask.js';
import { readMark, mayBe } from '../to-user.js';
import { lettersOnto } from '../letters.js';   // PURE (row B-f955): letters more on an open card
import { HISTORY_FLOOR } from '../history-at.js';   // E8 cut (ii): the hub's list may begin later than the conversation (src/server/history-floor.js)
import { COPY_STANDS, COPY_ASK_MS } from './history-reask.js';   // B-1309 step A: a window drawn from a copy that stands still
import { readerKindOf, readerFinal, readerAskWords, readerLineWords, oldCopyWords } from './reader-words.js'; // row B-422c (r3077): the reader's refusal in the words of the cause it has // row B-422c (r1461): the page's re-ask of a history «not loaded» — PURE // lane ui-language: the ONE formatter of a time / number a person reads
import { valueWord } from './value-words.js'; // lane ui-language: the message details' stored values in words (the walk's chat-core-4)
import { SignInCard } from './signin-card.js'; // lane door-signin-card: the humane sign-in card (chat / tour / Manage agents)
import { waitingTurnOf, signinWallOf } from '../signin-model.js'; // PURE (lane door-signin-fixes): the turn waiting at the wall; which wall a death gets
import { folderLine, restartWithThem } from './folder-ask.js'; // row B-d4c0: a chat that runs without what its folder brings says so
import { isAgentMemoryPath, effortDisplay, getBackendMeta, backendFeatureCaps, noteMemoryPaths, initHealthIssues, initFrameOf, notificationDeliveryFor, billingRow, viewIdFor, legacyIdFor, BACKEND_META } from './agent-meta.js';
import { forkCutOf } from './fork-dialog.js';
import { rewindPointOf, newestSeenOf, inSaidOrder, isSummary, rewindPlanOf, rewindAnswerOf, REWIND_LIFE_MS, POINT_FIELDS, REWIND_REQUEST_PREFIX, textOf } from '../rewind-door.js'; // PURE (B-437e): the rewind door's static half + its plan (the confirm's count)
import { registerCommand, registerKeybinding, runCommand, hasCommand } from './contributions.js';
// The verb list a wrapper that publishes a queue WITHOUT naming verbs serves —
// the SAME array the server maps a verb-less sidecar onto (src/server/
// wrapper-files.js). Imported, never re-typed: the two ends disagreeing about
// "no list" is the bug this constant now prevents.
import { LEGACY_QUEUE_VERBS, worktreeLatchWrite, capsOf, doorCapsOf } from '../backend-caps.js'; // doorCapsOf: the doors' caps — ONE derivation with the server's typing path (lane reply-door-follows-enter)
import { mcpParts, messageKind, foldToggleFor, countKinds, runSummaryLabel, foldPassMode, machineCardOf, machineRunPart, splitRuns, machineCompact, commandHeadWords } from './chat-run-summary.js';
import { assistantNoteOf } from './chat-run-summary.js'; // lane S3: a run's note members say which note they were
import { conversationKeys } from '../outbox-chip.js'; // PURE (lane outbox-session-chip): the ids this conversation drafts under — the filter's keys
import { onOutbox, conversationOutbox } from './outbox-feed.js'; // lane outbox-session-chip: the client's Outbox rows (message proposals + API calls) and the chip's ONE verdict over them
import { moveVerdict, queueRowSteerable, queueRowOwn } from '../queue-chips.js'; // PURE (lane midturn-order): a server move, seen from the window this view holds; B-f3d9 U3's follow (主开发 r10778): THE ONE GATE of a steer, the chip's and the strip's
import { turnPreviewOf, wordsBack } from '../assistant-note.js'; // PURE (B-40f8): THE preview of a user turn — the server's turnMap builders read the same rule; a message's words as a rewind gives them back
import { collabTrafficStats, collabHeadText, collabRunPart, subAgentStreamLabel } from '../collab-row.js';
import { TEXT_WINDOW } from '../text-window.js';
import { chatSaid } from './chat-said.js';   // the talk alone, in the place of the list (row B-5418)
import { createWaits, wordsOfMessage } from './chat-waits.js'; // 主开发 r19146: what a person sent and no program has yet
import { createConnectionNotice } from './connection-notice.js'; // a connection state is ONE live notice (lane connection-notice-once)
import { keepEnd, AT_END_PX, HAND_MS } from './chat-end.js'; // B-7b3d: a view that stands at its end stays there when the list's box or a line of the page's own takes the room
import { timeOn } from './owner-facts.js'; // the notice's time is the owner's clock: 24-hour, the page's zone (src/when-words.js)
import { attachSlab, pageSeen } from './view-visibility.js'; // perf r1: which slab an attach asks for // PURE: the attach slab's numbers (the rescue's harm bound reads maxRecords)
import { heldText } from './jobs-layout.js';
import { resumeAccountBar, runStandsBar, barStands, redrawBar } from './resume-account-bar.js'; // lane resume-account-door: the pinned account cannot serve ⇒ the bar says so, with its two doors
import { browserFactWords } from '../browser-fact.js'; // lane S2: THE words of THE browser fact (the chip prints them, never its own)
import { agentCommandText } from '../agent-tool-rules.js'; // lane run-fold-channel-compact: a compact card's head names its command (touch-chip-cause r3: an argv call's head is its script's)
import { createCardTraceLoader } from './browser-trace-view.js'; // agent browser P5 (§4.5 / D35): the tool card's action trace
import { createChannelTouchView, openTouchRow, rowProposalWords } from './channel-touch-view.js'; // §26 (B-099e): the conversations an agent read / drafted, as rows on the tool card + the status-bar chip
import { serviceOpenSpec, publishArtifacts } from './artifact-card.js'; // lane artifacts-services(-url): a service row's link (the server's ladder: published forward, else this instance's proxy)
import { requestPhrases } from '../command-words.js'; // PURE (lane door-healthy-chat): the waiting line's plain question
import { byHandOf } from '../saved-mode.js'; // PURE CJS (row B-4e07): the mode a conversation starts in, where it was picked by hand
import { stallVerdict, waitingOnUser } from '../turn-state.js'; // PURE (lane parked-ask-stall): the delivery-stall verdict + "is the turn waiting on the user"
import { hasPendingHelperAsk, askState, isWaiting, answerRefusalWords, isCallError } from '../helper-ask.js'; // PURE (lane S1): a helper's permission ask — the fold rule + the waiting chip's words
import { endedWaitLine } from './wake-grant-rows.js'; // the manager design's piece 7: an ended window's «n notices are waiting»
import { stoppedWhyFor, stoppedWhyText, exitedLineOf, readOnlyNote, stoppedReasonFor, i18nParams } from './stopped-why.js'; // lane dead-socket-keeps-chat-meta: the read-only window says why its session stopped
import { fineScrollEntry, pushFine, FINE_SCROLL_MS } from './scroll-forensics.js'; // lane run-open-jump (B-a7a9): the FINE scroll trace after a run toggle / the ↓ (PURE)
import { NeedsCards, hiddenRecord } from './chat-needs-card.js'; // lane chat-needs-you-card: this conversation's own For-you items as cards in its chat + the «waiting for you · N» chip
import { endLineWords } from './left-behind-line.js'; // B-69a7: a press's outcome said in place (the line never grows)
import { wordOf } from './conv-now.js'; // row B-5418: what it does now, by the one word of every place
import { askUntilFound } from './usage-ledger-note.js'; // B-54e3: a message the usage ledger does not hold yet is asked for again while its popup is open
import { badgeTail } from './account-tails.js'; // B-ba7d: the badge carries no key tail — the person's read does (by account id)
import { lateFocus, openClock, PAGE_START, asksByItself, itselfWord, owe } from './late-focus.js'; // B-c87d: the rewind answer's focus goes through THE door (the keyboard stays where the person last put it)
const REWIND_FILES_ASK_MS = 20000;     // B-437e U3: the files dry run's bound (the door's own: its dry run 15 s + the file times 5 s)
const REWIND_ROW_WAIT_MS = 12000;      // …and in front of it, for a message whose row is on its way, the hub's wait for that row (src/server/short-load.js WAIT_MS)
const LOOK_TURN_ASKS = 3;   // 主开发 r14036 (round 323's word): a look card's record is asked again at three turn ends at most — a long cell's line lands within a turn or two
const REWIND_FILES_PRESS_MS = 150000;  // the files press's (the keep 60 s, the dry run again, the press 60 s)

// lane lg-recovery (主开发 r3103 (4)): the hub's sub-agent refusals BY THEIR CODE (src/server/subagent-transcript.js `said`,
// src/ws-handler.js) — worded here, through the page's translation; every code the hub sends has its row (test-subagent-transcript ⑫)
const SUBAGENT_REFUSED = {
  'sid-shape': () => t('its conversation id is not one the CLI gives (a UUID)'),
  'agent-shape': () => t('its agent id is not one the CLI gives (letters, digits, _ and -)'),
  'no-conversation': () => t('no conversation was named for this agent'),
  'other-harness': (v) => t('its parent is a {harness} conversation, and no Claude Code sub-agent log is kept for it here', { harness: String(v.harness || '') }),
  'root-late': (v) => t('the projects folder did not answer within {s} s', { s: String(v.s ?? '') }),
  'folder-late': (v) => t('the folder {name} did not answer within {s} s', { name: String(v.name || ''), s: String(v.s ?? '') }),
  'root-out': () => t('the projects folder did not answer (a look there is still out)'),
  'folder-out': (v) => t('the folder {name} did not answer (a look there is still out)', { name: String(v.name || '') }),
  'walk-unfinished': (v) => t('the walk of the projects folder did not finish within {s} s (it goes on: ask again)', { s: String(v.s ?? '') }),
  'meta-late': (v) => t('its meta file ({file}) did not answer within {s} s', { file: String(v.file || ''), s: String(v.s ?? '') }),
};

// B-12e0 (主开发 r7937): a sub-agent transcript the hub could not hold whole is shown IN PART — its newest part — and SAID here (the hub's
// `loadPart`, src/server/subagent-transcript.js partSaid): never an empty viewer, never «no messages»; and the records never shown because
// each alone is longer than the reader takes in one step
function subagentPartWords(p) {
  if (!p || typeof p !== 'object') return '';
  const words = [];
  if (p.why) words.push(t('Only the newest part of this agent’s log is shown ({shown} MB of {total} MB) — the rest is too large to show here.', { shown: String(p.shownMb ?? ''), total: String(p.totalMb ?? '') }));
  if (p.skipped && Number(p.skipped.n) > 0) words.push(t('Records of this agent’s log not shown, each too large to show here: {n} ({mb} MB).', { n: String(p.skipped.n), mb: String(p.skipped.mb ?? '') }));
  return words.join(' ');
}

// Agent-memory paths: the claude init frame's own `memory_paths` when the
// session declared them, the per-backend BACKEND_META regexes otherwise
// (agent-meta.js owns both halves — see isAgentMemoryPath). The PATH
// identifies memory content regardless of which session's file op touches it.
const isMemoryPath = (fp) => isAgentMemoryPath(fp);

// ── THE STEER CHORD (2026-09-07 owner ask: "顺便加入一个queue的快捷键,
//    不支持queue的就不显示") ───────────────────────────────────────────────
// A CONTRIBUTED command, not a private handler: plugins can see it, rebind it
// and run it (contributions.js §Ph1), and the composer's own Alt+Enter routes
// through the SAME id, so there is exactly ONE definition of what the chord
// does. The command is registered ONCE for the app — registerCommand rejects a
// duplicate id BY DESIGN, so a per-view registration would throw on the second
// chat window; the per-view part is the KEYBINDING, which carries the view's
// AbortSignal and a `when` that scopes the chord to the window the keystroke
// happened in.
export const STEER_NOW_COMMAND = 'chat.steerNow';
// …and its twin where the second key HOLDS (lane claude-steer-inject — the owner's ruling «A»: on a Claude conversation
// plain Enter hands the message to the running turn, Alt+Enter keeps it until the turn ends). Two commands, two
// mutually exclusive `when`s on the one chord: each id says exactly what it does.
export const HOLD_NOW_COMMAND = 'chat.holdNow';
// Every MOUNTED ChatView, so a document-level keystroke can find the view it
// belongs to (the dispatcher's ctx is app-wide: `{ app, event }`). Entries are
// added at construction and removed in dispose() — a Set of live views, never
// a "last focused" guess.
const LIVE_CHAT_VIEWS = new Set();

/** The view a command invocation is about: an explicit `ctx.view` (the
 *  composer route hands itself in) or the mounted view whose container
 *  contains the keystroke's target. Null when neither answers — a chord
 *  pressed outside every chat window does nothing, loudly to nobody. */
function steerTargetView(ctx) {
  if (typeof ctx?.view?.steerComposerText === 'function') return ctx.view;
  const target = ctx?.event?.target;
  if (!target) return null;
  for (const v of LIVE_CHAT_VIEWS) {
    if (v._disposed) continue;
    try { if (v._container?.contains?.(target)) return v; } catch { }
  }
  return null;
}

if (!hasCommand(STEER_NOW_COMMAND)) {
  registerCommand({
    id: STEER_NOW_COMMAND,
    // B-f3d9 follow (主开发 r10099 (4)): the words follow the harness's fact — where its steer is a stop, the title says the stop
    title: (ctx) => (steerTargetView(ctx)?._steerStops?.() ? t('Send now — stops the running turn and sends this first') : t('Send now — inject into the running turn')),
    icon: UI_ICONS.bolt,
    // `when` gates SURFACES (the keybinding); runCommand never consults it, so
    // a plugin calling it on a harness that cannot steer gets the same honest
    // no-op the composer would give.
    when: (ctx) => !!steerTargetView(ctx)?._canSteerComposer(),
    run: (ctx) => steerTargetView(ctx)?.steerComposerText() ?? false,
  });
}
if (!hasCommand(HOLD_NOW_COMMAND)) {
  registerCommand({
    id: HOLD_NOW_COMMAND,
    title: () => t('Queue it until the turn ends'),
    icon: UI_ICONS.clock,
    when: (ctx) => !!steerTargetView(ctx)?._canHoldComposer(),
    run: (ctx) => steerTargetView(ctx)?.holdComposerText() ?? false,
  });
}

// How long a just-un-hidden (desktop-resumed) chat window is treated as
// "still re-measuring": every AUTOMATIC paging trigger no-ops and the pinned
// re-tail is re-asserted at the end. Sized from the inc-mtq5bpjt-0o0n capture,
// where the resume bounce ran +366…+602 ms after the desktop-preview click.
const RESUME_SETTLE_MS = 1200;
// The pinned re-tail runs just AFTER the settle expires; the settle window
// carries the same slack so the scroll handler cannot decide (and unpin) in
// between — an input-less re-measure landing in that gap used to strand the
// window in history for good.
const RESUME_RETAIL_SLACK_MS = 40;
// The pinned re-tail is a bounded SERIES, not a one-shot cliff (round-2
// verifier's minor, reproduced 3/3): the re-measure keeps producing input-less
// displacement after the settle expires — a scrollTop=0 injected at resume
// +1400ms unpinned the window and stranded it, and +1240/+1280 only survived
// because _forceScrollToBottom's 10-frame chain happened to still be running.
const RESUME_RETAIL_AT_MS = [RESUME_SETTLE_MS + RESUME_RETAIL_SLACK_MS, 2000];
// …and for that whole horizon an atBottom→false transition with NO scroll or
// navigation since the resume is DISPLACEMENT, not intent: the unpin itself is
// gated on positive evidence, exactly like the paging gates. 2.8s = past the
// last re-tail rung (2000) with room for the re-measure's own tail — the
// displacement the rungs cannot catch is exactly the one that arrives BETWEEN
// them, so the evidence gate must outlive them.
const RESUME_DISPLACEMENT_MS = 2800;
// THE EPOCH RESET'S STAGGER (2.338.0, kept) and the cap on the ops held for it
// (B-63f1 ②): the rebuild after a server restart is deferred 0–500 ms so N
// windows rebuild in N tasks; the ops of that window are queued and drained
// after the slab. A queue past the cap poisons the watermark (the next attach
// rebuilds from the full rung) rather than dropping a card silently.
const RESET_JITTER_MS = 500;
const RESET_QUEUE_CAP = 10000;
// THE KEYS THAT MOVE THE VIEW. A keydown on one of these is a positioning act
// (it scrolls the list itself); any other key is mere input — see
// _notePositioning vs _noteUserInput (round-3 verifier's MAJOR).
const NAV_KEYS = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'PageDown', 'PageUp', 'Home', 'End', ' '];
// A scrollbar drag is the one positioning act with NO event of its own: it
// produces a pointerdown and then plain scroll events. It is identified by
// WHERE THE PRESS LANDED — the list's own scrollbar gutter — and stays a drag
// for as long as that press is held (round-4 verifier's two MAJORs against the
// old "a scroll within 400ms of ANY pointerdown that moved the view" signature:
// ① the resume's own input-LESS displacement (the incident's re-measure bounces
// at +366…+602ms) landing within the window of a plain content click was read
// as a drag, so the click disarmed the pin snapshot + re-tail series and the
// incident reproduced behind it; ② a drag whose first move came later than the
// window was never positioning at all, and the re-tail series yanked that
// reader back to the tail — a NEW harm vs master). A press in the CONTENT area
// is a click no matter how close in time a displacement lands; a
// press-and-hold-then-drag is positioning for the whole press.
const POINTER_DRAG_PX = 2;
// THE BAR'S TRACK, off its thumb, is no drag: the browser pages the list by such a
// press, and by one let go at once (a tap on a trackpad) only after the release.
// By WHERE it landed again (_pressPages). The thumb is reckoned from the list's
// own numbers, never read: at least this long, and nothing is said this near it.
const BAR_THUMB_MIN_PX = 40, BAR_THUMB_NEAR_PX = 16;
// A person's act up the list, for as long as what it moves may still be told: a
// notch's smooth scroll and a finger's fling run on after it, a busy page tells
// it late (_letsGo). Less than this many px is a hand that rests on a trackpad.
const HAND_GOES_MS = 600, LEAVES_END_PX = 4;
// SCOPED REFUSALS — a per-session `error` frame that rejects ONE ACTION and
// leaves the session alive (inc-mt2arppw: a too-large paste flipped the LIVE
// window into the Resume bar, because the only reading of a session-scoped
// error was "attach failed"). This is an EXPLICIT ALLOW-LIST, not "anything
// with a code": `ended-during-attach` (ws-handler, after the history rebuild)
// is a coded error whose session is GONE, and it must keep taking the
// view-only rescue + Resume bar or a dead session renders as a live-looking
// empty window (round-1 review caught the over-generalization). A NEW
// server-side refusal opts in either by joining this set or — preferred, so
// the client needs no release — by carrying `scope:'action'` on the frame.
// "This session has no queue surface" — one frozen object, so every caller of
// _queueCaps() gets the SAME shape (a missing queueVerbs key would render a
// strip with no controls instead of no strip).
const NO_QUEUE_CAPS = Object.freeze({ queue: false, steer: false, queueOps: false, queueVerbs: Object.freeze([]), notifSteerMissing: false });
/** row B-437e's follow (主开发 r6573 (4), r6799): a send of the person's own typing the hub refused by name — the reason's own sentence,
 *  first; the cause in the hub's words, drawn as TEXT (showToast: never markup). The put-back's sentence follows it. */
function sendRefusedWords(m) {
  const cause = String((m && m.error) || '').slice(0, 300);
  switch (m && m.reason) {
    case 'no_session': return t('This conversation is not running here any more.');
    case 'attach_failed': return t('This conversation could not be reconnected. The hub said: «{cause}»', { cause });   // r11186 F3: after a restart, or a reconnect that stopped with none
    case 'reconnecting': return t('This conversation is being reconnected — send it again once it answers.');   // r11186 M1: the fifth
    case 'not_chat': return t('This conversation takes no messages now. The hub said: «{cause}»', { cause });   // not a live chat — or ended / being ended (B-318f, 主开发 r9058, rides the same code since 12-05): the hub's words say which
    case 'send_failed': return t('The conversation did not take your message ({cause}).', { cause });
    case 'stopped_first': return t('This was stopped before it went out.');   // «big message» (B-574d): it was still being stored, or stood behind such a one
    case 'cleared_since': return t('This chat was cleared just before your message arrived, and goes on as a new conversation.');   // row B-f5dc
    case 'not_stored': return t('This message is too large to send without storing it first, and the storage did not take it.');
    case 'conversation_moving': return t('It is being moved to another account — this was not sent to it. Send it again once it runs there.');   // r11718 U2: a held send whose conversation began to move meanwhile
    default: return t('The conversation refused your message.');
  }
}
/** 主开发 r11325 G3: a refused PRESS that is not typing (Compact now — an entry with no words) never reads as a «message»: the
 *  reason in a press's own words, for each reason the typing door can answer it with */
function pressRefusedWords(m) {
  const cause = String((m && m.error) || '').slice(0, 300);
  switch (m && m.reason) {
    case 'no_session': return t('This conversation is not running here any more.');
    case 'attach_failed': return t('This conversation could not be reconnected. The hub said: «{cause}»', { cause });
    case 'not_chat': return t('This conversation takes nothing now. The hub said: «{cause}»', { cause });
    case 'reconnecting': return t('This conversation is being reconnected — press it again once it answers.');
    case 'send_failed': return t('The conversation did not take it ({cause}).', { cause });
    case 'stopped_first': return t('This was stopped before it went out.');
    case 'cleared_since': return t('This chat was cleared just before your message arrived, and goes on as a new conversation.');
    case 'conversation_moving': return t('It is being moved to another account — this was not sent to it. Send it again once it runs there.');
    default: return t('The conversation refused it.');
  }
}
/** B-5a4d root unit 3: a Send again / Dismiss the hub's door refused — said by its name, in the window that pressed. */
function undeliveredRefusalWords(m) {
  switch (m && m.reason) {
    case 'human_only': return t('Only a press on this page can do that');
    case 'pending': return t('Already on its way — wait for its answer');
    case 'already-resent': return t('The words already went — it was sent again');
    case 'dismissed': return t('It was removed');
    case 'wrapper-old': return t('This conversation’s agent started before this update — resume the conversation to send it again or dismiss it');
    case 'not-live': return t('The conversation is not running — resume it first');
    case 'starting': return t('This conversation is being reconnected — press it again once it answers.');
    case 'no-words': return t('It has no words to send again');
    case 'picture-unread': return t('The picture could not be read just now, so nothing was sent');   // row B-3a40
    case 'before-clear': return beforeClearWords();
    case 'send-refused': return m.i18n && m.i18n.key ? t(m.i18n.key, m.i18n.params || {}) : (m.error && String(m.error)) || t('Not sent again');   // r4682: the send road's own words, in the page's language
    case 'write-failed': return t('The conversation could not be reached — nothing was done');
    default: return t('That message is not waiting to be sent any more');
  }
}

/**
 * ChatView — renders a chat interface for stream-json mode sessions.
 * Displays structured messages from Claude Code's --output-format stream-json.
 * Input goes to the same PTY session via WebSocket.
 */
// The DOM bound for a FOLD-DOMINATED window (a rendered window shorter than two
// viewports, which is what a long folded tool run renders as): while it is that
// short no trim may run (every trim removes visible content), so this ceiling is
// the only bound. Fold members are display:none; 3000 hidden cards is cheap next
// to the extend/trim churn that froze a browser (inc-mub8xwrb-z57x).
const FOLD_DOM_CEILING = 3000;
// How many slabs one _extendTop call may load while the window stays shorter
// than two viewports (each pass doubles the slab up to 200 records): one wheel
// gesture across a fold lands ONCE, on a full viewport, instead of fifteen times.
const FOLD_GROW_PASSES = 8;
// THE KEEP ZONE (inc-mubvu3a4-x8sb, the 976 MB session: "每次都往回跳转很多，往下又直接
// 跳到底部"): a trim may remove rendered cards only OUTSIDE the viewport plus this
// many viewports above its top edge and below its bottom edge — whatever the card
// count. Before this the trims measured the WHOLE window against a three-viewport
// gate and then removed BY COUNT down to 150 cards; on a compact-mode session 150
// cards are about one viewport, so every upward page trimmed the anchor away, the
// delta fallback clamped scrollTop to 0 and the grow loop refilled and trimmed again
// (750–1,300 messages walked per wheel notch). By height the two invariants are
// structural: a trim cannot move the viewport, and cannot undo the landing a grow
// loop just made (the loop's target is one viewport in the paging direction; the
// zone keeps one).
const TRIM_KEEP_VIEWPORTS = 1;
// How much of the wheel an older or newer page that lands BY LINE gives back, in viewports (_carryMost; E8 unit 8, 主开发 r9345 / r16750)
const CARRY_LINE_VIEWPORTS = 4;
// …and how long wheel px that no page is on its way for are still the same gesture: the time _autoPagingBlocked takes a person's act for intent
const CARRY_GESTURE_MS = 1500;
const NOTCH_REST_MS = 250;   // no notch and no scroll told for so long, or so long since the page wrote the list's place itself: the browser moves nothing any more of what it was given before (_overNotch)
const MOVED_TWICE_MS = 60000;   // a View's list refused again within this of its redraw, nothing of it answered between: it is said, not drawn again by itself (_residentMoved)
// r4686: the hold sends NO attach of its own (an acked attach is always answered or its socket closes); after the release's own
// 15-minute bound (the ladder waited that long on fresh acks) its bar says what a person can do — words only, no control
const ATTACH_HOLD_LONG_MS = 15 * 60000;
const ATTACH_ACK_FRESH_MS = 30000;   // B-a26e (r4875): an acknowledgement this recent means the hub is working on the attach (it re-acks every 10 s while it does)
// THE ATTACH's ID, ONE RISING COUNT FOR THE WHOLE PAGE (r4686, the read of 4c2a64f15): two views of one session, or a window opened
// again while its predecessor's attach is still in the hub's waits, never share or interleave ids; the hub keeps the newest
let attachIdSeq = 0;
/** WHO ASKS (row B-0577): THE WINDOW — a conversation its person opened or acted in asks as the person in all it sends again (a socket that came
 *  back, a cut, a stall, the re-ask's clock, the hub's word); one that a layout laid and nobody touched asks by itself (late-focus.js asksByItself) */
const askedAgain = (view, press = false) => itselfWord(!press && asksByItself(view.winInfo, view.app));
/** A PAGE THAT LIES BELOW THE HUB's LIST, REFUSED BY ITS NAME (主开发 r16897 (2b)): `said` = the hub's word to a window that reads about a floor (the floor,
 *  the list's count); null = the bare refusal an ask gets that did not say so. `known`: the window knows that floor now, so the same act has another road. Never an empty page: that reads as «No earlier messages» */
const floorRefusal = (said, known = false) => Object.assign(new Error(t('Couldn\'t load that part of the conversation')), { code: HISTORY_FLOOR, bare: !said, floor: said?.historyFloor || null, total: said?.total, known });
/** a history window's own question to the hub (`history-ask`), by the view it is, and who asks */
const viewAsk = (spec, view) => ({ type: 'history-ask', sessionId: spec.sessionId, viewOnly: true, backend: spec.backend, backendSessionId: spec.backendSessionId, claudeSessionId: spec.claudeSessionId, cwd: spec.cwd, host: spec.host, ...askedAgain(view) });
// The fresh-height reservation's hold (see _reserveFreshHeights / _cvHoldIO): a
// LIVE card keeps its override until it is 600 px off screen (inc-mudv05ja-n5rv);
// a paging SLAB holds only its cards within half a viewport at release time,
// until they leave that band (B-1192 — the rest release on the old schedule).
const CV_HOLD_LIVE_MARGIN = '600px 0px';
const CV_HOLD_SLAB_NEAR = 0.5;   // viewports: a slab card this close to the viewport at release time is held
const CV_HOLD_SLAB_MARGIN = `${CV_HOLD_SLAB_NEAR * 100}% 0px`;
// The card count a trim aims for; a zone that holds more keeps them (folded members
// are display:none and cost nothing). FOLD_DOM_CEILING is the one hard bound.
const TRIM_SOFT_CARDS = 150;
// THE SHORT-VIEW RESCUE'S HARM BOUND (re-derived for the text-window attach
// slab, perf lane A — see _shortViewNeedsFill). The largest slab any attach
// path ships (src/text-window.js maxRecords): a slab capped there that still
// does not fill its viewport may add one page; a window grown past it by
// paging belongs to the paging machinery.
const SHORT_FILL_MAX_CARDS = TEXT_WINDOW.maxRecords;
// THE READER'S BAND (docs/design-accessibility-tree.zh.md §3 row 1 / §8; the
// owner's 50,150-node Windows freeze, 2.369.144): a rendered card farther than
// this many viewports from the viewport's edges is marked aria-hidden, so the
// tree Chrome serialises holds the reader's neighbourhood only — whatever the
// rendered count, the gap slab or the fold state. aria-hidden and not
// content-visibility:hidden: test-ax-budget (a0) measured aria-hidden per card
// layout-neutral and pruning 85 % of a card's live nodes, while c-v:hidden moved
// scrollHeight (767 → 658) — the landing geometry every 2.369.142 invariant
// stands on. Wider than TRIM_KEEP_VIEWPORTS on purpose: the trim bounds what
// the DOM keeps (a paged fold-dominated window is ~4 viewports, inside this
// band whole); the band bounds what the tree sees where the trim does not
// reach — a window under TRIM_SOFT_CARDS of tall cards, a 2,000-card gap slab.
const AX_BAND_VIEWPORTS = 2;
// the rows the band judges: every card, and the head and foot of a run (rows of the list, no cards)
const AX_ROWS = ':scope > .chat-msg, :scope > .chat-run-header, :scope > .chat-run-footer';
// Landings and scroll events coalesce into ONE derivation this long after the
// last of them (a wheel gesture is many scroll events; the pass runs once) —
// and ONE settle pass this much later, because heights keep resolving after a
// landing (the kb's "scrollHeight still drifting by a few hundred px"; measured
// by test-ax-budget: a tail card 300 px past where the first pass saw it).
const AX_SYNC_DEBOUNCE_MS = 150;
const AX_SYNC_SETTLE_MS = 1200;

// H3 (the helper watch, 主开发 r7108 / r7174): what a helper's viewer does NOT show of its log's beginning (the hub's `earlierNotShown`),
// in the page's words — '' when it shows the whole log. A count not had yet says it without a number
function earlierNotShownText(ens) {
  if (!ens) return '';
  const n = Math.max(0, Math.floor(Number(ens.n) || 0));
  return n > 0
    ? t("The first {n} records of this helper's log are not shown — open it again after it finishes.", { n: ens.partial ? `${n}+` : n })
    : t("Earlier records of this helper's log are not shown — open it again after it finishes.");
}

// B-12e0 (主开发 r8917, the train's law of record 2993): the log's ONE head line — what this view does not show of its log, said in the one
// place the view says it: the hub's `earlierNotShown` (a helper's earlier records it could not read) and its `loadPart` (only the newest part
// of a log too large to show here, subagentPartWords). The hub sends the two apart (the helper watch keeps them as a pair: one or the other),
// so the line says one fact whole; never a second line, never a record row. '' when the view shows the whole log (the line is removed)
function headLineText(msg) {
  return [earlierNotShownText(msg && msg.earlierNotShown), subagentPartWords(msg && msg.loadPart)].filter(Boolean).join(' ');
}

/** 主开发 r10970 B1 — THE RE-KEY's CENSUS ON THE PAGE (the hub's twin: src/server/card-lines.js REKEY_HOLDERS): ONE CLOSED LIST of
 *  everything of this view that can hold a card's id when a `lines` op re-keys it — its maps, the values in them, the search bar's kept
 *  hits, the minimap's marks. Each a ROW `[field, word, why, move?]`: 'moved' (the walk moves it: `move(view, from, to)`; a Map or a
 *  Set by key, by value and by member — the belt walks every Map and Set the list names, whatever its word), 'stable' (keyed by
 *  something that never moves), 'cannot' (never a typed message's id). test-card-lines §7 holds every Map and Set this view makes
 *  (chat-view.js, chat-view-seek.js) to a row: one not on it is red. _rekeyCard walks THIS list. */
function pageMapSet(x, from, to) {
  if (x instanceof Map) {
    if (x.has(from)) { const v = x.get(from); x.delete(from); x.set(to, v); }
    for (const [k, v] of x) if (v === from) x.set(k, to);
  } else if (x instanceof Set) { if (x.has(from)) { x.delete(from); x.add(to); } }
}
const REKEY_PAGE = [
  ['_messages', 'moved', 'the cards themselves: the card\'s id is set once (its element\'s _rawMsg and the renderer\'s closures hold the same object)', (v, from, to) => { for (const m of v._messages || []) if (m && m.id === from) m.id = to; }],
  ['_elements', 'moved', 'a card\'s id → its element: the key moves, and the element\'s data-msg-id', (v, from, to) => { const el = v._elements && v._elements.get(to); if (el && el.dataset && el.dataset.msgId === from) el.dataset.msgId = to; }],
  ['_renderedMsgIds', 'moved', 'the ids drawn: the member moves'],
  ['the older cards drawn by line (.chat-gap-msg)', 'moved', 'a card drawn ABOVE the window from an older page, which may name a typed message by the id the conversation held (主开发 r11222 (3), src/server/card-lines.js asHeld): its element\'s data-gap-id and data-card-id move with the re-key', (v, from, to) => {
    const list = v._messageList && typeof v._messageList.querySelectorAll === 'function' ? v._messageList.querySelectorAll('.chat-gap-msg[data-gap-id]') : [];
    for (const g of list) if (g && g.dataset && g.dataset.gapId === from) { g.dataset.gapId = to; if (g.dataset.cardId === from) g.dataset.cardId = to; if (g._rawMsg && g._rawMsg.id === from) g._rawMsg.id = to; }   // its record too: a press names the card by it
  }],
  ['_liveHeadIds', 'moved', 'the live heads\' ids (collab cards): the member moves'],
  ['_peerOpen', 'moved', 'the open peer cards\' ids: the member moves (an `id#which` fold key is a tool or exit card\'s)'],
  ['_streamRenderPending', 'moved', 'the cards owed a stream render: the member moves'],
  ['_wfPatchPending', 'moved', 'the cards owed a workflow patch: the member moves'],
  ['_pendingAsks', 'moved', 'the open asks ({msgId}, tool cards): the id moves', (v, from, to) => { for (const a of v._pendingAsks || []) if (a && a.msgId === from) a.msgId = to; }],
  ['_search', 'moved', 'the search bar\'s kept hits (_serverSearchResults, {id, line, …}): a hit kept before a re-key lands on its card after it', (v, from, to) => { for (const h of (v._search && v._search._serverSearchResults) || []) if (h && h.id === from) h.id = to; }],
  ['_aimKey', 'moved', 'the pointer\'s aim, kept as its row\'s key («m:<id>|…» may name a card): the id moves', (v, from, to) => { if (typeof v._aimKey === 'string' && v._aimKey.startsWith(`m:${from}|`)) v._aimKey = `m:${to}|` + v._aimKey.slice(from.length + 3); }],
  ['vs-rewind (sessionStorage)', 'moved', 'a rewind pressed and not answered yet keeps its card\'s id across a reload: the id moves (written by its one writer, _keepRewind)', (v, from, to) => {
    try {
      const all = JSON.parse(sessionStorage.getItem('vs-rewind:' + v.sessionId) || '{}');
      for (const [id, e] of Object.entries(all)) if (e && e.msgId === from) v._keepRewind?.(id, { msgId: to, granularity: e.granularity || null });
    } catch { }
  }],
  ['_tailHold', 'moved', 'the live ops a tail fetch held replay IN ORDER, the `lines` op among them; a create replayed onto a slab that already holds its card under the new key would leave two cards for one: the re-key that meets both re-reads the view (_reorderStale), a read-only view drops the old card in place (S3) — never two ids for one card'],
  ['_resetQueue', 'stable', 'the ops held while a rebuild runs drain by their seq (a create the slab holds is skipped), the `lines` op among them in order'],
  ['_chatMinimap', 'moved', 'the minimap\'s marks are by index, time and line; a live turn\'s row keeps its card\'s id (knowTurn): that id moves', (v, from, to) => { v._chatMinimap?.rekeyTurn?.(from, to); }],
  ['_needsCards', 'stable', 'the For-you cards: by their ITEM\'s id; the record an agent filed one at is a tool call\'s; its open ids are read again at every pass'],
  ['_traceRing', 'stable', 'the trace\'s text (diagnostics): never read back as an id'],
  ['_gapOut', 'moved', 'the asks for cards still on their way, each told of what is said meanwhile (an edit, a strike, a line, a new id), and its cards take it: a page of the list (_fetchMessages), an older page of the file (src/lib/chat-view-seek.js _editsMeanwhile), a picture\'s (src/lib/chat-picture.js)', (v, from, to) => { for (const met of v._gapOut || []) met(from, null, to); }],
  ['_cardsAsked', 'stable', 'the helpers\' starts whose cards this window asked for (row B-512b): by the call\'s id, never the card\'s'],
  ['_gapAnchor', 'cannot', 'the seek\'s anchor: an element and a record\'s uuid, never a card id'],
  ['_pendingSteers', 'stable', 'a webui msgId → its steer'],
  ['_chipsOwed', 'stable', 'a chip\'s name → its draw, owed while the view is suspended'],
  ['_hiddenReasons', 'cannot', 'why the view is hidden (desktop, tab): words'],
  ['_keptLines', 'stable', 'a rewind press → the lines it kept'],
  ['_keptSaid', 'stable', 'a rewind press → its words said'],
  ['_leftBehindSaid', 'stable', 'a time → the left-behind words said'],
  ['_rewindBound', 'moved', 'a rewind request\'s id → what this page keeps of its press, the message it goes back to among it: that id moves', (v, from, to) => { for (const [k, b] of v._rewindBound || []) if (b && b.msgId === from) { b.msgId = to; v._keepRewind?.(k, b); } }],
  ['_rewindLate', 'moved', 'a press that ended in no yes, waited for in case its cut comes after all: the id of its message moves', (v, from, to) => { if (v._rewindLate && v._rewindLate.msgId === from) v._rewindLate.msgId = to; }],
  ['_shownTo', 'moved', 'the newest card this page has shown (_noteShown), by its id: it moves', (v, from, to) => { if (v._shownTo === from) v._shownTo = to; }],
  ['_place', 'moved', 'where the reader stands, by its card\'s id and names, and what is owed from a redraw on (src/lib/chat-place.js): the new id is one more name of it', (v, from, to) => { v._placeRekeyed?.(from, to); }],
  ['_putBackBusy', 'stable', 'a put-back press in flight'],
  ['_endPut', 'stable', 'what the wrapper gave back at its end, until the end itself is told'],
  ['_openedDetachedReviews', 'cannot', 'a review thread\'s id'],
  ['_publishedPagesByPath', 'cannot', 'a published page by its path'],
  ['_subagentCounts', 'cannot', 'a helper\'s count by its tool call\'s id'],
  ['_subagentDone', 'cannot', 'a helper\'s end by its tool call\'s id'],
  ['_subagentEarlier', 'cannot', 'a helper\'s earlier count by its tool call\'s id'],
  ['_subagentViewers', 'cannot', 'a helper\'s viewer by its tool call\'s id'],
  ['_suspended', 'cannot', 'a yes or no'],
  ['_offShow', 'cannot', 'a yes or no'],
  ['_runExpanded', 'cannot', 'a WeakSet of run elements'],
  ['_runStickyOpen', 'cannot', 'a WeakSet of run elements'],
  ['_wfVerdicts', 'cannot', 'a workflow run\'s id → its verdict'],
  ['_inFlightTools', 'cannot', 'the tool calls\' ids the harness says run now'],
  ['_publishedUserFiles', 'cannot', 'the files a person published, by path'],
  ['_lookPathCards', 'cannot', 'the look cards still drawn by their path (B-38ce, 主开发 r13978 / r14020): their elements, asked again at the turn\'s end — never a card id'],
];

class ChatView {
  constructor(winInfo, wsManager, sessionId, app, { readOnly = false, subagentView = false, cards = null } = {}) {
    this.winInfo = winInfo;
    this.ws = wsManager;
    this.sessionId = sessionId;
    this.app = app;
    this._readOnly = readOnly;
    this._cards = cards;   // the Cards face of a live terminal (src/lib/terminal-cards.js; always read-only): { pane: where it is drawn, ids(): whose cards they are, again(): the hub is asked for them again }
    // agent browser P5 (§4.5 / D35): ONE batched loader fills every browser-driving tool card's trace strip
    this._browserTrace = createCardTraceLoader(this);
    // §26 (B-099e): the channel WITNESS's rows — ONE per ChatView (one ring fetch, the broadcast upserts, keyed rows)
    this._channelTouches = createChannelTouchView(this);
    // A sub-agent's own conversation opened from its parent (codex collab
    // child thread via viewSession, agentKind 'subagent'): read-only by
    // nature — resuming it would spawn a standalone session on a thread that
    // only ever ran inside its parent's turn. Owner report 2026-09-07: the
    // codex child opened through the generic view path and showed the dead-
    // session 'Resume this session' bar.
    this._subagentView = !!subagentView;
    // Subagent viewers (sub-*) can't paginate; view-only history (view-*) and normal sessions can
    this._canPaginate = !sessionId.startsWith('sub-');
    this._messages = []; // normalized message objects
    this._elements = new Map(); // msg.id → DOM element
    // Cards whose head was PAINTED with a live age (2026-09-07 r2). The ticker
    // alone cannot know them: a burst that runs while the window is hidden
    // never ticks, yet the renderer still paints each coalescing edit live —
    // so the SET is what gets frozen at turn end, not the ticker's last card.
    this._liveHeadIds = new Set();
    // A LIVE CHAT ALWAYS HAS A DEFINED WINDOW (inc-mvl02dkn-gop0): the bounds were set only by a history load, and the
    // window that CREATED a chat never gets one (its creator never attaches, 2.368.4) — so the first live message's
    // `_total++` made them NaN for good: `_atLiveTail` was never true again (a scroll to the bottom never re-pinned), ↓
    // fetched offset NaN (the server read 0 — the conversation's FIRST fifty messages, «pinned»), and paging up asked a
    // window with no start. Until a history load says otherwise the live tail IS the window: 0 … the live count.
    this._windowStart = 0;
    this._windowEnd = 0;
    this._total = 0;
    this._setPinned(true, 'init'); // auto-scroll to bottom
    this._renderedMsgIds = new Set(); // dedup by msgId
    // Desktop-resume settle window (inc-mtq5bpjt-0o0n): while a just-shown
    // window re-measures, EVERY automatic paging trigger is a no-op. Stamped
    // by setSuspended(false), cleared by real user input. `_pinnedAtSuspend`
    // is the last honest pin reading (taken when the window was hidden) — the
    // resume re-tail asserts off it, so a transitional unpin can't strand the
    // window in history.
    this._resumeSettleUntil = 0;
    this._pinnedAtSuspend = false;
    // EVERY HIDER THAT IS HOLDING THIS VIEW OFF-SCREEN (inc-mu6bfv1t-4drq): the
    // desktop model was the only one that suspended; mobile inactive windows,
    // grouped-tab guests and minimized windows are display:none and never did.
    // `_suspended` is derived from this set — see setHidden / src/lib/view-visibility.js.
    this._hiddenReasons = new Set();
    this._axSyncTimer = null; this._axSettleTimer = null; this._axRevealEl = null; // the reader's band (see _syncAxExposure)
    // When the resume happened, and when the reader last POSITIONED the view
    // on purpose through a path that is not one of the message list's own
    // input listeners (minimap, search reveal, floating run bar, jump). The
    // re-tail and the unpin gate below both compare nav-vs-resume — the
    // chat-view-seek `userScrolled` idiom, generalised.
    this._resumeAt = 0;
    this._lastNavAt = 0;
    // The last POSITIONING act (wheel / touchmove / navigation key / the
    // scrollbar's track or a drag of it / a focus that moved the list; see
    // _notePositioning). Deliberately NOT stamped by a bare click: `_lastUserScrollAt`
    // answers "did the reader touch this view" (the paging gates want that),
    // `_lastPositionAt` answers "did the reader MOVE it" — only the second may
    // cancel the resume repair (round-3 verifier's MAJOR).
    this._lastPositionAt = 0;
    // A press that KEEPS the tail (a send at the live tail, the ↓ on a window that ends there — lane needs-card-tail r8):
    // a reader act every press's stale reads, and one the resume's own question does not (it goes where the repair goes).
    this._lastTailPressAt = 0;
    // The view's OWN replays (chat-view-seek's c-v restore re-running the last jump target or search reveal) stamp here and
    // nowhere else — no reader-act predicate reads it (_readerActs; lane needs-card-tail r5).
    this._lastReplayAt = 0;
    // Did the live press land on the list's own SCROLLBAR GUTTER? While it is
    // held, a scroll is the reader dragging the view — WHERE the press landed,
    // never WHEN a later scroll happens to arrive (round-4 verifier's MAJORs).
    this._pointerDownOnScrollbar = false;
    this._gutterPressAt = 0;
    this._pointerDownScrollTop = 0;
    this._resumeRetailTimers = [];
    // INPUT QUEUE (mid-turn sends). `_queueSupported` starts FALSE: we do not
    // yet know whether THIS session's running wrapper publishes a queue, and
    // guessing yes is the wrapper-skew bug (a chip that never clears). It
    // flips on the attach payload's `queueSupported` or the wrapper's own
    // baseline `queue_changed` — both arrive long before anything can queue.
    this._queue = [];
    this._queueSupported = false;
    // WHICH verbs the running wrapper serves (null = nothing has said yet —
    // the harness row alone then decides, exactly as before the verb table).
    this._queueVerbsServed = null;
    // Does the RUNNING wrapper steer a notification into a running turn
    // (B-d963)? true / false / null = nothing has said. Written only by
    // _setQueueSupported, from the same two statements as the verb list.
    this._queueNotifSteer = null;
    this._queueChipRaf = 0;   // pending re-application of the chips (see _setQueueSupported)

    // Build DOM
    const container = document.createElement('div');
    container.className = 'chat-view';
    this._container = container;
    // Mounted: a document-level chord can now resolve to this view by its
    // container (see steerTargetView). Registered BEFORE the read-only early
    // return so a view-only window answers the chord honestly (it has no
    // composer ⇒ `_canSteerComposer()` is false) instead of being invisible
    // and letting the chord land on some other window.
    LIVE_CHAT_VIEWS.add(this);
    // msgId → the timer waiting for that message to appear in the harness's
    // queue so it can be converted to a steer (see _steerAfterSend). A MAP,
    // not one slot: two quick chords must both land.
    this._pendingSteers = new Map();

    // Settings listeners are tracked and removed in dispose() — the
    // SettingsManager keeps them in a permanent Set, so untracked listeners
    // leak the whole view DOM per closed chat window.
    this._settingsListeners = [];
    const onSetting = (key, fn) => { app.settings?.on(key, fn); this._settingsListeners.push([key, fn]); };

    // Apply compact mode
    this._compact = app.settings?.get('chat.compactMode') ?? true;
    if (this._compact) container.classList.add('chat-compact');
    onSetting('chat.compactMode', (v) => {
      const reader = this._readsOlder();   // before the class: the list's own padding and the gaps between its cards change with it
      this._compact = v;
      container.classList.toggle('chat-compact', v);
      if (this._renderers) this._renderers._compact = v;
      // compact vs bubble is a per-message DOM STRUCTURE decided at render
      // time (wrapMsg) — flipping the class alone left already-rendered
      // cards in the old structure under the new mode's CSS (real report:
      // broken Update card after toggling). Rebuild what's on screen.
      this._rerenderVisible(reader);
    });
    // lane peer-card-fold: folded vs whole is a per-card DOM structure too
    onSetting('chat.foldPeerMessages', () => this._rerenderVisible());

    // Apply font size from global settings (scale message list relative to base 14px)
    const BASE_FONT = 14;
    const fontSize = parseInt(localStorage.getItem('termFontSize')) || BASE_FONT;
    this._chatScale = fontSize / BASE_FONT;
    this._applyFontSize = (size) => {
      this._chatScale = size / BASE_FONT;
      this._messageList.style.zoom = this._chatScale;
      if (this._waits) this._waits.el.style.zoom = this._chatScale;   // what waits stands beside the list, and is as large as the message it will be
    };

    // Role indicator style
    const roleStyle = app.settings?.get('chat.roleIndicator') ?? 'border';
    container.dataset.roleIndicator = roleStyle;
    onSetting('chat.roleIndicator', (v) => {
      container.dataset.roleIndicator = v;
    });

    // Status bar
    this._statusBar = new ChatStatusBar(wsManager, sessionId, {
      backend: winInfo.backend || winInfo.titleMeta?.backend || 'claude',
      allowReview: !readOnly,
      outbox: !(typeof sessionId === 'string' && sessionId.startsWith('sub-')),   // lane mask-value-shape: «Outbox · 0» at zero; a subagent's viewer has none
      getToolMsg: (toolCallId) => this._messages.find(m => m.toolCallId === toolCallId),
      openSubagentViewer: (opts) => this._openSubagentViewer(opts),
      openInTempEditor: (text) => this._renderers.openInTempEditor(text),
      startReview: (opts) => this._startReview(opts),
      // Mid-session model/effort picks persist as this session's per-session
      // config (same store as the Resume gear popover) so the next resume
      // starts with the same choice.
      onConfigChange: (patch) => this._persistSessionConfig(patch),
      // one-click Terminate+Resume from the style menu (owner UX 2.369.8)
      onRestartSession: readOnly ? null : () => { if (this._endedFork || this._forkHold) return; this.app?.restartConversationInPlace?.({ webuiId: this.sessionId }); },   // 主开发 r13606 S4: an ended fork's window restarts nothing (its live row, until the list drops it, names the source)
      pickedByHand: () => { const ids = this._getSessionIds(), c = this.app?.sidebar?.getSessionConfig?.({ backend: ids?.backend || 'claude', backendSessionId: ids?.backendSessionId }); return byHandOf(c); },   // row B-4492
      // Design chip (2.366.0): a brief → a design request the agent fulfils
      // in the Design window (vibespace-design) and publishes to THIS VibeSpace (view-only windows: none)
      onDesignRequest: readOnly ? null : (brief, opts) => this._sendDesignRequest(brief, opts), // false = refused (the dropdown keeps the brief)
      // lane design-window: a design of this session → the Design window (comments go to THIS live session) / its publish dialog
      onOpenDesign: (d) => this.app.openDesign({ host: d.host || '', dir: d.dir, sessionId: this.sessionId }),
      onPublishDesign: (d) => this.app.publishDesign({ host: d.host || '', dir: d.dir, title: d.title || '' }),
      // Running-workflow chips: click → live detail window; poll needs ids
      onOpenWorkflow: (runId, name) => {
        const ids = this._getSessionIds();
        this.app.openWorkflowDetail(runId, { claudeSessionId: ids.claudeId, cwd: ids.cwd, host: ids.host, name });
      },
      getWorkflowIds: () => { const ids = this._getSessionIds(); return { claudeId: ids.claudeId, cwd: ids.cwd, host: ids.host }; },
      asksItself: () => asksByItself(this.winInfo, this.app), oweLook: (again) => owe(this.winInfo, 'workflows', again),   // row B-0577: the chip asks as its window does
      // the server's stalled verdict on a run (2026-09-26) → the Workflow card's chip
      onWorkflowVerdict: (runId, verdict) => this._setWorkflowVerdict(runId, verdict),
      // (Ctrl+F's touch face — design-mobile-gaps #4 — is the phone's top-bar magnifier now: mobile-nav.js, lane mask-value-shape)
      onJumpToAsk: () => { this.jumpToPendingAsk().catch(() => {}); }, // lane S1: the waiting chip goes to the card that waits
      // agent browser P2 (§3.8 ③): the Browser chip's three actions
      onBrowserAction: (what, ev) => this._onBrowserAction(what, ev),
      // §26 (B-099e): the channels chip opens a touched conversation through the ONE door
      onChannelOpen: (row) => openTouchRow(this.app, row, { filter: this._outboxFilter(), conversation: this._connectConversation() }), // lane outbox-chip-door: a row inside this conversation opens THIS conversation's Outbox, the proposal it names in view
      channelRowWords: rowProposalWords, // lane outbox-chip-door: the chip's rows say their proposals' state in the card's words
      onOpenArtifact: (b) => this._openArtifact(b, { pressed: true }), // lane artifacts-model: the Artifacts chip's row → the file beside the chat (B-23e5: pressed)
      app: this.app, // lane artifacts-list-scale: the list's ⋯ (show in Files, a helper's conversation, a service's job / Ports)
      onOpenArtifactsWindow: () => this.app.openArtifacts?.({ sessionId: this.sessionId, name: String((this.winInfo && (this.winInfo.name || this.winInfo.title)) || '').split(' — ')[0] }), // lane artifacts-list-scale: the popover's ⤢ → the Artifacts window
      onOpenOutbox: () => this.app.openChannelOutbox?.({ filter: this._outboxFilter() }), // lane outbox-session-chip: the Outbox chip → the Outbox, «drafted by <this conversation>»
    });
    this._refreshArtifacts({ open: true }); // lane artifacts-e2e: the chip reads the registry when the view is BUILT (a reload / a re-opened chat) — the attach reply never reached it on that path
    this._wireOutboxChip(); // lane outbox-session-chip: the Outbox chip follows the client's outbox state (no poll of its own)
    // The chip's facts ride the `active-sessions` payload; a window opened
    // between two broadcasts reads the sidebar's last copy at once.
    this._browserFacts = null;
    try { this._onActiveSessions(this.app?.sidebar?._webuiSessions); } catch { }
    // Initial render: a brand-new session has no chatStatus yet — show the
    // honest unknown badges (model: ? / effort: ?) instead of an empty bar.
    this._statusBar.render();
    this._statusBar.popupContainer = container;
    this._syncReviewAvailability();

    // Message list
    this._messageList = document.createElement('div');
    this._messageList.className = 'chat-message-list';
    // FOCUSABLE (lane door-healthy-chat — the naive studies' B3/W5: PageUp / PageDown did nothing): a press in the transcript
    // focused `.chat-view` — the list's PARENT — so the keys found no scroller to move and the NAV_KEYS listener below never
    // heard them. A list that takes focus (never a Tab stop) is what the channel window's list has always been.
    this._messageList.tabIndex = -1;
    this._messageList._axView = this; // app.js applyAxExposure reaches EVERY view's band through its list (sub-agent viewers are not in app.sessions)
    try { if (this.app?.settings?.get('accessibility.exposeChat') === false) this._messageList.setAttribute('aria-hidden', 'true'); } catch { } // 2.369.144: keep the transcript out of the accessibility tree when asked
    // Media-card thumbnails that cannot load (file deleted, or a history viewed
    // from a machine that does not have it) swap to the honest "not available"
    // line — `error` does not bubble, so this is a CAPTURE-phase delegate on
    // the list (no inline handlers in rendered HTML; 2.369.48)
    // lane chat-attachments-persist (the cut): a picture whose path no longer answers is drawn FROM THE RECORD it came in,
    // once (through .src); a record read that does not answer either says why (_recordPictureFailed)
    this._messageList.addEventListener('error', (e) => {
      const img = e.target;
      if (img?.tagName !== 'IMG' || !img.classList?.contains('chat-tool-img')) return;
      if (this._recordPictureNext(img)) return;
      img.closest('.chat-media')?.classList.add('chat-media-broken');
    }, true);
    // r14088 N3 (B-38ce, the one-owner unit's follow): a look card's picture that LOADED — the record's picture, whichever road drew it,
    // takes the card out of the turn-end set and ends a failed road that drew it (_lookLoaded); `load` does not bubble either
    this._messageList.addEventListener('load', (e) => {
      const img = e.target;
      if (img?.tagName !== 'IMG' || !img.classList?.contains('chat-tool-img')) return;
      this._lookLoaded(img);
    }, true);
    // Consecutive thinking/Bash run collapse (chat.collapseRuns, default ON —
    // TUI-style): a MutationObserver keeps the decoration current across live
    // appends, edits, virtual-scroll trims and jumps without touching any of
    // those paths. _runsMutating guards against self-triggering (the pass
    // itself inserts/removes headers).
    this._runsTimer = null;
    this._runsMutating = false;
    this._runsObserver = new MutationObserver((records) => {
      if (this._runsMutating) return;
      // NO VISIBLE FLASH (2.227.9, user report "会展示一瞬间然后才折叠"): the
      // 180ms debounce let a foldable card paint at full size first. A
      // MutationObserver callback runs at the microtask checkpoint — BEFORE
      // the next paint — so folding synchronously here makes the card appear
      // already folded. Only for pure TAIL APPENDS (live streaming): bulk
      // inserts (pagination, jumps, trims) keep the debounce, where the pass
      // is expensive and a frame of delay is invisible anyway.
      // A SWAP IS NOT A BULK INSERT (inc-mudv05ja-n5rv): the batch is classified
      // by the PURE `foldPassMode` — tail appends, 1:1 replaces (a tool
      // completion's `replaceWith`) and the live trim's head removals mixed
      // with them all fold before the next paint; `every(tailAppend)` sent the
      // swap and every append at the trim cap to the 180 ms debounce, and the
      // replacement painted unfolded for ~11 frames (the owner's +940 px jump).
      const list = this._messageList;
      if (list && foldPassMode(records) === 'raf') {
        // rAF-coalesced (2.338.0): rAF callbacks run BEFORE the next paint,
        // so the no-flash guarantee above holds — but a streaming burst now
        // costs ONE full-list runs pass per frame instead of one per append.
        clearTimeout(this._runsTimer); this._runsTimer = null;
        if (!this._runsRaf) this._runsRaf = requestAnimationFrame(() => { this._runsRaf = null; if (!this._disposed) this._updateRuns(); });
        return;
      }
      clearTimeout(this._runsTimer);
      this._runsTimer = setTimeout(() => this._updateRuns(), 180);
    });
    this._runsObserver.observe(this._messageList, { childList: true });
    // B-7b3d: a view at its end stays there. Not while a needs card opened by hand holds lent room: the card stands still and the room gives way (_roomCheck)
    this._endKeeper = keepEnd(this._messageList, { may: () => this._pinned && !this._suspended && !this._disposed && !this._needsCards?._lent,
      drawn: () => { if (!this._pinned) this._scheduleScrollBtnSync(); },   // …and who left it is shown ↓ as the message box, or a line of the page's own, puts the end out of sight
      moving: () => this._handOnList(), keep: () => this._keepAtEnd(), follow: () => this._scrollToBottom(), seen: () => this._geomSeen, acted: (t) => this._readerActedSince(t), followed: (t) => !!this._fsbActive || (this._followAskedAt || 0) >= t });
    this._runExpanded = new WeakSet(); // first member of runs the user opened
    // Runs the user opened DELIBERATELY while they were NOT the live tail —
    // exempt from the pinned auto-refold in _updateRuns (2026-09-06: that
    // branch closed the very run a click had just opened). Keyed by member
    // element like _runExpanded, because run records are rebuilt every pass.
    this._runStickyOpen = new WeakSet();
    // lane peer-card-fold: which peer cards the user opened (Show), keyed by MESSAGE ID — the renderer reads it on
    // every build, so a live patch / a fold pass / a reconnect rebuild / a trim keep a card open (never element-keyed)
    this._peerOpen = new Set();
    // Live re-fold on toggle — the observer only fires on list mutations, so
    // a settings change used to take effect on the NEXT message only.
    onSetting('chat.collapseRuns', () => this._updateRuns());
    onSetting('chat.collapseKinds', () => this._updateRuns());
    for (const key of ['chat.enterSends', 'chat.touchEnterSends']) onSetting(key, () => this._chatInput?._updateSendModes());   // another key sends now: the one that stands under the button, and the line below the box
    // Search open/close changes no list children — watch the bar's class so
    // runs expand while searching (reveal must reach hidden members) and
    // re-collapse after.
    queueMicrotask(() => {
      if (this._disposed || !this._search?._bar) return;
      this._searchBarObserver = new MutationObserver(() => { this._updateRuns(); this._keptHeight?.(); if (this._search._bar.classList.contains('hidden')) this._fillFolded?.(); });   // r9484 (e): the open bar's height too (below)
      this._searchBarObserver.observe(this._search._bar, { attributes: true, attributeFilter: ['class'] });
      // r9687 (d): the bar's OWN height — a status that wraps to a second line (a long «Not searched: …» on a narrow window) moves the
      // position chip and the history pill below it too, as the helper's head line does (_headRo); the class watcher above stays
      if (typeof ResizeObserver === 'function') { try { this._searchBarRo = new ResizeObserver(() => this._keptHeight?.()); this._searchBarRo.observe(this._search._bar); } catch { } }
    });

    // Always-on scroll tracer ring (v2, B-21bc): every scroll-affecting path
    // records positions + op tags into a capped in-memory ring; "Report a
    // problem" ships each chat window's tail automatically. See _trace below.
    this._installScrollTracer();

    // Renderers (extracted rendering methods)
    this._renderers = new ChatRenderers({
      subagentKnown: (id) => !!this._messages?.some((m) => m?.taskInfo?.subId === id), // lane agy-subagent-cards: a conversation:// link's sub has a card here
      ownLine: (put) => (this._endKeeper ? this._endKeeper.line(put) : put()), // B-7b3d: a line of the page's own, in view for who stands at the end
      whoAsks: () => whoFacts(this.app, this.sessionId),
      leadAsks: (p) => { const of = { requestId: p.requestId }, open = !p.resolved, lies = open ? liesOf(this.app, this.sessionId, of) : null; return { words: liesWords(t, lies), answered: open ? '' : answeredWords(t, answerTo(this.app, this.sessionId, of)) }; },
      getSessionCtx: () => this._getSessionIds(), // view-only/terminated windows keep host+cwd via openSpec
      resumeCancelWords: (c) => this._resumeCancelSay(c), // r12958 (6): this page's Cancel ended the load — «You cancelled», said once
      // lane door-healthy-chat: how many permission prompts this conversation has shown (the loaded ones + the pending set) — the third offers «let it work in this folder»
      getPermissionPromptCount: () => { if (this._asksEach) return 0; const ids = new Set(); for (const m of this._messages || []) { const p = m?.permission; if (p && p.requestId != null && p.kind !== 'user_input' && m.toolName !== 'AskUserQuestion') ids.add(String(p.requestId)); } for (const a of this._pendingAsks || []) if (a && a.kind === 'main') ids.add(String(a.requestId)); return ids.size; },
      getSourceWinId: () => this.winInfo?.id || null, // split tabs v2 (F2): a path opened here is born beside THIS window — never the active one
      onOpenArtifact: (b) => this._openArtifact(b, { pressed: true }), // lane artifacts-registries: the card and the chip's row share ONE door (B-23e5: pressed)
      undeliveredActsOf: (m) => this._undeliveredActsOf(m), // B-5a4d root unit 3 (r4682 M2): every render and re-render asks the view — the two acts, or the stopped view's words
      // In-chat ACTION buttons (Compact now): product-authored text, so the
      // send owns neither the draft slot nor the store — `carriesUserText`
      // stays false EXPLICITLY (round-8: the flag is the difference between
      // this caller and the design request below). Null-safe for view-only.
      onSendText: (txt) => this._chatInput?.sendText(txt, { carriesUserText: false }),
      // B-e243: a card's «Choose a model» opens the conversation's OWN model picker, as the status bar's click does (false: none drawn here)
      onOpenModelPicker: () => { const m = this._statusBar?.element?.querySelector('.chat-status-model'); if (!m) return false; m.click(); return true; },
      ws: wsManager,
      sessionId,
      app,
      fromFile: !!cards,
      backend: winInfo.backend || winInfo.titleMeta?.backend || 'claude',
      compact: this._compact,
      messageList: this._messageList,
      onPermissionResolve: () => { this._hideTyping(); this._updateRuns(); },
      onFork: (uuid, msg) => this._forkFromMessage(uuid, msg),
      onRewind: (msg) => this._rewindFromMessage(msg), // B-437e «Rewind to here»
      canRewind: () => !this._readOnly, // …only where the conversation is live in this view
      // the touch message menu from each message's … button (lane mobile-select — a long press on the words selects)
      onMsgMenu: (msg, x, y) => this._showMsgMenu(msg, x, y),
      // A 'queued' chip on a bubble is a second entry point for the same op as
      // the strip's Steer button — one path, one ws message. The renderer asks
      // the VIEW what the queue allows (harness row ∧ running wrapper), so
      // there is exactly one definition of "can steer".
      onQueueChipClick: (msg) => this._steerQueuedMessage(msg),
      getQueueCaps: () => this._queueCaps(),
      // B-f3d9 U2's follow 2 (主开发 r10469 (1)): the renderer's FIRST draw asks the same two things the redraw road asks — may it be
      // pressed (`_queueChipSteer`: a bubble being handed may not) and the words (`_handingWords`)
      queueChipFor: (msg) => ({ steer: this._queueChipSteer(msg), words: this._handingWords(msg, { steerStops: this._steerStops() }) }),
      // live sub-agent traffic (2026-09-07): only the view knows whether a
      // collab card is still the one the next row lands in on a live turn
      peerFold: { isOpen: (id) => this._peerOpen.has(id), set: (id, open, el) => this._setPeerOpen(id, open, el) },
      isCollabLive: (msg) => this._noteCollabHeadPainted(msg?.id, this._liveCollabId() === msg?.id),
      // SendUserFile links (owner ruling 8(c)): toolCallId → the rows the
      // server published for that call. Filled by the live broadcast AND by
      // one /api/pages read on attach, so a reloaded history shows the same
      // links a live session does.
      getPublishedFiles: () => this._publishedUserFiles,
      // a Workflow run the server judged STALLED from its run dir — the card's chip
      // reads it at render; `_setWorkflowVerdict` patches the cards already drawn
      getWorkflowVerdict: (runId) => this._workflowVerdict(runId),
    });

    // Position indicator (shows when not at bottom, e.g. "120-170 / 3000")
    this._posIndicator = document.createElement('div');
    this._posIndicator.className = 'chat-pos-indicator hidden';
    if (this._chatScale !== 1) this._messageList.style.zoom = this._chatScale;
    container.appendChild(this._messageList);
    this._waits = createWaits({ draw: (m) => this._renderers.renderUserMsg(m), chip: (el, m) => ChatRenderers.applyQueueChip(el, m, null), follow: () => { if (this._pinned) this._scrollToBottom(); }, stands: (x) => this._standsElsewhere(x) });
    if (this._chatScale !== 1) this._waits.el.style.zoom = this._chatScale;
    container.appendChild(this._waits.el);   // (beside the list, never in it)
    container.appendChild(this._posIndicator);
    // lane chat-needs-you-card: what THIS conversation asks of you (its For-you items) — cards inside the records that filed them
    // THE ATTENTION DOCK (lane needs-card-tail r10 — the owner 2026-10-30: «…不要停靠在聊天内容本身里了，而是体现出"这是专门停靠
    // 等我操作的事情，不会随着 chatview 浮动"的一个 UI»): what this conversation waits on the owner for is WINDOW CHROME — a
    // fixed strip between the transcript and the message box, never inside the virtual-scroll list (it does not move when the
    // transcript scrolls); empty ⇒ absent. Its contents are the needs cards' pass (chat-needs-card.js _dockPass)
    this._attnDock = document.createElement('div');
    this._attnDock.className = 'chat-attn-dock';
    this._attnDock.hidden = true;
    this._attnDock.setAttribute('role', 'region');
    this._attnDock.setAttribute('aria-label', t('Waiting for you'));
    this._needsCards = new NeedsCards(this);
    this._needsCards.start(winInfo?._listenerCtl?.signal);
    const named = () => { for (const c of this._messageList.querySelectorAll('.chat-permission-inline')) c._named?.(); this._setPendingAsks(this._asksAll || []); };
    const answeredNow = () => { named(); for (const m of this._messages || []) { const p = m && m.permission, e = p && p.resolved && this._elements?.get(m.id); if (e && !e.querySelector('.chat-permission-inline') && this._renderers._leadAnswered(p)) this._renderers.renderPermissionOverlay(e, m); } };   // (a step that is through has no such line: one that its lead allowed gets it as its answer is read)
    this._unNamed = app?.sidebar?.hearList?.(named); this._unAnswered = onAnswers(answeredNow, winInfo?._listenerCtl?.signal);   // (a card may stand before this page's list does, and a name or a team may change while it waits)

    // Scroll minimap — semantic scrollbar showing turns
    // The minimap's pointer events live on the CONTAINER, not on the message
    // list — none of the four list listeners that end the resume settle ever
    // see a minimap drag, so the landing itself is the navigation stamp
    // (round-2 verifier's MAJOR: a minimap/search/run-bar jump 400ms into a
    // desktop resume was yanked back to the live tail 2.2s later).
    // (`of`: the map's file, taken before the press lays a list that waits; `_mapSeat`, `_mapLine`: the map may be the old list's, src/lib/chat-picture.js; `ts`: a turn whose place in the new one is not known)
    this._chatMinimap = new ChatMinimap(container, this._messageList,
      // (`older`: a place the hub's list let go of, src/lib/chat-floor.js: the turn's own time, or that place's share of the older part)
      (idx, turn) => { const of = this._gapMapFile || null, at = this._mapSeat?.(idx) ?? idx; this._noteUserNav('minimap'); return at.ts ? this._jumpToFileTime(at.ts, null) : this.jumpToIndex(at, { older: () => (turn ? this._jumpToFileTime(turn.ts, turn.line, turn, of) : this._jumpByShare(at)) }); },
      (ts, line, turn) => { const at = this._mapLine ? this._mapLine(line) : line, of = this._gapMapFile || null; this._noteUserNav('minimap-time'); return this._jumpToFileTime(ts, at, turn, of); });
    this._chatMinimap.listFrom = () => this._floorAt();
    // Sync minimap bounds on resize
    // Minimap ResizeObserver is handled by ChatMinimap internally

    // Scroll-to-bottom / pin button (shown when unpinned, with new message count)
    this._newMsgCount = 0;
    this._scrollBtn = document.createElement('button');
    this._scrollBtn.className = 'chat-scroll-btn hidden';
    this._scrollBtn.innerHTML = '\u2193';
    this._scrollBtn.title = t('Scroll to bottom');
    this._scrollBtn.onclick = () => {
      this._letSlabIn?.('scrollBtn');   // the newest messages are at hand (src/lib/chat-picture.js)
      if (this._teleported) { this.jumpToBottom(); return; }   // return to latest
      // A view whose rendered window still ENDS at the live tail just pins and
      // scrolls; one that paged into history (windowEnd < total after a trim)
      // refetches the tail — pinning a partial window at its DOM bottom is the
      // H2 lie (inc-mubvu3a4-x8sb). THE ARROW MEANS PIN (inc-mvl02dkn-gop0): a
      // LIVE window at the tail used to refetch too — a full DOM rebuild that
      // re-folded the run the owner had open, for nothing the view lacked.
      if (!(this._windowEnd < this._total && this._canPaginate)) {
        // A PRESS THAT KEEPS THE TAIL (lane needs-card-tail r8): stamped, the resume repair left armed (the pin snapshot,
        // the re-tail series, the unpin gate) — and, a click on its own button, it ends the settle WINDOW as every click
        // does (round 3): behind a ↓ in a window that had no repair, the re-measure's displacement unpins honestly, ↓ back
        this._noteTailPress('scrollBtn');
        this._resumeSettleUntil = 0;
        this._setPinned(true, 'scrollBtn');
        this._armScrollFine('scrollBtn'); // B-a7a9: every scroll event for 2 s after the press
        this._forceScrollToBottom();
      } else {
        this.jumpToBottom();
      }
    };
    // Wrap scroll button in a zero-height container between message list and input
    this._scrollBtnWrap = document.createElement('div');
    this._scrollBtnWrap.className = 'chat-scroll-btn-wrap';
    this._scrollBtnWrap.appendChild(this._scrollBtn);
    container.appendChild(this._scrollBtnWrap);
    container.appendChild(this._attnDock); // (lane needs-card-tail r10) below the ↓, above the message box — the window's chrome

    // Wheel at top edge: scroll event won't fire when already at scrollTop=0,
    // so use wheel to detect upward scroll intent and trigger pagination
    // Right-click on a message's LEFT INDICATOR STRIP (the role color bar) →
    // per-message metadata popup (model / token usage / request id / uuid).
    // Restricted to the strip so normal right-click (copy text…) keeps the
    // native menu everywhere else; long-press synthesizes contextmenu on touch.
    this._messageList.addEventListener('contextmenu', (e) => {
      const msgEl = e.target.closest('.chat-msg');
      if (!msgEl) return;
      const onStrip = e.clientX - msgEl.getBoundingClientRect().left <= 18;
      // TOUCH (design-mobile-gaps #5): a long-press on the message's CHROME —
      // its gutter, a toggle (Input / Output / Thinking), a picture — opens ONE
      // menu: copy / open in editor / fork from here / details (the per-message
      // hover buttons are hidden ≤768px — 21×16 px, they sat on the text — and a
      // 4 px strip is no long-press target). A long press on the WORDS never
      // arrives here: it is the platform's selection (lane mobile-select — the
      // door, utils.js installLongPressContextMenu, never synthesizes it and
      // stops the trusted one), and the same menu opens from each message's …
      // button (chat-renderers addMsgMoreBtn). A mouse keeps the native menu off
      // the strip (copy text…) exactly as before.
      if (!onStrip && !this.app?.isTouch) return;
      const msg = this._recordOf(msgEl);
      if (!msg) return;
      e.preventDefault();
      if (this.app?.isTouch) this._showMsgMenu(msg, e.clientX, e.clientY);
      else this._showMsgMeta(msg, e.clientX, e.clientY);
    });
    this._messageList.addEventListener('wheel', (e) => {
      // A wheel is a POSITIONING act: it ends the resume settle AND drops the
      // pin snapshot (inc-mtq5bpjt-0o0n) — the settle exists to suppress
      // INPUT-LESS displacement while a just-shown window re-measures, and it
      // must never hold up a reader who actually moved the view.
      this._notePositioning('wheel');
      // DIRECTION of the user's intent. Content growth (content-visibility
      // resolving a freshly paged batch) moves scrollTop with NO direction of
      // its own — native scroll anchoring pushes it numerically DOWN to keep
      // the view stable — and that was being read as "the user is scrolling
      // toward the end". This is the only reliable discriminator.
      if (e.deltaY) { this._wheelDir = e.deltaY > 0 ? 1 : -1; this._wheelDirAt = Date.now(); }
      if (e.deltaY && !e.ctrlKey && !this._innerTakes(e)) this._handGoes(e.deltaY, e.deltaMode ? Infinity : Math.abs(e.deltaY));   // (a card's own block that scrolls, a pinch: not the list)
    }, { passive: true });
    this._messageList.addEventListener('touchmove', () => this._notePositioning('touch'), { passive: true });
    // …and which way: a finger that moves down takes the list up. Whose the pull is, the list's or a card's own scrolling block's, is asked as the finger
    // sets out and where it turns, never at each move: the browser gives a pull to one of them, and the question reads the layout
    let fingerY = null, fingerId, fingerWay = 0, fingerInner = false;
    this._messageList.addEventListener('touchstart', (e) => {
      fingerY = e.touches?.[0]?.clientY ?? null; fingerId = e.touches?.[0]?.identifier; fingerWay = 0;
      // A FINGER'S MOVES ARE TOLD TO WHAT IT WENT DOWN ON for as long as it is down, and a piece of the reply that draws that text anew takes it off the page:
      // the list would hear no more of the pull, and the follow would be written under the finger. So that text is listened to itself, from then on
      const on = e.target;
      if (on === this._messageList || !on?.addEventListener) return;
      const held = new AbortController(), opts = { passive: true, signal: held.signal };
      on.addEventListener('touchmove', (m) => { if (!on.isConnected) { this._notePositioning('touch'); pulls(m); } }, opts);
      for (const type of ['touchend', 'touchcancel']) on.addEventListener(type, (m) => { if (m.target === on && !m.targetTouches?.length) held.abort(); }, opts);   // (the last finger that went down on it is up; one on a link in it tells its own lift here too)
    }, { passive: true });
    const pulls = (e) => {
      const first = e.touches?.[0], y = first?.clientY ?? null, deltaY = y == null || fingerY == null || first.identifier !== fingerId ? 0 : fingerY - y;   // (of two the first is up: how far apart they are is no way gone)
      fingerY = y; fingerId = first?.identifier;
      if (e.touches.length > 1) { fingerWay = 0; this._handGoes(0); return; }   // a pinch, or a pan whose way is not read
      if (!deltaY) return;
      if (Math.sign(deltaY) !== fingerWay) { fingerWay = Math.sign(deltaY); fingerInner = this._innerTakes({ target: e.target, deltaY }); }
      if (!fingerInner) this._handGoes(deltaY, Math.abs(deltaY));
    };
    this._messageList.addEventListener('touchmove', pulls, { passive: true });
    // Scrollbar drags and keyboard paging produce NO wheel/touch events — they
    // must still count as user input for the positive-evidence gate below
    // (inc-mspemym2 round 5), or those readers stall at the window end.
    // A CLICK IS NOT A POSITIONING ACT (round-3 verifier's MAJOR): a plain
    // pointerdown says the reader is HERE, not that they moved the view, so it
    // stamps input and may end the settle WINDOW — but it keeps the pin
    // snapshot and the re-tail series, or the resume's own input-less
    // displacement reproduces the incident behind the click. A press ON THE
    // SCROLLBAR GUTTER is the exception: it is a drag in progress, and every
    // scroll it produces is positioning (round-4 verifier's MAJORs — the drag
    // is keyed on WHERE the press landed, not on how soon a scroll follows).
    // On its TRACK the press itself is the act, as a notch of the wheel is: the
    // page it scrolls may come after the release (2.369.459, in the first seconds
    // after a window was shown: 12 of 12 taken back to the end).
    this._messageList.addEventListener('pointerdown', (e) => {
      this._noteUserInput();
      this._pointerDownOnScrollbar = !(e.button > 1) && this._pointerOnScrollbar(e);   // (the right button moves no bar, and its release may go to the system's menu: held for good)
      this._pointerDownScrollTop = this._messageList.scrollTop;
      // a press on the scrollbar, stamped: a jump's hold lets go at it (r1175, chat-view-seek _scrollElStable)
      if (this._pointerDownOnScrollbar) this._gutterPressAt = Date.now();
      if (this._pointerDownOnScrollbar && this._pressPages(e)) {
        this._notePositioning('scrollbar-track');
        if (this._pinned) this._handGoes(-1);   // from the end a track pages no other way
      } else if (this._pointerDownOnScrollbar) this._handGoes(0);   // the thumb, whose scrolls say which way; or the track too near it to be told from it
    }, { passive: true });
    // B-ef04 (int358's race hunt on 571f1903: a turn landing grew the drafted row and the tail pin scrolled the card ~110 px between
    // the person's aim and the press — the click opened the NEIGHBOUR's conversation): THE PRESS-ARM RULE FOR A ROW THAT OPENS A
    // CONVERSATION (MOVED_PRESS_ROWS). The AIM is the pointer's last real move — or where a finger / a pen lands (no hover before it)
    // — and the row under it (`_aimAt`, `_aimKey`); the list's moves are stamped (`_listMovedAt`: the tail pin, a fold pass, its
    // restore). A press on a row OTHER than the aimed one, the list moved since the aim and within ARM_MS, landed on a row that came
    // under a still pointer — refused and said; the same row pressed passes however the list streams (the adversarial read: a rule
    // on the move alone refused every tap for a whole streamed turn). A key's press (detail 0) aims at its focus — never refused
    // THE CURE (主开发's must on 487a63379 — a person who scrolls with the wheel and then clicks without moving the mouse was refused
    // for as long as a turn streamed): THE LAW — A PRESS IS REFUSED ONLY WHEN THE LIST MOVED BY ITSELF AFTER THE PERSON LAST CHOSE
    // WHERE TO POINT. The person's own scroll (a wheel, a paging key, a touch pan) IS a choice: when it ends the aim is the row then
    // under the pointer (`_reaim` — its last known place, one hit test a scroll). The aim is kept as the row's KEY, never its node
    const aim = (e) => { this._aimAt = performance.now(); this._aimX = e.clientX; this._aimY = e.clientY; this._aimKey = pressKeyOf(e.target?.closest?.(MOVED_PRESS_ROWS)); };
    this._messageList.addEventListener('pointermove', aim, { passive: true });
    this._messageList.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') aim(e); }, { passive: true });
    // (cure 2, 主开发's verdict on 3b196bfae: the re-aim is armed from THE ONE note of the person's positioning — _notePositioning →
    // _chooseAim: a wheel, a touch, a paging key from the list OR from the message box, a scrollbar drag, one road; its end flushes it)
    this._messageList.addEventListener('scrollend', () => { if (!this._reaimT) return; clearTimeout(this._reaimT); this._reaimT = 0; this._reaim(); }, { passive: true });
    this._messageList.addEventListener('click', (e) => {
      const row = e.detail === 0 ? null : e.target?.closest?.(MOVED_PRESS_ROWS);
      if (row && this._reaimT) { clearTimeout(this._reaimT); this._reaimT = 0; this._reaim(); } // cure 2: a press inside the re-aim's window flushes it first
      if (!row || !this._pressMovedUnder(pressKeyOf(row))) return;
      e.stopPropagation(); e.preventDefault();
      showToast(t('That button moved under the pointer just now — read it, then press it again'));
    }, { capture: true });
    // …and the press ends wherever the pointer is RELEASED — a scrollbar drag
    // routinely leaves the element, so this listens on the window, bound to the
    // window's AbortController like every other document-level listener here
    // (listener-lifecycle law). Views whose winInfo has no controller (subagent
    // viewers) are covered by the removeEventListener in dispose().
    this._endPointerPress = () => { this._pointerDownOnScrollbar = false; };
    const pressSignal = winInfo?._listenerCtl?.signal;
    window.addEventListener('pointerup', this._endPointerPress, { passive: true, signal: pressSignal });
    window.addEventListener('pointercancel', this._endPointerPress, { passive: true, signal: pressSignal });
    // ONE collab-age ticker per ChatView (2026-09-07), owned by the window's
    // AbortController like every other window-scoped listener: a per-message
    // interval over a burst of fifty coalescing rows is fifty timers nobody
    // ever cancels. dispose() clears it too (a view can die while its window
    // lives on — tab swap, view replacement), and takes this listener off the
    // window's signal: left there it held each replaced view till the close.
    if (pressSignal) pressSignal.addEventListener('abort', this._endWithWindow = () => this._stopCollabTick(), { once: true });
    this._messageList.addEventListener('keydown', (e) => {
      // NAVIGATION keys move the view — everything else is mere input.
      if (NAV_KEYS.includes(e.key)) this._notePositioning('key');
      else this._noteUserInput();
      const way = /^(Arrow|Page)Up$|^Home$/.test(e.key) || (e.key === ' ' && e.shiftKey) ? -1 : /^(Arrow|Page)Down$|^End$|^ $/.test(e.key) ? 1 : 0;
      if (way) this._handGoes(e.target?.closest?.('input, textarea, select, [contenteditable]') ? 0 : way);   // a caret's key: the list may go nowhere by it
    });
    // FOCUS EXPOSES ITS CARD IN THE FOCUS EVENT'S OWN TASK (the reader's band,
    // _syncAxExposure): Tab / Shift+Tab / .focus() can land inside a band-hidden
    // card, and the pass that exempts the focused card runs ≥ AX_SYNC_DEBOUNCE_MS
    // later (never, for a .focus() without a scroll) — focus sat under
    // aria-hidden, and Chrome 153 had to repair our markup itself ("Blocked
    // aria-hidden on an element because its descendant retained focus"; other
    // engines need not). No layout read for it: the attribute leaves in the same batch
    // as the focus change, and the pass that follows keeps the card exposed
    // through its activeElement exemption. Gate: test-ax-budget ⑦.
    this._messageList.addEventListener('focusin', (e) => {
      const card = this._axCardOf(e.target);
      if (card && card.getAttribute('aria-hidden') === 'true') card.removeAttribute('aria-hidden');
      this._scheduleAxSync('focus');
      this._focusScroll(e.target);
    });
    this._messageList.addEventListener('wheel', (e) => {
      if (!this._canPaginate) return;
      if (e.deltaY > 0) this._startWait?.end();   // turned round: the notch that waits for the start is taken back
      const list = this._messageList;
      // the notch in px (deltaMode 1 = lines, 2 = pages) — in the LIST's layout px, the unit of scrollTop and of the carry it
      // lands (B-3e8b, measured: at a chat font of 16 or a UI scale of 125 % a notch moves the view its viewport px over the
      // zoom, and a carry kept in viewport px landed 43 / 74 px past it); a page is the list's own height already
      // (a pinch or Ctrl+wheel is the browser's own zoom, and a card's own scrolling block takes its notch itself (_innerTakes): neither
      // asks the list for px, so none are kept)
      const px = e.ctrlKey || this._innerTakes(e) ? 0 : Math.abs(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * list.clientHeight : e.deltaY) / (e.deltaMode === 2 ? 1 : (this._listZoom?.() || 1));
      // what the notch can scroll into NATIVELY in its direction — the browser
      // clamps the rest away, so it is ours to carry: `over`, never read off the
      // room alone (_overNotch: this listener is passive, the scroll may be done)
      const roomUp = list.scrollTop;
      const roomDown = list.scrollHeight - list.scrollTop - list.clientHeight;
      const over = this._overNotch(e.deltaY < 0 ? 'up' : 'down', px, e.deltaY < 0 ? roomUp : roomDown);
      // THE NOTCH IS NEVER LOST AT A LANDING (主开发 r7518 (c) / r7523 — the fault 2.369.429 ships naming): a landing writes scrollTop in
      // a task the compositor is handed only with the NEXT frame, and a notch the page lets the browser scroll in between is scrolled
      // from the place BEFORE the landing (the top: clamped, the notch gone — test-chat-first-hold §4i «together»). In the landing's
      // frame the page scrolls itself what of the notch that place had no room for, from the place the landing left. The rest of it the
      // browser scrolls, whatever is said here: a passive listener holds no scroll back (its preventDefault does nothing)
      if (this._landingFrame && px > 0 && (e.deltaY < 0 ? roomUp : roomDown) >= px) {
        this._ownWrite();
        if (over > 0) { list.scrollTop += e.deltaY < 0 ? -over : over; this._gapSettle?.notch?.(list.scrollTop - roomUp); this._trace('wheelSelf', { dir: e.deltaY < 0 ? 'up' : 'down', px: Math.round(over), st: Math.round(list.scrollTop) }); }
        return;
      }
      if (e.deltaY < 0 && (roomUp < 10 || px > roomUp)) {
        // NOTHING EARLIER (inc-mvl02dkn-gop0): the conversation's start is the
        // window's start — the notch pages nothing, so it carries nothing and
        // unpins nothing here (a one-screen live chat at the top IS at the
        // tail; one a few px taller is let go of by the scroll itself, _letsGo).
        if (!this._hasEarlier()) { if (this._startUnknown()) this._awaitStart(over); else this._noEarlier(roomUp < 10); return; }
        // THE NOTCH IS NOT LOST (inc-mubvu3a4-x8sb): at the top edge a wheel-up
        // has nothing to scroll into, and while a slab is in flight (`_loading`,
        // held 300 ms past the landing) this handler used to drop it outright —
        // a trackpad fling paid one notch to trigger the load and lost the
        // rest, parking the reader at the top of the fresh slab. THE OVERSHOOT
        // IS CARRIED (verifier r1: the first cut carried only a notch that
        // STARTED at the edge, so a 700 px notch beginning 232 px from the top
        // still lost 468 px and the fling parked at scrollTop 43 with 2,178
        // messages above): the part of the notch the browser cannot deliver
        // (`over`) rides into the landing through _applyWheelCarry —
        // bounded PER LANDING (_carryMost: one viewport for a page of the
        // window, more for a page that lands by line) — and a notch that arrived during the
        // lockout re-arms the extend when it lifts (_liftLoadLock), leaving
        // its trace here first. A wheel's px are the reader's own ask —
        // intent, not displacement.
        this._addWheelCarry('up', over);
        if (this._loading) { this._wheelPending = 'up'; this._trace('wheelTop', { st: Math.round(roomUp), eaten: 1, carry: Math.round(this._wheelCarry || 0) }); return; }
        // A wheel-up that PAGES is also a statement of intent to leave the
        // live tail — unpin explicitly (inc-mspemym2, round 5): under
        // collapsed geometry scrollTop can be 0 while still pinned, and a
        // pinned view that pages up gets yanked straight back to the bottom
        // by the pin machinery on the next live edit — the visible bounce.
        this._setPinned(false, 'wheelUp');
        this._trace('wheelTop', { st: Math.round(list.scrollTop), sh: list.scrollHeight, ws: this._windowStart, tp: this._teleported ? 1 : 0, carry: Math.round(this._wheelCarry || 0) });
        this._pageUp();   // a page of the list, or by the file's lines what is older than it (src/lib/chat-floor.js)
        if (this._landsByLine('up')) this._dropUnasked('up');  // a road that asks nothing now leaves nothing to wait for
      } else if (e.deltaY > 0 && (this._teleported || list.scrollHeight - list.clientHeight > 50) && (roomDown < 10 || px > roomDown)
          && (this._teleported || this._windowEnd < this._total)) { // nothing later (the live tail): nothing to carry, nothing to page (inc-mvl02dkn-gop0)
        // THE BOUNCE (inc-msor3oax, still reproducing on 2.305.0): with a
        // fresh batch's heights unresolved the list has NO scrollable range
        // (sh === ch === 755 in the capture), so "parked at the bottom edge"
        // and "parked at the top edge" are the SAME position — one downward
        // wheel tick (or the momentum tail of the user's UPWARD gesture)
        // fired extendBottom and yanked the window back to the live tail,
        // about once a second for as long as they kept paging up. The 2.301.0
        // guard covered the SCROLL handler, but a collapsed list produces NO
        // scroll events — the wheel handler is the only path that runs, and
        // it was unguarded. Requiring a REAL scrollable range is what makes
        // the bottom edge distinguishable from the top edge at all. (A jumped-to
        // page is no window that could be yanked: it is read on by file line, and
        // among folded steps it may be shorter than the view.)
        // BOTTOM edge mirror of the top-edge fix above: parked at max
        // scrollTop, wheel events keep coming but scroll events DON'T — the
        // window-mode branch was missing here, so scrolling back down through
        // history stalled at the rendered window's end and only a jiggle
        // (up+down = one scroll event) advanced it a page at a time (real
        // report: "得不断上翻下翻才会触发往下一点点").
        // …and the mirror of the carry above: a wheel-down that reaches the
        // DOM's bottom edge with newer history still to load (the H2 lie was
        // that this edge re-pinned; now it pages, and the notch's overshoot
        // rides into the landing)
        this._addWheelCarry('down', over);
        if (this._loading) { if (!this._teleported && this._windowEnd < this._total) this._wheelPending = 'down'; this._trace('wheelBottom', { st: Math.round(list.scrollTop), eaten: 1, carry: Math.round(this._wheelCarry || 0) }); return; }
        this._trace('wheelBottom', { st: Math.round(list.scrollTop), sh: list.scrollHeight, we: this._windowEnd, total: this._total, tp: this._teleported ? 1 : 0, carry: Math.round(this._wheelCarry || 0) });
        if (this._teleported) { this._maybeSeekLater(); this._dropUnasked('down'); }   // teleported: seek newer by line
        else if (this._windowEnd < this._total) this._extendBottom();
      } else if (e.deltaY && this._wheelCarryDir && (e.deltaY < 0) !== (this._wheelCarryDir === 'up')) {
        this._clearWheelCarry('reversal'); // a reversal cancels a carried notch
      } else if (over > 0 && this._notchGoes() && (e.deltaY < 0 ? this._hasEarlier() : this._teleported || this._windowEnd < this._total)) {
        // THE ROOM READ IS LONG ENOUGH AND YET SPOKEN FOR (主开发 r19125): the notch before still has some of it to go, and is seen to move the
        // list. What is left over is kept, and no more: the page is asked as ever, where the scroll that runs comes near the edge
        this._addWheelCarry(e.deltaY < 0 ? 'up' : 'down', over);
      }
    }, { passive: true });

    // Scroll detection: pin-to-bottom + auto-load earlier messages (throttled)
    let scrollTick = false;
    this._messageList.addEventListener('scroll', () => {
      this._placeSoon?.();   // where the reader stands (src/lib/chat-place.js)
      this._scheduleAxSync('scroll'); // the reader's band follows every scroll, programmatic ones included (a jump moves the band with it); debounced, no read here, gated on suspension inside
      if (scrollTick) return;
      scrollTick = true;
      requestAnimationFrame(() => {
        scrollTick = false;
        const was = this._geomSeen, shWas = was?.sh;   // B-7b3d: as the last scroll was told, for `stays` below
        if (this._suspended) return; // hidden-desktop window: geometry is meaningless, decide nothing
        this._notchMoved?.();
        const { scrollTop, scrollHeight, clientHeight } = this._messageList;
        this._geomSeen = { st: Math.round(scrollTop), sh: scrollHeight, ch: clientHeight, t: Date.now() }; // _armScrollFine's
        // floating run bar (2.369.37): same frame, same layout pass, no decisions
        this._updateRunBar(scrollTop);
        if (this._programmaticScroll) return; // don't interfere with programmatic scrolls
        if (scrollTop < 2 * clientHeight) this._askWalkOnce();   // E4 line 6 (主开发 r9600): a person's first turn toward older history — within two viewports of the first card
        // SCROLLBAR DRAG (round-3 MAJOR, re-keyed in round 4): the one
        // positioning act with no event of its own — a scroll produced while a
        // press on the scrollbar GUTTER is held. Stamped HERE, above the settle
        // return, because the drag must be able to end the very settle it
        // starts inside; a press in the content area never gets here, so the
        // resume's own displacement can no longer masquerade as a drag.
        if (this._pointerDragScroll(scrollTop)) this._notePositioning('scrollbar-drag');
        if (this._pointerDownOnScrollbar && was && Math.round(scrollTop) !== was.st) this._handGoes(Math.round(scrollTop) - was.st);
        // RESUME SETTLE (inc-mtq5bpjt-0o0n): a window that was JUST un-hidden
        // is still re-measuring — the capture shows scrollTop transiting
        // 1967→0→1976→3297→1950 in 240ms with zero user input. Decide nothing
        // (not even the pin) off that geometry; the pin state the window had
        // when it was hidden is the truth until it settles — and it closes only
        // AFTER the pinned re-tail runs (it carries that timer's slack), so no
        // displacement can slip between them. A POSITIONING act clears it and
        // the repair with it; a bare click only ends the window (see
        // _notePositioning vs _noteUserInput).
        // It sits BELOW the run-bar readout on purpose (round-2 verifier's
        // minor): the bar is a READOUT of the frame's scrollTop, not a
        // decision, and returning above it froze the 2.369.45 floating bar for
        // the whole settle — a resumed window showed the wrong run label (or
        // kept a stale one) for 1.24s. Everything BELOW here is a decision.
        if (Date.now() < (this._resumeSettleUntil || 0)) return;
        // COLLAPSED-GEOMETRY GUARD (inc-mso818ry, first real catch by the
        // 2.264.0 scroll tracer): while content-visibility leaves a fresh
        // batch unresolved, scrollHeight collapses to ≈clientHeight — "at
        // top" AND "at bottom" become SIMULTANEOUSLY true, so the pin
        // re-engaged at scrollTop 0, extendBottom yanked the window back to
        // the live tail, and paging up bounced the user to the bottom every
        // ~1s for 50 seconds straight (trace: sh 782 on every pathological
        // landing vs 2857+ on healthy ones). With messages outside the
        // window and >10 rendered, that geometry is INDETERMINATE — make NO
        // boundary decision; heights resolve within ~1s and the next scroll
        // event re-evaluates honestly.
        // The indeterminacy is TRANSIENT — it lasts only while content-
        // visibility resolves the batch we just inserted — so the guard is
        // scoped to a settling window after a structural mutation rather than
        // to an absolute pixel threshold. A fixed 200px (2.301.0) was too
        // tight for the field data: the incident's landings measured 782, 923
        // and 997 against a ~600-700px list, so two of the three slipped
        // through; widening the pixel bar instead would make a genuinely
        // SHORT partial window skip decisions forever and paging up would
        // stop working. "Less than one viewport of scrollable range, within
        // 1.5s of a structural change" catches every recorded landing and can
        // never stick.
        const partialWindow = this._windowStart > 0 || this._windowEnd < this._total;
        const settling = Date.now() - (this._lastStructuralAt || 0) < 1500;
        if (partialWindow && settling && scrollHeight - clientHeight < clientHeight
            && this._messageList.childElementCount > 10) {
          this._trace('collapsedGeomSkip', { st: Math.round(scrollTop), sh: scrollHeight, ch: clientHeight });
          return;
        }
        const atBottom = scrollHeight - scrollTop - clientHeight < 50;
        this._handAtEnd(scrollTop, scrollHeight - scrollTop - clientHeight);   // a person who leaves the end, or comes back to it
        // PINNED ⇔ AT THE LIVE TAIL (inc-mubvu3a4-x8sb, H2): the bottom of the
        // DOM is the middle of history after an upward page — re-pinning there
        // (`repin we:1851 total:3201`) handed the reader to the pinned auto-
        // follow, which walked them to the tail with no input. The DOM edge is
        // a paging boundary (pageDown below); only the live tail is a pin.
        const atTail = atBottom && this._atLiveTail(scrollTop, scrollHeight, clientHeight);
        const repin = this._repinVerdict(atTail);
        if (repin === 'skip') this._trace('repinSkipPageUp', { st: Math.round(scrollTop), sh: scrollHeight, ch: clientHeight, ws: this._windowStart });
        else if (repin === 'repin') {
          this._trace('repin', { st: Math.round(scrollTop), sh: scrollHeight, ch: clientHeight, we: this._windowEnd, total: this._total,
            structAge: Date.now() - (this._lastStructuralAt || 0), n: this._messageList.childElementCount,
            fsb: this._fsbActive ? (this._fsbFrames || 0) : -1, posAgo: this._lastPositionAt ? Date.now() - this._lastPositionAt : -1 });
          this._setPinned(true, 'tail');
        } else if (!atBottom) {
          // POSITIVE-EVIDENCE UNPIN GATE (round-2 verifier's minor): the
          // settle window was a one-shot CLIFF — the resume's re-measure keeps
          // moving scrollTop after it expires, and an input-less displacement
          // at resume+1400ms unpinned a pinned window and stranded it in
          // history (3/3 sessions). So the UNPIN obeys the same law as every
          // paging trigger: within the resume horizon, with the pin snapshot
          // still saying "this window was at the live tail" and no scroll or
          // navigation since the resume, an atBottom→false transition is
          // DISPLACEMENT, not intent — keep the pin and re-assert the bottom.
          // A real wheel/touch/nav-key/drag or any nav clears the snapshot,
          // so a reader who scrolls away at +1400ms unpins and pages normally
          // — but a mere CLICK does not (round-3 MAJOR: it left the resume's
          // own displacement free to strand the window behind the click).
          if (this._pinned && this._resumeDisplacement()) {
            this._trace('unpinSkipResume', { st: Math.round(scrollTop), sinceResume: Date.now() - (this._resumeAt || 0) });
            this._scrollToBottom();
            return;
          }
          if (this._pinned && this._followOwed && this._wentUp(scrollTop) === false) return;   // a reply grew under a hand that does not go up: its end is owed
          if (this._endKeeper?.stays(shWas)) { this._scrollToBottom(); return; }   // B-7b3d: the box got smaller since this scroll, or its end is owed still
          this._setPinned(false, 'scrolledAway', { st: Math.round(scrollTop), wheelAgo: this._lastUserScrollAt ? Date.now() - this._lastUserScrollAt : -1 });
          this._scrollBtn.classList.remove('hidden');
        }
        if (scrollTop >= 100) this._noEarlierSaid = false; // left the top: the next arrival may say «No earlier messages» again
        // INTENT GATE (inc-msorcsrl, the third capture — this is the real
        // mechanism): after paging UP, the fresh batch's heights resolve and
        // native scroll anchoring raises scrollTop to keep the view stable
        // (captured: 85 → 1466 in 26ms, which no wheel can produce). The
        // "near the end ⇒ extendBottom" rule read that as the user scrolling
        // down, trimmed the top, walked the window back toward the live tail
        // — and the user, still scrolling up, saw the page jump back. A
        // boundary EXTENSION must therefore agree with the user's actual
        // wheel direction; content-growth displacement has no direction.
        const dirAge = Date.now() - (this._wheelDirAt || 0);
        const goingUp = this._wheelDir < 0 && dirAge < 1200;
        const goingDown = this._wheelDir > 0 && dirAge < 1200;
        // DIRECTION LOCKOUT (2.308.0): the wheel gate above needs a recent
        // wheel event, so it does nothing for touch / scrollbar-drag /
        // keyboard readers, or when the reader pauses while a batch settles.
        // A mutation-induced displacement can never be evidence for the
        // OPPOSITE direction, whatever the input device — so for a moment
        // after each structural change, only the trigger that CONTINUES that
        // direction may fire. Short enough that a genuine reversal is never
        // held up (the reader cannot cross a viewport in 600ms).
        const structAge = Date.now() - (this._lastStructuralAt || 0);
        const lockUp = structAge < 600 && this._lastStructuralDir === 'down';
        const lockDown = structAge < 600 && this._lastStructuralDir === 'up';
        // PIN GATE (inc-mspemym2, round 5 — the first bounce's whole cascade):
        // a PINNED view is at the live tail by definition; the user is not
        // reading history, so the scroll handler must never page it upward.
        // The capture: content-visibility height resolution drifted scrollTop
        // 92→0 over 400ms with NO user input while pin stayed 1, the st<100
        // branch then walked the window up 4 slabs (200 messages), and the
        // pin machinery yanked 0→2141→0 against the pager's anchor restore —
        // the visible bounce. Real upward intent always arrives as a wheel-up,
        // which unpins first (wheel branch above + the atBottom update).
        // POSITIVE-EVIDENCE GATE for extendTop too (2.338.0, Windows freeze
        // audit): typing grows the input box, the scroller's clientHeight
        // shrinks, content-visibility re-resolution + scroll anchoring drift
        // scrollTop toward 0 with ZERO user input, and this branch paged 50
        // messages per bounce until history ran out — the round-5 disease
        // through the door the round-5 gates didn't cover. Same rule as
        // extendBottom below: recent REAL user input required; typing stamps
        // __vsInputResizeAt (chat-input autosize) and that never qualifies.
        const userRecentUp = this._lastUserScrollAt && (Date.now() - this._lastUserScrollAt < 1500);
        const inputResizing = (window.__vsInputResizeAt && (Date.now() - window.__vsInputResizeAt < 250))
          || (window.__vsViewportResizeAt && (Date.now() - window.__vsViewportResizeAt < 400)); // browser-window drag-resize = the same displacement, third door (2.339.1)
        if (!this._pinned && scrollTop < 100 && !this._loading && this._canPaginate && !goingDown && !lockUp
            && userRecentUp && !inputResizing && this._hasEarlier()) { // nothing earlier ⇒ no page (inc-mvl02dkn-gop0: 34 empty pageUps in 0.4 s)
          this._trace('pageUp', { st: Math.round(scrollTop), sh: scrollHeight, ws: this._windowStart, tp: this._teleported ? 1 : 0 });
          this._pageUp();
        }
        // Extend bottom when scrolling near end of rendered window. Teleport
        // mode seeks NEWER slabs by file line instead, so browsing continues
        // downward from a jump just like it does upward.
        // POSITIVE-EVIDENCE GATE (inc-mspemym2, the second bounce): while the
        // user is READING HISTORY (unpinned, partial window), extendBottom is
        // the destructive direction — its trimTop yanks the view toward the
        // live tail. The time-boxed gates above all EXPIRED in the capture
        // (cv height resolution outlasted the 1200ms wheel window and the
        // 600ms lockout; anchoring then pushed scrollTop into the "near the
        // end" band 2.5s after the last real wheel and extendBottom fired
        // with zero user input). Displacement is not intent (2.307.0) — so
        // this branch now requires RECENT USER INPUT (wheel/touch/pointer/
        // key, 1.5s), not merely the absence of contrary evidence. A real
        // downward reader produces a continuous input stream and never
        // notices; settling geometry produces none and can no longer fire it.
        const userRecent = userRecentUp;
        const reading = !this._pinned && this._windowEnd < this._total;
        if (scrollHeight - scrollTop - clientHeight < 300 && !this._loading && this._canPaginate
            && !goingUp && !lockDown && (!reading || userRecent) && !inputResizing
            && (this._teleported || this._windowEnd < this._total)) { // nothing later ⇒ no page, no trace (inc-mvl02dkn-gop0: 122 empty pageDowns crowded the ring)
          this._trace('pageDown', { st: Math.round(scrollTop), sh: scrollHeight, we: this._windowEnd, total: this._total, pin: this._pinned ? 1 : 0, reading: reading ? 1 : 0, input: userRecent ? 1 : 0, tp: this._teleported ? 1 : 0 });
          if (this._teleported) this._maybeSeekLater();
          else if (this._windowEnd < this._total) this._extendBottom();
        }
        this._updatePosIndicator();
        this._chatMinimap.setViewport(this._windowStart, this._windowEnd, this._total);
        if (this._gapMinimapActive) this._reportVisibleTsRange();
      });
    }, { passive: true });

    // Read-only viewers: status displays but no input
    if (this._readOnly) {
      container.classList.add('chat-no-content-visibility');
      this._mountSearch(container); // lane global-search-chrome: a dead conversation's hit lands too (ChatSearch.seek)

      // Minimal TODO + streaming status (no full ChatInput)
      this._todoDisplay = document.createElement('div');
      this._todoDisplay.className = 'chat-todo-display hidden';
      this._streamStatus = document.createElement('div');
      this._streamStatus.className = 'chat-stream-status hidden';

      const statusArea = document.createElement('div');
      statusArea.className = 'chat-input-area';
      statusArea.style.padding = '4px 16px';
      statusArea.append(this._todoDisplay, this._streamStatus);
      if (!cards) container.append(statusArea, this._statusBar.element);   // (they tell of a running chat or of a history; the cards of a terminal have a line of their own)
      container.tabIndex = -1;
      (cards ? cards.pane : winInfo.content).appendChild(container);

      this._messageList.addEventListener('click', (e) => {
        if (e.target.tagName === 'IMG' && e.target.classList.contains('chat-img')) {
          showImageOverlay(e.target.src); // property-assignment inside (XSS note in utils)
        }
        if (e.target.classList.contains('chat-agent-view-btn')) {
          e.stopPropagation();
          this._openSubagentViewer({
            threadId: e.target.dataset.threadId,
            agentId: e.target.dataset.agentId,
            parentToolUseId: e.target.dataset.parentToolId,
            subId: e.target.dataset.subId, // lane agy-subagent-cards: an Antigravity sub's timeline (sub-<subId>)
            description: e.target.dataset.desc,
          });
        }
        if (e.target.closest?.('.chat-sub-link[data-sub]')) { // lane agy-subagent-cards: [x](conversation://<id>) in the agent's text
          e.stopPropagation(); e.preventDefault();
          this._openSubagentLink(e.target.closest('.chat-sub-link[data-sub]').dataset.sub);
        }
      });
      this._handler = (msg) => {
        if (msg.type === 'msg' && msg.sessionId === sessionId) {
          this._onLiveOp(msg);
        } else if (msg.type === 'attached' && msg.sessionId === sessionId) {
          // H3 (the helper watch, 主开发 r7174): a READ-ONLY view (a helper's viewer) registers THIS handler, not the live one below —
          // its log's HEAD LINE is drawn here from every attach answer (the hub's earlierNotShown or loadPart, headLineText; '' removes
          // it), or a viewer never shows it (found by its pictures: test-helper-watch-chrome read the field on the page's socket and no
          // head line drawn)
          this.setHeadNote(headLineText(msg));
        } else if (msg.type === 'history-copy-moved') {
          this._hearCopyMoved(msg);   // B-1309 step A: a history window opened as one registers THIS handler — the one below is a live window's (and that window's still, once its session ended)
        } else if (msg.type === 'browser-trace-appended') {
          this._browserTrace?.onAppended(msg); // a stopped conversation reviewed while its resume acts: the key matches
        } else if (msg.type === 'browser-trace-status') {
          this._browserTrace?.onStatus?.(msg); // lane H verify r2 L5: "not recorded until <t>: <why>"
        }
      };
      this.ws.onGlobal(this._handler);
      this._stateHandler = (up) => { if (up) { this._copyHere(); this._askCards({ anew: true }); } };   // B-1309 step A: a new socket — the hub's note of this window went with the old one
      this.ws.onStateChange(this._stateHandler);
      this._startReadOnlyPolling();
      // Show Resume button for view-only history (skip subagent viewers)
      if (!cards) this._showResumeBar();
      return;
    }

    // Chat input area
    this._chatInput = new ChatInput(wsManager, sessionId, {
      getWindowSignal: () => this.winInfo?._listenerCtl?.signal || null, // B-bf17 (主开发 r8047 (3)): an upload line's tick stops at this window's close
      onSend: () => {
        this._letSlabIn?.('send');
        this.noteForkSend();   // 主开发 r13471: counted — said only if this window turns out to hold an ended fork
        // A SEND ALWAYS LANDS ON THE SENT MESSAGE (B-172e, inc-mt1zrvj3-wsr4):
        // a teleported seek slab keeps the window accounting it had before the
        // jump, so with nothing new since, `windowEnd < total` read "at the live
        // tail" — the send pinned the SLAB and scrolled to its bottom while every
        // live op is deferred in teleport mode (the sent message nowhere). Any
        // view that is not the live tail leaves for it, as the resume re-tail
        // already does; jumpToBottom exits teleport mode and holds the echo.
        // A SEND IS THE PERSON'S ACT (r5): a scroll during its tail fetch never
        // cancels its landing (`send` — only a newer press answers instead).
        if (this._teleported || this._windowEnd < this._total) { // B-172e ②
          this.jumpToBottom({ send: true });
        } else {
          // …and at the live tail it is stamped as it starts, like the ↓'s (lane needs-card-tail r7 — a needs card landing
          // whose read was out took the reader off the sent message: its gone() saw no act) — A PRESS THAT KEEPS THE TAIL
          // (r8): the stamp only, never the resume repair (r7's whole _noteUserNav ended it — a send within 2.8 s of the
          // window being shown again let the resume's own displacement unpin it, 3637 px up in history)
          this._noteTailPress('send');
          this._setPinned(true, 'send');
          this._scrollToBottom();
        }
      },
      onInterrupt: () => this.ws.send({ type: 'interrupt', sessionId: this.sessionId }),
      onLogin: () => this._onSlashLogin(), // lane signin-card-real-screen: «/login» opens the sign-in card
      onClear: () => this._noClearHere(), // «/clear» in a chat whose program has none (chat-cleared.js)
      // lane door-healthy-chat: PageUp / PageDown in the message box page the CONVERSATION — a positioning act like the list's own keys
      onPageKey: (dir) => { this._notePositioning('key'); this._handGoes(dir); this._messageList.scrollBy({ top: dir * Math.max(40, Math.round(this._messageList.clientHeight * 0.9)) }); },
      getCwd: () => this._getSessionIds().cwd,
      getHost: () => this._getSessionIds().host || null,
      // Dropline voice input (q-029 P0): the conversation's title + messages the PURE dictationContext reads (text blocks only)
      getVoiceFacts: () => ({ conv: String(this.sessionId || ''), title: String(this.winInfo?.name || ''), messages: this._cardsForDictation() }),
      openPlugins: () => this.app?.openPluginsDialog?.(),
      getUploadDir: () => (this.app?.settings?.get('chat.uploadDir') || '').trim(),
      // Touch devices: soft keyboards have no Shift+Enter — the enter key is
      // the ONLY way to type a newline, so it must insert one, not send
      // (2.234.0, real report). Send = the button. chat.touchEnterSends
      // restores enter-to-send for those who prefer it.
      isTouch: () => !!this.app?.isTouch,
      getConversation: () => (this._readOnly ? null : (this._getSessionIds() || {}).backendSessionId || null),   // row B-f5dc
      getBackend: () => (this._getSessionIds() || {}).backend || null,   // batch 20 cure: the picture door judges with THIS harness's limits
      getTouchEnterSends: () => !!this.app?.settings?.get('chat.touchEnterSends'),
      // chat.enterSends (desktop, default on): off ⇒ Enter inserts a newline and Ctrl/Cmd+Enter sends
      getEnterSends: () => this.app?.settings?.get('chat.enterSends') !== false,
      onQueueOp: (op, id, extra) => this._sendQueueOp(op, id, extra),
      // Alt+Enter in the composer runs the SAME contributed command the
      // registered keybinding does (owner: one verb, rebindable by plugins).
      onSteerChord: () => runCommand(STEER_NOW_COMMAND, { view: this }),
      onHoldChord: () => runCommand(HOLD_NOW_COMMAND, { view: this }),
      onSteerSend: (msgId) => this._steerAfterSend(msgId),
    });
    this._chatInput.popupContainer = container;
    // the `stash` fact read before the composer existed (the sidebar's last copy, at construction)
    if (this._stashFact) this._chatInput.setStash(this._stashFact.stash, { turn: this._stashFact.turn });
    if (this._todosOffFact) this._chatInput.setTodosOff(true);   // row B-5e94: put away already, on another page or before a reload
    if (this._resumedFact) this._chatInput.setResumedBy(this._resumedFact);   // piece 7 rule 3: what resumed it, read before the composer existed
    this.noteTeam(); queueMicrotask(() => { if (!this._disposed) this.winInfo?._sitsIn?.(); });   // row B-5418 (`_sitsIn`: the team's window in whose seat its own was made lays the talk over it, before anything of it is painted)

    // THE CHORD'S KEYBINDING. Per view (its `when` scopes it to this window,
    // and the binding leaves with the view), bound to the window's
    // AbortController AND disposed explicitly — a view can be replaced while
    // its window lives on. Registering the same chord from several open chat
    // windows is legal precisely because each carries a `when`.
    this._steerKeyDispose = registerKeybinding({
      key: 'alt+enter',
      command: STEER_NOW_COMMAND,
      when: (ctx) => steerTargetView(ctx) === this && this._canSteerComposer(),
      signal: winInfo?._listenerCtl?.signal,
    });
    this._holdKeyDispose = registerKeybinding({
      key: 'alt+enter',
      command: HOLD_NOW_COMMAND,
      when: (ctx) => steerTargetView(ctx) === this && this._canHoldComposer(),
      signal: winInfo?._listenerCtl?.signal,
    });
    this._setupChatDrop(container);

    this._mountSearch(container);
    container.tabIndex = -1;
    winInfo.content.appendChild(container);

    container.appendChild(this._chatInput.element);
    container.appendChild(this._statusBar.element);

    // Clear waiting blink on focus/click
    winInfo.element.addEventListener('mousedown', () => this._clearWaiting());

    // Image zoom + Agent View Log click handler
    this._messageList.addEventListener('click', (e) => {
      if (e.target.tagName === 'IMG' && e.target.classList.contains('chat-img')) {
        showImageOverlay(e.target.src); // property-assignment inside (XSS note in utils)
      }
      // Agent View Log button
      if (e.target.classList.contains('chat-agent-view-btn')) {
        e.stopPropagation();
        this._openSubagentViewer({
          threadId: e.target.dataset.threadId,
          agentId: e.target.dataset.agentId,
          parentToolUseId: e.target.dataset.parentToolId,
          subId: e.target.dataset.subId, // lane agy-subagent-cards: an Antigravity sub's timeline (sub-<subId>)
          description: e.target.dataset.desc,
        });
      }
      if (e.target.closest?.('.chat-sub-link[data-sub]')) { // lane agy-subagent-cards: [x](conversation://<id>) in the agent's text
        e.stopPropagation(); e.preventDefault();
        this._openSubagentLink(e.target.closest('.chat-sub-link[data-sub]').dataset.sub);
      }
      // Codex collab row / sub-agent report: the agent NAME opens the child's
      // rollout read-only (B-7473). Also reachable from a fold header, whose
      // own click toggles the run — stop there.
      const collabName = e.target.closest?.('.chat-collab-name');
      if (collabName) {
        e.stopPropagation();
        this._openCollabAgent({
          agentPath: collabName.dataset.agentPath || '',
          threadId: collabName.dataset.threadId || '',
        });
        return;
      }
      // View Workflow button (dynamic-workflow post-hoc detail)
      if (e.target.classList.contains('chat-workflow-view-btn')) {
        e.stopPropagation();
        const { claudeId, cwd, host } = this._getSessionIds();
        this.app.openWorkflowDetail(e.target.dataset.wfRun, {
          name: e.target.dataset.wfName,
          claudeSessionId: claudeId,
          cwd,
          host, // remote session ⇒ the run's artifacts live on the host (2.191.0)
        });
      }
    });

    // ── DELIVERY-STALL WATCHDOG (2.322.0, inc-msp3klen: a COMPLETE reply
    // reached this client 14.5min late on a live connection — heartbeat green
    // both ways, tab foreground, server parse proven on time by telemetry;
    // the last-mile seam is still at large, so this self-heals EVERY flavor:
    // if the UI believes the model is responding but NOTHING for this session
    // has arrived in 120s (long tool runs emit tool_progress heartbeats, so
    // true silence at 120s is abnormal), force a re-attach — idempotent, and
    // the server replies with current history + streaming state, which both
    // repairs a lost clients-map registration and re-syncs a wedged view.
    // Telemetry fingerprint `chat-stall-reattach` records each firing with
    // the silence length — the instrument that convicts the real seam on the
    // next occurrence. Fires at most once per 5min per view.
    // PARKED ≠ STALLED, AND BOUNDED (lane parked-ask-stall, 2.369.229, a fleet
    // pod): a turn parked on a permission ask for 22 h was re-attached every
    // 5 min for 8 hours — the watchdog read `_typingSince` alone. The decision
    // is now the PURE stallVerdict (src/turn-state.js): a turn WAITING ON THE
    // USER (requires_action, or an open ask) holds — zero inbound is expected;
    // after 3 forced re-attaches with no record it stops and says so ONCE (a
    // dim note); a record arriving re-arms it.
    // SLEEP COUNTDOWN (2.369.58): a live `clock.sleep` card renders its own
    // deadline into `data-sleep-until`; ONE interval per view rewrites the text
    // so a 20-minute wait visibly counts down instead of sitting behind a
    // spinner. It touches nothing when no such card exists (the usual case),
    // and a COMPLETED sleep card has no such element at all — the row freezes
    // by construction, not by clearing a timer.
    this._sleepTicker = setInterval(() => this._sayTicking(), 1000);

    this._stallWatch = setInterval(() => this._stallTick(sessionId), 15000);

    // Listen for normalized message ops from server
    this._handler = (msg) => {
      // Delivery-stall watchdog input (2.322.0, inc-msp3klen): any inbound
      // for THIS session is proof of delivery liveness.
      if (msg.sessionId === sessionId) this._lastInboundAt = Date.now();
      if (msg.type === 'msg' && msg.sessionId !== sessionId && this._residentSid === msg.sessionId) { this._onLiveOp(msg); return; }   // E8 unit 11: this window shows a view's list now (its session ended): the cards that come late to that list are drawn here too
      if (msg.type === 'msg' && msg.sessionId === sessionId) {
        // …and a RECORD re-arms the bounded watchdog (lane parked-ask-stall) — the
        // re-attach's own `attached` answer is not one
        this._lastRecordAt = Date.now(); this._stallForced = 0; this._stallGaveUp = false;
        // Any live op for this session proves the socket that carried the last
        // send was alive server-side — finalize the deferred draft clear
        // (chat-input dead-ws-window loss defense).
        this._chatInput?.confirmDelivery?.();
        if (msg.op === 'create' && msg.message && msg.message.webuiMsgId) this._chatInput?.sentLanded?.(msg.message.webuiMsgId); // B-437e: a person's send carries one, and so does a queued or a peer's message of Codex («peer-…»): an id this page did not send lands nothing
        this._onLiveOp(msg); if (msg.op === 'create') this._talkHears?.(msg.message);
        if (msg.op === 'create' && msg.message && msg.message.webuiMsgId && this._waits?.landed(msg.message.webuiMsgId, wordsOfMessage(msg.message))) this._chatInput?.waitingHere?.(undefined, { went: msg.message.webuiMsgId });   // …in the step that draws it
      } else if (msg.type === 'waiting-sends' && msg.sessionId === sessionId) {
        this._waits.set(msg.sends, { starting: msg.starting === true, went: msg.went }); this._chatInput?.waitingHere?.(msg.sends, { off: msg.went });
      } else if (msg.type === 'goal-waits' && msg.sessionId === sessionId) {   // the hub holds this window's /goal while the agent starts, or passes it on now
        this._chatInput?.goalWaits?.(msg.waits === true);
      } else if (msg.type === 'send-wait' && msg.sessionId === sessionId) {   // B-574d «big message»: the hub holds a send of this box, or its wait ended
        this._chatInput?.sendWaits?.(msg.msgId, msg.waits === true);
      } else if (msg.type === 'draft-pictures' && msg.sessionId === sessionId) {   // row B-1e68: the pictures that came back into this conversation's box, by row
        this._chatInput?.setDraftPictures?.(msg, { at: performance.now() });
      } else if (msg.type === 'streaming-label' && msg.sessionId === sessionId) {
        this._onServerStreamLabel(msg.label, msg.kind || null, msg.says);
      } else if (msg.type === 'auto-resume' && msg.sessionId === sessionId) {
        this._statusBar?.setAutoResume?.(msg.status || null);
      } else if (msg.type === 'response-style-updated' && msg.sessionId === sessionId) {
        // LIVE style switch CONFIRMED by the server (2.369.58). The chip only
        // moves on this echo — a refused switch answers `{type:'error',
        // code:'style-not-live'}` instead and the bar keeps the truth.
        // The SUCCESS TOAST lives here too (2.369.58): firing it at click time
        // announced a switch the server was about to refuse.
        this._statusBar?.setOutputStyle?.(msg.outputStyle || '');
        this._statusBar?.setOutputStylePending?.(undefined);
        this._statusBar?.setResponseStyleLive?.(true);
        if (msg.live) showToast(msg.outputStyle
          ? t('Response style \u201c{v}\u201d applies from the next turn', { v: msg.outputStyle })
          : t('Response style cleared \u2014 the agent\u2019s own config applies again'));
      } else if (msg.type === 'user-file-published' && msg.sessionId === sessionId) {
        // The server published the files ONE SendUserFile call named (owner
        // ruling 8(c)). Keyed by toolCallId — the same id the card carries —
        // so a re-render (scroll, trim, slab reload) always finds them again.
        this._notePublishedUserFiles(msg.toolCallId, msg.files);
      } else if (msg.type === 'worktree-path' && msg.sessionId === sessionId) {
        // The CLI announced whether this run is really isolated, and where
        // (its own init-frame cwd — owner ruling 9). The frame is the ARBITER
        // in both directions: `worktree:false` is the CLI saying this run is
        // NOT isolated (its worktree was gone, or a resume could not create
        // one), so the live fact drops — while the SAVED pick stays the
        // user's, because a fact we were wrong about is not a preference they
        // changed (the one-way latch in _applyLiveMeta below).
        //
        // The badge and the Session Properties path both read the
        // `active-sessions` payload, which the server rebroadcasts in the very
        // same branch that sends this frame — so this handler does NOT redraw
        // anything, and a `sidebar.refresh…()` call here would be a no-op that
        // LOOKS like the thing keeping the badge honest.
        //
        // What it DOES do is run the latch, and that is the whole reason the
        // branch exists (round-2 verifier: it used to write `this._worktree`
        // and nothing read it — `_applyLiveMeta` reassigns the field on the
        // line above its only reader, so the assignment here was unobservable
        // and the suite pinned a dead line). This frame is the FIRST moment a
        // brand-new worktree session can record its pick: the box is ticked
        // before the conversation has an id, the `created` payload arrives
        // before the CLI has announced one, and the creator never gets an
        // 'attached' (2.368.4) — but the id-adoption branch that runs just
        // BEFORE this frame server-side has already broadcast it.
        // The BODY is a prototype method, not a closure: a branch that lives
        // only inside the live-view constructor can be pinned by grep and
        // nothing else, which is how the pre-fix version stayed green while
        // doing nothing at all.
        this._onWorktreePath(msg);
      } else if (msg.type === 'page-published' && msg.sessionId === sessionId) {
        // ONE notify point server-side (dialog + agent publishes): the status
        // bar's design chip is the live list; the agent's reply carries the link
        this._statusBar?.notePagePublished?.(msg.page);
        showToast(t('Page published: {name}', { name: msg.page?.name || '' }));
      } else if (msg.type === 'artifacts-changed' && msg.sessionId === sessionId) {
        this._refreshArtifacts({ grew: msg.above === true }); // lane pages-chip-groups: a page shown here was born / re-resolved (published, gone) — the chips re-read the ONE feed
      } else if (msg.type === 'designs-updated') {
        // the hub's registry changed (a design registered / opened / retitled — lane design-window): a live window
        // re-reads its own list (coalesced: one broadcast per write, many windows)
        if (this._chatInput) { clearTimeout(this._designsReloadTimer); this._designsReloadTimer = setTimeout(() => this._chipRead('designs', () => this._loadDesigns()), 300); }   // B-360d: a hidden view owes it (one broadcast reached every window)
      } else if (msg.type === 'goal-updated' && msg.sessionId === sessionId) {
        // The server ALWAYS answers a set-goal with this broadcast (status /
        // resume / set / clear alike), so it is the one honest confirmation
        // that the /goal the user typed actually landed.
        this._chatInput?.confirmGoal?.();
        this._onGoalUpdated(msg.goal, msg.goalElapsed);
        if (msg.goalStatus) this._statusBar.setGoalStatus(msg.goalStatus);
        if (msg.statusMsg) this._renderers.appendSystem(msg.statusMsg);
      } else if (msg.type === 'remote-state' && msg.sessionId === sessionId) {
        // remote transport: ssh pipe reconnecting to the host-side keeper
        this._hearLink(msg);
      } else if (msg.type === 'killed' && msg.sessionId === sessionId) {
        if (msg.ok === false) this._resumeCancelGiveBack();   // r12958 (6): a kill that answers a failure gives the Cancel back
      } else if (msg.type === 'resume-loading' && msg.sessionId === sessionId) {
        this._noteLoadLeft(msg);   // 主开发 r13606: a fork's load the hub lets go with «none» and no «exited» — read BEFORE the line goes
        this._resumeLoadingSay(msg);   // r12881: a Codex resume still loading — its one status line (and its end)
      } else if (msg.type === 'permission-mode-ack' && msg.sessionId === sessionId) {
        this._onPermissionModeAck(msg);
      } else if (msg.type === 'permission-mode-named' && msg.sessionId === sessionId) {
        this._statusBar?.setPermModeNamed(msg.mode);   // B-2063 A: the mode the agent program named at its start
      } else if (msg.type === 'subagent-message' && msg.sessionId === sessionId) {
        this._onSubagentMessage(msg.parentToolUseId, msg.message, msg.total, msg.partial);
      } else if (msg.type === 'subagent-count' && msg.sessionId === sessionId) {
        this._onSubagentCount(msg.parentToolUseId, msg.earlier, msg.partial);   // H3: a restore-re-armed helper's earlier records, told once as their count
      } else if (msg.type === 'tool-progress' && msg.sessionId === sessionId) {
        this._onToolProgress(msg);
      } else if (msg.type === 'turn-state' && msg.sessionId === sessionId) {
        // The harness's OWN turn state (§2.5). Arrives only from a harness that
        // publishes one; a session that never does simply never sends this and
        // the status bar's third state stays unclaimed.
        this._statusBar?.setTurnState?.(msg.state || null);
        this._noteTurnState(msg.state || null);
      } else if (msg.type === 'tools-in-progress' && msg.sessionId === sessionId) {
        this._onToolsInProgress(msg.ids || []);
      } else if (msg.type === 'compact-progress' && msg.sessionId === sessionId) {
        // A REAL progress lane exists for this session — the guidance card's
        // hardcoded "takes 1–2 minutes" apology becomes the fallback and the
        // stage takes its place (§2.11). The spinner label itself rides the
        // normal streaming-label broadcast.
        this._onCompactProgress(msg);
      } else if (msg.type === 'signin-wall' && msg.sessionId === sessionId) {
        this._onSigninWall(msg); // lane signin-card-real-screen: the CLI's LIVE «Not logged in» answer (it no longer dies on it)
      } else if (msg.type === 'exited' && msg.sessionId === sessionId) {
        this._hideTyping();
        try { sessionStorage.removeItem('vs-rewind:' + sessionId); } catch { } // B-437e: the process that held the tab's waiting presses ended
        if (!(msg.mayRun && typeof msg.mayRun === 'object')) this._rewindEnded();   // «may still run» is no end
        this._resumeLoadingEnded();   // r12897 B3: a resume's loading line never counts on over an ended conversation
        this._signinLive = false; // the wall's CLI is gone: a re-send resumes at once
        this._mayRunEnd = false;   // B-f3d9 U2's follow (主开发 r10403 (6)): each exited frame says its own end — only its may-run branch below says none
        // THE THIRD EXIT of every "right now" claim this view holds — the
        // compaction stage, the harness's turn-state chip, the executing-tool
        // run set. One owner, because round 7 retired only the first of them.
        this._retireLiveClaims();
        this._endPutBack(msg.putBack && typeof msg.putBack === 'object' ? msg.putBack : null, true);   // B-b79a: they waited with a wrapper that was ended from outside (its own word is the queue-putback op)
        if (msg.reason === 'not_logged_in' && this._signInCard && this._signInHost?.isConnected) {
          // the live wall already shows the card (lane signin-card-real-screen) — the same wall, said once
          this._setReadOnly(); this._signInCard.redraw?.();   // (one opened by a typed /login had a ✕: now it is the way on)
        } else if (msg.reason === 'not_logged_in' && this._signinWall() === 'card') {
          // lane door-signin-card: the chat's «Not logged in» message IS the humane sign-in
          // card now — no "/login" dead end. On sign-in it offers «Send my message again»,
          // re-sending the waiting message in ONE press (no retyping).
          // lane door-signin-fixes: the card drives the LOCAL hub's Claude login only — a Codex
          // or a remote-host death keeps the terminal road and its words (the branch below).
          this._setReadOnly();
          this._showSignInCard();
        } else if (msg.reason === 'not_logged_in') {
          this._renderers.appendSystem(t('Not logged in — please log in to continue.'));
          this._setReadOnly();
          this._showLoginBar();
        } else if (msg.reason === 'process_gone') {
          // r6510: the re-attach ladder's end — the hub found this conversation's process GONE (its socket refused five attaches in a
          // row): said in the person's language, with what never reached it; the stopped row offers Resume (one press, nothing started)
          this._renderers.appendSystem(t('Session ended — its process ended outside VibeSpace; it answered none of five reconnects.'));
          const unsent = Number(msg.unsent) || 0;
          if (unsent > 0) this._renderers.appendSystem(t('{n} message(s) you sent here never reached it — send them again after Resume.', { n: unsent }));
          this._setReadOnly();
        } else if (msg.mayRun && typeof msg.mayRun === 'object') {
          // B-0bd4 U2 (主开发 r7574 (b)): NOT an end — the keeper could not prove the CLI's process on its machine; nothing was signalled.
          // The stopped row's own sentence (stopped-why), never «Session ended.» and never «crashed»
          this._renderers.appendSystem(stoppedWhyText('may-run', { mayRun: msg.mayRun }));
          this._mayRunEnd = true;   // r10403 (6): NOT an end the hub states — a bubble still «Queued» stays «Queued» (`_endUnstated`)
          this._setReadOnly();
        } else {
          // Classified death detail (2.226.0): show WHY it died — "Session
          // ended." alone on a canned CLI error read as a silent failure.
          // B-882d's wider gap: a process that ended BY ITSELF — the frame's `ended` — says HOW and WHEN, the row's own sentence (stopped-why);
          // a frame without it (an older hub, an end someone asked for) draws what it drew before
          this._renderers.appendSystem(exitedLineOf(msg));
          this._setReadOnly();
        }
      } else if (msg.type === 'lagged' && msg.sessionId === sessionId) {
        // The server stopped sending this session's frames to this socket (its
        // send queue went past the limit — perf lane chunk D) and said where:
        // re-attach, resuming by seq. The explicit form of inc-msp3klen's class.
        this._onLagged(msg);
      } else if (msg.type === 'attach-ack' && msg.sessionId === sessionId) {
        if (msg.attachId == null || this._liveAttachId == null || msg.attachId >= this._liveAttachId) { this._lastAttachAckAt = Date.now(); if (this._attachHold) this._attachHoldWords(); } // proof-of-life: server got our attach and is processing (r4686: never an older attach's)
      } else if (msg.type === 'attached' && msg.sessionId === sessionId && msg.attachId != null && this._liveAttachId != null && msg.attachId < this._liveAttachId) {
        try { this._trace?.('attach:late', { id: msg.attachId, live: this._liveAttachId }); } catch { }   // r4686: a LATE answer of an attach this window gave up on — dropped by its own id, never applied over a newer one
      } else if (msg.type === 'attached' && msg.sessionId === sessionId) {
        this._noteWaits?.(msg);
        // Track the server normalizer epoch from EVERY attach path (create,
        // attach, reattach) — _reattach compares against it to detect a
        // server restart (ID-space reset).
        this._lastAttachedAt = Date.now(); // clears the _reattach no-reply fallback
        // H3 (主开发 r7174): the log's HEAD LINE from every attach of this view — set when the hub says the earlier part is not shown or
        // answers only the newest part (B-12e0, headLineText), cleared when an attach answers the whole log (a later open read the disk)
        this.setHeadNote(headLineText(msg));
        if (!this._readOnly && (!msg.historyNotLoaded || msg.normEpoch !== this._normEpoch)) this._noteResidentMark(msg);   // B-1309 step A3: THE MARK GOES WITH THE CARDS. A live window's cards are this answer's (it carries the mark of a paired machine's copy alone); «not loaded» under the epoch it is drawn in replaces none, so theirs stays. A read-only window takes one where its cards are replaced, and nowhere else (_reloadViewSlab, its first draw, the rescue): what comes by here may be an answer that kept them
        if (!this._readOnly && !msg.historyNotLoaded) this._residentMovedFor = null;   // B-1309 step A3: its draw is in — the same mark refused again is said, never a window that does nothing in silence
        this._channelTouches?.onAttached(); // §26: the witness's ring is the server's (it survived a restart) — read it again
        this._refreshArtifacts({ open: true }); // lane artifacts-model: the Artifacts chip reads the server's registry (the whole conversation, not the loaded slab)
        this._paintOutboxChip(); // lane outbox-session-chip: the session's ids are known now — the chip re-asks the held Outbox rows
        if (msg.normEpoch) this._normEpoch = msg.normEpoch;
        if ('remoteState' in msg) this._hearLink(msg.remoteState);
        this._noteAttachLoad(msg);   // 主开发 r13564 / r13606: F2 through a reconnect — read BEFORE the line is cleared
        this._resumeLoadingSay(msg.resumeLoad ? { ...msg.resumeLoad, state: 'loading' } : { state: 'none' });   // r12881: a page opened while a resume loads draws the same line
        this._noteShownWord(msg);   // C2: does this hub read view-shown (and the page's state now)
        if (msg.historyNotLoaded) this._sayHistoryNotLoaded(msg.historyNotLoaded, { info: msg.historyNotLoadedInfo || null });   // row B-422c: a re-attach whose history waits on the reader
        else { this._historyLoadedNow(msg); if (!this._readOnly) this._copyStands = msg.copyStands; else if (this._copyStands !== undefined && this._copyStands !== false) this._copyAskLater(); }   // B-a60e (r2439 (2)): a rollout found absent ends in its final word   // B-1309 step A: what THIS window has drawn is noted where it is drawn — an answer another window of the same id asked for passes here too, and this one's quiet ask goes on
        if (this._rewindListCame) setTimeout(() => this._rewindListCame?.(!msg.historyNotLoaded), 0);   // a press that waits for the hub's list (_rewindOnceLoaded), once this answer is drawn
      } else if (msg.type === 'history-ready' && msg.sessionId === sessionId) {
        this._onHistoryReady();   // r1243 item 2: the server loaded it — ask again now (once: a re-ask on its way is that ask)
      } else if (msg.type === 'history-copy-moved') {
        this._hearCopyMoved(msg);   // B-1309 step A: this window's session ended, and it shows its history now
      } else if (msg.type === 'history-let-go' && msg.sessionId === sessionId) {
        this._onHistoryLetGo(msg);   // C3 (r8894): the hub let go of this window's history (off screen on every page past the floor)
      } else if (msg.type === 'error' && msg.sessionId === sessionId) {
        this._onSessionError(msg);
      } else if (msg.type === 'jobs-updated' && msg.held) {
        // every jobs-updated carries the held-notification digest (design
        // §13 5b ①): this conversation's status-bar chip follows it
        this._applyJobsHeld(msg.held);
      } else if (msg.type === 'active-sessions') {
        // agent browser P2 (§3.8 ③): the Browser chip's pair rides this payload
        // (each half with its own LIVE_SESSION_FACTS digest); no sessionId on
        // the frame — the row is found by this view's own id
        this._onActiveSessions(msg.sessions);
      } else if (msg.type === 'browser-profiles-updated') {
        this._renderBrowserChip(); // labels may have changed (a rename), the facts did not
      } else if (msg.type === 'browser-trace-appended') {
        // agent browser P5 (§4.5 / D35): a new action for SOME conversation — the loader keeps only this one's
        this._browserTrace?.onAppended(msg);
      } else if (msg.type === 'browser-trace-status') {
        // lane H verify r2 L5: the recorder could not tap this conversation's browser — the empty rows say so
        this._browserTrace?.onStatus?.(msg);
      } else if (msg.type === 'channel-touch') {
        // §26 (B-099e): the agent read / drafted a channel conversation — the view keeps only this session's
        this._channelTouches?.onTouch(msg);
      }
    };
    // B-7b3d: a session's end takes a line of the page's own away and writes others in its place — ONE change of them (chat-end.js `line`)
    const handle = this._handler;
    this._handler = (msg) => (msg.type === 'exited' && msg.sessionId === sessionId && this._endKeeper ? this._endKeeper.line(() => handle(msg)) : handle(msg));
    this.ws.onGlobal(this._handler);
    // seed the held chip once — the digest rides broadcasts, and a window
    // opened while notifications are already held would otherwise wait for
    // the next job event to learn about them. B-360d unit 3 (rank 9): from the digest the app keeps (src/lib/jobs-held.js) —
    // ONE small ask a page while none is kept, never the whole jobs list per view
    (this.app && this.app.jobsHeld ? this.app.jobsHeld.seed() : fetchJson('/api/jobs/held').then((r) => (r && r.held) || null)).then((h) => { if (h) this._applyJobsHeld(h); }).catch(() => {});

    // Connection state: freeze on disconnect, re-attach + sync on reconnect
    this._disconnected = false;
    this._hasConnected = false; // track first connect vs reconnect
    // ONE live notice per quiet stretch, patched in place — a phone that flaps pays no row per cycle (src/lib/connection-notice.js)
    this._connNotice = createConnectionNotice({ list: () => this._messageList, t, total: () => this._total, clock: (at) => timeOn(this.app, at), onPaint: () => { if (this._pinned) this._scrollToBottom(); else this._scheduleScrollBtnSync(); } });
    this._stateHandler = (connected) => {
      this._disconnected = !connected;
      container.classList.toggle('chat-disconnected', !connected);
      if (this._chatInput) this._chatInput.setDisconnected(!connected);
      if (!connected) {
        this._hideTyping();
        this._rowWait?.leave(true);
        this._connNotice.down();
      } else if (this._hasConnected) {
        this._connNotice.up();
        this._reconnectAttach(); // displayed ⇒ now; suspended ⇒ the App's reconnect queue (perf ⑤b)
      }
      this._hasConnected = true;
    };
    this.ws.onStateChange(this._stateHandler);
  }

  // Compact NON-CONTENT debug context for telemetry — ids/flags/counts only,
  // never message text. Powers the blank-window / attach-failure events so a bug
  // report ("窗口空白") comes with enough to reproduce: which backend/mode, local
  // vs remote host, read-only, streaming, window bounds, and the session id.
  _telemDetail(extra) {
    try {
      const { backend, backendSessionId, cwd, host } = this._getSessionIds() || {};
      const bits = [
        extra,
        backend && `be=${backend}`,
        this._readOnly ? 'ro=1' : null,
        host ? `remote=1 host=${String(host).slice(0, 24)}` : 'remote=0',
        this._disconnected ? 'ws=off' : null,
        (backendSessionId ? `sid=${String(backendSessionId).slice(0, 12)}` : null),
        `win=${this._windowStart}-${this._windowEnd}`,
      ].filter(Boolean);
      return bits.join(' ').slice(0, 300);
    } catch { return String(extra || '').slice(0, 120); }
  }

  // ── View Manager: sliding window over server message list ──

  // Load initial messages from attach response
  // Load normalized messages from attach response
  /** H3 (主开发 r7174): THE LOG's HEAD LINE — what this view does not show of its log's beginning, said ABOVE every record and kept
   *  there: drawn OUTSIDE the record list (just before it), so no redraw of the list, no later record and no reveal moves or drops it;
   *  one line however many attaches; '' removes it. Its words are text (textContent), never markup */
  setHeadNote(text) {
    const list = this._messageList;
    if (!list || !list.parentNode) return;
    if (!text) { if (this._headNoteEl) { this._headNoteEl.remove(); this._headNoteEl = null; try { this._headRo?.disconnect?.(); } catch { } this._headRo = null; this._keptHeight?.(); } return; }
    if (!this._headNoteEl) {
      const el = document.createElement('div');
      el.className = 'chat-msg chat-msg-system chat-head-note';
      el.setAttribute('role', 'note');
      el.innerHTML = '<div class="chat-system"></div>';
      list.parentNode.insertBefore(el, list);
      this._headNoteEl = el;
      // r7745: its height (one line, or more at a narrow width) moves what floats over the list's top edge below it — kept current as
      // the window's width changes, as the kept strip's is
      if (typeof ResizeObserver === 'function') { try { this._headRo = new ResizeObserver(() => this._keptHeight()); this._headRo.observe(el); } catch { } }
    }
    this._headNoteEl.firstChild.textContent = text;
    this._keptHeight?.();
  }

  /** The minimap's turn data (the attach's turn map, else the fetch fallback) and the huge conversation's gap probe — STAGE B, THE LAW
   *  (主开发 r7927 (4)): a RING slab (`historyNotLoaded: 'not_shown'`, the hub kept the history back) asks the hub NOTHING that reads
   *  the transcript; the full slab of the show's answer runs both. → nothing */
  _probeTurns(meta) {
    // Render minimap from turn data (attach payload or async fetch fallback)
    // STAGE B, THE LAW (主开发 r7927 (4)): a RING slab (the hub kept the history back: «not_shown») asks the hub nothing that reads the
    // transcript — neither the turn map's fallback nor the gap probe below (a whole-file index and turn scan in the worker, or a whole
    // pull of a remote conversation); the full slab the show's answer brings runs both, as before
    // …and so for whatever cause the history is not loaded (主开发 r17530 (11)): the answer that brings it asks. But where nobody looked at a paired machine,
    // its kept copy is drawn whole (row B-0577), and its map is asked
    const ringSlab = !!meta?.historyNotLoaded && meta.historyNotLoadedInfo?.readerCause !== 'not-looked';
    if (meta?.turnMap?.length) {
      this._chatMinimap.render(meta.turnMap);
    } else if (this._total > 50 && this._canPaginate && !ringSlab) {
      // Fallback: fetch turn map via API. _canPaginate excludes sub- viewers:
      // _getSessionIds() falls back to the PARENT's identity there (the
      // openSpec carries it for the disk lookup), so this fetch would render
      // the PARENT conversation's turn markers into the agent's minimap.
      const { backend, backendSessionId, cwd, host } = this._getSessionIds();
      if (backendSessionId) {
        const askedWith = this._residentMark || null, inList = host || askedWith ? null : this._inList || null, copies = this._copyRedraws || 0;   // E8 (b) (主开发 r12646 / r12649): the mark this ask goes out with — its answer is acted on only while the view still holds it (B-1309 step A: nor of a copy that moved since)
        fetch(`/api/session-messages?backend=${encodeURIComponent(backend)}&backendSessionId=${encodeURIComponent(backendSessionId)}&cwd=${encodeURIComponent(cwd)}${host || !this._readOnly ? `&webuiId=${encodeURIComponent(this.sessionId || '')}` : ''}&turnmap=1${host ? `&host=${encodeURIComponent(host)}` : ''}${!host && !this._readOnly ? `&historyFloor=${HISTORY_FLOOR}` : ''}${this._ofAgent ? '&by=agent' : ''}${askedWith ? this._gapSidQ() : inList ? `&in=${encodeURIComponent(inList)}` : ''}`, askInit({ byItself: asksByItself(this.winInfo, this.app) }))   // a view's one turn-map ask carries its list's mark, and its window's id
          .then(r => r.json()).then(d => { if (askedWith !== (this._residentMark || null) || copies !== (this._copyRedraws || 0)) return; if (d && d.refused === 'resident-moved' && inList) { if (inList === this._inList) this._listChanged({ epoch: 'in', at: inList }); return; } if (d && d.refused === 'resident-moved') { this._residentMoved(askedWith); return; } if (askedWith && d && Array.isArray(d.turns) && !d.notLoaded) this._residentAnswered(); this._cutAtFork(backendSessionId, d); if (d.turns?.length && !d.notLoaded) this._chatMinimap.render(d.turns); }).catch(() => {});   // …no minimap drawn from another read: the view is drawn again from the read that stands   // row B-422c: never a minimap of a history the reader refused
      }
    }
    // Huge (elided) session? Switch the minimap to whole-conversation view up
    // front, so the scrollbar reflects the full timeline without waiting for
    // the user to scroll up to the seam marker. (info probe is free for normal
    // sessions — jsonlGapInfo returns null without building an index.)
    // E1 (主开发 r7068 / r7081): the probe runs for EVERY conversation that can paginate (the release: past 50 cards only — a short
    // window over a long transcript was never told it had earlier messages); a short conversation's answer is the hub's free null
    if (this._canPaginate && !ringSlab) this._initGapMinimap();
  }
  loadHistory(messages, totalCount, isStreaming, meta) {
    const _t0 = performance.now(); this._clearedAway?.(messages, meta);   // (row B-8656: before anything of `meta` reaches the bar)
    // RECONNECT NO-OP (inc-mtd2pg6x "刚刚又卡死了", 2.369.2): a ws reconnect
    // re-attaches EVERY session and each attach used to rebuild its window's
    // whole DOM — N windows × hundreds of messages synchronously = a multi-
    // second freeze with zero content change (the capture shows the stall
    // co-timed with state-resync). When the slab is IDENTICAL to what is
    // already rendered (same epoch, same total, same tail ids, tail-anchored
    // window, not teleported), apply the meta/status and skip the rebuild.
    try {
      const sameEpoch = !meta?.normEpoch || meta.normEpoch === this._normEpoch;
      const lastCur = this._messages?.[this._messages.length - 1];
      const lastNew = messages?.[messages.length - 1];
      if (sameEpoch && !this._teleported && this._messages?.length && messages?.length && (meta?.ownCopy || false) === (this._ownCopy || false)
          && this._total === (totalCount || messages.length)
          && this._windowEnd === this._total
          && this._windowStart === this._total - messages.length
          && lastCur && lastNew && lastCur.id === lastNew.id
          && this._messages[0]?.id === messages[0]?.id
          && messages.every((m, i) => this._messages[i]?.id === m?.id)) { // lane midturn-order: a card moved inside the slab is another order
        this._trace('loadHistory:identical-skip', { n: messages.length }); this._floorSet(meta?.historyFloor);
        if (meta) {
          if (meta.chatStatus) this.applyStatus(meta.chatStatus);
          if (meta.taskState) this._applyTaskState(meta.taskState);
          if (meta.goal != null) { this._onGoalUpdated(meta.goal, meta.goalElapsed); if (meta.goalStatus) this._statusBar.setGoalStatus(meta.goalStatus); }
          this._applyLiveMeta?.(meta);
          if (Array.isArray(meta.leftBehind)) for (const d of meta.leftBehind) this._sayLeftBehind(d || {});   // B-69a7 (d): drawn once (kept where still on the page)
          this._redrawKeptLines();   // B-437e U3: a history redraw never drops a kept line
        }
        if (isStreaming) this._onServerStreamLabel(meta?.streamingLabel || t('thinking...'), meta?.streamingKind || null, meta?.streamingSays);
        else this._hideTyping?.();
        return;
      }
    } catch { }
    if (meta?.normEpoch) this._normEpoch = meta.normEpoch;
    this._drawnEpoch = meta?.normEpoch || null;   // the list this window is drawn from, by its epoch (null: not said): what _fullViewReset compares
    this._ownCopyIs(meta?.ownCopy);
    this._total = totalCount || messages.length;
    this._windowStart = this._total - messages.length;
    this._floorSet(meta?.historyFloor);   // where the hub's list begins, with the cards it was said beside (none: null)
    this._windowEnd = this._total;
    this._loading = false;

    // THE FRAME BEFORE THE HISTORY IT CLASSIFIES (§2.6, round 2). The memory
    // dirs the init frame names decide whether a Read/Write/Edit card renders
    // as a memory operation, and a system card is only re-rendered on a status
    // TRANSITION — so learning them in applyStatus (below, after the loop)
    // came too late for every memory card in the slab we are about to render,
    // and they stayed misclassified for the life of the window. It cannot
    // self-heal from the card's own side effect either: the init record sits
    // hundreds of records before the tail-50 an attach carries. noteMemoryPaths
    // writes into a Set — calling it here AND in applyStatus is idempotent.
    if (meta?.chatStatus?.initFrame?.memoryPaths) noteMemoryPaths(meta.chatStatus.initFrame.memoryPaths);
    this._loadingHistory = true;
    for (const msg of messages) this._onCreateMessage(msg);
    this._loadingHistory = false;
    this._settleStruck?.();

    // Apply metadata (chatStatus, taskState, pendingPermissions)
    if (meta) {
      if (meta.chatStatus) this.applyStatus(meta.chatStatus);
      if (meta.taskState) this._applyTaskState(meta.taskState);
      if (meta.goal != null) { this._onGoalUpdated(meta.goal, meta.goalElapsed); if (meta.goalStatus) this._statusBar.setGoalStatus(meta.goalStatus); }
      if (Array.isArray(meta.leftBehind)) for (const d of meta.leftBehind) this._sayLeftBehind(d || {});   // B-69a7 (d): a reload draws what a Stop left running again, its door while it stands
      this._redrawKeptLines();   // B-437e U3: a history load never drops a kept line
      // Restore pending permission overlays from server (survived in buffer).
      // Usually redundant — MessageManager attaches `permission` onto the
      // normalized tool message — but covers control_requests the normalizer
      // didn't see (e.g. buffered before a server restart).
      if (meta.pendingPermissions) {
        for (const [toolUseId, cr] of Object.entries(meta.pendingPermissions)) {
          // Find the message with this tool call and inject the permission
          for (const [id, el] of this._elements) {
            if (el.dataset?.toolId === toolUseId || el.querySelector(`[data-tool-id="${toolUseId}"]`)) {
              const msg = this._messages.find(m => m.id === id);
              // Skip completed/errored tools — a tool_result means the
              // permission was answered; injecting an unresolved overlay
              // here resurrects an already-answered prompt (defense against
              // a stale server-side pending list).
              if (msg && !msg.permission && msg.status !== 'complete' && msg.status !== 'error') {
                msg.permission = { requestId: cr.request_id, toolName: cr.request?.tool_name, input: cr.request?.input || {}, suggestions: cr.request?.permission_suggestions || [], resolved: null };
                this._renderers.renderPermissionOverlay(el, msg);
              }
              break;
            }
          }
        }
      }
    }
    this._syncReviewAvailability();
    // Set viewport BEFORE rendering markers — render() positions markers
    // against _total, which is stale (0) until setViewport runs, stretching
    // first-render markers toward 100%
    this._chatMinimap.setViewport(this._windowStart, this._windowEnd, this._total);
    this._probeTurns(meta);   // the minimap's turn data and the gap probe (STAGE B, r7927 (4): none for a ring slab)

    this._applyLiveMeta(meta);
    if (isStreaming) this._onServerStreamLabel(meta?.streamingLabel || t('thinking...'), meta?.streamingKind || null, meta?.streamingSays);
    this._scrollToBottom();
    // the view keeps its own last first-paint cost (perf lane A): the suites read
    // it off the view (test-chat-paging prints it; the metric ring is sampled)
    this._lastHistoryRenderMs = performance.now() - _t0;
    metric('history-render-ms', this._lastHistoryRenderMs);
    if (this._chatInput) { this._chipRead('pages', () => this._loadPages()); this._chipRead('designs', () => this._loadDesigns()); } // design chip count/list (live windows only) — B-360d: a hidden view owes them until it is shown
    // ── Blank-window telemetry (user-reported "session窗口空白" class) ──
    // The server said this session has messages but NOTHING rendered — the exact
    // symptom that's un-debuggable from a bug report alone. Emit names/ids only.
    try {
      if (this._total > 0 && this._elements.size === 0) track('event', 'chat-view-blank-with-content', this._telemDetail(`total=${this._total} rendered=0`));
      // Deferred DOM check: catch a view that ends up visually empty ~2.5s later
      // (silent render failure, cold remote cache) despite claimed content.
      clearTimeout(this._blankProbe);
      this._blankProbe = setTimeout(() => {
        if (this._disconnected || this._disposed) return;
        const domCount = this._messageList?.querySelectorAll('.chat-msg').length || 0;
        if (this._total > 0 && domCount === 0) track('event', 'chat-view-blank-persistent', this._telemDetail(`total=${this._total} dom=0`));
      }, 2500);
    } catch {}
    this._waits?.judge();   // a message that is drawn now stands no more as one that waits, or was not delivered
    this._scheduleAttachFill();
  }

  // ── SHORT-VIEW RESCUE after attach ────────────────────────────────────────
  // Content that doesn't fill the viewport has NO scrollable range, so the
  // scroll handler can never fire; on touch there is no wheel-up path either,
  // so the window is a dead end with history it can't reach. The real case is
  // fold-dominated (inc-mtajy6wr class): the attach slab's 50 cards collapse
  // into a couple of run headers, far shorter than one viewport.
  // inc-mtox23xw (2.369.36): 100ms after a re-attach REBUILD the fresh batch's
  // content-visibility heights are still unresolved, so sh<=ch held for a TALL
  // window and this fired an ungated _extendTop on a PINNED view — the slab
  // landed 7s later (stalled server), trimBottom dropped the live tail and the
  // view unpinned 1500px up ("content jumped after I sent a message"). That fix
  // added `rendered < 30`, which is UNSATISFIABLE: every attach path shipped
  // tail(50) then (ws-handler + transcripts.page), `_windowStart > 0` held EXACTLY
  // when those 50 arrived, and folding HIDES members (`.chat-run-collapsed`,
  // display:none) without removing them — so `rendered` is ~50 whenever the
  // gate is armed (measured over 33 real production transcripts: 50/50 render,
  // min 50). The rescue has been dead code since.
  // RE-DERIVED from the intent: the indeterminate geometry is TRANSIENT (the
  // collapsedGeomSkip guard's own premise — it resolves inside ~1.5s), so
  // CORROBORATE the reading instead of guessing a card count: measure twice
  // across the settle window and require the same verdict with no structural
  // change in between. The card count survives only as the harm bound — the
  // rescue adds ONE page and never where a trim could reach the live tail (the
  // incident's actual damage was trimBottom eating the live tail).
  // THE HARM BOUND, RE-DERIVED AGAIN (perf lane A, 2.369.167): the attach slab
  // is a TEXT window now (src/text-window.js — 50 to maxRecords records), so
  // `rendered + 50 > TRIM_SOFT_CARDS` refused every slab of 101+ cards — a
  // constant-false guard for exactly the slab that can still be short (a
  // pure-tool conversation that hit maxRecords, folded into a few run headers).
  // What protects the live tail is not the count: at or under TRIM_SOFT_CARDS
  // the trim's count gate removes nothing; above it the trim is by HEIGHT and
  // removes only cards outside the keep zone — and a window that does not
  // fill its viewport (this predicate's last clause) lies wholly inside that
  // zone, so after one page the live tail (in the viewport) cannot be reached.
  // The only in-zone removal is FOLD_DOM_CEILING's `must`, which a slab of
  // ≤ SHORT_FILL_MAX_CARDS plus one grow burst never reaches; and a PINNED view
  // (every fresh attach) never trims inside _extendTop at all.
  _shortViewNeedsFill(list) {
    if (!list || this._suspended || this._disposed) return false;
    if (this._teleported) return false;        // teleport pages by file line — _maybeSeekEarlier owns that mode
    if (!(this._windowStart > this._floorAt())) return false; // nothing of the hub's list above this window (what is older than the list is read by its lines, at a person's act)
    const rendered = list.querySelectorAll(':scope > .chat-msg').length;
    if (rendered > SHORT_FILL_MAX_CARDS) return false; // grown past any attach slab: paging's, not the rescue's
    return list.scrollHeight <= list.clientHeight; // no scrollable range at all
  }

  // A desktop RESUME is the same class of artifact (inc-mtq5bpjt-0o0n): the
  // subtree re-measures for ~1s after content-visibility clears, so the whole
  // two-reading schedule DEFERS past the resume settle (bounded re-arms)
  // instead of spending a reading — or an _extendTop — on transitional
  // geometry. Real user input clears the settle, so a reader is never delayed.
  _scheduleAttachFill() {
    clearTimeout(this._autoFillT1); clearTimeout(this._autoFillT2);
    const tryAutoFill = (retries) => {
      if (this._suspended || this._disposed) return; // hidden window: sh<=ch is an artifact, not "doesn't fill"
      const wait = (this._resumeSettleUntil || 0) - Date.now();
      if (wait > 0) { if (retries > 0) this._autoFillT1 = setTimeout(() => tryAutoFill(retries - 1), wait + 50); return; }
      if (!this._shortViewNeedsFill(this._messageList)) return;
      const structAt = this._lastStructuralAt || 0;
      this._autoFillT2 = setTimeout(() => {
        // the list changed under us (paging/trim/desktop resume) — those paths decide
        if ((this._lastStructuralAt || 0) !== structAt) return;
        if (Date.now() < (this._resumeSettleUntil || 0)) return; // a resume armed mid-schedule: the resume path owns the tail
        const list = this._messageList;
        if (!this._shortViewNeedsFill(list)) return; // the first reading was transient collapsed geometry
        this._trace?.('autoFill', { rendered: list.querySelectorAll(':scope > .chat-msg').length, sh: list.scrollHeight, ch: list.clientHeight });
        this._extendTop();
      }, 900);
    };
    this._autoFillT1 = setTimeout(() => tryAutoFill(2), 700);
  }

  // ── THE INPUT QUEUE (messages sent DURING a turn) ────────────────────────
  /** What the user may actually DO with this session's queue. TWO gates, both
   *  required (the ws layer applies the same pair):
   *    ① the HARNESS row — backend-caps `inputModes`, projected onto the client
   *      through BACKEND_META (never a backend-id branch);
   *    ② the RUNNING WRAPPER — `_queueSupported`, which arrives on the attach
   *      payload (sidecar caps.inputQueue) and from the wrapper's own baseline
   *      `queue_changed`. A codex session spawned before the queue/steer
   *      release satisfies ① and NOT ② — offering it controls would leave a
   *      chip that never clears and a button whose frame is dropped silently
   *      (the 2.361.1/2.364.1 skew class). */
  _queueCaps() {
    if (!this._queueSupported) return NO_QUEUE_CAPS;
    const backend = this._backendId();
    const row = getBackendMeta(backend)?.caps?.inputModes;
    if (!row) return NO_QUEUE_CAPS;
    // ③ …AND the verb table of the RUNNING wrapper: the harness may know
    // 'reorder' while THIS process is an older build that would drop the
    // frame. The intersection is what the user sees, and the derived
    // steer/queueOps view is recomputed FROM it — never carried over from the
    // harness row, or a control could survive its own gate.
    const served = this._queueVerbsServed;
    const caps = doorCapsOf(row, served);   // ONE derivation (src/backend-caps.js) — the server's doors read the same
    // ④ THE OLD-WRAPPER SKEW (B-d963): the harness steers notifications (its
    // caps row's DERIVED lane — never a backend id) but THIS process said it
    // cannot, so a queued notification is a billed turn waiting to happen and
    // the strip says so. Unknown (null) is never a hint.
    const notifSteerMissing = this._queueNotifSteer === false && notificationDeliveryFor(backend) === 'steer';
    // ⑤ the row's DECLARED default door (lane claude-steer-inject) rides along; composerSendModes draws it only where
    // the verbs above back it
    return { ...caps, notifSteerMissing };
  }
  /** B-f3d9 follow (主开发 r10099 (4)): THE HARNESS's FACT «its steer is a stop» — the row's declared `steerJoinsTurn: false`, read
   *  from the row itself, never only from the live caps (a view-only window, or a wrapper that serves no steer, has none): every
   *  word that names the press follows it, pressable or not — the chip's title never promises an inject where it is a stop */
  _steerStops() { return getBackendMeta(this._backendId())?.caps?.inputModes?.steerJoinsTurn === false; }
  /** B-f3d9 U2b (主开发 r10243 (1)): THE HARNESS's ONE FACT of a message still queued when its session ends — its row's DECLARED
   *  `queuedAtEnd` (in its inputModes: src/backend-caps.js; the page's mirror src/lib/agent-meta.js), read HERE only. 'not-delivered': its wrapper
   *  keeps the mid-turn queue in its own memory, a process killed outright says nothing of it, and it serves no undelivered door. null:
   *  the harness's own road (claude: its wrapper says each fate and serves the door; codex) — nothing stamped, the words of before */
  _queuedAtEnd() { return getBackendMeta(this._backendId())?.caps?.inputModes?.queuedAtEnd || null; }
  /** THE SESSION ENDED WITH A MESSAGE STILL WAITING (U2b): where this view KNOWS the end — read-only: the exited frame (`_setReadOnly`), a
   *  stopped session's rebuild (a view built read-only, its history fed through `_onCreateMessage`) — a bubble still «Queued» on such a
   *  harness never reached the agent: «Not delivered» (the existing 'undelivered' state), drawn where it stands. → did it change */
  _queueEnded(msg) {
    if (!this._readOnly || !msg || msg.queueState !== 'queued' || this._queuedAtEnd() !== 'not-delivered' || this._endUnstated()) return false;
    msg.queueState = 'undelivered';
    return true;
  }
  /** B-f3d9 U2's follow (主开发 r10403 (6)): «NOT DELIVERED» ONLY AT AN END THE HUB STATES — never while the sign-in wall's CLI lives
   *  (`_onSigninWall` turns the view read-only with `_signinLive` on), never at an exited frame's may-run mark (that branch sets
   *  `_mayRunEnd`: the keeper could not prove the process, nothing was signalled — it may still write the message), and never in the
   *  rebuild of a stopped row whose stop reason is that mark ('may-run'). No harness reaches it today; the row field is any harness's to
   *  declare tomorrow. → true where this view's end is not stated */
  _endUnstated() {
    if (this._signinLive || this._mayRunEnd) return true;
    const spec = this.winInfo?._openSpec || {};
    return stoppedReasonFor(spec.backend, spec.backendSessionId, this.app?.sidebar?._allSessions) === 'may-run';
  }
  /** U2b (r10243 (2)): the running turn's wait facts the server put on a bubble still «Queued» (`queueWait` {since, subs} — the ACP
   *  normalizer's, from the records); the strip's head says them. null: none known — the head's words of before. */
  _queueWaitNow() {
    const m = (this._messages || []).find((x) => x && x.queueState === 'queued' && x.queueWait && Number(x.queueWait.since) > 0);
    return m ? m.queueWait : null;
  }

  /** This view's harness id — the ONE resolution order (live session record,
   *  then the window's own spec, then the default). Surfaces that need a
   *  harness FACT look it up through BACKEND_META with this, never by
   *  comparing ids themselves. */
  _backendId() {
    return this._getSessionIds()?.backend || this.winInfo?.backend || 'claude';
  }

  /** THE ONE WRITER of the strip's rows. `known:false` (2026-09-09) = the list
   *  is a PLACEHOLDER, not an observation — after a restart the server's
   *  normalizer was rebuilt from a transcript that carries no queue record at
   *  all (a publication is a stdout record and the wrapper's stdout is an
   *  800KB RING), so the `[]` it sends is byte-identical whether the wrapper's
   *  queue is empty or holds 25 items. The rows are applied either way (the
   *  wire contract is that an unknown queue always IS the empty list, and
   *  showing nothing for one round trip beats showing a row nobody can act on
   *  — the incident's strip carried an item that had left the queue 58 minutes
   *  and one restart earlier, and clicking ✕ on it only painted it red).
   *
   *  WHAT THE FLAG ACTUALLY GATES is the INFERENCE. On a KNOWN list the bubble
   *  chips are reconciled against it — the normalizer's own server-side rule
   *  (an item that left the queue with no explicit steer/remove RAN), applied
   *  to whatever this client has rendered. On an unknown we learned nothing, so
   *  a 'Queued' chip stays: retiring it would assert the message left a queue
   *  we cannot see. A chip is a claim about the queue too.
   *
   *  `at` (2026-09-09 r2) is WHEN THIS STATEMENT ARRIVED, and the strip shows
   *  the NEWEST statement rather than the last-EXECUTED one. Default `now`,
   *  which is the truth for every caller that applies a frame as it lands —
   *  but the epoch-changed re-attach DEFERS its payload by 0-500ms (2.338.0's
   *  render stagger) while the resync THAT SAME ATTACH asked for is answered
   *  in ~10ms, so the payload used to land LAST and overwrite the answer it
   *  provoked. That is the mirror of the ghost row and it is PERMANENT for
   *  that window: the ask is self-limiting (the server now knows its queue, so
   *  it never asks again) — the row is on the wire, in the server, and
   *  nowhere on screen. The same rule covers the known-vs-known twin: a steer
   *  that empties the queue inside the stagger window must not be undone by
   *  the deferred payload's older rows.
   *
   *  Deliberately NOT "known beats unknown": the pre-restart client's rows are
   *  a KNOWN list from before the payload was produced, and clearing THEM is
   *  the whole ghost fix. Recency is the only thing that separates the two. */
  _setQueue(items, { known = true, at = performance.now(), held = null } = {}) {
    // Monotonic (performance.now), because the only question ever asked of
    // these two numbers is which of the two frames arrived first.
    if ((this._queueStatedAt || 0) > at) return;
    this._queueStatedAt = at;
    this._queue = Array.isArray(items) ? items : [];
    // B-f3d9 U2's follow (主开发 r10403 (1)): A STATEMENT THAT BRINGS NO HELD WORD (`held` not a list: the drop-row road, a wrapper that
    // writes no «written», an older hub's attach) KEEPS WHAT THE PAGE HOLDS — the bubbles it was told are being handed, still «Queued»
    // here and not listed now (`_heldKept`); a list, even an empty one, is the hub's own word and replaces it
    const heldNow = Array.isArray(held) ? held : this._heldKept();
    if (known) this._reconcileQueueChips(this._queue, heldNow);
    // B-f3d9 U2a: a bubble the op names `held` is being HANDED to the agent (the wrapper took it off its list; its «written» is not
    // seen yet) — its chip offers no press: there is no row to steer, and «no longer queued — it already ran» would be untrue
    if (known) {
      const h = new Set(heldNow.map((x) => String(x || '')).filter(Boolean)), was = this._queueHeld || new Set();
      this._queueHeld = h;
      if (h.size !== was.size || [...h].some((x) => !was.has(x))) this._refreshQueueChips();
    }
    this._chatInput?.setQueue(this._queue, this._queueCaps());
    this._chatInput?.setQueueWait?.(this._queueWaitNow());   // B-f3d9 U2b: the strip's head says the wait and its age
    // A queue update is the ONLY event that can tell us the id of a message
    // the chord just sent (see _steerAfterSend).
    this._drainPendingSteers();
  }

  /** U2's follow (r10403 (1)): what the page holds as handed when a statement brings no held word — each bubble it was told is being
   *  handed that still reads «Queued» here and is not listed in the rows just stated (one written, removed or listed again leaves). */
  _heldKept() {
    const was = this._queueHeld;
    if (!was || !was.size) return [];
    const listed = new Set((this._queue || []).map((it) => String(it?.msgId || '')).filter(Boolean));
    return (this._messages || []).filter((m) => m?.queueState === 'queued' && was.has(this._msgIdOf(m)) && !listed.has(this._msgIdOf(m))).map((m) => this._msgIdOf(m));
  }

  /** Drop the 'Queued' chip from every rendered bubble the AUTHORITATIVE queue
   *  does not list. The server's normalizer does exactly this (2.369.55
   *  `_processQueueChanged`) and emits an edit per bubble — but a client that
   *  missed those edits (socket down, or a rebuilt normalizer whose
   *  `_queuedMsgIds` starts empty) never receives them, so the chip outlives
   *  the row that justified it. Only ever REMOVES a claim. */
  _reconcileQueueChips(items, held = null) {
    // B-f3d9 U2a (主开发 r10243): `held` — the msgIds the wrapper took off its list that still wait for their «written» (the ACP
    // normalizer's own word on the «written» road, where the un-listing no longer lands a bubble): their chip is no stale claim
    const live = new Set([...(items || []).map((it) => String(it?.msgId || '')), ...(Array.isArray(held) ? held.map((x) => String(x || '')) : [])].filter(Boolean));
    for (const msg of this._messages || []) {
      if (msg?.queueState !== 'queued') continue;
      if (live.has(this._msgIdOf(msg))) continue;
      this._clearQueueChip(msg);
    }
  }

  /** Retire ONE bubble's queue chip (view state + the rendered element). */
  _clearQueueChip(msg) {
    if (!msg || msg.queueState !== 'queued') return;
    msg.queueState = null;
    // `?.` because this also runs on views the queue reaches before the first
    // render (and on the partial views the suite drives) — the STATE is what
    // matters, the element is repainted from it on the next render anyway.
    const el = this._elements?.get(msg.id);
    if (el) ChatRenderers.applyQueueChip(el, msg, null, this._undeliveredActsOf ? this._undeliveredActsOf(msg) : null);
  }

  /** A row the WRAPPER says is not in the queue any more ('gone': it listed
   *  the queue and the item was not there, or `thread/queue/delete` answered
   *  {deleted:false} = it drained while we asked). The wrapper is
   *  AUTHORITATIVE ABOUT ABSENCE, so the row leaves — it must not sit there
   *  painted red, which is what a refusal marker means and is what the
   *  incident's ✕ click produced. The wrapper's own follow-up `refreshQueue()`
   *  cannot correct us: `publishQueue` dedups on the wrapper's OWN
   *  fingerprint, and by its lights nothing changed. */
  _dropQueueRow(id) {
    const key = String(id || '');
    if (!key) return false;
    const rows = this._queue || [];
    if (!rows.some((it) => String(it?.id || '') === key)) return false;
    this._setQueue(rows.filter((it) => String(it?.id || '') !== key));
    return true;
  }

  // ── THE Alt+Enter CHORD, VIEW SIDE ──────────────────────────────────────
  /** Can the composer steer right now? ONE definition, shared by the command's
   *  `when`, the keybinding's `when` and both composer surfaces — it asks the
   *  ChatInput, which asks the PURE `composerSendModes` over the SAME
   *  `_queueCaps()` intersection the strip's Steer buttons use. */
  _canSteerComposer() { return !!this._chatInput?.steerChordAllowed; }

  /** Run the chord. @returns {boolean} whether a message went out. */
  steerComposerText() { return !!this._chatInput?.steerNow(); }
  /** The hold door's twins (lane claude-steer-inject): Alt+Enter where Enter itself hands the message over — the
   *  binding's `when` is the chord's own: it acts only while a turn runs (acceptance r4; at idle the key is the composer's). */
  _canHoldComposer() { return !!this._chatInput?.holdChordActs; }
  holdComposerText() { return !!this._chatInput?.holdNow(); }

  /** THE CHORD'S SECOND HALF. A steer NAMES A QUEUED ITEM — codex's
   *  `turn/steer` takes the app-server's queued-submission id and there is no
   *  "send this text as a steer" verb anywhere in the protocol — so the chord
   *  sends on the ordinary path and we convert the item the harness reports
   *  back, with the SAME 'queue-op' frame the strip button and the bubble chip
   *  send. Bounded: if the item never appears we SAY so rather than leave the
   *  user believing an injection happened (no-silent-failures) — unless the
   *  turn we sent into ended meanwhile, which needs no apology (the message
   *  runs next, immediately, which is what "now" asked for).
   *
   *  ROUND-2 VERIFIER'S MAJOR — WHICH turn, not "a turn". The silence guard
   *  used to test `this._typingSince` for TRUTHINESS, and that flag is
   *  RE-ARMED by the next turn. The only way this timer survives to fire is
   *  that the msgId never appeared in the published queue — which is exactly
   *  what happens when the wrapper was NOT busy and ran the message as its
   *  own `turn/start` (it only `thread/queue/add`s while a turn is active).
   *  That new turn re-arms the flag, so the truthiness guard was FALSE
   *  precisely in the case it existed for and the window apologised for a
   *  message the agent was visibly running (the 恒假守卫 class, mirrored).
   *  So capture the turn's IDENTITY at arm time and COMPARE. */
  _steerAfterSend(msgId) {
    const id = String(msgId || '');
    if (!id || !this._queueCaps().steer || this._disposed) return;
    if (this._pendingSteers.has(id)) return;
    const turnAtSend = this._turnEpoch || 0;   // the turn this message was sent INTO
    this._pendingSteers.set(id, setTimeout(() => {
      this._pendingSteers.delete(id);
      if (this._disposed) return;
      if (!this._typingSince) return;                     // nothing is running: it runs next
      if ((this._turnEpoch || 0) !== turnAtSend) return;   // a DIFFERENT turn is running — ours ended, so the message ran or IS running
      // B-f3d9 follow (主开发 r10099 (4)): where the harness's steer is a stop there is no inject to fail — the words say the wait
      this._renderers?.appendSystem?.(this._steerStops() ? t('Sent — it waits in the queue; it will run when the running turn ends.') : t('Sent — but it could not be injected into the running turn; it will run when the turn ends.'));
    }, ChatView.STEER_CHORD_WAIT_MS));
    // A queue_changed can land BEFORE the send resolves here — check now too.
    this._drainPendingSteers();
  }

  /** How long the chord waits for its message to show up in the harness's
   *  published queue before it admits the injection did not happen. Sized
   *  above a round-trip through the wrapper's `thread/queue/list` republish. */
  static get STEER_CHORD_WAIT_MS() { return 8000; }

  _drainPendingSteers() {
    if (!this._pendingSteers?.size) return;
    for (const it of this._queue || []) {
      const mid = String(it?.msgId || '');
      if (!mid || !this._pendingSteers.has(mid)) continue;
      clearTimeout(this._pendingSteers.get(mid));
      this._pendingSteers.delete(mid);
      if (!queueRowOwn(it)) this._sendQueueOp('steer', it.id);
      else this._renderers?.appendSystem?.(t('Sent — it does not go into the running turn: it waits for its own permission mode, model or effort, or behind a message that does, and runs by itself when it is its turn.'));   // B-b79a: the wrapper would refuse it
    }
  }

  _clearPendingSteers() {
    if (!this._pendingSteers) return;
    for (const timer of this._pendingSteers.values()) clearTimeout(timer);
    this._pendingSteers.clear();
  }

  /** THE ONE WRITER of `_queueSupported` — and the reason it exists: the
   *  capability arrives AFTER the bubbles are on screen. loadHistory renders
   *  every message first and calls `_applyLiveMeta` (which carries the attach
   *  payload's `queueSupported`) at the END, and live sessions get the
   *  wrapper's baseline `queue_changed` some frames after the first bubbles.
   *  A chip rendered in between was built with `onSteer = null` ⇒ permanently
   *  `disabled`, and nothing re-rendered it: after ANY history load the
   *  'Queued' chip was dead (round-2 verifier's MAJOR). So a FLIP — in either
   *  direction — re-applies the chips of every rendered message that has a
   *  queueState. The strip has no such problem (it re-renders from
   *  `_setQueue`); the chips live inside bubbles nobody rebuilds.
   *
   *  `at` (2026-09-09 r3) is WHEN THIS STATEMENT ARRIVED — the SAME rule the
   *  rows got in r2, because THE ADVERT REACHES THE STRIP TOO: `_queueCaps()`
   *  collapses to NO_QUEUE_CAPS when this flag is false, and the composer then
   *  renders ZERO rows and HIDES the strip (`queueOps ? this._queue : []`). So
   *  a stale `queueSupported:false` produces the exact outcome r2 exists to
   *  prevent — a real pending message held by the wrapper, present in `_queue`,
   *  and on screen NOWHERE — and the rows' guard one method up cannot see it.
   *  REACHED whenever the attach payload's advert is a NO, which is what the
   *  server answers with no readable LOCAL sidecar (a REMOTE session — its
   *  sidecar lives on ITS machine, as ws-handler says where it asks — or the
   *  2.339.2 resolution-failure class): the advert then falls back to the
   *  IN-BAND publication, which a restart RESETS, so the payload says
   *  `queueSupported:false` while that same wrapper's own publication — ~10ms,
   *  against the 0-500ms render stagger — says true.
   *
   *  ITS OWN STAMP, not `_queueStatedAt`: these are two different facts stated
   *  by different frames, and one clock lets a statement about the ROWS censor
   *  a statement about the ADVERT. `_dropQueueRow` stamps the rows at `now`
   *  from a purely local inference, which would then refuse a later payload's
   *  advert for no reason at all.
   *
   *  AND THE GUARD SITS ABOVE THE NO-CHANGE EARLY RETURN, which is
   *  load-bearing rather than tidy: the wrapper's answer is usually a
   *  no-CHANGE (same process, so the pre-restart view already holds
   *  `supported:true` with the same verbs), so a guard below that return would
   *  never record the answer's instant and the stale payload would still win.
   *  Measured, both ways. */
  _setQueueSupported(next, verbs, { at = performance.now(), notifSteer } = {}) {
    // Monotonic (performance.now), like the rows' stamp: the only question
    // ever asked of these two numbers is which of the two frames arrived first.
    if ((this._queueAdvertStatedAt || 0) > at) return;
    this._queueAdvertStatedAt = at;
    const val = !!next;
    const list = Array.isArray(verbs) ? verbs.map((v) => String(v)) : this._queueVerbsServed;
    // `notifSteer` (B-d963) rides the same statement: undefined = this frame
    // says nothing about it (an older server's payload), so the last word stays.
    const steerNotif = notifSteer === undefined ? this._queueNotifSteer : (notifSteer === null ? null : !!notifSteer);
    // The VERB LIST is part of this flag, not a second one: a wrapper can
    // advertise more verbs without `supported` changing (an attach after a
    // Terminate+Resume), and that flip must re-apply the chips too.
    if (val === this._queueSupported && JSON.stringify(list) === JSON.stringify(this._queueVerbsServed) && steerNotif === this._queueNotifSteer) return;
    this._queueSupported = val;
    this._queueVerbsServed = list;
    this._queueNotifSteer = steerNotif;
    this._refreshQueueChips();
    // both faces of the flag are owned by its ONE writer (round-3 verifier): the
    // strip used to stay correct only by caller ordering
    try { this._chatInput?.setQueue(this._queue, this._queueCaps()); } catch { }
  }

  /** rAF-coalesced (a flip can arrive together with a queue update and, on
   *  reconnect, once per re-attach): ONE pass over the rendered elements. */
  _refreshQueueChips() {
    if (this._queueChipRaf || this._disposed) return;
    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f) => setTimeout(f, 0);
    this._queueChipRaf = raf(() => {
      this._queueChipRaf = 0;
      if (!this._disposed) this._applyQueueChipsNow();
    }) || -1;
  }

  /** Re-run the chip renderer for every rendered message that HAS a queue
   *  state, with the handler the current capability allows (null ⇒ the chip
   *  renders inert, which is what a harness that cannot steer must show). */
  _applyQueueChipsNow() {
    if (!this._elements?.size) return;
    const queued = new Map();
    for (const m of this._messages || []) if (m?.queueState) queued.set(m.id, m);
    if (!queued.size) return;   // nothing on screen claims a queue state
    for (const [id, el] of this._elements) {
      const msg = queued.get(id);
      if (msg && el) ChatRenderers.applyQueueChip(el, msg, this._queueChipSteer(msg), this._undeliveredActsOf ? this._undeliveredActsOf(msg) : null, this._handingWords(msg, { steerStops: this._steerStops() }));
    }
  }

  /** B-f3d9 U2's follow (主开发 r10403 (4)): A BUBBLE BEING HANDED SAYS A TRUE THING — the turn before has ended and its own prompt is in
   *  its waits (the hub's `held`): no running turn to wait for, so its chip's words say it is being handed (`handing`), with no press. */
  _handingWords(msg, words) {
    return this._queueHeld && this._queueHeld.has(this._msgIdOf(msg)) ? { ...words, handing: true } : words;
  }

  /** The chip's ⚡ for THIS bubble: only where the harness steers AND its queue row may join the turn — claude marks a
   *  command and a frame VibeSpace typed `steerable: false` (lane claude-steer-inject r2): no control that only refuses. */
  _queueChipSteer(msg) {
    if (!this._queueCaps().steer) return null;
    if (this._queueHeld && this._queueHeld.has(this._msgIdOf(msg))) return null;   // B-f3d9 U2a: being handed — no press (its title says the wait only)
    const row = (this._queue || []).find((it) => it.msgId && this._msgIdOf(msg) === it.msgId);
    // B-f3d9 U3 (主开发 r10543 line 4): THE CHIP IS A STATE MARK ONLY where its row is not a person's line — a row whose OWN `kind` is present
    // and is not 'user' (agy's 'peer' frame, a 'system' row) offers no press; a row that carries no kind keeps its press (claude's and codex's
    // rows say 'user' for a person's line). The card's own originKind is read by the renderer too (applyQueueChip): on the live road the
    // chip's edit lands before the queue op that lists its row. Its follow (主开发 r10778): asked of THE ONE GATE the strip asks too
    // (src/queue-chips.js `queueRowSteerable`); a bubble no row lists keeps its press (`_steerQueuedMessage` says it already ran)
    return row && !queueRowSteerable(row) ? null : (m) => this._steerQueuedMessage(m);
  }

  /** THE choke point for every queue action (strip buttons, row Enter, bubble
   *  chip). A dead/disconnected window SPEAKS instead of swallowing the click
   *  (no-silent-failures); the strip is dimmed by .chat-input-disconnected so
   *  the state is visible before the click too. */
  _queueOpsLive() {
    if (!this._readOnly && !this._disconnected) return true;
    showToast(t('This session is not live — reconnect to act on queued messages.'));
    return false;
  }

  /** `extra` carries the verb's own argument — {afterId} for a reorder (null
   *  MEANS the front of the queue, so the key is only spread when the caller
   *  supplied one) and {text} for an edit. ONE writer of the frame, for the
   *  strip, the row keyboard and the bubble chip alike.
   *  RETURNS whether a frame actually went out: the strip marks the row
   *  pending BEFORE dispatching, and a dispatch that sends nothing must undo
   *  that mark (nothing will ever answer it — round-2 verifier). */
  _sendQueueOp(op, id, extra, { asked = false } = {}) {
    // A STEER THAT IS A STOP ASKS ONCE (B-f3d9 U1b, 主开发 r9904 — «a control's words name what it does on this harness, and
    // a stop asks once»): where the harness row declares its steer does NOT join the running turn (`steerJoinsTurn: false`
    // — agy ends the running turn, starts its process again on the conversation and runs the message first), every steer
    // door through here — the strip's ⚡, row Enter, the bubble's chip, the composer's steer — asks before the frame goes.
    // Nothing is sent until the person says yes (false: the strip's pending mark is undone); the yes sends the same op once.
    // `cancelDefault` (B-3b03's form): the composer's steer opens it a moment after the send, while the person may be typing —
    // an Enter never stops a running turn; only a press on the button does
    if (op === 'steer' && !asked && this._queueCaps().steerJoinsTurn === false) {
      if (!this._queueOpsLive()) return false;   // a window that cannot send says so (the choke point's toast) and asks nothing
      // THE YES IS JUDGED WHEN IT IS PRESSED (B-f3d9 follow, 主开发 r10099 (3)): the question is about ONE running turn — its
      // identity (`_turnEpoch`, moved by every turn_complete) and the row are taken at the ask. If that turn has ended (another
      // may run: a billed turn of another message is never cut off by an old question) or the row has left the queue, «Stop and
      // send» stops nothing and sends nothing, and the page says what changed; a yes inside the same turn sends the op once
      const askedIn = this._turnEpoch || 0;
      showConfirmDialog({ title: t('Stop the running turn and send this now?'), message: t('This agent takes no new message during a turn: sending it now stops the running turn (what it already did stays) and runs this message first.'), confirmText: t('Stop and send'), danger: true, cancelDefault: true })
        .then((yes) => {
          if (!yes) return;
          const listed = (this._queue || []).some((it) => it && String(it.id) === String(id)), ended = (this._turnEpoch || 0) !== askedIn;
          if (ended || !listed) {
            this._renderers?.appendSystem?.(!listed ? t('That message is no longer queued — nothing was stopped or sent.') : t('The turn this question was about has ended — nothing was stopped; the message is still queued.'));
            return;
          }
          this._sendQueueOp(op, id, extra, { asked: true });
        });
      return false;
    }
    if (!this._queueOpsLive()) return false;
    const frame = { type: 'queue-op', sessionId: this.sessionId, op, id: id || null };
    if (extra && 'afterId' in extra) frame.afterId = extra.afterId === null ? null : String(extra.afterId);
    if (extra && typeof extra.text === 'string') frame.text = extra.text;
    this.ws.send(frame);
    return true;
  }

  /** Steer the queued message a bubble belongs to (the chip entry point): the
   *  bubble knows its own webui msgId (stamped by the normalizer that owns the
   *  userMessageIds map), the queue row knows the app-server id — join on
   *  msgId, and say so when the item has already left the queue. */
  _steerQueuedMessage(msg) {
    if (!this._queueCaps().steer) return;
    // Liveness FIRST: a disconnected window would otherwise blame the message
    // ("it already ran") for what is really a dead socket.
    if (!this._queueOpsLive()) return;
    // B-f3d9 U2's follow 2 (r10469 (1)): a bubble being handed (the hub's held word) has no row because it is being written — never
    // «it already ran»; its chip offers no press, and a press drawn before the held word came does nothing
    if (this._queueHeld && this._queueHeld.has(this._msgIdOf(msg))) return;
    const mine = (this._queue || []).find((it) => it.msgId && this._msgIdOf(msg) === it.msgId);
    if (!mine) {
      // Same verdict as the wrapper's 'gone', reached locally: this bubble has
      // no row. Then its 'Queued' chip is a claim the queue does not support —
      // retire it here too, or the next click says the same thing again.
      this._clearQueueChip(msg);
      this._renderers.appendSystem(t('That message is no longer queued — it already ran.'));
      return;
    }
    this._sendQueueOp('steer', mine.id);
  }

  /** The webui msgId a rendered user bubble was created from (the normalizer's
   *  userMessageIds key, stamped onto the message as `webuiMsgId` — a server-
   *  only side map is not an identity the client can join on). ONE definition. */
  _msgIdOf(msg) {
    return String(msg?.webuiMsgId || msg?.msgId || '');
  }

  /** row B-0577: THE STATE OF THE WAY TO ITS MACHINE — a frame of the hub's, an attach's answer, or that answer applied later. The newer word stands (`at`, this page's clock): one
   *  that was held back never puts an old state over a «connected» heard meanwhile */
  _hearLink(rs, at = performance.now()) { if (this._linkAt > at) return; this._linkAt = at; this._statusBar?.setRemoteState?.(rs || null); }

  /** row B-d4c0: A CHAT THAT RUNS WITHOUT WHAT ITS FOLDER BRINGS SAYS SO, once on the page: a list that is drawn anew says it again. `behind`: it goes behind what was drawn since */
  _folderNote(behind = false) {
    const old = [...(this._messageList?.querySelectorAll('.chat-folder-without') || [])]; if (this._folderBrings === undefined || (old.length && !behind)) return; old.forEach((x) => x.remove());
    folderLine((text) => this._renderers?.appendSystem?.(text), { agent: this._getSessionIds?.()?.backend || 'claude', noDoc: this._folderBrings?.noDoc || '', restart: this._readOnly || !this.app ? null : (begins) => restartWithThem(this, this._folderBrings, begins) });
  }

  /** 主开发 r19146: WHAT WAITS, out of the answer to an attach, in the step it comes: from this view's own handler, and from the opener of its window, whose first answer that handler never hears. Never with the history: that may be
   *  drawn a moment later, and a chat that still starts has none */
  _noteWaits(msg) {
    this._chatInput?.sendsGivenBack?.(msg.given);   // …and what it gave back into the box while this page was away
    if (!Array.isArray(msg.waitingSends)) return;   // (an older hub)
    this._waits?.set(msg.waitingSends, { starting: msg.startsNow === true, fresh: true, went: msg.wentSends }); this._chatInput?.waitingHere?.(msg.waitingSends, { off: msg.wentSends });
  }
  /** …and one that the hub's list does not name any more: does it stand in the conversation, or in the box again? By its id; a message read back from the transcript may have none, and then its words say it */
  _standsElsewhere(x) {
    const same = (m) => m.role === 'user' && !m.webuiMsgId && !!x.text && Number(m.ts) >= x.sent && (x.cut ? wordsOfMessage(m).startsWith(x.text) : wordsOfMessage(m) === x.text);
    return (this._messages || []).some((m) => m && (String(m.webuiMsgId || '') === x.id || same(m))) ? 'drawn' : this._chatInput?.holdsWords?.(x) ? 'box' : '';
  }

  // Live per-session state (output style, auto-resume) from a server payload.
  // Update ONLY when the payload CARRIES the key: this also runs on partial-
  // meta refresh paths (subagent viewer, dead-session view), and resetting the
  // live style to '' there re-lit the pending hourglass on a session that was
  // genuinely running the picked style (owner-caught, 2.368.3). Callable with
  // any server message that includes these fields — 'attached' AND 'created'
  // (the creator never receives an 'attached', which is how a resumed window
  // showed "default" while the session verifiably ran Concise; 2.368.4).
  _applyLiveMeta(meta) {
    if (!meta) return;
    if ('rewindOff' in meta) this._rewindOff = meta.rewindOff || null;   // B-437e unit 3: why THIS conversation cannot be rewound though its harness can (null: it can)
    if ('permissionNotKnown' in meta) this._statusBar?.setPermNotKnown?.(meta.permissionNotKnown === true);   // B-a69b: this window went into a run whose permission mode nobody has read
    if ('asksEach' in meta) this._asksEach = meta.asksEach === true;   // row B-36ef U3: its start asks about every command by itself, so «without asking in this folder» would change nothing for them here and is not offered
    if ('folderBrings' in meta) this._folderBrings = meta.folderBrings || null;
    if ('folderWithout' in meta && meta.folderWithout === true) { this._folderBrings = this._folderBrings || null; this._folderNote(); }   // row B-d4c0
    if ('fileCheckpoints' in meta) this._fileCheckpoints = meta.fileCheckpoints === true;   // B-437e U3: the conversation's own files fact (U1 sets it) — the files confirm is asked only then
    // THE OP-SEQ ADVERT (perf lane chunk D), carries-the-key guarded like every
    // fact here: a server that stamps its ops says the last seq this socket is
    // current to. Seeing it is what lets _reattach ask for a replay; a slab
    // payload (`slab` absent) makes it the view's position — never backwards
    // inside one epoch (a delayed epoch reset must not rewind past live ops
    // that already landed), always re-anchored on a new epoch. A HELD resume
    // leaves the position to its replay (_applyHeldResume).
    if ('opSeq' in meta && typeof meta.opSeq === 'number') {
      this._serverOpSeq = meta.opSeq;
      if (!('slab' in meta && meta.slab === 'held')) {
        const ep = 'normEpoch' in meta ? meta.normEpoch : null;
        const sameEpoch = !!ep && this._seqEpoch === ep;
        if (!(sameEpoch && typeof this._lastSeq === 'number' && this._lastSeq > meta.opSeq)) this._lastSeq = meta.opSeq;
        if (ep) this._seqEpoch = ep;
      }
    }
    // Attach/create replay of the input queue — carries-the-key guard, so a
    // partial-meta path never clears a live strip. The wrapper advert is read
    // FIRST: it decides which controls the items are rendered with.
    // carries-the-key guarded (2.368.3 law): a partial meta without queueVerbs
    // keeps the served verb list (undefined = keep, see _setQueueSupported).
    //
    // WHEN THIS PAYLOAD ARRIVED (2026-09-09 r2, hoisted above the advert in
    // r3 — BOTH queue facts are judged by it, because a stale advert empties
    // the strip just as thoroughly as stale rows do). The stamp rides on the
    // frame itself: the payload IS the meta, and a second out-of-band channel
    // beside it is the whitelist-drift class. It is NOT a fact about the
    // session (nothing here is reset when it is missing): every caller that
    // applies a frame the moment it lands leaves it off, and `now` is then the
    // truth. Spelled with its own `in meta` test all the same — the absent
    // case is a behaviour and behaviours get written down.
    const rxTick = ('__rxTick' in meta) ? Number(meta.__rxTick) : NaN;
    const rxAt = Number.isFinite(rxTick) ? rxTick : performance.now();
    if ('queueSupported' in meta) this._setQueueSupported(meta.queueSupported, ('queueVerbs' in meta) ? meta.queueVerbs : undefined, { at: rxAt, notifSteer: ('queueNotifSteer' in meta) ? meta.queueNotifSteer : undefined });
    if ('queueModeFrom' in meta && this._statusBar) this._statusBar.modeFrom = meta.queueModeFrom || null;   // B-b79a: the running process's own word
    // `queueKnown:false` = the server's list is a GUESS (see _setQueue). It is
    // a MODIFIER of `queue`, so it is read inside that key's guard — but it
    // carries its own `in meta` test all the same, because the fact it states
    // when ABSENT has to be spelled out: a payload from before the field is
    // read as KNOWN, which is the behaviour this branch always had.
    // …and it is judged by `rxAt` (hoisted above the advert), so a DEFERRED
    // application of this payload cannot overwrite a statement that landed in
    // the meantime (see _setQueue).
    if ('queue' in meta) this._setQueue(meta.queue, {
      known: ('queueKnown' in meta) ? meta.queueKnown !== false : true,
      at: rxAt,
      // B-f3d9 U2's follow (主开发 r10403 (1)): the hub's held list (the bubbles being handed: off the wrapper's list, their «written»
      // not read yet) — they keep their chip, with no press; a payload from before the field brings no word (the page keeps what it holds)
      held: ('queueHeld' in meta) ? meta.queueHeld : null,
    });
    // Does the RUNNING wrapper serve the live style verb? Same shape as
    // queueSupported and the same reason (2.361.1/2.364.1): the harness caps
    // row is about the PROTOCOL, this is about the process that is running.
    if ('responseStyleLive' in meta) this._statusBar?.setResponseStyleLive?.(meta.responseStyleLive);
    // B-5a4d root unit 3: does the RUNNING wrapper end a «not delivered» message by the person's Send again / Dismiss? (its own
    // sidecar advert; an agent started before the update says no) — the chips redraw with or without their two acts
    if ('undeliveredActs' in meta) { const was = this._undeliveredActsLive ?? false; this._undeliveredActsLive = meta.undeliveredActs === null ? null : meta.undeliveredActs === true; if (was !== this._undeliveredActsLive) this._refreshQueueChips(); }   // null: that agent has not said it yet
    if ('draftPictures' in meta) this._chatInput?.setDraftPictures?.(meta.draftPictures, { at: rxAt, attach: true });   // row B-1e68: judged by when it came, as the queue above
    // The harness's own turn state + the tool ids it says are running (§2.5).
    // Carries-the-key guards, and `null` is a real value here: "this session
    // has never reported one" — the chip stays off rather than claiming idle.
    if ('turnState' in meta) this._statusBar?.setTurnState?.(meta.turnState || null);
    if ('remoteState' in meta) this._hearLink(meta.remoteState, rxAt);   // row B-0577: the way to its machine as it stands: a window opened while it is down says so at once, not at the next word of it
    if ('turnState' in meta) this._noteTurnState(meta.turnState || null);
    if ('inProgressTools' in meta) this._onToolsInProgress(meta.inProgressTools || []);
    if ('backgroundTasks' in meta && Array.isArray(meta.backgroundTasks)) this._statusBar?.setBackgroundTasks?.(meta.backgroundTasks); // the harness's level set (design-unknown-records); absent/null = never published, the card-derived set stands
    if ('pendingAsks' in meta) this._setPendingAsks(Array.isArray(meta.pendingAsks) ? meta.pendingAsks : []); // lane S1: who waits for the user, and where
    if ('recordKinds' in meta) this._statusBar?.setAddedKinds?.(meta.recordKinds || []); // lane door-healthy-chat: the kinds of record the CLI added — the bar's quiet chip
    if ('autoResume' in meta) this._statusBar?.setAutoResume?.(meta.autoResume || null);
    // WHERE this spawn's model/effort came from (B-6b6d) — the resume ladder's
    // verdict, so the effort tooltip can say "carried over from this
    // conversation's last turn" instead of leaving it indistinguishable from
    // the instance default.
    if ('spawnOrigin' in meta) this._statusBar?.setSpawnOrigin?.(meta.spawnOrigin);
    if ('outputStyle' in meta) {
      this._statusBar?.setOutputStyle?.(meta.outputStyle || '');
      try { // saved pick ≠ live value ⇒ show it as pending on the chip
        const ids = this._getSessionIds();
        const cfg = this.app?.sidebar?.getSessionConfig?.({ backend: ids?.backend || 'claude', backendSessionId: ids?.backendSessionId }) || {};
        this._statusBar?.setOutputStylePending?.(cfg.outputStyle !== undefined ? cfg.outputStyle : undefined);
      } catch { }
    }
    // The per-session git worktree (owner ruling 9): `worktree` is the user's
    // tick, `worktreePath` is what the CLI itself announced. Carries-the-key
    // guarded like every other field here — a partial meta must not erase a
    // badge the session really has.
    if ('worktree' in meta) {
      this._worktree = !!meta.worktree;
      this._latchWorktreePick();
    }
    // One read of this conversation's published files, so a RELOADED history
    // shows the same SendUserFile links a live session does (the broadcast
    // only reaches clients that were connected at publish time).
    try { this._chipRead('published-files', () => this._loadPublishedUserFiles()); } catch { }   // B-360d: a hidden view owes it until it is shown
  }

  // «REWIND TO HERE» (B-437e — docs/design-harness-features.md §3.2, tier one: the conversation). The person's own message
  // and everything after it are taken back IN PLACE: the same conversation, the words back in the box, the files as they
  // are. The SERVER decides (src/server/rewind-requests.js over the conversation it holds); this view asks once, names
  // the cost first (showConfirmDialog — never a native dialog), and says every refusal by its reason. A running turn is
  // refused here before any dialog (the server refuses it too): never a silent interrupt.
  // ── B-437e U3: THE FILES TIER's PAGE (lane lg-rewind, 主开发 r1988). Its decisions and words are PURE (src/lib/rewind-files-words.js);
  // here only the drawing and the frames. It is ASKED only for a conversation whose own files fact is on (`fileCheckpoints` in its
  // meta — U1 sets it); everywhere else tier one's door below runs word for word (DARK as shipped).
  /** the files dry run beside tier one's → a promise of its facts, or null (unanswered within its bound, a closed view, no socket):
   *  null draws today's confirm — the conversation step is never held by the files ask past its bound */
  _askRewindFiles(msg) {
    let done = false;
    const wait = msg.inRows === true && !Number.isInteger(msg.rowAt) ? REWIND_ROW_WAIT_MS : 0;
    const asked = new Promise((resolve) => {
      const end = (v) => { if (!done) { done = true; resolve(v); } };
      const reqId = 'rwf-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      try {
        this.ws.request({ type: 'rewind-files', sessionId: this.sessionId, msgId: msg.id, reqId, dryRun: true },
          (m) => { if (!m || m.type !== 'rewind-files-result' || m.sessionId !== this.sessionId || m.reqId !== reqId) return false; end(m.ok ? m : null); return true; },
          { isAlive: () => !this._disposed, timeoutMs: REWIND_FILES_ASK_MS + wait, onTimeout: () => end(null) });
      } catch { end(null); }
    });
    Object.defineProperty(asked, 'settled', { get: () => done });   // answered (or given up) already: no «checking» line
    return asked;
  }
  /** the FILES confirm when the server drew a files choice → true (drawn here) | false (today's confirm draws instead) */
  _confirmRewindFiles(msg, plan, said, facts) {
    const model = confirmModel(facts, { machine: facts.machine || null });
    if (model.kind !== 'files') return false;
    const n = Math.max(1, Number(said.turns) || 1);
    const body = n === 1 ? t('This message and everything after it are taken back — 1 turn. This cannot be undone, and the agent will no longer remember it.')
      : t('This message and everything after it are taken back — {n} turns. This cannot be undone, and the agent will no longer remember them.', { n });
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const box = el('div', 'rewind-files'), name = 'rwf-choice-' + Math.random().toString(36).slice(2, 8);
    const pick = el('div', 'rewind-files-choices');
    pick.setAttribute('role', 'radiogroup'); pick.setAttribute('aria-label', t('What to rewind'));
    for (const c of model.choices) {   // only the choices the server drew: one that cannot act is absent (said below), never greyed
      const lab = el('label', 'rewind-files-choice'), r = el('input');
      r.type = 'radio'; r.name = name; r.value = c.id; r.checked = c.id === model.def;
      lab.append(r, el('span', null, c.words)); pick.appendChild(lab);
    }
    box.appendChild(pick);
    if (model.absent) box.appendChild(el('p', 'dialog-hint', model.absent));
    box.appendChild(el('p', 'dialog-hint', model.plus || model.minus ? t('The files changed after this message (+{plus} −{minus} lines):', { plus: model.plus, minus: model.minus }) : t('The files changed after this message:')));
    const ul = el('ul', 'dialog-list rewind-files-rows');
    for (const r of model.rows) { const li = el('li', `rewind-files-row rewind-files-${r.state || 'unknown'}`), p = el('span', 'rewind-files-path', r.short); p.title = r.path; li.append(p, el('span', 'rewind-files-state', r.words)); ul.appendChild(li); }
    if (model.more) ul.appendChild(el('li', null, t('and {n} more', { n: model.more })));
    box.appendChild(ul);
    box.appendChild(el('p', 'dialog-hint rewind-files-keep', model.keep.words));
    if (model.keep.rows.length) { const ku = el('ul', 'dialog-list'); for (const k of model.keep.rows) ku.appendChild(el('li', null, k.short ? `${k.short} — ${k.words}` : k.words)); box.appendChild(ku); }
    showConfirmDialog({ title: t('Rewind to before this message?'), message: this._confirmText(body, said), extra: box, confirmText: t('Rewind'), danger: true }).then((yes) => {
      this._rewindInFlight = false;                // the confirm's hold ends here
      if (!yes) return;
      const chosen = box.querySelector('input[type="radio"]:checked');
      this._pressRewindFiles(msg, plan, said, facts, chosen ? chosen.value : model.def);
    });
    return true;
  }
  /** THE FILES PRESS with its choice. The conversation step (both, or the conversation only) binds EXACTLY as tier one's press: under
   *  the CLI's own request id, before it is sent; its one-minute watchdog starts once the door has asked it. The files step is said ON
   *  ITS OWN when the door answers — never «all files restored» */
  _pressRewindFiles(msg, plan, said, facts, choice) {
    if (this._disposed) { showToast(t('The window was closed — nothing was sent.'), { type: 'error' }); return; }
    if (!this.ws.connected) { showToast(t('Not connected — nothing was sent. Try again when the connection is back.'), { type: 'error' }); return; }
    const row = backendFeatureCaps(this._getSessionIds().backend).checkpoints;
    const now = rewindPlanOf(row, this._planOver(msg), msg.id, { live: true });
    const reqId = 'rw-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ourId = REWIND_REQUEST_PREFIX + reqId;
    const withConversation = choice !== 'files';
    this._rewindInFlight = true;
    const settle = () => { this._rewindInFlight = false; if (this._rewindLive === ourId) this._rewindLive = null; clearTimeout(this._rewindAnswerTimer); };
    const unbind = () => { this._rewindBound?.delete(ourId); this._keepRewind(ourId, null); };
    if (withConversation) {
      if (!this._rewindBound) this._rewindBound = new Map();
      const entry = { msgId: msg.id, ...wordsBack(msg, (now.ok ? now : plan).prefillText || ''), granularity: row && row.granularity, at: openClock() };
      this._rewindBound.set(ourId, entry);
      this._keepRewind(ourId, { msgId: msg.id, granularity: entry.granularity });   // the tab keeps its ids: a page reloaded before the answer binds it
      this._rewindLive = ourId;
    }
    this.ws.request(
      { type: 'rewind-files', sessionId: this.sessionId, msgId: msg.id, reqId, choice, drawn: drawnOf(facts), ...this._shownNow(row), expectTaken: said.taken, expectTurns: said.turns },
      (m) => {
        if (!m || m.type !== 'rewind-files-result' || m.sessionId !== this.sessionId || m.reqId !== reqId) return false;
        if (!m.ok) {
          if (withConversation) unbind();
          settle();
          // r2245 (10): the CONVERSATION refused or moved («both»'s own dry run) — tier one's words; else the files step's own: a refusal
          // by name, or (r2245 (7)) a press that failed after its keep says what is known
          if (m.step === 'conversation' || (!pressRefusalWords(m.reason) && !(m.outcome && m.outcome.maybePartial))) this._sayRewindRefusal(m.reason, m.cls);
          else showToast(filesOutcomeWords(m), { type: 'error' });
          return true;
        }
        if (choice !== 'conversation') showToast(filesOutcomeWords(m), { type: m.results && m.results.files && m.results.files.ok ? 'info' : 'error' });
        const conv = m.results && m.results.conversation;
        if (!withConversation) { settle(); return true; }
        if (!conv || conv.ok === false) {
          unbind(); settle();
          // the files WERE put back: «nothing was sent» would unsay it
          if (conv && conv.reason === 'not-connected') showToast(t('The conversation was not rewound: VibeSpace is not connected to it right now. The files are back as they were before, but the agent still remembers the later messages. Try again in a moment.'), { type: 'error' });
          else if (conv) this._sayRewindRefusal(conv.reason, conv.cls);
          return true;
        }
        clearTimeout(this._rewindAnswerTimer);   // the conversation step was ASKED: tier one's minute, from now
        this._rewindAnswerTimer = setTimeout(() => {
          if (this._disposed || this._rewindLive !== ourId) return;
          settle(); this._sayMinuteOver(ourId);
        }, REWIND_LIFE_MS);
        return true;
      },
      { isAlive: () => !this._disposed, timeoutMs: REWIND_FILES_PRESS_MS, onTimeout: () => { settle(); showToast(t('No answer to the files rewind yet — VibeSpace may still be putting them back. The kept copy holds them as they were.'), { type: 'error' }); } },
    );
  }
  /** THE KEPT LINES (src/server/rewind-kept-door.js): what each rewind did to this conversation's files — kept by the hub, drawn again
   *  after a reload, told live to every client AS A PAGE DRAWS IT (its door computed there). THEIR OWN PLACE (r2245 (3)): a strip ABOVE
   *  the message list (never over messages), bounded to about three lines at phone width with its own scroll, the lines whose copy
   *  stands first, a close for this view only (it comes back at the next attach while a copy stands, or when a new copy is told);
   *  everything that floats over the list's top edge moves down by its height (--chat-kept-h), so it never meets the left-behind line */
  _onKeptMeta(op) {
    const d = op.data || {};
    if (op.subtype === 'rewind-kept-line') { this._sayKeptLine(d, { told: true }); return; }
    const lines = Array.isArray(d.lines) ? d.lines : [];   // an attach's: the whole record again
    this._keptTorn = d.torn === true;
    if (lines.some((l) => l && l.door === true)) this._keptClosed = false;
    for (const l of lines) this._sayKeptLine(l, { draw: false });
    this._drawKeptStrip();
  }
  _sayKeptLine(d, { told = false, draw = true } = {}) {
    if (!d || typeof d.press !== 'string' || !d.press) return;
    const lines = this._keptLines || (this._keptLines = new Map());
    // r2372 (3): a told PATCH (a field the hub could not record) is laid over the line this page drew; r4423 (a): a patch with no
    // state for a press this page NEVER drew (a window attached after the record was torn) is not drawn at all — the attach already
    // said the record could not be read, and «gone» would be false for a copy that still stands
    if (!d.state && !lines.has(d.press)) return;
    lines.set(d.press, { ...(lines.get(d.press) || {}), ...d });
    if (told && d.door === true) this._keptClosed = false;   // a copy just kept is shown, even after a close
    if (draw) this._drawKeptStrip();
  }
  _drawKeptStrip() {
    const any = (this._keptLines && this._keptLines.size) || this._keptTorn;
    if (this._keptClosed || !any) { if (this._keptStrip) this._keptStrip.remove(); this._keptHeight(); return; }
    if (!this._keptStrip) {
      const strip = document.createElement('div'), box = document.createElement('div'), x = document.createElement('button');
      strip.className = 'chat-rewind-kept'; box.className = 'chat-rewind-kept-lines';
      x.type = 'button'; x.className = 'chat-rewind-kept-close'; x.setAttribute('aria-label', t('Close')); x.innerHTML = UI_ICONS.close;
      x.onclick = () => { this._keptClosed = true; this._drawKeptStrip(); };   // this view only: the record stays on the hub
      strip.append(box, x);
      this._keptStrip = strip; this._keptBox = box;
      if (typeof ResizeObserver === 'function') { try { this._keptRo = new ResizeObserver(() => this._keptHeight()); this._keptRo.observe(strip); } catch { } }   // a width change wraps its lines (it ends with the view)
    }
    const strip = this._keptStrip, box = this._keptBox, list = this._messageList;
    if (!strip.isConnected) { if (list && list.parentNode === this._container) this._container.insertBefore(strip, list); else this._container.appendChild(strip); }
    const scrolled = Number(box.scrollTop) || 0;   // r2372: a line that arrives keeps the strip's scroll place
    box.textContent = '';
    const lineOf = (text) => { const line = document.createElement('div'), words = document.createElement('span'); line.className = 'chat-system chat-rewind-kept-line'; words.textContent = text; line.appendChild(words); box.appendChild(line); return line; };
    if (this._keptTorn) lineOf(t('The record of this conversation\'s kept files could not be read — it is left as it is.'));
    for (const d of keptOrderOf([...(this._keptLines || new Map()).values()])) {
      const m = keptLineModel(d, { fmt: (ms) => dateOf(ms, { words: true }) });   // page-time: the ONE formatter (a date inside a sentence: its words form)
      const line = lineOf(m.words);
      const said = this._keptSaid && this._keptSaid.get(d.press);
      if (said) { const s = document.createElement('span'); s.className = 'chat-rewind-kept-said'; s.textContent = said; line.appendChild(s); }   // the LATEST outcome, in place
      if (m.door) { const b = document.createElement('button'); b.type = 'button'; b.textContent = putBackDoorWords(); b.onclick = () => this._putBackFiles(d.press); line.appendChild(b); }
    }
    box.scrollTop = scrolled;
    this._keptHeight();
  }
  /** THE VIEW ENDS (dispose): «Checking the files…» goes with it (r2372 (2): an ask a closed view drops never settles), and the
   *  strip's size watcher stops */
  _endKeptView() {
    try { this._filesCheckNote?.remove?.(); } catch { }
    this._filesCheckNote = null;
    try { this._keptRo?.disconnect?.(); } catch { }
    this._keptRo = null;
  }
  /** the strip's height, for what floats over the list's top edge (public/chat.css: the history status, the position pill, the run bar, the left-behind line) */
  _keptHeight() {
    const st = this._container && this._container.style;
    if (!st || typeof st.setProperty !== 'function') return;
    // H3 (the helper watch, 主开发 r7745): a helper's HEAD LINE stands above the list too — what floats over the list's top edge (the
    // position pill, the history pill, the run bar, the left-behind line) moves below both, so nothing is ever drawn over the sentence
    const kept = this._keptStrip && this._keptStrip.isConnected ? Number(this._keptStrip.offsetHeight) || 0 : 0;
    const head = this._headNoteEl && this._headNoteEl.isConnected ? Number(this._headNoteEl.offsetHeight) || 0 : 0;
    // 主开发 r9484 (e): the chat's search bar, while OPEN, stands above the list too — the position pill sat on its box over the typed words
    const bar = this._search && this._search.element, sb = bar && bar.isConnected && !bar.classList.contains('hidden') ? Number(bar.offsetHeight) || 0 : 0;
    st.setProperty('--chat-kept-h', `${kept + head + sb}px`);
  }
  _redrawKeptLines() {
    if (this._keptLines || this._keptTorn) this._drawKeptStrip();
  }
  _keptSay(press, words) {
    (this._keptSaid || (this._keptSaid = new Map())).set(press, words);
    if (this._keptLines && this._keptLines.has(press) && !this._keptClosed) this._drawKeptStrip(); else showToast(words);
  }
  /** «PUT MY FILES BACK AS THEY WERE»: the plan first (each path's act named), then the act with that plan. A press while one is out on
   *  this page is SAID, never a dead button; two clients on one press: the hub refuses the second (`pending`), said in words */
  _putBackFiles(press) {
    const busy = this._putBackBusy || (this._putBackBusy = new Set());
    if (busy.has(press)) { this._keptSay(press, putBackOutcomeWords({ ok: false, reason: 'pending' })); return; }
    if (!this.ws.connected) { showToast(t('Not connected — nothing was sent. Try again when the connection is back.'), { type: 'error' }); return; }
    busy.add(press);
    const ask = (frame, then) => {
      const reqId = 'pb-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      this.ws.request({ type: 'rewind-files-put-back', sessionId: this.sessionId, press, reqId, ...frame }, (m) => {
        if (!m || m.type !== 'rewind-files-put-back-result' || m.sessionId !== this.sessionId || m.reqId !== reqId) return false;
        then(m); return true;
      }, { isAlive: () => !this._disposed, timeoutMs: REWIND_FILES_PRESS_MS, onTimeout: () => { busy.delete(press); this._keptSay(press, t('No answer to the put-back yet — look again in a moment.')); } });
    };
    ask({ dryRun: true }, (plan) => {
      if (!plan.ok) { busy.delete(press); this._keptSay(press, putBackOutcomeWords(plan)); return; }
      showConfirmDialog({ title: t('Put these files back as they were?'), message: t('What stands at each path now is kept first (for seven days), so this too can be undone.'), items: putBackPlanWords(plan.rows), confirmText: t('Put back'), danger: true }).then((yes) => {
        if (!yes) { busy.delete(press); return; }
        ask({ expect: plan.rows }, (r) => { busy.delete(press); this._keptSay(press, putBackOutcomeWords(r)); });
      });
    });
  }

  _rewindFromMessage(msg) {
    if (this._disposed) return;                                         // a closed view asks nothing
    const { backend } = this._getSessionIds();
    const row = backendFeatureCaps(backend).checkpoints;
    if (this._readOnly) { this._sayRewindRefusal('stopped', 'resume'); return; }   // resumable: «Resume … first»
    if (msg?.compacted) { this._sayRewindRefusal('compacted-away', 'cannot'); return; }   // a menu drawn before the compaction came (row B-16b9): the sentence that says why
    if (!rewindPointOf(row, msg)) { showToast(t('This message cannot be rewound to.'), { type: 'error' }); return; }
    if (this._rewindOff) { this._sayRewindRefusal(this._rewindOff, 'cannot'); return; }   // the harness can, this one conversation cannot
    if (this._rowWait && this._rowWait.id !== msg.id) this._rowWait.leave();   // the press on another message whose row was on its way is over: this one counts, and no question comes about that one
    if (this._rewindInFlight) { this._sayRewindRefusal('pending', 'busy'); return; }  // one at a time (the server says it too)
    if (this._chatInput?.isStreaming) { showToast(t('Stop the current answer first, then rewind.'), { type: 'error' }); return; } // the composer holds the live turn fact
    const plan = rewindPlanOf(row, this._planOver(msg), msg.id, { live: true });   // the page's own
    if (!plan.ok) {   // a card this window does not hold was drawn from the conversation's file: after a jump, or above all that the hub holds
      if (plan.reason === 'target-not-found' && this._awayFromEnd() && msg.inList !== false) this._sayOlderPart();
      else if (plan.reason === 'target-not-found') showToast(t('This message is too far back in the conversation to be rewound to.'), { type: 'error' });
      else this._sayRewindRefusal(plan.reason, plan.cls);
      return;
    }
    // a frame written while the socket is down would be sent on the reconnect — minutes later on a phone: never queued
    if (!this.ws.connected) { showToast(t('Not connected — nothing was sent. Try again when the connection is back.'), { type: 'error' }); return; }
    // WHAT IS SAID BEFORE THE PRESS COMES FROM THE SERVER'S PLAN (a dry run: the turns that go, the row's files fact)
    this._rewindInFlight = true;
    const again = this._rewindAgain === msg.id; this._rewindAgain = null;   // this press asked already, and the hub's list was read for it (_rewindOnceLoaded)
    const dryId = 'rwd-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const free = () => { this._rewindInFlight = false; };
    const due = msg.inRows === true && !Number.isInteger(msg.rowAt);   // its row was on its way to the hub when the page drew it (_awaitRow)
    const files = this._fileCheckpoints === true ? this._askRewindFiles(msg) : null;   // B-437e U3: the files dry run beside it — ONLY where the conversation's files fact is on
    const came = due ? this._awaitRow(msg.id, () => { this._rewindCancel?.(); free(); }) : () => true;
    this._rewindCancel = this.ws.request(
      { type: 'rewind', sessionId: this.sessionId, msgId: msg.id, reqId: dryId, ...this._shownNow(row), dryRun: true },
      (m) => {
        if (!m || m.type !== 'rewind-result' || m.sessionId !== this.sessionId || m.reqId !== dryId) return false;
        if (!came()) { free(); showToast(t('You went on with something else, so you are not asked about the rewind any more. Nothing was taken back.')); return true; }
        if (!m.ok) {
          if (!again && (m.notLoaded === true || (m.reason === 'target-not-found' && /^api:/.test(msg.id)))) { this._rewindOnceLoaded(msg, free); return true; }
          free();
          if (due && m.reason === 'target-not-found') { this._noRows(m.noRows === true ? null : msg.id); showToast(t('This message is too far back in the conversation to be rewound to.'), { type: 'error' }); } else this._sayRewindRefusal(m.reason, m.cls);
          return true;
        }
        if (!files) { this._confirmRewind(msg, plan, m); return true; }   // still one in flight while the confirm is open (one dialog)
        const note = files.settled ? null : showToast(t('Checking the files…'), { pinned: true });   // r2245 (4): a person's press is attended while the files dry run is out (≤ 20 s)
        this._filesCheckNote = note;   // the view's end takes it away too (_endKeptView)
        files.then((f) => { if (note && typeof note.remove === 'function') note.remove(); if (this._filesCheckNote === note) this._filesCheckNote = null; if (this._disposed) { free(); return; } this._confirmRewind(msg, plan, m, f); });   // a window closed meanwhile draws no dialog
        return true;
      },
      { isAlive: () => !this._disposed, timeoutMs: 15000, onTimeout: () => { this._rewindCancel?.(); came(); if (this._disposed) return; free(); showToast(t('No answer to the rewind yet — the conversation is as you see it.'), { type: 'error' }); } },
    );
  }
  /** A PRESS ON A MESSAGE THE HUB HAS NOT READ YET (主开发 r18380): right behind the open of a long conversation, what stands above the part it began with is on its way to the hub, which holds the answer back till then (src/server/short-load.js
   *  `awaited`). That is said, once it takes longer than a blink, and the question then comes by itself. → `came()`, asked at the answer: false = the person went on meanwhile (behind that note they pressed or typed somewhere else), and is not asked any more, which is said. Not gone on: a press on the note itself, or in this
   *  conversation's own messages (the button once more, a finger that scrolls them, whatever it came down on), but a click on what opens or answers something there, and what is written there. While it waits, `_rowWait` = the message it is about, and `leave()`: it is over with no question
   *  («Rewind to here» on another message; `lost`: the connection went, and its answer with it, which is said) */
  _awaitRow(id, drop) {
    const pressed = openClock(), list = this._messageList, writes = (el) => !!el.closest?.('input, textarea, select');
    let note = null, opened = false;
    const click = (e) => { const el = e.target; if (el?.closest?.('a, button, summary, [role="button"], .chat-link') && !el.closest('.chat-rewind-btn')) opened = true; };
    list?.addEventListener?.('click', click, true);
    const said = setTimeout(() => { if (!this._disposed) note = this._filesCheckNote = showToast(t('This part of the conversation is still being read. The question comes by itself in a moment.'), { pinned: true }); }, 400);
    const over = () => { clearTimeout(said); list?.removeEventListener?.('click', click, true); note?.remove?.(); if (note && this._filesCheckNote === note) this._filesCheckNote = null; if (this._rowWait === wait) this._rowWait = null; };
    const wait = this._rowWait = { id, leave: (lost = false) => { over(); drop(); if (lost) showToast(t('No answer to the rewind yet — the conversation is as you see it.'), { type: 'error' }); } };
    return () => {
      over();
      if (!note) return true;
      const act = lastPersonAct();
      return !opened && (!(act?.at > pressed) || !!act.target && (!!note.contains?.(act.target) || !!list?.contains?.(act.target) && !writes(act.target)));
    };
  }

  /** THE HUB HOLDS NO LIST OF THIS CONVERSATION YET (`notLoaded` of its answer): a window that a Resume opened drew its first page by itself, and only an attach makes the hub read the list. So every press in it was refused as «changed meanwhile», however often. Now the window attaches, as it
   *  does behind a dropped link, and the question comes by itself once the list is here and drawn (its cards have the hub's names then, where a page of its own says «api:»; also where another page's attach had the list read meanwhile): once a press, with the note and the ends of one that waits for its row (_awaitRow). Heard of the attach's own answer (`_rewindListCame`): a list that could not be read is said as such */
  _rewindOnceLoaded(msg, free) {
    let bound = null;
    const end = () => { clearTimeout(bound); if (this._rewindListCame === heard) this._rewindListCame = null; };
    const heard = (loaded) => {
      if (this._rewindListCame !== heard) return;
      if (loaded && !this._disposed && (this._resetPending || this._picture)) { setTimeout(() => heard(loaded), 100); return; }   // (the cards are laid a moment behind the answer: _armViewReset)
      const stays = came(); end(); free();
      if (this._disposed) return;
      if (!loaded) { this._sayRewindRefusal('rebuilding', 'busy'); return; }
      if (!stays) { showToast(t('You went on with something else, so you are not asked about the rewind any more. Nothing was taken back.')); return; }
      const card = this._messages.find((m) => m.id === msg.id) || this._messages.find((m) => !!msg.uuid && m.uuid === msg.uuid) || { ...msg, id: String(msg.id).replace(/^api:/, `${this.sessionId}:`) };   // (the same message, under the name that the hub has for it)
      this._rewindAgain = card.id;
      this._rewindFromMessage(card);
    };
    const came = this._awaitRow(msg.id, () => { end(); free(); }), wait = this._rowWait;
    bound = setTimeout(() => { if (this._disposed) { end(); free(); } else wait.leave(true); }, 60000);   // (a long conversation from a slow disk: its window says meanwhile that it loads)
    this._rewindListCame = heard;
    this._reattach();
  }

  /** THE ROWS THESE BUTTONS WAITED FOR DO NOT COME (the hub's word, src/server/short-load.js rowless): «Rewind to here» goes from each message that was drawn on their account; `only` = from this one: the others may have theirs */
  _noRows(only = null) {
    for (const el of this._messageList?.querySelectorAll?.('.chat-gap-msg') || []) {
      const rec = this._recordOf(el); if (rec?.inRows !== true || Number.isInteger(rec.rowAt) || (only !== null && rec.id !== only)) continue;
      for (const m of [el._rawMsg, el._gapRecord]) if (m) m.inRows = false;
      el.querySelector(':scope > .chat-rewind-btn')?.remove();
    }
  }

  /** THE RECORD OF A DRAWN CARD, whichever road drew it: the window's by its id, one drawn by its file line (`.chat-gap-msg`, in none of the window's
   *  arrays) by the record its element keeps. null: no card (a sentence of the page's own) */
  _recordOf(el) {
    if (el.classList.contains('chat-gap-msg')) return el._gapRecord || el._rawMsg || null;
    const id = el.dataset.msgId;
    return (id && this._messages.find((m) => String(m.id) === id)) || null;
  }
  /** 主开发 r16782: NO DOOR OFFERS WHAT THE PRESS REFUSES. A message can be rewound to where the hub knows it: every card of this window, and one drawn by its file line that the hub itself said it
   *  holds (`inList`: src/server/card-lines.js asHeld), or has a row of (`inRows`: its list let go of it, or it stands above that list and its row is here or on its way, src/history-rows.js) */
  _hubKnows(msg) { return msg.inList === true || msg.inRows === true; }
  _rewindHeld(msg) { return this._hubKnows(msg) || this._messages.some((m) => m.id === msg.id); }
  /** …and what the page's own look before the press is read over: the window's cards, or that one card alone. What else goes, how many turns, and
   *  the newest of them are the hub's to say either way (the dry run) */
  _planOver(msg) { return this._hubKnows(msg) && !this._messages.some((m) => m.id === msg.id) ? [msg] : this._messages; }

  /** THE PANE HOLDS A WINDOW of the conversation: does it end before the conversation does (scrolled far up, or a jump)? */
  _awayFromEnd() { return !!this._teleported || this._windowEnd < this._total; }
  /** THE CARDS DICTATION TAKES ITS WORDS FROM (names and spellings, the PURE dictationContext): the newest forty; of a window that ends before the
   *  conversation does, the cards ON THE SCREEN: its last ones are neither the newest nor what the person is looking at */
  _cardsForDictation() {
    if (!this._awayFromEnd()) return this._messages.slice(-40);
    const pane = this._messageList.getBoundingClientRect(), seen = [];
    for (const el of this._messageList.querySelectorAll(':scope > .chat-msg')) {
      const r = el.getBoundingClientRect();
      if (!(r.height > 0) || r.bottom <= pane.top) continue;   // folded away (no box), or above the pane
      if (r.top >= pane.bottom) break;                         // the list is in order: all that follows is below it
      if (el._rawMsg) seen.push(el._rawMsg);
    }
    return seen.slice(-40);
  }
  /** HOW FAR THIS PAGE HAS SHOWN THE CONVERSATION, which a press names so that nothing unread is cut: the newest of the person's messages in the
   *  window, and from an older part also the card that stood last while the window still ended there. Noted before it lets its end go
   *  (_trimEdge, the two jumps): a page that has shown the end is not behind because it was scrolled. A card, not a message of theirs: the last
   *  turn may be longer than the window. A person's message that comes meanwhile is not drawn, and takes the note away (_onCreateMessage) */
  _noteShown() { if (!this._awayFromEnd() && !this._holed()) this._shownTo = this._messages?.at(-1)?.id || null; }
  /** …BUT A PAGE WITH A HOLE IN IT HAS SHOWN NO END: what came while it was out of touch is still on its way (`_missed.out`), or did not come, or did not
   *  fit below what stands here (_reattachCatchUp), or a card could not be drawn (`_seqPoisoned`). A card that came live since stands below the hole and
   *  would pass for the end. Such a page names no message, so its press is refused; where nothing more is on its way, that refusal draws the window anew */
  _holed() { return !!(this._missed || this._seqPoisoned); }
  /** no hole: what was missed is drawn, or the window is drawn anew from the hub's list (every road that empties it). ONLY THESE TWO take the mark away. The
   *  row that offered to fetch the missed ones goes too */
  _noHole() { this._missed = this._catchUp = null; this._behindSaid = false; if (this._historyStatusAbout === 'missed') this._hideHistoryStatus(); }
  /** the hole is filled by drawing the window anew: at once where the reader follows the end, else when they come back to it (_setPinned). With no
   *  connection it waits for the next attach, which reads the mark */
  _fillHole(why) { if (this._picture && !this._picture.drawn) return; if (this._readOnly) this.jumpToBottom({ user: false }); else if (this._disconnected) this._seqPoisoned = true; else this._reorderStale(why); }
  _shownNow(row) {
    if (this._holed()) return { lastSeenUuid: null };
    this._noteShown();
    const seen = row ? newestSeenOf(row, this._messages) : null;   // null: one long turn is all this window holds. Then too the newest CARD it has shown is what the hub reads
    return { lastSeenUuid: seen, ...((!seen || this._awayFromEnd()) && this._shownTo ? { shownTo: this._shownTo } : {}) };
  }
  _sayOlderPart() { showToast(t('This is an older part of the conversation. Go to the end of the conversation first, then come back to this message and rewind.'), { type: 'error' }); }

  /** Does the reader see the conversation's end? By the place itself, not by the pin: a jump lets go of the pin where the view still ends there, and a search
   *  keeps it where the view was moved off. A view that is not laid out is asked for its pin */
  _seesTheEnd() {
    const l = this._messageList;
    return l && l.clientHeight > 0 ? this._atLiveTail(l.scrollTop, l.scrollHeight, l.clientHeight) : !!this._pinned && !this._awayFromEnd();
  }
  /** The confirm's text: `body`, and to a reader who is not at the end of the conversation the newest message that goes, by the hub's plan (`newest`): this
   *  window may not hold it, and a number of turns alone says nothing of what stands below. To one at the end too where the end does not show it (`behind`: src/rewind-door.js
   *  newestGoingOf); where that message left the hub's list (`newestLeft`: one long turn alone goes on behind it, and no words of it are kept), that it is not quoted; and where later messages
   *  stand above the pressed one (`above`), that */
  _confirmText(body, said) {
    const last = said.newest, text = last && typeof last.text === 'string' ? last.text : '';
    const lines = said.above === true ? [t('Some messages that stand above it here were written after it: they are taken back too.')] : [];
    if (text && (last.behind === true || !this._seesTheEnd())) lines.push(last.yours ? t('The newest of your messages that is taken back: “{text}”', { text }) : t('The newest of the agent\'s messages that is taken back: “{text}”', { text }));
    else if (said.newestLeft === true && !this._seesTheEnd()) lines.push(t('The newest message that is taken back is not quoted here: only steps of the agent come after it.'));
    return lines.length ? [body, ...lines] : body;
  }
  /** The confirm, worded from the SERVER's plan `said` ({turns, files, newest, above}), then the press itself. */
  _confirmRewind(msg, plan, said, files = null) {
    this._behindSaid = false;   // the hub took this page for one that has shown the end
    if (files && this._confirmRewindFiles(msg, plan, said, files)) return;   // B-437e U3: the files confirm when the server drew a files choice
    const n = Math.max(1, Number(said.turns) || 1);
    const body = said.files !== true                       // the caveat is left out only when the plan SAYS files roll back
      ? (n === 1 ? t('This message and everything after it are taken back — 1 turn. This cannot be undone, and the agent will no longer remember it. Files on disk are not rolled back: whatever the agent changed stays as it is now.')
        : t('This message and everything after it are taken back — {n} turns. This cannot be undone, and the agent will no longer remember them. Files on disk are not rolled back: whatever the agent changed stays as it is now.', { n }))
      : (n === 1 ? t('This message and everything after it are taken back — 1 turn. This cannot be undone, and the agent will no longer remember it.')
        : t('This message and everything after it are taken back — {n} turns. This cannot be undone, and the agent will no longer remember them.', { n }));
    // B-437e U1: the hub judged this message older than the start that turned file checkpoints on — the confirm says so, by its time
    const beforeSwitch = files && files.said === 'before-switch' ? beforeSwitchConfirmWords(files.from) : files && files.said === 'before-chain' ? beforeChainConfirmWords(files.from) : null;   // U1b: the span the door judged, by name
    showConfirmDialog({ title: t('Rewind to before this message?'), message: this._confirmText(beforeSwitch ? body + ' ' + beforeSwitch : body, said), confirmText: t('Rewind'), danger: true }).then((yes) => {
      this._rewindInFlight = false;                // the confirm's hold ends here
      if (!yes) return;
      if (this._disposed) { showToast(t('The window was closed — nothing was sent.'), { type: 'error' }); return; }
      if (!this.ws.connected) { showToast(t('Not connected — nothing was sent. Try again when the connection is back.'), { type: 'error' }); return; }
      const row = backendFeatureCaps(this._getSessionIds().backend).checkpoints;
      const now = rewindPlanOf(row, this._planOver(msg), msg.id, { live: true });
      const reqId = 'rw-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      this._rewindInFlight = true;
      const settle = () => { this._rewindInFlight = false; this._rewindLive = null; clearTimeout(this._rewindAnswerTimer); };
      // BOUND BEFORE IT IS SENT, under the CLI's own request id (the server names the request by the page's id): the
      // CLI's answer finds this press even when the result frame is late or lost. ONE LIFE (REWIND_LIFE_MS, the number
      // the hub's mark and the stated expires_at read): none by then is SAID, and an answer after it still binds
      const bind = (id) => {
        if (!this._rewindBound) this._rewindBound = new Map();
        const entry = { msgId: msg.id, ...wordsBack(msg, (now.ok ? now : plan).prefillText || ''), granularity: row && row.granularity, at: openClock() };   // B-c87d: the press's own moment
        this._rewindLate = null;   // a new press: the one before is over for this box
        this._rewindBound.set(id, entry);
        this._keepRewind(id, { msgId: msg.id, granularity: entry.granularity });   // the tab keeps its ids: a page reloaded before the answer binds it
        this._rewindLive = id;
        clearTimeout(this._rewindAnswerTimer);
        this._rewindAnswerTimer = setTimeout(() => {
          if (this._disposed || this._rewindLive !== id) return;
          settle(); this._sayMinuteOver(id);
        }, REWIND_LIFE_MS);
      };
      const ourId = REWIND_REQUEST_PREFIX + reqId;
      bind(ourId);
      // ONE request through ws.request: it unhooks itself when the view is gone; its own 15 s wait only unhooks IT (the
      // binding above stays for the answer; the watchdog says what is said)
      const cancel = this._rewindCancel = this.ws.request(
        // the page names what IT has shown (_shownNow): the server refuses a conversation that moved past it
        { type: 'rewind', sessionId: this.sessionId, msgId: msg.id, reqId, ...this._shownNow(row), expectTaken: said.taken, expectTurns: said.turns },
        (m) => {
          if (!m || m.type !== 'rewind-result' || m.sessionId !== this.sessionId || m.reqId !== reqId) return false;
          if (!m.ok) { this._rewindBound.delete(ourId); this._keepRewind(ourId, null); settle(); this._sayRewindRefusal(m.reason, m.cls); return true; }
          // the request went out under the id the CLI answers with (an older server names its own: bound there instead)
          if (m.requestId && m.requestId !== ourId) { this._rewindBound.delete(ourId); this._keepRewind(ourId, null); bind(m.requestId); }
          return true;
        },
        { isAlive: () => !this._disposed, timeoutMs: 15000, onTimeout: () => cancel() },
      );
    });
  }

  /** The CLI's answer to THIS view's rewind (every open view receives the op; only the one that pressed speaks). */
  _onRewindAnswer(d) {
    const bound = d && (this._rewindBound?.get(d.requestId) || this._keptRewind(d.requestId)); // THIS tab's press — early, late, or from before a reload
    if (!bound) return;
    this._rewindBound?.delete(d.requestId);
    // B-c87d (r364): the restored words take the keys only if the person did nothing elsewhere since the press — a press bound from
    // before a reload is judged from this page's start
    const focusBack = () => this._focusAfterRewind(bound);
    this._keepRewind(d.requestId, null);
    if (this._rewindLive === d.requestId) { this._rewindLive = null; this._rewindInFlight = false; clearTimeout(this._rewindAnswerTimer); }
    const a = rewindAnswerOf(bound.granularity, d.answer); // the CLI's reply as it came, read by the row's granularity
    if (!a.ok) {
      if (bound.granularity === 'turn' && (a.reason === 'unanswered' || a.reason === 'cli-error')) this._rewindLate = { ...bound, until: Date.now() + 5 * REWIND_LIFE_MS };   // it may have gone, or go yet
      this._sayRewindRefusal(a.reason, a.cls, a.text, a.retry); return;
    }
    this._rewindLate = null; this._releaseStruck?.(bound.msgId);   // an older press of this tab on the same message is over with it
    const own = bound.text ? bound : wordsBack(null, a.prefillText || '');   // no words of its own: a page loaded again before the answer, its message not read yet
    const put = this._chatInput?.putBack?.((own.command ? '' : a.prefillText) || own.text) || 'none';   // no words from the CLI: the message's own; a command: as it was typed, never its record
    const n = Number(d.taken) || 0;
    // whole sentences, one key each (zh / ja join sentences without a space — a concatenation put one between them).
    // 0 = an echo the hub does not hold: the transcript row draws the cut at the hub's next history REBUILD (the first attach
    // after a hub restart or a resume, or opening it stopped — a page reload of a live conversation re-reads nothing) — said so
    if (!n && d.already) {   // the cut was drawn already (a rebuild read the CLI's row first): a plain success
      this._sayRewound(put, bound);
      return;
    }
    if (!n) {
      showToast(put === 'restored' ? t('Rewound to before your message. This window could not mark what was taken back; it is marked after VibeSpace restarts or this conversation is resumed. Your words are back in the box.')
        : put === 'kept' ? t('Rewound to before your message. This window could not mark what was taken back; it is marked after VibeSpace restarts or this conversation is resumed. The box already had text, so your earlier words were not put back.')
          : t('Rewound to before your message. This window could not mark what was taken back; it is marked after VibeSpace restarts or this conversation is resumed.'));
      if (put === 'restored') focusBack();
      return;
    }
    showToast(put === 'restored'
      ? (n === 1 ? t('Rewound — 1 message taken back. Your words are back in the box.') : t('Rewound — {n} messages taken back. Your words are back in the box.', { n }))
      : put === 'kept'
        ? (n === 1 ? t('Rewound — 1 message taken back. The box already had text, so your earlier words were not put back.') : t('Rewound — {n} messages taken back. The box already had text, so your earlier words were not put back.', { n }))
        : (n === 1 ? t('Rewound — 1 message taken back.') : t('Rewound — {n} messages taken back.', { n })));
    if (put === 'restored') focusBack();
  }

  /** A MINUTE AND NO ANSWER. Where the view was built again meanwhile and begins below the pressed message, or this page is out of touch, nothing here
   *  says whether it was struck; nor where the program cuts by turns (Codex): the wrapper's own asks may run longer than the minute, and the cut comes before its word */
  _sayMinuteOver(id) {
    const bound = this._rewindBound?.get(id), its = bound?.msgId;
    if (bound?.granularity === 'turn' || this._disconnected || this._holed() || (its && !this._messages.some((m) => m && m.id === its))) { this._sayRewindRefusal('unanswered', 'failed'); return; }
    showToast(t('The rewind did not answer within a minute — nothing has been taken back yet. Messages can be sent again; a new rewind waits until this one answers.'), { type: 'error' });
  }

  /** THE CONVERSATION ENDED WITH THIS TAB'S PRESS STILL OUT (B-437e unit 3b): no answer comes any more — said now, not after the minute, and
   *  never as «nothing was taken back»: whether it was is in the conversation's own files, which a resume reads */
  _rewindEnded() {
    if (!this._rewindLive) return;
    this._rewindBound?.delete(this._rewindLive);
    this._rewindLive = null; this._rewindInFlight = false; clearTimeout(this._rewindAnswerTimer);
    this._sayRewindRefusal('ended', 'failed');
  }

  _focusAfterRewind(bound) { lateFocus(this._chatInput, { win: this.winInfo, since: Number.isFinite(bound.at) ? bound.at : PAGE_START }); }
  /** Rewound, said with no number, and where the words are */
  _sayRewound(put, bound) {
    showToast(put === 'restored' ? t('Rewound to before your message. Your words are back in the box.')
      : put === 'kept' ? t('Rewound to before your message. The box already had text, so your earlier words were not put back.')
        : t('Rewound to before your message.'));
    if (put === 'restored') this._focusAfterRewind(bound);
  }
  /** THIS tab's press ended in an error, or in no answer, and its message is struck now all the same (B-437e unit 3b: Codex cuts first, and
   *  may fail after it, or do it late): that is said, and the words come back as they do at a yes. Not at SOMEBODY ELSE's cut: one that names
   *  the press it answers (`requestId`), or one that begins at an earlier turn — this press's wait is over then, silently */
  _settleLateRewind({ ids = [], requestId = null } = {}) {
    // a cut that answers another press took the message of one of ours that met no answer: ours is over, and no history gives its words back later
    if (requestId) for (const [id, b] of this._pressesOut()) if (id !== requestId && id !== this._rewindLive && b && ids.includes(b.msgId)) { this._rewindBound?.delete(id); this._keepRewind(id, null); }
    const late = this._rewindLate;
    if (!late || !ids.includes(late.msgId)) return;
    this._rewindLate = null;
    const own = !requestId && ids.slice(0, ids.indexOf(late.msgId)).every((id) => { const m = this._messages.find((x) => x && x.id === id); return m && m.role !== 'user'; });
    if (own) this._releaseStruck?.(late.msgId);
    if (own && Date.now() < late.until) this._sayRewound(this._chatInput?.putBack?.(late.text) || 'none', late);
  }

  /** the presses of this tab that met no yes yet, the older ones first: those its storage keeps, and those this page bound */
  _pressesOut() { return new Map([...this._keptRewindIds().map((k) => [k, this._keptRewind(k)]), ...(this._rewindBound || [])]); }
  /** EVERY PRESS OF THIS TAB on a message that stands struck is over, whether it was answered or not (also: the one a yes has just named): it is
   *  let go of, so that none is settled a second time. The newest of them is given back, null: none */
  _releaseStruck(also = null) {
    let last = null;
    for (const [id, bound] of this._pressesOut()) {
      if (!bound || (bound.msgId !== also && !this._messages.some((m) => m && m.id === bound.msgId && m.rewound))) continue;
      if (!(openClock() - bound.at > 5 * REWIND_LIFE_MS)) last = bound;   // an older one is over for the box, as in the tab's storage
      this._rewindBound?.delete(id); this._keepRewind(id, null);
      if (this._rewindLive === id) { this._rewindLive = null; this._rewindInFlight = false; clearTimeout(this._rewindAnswerTimer); }
    }
    return last;
  }

  /** THIS TAB's PRESS IS STILL OUT, or ended in no yes, AND THE HISTORY JUST LOADED HOLDS ITS MESSAGE STRUCK (B-437e unit 3b): the hub started again, or
   *  this page was loaded again or out of touch, between the press and its answer, and no op says it any more. It is settled as a late one is; a
   *  cut that began at an earlier message is somebody else's, and so is one that may have. What stood struck before the last «rewound» notice above it is another cut's.
   *  «Earlier» = said earlier (inSaidOrder): a message from above the list's begin is drawn behind what its cut took with it.
   *  The slab may begin below the place where the cut did. So the first card HERE that such a cut would have struck is asked: for a message from above the
   *  slab's own first (another of them, or no older one is missing); for any other the first that is neither from above nor a summary, which stand inside a cut */
  _settleStruck() {
    const last = this._releaseStruck();
    if (last) this._rewindLate = { ...last, until: Date.now() + REWIND_LIFE_MS };
    const said = inSaidOrder(this._messages), i = this._rewindLate ? said.findIndex((m) => m && m.id === this._rewindLate.msgId && m.rewound) : -1;
    if (i < 0) return;
    let from = i;
    while (from > 0 && said[from - 1]?.noticeKind !== 'rewound') from--;
    const struck = said.slice(from, i + 1).filter((m) => m && m.rewound);
    const first = said[i].saidAbove ? this._messages[0] : this._messages.find((m) => m && !m.saidAbove && !isSummary(m));
    if (this._windowStart > 0 && struck.includes(first)) { this._rewindLate = null; return; }   // struck from there on: where that cut began is not known here (nor at a floor: a rewind goes above it)
    this._settleLateRewind({ ids: struck.map((m) => m.id) });
  }

  /** A send refused while a rewind is out (B-437e): what happened to the words and the door (the answer, at most `left` s — then
   *  the send goes through), one whole sentence each. (No «or stop»: a Stop ends no wait, and this one ends by itself.) */
  _sayRefusedSend(put, left) {
    const s = Math.max(1, Math.ceil(Number(left) || 60));   // the seconds the fence has left (the hub says them)
    showToast(put === 'restored' ? t('A rewind is on its way — your message was not sent; it is back in the box. Send it after the rewind answers (in {s} s at the latest).', { s })
      : put === 'prefixed' ? t('A rewind is on its way — your message was not sent; it is back in the box, in front of what you typed since. Send it after the rewind answers (in {s} s at the latest).', { s })
      : put === 'stashed' ? t('A rewind is on its way — your message was not sent; it is in your draft, not in the queued message you are editing. Send it after the rewind answers (in {s} s at the latest).', { s })
      : put === 'action' ? t('A rewind is on its way — nothing was done. Press it again after the rewind answers (in {s} s at the latest).', { s })   // 主开发 r11325 G3: a press is no «message»
      : put === 'pictures' ? t('A rewind is on its way — your message was not sent; its pictures are back in the tray. Send it after the rewind answers (in {s} s at the latest).', { s })
      : put === 'pictures-waiting' ? t('A rewind is on its way — your message was not sent; its pictures come back to the tray when the edit closes. Send it after the rewind answers (in {s} s at the latest).', { s })
        : t('A rewind is on its way — your message was not sent. Send it after the rewind answers (in {s} s at the latest).', { s }), { type: 'error' });
  }

  /** A SEND THE HUB REFUSED BY NAME GIVES ITS WORDS BACK, WHATEVER ARRIVED IN BETWEEN (row B-437e, 主开发 r6527): THAT send's words
   *  (by its own msgId — another message's delivery never takes them) come back through the composer (ChatInput.refusedSend: an empty
   *  box, in front of words typed since, or the open edit's draft) and are said: `rewind-out` with the seconds left, `input-rejected`
   *  beside the hub's own error line. Said only by the box that sent it; a refused action gives its button back */
  _giveRefusedBack(msg) {
    const over = msg && msg.code === 'send-refused' && msg.reason === 'no_session' ? this._chatInput?.sentWords?.(msg.msgId) : '';   // row B-fea9: the conversation is over, and nobody sees its box any more
    const put = this._chatInput?.refusedSend?.(msg && msg.msgId);
    if (!put) return null;
    if (over && this.app?._wordsUnsent) { this.app._wordsUnsent(null, over); return put; }   // …the words are said whole, to be read and copied (they wait in the box of a Resume too)
    if (!(msg.code === 'send-refused' && msg.reason === 'no_session')) this._waits?.back(msg.msgId);   // its words stand in this box again: no longer in the chat as well
    if (msg.code === 'rewind-out') this._sayRefusedSend(put, msg.left);
    else if (msg.code === 'connection-lost') { if (put !== 'action') this._chatInput.sayMaybeUnsent(put); }   // B-574d «big message»: held by a hub that is gone — it MAY not have gone
    else if (put === 'restored' || put === 'prefixed' || put === 'stashed') showToast((msg.code === 'send-refused' ? sendRefusedWords(msg) + ' ' : '') + (put === 'restored' ? t('Your message was not sent; it is back in the box.') : put === 'prefixed' ? t('Your message was not sent; it is back in the box, in front of what you typed since.') : t('Your message was not sent; it is in your draft, not in the queued message you are editing.'))
      + (put === 'stashed' && this._chatInput?.picsWaitingForEdit?.() ? ' ' + t('Its pictures come back to the tray when the edit closes.') : ''), { type: 'error' });   // row B-437e's follow (r6573 (3)(4)): the reason first; where the pictures wait
    else if (put === 'pictures' || put === 'pictures-waiting') showToast((msg.code === 'send-refused' ? sendRefusedWords(msg) + ' ' : '') + (put === 'pictures' ? t('Your message was not sent; its pictures are back in the tray.') : t('Your message was not sent; its pictures come back to the tray when the edit closes.')), { type: 'error' });   // 主开发 r11325 G3: pictures given back alone say where they are
    if (put === 'action' && msg.code === 'send-refused') showToast(pressRefusedWords(msg) + ' ' + t('Nothing was done.'), { type: 'error' });   // 主开发 r11186 M2: a press that is not typing (Compact now) is said too — once, by the window that pressed
    if (put === 'action') this._giveActionsBack();
    return put;
  }

  /** A refused GOAL PRESS (B-437e, 主开发 r2682): the hub changed no goal while a rewind is out — the typed /goal is back in the box
   *  (or the box already had text), said with the seconds the fence has left; a press from the status bar has no box text */
  _sayRefusedGoal(put, left) {
    const s = Math.max(1, Math.ceil(Number(left) || 60));
    showToast(put === 'restored' ? t('A rewind is on its way — the goal was not changed; your /goal is back in the box. Change it after the rewind answers (in {s} s at the latest).', { s })
      : put === 'kept' ? t('A rewind is on its way — the goal was not changed (the box already had text, so your /goal was left out). Change it after the rewind answers (in {s} s at the latest).', { s })
        : t('A rewind is on its way — the goal was not changed. Change it after the rewind answers (in {s} s at the latest).', { s }), { type: 'error' });
  }

  /** A refused ACTION (Compact now) gives its button back: it disabled itself for a send the hub did not take (B-437e). */
  _giveActionsBack() {
    this._messageList?.querySelectorAll?.('.chat-ctx-compact-btn').forEach((b) => { b.disabled = false; });
  }

  /** The press's binding in THIS TAB's sessionStorage (B-437e): a page reloaded before the CLI's answer binds it again —
   *  the success said, the words back. IDS ONLY (the target message's id, the row's granularity, when — never words: the
   *  words come from the CLI's answer or the message itself). An entry no answer ever met leaves after a day. */
  _keepRewind(id, entry) {
    try {
      const key = 'vs-rewind:' + this.sessionId, all = JSON.parse(sessionStorage.getItem(key) || '{}');
      if (entry) all[id] = { msgId: String(entry.msgId || ''), granularity: entry.granularity || null, at: Date.now() }; else delete all[id];
      for (const k of Object.keys(all)) if (!(Date.now() - Number(all[k] && all[k].at) < 86400000)) delete all[k];
      if (Object.keys(all).length) sessionStorage.setItem(key, JSON.stringify(all)); else sessionStorage.removeItem(key);
      for (let i = sessionStorage.length - 1; i >= 0; i--) {   // another session's entries a day old (an ended conversation's)
        const k2 = sessionStorage.key(i);
        if (!k2 || k2 === key || !k2.startsWith('vs-rewind:')) continue;
        let o = null; try { o = JSON.parse(sessionStorage.getItem(k2) || '{}'); } catch { o = null; }
        if (!o || !Object.values(o).some((v) => Date.now() - Number(v && v.at) < 86400000)) sessionStorage.removeItem(k2);
      }
    } catch { }
  }
  /** the presses this tab still keeps, those of the last five minutes: one that met no answer by then is over for the box */
  _keptRewindIds() {
    try { return Object.entries(JSON.parse(sessionStorage.getItem('vs-rewind:' + this.sessionId) || '{}')).filter(([, e]) => e && Date.now() - Number(e.at) < 5 * REWIND_LIFE_MS).map(([id]) => id); } catch { return []; }
  }
  _keptRewind(id) {
    let e = null;
    try { e = JSON.parse(sessionStorage.getItem('vs-rewind:' + this.sessionId) || '{}')[id]; } catch { return null; }
    if (!e || typeof e !== 'object' || typeof e.msgId !== 'string') return null;
    const m = (this._messages || []).find((x) => x && x.id === e.msgId);
    return { msgId: e.msgId, ...wordsBack(m, m ? textOf(m) : ''), granularity: e.granularity };
  }

  /** why THIS conversation cannot be rewound though its harness can (B-437e unit 3 — src/server/rewind-requests.js rewindOffOf); null: another reason */
  _rewindOffWords(reason) {
    return reason === 'older-kind' ? t('This conversation is kept in an older form that cannot be rewound. New conversations can be.')
      : reason === 'older-program' ? t('This conversation was started before it could be rewound. Terminate it and resume it, then rewind.')
        : reason === 'kind-unsaid' ? t('It is not known yet whether this conversation can be rewound. Try again in a moment; if this stays, terminate it and resume it.')
          : null;
  }

  /** Every refusal by its name (src/rewind-door.js REWIND_REFUSALS / CLAUDE_REWIND_REASONS — the class words it). */
  _sayRewindRefusal(reason, cls, text, retry = true) {
    const r = String(reason || '');
    // no wait fills a hole nothing is on its way for; and a page that is behind at its own end a second time was not helped by waiting: it is drawn anew, and says so
    const again = this._behindSaid; this._behindSaid = r === 'page-behind' && !this._awayFromEnd();
    const anew = r === 'page-behind' && !!((this._missed && !this._missed.out) || this._seqPoisoned || (again && this._behindSaid && !this._missed));
    const line = this._rewindOffWords(r) ? this._rewindOffWords(r)
      : anew ? t('This page had missed newer messages, so it is being read again. Look at them, then rewind.')
      : r === 'unanswered' ? t('The rewind was not answered. If messages are still taken back, they are marked here then.')
      : r === 'ended' ? t('The conversation ended before the rewind was answered. To keep the words of the message you pressed, copy them now. Then resume the conversation to see which messages still stand.')
      : r === 'queued' || r === 'commands_queued' ? t('Messages are waiting in the queue — send or remove them first, then rewind.')
      : r === 'compacting' ? t('The conversation is being compacted. When it is done, most messages before it can no longer be rewound to.')
        : r === 'no-target-id' ? t('The agent does not know this message by an id yet — it gets one after VibeSpace restarts or this conversation is resumed; then try again.')
          : r === 'pending-long' ? t('The last rewind has had no answer for over a minute — wait for it, or terminate this conversation and resume it, then rewind.')
          : r === 'pending' ? t('A rewind is already on its way — wait for its answer.')
            : r === 'not-the-person' ? t('Only you can rewind a conversation, from its own window.')
              : r === 'changed-since' ? t('The conversation changed while you decided — nothing was taken back. Look again, then rewind.')
                : cls === 'moved' && retry === false ? t('The conversation changed meanwhile — nothing was taken back.')
            : r === 'rebuilding' ? t('The conversation is still loading — try again in a moment.')
              : r === 'page-behind' ? (this._awayFromEnd() && !this._holed() ? t('This is an older part of the conversation. Go to the end of the conversation first, then come back to this message and rewind.') : t('This page has not shown the newest messages yet — wait a moment, then try again.'))
              : r === 'turn-due' ? t('The next turn is about to begin, so nothing was taken back. Try again in a moment.')
              : r === 'not-connected' ? t('VibeSpace is not connected to this conversation right now, so nothing was sent. Try again in a moment.')
                : r === 'prompt_pending' ? t('Answer what the agent is asking first, then rewind.')
                  : r === 'compacted-away' ? t('The conversation was compacted after this message, so the agent no longer has it. It cannot be rewound to.')
                  : r === 'target_not_found' ? t('The agent does not have this message, so the conversation was not rewound.')   // …left behind by a compaction, or not taken in yet (row B-16b9)
                  : cls === 'other' && !text ? t('The agent refused the rewind.')
          : cls === 'busy' ? t('Stop the current answer first, then rewind.')
            : cls === 'resume' ? t('Resume this conversation first, then rewind.')
              : cls === 'moved' ? t('The conversation changed meanwhile — nothing was taken back. Try again.')
                : cls === 'limit' ? t('The account is at its usage limit — nothing was taken back.')
                  : cls === 'failed' ? t('The rewind did not go through — nothing was taken back.')
                    : cls === 'other' ? t('The agent refused the rewind: {text}', { text: String(text || r) })
                      : t('This message cannot be rewound to.');
    showToast(line, { type: 'error' });
    if (anew) this._reorderStale('missed');
  }

  // Fork a new session from a specific assistant message (the chat fork button).
  // Resolves this view's session, then hands off to app.forkFromMessage which
  // adds --resume-session-at <uuid> so the branch is truncated at this point.
  // BOTH halves of the capability read the SAME row (§2.13): the button is
  // drawn on caps.forkAtMessage (chat-renderers addForkBtn) and so is this
  // handler — a backend-id gate here meant the first harness to gain the row
  // would get a visible button whose click did nothing and said nothing.
  // And when the capability IS there but the ids are not yet, the user hears
  // it: a click that silently returns is the no-silent-failures law.
  _forkFromMessage(uuid, msg) {
    const { backend, backendSessionId, cwd, host } = this._getSessionIds();
    if (!backendFeatureCaps(backend).forkAtMessage) return;
    if (msg?.beforeClear === true) { showToast(beforeClearWords(), { type: 'info', duration: 8000 }); return; }   // (a button drawn before the clear, pressed before the window is drawn anew)
    if (!backendSessionId || !uuid) { showToast(t('Session id not known yet — try again after the first reply'), { type: 'error' }); return; }
    const cut = forkCutOf(this._messages, msg);   // the program finds the message by its id in what it holds
    if (cut === 'taken') { showToast(t('A rewind took this message back: the agent no longer holds it, so no fork can start from it.'), { type: 'error', duration: 8000 }); return; }
    const allSess = this.app.sidebar?._allSessions || [];
    const match = allSess.find(s => s.webuiId === this.sessionId)
      || allSess.find(s => (s.backendSessionId || s.sessionId) === backendSessionId);
    const webuiName = match?.webuiName || match?.name || this.winInfo?._openSpec?.name || 'Session';
    // host rides along — a remote session's fork must spawn ON its host
    // PER-SESSION GIT WORKTREE (owner ruling 9; round-3 verifier): the fork
    // resolver reads `sessionInfo.worktree` as the LIVE half of worktreePick,
    // and this hand-built handle carried no such key — so a fork started from
    // the chat button answered `live: undefined` even for a run the CLI had
    // just announced as isolated, and the branch ran in the user's real
    // working tree. This view's own `_worktree` is that session's process
    // talking; the merged sidebar row is the same fact off `active-sessions`
    // and covers a view that has not seen an init frame yet.
    this.app.forkFromMessage({
      backend, backendSessionId, cwd, host, webuiName, webuiMode: 'chat',
      worktree: this._worktree ?? match?.worktree ?? undefined, cut,
      byAgent: this._ofAgent === true || this._linesOf === 'agent' || undefined,   // B-1309 step A: whose page that message stands on — the fork's own history is asked there
    }, uuid);
  }

  // Get session identifiers for API calls
  // Per-message metadata popup (left-strip right-click): everything the
  // normalizer knows about the record — serving model, token usage, request
  // identity, transcript position — plus a Copy-JSON escape hatch.
  /** The OpenCode roll-back rows on the message-metadata popup. Offered on a
   *  USER message only: OpenCode's revert takes a `messageID` and means
   *  "restore the tree to before this message", which is exactly the prompt
   *  boundary a reader points at. `Restore` appears only while a roll-back is
   *  actually staged (the session row's own `opencode.revert`), never as a
   *  button whose only outcome could be "nothing happened". */
  _addOpencodeRevertActions(pop, msg) {
    const ids = this._getSessionIds?.() || {};
    if ((ids.backend || 'claude') !== 'opencode' || !ids.backendSessionId) return;
    const row = this.app?.sidebar?._allSessions?.find((s) => (s.backend || 'claude') === 'opencode'
      && (s.backendSessionId || s.sessionId) === ids.backendSessionId);
    const staged = row?.opencode?.revert || null;
    const msgId = msg.role === 'user' ? (msg.webuiMsgId || null) : null;
    if (!msgId && !staged) return;
    const mk = (label, fn) => {
      const b = document.createElement('button');
      // …-action marks it as NOT the "Copy as JSON" button: the popup's own
      // click handler keys on `.msg-meta-copy` (the shared button style), and
      // without the marker every roll-back click ALSO copied the metadata and
      // toasted "Copied" over the real result (caught by the browser leg)
      b.className = 'msg-meta-copy msg-meta-action';
      b.textContent = label;
      b.onclick = async () => {
        b.disabled = true;
        try { await fn(); } finally { pop.remove(); }
      };
      pop.appendChild(b);
      return b;
    };
    const post = async (url, body, okMsg) => {
      const r = await fetchJson(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, host: ids.host || null }) });
      if (r?.error) { showToast(r.i18n && r.i18n.key ? t(r.i18n.key, i18nParams(r.i18n)) : r.error, { type: 'error' }); return false; }
      showToast(okMsg);
      // the broadcast echo re-renders the sidebar and adds the in-line line
      // for EVERY client including this one — never chain UI on the echo
      // (multi-client law), so the toast above is this client's own receipt
      return true;
    };
    if (msgId && !staged) {
      mk(t('Roll back to before this message'), async () => {
        const ok = await showConfirmDialog({
          title: t('Roll back this conversation?'),
          message: t('OpenCode will restore the files to the snapshot taken before this message and stage every later message for removal. Sending a new prompt makes it permanent; "Restore rolled-back messages" undoes it.'),
          confirmText: t('Roll back'),
          danger: true,
        });
        if (!ok) return;
        await post('/api/opencode/revert', { id: ids.backendSessionId, messageID: msgId, cwd: ids.cwd || null }, t('Rolled back'));
      });
    }
    if (staged) {
      mk(t('Restore rolled-back messages'), () => post('/api/opencode/unrevert', { id: ids.backendSessionId, cwd: ids.cwd || null }, t('Restored')));
    }
  }
  /** The store changed under an open window (this client or another one).
   *  The MESSAGES do not change on a roll-back — OpenCode stages them for
   *  removal, it does not delete them — so re-attaching the whole window would
   *  be churn for nothing: what changed is the session's roll-back state, and
   *  that is exactly what the line says. A fresh open renders the same
   *  sentence from the store (revertNoticeText in src/opencode-serve.js). */
  noteOpencodeChange(msg) {
    const ids = this._getSessionIds?.() || {};
    if ((ids.backend || 'claude') !== 'opencode') return;
    if (msg.sessionId && ids.backendSessionId && msg.sessionId !== ids.backendSessionId) return;
    const text = msg.kind === 'revert' ? t('Rolled back — everything below is staged for removal and the files were restored. The next prompt makes it permanent.')
      : msg.kind === 'unrevert' ? t('Roll-back undone — the messages below are live again.')
        : msg.kind === 'question-replied' ? t('A question in this conversation was answered.')
          : msg.kind === 'question-rejected' ? t('A question in this conversation was dismissed.') : null;
    if (text) this._renderers.appendSystem(text);
  }

  /** The touch message menu (design-mobile-gaps #5): the same four verbs the
   *  hover buttons + the strip's right-click offer, as finger-sized rows. The
   *  fork row follows addForkBtn's gate to the letter (caps.forkAtMessage,
   *  assistant with a uuid, never a sub-agent viewer) — a row that cannot do
   *  what it says is the §2.13 class. */
  _showMsgMenu(msg, x, y) {
    const text = this._renderers.extractMsgText(msg);
    const items = [];
    if (text.trim()) {
      // the fast path (lane mobile-select M3): the WHOLE message, and the toast names what landed on the clipboard
      // (the terminal's Copy screen precedent) — a partial selection is the platform's own long press
      const lines = text.replace(/\n+$/, '').split('\n').length;
      items.push({ label: t('Copy text'), action: () => { copyText(text).then(() => showToast(lines === 1 ? t('Copied the whole message (1 line)') : t('Copied the whole message ({n} lines)', { n: lines }))); } });
      if (msg.role !== 'tool') items.push({ label: t('Open in editor'), action: () => this._renderers.openInTempEditor(text) });
    }
    const backend = this.winInfo?.backend || this.winInfo?.titleMeta?.backend || 'claude';
    const canFork = !this._readOnly && backendFeatureCaps(backend).forkAtMessage && msg.role === 'assistant' && !!msg.uuid && msg.beforeClear !== true
      && !(typeof this.sessionId === 'string' && this.sessionId.startsWith('sub-'));
    if (canFork) items.push({ label: t('Fork from here'), action: () => this._forkFromMessage(msg.uuid, msg) });
    // «Rewind to here» (B-437e): the hover button's gate to the letter (chat-renderers addRewindBtn)
    if (!this._readOnly && this._rewindHeld(msg) && rewindPointOf(backendFeatureCaps(backend).checkpoints, msg) && !(typeof this.sessionId === 'string' && this.sessionId.startsWith('sub-'))) {
      items.push({ label: t('Rewind to here'), action: () => this._rewindFromMessage(msg) });   // where this conversation cannot, the press says why, as the button's does
    }
    if (items.length) items.push({ separator: true });
    items.push({ label: t('Message details'), action: () => this._showMsgMeta(msg, x, y) });
    const menu = showContextMenu(x, y, items); // one class name (the row class derives from it); the modifier after
    menu.classList.add('chat-msg-menu');
    return menu;
  }

  _showMsgMeta(msg, x, y) {
    document.querySelectorAll('.msg-meta-pop').forEach(p => p.remove());
    const meta = msg.meta || {};
    const u = meta.usage || {};
    const cc = u.cache_creation || {};
    const fmt = (n) => (typeof n === 'number' ? num(n) : null);
    const rows = [];
    const add = (label, val, copyable) => { if (val != null && val !== '') rows.push({ label, val: String(val), copyable }); };
    // a value the CLI REPORTS stays VERBATIM, its words beside it as the hint (protocol values ruling, 主开发 2026-11-14)
    const verbatim = (set, v) => { const w = valueWord(set, v, t); return w && w !== v ? `${v} — ${w}` : v; };
    add(t('Role'), msg.role === 'tool' ? `${verbatim('msg-role', 'tool')} (${msg.toolName || '?'})` : verbatim('msg-role', msg.role));
    add(t('Time'), msg.ts ? when(msg.ts, { seconds: true, full: true }) : null);
    add(t('Model'), meta.model);
    if (u.input_tokens != null || u.output_tokens != null) {
      add(t('Input tokens'), fmt(u.input_tokens));
      add(t('Cache read'), fmt(u.cache_read_input_tokens));
      // claude reports cache writes per TTL bucket (cache_creation.ephemeral_*);
      // codex reports ONE cache_write_input_tokens count (its normalizer keeps
      // that name) — claude usage never carries it, so the claude row is unchanged
      const cw = (cc.ephemeral_5m_input_tokens || 0) + (cc.ephemeral_1h_input_tokens || 0) || (u.cache_write_input_tokens || 0);
      add(t('Cache write'), cw ? fmt(cw) : null);
      add(t('Output tokens'), fmt(u.output_tokens));
      if (u.reasoning_output_tokens != null) add(t('Reasoning tokens'), fmt(u.reasoning_output_tokens)); // codex: the reasoning share of output_tokens
      if (u.service_tier) add(t('Service tier'), verbatim('service-tier', u.service_tier));
    }
    // THE TURN'S reasoning effort (turn_context / the wrapper's live twin).
    // 'ultra' is a delegation MODE, not a level — effortDisplay names the
    // level the served model really reasons at (catalog
    // multi_agent_reasoning_effort), so a user who picked ultra does not read
    // a bare 'xhigh' here and conclude their pick was dropped (2.369.62).
    if (meta.effort) add(t('Effort'), effortDisplay(this._backendId(), meta.effort, { model: meta.model }));
    add(t('Stop reason'), meta.stopReason ? verbatim('stop-reason', meta.stopReason) : null);
    // THE TURN this message closed (claude turn_duration, design-unknown-records
    // 2026-09-21): "Turn: 3m18s · 66 messages [· budget n/limit]".
    if (meta.turn && (meta.turn.durationMs != null || meta.turn.messageCount != null)) {
      const tt = meta.turn;
      const dur = (ms) => (ms == null ? null : span(ms));
      const parts = [dur(tt.durationMs), tt.messageCount != null ? t('{n} messages', { n: tt.messageCount }) : null, tt.budgetLimit != null ? t('budget {used}/{limit}', { used: fmt(tt.budgetTokens ?? 0), limit: fmt(tt.budgetLimit) }) : null].filter(Boolean);
      add(t('Turn'), parts.join(' · '));
    }
    // Codex has no vendor request id: its requestId is the LEDGER's synthetic
    // key (cx:<thread>:<cumulative total>, the join every scanned rollout has)
    // and its msgId is the vendor RESPONSE id — the normalizer marks both kinds
    // so the labels stay honest; claude meta carries no kinds → old labels.
    add(meta.requestIdKind === 'ledger' ? t('Ledger request key') : t('Request ID'), meta.requestId, true);
    add(meta.msgIdKind === 'response' ? t('Response ID') : t('Message ID'), meta.msgId, true);
    add(t('uuid'), msg.uuid, true);
    if (msg.srcLine != null) add(t('Transcript line'), msg.srcLine + 1);
    const pop = document.createElement('div');
    pop.className = 'msg-meta-pop';
    pop.dataset.popover = '1';
    pop.innerHTML = `<div class="msg-meta-title">${t('Message metadata')}</div>` + rows.map(r =>
      `<div class="msg-meta-row"><span class="msg-meta-label">${escHtml(r.label)}</span><span class="msg-meta-val${r.copyable ? ' copyable' : ''}" title="${r.copyable ? t('Click to copy') : ''}">${escHtml(r.val)}</span></div>`).join('')
      + `<button class="msg-meta-copy">${t('Copy as JSON')}</button>`;
    document.body.appendChild(pop);
    pop.style.position = 'fixed'; pop.style.zIndex = '99999';
    pop.style.left = Math.min(x, window.innerWidth - pop.offsetWidth - 8) + 'px';
    pop.style.top = Math.min(y, window.innerHeight - pop.offsetHeight - 8) + 'px';
    pop.addEventListener('click', (e) => {
      if (e.target.classList.contains('copyable')) { copyText(e.target.textContent); showToast(t('Copied')); }
      else if (e.target.classList.contains('msg-meta-copy') && !e.target.classList.contains('msg-meta-action')) {
        copyText(JSON.stringify({ role: msg.role, ts: msg.ts, uuid: msg.uuid, srcLine: msg.srcLine, toolName: msg.toolName, ...meta }, null, 2));
        showToast(t('Copied')); pop.remove();
      }
    });
    // OPENCODE ROLL-BACK (S9 remainder piece (a), B-eac2): OpenCode can restore
    // the working tree to the snapshot taken before a message and stage
    // everything after it for removal. It is a real filesystem change on the
    // machine the conversation lives on, so it asks first and reports what
    // happened; the state it produces comes back through the store (the
    // conversation re-reads with a "rolled back to here" notice) and the
    // `opencode-updated` broadcast tells every other client.
    this._addOpencodeRevertActions(pop, msg);
    // an outside press closes it (utils.js onOutsidePress — the ONE closer; armed at once, as before)
    onOutsidePress(pop, () => pop.remove(), { nested: false });
    // Billing-account row (2.266.1, user request): resolved async from the
    // ledger by requestId — with the pool switching accounts mid-conversation,
    // "which account served THIS message" is per-message truth only the
    // ledger's baked attribution can answer.
    const addAsyncRow = (label, val) => {
      if (!pop.isConnected) return;
      const row = document.createElement('div');
      row.className = 'msg-meta-row';
      row.innerHTML = `<span class="msg-meta-label">${escHtml(label)}</span><span class="msg-meta-val">${escHtml(val)}</span>`;
      pop.querySelector('.msg-meta-copy')?.before(row);
      return row.lastElementChild;
    };
    // one row, its value replaced when a later ask knows more (B-54e3, 主开发 r16052)
    const addBillingRow = (val) => { if (billing) billing.textContent = val; else billing = addAsyncRow(t('Billing account'), val); };
    let billing = null;
    // Session-level billing identity — the fallback truth when per-request
    // attribution can't answer (no request id on the record, or the remote
    // harvest hasn't landed yet). Real report: rows with no requestId showed
    // NOTHING at all, which read as a bug rather than a data gap.
    // The auth object is server.js sessionAuth(s) = {source, name, poolTarget,
    // tail, detail, hostName…} — the SAME shape session-props/session-card
    // read. (This helper used to read `accountName`/`kind`, fields that shape
    // never had, so it answered null for EVERY backend and the codex fallback
    // could never name the ChatGPT account.)
    const sessionBilling = () => {
      const ids = this._getSessionIds?.() || {};
      const rows = this.app.sidebar?._allSessions || [], live = rows.find((s) => s.webuiId && s.webuiId === this.sessionId)   // this view's own session first: a waiting fork shows its source's id (row B-34bd)
        || rows.find((s) => s.webuiId && !s.early?.fork && (s.backendSessionId === ids.backendSessionId || s.claudeSessionId === ids.backendSessionId));
      const a = live?.auth;
      if (!a) return null;
      const onHost = a.hostName ? ` · ${t('on {host}', { host: a.hostName })}` : '';
      if (a.source === 'pooled') return (a.name || t('Pool')) + (a.poolTarget ? ' → ' + a.poolTarget : '') + onHost;
      if (a.source === 'codex-subscription') return (a.name || 'ChatGPT') + onHost;
      if (a.source === 'codex-cli') return t('ChatGPT login') + onHost;
      // a named isolated-home login / the machine's own (antigravity): the descriptor names its words (a.label)
      if (a.source === 'login-account') return (a.name || t(a.label || 'Subscription')) + onHost;
      if (a.source === 'login-cli') return t(a.label || 'CLI login') + onHost;
      if (a.source === 'subscription') return (a.name || t('CLI login')) + onHost;
      if (a.source === 'api-console') return t('Console login') + onHost;
      if (a.source === 'api-key' || a.source === 'api-other') return (a.name ? a.name + (badgeTail(a) ? ' (…' + badgeTail(a) + ')' : '') : (a.detail || t('API key'))) + onHost;
      return null;
    };
    const isRemote = !!(this.winInfo?._openSpec?.hostId);
    if (meta.requestId || meta.msgId) {
      // live stdout records carry NO requestId (CLI behavior) — message.id is
      // the join field both transports share, so EVERY reply attributes, not
      // just history-rebuilt ones (real report: mid-conversation replies
      // "couldn't be tracked"; the ledger had them all along).
      const q = new URLSearchParams();
      if (meta.requestId) q.set('rid', meta.requestId);
      if (meta.msgId) q.set('mid', meta.msgId);
      // B-54e3 (主开发 r16052): a message the ledger does not hold yet is asked for again by the popup itself while it is open
      askUntilFound({ ask: () => fetchJson('/api/usage-stats/rid-info?' + q.toString()), alive: () => pop.isConnected, show: (r) => {
        let val;
        if (r?.found) {
          if (r.atype === 'host') {
            // NO account resolved: this machine ran the session on its OWN
            // login (an external terminal there, or one VibeSpace never
            // spawned). Honest bucket — never invent an account.
            val = t('{host}’s machine login (remote ledger)', { host: r.hostName || r.aname || r.acct || t('remote host') });
          } else {
            // global bucket = the machine's own login of THAT harness (the
            // ledger event says which: codex → ChatGPT, claude → the CLI login)
            val = r.aname || (r.atype === 'global' || !r.acct ? t(billingRow(r.be).cliLogin) : r.acct);
            if (r.poolName) val += ` · ${t('via pool “{name}”', { name: r.poolName })}`;
            // a remote request bills to a real account AND ran on a machine —
            // both matter (2.294.0), so name the machine after the account
            if (r.host && r.hostName) val += ` · ${t('on {host}', { host: r.hostName })}`;
          }
        } else if (r?.loading) {
          // the hub's ledger has not loaded yet (its first load failed and is tried again — lane ledger-boot-load): never «not in the ledger yet»
          const sb = sessionBilling();
          val = (sb ? sb + ' · ' : '') + t('the usage ledger is still loading');
        } else if (isRemote && r?.walk?.stands?.place !== 'data') {   // the data folder's disk holds a paired machine's rows too
          const sb = sessionBilling();
          val = (sb ? sb + ' · ' : '') + t('remote — reaches the ledger about a minute after the turn ends');
        } else if (r?.walk?.stands) {
          const sb = sessionBilling();
          val = (sb ? sb + ' · ' : '') + t('not in the ledger yet — a disk the usage is read from does not answer');
        } else {
          // not scanned yet (≤15s) — still name the session's billing identity
          // so the row is never blank about WHO will be billed
          const sb = sessionBilling();
          val = (sb ? sb + ' · ' : '') + t('not in the ledger yet');
        }
        addBillingRow(val);
        // the ledger baked the served model (+ codex effort) per request —
        // fall back to it ONLY when the record's own meta had none (a pre-meta
        // rollout / a record with no turn_context in its slab); rows appended,
        // never duplicated over the sync rows above
        if (r?.found) {
          if (!meta.model && r.model) addAsyncRow(t('Model'), r.model);
          if (!meta.effort && r.effort) addAsyncRow(t('Effort'), effortDisplay(this._backendId(), r.effort, { model: r.model || meta.model }));
        }
      } });
    } else {
      // record carries NEITHER id (rare: synthetic/system records) — the only
      // honest answer left is the session-level billing identity.
      const sb = sessionBilling();
      addBillingRow((sb || t('unknown')) + ' · ' + t('session-level (no request id on this record)'));
    }
  }

  /** the held-notification chip for THIS conversation: the digest is keyed by
   *  conversation lineage id (= this session's backend session id); '' clears */
  _applyJobsHeld(digest) {
    if (!this._statusBar || !this._statusBar.setJobsHeld) return;
    let cid = null;
    try { cid = this._getSessionIds()?.backendSessionId || null; } catch { cid = null; }
    this._statusBar.setJobsHeld(cid ? heldText(digest, { t, cid }) : '');
  }
  /** The conversation's search bar (ChatSearch) + its Ctrl+F — on EVERY chat view, a read-only history viewer too:
   *  Search everything (src/lib/search-window.js) lands a hit through `_search.seek` on whichever view opened. */
  _mountSearch(container) {
    // Search (extracted to ChatSearch)
    this._search = new ChatSearch(this._messageList, {
      getSessionIds: () => this._getSessionIds(),
      getSessionId: () => this.sessionId,
      jumpToIndex: (idx, o) => this.jumpToIndex(idx, o),
      getWindowBounds: () => ({ windowStart: this._windowStart, windowEnd: this._windowEnd }),
      // E5 (lane bl-chat-c, 主开发 r9267): ONE search for every conversation (the route's page ask); a hit past the window the hub
      // holds lands by line — the jump read round its line, then the card whose id equals the hit's (chat-view-seek jumpToFileMatch)
      jumpToFileMatch: (m) => this.jumpToFileMatch(m),
      jumpMissOf: () => this._jumpMiss || null,   // 主开发 r9484 MUST 2: why that jump drew no card (chat-view-seek _seekTeleport), said in the bar
      // 主开发 r10702 (c): the road's mark of the file its lines belong to (the start's, else the map's — E7 step two's law 1): the bar's
      // page asks carry it, so a search paged across a moved file is refused by name and started again in the present file
      fileMark: () => this._gapStartFile || this._gapMapFile || null,
      byAgent: () => this._ofAgent === true,   // B-1309 step A: whose lines its hits are placed by
      listMark: () => this._residentMark || null, listSid: () => this._residentSid || null,
      listName: () => this._inList || null, behind: (of, line) => this._behindFork(of, line),
      listMoved: (mark) => this._residentMoved(mark),   // E8 unit 11: the hub cannot have that list again: the window is drawn anew, as a refused page has it
      // a REVEAL positions the viewport without any event the message list can
      // see — it must end the resume settle like a wheel does
      // the revealed card stays in the accessibility tree even when a settle
      // leaves it just outside the reader's band (_syncAxExposure)
      onReveal: (el) => { this._axRevealEl = el; this._axRevealAt = Date.now(); },
      // …and a search's press, as its jump starts (`'search'` — lane needs-card-tail r7: both roads stamp there)
      onNav: (via = 'search-reveal') => this._noteUserNav(via),
      onOpen: () => { this._talkAside(); },   // it searches the chat's own list
    });
    container.insertBefore(this._search.element, this._messageList);

    // Ctrl+F to search
    container.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        this._search.open();
      }
    });
  }

  _getSessionIds() {
    if (this._cards) return this._cards.ids();
    const allSess = this.app.sidebar?._allSessions || [];
    // Remote sessions: every history consumer (initial load, pagination,
    // turnmap, search) must carry the host so /api/session-messages can pull
    // the transcript into the local cache — a REMOTE session that was never
    // started/viewed through this instance has a COLD cache, and a host-less
    // fetch silently returns nothing (real report: externally-started server
    // sessions opened blank in chat mode).
    const specHost = this.winInfo?._openSpec?.hostId || null;
    // View-only sessions: accept both legacy `view-<claudeId>` and backend-aware `view-<backend>-<backendSessionId>`
    if (this.sessionId.startsWith('view-')) {
      const match = allSess.find((s) => {
        const backend = s.backend || 'claude';
        const backendSessionId = s.backendSessionId || s.sessionId;
        const legacyViewId = `view-${s.sessionId}`;
        const backendViewId = legacyIdFor(backend, legacyViewId) || viewIdFor(backend, backendSessionId); // the legacy row matches by the record's own sessionId
        return this.sessionId === legacyViewId || this.sessionId === backendViewId;
      });
      if (match) {
        const backend = match.backend || 'claude';
        const backendSessionId = match.backendSessionId || match.sessionId;
        return { backend, backendSessionId, claudeId: legacyIdFor(backend, backendSessionId), cwd: match?.cwd || '', host: match.host || specHost };
      }
      const rawId = this.sessionId.slice('view-'.length);
      const sep = rawId.indexOf('-');
      // `view-<backend>-<id>` only when the prefix is a KNOWN backend name —
      // a claude view id is `view-<uuid>` and the first UUID segment used to
      // be misread as a backend here, breaking pagination/search for any view
      // window whose session isn't in the local list (remote sessions never are).
      // every registered backend (BACKEND_META's keys), never a hand list — lane harness-add-census: the list said
      // codex|claude|shell, so an opencode / antigravity view id of a session not in the local list was never parsed
      if (sep > 0 && Object.prototype.hasOwnProperty.call(BACKEND_META, rawId.slice(0, sep))) {
        const backend = rawId.slice(0, sep);
        const backendSessionId = rawId.slice(sep + 1);
        if (backend && backendSessionId) {
          return {
            backend,
            backendSessionId,
            claudeId: legacyIdFor(backend, backendSessionId),
            cwd: this.winInfo?._openSpec?.cwd || '',
            host: specHost,
          };
        }
      }
      return {
        backend: 'claude',
        backendSessionId: rawId,
        claudeId: rawId,
        cwd: this.winInfo?._openSpec?.cwd || '',
        host: specHost,
      };
    }
    const match = landedAway(this.winInfo) ? null : allSess.find(s => s.webuiId === this.sessionId);   // 主开发 r13614 S1: a fork that landed while the page was away is named by its spec alone (a stale live row of its old session names the source)
    // A terminated window's server session is GONE from the live list
    // (discovery re-lists it as STOPPED with no webuiId) — fall back to the
    // identity captured in the openSpec while it was live, else the Resume
    // bar's click silently no-ops (real user report).
    const spec = this.winInfo?._openSpec || {};
    const backend = match?.backend || spec.backend || 'claude';
    const backendSessionId = this._idSinceClear(match?.backendSessionId || match?.sessionId || spec.backendSessionId || null);
    return { backend, backendSessionId, claudeId: legacyIdFor(backend, backendSessionId), cwd: match?.cwd || spec.cwd || '', host: match?.host || specHost };
  }

  /** THE VIEW's OWN LIST (主开发 r12487 (b); E8 unit 11, r16307): the mark of the list a View History drew, from the hub's answer (src/view-list.js) — every page, its minimap, its older
   *  lines and its search carry it back with the id the list is kept under (`_residentSid`), so its positions are counted in that list alone; any other answer clears it. Of a paired
   *  machine's conversation, a live window's too, it is when the hub's read of its copy began (B-1309 step A3), judged by that alone: another one than its cards were drawn under is another list (`_listOther`, for the redraw). That id is the window's own; a window whose session ended before its history was read is drawn as a view under the view's id, and keeps its own */
  _noteResidentMark(msg) {
    const mark = msg && typeof msg.residentMark === 'string' && msg.residentMark ? msg.residentMark : null;
    if (mark !== (this._residentMark || null) && this._messages?.length && this._getSessionIds?.()?.host) this._listOther = true;
    if (mark && msg.historyNotLoaded && this._getSessionIds?.()?.host) { this._copyStands = msg.copyStands === true; if (this._readOnly || msg.viewOnly) this._ofCopyAlone = true; }   // «not loaded» beside a mark: nobody looked at that machine, and the cards are its kept copy's (row B-0577). How that copy stands is noted with them, for no «loaded» answer says it: null would keep every older line back
    this._residentMark = mark; this._inList = msg && typeof msg.inList === 'string' && msg.inList ? msg.inList : null;   // …and with no mark, the name of the list that answer's cards are of (主开发 r19488; src/history-seam.js listName)
    this._residentSid = this._residentMark && typeof msg.sessionId === 'string' ? msg.sessionId : null;
  }
  /** a page of the list this view drew came, or its minimap: a later move draws the view again (a hub started twice is two moves) */
  _residentAnswered() { if (this._residentMovedFor || this._residentRefused) { this._residentMovedFor = null; this._residentRefused = null; } }
  /** a page refused as of another resident: every page in flight drops its slab (the window's offsets are void), and the view is drawn
   *  again from the read that stands — ONCE a mark (the reload hands the new one). What came of it is said when it is drawn: nothing where the reader
   *  stands where they stood, a passing line where their place is not in the new list (chat-place.js _settlePlace) */
  _residentMoved(askedWith = this._residentMark || null) {
    if (askedWith !== (this._residentMark || null)) return;   // 主开发 r12649: A LATE ANSWER — asked under a mark the view no longer holds (a redraw since re-asked): it moves nothing, redraws nothing, says nothing
    this._windowGen = (this._windowGen || 0) + 1;
    this._residentGen = (this._residentGen || 0) + 1;   // r12651 b2: a jump out across this move drops its answer (the jumps compare THIS count, never the window's: another jump's redraw is their stale checks')
    if (this._cards) { this._cards.again(); return; }   // the list of a terminal's cards was drawn anew, and that drawing is on its way or is asked for now
    // B-1309 step A3: of a paired machine's conversation the mark says ANOTHER FILE landed over the copy this window was drawn from: every ask
    // still out is of the old one, and the window is drawn again as one whose copy moved (a live one by the road its hub's let-go takes)
    const paired = !!this._getSessionIds?.()?.host;
    if (paired) this._copyRedraws = (this._copyRedraws || 0) + 1;
    else if (!this._readOnly) return;
    if (this._residentMovedFor === this._residentMark || this._copyStands === null) return;   // its reload is out: one a mark; null: the hub said its copy is another file now, and that redraw is owed (_onCopyMoved): this one would be taken for it, and the old file's start and map would stay
    this._residentMovedFor = this._residentMark;
    // r12651 b1: NO SILENT DEAD WINDOW — the reload drew the window again under the SAME mark and that mark is refused again: a plain line
    // with a way to try again, never an endless redraw and never a scroll that does nothing in silence. Under ANOTHER mark too, within a minute of the redraw and no page nor map of
    // the list answered between: a list refused once is given a new mark at the next attach, so the mark alone would never end it. Each later refusal says it again, or, that minute past, draws
    // (a paired machine's: each new mark is another file that landed, and is drawn)
    const soon = !paired && !!this._residentRefused && Date.now() - (this._residentRefusedAt || 0) < MOVED_TWICE_MS;
    if (this._movedTooOften?.()) { this._residentRefused = this._residentMark; if (paired) this._copyMoved = true; }   // …nor a file that is written anew all the time, redrawn with nobody at it. Its Retry draws a paired machine's from the file that landed
    if (soon || this._residentRefused === this._residentMark) {
      this._residentMovedFor = null;
      this._showHistoryStatus(t('This history could not be read as this window shows it.'), { kind: 'error', retry: () => { this._residentRefused = null; this._residentMovedFor = null; this._reopenForce = true; this._reloadHistory({ press: true }); } });
      return;
    }
    this._residentRefused = this._residentMark; this._residentRefusedAt = Date.now();
    if (paired) { if (this._readOnly) this._onCopyMoved(); else this._onHistoryLetGo(); return; }
    this._reopenForce = true;   // r10016 R5's road: the slab is replaced even where its ids look the same (they count another list)
    this._reloadHistory();
  }

  // Fetch a range of messages from server (`byItself`: false at a person's press; else the window's own word — row B-0577)
  // → { messages, at, total }: THE ANSWER SAYS WHERE ITS FIRST CARD STANDS (`at`), and every asker lays it there, never where it was asked (主开发 r16897 (2b); row B-54e3)
  // …WITH WHAT THE HUB SAID OF THEM MEANWHILE, by the socket (`_gapOut`, the one list of asks on their way): its cards are in no list here yet, so an edit, a line or a new id would pass them by, and each is said once (主开发 r18268: a load's
  // lines come right behind the attach, when older pages are asked for). `rest`: so long the page lies before it is drawn (_reattachCatchUp), and is told till then
  async _fetchMessages(offset, limit, { byItself, quietRefusal = false, rest = 0 } = {}) {
    const said = [], met = (id, fields, to = null) => { said.push([id, fields, to]); }, out = this._gapOut || (this._gapOut = new Set());
    out.add(met);
    try {
      const page = await this._fetchMessagePage(offset, limit, { byItself, quietRefusal });
      if (rest) await new Promise((r) => setTimeout(r, rest));
      for (const [id, fields, to] of said) { const m = page.messages.find((x) => x.id === id) || (fields && fields.cardReading === false ? page.messages.find((x) => x.toolCallId === fields.toolCallId) : null); if (!m) continue; if (to) m.id = to; else if (!fields.movedOn && !fields.farResult) Object.assign(m, fields); }   // (those two are of a card the list has not)
      // row B-f955: letters that came for a card of this stretch while it was on its way were dropped (it stood in no list here), and the hub takes them for given: asked for once, behind the drawing
      if (!this._readOnly && page.messages.some((m) => m.status === 'streaming')) setTimeout(() => this._askLetters(), 0);
      return page;
    } finally { out.delete(met); }
  }

  async _fetchMessagePage(offset, limit, { withStatus = false, applyTotal = true, end = false, signal = null, quietRefusal = false, otherList = false, byItself = asksByItself(this.winInfo, this.app) } = {}) {   // `otherList`: asked for a list this window is not drawn from yet (src/lib/chat-picture.js)
    const { backend, backendSessionId, cwd, host } = this._getSessionIds();
    if (!backendSessionId) return { messages: [], at: offset, total: 0 };
    const query = new URLSearchParams({
      backend: backend || 'claude',
      backendSessionId,
      cwd: cwd || '',
      offset: String(offset),
      limit: String(limit),
    });
    if (host) { query.set('host', host); if (this.sessionId) query.set('webuiId', this.sessionId); } // remote transcript: refresh local cache server-side (…of the conversation this window is of: a fork shares its parent's id, and each has a list and a mark of its own)
    if (this._ofAgent) query.set('by', 'agent');   // B-1309 step A: whose page this window was drawn from (_ofAgent)
    const floor0 = this._historyFloor || null, redraws0 = this._gapRedraws || 0;
    if (!host && (!this._readOnly || floor0)) { query.set('webuiId', this.sessionId); query.set('historyFloor', HISTORY_FLOOR); }   // …and of a live window here (主开发 r16897 (2a1)): a fork that still shows its parent's id is answered from its own list, never from the first one of that id. Beside it the word that this page reads where that list begins; a list a View History was handed has no floor, and its asks say neither
    if (withStatus) query.set('withStatus', '1');
    const totalAsked = this._total;
    const gen = this._windowGen, askedWith = this._residentMark || null;   // E8 (b) (主开发 r12649): the mark this page goes out with — a refusal acts only while the view still holds it
    if (end) query.set('end', '1');   // B-1309 step A3: what is newer than all this window has — the machine's agent answers it, whatever copy the window was drawn from
    if (askedWith) { query.set('rs', askedWith); query.set('sid', String(this._residentSid || this.sessionId || '')); }   // E8 (b) (主开发 r12487 (b)): a view's pages are read from the list it drew — only a view the hub handed a mark sends one
    const inList = host || askedWith ? null : otherList ? (typeof otherList === 'string' ? otherList : null) : this._inList || null;   // 主开发 r19488: the list this place is counted in; the hub may hold another one by now, and says so
    if (inList) query.set('in', inList);
    const res = await fetch(`/api/session-messages?${query.toString()}`, askInit({ byItself, ...(signal ? { signal } : {}) }));
    // An HTTP failure (500 on an unreadable transcript, a remote fetch that
    // blew up, a proxy error page) used to fall straight into res.json(): when
    // the body happened to parse, `messages` was absent → [] → the caller read
    // it as "no more history" and pagination silently died. Throw instead so
    // the scroll paths can surface a retry row (静默失败零容忍).
    if (res.status === 409 && (await res.json().catch(() => null))?.code === HISTORY_FLOOR) throw floorRefusal(null);   // the hub's list begins later than this ask, and the ask did not say that it reads about that
    if (res.status === 503 && (await res.json().catch(() => null))?.code === 'storage_drive_away') throw Object.assign(new Error(driveAwayWords()), { code: 'storage_drive_away', away: true });   // row B-e5ba: the drive's word, in the page's language
    const no = res.ok ? null : await res.json().catch(() => null);   // a store that says why it cannot open this conversation (OpenCode 2): its sentence, and no second try
    if (no && no.i18n && no.i18n.key) throw Object.assign(new Error(t(no.i18n.key, i18nParams(no.i18n))), { code: no.code || null });
    if (!res.ok) throw Object.assign(new Error(t('Server error {code}', { code: res.status })), { away: res.status > 501 });   // `away`: no hub was there to answer (src/lib/chat-picture.js asks once more)
    const data = await res.json();
    // row B-422c: a history the transcript reader refused (its kept copy, or nothing) is a FAILED fetch — the view that stands is never
    // replaced by a short one; the person is told «try again» (a toast, at most one each few seconds; the 2 s poll stays quiet)
    if (data && data.notLoaded) {
      const info = { storageHung: !!data.storageHung, readerGone: !!data.readerGone, readerCause: data.readerCause || null, readerDetail: data.readerDetail || null, notKnownYet: data.notKnownYet || false, retryAt: data.retryAt || null, retryIn: data.retryIn ?? null };
      if (!quietRefusal || readerKindOf(info) === 'not-looked') this._sayReaderRestarting(info);
      throw Object.assign(new Error(this._readerAskWords(info)), { code: data.notLoaded, away: readerKindOf(info) !== 'not-looked' });
    }
    // E8 (b) (主开发 r12487 (b)): the hub cannot have the list this view drew any more (it was restarted, the file is another one, or grew past
    // the bound): no page of another list is drawn here, the view is drawn again (the re-anchor), said once
    if (data && data.refused === 'resident-moved' && inList && !otherList) throw (inList === this._inList ? this._listChanged({ epoch: 'in', at: inList }) : Object.assign(new Error(t('Couldn\'t load that part of the conversation')), { code: 'resident-moved' }));   // another list answers for this conversation now (its program ended, another page loaded it): drawn anew at its place
    if (data && data.refused === 'resident-moved') { this._residentMoved(askedWith); throw Object.assign(new Error(t('This window lost its place in the history, so it is drawn again from the newest messages.')), { code: 'resident-moved' }); }
    this._cutAtFork(backendSessionId, data, offset, totalAsked);
    const known = !otherList && !!data?.historyFloor && this._floorRaise(data.historyFloor, redraws0);
    if (data && data.refused === HISTORY_FLOOR) throw floorRefusal(data, known);   // by its name, never an empty page: that is «No earlier messages»
    if (floor0 && !otherList && !data?.historyFloor && floor0 === this._historyFloor) throw this._listChanged(floor0);   // it left under a floor, and this answer knows of none: another list's
    if (askedWith && data && askedWith === this._residentMark) this._residentAnswered();
    // B-437e: a card counted while this page was on its way is past the total it was cut at: that total never takes it back (the window would pass for the end)
    if (applyTotal && gen === this._windowGen && typeof data.total === 'number') this._total = this._total > totalAsked ? Math.max(this._total, data.total) : data.total; // of the list its places were counted in (B-1309 step A: one drawn anew meanwhile has its own) (a tail fetch applies its own once its slab is the view — r4)
    return { ...data, messages: data.messages || [], at: Number.isInteger(data.first) ? data.first : offset };   // `first`: the hub says it where its list begins later than position 0 (src/transcript-service.js floorSaid)
  }

  /** A FORK FROM ONE MESSAGE SHOWS NOTHING BEHIND THAT MESSAGE. Until its first word gave it an id of its own, its older pages and its strip are read out of the conversation it was forked from, which goes on: with that one's length the window led down again into messages that the fork does not have. `_forkPoint` = { of: that conversation,
   *  total: how many of its messages the fork has, line: the last line of its file that they come from (-1: not known), ts: the last one's time }, by the page that it was opened with (session-lifecycle.js). A page of that conversation ends there, and so does the strip; once the fork has its own id, nothing of this holds */
  _cutAtFork(of, data, offset = 0, totalNow = 0) {
    const point = this._forkPoint; if (!point || point.of !== of || !data) return;
    if (Array.isArray(data.messages)) data.messages = data.messages.slice(0, Math.max(0, point.total - (Number.isInteger(data.first) ? data.first : Number(offset) || 0)));
    if (typeof data.total === 'number') data.total = Math.max(point.total, totalNow);   // (never less than the window has: a word that was typed here is counted already)
    if (Array.isArray(data.turns)) data.turns = data.turns.filter((x) => !(Number(x.startIdx) >= point.total));
    if (Array.isArray(data.fullTurns) && point.line >= 0) { data.fullTurns = data.fullTurns.filter((x) => !(Number(x.line) > point.line)); if (point.ts) data.lastTs = Math.min(Number(data.lastTs) || Infinity, point.ts); }   // (the strip of a long one, by the lines of its file)
  }

  /** …and what a search finds is asked by the line of that file that it stands on (none: a card of the fork's own) */
  _behindFork(of, line) { const point = this._forkPoint; return !!point && point.of === of && point.line >= 0 && Number.isFinite(line) && line > point.line; }

  // ── History-load transition + failure surface ──
  // Pagination and gap-seek slabs used to be completely silent: a slow fetch
  // (a remote session's page can wait on a 15s server-side transcript refresh)
  // looked like a dead scroll, and a FAILED one looked like "the conversation
  // begins here". The pill lives on the .chat-view container, NOT in the
  // message list — an in-flow row would be picked up by _withViewportAnchor /
  // _trimTop / the ':scope > .chat-msg' insert reference and would shift the
  // very scroll position those paths exist to preserve.
  _showHistoryStatus(text, { spinner = false, retry = null, retryLabel = null, kind = 'info', autoHideMs = 0, final = false, about = null, code = null } = {}) {   // `about`: whose row it is, for _noHole and _edgeWhole, which take it down · E7 step two (主开发 r9479 (3)): `retryLabel` — a row's press that is not a Retry (Open again)
    if (this._disposed || !this._container) return;
    // E7 step two's follow (主开发 r9822 (d)) + r10016 MUST B: a row that STOPS the road for good (a cause final for this file, a file
    // that moved) is never ended by a PASSING status while the road stays stopped — standing, or waiting under a passing error: info and
    // loading are not shown over it; a passing ERROR (one that hides itself) is shown and the row comes back when it hides; only a lasting
    // error, its own press or a jump (_resetGapAfterJump, a landing teleport) ends it
    const standing = !!this._historyFinalRow && (this._historyFinalWaits || !!(this._historyStatus && this._historyStatus.isConnected));
    if (standing && !final && kind !== 'error') return;
    const passing = standing && !final && kind === 'error' && autoHideMs > 0;
    if (final) this._historyFinalRow = { text, opts: { spinner, retry, retryLabel, kind, autoHideMs, final, code } };
    else if (!passing) this._historyFinalRow = null;
    this._historyFinalWaits = passing;
    this._historyFinal = !!final;
    this._historyStatusAbout = about;
    let el = this._historyStatus;
    if (!el || !el.isConnected) {
      el = document.createElement('div');
      // positioned by chat.css (.chat-history-status) — NOT inline: while the
      // floating run bar is up the pill has to drop below it, and an inline
      // top would beat the stylesheet rule that does it (2026-09-06 review)
      el.className = 'chat-history-status';
      this._container.appendChild(el);
      this._historyStatus = el;
    }
    clearTimeout(this._historyStatusTimer);
    el.dataset.kind = kind;
    el.innerHTML = '';
    const pill = document.createElement('div');
    pill.className = 'chat-system';
    pill.style.cssText = 'display:flex;align-items:center;gap:6px;';
    if (spinner) {
      const sp = document.createElement('span');
      sp.className = 'chat-spinner';
      sp.setAttribute('aria-hidden', 'true');
      pill.appendChild(sp);
    }
    pill.appendChild(document.createTextNode(text));
    if (retry) {
      const link = document.createElement('span');
      link.textContent = retryLabel || t('Retry');
      link.style.cssText = 'cursor:pointer;text-decoration:underline;white-space:nowrap;flex:none;';   // 主开发 r8097 (L2): the word stays whole (zh «重试» broke in two at 390)
      link.onclick = () => { if (!final && this._historyFinalRow) this._passHistoryStatus(); else this._hideHistoryStatus(); retry(); };   // r10016 MUST B: a passing row's press keeps the final row
      // r9822 (a): the press is reached WITHOUT A MOUSE — a tab stop, the button's role, Enter and Space (the one way on from its row)
      link.tabIndex = 0; link.setAttribute('role', 'button');
      link.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); link.onclick(); } };
      pill.appendChild(link);
    }
    // the cause is that machine's old agent: the way to its update, beside the words (主开发 r16778 (5)); under them where the row is narrow
    if (isAgentOld(code)) { pill.style.flexWrap = 'wrap'; pill.appendChild(agentUpdateDoor(this._getSessionIds().host || null, { cls: 'chat-history-trynow agent-update-door', app: this.app })); }
    el.appendChild(pill);
    this._seatHistoryStatus();   // E1 (r7885 / r7942): below a «not loaded» line standing at the list's top, never over its words
    this._container.classList.toggle('chat-history-row-on', !!retry);   // 主开发 r8035: while a RETRY row shows, the position pill behind it is not drawn
    if (autoHideMs) this._historyStatusTimer = setTimeout(() => (this._historyFinalWaits ? this._passHistoryStatus() : this._hideHistoryStatus()), autoHideMs);   // r10016 MUST B: the final row comes back
  }

  /** 主开发 r10016 MUST B: a passing status leaves — the final row it covered comes back (its words and its press) */
  _passHistoryStatus() { const back = this._historyFinalRow; this._hideHistoryStatus(); if (back) this._showHistoryStatus(back.text, back.opts); }

  /** a page of the window's edge came whole: the row that this edge had put up (a page that failed, or came short) is true no more; no `edge` = the window was replaced, and neither edge is there any more */
  _edgeWhole(edge = null) { const of = this._historyStatusAbout; if (edge ? of === edge : of === 'above' || of === 'below') this._hideHistoryStatus(); }

  _hideHistoryStatus() {
    this._historyFinal = false; this._historyFinalWaits = false; this._historyFinalRow = null; this._historyStatusAbout = null;
    clearTimeout(this._historyStatusTimer);
    this._historyStatusTimer = null;
    if (this._historyStatus) { this._historyStatus.remove(); this._historyStatus = null; }
    try { this._seatRo?.disconnect(); } catch { } this._seatRo = null;
    this._container?.classList.remove('chat-history-row-on');   // r8035: the row left — the position pill comes back
  }

  /** E1 (主开发 r7885 / r7942, seen in the scene's pictures at 4283a057b): a history that did not load says so in its LINE, a row at
   *  the list's top edge — where this pill floats. While that line stands there the pill is seated just BELOW it (its own place
   *  is the stylesheet's otherwise: a class and the measured top as a custom property, never an inline top); a width change that
   *  wraps the line seats it again */
  _seatHistoryStatus() {
    const el = this._historyStatus, nl = this._historyNotLoadedEl, list = this._messageList;
    if (!el || !el.isConnected) return;
    let below = 0;
    if (nl && nl.isConnected && list && this._container) {
      const cr = this._container.getBoundingClientRect(), lr = list.getBoundingClientRect(), r = nl.getBoundingClientRect();
      if (r.height > 0 && r.bottom > lr.top && r.top < lr.top + 48) below = Math.round(r.bottom - cr.top) + 6;   // the line at the list's top edge
      if (!this._seatRo && typeof ResizeObserver === 'function') { try { this._seatRo = new ResizeObserver(() => this._seatHistoryStatus()); this._seatRo.observe(nl); } catch { } }
    }
    el.classList.toggle('chat-history-status-below', below > 0);
    if (below) el.style.setProperty('--chat-status-below', `${below}px`); else el.style.removeProperty('--chat-status-below');
  }

  // Deferred spinner: a local page loads in single-digit ms, and flashing a
  // pill on every scroll-up tick would be its own noise. Returns the ender —
  // it only clears a LOADING pill, never an error the fetch just raised.
  // 主开发 r11889 F1: A LOAD's END TAKES DOWN THE ROW ONLY WHERE NO OTHER LOAD IS STILL OUT — the loads out on this view are counted
  // (each ender counts once); two presses in quick succession keep the newer one's row through the older one's end
  // Why the window is drawn anew (`about: 'redrawn'`) is read first: a load's word waits till that sentence has gone by itself (主开发 r17538 (1))
  _beginHistoryLoad(text) {
    this._historyLoadsOut = (this._historyLoadsOut || 0) + 1;
    let open = true, timer = 0;
    const say = () => { if (this._historyStatusAbout === 'redrawn') timer = setTimeout(say, 350); else this._showHistoryStatus(text, { spinner: true, kind: 'loading' }); };
    timer = setTimeout(say, 350);
    return () => {
      if (!open) return;
      open = false;
      clearTimeout(timer);
      this._historyLoadsOut = Math.max(0, (this._historyLoadsOut || 0) - 1);
      if (this._historyLoadsOut === 0 && this._historyStatus?.dataset.kind === 'loading') this._hideHistoryStatus();
    };
  }

  // Extend the window upward (scroll up)
  /** Desktop-hidden windows must make NO paging/pin decisions (inc-mtd1d0ft
   *  "每次从工作桌面切换到个人桌面就会卡死一段时间": on a switch, every shown
   *  window's content-visibility state re-measures — geometry transits
   *  through sh≈ch, and the paging machinery of 4-6 chat windows went wild
   *  simultaneously: fill-loops, extendTop storms, pin restores — 30-60s
   *  compositor stalls in the field capture). While suspended everything
   *  no-ops; on resume the structural settle window arms (collapsedGeomSkip
   *  covers the re-measure) and a pinned view returns to the tail in ONE hop.
   *
   *  RESUME SETTLE (inc-mtq5bpjt-0o0n, "切换桌面后新桌面的窗口内容跳到历史消息了"):
   *  suspending covered the HIDDEN state, but the resume TRANSITION itself was
   *  unguarded — clearing content-visibility re-measures the subtree, scrollTop
   *  momentarily reads 0 while still pinned, and the gap sentinel's
   *  IntersectionObserver (rootMargin 300px) fired a page-up with zero user
   *  intent. `_resumeSettleUntil` makes every AUTOMATIC paging trigger a no-op
   *  for ~1.2s (the capture's bounce ran +366…+602ms) and the pinned re-tail is
   *  re-asserted once when it expires — the window carries that timer's slack,
   *  and the re-tail asserts off `_pinnedAtSuspend` (the pin as it was when the
   *  window was HIDDEN), so an input-less unpin in between cannot strand the
   *  window in history. A POSITIONING act clears settle AND snapshot.
   *
   *  ROUND 2 — the settle was a one-shot CLIFF and the re-tail was BLIND to
   *  readers who navigate without touching the message list. Now: the re-tail
   *  is a bounded SERIES (RESUME_RETAIL_AT_MS) that bails the moment the
   *  reader positioned the view themselves after the resume
   *  (`_navigatedSince` — wheel/touch/nav key/scrollbar drag, minimap, search
   *  reveal, run-bar landing, any jump), and for RESUME_DISPLACEMENT_MS the
   *  UNPIN itself needs positive evidence (`_resumeDisplacement`).
   *
   *  ROUND 3 — a CLICK IS NOT A POSITIONING ACT. Every message-list listener
   *  ran the full _endResumeSettle(), so a plain left-click/tap during the
   *  settle disarmed the whole repair (window + snapshot + series) and the
   *  resume's own input-less displacement then stranded the window exactly as
   *  in the incident (reproduced with trusted CDP input). The effects are now
   *  split: _noteUserInput (click, non-navigation key) stamps input and ends
   *  the WINDOW; _notePositioning (wheel, touchmove, navigation keys, the
   *  scroll that follows a pointerdown = a scrollbar drag) and _noteUserNav
   *  are the only acts that drop the snapshot and the series. */
  setSuspended(on) { this.setHidden('desktop', on); }

  /** ONE hider says whether it is holding this view off-screen. The view is
   *  suspended while ANY reason holds and resumes (settle window + pinned
   *  re-tail, below) only when the LAST one clears — so a window that is both
   *  on a hidden desktop and a hidden mobile tab does not resume when just one
   *  of them lets go (inc-mu6bfv1t-4drq: mobile / tab / minimized are
   *  display:none, which also zeroes scrollTop, and none of them suspended). */
  setHidden(reason, on) {
    const r = String(reason || 'desktop');
    const set = this._hiddenReasons || (this._hiddenReasons = new Set());
    if (on) set.add(r); else set.delete(r);
    const was = this._offShow; this._offShow = set.size > 0 && !(set.size === 1 && set.has('said'));   // with the talk in the place of its list (src/lib/chat-said.js) the list rests, and the window is before the person all the same
    this._applySuspend(set.size > 0); if (was && !this._offShow) { if (this._suspended) this._sayTicking?.(); this._askOwedChips(); this._talk?.shown?.(); if (this.app?._reconnectQueue?.take(this)) this._runQueuedReattach('unhide'); }   // (also where the list goes on resting behind the talk)
    this._sayShown(!this._offShow);   // C2 (stage C): a hub that reads it learns the window stopped / started being shown
  }

  _applySuspend(on) {
    if (this._suspended === !!on) return;
    if (on) this._placeHides?.();   // the last word of where the reader stands, while it still has boxes
    this._suspended = !!on;
    if (on) this._pictureHides?.();   // …and the answer that waited is let in (src/lib/chat-picture.js)
    if (on) this._updateRunBar(0); // hidden window: no run bar (recomputed on resume)
    if (!on) {
      this._lastStructuralAt = Date.now();
      this._scheduleRunBar();
      this._tickCollab(); // the ages went stale while hidden — repaint on the first frame back
      this._scheduleAxSync('resume'); // the band is re-derived once the geometry is real again (a suspended view skips the pass)
      this._askOwedChips(); // B-360d: the chip reads owed while it was hidden are asked now, one per name
      this._showAsks();   // STAGE B: its one ask (r8028: any cause owed)
      // The settle carries the re-tail timer's slack (see reTail below): the
      // scroll handler must not be free to decide in the gap BETWEEN the
      // window expiring and the re-tail running.
      this._resumeAt = Date.now();
      this._resumeSettleUntil = this._resumeAt + RESUME_SETTLE_MS + RESUME_RETAIL_SLACK_MS;
      this._sayTicking?.();   // …and what is left of a wait
      if (this._owedPlace || this._endAsked) this._placeAtShow?.();   // a reader's place these cards do not hold, or the end pressed for before the hide: this window goes to its end, by the road below
      // A pinned view returns to the LIVE tail — not just the DOM bottom
      // (inc-mtfi6034, mobile: touch paging near the top had trimmed the
      // window's tail, so windowEnd < total and a plain scroll landed on an
      // old position after every desktop switch). Behind-the-tail windows
      // take the full jumpToBottom (refetches the tail slab).
      // The re-tail asserts off the SNAPSHOT taken when the window was hidden
      // (`_pinnedAtSuspend`), not off the live flag: a window that was pinned
      // when it went away returns to the tail even if some transitional,
      // input-LESS displacement unpinned it on the way back (the live flag is
      // the very thing the resume corrupts). A POSITIONING act drops the
      // snapshot (_endResumeSettle) — a reader is never yanked to the bottom;
      // a bare click does not, because it moved nothing (round-3 MAJOR).
      // …and it NEVER fires once the reader positioned the view themselves
      // after this resume. Only the four message-list listeners called
      // _endResumeSettle(), so a minimap drag / search reveal / run-bar
      // landing / jumpToIndex during the settle was silently yanked back to
      // the live tail when the timer fired (round-2 verifier's MAJOR,
      // measured: jump at +400ms → back at the tail, pinned, at +2600ms).
      const resumeAt = this._resumeAt;
      const reTail = () => { try {
        if (this._disposed || this._suspended) return;
        if (this._positionedSince(resumeAt)) return;   // the reader went somewhere on purpose (or a jump of theirs landed — r6)
        if (!this._pinned && !this._pinnedAtSuspend) return;
        if (this._teleported || this._windowEnd < this._total) this.jumpToBottom({ user: false, stale: () => this._positionedSince(resumeAt) }); // re-pins itself — and drops its page if the reader (or a landing) went somewhere while it was out (r4)
        else {
          this._setPinned(true, 'resumeRetail');          // re-assert: we ARE the live tail
          this._scrollToBottom();
        }
      } catch { } };
      if (this._pinned || this._pinnedAtSuspend) {
        requestAnimationFrame(reTail);           // look right immediately…
        // …and again on a BOUNDED SERIES while the subtree keeps re-measuring:
        // one shot at the settle's edge left every later displacement
        // (measured: +1400ms) free to strand the window. The pin SNAPSHOT
        // outlives the last rung so the unpin gate above still has its
        // evidence for the rest of the horizon.
        this._clearResumeRetail();
        this._resumeRetailTimers = RESUME_RETAIL_AT_MS.map((ms) => setTimeout(reTail, ms));
        this._resumeRetailTimers.push(setTimeout(() => { this._pinnedAtSuspend = false; }, RESUME_DISPLACEMENT_MS));
      } else { this._pinnedAtSuspend = false; this._scheduleScrollBtnSync(); }   // …and ↓ for what came below meanwhile
      // …↓ ASKED AGAIN with the two rungs above, as the cards below get their heights and nobody tells of it. On a clock of its own: an act of the person's ends the others
      for (const ms of RESUME_RETAIL_AT_MS) setTimeout(() => { if (!this._disposed && !this._suspended) this._scheduleScrollBtnSync(); }, ms);
    } else {
      // The LAST honest reading of the pin: while the window is hidden and
      // through the resume re-measure its geometry lies, so snapshot here.
      this._pinnedAtSuspend = this._pinned;
      this._clearResumeRetail();
      this._resumeSettleUntil = 0;
      this._resumeAt = 0;
    }
    if (!on && (this._owedPlace || this._placeUnsaid)) requestAnimationFrame(() => this._settlePlace?.());   // drawn anew while it was hidden: the reader's place, before the first picture
    // A window un-hidden while it waits for its reconnect slot attaches NOW
    // and its slot is cancelled (perf ⑤b): no displayed window ever shows
    // stale content longer than it would without the queue.
    if (!on && this.app?._reconnectQueue?.take(this)) this._runQueuedReattach('unhide');
  }

  _clearResumeRetail() {
    for (const tm of this._resumeRetailTimers || []) clearTimeout(tm);
    this._resumeRetailTimers = [];
  }

  /** A POSITIONING act ends the resume settle AND drops the pin snapshot: the
   *  settle exists to suppress INPUT-LESS displacement, never to fight a
   *  reader who moved the view on purpose right after a desktop switch. */
  _endResumeSettle() { this._resumeSettleUntil = 0; this._pinnedAtSuspend = false; this._clearResumeRetail(); }

  /** A READER TOUCHED THE VIEW, but touching is not moving it (round-3
   *  verifier's MAJOR, reproduced with trusted CDP input): a plain click or
   *  tap in the message list during the 1.24s settle used to run the full
   *  _endResumeSettle(), which dropped `_pinnedAtSuspend` and the re-tail
   *  series — so the resume's OWN input-less displacement, arriving a beat
   *  later behind the click, reproduced the incident. A click states WHERE the
   *  reader is, not that the view moved, so it only stamps input (the paging
   *  gates' `no-input` evidence, which a scrollbar-drag reader needs) and ends
   *  the settle WINDOW; the repair machinery survives it untouched. */
  _noteUserInput() {
    this._lastUserScrollAt = Date.now();
    this._resumeSettleUntil = 0;   // the WINDOW only — snapshot and re-tail series stay
  }

  /** THE READER MOVED THE VIEW — wheel, touchmove, a navigation key, a press on
   *  the scrollbar's track, a scroll while the bar is held (a drag, which has no
   *  event of its own), a focus the browser scrolled to (_focusScroll).
   *  This is the act that owns the position from here on, so it
   *  ends the settle, drops the pin snapshot and cancels the re-tail series.
   *  The off-list surfaces (minimap, search reveal, run bar, jumps) stamp
   *  through _noteUserNav instead — same grade, different bookkeeping. */
  _notePositioning(via) {
    const now = Date.now();
    this._lastUserScrollAt = now;
    this._lastPositionAt = now;
    // Traced only when it CANCELS something. The ring is coarse ON PURPOSE
    // (the scroll tracer ignores moves under 400px) and the incident recorder
    // keeps its last 200 entries — a per-wheel-event trace would evict exactly
    // the history that diagnosed this incident.
    if (via && (this._resumeSettleUntil || this._pinnedAtSuspend)) this._trace?.('userPos', { via });
    this._cancelForcedScroll(via);   // our own 10-frame scroll chain loses to the reader (B-9702)
    this._endResumeSettle();
    this._chooseAim(); // B-ef04 cure 2: the person's own positioning is a choice of where to point — re-aim when it ends
    if (via !== 'wheel') this._clearWheelCarry?.(via);   // moved by hand, key or scrollbar: a notch still kept for a page on its way is stale (E8 unit 8)
  }

  /** WHICH WAY the person's last act on the list goes (a notch, a finger, a paging key, the scrollbar drawn): `by` < 0 is up, to what is older; 0 = not known,
   *  and then the place alone is asked (_wentUp), past the 50 px. `_handUp`, `_handDown` = how far they went themselves, where the act says it (a wheel in px, a
   *  finger): each less what went the other way since, neither more than the 4 px that are asked. So what the list moves by itself behind a finger that rolled 1 px
   *  as it lifted is not theirs, a finger that trembles on its way goes on, and slow steps add up, however long between them. Begun anew with an act after a stop at the very
   *  end, and where the view's own follow writes the end; an act whose way is not known (0) went nowhere */
  _handGoes(by, px = Infinity) {
    const now = Date.now(), up = by < 0, most = (was, more) => Math.min(LEAVES_END_PX, Math.max(0, (was || 0) + more));
    if (this._endIsHere && now - this._handWayAt > HAND_GOES_MS) this._handUp = this._handDown = 0;
    if (by) { this._handUp = most(this._handUp, up ? px : -px); this._handDown = most(this._handDown, up ? -px : px); }
    this._handWay = Math.sign(by); this._handWayAt = now;
  }

  /** WHERE THE VIEW TURNED LAST (`_stoodAt`, by what is drawn from the same card on), for which way a person went is told by the place they went from. Pinned:
   *  the furthest down it stood since, its end or as near to it as the pin was taken. No longer pinned: where they turned to come
   *  down, or where something other than the person put them. A place past the end (a page pulled over its edge) is the end itself. Noted as the pin is set or goes
   *  off (_setPinned), as a scroll is told (_handAtEnd), by the view's own follow. `_endIsHere` = they stood at the very end then */
  _noteStood(st, room) { this._endIsHere = room < AT_END_PX; this._stoodAt = { at: st + Math.min(0, room), from: this._windowStart }; }

  /** Did that act, a moment ago, take the list up from there? null = not to be told from here: where it stood is not known */
  _wentUp(st) {
    if (!(this._handWay <= 0) || Date.now() - this._handWayAt > HAND_GOES_MS || (this._handWay < 0 && this._handUp < LEAVES_END_PX)) return false;
    const end = this._stoodAt;
    return !end || end.from !== this._windowStart ? null : end.at - (st ?? this._messageList.scrollTop) >= LEAVES_END_PX;
  }

  /** WHO LEAVES THE END HAS LEFT IT, HOWEVER LITTLE (主开发 r17803). The 50 px of the live tail are there for what is no person's: a fraction of a pixel, a
   *  card whose height comes later, a list a few px taller than its box. They took a person's small pull (a finger, a trackpad, one arrow key: 30 or 40 px) for
   *  the end too, the pin stayed, and the next piece of a reply took the reader back down; pulled slowly while a reply runs, the list never got away. So the
   *  pin goes by the ACT: the last one went up, and the list stands above where it last stood (_wentUp). A list that only grew stands where it stood, an act
   *  that moved nothing has left nothing (cards that got shorter under it moved the end, and the list stands at it still: that is where it stands now), and
   *  who pressed for the end since (a send, the ↓) wants it. True = the pin is off now. `st`, `room` = a scroll as it was told; else the list is read */
  _letsGo(st, room) {
    if (!this._pinned || !(this._handWay < 0) || this._wentUp(st) !== true || (this._lastTailPressAt || 0) > this._handWayAt) return false;
    if (this._teleported || this._windowEnd < this._total) return false;
    if (st === undefined) { const list = this._messageList; st = list.scrollTop; room = list.scrollHeight - st - list.clientHeight; }
    if (room < LEAVES_END_PX) { if (room < AT_END_PX) this._noteStood(st, room); return false; }
    this._setPinned(false, 'pulledUp', { st: Math.round(st), room: Math.round(room) });
    this._leftEnd = room < 50;
    return true;
  }

  /** A scroll as it is told, by the hand. Within the 50 px a person who left the end (`_leftEnd`) stays where they are until they come BACK: down by an act of
   *  theirs, by as much and as late as an act up is one (a finger that rolls 3 px back as it lifts has not), or to the very end by any road. Further off than
   *  that the live tail's own rule holds again */
  _handAtEnd(st, room) {
    const atBottom = room < 50, end = this._stoodAt?.from === this._windowStart ? this._stoodAt : null;
    this._endIsHere = room < AT_END_PX;
    if (!atBottom) this._leftEnd = false;
    else if (room < AT_END_PX) { this._noteStood(st, room); this._leftEnd = false; return; }
    if (this._pinned) {
      if (end && st > end.at) this._noteStood(st, room);   // further down, by a hand or with what came above: who goes up now goes up from here
      else if (atBottom) this._letsGo(st, room);
      return;
    }
    const down = this._handDown > 0 && Date.now() - this._handWayAt <= HAND_GOES_MS;   // (on their way down, a px back now and then or not)
    if (atBottom && this._handWay < 0 && this._wentUp(st) === true) this._leftEnd = true;   // up again, over a card that came below them and closed: what it added and took away is no way back
    if (this._leftEnd && end && down && this._handDown >= LEAVES_END_PX && st - end.at >= LEAVES_END_PX) this._leftEnd = false;
    else if (!end || !down || st < end.at) this._noteStood(st, room);   // (further down by no act of theirs, a card above that grew: they stand there now)
  }

  /** B-ef04 cure 2: arm the re-aim — 160 ms after the person's LAST positioning act (or at the scroll's end, or at a press —
   *  whichever comes first), the aim is the row then under the pointer (_reaim) */
  _chooseAim() {
    clearTimeout(this._reaimT);
    this._reaimT = setTimeout(() => { this._reaimT = 0; this._reaim(); }, 160);
  }

  /** Did this press land on the list's own SCROLLBAR GUTTER? That is the whole
   *  signature of a scrollbar drag — the position of the press, not the timing
   *  of what follows (round-4 verifier's MAJORs; see POINTER_DRAG_PX above).
   *  The gutter is the strip of the border box the CONTENT box does not reach:
   *  `offsetWidth - clientWidth` minus the borders, on the right in LTR and on
   *  the LEFT in RTL; a horizontal scrollbar is the same story along the
   *  bottom. Coordinates are converted viewport→LAYOUT px first: the UI-scale
   *  body `zoom` scales getBoundingClientRect and clientX but NOT clientWidth,
   *  and mixing those two spaces is exactly the 2.369.5 VNC-pointer bug. The
   *  semantic minimap hides the native scrollbar (`scrollbar-width: none`), so
   *  there the gutter is 0 wide and nothing can land in it — correct: with the
   *  minimap on the reader drags the minimap, which is _noteUserNav('minimap').
   *  DOM-free by construction (it reads injected geometry), so it is unit
   *  tested in plain node. */
  _pointerOnScrollbar(e) {
    const list = this._messageList;
    if (!list || !e || typeof e.clientX !== 'number') return false;
    const r = list.getBoundingClientRect?.();
    if (!r || !r.width || !r.height) return false;
    // viewport px → layout px (body zoom / uiScale)
    const scale = list.offsetWidth ? (r.width / list.offsetWidth) : 1;
    const x = (e.clientX - r.left) / (scale || 1);
    const y = (e.clientY - r.top) / (scale || 1);
    let bl = 0, br = 0, bt = 0, bb = 0, rtl = false;
    try {
      const cs = getComputedStyle(list);
      rtl = cs.direction === 'rtl';
      bl = parseFloat(cs.borderLeftWidth) || 0; br = parseFloat(cs.borderRightWidth) || 0;
      bt = parseFloat(cs.borderTopWidth) || 0; bb = parseFloat(cs.borderBottomWidth) || 0;
    } catch { /* node/unit context: no borders to account for */ }
    const vGutter = list.offsetWidth - list.clientWidth - bl - br;
    const hGutter = list.offsetHeight - list.clientHeight - bt - bb;
    if (vGutter > 0 && (rtl
      ? (x >= bl && x < bl + vGutter)
      : (x >= bl + list.clientWidth && x <= list.offsetWidth - br))) return true;
    if (hGutter > 0 && y >= bt + list.clientHeight && y <= list.offsetHeight - bb) return true;
    return false;
  }

  /** Does this press on the bar page the list by itself: did it land on the TRACK, off the thumb? The thumb is as long a part of the box as the box is of
   *  the cards, and stands as far down as the list does. (A bar with step buttons has a shorter track; its thumb is reckoned some px off, and what is near it
   *  covers that.) One on the thumb moves nothing until it is dragged, and one near its edge is not told from it: both are left to `_pointerDragScroll`, while
   *  they are held. The bar along the bottom moves nothing up or down. DOM-free as `_pointerOnScrollbar` is */
  _pressPages(e) {
    const list = this._messageList, r = list?.getBoundingClientRect?.(), room = list ? list.scrollHeight - list.clientHeight : 0;
    if (e.button || !(room > 0) || !r || !(r.height > 0)) return false;
    const h = list.clientHeight, y = (e.clientY - r.top) * (list.offsetHeight / r.height) - (list.clientTop || 0);   // viewport px → layout px, inside the border
    const thumb = Math.max(BAR_THUMB_MIN_PX, h * h / list.scrollHeight), top = (list.scrollTop / room) * (h - thumb);
    return y >= 0 && y <= h && (y < top - BAR_THUMB_NEAR_PX || y > top + thumb + BAR_THUMB_NEAR_PX);
  }

  /** Is THIS scroll event a scrollbar drag? Only while a press that landed in
   *  the gutter is still held — and only once it has actually displaced the
   *  view (a press on the thumb that moved nothing positioned nothing; one on
   *  the track is an act of its own, _pressPages). The flag is cleared on
   *  pointerup/pointercancel, so a press-and-hold followed
   *  by a move minutes later is still the reader dragging, and a click in the
   *  content area is never a drag however close a displacement lands. */
  _pointerDragScroll(scrollTop) {
    if (!this._pointerDownOnScrollbar) return false;
    return Math.abs(scrollTop - (this._pointerDownScrollTop || 0)) > POINTER_DRAG_PX;
  }

  /** A FOCUS THAT LANDED OUT OF SIGHT MOVED THE LIST (Tab, Shift+Tab, a reading program's step to a button): the browser brings what took the focus (`el`) into
   *  view and then tells the focus, in one task (Chrome's order: the scroll first, `focusin` after it, the `scroll` event with the next frame). So it is read
   *  here by two facts: `el` is in the list's sight now, and was not where the last scroll was told (`_geomSeen`). Somebody asked for that scroll as for a
   *  wheel's. Judged WHERE IT LANDS: off the live tail a positioning act; at the tail nothing is noted, for a reply box opened below the edge is such a focus
   *  too and the view stays what it was, pinned, with the resume's repair. What a press focuses stands under the pointer, and Chrome does not scroll to it:
   *  none, whatever the cards moved beside it (a click is not a positioning act, round 3) */
  _focusScroll(el) {
    const list = this._messageList, g = this._geomSeen, st = list.scrollTop, moved = g ? st - g.st : 0;
    if (this._suspended || Math.abs(moved) <= POINTER_DRAG_PX || el === list || el.matches(':hover')) return;   // (the list takes the focus itself, for the page keys)
    const r = el.getBoundingClientRect(), s = list.getBoundingClientRect(), by = moved * (s.height / (list.offsetHeight || s.height));   // layout px → viewport px
    // out of sight, whole or in part: both its edges off the list's on the same side (what is taller than the list and covers it is in sight)
    const out = (d) => { const a = r.top - s.top + d, b = r.bottom - s.bottom + d; return a * b > 0 && Math.min(Math.abs(a), Math.abs(b)) > POINTER_DRAG_PX; };
    if (out(0) || !out(by) || this._atLiveTail(st, list.scrollHeight, list.clientHeight)) return;
    this._notePositioning('focus');
    if (this._pinned) this._setPinned(false, 'focus');   // now, not as the scroll is told a frame later: a piece of a reply between the two asks for the end again
  }

  /** A PRESS THAT KEEPS THE TAIL (lane needs-card-tail r8) — a send at the live tail, the ↓ on a window that ends there;
   *  r9: a run-bar landing AT the live tail, a needs card opened at the tail, a needs card landing until its road leaves
   *  (each judged where it lands — chat-needs-card.js openCard / land, _landOnHeader): the person's act, stamped as it starts (`_lastTailPressAt`, one of _readerActs — a needs card landing's gone() and
   *  every press's stale see it), and NOTHING ELSE: it goes where the resume repair goes, so it ends none of it — the
   *  settle window, the pin snapshot, the re-tail series and the unpin gate stay armed, and the resume's own question
   *  (_positionedSince) leaves its stamp out. r7 ran the whole _noteUserNav at the send: a send within 2.8 s of a window
   *  being shown again let the resume's input-less displacement unpin it (`scrolledAway`, 3637 px up in history, the reply
   *  streaming below the fold). A press that LEAVES the tail — a jump, and the ↓ and the send that refetch the tail (their
   *  page is the road there: a re-tail rung must not race it), a run-bar landing or a card's open off the tail, a needs
   *  card landing's show — ends the repair (_noteUserNav). THE DOOR TABLE: docs/kb-bugfix-invariants.md (r9). */
  _noteTailPress(via) {
    this._lastTailPressAt = Date.now();
    this._trace?.('userNav', { via, keepsTail: true });
    this._placeOver?.(via);
    this._clearWheelCarry?.(via);    // a carried notch is stale now (r1)
  }

  /** An explicit reader NAVIGATION that the message list's own listeners can
   *  never see: the minimap (pointer events on the container), a search's
   *  press (as its jump starts — r7) and its reveal, the floating run bar's landing off the tail (r9 — on
   *  this._container), jumpToIndex / jumpToBottom, the Retry on «Couldn't
   *  jump there» (r8). Stamps, and ends the resume settle exactly like a wheel —
   *  round-2 verifier's MAJOR: without this the 1240ms re-tail yanked such a
   *  reader back to the live tail. A press that KEEPS the tail is not one
   *  (_noteTailPress — lane needs-card-tail r8). */
  _noteUserNav(via) {
    this._lastNavAt = Date.now();
    this._trace?.('userNav', { via });
    this._placeOver?.(via);          // a place still owed after a redraw is given up: the person chose another
    this._cancelForcedScroll(via);   // …and so does an off-list navigation (B-9702)
    this._clearWheelCarry?.(via);    // a carried notch is stale now (r1)
    this._endResumeSettle();
    this._gapSettle?.nav();          // B-3e8b: the line the settle watch remembered is stale too (the reader chose a place)
    this._leftEnd = false;           // …and where it lands the live tail's own rule holds (_handAtEnd)
  }

  /** Did the READER position this view after `since`? — did a person ACT: a
   *  stamp of _readerActs written since (a positioning act — wheel/touch/nav
   *  key/scrollbar drag —, explicit nav, a search reveal, a press that keeps
   *  the tail — r8). A press asks this
   *  (a needs card's landing: the displacement law), and a press loses only to
   *  a NEWER act: a jump's LANDING is not one (lane needs-card-tail r6 — an
   *  older jump's page landing late dropped a newer ↓ or send). NONE of the
   *  acts that merely touched the view count: `_lastUserScrollAt` is not read
   *  here, because a click is not a positioning act (round-3 MAJOR). */
  _navigatedSince(since) {
    return Math.max(...this._readerActs()) > since;
  }

  /** …or did a jump of the reader's LAND since? The question AUTOMATIC
   *  repositioning asks (the resume's re-tail and its unpin gate — nobody's
   *  press): it loses to every act of the reader's AND to the landing of one
   *  (_scrollElStable's `_lastJumpAt` — a jump pressed before the resume whose
   *  page lands after it is a chosen destination too). The chat-view-seek
   *  `userScrolled = (this._lastUserScrollAt||0) > Math.max(jumpAt, revealAt)`
   *  idiom, generalised. A replay writes neither (r5). A press that KEEPS the
   *  tail is not read (lane needs-card-tail r8 — `tail: false`): the repair goes
   *  there too, and a send at the live tail switched it off. */
  _positionedSince(since) {
    return Math.max(...this._readerActs({ tail: false })) > since || (this._lastJumpAt || 0) > since;
  }

  /** THE READER'S ACTS (lane needs-card-tail r5) — the ONE place that names the stamps only a person's act writes: a
   *  positioning (`_lastPositionAt` — wheel/touch/nav key/scrollbar drag), an explicit navigation (`_lastNavAt` — the
   *  minimap, the run bar, ↓, a jump, a search reveal) and a search reveal (`_search._lastRevealAt`). A READER ACT IS
   *  STAMPED WHEN IT STARTS, NEVER WHEN ITS PAGE LANDS (r6): a jump's landing (`_lastJumpAt`, _scrollElStable) is the
   *  view's own effect of an older press, like a replay — it is not here (r5 had put it back: the minimap's jumpToIndex,
   *  the waiting chip, a minimap time jump landing late dropped a ↓ or a send pressed while their page was out, and caught
   *  no newer press — every jump a person makes stamps `_lastNavAt` as it starts: r7, the search's too — its full-file road,
   *  a hit with no rendered range, stamped nothing once this left the list); only the resume's _positionedSince reads
   *  it. Every replay the view performs for itself (chat-view-seek's c-v restore: the jump target, the search reveal)
   *  writes `_lastReplayAt` instead, which nothing reads — a replay 1.6 s after a teleport dropped a ↓ or a send pressed in
   *  its window (r4's default read the reveal's stamps). `_lastUserScrollAt` is not one: a click is not a positioning act
   *  (round 3). `scroll: false` leaves the positioning out — A SEND (B-172e: a scroll during its fetch never cancels it).
   *  A press that KEEPS the tail (`_lastTailPressAt` — a send at the live tail, the ↓ on a window that ends there; r8) is
   *  one; `tail: false` leaves it out — THE RESUME'S question (_positionedSince: it goes where the repair goes).
   *  → the stamps, in a fixed order (_navigatedSince takes their max; jumpToBottom's default compares their values) */
  _readerActs({ scroll = true, tail = true } = {}) {
    return [this._lastNavAt || 0, scroll ? this._lastPositionAt || 0 : 0, this._search?._lastRevealAt || 0, tail ? this._lastTailPressAt || 0 : 0];
  }

  /** Is an atBottom→false transition the RESUME's own re-measure rather than
   *  the reader? Positive evidence, like the paging gates: inside the resume
   *  horizon, the pin snapshot still says this window was AT the live tail
   *  when it was hidden, and nothing the reader did has landed since. */
  _resumeDisplacement() {
    const at = this._resumeAt || 0;
    if (!at || Date.now() - at > RESUME_DISPLACEMENT_MS) return false;
    if (!this._pinnedAtSuspend) return false;      // never dragged a window that was reading history
    return !this._positionedSince(at);
  }

  /** THE HOLDS' QUESTION (B-43f3's drag term, the coordinator's r2579 — A PERSON'S OWN SCROLL IS NEVER FOUGHT): has the reader
   *  acted on this view since `since`? Every stamp of _readerActs (_navigatedSince: a wheel, a touch, a paging key, a navigation,
   *  a search reveal) AND the list's scrollbar: pressed since (`_gutterPressAt`) or held now (`_pointerDownOnScrollbar`). A drag's
   *  scrolls are not stamped while a hold's programmatic-scroll guard stands, so its press is the act. ONE question for every
   *  hold that keeps the reader somewhere — chat-view-seek _scrollElStable's letGo, and the needs landing's gone() with its
   *  put-back hold (chat-needs-card.js): a reader act added later reaches them all from here */
  _readerActedSince(since) {
    return !!this._pointerDownOnScrollbar || (this._gutterPressAt || 0) > since || !!this._navigatedSince(since);
  }

  /** Is an AUTOMATIC (observer- or geometry-driven) upward page allowed right
   *  now? ONE predicate for every such trigger — the gap sentinel's
   *  IntersectionObserver and the scroll/wheel-driven `_maybeSeekEarlier` —
   *  so the laws the scroll handler already obeys cannot be re-invented per
   *  entry point (inc-mtq5bpjt-0o0n: the IO path had NO gate at all and
   *  paged a pinned, just-resumed window into history). Returns a REASON
   *  string (traced as `gapSkip`) or null when the page may proceed.
   *  Explicit user gestures (a retry click) bypass this by construction —
   *  they pass `auto: false`. */
  _autoPagingBlocked() {
    if (this._disposed) return 'disposed';
    if (this._suspended) return 'suspended';                                   // desktop-hidden: geometry is meaningless
    if (this._copyStands === null) return 'copy-moved';                        // B-1309 step A: its places are the old list's until the redraw this window owes (_onCopyMoved)
    if (Date.now() < (this._resumeSettleUntil || 0)) return 'resume-settle';   // just un-hidden: still re-measuring
    if (this._pinned) return 'pinned';                                         // at the LIVE tail by definition — real upward intent unpins first
    if (Date.now() - (this._lastStructuralAt || 0) < 1500) return 'settling';  // our own mutation is still moving scrollTop
    if (!(this._lastUserScrollAt && Date.now() - this._lastUserScrollAt < 1500)) return 'no-input'; // displacement is not intent
    if ((window.__vsInputResizeAt && (Date.now() - window.__vsInputResizeAt < 250))
      || (window.__vsViewportResizeAt && (Date.now() - window.__vsViewportResizeAt < 400))) return 'input-resize';
    return null;
  }

  async _extendTop(count = 50, { quiet = false } = {}) {   // `quiet`: a page nobody pressed for (src/lib/chat-picture.js _fillRoom)
    if (this._suspended) return; // hidden-desktop window: no paging (inc-mtd1d0ft)
    if (this._loading || this._windowStart <= this._floorAt() || this._copyStands === null) return;   // …null: the hub said its copy is another one, and the redraw is not home (_onCopyMoved)
    if (this._picture && this._pictureStops()) return;   // an old position is another card in the new list (src/lib/chat-picture.js)
    this._loading = true;
    this._extendingTop = true; // the scroll handler never re-pins under an upward page (_repinVerdict)
    let older = false, gen0 = null;   // `older`: the list let go of what was asked for, and this act goes on by the file's lines
    const endLoad = this._beginHistoryLoad(t('Loading earlier messages…'));
    try {
      // GROW BY HEIGHT (inc-mub8xwrb-z57x; re-derived for inc-mubvu3a4-x8sb): a
      // slab of 50 folded records adds a few hundred px. While the history
      // rendered ABOVE the viewport is still shorter than one viewport and more
      // remains, keep loading (doubling the slab, FOLD_GROW_PASSES max) inside
      // this ONE loading span — one gesture, one landing, on a full viewport of
      // older history. The measure is what the reader can scroll INTO (the
      // scrollTop the anchored landing left), not the whole window's height: a
      // window five viewports tall with a 40 px slab above the viewport still
      // needs more, and a window that is short only BELOW the viewport does not.
      let slab = count, passes = 0;
      for (;;) {
      const top = this._windowStart, askedFrom = Math.max(this._floorAt(), top - slab);   // never past the list's own begin: the growing ends there, and that is no short answer
      const gen = gen0 = this._windowGen;
      // A failed fetch (server restart mid-scroll) must NOT leave _loading stuck
      // true forever — that permanently blocks all pagination. The finally resets it.
      const page = await this._fetchMessages(askedFrom, top - askedFrom, { quietRefusal: quiet });
      const whole = page.at + page.messages.length === top, msgs = whole ? page.messages : [];   // …AND IS LAID ONLY WHERE IT REACHES THE WINDOW's FIRST CARD (主开发 r16897 (2b)): cards that end before it stood right above it, with a stretch missing between that nobody saw
      const newStart = top - msgs.length;   // THE WINDOW's EDGE MOVES BY WHAT CAME, never to where it was asked (主开发 r16806; the end: _extendBottom, jumpToIndex): a shorter answer left a hole nobody was told of
      if (this._windowMoved(gen, 'top', newStart)) break;

      const scrollHeightBefore = this._messageList.scrollHeight;
      // Element-anchored position preservation (see _withViewportAnchor —
      // the scrollHeight-delta math this replaces measured fresh inserts at
      // their content-visibility ESTIMATE against trimmed REAL heights; the
      // tracer caught the delta going NEGATIVE, clamping scrollTop to 0 and
      // load-looping the top sentinel). The fold (_updateRuns) runs INSIDE
      // the anchored section so the restore covers every height mutation of
      // this batch in one task.
      const fresh = [];
      const anchored = this._withViewportAnchor(() => {
        // :scope > — a bare '.chat-msg' can match a NESTED element (inside a
        // card), whose parent isn't the list → insertBefore throws NotFoundError
        // (telemetry-captured real user error). Fragment + one validated insert.
        // …and never a GAP card (verifier r1): a gap slab that survived the
        // walk back to the tail sat directly above the newest cards, and the
        // next tail-mode prepend landed the fresh (newer) slab ABOVE the
        // ancient gap history. The window's first card is the first non-gap one.
        const firstEl = this._messageList.querySelector(':scope > .chat-msg:not(.chat-gap-msg)');
        this._loadingHistory = true;
        const frag = document.createDocumentFragment();
        for (const msg of msgs) {
          const el = this._renderDetached(msg);
          if (el) { frag.appendChild(el); fresh.push(el); }
        }
        const ref = (firstEl && firstEl.parentNode === this._messageList) ? firstEl : this._messageList.firstChild;
        this._messageList.insertBefore(frag, ref);
        this._loadingHistory = false;
        // THE LOADED RECORDS STAY IN DISPLAY ORDER (lane needs-card-tail r2): the slab is drawn ABOVE the window, so its
        // records go FIRST in _messages too — pushed after it, the older page's last record read as the chat's end (the
        // docked needs card stood mid-history under it); loadedRecords() is the order every reader takes
        if (msgs.length && Array.isArray(this._messages)) { const slab = new Set(msgs.map((m) => m.id)); this._messages = [...this._messages.filter((m) => slab.has(m.id)), ...this._messages.filter((m) => !slab.has(m.id))]; }
        this._windowStart = newStart;
        // MEASURED heights for the fresh slab (inc-mubvu3a4-x8sb): the anchor
        // restore below and the trim's zone read real geometry, not the 80 px
        // content-visibility placeholders that shrank to 14–20 px after paint.
        this._reserveFreshHeights(fresh);
        // FOLD FIRST (inc-mub8xwrb-z57x): the landing and the trim must see
        // the window's REAL geometry — with the fold running after the trim,
        // the 50 fresh cards were still unfolded and tall at decision time.
        this._updateRuns();
      });
      if (!anchored) {
        // no usable anchor (very top / empty list) — old delta-math fallback
        this._traceExpect('extendTop:delta');
        this._messageList.scrollTop += (this._messageList.scrollHeight - scrollHeightBefore);
      }
      // THE TRIM COMES AFTER THE LANDING (inc-mubvu3a4-x8sb): it reads the
      // restored scrollTop, removes only cards beyond the keep zone below the
      // viewport (_trimEdge), and so can neither move the viewport nor take the
      // anchor with it — inside the anchored section it measured the pre-trim
      // window and removed the anchor by count (`anchorLost {why:removed}`,
      // `extendTop:done anchored:false st:0`). NEVER while PINNED
      // (inc-mtq5bpjt-0o0n): a pinned view IS the live tail, and this trim is
      // what CONVERTS "we paged up by accident" into permanent damage — it
      // drops the tail (windowEnd < total), unpins, and leaves the reader
      // stranded in history. The DOM stays bounded regardless: the live-append
      // path trims the TOP while pinned, and the next genuine (unpinned)
      // page-up trims normally. A trim changes run membership, so the fold
      // runs again after one.
      if (this._pinned) this._trace('trimSkipPinned', { ws: newStart, n: msgs.length });
      else { const before = this._windowEnd; this._trimBottom(); if (this._windowEnd !== before) this._updateRuns(); }
      // …and re-assert the tail: a prepend must never move a PINNED viewport
      // off the bottom. Under transitional geometry the anchor restore fails
      // (anchored:false) and the delta fallback clamps scrollTop to 0 — the
      // visible "跳到历史消息了".
      if (this._pinned) { this._trace('pinnedRetail', { ws: newStart }); this._scrollToBottom(); }
      // THE CARRIED NOTCH (inc-mubvu3a4-x8sb): the px a wheel-up asked for
      // beyond the top edge, applied now that there is history to scroll into
      // — never more than one viewport (the zone's width), never while pinned.
      // Applied BEFORE the grow check, so the loop still lands with a full
      // viewport of history above the reader's final position. `keepRest`
      // (r1b): a pass whose landing has less room than the carry (band 0 — the
      // list taller than the window, scrollTop clamped at 0) keeps the rest for
      // the next pass; the finally drops what no pass could apply.
      this._applyWheelCarry('up', 'extendTop:carry', { keepRest: true });
      const above = Math.round(this._messageList.scrollTop); // history rendered ABOVE the viewport after the landing
      this._lastStructuralAt = Date.now(); this._lastStructuralDir = 'up'; this._trace('extendTop:done', { ws: newStart, n: msgs.length, anchored, st: above, sh: this._messageList.scrollHeight, ch: this._messageList.clientHeight, pass: passes + 1 });
      this._scheduleAxSync('extendTop');
      if (this._search?.hasHighlight) this._search.applyHighlightLayer();
      passes++;
      if (!whole) { if (!quiet) this._showHistoryStatus(t('Couldn\'t load earlier messages'), { kind: 'error', about: 'above', retry: () => this._pageUp({ press: true, count }) }); break; }   // less came than stands above: said, and no further page is laid over the gap
      this._edgeWhole?.('above');
      const short = above < this._messageList.clientHeight;
      if (!short || this._pinned || this._windowStart <= this._floorAt() || passes >= FOLD_GROW_PASSES || newStart > askedFrom) { if (passes > 1) this._trace('extendTop:grown', { passes, ws: this._windowStart, st: above, sh: this._messageList.scrollHeight, ch: this._messageList.clientHeight }); break; }
      slab = Math.min(200, slab * 2);
      }
      this._askBack?.();   // a half-written answer kept aside: its card may stand here now (src/lib/chat-place.js)
    } catch (e) {
      if (e?.code === 'resident-moved') return;   // E8 (b): the view is drawn again from the read that stands (_residentMoved) — no error row
      if (e?.code === HISTORY_FLOOR && e.known) { older = gen0 === this._windowGen; return; }   // (a window that was drawn anew meanwhile asked for nothing)
      // Unhandled before: the scroll handler calls this un-awaited, so a
      // rejection just vanished into the console and scroll-up "did nothing".
      if (!quiet) this._showHistoryStatus(t('Couldn\'t load earlier messages'), {
        kind: 'error', about: 'above',
        retry: () => (e?.code === HISTORY_FLOOR ? this._atReopen() : this._pageUp({ press: true, count })),   // the act that failed, by the road it has now; refused by a list this window is not drawn from: read anew
      });
      try { track('event', 'chat-extend-top-failed', String(e?.message || e).slice(0, 120)); } catch {}
    } finally {
      this._extendingTop = false;
      endLoad();
      if (!older) this._dropWheelCarry('up', 'extendTop:end');
      setTimeout(() => this._liftLoadLock(), 300);
      if (older && !this._disposed) await this._loadEarlierGap(this._installSeekSentinel(), null, { auto: false, via: 'floor', quiet });   // once: this window begins at the floor now, or before it
    }
  }

  /** The 300 ms load lock lifts — and a wheel notch that arrived at the edge
   *  while it was held continues the reader's gesture (inc-mubvu3a4-x8sb: a
   *  fling outran the lockout and parked at the top of the fresh slab with
   *  thousands of messages above; the next notch then only re-armed the
   *  load). Positive evidence, re-checked at the edge: the notch was real, the
   *  reader is still there, nothing else moved the view. */
  _liftLoadLock() {
    this._loading = false;
    const pending = this._wheelPending; this._wheelPending = null;
    if (this._suspended || this._disposed || this._teleported) return;
    const list = this._messageList;
    if (pending === 'up' && this._windowStart > this._floorAt() && list.scrollTop < 10) { this._setPinned(false, 'wheelUp'); this._trace('wheelPending', { dir: 'up', ws: this._windowStart }); this._extendTop(); } // a wheel-up is intent to leave the tail (the wheelTop branch unpins the same way)
    else if (pending === 'down' && this._windowEnd < this._total && list.scrollHeight - list.scrollTop - list.clientHeight < 10) { this._trace('wheelPending', { dir: 'down', we: this._windowEnd }); this._extendBottom(); }
    else if (this._lockSkippedPageUp()) { this._trace('lockBand', { st: Math.round(list.scrollTop), ws: this._windowStart }); this._extendTop(); }
  }

  /** THE PAGE-UP THE LOCK SKIPPED (B-8c25 — test-chat-paging's red on the
   *  2.369.195 mirror, `up-fast-3: landed at scrollTop 31 (inside the 100 px
   *  pageUp band) with 2472 messages and the gap still above`). A notch that
   *  arrives in the 300 ms after a landing, with more room than it asks for,
   *  is no edge notch: it scrolls natively — INTO the scroll handler's pageUp
   *  band — and leaves no `_wheelPending`; the handler's decision for that
   *  scroll was taken while `_loading` held and paged nothing, and nothing
   *  re-took it: the reader parked at the top of the slab with history above
   *  until the next notch. The lift re-takes it, on the handler's own positive
   *  evidence: a REAL wheel-up as recent as its `goingUp` (displacement is not
   *  intent — a view that drifted into the band pages nothing here), unpinned,
   *  history above the window, no input resize, no down-lockout. */
  _lockSkippedPageUp() {
    const list = this._messageList;
    if (this._pinned || !this._canPaginate || this._windowStart <= this._floorAt() || list.scrollTop >= 100) return false; // 100 = the scroll handler's pageUp band
    if (!(this._wheelDir < 0 && Date.now() - (this._wheelDirAt || 0) < 1200)) return false;
    if (Date.now() - (this._lastStructuralAt || 0) < 600 && this._lastStructuralDir === 'down') return false;
    if ((window.__vsInputResizeAt && Date.now() - window.__vsInputResizeAt < 250) || (window.__vsViewportResizeAt && Date.now() - window.__vsViewportResizeAt < 400)) return false;
    return true;
  }

  /** Does an element INSIDE the list scroll by this notch itself (a card's tall block of code, a tool's output, with text left in its
   *  direction)? The list stands still then: px kept for it moved the view up to four viewports at the next landing (主开发 r16875 (S2)). */
  _innerTakes(e) {
    for (let el = e.target; el && el !== this._messageList; el = el.parentElement) {
      const left = e.deltaY < 0 ? el.scrollTop : el.scrollHeight - el.clientHeight - el.scrollTop;
      if (left > 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true;
    }
    return false;
  }

  // ── THE CARRIED NOTCH, ONE ACCOUNTING (inc-mubvu3a4-x8sb; verifier r1) ────
  /** ONE NOTCH, ONCE (主开发 r17651 / r17657): of a notch of `px`, what the browser cannot scroll for want of room. The listener is
   *  passive, so when it is told the browser may have moved nothing, the whole notch or a part of it, and several small notches may
   *  come told in one frame that all moved already: `room`, read now, is then what is LEFT, and px of it were kept for a landing though
   *  they had been scrolled (a notch from 316 px to 16 gave 284 more). So the room is the one there was before the list moved: from the
   *  place where the last scroll was told (`_toldAt`; a notch's own scroll is told after it), less what earlier notches have given the
   *  browser and it has not moved yet (`_notchRest`). In a landing's own frame it is the room of the place before the landing alone.
   *  WHAT THE BROWSER WAS GIVEN IS THE BROWSER'S: a landing never adds it, though its scroll may still be running then.
   *  THE PAGE WRITES THE LIST'S PLACE TOO, and that is no way of the browser's (主开发 r19073: a landing went 6000 px the other way while the browser
   *  scrolled 61; they were never taken off, and the next page's edge gave them a second time). So the page's own way is known apart (`_ownMove`).
   *  Whether the browser goes on with a scroll over such a write nobody says: what it still had to do then (`cut`) lives by its own time, never renewed
   *  by the next notch, unless the list goes on before another notch is turned: then nothing was cut.
   *  (`goesAt`: _notchGoes) */
  _overNotch(dir, px, room) {
    if (!(px > 0)) return 0;
    const st = this._messageList.scrollTop, g = this._geomSeen, told = this._toldAt(), was = told + (this._ownMove || 0), now = Date.now(), before = g ? Math.max(0, dir === 'up' ? was - st : st - was) : 0;
    let rest = this._notchRest;
    if (!rest || rest.dir !== dir || now - Math.max(rest.at, g ? g.t : 0) > NOTCH_REST_MS) rest = this._notchRest = { dir, px: 0, at: now, cut: 0, cutAt: 0, turned: true, goesAt: 0 };
    if (rest.cut && now - rest.cutAt > NOTCH_REST_MS) { rest.px -= rest.cut; rest.cut = 0; }
    const had = this._landingFrame && room >= px ? (!g ? 0 : dir === 'up' ? told : g.sh - told - g.ch) : room + before;
    const takes = Math.min(px, Math.max(0, had - rest.px));
    rest.px += takes; rest.at = now; rest.turned = true;
    return px - takes;
  }
  /** …a scroll is told, the new place not noted yet: the way the list went, less the page's own, is off what the browser had still to move */
  _notchMoved() {
    const rest = this._notchRest, st = this._messageList.scrollTop, own = this._ownMove || 0, was = this._toldAt() + own;
    if (this._geomSeen && rest) {
      const went = Math.max(0, rest.dir === 'up' ? was - st : st - was);
      rest.px = Math.max(0, rest.px - went); if (went > 0) rest.goesAt = rest.px >= 1 ? Date.now() : 0; rest.cut = went > 0 && !rest.turned ? 0 : Math.min(rest.cut, rest.px);
      if (rest.px > 0 && (Math.abs(own) >= 1 || this._pinned)) { if (!rest.cut) rest.cutAt = Date.now(); rest.cut = rest.px; rest.turned = false; }   // (a pinned view does not read its own way: _ownWrite)
    }
    this._toldY = st; this._ownMove = 0;
  }
  /** Is the list seen to move by the notches told before, with some of it still to go, and nothing that may have cut it? Asked by time, for notches come here
   *  too that never move it: those turned on over a card's own block in the gesture that brought it to its end */
  _notchGoes() { const rest = this._notchRest; return !!rest && rest.goesAt > 0 && !rest.cut && Date.now() - rest.goesAt <= NOTCH_REST_MS; }
  /** Where the last scroll was told, to the part of a px (`_geomSeen` holds whole ones: every small step of a trackpad would leave its part behind) */
  _toldAt() { const g = this._geomSeen, y = this._toldY; return !g ? 0 : Math.round(y) === g.st ? y : g.st; }
  /** The page is about to write the list's place itself (its writers stamp first, `_traceExpect`; the wheel's listener asks by itself): how far that went is read
   *  as the task ends, before the browser can move the list again. Not in a pinned view, whose end is written with every piece of a reply: there each write counts
   *  as one that may have cut the scroll (_notchMoved) */
  _ownWrite() {
    if (this._ownFrom != null || this._pinned || !this._messageList) return;
    this._ownFrom = this._messageList.scrollTop; queueMicrotask(() => this._ownWritten());
  }
  _ownWritten() { if (this._ownFrom == null) return; this._ownMove = (this._ownMove || 0) + this._messageList.scrollTop - this._ownFrom; this._ownFrom = null; }
  /** Accumulate the part of a wheel notch the browser could not deliver in its
   *  direction (`_overNotch`), up to what the page it waits for may give back
   *  (`_carryMost`); a change of direction starts over, and so does a new gesture
   *  that finds px no page is on its way for (E8 unit 8). */
  _addWheelCarry(dir, px) {
    if (!(px > 0)) return;
    const cap = this._carryMost(dir), now = Date.now();
    const same = this._wheelCarryDir === dir && (this._pageOnItsWay(dir) || now - (this._wheelCarryAt || 0) <= CARRY_GESTURE_MS);
    this._wheelCarry = same ? Math.min((this._wheelCarry || 0) + px, cap) : Math.min(px, cap);
    this._wheelCarryDir = dir; this._wheelCarryAt = now;
    clearTimeout(this._wheelCarryTimer); this._wheelCarryTimer = setTimeout(() => this._carryAged(dir), CARRY_GESTURE_MS);
  }
  /** NOTHING KEPT OUTLIVES ITS GESTURE (主开发 r16875 (S1)): two ends keep px with no page asked, for the next notch of the same gesture (one
   *  made in the load lock once the first message was reached; one held back while the view settles). No such notch came: they go, whoever
   *  asks the next page. Px that a page is on its way for wait for its end. */
  _carryAged(dir) {
    if (this._disposed || this._wheelCarryDir !== dir || !(this._wheelCarry > 0)) return;
    if (this._pageOnItsWay(dir)) this._wheelCarryTimer = setTimeout(() => this._carryAged(dir), CARRY_GESTURE_MS);
    else this._dropWheelCarry(dir, 'noPage');
  }
  /** Does the page a notch in `dir` asks for land BY LINE (a gap slab), or is it one of the window's own? */
  _landsByLine(dir) { return !!this._teleported || (dir === 'up' && this._windowStart <= this._floorAt()); }
  /** Is a page in `dir` being read now? (`_loading`: a page of the window, held 300 ms past its landing; each road by line has its own mark, which
   *  the ask that made it alone takes away) */
  _pageOnItsWay(dir) { return !!(this._loading || (dir === 'up' ? this._seekSentinel && this._seekSentinel._gapLoading : this._gapDownLoading)); }
  /** WHAT IS KEPT WAITS FOR A PAGE (E8 unit 8, its reading): px kept where no page comes rode into a landing minutes later — up to four
   *  viewports of text passed unseen, for a wheel turned long before. So a notch whose road asks nothing now keeps nothing: the last page
   *  failed and waits for its Retry, the file has no more for the moment, the road is over. A page held back only because the view itself
   *  has just moved (_autoPagingBlocked) is asked by the next notch of the same gesture: what is kept waits for that one. */
  _dropUnasked(dir) {
    if (this._pageOnItsWay(dir)) return;
    if (dir === 'up' && !(Date.now() < ((this._seekSentinel && this._seekSentinel._gapRetryAt) || 0)) && this._autoPagingBlocked()) return;
    this._dropWheelCarry(dir, 'noPage');
  }
  /** …and a page by line that ended with nothing landed (failed, refused, empty at the file's end) leaves nothing. Asked one task later: a road
   *  that asks again at once (a file that moved, the start just learned, the window's own road) has its next page on the way by then. */
  _carryRoadOver(dir) {
    if (this._wheelCarryDir !== dir || !(this._wheelCarry > 0)) return;
    setTimeout(() => { if (!this._disposed && !this._pageOnItsWay(dir)) this._dropWheelCarry(dir, 'noPage'); }, 0);
  }
  /** THE MOST A LANDING GIVES BACK, in px. A page of the WINDOW (both extends): one viewport, the keep zone's width: its trim removes
   *  what lies beyond the zone, so a longer landing would leave it. A page that lands BY LINE (a gap slab: the hub's own, or the range's
   *  cards) is trimmed by nothing the landing could leave, so it gives back what the wheel asked while the page was on its way, up to
   *  CARRY_LINE_VIEWPORTS (measured on the hosted run of .436: the range's first page takes longer than the hub's own slab, five
   *  notches of 300 px waited for it, and one viewport of them, 650 px, was given back). Bounded still: a page can take seconds, and a
   *  wheel held all that while must not throw the reader pages away from the card that was read */
  _carryMost(dir) { return this._messageList.clientHeight * (this._landsByLine(dir) ? CARRY_LINE_VIEWPORTS : 1); }
  /** The list's zoom over the viewport (the chat font size over 14 × the desktop UI scale): viewport px ÷ it = the list's layout
   *  px, the unit of scrollTop (B-3e8b — a wheel notch is read in it). */
  _listZoom() { return (this._chatScale || 1) * uiScale(); }
  /** THE ZOOM UNITS' DOOR for the list (主开发 r5808): a length in rect px → the list's layout px, through utils toLayoutPx (at
   *  zoom 1 the length itself). A method of the view, so a copy of a seek method compiled against a view finds it on `this`. */
  _toListPx(d) { return toLayoutPx(this._messageList, d); }
  /** Apply the carried px at a LANDING — both extends AND both gap slabs read
   *  it (the seek path used to eat a carried notch silently): bounded by the
   *  room the landing produced, never in the up direction while pinned (a
   *  pinned view is the tail); returns the px applied. A single landing (a gap
   *  slab) consumes the carry either way. A GROW LOOP's pass (`keepRest`, both
   *  extends; one viewport at most, also of what was kept for a page by line that
   *  the hub sent back to the window's own road) consumes only what it APPLIED — the rest rides into the loop's
   *  next pass, and the loop's end drops what no pass could apply
   *  (_dropWheelCarry). THE BAND-0 NOTCH (2.369.167 r1b): a list taller than
   *  its rendered window has no scroll range, so the first passes of a
   *  fold-dominated extend add history with NO room above the reader (their
   *  landing clamps at scrollTop 0); consumed there, the notch was gone, the
   *  loop landed at the very bottom and the landing's own scroll re-pinned the
   *  view the wheel had just unpinned (`wheelTop{carry:120} extendTop:done
   *  {st:0,sh:565} … extendTop:grown repin`, no wheelCarry anywhere). */
  /** A LANDING wrote scrollTop in this task (r7523 (c)): until the next frame the browser's own scroll of a wheel notch starts from
   *  the place before it — the wheel listener scrolls the notch itself while this mark stands (cleared at the next frame) */
  _markLandingFrame() {
    this._landingFrame = true;
    if (this._landingFrameRaf || typeof requestAnimationFrame !== 'function') return;
    this._landingFrameRaf = requestAnimationFrame(() => { this._landingFrameRaf = 0; this._landingFrame = false; });
  }
  _applyWheelCarry(dir, by, { keepRest = false, less = 0 } = {}) {
    this._markLandingFrame();   // r7523 (c): every landing marks its frame (a gap slab's, an extend's) — before it writes
    this._gapSettle?.flush();   // B-3e8b: a relative write measures nothing itself — what was pending is the watch's, first
    const list = this._messageList;
    const room = dir === 'up' ? list.scrollTop : Math.max(0, list.scrollHeight - list.scrollTop - list.clientHeight);
    const kept = (this._wheelCarryDir === dir && !(dir === 'up' && this._pinned)) ? (this._wheelCarry || 0) : 0, held = Math.min(kept, list.clientHeight * (keepRest ? 1 : CARRY_LINE_VIEWPORTS));   // in the view's height as it is now
    if (held < kept) this._trace('wheelCarry:drop', { dir, px: Math.round(kept - held), by });   // past the bound: dropped, and said
    // `less` (a single landing only — the gap slab's, 主开发 r2395): px the landing already moved the reader's card in the
    // carry's direction (the scroll range's end at the insert) — the notch is honoured once, measured on the card
    const carry = Math.min(Math.max(0, held - less), room);
    this._wheelCarry = keepRest ? held - carry : 0;
    if (carry > 0 || (less > 0 && held > 0)) { this._traceExpect(by); list.scrollTop += dir === 'up' ? -carry : carry; this._trace('wheelCarry', { dir, px: Math.round(carry), by, ...(less > 0 ? { less: Math.round(Math.min(less, held)) } : {}) }); }
    return carry;
  }
  /** A grow loop ended with carried px no pass had room for (history
   *  exhausted, the pass cap, a pin): they belong to no landing — dropped and
   *  said, never left to inflate the next notch. */
  _dropWheelCarry(dir, by) {
    if (this._wheelCarryDir !== dir || !(this._wheelCarry > 0)) return;
    this._trace('wheelCarry:drop', { dir, px: Math.round(this._wheelCarry), by });
    this._wheelCarry = 0;
  }
  /** A navigation the reader CHOSE (a jump, the minimap, a search reveal, a
   *  teleport, the scroll-to-bottom button) makes a carried notch stale — it
   *  must not ride into the next tail-mode landing (verifier r1: a notch eaten
   *  during a gap load survived the scroll-to-bottom button and would have
   *  landed the first extend a viewport further than the reader asked). */
  _clearWheelCarry(why) {
    this._startWait?.end();   // …nor may the one that waits for the start (_awaitStart)
    if (!this._wheelCarryDir && !this._wheelPending) return;
    this._trace('wheelCarry:clear', { why, px: Math.round(this._wheelCarry || 0), dir: this._wheelCarryDir || '' });
    this._wheelCarry = 0; this._wheelCarryDir = null; this._wheelPending = null;
  }

  // Install an invisible sentinel at the very top of the message list. It plays
  // the role the old seam marker did (holds the gap-load cursor + anchor) but is
  // 0-height and unstyled, so scrolling up seek-loads earlier history with no
  // visible "truncated" notice — a continuous virtual scroll to line 0.
  

  // Toggle the content-visibility escape hatch. Turning it back ON (off=stable)
  // makes never-c-v-rendered elements collapse to the 80px estimate, which would
  // visibly shift the viewport — so re-enabling anchors on the topmost visible
  // message and compensates scrollTop to keep the view still.
  

  // Downward counterpart of _maybeSeekEarlier: while teleported, scrolling near
  // the bottom seek-loads the next NEWER slab so browsing continues past the
  // jumped-to point (until the end of the file / "return to latest").
  

  

  // Cap the teleport-browse DOM: each slab adds hundreds of elements and gap
  // messages are exempt from the virtual-scroll trim, so a long browse would
  // otherwise grow without bound. Drop from the far side, keeping the seek
  // cursors consistent so scrolling back re-loads what was dropped. The cap must
  // comfortably hold the teleport slab + a full 2000-line slab (~1200 msgs) in
  // EACH direction — a tighter cap thrashes: an up-load trims away what a
  // down-load just added (and vice versa).
  

  // Scroll-driven trigger for continuous gap loading once the registered tail is
  // fully rendered — complements the IntersectionObserver (which only fires on
  // intersection CHANGES, and scroll compensation can pin the sentinel in place).
  

  // A full-window jump (jumpToIndex/jumpToBottom) cleared the gap content; the
  // sentinel survives (it's not a .chat-msg) but its cursor now points at a stale
  // line. Reset it so the next scroll-up re-seeks from the tail edge (line
  // tailStartLine) instead of skipping the [cursor, tailStartLine) span.
  

  // Auto-load earlier history as the top sentinel scrolls into view — like a
  // virtual list's infinite scroll. The sentinel sits at the top; each loaded
  // slab inserts just below it (with scroll compensation), pushing the sentinel
  // out of the trigger zone until the user scrolls up again.
  _observeHistoryGap(markerEl) {
    if (markerEl._gapObserved) return;
    markerEl._gapObserved = true;
    if (!this._gapObserver) {
      this._gapObserver = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          // THE inc-mtq5bpjt-0o0n door: this callback fires off pure GEOMETRY
          // (a desktop resume re-measures the subtree, scrollTop reads 0 for a
          // frame and the sentinel lands inside the 300px margin) and used to
          // page a PINNED window straight into history. It is an AUTOMATIC
          // caller — _loadEarlierGap applies _autoPagingBlocked() and traces
          // `gapSkip` with the reason, so the tracer shows WHY nothing loaded.
          this._loadEarlierGap(entry.target, null, { via: 'io' });
        }
      }, { root: this._messageList, rootMargin: '300px 0px 0px 0px' });
    }
    this._gapObserver.observe(markerEl);
  }

  // Lazily seek-load a slab of earlier history (server reads by byte offset).
  // Fired automatically by the IntersectionObserver as the sentinel nears the
  // viewport. Each call walks one slab older, filling from the tail edge down to
  // line 0 — the whole file as one continuous scroll. Gap messages render
  // read-only and are excluded from virtual-scroll trimming + window accounting.
  

  // Reached line 0 — the whole conversation is now loaded. Stop observing; the
  // invisible sentinel can just go away (a visible "Load earlier" button, if any
  // legacy marker is in use, is removed too).
  

  // Render a gap message to a standalone element WITHOUT registering it in the
  // virtual-scroll window (_messages/_elements/_windowStart). Static + read-only.
  

  // Shared query base for /api/session-history-gap (slabs, info, fullturnmap,
  // full-file search). `host` is load-bearing and was MISSING from every gap
  // caller: without it the server resolves the LOCAL transcript path, so a
  // remote huge session's scroll-up slabs / minimap / Ctrl+F read a cache
  // frozen at the last attach — or nothing at all — while the identical local
  // session worked (violates the 2.108.1 "EVERY history consumer passes
  // ?host=" rule that /api/session-messages already follows).
  _gapQueryBase() {
    const { backend, backendSessionId, cwd, host } = this._getSessionIds();
    if (!backendSessionId) return null;
    const q = new URLSearchParams({ backend: backend || 'claude', backendSessionId, cwd: cwd || '' });
    if (host) q.set('host', host); else q.set('mark', '1');   // this page reads the mark of the file its lines are lines of, and hands it back (chat-view-seek.js); one that does not say so is told none
    if (this._ofAgent) q.set('by', 'agent');   // B-1309 step A: its lines are the ones that machine's agent counts
    return q.toString();
  }
  /** E1 (主开发 r8097 (A)): the page's hub session id on every ask whose CEILING is the stamp — the probe, the «info» ask and every
   *  older page (the first ask too: the cursor starts at the stamp's line — a live window's, or a history window's own kept at its
   *  attach). A jump's whole-file read takes no ceiling and keeps the release's ids. */
  /** E4 line 6 (主开发 r9600): ONCE A LOAD, the first turn toward older history asks the hub to walk the conversation's pass (the route's
   *  `walk=1`: a walk in flight is joined, never a second; no history answers it) — only where the hub's list does not hold the
   *  conversation from its first message (the map of an older part, or a floor): what it holds whole is never read for this (主开发 r17789) */
  _askWalkOnce() {
    if (this._walkAsked || !this._hasEarlier() || !(this._gapMinimapActive || this._historyFloor)) return;
    let base = null;
    try { base = this._gapQueryBase(); } catch { base = null; }   // a view with no session's ids (a stand-in, a detached view) asks nothing
    if (!base || typeof this._gapFetch !== 'function') return;
    this._walkAsked = true;
    this._gapFetch(`/api/session-history-gap?${base}&walk=1${this._gapSidQ()}`).catch(() => { });
  }
  _gapSidQ() { const sid = (this._residentMark && this._residentSid) || this.sessionId; return sid ? `&sid=${encodeURIComponent(sid)}${this._residentMark ? `&rs=${encodeURIComponent(this._residentMark)}&held=${this._total || 0}` : this._inList && !this._getSessionIds?.()?.host ? `&in=${encodeURIComponent(this._inList)}` : ''}` : ''; }   // `held`: how many cards of that list this window counts (row B-54e3: src/view-list.js heldBy)
  // Gap fetch with an explicit ok/fail verdict. `.then(r=>r.json()).catch(()=>null)`
  // collapsed "server said there is no more history" and "the request failed"
  // into the same null — and the seek path read that null as completion and
  // PERMANENTLY removed the scroll sentinel (one blip = the conversation
  // appears to begin at the failure point).
  async _gapFetch(url, quiet = null) {   // `quiet` { signal }: nobody pressed, no toast (src/lib/chat-picture.js)
    const own = !/[?&]press=1(?=&|$)/.test(url) && asksByItself(this.winInfo, this.app);   // row B-0577: the window's own word; a Retry is a press
    const layEdits = /[?&]count=/.test(url) ? this._editsMeanwhile?.() : null;   // 主开发 r15902: a page of cards — what changes while it is on its way (src/lib/chat-view-seek.js)
    const askedWith = /[?&]host=/.test(url) ? this._residentMark || null : null;   // B-1309 step A3: the older lines of a paired machine's conversation are asked with the mark its pages carry
    try {
      if (askedWith && !/[?&]rs=/.test(url)) url = `${url}&rs=${encodeURIComponent(askedWith)}`;
      const res = await fetch(url, askInit({ byItself: own, ...quiet }));
      if (!res.ok) {
        // row B-422c (主开发 r1006 item 3): a read the transcript reader REFUSED asks the person to try again — a toast, never silence
        let body = null; try { body = await res.json(); } catch { }
        if (!quiet && body && body.code === 'transcript_reader_restarting') this._sayReaderRestarting({ storageHung: !!body.storageHung, readerGone: !!body.readerGone, readerCause: body.readerCause || null, readerDetail: body.readerDetail || null, retryAt: body.retryAt || null, retryIn: body.retryIn ?? null });
        return { ok: false, error: (body && body.error) || `HTTP ${res.status}`, code: (body && body.code) || null, away: res.status > 501 && body?.code !== 'device-not-looked', ...(own ? { own } : {}) };
      }
      const data = await res.json();
      if (askedWith && data?.refused === 'resident-moved') { this._residentMoved(askedWith); return { ok: false, error: data.refused, code: data.refused }; }
      return { ok: true, data };
    } catch (e) {
      return { ok: false, error: e?.message || String(e), away: true };
    } finally { layEdits?.(); }
  }

  /** row B-422c: the transcript reader refused a read — said once every few seconds, never a toast per slab; r1243 item 1: in the
   *  words of the door that refused (the STORAGE's: its file is not answering, and when it is tried again; r1461 (1): the reader GONE
   *  — the pool will not come back by itself: no «moment» promised) */
  _sayReaderRestarting(info = null) {
    if (readerKindOf(info) === 'not-looked') { if (!this._reask?.code) this._sayHistoryNotLoaded('transcript_reader_restarting', { info }); return; }   // row B-0577: the window's own ask, refused — said where it stands, never by a toast nobody asked for
    const now = Date.now();
    if (this._readerRestartingSaidAt && now - this._readerRestartingSaidAt < 5000) return;
    this._readerRestartingSaidAt = now;
    showToast(this._readerAskWords(info, now), this._readerDoor(info));
  }
  /** …where that machine's agent is too old to read it, with the way to its update (B-1309 step A) */
  _readerDoor(info) { return isAgentOld(readerKindOf(info)) ? { action: agentUpdateAction(this._getSessionIds().host || null, { app: this.app }) } : undefined; }
  /** r3077: the words of the cause the refusal HAS (src/lib/reader-words.js) — the storage's and a gone reader's with their next try (a gone
   *  reader's listing promises no time: none said) */
  _readerAskWords(info, now = Date.now()) {
    const at = retryAtOf(info, now);
    if (info && info.notKnownYet && !info.storageHung) return info.notKnownYet === 'folder' ? t('A folder of its saved history cannot be read.') : t('Its saved history is not known yet — it fills in here by itself.');   // r2873 (d): a folder that can never be listed is said, never promised for ever   // B-a60e (r2439 (3)): its own cause, its own words (before the reader's table, r3077); r2743: the storage's cause first — the table says it
    return readerAskWords(info, readerKindOf(info) === 'gone' && !at ? null : this._clockOf(at));
  }
  /** the page's own clock (src/lib/page-time.js — the page's language and zone) */
  _clockOf(ms) { return clockOf(Number(ms) || Date.now(), { seconds: true }); }

  /** row B-422c (主开发 r1006 item 3): the history WAITS — said in plain words where it would be (never an empty pane), in the words of
   *  the door that refused (r1243 item 1), ONE line: a later answer changes its words in place (a re-ask that changes nothing moves no
   *  row — r1461 (3)), a rebuild that removed it says it again after the slab, the history that loads removes it. And (r1243 item 2)
   *  the page ASKS AGAIN BY ITSELF — the decision is src/lib/history-reask.js's (PURE: the back-off, the cheap ask, the reload) */
  /** r12881 (lane lg-providers, 主开发 r12883 / r12897): A CODEX RESUME STILL LOADING — ONE status line that updates (its words: the
   *  history's size where the hub named one, and how long; the seconds counted HERE from the hub's start time, never a record a tick)
   *  with its Cancel — the CONVERSATION's OWN END (App.killSession: the hub's kill road, here and on a paired machine alike; r12897 B2),
   *  so the press that pressed it says «You cancelled…» once the conversation has ended (B1: only a person's press says it). The line
   *  STANDS AGAIN after a rebuild of the messages while the fact stands (B4: the tick draws it back); «loaded» / «ended» / the
   *  session's «exited» take it away (B3; an ended resume is the conversation's own notice, src/codex-message-manager.js). */
  _resumeLoadingSay(f) {
    if (!f || f.state !== 'loading') {
      if (f && f.state === 'loaded') { this._resumeLoadLanded = true; this._forkUnlanded = false; }   // 主开发 r13553 F2: how the line went away — it LOADED (a fork became a conversation); r13622: the fact cleared by the hub's word
      if (this._resumeLoadingTimer) { clearInterval(this._resumeLoadingTimer); this._resumeLoadingTimer = null; }
      const el = this._resumeLoadingEl;
      if (el && el.isConnected) el.remove();
      this._resumeLoadingEl = null; this._resumeLoadingFact = null;   // the pressed mark stays until «exited» or a give-back (r12958 (6))
      return;
    }
    if (!this._resumeLoadingFact) this._resumeLoadLanded = false;   // a new load: not landed yet
    this._resumeLoadingFact = { bytes: Number.isFinite(f.bytes) ? f.bytes : null, startedAt: Number.isFinite(f.startedAt) ? f.startedAt : Date.now() };
    this._resumeLoadFork = f.fork === true;   // 主开发 r13386: kept past the line's end — the page that pressed words a FORK's cancel as a fork's
    if (f.fork === true) this._forkUnlanded = true;   // 主开发 r13622: THIS WINDOW HOLDS A FORK THAT HAS NOT LANDED — its own fact, never the line's
    this._resumeLoadingTick();
    if (!this._resumeLoadingTimer) this._resumeLoadingTimer = setInterval(() => this._resumeLoadingTick(), 1000);
  }
  /** one tick: the line drawn (again, after a rebuild took it) and its words said for now */
  _resumeLoadingTick() {
    const fact = this._resumeLoadingFact;
    if (!fact) { if (this._resumeLoadingTimer) { clearInterval(this._resumeLoadingTimer); this._resumeLoadingTimer = null; } return; }
    let line = this._resumeLoadingEl && this._resumeLoadingEl.isConnected ? this._resumeLoadingEl : null;
    if (!line) {
      line = this._renderers.appendSystem(resumeLoadingWords(fact));
      line.classList.add('chat-resume-loading');
      const inner = line.querySelector('.chat-system');
      const cancel = document.createElement('button');
      cancel.type = 'button'; cancel.className = 'chat-resume-cancel'; cancel.textContent = t('Cancel');
      if (this._resumeCancelPressedAt) cancel.disabled = true;   // a press already made stays made across a rebuild
      cancel.onclick = () => {
        if (this._resumeCancelPressedAt) return;
        this._resumeCancelPressedAt = Date.now(); this._resumeCancelStartedAt = fact.startedAt; this._resumeCancelSaid = false; cancel.disabled = true;
        // r12958 (6): a kill that never answers gives the Cancel back too — no control stays greyed for good
        clearTimeout(this._resumeCancelTimer); this._resumeCancelTimer = setTimeout(() => this._resumeCancelGiveBack(), 30000);
        const ids = (typeof this._getSessionIds === 'function' ? this._getSessionIds() : null) || {};
        try { this.app.killSession(this.sessionId, ids.backendSessionId || this.winInfo?._openSpec?.backendSessionId); } catch { this._resumeCancelGiveBack(); }
      };
      const words = document.createElement('span'); words.className = 'chat-resume-words'; words.textContent = inner.textContent; inner.textContent = '';
      inner.append(words, cancel);
      this._resumeLoadingEl = line;
    }
    const w = line.querySelector('.chat-resume-words'); if (w) w.textContent = resumeLoadingWords(fact);
  }
  /** the session ended (its «exited»): the line goes; where THIS page's Cancel was pressed, its end is said once in the page's words —
   *  unless the program's end record already said it there (r12958 (6)) */
  _resumeLoadingEnded() {
    const pressed = this._resumeCancelPressedAt, said = this._resumeCancelSaid, startedAt = this._resumeCancelStartedAt;
    // 主开发 r13459 A / r13471: A FORK's LOAD THAT ENDED (cancelled, its program ended, an error answered) — it never became a conversation,
    // so nothing this page sent to it reached Codex: its own lines say that count
    const forkEnded = forkLoadNeverLanded({ fork: this._resumeLoadFork === true, landed: this._resumeLoadLanded === true, loading: !!this._resumeLoadingFact, pressed: !!pressed }), sent = this._forkSends || 0;   // r13553 F2: a fork that LOADED is a conversation
    this._resumeCancelPressedAt = 0; this._resumeCancelSaid = false; clearTimeout(this._resumeCancelTimer); this._resumeCancelTimer = null;
    if (this._resumeLoadingFact) this._resumeLoadingSay({ state: 'none' });
    // 主开发 r13564 / r13606 S2: the count this page knows is said AS THIS PAGE's, ONCE A WINDOW, on its own line — never where the hub's
    // notice already said its own count; a notice with a count drawn after it takes this line away (the hub's count wins where drawn)
    const mine = forkEnded && sent > 0 && !this._forkCountSaid && !this._forkHubCounted ? t('{n} message(s) sent from this page while it loaded did not reach Codex.', { n: sent }) : '';
    if (pressed && !said) { const el = this._renderers.appendSystem(resumeEndedWords({ why: 'cancelled', ms: Date.now() - (startedAt || pressed), fork: this._resumeLoadFork === true })); el.classList.add('chat-resume-ended'); }
    if (mine) { const el = this._renderers.appendSystem(mine); el.classList.add('chat-resume-ended'); this._forkCountSaid = true; this._forkCountEl = el; }
    if (forkEnded) this._markEndedFork();
  }
  // 主开发 r13382 / r13459 / r13471 / r13556 / r13564 (lane lg-providers): THIS WINDOW HOLDS AN ENDED FORK — AN ENDED FORK's WINDOW NAMES NO
  // CONVERSATION. The fact is kept on the window object (the source's id lives only inside it, for its words); the window's open spec stops
  // naming the source (null — every loop keyed by an open spec passes it by), and its row leaves every held record by the close's own road
  // with the close's evidence, saved though nobody typed (layout dropEndedFork). The window stays open on this page until the person closes
  // it; the doors that read the fact (the bar and its presses, the window's menu, the billing switcher, the identity sync) stay as belts
  _markEndedFork() {
    if (this._endedFork) return;
    const win = this.winInfo;
    this._endedFork = { sourceId: (win && win._openSpec && win._openSpec.backendSessionId) || null };   // read BEFORE the spec goes
    this._forkUnlanded = false;   // 主开发 r13622: its end clears the not-landed fact
    if (this._resumeBar) { try { this._resumeBar.remove(); } catch { } this._resumeBar = null; }
    if (win) { win._endedFork = this._endedFork; try { this.app?.layoutManager?.dropEndedFork?.(win); } catch { } }
  }
  _noteEndedForkOf(m) {
    if (!(m && m.noticeKind === 'resume-ended' && m.content?.[0]?.type === 'resume_ended' && m.content[0].fork === true)) return;
    this._markEndedFork();   // drawn or only counted (a reader scrolled up): the fact; its words are said where the renderer draws it (_resumeCancelSay)
  }
  /** 主开发 r13564 / r13606 (F2 THROUGH A RECONNECT): the attach restates the hub's load — a FORK's load this page held that the attach no
   *  longer finds standing, on a session the hub still holds (an ended load ends the session; the hub refuses an attach of one it no
   *  longer holds), LOADED: its «loaded» was missed while the socket was down. A first attach, a load still standing, a resume's: nothing */
  _noteAttachLoad(msg) { if (msg && !msg.resumeLoad && this._forkUnlanded === true) { this._resumeLoadLanded = true; this._forkUnlanded = false; } }
  /** 主开发 r13622 THE LAW: «THIS WINDOW HOLDS A FORK THAT HAS NOT LANDED» IS ITS OWN FACT (`_forkUnlanded`) — set when the fork's load is
   *  first known, cleared only by the hub's word that it landed («loaded»; an attach of a live session with no load standing; the word
   *  KEPT naming another conversation) or by its end (the ended mark). No door reads the loading line to know it: EVERY refusal of the
   *  window's session, however often, takes the hold */
  _forkLoadHeld() { return this._forkUnlanded === true && !this._endedFork; }
  /** 主开发 r13606 / r13614 (THE SAME CLASS): the hub's «none» for a fork's load that stood here and had not landed — said by the restore on
   *  two roads (src/server/boot-restore.js loadLeaves: a session it lets go with no «exited»; src/server/stdout/codex-events.js: a load it
   *  took unread that has landed, its session going on). No conclusion from the page's own copy of any list: the same road as a refused
   *  re-attach — HELD, and the hub asked */
  _noteLoadLeft(msg) {
    if (!msg || msg.state !== 'none' || !this._forkLoadHeld()) return;
    this._forkLoadGone();
  }
  /** 主开发 r13606 / r13614 (THE MUST, ITS SHAPE): THE HUB LET THIS WINDOW's SESSION GO, OR SAID «none», WHILE A FORK's LOAD STOOD HERE AND
   *  HAD NOT LANDED — its end was never said to this page. L2: the window is HELD, not ended — nothing that acts on the source (no rescue,
   *  no Resume, no pick, no restart: every door reads the hold), its input not offered, ONE line that says it waits, and NOTHING dropped from
   *  any record (no mark, no close's evidence, no «ended» words, no count): a reload inside the hold restores the slot as the record still
   *  names it. L1: «ended» and «landed» are each THE HUB's FRESH WORD (_forkWordOfHub). L3: asked again by events — the live list the hub
   *  sends (at a socket's open and at every change), the tab's return to view — never by a timer */
  _forkLoadGone() {
    if (this._forkHold || this._endedFork) return;
    const win = this.winInfo, spec = win && win._openSpec ? { ...win._openSpec } : null;
    const h = this._forkHold = { source: (spec && spec.backendSessionId) || null, spec, sent: this._forkSends || 0, asking: false, ac: typeof AbortController === 'function' ? new AbortController() : null, onList: null, el: null };
    if (win) win._forkHeld = true;
    this._resumeCancelPressedAt = 0; this._resumeCancelSaid = false; clearTimeout(this._resumeCancelTimer); this._resumeCancelTimer = null;
    const swap = () => {   // one change of the page's own lines (B-7b3d)
      if (this._resumeLoadingFact) this._resumeLoadingSay({ state: 'none' });   // the loading line goes (its Cancel would end nothing now)
      if (this._resumeBar) { try { this._resumeBar.remove(); } catch { } this._resumeBar = null; }
      return this._renderers.appendSystem(t('Waiting for VibeSpace to say whether this fork became a conversation.'));
    };
    const el = this._endKeeper ? this._endKeeper.line(swap) : swap(); el.classList.add('chat-resume-loading'); h.el = el;
    try { this._chatInput?.setHeld?.(true); } catch { }
    h.onList = (m) => { if (m && m.type === 'active-sessions') this._askForkWord(); };
    try { this.ws?.onGlobal?.(h.onList); } catch { }
    try { if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', () => { if (!document.hidden) this._askForkWord(); }, h.ac ? { signal: h.ac.signal } : undefined); } catch { }
    this._askForkWord();
  }
  /** one ask of the hub's word (L1) — never two at once; an answer that concludes nothing leaves the hold for the next event */
  async _askForkWord() {
    const h = this._forkHold;
    if (!h || h.asking || this._disposed) return;
    h.asking = true;
    let word = null;
    try { word = await this._forkWordOfHub(h); } catch { word = null; }
    h.asking = false;
    if (this._forkHold !== h || this._disposed || !word) return;
    if (word.live) this._forkHoldEnds(h, 'live');
    else if (word.landed) this._forkHoldEnds(h, 'landed', word);
    else if (word.ended) { const ends = () => this._forkHoldEnds(h, 'ended'); if (this._endKeeper) this._endKeeper.line(ends); else ends(); }   // one change of the page's own lines (B-7b3d)
  }
  /** the hold ends with the hub's word: LIVE — the window re-attaches as any window does; LANDED — the window names THAT conversation (its
   *  spec, its row by the owed-recipe road) and the rescue runs from the spec just written (S1); ENDED — the mark, the drop, the words (S2),
   *  this page's count, read-only as «exited» makes a window (S3) */
  _forkHoldEnds(h, how, word = null) {
    const win = this.winInfo;
    this._forkHold = null; if (win) delete win._forkHeld;
    this._endForkHoldListeners(h);
    try { h.el?.remove(); } catch { }
    if (how === 'live') { try { this._chatInput?.setHeld?.(false); } catch { } this._reattach?.(true); return; }
    if (how === 'landed' && win && h.spec) {
      const backend = word.backend || h.spec.backend || 'codex', own = String(word.landed);
      this._resumeLoadLanded = true; this._forkUnlanded = false;
      win._forkLanded = own;   // its conversation is the spec's from here (S1): never a row matched by this window's old session id
      win._openSpec = { ...h.spec, backendSessionId: own, sessionKey: `${backend}:${own}` };
      try { this.app?.layoutManager?.noteOwnRecipe?.(win.id); } catch { }
      try { this._chatInput?.setHeld?.(false); } catch { }
      this._rescueTried = false;
      if (!this._tryViewOnlyRescue({ backend, backendSessionId: own, cwd: h.spec.cwd || '', host: h.spec.hostId || undefined })) this._setReadOnly();
      return;
    }
    this._markEndedFork();
    const el = this._renderers.appendSystem(t('This fork ended before it became a conversation. The conversation it was made from is untouched.')); el.classList.add('chat-resume-ended');
    if (h.sent > 0 && !this._forkCountSaid && !this._forkHubCounted) { const c = this._renderers.appendSystem(t('{n} message(s) sent from this page while it loaded did not reach Codex.', { n: h.sent })); c.classList.add('chat-resume-ended'); this._forkCountSaid = true; this._forkCountEl = c; }
    this._setReadOnly();
  }
  /** 主开发 r13622 P1: THE HOLD ENDS WITH ITS WINDOW — its socket handler and its document listener, ended with the hold and with the view */
  _endForkHoldListeners(h = this._forkHold) {
    if (!h) return;
    try { h.ac?.abort(); } catch { }
    try { if (h.onList) this.ws?.offGlobal?.(h.onList); } catch { }
    h.onList = null;
  }
  /** 主开发 r13614 / r13616 L1 (A): THE HUB's FRESH WORD about this window's session — one awaited ask (GET /api/active?word=<its id>, the
   *  hub's word read from its memory alone: src/server/boot-restore.js sessionWordOf), made whatever the tab's visibility. FIVE WORDS:
   *  live → { live } (the window re-attaches as any window does); kept naming another conversation than the source → { landed }; kept
   *  naming the source, or none → { ended }; restoring, not-read, a failed ask or a hub that says no word → null (nothing concluded: the
   *  next event asks again) */
  async _forkWordOfHub(h) {
    if (typeof fetch !== 'function') return null;
    let d = null;
    try {
      const r = await fetch('/api/active?word=' + encodeURIComponent(this.sessionId), { cache: 'no-store', credentials: 'same-origin' });
      if (!r || !r.ok) return null;
      d = await r.json();
    } catch { return null; }
    const w = d && d.word;
    if (!w || typeof w !== 'object' || w.of !== this.sessionId) return null;
    if (w.is === 'live') return { live: true };
    if (w.is === 'kept') {
      const own = w.backendSessionId ? String(w.backendSessionId) : '';
      return own && h.source && own !== String(h.source) ? { landed: own, backend: w.backend || null } : { ended: true };
    }
    if (w.is === 'none') return { ended: true };
    return null;
  }
  /** a message this page sent to this window (the chat's input, the Fork dialog's first message) — the count an ended fork says */
  noteForkSend() { this._forkSends = (this._forkSends || 0) + 1; }
  /** the renderer asks, for EVERY ended resume's notice it draws (live, from a loaded history, on a rebuild): a fork's marks this window's
   *  fact (主开发 r13564); for the program's end: did THIS page's Cancel end it? → «You cancelled…» once, else null */
  _resumeCancelSay(c) {
    if (c && c.fork === true) {
      // 主开发 r13606 S2: a fork's notice drawn with the hub's count — the count is said once a window, and the hub's wins: this page's own line goes
      if (Number(c.unsent) > 0) { this._forkHubCounted = true; if (this._forkCountEl) { try { this._forkCountEl.remove(); } catch { } this._forkCountEl = null; } }
      this._markEndedFork();
    }
    if (!(c && c.why === 'exit')) return null;
    if (!this._resumeCancelPressedAt || this._resumeCancelSaid) return null;
    this._resumeCancelSaid = true;
    return resumeEndedWords({ why: 'cancelled', ms: Number.isFinite(c && c.ms) ? c.ms : Date.now() - (this._resumeCancelStartedAt || this._resumeCancelPressedAt), unsent: c && c.unsent, fork: !!(c && c.fork === true) });
  }
  /** the Cancel given back: a kill that answered a failure, or never answered (r12958 (6)) */
  _resumeCancelGiveBack() {
    if (!this._resumeCancelPressedAt) return;
    this._resumeCancelPressedAt = 0; this._resumeCancelSaid = false; clearTimeout(this._resumeCancelTimer); this._resumeCancelTimer = null;
    const btn = this._resumeLoadingEl && this._resumeLoadingEl.isConnected ? this._resumeLoadingEl.querySelector('.chat-resume-cancel') : null;
    if (btn) btn.disabled = false;
  }

  /** A history window that was handed nothing says why, and so does one whose reader refused and that holds what VibeSpace kept beside it (an agent's browser cards): what refused to open the conversation (`historyRefused`), in the page's language where it names its sentence; else that there is nothing yet. */
  _sayEmpty(msg) {
    const none = msg.ownCopy === 'none'; if (msg.ownCopy || this._ownCopy) this._ownCopyIs(msg.ownCopy); if ((msg.ownCopy && !none) || (none && this._noneLine?.isConnected)) return; this._saidEmpty = true;   // (the line under it says it, with what there is to press; that neither has it is said in the window itself, where one looks)
    const no = msg.historyRefused, words = none ? t('There is nothing to show: {program} does not have this conversation, and VibeSpace has no copy of it.', { program: getBackendMeta(this._backendId())?.label || this._backendId() }) : no && (no.i18n && no.i18n.key ? t(no.i18n.key, i18nParams(no.i18n)) : no.message);
    const line = this._renderers.appendSystem(words || t("No messages in this session's transcript yet.")); if (none) this._noneLine = line;
  }

  _sayHistoryNotLoaded(code, { info = null, of = null } = {}) {   // (a caller's `again` — a reset that removed the line — needs nothing now: the line's place decides)
    if (!code) return;
    if (code === COPY_STANDS) { this._copyAskLater(); return; }   // B-1309 step A: nothing waits here, so nothing is said — asked again later, whatever an older refusal said of when
    if (code === 'not_shown') {   // STAGE B (r7043): the hub kept the history back for a window not on screen — no line, no re-ask while hidden
      this._historyNotShown = true;
      if (this._historyShowAsked) {
        // r7927 (3): «not shown» to a window that ASKED is never a silent end — displayed, it asks again by the re-ask decision (its
        // back-off; the cheap ask; the reload when the hub says readable) and its line STAYS, in the words of when (a line is never
        // removed while an ask is out: the attach's answer, then the reset's `again`, both land here); hidden again, the show asks
        // …but the answer of the attach BEFORE that ask (`of`: its id) — the hidden one's, held for its stagger while the window was shown — refuses nothing: the ask is out, so no
        // «could not be read» and no second ask; the line the redraw took is drawn again and goes on saying that it loads
        if (of != null && this._liveAttachId > of && !this._readOnly) { this._historyLineSay(t('Loading its saved history…')); return; }
        if (this._suspended) return;
        const at = this._reaskEvent({ type: 'not-loaded', code, info }).due;
        const words = readerLineWords(info, this._clockOf(at));
        this._historyTryOut = false; this._historyLineSay(words, { press: true });   // r8031: its words and the press «Try now»
        return;
      }
      if (!this._suspended) {   // displayed: ONE ask — after the hiders this frame applies; for a window the restore held off-screen, after the
        // restore's chain step too (a tab's hider stands only then: layout.js restoreChainsQueued; _showHistoryNow asks nothing of a suspended view)
        const ask = () => { if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => this._showHistoryNow()); else this._showHistoryNow(); };
        const settled = this._restoredHidden ? this.app?.layoutManager?.restoreChainsQueued : null;
        if (settled && typeof settled.then === 'function') settled.then(ask, ask); else ask();
      }
      return;
    }
    if (this._historyShowAsked) this._historyNotShown = this._historyShowAsked = false;   // row B-28c8: it was shown and asked, and this is another cause: what its next show owes is this one's ask, not the shown attach that went already (one never shown still owes that attach)
    this._historyLastInfo = info;   // r8031: a failed ask comes back in this cause's words with its new time
    if (readerKindOf(info) === 'not-looked') {   // row B-0577: NOBODY LOOKED — no answer, and no clock asks again (it would be refused again): the line with its press, and the ask is owed to the window's person
      this._reaskEvent({ type: 'final', code });
      this._historyTryOut = false; this._historyLineSay(readerLineWords(info), { press: true });
      if (this._readOnly) this._listenHistoryReady();
      this._oweLook();
      return;
    }
    if (this._readOnly) this._listenHistoryReady();   // a view: the hub tells it too (its view waits on that history — r1461 (2))
    if (readerFinal(info)) {   // B-574d (主开发 r15547 (3)): a compressed record this machine will not show — said once: no time, no press, no re-ask (another read of it that loads still tells the page)
      this._reaskEvent({ type: 'final', code });
      this._historyTryOut = false; this._historyLineSay(readerLineWords(info));
      return;
    }
    const at = this._reaskEvent({ type: 'not-loaded', code, info }).due;   // the time the page REALLY asks again (the back-off, an earlier ask kept)
    let words;
    if (info && info.notKnownYet) this._notKnownYetSaid = true;   // r2873: armed whenever the cause holds, whichever words are shown (the storage's come first)
    if (info && info.notKnownYet && !info.storageHung) words = info.notKnownYet === 'folder' ? t('A folder of its saved history cannot be read.') : t('Its saved history is not known yet — it fills in here by itself.');   // r2873 (d): a folder that can never be listed is said, never promised for ever   // B-a60e (主开发 r2439 (3)): the rollout index has not found it YET — one more cause at this door, its own words; r2743: the storage's cause FIRST when both hold (the table says it, with its time)
    else words = readerLineWords(info, this._clockOf(at));   // r3077: in the words of the cause it has; the page asks again by itself
    this._historyTryOut = false; this._historyLineSay(words, { press: true });   // the line stands: only its words change (no row added, none moved) — r8031: with its press
    if (isAgentOld(readerKindOf(info))) this._historyNotLoadedEl?.querySelector('.chat-system')?.append(' ', agentUpdateDoor(this._getSessionIds().host || null, { cls: 'chat-history-trynow agent-update-door', app: this.app }));
    // 主开发 r8097 (L1) + r8396: ONE LINE, ONE PRESS — while this line stands with its «Try now» it alone speaks: no retry row under it,
    // no «No earlier messages» (_noEarlier), nothing probed for it; the history that loads probes as every load does (loadHistory)
  }
  /** row B-0577: the look this window owes its person — asked at the act that makes the window theirs (late-focus.js becomesPersons), at the show
   *  where it is hidden then; a window that became theirs while the refused ask was out asks at once, once */
  _oweLook() {
    const again = () => { if (this._disposed || !this._reask?.code) return; if (this._suspended) this._askOwedAtShow = true; else this._historyTryNow(); };
    if (asksByItself(this.winInfo, this.app)) { this._lookOwedOnce = false; owe(this.winInfo, 'history', again); }
    else if (this.winInfo && !this._lookOwedOnce) { this._lookOwedOnce = true; owe(this.winInfo, 'history', again); }
  }
  /** THE «NOT LOADED» LINE's WORDS (主开发 r8031): written into the line that stands (no row added, none moved), else a new line; and, for
   *  a DISPLAYED window on a cause the re-ask waits on, ONE small press «Try now» inside it (a thing is answerable where it appears) */
  _historyLineSay(words, { press = false } = {}) {
    const el = this._historyNotLoadedEl;
    let inner = el && el.isConnected ? el.querySelector('.chat-system') : null;
    if (inner) inner.textContent = words;
    else { this._historyNotLoadedEl = this._renderers.appendSystem(words); inner = this._historyNotLoadedEl && typeof this._historyNotLoadedEl.querySelector === 'function' ? this._historyNotLoadedEl.querySelector('.chat-system') : null; }
    if (!press || this._suspended || !inner || typeof inner.append !== 'function' || typeof document === 'undefined') return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chat-history-trynow'; b.textContent = t('Try now');
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); this._historyTryNow(); });
    inner.append(' ', b);
  }
  /** THE PRESS (r8031): asks AT ONCE through the same re-ask decision (its «due» — a displayed window kept back «not shown» by the shown
   *  re-attach, any other cause by the cheap ask); while that ask is out the line says it is loading and a second press asks nothing
   *  new; the answer — loaded, or «not loaded» again with its next time — ends it. → whether it asked */
  _historyTryNow() {
    if (this._historyTryOut || this._suspended || this._disposed || !this._reask || !this._reask.code) return false;
    this._historyTryOut = true;
    this._historyLineSay(t('Loading its saved history…'));
    this._reaskEvent({ type: 'due' });
    return true;
  }
  /** C2 OF STAGE C (memo 2): THE PAGE SAYS WHEN A WINDOW STARTS OR STOPS BEING SHOWN — to a hub that reads it (its `attached` said
   *  `shownWord`; an older hub hears nothing). The attach's own word is the first value (`_saidShown`, set where the attach is sent);
   *  each change after it is one `view-shown` frame; a closed window says «not shown» (dispose). A view-only window says nothing. */
  _sayShown(shown, { atAnswer = false } = {}) {
    shown = !!shown;
    if (!this._hubShownWord || this._readOnly || this._disposedSaid || !this.sessionId || (this._saidShown === shown && !atAnswer)) return;
    this._saidShown = shown;
    try { this.ws?.send?.({ type: 'view-shown', sessionId: this.sessionId, shown }); } catch { }
  }
  /** the answer of an attach: does this hub read `view-shown`? — and what the page shows NOW, said ONCE AT EVERY ANSWER whatever it said
   *  before (主开发 r8512 MUST 2: a «view shown» sent while the same socket's attach still waited is written over by the attach's OLDER
   *  word at the hub — the page restates its present state; one frame an attach, no storm) */
  _noteShownWord(msg) {
    this._hubShownWord = !!(msg && msg.shownWord === true);
    if (this._hubShownWord) this._sayShown(!this._offShow, { atAnswer: true });
  }
  /** STAGE B (r7043): a view whose history the hub kept back (`not_shown`) is ON SCREEN — it asks ONCE (a shown attach) with its line;
   *  the answer with the history removes the line (_historyLoadedNow), a second `not_shown` asks nothing more */
  _showHistoryNow() {
    if (!this._historyNotShown || this._historyShowAsked || this._suspended || this._disposed || this._readOnly) return;
    this._historyShowAsked = true;
    const words = t('Loading its saved history…');
    const el = this._historyNotLoadedEl, inner = el && el.isConnected ? el.querySelector('.chat-system') : null;
    if (inner) inner.textContent = words; else this._historyNotLoadedEl = this._renderers.appendSystem(words);
    this._reattach();
  }
  /** STAGE B — THE SHOW's ASKS: a window kept back «not shown» asks its one shown attach; one whose re-ask a hidden stop ended (any other
   *  cause, kept — r8044) asks ONCE, AT ONCE (r8028 (2)) */
  _showAsks() {
    if (this._historyNotShown && !this._readOnly) { this._askOwedAtShow = false; this._showHistoryNow(); }   // one whose session ended meanwhile has no shown attach any more: its owed ask goes
    else if (this._askOwedAtShow) this._askOwedNow();
  }
  /** r8028 (2): a re-ask the window ended while hidden (any cause, the cause KEPT — r8044): its show asks ONCE, AT ONCE, its line true */
  _askOwedNow() {
    this._askOwedAtShow = false;
    const el = this._historyNotLoadedEl, inner = el && el.isConnected ? el.querySelector('.chat-system') : null;
    if (inner) inner.textContent = t('Loading its saved history…');
    this._askHistory();
  }
  /** the history loaded (an answer carried it): no more asks, the line gone */
  _historyLoadedNow(msg = null) {
    this._historyNotShown = false; this._historyShowAsked = false; this._askOwedAtShow = false; this._historyTryOut = false; this._lookOwedOnce = false;   // STAGE B: the kept-back history is here
    this._reaskEvent({ type: 'loaded' });
    if (this._owedPlace) setTimeout(() => this._settlePlace?.(), 0);   // the whole list is here: the reader's place is spent (a redraw of this very answer spends it first)
    try { this._historyReadyOff?.(); } catch { } this._historyReadyOff = null;
    // B-a60e (主开发 r2439 (2)): IT ENDS — a rollout this page said «not known yet» that a whole walk then found ABSENT: the line's words
    // become the final word, once (the re-ask stopped above); found, the history came in and the line goes (below)
    const ended = endsNotFound(msg, this._notKnownYetSaid); this._notKnownYetSaid = false;
    if (ended) { const el = this._historyNotLoadedEl, inner = el && el.isConnected ? el.querySelector('.chat-system') : null; if (inner) inner.textContent = t('Its saved history was not found.'); else this._renderers.appendSystem(t('Its saved history was not found.')); this._historyNotLoadedEl = null; return; }
    try { this._historyNotLoadedEl?.remove(); } catch { } this._historyNotLoadedEl = null;
  }
  /** B-1309 step A: this history window was drawn from a copy that STANDS STILL (`copyStands` of its answer; the line is a card of the
   *  history itself) — it asks quietly, at the back-off, whether that is still so; nothing is said of when */
  _noteCopyStands(msg) {
    this._copyStands = !!(msg && msg.copyStands === true); this._ofCopyAlone = true;
    this._oldCopyIs(msg && msg.oldCopy); if (this._copyStands || (this._oldCopy && this._oldCopy.why !== 'gone')) this._copyAskLater(); if (this._looksNow()) this._askHistory();
  }
  /** row B-333c: …from a copy that its look did not bring up to date (`oldCopy`: { at, of, why }): said under the window for as long as it is so, and asked about by the same quiet ask. null: it is the machine's file again */
  _oldCopyIs(old) { this._oldCopy = old && Number.isFinite(old.at) ? old : null; this._refreshResumeNote(); }
  /** …whose look is out still (the window did not wait for it): how it ends is asked at once, and that ask waits for it */
  _looksNow() { return this._oldCopy?.why === 'looking' || this._oldCopy?.why === 'there'; }
  _oldCopyLine() { const o = this._oldCopy; return o && o.why !== 'there' ? oldCopyWords(o.why, dayAndTime(o.at, { today: (c) => t('today {time}', { time: c }) }), this._renderers._machineName(this._viewSpecNow()?.host)) : ''; }
  /** …a window made with its conversation draws its history from the page's own answer, and no «attached» ever tells it the word: it is noted here,
   *  and said to the hub — whose list of what its windows have drawn knows nothing of it — or, its session ended by now, what that end says.
   *  A FORK draws its parent's history and is another conversation: it notes the word and says nothing while it runs. So does a window the
   *  machine's agent drew past a copy of another file (`_ofAgent`, session-lifecycle: the answer's `byAgent`): no copy here is what it was drawn
   *  from, so none that lands or is let go takes anything from it — every ask of its history says whose it is, until its list is replaced */
  _pageCopyStands(stands, { fork = false } = {}) {
    if (this._disposed) return;
    this._copyStands = stands;
    if (!this._readOnly) { if (!fork && !this._ofAgent) this.ws.send({ type: 'history-ask', sessionId: this.sessionId, here: true, copyStands: stands }); return; }
    if (stands) this._copyAskLater();
    this._copyHere();
  }
  _nextAskId() { return ++attachIdSeq; }   // a history window's own ask, by the page's one rising count (its opener makes the first in its place). Not `attachId`: of two windows of one id the hub answers both
  _copyAskLater() { this._reaskEvent({ type: 'not-loaded', code: COPY_STANDS, info: { retryIn: COPY_ASK_MS } }); }
  /** THIS WINDOW IS HERE, and what it has drawn: said on a new socket, and as a live window's session ends (its answers said how its copy stood) —
   *  the hub keeps the windows to tell by socket. No answer comes: where the copy is another one by now it says so (`history-copy-moved`) */
  _copyHere() {
    const spec = !this._disposed && typeof this._copyStands === 'boolean' ? this._viewSpecNow() : null;
    if (spec) this.ws.send({ ...viewAsk(spec, this), here: true, copyStands: this._copyStands, residentMark: this._residentMark || undefined });   // one that names no machine too: its history may be another machine's copy
  }
  /** the hub names the window by the view it asks for NOW (one whose session ended goes on under its view's id) and its machine. A window drawn
   *  while its conversation ran holds what no copy does: a copy that begins to stand still, or goes on standing (`stands`), takes nothing from it */
  _hearCopyMoved(msg) {
    const v = this._readOnly ? this._viewSpecNow() : null;
    if (msg.stands === true && typeof this._copyStands === 'boolean' && !this._ofCopyAlone) return;
    if (v && v.sessionId === msg.sessionId && (v.host || '') === (msg.host || '')) this._onCopyMoved();
  }
  /** …the hub says that changed (`history-copy-moved`), whichever window's look saw it: this one is drawn again from the copy as it is now;
   *  a window not on screen does it at its show */
  _onCopyMoved() {
    if (!this._readOnly || this._disposed) return;
    this._placesVoid(); this._copyRedraws = (this._copyRedraws || 0) + 1;   // from the word on, not from the redraw's answer (主开发 r16633 (C2)): the page or the lines that are out may be the very look that landed the file, and would bring the new one's cards at the old one's places
    this._copyStands = null; this._copyMoved = true;   // it may have changed twice while this window was hidden: its next ask is the one that reads, never «is it still so»
    this._pictureVoid?.();   // an answer that waits is older than this word (src/lib/chat-picture.js)
    this._copyAskLater();
    if (this._suspended) { this._askOwedAtShow = true; this._reaskEvent({ type: 'hidden' }); } else this._onHistoryReady();
  }
  /** the server says the history is readable (`history-ready`: the push, or the cheap ask's reply) */
  _onHistoryReady() {
    const copy = this._reask && this._reask.code === COPY_STANDS && this._readOnly;
    if (copy && this._oldCopy && this._copyStands === false) { this._copyMoved = true; this._looked = true; }   // row B-333c: the conversation of an old copy went on: what was said since is drawn, and nobody is told that a history was read again
    else if (copy) { this._reopenForce = true; this._copyMoved = true; this._showHistoryStatus(t('This history was read again while this window was open, so the window is drawn again from it.'), { kind: 'info', about: 'redrawn', autoHideMs: 6000 }); }
    this._reaskEvent({ type: 'ready' });
  }
  /** C3 OF STAGE C (主开发 r8894): THE HUB LET GO OF THIS WINDOW's HISTORY (on no page of any client for the whole floor; its act drew
   *  it from the output ring as not loaded, under a new epoch). What this view drew stands on that dead epoch, so it re-attaches by its
   *  own road, the reorder heal's (_reorderStale): the watermark poisoned, no seq asked — hidden, the hub answers from the ring
   *  (not_shown, nothing read) and the view takes that slab; at its showing it asks once and loads the history whole. The box is not
   *  touched: the typed words (the drafts store) and an upload's line live in chat-input, which a re-attach keeps. */
  _onHistoryLetGo(msg = null) {
    if (this._readOnly || this._disposed) return;
    if (msg && msg.epoch != null && msg.epoch === this._normEpoch) return;   // r8975 (5): already attached under the new epoch — no news
    if (!msg || msg.epoch == null) this._linesOf = 'copy';   // its copy is another file (ws-handler letCopyGo): the lines of these cards are none of the list that comes (src/lib/chat-picture.js)
    try { this._trace('history:let-go', { suspended: !!this._suspended }); } catch { }
    if (!this._suspended && (!msg || msg.epoch == null) && this._getSessionIds?.()?.host) this._showHistoryStatus(t('This history was read again while this window was open, so the window is drawn again from it.'), { kind: 'info', about: 'redrawn', autoHideMs: 6000 });   // B-1309 step A3: on screen, and for its copy (what the hub lets go for room names its epoch): the reader hears why, and stands where they stood if the new list has it (src/lib/chat-place.js)
    this._seqPoisoned = true;
    try { this._reattach(); } catch { }
  }
  /** a VIEW window hears its own `history-ready` (a live window's attach handler does): the push of its view id, or its ask's reply */
  _listenHistoryReady() {
    const spec = this._viewSpecNow();
    if (!spec || this._historyReadyOff || typeof this.ws?.onGlobal !== 'function') return;
    const vid = spec.sessionId;
    this._historyReadyOff = this.ws.onGlobal((m) => { if (m && m.type === 'history-ready' && m.sessionId === vid && !this._disposed) this._onHistoryReady(); });
  }
  /** ONE event through the pure decision → its act: a timer armed / cancelled, the cheap ask, the reload. → the new state */
  _reaskEvent(ev) {
    const { state, act } = reaskNext(this._reask, { now: Date.now(), ...ev });
    this._reask = state;
    if (act === 'arm' || act === 'cancel' || act === 'ask') { clearTimeout(this._historyReaskTimer); this._historyReaskTimer = null; }
    if (act === 'arm' && !this._disposed) this._historyReaskTimer = setTimeout(() => this._reaskEvent({ type: 'due' }), Math.max(0, state.due - Date.now()));
    if (act === 'ask') this._askHistory();
    if (act === 'reload') this._reloadHistory();
    return state;
  }
  /** the view request of this window: a view-only window's own; a live window whose session ENDED meanwhile asks its conversation's */
  _viewSpecNow() { return this._readOnly && !this._cards ? (this._viewAttachSpec || (this._viewAttachSpec = this._viewSpecOfIds())) : null; }
  /** THE CHEAP ASK (r1461 (3)): `history-ask` — the hub reads again and rebuilds NOTHING; «not loaded» again ⇒ only the time in the
   *  line's words changes; `history-ready` ⇒ the reload. ITS OWN answer only (one socket carries every window's frames) */
  _askHistory() {
    if (this._disposed || !this.ws?.request) return;
    if (this._cards) { this._cards.again(); return; }
    // THE LAW (主开发 r8028 (2)): A WINDOW NOT ON SCREEN ASKS THE HUB NOTHING THAT READS A TRANSCRIPT, WHATEVER CAUSE STANDS (the cheap ask
    // reads it; the reload re-attaches hidden and meets the same stale cause): its re-ask ENDS here, and ITS SHOW ASKS ONCE, AT ONCE
    // (_applySuspend → _showHistoryNow for «not shown», else this ask) — a shown window never waits for a tick under a stale cause
    if (this._reask && this._reask.code && this._suspended) { this._historyShowAsked = false; this._askOwedAtShow = true; this._reaskEvent({ type: 'hidden' }); return; }   // r8044: the SECOND STOP keeps the cause — the show's one ask lands (its «ready» reloads)
    // r8028 (REQUIRED): a DISPLAYED window kept back «not shown» asks by the SHOWN RE-ATTACH (one read, inside the hub's load line) —
    // never the cheap ask and then the reload (two reads, one outside the line)
    if (this._reask && this._reask.code === 'not_shown' && this._historyNotShown && !this._readOnly) { this._historyShowAsked = false; this._showHistoryNow(); return; }
    const spec = this._viewSpecNow();
    if (this._readOnly && !spec) return;
    const ask = spec
      ? viewAsk(spec, this)
      : { type: 'history-ask', sessionId: this.sessionId, ...askedAgain(this) };
    const sid = ask.sessionId, code = () => this._reask?.code;
    if (spec && code() === COPY_STANDS && this._copyStands !== null) Object.assign(ask, { copyStands: this._copyStands === true }, this._oldCopy ? { oldCopy: this._oldCopy.of } : {});   // what this window has drawn: the hub answers whether it is still so
    if (spec) this._listenHistoryReady();
    if (readerKindOf(this._historyLastInfo) === 'not-looked' && !asksByItself(this.winInfo, this.app)) this._historyLastInfo = null;   // row B-0577: its person asks now: an ask that fails is not said in the words of the one nobody let go
    try { this._historyAskCancel?.(); } catch { }
    this._historyAskCancel = this.ws.request(ask, (msg) => {
      if (msg.sessionId !== sid) return;   // its OWN answer only (test-contributions: every error branch is id-gated)
      if (msg.type === 'error') { this._sayHistoryNotLoaded(code(), { info: this._historyLastInfo || null }); return true; }   // asked again at the back-off, never stopped for good — r8031: the line says its new time (and its press)
      if (this._disposed) return true;
      if (msg.type === 'history-not-loaded') {
        if (spec && this._copyStands === null && readerKindOf(msg.historyNotLoadedInfo) === 'not-looked') { this._onHistoryReady(); return true; }   // its copy moved, and this is the ask it owed from then (hidden, it asks at its show): nobody looked at that machine now, but the new copy is here to be drawn, and its answer says the rest
        if (spec && msg.oldCopy !== undefined) { this._oldCopyIs(msg.oldCopy); if (this._looksNow()) { queueMicrotask(() => this._askHistory()); return true; } if (!this._oldCopy && !this._copyStands && msg.historyNotLoaded === COPY_STANDS) { this._reaskEvent({ type: 'loaded' }); return true; } }   // row B-333c: what is drawn is the machine's file again: its line goes, and nothing is asked any more
        this._sayHistoryNotLoaded(msg.historyNotLoaded, { info: msg.historyNotLoadedInfo || null }); return true;
      }
      if (msg.type === 'history-ready') { if (spec && !this._historyReadyOff) this._onHistoryReady(); return true; }   // taken ONCE: a live window's by its attach handler, a view's by its own listener
      return false;
    }, { isAlive: () => !this._disposed, timeoutMs: 20000, onTimeout: () => this._sayHistoryNotLoaded(code(), { info: this._historyLastInfo || null }), resend: true });
  }
  /** THE RELOAD — only when the hub said the history is readable: a live window re-attaches (its rebuild draws it), a view-only window
   *  re-sends its view request and replaces its slab */
  _reloadHistory({ press = false } = {}) {
    if (this._disposed) return;
    if (!this._readOnly) { this._reattach(false, { press }); return; }
    if (this._cards) { this._cards.again(); return; }
    const spec = this._viewSpecNow();
    if (!spec || !this.ws?.request) return;
    const sid = spec.sessionId, code = () => this._reask?.code, askId = this._nextAskId(), looked = this._looked === true && !press ? { looked: true } : press && this._askNow ? { again: true } : {}; this._looked = this._askNow = false; const later = () => (code() === COPY_STANDS ? { retryIn: COPY_ASK_MS } : null);   // B-1309 step A: a copy that stands still is asked about at its own pace, also where the draw failed
    try { this._historyReloadCancel?.(); } catch { }
    this._reloadWord?.(); const word = this._reloadWord = this._reopenForce ? this._beginHistoryLoad(t('Loading messages…')) : null;   // its pages are refused till the answer: a wheel that brings nothing has its word (主开发 r16897 (2a))
    this._historyReloadCancel = this.ws.request(Object.assign({}, spec, { askId }, looked, askedAgain(this, press), pageSeen(this._suspended, typeof document !== 'undefined' ? document.visibilityState : null) ? { seen: true } : {}), (msg) => {   // E4 line 6 (r9600, law a): the word at this send
      if (msg.sessionId !== sid) return;   // its OWN answer only (one socket, every window)
      if (msg.askId != null && msg.askId !== askId) return;   // …and of THIS ask: an earlier one's answer, read before what this one asks about, or another window's of the same id (B-1309 step A)
      if (msg.type === 'error' || msg.type === 'attached' || this._disposed) word?.();
      if (msg.type === 'error') { this._reaskEvent({ type: 'not-loaded', code: code(), info: later() }); return true; }
      if (this._disposed) return true;
      if (msg.type !== 'attached') return false;
      // E8 (b), r12651 b3: the mark of the read this slab is drawn from is noted ONLY where the slab was replaced (_reloadViewSlab; an
      // answer that keeps the old slab keeps its mark); b1 + 主开发 r12741 F3: the reload's ANSWER lets the once-mark go, the slab replaced
      // or not (an answer holding no messages that is not «not loaded» replaces nothing) — a later refusal of the mark it left is SAID,
      // the plain line with a way to try again, never a silent dead window; a «not loaded» answer that kept the slab keeps it: its own
      // re-ask goes on, and that reload's answer lets it go
      // B-1309 step A3: another file that draws no card is another file all the same — the old one's cards and mark go
      if ((this._copyMoved === true || this._copyStands === null) && !msg.messages?.length && (!msg.historyNotLoaded || msg.residentMark) && !msg.historyNotFound) { if (this._messages?.length) this._reloadViewSlab({ ...msg, messages: [] }); else { this._slabGoes(true); this._noteResidentMark(msg); } }
      const replaced = !!(msg.messages?.length && this._reloadViewSlab(msg));
      if (replaced || !msg.historyNotLoaded) this._residentMovedFor = null;
      if (!msg.messages?.length && !msg.historyNotLoaded && !this._messages?.length && (msg.ownCopy || this._ownCopy || (!this._saidEmpty && readerKindOf(this._historyLastInfo) === 'own-copy'))) this._sayEmpty(msg);   // row B-333c: of what VibeSpace kept a second answer, that there is nothing or that it cannot be read, is one as the first is
      this._reopenForce = false;   // r10016 R5: one press, one forced redraw
      if (msg.historyNotLoaded) this._sayHistoryNotLoaded(msg.historyNotLoaded, { again: true, info: msg.historyNotLoadedInfo || null });
      else { this._historyLoadedNow(msg); this._noteCopyStands(msg); }   // B-a60e (r2439 (2))
      return true;
    }, { isAlive: () => !this._disposed, timeoutMs: 20000, onTimeout: () => { word?.(); this._reaskEvent({ type: 'not-loaded', code: code(), info: later() }); }, resend: true });
  }
  /** a page or a jump still out was asked by places that count another list now: its answer is dropped */
  _placesVoid() { this._windowGen = (this._windowGen || 0) + 1; this._residentGen = (this._residentGen || 0) + 1; }
  /** the slab a reload replaces goes, and with it every place in it; where the window is drawn from ANOTHER file now (B-1309 step A) nothing of
   *  the old one's lines, start or map stays */
  _slabGoes(moved = this._copyMoved === true) {
    this._placesVoid(); this._ofAgent = false;
    this._saidEmpty = false;
    this._listOther = false;
    if (moved) { this._copyMoved = false; this._forgetCopy?.(); }
  }
  /** a view-only window's re-asked slab REPLACES the one it drew (never added under it) — unless it is still the copy drawn: «not
   *  loaded» again over the same total, or the tail it holds already (where a person paged or jumped to stays as it is) */
  _reloadViewSlab(msg) {
    const ms = msg.messages, cur = this._messages || [], off = cur.length - ms.length, total = msg.totalCount || ms.length;
    const moved = this._copyMoved === true || this._copyStands === null, force = this._reopenForce === true || moved; this._reopenForce = false;
    if (msg.historyNotLoaded && this._total === total && !(moved && msg.residentMark)) return false;   // 主开发 r10339 (6): the press too (row B-422c: never a view replaced by a shorter one); another file's cards under a mark, nobody having looked, are replaced
    if (!force) {   // 主开发 r10016 R5: the row's press redraws even the slab drawn
    if (off >= 0 && this._total === total && (msg.ownCopy || false) === (this._ownCopy || false) && ms.every((m, i) => cur[off + i]?.id === m?.id)) { if (!this._residentMark) this._noteResidentMark(msg); return false; }   // (a copy drawn with no mark gets it now)
    }
    if (moved) this._copyMoved = true;   // till the old slab goes, however long this answer waits and whatever its own words settle meanwhile
    if (this._resetPending) { clearTimeout(this._resetTimer); this._resetTimer = this._resetPending = this._resetQueue = null; this._resetOverflow = false; }   // the session ended while its own answer waited: this one is newer
    if (!this._holdPicture?.(msg, () => this._layViewSlab(msg))) this._layViewSlab(msg);   // a reader's own page is asked for first (src/lib/chat-picture.js)
    return true;
  }
  /** the RESET's road (_fullViewReset): every row it drew goes — a record drawn as a system row too (a peer message, a hook note, a
   *  compaction notice) — and the page's own lines are said again after the slab (the «not loaded» one by the caller). */
  _layViewSlab(msg) {
    this._takePlace?.();   // where the reader stands and what they had open, before the cards go (src/lib/chat-place.js)
    this._messageList.querySelectorAll('.chat-msg, .chat-msg-system').forEach(el => { if (!this._placeKeeps?.(el)) el.remove(); });
    this._slabGoes(); this._ofAgent = msg.byAgent === true;
    this._gapRedraws = (this._gapRedraws || 0) + 1; this._resetGapAfterJump(); this._forgetResident?.(); this._search?.placesGone?.(); this._elements.clear(); this._renderedMsgIds.clear(); this._messages = []; this._newMsgCount = 0;   // r10016: counted; the start forgotten (主开发 r16897 (2a1)), and what a search found: a view's slab is another reading
    this._noteResidentMark(msg);   // E8 (b), r12651 b3: the slab IS replaced — its read's mark, noted before the draw (the draw's minimap ask carries it)
    this.loadHistory(msg.messages, msg.totalCount, false, { chatStatus: msg.chatStatus, ownCopy: msg.ownCopy });
    if (this._rescueNoteSaid) this._renderers.appendSystem(t('The session is no longer running — showing saved history.')); this._spendPlace?.(msg);   // the reader's place (src/lib/chat-place.js)
  }
  /** the view request of this window's own conversation (its ids) — for a re-ask of a window whose session ended; never a sub-agent's
   *  viewer (its ids fall back to the PARENT's) nor a placeholder `sess-N` (no transcript) */
  _viewSpecOfIds() {
    if (this.sessionId.startsWith('sub-')) return null;
    const ids = this._getSessionIds() || {}, bsid = ids.backendSessionId;
    if (!bsid || /^sess-\d/.test(bsid)) return null;
    const backend = ids.backend || 'claude';
    return { type: 'attach', sessionId: viewIdFor(backend, bsid), viewOnly: true, backend, slab: this._attachSlabHint(), backendSessionId: bsid, claudeSessionId: legacyIdFor(backend, bsid) ?? undefined, host: ids.host || undefined, cwd: ids.cwd || '', name: this.winInfo?.title || '' };
  }

  /** row B-0577: the probe for its earlier messages, refused to the window by itself: owed to its person as the history is (_oweLook) */
  _oweProbe(opts) { owe(this.winInfo, 'probe', () => { if (!this._disposed) { this._gapProbeFailed = null; this._initGapMinimap(opts); } }); }

  // ── Whole-conversation minimap for gapped (huge) sessions ──
  // Fetch the full-file user-turn map (TIME coordinates) and switch the
  // minimap to full-extent mode so the scrollbar reflects the entire session,
  // not just the loaded head+tail window.
  async _initGapMinimap({ press = false, mapOnly = false, again = false } = {}) {   // r15270 (4): `again` — asked over the map that stands (chat-view-seek _lineByMap): an ask that fails leaves it, its file and its probe's word as they were   // r9822: `mapOnly` — the map asked again (a jump refused on a moved file): the window's start is not this probe's to move   // r8097 (1): `press` — a person's Retry: the hub asks the machine (never its throttle)
    // NEVER for subagent viewers (2.233.2, real report "agent日志前面有好多
    // 父会话历史"): _getSessionIds() resolves a sub- viewer to its PARENT
    // session, so the gap probe hits the parent's huge transcript, installs
    // the seek sentinel, and scrolling up loads PARENT slabs above the
    // agent's own log — real parent records rendered as if the agent did
    // them. Same capability class as _canPaginate.
    if (!this._canPaginate) return;
    if (this._gapMinimapActive && !again) return;
    // 主开发 r10016 (a): a probe in flight blocks another only while its RECORD stands — a redraw's forget made it stale (its answer writes
    // nothing: a gone window's start never seeds the new one). A stand-in view that keeps no record (test-history-search reads this
    // method out of the tree) is read by its `?.` calls, as the teleport's (r10016's stand-in cure, 3e368f2a5)
    const still = (r, o) => !this._askStill || this._askStill(r, o);
    if (this._gapMinimapLoading && still(this._gapMinimapLoading, { jumps: false })) return;
    const rec = this._askRecord?.('probe') || { door: 'probe' };
    this._gapMinimapLoading = rec;
    let probeDone, crossed = false; this._gapMinimapWait = new Promise((res) => { probeDone = res; });   // 主开发 r10339 (5): a probe in flight can be waited for (a refused jump's outcome waits for it)
    try {
      const base = this._gapQueryBase();
      if (!base) return;
      const r = await this._gapFetch(`/api/session-history-gap?${base}&fullturnmap=1${this._gapSidQ()}${press ? '&press=1' : ''}`);
      if (!still(rec, { jumps: false })) { crossed = true; this._trace?.('probe:stale', {}); return; }   // r10016 (a): a redraw / forget crossed it — nothing written
      // A FAILED probe must not latch: _gapMinimapActive stays false, so the
      // next caller re-probes instead of leaving a huge session without its
      // whole-conversation minimap + seek sentinel forever.
      const data = r.ok ? r.data : null; if (data && this._forkPoint) this._cutAtFork(this._getSessionIds().backendSessionId, data);
      // E1 (r7081): a FAILED probe latches its CAUSE (a code word) — the wheel at the top then draws the retry row with it, never
      // «No earlier messages»; an answered probe (a gap or none) clears it
      if (r.ok || !again) this._gapProbeFailed = r.ok ? null : { code: r.code || null };
      if (r.ok && this._historyStatusAbout === 'start') this._hideHistoryStatus();   // it came after all (_awaitStart)
      if (r.own && r.code === 'device-not-looked') this._oweProbe({ mapOnly, again });
      // E5 commit 3 (lane bl-chat-c, 主开发 r9267 (4)): a fold that judged NO turn but left lines unjudged takes the same road — its map is
      // those lines drawn «not known», never an absent map (an answer with neither returns as before)
      if (this._disposed || !(data?.fullTurns?.length || data?.unjudged?.lines?.length)) return;
      this._gapMinimapActive = true; this._gapMapDraws = (this._gapMapDraws || 0) + 1;   // counted: an ask made again reads by it whether the map was drawn (_lineByMap)
      if (!mapOnly) { this._gapBounds = { tailStartLine: this._historyFloor ? this._ownStart(data.tailStartLine) : data.tailStartLine, totalLines: data.totalLines, stamped: data.ceiling === 'stamp' }; this._gapStartFile = data.file || null; }   // r9822 MUST ONE: the road's mark is seeded from the file its start came from
      this._gapMapFile = data.file || null;   // E7 step two (主开发 r9479 (4)): the map's lines are lines of THIS file — a jump carries its mark back
      this._convoLastTs = data.lastTs; // newest real turn ts — anything past it in a
                                       // seek-loaded slab is a Date.now() fallback
      this._chatMinimap.renderFullExtent({ fullTurns: data.fullTurns, firstTs: data.firstTs, lastTs: data.lastTs, unjudged: data.unjudged });   // E5 commit 3: the lines no road could judge (src/routes/sessions.js sends the fold's `unjudged`), drawn not known
      // Huge session: the server sent tail-ONLY (no head, no seam marker). Install
      // an invisible sentinel above the tail so scrolling up seek-loads the whole
      // earlier history as one continuous virtual list (down to line 0).
      if (!this._atStart) this._installSeekSentinel();
      this._reportVisibleTsRange();
    } finally {
      if (this._gapMinimapLoading === rec) this._gapMinimapLoading = false;
      probeDone(); if (crossed && !this._gapMinimapLoading) this._startWait?.end(); else this._startWait?.look();   // a notch at the top may wait for it (_awaitStart): an answer of the list before knows nothing, and the redraw it was crossed by is on its way
    }
  }

  // Report the visible viewport's time span to the minimap thumb. Uses
  // getBoundingClientRect for ACCURATE on-screen detection — offsetTop is
  // content-visibility-estimated for off-screen elements, so a far-below live
  // message could read as "visible" and yank the thumb to the recent end. Takes
  // min/max ts (not DOM-first/last) so a stray element can't invert the range.
  // The whole loop forces just ONE reflow (first rect read), then cheap reads.
  

  

  // Minimap click/drag in time mode: jump to a turn at file `line`. Teleports
  // to a seek-loaded slab around that absolute line, then scrolls to nearest ts.
  

  // Center an element with iterative convergence: after a teleport loads a big
  // slab, content-visibility computes real heights over several frames and a
  // single scrollTop set drifts. Re-center over ~12 frames until stable. Holds
  // the programmatic-scroll guard so auto-load doesn't fire mid-scroll.
  

  // Teleport: replace the whole view with a read-only slab seek-loaded around an
  // ABSOLUTE file line (whole=1, so it works in the tail region too and is immune
  // to the live tail sliding). Scrolling up continues seeking older by line; the
  // scroll-to-bottom button returns to the live/registered tail. This is the one
  // jump primitive — search + minimap both go through it, so there is no
  // normalized-index drift regardless of session size or live growth.
  

  // ── Full-file search support (huge sessions) ──
  // Jump to a search match given file-line + ts. Teleports to a slab around the
  // absolute line, then returns the DOM element nearest the match (by ts) so the
  // caller can expand + highlight it.
  

  // Find the loaded gap-slab element at (or nearest before) a file line.
  // Only accepts a hit when the line actually falls inside the loaded span —
  // otherwise the nearest-below element could be a whole slab away.
  _gapElForLine(line) {
    let best = null, bestLine = -1, maxLine = -1;
    for (const el of this._messageList.querySelectorAll('.chat-gap-msg[data-line]')) {
      const l = Number(el.dataset.line);
      if (!Number.isFinite(l)) continue;
      if (l > maxLine) maxLine = l;
      if (l <= line && l > bestLine) { best = el; bestLine = l; }
    }
    if (!best) return null;
    // In-span: either something at/after the target exists, or the gap between
    // the best match and the target is small (non-rendering records only)
    if (maxLine >= line || line - bestLine <= 50) return best;
    return null;
  }

  _nearestElByTs(ts) {
    let best = null, bestDiff = Infinity;
    for (const el of this._messageList.querySelectorAll('.chat-msg')) {
      const ets = Number(el.dataset.ts) || this._tsOfRenderedEl(el);
      if (!ets) continue;
      const d = Math.abs(ets - ts);
      if (d < bestDiff) { bestDiff = d; best = el; }
    }
    return best;
  }

  // Scroll to the rendered message nearest `ts`. Returns true if a match within
  // `tolMs` was found (Infinity = always scroll to the closest rendered).
  

  // Load messages at the bottom (when scrolling back down after trimming)
  async _extendBottom(count = 50, { quiet = false } = {}) {
    if (this._suspended) return; // hidden-desktop window: no paging (inc-mtd1d0ft)
    if (this._loading || this._windowEnd >= this._total || this._copyStands === null) return;
    if (this._picture && this._pictureStops()) return;   // as _extendTop
    if (this._endsBelowFloor()) return this._stepDown({ quiet });   // the list let go of what follows this window: by its lines, or to the newest (src/lib/chat-floor.js)
    this._loading = true;
    let rose = false, gen0 = null;   // `rose`: …it did while the page was on its way
    const endLoad = this._beginHistoryLoad(t('Loading messages…'));
    try {
      // GROW BY HEIGHT, DOWNWARD (inc-mubvu3a4-x8sb): the mirror of _extendTop's
      // loop — while the content rendered BELOW the viewport is shorter than one
      // viewport and newer history remains, keep loading inside this one span,
      // so a downward gesture through folded history lands once too.
      let slab = count, passes = 0;
      for (;;) {
      const from = this._windowEnd, asked = Math.min(this._total, from + slab);
      const gen = gen0 = this._windowGen;
      // finally resets _loading even if the fetch rejects — else pagination locks.
      const page = await this._fetchMessages(from, asked - from, { quietRefusal: quiet }), msgs = page.at === from ? page.messages : [];   // one that begins later than the window ends is not laid on: what lies between is in no list
      if (page.at > from && gen === this._windowGen && this._endsBelowFloor()) { rose = true; break; }
      const end = Math.max(from, Math.min(this._total, from + msgs.length));   // what came, as the page up; never past the count the answer said, nor back above the cards that are drawn
      if (this._windowMoved(gen, 'bottom', end)) break;

      const list = this._messageList;
      const stood = new Set(list.children);   // (one of them may go, as its new one comes: _cameBack)
      this._loadingHistory = true;
      for (const msg of msgs) this._onCreateMessage(msg);
      this._loadingHistory = false;
      this._windowEnd = end;
      // measured heights for the appended cards (see _extendTop)
      const fresh = [];
      for (const el of list.children) if (!stood.has(el) && el.classList.contains('chat-msg')) fresh.push(el);
      this._reserveFreshHeights(fresh);

      // FOLD FIRST, then the trim, then the fold again if it removed anything —
      // the order _extendTop keeps since 2.369.129. This side ran the trim on
      // the tall UNFOLDED slab (the owner's `trimTop removed:351 anchored:false
      // sh 2584→1423`) and the fold then collapsed what was left.
      this._updateRuns();
      { const before = this._windowStart; this._trimTop(); if (this._windowStart !== before) this._updateRuns(); }
      // the carried wheel-down notch (see the wheel handler / _extendTop — the
      // rest a pass had no room for rides into the next pass here too)
      this._applyWheelCarry('down', 'extendBottom:carry', { keepRest: true });
      const below = Math.round(list.scrollHeight - list.scrollTop - list.clientHeight); // content rendered BELOW the viewport
      this._lastStructuralAt = Date.now(); this._lastStructuralDir = 'down'; this._trace('extendBottom', { we: end, n: msgs.length, st: Math.round(list.scrollTop), sh: list.scrollHeight, ch: list.clientHeight, below, pass: passes + 1 });
      this._scheduleAxSync('extendBottom');
      // Newly rendered messages need the search highlight re-applied
      if (this._search?.hasHighlight) this._search.applyHighlightLayer();
      passes++;
      if (end < asked && end < this._total) { if (!quiet) this._showHistoryStatus(t('Couldn\'t load more messages'), { kind: 'error', about: 'below', retry: () => this._extendBottom(count) }); break; }   // …said, as the page up
      this._edgeWhole?.('below');
      const short = below < list.clientHeight;
      if (!short || this._windowEnd >= this._total || passes >= FOLD_GROW_PASSES || !msgs.length) { if (passes > 1) this._trace('extendBottom:grown', { passes, we: this._windowEnd, below, sh: list.scrollHeight, ch: list.clientHeight }); break; }
      slab = Math.min(200, slab * 2);
      }
      this._atEndAgain?.();   // read down to the end
    } catch (e) {
      if (e?.code === 'resident-moved') return;   // E8 (b): the view is drawn again from the read that stands (_residentMoved) — no error row
      if (e?.code === HISTORY_FLOOR && e.known && gen0 === this._windowGen && this._endsBelowFloor()) { rose = true; return; }
      // Same silent class as _extendTop: the scroll handler never awaits this.
      if (!quiet) this._showHistoryStatus(t('Couldn\'t load more messages'), {
        kind: 'error', about: 'below',
        retry: () => this._extendBottom(count),
      });
      try { track('event', 'chat-extend-bottom-failed', String(e?.message || e).slice(0, 120)); } catch {}
    } finally {
      endLoad();
      let went = false;
      if (rose && !this._disposed) { this._loading = false; went = await this._stepDown({ quiet }); if (!went) this._loading = true; }   // cut meanwhile: the same step goes on, and the lock is its own
      if (!went) { this._dropWheelCarry('down', 'extendBottom:end'); setTimeout(() => this._liftLoadLock(), 300); }
    }
  }

  // ── THE TRIMS: one implementation, two edges (inc-mubvu3a4-x8sb) ──────────
  // A trim removes rendered cards OUTSIDE THE KEEP ZONE — the viewport plus
  // TRIM_KEEP_VIEWPORTS above its top edge and below its bottom edge — and
  // never inside it, whatever the card count. History of the rule: with
  // semantic collapse folding whole tool runs, 150 rendered messages can be a
  // couple of run headers (inc-mtajy6wr, "上翻的时候出现大量白屏": the fixed cap
  // removed the only visible content and every wheel tick teleported 50
  // messages through fold-space on a white screen); at the raised bound the
  // same thing happened on a session of thousands of consecutive tool calls
  // (inc-mub8xwrb-z57x, 2.369.129: "跳到上面一页的最顶部" + a frozen Chrome), so
  // 2.369.129 refused any trim under three viewports. That gate measured the
  // WHOLE window — including the resolved content it was about to remove —
  // and then removed BY COUNT: on the owner's 976 MB compact-mode session
  // (inc-mubvu3a4-x8sb) `trimBottom n:400 removed:250 sh:2851 sh2:972` took the
  // anchor with it (`anchorLost {why:removed}`), the delta fallback clamped
  // scrollTop to 0 and the grow loop refilled and trimmed again, five to eight
  // passes per wheel notch. By HEIGHT the invariants are structural: a trim
  // cannot move the viewport (everything it removes is at least a viewport
  // away from it) and cannot undo a grow loop's landing (the loop's target is
  // one viewport in the paging direction; the zone keeps one). TRIM_SOFT_CARDS
  // is a target, not a rule; FOLD_DOM_CEILING is the one hard bound and
  // removes past the zone — folded members are display:none, so that costs
  // nothing on screen. Gap messages (.chat-gap-msg) are outside the window
  // accounting and are never touched here (chat-view-seek's own trim keeps
  // the same zone).
  _trimEdge(side) {
    const list = this._messageList;
    if (!list) return 0;
    // :scope > — a bare '.chat-msg' can match an element NESTED inside a card
    const els = [...list.querySelectorAll(':scope > .chat-msg:not(.chat-gap-msg)')].filter((el) => !this._placeKeeps?.(el));   // a question kept through a redraw is not of this list yet (src/lib/chat-place.js): counted, it would go first, and its name with it
    if (els.length <= TRIM_SOFT_CARDS) return 0;
    const ch = list.clientHeight, st = list.scrollTop, shBefore = list.scrollHeight;
    const zone = this._keepZone();
    const pos = this._cardPositions(els);
    const must = Math.max(0, els.length - FOLD_DOM_CEILING); // past the hard bound: removed regardless of the zone
    let n = 0;
    if (side === 'bottom') {
      for (let i = els.length - 1; i >= 0 && els.length - n > TRIM_SOFT_CARDS; i--) { if (n >= must && pos[i].top < zone.bottom) break; n++; }
    } else {
      for (let i = 0; i < els.length && els.length - n > TRIM_SOFT_CARDS; i++) { if (n >= must && pos[i].bottom > zone.top) break; n++; }
    }
    if (must) this._trace('foldCeiling', { side, n: els.length, forced: must });
    if (!n) { this._trace('trimSkipZone', { side, n: els.length, st: Math.round(st), sh: shBefore, ch }); return 0; }
    const removedIds = new Set(), stood = side === 'top' && this._stoodAt?.from === this._windowStart ? this._stoodAt : null;
    // ONE RELEASE for both roads (lane needs-card-tail r4 — the cut took a record drawn as nothing out of _messages but kept
    // its id in _renderedMsgIds: paged back over, _onCreateMessage refused it, the window held one record fewer than its
    // bounds and the next trim moved them one short — a drawn record never fetched again, one round trip later)
    const release = (id) => { if (!id) return; this._elements.delete(id); this._renderedMsgIds.delete(id); removedIds.add(id); };
    const drop = (el) => { release(el.dataset.msgId); el.remove(); };
    let anchored = null;
    // THE WINDOW'S RECORDS ARE THE WINDOW (lane needs-card-tail r3): a record drawn as nothing has no element to drop, so the
    // record list is cut where the elements were (display order) — none lingers from the trimmed range (an unknown-record
    // notice left past the window's end put every ask filed below it on the window's last record) — and the bounds move by
    // the records cut (by the elements alone they claimed a record the window no longer holds: a hole the next page skipped)
    const cut = () => {
      const ms = Array.isArray(this._messages) ? this._messages : [];
      const ks = []; ms.forEach((m, k) => { if (m && removedIds.has(m.id)) ks.push(k); });
      if (!ks.length) return n;
      const held = (m) => !!m && !removedIds.has(m.id) && this._elements.has(m.id); // past the cut and still drawn: kept
      const kept = side === 'bottom' ? [...ms.slice(0, ks[0]), ...ms.slice(ks[0]).filter(held)] : [...ms.slice(0, ks[ks.length - 1] + 1).filter(held), ...ms.slice(ks[ks.length - 1] + 1)];
      const stays = new Set(kept);
      for (const m of ms) if (m && !stays.has(m)) release(m.id); // every record cut is released as an element is (r4)
      this._messages = kept;
      return Math.max(n, ms.length - kept.length);
    };
    if (side === 'bottom') {
      this._noteShown?.();   // B-437e: what stands last is noted while the window still ends there
      for (let i = els.length - 1; i >= els.length - n; i--) drop(els[i]);
      this._windowEnd -= cut();
      this._setPinned(false, 'trimBottom'); // the rendered window no longer ends at the live tail (reached only unpinned: a pinned _extendTop never trims — trimSkipPinned)
    } else {
      // Element-anchored ABSOLUTE restore (2.229.1, forensics-confirmed): the
      // old relative `scrollTop -= (before - after)` double-compensated with
      // the browser's NATIVE scroll anchoring, which reacts to the same
      // removals with its own adjustment — the two fought in ±4000px
      // oscillations. An absolute anchor restore converges no matter what the
      // browser did in between. Delta math survives only as the anchorless
      // fallback (empty/near-top viewport).
      // A GAP SLAB LIVES ONLY DIRECTLY ABOVE MESSAGE 0 (verifier r1): the
      // window leaving windowStart 0 here (paging down / the pinned live path)
      // drops the seek slab with the same removal — outside the zone by
      // construction (it sits above the cards this trim removes) and inside
      // the same anchored section, so the viewport does not move.
      const leavesZero = !this._teleported && this._windowStart <= this._floorAt();
      anchored = this._withViewportAnchor(() => { for (let i = 0; i < n; i++) drop(els[i]); if (leavesZero) this._dropGapSlab('trimTop', zone); });
      this._windowStart += cut();
    }
    this._connNotice?.dropStranded(side); // outside the cards a connection notice belongs to no window (never counted above: it is no card)
    // DECISION INPUTS (inc-mubvu3a4-x8sb): the height the trim read, what it
    // left behind, the viewport and the zone — `removed` alone could not show
    // a trim eating the landing the grow loop had just made.
    this._lastStructuralAt = Date.now(); this._lastStructuralDir = side === 'bottom' ? 'up' : 'down';
    this._trace(side === 'bottom' ? 'trimBottom' : 'trimTop', { removed: n, n: els.length, anchored, sh: shBefore, sh2: list.scrollHeight, ch, st: Math.round(st), st2: Math.round(list.scrollTop), zone: [Math.round(zone.top), Math.round(zone.bottom)] });
    if (side === 'top' && !anchored) {
      this._traceExpect('trimTop:delta');
      list.scrollTop -= (shBefore - list.scrollHeight);
    }
    if (stood) this._stoodAt = { at: stood.at + list.scrollTop - st, from: this._windowStart };   // where the end was, among the cards that stay (_wentUp)
    this._scheduleAxSync(side === 'bottom' ? 'trimBottom' : 'trimTop');
    return n;
  }
  /** Drop every loaded gap card (`.chat-gap-msg`, outside the window's
   *  accounting) and rewind the seek sentinel, so the next exhaustion of the
   *  registered tail re-seeks from where it begins (chat-floor.js _olderFrom). Refused — and said — when
   *  a gap card still touches the keep zone (cannot happen from the top trim:
   *  the slab sits above the cards it just removed). A slab fetch in flight
   *  lands on a different epoch and is discarded by `_loadEarlierGap`. */
  _dropGapSlab(why, zone) {
    const list = this._messageList;
    const els = list.querySelectorAll(':scope > .chat-gap-msg');
    if (!els.length) { this._forgetOlder(); return 0; }   // no card of them is drawn: how far they were read was said of the window that is no more
    if (zone) { const pos = this._cardPositions(els); if (pos[pos.length - 1].bottom > zone.top) { this._trace('gapDrop:skip', { why, n: els.length }); if (this._atStart) this._forgetOlder({ line: 0, anchor: els[0] }); return 0; } }   // they stay, read to the first line; what went below them is there to be read again
    this._stopGapSettle?.('gapDrop');   // 主开发 r2251: the slab's settle answers end with its rows
    for (const el of els) el.remove();
    this._forgetOlder();   // the older pages are gone: the road asks again from the window's first card
    // the slab's stable-heights regime ends with it (see _loadEarlierGap) — no
    // jump-target replay: this runs inside the trim's own anchored section
    if (!this._teleported) this._setStableHeights?.(false, { recenter: false, why: 'gapDrop' });
    this._trace('gapDrop', { why, n: els.length });
    return els.length;
  }
  /** Drop rendered cards beyond the keep zone BELOW the viewport (paging up). */
  _trimBottom() { return this._trimEdge('bottom'); }
  /** Drop rendered cards beyond the keep zone ABOVE the viewport (paging down / the pinned live path). */
  _trimTop() { return this._trimEdge('top'); }

  /** The reader's neighbourhood in scroll coordinates: the viewport plus
   *  TRIM_KEEP_VIEWPORTS above and below it. Every trim (window AND gap) keeps
   *  everything that touches it. */
  // ── THE READER'S BAND (docs/design-accessibility-tree.zh.md §3 row 1 / §8) ──
  // ONE derivation, ONE layout read: every row the list draws (a card, gap cards
  // too, and the head and foot of a run, open or closed: AX_ROWS) whose
  // span lies farther than AX_BAND_VIEWPORTS from the viewport is aria-hidden;
  // everything inside the band, the row holding the focus, and the last jump
  // target / search reveal (until the reader scrolls away from it; the head of a
  // closed run with it) are exposed. Runs after every landing
  // the paging machinery makes (extend / trim / gap slab / teleport / fold
  // pass) and AX_SYNC_DEBOUNCE_MS after the last scroll event, coalesced
  // through _scheduleAxSync — never mid-gesture inside an anchored section.
  // Under `accessibility.exposeChat === false` the whole list is aria-hidden
  // at birth (2.369.144, app.js applyAxExposure) and this pass has nothing to
  // decide. A suspended view (any hidden reason) skips — its geometry is
  // meaningless — and re-syncs on resume. aria-hidden changes no geometry
  // (a0 measured it), so the 2.369.142 paging invariants are untouched.
  // Gate: test-ax-budget ④ (the band on a 2,600-card gap slab, the growth
  // invariant, the neutered-copy control).
  _scheduleAxSync(why) {
    if (this._disposed || this._suspended) return;
    clearTimeout(this._axSyncTimer); clearTimeout(this._axSettleTimer);
    // NEVER MID-GESTURE: a held wheel at the list's edge fires notches without
    // scroll events (wheelTop / the carry), so the debounce alone could run the
    // pass — one forced layout read — between two notches of a landing gesture;
    // a pass whose input is younger than the debounce re-arms instead
    const inFlight = () => Date.now() - (this._lastUserScrollAt || 0) < AX_SYNC_DEBOUNCE_MS;
    this._axSyncTimer = setTimeout(() => {
      this._axSyncTimer = null;
      if (inFlight()) { this._scheduleAxSync(why); return; }
      requestAnimationFrame(() => { if (!this._disposed) this._syncAxExposure(why); });
      // the settle pass: superseded by any newer schedule, so a gesture still runs two passes at most
      this._axSettleTimer = setTimeout(() => {
        this._axSettleTimer = null;
        if (inFlight()) { this._scheduleAxSync(why); return; }
        requestAnimationFrame(() => { if (!this._disposed) this._syncAxExposure(why + ':settle'); });
      }, AX_SYNC_SETTLE_MS);
    }, AX_SYNC_DEBOUNCE_MS);
  }

  _syncAxExposure(why) {
    const list = this._messageList;
    if (!list || !list.isConnected || this._disposed || this._suspended) return;
    if (this.app?.settings?.get('accessibility.exposeChat') === false) return; // the list itself is aria-hidden: nothing per card to decide
    const els = list.querySelectorAll(AX_ROWS);
    if (!els.length) return;
    const ch = list.clientHeight, st = list.scrollTop;
    if (!ch) return; // not laid out (between birth and attach): decide nothing
    const top = st - ch * AX_BAND_VIEWPORTS, bottom = st + ch * (1 + AX_BAND_VIEWPORTS);
    const pos = this._cardPositions(els); // the one layout read
    const keep = new Set();
    // a folded card is kept with the head of its run: the head is what is drawn of it
    const keepCardOf = (el) => { const c = this._axCardOf(el), run = c && c.classList.contains('chat-run-collapsed') && (this._runs || []).find((r) => r.members.includes(c)); if (c) keep.add(c); if (run) keep.add(run.header); };
    const active = document.activeElement;
    if (active && list.contains(active)) keepCardOf(active);
    // the jump / reveal target stays exposed until the reader scrolls away from
    // it (the rule _setStableHeights already uses: a user scroll after the
    // landing ends the landing's claim) — test-ax-budget found the teleport's
    // target still exempt 2.5 viewports away after two wheel gestures
    const scrolledSince = (t) => (this._lastUserScrollAt || 0) > (t || 0);
    if (!scrolledSince(this._lastJumpAt)) keepCardOf(this._lastJumpTargetEl);
    if (!scrolledSince(this._axRevealAt)) keepCardOf(this._axRevealEl);
    let hidden = 0, changed = 0;
    for (let i = 0; i < els.length; i++) {
      const el = els[i];
      const out = (pos[i].bottom < top || pos[i].top > bottom) && !keep.has(el);
      const was = el.getAttribute('aria-hidden') === 'true';
      if (out) { hidden++; if (!was) { el.setAttribute('aria-hidden', 'true'); changed++; } }
      else if (was) { el.removeAttribute('aria-hidden'); changed++; }
    }
    this._axBand = { why, rows: els.length, hidden, changed, at: Date.now(), st: Math.round(st), ch, top: Math.round(top), bottom: Math.round(bottom) }; // the pass's own geometry (incident bundles, test-ax-budget)
    if (changed) this._trace('axBand', { why, n: els.length, hidden, changed, st: Math.round(st), ch });
  }

  /** A run's head and foot are made anew by every fold pass: a new one takes the band's word of the card it stands at (a pass
   *  comes before the next band, and a live turn makes passes without end). The band then judges it by its own place. */
  _axBornAt(row, card) { if (card?.getAttribute('aria-hidden') === 'true') row.setAttribute('aria-hidden', 'true'); }

  /** The band's unit holding `el`: the message list's direct child, a card or a run's head or foot
   *  (the element `_syncAxExposure` writes aria-hidden on), or null. */
  _axCardOf(el) {
    const list = this._messageList;
    let c = el && el.isConnected ? el : null;
    while (c && c.parentElement !== list) c = c.parentElement;
    return c && ['chat-msg', 'chat-run-header', 'chat-run-footer'].some((k) => c.classList.contains(k)) ? c : null;
  }

  _keepZone() {
    const list = this._messageList;
    const ch = list.clientHeight, st = list.scrollTop;
    return { top: st - ch * TRIM_KEEP_VIEWPORTS, bottom: st + ch * (1 + TRIM_KEEP_VIEWPORTS) };
  }

  /** Scroll-coordinate spans of the given list children, in document order.
   *  A folded card is display:none and reports offsetTop 0 — it sits at its run
   *  header, the nearest visible thing above it, so that is the span it takes
   *  (a member is conceptually AT its header; removing it moves no pixel). One
   *  layout pass, reads only, no writes in between. */
  _cardPositions(els) {
    const out = new Array(els.length);
    let i = 0, lastTop = 0, lastBottom = 0;
    for (const c of this._messageList.children) {
      const h = c.offsetHeight;
      if (h > 0 && c.offsetParent !== null) { lastTop = c.offsetTop; lastBottom = lastTop + h; }
      if (c === els[i]) { out[i++] = { top: lastTop, bottom: lastBottom }; if (i >= els.length) break; }
    }
    while (i < els.length) out[i++] = { top: lastTop, bottom: lastBottom }; // a detached candidate (cannot happen for :scope > children)
    return out;
  }

  /** MEASURED HEIGHTS FOR A FRESH SLAB (inc-mubvu3a4-x8sb): under
   *  content-visibility a card that has never been rendered is laid out at its
   *  80 px placeholder, so the landing and every trim decision were computed on
   *  estimates that changed after the paint (the owner's compact rows resolved
   *  to 14–20 px: `sh2 972 → sh 677`). Render the slab's cards once, right now
   *  (`contentVisibility: visible`), so the anchor restore and the zone see
   *  real geometry; the inline override comes off only once the card has LEFT
   *  the screen, its placeholder pinned to the height it had there — a live
   *  card since inc-mudv05ja-n5rv, a paging slab since B-1192 (a card whose
   *  override came off two frames later had NO remembered size — it never
   *  rendered under `content-visibility:auto` — so the release frame laid the
   *  whole slab out at 0 px: measured on the §1c fixture, a 407 px slab read
   *  10 px and scrollTop swung 562 → 168 → 562 in one landing). A MITIGATION,
   *  not an invariant (verifier r1 measured scrollHeight still drifting by a
   *  few hundred px after a landing — images arriving, fonts, late layout):
   *  the placeholders are resolved ONCE at insert; later drift is absorbed by
   *  the browser's scroll anchoring, which keeps the reader's card where it
   *  is. Folded members are display:none and cost nothing; a read-only view
   *  runs without c-v already. Gap slabs (chat-view-seek) reserve the same way. */
  _reserveFreshHeights(els, { live = false } = {}) {
    if (!els?.length || this._readOnly || this._container?.classList.contains('chat-no-content-visibility')) return;
    for (const el of els) el.style.contentVisibility = 'visible';
    // THE RE-LOCK FRAME (inc-mudv05ja-n5rv, measured in headless chrome): the
    // override used to be dropped two frames later wherever the card was, and
    // dropping it hands an ON-SCREEN card back to `content-visibility:auto` as a
    // NEW lock — every layout read before that frame's relevance check (the
    // pin's own scrollHeight read, the fold anchor, …) saw the card at 0 px
    // (a measured 197 → 0 → 197; the scrollTop clamp it causes is real). So the
    // override stays while the card is on or near the screen and comes off only
    // once it has LEFT (an IntersectionObserver per view and kind), its
    // placeholder pinned to the height it last had there.
    // A PAGING SLAB IS HELD TOO (B-1192): the downward slab lands at the DOM's
    // bottom, on screen, and its two-frame release re-locked those cards in
    // view (a 0 px card at the viewport's bottom edge, measured under a 3-frame
    // stall — test-chat-paging §4e). Only the slab cards within half a viewport
    // of it are held (CV_HOLD_SLAB_NEAR), until they leave that band; the rest
    // are released on the old schedule. Released off screen, a card's release
    // frame still reads its lock size (the pin does not change that frame: a
    // 312 px card read 232 px with `auto 312px`, `312px` and no pin alike),
    // which scroll anchoring absorbs off screen.
    const io = this._cvHoldIO(live ? 'live' : 'slab');
    // A SLAB releases its OFF-screen cards on the old schedule: only the cards
    // near the viewport go to the observer, and which ones is read in the FIRST
    // frame's callback (that frame lays the slab out anyway).
    if (!live && io) requestAnimationFrame(() => {
      if (this._disposed) return;
      const lr = this._messageList.getBoundingClientRect(), m = lr.height * CV_HOLD_SLAB_NEAR;
      // a GAP card (the seek slab's) is never held: measured on test-ax-budget's
      // teleported view, five held gap cards alone raised the band's
      // non-ignored nodes 652 → 1,311 after the first slab (④c; releasing the
      // same five restored 652 exactly) — and a non-teleported gap slab runs
      // with content-visibility off anyway
      const near = els.map((el) => { if (el.classList.contains('chat-gap-msg')) return false; const r = el.getBoundingClientRect(); return (r.width > 0 || r.height > 0) && r.bottom > lr.top - m && r.top < lr.bottom + m; });
      requestAnimationFrame(() => {
        if (this._disposed) return;
        els.forEach((el, i) => {
          if (el.style.contentVisibility !== 'visible') return;
          if (near[i]) io.observe(el); else el.style.contentVisibility = '';
        });
      });
    });
    else requestAnimationFrame(() => requestAnimationFrame(() => {
      if (this._disposed) return;
      for (const el of els) {
        if (el.style.contentVisibility !== 'visible') continue;
        if (io) io.observe(el); else el.style.contentVisibility = '';
      }
    }));
  }

  /** The fresh-height reservation's release observer for one KIND ('live' |
   *  'slab'), created once per view (disposed with it): an override comes off
   *  once its card is no longer intersecting the list + the kind's margin. */
  _cvHoldIO(kind) {
    if (typeof IntersectionObserver !== 'function') return null;
    const key = kind === 'live' ? '_cvReleaseIO' : '_cvSlabIO';
    if (this[key]) return this[key];
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) continue;
        const el = e.target;
        io.unobserve(el);
        if (el.style.contentVisibility !== 'visible') continue;
        const h = e.boundingClientRect?.height || 0;
        if (h > 0) el.style.containIntrinsicSize = `auto ${Math.round(h)}px`;
        el.style.contentVisibility = '';
      }
    }, { root: this._messageList, rootMargin: kind === 'live' ? CV_HOLD_LIVE_MARGIN : CV_HOLD_SLAB_MARGIN });
    this[key] = io;
    return io;
  }

  /** THE SCROLL HANDLER'S RE-PIN, ONE DECISION (2.369.167 r1, the Actions
   *  mirror's fold-leg red): `'repin'` | `'skip'` | null. A window whose whole
   *  rendered height is within the 50 px band of one viewport is "at the live
   *  tail" at EVERY scrollTop, so the scroll the wheel-up itself produced (its
   *  native scroll to 0) re-pinned the view the wheel handler had just unpinned —
   *  and _extendTop's grow loop reads the pin as "the live tail owns this view":
   *  it stopped after ONE slab and re-tailed (measured on the fold transcript
   *  with the list 25 px short of its content: `wheelTop repin(we 1539/1539)
   *  trimSkipPinned pinnedRetail`, one 50-record slab = 48 px, the window left
   *  1.17 viewports tall; the runner's fonts set that slab under the band where
   *  this box's did not — the whole difference between green here and red
   *  there). While an upward page is in flight (`_extendingTop`, raised and
   *  dropped by _extendTop itself) the reader has said where they are going:
   *  no re-pin; the landing's carried notch moves them out of the band, and a
   *  later scroll re-pins honestly. That holds in band 0 too (a list TALLER
   *  than its window, no scroll range) only because a grow loop's pass keeps
   *  the part of the carry it had no room for (_applyWheelCarry keepRest,
   *  r1b): consumed at the first, room-less pass, the loop landed at the very
   *  bottom and the landing's own scroll — after this flag drops — re-pinned.
   *  A notch smaller than the 50 px band that PAGED still lands inside it and
   *  re-pins (the tail's own hysteresis). One that left the live tail by itself
   *  does not: `_leftEnd` (_letsGo, _handAtEnd).
   *  Gates: test-chat-trim-guard ⑧/⑨ (unit + the loop) and test-chat-paging
   *  §4b (the constructed bands + their controls). */
  _repinVerdict(atTail) {
    if (!atTail || this._pinned) return null;
    return this._extendingTop ? 'skip' : this._leftEnd ? null : 'repin';
  }

  /** PINNED ⇔ THE RENDERED WINDOW ENDS AT THE LIVE TAIL (inc-mubvu3a4-x8sb, H2).
   *  `scrollHeight − scrollTop − clientHeight < 50` says "at the bottom of the
   *  DOM", and after an upward page the DOM's bottom is the middle of history:
   *  a down-fling reached it, the view re-pinned at `we 1851 of 3201`, and the
   *  pinned auto-follow (pageDown needs no input while pinned, `pinnedRetail`,
   *  the pinned extendBottom chain) walked the reader to the tail —
   *  "往下又直接跳到底部". A teleported view has no live window at all. */
  _atLiveTail(scrollTop, scrollHeight, clientHeight) {
    return !this._teleported && this._windowEnd >= this._total && scrollHeight - scrollTop - clientHeight < 50;
  }

  /** THE PIN CHANGES IN ONE PLACE, AND SAYS WHY (inc-mvl02dkn-gop0). Fifteen sites used to assign `_pinned` bare and
   *  only the scroll handler's unpin left a trace — the owner's capture lost its pin with no `unpin` anywhere in 300
   *  events (a wheel-up at the top of a one-screen view cleared it silently). Every change is now an intent with a
   *  reason, traced `pin` / `unpin` {why} (test-chat-scroll's census: this setter holds the ONE assignment). Pinned
   *  means following the live tail, so pinning clears the new-message count and hides ↓; unpinning re-decides ↓
   *  (_syncScrollBtn). Returns whether the pin changed. */
  _setPinned(v, why, extra) {
    const on = !!v;
    if (on && this._scrollBtn) { this._scrollBtn.classList.add('hidden'); if (this._newMsgCount) this._scrollBtn.textContent = '\u2193'; } // the count's badge leaves with the count
    if (on) this._newMsgCount = this._endAsked = 0;   // (…and who asked for the end has it: chat-place.js _followsEnd)
    if (on) this._leftEnd = false;
    const turns = this._pinned !== on, list = this._messageList;
    if (on || turns) { this._stoodAt = null; if (list?.clientHeight > 0) this._noteStood(list.scrollTop, list.scrollHeight - list.scrollTop - list.clientHeight); }   // wherever it is set, 30 px short of the end too, on already (a run folded from its bar) or not, and as it goes off: the place of an earlier stay would hold who turns round here (_wentUp)
    if (!turns) return false;
    this._pinned = on;
    this._trace(on ? 'pin' : 'unpin', { why: why || '', ...(extra || {}) });
    if (!on) this._syncScrollBtn();
    else if (this._missed && !this._missed.out && !this._seqPoisoned) this._fillHole('missed');   // B-437e: back at the end, with a hole above it (poisoned: it is being drawn anew)
    return true;
  }

  /** ↓ IS SHOWN ONLY WHEN THERE IS SOMEWHERE TO GO (inc-mvl02dkn-gop0): a pinned view hides it; an unpinned one shows
   *  it when its window is not the live tail (paged history, a teleport — ↓ is «return to latest») or when the list
   *  can still scroll down. A one-screen chat at the live tail (scrollHeight ≈ clientHeight) has nothing to scroll to. */
  _syncScrollBtn() {
    const btn = this._scrollBtn;
    if (!btn) return;
    if (this._pinned) { btn.classList.add('hidden'); return; }
    const list = this._messageList;
    const room = list ? list.scrollHeight - list.scrollTop - list.clientHeight : Infinity;
    if (this._teleported || this._windowEnd < this._total || !(room < 50)) btn.classList.remove('hidden');
    else if (list.clientHeight !== 0) btn.classList.add('hidden');   // (a window with no box, minimised or behind another tab, measures nothing: asked again as it is shown)
  }
  /** …re-decided once per frame after a live append to an unpinned view (it may have just outgrown one screen). */
  _scheduleScrollBtnSync() {
    if (this._scrollBtnSyncRaf) return;
    this._scrollBtnSyncRaf = requestAnimationFrame(() => { this._scrollBtnSyncRaf = 0; if (!this._disposed) this._syncScrollBtn(); });
  }

  /** IS THERE HISTORY ABOVE THE RENDERED WINDOW? (inc-mvl02dkn-gop0) Not where the file's first line was read. Else: the window starts past
   *  message 0, a teleported slab (it seeks older by line), a floor, or a huge session's older part. Every upward page asks
   *  this first: with nothing above, a wheel-up at the top pages nothing, unpins nothing and carries nothing
   *  (_noEarlier), and the scroll handler's pageUp does not fire. */
  _hasEarlier() {
    if (this._atStart) return false;   // the file's first line was read, by whichever road (_finishSeek)
    if (this._teleported || this._windowStart > 0 || this._historyFloor) return true;   // a floor is the proof that there is an older part
    if (!this._gapMinimapActive) return false;
    const s = this._seekSentinel;   // (gone with the pages a trim dropped after the first line was read: its road begins again, _pageUp)
    return !(s && s.isConnected) || s._gapCursor == null || s._gapCursor > 0 || !!s._gapShort;   // (…or the first line of a file that begins later than this window)
  }

  /** A wheel-up at the top of a conversation with nothing earlier (inc-mvl02dkn-gop0: the owner's six notches at
   *  scrollTop 0 carried 100 … 818 px and unpinned a view that had nowhere to go). The carry is dropped, the pin is kept,
   *  and the reader is told ONCE per arrival at the top (the scroll handler re-arms it when the view leaves the top). */
  _noEarlier(atEdge) {
    if (this._wheelCarryDir === 'up') this._clearWheelCarry('noEarlier');
    if (!atEdge || this._noEarlierSaid || this._historyInFlight || this._picture) return;
    this._noEarlierSaid = true;
    // 主开发 r8396 (E1 meets stage B): the «not loaded» line stands over an EMPTY window, or over the recent messages of the ring that a
    // window whose history was kept back draws (stage B) — either way it alone speaks, with its one press «Try now»: no row under it
    const lineStands = !!(this._historyNotLoadedEl && this._historyNotLoadedEl.isConnected);
    this._trace('noEarlier', { st: Math.round(this._messageList?.scrollTop || 0), ws: this._windowStart, total: this._total, probeFailed: this._gapProbeFailed ? 1 : 0, lineStands: lineStands ? 1 : 0 });
    // 主开发 r8097 (L1): a window whose history is NOT LOADED says so in its line, and nothing else: there is no history above it for
    // «earlier» to mean anything — no retry row (one line, one press: the line's own, and the page's re-ask), no «No earlier messages»
    if (lineStands || this._clearedAtTop()) return;
    // E1 (主开发 r7068 / r7081): «No earlier messages» only where the START IS KNOWN — a probe that failed knows nothing: the retry
    // row with its cause (a code word's own sentence), and Retry probes again
    if (this._gapProbeFailed && !this._atStart) { this._showHistoryStatus(this._probeFailedWords(this._gapProbeFailed.code), { kind: 'error', code: this._gapProbeFailed.code, about: 'start', retry: () => { this._gapProbeFailed = null; this._noEarlierSaid = false; this._initGapMinimap({ press: true }); if (this._startUnknown()) this._awaitStart(0); } }); return; }   // …and the press gets what it asked for, or its row again
    this._showHistoryStatus(t('No earlier messages'), { kind: 'info', autoHideMs: 2500 });
  }

  /** IS IT NOT KNOWN YET WHAT LIES ABOVE POSITION 0, and is it the wheel's to say? The map's probe is still out (a window just opened, or drawn anew
   *  from another list); where the «not loaded» line stands it alone speaks (r8097 L1, r8396) */
  _startUnknown() { return !this._picture && !this._teleported && !this._historyFloor && this._windowStart === 0 && !this._gapMinimapActive && !!this._gapMinimapLoading && !this._historyNotLoadedEl?.isConnected; }

  /** A WHEEL-UP AT THE TOP MEANWHILE (主开发 r16897 (2a1)): neither «No earlier messages», which nobody knows, nor a wheel that does nothing. The notch
   *  waits under «Loading earlier messages…» and is answered when a probe is home (`look`, asked by each that ends), as if it were made then: a page,
   *  «No earlier messages», or the probe's failure with its Retry. The ask has no bound of its own, so the wait has one: past it, said with a Retry that
   *  asks anew. Turned round, or the window left (a jump, a redraw), the notch is gone and nothing is said */
  async _awaitStart(px) {
    if (this._startWait) { this._startWait.px += px; return; }
    let ended = null, left = null; const over = new Promise((res) => { ended = res; }), gone = new Promise((res) => { left = res; });
    const wait = this._startWait = { px, end: () => { if (this._startWait === wait) this._startWait = null; ended('gone'); left(); }, look: () => { if (!this._startUnknown()) ended('home'); } };
    const bound = setTimeout(() => ended('late'), this._mapSayMs || 15000), endLoad = this._beginHistoryLoad(t('Loading earlier messages…'));
    this._trace('startWait', { ws: this._windowStart, total: this._total });
    let how = await over;
    clearTimeout(bound);
    // home while the cards still settle (a window just shown or drawn): a page asked now is held back as nobody's (_autoPagingBlocked), so the word stands till they have
    const settles = Math.max((this._lastStructuralAt || 0) + 1500, this._resumeSettleUntil || 0) - Date.now();
    if (how === 'home' && settles > 0 && this._hasEarlier()) await Promise.race([gone, new Promise((res) => setTimeout(res, settles + 20))]);
    if (this._startWait === wait) this._startWait = null; else how = 'gone';
    endLoad();
    this._trace('startWait:end', { how, earlier: this._hasEarlier() ? 1 : 0 });
    if (how === 'gone' || this._disposed || this._suspended || this._messageList.scrollTop >= 10) return;
    if (how === 'late') {
      if (this._startUnknown()) this._showHistoryStatus(t('Couldn\'t load earlier messages'), { kind: 'error', about: 'start', retry: () => { this._gapMinimapLoading = false; this._initGapMinimap({ press: true }); if (this._startUnknown()) this._awaitStart(wait.px); } });
      return;
    }
    if (!this._hasEarlier()) { this._noEarlierSaid = false; this._noEarlier(true); return; }   // …though it was said before: the word has taken that row's place
    this._noteUserInput();   // the reader's own notch, kept for this moment: what an automatic page asks for (_autoPagingBlocked)
    this._addWheelCarry('up', wait.px);
    if (this._loading) { this._wheelPending = 'up'; return; }
    this._setPinned(false, 'wheelUp');
    this._pageUp();
  }

  /** The window's first history page is on its way (a resumed chat's creator, session-lifecycle): nothing is known
   *  about what lies above it yet, so «No earlier messages» waits. */
  noteHistoryInFlight(on) { this._historyInFlight = !!on; if (on) this._firstAskAt = this._gapRedraws || 0; }
  /** the first page of a window made with its conversation came from the machine's agent, and an attach drew the hub's own list meanwhile: that page is another list's (B-1309 step A) */
  _firstPageLate(data) { return data.byAgent === true && (this._firstAskAt || 0) !== (this._gapRedraws || 0); }

  // Jump to a specific message index: replace window entirely. `land` (lane needs-card-tail — the needs cards' landing):
  // called with the target element in place of the default landing (its own element, a card inside it, landed whole);
  // `stale` (r2 — a stale landing never moves the reader): asked once the page is read — true ⇒ nothing is replaced.
  // → whether the window was replaced (r4: a failed page moved nothing, and its caller must know — a landing went on to
  // the tail road after «Couldn't load that part»). `id` (主开发 r15242 (b)): the card wanted at that index — the page is searched for it, and
  // when the page does not hold it nothing is replaced or said: null, its caller has another road (chat-view-seek _jumpToFileTime). `again` (主开发 r15270 (7)): the
  // caller's own press, made anew by the Retry of a page that failed — it carries what that press carried (the card, its own word for
  // stale: this one's is spent, the Retry is itself a newer act) and says its own failure; none: the plain jump to the index
  async jumpToIndex(targetIdx, { land = null, stale = null, id = null, again = null, page = null, older = null } = {}) {   // `page` { start, messages }: it is home already (src/lib/chat-picture.js): nothing is asked, and nobody pressed
    if (!page) this._noteUserNav('jumpToIndex');   // a chosen destination — the resume re-tail must never overrule it
    this._trace('jumpToIndex', { idx: targetIdx });
    this._traceExpect('jumpToIndex');
    // ROW B-54e3 unit 5 (主开发 r15242 (a)): A JUMP LOOKS FOR ITS TARGET BEFORE IT EMPTIES THE PANE. An answer that does not hold the asked
    // card — none at all (a list the hub now holds shorter, a conversation whose id is not known), or an index that is no number — cleared
    // the view and drew what it held, often nothing. It moves nothing, the count the pane was drawn under stays, and it is said
    const total0 = this._total;
    const miss = (n) => {
      this._trace('jumpToIndex:miss', { idx: targetIdx, n });
      if (this._total < this._windowEnd) this._total = total0;
      if (id != null) return null;
      this._showHistoryStatus(t('Couldn\'t load that part of the conversation'), { kind: 'error', about: 'place', autoHideMs: 8000 });
      return false;
    };
    if (!(targetIdx >= 0)) return miss(0);
    // `older` (主开发 r16897 (2b)): the caller's own road to a place the hub's list has let go of, for a jump knows no line. Nothing of the pane moves here, and what that road answers is the answer
    const below = !page && targetIdx < this._floorAt();
    if (below) this._trace('jumpToIndex:below', { idx: targetIdx, floor: this._historyFloor.at });
    if (below) return older ? older() : miss(0);
    const windowSize = 50;
    const start = page ? page.start : Math.max(this._floorAt(), targetIdx - 20);
    const asked = Math.min(this._total, start + windowSize);
    // Fetch BEFORE clearing the DOM, and abort the jump on failure — a throw
    // past this point would leave the view wiped with nothing rendered.
    let got;
    const endLoad = page ? () => { } : this._beginHistoryLoad(t('Loading messages…'));
    const movesAsked = this._residentGen;   // r12651 b2: the view's resident moves this jump asked under — a move since (its redraw) leaves its answer unused
    try { got = page ? { messages: page.messages, at: start } : await this._fetchMessages(start, asked - start); }
    catch (e) {
      if (stale && stale()) return false;
      if (e?.code === 'resident-moved') return false;   // E8 (b): the view is drawn again from the read that stands (_residentMoved)
      if (older && e?.code === HISTORY_FLOOR) return older();
      if (id != null && e?.code === HISTORY_FLOOR) return miss(0);   // the asked card is in the list no more: its caller has another road (chat-view-seek _jumpToFileTime)
      if (e?.code === HISTORY_FLOOR) { this._showHistoryStatus(e.message, { kind: 'error', autoHideMs: 8000 }); this._fillHole('jump-floor'); return false; }   // that place is refused for good: no Retry of it, the window is drawn anew
      this._showHistoryStatus(t('Couldn\'t load that part of the conversation'), {
        kind: 'error', about: 'place', retry: again || (() => this.jumpToIndex(targetIdx, { older })),
      });
      return false;
    } finally { endLoad(); }
    if (stale && stale()) { this._trace('jumpToIndex:stale', { idx: targetIdx }); return false; } // a newer press / the reader's own move came first
    if (movesAsked !== this._residentGen) { this._trace('jumpToIndex:moved', { idx: targetIdx }); return false; }   // r12651 b2: the view's resident moved since this ask (an answer of the old read never replaces the slab of the new)
    const { messages: msgs, at: from } = got, at = id != null ? msgs.findIndex((m) => m && m.id === id) : targetIdx - from;   // r15242 (a): the target, looked for before anything is cleared; both edges and its place by the answer's own (主开发 r16897 (2b))
    const end = from + msgs.length;   // what came, as the pages up and down (_extendTop, _extendBottom)
    if (older && targetIdx < from) return older();   // the list let go of it while the page was on its way
    if (!(at >= 0 && at < msgs.length)) return miss(msgs.length);
    this._letSlabIn?.('jumpToIndex');   // a press made before the picture began: its page is the new list's

    // Clear and rebuild DOM
    if (!page) this._noteShown?.();   // B-437e: as at a trim
    this._messageList.querySelectorAll('.chat-msg, .chat-msg-system').forEach(el => { if (!page || !this._placeKeeps?.(el)) el.remove(); });
    this._resetGapAfterJump();
    this._windowGen = (this._windowGen || 0) + 1;   // an extend still in flight drops its slab (B-172e ③)
    this._elements.clear();
    this._renderedMsgIds.clear();
    this._messages = [];
    this._windowStart = from;
    this._windowEnd = end;
    this._setPinned(false, 'jumpToIndex');

    this._loadingHistory = true;
    for (const msg of msgs) this._onCreateMessage(msg);
    this._loadingHistory = false;

    // Scroll to the target message (gap-loaded elements are outside the
    // window index space — exclude them so the count maps to the right element)
    // Fold runs NOW, before the landing measurement — the 180ms-debounced
    // observer pass otherwise collapses a tool-heavy window right AFTER the
    // scroll landed, moving the target out from under the viewport (incident
    // trace: land at 145px → yanked to 0 → spurious extendBottom on the
    // collapsed heights → user reads ~20 messages before the one they chose).
    this._updateRuns();
    this._atEndAgain?.();
    // r15242 (a): the asked card's OWN element — a record of this page that draws no card shifts every element after it by one; the
    // count among the drawn stays for a target that draws none itself
    const allMsgs = this._messageList.querySelectorAll('.chat-msg:not(.chat-gap-msg)');
    const targetEl = this._elements.get(msgs[at].id) || allMsgs[at] || null;
    if (land) land(targetEl);
    else if (targetEl) {
      for (const d of targetEl.querySelectorAll('details:not([open])')) d.open = true;
      targetEl.style.contentVisibility = 'visible';
      // The INDEX-mode landing was a single-rAF scrollIntoView while the
      // teleport path got the full content-visibility landing machinery —
      // heights keep resolving for ~1s after a window rebuild, so one shot
      // always drifts (the recurring "minimap jump lands wrong" class).
      // _scrollElStable = 12-frame convergence + 180/400/750ms re-centers +
      // the programmatic-scroll guard + _lastJumpTargetEl replay.
      this._scrollElStable(targetEl);
    }
    if (this._search?.hasHighlight) this._search.applyHighlightLayer();
    this._placeShown?.();
    return true;
  }

  // Jump to the bottom of the conversation. `user:false` = the resume re-tail
  // calling it on the reader's behalf — it must not stamp a navigation (that
  // would cancel its own bounded series and the unpin gate's evidence).
  // `land` / `stale` (lane needs-card-tail r3 — EVERY road a landing takes obeys the displacement law: an older landing's
  // tail fetch replaced the window a newer landing, or the reader's own wheel, had just made): `stale` is asked once the
  // tail is read, BEFORE the window is replaced — true ⇒ nothing is replaced (the held live ops apply to the window that
  // stays); `land` is called once the tail is the view — truthy ⇒ it landed (the needs cards' landing), else the bottom.
  // THE LAW WORKS BOTH WAYS (r4 — the ↓ pressed BEFORE a landing replaced the newer landing; the resume re-tail's page
  // answered after a door's landing): a call with no `stale` of its own is stale once the READER acted after it — a stamp
  // of _readerActs (THE one list; r5 — a replay the view performs for itself writes none of them; r6 — nor does an
  // older jump's page landing: the newer press wins) WRITTEN since the call:
  // a value compared, not a time — an act in the call's own millisecond still counts. `send` (r5 — B-172e: A SEND IS THE
  // PERSON'S ACT; a touch on the list while its tail page was out dropped the landing and the sent message stayed undrawn):
  // a scroll during its fetch never cancels it (the scroll may move the view after the landing); a newer press still
  // answers for the view. A stale page's total is not applied (the window that stays keeps its own count — the held
  // creates replayed onto it count once; it was +14 for +7). → true = the window was replaced, false = nothing was (the
  // page failed, or stale), undefined = a newer tail call answers for the view
  async jumpToBottom({ user = true, land = null, stale = null, send = false } = {}) {
    if (user) this._noteUserNav('jumpToBottom');
    this._letSlabIn?.('jumpToBottom');   // …the view's own way to the end too
    const acts = () => this._readerActs({ scroll: !send }).join('|'), seen = acts();
    if (!stale) stale = () => acts() !== seen;
    const windowSize = 50;
    const known = Number.isFinite(this._total) ? this._total : 0;
    let start = Math.max(this._floorAt(), known - windowSize);
    // THE ECHO IS NOT LOST (B-172e ①, inc-mt1zrvj3-wsr4): a send from a window
    // paged out of the tail comes here, and the server feeds the user's message
    // live in the same breath (src/server/user-input.js) — its `create` arrived
    // DURING this fetch, on a view still reading history (deferred: no card),
    // and the slab below, sized by the total read BEFORE the await, ended one
    // record short of it: the view landed on the tail without the message it was
    // sent for. Every live op from here to the landing is held and replayed in
    // order once the slab is the view (a create the slab holds dedups by id; an
    // edit is a field assign). Overlapping calls share one hold, and ONLY THE
    // NEWEST CALL lands or fails for the view (verify r1): an older call answered
    // after a newer one started drops its slab. Released by the last call to
    // finish, a fetch that hung kept every live op held — the reader's ↓ or next
    // send landed a slab sized before the echo, pinned, with nothing rendering.
    const hold = this._tailHold || (this._tailHold = { ops: [] });
    const call = this._tailCall = (this._tailCall || 0) + 1;
    // Same as jumpToIndex: never wipe the rendered view for a fetch that failed
    // (the "return to latest" button would just blank the window).
    let msgs;
    const endLoad = this._beginHistoryLoad(t('Loading messages…'));
    const movesAsked = this._residentGen;   // r12651 b2: as jumpToIndex — a move of the view's resident since this ask leaves its answer unused
    try {
      let page = await this._fetchMessagePage(start, Math.max(this._historyFloor ? 1 : 0, known - start), { applyTotal: false }).catch((e) => { if (e?.code === HISTORY_FLOOR && Number.isFinite(e.total)) return { messages: [], at: start, total: e.total }; throw e; });   // the hub's list begins later than all of this page: the refusal says how long it is, and the page is asked for by that
      // THE TAIL IS THE SERVER'S (inc-mvl02dkn-gop0): the slab above is sized by
      // OUR count, and a count that fell short (a create that rendered no card is
      // never counted) ends the slab before the conversation does — the newest
      // messages were missing from the view ↓ had just "pinned". The answer names
      // the server's total: past the slab ⇒ fetch the slab that ends there.
      if (Number.isFinite(page.total) && page.total > page.at + page.messages.length) {
        this._trace('tailRefetch', { known, total: page.total, start, n: page.messages.length });
        start = Math.max(this._floorAt(), page.total - windowSize);
        page = await this._fetchMessagePage(start, page.total - start, { applyTotal: false });
      }
      ({ messages: msgs, at: start } = page);
    }
    catch (e) {
      if (call !== this._tailCall) return;   // a newer tail call answers for the view
      if (stale()) { this._releaseTailHold(hold); return false; } // a stale landing's failure is nobody's to say
      if (e?.code === 'resident-moved') { this._releaseTailHold(hold); return false; }   // E8 (b): the view is drawn again from the read that stands (_residentMoved)
      this._showHistoryStatus(t('Couldn\'t load the latest messages'), {
        kind: 'error', retry: () => this.jumpToBottom(),
      });
      this._releaseTailHold(hold);   // the held ops apply to the window that stays
      return false;
    } finally { endLoad(); }
    if (call !== this._tailCall) { this._trace('tailStale', { call, newest: this._tailCall }); return; } // verify r1: superseded
    if (stale()) { this._trace('jumpToBottom:stale', { start }); this._releaseTailHold(hold); return false; } // a newer press / the reader's own move came first: the window stays
    if (movesAsked !== this._residentGen) { this._trace('jumpToBottom:moved', { start }); this._releaseTailHold(hold); return false; }   // r12651 b2: the view's resident moved since this ask
    // r15242 (a): the tail looked for before the pane is emptied — an answer with no message never replaces a pane that was drawn from some
    if (!msgs.length && known > 0) {
      this._trace('jumpToBottom:miss', { known });
      if (user || send) this._showHistoryStatus(t('Couldn\'t load the latest messages'), { kind: 'error', autoHideMs: 8000 });   // r15270 (8): after a person's press — a resume's own landing moved nothing, and says nothing
      this._releaseTailHold(hold);
      return false;
    }

    this._messageList.querySelectorAll('.chat-msg, .chat-msg-system').forEach(el => el.remove());
    this._resetGapAfterJump();
    this._windowGen = (this._windowGen || 0) + 1;   // an extend still in flight drops its slab (B-172e ③)
    this._elements.clear();
    this._renderedMsgIds.clear();
    this._messages = [];
    this._windowStart = start;
    // the window ends where the SLAB ends: what lies past it arrives as live
    // creates (held or later), each counted once as it renders
    this._windowEnd = this._total = start + msgs.length;

    this._loadingHistory = true;
    for (const msg of msgs) this._onCreateMessage(msg);
    this._loadingHistory = false;
    this._setPinned(true, 'jumpToBottom');
    this._releaseTailHold(hold);   // pinned at the tail now: the held echo renders below the slab
    this._atEndAgain?.();
    if (this._search?.hasHighlight) this._search.applyHighlightLayer();
    if (land && land()) { this._placeShown?.(); return true; }    // a landing landed at the tail (it scrolled and unpinned itself)

    // Temporarily disable content-visibility so the browser computes real heights
    // for all elements, then scroll to bottom, then re-enable
    this._forceScrollToBottom();
    return true;
  }

  /** Replay the live ops a tail fetch held (B-172e ①), in arrival order, once
   *  the newest jumpToBottom landed its slab (or failed). */
  _releaseTailHold(hold) {
    if (!hold || this._tailHold !== hold) return;
    this._tailHold = null;
    if (this._disposed) return;
    if (hold.ops.length) this._trace('tailHold', { ops: hold.ops.length });
    for (const op of hold.ops) { try { this._onOp(op); } catch (e) { console.error('[chat-view] held op', e); } }
  }

  /** A FULL-WINDOW REBUILD LANDED DURING AN EXTEND'S FETCH (B-172e ③): a send
   *  rebuilt the window at the tail (jumpToBottom) — or a jump elsewhere —
   *  while a page was in flight, and the page's slab belongs to the window that
   *  is gone: appended below the sent message (older history under the newest)
   *  or prepended above the tail with the old bounds (a hole the window claims
   *  to hold). `gen` is `_windowGen` when the extend's fetch went out. */
  _windowMoved(gen, side, at) {
    const stale = gen !== this._windowGen; // B-172e ③
    if (stale) this._trace('extendStale', { side, at });
    return stale;
  }

  _forceScrollToBottom() {
    this._followAskedAt = Date.now();   // B-7b3d: a place told before this is no longer where the view stands (chat-end.js `followed`)
    this._programmaticScroll = true;
    // SINGLE CHAIN (2.338.0, Windows freeze audit): every create/edit/delta
    // used to start its OWN 10-frame chain; overlapping chains each did a
    // scrollTop=scrollHeight read-after-write = N forced full-document
    // layouts per frame during streaming. One chain, countdown refreshed by
    // each call — same convergence semantics, one forced layout per frame.
    this._fsbFrames = 0;
    this._fsbStable = 0; this._fsbLastSh = -1; this._fsbPrevSh = -1;   // new content: convergence is re-measured from here
    if (this._fsbActive) return;
    this._fsbActive = true;
    // …and the chain carries an EPOCH (B-9702): it is AUTOMATIC repositioning,
    // so a reader who positions the view CANCELS it (_cancelForcedScroll bumps
    // the epoch) and every frame already queued must find itself orphaned
    // instead of writing scrollTop one more time.
    const epoch = this._fsbEpoch = (this._fsbEpoch || 0) + 1;
    const list = this._messageList;
    const step = () => {
      if (this._disposed) { this._fsbActive = false; this._programmaticScroll = false; return; }
      if (epoch !== this._fsbEpoch) return;   // cancelled/superseded — the flags belong to whoever holds the epoch now
      // THE PIN NEVER WRITES WHEN ALREADY AT THE BOTTOM, AND STOPS ONCE
      // CONVERGED (inc-mudv05ja-n5rv): the chain used to rewrite
      // `scrollTop = scrollHeight` for ten frames whatever happened, so while
      // off-screen content-visibility cards resolved and re-locked the write
      // re-followed a height that alternated every frame — a one-frame
      // transient became a multi-frame whole-list shake (the owner's ring:
      // 12 writes in 197 ms, ±678–836 px). A write only when there is somewhere
      // to go; the chain ends once scrollHeight held still for two frames.
      const sh = list.scrollHeight;
      if (sh - list.scrollTop - list.clientHeight > 1) {
        this._traceExpect('fsb');
        list.scrollTop = sh;
        this._listMovedAt = performance.now(); // B-ef04: the tail pin moved what stands under a still pointer
      }
      this._noteStood(sh - list.clientHeight, 0); this._handUp = this._handDown = 0;   // the end, as it stands there now, and nobody has gone from it yet (_letsGo)
      // An A-B-A height (back to the value of two frames ago) is a card
      // resolving and re-locking, not growth: following it is the shake —
      // the chain ends there too (the next real append restarts it).
      const flicker = sh === this._fsbPrevSh && sh !== this._fsbLastSh;
      if (sh === this._fsbLastSh) this._fsbStable++; else this._fsbStable = 0;
      this._fsbPrevSh = this._fsbLastSh; this._fsbLastSh = sh;
      // Each frame scrolling reveals off-screen elements, browser computes
      // their real heights (replacing content-visibility estimates), scrollHeight
      // grows — repeat until converged or max 10 frames (~166ms)
      if (++this._fsbFrames < 10 && this._fsbStable < 2 && !flicker) requestAnimationFrame(step);
      // THE MUTE OUTLIVES THE LAST WRITE BY ONE FRAME (B-9702, the same
      // capture): a scroll event is delivered AFTER the callback that wrote
      // scrollTop, so clearing `_programmaticScroll` in the frame of the final
      // write handed OUR OWN displacement to the boundary decision as if a
      // reader had produced it — the guard exists to reject exactly that.
      // Guarded by `_fsbActive` so a chain restarted in between keeps its mute.
      else { this._fsbActive = false; this._placeShown?.(); requestAnimationFrame(() => { if (!this._fsbActive) this._programmaticScroll = false; }); }
    };
    requestAnimationFrame(step);
  }

  /** THE READER TOOK OVER — stop our own bottom-scroll chain (B-9702, measured
   *  in headless chrome: 5/20 real wheel-ups at resume+1400ms were UNDONE).
   *  `_forceScrollToBottom` keeps writing `scrollTop = scrollHeight` for up to
   *  10 frames (~166ms). That is AUTOMATIC repositioning and it must lose to a
   *  positioning act exactly like the resume re-tail SERIES, which
   *  `_endResumeSettle` already cancels — the round-2 series fix cancelled the
   *  TIMERS and left the frame chain, the other automatic writer, running. The
   *  capture: the +1240ms re-tail rung's chain wrote the view back to the live
   *  tail 3ms AFTER the reader's wheel-up (trace `repin st:1760 … posAgo:3`,
   *  with `fsb:-1` because the chain clears its own flag in the frame of its
   *  final write), the pin re-engaged off that position, and `_extendTop`'s
   *  pinned-tail invariant then re-asserted the bottom — the reader's page-up
   *  silently undone. Geometry was NOT collapsed there (sh-ch = 2.5 viewports):
   *  the hypothesis that the 2.301.0 collapsed-geometry window carried this was
   *  refuted by the measurement.
   *  It only ever cancels a chain of OURS: with `_fsbActive` false a jump
   *  landing (`_scrollElStable` / `_landOnHeader`) owns `_programmaticScroll`
   *  and must keep it. */
  _cancelForcedScroll(via) {
    if (!this._fsbActive) return;
    this._trace('fsbCancel', { via: via || '', frames: this._fsbFrames || 0 });
    this._fsbEpoch = (this._fsbEpoch || 0) + 1;   // orphan every queued frame of the running chain
    this._fsbActive = false;
    this._programmaticScroll = false;
  }

  // Render a message into elements (append to list, then detach for insertion elsewhere)
  // Render a normalized message and detach from DOM (for insertBefore operations)
  _renderDetached(msg) {
    this._onCreateMessage(msg);
    const el = this._elements.get(msg.id);
    if (el) { el.remove(); return el; }
    return null;
  }

  /** AN OP AS IT ARRIVES on this view's socket (row B-54e3's follow, 主开发 r15787); `_onOp` runs again for one that was held or missed. A turn that
   *  begins names the mode the program runs in: that is taken HERE, as a yes is, whether its card is drawn, held or never drawn (a reader who is
   *  scrolled back, a jump to the tail on its way); one that repeats the turn before it has no card, and the hub says its mode as a yes. A record REPLAYED says the mode of ITS turn, over a later word: it never comes here. */
  _onLiveOp(op) {
    const mode = op.op === 'create' && op.message?.content?.[0]?.initData?.permissionMode;
    if (mode) this._onPermissionModeAck({ ok: true, mode });
    // …and THE FACTS OF ITS FRAME (主开发 r18307): what does not work, and the folders of its memory. A record that repeats makes no card, so an open page is told them
    // this once: taken here, whether the card is drawn, held, or in the page of history a jump brings already
    const frame = op.op === 'create' ? initFrameOf(op.message) : null;
    if (frame) { this._applyInitHealth(frame); noteMemoryPaths(frame.memoryPaths); }
    // …and THE MODEL it names (主开发 r15802), where a jump to the tail is about to hold it: the jump's page may have its card already, and `_onOp` asks
    // only for a card this view has not drawn. Said now, once: the person may pick another model before the page is here (one a rebuild holds is said
    // after it, over its older status, as before; one that waits behind the old cards, at once: src/lib/chat-picture.js _pictureOp)
    if (this._tailHold && !this._resetPending && op.op === 'create') { this._liveInitModel(op.message); this._onOp({ ...op, modelSaid: true }); return; }
    this._onOp(op);
  }

  // Handle normalized message ops from server (create/edit/meta)
  _onOp(op) {
    // A REBUILD IS PENDING (B-63f1 ②): the op post-dates the slab a timer is about
    // to swap in — applied now it would land in the list that slab replaces (and
    // advance the watermark past a card the view will not hold). Held, in order,
    // tagged with the epoch this view believes; the rebuild drains it.
    if (this._resetPending) { this._holdResetOp(op); return; }
    if (this._pictureMeets?.(op)) return;   // …and a View History's, whose answer waits (src/lib/chat-picture.js)
    // A TAIL FETCH IS IN FLIGHT (B-172e ①): the op post-dates the request
    // jumpToBottom sent — applied now it lands on the window that fetch is about
    // to replace (deferred, when that window is history) and the slab ends
    // before it. Held, in order; _releaseTailHold replays it once the slab is
    // the view.
    if (this._tailHold) { this._tailHold.ops.push(op); if (op.op === 'historyFloor') this._floorRaise(op.historyFloor); return; } // B-172e ① (where the list begins is no card: the ask that is out may need it)
    // THE LAST FRAME THIS VIEW HAS (perf lane chunk D): a stamped op carries the
    // server's per-session `seq`; the epoch it belongs to is the one this view
    // holds right now (a frame of a newer epoch that lands before its `attached`
    // is re-anchored by _applyLiveMeta's epoch rule). _reattach resumes from it.
    // THE WATERMARK MEANS APPLIED, NOT RECEIVED (perf r1, the verifier's race
    // probe): it is advanced only AFTER the op ran. An op that throws (a
    // renderer exception — the class ws.js's per-handler isolation swallows)
    // POISONS the watermark: the ops after it may still apply, so no seq this
    // view holds says "everything up to here is on screen" any more, and a
    // resume from it would skip the lost card for the life of the epoch. A
    // poisoned view re-attaches WITHOUT sinceSeq and rebuilds from the slab
    // (_reattach), which clears the flag (_fullViewReset).
    try {
      if (op.op === 'create') {
        const drawnBefore = !!op.message && !!this._renderedMsgIds?.has(op.message.id);   // round 11: the create's own dedup, read first
        this._noteEndedForkOf(op.message);   // r13471: the ended-fork notice, drawn or only counted
        this._onCreateMessage(op.message, op.before ? op : null);
        this._noteRecordKind(op.message);
        if (!drawnBefore && isClearedLine(op.message)) this._clearedHere(op.message);
        if (op.message?.noticeKind === 'artifact') this._onArtifactCard(op.message, true); // lane artifacts-model: the LIVE birth (auto-open + the chip)
        // a harness with no server model facts: its LIVE init names the model (never a drawn record) — AFTER the dedup, as master's drawn
        // init did (round 11): a replayed copy of an init this view already drew never moves the chip back to an older model
        if (!drawnBefore && !op.modelSaid) this._liveInitModel(op.message);
      } else if (op.op === 'edit') {
        this._onEditMessage(op.id, op.fields);
        // AFTER the assign: a coalescing collab edit carries the grown rows
        this._noteRecordKind(this._messages.find((m) => m.id === op.id) || op.fields);   // …of a card the window has let go of, by what the edit says
      } else if (op.op === 'letters') {
        this._onLetters(op);
      } else if (op.op === 'meta') {
        this._onMeta(op);
      } else if (op.op === 'move') {
        this._onMoveMessage(op);
      } else if (op.op === 'lines') {
        this._onLinesOp(op);
      } else if (op.op === 'historyFloor') {
        this._floorRaise(op.historyFloor);
      }
    } catch (e) {
      this._seqPoisoned = true;
      try { this._trace('op:failed', { op: op.op, opSeq: op.seq }); } catch { }
      throw e;
    }
    // (a poisoned watermark stays where the last fully-applied prefix ended)
    if (typeof op.seq === 'number' && !this._seqPoisoned) { this._lastSeq = op.seq; this._seqEpoch = this._normEpoch; }
  }

  /** A LIVE init — an op, never a record a history draw renders — names the model the CLI runs (master's road, lane fable-52-cli-321 r4:
   *  live only; round 13: on every bar — a live session's facts, when it has them, correct the same field). */
  _liveInitModel(msg) {
    const m = msg && msg.role === 'system' && msg.content?.[0]?.initData?.model;
    if (!m || !this._statusBar) return;
    this._statusBar.setModel(String(m).replace(/\[.*$/, ''));
  }

  /** A LIVE TURN TAKES ITS PLACE ON THE MAP, ONCE (主开发 r15242 (b)). One that came while the reader stood in history (counted, not drawn), or
   *  whose card a slab read after it already holds (a message sent from up there: its create is held while the tail is read), had no mark
   *  until the map was read again: nothing to press. `at` = its card's place in the hub's list; none = where this window holds it */
  _mapLiveTurn(msg, at = -1) {
    if (msg.role === 'user' && !msg.imageAttachment) {
      const map = this._chatMinimap;
      if (this._loadingHistory || !map?.holdsTurn || map.holdsTurn(msg.ts)) return;
      const i = this._messages.findIndex((m) => m.id === msg.id), place = at >= 0 ? at : i < 0 ? -1 : this._windowStart + i;
      if (place < 0) return;
      const turn = { turnIndex: msg.turnIndex, startIdx: place, ts: msg.ts, role: 'user', ...turnPreviewOf(msg) };
      map.insertTurn(turn, this._total);
      if (this._gapMinimapActive) { map.appendFullTurn(turn); map.knowTurn(msg, place); }
    }
  }

  // Create a new normalized message → render and append to DOM — or, THE DELIVERY ORDER (lane midturn-order), insert it
  // ABOVE the person's messages the agent has not read yet: `place` = the live op's {before, at} (the server's
  // src/message-window.js says where; a slab is already in order and passes none)
  _onCreateMessage(msg, place = null) {
    this._cameBack(msg, place);   // from before the floor, back at the end
    if (this._renderedMsgIds.has(msg.id)) { this._mapLiveTurn?.(msg); return; }
    if (place && place.late) { this._onLateCard(msg, place); return; }   // a card of the past: at its own place, never a new message
    if (this._readOnly) this._queueEnded?.(msg);   // B-f3d9 U2b (r10243 (1)): a stopped session's rebuild — a bubble still «Queued» was never delivered
    if (msg.cardReading && (msg.cardReading !== true || this._readOnly)) { this._cardsAsked?.delete(msg.toolCallId); this._askCards?.(); }   // row B-512b (laid anew, a page read again: what was answered before was the row that went)
    // (the model chip reads no record it draws — not a `/model` echo, not an init: its facts are the SERVER's, the attach status and
    //  the `model-facts` broadcast — lane fable-52-cli-321 r4)
    if (!this._loadingHistory && msg.backendMeta?.reviewThreadId && msg.backendMeta?.delivery === 'detached') {
      if (!this._openedDetachedReviews) this._openedDetachedReviews = new Set();
      const reviewThreadId = msg.backendMeta.reviewThreadId;
      if (reviewThreadId && !this._openedDetachedReviews.has(reviewThreadId)) {
        this._openedDetachedReviews.add(reviewThreadId);
        const { backend, backendSessionId, cwd } = this._getSessionIds();
        this.app.viewSession(reviewThreadId, cwd, t('Review'), {
          backend: backend || 'codex',
          backendSessionId: reviewThreadId,
          agentKind: 'review',
          sourceKind: 'review',
          parentThreadId: backendSessionId || null,
        });
      }
    }

    // THE ONE LIVE APPLICATION POINT for the init frame's health facts (§2.6,
    // round 5) — ABOVE the "viewing history" deferral below, because what the
    // session IS does not depend on where its reader is standing. Two bugs
    // live at this boundary and both are fixed by the position:
    //   ① below it, a mid-session respawn's frame was dropped OUTRIGHT for a
    //      reader who happened to be scrolled back (the record never reaches
    //      the renderer at all — no card, no side effect, no chip);
    //   ② the old feeder sat in the render switch, which also runs for every
    //      record REPLAYED out of history, so paging up past an older spawn's
    //      init silently rewrote a present-tense warning (reproduced both
    //      directions: broken→silent and silent→broken).
    // `replay` is the record's own provenance, NOT a slab bound: every batch
    // path (loadHistory / _extendTop / _extendBottom / teleport / jump-to-
    // bottom rebuild / read-only poll / reconnect catch-up) sets
    // _loadingHistory, and for those the authority is applyStatus's frame —
    // the server picks the NEWEST init over the whole record list, which a
    // page-up never can.
    this._applyInitHealth(initFrameOf(msg), { replay: this._loadingHistory });
    // §26 (B-099e): a LIVE user message starts a turn — the channels chip keeps only what this turn touches (above
    // the deferral, like the init frame: the turn changed whether or not the reader is scrolled back)
    if (!this._loadingHistory && msg.role === 'user' && !msg.imageAttachment) this._channelTouches?.noteTurn(msg.ts);
    // THE TURN'S OWN SEQUENCE (lane phone-take-photo r3): a record of a turn PAST the completed one ends that turn's mark — on
    // every path that tells this view of a record (live, a held resume's replay, a reconnect's catch-up, a slab), above the
    // deferral like §26; a restated «streaming» is no record and ends nothing
    this._turnSeqNote({ record: msg });
    if (this._shownTo && !this._loadingHistory && msg.role === 'user' && this._awayFromEnd()) this._shownTo = null;   // B-437e: a message this older part does not show

    // Live message while viewing history: don't render, just track count.
    // Teleport mode is always "viewing history" \u2014 its window accounting is
    // stale, so gate on the flag directly (else live messages leak into the
    // teleported slab and corrupt the minimap's visible-ts thumb).
    const insertAt = place && typeof place.at === 'number' && place.at >= 0 ? place.at : -1;   // lane midturn-order: placed ABOVE an unread message
    let insideWindow = false;
    if (!this._loadingHistory && (this._teleported || (!this._pinned && this._windowEnd < this._total))) {
      // r2 F4 — A CREATE NEVER MOVES THE READER: placed above the window this view holds ⇒ the same cards, one index later;
      // placed INSIDE it (its end cut through the afloat block) ⇒ drawn in place, below the window's earlier cards
      if (insertAt >= 0 && !this._teleported && insertAt < this._windowEnd) {
        if (insertAt < this._windowStart) { this._chatMinimap?.shiftFrom?.(insertAt); this._windowStart++; this._windowEnd++; this._total++; return; }
        insideWindow = true;   // the render path below inserts it (and shifts the markers once)
      }
    }
    if (!insideWindow && !this._loadingHistory && (this._teleported || (!this._pinned && this._windowEnd < this._total))) {
      if (insertAt >= 0) this._chatMinimap?.shiftFrom?.(insertAt);
      this._total++;
      this._mapLiveTurn?.(msg, insertAt >= 0 ? insertAt : this._total - 1);
      this._newMsgCount++;
      this._scrollBtn.innerHTML = `\u2193 <span class="chat-scroll-badge">${this._newMsgCount}</span>`;
      this._scrollBtn.classList.remove('hidden');
      return;
    }

    this._renderedMsgIds.add(msg.id);
    // Upsert: trims clear _renderedMsgIds, so re-extending the window would
    // otherwise push duplicate copies — and _onEditMessage's findIndex would
    // then mutate the stale first copy instead of the rendered one.
    const existIdx = this._messages.findIndex(m => m.id === msg.id);
    const beforeEl = place && existIdx < 0 && !this._loadingHistory ? this._elements.get(place.before) : null;
    const beforeIdx = beforeEl ? this._messages.findIndex(m => m.id === place.before) : -1;
    // inside a window but the card it goes before is not drawn here: no place to put it — the slab is re-read
    if (insideWindow && beforeIdx < 0) { this._renderedMsgIds.delete(msg.id); this._total++; this._reorderStale('create-inside-unheld'); return; }
    if (existIdx >= 0) this._messages[existIdx] = msg; else if (beforeIdx >= 0) this._messages.splice(beforeIdx, 0, msg); else this._messages.push(msg);
    this._syncReviewAvailability();

    // Streaming indicator driven by server's streaming-label broadcast (no client-side derivation)

    let el;
    switch (msg.role) {
      case 'user': el = this._renderers.renderUserMsg(msg); break;
      case 'assistant': el = this._renderers.renderAssistantMsg(msg); break;
      case 'tool': el = this._renderers.renderToolMsg(msg); break;
      case 'system': {
        const result = this._renderers.renderSystemMsg(msg);
        if (result?.sideEffect) {
          const se = result.sideEffect;
          if (se.slashCommands && this._chatInput) this._chatInput.setSlashCommands(se.slashCommands, { terminal: se.terminalSlashCommands || null });
          if (se.memoryPaths) noteMemoryPaths(se.memoryPaths);
          if (se.refusalFallback) this._statusBar.setRefusalFallback(se.refusalFallback); // B-c643
          // (the init frame's health facts are applied ABOVE the deferral, its
          // permission mode where a live record arrives (_onLiveOp), not here — a renderer runs for replays too; see round 5)
          this._statusBar.render();
        }
        el = result?.el || null;
        break;
      }
      default: return;
    }

    if (!el) {
      // r2 m9: a live card that draws nothing (an unclassified record) is still a card of the server's list — counted, so
      // every later index the server says (a create's `at`, a move's from / to) means the same card here
      if (!this._loadingHistory) { const tail = this._windowEnd >= this._total; this._total++; this._windowEnd = tail ? this._total : this._windowEnd + 1; if (beforeIdx >= 0) this._chatMinimap?.shiftFrom?.(this._windowStart + beforeIdx); }
      return;
    }
    el.dataset.msgId = msg.id;
    if (msg.ts) el.dataset.ts = msg.ts; // for time-coordinate minimap positioning
    // Every per-element mark the VIEW owns (retraction §2.10, the executing-tool
    // dot §2.5) — re-derived here, at both replacement sites AND in the gap
    // renderer (chat-view-seek `_renderGapMsg`), never carried by the
    // element. Retraction survives a REBUILD because the normalizer
    // marks the message in record order, so a reload of the transcript shows
    // the same rewound history the live stream did — one code path for both.
    this._applyElementMarks(el, msg);
    this._elements.set(msg.id, el);
    if (beforeIdx >= 0 && beforeEl.parentNode === this._messageList) this._messageList.insertBefore(el, beforeEl); else this._messageList.appendChild(el);
    this._renderers.addWrapToggles(el);
    this._renderers.addOpenInEditorBtn(el);
    // Update window bounds for live messages (not history batch)
    if (!this._loadingHistory) {
      // A LIVE card is laid out at its real height in its first frame
      // (inc-mudv05ja-n5rv): appended below a pinned viewport it is off-screen,
      // so content-visibility paints it at the 80 px placeholder, the pin
      // scrolls to THAT bottom and the next frame the real height lands — the
      // follow chases every append. Batch loads reserve per slab already.
      this._reserveFreshHeights([el], { live: true });
      // r2 F4: a card drawn INSIDE a window that does not reach the tail grows that window by one, never to the tail
      const tail = this._windowEnd >= this._total;
      this._total++;
      this._windowEnd = tail ? this._total : this._windowEnd + 1;
      // r2 F3: the markers of the cards below an inserted one move down with them
      if (beforeIdx >= 0) this._chatMinimap?.shiftFrom?.(this._windowStart + beforeIdx);
      if (!this._pinned) this._scheduleScrollBtnSync(); // a one-screen view may just have outgrown its screen: ↓ appears
      // Update minimap with new user turns (CLI-injected page-image
      // attachments share the previous turnIndex — not a turn, no marker)
      if (msg.role === 'user' && !msg.imageAttachment) {
        const turn = { turnIndex: msg.turnIndex, startIdx: beforeIdx >= 0 ? this._windowStart + beforeIdx : this._total - 1, ts: msg.ts, role: 'user', ...turnPreviewOf(msg) }; // B-40f8: the server builders' ONE rule
        if (beforeIdx >= 0 && this._chatMinimap.insertTurn) this._chatMinimap.insertTurn(turn, this._total); else this._chatMinimap.addTurn(turn, this._total);
        // Huge-session (time-coordinate) minimap: extend the timeline too —
        // addTurn is a no-op in full-extent mode, and without this the map
        // froze at init time while the live session kept growing
        if (this._gapMinimapActive) { this._chatMinimap.appendFullTurn(turn); this._chatMinimap.knowTurn?.(msg, turn.startIdx); }   // 主开发 r15242 (b): its row knows its card and place
      }
      this._chatMinimap.setViewport(this._windowStart, this._windowEnd, this._total);
    }
    if (this._pinned && !this._loadingHistory) {
      // Live path trim (audit-confirmed): _trimTop was only ever called from
      // pagination, so a pinned chat streaming for DAYS grew the DOM without
      // bound. While pinned the user is at the bottom — dropping the oldest
      // rendered rows is invisible; scrolling up re-loads them via _extendTop.
      // NOT during batch loads (2.229.1 forensics): _extendBottom appends 50
      // messages through this path — the per-message trim+scrollToBottom
      // fired a storm of remove/compensate cycles per batch and the browser's
      // native scroll anchoring answered each with its own correction
      // (captured live: ±4000px oscillation between adjacent frames). Batch
      // callers trim ONCE at the end.
      this._trimTop();
      this._scrollToBottom();
    }
  }

  /** THE DELIVERY ORDER (lane midturn-order — the owner, 2026-11-07): the server moved ONE card (src/message-window.js
   *  `_moveBefore`): a person's message the agent had not read takes its place — below every record that happened while
   *  it waited, or back where it rode a tool result. `from` / `to` are its indices in the server's list (after the move).
   *  Both inside the window this view holds ⇒ moved in place; both outside ⇒ only the window's bounds shift when the card
   *  crossed it; one in, one out ⇒ the slab is re-read (never a guessed position). */
  /** E7 STEP THREE (主开发 r10702; src/server/card-lines.js): ONE op a landing — `lines` {id: line}: a card this view holds learns its
   *  file line (the slab's own `dataset.line`, so a jump by line finds it); `rekeys` [{from, to}]: a card keyed by its own bytes'
   *  hash takes its record's key (law 3) — every map of this view that holds the old id moves with it (never two ids for one card).
   *  A card this view does not hold: nothing (its next load carries the new id and line), but every ask on its way is told (`_gapOut`), of a card that stands here too: a picture's page brings its own copy of it. */
  _onLinesOp(op) {
    for (const r of Array.isArray(op.rekeys) ? op.rekeys : []) this._rekeyCard(r && r.from, r && r.to);
    for (const [id, line] of Object.entries(op.lines && typeof op.lines === 'object' ? op.lines : {})) {
      if (!Number.isInteger(line) || line < 0) continue;
      for (const met of this._gapOut || []) met(id, { srcLine: line });
      const msg = this._messages.find((m) => m.id === id);
      if (msg) msg.srcLine = line;
      const el = this._elements.get(id);
      if (el && el.dataset) el.dataset.line = String(line);
      this._chatMinimap?.learnLine?.(id, line);   // 主开发 r15242 (b): a live turn's row on the map learns it too
    }
  }
  /** the re-key of one card (主开发 r10970 B1): the page walks ITS census, REKEY_PAGE — every 'moved' row, and every Map and Set the list
   *  names by key, value and member, and every other Map and Set of the view (the belt). A view that already holds the card under its new key AND still holds the old one (a held
   *  create replayed onto a slab read after the re-key) re-reads itself: never two ids for one card. `rows`: the census (a suite's copy) */
  _rekeyCard(from, to, rows = REKEY_PAGE) {
    if (!from || !to || from === to) return;
    if (this._messages.some((m) => m.id === to)) {
      const i = this._messages.findIndex((m) => m.id === from);
      if (i < 0) { for (const met of this._gapOut || []) met(from, null, to); return; }   // read after the re-key: a page still on its way may have been read before it
      if (!this._readOnly) { this._reorderStale('rekey-twin'); return; }   // a live view re-reads itself
      // 主开发 r11038 S3 / r11151 T6 / r11211 W5: a READ-ONLY view never re-attaches (its stale-order heal returns early) — it drops the old
      // card IN PLACE (the move's own helper), then every OTHER holder of the old id moves to the new one by the census below (the kept
      // search hits, the pointer's aim, a pending rewind…). ITS COUNT AND BOUNDS STAY: a twin raises them only by its own live create (the
      // tail hold's replay, which only a send opens), and a read-only view sends nothing — its twin, where one ever comes, came with a slab
      // read that counted both cards as the hub's list did. NO ROAD gives a read-only view a twin today: a view-only window and a helper's
      // view attach under their own ids (no live op of the conversation reaches them); a live view made read-only at its end (_setReadOnly)
      // may meet a late `lines` op but holds no held create to replay
      this._dropFromWindow(from, i);
    }
    for (const [name, word, , move] of rows) {
      const x = name in this ? this[name] : null;
      if (x instanceof Map || x instanceof Set) pageMapSet(x, from, to);
      if (word === 'moved' && move) move(this, from, to);
    }
    for (const k of Object.keys(this)) { const x = this[k]; if (x instanceof Map || x instanceof Set) pageMapSet(x, from, to); }   // the belt: a Map or a Set made another way is walked too
  }

  _onMoveMessage(op) {
    const id = op && op.id, from = Number(op && op.from), to = Number(op && op.to);
    if (!id || !Number.isInteger(from) || !Number.isInteger(to) || from === to) return;
    this._chatMinimap?.moveCard?.(from, to);   // r2 F3: the marker follows its card (the whole conversation's indices)
    // r2 F4: A MOVE NEVER MOVES THE READER. A teleported view's window bounds are stale — it is judged by the ids it holds
    if (this._teleported) { this._moveInSlab(op); return; }
    const w = moveVerdict({ from, to, start: this._windowStart, end: this._windowEnd });
    this._trace?.('order:move', { id: String(id).slice(-12), from, to, kind: w.kind });
    if (w.kind === 'none') return;
    if (w.kind === 'shift+1' || w.kind === 'shift-1') { this._windowStart = w.start; this._windowEnd = w.end; return; }
    const i = this._messages.findIndex((m) => m.id === id);
    if (w.kind === 'leave') {
      if (i < 0) { this._reorderStale('move-leave-unheld'); return; }
      this._dropFromWindow(id, i);
      this._windowStart = w.start; this._windowEnd = w.end;
      return;
    }
    if (w.kind === 'enter') {
      if (i >= 0 || !op.message || op.message.id !== id || !this._drawInWindow(op.message, w.at)) { this._reorderStale('move-enter'); return; }
      this._windowStart = w.start; this._windowEnd = w.end;
      return;
    }
    const el = this._elements.get(id);
    if (i < 0 || !el) { this._reorderStale('move-unheld'); return; }
    const [msg] = this._messages.splice(i, 1);
    this._messages.splice(w.at, 0, msg);
    this._placeEl(el, w.at);
    if (this._pinned && !this._loadingHistory) this._scrollToBottom();
  }
  /** A CARD OF THE PAST (主开发 r15331): a browser session's start or end whose record was read after this history was drawn. It takes the
   *  place its time gives it, by the move's own road, as if it had stood past the list's end: drawn where this view holds that place, else
   *  only counted (a chat at its tail too). The reader stays where they are, and it is no new message: the ↓ count does not say it. */
  _onLateCard(msg, place) {
    if (this._loading) { this._windowGen = (this._windowGen || 0) + 1; if (this._room) this._room.gen = this._windowGen; }   // a page asked by the old places drops its slab (B-172e ③)
    if (this._laying) this._laying.past++;   // no new message (src/lib/chat-picture.js)
    const from = this._total++, held = this._teleported || (place.at >= this._windowStart && place.at < this._windowEnd);
    const put = () => { this._onMoveMessage({ id: msg.id, message: msg, before: place.before, from, to: place.at }); const el = this._elements.get(msg.id); if (el) this._reserveFreshHeights([el]); };
    if (held && !this._pinned) this._withViewportAnchor(put); else put();
    if (held && this._pinned) this._scrollToBottom();
    this._chatMinimap?.setViewport?.(this._windowStart, this._windowEnd, this._total);
  }
  /** Put the element of the card at window place `k` where its place is in the list: before the next card that is DRAWN
   *  (a card that draws nothing — an unknown-record notice — has no element: r3 m11, never a re-read), else after the
   *  nearest drawn card before it, else at the list's end. */
  _placeEl(el, k) {
    for (let j = k + 1; j < this._messages.length; j++) {
      const n = this._elements.get(this._messages[j].id);
      if (n && n.parentNode === this._messageList) { this._messageList.insertBefore(el, n); return; }
    }
    for (let j = k - 1; j >= 0; j--) {
      const p = this._elements.get(this._messages[j].id);
      if (p && p.parentNode === this._messageList) { p.after(el); return; }
    }
    this._messageList.appendChild(el);
  }
  /** A teleported slab (a seek into history: its window counters are stale) is judged by the ids it HOLDS: both ends held ⇒
   *  moved in place; the card held but not its place ⇒ it left the slab; its place held but not the card ⇒ drawn from the
   *  op's own copy; neither ⇒ nothing (the slab is history; returning to the tail reads the slab anew). */
  _moveInSlab(op) {
    const i = this._messages.findIndex((m) => m.id === op.id);
    const bi = op.before ? this._messages.findIndex((m) => m.id === op.before) : -1;
    if (i >= 0 && bi >= 0) {
      const el = this._elements.get(op.id), bEl = this._elements.get(op.before);
      const [msg] = this._messages.splice(i, 1);
      this._messages.splice(this._messages.findIndex((m) => m.id === op.before), 0, msg);
      if (el && bEl && bEl.parentNode === this._messageList) this._messageList.insertBefore(el, bEl);
    } else if (i >= 0) {
      // its place is a card this slab does not hold (one created after the jump, which a teleported view never draws): the
      // message STAYS — at the slab's end, after every card the slab holds (r3 m14: the reader's own jump target never
      // vanishes; no re-read, the anchor unmoved)
      const [msg] = this._messages.splice(i, 1);
      this._messages.push(msg);
      const el = this._elements.get(op.id);
      if (el) this._placeEl(el, this._messages.length - 1);
    } else if (bi >= 0 && op.message && op.message.id === op.id) this._drawInWindow(op.message, bi);
  }
  /** Drop ONE card this window holds (it moved out of it): its element, its slot, its rendered mark. */
  _dropFromWindow(id, i) {
    this._messages.splice(i, 1);
    const el = this._elements.get(id);
    if (el) { el.remove(); this._elements.delete(id); }
    this._renderedMsgIds.delete(id);
  }
  /** Draw ONE card (a move's copy) at place `at` of the window this view holds — before the card now at `at`, else after
   *  the window's last card. → drawn */
  _drawInWindow(msg, at) {
    const was = this._loadingHistory;
    this._loadingHistory = true;
    let el = null;
    try { el = this._renderDetached(msg); } finally { this._loadingHistory = was; }
    // _renderDetached appended it to _messages — it goes at its place
    const j = this._messages.findIndex((m) => m.id === msg.id);
    if (j >= 0) this._messages.splice(j, 1);
    this._messages.splice(Math.min(at, this._messages.length), 0, msg);
    if (!el) return true;   // a card that draws nothing still holds its slot
    this._placeEl(el, this._messages.indexOf(msg));
    return true;
  }
  /** A reorder this view cannot apply where it stands: the slab it holds is no longer the server's order — re-read it
   *  (the poisoned-watermark heal: the next attach asks for no seq and rebuilds from the full rung). */
  _reorderStale(why) {
    try { this._trace('order:stale', { why }); } catch { }
    this._seqPoisoned = true;
    if (this._readOnly) return;
    try { this._reattach(); } catch { }
  }

  // Edit an existing message → re-render in place
  // ── LANE ARTIFACTS-MODEL: the deliverables (src/artifacts.js rows; the server's registry) ──
  /** lane agent-window-no-pop: the card an agent's window leaves in THIS chat where the verdict opened nothing (`card`) —
   *  `{key, title, open}`, drawn above the composer (chat-input.js); Open is the person's door. */
  showAgentCard(card) { return this._chatInput?.showAgentCard?.(card) || null; }
  /** Open a deliverable in its kind's viewer BESIDE this chat (`from` — the Cmd+click door). lane artifacts-registries: a
   *  published page opens its /p/ link (an unpublished one its source file), a design the Design window. */
  // B-23e5 (a): `pressed` — the card, the chip's row; never the auto open (quiet)
  _openArtifact(b, { quiet = false, pressed = false } = {}) {
    if (b && b.kind === 'service') { const o = serviceOpenSpec(b); this.app.openBrowser?.(o.url, { proxy: o.proxy }); return; }   // r11956 M1: the Web view always (app.openBrowser stands, src/lib/app.js) — the dead tab-of-its-own branch out // lane artifacts-services: the Web view, never a new tab by default; -url: proxy mode for a proxied row
    if (!b || !b.path) return;
    if (b.kind === 'page' && b.url && (b.state === 'published' || b.presented)) { const u = new URL(b.url, location.origin).href; if (this.app.openBrowser) this.app.openBrowser(u); else window.open(u, '_blank'); return; }
    if (b.kind === 'design') { this.app.openDesign({ host: b.host || '', dir: b.path, sessionId: this.sessionId }); return; }
    this.app.openFile(b.path, b.name || b.path.split('/').pop(), { host: b.host || undefined, from: this.winInfo?.id || null, ...(quiet ? { quiet: true } : {}), ...(pressed && !quiet ? { attended: true } : {}) });
  }
  // ── LANE OUTBOX-SESSION-CHIP: the conversation wears its Outbox (src/outbox-chip.js verdict over lib/outbox-feed.js) ──
  /** The ids this conversation drafts under (the agent principal's id in every form — claude › backend › webui:<id>). */
  _outboxKeys() {
    const ids = this._getSessionIds?.() || {};
    return conversationKeys({ claudeId: ids.claudeId || null, backendSessionId: ids.backendSessionId || null, webuiId: this.sessionId });
  }
  /** B-e630: the conversation a «Connect <type>» row is asked in (its may-use facts: the Connect form's browser-profile fold). */
  _connectConversation() {
    const s = (this.app.sidebar?._allSessions || []).find((x) => x && x.webuiId === this.sessionId);
    const key = s && this.app.sidebar?._getSessionStateKey ? this.app.sidebar._getSessionStateKey(s) : null;
    return key ? { sessionKey: key, webuiId: this.sessionId } : null;
  }
  /** THE filter the chip opens the Outbox with: this conversation's keys + its name (the window's view state, never persisted).
   *  A subagent's viewer has none of its own (it drafts under its parent's id): null — the window shows the drafter of the row pressed. */
  _outboxFilter() {
    if (typeof this.sessionId === 'string' && this.sessionId.startsWith('sub-')) return null;
    const name = String((this.winInfo && (this.winInfo.name || this.winInfo.title)) || '').split(' — ')[0];
    return { keys: this._outboxKeys(), name: name || t('this conversation') };
  }
  /** Repaint the chip from the held rows (a broadcast, a read, the attach that names the session's ids) — the SAME verdict the
   *  filtered Outbox window's head counts (its message proposals and its API calls; acceptance r1 N1). */
  _paintOutboxChip() {
    if (this._disposed || !this._outboxWears) return;
    this._statusBar?.setOutbox(conversationOutbox(this._outboxKeys()));
  }
  /** A subagent's viewer wears none: its proposals carry its parent's id and are the parent conversation's chip. */
  _wireOutboxChip() {
    if (typeof this.sessionId === 'string' && this.sessionId.startsWith('sub-')) return;
    this._outboxWears = true;   // before onOutbox: it tells the rows it already holds at once
    this._outboxOff = onOutbox(this.app, () => this._paintOutboxChip());
  }
  /** The Artifacts chip: the server's list for the WHOLE conversation (debounced; a burst of edits = one read).
   *  B-360d: `open` = the view's own open (its build, its attach): a hidden view OWES that read (_chipRead). A live
   *  re-read (a born or re-resolved artifact) is asked hidden or not: an open Artifacts window of this conversation
   *  follows it (publishArtifacts). One live call inside the debounce window makes the read a live one. `grew`: what stands above the list joined
   *  it (主开发 r18380 c), and that answer says so (`v.grew`): an open list keeps the row under the pointer where it is (artifact-card.js holdUnderPointer) */
  _refreshArtifacts({ open = false, grew = false } = {}) {
    if (this._readOnly || !this.sessionId) return;
    if (grew) this._artifactsGrew = true;
    clearTimeout(this._artifactsTimer);
    if (!open) this._artifactsLive = true;
    this._artifactsTimer = setTimeout(() => {
      const live = !!this._artifactsLive, older = !!this._artifactsGrew; this._artifactsLive = this._artifactsGrew = false;
      const ask = () => fetch(`/api/artifacts?sessionId=${encodeURIComponent(this.sessionId)}`).then((r) => r.json()).then((v) => { if (older && v) v.grew = true; this._statusBar?.setArtifacts(v); publishArtifacts(this.sessionId, v); }).catch(() => { }); // lane artifacts-list-scale: an open Artifacts window of this conversation follows
      if (live) { this._chipsOwed?.delete('artifacts'); ask(); } else this._chipRead('artifacts', ask);
    }, 250);
  }
  /** B-360d (the window-open fan-out, lane bl-loop-b): a HIDDEN view's chip reads are OWED, not asked. A page that
   *  restores many windows over its desktops asked about five reads a window at once (the artifacts list, the pages,
   *  the designs, the touches' ring, the published files' pages), for views nobody sees, on the hub's six sockets. An owed read is kept by its name
   *  (a view that owes one read three times asks it once) and asked when the view is SHOWN (_applySuspend → _askOwedChips);
   *  a shown view asks at once, as before. → true when asked now */
  _chipRead(name, fn) {
    if (this._disposed) return false;
    if (this._offShow) { (this._chipsOwed || (this._chipsOwed = new Map())).set(name, fn); return false; }
    this._chipsOwed?.delete(name);
    fn();
    return true;
  }
  /** The reads owed while hidden, asked once each (the resume). An owed read that throws is SAID on the console, by its name
   *  (a chip that never filled can be traced to the read that never came); the others are still asked. */
  _askOwedChips() {
    const owed = this._chipsOwed;
    if (!owed || !owed.size || this._disposed) return;
    this._chipsOwed = null;
    for (const [name, fn] of owed) { try { fn(); } catch (e) { console.warn(`[chat-view] the owed chip read «${name}» could not be asked:`, (e && e.message) || e); } }
  }
  /** A card's LIVE birth: the chip re-reads; a doc the agent just WROTE opens beside the chat when the setting is on
   *  and this chat is on screen (artifacts.autoOpenDocs; the server marks only a doc's write-birth — an edit never re-opens).
   *  lane artifacts-auto-open-quiet: that open is QUIET (PURE quietOpenVerdict — never the focus, the caret or the
   *  keyboard; the phone opens nothing) and the first one on this device says where the switch is, once. */
  _onArtifactCard(msg, live) {
    this._refreshArtifacts();
    const b = msg?.content?.[0];
    if (!live || !b || !b.autoOpen || this._loadingHistory || this._suspended) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    const verdict = quietOpenVerdict({ auto: true, phone: !!this.app.isMobile, setting: this.app.settings?.get('artifacts.autoOpenDocs') ?? true });
    if (verdict !== 'quiet') return;
    this._openArtifact(b, { quiet: true });
    let taught = true; try { taught = !!localStorage.getItem(TAUGHT_KEY); } catch { }
    if (!teachVerdict({ verdict, taught })) return;
    try { localStorage.setItem(TAUGHT_KEY, '1'); } catch { }
    showToast(t('A document the agent wrote opened beside the chat'), { duration: 10000, actions: [{ label: t('Turn off'), run: () => this.app.settings?.set('artifacts.autoOpenDocs', false) }] });
  }

  /** LETTERS MORE ON AN OPEN CARD (row B-f955, src/letters.js): the edit of ever, made here from the text this card has. A card that is not in this window, or has ended: nothing, its page or its end brings it whole.
   *  Where some before them are missing the hub is asked, once a second at most: the next letters are the whole text of each card that is open */
  _onLetters(op) {
    let i = this._messages.length - 1; while (i >= 0 && this._messages[i].id !== op.id) i--;   // (it stands near the end)
    const msg = this._messages[i], block = msg && msg.status === 'streaming' && msg.content && msg.content[0]; if (!block || typeof block.text !== 'string') return;
    const now = lettersOnto(block.text, op.at, op.text);
    if (now.ask && !(Date.now() - (this._lettersAskedAt || 0) < 1000)) this._askLetters(op.sessionId);
    if (typeof now.text === 'string') this._onEditMessage(op.id, { content: [{ ...block, text: now.text }] });
  }
  /** THE CARDS OF THE HELPERS WHOSE ROWS SAY «being read» (row B-512b), asked for by their calls where the list these rows came from is kept nowhere (`cardReading: 'ask'`: a View
   *  History, an older page, the first page of the window that made its chat; 'again': its card stands and is only looked at anew, so its row says nothing). Each comes as an edit of its row, to
   *  this window alone. Once a row that is laid, and again on a new socket (`anew`): what the old one was owed went with it. Behind the drawing, one ask for all it laid. A READ-ONLY WINDOW asks
   *  for every such row, also one whose list the hub gives its cards by itself (`true`): it is none of that list's windows (a page out of a chat that runs), or is one no more (its session ended) */
  _askCards({ anew = false } = {}) {
    if (anew) this._cardsAsked = null;
    if (this._cardsAskTimer || this._disposed) return;
    this._cardsAskTimer = setTimeout(() => {
      this._cardsAskTimer = null;
      if (this._disposed) return;
      const asked = this._cardsAsked || (this._cardsAsked = new Set()), calls = this._messages.filter((m) => m.cardReading && (m.cardReading !== true || this._readOnly) && m.toolCallId && !asked.has(m.toolCallId)).map((m) => m.toolCallId).slice(-64);   // the hub's bound; the newest: they are on the screen
      const { backend, backendSessionId, host } = calls.length ? this._getSessionIds() : {};
      if (!backendSessionId || host) return;
      for (const id of calls) asked.add(id);
      this.ws.send({ type: 'cards-ask', sessionId: this.sessionId, backend, backendSessionId, calls });
    }, 0);
  }
  _askLetters(sessionId = this.sessionId) { this._lettersAskedAt = Date.now(); this.ws.send({ type: 'letters-ask', sessionId }); }
  _onEditMessage(id, fields) {
    for (const met of this._gapOut || []) met(id, fields);   // 主开发 r16007: EVERY edit is told to a page on its way, also where the card stands in this window: a jump's page brings its own copy of it (chat-view-seek.js _editsMeanwhile)
    // Update stored message
    let msgIdx = this._messages.findIndex(m => m.id === id);
    if (msgIdx < 0 && fields.cardReading === false && (msgIdx = this._messages.findIndex((m) => m.role === 'tool' && m.toolCallId === fields.toolCallId)) >= 0) id = this._messages[msgIdx].id;   // row B-512b: the answer to `cards-ask` names no row of this window's but the call: a helper's card finds its start's row by it
    if (msgIdx < 0) { this._editGapCard?.(id, fields); return; }   // 主开发 r10571 (d): a card drawn on an OLDER page (src/lib/chat-view-seek.js)
    const msg = this._messages[msgIdx];
    if ('cardReading' in fields && (!msg.cardReading || msg.cardReading === 'again') && JSON.stringify([msg.status, msg.content, msg.taskInfo]) === JSON.stringify([fields.status ?? msg.status, fields.content ?? msg.content, fields.taskInfo ?? msg.taskInfo])) { msg.cardReading = false; return; }   // row B-512b: said twice (this window asked, and the list was given it), or looked at anew and nothing has changed: drawn once
    // the settle chip's deadline on THIS browser's clock (lane claude-steer-inject r6, the hub-clock law): the hub says `until`
    // and its own `now` together — the offset between the two clocks never enters the countdown
    if (fields.settling && Number(fields.settling.until) > 0 && Number(fields.settling.now) > 0) fields.settling = { ...fields.settling, localUntil: Date.now() + (Number(fields.settling.until) - Number(fields.settling.now)) };
    Object.assign(msg, fields);
    // A Workflow launch ack just landed → status-bar chip for the running run
    if (msg.toolName === 'Workflow' && fields.content && !this._loadingHistory) {
      const out = msg.content?.[0]?.output || '';
      const runId = out.match(/Run ID:\s*(wf_[\w-]+)/)?.[1];
      if (runId && !this._cards) { const nm = workflowNameFromAck(msg.content?.[0]?.input, out); this._statusBar.trackWorkflow(runId, nm ? shortWorkflowName(nm) : null, nm || null); }
    }
    this._syncReviewAvailability();

    // LANE BROWSER-PROPOSE: the proposal card is PATCHED IN PLACE (the server's edit carries only `content`) — the
    // element, its buttons and the pointer over them stay; a re-created card would blink on every progress step
    if (msg.noticeKind === 'browser-proposal' && fields.content && !fields.status) {
      const el = this._elements.get(id);
      if (el) this._renderers.patchProposal(el, msg);
      return;
    }

    // LANE ARTIFACTS-MODEL: a deliverable's card is PATCHED IN PLACE on every later write / edit (never re-created)
    if (msg.noticeKind === 'artifact' && fields.content && !fields.status) {
      const el = this._elements.get(id);
      if (el) this._renderers.patchArtifact(el, msg);
      this._refreshArtifacts();
      return;
    }

    // lane reset-path R3: a card that offered a reset credit, answered by a later fact (the credit used, the
    // limit reset) — PATCHED IN PLACE: the button becomes one outcome line; the card is never re-created
    if ('resetCredit' in fields && !fields.status) {
      const el = this._elements.get(id);
      if (el) this._renderers.patchResetCredit(el, msg);
      return;
    }

    // lane exit-calls-in-history: the live Machines card upgraded THIS pending Bash call (message-manager `exitCard`) — the
    // call is re-drawn as its machine card (renderToolMsg → exitCallCardOf), never a second card
    // …and row B-512b: the row of a start whose helper's card was still being read: here is the card, or the word that there is none. The rows of the last
    // screen may all change within seconds of an opening, so the reader who went up is held in place, and not by a row that the window's top edge cuts: it
    // is the one that goes. (A helper that still works has no end for a status: the redraw below never looks at one)
    if (('exitCard' in fields && !fields.status) || 'cardReading' in fields) {
      const el = this._elements.get(id), newEl = el && msg.role === 'tool' ? this._renderers.renderToolMsg(msg) : null, put = () => this._swapMessageEl(el, newEl, id);
      if (newEl && (!('cardReading' in fields) || this._pinned)) put(); else if (newEl) { this._withViewportAnchor(put, el.offsetTop < this._messageList.scrollTop ? [el] : null); this._scheduleScrollBtnSync(); }
      if (newEl && 'cardReading' in fields && this._pinned) this._scrollToBottom();
      return;
    }

    // The CLI record uuid arrived after the bubble was drawn (the wrapper's frame_stamp, B-437e): «Rewind to here» follows
    if (POINT_FIELDS.some((k) => k in fields)) this._renderers.patchRewindBtn(this._elements.get(id), msg);
    // Queue chip: a cheap in-place swap. A full re-render here would rebuild
    // the whole bubble (markdown, images, fold state) for a one-word badge.
    if ('queueState' in fields || 'settling' in fields || 'queueWait' in fields) {
      const el = this._elements.get(id);
      if (el) ChatRenderers.applyQueueChip(el, msg, this._queueChipSteer(msg), this._undeliveredActsOf ? this._undeliveredActsOf(msg) : null, this._handingWords(msg, { steerStops: this._steerStops() }));
      this._chatInput?.setQueueWait?.(this._queueWaitNow());   // B-f3d9 U2b: the strip's head follows the running turn's facts
    }

    // Status transitions
    if (fields.status === 'complete' || fields.status === 'error' || fields.status === 'interrupted') {
      // Re-render completed messages in case content changed while pending/local.
      const oldEl = this._elements.get(id);
      if (oldEl) {
        let newEl;
        switch (msg.role) {
          case 'user': newEl = this._renderers.renderUserMsg(msg); break;
          case 'tool': newEl = this._renderers.renderToolMsg(msg); break;
          case 'assistant': newEl = this._renderers.renderAssistantMsg(msg); break;
          default: {
            const result = this._renderers.renderSystemMsg(msg);
            newEl = result?.el || null;
            break;
          }
        }
        if (newEl) {
          this._trace?.('editReplace', { id, status: fields.status });
          this._swapMessageEl(oldEl, newEl, id);
        }
      }
    }

    // Streaming text update → coalesce to one re-render per frame: each delta
    // re-parses the FULL accumulated markdown + linkify passes, so per-delta
    // rendering is O(n²) over a long response and churns the DOM subtree
    if (fields.content && msg.status === 'streaming') {
      if (!this._streamRenderPending) this._streamRenderPending = new Set();
      this._streamRenderPending.add(id);
      if (!this._streamRenderRaf) {
        // 150ms throttle on top of the frame coalescing (2.338.0): each pass
        // re-parses the FULL accumulated markdown (marked+DOMPurify+3 linkify
        // regex sweeps) — per-frame on a long answer is O(n²) main-thread
        // burn. 150ms is invisible next to token cadence.
        const wait = Math.max(0, 150 - (performance.now() - (this._lastStreamRenderAt ?? -150)));
        this._streamRenderRaf = setTimeout(() => requestAnimationFrame(() => {
          this._streamRenderRaf = null;
          const began = this._lastStreamRenderAt = performance.now();
          const ids = this._streamRenderPending; this._streamRenderPending = new Set();
          for (const mid of ids) this._renderStreamingText(mid);
          const took = performance.now() - began;
          this._lastStreamRenderAt += Math.max(0, took + Math.min(3000, 2 * took) - 150);   // a text that takes long to read is not read again before twice that time has gone by, three seconds at the longest (row B-45c9)
        }), wait);
      }
    }

    // Streaming label driven by server broadcast — no client-side sync needed here

    if (this._pinned) this._scrollToBottom();
    else if (this._leftEnd || this._scrollBtn?.classList.contains('hidden')) this._scheduleScrollBtnSync();   // they left the end by a few px: ↓ comes as the reply grows out of sight

    // Permission update
    if (fields.permission) {
      const el = this._elements.get(id);
      // B-1b6a: a card that ended without a result reads its request for the words of its HEAD (src/helper-ask.js callEndOf): news of the
      // request alone (withdrawn, let go by a rule, what became of a late Allow) draws the whole card again, never the line under it only
      const whole = el && !fields.status && msg.role === 'tool' && msg.toolStatus === 'error' ? this._renderers.renderToolMsg(msg) : null;
      if (whole) this._swapMessageEl(el, whole, id);
      else if (el) this._renderers.renderPermissionOverlay(el, msg);
      // The overlay mutates the card IN PLACE — no childList change, so the
      // runs observer never fires. Re-evaluate directly: an unresolved
      // permission must pop its card out of a collapsed run (and a resolve
      // lets it fold back in).
      this._updateRuns();
    }

    // A HELPER's asks on its Agent card (lane S1): patched in place — the card, and any half-made
    // answer on another ask, stays put; a pending ask pops the card out of a fold
    if (fields.helperAsks || (fields.taskInfo && Array.isArray(msg.helperAsks) && msg.helperAsks.length)) {
      const el = this._elements.get(id);
      if (el) this._renderers.renderHelperAsks(el, msg);
      this._updateRuns();
    }
    // …and an ask this card SETTLED leaves the waiting chip at once — a normalizer that publishes no
    // pending-asks op (codex, ACP) would otherwise leave the chip naming an answered card until re-attach
    if ((fields.permission || fields.helperAsks || fields.taskInfo) && (this._asksAll || this._pendingAsks)?.length) this._prunePendingAsks(msg);

    // Task info update — delegate to status bar
    if (fields.taskInfo) {
      this._statusBar.updateTask(fields.taskInfo, msg.toolCallId, msg.content);
      // …and the helper card's OWN chip (lane S1): a stopped helper read "⟳ running" in its title
      // while the line under it said "finished" — the chip was drawn once, at render
      if (msg.toolName === 'Agent' && msg.role === 'tool') this._patchAgentChip(id);
      // LIVE WORKFLOW CARD (2.369.118): the phases/agent chips live IN the card.
      // PATCHED IN PLACE (inc-mudv05ja-n5rv): re-creating the card on every
      // task_progress painted it at its content-visibility placeholder for a
      // frame and restarted every running chip's pulse — the workflow window
      // was the loudest flicker in the owner's rings. The status chip, the
      // phases/agent chips (keyed by agentId) and the ✓ summary line are
      // updated inside the SAME element, coalesced per card to one pass per
      // frame / 150 ms like the streaming text. Agent cards are excluded on
      // purpose — their live status line is drawn by _onSubagentMessage.
      if ((fields.taskInfo.type === 'workflow' || fields.taskInfo.workflow) && msg.role === 'tool') {
        this._scheduleWorkflowPatch(id);
      }
      // TERMINAL state also freezes the AGENT CARD's live status line
      // (2.233.1, real report "已经回复完了还写着回应中"): the line is only
      // ever redrawn by _onSubagentMessage, so after the last subagent
      // message it kept whatever activity was in flight ("responding")
      // forever. Background agents' completion arrives as the
      // <task-notification> wakeup (2.233.0), which now lands here.
      if (fields.taskInfo.status && fields.taskInfo.status !== 'running') {
        this._freezeAgentStatus(msg.toolCallId, fields.taskInfo.status);
      } else if (fields.taskInfo.status === 'running') this._thawAgentStatus(msg.toolCallId, !!fields.taskInfo.waits);
    }
  }

  /** The server's verdict on a Workflow run (2026-09-26, src/workflow-disk.js):
   *  `{status:'stalled', stall}` or null. A card whose taskInfo still says
   *  running (the stream never saw the run end) draws Stalled instead of ⟳ when
   *  the run's files say nothing has happened for 10 minutes. Only a CHANGE
   *  patches the cards naming the run (their View Workflow button carries it). */
  _setWorkflowVerdict(runId, verdict) {
    if (!runId || this._disposed) return;
    const m = (this._wfVerdicts ||= new Map());
    const next = verdict && verdict.status === 'stalled' ? { status: 'stalled', stall: verdict.stall || null } : null;
    if (JSON.stringify(m.get(runId) || null) === JSON.stringify(next)) return;
    if (next) m.set(runId, next); else m.delete(runId);
    for (const [id, el] of this._elements) {
      const btn = el?.querySelector?.('.chat-tool-use > .chat-tool-label > .chat-workflow-view-btn');
      if (btn && btn.dataset.wfRun === runId) this._scheduleWorkflowPatch(id);
    }
  }

  _workflowVerdict(runId) { return (runId && this._wfVerdicts?.get(runId)) || null; }

  /** Coalesce live Workflow-card patches: one pass per frame, at most one per
   *  150 ms per view (the `_renderStreamingText` cadence). */
  _scheduleWorkflowPatch(id) {
    (this._wfPatchPending ||= new Set()).add(id);
    if (this._wfPatchTimer) return;
    const wait = Math.max(0, 150 - (Date.now() - (this._lastWfPatchAt || 0)));
    this._wfPatchTimer = setTimeout(() => requestAnimationFrame(() => {
      this._wfPatchTimer = null;
      if (this._disposed) return;
      this._lastWfPatchAt = Date.now();
      const ids = this._wfPatchPending; this._wfPatchPending = new Set();
      for (const mid of ids) { try { this._patchWorkflowCard(mid); } catch { /* the status bar already has it */ } }
    }), wait);
  }

  /** THE LIVE WORKFLOW CARD, UPDATED INSIDE ITS OWN ELEMENT (inc-mudv05ja-n5rv).
   *  The fragments come from the SAME renderer methods the card render uses
   *  (`renderTaskChip`, `renderWorkflowLive`); a chip already in place keeps its
   *  node (data-state / title / label updated, the dot element untouched so
   *  `chat-wf-pulse` never restarts), `<details>` open state and the View
   *  Workflow button are never touched. A card without the label row (never a
   *  shape the renderer produces) falls back to the ONE swap point. */
  _patchWorkflowCard(id) {
    const el = this._elements.get(id);
    const msg = this._messages.find((m) => m.id === id);
    if (!el || !msg || !el.isConnected) return;
    // a card that draws nothing from taskInfo (still a pending tool_call, an error
    // result) is left alone — a fresh render of it would draw none of this
    if (!this._renderers.drawsWorkflowCard(msg)) return;
    const ti = msg.taskInfo;
    const label = el.querySelector('.chat-tool-use > .chat-tool-label');
    if (!label) { const newEl = this._renderers.renderToolMsg(msg); if (newEl) this._swapMessageEl(el, newEl, id); return; }
    const frag = (html) => { const tpl = document.createElement('template'); tpl.innerHTML = html.trim(); return tpl.content.firstElementChild; };
    // ① the lifecycle chip (inside the label, before the View Workflow button) —
    // with the server's stalled verdict for the run the button names
    const runId = label.querySelector(':scope > .chat-workflow-view-btn')?.dataset.wfRun || '';
    const chipHtml = this._renderers.renderTaskChip(ti, this._workflowVerdict(runId)).trim();
    const oldChip = label.querySelector(':scope > .chat-task-status-chip');
    if (!chipHtml) oldChip?.remove();
    else if (!oldChip) label.insertBefore(frag(chipHtml), label.querySelector(':scope > .chat-workflow-view-btn'));
    else if (oldChip.outerHTML !== chipHtml) {
      const nc = frag(chipHtml);   // the same node, its class / tooltip / words updated
      if (oldChip.className !== nc.className) oldChip.className = nc.className;
      if (oldChip.getAttribute('title') !== nc.getAttribute('title')) { if (nc.hasAttribute('title')) oldChip.setAttribute('title', nc.getAttribute('title')); else oldChip.removeAttribute('title'); }
      if (oldChip.textContent !== nc.textContent) oldChip.textContent = nc.textContent;
    }
    // ② the phases + agent chips, keyed
    const liveHtml = this._renderers.renderWorkflowLive(ti);
    const oldLive = label.parentElement.querySelector(':scope > .chat-wf-live');
    if (!liveHtml) oldLive?.remove();
    else if (!oldLive) label.after(frag(liveHtml));
    else if (oldLive.outerHTML !== liveHtml) this._morphWorkflowLive(oldLive, frag(liveHtml));
    // ③ the ✓ line of the result expander follows the task's own summary
    if (ti?.summary) {
      const sums = label.parentElement.querySelectorAll(':scope > details.chat-diff > summary.chat-diff-summary');
      const last = sums[sums.length - 1];
      const txt = '\u2713 ' + String(ti.summary).slice(0, 160);
      if (last && last.textContent !== txt) last.textContent = txt;
    }
  }

  /** Keyed morph of `.chat-wf-live`: phases by `data-phase`, chips by
   *  `data-agent-key`; a node is only MOVED when the order really changed. */
  _morphWorkflowLive(oldLive, next) {
    const oldPhases = new Map([...oldLive.querySelectorAll(':scope > .chat-wf-phase')].map((p) => [p.dataset.phase, p]));
    const oldChips = new Map([...oldLive.querySelectorAll('.chat-wf-agent')].map((c) => [c.dataset.agentKey, c]));
    const keep = new Set();
    let at = oldLive.firstElementChild;
    for (const np of [...next.children]) {
      let target;
      if (np.classList.contains('chat-wf-phase')) {
        target = oldPhases.get(np.dataset.phase) || np.cloneNode(false);
        const title = np.querySelector(':scope > .chat-wf-phase-title');
        let t0 = target.querySelector(':scope > .chat-wf-phase-title');
        if (!t0) { t0 = title.cloneNode(true); target.prepend(t0); } else if (t0.textContent !== title.textContent) t0.textContent = title.textContent;
        let cAt = t0.nextElementSibling;
        for (const nc of [...np.querySelectorAll(':scope > .chat-wf-agent')]) {
          let c = oldChips.get(nc.dataset.agentKey);
          if (c) {
            oldChips.delete(nc.dataset.agentKey);
            for (const a of ['data-state', 'title']) if (c.getAttribute(a) !== nc.getAttribute(a)) c.setAttribute(a, nc.getAttribute(a));
            // label text + tool span, never the dot
            const dot = c.querySelector(':scope > .chat-wf-dot');
            const want = [...nc.childNodes].filter((n) => !(n.nodeType === 1 && n.classList.contains('chat-wf-dot')));
            const have = [...c.childNodes].filter((n) => n !== dot);
            const same = want.length === have.length && want.every((n, i) => (n.nodeType === 1 ? n.outerHTML === have[i].outerHTML : n.textContent === have[i].textContent && have[i].nodeType === n.nodeType));
            if (!same) { for (const n of have) n.remove(); for (const n of want) c.appendChild(n); }
          } else c = nc;
          if (c !== cAt) target.insertBefore(c, cAt); else cAt = cAt.nextElementSibling;
        }
        // chips that left this phase (moved elsewhere they were already re-inserted; the rest go)
        while (cAt) { const nx = cAt.nextElementSibling; if (cAt.classList.contains('chat-wf-agent') && !keep.has(cAt)) cAt.remove(); cAt = nx; }
      } else {
        // the foot (tally + usage): no animation inside, replaced when different
        const of = oldLive.querySelector(':scope > .chat-wf-foot');
        target = of && of.outerHTML === np.outerHTML ? of : np;
      }
      keep.add(target);
      for (const c of target.querySelectorAll('.chat-wf-agent')) keep.add(c);
      if (target !== at) oldLive.insertBefore(target, at); else at = at.nextElementSibling;
    }
    while (at) { const nx = at.nextElementSibling; if (!keep.has(at)) at.remove(); at = nx; }
  }

  // Render the latest streaming text for a message (called once per rAF batch)
  _renderStreamingText(id) {
    if (this._disposed) return;
    const msg = this._messages.find(m => m.id === id);
    const oldEl = this._elements.get(id);
    if (!msg || !oldEl || msg.status !== 'streaming') return;
    const textDiv = oldEl.querySelector('.chat-text');
    if (textDiv && msg.content[0]?.type === 'text') {
      const own = stripAnsi(msg.content[0].text), said = mayBe(own) ? { text: '' } : readMark(own); if (said.marked && !oldEl.querySelector('.chat-to-user')) textDiv.insertAdjacentHTML('beforebegin', toUserHtml()); textDiv.innerHTML = this._renderers.renderMarkdown(said.text, { vsLinks: true, streaming: true });   // the assistant text's streaming frame: the option on, as its block
      this._renderers.addDiagrams(textDiv); // lane chat-mermaid: a fence closed mid-stream draws (from the cache on every later frame)
    } else if (msg.content[0]?.type === 'thinking') {
      const summaryEl = oldEl.querySelector('.chat-thinking-label') || oldEl.querySelector('.chat-thinking summary'); // the label alone: the summary also holds the Copy door (lane think-tools-phone)
      const preEl = oldEl.querySelector('.chat-thinking pre');
      const detailsEl = oldEl.querySelector('.chat-thinking');
      if (detailsEl) detailsEl.open = true;
      if (summaryEl) summaryEl.textContent = t('Thinking');
      if (preEl) preEl.textContent = stripAnsi(msg.content[0].text || '');
      // A streaming thinking card can start empty (tagged hidden at create)
      // and fill in — untag the moment real text lands so it becomes visible.
      if ((msg.content[0].text || '').trim()) oldEl.classList.remove('chat-empty-thinking');
    }
    if (this._pinned) this._scrollToBottom();
    else if (this._leftEnd || this._scrollBtn?.classList.contains('hidden')) this._scheduleScrollBtnSync();
  }

  // Handle meta ops (usage, cost, turn_complete)
  /**
   * Verdict of a mid-session set_permission_mode (2.195.0). Success → keep the
   * badge + persist as the session's per-session permission (resume respawns
   * with it — the old switch was durable NOWHERE, so any restart clamped back).
   * Refusal (the CLI rejects bypassPermissions unless the session was LAUNCHED
   * bypass-capable — verified on 2.1.215) → revert the optimistic badge and
   * offer the working path: restart this conversation with the mode as a
   * launch flag (history preserved via --resume).
   */
  async _onPermissionModeAck({ ok, mode, error, undelivered = false, over, final = false, by }) {
    // The ack is BROADCAST to every attached client — only the INITIATOR
    // (the window that pressed: the hub says its name back, `by`) may
    // pop dialogs; other tabs just sync the badge. Review-confirmed:
    // unconditional handling made BOTH tabs offer the restart → double
    // kill+resume flap.
    // The successful mode is NOT saved by the page: the HUB saves it with the
    // conversation at the CLI's confirmation (src/stated-picks.js, 主开发
    // r15027), once for every page, and it alone hears the CLI leave a plan
    // the person allowed (a frozen 'plan' would relaunch every resume into
    // plan mode). Of the page's own acts only the explicit
    // restart-with-bypass persists (its whole point is the launch flag).
    // Never judged by the badge's way back: an init, a status or the yes for an
    // older pick clears it while a later pick is on its way, and that one's
    // refusal or loss was then said to nobody.
    const mine = !!by && by === this._statusBar?._pressBy;   // a word with no name is nobody's
    if (ok) {
      if (this._resetPending?.chatStatus) this._resetPending.chatStatus.permissionMode = mode;   // a rebuild is pending: the status it holds is older than this word, and is laid over the badge with it
      this._statusBar?.setPermMode(mode);
      return;
    }
    // THE BADGE SHOWS THE MODE IN FORCE in every window: a press of this one
    // that another window's took the place of has no word of its own. A press
    // still on its way is shown again by its yes.
    this._statusBar?.revertPermMode();
    if (!mine) return;
    if (undelivered) { showToast(over === 'card' ? t('The permission mode you picked does not hold: a switch to another mode was accepted on a card after it.') : t('The new permission mode did not reach the agent: it was not changed. Pick it again.'), { type: over === 'card' ? 'info' : 'error', duration: 8000 }); return; }   // 主开发 r15374: nobody refused it, so no restart is offered
    if (mode === 'bypassPermissions' && !final) {   // final: the agent itself refused it, a restart asks it again
      const go = await showConfirmDialog({
        title: t('Restart in bypassPermissions?'),
        message: [t('The CLI refuses switching a running session to bypassPermissions (it must be launched with that mode). Restart this conversation with bypassPermissions? The history is kept — it resumes where you left off.'), this._modeArgsSay(mode)],
        confirmText: t('Restart session'),
      });
      if (go) this._restartWithPermission('bypassPermissions');
      else showToast(error || t('Permission mode unchanged'), { type: 'error', duration: 5000 });
    } else {
      showToast(error || t('Permission mode change refused by the CLI'), { type: 'error', duration: 6000 });
    }
  }

  /** Kill + resume with the mode persisted as the per-session permission
   *  override (the billing-switcher dance: geometry survives, transcript
   *  flushes before --resume). */
  _restartWithPermission(mode) {
    if (this._endedFork || this._forkHold) return;   // 主开发 r13606 S4 / r13614 L2: an ended (or held) fork's window restart-resumes nothing (it would resume the source)
    const row = this.app._rowOfWindow?.(this.sessionId); if (row?.standing) { this.app._restartId(row, '', { exact: true }); return; }   // row B-8656: cleared, and its new conversation is not held yet: why is said, and nothing ends
    const ids = this._getSessionIds();
    const backendSessionId = ids.backendSessionId || this.winInfo?._openSpec?.backendSessionId;
    const cwd = ids.cwd || this.winInfo?._openSpec?.cwd || '';
    if (!backendSessionId || !cwd || this.app._isWaitingFork?.(this.sessionId)) { showToast(t('Session id not known yet — try again after the first reply'), { type: 'error' }); return; }   // row B-34bd: a waiting fork shows its source's
    if (this.app._forkHolds?.({ backend: ids.backend, id: backendSessionId, hostId: ids.host, except: this.sessionId, mode: 'chat', go: () => { if (!this._disposed) this._restartWithPermission(mode); } })) return;
    const at = this.app?._openStartNow?.();   // B-c87d r671: the restart's start is its press, read before the kill and the flush's wait
    const restart = () => {
      this._persistSessionConfig({ permission: mode, permissionByHand: mode }, { names: true });   // row B-4492: a person said yes to it
      const backend = ids.backend || 'claude';
      const name = this.app.sidebar?.getCustomName?.({ backend, backendSessionId }) || this.winInfo?.name || t('Session');
      const winId = this.winInfo?.id, killed = this.sessionId;
      const winBounds = winId ? this.app._snapshotWinBounds?.(this.app.wm.windows.get(winId)) : undefined;
      this.app.killSession(this.sessionId, backendSessionId);
      setTimeout(() => {
        if (!this._ownsWindow()) return; // its window went (or was re-made) during the flush — a disposed view never acts (r3 N4)
        // the window is the row: resumeSession re-opens it as itself (r2 N1) — the killed session is the one it replaces
        this.app.resumeSession(backendSessionId, cwd, name, {
          mode: 'chat', backend, backendSessionId, fromWin: this.winInfo?.id || winId, excludeWebuiId: killed || undefined,   // the id read after the wait (r2355)
          hostId: ids.host || undefined, winBounds, permission: mode, openAt: at,
        });
      }, 900); // let the CLI flush its transcript before --resume
    };
    if (!row || !this.app._goesOnByItself?.(row)) { restart(); return; }
    // row B-8656: this page may not have heard of a clear yet: the hub says which conversation the window runs, before anything of it is saved or ended
    this.app._restartId(row, backendSessionId, { exact: true }).then((id) => { if (id && !this._disposed && !this._endedFork && !this._forkHold) restart(); });
  }

  /** row B-4492: the default extra args may start it in another mode than the one a restart asks for: said with the question */
  _modeArgsSay(mode) { return defaultArgsSay(this.app?.settings, this._getSessionIds().backend || 'claude', { picked: mode, hand: true }); }

  _persistSessionConfig(patch, how = {}) {   // `how`: setSessionConfig's (`names`: a mode, by a person's press)
    if (this._endedFork || this._forkHold) return;   // 主开发 r13606 S4 / r13614 L2: an ended (or held) fork's picks write no conversation's config (its live row, until the list drops it, names the source)
    try {
      const sb = this.app?.sidebar;
      if (!sb?.setSessionConfig) return;
      const match = (sb._allSessions || []).find(x => x.webuiId === this.sessionId);
      const spec = this.winInfo?._openSpec;
      const target = match || (spec?.backendSessionId ? { backend: spec.backend || 'claude', backendSessionId: spec.backendSessionId } : null);
      if (!target) return; // brand-new session with no backend id yet — nothing durable to key on
      const cur = sb.getSessionConfig?.(target) || {};
      sb.setSessionConfig(target, { ...cur, ...patch }, how);
    } catch { /* config persistence is best-effort */ }
  }

  _onMeta(op) {
    // A published queue IS the wrapper's in-band "I serve queue ops" advert
    // (every current wrapper emits a baseline one at boot), so a window created
    // before its sidecar existed turns its controls on here.
    // A publication that NAMES NO VERBS is a pre-verb-table wrapper, and it is
    // mapped onto the legacy three EXACTLY as the server maps a verb-less
    // sidecar (round-2 verifier: `|| undefined` fell back to whatever was
    // known before, which for a fresh window is the create/attach payload's
    // "nothing known" — the intersection then hid the ENTIRE strip from a
    // session the server would have served remove/steer/steer-all for).
    // …and the SAME statement answers B-d963: a named list with 'steer' is a
    // wrapper that steers notifications; no list is a pre-verb-table build
    // that queues them (the legacy three are a mapping, not its words).
    if (op.subtype === 'queue') { if (op.supported && this._statusBar) this._statusBar.modeFrom = op.modeFrom || null; if (op.supported) this._setQueueSupported(true, Array.isArray(op.verbs) ? op.verbs : LEGACY_QUEUE_VERBS.slice(), { notifSteer: Array.isArray(op.verbs) ? op.verbs.map((v) => String(v)).includes('steer') : false }); this._setQueue(op.items, { held: op.held }); return; }
    // The outcome of ONE queue op: the strip row ends its pending state and,
    // on a refusal, wears the reason (the system card the normalizer also
    // emits scrolls away — the control the user pressed must speak too).
    if (op.subtype === 'queue-result') {
      // 'gone' is a FACT ABOUT ABSENCE from the one process that owns the
      // queue — the row LEAVES (before the result is applied, so the strip
      // never marks a row it is about to lose). Every other refusal keeps the
      // row and marks it, because the message really is still queued.
      if (op.ok === false && op.reason === 'gone') this._dropQueueRow(op.id);
      if (op.reason) op = { ...op, text: wrapperWords({ code: op.reason }, t) || op.text };
      this._chatInput?.setQueueOpResult(op.id, op.ok !== false, op.text || '', op.queueOp || null); // the verb decides whose answer it is (a Stop's remove never answers a pending edit)
      return;
    }
    // STOP PUT THE DROPPED QUEUE BACK (lane stop-refills-composer): the words are already in the composer (the draft op
    // landed first); ONE toast on every open client says how many, and what could not come back. No transcript card —
    // the bubbles already read Removed.
    // B-bba6 cure: a put-back at the conversation's END (no Stop — its process ended; text only): its own one toast
    // B-69a7: what a settled Stop's command tool left running — said once, «End them» on THIS machine (a person's press)
    if (op.subtype === 'left-behind') { this._sayLeftBehind(op.data || {}); return; }
    if (op.subtype === 'rewind-kept-line' || op.subtype === 'rewind-kept-lines') { this._onKeptMeta(op); return; }   // B-437e U3: a kept line told live to every client; an attach's whole record
    if (op.subtype === 'queue-putback' && op.by === 'exit') { this._endPutBack(op); return; }
    if (op.subtype === 'queue-putback' && op.by === 'torn') {   // row B-fea9: its line reached the wrapper torn
      const said = [op.n > 0 ? t('A message did not reach the agent whole. Its words are back in the input box: send them again.') : t('A message that held only attachments did not reach the agent')];
      if (op.back > 0) said.push(t('{k} picture(s) put back into the input box', { k: op.back }));
      if (op.cut > 0) said.push(t('{m} message(s) came back shortened', { m: op.cut }));
      if (op.images > 0) said.push(t('{k} attached image(s) were not put back — attach them again', { k: op.images }));
      if (op.names) said.push(op.names.join(', '));
      if (op.others > 0) said.push(t('{k} other attachment(s) were not put back — attach them again', { k: op.others }));
      showToast(said.join(' · '), { type: 'error', duration: 6000 });
      return;
    }
    if (op.subtype === 'queue-putback' && op.by === 'refused') op = { ...op, by: 'held', plain: true };   // row B-fea9: refused for a rewind, a move, a file that was not stored: the same facts, and no restart named
    // r14953 (item 5): a message the input that waits (a restart, a reconnect) could not hold — refused at its bound, put back, said
    // B-4f35: «unread» — the agent on another machine lives and did not take it in
    if (op.subtype === 'queue-putback' && (op.by === 'held' || op.by === 'full' || op.by === 'unread' || op.by === 'mode') && (op.n > 0 || op.acts > 0 || op.images > 0 || op.alone > 0 || op.others > 0)) {
      const said = !(op.n > 0) || op.by === 'mode' ? [] : [op.plain ? t('{n} message(s) could not go to the agent — put back into the input box', { n: op.n }) : op.by === 'unread' ? t('The agent did not take in {n} message(s) — put back into the input box. If this goes on, end the conversation and resume it', { n: op.n }) : op.by === 'full' ? t('Too much is waiting for the agent already — {n} message(s) put back into the input box', { n: op.n }) : t('While the agent was restarting or reconnecting it could not hold {n} more message(s) — put back into the input box', { n: op.n })];
      if (!(op.n > 0) && (op.images > 0 || op.alone > 0 || op.others > 0)) said.push(t('A message that held only attachments did not reach the agent'));
      if (op.back > 0) said.push(t('{k} picture(s) put back into the input box', { k: op.back }));   // row B-1e68: as many as stand in the box
      if (op.images > 0) said.push(t('{k} attached image(s) were not put back — attach them again', { k: op.images }));
      if (op.names) said.push(op.names.join(', '));   // …by their names, where the page that sent them gave any
      if (op.others > 0) said.push(t('{k} other attachment(s) were not put back — attach them again', { k: op.others }));
      if (op.cut > 0) said.push(t('{m} message(s) came back shortened', { m: op.cut }));
      if (op.omitted > 0) said.push(t('{k} more queued message(s) were too long to put back', { k: op.omitted }));
      if (op.acts > 0) said.push(t('{n} answer(s) or command(s) did not reach the agent. If this goes on, end the conversation and resume it', { n: op.acts }));
      if (said.length) showToast(said.join(' · '), { duration: 6000 });   // («mode»: the wrapper's line in the conversation says whose words are back and why; here only what did not come back with them)
      return;
    }
    if (op.subtype === 'queue-putback') {
      const parts = [];
      if (op.n > 0) parts.push(t('Stop put {n} queued message(s) back into the input box', { n: op.n }) + (op.started > 0 ? t(', {n} had already started and was stopped — put back too', { n: op.started }) : '')); // codex: a drained row this Stop cut off (lane codex-interrupted-putback)
      if (op.back > 0) parts.push(t('{k} picture(s) put back into the input box', { k: op.back }));
      if (op.images > 0) parts.push(t('{k} attached image(s) were not put back — attach them again', { k: op.images }), ...(op.names || []));
      if (op.others > 0) parts.push(t('{k} other attachment(s) were not put back — attach them again', { k: op.others }));
      if (op.cut > 0) parts.push(t('{m} message(s) came back shortened', { m: op.cut }));
      if (op.omitted > 0) parts.push(t('{k} more queued message(s) were too long to put back', { k: op.omitted }));
      // claude (lane claude-steer-inject): what the person had already HANDED to the turn is the turn's — never put back:
      // read by the agent already, or still held by the CLI (it stays in the conversation, unanswered)
      if (op.landed > 0) parts.push(t('{k} message(s) you sent into the turn had already reached the agent', { k: op.landed }));
      if (op.kept > 0) parts.push(t('{k} message(s) unread when stopped — they go with your next message', { k: op.kept }));
      if (parts.length) showToast(parts.join(' · '), { duration: 6000 });
      return;
    }
    if (op.subtype === 'served-model') {
      this._statusBar.setServedModel(op.data?.model || null);
      return;
    }
    // THE LOCK MOVED (lane fable-52-cli-321 F1): a press, a pick under it or the server's own upgrade, on whichever client —
    // the attach status's two fields, through the bar's attach door, so no client holds a stale lock target until a reload
    // B-6c55: the person's context ask beside the target (the server decided it from their pick) — saved, so a resume commands it.
    // Its own line BEFORE the lock's branch: the branch keeps the release's shape (suites run its applyStatus line as written)
    if (op.subtype === 'model-lock' && op.data && 'lockedContext' in op.data) this._persistSessionConfig({ lockContext: op.data.lockedContext || undefined });
    if (op.subtype === 'model-lock') {
      this._statusBar.applyStatus({ modelLocked: !!op.data?.modelLocked, lockedModel: op.data?.lockedModel || null, lockMoved: true });
      return;
    }
    // THE MODEL FACTS moved (lane fable-52-cli-321 r4) — a pick on any client, the CLI's report (an init, a live echo), a newly served
    // model, a refusal: the SERVER's facts, numbered, told to every client (src/server/model-ask.js)
    if (op.subtype === 'model-facts') {
      this._statusBar.applyStatus({ ...(op.data || {}) });
      return;
    }
    // THE ANSWER to this client's set-model frame (r6 — the server sends it to the sender only): it names the press (reqId) — its facts end that press's hold
    if (op.subtype === 'model-answer') {
      this._statusBar.answerModel({ ...(op.data || {}) });
      return;
    }
    // Live effort (2.369.62): the running turn's value AND the pending pick.
    // Fired by turn_context / wrapper_meta / thread_settings_applied alike, so
    // a `/effort` typed into the chat or another client's pick lands here with
    // no re-attach and no rollout re-read.
    if (op.subtype === 'effort') {
      this._statusBar.setEffort(op.data?.effort || null, op.data?.effortNext ?? null);
      return;
    }
    // RETRACTED HISTORY (§2.10 / §3.2). ONE op for both harnesses: claude's
    // `tombstone` (kind 'superseded' — the CLI replaced a partial orphan and
    // asks consumers to remove it) and codex's `thread_rolled_back` (kind
    // 'rollback' — turns deliberately taken back, struck through in place so
    // nobody's memory of reading them is silently rewritten). Marking, never
    // splicing: the message array's indices back the virtual window's
    // slice(offset,limit) and `total`, and re-indexing them under a reader is
    // where three paging incidents came from.
    if (op.subtype === 'rewound') { this._applyRewound(op.data); return; }
    if (op.subtype === 'compacted-away') { this._applyCompacted(op.data); return; }
    if (op.subtype === 'rewind-answer') { this._onRewindAnswer(op.data); return; }
    if (op.subtype === 'rewind-off') { this._applyLiveMeta({ rewindOff: op.data?.reason }); return; }
    if (op.subtype === 'undelivered-acts') { this._applyLiveMeta({ undeliveredActs: op.data?.acts === true }); return; }   // row B-4f35: the agent had just begun as this page came; its word is here
    // THE command list changed mid-session (claude `commands_changed`, ACP
    // `available_commands_update`): REPLACE, never append. An `edit` op on the
    // init card cannot carry this — a complete system card is not re-rendered,
    // so its side effects never re-run and the composer would keep the boot
    // list for the whole session.
    if (op.subtype === 'slash-commands') {
      if (this._chatInput) this._chatInput.setSlashCommands(op.data?.commands || [], { terminal: op.data?.terminal || null });
      return;
    }
    // THE FULL LIVE SET of background tasks (claude background_tasks_changed —
    // a level signal, design-unknown-records 2026-09-21): the status bar
    // reconciles its running set + shows the count.
    if (op.subtype === 'background-tasks') { this._statusBar?.setBackgroundTasks?.(op.data?.tasks || []); return; }
    // EVERY ask the user can answer here (lane S1) — the waiting chip names who waits and jumps to it
    if (op.subtype === 'pending-asks') { this._setPendingAsks(op.data?.asks || []); return; }
    if (op.subtype === 'record-kinds') { this._statusBar?.setAddedKinds?.(op.data?.kinds || []); return; } // lane door-healthy-chat
    if (op.subtype === 'usage') {
      this._statusBar.updateUsage(op.data);
    } else if (op.subtype === 'todos') {
      if (this._chatInput) {
        this._chatInput.updateTodos(op.data, { news: op.late !== true });   // `late`: the list that the first answer did not wait for (src/server/steps-behind.js), no news
      } else {
        // readOnly mode: update local todos + display
        this._todos = op.data;
        this._updateTodoDisplay();
      }
    } else if (op.subtype === 'goal_status') {
      const gs = op.data;
      if (gs?.met) {
        this._statusBar.setGoal(null);
        this._renderers.appendSystem(gs.sentinel ? t('Goal cleared') : t('Goal met: {condition}', { condition: gs.condition }));   // (cleared: the program's own answer to `/goal clear` says «met» too)
      } else if (gs?.condition) {
        this._statusBar.setGoal(gs.condition);
        if (gs.sentinel) this._renderers.appendSystem(t('Goal set: {condition}', { condition: gs.condition }));
      }
    } else if (op.subtype === 'turn_complete') {
      this._noteTurnBoundary();
      this._hideTyping();
      this._statusBar.turnCost(op.data?.cost, op.data?.modelUsage);
      this._turnSeqNote({ done: true }); // the completion's place in the turn sequence (lane phone-take-photo r3)
      if (!op.blinked) this._blinkTurn();   // (held for a picture: it said so when it came, src/lib/chat-picture.js)
    }
  }
  /** A turn ended in a window that is not the active one: it says so on the taskbar */
  _blinkTurn() {
    if (this.winInfo.element.classList.contains('window-active') || (this.winInfo.id && (this.app?.wm?.activeWindowId === this.winInfo.id || this.app?.wm?.inFront?.(this.winInfo)))) return;   // row B-5418: whoever sits in a team's window is in front with it, also behind the one on show
    this.winInfo.element.classList.add('window-waiting');
    (this.winInfo._waitWhy || (this.winInfo._waitWhy = new Set())).add('turn'); // the blink's REASON (lane needs-card-tail r11): an ask answered elsewhere never ends a turn's «finished»
    if (this.winInfo._notifyChanged) this.winInfo._notifyChanged();
  }

  /** Mark the named messages as retracted, live. Idempotent (the same op can
   *  arrive again on a reconnect replay) and index-stable — the elements stay
   *  where they are and only gain a class. */
  _applyRewound(data) {
    const ids = Array.isArray(data?.ids) ? data.ids : [];
    const kind = data?.kind === 'superseded' ? 'superseded' : 'rollback', above = data?.above || null;
    if (!ids.length && !above) return;
    const want = new Set(ids);
    for (const met of this._gapOut || []) for (const id of ids) met(id, { rewound: kind });   // a page still being read (chat-view-seek.js _editsMeanwhile)
    if (above) this._onEditMessage(`above:${above.at}`, { struckAbove: { ...above, kind } });   // the cards that left the hub's list before, by the road of an edit, so that a page on its way is told too (chat-floor.js _strikeAbove)
    for (const m of this._messages) if (m && want.has(m.id)) m.rewound = kind;
    for (const id of ids) {
      const el = this._elements.get(id);
      if (el) this._markRewoundEl(el, kind);
    }
    this._settleLateRewind(data);
    // 主开发 r15902: A CARD DRAWN BY FILE LINE (a jump's page, an older one, a newer one) is in none of the window's arrays: found by the id it was
    // drawn under, as an edit finds it (_editGapCard). Its record keeps the mark, for a later redraw starts from it
    for (const el of this._messageList?.querySelectorAll?.('.chat-gap-msg[data-gap-id]') || []) {
      if (!want.has(el.dataset.gapId)) continue;
      for (const m of [el._rawMsg, el._gapRecord]) if (m) m.rewound = kind;   // a system card keeps its record beside the renderer's stub: a redraw starts from it
      this._markRewoundEl(el, kind);
    }
    // The minimap is NOT re-rendered here: ChatMinimap.render(turnMap) needs a
    // turn map, and the only authority for one is the server normalizer (which
    // already drops rewound turns). Fabricating a client-side map to blank the
    // ghost markers would be a second source of truth for turn positions.
  }

  /** A COMPACTION CAME (row B-16b9): the agent has these messages no longer, so «Rewind to here» goes from each, wherever this page has it drawn: in the window, by its file line, or on a page that is still on
   *  its way. Nothing else of a card changes, and none that stands is drawn again. A page that was past the op ring as it was said is built anew (`missedCut`).
   *  `far`: messages the hub has no row of after all (src/server/short-load.js tellGone): the button that stood on their account goes too */
  _applyCompacted(data) {
    const ids = new Set(Array.isArray(data?.ids) ? data.ids : []), far = new Set(Array.isArray(data?.far) ? data.far : []);
    for (const met of this._gapOut || []) for (const id of ids) met(id, { compacted: true });
    for (const met of this._gapOut || []) for (const id of far) met(id, { inRows: false });
    for (const m of this._messages) if (m && ids.has(m.id)) { m.compacted = true; this._renderers.patchRewindBtn(this._elements.get(m.id), m); }
    for (const el of this._messageList?.querySelectorAll?.('.chat-gap-msg') || []) {   // drawn by a file line: in none of the window's arrays
      const word = ids.has(el.dataset.gapId) ? { compacted: true } : far.has(el.dataset.gapId) ? { inRows: false } : null; if (!word) continue;
      for (const m of [el._rawMsg, el._gapRecord]) if (m) Object.assign(m, word);   // a later redraw starts from it
      el.querySelector(':scope > .chat-rewind-btn')?.remove();
    }
  }

  /** EVERY per-element mark this view owns, re-derived from the view's own
   *  state onto a freshly built element.
   *
   *  The bug this closes (round-2 verifier, reproduced at 375×667): a mark
   *  written STRAIGHT TO THE DOM at its origin — `_applyRewound`'s
   *  strike-through, `_onToolsInProgress`'s executing dot — dies at the next
   *  element REPLACEMENT, and there are FOUR places that build an element for
   *  a message (`_onCreateMessage`, the status-transition re-render in
   *  `_onEditMessage`, `_rerenderVisible`, and — round 3 — `_renderGapMsg`,
   *  the huge-session seek renderer in chat-view-seek.js). The claude
   *  tombstone case always gets one: the message it retracts is a STREAMING
   *  partial, and `MessageManager._finalizeStreaming` emits `{op:'edit',
   *  fields:{status:'complete'}}` for exactly that message at the next
   *  `result` — so a retracted answer came back on screen one record later,
   *  while an attach/rebuild (which reads `msg.rewound` from the normalizer)
   *  still hid it. That divergence is what the create path's comment claims
   *  cannot happen.
   *
   *  So: never re-apply marks one at a time at each replacement site (that is
   *  the same miss with more copies). One function, called at every place an
   *  element is BUILT FOR A MESSAGE, that asks the VIEW STATE what this
   *  element should be wearing. A new mark is added here and is correct
   *  everywhere. Idempotent — it only ever restates what the state says.
   *
   *  The rule is "built for a message", NOT "enters `_elements`": round 3's
   *  finding was exactly that narrower phrasing — gap-slab elements are
   *  deliberately kept out of `_elements` (they sit outside the virtual
   *  window's accounting), so a hook keyed to that map skipped the one path
   *  that renders a >34MB conversation's earlier history. scripts/
   *  test-turn-truth-ui's source drift guard COUNTS the builders and demands a
   *  mark call inside each one, so a fifth path cannot be added silently. */
  _applyElementMarks(el, msg) {
    if (!el) return;
    // ① retraction (§2.10) — the message model carries it (live op + rebuild)
    if (msg?.rewound) this._markRewoundEl(el, msg.rewound);
    // ①b a COMPACTION SUMMARY retires every "Prompt is too long" card that
    //    precedes it (inc-mu6btbfr-uaxg, owner: "compact 之后还提示 compact now"):
    //    the guidance card is a record of the past the moment the CLI has
    //    compacted, and a rebuild / page-in that renders the summary must say so
    //    exactly like the live compact_end frame does (renderer-owned rule).
    if (msg?.role === 'user' && this._renderers?.resolveContextFullCards && isCompactSummaryText((msg.content || []).map((b) => b.text || '').join(''))) {
      this._renderers.resolveContextFullCards({ upToTs: msg.ts, hint: t('Compacted — the conversation fits the context window again.') });
    }
    // ② the tool the harness says is EXECUTING (§2.5, set_in_progress_tool_use_ids).
    //    `_inFlightTools` is the resolved set, and for a long-running tool the
    //    next delta may never come — re-deriving is the only way the dot
    //    survives a re-render or a page-out/page-in.
    const inflight = this._inFlightTools;
    if (inflight?.size) {
      const mark = (node) => { const tid = node?.dataset?.toolId; if (tid) node.classList.toggle('chat-tool-inflight', inflight.has(tid)); };
      mark(el);
      if (el.querySelectorAll) for (const n of el.querySelectorAll('[data-tool-id]')) mark(n);
    }
    // ③ the browser ACTION TRACE (agent browser P5, §4.5 / D35): a card whose
    //    command drives the agent browser carries a holder the renderer made;
    //    the loader fills it (thumbnails + the expander) — here, because this is
    //    the ONE hook every element-making path calls (create / swap / gap).
    this._browserTrace?.observe(el);
    // ④ the channel WITNESS's rows (§26, B-099e): the conversations this call read or drafted — bound by the
    //    PURE src/channel-touch.js bindToCall over the rendered cards (debounced; keyed rows patched in place)
    this._channelTouches?.observe(el);
  }

  /** ONE place that turns the mark into DOM (create-path and live op share it,
   *  so a rebuilt history and a live retraction can never look different). */
  _markRewoundEl(el, kind) {
    el?.querySelector?.(':scope > .chat-rewind-btn')?.remove(); // B-437e: a message taken back is no rewind point
    if (!el) return;
    el.classList.add(kind === 'superseded' ? 'chat-msg-superseded' : 'chat-msg-rewound');
    if (kind !== 'superseded' && !el.querySelector('.chat-rewound-tag')) {
      const tag = document.createElement('span');
      tag.className = 'chat-rewound-tag';
      tag.textContent = t('rewound');
      tag.title = t('The agent rolled this turn back — it is no longer part of the conversation it can see.');
      el.appendChild(tag);
    }
  }

  /** Pages published from this session → status-bar design chip. */
  _loadPages() {
    // by webui session id OR conversation id: a resume mints a new session id
    // while the pages keep the old one (review-caught: the chip went empty
    // exactly when the user came back for the link)
    const ids = this._getSessionIds();
    const cid = ids?.claudeId || ids?.backendSessionId || '';
    fetchJson('/api/pages?sessionId=' + encodeURIComponent(this.sessionId) + (cid ? '&conversationId=' + encodeURIComponent(cid) : '')).then((r) => {
      if (r && Array.isArray(r.pages) && this._statusBar) this._statusBar.setPages(r.pages, { unread: r.code === 'pages_unread' ? pagesListHeldWords() : null });   // r3107: held — the chip says why it is empty
    });
  }

  /** This session's designs → the status-bar design chip (lane design-window; by webui session id OR conversation id,
   *  as the pages are: a resume mints a new session id while the registry row keeps the old one). */
  _loadDesigns() {
    const ids = this._getSessionIds();
    const cid = ids?.claudeId || ids?.backendSessionId || '';
    fetchJson('/api/designs?sessionId=' + encodeURIComponent(this.sessionId) + (cid ? '&conversationId=' + encodeURIComponent(cid) : '')).then((r) => {
      if (r && Array.isArray(r.designs) && this._statusBar) this._statusBar.setDesigns(r.designs);
    });
  }

  /** The design request (2.366.0; lane design-window 2026-10-02): a VISIBLE user message (no hidden injection — the
   *  transcript shows exactly what the agent was asked) routing the request to VibeSpace's own design canvas: the
   *  agent makes it with `vibespace-design` (its manual: `vibespace-docs design` — named in the text itself, so a
   *  harness the tools intro never reached still finds it), as plain-HTML artboards the user watches in the Design
   *  window. The words are the contract's (§3.5). Agent-facing text: English, not t(). */
  _sendDesignRequest(brief, { public: pub = false, ask: askFirst = false, system = undefined } = {}) {
    const b = String(brief || '').trim();
    if (!b || !this._chatInput) return false;
    // lane design-ask: the chip's ticked box — the agent asks first (vibespace-design ask) and draws after the answers
    const msg = `[VibeSpace design request] ${b} — Make it with vibespace-design (manual: vibespace-docs design): new → write plain-HTML artboards under the printed dir → add → check; say the directory.${pub ? ' [--public requested]' : ''}`
      + (askFirst ? ' Ask me a few questions first: after new, vibespace-design ask, then wait for my answers before you draw.' : '')
      // lane design-systems-home: the chip's "Design system" select — named, or "none" over this VibeSpace's default
      + (system === 'none' ? ' Without a design system: vibespace-design new <slug> --system none.' : system ? ` Follow the design system "${String(system).replace(/["\r\n]+/g, ' ').trim().slice(0, 120)}": vibespace-design new <slug> --system "${String(system).replace(/["\r\n]+/g, ' ').trim().slice(0, 120)}".` : '');
    // ANSWER THE DIALOG (round-5): sendText refuses while a queued-message
    // edit owns the input, and the brief exists only in the dropdown's own
    // textarea — the caller keeps it open on a false. Every reachable false
    // is one sendText already TOASTED (the chip exists only on a window that
    // has a live input, so the guard above cannot answer for the dropdown).
    // CARRIES THE USER'S OWN WORDS (round-8): `b` is the brief they typed, and
    // on a TRUE the dropdown closes and destroys the only other copy — so this
    // send keeps the pending-send slot `_send` armed for it (the action
    // default releases it) and a half-open socket hands the message back with
    // a notice instead of losing it silently.
    return this._chatInput.sendText(msg, { carriesUserText: true }) !== false;
  }

  // ── LIVE SUB-AGENT TRAFFIC (2026-09-07, owner: "这种互聊如果连续发生是不是应该
  // 界面里展示下连续数量, 这样我好知道对话没卡住") ────────────────────────────
  // Dozens of ENCRYPTED one-line collab rows over minutes, with no assistant
  // text in between, are indistinguishable from a wedged turn. Three surfaces
  // read the SAME derived numbers (src/collab-row.js, PURE): the coalesced
  // card's head, the run header/footer/floating bar, and the spinner line.
  // Everything is derived from the rows the normalizer already stamped —
  // nothing is counted into a field, nothing is stored server-side, so a
  // second client renders identical numbers off the same message state.

  /**
   * The id of the card the NEXT collab row would coalesce into — i.e. the one
   * whose age is still meaningful. That is the LAST message, and only while
   * the turn streams: once anything else arrives (assistant text, a tool card,
   * a sub-agent report) the burst is over and the card freezes to its span.
   * The last message of the CONVERSATION: a window that ends before it does
   * holds no such card, and its own last one grows no more.
   */
  _liveCollabId() {
    if (!this._typingSince || this._disposed) return null;
    if (this._loadingHistory || this._awayFromEnd()) return null;   // a page being laid: each of its cards stands last for a moment
    const last = this._messages[this._messages.length - 1];
    return (last?.collab && !last.collab.report) ? last.id : null;
  }

  /**
   * Traffic stats of the CURRENT turn's collab rows (the spinner line's
   * counter): a report card lands between two coalesced cards, so a per-card
   * count would restart at 1 in the middle of one burst. Bounded backward scan
   * — the turn boundary is a change of turnIndex. A window that ends before
   * the conversation does holds none of it, or a part: nothing is counted, and
   * the line says the server's word.
   */
  _liveCollabStats() {
    const msgs = this._messages;
    if (!msgs.length || this._awayFromEnd()) return null;
    const turn = msgs[msgs.length - 1].turnIndex;
    let start = msgs.length - 1;
    for (let seen = 0; start > 0 && seen < 400 && msgs[start - 1].turnIndex === turn; seen++) start--;
    const rows = [];
    // push, never `unshift(...rows)` — a several-hundred-row burst spread as
    // arguments is an argument-count hazard for no gain
    for (let i = start; i < msgs.length; i++) for (const r of (msgs[i].collab?.rows || [])) rows.push(r);
    return rows.length ? collabTrafficStats({ rows }) : null;
  }

  /** Note what KIND of record just landed — collab traffic, or anything else. */
  _noteRecordKind(msg) {
    if (this._loadingHistory || this._disposed) return;
    const isCollab = !!msg?.collab;
    this._lastRecordCollab = isCollab;
    if (isCollab) this._startCollabTick();
    this._applyStreamLabel();
  }

  /**
   * The spinner label. While a turn streams AND the newest typed record was
   * collab traffic, it names the traffic; the moment ANY other record arrives
   * (a tool call, assistant text, an api_retry notice — all of which either
   * broadcast their own streaming-label or land as a non-collab message) it
   * yields back to the server's label. The server stays the authority on what
   * the harness is doing; this only re-labels the gap the harness is silent in.
   */
  _applyStreamLabel() {
    if (!this._typingSince || this._disposed) return;
    const stats = this._lastRecordCollab ? this._liveCollabStats() : null;
    if (stats?.count) {
      this._collabLabelShown = true;
      this._showTyping(subAgentStreamLabel(stats, { now: Date.now(), t }), 'subagents');
      return;
    }
    // Yield ONLY what we took. Re-asserting the remembered server label on
    // every op would fight the label chat-input sets locally on send (a stale
    // "running Bash" from the previous turn would win) — the server stays the
    // only writer except across our own override.
    if (this._collabLabelShown) {
      this._collabLabelShown = false;
      this._showTyping(this._serverStreamLabel || t('thinking...'), this._serverStreamKind || null);
    }
  }

  /** The server's own activity label — remembered so the collab label can yield back to it. `says`: which sentence it is, to say it in the reader's language (r18136); without it the text stands. */
  _onServerStreamLabel(label, kind, says = null) {
    label = (label && activityWords(says, label, t)) || label;
    this._serverStreamLabel = label || '';
    this._serverStreamKind = kind || null;
    this._collabLabelShown = false; // the server is writing the line itself now
    // a streaming-label broadcast IS a different record (task_started, a
    // function_call, an assistant message): the collab claim is stale
    this._lastRecordCollab = false;
    if (label) {
      this._showTyping(label, kind || null);
      // …and only NOW is _typingSince set, so a mid-burst attach/reattach can
      // finally answer "is this card live" — arm the ticker off the same event
      this._startCollabTick();
    } else this._hideTyping();
  }

  /**
   * Arm the ticker — and paint once immediately, so a window ATTACHED in the
   * middle of a burst does not sit on the frozen span for a second (attaching
   * to a STALLED turn is exactly the case this readout exists for). Gated on
   * something actually being live: a claude session has no collab cards and
   * must not carry an interval at all.
   */
  _startCollabTick() {
    if (this._collabTimer || this._disposed || !this._liveCollabId()) return;
    this._collabTimer = setInterval(() => this._tickCollab(), 1000);
    this._tickCollab();
  }

  /** A PAGE WAS LAID and the pane may hold the end again (read down to it, ↓, a jump that reaches it, what a cut link missed): the readers that keep
   *  something between two asks, and kept still in the older part or while the page was laid, are asked once more: the card that grows, the line, Review,
   *  and the message the sign-in card offers to send again.
   *  (A window drawn anew asks both by itself, behind its bounds: loadHistory) */
  _atEndAgain() {
    this._askBack?.();   // a half-written answer kept aside (src/lib/chat-place.js)
    this._startCollabTick();
    this._applyStreamLabel();
    if (this._statusBar) this._syncReviewAvailability();
    if (this._waitingOwed && !this._awayFromEnd() && this._signInHost?.isConnected) { this._waitingOwed = false; this._waitingText = this._waitingTurnText(); this._signInCard.waitingCame(); }
  }

  _stopCollabTick() {
    if (this._collabTimer) { clearInterval(this._collabTimer); this._collabTimer = null; }
  }

  /** What is left of a wait, said anew each second. A chat nobody sees says nothing (its words are said as it is shown: _applySuspend), and one
   *  that holds none of them is looked through once, not once for each kind: with thirty windows open that search ran a hundred and twenty times a second */
  _sayTicking() {
    if (this._offShow || !this._container?.querySelector?.('[data-sub-since], [data-settle-until], [data-wait-since], [data-sleep-until]')) return;
    const put = (el, words) => { if (el.textContent !== words) el.textContent = words; };   // (the same words written again would lay the line out anew)
    try {
      const now = Date.now();
      // lane agy-subagent-cards: a RUNNING subagent card's elapsed time counts the same way (a finished card has no data-sub-since)
      for (const el of this._container?.querySelectorAll?.('.chat-sub-elapsed[data-sub-since]') || []) put(el, fmtElapsed(now - (Number(el.dataset.subSince) || now)));
      // lane claude-steer-inject r5: a held message's «settling» chip counts down to the window's backstop
      for (const el of this._container?.querySelectorAll?.('.chat-settle-remaining[data-settle-until]') || []) put(el, formatSettleRemaining((Number(el.dataset.settleUntil) || 0) - now));
      // B-f3d9 U2b (主开发 r10243 (2)): a wait's age — the queued chip's title and the strip's head (src/lib/wait-words.js, ONE writer)
      for (const el of this._container?.querySelectorAll?.('[data-wait-since]') || []) sayWait(el, now);
      for (const el of this._container?.querySelectorAll?.('.chat-sleep-remaining[data-sleep-until]') || []) put(el, formatSleepRemaining((Number(el.dataset.sleepUntil) || 0) - now));
    } catch { }
  }

  /**
   * One tick: re-write the ages that already exist on screen. It NEVER
   * re-renders a card (a rebuild would drop the fold state the user opened)
   * and never touches scroll/pin/paging — it writes textContent into three
   * places and stops itself when there is nothing live left.
   *
   * A hidden window (desktop switch, setSuspended) is a NO-OP: its geometry is
   * meaningless and nobody is reading it; resume runs one tick immediately so
   * the age is right on the first frame back.
   */
  _tickCollab() {
    if (this._disposed) return;
    if (this._suspended) return;
    const liveId = this._liveCollabId();
    const now = Date.now();
    // (a) EVERY card that stopped being live must be FROZEN once — it keeps
    // its last age forever otherwise, which reads as "still going". The set is
    // the authority (not "the card this ticker last painted"): rows that
    // landed while the window was hidden were painted live by the renderer
    // with no tick in between.
    this._freezeStaleHeads(liveId, now);
    if (liveId) this._paintCollabHead(liveId, true, now);
    // (b) the run header / footer / floating bar segment
    this._paintRunCollab(liveId, now);
    // (c) the spinner line (scrolled away from the end: the server's word again)
    if (liveId || this._awayFromEnd()) this._applyStreamLabel();
    if (!liveId) this._stopCollabTick();
  }

  /**
   * Remember whether a card's head was rendered with a LIVE age. Called from
   * the renderer's `isCollabLive` hook (it returns the answer through) and
   * from every paint below, so the set always names exactly the cards that
   * still owe a freeze — including the ones no tick ever touched.
   *
   * The set is created LAZILY here and read optionally below because this
   * class is deliberately DOM-free at import and its guards are unit-tested on
   * prototype-only views (`Object.create(ChatView.prototype)`, test-chat-trim-
   * guard) whose constructor never ran: setSuspended(false) → _tickCollab on
   * such a view must not throw, or the whole resume suite dies at import time.
   */
  /**
   * SendUserFile publish rows for one tool call (owner ruling 8(c)).
   * Stored per toolCallId — the id the card carries — and the affected card is
   * re-rendered in place. Bounded: a long conversation must not grow an
   * unbounded map, and the OLDEST entries are the ones already scrolled away.
   */
  _notePublishedUserFiles(toolCallId, files) {
    if (!toolCallId || !Array.isArray(files) || !files.length) return;
    const map = (this._publishedUserFiles ||= new Map());
    map.delete(toolCallId);         // re-insert = most-recently-published last
    map.set(toolCallId, files);
    while (map.size > 500) map.delete(map.keys().next().value);
    this._rerenderToolCard(toolCallId);
  }

  /**
   * THE message-element swap — every in-place re-render goes through here.
   *
   * A rendered message element is not just DOM: it carries the bookkeeping the
   * rest of this class reads it BY. `dataset.msgId` is how both trims account
   * for it (`els[i].dataset.msgId`), how jumpToIndex / search reveal / the
   * minimap find it, and the key `_elements` maps to it; `dataset.ts` is the
   * minimap's time coordinate; `dataset.line` is the seek machinery's file
   * offset; `.chat-gap-msg` is what keeps a gap-loaded element OUT of the
   * window accounting; and the two run-fold marks are keyed BY ELEMENT.
   * None of it is produced by the renderers (grep `dataset.msgId` in
   * chat-renderers.js = 0 hits) — it is applied at the append site, so a swap
   * that forgets any of it silently unregisters the message.
   *
   * Round-2 verifier, MAJOR: `_rerenderToolCard` was a bare `replaceWith`, so a
   * SendUserFile card that got its link from the `user-file-published`
   * broadcast left `_elements` pointing at a DETACHED node — the tool_result
   * edit then "replaced" a parentless element (a spec no-op) and the card
   * stayed pending forever, while the visible element, now without a msgId,
   * was trimmed out of the DOM with its id still in `_renderedMsgIds` (so
   * re-extending the window early-returned and the message was gone for good).
   * Three sites did this by hand and one of them was wrong; now there is one.
   */
  _swapMessageEl(oldEl, newEl, id) {
    if (!oldEl || !newEl) return null;
    const msgId = id || oldEl.dataset?.msgId || '';
    const raw = newEl._rawMsg || oldEl._rawMsg;
    if (msgId) newEl.dataset.msgId = msgId;
    // Time coordinate for the minimap. The RECORD first, then whatever the old
    // element already carried — renderSystemMsg deliberately stores a stub
    // `_rawMsg = {role:'system'}`, so reading only the record would silently
    // drop a system message's ts on every re-render.
    const ts = raw?.ts || oldEl.dataset?.ts;
    if (ts) newEl.dataset.ts = ts;
    if (oldEl.dataset?.line) newEl.dataset.line = oldEl.dataset.line;
    // A gap-loaded element is deliberately NOT part of the window: carry the
    // class or the swap promotes it into both trims' accounting.
    if (oldEl.classList?.contains('chat-gap-msg')) newEl.classList.add('chat-gap-msg');
    // …and what its page said of it: the file its line counts in, who drew the page, the names it is found by, the mark a newer copy of it is held against (_renderGapMsg)
    if (oldEl._lineFile) newEl._lineFile = oldEl._lineFile; if (oldEl._drawnBy) newEl._drawnBy = oldEl._drawnBy;
    if (oldEl.dataset?.gapId) { newEl.dataset.gapId = oldEl.dataset.gapId; newEl.dataset.cardId = oldEl.dataset.cardId || oldEl.dataset.gapId; newEl._gapMark = oldEl._gapMark; newEl._gapUuid = oldEl._gapUuid; }
    // Run open/closed memory is keyed by ELEMENT — transfer it across the swap
    // or a run whose every member gets replaced within one debounce window
    // re-collapses on the user (review-confirmed: a single-Bash fold opened to
    // watch live output snapped shut the moment the result landed). The
    // user's deliberate-open mark rides too (verifier: a full re-render
    // otherwise let the pinned auto-refold snap it shut).
    if (this._runExpanded?.has(oldEl)) this._runExpanded.add(newEl);
    if (this._runStickyOpen?.has(oldEl)) this._runStickyOpen.add(newEl);
    // …and the VIEW-STATE marks (B3 §2.10/§3.5). A retraction's strike-through
    // and the in-progress dot are written into the DOM, so they die with every
    // element that gets replaced — the rule is "every path that builds an
    // element for a message re-derives them", and collapsing the two swap sites
    // into this method made this the place that owes it for both. `raw` is the
    // same record the dataset above is read from, so a stub-`_rawMsg` system
    // element is marked from whatever it does carry rather than not at all.
    this._applyElementMarks(newEl, raw);
    // GEOMETRY- AND FOLD-NEUTRAL (inc-mudv05ja-n5rv, the owner's "界面有点异常闪烁"):
    // a swap used to hand the list a card with NONE of the fold state the old
    // one carried and at its content-visibility PLACEHOLDER height — a fresh
    // `.chat-msg` enters `content-visibility:auto` locked at 80 px until its
    // first intersection check — so every tool completion and every re-render
    // painted the card collapsed-to-80 (or unfolded, until the debounced pass)
    // for 1–3 frames while the pinned follow chased the transient: whole-list
    // jumps of +678/+940 px at 120 Hz. ① The four run classes ride across and
    // every run record that named the old element names the new one (a folded
    // member stays display:none with no pass needed). ② A RENDERED card is laid
    // out at its real height in its first frame (the fresh-slab reservation).
    const RUN_CLASSES = ['chat-run-collapsed', 'chat-channel-compact', 'chat-run-member', 'chat-run-first', 'chat-run-last', 'chat-machine-compact']; // + lane machine-card-compact, lane run-fold-channel-compact
    for (const c of RUN_CLASSES) if (oldEl.classList?.contains(c)) newEl.classList.add(c);
    if (this._runs?.length) {
      for (const run of this._runs) {
        const i = run.members ? run.members.indexOf(oldEl) : -1;
        if (i >= 0) run.members[i] = newEl;
        if (run.inline?.has(oldEl)) { run.inline.delete(oldEl); run.inline.add(newEl); }
        if (run.linked?.has(oldEl)) { run.linked.delete(oldEl); run.linked.add(newEl); }
      }
    }
    // lane chat-needs-you-card: the needs cards ride the record they sit in — the SAME nodes (a reply box being typed in keeps its
    // text; its focus is given back), never re-made by a tool result landing on the card that filed them
    const needs = oldEl.querySelector?.(':scope > .cn-cards');
    const needsFocus = needs && needs.contains(document.activeElement) ? document.activeElement : null;
    if (needs) newEl.append(needs);
    const many = this._swapMany || null;   // hundreds in one task (_rerenderVisible): nothing is measured between two of them, their heights are reserved together at the end
    const wasRendered = !many && oldEl.offsetParent != null;   // loose: a detached / display:none / non-DOM node reads null or undefined
    oldEl.replaceWith(newEl);
    if (needsFocus && needsFocus.isConnected) { try { needsFocus.focus({ preventScroll: true }); } catch { } }
    if (wasRendered) this._reserveFreshHeights([newEl], { live: true });
    else if (many && !newEl.classList.contains('chat-run-collapsed')) many.push(newEl);
    this._gapSettle?.swap(oldEl, newEl);   // B-3e8b: the newer card's height change is the settle watch's (from the old card's)
    // Only re-point the map when it really pointed HERE: a gap-loaded element
    // is not in `_elements` at all, and clobbering a different live element's
    // entry would strand THAT one instead.
    if (msgId && this._elements?.get(msgId) === oldEl) this._elements.set(msgId, newEl);
    this._renderers.addWrapToggles(newEl);
    this._renderers.addOpenInEditorBtn(newEl);
    return newEl;
  }

  /**
   * The CLI announced whether THIS run is really isolated, and where (owner
   * ruling 9). Carries-the-key guarded like every other live fact: a frame
   * that says nothing about the worktree must not clear a badge.
   */
  /** lane S2 (naive study 2 — three answers to "which browser"): the Browser chip prints THE browser fact the
   *  server publishes on `active-sessions` (`browserFact`, src/browser-fact.js) in ITS words — which browser this
   *  conversation uses now, its pin and why they differ. No surface derives its own answer from the raw fields. */
  /** row B-5418: what the box says of the team it is of, by where its window stands now (./sidebar-team.js _teamAtBox) */
  holdsPictures() { return (this._chatInput?._attachments?.length || 0) > 0; }   // pictures laid in its box and not sent (./team-talk.js: such a chat is not put away by itself)
  noteTeam() { this._chatInput?.setTeam?.(this.app?.sidebar?._teamAtBox?.(this.sessionId, this.winInfo) || null); }
  _onActiveSessions(list) {
    const row = Array.isArray(list) ? list.find((s) => s && s.id === this.sessionId) : null;
    if (!row) return;
    // 2026-09-27: what waits for this agent's next turn — the strip above the composer (kept until the input exists)
    this._stashFact = { stash: row.stash || null, turn: row.turn || null };
    this._chatInput?.setStash?.(this._stashFact.stash, { turn: this._stashFact.turn });
    this._resumedFact = row.resumedBy || null;   // piece 7 rule 3: a delivery resumed it — the line says what and when
    this._chatInput?.setResumedBy?.(this._resumedFact); this.noteTeam();   // (row B-5418: of a team, or not any more)
    this._todosOffFact = row.todoOff === true;   // row B-5e94: the open step of the agent's list is not to be drawn
    if (this._chatInput) this._chatInput.setTodosOff?.(this._todosOffFact); else this._updateTodoDisplay();
    this._statusBar?.setPoolFallback?.(row.poolFallback || null);   // (B-d578 r3918) the conversation's own fallback fact: its strip's words and its one press
    const fact = row.browserFact || null;
    if (!fact) { if (this._browserFacts) { this._browserFacts = null; this._statusBar?.setBrowserProfile?.(null); } return; }
    if (this._browserFacts && this._browserFacts.fact.digest === fact.digest) return;
    this._browserFacts = { fact };
    this._renderBrowserChip();
  }
  _renderBrowserChip() {
    const f = this._browserFacts;
    if (!f) return;
    this._statusBar?.setBrowserProfile?.({ key: f.fact.key, fact: f.fact, words: browserFactWords(f.fact, t) });
  }
  _onBrowserAction(what, ev) {
    const row = (this.app?.sidebar?._allSessions || []).find((s) => s.webuiId === this.sessionId) || null;
    if (what === 'live') { this.app.openBrowserLive({ sessionId: this.sessionId }); return; }
    if (what === 'pin') { if (row && this.app.showBrowserProfilePicker) this.app.showBrowserProfilePicker(row, { x: ev?.clientX || 0, y: ev?.clientY || 0 }); return; }
    if (what === 'nudge') {
      fetchJson('/api/browser/nudge', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: this.sessionId }) }).then((r) => {
        if (!r || r.error) { showToast(r?.error || t('server unreachable'), { type: 'error' }); return; }
        showToast(t('Reminder queued — it reaches the agent with your next message'), { duration: 6000 });
      });
    }
    // P3 (§4.3): an EXPLICIT handback from the chat surface — announced through the ladder
    if (what === 'handback') {
      fetchJson('/api/browser/handback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId: this.sessionId }) }).then((r) => {
        if (!r || r.error) { showToast(t('Handback failed: {why}', { why: r?.error || t('server unreachable') }), { type: 'error' }); return; }
        showToast(t('Control handed back to the agent'), { duration: 4000 });
      });
    }
  }
  _onWorktreePath(msg) {
    if (!msg || !('worktree' in msg)) return;
    this._worktree = !!msg.worktree;
    this._latchWorktreePick();
  }

  /**
   * Record the CHOICE against the conversation the moment its id exists, so a
   * later resume/restart/FORK carries it (the New Session dialog cannot: the
   * conversation has no id yet when the box is ticked).
   *
   * ONE-WAY on purpose — it only ever LATCHES ON, and only over an ABSENT
   * pick (worktreeLatchWrite). The saved key means "this conversation should
   * run isolated" (a standing preference the user owns and unticks in Session
   * Properties); the live `_worktree` means "this run is isolated", and the
   * init-frame arbiter can turn THAT off on its own (a deleted worktree).
   * Letting the live fact write the preference would silently discard a pick
   * because of a transient — the auto-resume `noteRecovered` lesson, in a
   * different subsystem — and letting it write over an explicit `false` would
   * overrule a decision with a fact.
   */
  _latchWorktreePick() {
    try {
      const ids = this._getSessionIds();
      if (!ids?.backendSessionId) return;
      const key = { backend: ids.backend || 'claude', backendSessionId: ids.backendSessionId };
      const cfg = this.app?.sidebar?.getSessionConfig?.(key) || {};
      if (worktreeLatchWrite({ saved: cfg.worktree, live: this._worktree }) === true) {
        this.app?.sidebar?.setSessionConfig?.(key, { ...cfg, worktree: true });
      }
    } catch { }
  }

  /** Re-render ONE tool card in place (no window/pin/scroll change). */
  _rerenderToolCard(toolCallId) {
    try {
      const el = this._messageList?.querySelector(`[data-tool-id="${CSS.escape(String(toolCallId))}"]`);
      const raw = el?._rawMsg;
      if (!el || !raw) return;
      const next = this._renderers.renderToolMsg(raw);
      if (next) this._swapMessageEl(el, next);
    } catch { /* a card that is not currently rendered simply gets the link on its next render */ }
  }

  /**
   * One read of the pages this CONVERSATION owns, so a reloaded history shows
   * the same links a live session does (the broadcast only reaches clients
   * that were connected when the file was published). Best-effort and silent:
   * a missing link is an absent affordance, never an error toast.
   */
  async _loadPublishedUserFiles() {
    const convId = (() => { try { return this._getSessionIds()?.backendSessionId || ''; } catch { return ''; } })();
    if (!convId || this._publishedFilesLoaded) return;
    this._publishedFilesLoaded = true;
    const r = await fetchJson(`/api/pages?conversationId=${encodeURIComponent(convId)}`);
    const pages = r && Array.isArray(r.pages) ? r.pages : [];
    if (!pages.length) return;
    // A card knows its PATHS; it does not know page ids — so the map is keyed
    // by the page's own `srcPath`, which is the path fact published-pages
    // records for exactly this reason. Never by parsing a path back out of
    // `srcKey`: that key is an UPSERT IDENTITY whose format is the publisher's
    // business, and hand-parsing it drifted the moment the channel got its own
    // namespace (round-3 made it `userfile:<conv>:<abs>` so a delivered file
    // could not take over the user's own page — and the `local:`-stripping
    // line here silently stopped matching every ABSOLUTE path, which is what
    // the SendUserFile schema documents agents send; only relative paths kept
    // resolving, by accident, through the basename fallback below).
    this._publishedPagesByPath = new Map(
      pages.map((p) => [String(p.srcPath || ''), p]).filter(([k]) => k));
    this._rerenderUserFileCards();
  }

  /** Re-render every user-file card once the page list has landed. */
  _rerenderUserFileCards() {
    if (!this._publishedPagesByPath?.size) return;
    for (const el of this._messageList?.querySelectorAll('.chat-msg-userchan') || []) {
      const raw = el._rawMsg;
      const b = raw?.content?.[0];
      if (!raw?.toolCallId || !b) continue;
      const rows = [];
      const files = Array.isArray(b.input?.files) ? b.input.files : (typeof b.input?.files === 'string' ? [b.input.files] : []);
      for (const f of files) {
        const abs = String(f).startsWith('/') ? String(f) : '';
        const page = abs ? this._publishedPagesByPath.get(abs) : null;
        // A relative path in the record can still be matched by BASENAME —
        // the publisher resolved it against the CLI's own cwd, which the
        // client does not know (and must not guess).
        const hit = page || [...this._publishedPagesByPath.entries()].find(([k]) => k.endsWith('/' + String(f).replace(/^\.\//, '')))?.[1];
        if (hit) rows.push({ path: abs || String(f), name: String(f).split('/').pop(), link: hit.path });
      }
      if (rows.length) { (this._publishedUserFiles ||= new Map()).set(raw.toolCallId, rows); this._rerenderToolCard(raw.toolCallId); }
    }
  }

  _noteCollabHeadPainted(id, live) {
    if (id) {
      const ids = (this._liveHeadIds ||= new Set());
      if (live) ids.add(id); else ids.delete(id);
    }
    return live;
  }

  /**
   * Freeze every head that was painted live and is not the live card any more.
   * A card trimmed out of the render window simply leaves the set — there is
   * no element left to freeze, and the next render composes the frozen form
   * from the rows anyway.
   */
  _freezeStaleHeads(liveId, now) {
    if (!this._liveHeadIds?.size) return;
    for (const id of [...this._liveHeadIds]) if (id !== liveId) this._paintCollabHead(id, false, now);
  }

  /** Rewrite one card's `.chat-collab-head` text (live age or frozen span). */
  _paintCollabHead(msgId, live, now) {
    const el = this._elements.get(msgId);
    const head = el?.querySelector?.('.chat-collab-head');
    const msg = head ? this._messages.find((m) => m.id === msgId) : null;
    if (!msg?.collab) { this._liveHeadIds?.delete(msgId); return; }
    const text = collabHeadText(collabTrafficStats(msg.collab), { now, live, t });
    if (head.textContent !== text) head.textContent = text;
    this._noteCollabHeadPainted(msgId, live);
  }

  /**
   * Re-compose the label of the run holding the live card and write it to its
   * header, its footer and the floating bar. `run.mkLabel` is captured in the
   * fold pass with that run's own counts, so this never rebuilds a second kind
   * table (the 2.369.34 class) — it only re-asks the ONE composer for a fresh
   * `now`.
   */
  _paintRunCollab(liveId, now) {
    const runs = this._runs;
    if (!runs?.length) return;
    const liveEl = liveId ? this._elements.get(liveId) : null;
    for (const run of runs) {
      if (!run.mkLabel || !run.collabStats?.count) continue;
      const live = !!liveEl && run.members.includes(liveEl);
      if (!live && !run._collabWasLive) continue; // frozen run: its label never changes
      run._collabWasLive = live;
      const label = run.mkLabel({ now, live });
      if (label === run.label) continue;
      run.label = label;
      const headLabel = run.header?.querySelector('.chat-run-label');
      if (headLabel) headLabel.textContent = run.headTime ? run.mkLabel({ now, live, time: false }) : label; // lane machine-card-compact: the time has its own span
      const footLabel = run.footer?.querySelector('.chat-run-label');
      if (footLabel) footLabel.textContent = `${t('Collapse')} · ${label}`;
      if (this._runBarRun === run) this._scheduleRunBar();
    }
  }

  /** THE TURN'S IDENTITY advances at the REAL boundary — every normalizer's
   *  `turn_complete` meta op — never on a label arm: `_typingSince` is a TIME
   *  and a time is not an identity (the turn that ends and the one that
   *  starts next can arm in the SAME millisecond), and the flag also drops
   *  and re-arms INSIDE a turn (a permission answer, a reconnect), which must
   *  not read as a new turn — the 2.302.0 capture-the-counter rule, applied to
   *  the flag itself (steer-chord round 3). */
  _noteTurnBoundary() { this._turnEpoch = (this._turnEpoch || 0) + 1; }

  // _showTyping / _hideTyping delegate to ChatInput (normal) or readOnly _streamStatus
  _showTyping(label = t('thinking...'), kind = null) {
    if (!this._typingSince) this._typingSince = Date.now(); // watchdog arm
    this._typingReq = [label, kind];
    label = this._typingWord(label);
    // lane door-healthy-chat: while the turn waits on the person the line is a door to the card that waits
    const waiting = waitingOnUser({ turnState: this._turnState || null, pendingAsks: this._pendingAsks || [] }) && !!(this._pendingAsks || []).length;
    if (this._chatInput) {
      this._chatInput.showTyping(label, kind);
      const ss = this._chatInput._streamStatus;
      if (ss) {
        ss.classList.toggle('chat-stream-waiting', waiting);
        if (!ss.dataset.waitDoor) { ss.dataset.waitDoor = '1'; ss.addEventListener('click', (e) => { if (ss.classList.contains('chat-stream-waiting') && e.target.closest('.chat-stream-label')) this.jumpToPendingAsk().catch(() => {}); }); }
      }
      return;
    }
    // readOnly fallback — same shape as ChatInput's line (label in its own
    // `.chat-stream-label`), so a ticking age is a textContent write and not a
    // rebuild of the whole line once a second
    if (!this._streamStatus) return;
    const roLabel = this._streamStatus.querySelector('.chat-stream-label');
    if (roLabel && !this._streamStatus.classList.contains('hidden')) {
      if (this._roTypingLabel !== label) { roLabel.textContent = label; this._roTypingLabel = label; }
      return;
    }
    this._roTypingLabel = label;
    this._streamStatus.innerHTML = `<span class="chat-spinner" aria-hidden="true"></span> <span class="chat-stream-label">${escHtml(label)}</span>`;
    this._streamStatus.classList.remove('hidden');
  }

  _hideTyping() {
    this._typingSince = null; // watchdog disarm
    this._typingReq = null;
    this._roTypingLabel = null;
    // The turn ended: the traffic can no longer grow, so every live age
    // FREEZES to its absolute span (a ticking "last 3s ago" on a finished turn
    // is a lie the user would read as progress).
    this._freezeCollab();
    try { this._lookPathAgain(); } catch { }   // r13978 C3: a look still drawn by its path asks the record again at the turn's end
    if (this._chatInput) { this._chatInput.hideTyping(); return; }
    // readOnly fallback
    if (!this._streamStatus) return;
    this._streamStatus.classList.add('hidden');
    this._streamStatus.innerHTML = '';
  }

  /**
   * Stop ticking and repaint every live surface in its frozen form.
   *
   * EVERY head that was painted live — never just the one the ticker happened
   * to touch (2026-09-07 r2, reproduced 2/2): a burst that started AND ended
   * while the window was hidden (desktop switch — start an orchestration,
   * switch desktop, come back) never ran a single tick, because _tickCollab is
   * a no-op while suspended; the renderer had still painted each coalescing
   * edit with `live: true`, so the card sat on "last 0s ago" forever on a turn
   * that ended minutes ago, contradicting the run header (whose liveness IS
   * captured in the fold pass, which runs while hidden). A freeze that depends
   * on the ticker having painted is not a freeze.
   */
  _freezeCollab() {
    this._stopCollabTick();
    this._lastRecordCollab = false;
    this._collabLabelShown = false;
    const now = Date.now();
    this._freezeStaleHeads(null, now);
    this._paintRunCollab(null, now);
  }

  _onGoalUpdated(goal, elapsed) {
    this._statusBar.setGoal(goal, elapsed);
  }

  // Long-running tool heartbeat (2.227.7) — the CLI streams elapsed seconds for
  // a tool that is still running. Renders as a plain "running · 2m30s" line on
  // the PENDING card; deliberately NOT the agent status line (no message count,
  // no View Log — a Bash call has no transcript to view; that mix-up is the bug
  // this replaced).
  _onToolProgress({ parentToolUseId, elapsedSeconds }) {
    if (!parentToolUseId) return;
    const pending = this._messageList?.querySelector(`[data-tool-id="${parentToolUseId}"]`);
    if (!pending) return;
    const card = pending.querySelector('.chat-tool-use') || pending;
    if (card.querySelector('.chat-agent-live-status')) return; // a real agent owns this card
    let el = card.querySelector('.chat-tool-progress');
    if (!el) {
      el = document.createElement('div');
      el.className = 'chat-tool-progress';
      const outputPending = card.querySelector('.chat-tool-output-pending');
      if (outputPending) outputPending.before(el); else card.appendChild(el);
    }
    const s = Number(elapsedSeconds);
    const human = !Number.isFinite(s) ? '' : s < 60 ? `${Math.round(s)}s` : `${Math.floor(s / 60)}m${String(Math.round(s % 60)).padStart(2, '0')}s`;
    el.textContent = human ? t('still running · {elapsed}', { elapsed: human }) : t('still running');
  }

  /** The tool ids the harness says are EXECUTING right now (§2.5, claude
   *  `set_in_progress_tool_use_ids`; caps.inProgressTools). Until this record
   *  existed a tool card span "pending" from the moment it was parsed —
   *  including the whole permission wait, where nothing is running at all.
   *  Set-based and idempotent: the record is a delta, this is the resolved set,
   *  so a reconnect that replays it lands on the same DOM. */
  _onToolsInProgress(ids) {
    if (!this._messageList) return;
    const want = new Set(Array.isArray(ids) ? ids : []);
    this._inFlightTools = want;
    for (const el of this._messageList.querySelectorAll('[data-tool-id]')) {
      el.classList.toggle('chat-tool-inflight', want.has(el.dataset.toolId));
    }
  }

  /** Compaction stage from the harness's own records. Held on the view so a
   *  card rendered LATER (or re-rendered) still shows the live stage instead of
   *  the generic apology.
   *
   *  ONE frame shape, two producers (§2.11): on 2.1.257 the frames come from
   *  `system/status` ({status:'compacting'} → compact_start, {status:null,
   *  compact_result} → compact_end), which is also the ONLY lane that sees an
   *  AUTO compaction — the one the user never typed /compact for. The declared
   *  `compact_progress` record feeds the same frames if a CLI ever emits one.
   *
   *  A compact_end is KEPT, not dropped: "how it ended" is the last true thing
   *  we know, and a card still on screen would otherwise silently fall back to
   *  the 1–2-minute apology the moment the compaction succeeded.
   *
   *  …but a HELD terminal stage belongs to the compaction it describes, not to
   *  the view forever. It is pushed into the cards that WATCHED the compaction
   *  (setCompactStage) and no further: a card BUILT later opens on the guidance
   *  again, because `compactInFlight()` is false. Without that split the first
   *  compaction of a view — including the AUTO one, which no user action
   *  precedes — silently replaced the actionable sentence every later "Prompt
   *  is too long" card exists to give. */
  _onCompactProgress(msg) {
    this._compactStage = {
      event: msg.event || '',
      hookType: msg.hookType || null,
      hint: msg.hint || null,
      result: msg.result || null,
      error: msg.error || null,
    };
    this._renderers?.setCompactStage?.(this._compactStage);
  }

  /** A CLAIM ABOUT *RIGHT NOW* DIES WITH ITS PRODUCER (§2.11, round 7). The
   *  session is over, so a stage that says a compaction is RUNNING is a live
   *  claim about a process that is gone: `compactInFlight()` stays true and
   *  every "Prompt is too long" card built in this view afterwards opens on
   *  "Compacting: running <hook> hooks…" instead of the rewind-and-retry
   *  guidance the card exists to give. The server retires it at its own
   *  teardown too, but a server that CRASHED sends no frame at all — and
   *  'exited' is the one thing this view always learns.
   *
   *  Same shape the server would have sent: ENDED, never "finished" (round 5 —
   *  nothing told us it worked), and ONLY when one was actually in flight, so
   *  a session that never compacted is never made to claim that it did. Named
   *  (not inlined at the exit) so the call site is greppable: this is the
   *  client twin of the server's `retireCompaction`, and the same law applies —
   *  a THIRD place learning the session is over must call THIS. */
  _retireCompactionStage() {
    if (!this._renderers?.compactInFlight?.()) return false;
    this._onCompactProgress({ event: 'compact_end', hookType: null, hint: null, result: null, error: null });
    return true;
  }

  /** SESSION DEATH — retire EVERY claim this view holds about what is
   *  happening RIGHT NOW (round 8). The producer is gone: no record can ever
   *  arrive to correct any of them, so each one is drawn until the window is
   *  closed.
   *
   *  ONE owner, because the ENUMERATION is what round 7 got wrong. It retired
   *  the compaction stage — correctly — and stopped there, while two claims of
   *  exactly the same shape kept being drawn on a dead session:
   *    • `_compactStage`  "a compaction is running"      (round 7)
   *    • `_turnState`     "the agent is waiting for you"  — a PULSING chip on a
   *      session that can never answer. `null` is not `idle`: it means nobody
   *      reports a state any more, so the chip goes away instead of asserting
   *      a state a dead process cannot be in.
   *    • `_inFlightTools` "this tool is executing" — the DORMANT lane (no
   *      harness publishes `set_in_progress_tool_use_ids` today, §2.5), but a
   *      mark that outlives its process is the same defect whichever lane
   *      wrote it, and this one has no second delta coming by construction.
   *  A new live claim goes HERE, and gets a row in test-turn-truth-ui ⓪b.
   *  Returns whether a compaction was in flight (the round-7 contract). */
  _retireLiveClaims() {
    const wasCompacting = this._retireCompactionStage();
    this._statusBar?.setTurnState?.(null);
    this._noteTurnState(null);
    this._onToolsInProgress([]);
    this._setPendingAsks([]); // lane S1: "a helper waits for you" dies with the process that asked
    return wasCompacting;
  }

  /** THE PENDING ASKS of this conversation (lane S1): the server's list (the attach payload + the
   *  normalizer's `pending-asks` meta op), oldest first — the waiting chip's words and its jump target. */
  _setPendingAsks(asks) {
    this._asksAll = Array.isArray(asks) ? asks : []; this._leadHas = leadHas(this.app, this.sessionId, this._asksAll);   // (row B-5418: what its lead has waits for nobody here, until it is the person's)
    const left = new Map(this._asksAll.map((a) => [a, undecided(this.app, this.sessionId, { requestId: a.requestId, call: a.toolUseId ?? null })])), wait = Math.max(0, ...left.values());
    this._pendingAsks = this._leadHas ? [] : this._asksAll.filter((a) => !left.get(a) && (liesOf(this.app, this.sessionId, { requestId: a.requestId, call: a.toolUseId ?? null }) || { with: 'person' }).with === 'person');
    clearTimeout(this._asksTimer); this._asksTimer = wait ? setTimeout(() => { this._asksTimer = null; this._setPendingAsks(this._asksAll); }, wait) : null;
    this._statusBar?.setPendingAsks?.(this._pendingAsks, this._leadHas, wait > 0);
    this._refreshTypingWord();
  }

  /** ONE TICK of the delivery-stall watchdog (every 15 s; the decision is the PURE stallVerdict). */
  _stallTick(sessionId) {
    try {
      if (this._readOnly || !this._typingSince) return;
      const silence = Date.now() - Math.max(this._lastInboundAt || 0, this._typingSince);
      const verdict = stallVerdict({
        streaming: true, turnState: this._turnState || null, pendingAsks: this._asksAll || this._pendingAsks || [],
        inboundAgoMs: silence, sinceReattachMs: Date.now() - (this._stallReattachAt || 0),
        forcedCount: this._stallForced || 0, gaveUp: !!this._stallGaveUp,
      });
      if (verdict === 'give-up-once') {
        this._stallGaveUp = true;
        const quiet = Math.round((Date.now() - Math.max(this._lastRecordAt || 0, this._typingSince)) / 60000);
        const note = this._renderers?.appendSystem?.(t('no output for {n} min — the agent may be waiting on something not shown; Stop or check the session', { n: quiet }));
        note?.classList?.add('chat-stall-note');
        console.warn(`[chat] delivery stall: ${this._stallForced} forced re-attaches brought nothing \u2014 the watchdog stops until a record arrives`);
        return;
      }
      if (verdict !== 'reattach') return;
      this._stallReattachAt = Date.now();
      this._stallForced = (this._stallForced || 0) + 1;
      try { track('event', 'chat-stall-reattach', `${Math.round(silence / 1000)}s sid=${String(sessionId).slice(0, 24)}`); } catch { }   // 主开发 r13581 small 2: the page's OWN event call (window.__vsEvent is the hub's, never defined on a page)
      console.warn(`[chat] delivery stall: streaming ${Math.round(silence / 1000)}s with zero inbound — forcing re-attach`);
      this._reattach();
    } catch { }
  }

  /** The harness's turn state as THIS view holds it (the watchdog and the typing line read it; the
   *  status bar keeps its own copy for the chip) — lane parked-ask-stall. */
  _noteTurnState(v) {
    this._turnState = (v === 'idle' || v === 'running' || v === 'requires_action') ? v : null;
    this._refreshTypingWord();
  }

  /** THE TYPING LINE OF A PARKED TURN (lane parked-ask-stall): a turn waiting on the user is not
   *  "thinking" — while it waits, the line reads "waiting for you" (the chip's words). DERIVED at
   *  render time, never stored as the label: the moment the state moves on, the line shows the
   *  label it was given again (the round-8 rule — no line that outlives its truth). */
  _typingWord(label) {
    if (this._leadHas) return wordOf('lead'); if (this._asksTimer) return label;   // (with whom it lies is said in a moment)
    if (!waitingOnUser({ turnState: this._turnState || null, pendingAsks: this._pendingAsks || [] })) return label;
    const q = this._waitingQuestion();
    return q ? t('Waiting for you to allow: {what}', { what: q }) : t('waiting for you');
  }

  /** THE ONE PLAIN QUESTION OF A WAITING PERMISSION (lane door-healthy-chat — the naive studies' W2: the first turn stopped at
   *  «Permission: Bash» below the fold while the person waited on the assistant): the oldest waiting main ask, in the card's
   *  own words (requestPhrases over the request — its loaded card's input, else the ask's command line). '' = no words. */
  _waitingQuestion() {
    const a = (this._pendingAsks || []).find((x) => x && x.kind === 'main');
    if (!a) return '';
    const m = (this._messages || []).find((x) => x && x.id === a.msgId);
    const p = m?.permission;
    const phrases = p && p.input ? requestPhrases(p.toolName || a.toolName, p.input) : (a.toolName === 'Bash' && a.target ? requestPhrases('Bash', { command: a.target }) : []);
    return phrases.map((x) => t(x.key, x.params)).join(' · ');
  }

  _refreshTypingWord() {
    if (!this._typingSince || !this._typingReq) return;
    const [label, kind] = this._typingReq;
    this._showTyping(label, kind);
  }

  /** Drop the asks `msg` no longer holds open (its permission resolved, a helper ask settled or its
   *  helper over) from the chip's list — the server's next list, when it sends one, replaces it anyway. */
  _prunePendingAsks(msg) {
    const open = new Set();
    if (msg.permission && !msg.permission.resolved && msg.permission.requestId != null) open.add(String(msg.permission.requestId));
    for (const a of (Array.isArray(msg.helperAsks) ? msg.helperAsks : [])) if (isWaiting(askState(a, msg))) open.add(String(a.requestId));
    const all = this._asksAll || this._pendingAsks, next = all.filter((a) => a.msgId !== msg.id || open.has(String(a.requestId)));
    if (next.length !== all.length) this._setPendingAsks(next);
  }

  /** The element of an ask on screen: a helper's ask block inside its Agent card, else the card's
   *  permission card — null when the card is not in the rendered window. */
  _askElement(a) {
    if (!a) return null;
    const esc = (v) => (window.CSS && CSS.escape ? CSS.escape(String(v)) : String(v).replace(/["\\]/g, '\\$&'));
    let card = a.msgId ? this._elements.get(a.msgId) : null;
    const tid = a.kind === 'helper' ? a.parentToolUseId : a.toolUseId;
    if ((!card || !card.isConnected) && tid) card = this._messageList.querySelector(`[data-tool-id="${esc(tid)}"]`);
    if (!card || !card.isConnected) return null;
    if (a.kind === 'helper') return card.querySelector(`.chat-helper-ask[data-request-id="${esc(a.requestId)}"]`) || (a.ask ? null : card);   // a row that carries its question (no card holds it, by the hub) is opened in its box
    return card.querySelector('.chat-permission-inline') || card;
  }

  /** lane needs-card-tail (R5): a For-you door to this conversation lands `item` at the record that filed it — THE ONE
   *  LANDING (chat-needs-card.js land: its card opened there, the history read up to it; not found: nothing moves, but an open one proven to have
   *  no record ends at the newest message; either is said). */
  async landOnItem(item, opts) { if (this.talkIsSaid?.() && await this._talkAsk(typeof item === 'string' ? item : item?.id)) return 'record'; return this._needsCards ? this._needsCards.land(item, opts) : null; }

  /** THE LOADED RECORDS IN DISPLAY ORDER (lane needs-card-tail r2): the window's records first to last as the list draws them
   *  (a record drawn as nothing keeps its place) — the last one is the END. _extendTop keeps _messages in this order. */
  loadedRecords() { return this._messages || []; }

  /** A LANDING'S TARGET IS DRAWN (lane needs-card-tail r2 — a For-you door landed on a record folded in a closed run,
   *  display:none, and the list ran to scrollTop 0): the run that holds the record `el` opened, as a deliberate open (the
   *  peer card's Show does the same) → is it drawn now (a box) */
  revealRecord(el) {
    if (!el || !el.isConnected) return false;
    const run = this._runs?.find((r) => !r.open && r.members?.includes(el));
    if (run) this._setRunOpen(run, true);
    const drawn = el.getClientRects().length > 0;
    if (run && !drawn) this._setRunOpen(run, false); // r3: a failed show leaves no mark — a run opened for nothing closes again
    return drawn;
  }

  /** WHERE A CARD STANDS ON THE SCREEN: itself, or, folded in a closed run (display:none: no place of its own), that run's head */
  _standsAt(el) {
    if (!el || el.offsetParent !== null || !el.classList?.contains('chat-run-collapsed')) return el;
    const run = this._runs?.find((r) => !r.open && r.members?.includes(el));
    return run && run.header.isConnected ? run.header : el;
  }

  /** THE WAITING CHIP's click (lane S1): go to the ask the user must answer — the first one, or
   *  `requestId` — scrolled to the middle and flashed. A card outside the rendered window is paged in
   *  first (`msgIndex`, the server's index). Returns whether it landed. */
  async jumpToPendingAsk(requestId = null) {
    this._letSlabIn?.('jumpToAsk');   // the question's card of the new list, never one of the old (src/lib/chat-picture.js)
    if (this.talkIsSaid?.() && await this._talkAsk(requestId == null ? this._pendingAsks?.[0]?.requestId ?? null : String(requestId))) return true;   // (its card stands in the talk: src/lib/chat-said.js; elsewhere nothing is waited for, so the press is stamped as it starts)
    const asks = this._pendingAsks || [];
    const a = (requestId != null && asks.find((x) => String(x.requestId) === String(requestId))) || asks[0] || null;
    let el = this._askElement(a), paged = false, said = false;
    if (!el && a && Number.isFinite(a.msgIndex) && this._canPaginate !== false && a.msgIndex >= this._floorAt() && a.msgIndex < (this._total || 0)) {
      paged = true;
      said = await this.jumpToIndex(a.msgIndex, { older: () => null, again: () => this.jumpToPendingAsk(requestId) }) === false && this._historyStatusAbout === 'place'; // stamps this press as it STARTS (its _noteUserNav); a list that let go of it meanwhile: its line, below. `said`: its row stands, with this press as its Retry
      el = this._askElement(a);
    }
    // the hub's list begins later than this question's card (E8 cut (ii)): by its line in the file, where its row says one
    if (!el && a && this._historyFloor && Number.isInteger(a.line) && this._canPaginate !== false) {
      if (!paged) this._noteUserNav?.('jumpToAsk');
      paged = true;
      const came = await this.jumpToFileMatch({ id: a.msgId || null, line: a.line, ts: Number(a.at) || 0, file: '' });   // (the hub says the line of the file as it stands now: no mark of the map's, as chat-needs-card.js)
      el = this._askElement(a);
      if (!el && !came && (this._lastTeleportRefused || this._jumpMiss === 'read')) return false;   // said by the jump, with its Retry
    }
    // B-54e3 unit 6: a question with no card here (its row carries the ask itself) opens in a box of its own, with its buttons
    if (!el && a && a.ask) this._doorMissed?.();   // …and goes nowhere in the conversation: they read on behind it
    if (!el && a && a.ask) return this._renderers.openHeldAsk(a.ask, () => (this._pendingAsks || []).some((x) => String(x.requestId) === String(a.requestId) && (x.toolUseId || null) === (a.toolUseId || null)));
    if (!el && !a) {
      // no list (an older server) — the first unanswered card on screen, if any. Never for a listed one: that card is ANOTHER question's Allow
      el = this._messageList.querySelector('.chat-helper-ask.pending') || [...this._messageList.querySelectorAll('.chat-permission-inline')].find((x) => x.querySelector('.chat-perm-btn')) || null;
    }
    if (!el) { this._doorMissed?.(); if (!said) showToast(a && (this._pendingAsks || []).some((x) => String(x.requestId) === String(a.requestId)) ? t('This question is still waiting for an answer, but its place in this conversation could not be found.') : t('Nothing to answer is on screen — the request may have been settled already')); return false; }
    this._leftBy = null;
    // A READER ACT IS STAMPED WHEN IT STARTS (lane needs-card-tail r6): a paged ask was stamped by its jump — a stamp here,
    // at its page's landing, dropped a ↓ or a send pressed while the page was out
    if (!paged) this._noteUserNav?.('jumpToAsk');
    this._setPinned(false, 'jumpToAsk');
    const host = el.closest('.chat-msg');
    if (host) host.style.contentVisibility = 'visible';
    // verify-r6 K1: the card is landed WHOLE (its whole request above its Allow — taller since r6), never its top at mid-screen
    this._scrollElStable ? this._scrollElStable(el, { fit: true }) : el.scrollIntoView({ block: 'center' });
    el.classList.remove('chat-ask-flash'); void el.offsetWidth; el.classList.add('chat-ask-flash');
    setTimeout(() => el.classList.remove('chat-ask-flash'), 1800);
    return true;
  }

  /** A helper card's lifecycle chip, patched in place (lane S1) — the same renderer fragment a fresh
   *  render draws (`renderTaskChip`), inserted before the View Log button. */
  _patchAgentChip(id) { this._patchChipOn(this._elements.get(id), this._messages.find((m) => m.id === id)); }
  _patchChipOn(el, msg) {
    const label = el?.querySelector?.('.chat-tool-use > .chat-tool-label');
    if (!label || !msg) return;
    // only where a fresh render draws the chip: a completed (non-error) Agent result — a pending call or a
    // stopped one draws none, exactly as renderToolMsg would (the Workflow patch's own rule)
    const b = msg.content?.[0];
    if (!b || b.type !== 'tool_result' || b.status === 'error') return;
    const html = (this._renderers.renderTaskChip?.(msg.taskInfo, null) || '').trim();
    const old = label.querySelector(':scope > .chat-task-status-chip');
    if (!html) { old?.remove(); return; }
    const tpl = document.createElement('template'); tpl.innerHTML = html;
    const chip = tpl.content.firstElementChild;
    if (!chip) return;
    if (old) { if (old.outerHTML !== chip.outerHTML) old.replaceWith(chip); }
    else label.insertBefore(chip, label.querySelector(':scope > .chat-agent-view-btn'));
  }

  /** Replace a finished agent card's live activity with its终态 (2.233.1).
   *  Keeps the message count + View Log, drops the stale "responding". */
  _freezeAgentStatus(toolCallId, status) {
    if (!toolCallId || !this._messageList) return;
    const pending = this._messageList.querySelector(`[data-tool-id="${toolCallId}"]`);
    const statusEl = pending?.querySelector('.chat-agent-live-status');
    if (!statusEl) return;
    if (this._subagentDone) this._subagentDone.add(toolCallId);
    else this._subagentDone = new Set([toolCallId]);
    const countEl = statusEl.querySelector('.chat-agent-live-count');
    const n = this._subagentCounts?.get(toolCallId);
    // `finished` = the level-set's soft close (outcome not reported) — the same neutral word, never an error
    const label = status === 'completed' || status === 'finished' ? t('finished') : String(status);
    if (countEl) countEl.textContent = `${n ? t('{n} messages', { n }) : ''}${n ? ' \u2022 ' : ''}${label}`;
    statusEl.classList.add('chat-agent-status-done');
  }

  /** The helper runs (row B-939e): a line frozen by an end that was none is live again, and a line that says «responding» while the helper
   *  waits for its own helpers says that. Nothing is drawn where the card has no line. */
  _thawAgentStatus(toolCallId, waits) {
    if (!toolCallId || !this._messageList) return;
    const thawed = !!this._subagentDone?.delete(toolCallId);
    const line = this._messageList.querySelector(`[data-tool-id="${toolCallId}"] .chat-agent-live-status`);
    if (!line || (!thawed && (line.dataset.waits === '1') === waits)) return;
    line.classList.remove('chat-agent-status-done');
    this._onSubagentMessage(toolCallId, null);
  }

  // THE HELPER WATCH (incident hotfix H3, 主开发 r6980): after a restart the hub no longer re-tells a running helper's earlier records —
  // it tells their COUNT once, before the first live record; the card adds it, so the number a person reads is the same. A count the
  // hub could not have whole (a read that failed, a transcript past its bound) is drawn with a «+» after it: never a number that looks
  // whole and is not
  _onSubagentCount(parentToolUseId, earlier, partial) {
    if (!parentToolUseId) return;
    if (!this._subagentEarlier) this._subagentEarlier = new Map();
    this._subagentEarlier.set(parentToolUseId, { n: Math.max(0, Math.floor(Number(earlier) || 0)), partial: !!partial });
    if (this._subagentCounts) this._subagentCounts.set(parentToolUseId, 0);   // the frame counts EVERY record up to it: a page open across the restart had counted some already
    this._onSubagentMessage(parentToolUseId, null);   // the card's line drawn now, with the count alone
  }

  _onSubagentMessage(parentToolUseId, msg, total, partial) {
    if (!parentToolUseId) return;
    // Track message count for tool card status
    if (!this._subagentCounts) this._subagentCounts = new Map();
    if (msg) this._subagentCounts.set(parentToolUseId, (this._subagentCounts.get(parentToolUseId) || 0) + 1);
    // H3: a re-armed helper's record carries the hub's running TOTAL (its earlier count + every record told since) — the card draws that:
    // a page opened after the count frame draws the whole number too
    if (msg && total != null && Number.isFinite(Number(total))) {
      if (!this._subagentEarlier) this._subagentEarlier = new Map();
      this._subagentEarlier.set(parentToolUseId, { n: Math.max(0, Math.floor(Number(total))), partial: !!partial });
      this._subagentCounts.set(parentToolUseId, 0);
    }

    // Update pending Agent card status
    const pending = this._messageList.querySelector(`[data-tool-id="${parentToolUseId}"]`);
    if (pending) {
      // [data-tool-id] is the .chat-msg WRAPPER — the visual card is the inner
      // .chat-tool-use. Background agents complete the tool call instantly (no
      // .chat-tool-output-pending), so appending to the wrapper drew the status
      // line OUTSIDE the card. Always anchor inside the card.
      const card = pending.querySelector('.chat-tool-use') || pending;
      let statusEl = card.querySelector('.chat-agent-live-status');
      if (!statusEl) {
        statusEl = document.createElement('div');
        statusEl.className = 'chat-agent-live-status';
        const outputPending = card.querySelector('.chat-tool-output-pending');
        if (outputPending) outputPending.before(statusEl);
        else card.appendChild(statusEl);
      }
      const early = this._subagentEarlier?.get(parentToolUseId) || null;   // H3: a re-armed helper's earlier records, told as their count
      const count = (this._subagentCounts.get(parentToolUseId) || 0) + (early ? early.n : 0);
      const countText = early && early.partial ? `${count}+` : count;
      // a card frozen by its completion wakeup stays frozen (a trailing
      // buffered message must not resurrect "responding")
      const frozen = this._subagentDone?.has(parentToolUseId);
      // Upgrade the header model chip to the model ACTUALLY serving this agent
      // (subagent assistant messages carry message.model) — the render-time chip
      // only knows the declared tool-input model, which may be absent/an alias.
      const servedModel = msg?.message?.model;
      if (servedModel && !servedModel.startsWith('<')) {
        let chip = card.querySelector('.chat-tool-label .chat-agent-model');
        if (!chip) {
          const lbl = card.querySelector('.chat-tool-label');
          if (lbl) {
            chip = document.createElement('span');
            chip.className = 'chat-agent-model';
            const btn = lbl.querySelector('.chat-agent-view-btn');
            if (btn) btn.before(chip); else lbl.appendChild(chip);
          }
        }
        if (chip && chip.textContent !== servedModel) chip.textContent = servedModel;
      }
      // Detect activity from raw subagent message
      let activity = '';
      const c = msg?.message?.content || msg?.content;
      const u = msg?.kind === 'update' && msg.update && typeof msg.update === 'object' ? msg.update : null; // lane agy-subagent-cards: a sub's own ACP record (by its shape)
      if (u) activity = u.sessionUpdate === 'tool_call' ? t('running {tool}', { tool: String(u.title || t('tool')).slice(0, 40) }) : u.sessionUpdate === 'agent_thought_chunk' ? t('thinking') : u.sessionUpdate === 'agent_message_chunk' ? t('responding') : '';
      else if (Array.isArray(c)) {
        const last = c[c.length - 1];
        if (last?.type === 'tool_use' || last?.type === 'tool_call') activity = t('running {tool}', { tool: toolDisplayName(last.name || last.toolName) || t('tool') });
        else if (last?.type === 'thinking') activity = t('thinking');
        else if (last?.type === 'text') activity = t('responding');
      }
      // Find description from stored messages
      const toolMsg = this._messages.find(m => m.toolCallId === parentToolUseId);
      const desc = toolMsg?.content?.[0]?.input?.description || '';
      const waits = !!toolMsg?.taskInfo?.waits;   // B-939e: its last record is an old one while it waits for its own helpers
      if (waits) activity = t('waits for its own helpers');
      statusEl.dataset.waits = waits ? '1' : '';
      const threadId = toolMsg?.taskInfo?.receiverThreadIds?.[0] || '';
      const threadAttr = threadId ? ` data-thread-id="${escHtml(threadId)}"` : ` data-parent-tool-id="${escHtml(parentToolUseId)}"`;
      // A completed Agent card already has a View Log button in its header \u2014
      // the live status line only adds one when the card has none (pending).
      const hasHeaderBtn = !!card.querySelector('.chat-tool-label .chat-agent-view-btn');
      const btnHtml = hasHeaderBtn ? '' : ` <button class="chat-agent-view-btn"${threadAttr} data-desc="${escHtml(desc)}">${t('View Log')}</button>`;
      const actPart = frozen ? ' \u2022 ' + escHtml(t('finished')) : (activity ? ' \u2022 ' + escHtml(activity) : '');
      statusEl.innerHTML = `<span class="chat-agent-live-count">${t('{n} messages', { n: countText })}${actPart}</span>${btnHtml}`;
      if (frozen) statusEl.classList.add('chat-agent-status-done');
    }
  }

  /**
   * Open a codex sub-agent's own conversation from a collab row (B-7473).
   * In 0.153.4 the child's thread id rides SubAgentActivity, so the common
   * path needs NO server call. Older rollouts (and a spawn row seen before the
   * first activity item) fall back to GET /api/subagents, which walks the
   * local session tree for `source.subagent.thread_spawn`; a remote session's
   * children live on the OTHER machine, and the route says so rather than
   * pretending the sub-agent never existed.
   */
  async _openCollabAgent({ agentPath, threadId }) {
    const { backend, backendSessionId, host } = this._getSessionIds();
    const name = String(agentPath || '').split('/').filter(Boolean).pop() || '';
    if (threadId) { this._openSubagentViewer({ threadId, description: name || agentPath }); return; }
    if (!backendSessionId) { showToast(t('This sub-agent’s conversation is not on this machine.')); return; }
    const q = new URLSearchParams({ backend: backend || 'codex', threadId: backendSessionId });
    if (host) q.set('host', host);
    const r = await fetchJson(`/api/subagents?${q.toString()}`);
    if (r?.reason === 'transcript_reader_restarting') { this._sayReaderRestarting({ readerGone: !!r.readerGone }); return; }   // row B-422c: in the page's words, never the server's
    if (r?.error) { showToast(r.error, { type: 'error' }); return; }
    const list = Array.isArray(r?.subagents) ? r.subagents : [];
    const hit = list.find((s) => s.agentPath === agentPath)
      || (name ? list.find((s) => String(s.agentPath || '').endsWith('/' + name)) : null);
    if (!hit?.threadId) {
      track('codex-subagent-unresolved', { agent: String(agentPath || '').slice(0, 40), reason: r?.reason || 'not-found' });
      showToast(t('This sub-agent’s conversation is not on this machine.'));
      return;
    }
    this._openSubagentViewer({ threadId: hit.threadId, description: hit.nickname || name || agentPath, agentNickname: hit.nickname || '' });
  }

  // Unified subagent viewer: works for both live (parentToolUseId) and completed (agentId)
  /** A conversation:// link in the agent's text (lane agy-subagent-cards): the sub's card here opens its timeline; a sub
   *  no card names still asks the server (its journal may hold it) — whose empty answer the viewer says. */
  _openSubagentLink(subId) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(subId || ''))) return;
    const card = this._messages?.find((m) => m?.taskInfo?.subId === subId);
    this._openSubagentViewer({ subId, parentToolUseId: card?.toolCallId || undefined, description: card?.taskInfo?.agentRole || card?.taskInfo?.description || subId.slice(0, 8) });
  }

  _openSubagentViewer({ parentToolUseId, threadId, agentId, subId, description, agentRole = '', agentNickname = '' }) {
    const { backend, backendSessionId, claudeId, cwd, host } = this._getSessionIds();
    if (backend === 'codex' && threadId) {
      const viewId = viewIdFor(backend, threadId);
      if (!this._subagentViewers) this._subagentViewers = new Map();
      const existingWinId = this._subagentViewers.get(viewId);
      if (existingWinId && this.app.wm.windows.has(existingWinId)) {
        this.app.wm.revealWindow(existingWinId);
        return;
      }
      const winInfo = this.app.viewSession(threadId, cwd, description || agentNickname || agentRole || 'Agent', {
        backend,
        backendSessionId: threadId,
        agentKind: 'subagent',
        agentRole,
        agentNickname,
        sourceKind: 'subagent',
        parentThreadId: backendSessionId || null,
      });
      if (winInfo?.id) {
        this._subagentViewers.set(viewId, winInfo.id);
        const prevOnClose = winInfo.onClose;
        winInfo.onClose = () => {
          this._subagentViewers.delete(viewId);
          prevOnClose?.();
        };
      }
      return;
    }

    // Virtual session ID for subscribing to messages. LIVE FIRST (lane S1): while the helper runs, its
    // view is `sub-<tool_use_id>` — the only one that receives its permission asks (and their Allow /
    // Deny) — even when the card also names its transcript; `agentId` rides along so the server falls
    // back to the transcript on disk once the live buffers are gone. A finished helper opens from disk.
    // lane agy-subagent-cards: an Antigravity sub's view is keyed by ITS conversation id — sub-<subId> (the card, a
    // conversation:// link and a restored layout name the same window; its records live on the parent's journal)
    if (subId && /^[0-9a-f-]{36}$/i.test(subId)) { parentToolUseId = subId; agentId = undefined; }
    const card = parentToolUseId ? this._messages.find((m) => m.toolCallId === parentToolUseId) : null;
    const st = card?.taskInfo?.status;
    const helperLive = !!parentToolUseId && (!st || st === 'running');
    const virtualId = agentId && !helperLive ? `sub-agent-${agentId}` : `sub-${parentToolUseId}`;
    const parentSessionId = this._cards ? viewIdFor(backend, backendSessionId) : this.sessionId;   // (from a terminal's cards it opens as from View History)

    // Reuse existing viewer window if still open
    if (!this._subagentViewers) this._subagentViewers = new Map();
    const existingWinId = this._subagentViewers.get(virtualId);
    if (existingWinId && this.app.wm.windows.has(existingWinId)) {
      this.app.wm.revealWindow(existingWinId);
      return;
    }

    const title = `Agent: ${description || t('Subagent')}`;
    const openSpec = {
      action: 'viewSubagent',
      virtualId,
      parentSessionId,
      backend,
      backendSessionId,
      claudeSessionId: claudeId,
      agentKind: 'subagent',
      agentRole,
      agentNickname,
      sourceKind: 'subagent',
      parentThreadId: backendSessionId || null,
      cwd,
      ...(host ? { hostId: host } : {}), // remote parent → agent transcript on the host
      ...(agentId ? { agentId } : {}), // lane S1: a live view's fallback to the transcript on disk
      description,
    };
    const winInfo = this.app.wm.createWindow({
      title,
      type: 'chat',
      openSpec,
      titleMeta: { backend, agentKind: 'subagent', agentRole, agentNickname, sourceKind: 'subagent', parentThreadId: backendSessionId || null },
    });
    this._subagentViewers.set(virtualId, winInfo.id);
    const view = new ChatView(winInfo, this.ws, virtualId, this.app, { readOnly: true });

    // Attach to virtual session — server returns history + sets up live forwarding
    this.ws.send({
      type: 'attach',
      sessionId: virtualId,
      parentSessionId,
      backend,
      backendSessionId,
      claudeSessionId: claudeId,
      cwd,
      hostId: host || undefined,
      agentId: agentId || undefined, // lane S1: the disk fallback of a live view
    });

    // No reply at all (host wedged mid-fetch, ws message dropped): say the
    // viewer is still waiting rather than sitting blank forever.
    const attachWatchdog = setTimeout(() => {
      if (!this.app.wm.windows.has(winInfo.id) || view._disposed) return;
      if (view._messages?.length) return;
      view._renderers.appendSystem(t('Still loading this agent\'s transcript — the machine holding it may be slow or unreachable.'));
    }, 20000);

    // One-time handler for attach response — MUST self-guard (documented
    // invariant: closing the window mid-attach otherwise leaks the handler
    // and leaves a phantom viewer entry; same fix as app.js attachSession)
    const handler = (msg) => {
      if (!this.app.wm.windows.has(winInfo.id)) { this.ws.offGlobal(handler); return; }
      if (msg.type === 'error' && msg.sessionId === virtualId) {
        this.ws.offGlobal(handler);
        // Was pure cleanup: the read-only window stayed permanently BLANK.
        // Remote workflow agents (transcript pulled over ssh) hit this whenever
        // the host is slow/unreachable — the user learned nothing. Mirror
        // _viewIntoWindow and render the reason.
        clearTimeout(attachWatchdog);
        view._renderers.appendSystem(msg.message || t('Agent transcript could not be loaded.'));
        return;
      }
      if (msg.type === 'attached' && msg.sessionId === virtualId) {
        this.ws.offGlobal(handler);
        clearTimeout(attachWatchdog);
        // H3 (the helper watch, r7174): what the view does not show of the log's beginning is the view's own HEAD LINE (setHeadNote,
        // from the view's own attached handler — every road draws it, above every record); nothing is appended here
        if (msg.messages?.length) {
          view.loadHistory(msg.messages, msg.totalCount, msg.isStreaming);
        } else if (headLineText(msg)) {
          // the head line says it (an empty kept part of a log whose earlier part is not shown is not «nothing found»; B-12e0: nor the
          // newest part of a log too large to show here whose records draw no card — never «no transcript»)
        } else {
          // An empty 'attached' is the server's "found nothing" — a live agent
          // whose buffer is gone, or a remote fetch that failed and degraded to
          // an empty reply. Say so instead of rendering an empty window. The
          // server now distinguishes the two: msg.loadError carries the real
          // machine-side failure (2.272.1) instead of implying an empty log.
          // lane lg-recovery (r2374): `loadRefused` = the hub's transcript pool refused the read (never done on the hub's loop instead)
          // r3103 (4): a refusal the hub CODED is worded by the page (its own translation, zh / ja); only an uncoded one shows the hub's words
          const coded = msg.loadRefusedCode && SUBAGENT_REFUSED[msg.loadRefusedCode.code];
          const why = msg.loadRefused ? (coded ? coded(msg.loadRefusedCode.vars || {}) : String(msg.loadRefused)) : '';
          view._renderers.appendSystem(msg.loadRefused ? t('This agent’s log could not be read here: {why}', { why }) : (msg.loadError || t('No transcript found for this agent.')));
        }
      }
    };
    this.ws.onGlobal(handler);

    winInfo.onClose = () => {
      clearTimeout(attachWatchdog);
      this._subagentViewers.delete(virtualId); view.dispose(); this.app._checkWelcome();
    };
  }

  _startReview({ target, delivery }) {
    if (!target || this._readOnly) return;
    this.ws.send({
      type: 'review-start',
      sessionId: this.sessionId,
      target,
      delivery: delivery || 'inline',
    });
  }

  _syncReviewAvailability() {
    const { backend } = this._getSessionIds();
    if (!backendFeatureCaps(backend).review) return;
    if (this._awayFromEnd()) return;   // an older part says nothing of the conversation: the button stays as it is
    const ready = this._messages.some((msg) => msg.role === 'assistant' && msg.status === 'complete');
    this._statusBar.setReviewEnabled(ready);
  }

  _startReadOnlyPolling() {
    if (!this._readOnly || !this.sessionId.startsWith('view-') || this._readOnlyPollTimer) return;
    // A detached review lands in a read-only view that grows while the review
    // runs — only a harness that CAN review produces one (caps, never an id).
    const { backend } = this._getSessionIds();
    if (!backendFeatureCaps(backend).review) return;
    let read = Date.now();
    const tick = async () => {
      if (this._disposed) return;
      // Hidden tab: 2s polling of a read-only view is pure waste — heartbeat
      // at 30s and catch up when visible again (sidebar poll pattern).
      if (document.hidden) { this._readOnlyPollTimer = setTimeout(tick, 30000); return; }
      // B-1309 step A (主开发 r16778 (2)): from the hub's word that the copy is another one to the redraw's answer, the end this window holds is the old list's: nothing is asked by it
      if (this._copyStands === null) { this._readOnlyPollTimer = setTimeout(tick, 2000); return; }
      // …(主开发 r16633 (C3)): a copy that stands still does not grow, and each ask reads its whole history on the hub: as seldom as the quiet ask
      if (this._copyStands === true && Date.now() - read < COPY_ASK_MS) { this._readOnlyPollTimer = setTimeout(tick, 2000); return; }
      if (readerKindOf(this._historyLastInfo) === 'not-looked' && this._reask?.code && asksByItself(this.winInfo, this.app)) { this._readOnlyPollTimer = setTimeout(tick, 2000); return; }   // row B-0577: that machine refused the window's own look: it rests until its person acts in it
      read = Date.now();
      try {
        if (this._picture) { this._readOnlyPollTimer = setTimeout(tick, 2000); return; }   // the end of the old cards is no place in the new list (src/lib/chat-picture.js)
        const nextOffset = this._windowEnd || 0, gen = this._windowGen;
        const page = await this._fetchMessagePage(nextOffset, 200, { withStatus: true, quietRefusal: true, end: true });   // row B-422c: a refused history throws — nothing applied
        const msgs = page.messages || [];
        if (this._windowGen === gen) {   // …else it was drawn anew meanwhile and its places are another list's: the reply is nobody's, the next tick asks by the new ones
          if (page.chatStatus) this.applyStatus(page.chatStatus);
          if (page.taskState) this._applyTaskState(page.taskState);
          if (msgs.length && page.at !== nextOffset) this._fillHole('poll-place');   // it begins elsewhere than this window ends: laid by nothing that stands here
          else if (msgs.length) {
            this._loadingHistory = true;
            for (const msg of msgs) this._onCreateMessage(msg);
            this._loadingHistory = false;
            this._windowEnd = Math.min(this._total || (page.at + msgs.length), page.at + msgs.length);
            if (this._pinned) this._scrollToBottom(); else this._syncScrollBtn();   // (drawn as history is: nobody else asks ↓)
          }
        }
      } catch {}
      if (this._disposed) return;
      this._readOnlyPollTimer = setTimeout(tick, 2000);
    };
    this._readOnlyPollTimer = setTimeout(tick, 2000);
  }

  _applyTaskState(taskState) {
    const tasks = taskState?.tasks || {};
    this._statusBar.setTasks(tasks);
    // Re-arm running-workflow chips after attach/refresh: any Workflow result
    // in the loaded tail gets probed once — /api/workflow drops non-running
    // ones on the first poll, so finished runs never chip.
    for (const m of this._messages.slice(-60)) {
      if (m.toolName !== 'Workflow') continue;
      const out = m.content?.[0]?.output || '';
      const runId = out.match(/Run ID:\s*(wf_[\w-]+)/)?.[1];
      if (runId && !this._cards) { const nm = workflowNameFromAck(m.content?.[0]?.input, out); this._statusBar.trackWorkflow(runId, nm ? shortWorkflowName(nm) : null, nm || null); }
    }

    // THE STEPS ARE STILL LOOKED FOR (主开发 r19447): the answer did not wait for them. What stands here stays, and they come by themselves, as `todos`
    if (taskState?.stepsDue === true) { this._statusBar.render(); return; }
    const todos = Array.isArray(taskState?.todos) ? taskState.todos : [];
    if (this._chatInput) {
      this._chatInput.updateTodos(todos);
    } else {
      this._todos = todos;
      this._updateTodoDisplay();
    }

    this._statusBar.render();
  }


  // readOnly-only _updateTodoDisplay (for readOnly mode which doesn't have ChatInput)
  _updateTodoDisplay() {
    if (!this._todoDisplay) return;
    if (!this._todos?.length || this._todosOffFact) { this._todoDisplay.classList.add('hidden'); return; }
    const inProgress = this._todos.find(t => t.status === 'in_progress');
    const completed = this._todos.filter(t => t.status === 'completed').length;
    const total = this._todos.length;
    if (!inProgress && completed === total) { this._todoDisplay.classList.add('hidden'); return; }
    const label = inProgress ? inProgress.activeForm || inProgress.content : t('{done}/{total} done', { done: completed, total });
    const icon = inProgress ? UI_ICONS.hourglass : UI_ICONS.check;
    this._todoDisplay.innerHTML = `<span class="chat-todo-current">${icon} ${escHtml(label)} <span class="chat-status-dim">(${completed}/${total})</span></span>`;
    this._todoDisplay.classList.remove('hidden');
  }

  applyStatus(status) {
    if (!status) return;
    this._statusBar.applyStatus(status);
    // The ATTACH/HTTP twin of the live 'slash-commands' meta op: the same two
    // facts (the current list + the terminal-bound subset), from the same
    // init frame, so a window that opens after a mid-session push agrees with
    // one that watched it happen (session-store chatStatus).
    if (status.initFrame?.memoryPaths) noteMemoryPaths(status.initFrame.memoryPaths);
    if (status.slashCommands && this._chatInput) {
      this._chatInput.setSlashCommands(status.slashCommands, { terminal: status.initFrame?.terminalSlashCommands || null });
    }
    this._applyInitHealth(status.initFrame);
  }

  /** THE ONE application point for the init frame's health facts (§2.6,
   *  round 4) — fed by a LIVE init record AND by chatStatus.initFrame on
   *  attach/HTTP, because the two must AGREE.
   *  Why it cannot live in the init card alone: an init that repeats the one
   *  before it makes no card, so on an attach the card usually sits hundreds of
   *  cards before the tail-50 the window loads, and a "{n} not working" strip
   *  that a live watcher saw was simply absent for a window opened later.
   *  ROUND 5 — A REPLAYED RECORD IS NOT NEWS. Round 4 wrote "the chip is not
   *  gated on the slab" and then fed it from the RENDER path, which is exactly
   *  a slab: every batch replay (page-up, teleport, jump-to-bottom rebuild,
   *  reconnect catch-up) re-runs it, so scrolling up past a previous spawn's
   *  init rewrote the present-tense readout — measured both directions, and in
   *  the one that matters a session with a dead MCP server went silent again.
   *  `replay` is the CALLER's statement about the record's provenance (not a
   *  window bound and not a global read), so the rule survives a new feeder:
   *  a replay may not speak, because for replayed records the authority is
   *  applyStatus — the server picks the newest init across the WHOLE record
   *  list, which no page-up can.
   *  ABSENT ≠ CLEAN: no frame ⇒ say nothing (initHealthIssues' own law); a
   *  frame reporting everything connected ⇒ [] ⇒ the chip clears. */
  _applyInitHealth(frame, { replay = false } = {}) {
    if (!frame || replay) return;
    this._statusBar.setInitHealth(initHealthIssues(frame));
  }

  /** THE VIEW'S OWN FOLLOW (a card, a piece of a reply, an end that is owed). NOT UNDER A MOVING HAND: the first frame of a pull or a notch stands at the end
   *  still and is pinned, and a reply asks for the end many times a second. Written there, the end takes the reader back, and it mutes the very scroll that
   *  would have said they left. So who pulled up is let go of first; else it waits until the hand is off the list and asks again by the pin of that moment.
   *  Who pressed for the end itself since their last move (a send, the ↓) waits for nothing */
  _scrollToBottom() {
    if (this._pinned && !((this._lastTailPressAt || 0) > Math.max(this._lastPositionAt || 0, this._gutterPressAt || 0))) {
      if (this._letsGo()) return;
      if (this._handOnList()) {
        if (!this._followOwed) this._followOwed = setTimeout(() => { this._followOwed = 0; if (this._pinned && !this._suspended && !this._disposed) this._scrollToBottom(); }, HAND_MS);
        return;
      }
    }
    this._forceScrollToBottom();
  }

  /** B-7b3d: did the person move the view just now (a wheel, a finger, a paging key, the scrollbar taken) or hold its scrollbar? A notch begins with a frame
   *  or two at the end still: what comes in just those frames must not take it back. By the act's own stamp, never by `_reaimT`: the scroll's end of a write of OURS clears
   *  that one while the hand still moves */
  _handOnList() { return !!this._pointerDownOnScrollbar || Date.now() - Math.max(this._lastPositionAt || 0, this._gutterPressAt || 0) < HAND_MS; }

  /** B-7b3d (chat-end.js): the end, written in THIS frame, before its paint; the chain behind it mutes our own scroll event and converges */
  _keepAtEnd() {
    this._traceExpect('endKept');
    this._messageList.scrollTop = this._messageList.scrollHeight;
    this._listMovedAt = performance.now(); // B-ef04: what stands under a still pointer moved
    this._scrollToBottom();
  }

  /** B-ef04: did the list move the row `key` under a STILL pointer just now? — a row other than the aimed one, the list moved BY
   *  ITSELF after the person last chose where to point (a move of the pointer, the end of their own scroll) and within ARM_MS of
   *  `now` (press-arm.js pressVerdict). Never moved, the aimed row itself, or chosen since ⇒ no. */
  _pressMovedUnder(key, now = performance.now()) {
    const moved = this._listMovedAt;
    if (moved == null || key === this._aimKey || (this._aimAt != null && this._aimAt > moved)) return false;
    return !pressVerdict({ since: moved, now }).ok;
  }

  /** the cure: the person's own scroll ended — it is a choice of where to point: the aim is the row now under the pointer's last
   *  known place (one hit test a scroll), stamped now */
  _reaim() {
    if (this._disposed) return;
    this._aimAt = performance.now();
    const x = this._aimX, y = this._aimY, at = x != null && y != null && typeof document.elementFromPoint === 'function' ? document.elementFromPoint(x, y) : null;
    this._aimKey = at && this._messageList?.contains?.(at) ? pressKeyOf(at.closest?.(MOVED_PRESS_ROWS)) : null;
  }

  // Drag-and-drop file/folder upload onto the chat → saved into the session's
  // working directory, with the path inserted into the input. (Editable views
  // only; the input button handles the mobile/click path.)
  _setupChatDrop(container) {
    const overlay = document.createElement('div');
    overlay.className = 'chat-drop-overlay hidden';
    const hintEl = document.createElement('div');
    hintEl.className = 'chat-drop-hint';
    overlay.appendChild(hintEl);
    // Reflect chat.uploadDir when set so the drop target is never a surprise.
    const refreshDropHint = () => {
      const dir = (this.app?.settings?.get('chat.uploadDir') || '').trim(), to = dir ? t('Drop to upload to {dir}', { dir }) : t('Drop to upload to the working directory');
      hintEl.textContent = this._reach ? `${to} · ${t('a picture goes into the message')}` : to;
    };
    refreshDropHint();
    this._refreshDropHint = refreshDropHint;
    container.appendChild(overlay);
    this._dropOverlay = overlay;
    const isFileDrag = (e) => Array.from(e.dataTransfer?.types || []).includes('Files');
    // Robust across browsers (incl. Safari, and OS/Finder file drags that never
    // fire dragend): `dragover` fires continuously while the cursor hovers, so
    // each one shows the overlay and pushes back a short hide timer. When
    // dragover STOPS firing — cursor left, drag cancelled, or it ended — the
    // timer hides it. This avoids `dragleave`/`relatedTarget` (unreliable in
    // Safari) and the dragenter/leave depth counter (unbalanced in Chrome,
    // which left the overlay stuck).
    this._dropHideTimer = null;
    const hide = () => { if (this._dropHideTimer) { clearTimeout(this._dropHideTimer); this._dropHideTimer = null; } overlay.classList.add('hidden'); };
    container.addEventListener('dragenter', (e) => { if (isFileDrag(e)) e.preventDefault(); });
    container.addEventListener('dragover', (e) => {
      if (!isFileDrag(e)) return;
      e.preventDefault();
      this._refreshDropHint?.();
      overlay.classList.remove('hidden');
      if (this._dropHideTimer) clearTimeout(this._dropHideTimer);
      this._dropHideTimer = setTimeout(hide, 150);
    });
    container.addEventListener('drop', async (e) => {
      hide();
      if (!isFileDrag(e)) return;
      if (e.target && typeof e.target.closest === 'function' && e.target.closest('.ut-secret, .vault-file-drop')) { e.preventDefault(); return; }   // lane lg-vault-file: a drop on a vault card is the VAULT's — never an upload into the agent's folder, and (r5813) never the browser's own open of the file in the tab
      e.preventDefault();
      const files = await this._collectDroppedFiles(e.dataTransfer);
      if (!files.length || !this._chatInput) return;
      const pics = this._reach ? files.filter((f) => /^image\/(png|jpeg|gif|webp)$/.test(f.type) && !f._relPath?.includes('/')) : [], rest = files.filter((f) => !pics.includes(f));   // row B-5418: in its team's window, where the talk stands, a picture that is dropped is a picture of the message, as a pasted one, and the sheet says so; anywhere else each file goes into the folder, as the sheet says
      if (pics.length) this._chatInput._addImageAttachment(pics); if (rest.length) this._chatInput.uploadFiles(rest);
    });
  }

  // Collect dropped files, recursing into directories (DataTransferItem entries
  // must be read synchronously before the first await), tagging each File with
  // its relative path so folder trees are recreated under the cwd.
  async _collectDroppedFiles(dt) {
    return collectDroppedFiles(dt); // shared with the file explorer (utils.js)
  }

  // RECONNECT HYGIENE (perf lane ⑤b, inc-mtndq0vb's third layer): after a
  // socket drop every view used to re-attach in the same tick — 19 windows in
  // one second, most of them hidden. A view the user can SEE re-attaches at
  // once; a SUSPENDED one (the reason set: desktop / mobile / tab / minimized —
  // the same derivation, never a fourth flag) takes a slot in the App's queue
  // (src/lib/reconnect-queue.js, delays from the PURE reconnectSlot). The
  // ladder below stamps `reattachAt` when the queued attach is SENT, so queue
  // time is never read as server silence (2.234.1).
  /** The slab this view's next attach asks for (perf r1): the PURE verdict
   *  over the DERIVED suspended flag and the socket's attaches in flight. */
  _attachSlabHint() {
    return attachSlab({ suspended: !!this._suspended, inFlight: this.ws?.attachesInFlight?.() ?? 0 });
  }

  _reconnectAttach() {
    const q = this.app?._reconnectQueue;
    // B-a26e (r4686): a HELD window's retry rides the same pass as a hidden one (its slot jittered and capped by the queue) — never
    // a slot of its own, which the pass would cancel
    if (q && this._attachHold && !this._readOnly && !this._disposed) {
      if (this._chatInput) this._chatInput.setDisconnected(true, 'attaching');   // the hold's reason: a press of Send says the hold's words
      q.enqueue(this);
      return;
    }
    if (q && this._offShow && !this._readOnly && !this._disposed) {
      // 主开发 r11684 M3: 'reattach' — the socket is UP (its attach comes later): a send waiting for the hub's word does not count its bound
      if (this._chatInput) this._chatInput.setDisconnected(true, this._attachHold ? 'attaching' : 'reattach'); // as _reattach(true) would — nothing is sent from a window not yet re-registered (B-a26e: a held window keeps the hold's reason)
      q.enqueue(this);
      return;
    }
    this._reattach(true);
  }

  /** The queue's (or an un-hide's) deferred attach. A socket that dropped
   *  again meanwhile has already reset the queue; this is the belt. */
  _runQueuedReattach(why) {
    if (this._disposed || this._disconnected) return false;
    if (this.ws?.ws && this.ws.ws.readyState !== 1) return false;   // r4708 (its delta read): a socket CLOSING (its onclose not run yet) — a send now is queued and flushed on the next socket beside the reconnect pass's own ask (two attaches); that pass asks
    try { this._trace('reconnect:attach', { why }); } catch { }
    this._reattach(true);
    return true;   // it asked (the queue counts a held retry only then)
  }

  // Re-attach to session after reconnect: re-register with server + sync missed messages
  _reattach(keepDisabled = false, { press = false } = {}) {
    // Read-only windows (view-history, terminated, rescued) have nothing to
    // re-attach — a bare attach of a view-/dead id just errors (2.219.0 audit)
    if (this._cardsAsked) this._askCards({ anew: true });   // row B-512b: what the old socket was owed
    if (this._readOnly) { this._copyHere?.(); return; }
    if (this._attachHold) { try { this.app?._reconnectQueue?.cancel(this); } catch { } this._attachHold.again?.();   /* row B-6cfa: this ask is the one */ this._attachHold.cycleAt = Date.now(); this._attachHoldWords(); }   // r5118: the NEW ask — an acknowledgement before it is the dropped socket's, never this ask's · B-a26e: a new cycle (a reconnect) asks now; the hold's line — and its 15-minute clock, which runs from the hold's start (r4708: a flapping hub never re-arms it) — stays until an attach lands
    // Keep input disabled until server confirms re-attach — prevents
    // sending messages before the WS is registered in session.clients
    // 主开发 r11684 M3: 'reattach' = the socket UP, this attach in flight: a send waiting for the hub's word does not count its bound now —
    // this attach's own end ends that wait (its reply's judgement or dropDoubt, its refusal in _onSessionError, its 30 s safety below)
    if (keepDisabled && this._chatInput) this._chatInput.setDisconnected(true, this._attachHold ? 'attaching' : 'reattach');   // B-a26e: a new cycle while held keeps the hold's reason

    // Snapshot the epoch BEFORE re-attaching: the permanent handler stores the
    // fresh epoch as soon as 'attached' arrives, so comparing against
    // this._normEpoch inside the temp handler would always match.
    const epochBefore = this._normEpoch;

    // Re-attach so server adds this WS to session.clients again — RESUMING BY
    // SEQ (perf lane chunk D) once this server has shown it stamps its ops
    // (`opSeq` seen on an attach payload): the frames after the last one this
    // view applied come back verbatim instead of a slab + a catch-up fetch.
    // Never asked of a server that never advertised it (an old server).
    const attachId = ++attachIdSeq;   // r4686: THIS attach's id (the page's one rising count), echoed by the hub on its ack and its answer
    this._liveAttachId = attachId;
    this._walkAsked = false;   // E4 line 6: a new load asks its first turn's walk again
    const attachFrame = { type: 'attach', sessionId: this.sessionId, attachId, ...(this._offShow ? { shown: false } : {}), ...askedAgain(this, press) };   // STAGE B: a view held off-screen says so (the hub reads it only beside the page's caps word)
    if (pageSeen(this._suspended, typeof document !== 'undefined' ? document.visibilityState : null)) attachFrame.seen = true;   // E4 line 6 (主开发 r9600, law a): `seen` only when a person can see it now — the hub never infers it   // STAGE B: a view held off-screen says so (the hub reads it only beside the page's caps word)
    if (this._suspended) this._historyShowAsked = false;   // STAGE B: a hidden ask supersedes a shown one (its late answer is dropped by its id) — the next show asks again
    this._saidShown = !this._offShow; this._hubShownWord = false;   // C2: this attach's own word is the hub's first value — r8512 (b): the hub's word FORGOTTEN at every (re)attach, its answer says it again (a hub rolled back to an older build is never sent a frame it does not know)
    // …unless an op this view was handed FAILED to apply (perf r1): the
    // watermark then no longer means "everything up to here is on screen", so
    // the resume asks for no seq — the server answers the full rung and the
    // handler below rebuilds from its slab (the heal), never a replay from a
    // position the view does not actually hold.
    if (!this._seqPoisoned && this._serverOpSeq != null && typeof this._lastSeq === 'number' && this._seqEpoch) {
      attachFrame.sinceSeq = this._lastSeq;
      attachFrame.sinceEpoch = this._seqEpoch;
      this._nameDoubt(attachFrame, attachId);   // 主开发 r11504: a resume names the sends in doubt
    }
    if (attachFrame.sinceSeq == null && this._chatInput?.holdsSends?.()) this._nameDoubt(attachFrame, attachId);   // B-574d: a held send too
    const standing = this._waits?.ids() || []; if (standing.length) attachFrame.standing = standing.slice(-64);   // …and what still waits on this page, whoever sent it: the hub says which of it went
    // THE SLAB IT ASKS FOR (perf r1): a view nobody is looking at (suspended —
    // the queued reconnect of a hidden window) or one behind another attach in
    // flight (a burst) takes the floor (tail(50)); a displayed one the text window.
    attachFrame.slab = this._attachSlabHint();
    this.ws.send(attachFrame);
    // NO-REPLY fallback (REWRITTEN 2.234.1, userL's mass false-death
    // incident): the old one-shot 20s timer declared "session no longer
    // exists (likely a restart)" on ANY slow reply — but a degraded server
    // (event-loop spikes, remote transcript pulls, MB-scale attach bursts on
    // reload) can lawfully take longer while every session is alive, and the
    // flip turned "slow" into what looked like mass session death across ~8
    // windows. Now: a WAIT ladder — no second send on this socket (r4686: a
    // live socket loses no frame; a lost ask is a reconnect, whose pass asks
    // again); a fresh 'attach-ack' (the 2.234.1 one lands synchronously, the
    // hub re-acks every 10 s while it works) keeps the rungs from counting,
    // up to 15 minutes. With ~2 minutes un-acked (or the 15 spent) the window HOLDS (B-a26e: one bar, the composer held, and NO second send of
    // this attach — r4686 — `_holdAttach`): timeout ≠ dead, so a timeout never turns it read-only; only the server's explicit
    // words do (the not-found error path, exited, the sign-in wall).
    const reattachAt = Date.now();
    this._reattachGen = (this._reattachGen || 0) + 1;
    const gen = this._reattachGen;
    let waits = 0;
    const checkOrRetry = () => {
      if (gen !== this._reattachGen) { this.ws.offGlobal(handler); return; } // superseded by a newer reconnect cycle (which armed its own handler)
      if (this._readOnly || this._disconnected || this._disposed) { this.ws.offGlobal(handler); return; } // resolved / offline (next reconnect restarts the ladder) / closed (r4857: its ladder stops)
      if ((this._lastAttachedAt || 0) >= reattachAt) { this.ws.offGlobal(handler); return; } // attached — done (r4708: unhooked here too — an answer of another road may have landed first)
      const acked = (this._lastAttachAckAt || 0) >= reattachAt;
      // A FRESH ack (the server re-acks every 10s while this session waits
      // in / runs its history rebuild, 2.369.16) is proof of life — keep
      // waiting instead of counting toward the flip, up to 15 minutes.
      const freshAck = acked && Date.now() - this._lastAttachAckAt < 30000 && Date.now() - reattachAt < 15 * 60000;
      if (!freshAck) waits++;
      if (waits < 5) {
        // r4686: NO SECOND SEND on this socket — a live socket loses no frame (a send while it is down is queued and flushed),
        // so a re-send is a duplicate the slow hub must work through; a lost ask is a reconnect, and the reconnect asks again
        setTimeout(checkOrRetry, 25000);
        return;
      }
      // B-a26e (主开发 r3447 / r3506): A LIVING CONVERSATION's WINDOW NEVER ASKS FOR A PRESS BECAUSE THE HUB WAS SLOW. The fast
      // rungs are spent: the view HOLDS — one bar, the composer held (its typed text kept), and it waits for THIS attach's own
      // answer (r4686: no second send; a retry only after a reconnect, in the reconnect queue's pass); this cycle's handler stays armed. Only the server's explicit words end it (the attach error,
      // exited, the sign-in wall: each reaches _setReadOnly or the view's replacement, and both clear the hold first); the
      // view-only rescue is never a timeout's (it stays the explicit not-found's road).
      this._hideTyping();
      this._holdAttach?.(attachFrame, gen, () => this.ws.offGlobal(handler), reattachAt);   // the hold owns the handler's off-switch (adversarial read: it outlived a closed window)
    };
    setTimeout(checkOrRetry, 20000);

    // Wait for attached response before re-enabling input
    const handler = (msg) => {
      if (msg.type !== 'attached' || msg.sessionId !== this.sessionId) return;
      if (msg.attachId != null && msg.attachId < attachId) return;   // r4686: an OLDER attach's answer (a late one) — never applied over this newer cycle
      this.ws.offGlobal(handler);
      if (gen !== this._reattachGen) return; // a newer reconnect cycle owns the view now
      if (this._disposed) return;   // B-a26e: a closed view's handler applies nothing (the hold unhooks it; this is the belt)
      this._reloadWord?.();   // «Open again» waited for this answer (chat-view-seek.js _atReopen)
      try { this.app?._reconnectQueue?.landed?.(this); } catch { }   // r4686: its retry landed — it no longer counts toward the queue's cap
      this._clearAttachHold?.();   // B-a26e: the attach landed — the hold's line goes the moment it does
      // WHEN THIS PAYLOAD ARRIVED (2026-09-09 r2). Everything in it is a
      // snapshot of the server at THIS instant, and the epoch branch below
      // hands that snapshot to a timer — so the instant has to travel WITH it,
      // or a 300ms-old guess wins over an answer that landed at 10ms. Stamped
      // once (the ws parses each frame once and dispatches the SAME object to
      // every view, so this is a property of the frame, not of this view).
      if (typeof msg.__rxTick !== 'number') msg.__rxTick = performance.now();
      if (this._chatInput) this._chatInput.setDisconnected(false);
      // Server normalizer was REBUILT (server restart): message IDs are a
      // plain per-normalizer counter, so the new numbering collides with what
      // we've already rendered — incremental catch-up would silently DROP new
      // messages (false dedup in _renderedMsgIds) and corrupt indices. The
      // only safe move is a full view reload from the attach payload.
      // UNKNOWN prior epoch (createSession-born window that never saw an
      // 'attached') counts as changed — incremental catch-up against a
      // possibly-rebuilt normalizer silently drops messages (2.219.0 audit)
      const epochChanged = msg.normEpoch && msg.normEpoch !== epochBefore;
      if (msg.normEpoch) this._normEpoch = msg.normEpoch;
      // THE ANSWER A SLEEPING PAGE'S CYCLE WAITS FOR (src/lib/connection-notice.js ④): it asked to resume by seq and the hub could not.
      // A view that asked for no seq (born by create, or poisoned) has no position to have fallen behind. A rebuild's sweep is about to
      // take whatever is painted, so a row owed there comes after it (_fullViewReset).
      const missedFrames = attachFrame.sinceSeq !== undefined && !(msg.slab === 'held' && Array.isArray(msg.replay));
      if (missedFrames && (epochChanged || this._resetPending)) this._connNoticeOwed = true;
      else this._connNotice?.answered(missedFrames);
      // 主开发 r11400 (G4 points 5 and 6): only an answer AS A RESUME (the held rung below, its replay applied there) judges the sends
      // the connection lost; any other answer (a hub restart's new epoch, a reset, a rebuild, a lagged or poisoned view) leaves them
      // waiting as before
      // B-574d «big message» (主开发 r15279 (3)): …but a send the hub that is gone said it HELD (its file still landing) is no «as before»: it
      // was on that hub's hands alone, so it is judged here, before the doubt goes
      if (epochChanged || this._resetPending || msg.slab !== 'held' || !Array.isArray(msg.replay)) this._giveHeldBack?.(msg);
      if (!(!epochChanged && !this._resetPending && msg.slab === 'held' && Array.isArray(msg.replay))) this._chatInput?.dropDoubt?.();
      if (epochChanged || this._resetPending) {
        // STAGGERED (2.338.0): after a server restart EVERY chat window used
        // to wipe + re-render its 50-message tail in the same tick — N
        // synchronous marked+DOMPurify passes back-to-back froze the page.
        // A 0-500ms jitter splits them into separate tasks; the DOM wipe
        // happens inside _fullViewReset so nothing is torn meanwhile.
        // …and by the time this runs the payload is up to half a second OLD —
        // live state applied from it must be judged against `msg.__rxTick`
        // (stamped above), never against "whatever ran last".
        // THE OPS OF THAT HALF SECOND ARE HELD (B-63f1 ②, S1 verify r2 — measured
        // 9 of 12 restarts on a page not reloaded): every op the server emitted
        // between this frame and the deferred rebuild used to run into the list
        // the slab was about to REPLACE — and advance the watermark, so no resume
        // by seq ever replayed them; they came back only at the next epoch or a
        // reload. `_armViewReset` holds this snapshot; `_onOp` queues while it is
        // pending; the rebuild drains the queue AFTER the slab it post-dates. A
        // second `attached` inside the window (a `lagged`, a reconnect) is a
        // NEWER snapshot of the same rebuild and supersedes the held one.
        this._armViewReset(msg);
        return;
      }
      // THE HELD RUNG (perf lane chunk D): the server's ring still held every
      // frame after ours — it sent THOSE (verbatim) and no slab. Nothing is
      // rebuilt, compared or fetched; the live facts apply and the frames run
      // through _onOp exactly as they would have live. SYNCHRONOUS, so the live
      // frames queued behind this one land after the replay, in order.
      if (msg.slab === 'held' && Array.isArray(msg.replay)) {
        this._applyHeldResume(msg); this._pictureBack?.();
        return;
      }
      // A POISONED view (an op it was handed failed to apply — perf r1) asked
      // for no seq, and a catch-up from `_windowEnd` cannot heal it either: the
      // live creates after the lost one moved `_windowEnd` past it. The slab
      // this payload carries is the truth, so the view is rebuilt from it —
      // the epoch path's reset, once — and the flag clears there.
      // STAGE B, THE LAW (主开发 r7927 (4)): an answer that says the hub KEPT THE HISTORY BACK (`not_shown`: the ring slab is all it holds)
      // is the truth as well — the catch-up below would fetch the messages past the window from the history road, which reads the
      // conversation's whole transcript while it is not loaded, for a window nobody sees. Rebuilt from the slab, nothing fetched — BY THE
      // STAGGER the epoch road uses (r8028: at a reconnect every hidden window would otherwise re-render in one tick)
      // r8044: …and a rung the hub answered «rebuild_in_flight» (the settle's spent rounds: no epoch, a history still in the making — its
      // ids another space's), and ANY rung with a cause standing for a window NOT ON SCREEN (a catch-up reads the transcript): a reset too
      if (Array.isArray(msg.messages) && !this._seqPoisoned && (msg.historyNotLoaded === 'not_shown' || msg.historyNotLoaded === 'rebuild_in_flight' || (msg.historyNotLoaded && this._suspended))) {
        try { this._trace('reattach:ring', { n: msg.messages.length, total: msg.totalCount, cause: msg.historyNotLoaded }); } catch { }
        this._armViewReset(msg);
        return;
      }
      // …and a cut this view missed (B-437e): the catch-up below fetches what came after, and strikes none of the cards that stand here. The slab shows it on a card of both, or the hub
      // says its number (`cutSeq`; a compaction that left messages behind counts as one): a window far above the slab, or a page of the older part, shares no card with it (a rewind goes above the floor too)
      const missedCut = Array.isArray(msg.messages) && ((msg.cutSeq > this._lastSeq && msg.normEpoch === this._seqEpoch) || msg.messages.some((m) => m && m.rewound && this._messages.some((x) => x && x.id === m.id && !x.rewound)) || this._clearedSince?.(msg) === true);   // (…nor a clear, row B-8656: what stands here is another conversation's)
      if ((this._seqPoisoned || missedCut) && Array.isArray(msg.messages)) {
        try { this._trace('reattach:heal', { n: msg.messages.length, total: msg.totalCount }); } catch { }
        if (!this._holdPicture?.(msg)) this._fullViewReset(msg);
        return;
      }
      // The attach payload's AUTHORITATIVE snapshot (§2.6 round 5). Every
      // other attach path applies it — loadHistory's rebuild, its
      // identical-skip branch, the read-only poll — and this one, the
      // same-epoch reconnect, silently dropped it, so the only way a
      // respawn's init reached the status bar here was the catch-up batch
      // REPLAYING the record. A replay is not an authority (a page-up would
      // then be one too), so the authority has to be applied where it
      // arrives: chatStatus is computed from the whole record list at attach
      // time, i.e. it already covers everything the catch-up is about to
      // render.
      if (msg.chatStatus) this.applyStatus(msg.chatStatus);
      // …AND THE REST OF THAT SNAPSHOT (2026-09-09, the ghost-row incident).
      // The paragraph above was written for chatStatus and stopped there, so
      // this — the ONLY attach path that does not rebuild — silently dropped
      // every other live fact the payload carries: the input QUEUE (a strip
      // whose rows the server no longer knows about survived every reconnect,
      // and clicking them answered "it already ran" in red), plus
      // queueSupported/queueVerbs, turnState, inProgressTools, autoResume,
      // outputStyle, responseStyleLive, spawnOrigin. `_applyLiveMeta` is
      // carries-the-key guarded throughout, so applying it here can only
      // REPLACE a fact the server just stated — never clear one it omitted.
      // The catch-up below fetches MESSAGES; session state is not a message
      // and nothing else re-states it.
      this._applyLiveMeta(msg);
      // Sync streaming label from server
      if (msg.isStreaming) this._onServerStreamLabel(msg.streamingLabel || t('thinking...'), msg.streamingKind || null, msg.streamingSays);
      else this._hideTyping();
      this._floorSet(msg.historyFloor);
      this._reattachCatchUp({ total: msg.totalCount });
    };
    this.ws.onGlobal(handler);
    this._cycleOff = () => this.ws.offGlobal(handler);   // 主开发 r4857: a closed view's live cycle is unhooked by dispose at once (never at its ladder's end, ~2 minutes later)
    // Safety: re-enable INPUT after 30s even if attached never arrives. The
    // handler itself must stay armed for the whole retry-ladder window — an
    // 'attached' landing between 30s and the ~2min deadline used to be
    // half-processed (the ladder saw _lastAttachedAt and stood down, but the
    // catch-up / epoch full-reset never ran → silently stale view; B-b87b).
    // The ladder's terminal paths remove the handler instead.
    setTimeout(() => {
      // 主开发 r11684 M3: THE RE-ATTACH's OWN BOUND — this cycle unanswered at its safety with the socket up: a send that waited for the
      // hub's word takes today's road now (before Send is given back below), so no wait outlives its attach
      if (gen === this._reattachGen && !this._disconnected && !this._disposed && (this._lastAttachedAt || 0) < reattachAt) this._chatInput?.endWordWait?.();
      if (this._chatInput && !this._attachHold) this._chatInput.setDisconnected(false);   // B-a26e: never under the hold's bar (a new cycle while held)
    }, 30000);
  }

  /** Apply a `slab:'held'` attach (perf lane chunk D): the live facts, then the
   *  ring's frames through _onOp — a replayed create dedups via
   *  `_renderedMsgIds` and passes `_noteRecordKind`/fold like a live one, an
   *  edit is an idempotent assign, an edit for a message outside the rendered
   *  window no-ops (its final state comes with the page that brings it in).
   *  A frame this view already applied (seq ≤ its last, same epoch) is skipped. */
  _applyHeldResume(msg) {
    if (msg.chatStatus) this.applyStatus(msg.chatStatus);
    this._applyLiveMeta(msg);
    this._floorSet(msg.historyFloor);   // before the replay, whose older words of it raise nothing
    const have = this._seqEpoch === msg.normEpoch && typeof this._lastSeq === 'number' ? this._lastSeq : null;
    let applied = 0, skipped = 0, failed = 0;
    for (const op of msg.replay) {
      if (!op || op.type !== 'msg' || op.sessionId !== this.sessionId) { skipped++; continue; }
      if (op.op === 'create' && op.message && op.message.webuiMsgId) this._chatInput?.sentLanded?.(op.message.webuiMsgId);   // 主开发 r11400: a replayed send lands as a live one does
      if (have != null && typeof op.seq === 'number' && op.seq <= have) { skipped++; continue; }
      // a failing op poisons the watermark inside _onOp (never advanced past
      // it); the rest still apply — later cards are real — and the NEXT attach
      // asks for no seq, so the full rung rebuilds the lost one (perf r1)
      try { this._onOp(op); applied++; } catch (e) { failed++; console.error('[chat] held replay op failed', e); }
    }
    if (typeof msg.opSeq === 'number' && !this._seqPoisoned) {
      if (!(typeof this._lastSeq === 'number' && this._seqEpoch === msg.normEpoch && this._lastSeq > msg.opSeq)) this._lastSeq = msg.opSeq;
      if (msg.normEpoch) this._seqEpoch = msg.normEpoch;
    }
    try { this._trace('reattach:held', { applied, skipped, failed, opSeq: msg.opSeq, poisoned: this._seqPoisoned ? 1 : 0 }); } catch { }
    this._judgeLostSends(msg);   // 主开发 r11400: the replay is applied — what it did not land, and no queue row holds, was not taken
    if (msg.isStreaming) this._onServerStreamLabel(msg.streamingLabel || t('thinking...'), msg.streamingKind || null, msg.streamingSays);
    else this._hideTyping();
  }

  /** 主开发 r11504: A RESUME NAMES THE SENDS IN DOUBT (`awaiting`) — the hub answers which of them it took and how far back it knows (its
   *  reach); kept by this attach's id, so only its own answer judges them */
  _nameDoubt(attachFrame, attachId) {
    const awaiting = this._chatInput?.doubtIds?.() || [];
    if (awaiting.length) attachFrame.awaiting = awaiting;
    this._awaitingNamed = awaiting.length ? { attachId, ids: new Set(awaiting) } : null;
  }

  /** 主开发 r11400 (G4 points 5 and 6): THE SENDS THE CONNECTION LOST, at a resume whose replay is applied — a kept send the replay
   *  did not land, that stands in no row of the attach's own queue and that this socket did not send at its reopen, and (主开发 r11504)
   *  that THIS attach named and the hub answered for as NOT TAKEN within its reach, was not taken: given back ONCE through the refusal's
   *  road (its pictures to the tray — or waiting for an open edit — said in its words). An answer with no `taken` judges nothing */
  _judgeLostSends(msg) {
    const ci = this._chatInput;
    const named = this._awaitingNamed && msg && this._awaitingNamed.attachId === msg.attachId ? this._awaitingNamed.ids : null;   // 主开发 r11504: only what THIS attach named
    this._awaitingNamed = null;
    if (!ci || typeof ci.judgeLostSends !== 'function') return;
    const queued = new Set((Array.isArray(msg.queue) ? msg.queue : []).map((r) => (r && r.msgId ? String(r.msgId) : null)).filter(Boolean));
    for (const id of ci.judgeLostSends({ queued, reopened: this.ws?.reopenedIds?.() || new Set(), named, taken: msg.taken, reachMs: msg.takenReachMs }).reverse()) this._giveRefusedBack({ msgId: id, code: 'not-taken' });   // 主开发 r11715: NEWEST FIRST — each lands in front of the box, so several stand in the order they were sent and what was typed since stands last
    if (named) ci.sendsStillHeld?.(msg.taken, msg.waiting);   // B-574d «big message»: taken is not gone — which of them the hub holds still
  }

  /** B-574d «big message» (主开发 r15279 (3)): THE SENDS A HUB HELD WHEN IT ENDED COME BACK — never a silent loss. Asked at every answer
   *  that is no resume, with what THIS answer knows of them (the ids it took, by this attach's own naming; its slab; its queue), and at a
   *  refused attach (`refused`: nobody holds them any more); newest first, as at a resume. An answer to another attach judges nothing */
  _giveHeldBack(msg, refused = false) {
    const ci = this._chatInput;
    if (!ci || typeof ci.heldSendsLost !== 'function' || !msg) return;
    if (!refused && !(this._awaitingNamed && this._awaitingNamed.attachId === msg.attachId)) return;
    const ids = (list, of) => new Set((Array.isArray(list) ? list : []).map((x) => (x && of(x) ? String(of(x)) : null)).filter(Boolean));
    const lost = refused ? ci.heldSendsLost() : ci.heldSendsLost({ took: ids(msg.taken, (x) => x), drawn: ids(msg.messages, (m) => m.webuiMsgId), queued: ids(msg.queue, (r) => r.msgId) });
    for (const id of lost.reverse()) if (ci.standsGivenBack?.(id)) { this._waits?.back(id); ci.sayMaybeUnsent('restored'); } else this._giveRefusedBack({ msgId: id, code: 'connection-lost' });
    if (!refused) ci.sendsStillHeld?.(msg.taken, msg.waiting);
  }

  /** The server cut this socket for this session (`lagged`, perf lane chunk D):
   *  say so in telemetry and re-attach resuming by seq. A view that is offline
   *  or read-only has nothing to resume (the reconnect path re-attaches). */
  _onLagged(msg) {
    try { this._trace('lagged', { lagSeq: msg.seq, normEpoch: msg.normEpoch, have: this._lastSeq }); } catch { } // (never a `seq` key: it would overwrite the ring entry's own)
    try { track('event', 'chat-lagged', `seq=${msg.seq} have=${this._lastSeq} sid=${String(this.sessionId).slice(0, 24)}`); } catch { }   // 主开发 r13581 small 2: the page's OWN event call
    if (this._readOnly || this._disconnected || this._disposed) return;
    this._reattach(false);
  }

  // Same-epoch reconnect: fetch just the messages we missed while offline — returns the catch-up's own promise (a failure
  // becomes the history status below; it rejects only if that status itself throws), so a caller can await the work
  _reattachCatchUp({ press = false, total = null } = {}) {   // `total`: the hub's own count, by the attach
    const missedStart = this._windowEnd, from = Math.max(this._windowStart || 0, missedStart - 1, this._floorAt());   // (a window that ends where the list begins has no card in it to lay the answer over)
    // B-437e: a hole from before, and the window's end has moved since (a card came live, the reader paged down past it): an ask from the end would fit
    // below what came later and pass over the hole. Only a window drawn anew fills it
    const hole = this._missed;
    if (hole && hole.at !== missedStart) { hole.out = false; this._catchUp = null; if (press || this._pinned) this._fillHole('missed-late'); return Promise.resolve(); }
    if (this._endsBelowFloor()) return this._missedBelowFloor(hole, press, total);   // what was missed begins with cards the list let go of (src/lib/chat-floor.js)
    const knownTotal = hole ? hole.known : this._total; // B-4735: what lay past the window but under this was trimmed, never missed (the full extent has it)
    // what came meanwhile is not drawn yet, and the page says so (_holed) until it is. Asked for from the last card that stands here: the answer
    // begins with that very card, or they do not fit below it. A window that ends in an older part holds no end to miss anything from
    const ask = this._catchUp = { at: missedStart, known: knownTotal, out: true }; this._shownTo = null;
    if (hole || (!this._teleported && missedStart >= knownTotal)) this._missed = ask;
    // same stagger rationale as the epoch reset above — N windows × 200
    // messages rendered in one tick is the non-restart reconnect freeze
    return this._fetchMessages(from, 200, { ...(press ? { byItself: false } : null), rest: Math.random() * 400 }).then(({ messages: msgs, at }) => {   // `at`: where the answer begins, by its own word
      if (this._disposed || (this._catchUp && this._catchUp !== ask)) return;   // a later ask answers for the page
      if (this._catchUp && !this._teleported) {   // (none: the window was drawn anew meanwhile, from the hub's list)
        const n = this._windowEnd - from, own = n > 0 ? this._messages.slice(this._messages.length - n) : [];
        // THEY FIT where the hub's list, from that card on, is what stands here and then what is missing. Not so: a card came live since (they belong above
        // it), a message waits at the end (they went above it), a card moved, the end was let go of. Then nothing is drawn, and the page keeps the mark
        const fits = this._windowEnd >= missedStart && at === from && msgs.length >= missedStart - from && own.every((m, i) => !msgs[i] || msgs[i].id === m.id);
        // …and a cut among them: this fetch strikes none of the cards that stand here, so the window is drawn anew at once, whoever reads it
        const struck = msgs.some((m, i) => m && m.noticeKind === 'rewound' && at + i >= knownTotal);
        if (!fits || struck) {
          ask.out = false; this._missed = ask;
          if (struck || press || this._pinned) { this._fillHole(struck ? 'missed-cut' : 'missed-late'); return; }
          this._syncScrollBtn();   // a one-screen view has nothing to scroll: ↓ is its way on
        } else {
          this._loadingHistory = true;
          for (const msg of msgs.slice(own.length)) this._onCreateMessage(msg);
          this._loadingHistory = false;
          // Keep the window accounting in sync: _fetchMessages silently updated
          // _total from the server, but _windowEnd previously stayed stale — the
          // rendered window then held more messages than [start,end) claimed, so
          // the minimap thumb, position indicator, and every index-based jump
          // (search + minimap) were off by the missed count after a reconnect.
          this._windowEnd = Math.max(this._windowEnd, from + msgs.length);
          // Server totals can move across a restart (e.g. dedup changes) — clamp so
          // the window accounting never overshoots (_windowEnd > _total broke the
          // at-bottom checks and the pos indicator).
          if (this._total && this._windowEnd > this._total) this._windowEnd = this._total;
          this._total = Math.max(this._total, this._windowEnd);
          this._noHole();
          this._atEndAgain?.();
          if (this._pinned && this._windowEnd < this._total) { this._fillHole('missed-late'); return; }   // more than one page holds: the reader follows the end
        }
      }
      this._chatMinimap.setViewport(this._windowStart, this._windowEnd, this._total);
      this._updatePosIndicator();
      // Missed user turns also belong on the minimap
      const next = Math.max(missedStart, at), came = msgs.slice(next - at);
      for (let i = 0; i < came.length; i++) {
        const m = came[i];
        if (m.role === 'user' && !m.imageAttachment && !this._chatMinimap.holdsTurn?.(m.ts)) this._chatMinimap.addTurn({ turnIndex: m.turnIndex, startIdx: next + i, ts: m.ts, role: 'user', ...turnPreviewOf(m) }, this._total); // lane minimap-person-rows: the live append's facts (preview + the person-row verdict) — it listed «(empty)», as the person's
        // B-4735: a huge session's (full-extent) minimap takes the missed turns too — addTurn is a no-op there, and the live
        // append's own appendFullTurn never runs for them (the catch-up renders under _loadingHistory); only past knownTotal
        // (a trimmed window's tail is re-fetched too — its turns are on the map already), once by instant
        if (this._gapMinimapActive && next + i >= knownTotal && m.role === 'user' && !m.imageAttachment) this._chatMinimap.appendFullTurn({ turnIndex: m.turnIndex, ts: m.ts, role: 'user', ...turnPreviewOf(m) }, { once: true });
        if (this._gapMinimapActive) this._chatMinimap.knowTurn?.(m, next + i);   // 主开发 r15242 (b): as the live append's (a card with no row of its own: nothing)
      }
      if (this._search?.hasHighlight) this._search.applyHighlightLayer();
      if (this._pinned) this._scrollToBottom(); else this._syncScrollBtn();   // (drawn as history is: nobody else asks ↓)
    }).catch((e) => {
      // Was a bare swallow: the catch-up is exactly the fetch that fills in
      // what happened while the socket was down, so eating its failure leaves
      // a view that looks complete but silently isn't.
      if (this._disposed || this._catchUp !== ask) return;   // drawn anew since, or a later ask is out
      ask.out = false;
      if (e?.code === HISTORY_FLOOR) return this._endsBelowFloor() ? this._missedBelowFloor(this._missed, press, total) : this._fillHole('missed-floor');   // the list let go of what was missed while the ask was out: the same ask is refused for good, so no Retry of it
      this._showHistoryStatus(t('Couldn\'t load messages received while offline'), {
        kind: 'error', about: 'missed', retry: () => this._reattachCatchUp({ press: true }),
      });
    });
  }

  // Server-restart reload: rebuild the whole view from the fresh attach
  // payload (new ID space, new totals). Who follows the newest message goes on
  // following it; who reads further up keeps their place (src/lib/chat-place.js).
  /** ARM THE DEFERRED REBUILD (B-63f1 ②): hold the snapshot, queue every op
   *  until it lands, ONE timer per pending rebuild (the 2.338.0 stagger — the
   *  jitter from `_resetJitterMs`, a seam a suite pins to its maximum). A
   *  later `attached` of the same rebuild replaces the held snapshot; a HELD
   *  resume arriving meanwhile (no slab to swap in) has its replay queued. */
  _armViewReset(msg) {
    if (!this._resetQueue) this._resetQueue = [];
    if (this._resetPending && msg.slab === 'held' && Array.isArray(msg.replay)) {
      for (const op of msg.replay) if (op && op.type === 'msg' && op.sessionId === this.sessionId) this._holdResetOp(op);
      this._pictureBack?.();   // the ask the lost link cut is made again
      if (msg.chatStatus?.permissionMode) this._onPermissionModeAck({ ok: true, mode: msg.chatStatus.permissionMode });   // the later status of the two names it
      return;
    }
    this._resetPending = msg;
    this._pictureStale?.();
    if (this._resetTimer) return;
    this._resetTimer = setTimeout(() => {
      this._resetTimer = null;
      if (this._disposed) return;
      const m = this._resetPending;
      if (m && !this._holdPicture?.(m)) this._fullViewReset(m);   // a reader's own page is asked for first (src/lib/chat-picture.js)
    }, this._resetJitterMs());
  }

  /** The stagger (2.338.0): 0–500 ms so N windows rebuild in N tasks. */
  _resetJitterMs() { return Math.random() * RESET_JITTER_MS; }

  /** An op held for the pending rebuild, tagged with the epoch this view holds
   *  (an op of a newer epoch that lands before ITS `attached` is tagged with the
   *  older one — the drain drops what the slab does not describe). A queue past
   *  RESET_QUEUE_CAP poisons the watermark: the next attach rebuilds from the
   *  full rung instead of trusting a position the view never held. */
  _holdResetOp(op) {
    const q = this._resetQueue || (this._resetQueue = []);
    if (q.length >= RESET_QUEUE_CAP) { this._resetOverflow = true; this._seqPoisoned = true; if (this._picture) this._layPicture('full'); return; }   // (a picture ends there in order: the answer is let in, the place by its own roads, then the heal)
    q.push({ op: this._picture ? this._pictureOp(op) : op, epoch: this._normEpoch });
  }

  _fullViewReset(msg) {
    // the pending state is CONSUMED before the rebuild: this call is the one the
    // timer armed (or the poisoned heal / a caller's direct reset) — either way the
    // held snapshot is spent and the queue belongs to this slab
    if (this._resetTimer) { clearTimeout(this._resetTimer); this._resetTimer = null; }
    this._resetPending = null;
    const held = this._resetQueue || [];
    this._resetQueue = null;
    const overflow = !!this._resetOverflow;
    this._resetOverflow = false;
    this._takePlace?.();   // where the reader stands and what they had open, before the cards go (src/lib/chat-place.js)
    this._messageList.querySelectorAll('.chat-msg, .chat-msg-system').forEach(el => { if (!this._placeKeeps?.(el)) el.remove(); });
    this._gapRedraws = (this._gapRedraws || 0) + 1;   // 主开发 r10016 (a): a redraw counted — a reply asked before it writes nothing
    if (this._ofAgent) this._residentGen = (this._residentGen || 0) + 1;   // B-1309 step A: a jump that is out was asked by the places of the slab before, another list's: it is dropped, and any other lands as ever
    this._ofAgent = false;   // …and this slab is the hub's
    this._resetGapAfterJump();
    if (this._clearedAway?.(msg.messages, msg)) this._listOther = true;   // (row B-8656: cleared while this page was away)
    if (this._listOther) { this._listOther = false; this._forgetCopy?.(); } else if (this._reopened || !msg.normEpoch || msg.normEpoch !== this._drawnEpoch) { this._forgetResident?.(); this._search?.placesGone?.(); }   // B-1309 step A3: a paired machine's list read anew. E7 step two's follow (r9822 MUST TWO): a start belongs to the window it was learned for: A LIST MADE ANEW (主开发 r16897 (2a1)) may begin at another line, and the lines between the two starts would be on no page. What a search found goes with that list: it counts its places
    this._elements.clear();
    this._renderedMsgIds.clear();
    this._messages = [];
    this._windowGen = (this._windowGen || 0) + 1;   // an extend still in flight drops its slab, as at a jump
    this._newMsgCount = 0;
    // The attach payload IS the meta — never re-copy it key by key (a hand-
    // maintained list silently dropped outputStyle/autoResume on the sibling
    // attach path; the whitelist-drift class, 2.368.4).
    // a rebuild that THROWS poisons the watermark (verify r2): the ops held for it
    // are gone with it, so no seq this view holds says "on screen" any more — the
    // next attach asks for no seq and rebuilds from the full rung
    try {
      this.loadHistory(msg.messages || [], msg.totalCount || 0, msg.isStreaming, msg);
      // the slab is the truth now: a poisoned watermark is healed (perf r1) —
      // only when the rebuild itself ran through (a throw above keeps it poisoned)
      this._seqPoisoned = false;
      if (msg && msg.historyNotLoaded) this._sayHistoryNotLoaded(msg.historyNotLoaded, { again: true, of: msg.attachId, info: msg.historyNotLoadedInfo || null });   // row B-422c: the reset removed the line — said again over the new slab, after the heal (test-hidden-view-suspend: nothing between the rebuild and it)
      this._folderNote?.();   // row B-d4c0: the reset removed that line too
    } catch (e) { this._seqPoisoned = true; this._placeThrown?.(); throw e; }
    this._drainResetQueue(held, msg);
    if (this._connNoticeOwed) { this._connNoticeOwed = false; this._connNotice?.answered(true); }
    this._spendPlace?.(msg);   // behind the drain and the connection's row: nothing is laid above the reader after it
    // A QUEUE THAT OVERFLOWED (verify r2): the ops past RESET_QUEUE_CAP were never
    // held, so this slab + the drained prefix is NOT the whole view — the heal above
    // must not clear that. Poisoned again and healed at once: an attach with no
    // seq, answered by the full rung (the handler's poisoned branch rebuilds from
    // its slab — synchronously, no stagger, nothing to hold).
    if (overflow) {
      this._seqPoisoned = true;
      try { this._trace('reset:overflow', { held: held.length }); } catch { }
      if (!this._disposed && !this._readOnly && !this._disconnected) this._reattach(false);
    }
  }

  /** THE DRAIN (B-63f1 ②): the ops held while the rebuild was pending, applied
   *  AFTER the slab, in order — only those the slab does not already describe:
   *  a stamped op with `seq` ≤ the slab's `opSeq` is IN the slab (the server
   *  reads both in one synchronous step), an op tagged with another epoch is
   *  not this slab's. A create the slab holds anyway dedups by id
   *  (`_renderedMsgIds`); the watermark advances only for what applied. */
  _drainResetQueue(held, msg) {
    if (!held || !held.length) return;
    const epoch = (msg && msg.normEpoch) || this._normEpoch || null;
    const floor = msg && typeof msg.opSeq === 'number' ? msg.opSeq : null, laid = new Set();   // `laid`: a replay brings what was held before the link was cut, by its number once more
    let applied = 0, inSlab = 0, foreign = 0, failed = 0;
    for (const { op, epoch: ep } of held) {
      if (epoch && ep && ep !== epoch) { foreign++; continue; }
      if (typeof op.seq === 'number' && ((floor != null && op.seq <= floor) || laid.has(op.seq))) { inSlab++; continue; }
      if (typeof op.seq === 'number') laid.add(op.seq);
      try { this._onOp(op); applied++; } catch (e) { failed++; console.error('[chat] an op held for the rebuild failed to apply', e); }
    }
    try { this._trace('reset:drain', { held: held.length, applied, inSlab, foreign, failed, opSeq: floor }); } catch { }
  }

  /** …ONE VOICE FOR ONE END: the wrapper's record comes first and cannot know that nobody can resume the conversation; the `exited` frame behind it can (`lost`). So the record waits for that
   *  frame, two seconds at most */
  _endPutBack(facts, ended = false) {
    clearTimeout(this._endPutTimer); this._endPutTimer = null;
    const all = this._endPut || facts ? { ...(this._endPut || {}), ...(facts || {}) } : null;
    this._endPut = ended ? null : all;
    if (!all) return;
    if (ended) this._sayEndPutBack(all); else this._endPutTimer = setTimeout(() => this._endPutBack(null, true), 2000);
  }

  /** WHAT WAITED WHEN THE CONVERSATION ENDED — one toast, from the wrapper's own record (the queue-putback op by «exit») or, where none was read, the `exited` frame's `putBack`: the same facts.
   *  Its box is not shown any more: the words go on into the box of its next run (src/server/queue-putback.js atEnd, goesOn: rows B-b79a, B-cf46) */
  _sayEndPutBack(op) {
    if (op.lost) { showToast(t('The conversation ended, and its queued messages could not be kept for the next time. They stand in this window: copy from it what you still want to send.'), { duration: 9000 }); return; }   // (a conversation that had no record of its own yet)
    const said = op.n > 0 ? [t('The conversation ended — {n} queued message(s) were kept: they stand in the input box when you resume it', { n: op.n })] : [];
    if (op.alone > 0) said.push(t('{k} picture(s) of a message without words were kept: they stand in the input box when you resume it', { k: op.alone }));   // row B-1e68
    else if (!(op.n > 0) && (op.images > 0 || op.others > 0)) said.push(t('A message that held only attachments did not reach the agent'));   // B-4f35
    if (op.images > 0) said.push(t('{k} attached image(s) were not put back — attach them again', { k: op.images }));   // B-4f35: as at every other put-back
    if (op.names) said.push(op.names.join(', '));
    if (op.others > 0) said.push(t('{k} other attachment(s) were not put back — attach them again', { k: op.others }));
    if (op.cut > 0) said.push(t('{m} message(s) came back shortened', { m: op.cut }));
    if (op.omitted > 0) said.push(t('{k} more queued message(s) were too long to put back', { k: op.omitted }));
    if (op.missing > 0) said.push(t('{k} more queued message(s) could not be kept: they stand in this window, copy from it what you still want to send', { k: op.missing }));
    if (op.acts > 0) said.push(t('{n} answer(s) or command(s) did not reach the agent: it had ended', { n: op.acts }));   // B-4f35: on another machine
    if (op.goal) said.push(said.length ? t('its goal stays paused') : t('The conversation ended — its goal stays paused'));
    if (said.length) showToast(said.join(' · '), { duration: 6000 });
  }

  /** B-69a7: the line a settled Stop's read says (src/server/left-behind-door.js) — what this turn's command tool left running, what
   *  the CLI keeps on purpose (named, never offered for ending), or that it could not be read; «End them» on this machine and on a paired one whose agent says canEnd (B-69a7 (b)) */
  _sayLeftBehind(d) {
    const left = Array.isArray(d.left) ? d.left : [], kept = Array.isArray(d.kept) ? d.kept : [], jobs = Array.isArray(d.jobs) ? d.jobs : [];
    const names = (l) => [...new Set(l.map((x) => String((x && x.comm) || '?')))].slice(0, 6).join(', ');
    const parts = [];
    if (left.length) parts.push(d.machine ? t('Its command tool left {n} process(es) running on {machine}: {names}', { n: left.length, machine: d.machine, names: names(left) }) : t('Its command tool left {n} process(es) running: {names}', { n: left.length, names: names(left) }));
    if (kept.length) parts.push(t('kept running by the CLI on purpose: {names}', { names: names(kept) }));
    if (jobs.length) parts.push(t('running for a background job: {names}', { names: names(jobs) }));
    if (d.unreadable > 0) parts.push(t('{n} process(es) of this user started during the turn could not be read', { n: d.unreadable }));
    if (d.unread) parts.push(t('what its command tool left could not be read'));
    if (!parts.length) return;
    const seen = this._leftBehindSaid || (this._leftBehindSaid = new Map());
    const had = d.at ? seen.get(d.at) : null;
    if (had && had.isConnected) return;   // one line per settled Stop (each its own list on the hub) — drawn again only when gone (a history reload)
    const el = document.createElement('div');
    el.className = 'chat-left-behind';
    this._container.appendChild(el);
    if (d.at) seen.set(d.at, el);
    const line = document.createElement('div');
    line.className = 'chat-system';
    const words = document.createElement('span');
    words.textContent = t('Stopped — {what}', { what: parts.join(' · ') });
    words.dataset.base = words.textContent;   // B-69a7: the line's own words — a press's outcome is said AFTER them, the latest only
    line.appendChild(words);
    if (d.door) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chat-left-behind-end'; b.textContent = t('End them');
      b.onclick = () => this._endLeftBehind(b, words, d.at);
      line.appendChild(b);
    }
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'chat-left-behind-close'; x.setAttribute('aria-label', t('Close')); x.innerHTML = UI_ICONS.close;
    x.onclick = () => el.remove();
    line.appendChild(x);
    el.appendChild(line);
  }
  /** «End them»: ONE request; the hub re-checks every pid of THIS line's list (start time, not held, this conversation's mark) and says what ended */
  /** B-5a4d root unit 3: what a «not delivered» / «not confirmed» bubble's chip offers in THIS view — the two acts only where the
   *  conversation is live here AND its running agent advertised them; { stopped } in a stopped view (the chip's words teach the road:
   *  resume, then …); null otherwise (an agent started before the update: no act, the words of before). */
  _undeliveredActsOf(msg) {
    return undeliveredActsFor(msg, { readOnly: !!this._readOnly, live: !this._disconnected, advertised: this._undeliveredActsLive === true, act: (k, m, b) => this._undeliveredAct(k, m, b), starting: this._undeliveredActsLive === null, nameless: !!this._readOnly && !this._getSessionIds()?.backendSessionId, noDoor: this._queuedAtEnd() === 'not-delivered' });   // r4682 M3: Send again only with something that can go; B-f3d9 U2b: the stopped words follow the harness row's one fact
  }
  /** ONE request per press (the hub's door, src/server/undelivered-door.js — the person only, once); the answer is THIS window's,
   *  said here when refused; the end state reaches every window by the agent's own word (the chip changes, the acts go). */
  _undeliveredAct(kind, msg, btn) {
    const box = btn && btn.parentElement, btns = box ? [...box.querySelectorAll('.chat-undelivered-act')] : [btn].filter(Boolean);
    for (const b of btns) b.disabled = true;
    const reqId = 'ud-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type = 'undelivered-' + kind;
    this.ws.request({ type, sessionId: this.sessionId, reqId, msgId: msg.webuiMsgId }, (m) => {
      if (!m || m.type !== type + '-result' || m.sessionId !== this.sessionId || m.reqId !== reqId) return false;
      if (m.ok) { if (kind === 'resend' && Number(m.pictures) > 0) showToast(t('Sent again, but without {n} picture(s) it carried: they are no longer kept. Attach them again', { n: Number(m.pictures) }), { duration: 8000 }); return true; }
      for (const b of btns) b.disabled = false;
      showToast(undeliveredRefusalWords(m), { type: 'error', duration: 6000 });
      return true;
    }, { isAlive: () => !this._disposed, timeoutMs: 15000, onTimeout: () => { for (const b of btns) b.disabled = false; showToast(t('No answer yet — nothing is known to have happened; press again'), { duration: 5000 }); } });
  }
  _endLeftBehind(btn, words, at) {
    btn.disabled = true;
    const reqId = 'lb-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const why = { 'not-the-person': t('Only a press on this page can end them'), 'paired-machine': t('That machine\'s agent cannot end them — update the agent there'), unreachable: t('That machine cannot be reached now — nothing was ended; press again'), 'hosts-unread': hostsHeldWords(), 'own-unknown': t('That machine no longer knows this conversation\'s own processes — nothing was ended'), 'machine-refused': t('That machine\'s own settings do not let VibeSpace end processes there — nothing was ended'), 'nothing-listed': t('Nothing is listed to end any more'), stopped: t('Nothing is listed to end any more'), 'press-failed': t('Ending them did not finish — press again to check what still runs'), 'already-pressed': t('Already ending them') };
    this.ws.request({ type: 'end-left-behind', sessionId: this.sessionId, reqId, at }, (m) => {
      if (!m || m.type !== 'end-left-behind-result' || m.sessionId !== this.sessionId || m.reqId !== reqId) return false;
      const again = (m.ok && m.unread > 0) || (!m.ok && (m.reason === 'press-failed' || m.reason === 'already-pressed' || m.reason === 'unreachable' || m.reason === 'machine-refused' || m.reason === 'hosts-unread'));   // the list is still there
      if (again) btn.disabled = false; else btn.remove();
      const said = [];
      if (!m.ok) said.push(why[m.reason] || t('Nothing is listed to end any more'));
      else {
        if (Array.isArray(m.ended) && m.ended.length) said.push(t('Ended: {names}', { names: [...new Set(m.ended)].join(', ') }));
        if (Array.isArray(m.still) && m.still.length) said.push(t('Still running: {names}', { names: [...new Set(m.still)].join(', ') }));
        if (m.gone > 0) said.push(tc('left-behind', '{n} had already ended', { n: m.gone }));   // processes (the proposal card's same words count conversations)
        if (m.held > 0) said.push(t('{n} not ended: VibeSpace or a background job holds it now', { n: m.held }));
        if (m.unread > 0) said.push(t('{n} could not be checked again — not ended; press again', { n: m.unread }));
      }
      words.textContent = endLineWords(words.dataset.base || words.textContent, said);   // the LATEST outcome in place: a repeat press never grows the line
      return true;
    }, { isAlive: () => !this._disposed, timeoutMs: 15000, onTimeout: () => { btn.disabled = false; showToast(t('No answer to «End them» yet'), { duration: 5000 }); } });
  }
  /** THE TURN SEQUENCE THIS VIEW WAS TOLD OF (lane phone-take-photo r3, PURE turnSeq): every record (_onCreateMessage, every path)
   *  and every completion (turn_complete) is fed here; a record of a turn PAST the completed one starts a turn on this client. NOT
   *  the activity label: «streaming» is restated by an attach, a reconnect, a held resume and a background tail after the
   *  result (the session stays streaming until idle) — r2 read it as a start and a reconnect in that gap erased the mark for good. */
  _turnSeqNote(ev) {
    const r = turnSeq(this._turnSeqState, { ...ev, epoch: this._normEpoch });
    this._turnSeqState = r.s;
    if (r.starts) this._turnStarted();
  }

  /** THE FINISHED TURN'S MARK ENDS WHEN A LATER TURN STARTS — ON EVERY CLIENT (lane phone-take-photo r2 (主开发 ①): the person
   *  answered on another device and the agent works on it; a door that still says «it waits» teaches them to ignore the door).
   *  Every client is told of the new turn's record (_turnSeqNote); PURE turnWaitStep drops ONLY the finished turn's reason — an
   *  ask still waits, and «they looked on another device and did not answer» stays per device. The terminal's
   *  _setWaiting(false) is the same rule over its title. */
  _turnStarted() {
    const w = this.winInfo, cl = w && w.element && w.element.classList;
    if (!cl) return;
    const v = turnWaitStep({ why: [...(w._waitWhy || [])], waiting: cl.contains('window-waiting') }, 'start');
    const why = w._waitWhy || (w._waitWhy = new Set());
    why.clear(); for (const r of v.why) why.add(r);
    if (cl.contains('window-waiting') !== v.waiting) { cl.toggle('window-waiting', v.waiting); if (w._notifyChanged) w._notifyChanged(); }
  }

  _clearWaiting() {
    this.winInfo._waitWhy?.clear(); // seen: every reason acknowledged (lane needs-card-tail r11 — user-todos-panel.js THE ANNOUNCE)
    if (this.winInfo.element.classList.contains('window-waiting')) {
      this.winInfo.element.classList.remove('window-waiting');
      if (this.winInfo._notifyChanged) this.winInfo._notifyChanged();
    }
  }

  focus() {
    if (this._chatInput) this._chatInput.focus();
    this._personAct?.();   // B-cd4b r1035: going to a bulk resume's window while its history waits is a person's own act (src/lib/session-lifecycle.js)
    this._clearWaiting();
  }

  // Minimap extracted to ChatMinimap class (src/lib/chat-minimap.js)

  /** WHERE THE VIEW STANDS IS SAID BESIDE IT: the window's place on the strip (by index, and by the times on show where the strip is the whole file's map)
   *  and the pill. The scroll handler says it as the reader scrolls and passes the page's own scrolls by: who makes one says it behind it — a jump, and
   *  the way to the newest message once it stands there. Else both showed the place before till the reader scrolled (r19473, r19532) */
  _placeShown() {
    this._chatMinimap?.setViewport?.(this._windowStart, this._windowEnd, this._total);
    if (this._gapMinimapActive) this._reportVisibleTsRange?.();
    this._updatePosIndicator();
  }

  _updatePosIndicator() {
    if (!this._posIndicator || !this._total) return;
    // Teleport mode browses by file position; the window-index numbers are stale
    // and misleading — the minimap thumb communicates position instead.
    if (this._teleported || (this._pinned && this._windowEnd >= this._total)) {
      this._posIndicator.classList.add('hidden');
      return;
    }
    this._posIndicator.textContent = `${this._windowStart + 1}\u2013${this._windowEnd} / ${this._total}`;
    this._posIndicator.classList.remove('hidden');
  }

  // Convert to read-only mode (after session terminate/exit)
  /** lane chat-attachments-persist: the kept copy does not answer either — the «gone» line says WHY: removed by the
   *  conversation's picture limit (the route's 410 names it — Settings › Chat), else the temporary-folder words it holds */
  /** lane chat-attachments-persist (the cut): the next step for a picture that did not load — the record's copy swapped in
   *  once (through .src), else the record's answer read and said (_recordPictureFailed). false = no record to ask. */
  _recordPictureNext(img) {
    const src = img.getAttribute('src') || '';
    const rec = img.dataset?.recordSrc || (src.startsWith('/api/chat-picture/') ? src.replace(/[?&]try=\d+$/, '') : '');
    if (!rec) return false;
    // 主开发 r13555 / r13558 (lane lg-providers): THE MIRROR — a card of a look is drawn from the RECORD first; a record that does not answer
    // (still finding, a live line not written yet) draws the PATH once meanwhile (its address this look's own), and the record is asked
    // again by a fetch, never through this picture, so a path that shows is never swapped for a broken record
    const pathSrc = img.dataset?.pathSrc || '';
    if (src.startsWith('/api/chat-picture/') && pathSrc && !img.dataset.pathTried) { img.dataset.pathTried = '1'; img.dataset.recordSrc = img.dataset.recordSrc || rec; (this._lookPathCards || (this._lookPathCards = new Set())).add(img); img.src = pathSrc; this._sayRoad(img, 'finding'); this._recordPictureLater(img, rec, 0); return true; }   // r14020 H1: the record's address kept WITH the card (the turn's end asks by it); H2: the line only once the path is what it draws
    if (!src.startsWith('/api/chat-picture/') && src !== pathSrc && !img.dataset.recordTried) { img.dataset.recordTried = '1'; this._sayRoad(img, null); img.src = rec; return true; }   // an inline picture's fallback (r14020 H2: the record drawn — no road line)
    this._recordPictureFailed(img, rec);   // both roads failed: the record's own why (the words true in both orders)
    return true;
  }
  /** r13558: the path shows meanwhile; the record is asked again (a fetch, never this picture) until it answers — then the card is the
   *  record's. Bounded: eight asks, the same spacing as the record's own «finding» answer */
  _recordPictureLater(img, rec, tries) {
    // r14020 H7: ONE CHAIN A CARD — a new chain (tries 0) for a card whose chain still runs starts nothing. r14036: its start MOVES the
    // card's mark (_lookStart) and the chain's flag holds that mark; every continuation below (a timer, an answer) does nothing once
    // the mark has moved — the failed road (or a later chain) owns the card then
    if (tries === 0) { if (img.dataset.recordChain) return; img.dataset.recordChain = this._lookStart(img); }
    const g = img.dataset.recordChain || '';
    const mine = () => !!g && img.dataset.lookGen === g && img.dataset.recordChain === g;
    if (!mine()) return;
    const end = () => { if (img.dataset.recordChain === g) img.dataset.recordChain = ''; };
    if (!img.isConnected) { end(); this._lookPathCards?.delete(img); return; }
    if (tries >= 8) { end(); this._sayRoad(img, 'missing'); return; }   // r13978 C3: the asks end — the card says the file is the one as it is NOW
    fetch(rec, { cache: 'no-store' }).then((r) => {
      if (!mine()) return;   // r14036: an answer for a card another start owns now
      if (!img.isConnected) { end(); this._lookPathCards?.delete(img); return; }   // the element replaced while the ask was out
      if (r.ok) { end(); img.closest('.chat-media')?.classList.remove('chat-media-broken'); this._sayRoad(img, null); img.src = rec; return; }   // the record answers: the look's own picture (r14029 L1: a card both roads marked broken is shown again before its picture is set)
      if (r.status === 503 || r.status === 410) setTimeout(() => { if (mine()) this._recordPictureLater(img, rec, tries + 1); }, Math.min(2000 * (tries + 1), 10000));   // r14036: the timer carries its own mark (a later chain's flag is never its own)
      else { end(); this._sayRoad(img, 'missing'); }
    }).catch(() => { if (!mine()) return; end(); this._sayRoad(img, 'missing'); });   // r14029 L5: a fetch that throws ends the asks — the final sentence, never «not yet» with nothing asking
  }
  /** 主开发 r13978 C3 (B-38ce): THE CARD SAYS WHICH ROAD IT TOOK — a look drawn by its PATH is the file as it is now, not the look's own
   *  picture: one line on the card, its reason by a code the page words (`finding`: the record does not hold it yet; `missing`: the
   *  look's own picture could not be read from the record — r14020 H4); null hides it (the record's own picture is drawn) */
  _sayRoad(img, code) {
    const box = img.closest('.chat-media'), road = box?.querySelector('.chat-media-road');
    if (!road) return;
    const clear = () => { road.hidden = true; road.textContent = ''; road.dataset.road = ''; };
    // r14020 H2: THE LINE ONLY WHILE THE PATH IS WHAT THE CARD DRAWS — never over a broken card (both roads failed) and never while it
    // draws the record's own picture
    const pathSrc = img.dataset?.pathSrc || '';
    if (!code || !pathSrc || img.getAttribute('src') !== pathSrc || box.classList.contains('chat-media-broken')) { clear(); return; }
    road.dataset.road = code;
    // r14020 H4: ONE TRUE FINAL SENTENCE for every reply that is not «still finding» (allowed by 主开发); «not yet» while the asks go on
    road.textContent = code === 'missing' ? t('This is the file as it is now — the look\'s own picture could not be read from the conversation\'s record.') : t('This is the file as it is now — the look\'s own picture is not in the conversation\'s record yet.');
    road.hidden = false;
  }
  /** 主开发 r13978 C3: A LONG CELL IS WAITED FOR — the picture's line lands when the call ends, which can be minutes after the look: at
   *  the turn's end every card still drawn by its path asks the record again (its asks begin afresh) */
  _lookPathAgain() {
    if (!this._lookPathCards || !this._lookPathCards.size) return;
    for (const img of [...this._lookPathCards]) {
      if (!img.isConnected) { this._lookPathCards.delete(img); continue; }
      const rec = img.dataset?.recordSrc || '';
      if (!rec || img.dataset.recordChain || img.dataset.failedRun) continue;   // r14020 H7: a chain still runs — its own asks; r14088 N1: a failed road still runs — its own asks and its own final words
      // r14036 (round 323's word): a card whose record has not answered after LOOK_TURN_ASKS turn ends is asked no more
      const n = Number(img.dataset.lookTurns || 0);
      if (n >= LOOK_TURN_ASKS) { this._lookPathCards.delete(img); continue; }
      img.dataset.lookTurns = String(n + 1);
      this._recordPictureLater(img, rec.replace(/[?&]try=\d+$/, ''), 0);
    }
  }
  /** 主开发 r14036 (B-38ce's limit, the next release): ONE OWNER A CARD, BY CONSTRUCTION. Two roads ask the record for one look card —
   *  the CHAIN of asks while its path is drawn (_recordPictureLater) and the FAILED road's own asks once the card is broken
   *  (_recordPictureFailed). The card's mark (data-look-gen) moves at EVERY start of either road; every continuation of either road (an
   *  answer, a timer) carries the mark it began with and does nothing once the mark has moved — so no answer of one road changes a
   *  card the other road owns, in either order. → the new mark */
  _lookStart(img) {
    const g = String((Number(img.dataset.lookGen) || 0) + 1);
    img.dataset.lookGen = g;
    return g;
  }
  /** r14088 N3 / N1: a look card's picture LOADED. The record's picture (any /api/chat-picture/ address, whichever road drew it): the
   *  card leaves the turn-end set — never before that load — and a failed road that drew it runs no more. The path loaded: nothing
   *  changes (the card still asks the record at a turn's end). r14097 (b): the running mark is cleared here WITHOUT a compare, because
   *  at a load it can only be the mark of the road that set this source: a failed road starts only at an error event (this source's
   *  load is instead of its error) and no chain starts while the mark stands.
   *  Row B-f15b: the room was kept for the picture the record holds. Where another one came (the file as it is NOW, or one whose first
   *  bytes did not say how it is drawn) that one is drawn by its own size, as a picture whose sides are not known. */
  _lookLoaded(img) {
    if (img.dataset.sides && img.dataset.sides !== `${img.naturalWidth}x${img.naturalHeight}`) delete img.dataset.sides;
    const src = img.getAttribute('src') || '';
    if (!src.startsWith('/api/chat-picture/')) return;
    this._lookPathCards?.delete(img);
    if (img.dataset.failedRun) img.dataset.failedRun = '';
  }
  /** The record's answer, in words the card shows: gone (why), still being found (asked again, a few times), an older agent
   *  on that machine, no such conversation here — never a broken image without a reason. */
  _recordPictureFailed(img, rec) {
    // r14036: THE FAILED ROAD's START moves the card's mark (a chain still asking is no longer the card's: its flag ends here), and
    // every continuation below does nothing once the mark has moved again or the element was replaced
    const g = this._lookStart(img); img.dataset.recordChain = '';
    const mine = () => img.dataset.lookGen === g && img.isConnected;
    // r14088 N1: THE FAILED ROAD's OWN RUNNING MARK — set here, cleared at each of its FINAL words and at the load of the picture it
    // drew (_lookLoaded), only by the road that set it; a turn's end starts no chain while it stands (_lookPathAgain)
    img.dataset.failedRun = g;
    const done = () => { if (img.dataset.failedRun === g) img.dataset.failedRun = ''; };
    this._sayRoad(img, null);   // r14020 H2: both roads failed — no «file as it is now» over nothing
    const box = img.closest('.chat-media');
    const say = (words, final = true) => { if (!mine()) return; if (final) done(); box?.classList[final ? 'remove' : 'add']('chat-media-finding'); const miss = box?.querySelector('.chat-media-missing'); if (miss && words) miss.textContent = words; box?.classList.add('chat-media-broken'); this._sayRoad(img, null); };   // r14033 P1: the failed road clears the road line as it marks the card broken
    const base = rec.replace(/[?&]try=\d+$/, '');
    const tries = Number(img.dataset.recordTries || 0);
    fetch(rec, { cache: 'no-store' }).then(async (r) => {
      const j = r.ok ? {} : await r.json().catch(() => ({}));
      if (!mine()) return;   // r14036: an answer for a card another start owns now
      if (r.ok && tries < 8) { img.dataset.recordTries = String(tries + 1); img.src = base + (base.includes('?') ? '&' : '?') + 'try=' + (tries + 1); return; }   // it answers now: draw it (r14029 L6: eight tries at most; r14088 N3: the card leaves the turn-end set at that picture's LOAD, _lookLoaded)
      if (r.ok) return say(t('This picture could not be read from the conversation\'s record'));   // r14029 L6: an answer that never draws ends on true words
      if (r.status === 503 && tries < 8) {
        say(t('Still finding this picture in the conversation…'), false);   // r14088 N1: not a final word — the road runs on
        setTimeout(() => { if (!mine()) return; img.dataset.recordTries = String(tries + 1); box?.classList.remove('chat-media-broken'); img.src = base + (base.includes('?') ? '&' : '?') + 'try=' + (tries + 1); }, Math.min(10000, Number(j.retryMs) || 2000));
        return;
      }
      if (r.status === 410 && j.why === 'missing' && !img.dataset.recordAgain) {   // a live line may not be in the file yet: ONE more ask
        img.dataset.recordAgain = '1';
        say(t('Still finding this picture in the conversation…'), false);   // r14088 N1: not a final word — the road runs on
        setTimeout(() => { if (!mine()) return; img.dataset.recordTries = String(tries + 1); box?.classList.remove('chat-media-broken'); img.src = base + (base.includes('?') ? '&' : '?') + 'try=' + (tries + 1); }, 3000);   // r14036: the try counted here too — the next set never repeats the value the card holds
        return;
      }
      if (r.status === 410) return say(j.why === 'rescued' ? t('This picture was removed from the conversation\'s record when the record was rescued') : j.why === 'compressed' ? t('This conversation\'s record is compressed, so its pictures cannot be shown') : t('This picture is no longer in the conversation\'s record'));
      if (r.status === 409) return say(t('That machine\'s agent is older — update it to see pictures from the conversation\'s record'));
      if (r.status === 404) return say(t('This conversation\'s record is not on this machine'));
      if (r.status === 503) return say(t('This picture could not be found in time'));
      if (r.status === 415) return say(t('This picture\'s type is not one this page shows'));
      say(t('This picture could not be read from the conversation\'s record'));   // a 500, or any answer not named above
    }).catch(() => say(t('This picture could not be reached — the hub did not answer')));
  }

  /** B-a26e — THE ATTACH HOLD (主开发 r3447 / r3506 / r4686). The re-attach ladder's rungs are spent while the conversation may be
   *  running: the window says ONE bar, holds its composer (typed text kept, sending blocked, nothing greyed) and WAITS for its
   *  attach's own answer — it sends no attach of its own (r4686: an acked attach is always answered or its socket closes; a re-send
   *  would be a whole duplicate for the hub that is already slow). A retry comes only after a reconnect (the hub lost the ask with
   *  the socket): in the reconnect queue's pass, its slot jittered, under the page's cap of attaches in flight. 15 minutes after the
   *  ask that began it (`askedAt`, the cycle whose ladder ended: 主开发 r4857) or the hub's last acknowledgement, whichever is later
   *  (r4875: while the hub keeps acknowledging, the bar says it is still working), the bar's words say a Reload asks again (words
   *  only); a new cycle does not restart it (r4708) — `_attachHoldWords`. Ended by its attach landing (`_clearAttachHold` in the cycle's handler), by
   *  the server's explicit words (`_setReadOnly`), or by dispose; a late answer of an attach it gave up on is dropped by its id. */
  _holdAttach(frame, gen, off = null, askedAt = 0) {
    if (this._disposed || this._readOnly) { try { off?.(); } catch { } return; }
    const H = this._attachHold || (this._attachHold = { line: null, timer: 0, off: null, askedAt: 0 });
    H.frame = frame; H.gen = gen; if (!H.askedAt) H.askedAt = askedAt || Date.now();   // the ask that began it (a new cycle keeps it, r4708)
    if (off) { if (H.off && H.off !== off) { try { H.off(); } catch { } } H.off = off; }   // one armed handler a hold: an older cycle's is unhooked
    if (this._chatInput) this._chatInput.setDisconnected(true, 'attaching');   // r4529 (a): a press of Send says the hold's own words
    if (!H.line || H.line.parentNode !== this._container) {
      const bar = document.createElement('div');
      bar.className = 'chat-resume-bar chat-attach-hold';
      const note = document.createElement('div');
      note.className = 'chat-resume-note';
      note.textContent = t('Still attaching — waiting for the hub to answer. Your message waits here and can be sent once it is back.');   // r4529 (a): the bar says why sending waits
      bar.append(note);
      H.note = note;
      const c = this._container;
      if (c) { if (this._statusBar?.element && this._statusBar.element.parentNode === c) c.insertBefore(bar, this._statusBar.element); else c.appendChild(bar); }
      H.line = bar;
    }
    try { this._trace?.('attach:hold', {}); } catch { }
    // r4686: NO ASK — the hold waits for its attach's own answer; the bar's words follow the hub's last sign of life (r4875)
    this._attachHoldWords();
  }

  /** row B-6cfa (主开发 r18540): THE SAME HOLD, FOR A REASON THE HUB GAVE: it has not read this conversation yet (`why`: 'files' = they are being read · else its record could
   *  not be read). The composer is held, the bar says why, and the attach goes out ONCE more: as soon as the list names the conversation, or ten seconds on. A message in
   *  doubt waits on, as in every hold: that attach's own answer says whether it arrived */
  _holdUnread(why) {
    this._holdAttach(null, this._reattachGen, null, Date.now()); const H = this._attachHold; if (!H) return;
    try { this.app?._reconnectQueue?.landed?.(this); } catch { }   // its ask was answered: it is no attach in flight
    H.unread = why === 'files' ? 'files' : 'record'; this._attachHoldWords(); H.again?.();
    H.again = whenRead(this.ws, this.sessionId, (named) => { if (named) H.unread = null; this._reattach(true); });   // …named: it is read, and what is waited for now is its history, by the hold's own words
  }

  /** B-a26e (主开发 r4875): THE BAR's WORDS WHILE HELD follow the hub's last sign of life. An acknowledgement of the live attach
   *  within ATTACH_ACK_FRESH_MS (the hub re-acks every 10 s while it reads or rebuilds for it) ⇒ «still working»; none ⇒ «waiting
   *  for the hub to answer»; no answer and no acknowledgement for ATTACH_HOLD_LONG_MS since the ask or the last acknowledgement ⇒
   *  the Reload words (words only) — never while the hub is still working. ONE timer a hold, re-armed for the next change; an
   *  acknowledgement while held decides again at once (the permanent handler). */
  _attachHoldWords(longDue = false) {
    const H = this._attachHold;
    if (!H || this._disposed || this._readOnly) return;
    if (H.unread) {   // row B-6cfa: the hub said why; how long it has said nothing is no news
      clearTimeout(H.timer); H.timer = 0; const said = H.unread === 'files' ? t('VibeSpace has started again and is still reading this conversation. It keeps running. Your message waits here and can be sent once the conversation is read.')
        : t('VibeSpace has started again and could not read what it keeps of this conversation. It keeps running, and this window goes on by itself after the next start that can read it. Your message waits here until then.');
      if (H.note && H.note.textContent !== said) H.note.textContent = said; return;
    }
    // TWO RULES, TWO CLOCKS (主开发 r5160): «still working» counts only an acknowledgement at or after the LATEST ask (a dropped
    // socket's last one is not the new ask's); the 15-minute clock counts ANY acknowledgement of THIS hold, on any socket (at or after
    // its first ask) — an earlier attach's, from before the hold, counts for neither
    const ackAt = this._lastAttachAckAt || 0, ack = ackAt >= Math.max(H.askedAt || 0, H.cycleAt || 0) ? ackAt : 0;
    const holdAck = ackAt >= (H.askedAt || 0) ? ackAt : 0;   // only THIS hold's attach's acknowledgement: one stamped before its ask is an earlier attach's, long answered (its own heavy read, 11-26)
    const now = Date.now(), life = Math.max(H.askedAt || 0, holdAck);
    const working = !!ack && now - ack < ATTACH_ACK_FRESH_MS, longLeft = ATTACH_HOLD_LONG_MS - (now - life);
    const long = longDue || longLeft <= 0;   // longDue: the long bound's own timer fired — no acknowledgement came since it was armed (each one re-arms it)
    const words = long ? t('Still attaching — the hub has not answered for 15 minutes. Reloading the tab asks again; your message waits here.')
      : working ? t('Still attaching — the hub is still working on this window. Your message waits here and can be sent once it is back.')
        : t('Still attaching — waiting for the hub to answer. Your message waits here and can be sent once it is back.');
    if (H.note && H.note.textContent !== words) H.note.textContent = words;
    if (long && !H.long) { H.long = true; try { this._trace?.('attach:holdLong', {}); } catch { } }
    clearTimeout(H.timer); H.timer = 0;
    if (long) return;   // the Reload words stay until an acknowledgement or the answer
    // the next change: a fresh acknowledgement goes stale (decide again), or the long bound passes with none — its timer is trusted, never
    // re-read against the clock (its own heavy read, 11-26: a re-check against Date.now re-armed for ever under the suite's short clock)
    H.timer = working ? setTimeout(() => { if (this._attachHold === H) this._attachHoldWords(); }, ATTACH_ACK_FRESH_MS - (now - ack))
      : setTimeout(() => { if (this._attachHold === H) this._attachHoldWords(true); }, longLeft);
  }

  _clearAttachHold() {
    const H = this._attachHold;
    if (!H) return;
    this._attachHold = null;
    clearTimeout(H.timer); H.again?.();   // row B-6cfa: nothing asks any more
    try { H.off?.(); } catch { }   // the cycle's handler goes with the hold (the landing already removed it: a second off is harmless)
    try { this.app?._reconnectQueue?.cancel(this); } catch { }
    try { this.app?._reconnectQueue?.landed?.(this); } catch { }   // r4686: an ended hold's retry no longer counts toward the cap
    if (H.line) H.line.remove();
  }

  _setReadOnly() {
    this._clearAttachHold?.();   // B-a26e: the server's explicit word ends the hold — its own words, never beside the hold's line
    if (!this._readOnly) this._reloadWord?.();   // …and what «Open again» waited for
    if (this._reopened) { this._gapDownIdleUntil = 0; if (this._seekSentinel) this._seekSentinel._gapRetryAt = 0; }   // …whose answer does not come: the press took its row down, and the next turn of the wheel, either way, asks, or says it again
    this._readOnly = true;
    this._messageList?.querySelectorAll?.('.chat-rewind-btn').forEach((b) => b.remove()); // B-437e: nothing to rewind in a read-only view
    this._askCards?.();   // row B-512b: what this list was still to be given comes to no window of an ended session
    if (this._chatInput) this._chatInput.setReadOnly();
    this._showResumeBar();
    for (const m of this._messages || []) this._queueEnded?.(m);   // B-f3d9 U2b (r10243 (1)): the session ended — a bubble still «Queued» was never delivered
    if (this._copyStands && !(this._reask?.code && readerKindOf(this._historyLastInfo) === 'not-looked')) this._copyAskLater();   // B-1309 step A: a history window from now on, drawn from a copy that stands still (one nobody looked at waits for its person: no clock, row B-0577)
    this._copyHere?.();
    this._refreshQueueChips?.();   // unit 3 (r4682 M2): a «not delivered» chip now teaches the road (resume, then …) and offers no act
  }

  /** A per-session `error` frame. TWO meanings, and conflating them is a
   *  shipped incident in both directions: a SCOPED refusal (one action denied,
   *  session alive) renders in chat and leaves the view untouched, while an
   *  attach failure rescues into the read-only history + Resume bar. */
  _onSessionError(msg) {
    // SEND refusal ≠ attach failure (inc-mt2arppw, userW: every too-large
    // paste flipped the LIVE window into the Resume bar — the session was
    // never broken, and the refusal text rode msg.error which this branch
    // never read, so the user saw a dead-looking window with no reason).
    if (isScopedRefusal(msg)) {
      // 主开发 r15374: a Stop that never reached the agent stopped nothing — the running line stays, its button is live again, and it is said
      if (msg.code === 'stop-undelivered') {
        this._chatInput?._endStopPending();
        this._renderers.appendSystem('✗ ' + t('Stop did not reach the agent: nothing was stopped. Press Stop again.'));
        try { track('event', 'chat-action-refused', this._telemDetail(msg.code)); } catch {}
        return;
      }
      // row B-fea9: nor is a start that takes long (said once, from the third second on), or one that did not say that it reads: what waited for it was sent at the bound
      if (msg.code === 'start-waits' && this._waits?.has()) return;   // (the words stand there and say it themselves)
      if (msg.code === 'start-waits') { this._renderers.appendSystem(t('The agent is still starting. What was sent waits here and goes to it as soon as it is ready.')); return; }
      if (msg.code === 'start-unsaid') { this._renderers.appendSystem(t('The agent has not said that it is ready yet. What was sent has been passed on to it now. If no answer comes, send it again.')); return; }
      if (msg.code === 'turn-stopped' && msg.of === 'review-start') { this._renderers.appendSystem(t('Stop came first: no review was started.')); return; }   // row B-fea9: what this window pressed and a Stop found waiting
      if (msg.code === 'turn-stopped') {   // …its /goal goes back into an empty box alone: beside a message, or a draft, it would be sent as a part of it
        const g = this._chatInput?.stoppedGoal?.(!this._waits?.has());
        const out = g && g.put === 'kept' ? g.text : msg.typed && !this._chatInput?.holdsWords?.({ text: msg.typed }) ? String(msg.typed) : '';   // (`typed`: the page that typed it is gone)
        this._renderers.appendSystem(out ? t('Stop came first: no goal was set. It was left out of the input box: {goal}', { goal: out }) : t('Stop came first: no goal was set.')); return;
      }
      // 主开发 r15374 (9): a pick that waits for the next connection is no refusal — the running line stays, the chip keeps the pick, one line says it
      if (msg.code === 'mode-waits') { this._renderers.appendSystem(t('The new permission mode has not reached the agent yet: it goes with the next connection, before what was typed after it.')); return; }   // row B-b79a
      if (msg.code === 'model-waits') { this._renderers.appendSystem(t('The new model has not reached the agent yet: it goes with the next connection.')); return; }
      if (msg.code === 'effort-waits') { this._renderers.appendSystem(t('The new effort level has not reached the agent yet: it goes with the next connection.')); return; }
      // 主开发 r15421: no connection will come before the hub's next start
      if (msg.code === 'model-not-told') { this._renderers.appendSystem(t('The new model is saved and shown here, but the running agent has not been told. Pick it again once this conversation is connected.')); return; }
      if (msg.code === 'effort-not-told') { this._renderers.appendSystem(t('The new effort level is saved and shown here, but the running agent has not been told. Pick it again once this conversation is connected.')); return; }
      // row B-437e's follow (r6573 (4); 主开发 r11186 F6): a refused send — its words back, said ONCE by the box that sent it (no ✗
      // line); the typing line hides only in the window that sent it (another window of the conversation keeps its own)
      if (msg.code === 'send-refused' && msg.reason === 'no_session') this._waits?.lost(msg.msgId);
      if (msg.code === 'send-refused') { if (msg.reason === 'cleared_since') this._clearedMeanwhile(msg); if (this._giveRefusedBack(msg)) this._hideTyping(); return; }
      if (msg.code === 'rewind-out' && msg.scope === 'action' && msg.msgId && this._chatInput?.keepsSend?.(msg.msgId) === false) return;   // B-574d «big message»: a held send's refusal reaches the conversation's other pages too — nothing of theirs, their typing line and Stop stay
      this._hideTyping();
      // B-437e: a send the hub refused while a rewind is out — the words back in the box, said once (no ✗ line)
      if (msg.code === 'rewind-out' && msg.scope === 'goal') { this._sayRefusedGoal(this._chatInput?.refusedGoal?.() || null, msg.left); return; }   // B-437e (r2682): a goal press waits on a rewind out
      if (msg.code === 'rewind-out') { this._giveRefusedBack(msg); return; }
      if (msg.code === 'input-rejected' && msg.msgId) this._giveRefusedBack(msg);   // row B-437e (r6527): refused by name ⇒ its words back; the hub's own line below says why
      // r11718 U2 (L1): refused while the conversation is MOVED to another account — the press's own handles come back: its words into the
      // box, a model press answered, a queue row ended; the line below says why (in the person's language)
      if (msg.code === 'conversation-over' && msg.of === 'set-model') this._statusBar?.answerModel?.({ ok: false, answer: msg.reqId ?? null });   // B-b79a: picked behind a long message, and the conversation ended first
      if (msg.code === 'conversation-moving') {
        if (msg.msgId) this._giveRefusedBack(msg);
        if (msg.of === 'set-model') this._statusBar?.answerModel?.({ ok: false, answer: msg.reqId ?? null });
        if (msg.of === 'queue-op' && msg.id) { try { this._chatInput?.setQueueOpResult(msg.id, false, t('It is being moved to another account — this was not sent to it. Send it again once it runs there.')); } catch { } }
      }
      // A refused LIVE style switch can be a FACT about this session: only
      // 'style-wrapper-old' means THIS wrapper will never serve the verb, so
      // only it flips the flag — the chip's menu then offers the restart row
      // and keeps the saved pick visible as pending instead of swallowing the
      // choice (2.369.58). 'style-not-live' covers transient/other reasons (a
      // sidecar not written yet, a dead session) and must change no belief.
      if (msg.code === 'style-wrapper-old') this._statusBar?.setResponseStyleLive?.(false);
      // a set-model the door refused is ANSWERED (r6): the press it names ends its hold; nothing was taken, nothing is saved
      if (msg.code === 'model-refused') this._statusBar?.answerModel?.({ ok: false, answer: msg.reqId ?? null });   // r7: matched to ITS press
      // A QUEUE-OP refusal from the ws layer never becomes a `queue-result`
      // meta op (the wrapper never saw the frame), so the row the strip marked
      // pending had no way back — it spun forever (round-2 verifier). The
      // refusal echoes the op's own `id` for exactly this join; an id-less
      // batch verb ends every pending row, which is what setQueueOpResult('')
      // already means.
      if (msg.code === 'queue-op-unsupported') { try { this._chatInput?.setQueueOpResult(msg.id || '', false, msg.message || msg.error || ''); } catch { } }
      // the model door's refusals are words a person reads — in their language (r7: by the hub's reason code)
      const modelWords = msg.code === 'model-refused' && msg.reason === 'not-a-model-id' ? t('Model not changed: that is not a model id.') : null;
      // a refused answer's words in the person's language: the hub's sentence is the English of the end it names (B-54e3); one with a reason of its own is said as it came
      const answerWords = msg.settled && answerRefusalWords(msg.settled) === msg.message ? answerRefusalWords(msg.settled, t) : null;
      this._renderers.appendSystem('✗ ' + (msg.code === 'not-durable' && msg.drive === 'silent' ? keptHereWords() : msg.code === 'not-durable' ? t('Saved, but not on disk yet — the storage has not written it (it is slow or failing). It stays in memory and is written when the storage can; a restart before then loses it.') : (modelWords || answerWords || (msg.code === 'not-a-terminal' ? t('This conversation takes messages, not keys: nothing was sent.') : msg.code === 'conversation-moving' ? t('It is being moved to another account — this was not sent to it. Send it again once it runs there.') : msg.code === 'conversation-over' ? t('The conversation ended before this reached the agent: nothing was changed.') : null) || msg.message || msg.error || t('Message rejected.'))));   // round 3 (law F): the person's language; r11718 U2: the move's words
      try { track('event', msg.code === 'input-rejected' ? 'chat-input-rejected' : 'chat-action-refused', this._telemDetail(`${msg.code || 'action'}: ${msg.message || msg.error || ''}`)); } catch {}
      return;
    }
    // row B-6cfa: the hub has not read this conversation yet after a start. It runs on: the window HOLDS with its words, and asks again by itself; no history view, no Resume bar
    if (msg.code === 'session-meta-unread' && !this._readOnly && /^sess-/.test(this.sessionId)) { this._holdUnread(msg.why); return; }
    // Attach failed (e.g. stale serverId replayed from a saved layout, or
    // 'ended-during-attach': the session died while its history was loading).
    // If NOTHING is rendered yet and the identity is known, rescue into
    // the view-only pipeline (saved history + Resume bar) — after an OOM
    // kill / pod recreation every window replays a dead serverId, and
    // read-only-ing the empty pane opened 12 BLANK windows at once (real
    // fleet report). Only when even that can't work, show the bare error.
    this._giveHeldBack?.(msg, true);   // B-574d «big message»: nobody holds this conversation's sends any more — the held ones in doubt come back first
    this._chatInput?.endWordWait?.();   // 主开发 r11684 M3: the re-attach's REFUSAL ends a wait no answer reached — today's road, before the window turns read-only or is rescued
    this._waits?.set([]);   // …and none that this page did not send waits any more either: what stands nowhere else stays, «Not delivered»
    this._hideTyping();
    // 主开发 r13606 / r13614 (the must): A WINDOW THAT HELD A FORK's LOAD NEVER TAKES A RESUME's RESCUE ON THE SOURCE — an ended fork's window
    // names no conversation, a held one waits for the hub's word (nothing to rescue); a fork's load that stood here and had not landed when
    // the hub let the session go is HELD and the hub asked (_forkLoadGone)
    if (this._endedFork || this._forkHold) return;
    if (this._forkLoadHeld()) { this._forkLoadGone(); return; }
    if (!this._tryViewOnlyRescue()) {
      this._renderers.appendSystem(msg.message || msg.error || t('Session not found.'));
      this._setReadOnly();
    }
    try { track('event', 'chat-attach-failed', this._telemDetail(msg.message)); } catch {}
  }

  // Attach failed for a window that never rendered anything — flip it into
  // the view-only pipeline IN PLACE: the same server path viewSession uses
  // (JSONL history from the local transcript or the remote-jsonl cache — the
  // cache scan is host-less-tolerant and stale-cache-beats-no-history, so it
  // works even with the session's host machine down), then the Resume bar.
  // Without this, every layout replay after the server lost its sessions
  // (OOM kill, pod recreation) opened BLANK read-only windows.
  _tryViewOnlyRescue(given = null) {   // `given`: the ids the caller just wrote (主开发 r13614 S1: a landed fork's spec, never a stale live row)
    if (this._rescueTried || this._readOnly) return false;
    if (this.sessionId.startsWith('view-') || this.sessionId.startsWith('sub-')) return false;
    if (this._total > 0 || this._elements.size > 0) return false;
    const ids = given || this._getSessionIds() || {};
    const bsid = ids.backendSessionId;
    // needs the REAL backend id — a webui `sess-N` placeholder has no transcript
    if (!bsid || /^sess-\d/.test(bsid)) return false;
    this._rescueTried = true;
    const backend = ids.backend || 'claude';
    const viewId = viewIdFor(backend, bsid);
    this._viewHoldId = viewId;   // B-360d (A) r1374: the hold the server notes under this id ends at dispose, even before the reply
    const handler = (msg) => {
      if (this._disposed) { this.ws.offGlobal(handler); return; }
      if (msg.sessionId !== viewId) return;
      if (msg.type === 'error') {
        this.ws.offGlobal(handler);
        this._renderers.appendSystem(msg.message || t('Session not found.'));
        this._setReadOnly();
        return;
      }
      if (msg.type !== 'attached') return;
      this.ws.offGlobal(handler);
      // History ops (pagination, search, resume) resolve identity through
      // _getSessionIds/openSpec — nothing addresses the dead server id anymore.
      this.sessionId = viewId;
      this._noteResidentMark(msg);   // r12651 M2: THE RESCUE's answer is a view's — its mark noted before its draw (every window after a hub restart)
      if (msg.messages?.length) this._ofAgent = msg.byAgent === true;
      if (msg.messages?.length) this.loadHistory(msg.messages, msg.totalCount, false, { chatStatus: msg.chatStatus, ownCopy: msg.ownCopy });
      if ((!msg.messages?.length || msg.historyRefused) && !msg.historyNotLoaded) this._sayEmpty(msg);
      if (msg.historyNotLoaded) this._sayHistoryNotLoaded(msg.historyNotLoaded, { info: msg.historyNotLoadedInfo || null });   // row B-422c: never «no messages» for a history the reader refused
      else this._noteCopyStands(msg);
      this._renderers.appendSystem(msg.historyRefused && !msg.messages?.length ? t('The session is no longer running.') : t('The session is no longer running — showing saved history.')); this._rescueNoteSaid = true;   // row B-422c: said again when a re-ask replaces the slab
      this._setReadOnly();
    };
    this.ws.onGlobal(handler);
    const spec = {
      type: 'attach', sessionId: viewId, viewOnly: true, backend, slab: this._attachSlabHint(),
      backendSessionId: bsid, claudeSessionId: legacyIdFor(backend, bsid) ?? undefined,
      host: ids.host || undefined, cwd: ids.cwd || '', name: this.winInfo?.title || '',
    };
    this._viewAttachSpec = spec;   // row B-422c (r1243 item 2): the view's own request, re-sent by itself while its history is not loaded
    this.ws.send({ ...spec, ...askedAgain(this) });
    try { track('event', 'chat-attach-rescued'); } catch {}
    return true;
  }

  // Insert a Resume bar in place of the input area for stopped/view-only/terminated
  // chat windows. Subagent viewers (sub-*) can't be resumed, so they're skipped.
  /** B-882d (主开发 r7701 (3)): THE BAR's SENTENCE FOLLOWS THE LIST — a conversation that stopped while its window was open gets its row
   *  (its kept record lands after the exit) once the bar is drawn; the sidebar's merge asks each ended window again (src/lib/sidebar.js
   *  _mergeAndRender). The same two lines as the bar's own (stoppedWhyFor, endedWaitLine); written only when they changed */
  /** …and that bar's press: one of another device goes on there, never here from a copy, and the press says where. While that device does not answer, or has the conversation no more (`_oldCopy`), there is nothing to go on with there: it is asked once more */
  _resumePress(btn) {
    const there = this._viewSpecNow()?.host, silent = ['silent', 'gone'].includes(this._oldCopy?.why);
    btn.innerHTML = `${UI_ICONS.refresh} <span>${escHtml(this._oldCopy?.why === 'gone' ? t('Try again') : silent ? t('Reconnect to {machine}', { machine: this._renderers._machineName(there) }) : there ? t('Resume on {machine}', { machine: this._renderers._machineName(there) }) : t('Resume this session'))}</span>`;
    btn.title = silent ? '' : t('Resume the session and continue chatting'); btn.onclick = silent ? () => { this._reopenForce = this._askNow = true; this._reloadHistory({ press: true }); } : () => this._resumeAndClose();
  }
  _refreshResumeNote() {
    const note = this._resumeBar && !this._subagentView ? this._resumeBar.querySelector('.chat-resume-note') : null;
    if (!note || note.dataset.sig === undefined) return;   // ONLY the note _showResumeBar drew (the retry, login and account bars keep their own words)
    const spec = this.winInfo?._openSpec || {}, rows = this.app?.sidebar?._allSessions;
    const why = stoppedWhyFor(spec.backend, spec.backendSessionId, rows);
    const waits = endedWaitLine(spec.backend, spec.backendSessionId, rows, when);
    const old = this._oldCopyLine(), sig = `${why}\n${waits}\n${old}`;
    if (note.dataset.sig === sig) return;
    note.textContent = readOnlyNote(why);   // 主开发 r9208 (7): no space after «。» (zh / ja); en keeps its space
    if (why) note.dataset.stopWhy = '1'; else delete note.dataset.stopWhy;
    for (const text of [waits, old]) if (text) { const wl = document.createElement('div'); wl.className = 'chat-resume-waiting'; wl.textContent = text; note.appendChild(wl); }
    note.dataset.sig = sig; const btn = this._resumeBar.querySelector('.chat-resume-btn'); if (btn) this._resumePress(btn);
  }

  /** row B-333c: WHAT THIS WINDOW SHOWS IS WHAT VIBESPACE KEPT → true: its program does not have it now, and there is nothing to resume · 'part': the same, and more was said than is left · 'unsure': nobody can say just now whether it has · 'cannot': the copy cannot be read just now · 'maybe': nor is it known whether there is one · 'none': neither has it · false: its own history. Of none of them is a model, a mode or an outbox known */
  _ownCopyIs(v) {
    const now = v || false, was = this._ownCopy || false; if (now === was) return; this._ownCopy = now; if (now !== 'none') { this._noneLine?.remove(); this._noneLine = null; }
    if (this._statusBar?.element) this._statusBar.element.style.display = now ? 'none' : '';
    if (this._readOnly && (this._resumeBar || was === 'none')) { this._resumeBar?.remove(); this._resumeBar = null; this._showResumeBar(); }   // (of 'none' nothing stands under the window: what comes after it is drawn there again)
  }

  _showResumeBar() {
    if (this._resumeBar || this.sessionId.startsWith('sub-')) return;
    // 主开发 r13382 (lane lg-providers): an ENDED FORK offers no Resume — it never became a conversation of its own and its window still
    // carries the one it was made from, so a Resume here would resume THAT one under the fork's name. Nothing is drawn in its place
    if (this._messages?.some((m) => m && m.noticeKind === 'resume-ended' && m.content?.[0]?.type === 'resume_ended' && m.content[0].fork === true)) return;
    if (this._endedFork || this._forkHold) return;   // 主开发 r13471 / r13614 L2: the window's fact (or its hold) — read before any message is loaded
    const container = this._container;
    if (!container) return;
    if (this._ownCopy === 'none') return;   // (the window says it: `_sayEmpty`)
    if (this._subagentView || this._ownCopy) {
      // Say WHY there is no input instead of offering a Resume that would be
      // wrong (no-silent-state rule) — a note, no button.
      const bar = document.createElement('div');
      bar.className = 'chat-resume-bar chat-subagent-note';
      const note = document.createElement('div');
      note.className = 'chat-resume-note';
      const program = getBackendMeta(this._backendId())?.label || this._backendId();
      note.textContent = this._ownCopy === true ? t('This is a copy that VibeSpace kept: {program} does not have this conversation here now, so you can read it, but not go on with it.', { program })
        : this._ownCopy === 'part' ? t('Only a part of this conversation is left, in a copy that VibeSpace kept: {program} does not have it here now, so you can read it, but not go on with it.', { program })
        : this._ownCopy === 'cannot' ? t('VibeSpace kept a copy of this conversation, but cannot read it just now.')
          : this._ownCopy === 'maybe' ? t('VibeSpace cannot look just now whether it kept a copy of this conversation.')
          : this._ownCopy ? t('What {program} keeps of this conversation cannot be read just now, so you cannot go on with it yet. This is what VibeSpace read of it last.', { program })
            : t('Sub-agent conversation — read-only. It ran inside its parent session; resume the parent to continue.');
      bar.append(note);
      if (this._ownCopy && ![true, 'part'].includes(this._ownCopy)) {   // the one thing to do about it: once its file is read again, the window has its Resume
        const again = document.createElement('button'); again.className = 'chat-resume-btn'; again.innerHTML = `${UI_ICONS.refresh} <span>${escHtml(t('Try again'))}</span>`;
        again.onclick = () => { this._reopenForce = true; this._reloadHistory({ press: true }); }; bar.append(again);
      }
      if (this._statusBar?.element && this._statusBar.element.parentNode === container) container.insertBefore(bar, this._statusBar.element);
      else container.appendChild(bar);
      this._resumeBar = bar;
      return;
    }

    const bar = document.createElement('div');
    bar.className = 'chat-resume-bar';
    const btn = document.createElement('button');
    btn.className = 'chat-resume-btn';
    this._resumePress(btn);

    const note = document.createElement('div');
    note.className = 'chat-resume-note';
    const spec = this.winInfo?._openSpec || {};
    const why = stoppedWhyFor(spec.backend, spec.backendSessionId, this.app?.sidebar?._allSessions);
    note.textContent = readOnlyNote(why);   // 主开发 r9208 (7): no space after «。» (zh / ja); en keeps its space
    if (why) note.dataset.stopWhy = '1';
    // the manager design's piece 7: what waits for it (and why a delivery did not resume it) — the same line as its row
    const waits = endedWaitLine(spec.backend, spec.backendSessionId, this.app?.sidebar?._allSessions, when);
    const old = this._oldCopyLine();   // row B-333c: how old the copy above is
    for (const text of [waits, old]) if (text) { const wl = document.createElement('div'); wl.className = 'chat-resume-waiting'; wl.textContent = text; note.appendChild(wl); }
    note.dataset.sig = `${why}\n${waits}\n${old}`;   // B-882d r7701 (3): what _refreshResumeNote compares

    bar.append(note, btn);
    this.app?.layoutManager?.offerDoor?.(bar, { backend: spec.backend, id: spec.backendSessionId }); // «Resume all N» while the dismissed boot offer's conversations stay stopped (B-6352)
    // Insert before status bar (which is the last child)
    if (this._statusBar?.element && this._statusBar.element.parentNode === container) {
      container.insertBefore(bar, this._statusBar.element);
    } else {
      container.appendChild(bar);
    }
    this._resumeBar = bar;
  }

  // Retry-past-the-breaker bar (2.227.3): the no-transcript breaker is a
  // GUESS ("the CLI looked and didn't find it"), so the user always gets a
  // way through instead of a dead end — no-silent-failure rule, applied to
  // dead-END failures too.
  _showRetryResumeBar(onRetry) {
    if (this._resumeBar) this._resumeBar.remove();
    this._resumeBar = null;
    const container = this._container;
    if (!container) return;
    const bar = document.createElement('div');
    bar.className = 'chat-resume-bar';
    const note = document.createElement('div');
    note.className = 'chat-resume-note';
    note.textContent = t('Resume was paused after a failed attempt — you can try again.');
    const btn = document.createElement('button');
    btn.className = 'chat-resume-btn';
    btn.innerHTML = `${UI_ICONS.refresh || ''} <span>${t('Try resuming anyway')}</span>`;
    // the retry RE-OPENS this window's row itself (session-lifecycle _reopenWin — the window goes as its re-opening, the bar with it):
    // never a close here (lane phone-resume-keeps-layout r3, N1: the close after the retry closed the RESUMED window — 'closed', no window)
    btn.onclick = () => { btn.disabled = true; onRetry?.(); };
    bar.append(note, btn);
    if (this._statusBar?.element && this._statusBar.element.parentNode === container) container.insertBefore(bar, this._statusBar.element);
    else container.appendChild(bar);
    this._resumeBar = bar;
  }

  // ITS OWN RUN STILL STANDS ON THAT MACHINE (row B-a69b, 主开发 r16770): the resume was refused, nothing ended — the two ways in the Resume bar's place
  // (session-lifecycle _runStandsWays: `back` into it as it runs, `end` = its end asked for, then the start as it was asked)
  _showRunStandsBar(ways) {
    if (this._resumeBar) this._resumeBar.remove();
    this._resumeBar = null;
    const container = this._container;
    if (!container) return;
    const bar = runStandsBar(ways);
    if (this._statusBar?.element && this._statusBar.element.parentNode === container) container.insertBefore(bar, this._statusBar.element);
    else container.appendChild(bar);
    this._resumeBar = bar;
  }

  // A refused resume's ONE act as a button over the Resume bar (row B-9f45: «Log in on {host} as “{name}”…»), beside the refusal's own
  // sentence (`why`); the Resume bar stays for the press after it
  _showActBar(act) {
    const container = this._container;
    if (!container || !act) return;
    this._actBar?.remove();
    const bar = document.createElement('div');
    bar.className = 'chat-resume-bar chat-act-bar';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chat-resume-btn held-login-door';
    btn.textContent = act.label;
    btn.onclick = act.run;
    const note = document.createElement('div');
    note.className = 'chat-resume-note';
    note.textContent = act.why || '';
    bar.append(note, btn);
    const before = [this._resumeBar, this._statusBar?.element].find((el) => el && el.parentNode === container) || null;
    container.insertBefore(bar, before);
    bar._of = act.of || null;
    this._actBar = bar;
  }
  /** a sign-in on another machine is done (manage-agents _watchHostLogin; `of` = «machine account»): the act's bar for it goes, and the account bar asks again */
  _signInDone(of) { if (this._actBar && this._actBar._of === of) this._actBar.remove(); this._reaskAccount?.(); }

  // THE HUMANE SIGN-IN CARD in the chat (lane door-signin-card): the session
  // exited not-logged-in — instead of a dead-end «run /login» bar, mount the
  // sign-in card (SignInCard drives the CLI login itself). The waiting message
  // is remembered so ONE press re-sends it once the sign-in lands.
  _showSignInCard() {
    if (this._resumeBar) this._resumeBar.remove();
    this._resumeBar = null;
    const container = this._container;
    if (!container) return;
    this._waitingText = this._waitingTurnText(); // taken AT THE WALL — what was waiting when it hit
    this._waitingOwed = this._awayFromEnd();   // …and by a reader far up once they are back, while the card stands (_atEndAgain)
    if (this._signInCard) { try { this._signInCard.destroy(); } catch { } }
    if (this._signInHost) { try { this._signInHost.remove(); } catch { } }
    const host = document.createElement('div');
    host.className = 'chat-resume-bar chat-signin-host';
    this._signInCard = new SignInCard({
      ws: this.ws,
      hasWaiting: () => !!this._waitingText,
      onResend: () => this._resendWaiting(),
      onAdvanced: () => this._openLoginTerminal(),
      // row B-5e94: a card that a typed /login opened stands beside the box, and can be left; at a wall it stands in the box's place and is the way on
      onLeave: () => this._leaveSignInCard(), canLeave: () => !this._readOnly,
      // a LIVE wall's CLI runs on the login it started with: once signed in with nothing waiting, the conversation
      // restarts on the new one (stop → resume, no message — no turn billed) so the next message is answered
      onConnected: () => { if (this._signinLive && !this._waitingText && !this._waitingOwed) this._resendWaiting(); },   // (owed: once they are back at the end it is known, and asked again)
    });
    this._signInCard.mount(host);
    if (this._statusBar?.element && this._statusBar.element.parentNode === container) container.insertBefore(host, this._statusBar.element);
    else container.appendChild(host);
    this._signInHost = host;
  }

  /** the ✕ of that card: a sign-in that is under way ends with it (SignInCard.destroy), and the person goes on in the box */
  _leaveSignInCard() {
    try { this._signInCard?.destroy(); } catch { } this._signInCard = null; this._signInHost?.remove(); this._signInHost = null;
    this._signinLive = false; this._waitingText = ''; this._waitingOwed = false; this._chatInput?.focus?.();
  }

  // the message the person was waiting on when the login wall hit (re-sent in
  // ONE press after the sign-in lands) — lane door-signin-fixes: ONLY a typed
  // turn nothing answered, an image-attached one's words included, never an
  // older turn; nothing waiting ⇒ '' (the card says «Connected», no re-send).
  // Of a window that ends before the conversation does the last message is an
  // older turn's: nothing is offered.
  _waitingTurnText() { return this._awayFromEnd() ? '' : waitingTurnOf(this._messages || []); }
  // the card for a LOCAL conversation of the harness whose subscriptions the card signs in (its declared oauthUsage row)
  _signinWall() { const ids = this._getSessionIds(); return signinWallOf({ oauthSubscription: capsOf(ids.backend).oauthUsage === true, host: ids.host || null }); }

  // Codex / a remote host (lane door-signin-fixes): the terminal road — the card drives the local Claude login only
  _showLoginBar() {
    if (this._resumeBar) this._resumeBar.remove();
    this._resumeBar = null;
    const container = this._container;
    if (!container) return;

    const bar = document.createElement('div');
    bar.className = 'chat-resume-bar chat-login-bar';

    const note = document.createElement('div');
    note.className = 'chat-resume-note';
    note.textContent = t('Claude CLI is not logged in. Open a terminal to run /login, then retry.');

    const loginBtn = document.createElement('button');
    loginBtn.className = 'chat-resume-btn';
    loginBtn.innerHTML = `${UI_ICONS.wrench} <span>${t('Open Login Terminal')}</span>`;
    loginBtn.onclick = () => this._openLoginTerminal(); // a terminal running the conversation's own CLI (user can /login there)

    const retryBtn = document.createElement('button');
    retryBtn.className = 'chat-resume-btn';
    retryBtn.innerHTML = `${UI_ICONS.refresh} <span>${t('Retry')}</span>`;
    retryBtn.onclick = () => this._resumeAndClose();

    bar.append(note, loginBtn, retryBtn);
    if (this._statusBar?.element && this._statusBar.element.parentNode === container) {
      container.insertBefore(bar, this._statusBar.element);
    } else {
      container.appendChild(bar);
    }
    this._resumeBar = bar;
  }

  // the kept 'advanced' road: open a terminal running claude for a manual /login.
  _openLoginTerminal() {
    const ids = this._getSessionIds();
    const cwd = ids.cwd || this.winInfo?._openSpec?.cwd || '';
    this.app.createSession({ cwd, mode: 'terminal', backend: ids.backend || 'claude' });
  }

  // THE LIVE LOGIN WALL (lane signin-card-real-screen, real 2.1.308): the CLI answers each turn «Not logged in ·
  // Please run /login» and STAYS ALIVE — the death road (`exited` not_logged_in) never came, so the chat showed the
  // CLI's words and no card. The server names the record (signin-model liveWallOf → `signin-wall`); the chat makes
  // it the same wall as a death: the composer hidden, the card (or, Codex / a remote host, the terminal road).
  _onSigninWall(msg) {
    if (msg.reason !== 'not_logged_in' || (this._signinLive && this._signInHost?.isConnected)) return; // every refused turn re-says it: one wall
    this._signinLive = true;
    this._hideTyping();
    this._setReadOnly();
    if (this._signinWall() === 'card') this._showSignInCard();
    else this._showLoginBar();
  }
  // «/login» typed in the chat: the CLI only says it «isn't available in this environment» — open the card instead
  // (Codex / a remote host: false, the CLI's own answer)
  _onSlashLogin() {
    if (this._signinWall() !== 'card') return false;
    this._signinLive = true;
    this._showSignInCard();
    return true;
  }
  // the wall's CLI still runs on the signed-out login: stop it, wait for its exit (the transcript flushed), then go on
  _afterLiveCli(then) {
    const sid = this.sessionId;
    const backendSessionId = this._getSessionIds().backendSessionId || this.winInfo?.backendSessionId || null;
    let done = false;
    const onExit = (m) => { if (m?.type === 'exited' && m.sessionId === sid) setTimeout(go, 400); };
    const go = () => { if (done) return; done = true; try { this.ws.offGlobal(onExit); } catch { } then(); };
    this.ws.onGlobal(onExit);
    this._endedRun = sid;   // 主开发 r15027: this view ends that run to start the conversation again — the re-send names it (once)
    try { this.app.killSession?.(sid, backendSessionId); } catch { }
    setTimeout(go, 15000); // a lost exited must not strand the re-send
  }

  /** row B-34bd: asked before the program is ended and the waiting message is taken: a fork that waits for its first message has no id to be resumed by
   *  (its source's is shown), and a conversation whose fork waits is not resumed. Said; the message stays */
  _resendHeld() {
    if (this.app?._isWaitingFork?.(this.sessionId)) { showToast(t('Session id not known yet — try again after the first reply'), { type: 'error' }); return true; }
    const ids = this._getSessionIds();
    // row B-0848: …or an open terminal runs it: asked, and once that one has ended this same press goes on, with the message (`_standAsked`, until the start that it goes into)
    return !!this.app?._forkHolds?.({ backend: ids.backend || 'claude', id: ids.backendSessionId || this.winInfo?.backendSessionId || null, hostId: ids.host, except: this.sessionId, mode: 'chat', terminals: !this._standAsked, go: (m) => { this._standAsked = true; this._resendWaiting(m && m.openAt); } });
  }

  /** a disposed view never acts: the message it still held is handed back to the person */
  _handBack() {
    const words = this._waitingText; this._waitingText = null; if (words) this.app?._wordsUnsent?.(null, words);
  }

  // ONE press: resume this conversation with the waiting message as its first
  // message (createSession's initialMessage, forwarded through resumeSession).
  // lane signin-card-real-screen: a LIVE wall's CLI is stopped first (resuming beside it = two writers).
  _resendWaiting(at) {   // B-c87d r671: `at` = the start of the press that asked (a sign-in landing presses nothing: unhanded)
    if (at === undefined) at = this.app?._openStartNow?.();
    if (this._disposed) return this._handBack();   // after a wait (r3 N4)
    if (this._endedFork || this._forkHold) return;   // r13471 / r13614 L2
    if (this._resendHeld()) return;
    if (this._signinLive) { this._signinLive = false; this._afterLiveCli(() => { this._resendWaiting(at); }); return; }
    const ids = this._getSessionIds();
    const backend = ids.backend || 'claude';
    const backendSessionId = ids.backendSessionId || this.winInfo?.backendSessionId || null;
    const cwd = ids.cwd || this.winInfo?._openSpec?.cwd || this.winInfo?.cwd || '';
    const text = this._waitingText;
    if (!backendSessionId || !cwd) { showToast(t('Cannot resume from this window — use the session card in the sidebar instead.'), { type: 'error' }); return; }
    this._waitingText = ''; // sent once: a later re-render offers it no more (lane door-signin-fixes)
    if (text) this._chatInput?.letGo?.(text);   // …and never twice: a program that ended before its turn began gave them back into the box
    const ended = this._endedRun; this._endedRun = null;   // r15027: the run _afterLiveCli ended, named once — the new run carries what it had
    const asked = this._standAsked; this._standAsked = false;
    const customName = this.app.sidebar?.getCustomName?.(backendSessionId);
    const name = customName || this.winInfo?.name || this.winInfo?.titleMeta?.name || 'Session';
    this.app.resumeSession(backendSessionId, cwd, name, {
      mode: 'chat', backend, backendSessionId, hostId: ids.host || undefined,
      agentKind: this.winInfo?.titleMeta?.agentKind, agentRole: this.winInfo?.titleMeta?.agentRole,
      agentNickname: this.winInfo?.titleMeta?.agentNickname, sourceKind: this.winInfo?.titleMeta?.sourceKind,
      ...(text ? { initialMessage: text } : {}), openAt: at,
      ...(ended ? { excludeWebuiId: ended, statesAccount: true } : {}),   // r15131: that run ended because its login could not serve — the login signed in now is the account, never the ended run's
      ...(asked ? { standingAsked: true } : {}),
    });
  }

  // The pinned account cannot serve (lane resume-account-door, owner 2026-10-15): the verdict's sentence + its two doors
  // IN THE RESUME BAR — log it in again, or resume on another account (the picker pre-filled, the pool first). An
  // accounts-updated that makes the pin serve again (the re-login finished) turns the bar back into Resume.
  _showAccountRefusalBar(verdict, ids) {
    if (this._resumeBar) this._resumeBar.remove();
    this._resumeBar = null;
    const container = this._container;
    if (!container) return;
    const bar = resumeAccountBar(verdict, {
      backend: ids.backend,
      hostName: ids.hostId ? this.app._hostLabel?.(ids.hostId) || '' : '',
      relogin: (door) => this.app.openResumeAccountDoor?.(door),
      resume: (accountId) => this._resumeAndClose({ accountId }),
      closed: () => ask(),   // an answer that landed under the open picker is drawn now
      switchBilling: (e) => this.app.showBillingSwitcher?.(this.winInfo?.id, e && (e.currentTarget || e.target)),   // r11177 K1: «Switch billing…» is the door
      apart: !ids.hostId && this.app._accounts?.homeStorage?.[ids.backend] === 'other',   // slice 1b: the storage sentence (this machine's window only)
    });
    if (this._statusBar?.element && this._statusBar.element.parentNode === container) container.insertBefore(bar, this._statusBar.element);
    else container.appendChild(bar);
    this._resumeBar = bar;
    const onAccounts = (msg) => { if (msg?.type === 'accounts-updated') ask(); };
    const ask = this._reaskAccount = (hostId) => {   // …and `_signInDone` asks it on that machine's fresh answer; so does any answer of that machine (`hostId`: which one spoke)
      if (!bar.isConnected || this._resumeBar !== bar) { this.ws.offGlobal(onAccounts); return; }
      if (hostId && hostId !== ids.hostId) return;
      const v = this.app._resumeAccountVerdict?.(ids);
      // B-a69b: refused still, and what it says or offers is another thing now (that machine answered) — drawn again, never under a press or an open picker
      if (v && !v.ok && JSON.stringify(v) !== JSON.stringify(verdict) && !barStands(bar)) { this.ws.offGlobal(onAccounts); redrawBar(bar, () => { this._showAccountRefusalBar(v, ids); return this._resumeBar; }); return; }
      if (!v || v.ok) { this.ws.offGlobal(onAccounts); bar.remove(); this._actBar?.remove(); this._resumeBar = null; this._showResumeBar(); }
    };
    this.ws.onGlobal(onAccounts);
  }

  /** This view still shows ITS window — the instance, never the id (lane phone-resume-keeps-layout r3, N4: a window re-made under
   *  the same id — another page's resume rebuilt this dead view live, layout _deadFor — is another window). */
  _ownsWindow() { return !this._disposed && !!this.winInfo && this.app?.wm?.windows?.get?.(this.winInfo.id) === this.winInfo; }

  /** → what the resume answered; `false` = nothing was started (a bar's button lives again) */
  _resumeAndClose({ accountId, asked = false, at = this.app?._openStartNow?.() } = {}) {
    if (this._endedFork || this._forkHold) return;   // 主开发 r13471 / r13614 L2: an ended (or held) fork's window resumes nothing (it would resume the source)
    // B-c87d r558: the open's start is THIS press, read before the account check's wait and handed to the create
    // A DISPOSED VIEW NEVER ACTS (r3 N4): after the account check's wait this view may have lost its window — closed, or re-made
    // under its id as the live session another page resumed: nothing to resume here (the live window is the answer — raised, said)
    if (!this._ownsWindow()) {
      const now = this.app?.wm?.windows?.get?.(this.winInfo?.id);
      if (now) { this.app.wm.focusWindow?.(now.id); showToast(t('Already running — opened the live session instead')); }
      return false;
    }
    const ids = this._getSessionIds();
    const backend = ids.backend || 'claude';
    const backendSessionId = ids.backendSessionId || this.winInfo?.backendSessionId || null;
    const cwd = ids.cwd || this.winInfo?._openSpec?.cwd || this.winInfo?.cwd || '';
    if (!backendSessionId || !cwd) {
      // NEVER a silent no-op (user directive 2026-07-25: every resume failure
      // must reach the frontend — a dead click reads as a VibeSpace bug).
      showToast(t('Cannot resume from this window — session identity is incomplete. Use the session card in the sidebar instead.'), { type: 'error' });
      this.app.sidebar?.refresh?.();
      return false;
    }
    // the pinned account is asked FIRST (lane resume-account-door): a refusal stays in this window, in the bar
    if (!accountId && !asked && this.app.resumeAccountCheck) {
      const q = { backend, backendSessionId, hostId: ids.host || undefined };
      const btn = this._resumeBar?.querySelector?.('.chat-resume-btn');
      if (btn) btn.disabled = true;
      this.app.resumeAccountCheck(q).catch(() => null).then((v) => {
        if (btn) btn.disabled = false;
        if (v && !v.ok) this._showAccountRefusalBar(v, q);
        else this._resumeAndClose({ asked: true, at });
      });
      return;
    }
    const customName = this.app.sidebar?.getCustomName?.(backendSessionId);
    const name = customName || this.winInfo?.name || this.winInfo?.titleMeta?.name || 'Session';
    return this.app.resumeSession(backendSessionId, cwd, name, {
      mode: 'chat',
      backend,
      // THE WINDOW PRESSED IN IS THE ROW (lane phone-resume-keeps-layout r2, N1): resumeSession closes it as its re-opening and the
      // resumed session takes its id — never closed here (a close after the resume closed the RESUMED window: the row went as 'closed')
      fromWin: this.winInfo?.id,
      backendSessionId, openAt: at, // B-c87d r558: the open's start is the press, handed to the create
      // remote sessions resume ON their host — omitting this spawned a LOCAL
      // `claude --resume <remote-id>` (wrong machine, double-writer class)
      hostId: ids.host || undefined,
      agentKind: this.winInfo?.titleMeta?.agentKind,
      agentRole: this.winInfo?.titleMeta?.agentRole,
      agentNickname: this.winInfo?.titleMeta?.agentNickname,
      sourceKind: this.winInfo?.titleMeta?.sourceKind,
      // the bar's account picker: the pick rides this create and is saved as the on-resume account once it spawned
      ...(accountId ? { accountId, onCreateResult: this.app._persistAccountOnCreate?.(`${backend}:${backendSessionId}`, accountId) } : {}),
    });
  }

  // Billing identity chip in the status bar (fed by app.syncSessionIdentity,
  // mobile only — desktop shows the same identity in the window title bar).
  setBillingIdentity(auth, onSwitch) {
    this._statusBar?.setBilling?.(auth, onSwitch);
  }
  // lane door-healthy-chat: the cost chip says whether this conversation's usage is billed (desktop and phone alike)
  setCostBasis(auth) { this._statusBar?.setCostBasis?.(auth); }

  // ── Consecutive thinking/Bash run collapse (chat.collapseRuns) ──
  // Decoration-only pass: adjacent thinking/Bash cards get a "N × …" header
  // and the members hide behind it (any Bash folds immediately, pure-thinking
  // needs ≥2). Nothing is reparented and headers don't match .chat-msg, so
  // virtual-scroll trims, index→element mapping and gap-seek are untouched.
  // HIDDEN cards (empty thinking under chat.hideEmptyThinking, hook cards
  // under chat.showHookCards=false) are TRANSPARENT: they neither count
  // toward the threshold nor break adjacency of the visible cards around
  // them — without this, invisible empty-thinking stubs wedged between real
  // cards silently broke every run. An open search bar expands everything
  // (search reveal must be able to scroll to any member).
  // ── Viewport-anchored mutation (the scroll-jump root fix, 2.111.5) ──
  // scrollHeight-DELTA compensation is mathematically wrong under
  // content-visibility:auto: freshly inserted off-screen elements measure at
  // their ~80px ESTIMATE while trimmed ones had REAL heights, so the delta
  // can even go NEGATIVE — the tracer caught insert-50/trim-50 shrinking
  // scrollHeight by 312px, the compensation clamping scrollTop to 0, and the
  // top sentinel then load-looping at the clamp (the reported 乱跳+翻不回来).
  // Anchor the topmost visible element instead: its offsetTop delta IS the
  // ground truth in the same units the browser scrolls by.
  _withViewportAnchor(fn, leaves = null) {
    this._gapSettle?.flush();   // B-3e8b: a slab's settle pending before this mover measures is the watch's (its own write is its own)
    const list = this._messageList;
    const st = list.scrollTop;
    let el = null, delta = 0;
    // Run headers/footers are DESTROYED and rebuilt by any _updateRuns pass
    // that fn may run — anchoring on one meant a dead anchor and the
    // estimate-skewed delta fallback. Members only get class-toggled: stable.
    const runChrome = (c) => c.classList.contains('chat-run-header') || c.classList.contains('chat-run-footer');
    // …and NEVER the seek sentinel (inc-mubvu3a4-x8sb): in a huge session the
    // list's first child is the 1 px `.chat-gap-sentinel`, so the top-edge
    // branch below anchored on it and every prepend landed at scrollTop 0 —
    // the top of the fresh slab, not the card the reader was looking at.
    const skip = (c) => runChrome(c) || c._isSeekSentinel;
    // THE ANCHOR IS THE FIRST VISIBLE CARD AT OR BELOW THE TOP EDGE, at every
    // scrollTop including 0 (inc-mso818ry: st===0 used to capture NO anchor,
    // so every extendTop from the top landed un-anchored and clamped into the
    // fresh batch). Its offset from the edge is the delta — at the top edge
    // that is the run header / sentinel above it, which lands back where it was.
    for (const c of list.children) {
      if (skip(c) || leaves?.includes(c)) continue;   // `leaves`: cards that `fn` takes away hold nobody's place
      if (c.offsetHeight > 0 && c.offsetTop + c.offsetHeight > st) { el = c; delta = c.offsetTop - st; break; }
    }
    // ALL children content-visibility-collapsed (offsetHeight 0) — their
    // offsetTop is still valid layout truth, so anchor on position alone
    // rather than giving up to the estimate-skewed delta fallback
    if (!el) {
      for (const c of list.children) {
        if (skip(c) || leaves?.includes(c)) continue;
        if (c.offsetTop + c.offsetHeight >= st) { el = c; delta = c.offsetTop - st; break; }
      }
    }
    if (!el && list.children.length) { el = list.children[0]; delta = 0; }
    fn();
    if (el && el.isConnected) {
      let a = el;
      if (a.offsetParent === null) {
        // anchor got FOLDED by a run-collapse pass inside fn (much likelier
        // since 2.213.0 widened the collapsible kinds) — restore on the
        // nearest visible neighbor: the run header sits exactly where the
        // folded content was (same strategy as _updateRuns' own restore)
        let prev = a.previousElementSibling;
        while (prev && prev.offsetParent === null) prev = prev.previousElementSibling;
        let next = null;
        if (!prev) { next = a.nextElementSibling; while (next && next.offsetParent === null) next = next.nextElementSibling; }
        a = prev || next;
        if (a) { this._traceExpect?.('anchor:neighbor'); list.scrollTop = a.offsetTop; return true; }
        this._trace('anchorLost', { why: 'folded-no-neighbor', st: Math.round(st) });
        return false;
      }
      this._traceExpect?.('anchor');
      list.scrollTop = a.offsetTop - delta;
      return true;
    }
    if (el) this._trace('anchorLost', { why: 'removed', st: Math.round(st), delta: Math.round(delta) });
    return false;
  }

  // Scroll tracer v2 (2.264.0, B-21bc — user request: 汇报问题时自动带上).
  // The 2.111.8 removal stubbed these out, which left incident reports BLIND
  // to viewport-jump bugs (B-21bc arrived with zero scroll evidence and even
  // the documented Ctrl+Shift+J dump was dead). Now an ALWAYS-ON in-memory
  // ring: the pre-existing `_trace()` breadcrumbs (extendTop/extendBottom/
  // trim/jump/runsRestore) re-arm for free, plus a coarse scroll sampler
  // below. Positions and op tags only — never message content. The incident
  // reporter ships each chat window's ring tail automatically (snapshot
  // `chatTraces` in incident-recorder.js). Cost: one compare per scroll event
  // + tiny objects in a capped ring.
  _trace(tag, data) {
    const r = this._traceRing || (this._traceRing = []);
    // a monotonic `seq` per entry (verifier r1): a reader that marks a ring
    // INDEX goes blind after the splice below (the gate's "paged but the ring
    // recorded nothing"); marking the seq survives it
    const seq = this._traceSeq = (this._traceSeq || 0) + 1;
    r.push(data ? { t: Date.now(), seq, tag, ...data } : { t: Date.now(), seq, tag });
    if (r.length > 600) r.splice(0, r.length - 400);
  }
  /** WHO WROTE scrollTop LAST (inc-mubvu3a4-x8sb): every programmatic write
   *  stamps its author so the coarse `scroll` sample can tell OUR write from
   *  native anchoring / content growth (`writeAgo`, `by`). Three assignments: the count (B-a7a9) lets the fine trace
   *  tell a scroll event that FOLLOWS a stamped write from one the browser made on its own. */
  _traceExpect(by) { this._lastStWriteAt = Date.now(); this._lastStWriteBy = by || ''; this._stWriteSeq = (this._stWriteSeq || 0) + 1; this._gapSettle?.wrote(by); this._ownWrite?.(); }   // B-3e8b: a stamped writer owns the position it writes (the settle watch re-seeds after it)
  /** THE FINE SCROLL TRACE (lane run-open-jump, B-a7a9 — inc-mvzai8oc-j70t): the coarse sampler below logs only moves
   *  ≥ 400 px, and its `from` is the last LOGGED position, so a capture of «826 → 59 in one event» could not say what
   *  happened in between. For FINE_SCROLL_MS after a person's run toggle or the ↓, EVERY scroll event is kept (st, sh,
   *  ch, the stamped writer since the previous event or 'none', writeAgo, wheelAgo) in a capped ring of its own — the
   *  coarse ring keeps its history; the incident capture ships it as chatTraces[win].fine. An arm opens the window with
   *  a marker holding the geometry at the press. Positions only, never content. */
  _armScrollFine(why) {
    if (!this._messageList) return;
    const now = Date.now(), g = this._geomSeen;
    this._scrollFineUntil = now + FINE_SCROLL_MS;
    this._stWriteSeen = this._stWriteSeq || 0;
    // AT THE PRESS, NO LAYOUT READ (r2): the geometry the scroll handler last saw (its own rAF read), never a live read in
    // the press's task — a recorder must not add a forced layout to the toggle it watches
    pushFine(this._scrollFine || (this._scrollFine = []), { t: now, arm: why, at: 'press', st: g ? g.st : null, sh: g ? g.sh : null, ch: g ? g.ch : null, seenAgo: g ? now - g.t : -1, pin: this._pinned ? 1 : 0 });
  }
  _noteFineScroll(st) {
    const l = this._messageList, now = Date.now();
    pushFine(this._scrollFine || (this._scrollFine = []), fineScrollEntry({ now, st, sh: l.scrollHeight, ch: l.clientHeight,
      writeSeq: this._stWriteSeq, seenSeq: this._stWriteSeen, writeAt: this._lastStWriteAt, writeBy: this._lastStWriteBy, userAt: this._lastUserScrollAt }));
    this._stWriteSeen = this._stWriteSeq || 0;
  }
  _installScrollTracer() {
    let last = 0;
    this._messageList.addEventListener('scroll', () => {
      const st = this._messageList.scrollTop;
      if (Date.now() < (this._scrollFineUntil || 0)) this._noteFineScroll(st); // the 2-s window after a toggle / the ↓ (B-a7a9)
      if (Math.abs(st - last) < 400) return; // coarse: only real moves, not per-frame noise
      this._trace('scroll', {
        from: Math.round(last), to: Math.round(st),
        pin: this._pinned ? 1 : 0,
        // key discriminator for B-21bc: a big move with NO recent user
        // wheel/touch is a programmatic yank
        wheelAgo: this._lastUserScrollAt ? Date.now() - this._lastUserScrollAt : -1,
        writeAgo: this._lastStWriteAt ? Date.now() - this._lastStWriteAt : -1, by: this._lastStWriteBy || '',
      });
      last = st;
    }, { passive: true });
  }

  // Re-render every rendered message in place — for mode toggles that change
  // the per-message DOM STRUCTURE (compact mode builds a different wrapper in
  // wrapMsg at render time). The cards drawn by their file line (.chat-gap-msg)
  // stand in no array of the window: they are redrawn after these, by their own
  // one redraw (chat-view-seek.js _redrawGapCard; 主开发 r16782: a card is a card
  // however it was drawn). Run open/closed memory transfers across the swap.
  _rerenderVisible(reader = this._readsOlder()) {   // every height above them changes: who reads among the older pages keeps the card they read
    if (!this._elements || this._disposed) return;
    const older = [...this._messageList.querySelectorAll(':scope > .chat-gap-msg[data-gap-id]')], many = [];
    for (const [id, oldEl] of [...this._elements]) {
      const msg = oldEl._rawMsg;
      if (!msg || !oldEl.isConnected) continue;
      let newEl = null;
      try {
        switch (msg.role) {
          case 'user': newEl = this._renderers.renderUserMsg(msg); break;
          case 'tool': newEl = this._renderers.renderToolMsg(msg); break;
          case 'assistant': newEl = this._renderers.renderAssistantMsg(msg); break;
          default: { const r = this._renderers.renderSystemMsg(msg); newEl = r?.el || null; break; }
        }
      } catch {}
      if (!newEl) continue;
      this._swapMessageEl(oldEl, newEl, id);
      if (reader && reader.el === oldEl) reader.el = newEl;
    }
    this._swapMany = many;
    for (const g of older) { try { const el = this._redrawGapCard?.(g); if (el && reader && reader.el === g) reader.el = el; } catch { } }
    this._swapMany = null;
    if (many.length) this._reserveFreshHeights(many);
    this._updateRuns();
    if (reader && reader.el.isConnected) {
      const at = this._standsAt(reader.el), d = at.offsetTop - this._messageList.scrollTop - (at === reader.el ? reader.top : Math.max(0, reader.top));
      if (Math.abs(d) >= 1) { this._traceExpect('rerender:reader'); this._messageList.scrollTop += d; }
    }
  }

  /** the card a person reads where an older page's cards stand here, with how far it is from the pane's edge; null: none stands, or the view follows its end */
  _readsOlder() {
    if (!this._elements || this._disposed || !this._messageList.querySelector(':scope > .chat-gap-msg[data-gap-id]')) return null;
    this._gapSettle?.flush();
    return this._pinned ? null : this._gapReaderCard?.() || null;
  }

  /** The pass's VIEWPORT ANCHOR (read before it mutates): the topmost visible element and its distance from the view's top,
   *  and — B-f1f0 (lane needs-card-tail's find on 9de5c902: when that element itself FOLDS, a new turn folding the previous
   *  turn's run, a scrolled reader jumped by its height, 196 px) — the elements below it in the view, each with its own
   *  distance, so the restore can keep one that still shows. Pinned (the tail pin owns the scroll) or at the top ⇒ none.
   *  Run headers / footers are skipped (the pass removes them). → { el, delta, h, below: [[el, delta]…] } | null — `h` its height
   *  (a card a fold COMPACTS keeps showing at another height: chat-channel-compact / chat-machine-compact — the adversarial read) */
  _runsAnchor(list) {
    if (this._pinned || !(list.scrollTop > 0)) return null;
    const st = list.scrollTop, end = st + list.clientHeight;
    // WHILE A SLAB SETTLES ABOVE THE READER the rebuild keeps THE CARD BEING READ still — the settle watch's card (B-3e8b's
    // remainder, 主开发 r3822: the topmost element kept still moved the read card by what the rebuild changed between them);
    // outside a slab's life, or with no card (a navigation forgot it, the list let it go), the topmost element as below (B-f1f0)
    // …and ONLY WHILE THAT CARD IS STILL THE ONE READ (line 960's round, its must: a continuous scroll — a fling, a scroll-bar drag, a
    // smooth page-up — is ONE burst, so the card from before it can lie a viewport away when the rebuild runs; keeping that one moved
    // what the person was looking at; its follow, r4397 (1): a card showing only in the view's lower third is not read either):
    // otherwise the topmost element, the release's rule
    const card = this._gapSettle?.card?.();
    if (card && this._readCardInView(card, st, end)) {
      const out = { el: card, delta: card.offsetTop - st, h: card.offsetHeight, below: [], others: [], read: true };
      for (let el = card.nextElementSibling; el; el = el.nextElementSibling) {
        if (el.classList.contains('chat-run-header') || el.classList.contains('chat-run-footer')) continue;
        if (el.offsetTop >= end) break;
        if (el.offsetHeight > 0) out.below.push([el, el.offsetTop - st]);
      }
      // what stands in view ABOVE the kept card is under the pointer too (B-ef04's stamp, `_runsMovedUnder`; the round's should)
      for (let el = card.previousElementSibling; el; el = el.previousElementSibling) {
        if (el.classList.contains('chat-run-header') || el.classList.contains('chat-run-footer') || el.offsetParent === null) continue;   // a folded member reads 0 by 0: passed (r4397 (4))
        if (el.offsetTop + el.offsetHeight <= st) break;
        if (el.offsetHeight > 0) out.others.push([el, el.offsetTop - st]);
      }
      return out;
    }
    let out = null;
    for (const el of list.children) {
      if (el.classList.contains('chat-run-header') || el.classList.contains('chat-run-footer')) continue;
      if (el.offsetTop + el.offsetHeight <= st) continue;
      if (el.offsetTop >= end) break;
      if (!out) out = { el, delta: el.offsetTop - st, h: el.offsetHeight, below: [] };
      else if (el.offsetHeight > 0) out.below.push([el, el.offsetTop - st]);
    }
    return out;
  }

  /** B-3e8b's remainder, line 960's must and its follow (主开发 r4397 (1)): is the watch's card still THE CARD BEING READ — its top
   *  above the view's lower third, and part of it below the view's top? A card that only shows in the lower third (after an
   *  upward fling a little shorter than a viewport, a sliver at the bottom edge) is not what the person reads: the release's rule.
   *  Not the middle: one notch up puts the card read before it about half a view down (300 px in the 706 px list, measured, with
   *  the rebuild's headers above it) — the remainder's own scene */
  _readCardInView(el, st, end) { return el.offsetTop < st + (end - st) * 2 / 3 && el.offsetTop + el.offsetHeight > st; }

  /** The anchor kept where the reader saw it after the pass. A PROGRAMMATIC FOLD NEVER MOVES A SCROLLED READER (B-f1f0): the
   *  anchor still shows at its height ⇒ it keeps its distance; it FOLDED (display:none) or a fold changed its height (a card the
   *  run compacts) ⇒ the first element below it in the view that still shows keeps ITS distance (what the reader was looking at
   *  stays put; the fold closes above it); nothing below it still shows ⇒ the anchor's own top when it still shows, else as
   *  before: back to its run header (directly above, where the folded content was — a press on it restores the view), forward
   *  only when nothing visible precedes it */
  /** B-ef04 cure: what a pass can change in the view — how many members it folded, cards it compacted, headers it drew (three
   *  counts; a pass that changes none of them and moves no element of the view moved nothing under the pointer) */
  _runsSig(list) {
    return [':scope > .chat-run-collapsed', ':scope > .chat-channel-compact, :scope > .chat-machine-compact', ':scope > .chat-run-header'].map((q) => list.querySelectorAll(q).length).join(',');
  }

  /** B-ef04 cure: did the pass move an element the view showed (its distance changed, or it folded)? — after the restore */
  _runsMovedUnder(list, anchor) {
    if (!anchor) return false;
    return [[anchor.el, anchor.delta], ...anchor.below].concat(anchor.others || []).some(([e, d]) => e.isConnected && (e.offsetParent === null || Math.abs(e.offsetTop - list.scrollTop - d) > 1));
  }

  _runsRestore(list, anchor) {
    if (!anchor || !anchor.el.isConnected) return;
    // (a height change inside the pass is a fold's or a compaction's — the only two things a runs pass does to a card; a later pass
    // that changes a card's height for another reason would also keep the element below still, never the card's top)
    const anchorEl = anchor.el, changed = anchorEl.offsetParent === null || anchorEl.offsetHeight !== anchor.h;
    const keep = changed ? anchor.below.find(([e]) => e.isConnected && e.offsetParent !== null) : null;
    let a = keep ? keep[0] : anchorEl;
    if (!keep) {
      while (a && a.offsetParent === null) a = a.previousElementSibling;
      if (!a) { a = anchorEl; while (a && a.offsetParent === null) a = a.nextElementSibling; }
    }
    if (!a) return;
    const stBefore = list.scrollTop;
    this._traceExpect('runsRestore');
    list.scrollTop = keep ? a.offsetTop - keep[1] : a === anchorEl ? a.offsetTop - anchor.delta : a.offsetTop;
    if (Math.abs(list.scrollTop - stBefore) > 1) { this._listMovedAt = performance.now(); this._trace('runsRestore', { same: a === anchorEl, kept: !!keep, from: Math.round(stBefore), to: Math.round(list.scrollTop), ...(anchor.read ? { read: true } : {}) }); } // (B-ef04: a move of the list)
  }

  _updateRuns() {
    const list = this._messageList;
    if (!list || this._disposed) return;
    const enabled = this.app?.settings?.get('chat.collapseRuns') !== false;
    const searchOpen = this._search?._bar && !this._search._bar.classList.contains('hidden');
    // Viewport anchor: collapsing/expanding runs ABOVE the viewport shifts
    // everything the user is reading — the debounced observer pass lands
    // ~180ms AFTER _extendTop's scroll compensation, so freshly loaded Bash
    // cards folded, the view jumped and the top sentinel re-triggered another
    // load in a loop (real report: 往上翻阅跳动+翻不回来). Keep the topmost
    // visible element fixed across the pass. Skip when pinned (bottom-follow
    // owns the scroll) and skip run headers/footers (removed by the pass).
    this._gapSettle?.flush();   // B-3e8b: a slab's settle pending before the pass measures is the watch's; the pass's own fold/unfold is its own
    const anchor = this._runsAnchor(list), sig0 = this._runsSig(list);
    this._runsMutating = true;
    try {
      list.querySelectorAll(':scope > .chat-run-header, :scope > .chat-run-footer').forEach((h) => h.remove());
      list.querySelectorAll(':scope > .chat-run-collapsed, :scope > .chat-run-member').forEach((el) => el.classList.remove('chat-run-collapsed', 'chat-run-member', 'chat-run-first', 'chat-run-last'));
      list.querySelectorAll(':scope > .chat-machine-compact').forEach((el) => el.classList.remove('chat-machine-compact')); // lane machine-card-compact: re-decided every pass (a card that left its group is whole again)
      list.querySelectorAll(':scope > .chat-channel-compact').forEach((el) => el.classList.remove('chat-channel-compact')); // lane run-fold-channel-compact: likewise (a card whose run left is whole again)
      // run bookkeeping (headers ↔ members ↔ footer) — rebuilt every pass; the
      // floating run bar (_updateRunBar) reads it, never the DOM tree
      this._runs = [];
      this._runBarRun = null;
      if (!enabled || searchOpen) return;
      // ENABLED kinds count as ONE collapsible group — the TUI folds the
      // interleaved think→read→edit→run noise as a single group (user
      // directive; same-kind-only grouping never reached its threshold in
      // real turns). Which kinds participate is configurable since 2.213.0
      // (chat.collapseKinds: thinking/bash/read/write).
      const kindsArr = this.app?.settings?.get('chat.collapseKinds');
      const kinds = new Set(Array.isArray(kindsArr) ? kindsArr : ['note', 'thinking', 'bash', 'read', 'memory', 'mcp', 'agent', 'search', 'image']);
      // per-member classification (also used by flush() for the summary) —
      // the PURE classifier in chat-run-summary.js (semantic collapseKind hint
      // first, claude tool-name map as the fallback; pinned by test-fold-ux)
      const memberKind = (el) => messageKind(el._rawMsg, { toolCard: el.classList.contains('chat-msg-tool-result'), isMemoryPath });
      const kindOf = (el) => {
        if (!el.classList?.contains('chat-msg')) return null;   // a card drawn by its file line folds with its steps as the window's do (主开发 r16782: a card is a card however it was drawn); a sentence of the page's own has no record and stays
        // display:none'd cards are invisible glue — 'skip' (never break a run)
        // B-2adb's follow-up: ONE list of the records a CSS rule hides whole (a chat setting's body class, or always — a superseded
        // record) — the needs cards' (chat-needs-card.js HIDDEN_RECORDS), never a twin kept here
        if (hiddenRecord(el)) return 'skip';
        const m = el._rawMsg;
        if (!m) return null;
        // A card waiting for the user's Allow/Deny (or an AskUserQuestion
        // answer) must stay visible — folding it hides the approval buttons
        // and the turn stalls unnoticed (real report). Returning null also
        // BREAKS the run so the surrounding fold can't swallow it.
        if (m.permission && !m.permission.resolved) return null;
        // …and so must a helper card holding its helper's unanswered ask (lane S1)
        if (hasPendingHelperAsk(m)) return null;
        // …and so must a record holding a For-you card that waits, or one answered elsewhere while its reply box is in use
        // (lane chat-needs-you-card; round 3 — folding the record hid the focused box, and the blur folded it)
        if (el.querySelector(':scope > .cn-cards > :is(.cn-card.cn-open, .cn-card.cn-kept)')) return null;
        // pending/running cards collapse too (user directive — the bottom
        // streaming indicator already shows live activity)
        const mk = memberKind(el);
        // 'lookup' (ToolSearch) rides the MCP toggle — it folds with its
        // neighbours exactly as before, only the summary line is honest now
        return mk && kinds.has(foldToggleFor(mk)) ? 'noise' : null;
      };
      // Collapsed-summary file names: basename, with agent-memory files
      // distinguished as memory/<name> (user ask: 区分项目文件和memory).
      // A codex apply_patch can touch SEVERAL files (input.files, parsed from
      // the patch envelope by the normalizer) — list them all.
      const fileLabelsOf = (el) => {
        const inp = el._rawMsg?.content?.[0]?.input || {};
        const list = Array.isArray(inp.files) && inp.files.length ? inp.files : (inp.file_path ? [inp.file_path] : []);
        return list.map((fp) => {
          const base = String(fp).split('/').pop();
          return isMemoryPath(fp) ? 'memory/' + base : base;
        });
      };
      const kids = [...list.children];
      const built = []; // runs constructed this pass (for pinned auto-refold)
      let run = [];
      let runKind = null;
      const flush = () => {
        // the newest message stays visible — live activity must not vanish
        const members = run; // the newest message collapses too (user directive)
        // A run containing ANY tool card collapses immediately — even a single
        // one (user directive: "看到 bash 直接开始折叠, 无论多少条"; a lone tool
        // card still shrinks several lines → one). Pure-thinking runs need ≥2
        // so a lone thought stays inline.
        // A VibeSpace NOTE folds like a tool card (lane S3): alone it is already
        // one line, and beside the vibespace-status call it asked for the pair is
        // bookkeeping the user never needs open — "default-collapsed".
        const hasTool = members.some((el) => el.classList.contains('chat-msg-tool-result') || el.classList.contains('chat-vs-note'));
        // THE IMAGE MEMBER IS EXEMPT, NOT THE RUN (image-card review round 2, 2026-09-06).
        // An image the owner asked to SEE must not vanish into "1 image read"
        // (2.369.48): 'image' ships ON in chat.collapseKinds and the rule above
        // folds a LONE tool card, so every media card landed collapsed —
        // display:none, so the card was invisible without a click AND its
        // loading="lazy" thumbnail never even fetched. The first cut exempted
        // whole runs made only of image views, which is the RARE shape: in real
        // sessions a media card sits BETWEEN other foldable cards (Bash →
        // Read(png) → Bash), and browser ground truth showed it still
        // display:none inside "2 Bash · 1 image reads". So the exemption is
        // per MEMBER: image cards stay in the run (rail, first/last, sticky
        // mark, summary count, the bar's span) but never join the COLLAPSED
        // set — the fold closes around them. A run with NOTHING left to fold
        // (every member an image) gets no header at all: a fold control that
        // hides nothing is a dead control.
        const inline = new Set(members.filter((el) => memberKind(el) === 'image'));
        if (inline.size === members.length) { run = []; runKind = null; return; }
        // §26 (B-099e): a card the channel WITNESS bound conversations to is exempt the same way — its rows are
        // the jump the owner asked for ("finding the conversation is the slow part"), and a folded card hides them
        for (const el of members) if (el.classList.contains('chat-channel-touched')) inline.add(el);
        // lane peer-card-fold: a FOLDED peer card is already one line (head + preview + Show) — it keeps its fold kind
        // (the run stays joined, the summary counts it) but stays on screen, so its Show is one press away
        for (const el of members) if (el.classList.contains('chat-peer-folded')) inline.add(el);
        // lane machine-card-fold: …but a Machines card folds whole (the run's head says it), and a FAILED one stays on screen —
        // a failure is never hidden inside a closed fold (the head also says "N failed" in the alert style)
        const machineCards = members.map((el) => machineCardOf(el._rawMsg));
        members.forEach((el, i) => { const mc = machineCards[i]; if (mc && mc.failed) inline.add(el); else if (mc) inline.delete(el); });
        if (inline.size === members.length) { run = []; runKind = null; return; }
        // lane run-fold-channel-compact (the owner, 2026-10-20: 「这个地方展开和收起是完全一样的，这是对的吗」 — a run of
        // channel-search Bash cards drew the same open and closed, every card kept WHOLE by the §26 exemption above): a
        // touched member stays on screen but COMPACT while the run is closed — ONE line, its head (the tool + the first
        // words of its command) and its conversation rows as chips (the SAME row buttons, so the jump is one press away),
        // the bodies hidden (_setRunOpen draws .chat-channel-compact; CSS only, nothing re-renders). A fold always changes
        // the height it governs. A folded peer card (already one line), a failed machine card (a failure is never shrunk)
        // and an image (the picture IS the content) keep their forms.
        const linked = new Set(members.filter((el, i) => inline.has(el) && el.classList.contains('chat-channel-touched')
          && !el.classList.contains('chat-peer-folded') && !machineCards[i] && memberKind(el) !== 'image'));
        if (members.length >= (hasTool ? 1 : 2)) {
          const header = document.createElement('div');
          header.className = 'chat-run-header';
          // per-kind counts (only non-zero kinds render) — countKinds zero-fills
          // EVERY kind the classifier can return (an unlisted kind used to count
          // NaN and vanish from the summary, 2.369.34). 'report' (a codex
          // sub-agent's written answer, B-7473) is one of those kinds and lives
          // in RUN_KINDS/SUMMARY_ORDER like every other — never a second map here.
          const memberKinds = members.map(memberKind);
          const byKind = countKinds(memberKinds);
          // single-server runs name the server — "8 MCP (chrome-devtools)";
          // ONLY real mcp__server__tool calls contribute (lookups never do)
          const mcpServers = new Set();
          members.forEach((el, i) => {
            if (memberKinds[i] === 'mcp') { const mp = mcpParts(el._rawMsg?.content?.[0]?.toolName); if (mp) mcpServers.add(mp.server); }
          });
          // Codex multi-agent (B-7473): the collab rows in this run carry the
          // sub-agent traffic. Inbound messages get their OWN count — "5 agent
          // ops" said nothing about a sub-agent having reported back — and the
          // agents named in the run become click-through chips on the header.
          // It is a COUNT, not a card kind (SUMMARY_EXTRAS in chat-run-summary),
          // so it is assigned into byKind and ordered by the one SUMMARY_ORDER.
          const collabRows = [];
          for (const el of members) for (const r of (el._rawMsg?.collab?.rows || [])) collabRows.push(r);
          byKind.subAgentIn = collabRows.filter((r) => r.dir === 'in').length;
          // touched files (user ask: don't lose the paths): writes first with
          // a ✎ mark, then reads; deduped display names, capped at 4 + "+N".
          // memory/<name> marks agent-memory files vs project files.
          const files = [];
          const seenF = new Set();
          for (const wantWrite of [true, false]) {
            members.forEach((el, i) => {
              const k = memberKinds[i];
              if (k !== 'read' && k !== 'write' && k !== 'memory') return;
              const tn = el._rawMsg?.content?.[0]?.toolName;
              // semantic hint covers codex (Patch stamped 'write'); the name
              // check remains for claude/pre-hint messages
              const isW = el._rawMsg?.collapseKind === 'write' || tn === 'Write' || tn === 'Edit' || tn === 'Patch';
              if (isW !== wantWrite) return;
              for (const fl of fileLabelsOf(el)) {
                if (!fl || seenF.has(fl)) continue;
                seenF.add(fl);
                files.push(isW ? '✎ ' + fl : fl);
              }
            });
          }
          const nErr = members.filter((el, i) => isCallError(el._rawMsg) && !machineCards[i]).length; // lane exit-calls-in-history: a failed machine call is counted by the machine part ("N failed"), never twice; B-1b6a: a skipped or stopped call is no error
          const open = members.some((el) => el._rawMsg?.status === 'pending' || el._rawMsg?.status === 'streaming'), running = open && !this._cards;   // (the file does not say whether a call runs or waits)
          // LIVE SUB-AGENT TRAFFIC (2026-09-07): the run's whole traffic — how
          // many agents, how many events, and while the burst is still growing
          // how long ago the last one arrived. Composed by the PURE collab
          // module, POSITIONED by the ONE summary composer, and captured as a
          // closure so the per-second ticker can re-ask for a fresh `now`
          // without a second count anywhere.
          const collabStats = collabTrafficStats({ rows: collabRows });
          const liveCollabEl = this._elements.get(this._liveCollabId());
          const notes = members.filter((el, i) => memberKinds[i] === 'note').map((el) => assistantNoteOf(el._rawMsg)?.what || 'note');
          const machinePart = machineRunPart({ cards: machineCards, running, time: (ms) => when(ms), span: (a, b) => stampSpan(a, b) }, t); // lane machine-card-fold: "WIN-DESK1 · 6 commands run · … · 19:39–19:42"
          if (machinePart && machinePart.failed) header.classList.add('chat-run-alert');
          // lane machine-card-compact: inside a group of ≥ 2 Machines cards the head names the machine, so each card there is ONE
          // line (chat-renderers _machineLine; a failed one too, on screen while the group is closed); a lone card stays whole
          const compact = machineCompact(machineCards);
          members.forEach((el, i) => { if (machineCards[i]) el.classList.toggle('chat-machine-compact', compact || machineCards[i].verb === 'info'); }); // lane exit-calls-in-history: a lookup (list / runs / use / url) is always the one row
          // lane chat-proposal-card: the proposals the run's calls filed — each call row's keyed box says its count
          const proposals = { n: 0, awaiting: 0 };
          for (const el of members) { const pb = el.querySelector('.chat-chan-props'); if (pb) { proposals.n += Number(pb.dataset.n) || 0; proposals.awaiting += Number(pb.dataset.awaiting) || 0; } }
          const mkLabel = ({ now = Date.now(), live = false, time = true } = {}) => runSummaryLabel({
            byKind, mcpServers, files, nErr, running, notes, noResult: open && !running, machinePart: machinePart ? machinePart.text : '',
            linked: linked.size, // lane run-fold-channel-compact: "· 4 条带会话入口" — what the closed fold keeps on screen
            proposals, // lane chat-proposal-card: "· 1 条提案待批准" — the cards its calls filed (channel-outbox chatProposalCards)
            machineTime: time && machinePart ? machinePart.time : '', // lane machine-card-compact: the span closes the label (the head draws it apart)
            collabPart: collabRunPart(collabStats, { now, live, t }),
          }, t);
          const collabLive = !!liveCollabEl && members.includes(liveCollabEl);
          const label = mkLabel({ live: collabLive });
          // "3 sub-agents: water_research, interior_research" (B-7473) — the same
          // click-through as the rows themselves (the header's own onclick
          // toggles the run, so each name stops propagation). Identity = the
          // row's agentPath, which the normalizer normalises to an absolute
          // path for EVERY direction (round-5: bare target vs '/root/x' showed
          // one agent as two chips).
          const agents = [];
          for (const r of collabRows) {
            const p = r.agentPath || r.target || '';
            if (!p || agents.some((a) => a.path === p)) continue;
            agents.push({ path: p, name: r.agentName || p.split('/').filter(Boolean).pop() || p, threadId: r.threadId || '' });
          }
          // The COUNT ("3 sub-agents · 47 messages · last 4s ago") now lives in
          // the label, so the floating run bar and the footer carry it too;
          // what stays here is the part a label cannot hold — the clickable
          // chips. Saying "3 sub-agents" twice on one line was the alternative.
          // ` · ` before the chips (2026-09-07 r2): moving the count into the
          // label dropped the colon that used to introduce the names, and the
          // header read "2 sub-agent events water_research" as one phrase.
          // The chips are a separate segment and must LOOK like one.
          const agentsHtml = agents.length
            ? `${label ? ' · ' : ' '}<span class="chat-run-agents">${agents.slice(0, 4).map((a) => `<span class="chat-collab-name" role="link" tabindex="0" data-agent-path="${escHtml(a.path)}"${a.threadId ? ` data-thread-id="${escHtml(a.threadId)}"` : ''}>${escHtml(a.name)}</span>`).join(', ')}${agents.length > 4 ? `, +${agents.length - 4}` : ''}</span>`
            : '';
          // lane machine-card-compact: a machine run's time span is its OWN span that never shrinks — at 390 px the counts are
          // cut, never the time (the footer and the run bar keep the whole label)
          const headTime = machinePart && machinePart.time ? machinePart.time : '';
          const headText = headTime ? mkLabel({ live: collabLive, time: false }) : label;
          header.innerHTML = `<span class="chat-run-arrow" aria-hidden="true">▸</span><span class="chat-run-label">${escHtml(headText)}</span>${headTime ? `<span class="chat-run-time">· ${escHtml(headTime)}</span>` : ''}${agentsHtml}`;
          for (const nameEl of header.querySelectorAll('.chat-collab-name')) {
            nameEl.onclick = (ev) => {
              ev.stopPropagation();
              this._openCollabAgent({ agentPath: nameEl.dataset.agentPath || '', threadId: nameEl.dataset.threadId || '' });
            };
          }
          const rec = { header, members, inline, footer: null, label, open: false, mkLabel, collabStats, _collabWasLive: collabLive };
          rec.headTime = headTime; // lane machine-card-compact: the live label refresh keeps the head's time in its own span
          rec.linked = linked; // lane run-fold-channel-compact: _setRunOpen draws these one line while the run is closed
          // Rebuilds happen on every list mutation — remember runs the user
          // opened so a new message doesn't re-collapse what they're reading.
          // Keyed by ANY member, not just the first: scroll-up pagination
          // prepends older members onto an existing run, changing its first
          // element — a first-member-only key re-collapsed the run the user
          // was reading on every _extendTop (real report).
          const wasOpen = members.some((el) => this._runExpanded.has(el));
          header.onclick = () => this._setRunOpen(rec, !rec.open);
          this._axBornAt?.(header, members[0]);
          list.insertBefore(header, members[0]);
          this._setRunOpen(rec, wasOpen);
          built.push(rec);
        }
        run = []; runKind = null;
      };
      // THE split is PURE (chat-run-summary splitRuns): a null kind ends a run, a hidden card ('skip') is transparent, and
      // a Machines card of ANOTHER machine starts a new run (lane machine-card-fold)
      for (const r of splitRuns(kids, kindOf, (el) => machineCardOf(el._rawMsg)?.machine || null)) { run = r; runKind = 'noise'; flush(); }
      // While PINNED (following live output) only the LAST run keeps an
      // opened state: a run expanded to watch one command's output used to
      // inherit the open flag as it grew and stayed expanded FOREVER (user
      // report: 一部分没折叠). Moving on re-folds it; reading history
      // (unpinned) never auto-collapses anything.
      if (this._pinned && built.length > 1) {
        for (const r of built.slice(0, -1)) {
          if (!r.open) continue;
          // …EXCEPT a run the user just opened on purpose (it was already a
          // non-last run when they clicked): _setRunOpen's footer insert is a
          // childList mutation, so before 2026-09-06 the click scheduled a
          // pass and this line closed the run the click had opened ~180ms
          // later — every non-last header was a no-op while pinned (measured
          // in headless chrome: open → [false] at t+320ms). An INHERITED open
          // flag (the live tail grew past the run the user was watching) has
          // no sticky mark and still re-folds — that is what this rule is for.
          if (r.members.some((el) => this._runStickyOpen.has(el))) continue;
          this._setRunOpen(r, false);
        }
      }
      this._runs = built;
    } finally {
      this._runsMutating = false;
      this._runsRestore(list, anchor);
      if (this._runsSig(list) !== sig0 || this._runsMovedUnder(list, anchor)) this._listMovedAt = performance.now(); // B-ef04 cure: only a pass that MOVED what stands in the view stamps (a fold, a compacted card, a header) — never every pass
      // Drain OUR OWN mutation records: the observer callback is delivered at
      // a microtask checkpoint AFTER this finally resets _runsMutating, so the
      // flag alone never suppressed self-triggering — every pass scheduled
      // another identical pass in a permanent 180ms rebuild loop
      // (review-confirmed, pre-existing). Nothing else mutates the list
      // synchronously between our pass and this drain.
      this._runsObserver?.takeRecords();
      this._scheduleRunBar();
      this._scheduleAxSync('fold'); // a fold pass moves cards (display:none members sit at their header): the band is re-derived after it
    }
  }

  // ── Expanded-run legibility (2.369.37, owner: an expanded run taller than
  // a screen was indistinguishable from loose cards, and re-collapsing meant
  // scrolling back up to find the summary line). Three affordances, all on
  // top of the FLAT list (members stay direct .chat-msg children — virtual
  // scroll, trims, minimap, search and the seek machinery select
  // ':scope > .chat-msg'; nothing is ever wrapped):
  //  (i)  GROUPING RAIL — members of an OPEN run carry .chat-run-member
  //       (+ .chat-run-first/.chat-run-last): accent rail + tint (chat.css).
  //  (ii) FLOATING RUN BAR — .chat-run-bar, ONE element per ChatView on the
  //       .chat-view container (NOT a list child — an in-flow row would be
  //       picked up by _withViewportAnchor / trims / the insert reference).
  //       Shown while an open run's header is above the viewport and its
  //       footer is still at/below the top edge. Computed in the scroll rAF
  //       (_updateRunBar) off _runs; never pages.
  //  (iii) BOTTOM COLLAPSE LINE — .chat-run-footer after the last member of
  //       an open run; same non-.chat-msg family as the header (removed and
  //       re-inserted by every _updateRuns pass, invisible to counts/trims).
  // Collapsed runs show none of these. Esc is NOT bound (data-popover owns it).
  /** lane peer-card-fold: a peer card's Show / Hide, recorded by message id (bounded — the oldest open id goes
   *  first past 500). A re-render that builds the card already open reports the same state: a no-op. */
  _setPeerOpen(id, open, el) {
    if (!id || !!open === this._peerOpen.has(id)) return;
    if (!open) { this._peerOpen.delete(id); return; }
    this._peerOpen.add(id);
    if (this._peerOpen.size > 500) this._peerOpen.delete(this._peerOpen.values().next().value);
    // Show on a card inside a FOLDED run opens the run, then the card: one press and the message is read in place,
    // its neighbours back in order around it (a deliberate open — _setRunOpen marks it sticky outside a pass)
    const run = el && this._runs?.find((r) => !r.open && r.members?.includes(el));
    if (run) this._setRunOpen(run, true);
  }

  /** lane run-fold-channel-compact: a compact card's one-line head names what ran — "Bash" alone never said which search.
   *  ONE muted span appended to the card's own head, once per card element (textContent: the command is the agent's
   *  text), drawn only while the card is compact (chat.css); a re-rendered card is a new element and gets its own. */
  _compactHead(el) {
    const head = el.querySelector('.chat-tool-use > .chat-tool-label');
    if (!head || head.querySelector(':scope > .chat-channel-compact-cmd')) return;
    const words = commandHeadWords(agentCommandText(el._rawMsg?.content?.[0]?.input));
    if (!words) return;
    const s = document.createElement('span');
    s.className = 'chat-channel-compact-cmd';
    s.textContent = words;
    head.appendChild(s);
  }

  _setRunOpen(run, open) {
    if (!run?.header) return;
    if (!this._runsMutating) this._armScrollFine(open ? 'runOpen' : 'runClose'); // B-a7a9: every scroll event for 2 s after a toggle outside a pass — armed BEFORE the toggle (r2)
    if (!this._runsMutating) { this._gapSettle?.flush?.(); this._gapSettle?.wrote?.('runToggle'); }   // the person's own change of height, while an older page still settles: it answers for itself, or the steps just opened were taken for rows that grew above and scrolled away
    run.open = !!open;
    run.header.classList.toggle('open', run.open);
    const n = run.members.length;
    run.members.forEach((el, i) => {
      if (run.open) this._runExpanded.add(el); else this._runExpanded.delete(el);
      // an INLINE member (an image view — image-card review round 2) is a member of the run for
      // every other purpose but never of the collapsed set: the owner asked to
      // see the picture without a click, and display:none also means its
      // loading="lazy" thumbnail never fetches
      el.classList.toggle('chat-run-collapsed', !run.open && !run.inline?.has(el));
      // lane run-fold-channel-compact: …and a LINKED inline member (channel rows) is one line while the run is closed
      const cc = !run.open && !!run.linked?.has(el);
      if (cc) this._compactHead(el);
      el.classList.toggle('chat-channel-compact', cc);
      el.classList.toggle('chat-run-member', run.open);
      el.classList.toggle('chat-run-first', run.open && i === 0);
      el.classList.toggle('chat-run-last', run.open && i === n - 1);
    });
    // The footer is a LIST CHILD, so inserting/removing it is a childList
    // mutation. Inside a pass _runsMutating already covers that; a USER CLICK
    // is not a pass, so the record scheduled ANOTHER pass — and while pinned
    // that pass's auto-refold closed the run the click had just opened. Hide
    // our own mutation exactly the way a pass drains its own records (the
    // flag alone never suppressed anything: the observer callback is
    // delivered at a microtask checkpoint, long after the flag is back to
    // false). Drain only when we really mutated, so an unrelated pending
    // record is never swallowed with it.
    const outsidePass = !this._runsMutating;
    let mutated = false;
    if (outsidePass) this._runsMutating = true;
    try {
      if (run.open) {
        if (!run.footer) {
          const f = document.createElement('div');
          f.className = 'chat-run-footer';
          f.innerHTML = `<span class="chat-run-arrow" aria-hidden="true">${UI_ICONS.chevronUp}</span><span class="chat-run-label">${escHtml(t('Collapse'))} · ${escHtml(run.label)}</span>`;
          f.onclick = () => this._collapseRunTo(run);
          this._axBornAt?.(f, run.members[n - 1]);
          run.footer = f;
        }
        const last = run.members[n - 1];
        if (last?.parentNode === this._messageList && run.footer.previousSibling !== last) {
          this._messageList.insertBefore(run.footer, last.nextSibling);
          mutated = true;
        }
      } else if (run.footer?.isConnected) {
        run.footer.remove();
        mutated = true;
      }
    } finally {
      if (outsidePass) {
        this._runsMutating = false;
        if (mutated) this._runsObserver?.takeRecords();
      }
    }
    // A deliberate toggle on a run that is NOT the live tail means "I am
    // reading this" — remember it so the pinned auto-refold spares it, and
    // forget it the moment the user collapses it again. Opening the LAST run
    // is the live-watching case the auto-refold exists for (2.227.x
    // "一部分没折叠": a run expanded to watch one command's output
    // used to stay expanded forever once the tail moved on), so it stays
    // inherited-open and re-folds when it stops being last.
    if (outsidePass) {
      const isLast = this._runs?.length ? this._runs[this._runs.length - 1] === run : false;
      const sticky = run.open && !isLast;
      for (const el of run.members) { if (sticky) this._runStickyOpen.add(el); else this._runStickyOpen.delete(el); }
      // A person's toggle while PINNED keeps the pin (the owner, 13:21:59 — test-chat-scroll ⑪): the view goes back to
      // the live bottom in the SAME task, whatever the browser's scroll anchoring did to scrollTop when the run grew or
      // shrank, so the scroll event that follows reads at-bottom. Without it the unpin was a matter of geometry: an
      // 11 px shorter list (the composer's «Enter queues» hint while a turn streams, lane claude-wrapper-queue) moved
      // the anchor and the press read as «scrolled away».
      if (this._pinned) this._scrollToBottom();
    }
    this._scheduleRunBar();
  }

  // Land the viewport on a run's header — ABSOLUTE (the 2.229.1 lesson: delta
  // math fights native scroll anchoring). Muted for the scroll handler so the
  // landing can neither re-pin nor page (_extendTop's intent gates read the
  // list's own input stamps; the bar/footer live outside the list). Pin state
  // follows the landing honestly.
  _landOnHeader(run) {
    const list = this._messageList;
    if (!run?.header?.isConnected || !list) return;
    // the floating run bar and the run footer live on this._container, so this
    // landing reaches the list only as a scrollTop write — a navigation (round-2
    // verifier's MAJOR): a bottom-follow chain loses to it now; its stamp waits
    // for where it lands (THE RULE, below — lane needs-card-tail r9)
    this._cancelForcedScroll('runBar');
    this._programmaticScroll = true;
    clearTimeout(this._jumpGuardTimer);
    this._jumpGuardTimer = setTimeout(() => { this._programmaticScroll = false; }, 400);
    this._traceExpect('landOnHeader');
    list.scrollTop = run.header.offsetTop;
    this._lastStructuralAt = Date.now(); this._lastStructuralDir = null;
    const atBottom = this._atLiveTail(list.scrollTop, list.scrollHeight, list.clientHeight); // the DOM edge is not the tail (inc-mubvu3a4-x8sb)
    // THE RULE (lane needs-card-tail r9 — r8's, for a press that keeps the tail): a landing AT the live tail keeps it, its
    // stamp alone (_noteTailPress — the resume repair left armed); one off it is the reader's position and ends the repair
    // (_noteUserNav). r8 and every tree before ended it on both: a collapse from the bar that landed at the tail within
    // 2.8 s of the window being shown again was stranded 3637 px up by the resume's own displacement. A KEEPS-DOOR OUTSIDE
    // THE LIST ENDS THE SETTLE WINDOW (r10 — the ↓'s rule; the list's own clicks end it through _noteUserInput, the bar
    // lives on the container): the repair kept, the window closed — r9 left it open, and in a window that had no repair
    // (unpinned when hidden: no snapshot, no re-tail) the re-measure's displacement was skipped, pinned 3637 px up, ↓ hidden
    if (atBottom) { this._noteTailPress('runBar'); this._resumeSettleUntil = 0; } else this._noteUserNav('runBar');
    this._setPinned(atBottom, 'runLand'); // the landing decides, honestly — at the live tail it stays pinned (inc-mvl02dkn-gop0: NaN bounds made every run-bar landing an unpin)
    this._trace('runLand', { st: Math.round(list.scrollTop), pin: this._pinned ? 1 : 0 });
    this._scheduleRunBar();
  }

  // Collapse from the bar/footer (header OFF-screen): fold, then land on the
  // header so the user keeps their place — the header takes exactly the spot
  // the bar occupied.
  _collapseRunTo(run) {
    if (!run?.header?.isConnected) return;
    this._setRunOpen(run, false);
    this._landOnHeader(run);
  }

  _ensureRunBar() {
    if (this._runBar) return this._runBar;
    const bar = document.createElement('div');
    bar.className = 'chat-run-bar hidden';
    bar.innerHTML = `<span class="chat-run-bar-label"></span>`
      + `<button type="button" class="chat-run-bar-btn chat-run-bar-top" title="${escHtml(t('Jump to top of run'))}">${UI_ICONS.arrowUpToLine}</button>`
      + `<button type="button" class="chat-run-bar-btn chat-run-bar-collapse" title="${escHtml(t('Collapse run'))}">${UI_ICONS.chevronUp}</button>`;
    bar.querySelector('.chat-run-bar-top').onclick = (e) => { e.stopPropagation(); if (this._runBarRun) this._landOnHeader(this._runBarRun); };
    // the whole bar collapses (touch: a tap anywhere on it — no Esc chord)
    bar.onclick = () => { if (this._runBarRun) this._collapseRunTo(this._runBarRun); };
    this._container.appendChild(bar);
    this._runBar = bar;
    return bar;
  }

  _scheduleRunBar() {
    if (this._runBarRaf || this._disposed) return;
    this._runBarRaf = requestAnimationFrame(() => {
      this._runBarRaf = null;
      if (this._disposed) return;
      this._updateRunBar(this._messageList.scrollTop);
    });
  }

  // Floating-bar state for THIS frame. Called from the rAF-coalesced scroll
  // path with the frame's already-read scrollTop; header/footer offsets are
  // read in the same layout pass (no writes in between), the current open
  // run is cached and re-checked first. Makes NO paging/pin decision.
  _updateRunBar(scrollTop) {
    const runs = this._runs;
    let hit = null;
    if (!this._suspended && runs?.length) {
      const bottomOf = (r) => {
        if (r.footer?.isConnected) return r.footer.offsetTop + r.footer.offsetHeight;
        for (let i = r.members.length - 1; i >= 0; i--) { const m = r.members[i]; if (m.isConnected) return m.offsetTop + m.offsetHeight; }
        return r.header.offsetTop + r.header.offsetHeight;
      };
      const covers = (r) => r.open && r.header.isConnected && r.header.offsetTop < scrollTop - 1 && bottomOf(r) > scrollTop;
      if (this._runBarRun && runs.includes(this._runBarRun) && covers(this._runBarRun)) hit = this._runBarRun;
      else hit = runs.find(covers) || null;
    }
    this._runBarRun = hit;
    if (!hit) {
      if (this._runBar && !this._runBar.classList.contains('hidden')) { this._runBar.classList.add('hidden'); this._container.classList.remove('chat-run-bar-on'); }
      return;
    }
    const bar = this._ensureRunBar();
    if (bar._label !== hit.label) { bar._label = hit.label; bar.querySelector('.chat-run-bar-label').textContent = hit.label; }
    // pin to the message list's top edge (the search bar sits above the list
    // in-flow; the list may not start at the container's top)
    const top = this._messageList.offsetTop;
    if (bar._top !== top) { bar._top = top; bar.style.top = top + 'px'; }
    if (bar.classList.contains('hidden')) { bar.classList.remove('hidden'); this._container.classList.add('chat-run-bar-on'); }
  }

  dispose() {
    this._statusBar?.dispose?.();
    clearTimeout(this._rewindAnswerTimer); this._rewindCancel?.(); // B-437e: a closed view says nothing about a rewind
    const kept = this._chatInput?.keptWaiting?.() || []; if (kept.length) { try { this.ws.send({ type: 'sends-let-go', sessionId: this.sessionId, ids: kept }); } catch { } }   // what waits in the hub, and this box alone kept the words of
    this._endForkHoldListeners();   // 主开发 r13622 P1: a held window's two listeners end with it
    this._endKeptView?.(); // B-437e U3 (r2372 (2)): «Checking the files…» and the strip's size watcher end with the view
    clearTimeout(this._followOwed);
    clearTimeout(this._placeTimer); this._reloadWord?.(); this._placeAwaitsPage?.();   // no place is written of a closed view, and no row; nor does it wait for the page to be looked at
    clearTimeout(this._historyReaskTimer); this._historyReaskTimer = null; try { this._historyAskCancel?.(); this._historyReloadCancel?.(); this._historyReadyOff?.(); } catch { }   // row B-422c: a closed view asks nothing again
    try { this._outboxOff?.(); } catch { } // lane outbox-session-chip: the chip stops hearing the outbox feed
    try { this._needsCards?.stop(); } catch { } // lane chat-needs-you-card
    this._unNamed?.(); this._unAnswered?.();   // …and no card of it hears the list any more, nor what a lead answered
    try { this._signInCard?.destroy(); } catch { } // lane door-signin-card
    try { this._sayShown(false); } catch { } this._disposedSaid = true;   // C2: a closed window is not shown — said once, then nothing more
    this._disposed = true;
    this._connNotice?.dispose();
    try { this.app?._reconnectQueue?.cancel(this); } catch { } // a disposed view never takes its reconnect slot (perf ⑤b)
    try { this._cvReleaseIO?.disconnect(); } catch { }
    try { this._cvSlabIO?.disconnect(); } catch { }
    try { this._seatRo?.disconnect(); } catch { } this._seatRo = null;   // 主开发 r8097 (5): the observer on the «not loaded» line ends with the view
    try { this._stopGapSettle?.('disposed'); } catch { }   // 主开发 r2251: no observer outlives the view
    this._endLateWaits?.();   // …nor the waits of a page to be put right (主开发 r18081)
    // B-360d (A) r1374: a HISTORY window (its id `view-…`) tells the server it is gone, so its tail's hold ends with it
    try { const vid = this._viewHoldId || (String(this.sessionId || '').startsWith('view-') ? this.sessionId : null); if (vid) this.ws?.send?.({ type: 'view-close', sessionId: vid }); } catch { }
    try { this._clearAttachHold(); } catch { }   // B-a26e: a closed view's attach hold ends (its timer, its queue slot, its line)
    try { this._cycleOff?.(); } catch { } this._cycleOff = null;   // 主开发 r4857: …and its live cycle's handler, at once
    LIVE_CHAT_VIEWS.delete(this);
    // The keybinding is signal-bound to the WINDOW, but a view can be replaced
    // while its window lives on — an orphaned binding would keep answering the
    // chord for a disposed view.
    try { this._steerKeyDispose?.(); } catch { }
    this._steerKeyDispose = null;
    try { this._holdKeyDispose?.(); } catch { }
    this._holdKeyDispose = null;
    this._clearPendingSteers();
    if (this._resetTimer) { clearTimeout(this._resetTimer); this._resetTimer = null; } // a pending rebuild dies with the view (B-63f1 ②)
    this._resetPending = null; this._resetQueue = null; this._resetOverflow = false; this._dropPicture?.();
    if (this._blankProbe) { clearTimeout(this._blankProbe); this._blankProbe = null; }
    if (this._autoFillT1) { clearTimeout(this._autoFillT1); this._autoFillT1 = null; }
    if (this._autoFillT2) { clearTimeout(this._autoFillT2); this._autoFillT2 = null; }
    if (this._runsObserver) { this._runsObserver.disconnect(); this._runsObserver = null; }
    this._endKeeper?.dispose(); this._endKeeper = null;
    if (this._searchBarObserver) { this._searchBarObserver.disconnect(); this._searchBarObserver = null; }
    if (this._searchBarRo) { try { this._searchBarRo.disconnect(); } catch { } this._searchBarRo = null; }   // r9687 (d)
    if (this._runsTimer) { clearTimeout(this._runsTimer); this._runsTimer = null; }
    if (this._endPutTimer) this._endPutBack(null, true);   // a window that is closed meanwhile: said now
    if (this._runBarRaf) { cancelAnimationFrame(this._runBarRaf); this._runBarRaf = null; }
    if (this._axSyncTimer) { clearTimeout(this._axSyncTimer); this._axSyncTimer = null; } // teardown removes no attribute — the list is gone with the view
    if (this._axSettleTimer) { clearTimeout(this._axSettleTimer); this._axSettleTimer = null; }
    this._stopCollabTick();
    if (this._endWithWindow) { this.winInfo?._listenerCtl?.signal.removeEventListener('abort', this._endWithWindow); this._endWithWindow = null; }
    if (this._queueChipRaf && this._queueChipRaf !== -1) { try { cancelAnimationFrame(this._queueChipRaf); } catch { } this._queueChipRaf = 0; }
    this._clearResumeRetail();
    if (this._endPointerPress) {
      // belt and braces: winInfo._listenerCtl aborts these on window close, but
      // a view can also be disposed while its window lives on (tab swap, view
      // replacement) and these are WINDOW-scoped listeners holding the view.
      window.removeEventListener('pointerup', this._endPointerPress);
      window.removeEventListener('pointercancel', this._endPointerPress);
      this._endPointerPress = null;
    }
    if (this._traceWatchTimer) { clearInterval(this._traceWatchTimer); this._traceWatchTimer = null; }
    if (this._stallWatch) { clearInterval(this._stallWatch); this._stallWatch = null; }
    if (this._sleepTicker) { clearInterval(this._sleepTicker); this._sleepTicker = null; }
    if (this._readOnlyPollTimer) clearTimeout(this._readOnlyPollTimer);
    this._browserTrace?.dispose(); this._browserTrace = null;
    this._channelTouches?.dispose(); this._channelTouches = null;
    this._chipsOwed = null; // B-360d: a view closed while hidden asks nothing it owed
    this.ws.offGlobal(this._handler);
    this.ws.offStateChange(this._stateHandler);
    for (const [key, fn] of this._settingsListeners || []) this.app.settings?.off(key, fn);
    this._settingsListeners = [];
    if (this._chatInput) this._chatInput.dispose();
    if (this._chatMinimap) this._chatMinimap.dispose();
    if (this._search) this._search.dispose();
    if (this._gapObserver) { this._gapObserver.disconnect(); this._gapObserver = null; }
    if (this._dropHideTimer) { clearTimeout(this._dropHideTimer); this._dropHideTimer = null; }
    if (this._historyStatusTimer) { clearTimeout(this._historyStatusTimer); this._historyStatusTimer = null; }
    if (this._asksTimer) { clearTimeout(this._asksTimer); this._asksTimer = null; }
  }
}

export { ChatView, isScopedRefusal, REKEY_PAGE };

// Gap-seek (huge-JSONL continuous scroll) methods live in their own module.
installChatSeek(ChatView);
installChatPlace(ChatView);
installChatPicture(ChatView);
installChatFloor(ChatView);
installChatCleared(ChatView);
Object.assign(ChatView.prototype, chatSaid);   // the talk alone, in the place of the list
