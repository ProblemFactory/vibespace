'use strict';
/**
 * THE ACCOUNT-WIDE STORED-HISTORY PAGER — row B-5ab4 unit 2's form (主开发 r7755; its design read in r7774): the keep pass's
 * reader of ONE account's stored messages, composed from a PER-CONVERSATION page reader. Nothing here changes the store; it
 * reads only what the hub already holds: the index's kept per-account slots (`index.keysKept`: each conversation's `lastAt`)
 * and the stored logs, one page at a time.
 *
 * THE READER IT IS COMPOSED FROM — `pageOf(adapterId, convId, { before, beforeId, limit })` → `{ records }` (oldest first by
 * `(at, vendorId)`, the `limit` newest ordering strictly before the boundary; `before: null` = the newest) or `{ failed, error }`
 * (a throw is read as a failure). That is lane lg-rewind's `pageBefore` (row B-5ab4 unit 2b cure, r6814: the engine's page over
 * the store's readTailSettled), which this release does not carry. `storePageOf(store)` composes the same contract from the
 * release's own reader off the loop, `readPageAsync`, by time (`before: null` = the newest BY TIME, never the log's last lines).
 * It is the LEGS' stand-in only: that reader keeps a newline count for each conversation it reads and asks the place cache, so
 * it warms what the poll holds (r7774: the pass warms nothing). THE PRODUCT's reader is `coldPageOf(store)`: lane lg-rewind's COLD
 * settled read (record 2996, 主开发 r7830) — no place patched in, the place cache neither filled nor let go, no count kept.
 *
 * ITS LAWS (r7755):
 *  (i)   A STEP is ONE conversation's ONE page, read off the loop: the reader's own awaits. When a conversation is finished, the
 *        step first picks the next one: a scan of the account's kept slots that yields the loop every `scanSlice` slots. A step
 *        never holds the loop, and it never takes a whole log: it asks the reader for `page` records.
 *  (ii)  THE PASS IS RESUMABLE: its WHOLE state is the place (r7774 (2)) — `{ v, start, ceil, phase, main, tail, msg }`: the
 *        start instant, the ceiling, the phase, MAIN's place, TAIL's key place and the cursor inside the conversation being
 *        read. The caller keeps it in the keep's own record; a restart resumes from it exactly (the crash law below).
 *  (iii) IT HOLDS its place, one page of records, and the pick's page: the `page` conversations that come next in the walk,
 *        in memory only and rebuilt from the place. «Newest first» is the kept slots' own `lastAt`: no list is built for the pass.
 *  (iv)  IT BUILDS NO DEDUP SET: it reads and hands; it judges nothing.
 *  (v)   IT ASKS NO VENDOR: it reads stored logs only, and requires nothing.
 *
 * THE ORDER. Every place and the ceiling are (time, key) — never a time alone (r7774 (1)): many conversations share one instant
 * (an import), and none is skipped or read twice in a row at a tie. The walk order: a newer `lastAt` first, a tie by the greater
 * key. MAIN = the conversations strictly AFTER the ceiling in that order (at the start, the ceiling is (start, the key above
 * every key): the conversations whose `lastAt` ≤ the start), newest first; TAIL = the rest, by key — an order no write changes.
 * A conversation's `lastAt` only RISES (an append, a directory's time): a row moves only toward the walk's beginning, and so
 * a conversation not yet read could rise past the place and land among those read. A record stored after the start is handed
 * by its own append (the keep's live road, `w.fresh`); the pass owes what was stored before it. So:
 *  - a row that rose to or before the ceiling is in TAIL, read there;
 *  - a row that rose inside MAIN past the place: `ceilingAfter` (PURE) lowers the ceiling TO it — it, and the rows already
 *    read before it, are read in TAIL (a row read twice costs a read; a skipped one loses its files). The caller calls `moved`
 *    from the store's touch hook (`index.onTouch`) at EVERY touch: constant work — a lookup, two compares, the ceiling lowered
 *    in memory; never a scan, never a write it waits for. A touch of the whole map lowers the ceiling to the place itself;
 *  - THE CRASH LAW (r7774 (3)): the touch lands in the index, the lowered ceiling in the keep's record — two stores. A hub
 *    that dies between them restarts with the row raised and the old ceiling. `restartPlace` (PURE), at every start, lowers
 *    the ceiling to MAIN's place: every conversation MAIN read before the restart is read again in TAIL — the only exact way
 *    without a store's record of what each act touched. Its cost is said in the unit's line.
 * A move judged while a step is in flight is judged against that step's own pick (where the place will stand). A move inside
 * MAIN drops the pick's page; a scan that saw one while it ran scans again.
 *
 * SAID: the reader's own time order is the pass's. A record filed far out of its time order may never be answered by a by-time
 * read (the store's manual); it was handed by its own append when stored. A conversation whose `lastAt` is below the span's
 * lower end (`to`) is not read: `lastAt` is its newest message's time (a vendor's notice and an unsent draft do not move it,
 * and carry no file to keep).
 */

