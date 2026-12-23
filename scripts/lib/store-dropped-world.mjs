// scripts/lib/store-dropped-world.mjs — THE ONE WORLD of the r12547 F1 suites (主开发 r12585 / r12608): test-store-writer-dropped
// (the writer's drop roads, the census), test-store-writer-dropped-hooks (the stores' hooks) and test-store-writer-dropped-doors (the
// server doors' hooks) — split by the fast tier's ten seconds (one suite read 13.2 s alone: 1.9 s roads, 8.3 s hooks, 2.9 s census).
// world(name) → the helpers, each suite its own scratch folder, mutant copies and writers: a REAL store writer on its own stand-in
// thread (scripts/fixtures/store-stand-writer.cjs), a store of the hunt's shape (kindOne), the HELD LANE (heldLane) a module's own
// write is dropped on, the WITNESS of a drop (the writer's own journal line) and the red copy of a module with one line taken away.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { anchored } from '../scratch.mjs';
import { mutantCopies, copiesCensus } from '../mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('../..', import.meta.url).pathname);
const SWm = require(path.join(REPO, 'src/store-writer.js'));
const STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs'));

export function world(name) {
  const MUT = mutantCopies(name, REPO);
  const T = fs.mkdtempSync(path.join(os.tmpdir(), `vs-${name}-`));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const waitFor = async (pred, ms, what) => { const t0 = Date.now(); while (!pred()) { if (Date.now() - t0 > ms) throw new Error(`the harness waited ${ms} ms for ${what} — it never came`); await sleep(5); } };
  const onDisk = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
  const writers = [], undo = [];
  /** a REAL writer on its own stand-in thread; `said` collects its journal lines */
  const writerOf = (SWmod, tag) => { const dir = path.join(T, tag); fs.mkdirSync(dir, { recursive: true }); const S = STAND.make(path.join(dir, 'ctl')); const said = [];
    const W = SWmod.create({ log: { warn: (m) => said.push(String(m)), log() { }, error() { }, info() { } }, workerPath: S.path, durableMs: 5000, graceMs: 600 }); writers.push(W); return { W, S, dir, said }; };
  const inflight = (W, f) => W.stats().some((x) => x.file === f && x.inflight);   // in flight OR parked (the writer's holder)
  /** a store of THE HUNT's SHAPE: its producer CLEARS ITS OWN MARK at the making and answers null when nothing is owed (the For-you list,
   *  the status map, the reset marks, the archive queue …); its hook re-owes on any false (as each of theirs does) */
  const kindOne = (W, file, name, { append = false, noCopy = false } = {}) => {
    const st = { owed: null, made: null, makes: 0, heard: [] };
    st.hand = () => W.dirty(file, { name, makeDir: true, ...(noCopy ? { noCopy: true } : {}),
      produce: () => { if (st.owed == null) return null; const b = st.owed; st.owed = null; st.made = b; st.makes++; return append ? { append: b } : b; },
      onWritten: (ok2, e) => { st.heard.push({ ok: ok2, code: (e && e.code) || null, road: (e && e.road) || null, posted: !!(e && e.posted), noCopy: !!(e && e.noCopy), words: (e && e.message) || null });
        if (ok2) { st.made = null; return; } if (!noCopy && st.made != null && st.owed == null) st.owed = st.made; st.made = null; } });
    st.change = (b) => { st.owed = b; st.hand(); };
    return st;
  };
  /** the held lane: `drop(file)` the module's made job at a flush's bound; `release()` frees the lane (the held write lands) */
  const heldLane = async ({ W, S, dir }, { append = false, answers = false } = {}) => {
    const base = append ? 'held-x.ndjson' : answers ? 'held-s.json' : 'held-x.json', X = path.join(dir, base);
    S.holdUntil(base); W.dirty(X, { name: 'held.write', makeDir: true, urgent: true, ...(answers ? { answers: true } : {}), produce: () => (append ? { append: 'x\n' } : '{"x":1}\n') }); W.durable(X).catch(() => { });
    await waitFor(() => inflight(W, X), 5000, 'another store\'s write held on the lane');
    return { drop: (file) => W.flushSync([file], { budgetMs: 80 }), release: async () => { S.unhold(base); await W.durable(X, { timeoutMs: 3000 }); } };
  };
  /** THE REMOVALS THE PRODUCT ASKS FOR, heard: an `fs.unlink` is answered in the thread pool's own time — at a machine load of 67 later than the
   *  80 ms a scene used to wait, and the scene read a file whose removal was still under way. `ended()` waits until every removal asked for was
   *  ANSWERED (a landing asks for one in its own turn: with the writes settled, every one has been asked for); `late(ms)` makes each one that
   *  slow (0 — as the machine gives it), the guard of the wait itself. close() gives the real call back. */
  const removalsHeard = () => {
    const real = fs.unlink; let asked = 0, answered = 0, slow = 0;
    fs.unlink = (file, done) => { asked++; const go = () => real.call(fs, file, (err) => { answered++; done(err); }); if (slow) setTimeout(go, slow); else go(); };
    undo.push(() => { fs.unlink = real; });
    return { ended: () => waitFor(() => answered === asked, 5000, 'the answer of every removal asked for'), late: (ms) => { slow = ms; } };
  };
  /** the hub's ONE writer (storeWriter()) answered by this scene's writer while `fn` runs */
  const asShared = async (W, fn) => { const was = SWm.storeWriter; SWm.storeWriter = () => W; try { return await fn(); } finally { SWm.storeWriter = was; } };
  const srcOf = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
  /** the WITNESS that the drop happened: the writer's own journal line for that store (a landing or a sideline instead leaves none) */
  const droppedSaid = (ctx, name) => ctx.said.some((l) => l.startsWith(`[store-write] ${name}: a write it made was not posted (its lane was held)`));
  const cutLine = (rel, line, tag) => MUT.load(rel, anchored(srcOf(rel), line, '', tag), tag);
  /** the end of a suite: every writer stopped, its copies judged (outside the checkout, on disk), its scratch folder gone */
  const close = (ok, { minCopies = 1 } = {}) => { for (const W of writers) { try { W.stop(); } catch { } } for (const u of undo.splice(0)) u(); for (const row of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies, label: 'CONTROL: ' })) ok(row.pass, row.name, row.detail); fs.rmSync(T, { recursive: true, force: true }); };
  return { require, REPO, MUT, SWm, STAND, T, sleep, waitFor, onDisk, writers, writerOf, inflight, kindOne, heldLane, removalsHeard, asShared, srcOf, droppedSaid, cutLine, close };
}
export { REPO, SWm, STAND, anchored };
