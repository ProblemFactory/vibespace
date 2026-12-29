'use strict';
// PURE: THE ROWS OF THE CARDS THAT LEFT (B-54e3, E8 cut (ii), unit 13's pure half; 主开发 r15606; lane lg-vault-file).
//
// A hub that lets the oldest cards of a conversation go keeps ONE ROW for each: its id, its record's id, its line in the file, what kind of
// card it was, and whether it was taken back. A row's place in the table IS the card's position, so positions count on as if nothing had
// left: rows first, then the list (`Held`). Nothing here knows when a card may leave (src/server/history-trim.js) or what a page is told (units 11 and 12).
// ROWS OF CARDS THE LIST NEVER HELD may stand in front of those (主开发 r18345: a list that begins inside its file; the walk writes them, src/walk-rows.js), `base` of them. They come behind the page's first answer, and no
// position told before may move: so a POSITION, as a page is told it, is the place in the table less `base` (`place`), below nought for these, while everything here counts by the place in the table.
// WHO LOADS IT: src/server/history-floor.js, the step that lets cards go: it writes their rows and leaves them on the conversation's
// manager (`_leftRows`); src/walk-rows.js, the reader's half, whose tables cross to the hub; and src/server/short-load.js, which puts them there too. WHO ASKS THEM there asks the object itself: the cut (src/message-manager.js), the plan of a press (src/rewind-door.js),
// the files door (src/server/rewind-files-door.js), an older page's cards (src/server/card-lines.js asHeld). So the manager, which a paired machine's agent carries too, loads nothing for it.
//
// - EVERY ID IS HELD EXACTLY, never as a hash alone (主开发 r9480's law for a mark): a record's uuid as its sixteen bytes, any other word
//   as it is; a card's id as its own bytes, without the head every id of a view shares.
// - A ROW HAS NO WORDS. What a rewind gives back to the composer is the CLI's own answer, or the file's line.
// - A CARD OWED IS ITS OWN TRUTH: one that left the list and is still kept (it waits for something) stands in its row's place, and every
//   question here asks IT, not the row, so what changes on it meanwhile is seen. Owed no longer, the row is written anew from it (`settle`).
// - THE MARK STAYS WITH THE ROW. What a rewind took back is said by a LATER record of the file, so a page that ends before that record
//   draws the message as if it stood: `strikePage` puts the marks back.
// - TYPED COLUMNS, NO OBJECT A ROW: a walk hands its visitor ONE row object that moves (never keep it; `at(i)` gives one that stays at i).
// - A long history leaves in SLICES: `stage` writes rows nobody reads yet, `commit` shows them all at once. A card that changes in between
//   is not seen: whoever stages holds the slices to that, or takes them back (`unstage`).
const { isPersonPrompt, startsATurn, ofNoRecord, isSummary, isClearLine, wasRead } = require('./rewind-cut.js');
const { REWOUND_KINDS } = require('./rewind-ops.js');
const { anchorable } = require('./history-at.js');

const ROLES = Object.freeze([undefined, 'user', 'assistant', 'tool', 'system']);
const LED = 1, UUID = 2, ODD = 4, BATCH = 8, CUT_NOTICE = 16, NOTICE = 32, ORIGIN = 64, SYNTHETIC = 128, MID_TURN = 256, NO_OPENER = 512, NEVER_RAN = 1024, OWED = 2048, SUMMARY = 4096, TYPED = 8192, SAID = 16384, BEFORE = 32768, UNSURE = 65536, COMPACTED = 131072, CLEAR_LINE = 262144;
const NOT_THEIRS = CUT_NOTICE | NOTICE | ORIGIN | SYNTHETIC | NEVER_RAN;   // of a user row: no words of the person's that the agent has read
const COLUMNS = Object.freeze([['idAt', Uint32Array], ['idLen', Uint16Array], ['idHash', Uint32Array], ['u0', Uint32Array], ['u1', Uint32Array], ['u2', Uint32Array], ['u3', Uint32Array],
  ['lines', Int32Array], ['ats', Float64Array], ['roles', Uint8Array], ['flags', Uint32Array], ['marks', Uint8Array]]);   // flags: thirty-two bits since the seventeenth fact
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
const isText = (s) => typeof s === 'string' && s !== '';
const hex8 = (x) => x.toString(16).padStart(8, '0');
function hashOf(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return h >>> 0; }
const markOf = (kind) => (REWOUND_KINDS.includes(kind) ? REWOUND_KINDS.indexOf(kind) : REWOUND_KINDS.indexOf('rollback')) + 1;
const kindOf = (mark) => (mark ? REWOUND_KINDS[mark - 1] : undefined);

/** ONE ROW, read as a card by what reads a rewind (src/rewind-cut.js, src/rewind-door.js, src/rewind-ops.js). A word a row knows only as
 *  «there was one» is said as '#notice' / '#origin'. */