const PAGE = 200;            // the records a page (unit 2's keep pass page) — and the conversations a pick holds
const SCAN_SLICE = 2000;     // kept slots read between two yields of the loop
const SCAN_AGAIN = 8;        // scans of a pick a moving MAIN may ask, before the step says so and the place waits
const KEYS_TRIES = 8;        // waits for the account's kept keys (a big index builds them in slices)
const FAIL_PASS_BY = 3;      // the form's follow (主开发 r8539 (1)): tries of ONE conversation's page, failing in a row, before the pass passes it by
const HIGH = '￿';       // a key above every key / a tie above every vendor id (the span's `from` read INCLUSIVE)
const PLACE_V = 2;

const num = (x) => { const n = Number(x); return Number.isFinite(n) ? n : 0; };
/** the walk's order: (at, key) `a` is read BEFORE (at, key) `b` — a newer `lastAt` first, a tie by the greater key */
const before = (aAt, aKey, bAt, bKey) => aAt > bAt || (aAt === bAt && aKey > bKey);
const mainFirst = (a, b) => before(a.at, a.key, b.at, b.key);
const pairOk = (x) => !!x && typeof x === 'object' && typeof x.at === 'number' && Number.isFinite(x.at) && typeof x.key === 'string';
const pair = (x) => ({ at: x.at, key: x.key });

/** A new pass's place: MAIN, nothing read, the ceiling (start, above every key) — MAIN = the rows whose lastAt ≤ the start. */
function startPlace(start) { const s = num(start); return { v: PLACE_V, start: s, ceil: { at: s, key: HIGH }, phase: 'main', main: null, tail: null, msg: null }; }

/** A kept place, or null when it is not one this pager wrote (the caller starts the pass again: nothing is lost by a start). */
/** 主开发 r8656 (1): a byte cursor kept on the message boundary — { off, ino, dev, size }: the offset and the size whole numbers, the
 *  file's inode and device as TEXT of digits (r8767: a number past 2^53 kept whole, never every cursor dropped); anything else is
 *  dropped (the next page is read by time) */
const offOk = (o) => !!o && typeof o === 'object' && [o.off, o.size].every((v) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0) && o.off < o.size && [o.ino, o.dev].every((v) => typeof v === 'string' && /^\d{1,40}$/.test(v));
function placeRead(raw) {
  if (!raw || typeof raw !== 'object' || raw.v !== PLACE_V) return null;
  if (typeof raw.start !== 'number' || !Number.isFinite(raw.start) || !pairOk(raw.ceil)) return null;
  if (raw.phase !== 'main' && raw.phase !== 'tail') return null;
  if (!(raw.main === null || pairOk(raw.main)) || !(raw.tail === null || typeof raw.tail === 'string')) return null;
  const cur = raw.phase === 'main' ? raw.main : raw.tail;
  const m = raw.msg;
  let msg;
  if (m === null || m === 'end') msg = m;
  else if (m && typeof m === 'object' && typeof m.at === 'number' && Number.isFinite(m.at) && typeof m.id === 'string') msg = { at: m.at, id: m.id, ...(offOk(m.off) ? { off: { off: m.off.off, ino: m.off.ino, dev: m.off.dev, size: m.off.size } } : {}) };   // r8656 (1): the page's byte cursor rides along
  else return null;
  if (cur === null && msg !== null) return null;   // a cursor with no conversation
  return { v: PLACE_V, start: raw.start, ceil: pair(raw.ceil), phase: raw.phase, main: raw.main ? pair(raw.main) : null, tail: raw.tail, msg };
}

