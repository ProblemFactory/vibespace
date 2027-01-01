'use strict';
/**
 * codex-record-source.js — WHAT A CODEX CONVERSATION's RECORD IS MADE OF: its files as ONE stream, turn by turn (row B-333c) ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * A conversation of Codex's is a LIST of files (src/codex-session-store.js `codexHistoryFiles`): a fork's parent up to where it was left, each file that a take-back began up to where the next one left it, and the one that is written now. A window's reading parses them whole and merges them (src/codex-merge.js);
 * the record must come to the same list, record for record, of files of any size, and go on behind a turn when one more is written.
 *   · THE ORDER IS THAT OF TIME, as the merge has it, not that of the lines: a helper's file holds its parent's lines, and they are older than its own first one. So the files are gone through once for when each line was said, and then read in that order.
 *   · WHAT STANDS TWICE IS LEFT OUT BY THE MERGE's OWN WALK (`mergeWalk`), handed one turn after the other. Of what it met it is given digests: a fingerprint is as long as its record.
 *   · A PLACE TO GO ON FROM is the end of a turn in front of which everything was read that stands in front of it in the files: one file's byte says it then. What a repeat is told by lies within a turn, so whoever goes on reads the turn before the place once more, for the walk alone.
 *     A file may say turns of the one before it once more (a program of before 0.153 copied them): a place that stands between the two tellings is none, for what is behind it would be drawn twice.
 *   · A LINE THAT IS OLDER THAN A PLACE and came behind it (a clock that was set back) has no place behind it: `EEARLIER`, and the conversation is read from farther up.
 * Reads alone, and only the files it is handed; it runs in the maker's thread (src/record-worker.js).
 */
const FILE = require('./record-file.js');
const { mergeWalk, decorateForSort, tagOne, recordFingerprint } = require('./codex-merge.js');
const { notReadRecord } = require('./line-bound.js');

const STRETCH = 8 * 1024 * 1024, PIECE = 4 * 1024 * 1024;
const TIME = /^\{"timestamp":"([^"\\]*)"/, ENDS = new Set(['task_complete', 'turn_aborted']);
/** the program's own word that a turn is over */
const endsTurn = (rec) => rec.type === 'event_msg' && !!rec.payload && ENDS.has(rec.payload.type);

/** THE FILES, OPENED, the oldest first. `files`: [{ fp, name: the file's own id, threadId: whose records they are, untilOrdinal?, endOffset? }] → [{ …, fd, end: where it ends for this conversation }], and `close()` */
function open(files) {
  const out = [], close = () => { for (const f of out.splice(0)) FILE.close(f.fd); };
  try {
    files.forEach((f, i) => {
      const fd = FILE.open(f.fp); out.push({ ...f, fd }); const it = out[i], { size } = FILE.lookAt(fd);
      it.end = i < files.length - 1 ? Math.min(size, require('./adapters/codex.js').cutPlaceSync(fd, size, f)) : size;
    });
    return { files: out, close };
  } catch (e) { close(); throw e; }
}
/** of which files the record is made, in front of the one at `i`: what each is called, and where it ends */
const above = (files, i) => files.slice(0, i).map((f) => `${f.name}:${f.end}`);

/** every line from a place on, in the order of the files → one row of numbers each: in which file, where, how long, which line, when it was said (0: it does not say) */
function rowsOf(files, at) {
  const r = { file: [], start: [], bytes: [], line: [], ts: [], over: new Set() };
  for (let i = at ? at.i : 0; i < files.length; i++) {
    const here = at && at.i === i; for (const ls of FILE.linesFrom(files[i].fd, { start: here ? at.start : 0, line: here ? at.line : 0, end: files[i].end })) for (const l of ls) {
      let ts = 0; if (l.text === null) r.over.add(r.ts.length); else { const m = TIME.exec(l.text); if (m) ts = Date.parse(m[1]) || 0; else { if (!l.text.trim()) continue; try { ts = Date.parse(JSON.parse(l.text).timestamp || '') || 0; } catch { continue; } } }
      r.file.push(i); r.start.push(l.start); r.bytes.push(l.bytes); r.line.push(l.line); r.ts.push(ts);
    }
  }
  return r;
}
/** …and in the order of time; those of one moment as they stand */
function inOrder({ ts }) {
  const at = new Uint32Array(ts.length); let sorted = true; for (let i = 0; i < at.length; i++) { at[i] = i; if (i && ts[i] < ts[i - 1]) sorted = false; }
  return sorted ? at : at.sort((a, b) => ts[a] - ts[b] || a - b);
}
/** the records of some rows, one behind the other → the record, or null: a line that is none, or one behind the ordinal where its file was left. Lines that stand one behind the other are read in one go */
function* recordsOf(files, rows, order) {
  for (let p = 0; p < order.length;) {
    const a = order[p], f = files[rows.file[a]]; let n = 1, end = rows.start[a] + rows.bytes[a] + 1;
    if (rows.over.has(a)) { yield notReadRecord(rows.line[a], rows.bytes[a]); p++; continue; }
    for (; p + n < order.length; n++) { const b = order[p + n]; if (rows.file[b] !== rows.file[a] || rows.start[b] !== end || rows.over.has(b) || end - rows.start[a] + rows.bytes[b] > PIECE) break; end += rows.bytes[b] + 1; }
    const piece = FILE.at(f.fd, rows.start[a], end - 1 - rows.start[a]);
    for (let k = 0; k < n; k++) {
      const i = order[p + k], from = rows.start[i] - rows.start[a]; let rec = null; try { rec = JSON.parse(piece.toString('utf8', from, from + rows.bytes[i])); } catch { /* as every reader of these files: a line that is no record is none */ }
      if (!rec || typeof rec !== 'object' || (Number.isInteger(f.untilOrdinal) && Number.isInteger(rec.ordinal) && rec.ordinal >= f.untilOrdinal)) { yield null; continue; }
      if (f.threadId) tagOne(rec, String(f.threadId)); yield rec;
    }
    p += n;
  }
}
/** the fingerprints that the walk met, each as sixty-four bits */
const digests = () => { const its = new Set(); let last = '', n = null; const of = (fp) => (fp === last ? n : (last = fp, n = FILE.nameOf(fp))); return { has: (fp) => its.has(of(fp)), add: (fp) => its.add(of(fp)) }; };