class Row {
  constructor(rows, i) { this._r = rows; this._i = i; }
  get _f() { return this._r.flags[this._i]; }
  get id() { return this._r.idOf(this._i); }
  get uuid() { return this._r.uuidOf(this._i); }
  get srcLine() { const l = this._r.lines[this._i]; return l < 0 ? null : l; }
  get ts() { return this._r.ats[this._i] || null; }   // the card's moment: the files door asks whether the message was sent before the switch that keeps the files
  get role() { return ROLES[this._r.roles[this._i]]; }
  get rewound() { return kindOf(this._r.marks[this._i]); }
  get noticeKind() { const f = this._f; return f & CUT_NOTICE ? 'rewound' : f & NOTICE ? '#notice' : null; }
  get originKind() { return this._f & ORIGIN ? '#origin' : null; }
  get synthetic() { return (this._f & SYNTHETIC) !== 0; }
  get midTurn() { return (this._f & MID_TURN) !== 0; }
  get afloat() { return false; }   // a card that says so is never staged; the manager's own block of them (`_afloat`) is the end of the list
  get saidAbove() { return false; }   // nor is one of the part from above the list's begin: the rows are in the order things were said
  get summary() { return (this._f & SUMMARY) !== 0; }   // a compaction's summary (src/rewind-cut.js isSummary): asked while the card had its words
  get typed() { return (this._f & TYPED) !== 0; }
  get beforeClear() { return (this._f & BEFORE) !== 0; }   // it stood above the line of a chat that was cleared (row B-8656): another conversation's, no point of this one
  get clearLine() { return (this._f & CLEAR_LINE) !== 0; }   // the line of a chat that was cleared itself (src/rewind-cut.js isClearLine)
  get compacted() { return (this._f & COMPACTED) !== 0; }   // a compaction left it behind (src/message-manager.js compactAway)
  get batchOf() { return this._f & BATCH ? this._r.side.get(this._r.idAt[this._i]).batchOf : null; }
  get startsTurn() { return this._f & NO_OPENER ? false : undefined; }   // read by those readers; written on a companion line, on a page's pictures and on what a line in the terminal's shell said (message-manager)
  get queueState() { return this._f & NEVER_RAN ? 'removed' : this._f & UNSURE ? 'unconfirmed' : null; }   // `unconfirmed`: nobody knows whether it arrived (B-4f35): never the newest one that the agent has read
  get _said() { return (this._f & SAID) !== 0; }   // it had words of its own to be read: which, a row does not know (no field of a card's)
}

class HistoryRows {
  /** `lead` = the head every id of this view begins with (`<conversation>:`) */
  constructor({ lead = '' } = {}) {
    this.lead = String(lead); this.n = 0; this.written = 0; this.struck = 0;
    this.base = 0;   // how many of the first rows are of cards the list never held (above)
    this.side = new Map();   // the few rows with a word no column holds, by the place of their id's bytes (it never moves)
    this.cap = 0; this._grow(256); this.text = Buffer.alloc(8192); this.used = 0;   // `text`: the ids' bytes; those of a row that went stay, unread
  }
  _grow(cap) { for (const [f, T] of COLUMNS) { const a = new T(cap); if (this.cap) a.set(this[f].subarray(0, this.written)); this[f] = a; } this.cap = cap; }

  _own(id) { return this.lead && id.length > this.lead.length && id.startsWith(this.lead) ? id.slice(this.lead.length) : id; }
  /** the card's id as bytes to hold, or null: it has none, or one that does not come back the same */
  _idOf(card) {
    const id = card && isText(card.id) ? card.id : null;
    if (!id) return null;
    const own = this._own(id), bytes = Buffer.byteLength(own);
    return bytes > ID_MAX || (bytes !== own.length && Buffer.from(own).toString() !== own) ? null : { own, bytes, led: own !== id };
  }
  _room(bytes) { if (this.used + bytes > this.text.length) { const t = Buffer.alloc(Math.ceil((this.used + bytes) * 1.25)); this.text.copy(t, 0, 0, this.used); this.text = t; } }
  _write({ own, bytes }) {
    this._room(bytes);
    const at = this.used;
    this.used += this.text.write(own, at);
    return at;
  }
  /** everything a row says of a card, at `i`; its id's bytes stand at `at` */
  _put(i, at, { own, bytes, led }, card, line, owed) {
    this.idAt[i] = at; this.idLen[i] = bytes; this.idHash[i] = hashOf(own);
    this.lines[i] = Number.isInteger(line) && line >= 0 && line <= 0x7fffffff ? line : -1;
    this.ats[i] = Number(card.ts) || 0;
    this.roles[i] = ROLES.indexOf(card.role);   // known: `stage` and `settle` ask first
    this.marks[i] = card.rewound ? markOf(card.rewound) : 0;
    let f = led ? LED : 0, side = null;
    if (isText(card.uuid)) {
      f |= UUID;
      if (packUuid(card.uuid)) { this.u0[i] = word[0]; this.u1[i] = word[1]; this.u2[i] = word[2]; this.u3[i] = word[3]; } else { f |= ODD; side = { uuid: card.uuid }; }
    }
    if (card.batchOf) { f |= BATCH; (side || (side = {})).batchOf = card.batchOf; }
    if (side) this.side.set(at, side);
    if (card.noticeKind) f |= card.noticeKind === 'rewound' ? CUT_NOTICE : NOTICE;
    if (card.originKind) f |= ORIGIN;
    if (card.synthetic) f |= SYNTHETIC;
    if (card.midTurn) f |= MID_TURN;
    if (card.startsTurn === false) f |= NO_OPENER;
    if (card.queueState === 'removed' || card.queueState === 'stopped') f |= NEVER_RAN;
    const unsure = card.queueState === 'unconfirmed'; if (unsure) f |= UNSURE;
    if (isSummary(card)) f |= SUMMARY;
    if (card.typed) f |= TYPED;
    if (card.compacted) f |= COMPACTED;
    if (!unsure && (card.role === 'user' || card.role === 'assistant') && Array.isArray(card.content) && card.content.some((b) => b && b.type === 'text' && typeof b.text === 'string' && /\S/.test(b.text))) f |= SAID;
    if (card.beforeClear === true) f |= BEFORE;
    if (isClearLine(card)) f |= CLEAR_LINE;
    if (owed) f |= OWED;
    this.flags[i] = f;
  }

