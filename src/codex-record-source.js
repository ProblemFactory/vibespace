'use strict';
/**
 * codex-record-source.js — WHAT A CODEX CONVERSATION's RECORD IS MADE OF: its files as ONE stream, turn by turn (row B-333c) ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * A conversation of Codex's is a LIST of files (src/codex-session-store.js `codexHistoryFiles`): a fork's parent up to where it was left, each file that a take-back began up to where the next one left it, and the one that is written now. A window's reading parses them whole and merges them (src/codex-merge.js);
 * the record must come to the same list, record for record, of files of any size, and go on behind a turn when one more is written.
 *   · THE ORDER IS THAT OF TIME, as the merge has it, not that of the lines: a helper's file holds its parent's lines, and they are older than its own first one. So the files are gone through once for when each line was said, and then read in that order.
 *   · WHAT STANDS TWICE IS LEFT OUT BY THE MERGE's OWN WALK (`mergeWalk`), handed one turn after the other. Of what it met it is given digests: a fingerprint is as long as its record. A window merges file after file, each time by a walk of its own: so there are as many here (`walksOf`).
 *   · A PLACE TO GO ON FROM is the end of a turn (an older program did not write it: there, where the next one begins) in front of which everything was read that stands in front of it in the files: one file's byte says it then. What a repeat is told by lies within a turn, so whoever goes on reads the turn before the place once more, for the walk alone.
 *     A file may say turns of the one before it once more (a program of before 0.153 copied them): a place that stands between the two tellings is none, for what is behind it would be drawn twice; nor is there one behind the second telling, before another turn begins.
 *   · A LINE THAT IS OLDER THAN A PLACE and came behind it (a clock that was set back) has no place behind it: `EEARLIER`, and the conversation is read from farther up.
 * Reads alone, and only the files it is handed; it runs in the maker's thread (src/record-worker.js).
 */
const FILE = require('./record-file.js');
const { mergeWalk, decorateForSort, tagOne, recordFingerprint, cutPlace } = require('./codex-merge.js');
const { notReadRecord } = require('./line-bound.js');

const STRETCH = 8 * 1024 * 1024, PIECE = 4 * 1024 * 1024, TURNS = 256;
const CONTEXT = /"type": ?"turn_context"/, TURN = /"turn_?[iI]d": ?"([^"]+)"/;
const TIME = /^\{"timestamp":"([^"\\]*)"/, ENDS = new Set(['task_complete', 'turn_aborted']);
/** the program's own word that a turn is over */
const endsTurn = (rec) => rec.type === 'event_msg' && !!rec.payload && ENDS.has(rec.payload.type);

/** where a file ends for a history that went on from inside it: the one rule (src/codex-merge.js `cutPlace`), its bytes read here */
function cutAt(fd, size, cut) { const g = cutPlace(size, cut); let r = g.next(); while (!r.done) r = g.next(FILE.at(fd, r.value.at, r.value.len)); return r.value; }
/** THE FILES, OPENED, the oldest first. `files`: [{ fp, name: the file's own id, threadId: whose records they are, untilOrdinal?, endOffset? }] → [{ …, fd, now: as record-file.js `lookAt` says it, end: where it ends for this conversation }], and `close()` */
function open(files) {
  const out = [], close = () => { for (const f of out.splice(0)) FILE.close(f.fd); };
  try {
    files.forEach((f, i) => {
      const fd = FILE.open(f.fp); out.push({ ...f, fd }); const it = out[i], now = FILE.lookAt(fd); it.now = now;   // (one look for all that is said of it)
      it.end = i < files.length - 1 ? Math.min(now.size, cutAt(fd, now.size, f)) : now.size;
    });
    return { files: out, close };
  } catch (e) { close(); throw e; }
}
/** of which files the record is made, in front of the one at `i`: what each is called, and where it ends */
const above = (files, i) => files.slice(0, i).map((f) => `${f.name}:${f.end}`);

