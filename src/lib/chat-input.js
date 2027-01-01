import { escHtml, saveDraft as storeDraft, loadDraft, clearDraft, getStateSync, showContextMenu, showToast, uploadFilesBatched, postWithProgress, placeToastsSoon, showImageOverlay, onOutsidePress, isTouchDevice } from './utils.js';
import { startProgress, record as recordUploadBytes, resend as resendUploadBytes, pause as pauseUpload, filesDone as uploadFilesDone, view as uploadView } from '../upload-progress.js';   // B-bf17: the upload's line, ONE model
import { uploadLineWords, lineTicker } from './upload-line.js';
import { resumeRoad, uploadMark, askLanded } from './upload-resume.js';   // B-e0c3: a file of one piece or more goes on after a break; nothing placed twice
// 主开发 r8078 (A) / r8090: NOTHING IS DRAWN OVER A SENTENCE A PERSON MUST READ. The app's toast stack already stands clear of a composer
// by the tree's own placement (src/lib/utils.js: toastSpot on the phone tier, above the highest composer; toastDeskSpot on the
// desktop, only where they meet); the upload's line box above the composer is named in both lists (chromeAvoidEls, _composerTop), and
// the placement is asked again whenever this box's rows change, at its window's close and at this input's dispose — so the stack
// moves only where the two would meet, comes back when the box is gone by any road, and follows a resize (the placement's own watch)
const UPLOAD_ERROR_MS = 10000;   // B-bf17 (主开发 r8059 (B)): a failure's words in the chat line stand 10 s, or until a tap on them
import { UI_ICONS, FILE_ICONS } from './icons.js';
import { composerSendModes, slashCompletionList } from './agent-meta.js';
import { t } from './i18n.js';
import { fsErrorText } from './file-explorer-ops.js';   // B-3b03 follow-up: a refused upload in the reader's language
import { askUploadStands, skippedWords } from './upload-ask.js';   // B-1db4: a name that stands where it lands is asked about first
import { listNames } from '../upload-plan.js';
import { uploadOutcomeWords } from './refusal-doors.js';
import { createResumedLine } from './resumed-line.js'; // piece 7 rule 3: what a delivery started this conversation again for
import { waitHeadWords } from './wait-words.js'; // B-f3d9 U2b (主开发 r10243 (2)): the strip's head says the wait and its age (the running turn's facts)
import { startPointerDrag } from './drag-feed.js'; // THE feed for every drag door (lane-drag-release verify r2 census)
import { isNotificationQueueItem } from '../notification-senders.js';
import { keyboardOwned, keyboardYielded, onKeyboardChange } from './keyboard-owner.js'; // lane J r2: a driven live view owns the keyboard — focus() stands down; lane takeover-keyboard: …unless the user pressed this box (the line above it says so)
import { EnterGuard, imeOwnsKey, IME_HINT_MS, sendKeyName } from './chat-enter-keys.js'; // lane chat-enter-ime: an Enter meant for the input method never sends
import { createVoiceInput } from './voice-input.js'; // Dropline voice input (q-029 P0): the microphone beside attach
import { createStashStrip } from './stash-strip.js'; // 2026-09-27: what waits for this agent's next turn + Hand over now
import { closeX, putAway } from './put-away.js'; // row B-5e94: the ✕ of the open step
import { landDraft, landDraftPrepend, swapPart, PUTBACK_SEP } from '../queue-putback.js'; // PURE (lane stop-refills-composer): a Stop put-back lands as a prefix over the live box; lane draft-focus-guard: landDraft = THE verdict for every draft another client saved
import { createAgentCards } from './agent-card.js'; // lane agent-window-no-pop: the card an agent's window leaves where nothing opened
import { VC_PHONE_MEDIA } from '../viewport-class.js'; // lane duo-build-1: the phone paths' ONE media list (compact ∪ regular)
import { createImageDoor, refusalText, heldOf } from './image-attach.js'; // B-c9ed: THE picture door — every picture judged by THE rule when it is handed
import { createGivenPictures, loadPicture } from './given-pictures.js'; // row B-1e68: the pictures on their way into the box, and what Enter does meanwhile
import { lateFocus, startNow } from './late-focus.js'; // B-c87d: a focus after an await goes through THE door (the keyboard stays where the person last put it)
import { imageLimitsOf } from '../backend-caps.js'; // batch 20 cure: the numbers a picture is judged by are its conversation's HARNESS row
import { queueRowSteerable, queueRowOwn, queueRowSent } from '../queue-chips.js'; // PURE — B-f3d9 U3's follow (主开发 r10778): THE ONE GATE of a steer, the strip's and the chip's

// 主开发 r11684 M2: every write of a conversation's chat draft keeps a standing wait's words IN FRONT of what it writes (keepWaiting, below)
const saveDraft = (kind, id, value) => storeDraft(kind, id, kind === 'chat' ? keepWaiting(id, value) : value);

/** THE CAMERA DOOR (lane phone-take-photo, owner 2026-11-09 «为啥我在手机上添加图片的时候不能拍照»): Android Chrome opens an
 *  image-only file input in its system PHOTO PICKER — a gallery with no camera in it — so a phone sheet that offers
 *  pictures gets its OWN camera input: images, `capture="environment"` (the back camera opens at once), one shot. The
 *  gallery input keeps its multi-select and never gains `capture`. `row()` = the sheet's 拍照 row, or null where no finger
 *  device can have a camera — isTouchDevice(), the product's touch test `(hover: none) and (pointer: coarse)`, asked
 *  each time the sheet opens: no row that cannot work. A cancelled camera changes nothing, so nothing is added and nothing
 *  is said. THE ONE helper for a phone door that offers a picture (today the composer's + sheet). */
export function cameraDoor(onShot) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.setAttribute('capture', 'environment');
  input.style.display = 'none';
  input.onchange = () => { const shot = input.files && input.files[0]; if (shot) onShot(shot); input.value = ''; };
  return { input, row: () => (isTouchDevice() ? sheetRow(UI_ICONS.camera, t('Take photo'), () => input.click()) : null) };
}
const IS_MAC = () => /Mac|iPhone|iPad/.test(globalThis.navigator?.platform || '');
/** a + sheet row: the glyph of what it opens (src/lib/icons.js) + its words */
export const sheetRow = (icon, label, action) => ({ label, labelHtml: `<span class="chat-sheet-ico">${icon}</span><span>${escHtml(label)}</span>`, action });

// A PRESS IN PROGRESS (lane draft-focus-guard): a draft held while the box was being typed in is judged again at its blur —
// but a press on Send blurs the box BEFORE its click sends, so the judge waits until no pointer is down, then one task (the
// click, and what it sent, has run). One pair of window capture listeners per page; a release the page never saw (it ended
// over another frame) holds nothing past 10 s.
let pressDown = false;
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('pointerdown', () => { pressDown = true; }, true);
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, () => { pressDown = false; }, true);
}
// 主开发 r11504 (row B-437e, the G4 follow): A SEND ID CARRIES ITS PAGE's OWN INSTANT — `<Date.now()>-<random>` (minted in send()); a
// re-attach names its doubtful ids and the hub answers from its taken set (src/server/session-broadcast.js takenAnswerOf: the same shape,
// the same bound). An id with no instant reads NaN: never within a reach
const SEND_ID_RE = /^\d{10,16}-[a-z0-9]{1,16}$/;
const AWAITING_MAX = 64;
const sentInstantOf = (id) => { const at = Number(String(id).split('-')[0]); return Number.isFinite(at) && at > 0 ? at : NaN; };
// r11607 T3: a NEGATIVE age (this page's clock set back since the id was minted) is not judged — never «within the reach»
const ageWithin = (age, reachMs) => age >= 0 && age < reachMs;
// 主开发 r11634: how long a pending send's words wait for the hub's word while the socket is DEAD (counted from the socket's end on the
// page's clock that does not step; not counted while the socket is up), then today's road
const WORD_WAIT_MS = 30000;
const monoNow = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
// 主开发 r11684 M4: the thirty seconds are seconds the page was AWAKE and VISIBLE with a dead socket — hidden or frozen time is not
// counted, and a wake gives the socket WAKE_GRACE_MS to come back before the bound can end a wait; a bound's timer that fires LATE_MS
// past its time fired after the page slept (no awake second passed meanwhile)
const WAKE_GRACE_MS = 10000;
const LATE_MS = 2000;
const pageAsleep = () => typeof document !== 'undefined' && !!document && document.visibilityState === 'hidden';
const WAKE_EVENTS = ['visibilitychange', 'freeze', 'resume'];
const onPageWake = (fn) => { if (typeof document === 'undefined' || !document || typeof document.addEventListener !== 'function') return null; for (const e of WAKE_EVENTS) document.addEventListener(e, fn); return () => { for (const e of WAKE_EVENTS) document.removeEventListener(e, fn); }; };
// 主开发 r11684 M2: THE WORDS A WAIT HOLDS, by conversation — while it stands every write of that conversation's draft keeps them IN
// FRONT of what is written (the person's typing, an edit's draft, a window's close): the store a reload reads holds both
const WAITING_WORDS = new Map();
// r11782 THE MUST: WRITING BACK WHAT THE STORE HOLDS CHANGES NOTHING — a value that already carries the waiting words in front (or is them)
// is written as it is (a caller that writes back what it loaded, sendText's refused branch, never puts them there twice)
const keepWaiting = (id, value) => { const w = WAITING_WORDS.get(id); if (!w) return value; const v = typeof value === 'string' ? value : ''; if (v === w || v.startsWith(w + PUTBACK_SEP)) return v; return v.trim() ? w + PUTBACK_SEP + v : w; };

function afterPress(fn) {
  if (!pressDown) { setTimeout(fn, 0); return; }
  const go = () => { clearTimeout(cap); for (const type of ['pointerup', 'pointercancel']) window.removeEventListener(type, go, true); setTimeout(fn, 0); };
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, go, true);
  const cap = setTimeout(go, 10000);
}

/**
 * ChatInput — input area for chat mode sessions.
 * Manages textarea, attachments, slash commands, expand/collapse,
 * draft persistence, streaming status indicator, and todo display.
 */
