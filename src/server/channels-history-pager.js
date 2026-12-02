'use strict';
/**
 * THE ACCOUNT-WIDE STORED-HISTORY PAGER — row B-5ab4 unit 2's form, its first commit (主开发 r7755): the keep pass's reader of
 * ONE account's stored messages, composed from a PER-CONVERSATION page reader. Nothing here changes the store; it reads only
 * what the hub already holds: the index's kept per-account slots (`index.keysKept`: each conversation's `lastAt`) and the
 * stored logs, one page at a time.
 *
 * THE READER IT IS COMPOSED FROM — `pageOf(adapterId, convId, { before, beforeId, limit })` → `{ records }` (oldest first by
 * `(at, vendorId)`, the `limit` newest ordering strictly before the boundary; `before: null` = the newest) or `{ failed, error }`
 * (a throw is read as a failure). That is lane lg-rewind's `pageBefore` (row B-5ab4 unit 2b cure, r6814: the engine's page over
 * the store's readTailSettled). This release does not carry it yet, so `storePageOf(store)` composes the same contract from the
 * store's own reader that runs off the loop, `readPageAsync` (row B-5ab4 unit one, r6561), by time. `before: null` is read
 * by TIME too (it is never the log's last lines): a log whose newest line is not its newest record would otherwise hand a
 * cursor past records never read.
 *
 * ITS LAWS (r7755):
 *  (i)   A STEP is ONE conversation's ONE page, read off the loop: the reader's own awaits. When a conversation is finished, the
 *        step first picks the next one: a scan of the account's kept slots that yields the loop every `scanSlice` slots. A step
 *        never holds the loop, and it never takes a whole log: it asks the reader for `page` records.
 *  (ii)  THE PASS IS RESUMABLE. Its place is a small plain object (`startPlace`, `placeRead`). The caller keeps it in the keep's
 *        own record; a step reads the place it is handed and answers the next one. A restart goes on where it stood: in the
 *        conversation it was reading, below the record it read last. It never begins again at the newest.
 *  (iii) IT HOLDS its place, one page of records, and the pick's page: the `page` conversations that come next in the walk,
 *        in memory only and rebuilt from the place. That is fixed whatever the number of conversations: one scan picks `page`
 *        conversations, never one scan a conversation, and never a list of them all. «Newest first» is the kept slots' own
 *        `lastAt`, held by the hub: no list is built for the pass.
 *  (iv)  IT BUILDS NO DEDUP SET: it reads and hands; it judges nothing.
 *  (v)   IT ASKS NO VENDOR: it reads stored logs only, and requires nothing.
 *
 * THE ORDER, and its one hazard. A conversation's `lastAt` only RISES (an append, a directory's time). In a newest-first walk,
 * a conversation not yet read whose `lastAt` rises past the place would land among those already read, and be skipped. So the
 * walk has two parts:
 *   MAIN — the conversations whose `lastAt` ≤ `t0` (the pass's CEILING, its start's time), newest first by `(lastAt, key)`;
 *   TAIL — then those above `t0`, by key: an order no write changes.
 * A record stored after `t0` is handed by its own append (the keep's live road, `w.fresh`), so the pass owes only what was
 * stored before it. A conversation whose `lastAt` rose above `t0` is in TAIL, and is read there.
 * A row that rose, stayed ≤ `t0` and crossed the place (a record of an old time stored late, a directory's time) is the hazard.
 * `movedPlace` (pure) lowers `t0` below it, so it is read in TAIL, together with the rows already read above it: a row read
 * twice costs a read, a skipped one loses files. The caller calls `moved` from the store's touch hook (`index.onTouch`) at EVERY
 * touch. A touch of the whole map lowers `t0` below the place itself. The conversation being read keeps its cursor.
 * The same touch drops the pick's page whenever a row can move inside MAIN, and a scan that saw such a move while it ran
 * scans again, so a stale pick never moves the place past a row.
 *
 * SAID: the reader's own time order is the pass's. `readPageAsync` / `readTail` by time may never answer a record filed far out
 * of its time order (the store's manual). Such a record was handed by its own append when it was stored. A conversation whose
 * `lastAt` is below the span's lower end (`to`) is not read: `lastAt` is its newest message's time (a vendor's notice and an
 * unsent draft do not move it, and carry no file to keep).
 */

