'use strict';
// PURE: THE ROWS OF THE CARDS THAT LEFT (B-54e3, E8 cut (ii), unit 13's pure half; 主开发 r15606; lane lg-vault-file).
//
// A hub that lets the oldest cards of a conversation go keeps ONE ROW for each: its id, its record's id, its line in the file, what kind of
// card it was, and whether it was taken back. A row's place in the table IS the card's position, so positions count on as if nothing had
// left: rows first, then the list (`Held`). Nothing here knows when a card may leave (unit 14) or what a page is told (units 11 and 12).
// NOTHING CALLS THIS FILE YET.
//
// - EVERY ID IS HELD EXACTLY, never as a hash alone (主开发 r9480's law for a mark): a record's uuid as its sixteen bytes, any other word
//   as it is; a card's id as its own bytes, without the head every id of a view shares.
// - A ROW HAS NO WORDS. What a rewind gives back to the composer is the CLI's own answer, or the file's line.
// - THE MARK STAYS WITH THE ROW. What a rewind took back is said by a LATER record of the file, so a page that ends before that record
//   draws the message as if it stood: `strikePage` puts the mark back on it.
// - TYPED COLUMNS, NO OBJECT A ROW: a walk hands its visitor ONE row object that moves (never keep it; `at(i)` gives one to keep).
// - A long history leaves in SLICES: `stage` writes rows nobody reads yet, `commit` shows them all at once.
const { isPersonPrompt, startsATurn } = require('./rewind-cut.js');
const { REWOUND_KINDS } = require('./rewind-ops.js');

const ROLES = Object.freeze([undefined, 'user', 'assistant', 'tool', 'system']);
const LED = 1, UUID = 2, ODD = 4, BATCH = 8, CUT_NOTICE = 16, NOTICE = 32, ORIGIN = 64, SYNTHETIC = 128, MID_TURN = 256, NO_OPENER = 512, NEVER_RAN = 1024, OWED = 2048;
const COLUMNS = Object.freeze([['idAt', Uint32Array], ['idLen', Uint16Array], ['idHash', Uint32Array], ['u0', Uint32Array], ['u1', Uint32Array], ['u2', Uint32Array], ['u3', Uint32Array],
  ['lines', Int32Array], ['roles', Uint8Array], ['flags', Uint16Array], ['marks', Uint8Array]]);
const ROW_BYTES = COLUMNS.reduce((n, [, T]) => n + T.BYTES_PER_ELEMENT, 0);
const ID_MAX = 0xffff;   // bytes: an id past it cannot be held

const HEX = new Int8Array(128).fill(-1);
for (let i = 0; i < 16; i++) HEX['0123456789abcdef'.charCodeAt(i)] = i;
const word = new Uint32Array(4);   // the sixteen bytes `packUuid` read last
/** a uuid as the CLI writes it (lower case, four dashes) → its bytes in `word`; any other text → false: it is kept as it is */
function packUuid(s) {
  if (s.length !== 36) return false;
  let v = 0, n = 0;
  for (let i = 0; i < 36; i++) {
    const c = s.charCodeAt(i);
    if (i === 8 || i === 13 || i === 18 || i === 23) { if (c !== 45) return false; continue; }
    const h = c < 128 ? HEX[c] : -1;
    if (h < 0) return false;
    v = (v << 4) | h;
    if ((++n & 7) === 0) { word[(n >> 3) - 1] = v; v = 0; }
  }
  return true;
}
const hex8 = (x) => x.toString(16).padStart(8, '0');
function hashOf(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return h >>> 0; }
const markOf = (kind) => (REWOUND_KINDS.includes(kind) ? REWOUND_KINDS.indexOf(kind) : REWOUND_KINDS.indexOf('rollback')) + 1;

/** ONE ROW, read as a card by what reads a rewind (src/rewind-cut.js, src/rewind-door.js, src/rewind-ops.js). A word a row knows only as
 *  «there was one» is said as '#notice' / '#origin'. */
class Row {
  constructor(rows, i) { this._r = rows; this._i = i; }
  get _f() { return this._r.flags[this._i]; }
  get id() { return this._r.idOf(this._i); }
  get uuid() { return this._r.uuidOf(this._i); }
  get srcLine() { const l = this._r.lines[this._i]; return l < 0 ? null : l; }
  get role() { return ROLES[this._r.roles[this._i]]; }
  get rewound() { return REWOUND_KINDS[this._r.marks[this._i] - 1]; }
  get noticeKind() { const f = this._f; return f & CUT_NOTICE ? 'rewound' : f & NOTICE ? '#notice' : null; }
  get originKind() { return this._f & ORIGIN ? '#origin' : null; }
  get synthetic() { return (this._f & SYNTHETIC) !== 0; }
  get midTurn() { return (this._f & MID_TURN) !== 0; }
  get afloat() { return false; }   // a message nobody read yet never leaves
  get batchOf() { return this._f & BATCH ? this._r.side.get(this._r.idAt[this._i]).batchOf : null; }
  get startsTurn() { return this._f & NO_OPENER ? false : undefined; }
  get queueState() { return this._f & NEVER_RAN ? 'removed' : null; }
}

