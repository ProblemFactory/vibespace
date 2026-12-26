'use strict';
// E4 «RANGE CARDS», STAGE 1 (lane lg-rewind; 主开发 r8146 / r8154, the ten lines' second form §1 / §5): THE CONVERTER's OWN PASS.
// ONE pass of the real converter (MessageManager, history mode: no op said) over a conversation's records in file order leaves
// CHECKPOINTS at run starts, and a RANGE of lines [a, b) is then converted from the nearest checkpoint at or below a: the checkpoint
// restored into a fresh manager, the lines from it to a fed with their cards not answered (the warm-up), the lines [a, b) fed and the
// cards they mint answered — every id, turn number and pairing as the WHOLE conversion of the file makes them (the identity suite,
// scripts/test-range-identity.mjs, is the judge). A call whose result lies past b is paired by its result line (read once).
//   · THE FEED is the converter's own per-record step (`_processMessage(raw, false)`, convertHistory's isolation kept), never
//     convertHistory per page: its end (`_finishHistory`) flushes a pending rewind and closes a streaming card, and runs ONLY at the
//     file's real end — never at a page's end, never at b (the plan check's census, work note e4-stage1-fields finding 3).
//   · A record's LINE rides as a NON-ENUMERABLE `__line`: the converter reads it (a card's srcLine) and its record key's hash of a
//     key-less record (`h:` — JSON of the record) never sees it, so a range mints the ids the whole mints.
//   · NO CHECKPOINT while a rewind's row waits (`_pendingRowCut`: it is flushed at the NEXT record's start under its own row's id stem,
//     time and line — finding 2): the checkpoint moves to the next run start where none waits.
//   · PEER_RECORDED (a Symbol on a group-report peer card, read by the 12-card look) is carried beside the clone and put back.
// STAGE 1, FIRST FORM (this file): each checkpoint is the manager's whole data, serialized in ONE call (shared cards stay shared).
// Its bound is the next step: the cumulative tables GLOBAL with their lines, read «as of» a checkpoint (the design note's
// «THE CHECKPOINT FORM»), the card list a tail window plus the ledger — with the identity suite unchanged as the judge.
const v8 = require('v8');
const crypto = require('crypto');
const { createMessageManager } = require('./normalizers');
const { PEER_RECORDED, MessageManager } = require('./message-manager');
const SP = require('./sent-provenance.js');
const SEAM = require('./history-seam.js');
const { isSummary } = require('./rewind-cut.js');   // a cut leaves a compaction's summary standing (主开发 r16544): a row holds no words, so it says so
const { rewoundByRecord } = require('./rewind-ops.js');   // E4 stage 2b: a row's far mark is drawn only on the card whose own id the record names

/** THE CONVERSION's INPUTS (the plan check's finds 17 / 29): the conversation's SENT ROWS (VibeSpace's own record, B-9a2e — they class
 *  a person's record typed or not, and so its turn) and chat.hideEmptyHooks (an empty hook's card drawn or not). A worker has neither
 *  (no store, no settings): the hub hands its own with the ask, and `fn` converts with them as the hub's own conversion does. null =
 *  the module's own (the hub's store and settings in-process) */
function withInputs(inputs, fn) {
  if (!inputs) return fn();
  const prev = MessageManager.getSetting, hide = inputs.hideEmptyHooks !== false;
  MessageManager.getSetting = (k) => (k === 'chat.hideEmptyHooks' ? hide : prev ? prev(k) : undefined);
  try { return SP.withRows(Array.isArray(inputs.sent) ? inputs.sent : [], fn); } finally { MessageManager.getSetting = prev; }
}
/** the inputs' signature: a pass made under other inputs is another pass */
const inputsSig = (inputs) => (inputs ? `${SP.sigOf(inputs.sent)}|${inputs.hideEmptyHooks === false ? 'shown' : 'hidden'}` : '');

const CHECKPOINT_EVERY = 8 * 1024 * 1024;   // a checkpoint at the first run start past every 8 MiB (the warm-up's bound: ≤ 8 MiB + one run)
// fields that are wiring, not data — taken from the fresh manager at a restore (listeners hold functions; the record table holds one)
const WIRING = new Set(['listeners', 'recordTable']);
// let go (主开发 r8358): its one reader needs fields only the hub's own buffer copies carry — a transcript record never does
const LET_GO = new Set(['_cliUserUuids']);
// global to the pass, never copied into a checkpoint (read «as of» its line)
const GLOBAL = new Set(['_rkCounts', '_ledger']);

// ── THE MINT TABLE (主开发 r8352 / r8358): the converter's per-key card counts (`_rkCounts`: a key's cards are numbered `.1`, `.2`, … in
// the order the file mints them) are CUMULATIVE over the whole conversation and never deleted — one table a pass, GLOBAL, never copied
// into a checkpoint: a key's 64-bit hash and its FIRST mint line in typed arrays (open addressing), the exact key with every mint line
// only for the few keys minted twice or more. A manager restored at line L counts a key «as of» L (its mints before L) plus its own.
// A COLLISION (two keys of one 64-bit hash; about 2 in 100 million at 800 000 keys): the later key's cards count one higher than a
// full load counts them (a full load mints `B`, `B.1`; the collided count `B.1`, `B.2` — so its FIRST card carries the full load's
// SECOND card's id). The pass, the seeded resident and every range count alike, so they agree with each other at every seam. Only
// beside a card minted by an exact count (the off road's slab, a resident not seeded by the pass, a live edit naming the full load's
// id) can one of that key's cards meet a neighbour's id: drawn twice, or dropped by the page as already held, until the next load.
let HASH_MASK = 0xffffffff;   // tests only (_setHashBitsForTest): a narrow hash plants collisions
const fnv = (s, h) => { for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; };
// (`>>> 0`: a mask makes the number signed, the column keeps it unsigned, and a name whose hash has the top bit, one in two, was never found again: counted 0)
const hashPair = (k) => [(fnv(k, 0x811c9dc5) & HASH_MASK) >>> 0, HASH_MASK === 0xffffffff ? (fnv(k, 0x9e3779b1) | 1) >>> 0 : 1];
class MintTable {
  /** `wide`: always the full 64-bit pair (an id set that must never drop a new id to a narrow test hash) */
  constructor({ wide = false } = {}) { this._alloc(1 << 12); this.n = 0; this.multi = new Map(); this.hash = wide ? (k) => [fnv(k, 0x811c9dc5), (fnv(k, 0x9e3779b1) | 1) >>> 0] : hashPair; }
  _alloc(cap) { this.cap = cap; this.hi = new Uint32Array(cap); this.lo = new Uint32Array(cap); this.line = new Int32Array(cap).fill(-1); }
  _slot(h1, h2) { let i = h1 & (this.cap - 1); while (this.line[i] !== -1) { if (this.hi[i] === h1 && this.lo[i] === h2) return i; i = (i + 1) & (this.cap - 1); } return -1 - i; }
  /** a mint of key k at line l (the live pass's `_rkCounts.set`) */
  mint(k, l) {
    const lines = this.multi.get(k); if (lines) { lines.push(l); return; }
    const [h1, h2] = this.hash(k), at = this._slot(h1, h2);
    if (at >= 0) { this.multi.set(k, [this.line[at], l]); return; }   // its second mint: the exact key keeps every line from now on
    const i = -1 - at; this.hi[i] = h1; this.lo[i] = h2; this.line[i] = l; this.n++;
    if (this.n * 4 > this.cap * 3) this._grow();   // load ≤ 0.75
  }
  _grow() { const { hi, lo, line, cap } = this; this._alloc(cap * 2); for (let i = 0; i < cap; i++) if (line[i] !== -1) { const j = -1 - this._slot(hi[i], lo[i]); this.hi[j] = hi[i]; this.lo[j] = lo[i]; this.line[j] = line[i]; } }
  /** k's mints before line L (every mint when L is Infinity) */
  countBefore(k, L = Infinity) {
    const lines = this.multi.get(k); if (lines) { let c = 0; for (const l of lines) if (l < L) c++; return c; }
    const [h1, h2] = this.hash(k), at = this._slot(h1, h2);
    return at >= 0 && this.line[at] < L ? 1 : 0;
  }
  /** its counted bytes: the three columns, and the exact keys with their lines */
  bytes() { let m = 0; for (const [k, ls] of this.multi) m += 2 * k.length + 8 * ls.length + 64; return this.hi.byteLength + this.lo.byteLength + this.line.byteLength + m; }
}
/** the live pass's `_rkCounts`: reads every mint so far, writes a mint at the record's line */
const liveCounts = (table, mm) => ({ get: (k) => table.countBefore(k) || undefined, set(k, n) { table.mint(k, Number.isFinite(mm._currentLine) ? mm._currentLine : -1); return this; }, has: (k) => table.countBefore(k) > 0 });
/** a restored manager's `_rkCounts`: the pass's mints before its checkpoint's line, then its own */
const countsAt = (table, L) => { const own = new Map(); return { get: (k) => (own.has(k) ? own.get(k) : (table.countBefore(k, L) || undefined)), set(k, n) { own.set(k, n); return this; }, has: (k) => own.has(k) || table.countBefore(k, L) > 0 }; };
// let go (r8358): `_cliUserUuids` — its one reader needs fields only the hub's own buffer copies carry
const LET_GO_MAP = Object.freeze({ get: () => undefined, has: () => false, set() { return this; }, size: 0 });

