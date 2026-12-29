// WHAT THIS CONVERSATION ASKS OF YOU, AS CARDS IN ITS CHAT (lane chat-needs-you-card, the owner 2026-10-26: «这个界面里是不是
// 应该有个地方能让我看到需要approve？» — a channel watch the agent set up waited on an approval that sat only in the tray).
//
// THE LAW (S1's helper permission card, generalized): what a conversation asks of you is ANSWERABLE WHERE IT APPEARS. Every
// open For-you item this conversation produced or that addresses it (PURE src/foryou-actions.js needsOf — THE registry's rows
// decides which: S1's helper asks, the permission card's main asks, the chat's proposal / API / wall cards are already
// answered in the chat and are never drawn twice) is a CARD in the chat:
//   · WHERE — inside the record that filed it (placementOf: the tool card whose result names it, else the producer's CLI
//     call just before it, else the record at the filing, else the end of the last turn), like S1's box inside its Agent
//     card: it trims, pages and folds WITH that record (a run never folds a card that waits — chat-view.js's fold rule);
//   · THE FLOW IS HISTORY (lane needs-card-tail, the owner 2026-10-28 on 2.369.360: «这个应该同时堆叠在页面最下吗？» — six
//     asks filed days ago stood stacked under the newest message; r10, 2026-10-30, on the ONE docked card r1–r9 left: «如果
//     历史对话里的内容就别停靠了呗，或者就不要停靠在聊天内容本身里了，而是体现出"这是专门停靠等我操作的事情，不会随着 chatview
//     浮动"的一个 UI»): a card stands at the record that filed it and scrolls with it like any message; one whose record is
//     NOT on screen is drawn NOWHERE in the flow (PURE flowPlan) — nothing is re-docked into the transcript;
//   · THE ATTENTION DOCK (r10 — THE RULE: a thing waiting for the owner is WINDOW CHROME, never a chat row): the window's
//     fixed strip between the transcript and the message box (chat-view.js `_attnDock`, outside the virtual-scroll list —
//     it never moves when the transcript scrolls) — «waiting for you · N», the NEWEST one's row with its verbs, «View all»
//     when several wait (the For-you window scoped to this conversation); a tap on its question lands the original card;
//   · WHAT — THE row (src/lib/user-todos-row.js renderRow / patchRow through the panel's app.foryouRows — the mini inbox's
//     context): the row's words, its detail fold, its options as chips, its Reply / Allow / Deny / Mark done / Dismiss —
//     and the SAME verbs and routes (the panel's rowClick({mini: true}), wired per card) — never a second implementation;
//   · LIVE — the For-you store's broadcast (inboxModel 'todos') is the signal on every client, no polling: a card answered
//     anywhere (the tray, a phone, another page) is PATCHED in place — keyed by the item id, never the transcript
//     re-rendered — and stays a quiet one-line record («approved · 2 min ago», settledWords) while the snapshot's resolved
//     tail holds it;
//   · THE ONE LANDING (`land` — the dock's tap and every For-you door to this conversation, user-todos-actions.js jump):
//     its card where it stands, else the history read upward to its record and the window loaded there, else said (no
//     record: asked before the conversation's record was kept) — whole, flashed (S1's attention flash). The dock stands
//     after a reload (the store is fetched on boot). ONE PASS (acceptance round 2, P3): the dock and the cards come from
//     the same pass, so they change in the same frame (a filing ⇒ N+1 and its card, an answer ⇒ N and the dock's newest);
//   · THE ACCORDION (acceptance round 2, P2 — the owner's accordion law in the chat): ONE card is open — the NEWEST, or the
//     one the person opened — and every other waiting card of the conversation is a folded one-line row (its question +
//     « · age»; on a touch screen the sheet's 44 px folded row), the whole row the tap that opens it in place and folds the
//     one before; a filing opens the new one. A card whose reply box is in use is never folded under the typist. THE SLOT
//     MOVES ONLY ON A FILING (acceptance round 3, #3): an id this view has not seen waiting takes it (the newest of them), a
//     tap or the chip moves it, a resolution NEVER does — the newest answered elsewhere leaves the person's pick open, and
//     the pick answered leaves its quiet line with every other card still folded (none opens by itself under the pointer);
//     a tap holds its row under the pointer on a pinned view too (round 3, #2: the view's own door cancels the bottom-follow
//     chain, and the pass an open runs starts none);
//   · A BOX IN USE SURVIVES A RESOLVE (round 3, #4 — THE row's keep rule): a card answered on another client while its reply
//     box holds focus or text keeps the box (the quiet line above it, the row resolved around it); the box folds, its text a
//     draft, when the person leaves it — and every quiet-line write saves the typed text to the drafts first. EVERY ROAD OUT
//     OF A BOX (round 4, #2: Esc, a blur, a sent reply, the fold verb) is the panel's ONE exit (foldBox — the draft, the box
//     gone, `ut-box-left` from its row), and this module's next pass ends the kept state; A KEPT CARD STAYS IN THE PASS
//     (round 4, #4) while its box is in use — the store's resolved tail yields to it — so it is patched, never frozen;
//   · THE OPEN AT THE BOTTOM EDGE (round 4, #1): the hold anchors the row's TEXT LINE under the pointer (the head and the
//     padding an open adds grow above it), then answers the lowest verb left below the list with the MINIMUM scroll — what
//     moved under the pointer answers nothing for ARM_MS (the press arm's law). ROUND 5: what moved is MEASURED, never planned
//     (#1 — after the scroll the line is read again; a hold the list could not honour — a transcript that does not scroll, a
//     scrollTop clamped at 0 — moved the chips under the pointer with no refusal; and what now stands inside the row that was
//     pressed counts too: at a desk Mark done / Dismiss share the question's line), the reveal never takes the question's own
//     line past the list's top (#2 — a card taller than the list shows its question first), and the room a hold borrowed at
//     the end — measured to the content's end: a list its content does not fill reports its own height — goes back on every
//     road that makes it unnecessary, through ONE _giveBack (#3). ROUND 6: that room is lent for what lies BELOW the card
//     (the tail, the list's edge) — the card's OWN size (its «detail» opened, its reply box shown, then gone again) neither
//     returns it nor needs it, so a grow-then-shrink inside the card never drops the line;
//   · A PASS THAT CHANGED NO CARD READS NO LAYOUT (round 4, #3): the pass records its own DOM writes (a MutationObserver over
//     the list, taken synchronously) — none ⇒ no re-stamp of an Allow, no bottom-follow; a pass that changed one stamps the
//     armed buttons of THIS list only.
import { t } from './i18n.js';
import { escHtml, showToast } from './utils.js';
import { pressVerdict } from './press-arm.js'; // round 4 (#1): what an open moved under the pointer answers nothing for ARM_MS
import { UI_ICONS } from './icons.js';
import { inboxModel } from './user-todos-actions.js';
import { agoText, boxInUse, endCodeOf, stripWithholds, tickDeadlines } from './user-todos-row.js';
import { HISTORY_FLOOR } from '../history-at.js';   // E8 cut (ii): the hub's list may begin later than the conversation
import { enterSubmits, imeOwnsKey } from './chat-enter-keys.js'; // the house Enter guard (an IME's own Enter answers nothing — test-enter-census)
import { needsOf, recordsOf, placementOf, flowPlan, drawnAt, filingIndex, filingLine, turnSpan, dockOf, newestFirst, settledWords, KIND_WORDS, decidedStamp, decisionCard, VIEWER_ROLE, recordTail } from '../foryou-actions.js'; // PURE: THE For-you action registry — which items, where, the words

/** B-16a9: a view shorter than this (a chat window under ~480 px) draws its strip as the phone's one row (_dockShort) */
const SHORT_VIEW_PX = 450;
/** B-2adb (lane needs-card-tail r2's refuted[0..1], pre-existing): a record a CSS rule hides WHOLE — a chat setting's body class
 *  (display:none on the record's own class), or always (a superseded Claude record) — is no drawn record: the dock's host, the
 *  tail plan's rendered() and drawnAt skip it, as they skip a record that is not in the list (a record a closed run folds is NOT
 *  in this list: the fold yields to a card). Class reads only (a pass reads no layout). public/chat.css's rules are pinned against
 *  this list by test-user-todos-layout ㊴. [the body's class ('' = always), the record's class] */
const HIDDEN_RECORDS = Object.freeze([['hide-hook-cards', 'chat-msg-hook'], ['hide-assistant-notes', 'chat-vs-note'], ['hide-stop-hook-notice', 'chat-stop-hook-notice'], ['hide-empty-thinking', 'chat-empty-thinking'], ['', 'chat-msg-superseded']]);
const hiddenRecord = (el) => !!el && HIDDEN_RECORDS.some(([b, c]) => !!el.classList?.contains(c) && (!b || !!document.body?.classList?.contains(b)));
const hiddenSig = () => HIDDEN_RECORDS.map(([b]) => (b && document.body?.classList?.contains(b) ? 1 : 0)).join('');
/** the follow-up (主开发's verdict on 94f94988a): a mutation record — did a RECORD of the list (its direct child) gain or lose one of
 *  the hiding classes (an empty thought that got its words, a record marked superseded)? */
const hiddenFlipped = (r, list) => !!r && r.type === 'attributes' && r.target?.parentNode === list && HIDDEN_RECORDS.some(([, c]) => String(r.oldValue || '').split(/\s+/).includes(c) !== !!r.target.classList?.contains(c));
/** ONE list (the follow-up ②): the run fold's own «hidden — invisible glue» test (chat-view _updateRuns kindOf) reads this one */
export { hiddenRecord };

/** A chat record as the PURE placement reads it: {id, ts, role, tool, cmd (a Bash call's command), out (its result)}. */
export function leanRecord(m) {
  const c = m && Array.isArray(m.content) ? m.content[0] : null;
  const input = c && c.input && typeof c.input === 'object' ? c.input : null;
  let out = c ? c.output : null;
  if (Array.isArray(out)) out = out.map((x) => (typeof x === 'string' ? x : x && typeof x.text === 'string' ? x.text : '')).join('\n');
  return { id: m.id, ts: Number(m.ts) || 0, role: m.role, tool: m.toolName || null, cmd: input && typeof input.command === 'string' ? input.command : '', out: typeof out === 'string' ? out.slice(-8000) : '' };
}

/** Did a pass's mutation records change the DOM? An attribute that ENDS the pass with the value it had is no write (a
 *  card's class is set whole, then its fold toggled back on — the same class it began with). */
function wroteAny(recs) {
  const was = new Map();
  for (const r of recs) {
    if (r.type !== 'attributes') return true;
    if (!was.has(r.target)) was.set(r.target, new Map());
    if (!was.get(r.target).has(r.attributeName)) was.get(r.target).set(r.attributeName, r.oldValue);
  }
  for (const [el, m] of was) for (const [a, v] of m) if (el.getAttribute(a) !== v) return true;
  return false;
}

/** A card's question line — what a pointer open holds (round 4, #1); the card itself when it has none. */
const lineOf = (c) => (c && c.querySelector(':scope > .cn-rows > .ut-item .ut-text')) || c;

/** The newest of `entries` ({item}) — THE one order (PURE newestFirst: a same-ms tie by id; r12 — the r11 acceptance: a tie
 *  went to the later in the list, so a same-ms batch unfolded one twin in the flow while the strip and the stack showed another). */
const newestOf = (entries) => entries.reduce((a, e) => (!a || newestFirst(e.item, a.item) < 0 ? e : a), null);

/** A FILING, not an item (r4): the store re-files a resolved ask under the SAME id with a new createdAt (user-todos.js «REOPENS
 *  the same item») — what a read proved about the old filing says nothing about the new one. */
const filingOf = (item) => `${item.id}@${Number(item.createdAt) || 0}`;

export class NeedsCards {
  /** @param view the ChatView (its _messageList, _messages, _elements, _statusBar) */
  constructor(view) {
    this.view = view;
    this.app = view.app;
    this._queued = false;
    this._sig = '';
    this._openIds = '';
    this._seen = new Set(); // the open ids the last pass saw — an id not in it is a FILING (it takes the open slot)
    this._slot = null;      // THE ACCORDION's open slot: the id of the one open card (a resolved id ⇒ every card folded)
    this._dockItem = null;  // THE ATTENTION DOCK's row: the copy it last drew (r10 — a row kept for its box after the item left the snapshot)
    this._landGen = 0;      // THE DISPLACEMENT LAW (r2): the newest landing's generation — an older one never moves the reader
    this._placeSig = '';    // what the last pass placed where — a pass that moves no card reads no layout
    this._filed = new Map(); // what a landing's read PROVED: a FILING (id + createdAt, r4) → the record that filed it (r3 — a fact
                             // of the transcript, kept while that filing is listed or is the newest landing's; «no record» never is)
    this._flying = null;     // the newest landing's filing — the pass never prunes its proof (r4)
    // WHO IS LOOKING (lane wake-approve-card — an IDENTITY fact, never this view's: the owner decides from every view they
    // open, history and sub-agent viewers included). THE one place a card asks it: the registry's VIEWER_ROLE today; the
    // day an instance gains a non-owner viewer (VIEWERS' deferred row) it is answered here, and its cards read «waiting
    // for the owner» with no buttons (decisionCard's false branch)
    this._role = () => VIEWER_ROLE;
  }