class HistoryRows {
  /** `lead` = the head every id of this view begins with (`<conversation>:`) */
  constructor({ lead = '' } = {}) {
    this.lead = String(lead); this.n = 0; this.written = 0; this.struck = 0;
    this.side = new Map();   // the few rows with a word no column holds, by the place of their id's bytes (it never moves)
    this.cap = 0; this._grow(256); this.text = Buffer.alloc(8192); this.used = 0;
  }
  _grow(cap) { for (const [f, T] of COLUMNS) { const a = new T(cap); if (this.cap) a.set(this[f].subarray(0, this.written)); this[f] = a; } this.cap = cap; }

  /** A card that is about to leave → its row, behind the last one: nobody reads it before `commit`. `line` = its line in the file as the
   *  caller knows it (a card drawn live carries none), or null. `owed` = the card itself is kept beside the list, in this place.
   *  → false: this card cannot be held as a row (no id, or one that does not come back the same; a message nobody read yet). */
  stage(card, line = null, { owed = false } = {}) {
    const id = card && typeof card.id === 'string' ? card.id : '';
    if (!id || card.afloat) return false;
    const led = !!this.lead && id.length > this.lead.length && id.startsWith(this.lead), own = led ? id.slice(this.lead.length) : id, bytes = Buffer.byteLength(own);
    if (bytes > ID_MAX || (bytes !== own.length && Buffer.from(own).toString() !== own)) return false;
    if (this.written === this.cap) this._grow(Math.ceil(this.cap * 1.25));
    if (this.used + bytes > this.text.length) { const t = Buffer.alloc(Math.ceil((this.used + bytes) * 1.25)); this.text.copy(t, 0, 0, this.used); this.text = t; }
    const i = this.written++, at = this.used;
    this.used += this.text.write(own, at);
    this.idAt[i] = at; this.idLen[i] = bytes; this.idHash[i] = hashOf(own);
    this.lines[i] = Number.isInteger(line) && line >= 0 && line <= 0x7fffffff ? line : -1;
    this.roles[i] = Math.max(0, ROLES.indexOf(card.role)); this.marks[i] = card.rewound ? markOf(card.rewound) : 0;
    let f = led ? LED : 0, side = null;
    if (typeof card.uuid === 'string' && card.uuid) {
      f |= UUID;
      if (packUuid(card.uuid)) { this.u0[i] = word[0]; this.u1[i] = word[1]; this.u2[i] = word[2]; this.u3[i] = word[3]; } else { f |= ODD; this.u0[i] = 0; side = { uuid: card.uuid }; }
    }
    if (card.batchOf) { f |= BATCH; (side || (side = {})).batchOf = card.batchOf; }
    if (side) this.side.set(at, side);
    if (card.noticeKind) f |= card.noticeKind === 'rewound' ? CUT_NOTICE : NOTICE;
    if (card.originKind) f |= ORIGIN;
    if (card.synthetic) f |= SYNTHETIC;
    if (card.midTurn) f |= MID_TURN;
    if (card.startsTurn === false) f |= NO_OPENER;
    if (card.queueState === 'removed' || card.queueState === 'stopped') f |= NEVER_RAN;
    if (owed) f |= OWED;
    this.flags[i] = f;
    return true;
  }
  /** every staged row is a row from now on → how many there are */
  commit() { for (let i = this.n; i < this.written; i++) if (this.marks[i]) this.struck++; this.n = this.written; return this.n; }
  /** …or none of them is (a card changed meanwhile, the trim is off) */
  unstage() {
    if (this.written === this.n) return;
    for (let i = this.n; i < this.written; i++) this.side.delete(this.idAt[i]);
    this.used = this.idAt[this.n]; this.written = this.n;
  }
  /** a card that goes from its place (a card owed, entering the list again at its end): what stood after it moves one down, as in a list
   *  that lost nothing. Staged rows are written behind the last row: none may wait */
  drop(i) {
    if (this.written !== this.n || !(i >= 0 && i < this.n)) return false;
    if (this.marks[i]) this.struck--;
    this.side.delete(this.idAt[i]);
    for (const [f] of COLUMNS) this[f].copyWithin(i, i + 1, this.n);
    this.n--; this.written--;
    return true;
  }
  /** the owed card at `i` is owed no longer: its row stands for it, as the card is now */
  settle(i, card) {
    if (!(i >= 0 && i < this.n) || !(this.flags[i] & OWED)) return false;
    this.flags[i] &= ~OWED;
    if (card && card.rewound) this.strike(i, card.rewound);
    return true;
  }

