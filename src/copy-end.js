'use strict';
/**
 * copy-end.js — ROW B-1309, STEP B (主开发 r18244 / r18294): THE END OF THE COPY ALONE. A paired machine's file past the fetch's bound is
 * copied here by its growth; where the machine's program cut its own last rows out of it in place, the copy's end is no longer the
 * file's, and no whole fetch can bring it. The two still share all but a few rows, so src/hosts.js (`endAnew`) asks once for the last
 * mebibyte of the copy's own range, finds the last whole row both share (`partsAt`) and fetches what stands behind it. This module holds
 * the rule and the landing; it asks no machine.
 *  · NEVER IN PLACE: whoever pages through the copy goes by places in it. The new one is written beside the old one, synced by the handle
 *    that wrote it, PROVEN (its length, and the piece round the seam read back as the machine gave it: a clone that a disk calls done and
 *    is not would else be the conversation from then on), and renamed over it, inside the one flight of that copy.
 *  · WHAT IT COSTS: where the disk can clone, the fetched end. Where it cannot, the kept part is read and written once more, a step at a
 *    time: the whole copy's size an act. A program that rewrites its last rows with each reply would have that at every look, so such an
 *    act is held back while the last one of that copy is younger than HOLD_MS (`hosts.js`): at most the copy's size in five minutes, one
 *    MB a second for a copy of 300 MB. The copy stands as it stood meanwhile. One that was refused behind that mebibyte, ended in
 *    zero bytes, or could not be landed (no room), holds the next one back as well.
 *  · ITS NUMBER IS A NEW ONE: the transcripts' line index and the task list know a file by its number. A disk may give the number of the
 *    copy before last again, or of one before that: such a one is not taken (`shun`), or they would go on from lines that are gone.
 */
const fs = require('fs');
const FC = require('./fd-close.js');
const { readWhole } = require('./read-exact.js');
const fsp = fs.promises;

const TAIL_BYTES = 1024 * 1024;   // the one ask (hosts.js: and a seam's bytes before it): a program cuts inside the last 64 KiB of its file; several cuts between two looks add up
const SAME_BYTES = 4096;          // at least this many equal bytes stand before the first that differs, or it is another file
const STEP = 4 * 1024 * 1024;     // the kept part is copied, and the end written, this much at a time
const HOLD_MS = 5 * 60000;
const TEMP = '.end-tmp';   // beside the copy: one flight a copy, so one name (…2, …3 where the ones before bear numbers not to be taken)

/** how many first bytes two pieces share. PURE */
function sharedBytes(a, b) {
  const n = Math.min(a.length, b.length);
  let at = 0;
  if (n && a.compare(b, 0, n, 0, n) === 0) return n;
  for (const step of [65536, 4096, 256, 16, 1]) while (at + step <= n && a.compare(b, at, at + step, at, at + step) === 0) at += step;
  return at;
}
/** WHERE THE COPY AND THE FILE PART: two pieces that begin at the same place `from` → the place behind the last line end both share, or null:
 *  fewer than SAME_BYTES equal bytes before the first that differs, or no line ends among them. The copy keeps whole rows only. PURE */
function partsAt(held, theirs, from) {
  const same = sharedBytes(held, theirs);
  if (same < SAME_BYTES) return null;
  const nl = held.lastIndexOf(0x0a, same - 1);
  return nl < 0 ? null : from + nl + 1;
}
const away = (f) => fsp.rm(f, { force: true });   // a landing's own file, never the copy
/** a piece of the copy, off the loop; a shorter one throws */
async function pieceOf(file, at, len) {
  const fh = await fsp.open(file, 'r');
  try { const b = Buffer.allocUnsafe(len); await readWhole(fh, b, 0, len, at, 'the kept copy'); return b; } finally { await fh.close(); }
}
/** may the disk lay the copy's own blocks under a second name? → false: it cannot (or not here), and the caller copies */
async function cloneFile(from, to) {
  try { await fsp.copyFile(from, to, fs.constants.COPYFILE_EXCL | fs.constants.COPYFILE_FICLONE_FORCE); return true; }
  catch { await away(to); return false; }
}
async function writeAt(fh, buf, at) {
  for (let o = 0; o < buf.length;) {
    const { bytesWritten: n } = await fh.write(buf, o, Math.min(STEP, buf.length - o), at + o);
    if (!(n > 0)) throw Object.assign(new Error('a short write'), { code: 'ESHORT' });
    o += n;
  }
}
const unproven = (what) => Object.assign(new Error(`the new copy is not what was written: ${what}`), { code: 'ECOPYPROOF' });

