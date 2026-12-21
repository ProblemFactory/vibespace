'use strict';
// THE `.door-reads-<key>` SIDECAR'S OWNER (lane usage-predict, 2026-11-15): how often the on-demand usage door
// (src/server/cli-usage-door.js) ran an account's CLI today, by caller — a person's press (`person`), a usage wall its
// conversation named (`wall`), the end of a turn (`afterTurn`, the owner's ruling of 2026-12-01) — and when it last ran. ONE writer of the count
// (bumpDoorRead: the door, BEFORE its spawn — the count is written first, and a count that could not be written refuses the
// read), ONE reader (readDoorReads). MEMORY IS AUTHORITATIVE once a key is read (the store writer's law): the file is written
// on the writer's own thread (src/store-writer.js `dirty` / `durable`), never synchronously on the hub's loop.
// It is ON DISK so a hub restart can add no read: the after-turn read's FIVE-MINUTE FLOOR (src/server/after-turn-read.js) is counted
// from `lastAt` — the START of the door's last run of the account by ANY caller (stamped before its program starts; a run that wrote
// nothing counts too: it was a request all the same), never from its answer; the wall's re-read uses `lastReadAt` (the later of the
// account's last RECORDED reading — its cache file's `fetchedAt` — and `lastAt`). The day is the hub's local day (the row says «today»).
// THE LAST ANSWER NOT UNDERSTOOD (主开发 r5799 law 3 — the Antigravity row's usage stood five days old and said only its age):
// `unreadAt` = since when the account's reads have written nothing (the first read that failed), `unreadCode` = the cause of the
// last one (主开发 r5868 (2): every cause the door names — 'unparsed', 'timeout', 'not-installed', …), both kept until an answer is
// read. Its SECOND writer, noteDoorAnswer (the door, after the answer is judged), writes only when the mark moves; bumpDoorRead
// carries it. On disk, so the row still says why its number is old after a hub restart.
const fs = require('fs');
const path = require('path');

const CALLERS = Object.freeze(['person', 'wall', 'afterTurn']);
const mem = new Map();   // the sidecar's path → its record (null = read, absent on disk)
const STORE_WRITER = () => require('./store-writer.js').storeWriter();
const LOG = (l) => console.log(l);

