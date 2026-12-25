'use strict';
/**
 * WHO CARRIES ONE OF THESE MARKS (row B-6bb9) — SHARED: the hub and a paired machine's agent. A program the hub starts hands its environment
 * on, so what it left behind is found by a whole NAME=value entry there: a vault run's VS_RUN_MARK, a desktop application's marker or its
 * display's own file. The road that ends such a thing asks here, and signals what it is handed by its pid AND its start.
 *
 * THE LAW IS THE MARKED WALK's (src/server/marked-walk.js, row B-d8f4): reading another process's environment takes the lock of that
 * process's memory, and one that is held holds its reader for as long. So no process that serves anybody reads one: ITS OWN CHILD does
 * (childMain, over src/proc-identity.js membersOf: a process in uninterruptible sleep is never read, what is read unread for a moment is
 * read once more), and the child is ENDED at a bound. Each row is handed over AS IT IS FOUND, so a walk ended at its bound keeps what it
 * had; and each process is named before it is read, so the ONE that held the walk is known: the rest is walked once more without it
 * (≤ 2 walks an ask; what was unread for a moment is walked for once more the same way, AGAIN_MS later). The one that held a walk is remembered for
 * HELD_MS by its pid AND its start: the asks of those minutes leave it out and SAY so, else a process held for long costs each of them two children
 * and the bound. Numbers come back — a pid, its start, which of the marks — never an environment.
 *
 * carriersOf(marks, { since, procRoot, deadlineMs, anew }) → Promise<{ rows: [{ pid, starttime, at: [places in marks] }], unread, refused }>
 *   `since`: the start (field 22) of the oldest process that can carry one, 0 = not known. `anew`: what is remembered is read again too (a last look). `unread`: '' or words — what could not be read
 *   just now, or a walk ended at its bound: SOMETHING MAY STILL RUN, and a caller that must know looks again. `refused`: how many
 *   processes of this user refuse to be read by anybody (not dumpable: a key holder, a browser's sandbox) — a later look reads them no
 *   better. Another user's process is no doubt (nothing of ours is handed on to it), nor is one the kernel is ending. Never this process.
 *   On a machine with no process folder: nothing found, nothing in doubt, as every such look answers there.
 * carriersAtExit: the same from an exit handler, where nothing asynchronous comes back — the child waited for, its bound EXIT_MS.
 * THE HUB hands its starter (useStarter: never a fork of the big process; on that starter's own fallback road a look ended at its bound comes back with
 * no rows: nothing found, and the doubt said); THE AGENT, one file, runs itself with CHILD_FLAG (useStarter
 * again); any other process starts mark-carriers-child.js.
 */
const fs = require('fs');
const path = require('path');
const { execFile, spawnSync } = require('child_process');
const PI = require('./proc-identity.js');

const CHILD_FLAG = '--mark-carriers-child';
const DEADLINE_MS = 3000;    // the child's start (~50 ms) + its walk, with room for a loaded machine
const EXIT_MS = 2000;        // the one an ending process waits for
const WALK_MS = 2000, WALK_ROWS = 65536;   // what the walk may read in its child: nobody waits on that process, its bound is the deadline
const HELD_MS = 5 * 60 * 1000;
const AGAIN_MS = 250;        // a process unread for a moment (a disk's sleep, an exec) is walked for once more, this much later
const ROWS_MAX = 4096;

let starter = null, childArgs = null;
/** `s.run(cmd, args, { timeoutMs, capture, … })` starts the child (src/server/child-starter.js run's form); `args`: what goes before the ask, for a program of one file */
function useStarter(s, { args = null } = {}) { starter = s && typeof s.run === 'function' ? s : null; childArgs = Array.isArray(args) ? args : null; }

