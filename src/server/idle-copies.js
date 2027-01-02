'use strict';
/**
 * idle-copies.js — ORCH (row B-333c): A RECORD OF EACH CONVERSATION, MADE WHILE NOTHING ELSE IS ASKED OF THIS MACHINE ⇒ kb-file-structure «THE RECORD OF A CONVERSATION».
 *
 * A conversation has a record (src/server/conversation-record.js) once somebody opened it or a turn of it ended here. All others had none: what its program cleared away by then was gone, and the first opening of an old one waited. They are made here, behind the walk of the full search (src/server/search-index.js
 * backfill), which has the list and goes over it every half hour. THREE RANKS, one after the other:
 *   1 `soon`, in front of the walk: those whose program clears them away within SOON_MS. What it has cleared nobody can bring back.
 *   2 those that only a record can be searched by: the walk itself asks for them (src/server/search-kept.js).
 *   3 `recent`, behind the walk: all others with a file of their own, the one used last first. Their file stands, and the search reads that: a record alone opens them sooner.
 * WHAT IT MAY TAKE: its part of the records' room, and nothing goes to make room for it (src/record-store.js SHARE, IDLE_FREE); MOST conversations and PASS_MS a walk, FIRST_MS in front of it, for the search waits for that. It ends at once where the machine has other work (`busy`), the hub's loop lags, the person wants no copies kept, or a drive gives no answer.
 * One making at a time, in the thread of the records, and behind whoever waits for one.
 */
const os = require('os');

const DAY = 86400000, SOON_MS = 7 * DAY, MOST = 200, PASS_MS = 5 * 60000, FIRST_MS = 60000, BUSY = 0.7, LAG_MS = 50, LARGE = 3, NOT_NOW = new Set(['full', 'off', 'stopped', 'place', 'held', 'late', 'gone', 'no-room']);

/** PURE: the conversations of the list that are to have one → { soon, recent }: [{ sid, backend, cwd, name }], each in its order. `clearsAfter(backend)`: after how many days of rest its program takes a conversation away, null: never · `runs(c)`: does a window run it (its turns make it) */
function ranksOf(list, { now, clearsAfter = () => null, runs = () => false, isFile = () => true }) {
  const its = list.filter((c) => c && !c.host && c.sid && isFile(c.backend) && !runs(c)).map((c) => ({ ...c, at: Number(c.at) || 0 })), due = (c) => { const d = c.at ? clearsAfter(c.backend) : null; return d > 0 ? c.at + d * DAY : Infinity; };
  return { soon: its.filter((c) => due(c) - now < SOON_MS).sort((a, b) => due(a) - due(b)), recent: its.slice().sort((a, b) => b.at - a.at) };
}

/** `records()`: the owner of the records, or null · `asked(c)`: what is to be asked of it (`ofEnded`) · `over()`: the hub ends · `busy()`, `lag()`: as above */
function create({ records, asked, isFile, clearsAfter, runs, over = () => false, busy = () => os.loadavg()[0] / Math.max(1, os.cpus().length) > BUSY, lag = () => new Promise((r) => { const t = performance.now(); setImmediate(() => r(performance.now() - t)); }), now = Date.now, most = MOST, passMs = PASS_MS, firstMs = FIRST_MS }) {
  const counts = { made: 0, asked: 0, ended: null }, failed = new Map(); let going = false;   // failed: one that could not be made, by how it stood then: not at each walk again
  async function some(its, ms) {
    const R = records(); if (!R || !its.length) return 0; const room = await R.room(); if (!room) return 0; if (room.full) { counts.ended = 'full'; return 0; } const t0 = now(); let n = 0, tried = 0, large = 0;
    for (const c of its) {
      const w = asked(c), k = `${c.backend} ${c.sid}`; if (!w || room.has(w) || failed.get(k) === c.at) continue;
      if (over() || busy() || (await lag()) > LAG_MS) { counts.ended = 'busy'; return n; } if (++tried > most || now() - t0 > ms) { counts.ended = 'enough'; return n; }
      counts.asked++; const r = await R.idle(w); if (r.made && !r.no) { n++; large = 0; counts.made++; continue; } if (r.large && ++large < LARGE) continue;   // (too large for what is left of the room: a smaller one may still find place)
      if (NOT_NOW.has(r.no)) { counts.ended = r.no; return n; }
      failed.set(k, c.at); if (failed.size > 5000) failed.delete(failed.keys().next().value);
    }
    counts.ended = 'done'; return n;
  }
  const ranks = (list) => ranksOf(list, { now: now(), clearsAfter, runs, isFile });
  return {
    /** rank 1: awaited by the walk */
    soon: (list) => some(ranks(list).soon, firstMs).catch(() => 0),
    /** rank 3: behind it, and no second time while one goes on */
    async recent(list) { if (going) return 0; going = true; try { return await some(ranks(list).recent, passMs); } catch { return 0; } finally { going = false; } },
    stats: () => ({ ...counts }),
  };
}
module.exports = { create, ranksOf, SOON_MS, MOST };
