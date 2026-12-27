'use strict';
/**
 * THE NEWEST RECORDS OF EACH GROUP'S LOG, KEPT IN MEMORY (row B-574d, 主开发 r17942). PURE of files: `read` is the
 * store's reader off the loop, given by the groups engine (src/server/groups-engine.js), the one user.
 *
 * WHY. The strip above the composer, the unread counts, a wake and a turn's report all ask a group's newest 2,000
 * records. Each ask opened the log and read its last 2 MB on the hub's own thread: one post into a group with thirty
 * running members read it sixty times in one step, about a second each where the data folder answers slowly.
 *
 * WHAT MEMORY MAY ANSWER. A group's log is only ever added to, by two writers, both in the engine. Each TELLS its line
 * here in the very step that moves the group's newest time (`tell`), so no reader meets a time whose line is not here.
 * A write that was refused may have left anything in the file: the group is let go (`forget`) and read again.
 * A read that was under way while a line landed takes that line in (`told`); one that was under way while a write was
 * refused is not taken at all. A READ THAT FAILED is remembered for a few seconds (`failed`): who cannot wait is refused
 * with its name, and does not open the same file on the hub's own thread right behind it.
 *
 * WHAT IT HOLDS. The records as the store serves them, in the store's order (time, then id), nothing folded and no id
 * followed: the engine does both at each ask. `whole` = the log holds nothing older. Bounded by `bytes` over all groups
 * (an estimate, weightOf): the least recently asked goes first, a group with a running member after those without one,
 * and never one that somebody is waiting for right now (`hold`).
 */
const TAILS_BYTES = 48 * 1024 * 1024;
const LANES = 4;          // reads nobody waits for, at a time: a hub's start asks many groups at once
const LATE_MS = 1500;     // a read under way longer than this is `late`: it holds no lane, and nobody reads the same log beside it
const SLACK = 256;        // so many records past what is needed before the oldest are dropped
const FAILED_MS = 5000;   // so long a failed read stands for whoever cannot wait for another one

/** the store's own order (channel-store cmpRecord): two records are the same one exactly where this says 0 */
const order = (a, b) => (Number(a.at) || 0) - (Number(b.at) || 0) || (String(a.vendorId || '') < String(b.vendorId || '') ? -1 : String(a.vendorId || '') > String(b.vendorId || '') ? 1 : 0);
/** what one record weighs, about: its words (an invite's context among them) twice, and its fields */
const weightOf = (r) => 600 + 2 * (String((r && r.text) || '').length + String((r && r.raw && r.raw.context) || '').length);
/** `r` into `recs` at its place → was it new */
function put(recs, r) {
  let i = recs.length;
  while (i > 0 && order(recs[i - 1], r) > 0) i--;
  if (i > 0 && order(recs[i - 1], r) === 0) return false;
  recs.splice(i, 0, r);
  return true;
}

/**
 * @param read    async (gid) → {records, whole}: the newest `needOf(gid)` records, off the loop; throws where the log cannot be read
 * @param needOf  (gid) → how many records an answer needs, where the log holds more
 * @param running () → Set of the groups with a running member (asked only past the bound)
 */
