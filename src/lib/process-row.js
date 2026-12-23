// process-row.js — WHAT A ROW OF THE SYSTEM PANEL's PROCESS TABLE OFFERS (row B-55ac, 主开发 r16058). PURE: no page, no request, no words
// (src/lib/sidebar-rail.js draws the row and says the two reasons).
//
// A row was read seconds ago; a signal sent from it names its process by number AND start (src/server/page-end.js). So a row without a
// start offers no signal at all and says why: 'unread' — the start could not be read there; 'older' — the machine's agent is older
// than the field (its answer has no `starts`), and the hub fills no gap for it (src/server/sysinfo-wiring.js remoteProcs).
// The list and «Copy cmd» stand on every row.
export function rowPress(row, table) {
  if (row && row.start) return { buttons: true, why: null };
  return { buttons: false, why: table && table.host && table.starts === undefined ? 'older' : 'unread' };
}
/** An opened row is that process's: pid 41 of another machine is another process, and so is pid 41 once the number has come to another
 *  one — the row closes with the process it was opened for, never under a pointer that is about to press. */
export const rowKey = (host, row) => `${host || ''}:${(row && row.pid) || 0}:${(row && row.start) || ''}`;
/** A row opened while its process had no start keeps open when the next reading of that machine brings one: its sentence promises the
 *  buttons at that very moment (主开发 r16314). The same number, user and words — a row that says something else now is another
 *  process's, and the opened one closes. `opened`: the Set of keys; `before`, `after`: the two readings of `host`. */
export function carryOpened(opened, host, before, after) {
  const bare = new Map(((before && before.procs) || []).filter((p) => !p.start && opened.has(rowKey(host, p))).map((p) => [p.pid, p]));
  for (const p of bare.size ? (after && after.procs) || [] : []) {
    const was = p.start && bare.get(p.pid);
    if (was && opened.delete(rowKey(host, was)) && was.cmd === p.cmd && was.user === p.user) opened.add(rowKey(host, p));
  }
}
