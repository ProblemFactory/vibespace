'use strict';
// MESSAGE WINDOW — the ordered card list every chat normalizer keeps, spelled
// ONCE (dc-twins, rv-harnesses M10). The claude / codex / acp managers were
// three copies of the same window arithmetic (23 methods, `_nextId` identical
// in all three, no shared base); each now extends this class and keeps ONLY
// its normalization: how a record becomes cards (`_feedRecord`), what a
// history rebuild closes (`_finishHistory`), its record key and its search
// text. The window side here never reads a harness id.
//
// Ids are content-derived (R0, three-tier design): `_currentRk` = the record
// key the subclass stamps before it mints cards, so a rebuild reproduces the
// same ids; `seq` only names creates outside any record context.
const { sliceTextWindow } = require('./text-window.js'); // PURE: the attach slab counted in text cards (perf lane A)
const { turnPreviewOf, COMPACT_PREVIEW, personRow } = require('./assistant-note.js'); // PURE (B-40f8): THE preview of a user turn (+ who wrote a row)
const { placeOf } = require('./queue-chips.js'); // PURE (lane midturn-order): where a queue chip's bubble is drawn
const { queueDroppedOf, putbackNotice } = require('./queue-putback.js'); // PURE (lane stop-refills-composer): Stop's put-back record + its toast facts
const { recordWeight } = require('./history-weight.js'); // PURE (主开发 r7044): the characters a record feeds — the loaded history's weight
const { factsOf } = require('./read-once.js'); // PURE (主开发 r16307): what a list that passes a record's second place over says of itself
const { cardSearchText } = require('./card-search-text.js'); // PURE (E5 unit 1): a card's searchable text — this search's and the disk search's ONE extractor

// lane cli-self-measure (ruling R8 — the founding requirement, 2026-03-22 item 7: an ordinary Claude Code update needs no
// update of VibeSpace): a record kind a build ADDED is counted ONCE per process per build through the local telemetry road —
// `cli-record-kind` for a build this release has no record table for (an ordinary update: the quiet chip, nothing else), or
// `cli-record-surprise` for a build it DOES register (a real surprise: the chip's hover says so). Never a card in the chat.
const _kindsCounted = new Set();

/** A walk over a list, IN SLICES: `steps` stops each STEP cards, and the loop is given back once `budgetMs` of work ran, and before the first of them (what is asked for has just been converted) */
const STEP = 64, turn = () => new Promise((r) => setImmediate(r));
async function sliced(steps, budgetMs = 25) {
  await turn();
  let t = Date.now();
  for (const _ of steps) if (Date.now() - t >= budgetMs) { await turn(); t = Date.now(); }
}

class MessageWindow {
  constructor(sessionId) {
    this.sessionId = sessionId;
    this.seq = 0; // rebuild belt only — ids no longer derive from it (R0)
    this._rkCounts = new Map(); // record-key → messages minted from it (id suffix discriminator)
    this._currentRk = null;
    this.messages = [];
    this.messageIndex = new Map(); // id → NormalizedMessage
    this.listeners = [];
    this.turnIndex = 0;
    // THE DELIVERY ORDER (lane midturn-order — the owner, 2026-11-07: «你能不能确保chatview里的顺序就是事件的实际顺序»): the
    // list is the order of events AS THE AGENT LIVED THEM. A person's message the agent has not read yet is AFLOAT — the
    // trailing block of `messages`, in the order sent; every other card is placed ABOVE that block (`_place`), and each
    // message leaves it where its fate puts it (`_landFloat`). Server-side facts: the wire says only where a card goes
    // (a `create` op's `before`, a `move` op) — a live view and a rebuild apply the same rules to the same records.
    this._afloat = [];
    this._floatFacts = new Map(); // id → {ended: a turn ended since it was drawn, ride: it rode a tool result, rideBefore: the first card after that}
    this._landedFloats = new Set(); // ids that took their place — never afloat again
    this._floatSeq = new Map();     // id → the order it first went afloat (the order sent): the block is kept in it (r3 m12)
    this._floatSeqN = 0;
    this._live = true;            // moves are said as ops (a history conversion: false)
    this._listFacts = null;       // while a list is converted: what it says of the places it passed over and of the answers to close (src/read-once.js listFacts), else null
    // THE WEIGHT OF WHAT THIS MANAGER WAS FED (主开发 r7044, src/history-weight.js): the characters of every record handed to
    // the two feed sites below, ONE number a manager. A rebuild swaps in a fresh manager, so the count is recomputed there by
    // construction; the memory census sums it over the live conversations (characters fed, never heap bytes).
    this.fedChars = 0;
    // HOW MANY INIT FRAMES IT HEARD, AND OF HOW MANY IT MADE A CARD (主开发 r18270: one that says what the one before it said makes none). Two counts the
    // memory census says each hour: a field of a coming program that is new in every frame would make a card of each again, and nothing else would tell.
    this.initsHeard = 0;
    this.initsCarded = 0;
    // E8 CUT (i) (主开发 r14499): THE CARDS TRIMMED FROM THIS LIST's HEAD IN THIS EPOCH — every POSITION this manager says (a create's
    // `at`, a move's `from`/`to`, `total`, a turn row's `startIdx`, a search hit's `index`, the offset of `slice`) counts from the epoch's
    // first card, so no position ever moves back when E8's trim drops cards from the head (same epoch, no frame). NOUGHT UNTIL A TRIM:
    // no code trims today — every position is the list index it was
    this._headCut = 0;
    // A LOAD's OWN TABLE (主开发 r18268), or null: which card was made of the record that begins at which byte { at, byte, cards, end }; and the lowest position whose card a page was handed (_noteByte, _handedOut)
    this._load = null;
    this._handedFrom = Infinity;
    // …AND ONE ROW OF EACH (src/history-rows.js; written by src/server/history-floor.js cutHead, by position: as many as `_headCut`), or null while none has left. In front of them, where the list begins inside its file, those of the
    // cards above that begin (its `base`: src/server/short-load.js). A rewind goes over them as over the list; a page's card finds its own by its name or its record (src/server/card-lines.js)
    this._leftRows = null;
  }
  /** a list index → its position in the epoch (E8 cut (i)) */
  posOf(i) { return this._headCut + i; }
  /** a position in the epoch → its list index (negative: trimmed from the head) */
  idxOf(pos) { return pos - this._headCut; }

