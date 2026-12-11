'use strict';
/**
 * THE DRIVER ROAD's ENVIRONMENT READ's CHILD (src/server/hub-mark-env.js starts it through the starter — never the hub's process). argv:
 * <pid:start,pid:start,…>. For each, the process is THAT one (its start read before and after the read: another start is «unread»), its
 * environment read by proc-identity's ONE rule (envOf: a process in uninterruptible sleep is never read; one inside its exec or ending is
 * unread), and ONE value handed back: AGENT_BROWSER_CONFIG's path ('' when it carries none, null when unread). One JSON line on stdout:
 * {rows: [[pid, start, config | '' | null]]} — no other value of any environment, and it ends. It throws when it is not its own process.
 */
if (require.main !== module) throw new Error('src/server/hub-mark-env-child.js runs only as its own process (src/server/hub-mark-env.js starts it through the starter)');
const PI = require('../proc-identity.js');
const NAME = 'AGENT_BROWSER_CONFIG';
const ids = String(process.argv[2] || '').split(',').map((x) => x.split(':')).map(([p, s]) => [Number(p), String(s || '')]).filter(([p, s]) => Number.isInteger(p) && p > 1 && /^\d+$/.test(s)).slice(0, 256);
const rows = [];
for (const [pid, start] of ids) {
  const same = () => String(PI.starttimeOf(pid)) === start;
  if (!same()) { rows.push([pid, start, null]); continue; }
  const e = PI.envOf('/proc', pid, PI.statRest(pid));
  if (!same() || !e || !Array.isArray(e.env)) { rows.push([pid, start, null]); continue; }
  const kv = e.env.find((x) => typeof x === 'string' && x.startsWith(`${NAME}=`));
  rows.push([pid, start, kv ? kv.slice(NAME.length + 1) : '']);
}
process.stdout.write(JSON.stringify({ rows }) + '\n');
