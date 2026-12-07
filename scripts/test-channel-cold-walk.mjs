#!/usr/bin/env node
// test-channel-cold-walk — B-f37d C5 (lane hub-loop-stalls, 主开发 r9483 / r9640): THE WALK's ORACLE, moved verbatim out of
// test-channel-cold-scale (whose row stood at 9.6 s of its ten, r9321 (3)) — every list over the older mail walked page by page to its
// end against the plain order of what is there, and the bitmap's borders. FAST, in-process: the real engine over the real cold store, its
// writer and reader threads on a scratch folder (made-up threads only).
//   B0 (主开发 r9483) THE BITMAP's BORDERS: 0, 1, 32, 33, 1 024, 1 025 and 32 768 threads with random shadow and dead marks and a word
//      cleared whole — the summary bits true at every level, every page equal to a plain walk.
//   B5 (主开发 r9483) THE WALK's ORACLE: a table of made-up layouts (a long run under a page's candidates, two runs back to back, runs
//      of 400 and 401, a cursor on a run's last key and on a key no longer there, hot ids before / inside / after a run's, a thread
//      shadowed, a segment dead, new mail and a merge between two pages, the fifth run evicting the first, lines that cannot be read
//      inside a run, a run mostly hidden from the agent) — the person's list, the agents' list (part of the threads hidden) and the
//      label search beside a scan of a second account, each walked page by page to its end against the plain order of what is there
//      now: every thread once, in order, to the end, the unread ones counted. Its red: unit B's own tip (4fcdf92ec), read once.
// Run: node scripts/test-channel-cold-walk.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { coldWalkOracle } from './lib/cold-walk-oracle.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const MC = mutantCopies('channel-cold-walk', REPO);
const ROOT = scratchDir('channel-cold-walk');
const IX_REL = 'src/channel-cold-index.js', STORE_REL = 'src/channel-cold-store.js';
const IX_SRC = fs.readFileSync(path.join(REPO, IX_REL), 'utf8');
const X = require(path.join(REPO, IX_REL));
const CS = require(path.join(REPO, STORE_REL));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const { safeSeg } = require(path.join(REPO, 'src/channel-store.js'));
const Wr = SW.create({ log: { warn() { }, log() { }, error() { } } });
const LOG = { warn() { }, log() { }, error() { } };
const T0 = 1700000000000, ACCT = 'acct-made-up', KNOWN = { owner: '00000000000000c1', linkedAt: 0 };
const stores = [];