  idOf(i) { const at = this.idAt[i], own = this.text.toString('utf8', at, at + this.idLen[i]); return this.flags[i] & LED ? this.lead + own : own; }
  uuidOf(i) {
    const f = this.flags[i];
    if (!(f & UUID)) return null;
    if (f & ODD) return this.side.get(this.idAt[i]).uuid;
    const b = hex8(this.u1[i]), c = hex8(this.u2[i]);
    return `${hex8(this.u0[i])}-${b.slice(0, 4)}-${b.slice(4)}-${c.slice(0, 4)}-${c.slice(4)}${hex8(this.u3[i])}`;
  }
  isOwed(i) { return (this.flags[i] & OWED) !== 0; }
  /** the row of a record's uuid: the first, or the last (`last`: one record may be several cards); `standing` = only one not taken back. -1 = none */
  findUuid(uuid, { last = false, standing = false } = {}) {
    if (typeof uuid !== 'string' || !uuid) return -1;
    const plain = packUuid(uuid), [a, b, c, d] = word, { n, u0, u1, u2, u3, flags, marks } = this;
    for (let k = 0; k < n; k++) {
      const i = last ? n - 1 - k : k;
      if (plain ? u0[i] !== a || u1[i] !== b || u2[i] !== c || u3[i] !== d || (flags[i] & (UUID | ODD)) !== UUID : !(flags[i] & ODD) || this.uuidOf(i) !== uuid) continue;
      if (!standing || !marks[i]) return i;
    }
    return -1;
  }
  findId(id) {
    if (typeof id !== 'string' || !id) return -1;
    const led = !!this.lead && id.length > this.lead.length && id.startsWith(this.lead), h = hashOf(led ? id.slice(this.lead.length) : id);
    for (let i = 0; i < this.n; i++) if (this.idHash[i] === h && this.idOf(i) === id) return i;
    return -1;
  }
  /** taken back: a row's first mark is its last (as on a card). → did it change */
  strike(i, kind) { if (!(i >= 0 && i < this.n) || this.marks[i]) return false; this.marks[i] = markOf(kind); this.struck++; return true; }
  bytes() { return this.cap * ROW_BYTES + this.text.length + this.side.size * 160; }
}

/** WHAT A HUB HOLDS OF A CONVERSATION, BY POSITION: the rows, then the list. `owed` = the cards kept beside the list, by id: each stands in
 *  the place of its row. */
class Held {
  constructor(rows, list, owed = null) { this.rows = rows; this.list = list; this.owed = owed; }
  get length() { return this.rows.n + this.list.length; }
  /** the card itself at `i`, or null where only its row is left */
  cardAt(i) { const n = this.rows.n; return i >= n ? this.list[i - n] || null : this.owed && this.rows.isOwed(i) ? this.owed.get(this.rows.idOf(i)) || null : null; }
  at(i) { return i >= 0 && i < this.length ? this.cardAt(i) || (i < this.rows.n ? new Row(this.rows, i) : null) : null; }
  /** THE ONE WALK, over rows, owed cards and list: `visit(card or row, position)`, true = stop there → that position, or -1. The row handed
   *  over is ONE object that moves: read it, never keep it. */
  walk(visit, { from = 0, to = this.length, back = false } = {}) {
    const n = this.rows.n, a = Math.max(0, from), b = Math.min(to, this.length), row = new Row(this.rows, 0);
    for (let k = a; k < b; k++) {
      const i = back ? a + b - 1 - k : k;
      let m = i >= n || this.owed ? this.cardAt(i) : null;
      if (!m) { if (i >= n) continue; row._i = i; m = row; }
      if (visit(m, i) === true) return i;
    }
    return -1;
  }
  /** the position of a record's uuid, or of a card's id: as HistoryRows' two */
  find({ uuid = null, id = null, last = false, standing = false } = {}) {
    const n = this.rows.n, inRows = () => (uuid ? this.rows.findUuid(uuid, { last, standing }) : this.rows.findId(id));
    const inList = () => this.walk((m) => (uuid ? m.uuid === uuid && !(standing && m.rewound) : m.id === id), { from: n, back: last });
    const first = last ? inList() : inRows();
    return first >= 0 ? first : last ? inRows() : inList();
  }
  /** the file's line at a position: its own, else that of the next card that has one (ruling A (2)); null = nothing says where it stands */
  lineFrom(i) {
    for (let k = Math.max(0, i); k < this.rows.n; k++) if (this.rows.lines[k] >= 0) return this.rows.lines[k];
    for (let k = Math.max(0, i - this.rows.n); k < this.list.length; k++) if (this.list[k] && Number.isFinite(this.list[k].srcLine)) return this.list[k].srcLine;
    return null;
  }
  /** taken back, wherever it stands: a card owed is marked with its row. → did it change */
  strike(i, kind = 'rollback') {
    const m = this.cardAt(i), changed = i < this.rows.n ? this.rows.strike(i, kind) : !!m && !m.rewound;
    if (changed && m && !m.rewound) m.rewound = REWOUND_KINDS[markOf(kind) - 1];
    return changed;
  }
}