  /** The loaded records in DISPLAY order, lean (the view's ordered accessor — _messages' insertion order put an older page's
   *  last record at the end, r2). */
  _records() {
    const v = this.view;
    return (typeof v.loadedRecords === 'function' ? v.loadedRecords() : v._messages || []).map(leanRecord);
  }

  /** Subscribe for the VIEW's life: its own controller, aborted by the window's (`signal`) or by the view's dispose (stop) —
   *  a view can be replaced while its window lives on. */
  start(signal) {
    if (this._ctl || !this.app || !this.app.ws) return;
    this._ctl = new AbortController();
    const own = this._ctl.signal;
    // the window's abort stops the view; the listener itself goes with the VIEW's controller (round 3, m1: a once-listener
    // on the window's signal held every replaced view, with its transcript, until the window closed)
    if (signal) { if (signal.aborted) { this._ctl.abort(); return; } signal.addEventListener('abort', () => this.stop(), { once: true, signal: own }); }
    const model = inboxModel(this.app);
    const go = () => this.schedule();
    model.on('todos', go, { signal: own });
    model.on('live', go, { signal: own }); // the reply verdict (a conversation that ended / runs again) — patched, never rebuilt
    // round 4 (#2): a box left by ANY road (Esc, a blur, a sent reply, the fold verb — the panel's one exit) ends a kept state
    this.view._messageList.addEventListener('ut-box-left', go, { signal: own });
    // a record landing, a page loading, a trim: the cards' anchors may have arrived or left
    this._mo = new MutationObserver(() => { if (this._lent) this._watchTail(); go(); });
    this._mo.observe(this.view._messageList, { childList: true });
    // r10: THE ATTENTION DOCK — a box left in the dock's row ends its keep the same way (the dock lives outside the list)
    this.view._attnDock?.addEventListener('ut-box-left', go, { signal: own });
    // B-2adb (the adversarial read): a chat setting flipped (its body class) hides or shows whole records, and nothing else asks a
    // pass (a hook card's switch only toggles the class) — a card standing in a record that just hid moves at once
    this._hidSig = hiddenSig();
    this._bodyMO = new MutationObserver(() => { const s = hiddenSig(); if (s !== this._hidSig) { this._hidSig = s; go(); } });
    if (document.body) this._bodyMO.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    // the follow-up ①: a record's OWN hiding class flipped (chat-view: an empty thought gets its words, a rewind marks a record
    // superseded) — nothing in the list's children nor the body changed, so this asks the pass (the records alone: a class change
    // deep inside a card, or a run's own fold classes, asks nothing)
    this._hidMO = new MutationObserver((recs) => { if (recs.some((r) => hiddenFlipped(r, this.view._messageList))) go(); });
    this._hidMO.observe(this.view._messageList, { attributes: true, attributeFilter: ['class'], attributeOldValue: true, subtree: true });
    this.schedule();
  }

  stop() {
    try { this._giveBack(); } catch { } // the room a hold borrowed never outlives the view (round 5, #3)
    try { this._ctl?.abort(); } catch { }
    try { this._mo?.disconnect(); } catch { }
    try { this._bodyMO?.disconnect(); } catch { }
    try { this._hidMO?.disconnect(); } catch { }
    try { this._dockRO?.disconnect(); } catch { }
    try { this._shortRO?.disconnect(); } catch { }
    try { this._cutRO?.disconnect(); } catch { }
    // the OPENED strip's own observers (its place's ResizeObserver, its column's MutationObserver) end with the view too — a window
    // closed or a view replaced while the strip stood open (the .400 closure: law c, no observer outlives its window)
    try { const d = this.view?._attnDock; if (d && (d._cadRO || d._cadMO)) this._dockOver(d, false); } catch { }
    clearTimeout(this._dockMarkT); // r11: the dock's mark
    this._mo = null;
  }

  /** ONE pass a frame (acceptance round 3, #1): a burst of broadcasts — eight filings in a row — is one pass, never one
   *  inside each socket message (each delayed the next broadcast, and the tray's fresh open read a store still filling: its
   *  first screen drew 8 rows and no fold under load); a timer beside the frame — a page with no frames (hidden, or a
   *  background page that still reads visible) is drawn within 100 ms all the same. */
  schedule() {
    if (this._queued) return;
    this._queued = true;
    let raf = 0;
    const run = () => { if (!this._queued) return; this._queued = false; cancelAnimationFrame(raf); clearTimeout(tm); try { this.render(); } catch (e) { console.warn('[chat-needs] render failed:', e); } };
    if (!document.hidden) raf = requestAnimationFrame(run);
    const tm = setTimeout(run, document.hidden ? 0 : 100);
  }

  /** The item keys this conversation answers for (the panel's window rule: its live key, its openSpec key, its webui twin). */
  keys() {
    const rows = this.app.foryouRows;
    if (!rows || typeof rows.keysForWin !== 'function') return null;
    let winId = this.view.winInfo && this.view.winInfo.id;
    for (const [id, v] of this.app.sessions || []) if (v === this.view) { winId = id; break; }
    const keys = winId ? rows.keysForWin(winId) : null, cards = this.view._cards && this.view._cards.ids().claudeId;   // the cards of a terminal's file: what THAT conversation asks, also where the window was opened for another (row B-1c52)
    return cards && !(keys || []).includes(`claude:${cards}`) ? [`claude:${cards}`] : keys;
  }

  /** One pass. `hold` = the pass an open in place runs (openCard): it starts no bottom-follow — the open holds its row.
   *  A PASS THAT CHANGED NO CARD READS NO LAYOUT (round 4, #3 — every card's reconcile re-stamped every Allow of the page,
   *  a rect per hit, on every broadcast): the pass's own DOM writes are recorded (wroteAny — an attribute that ends with the
   *  value it had is no write) — none ⇒ nothing stamped, nothing followed. */
  render({ hold = false } = {}) {
    const view = this.view;
    if (view._disposed || !view._messageList) return;
    const probe = this._probe || (this._probe = new MutationObserver(() => { }));
    probe.observe(view._messageList, { subtree: true, childList: true, characterData: true, attributes: true, attributeOldValue: true });
    let placed = 0, recs = [];
    try { placed = this._pass({ hold }); } finally { recs = probe.takeRecords(); probe.disconnect(); }
    if (!wroteAny(recs)) return;
    this._roomCheck(); // the room a hold borrowed: its card folded, resolved or gone ⇒ given back (round 5, #3)
    // what the pass showed or hid moved the Allows below it: re-stamped where they now are — THIS list's (press-arm)
    this.app.foryouRows?.arm?.(view._messageList);
    this.app.foryouRows?.sweep?.(); // B-51dd hosted cure: a card or row this pass dropped with an open reply box leaves the picture registry
    if (view._pinned && placed && !hold) view._scrollToBottom?.();
  }

  /** THE ROOM A HOLD BORROWED (round 4, #1): a line held at the very END of the transcript — the list cannot scroll past its
   *  end, and the head and the padding an open adds above the line (≈ 24 px) would push it down — is given the missing room
   *  below the last record (the list's bottom padding, inline). ONE ROAD BACK, TAKEN BY EVERY WAY IT STOPS BEING NEEDED (round
   *  5, #3 — a scroll was the only one, and while it stood it widened the view's unpin band by its height): `_roomCheck` on
   *  every scroll, every resize of the list, of the card that borrowed or of the last record (a record landing, the stream),
   *  and after every pass that wrote — the card folded, resolved or gone ⇒ all of it; else what lies out of sight below the
   *  bottom edge, and what the content grew below the card (a record landing on a pinned view fills the room in place of
   *  the follow) — neither moves anything on screen; the view's dispose ⇒ all of it. While it stands the view is AT its
   *  very bottom, so the chat's PINNED ⇔ AT THE LIVE TAIL is measured from the content's end, never the room's. THE CARD'S
   *  OWN SIZE IS NOT ITS BUSINESS (round 6): the room is lent for what lies below the card (the tail, the list's edge) — the
   *  card growing (its «detail» opened, its reply box shown) put nothing there that stays, and returning the room for it
   *  dropped the line by it when the card shrank back; the growth is counted out of both measures, and a shrink below
   *  what the card was is its new size (what the next growth is counted from). */
  _lend(list, px, card) {
    if (!this._lent) {
      this._lentBase = parseFloat(getComputedStyle(list).paddingBottom) || 0;
      list.addEventListener('scroll', this._onLentScroll = () => this._roomCheck(), { passive: true, signal: this._ctl?.signal });
      // the list by its BORDER box: the padding the room writes is not a resize of it (no observer loop)
      (this._roomRO = this._roomRO || new ResizeObserver(() => this._roomCheck())).observe(list, { box: 'border-box' });
    }
    this._lent = (this._lent || 0) + px;
    list.style.paddingBottom = `${this._lentBase + this._lent}px`;
    this._ownRoom(card);
  }

  /** The room now holds `card`'s line (the open that relies on it — a later open moved the scroll past any earlier hold). */
  _ownRoom(card) {
    if (this._lentBy !== card) { if (this._lentBy) this._roomRO?.unobserve(this._lentBy); this._lentBy = card; this._roomRO?.observe(card); }
    this._watchTail();
    const g = this._roomGeom();
    this._lentFill = g.fill; this._lentH = g.h;
  }

  /** The room's watch on the list's LAST record (a record landing, the stream into it). */
  _watchTail() {
    const tail = this.view._messageList?.lastElementChild;
    if (tail === this._lentTail) return;
    if (this._lentTail && this._lentTail !== this._lentBy) this._roomRO?.unobserve(this._lentTail);
    this._lentTail = tail;
    if (tail) this._roomRO?.observe(tail);
  }

  /** → { fill: the content below the CARD that borrowed (the room aside; the card's own box never counts), below: px of the
   *  list out of sight below its bottom edge, h: the card's own height } */
  _roomGeom() {
    const view = this.view, list = view._messageList, box = this._lentBy.getBoundingClientRect();
    // THE ZOOM UNITS (主开发 r5808): the card's end and its height are rects — each reaches the list's layout px (the room, the
    // scroll, the padding are in) through the list's door, or at a zoom not 1 the card's own size change reads as the room's
    const end = view._toListPx(box.bottom - list.getBoundingClientRect().top) + list.scrollTop;
    return { fill: list.scrollHeight - this._lent - end, below: list.scrollHeight - list.scrollTop - list.clientHeight, h: view._toListPx(box.height) };
  }

  /** Every road's one question: how much of the room is no longer needed? → given back through `_giveBack`. */
  _roomCheck() {
    if (!this._lent) return;
    const card = this._lentBy;
    if (this.view._disposed || !card || !card.isConnected || !card.classList.contains('cn-open') || card.classList.contains('cn-fold')) { this._giveBack(); return; }
    const { fill, below, h } = this._roomGeom();
    // what the card's OWN growth put below the bottom edge stays lent (its shrink back would need it again, round 6)
    const grew = Math.max(0, h - this._lentH);
    const give = Math.floor(Math.max(fill - this._lentFill, below - grew));
    this._lentFill = fill; this._lentH = Math.min(this._lentH, h);
    if (give >= 1) this._giveBack(give);
  }

  /** THE ONE ROAD BACK: `px` of the room (all of it by default). */
  _giveBack(px = Infinity) {
    const list = this.view._messageList;
    if (!this._lent || !list) return;
    this._lent = Math.max(0, this._lent - px);
    if (this._lent >= 1) { list.style.paddingBottom = `${this._lentBase + this._lent}px`; return; }
    this._lent = 0; this._lentBy = null; this._lentTail = null; this._lentFill = 0; this._lentH = 0;
    list.removeEventListener('scroll', this._onLentScroll);
    this._roomRO?.disconnect();
    list.style.removeProperty('padding-bottom');
  }