/** THE CHILD: one ask (JSON: { marks, since, procRoot, skip }) — a line with a process's number before it is read, a row on its own line as it is found, then what the walk could not read */
function childMain(ask, write = (s) => fs.writeSync(1, s)) {
  const { marks, since, procRoot, skip } = JSON.parse(ask);
  const found = PI.membersOf({ marks, since: Number(since) || 0, maxMs: WALK_MS, maxRows: WALK_ROWS, skip: skip || [], onRead: (pid) => write(`${pid}\n`), onRow: (id) => write(JSON.stringify([id.pid, id.starttime, id.at || []]) + '\n') }, procRoot ? { procRoot } : undefined);
  write(JSON.stringify({ scan: found.scan }) + '\n');
}

/** what the child wrote, read: rows are kept whether or not the walk came to its end */
function answerOf({ stdout, timedOut, unknown }, marks, boundMs) {
  const rows = [], n = (v) => (Number(v) > 0 ? Math.floor(Number(v)) : 0);
  let scan = null, last = 0;
  const text = String(stdout || '');   // a line cut before its end names nobody: half a number is another process's
  for (const line of text.slice(0, text.lastIndexOf('\n') + 1).split('\n')) {
    let x = null; try { x = JSON.parse(line); } catch { continue; }
    if (Number.isInteger(x)) { last = x; continue; }
    if (Array.isArray(x)) { const [pid, starttime, at] = x; if (rows.length < ROWS_MAX && Number.isInteger(pid) && pid > 1 && pid !== process.pid && Number.isFinite(starttime) && Array.isArray(at)) rows.push({ pid, starttime, at: at.filter((i) => Number.isInteger(i) && i >= 0 && i < marks.length) }); }
    else if (x && typeof x.scan === 'object') scan = x.scan;
  }
  if (!scan) return { rows, refused: 0, ...(timedOut && last > 1 ? { held: last } : {}), unread: timedOut ? `the look through the machine's processes was ended at its ${Math.round(boundMs / 1000)} s bound` : unknown ? "the look through the machine's processes could not be started or answered" : "the look through the machine's processes gave no answer" };
  if (scan.unread) return { rows, refused: 0, unread: `the machine's processes could not be listed (${String(scan.unread).slice(0, 20)})` };
  const refused = n(scan.refused), words = PI.walkWords({ ...scan, unreadable: Math.max(0, n(scan.unreadable) - refused) });
  return { rows, refused, ...(words.ours ? { moment: true } : {}), unread: [words.unread && `${words.unread} not read`, scan.cut && `the look was cut at ${n(scan.scanned)} of ${n(scan.total)} processes`].filter(Boolean).join('; ') };
}

const NOTHING = () => ({ rows: [], unread: '', refused: 0 });
const folder = (procRoot) => { try { return fs.statSync(procRoot || '/proc').isDirectory(); } catch { return false; } };
const argvOf = (marks, { since = 0, procRoot = null }, skip) => ['--max-old-space-size=64', ...(childArgs || [path.join(__dirname, 'mark-carriers-child.js')]), JSON.stringify({ marks, since: Number(since) || 0, ...(procRoot ? { procRoot } : {}), ...(skip.length ? { skip } : {}) })];
const envNow = () => ({ PATH: process.env.PATH || '/usr/bin:/bin' });

/** the agent's road (no starter): its own child, ANSWERED AT THE BOUND whether or not that child is gone — a reader that stands on the lock ends when the kernel lets it, and a stop
 *  there must end. What it wrote till then is handed on (one turn is left for the pipe: a timer due in the same turn is told first) */