/**
 * PURE — the ceiling after a touch, judged against `ref` (where the place stands, or will stand when the step in flight
 * answers): a touched row's facts as they stand now (`{ key, at }`, `at` its `lastAt`), or null for a touch of the whole map
 * → the LOWER ceiling `{ at, key }`, or null (unchanged). Only in MAIN with a place: a row now inside MAIN and BEFORE the place
 * may be a row not yet read that rose — the ceiling goes TO it, so it and the rows before it are read in TAIL. A row at or
 * before the ceiling is TAIL's already; a row still after the place is read when the walk gets there; the row being read keeps
 * its cursor. A touch of the whole map: the ceiling goes to the place itself.
 */
function ceilingAfter(ref, row) {
  if (!ref || ref.phase !== 'main' || !ref.main) return null;
  const c = ref.ceil, m = ref.main;
  if (row === null) return before(c.at, c.key, m.at, m.key) ? pair(m) : null;
  if (!row || typeof row !== 'object') return null;
  const key = String(row.key), at = num(row.at);
  if (key === m.key) return null;
  if (!before(c.at, c.key, at, key)) return null;
  if (!before(at, key, m.at, m.key)) return null;
  return { at, key };
}
const lowerCeil = (place, c) => (place && c && place.phase === 'main' && before(place.ceil.at, place.ceil.key, c.at, c.key) ? { ...place, ceil: pair(c) } : place);
/** PURE — `ceilingAfter` applied to the place itself (the reducer's own move) */
function movedPlace(place, row) { return lowerCeil(place, ceilingAfter(place, row)); }
/** PURE — THE CRASH LAW (r7774 (3)) at every start of the hub: the ceiling lowered to MAIN's place — every conversation MAIN read
 *  before the restart is read again in TAIL; a row raised by a touch whose lowered ceiling never reached the record is among them */
function restartPlace(place) { return place && place.phase === 'main' && place.main ? lowerCeil(place, place.main) : place; }
/** PURE — the place a step's answer leaves, the ceiling a move lowered meanwhile kept: within one pass the ceiling only falls */
function nextPlace(held, answer) {
  if (!held || !answer || held.start !== answer.start || !held.ceil || !answer.ceil) return answer;
  return lowerCeil(answer, held.ceil);
}
const curOf = (p) => (p.phase === 'main' ? (p.main ? p.main.key : null) : p.tail);
const sameCursor = (a, b) => !!a && !!b && a.start === b.start && a.phase === b.phase && curOf(a) === curOf(b)
  && (a.phase !== 'main' || !a.main || a.main.at === b.main.at)
  && (a.msg === b.msg || (!!a.msg && !!b.msg && typeof a.msg === 'object' && typeof b.msg === 'object' && a.msg.at === b.msg.at && a.msg.id === b.msg.id));

/** THE PRODUCT's per-conversation reader (the form; 主开发 r7779 / r7830): the store's settled read, COLD (lane lg-rewind's door) — a
 *  pass over every conversation of an account leaves the poll's hot state as it found it. A log replaced under BOTH of its reads throws
 *  «changed» (ECHANGED): answered as a failure — the step says «not read», the place stands, and the conversation is asked again at the
 *  pass's next kick; never a page of a file that went. A settled answer still `stale` reads the same way. */
function coldPageOf(store) {
  return async (adapterId, convId, { before = null, beforeId = null, limit = PAGE, cursor = null, again = false } = {}) => {
    try {
      // r8656 (1): THE DEEP PAGE — the store's keep page reads from the page's byte cursor while its log is the very one it was taken from
      // (else by time from the end, as before); the answer carries the cursor of its own oldest line
      if (typeof store.readKeepPageSettled === 'function') {
        const k = await store.readKeepPageSettled(adapterId, convId, { before, beforeId, limit, cursor, again });   // again (B-9692): a conversation read right before answers nothing, and so ends
        return k && !k.stale && Array.isArray(k.records) ? { records: k.records, cursor: k.cursor || null, road: k.road } : { failed: true, error: 'ECHANGED' };
      }
      const r = await store.readTailSettled(adapterId, convId, { before, beforeId, limit, cold: true });
      return r && !r.stale && Array.isArray(r.records) ? { records: r.records } : { failed: true, error: 'ECHANGED' };
    } catch (e) { return { failed: true, error: (e && (e.code || e.message)) || String(e) }; }
  };
}