  /** A card that is about to leave → its row, behind the last one: nobody reads it before `commit`. `line` = its line in the file as the
   *  caller knows it (a card drawn live carries none), or null. `owed` = the card itself is kept beside the list, in this place.
   *  → false: this card cannot be held as a row (no id, or one that does not come back the same; one that says it is afloat, or of the part from
   *  above the list's begin (`saidAbove`); a role the table does not know): it stays. `record` = the line of the card's record where the card did not stand at it (src/card-homes.js
   *  RECORD_LINE): no line of the row's, for a cut's bounds go by where the cards stood; an older page finds the row by it. */
  stage(card, line = null, { owed = false, record = null } = {}) {
    const id = this._idOf(card);
    if (!id || card.afloat || card.saidAbove || !ROLES.includes(card.role)) return false;
    if (this.written === this.cap) this._grow(Math.ceil(this.cap * 1.25));
    this._put(this.written, this._write(id), id, card, line, owed);
    if (Number.isInteger(record) && !Number.isInteger(line)) { const at = this.idAt[this.written]; this.side.set(at, { ...this.side.get(at), record }); }
    this.written++;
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
   *  that lost nothing. Never while staged rows wait: they are written behind the last row */
  drop(i) {
    if (this.written !== this.n || !(i >= 0 && i < this.n)) return false;
    if (this.marks[i]) this.struck--;
    this.side.delete(this.idAt[i]);
    for (const [f] of COLUMNS) this[f].copyWithin(i, i + 1, this.n);
    this.n--; this.written--;
    if (i < this.base) this.base--;
    return true;
  }
  /** row `i` of another table of this view, written behind the last one: nobody's before `commit`, as a staged one */
  take(rows, i) {
    const from = rows.idAt[i], bytes = rows.idLen[i], at = this.used, side = rows.side.get(from);
    if (this.written === this.cap) this._grow(Math.ceil(this.cap * 1.25));
    this._room(bytes);
    rows.text.copy(this.text, at, from, from + bytes); this.used += bytes;
    for (const [f] of COLUMNS) this[f][this.written] = rows[f][i];
    this.idAt[this.written++] = at;
    if (side) this.side.set(at, side);
  }
  /** WHAT CROSSES BETWEEN TWO THREADS: the rows `from` on, at most so many, as plain columns. Of a table written in one go alone (`stage`, `take`): the names' bytes stand in the order of the rows there */
  part(from, most) {
    const to = Math.min(this.n, from + most), n = Math.max(0, to - from), first = n ? this.idAt[from] : 0, end = n ? this.idAt[to - 1] + this.idLen[to - 1] : 0;
    return { n, of: this.n, cols: Object.fromEntries(COLUMNS.map(([f]) => [f, this[f].slice(from, from + n)])), text: Uint8Array.from(this.text.subarray(first, end)), first, side: [...this.side].filter(([at]) => at >= first && at < end) };
  }
  /** …and laid behind the last row here. A whole table goes the same way (`all`), whatever became of its rows */
  add({ n, cols, text, first, side }) {
    const k = this.written, off = this.used - first;
    if (this.cap < k + n) this._grow(Math.max(k + n, Math.ceil(this.cap * 1.25)));
    this._room(text.length);
    this.text.set(text, this.used); this.used += text.length;
    for (const [f] of COLUMNS) this[f].set(cols[f], k);
    for (let i = k; i < k + n; i++) this.idAt[i] += off;
    for (const [at, words] of side) this.side.set(at + off, words);
    this.written += n;
    return this.commit();
  }
  all() { return { n: this.n, cols: Object.fromEntries(COLUMNS.map(([f]) => [f, this[f].subarray(0, this.n)])), text: this.text.subarray(0, this.used), first: 0, side: this.side }; }
  /** of the rows `from` on, those alone that `stays(i)` says: before anybody was told of one of them, and never while staged rows wait */
  sift(from, stays) {
    let k = from;
    for (let i = from; i < this.n; i++) {
      if (!stays(i)) { if (this.marks[i]) this.struck--; this.side.delete(this.idAt[i]); continue; }
      if (k < i) for (const [f] of COLUMNS) this[f][k] = this[f][i];
      k++;
    }
    this.n = this.written = k;
  }
  /** the row at `i` is of a card that an older page draws at this line, farther up than the walk that wrote it began (src/walk-rows.js close) */
  standsAt(i, line) { if (this.lines[i] >= 0) this.lines[i] = line; else this.side.set(this.idAt[i], { ...this.side.get(this.idAt[i]), record: line }); }
  /** the owed card at `i` is owed no longer: its row is written anew from the card as it is now (its id may have been renamed, its record's
   *  id come late). `line` = what the caller knows now; null: the card's own, else the row's. Never while staged rows wait */
  settle(i, card, line = null) {
    const id = this._idOf(card);
    if (this.written !== this.n || !id || !ROLES.includes(card.role) || !(i >= 0 && i < this.n) || !(this.flags[i] & OWED)) return false;
    const at = this.idOf(i) === card.id ? this.idAt[i] : this._write(id), had = this.marks[i], known = this.lines[i], left = this.flags[i] & (COMPACTED | BEFORE);
    this.side.delete(this.idAt[i]);
    this._put(i, at, id, card, Number.isInteger(line) ? line : Number.isInteger(card.srcLine) ? card.srcLine : known, false);
    if (had) this.marks[i] = had; else if (this.marks[i]) this.struck++;
    this.flags[i] |= left;   // a compaction or a clear came while it was owed: the row alone was told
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
  /** a place in the table → the position a page is told (`base`, above) */
  place(i) { return i - this.base; }
  /** the line of a card's record, wherever the card stood; null: not known */
  recordLine(i) { const l = this.lines[i], side = l < 0 ? this.side.get(this.idAt[i]) : null; return l >= 0 ? l : side && Number.isInteger(side.record) ? side.record : null; }
  /** had the card words of its own (as src/search-model.js textOf counts them)? */
  hadWords(i) { return (this.flags[i] & SAID) !== 0; }
  /** what a name is looked for by, before it is compared whole (`idHash`) */
  hash(id) { return hashOf(this._own(id)); }
  /** the row of a record's uuid: the first, or the last (`last`: one record may be several cards); `standing` = only one not taken back.
   *  `card(i)` = the owed card of row i, asked instead of its row. -1 = none */
  findUuid(uuid, { last = false, standing = false, card = null } = {}) {
    if (!isText(uuid)) return -1;
    const plain = packUuid(uuid), [a, b, c, d] = word, { n, u0, u1, u2, u3, flags, marks } = this;
    for (let k = 0; k < n; k++) {
      const i = last ? n - 1 - k : k, own = card && flags[i] & OWED ? card(i) : null;
      if (own ? own.uuid !== uuid : plain ? u0[i] !== a || u1[i] !== b || u2[i] !== c || u3[i] !== d || (flags[i] & (UUID | ODD)) !== UUID : !(flags[i] & ODD) || this.uuidOf(i) !== uuid) continue;
      if (!standing || !(own ? own.rewound : marks[i])) return i;
    }
    return -1;
  }
  /** the first row of each of these records, by ONE look through the table, however many are asked for → record → its place; one that has no row is not among them */
  placesOf(uuids) {
    const want = new Map(), at = new Map();
    for (const uuid of uuids) {
      if (!packUuid(uuid)) { const i = this.findUuid(uuid); if (i >= 0) at.set(uuid, i); continue; }
      const same = want.get(word[3]), one = [uuid, word[0], word[1], word[2]]; if (same) same.push(one); else want.set(word[3], [one]);
    }
    for (let i = 0; i < this.n && want.size; i++) for (const [uuid, a, b, c] of want.get(this.u3[i]) || []) if (!at.has(uuid) && this.u0[i] === a && this.u1[i] === b && this.u2[i] === c && (this.flags[i] & (UUID | ODD)) === UUID) at.set(uuid, i);
    return at;
  }
  /** `from` = the first row looked at (`base`: of the cards the list held) */
  findId(id, { card = null, from = 0 } = {}) {
    if (!isText(id)) return -1;
    const h = this.hash(id);
    for (let i = from; i < this.n; i++) {
      const own = card && this.flags[i] & OWED ? card(i) : null;
      if (own ? own.id === id : this.idHash[i] === h && this.idOf(i) === id) return i;
    }
    return -1;
  }
  /** the row of the first card of a record, by the record's uuid, asked as a card is; or null */
  cardOfRecord(uuid) { const i = this.findUuid(uuid); return i < 0 ? null : new Row(this, i); }
  /** the row that is the card of this id, asked as a card is (it stays that row's while others come behind it), or null */
  card(id) { const i = this.findId(id); return i < 0 ? null : new Row(this, i); }
  /** WHAT A REWIND TO THE CARD OF ROW `i` TAKES OF THE ROWS, counted as src/rewind-door.js rewindPlanOf counts over the list, which goes on where the rows end. `last` = the newest of them the
   *  confirm would quote (a person's message, or words of the agent's: newestGoingOf there), as a row: whether it had words is all that is known of it. null: no such row */
  goesFrom(i) {
    if (!(i >= 0 && i < this.n)) return null;
    const out = { target: new Row(this, i), count: 0, prompts: 0, turns: 0, last: null }, m = new Row(this, i); let last = -1;
    for (; m._i < this.n; m._i++) {
      if (this.marks[m._i] || m.noticeKind === 'rewound' || isSummary(m) || isClearLine(m)) continue;
      out.count++;
      if (isPersonPrompt(m)) out.prompts++;
      if (startsATurn(m)) out.turns++;
      const role = ROLES[this.roles[m._i]]; if (role === 'user' ? !(this.flags[m._i] & NOT_THEIRS) : role === 'assistant' && m._said) last = m._i;
    }
    if (last >= 0) out.last = new Row(this, last);
    return out;
  }
  /** the chat was cleared (row B-8656): whatever has a row here is of the conversation before (src/message-manager.js _leaveBehind, the same over the list) */
  leaveBehind() { for (let i = 0; i < this.n; i++) this.flags[i] |= BEFORE; }
  /** a compaction came: of the messages to the agent among these rows, each that is not in `held` is behind it (src/message-manager.js compactAway, the same over the list) → the names of those that one could rewind to till now */
  compactAway(held) {
    const ids = [];
    for (const m = new Row(this, 0); m._i < this.n; m._i++) if (ROLES[this.roles[m._i]] === 'user' && (this.flags[m._i] & (UUID | COMPACTED | BEFORE)) === UUID && !held.has(m.uuid) && !isSummary(m)) { this.flags[m._i] |= COMPACTED; if (isPersonPrompt(m)) ids.push(m.id); }
    return ids;
  }
  /** the newest message to the agent that left and that it has read (src/rewind-cut.js lastSeenIdOf), its place: a list may hold none, one long turn alone. -1: none */
  newestReadAt() {
    for (const m = new Row(this, this.n - 1); m._i >= 0; m._i--) if (ROLES[this.roles[m._i]] === 'user' && wasRead(m) && !isSummary(m)) return m._i;
    return -1;
  }
  /** …and its record's id, or null */
  newestRead() { const i = this.newestReadAt(); return i < 0 ? null : this.uuidOf(i); }
  /** these rows, and behind them the list as it stands */
  over(list, owed = null) { return new Held(this, list, owed); }
  /** taken back: a row's first mark is its last (as on a card). → did it change */
  strike(i, kind) { if (!(i >= 0 && i < this.n) || this.marks[i]) return false; this.marks[i] = markOf(kind); this.struck++; return true; }
  /** what it weighs (a row with a word beside the columns: an estimate) */
  bytes() { return this.cap * ROW_BYTES + this.text.length + this.side.size * 160; }
}

/** WHAT A HUB HOLDS OF A CONVERSATION, BY POSITION: the rows, then the list. `owed` = the cards kept beside the list, by the id each had when
 *  it left: each stands in the place of its row and answers for it. */
class Held {
  constructor(rows, list, owed = null) { this.rows = rows; this.list = list; this.owed = owed; this._card = owed ? (i) => this.cardAt(i) : null; }
  get length() { return this.rows.n + this.list.length; }
  /** the card itself at `i`, or null where only its row is left */
  cardAt(i) { const n = this.rows.n; return i >= n ? this.list[i - n] || null : this.owed && i >= 0 && this.rows.isOwed(i) ? this.owed.get(this.rows.idOf(i)) || null : null; }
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
    const n = this.rows.n, card = this._card, inRows = () => (uuid ? this.rows.findUuid(uuid, { last, standing, card }) : this.rows.findId(id, { card }));
    const inList = () => this.walk((m) => (uuid ? m.uuid === uuid && !(standing && m.rewound) : m.id === id), { from: n, back: last });
    const first = last ? inList() : inRows();
    return first >= 0 ? first : last ? inRows() : inList();
  }
  /** WHERE A CARD OF NO RECORD IS LAID INTO THE FILE (ruling A (2)): the line at a position, its own or that of the next card that has one;
   *  null = nothing says where it stands. Never «the line of the card at i»: that is `at(i).srcLine`, null where it was not learnt */
  lineFrom(i) {
    const own = (l) => (Number.isFinite(l) && l >= 0 ? l : null);
    for (let k = Math.max(0, i); k < this.rows.n; k++) { const m = this.cardAt(k), l = (m && own(m.srcLine)) ?? own(this.rows.lines[k]); if (l !== null) return l; }
    for (let k = Math.max(0, i - this.rows.n); k < this.list.length; k++) { const l = this.list[k] ? own(this.list[k].srcLine) : null; if (l !== null) return l; }
    return null;
  }
  /** the cut, and an older page's cards (both below) */
  cut(by, how) { return cutOver(this, by, how); }
  page(cards) { return strikePage(this, cards); }
  /** WHAT OF A CUT LIES ABOVE THE LIST, as the pages are told it, who hold such cards by their place or by their line: from the first card taken back there (`at`, `line`) up to the place
   *  behind the last one (`to`, `toLine`): where the list begins, or before it, where the cut had an end of its own there (an answer that came late takes nothing said after the press). A card of no record says no line: that of the next one that has one, for the page's cards of no line go with those beside them. null: nothing */
  above(c) { return c && c.row >= 0 ? { at: this.rows.place(c.row), line: this.lineFrom(c.row), to: this.rows.place(c.rowEnd), toLine: this.lineFrom(c.rowEnd) } : null; }
  /** the mark at a position ('rollback', 'superseded'), or null */
  markAt(i) { const m = this.cardAt(i); return (m ? m.rewound : i >= 0 && i < this.rows.n ? kindOf(this.rows.marks[i]) : null) || null; }
  /** taken back, wherever it stands: a card owed is marked with its row. → did it change */
  strike(i, kind = 'rollback') {
    const m = this.cardAt(i);
    if (this.markAt(i) || (!m && !(i >= 0 && i < this.rows.n))) return false;
    this.rows.strike(i, kind);
    if (m) m.rewound = kindOf(markOf(kind));
    return true;
  }
}

/** THE ORDER THINGS WERE SAID IN, over positions: src/rewind-cut.js `inSaidOrder`. A list that begins inside a stretch its file holds twice has the part from above its
 *  begin behind what was written later: those first, by their own times. None (nearly always) ⇒ null: the positions are the order. No row is one of them (`stage`) */
function saidOrder(held) {
  const above = [];
  for (let k = 0; k < held.list.length; k++) if (held.list[k] && held.list[k].saidAbove === true) above.push(held.rows.n + k);
  if (!above.length) return null;
  const first = new Set(above), ts = (i) => held.at(i).ts || 0, out = above.sort((x, y) => ts(x) - ts(y));
  for (let i = 0; i < held.length; i++) if (!first.has(i)) out.push(i);
  return out;
}
/** THE CUT A REWIND MAKES, over positions: src/rewind-cut.js `cutOf` word for word (the order, the anchor, what stands behind it, the batch, the bound,
 *  the twin, the message its answer took back already, the summary that stands), without a list of all that went. `strike` = the mark to set in the same walk, or null: only asked.
 *  → { placed, already, from, end, taken, prompts, turns, first, row, rowEnd, ids }: `row` = the first ROW taken back, by its position (-1: none), `rowEnd` = the place behind the last one; `from`, `end` = the places in the order things were said, which are the positions where
 *  nothing was said above the list, and behind a bound `end` is no place but `from` and how many cards the bound leaves; `first` = the first card taken back, { at: its position, uuid, line }: its record
 *  by its uuid (a batch's earlier member: the batch's), and its OWN line, or null where it was not learnt: the caller asks the file for that
 *  record and never takes the next card's line, which would leave this one standing on a page. `ids` = the CARDS taken back that the hub
 *  still holds. */
function cutOver(held, { targetUuid = null, leafUuid = undefined, untilId = null, madeUuid = null } = {}, { strike = null } = {}) {
  const out = { placed: false, already: false, from: -1, end: -1, taken: 0, prompts: 0, turns: 0, first: null, row: -1, rowEnd: -1, ids: [] };
  const order = saidOrder(held), at = (k) => held.at(order ? order[k] : k), by = (w) => (i) => { const m = held.at(i); return m.uuid === w.uuid && !(w.standing && m.rewound); };
  const find = (w) => (!order ? held.find(w) : w.last ? order.findLastIndex(by(w)) : order.findIndex(by(w)));   // a record's place in that order
  let from = -1;
  if (isText(targetUuid)) {
    from = find({ uuid: targetUuid, standing: true });
    if (from < 0 && find({ uuid: targetUuid }) >= 0) return { ...out, placed: true, already: true };
    for (let b = from > 0 ? at(from - 1) : null; b && b.batchOf === targetUuid && !b.rewound; b = from > 0 ? at(from - 1) : null) from--;
  } else if (leafUuid === null) from = 0;
  else if (isText(leafUuid)) {
    const k = find({ uuid: leafUuid, last: true });
    if (k >= 0) from = k + 1;
    while (from > 0 && ofNoRecord(at(from))) from++;
  }
  if (isText(madeUuid)) from = Math.max(from, find({ uuid: madeUuid }));
  if (from < 0) return out;
  const u = untilId ? held.find({ id: untilId }) : -1;   // what stood at the request: by position, whenever it was said
  const take = (m, i) => {
    if (m.rewound || m.noticeKind === 'rewound' || isClearLine(m) || (isSummary(m) && !(isText(targetUuid) && m.uuid === targetUuid))) return;
    if (!out.taken++) out.first = { at: i, uuid: m.batchOf || m.uuid || null, line: Number.isFinite(m.srcLine) ? m.srcLine : null };
    if (i < held.rows.n) { if (out.row < 0) out.row = i; out.rowEnd = i + 1; }
    if (isPersonPrompt(m)) out.prompts++;
    if (startsATurn(m)) out.turns++;
    if (held.cardAt(i)) out.ids.push(m.id);
    if (strike) held.strike(i, strike);
  };
  let end = u >= 0 ? u + 1 : held.length;
  if (!order) held.walk(take, { from, to: end });
  else { end = from; for (let k = from; k < order.length; k++) if (u < 0 || order[k] <= u) { end++; take(held.at(order[k]), order[k]); } }
  Object.assign(out, { placed: true, from, end });
  out.already = targetUuid == null && from < end && !out.turns;
  return out;
}

const bucketOf = (a, d) => (a ^ Math.imul(d, 0x9e3779b1)) | 0;   // by a uuid's first and last word: what is in the bucket is compared whole
/** AN OLDER PAGE'S CARDS WEAR WHAT THEIR ROWS KNOW: a card drawn from the file before the rewind's own record gets its mark. `cards` = the
 *  page's, in the file's order. Which row is a card's:
 *    1. the row of its own id (never when both name a record and not the same one: a card told live wears the stream's stand-in, which names none);
 *    2. else the first free row of its record's uuid and its role (its id may have been renamed since); else the one that is known to be of the record on the card's line (`record`, stage): the hub drew that
 *       card itself, at another place than its record's, so it says nothing of what stands beside it on the page.
 *  Neither when both say a line and not the same one: two places of the file are two cards (主开发 r16180).
 *  A message the hub drew itself (a delivered one, one sent into a running turn) is in the file under an id and a uuid no row has, and may
 *  stand there at another place than the hub's. It is judged by WHERE IT STANDS ON THE PAGE, from what a rewind is: a cut begins at a card of
 *  the file or right behind one, and ends at the rewind's notice. With no notice between them:
 *    3. the nearest card before it was taken back: so was this one; the nearest card after it stands: so does this one;
 *    4. else the cut begins between the two, and the rows there say on which side.
 *  Whatever speaks has to say the same, the rows between always asked (a cut with no turn in it leaves no notice): else it is unsure.
 *  A cut that found no turn on the page draws no notice there (a page that begins behind the message taken back): behind the last card the
 *  page itself took back it is unsure up to the next one that speaks.
 *  At the page's edge the rows go on: the next row is the neighbour there. A message that was replaced ('superseded') went alone, a
 *  batch's earlier member goes with a later record, and a compaction's summary stands inside a cut: none says anything of what stands beside it.
 *  → { marked, unsure, at }: the ids marked; those of which nothing here can say whether they were taken back (the file's own rows say it: src/server/card-lines.js
 *  takenBack); and which row is a card's, a Map card → position, whatever was taken back. */
function strikePage(held, cards) {
  const { rows } = held, n = rows.n, out = { marked: [], unsure: [], at: new Map() }, struck = (m) => !!m && !!m.rewound;
  const page = [], byId = new Map(), byUuid = new Map(), hashes = new Set(), used = new Set();
  let back = false;   // the page itself took the card before back
  for (const m of cards) {
    if (!m || !isText(m.id)) continue;
    const e = { m, at: -1, cut: m.noticeKind === 'rewound' };
    if (e.cut || m.rewound === 'rollback') back = !e.cut;
    else if (back && !m.rewound) { page.push({ m: null, at: -1, cut: true, unseen: true }); back = false; }   // the cut ended here, unsaid (or a summary stands in it: what is behind that one is judged by itself)
    page.push(e);
    if (e.cut) continue;
    byId.set(m.id, e); hashes.add(hashOf(rows._own(m.id)));
    if (!isText(m.uuid)) continue;
    const k = packUuid(m.uuid) ? bucketOf(word[0], word[3]) : 0;
    if (byUuid.has(k)) byUuid.get(k).push(e); else byUuid.set(k, [e]);
  }
  const other = (e, i) => rows.lines[i] >= 0 && Number.isFinite(e.m.srcLine) && e.m.srcLine !== rows.lines[i];
  for (let i = 0; i < n; i++) {
    const own = held.cardAt(i);   // an owed card: asked itself
    if (!own && !hashes.has(rows.idHash[i])) continue;
    const e = byId.get(own ? own.id : rows.idOf(i));
    if (!e || e.at >= 0 || other(e, i)) continue;
    const uuid = own ? own.uuid : rows.uuidOf(i);
    if (!anchorable(uuid) || !anchorable(e.m.uuid) || uuid === e.m.uuid) { e.at = i; used.add(i); }
  }
  for (let i = 0; i < n; i++) {
    const own = held.cardAt(i), f = rows.flags[i];
    if (used.has(i) || !(own ? isText(own.uuid) : f & UUID)) continue;
    const k = own ? (packUuid(own.uuid) ? bucketOf(word[0], word[3]) : 0) : f & ODD ? 0 : bucketOf(rows.u0[i], rows.u3[i]), of = byUuid.get(k);
    if (!of) continue;
    const uuid = own ? own.uuid : rows.uuidOf(i), role = own ? own.role : ROLES[rows.roles[i]], e = of.find((x) => x.at < 0 && x.m.role === role && x.m.uuid === uuid && !other(x, i));
    if (e) { e.at = i; used.add(i); }
  }
  const free = new Map();   // a line → the page's cards on it that no row was found for
  if (rows.side.size) for (const e of page) if (e.m && e.at < 0 && !e.cut && Number.isInteger(e.m.srcLine)) { if (free.has(e.m.srcLine)) free.get(e.m.srcLine).push(e); else free.set(e.m.srcLine, [e]); }
  if (free.size) for (const [at, { record }] of rows.side) {
    const e = Number.isInteger(record) && free.has(record) ? free.get(record).find((x) => x.at < 0) : null, i = e ? rows.idAt.subarray(0, n).indexOf(at) : -1;
    if (i >= 0 && !used.has(i) && ROLES[rows.roles[i]] === e.m.role) { e.at = i; e.apart = true; used.add(i); }
  }
  for (const e of page) if (e.at >= 0) out.at.set(e.m, e.at);
  if (!rows.struck && !(held.owed && [...held.owed.values()].some(struck)) && !held.list.some(struck)) return out;
  const put = (e, kind) => { if (kind && !e.m.rewound) { e.m.rewound = kind; out.marked.push(e.m.id); } };
  const notice = (c) => c.noticeKind === 'rewound', alone = (c) => c.rewound === 'superseded' || !!c.batchOf || isSummary(c) || isClearLine(c);
  /** past the page's edge: the place of the next row that is on no page card and speaks, or of a rewind's notice, or the end */
  const beyond = (i, step) => {
    for (i += step; i >= 0 && i < held.length; i += step) { const c = used.has(i) ? null : held.at(i); if (c && (notice(c) || !alone(c))) break; }
    return i;
  };
  const told = (e, i) => { const c = e && e.cut ? null : held.at(i); return c && !notice(c) ? c.rewound || null : undefined; };   // null: it stands; undefined: no neighbour
  for (const e of page) if (e.at >= 0) put(e, held.markAt(e.at));
  const speaks = (e) => e.cut || (e.at >= 0 && !e.apart && !alone(held.at(e.at)));
  for (let k = 0, z = 0; k < page.length; k = ++z) {   // page[k … z) = the cards between two that speak
    while (z < page.length && !speaks(page[z])) z++;
    const run = page.slice(k, z).filter((e) => e.at < 0), L = page[k - 1], R = page[z], says = new Set();
    if (run.length && !(L && L.unseen) && ((L && !L.cut) || (R && !R.cut))) {
      const lo = L && !L.cut ? L.at : beyond(R.at, -1), hi = R && !R.cut ? R.at : beyond(L.at, 1), before = told(L, lo), after = told(R, hi);
      if (before) says.add(before);
      if (after === null) says.add(null);
      held.walk((c, i) => { if (!used.has(i) && !notice(c) && !alone(c)) says.add(c.rewound || null); }, { from: lo + 1, to: hi });
    }
    const word = says.size === 1 ? [...says][0] : undefined;
    for (const e of run) if (isClearLine(e.m)) continue; else if (word !== undefined && !(word && isSummary(e.m))) put(e, word); else if (!e.m.rewound) out.unsure.push(e.m.id);   // a summary whose row is not known: a cut around it says nothing of it
  }
  return out;
}

module.exports = { HistoryRows, Held, Row, cutOver, strikePage, ROW_BYTES, ID_MAX };