// ── THE LEDGER (v) (主开发 r8154; the plan check's find 33): the pass keeps a WINDOW of full cards (the last WINDOW placed, and every
// card a carried field names); an older card becomes a ROW — what the converter's old-card readers in a transcript read (the rewind cut:
// order, role, uuid, rewound, batchOf, the notice, prompt and summary marks; the repeated tool_use: its id), ~31 bytes a row in typed columns.
// The converter reads rows only through its ledger hook (message-manager.js `_cutCards` / `_cardById`, the tool_use's `hasId`), present
// only under a pass. A row's rewound mark carries the LINE of the cut that set it, so a view at a checkpoint's line reads it «as of».
const WINDOW = 64;   // never below the converter's tail readers: the 12-card look (a queued command's dedupe); the trim keeps WINDOW, the list grows to 2×WINDOW
const ROLE_CODE = { user: 1, assistant: 2, tool: 3, system: 4 }, ROLE_NAME = [undefined, 'user', 'assistant', 'tool', 'system'];
const F_NOTICE_REWIND = 1, F_NOTICE = 2, F_ORIGIN = 4, F_SYNTH = 8, F_MIDTURN = 16, F_BATCH = 32, F_UUID = 64, F_SUMMARY = 128;   // the LAST bit of `flags`, a byte a row: one more needs a wider column, or it is lost without a word
const RW_CODE = { rollback: 1, superseded: 2 }, RW_NAME = [undefined, 'rollback', 'superseded'];
const h64 = (k) => [fnv(k, 0x811c9dc5), (fnv(k, 0x9e3779b1) | 1) >>> 0];   // a uuid's own hash (never the tests' narrow one)
class Ledger {
  constructor() { this.n = 0; this._alloc(4096); this._ids = new MintTable({ wide: true }); }
  _alloc(cap) {
    const old = this.cap ? this : null; this.cap = cap;
    const mk = (T, f) => { const a = new T(cap); if (old) a.set(old[f].subarray(0, old.n)); return a; };
    for (const [f, T] of [['ord', Uint32Array], ['line', Int32Array], ['role', Uint8Array], ['flags', Uint8Array], ['rw', Uint8Array], ['rwAt', Int32Array], ['uH', Uint32Array], ['uL', Uint32Array], ['bH', Uint32Array], ['bL', Uint32Array]]) this[f] = mk(T, f);
  }
  /** a card leaving the window at line `at` → its row (a view «as of» L holds the rows trimmed before L: a card trimmed later is still in
   *  that checkpoint's window, full) */
  put(m, at) {
    if (this.n === this.cap) this._alloc(Math.ceil(this.cap * 1.25));   // by a quarter: doubling held 64 B a row (the probe's 1 GiB), 31 B is its own
    const i = this.n++;
    this.ord[i] = m.__ord >>> 0; this.line[i] = at; this.role[i] = ROLE_CODE[m.role] || 0;
    let f = 0;
    if (m.noticeKind === 'rewound') f |= F_NOTICE_REWIND; else if (m.noticeKind) f |= F_NOTICE;
    if (m.originKind) f |= F_ORIGIN; if (m.synthetic) f |= F_SYNTH; if (m.midTurn) f |= F_MIDTURN; if (isSummary(m)) f |= F_SUMMARY;
    if (m.batchOf) { f |= F_BATCH; [this.bH[i], this.bL[i]] = h64(String(m.batchOf)); }
    if (typeof m.uuid === 'string' && m.uuid) { f |= F_UUID; [this.uH[i], this.uL[i]] = h64(m.uuid); }
    this.flags[i] = f; this.rw[i] = RW_CODE[m.rewound] || 0; this.rwAt[i] = m.rewound ? -1 : 0x7fffffff;
  }
  /** a tool card's id seen (the repeated tool_use's guard reads it «as of» a line) */
  noteToolId(id, line) { if (this._ids.countBefore(id) === 0) this._ids.mint(id, line); }   // its FIRST line only: a second sighting moves no row
  bytes() { return this.cap * 31 + this._ids.bytes(); }
}
/** what the converter's hook reads: the ledger «as of» line L (Infinity: the live pass), its marks written globally (live) or into an
 *  overlay (a restored manager's own) */
