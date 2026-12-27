'use strict';
/**
 * A TRANSCRIPT FOLLOWED AS IT GROWS (row B-1c52, 主开发 r18332: the helpers' watch's own way of reading, lifted out of src/server/stdout/claude-stream-json.js so that the cards of a live terminal read the
 * same way; test-subagent-transcript and test-helper-ask hold it by the helpers, test-transcript-tail by itself). It opens no watch: whoever follows a file arms its own (src/watch-door.js) and asks `read`.
 *   · OFF THE LOOP (主开发 r2874 (2)): every read goes through fs.promises — the transcript is the CLI's file in the home, and a home on a mount that hangs must not hold the hub. ONE read at a time: a change
 *     while it reads asks once more. Only what the file gained is read, each byte once.
 *   · ONLY WHOLE LINES (B-b968's edge): a line the CLI is still writing is HELD until its newline.
 *   · THE CUT (r2874 (1)): a read never starts from an offset the file no longer has. The file is known by its inode and by the TAIL_BYTES just before the offset: a file shorter than the offset, another file
 *     under the name, or other bytes there (cut and written again past the old size) START OVER from its beginning, and it is said (`cut`). Who follows passes over what it was told already.
 */
const fs = require('fs');
const { readExact } = require('../read-exact.js');   // r7700: the hub's one counted reader (the short-read law)

const TAIL_BYTES = 64;   // r2874 (1): the bytes just before the offset, kept to know the file is still the one read

/** `line(text)` = one whole line, trimmed, never empty (what it throws is its own: the next line is told all the same) · `cut(replaced)` = the file is read again from its start; replaced: another file stands
 *  under the name · `end()` = a read that told a line is over · `fault(e)` = a read that failed (the next one tries again) · `armed` false: nothing is read before arm() · `most`: more bytes than that at once are not read here,
 *  `far(size)` says so instead, with the file's size (null: whatever there is).
 *  → { read, arm, startAt, startAtSize, place } */
function tailOf(file, { line, cut = null, end = null, fault = null, armed = true, most = null, far = null }) {
  let offset = 0, held = [], heldLen = 0;   // held: the bytes of a line still being written — read ONCE and kept until its newline
  let atSize = false;   // a start whose look failed: at the size the first read finds, never from the file's start
  let ino = null, tail = Buffer.alloc(0), reading = null, again = false;
  const cutUnder = async (fh, stat) => {
    const from = offset + heldLen;
    if ((ino !== null && stat.ino !== ino) || stat.size < from) return true;
    if (!tail.length) return false;
    const probe = Buffer.allocUnsafe(tail.length);
    const bytesRead = await readExact(fh, probe, 0, tail.length, from - tail.length);   // r7700: the counted reader — short ⇒ the guard's bytes differ: cut
    return bytesRead !== tail.length || !probe.equals(tail);
  };
  const readOnce = async () => {
    if (!armed) return;
    let fh = null;
    try {
      fh = await fs.promises.open(file, 'r');
      const stat = await fh.stat();
      const replaced = ino !== null && stat.ino !== ino;
      if (await cutUnder(fh, stat)) {
        offset = 0; held = []; heldLen = 0; tail = Buffer.alloc(0);
        if (cut) cut(replaced);
      }
      ino = stat.ino;
      if (atSize) { atSize = false; offset = stat.size; held = []; heldLen = 0; return; }
      const from = offset + heldLen;
      if (stat.size <= from) return;
      if (most !== null && stat.size - from > most) { if (far) far(stat.size); return; }
      const buf = Buffer.allocUnsafe(stat.size - from);
      const got = await readExact(fh, buf, 0, buf.length, from);   // r7700: the offset moves by the count: short ⇒ read again from it
      tail = Buffer.from(got >= TAIL_BYTES ? buf.subarray(got - TAIL_BYTES, got) : Buffer.concat([tail, buf.subarray(0, got)]).subarray(-TAIL_BYTES));
      // each byte is read once (a long line written in many chunks is held, never read again) and only the new bytes are searched. A newline byte never sits inside a UTF-8 character, so no character is cut
      const chunk = buf.subarray(0, got), nl = chunk.lastIndexOf(0x0a);
      if (nl < 0) { if (got) { held.push(chunk); heldLen += got; } return; }
      const whole = Buffer.concat([...held, chunk.subarray(0, nl + 1)]), rest = chunk.subarray(nl + 1);
      offset += whole.length; held = rest.length ? [rest] : []; heldLen = rest.length;
      for (const l of whole.toString('utf-8').split('\n')) {
        const trimmed = l.trim();
        if (!trimmed) continue;
        try { line(trimmed); } catch { }
      }
      if (end) end();
    } catch (e) { if (fault) fault(e); } finally { if (fh) await fh.close().catch((e) => { if (fault) fault(e); }); }
  };
  const read = () => {
    if (reading) { again = true; return reading; }
    reading = (async () => { try { do { again = false; await readOnce(); } while (again); } catch { } finally { reading = null; } })();
    return reading;
  };
  return {
    read,
    arm() { armed = true; },
    /** go on from a place somebody else read to: `offset` = the first byte of a line, `part` = what stands behind it already (a line still being written), `before` = the bytes read last, up to there: the guard */
    startAt(at) { ino = at.ino ?? null; offset = at.offset; held = at.part ? [at.part] : []; heldLen = at.part ? at.part.length : 0; tail = at.before ? Buffer.from(at.before.subarray(Math.max(0, at.before.length - TAIL_BYTES))) : Buffer.alloc(0); },
    startAtSize(of = ino) { ino = of; atSize = true; tail = Buffer.alloc(0); },
    /** where the whole lines read so far end */
    get place() { return { ino, offset }; },
  };
}

module.exports = { tailOf, TAIL_BYTES };