const PAGE = 200;            // the records a page (unit 2's keep pass page) — and the conversations a pick holds
const SCAN_SLICE = 2000;     // kept slots read between two yields of the loop
const SCAN_AGAIN = 8;        // scans of a pick a moving MAIN may ask, before the step says so and the place waits
const KEYS_TRIES = 8;        // waits for the account's kept keys (a big index builds them in slices)
const HIGH_ID = '￿';    // a tie above every vendor id: the span's `from` read INCLUSIVE through a strict reader
const PLACE_V = 1;

const num = (x) => { const n = Number(x); return Number.isFinite(n) ? n : 0; };
/** MAIN's order: `a` is read BEFORE `b` (newer `lastAt`; a tie by the greater key) */
const mainFirst = (a, b) => a.at > b.at || (a.at === b.at && a.key > b.key);
/** TAIL's order: by key */
const tailFirst = (a, b) => a.key < b.key;

/** A new pass's place: MAIN, nothing picked yet, the ceiling `t0` (the pass's start). */
function startPlace(t0) { return { v: PLACE_V, t0: num(t0), phase: 'main', at: null, key: null, msg: null }; }

/** A kept place, or null when it is not one this pager wrote (the caller starts the pass again: nothing is lost by a start). */
function placeRead(raw) {
  if (!raw || typeof raw !== 'object' || raw.v !== PLACE_V) return null;
  if (typeof raw.t0 !== 'number' || !Number.isFinite(raw.t0) || (raw.phase !== 'main' && raw.phase !== 'tail')) return null;
  if (raw.key === null) return raw.msg === null ? { v: PLACE_V, t0: raw.t0, phase: raw.phase, at: null, key: null, msg: null } : null;
  if (typeof raw.key !== 'string' || typeof raw.at !== 'number' || !Number.isFinite(raw.at)) return null;
  const m = raw.msg;
  if (m === null || m === 'end') return { v: PLACE_V, t0: raw.t0, phase: raw.phase, at: raw.at, key: raw.key, msg: m };
  if (!m || typeof m !== 'object' || typeof m.at !== 'number' || !Number.isFinite(m.at) || typeof m.id !== 'string') return null;
  return { v: PLACE_V, t0: raw.t0, phase: raw.phase, at: raw.at, key: raw.key, msg: { at: m.at, id: m.id } };
}

/**
 * PURE — the ceiling after a touch, judged against `ref` (where the place stands, or will stand when the step in flight
 * answers): a touched row's facts as they stand now (`{ key, at }`, `at` its `lastAt`), or null for a touch of the whole
 * map → the lower ceiling, or null (unchanged). In MAIN, a row whose `lastAt` is ≤ `t0` and now orders BEFORE the place may be
 * a row not yet read that moved: `t0` goes below it, so it is read in TAIL with the rows already read above it. A row above
 * `t0` is in TAIL already; a row still after the place is read when the walk gets there; the row being read keeps its
 * cursor. TAIL's order is by key: no touch changes it.
 */
function ceilingAfter(ref, row) {
  if (!ref || ref.phase !== 'main' || ref.key === null) return null;
  if (row === null) return ref.at - 1 < ref.t0 ? ref.at - 1 : null;
  if (!row || typeof row !== 'object' || String(row.key) === ref.key) return null;
  const at = num(row.at);
  if (at > ref.t0) return null;
  if (!mainFirst({ at, key: String(row.key) }, ref)) return null;
  return at - 1;
}
/** PURE — `ceilingAfter` applied to the place itself (the reducer's own move) */
function movedPlace(place, row) { const t0 = ceilingAfter(place, row); return t0 === null || !(t0 < place.t0) ? place : { ...place, t0 }; }
/** PURE — the place a step's answer leaves, the ceiling a move lowered meanwhile kept: the ceiling of one pass only ever falls */
function nextPlace(held, answer) { return held && answer && Number.isFinite(held.t0) && held.t0 < answer.t0 ? { ...answer, t0: held.t0 } : answer; }
const withT0 = (place, t0) => (place && Number.isFinite(t0) && t0 < place.t0 ? { ...place, t0 } : place);
const sameCursor = (a, b) => !!a && !!b && a.phase === b.phase && a.key === b.key && a.at === b.at
  && (a.msg === b.msg || (!!a.msg && !!b.msg && typeof a.msg === 'object' && typeof b.msg === 'object' && a.msg.at === b.msg.at && a.msg.id === b.msg.id));