function ledgerView(ledger, L, liveLine, marks = null) {
  const overlay = L === Infinity ? null : new Map();
  let lastById = null;
  const rwOf = (i) => (overlay && overlay.has(i) ? overlay.get(i) : (ledger.rwAt[i] < L ? RW_NAME[ledger.rw[i]] : undefined));
  return {
    withCards(messages, cut) {
      const t = cut && typeof cut.targetUuid === 'string' ? cut.targetUuid : null, lf = cut && typeof cut.leafUuid === 'string' ? cut.leafUuid : null;
      const tH = t ? h64(t) : null, lH = lf ? h64(lf) : null;
      const al = cut && typeof cut.alsoUuid === 'string' ? cut.alsoUuid : null, aH = al ? h64(al) : null;   // a heal row's leaf (message-manager _namesThePendingCut): resolved as the cut's own
      const rows = []; lastById = new Map();
      for (let i = 0; i < ledger.n; i++) {
        if (ledger.line[i] >= L) continue;
        const f = ledger.flags[i], r = { id: '#row:' + i, role: ROLE_NAME[ledger.role[i]], __row: i, __ord: ledger.ord[i] };
        if (f & F_UUID) r.uuid = tH && ledger.uH[i] === tH[0] && ledger.uL[i] === tH[1] ? t : lH && ledger.uH[i] === lH[0] && ledger.uL[i] === lH[1] ? lf : aH && ledger.uH[i] === aH[0] && ledger.uL[i] === aH[1] ? al : '#uuid';
        const rw = rwOf(i); if (rw) r.rewound = rw;
        if (f & F_BATCH) r.batchOf = tH && ledger.bH[i] === tH[0] && ledger.bL[i] === tH[1] ? t : '#batch';
        if (f & F_NOTICE_REWIND) r.noticeKind = 'rewound'; else if (f & F_NOTICE) r.noticeKind = '#notice';
        if (f & F_ORIGIN) r.originKind = '#origin'; if (f & F_SYNTH) r.synthetic = true; if (f & F_MIDTURN) r.midTurn = true; if (f & F_SUMMARY) r.summary = true;
        rows.push(r); lastById.set(r.id, r);
      }
      // the merge in MINT ORDER — rows are added when they LEAVE the window (a named card leaves late), so they are sorted first; a card
      // newer than every row (no stamp yet) last, in its place
      rows.sort((x, y) => x.__ord - y.__ord);
      const out = []; let j = 0;
      for (const m of messages) { const o = Number.isFinite(m.__ord) ? m.__ord : Infinity; while (j < rows.length && rows[j].__ord < o) out.push(rows[j++]); out.push(m); }
      while (j < rows.length) out.push(rows[j++]);
      return out;
    },
    /** a cut's marks on rows, written back (globally at the live line, or into this view's overlay) */
    commit(list) {
      for (const r of list) {
        if (r.__row === undefined) continue;
        const i = r.__row, now = r.rewound || undefined;
        if (now === rwOf(i)) continue;
        if (overlay) overlay.set(i, now); else { ledger.rw[i] = RW_CODE[now] || 0; ledger.rwAt[i] = liveLine(); }
      }
    },
    rowById: (id) => (lastById ? lastById.get(id) : undefined),
    /** E4 stage 2a (主开发 r9280 (3)): the marks a cut or a tombstone set, by MINT ORDER — the live pass only (a restored view keeps none).
     *  A card's first mark is its final one (applyRewound never clears one); a range reads them past its end */
    noteMarked(list, ids, exact = null) {
      if (!marks || !ids || !ids.length) return;
      const want = new Set(ids);
      for (const r of list || []) {
        if (!r || !want.has(r.id) || !r.rewound) continue;
        const ord = r.__row !== undefined ? ledger.ord[r.__row] : r.__ord;
        if (!Number.isFinite(ord) || marks.has(ord)) continue;
        // E4 stage 2b (主开发 r9480): a ROW found by its uuid's HASH keeps the record's own ids beside its mark — a range draws the mark
        // only on a card whose own uuid or message id they name, never on the hash alone
        const x = exact && r.__row !== undefined ? { uuid: exact.uuid || null, messageId: exact.messageId || null } : null;
        if (x) marks.exactBytes = (marks.exactBytes || 0) + 2 * ((x.uuid || '').length + (x.messageId || '').length) + 64;
        marks.set(ord, x ? { k: r.rewound, at: liveLine(), exact: x } : { k: r.rewound, at: liveLine() });
      }
    },
    hasId: (id) => ledger._ids.countBefore(id, L) > 0,
  };
}
/** E4 seed unit (主开发 r9555): THE CONVERTER's CARRIED MAPS, ONE TABLE — every map by which a later record reaches an earlier card, each with
 *  its word: «seed» (a resident converted from a stamp below such a card gets the map's keys in its seed, so it draws nothing for a later
 *  record of that card — and the page above takes that record: a seam loses no words and draws nothing twice, 主开发 r9612) or
 *  «window» (window only, by design: its reason said). The
 *  pass keeps the cards these maps name FULL whatever their age (namedIds reads exactly this table); a map in neither word is red
 *  (test-range-identity §10b) */
const vals = (m) => [...(m || new Map()).values()];
const CODE_CHANGE_SEED_MAX = 256;   // 主开发 r9612: the code-change keys a seed carries (the most recent): past it a later record of an older change draws as before
const FOLD_LINES_MAX = 64;          // the lines a pass keeps a card for its later folds (a hook's, a safety stop's: one or two in practice; a document's page pictures: a record a read)
const CARRIED = [
  { name: 'pendingToolCalls', ids: (mm) => vals(mm.pendingToolCalls).map((v) => v && v.msgId), word: 'window', why: 'a result whose call lies above the stamp is the older page\'s: the range pairs it (stage 1\'s far feed); the resident drops a result with no call of its own' },
  { name: 'taskMsgByToolUse', ids: (mm) => vals(mm.taskMsgByToolUse), word: 'window', why: 'a task card above the stamp closes on its older page through the range\'s live copy (stage 2a); the resident has no card to close and draws none' },
  { name: 'taskMsgByTaskId', ids: (mm) => vals(mm.taskMsgByTaskId), word: 'window', why: 'the same card by its task id: a close or a progress for a card above the stamp reaches no card here and draws none' },
  { name: 'userMessageIds', ids: (mm) => vals(mm.userMessageIds), word: 'window', why: 'a person\'s message drawn above the stamp: its queue chips and frame stamps edit that card only; an edit draws no card' },
  { name: '_shapeDrift', ids: (mm) => vals(mm._shapeDrift).map((v) => v && v.msgId), word: 'seed', why: 'a record shape that grew, carded once a conversation: the resident, seeded, draws no second drift card for a later record of that shape, and every page draws the drift card as the whole leaves it (the pass\'s own copy, kept whole: this map names it)', take: (mm) => [...(mm._shapeDrift || new Map())].map(([k, e]) => [k, { msgId: e && e.msgId, fields: [...((e && e.fields) || [])], enums: [...((e && e.enums) || [])] }]) },
  { name: '_codeChangeCards', ids: (mm) => vals(mm._codeChangeCards), word: 'seed', why: 'a code change or a pull request, carded once by its url: the resident, seeded, draws nothing for a later record of it, and every page draws the card as the whole leaves it (the pass\'s own copy, kept whole: this map names it); the seed carries the last CODE_CHANGE_SEED_MAX keys', take: (mm) => [...(mm._codeChangeCards || new Map())].slice(-CODE_CHANGE_SEED_MAX) },
  { name: '_notifKeys', ids: () => [], word: 'seed', why: 'a harness notice named again in one turn is dropped (its key seen in that turn): the resident, seeded with this turn\'s keys, drops it too — the whole draws it once, and so does the seam', take: (mm) => [...(mm._notifKeys || new Map())].filter(([, t]) => t === mm.turnIndex) },
  { name: '_autoAllowLines', ids: (mm) => vals(mm._autoAllowLines), word: 'window', why: 'the hub\'s auto-allow line edits its ask\'s card; the ask and its line come in one stretch of records, and an edit draws no card' },
  { name: '_webuiCopies', ids: (mm) => vals(mm._webuiCopies).map((v) => v && v.id), word: 'window', why: 'the hub\'s own live copy of a person\'s mid-turn send (raw._fromWebui), never a transcript record: the pass holds none, so no seed can carry one; it is claimed by its CLI record\'s uuid inside one load, and NO dedupe catches a copy above a stamp whose CLI record lies below it — a named limit (the copies are the running turn\'s, at the tail\'s end)' },
  { name: '_askIds', ids: (mm) => [...(mm._askIds || [])], word: 'window', why: 'a permission ask answered after the stamp settles its card above; a settle draws no card' },
  { name: '_lateWaiting', ids: (mm) => [...(mm._lateWaiting || [])], word: 'window', why: 'a late allow\'s wait ends on its card above; the end draws no card' },
  { name: '_initMsgId', ids: (mm) => [mm._initMsgId], word: 'window', why: 'the init card is the session\'s first frame (a stream record); its command list edits that card, never a second one' },
  { name: '_lastHookCard', ids: (mm) => [mm._lastHookCard && mm._lastHookCard.msgId], word: 'seed', why: 'a hook\'s second record within five seconds (the same hook again, or its payload twice) folds into the card before it: the resident, seeded, draws nothing for it, and the page above takes that record (pass.folds), so the longer output stands once', take: (mm) => { const h = mm._lastHookCard; return h && typeof h.name === 'string' && Number.isFinite(h.ts) ? { name: h.name, ts: h.ts, msgId: typeof h.msgId === 'string' ? h.msgId : null, outHead: typeof h.outHead === 'string' ? h.outHead : null } : null; } },
  { name: '_openSafetyStop', ids: (mm) => [mm._openSafetyStop && mm._openSafetyStop.id], word: 'seed', why: 'a safety stop is ONE card for its notice and its nudge: the resident, seeded with the open stop and the half its card holds, draws nothing for the other half, and the page above takes that record (pass.folds)', take: (mm) => { const s = mm._openSafetyStop; return s && typeof s.id === 'string' && Number.isFinite(s.turn) && (s.half === 'notice' || s.half === 'nudge') ? { id: s.id, turn: s.turn, half: s.half } : null; } },
  { name: '_farCuts', ids: () => [], word: 'window', why: 'a far cut struck in a view not proven whole joins its twin record inside that view (record 3326, on the train); the pass, proven whole, strikes none — nothing for a seed to carry' },
  { name: '_rewindAsked', ids: (mm) => [mm._rewindAsked && mm._rewindAsked.lastId], word: 'window', why: 'a rewind request is the hub\'s own live record, never in a transcript conversion' },
  { name: '_afloat', ids: (mm) => (mm._afloat || []).map((m) => m && m.id), word: 'window', why: 'an afloat message lands in the same stretch of records; a resident beginning below it holds none' },
];
/** 主开发 r9612 (must one): EVERY OTHER MAP OR SET THE CONVERTER CARRIES (src/message-manager.js, src/message-window.js,
 *  src/codex-message-manager.js), each with why it is not a merge — with CARRIED, WIRING, LET_GO and GLOBAL above, the census
 *  test-range-identity §10b reads the converter's source against: a map in none of them is red */
