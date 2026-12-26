// jobs-store-kit.mjs — what the two suites of the long lists of background jobs share (row B-9a2a): test-jobs-list-bound (the agents' list) and
// test-jobs-page-list (the page's). A store as a busy instance keeps it, made up; a response that takes an answer in pieces as well as whole; the meter.
import fs from 'node:fs';

const DAY = 86400e3;
/** `jobs` records in `jm` (a real engine, nothing ever started): each kind made once by `make(k, spec)` — the engine's own create for owner k, 'A' or
 *  'B' — then copied with another id, time and end. A third of them are A's; the ended ones reach back four months, evenly. `nameOf(n)`: a task's name */
export function fillStore(jm, { jobs, now, make, owners: [ownerA, ownerB], nameOf = (n) => `build-${n}` }) {
  const words = 'the nightly build of the made-up project, its log is under the work folder; when it ends read the last lines and say what was red — nothing else waits on it. ';
  const base = {
    task: make('A', { name: 'build', context: { payload: words.repeat(3) }, note: 'a build' }), service: make('A', { kind: 'service', name: 'preview' }),
    every: make('A', { kind: 'cron', name: 'hourly', schedule: { everyMs: 3600e3 }, action: { type: 'notify', text: words } }), once: make('A', { kind: 'cron', name: 'once', schedule: { at: now + 9 * DAY }, action: { type: 'notify', text: words } }),
  };
  const copyOf = (from, id, a, over) => jm.jobs.set(id, { ...JSON.parse(JSON.stringify(from)), id, owner: a ? ownerA : ownerB, ...over });
  const rest = jobs - jm.jobs.size;
  for (let n = 0; n < rest; n++) {
    const a = n % 3 === 0, id = `jb-${String(n).padStart(8, '0')}`;
    if (n < 40) copyOf(base.service, id, a, { name: `preview-${n}`, state: n % 8 === 0 ? 'failed' : 'up' });
    else if (n < 60) copyOf(base.every, id, a, { name: `hourly-${n}`, state: 'scheduled', nextFireAt: now + n * 60e3 });
    else {
      const end = now - ((n - 60) / (rest - 60)) * 120 * DAY - 5e3;
      copyOf(base.task, id, a, { name: nameOf(n), state: n % 11 === 0 ? 'failed' : 'done', progress: `step ${n} of the made-up work`, createdAt: end - 600e3, runs: [{ startedAt: end - 600e3, spawnedAt: end - 599e3, endedAt: end, exit: n % 11 === 0 ? 1 : 0, cause: 'exit', trigger: 'create', lastLine: words.slice(0, 120) }],
        subscribers: n % 40 === 0 ? [{ conversationId: ownerA.conversation.id, sessionId: 'A', ts: end }] : [], notifyLog: [1, 2, 3].map((x) => ({ ts: end + x, ok: true, lane: 'message', what: words.slice(0, 90) })) });
    }
  }
}

/** A response that keeps what is written: `out` = { code, text, writes, json: answered whole, sync: in the caller's own turn, ended, left() = its caller goes } */
export function answerOf(resolve) {
  const out = { code: 200, text: '', writes: 0, json: 0, sync: true, ended: false, left: null }, done = () => { out.ended = true; resolve(out); };
  const res = { headersSent: false, setHeader() { }, on(ev, fn) { if (ev === 'close') out.left = () => { fn(); setTimeout(() => resolve(out), 30); }; return res; }, destroy: done,
    status(c) { out.code = c; return res; }, json(o) { out.json++; out.text = JSON.stringify(o); res.headersSent = true; done(); return res; }, write(s) { out.writes++; res.headersSent = true; out.text += s; return true; }, end(s = '') { out.text += s; done(); } };
  return { out, res };
}

let sfd = -1; try { sfd = fs.openSync('/proc/thread-self/schedstat', 'r'); } catch { /* no such file: the wall stands */ }
const sbuf = Buffer.alloc(128), waited = () => { if (sfd < 0) return 0; const n = fs.readSync(sfd, sbuf, 0, 128, 0); return Number(sbuf.toString('latin1', 0, n).split(/\s+/)[1]) / 1e6; };
/** THE METER: the loop's longest stretch while `fn` runs — the gap between two beats of a setImmediate chain, less the time this thread stood ready and was not run (schedstat's second field: a machine full of other work adds that to every wall) */
export async function holdOf(fn) {
  await new Promise((r) => setImmediate(r));
  let last = process.hrtime.bigint(), w = waited(), worst = 0, beats = 0, run = true;
  const look = () => { const n = process.hrtime.bigint(), w1 = waited(), g = Number(n - last) / 1e6 - (w1 - w); if (g > worst) worst = g; last = n; w = w1; }, beat = () => { look(); beats++; if (run) setImmediate(beat); };
  setImmediate(beat); const out = await fn(); look(); run = false;
  return { turn: Math.round(worst * 10) / 10, beats, out };
}
/** the least of three: a stretch the code makes is in every one of them */
export const least = async (fn) => { let best = null; for (let k = 0; k < 3; k++) { const r = await holdOf(fn); if (!best || r.turn < best.turn) best = r; } return best; };
