'use strict';
// THE POOL MARK's ONE HOME (B-4373 unit B, 主开发 r6902 — the memo's unit 3, its home ruled over the memo's): «this conversation is in
// pool X» for a conversation of a MEMBER-BOUND pool (a pool with no link and no current member: its conversation is bound to a REAL
// account, its pick, and the pool rides as this mark). ONE store of the hub, keyed by the harness and the conversation's OWN id:
//   data/pool-marks.json = { v: 1, marks: { '<harness>:<conversation id>': { pool: '<pool id>', at: <ms>, by: 'start' | 'person' } } }
// Its four laws (r6902):
//   (1) a row of the data-store census and of the store-write census from its first commit;
//   (2) NOTHING removes an entry by a timer or at a start: an entry leaves only with its pool's own removal (dropPool) or by the
//       mark's own person-only route (setMark(…, null, { by: 'person' }));
//   (3) an entry names the pool by the product's own id (pool-<hex>), never a display name;
//   (4) a store that cannot be read HOLDS (src/store-hold.js): markOf throws the hold's refusal by name (code store_unread), and the
//       resume seam refuses the conversation by name — never a default.
// The live session row (`_poolMark`) and its meta (`poolMark`) only MIRROR an entry; the resume seam and the start read it by the
// conversation's id. The write is the store writer's (off the loop, a temp and a rename: owe 'pool-marks.write').
const path = require('path');
const SH = require('../store-hold.js');

const KEY_RE = /^[a-z][a-z0-9-]{0,39}:[\w.-]{1,120}$/;
const POOL_RE = /^pool-[0-9a-f]{6,32}$/;
const valid = (v) => !!v && typeof v === 'object' && v.v === 1 && !!v.marks && typeof v.marks === 'object' && !Array.isArray(v.marks);
const empty = () => ({ v: 1, marks: {} });

function create({ dataDir, writer, log = console } = {}) {   // writer: omitted ⇒ the hub's store writer (off the loop); null ⇒ at the call (a suite)
  if (!dataDir) throw new Error('pool-marks: dataDir is required');
  const file = path.join(dataDir, 'pool-marks.json');
  let cache = null, startRead = false;
  const hold = SH.create({
    file, valid, log,
    writer: writer === undefined ? (() => require('../store-writer.js').storeWriter()) : writer,
    onLift: (v) => { cache = valid(v) ? v : empty(); try { log.log('[pool-marks] the pool marks are read again (their hold lifted)'); } catch { } },
    onSaid: (h) => { try { log.warn(`[pool-marks] ${h.file} still cannot be read (${h.kind}${h.code ? `, ${h.code}` : ''}) — the pool marks are HELD: a conversation of a pool is not resumed until they read, nothing is written over them`); } catch { } },
  });
  const keyOf = (harness, conv) => { const k = `${String(harness || '')}:${String(conv || '')}`; return KEY_RE.test(k) ? k : null; };
  /** the store as it stands (the ONE start read at the first use); HELD ⇒ the hold's refusal by name (store_unread) */
  function doc() {
    if (cache) return cache;
    if (!startRead) { hold.readAtStart(); startRead = true; }
    const v = hold.answer();
    hold.takeText();
    cache = v === undefined ? empty() : v;   // NOT THERE: no mark yet (the file is born by the first mark)
    return cache;
  }
  function write(next) {
    hold.owe(next, { name: 'pool-marks.write', bytes: (v) => JSON.stringify(v) });   // R1: a held store refuses by name; else the store writer's
    cache = next;
  }
  return {
    file,
    held: () => hold.held(),
    stop: () => { try { hold.stop(); } catch { } },   // the hold's re-read ladder ended (a suite, the hub's own stop)
    /** the conversation's mark → { pool, at, by } | null (none); throws the hold's refusal by name while held (law 4) */
    markOf(harness, conv) {
      const k = keyOf(harness, conv);
      if (!k) return null;
      const e = doc().marks[k];
      return e && POOL_RE.test(String(e.pool)) ? { pool: String(e.pool), at: Number(e.at) || null, by: e.by === 'person' ? 'person' : 'start' } : null;
    },
    /** a NEW conversation of a member-bound pool, its id first known (by 'start' — never over an entry that stands), or the mark's
     *  own person-only route (by 'person': a pool id, or null = «stay on this account»). → true written | false nothing to write */
    setMark(harness, conv, poolId, { by = 'start', now = null } = {}) {
      const at = Number.isFinite(now) ? now : Date.now();
      const k = keyOf(harness, conv);
      if (!k) return false;
      if (poolId != null && !POOL_RE.test(String(poolId))) throw Object.assign(new Error('not a pool id: ' + String(poolId).slice(0, 60)), { code: 'not_a_pool' });
      const d = doc();
      const was = d.marks[k] || null;
      if (by !== 'person' && was) return false;   // law 2: a start never writes over a standing entry
      if (poolId == null && !was) return false;
      if (poolId != null && was && was.pool === String(poolId)) return false;
      const marks = { ...d.marks };
      if (poolId == null) delete marks[k]; else marks[k] = { pool: String(poolId), at, by: by === 'person' ? 'person' : 'start' };
      write({ v: 1, marks });
      return true;
    },
    /** the pool's OWN removal (law 2's other road): every entry that names it leaves → how many */
    dropPool(poolId) {
      if (!POOL_RE.test(String(poolId))) return 0;
      const d = doc();
      const marks = {}; let n = 0;
      for (const [k, e] of Object.entries(d.marks)) { if (e && e.pool === String(poolId)) n++; else marks[k] = e; }
      if (n) write({ v: 1, marks });
      return n;
    },
  };
}

// THE HUB's ONE STORE (configured once by the hub's wiring, src/server/account-usage-routes.js): every reader and writer of the hub asks
// shared(); null before the wiring (a suite's partial world) — a caller then writes no mark and reads none, and says so where it matters
let _shared = null;
function configure(opts) { _shared = create(opts); return _shared; }
function shared() { return _shared; }
module.exports = { create, configure, shared, KEY_RE, POOL_RE };