/** The release's reader in the per-conversation contract — the LEGS' stand-in (see the head): readPageAsync BY TIME. */
function storePageOf(store) {
  return async (adapterId, convId, { before: b = null, beforeId = null, limit = PAGE } = {}) => {
    const r = await store.readPageAsync(adapterId, convId, { before: b === null ? Infinity : b, beforeId, limit });
    return { records: r && Array.isArray(r.records) ? r.records : [] };
  };
}

const nextTurn = () => new Promise((r) => setImmediate(r));

/**
 * `createHistoryPager({ index, pageOf, page, scanSlice, turn })` → { step, moved, touched, forget, held, stats }
 *   index  — the store's index (`keysKept`, `keysReady`, `rows`)
 *   step(adapterId, span, place) → { records, convId, place, done, failed? } — ONE conversation's ONE page. `span` = { from, to }
 *            (from: the newest time read, INCLUSIVE, null = the newest; to: the oldest, inclusive, absent = the start; again: the pass that comes back once, B-9692). The
 *            records are the page's records inside the span. `failed`: the place stands, nothing is skipped; ask again later.
 *            `unread` (主开发 r8539 (1)): that conversation's page failed FAIL_PASS_BY times in a row — it is PASSED BY (its place
 *            moved to its end, nothing of it handed): the pass goes on, and the caller says it (the card counts it).
 *            The caller keeps `nextPlace(held, answer.place)`, and runs one step at a time an account.
 *   moved(adapterId, place, key) → place — the touch hook's call for EVERY touched row of the account (key null = the whole
 *            map): constant work, judged against where the place will stand when a step in flight answers.
 *   touched(key) — the pick's half of `moved`: drops a pick a move may have made stale
 *   forget(adapterId) — the account's memory dropped (its pass ended or the account left)
 *   held() — the conversations the picks hold, all accounts (the memory law's witness)
 */
