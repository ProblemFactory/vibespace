// A HUB STARTED BY HAND KEEPS ITS BROWSER SOCKETS IN THE RUN's OWN FOLDER (B-a2fc, 主开发 r15610, lane bl-scratch, 2026-12-22).
// A hub handed no VIBESPACE_BROWSER_SOCKET_BASE keeps every browser socket under the machine's shared short folder (/tmp/vs-ab-<uid>:
// the attach road always, the driver road where the home is too long), beside the live browsers of the person whose machine it is.
// The shared starter (scripts/hub-boot.mjs startHub) and the one scrub (scripts/lib/keeper-record-ends.mjs driverEnv) hand it; a start
// that goes through neither hands it with this ONE line, LAST in its environment so no spread behind it can name another place:
//     env: { …, ...ownSocketBase('<which start>') }
// The folder is keeper-record-ends's runSocketBase: made by this run (0700, stamped for the reaper) at the first ask, one a process,
// removed at its exit when no socket file stands under it. Ask it AFTER the suite's own end is armed on 'exit': the listener that
// removes the folder runs behind it, once the hub and what it started are gone.
// REFUSED BY NAME where no folder could be made, a driver handed or not: a driver found on the PATH is as real as a handed one.
// Held by scripts/test-start-scrub-debt.mjs: every hub start of a script that is no suite is read for one of the three roads.
import { runSocketBase, SOCKET_BASE_ENV } from './keeper-record-ends.mjs';

/** `where` names the start in the refusal; `make` is a suite's seam. → { VIBESPACE_BROWSER_SOCKET_BASE: <the run's own folder> } */
export function ownSocketBase(where, { make = runSocketBase } = {}) {
  const dir = make();
  if (dir) return { [SOCKET_BASE_ENV]: dir };
  throw Object.assign(new Error(`hub-socket-base: REFUSED (主开发 r15610) — ${where}: the run's own socket folder could not be made — no hub is started beside the machine's shared socket folder`), { code: 'no-run-socket-folder' });
}

/** a hub's own log → its line that it does NOT use the folder it was handed (src/server/mounts-plugins-wiring.js hubSocketBase says it
 *  once, at the boot: its sockets are then in the machine's shared folder), or null */
export const baseRefusedLine = (log) => String(log || '').split('\n').find((l) => l.includes(`${SOCKET_BASE_ENV} is not used — `)) || null;