  /** The pass's DOM work → how many cards it placed. */
  _pass({ hold = false } = {}) {
    const view = this.view;
    const model = inboxModel(this.app);
    const keys = model.loaded ? this.keys() : null;
    const todos = model.todos || { open: [], resolved: [] };
    const open = keys ? needsOf(todos.open, keys) : [];
    const done = keys ? recordsOf(todos.resolved, keys) : [];
    // A KEPT CARD STAYS IN THE PASS (round 4, #4 — one whose item left the snapshot's resolved tail, the newest 15 + the last
    // hour, was never patched or removed again): a card whose reply box is in use is drawn from the snapshot's copy (a clear
    // rewrites it there), else from the copy it last drew; once the box is left, the normal removal applies
    const listed = new Set([...open, ...done].map((e) => e.item.id));
    const filings = new Set([...open, ...done].map((e) => filingOf(e.item)));
    for (const k of this._filed?.keys() || []) if (!filings.has(k) && k !== this._flying) this._filed.delete(k);
    for (const c of view._messageList.querySelectorAll(':scope > * > .cn-cards > .cn-card')) {
      if (listed.has(c.dataset.item) || !c._item || !boxInUse(c.querySelector('.ut-reply'))) continue;
      done.push({ item: todos.resolved.find((i) => i.id === c.dataset.item) || todos.open.find((i) => i.id === c.dataset.item) || c._item, kind: c.dataset.kind || 'check' });
    }
    // the common case — nothing of this conversation's: no transcript walk on every appended record, only what is left to clear
    if (!open.length && !done.length) {
      const drop = [...view._messageList.querySelectorAll(':scope > * > .cn-cards')].filter((c) => !boxInUse(c.querySelector('.ut-reply')));
      const keep = drop.length && !hold && !view._pinned ? this._readerLine() : null;
      for (const c of drop) c.remove();
      this._dockPass([]); // THE ATTENTION DOCK: nothing waits ⇒ no strip (a row kept for its box stays until it is left)
      this._seen.clear(); // nothing waits: whatever is filed next is a filing
      this._placeSig = '';
      for (const k of this._filed?.keys() || []) if (k !== this._flying) this._filed.delete(k);
      if (this._openIds) { this._openIds = ''; try { view._updateRuns?.(); } catch { } }
      this._keepReader(keep);
      return 0;
    }
    // THE FLOW IS HISTORY (lane needs-card-tail — the base docked EVERY card whose record was not on screen: six old asks
    // stacked under the newest message; r1–r9 docked ONE; r10: none): a card whose record is on screen stands there, the
    // rest are in the attention dock only (window chrome — _dockPass, below, from this same pass)
    const transcript = this._records();
    const drawn = (id) => this._onScreen(id);
    const atEnd = !view._teleported && !(view._windowEnd < view._total);
    const plan = flowPlan(open, transcript, { rendered: drawn, atEnd, known: this._provedOf(open) });
    // THE ACCORDION: the open slot moves on a FILING only — an id this view has not seen waiting (the newest of them; a
    // view's first pass sees every one as new); a resolution never moves it (round 3, #3)
    const fresh = open.filter((e) => !this._seen.has(e.item.id));
    if (fresh.length) this._slot = newestOf(fresh).item.id;
    this._seen = new Set(open.map((e) => e.item.id));
    const openSlot = this._slot;
    // every card → its element: its record when on screen, none for the rest (the dock holds them); a resolved one only at
    // its record (history stays history)
    const want = new Map(); // anchor element → [{item, kind, resolved}]
    for (const e of [...open.map((x) => ({ ...x, resolved: false, fold: x.item.id !== openSlot })), ...done.map((x) => ({ ...x, resolved: true }))]) {
      let el = null;
      if (e.resolved) { const p = placementOf(e.item, transcript, { resolved: true, more: !atEnd }); const at = drawnAt(transcript, p.at != null ? p.at : this._knownAt(e.item, transcript), drawn); el = at != null ? view._elements.get(at) : null; }
      else if (plan.at.has(e.item.id)) el = view._elements.get(plan.at.get(e.item.id));
      if (!el || !el.isConnected || el.parentNode !== view._messageList) continue;
      if (!want.has(el)) want.set(el, []);
      want.get(el).push(e);
    }
    // the cards on screen now, by item id
    const have = new Map();
    for (const c of view._messageList.querySelectorAll(':scope > * > .cn-cards > .cn-card')) have.set(c.dataset.item, c);
    // THE READER STAYS WHERE THEY ARE (r2 — the reader-position law for a swap: the docked ask answered from another client
    // moved a scrolled reader 87 px): a pass that moves, adds, removes or re-states a card while the reader is scrolled away
    // (not following the tail, not a landing's own pass) keeps the reader's top record where it stood — read only when the
    // placement changed, so a pass that changes no card still reads no layout
    const sig = [...want].map(([el, es]) => `${el.dataset.msgId}=${es.map((e) => `${e.item.id}:${e.resolved ? 'r' + (e.item.status || '') : e.fold ? 'f' : 'o'}`).join(',')}`).join('|') + '#' + [...have.keys()].join(',');
    const keep = sig !== this._placeSig && !hold && !view._pinned ? this._readerLine() : null;
    this._placeSig = sig;
    const placed = new Set();
    for (const [el, entries] of want) {
      let holder = el.querySelector(':scope > .cn-cards');
      if (!holder) { holder = document.createElement('div'); holder.className = 'cn-cards'; el.append(holder); }
      let prev = null;
      for (const e of entries) {
        let card = have.get(e.item.id);
        // a card whose reply box is in use is never moved under the typist (moving a focused box blurs it) — it waits
        if (card && card.parentNode !== holder && boxInUse(card.querySelector('.ut-reply'))) { placed.add(e.item.id); continue; }
        // ONE card that fails to draw is said and skipped — the pass goes on to the chip (a throw here once left the chip at
        // the last pass's count beside the cards this pass had already drawn)
        try { if (!card) card = this._create(e); else this._patch(card, e); } catch (err) { console.warn('[chat-needs] a card failed to draw:', e.item.id, err); continue; }
        const slot = prev ? prev.nextElementSibling : holder.firstElementChild;
        if (card !== slot) holder.insertBefore(card, slot);
        prev = card;
        placed.add(e.item.id);
      }
    }
    for (const [id, card] of have) if (!placed.has(id) && !boxInUse(card.querySelector('.ut-reply'))) card.remove();
    for (const h of view._messageList.querySelectorAll(':scope > * > .cn-cards')) if (!h.firstElementChild) h.remove();
    // THE ATTENTION DOCK (r10) — every open ask's count and the newest's row, from this same pass as the cards — + a fold
    // that must open for a card that waits
    this._dockPass(plan.waiting);
    // the run fold keeps a record holding an open card or a kept box (chat-view.js) — re-decided when either set changes, and
    // when an open card now stands in ANOTHER record (lane needs-card-tail: a landing's jumpToIndex folds the new window's runs
    // before its cards are drawn — the landed card stood inside a folded run, out of sight)
    const at = (c) => c.parentNode && c.parentNode.parentNode ? c.parentNode.parentNode.dataset.msgId || '' : '';
    const openIds = open.map((e) => e.item.id).join('|') + '@' + [...view._messageList.querySelectorAll(':scope > * > .cn-cards > .cn-card.cn-open')].map((c) => `${c.dataset.item}:${at(c)}`).join('|') + '#' + [...view._messageList.querySelectorAll(':scope > * > .cn-cards > .cn-card.cn-kept')].map((c) => c.dataset.item).join('|');
    if (openIds !== this._openIds) {
      this._openIds = openIds;
      try { view._updateRuns?.(); } catch { }
    }
    this._keepReader(keep);
    return placed.size;
  }

  /** …and puts it back where it stood (absolute: whatever the browser's own scroll anchoring already did). */
  _keepReader(keep) {
    if (!keep || !keep.el.isConnected || !keep.el.getClientRects().length) return;
    const d = keep.el.getBoundingClientRect().top - keep.top;
    if (Math.abs(d) >= 1) { this.view._traceExpect?.('needsKeep'); this.view._messageList.scrollTop += this.view._toListPx(d); }   // THE ZOOM UNITS (主开发 r5703/r5808): through the list's door
  }

  /** The reader's top record — the first record whose bottom is below the list's top edge — and where it stands. */
  _readerLine() {
    const list = this.view._messageList, top = list.getBoundingClientRect().top;
    for (const el of list.children) {
      if (!el.classList.contains('chat-msg') || !el.getClientRects().length) continue;
      const r = el.getBoundingClientRect();
      if (r.bottom > top) return { el, top: r.top };
    }
    return null;
  }

  /** The record a landing's read proved filed `item` — THIS filing (r4) — when it is loaded (r3) → its id | null. */
  _knownAt(item, rows) {
    const rec = item ? this._filed?.get(filingOf(item)) : null;
    return rec != null && rows.some((r) => r && r.id === rec) ? rec : null;
  }

  /** What landings' reads proved for `entries` ({item}) → Map(item id → record id), each item's CURRENT filing only (r4). */
  _provedOf(entries) {
    const out = new Map();
    if (this._filed?.size) for (const e of entries) { const rec = this._filed.get(filingOf(e.item)); if (rec != null) out.set(e.item.id, rec); }
    return out;
  }

  /** Is the record `id` on screen (its element in this list, not a record a CSS rule hides whole — B-2adb)? */
  _onScreen(id) {
    const el = id != null ? this.view._elements.get(id) : null;
    return !!el && el.isConnected && el.parentNode === this.view._messageList && !hiddenRecord(el);
  }

  /** THE ATTENTION DOCK (lane needs-card-tail r10 — the owner 2026-10-30: «…不要停靠在聊天内容本身里了，而是体现出"这是专门停靠
   *  等我操作的事情，不会随着 chatview 浮动"的一个 UI»; THE RULE: a thing waiting for the owner is WINDOW CHROME, never a chat
   *  row): the view's strip between the transcript and the message box (`view._attnDock`, outside the virtual-scroll list),
   *  drawn by THIS pass from THIS pass's list — the cards and the strip change in the same frame. PURE dockOf decides:
   *  nothing waits ⇒ no strip (`hidden` — no empty chrome); else «waiting for you · N» + the NEWEST one's row — THE row
   *  (foryouRows.reconcile: renderRow / patchRow; its verbs through foryouRows.wire — the tray's routes, ONE answer writer;
   *  an answer anywhere drops it here in the pass the store's broadcast schedules) — + «N more · View all» when several wait
   *  (the For-you window scoped to this conversation; never a «show more» inside the strip). THE ROW'S KEEP RULE: a row
   *  whose reply box is in use stays under the typist — its item, open or answered, until the box is left (`ut-box-left`).
   *  A pinned view stays at the live tail while the strip changes size (_dockRO); a reader in history keeps their top
   *  line (the list shrinks below it). `waiting` = flowPlan's (newest first). */
  _dockPass(waiting) {
    const dock = this.view._attnDock;
    if (!dock || !this.app.foryouRows) return; // (THE row is the panel's — the strip waits for it, as the cards do)
    const list = Array.isArray(waiting) ? waiting : [];
    const d = dockOf(list, t);
    this._dockIds = list.map((e) => e.item.id); // what the strip holds (its head counts them, its door lists them): _dockFold
    const rows = this._dockBuild(dock);
    const cur = rows.querySelector(':scope > .ut-item');
    const kept = cur && boxInUse(cur.querySelector('.ut-reply')) ? cur.dataset.id : null;
    let entry = d ? { item: d.newest } : null;
    // THE OPEN ITEM STAYS (lane ui-phone-and-fit pick 0, law 7): while the strip holds an item open, a newer arrival or a count
    // change redraws around it — it stays the strip's item until it is answered (or closed)
    const openKeep = dock.classList?.contains('cad-open') && this._dockOpenId ? list.find((e) => e.item.id === this._dockOpenId) : null;
    if (openKeep && entry && entry.item.id !== openKeep.item.id) entry = { item: openKeep.item };
    if (kept && (!entry || entry.item.id !== kept)) {
      const open = list.find((e) => e.item.id === kept), todos = inboxModel(this.app).todos || {};
      entry = open ? { item: open.item } : { item: (todos.resolved || []).find((i) => i.id === kept) || (this._dockItem && this._dockItem.id === kept ? this._dockItem : { ...cur._item }), resolved: true };
    }
    const sig = entry ? `${entry.item.id}\u0000${entry.resolved ? 'r' : 'o'}\u0000${d ? d.n : 0}` : '';
    if (!entry) {
      if (!dock.hidden) { dock.hidden = true; rows.replaceChildren(); }
      this._dockStrip(dock, null, null);
      this._dockItem = null; this._dockSig = '';
      return;
    }
    this._dockItem = entry.item;
    const count = dock.querySelector(':scope > .cad-head > .cad-count'), all = dock.querySelector(':scope > .cad-all');
    const words = d ? d.words : null;
    if (count.textContent !== (words ? words.text : '')) count.textContent = words ? words.text : '';
    if (count.title !== (words ? words.title : '')) count.title = words ? words.title : '';
    all.hidden = !(d && d.n > 1);
    // lane foryou-dock-layout: the head's line says how many MORE wait beyond the one it draws («5 more · View all»; chat.css:
    // the head's line, the row under it — one column)
    if (d && d.n > 1) { const w = t('{n} more · View all', { n: d.more }); if (all.textContent !== w) all.textContent = w; }
    const had = new Set(rows.querySelectorAll('button')); // r14: the buttons drawn before this patch (a patch that MAKES one arms the strip)
    this.app.foryouRows?.reconcileDock(rows, [entry]); // r11: THE renderer with the summary + the plain buttons — never a pick (a form exists once per item: the pick is the item's)
    const row = rows.querySelector(':scope > .ut-item'), q = row?.querySelector(':scope > .ut-body > .ut-text');
    if (row) row._item = entry.item;
    // the question is the door to its card (a navigation the owner asked for) — a button for the keyboard too
    if (q && q.getAttribute('role') !== 'button') { q.setAttribute('role', 'button'); q.tabIndex = 0; }
    if (q && q.setAttribute) { const open = !!dock.classList?.contains('cad-open'), w = open ? t('Close it here') : t('Show the whole item here — press again to close it'); if (q.title !== w) q.title = w; if (q.getAttribute('aria-expanded') !== String(open)) q.setAttribute('aria-expanded', String(open)); }
    if (row && dock.classList?.contains('cad-open')) this._dockDetail(dock);
    if (dock.hidden) dock.hidden = false;
    this._dockStrip(dock, d, entry); // (after the row: its clock reads the row's deadline line — r2)
    // what appeared under the pointer answers nothing for ARM_MS (the press arm) — a new key, AND (r14, the belt: the r13
    // acceptance's age tick rebuilt the Allow and left it unstamped ⇒ «just-moved» for ever) any patch that made a button
    const made = [...rows.querySelectorAll('button')].some((b) => !had.has(b));
    if (sig !== this._dockSig || made) this._dockCut(dock); // (before the arm: its words are a line, and what moves after the arm answers nothing)
    if (sig !== this._dockSig || made) { this._dockSig = sig; this.app.foryouRows?.arm?.(dock); }
  }