/** The release's reader in the per-conversation contract: the store's readPageAsync BY TIME (`before: null` = the newest by time). */
function storePageOf(store) {
  return async (adapterId, convId, { before = null, beforeId = null, limit = PAGE } = {}) => {
    const r = await store.readPageAsync(adapterId, convId, { before: before === null ? Infinity : before, beforeId, limit });
    return { records: r && Array.isArray(r.records) ? r.records : [] };
  };
}

const nextTurn = () => new Promise((r) => setImmediate(r));

/**
 * `createHistoryPager({ index, pageOf, page, scanSlice, turn })` → { step, moved, touched, forget, held, stats }
 *   index  — the store's index (`keysKept`, `keysReady`, `rows`)
 *   step(adapterId, span, place) → { records, convId, place, done, failed? } — ONE conversation's ONE page. `span` = { from, to }
 *            (from: the newest time read, INCLUSIVE, null = the newest; to: the oldest, inclusive, absent = the start). The
 *            records are the page's records inside the span. `failed`: the place stands, nothing is skipped; ask again later.
 *            The caller keeps `nextPlace(held, answer.place)`, and runs one step at a time an account.
 *   moved(adapterId, place, key) → place — the touch hook's call for EVERY touched row of the account (key null = the whole
 *            map). It judges the move against where the place will stand when a step in flight answers.
 *   touched(key) — the pick's half of `moved`: drops a pick a move may have made stale
 *   forget(adapterId) — the account's memory dropped (its pass ended or the account left)
 *   held() — the conversations the picks hold, all accounts (the memory law's witness)
 */