const NOT_A_MERGE = [
  { name: '_cmdOpen', why: 'the running turn\'s command calls with no output yet (B-60a0 U4 words, r14303): call ids for the Stop row\'s one fact, cleared at each turn start — never a key a later record folds by' },
  { name: 'messageIndex', why: 'the cards themselves, by id: the window\'s own index, never a key a later record folds by' },
  { name: '_peerMsgIds', why: 'the peer notes already drawn: the seed\'s own field (peers), carried by the seed as such' },
  { name: '_acts', why: 'a count of the acts on a person\'s own message (its chip): a number on a card, never a second card' },
  { name: '_askStash', why: 'control requests held until their tool card: stream records, never in a transcript, so no stamp falls between them' },
  { name: '_helperOrphans', why: 'helper asks held until their task card: control requests (stream records), never in a transcript' },
  { name: '_outcomeDriftStash', why: 'a rebuild\'s pending drift notes, written into the drift card at that rebuild\'s own end; a page draws the drift card as the pass leaves it' },
  { name: '_queuedMsgIds', why: 'the person\'s sends wearing a queued chip: the running turn\'s live state, never a transcript record\'s' },
  { name: '_cliPlaced', why: 'the hub\'s own send ids its CLI record placed: read only for the hub\'s live copies, which a transcript never holds' },
  { name: '_writesLostSeen', why: 'the hub\'s replay of a lost-writes notice against its live twin: one record seen twice at a rebuild, never a fold across records' },
  { name: '_fedUuids', why: 'the records a view not proven whole was fed while it converts (record 3326, on the train): read by a cut\'s anchor test, cleared at the conversion\'s end — never a fold' },
  { name: '_harnessTasks', why: 'the harness task list (TaskCreate / TaskUpdate rows): a side record the live stream emits as the todos meta, and only when it emits — a conversion draws no card from it' },
  { name: '_pendingTaskCreates', why: 'a TaskCreate call\'s subject until its result names the task\'s id: it feeds the harness task list above, never a card' },
  { name: '_addedKinds', why: 'the status bar\'s quiet chip of record kinds added: a count, never a card' },
  { name: '_floatFacts', why: 'an afloat message\'s placement facts: the afloat row\'s own (window, above), never a key a later record folds by' },
  { name: '_floatSeq', why: 'the order afloat messages went afloat: the afloat row\'s own (window, above), never a fold' },
  { name: '_landedFloats', why: 'the afloat messages that took their place: the afloat row\'s own (window, above), never a fold' },
  ...['_agentMsgSeen', '_collabByCall', '_collabSeen', '_lastRidKeys', 'pendingApprovals', 'streamingAgentMessages', 'streamingReasoningMessages', 'toolCallMessageIds', '_turns', '_inTurn', '_turnSaid'].map((name) => ({ name, why: 'the codex converter\'s: its harness has no pass (passable), so no seed and no stamp ever meet its maps' })),
];
/** 主开发 r9668 (the must): THE NAMED LOCALS — every other site in the converter's three files where a Map or a Set is MADE, by the name
 *  its statement gives it (a module's constant table, a function's local, an entry's own field sets, a class's process-wide set, an
 *  expression's temporary); test-range-identity §10b attributes every making site to a row or to this list, and a site it cannot
 *  attribute is red. RUN_STATE: the tables a converted manager holds that are no merge and no making site above (filled by the run) */
const CONVERTER_LOCALS = [
  ...['HANDLED_SYSTEM_SUBTYPES', 'KNOWN_IGNORED_RECORD_TYPES', 'KNOWN_IGNORED_SYSTEM_SUBTYPES', 'TERMINAL_TASK_STATUS', 'ITEM_COMPLETED_SKIPPED_TYPES', 'SKIPPED_EVENT_TYPES', 'SKIPPED_RECORD_TYPES', 'SKIPPED_RESPONSE_ITEM_TYPES'].map((name) => ({ name, why: 'a module\'s constant table of record kinds, filled once at load: never written by a record, never a card' })),
  { name: 'DRIFT_LEDGER', why: 'the process-wide drift ledger, a row a conversation and shape (its rows: «rows»): the System window\'s count, never a card' },
  { name: 'rows', why: 'one conversation\'s rows of the drift ledger above (DRIFT_LEDGER.get(conv) || new Map()), never a card' },
  ...['ks', 'live', 'named', 'out', 'said', '_kindsCounted'].map((name) => ({ name, why: 'a function\'s own local, made and dropped in one call: never state the converter keeps between records' })),
  ...['fields', 'enums', 'keys'].map((name) => ({ name, why: 'a drift entry\'s own field sets, inside a row of _shapeDrift or of the drift ledger: part of that row, not a table of its own' })),
  ...['MessageManager._seenShapeDrift', 'MessageManager._seenUnknownSubtypes', 'CodexMessageManager._seenShapeDrift', 'CodexMessageManager._seenUnknownRecords'].map((name) => ({ name, why: 'a class\'s process-wide set for telemetry said once a process: never a conversation\'s, never a card' })),
  { name: '(a temporary)', why: 'a set spread or iterated in the same expression ([...new Set(x)], for (… of new Set(x))): it lives for that expression only' },
];
const RUN_STATE = [
  { name: 'messages', why: 'the cards themselves, in their order: the window\'s own list (messageIndex is its index), never a key a later record folds by; the last one placed takes a document\'s next page pictures by its place alone, which the page above draws (pass.folds)' },
  { name: '_queue', why: 'the wrapper\'s prompt queue as last published (the hub\'s live queue, replaced whole at each publish): never a transcript\'s fold, never a card' },
];
/** the ids the carried fields name (their cards stay FULL in the window, whatever their age) — exactly the table's */
function namedIds(mm) {
  const out = new Set();
  for (const c of CARRIED) for (const id of c.ids(mm)) if (typeof id === 'string') out.add(id);
  return out;
}
/** the live pass: every new card stamped (mint order, mint line — non-enumerable: never on a card that leaves the hub); then, past
 *  twice the window, the cards older than the last WINDOW and named by nothing become rows */
function stampAndTrim(mm, ledger, st, line, windowSize) {
  const ms = mm.messages;
  for (const m of ms) if (!Number.isFinite(m.__ord)) {
    Object.defineProperty(m, '__ord', { value: st.ord++, enumerable: false, configurable: true, writable: true });
    Object.defineProperty(m, '__mline', { value: line, enumerable: false, configurable: true, writable: true });
    if (m.role === 'tool' && typeof m.id === 'string') ledger.noteToolId(m.id, line);
  }
  if (ms.length <= 2 * windowSize) return;
  const named = namedIds(mm), from = ms.length - windowSize, keep = [];
  for (let i = 0; i < ms.length; i++) {
    const m = ms[i];
    if (i >= from || named.has(m.id)) { keep.push(m); continue; }
    ledger.put(m, line); mm.messageIndex.delete(m.id);
  }
  mm.messages = keep;
}

const isSub = (r) => !!(r && (r.parent_tool_use_id || r.isSidechain));
/** a record with its line riding non-enumerable (the converter reads it; JSON of the record never sees it) */
function withLine(rec, line) {
  if (rec && typeof rec === 'object') Object.defineProperty(rec, '__line', { value: line, enumerable: false, configurable: true, writable: true });
  return rec;
}
/** the tool_use ids a tool_result record answers */
const resultIdsOf = (rec) => SEAM.toolResultIdsOf(rec);