function createHistoryPager({ index, pageOf, page = PAGE, scanSlice = SCAN_SLICE, turn = nextTurn } = {}) {
  if (!index || typeof index.keysKept !== 'function' || typeof index.rows !== 'function') throw new TypeError('the pager reads the store index (keysKept, rows)');
  if (typeof pageOf !== 'function') throw new TypeError('the pager is composed from a per-conversation page reader');
  // adapterId → { ceil: MAIN's ceiling while MAIN is read (null: TAIL, or no step yet), pick: the pick's page { phase, ceil,
  // to, from, rows } or null, moves: a count raised by every touch that can move a row inside MAIN, ref: where the place
  // stands or will stand when the step in flight answers, busy } — memory only; nothing in it is needed to resume
  const accts = new Map();
  let wholeMoves = 0;
  const stats = { scans: 0, slots: 0, yields: 0, pages: 0, rescans: 0 };
  const acctOf = (id) => { let a = accts.get(id); if (!a) accts.set(id, (a = { ceil: null, pick: null, moves: 0, ref: null, busy: false, fails: null })); return a; };
  const moveCount = (a) => wholeMoves + a.moves;

  function touched(key) {
    if (key === null || key === undefined) { wholeMoves++; for (const a of accts.values()) a.pick = null; return; }
    const en = index.rows()[key];
    if (!en || en.adapterId == null) return;
    const a = accts.get(String(en.adapterId));
    if (!a || a.ceil === null || !before(a.ceil.at, a.ceil.key, num(en.lastAt), String(key))) return;   // no MAIN read here, or TAIL's row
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
    const c = ceilingAfter(ref, row);
    if (!c) return place;
    if (a && a.ref) a.ref = lowerCeil(a.ref, c);
    if (a && a.ceil && before(a.ceil.at, a.ceil.key, c.at, c.key)) a.ceil = pair(c);
    return lowerCeil(place, c);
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
  /** the `page` first rows of the phase's order after the place that `keep(at, key)` keeps — one scan of the account's kept
   *  slots; nothing is made for a slot the scan passes by (a slot kept costs one small object while it is in the page) */
  async function scan(adapterId, kk, keep, main) {
    const out = [];
    let seen = 0;
    const visit = (key, slot) => {
      const at = num(slot && slot.at);
      if (!keep(at, key)) return;
      if (out.length >= page) { const o = out[out.length - 1]; if (main ? !before(at, key, o.at, o.key) : !(key < o.key)) return; }
      let lo = 0, hi = out.length;
      while (lo < hi) { const mid = (lo + hi) >> 1, o = out[mid]; if (main ? before(o.at, o.key, at, key) : o.key < key) lo = mid + 1; else hi = mid; }
      out.splice(lo, 0, { at, key });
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
   *  { failed }. The ceiling is the account's own (`a.ref.ceil`): a move judged during the pick lowers it at once. */
  async function pick(adapterId, a, span, p0) {
    const to = span.to === undefined || span.to === null ? null : num(span.to);
    let p = p0;
    for (let tries = 0; ;) {
      const main = p.phase === 'main', c = a.ref.ceil;
      const cur = main ? p.main : (p.tail === null ? null : { key: p.tail });
      let pk = a.pick, j = -1;
      if (pk && !(pk.phase === p.phase && pk.ceil.at === c.at && pk.ceil.key === c.key && pk.to === to)) pk = null;
      if (pk && cur === null && pk.from !== null) pk = null;
      if (pk && cur !== null) { j = pk.rows.findIndex((r) => r.key === cur.key && (!main || r.at === cur.at)); if (j < 0) pk = null; }
      if (pk && j + 1 >= pk.rows.length && pk.rows.length >= page) pk = null;   // the page read to its end: the next page is scanned
      if (!pk) {
        const kk = await keysOf(adapterId);
        if (!kk) return { failed: 'the account\'s conversations are not kept by account on this index yet — the place waits' };
        const seenMoves = moveCount(a);
        const keep = main
          ? (at, key) => before(c.at, c.key, at, key) && (to === null || at >= to) && (cur === null || before(cur.at, cur.key, at, key))
          : (at, key) => !before(c.at, c.key, at, key) && (to === null || at >= to) && (cur === null || key > cur.key);
        const rows = await scan(adapterId, kk, keep, main);
        const c2 = a.ref.ceil;
        if (main && (moveCount(a) !== seenMoves || c2.at !== c.at || c2.key !== c.key)) {   // a row moved inside MAIN while the scan ran
          stats.rescans++;
          if (++tries >= SCAN_AGAIN) return { failed: 'the account\'s conversations kept moving while the next one was picked — the place waits' };
          continue;
        }
        pk = a.pick = { phase: p.phase, ceil: pair(c), to, from: cur, rows };
        j = -1;
      }
      // the next row of the pick; in MAIN a row that has risen to or before the ceiling since the scan is passed by (TAIL reads it)
      let next = null;
      for (let i = j + 1; i < pk.rows.length; i++) {
        const r = pk.rows[i];
        if (main) { const en = index.rows()[r.key]; if (en && !before(c.at, c.key, num(en.lastAt), r.key)) { p = { ...p, main: { at: r.at, key: r.key }, msg: 'end' }; continue; } }
        next = r; break;
      }
      if (next) return { place: main ? { ...p, ceil: pair(c), main: { at: next.at, key: next.key }, msg: null } : { ...p, ceil: pair(c), tail: next.key, msg: null } };
      if (pk.rows.length >= page) continue;   // the pick's page passed by whole: the next is scanned from the place it reached
      if (main) { p = { ...p, ceil: pair(a.ref.ceil), phase: 'tail', tail: null, msg: null }; a.ceil = null; a.ref = p; continue; }
      return { place: null, last: { ...p, ceil: pair(a.ref.ceil) } };
    }
  }

  async function step(adapterId, span = {}, raw = null) {
    const id = String(adapterId);
    const held = placeRead(raw);
    if (!held) throw new TypeError('not a place of this pager — start the pass again (startPlace)');
    const a = acctOf(id);
    if (a.busy) throw new Error('one step at a time an account: the caller runs one pass loop');
    // a move judged after the last answer, before the caller kept it, lowered the ceiling of the place that answer named
    const p0 = a.ref && sameCursor(a.ref, held) ? lowerCeil(held, a.ref.ceil) : held;
    a.busy = true; a.ref = p0; a.ceil = p0.phase === 'main' ? pair(p0.ceil) : null;
    try {
      const sp = span && typeof span === 'object' ? span : {};
      let p = p0;
      if (curOf(p) === null || p.msg === 'end') {
        const r = await pick(id, a, sp, p);
        if (r.failed) return { records: [], convId: null, place: lowerCeil(p0, a.ref.ceil), done: false, failed: r.failed };
        if (!r.place) { a.pick = null; a.ref = r.last; return { records: [], convId: null, place: a.ref, done: true }; }
        p = a.ref = lowerCeil(r.place, a.ref.ceil);
      }
      const key = curOf(p), en = index.rows()[key];
      if (!en || String(en.adapterId) !== id) { a.ref = lowerCeil({ ...p, msg: 'end' }, a.ref.ceil); return { records: [], convId: null, place: a.ref, done: false }; }   // the conversation left
      const convId = String(en.id);
      const from = sp.from === undefined || sp.from === null ? null : num(sp.from);
      const to = sp.to === undefined || sp.to === null ? null : num(sp.to);
      const bAt = p.msg ? p.msg.at : from, beforeId = p.msg ? p.msg.id : (from === null ? null : HIGH);
      let pg;
      try { pg = await pageOf(id, convId, { before: bAt, beforeId, limit: page, cursor: p.msg && p.msg.off ? p.msg.off : null, again: sp.again === true }); } catch (e) { pg = { failed: true, error: (e && (e.code || e.message)) || String(e) }; }
      if (!pg || pg.failed || !Array.isArray(pg.records)) {
        // the form's follow (主开发 r8539 (1)): ONE unreadable log never stops the account's pass for ever — a conversation whose page
        // fails FAIL_PASS_BY times in a row is PASSED BY (its place to its end, nothing of it handed) and said `unread`; a failure
        // before that keeps the place, as ever (a log that answers at a later kick is read whole)
        const n = (a.fails && a.fails.key === key ? a.fails.n : 0) + 1;
        a.fails = { key, n };
        const why = `a page of ${convId} could not be read (${(pg && pg.error) || 'no answer'})`;
        if (n < FAIL_PASS_BY) return { records: [], convId, place: a.ref, done: false, failed: `${why} — the place stands` };
        a.fails = null;
        a.ref = lowerCeil({ ...p, msg: 'end' }, a.ref.ceil);
        return { records: [], convId, place: a.ref, done: false, unread: `${why} ${n} times in a row — passed by` };
      }
      if (a.fails && a.fails.key === key) a.fails = null;
      stats.pages++;
      const recs = pg.records, oldest = recs[0];
      const handed = to === null ? recs : recs.filter((r) => num(r && r.at) >= to);
      let msg = recs.length < page || !oldest || (to !== null && num(oldest.at) < to) ? 'end' : { at: num(oldest.at), id: String(oldest.vendorId == null ? '' : oldest.vendorId), ...(offOk(pg.cursor) ? { off: { off: pg.cursor.off, ino: pg.cursor.ino, dev: pg.cursor.dev, size: pg.cursor.size } } : {}) };   // r8656 (1): the cursor of that oldest line
      if (msg !== 'end' && p.msg && msg.at === p.msg.at && msg.id === p.msg.id) msg = 'end';   // a reader that did not move: never asked again
      a.ref = lowerCeil({ ...p, msg }, a.ref.ceil);
      return { records: handed, convId, place: a.ref, done: false };
    } finally { a.busy = false; }
  }

  function forget(adapterId) { accts.delete(String(adapterId)); }
  function held() { let n = 0; for (const a of accts.values()) n += a.pick ? a.pick.rows.length : 0; return n; }
  return { step, moved, touched, forget, held, stats: () => ({ ...stats }) };
}

module.exports = { createHistoryPager, startPlace, placeRead, movedPlace, restartPlace, nextPlace, ceilingAfter, storePageOf, coldPageOf };