function createHistoryPager({ index, pageOf, page = PAGE, scanSlice = SCAN_SLICE, turn = nextTurn } = {}) {
  if (!index || typeof index.keysKept !== 'function' || typeof index.rows !== 'function') throw new TypeError('the pager reads the store index (keysKept, rows)');
  if (typeof pageOf !== 'function') throw new TypeError('the pager is composed from a per-conversation page reader');
  // adapterId → { t0: MAIN's ceiling while MAIN is read (null: TAIL, or no step yet), pick: the pick's page { phase, t0, to,
  // from, rows } or null, moves: a count raised by every touch that can move a row inside MAIN, ref: where the place stands
  // or will stand when the step in flight answers, busy } — memory only; nothing in it is needed to resume
  const accts = new Map();
  let wholeMoves = 0;
  const stats = { scans: 0, slots: 0, yields: 0, pages: 0, rescans: 0 };
  const acctOf = (id) => { let a = accts.get(id); if (!a) accts.set(id, (a = { t0: null, pick: null, moves: 0, ref: null, busy: false })); return a; };
  const moveCount = (a) => wholeMoves + a.moves;

  function touched(key) {
    if (key === null || key === undefined) { wholeMoves++; for (const a of accts.values()) a.pick = null; return; }
    const en = index.rows()[key];
    if (!en || en.adapterId == null) return;
    const a = accts.get(String(en.adapterId));
    if (!a || a.t0 === null || num(en.lastAt) > a.t0) return;   // no MAIN read here, or a row above MAIN's ceiling (TAIL's)
    a.moves++;
    if (a.pick && a.pick.phase === 'main') a.pick = null;
  }
  function moved(adapterId, place, key) {
    touched(key);
    const id = String(adapterId), a = accts.get(id);
    const ref = a && a.ref ? a.ref : place;
    let row = null;
    if (key !== null && key !== undefined) {
      const en = index.rows()[key];
      if (!en || String(en.adapterId) !== id) return place;
      row = { key: String(key), at: num(en.lastAt) };
    }
    const t0 = ceilingAfter(ref, row);
    if (t0 === null) return place;
    if (a && a.ref) a.ref = withT0(a.ref, t0);
    if (a && a.t0 !== null) a.t0 = Math.min(a.t0, t0);
    return place && place.phase === 'main' ? withT0(place, t0) : place;
  }

  async function keysOf(adapterId) {
    for (let i = 0; i < KEYS_TRIES; i++) {
      const kk = index.keysKept(adapterId);
      if (kk) return kk;
      if (typeof index.keysReady === 'function') await index.keysReady();
      await turn();
    }
    return null;
  }
  /** the `page` first rows of the phase's order after the place that pass `keep` — one scan of the account's kept slots */
  async function scan(adapterId, kk, keep, first) {
    const out = [];
    let seen = 0;
    const visit = (key, slot) => {
      const row = { at: num(slot && slot.at), key };
      if (!keep(row)) return;
      if (out.length >= page && !first(row, out[out.length - 1])) return;
      let lo = 0, hi = out.length;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (first(out[mid], row)) lo = mid + 1; else hi = mid; }
      out.splice(lo, 0, row);
      if (out.length > page) out.pop();
    };
    for (const [key, slot] of kk.keys) { visit(key, slot); if (++seen % scanSlice === 0) { stats.yields++; await turn(); } }
    for (const [key, slot] of kk.odd) {   // a row whose key is not its account's (a damaged act line): judged by its own row
      const en = index.rows()[key];
      if (en && String(en.adapterId) === String(adapterId)) visit(key, slot);
      if (++seen % scanSlice === 0) { stats.yields++; await turn(); }
    }
    stats.scans++; stats.slots += seen;
    return out;
  }
  /** the conversation after the place in its phase (MAIN, then TAIL) → { place } | { place: null, last } (the walk is done) |
   *  { failed }. The ceiling is the account's own (`a.ref.t0`): a move judged during the pick lowers it at once. */
  async function pick(adapterId, a, span, p0) {
    const to = span.to === undefined || span.to === null ? null : num(span.to);
    let p = p0;
    for (let tries = 0; ;) {
      const main = p.phase === 'main', t0 = a.ref.t0;
      let pk = a.pick, j = -1;
      if (pk && !(pk.phase === p.phase && pk.t0 === t0 && pk.to === to)) pk = null;
      if (pk && p.key === null && pk.from !== null) pk = null;
      if (pk && p.key !== null) { j = pk.rows.findIndex((r) => r.key === p.key && r.at === p.at); if (j < 0) pk = null; }
      if (pk && j + 1 >= pk.rows.length && pk.rows.length >= page) pk = null;   // the page read to its end: the next page is scanned
      if (!pk) {
        const kk = await keysOf(adapterId);
        if (!kk) return { failed: 'the account\'s conversations are not kept by account on this index yet — the place waits' };
        const cur = p.key === null ? null : { at: p.at, key: p.key };
        const seenMoves = moveCount(a), ceil = a.ref.t0;
        const keep = main
          ? (r) => r.at <= ceil && (to === null || r.at >= to) && (cur === null || mainFirst(cur, r))
          : (r) => r.at > ceil && (to === null || r.at >= to) && (cur === null || r.key > cur.key);
        const rows = await scan(adapterId, kk, keep, main ? mainFirst : tailFirst);
        if (main && (moveCount(a) !== seenMoves || a.ref.t0 !== ceil)) {   // a row moved inside MAIN while the scan ran: its pick may be stale
          stats.rescans++;
          if (++tries >= SCAN_AGAIN) return { failed: 'the account\'s conversations kept moving while the next one was picked — the place waits' };
          continue;
        }
        pk = a.pick = { phase: p.phase, t0: ceil, to, from: cur, rows };
        j = -1;
      }
      // the next row of the pick; in MAIN a row that has risen above the ceiling since the scan is passed by (TAIL reads it)
      let next = null;
      for (let i = j + 1; i < pk.rows.length; i++) {
        const r = pk.rows[i];
        if (main) { const en = index.rows()[r.key]; if (en && num(en.lastAt) > pk.t0) { p = { ...p, at: r.at, key: r.key, msg: 'end' }; continue; } }
        next = r; break;
      }
      if (next) return { place: { v: PLACE_V, t0: pk.t0, phase: p.phase, at: next.at, key: next.key, msg: null } };
      if (pk.rows.length >= page) continue;   // the pick's page passed by whole: the next is scanned from the place it reached
      if (main) { p = { v: PLACE_V, t0: a.ref.t0, phase: 'tail', at: null, key: null, msg: null }; a.t0 = null; a.ref = p; continue; }
      return { place: null, last: p };
    }
  }

  async function step(adapterId, span = {}, raw = null) {
    const id = String(adapterId);
    const held = placeRead(raw);
    if (!held) throw new TypeError('not a place of this pager — start the pass again (startPlace)');
    const a = acctOf(id);
    if (a.busy) throw new Error('one step at a time an account: the caller runs one pass loop');
    // a move judged after the last answer, before the caller kept it, lowered the ceiling of the place that answer named
    const p0 = a.ref && sameCursor(a.ref, held) ? withT0(held, a.ref.t0) : held;
    a.busy = true; a.ref = p0; a.t0 = p0.phase === 'main' ? p0.t0 : null;
    try {
      const sp = span && typeof span === 'object' ? span : {};
      let p = p0;
      if (p.key === null || p.msg === 'end') {
        const r = await pick(id, a, sp, p);
        if (r.failed) return { records: [], convId: null, place: withT0(p0, a.ref.t0), done: false, failed: r.failed };
        if (!r.place) { a.pick = null; a.ref = withT0(r.last, a.ref.t0); return { records: [], convId: null, place: a.ref, done: true }; }
        p = a.ref = withT0(r.place, a.ref.t0);
      }
      const en = index.rows()[p.key];
      if (!en || String(en.adapterId) !== id) { a.ref = withT0({ ...p, msg: 'end' }, a.ref.t0); return { records: [], convId: null, place: a.ref, done: false }; }   // the conversation left
      const convId = String(en.id);
      const from = sp.from === undefined || sp.from === null ? null : num(sp.from);
      const to = sp.to === undefined || sp.to === null ? null : num(sp.to);
      const before = p.msg ? p.msg.at : from, beforeId = p.msg ? p.msg.id : (from === null ? null : HIGH_ID);
      let pg;
      try { pg = await pageOf(id, convId, { before, beforeId, limit: page }); } catch (e) { pg = { failed: true, error: (e && (e.code || e.message)) || String(e) }; }
      if (!pg || pg.failed || !Array.isArray(pg.records)) return { records: [], convId, place: a.ref, done: false, failed: `a page of ${convId} could not be read (${(pg && pg.error) || 'no answer'}) — the place stands` };
      stats.pages++;
      const recs = pg.records, oldest = recs[0];
      const handed = to === null ? recs : recs.filter((r) => num(r && r.at) >= to);
      let msg = recs.length < page || !oldest || (to !== null && num(oldest.at) < to) ? 'end' : { at: num(oldest.at), id: String(oldest.vendorId == null ? '' : oldest.vendorId) };
      if (msg !== 'end' && p.msg && msg.at === p.msg.at && msg.id === p.msg.id) msg = 'end';   // a reader that did not move: never asked again
      a.ref = withT0({ ...p, msg }, a.ref.t0);
      return { records: handed, convId, place: a.ref, done: false };
    } finally { a.busy = false; }
  }

  function forget(adapterId) { accts.delete(String(adapterId)); }
  function held() { let n = 0; for (const a of accts.values()) n += a.pick ? a.pick.rows.length : 0; return n; }
  return { step, moved, touched, forget, held, stats: () => ({ ...stats }) };
}

module.exports = { createHistoryPager, startPlace, placeRead, movedPlace, nextPlace, ceilingAfter, storePageOf };