/** THE MANAGER's DATA as one plain object (wiring and let-go fields out) + the cards' Symbol words beside it */
function snapshot(mm) {
  const data = {};
  for (const k of Object.keys(mm)) {
    if (WIRING.has(k) || LET_GO.has(k) || GLOBAL.has(k)) continue;
    const v = mm[k];
    if (typeof v === 'function') continue;
    data[k] = v;
  }
  const peers = [], stamps = [];
  for (const m of mm.messages || []) {
    if (m && m[PEER_RECORDED] !== undefined) peers.push([m.id, m[PEER_RECORDED]]);
    if (m && Number.isFinite(m.__ord)) stamps.push([m.id, m.__ord, m.__mline]);
  }
  return { blob: v8.serialize(data), peers, stamps };
}
/** a fresh manager carrying a checkpoint's data (its wiring its own) */
function restore(cp, { backend, prefix, threadId, mints, ledger }) {
  const mm = createMessageManager(backend, prefix, threadId ? { threadId } : undefined);
  Object.assign(mm, v8.deserialize(cp.blob));
  mm._live = false;
  mm._rkCounts = countsAt(mints, cp.line);
  mm._cliUserUuids = LET_GO_MAP;
  if (ledger) mm._ledger = ledgerView(ledger, cp.line, () => -1);
  if (cp.stamps && cp.stamps.length) { const byId = new Map(cp.stamps.map(([id, o, l]) => [id, [o, l]])); for (const m of mm.messages || []) { const s = byId.get(m.id); if (s) { Object.defineProperty(m, '__ord', { value: s[0], enumerable: false, configurable: true, writable: true }); Object.defineProperty(m, '__mline', { value: s[1], enumerable: false, configurable: true, writable: true }); } } }
  if (cp.peers.length) {
    const byId = new Map(cp.peers);
    for (const m of mm.messages || []) if (byId.has(m.id)) Object.defineProperty(m, PEER_RECORDED, { value: byId.get(m.id), enumerable: false, configurable: true, writable: true });
  }
  return mm;
}
/** ONE record into the manager, as convertHistory feeds it (a record that throws is skipped, never the rest) */
function feedOne(mm, rec) {
  try { mm._processMessage(rec, false); }
  catch (e) { console.error('[history-pass] record skipped:', e && e.message); }
}

/** THE PASS. `entries`: the file's records in order, each { line, start, rec } (start: its byte offset). → the pass:
 *  { feed(entries), finish(), checkpoints: [{ line, start, blob, peers }], results: Map(toolUseId → its first result line), fed } */
function createPass({ backend = 'claude', prefix = 'gap', threadId = null, every = CHECKPOINT_EVERY, window: windowSize = WINDOW, inputs = null, hashed = false } = {}) {
  const mm = createMessageManager(backend, prefix, threadId ? { threadId } : undefined);
  mm._live = false;
  const mints = new MintTable(), ledger = windowSize > 0 ? new Ledger() : null, st = { ord: 0 };
  mm._rkCounts = liveCounts(mints, mm);
  mm._cliUserUuids = LET_GO_MAP;
  let liveLine = -1;
  const marks = new Map();   // E4 stage 2a: ord → { k: the mark, at: the line of the record that set it }
  if (ledger) mm._ledger = ledgerView(ledger, Infinity, () => liveLine, marks);
  const checkpoints = [], results = new Map();
  // 主开发 r9612 (must two): THE LINES THAT FOLDED INTO A CARD (a hook's longer output, a safety stop's other half, a document's next page pictures): a page that draws the
  // card takes them past its end, as the whole does — the page below (or the seeded resident) draws nothing for them
  const folds = new Map();
  mm._noteFold = (card) => { if (!card || typeof card.id !== 'string') return; let a = folds.get(card.id); if (!a) folds.set(card.id, (a = [])); if (a.length < FOLD_LINES_MAX && a[a.length - 1] !== liveLine) a.push(liveLine); };
  let lastCp = -Infinity, prevKey, fed = 0, done = false, lastLine = -1;
  const pass = {
    backend, prefix, threadId, every, checkpoints, results, mm, mints, ledger, inputs, sig: inputsSig(inputs), marks, folds,
    // THE KEPT SEED (主开发 r9606 law b): a pass that may be kept hashes the file's own bytes as it walks them (every line, read or not:
    // a line past the line bound by its length), each checkpoint noting the digest of the bytes before it. r10299 (1): THE CHECK IS OF
    // THE SEED ITSELF — `digests` holds the digest at every checkpoint's start (kept when a thinning lets the checkpoint go) and at
    // every WANTED start (want(byte): a resident's own kept checkpoint, asked before the walk passes it); digestAt(byte) answers it
    hash: hashed ? crypto.createHash('sha1') : null, digests: hashed ? new Map() : null, wants: hashed ? new Set() : null,
    want(byte) { if (pass.wants && Number.isInteger(byte) && byte >= 0 && !pass.digests.has(byte)) pass.wants.add(byte); },
    digestAt(byte) { return pass.digests ? pass.digests.get(byte) : undefined; },
    /** the fold lines' bytes, counted in the pass's bound (codex.js passBytes) */
    foldBytes() { let n = 0; for (const a of folds.values()) n += 64 + 8 * a.length; return n; },
    get fed() { return fed; },
    get done() { return done; },
    get lastLine() { return lastLine; },
    feed(entries) {
      if (done) throw new Error('the pass has ended');
      withInputs(inputs, () => feedAll(entries));
      return pass;
    },
    /** the file's real end: the converter's one end (a trailing rewind's row stands, a streaming card closes) */
    finish() { if (!done) { withInputs(inputs, () => mm._finishHistory()); done = true; } return pass; },
    /** THE BUDGET's THINNING (the ten lines §6; the probe's 1 GiB held 82.3 MiB of checkpoints): every other checkpoint goes — the first
     *  stays — and the spacing doubles from here on; a range restores from the nearest kept one (a longer warm-up), equal all the same.
     *  → the bytes let go (0: fewer than two to thin) */
    thin() {
      if (checkpoints.length < 2) return 0;
      let freed = 0; const kept = checkpoints.filter((c, i) => { if (i % 2 === 0) return true; freed += c.blob.length; return false; });
      checkpoints.length = 0; for (const c of kept) checkpoints.push(c);
      pass.every *= 2;
      return freed;
    },
  };
  const hashOf = (e) => { if (!pass.hash || !pass.wants.has(e.start)) return; pass.wants.delete(e.start); pass.digests.set(e.start, pass.hash.copy().digest('hex')); };
  const hashIn = (e) => { if (pass.hash) pass.hash.update(e.raw ? e.raw : Buffer.from(`\u0000${e.len | 0}\n`)); };
  function feedAll(entries) {
    for (const e of entries) {
      const rec = e.rec;
      hashOf(e);
      if (!rec || typeof rec !== 'object' || isSub(rec)) { hashIn(e); continue; }
      const key = SEAM.runKeyOf(rec), runStart = key === null || key !== prevKey;
      if (runStart && !mm._pendingRowCut && (checkpoints.length === 0 || e.start - lastCp >= pass.every)) {
        const hashAt = pass.hash ? pass.hash.copy().digest('hex') : null;   // the kept seed: the digest of the bytes before it
        checkpoints.push({ line: e.line, start: e.start, ...snapshot(mm), ord: st.ord, ...(hashAt ? { hashAt } : {}) });   // stage 2a: the mint order's counter, so a range stamps as the pass did
        if (hashAt) pass.digests.set(e.start, hashAt);
        lastCp = e.start;
      }
      hashIn(e);
      for (const id of resultIdsOf(rec)) if (!results.has(id)) results.set(id, e.line);
      liveLine = e.line;
      feedOne(mm, withLine(rec, e.line));
      if (ledger) stampAndTrim(mm, ledger, st, e.line, windowSize);
      prevKey = key; fed++; lastLine = e.line;
    }
  }
  return pass;
}