/** a pure index of n made-up threads (a segment a 2 048, newest first), the newest `hot` share shadowed and the next `deadShare` dead */
function indexOf(Xm, n, hot, deadShare) {
  const segs = [];
  for (let s = 0, i = 0; i < n; s++) {
    const rows = Math.min(2048, n - i), prints = [], lastAts = [], ends = [0];
    for (let k = 0; k < rows; k++, i++) { prints.push(1000 + i); lastAts.push(T0 - i * 1000); ends.push((k + 1) * 100); }
    segs.push({ seg: s + 1, rows, prints, lastAts, ends });
  }
  const ix = Xm.fromSegments(segs);
  const h = Math.floor(n * hot), d = Math.floor(n * deadShare);
  for (let i = 0; i < h; i++) Xm.shadow(ix, 1000 + i);
  for (let i = h; i < h + d; i++) (Xm.dead ? Xm.dead(ix, i) : (ix.F[i] |= Xm.DEAD));   // ord i is the i-th newest here (one ord a print)
  return { ix, firstLive: h + d };
}
try {
  console.log('B0 THE BITMAP\'s BORDERS (主开发 r9483): 0, 1, 32, 33, 1 024, 1 025 and 32 768 threads, a last partial word, a word cleared whole — the summary bits true and every page equal to a plain walk');
  {
    let seed = 12345;
    const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296);
    const rows = [];
    for (const n of [0, 1, 32, 33, 1024, 1025, 32768]) {
      const ix = n ? indexOf(X, n, 0, 0).ix : X.empty();
      for (let o = 0; o < n; o++) { const u = rnd(); if (u < 0.2) X.shadow(ix, 1000 + o); else if (u < 0.3) X.dead(ix, o); }
      if (n >= 64) for (let o = 32; o < 64; o++) X.dead(ix, o);   // a whole word of places cleared: its summary bit with it
      const isLive = (o) => !(ix.F[o] & (X.DEAD | X.SHADOWED));
      const plain = [];
      for (let p = 0; p < n; p++) if (isLive(ix.T[p])) plain.push(ix.T[p]);
      let words = true;   // level 0: bit p set exactly while T[p] is live (none past n); level k+1: bit w set exactly while level k's word w holds a bit
      const L = ix.L || [];
      for (let p = 0; p < (L[0] ? L[0].length * 32 : 0); p++) { const b = (L[0][p >>> 5] >>> (p & 31)) & 1; if (b !== (p < n && isLive(ix.T[p]) ? 1 : 0)) { words = false; break; } }
      for (let k = 0; words && k + 1 < L.length; k++) for (let w = 0; w < L[k].length; w++) if (((L[k + 1][w >>> 5] >>> (w & 31)) & 1) !== (L[k][w] ? 1 : 0)) { words = false; break; }
      const got = [];
      let before = null;
      for (let k = 0; k <= n + 1; k++) {
        const c = X.pageCandidates(ix, before, 50);
        for (const o of c) if (!before || ix.A[o] < before.lastAt) got.push(o);
        if (!c.length || (before && ix.A[c[c.length - 1]] >= before.lastAt)) break;
        before = { lastAt: ix.A[c[c.length - 1]], key: '' };
      }
      rows.push({ n, words, live: plain.length, same: JSON.stringify(got) === JSON.stringify(plain), levels: L.length });
    }
    ok(rows.every((r) => r.words && r.same), `the bitmap at ${rows.map((r) => `${r.n} (${r.levels} levels, ${r.live} live)`).join(', ')}: the summary bits true at every level, pages of 50 equal to a plain walk`, rows.filter((r) => !r.words || !r.same));
  }

  console.log('B5 THE WALK\'s ORACLE (主开发 r9483): a table of made-up layouts, each list walked page by page to its end against the order computed the plain way from the whole set — every thread once, in order, to the end, the unread ones counted');
  {
    const O = coldWalkOracle({ REPO, ROOT, require, stores, T0, MC, ok, anchored });
    const { at, th, run, span, chunk, ALL, PA, PB, TA, block, tear, born, landMore, walk } = O;
    const LAYOUTS = [
      { name: 'L1 a long run right under a page\'s candidates (must 1)', lists: ALL,
        A: () => ({ chunks: chunk([...span('n', 1, 11, (i) => ({ ops: i % 2 === 0 })), ...run('r', at(20), 450, (i) => ({ ops: i % 9 === 0 })), ...span('o', 30, 50, (i) => ({ ops: i % 3 === 0 }))], [250]) }) },
      { name: 'L2 two long runs back to back (must 2)', lists: ALL,
        A: () => ({ chunks: chunk([...run('p', at(20), 410, (i) => ({ ops: i % 7 === 0 })), ...run('q', at(21), 410, (i) => ({ ops: i % 7 === 3 })), ...span('o', 30, 40, (i) => ({ ops: i % 2 === 0 }))], [300, 300]) }) },
      { name: 'L3 the label search beside a scan stopped above a long run (must 3)', lists: ['search'],
        A: () => ({ chunks: chunk([...run('r', at(20), 450), ...span('o', 30, 35)], [250]) }),
        B: () => ({ chunks: [span('b', 5, 16), span('c', 40, 46)] }),
        between: (() => { let back = null; return (p, W) => { if (p === 0) back = block(W, PB, 0); if (p === 1 && back) { back(); back = null; } }; })() },
      { name: 'L4 lines that cannot be read inside a run, after its order is kept (must 4)', lists: ALL, need: ALL,
        A: () => ({ chunks: chunk([...run('r', at(20), 450, (i) => ({ ops: i % 5 === 0 })), ...span('o', 30, 40, (i) => ({ ops: i % 2 === 0 }))], [200, 150]) }),
        between: (p, W) => { if (p === 1) tear(W, PA, 1); } },
      { name: 'L5 lines that cannot be read inside a run, before its first order (must 5)', lists: ALL, need: ALL,
        A: () => ({ chunks: chunk([...run('r', at(20), 450, (i) => ({ ops: i % 5 === 0 })), ...span('o', 30, 40, (i) => ({ ops: i % 2 === 0 }))], [200, 150]) }),
        between: (p, W) => { if (p === 0) tear(W, PA, 1); } },
      { name: 'L6 runs of exactly 400 and 401', lists: ALL,
        A: () => ({ chunks: chunk([...run('s', at(10), 400, (i) => ({ ops: i % 6 === 0 })), ...run('t', at(11), 401, (i) => ({ ops: i % 6 === 1 })), ...span('o', 20, 24, { ops: true })], [400]) }) },
      { name: 'L7 a cursor on a run\'s last key, and on a key no longer there', lists: ALL,
        A: () => ({ chunks: chunk([...run('u', at(5), 600, { ops: true }), ...span('o', 10, 15, { ops: true })], [300]) }), B: () => ({ chunks: [] }),
        // before page 2 the last row shown is born hot at a NEWER time (a promote that moved it up): the cursor's key is no longer in the run
        // (the agents' list: born hot at its own time — an agent's cursor is a KEY, and a hot key's place is its hot row's: a thread that
        // moved up restarts an agent's walk from it, the release's own class — repeated, never lost)
        between: async (p, W, kind, last) => { if (p !== 2 || !last) return; const c = W.accts[PA].cold.get(last.key.slice(PA.length + 1)); if (c) await born(W, PA, [{ ...c, lastAt: kind === 'agent' ? c.lastAt : TA + 5000 }]); } },
      { name: 'L8 hot threads whose ids sort before, inside and after the run\'s', lists: ALL,
        A: () => ({ chunks: chunk([...run('v', at(10), 450, (i) => ({ ops: i % 4 === 0 })), ...span('o', 20, 23, { ops: true })], [250]),
          hot: [th('a_hot', at(10), { ops: true }), th('v200x', at(10), { ops: true }), th('v201y', at(10)), th('z_hot', at(10), { ops: true }), th('h_new', at(1), { ops: true })] }) },
      { name: 'L9 between two pages: a thread shadowed, a segment marked dead, new mail at the run\'s time, a new generation merged', lists: ALL, need: ALL,
        A: () => ({ chunks: chunk([...run('w', at(10), 450, (i) => ({ ops: i % 4 === 0 })), ...span('o', 20, 31, { ops: true })], [200, 3]) }),
        between: async (p, W) => {
          if (p !== 1) return;
          const c = W.accts[PA].cold.get('w300');
          await born(W, PA, [{ ...c }, th('w250n', at(10), { ops: true })]);
          tear(W, PA, 1);
          await landMore(W, PA, [th('w100m', at(10), { ops: true }), th('w400m', at(10), { ops: true }), th('m25', at(25), { ops: true })]);
        } },
      { name: 'L10 the fifth run evicting the first mid-walk', lists: ['person'], only: PA,
        A: () => ({ chunks: chunk([...run('x', at(10), 420), ...span('o', 20, 25)], [300]) }),
        B: () => ({ chunks: chunk([...run('e', at(30), 405), ...run('f', at(31), 405), ...run('g', at(32), 405), ...run('h', at(33), 405)], [810]) }),
        between: async (p, W) => { if (p === 1) { const side = await walk(W, 'person', { only: PB }); if (!side.ok) W.sideFail = side.fail; } } },
      { name: 'L11 a run mostly hidden from the agent (no hidden id, no hidden count, a place as next)', lists: ['agent'],
        A: () => ({ chunks: chunk([...run('y', at(10), 450, (i) => ({ ops: i === 100 || i === 300 })), ...span('o', 20, 26, (i) => ({ ops: i % 2 === 0 }))], [250]) }) },
      { name: 'L12 the agents\' list: a run page whose rows are all filtered on the main thread (required 6)', lists: ['agent'],
        A: () => ({ chunks: chunk([...run('z', at(10), 600, (i) => ({ ops: i >= 590 })), ...span('o', 20, 24, { ops: true })], [300]) }),
        between: async (p, W) => { if (p === 1) await born(W, PA, Array.from({ length: 200 }, (_, i) => W.accts[PA].cold.get(`z${String(200 + i).padStart(3, '0')}`))); } },
      { name: 'L13 the agents\' list: its place inside a segment found torn (required 7)', lists: ['agent'],
        A: () => ({ chunks: chunk([...run('z', at(10), 600, (i) => ({ ops: i >= 590 })), ...span('o', 20, 24, { ops: true })], [200, 200]) }),
        between: (p, W) => { if (p === 1) tear(W, PA, 0); } },
    ];
    await O.runLayouts(LAYOUTS);
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  await Promise.all(stores.map((s) => s.stop().catch(() => { })));
  try { Wr.stop(); } catch { }
}
report();