/** THE CUT A REWIND MAKES, over positions: src/rewind-cut.js `cutOf` word for word (the anchor, the batch, the bound, the twin), without a
 *  list of all that went. `strike` = the mark to set in the same walk, or null: only asked.
 *  → { placed, already, from, end, taken, prompts, turns, first, ids }: `first` = the first record taken back, { at, line } (a page strikes from
 *  there: never a row's own name); `ids` = the CARDS taken back that the hub still holds. */
function cutOver(held, { targetUuid = null, leafUuid = undefined, untilId = null } = {}, { strike = null } = {}) {
  const out = { placed: false, already: false, from: -1, end: -1, taken: 0, prompts: 0, turns: 0, first: null, ids: [] };
  let from = -1;
  if (typeof targetUuid === 'string' && targetUuid) {
    from = held.find({ uuid: targetUuid, standing: true });
    if (from < 0 && held.find({ uuid: targetUuid }) >= 0) return { ...out, placed: true, already: true };
    for (let b = from > 0 ? held.at(from - 1) : null; b && b.batchOf === targetUuid && !b.rewound; b = from > 0 ? held.at(from - 1) : null) from--;
  } else if (leafUuid === null) from = 0;
  else if (typeof leafUuid === 'string' && leafUuid) { const k = held.find({ uuid: leafUuid, last: true }); if (k >= 0) from = k + 1; }
  if (from < 0) return out;
  const u = untilId ? held.find({ id: untilId }) : -1, end = u >= 0 ? u + 1 : held.length;
  Object.assign(out, { placed: true, from, end });
  held.walk((m, i) => {
    if (m.rewound || m.noticeKind === 'rewound') return;
    if (!out.taken++) out.first = { at: i, line: held.lineFrom(i) };
    if (isPersonPrompt(m)) out.prompts++;
    if (startsATurn(m)) out.turns++;
    if (held.cardAt(i)) out.ids.push(m.id);
    if (strike) held.strike(i, strike);
  }, { from, to: end });
  out.already = targetUuid == null && from < end && !out.turns;
  return out;
}

/** AN OLDER PAGE'S CARDS WEAR WHAT THEIR ROWS KNOW: a card drawn from the file before the rewind's own record gets its mark. By the record's
 *  uuid (a card's id may have been renamed since), or by its own id (a tool's call has no uuid). → the ids marked */
function strikePage(rows, cards) {
  const done = [];
  if (!rows.struck) return done;
  const byUuid = new Map(), byId = new Map(), heads = new Set(), hashes = new Set();
  for (const m of cards) {
    if (!m || m.rewound || m.noticeKind === 'rewound' || typeof m.id !== 'string') continue;
    if (typeof m.uuid === 'string' && m.uuid) { byUuid.set(m.uuid, [...(byUuid.get(m.uuid) || []), m]); heads.add(packUuid(m.uuid) ? word[0] : 0); }
    byId.set(m.id, m); hashes.add(hashOf(rows.lead && m.id.startsWith(rows.lead) ? m.id.slice(rows.lead.length) : m.id));
  }
  for (let i = 0; i < rows.n; i++) {
    if (!rows.marks[i]) continue;
    const of = heads.has(rows.u0[i]) && rows.flags[i] & UUID ? byUuid.get(rows.uuidOf(i)) : null, one = hashes.has(rows.idHash[i]) ? byId.get(rows.idOf(i)) : null;
    for (const m of [...(of || []), ...(one ? [one] : [])]) if (!m.rewound) { m.rewound = REWOUND_KINDS[rows.marks[i] - 1]; done.push(m.id); }
  }
  return done;
}

module.exports = { HistoryRows, Held, Row, cutOver, strikePage, ROW_BYTES, ID_MAX };