/** THE RANGE [a, b) of a pass: → { messages, from, to, cp } — the cards the lines [a, b) mint, as the whole draws them (ids, turns,
 *  pairing). `entryAt(line)` → that line's { line, start, rec } or null (a blank or broken line). The checkpoint is the nearest at or
 *  below a; the lines from it to a are fed with their cards not answered. A call minted in the range whose result lies at or past b
 *  is paired by feeding its result line once (its own cards not answered). */
function rangeAt(pass, entryAt, a, b, opts) { return withInputs(pass.inputs, () => rangeIn(pass, entryAt, a, b, opts)); }
/** opts.ceil: the resident's first line — the records at and past it are the resident's; the range never feeds them to close its own
 *  card (r9089 (4): no words twice at the seam); its last card is closed as the whole would close it there.
 *  WHAT STANDS BESIDE A PAGE (主开发 r18016). The resident is numbered from its own first line and knows nothing above it (no seed since 2.369.462), and a page the hub drew by itself knows its own lines
 *  alone: each draws a record that completes a card of another page in a card of its own. So a range takes such records only as far as pages of the pass stand below it: `apartBelow` = the page right
 *  below was drawn by itself (none past b), else to `ceil`; and under a page drawn by itself (`apartAbove`) it draws them itself, for that one has not got them.
 *  TOLD OF A HOOK, A SAFETY STOP AND A DOCUMENT's PAGE PICTURES. NAMED: what a later record adds to a code change's card or to a card of a grown shape is not fitted so: under a page drawn by itself no page
 *  shows it, and the page above the list shows it in its card though the list has it in one of its own.
 *  `anew`: `entryAt` makes a line's record at each ask (the worker parses it from the file), so it is fed as it is; else a copy of it, for a record fed twice must not carry the first feed's marks */
function rangeIn(pass, entryAt, a, b, { ceil = null, apartBelow = false, apartAbove = false, anew = false } = {}) {
  let cp = null;
  for (const c of pass.checkpoints) { if (c.line <= a) cp = c; else break; }
  if (!cp) throw new Error(`no checkpoint at or below line ${a}`);
  const mm = restore(cp, pass), fresh = anew ? asRead : freshOf;
  // E4 stage 2a: the range's new cards take the PASS's mint order (its own rule: after each record, every unstamped card in order), so a
  // range card's __ord is its pass card's — the key of the marks the pass recorded
  const st = { ord: Number.isFinite(cp.ord) ? cp.ord : null };
  // …AND A CARD THE PASS HAS NOT GOT SPENDS NO NUMBER (`cutOff`: this page's card → the pass's card that its record went into, above the page): one too many and every card behind it took its neighbour's
  // mark, and none the pass's own copy
  const cutOff = new Map(), openAt = new Map();   // `openAt` (apartAbove): the cards standing open above the page, by kind → { id, hook }
  const apartOf = (m, line) => {
    const kind = mm._lastHookCard && mm._lastHookCard.msgId === m.id ? 'hook' : mm._openSafetyStop && mm._openSafetyStop.id === m.id ? 'stop' : m.imageAttachment === true ? 'pages' : null, was = kind && openAt.get(kind);
    if (!was) return false;
    openAt.delete(kind);
    if (!((pass.folds && pass.folds.get(was.id)) || []).includes(line)) return false;
    cutOff.set(m.id, was.id);
    // what follows is judged as the pass judged it: a hook's next record against the first one's words and time, and a stop that has both halves is over
    if (kind === 'hook') mm._lastHookCard = { ...was.hook, msgId: m.id }; else if (kind === 'stop') mm._openSafetyStop = null;
    return true;
  };
  // ONLY WHAT THE RECORD MADE IS LOOKED AT (`made`: every writer of a card puts it in the list by `_place`), never the list: from the checkpoint to the page stand up to ten thousand records, and a look through
  // every card at each of them made a page of a conversation of small records come after half a second
  let made = []; const place = mm._place; mm._place = function placed(msg, o) { made.push(msg); return place.call(this, msg, o); };
  const stamp = (line) => {
    if (!made.length) return;
    const got = made.map((m) => [mm.messages.lastIndexOf(m), m]).filter(([i]) => i >= 0).sort((x, y) => x[0] - y[0]); made = [];
    if (st.ord === null) return;
    for (const [, m] of got) if (!Number.isFinite(m.__ord)) Object.defineProperty(m, '__ord', { value: openAt.size && apartOf(m, line) ? -1 : st.ord++, enumerable: false, configurable: true, writable: true });
  };
  const feedS = (mm2, r) => { feedOne(mm2, r); stamp(r.__line); };
  for (let k = cp.line; k < a; k++) { const r = fresh(entryAt(k)); if (r) feedS(mm, r); }
  if (apartAbove) {
    const last = mm._lastPlaced() || null;
    if (mm._lastHookCard) openAt.set('hook', { id: mm._lastHookCard.msgId, hook: mm._lastHookCard });
    if (mm._openSafetyStop) openAt.set('stop', { id: mm._openSafetyStop.id });
    if (last && last.imageAttachment === true) openAt.set('pages', { id: last.id });
    mm._lastHookCard = null; mm._openSafetyStop = null; mm._listFacts = { behind: new Map(), end: null, shut: last };   // (`shut`: no picture record goes on in that card)
  }
  const before = new Set(mm.messageIndex.keys());
  for (let k = a; k < b; k++) { const r = fresh(entryAt(k)); if (r) feedS(mm, r); }
  const inRange = new Set([...mm.messageIndex.keys()].filter((id) => !before.has(id)));
  // THE STEPS AFTER b, as the whole takes them: a range's card stays OPEN to the records after it while it streams: the next text record
  // may write into it (the stream), and the next text, call or message closes it, whatever card was laid behind it (B-4fba: _openText, src/message-manager.js).
  // Those records are fed, their own cards not answered, until the range's cards are FROZEN as the whole
  // leaves them; at the file's real end the whole's one end runs. Nothing else past b is read here (a call's far result: below).
  const frozen = () => !mm.messages.some((m) => inRange.has(m.id) && m.status === 'streaming');
  let k = b;
  // 主开发 r9225 (the round's must): the ceiling holds ONLY for a range ending AT or BEFORE it — the page directly above the resident.
  // A jump read past it (the minimap's, a search's, the pages read downward after it: whole=1) feeds on until its cards freeze, as the
  // whole does — else a message straddling such a page's end lost its later words in every page. Here, so every caller holds it.
  // 主开发 r18016: …AND NOT PAST ITS OWN END where the page below was drawn by the hub itself (`apartBelow`): that one draws every record of its lines, as the resident does of its own. `edge`: the line from
  // which another draws what completes this page's cards; null: none does
  const useCeil = ceil != null && b <= ceil;
  const edge = apartBelow ? b : useCeil ? ceil : null;
  const stop = edge !== null ? Math.min(edge - 1, pass.lastLine) : pass.lastLine;
  while (!frozen() && k <= stop) { const r = fresh(entryAt(k)); if (r) feedS(mm, r); k++; }
  const atSeam = new Set();   // the cards this range closes at the seam: their later words are the resident's (never a live copy, stage 2a)
  if (!frozen() && edge !== null && k >= edge) { for (const m of mm.messages) if (inRange.has(m.id) && m.status === 'streaming') atSeam.add(m.id); mm._finalizeStreaming(false); }   // the words of what stands below stay there: this card closes at the seam
  else if (!frozen() && pass.done && k > pass.lastLine) mm._finishHistory();
  const minted = mm.messages.filter((m) => inRange.has(m.id));
  const far = [...new Set(minted.filter((m) => m.role === 'tool' && m.status === 'pending' && m.toolCallId && pass.results.has(m.toolCallId)).map((m) => pass.results.get(m.toolCallId)).filter((l) => l >= k))].sort((x, y) => x - y);
  for (const l of far) { const r = fresh(entryAt(l)); if (r) feedS(mm, r); }
  // 主开发 r9612 (must two), r18016: A SEAM LOSES NO WORDS. A card of a fold kind drawn here takes the later records that complete it, as the whole does: a hook's, a safety stop's and a document's page
  // pictures (主开发 r16782: records of pictures alone, one behind another, are ONE card) — the lines that folded into it in the pass (pass.folds), fed once (they only fold); a code-change card's and a drift
  // card's — the pass's own copy (this page's card with its content as the whole leaves it: those maps name it, so the pass keeps it whole). ONLY THOSE BELOW WHICH THE PASS DRAWS (`till`, the head): there
  // the page they stand on draws nothing for them; from there on they stand in a card of their own, so this page's copy is never the pass's, which holds them. At most
  // FOLD_LINES_MAX lines a card: a sixty-fifth completing line is not drawn (a named limit)
  const till = edge ?? Infinity;
  const folded = (m) => (pass.folds && pass.folds.get(cutOff.get(m.id) || m.id)) || [], taken = (m) => folded(m).filter((l) => l >= k && l < till);
  for (const m of minted) if (folded(m).some((l) => l >= till) || (edge !== null && m.imageAttachment === true && folded(m).length >= FOLD_LINES_MAX)) atSeam.add(m.id);   // (past the bound no line is noted: where the rest stand is not known)
  {
    const fl = [...new Set(minted.flatMap(taken).filter((l) => !far.includes(l)))].sort((x, y) => x - y);
    for (const l of fl) { const r = fresh(entryAt(l)); if (r) feedS(mm, r); }
  }
  // E4 stage 2a (主开发 r9280 (3)): THE CUTS PAST THE RANGE's END — a card the range drew unmarked takes the mark the pass set it by a
  // record at or past b (the whole's final mark)
  if (pass.marks && pass.marks.size) for (const m of minted) {
    if (m.rewound || !Number.isFinite(m.__ord)) continue;
    const mk = pass.marks.get(m.__ord);
    if (mk && mk.at >= b && (!mk.exact || rewoundByRecord([m], mk.exact).length === 1)) m.rewound = mk.k;   // stage 2b: never on a hash alone
  }
  // (4) THE CARRIED CARDS: a card the pass still holds FULL — every card its converter carries (an open task, a pending call, the last
  // hook card…: namedIds) and its window's last cards — is answered as the pass's live copy: its final state, the whole's. A card that
  // left as a ledger row (a task closed, then more than the window's cards after it) keeps the range's copy: stage 2b's edit log
  // — never a card this range closed at the seam (its live copy holds the resident's words: r9089 (4), no words twice)
  // — and only THE SAME CARD: its mint order the range card's (the gate at 010ab004a: a key-less record's notice and its drift card counted
  // as one key — the pass's index named the drift card by the notice's id: a name in two was never counted, hashPair)
  const messages = minted.map((m) => { const live = atSeam.has(m.id) ? null : pass.mm.messageIndex.get(m.id); return live && Number.isFinite(m.__ord) && live.__ord === m.__ord ? structuredCloneRec(live) : m; });
  for (const m of messages) {
    if (m.noticeKind === 'code-change-published') { const live = pass.mm.messageIndex.get(m.id); if (live && live !== m && live.noticeKind === m.noticeKind && Array.isArray(live.content)) m.content = structuredCloneRec(live.content); continue; }
    if (m.noticeKind !== 'unknown-fields' || !m.content || !m.content[0]) continue;
    // the DRIFT card from the pass's own window (kept whole there: its map names it) — found by kind, shape and the fields this page's
    // copy holds, never by id (the pass's index named a drift card by its notice's id: stage 2a's gate at 010ab004a, hashPair)
    const b0 = m.content[0], has = Array.isArray(b0.fields) ? b0.fields : [];
    const live = pass.mm.messages.find((x) => x !== m && x.noticeKind === 'unknown-fields' && Array.isArray(x.content) && x.content[0] && x.content[0].shape === b0.shape && has.every((f) => (x.content[0].fields || []).includes(f)));
    if (live) m.content = structuredCloneRec(live.content);
  }
  return { messages, from: a, to: b, cp: cp.line };
}
/** a record fed twice (the pass, then a range) must not carry the first feed's marks: a deep copy of its data */
function structuredCloneRec(rec) { return v8.deserialize(v8.serialize(rec)); }
/** a line's record as a restored manager is fed it: a fresh copy, its line riding (a sub-agent's record, a blank or broken line: null) */
const freshOf = (e) => (e && e.rec && typeof e.rec === 'object' && !isSub(e.rec) ? withLine(structuredCloneRec(e.rec), e.line) : null);
const asRead = (e) => (e && e.rec && typeof e.rec === 'object' && !isSub(e.rec) ? withLine(e.rec, e.line) : null);

