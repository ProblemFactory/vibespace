// scripts/lib/held-grants.mjs — THE GRANTS STORE ON A DISK THE SUITE HOLDS (B-574d), for the suites of data/grants.json (test-grants-landing, test-grants-doors): a store in a folder of its own over the
// REAL store writer with the stand-in of its thread (scripts/fixtures/store-stand-writer.cjs), a write of grants.json held till it is lifted or failed by the file's name, never by a clock. A helper, no suite:
// it asserts nothing. `heldGrants(root, { pauses: false })`: the writer's clock is the suite's, and while the disk refuses it runs past the pause the writer keeps after a refused write (1 s, 2 s, 4 s …),
// so nobody sits it out: for a suite that judges what is said and done, never when. `leg(fn)`: the worlds that one call of `fn` makes are stopped as it ends (a held thread each, and its timers); `over()`: the ones a block made outside of a leg
import fs from 'node:fs';
import path from 'node:path';
import { AsyncLocalStorage } from 'node:async_hooks';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url), GS = require('../../src/server/grants-store.js'), SW = require('../../src/store-writer.js'), LONGEST = require('../../src/store-pace.js').retryMs(99), IDS = require('../../src/server/id-changes-store.js'), STAND = require('../fixtures/store-stand-writer.cjs');
const quiet = { log() { }, warn() { }, error() { } }, STILL = new Int32Array(new SharedArrayBuffer(4));
/** a wait on the fact a leg judges; its end is a named line of the harness, no verdict */
export const until = async (fact, what, ms = 8000) => { for (const t0 = Date.now(); !fact();) { if (Date.now() - t0 > ms) throw new Error(`the harness waited ${ms} ms for ${what}: it never came`); await new Promise((r) => setTimeout(r, 5)); } };

export function heldGrants(ROOT, { pauses = true } = {}) {
  let wn = 0; const IN = new AsyncLocalStorage(), loose = [];
  const stopAll = (list) => { for (const w of list.splice(0)) w.stop(); };
  const leg = (fn) => (...a) => { const mine = []; return IN.run(mine, async () => { try { return await fn(...a); } finally { stopAll(mine); } }); };
  const folder = (name = '') => path.join(ROOT, `${name}${++wn}`);
  /** a store of its own folder over a writer of its own, whose thread the suite holds and fails by the file's name */
  function world({ mod = GS, bound = 6000, ids = false, before = null, dir = folder() } = {}) {
    const data = path.join(dir, 'data'), S = STAND.make(path.join(dir, 'stand')), F = path.join(data, 'grants.json'); fs.mkdirSync(data, { recursive: true });
    if (before) before(data);
    let refuses = false, ahead = 0; const clock = () => performance.now() + (refuses ? (ahead += LONGEST) : ahead);   // (each look at it while the disk refuses finds the pause over, the longest one too)
    const W = SW.create({ log: quiet, workerPath: S.path, durableMs: bound, ...(pauses ? {} : { now: clock }) }), LW = ids ? SW.create({ log: quiet }) : null, said = [], list = ids ? IDS.create({ dataDir: data, writer: LW, log: () => { } }) : null;   // (the list by a writer of its own: it is read while this one's thread is held)
    const g = mod.create({ dataDir: data, writer: W, log: (l) => said.push(String(l)), idChanges: list });
    const w = {
      dir, data, S, W, F, g, said, list,
      disk: () => { try { return JSON.parse(fs.readFileSync(F, 'utf8')); } catch { return null; } },
      row: (door, res) => ((w.disk() || {}).rows || []).find((r) => r.door === door && r.resource === res) || null,
      lines: () => { try { return fs.readFileSync(g.auditFile, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } },
      /** the thread has the next write of the file in its hands, and keeps it till `lift` (`name`: another store's file on the same writer: scripts/test-vault-run-landing.mjs) */
      hang: (name = 'grants.json') => { S.clearApplied(name); S.holdUntil(name); }, hangs: (name = 'grants.json') => until(() => S.applied(name).includes('hold'), 'the write to reach the thread'), lift: (name = 'grants.json') => S.unhold(name),
      /** the write in the thread's hands lands now and the one after it is held: this thread stands still till the file is there, so the store hears of the first one with the second one's hold in place */
      next: (name = 'grants.json') => { const f = path.join(data, name), ino = () => { try { return fs.statSync(f).ino; } catch { return 0; } }, was = ino(), t0 = Date.now(); S.unhold(name); while (ino() === was) { if (Date.now() - t0 > 8000) throw new Error('the harness waited 8000 ms for the write in hand to land: it never did'); Atomics.wait(STILL, 0, 0, 2); } S.clearApplied(name); S.holdUntil(name); },
      fails: (on, name = 'grants.json') => { S.clearApplied(name); S.failOn(name, on); refuses = !!on; }, failed: (name = 'grants.json') => until(() => S.applied(name).includes('fail') && (W.whyNotDurable(path.join(data, name)) || {}).code === 'EIO', 'the write to fail'),
      /** what is owed is on the disk now */
      lands: () => { S.failOn('grants.json', false); refuses = false; S.unhold('grants.json'); if (!g.landNow('a suite of the grants')) throw new Error('the harness: what is owed did not land'); },
      /** by which number the list remembers the grants, as its own file has it */
      waits: () => { const f = path.join(data, 'id-changes.json'); if (LW.pending(f)) LW.flushSync([f]); return (JSON.parse(fs.readFileSync(f, 'utf8')).waits || {})['the grants']; },
      stop: () => { try { S.unhold('grants.json'); list?.stop?.(); LW?.stop(); W.stop(); } catch { } },
    };
    (IN.getStore() || loose).push(w); return w;
  }
  return { world, leg, folder, over: () => stopAll(loose) };
}

/** a request of a page, as server.js answers it (src/server/grants-store.js answerAfterLanding, of `mod`): `act()` changes the grants and answers → { status, body } once it is said */
export const asked = (act, mod = GS) => new Promise((done, no) => {
  const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(body) { done({ status: this.statusCode, body }); return this; }, setHeader() { } };
  mod.answerAfterLanding({ method: 'POST' }, res, () => { Promise.resolve().then(act).then((v) => res.json(v), no); });
});
