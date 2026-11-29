'use strict';
// B-346d U2b (主开发 r5980 (2) (i)): THE DAEMON A RESOLVE ANSWER NAMES, for the agent's CLI to check right before it runs the driver.
// The hub starts a conversation's browser inside the resolve call (the daemon is the hub's grandchild, never in the agent's command
// tree). If that daemon is gone by the moment the CLI runs the driver, the driver's own client starts one of ITS own inside the
// agent's command (its child, ended by that command's Stop or time-out). So the answer names the daemon — pid and start time — and
// the CLI asks again instead of letting the driver start one. Named ONLY where the CLI can read it: a session on this machine (a
// remote host's CLI reads another machine's /proc) and a record the hub runs here (not a paired machine's, not an external
// browser, not the attach road's Chrome, which no driver client starts). PURE.

/** {pid, starttime} of the daemon `browser` (the record the answer carries) for `session`, or null. */
function daemonCheckOf(session, browser) {
  const s = session || {};
  if (s.hostId || s.host || s._browserVariant === 'H') return null;
  const b = browser || null;
  if (!b || b.state !== 'ready' || b.hostId || b.external || b.launch === 'attach') return null;
  if (!Number.isInteger(b.pid) || b.pid <= 1 || b.starttime == null || String(b.starttime) === '') return null;
  // a NUMBER where it is one: the answer censuses read a string value by substring (test-browser-identity-census's walk: a start time
  // whose digits held another conversation's pid would read as a leak), a number only by equality; the CLI compares it as text
  const st = String(b.starttime);
  return { pid: b.pid, starttime: /^[0-9]{1,15}$/.test(st) ? Number(st) : st };
}

module.exports = { daemonCheckOf };
