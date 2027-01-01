'use strict';
/**
 * record-file.js — A PROGRAM'S OWN FILE, READ FOR ITS RECORD (row B-333c) ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * One JSON record a line, only ever written behind what stands there, up to gigabytes. It is read from a place on, a piece at a time, in the maker's thread; whole lines alone (its writer may be at the last one).
 *   · BY CALLS THAT WAIT (fs.readSync): a promise of a worker's is kept by the file threads of the whole process, and a drive that does not answer would take one of those four from the hub. Here it holds this thread and nobody else.
 *   · A LINE PAST THE BOUND is never read (src/line-bound.js): a record that says so stands for it, as in every other reader.
 *   · A RECORD THAT THE FILE HOLDS TWICE IS READ ONCE, at its first place (src/read-once.js, the one rule): a program that goes on with a conversation writes a stretch of it once more. Whether one stands farther up is asked of the record itself (`rows`: a digest of its id → where it was read, more than once where its words were others), and it is held
 *     against each of those as they stand in the file. What was passed over is told with the next record that is read (`over`), as a list is told.
 *   · IS IT STILL THE SAME FILE: by the bytes in front of a place, and by its head. One that was written anew is read anew.
 */
const fs = require('fs');
const crypto = require('crypto');
const { lineCarry, notReadRecord } = require('./line-bound.js');
const { readExactSync } = require('./read-exact.js');
const { sameRecord, isLong } = require('./read-once.js');

const CHUNK = 1024 * 1024, BATCH = 4 * 1024 * 1024, TAIL = 2 * 1024 * 1024, SIGN = 4096, PIECE = 128 * 1024;   // PIECE: of what stands farther up, for a record or a stretch of them
const idOf = (r) => (typeof r.uuid === 'string' && r.uuid ? r.uuid : null), isSub = (r) => !!(r && (r.parent_tool_use_id || r.isSidechain));
const sha = (b) => crypto.createHash('sha1').update(b).digest('base64url').slice(0, 20);
const at = (fd, from, n) => { const b = Buffer.alloc(n); return b.subarray(0, readExactSync(fd, b, 0, n, from)); };   // (less than was asked: the file ends there)
/** the sixty-four bits a record's id is kept by; two of one digest are told apart by their lines (`sameRecord`) */
const nameOf = (uuid) => crypto.createHash('sha1').update(uuid).digest().readBigInt64BE(0);

/** the file's lines from a place on, a piece at a time → [{ line, start, bytes, text | null: past the bound }] */
function* linesFrom(fd, { start = 0, line = 0, end, chunk = CHUNK, batch = BATCH }) {
  const carry = lineCarry(); let out = [], size = 0;
  for (let pos = start; pos < end;) {
    const b = at(fd, pos, Math.min(chunk, end - pos)); if (!b.length) break;
    for (const l of carry.push(b, pos)) { out.push({ line: line++, start: l.start, ...(l.over ? { bytes: l.bytes, text: null } : { bytes: l.end - l.start, text: l.line.toString('utf8') }) }); size += out[out.length - 1].bytes; }
    if (size >= batch) { yield out; out = []; size = 0; } pos += b.length;
  }
  if (out.length) yield out;
}
const parse = (l) => { if (l.text === null) return notReadRecord(l.line, l.bytes); const t = l.text.trim(); if (!t) return null; try { const r = JSON.parse(t); return r && typeof r === 'object' ? r : null; } catch { return null; } };
/** the records from a byte on, each with where it begins */
function* recordsAt(fd, start, end) { for (const ls of linesFrom(fd, { start, end, chunk: PIECE, batch: 1 })) for (const l of ls) { const rec = parse(l); if (rec && !isSub(rec)) yield { rec, start: l.start }; } }