/** THE RECORDS BEHIND A PLACE, or all → stretches of { records, places: Map(record → the place behind it), void: a turn was told again, and no place of an earlier stretch is one }, each ending with a turn, if one ends. `from`: such a place, or null; `most`: about so many bytes in one stretch
 *  A place: { name: its file, start, line, ts: nothing in front of it was said later, above: the files in front of its own, warm: { start, line, turn }: from where on the walk is led up to it, metas: whose heads were read: each later file of a conversation bears the same one } */
function* read(files, { from = null, most = STRETCH, moves = () => { } } = {}) {
  const i0 = from ? files.findIndex((f) => f.name === from.name) : 0; if (i0 < 0 || (from && (from.start > files[i0].end || JSON.stringify(from.above) !== JSON.stringify(above(files, i0))))) throw Object.assign(new Error('the place is none in these files'), { code: 'ENOPLACE' });
  const rows = rowsOf(files, from && { i: i0, start: from.warm.start, line: from.warm.line }), order = inOrder(rows), seen = digests(), metas = new Set(from ? from.metas : []), walk = mergeWalk({ seen, ...(from ? { turn: from.warm.turn } : {}) }); moves(); for (const id of metas) seen.add(recordFingerprint({ type: 'session_meta', payload: { id } }));
  let led = 0; if (from) { while (led < rows.start.length && rows.file[led] === i0 && rows.start[led] < from.start) led++; for (let k = led; k < rows.ts.length; k++) if (rows.ts[k] < from.ts) throw Object.assign(new Error('a line behind the place is older than it'), { code: 'EEARLIER' }); }
  let turn = [], p = 0, hi = -1, size = 0, places = new Map(), gone = false, now = null, warm = from ? { start: from.start, line: from.line, turn: null, file: i0 } : { start: 0, line: 0, turn: walk.turn, file: 0 };
  const met = new Set(), begins = (id) => { if (id === now) return; now = id; if (met.has(id)) { places.clear(); gone = true; } met.add(id); };   // (a turn that began before, told again)
  /** the turn that was read goes through the walk */
  const settle = () => { for (const r of turn) walk.note(r); for (const r of turn) walk.take(r); turn = []; };
  for (const rec of recordsOf(files, rows, order)) {
    const k = order[p++]; hi = Math.max(hi, k); size += rows.bytes[k]; if (rec) { if (rec.type === 'session_meta' && rec.payload && rec.payload.id) metas.add(rec.payload.id); if (rec.type === 'turn_context' && rec.payload) begins(rec.payload.turn_id || rec.payload.turnId || now); turn.push(decorateForSort(rec, k)); }
    if (p === led) { settle(); walk.merged.length = 0; size = 0; warm.turn = walk.turn; continue; }
    if (p < led || !rec || !endsTurn(rec)) continue;
    settle(); const { merged } = walk;
    if (hi === p - 1) {   // (all that was read stands together in the files, whatever the order: the place is behind the last line of it)
      const i = rows.file[hi], here = { start: rows.start[hi] + rows.bytes[hi] + 1, line: rows.line[hi] + 1 };
      if (merged.length) places.set(merged[merged.length - 1], { name: files[i].name, ...here, ts: rows.ts[k], above: above(files, i), warm: warm.file === i ? { start: warm.start, line: warm.line, turn: warm.turn } : { start: 0, line: 0, turn: warm.turn }, metas: [...metas] });
      warm = { ...here, turn: walk.turn, file: i };
    }
    if (size >= most && merged.length) { yield { records: merged.splice(0), places, void: gone }; places = new Map(); gone = false; size = 0; moves(); }
  }
  settle(); if (walk.merged.length) yield { records: walk.merged.splice(0), places, void: gone };
}
module.exports = { STRETCH, endsTurn, open, read };
