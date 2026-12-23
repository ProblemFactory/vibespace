'use strict';
/**
 * Workflow agent transcript tailer — the file-level "wrapper" for in-process
 * workflow agents (2.266.0), extracted + race-fixed in 2.270.0.
 *
 * WHY THIS EXISTS: a dynamic workflow's agents make their API calls IN-PROCESS
 * inside the CLI — there is no child process to wrap, so the usual stdout
 * usage stream carries nothing for them. Their spend lands only in
 * `<run dir>/agent-*.jsonl`. Tailing those files is what makes a burst
 * visible to the dead-reckoning estimator within seconds instead of whenever
 * the 3-minute ledger scan next runs.
 *
 * THE RACE THAT KILLED IT (2.270.0, telemetry-proven): the launch ack that
 * carries `Run ID: wf_…` reaches the parent transcript BEFORE the harness
 * creates the run directory — measured 17ms apart on a real run (ack
 * 08:23:06.358Z, dir birth 08:23:06.375). The old one-shot `existsSync(dir)`
 * precondition therefore lost EVERY time: zero `wf-usage-tailer-armed` events
 * across a month of workflows, while sibling telemetry names recorded fine.
 * Consequence: during a big fan-out the estimate only moved on the ledger
 * scan, so the pool's auto-switch decided on minutes-old data (observed: 30%
 * shown vs 65% real). Anything that waits for a path the harness creates
 * asynchronously must RETRY, never probe once.
 *
 * THE DISK IS ASKED OFF THE HUB'S LOOP (B-54e3, 主开发 r15710, H3): at each
 * change of a run's files the tailer listed the folder, asked every file's
 * size and read up to 8 MB of each on the loop; a home that stood for a minute
 * held the whole hub with it. Every call now takes the one turn the roads of
 * that disk share (src/disk-turn.js), a tailer has ONE look under way, and what
 * asks meanwhile (a change, the poll) has it look once more. A long file is
 * taken a STEP at a time, so its lines are never parsed in one stretch.
 *
 * The module boots no server and holds no billing: the tailing machinery is
 * testable alone; billing/cost lives in the caller's onRecord.
 */
const fs = require('fs');
const { readExact } = require('./read-exact.js');   // r7700: the hub's one counted reader (the short-read law)
const { claudeProjects } = require('./disk-turn.js');
const WD = require('./watch-door.js');   // the one door for a file watch (2026-11-19)
const path = require('path');

const STEP = 1024 * 1024;           // what is read and parsed at a time
const MAX_READ = 8 * 1024 * 1024;   // …and at most, where a line is longer than a STEP

/**
 * @param {object} o
 * @param {string} o.dir                run directory (may not exist yet)
 * @param {(rec:object)=>void} o.onRecord  called per assistant record carrying usage
 * @param {()=>boolean} [o.isAlive]     false ⇒ tear down (session gone)
 * @param {(n:number)=>void} [o.onDrain] called with how many records a drain noted
 * @param {(fn:()=>Promise)=>Promise} [o.call]  the turn each disk call takes
 * @returns {{stop:()=>void, armed:()=>boolean, drain:()=>Promise<number>}} drain answers when the look under way has ended; it never rejects
 */