/** THE RESIDENT's SEED at line L, its stamp's line (the ten lines §1, finds 7 / 16 / 27): what a resident converted from L needs to mint
 *  the whole's ids and turn numbers — the turn count at L, and for every key the records [L, end) mint, its cards before L. → { line,
 *  turnIndex, counts: [[key, n], …] } (n > 0 only). A key's count is read at its FIRST touch from L on, before any mint of its own
 *  there. `entryAt` as rangeAt's; the pass must have passed `end` (its mint table is read «as of» the checkpoint, plus the warm-up) */
function seedAt(pass, entryAt, L, end) { return withInputs(pass.inputs, () => seedIn(pass, entryAt, L, end)); }
function seedIn(pass, entryAt, L, end) {
  let cp = null;
  for (const c of pass.checkpoints) { if (c.line <= L) cp = c; else break; }
  if (!cp) throw new Error(`no checkpoint at or below line ${L}`);
  const mm = restore(cp, pass);
  for (let k = cp.line; k < L; k++) { const r = freshOf(entryAt(k)); if (r) feedOne(mm, r); }
  const turnIndex = mm.turnIndex, base = mm._rkCounts, first = new Map();
  // what the converter looks back at across the stamp: the 12-card look (a queued command, a peer note without its id) and the peer
  // ids already drawn (its FIFO of 500) — as they stand at L
  const look = mm.messages.slice(-12).map((m) => ({ role: m.role, text: m.role === 'user' ? (m.content || []).map((b) => (b && b.text) || '').join('') : '', ...(m.role === 'user' && m[PEER_RECORDED] !== undefined ? { peer: m[PEER_RECORDED] } : {}) }));
  const peers = [...(mm._peerMsgIds || [])];
  const lp = typeof mm._lastPlaced === 'function' ? mm._lastPlaced() : null;
  const streamAbove = !!(lp && lp.role === 'assistant' && lp.status === 'streaming' && lp.content && lp.content[0] && lp.content[0].type === 'text');   // the converter writes the next text record into it
  // E4 seed unit (r9555): the merge-by-key maps as they stand at L (the table's «seed» rows)
  const merge = {}; for (const c of CARRIED) if (c.word === 'seed') merge[c.name] = c.take(mm);
  const touch = (k) => { if (!first.has(k)) first.set(k, base.get(k) || 0); };
  mm._rkCounts = { get: (k) => { touch(k); return base.get(k); }, set(k, n) { touch(k); base.set(k, n); return this; }, has: (k) => { touch(k); return base.has(k); } };
  for (let k = L; k < end; k++) { const r = freshOf(entryAt(k)); if (r) feedOne(mm, r); }
  return { line: L, turnIndex, counts: [...first].filter(([, n]) => n > 0), look, peers, merge, ...(streamAbove ? { streamAbove: true } : {}) };
}
/** a fresh manager seeded before its first record (the manager's own applySeed: the device bundle carries the manager, never this file) */
function applySeed(mm, seed) { return mm && typeof mm.applySeed === 'function' ? mm.applySeed(seed) : mm; }
/** does this harness's converter carry the pass's hooks (src/message-manager.js _cutCards / _cardById, the per-record step)? */
const PASSABLE = new Map();
function passable(backend) {
  if (!PASSABLE.has(backend)) { let yes = false; try { const mm = createMessageManager(backend, 'probe'); yes = typeof mm._cutCards === 'function' && typeof mm._cardById === 'function' && typeof mm._processMessage === 'function' && typeof mm.applySeed === 'function'; } catch { yes = false; } PASSABLE.set(backend, yes); }
  return PASSABLE.get(backend);
}

