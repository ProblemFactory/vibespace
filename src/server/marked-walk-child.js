'use strict';
/**
 * THE MARKED WALK's CHILD (src/server/marked-walk.js starts it through the starter — never the hub's process): src/proc-identity.js
 * membersOf HERE, its rows handed back as PIDS, START TIMES AND PARENTS only (numbers: 主开发 r8131 (l)) — one JSON line on stdout, and it ends. argv: <mark> <since>
 * <pgid> <first pids, comma-separated> [<a suite's stand-in /proc root>] [--shapes | --shapes-only, --stop=<pid>: B-6eab, the shapes the
 * kill road judges by] [--first-only: the candidates alone, 主开发 r8607 (4)]. It throws when it is not its own process.
 */
if (require.main !== module) throw new Error('src/server/marked-walk-child.js runs only as its own process (src/server/marked-walk.js starts it through the starter)');
const PI = require('../proc-identity.js');
// B-6eab: the answer is built by marked-walk.js walkAnswer — the same function a suite's in-process stand-in calls (the argv's places and
// flags read ONCE): membersOf for the mark, and the shapes the kill road judges by when asked (`--shapes`, `--shapes-only`)
process.stdout.write(JSON.stringify(require('./marked-walk.js').walkAnswer(process.argv.slice(2), PI)) + '\n');
