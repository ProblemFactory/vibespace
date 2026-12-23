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
/** A row opened while its process had no start stays open when the next reading of that machine brings one: its sentence promises the buttons
 *  at that very moment (主开发 r16314). By the number: until then there was no button to press by mistake, and a process just born may run
 *  another program a moment later. A reading that failed closes nothing; one that no longer holds the number closes the row, and so does
 *  a gap (the panel opened anew, another machine's table in between, or a minute with no good reading: no `before`), or it would open by itself under whoever
 *  has that number later. `opened`: the Set of keys; `before`: the last good reading of `host`, a recent one, or null; `after`: this reading of it. */
export function carryOpened(opened, host, before, after) {
  if (!read(after)) return;
  const own = `${host || ''}:`, was = new Set(read(before) ? before.procs.filter((p) => !p.start).map((p) => String(p.pid)) : []), now = new Map(after.procs.map((p) => [String(p.pid), p]));
  for (const key of [...opened]) {
    const pid = key.startsWith(own) && /^(\d+):$/.exec(key.slice(own.length));
    if (!pid) continue;   // another machine's, or one whose start is known
    const p = was.has(pid[1]) ? now.get(pid[1]) : null;
    if (p && !p.start) continue;
    opened.delete(key);
    if (p) opened.add(rowKey(host, p));
  }
}
/** a reading that brought a table: a machine whose listing failed answers an EMPTY one beside its error (src/sysinfo.js listProcs) */
export const read = (table) => !!table && !table.error && Array.isArray(table.procs);
