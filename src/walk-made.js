'use strict';
/**
 * walk-made.js — THE DELIVERABLES THE WHOLE FILE OF A CONVERSATION SAYS, FOLDED BY THE WALK (主开发 r18345 c, r18380 c; lane lg-vault-file) ⇒ kb-file-structure «THE DELIVERABLES OF WHAT STANDS ABOVE A LIST».
 *
 * The rows of the Artifacts list are made anew at each load, of the records it reads. A list that begins inside its file was read from there on: a file that was written above it and never since is in no row, but where the
 * conversation kept its rows. The walk (src/history-pass.js) reads every record in the hub's reader; so each is asked the same question there (the harness's `artifactsOf`), and answered into rows by the same reducer
 * (src/artifacts.js). Over the WHOLE file, the list's own part too: a merge of two sets of rows takes the larger count of each (AF.join), never their sum.
 * A RECORD THE FILE HOLDS TWICE IS TOLD ONCE, as a load shows it once (src/read-once.js): known by its own id, asked of the records that say anything here alone.
 * TWO THINGS THE READER CANNOT JUDGE go to the hub by the record that says them (`asks`): whose item an answer given in the tray quotes, and what a helper wrote whose end a record is (its own file, in a folder to look through). The
 * hub finishes the rows (src/normalizers.js artifactsAbove). HELPERS AS FAR BACK AS A WHOLE LOAD WOULD READ, no farther: each is a file more to read.
 * The hub's reader alone loads this file, by a computed path (src/adapters/codex.js).
 */
const AF = require('./artifacts.js');
const { harnessOf } = require('./harnesses');
const { recordAt } = require('./normalizers.js');

const ROW_BYTES = 600, ASK_BYTES = 400, ID_BYTES = 100;   // of one, in the walk's budget

class WalkMade {
  /** `cwd` = the conversation's folder: a path that is not whole is read against it, as a load does */
  constructor({ backend, cwd = '' }) {
    const h = harnessOf(backend) || {}, door = h.helperTranscriptsOf;
    this.of = typeof h.artifactsOf === 'function' ? h.artifactsOf : () => []; this.partOf = door && typeof door.partOf === 'function' ? door.partOf : () => null;
    this.cwd = cwd; this.told = new Set(); this.rows = new Map(); this.asks = [];   // the rows by their keys, each folded by itself: past the bound of a list every new one would else be weighed against all others
  }
  /** the walk comes to the record that begins at `start`. What a helper's own record in this file wrote is none of its parent's (a helper whose end it is is asked of as ever); a record that cannot be read says nothing */
  reads(record, start) {
    if (!record) return;
    let ops = [], part = null;
    try { if (!record.parent_tool_use_id && !record.isSidechain) ops = this.of(record) || []; part = this.partOf(record); } catch { }
    if ((!ops.length && !part) || this._again(record)) return;
    const quotes = ops.filter((o) => o && o.quote);
    for (const o of ops) if (o && !o.quote) this._fold(o, recordAt(record));
    if (part || quotes.length) this.asks.push({ start, part, at: record.timestamp, quotes });
  }
  /** is this the second place of a record that spoke already? One with no id is its own */
  _again({ uuid }) { if (typeof uuid !== 'string' || !uuid) return false; const was = this.told.has(uuid); this.told.add(uuid); return was; }
  _fold(o, at) {
    const p = AF.absPath(o.path, o.cwd || this.cwd), key = p ? AF.keyOf(o.host || '', p) : null, had = key && this.rows.get(key);
    const { row } = AF.apply(had ? { [key]: had } : {}, { host: '', cwd: this.cwd, ...o, at, by: AF.opAuthor(o) });
    if (row) this.rows.set(row.key, row);
  }
  /** WHAT THE HUB IS HANDED → { rows, asks }: the rows, as many as a list keeps, and the records it has to judge, in the file's order. `from` = the byte a whole load would begin at */
  hand(from) {
    const asks = [];
    for (const { start, part, at, quotes } of this.asks) if (quotes.length || start >= from) asks.push({ ...((start >= from && part) || { timestamp: at }), quotes });
    return { rows: AF.merge({}, Object.fromEntries(this.rows)), asks };
  }
  bytes() { return this.rows.size * ROW_BYTES + this.asks.length * ASK_BYTES + this.told.size * ID_BYTES; }
}

module.exports = { WalkMade };
