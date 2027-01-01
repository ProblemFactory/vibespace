'use strict';
/**
 * walk-rows.js — PURE: THE ROWS OF WHAT STANDS ABOVE A LIST, WRITTEN BY THE WALK (主开发 r18345, r18380; lane lg-vault-file) ⇒ kb-file-structure «THE SHORT LOAD».
 *
 * A list that begins inside its file has no row of the cards above its begin: the hub never drew them. The walk (src/history-pass.js) draws every card of the file, in the hub's reader, and a card that leaves its window is
 * whole there: so its row is written there, by the function a cut writes one with (src/history-rows.js `stage`), every name exact. The mark a LATER record of the file set is the walk's own word (its ledger). Once the walk
 * stands at the file's end the rows are put in the order their cards were made, and the hub takes them over in portions (src/server/short-load.js).
 * The hub's reader alone loads this file, by a computed path (src/adapters/codex.js): a paired machine's agent carries the walk and not this.
 * WHAT ELSE THE HUB WANTS OF EVERY RECORD goes the same way (`made`, handed in: the deliverables, src/walk-made.js).
 */
const { HistoryRows } = require('./history-rows.js');
const { fileLine } = require('./card-homes.js');
const { isBoundary, carriedOver } = require('./rewind-cut.js');

const stage = (rows, card) => rows.stage(card, Number.isInteger(card.srcLine) ? card.srcLine : null, { record: fileLine(card) });

class WalkRows {
  /** `byte` = where the list begins in its file; `prefix` = what the names of its cards begin with */
  constructor({ prefix, byte, made = null }) {
    this.made = made; this.byte = byte; this.to = Infinity;   // `to` = the number of the first card made at or behind that byte: it and all behind it are the list's
    this.left = new HistoryRows({ lead: `${prefix}:` }); this.of = [];   // the rows in the order their cards left the walk's window, and the place of each in its ledger
    this.table = null; this.border = null; this.met = new Set();   // `border` = the last compaction the walk came to, and the ids of the records behind it (row B-16b9); `met`: the compactions it came to: at its second place one is no new one (src/read-once.js listFacts)
  }
  /** the walk comes to the record that begins at `start`; the next card gets the number `ord` */
  reads(start, ord, record) {
    if (start >= this.byte && ord < this.to) this.to = ord;
    if (isBoundary(record)) { if (!(typeof record.uuid === 'string' && this.met.has(record.uuid))) this.border = { of: record, since: new Set() }; this.met.add(record.uuid); } else if (this.border && record && record.type !== 'assistant' && typeof record.uuid === 'string') this.border.since.add(record.uuid);
    if (this.made) this.made.reads(record, start);
  }
  /** a card leaves the walk's window, and is row `i` of its ledger. Behind the close (the file grew before the hub had taken all of the table) it has its row there */
  leaves(card, i) { if (this.left && card.__ord < this.to && stage(this.left, card)) this.of.push(i); }
  /** THE TABLE, once the walk stands at the file's end: these rows and those of the cards it still holds whole (a later record may reach them), in the order the cards were made. `again(line)` asks of a record the file holds twice:
   *  null = that line is its first place · false = a later one: such a card is drawn at the first one alone · a line = a later one, and the first stands above what this walk has read (src/adapters/codex.js `near`): the row is that card's all the same,
   *  by the first line, and stands before all the others, for it was said before them. A rewind whose own record is the file's last one is not made yet in the walk, for the next record may take it back; the list, which was
   *  drawn to its end, has it, so it is made here too */
  close({ ledger, mm }, again) {
    const { left, of } = this, n = left.written, kept = mm.messages.filter((m) => m.__ord < this.to), table = new HistoryRows({ lead: left.lead });
    const ord = (x) => (x < n ? ledger.ord[of[x]] : kept[x - n].__ord), order = Array.from({ length: n + kept.length }, (_, x) => x), first = new Map();
    for (const x of order) { const line = x < n ? left.recordLine(x) : fileLine(kept[x - n]), f = line === null ? null : again(line); if (f !== null) first.set(x, f); }
    const above = (x) => (Number.isInteger(first.get(x)) ? first.get(x) : Infinity);
    order.sort((a, b) => (above(a) === above(b) ? ord(a) - ord(b) : above(a) - above(b)));
    for (const x of order) {
      const f = first.get(x); if (f === false) continue;
      if (x < n) table.take(left, x); else if (!stage(table, kept[x - n])) continue;
      const i = table.commit() - 1, mark = x < n ? ledger.markAt(of[x]) : null;
      if (f !== undefined) table.standsAt(i, f); if (mark) table.strike(i, mark);
    }
    const last = mm._pendingRowCut, struck = last ? table.over([]).cut(last, { strike: 'rollback' }) : null, anchor = last ? last.targetUuid || last.leafUuid : null;
    if (struck && !struck.placed && anchor && mm.recordsFromStart === false && !mm._fedUuids.has(anchor)) table.over([]).cut({ leafUuid: null, untilId: last.untilId }, { strike: 'rollback' });   // its message stands above all that this walk has read: all of it is taken back (src/message-manager.js _processRewindCut)
    // WHOM THE LAST COMPACTION LEFT BEHIND, wherever it stands, above the list's begin or in it: each of these rows that it did not carry over and that is not written again behind it (src/message-manager.js compactAway, the same over the list)
    const held = this.border ? carriedOver(this.border.of, () => Array.from({ length: table.n }, (_, i) => ({ uuid: table.uuidOf(i) }))) : null;
    if (held) { for (const id of this.border.since) held.add(id); table.compactAway(held); }
    this.table = table; this.left = null; this.of = [];
  }
  bytes() { return (this.table || this.left).bytes() + 8 * this.of.length + (this.made ? this.made.bytes() : 0) + (this.border ? 100 * this.border.since.size : 0); }
}

module.exports = { WalkRows };
