'use strict';
// THE LINE BOUND (row B-54e3; 主开发 r9142 / r9232 / r9237) — ONE number and ONE carry for every road that reads a record
// file line by line. THE LAW: a record longer than the line bound is never handed to a parse and never held whole. A road with
// a line index judges a line's length before any byte (E4's readers: src/transcript-folds.js, src/adapters/codex.js); a road that STREAMS its bytes
// (no index: a line's size is known only as its bytes arrive) goes through the carry below: it never holds more than the bound
// of one line and never hands on a line past it — past the bound the bytes to that line's end are read, counted and let go.
// What a road passed over it SAYS to whoever reads its result: not read is never empty.
// PURE: bytes in, facts out — no file, no decode, no road's own words (bundled by the device agent; lane lg-rewind's search
// rides the same carry).

/** 64 MiB, in bytes (主开发 r9142 (3): the vendor's own request limit, 32 MB, is under it). src/transcript-folds.js reads it here
 *  (主开发 r9255), and the codex adapter through the folds. */
const LINE_BOUND = 64 * 1024 * 1024;

/** THE CARRY: chunks of a file in order → its lines as facts, never holding more than `bound` bytes of an unfinished line.
 *  push(chunk, at) — `chunk` a Buffer, `at` the file offset of its first byte — answers, in order:
 *    { line, start, end }      a whole line of at most `bound` bytes (no '\n'; `end` = the offset of its '\n'): a VIEW of the
 *                              chunk when it lies in it (read it before the next push), else ONE new Buffer of its bytes;
 *    { over: true, start, bytes } a line longer than `bound`, said ONCE, when its '\n' is seen (`bytes` = its length).
 *  tail() — the unfinished line after the last push: { start, bytes, over } | null. A road with a cursor keeps it at `start`
 *  (the line is read again, in chunks, at its next pass, and said once when its end comes).
 *  end() — the unfinished line taken as ended by the end of the file (a road over a file nobody writes): its fact, [] if none.
 *  heldMax — the most bytes of an unfinished line held at once (never more than `bound`). */
function lineCarry({ bound = LINE_BOUND } = {}) {
  const max = Number(bound) > 0 ? Math.floor(Number(bound)) : LINE_BOUND;
  let parts = [], held = 0, start = null, over = false, overBytes = 0, heldMax = 0;
  const whole = (piece) => (held ? Buffer.concat([...parts, piece], held + piece.length) : piece);
  const done = () => { parts = []; held = 0; start = null; over = false; overBytes = 0; };
  function push(chunk, at) {
    const out = [];
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk || []);
    const base = Number(at) || 0;
    let i = 0;
    while (i < buf.length) {
      if (start === null) start = base + i;
      const nl = buf.indexOf(10, i);
      const stop = nl === -1 ? buf.length : nl;
      const piece = buf.subarray(i, stop);
      if (!over && held + piece.length > max) { over = true; overBytes = held; parts = []; held = 0; }   // past the bound: let go
      if (over) overBytes += piece.length;
      if (nl === -1) {
        if (!over) { parts.push(Buffer.from(piece)); held += piece.length; if (held > heldMax) heldMax = held; }
        break;
      }
      out.push(over ? { over: true, start, bytes: overBytes } : { line: whole(piece), start, end: base + nl });
      done();
      i = nl + 1;
    }
    return out;
  }
  function tail() { return start === null ? null : { start, bytes: over ? overBytes : held, over }; }
  function end() {
    if (start === null) return [];
    const f = over ? { over: true, start, bytes: overBytes } : { line: whole(Buffer.alloc(0)), start, end: null };
    done();
    return [f];
  }
  return { push, tail, end, get heldMax() { return heldMax; }, bound: max };
}

/** r9142: what stands for a line past the bound: its number and its length, drawn as a card in its place (src/message-manager.js); keyed by an id of its own, so each reader's is one card */
const notReadRecord = (line, bytes) => ({ type: 'system', subtype: 'vs_record_not_read', uuid: `vsnotread-${line}-${bytes}`, line, bytes });

module.exports = { LINE_BOUND, lineCarry, notReadRecord };