function create({ read, needOf, running = () => new Set(), bytes = TAILS_BYTES, lanes = LANES, lateMs = LATE_MS, clock = () => performance.now() }) {
  const kept = new Map();    // gid → {recs, whole, weight, version}; the first key is the least recently asked
  const loads = new Map();   // gid → {told, again, startedAt, p, begin}: the reads under way or in line
  const line = [];           // the loads that wait for a lane
  const held = new Map();    // gid → how many are waiting for it
  const failures = new Map();   // gid → {e, at}: why its last read failed
  let total = 0, busy = 0, version = 0;

  const remove = (gid) => { const e = kept.get(gid); if (e) { kept.delete(gid); total -= e.weight; } };
  /** past the bound: the least recently asked goes first; the one just landed, or asked last, stays */
  function fit(spare = null) {
    if (total <= bytes) return;
    const on = running(), stays = spare ?? [...kept.keys()].pop();
    for (const last of [false, true]) for (const gid of [...kept.keys()]) {
      if (total <= bytes) return;
      if (gid !== stays && !held.has(gid) && on.has(gid) === last) remove(gid);
    }
  }
  /** keep these records of `gid`, as read (in the store's order, the caller's own list) */
  function land(gid, recs, whole) {
    remove(gid); failures.delete(gid);
    const weight = recs.reduce((n, r) => n + weightOf(r), 0);
    kept.set(gid, { recs, whole: !!whole, weight, version: ++version });
    total += weight;
    fit(gid);
  }
  /** → {recs, whole, version} where memory answers for `n` records, else null. Never changed by who asks */
  function get(gid, n = needOf(gid)) {
    const e = kept.get(gid);
    if (!e || !(e.whole || e.recs.length >= n)) return null;
    kept.delete(gid); kept.set(gid, e);
    return e;
  }
  /** A LINE LANDED: in the step that moves the group's newest time. Kept as a reader of the file would get it */
  function tell(gid, rec) {
    const e = kept.get(gid), l = loads.get(gid);
    if (!e && !l) return;
    const r = JSON.parse(JSON.stringify(rec));
    if (l) l.told.push(r);
    if (!e || !put(e.recs, r)) return;
    let w = weightOf(r);
    const over = e.recs.length - needOf(gid);
    if (over > SLACK) { for (const x of e.recs.splice(0, over)) w -= weightOf(x); e.whole = false; }
    e.weight += w; total += w; e.version = ++version;
    fit(gid);
  }
  /** A WRITE WAS REFUSED: what the file holds is not known, and a read under way may have met it half done */
  function forget(gid) { remove(gid); const l = loads.get(gid); if (l) l.again = true; }

  async function run(gid, l) {
    try {
      for (;;) {
        l.again = false; l.told = [];
        const r = await read(gid);
        if (l.again) continue;
        for (const x of l.told) put(r.records, x);
        land(gid, r.records, r.whole);
        return;
      }
    } catch (e) { failures.set(gid, { e, at: clock() }); throw e; } finally { loads.delete(gid); }
  }
  const next = () => { while (busy < lanes && line.length) line[0].begin(true); };
  /** READ IT OFF THE LOOP: one read a group at a time, joined by whoever else asks. → a promise that settles when it is kept, or rejects with why it
   *  could not be read. `urgent`: somebody waits for the answer: begun at once, past the line */
  function load(gid, { urgent = false } = {}) {
    let l = loads.get(gid);
    if (!l) {
      l = { told: [], again: false, startedAt: null, p: null, begin: null };
      l.p = new Promise((resolve, reject) => {
        l.begin = (inLane) => {
          line.splice(line.indexOf(l), 1);
          l.startedAt = clock();
          let free = () => {};
          if (inLane) {
            busy++;
            const t = setTimeout(() => free(), lateMs); if (t.unref) t.unref();
            free = () => { free = () => {}; clearTimeout(t); busy--; next(); };
          }
          run(gid, l).then(resolve, reject).finally(() => free());
        };
      });
      l.p.catch(() => {});   // whoever asked hears it; a read nobody waits for any more is no unheard one
      loads.set(gid, l); line.push(l);
    }
    if (l.startedAt === null) { if (urgent) l.begin(false); else next(); }
    return l.p;
  }
  /** how long its read has been under way, in ms (none is: 0) */
  const age = (gid) => { const l = loads.get(gid); return l && l.startedAt !== null ? clock() - l.startedAt : 0; };
  /** its read is under way and did not come back in time: a second one beside it, on the loop, would hold the hub as long */
  const late = (gid) => loads.has(gid) && age(gid) >= lateMs;
  /** is a read of it under way, or in line? */
  const reading = (gid) => loads.has(gid);
  /** why its last read failed, a moment ago → the error | null. `since` (an instant of `now`): one that failed before it counts as none */
  const failed = (gid, since = -Infinity) => { const f = failures.get(gid); if (f && clock() - f.at < FAILED_MS) return f.at > since ? f.e : null; failures.delete(gid); return null; };
  /** nobody of `gids` is let go until the answered function is called */
  function hold(gids) {
    for (const gid of gids) held.set(gid, (held.get(gid) || 0) + 1);
    let done = false;
    return () => { if (done) return; done = true; for (const gid of gids) { const n = held.get(gid) - 1; if (n) held.set(gid, n); else held.delete(gid); } fit(); };
  }
  return { get, land, tell, forget, load, age, late, reading, failed, hold, now: clock, stats: () => ({ groups: kept.size, bytes: total, reading: loads.size }) };
}

module.exports = { create, TAILS_BYTES, LATE_MS, weightOf };