  /** The strip's parts, built once a view: the head (icon + count), the row's holder, «View all»; its one wiring — THE verbs
   *  (foryouRows.wire, the mini inbox's), the question's landing, the door, and the pin kept through its size. → the rows. */
  _dockBuild(dock) {
    let rows = dock.querySelector(':scope > .cad-rows');
    if (rows) { if (!this._dockWired) this._dockWire(dock); return rows; }
    const head = document.createElement('div'); head.className = 'cad-head';
    head.innerHTML = `<span class="cad-icon" aria-hidden="true">${UI_ICONS.inbox}</span><span class="cad-count"></span><span class="cad-num"></span>`;
    rows = document.createElement('div'); rows.className = 'cad-rows';
    // lane phone-dock-restore: the phone's folded row's ONE action — it opens the item in place (style.css: drawn there only)
    const look = document.createElement('button'); look.type = 'button'; look.className = 'cad-look'; look.textContent = t('View'); look.setAttribute('aria-expanded', 'false');
    const clock = document.createElement('span'); clock.className = 'cad-clock'; clock.hidden = true; // …and its clock (round 2, P2: _dockStrip)
    const all = document.createElement('button'); all.type = 'button'; all.className = 'cad-all'; all.hidden = true;
    all.title = t('Open everything this conversation is waiting on in the For-you window');
    // lane ui-phone-and-fit pick 0 (the owner 2026-11-13): the landing in the conversation is a door of its own, in words — the
    // question's press opens the item HERE (_dockFold), it is no longer the only way to read it
    const jump = document.createElement('button'); jump.type = 'button'; jump.className = 'cad-jump'; jump.textContent = t('Show it in the conversation');
    dock.replaceChildren(head, rows, clock, look, jump, all);
    this._dockWire(dock);
    return rows;
  }

  _dockWire(dock) {
    const own = this._ctl?.signal;
    if (!this.app.foryouRows || !own) return; // (wired on the pass after the panel and the view's start)
    this._dockWired = true;
    this.app.foryouRows.wire(dock, { close: () => {} });
    // THE ROW OPENS IN PLACE (lane ui-phone-and-fit pick 0): a press on the question opens the item over the chat — the whole
    // question, its detail, every option — and the same press closes it; an item whose answer is its own door keeps its tap
    const openIt = (ev, q) => {
      const row = q.closest('.ut-item'), item = row && row._item;
      if (!item || row.classList.contains('ut-item-resolved') || String(window.getSelection?.() || '')) return false;
      if (inboxModel(this.app).isDoor?.(item.sessionKey, item)) return false;
      ev.preventDefault();
      this._dockFold(dock, !dock.classList.contains('cad-open'));
      return true;
    };
    const landIt = (ev, q) => {
      const row = q.closest('.ut-item'), item = row && row._item;
      if (!item || row.classList.contains('ut-item-resolved') || String(window.getSelection?.() || '')) return;
      if (inboxModel(this.app).isDoor?.(item.sessionKey, item)) return; // an item whose answer is its own door: the row's tap opens it (rowClick)
      ev.preventDefault();
      this.land(item.id).catch(() => {});
    };
    // lane phone-dock-restore: THE PHONE'S STRIP — folded, a tap anywhere on it (the head, the question, its clock, «View») opens
    // the item; open, the head folds it. Capture: before the row's verbs, a link in the question and the question's landing.
    // Round 3 (Q2 — the clock beside «View» was a dead zone: it is no row's child): folded, NOTHING on the row is skipped.
    // B-16a9: a SHORT view's strip is that row too (`cad-short`, _dockShort) — the same press, the same arm
    dock.addEventListener('click', (ev) => {
      const open = dock.classList.contains('cad-open'), head = ev.target.closest('.cad-head');
      if ((!this.app.isMobile && !dock.classList.contains('cad-short')) || (!open && ev.target.closest('.cad-all'))) return;
      // round 2 (P1 — measured: «View»'s point was the first chip's, or ✕'s, 150 ms after the tap; only the Allows were armed):
      // what the open put under the finger answers nothing for ARM_MS — EVERY button of the opened item (its chips, ✓, ✕, Deny,
      // Reply, ⤢, the Allows), the accordion's rule (_create) and its words. Row B-60d4: and the two doors, which stand under a run
      // card's answers on a phone (style.css), where «View» and «All» were
      if (open && !head && dock._openedAt != null && ev.target.closest('.cad-rows button, .cad-jump, .cad-all')) {
        if (pressVerdict({ since: dock._openedAt, now: performance.now() }).ok) { dock._openedAt = null; return; }
        ev.stopPropagation(); ev.preventDefault();
        showToast(t('That button moved under the pointer just now — read it, then press it again'));
        return;
      }
      if (open && !head) return;
      ev.stopPropagation(); ev.preventDefault();
      this._dockFold(dock, head ? !open : true);
    }, { capture: true, signal: own });
    dock.addEventListener('click', (ev) => {
      if (ev.target.closest('.cad-all')) {
        const keys = this.keys() || [];
        if (keys.length) this.app.openInbox?.({ sessionKey: this.app.foryouRows?.primaryKey?.(keys) || keys[0] });
        return;
      }
      if (ev.target.closest('.cad-jump')) { const it = this._dockItem; if (it) { ev.preventDefault(); this.land(it.id).catch(() => {}); } return; }
      if (ev.target.closest('.fy-link, .ut-art, button, textarea, input, summary')) return;
      const q = ev.target.closest('.cad-rows .ut-item > .ut-body > :is(.ut-text, .ut-meta)');
      if (q && q.classList.contains('ut-text') && openIt(ev, q)) return;
      if (q) landIt(ev, q);
    }, { signal: own });
    // the question by its keys (a role=button — never a text box: the reply box answers its own keys through the panel)
    dock.addEventListener('keydown', (ev) => {
      // Esc closes the opened strip (it floats over the chat — the float's own key; the reader's list)
      if (ev.key === 'Escape' && dock.classList.contains('cad-open') && !imeOwnsKey(ev)) { ev.preventDefault(); ev.stopPropagation(); this._dockFold(dock, false); return; }
      const q = ev.target;
      if (!(enterSubmits(ev) || (ev.key === ' ' && !imeOwnsKey(ev)))) return;
      if ((this.app.isMobile || dock.classList.contains('cad-short')) && (q.classList?.contains('cad-head') || (q.classList?.contains('ut-text') && !dock.classList.contains('cad-open')))) { ev.preventDefault(); this._dockFold(dock, q.classList.contains('cad-head') ? !dock.classList.contains('cad-open') : true); return; } // (the phone's fold)
      if (!q.classList?.contains('ut-text') || q.getAttribute('role') !== 'button') return;
      if (!openIt(ev, q)) landIt(ev, q);
    }, { signal: own });
    // the strip's size moved the list's bottom edge: a pinned view stays at the live tail (a reader in history keeps the
    // line they read — the list shrinks below it, scrollTop unchanged). r16 (the r15 acceptance: its size read on every pass,
    // A PASS THAT CHANGED NO CARD READS NO LAYOUT; and a strip re-wrapped by its clock's words or a window's resize never passed
    // there): THE ONE ROAD of a strip that changes size — it grew, shrank, went, re-wrapped — is this observer: the announce's
    // stack and the toasts stand clear of it at once (foryouRows.chromeMoved — one move a frame, however many strips)
    if (typeof ResizeObserver === 'function') (this._dockRO = new ResizeObserver(() => { const v = this.view; if (v._pinned && !v._disposed) v._scrollToBottom?.(); this.app.foryouRows?.chromeMoved?.(); })).observe(dock);
    // …and its width decides whether the command is cut there (_dockCut: a frame later, never inside the observer whose size it can change)
    if (typeof ResizeObserver === 'function') (this._cutRO = new ResizeObserver(() => { if (!this._cutRaf) this._cutRaf = requestAnimationFrame(() => { this._cutRaf = 0; if (!this.view._disposed) this._dockCut(dock); }); })).observe(dock);
    // B-16a9 (int361 on the .373 cut, the duo's flat 951×585 boot under the runner's DejaVu: the one-column strip's two lines left ONE
    // message in a 400-px window): A SHORT VIEW'S STRIP IS THE PHONE'S ONE ROW — the head and the newest item's question on one
    // line, «View» and the door to all of them; a press opens THAT item in place (_dockFold, as on the phone). Read from the
    // view's own box (its observer's — a pass reads no layout); the dock's own size never moves the view's
    const host = dock.parentElement;
    if (typeof ResizeObserver === 'function' && host) (this._shortRO = new ResizeObserver((es) => { const h = es[es.length - 1]?.contentRect?.height; if (h > 0) this._dockShort(dock, h); })).observe(host);
    // (the follow-up, 主开发's verdict on 016d66438) a field left asks the short rule again — what waited for the typist flips now
    dock.addEventListener('focusout', () => setTimeout(() => this._dockShort(dock), 0), { signal: own });
  }

