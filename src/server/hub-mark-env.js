'use strict';
/**
 * THE DRIVER ROAD's ENVIRONMENT READ, OFF THE HUB'S LOOP (row B-456e, 主开发 r11213 F2 / r11217). The proof of an UNSTAMPED driver record
 * reads the launch config its recorded process carries (AGENT_BROWSER_CONFIG, src/hub-mark.js proofOf). Reading another process's
 * environment takes that process's memory lock: one browser in uninterruptible sleep held the hub's START when the keeper read it on its
 * loop. So the read NEVER runs on the hub's main thread and NEVER on the shared file threadpool (an async read there parks one of its few
 * threads for good): ONE CHILD through THE STARTER (src/server/child-starter.js), as the marked walk does (src/server/marked-walk.js),
 * reading every owed record of a pass — NUMBERS AND STARTS IN, a config's PATH or «unread» OUT (no other value of an environment leaves
 * the child). The child is ended at its bound by the starter's own handle and by nothing else; a reply that arrived is taken however late
 * the hub's loop comes to look (the starter's own care: its check waits one turn, after the poll phase; and the caller's bound measures
 * the read, never the loop — src/server/browser-keeper.js boundedRead).
 * readConfigs({ids: [{pid, start}], deadlineMs, runImpl}) → Promise<{rows: [{pid, start, cfg}], ended}>
 *   cfg: the config's path · '' (it carries none) · null (not read: gone, another start, in uninterruptible sleep, not readable)
 *   ended: null (it answered) · 'deadline' (the starter ended it at its bound: on the starter's own road such a run carries NO output —
 *   its end event has none — so its records read «not read»; a stand-in's run that hands output with it is taken as handed) · 'unknown' · 'no answer'
 */
const path = require('path');

const READER = path.join(__dirname, 'hub-mark-env-child.js');
// THE BOUND (主开发 r11217 (c)): the marked walk's own, a figure read for the same kind of child — a node child's start through the starter
// (about 50 ms) and its reads, with room for a loaded machine. ONE child serves ALL owed records of a pass (never one a record)
const DEADLINE_MS = require('./marked-walk.js').DEADLINE_MS;
const IDS_MAX = 256;

let standIn = null;   // a suite's stand-in for the starter's run of this read (setRunImpl) — null in the product
/** a SUITE's seam: hand every read of this process a stand-in for the starter's run (the same call, the same answer); null = the starter */
function setRunImpl(fn) { standIn = typeof fn === 'function' ? fn : null; }
function readConfigs({ ids = [], deadlineMs = DEADLINE_MS, runImpl = null } = {}) {
  const run = runImpl || standIn || ((c, a, o) => require('./child-starter.js').childStarter().run(c, a, o));
  // the arguments: numbers and start times only (never a path, never a person's text)
  const list = (Array.isArray(ids) ? ids : []).filter((x) => x && Number.isInteger(x.pid) && x.pid > 1 && /^\d+$/.test(String(x.start))).slice(0, IDS_MAX);
  if (!list.length) return Promise.resolve({ rows: [], ended: null });
  const args = ['--max-old-space-size=64', READER, list.map((x) => `${x.pid}:${x.start}`).join(',')];
  let p;
  try { p = Promise.resolve(run(process.execPath, args, { timeoutMs: deadlineMs, capture: true, maxBuffer: 1 << 20, wholeEnv: true, env: { PATH: process.env.PATH || '/usr/bin:/bin' } })); }
  catch { return Promise.resolve({ rows: [], ended: 'unknown' }); }
  return p.then((r) => {
    if (!r || r.unknown) return { rows: [], ended: 'unknown' };
    let a = null; try { a = JSON.parse(String(r.stdout || '').trim().split('\n').pop()); } catch { a = null; }
    // 主开发 r11217 (a) / r11238 T4: a reply that ARRIVED is taken however late the hub's loop looks (the starter's own check waits a turn,
    // the caller's bound is credited). A run the starter ENDED at its bound carries no output on the starter's road: «not read»
    if (a && typeof a === 'object' && Array.isArray(a.rows)) {
      const rows = a.rows.filter((x) => Array.isArray(x) && Number.isInteger(x[0]) && x[0] > 1 && /^\d+$/.test(String(x[1]))).slice(0, IDS_MAX).map(([pid, start, cfg]) => ({ pid, start: String(start), cfg: typeof cfg === 'string' ? cfg : null }));
      return { rows, ended: r.timedOut ? 'deadline' : null };
    }
    return { rows: [], ended: r.timedOut ? 'deadline' : 'no answer' };
  }, () => ({ rows: [], ended: 'unknown' }));
}

module.exports = { readConfigs, setRunImpl, DEADLINE_MS, READER };