function doorReadsSidecarName(key) { return '.door-reads-' + String(key).replace(/[^\w.-]/g, '_'); }
function dayOf(ms) {
  const d = new Date(Number(ms));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const fileOf = (cacheDir, key) => path.join(cacheDir, doorReadsSidecarName(key));

/** THE ONE READER: the account's record — memory once read, else the file (absent or not an object ⇒ null). 主开发 r7628 (5): a file that
 *  could NOT be read (any failure but «no such file», or torn JSON) answers null too but is NOT memoized as «none» — unreadOf says so.
 *  主开发 r7659 (3): ITS RETRY IS BOUNDED — the failing file is read again at most once in UNREAD_RETRY_MS (an /api/usage request or a
 *  turn's end inside it reads nothing from disk), so a turn's end heals it without a person once a floor has passed; a run of the door
 *  (`force`: a person's press, the one caller the refusal never stops) reads it now. */
const UNREAD_RETRY_MS = 5 * 60 * 1000;   // = the after-turn read's floor
const unread = new Map();   // file → { code, at (the first failure), triedAt (the last read of the file) }
function readDoorReads(cacheDir, key, { force = false, nowMs = Date.now() } = {}) {
  const f = fileOf(cacheDir, key);
  if (mem.has(f)) return mem.get(f);
  { const u = unread.get(f); if (u && !force && nowMs - u.triedAt < UNREAD_RETRY_MS) return null; }   // r7659 (3): not read again inside the bound
  let j = null;
  try { j = JSON.parse(fs.readFileSync(f, 'utf-8')); } catch (e) { if (!(e && e.code === 'ENOENT')) { const u = unread.get(f); unread.set(f, { code: (e && e.code) || 'unparsed', at: u ? u.at : nowMs, triedAt: nowMs }); return null; } j = null; }
  unread.delete(f);
  const rec = j && typeof j === 'object' && !Array.isArray(j) ? j : null;
  mem.set(f, rec);
  return rec;
}

/** 主开发 r7628 (5): the account's record could not be read (not «no such file») → { code, at } | null — asked of the automatic callers */
function unreadOf(cacheDir, key, { nowMs = Date.now() } = {}) {
  const f = fileOf(cacheDir, key);
  if (mem.has(f)) return null;
  readDoorReads(cacheDir, key, { nowMs });   // r7659 (3): a first ask reads; a failing file is read again only past its bound
  return unread.get(f) || null;
}

/** Today's count by caller (zeros when the record is another day's) and the last run. PURE. */
function todayOf(rec, nowMs) {
  const same = !!rec && rec.day === dayOf(nowMs);
  const fenceGone = !!rec && rec.unreadCode === 'day-fence' && !same;   // the day's fence is its own day's: its mark AND its time leave together (主开发 r7628, r7659 (2))
  const out = { day: dayOf(nowMs), total: 0, lastAt: (rec && Number(rec.lastAt)) || null, unreadAt: (!fenceGone && rec && Number(rec.unreadAt) > 0 && Number(rec.unreadAt)) || null,
    unreadCode: (!fenceGone && rec && Number(rec.unreadAt) > 0 && typeof rec.unreadCode === 'string' && rec.unreadCode && rec.unreadCode) || null };
  for (const c of CALLERS) { out[c] = same ? Math.max(0, Math.floor(Number(rec[c]) || 0)) : 0; out.total += out[c]; }
  return out;
}

/** THE ONE WRITER: one run of the door for `caller`, at `atMs` — in memory at once, on disk through the store writer.
 *  → a promise of true when the record is on disk, false when its write failed (the door then refuses the read). */
function bumpDoorRead(cacheDir, key, caller, atMs, opts = {}) {
  const writer = opts.writer || STORE_WRITER, log = opts.log || LOG;
  if (!CALLERS.includes(caller)) throw new Error(`door-reads: unknown caller ${JSON.stringify(caller)}`);
  const f = fileOf(cacheDir, key), prev = readDoorReads(cacheDir, key, { force: true });   // a run of the door reads the record NOW (r7659 (3))
  const t = todayOf(prev, atMs);
  const next = { day: t.day, person: t.person, wall: t.wall, afterTurn: t.afterTurn, lastAt: Math.max(Number(atMs) || 0, Number(prev && prev.lastAt) || 0), lastBy: caller,
    ...(t.unreadAt ? { unreadAt: t.unreadAt, ...(t.unreadCode ? { unreadCode: t.unreadCode } : {}) } : {}) };   // law 3: the mark stays until an answer is read
  next[caller] += 1;
  mem.set(f, next);
  // a count that is not on disk is no count: memory goes back to what the file holds (the refused read never ran)
  const undo = () => { if (mem.get(f) === next) mem.set(f, prev); return false; };
  let w = null;
  try {
    w = typeof writer === 'function' ? writer() : writer;   // the store writer, or (suites) an object with its two verbs
    w.dirty(f, { name: 'door-reads.write', rank: 0, produce: () => JSON.stringify(mem.get(f)),
      onWritten: (ok, e) => { /* r12716 (2): a DROP is the writer's own line, once an episode */ if (!ok && !(e && e.code === 'EDROPPED')) log(`[door-reads] ${f}: its write failed (${(e && (e.code || e.name)) || 'an error'})`); } });
  } catch (e) { log(`[door-reads] ${f}: the writer threw (${e.message}) — not counted`); return Promise.resolve(undo()); }   // a throw is a failed write too
  return Promise.resolve(w.durable(f)).then((ok) => (ok === true ? true : undo()), undo);
}

/** LAW 3's writer (主开发 r5799 / r5868): the door judged a read of the account's CLI — `understood` false marks the record
 *  `unreadAt` (the FIRST failed read since the last reading: the row says «since») and `unreadCode` (the LAST one's cause); true (a
 *  reading) clears both. Writes ONLY when the mark moves: a second failure of the same cause writes nothing, a reading after a
 *  reading writes nothing. Memory at once, the file through the store writer, never awaited by the door; a write that FAILED puts
 *  memory back as it was (the row says what the disk will say after a restart). → a promise of true (on disk, or nothing to
 *  write) / false. */
function noteDoorAnswer(cacheDir, key, { understood, atMs, code = null } = {}, opts = {}) {
  const writer = opts.writer || STORE_WRITER, log = opts.log || LOG;
  const f = fileOf(cacheDir, key), prev = readDoorReads(cacheDir, key);
  const marked = !!(prev && Number(prev.unreadAt) > 0);
  const cause = understood ? null : String(code || 'unparsed');
  if (understood ? !marked : marked && (prev.unreadCode || 'unparsed') === cause) return Promise.resolve(true);
  const next = { ...(prev || {}) };
  if (understood) { delete next.unreadAt; delete next.unreadCode; } else { next.unreadAt = marked ? Number(prev.unreadAt) : (Number(atMs) || Date.now()); next.unreadCode = cause; }
  mem.set(f, next);
  const unmark = () => { if (mem.get(f) === next) mem.set(f, prev); return false; };   // r5868: a write that failed takes the mark back
  let w = null;
  try {
    w = typeof writer === 'function' ? writer() : writer;
    w.dirty(f, { name: 'door-reads.write', rank: 0, produce: () => JSON.stringify(mem.get(f)),
      onWritten: (ok, e) => { /* r12716 (2): a DROP is the writer's own line, once an episode */ if (!ok && !(e && e.code === 'EDROPPED')) log(`[door-reads] ${f}: its write failed (${(e && (e.code || e.name)) || 'an error'})`); } });
  } catch (e) { log(`[door-reads] ${f}: the writer threw (${e.message}) — the answer's mark is not kept`); return Promise.resolve(unmark()); }
  return Promise.resolve(w.durable(f)).then((ok) => (ok === true ? true : unmark()), unmark);
}

/** The account's last read, by any caller: the later of its recorded reading and the door's last run. */
function lastReadAt(cacheDir, key, usageWrite = require('./usage-cache-write.js')) {
  let rec = 0;
  try { rec = Number((usageWrite.readCacheObject(cacheDir, key) || {}).fetchedAt) || 0; } catch { rec = 0; }
  const d = readDoorReads(cacheDir, key);
  return Math.max(rec, Number(d && d.lastAt) || 0);
}
/** THE ROW /api/usage serves for an on-demand account (PURE): its reading and today's count — an account with NO reading but
 *  reads today is served too (law A3: an account whose reads all fail shows its count); neither ⇒ null. */
function homeAccountEntry(cache, reads) {
  const has = !!(cache && Array.isArray(cache.limits) && cache.limits.length);
  if (!has && !(reads && (reads.total || reads.unreadAt))) return null;
  return { limits: has ? cache.limits : [], fetchedAt: (has && cache.fetchedAt) || null, source: (has && cache.source) || null,
    windowNames: has && cache.windowNames && typeof cache.windowNames === 'object' ? cache.windowNames : null, reads };
}
/** Suites only: forget what memory holds (a «restart» of the reader). */
function _forget() { mem.clear(); unread.clear(); }

module.exports = { CALLERS, doorReadsSidecarName, dayOf, readDoorReads, todayOf, bumpDoorRead, noteDoorAnswer, lastReadAt, homeAccountEntry, _forget, unreadOf, UNREAD_RETRY_MS };
