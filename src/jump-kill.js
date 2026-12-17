'use strict';
/**
 * THE JUMP's KILL ROAD (row B-60a0, 主开发 r12985 / r12997 / r13004) — the ONE road the «kill» level of a message that jumps the
 * queue takes, in every wrapper that serves it (never a second copy): the CLI process the wrapper holds is ended at once, whatever
 * it is doing, and so is every process it started.
 *   1. its descendants are LISTED FIRST (proc-identity treeOf: each a number AND its start) — once the CLI has ended they would be
 *      handed to another parent and could no longer be found as its own;
 *   2. the CLI process is ended by the HANDLE that holds it (`child.kill('SIGKILL')`, no grace: the handle IS the identity);
 *   3. each listed descendant is ended ONLY by identity (proc-identity signalIdentity: judged «same» at the act — a number that is
 *      gone, or names another process now, is never signalled).
 * Never a process group (a wrapper's CLI shares the wrapper's own group), never a bare number. Where the machine gives no process
 * list (no /proc), the CLI alone is ended and the answer says so (`noList`). NAMED, NOT BUILT (主开发 r13016 (3)): a process started
 * after the list was read (by the CLI, or by one of the listed ones before its own end) is not ended.
 * SHARED: node builtins and src/proc-identity.js only (the identity module is handed in, so a suite runs both branches on a stand-in).
 * Its words name no harness.
 *
 *   killWithDescendants(child, { PI, log }) → { killed, listed, ended, stale, unknown, refused, noList, cut }
 *     killed   the CLI process took the signal from its handle (false: it had already ended, or the signal failed)
 *     listed   how many descendants the list named (before the signal)
 *     ended    how many of them took the signal by identity
 *     stale    how many were no longer the process the list named (gone, or another process now) — not signalled
 *     unknown  how many could not be judged (the identity could not be read) — never signalled, never counted as gone (r13239 (6))
 *     refused  how many were not ours to signal (EPERM)
 *     noList   the machine gave no process list: only the CLI process was ended
 *     cut      the list was read only in part (past its bound): more of what the CLI started may be left
 */
function killWithDescendants(child, { PI = null, log = () => { } } = {}) {
  const out = { killed: false, listed: 0, ended: 0, stale: 0, unknown: 0, refused: 0, noList: false, cut: false };
  if (!child || child.exitCode !== null || child.signalCode !== null) return out;   // nothing living to end
  const root = Number(child.pid);
  let members = [];
  if (!PI || typeof PI.treeOf !== 'function' || typeof PI.signalIdentity !== 'function' || (typeof PI.hasProc === 'function' && !PI.hasProc())) out.noList = true;
  else {
    try {
      const tree = PI.treeOf([root]) || [];
      members = tree.filter((m) => m && Number(m.pid) > 1 && Number(m.pid) !== root);
      out.cut = !!tree.cut;
    } catch (e) { out.noList = true; members = []; log(`jump kill: the process list could not be read (${(e && (e.code || e.name)) || 'error'}) — only the CLI process is ended`); }   // r13016 (2): by its code, else its name
  }
  out.listed = members.length;
  try { out.killed = child.kill('SIGKILL') === true; } catch (e) { log(`jump kill: the CLI process took no signal (${(e && (e.code || e.name)) || 'error'})`); }   // r13016 (2): by its code, else its name
  for (const m of members) {
    const r = PI.signalIdentity(m, 'SIGKILL', { what: 'a process the CLI started', say: log });
    if (r && r.ok) out.ended++;
    else if (r && r.why === 'not-ours') out.refused++;
    else if (r && (r.why === 'unknown' || r.why === 'unknown-identity')) out.unknown++;   // r13239 (6): could not be judged — its own count
    else out.stale++;
  }
  return out;
}

module.exports = { killWithDescendants };