/** THE LANDING. `held` = the copy as this fetch read it ({ ino, size }); `keep` = how much of it stays; `got` = what the machine gave from
 *  `at` on (at <= keep: the bytes before `keep` are the seam, the copy's own). `pieces()` is told before the kept part is copied out (no
 *  clone); `begin()` runs once the new copy is proven, right before its name: what it throws lands nothing. → the new copy's number.
 *  Whatever throws, the old copy stands as it stood and nothing is left beside it */
async function landEnd(file, { held, keep, at, got }, { shun = [], clone = cloneFile, pieces = () => { }, begin = async () => { }, say = console.warn } = {}) {
  const where = 'the end of a kept copy', more = got.subarray(keep - at);
  const stands = async () => { const s = await fsp.stat(file, { bigint: true }); if (String(s.ino) !== String(held.ino) || Number(s.size) !== held.size) throw Object.assign(new Error('the kept copy moved meanwhile'), { code: 'ECOPYMOVED' }); return s; };
  const made = [], clear = async () => { for (const f of made) await away(f); };
  let out = null, src = null, ino = '', failed = null;
  try {
    const mode = Number((await stands()).mode) & 0o777;
    for (;;) {
      const tmp = file + TEMP + (made.length ? made.length + 1 : ''); made.push(tmp);
      await away(tmp);   // one that a stopped hub left
      const cloned = await clone(file, tmp);
      out = await fsp.open(tmp, cloned ? 'r+' : 'wx+', mode);
      ino = String((await out.stat({ bigint: true })).ino);
      if (shun.includes(ino) && made.length <= shun.length) { await out.close(); out = null; continue; }   // it stays until the end, so the next one bears another number: one more of them than numbers not to be taken, and one is new (or the disk gives every file the same)
      if (cloned) { await out.truncate(keep); break; }
      pieces();
      src = await fsp.open(file, 'r');
      const step = Buffer.allocUnsafe(Math.min(STEP, keep));
      for (let p = 0; p < keep;) { const n = Math.min(step.length, keep - p); await readWhole(src, step, 0, n, p, 'the kept copy'); await writeAt(out, step.subarray(0, n), p); p += n; }
      break;
    }
    await writeAt(out, more, keep);
    try { await out.sync(); } catch (e) { if (!FC.syncUnsupportedLands(e, where, say)) throw e; }
    // THE PROOF (r18294 (a))
    const size = Number((await out.stat()).size), round = got.subarray(0, keep - at + SAME_BYTES), back = Buffer.alloc(round.length);
    if (size !== keep + more.length) throw unproven(`${size} bytes, ${keep + more.length} meant`);
    await readWhole(out, back, 0, back.length, at, 'the new copy');
    if (!back.equals(round)) throw unproven('the piece round its seam reads otherwise');
  } catch (e) { failed = e; }
  if (src) { try { await src.close(); } catch (e) { failed = failed || e; } }
  out = await FC.closeWrittenHandle(out, where, (l) => { failed = failed || Object.assign(new Error(l), { code: 'ECOPYCLOSE' }); });   // a close that fails after the write: its bytes may not be there
  try {
    if (failed) throw failed;
    await stands();
    await begin();
    await fsp.rename(made[made.length - 1], file);
  } finally { await clear().catch(() => { }); }   // a file left here goes at the next start (hosts.js sweepJsonlCache)
  return ino;
}
/** is that file's name one of a landing's own, left by a hub that stopped in the middle? */
const isLeftover = (name) => /\.end-tmp\d*$/.test(String(name));

module.exports = { TAIL_BYTES, SAME_BYTES, HOLD_MS, sharedBytes, partsAt, pieceOf, cloneFile, landEnd, isLeftover };