export class ChatInput {
  /**
   * @param {object} ws - WsManager instance
   * @param {string} sessionId - session identifier
   * @param {object} opts
   * @param {function} opts.onSend - called after send with (text, attachments)
   * @param {function} opts.getStateSync - returns StateSync instance
   * @param {function} opts.onInterrupt - called when user clicks Stop
   */
  constructor(ws, sessionId, { onSend, onInterrupt, getCwd, getHost, getVoiceFacts, openPlugins, getUploadDir, isTouch, getBackend, getConversation, getTouchEnterSends, getEnterSends, onQueueOp, onSteerChord, onHoldChord, onSteerSend, onPageKey, onLogin, onClear, getWindowSignal = null }) {
    this._ws = ws;
    this._getWindowSignal = getWindowSignal; // B-bf17 (r8047 (3)): the window's own abort signal, read at each upload — an upload line's tick stops at the window's close
    this._onLogin = onLogin || null; // lane signin-card-real-screen: a typed «/login» opens the sign-in card (the CLI answers «isn't available»)
    this._onClear = onClear || null; // a typed «/clear» where the program's chat has none: said, never sent (row B-8656's follow)
    this._onPageKey = onPageKey || null; // lane door-healthy-chat: PageUp / PageDown page the conversation
    this._sessionId = sessionId;
    this._onSend = onSend;
    this._onInterrupt = onInterrupt;
    this._getCwd = getCwd || (() => null);
    this._getVoiceFacts = getVoiceFacts || (() => ({}));
    this._openPlugins = openPlugins || (() => {});
    this._getHost = getHost || (() => null);
    this._getUploadDir = getUploadDir || (() => '');
    this._isTouch = isTouch || (() => false);
    this._getConversation = getConversation || (() => null);   // row B-f5dc: which conversation this window shows, as far as the page knows
    this._getBackend = getBackend || (() => null);   // batch 20 cure: the conversation's harness — its row's picture limits
    this._getTouchEnterSends = getTouchEnterSends || (() => false);
    this._getEnterSends = getEnterSends || (() => true);   // chat.enterSends (desktop): off ⇒ Cmd/Ctrl+Enter sends
    this._enterGuard = new EnterGuard();                     // inc-muukd9oq-qyc3 r2: every compositionend arms a window that swallows the commit's Enter
    this._onQueueOp = onQueueOp || null;   // (op, id, extra) → ws 'queue-op'
    // THE CHORD (2026-09-07 owner ask). `onSteerChord` routes the composer's
    // Alt+Enter through the SAME command the registered keybinding runs
    // ('chat.steerNow' — one verb, one place a plugin can rebind); without a
    // host (standalone ChatInput) it falls back to acting directly.
    this._onSteerChord = onSteerChord || null;
    // …and `onSteerSend` is the other half: a steer names a QUEUED ITEM, so the
    // chord SENDS on the ordinary path and hands the msgId to the view, which
    // converts it the moment the harness reports it queued.
    this._onSteerSend = onSteerSend || null;
    // …and where the second key HOLDS instead (lane claude-steer-inject: Enter hands a Claude message to the running
    // turn, Alt+Enter keeps it for the turn's end) it routes through 'chat.holdNow' the same way
    this._onHoldChord = onHoldChord || null;
    this._queue = [];
    this._queueCaps = { queue: false, steer: false, queueOps: false, queueVerbs: [] };
    // Per-ROW TRANSIENT OP state, keyed by the app-server's queue id:
    // 'pending' (an op is in flight) or 'refused' (its result said no, with
    // the sentence in `title`). A row that leaves the queue loses its state —
    // see setQueue.
    // EDIT MODE IS NOT ONE OF THESE VALUES (round-4 verifier). It used to be
    // a third one, which made the ONLY on-screen signal that an edit is open
    // — the edit→cancel control and the "send to save" hint — derived from
    // the state every dispatch and every refusal OVERWRITES: a batch verb
    // (run-all / steer-all) marks EVERY row pending, a refusal on the edited
    // row marks it refused, and the indicator silently vanished while the
    // textarea still held the rewrite. The pencil then came back over a live
    // edit, and clicking it replaced the user's words with the queued
    // message's own text (law ②: the box is the only place that rewrite
    // lives). The two are now orthogonal and a row renders BOTH.
    this._queueRowState = new Map();
    // THE EDIT-MODE STATE — its own field, never a row-state value: the row
    // whose text the textarea currently holds. Every on-screen edit signal is
    // derived from THIS (see queueStripHtml's `editingId`), and only
    // _beginQueueEdit / _cancelQueueEdit / _send / _resolvePendingEdit /
    // _abandonEditOfDroppedRow may move it.
    this._editingQueueId = null;
    this._editDraftBefore = null;    // what was in the textarea before editing began
    // The queued message's OWN text as the editor opened it. It is what tells
    // "the user rewrote this" from "the box still holds the original", which
    // is the whole difference between a cancel that may restore the pre-edit
    // draft and one that must not (setQueue's dropped-row branch, round-3).
    this._editOriginalText = null;
    // An edit whose frame is OUT but whose RESULT has not landed:
    // {id, text, raw, original, draftBefore}. The typed rewrite lives here
    // (and stays in the textarea) until the wrapper's answer proves it landed
    // — see _resolvePendingEdit. `text` is what was SENT (trimmed); `raw` is
    // what is in the BOX, and only `raw` may be compared against the textarea.
    this._pendingEdit = null;
    this._queueDrag = null;          // {id, ctl, ...} while a reorder drag runs

    // Attachment state
    this._attachments = [];

    // Slash commands (populated from system.init)
    this._slashCommands = [];

    // Streaming state
    this._isStreaming = false;

    // Todos
    this._todos = [];

    // Expanded editor state
    this._expanded = false;

    // ── Build DOM ──

    const inputArea = document.createElement('div');
    inputArea.className = 'chat-input-area';
    this._element = inputArea;

    // Textarea
    this._textarea = document.createElement('textarea');
    this._textarea.className = 'chat-input';
    this._textarea.placeholder = t('Type a message...');
    this._textarea.rows = 1;

    // Attachment area (above input row)
    this._attachArea = document.createElement('div');
    this._attachArea.className = 'chat-attach-area hidden';
    // row B-1e68: the pictures that come back with a message a Stop took out of the queue, and those still being read
    this._given = createGivenPictures({ load: (row, signal, touch) => loadPicture(this._sessionId, row, signal, touch), add: (files, tag) => this._pictureDoor().hand(files, tag), untray: (id) => this._untray(id),
      onChange: () => this._renderAttachments(), onLost: (k) => showToast(t('{k} attached image(s) were not put back — attach them again', { k }), { type: 'error' }), onTold: (ids) => this._givenOver(ids) });

    // Image paste — add as attachment, don't send immediately
    this._textarea.addEventListener('paste', (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file) this._addImageAttachment(file);
          return;
        }
      }
    });

    // What stands in this run's draft (StateSync, in memory; no page keeps a copy of a draft in its own storage)
    const draft = loadDraft('chat', sessionId);
    if (draft) {
      this._textarea.value = draft;
      setTimeout(() => this._autoSize?.(), 0);
    }

    // Auto-grow textarea (skip in expanded mode). rAF-COALESCED with a no-op
    // skip (2.338.0, Windows freeze audit): the raw handler did write→read→
    // write per keystroke = two forced layouts of the whole chat window, and
    // every real height change rippled into the scroller (content-visibility
    // re-resolution + scroll-anchoring drift → the paging self-feed loop).
    // Mid-line keystrokes now cost zero layout; actual wraps stamp
    // __vsInputResizeAt so the scroll handler can tell resize-drift from
    // user scrolling (displacement is not intent, 2.307.0).
    this._draftTimer = null;
    this._autoSizeRaf = null;
    this._autoSize = () => {
      if (this._autoSizeRaf || this._expanded) return;
      this._autoSizeRaf = requestAnimationFrame(() => {
        this._autoSizeRaf = null;
        const ta = this._textarea;
        if (!ta || this._expanded) return;
        ta.style.height = 'auto';
        const h = Math.min(ta.scrollHeight, 200);
        ta.style.height = h + 'px';
        if (h !== this._lastAutoH) { this._lastAutoH = h; try { window.__vsInputResizeAt = Date.now(); } catch { } }
      });
    };
    this._textarea.addEventListener('input', () => {
      this._autoSize();
      // Debounced draft save
      clearTimeout(this._draftTimer);
      this._draftTimer = null;
      // EDIT MODE BORROWS THE TEXTAREA, NOT THE DRAFT CHANNEL (round-2
      // verifier): while a queued message is being rewritten, what is in the
      // box is THAT MESSAGE — persisting it as this session's draft would
      // push the queued text into data/drafts.json and, through StateSync,
      // into every other client's input box, while THIS box shows the real
      // draft again the moment the edit ends. The pre-edit draft is held in
      // `_editDraftBefore` / `_pendingEdit.draftBefore` and restored from
      // there; the store keeps whatever it had.
      if (this._editingQueueId || this._pendingEdit) return;
      this._draftTimer = setTimeout(() => { this._draftTimer = null; saveDraft('chat', this._sessionId, this._textarea.value); this._judgeHeldDraft(); }, 300);
    });

    // Sync draft from other clients via StateSync
    // A DRAFT ANOTHER CLIENT SAVED NEVER REPLACES WHAT YOU ARE TYPING (lane draft-focus-guard, B-b0fa — landDraft in
    // src/queue-putback.js is THE verdict, the put-back prefix its first row): two clients on one conversation, the other's
    // 300 ms autosave landed in this FOCUSED box mid-typing and the mix was what got sent — then this box's own pending
    // autosave wrote the overwritten value back, and the typing was lost on both sides. A value the verdict HOLDS waits in
    // `_heldDraft` (the store already has it — no new frame; only this box waits) and is judged again when the box lets go:
    // its blur (after the press that moved the focus — afterPress), an emptied box (a send) and its own autosave (which
    // supersedes it). `_draftTaken` = what the box last took from the store: a held value never deletes words typed since.
    this._heldDraft = null;
    this._draftTaken = this._textarea.value;
    this._landDraft = (value, op, held = false) => {
      const active = typeof document !== 'undefined' && document.activeElement === this._textarea;
      const focused = active && typeof document.hasFocus === 'function' && document.hasFocus();
      const v = landDraft({ focused, dirty: this._draftTimer !== null, current: this._textarea.value, incoming: value, prepended: op && op.prepended,
        selStart: this._textarea.selectionStart, selEnd: this._textarea.selectionEnd, held, stored: held ? loadDraft('chat', this._sessionId) : undefined, taken: this._draftTaken });
      this._heldDraft = v.act === 'hold' ? value : null;
      if (v.act !== 'replace') return v;
      // the box now shows the store's value: no autosave still pending may write back what it replaced (the belt under the verdict)
      clearTimeout(this._draftTimer); this._draftTimer = null;
      this._textarea.value = v.value;
      // STOP PUT THE DROPPED QUEUE BACK (lane stop-refills-composer): only the op's PREFIX lands, in front of the LIVE box — the
      // op's whole value was merged against a store that can be seconds stale while a person keeps typing — and the caret
      // moves with the text. Then ONE save, and only where the box held something unsaved — no synthetic 'input' (N clients
      // would each autosave their own box).
      if (v.why === 'putback') { if (active) { try { this._textarea.setSelectionRange(v.selStart, v.selEnd); } catch { } } }
      else this._draftTaken = v.value;
      if (v.value === value) this._draftTaken = value;   // (words that were put back into an empty box are the store's as well)
      this._autoSize?.();
      if (v.save) saveDraft('chat', this._sessionId, v.value);
      return v;
    };
    this._judgeHeldDraft = () => { if (this._heldDraft !== null && !this._pendingEdit && !this._editingQueueId) { this._landDraft(this._heldDraft, null, true); this.waitingHere?.(); } };
    this._textarea.addEventListener('blur', () => { if (this._heldDraft !== null) afterPress(() => this._judgeHeldDraft()); });
    this._draftSyncHandler = (value, key, op) => {
      // …and the same wall in the other direction: another client's draft must
      // not overwrite a rewrite in progress (the next send would then save the
      // FOREIGN text into the queued message). Land it on the draft we will
      // restore when the edit finishes instead of on the live textarea.
      if (this._pendingEdit) { this._pendingEdit.draftBefore = value || ''; return; }
      if (this._editingQueueId) { this._editDraftBefore = value || ''; return; }
      // THE HUB TOOK A MESSAGE THAT WENT OFF THE STORE (row B-fea9; `went`: how long its words are, and how they begin). A box that only shows them, in use or not, lets go of them; where the same words were typed HERE once more they stay, in both
      const box = this._textarea.value;
      if (op && op.went && !value && box && box.length === op.went.chars && box.startsWith(op.went.head)) {
        if (box !== this._draftTaken) { saveDraft('chat', this._sessionId, box); return; }
        this._heldDraft = null; clearTimeout(this._draftTimer); this._draftTimer = null; this._textarea.value = this._draftTaken = ''; this._autoSize?.(); return;
      }
      this._landDraft(value || '', op); this.waitingHere?.();
    };
    const sync = getStateSync();
    if (sync) sync.on('drafts', 'chat:' + this._sessionId, this._draftSyncHandler);
    // lane lg-recovery (r3262, r3654 1): the drafts store unread — ONE notice in place (the box's own placeholder), never an error at a
    // keystroke: what is typed stays on this page (StateSync's map) and is sent when the drafts read again
    this._unreadSaid = false;
    const sayUnread = () => {
      const u = sync && sync.unreadOf ? sync.unreadOf('drafts') : null;
      if (u && !this._unreadSaid) { this._unreadSaid = true; this._placeholderBefore = this._textarea.placeholder; this._textarea.placeholder = t('Your saved drafts can’t be read right now: what you type stays on this page until they read again — reloading this page loses it'); }   // row B-96af (r11097): the reload clause
      else if (!u && this._unreadSaid) { this._unreadSaid = false; this._textarea.placeholder = this._placeholderBefore || t('Type a message...'); }
      // 主开发 r11530 (2): a Stop's put-back KEPT for this conversation after a read failed — said in the queue strip, where the rows
      // were (the box holds what was typed, so its placeholder is not seen); gone at the join, when the words stand in the box
      const kept = !!(u && Array.isArray(u.putbackKept) && u.putbackKept.includes('chat:' + this._sessionId));
      if (kept !== !!this._putbackKept) { this._putbackKept = kept; if (this._putbackLine) this._putbackLine.classList.toggle('hidden', !kept); }   // r11558 T5: ONE node, shown or hidden — never rebuilt
    };
    this._offUnread = sync && sync.onUnread ? sync.onUnread((store) => { if (store === 'drafts') sayUnread(); }) : null;
    this._offLeaving = sync && sync.onLeaving ? sync.onLeaving(() => { if (!this._draftTimer) return; clearTimeout(this._draftTimer); this._draftTimer = null; saveDraft('chat', this._sessionId, this._textarea.value); }) : null;   // row B-e978: the page goes while the connection is down (utils.js carryTyped)
    sayUnread();

    // Slash command dropdown
    this._slashDropdown = document.createElement('div');
    this._slashDropdown.className = 'chat-slash-dropdown hidden';

    // Send: Enter in normal mode, Ctrl+Enter in expanded mode
    // Tab to accept slash autocomplete
    this._textarea.addEventListener('keydown', (e) => {
      // PAGEUP / PAGEDOWN PAGE THE CONVERSATION (lane door-healthy-chat — the naive studies' B3/W5: the keys did nothing with
      // the message box focused): a chat's keys, as every chat app has them. A draft that outgrew its box keeps them.
      if ((e.key === 'PageUp' || e.key === 'PageDown') && this._onPageKey && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey
        && this._textarea.scrollHeight <= this._textarea.clientHeight + 1) { e.preventDefault(); this._onPageKey(e.key === 'PageUp' ? -1 : 1); return; }
      if (!this._slashDropdown.classList.contains('hidden')) {
        if (!imeOwnsKey(e) && (e.key === 'Tab' || e.key === 'Enter')) {   // the input method's Enter commits its word, never the command
          const active = this._slashDropdown.querySelector('.active');
          if (active) { e.preventDefault(); this._textarea.value = active.dataset.cmd + ' '; this._slashDropdown.classList.add('hidden'); return; }
        }
        if (e.key === 'Escape') { this._slashDropdown.classList.add('hidden'); return; }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          const items = [...this._slashDropdown.querySelectorAll('.chat-slash-item')];
          const cur = items.findIndex(i => i.classList.contains('active'));
          items[cur]?.classList.remove('active');
          const next = e.key === 'ArrowDown' ? (cur + 1) % items.length : (cur - 1 + items.length) % items.length;
          items[next]?.classList.add('active');
          return;
        }
      }
      if (imeOwnsKey(e)) return; // IME composing
      // Editing a queued message: Esc puts the textarea back the way it was.
      if (e.key === 'Escape' && this._editingQueueId) { e.preventDefault(); this._cancelQueueEdit(); return; }
      // Input history: ArrowUp on empty textarea recalls previous sent message
      if (e.key === 'ArrowUp' && !this._textarea.value.trim() && this._sentHistory?.length) {
        e.preventDefault();
        if (this._historyIdx == null) this._historyIdx = this._sentHistory.length;
        if (this._historyIdx > 0) {
          this._historyIdx--;
          this._textarea.value = this._sentHistory[this._historyIdx];
          this._autoSize?.();
        }
        return;
      }
      if (e.key === 'ArrowDown' && this._historyIdx != null) {
        e.preventDefault();
        this._historyIdx++;
        if (this._historyIdx >= this._sentHistory.length) {
          this._historyIdx = null;
          this._textarea.value = '';
        } else {
          this._textarea.value = this._sentHistory[this._historyIdx];
        }
        this._autoSize?.();
        return;
      }
      if (this._historyIdx != null && e.key !== 'ArrowUp' && e.key !== 'ArrowDown') this._historyIdx = null;
      // ── ALT+ENTER = STEER (2026-09-07 owner ask) ────────────────────────
      // While a turn runs, Enter already sends as QUEUED — our default, the
      // one the web/desktop Codex apps use (the TUI's Enter=steer/Tab=queue is
      // a terminal keymap we deliberately do not copy). What was missing is
      // the OTHER mode by keyboard, so: Alt+Enter, and Alt+Enter ONLY. Tab is
      // the slash-command completion (above) and Ctrl/Cmd+Enter keeps meaning
      // send/queue — both would have been silent redefinitions of a key the
      // user already relies on. It must be checked BEFORE the plain-Enter
      // branch below, which tests `!e.shiftKey` and would otherwise swallow
      // Alt+Enter as an ordinary send. GATED ON THE HARNESS CAPS, never on a
      // backend id: where steer is impossible this is not a chord at all and
      // the key does what it always did.
      // ONE chord, the session's SECOND door (lane claude-steer-inject — the owner's «Enter 立即送入，Alt+Enter 排队»):
      // where plain Enter queues it injects (codex); where Enter itself hands the message to the running turn (claude) it
      // HOLDS it until the turn ends (editable, Stop gives it back) — each through its own contributed command
      if (e.key === 'Enter' && e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && (this.steerChordAllowed || this.holdChordAllowed)) { this._altEnter(e); return; }
      // Enter: chat-enter-keys.js decides (PURE). Touch soft keyboards have no Shift — their enter key is the only way
      // to type a newline, so by default it inserts one and sending is the button (2.234.0, real report "点换行之后就发出了";
      // chat.touchEnterSends opts back in). The expanded composer and chat.enterSends off: Ctrl/Cmd+Enter sends.
      // 'ime-swallow' (inc-muukd9oq-qyc3 r2): the input method JUST ended — this is its committing Enter (the owner's
      // Chrome/macOS delivers it plain): no newline, no send; the line under the box says so and the next Enter sends.
      const act = this._enterGuard.enter(e, { expanded: this._expanded, touch: this._isTouch(), touchEnterSends: this._getTouchEnterSends(), enterSends: this._getEnterSends() !== false });
      if (act === 'send') { e.preventDefault(); this._send(); }
      else if (act === 'ime-swallow') { e.preventDefault(); this._showImeHint(); }
    });

    this._textarea.addEventListener('compositionstart', () => this._enterGuard.compositionstart());
    this._textarea.addEventListener('compositionend', () => this._enterGuard.compositionend());

    // Slash command autocomplete on input
    this._textarea.addEventListener('input', () => {
      const val = this._textarea.value;
      if (val.startsWith('/') && !val.includes(' ') && this._slashCommands.length) {
        const q = val.toLowerCase();
        const matches = val === '/' ? this._slashCommands : this._slashCommands.filter(c => c.toLowerCase().startsWith(q));
        if (matches.length > 0) {
          this._slashDropdown.innerHTML = matches.slice(0, 10).map((c, i) =>
            `<div class="chat-slash-item${i === 0 ? ' active' : ''}" data-cmd="${escHtml(c)}">${escHtml(c)}</div>`
          ).join('');
          this._slashDropdown.classList.remove('hidden');
        } else {
          this._slashDropdown.classList.add('hidden');
        }
      } else {
        this._slashDropdown.classList.add('hidden');
      }
    });

    // Input wrapper (for floating expand button inside textarea)
    const inputWrap = document.createElement('div');
    inputWrap.className = 'chat-input-wrap';

    const expandBtn = document.createElement('button');
    expandBtn.className = 'chat-expand-btn';
    expandBtn.textContent = '\u2922';
    expandBtn.title = t('Expand editor');
    expandBtn.onclick = () => {
      this._expanded = !this._expanded;
      if (this._expanded) {
        this._textarea.style.height = '200px';
        this._textarea.style.minHeight = '200px';
        this._textarea.classList.add('chat-input-expanded');
        expandBtn.textContent = '\u2923';
        expandBtn.title = t('Collapse editor');
      } else {
        this._textarea.classList.remove('chat-input-expanded');
        this._textarea.style.minHeight = '';
        this._textarea.style.height = '';
        expandBtn.textContent = '\u2922';
        expandBtn.title = t('Expand editor');
      }
      this._updateSendModes();   // (another key sends now)
      this._textarea.focus();
    };

    this._slashDropdown.addEventListener('click', (e) => {
      const item = e.target.closest('.chat-slash-item');
      if (item) { this._textarea.value = item.dataset.cmd + ' '; this._slashDropdown.classList.add('hidden'); this._textarea.focus(); }
    });
    // Image upload button (visible on mobile, hidden on desktop where paste works)
    const attachBtn = document.createElement('button');
    attachBtn.className = 'chat-attach-btn';
    attachBtn.title = t('Attach image');
    attachBtn.innerHTML = '<svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="12" height="12" rx="1.5"/><circle cx="5.5" cy="5.5" r="1.5"/><path d="M14 10.5l-3-3-4 4-2-2-3 3"/></svg>';
    const attachInput = document.createElement('input');
    attachInput.type = 'file';
    attachInput.accept = 'image/*';
    attachInput.multiple = true;
    attachInput.style.display = 'none';
    attachBtn.onclick = () => attachInput.click();
    // the microphone (desk + phone): click to record, click to stop — the text lands at the cursor (src/lib/voice-input.js)
    this._voice = createVoiceInput({ textarea: this._textarea, getFacts: () => this._getVoiceFacts(), getCwd: () => this._getCwd(), openPlugins: () => this._openPlugins() });
    attachInput.onchange = () => {
      this._addImageAttachment([...attachInput.files]);   // ONE hand-over: the refused files said in one toast
      attachInput.value = '';
    };

    // Upload file/folder to the session's working directory, then insert its
    // path into the input. Click → menu (also the mobile entry point); desktop
    // also supports drag-and-drop (wired by ChatView onto the whole chat view).
    const uploadBtn = document.createElement('button');
    uploadBtn.className = 'chat-attach-btn';
    uploadBtn.title = t('Upload file/folder to working directory');
    uploadBtn.innerHTML = '<svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 4L5 8.5a2.5 2.5 0 003.5 3.5L13 7.5a4 4 0 00-5.7-5.7L3 6.2"/></svg>';
    const fileInput = document.createElement('input');
    fileInput.type = 'file'; fileInput.multiple = true; fileInput.style.display = 'none';
    const dirInput = document.createElement('input');
    dirInput.type = 'file'; dirInput.setAttribute('webkitdirectory', ''); dirInput.style.display = 'none';
    fileInput.onchange = () => { if (fileInput.files.length) this.uploadFiles([...fileInput.files]); fileInput.value = ''; };
    dirInput.onchange = () => { if (dirInput.files.length) this.uploadFiles([...dirInput.files]); dirInput.value = ''; };
    uploadBtn.onclick = (e) => {
      e.preventDefault();
      const r = uploadBtn.getBoundingClientRect();
      showContextMenu(r.left, r.bottom + 4, [
        { label: t('Upload file(s)'), action: () => fileInput.click() },
        { label: t('Upload folder'), action: () => dirInput.click() },
      ]);
    };

    inputWrap.append(attachBtn, attachInput, this._voice.btn, uploadBtn, fileInput, dirInput, this._textarea, expandBtn, this._slashDropdown, this._voice.chip);

    // THE PHONE COMPOSER (lane phone-chat-composer, owner 2026-10-13 "输入框非常窄"): on a phone the text box owns its
    // row — ONE leading "+" door (a sheet: 拍照 / 照片 / 文件 / 文件夹 — the camera door + the three inputs above) instead of three icon
    // buttons beside it, and the microphone INSIDE the field's trailing edge (its recording capsule replaces it in
    // place). The desk row above is never touched: the phone face re-parents the same nodes while the viewport is
    // ≤ 768 px and puts the desk order back when it widens.
    const plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    plusBtn.className = 'chat-plus-btn';
    plusBtn.title = t('Add attachment');
    plusBtn.setAttribute('aria-label', t('Add attachment'));
    plusBtn.innerHTML = '<svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M8 3v10M3 8h10"/></svg>';
    // lane phone-take-photo: the rows say what they open — 拍照 first (the camera itself, only on a finger device),
    // then 照片 (the gallery, many at once), 文件, 文件夹; the shot lands on the picked image's road (_addImageAttachment)
    const camera = cameraDoor((shot) => this._addImageAttachment(shot));
    plusBtn.onclick = (e) => {
      e.preventDefault();
      const r = plusBtn.getBoundingClientRect();
      showContextMenu(r.left, r.top, [
        camera.row(),
        sheetRow(UI_ICONS.image, t('Photos'), () => attachInput.click()),
        sheetRow(FILE_ICONS.unknown, t('File'), () => fileInput.click()),
        sheetRow(FILE_ICONS.folder, t('Folder'), () => dirInput.click()),
        this._sendModes().allowHoldChord ? sheetRow(UI_ICONS.clock, t('Send when this turn is over'), () => this._holdBtn.click()) : null,   // (a lone clock beside the box: nobody could say what it was)
      ].filter(Boolean), 'context-menu', { extraClass: 'chat-plus-sheet' });
    };
    const field = document.createElement('div');
    field.className = 'chat-input-field';
    const deskKids = [...inputWrap.childNodes];
    // the ⤢ glyph shows inside the phone field only where it has ROOM above the mic (lane voice-everywhere, owner
    // 2026-10-13: a mic tap hit ⤢ and opened the keyboard): two 40-px hit areas + 8 px between them = a box ≥ 92 px,
    // judged on the box's own height every time it changes — a send that empties it, deleted lines, the expand. The
    // old rule read scrollHeight on input only, so after a multi-line send the field shrank to one line with ⤢ still
    // shown ON the mic.
    const tall = () => field.classList.toggle('chat-input-tall', this._textarea.offsetHeight >= 92);
    if (typeof ResizeObserver === 'function') new ResizeObserver(tall).observe(this._textarea);
    const phoneFace = (on) => {
      if (on === inputWrap.classList.contains('chat-input-phone')) return;
      if (on) { field.append(this._textarea, this._voice.btn, expandBtn); inputWrap.replaceChildren(plusBtn, camera.input, attachInput, fileInput, dirInput, field, this._slashDropdown, this._voice.chip); tall(); }
      else inputWrap.replaceChildren(...deskKids);
      inputWrap.classList.toggle('chat-input-phone', on);
    };
    const phoneMq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(VC_PHONE_MEDIA) : null;
    if (phoneMq) { phoneFace(phoneMq.matches); phoneMq.addEventListener?.('change', (e) => phoneFace(e.matches)); }
    this._textarea.addEventListener('input', tall);

    // TOUCH FACE OF THE CHORD (≤768px): a phone has no Alt key, so the same
    // verb gets a button beside Send. Visibility is split in two: JS owns the
    // CAPABILITY (`.hidden` — can this session steer right now), CSS owns the
    // VIEWPORT (`.chat-attach-btn`'s shape: display:none, shown only under the
    // 768px media query), so neither surface can contradict the other.
    this._steerBtn = document.createElement('button');
    this._steerBtn.className = 'chat-steer-btn hidden';
    this._steerBtn.type = 'button';
    this._steerBtn.title = t('Send now — inject into the running turn');
    this._steerBtn.setAttribute('aria-label', t('Send now — inject into the running turn'));
    this._steerBtn.innerHTML = UI_ICONS.bolt;
    this._steerBtn.onclick = () => { if (this._onSteerChord) this._onSteerChord(); else this.steerNow(); };
    // …and its twin where the second door HOLDS (lane claude-steer-inject): Send hands a Claude message to the running
    // turn, this button keeps it until the turn ends — same split (JS the capability, CSS the viewport)
    this._holdBtn = document.createElement('button');
    this._holdBtn.className = 'chat-hold-btn hidden';
    this._holdBtn.type = 'button';
    this._holdBtn.title = t('Queue it until the turn ends');
    this._holdBtn.setAttribute('aria-label', t('Queue it until the turn ends'));
    this._holdBtn.innerHTML = `${UI_ICONS.clock}<span>${escHtml(t('Send when this turn is over'))}</span>`;   // (a touch screen with room for it; a phone has it behind the «+»)
    this._holdBtn.onclick = () => { if (this._onHoldChord) this._onHoldChord(); else this.holdNow(); };

    const sendCol = document.createElement('div');
    sendCol.className = 'chat-send-col';
    const sendBtn = document.createElement('button');
    sendBtn.className = 'chat-send-btn';
    sendBtn.textContent = '\u25B6';
    sendBtn.title = t('Send');
    sendBtn.onclick = () => this._send();
    this._shortcutHint = document.createElement('div');
    this._shortcutHint.className = 'chat-shortcut-hint';
    sendCol.append(sendBtn, this._shortcutHint);

    // TODO display (above streaming status)
    this._todoDisplay = document.createElement('div');
    this._todoDisplay.className = 'chat-todo-display hidden';
    this._todoContainer = null; // set externally for popup positioning

    // Streaming status indicator (above input)
    this._streamStatus = document.createElement('div');
    this._streamStatus.className = 'chat-stream-status hidden';

    // QUEUE STRIP: what the user sent DURING the running turn and has not run
    // yet. Above everything else in the input area — it is about the messages
    // already sent, not about the one being typed.
    this._queueStrip = document.createElement('div');
    this._queueStrip.className = 'chat-queue-strip hidden';
    // 主开发 r11530 (2) / r11558 T5: where a Stop's put-back is while it is kept for the join — ONE node beside the queue strip, alive
    // while the state lasts (a screen reader says it once; the strip's rows rebuild without touching it); r11558 T4: drawn at this
    // composer's FIRST draw when the mark is already set (a window of the conversation opened later)
    this._putbackLine = document.createElement('div');
    this._putbackLine.className = 'chat-queue-strip chat-queue-kept' + (this._putbackKept ? '' : ' hidden');
    this._putbackLine.setAttribute('role', 'status');
    this._putbackLine.innerHTML = `<div class="chat-queue-head">${UI_ICONS.queue}<span>${escHtml(t('The queued messages are kept: they come back into the box, in front of what you typed, as soon as your saved drafts can be read'))}</span></div>`;

    // THE STASH STRIP (2026-09-27, the owner: "我在界面里完全看不到'有消息在 queue'这件事情"): the notices held for
    // this agent's NEXT turn (channel receipts, job results, messages, the browser handback — both stashes), with
    // "Hand over now". Above the queue strip: those were sent by YOU; these wait FOR the agent. Keyed, patched in
    // place from the session's `stash` fact (ChatView _onActiveSessions → setStash); hidden when nothing waits.
    this._stashStrip = createStashStrip({ sessionId, keys: () => this.focus() });
    // the manager design's piece 7, RULE 3 — EVERY WAKE BY A DELIVERY IS SEEN: a conversation a delivery resumed says what
    // resumed it and when (the session's `resumedBy` fact) — one line, no For-you item, until somebody has seen it (row B-ae0a)
    this._resumedLine = createResumedLine({ sessionId, keys: () => this.focus() });
    // THE AGENT'S CARDS (lane agent-window-no-pop, inc-mvhebl4n-rkvr): an agent's Design for a chat the person is not looking
    // at opens NO window — its card waits here (title + Open, the person's door); first in the input area, above the stash.
    this._agentCards = createAgentCards();

    // SEND-MODE HINT: one line UNDER the textarea while a turn runs, saying
    // what the two send keys do on THIS harness. Last child + width:100% ⇒ the
    // input area's flex-wrap puts it on its own row below the box.
    this._sendHint = document.createElement('div');
    this._sendHint.className = 'chat-send-hint hidden';
    // THE IME LINE (inc-muukd9oq-qyc3): an Enter the guard turned into a newline says so for IME_HINT_MS, right where
    // the send-mode hint lives — inline, never a toast.
    this._imeHint = document.createElement('div');
    this._imeHint.className = 'chat-ime-hint';
    this._imeHint.hidden = true;
    this._imeHint.setAttribute('role', 'status');

    // WHERE THE KEYS ARE (lane takeover-keyboard, userW inc-mum339id-1zsb): while this client drives the agent's browser
    // and the user PRESSED this composer, his keys come here, not to the page — one line right above the box says so,
    // and that the browser is still his. ONE node, toggled in place (never a toast): shown while keyboard-owner.js says
    // the keys were yielded AND this box holds the focus; re-read on this box's focus / blur and on the owner's signal.
    this._kbdLine = document.createElement('div');
    this._kbdLine.className = 'chat-kbd-yield';
    this._kbdLine.hidden = true;
    this._kbdLine.setAttribute('role', 'status');
    { const ic = document.createElement('span'); ic.className = 'chat-kbd-yield-icon'; ic.innerHTML = UI_ICONS.browserLive || ''; const tx = document.createElement('span'); tx.className = 'chat-kbd-yield-text'; tx.textContent = t('You are typing to the agent (you still drive the browser)'); this._kbdLine.append(ic, tx); }
    const renderKbdLine = () => { const on = keyboardYielded() && document.activeElement === this._textarea; if (this._kbdLine.hidden === on) this._kbdLine.hidden = !on; };
    this._offKbdLine = onKeyboardChange(renderKbdLine);
    this._textarea.addEventListener('focus', renderKbdLine);
    this._textarea.addEventListener('blur', renderKbdLine);

    inputArea.append(this._stashStrip.el, this._queueStrip, this._attachArea, this._todoDisplay, this._streamStatus, this._kbdLine, inputWrap, this._steerBtn, this._holdBtn, sendCol, this._sendHint, this._imeHint);
    this._queueStrip.after(this._putbackLine);   // r11558 T5: the put-back line right under the queue strip (the strip stays the input area's second child)
    inputArea.prepend(this._resumedLine.el);   // piece 7 rule 3: what resumed it — above everything that waits
    this._sayKey();
    inputArea.prepend(this._agentCards.el); // lane agent-window-no-pop: the agent's cards come first, above the stash strip
  }

  /** The .chat-input-area wrapper element */
  get element() { return this._element; }


  // ── Upload files/folders to the session cwd, then insert their path(s) ──
  // Called by the upload button, the folder picker, and ChatView's drag-drop.
  // Each File may carry `_relPath` (drag-dropped folder) or `webkitRelativePath`
  // (folder picker); preservePaths is inferred so the folder tree is recreated
  // under cwd. After upload, the top-level path(s) are inserted at the cursor.
  async uploadFiles(files, { finishIds = null } = {}) {   // B-e0c3 (r8391 (3)): `finishIds` — a Retry of a finish still being placed (name → its upload id)
    files = (files || []).filter(Boolean);
    if (!files.length) return;
    const upAt = startNow();   // B-c87d (r364 MUST 3): the upload began NOW (the person's drop or pick — r673: inside that act, its start is handed); its paths land after the network
    const cwd = this._getCwd();
    if (!cwd) { this._uploadToast(t('No working directory for this session'), true); return; }
    // Destination: the session cwd by default, or a fixed folder from
    // `chat.uploadDir` — absolute (/… or ~/…) as-is, otherwise relative to cwd.
    const destDir = this._resolveUploadDir(cwd);
    const host = this._getHost(), uploadDirSet = !!(this._getUploadDir() || '').trim();
    // B-1db4 (主开发 r6556): in an ordinary folder a name that stands is ASKED about (the paste's own question, once); a conversation's
    // kept folder numbers it and is never asked (the hub's check answers by the upload's own road)
    const asked = await askUploadStands(files, { destDir, host, sessionId: this._sessionId, uploadDirSet });
    if (asked.error) { this._uploadToast(t('Upload failed: {msg}', { msg: asked.error }), true); return; }
    if (asked.skipped.length) showToast(skippedWords(asked.skipped), { type: 'error' });
    files = asked.files;
    if (!files.length) return;
    // B-bf17 (主开发 r8013 / r8019, the owner's ask): THE LINE — percent, the bytes sent of the WHOLE batch, its speed and its time left
    // (src/upload-progress.js), the files counted as the hub answers for them; redrawn at each byte report and once a second (a stall's
    // seconds, the time left) until the hub's answer
    const clock = () => performance.now();
    const prog = startProgress({ totalBytes: files.reduce((s, f) => s + (f.size || 0), 0), totalFiles: files.length, at: clock() });
    const batch = {};   // r8047 (2): THIS upload's own row of the line — two uploads at once never write over each other
    const ctl = new AbortController(); batch.cancel = () => ctl.abort();   // B-e0c3 (r8019 (7)): the line's own Cancel
    const drawLine = () => this._uploadLine(uploadView(prog, clock()), batch);
    drawLine();
    const stopTick = lineTicker(drawLine, this._getWindowSignal ? this._getWindowSignal() : null);   // r8047 (3): bound to the window's own abort signal
    try {
      // Chunked + per-file fallback: a folder with one unreadable file (the
      // usual net::ERR_ACCESS_DENIED cause) no longer fails the whole upload.
      const res = await uploadFilesBatched(files, {
        destDir, finishIds,
        host, // remote sessions: upload lands on the host, not locally
        sessionId: this._sessionId, // lane artifacts-registries: the attachments are this conversation's `upload` rows
        uploadDirSet, // lane chat-attachments-persist: a chosen folder is never moved
        overwrite: asked.overwrite, // B-1db4: the person's word
        post: postWithProgress, // B-bf17: a sender that reports the bytes it sent — every outcome read as fetch's
        onBytes: (sent, how, x) => {   // r8047 (1): a re-send shown as one; B-e0c3: «going on from N %» after a break or a reload
          if (how === 'from') resendUploadBytes(prog, clock(), sent, null, false, { reload: !!(x && x.reload) });
          else (how ? resendUploadBytes : recordUploadBytes)(prog, clock(), sent);
          drawLine();
        },
        onProgress: (d) => { uploadFilesDone(prog, d); drawLine(); },
        resume: resumeRoad, signal: ctl.signal,   // B-e0c3: the resume road; the line's Cancel
        mark: uploadMark(), askLanded,   // B-e0c3 (r8078 (11)): after an unknown outcome nothing is placed twice on the kept folder
        onState: (s) => { if (s.kind === 'paused') pauseUpload(prog); drawLine(); },
      });
      stopTick();
      const { uploaded, failed } = res;
      // B-e0c3: a pause past its tries ends with a Retry that goes on from what the hub holds (the same file, asked again)
      const pausedNames = new Set(failed.filter((f) => f && f.code === 'upload_resume_paused').map((f) => f.name));
      // r8391 (3): a file still being placed when the wait ran out — its Retry asks THAT finish again (by its id), never sends a byte again
      const placingIds = new Map(failed.filter((f) => f && f.code === 'upload_resume_placing' && f.params && f.params.id).map((f) => [f.name, f.params.id]));
      const nameOf = (f) => f._relPath || f.webkitRelativePath || f.name;
      if (pausedNames.size || placingIds.size) batch.retry = () => { const again = files.filter((f) => pausedNames.has(nameOf(f)) || placingIds.has(nameOf(f))); return this.uploadFiles(again, placingIds.size ? { finishIds: placingIds } : {}); };
      // B-1db4 (its second read's S): a name standing after an UNKNOWN outcome is `there` (this upload's own earlier placing, most
      // likely: the check found it free) — its path goes in the box like a landed one, and it is said as that, never «not uploaded»
      // (its round's S: a folder upload's `there` rows name its TOP, as a landed folder upload's paths do — never each file's path)
      const there = [...(res.there || []).filter((f) => f.path).map((f) => ({ name: f.name, path: f.path })),   // B-e0c3 (11): where the hub says it placed them
        ...[...new Set((res.there || []).filter((f) => !f.path).map((f) => String(f.name).split('/')[0]))].map((n) => ({ name: n, path: (destDir.endsWith('/') ? destDir : destDir + '/') + n }))];
      // B-e0c3 (its pictures' read, ⑤): a batch whose every file is THERE (a finish's answer lost, the hub had placed it) ends its line with
      // those words — never «Upload failed — no files could be read» beside a toast that says they are there
      const thereOnly = !uploaded.length && !failed.length && there.length > 0;
      const thereWords = there.length ? t('{names}: there now — the first send may have placed them; nothing was replaced', { names: listNames(there.map((f) => f.name)) }) : '';
      if (there.length && !thereOnly) showToast(t('{names}: there now — the first send may have placed them; nothing was replaced', { names: listNames(there.map((f) => f.name)) }), { duration: 8000 });
      if (uploaded.length || there.length) this._insertUploadedPaths(destDir, [...uploaded, ...there], upAt);
      const kept = uploaded.find((f) => f && f.keptDir);   // lane chat-attachments-persist: said, never silent
      if (kept) showToast(t('Kept with this conversation in {dir} — {from} is a temporary folder', { dir: kept.keptDir, from: kept.keptFrom }), { duration: 8000 });
      // B-3767: nothing landed — the server's own reason, by name; B-3b03 follow-up (a MUST of its round's point 5): a failure the hub
      // REFUSED by name is said in its words (the reader's language), never «couldn't be read» (src/lib/refusal-doors.js)
      const words = thereOnly ? thereWords : uploadOutcomeWords(uploaded, failed, { t, fsErrorText });
      const said = res.cancelled ? (uploaded.length ? t('Upload cancelled — {n} file(s) had landed before it', { n: uploaded.length }) : t('Upload cancelled')) : words;   // B-e0c3: a Cancel is no failure
      this._uploadEnd(batch, said, !!said && !res.cancelled && !thereOnly);
    } catch (e) {
      stopTick();
      this._uploadEnd(batch, t('Upload failed: {msg}', { msg: e.message }), true);
    }
  }

  // Resolve the configured upload folder against the session cwd. Empty →
  // cwd (default). Absolute (/… or ~/…, the server expands ~ to ITS home) →
  // used verbatim. Relative → joined under cwd (one collect-here folder, e.g.
  // "Downloads"). For remote sessions the path is on the remote, same as cwd.
  _resolveUploadDir(cwd) {
    const d = (this._getUploadDir() || '').trim();
    if (!d) return cwd;
    if (d.startsWith('/') || d.startsWith('~')) return d;
    return cwd.replace(/\/+$/, '') + '/' + d.replace(/^\/+/, '');
  }

  _insertUploadedPaths(cwd, uploaded, since) {
    const base = cwd.replace(/\/+$/, '');
    // One entry per top-level item: a file → its own path; a folder → the folder
    // root (deduped across all its uploaded files).
    // lane chat-attachments-persist: the SERVER's absolute path (never «~», never the client's guess — the server may have
    // numbered a same-named file or kept it with the conversation); the client's join is only for an older hub's answer
    const tops = new Set();
    for (const f of uploaded) {
      const name = String(f.name || ''), first = name.split('/')[0];
      if (!first) continue;
      const p = typeof f.path === 'string' && f.path.endsWith(name) ? f.path.slice(0, f.path.length - (name.length - first.length)) : base + '/' + first;
      tops.add(p);
    }
    if (!tops.size) return;
    const quote = (p) => /[\s'"$`\\()]/.test(p) ? `'${p.replace(/'/g, "'\\''")}'` : p;
    const text = [...tops].map((p) => quote(p)).join(' ');
    // THE EDITOR OWNS THE BOX, AND THIS WRITER LANDS LATE (round-6 verifier).
    // Every other programmatic writer runs on the click that caused it; an
    // upload writes the box only after a network round-trip, so an editor
    // opened DURING the upload owns the textarea by the time the paths
    // arrive. Inserting them there put the paths INSIDE the queued message
    // (Send then saved a rewrite the user never typed) and, while a save was
    // in flight, changed the box out from under `_resolvePendingEdit`'s `raw`
    // compare — which reads a changed box as "the user typed something else"
    // and takes the bail-out, so the ok/refused/gone outcomes all silently
    // did nothing. The paths belong to the message being COMPOSED, so they go
    // where that message's text already lives: the stash the edit restores.
    if (this._pendingEdit || this._editingQueueId) { this._stashUploadedPaths(text); return; }
    const ta = this._textarea;
    const start = ta.selectionStart ?? ta.value.length;
    const end = ta.selectionEnd ?? ta.value.length;
    const before = ta.value.slice(0, start);
    const after = ta.value.slice(end);
    const sep = (before && !/\s$/.test(before)) ? ' ' : '';
    const inserted = sep + text + ' ';
    ta.value = before + inserted + after;
    const pos = (before + inserted).length;
    // B-c87d (r364 MUST 3): the box takes the keys back after the upload only if the person did nothing elsewhere since it began
    lateFocus({ focus: () => ta.focus() }, { win: { content: ta.closest('.window-content, .window') || ta.parentElement }, since });
    try { ta.setSelectionRange(pos, pos); } catch {}
    ta.dispatchEvent(new Event('input', { bubbles: true })); // resize + draft save
  }

  /** Where uploaded paths go when a queued message owns the textarea. Same
   *  landing zone as another client's draft sync (law ②): the stash the edit
   *  will hand back — `_pendingEdit.draftBefore` while a save is in flight,
   *  `_editDraftBefore` while the editor is open — and the draft STORE with
   *  it, because that stash is memory-only and the store is what survives the
   *  window closing (law ② keeps the BOX out of the store for the whole edit,
   *  never the stash: `_beginQueueEdit` pins the store to exactly this value).
   *  The toast names where they went: paths that appear in neither the box nor
   *  the edit are the silent failure with a whole upload behind it. */
  _stashUploadedPaths(text) {
    const append = (prev) => {
      const s = typeof prev === 'string' ? prev : '';
      return (s && !/\s$/.test(s) ? s + ' ' : s) + text + ' ';
    };
    if (this._pendingEdit) this._pendingEdit.draftBefore = append(this._pendingEdit.draftBefore);
    else this._editDraftBefore = append(this._editDraftBefore);
    saveDraft('chat', this._sessionId, this._pendingEdit ? this._pendingEdit.draftBefore : this._editDraftBefore);
    showToast(t('Upload finished while a queued message was open for editing — the paths went to your draft, not into the edit'));
  }

  _uploadToastBox() {
    if (!this._uploadToastEl) {
      this._uploadToastEl = document.createElement('div');
      this._uploadToastEl.className = 'chat-upload-toast hidden';
      this._element.appendChild(this._uploadToastEl);
      // r8090 (1): the toasts' place is asked again when this window closes (its own abort signal) — the box gone, the stack back
      const sig = this._getWindowSignal ? this._getWindowSignal() : null;
      if (sig) sig.addEventListener('abort', () => placeToastsSoon(), { once: true });
    }
    return this._uploadToastEl;
  }

  /** B-bf17 (主开发 r8047 (2)): THE BOX ABOVE THE INPUT HOLDS A ROW EACH — an upload's line, then its end words in that same row; a
   *  message of its own. Two uploads at once never write over each other, and a refusal a person must read is never covered: each
   *  row ends by itself (3 s after its words), the box shows while a row stands. */
  _uploadRowOf(batch) {
    const el = this._uploadToastBox();
    if (batch.row && batch.row.parentNode === el) return batch.row;
    const row = document.createElement('div'); row.className = 'chat-upload-row';
    el.appendChild(row);
    batch.row = row;
    return row;
  }
  _uploadSettle() {
    const el = this._uploadToastEl; if (!el) return;
    const rows = [...el.children];
    el.classList.toggle('hidden', !rows.length);
    el.classList.toggle('chat-upload-progress', rows.some((r) => r.classList.contains('chat-upload-row-line')));
    // r8127 (3b): the box wears the error colour's border only when nothing in it still runs (a refusal's row has its own colour)
    el.classList.toggle('chat-upload-toast-error', rows.some((r) => r.classList.contains('chat-upload-row-error')) && !rows.some((r) => r.classList.contains('chat-upload-row-line')));
    placeToastsSoon();   // r8078 (A): the toasts' place asked again — clear of this box while it stands, back when it goes
  }

  /** B-bf17: an upload's progress line in its own row — ONE line where the line's width holds it, else two (chat.css), never cut; above
   *  the box, never over it; never drawn again once its batch has ended */
  _uploadLine(v, batch = {}) {
    const w = uploadLineWords(v);
    if (!w.one || batch.ended) return;
    const row = this._uploadRowOf(batch);
    const one = document.createElement('span'); one.className = 'chat-upload-one'; one.textContent = w.one;
    const two = document.createElement('span'); two.className = 'chat-upload-two';
    const l1 = document.createElement('span'); l1.textContent = w.l1;
    const l2 = document.createElement('span'); l2.textContent = w.l2;
    two.append(l1, l2);
    row.replaceChildren(one, two);
    if (batch.cancel) row.append(this._uploadRowButton('\u2715', t('Cancel upload'), batch.cancel));   // B-e0c3 (r8019 (7)): the line's own Cancel
    row.className = 'chat-upload-row chat-upload-row-line';
    this._uploadSettle();
  }
  _uploadRowButton(text, title, fn) {
    const b = document.createElement('button'); b.className = 'chat-upload-row-btn'; b.textContent = text; b.title = title;
    b.onclick = (e) => { e.stopPropagation(); fn(); };
    return b;
  }

  /** a batch's end: its words in its OWN row (an error's look on that row only); no words ⇒ its row goes now. r8059 (B): a failure's
   *  words stay long enough to be read — 10 s, or until a tap on them; done words keep their 3 s */
  _uploadEnd(batch, msg, isError) {
    batch.ended = true;
    const row = this._uploadRowOf(batch);
    if (!msg) { row.remove(); this._uploadSettle(); return; }
    row.className = 'chat-upload-row' + (isError ? ' chat-upload-row-error' : '');
    row.textContent = msg;
    if (batch.retry) { const go = batch.retry; batch.retry = null; row.append(this._uploadRowButton(t('Retry'), t('Retry'), () => { row.remove(); this._uploadSettle(); go(); })); }   // B-e0c3: goes on from what the hub holds
    this._uploadSettle();
    const leave = () => { if (!row.parentNode) return; row.remove(); this._uploadSettle(); };
    if (isError) row.onclick = leave;
    setTimeout(leave, isError ? UPLOAD_ERROR_MS : 3000);
  }

  /** a message of its own (no working folder, the check's refusal): a row of its own, gone 3 s later */
  _uploadToast(msg, isError) {
    if (msg) this._uploadEnd({}, msg, isError);
  }


  /** Whether currently streaming */
  get isStreaming() { return this._isStreaming; }

  // ── SEND MODES WHILE A TURN RUNS (the Alt+Enter chord + its hint) ────────
  /** The PURE caps→surfaces answer for this session's live queue caps. */
  // optional calls: chat-view and the suites ask the REAL prototype DOM-free (Object.create, no constructor)
  _sendModes() { return composerSendModes(this._queueCaps, { enterSends: !this._expanded && (!!this._isTouch?.() || this._getEnterSends?.() !== false) }); }   // (in the tall box Enter is a new line)
  /** WHAT SENDS FROM THE KEYBOARD, by its name under the button (a bare ⏎ of nine pixels was read by nobody): Enter; with Ctrl or ⌘ in the tall box and where the person set Enter to be a new line; nothing on a touch screen whose Enter is one. What the
   *  press does is at the pointer: it sends, or what the line under the box says while a turn runs */
  _sayKey() {
    const el = this._shortcutHint; if (!el) return; const touch = !!this._isTouch?.(), plain = !this._expanded && (touch ? !!this._getTouchEnterSends?.() : this._getEnterSends?.() !== false);
    const key = touch && !plain ? '' : sendKeyName(plain, IS_MAC()), says = !key ? '' : (this._sendHint && !this._sendHint.classList.contains('hidden') && this._sendHint.textContent) || t('{key} sends', { key }); if (el.textContent !== key) el.textContent = key; if (el.title !== says) el.title = says;
  }

  _showImeHint() {
    if (!this._imeHint) return;
    this._imeHint.textContent = t('Input method just ended — press Enter again to send');
    this._imeHint.hidden = false;
    clearTimeout(this._imeHintTimer);
    this._imeHintTimer = setTimeout(() => { this._imeHint.hidden = true; }, IME_HINT_MS);
  }

  /** May Alt+Enter (and the ≤768px bolt button) act right now? A CAPABILITY
   *  answer only — deliberately not "is there text": the hint and the `when`
   *  predicate must not flicker per keystroke, and an empty composer is
   *  handled by `steerNow()` no-opping exactly like `_send()` does. */
  get steerChordAllowed() { return !!(this._isStreaming && this._sendModes().allowSteerChord); }
  /** …and the second key where it HOLDS (lane claude-steer-inject) — the CAPABILITY alone, never this client's streaming
   *  flag (acceptance r2: a second tab whose flag lagged turned the person's HOLD into a stamped Enter — a hand-over).
   *  An unstamped frame with no turn running is a plain send, so the hold door is always safe to open where it exists. */
  get holdChordAllowed() { return !!this._sendModes().allowHoldChord; }
  /** …and whether Alt+Enter HOLDS right now (acceptance r4): the door exists AND this composer sees a turn running. At
   *  idle the chord is the composer's own Enter (a newline where Enter is one) — the clock button stays a hold at idle
   *  (a button is asked for; a chord is typed through). */
  get holdChordActs() { return this.holdChordAllowed && !!this._isStreaming; }

  /** ALT+ENTER — the session's second door, ONE chord: where plain Enter queues it injects (codex), where Enter itself hands
   *  the message to the running turn (claude) it HOLDS it. @returns {'steer'|'hold'|'send'|'newline'|'ime-swallow'} what it did.
   *  THE HOLD CHORD IS A LIVE-TURN VERB (acceptance r4): the capability decides that it EXISTS, the turn decides that it
   *  ACTS. While this composer sees a turn running it holds; at idle it falls through to the composer's own law — a newline
   *  where Enter is a newline (the expanded composer, chat.enterSends off: the textarea's default), a send only where Enter
   *  sends — and that send carries NO hand-over stamp (a tab whose streaming flag lags may be looking at a running turn:
   *  the wrapper then holds it, acceptance r2). A NEWLINE IS TYPED, never left to the textarea (acceptance r5): Chrome
   *  inserts nothing for Alt+Enter (measured on the product's composer — the textarea's default is a dead key there), so
   *  where Enter is a newline the chord inserts one itself. */
  _altEnter(e) {
    if (this.steerChordAllowed) { e.preventDefault(); if (this._onSteerChord) this._onSteerChord(); else this.steerNow(); return 'steer'; }
    if (this.holdChordActs) { e.preventDefault(); if (this._onHoldChord) this._onHoldChord(); else this.holdNow(); return 'hold'; }
    const act = this._enterGuard.enter(e, { expanded: this._expanded, touch: this._isTouch(), touchEnterSends: this._getTouchEnterSends(), enterSends: this._getEnterSends() !== false });
    if (act === 'send') { e.preventDefault(); this._send({ hold: true }); }
    else if (act === 'newline') { e.preventDefault(); this._typeNewline(); }
    else if (act === 'ime-swallow') { e.preventDefault(); this._showImeHint(); }
    return act;
  }

  /** A newline at the caret, typed: the focused box's own insertText (its Ctrl+Z undoes it), else a range edit + `input`
   *  (the autosize and the draft follow either way). */
  _typeNewline() {
    const ta = this._textarea;
    if (!ta) return;
    const doc = globalThis.document;
    if (doc && doc.activeElement === ta && typeof doc.execCommand === 'function' && doc.execCommand('insertText', false, '\n')) return;
    const a = typeof ta.selectionStart === 'number' ? ta.selectionStart : String(ta.value || '').length;
    const b = typeof ta.selectionEnd === 'number' ? ta.selectionEnd : a;
    if (typeof ta.setRangeText === 'function') ta.setRangeText('\n', a, b, 'end');
    else { const v = String(ta.value || ''); ta.value = v.slice(0, a) + '\n' + v.slice(b); ta.selectionStart = ta.selectionEnd = a + 1; }
    try { ta.dispatchEvent(new Event('input', { bubbles: true })); } catch { }
  }

  /** THE HOLD DOOR'S ACTION: the ordinary send WITHOUT the hand-over stamp — the wrapper keeps a frame that arrives
   *  mid-turn (the .354 queue: a row on the strip, editable, given back by Stop). @returns {boolean} whether it went out */
  holdNow() {
    if (!this.holdChordAllowed) return false;
    return typeof this._send({ hold: true }) === 'string';
  }

  /** THE CHORD'S ACTION. A steer names a QUEUED ITEM (codex's `turn/steer`
   *  takes the app-server's queued-submission id — there is no "send this text
   *  as a steer" verb anywhere), so this sends on the ONE ordinary send path
   *  (draft keep, history ring, dead-socket defenses) and hands the msgId to
   *  the host, which converts it with the SAME 'queue-op' frame the strip
   *  button and the bubble chip use. No second wire shape.
   *  @returns {boolean} whether a message actually went out */
  steerNow() {
    if (!this.steerChordAllowed) return false;
    const r = this._send();
    // ONLY a string is a queueable message's id — `true` means _send took the
    // box for a control frame (/goal, an edit), `false` that it bailed.
    const msgId = typeof r === 'string' ? r : null;
    if (!msgId) return false;   // empty composer / disconnected / not a message — _send already spoke
    this._onSteerSend?.(msgId);
    return true;
  }

  /** Repaint both faces of the chord. Called wherever either input changes:
   *  the streaming flag (showTyping/hideTyping) and the caps (setQueue). */
  _updateSendModes() {
    const modes = this._sendModes();
    const live = !!this._isStreaming;
    if (this._steerBtn) this._steerBtn.classList.toggle('hidden', !(live && modes.allowSteerChord));
    // B-f3d9 follow (主开发 r10099 (4)): the button's words name what it does on THIS harness — where its steer is a stop (the caps'
    // `steerJoinsTurn: false`, composerSendModes' `steerStops`) it says the stop; claude and codex keep the inject words
    if (this._steerBtn) { const w = modes.steerStops ? t('Send now — stops the running turn and sends this first') : t('Send now — inject into the running turn'); if (this._steerBtn.title !== w) { this._steerBtn.title = w; this._steerBtn.setAttribute('aria-label', w); } }
    // the phone's clock button is the hold door's face: the capability alone, like the chord (acceptance r2)
    if (this._holdBtn) this._holdBtn.classList.toggle('hidden', !modes.allowHoldChord);
    if (!this._sendHint) return;
    const show = live && modes.showHint;
    this._sendHint.classList.toggle('hidden', !show);
    const html = show ? ChatInput.sendHintHtml(modes, sendKeyName(modes.enterSends, IS_MAC())) : '';
    if (this._sendHintHtml !== html) { this._sendHint.innerHTML = html; this._sendHintHtml = html; }
    this._sayKey();
  }

  /** PURE markup for the hint (DOM-free testable). Each segment is drawn ONLY
   *  where the harness backs it, so the line never teaches a key that does
   *  nothing here — Enter's door first, then the second key's. The KEY NAME
   *  lives inside the translated phrase (a physical key is not translated, but
   *  "Enter queues" as a sentence is — the owner's own wording is "Enter 排队 ·
   *  Alt+Enter 立即注入" on codex, «Enter 立即送入 · Alt+Enter 排队到回合结束» on
   *  Claude since 2.369.361). `modes` = composerSendModes (enterDoor/altDoor). */
  static sendHintHtml(modes = {}, key = 'Enter') {
    const parts = [];
    const seg = (s) => parts.push(`<span class="chat-send-hint-part">${escHtml(s)}</span>`);
    // chat.enterSends off: the line names the key that sends (Ctrl/⌘+Enter), on every harness
    if (modes.sendSegment) seg(t('{key} sends', { key }));
    if (modes.enterDoor === 'queue') seg(modes.enterSends === false ? t('{key} queues', { key }) : t('Enter queues'));
    if (modes.enterDoor === 'steer') seg(modes.enterSends === false ? t('{key} sends now', { key }) : t('Enter sends now'));
    if (modes.altDoor === 'steer') seg(modes.steerStops ? t('Alt+Enter stops the turn and sends') : t('Alt+Enter injects now'));   // r10099 (4): a steer that is a stop says the stop
    if (modes.altDoor === 'queue') seg(t('Alt+Enter queues until the turn ends'));
    return parts.join('<span class="chat-send-hint-sep">·</span>');
  }

  /** Set the container element for popup positioning (the .chat-view) */
  set popupContainer(el) { this._todoContainer = el; }

  // ── Public API ──

  showTyping(label = t('thinking...'), kind = null) {
    if (!this._streamStatus) return;
    // A TEXT CHANGE NEVER REBUILDS THE BUTTON (2026-09-07 r2 — the live
    // sub-agent counter's own regression, caught by the adversarial verifier).
    // The view re-asserts this line every second while collab traffic ticks
    // and the label CHANGES on every tick (the age), so an "unchanged label"
    // memo can never protect anything: a blind innerHTML rewrite destroyed
    // `.chat-interrupt-btn` once a second. A mousedown whose target leaves the
    // DOM before mouseup fires `click` on the common ancestor (.chat-stream-
    // status, no handler) — the interrupt is lost with no toast and no log
    // (measured: 6/10 trusted clicks delivered while ticking, 10/10 with a
    // stable node; keyboard focus on Stop died within 1.4s, i.e. 100%) in
    // exactly the moment the user believes the turn is wedged and reaches for
    // Stop. So while the turn streams, the button is still there and the KIND
    // (which decides what the button DOES) is unchanged, write ONLY the label
    // text — the button node, its focus and the two-step compaction ARM all
    // survive. _showPending's button-less line has no `.chat-interrupt-btn`,
    // so it always falls through to the full render.
    const liveBtn = this._isStreaming ? this._streamStatus.querySelector('.chat-interrupt-btn') : null;
    const labelEl = liveBtn && this._typingKind === kind ? this._streamStatus.querySelector('.chat-stream-label') : null;
    if (labelEl) {
      if (this._typingLabel !== label) { labelEl.textContent = label; this._typingLabel = label; }
      this._pendingLine = false;
      this._streamStatus.classList.remove('hidden');
      return;
    }
    this._typingLabel = label;
    this._typingKind = kind;
    this._pendingLine = false; // a real turn owns the line now (see _clearPending)
    // Remembered so the button can be re-rendered in place when the pending
    // Stop state ends (the label keeps changing under it while the turn runs).
    this._typingLabel = label; this._typingKind = kind;
    this._streamStatus.innerHTML = `<span class="chat-spinner" aria-hidden="true"></span> <span class="chat-stream-label">${escHtml(label)}</span><button class="chat-interrupt-btn" title="${escHtml(t('Interrupt'))}">\u25A0 ${escHtml(t('Stop'))}</button>`;
    const btn = this._streamStatus.querySelector('.chat-interrupt-btn');
    // A STOP ALREADY IN FLIGHT OWNS THE BUTTON (round-3 review). showTyping is
    // re-run on every label change, so re-applying the pending state HERE is
    // what makes it stick: without it the next "thinking\u2026" repaint handed back
    // a fresh, clickable Stop in the middle of the very window it guards.
    if (this._stopPending) { this._applyStopPending(btn); this._streamStatus.classList.remove('hidden'); this._isStreaming = true; this._updateSendModes(); return; }
    if (kind === 'compacting') {
      // Two-step Stop while a compaction runs (2.365.0): the CLI's only
      // "Compaction canceled." path is an abort signal, and a large
      // conversation compacts for 1–2 minutes — one reflexive click threw the
      // whole attempt away (the userN incident). Arm, then confirm.
      btn.title = t('Click again to cancel the running compaction');
      btn.onclick = () => {
        if (btn.dataset.armed) { this._fireInterrupt(); return; }
        btn.dataset.armed = '1';
        btn.classList.add('chat-interrupt-armed');
        btn.textContent = t('Cancel compaction?');
        setTimeout(() => {
          if (!btn.isConnected) return;
          delete btn.dataset.armed;
          btn.classList.remove('chat-interrupt-armed');
          btn.textContent = '\u25A0 ' + t('Stop');
        }, 4000);
      };
    } else {
      btn.onclick = () => this._fireInterrupt();
    }
    this._streamStatus.classList.remove('hidden');
    this._isStreaming = true;
    this._updateSendModes();   // the chord and its hint exist only while a turn runs
  }

  /** Programmatic send through the FULL _send path (draft keep, history ring,
   *  dead-socket defenses) — for in-chat action buttons such as Compact now
   *  and the design request. Answers `false` when it REFUSED (nothing typed
   *  was touched), so the control that fired it can stay usable and keep the
   *  words the user typed into IT (chat-renderers re-enables its button;
   *  the design dropdown keeps the brief).
   *
   *  THE EDITOR OWNS THE BOX (round-5 verifier). While a queued message is
   *  open for rewriting (`_editingQueueId`) or its save is unanswered
   *  (`_pendingEdit`), the textarea is not a draft box: it holds THAT
   *  message, and `_send` SAVES it as an `edit` op instead of posting a
   *  message. Writing an action into it did three wrong things at once — the
   *  queued message was silently rewritten to the action's text, the action
   *  never reached the agent, and the unsent rewrite (which law ② deliberately
   *  keeps OUT of the draft store for the whole edit, so it lives nowhere
   *  else) was destroyed. Same answer as the sibling guard in _beginQueueEdit:
   *  refuse OUT LOUD and touch nothing.
   *
   *  AND THE ACTION SPENDS NOTHING OF THE USER'S (same audit). `_send` clears
   *  the box, PINS the draft store to what it sent, and folds any pending
   *  attachments into the frame — so an action fired over a half-typed prompt
   *  used to delete it from both the box and the store, and to hand the user's
   *  pasted screenshots to `/compact`. Both are put back around the send.
   *  The text is an ACTION, never a user command that arms a draft-protected
   *  slot of its own (`/goal`) — those belong on the normal Send path.
   *
   *  …EXCEPT WHEN THE PAYLOAD IS THE USER'S OWN WORDS (`carriesUserText`,
   *  round-8 verifier). This method has TWO kinds of caller and round-7
   *  released the slot and the store for both of them:
   *    · an ACTION (`Compact now`) — a fixed string the product authored. It
   *      owns nothing: releasing is exactly right, and arming a slot for it
   *      would type `/compact` into the user's box on the next disconnect.
   *    · the DESIGN REQUEST — a message BUILT AROUND A BRIEF THE USER TYPED,
   *      into a dropdown that closes the moment the send is accepted. The
   *      slot `_send` arms is then the ONLY copy: with it released, a send
   *      that died in a half-open socket vanished with zero trace, where the
   *      round-6 code (whose release sat inside `if (keptText.trim())`, i.e.
   *      never ran for the dropdown's empty box) had restored it with a
   *      notice. So `carriesUserText` keeps `_send`'s OWN pin — slot and
   *      store — whenever there is no older send to hand back to.
   *  An older unconfirmed send still wins either way: it is the user's too,
   *  it is older, and it is what the action displaced. DEFAULT is the ACTION
   *  semantics, so a caller that forgets the flag releases (loses a rescue at
   *  worst) instead of leaving somebody else's text armed in the box. */
  sendText(text, { carriesUserText = false } = {}) {
    if (!this._textarea) return false;
    if (this._editingQueueId || this._pendingEdit) {
      showToast(t('Finish or cancel the queued-message edit first — the action was not sent'), { type: 'error' });
      return false;
    }
    const keptText = this._textarea.value;
    const keptAttachments = this._attachments;
    // WHAT THE ACTION IS ABOUT TO DISPLACE, captured BEFORE `_send` runs: the
    // slot (`_send` overwrites `_pendingSend`) and the draft store (`_send`
    // PINS it to the action's own text). Both belong to the user and both are
    // put back below whenever they are the user's: "the box was empty" is the
    // ordinary state of an action button, not a case with nothing to restore,
    // and the ONE exception (a `carriesUserText` payload with no older send to
    // hand back to) is spelled out at the release itself.
    const prevPendingSend = this._pendingSend;
    const prevDraft = loadDraft('chat', this._sessionId);
    if (keptAttachments.length) { this._attachments = []; this._renderAttachments(); }
    const given = this._given; this._given = null;   // row B-1e68: …and what is still on its way into the person's own message holds no action back
    this._textarea.value = String(text || '');
    let sent = false;
    try { sent = this._send() !== false; } finally { this._given = given; }
    // B-437e: an ACTION's kept entry has EMPTY words — its text is never given back as the person's, but its refusal is said
    if (sent && !carriesUserText && this._sentAwaiting && this._sentAwaiting.has(this._lastSentId)) this._sentAwaiting.set(this._lastSentId, { text: '', attachments: [], action: true });
    if (keptAttachments.length) { this._attachments = keptAttachments; this._renderAttachments(); }
    // THE BOX COMES BACK UNCONDITIONALLY (round-6 verifier). Gating the
    // restore on `keptText.trim()` covered only the case where there was
    // something to give back — but the ACTION's own text is in the box on
    // every bail-out (`_send` refuses a dead socket before it clears
    // anything), so an EMPTY box was left holding `/compact`, one Enter away
    // from being posted as a chat message, with nothing on screen saying how
    // it got there. Writing `keptText` back is a no-op when `_send` took the
    // box (it already emptied it), so one line answers both halves.
    this._textarea.value = keptText;
    // THE DRAFT SLOT GOES BACK TOO (round-7 verifier; round-8 scoped it by who
    // AUTHORED the payload, see the header). `_send`
    // pinned the store to the action's own text and armed `_pendingSend` so a
    // dead socket could restore it — an ACTION is not a user message and owns
    // neither. Leaving the slot armed did two different kinds of damage, and
    // the round-6 fix sat INSIDE `if (keptText.trim())`, so neither was fixed
    // for the ordinary case: an action button clicked over an EMPTY box.
    //   · with an older unconfirmed send, `_send` had OVERWRITTEN its slot, so
    //     a message the USER sent seconds ago lost its dead-socket protection
    //     and its pinned draft — it would vanish with the socket instead of
    //     coming back with its "may not have been sent" notice;
    //   · with NO older send, the action armed the slot for ITSELF, so a later
    //     disconnect typed `/compact` into the user's empty input under a
    //     toast telling them their message had been restored.
    // Handing the previous slot back is exactly the old `= null` when there
    // was none — UNLESS this payload carries the user's own words and there is
    // no older send to hand back to (round-8): then `_send`'s pin is the only
    // copy of what they typed and releasing it is the silent loss above.
    if (prevPendingSend) this._pendingSend = prevPendingSend;
    else if (!carriesUserText) this._pendingSend = null;
    if (keptText.trim()) {
      this._autoSize?.();
      // The store is written HERE rather than left to the 300 ms debounce
      // (`_send` cancelled the pending autosave and pinned the store to its
      // own text), so the prompt that came back to the box is durable again.
      // (This overwrites `_send`'s pin even for a `carriesUserText` payload:
      // the box text is the user's too, it is the copy they can SEE, and the
      // dead-socket notice degrades honestly to "the input already had text".)
      saveDraft('chat', this._sessionId, keptText);
    } else if (!carriesUserText || prevPendingSend) {
      // Nothing of the user's was in the box — but the action still pinned the
      // store to its own text, which would come back as this session's draft
      // on the next window open (and, with the slot released, is never cleared
      // by the delivery echo either). Put back what was actually there;
      // `loadDraft` answers '' for "nothing", which is what `clearDraft` writes.
      // Skipped for a `carriesUserText` payload keeping its own slot: that pin
      // is what `setDisconnected` restores from and what `confirmDelivery`
      // clears once delivery is proven, so it is transient by construction.
      saveDraft('chat', this._sessionId, prevDraft);
    }
    return sent;
  }

  hideTyping() {
    if (!this._streamStatus) return;
    // The turn ended — whatever the Stop was waiting for has happened. Clear
    // the streaming flag FIRST: _endStopPending repaints a live status line,
    // and this one is on its way out.
    this._isStreaming = false;
    this._updateSendModes();
    this._endStopPending();
    this._streamStatus.classList.add('hidden');
    this._streamStatus.innerHTML = '';
    this._typingLabel = null;
    this._typingKind = null;
    this._drawWordWait?.();   // 主开发 r11684 M1: a wait's line stands while the wait stands (the view's drop handler clears this line right after the drop)
  }

  // ── Stop, once (round-3 review) ─────────────────────────────────────────
  // Between the click and the turn actually ending there is a REAL window: the
  // codex wrapper empties the app-server queue first and that sweep is capped
  // at ~6s against a wedged app-server (and the claude lane's own §11
  // delayed-fallback SIGINT is 2s behind the protocol interrupt). A second
  // click inside it is a second `interrupt` frame — the wrapper now coalesces
  // duplicates, but the honest fix is for the button to SAY it is working
  // instead of inviting the click. Bounded by construction: the state is
  // cleared by the turn ending (hideTyping, which every end — result,
  // task_failed, interrupted — reaches) OR by the fallback timer, so it can
  // never wedge the only control that stops a running agent.
  // A second attached client's Stop is unaffected: it is a different browser,
  // and the wrapper's single-flight is what makes those two frames one sweep.
  static get STOP_PENDING_MS() { return 8000; }

  _fireInterrupt() {
    if (this._stopPending) return;
    this._stopPending = true;
    this._applyStopPending();
    clearTimeout(this._stopPendingTimer);
    this._stopPendingTimer = setTimeout(() => {
      this._stopPendingTimer = null;
      // The turn outlived the whole interrupt budget: hand the control back
      // rather than leave a dead button (it may be the retry that lands).
      this._endStopPending();
    }, ChatInput.STOP_PENDING_MS);
    this._onInterrupt?.();
  }

  /** Paint the in-flight Stop: disabled, and saying what it is doing. */
  _applyStopPending(btn) {
    const el = btn || this._streamStatus?.querySelector('.chat-interrupt-btn');
    if (!el) return;
    el.disabled = true;
    el.onclick = null;
    delete el.dataset.armed;
    el.classList.remove('chat-interrupt-armed');
    el.classList.add('chat-interrupt-pending');
    el.textContent = t('Stopping…');
    el.title = t('Stopping the current turn…');
  }

  /** Leave the pending state and give the live button back (same label). */
  _endStopPending() {
    clearTimeout(this._stopPendingTimer);
    this._stopPendingTimer = null;
    if (!this._stopPending) return;
    this._stopPending = false;
    if (this._isStreaming) {
      // The 2.369.57 label-only repaint keeps an EXISTING button untouched —
      // which here is the disabled "Stopping…" one. Drop it first so showTyping
      // takes its full-render path and hands back a live Stop (the 8 s fallback
      // and a turn boundary both come through here; a dead button after either
      // is the exact wedge this state promised never to produce).
      this._streamStatus?.querySelector('.chat-interrupt-btn')?.remove();
      this.showTyping(this._typingLabel ?? t('thinking...'), this._typingKind ?? null);
    }
  }

  /** The label currently on the stream-status line (null = not streaming). */
  get typingLabel() { return this._isStreaming ? this._typingLabel : null; }

  /** `news`: the agent has just written it (never a list that is read again) */
  updateTodos(todos, { news = false } = {}) {
    this._todos = todos; if (news) this._todosGone = false;
    this._updateTodoDisplay();
  }
  /** row B-5e94: the live row's `todoOff` — a person has put this step away, on whichever device, or it is of a turn before (src/server/hints-seen.js) */
  setTodosOff(off) { if (off) this._todosGone = false; if (!!off === !!this._todosOff) return; this._todosOff = !!off; this._updateTodoDisplay(); }
  _putTodosAway() { const shown = { done: this._todos.filter((x) => x.status === 'completed').length, total: this._todos.length }; this._todosGone = true; this._updateTodoDisplay(); putAway(this._sessionId, { what: 'step', shown }, { back: () => { this._todosGone = false; this._updateTodoDisplay(); } }); }

  /** REPLACE the completion list (never append): the harness pushes the WHOLE
   *  list every time it changes (claude `commands_changed`, ACP
   *  `available_commands_update`), and a command that disappeared upstream
   *  must disappear here. `terminal` is the terminal-BOUND subset to hide
   *  (§2.6) — absent on old CLIs and on harnesses with no such split, which
   *  filters nothing. Callers may pass names with or without a leading slash;
   *  slashCompletionList (PURE, agent-meta.js) is the ONE place that decides. */
  setSlashCommands(cmds, { terminal = null } = {}) {
    this._slashCommands = slashCompletionList(cmds, terminal);
  }

  /** the box is emptied of a word that was taken here (`re`, the whole of it), its draft with it; whatever else stands there by now stays */
  dropWord(re) {
    if (!this._textarea || !re.test(this._textarea.value.trim())) return;
    clearTimeout(this._draftTimer); this._draftTimer = null;
    this._textarea.value = ''; this._textarea.style.height = ''; saveDraft('chat', this._sessionId, '');
  }

  setReadOnly() {
    // row B-cf46: nobody types here from now on, so what the autosave still owes is saved NOW: a Resume takes what the hub holds
    if (this._draftTimer && this._textarea) { clearTimeout(this._draftTimer); this._draftTimer = null; saveDraft('chat', this._sessionId, this._textarea.value); }
    if (this._textarea) {
      this._textarea.disabled = true;
      this._textarea.placeholder = t('Session ended');
    }
    this._element.style.display = 'none';
    this._given?.end();   // row B-1e68: nothing is fetched for a box that nobody sees; the hub keeps its rows for the next run's
  }

  /** 主开发 r13614 (L2, lane lg-providers): a window HELD until the hub's word (a fork's load the hub let go — did it land, did it end?)
   *  offers no input: hidden; given back exactly as it was when the word says the window goes on */
  setHeld(held) {
    if (!this._element) return;
    if (held) {
      if (this._held) return;
      this._held = { display: this._element.style.display };
      this._element.style.display = 'none';   // not offered: no box, no Send (never a greyed control)
    } else if (this._held) {
      this._element.style.display = this._held.display;
      this._held = null;
    }
  }

  /** ONE answer to "the text we were holding for you may never have gone out"
   *  — shared by the three places that hold text for an unanswered frame (an
   *  unconfirmed send, and the two `/goal` twins: a dead socket and the 10 s
   *  silence). Each of them independently grew the same shape and then drifted
   *  apart: all three guard the restore on a FREE box (the user keeps drafting
   *  while a frame is out, and those keystrokes are theirs), but two of them
   *  still announced "your command was restored to the input" unconditionally
   *  — a report of a rescue that did not happen, which the user reads as "my
   *  text is safe in the box" and acts on (round-7 verifier).
   *
   *  The sentence is chosen by WHAT ACTUALLY HAPPENED, which is three states,
   *  not two: nothing to restore (`noneMsg` — an attachments-only send carries
   *  text `''`), restored into a free box (`restoredMsg`), or the box was
   *  occupied and left alone (`keptMsg`). `noneMsg` is required of any caller
   *  whose text can be empty; the goal twins pass the `/goal …` command the
   *  regex matched, which is never empty, and say so at the call site.
   *  Answers the outcome so a caller (and a test) can assert on it. */
  _announceUnsent(text, { restoredMsg, keptMsg, noneMsg }) {
    if (!text) {
      showToast(noneMsg || keptMsg, { type: 'error' });
      return 'none';
    }
    if (this._textarea && !this._textarea.value.trim()) {
      this._textarea.value = text;
      this._textarea.dispatchEvent(new Event('input', { bubbles: true })); // resize + draft save
      showToast(restoredMsg, { type: 'error' });
      return 'restored';
    }
    showToast(keptMsg, { type: 'error' });
    return 'kept';
  }

  /** Words back into the box (B-437e — a rewind gives the person's message back): written only into an EMPTY box (what
   *  the person is writing now is never overwritten). Answers 'restored' | 'kept' | 'none' — the caller words the toast. */
  putBack(text) {
    if (!text) return 'none';
    if (!this._textarea || this._textarea.value.trim()) return 'kept';
    this._textarea.value = text;
    this._textarea.dispatchEvent(new Event('input', { bubbles: true })); // resize + draft save
    return 'restored';
  }

  /** WHERE THIS WAS TYPED (row B-f5dc): a message says which conversation its page showed. A chat may have been cleared since, on another page or by a plan's fresh start, before this one hears of it: the hub sends such words back in place of
   *  handing them to the new conversation. Who types the clear here means what follows for the new one, so nothing is said behind it, till the page shows another → { typedIn } or {} */
  _typedIn(text) {
    const id = this._getConversation?.() || null; if (!id || id === this._clearTyped) return {};
    this._clearTyped = /^\/(?:clear|reset|new)(?:\s|$)/i.test(String(text || '').trim()) ? id : null;
    return { typedIn: id };
  }

  /** The hub refused this send by name while a rewind is out (B-437e `rewind-out`): THAT send's own words (matched by its
   *  msgId) come back into an EMPTY box, its pictures into an empty tray. Answers like putBack. */
  refusedSend(msgId) {
    const p = msgId && this._sentAwaiting ? this._sentAwaiting.get(msgId) : null;
    if (!p) return null;                       // this box did not send it (another view of the conversation): nothing to say
    this._sentAwaiting.delete(msgId);
    if (this._pendingSend && this._pendingSend.msgId === msgId) this._pendingSend = null;
    this._wordWaitEnds('given', msgId);   // r11634: the refusal's road speaks for a send that waited for the hub's word
    if (p.action) return 'action';            // an action (Compact now): nothing goes back into the box; the view says it
    const put = this._wordsBack(p ? p.text : '', msgId);
    // the pictures come back WITH the words, after any the person added since — none of theirs removed (主开发 r6527); an open queue
    // edit refuses pictures, so they wait in the tray for the box's next send, as a person's own picked ones would
    const pics = !!(p && p.attachments && p.attachments.length);
    if (pics && this._given) { const still = new Set(this._given.back(p.attachments.map((a) => a.rowId).filter(Boolean))); for (const a of p.attachments) if (a.rowId && !still.has(a.rowId)) delete a.rowId; }   // row B-1e68: a row that is over by now leaves its picture here as one of the person's own
    if (pics) this._picsBack(p.attachments);
    return put === 'none' && pics ? ((this._editingQueueId || this._pendingEdit) ? 'pictures-waiting' : 'pictures') : put;   // 主开发 r11325 G3: pictures given back alone say where they are
  }

  /** A REFUSED SEND's WORDS COME BACK, WHATEVER THE BOX HOLDS NOW (row B-437e, 主开发 r6527 — a send refused by name gives its words
   *  back): an empty box takes them (putBack); a box holding words typed since takes them IN FRONT, a blank line between — the Stop
   *  put-back's own landing (src/queue-putback.js landDraftPrepend: every typed character kept, the caret with the person's own text),
   *  one save; a queued message open for editing owns the box, so they go in front of the draft the edit hands back, and into the
   *  draft store (the road an upload's paths take then). Never over a person's words. Answers restored · prefixed · stashed · none */
  _wordsBack(text, id = null) {
    if (!text) return 'none';
    const among = id == null || !this._textarea ? null : this._amongThoseBack?.(this._pendingEdit ? this._pendingEdit.draftBefore : this._editingQueueId ? this._editDraftBefore : this._textarea.value, id, text);
    if (this._editingQueueId || this._pendingEdit) {
      const before = (prev) => { const s = typeof prev === 'string' ? prev : ''; return among ? among.value : s.trim() ? text + PUTBACK_SEP + s : text; };
      if (this._pendingEdit) this._pendingEdit.draftBefore = before(this._pendingEdit.draftBefore);
      else this._editDraftBefore = before(this._editDraftBefore);
      saveDraft('chat', this._sessionId, this._pendingEdit ? this._pendingEdit.draftBefore : this._editDraftBefore);
      return 'stashed';
    }
    const put = this.putBack(text);
    if (put !== 'kept' || !this._textarea) return put === 'kept' ? 'none' : put;
    const prefix = text + PUTBACK_SEP;
    const r = among || landDraftPrepend({ current: this._textarea.value, selStart: this._textarea.selectionStart, selEnd: this._textarea.selectionEnd, value: prefix, prepended: prefix.length });
    clearTimeout(this._draftTimer); this._draftTimer = null;   // no pending autosave writes back the box it read before
    this._textarea.value = r.value;
    if (typeof document !== 'undefined' && document.activeElement === this._textarea) { try { if (typeof this._textarea.setSelectionRange === 'function') this._textarea.setSelectionRange(r.selStart, r.selEnd); } catch { } }   // r6573 (2): only the box the person is in
    this._autoSize?.();
    saveDraft('chat', this._sessionId, r.value);
    return among && !among.since ? 'restored' : 'prefixed';
  }
  /** SEVERAL OF THEM STAND IN THE ORDER THEY WERE SENT, whichever comes back first: a Stop refuses what waited one by one, the oldest first; an attach names the lost ones newest first. `_backHead`: those that stand at the head of the box, as they
   *  came back. → the box with this one in its place among them (`since`: something was typed behind them); null: none stands there any more as it came, so this one is the first */
  _amongThoseBack(value, id, text) {
    const now = typeof value === 'string' ? value : '', was = this._backHead || [], head = was.map((x) => x.text).join(PUTBACK_SEP), stand = was.length > 0 && now.startsWith(head) && (now.length === head.length || now.startsWith(PUTBACK_SEP, head.length));
    const sentAt = (x) => Number(String(x).split('-')[0]), list = this._backHead = stand ? [...was] : []; let i = list.length; while (i > 0 && sentAt(list[i - 1].id) > sentAt(id)) i--;
    list.splice(i, 0, { id, text }); if (!stand) return null;
    const at = i ? list.slice(0, i).map((x) => x.text).join(PUTBACK_SEP).length : 0, box = this._textarea, rest = now.slice(head.length), moved = (n) => (n > at || (n === at && (!i || !rest)) ? n + text.length + PUTBACK_SEP.length : n);   // (the caret stays behind them all where nothing was typed since)
    return { value: list.map((x) => x.text).join(PUTBACK_SEP) + rest, selStart: moved(box.selectionStart), selEnd: moved(box.selectionEnd), since: rest.trim() !== '' };
  }

  /** These words go to the agent by another press now («Send my message again» of the sign-in card): they leave the box, where the end of the conversation had put them back, and the rest stands as it
   *  is (主开发 r18857). In the store before that start, which takes this box along → did they stand there? */
  letGo(words) {
    const rest = this._textarea ? swapPart(this._textarea.value, String(words || ''), '') : null;
    if (rest === null) return false;
    clearTimeout(this._draftTimer); this._draftTimer = null;
    this._textarea.value = rest;
    this._autoSize?.();
    saveDraft('chat', this._sessionId, rest);
    return true;
  }

  /** row B-437e's follow (主开发 r6573 (3)): pictures a refused send gave back while a queued message was open for editing waited out of
   *  the tray (the edit refuses pictures); the edit closed — cancelled, or its save answered — so they come into the tray now, after
   *  the person's own. → how many came */
  _releasePicsAfterEdit() {
    if (this._editingQueueId || this._pendingEdit || !this._picsAfterEdit || !this._picsAfterEdit.length) return 0;
    const n = this._picsAfterEdit.length;
    this._attachments = [...(this._attachments || []), ...this._picsAfterEdit]; this._picsAfterEdit = null; this._renderAttachments();
    return n;
  }
  /** How many given-back pictures wait for the open edit to close (the view's words say where they are). */
  picsWaitingForEdit() { return (this._picsAfterEdit && this._picsAfterEdit.length) || 0; }

  /** The hub drew this send's message (its own id): nothing to give back for it any more. B-574d «big message»: a send the hub HELD is
   *  drawn BEFORE the hub's word that its wait ended, and until its entry went confirmDelivery passed it over — its own record proves it,
   *  here: left armed, a link dropped in that moment gave back words of a message that had gone (one press sent it twice). */
  sentLanded(msgId) {
    if (this._sentAwaiting && msgId) this._sentAwaiting.delete(msgId);
    if (msgId && this._pendingSend && this._pendingSend.msgId === msgId) this.confirmDelivery();
    this._wordWaitEnds('taken', msgId);   // r11634: a landed send's wait ends, nothing back
  }
  /** THE WORDS OF A MESSAGE THAT STANDS IN THE CHAT, WAITING, DO NOT STAND IN A BOX AS WELL (row B-fea9). The page that sent it pins them as the draft, against a hub that ends in between; every other page of the
   *  conversation, a reload of that one too, drew that draft, and one Enter sent them twice. Here they are only not SHOWN: the stored draft stays until the message goes (the hub takes it off as well: src/server/queue-putback.js
   *  wentOff), and shows again where the message comes back. `rows`: the hub's list; none given: the last one (a draft came behind it). `went`: the one that is drawn now, `off`: those the hub says went: their words do not show again. `handed`: an edit is over, and the box has its draft from there */
  waitingHere(rows = this._waitRows || [], { went = null, off = null, handed = false } = {}) {
    const box = this._textarea, same = (r, v) => typeof v === 'string' && v !== '' && (r.cut ? v.startsWith(r.text) && (r.chars == null || v.length === r.chars) : v === r.text), stored = () => loadDraft('chat', this._sessionId);
    const gone = new Set([went, ...(off || [])].filter((id) => id != null).map(String)), drawn = [...(this._waitRows || []), ...rows].filter((r) => gone.has(String(r.msgId))), stand = this._waitRows = rows.filter((r) => !gone.has(String(r.msgId))), waits = (v) => stand.some((r) => same(r, v));
    const show = (v) => { box.value = v; this._draftTaken = v; this._autoSize?.(); };
    if (!box || this._editingQueueId || this._pendingEdit) return;
    if (waits(box.value) && stored() === box.value && (handed || this._draftTaken === box.value)) { this._standsInChat = box.value; show(''); return; }   // (taken from the store: the same words typed here once more are a person's)
    const v = this._standsInChat;
    if (!v || waits(v)) return;
    this._standsInChat = null;
    if (!drawn.some((r) => same(r, v)) && !box.value && stored() === v) show(v);
  }
  /** Do the words of a message that waited stand in this box again (or in what an open edit hands back to it), and its `n` pictures in the tray (src/lib/chat-waits.js)? As a paragraph of their own, for that is how they come back */
  holdsWords({ text, cut, n = 0 }) {
    const edit = this._pendingEdit ? this._pendingEdit.draftBefore : this._editingQueueId ? this._editDraftBefore : null, box = edit != null ? edit : (this._textarea && this._textarea.value) || '';
    if (this._element?.style?.display === 'none' || (n && !this._traysHold(n))) return false;   // (a box that nobody sees holds nothing for anybody; and what the store has and the box does not show is not seen either)
    if (!text) return n > 0;
    for (let i = box.indexOf(text); i >= 0; i = box.indexOf(text, i + 1)) { const end = i + text.length; if ((i === 0 || box.startsWith(PUTBACK_SEP, i - PUTBACK_SEP.length)) && (cut || end === box.length || box.startsWith(PUTBACK_SEP, end))) return true; }
    return false;
  }
  _traysHold(n) { return this._attachments.length + (this._picsAfterEdit || []).length + (this._given ? this._given.chips().length : 0) >= n; }
  /** …and a send that this box still keeps, whose words the store has brought into it already: a hub gave them back while this page was away, and it, or the conversation, has ended since, so nobody says so (`given`, below). → true: it is let go of,
   *  with nothing put in front of what stands there; pictures that did not come back that way come from here */
  standsGivenBack(id) {
    const p = this._sentAwaiting ? this._sentAwaiting.get(id) : null, pics = (p && p.attachments) || [];
    if (!p || p.action || !p.text || !this.holdsWords({ text: p.text })) return false;
    if (pics.length && !this._traysHold(pics.length)) this._picsBack(pics);
    this.sendsGivenBack([id]);
    return true;
  }
  /** THE HUB GAVE THESE BACK ITSELF (row B-fea9; `given` in an attach's answer): they were refused while no page was there to keep them, and stand in the store of the boxes already, with their pictures. This box lets go of them, and says nothing */
  sendsGivenBack(ids) {
    for (const id of Array.isArray(ids) ? ids.map(String) : []) {
      if (!this._sentAwaiting || !this._sentAwaiting.delete(id)) continue;
      if (this._pendingSend && this._pendingSend.msgId === id) this._pendingSend = null;
      if (this._inDoubt) this._inDoubt.delete(id);
      this._wordWaitEnds('given', id);
    }
  }
  /** The words of a send this box still keeps, '' = none */
  sentWords(msgId) { const p = msgId && this._sentAwaiting ? this._sentAwaiting.get(msgId) : null; return p && !p.action && typeof p.text === 'string' ? p.text : ''; }
  /** Does this box keep that send (sent here, not yet drawn, refused or given back)? */
  keepsSend(msgId) { return !!(this._sentAwaiting && this._sentAwaiting.has(msgId)); }
  /** A send another hand of this page made for this window (the Fork dialog's first message, a resume's): kept like a typed one — refused, or held by a
   *  hub that ended, its words come back into the box and the reason is said (B-574d «big message», round 438: nobody knew its id, so nothing was). */
  keepSend(msgId, text) { (this._sentAwaiting || (this._sentAwaiting = new Map())).set(msgId, { text, attachments: [] }); }

  /** row B-437e's follow (r6573 (1); 主开发 r11186 F2): THIS send's words were given back (the connection-lost road) — never twice:
   *  its kept entry keeps only its PICTURES (a refusal after the reconnect gives them back, the words not again); with none it goes */
  _wordsGivenBack(id) {
    const p = id && this._sentAwaiting ? this._sentAwaiting.get(id) : null;
    if (!p) return;
    const all = !p.action && Array.isArray(p.attachments) ? p.attachments : [], still = new Set(this._given ? this._given.back(all.map((a) => a.rowId).filter(Boolean)) : []), rows = all.filter((a) => still.has(a.rowId)), rest = all.filter((a) => !still.has(a.rowId));
    if (rest.length) this._sentAwaiting.set(id, { ...p, text: '', attachments: rest });
    else this._sentAwaiting.delete(id);
    if (rows.length) this._picsBack(rows);   // row B-1e68: a picture the hub's list has comes back with its words; did the hub take the message after all, its next list is without it, and it leaves the tray again
  }
  /** pictures of a send that did not go stand in the message again, behind what the person added since; while a queued message is open for editing they wait outside (r6573 (3)) */
  _picsBack(list) {
    if (this._editingQueueId || this._pendingEdit) this._picsAfterEdit = [...(this._picsAfterEdit || []), ...list];
    else { this._attachments = [...(this._attachments || []), ...list]; this._renderAttachments(); }
  }

  /** 主开发 r11400 (G4 points 5 and 6): THE SENDS THE CONNECTION LOST, JUDGED AT A RESUME. ChatView calls this once an attach
   *  answered AS A RESUME (the hub's ring held every frame after ours) and its replay is APPLIED — a send the replay carried has
   *  landed by then (its create op, as live). Of the sends in doubt since the socket died: one the wrapper holds in its input queue
   *  (`queued`, the attach's own queue rows) is taken and waits for its record; one this socket held and sent at the reopen
   *  (`reopened`) reached the hub over the new connection and is answered there; a press's entry carries nothing of the person's;
   *  ANY OTHER still kept is NOT TAKEN — returned, to be given back once through the refusal's own road */
  //  主开发 r11504: THE JUDGEMENT STANDS ON A FACT FROM THE HUB — given back only an id this page NAMED at its re-attach (`named`) and the
  //  hub answered for as not taken (absent from `taken`) within its reach (`reachMs`: an age; the id carries this page's own instant, so
  //  its age is read on this page's clock). An id older than the reach is NOT KNOWN — not judged, it waits as before; an answer with no
  //  such field judges nothing
  judgeLostSends({ queued = new Set(), reopened = new Set(), named = null, taken = null, reachMs = null, now = Date.now() } = {}) {
    const doubt = this._inDoubt;
    this._inDoubt = null;
    if (!doubt || !this._sentAwaiting || !named || !Array.isArray(taken) || !Number.isFinite(reachMs)) { this._wordWaitEnds('unjudged'); return []; }   // r11634: the hub cannot say — today's road, once
    const took = new Set(taken.map(String));
    const back = [...doubt].filter((id) => { const p = this._sentAwaiting.get(id); return !!p && !p.action && !queued.has(id) && !reopened.has(id) && named.has(id) && !took.has(id) && ageWithin(now - sentInstantOf(id), reachMs); });
    // r11634: a send that waited for the hub's word — given back (the refusal's road, by the caller) or TAKEN (listed taken, in a queue row,
    // sent again at the reopen, landed) ends silently; one not judged (not named, older than the reach) takes today's road, once
    const w = this._wordWait;
    if (w && !back.includes(w.id)) this._wordWaitEnds(took.has(w.id) || queued.has(w.id) || reopened.has(w.id) || !this._sentAwaiting.has(w.id) ? 'taken' : 'unjudged', w.id);
    return back;
  }
  /** 主开发 r11504: the sends in doubt this page NAMES at its re-attach — the first AWAITING_MAX of the send id's shape (the hub answers those) */
  doubtIds() { return [...(this._inDoubt || [])].filter((id) => SEND_ID_RE.test(id)).slice(0, AWAITING_MAX); }
  /** …any other answer to the attach (a hub restart's new epoch, a rebuilt, lagged or poisoned view) judges nothing: the doubt goes
   *  and the entries wait as before (a refusal by id, or the page's end) */
  dropDoubt() { this._inDoubt = null; this._wordWaitEnds('unjudged'); }   // r11634: a send waiting for the hub's word takes today's road, once

  /** B-574d «big message» (主开发 r15279 (3)): THE HUB HOLDS THIS SEND (`send-wait`: its frame's file still lands, or it stands behind such a
   *  one) — `waits`: nothing that arrives meanwhile proves it went (confirmDelivery passes it over, and its words are pinned again where such a
   *  frame had cleared them already); its end: proven, as any answer proves a send. A hub that ends in between leaves the mark standing:
   *  heldSendsLost gives such a send back. An id this box did not send is nothing to it. The end may come on a NEW socket before that
   *  socket's own attach is answered: a send that waited for the hub's word since the drop has it then, nothing back */
  sendWaits(msgId, waits) {
    const p = msgId && this._sentAwaiting ? this._sentAwaiting.get(msgId) : null;
    if (!p) return;
    if (!waits) { delete p.waits; if (this._pendingSend && this._pendingSend.msgId === msgId) this.confirmDelivery(); this._wordWaitEnds('taken', msgId); return; }
    p.waits = true;
    if (!this._pendingSend && p.text && !p.action && !loadDraft('chat', this._sessionId)) { saveDraft('chat', this._sessionId, p.text); this._pendingSend = { text: p.text, storeBefore: null, msgId }; }
  }
  /** THE ANSWER TO AN ATTACH, after its judgement: which of the sends the hub took (`taken`) it still HOLDS (`waiting`). Still held — taken is
   *  not gone: its words are pinned again (the judgement's «taken» had cleared them), and the next hub that never heard of it gives it back.
   *  No longer held — it went while this page was away and that word was lost: proven, never given back later. A hub that says no
   *  `waiting` held nothing */
  sendsStillHeld(taken, waiting) {
    if (!Array.isArray(taken) || !Array.isArray(waiting)) return;
    const held = new Set(waiting.map(String));
    for (const id of taken.map(String)) this.sendWaits(id, held.has(id));
  }
  /** Which sends that its hub holds this box still keeps the words of */
  keptWaiting() { return [...(this._sentAwaiting || new Map())].filter(([, p]) => p.waits && !p.action).map(([id]) => id); }
  /** Does this box keep a send its hub said it holds? The re-attach then names it, whatever it asks for */
  holdsSends() { return [...(this._sentAwaiting || new Map()).values()].some((p) => p.waits); }
  /** THE HELD SENDS IN DOUBT, JUDGED AT THE NEXT ANSWER THAT IS NO RESUME (a restarted hub's, a rebuilt view's, a refused attach): `took` =
   *  the ids the answering hub holds or took — still its own, they wait on, never given back; `drawn` = the messages the answer's own slab
   *  carries by their id — landed; `queued` = the agent holds it. Any other was held by a hub that is gone (or refused while this page was
   *  away) → their ids, oldest first, to be given back once — words that MAY not have been sent: that hub's last word may have been lost
   *  on the way. A press (Compact now) carries nothing of the person's */
  heldSendsLost({ took = new Set(), drawn = new Set(), queued = new Set() } = {}) {
    const lost = [];
    for (const id of [...(this._inDoubt || [])]) {
      const p = this._sentAwaiting ? this._sentAwaiting.get(id) : null;
      if (!p || !p.waits || p.action) continue;
      if (drawn.has(id)) this.sentLanded(id);
      else if (queued.has(id)) { delete p.waits; this._wordWaitEnds('taken', id); }
      else if (took.has(id)) this._wordWaitEnds('taken', id);
      else lost.push(id);
    }
    return lost;
  }
  /** What is said of a send given back where nobody can say whether it went (`put` = refusedSend's answer) */
  sayMaybeUnsent(put) {
    showToast((put === 'restored' ? t('Connection lost — your message may not have been sent; the text was restored to the input')
      : put === 'prefixed' ? t('Connection lost — your message may not have been sent; it is back in the box, in front of what you typed since')
        : put === 'stashed' ? t('Connection lost — your message may not have been sent; it is in your draft, not in the queued message you are editing')
          : put === 'pictures' ? t('Connection lost — your message may not have been sent; its pictures are back in the tray')
            : put === 'pictures-waiting' ? t('Connection lost — your message may not have been sent; its pictures come back to the tray when the edit closes')
              : t('Connection lost — your last message may not have been sent'))
      + (put === 'stashed' && this.picsWaitingForEdit() ? ' ' + t('Its pictures come back to the tray when the edit closes.') : ''), { type: 'error' });
  }

  /** 主开发 r11634 (row B-437e, the dead socket's early give-back): A PENDING SEND's WORDS WAIT FOR THE HUB's WORD. At the drop the
   *  words of a send whose conversation has answered nothing yet stay OUT of the box; the composer's own line says it waits. The
   *  resume's judgement decides — not taken: words and pictures back ONCE by the refusal's road; taken (listed taken, in a queue row,
   *  sent again at the reopen, landed): nothing back, its draft pin cleared as a delivery clears it. Where the hub cannot say (another
   *  answer, an id not judged), or after WORD_WAIT_MS of a dead socket, today's road at that moment, once, with today's sentence.
   *  Meanwhile the draft store keeps the words (the send pinned them; only a delivery clears the pin): a reload or a closed tab loses
   *  nothing. */
  _waitForWord(id, text, pending) {
    if (this._wordWait) this._wordWaitEnds('unjudged');   // one wait at a time: an older one takes today's road first (r11684 S4)
    if (!id || !this._sentAwaiting || !this._sentAwaiting.has(id)) { this._todaysRoad(id, text); return; }
    this._wordWait = { id, text, pending, sid: this._sessionId, left: WORD_WAIT_MS, since: 0, wall: 0, timer: null, dead: false, off: null };
    if (text) {   // 主开发 r11684 M2: from now on every write of this conversation's draft keeps the words IN FRONT (of what was typed since the send too)
      WAITING_WORDS.set(this._sessionId, text);
      const typed = this._pendingEdit ? this._pendingEdit.draftBefore : this._editingQueueId ? this._editDraftBefore : (this._textarea ? this._textarea.value : '');
      const now = typeof typed === 'string' ? typed : '';
      if (loadDraft('chat', this._sessionId) !== keepWaiting(this._sessionId, now)) saveDraft('chat', this._sessionId, now);   // r11782 (1): written WHATEVER the box holds (an autosave of a blank box may have wiped the pin); nothing written when the store holds it already
    }
    this._wordWait.off = onPageWake(() => this._wordWaitWake());   // M4: the page hidden or frozen stops the count; a wake gives the socket its chance
    this._drawWordWait();
  }
  /** 主开发 r11684 M1: THE WAIT's LINE STANDS WHILE THE WAIT STANDS — drawn at its start and again by whatever clears the composer's line
   *  meanwhile (the view's drop handler hides the typing line right after it tells the composer); it goes only at the wait's end */
  _drawWordWait() { if (this._wordWait) this._showPending(t('Connection lost — waiting to learn whether your last message was sent')); }
  /** 主开发 r11634 + r11684 M3/M4: THE BOUND COUNTS ONLY WHILE THE SOCKET IS DEAD AND THE PAGE AWAKE AND VISIBLE — on the clock that does
   *  not step; it stops while the socket is up (a re-attach: its own end ends the wait) and while the page is hidden or frozen */
  _runWordWait() {
    const w = this._wordWait;
    if (!w) return;
    const run = w.dead && !pageAsleep();
    if (run && !w.timer) { w.since = monoNow(); w.wall = Date.now(); w.timer = setTimeout(() => this._wordWaitDue(), Math.max(0, w.left)); }
    else if (!run && w.timer) { clearTimeout(w.timer); w.timer = null; w.left -= monoNow() - w.since; }
  }
  /** the bound's time is up — unless its timer fired LATE (the page slept: no awake second passed) or the page is hidden: then a wake
   *  gives the socket WAKE_GRACE_MS first */
  _wordWaitDue() {
    const w = this._wordWait;
    if (!w) return;
    w.timer = null;
    if (Math.max(monoNow() - w.since, Date.now() - w.wall) - w.left > LATE_MS || pageAsleep()) { w.left = WAKE_GRACE_MS; this._runWordWait(); return; }
    this._wordWaitEnds('unjudged');
  }
  /** M4: hidden or frozen — the count stops (what it counted is kept); shown again — the socket has WAKE_GRACE_MS before the bound */
  _wordWaitWake() {
    const w = this._wordWait;
    if (!w) return;
    if (!pageAsleep() && !w.timer) w.left = Math.max(w.left, WAKE_GRACE_MS);
    this._runWordWait();
  }
  /** 主开发 r11684 M3: THE RE-ATTACH's OWN END with the socket up — its refusal (the view's attach error) or its bound (the view's 30 s
   *  safety, no answer) — ends a wait no judgement reached, by today's road (its reply ends it by the judgement, or dropDoubt) */
  endWordWait() { this._wordWaitEnds('unjudged'); }
  /** a wait ends: 'given' (the refusal's road spoke) or 'taken' — silently; 'unjudged' — today's road, once (r11684 M2: never nowhere) */
  _wordWaitEnds(how, id = null) {
    const w = this._wordWait;
    if (!w || (id && w.id !== id)) return;
    this._wordWait = null;
    if (w.timer) clearTimeout(w.timer);
    if (w.off) w.off();
    if (WAITING_WORDS.get(w.sid) === w.text) WAITING_WORDS.delete(w.sid);
    this._clearPending();
    if (how === 'taken') {   // r11684 M2: EXACTLY the waiting words leave the store — what was typed while it waited stays
      const head = w.text ? w.text + PUTBACK_SEP : '', stored = loadDraft('chat', this._sessionId);
      if (head && typeof stored === 'string' && stored.startsWith(head)) saveDraft('chat', this._sessionId, stored.slice(head.length));
      else this._clearSentPin(w.pending);   // nothing typed: the pin alone, cleared as a delivery clears it
    } else if (how === 'unjudged') this._todaysRoad(w.id, w.text, true);
  }
  /** TODAY's ROAD (the dead socket's give-back as it stood): the words into a free box, said; a box holding text left alone, said —
   *  r11684 M2: at a WAIT's END (`atWaitEnd`) never nowhere — a box holding text takes them IN FRONT of it, a blank line between, and an
   *  open edit into the draft it hands back (the refusal's road's own landing, _wordsBack), said */
  _todaysRoad(id, text, atWaitEnd = false) {
    const front = atWaitEnd && !!text && !!this._textarea && (!!this._textarea.value.trim() || !!this._editingQueueId || !!this._pendingEdit);
    const put = front ? this._wordsBack(text) : this._announceUnsent(text, {
      restoredMsg: t('Connection lost — your message may not have been sent; the text was restored to the input'),
      keptMsg: t('Connection lost — your last message may not have been sent (the input already had text, so it was left alone)'),
      noneMsg: t('Connection lost — your last message may not have been sent'),
    });
    if (front) showToast(put === 'stashed' ? t('Connection lost — your message may not have been sent; it is in your draft, not in the queued message you are editing') : t('Connection lost — your message may not have been sent; it is back in the box, in front of what you typed since'), { type: 'error' });
    if (put === 'restored' || put === 'prefixed' || put === 'stashed') this._wordsGivenBack(id);   // r6573 (1), r11186 F2: the words never twice, the pictures still
    if (put === 'none' && this._sentAwaiting?.get(id)?.attachments.length) this._wordsGivenBack(id);   // row B-1e68: …and the pictures of a message without words
  }

  setDisconnected(disconnected) {
    // WHY sending waits (B-a26e, 主开发 r4529 (a)): 'attaching' = the window's re-attach HOLD (the socket is up, the hub is slow to
    // answer this conversation's attach): a press of Send then says so in the hold's own words, never «Disconnected»; any other
    // call (a socket that really dropped) says what it always said
    this._disconnectedWhy = disconnected ? (arguments[1] || null) : null;   // the second argument, so the method's own line stays as every lift reads it
    // THE HOLD IS NO DEAD LINK (B-a26e, the adversarial read's must): while 'attaching' the socket is UP — a send already gone
    // reached the hub; restoring it into the box («Connection lost …») would have it sent TWICE after the landing. So the hold
    // runs none of the dead-link roads below, and it greys nothing: Send stays a live press answered in words (the owner's rule)
    const dead = disconnected && this._disconnectedWhy !== 'attaching';
    // Keep the textarea fully editable — the user must be able to select/copy
    // (a disabled textarea blocks selection) and keep drafting; only SENDING
    // is blocked (guarded in _send). Drafts queue via ws.pending and sync on
    // reconnect.
    this._disconnected = disconnected;
    this._element.classList.toggle('chat-input-disconnected', dead);
    this._element.classList.toggle('chat-input-attaching', disconnected && !dead);
    if (dead && this._sentAwaiting && this._sentAwaiting.size) this._inDoubt = new Set([...(this._inDoubt || []), ...this._sentAwaiting.keys()]);   // 主开发 r11400: every send not yet landed is in doubt until a resume judges it
    let waitFor = null;
    if (dead && this._pendingSend) {
      // The socket died with a send still unconfirmed — the message may never
      // have reached the server, or may have. 主开发 r11634: its words WAIT for
      // the hub's word (the resume's judgement) instead of coming back at once
      // (a send the hub took came back into the box and could be sent twice);
      // the draft was never cleared, so nothing is lost meanwhile.
      const pending = this._pendingSend;
      const { text } = pending;
      const sentId = pending.msgId;   // r6573 (1): the kept entry of THIS send
      this._pendingSend = null;
      this.hideTyping();
      // Today's road (_todaysRoad) runs only where the hub cannot say: into a box
      // that may already hold the NEXT thing the user typed — that text is theirs
      // and is not overwritten (THE SENTENCE CHANGES WITH IT, round-6; an
      // attachments-only send carries text '' — the third sentence, round-7).
      waitFor = () => this._waitForWord(sentId, text, pending);
    }
    if (dead && this._pendingEdit) {
      // Same class: the edit frame may never have reached the server, and its
      // result certainly will not arrive on this socket. The rewrite is
      // already in the textarea — end the wait and say so (a row left
      // spinning behind a dead socket is the lie the row state exists to
      // prevent).
      this._resolvePendingEdit(false, t('Connection lost — the edit may not have been saved.'));
    }
    if (dead && this._pendingGoal) {
      // Same class as the unconfirmed send above — don't make the user wait out
      // the 10s timer when the socket is already known dead.
      clearTimeout(this._goalTimer);
      this._goalTimer = null;
      const { text } = this._pendingGoal;
      this._pendingGoal = null;
      this._clearPending();
      // Same three-state announcement as the send above — the restore was
      // already guarded on a free box here, only the sentence was not.
      // (`text` is the `/goal …` command the regex matched, never empty.)
      this._announceUnsent(text, {
        restoredMsg: t('Connection lost before the goal was set — your command was restored to the input'),
        keptMsg: t('Connection lost before the goal was set — the input already had text, so your command was left alone'),
      });
    }
    if (waitFor) waitFor();   // r11634: after the goal's own line is cleared — the wait's line is the composer's last word
    // 主开发 r11684 M3: THE BOUND COUNTS ONLY WHILE THE SOCKET IS REALLY DEAD — a drop names no reason; the view's re-attach ('reattach':
    // the socket up, its attach in flight) and its hold ('attaching') are a socket UP: the count stops and the re-attach's own end ends it
    if (this._wordWait) { this._wordWait.dead = dead && this._disconnectedWhy !== 'reattach'; this._runWordWait(); }
  }

  // Called by ChatView when server traffic for this session arrives: the send
  // that preceded it demonstrably reached the server, so the deferred draft
  // clear can finalize.
  confirmDelivery() {
    const pending = this._pendingSend;
    if (!pending) return;
    if (this._sentAwaiting && this._sentAwaiting.get(pending.msgId)?.waits) return;   // B-574d «big message»: the hub said it still holds THIS send — what arrives now proves nothing of it
    this._pendingSend = null;
    this._clearSentPin(pending);
  }

  /** The delivery's clear of THIS send's draft pin (r11634: also a resume's «taken» for a send that waited for the hub's word) */
  _clearSentPin(pending) {
    if (!pending) return;
    // THE CLEAR IS TEXT-AWARE (round-6 verifier). This deferred clear exists
    // to remove THE SENT TEXT from the store once delivery is proven — it is
    // not a licence to empty the draft channel. Since `sendText` hands an
    // OLDER unconfirmed send's slot back, the slot that survives an action
    // can be armed while the store already holds a half-typed prompt that was
    // never sent (the action put it back there); clearing then deletes the
    // user's words from their only durable copy, leaving the textarea alone
    // with them again — the exact failure this whole family exists to
    // prevent. Clear only what this send put there; an empty store has
    // nothing to lose either way.
    // …and what it may clear is BOTH of those: the pin it wrote itself, and
    // the value it found there and never overwrote (a send with no text of its
    // own — attachments only — pins nothing, so comparing against `text`
    // alone made its clear a permanent no-op).
    // THE `storeBefore` ARM IS FOR THE PINLESS SEND ONLY (round-8 verifier).
    // Accepting it for EVERY send widens the clear back out over text this
    // send never touched: a send that pinned its own text leaves the value it
    // displaced behind, and if that value is in the store when the echo lands
    // — the user re-typed it, recalled it with ArrowUp, re-pasted the same
    // snippet, or `sendText` handed it back — those are words that were never
    // sent, and the pin the clear was written for is demonstrably NOT there.
    // A send with text can only ever clear its own pin.
    const stored = loadDraft('chat', this._sessionId);
    if (stored && stored !== pending.text && !(pending.text === '' && stored === pending.storeBefore)) return;
    clearDraft('chat', this._sessionId);
  }

  // /goal has no ack of its own — the server's goal-updated broadcast IS the
  // confirmation (it answers status/resume/set/clear alike). Until it lands we
  // keep the typed command as a draft and show a pending line; 10s of silence
  // means the session never processed it (dead wrapper / stale session id).
  _markGoalPending(text) {
    clearTimeout(this._goalTimer);
    clearTimeout(this._draftTimer); this._draftTimer = null;   // (as at a message: the save that the last key still owes would write the empty box over the goal's words)
    saveDraft('chat', this._sessionId, text);
    this._pendingGoal = { text };
    this._showPending(t('Setting goal…'));
    this._awaitGoal();
  }
  /** WHILE THE HUB HOLDS IT (the agent still starts, or a message stands in front of it: row B-fea9) nobody can confirm it: its ten seconds rest, and begin when it goes */
  goalWaits(waits) { if (!this._pendingGoal) return; clearTimeout(this._goalTimer); this._goalTimer = null; if (!waits) this._awaitGoal(); }
  _awaitGoal() {
    this._goalTimer = setTimeout(() => {
      const pending = this._pendingGoal;
      this._pendingGoal = null;
      this._goalTimer = null;
      this._clearPending();
      if (!pending) return;
      // Third caller of the same shape (round-7): restore only into a free box,
      // and say which of the two it was. (`pending.text` is the matched
      // `/goal …` command, never empty.)
      this._announceUnsent(pending.text, {
        restoredMsg: t('Goal not confirmed — the session may be unresponsive. Your command was restored to the input.'),
        keptMsg: t('Goal not confirmed — the session may be unresponsive. The input already had text, so your command was left alone.'),
      });
    }, 10000);
  }

  /** THE HUB REFUSED THE /goal (B-437e, 主开发 r2682: a rewind is out): its pending line ends and the typed command goes back into a
   *  free box → 'restored' | 'kept' (the box had text) | null (this box sent no /goal: a press from the status bar) */
  refusedGoal() {
    const p = this._pendingGoal;
    if (!p) return null;
    clearTimeout(this._goalTimer);
    this._goalTimer = null;
    this._pendingGoal = null;
    this._clearPending();
    return this.putBack(p.text);
  }

  confirmGoal() {
    if (!this._pendingGoal) return;
    clearTimeout(this._goalTimer);
    this._goalTimer = null;
    const { text } = this._pendingGoal; this._pendingGoal = null;
    this._clearPending();
    this._unpinGoal(text);
  }
  /** its words leave the store (r11782 (2): through the wrapped writer — a standing wait's words stay), and they alone: it may have waited for a while (row B-fea9), and what was typed meanwhile is the person's */
  _unpinGoal(text) {
    const stored = loadDraft('chat', this._sessionId) || '', behind = PUTBACK_SEP + text;
    if (stored === text) saveDraft('chat', this._sessionId, ''); else if (stored.endsWith(behind)) saveDraft('chat', this._sessionId, stored.slice(0, -behind.length));
  }
  /** A STOP FOUND THIS /goal WAITING (row B-fea9). It goes back into an empty box, and only `alone`: beside a message that comes back, or a draft, it would be sent as a part of one. → { put: 'restored' | 'kept' | null (this box sent none), text } */
  stoppedGoal(alone) {
    const p = this._pendingGoal; if (!p) return { put: null, text: '' };
    clearTimeout(this._goalTimer); this._goalTimer = null; this._pendingGoal = null; this._clearPending();
    const put = alone ? this.putBack(p.text) : 'kept'; if (put === 'kept') this._unpinGoal(p.text);
    return { put, text: p.text };
  }

  // Transient "still working on it" line in the stream-status slot. Deliberately
  // WITHOUT the interrupt button showTyping renders — there is no turn to stop.
  _showPending(label) {
    if (!this._streamStatus) return;
    this._typingLabel = null; // this line has no Stop button — showTyping must fall through to a full render
    this._pendingLine = true;
    this._streamStatus.innerHTML = `<span class="chat-spinner" aria-hidden="true"></span> ${escHtml(label)}`;
    this._streamStatus.classList.remove('hidden');
  }

  _clearPending() {
    // Only clear OUR line: a real turn may have started streaming meanwhile
    // (a /goal set immediately provokes one) and must keep its indicator.
    if (this._wordWait) return;   // 主开发 r11684 M1: the wait's line goes only at the wait's end (_wordWaitEnds lets go of the wait first)
    if (!this._streamStatus || !this._pendingLine) return;
    this._pendingLine = false;
    if (this._streamStatus.querySelector('.chat-interrupt-btn')) return;
    this._streamStatus.classList.add('hidden');
    this._streamStatus.innerHTML = '';
  }

  focus() {
    // lane J r2: while a live view drives the agent's browser it OWNS the keyboard — an attach / reconnect / window
    // focus must not put the caret back in this composer (the study's "tomsmithtomsmith…": a password one Enter from sent)
    if (keyboardOwned()) return;
    // lane duo-build-1 (slice 1 — the iPhone Duo simulator: a restored chat raised a 60 %-high keyboard on load): on a TOUCH
    // screen a programmatic focus — an attach / restore / reconnect answer, a window raised, a row picked — never puts the
    // caret here, because on a phone the caret IS the keyboard; the person's own tap in the box focuses it
    if (isTouchDevice()) return;
    if (this._textarea) this._textarea.focus();
  }

  dispose() {
    if (this._uploadToastEl) placeToastsSoon();   // B-bf17 (r8090 (1)): the toasts' place asked again — this input's box is going
    // AN UNSTASHED REWRITE MUST NOT DIE WITH THE VIEW. Ordinary typed text is
    // already in the store when a window closes (the 300ms autosave), but edit
    // mode deliberately keeps that autosave OFF (law ②) — so a view torn down
    // mid-edit was the one path where the user's words existed nowhere but a
    // textarea about to be destroyed.
    const unstashed = this._unstashedEditText();
    if (unstashed !== null) saveDraft('chat', this._sessionId, unstashed);
    // 主开发 r11684 S1: A CLOSED WINDOW ENDS ITS WAIT — its timer off, nothing written into a box that is gone, nothing said; the store
    // keeps the words (an autosave still pending is written now, while the wait still keeps them in front)
    const ww = this._wordWait;
    if (ww) { if (this._draftTimer) { clearTimeout(this._draftTimer); this._draftTimer = null; saveDraft('chat', this._sessionId, this._textarea ? this._textarea.value : ''); } this._wordWait = null; if (ww.timer) clearTimeout(ww.timer); if (ww.off) ww.off(); if (WAITING_WORDS.get(ww.sid) === ww.text) WAITING_WORDS.delete(ww.sid); }
    if (this._goalTimer) { clearTimeout(this._goalTimer); this._goalTimer = null; }
    if (this._editTimer) { clearTimeout(this._editTimer); this._editTimer = null; }
    // A reorder drag in flight owns window-level listeners — a closed window
    // must not keep them (the per-drag controller is what makes this one line).
    if (this._queueDrag) { try { this._queueDrag.ctl.abort(); } catch { } this._queueDrag = null; }
    if (this._stopPendingTimer) { clearTimeout(this._stopPendingTimer); this._stopPendingTimer = null; }
    if (this._offKbdLine) { this._offKbdLine(); this._offKbdLine = null; } // lane takeover-keyboard: the keyboard owner's signal
    this._heldDraft = null;   // a blur judge still pending finds nothing (the store keeps the value)
    this._given?.end();   // row B-1e68: nothing is fetched for a box that is gone; the hub keeps its rows
    if (this._draftSyncHandler) {
      const sync = getStateSync();
      if (sync) sync.off('drafts', 'chat:' + this._sessionId, this._draftSyncHandler);
      if (this._offUnread) { this._offUnread(); this._offUnread = null; }
      if (this._offLeaving) { this._offLeaving(); this._offLeaving = null; }
    }
  }

  // ── Private ──

  // EVERY PROGRAMMATIC WRITER OF THE TEXTAREA, AND WHY IT IS SAFE WHILE A
  // QUEUED MESSAGE IS OPEN FOR EDITING (round-5 audit — the box is the editor,
  // so a write there is a write to the QUEUED MESSAGE, not to a draft):
  //   · `sendText` (in-chat actions, design request) — REFUSES out loud. It
  //     was the hole: the action became an `edit` op and ate the rewrite.
  //   · the constructor's draft restore — runs before this input exists, so
  //     no editor can be open.
  //   · another client's draft sync — lands on the STASH (`_editDraftBefore` /
  //     `_pendingEdit.draftBefore`), never on the live box (round-2 finding 5).
  //     Stop's PUT-BACK (an op carrying `prepended`, lane stop-refills-composer)
  //     takes the same stash while an editor is open; otherwise it writes the
  //     live box with its PREFIX in front of what is there (nothing typed is
  //     replaced) and saves that once. The abandon paths keep the rewrite
  //     first and the stash below it (`_withStash`), never one for the other.
  //     With no editor open any other value lands only where nobody is typing
  //     (lane draft-focus-guard, landDraft): a focused box or unsaved typing
  //     HOLDS it until the box lets go.
  //   · a REFUSED SEND's words (`refusedSend` → `_wordsBack`, row B-437e,
  //     主开发 r6527) — the editor guard comes FIRST: while a queued message is
  //     open they go on the STASH (and the store), never into the box; else an
  //     empty box takes them (`putBack`) and a box with words typed since takes
  //     them as Stop's put-back does, a PREFIX in front (nothing replaced).
  //   · `_insertUploadedPaths` (upload button, folder picker, ChatView's
  //     drag-drop) — the writer that lands LATE (round-6 verifier): it runs
  //     after an await, so the editor it must respect may have been opened
  //     AFTER the upload started, and this audit missed it because it writes
  //     through a local `ta`, not `this._textarea`. Same answer as the draft
  //     sync: `_stashUploadedPaths` puts the paths on the stash (and the
  //     store) with a toast naming where they went.
  //   · the slash-command dropdown (Tab/Enter/click) — a USER action ON the
  //     box, offered only because the user typed `/…` INTO it; it replaces
  //     text they are looking at, exactly as it does for a draft, and Esc
  //     still hands the pre-edit draft back.
  //   · input-history recall (ArrowUp/ArrowDown) — entry is gated on an EMPTY
  //     box, and an empty editor is not a rewrite (`_rewriteInBox` and
  //     `_unstashedEditText` both answer null for it), so it can destroy
  //     nothing; what it puts there is visible and becomes the rewrite.
  //   · the unconfirmed-send / unconfirmed-goal restores (dead socket, 10s
  //     goal timeout) — all three go through the ONE `_announceUnsent`
  //     helper: it writes ONLY a box whose trimmed value is empty (same
  //     reasoning), dispatches nothing, and announces WHICH of the three
  //     things it did (restored / left your text alone / had nothing to
  //     restore) rather than one sentence for all of them (round-7).
  //   · attachments — never touch the textarea, and `_send` REFUSES an edit
  //     that carries them rather than dropping them silently.
  //   · `_send` / `_resolvePendingEdit` / `_beginQueueEdit` / `_cancelQueueEdit`
  //     — the edit machinery itself; each hands the text somewhere first.

  /** What the textarea holds that exists NOWHERE ELSE, or null. Edit mode
   *  keeps the debounced autosave off for the WHOLE flight — `_editingQueueId`
   *  OR `_pendingEdit` disarms it (the `input` listener) — so the in-flight
   *  window is just as unprotected as the pre-send one, and it lasts until the
   *  result lands or the 20s fallback fires (round-4 verifier: dispose used to
   *  look at `_editingQueueId` alone, so a window closed while a save was
   *  unanswered took every keystroke typed since Send with it).
   *  Null when the box holds something already safe: an untouched editor (the
   *  queued message's own text), the payload that is already on the wire (the
   *  text is on its way INTO the queued message — stashing a copy would leave
   *  the user their own queue item as a draft), or nothing at all. */
  _unstashedEditText() {
    if (!this._textarea) return null;
    if (!this._editingQueueId && !this._pendingEdit) return null;
    const typed = this._textarea.value;
    if (!typed.trim()) return null;
    // The baseline is WHAT IS ALREADY SOMEWHERE ELSE: the sent frame's own raw
    // box content while a save is in flight (never the trimmed wire payload —
    // the round-3 skew), the queued message's text before Send.
    const p = this._pendingEdit;
    const baseline = p
      ? (typeof p.raw === 'string' ? p.raw : p.text)
      : this._editOriginalText;
    return typed === baseline ? null : typed;
  }

  /** THE ONE SEND PATH, and it answers TWO questions with one value (the
   *  merge of 2.369.61's chord and the round-5 bail-out fix — both callers
   *  need a different fact and neither may lose it):
   *    · a STRING = the msgId of the queueable message that went out
   *      (`steerNow()` needs it: a steer NAMES a queued item);
   *    · `true`  = it TOOK the box but produced no queueable message
   *      (a `/goal` control frame, a queued-message edit);
   *    · `false` = it BAILED with the text still in the box — `sendText`
   *      turns that into its own `false` so the control that fired it comes
   *      back (round-5), and `steerNow()` reports no steerable send.
   *  Every other caller is a user pressing Send and ignores it. */
  _send({ hold = false } = {}) {
    const text = this._textarea.value.trim();
    const hasAttachments = this._attachments.length > 0;
    const coming = !!this._given && this._given.waiting() > 0;   // row B-1e68: a picture is on its way into this message
    if (!text && !hasAttachments) { if (coming) this._sayPicturesComing(); return false; }
    if (this._disconnected) {
      if (this._disconnectedWhy === 'attaching') showToast(t('Still attaching — your draft is kept here; send it once this window is back.'), { type: 'info' });
      else showToast(t('Disconnected — reconnecting… your draft is kept'), { type: 'error' });
      return false;
    }

    // EDITING A QUEUED MESSAGE: the send control SAVES the edit instead of
    // posting a new message (the strip row says so while the mode is on).
    // Attachments are not part of an edit — the wrapper preserves the queued
    // item's own attachments by exclusion, and silently dropping newly picked
    // ones would be the accept-and-ignore failure.
    if (this._editingQueueId) {
      const id = this._editingQueueId;
      if (hasAttachments) { showToast(t('Attachments cannot be added while editing a queued message — cancel the edit first.'), { type: 'error' }); return false; }
      this._editingQueueId = null;
      // THE REWRITE IS KEPT UNTIL THE RESULT PROVES IT LANDED (round-2
      // verifier, same law as _pendingSend below): restoring the pre-edit
      // draft HERE threw the typed text away before the frame was even sent,
      // and a refusal is the NORMAL race for this control — you rewrite the
      // item at the FRONT of the queue, the turn ends while you type, the
      // app-server drains the ORIGINAL, and the answer is 'gone'. The text
      // stays in the box (and in `_pendingEdit`) until _resolvePendingEdit
      // either puts the draft back (ok) or hands the rewrite back (refused).
      // `raw` is WHAT IS IN THE BOX, kept separately from the trimmed `text`
      // that goes on the wire (round-3 verifier): _resolvePendingEdit's
      // "the user typed something else meanwhile" guard compares the textarea
      // against this, and comparing it against the TRIMMED payload made every
      // rewrite ending in a space or a newline take the bail-out — i.e. every
      // outcome of a multi-line edit silently did nothing, which is exactly
      // the round-2 MAJOR this pending state was introduced to fix.
      this._pendingEdit = { id, text, raw: this._textarea.value, original: this._editOriginalText, draftBefore: this._editDraftBefore };
      this._editDraftBefore = null;
      this._editOriginalText = null;
      // Last-resort release: every ordinary path answers (the wrapper's
      // result, a ws refusal, the republish that drops the row, a dead
      // socket), but a wrapper that dies mid-save answers nothing and the
      // rewrite would sit in a box that refuses to open another edit. The
      // text is already safe IN the box — this only ends the wait and says so.
      clearTimeout(this._editTimer);
      this._editTimer = setTimeout(() => {
        this._editTimer = null;
        if (this._pendingEdit?.id !== id) return;
        this._resolvePendingEdit(false, t('The edit was not confirmed — the session may be unresponsive.'));
      }, 20000);
      this._dispatchQueueOp('edit', id, { text });
      return true;
    }

    // Intercept /login (lane signin-card-real-screen): the CLI answers «/login isn't available in this environment»
    // (real 2.1.308, local_command_outcome unavailable_headless) — the chat opens its sign-in card instead. A
    // conversation the card cannot sign in (Codex, a remote host) says no (false) and the line goes to the CLI.
    if (/^\/login\s*$/i.test(text) && !hasAttachments && this._onLogin && this._onLogin() === true) {
      this._textarea.value = '';
      this._textarea.style.height = '';
      return true;
    }

    // …and a /clear alone, where this program's chat has none (chat-cleared.js _noClearHere, 主开发 r18488): it would go out as words and a turn would be
    // paid with nothing cleared. Nothing is sent and the word stays in the box; every other program's /clear goes on as it did
    if (/^\/clear$/i.test(text) && !hasAttachments && this._onClear && this._onClear() === true) return false;

    // Intercept /goal command — handled by wrapper, not sent as chat message
    const goalMatch = text.match(/^\/goal(?:\s+(.*))?$/s);
    if (goalMatch) {
      const goalArg = (goalMatch[1] || '').trim();
      if (!goalArg) {
        this._ws.send({ type: 'set-goal', sessionId: this._sessionId, action: 'status' });
      } else if (goalArg === 'clear') {
        this._ws.send({ type: 'set-goal', sessionId: this._sessionId, goal: null });
      } else if (goalArg === 'resume') {
        this._ws.send({ type: 'set-goal', sessionId: this._sessionId, action: 'resume', typed: text });   // `typed`: this box has it again where its page goes before it is set, so the hub does not set it as well
      } else {
        this._ws.send({ type: 'set-goal', sessionId: this._sessionId, goal: goalArg, typed: text });
      }
      this._textarea.value = '';
      this._textarea.style.height = '';
      // Fire-and-forget before: ws.send has no ack, and the server silently
      // does NOTHING when the session isn't a live chat session (dead wrapper,
      // stale webui id) — the typed goal vanished with no pending state, no
      // error and no way to notice. The draft is kept until the goal-updated
      // broadcast (confirmGoal) proves it landed; a 10s silence restores the
      // text and says so. Same shape as the _pendingSend defense below.
      this._markGoalPending(text);
      // A /goal is a control frame: it took the box (so `sendText` must not
      // report a bail) but it is not a queueable message, so `steerNow()`
      // gets no id and reports no steerable send.
      return true;
    }

    if (coming) { this._sayPicturesComing(); return false; }   // the words stay, and nobody is locked: the wait has a bound (src/lib/given-pictures.js)
    // THE ONE BOX OF A TEAM (./team-at.js): a message that names somebody else goes to them, by the team's own road, and is none of this chat's (`kept`: it names somebody who cannot be reached, so it goes nowhere and stays in the box)
    const went = this._reach ? this._reach.route({ text, attachments: this._attachments.slice() }) : false; if (went === 'kept') return false;
    if (went === true) { this._given?.sent(this._attachments.map((a) => a.rowId).filter(Boolean)); this._textarea.value = ''; this._textarea.style.height = ''; this._attachments = []; this._renderAttachments(); this._textarea.dispatchEvent(new Event('input', { bubbles: true })); return true; }

    const msgId = Date.now() + '-' + Math.random().toString(36).slice(2, 8);

    // Save to input history (ring buffer, max 50)
    if (text) {
      if (!this._sentHistory) this._sentHistory = [];
      this._sentHistory.push(text);
      if (this._sentHistory.length > 50) this._sentHistory.shift();
      this._historyIdx = null;
    }

    this._textarea.value = '';
    this._textarea.style.height = '';
    this._textarea.style.minHeight = '';
    // DEFERRED draft clear (restart audit): ws.send has no ack — a message
    // written into a half-open socket (server died, onclose not yet fired,
    // up to the 30s-heartbeat window for remote clients) vanishes silently,
    // and the immediately-cleared draft made the loss total: the server echo
    // IS the render, so nothing ever marked it. Keep the draft until inbound
    // traffic proves the send got through (confirmDelivery — TCP ordering:
    // anything the server answers on this socket arrived AFTER our send); if
    // the connection drops first, setDisconnected restores the text.
    // A pending 300ms autosave would read the now-empty textarea and wipe the
    // kept draft — cancel it and pin the draft to exactly what was sent (the
    // debounced autosave can lag behind fast typing).
    clearTimeout(this._draftTimer);
    this._draftTimer = null;
    // WHAT THIS SEND DISPLACED IN THE STORE, so the deferred clear below can
    // tell "my own pin is still there" from "the user has since typed
    // something else" WITHOUT assuming the pin exists: an attachments-only
    // send has no text, pins nothing, and would otherwise never be able to
    // clear anything again (round-7 verifier — text deleted inside the 300 ms
    // debounce window survives in the store as a permanent zombie draft,
    // because `clearTimeout` above cancelled the autosave that would have
    // written the deletion).
    // A HELD draft (lane draft-focus-guard) is another client's, never shown here: the pinless clear may not take it.
    const storeBefore = this._heldDraft !== null ? null : loadDraft('chat', this._sessionId);
    if (text) saveDraft('chat', this._sessionId, text);
    this._pendingSend = { text, storeBefore };
    this._judgeHeldDraft();   // the emptied box: this send's pin supersedes a held draft; a send without text lets it land
    if (!this._sentAwaiting) this._sentAwaiting = new Map();   // B-437e: a refused send gets ITS words and pictures back
    this._sentAwaiting.set(msgId, { text, attachments: this._attachments.slice() });
    this._lastSentId = msgId; this._pendingSend.msgId = msgId;
    if (this._sentAwaiting.size > 16) this._sentAwaiting.delete(this._sentAwaiting.keys().next().value);
    if (this._expanded) {
      this._expanded = false;
      this._textarea.classList.remove('chat-input-expanded');
      const eb = this._textarea.parentElement?.querySelector('.chat-expand-btn');
      if (eb) { eb.textContent = '\u2922'; eb.title = t('Expand editor'); }
      this._updateSendModes();
    }

    // THE HAND-OVER STAMP (lane claude-steer-inject): where Enter's door is «hand it to the running turn», every send
    // through it says so — streaming or not (a stamped frame with no turn running is a plain send, so a lagging
    // streaming flag can never turn the person's Enter into a hold); the hold door (Alt+Enter, the button) never does
    const steer = !hold && this._sendModes().steerOnEnter ? { steer: true } : {}, typedIn = this._typedIn(text);
    if (hasAttachments) {
      const content = [];
      for (const a of this._attachments) {
        content.push({ type: 'image', source: { type: 'base64', media_type: a.mediaType, data: a.base64 } });
      }
      if (text) content.push({ type: 'text', text });
      const msg = JSON.stringify({ type: 'user', message: { role: 'user', content } });
      const rows = this._attachments.map((a) => a.rowId).filter(Boolean);   // row B-1e68: the hub's own rows among them: over once it took this message
      this._ws.send({ type: 'chat-input', sessionId: this._sessionId, text: msg, msgId, ...steer, ...typedIn, ...(rows.length ? { draftPictures: rows } : {}), pictures: this._attachments.map((a) => String(a.name || '').slice(0, 200)) });   // …by their names: one that has to come back, and cannot, is said by its own
      this._given?.sent(rows);
      this._attachments = [];
      this._renderAttachments();
    } else {
      this._ws.send({ type: 'chat-input', sessionId: this._sessionId, text, msgId, ...steer, ...typedIn });
    }

    const stayed = this._given ? this._given.behind() : 0;
    if (stayed) showToast(t('{n} picture(s) did not go with this message — still in the input box', { n: stayed }), { type: 'info', duration: 6000 });
    if (hasAttachments) this._given?.room();   // …and what had no room in this one goes into the next

    // Notify parent to handle scroll/pin
    this._onSend();
    // A /compact send shows its own label immediately (the server broadcasts
    // the same kind to other clients) so the minute-long run is never a bare
    // "thinking…" with an unguarded Stop.
    if (/^\/compact\b/.test(text)) this.showTyping(t('Compacting context… (a large conversation takes 1–2 minutes — Stop cancels it)'), 'compacting');
    else this.showTyping(t('thinking...'));
    return msgId;
  }

  /** THE ONE ROAD of a picture into this message (the paste, the gallery, the camera's shot): a File or a list of them,
   *  each judged by THE rule (B-c9ed, src/image-attach-rule.js) when it is handed — an empty file, a HEIC, a file that
   *  is not PNG / JPEG / GIF / WebP by its bytes, a picture over THIS conversation's harness limits (its size, sides, the
   *  message's total — claude: the model API's; none stated: none) or past VibeSpace's own ceiling becomes no chip, and ONE toast names each refused file and why; a
   *  taken picture carries the type its bytes say */
  _addImageAttachment(files) {
    this._picAddAt = startNow();   // B-c87d: the add began NOW (the person's paste, pick or shot — r673: inside that act, handed); the picture lands after its read
    return this._given.take(files);   // row B-1e68: Enter waits for the read as it does for a picture that comes back
  }
  /** the door itself. `tag` (src/lib/given-pictures.js): `run`, the hand-over it is of (one that is over adds nothing any more); `id`, the hub's row of a picture that comes back */
  _pictureDoor() {
    return this._imageDoor || (this._imageDoor = createImageDoor({
      held: () => heldOf([...this._attachments, ...(this._picsAfterEdit || [])]),
      // B-c87d: the composer takes the keys back after the read only if the person did nothing elsewhere since the add began
      onAdd: (attachment, tag, file) => {
        if (tag && tag.run) { if (tag.run.over) return; tag.run.touch(); tag.run.took?.(file); }
        if (tag && tag.id) { this._trayGiven(attachment, tag.id); return; }   // it came by itself: the keys stay where they are
        this._attachments.push(attachment); this._renderAttachments(); lateFocus({ focus: () => this._textarea.focus() }, { win: { content: this._textarea.closest('.window-content, .window') || this._textarea.parentElement }, since: this._picAddAt });
      },
      onRefused: (list, tag) => { if (!tag || (!tag.id && !(tag.run && tag.run.over))) showToast(refusalText(list, t), { type: 'error' }); },   // a picture that came back wears the reason on its chip
      limits: () => imageLimitsOf(this._getBackend()),   // the harness's own numbers; one that states none takes any size
    }));
  }
  /** row B-1e68: the hub's word { life, rows, torn? } about the pictures that came back into this conversation's box (`attached`, `created`, and the frame `draft-pictures`) */
  setDraftPictures(said, how) { if (said && Array.isArray(said.rows)) this._given?.setRows(said.rows, { life: said.life, torn: said.torn === true, ...how }); }
  /** a picture that came back, into the tray: behind the person's own (r6527), in the hub's order; while a queued message is open for editing it waits outside, as a refused send's do (r6573) */
  _trayGiven(picture, id) {
    picture.rowId = id;
    this._untray(id);   // one row is one picture, however often it was fetched
    const outside = !!(this._editingQueueId || this._pendingEdit), tray = outside ? (this._picsAfterEdit = this._picsAfterEdit || []) : this._attachments;
    const at = this._given.placeOf(id), i = tray.findIndex((a) => a.rowId && this._given.placeOf(a.rowId) > at);
    tray.splice(i < 0 ? tray.length : i, 0, picture); if (!outside) this._renderAttachments();
  }
  /** its row left the hub's list: sent or taken off on another page */
  _untray(id) { const rest = (l) => l.filter((a) => a.rowId !== id); this._attachments = rest(this._attachments); if (this._picsAfterEdit) this._picsAfterEdit = rest(this._picsAfterEdit); }
  /** taken off HERE by the person: every page hears it from the hub */
  _takeOffGiven(id) { if (this._given.takeOff(id)) this._givenOver([id]); }
  /** …said to the hub: these rows are over (a ✕), or the person was told that they do not come */
  _givenOver(ids) { this._ws.send({ type: 'draft-pictures-remove', sessionId: this._sessionId, ids }); }
  _sayPicturesComing() { showToast(t('A picture is still on its way into this message. Send it when the picture is here, or take the picture off'), { type: 'info' }); }

  _renderAttachments() {
    const at = this._attachArea.querySelector?.('.chat-attach-wait:focus, .chat-attach-wait button:focus'), on = at && { of: at.dataset.of, what: at.className };   // row B-1e68: the keys stay on that chip while it stands
    this._attachArea.innerHTML = '';
    const chips = this._given ? this._given.chips() : [];
    if (!this._attachments.length && !chips.length) { this._attachArea.classList.add('hidden'); return; }
    this._attachArea.classList.remove('hidden');
    for (let i = 0; i < this._attachments.length; i++) {
      const a = this._attachments[i];
      const item = document.createElement('div');
      item.className = 'chat-attach-item';
      item.innerHTML = `<img src="${a.dataUrl}" alt="${escHtml(a.name)}"><span class="chat-attach-name">${escHtml(a.name)}</span>`;
      // Click the chip → full-size zoom (2.228.2, user request): a pasted
      // screenshot's ~28px preview is unverifiable — you want to confirm you
      // pasted the RIGHT image BEFORE sending it to the model.
      item.title = t('Click to view full size');
      item.style.cursor = 'zoom-in';
      item.onclick = () => showImageOverlay(a.dataUrl);
      const removeBtn = document.createElement('button');
      removeBtn.className = 'chat-attach-remove';
      removeBtn.textContent = '\u2715';
      removeBtn.title = t('Remove');
      removeBtn.onclick = (e) => { e.stopPropagation(); this._attachments.splice(i, 1); if (a.rowId) this._takeOffGiven(a.rowId); this._given?.room(); this._renderAttachments(); };
      item.appendChild(removeBtn);
      this._attachArea.appendChild(item);
    }
    for (const c of chips) {
      const chip = this._waitChip(c); this._attachArea.appendChild(chip); if (!on || on.of !== c.id) continue;
      const keep = chip.querySelector(`button.${on.what}`) || chip; keep.focus();   // a pressed «Try again» is gone: the chip itself, never the ✕ beside it (an Enter that is held)
    }
  }
  /** row B-1e68: a picture that is not in the message (yet): on its way, failed, or without room in it */
  _waitChip({ id, own, name, state, why }) {
    const said = state === 'failed' ? (own ? t('could not be read') : t('could not be fetched')) : state === 'noroom' ? t('no room in this message') : state === 'refused' ? t('cannot be added') : own ? t('is being read') : t('is on its way');
    const item = document.createElement('div');
    item.className = 'chat-attach-wait';
    item.dataset.state = state; item.dataset.of = id; item.tabIndex = -1;
    item.innerHTML = `<span class="chat-attach-ghost" aria-hidden="true">${UI_ICONS.image}</span><span class="chat-attach-lines"><span class="chat-attach-name">${escHtml(name || (own ? t('the pasted picture') : t('A picture')))}</span><span class="chat-attach-said">${escHtml(said)}</span></span>`;
    item.title = state === 'noroom' ? t('It goes into the message after this one') : why ? refusalText([{ ...why, name }], t) : '';
    if (state === 'failed') {
      const again = document.createElement('button');
      again.type = 'button'; again.className = 'chat-attach-again'; again.textContent = t('Try again'); again.dataset.of = id;
      again.onclick = (e) => { e.stopPropagation(); this._given.again(id); };
      item.appendChild(again);
    }
    const off = document.createElement('button');
    off.type = 'button'; off.className = 'chat-attach-remove'; off.textContent = '\u2715'; off.title = t('Remove'); off.setAttribute('aria-label', t('Remove')); off.dataset.of = id;
    off.onclick = (e) => { e.stopPropagation(); this._takeOffGiven(id); };
    item.appendChild(off);
    return item;
  }

  /** The input queue + what this harness lets the user DO with it.
   *  caps = backend-caps `inputModes` projected onto the client (agent-meta):
   *  `queueVerbs` is the table, `steer`/`queueOps` its derived view. */
  /** 2026-09-27: the session's `stash` fact ({count, items} | null) + its turn — the strip patches in place. */
  setStash(summary, opts = {}) { this._stashArgs = [summary, opts]; this._stashStrip?.set(summary || null, { ...opts, steers: this._sendModes().enterDoor === 'steer' }); }   // B-02a3: the group press follows this composer's own Enter door
  /** piece 7 rule 3: `{key, params:{what}, at, seen?}` | null — what a delivery started this conversation again for (./resumed-line.js) */
  setResumedBy(line) { this._resumedLine?.set(line); }
  /** what went to somebody else did not reach them: the words and the pictures are in the box again, in front of what was typed since */
  /** …and it is there: a picture that had come back into this box is over in the hub's list as well, or the next page would bring it back once more (row B-1e68) */
  gaveAway(attachments = []) { const ids = attachments.map((a) => a.rowId).filter((id) => id && this._given?.takeOff(id)); if (ids.length) this._givenOver(ids); }
  giveBack(text, attachments = []) { this._given?.back(attachments.map((a) => a.rowId).filter(Boolean)); const now = this._textarea.value; this._textarea.value = [text, now].filter((x) => x && x.trim()).join('\n'); if (attachments.length) { this._attachments = [...attachments, ...this._attachments]; this._renderAttachments(); } this._textarea.dispatchEvent(new Event('input', { bubbles: true })); }
  /** row B-5418: the conversation is of a team, and stands in a window of its own (`at`: ./sidebar-team.js _teamAtBox | null): over the box the team's name, and the press that takes this chat into the team's window. That the lead can read what a member is told
   *  is said as the pointer rests on the name. The line is made for the first team it stands in: a chat of no team has none */
  setTeam(at) {
    let el = this._teamLine; if (!at) { if (el) el.hidden = true; return; }
    if (!el) { el = this._teamLine = document.createElement('div'); el.className = 'chat-team-line'; el.setAttribute('role', 'note'); const go = document.createElement('button'); go.type = 'button'; go.textContent = t('Open the team'); go.onclick = () => this._teamAt?.open(); el.append(document.createElement('span'), go); this._textarea.closest('.chat-input-wrap').before(el); }
    this._teamAt = at; el.hidden = false; const words = t('Team: {team}', { team: at.title }), tip = at.lead ? t('It leads the team “{team}”.', { team: at.title }) : t('The lead of its team can read what you write here.'); if (el.firstChild.textContent !== words) el.firstChild.textContent = words; if (el.firstChild.title !== tip) el.firstChild.title = tip;
  }
  /** lane agent-window-no-pop: `{key, title, open}` — the card an agent's window leaves (src/lib/agent-card.js). */
  showAgentCard(card) { return this._agentCards?.show(card) || null; }

  setQueue(items, caps) {
    this._queue = Array.isArray(items) ? items : [];
    if (caps) this._queueCaps = { queue: !!caps.queue, steer: !!caps.steer, queueOps: !!caps.queueOps, queueVerbs: Array.isArray(caps.queueVerbs) ? caps.queueVerbs.slice() : [], notifSteerMissing: !!caps.notifSteerMissing, ...(caps.enterDoor === 'steer' ? { enterDoor: 'steer' } : {}), ...(caps.steerJoinsTurn === false ? { steerJoinsTurn: false } : {}), ...(caps.frameRemove === 'handed-back' ? { frameRemove: 'handed-back' } : {}) };   // B-f3d9 U1b: «its steer is a stop» rides; U3's follow (r10778): «a frame's remove hands its words back» rides too
    if (caps && this._stashArgs) this.setStash(...this._stashArgs);   // B-02a3: the door changed — the strip's group press follows it
    // A row that left the queue cannot still be pending/refused/edited — the
    // republish IS the outcome (a spinner outliving its row is a lie).
    const live = new Set(this._queue.map((it) => String(it.id || '')));
    for (const id of [...this._queueRowState.keys()]) if (!live.has(id)) this._queueRowState.delete(id);
    if (this._editingQueueId && !live.has(this._editingQueueId)) this._abandonEditOfDroppedRow();
    // …and an edit still in flight whose ROW is gone lost the race: the item
    // ran (or Stop dropped it) before the rewrite landed. The republish IS
    // that answer — hand the typed text back here too, or it dies with the row
    // and no result ever comes.
    if (this._pendingEdit && !live.has(this._pendingEdit.id)) this._resolvePendingEdit(false);
    this._renderQueue();
    // The caps are the OTHER input to the chord and its hint, and they arrive
    // AFTER the composer is on screen (attach payload / the wrapper's baseline
    // queue_changed) — the same late-capability ordering that once shipped a
    // permanently dead bubble chip. Repaint here, so a flip in either
    // direction reaches both faces.
    this._updateSendModes();
  }

  /** B-f3d9 U2b (主开发 r10243 (2)): the running turn's wait facts {since, subs} the view read off the bubbles still «Queued» (null: none
   *  known — the head's words of before). The strip is drawn again only when they change; the view's one ticker keeps the age current. */
  setQueueWait(wait) {
    // B-f3d9 W4: «working» kept when the wrapper's record gave it (null otherwise — the line then says what it said before)
    const w = wait && Number(wait.since) > 0 ? { since: Number(wait.since), subs: Math.max(0, Number(wait.subs) || 0), working: wait.working !== null && wait.working !== undefined && Number.isFinite(Number(wait.working)) ? Math.max(0, Number(wait.working)) : null } : null, was = this._queueWait || null;
    if (was === w || (was && w && was.since === w.since && was.subs === w.subs && was.working === w.working)) return;
    this._queueWait = w;
    this._renderQueue();
  }

  /** The outcome of ONE queue op (the normalizer's `queue-result` meta op).
   *  Ends the row's pending state either way; a refusal MARKS the row and
   *  keeps the sentence on it, because the system card scrolls away. */
  setQueueOpResult(id, ok, text, queueOp) {
    const key = String(id || '');
    if (!key) {
      // A BATCH verb (run-all / steer-all) names no item: its result ends the
      // pending state of every row the dispatch marked. The reason, if any,
      // is on the system card the normalizer emitted — marking every row
      // 'refused' for one queue-wide refusal would be noise, but leaving them
      // spinning would be a lie.
      for (const [k, v] of [...this._queueRowState]) {
        // …except the row of an edit whose own result has not come back yet:
        // its save IS still in flight, and clearing that spinner would be the
        // opposite lie.
        if (this._pendingEdit && k === this._pendingEdit.id) continue;
        if (v?.state === 'pending') this._queueRowState.delete(k);
      }
      this._renderQueue();
      return;
    }
    // The OP state ends either way — it never carries edit mode any more
    // (round-4), so an ok result can simply clear it without erasing the
    // marker of an edit that is still open on this very row.
    // A REFUSAL MARKS A ROW ONLY IF THE ROW IS STILL THERE (2026-09-09): the
    // 'gone' verdict removes it first (ChatView._dropQueueRow — the wrapper is
    // authoritative about absence), and a marker for a row nobody renders is
    // state that outlives its subject. Painting it is how the incident's ✕
    // click left a red ghost on screen.
    const live = this._queue.some((it) => String(it?.id || '') === key);
    if (ok || !live) this._queueRowState.delete(key);
    else this._queueRowState.set(key, { state: 'refused', title: text || '' });
    // THE EDIT'S OWN ANSWER: ok puts the pre-edit draft back, a refusal hands
    // the rewrite back to the user (never the moment it is thrown away).
    // OP-AWARE (lane stop-refills-composer): only the EDIT's result answers the
    // edit. Another verb's result for the edited row — Stop's `remove ok:true`
    // (another client, or racing the edit frame on the wrapper's stdin) — means
    // the rewrite was never applied: that is the gone outcome (the rewrite is
    // kept and merged with the put-back), never "saved". A result with no verb
    // named (an older normalizer) keeps the old reading.
    if (this._pendingEdit && this._pendingEdit.id === key) this._resolvePendingEdit(queueOp == null || queueOp === 'edit' ? ok : false, text || '');
    this._renderQueue();
  }

  /** THE ROW BEING EDITED LEFT THE QUEUE WHILE THE USER WAS STILL TYPING
   *  (round-3 verifier). This is the same race `_resolvePendingEdit`'s
   *  row-gone branch answers for a rewrite already sent — you rewrite the
   *  FRONT item, the turn ends, the app-server drains the original — but in
   *  the much LARGER window BEFORE Send, where nothing is pending yet. The
   *  ordinary cancel restores the pre-edit draft OVER the textarea, which
   *  here would silently delete words the user never chose to throw away.
   *  A rewrite is kept exactly the way the post-Send twin keeps it (draft +
   *  toast); an untouched editor is just closed. `_cancelQueueEdit` stays for
   *  the paths where the USER threw the edit away — Esc, and the untouched
   *  editor of a row switch (a switch that CARRIES a rewrite keeps it, see
   *  _beginQueueEdit, round-4). */
  _abandonEditOfDroppedRow() {
    const typed = this._rewriteInBox();
    // Untouched (or emptied) editor ⇒ there is nothing of the user's in the
    // box; the pre-edit draft is what belongs there.
    if (typed === null) { this._cancelQueueEdit({ silent: true }); return; }
    // …and the pre-edit draft is no longer thrown away for it (lane
    // stop-refills-composer): after a Stop it holds the put-back — every message
    // Stop dropped, this row's ORIGINAL text among them. The rewrite comes first,
    // the stash below it; the person deletes what they do not want.
    const next = this._withStash(typed, this._editDraftBefore);
    this._editingQueueId = null;
    this._editOriginalText = null;
    this._editDraftBefore = null;          // the rewrite IS this session's draft now
    if (next !== typed) { this._textarea.value = next; this._autoSize?.(); }
    saveDraft('chat', this._sessionId, next);
    this._releasePicsAfterEdit();   // r11186 F1: the edit ENDED (its row left the queue) — the given-back pictures come in
    this._renderQueue();
    showToast(t('That queued message could not be edited — your rewritten text was kept in the input.'), { type: 'error' });
  }

  /** The rewrite + the stash it borrowed the box from, when the stash holds
   *  words of its own (lane stop-refills-composer: a put-back lands there while
   *  an edit is open) — the rewrite first, a blank line, then the stash. */
  _withStash(typed, stash) {
    return typeof stash === 'string' && stash.trim() && stash !== typed ? typed + PUTBACK_SEP + stash : typed;
  }

  /** THE ONE DISCRIMINATOR every "this edit is ending for a reason the user
   *  did not choose" path shares: the rewrite currently in the box, or null
   *  when nothing of the user's is in there (an untouched — or emptied —
   *  editor still holds the queued message's own text, and restoring the
   *  pre-edit draft over THAT loses nothing). */
  _rewriteInBox() {
    const typed = this._textarea ? this._textarea.value : '';
    const original = typeof this._editOriginalText === 'string' ? this._editOriginalText : '';
    if (!typed.trim() || typed === original) return null;
    return typed;
  }

  /** The outcome of an edit whose frame is already OUT (`_pendingEdit`).
   *  `ok` restores the draft the edit borrowed the textarea from; a REFUSAL
   *  hands the rewrite back — 'gone' is the normal race for this control (you
   *  rewrite the front item, the turn ends while you type, the app-server runs
   *  the ORIGINAL), and the typed text must never be what pays for it. */
  _resolvePendingEdit(ok, reasonText = '') {
    // row B-437e's follow (r6573 (3); 主开发 r11186 F1): THE PICTURES COME BACK WHEN THE EDIT ENDS, AND ONLY THEN — at every return of
    // the save's answer below, unless it opened the edit again (still queued: a retry), which they keep waiting for
    try { this._settlePendingEdit(ok, reasonText); } finally { this._releasePicsAfterEdit(); }
  }

  _settlePendingEdit(ok, reasonText = '') {
    const p = this._pendingEdit;
    if (!p) return;
    this._pendingEdit = null;
    if (this._editTimer) { clearTimeout(this._editTimer); this._editTimer = null; }
    // NO EXIT FROM HERE MAY LEAVE A SPINNER (round-3 verifier). The row is
    // 'pending' only while THIS edit is in flight and this function IS the end
    // of that flight, but two of the callers write no row state at all (the
    // dead socket, the 20s fallback) — so a bail-out below used to leave the
    // row spinning for the rest of the session. setQueueOpResult has already
    // written 'refused'/cleared before calling us, so this only ever clears a
    // mark nobody else answered.
    let spinning = false;
    if (this._queueRowState.get(p.id)?.state === 'pending') { this._queueRowState.delete(p.id); spinning = true; }
    const bail = () => { if (spinning) this._renderQueue(); };
    if (!this._textarea) { bail(); return; }
    // The user started typing something ELSE while the save was in flight —
    // that text is theirs, and neither outcome may overwrite it (the same
    // guard the _pendingSend restore uses). Compare against what was in the
    // BOX (`raw`), never against the trimmed payload that went on the wire:
    // a rewrite ending in a newline is not "something else".
    if (this._textarea.value !== (typeof p.raw === 'string' ? p.raw : p.text)) {
      // …and it is the session's DRAFT from here on. Edit mode keeps the
      // debounced autosave off for the whole flight (law ②), so those
      // keystrokes are in a volatile textarea and NOWHERE else — the store
      // still holds the pre-edit draft, and the window closing now (or any
      // other client's sync) would take them with it. The edit is over, so
      // the draft channel belongs to the box again.
      saveDraft('chat', this._sessionId, this._textarea.value);
      bail();
      return;
    }
    if (ok) {
      this._textarea.value = typeof p.draftBefore === 'string' ? p.draftBefore : '';
      this._autoSize?.();
      bail(); this.waitingHere?.(undefined, { handed: true });
      return;
    }
    const live = this._queue.some((it) => String(it.id || '') === p.id);
    if (live) {
      // Still queued ⇒ the save can simply be retried: go back INTO edit mode
      // (Send saves, Esc restores the draft) with the reason on the row.
      this._editingQueueId = p.id;
      this._editDraftBefore = typeof p.draftBefore === 'string' ? p.draftBefore : '';
      this._editOriginalText = typeof p.original === 'string' ? p.original
        : (this._queue.find((it) => String(it.id || '') === p.id)?.text ?? null);
      // The REASON is the op's outcome, and it belongs to the op state —
      // being back in edit mode is rendered from `_editingQueueId` (round-4),
      // so the row now shows both marks instead of one hiding the other.
      // setQueueOpResult has usually written this already; the callers that
      // write no row state at all (dead socket, 20s fallback) have not.
      if (reasonText) this._queueRowState.set(p.id, { state: 'refused', title: reasonText });
      this._renderQueue();
      return;
    }
    // The row is GONE: the rewrite becomes this session's draft, and the toast
    // says where it went — finding your own words in the input with no
    // explanation is the silent failure wearing a full textarea. The DRAFT is
    // what is in the box (raw), so the store and the textarea agree — saving
    // the trimmed twin desynced them by exactly the whitespace the user typed.
    // The pre-edit draft is kept below the rewrite (lane stop-refills-composer:
    // after a Stop it holds the put-back), never discarded.
    const next = this._withStash(this._textarea.value, p.draftBefore);
    if (next !== this._textarea.value) { this._textarea.value = next; this._autoSize?.(); }
    saveDraft('chat', this._sessionId, next);
    bail();
    showToast(t('That queued message could not be edited — your rewritten text was kept in the input.'), { type: 'error' });
  }

  _queueHas(verb) { return (this._queueCaps.queueVerbs || []).includes(verb); }

  /** Every strip action goes through here: mark the row pending FIRST (so the
   *  control cannot be double-fired and the user sees that it took), then
   *  send. The pending state ends on the op's result, on a ws-layer refusal
   *  (which echoes the id back), or on the republish that removes the row.
   *  A dispatch that sends NOTHING — `_sendQueueOp` refusing a dead/read-only
   *  window — UNDOES the mark right here: the republish does not clear it
   *  (the row never left the queue) and no result will ever come, so the row
   *  spun forever after one click on a disconnected window (round-2
   *  verifier). The callback answers `false` for exactly that case. */
  _dispatchQueueOp(op, id, extra) {
    const marked = id ? [String(id)] : this._queue.map((it) => String(it.id));
    for (const k of marked) this._queueRowState.set(k, { state: 'pending', title: '' });
    this._renderQueue();
    const sent = this._onQueueOp?.(op, id || null, extra);
    if (sent === false) {
      for (const k of marked) if (this._queueRowState.get(k)?.state === 'pending') this._queueRowState.delete(k);
      // An edit that was never sent is not a refused edit — put the user
      // straight back into edit mode with their text (nothing left the client).
      if (op === 'edit' && this._pendingEdit && this._pendingEdit.id === String(id)) this._resolvePendingEdit(false);
      this._renderQueue();
    }
    return sent;
  }

  /** Open a queued message's FULL text in the textarea. The strip carries that
   *  full text (never the 120-char preview — editing a truncated copy and
   *  saving it would delete the rest of the message), and an item without one
   *  shows no edit control at all. */
  _beginQueueEdit(id) {
    const item = this._queue.find((it) => String(it.id) === String(id));
    if (!item || typeof item.text !== 'string') return;
    // ONE edit at a time: the textarea is the editor, and opening a second
    // message in it while the first save is unanswered would leave that
    // rewrite with nowhere to be handed back to. Sub-second in practice, and
    // the 20s fallback guarantees the block ends.
    if (this._pendingEdit) { showToast(t('The previous edit is still saving — one moment.')); return; }
    // SWITCHING TO ANOTHER ROW MUST NOT EAT THE REWRITE (round-4 verifier).
    // The plain cancel restores the pre-edit draft OVER the textarea, and an
    // UNSENT rewrite lives nowhere else (law ② keeps the autosave off for the
    // whole edit) — clicking a second pencil silently deleted whatever had
    // been typed into the first. Same answer as the twins for a row that
    // vanished (draft + toast), with one difference: the box is about to hold
    // ANOTHER message, so the rewrite must also become what an Esc on the new
    // edit restores. An untouched editor is not a rewrite and still just closes.
    if (this._editingQueueId && this._editingQueueId !== String(id)) {
      const carried = this._rewriteInBox();
      if (carried === null) this._cancelQueueEdit({ silent: true, keepPics: true });   // r11186 F1: another edit opens at once — the pictures keep waiting for it
      else {
        this._editingQueueId = null;
        this._editOriginalText = null;
        this._editDraftBefore = carried;     // Esc on the new edit hands it back
        saveDraft('chat', this._sessionId, carried);
        showToast(t('Your unsaved rewrite was kept as this session’s draft — cancel this edit to get it back.'));
      }
    }
    if (this._editDraftBefore === null) this._editDraftBefore = this._textarea.value;
    // PIN THE DRAFT AND DISARM THE PENDING AUTOSAVE (the same door as the
    // guard on the `input` listener, from the other side): a debounce armed by
    // the last keystroke fires ~300ms from now and would read the textarea
    // AFTER we put the queued message in it — persisting that message as this
    // session's draft. Same shape as _send's "cancel the pending autosave and
    // pin the draft to exactly what was sent".
    clearTimeout(this._draftTimer);
    this._draftTimer = null;
    saveDraft('chat', this._sessionId, this._editDraftBefore);
    this._editingQueueId = String(id);
    // What the editor OPENED with — the discriminator setQueue needs when the
    // row disappears mid-typing (a box still holding this is not a rewrite).
    this._editOriginalText = item.text;
    this._textarea.value = item.text;
    this._autoSize?.();
    this._renderQueue();
    this._textarea.focus();
    try { this._textarea.setSelectionRange(item.text.length, item.text.length); } catch { }
  }

  _cancelQueueEdit({ silent = false, keepPics = false } = {}) {
    this._editingQueueId = null;
    // The OP state is NOT ours to clear (round-4): a refusal that is on this
    // row describes the op that was refused, and it outlives the edit exactly
    // like every other verb's refusal — until the row leaves the queue or its
    // next op succeeds.
    const handed = this._editDraftBefore !== null;
    if (this._editDraftBefore !== null) { this._textarea.value = this._editDraftBefore; this._autoSize?.(); }
    this._editDraftBefore = null; if (handed) this.waitingHere?.(undefined, { handed: true });   // (…but for what waits in the chat meanwhile)
    this._editOriginalText = null;
    if (!keepPics) this._releasePicsAfterEdit();   // r6573 (3): the given-back pictures waited for this (not when another edit opens at once)
    this._renderQueue();
    if (!silent) this._textarea.focus();
  }

  /** Move a row one place by KEYBOARD (Alt+Up / Alt+Down on a focused row) —
   *  the SAME relative frame the drag sends, so the two paths cannot drift. A
   *  drag handle with no keyboard equivalent is a control half the users
   *  cannot reach. */
  _moveQueueRow(id, delta) {
    if (!this._queueHas('reorder')) return;
    const ids = this._queue.filter((it) => !queueRowOwn(it) && !queueRowSent(it)).map((it) => String(it.id));   // B-b79a: a row that waits for its own mode stays behind the others
    const from = ids.indexOf(String(id));
    if (from < 0) return;
    const to = from + delta;
    if (to < 0 || to >= ids.length) return;
    // afterId = the row it lands BEHIND (null = the front of the queue).
    const afterId = to === 0 ? null : (delta < 0 ? ids[to - 1] : ids[to]);
    this._dispatchQueueOp('reorder', String(id), { afterId });
  }

  _renderQueue() {
    const strip = this._queueStrip;
    if (!strip) return;
    const items = this._queueCaps.queueOps ? this._queue : [];
    if (!items.length) { strip.classList.add('hidden'); strip.innerHTML = ''; return; }
    strip.classList.remove('hidden');
    // BOUNDED (2.369.60, owner: 25 queued job notifications swallowed the whole
    // window — no scrolling, no messages, no input box). The rows live in a
    // scrollable body capped by CSS; past QUEUE_COLLAPSE_AT the strip starts
    // COLLAPSED to its header and a chevron toggles it (per-view memory only).
    //
    // …BUT NEVER OUT FROM UNDER A LIVE MODE (the merge's own defect — neither
    // side had it alone: master had no drag/edit, the branch never collapsed).
    // The ROWS are where a drag's hit-test geometry and an edit's ✕ live, and
    // the AUTO collapse needs no user action at all — the 9th queued job
    // notification arriving mid-drag emitted zero `.chat-queue-item` nodes, the
    // live drag's repaint then hit-tested an EMPTY row list, and its
    // `afterId = null` — which in this protocol MEANS the front of the queue,
    // not "no answer" — was dispatched as a reorder to the FRONT. The same
    // republish during an open edit deleted the only control that ends the
    // edit (✕) and the row's `data-queue-editing` marker while
    // `_editingQueueId` stayed set and Send silently still meant "save".
    // An EXPLICIT chevron collapse is deliberately left alone: it is a user
    // action, it is visibly undoable (the chevron stays in the header) and the
    // `.chat-queue-editing` hint lives OUTSIDE the body, so the mode still
    // announces itself. Only the collapse nobody asked for is suppressed.
    // …and the predicate is deliberately NARROW: an in-flight save
    // (`_pendingEdit`, whose mode `_send` already closed) owns no control the
    // user has to reach — it answers by itself, and the refusal that hands the
    // rewrite back re-opens `_editingQueueId`, which re-expands the strip. So
    // it is not in here: holding the strip open for the 20 s of a save would
    // be the same "layout changed by an arrival" surprise, pointing the other
    // way.
    const transientMode = !!(this._queueDrag || this._editingQueueId);
    const collapsed = this._queueCollapsed ?? (!transientMode && items.length > ChatInput.QUEUE_COLLAPSE_AT);
    strip.classList.toggle('chat-queue-collapsed', collapsed);
    strip.innerHTML = ChatInput.queueStripHtml(items, this._queueCaps, this._queueRowState, this._editingQueueId, { collapsed, wait: this._queueWait || null });   // r11530 round (3): a kept put-back's line stands below, its own node (r11558 T5)
    const toggle = strip.querySelector('.chat-queue-toggle');
    if (toggle) toggle.onclick = (e) => { e.stopPropagation(); this._queueCollapsed = !collapsed; this._renderQueue(); };
    strip.querySelectorAll('[data-queue-op]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const op = btn.dataset.queueOp, id = btn.dataset.queueId || null;
        // 'edit' is a LOCAL mode (open the text), not a frame — the frame goes
        // out when the user sends. 'edit-cancel' is purely local too.
        if (op === 'edit') { this._beginQueueEdit(id); return; }
        if (op === 'edit-cancel') { this._cancelQueueEdit(); return; }
        this._dispatchQueueOp(op, id);
      };
    });
    // Enter on a focused row steers it; Alt+Up/Down is the keyboard reorder
    // (the buttons handle their own Enter as ordinary button activation).
    strip.querySelectorAll('.chat-queue-item').forEach((row) => {
      row.onkeydown = (e) => {
        if (e.target !== row) return;
        const id = row.dataset.queueId || null;
        if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
          e.preventDefault();
          this._moveQueueRow(id, e.key === 'ArrowUp' ? -1 : 1);
          return;
        }
        if (e.key !== 'Enter') return;
        e.preventDefault();
        // B-f3d9 U3's follow (主开发 r10778): Enter steers only a row THE ONE GATE lets the person steer (src/queue-chips.js
        // `queueRowSteerable` — the ⚡'s and the chip's): a frame's row, a row its wrapper marks not steerable, steers nothing
        if (this._queueHas('steer') && queueRowSteerable(this._queue.find((it) => String(it.id || '') === String(id || '')))) this._dispatchQueueOp('steer', id);
      };
    });
    if (this._queueHas('reorder')) this._bindQueueDrag(strip);
    // A republish landed MID-DRAG: the new rows carry none of the drag
    // chrome, so re-run the hit test against them right away (the drag itself
    // survives — its listeners are on `window` under its own controller).
    if (this._queueDrag?.apply) { try { this._queueDrag.apply(); } catch { } }
  }

  /** POINTER-event drag reorder (never HTML5 DnD: this strip lives inside a
   *  window whose own drag machinery would fight a native drag image, and
   *  touch has no HTML5 DnD at all). Moves are rAF-coalesced like every other
   *  drag in the app, and the listeners hang on a PER-DRAG AbortController —
   *  a per-render one tears its own listeners down MID-DRAG (the
   *  listener-lifecycle law). */
  _bindQueueDrag(strip) {
    strip.querySelectorAll('[data-queue-drag]').forEach((grip) => {
      grip.onpointerdown = (e) => {
        if (e.button != null && e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        const id = String(grip.dataset.queueDrag || '');
        const ctl = new AbortController();
        const drag = { id, ctl, y: e.clientY, raf: 0, afterId: undefined, moved: false };
        this._queueDrag = drag;
        // THE ROWS ARE RE-QUERIED EVERY FRAME, NEVER CAPTURED (round-2
        // verifier): a `queue_changed` republish during the ~1s drag (a peer
        // message, another client, an item leaving) rebuilds `strip.innerHTML`,
        // and every element the closure held is then DETACHED — a detached
        // node's rect is all zeros, so the midpoint test said "below every
        // row" and the drop silently landed the item at the END of the queue.
        const liveRows = () => [...strip.querySelectorAll('.chat-queue-item')];
        const apply = () => {
          drag.raf = 0;
          // The row it would land BEHIND: the last OTHER row whose midpoint is
          // above the pointer. null = the front of the queue.
          let afterId = null;
          const rows = liveRows();
          // A ROWLESS RENDER IS NOT AN ANSWER (belt for the same defect as the
          // collapse guard in `_renderQueue`, and for any other future render
          // that emits no rows): with nothing to hit-test, `afterId` would
          // stay at its initial `null` — the value that MEANS the front of the
          // queue — and `finish()` would dispatch a reorder the user never
          // aimed. Leaving `drag.afterId` at its last REAL value keeps the
          // landing the user is looking at, and at `undefined` (never any
          // answer at all) `finish()` already refuses to send.
          if (!rows.length) return;
          for (const row of rows) {
            if (row.dataset.queueId === id || row.dataset.queueOwn) continue;   // …nor is anything dropped behind one that waits for its own mode
            const r = row.getBoundingClientRect();
            if (drag.y > r.top + r.height / 2) afterId = row.dataset.queueId;
          }
          drag.afterId = afterId;
          for (const row of rows) {
            row.classList.toggle('chat-queue-dragging', row.dataset.queueId === id);
            row.classList.toggle('chat-queue-drop-after', afterId != null && row.dataset.queueId === afterId);
          }
          strip.classList.toggle('chat-queue-drop-front', afterId === null);
        };
        // …and a re-render mid-drag repaints the indicator on the NEW rows
        // (the classes live on elements that no longer exist) — `_renderQueue`
        // calls this when a drag is running.
        drag.apply = apply;
        const onMove = (ev) => {
          drag.y = ev.clientY;
          if (Math.abs(ev.clientY - e.clientY) > 3) drag.moved = true;
          if (!drag.raf) drag.raf = (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(apply) : setTimeout(apply, 16));
        };
        const finish = (send) => {
          if (drag.raf) { try { cancelAnimationFrame(drag.raf); } catch { } drag.raf = 0; }
          ctl.abort();
          this._queueDrag = null;
          for (const row of liveRows()) row.classList.remove('chat-queue-dragging', 'chat-queue-drop-after');
          strip.classList.remove('chat-queue-drop-front');
          if (!send || !drag.moved || drag.afterId === undefined) return;
          // The order as it is NOW, not as it was at pointerdown — same reason
          // as the rows above: the no-op test and the landing index must be
          // computed against the queue the user is actually looking at.
          const ids = this._queue.map((it) => String(it.id));
          const at = ids.indexOf(id);
          // The dragged row left the queue mid-drag (it ran, or Stop dropped
          // it): there is nothing to reorder, and sending would earn a 'gone'.
          if (at < 0) return;
          // A drop that lands where the row already is sends NOTHING (a no-op
          // reorder still costs an RPC, a republish and a pending flash).
          const landing = drag.afterId === null ? 0 : ids.filter((x) => x !== id).indexOf(String(drag.afterId)) + 1;
          if (landing === at) return;
          this._dispatchQueueOp('reorder', id, { afterId: drag.afterId });
        };
        // THE feed (verify r2 census): captured on the STRIP (the rows are rebuilt by a republish mid-drag — a capture on one
        // would be lost under the finger); a release anywhere lands, every other end cancels
        startPointerDrag(strip, e, { onMove, onEnd: (ev, why) => finish(why === 'release' || why === 'released-unseen'), signal: ctl.signal });
      };
    });
  }

  /** PURE markup for the strip (DOM-free testable; every interpolation escaped
   *  — a queue preview is message text and syncs to every client). Controls
   *  come from `caps.queueVerbs`, the harness's verb table INTERSECTED with
   *  what the running wrapper serves: a control that is rendered is a control
   *  the server will honour. `rowState` (id → {state, title}) paints the
   *  TRANSIENT OP state (pending / refused); `editingId` — a SEPARATE
   *  argument, because the two are separate facts (round-4 verifier) — paints
   *  edit mode. A row can carry both: an edit that was refused is still open,
   *  and rendering one of the two facts through the other made whichever
   *  arrived last erase the other. */
  /** More queued items than this ⇒ the strip starts collapsed to its header. */
  static get QUEUE_COLLAPSE_AT() { return 8; }

  static queueStripHtml(items, caps = {}, rowState = null, editingId = null, { collapsed = false, wait = null } = {}) {
    const verbs = caps.queueVerbs || [];
    const has = (v) => verbs.includes(v);
    const stateOf = (id) => (rowState && typeof rowState.get === 'function' ? rowState.get(String(id)) : (rowState ? rowState[String(id)] : null)) || null;
    const editKey = editingId === null || editingId === undefined ? null : String(editingId);
    // EDIT is offered only for a message that is (a) YOURS — rewriting another
    // agent's words would misattribute them, and the wrapper refuses it too —
    // and (b) carried in FULL by the wrapper; the preview is truncated and
    // saving it back would cut the message down. ONE predicate, because the
    // row's control and the collapsed strip's fallback control must not drift.
    const canEdit = (it) => has('edit') && it.kind !== 'peer' && typeof it.text === 'string';
    const btn = (op, id, icon, label, cls = '') => `<button type="button" class="chat-queue-btn${cls ? ' ' + cls : ''}" data-queue-op="${op}"${id ? ` data-queue-id="${escHtml(String(id))}"` : ''} title="${escHtml(label)}" aria-label="${escHtml(label)}">${icon}</button>`;
    const toggle = items.length > ChatInput.QUEUE_COLLAPSE_AT || collapsed
      ? `<button type="button" class="chat-queue-toggle" aria-expanded="${collapsed ? 'false' : 'true'}" title="${escHtml(collapsed ? t('Show the queued messages') : t('Hide the queued messages'))}">${collapsed ? UI_ICONS.chevronDown : UI_ICONS.chevronUp}</button>`
      : '';
    // B-f3d9 U2b (主开发 r10243 (2)): where the running turn's facts are known (`wait`, off the bubbles still «Queued») the head says the
    // wait and its age — the one ticker rewrites it (src/lib/wait-words.js sayWait); elsewhere its words of before
    const headWords = wait && Number(wait.since) > 0
      ? `<span data-wait-since="${Number(wait.since)}" data-wait-subs="${Math.max(0, Number(wait.subs) || 0)}"${Number.isFinite(Number(wait.working)) && wait.working !== null ? ` data-wait-working="${Math.max(0, Number(wait.working))}"` : ''} data-wait-n="${items.length}">${escHtml(waitHeadWords(items.length, wait))}</span>`   // B-f3d9 W4: «working» rides when the wrapper's record gave it
      : `<span>${escHtml(t('{n} queued — runs after this turn', { n: items.length }))}</span>`;
    const head = `<div class="chat-queue-head">${UI_ICONS.queue}${headWords}${toggle}${
      has('run-all') && items.some((it) => !queueRowOwn(it))
        ? `<button type="button" class="chat-queue-all" data-queue-op="run-all" title="${escHtml(t('Run the whole queue now, without waiting for the current turn'))}">${UI_ICONS.playAll}<span>${escHtml(t('Run all now'))}</span></button>`
        : ''
    }${
      // a row the wrapper marks `steerable: false` (claude: a command, a frame VibeSpace typed) has no ⚡ and joins no «all» — B-f3d9 U3's
      // follow (主开发 r10778): nor does a row whose own kind is not the person's (a peer's frame): THE ONE GATE (src/queue-chips.js)
      has('steer-all') && items.filter((it) => queueRowSteerable(it)).length > 1
        ? `<button type="button" class="chat-queue-all" data-queue-op="steer-all" title="${escHtml(t('Inject every queued message into the running turn, in order'))}">${UI_ICONS.bolt}<span>${escHtml(t('Steer all'))}</span></button>`
        : ''
    }</div>`;
    // THE OLD-WRAPPER SKEW (B-d963): this session's wrapper predates the
    // notification steer (`notifSteerMissing`, derived in chat-view from the
    // process's own advert), so every queued NOTIFICATION here is a billed
    // turn waiting to run. Say what fixes it, and mark those rows' ✕ as the
    // suggested action: the wrapper hands a removed peer item back to the
    // delivery ladder, which stashes it for the next prompt (no turn).
    const notifMarked = (it) => !!caps.notifSteerMissing && isNotificationQueueItem(it);
    const skew = items.some(notifMarked)
      ? `<div class="chat-queue-skew">${UI_ICONS.info}<span>${escHtml(t('Restart this session to receive notifications without a billed turn'))}</span></div>`
      : '';
    const rows = items.map((it) => {
      const id = escHtml(String(it.id || ''));
      const st = stateOf(it.id);
      const notif = notifMarked(it);
      // B-b79a: it waits for a start of its own (src/queue-chips.js queueRowOwn): no grip, no «run now», no ⚡ — a word says why, and in which mode it will run, on every page
      const own = queueRowOwn(it), sent = queueRowSent(it);   // `sent` (r18753): it has gone to another machine, and nothing here takes it back
      const from = (it.kind === 'peer' && it.from ? `<span class="chat-queue-from">${escHtml(String(it.from))}</span>` : '')
        + (own || it.asSent === true ? `<span class="chat-queue-from" title="${escHtml(own ? t('It waits with VibeSpace and runs by itself when it is its turn, as it was sent') : it.narrowed === true ? t('It runs with the model and effort it was sent with, and in the narrower mode picked since') : t('It runs in the mode, model and effort it was sent in, not in the ones picked since'))}">${escHtml(!it.mode ? t('runs as sent') : it.narrowed === true ? t('runs as sent, but in {mode}', { mode: String(it.mode) }) : t('runs as sent, in {mode}', { mode: String(it.mode) }))}</span>` : '');
      // The drag handle is chrome for a pointer; Alt+Up/Down on the focused
      // row is the keyboard path, and the title says so.
      const grip = has('reorder') && !own && !sent
        ? `<span class="chat-queue-grip" data-queue-drag="${id}" title="${escHtml(t('Drag to reorder (Alt+Up / Alt+Down)'))}" aria-hidden="true">${UI_ICONS.grip}</span>`
        : '';
      const isEditing = editKey !== null && String(it.id || '') === editKey;
      const edit = canEdit(it)
        ? (isEditing
          ? btn('edit-cancel', it.id, UI_ICONS.close, t('Cancel editing'), 'chat-queue-btn-editing')
          : btn('edit', it.id, UI_ICONS.pencil, t('Edit this queued message')))
        : '';
      const runNow = has('run-now') && !own ? btn('run-now', it.id, UI_ICONS.play, t('Run this one now')) : '';
      // B-f3d9 U1b: a control's words name what it does on THIS harness — where the steer is a stop (`steerJoinsTurn: false`)
      // the ⚡ says so (the press asks once: chat-view `_sendQueueOp`)
      // B-f3d9 U3's follow (主开发 r10778): the ⚡ only where THE ONE GATE lets the person steer the row (the chip asks the same one)
      const steer = has('steer') && queueRowSteerable(it) ? btn('steer', it.id, UI_ICONS.bolt, caps.steerJoinsTurn === false ? t('Stop the running turn and send this now') : t('Steer now — the agent sees it at its next reply')) : '';
      // B-f3d9 U3's follow (主开发 r10778 «a press's words say what it does on this harness»): where the harness row STATES that the
      // remove of a peer's frame hands its words back (`frameRemove: 'handed-back'` — agy: its wrapper takes the frame out of the queue and
      // hands its words back to VibeSpace, which may bring them with a later turn), a frame's ✕ says so — it is not deleted. A harness that
      // states nothing keeps «Remove»; never read from the kind alone
      const handsBack = caps.frameRemove === 'handed-back' && it.kind === 'peer';
      const remove = has('remove') && !sent
        ? (notif
          ? btn('remove', it.id, UI_ICONS.close, t('Remove — it is delivered with the next prompt instead, without a billed turn'), 'chat-queue-btn-remove chat-queue-btn-suggest')
          : handsBack ? btn('remove', it.id, UI_ICONS.close, t('Take it out of the queue — its words go back to VibeSpace, not deleted (a later turn may bring them)'), 'chat-queue-btn-remove')
          : btn('remove', it.id, UI_ICONS.close, t('Remove'), 'chat-queue-btn-remove'))
        : '';
      const stateAttr = st?.state ? ` data-queue-state="${escHtml(st.state)}"` : '';
      // Its own attribute, never a value of `data-queue-state`: an op in
      // flight on the row being edited (a batch verb marks every row) must
      // not repaint the row as "not being edited".
      const editAttr = isEditing ? ' data-queue-editing="1"' : '';
      const ownAttr = own || sent ? ' data-queue-own="1"' : '';
      const stateTitle = st?.title ? ` title="${escHtml(String(st.title))}"` : '';
      const notifAttr = notif ? ' data-queue-notif="1"' : '';
      return `<div class="chat-queue-item" tabindex="0" data-queue-id="${id}"${ownAttr}${stateAttr}${editAttr}${notifAttr}${stateTitle}>${grip}${from}<span class="chat-queue-preview">${escHtml(String(it.preview || ''))}</span>${edit}${runNow}${steer}${remove}</div>`;
    }).join('');
    // THE EDIT'S ✕ LIVES ON THE ROW, and a COLLAPSED strip has no rows — so
    // the hint line (which is outside the body and therefore always drawn)
    // carries the cancel when the body is gone. `_renderQueue` suppresses the
    // AUTO collapse while an edit is open, so the only way to get here is the
    // user's own chevron; even then the mode must stay finishable by pointer,
    // never by "Esc, if the textarea happens to be focused" alone.
    const editingItem = editKey === null ? null : items.find((it) => String(it.id || '') === editKey) || null;
    const editing = editingItem
      ? `<div class="chat-queue-editing">${escHtml(t('Editing a queued message — send to save, Esc to cancel'))}${
        collapsed && canEdit(editingItem) ? btn('edit-cancel', editingItem.id, UI_ICONS.close, t('Cancel editing'), 'chat-queue-btn-editing') : ''
      }</div>`
      : '';
    // The body is the ONLY thing that scrolls; a collapsed strip omits it.
    // The skew hint sits OUTSIDE the body like the edit hint: a collapsed
    // strip (25 queued notifications collapse it) must still say it.
    return head + skew + (collapsed ? '' : `<div class="chat-queue-body">${rows}</div>`) + editing;
  }

  _updateTodoDisplay() {
    if (!this._todoDisplay) return;
    const hide = () => { this._todoDisplay.classList.add('hidden'); (this._todoContainer || this._element?.parentElement)?.querySelector?.('.chat-todo-popup')?.remove(); };
    if (!this._todos?.length || this._todosOff || this._todosGone) { hide(); return; }
    const inProgress = this._todos.find(t => t.status === 'in_progress');
    const completed = this._todos.filter(t => t.status === 'completed').length;
    const total = this._todos.length;
    if (!inProgress && completed === total) { hide(); return; }
    const label = inProgress ? inProgress.activeForm || inProgress.content : t('{completed}/{total} done', { completed, total });
    const icon = inProgress ? UI_ICONS.hourglass : UI_ICONS.check;
    this._todoDisplay.innerHTML = `<span class="chat-todo-current">${icon} ${escHtml(label)} <span class="chat-status-dim">(${completed}/${total})</span></span>`;
    this._todoDisplay.append(closeX(() => this._putTodosAway(), { cls: 'chat-todo-x', keys: () => this.focus() }));
    this._todoDisplay.classList.remove('hidden');
    this._todoDisplay.onclick = (e) => {
      e.stopPropagation();
      const container = this._todoContainer || this._element.parentElement;
      const existing = container.querySelector('.chat-todo-popup');
      if (existing) { existing.remove(); return; }
      const popup = document.createElement('div');
      popup.className = 'chat-todo-popup';
      popup.dataset.popover = '1'; // app-wide Escape-dismiss protocol (app.js removes [data-popover])
      for (const t of this._todos) {
        const icon = t.status === 'completed' ? UI_ICONS.check : t.status === 'in_progress' ? UI_ICONS.hourglass : UI_ICONS.circle;
        const item = document.createElement('div');
        item.className = `chat-todo-item chat-todo-${t.status}`;
        item.innerHTML = `${icon} <span>${escHtml(t.content)}</span>`;
        popup.appendChild(item);
      }
      const rect = this._todoDisplay.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      popup.style.position = 'absolute';
      popup.style.bottom = (containerRect.bottom - rect.top + 4) + 'px';
      popup.style.left = '12px';
      popup.style.right = '12px';
      container.appendChild(popup);
      // an outside press closes it (utils.js onOutsidePress — the ONE closer); a press on the TODO line is its toggle's
      onOutsidePress(popup, () => popup.remove(), { exclude: [this._todoDisplay], nested: false });
    };
  }
}
