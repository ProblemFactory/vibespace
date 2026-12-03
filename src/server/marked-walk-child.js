'use strict';
/**
 * THE MARKED WALK's CHILD (src/server/marked-walk.js starts it through the starter — never the hub's process): src/proc-identity.js
 * membersOf HERE, its rows handed back as PIDS, START TIMES AND PARENTS only (numbers: 主开发 r8131 (l)) — one JSON line on stdout, and it ends. argv: <mark> <since>
 * <pgid> <first pids, comma-separated> [<a suite's stand-in /proc root>] [--first-only: the candidates alone, 主开发 r8607 (4)]. It throws when it is not its own process.
 */
if (require.main !== module) throw new Error('src/server/marked-walk-child.js runs only as its own process (src/server/marked-walk.js starts it through the starter)');
const PI = require('../proc-identity.js');
const argv = process.argv.slice(2), firstOnly = argv[argv.length - 1] === '--first-only';   // 主开发 r8607 (4): the flag, last when given
if (firstOnly) argv.pop();
const [mark = '', since = '0', pgid = '0', first = '', procRoot = ''] = argv;
const found = PI.membersOf({ mark, since: Number(since) || 0, pgid: Number(pgid) || 0, first: String(first).split(',').map(Number).filter((n) => n > 0), firstOnly }, procRoot ? { procRoot } : undefined);
const s = found.scan || null;
process.stdout.write(JSON.stringify({ rows: found.map((id) => [Number(id.pid), Number(id.starttime), Number(id.ppid) || 0]), scan: s ? { scanned: s.scanned, total: s.total, unreadable: s.unreadable, others: s.others, ending: s.ending || 0, cut: !!s.cut, ...(s.unread ? { unread: String(s.unread) } : {}) } : null }) + '\n');