/** WHAT STANDS FARTHER UP. `rows` = { get(name) → the bytes it was read at, ascending, or none; put(name, start) } */
function onceOf(fd, rows, end) {
  let gap = null, like = null, it = null, next = null;   // like: the rows with no id behind the first place of what was passed over last · it, next: the reading up there and the record it stands at, for a stretch is read in one go
  /** the record that begins at `start`, and the rows with no id behind it. A stretch may leave some out: where the next one stands a little farther on it is read on to */
  const oldAt = (start) => {
    if (it && next && next.start < start && start - next.start <= 8 * PIECE) while (next && next.start < start) next = it.next().value || null;
    if (!next || next.start !== start) { if (it) it.return(); it = recordsAt(fd, start, end); next = it.next().value || null; }
    const old = next && next.start === start ? next : null, behind = []; next = null;
    for (let x = it.next(); !x.done; x = it.next()) { if (idOf(x.value.rec)) { next = x.value; break; } behind.push(x.value.rec); }
    return { rec: old && old.rec, behind };
  };
  return {
    /** → { rec, over?, twice?: it was read farther up too, with other words } to be read, or null: it was read farther up */
    take(rec, start) {
      const id = idOf(rec); let twice = false;
      if (!id) { if (like && like.some((x) => JSON.stringify(x) === JSON.stringify(rec))) return null; } else {
        const name = nameOf(id), places = (rows.get(name) || []).filter((p) => p !== start); like = null; twice = places.length > 0;
        if (twice && !isLong(rec)) for (const p of places) {
          const old = oldAt(p);
          if (old.rec && old.rec.uuid === id && sameRecord(old.rec, rec)) { like = old.behind; gap = gap || { tip: null, turn: null, rows: [] }; gap.tip = id; gap.rows.push(rec); if (rec.type === 'user' || rec.type === 'assistant') gap.turn = id; return null; }
        }
        rows.put(name, start);
      }
      const over = gap; gap = null; return { rec, ...(over ? { over } : {}), ...(twice ? { twice } : {}) };
    },
    /** what was passed over behind the last one that was read */
    end: () => gap,
    close() { if (it) it.return(); },
  };
}

/** THE FILE FROM A PLACE ON → batches of [{ line, start, rec, over?, twice? }], the newest records in one piece at the end; its `end` says what was passed over behind them. `from`: { line, start }; `moves()`: a part was read, whether anything came of it or not */
function* read(fd, { from = null, size, rows, moves = () => { } }) {
  const once = onceOf(fd, rows, size), last = Math.max(from ? from.start : 0, size - TAIL); const held = [];
  try {
    for (const ls of linesFrom(fd, { start: from ? from.start : 0, line: from ? from.line : 0, end: size })) {
      moves(); const out = []; for (const l of ls) { const rec = parse(l); if (!rec) continue; if (isSub(rec)) continue; const x = once.take(rec, l.start); if (x) out.push({ line: l.line, start: l.start, ...x }); }
      const cut = out.findIndex((e) => e.start >= last), early = cut < 0 ? out : out.slice(0, cut); if (early.length) yield early; if (cut >= 0) held.push(...out.slice(cut));
    }
    held.end = once.end(); yield held;
  } finally { once.close(); }
}
const signBefore = (fd, start) => { const from = Math.max(0, start - SIGN); return sha(at(fd, from, start - from)); };
const signHead = (fd, n) => sha(at(fd, 0, n));
/** WHOSE FILE IT IS NOW → { size: its whole lines' end, dev, ino, mtime, head, headOf: the sign of its first bytes and how many they are, tail: of those in front of that end }; and the sign of those in front of a place */
function lookAt(fd) {
  const st = fs.fstatSync(fd); let { size } = st;
  for (let back = 0; size > 0; back += CHUNK) { const from = Math.max(0, size - CHUNK), b = at(fd, from, size - from), nl = b.lastIndexOf(10); if (nl >= 0) { size = from + nl + 1; break; } size = from; if (back > 64 * CHUNK) break; }
  return { size, dev: st.dev, ino: st.ino, mtime: Math.round(st.mtimeMs), headOf: Math.min(SIGN, size), head: signHead(fd, Math.min(SIGN, size)), tail: signBefore(fd, size) };
}
/** does it still have all that was read of it then (`was`: as `lookAt` said it)? false: another file stands there now, or an older state of it, or one that went on from an older state */
const stillHas = (fd, was, size) => size >= was.size && size >= was.headOf && signHead(fd, was.headOf) === was.head && signBefore(fd, was.size) === was.tail;
module.exports = { TAIL, at, nameOf, linesFrom, read, lookAt, signBefore, signHead, stillHas, open: (f) => fs.openSync(f, 'r'), close: (fd) => fs.closeSync(fd) };