  /** lane phone-dock-restore: THE PHONE'S ONE ROW's words and door, each pass (style.css draws the row; a desktop strip never
   *  folds) — the count alone («waiting for you · 3»), the door's short word («All»), the head the row's fold (a door on the
   *  phone only); the opened item gone — nothing waits, a newer one drawn — folds it. */
  _dockStrip(dock, d, entry) {
    this._dockShort(dock); // B-16a9: a short view's row, asked again with the view's kept height (a box no longer in use folds now)
    if (dock.classList.contains('cad-open') && (!entry || this._dockOpenId !== entry.item.id)) this._dockFold(dock, false);
    // round 2 (P2 — the deadline law: a card with a deadline shows its time left everywhere it renders; the folded row hid it):
    // the row's clock — the item's line's own stamps, its short words («2 min left»; past the end, its state's), counted by THE
    // page ticker (tickDeadlines); an item with no line has none — round 3 (Q3): nor a strip with nothing waiting, cleared
    // BEFORE that return (a hidden clock still stamped kept the page's ticker counting it for up to 60 min)
    const clock = dock.querySelector(':scope > .cad-clock'), line = entry ? dock.querySelector(':scope > .cad-rows .ut-deadline[data-deadline-at]') : null;
    if (clock && !line && !clock.hidden) { clock.hidden = true; clock.textContent = ''; for (const k of Object.keys(clock.dataset)) delete clock.dataset[k]; }
    if (!entry) return;
    const num = dock.querySelector(':scope > .cad-head > .cad-num'), all = dock.querySelector(':scope > .cad-all'), nw = d ? t('waiting for you · {what}', { what: String(d.n) }) : '';
    if (all.dataset.short !== t('All')) all.dataset.short = t('All');
    const head = dock.querySelector(':scope > .cad-head'), phone = !!this.app.isMobile || dock.classList.contains('cad-short'), open = String(dock.classList.contains('cad-open')); // (B-16a9: a short view's row is the phone's)
    if (phone !== (head.getAttribute('role') === 'button')) {
      if (phone) { head.setAttribute('role', 'button'); head.tabIndex = 0; } else { head.removeAttribute('role'); head.removeAttribute('tabindex'); head.removeAttribute('aria-expanded'); }
    }
    if (phone && head.getAttribute('aria-expanded') !== open) head.setAttribute('aria-expanded', open);
    if (clock && line) {
      for (const k of ['deadlineAt', 'deadlineFrom', 'deadlineLate', 'deadlineLost']) { if (line.dataset[k] == null) delete clock.dataset[k]; else if (clock.dataset[k] !== line.dataset[k]) clock.dataset[k] = line.dataset[k]; }
      clock.dataset.deadlineShort = '1'; clock.hidden = false;
      tickDeadlines(dock);
    }
    // …and beside a clock the head says its number alone — the words keep their room (its name keeps «waiting for you · N»)
    const said = phone && clock && line && d ? String(d.n) : nw;
    if (num.textContent !== said) num.textContent = said;
    if (said !== nw) { if (head.getAttribute('aria-label') !== nw) head.setAttribute('aria-label', nw); } else if (head.hasAttribute('aria-label')) head.removeAttribute('aria-label');
  }

  /** B-16a9: a SHORT view (under SHORT_VIEW_PX) folds its strip to the phone's one row — style.css joins `.chat-attn-dock.cad-short`
   *  to the phone's rules; a taller view, or a phone (its own rule, html[data-vc]), draws it as before. `h` = the view's height
   *  from its observer (kept: a pass and a field's focusout ask again with it — never a layout read). The follow-up (主开发's
   *  verdict on 016d66438): ① A FIELD IN USE NEVER MOVES UNDER THE TYPIST, either way — the focus inside the strip, or any text
   *  field of its item holding text (a reply, a vault paste field, an option's own words: _dockTyping); ② A SHORT VIEW THAT GROWS
   *  WHILE ITS ITEM IS OPEN FOLDS IT — the whole strip that comes back shows the item's question and its answers, and the head's
   *  fold role ends with the short row. A flip asks a pass, so the head's role, keys and words follow */
  _dockShort(dock, h) {
    if (h > 0) dock._viewH = h; else h = dock._viewH;
    if (!(h > 0)) return;
    const short = !this.app.isMobile && h < SHORT_VIEW_PX;
    if (dock.classList.contains('cad-short') === short) return;
    if (this._dockTyping(dock)) return;
    dock.classList.toggle('cad-short', short);
    if (!short && dock.classList.contains('cad-open')) this._dockFold(dock, false);
    this.schedule();
  }

  /** the follow-up ①: is a field of the strip in use — the focus inside it, or a text field of its item holding text? */
  _dockTyping(dock) {
    if (dock.contains(document.activeElement)) return true;
    const rows = dock.querySelector(':scope > .cad-rows');
    return !!rows && [...rows.querySelectorAll('textarea, input')].some((f) => !/^(checkbox|radio|button|submit|reset|hidden|range|color|file|image)$/.test(f.type || '') && !!f.value);
  }

  /** lane phone-dock-restore (the owner 2026-11-02 on the iPhone, .373: «等你操作的那个橙色的菜单…占据的显示面积过大» — 390×844: a
   *  permission ask's strip 254 px, a run card's 338 px of the 844): ON THE PHONE the strip is ONE row — the head, the newest
   *  item's question, «View» (style.css) — and `open` opens THAT item in place (`cad-open`: the card as before, capped at 45 % of
   *  the screen, scrolling inside); the head folds it again, and so does another item drawn. The row answers nothing: an answer
   *  is pressed on the open card, its command, facts and clock above it. What the open moved under the finger answers nothing
   *  for ARM_MS (`_openedAt`: every button of the item — round 2, P1 — and the press arm's Allows). */
  _dockFold(dock, open) {
    const was = dock.classList.contains('cad-open');
    if (open && !was) this._dockOver(dock, true);
    dock.classList.toggle('cad-open', open);
    if (!open && was) this._dockOver(dock, false);
    if (open) this._dockDetail(dock);
    const q = dock.querySelector(':scope > .cad-rows > .ut-item > .ut-body > .ut-text');
    if (q) { q.title = open ? t('Close it here') : t('Show the whole item here — press again to close it'); q.setAttribute('aria-expanded', String(open)); }
    this._dockOpenId = open && this._dockItem ? this._dockItem.id : null;
    const head = dock.querySelector(':scope > .cad-head'), look = dock.querySelector(':scope > .cad-look');
    if (head && head.getAttribute('role') === 'button') head.setAttribute('aria-expanded', String(open));
    if (look) look.setAttribute('aria-expanded', String(open));
    // THE PERSON OPENED THIS STRIP (its only callers with `open` are a press and a key on it): the arrival notices of every item it holds
    // go — they lay over the head that counts these items. Not at the folded strip's mere showing; one that arrives later comes
    if (open && !was) this.app.foryouRows?.letGo?.(this._dockIds || []);
    if (open) this._dockCut(dock);
    if (open) { dock.scrollTop = 0; dock._openedAt = performance.now(); this.app.foryouRows?.arm?.(dock); } else dock._openedAt = null;
  }

  /** THE OPEN STRIP FLOATS OVER THE CHAT (lane ui-phone-and-fit pick 0 — law 5: «never moves the chat's scroll»): a spacer of
   *  the strip's closed height keeps its place in the column (the transcript's size, hence its scrollTop, unchanged), the strip
   *  stands on the same bottom edge and grows upward over the transcript, at most half the view (it scrolls inside). */
  _dockOver(dock, on) {
    if (!on) { dock._cadMO?.disconnect(); dock._cadMO = null; dock.classList.remove('cad-over'); dock._cadRO?.disconnect(); dock._cadRO = null; dock._cadSpacer?.remove(); dock.style.removeProperty('--cad-bottom'); dock.style.removeProperty('--cad-max'); return; }
    const host = dock.parentElement, h = dock.offsetHeight; // host = the view's own .chat-view (position: relative — chat.css) in every host of the view
    if (!host || !h) return;
    const sp = dock._cadSpacer || (dock._cadSpacer = document.createElement('div'));
    sp.className = 'cad-spacer'; sp.setAttribute('aria-hidden', 'true'); sp.style.height = h + 'px';
    dock.before(sp);
    // THE PLACE FOLLOWS ITS HOST: the strip stands on the spacer's bottom edge, bounded by half the view — read again whenever
    // the view or what sits below the spacer resizes (the window resized, the message box grown, a phone's keyboard up)
    const place = () => {
      if (!sp.isConnected) return;
      dock.style.setProperty('--cad-bottom', Math.max(0, Math.round(host.clientHeight - (sp.offsetTop + sp.offsetHeight))) + 'px');
      dock.style.setProperty('--cad-max', Math.max(120, Math.floor(host.clientHeight * 0.5)) + 'px');
    };
    // out of the flow FIRST, then measured: read while the strip still stood below the spacer, the place came out a strip's
    // height too high and the observer's next frame moved it down — after the open had armed its Allow (the claim's ㉓ r2:
    // the Allow «moved» under a press at 821 ms and answered nothing)
    dock.classList.add('cad-over');
    place();
    if (typeof ResizeObserver === 'function') {
      dock._cadRO?.disconnect();
      const ro = dock._cadRO = new ResizeObserver(place);
      const watch = () => { ro.disconnect(); ro.observe(host); for (let n = dock.nextElementSibling; n; n = n.nextElementSibling) ro.observe(n); };
      watch();
      // THE COLUMN IS WATCHED TOO (the .400 merged-tip read): a bar inserted below AFTER the open — the resume bar, the sign-in
      // card, a sub-agent note — moves the spacer's bottom edge with no resize of the view or of anything observed at the open:
      // an arrival or a departure among the column's children re-observes what follows the strip and re-reads its place
      if (typeof MutationObserver === 'function') {
        dock._cadMO?.disconnect();
        dock._cadMO = new MutationObserver(() => { watch(); place(); });
        dock._cadMO.observe(host, { childList: true });
      }
    }
  }

  /** row B-60d4: IS THE COMMAND CUT ON THE STRIP? It is clamped there (three lines on a phone, one line elsewhere), so its end can be missing; a command
   *  that may be cut carries «The command is cut — its card holds the whole» (user-todos-row stripGistHtml `ut-run-may-cut`), and the words go where
   *  the strip draws the whole of it (`cad-cmd-whole`). Read when the item is opened, when another one is drawn and when the strip's size
   *  changed; a short command carries no such words and is never measured. */
  _dockCut(dock) {
    const may = dock.querySelector(':scope > .cad-rows .ut-run-may-cut'), cmd = may && dock.querySelector(':scope > .cad-rows .ut-run > .ut-run-cmd');
    dock.classList.toggle('cad-cmd-whole', !!cmd && cmd.clientWidth > 0 && cmd.scrollWidth <= cmd.clientWidth + 1 && cmd.scrollHeight < cmd.clientHeight + 8);
  }

  /** The open item's detail, open (THE tray's renderer — the row's own fold, its links live). */
  _dockDetail(dock) {
    const ex = dock.querySelector(':scope > .cad-rows > .ut-item > .ut-body > .ut-detail-exp');
    if (ex && !ex.open) ex.open = true;
  }

  /** The card of item `id` in this list, or null. */
  _cardOf(id) {
    return [...this.view._messageList.querySelectorAll(':scope > * > .cn-cards > .cn-card')].find((c) => c.dataset.item === id) || null;
  }

