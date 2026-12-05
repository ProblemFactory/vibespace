'use strict';
// E4 STAGE 1 (lane lg-rewind; 主开发 r8937 / r8938 (1)): THE SEED WHERE NOBODY LOOKS. A resident loads UNSEEDED — numbered from 0 at its
// stamp — because an attach never waits on the converter's pass. When the LAST page holding a conversation's history leaves (its socket
// closed) and the convert lane already walked that transcript's pass, the resident is rebuilt SEEDED: the whole's turn count and key
// counts at its stamp (src/history-pass.js seedAt), so a page that comes later draws one numbering with every older page it asks.
//   · BY THE ATTACH's OWN ROAD (handed in): the hub's load line, the records read off the loop, then normalizers.rebuildHistory with the
//     seed. A page that comes while the rebuild runs joins it (the rebuild's promise, as any attach does).
//   · NEVER UNDER A PAGE (r8938): a page still holding the history — shown, or hidden after it drew it — keeps the person's place; it
//     stays unseeded until its next load. The question is asked again after each wait (the read, the seed): a page that came meanwhile
//     stops it, and nothing is rebuilt.
//   · A conversation whose transcript the lane never walked (no older page was asked of it) gets no pass started for it: no seed.
// ORCH with every step handed in (deps), so a fast suite drives each arm (scripts/test-range-identity.mjs §12).
const asking = new WeakSet();   // the conversations with a reseed in flight (one at a time each; no field on the session)

/** → 'rebuilt' | why nothing was rebuilt ('not-chat', 'not-loaded', 'off', 'rebuilding', 'seeded', 'held', 'asked', 'unread', 'no-seed',
 *  'gone'). deps: { setting() → the history.rangeCards value, holdsDrawn(session) → a page holds its history, live(sid) → the session
 *  under that id now, readRecords(session, sid) → { records, stamp, done() } | null (through the load line, off the loop; done()
 *  leaves the line), seedOf(session, read) → the seed for read.stamp | null, rebuild(session, sid, read, seed) → the rebuild's promise } */
async function reseedWhereNobodyLooks(session, sid, deps) {
  if (!session || session.mode !== 'chat') return 'not-chat';
  if (!session._historyLoaded) return 'not-loaded';
  if (deps.setting() === false) return 'off';
  if (session._rebuildPromise) return 'rebuilding';
  if (session._residentStart && session._residentStart.seeded) return 'seeded';
  if (deps.holdsDrawn(session)) return 'held';
  if (asking.has(session)) return 'asked';
  asking.add(session);
  let read = null;
  try {
    const away = () => deps.live(sid) !== session || deps.holdsDrawn(session) || !!session._rebuildPromise;
    read = await deps.readRecords(session, sid);
    if (!read || !read.stamp) return 'unread';
    if (deps.live(sid) !== session) return 'gone';
    if (away()) return 'held';
    const seed = await deps.seedOf(session, read);
    if (!seed) return 'no-seed';
    if (deps.live(sid) !== session) return 'gone';
    if (away()) return 'held';
    await deps.rebuild(session, sid, read, seed);
    return 'rebuilt';
  } finally {
    asking.delete(session);
    if (read && typeof read.done === 'function') { try { read.done(); } catch { } }
  }
}

module.exports = { reseedWhereNobodyLooks };
