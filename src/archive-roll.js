'use strict';
// THE REFUSED READINGS' ARCHIVE (data/archive/readings-window-mismatch.ndjson) — ITS ONE APPENDER AND ITS ROLL.
//
// THE APPENDER (B-574d, lane bl-accounts, 主开发 r15071 / r15081): a reading refused by name was appended on the hub's loop at THREE
// sites in two files (the pool engine's window guard and its refused wall, the /usage panel's identity verdict), each a mkdir and an
// append on the data share. Now every one of them hands its row to `archiveReading`, ONE queue of the file, in order, and the store
// writer's thread appends it, synced (src/device-audit.js journal, THE ONE APPENDER). Each line is the only record of a refused reading:
//   - THE QUEUE IS BOUNDED (主开发 r15162 (d)): while the storage does not answer it holds at most QUEUE_MAX (4 MB) of rows; past it the
//     OLDEST unwritten go, said once and counted at the next landing (`lost`) — a refused reading moves no account and no bill, so the
//     hub's memory comes first. The hub's stop writes what is queued;
//   - WHAT A HARD KILL CAN LOSE: the lines queued since the last landed append (the writer's pace, at least 0.5 s). No act waits for one;
//   - never twice: an append not answered is looked up in the file's end first; an end that cannot be read is no proof that a line is
//     missing, so its lines WAIT and it is read again (`unread: 'wait'` — the identity repair counts these rows as evidence); at a stop
//     nothing can wait, and they are written: a row twice is one more row of the same fact, a row lost is the reading's only record.
// Its one reader is the identity repair (src/reading-repair.js), which settles the queue before it reads the file off the loop.
//
// THE ROLL BY RENAME (B-360d part 3 U2, 主开发 r1459 — past 5 MB the archive was rolled by a WHOLE synchronous read of the file, an
// append of those bytes to a per-day file and an empty write, on the loop and on the data share). The live file is RENAMED to a
// per-day shard: nothing read or rewritten. A shard that exists is never written over (a second roll the same day takes the next
// sequence number), so an archive never loses what it exists to keep. Since r15071 the roll runs AFTER a landing that left the file
// past the bound, off the loop, with no append of it out (journal's `roll`): the lines queued meanwhile wait for its end.
//
// THE MOVED WINDOWS' ARCHIVE (data/archive/readings-foreign-usage-cache.ndjson) GOES THROUGH IT TOO (B-574d, 主开发 r15199): the old
// window stamp of an account whose weekly window moved (the pool engine's), the legacy stamp an isolated /usage panel replaced, and
// what the identity repair moved or took out (src/reading-repair.js, one account a turn) — each was a mkdir and an append on the loop.
// Its door is `archiveMove`: a row here is the ONLY copy of a value that is written over in the same turn, so it is the writer's next
// write (its pace set aside) and is never dropped at the queue's bound; the file is NEVER ROLLED, as it never was (a row an account and
// a move). No code of the product reads it.
const fs = require('fs');
const path = require('path');

const READINGS_MAX = 5 * 1024 * 1024;
const MOVES = 'readings-foreign-usage-cache.ndjson';   // the moved windows' archive: never rolled, whoever asks for its queue first

/** `file` past `maxBytes` → RENAMED to `<base>-<yyyymmdd>.ndjson` (then `-<yyyymmdd>-2`, `-3` …) and that path answered; under
 *  the bound, or no file → null. Rejects with what the rename throws (the live file goes on taking the lines). */
async function rollIfOver(file, maxBytes, { now = Date.now() } = {}) {
  let st;
  try { st = await fs.promises.stat(file); } catch { return null; }
  if (!(st.size > maxBytes)) return null;
  const day = new Date(now).toISOString().slice(0, 10).replace(/-/g, '');
  const base = file.replace(/\.ndjson$/, `-${day}`);
  for (let n = 1; n < 1000; n++) {
    const shard = n === 1 ? `${base}.ndjson` : `${base}-${n}.ndjson`;
    let free = false;
    try { await fs.promises.stat(shard); } catch (e) { if (!e || e.code !== 'ENOENT') throw e; free = true; }   // a name that cannot be asked about is not free
    if (!free) continue;
    await fs.promises.rename(file, shard);
    return shard;
  }
  return null;
}

/** The one queue of `file` (src/device-audit.js: one a file, whoever asks first). `writer`: a suite's own store writer. */
function archiveOf(file, { writer = null, maxBytes = READINGS_MAX, log = (m) => console.warn(m) } = {}) {
  const W = () => writer || require('./store-writer.js').storeWriter();
  /** the hand-off to the store writer, under its timed-sync row's literal name (test-architecture §72) */
  function askArchive(o) { return W().dirty(file, { name: 'reading-archive.write', ...o }); }
  return require('./device-audit.js').journal({ file, bound: Infinity, ask: askArchive, durable: () => W().durable(file), log, unread: 'wait', atStop: 'again', roll: path.basename(file) === MOVES ? null : async () => (await rollIfOver(file, maxBytes)) !== null });
}
/** One refused reading → its line, queued (never throws: an archive line never fails the verdict it records). */
function archiveReading(file, row, opts) {
  try { archiveOf(file, opts).append(JSON.stringify({ at: Date.now(), store: 'usage-cache', ...row }) + '\n'); } catch { /* a row that cannot be written as JSON */ }
}
/** One value about to be written over (a window stamp, a repaired row) → its line in the moved windows' archive, queued as the writer's
 *  next write and kept past the bound (never throws). `settled(file)` says when it is on disk. */
function archiveMove(file, row, opts) {
  try { archiveOf(file, opts).append(JSON.stringify(row) + '\n', { keep: true, act: true }); } catch { /* a row that cannot be written as JSON */ }
}
/** Every row archived before this call on disk (true), or its append failed and is owed (false). A file nothing was archived to: true.
 *  True says that none WAITS, no more (round 422): a refused reading dropped at the queue's bound is not on disk either — `lost` counts it. */
const settled = (file) => archiveOf(file).whenWritten();
/** The rows dropped at the queue's bound since the hub started → { total, lastAt } */
const lost = (file) => archiveOf(file).lost();

module.exports = { rollIfOver, archiveReading, archiveMove, settled, lost, READINGS_MAX };