const plainRun = (cmd, args, { timeoutMs, maxBuffer, env }) => new Promise((resolve) => {
  let got = '', bound = null;
  const child = execFile(cmd, args, { maxBuffer, env, windowsHide: true }, (e, stdout) => { clearTimeout(bound); resolve({ stdout, timedOut: false, unknown: !!e && typeof e.code === 'string' }); });
  child.stdout?.on('data', (d) => { got += d; });
  bound = setTimeout(() => setImmediate(() => { child.kill('SIGKILL'); child.stdout?.destroy(); child.unref(); resolve({ stdout: got, timedOut: true }); }), timeoutMs);
});
/** what held a walk (a number of a process folder → its start and until when it is remembered): the ones that are still that process and could carry a mark asked for (no older than `since`) */
const heldBefore = new Map();
const startOf = (pid, procRoot) => PI.starttimeOf(pid, procRoot ? { procRoot } : undefined);
const keepHeld = (pid, procRoot) => { const start = startOf(pid, procRoot); if (pid && start != null) heldBefore.set(`${procRoot || ''}|${pid}`, { pid, procRoot, start, until: Date.now() + HELD_MS }); };
function heldNow({ since = 0, procRoot, anew }) {
  const out = [];
  for (const [k, h] of heldBefore) {
    if (Date.now() > h.until || startOf(h.pid, h.procRoot) !== h.start) { heldBefore.delete(k); continue; }
    if ((h.procRoot || '') !== (procRoot || '') || h.start < since) continue;
    if (anew) heldBefore.delete(k); else out.push(h.pid);   // read again now: remembered again if it holds again
  }
  return out;
}
/** the answer of both walks, the lowest number first: what either found; the one that held the first is said, whatever the second read */
const inOrder = (w) => ({ ...w, rows: [...w.rows].sort((x, y) => x.pid - y.pid) });
function joined(a, b) {
  const seen = new Set(b.rows.map((r) => `${r.pid}:${r.starttime}`));
  return inOrder({ rows: [...b.rows, ...a.rows.filter((r) => !seen.has(`${r.pid}:${r.starttime}`))], refused: b.refused, unread: [a.held && `1 process held its reader until the bound (pid ${a.held}) and is not read`, b.unread].filter(Boolean).join('; ') });
}
async function carriersOf(marks, o = {}) {
  const list = [...(marks || [])].map(String), bound = o.deadlineMs || DEADLINE_MS;
  if (!list.length || !folder(o.procRoot)) return NOTHING();
  const run = starter ? (...a) => starter.run(...a) : plainRun;
  const walk = async (skip) => {
    let r = null;
    try { r = await run(process.execPath, argvOf(list, o, skip), { timeoutMs: bound, capture: true, handCut: true, maxBuffer: 1 << 20, wholeEnv: true, env: envNow() }); } catch { r = null; }
    return answerOf(r || { unknown: true }, list, bound);
  };
  const known = heldNow(o), a = await walk(known);
  let w = inOrder(a);
  if (a.held) { const b = await walk([...known, a.held]); for (const x of [a, b]) keepHeld(x.held, o.procRoot); w = joined(a, b); }
  else if (a.moment) { await new Promise((r) => setTimeout(r, AGAIN_MS)); w = joined(a, await walk(known)); }
  return known.length ? { ...w, unread: [`${known.length} process${known.length === 1 ? '' : 'es'} held an earlier reader until its bound (pid ${known.join(', ')}), not read again yet`, w.unread].filter(Boolean).join('; ') } : w;
}
function carriersAtExit(marks, o = {}) {
  const list = [...(marks || [])].map(String), bound = o.deadlineMs || EXIT_MS;
  if (!list.length || !folder(o.procRoot)) return NOTHING();
  const walk = (skip) => {
    let x = null;
    try { x = spawnSync(process.execPath, argvOf(list, o, skip), { timeout: bound, killSignal: 'SIGKILL', maxBuffer: 1 << 20, stdio: ['ignore', 'pipe', 'ignore'], env: envNow(), windowsHide: true }); } catch { x = null; }
    return answerOf(x && x.pid ? { stdout: x.stdout, timedOut: !!x.error && x.error.code === 'ETIMEDOUT' } : { unknown: true }, list, bound);
  };
  const a = walk([]);
  return a.held ? joined(a, walk([a.held])) : inOrder(a);
}

module.exports = { carriersOf, carriersAtExit, childMain, answerOf, useStarter, CHILD_FLAG, DEADLINE_MS, EXIT_MS };