// ── THE KEPT SEED (主开发 r9606, the ten lines of 12-08 03:40Z, r10160): a pass's state kept on disk so a later open of a long
// conversation resumes from it instead of walking the whole file. ONE v8 blob: its FORMAT VERSION beside the pass's INPUTS MARK (a state
// another hub wrote is dropped, never restored into another shape — r10160 (b)); the file it names; one checkpoint of the pass (keptCheckpoint; a run
// start: a checkpoint is never taken mid-run) with the digest of the file's bytes before it; the mint table's columns (read as of the
// checkpoint's line, as a range reads them). No ledger: the leg compares a kept seed with the whole's (test-range-identity §27).
const KEPT_V = 2;   // 2: a table written before counted one name in two as minted once at most (hashPair)
const KEPT_CP = ['line', 'start', 'blob', 'peers', 'stamps', 'ord', 'hashAt'], KEPT_MINTS = ['cap', 'n', 'hi', 'lo', 'line', 'multi'];
/** 主开发 r10299 (2): THE SHAPE MARK — what a kept state's blob depends on, COMPUTED, never kept by hand: the format version, the
 *  converter's field tables (each carried field with its word, every other map by name, the named locals, the run state, wiring,
 *  let-go, global), the fields a fresh manager of the backend owns (name and kind) and the fields a state writes of its checkpoint and
 *  mint table. A state another converter wrote carries another mark: dropped («version»), never restored into this shape */
const kindOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : v instanceof Map ? 'map' : v instanceof Set ? 'set' : typeof v);
function shapeOf(backend) {
  const mm = createMessageManager(backend, 'gap');
  const own = Object.keys(mm).filter((k) => !WIRING.has(k) && !LET_GO.has(k) && !GLOBAL.has(k) && typeof mm[k] !== 'function').sort().map((k) => [k, kindOf(mm[k])]);
  return { v: KEPT_V, carried: CARRIED.map((c) => [c.name, c.word]), notAMerge: NOT_A_MERGE.map((c) => c.name), locals: CONVERTER_LOCALS.map((c) => c.name),
    run: RUN_STATE.map((c) => c.name), wiring: [...WIRING], letGo: [...LET_GO], global: [...GLOBAL], own, cp: KEPT_CP, mints: KEPT_MINTS };
}
const markOf = (shape) => crypto.createHash('sha256').update(JSON.stringify(shape)).digest('hex').slice(0, 32);
const MARKS = new Map();   // backend → its mark (made once a process: one fresh manager)
function keptMark(backend = 'claude') { let m = MARKS.get(backend); if (!m) { m = markOf(shapeOf(backend)); MARKS.set(backend, m); } return m; }
/** the kept state's file name (law d): opaque — a hash of the file's identity, the prefix and the thread, never a path, a title or words */
const keptName = (dev, ino, prefix, threadId) => crypto.createHash('sha256').update(`${dev}:${ino}:${prefix}:${threadId || ''}`).digest('hex');
/** the checkpoint a kept state carries: the newest that begins at or before the byte `below` (a list opened later begins behind it), else the last one */
function keptCheckpoint(pass, below = Infinity) {
  const all = (pass && pass.checkpoints) || [];
  return all.findLast((c) => c.start <= below) || all[all.length - 1] || null;
}
/** → the kept state's bytes (a Buffer), or null when the pass cannot be kept (not hashed, no checkpoint) */
function keptOf(pass, file, cp = keptCheckpoint(pass)) {
  if (!pass || !pass.hash || !cp || typeof cp.hashAt !== 'string') return null;
  const t = pass.mints;
  return v8.serialize({ v: KEPT_V, mark: keptMark(pass.backend), sig: pass.sig, backend: pass.backend, prefix: pass.prefix, threadId: pass.threadId, file,
    cp: Object.fromEntries(KEPT_CP.map((k) => [k, k === 'stamps' ? cp.stamps || [] : cp[k]])),
    mints: Object.fromEntries(KEPT_MINTS.map((k) => [k, k === 'multi' ? [...t.multi] : t[k]])) });
}
const isInt = (x) => Number.isInteger(x) && x >= 0;
/** a kept state's bytes → { state, pass } (a pass-like object a seed reads: one checkpoint, the mint table) | { bad } — NEVER throws:
 *  bytes past `maxBytes`, a blob that does not parse (cut short, noise), another version, or any field of another shape is `bad` */
function keptParse(buf, { maxBytes = Infinity, sig = null } = {}) {
  if (!buf || typeof buf.length !== 'number') return { bad: 'none' };
  if (buf.length > maxBytes) return { bad: 'too-large' };
  let s;
  try { s = v8.deserialize(buf); } catch { return { bad: 'unreadable' }; }
  if (!s || typeof s !== 'object') return { bad: 'unreadable' };
  if (s.v !== KEPT_V) return { bad: 'version' };
  let mark = null; try { mark = typeof s.backend === 'string' ? keptMark(s.backend) : null; } catch { mark = null; }
  if (!mark || s.mark !== mark) return { bad: 'version' };   // r10299 (2): another converter's shape
  if (sig !== null && s.sig !== sig) return { bad: 'inputs' };
  const f = s.file, cp = s.cp, m = s.mints;
  const shaped = f && typeof f === 'object' && isInt(f.size) && isInt(f.byte) && typeof f.head === 'string' && f.ino != null && f.dev != null
    && cp && isInt(cp.line) && isInt(cp.start) && cp.blob instanceof Uint8Array && Array.isArray(cp.peers) && Array.isArray(cp.stamps) && typeof cp.hashAt === 'string'
    && m && isInt(m.cap) && m.cap > 0 && (m.cap & (m.cap - 1)) === 0 && isInt(m.n) && m.n <= m.cap
    && m.hi instanceof Uint32Array && m.lo instanceof Uint32Array && m.line instanceof Int32Array && m.hi.length === m.cap && m.lo.length === m.cap && m.line.length === m.cap
    && Array.isArray(m.multi) && m.multi.every((x) => Array.isArray(x) && typeof x[0] === 'string' && Array.isArray(x[1]) && x[1].every(Number.isInteger))
    && typeof s.backend === 'string' && typeof s.prefix === 'string' && cp.start <= f.byte && f.byte <= f.size;
  if (!shaped) return { bad: 'shape' };
  const mints = new MintTable();
  mints.cap = m.cap; mints.n = m.n; mints.hi = m.hi; mints.lo = m.lo; mints.line = m.line; mints.multi = new Map(m.multi);
  const kcp = { line: cp.line, start: cp.start, blob: Buffer.from(cp.blob.buffer, cp.blob.byteOffset, cp.blob.byteLength), peers: cp.peers, stamps: cp.stamps, ord: cp.ord, hashAt: cp.hashAt };
  return { state: s, pass: { backend: s.backend, prefix: s.prefix, threadId: s.threadId || null, checkpoints: [kcp], mints, ledger: null, inputs: null } };
}

/** tests only: a narrow hash (4 bits plants collisions by count); null restores the 64-bit pair */
function _setHashBitsForTest(bits) { HASH_MASK = bits == null ? 0xffffffff : ((1 << bits) - 1) >>> 0; }

module.exports = { createPass, rangeAt, seedAt, applySeed, passable, CARRIED, NOT_A_MERGE, CONVERTER_LOCALS, RUN_STATE, WIRING, LET_GO, GLOBAL, CODE_CHANGE_SEED_MAX, FOLD_LINES_MAX, withInputs, inputsSig, withLine, CHECKPOINT_EVERY, WINDOW, MintTable, Ledger, KEPT_V, keptName, keptCheckpoint, keptOf, keptParse, keptMark, _shapeOfForTest: shapeOf, _markOfForTest: markOf, _setHashBitsForTest };
