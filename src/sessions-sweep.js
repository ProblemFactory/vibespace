'use strict';
/**
 * THE SESSIONS SWEEP OFF THE LOOP (B-891e's named cause — B-360d ranks 12c + 9, lane bl-loop-a, 2026-11-18).
 * Measured on a scratch hub with 12 543 transcripts: every /api/sessions that missed its 4.5 s cache held the main loop
 * 1 348–1 385 ms, cold or warm — Step 2 of discoverClaudeSessions makes two witnessed statSyncs per transcript and builds
 * every row on the loop; every page polls at 5 s. THE LAW (主开发 2026-11-18): no pass over every row on the main loop.
 * So the claude walk (src/session-store.js discoverClaudeSessions, verbatim), the merge of every harness's entries, the
 * kept metas, the sort and the answer's bytes run HERE, in the «sessions-sweep» worker (src/sessions-sweep-worker.js on
 * a pool of its own); the loop hands in what only it knows — the live sessions' claude id + child pid, the webui and
 * sign-in pids, the other harnesses' entries (they discover on the loop, as before), the kept metas, the witness's
 * storage roots, the mount door's blocked roots and the folders' real paths known so far — and swaps in the bytes. The same code builds the same rows in the
 * same order. Run on the main thread (the pool down: SafeFs's inline fallback) it is the old road, and the main
 * thread's own facts stand (setFacts only in a worker).
 *   sweepInThread(payload) → { buf, etag, count, held, heldDisc, titles, unread, onLoop, ms } — onLoop: it ran on the main thread; ms: its own cost
 *   lookupInThread({ sessionKey }) / rowsInThread({ fields }) — the last sweep's rows, from where they were built
 */
const { isMainThread } = require('worker_threads');
const A = require('./sessions-assemble.js');

// the last sweep's rows, kept where they were built: one row by its key (a For-you reply's reopen) or the compact list
// (the search backfill) is answered from here — a reader on the loop never gets every row unless it asked for them
let last = null;   // { rows, byKey: Map, at, ms }
// UNIT A (主开发 r12441 / r12443, lane nl-mounts): THE KEPT FACTS — beside the answer's bytes, the FEW facts of every row that the hub's two
// readers of a stopped conversation read (the job's stopped road, may-use's stored row): [key, folder, machine, harness, harness id, id],
// never a whole row. They stay in this hub's memory (src/routes/sessions.js keeps them): never sent to a page or another machine
const keptFactsOf = (rows) => rows.map((r) => [String(r.sessionKey || ''), r.cwd ? String(r.cwd) : null, (r.hostId || r.host) ? String(r.hostId || r.host) : null, r.backend ? String(r.backend) : null, r.backendSessionId ? String(r.backendSessionId) : null, r.sessionId ? String(r.sessionId) : null]);

async function sweepInThread({ active = [], webuiPids = [], devSnap = null, order = [], offLoop = null, others = {}, signInPids = [], kept = [], waiting = null, facts = null, bound = [], maxBytes = 0, factsEtag = null } = {}) {
  const t0 = Date.now();
  if (facts && !isMainThread) { A.setFacts(facts); require('./session-store').setTmuxPanes(facts.tmux); }   // B-323e: the main thread's pane map (it never starts tmux here)
  const liveIds = new Map(active);   // the live sessions' two facts the walk reads (claudeSessionId, _childPid)
  const perHarness = [];
  for (const id of order) {
    if (id === offLoop) perHarness.push({ id, entries: await require('./session-store').discoverClaudeSessions({ activeSessions: liveIds, webuiPids: new Set(webuiPids), devSnap }) });   // `offLoop`: the harness whose descriptor says discoverInSweep (claude's)
    else perHarness.push({ id, entries: others[id] || [] });
  }
  const discovered = new Map();   // B-a5a4 follow-up met: the stopped rows AS DISCOVERED (before the kept merge), keyed
  const sessions = A.assembleSweep({ perHarness, signInPids, kept, discovered, waiting });
  const { buf, etag, count } = A.answerBytes(sessions);
  // the stated bound on what crosses back (the chain's -cure (a)): an answer past it is refused, said — the last list stands
  if (maxBytes > 0 && buf.length > maxBytes) throw Object.assign(new Error(`the session list is ${buf.length} bytes (the bound is ${maxBytes})`), { code: 'sweep-answer-too-big' });
  const ms = Date.now() - t0;
  last = { rows: sessions, byKey: new Map(sessions.map((r) => [r.sessionKey, r])), at: Date.now(), ms };
  const held = A.heldRowsOf(sessions, bound);
  // the held keys' rows as discovered: the resume seam merges the kept copies as they stand NOW into them (B-a5a4 follow-up r2/r3)
  const heldDisc = held.flatMap((h) => discovered.get(`${h.backend || 'claude'}:${h.backendSessionId || h.sessionId}`) || []);
  // UNIT A (主开发 r12446, measured on quiet machine 1: 3.5–3.7 ms of the loop at 10 000 rows a reply, worst 12.7): the facts cross ONLY when
  // this answer differs from the one whose facts the route holds (its etag, handed in: `factsEtag`) — the bytes and the facts come from the
  // same rows, so an unchanged etag is unchanged facts; the route is the truth (a reply it never got leaves its etag behind: sent again)
  const keptFacts = factsEtag && etag === factsEtag ? null : keptFactsOf(sessions);
  const titles = sessions.filter((r) => (r.cliTitle || r.name) && r.status === 'live').map((r) => [r.backend || 'claude', String(r.backendSessionId || r.sessionId || ''), r.cliTitle || null, r.name || '', r.ownTitle || null]);   // what the programs call those that run here, and what each begins with (session-brain noteTitle, name-ask firstSaid)
  return { buf, etag, count, held, heldDisc, titles, facts: keptFacts, unread: A.takeUnread(), onLoop: isMainThread, ms };   // `unread`: the folders whose real path no row could say (主开发 r18901)
}
/** One row of the last sweep by its sessionKey → the row | null; `{ none: true }` when this thread holds no sweep yet. */
function lookupInThread({ sessionKey } = {}) {
  if (!last) return { none: true };
  return { row: last.byKey.get(String(sessionKey || '')) || null };
}
/** The last sweep's rows, each cut to `fields` → { rows } | `{ none: true }`. */
function rowsInThread({ fields = [] } = {}) {
  if (!last) return { none: true };
  const f = Array.isArray(fields) && fields.length ? fields : null;
  return { rows: f ? last.rows.map((r) => { const o = {}; for (const k of f) if (r[k] !== undefined) o[k] = r[k]; return o; }) : last.rows };
}

module.exports = { sweepInThread, lookupInThread, rowsInThread, keptFactsOf };