/** every line from a place on, in the order of the files → one row of numbers each: in which file, where, how long, which line, when it was said (0: it does not say); `turns`: the lines at which one begins, and its name */
function rowsOf(files, at, moves = () => { }) {
  const r = { file: [], start: [], bytes: [], line: [], ts: [], over: new Set(), turns: [] };
  for (let i = at ? at.i : 0; i < files.length; i++) {
    const here = at && at.i === i; for (const ls of FILE.linesFrom(files[i].fd, { start: here ? at.start : 0, line: here ? at.line : 0, end: files[i].end })) { moves(); for (const l of ls) {
      let ts = 0; if (l.text === null) r.over.add(r.ts.length); else { const m = TIME.exec(l.text); if (m) ts = Date.parse(m[1]) || 0; else { if (!l.text.trim()) continue; try { ts = Date.parse(JSON.parse(l.text).timestamp || '') || 0; } catch { continue; } } }
      if (l.text !== null && CONTEXT.test(l.text.slice(0, 200))) { const m = TURN.exec(l.text); if (m) r.turns.push([r.ts.length, m[1]]); }
      r.file.push(i); r.start.push(l.start); r.bytes.push(l.bytes); r.line.push(l.line); r.ts.push(ts);
    } }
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

/** THE WALKS, as many as a window's reading makes: it merges the first file, then that with the second, and so on, and what came of it once more with its wrapper's lines, each time by a walk of its own over what the one before it kept. A turn that is told again loses its context in the first of them, and the next one
 *  takes what follows for an older turn's: so one walk over all files is not the same → { note, take } of a turn whole (`fileOf(record)`: in which file it stands), merged, turns: in which turn each of them is */
function walksOf(files, { metas, turns = [] }) {
  const all = Array.from({ length: files.length + 1 }, (x, k) => { const seen = digests(), turn = turns[Math.min(k, turns.length - 1)]; for (const id of metas) seen.add(recordFingerprint({ type: 'session_meta', payload: { id } })); return mergeWalk({ seen, ...(turn ? { turn } : {}) }); }), last = all[all.length - 1];
  return {
    merged: last.merged, get turns() { return all.map((w) => w.turn); },
    settle(turn, fileOf) {
      const at = new Map(turn.map((r, i) => [r, i])); let kept = [];
      all.forEach((w, k) => { const its = [...kept, ...turn.filter((r) => fileOf(r) === k)].sort((a, b) => at.get(a) - at.get(b)); for (const r of its) w.note(r); for (const r of its) w.take(r); if (w !== last) kept = w.merged.splice(0); });
    },
  };
}

/** THE RECORDS BEHIND A PLACE, or all → stretches of { records, places: Map(record → the place behind it), void: a turn was told again, and no place of an earlier stretch is one }, each ending with a turn, if one ends. `from`: such a place, or null; `most`: about so many bytes in one stretch; `told`: the turns that stand in front of that place, as far as its state knows them
 *  A place: { name: its file, start, line, ts: nothing in front of it was said later, above: the files in front of its own, warm: { start, line, turns }: from where on the walks are led up to it, metas: whose heads were read: each later file of a conversation bears the same one, turns: where the program does not write when a turn begins, the newest that stand in front of it (the reader of the cards knows none there) } */
function* read(files, { from = null, told = new Set(), most = STRETCH, moves = () => { } } = {}) {
  if (from && from.turns) told = new Set([...told, ...from.turns]);
  const i0 = from ? files.findIndex((f) => f.name === from.name) : 0; if (i0 < 0 || (from && (from.start > files[i0].end || JSON.stringify(from.above) !== JSON.stringify(above(files, i0))))) throw Object.assign(new Error('the place is none in these files'), { code: 'ENOPLACE' });
  const rows = rowsOf(files, from && { i: i0, start: from.warm.start, line: from.warm.line }, moves), order = inOrder(rows), metas = new Set(from ? from.metas : []), walk = walksOf(files, { metas, turns: from ? from.warm.turns : [] }); moves();
  let led = 0; if (from) { while (led < rows.start.length && rows.file[led] === i0 && rows.start[led] < from.start) led++; for (let k = led; k < rows.ts.length; k++) if (rows.ts[k] < from.ts) throw Object.assign(new Error('a line behind the place is older than it'), { code: 'EEARLIER' }); if (rows.turns.some(([k, id]) => k >= led && told.has(id))) throw Object.assign(new Error('a turn in front of the place is told again behind it'), { code: 'ENOPLACE' }); }
  let turn = [], p = 0, hi = -1, size = 0, places = new Map(), gone = false, now = null, began = 0, again = false, tasks = false;
  const met = new Set(), begins = (id, k) => { if (id === now) return; now = id; began = k; again = met.has(id); if (again) { places.clear(); gone = true; } met.add(id); };   // (a turn that began before, told again)
  /** the turn that was read goes through the walk */
  const settle = () => { walk.settle(turn, (r) => whose.get(r)); turn = []; whose.clear(); }, whose = new Map();
  /** where the walks may be led from: { n: how many rows stand in front, file, start, line, turns }. What a repeat is told by is as old as the turn that runs, so it is the newest one in front of that one's context */
  let froms = [from ? { n: 0, file: i0, ...from.warm } : { n: 0, file: 0, start: 0, line: 0, turns: walk.turns }]; if (from) froms.push({ n: led, file: i0, start: from.start, line: from.line, turns: null });
  /** a turn is over behind the first `n` rows: a place, where all that was read stands together in the files, whatever the order: it is behind the last line of it. Not behind a turn that is told again (the later walks take what follows for an older one's), or that began in another file: what a repeat is told by there stands further up */
  const edge = (n, last) => {
    settle(); const { merged } = walk; if (last !== n - 1) return;
    while (froms.length > 1 && froms[1].n <= began) froms.shift();
    const i = rows.file[last], here = { start: rows.start[last] + rows.bytes[last] + 1, line: rows.line[last] + 1 }, { file, start, line, turns } = froms[0];
    if (merged.length && !again && (!met.size || rows.file[began] === i)) places.set(merged[merged.length - 1], { name: files[i].name, ...here, ts: rows.ts[order[n - 1]], above: above(files, i), warm: file === i ? { start, line, turns } : { start: 0, line: 0, turns }, metas: [...metas], ...(tasks ? {} : { turns: [...new Set([...told, ...met])].slice(-TURNS) }) });
    if (froms[froms.length - 1].n !== n) froms.push({ n, file: i, ...here, turns: walk.turns });
  };
  for (const rec of recordsOf(files, rows, order)) {
    const k = order[p++], was = hi; hi = Math.max(hi, k); let over = false;
    if (rec) {
      const q = rec.payload || {}; if (rec.type === 'session_meta' && q.id) metas.add(q.id); if (rec.type === 'event_msg' && q.type === 'task_started') tasks = true;
      if (rec.type === 'turn_context') { const id = q.turn_id || q.turnId || now; if (!tasks && p - 1 > led && id !== now) { edge(p - 1, was); over = true; } begins(id, k); }   // (an older program did not write that a turn was over: it is, where the next one begins)
    }
    if (over && size >= most && walk.merged.length) { yield { records: walk.merged.splice(0), places, void: gone }; places = new Map(); gone = false; size = 0; moves(); }
    size += rows.bytes[k]; if (rec) { const r = decorateForSort(rec, k); turn.push(r); whose.set(r, rows.file[k]); }
    if (p === led) { settle(); walk.merged.length = 0; size = 0; froms[1].turns = walk.turns; continue; }
    if (p < led || !rec || !endsTurn(rec)) continue;
    edge(p, hi); if (size >= most && walk.merged.length) { yield { records: walk.merged.splice(0), places, void: gone }; places = new Map(); gone = false; size = 0; moves(); }
  }
  settle(); if (walk.merged.length) yield { records: walk.merged.splice(0), places, void: gone };
}
module.exports = { STRETCH, endsTurn, open, read };