  _create(e) {
    const card = document.createElement('div');
    card.dataset.item = e.item.id;
    this._patch(card, e);
    // THE ACCORDION's tap: a folded card is ONE target — the whole row opens it in place (capture: before the row's verbs,
    // a link in its words, a door item's jump — nothing inside a folded row answers or leaves)
    const unfold = (ev) => {
      if (!card.classList.contains('cn-fold')) return false;
      ev.stopPropagation(); ev.preventDefault();
      this.openCard(card.dataset.item, { keys: ev.type === 'keydown' });
      return true;
    };
    // …and what an open MOVED under the pointer (round 4, #1: the reveal at the bottom edge; a keyboard open's focus) answers
    // nothing for ARM_MS — a double click's second press lands where the first opened the row (the press arm's law)
    card.addEventListener('click', (ev) => {
      if (unfold(ev) || card._openedAt == null || !ev.target.closest('button')) return;
      if (pressVerdict({ since: card._openedAt, now: performance.now() }).ok) { card._openedAt = null; return; }
      ev.stopPropagation(); ev.preventDefault();
      showToast(t('That button moved under the pointer just now — read it, then press it again'));
    }, { capture: true });
    card.addEventListener('keydown', (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && !ev.isComposing) unfold(ev); }, { capture: true });
    // THE verbs: the panel's row wiring (rowClick({mini: true}) — the tray's routes), one card = one root
    this.app.foryouRows?.wire(card, { close: () => {} });
    card.addEventListener('click', (ev) => {
      if (!ev.target.closest('.cn-line')) return;
      this.app.openInbox?.({ itemId: e.item.id }); // a quiet record opens the item whole in the For-you window
    });
    // a box KEPT on an answered card (round 3, #4) folds when the person leaves it — through the panel's ONE exit (foldBox:
    // its text a draft, `ut-box-left` → this module's next pass), as Esc, a sent reply and the fold verb do (round 4, #2)
    card.addEventListener('focusout', () => setTimeout(() => {
      if (!card.classList.contains('cn-done')) return;
      const box = card.querySelector('.ut-reply');
      if (!box || box.contains(document.activeElement) || !document.hasFocus()) return;
      this.app.foryouRows?.fold?.(box);
    }, 0));
    return card;
  }

  /** Bring `card` to `e`: an open card = its head + THE row (reconciled — a reply box on it survives); resolved = one line. */
  _patch(card, e) {
    const kind = e.kind || 'check';
    card.className = `cn-card ${e.resolved ? 'cn-done' : 'cn-open'}`;
    card.dataset.kind = kind;
    card.dataset.at = String(Number(e.item.createdAt) || 0);
    card._item = e.item; // the copy it draws — a kept card is drawn from it once the snapshot's tail no longer carries it
    const model = inboxModel(this.app);
    if (e.resolved) {
      const words = model.wordsOf(e.item);
      // lane wake-approve-card: a decision only a person's click makes says WHO and WHEN — «approved by you · 09:41» (the
      // tray row's words, decidedStamp); every other record keeps «approved · 2 min ago»
      const stamp = decidedStamp(e.item, { t });
      const rw = recordTail(e.item, t);   // r5176 (4): the agent's receipt, not on disk / not queued — said, and it redraws the line; B-574d: a standing half that was not saved
      const sig = `done\u0000${e.item.status}\u0000${e.item.resolvedBy || ''}\u0000${stamp ? stamp.text : ''}\u0000${words}\u0000${rw}`;   // r6: a grant's life (ended / revoked) redraws the line
      const verb = stamp ? stamp.verb : settledWords(e.item, t, kind);
      const ago = stamp ? stamp.time : agoText(e.item.resolvedAt || e.item.createdAt, t);
      const code = endCodeOf(e.item); // r8: an end this client cannot classify — «outcome unknown · <code>», never «done»
      const line = `<span class="cn-line-mark" aria-hidden="true">${code ? '?' : e.item.status === 'dismissed' || (stamp && stamp.denied) ? '✕' : '✓'}</span><span class="cn-line-verb">${escHtml(verb + (rw ? ` · ${rw}` : ''))}</span>${code ? ` · <code class="ut-end-code">${escHtml(code)}</code>` : ''}<span class="cn-line-ago"> · ${escHtml(ago)}</span><span class="cn-line-words"> — ${escHtml(words)}</span>`;
      // THE row's keep rule (round 3, #4 — an answer from another client wiped the lines being typed here): a box in use
      // stays — the quiet line above it, the row resolved AROUND it (patchRow keeps a box in use); it folds on leaving
      const rows = card.querySelector(':scope > .cn-rows');
      if (rows && boxInUse(rows.querySelector('.ut-reply'))) {
        card.classList.add('cn-kept'); // its record never folds into a run under the typist (chat-view.js's fold rule)
        card.querySelector(':scope > .cn-head')?.remove();
        let btn = card.querySelector(':scope > .cn-line');
        if (!btn) { btn = document.createElement('button'); btn.type = 'button'; btn.className = 'cn-line'; btn.title = t('Open in the For-you window'); card.prepend(btn); }
        if (btn.dataset.sig !== sig + ago) { btn.dataset.sig = sig + ago; btn.innerHTML = line; }
        this.app.foryouRows?.reconcile(rows, [{ item: e.item, resolved: true }]);
        delete card.dataset.sig; // the quiet line alone is drawn once the box is gone
        return;
      }
      if (card.dataset.sig !== sig || card.dataset.ago !== ago) {
        this.app.foryouRows?.stash?.(card); // what was typed is a draft before the card's words are replaced
        card.dataset.sig = sig; card.dataset.ago = ago;
        card.innerHTML = `<button type="button" class="cn-line" title="${escHtml(t('Open in the For-you window'))}">${line}</button>`;
      }
      return;
    }
    // lane wake-approve-card: a viewer who may NOT decide (decisionCard's 'waiting-owner' — no role has it today, the
    // registry's VIEWERS) reads who decides, the item's words, and NO verb: never the row (its buttons)
    const dc = decisionCard(e.item, { role: this._role(), t });
    if (dc.state === 'waiting-owner') {
      const words = model.wordsOf(e.item);
      card.classList.add('cn-wait');
      if (card.dataset.sig !== `wait\u0000${words}`) {
        this.app.foryouRows?.stash?.(card);
        card.dataset.sig = `wait\u0000${words}`;
        card.innerHTML = `<div class="cn-head"><span class="cn-icon" aria-hidden="true">${UI_ICONS.inbox}</span><span class="cn-head-words">${escHtml(dc.waiting)}</span></div><div class="cn-wait-words">${escHtml(words)}</div>`;
      }
      return;
    }
    if (card.dataset.sig && card.dataset.sig.startsWith('wait\u0000')) { delete card.dataset.sig; card.replaceChildren(); }
    let head = card.querySelector(':scope > .cn-head');
    let rows = card.querySelector(':scope > .cn-rows');
    card.querySelector(':scope > .cn-line')?.remove(); // a quiet line (a reopen; a card kept for its box) leaves — the row stays
    if (!rows) {
      card.replaceChildren();
      rows = document.createElement('div'); rows.className = 'cn-rows';
      card.append(rows);
      head = null;
    }
    if (!head) { head = document.createElement('div'); head.className = 'cn-head'; card.prepend(head); }
    const hw = t('Waiting for you — {what}', { what: t(KIND_WORDS[kind] || KIND_WORDS.check) });
    if (head.dataset.words !== hw) {
      head.dataset.words = hw;
      head.innerHTML = `<span class="cn-icon" aria-hidden="true">${UI_ICONS.inbox}</span><span class="cn-head-words">${escHtml(hw)}</span><span class="cn-head-also">${escHtml(t('also in For you'))}</span>`;
    }
    this.app.foryouRows?.reconcile(rows, [{ item: e.item }]);
    // THE ACCORDION: folded = the row's question + « · age», the whole row one button (style.css / chat.css .cn-fold); open =
    // the row whole (.ut-open — the tray's own open state). A reply box in use is never folded under the typist.
    const fold = !!e.fold && !boxInUse(card.querySelector('.ut-reply'));
    card.classList.toggle('cn-fold', fold);
    const row = rows.querySelector(':scope > .ut-item');
    if (row) {
      row.classList.toggle('ut-open', !fold);
      if (fold) { row.setAttribute('role', 'button'); row.tabIndex = 0; row.setAttribute('aria-expanded', 'false'); row.title = t('Open it here'); }
      else if (row.getAttribute('role') === 'button') { row.removeAttribute('role'); row.removeAttribute('tabindex'); row.removeAttribute('aria-expanded'); row.removeAttribute('title'); }
    }
  }

  /** THE ACCORDION's open: `id`'s card opens in place and the open one folds — the tapped row's TEXT LINE stays where the
   *  pointer is (a card above it folding would pull it up; round 4, #1: the head and the padding the open adds grow ABOVE
   *  it — holding the card's box dropped the line ~25 px), on a pinned view too (round 3, #2: the view's bottom-follow chain
   *  cancelled through its own door). THEN THE ANSWERS (round 4, #1): the opened card's lowest verb left below the list's
   *  bottom is brought inside by the MINIMUM scroll — the line moves up by that much, never past the list's top (round 5, #2:
   *  capped as the keyboard's — a card taller than the list shows its question first, the person scrolls to its verbs) — and
   *  what moved under the pointer answers nothing for ARM_MS (the press arm refuses a moved Allow; this card refuses every
   *  verb of its own), keyed on the MEASURED landing (round 5, #1: the line read again after the scroll — a hold the list
   *  could not honour moved the chips under the pointer while the plan said nothing moved). Opened from the KEYBOARD (`keys`)
   *  no pointer is held: the card is brought whole into view and the focus moves to its first answer. */
  openCard(id, { keys = false } = {}) {
    const view = this.view, list = view._messageList;
    const at = () => list && [...list.querySelectorAll(':scope > * > .cn-cards > .cn-card')].find((c) => c.dataset.item === id);
    const was = at(), before = lineOf(was)?.getBoundingClientRect().top, row = was?.getBoundingClientRect(); // the line, the row pressed
    // a READER act, stamped as it starts — its stamp alone (_noteTailPress), THE RULE deciding the rest where the open
    // lands (below — lane needs-card-tail r9); the view's own door cancels a bottom-follow chain already running (round 3,
    // #2 — the pinned view's chain wrote scrollTop = scrollHeight one frame after the hold), and the pass below starts none
    view._noteTailPress?.('needsOpen');
    view._cancelForcedScroll?.('needsOpen');
    this._slot = id;
    this.render({ hold: true });
    const el = at();
    if (!el || !list) return;
    const lr = list.getBoundingClientRect(), line = lineOf(el);
    const shift = before == null ? 0 : line.getBoundingClientRect().top - before;
    const rc = el.getBoundingClientRect();
    const top = rc.top - shift, bottom = rc.bottom - shift; // where it lands once the line is held
    let reveal = 0;
    if (keys) {
      if (bottom > lr.bottom) reveal = Math.min(bottom - lr.bottom, Math.max(0, top - lr.top));
      else if (top < lr.top) reveal = top - lr.top;
    } else {
      const verbs = [...el.querySelectorAll(':scope > .cn-rows :is(button, textarea)')].filter((b) => b.getClientRects().length);
      const low = verbs.length ? Math.max(...verbs.map((b) => b.getBoundingClientRect().bottom)) - shift : bottom;
      const lineTop = line.getBoundingClientRect().top - shift; // where the held line lands — the reveal never takes it past the list's top
      if (low > lr.bottom) reveal = Math.min(Math.ceil(low - lr.bottom), Math.max(0, Math.floor(lineTop - lr.top)));
    }
    const move = view._toListPx(shift + reveal);   // THE ZOOM UNITS (主开发 r5703/r5808): a rect difference reaches the list's layout px through its door
    // how far the list can still go down, measured to its CONTENT's end (round 5: a list its content does not fill has a
    // scrollHeight of its own height — the room borrowed there fell short and the line dropped by the head). A hold that
    // misses ABOVE (scrollTop clamped at 0) stays missed — and is measured just below
    const tail = list.lastElementChild, pad = parseFloat(getComputedStyle(list).paddingBottom) || 0;
    const end = tail ? view._toListPx(tail.getBoundingClientRect().bottom - lr.top) - list.clientTop + list.scrollTop + pad : list.scrollHeight;   // the rect's part in layout px, as the rest
    view._ownWrite?.();   // the write below is the page's own way, not the wheel's (chat-view.js _overNotch)
    const room = Math.min(list.scrollHeight, end) - list.clientHeight - list.scrollTop;
    if (move > room + 1) this._lend(list, Math.ceil(move - room), el);
    if (Math.abs(move) > 1) list.scrollTop += move;
    if (this._lent) this._ownRoom(el); // the room now holds THIS line (and what it no longer needs goes: _roomCheck)
    // WHAT MOVED IS MEASURED (round 5, #1): the line where it LANDED, against where the pointer pressed — and any verb of the
    // card now inside the row that was pressed; either ⇒ its verbs answer nothing for ARM_MS (a keyboard open: always)
    const landed = line.getBoundingClientRect().top;
    const under = row && [...el.querySelectorAll('button')].some((b) => { const r = b.getBoundingClientRect(); return r.width && r.bottom > row.top && r.top < row.bottom && r.right > row.left && r.left < row.right; });
    if (keys || before == null || Math.abs(landed - before) > 1 || under) el._openedAt = performance.now();
    // THE PIN FOLLOWS THE LANDING HONESTLY (the chat's own law — PINNED ⇔ AT THE LIVE TAIL, < 50 px; the run bar's landing
    // keeps it the same way, inc-mvl02dkn-gop0): an open that leaves the view off the live tail (the card grown below the
    // edge) is a reader's position; one that leaves it AT the tail (the line held by the borrowed room) stays a tail. THE
    // RESUME REPAIR FOLLOWS IT THE SAME WAY (THE RULE, lane needs-card-tail r9 — a press that KEEPS the tail never ends it,
    // one that LEAVES the tail does): an open off the tail is a navigation (_noteUserNav ends the repair); one at the tail
    // is its stamp alone — r8 and every tree before ended the repair at every open, and a card opened at the tail within
    // 2.8 s of the window being shown again was stranded 3637 px up by the resume's own displacement
    const atTail = view._atLiveTail ? view._atLiveTail(list.scrollTop, list.scrollHeight, list.clientHeight) : list.scrollHeight - list.scrollTop - list.clientHeight <= 1;
    if (!atTail) { view._noteUserNav?.('needsOpen'); if (view._pinned) view._setPinned?.(false, 'needsOpen'); }
    this.app.foryouRows?.arm?.(list);
    if (keys) el.querySelector('.ut-opt:not(:disabled), .ut-actions > button:not(:disabled)')?.focus({ preventScroll: true });
  }

  /** THE ONE LANDING (lane needs-card-tail — R2: the chip's rows, r10: the attention dock's question; R5: every For-you
   *  door to this conversation, the owner 2026-10-28: «inbox点消息跳转会对话的时候，可以考虑直接跳转到对应的上下文»): `x` = an
   *  item (or its id), landed at the record that filed it, opened, flashed:
   *   ① its card where it stands now (at its record) → opened, the others folded;
   *   ② its record on screen with no card (a notice, an answered item out of the quiet tail) → that record;
   *   ③ its record ABOVE what is loaded → the history read upward to the filing (PURE placementOf over each page, `_anchorIndex`)
   *     and the window loaded there (jumpToIndex — the road S1's waiting chip takes), then ① / ②; above the LIST, where the file goes
   *     on (r16806): by the file's lines (_anchorLine), its page drawn round the record's own line (the jump a search hit takes);
   *   ④ no record at all (an OPEN card filed before the conversation's first record — a fact of THIS read) → the END (the live end
   *     loaded first), and it is SAID there (r10: the flow is history — r1–r9 docked it at the end; it waits in the attention dock
   *     and in For you, never in the transcript).
   *  LOOKED FOR BEFORE ANYTHING MOVES (主开发 r16806): the reads of ③ draw nothing, a page drawn by its lines included, and the view jumps
   *  only to a record that was found. Not found (unknown, a read that failed, an answered item with no record): the reader stays where
   *  they are, and it is said — before it, every such press took them to the newest message with no word.
   *  A press is intent (the view's door, _noteUserNav): no resume re-tail or bottom-follow overrules it — and nothing but a
   *  press calls it (a broadcast never moves a reader).
   *  THE DISPLACEMENT LAW (r2 — a slow read upward finished after a newer press and dragged the view to the stale target):
   *  every landing carries a generation; a newer landing, the reader's own move (a wheel, a key, a drag, the minimap, a
   *  search, a jump) or the view's dispose cancels it — its read may finish, its jump never fires. `since` = a door's press
   *  time: a move made while its window opened cancels it the same way. EVERY ROAD obeys it (r3 — the tail road's
   *  jumpToBottom took no `stale`: an older press's tail fetch replaced the window a newer press had landed in): both jumps
   *  take `{land, stale}` and ask `stale` before the window is replaced; every await is followed by the same guard.
   *  A RECORD THE READ FINDS IN THE WINDOW IS A HIT (r3 — a window ending inside the skew margin of the filing could not
   *  place the card alone; the read past it proved the record, and the landing said «not drawn» and took the tail): the card
   *  stands at that record (`_filed`). A FAILED SHOW LEAVES NO MARK (r3): a target with no box is said («the record is not
   *  drawn»), the reader left where they are, the pin kept. THE PROOF TRAVELS WITH THE LANDING (r4 — here()'s own pass pruned
   *  the proof of anything it does not list, a notice or an answered ask past the resolved tail, and the hit took the tail
   *  road): here() reads the record the read found directly, and the pass never prunes the newest landing's filing; the
   *  proof is the FILING's (id + createdAt — a re-filed ask was placed at its old filing's record). A road that fails moves
   *  nothing (r4): a page that could not be read is said by the jump and ends the landing (no tail road after it, no
   *  scroll, no pick kept); a show that fails after a jump rebuilt the window puts back what the jump changed, on both of ③'s
   *  roads (④ is taken for a proven «no record» alone since r16806: there is nothing to show there): a pinned reader at the
   *  live tail again, any other at the record they were reading — a record inside a run they had opened, its run opened
   *  again (r5: the rebuilt window folds every run; the record had no box and nothing was put back), else its run's fold
   *  line, else the nearest drawn record. THE ONE ROAD THAT DOES NOT PUT BACK is a teleported reader's (a seek slab has no
   *  index space to return to): the window the jump loaded stays, and the toast says the record is not drawn. The
   *  accordion's slot moves only for a show that lands (_show). → 'card' | 'record' | 'end' | null */
  async land(x, { since = null, again = false } = {}) {
    const view = this.view;
    if (view._disposed || !view._messageList) return null;
    const model = inboxModel(this.app), todos = model.todos || { open: [], resolved: [] };
    const id = typeof x === 'string' ? x : x && x.id;
    const item = [...(todos.open || []), ...(todos.resolved || [])].find((i) => i && i.id === id) || (x && typeof x === 'object' ? x : null);
    if (!item) return null;
    if (since != null && view._navigatedSince?.(since)) return null;
    const gen = this._landGen = (this._landGen || 0) + 1;
    const filing = this._flying = filingOf(item);
    // THE PRESS, stamped as it starts — its stamp alone (THE RULE, lane needs-card-tail r9): a landing keeps the tail until
    // it leaves it, and every road that leaves stamps its own navigation as it starts (jumpToIndex / jumpToBottom's first
    // line, _show's 'jumpToAsk'), which ends the resume repair there; a landing whose read is out, one that ends at the
    // live end ('end') and one that moves nothing (said, a page that could not be read) end none of it — r8 and every
    // tree before ran the whole _noteUserNav here: a chip pressed within 2.8 s of the window being shown again left the
    // window to the resume's own displacement while its read was out (3637 px up, for good when the landing moved nothing)
    view._noteTailPress?.('needsLand');
    let mark = Date.now();
    // the reader's own act since this landing's mark ends it — the view's ONE question for every hold (chat-view _readerActedSince,
    // B-43f3 / r2579: its put-back hold below was fought by a scrollbar drag, whose scrolls the hold's guard leaves unstamped)
    const gone = () => gen !== this._landGen || !!view._disposed || !!view._readerActedSince?.(mark);
    const ours = (p) => { mark = Date.now(); return p; }; // this landing's own jump stamps the view's navigation as it starts
    const keys = this.keys() || [];
    const isCard = item.status === 'open' && needsOf([item], keys).length > 0;
    let missed = false; // a target found with no box (r3: said once, nothing moved)
    let proved = null;  // the record THIS landing's read found (r4: read directly, never through a map the pass may prune)
    const show = (el) => { if (this._show(el)) { view._leftBy = null; return true; } if (el && el.isConnected) missed = true; return false; };
    const said = () => { showToast(t('The record that filed it is not drawn in this chat'), { type: 'info' }); view._doorMissed?.(); return null; };
    // ① / ② what is loaded — a record drawn as nothing stands for the nearest drawn record after it (r2); the record a read
    //   proved stands for itself (r3)
    const here = () => {
      this.render({ hold: true });
      const card = this._cardOf(item.id);
      if (card) return show(card) ? 'card' : null;
      const rows = this._records();
      const atEnd = !view._teleported && !(view._windowEnd < view._total);
      const p = placementOf(item, rows, { resolved: true, more: !atEnd });
      const known = proved != null && rows.some((r) => r && r.id === proved) ? proved : this._knownAt(item, rows);
      const at = drawnAt(rows, p.at != null ? p.at : known, (rid) => this._onScreen(rid));
      return at != null && show(view._elements.get(at)) ? 'record' : null;
    };
    // what a jump changes, to put back when the show after it fails: the pin, else the record the reader was reading
    const backOf = () => {
      let line = null;
      if (!view._pinned) try { line = this._readerLine(); } catch { } // (a layout that cannot be read: nothing to put back)
      const rid = line ? line.el.dataset.msgId : null;
      const k = rid != null ? this._records().findIndex((r) => r.id === rid) : -1;
      return { pinned: !!view._pinned, idx: k >= 0 ? (view._windowStart || 0) + k : null, id: rid, top: line ? line.top : null, rec: k >= 0 ? (view._messages || []).find((m) => m.id === rid) || null : null };
    };
    const putBack = async (b) => {
      if (b.pinned) { await ours(view.jumpToBottom?.({ user: false, stale: gone })); return; }
      if (b.idx == null || typeof view.jumpToIndex !== 'function') return;
      const land = (byLine = null) => { // `byLine`: the card, drawn by its line of the file (the list let go of its place meanwhile: E8 cut (ii))
        if (gone() || b.id == null) return;
        // the rebuilt window folds every run (r5): the record the reader read inside a run they had opened opens it again;
        // still not drawn — its run's fold line stands where the record stood, else the nearest drawn record
        const boxed = (rid) => { const e = byLine && rid === b.id ? byLine : view._elements.get(rid); return !!e && e.isConnected && e.getClientRects().length > 0; };
        let el = byLine || view._elements.get(b.id) || null;
        if (el && !boxed(b.id)) view.revealRecord?.(el);
        if (el && !boxed(b.id)) {
          const fold = view._runs?.find((r) => r.members?.includes(el))?.header, at = drawnAt(this._records(), b.id, boxed);
          el = fold && fold.isConnected && fold.getClientRects().length ? fold : at != null ? view._elements.get(at) : null;
        }
        if (!el) return;
        const d = el.getBoundingClientRect().top - b.top;
        if (Math.abs(d) >= 1) { view._traceExpect?.('needsPutBack'); view._messageList.scrollTop += view._toListPx(d); }   // THE ZOOM UNITS (主开发 r5703/r5808): through the list's door
        // B-43f3: …and HELD there while the rebuilt window's heights resolve (a row above the reading place measured late moved the
        // reader off the record after this one shot: «at 121 where they read it at 63»); the person's own act lets go at once
        view._holdReaderTop?.(el, b.top, { stop: gone });
      };
      const older = async () => {
        const el = Number.isInteger(b.rec?.srcLine) && b.id != null ? await view.jumpToFileMatch?.({ id: b.id, line: b.rec.srcLine, ts: Number(b.rec.ts) || 0, file: view._gapMapFile || null, stale: gone }) : null;
        if (el) land(el);
        return !!el;
      };
      await ours(view.jumpToIndex(b.idx, { stale: gone, land: () => land(), older }));
    };
    const now = here();
    if (now) return now;
    // pressed again on the page its record was read to: the record is on screen, though that page stands in no index (here() reads none)
    const drawn = view._teleported && this._lineHit?.filing === filing ? view._searchCardEl?.(this._lineHit.id, this._lineHit) : null;
    if (drawn && show(drawn)) { if (isCard) this._dockMark(); return 'record'; }
    if (missed) return said();
    // how ③'s reads ended: `failed` = a part was not read, and what is not known then is said as that; `crossed` = the conversation was drawn
    // anew under them, and the press is made once more over what stands now
    const read = { failed: false, crossed: false, probe: null, redraws: view._gapRedraws || 0 };
    const unfound = () => { if (isCard) this._dockMark(); if (!read.failed) return said(); showToast(t('Couldn\'t load that part of the conversation'), { type: 'info' }); view._doorMissed?.(); return null; };
    const relook = () => { if (!again) return this.land(item, { again: true }); read.failed = true; return unfound(); };
    /** → what the landing ends with; `last` false (the line the item's own row names): undefined where that line's page holds no card of it, and the search goes on */
    const byLine = async (hit, last = true) => {
      const back = view._teleported ? null : backOf(); // what the reader had before the jump that rebuilds the window (a page drawn by its lines has no index to go back to)
      view._noteUserNav?.('jumpToAsk'); // stamped as the jump starts, as every press that jumps by a line
      const asked = { ...hit, stale: gone, again: () => this.land(item) }, got = await ours(view.jumpToFileMatch(asked)); // (`asked.line`: a record the file holds twice is shown at the place the list has, row B-54e3)
      if (gone()) return null;
      const el = got && !last && hit.id != null && !view._searchCardEl(hit.id) ? null : got; // (the jump takes the card nearest the line where its page holds none of that name)
      if (!el) {
        const miss = got ? null : view._jumpMiss;
        if (miss === 'crossed') return relook();
        if (!got && (view._lastTeleportRefused || miss === 'read')) return null; // a file that moved, a page that could not be read: said by the jump, nothing moved
        if (!got) view._jumpMiss = null; // said here (the Retry of an earlier jump's row would say it once more)
        if (back && !miss) await putBack(back); // its page was drawn, and no card of it is the record's
        return gone() ? null : last ? unfound() : undefined;
      }
      this._lineHit = { ...hit, line: asked.line, filing };
      if (show(el)) { if (isCard) this._dockMark(); return 'record'; } // (no card stands on a page read by its lines: an open one is answered in the strip)
      if (back) await putBack(back);
      return gone() ? null : unfound();
    };
    // a waiting question whose row names its line and no place in the list (none, or −1): that line first, and nothing is searched where it holds the card
    const ask = item.action?.requestId != null ? (view._pendingAsks || []).find((a) => a && String(a.requestId) === String(item.action.requestId)) : null;
    if (ask && Number.isInteger(ask.line) && (ask.msgIndex == null || ask.msgIndex < 0) && typeof view.jumpToFileMatch === 'function') {
      const there = await byLine({ id: ask.msgId || null, line: ask.line, ts: Number(ask.at) || Number(item.createdAt) || 0, file: '' }, false); // (the hub says the line of the file as it stands now, which the map may not be of: no mark)
      if (there !== undefined) return there;
    }
    // ③ its record outside what is loaded: the history read TOWARD it — up or down (r2: only upward, and an ask filed BELOW
    //   a window loaded mid-history was called «no record») — and the window loaded there (jumpToIndex, S1's road)
    // WHAT THE LIST SAYS IS SAID OF THE LIST (主开发 r16782): a conversation longer than its loaded part begins above it, and what was asked there has its
    // record there: looked for by the file's lines. −1 stands only where the file's own first line was read (_listFromFirst, PURE filingLine)
    let idx = null, rec = null, hit = null;
    const endLoad = view._beginHistoryLoad?.(t('Jumping to that point in the conversation…')); // one row for all that is read, till the jump
    try {
      // what lies above the list is not known: asked once more BESIDE the list's reading, which ends when the map comes and says so (a machine that does not answer holds up no record the list has)
      if (view._gapProbeFailed) read.probe = Promise.resolve(view._mapAsked?.()).catch(() => { });
      if (!gone() && view._canPaginate !== false && typeof view.jumpToIndex === 'function' && !this._aboveList(item)) idx = await this._anchorIndex(item, (r) => { rec = r; }, read, gone);
      if (!gone() && idx == null && !read.crossed) {
        const at = await this._anchorLine(item, gone, read);
        if (at === -1) { idx = -1; read.failed = false; } else hit = at; // (−1 is a proof: a page of the list that failed before it takes nothing from it)
      }
    } finally { endLoad?.(); }
    if (gone()) return null;
    if (read.crossed) return relook();
    if (hit) return byLine(hit);
    if (rec && idx >= 0) { proved = rec.id; (this._filed || (this._filed = new Map())).set(filing, rec.id); }
    if (rec && !view._teleported && this._records().some((r) => r.id === rec.id)) { // in the window: a hit, never «not drawn» (r3)
      const t2 = here();
      if (t2) return t2;
      if (missed) return said();
    } else if (idx != null && idx >= 0) {
      let landed = null;
      const back = view._teleported ? null : backOf(), list = view._residentGen;
      const moved = await ours(view.jumpToIndex(idx, { land: () => { if (!gone()) landed = here(); }, stale: gone, id: rec ? rec.id : null, again: () => this.land(item), older: () => null }));
      if (landed) return landed;
      if (gone()) return null;
      if (moved === null || view._residentGen !== list) return relook(); // the list was read again since: that place holds another record now (or it let go of that place: its lines are read)
      if (moved === false) return null; // (a page that could not be read: said by the jump, nothing moved — r4)
      if (back) await putBack(back); // the jump rebuilt the window, the show failed: put back (r4)
      return gone() ? null : missed ? said() : unfound();
    }
    if (idx !== -1 || !isCard) return unfound();
    // ④ an open card with no record (−1: filed before the conversation's first record — a fact of THIS read): the END (the live end
    //   loaded first), and it is SAID there (r10 — the flow is history: r1–r9 docked it at the end; it waits in the attention dock
    //   and in For you, never in the transcript)
    const tail = () => here();
    // r11 (the r10 acceptance — a read that came back unknown landed at the live end SILENTLY; r6 docked and flashed the card
    // there): an open card that ends at the live end with no card drawn MARKS THE DOCK, where it waits (_dockMark: the strip
    // flashes once, its count in the attention fill) — never silent; one filed before the record was kept is also SAID
    // r15 (the r14 acceptance): the words say what the strip offers — a run ask whose facts are too long for it answers there with
    // Allow once / Deny only (user-todos-row stripWithholds), «Always» and the hosts it sends to are its card's, in For you (r16)
    const atEndSaid = () => { if (isCard) this._dockMark(); if (isCard && idx === -1) showToast(stripWithholds(item).length ? t('Asked before this conversation\'s record was kept — there is no card for it in the chat; the strip above the message box offers Allow once and Deny — «Always» and the hosts it sends to are on its card in For you') : t('Asked before this conversation\'s record was kept — there is no card for it in the chat; answer it in the strip above the message box or in For you'), { type: 'info' }); return 'end'; };
    let tried = false;
    if (view._teleported || view._windowEnd < view._total) {
      let landed = null;
      const moved = await ours(view.jumpToBottom?.({ land: () => { if (gone()) return false; tried = true; landed = tail(); return !!landed; }, stale: gone }));
      if (landed) return landed;
      if (gone() || moved === false) return null; // a tail that could not be read: said ONCE by the jump — no scroll, no pick (r4)
    }
    if (!tried) { const t4 = tail(); if (t4) return t4; }
    if (missed) return said();
    view._scrollToBottom?.();
    return atEndSaid();
  }

  /** THE DOCK MARKED (lane needs-card-tail r11): a landing that ends at the live end for an open card it could draw nowhere says
   *  where the card waits — the attention dock flashes once and its count wears the attention fill while it does (the product's
   *  ask flash, the strip's own). → whether a dock was there to mark */
  _dockMark() {
    const dock = this.view._attnDock;
    if (!dock || dock.hidden || !dock.isConnected) return false;
    dock.classList.remove('cad-mark'); void dock.offsetWidth; dock.classList.add('cad-mark');
    clearTimeout(this._dockMarkT); this._dockMarkT = setTimeout(() => dock.classList.remove('cad-mark'), 1800);
    return true;
  }

  /** Land `el` whole (fit) and flash it once — the product's attention flash (S1's jump); a card first takes the open slot. */
  _show(el) {
    const view = this.view;
    if (!el || !el.isConnected) return false;
    const host = el.closest('.chat-msg');
    // A LANDING UNFOLDS WHAT IT LANDS ON (r2 — a resolved ask's record sat in a closed run, display:none, and the list ran to
    // scrollTop 0): the run that holds it opened; a target with no box is never landed on — and A FAILED SHOW LEAVES NO MARK
    // (r3 — it stamped the view's navigation and unpinned before this check: the landing's own gone() read the stamp as the
    // reader's move, said nothing, docked nothing, and a pinned reader stopped following the tail): the press is stamped and
    // the pin let go only for a show that lands
    if (host && !host.getClientRects().length) view.revealRecord?.(host);
    if (!el.getClientRects().length) return false;
    if (el.classList.contains('cn-fold')) { this._slot = el.dataset.item; this.render({ hold: true }); } // the landed card takes the open slot (the accordion; the card is patched in place)
    view._noteUserNav?.('jumpToAsk');
    view._setPinned(false, 'jumpToAsk');
    if (host) host.style.contentVisibility = 'visible';
    view._scrollElStable ? view._scrollElStable(el, { fit: true }) : el.scrollIntoView({ block: 'center' });
    el.classList.remove('chat-ask-flash'); void el.offsetWidth; el.classList.add('chat-ask-flash');
    setTimeout(() => el.classList.remove('chat-ask-flash'), 1800);
    return true;
  }

  /** THE LANDING's read: the history outside the loaded window, toward the filing — up or down — through the view's own page
   *  read (the road its paging takes) → the server index of the record that filed `item`, -1 = none (the conversation's
   *  first record is after it), null = unknown (PURE filingIndex); `onHit(row)` = the record it names (r3: a hit inside the
   *  window lands there by its id). The first record of the hub's LIST is the conversation's own only where the hub says so at
   *  this press (chat-view-seek _listFromFirst), and no card of it says that an earlier part is not here (r16806). The page's map may come while
   *  the list is read: the walk ends there where it says that the filing lies above the list (_aboveList). `read` = how it ended (land);
   *  `stale` = the landing is over (the reader left, a newer press): no further page is asked. */
  async _anchorIndex(item, onHit = null, read = {}, stale = () => false) {
    const view = this.view, cutOff = (msgs) => (msgs || []).some((m) => m?.content?.[0]?.say === 'earlier-not-here');
    if (typeof view._fetchMessages !== 'function') return null;
    let cut = cutOff(view._messages);
    const fromFirst = async () => !cut && await view._listFromFirst?.();
    const readPage = async (offset, limit) => {
      let page;
      if (stale()) throw new Error('the landing is over');
      if (this._aboveList(item)) throw new Error('above the list');
      try { page = await view._fetchMessages(offset, limit); } catch (e) { if (e?.code !== HISTORY_FLOOR) read[e?.code === 'resident-moved' ? 'crossed' : 'failed'] = true; throw e; } // (the list let go of that part: nothing failed, and its lines are read next)
      cut = cut || cutOff(page.messages);
      if (view._disposed) throw new Error('the view is gone');
      return { rows: page.messages.map(leanRecord), at: page.at };
    };
    let start = view._windowStart || 0, end = Number.isFinite(view._windowEnd) ? view._windowEnd : null, rows = null;
    if (view._teleported) { // a page drawn by its lines stands in no index: the list is read from its end, and the page stays on screen
      const total = Number(view._total) || 0;
      if (!(total > 0)) return null;
      start = Math.max(view._floorAt(), total - 200);
      try { ({ rows, at: start } = await readPage(start, total - start)); } catch { return null; }
      end = start + rows.length;
    }
    return filingIndex(item, readPage, { first: view._floorAt(), start, end, total: Number.isFinite(view._total) ? view._total : null, rows: rows || this._records(), onHit, fromFirst });
  }

  /** Does `item`'s record lie above the hub's LIST, by the file's own map: the first turn begun after it stands before the line that list
   *  begins at? The list is not walked then (sixty pages of it name nothing). Nothing is read for it; not known = no: a program or a machine
   *  whose list has no stamp of its first line is told where a list read NOW would begin (`stamped`), and the one the hub holds begins higher up. */
  _aboveList(item) {
    const view = this.view, from = view._historyFloor ? view._historyFloor.line : view._gapBounds?.stamped ? view._gapBounds.tailStartLine : null;
    return view._gapMinimapActive === true && !view._historyNotShown && Number.isInteger(from) && turnSpan(item, view._chatMinimap?.fileTurns?.()).next <= from;
  }

  /** …and by the file's lines (PURE filingLine), where the list does not hold it or could not be read so far: → { id, line, ts, file }, the
   *  record's place in the file; −1 = the file's first line was read and the filing lies before it; null = unknown: a read that failed, a
   *  file the hub holds whole (it has no lines beside its list), a history kept back that is on its way (the list is the program's own
   *  output till then). Nothing is drawn; `stale` = the landing is over: no further page is asked. A file that was replaced since the map was
   *  drawn (its lines are the old one's): the map is asked again over itself, once, and the reading begins again. `read` = how it ended (land):
   *  no map, and the conversation was drawn anew since the press = `crossed` (nothing was looked at in what stands now). */
  async _anchorLine(item, stale = () => false, read = {}) {
    const view = this.view, newest = (rows) => (rows || []).reduce((m, r) => Math.max(m, Number(r && r.ts) || 0), 0);
    if (typeof view._readLines !== 'function' || view._historyNotShown) return null;
    await (read.probe || view._mapAsked?.());
    for (let tries = 0; ; tries++) {
      if (view._gapMinimapActive !== true) { if (view._gapProbeFailed) read.failed = true; else if ((view._gapRedraws || 0) !== read.redraws) read.crossed = true; return null; }
      const file = view._gapMapFile || null, turns = view._chatMinimap?.fileTurns?.();
      let moved = false, until = Math.max(newest(this._records()), Number(view._convoLastTs) || 0);
      // a page drawn by its lines holds none of the list's cards, and an item filed in the newest turn is past all the map knows: the list's last card is asked for
      if (view._teleported && !stale() && turnSpan(item, turns).next === Infinity) try { until = Math.max(until, newest((await view._fetchMessages(Math.max(view._floorAt(), (Number(view._total) || 0) - 1), 1)).messages)); } catch { read.failed = true; }
      const readLines = async (line, count) => {
        const p = stale() ? null : await view._readLines(line, count, file);
        if (p && !p.miss) return { from: p.from, to: p.to, rows: p.messages.map((m) => ({ ...leanRecord(m), line: m.srcLine })), holes: p.messages.some((m) => m?.content?.[0]?.say === 'earlier-not-here') };
        if (p?.miss === 'moved' && !tries) moved = true; else read[p?.miss === 'crossed' ? 'crossed' : 'failed'] = true;
        return null;
      };
      const hit = await filingLine(item, readLines, { turns, until, end: view._gapBounds?.totalLines, onCut: () => { read.failed = true; } });
      if (!moved) return hit && hit !== -1 ? { ...hit, file } : hit;
      await view._initGapMinimap?.({ press: true, mapOnly: true, again: true });
      await view._mapAsked?.(); // (another probe was out: that one is waited for)
    }
  }
}