  /** FNV-1a over a record's stable serialization → the `h:` record key every
   *  normalizer falls back to (deterministic for identical bytes). */
  static hashKey(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 0x01000193) >>> 0; }
    return 'h:' + h.toString(36) + ':' + str.length;
  }

  _nextId() {
    const rk = this._currentRk || ('s' + this.seq); // s-fallback: creates outside record context
    this.seq++;
    const n = this._rkCounts.get(rk) ?? this._countLeft(rk);
    this._rkCounts.set(rk, n + 1);
    return `${this.sessionId}:${rk}${n ? '.' + n : ''}`;
  }
  /** a card that nobody was handed is gone from the list that is read: its number, if it was the last one of its key, is free again */
  _freeId(id) {
    const own = String(id).slice(this.sessionId.length + 1), dot = own.lastIndexOf('.'); if (this._rkCounts.get(own) === 1) { this._rkCounts.delete(own); return; }
    if (dot > 0 && this._rkCounts.get(own.slice(0, dot)) === Number(own.slice(dot + 1)) + 1) this._rkCounts.set(own.slice(0, dot), Number(own.slice(dot + 1)));
  }
  /** how many cards of a record's key left the list: their count went with them (src/server/history-floor.js), and a later record of that key goes on from the rows, for a number
   *  once given is no other card's */
  _countLeft(rk) {
    const rows = this._leftRows;
    let n = 0;
    while (rows && rows.findId(`${this.sessionId}:${rk}${n ? '.' + n : ''}`) >= 0) n++;
    return n;
  }
  /** BEFORE A CARD DRAWN OUTSIDE ANY RECORD (a delivered message, VibeSpace's own notice, what a rebuild says at its end): it is no part of
   *  the record read before it, so it takes the s-fallback id (or `rk`, a key of its own), no record's uuid and no source line. The next
   *  record sets them anew ⇒ kb-file-structure «A CARD OF NO RECORD» */
  _leaveRecord(rk = null) { this._currentRk = rk; this._currentUuid = null; this._currentLine = null; }
  /** WHILE A LOAD IS CONVERTED (主开发 r18268): the byte its record begins at is noted for the card just made, in the load's own table (src/normalizers.js rebuildHistory; src/server/card-lines.js loadLines takes it). A card
   *  that wears no record's uuid (_leaveRecord) is of no record the reader stands at, and none is noted */
  _noteByte(msg) { if (this._load && this._load.byte !== null && this._currentUuid) this._load.cards.set(msg, this._load.byte); }
  /** …and FROM WHICH POSITION ON a page was handed cards of this list: a card's line, learnt later, is told to pages of those alone */
  _handedOut(from) { if (from < this._handedFrom) this._handedFrom = from; }

  onOp(fn) { this.listeners.push(fn); }
  offOp(fn) { const i = this.listeners.indexOf(fn); if (i >= 0) this.listeners.splice(i, 1); }
  /** LETTERS MORE ON AN OPEN CARD (row B-f955): its one block, the text or the thinking, grows; the card stands whole here at each moment. The op is the edit it always was, with the whole of it; `grown` says to
   *  the one place that sends to pages (src/server/session-broadcast.js) that only the letters at its end are new. A card that a rebuild closed (`_finishHistory`: the hub started again while it was written) is open
   *  again with them, and that is an edit like any other */
  _grow(card, type, letters, emit) {
    const was = card.content && card.content[0], shut = card.status !== 'streaming';
    card.content = [{ type, text: ((was && was.text) || '') + letters }]; card.status = 'streaming';
    if (emit) this._emit(shut ? { op: 'edit', id: card.id, fields: { content: card.content, status: 'streaming' } } : { op: 'edit', id: card.id, fields: { content: card.content }, grown: true });
  }
  _emit(op) {
    // THE DELIVERY ORDER (lane midturn-order): a card created ABOVE the afloat messages says so — `before` = the card it
    // goes before, `at` = its index in this list (the client inserts it there; without them a create is appended)
    if (op && op.op === 'create' && op.message && this._afloat.length && !op.before) {
      const i = this._indexNearEnd(op.message);
      if (i >= 0 && i < this.messages.length - 1) op = { ...op, before: this.messages[i + 1].id, at: this.posOf(i) };   // E8 cut (i): a position
    }
    // lane parked-ask-inbox: an op carrying a permission (an ask opened / settled) is counted — feedLive tells the
    // For-you observer by it for a normalizer without the pending-asks level (codex / ACP)
    if (op && ((op.fields && op.fields.permission) || (op.op === 'create' && ((op.message && op.message.permission) || (op.msg && op.msg.permission))))) this._permOps = (this._permOps || 0) + 1;
    for (const fn of this.listeners) fn(op);
  }
  get permissionOpsVersion() { return this._permOps || 0; }

  /** THE KINDS OF RECORD THIS CONVERSATION'S HARNESS ADDED (lane door-healthy-chat — the naive studies' W1/C1: red «Unknown
   *  event» / «New fields on a known record» cards buried a person's answers). Such a record still becomes its notice message
   *  (history, the drift ledger and ⚙ Diagnostics read it) but the chat no longer draws it: this list feeds ONE quiet chip in
   *  the chat's status bar (→ ⚙ Diagnostics) — the update signal stays where the owner reads, out of the person's flow. One
   *  row per kind (`record` = a record type the normalizer does not know, `fields` = a known record that grew a field or a
   *  value), the newest CLI build beside it; a change is ONE meta op `record-kinds` (the attach payload carries the list).
   *  ≤ 50 kinds. */
  _noteAddedKind(kind, name, cli, emit) {
    const kinds = this._addedKinds || (this._addedKinds = new Map());
    const nm = String(name || '?').slice(0, 80);
    const key = kind + ':' + nm;
    const was = kinds.get(key);
    const ver = cli ? String(cli).slice(0, 40) : null;
    // B-f1a2 (lane bl-tests-e — the .393 before class: harnessLabel was read here and set NOWHERE, so every harness's kind was
    // counted and worded «Claude Code», a codex build was asked of Claude's table, and one unknown codex record fired TWO
    // events). A COUNT NAMES THE HARNESS WHOSE RECORD IT IS, and ONE FACT IS ONE COUNT: `cli-record-kind` / `-surprise` is the
    // count of a manager that DECLARES A RECORD TABLE (`this.recordTable` — the claude manager's: src/record-shape.js
    // SCHEMA_CLI_VERSIONS; «registered» is asked of that table only), worded with its harnessLabel; a manager without one counts
    // its records through its OWN breadcrumbs (codex: codex-unknown-record:… and harness-shape-drift; ACP: acp-unknown-update:…).
    // The window still reads no harness id — a capability, as the routing table asks. The chip's kinds are kept for all.
    const table = this.recordTable || null;
    const registered = !!ver && !!table && table.registered(ver);
    const counted = `${this.harnessLabel || '?'}|${ver || '-'}|${key}`;
    if (table && !_kindsCounted.has(counted) && _kindsCounted.size < 2000) { _kindsCounted.add(counted); try { global.__vsEvent?.(registered ? 'cli-record-surprise' : 'cli-record-kind', `${this.harnessLabel} ${ver || '?'} · ${kind}:${nm}`.slice(0, 200)); } catch { } }
    if (was && (!ver || was.cli === ver)) return;
    if (!was && kinds.size >= 50) return;
    kinds.set(key, { kind, name: nm, cli: ver || (was && was.cli) || null, ...(registered ? { registered: true } : {}) });
    if (emit) this._emit({ op: 'meta', subtype: 'record-kinds', data: { kinds: this.addedKinds() } });
  }
  /** Is a record of this kind the first one of it here (asked BEFORE it is noted)? Its card alone keeps the record's text: no page draws it, and a program newer than this
   *  release may say such a record at every turn (主开发 r18270). Past the kinds counted above none does. */
  _firstOfKind(kind, name) { const k = this._addedKinds; return !k || (k.size < 50 && !k.has(kind + ':' + String(name || '?').slice(0, 80))); }
  /** The kinds above, in the order first seen. */
  addedKinds() { return this._addedKinds ? [...this._addedKinds.values()] : []; }

  /** Get current message count — in POSITIONS (E8 cut (i)): the cards trimmed from the head count */
  get total() { return this._headCut + this.messages.length; }
  /** Get message by ID */
  get(id) { return this.messageIndex.get(id); }
  /** Get last N messages */
  tail(n) { const out = this.messages.slice(-n); this._handedOut(this.total - out.length); return out; }
  /** THE ATTACH SLAB (perf lane A): the tail counted in TEXT cards, not
   *  records — src/text-window.js is the one rule. */
  tailWindow(opts) { const out = sliceTextWindow(this.messages, opts); this._handedOut(this.total - out.length); return out; }
  /** Get messages by offset+limit — the offset a POSITION (E8 cut (i)): a part trimmed from the head is not here */
  slice(offset, limit) { const a = Math.max(0, this.idxOf(offset)), b = this.idxOf(offset + limit); if (b > 0) this._handedOut(this._headCut + a); return b > 0 ? this.messages.slice(a, b) : []; }

  /** Turn boundaries for the minimap: [{turnIndex, startIdx, ts, role, preview?, isCompact?}] */
  turnMap() { const turns = []; for (const _ of MessageWindow.turnRows(this, turns)); return turns; }
  /** …the same IN SLICES, the loop given back between them: a window's own list may hold a whole file (src/transcript-service.js readOwnView), a card a line. For a list nobody writes into meanwhile */
  async turnMapSliced() { const turns = []; await sliced(MessageWindow.turnRows(this, turns)); return turns; }
  static *turnRows(w, turns) {
    let lastTurn = -1;
    for (let i = 0; i < w.messages.length; i++) {
      if (i % STEP === STEP - 1) yield;
      const m = w.messages[i];
      // A RETRACTED / rolled-back message is not a turn marker: the minimap
      // must never offer a jump to a turn the harness itself has taken back (§2.10).
      if (m.rewound) continue;
      const turnIndex = m.turnIndex ?? 0;
      // r7067 (b): VibeSpace's own notice carries the number of the turn it fell in, and keeps its own row (as the page's live addTurn)
      if (turnIndex === lastTurn && !m.ownNotice) continue;
      const entry = { turnIndex, startIdx: w.posOf(i), ts: m.ts, role: m.role };   // E8 cut (i): a position
      if (m.isCompact) { entry.isCompact = true; entry.preview = COMPACT_PREVIEW; }
      if (m.role === 'user') Object.assign(entry, turnPreviewOf(m) || (personRow(m).person ? null : { other: personRow(m).why })); // B-40f8: THE preview rule (a note says its sentence); without a word it still says whose it is: the pages of a PDF, first in a list that let go of what stood before them, are not the person's
      turns.push(entry);
      lastTurn = turnIndex;
    }
  }

  /** Search messages by text query → [{index, id, type, preview}] */
  search(query) { const matches = []; for (const _ of MessageWindow.matchRows(this, query, matches)); return matches; }
  /** …the same in slices, as `turnMapSliced` */
  async searchSliced(query) { const matches = []; await sliced(MessageWindow.matchRows(this, query, matches)); return matches; }
  static *matchRows(w, query, matches) {
    const q = String(query || '').toLowerCase();
    if (!q) return;
    for (let i = 0; i < w.messages.length; i++) {
      if (i % STEP === STEP - 1) yield;
      const text = w._extractText(w.messages[i]);
      if (text.toLowerCase().includes(q)) {
        matches.push({ index: w.posOf(i), id: w.messages[i].id, type: w.messages[i].role, preview: text.slice(0, 120) });   // E8 cut (i): a position
      }
    }
  }

  /** A card's searchable text — src/card-search-text.js in this normalizer's form (`SEARCH_FORM`: a normalizer whose blocks read
   *  differently names its own form there). E5 unit 1: the disk search (src/transcript-search.js) judges a card through the same
   *  function, so memory and disk find the same words. */
  _extractText(msg) { return cardSearchText(msg, this.constructor.SEARCH_FORM); }
  static SEARCH_FORM = 'window';

  /** The card fields after taskInfo, in the normalizer's wire order (each
   *  reads `fields[key] || null`); CARD_UUID stamps the record uuid after
   *  srcLine (claude's fork-from-here anchor). */
  static CARD_FIELDS = ['backendMeta', 'collapseKind', 'noticeKind'];
  static CARD_UUID = false;

  _create(fields) {
    const msg = {
      id: this._nextId(),
      role: fields.role,
      status: fields.status || 'complete',
      content: fields.content || [],
      ts: fields.ts || this._currentTs || Date.now(),
      srcLine: this._currentLine,
    };
    if (this.constructor.CARD_UUID) msg.uuid = this._currentUuid;
    Object.assign(msg, {
      turnIndex: fields.turnIndex ?? this.turnIndex,
      toolCallId: fields.toolCallId || null,
      toolName: fields.toolName || null,
      toolStatus: fields.toolStatus || null,
      permission: fields.permission || null,
      usage: fields.usage || null,
      taskInfo: fields.taskInfo || null,
    });
    for (const k of this.constructor.CARD_FIELDS) msg[k] = fields[k] || null;
    this._saidAbove(msg); this._noteByte(msg);
    this._place(msg, { afloat: fields.afloat === true, startsTurn: fields.startsTurn === true });
    this.messageIndex.set(msg.id, msg);
    return msg;
  }

  // ── OUR REWIND REQUESTS (B-437e) ── which of them the harness answered, and the one still out: the server's one-at-a-time mark and the
  // fence of the person's sends read them (src/server/rewind-requests.js); a rebuild replays the records, so a hub restart knows them too
  rewindAnswered(requestId) { return !!this._rewindAnswers && this._rewindAnswers.includes(String(requestId)); }
  rewindAskedOut() { const a = this._rewindAsked; return a && !this.rewindAnswered(a.id) ? a : null; }
  noteRewindPressed(p) { this._rewindPressed = p; }

  /** A list that begins inside a stretch its file holds twice (src/read-once.js listFacts): a card of the part from above its begin says so. Asked by a rewind, for the order
   *  things were said in (src/rewind-cut.js inSaidOrder), and by what looks for the newest question (src/server/channel-touches.js turnAtOf) */
  _saidAbove(msg) { const f = this._listFacts; if (f && f.above && f.above.has(this._currentUuid)) msg.saidAbove = true; }

  /** …and what it passed over behind its last record is met at the conversion's end, as at a record (`_passedOver`: the claude manager's; no other harness's file is read so) */
  _pastTheLast() { const over = this._listFacts && this._listFacts.end; if (over && typeof this._passedOver === 'function') try { this._passedOver(over); } catch (e) { console.error(`[${this._logTag}] what a history passed over at its end was not told:`, (e && (e.code || e.name)) || 'error'); } }

  // ── THE DELIVERY ORDER (lane midturn-order) ──
  /** Put a new card in the list. `afloat` = a person's message the agent has not read: it joins the trailing block. Every
   *  other card goes ABOVE that block — and a card that OPENS the next turn (`_opensTurn`) first lands what an ended turn
   *  left afloat (a kept message rides that turn's first request; a removed one never ran). `startsTurn` = the caller KNOWS
   *  this message starts a turn (a person's prompt the CLI took with no turn running): every float but a held one lands,
   *  whether or not the ended turn's result was seen. Every writer of a card calls this (the normalizers' placers too). → msg */
  _place(msg, { afloat = false, startsTurn = false } = {}) {
    const f = this._afloat;
    if (afloat) { this.messages.push(msg); f.push(msg); this._floatFacts.set(msg.id, {}); this._seqOf(msg); return msg; }
    if (f.length && this._opensTurn(msg)) {
      const landed = this._landEndedTurn(null, { any: startsTurn });
      // r2 m7: what this opener landed comes back afloat if the wrapper then HOLDS it (a send inside a Stop's window)
      if (landed.length) this._openedBy = { id: msg.id, landed };
    }
    if (!f.length) { this.messages.push(msg); return msg; }
    // r2 F3: a card placed ABOVE the block belongs to the running turn — never to the unread message's turn (the send ran
    // turnIndex++; a card made before the next turn starts would carry the message's index, and turnMap would open the
    // message's turn at that card: the person's message gone from the minimap / TOC)
    if (f.some((x) => x.turnIndex === msg.turnIndex)) { const prev = this.messages[this.messages.length - f.length - 1]; if (prev) msg.turnIndex = prev.turnIndex; }
    this.messages.splice(this.messages.length - f.length, 0, msg);
    for (const x of f) { const st = this._floatFacts.get(x.id); if (st && st.ride && !st.rideBefore) st.rideBefore = msg.id; }
    return msg;
  }
  /** Does this card open the next turn — the agent's own record (an assistant or tool card: the request that carried what
   *  was afloat was answered), or a message that starts a turn (the person's, a peer's, a notice)? Never the CLI's
   *  interrupt marker, a note, a picture attachment or a VibeSpace card (system). */
  _opensTurn(msg) {
    if (!msg) return false;
    if (msg.role === 'assistant' || msg.role === 'tool') return true;
    if (msg.role !== 'user') return false;
    const why = personRow(msg).why;
    return why !== 'interrupt' && why !== 'note' && why !== 'attachment';
  }
  /** The next turn opened: every afloat message an ENDED turn left (kept, removed, or one whose fate was never said) takes
   *  its place now, in order — never one still held in the queue (its own delivery says where it goes). */
  _landEndedTurn(except, { any = false } = {}) {
    const landed = [];
    for (const x of this._afloat.slice()) {
      if (x === except || x.queueState === 'queued') continue;
      const st = this._floatFacts.get(x.id);
      if (st && (st.ended || any) && this._landFloat(x)) landed.push(x);
    }
    return landed;
  }
  /** A message's fate put it in the conversation: it leaves the afloat block — where it rode a tool result when records came
   *  after that (a Stop's), else right above the messages still afloat. `opens` = it opens a turn of its own (it ran as
   *  one): what the ended turn left lands first. `ride` = its fate says the agent READ it (steered): only then do its ride
   *  facts place it (r2 M1: a frame that rode a tool result and was then named KEPT — the CLI still held it — never goes
   *  back above the stop's rows). → was it afloat */
  _landFloat(msg, { opens = false, ride: read = false } = {}) {
    if (!msg || !this._afloat.includes(msg)) return false;
    if (opens) this._landEndedTurn(msg);
    const f = this._afloat;
    f.splice(f.indexOf(msg), 1);
    const st = this._floatFacts.get(msg.id) || {};
    this._floatFacts.delete(msg.id);
    this._landedFloats.add(msg.id);
    const ride = read && st.rideBefore && this.messageIndex.has(st.rideBefore) && !f.some((x) => x.id === st.rideBefore) ? st.rideBefore : null;
    this._moveBefore(msg, ride || (f.length ? f[0].id : null));
    return true;
  }
  /** A chip state says the message is not read (yet): it joins the afloat block, below every card drawn since. Never a
   *  message that already took its place. */
  _floatMsg(msg) {
    if (!msg || this._afloat.includes(msg) || this._landedFloats.has(msg.id) || !this.messageIndex.has(msg.id)) return;
    // r2 m7: this message opened the next turn when it was drawn and landed what the ended turn left — the wrapper now says
    // it HOLDS it (a send inside a Stop's window), so no turn opened: those come back afloat, ahead of it, in order
    const back = this._openedBy && this._openedBy.id === msg.id ? this._openedBy.landed.filter((x) => this.messageIndex.has(x.id) && !this._afloat.includes(x)) : [];
    this._openedBy = null;
    // r3 m12: each goes back to ITS place in the block — the order sent (`_floatSeq`), never behind a message sent after it.
    // r4: NO OP when they already stand there — the block they make with the messages afloat, in the order sent, is the
    // list's tail as it is; else they go in from the NEWEST down (the newest to the end first), so a message already
    // above its place is never moved away and back (r3 sent a cancelling pair for every send held inside a Stop's window)
    const coming = [...back, msg];
    for (const x of coming) { this._landedFloats.delete(x.id); this._seqOf(x); this._floatFacts.set(x.id, x === msg ? {} : { ended: true }); }
    const block = [...this._afloat, ...coming].sort((a, b) => this._floatSeq.get(a.id) - this._floatSeq.get(b.id));
    if (block.every((x, i) => this.messages[this.messages.length - block.length + i] === x)) { this._afloat = block; return; }
    for (const x of coming.sort((a, b) => this._floatSeq.get(b.id) - this._floatSeq.get(a.id))) this._insertFloat(x);
  }
  /** The order a message first went afloat — given once, kept for a message that lands and comes back (r3 m12). */
  _seqOf(msg) {
    if (!this._floatSeq.has(msg.id)) { this._floatSeq.set(msg.id, ++this._floatSeqN); if (this._floatSeq.size > 512) this._floatSeq.delete(this._floatSeq.keys().next().value); }
    return this._floatSeq.get(msg.id);
  }
  /** Put a message into the afloat block at its place by the order sent: before the first afloat message sent after it
   *  (moved there — no op when it already stands there), else at the end. */
  _insertFloat(msg) {
    const seq = this._seqOf(msg);
    const after = this._afloat.find((y) => (this._floatSeq.get(y.id) || 0) > seq) || null;
    this._moveBefore(msg, after ? after.id : null);
    this._afloat.splice(after ? this._afloat.indexOf(after) : this._afloat.length, 0, msg);
  }
  /** THE ONE READER of a chip state's place (src/queue-chips.js `placeOf`): 'here' lands it (no state = it ran: a turn of
   *  its own opens with it), 'tail' / 'next-turn' keep it afloat. */
  _placeByChip(msg, state) {
    if (!msg) return;
    if (placeOf(state) === 'here') this._landFloat(msg, { opens: !state, ride: state === 'steered' });
    else this._floatMsg(msg);
  }
  /** A turn ended (its result): what is afloat now waits for the NEXT turn's first card at the latest. */
  _noteTurnEnded() { for (const st of this._floatFacts.values()) st.ended = true; }
  /** A tool result reached the CLI: a handed message rides the request built after it — read there unless a Stop says else. */
  _noteRide() {
    for (const x of this._afloat) {
      const st = this._floatFacts.get(x.id);
      if (st && x.queueState === 'handed') { st.ride = true; st.rideBefore = null; }
    }
  }
  /** Move a card before `beforeId` (null = the end) — said as ONE `move` op on a live feed: `from` = its index before the
   *  move, `to` = after it (the client moves it in place, shifts its window or re-reads — src/lib/chat-view.js). */
  _moveBefore(msg, beforeId) {
    const a = this._indexNearEnd(msg);
    if (a < 0) return;
    if ((a + 1 < this.messages.length ? this.messages[a + 1].id : null) === (beforeId || null)) return;
    this.messages.splice(a, 1);
    const b = beforeId ? this._indexNearEnd(this.messageIndex.get(beforeId)) : -1;
    if (b >= 0) this.messages.splice(b, 0, msg); else this.messages.push(msg);
    if (this._live) this._emit({ op: 'move', id: msg.id, before: b >= 0 ? beforeId : null, from: this.posOf(a), to: this.posOf(b >= 0 ? b : this.messages.length - 1), message: msg });   // E8 cut (i): positions
  }
  /** Lay a card just drawn right behind another one → the place its `create` op says ({}: it stands at the end already) */
  _standBehind(msg, card) {
    const i = this._indexNearEnd(msg), j = this._indexNearEnd(card) + 1;
    if (j < 1 || j >= i) return {};
    this.messages.splice(i, 1); this.messages.splice(j, 0, msg);
    return { before: this.messages[j + 1].id, at: this.posOf(j) };   // E8 cut (i): a position
  }
  _indexNearEnd(msg) {
    if (!msg) return -1;
    for (let i = this.messages.length - 1; i >= 0; i--) if (this.messages[i] === msg) return i;
    return -1;
  }
  /** The last card placed — never an afloat message (a streaming text card is edited where it is). */
  _lastPlaced() { return this.messages[this.messages.length - 1 - this._afloat.length]; }
  /** Diagnostics / suites: the ids afloat now, in order. */
  afloatIds() { return this._afloat.map((m) => m.id); }

  /** ONE record into cards — `emit` = live (ops to listeners) vs a rebuild.
   *  Every normalizer declares its own (the record shapes are its business). */
  _feedRecord(record, emit) { throw new Error('a normalizer must declare _feedRecord (how a record becomes cards)'); }
  /** What a history rebuild closes after its last record (trailing streams). */
  _finishHistory() { this._finalizeStreaming(false); }
  /** …and its begin, with all its records in hand. `goesOn`: a window's own list, which is read again with more behind it (src/view-list.js) */
  _listBegins() { }
  _finalizeStreaming(emit) { }
  /** The console tag a skipped history record is logged under. */
  get _logTag() { return 'normalizer'; }

  /**
   * TIME-SLICED rebuild (2.369.16, userW inc-mtndq0vb): identical result to
   * convertHistory, but yields to the event loop every ~budgetMs so the
   * first attach of a multi-MB transcript no longer blocks the server.
   * Callers MUST hold live records back (session._rebuildQueue) while this
   * runs and replay them after. Per-record isolation: one bad record is
   * skipped, never the whole rebuild. `beforeRecord` (2026-09-27): the
   * browser-session cards interleave by time (normalizers.convertWithCards);
   * a promise it answers (B-299b: the artifact derivation's PACED fold of a
   * record bringing many rows) is awaited before the record is fed.
   */
  async convertHistoryAsync(records, { budgetMs = 25, onSlice, beforeRecord, goesOn } = {}) {
    let sliceStart = Date.now(), done = 0;
    const wasLive = this._live;
    this._live = false; // a history conversion says no op (a move included)
    this._listFacts = factsOf(records);
    this._listBegins(records, goesOn);
    try { for (const record of records || []) {
      if (beforeRecord) { const p = this._beforeRecord(beforeRecord, record); if (p) await p; }
      try { this.fedChars += recordWeight(record); } catch { } // r7044 + r7407 (2): counted as fed; a walk that throws never cuts a rebuild short
      try { this._feedRecord(record, false); }
      catch (e) { console.error(`[${this._logTag}] record skipped during history rebuild:`, e.message); }
      done++;
      if (Date.now() - sliceStart >= budgetMs) {
        try { onSlice?.(done); } catch { }
        await new Promise((r) => setImmediate(r));
        sliceStart = Date.now();
      }
    } this._pastTheLast(); } finally { this._live = wasLive; this._listFacts = null; }
    this._finishHistory();
    return this.messages;
  }

  /** The step before a record (`beforeRecord`) → null, or the promise to await (B-299b: the artifact derivation's PACED fold). It
   *  never throws: a failure is SAID (主开发 r751 — a paced fold that broke midway lost that record's later rows; the error names the
   *  record it was folding when the deriver tagged it), never silent, and the record is still fed. */
  _beforeRecord(fn, record) {
    let p = null;
    try { p = fn(record); } catch (e) { this._beforeRecordFailed(e, record); return null; }
    return p && typeof p.then === 'function' ? p.then(() => { }, (e) => this._beforeRecordFailed(e, record)) : null;
  }
  _beforeRecordFailed(e, record) { const r = (e && e.record) || record; console.error(`[${this._logTag}] the step before a record failed during history rebuild (record ${(r && (r.uuid || r.id || r.type)) || '?'}): ${(e && e.message) || e}`); }

  /** A record that was fed and left none of its text in the list (a start said again, a later record of an unknown kind): its characters are no more of its weight (never below nought: a page's conversion counts none) */
  _notHeld(record) { try { this.fedChars = Math.max(0, this.fedChars - recordWeight(record)); } catch { } }

  /** Process a single live record. Emits create/edit ops via listeners. */
  processLive(record) {
    try { this.fedChars += recordWeight(record); } catch { } // r7044 + r7407 (2): the live feed's share (counted before the feed); a walk that throws never stops the feed
    this._feedRecord(record, true);
  }

  /** The queue chip on the bubble a queued message belongs to — false when there is no such bubble. A harness whose
   *  normalizer keeps the chip (codex / acp) overrides this; the base stamps nothing. */
  _stampQueueChip() { return false; }

  /** THE PICTURES A SENT MESSAGE CARRIED, as its card holds them now, by the id of its send: two looks, never a walk (row B-1e68). A picture whose bytes are gone is none */
  picturesOf(msgId) {
    const id = this.userMessageIds ? this.userMessageIds.get(String(msgId || '')) : null, m = id ? this.messageIndex.get(id) : null;
    return (m && Array.isArray(m.content) ? m.content : []).filter((b) => b && b.type === 'image').map((b, nth) => ({ nth, mediaType: b.mediaType, data: b.data })).filter((p) => typeof p.data === 'string' && p.data);
  }
  /** what the hub brought back of the pictures of that put-back (src/server/queue-putback.js `bring`), ahead of its record: the toast counts by it */
  notePicturesBack(dropId, got) { this._picsBack = { ...got, dropId }; }

  /** a message that its wrapper refused as torn, or never read before its end (row B-fea9), was removed by nobody: its bubble says that it was not delivered (`why`: torn | exit) */
  _saysTorn(msgId, why, emit) {
    const id = this.userMessageIds ? this.userMessageIds.get(String(msgId || '')) : null, m = id ? this.messageIndex.get(id) : null;
    if (!m || m.queueState !== 'removed') return;
    m.doubt = why;
    if (emit) this._emit({ op: 'edit', id: m.id, fields: { queueState: 'removed', doubt: why } });
  }

  /** ONE SENTENCE, NOT TWO (主开发 r19146): the wrapper's own line about a message that arrived torn (`webui_torn`) comes right behind the hub's word that it gave that message back, which the bubble and the page say in the
   *  reader's language: it is not drawn as well. Where the hub gave none back (a second writer's line), or the wrapper is an older one, it is */
  _tornTold(rec) { if (!rec || rec.webui_torn !== true || !(this._tornBack > 0)) return false; this._tornBack--; return true; }

  /** A MESSAGE THAT THE WRAPPER ITSELF LOST (主开发 r19242): its line came torn, or the file that held it could not be read. Each of the four says it as a code with its facts (`webui_says`; `says` of a notice), beside its English; → what goes to the page, each fact
   *  at its length, or null for a record without it (an older wrapper's: its text stands). The page's words: src/lib/notice-words.js wrapperFactWords */
  /** ON HOLD IN ITS TEAM (piece 3 of spending): a turn that the program began by itself, and that its wrapper stopped for that (Claude: `webui_hold_cut` on the turn's result; Codex: `hold` on its end) → the row's fact: what began it, by a closed
   *  word, and whether its request had gone to the model before the cut. No words are stored: the page says it in the reader's language. null: no hold stopped it */
  static heldCutOf(h) { return h && typeof h === 'object' ? { by: ['timer', 'helper', 'message', 'goal'].includes(h.by) ? h.by : 'other', ...(h.late ? { late: true } : {}) } : null; }
  static lostSays(x) {
    const facts = x && x.code === 'line-torn' ? ['to', 'bytes'] : x && x.code === 'frame-lost' ? ['to', 'why'] : null;
    if (!facts) return null;
    const out = { code: x.code };
    for (const k of facts) if (typeof x[k] === 'string' && x[k]) out[k] = x[k].slice(0, 200);
    return out;
  }

  /** STOP PUT THE DROPPED QUEUE BACK (lane stop-refills-composer — src/queue-putback.js): ONE implementation for every
   *  harness. The wrapper's `queue_dropped` record (any of its envelopes — the subclass hands the raw record, the ONE
   *  extractor validates it) marks each put-back row's bubble 'removed' (already so on codex/acp from the per-item
   *  results — idempotent; it is what marks acp/agy's undispatched active prompt, whose chip had cleared when the drain
   *  shifted it) — or 'stopped' for a row that had started and was stopped (`started`, codex; it reached the agent, so
   *  'Removed' would be false — lane codex-interrupted-putback) — and, live only, emits ONE meta op the client turns
   *  into the toast. The draft itself is written by the
   *  server's door at the feedLive gate, never here; a history convert emits nothing. */
  _processQueueDropped(record, emit) {
    const d = queueDroppedOf(record);
    if (!d) return;
    for (const it of d.items) this._stampQueueChip(it.msgId, it.started ? 'stopped' : 'removed', emit);
    if (d.by === 'torn' || d.by === 'exit') for (const it of d.items) this._saysTorn(it.msgId, d.by, emit);   // (one that a Stop took out was removed; one whose conversation ended was not delivered, whoever gives it back)
    // claude (lane claude-steer-inject r2): the handed frames' chips come from THIS record — read, or kept by the CLI
    for (const id of d.landedIds || []) this._stampQueueChip(id, 'steered', emit);
    for (const id of d.keptIds || []) this._stampQueueChip(id, 'kept', emit);
    // ONE toast per Stop: the same record fed twice (the door's own idempotency key, bounded) says nothing new
    const seen = this._putbackToasted || (this._putbackToasted = []);
    if (seen.includes(d.dropId)) return;
    seen.push(d.dropId); if (seen.length > 32) seen.shift();
    if (d.by === 'torn') this._tornBack = (this._tornBack || 0) + 1;
    const facts = putbackNotice(d, this._picsBack && this._picsBack.dropId === d.dropId ? this._picsBack : null);
    if (emit && (facts.n || facts.images || facts.alone || facts.others || facts.cut || facts.omitted || facts.kept || facts.landed || facts.acts)) this._emit({ op: 'meta', subtype: 'queue-putback', dropId: d.dropId, ...facts, ...(['exit', 'held', 'full', 'unread', 'mode'].includes(d.by) ? { by: d.by } : {}), ...(d.by === 'torn' || d.by === 'refused' ? { by: d.by } : {}) }); // nothing to say ⇒ no toast (started ⊆ n); r14953 (item 5): «held» — the input that waits was at its bound; B-a134: «full» — the Codex wrapper's, whose link may stand; B-b79a: «mode» — the agent did not take the mode it was typed in; B-4f35: «unread» — its machine says the agent did not take it
  }

  // Session-state reads the attach payload asks every normalizer for; a
  // normalizer that never publishes one answers the empty value.
  goalState() { return this._goalState || null; }
  queueState() { return this._queue || []; }
  queuePublished() { return !!this._queuePublished; }
  queueVerbsPublished() { return this._queueVerbs || null; }
  queueModeFrom() { return this._queueModeFrom || null; }
}

module.exports = { MessageWindow };