function createWorkflowTailer({
  dir, onRecord, isAlive = () => true, onDrain = () => {},
  waitMs = 2000, maxWaitMs = 180000, pollMs = 5000, idleMs = 30 * 60000, debounceMs = 800,
  call = claudeProjects, fsp = fs.promises,
} = {}) {
  const st = { offsets: new Map(), lastGrowth: Date.now(), watcher: null, poll: null, debounce: null, wait: null, out: null, again: false, armed: false, stopped: false };

  const stop = () => {
    st.stopped = true;
    try { st.watcher?.close(); } catch { }
    clearInterval(st.poll); clearTimeout(st.debounce); clearTimeout(st.wait);
    st.watcher = st.poll = st.debounce = st.wait = null;
  };

  // one file's whole new lines, a STEP at a time; the offset moves by what was taken, so a file that failed is read on from there
  const tail = async (fn, note) => {
    const fp = path.join(dir, fn), { size } = await call(() => fsp.stat(fp));
    let off = st.offsets.get(fn) || 0;
    if (size <= off) return;
    st.lastGrowth = Date.now();
    const fh = await call(() => fsp.open(fp, 'r'));
    try {
      for (let want = STEP; off < size && !st.stopped;) {
        const buf = Buffer.alloc(Math.min(size - off, want));
        const n = await call(() => readExact(fh, buf, 0, buf.length, off));   // r7700: the offset moves by the count (to the last whole line read): short ⇒ the next pass reads again from it
        if (st.stopped) return;   // the conversation went while its file was read: the ledger's scan has the spend
        const lastNl = buf.subarray(0, n).lastIndexOf(10);
        if (lastNl < 0) {
          if (n < want || want === MAX_READ) return; // no complete line yet — re-read next pass
          want = MAX_READ; continue;                 // a line longer than a STEP
        }
        off += lastNl + 1; st.offsets.set(fn, off); want = STEP;
        for (const line of buf.toString('utf-8', 0, lastNl).split('\n')) {
          if (line.indexOf('"usage"') < 0) continue;
          let r; try { r = JSON.parse(line); } catch { continue; }
          if (r.type !== 'assistant' || !r.message?.usage) continue;
          note(r);
        }
      }
    } finally { await call(() => fh.close()); }
  };

  const look = async () => {
    let noted = 0, names = [];
    const note = (r) => { try { onRecord(r); noted++; } catch { } };
    try { names = await call(() => fsp.readdir(dir)); } catch { /* dir vanished */ }
    for (const fn of names) {
      if (st.stopped) break;
      if (!fn.startsWith('agent-') || !fn.endsWith('.jsonl')) continue;
      try { await tail(fn, note); } catch { /* file vanished / unreadable — next pass */ }
    }
    return noted;
  };

  const pass = async () => {
    let noted = 0;
    do {
      st.again = false;
      const n = await look(); noted += n;
      if (n) { try { onDrain(n); } catch { } }   // after EACH look: a run that keeps writing on a slow disk keeps the looks going, and the pool is asked meanwhile
    } while (st.again && !st.stopped);
    st.out = null;   // in the turn the last look ended: what asks after it begins a new one
    return noted;
  };
  const drain = () => {
    if (st.stopped) return Promise.resolve(0);
    if (st.out) st.again = true; else st.out = pass();
    return st.out;
  };

  const arm = () => {
    if (st.stopped) return;
    st.armed = true;
    try {
      st.watcher = WD.watch(dir, { persistent: false }, () => {   // the door: a refused watch / a watcher's error is a poll, never a throw
        if (st.debounce || st.stopped) return;
        st.debounce = setTimeout(() => { st.debounce = null; drain(); }, debounceMs);
      });
      if (st.watcher && st.watcher.polled) { st.watcher.close(); st.watcher = null; }   // refused: the tailer's own poll below carries it — no second poll beside it (the watch door's reader, N8)
    } catch { /* watch unsupported — the poll below is the belt */ }
    st.poll = setInterval(() => {
      if (st.stopped) return;
      if (!isAlive() || (!st.out && Date.now() - st.lastGrowth > idleMs)) { stop(); return; }   // a look that is out has not said yet whether the files grew
      drain();
    }, pollMs);
    drain(); // a late arm still counts everything already written (offset 0)
  };

  // RETRY until the run dir appears (see the race note above). Give up after
  // maxWaitMs so a bogus/aborted run can't leak a timer.
  const t0 = Date.now();
  const waitForDir = async () => {
    if (st.stopped) return;
    if (!isAlive()) { stop(); return; }
    const there = await call(() => fsp.access(dir)).then(() => true, () => false);
    if (st.stopped) return;
    if (!isAlive()) { stop(); return; }
    if (there) { arm(); return; }
    if (Date.now() - t0 > maxWaitMs) { stop(); return; }
    st.wait = setTimeout(waitForDir, waitMs);
    if (st.wait.unref) st.wait.unref();
  };
  waitForDir();

  return { stop, armed: () => st.armed, drain, _state: st };
}

module.exports = { createWorkflowTailer, STEP };
