#!/usr/bin/env node
// test-channel-cold-walk-runs — B-f37d C5 (lane hub-loop-stalls, 主开发 r9640): THE WALK's ORACLE, its SECOND FOLLOW's layouts, and THE
// READER's RUN ORDERS — over the machinery of scripts/lib/cold-walk-oracle.mjs (shared with test-channel-cold-walk, each row under its ten
// seconds). FAST, in-process: the real engine and the real cold store over their writer and reader threads on a scratch folder.
//   B6 THE SECOND FOLLOW's LAYOUTS: L14 six long runs back to back all left out (a hop bound is never an end; RED the bound an end, in a
//      copy) · L15 a run segment unreadable for one page, then back (never kept short) · L16 a late page with the cursor inside a run (the
//      cursor never goes back; RED the page sent back to the run's first key, in a copy) · L17 a line that does not parse inside a run ·
//      L18 two accounts with a run at the same time · L7b the agents' cursor whose thread moves up (C4d's class: a repeat, never a gap).
//      主开发 r9765: L14p the same torn runs on the person's list (RED an empty page handing back the ask's own cursor — the stand-still's
//      own red) · L14a the hop bound over a lasting read fault: «not read now» while it lasts, never «moved» (RED today's tail place) ·
//      every layout's red FORMED only by its own failure words (a copy that threw proves nothing).
//   W THE READER's RUN ORDERS: W1 the unreadable list bounded (RED the whole list) · W2 never kept short (RED the old keep) · W3 a forget
//      overtaking a build — the reader says the build was in flight (RED kept after the forget) · W4 two asks sharing one build.
// Run: node scripts/test-channel-cold-walk-runs.mjs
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
const MC = mutantCopies('channel-cold-walk-runs', REPO);
const ROOT = scratchDir('channel-cold-walk-runs');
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
  console.log('B6 THE WALK\'s ORACLE, ITS SECOND FOLLOW (主开发 r9640): six runs left out, a segment back after a page, a late page, a line that does not parse, two accounts\' runs at one time, the agents\' moved cursor');
  {
    const O = coldWalkOracle({ REPO, ROOT, require, stores, T0, MC, ok, anchored });
    const { at, th, run, span, chunk, ALL, PA, PB, TA, block, tear, born, spoil, CDo, PERSON0, ENG_HOPEND, ENG_LATEBACK, ENG_STILL } = O;
    const LAYOUTS = [
      { name: 'L14 six long runs back to back, each read to its end with nothing to show (r9640 (2): a hop bound is never an end)', lists: ['agent'],
        // each run its own segment, every one torn before the first page (a page reads its lines, none read: torn, counted) — so each run is
        // NAMED while still live and read to its end with no row; the bound is met at the fifth
        A: () => ({ chunks: chunk([0, 1, 2, 3, 4, 5].flatMap((k) => run(`h${k}`, at(10 + k), 401)).concat(span('o', 20, 26, { ops: true })), [401, 401, 401, 401, 401, 401]) }), B: () => ({ chunks: [] }), need: ['agent'],
        between: (p, W) => { if (p === 0) for (let k = 5; k >= 0; k--) tear(W, PA, k); },   // the last first: a torn file leaves the list the next index reads
        red: { name: 'the hop bound an end', lists: ['agent'], eng: ENG_HOPEND, words: 'the walk ENDED' } },
      { name: 'L14p the same six torn runs on the person\'s list — empty pages that move on (r9765 (c): the stand-still\'s own red)', lists: ['person'], need: ['person'],
        A: () => ({ chunks: chunk([0, 1, 2, 3, 4, 5].flatMap((k) => run(`h${k}`, at(10 + k), 401)).concat(span('o', 20, 26, { ops: true })), [401, 401, 401, 401, 401, 401]) }), B: () => ({ chunks: [] }),
        between: (p, W) => { if (p === 0) for (let k = 5; k >= 0; k--) tear(W, PA, k); },
        red: { name: 'an empty page handing back the ask\'s own cursor', lists: ['person'], eng: ENG_STILL, words: 'stood still' } },
      { name: 'L15 a run\'s segment that cannot be read for one page, then back — its threads come in order (r9640 (3): never kept short)', lists: ALL, need: ALL,
        A: () => ({ chunks: chunk([...run('r', at(20), 450, (i) => ({ ops: i % 5 === 0 })), ...span('o', 30, 40, (i) => ({ ops: i % 2 === 0 }))], [200, 150]) }),
        between: (() => { const back = new Map(); return (p, W) => { if (p === 0) back.set(W, block(W, PA, 1)); if (p === 1 && back.get(W)) { back.get(W)(); back.delete(W); } }; })() },
      { name: 'L16 a late page with the cursor inside a long run — the cursor never goes back (r9640 (3))', lists: ['person'], allowStill: 1,
        A: () => ({ chunks: chunk([...run('r', at(20), 600, { ops: true }), ...span('o', 30, 34)], [300]) }), B: () => ({ chunks: [] }),
        // page 2's run read HELD past the person's wait (the store's runPage answered 300 ms late, the wait 50 ms) — a late page for sure
        between: (p, W) => { const c = W.e.store.cold; if (p === 2) { W.realRunPage = c.runPage; c.runPage = (...a) => new Promise((z) => setTimeout(() => z(W.realRunPage(...a)), 300)); CDo.PERSON_MS = 50; } if (p === 3) { c.runPage = W.realRunPage; CDo.PERSON_MS = PERSON0; } },
        red: { name: 'the late page sent back to the run\'s first key', lists: ['person'], eng: ENG_LATEBACK, words: ' where the plain order has ' } },
      { name: 'L17 a line that does not parse inside a run, before its first order (the line\'s own verdict tears its segment)', lists: ALL, need: ALL,
        A: () => ({ chunks: chunk([...run('r', at(20), 450, (i) => ({ ops: i % 5 === 0 })), ...span('o', 30, 40, (i) => ({ ops: i % 2 === 0 }))], [200, 150]) }),
        between: (p, W) => { if (p === 0) spoil(W, PA, 1, 'r200'); } },
      { name: 'L18 two accounts with a long run at the same time', lists: ALL,
        A: () => ({ chunks: chunk([...run('r', at(20), 420, (i) => ({ ops: i % 3 === 0 })), ...span('o', 30, 34, { ops: true })], [300]) }),
        B: () => ({ chunks: chunk([...run('s', at(20), 410, (i) => ({ ops: i % 4 === 0, zylo: i % 2 === 0 })), ...span('b', 25, 31, (i) => ({ ops: i % 2 === 0, zylo: true }))], [300]) }) },
      { name: 'L7b the agents\' cursor names a thread that moves up (C4d\'s own class, r9640 (5): a repeat allowed, never a gap)', lists: ['agent'], repeatOk: true,
        A: () => ({ chunks: chunk([...run('u', at(5), 600, { ops: true }), ...span('o', 10, 15, { ops: true })], [300]) }), B: () => ({ chunks: [] }),
        between: async (p, W, kind, last) => { if (p !== 2) return; const k = W.lastShown; if (!k) return; const c = W.accts[PA].cold.get(k.slice(PA.length + 1)); if (c) await born(W, PA, [{ ...c, lastAt: TA + 5000 }]); } },
    ];
    await O.runLayouts(LAYOUTS);
    // L14a (主开发 r9765 (a)): AT THE HOP BOUND WITH A LASTING READ FAULT — the place the agent's page carries is the run's last LIVE
    // line: while the fault lasts the agent is told «not read now» (the not-read class: ask again), once it ends the walk goes on to its
    // end; never «the place moved» for good. The four runs before the bound and the fifth run's first segment cannot be read while the
    // fault lasts (names that are no file: no verdict, the lines stay live — every restart meets the bound again); the fifth run's
    // second segment torn, the sixth torn. RED today's tail place (the run's last line at its time, torn or not), in a copy: «the
    // place moved» at every restart while the fault lasts.
    {
      const ST_REL = 'src/channel-cold-store.js', CH_REL = 'src/channel-store.js', EN_REL = 'src/server/channels-engine.js';
      const rd = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
      const TAIL_OLD = () => {
        const st = MC.write(ST_REL, anchored(rd(ST_REL), "    let p = X.lastLiveAt(g, Number(at));\n    if (p < 0) { p = X.seekBelow(g, Number(at)) - 1; if (p < 0 || g.A[g.T[p]] !== Number(at)) return null; }\n",
          "    const p = X.seekBelow(g, Number(at)) - 1;\n    if (p < 0 || g.A[g.T[p]] !== Number(at)) return null;\n", "today's tail place"), 'tail-old');
        const ch = MC.write(CH_REL, anchored(rd(CH_REL), "require('./channel-cold-store.js')", `require(${JSON.stringify(st)})`, 'the cold store copy'), 'tail-old');
        let en = anchored(rd(EN_REL), "const { createChannelStore, pauseDoorsOf } = require('../channel-store.js');", `const { createChannelStore, pauseDoorsOf } = require(${JSON.stringify(ch)});`, 'the channel store copy');
        en = anchored(en, "const { walkSliced, WALK_SYNC_ROWS, WALK_SLICE_MS } = require('../channel-store.js');", `const { walkSliced, WALK_SYNC_ROWS, WALK_SLICE_MS } = require(${JSON.stringify(ch)});`, 'the channel store copy (its walk)');
        return MC.load(EN_REL, en, 'tail-old');
      };
      const tailLeg = async (tag, eng) => {
        const L = { A: () => ({ chunks: chunk([0, 1, 2, 3, 4, 5].flatMap((k) => run(`h${k}`, at(10 + k), 401)).concat(span('o', 20, 26, { ops: true })), [401, 401, 401, 401, 200, 201, 401]) }), B: () => ({ chunks: [] }), ...(eng ? { eng } : {}) };
        const W = await O.world(tag, L);
        tear(W, PA, 6); tear(W, PA, 5);   // the last first: a torn file leaves the list the next index reads
        const backs = [4, 3, 2, 1, 0].map((k) => block(W, PA, k));   // a blocked name stays in the list: the indexes below hold
        const back = () => { for (const b of backs) b(); };
        const codes = [], shown = [];
        let cur = null, moved = 0, ended = false;
        for (let p = 0; p < 16 && !ended; p++) {
          if (p === 7) back();   // the fault ends
          const r = await O.pageOf(W, 'agent', cur, 100, null);
          if (r.refused) { const code = r.refused && r.refused.code; codes.push(code); if (code === 'older-place-moved') { moved++; cur = null; } continue; }
          codes.push(`page ${r.keys.length}`); shown.push(...r.keys);
          if (!r.next) ended = true; else cur = r.next;
        }
        return { codes, moved, ended, shown, want: O.setOf(W, 'agent', null).map((x) => x.key) };
      };
      const g = await tailLeg('l14a');
      const notRead = g.codes.filter((c) => c === 'archive-unreadable').length;
      ok(g.moved === 0 && notRead >= 1 && g.ended && JSON.stringify(g.shown) === JSON.stringify(g.want),
        `L14a the hop bound over a lasting read fault: «not read now» ${notRead} time(s) while it lasted, «moved» ${g.moved}; once it ended the walk listed ${g.shown.length} of ${g.want.length} to its end (${g.codes.join(', ')})`, g);
      const r = await tailLeg('l14a-red', TAIL_OLD);
      ok(r.moved >= 2 && r.codes.slice(0, 7).filter((c) => c === 'older-place-moved').length >= 2, `RED (today's tail place, in a copy): the agent told «the place moved» ${r.moved} times — at every restart while the fault lasted (${r.codes.join(', ')})`, r);
    }
  }
  console.log('W THE READER\'s RUN ORDERS (主开发 r9640): the unreadable list bounded, never kept short, a forget overtaking a build, two asks sharing one');
  {
    const WK_REL = 'src/channel-cold-worker.js', WK_TXT = fs.readFileSync(path.join(REPO, WK_REL), 'utf8');
    const TR = T0 - 86400e3, th = (i) => ({ id: `r${String(i).padStart(4, '0')}`, title: `Made-up run thread ${i}`, participants: 'userL, userW', lastAt: TR });
    const segsUnder = (dir) => fs.readdirSync(dir, { recursive: true }).map(String).filter((x) => /seg-\d+\.vsc$/.test(x)).map((x) => path.join(dir, x)).sort();
    const blocked = (f) => { fs.renameSync(f, `${f}.aside`); fs.mkdirSync(f); return () => { fs.rmdirSync(f); fs.renameSync(`${f}.aside`, f); }; };
    const storeOf = async (tag, sizes, workerPath = null, accts = [ACCT]) => {
      const dir = path.join(ROOT, tag); fs.mkdirSync(dir, { recursive: true });
      const s = CS.createColdStore({ dir, writer: Wr, log: LOG, segOf: safeSeg, ...(workerPath ? { workerPath } : {}) }).start(); stores.push(s);
      for (const a of accts) { await s.ready(a, KNOWN); let i = 0; for (const n of sizes) { await s.land(a, Array.from({ length: n }, (_, k) => th(i + k))); await s.settled(a); i += n; } }
      return { s, dir };
    };
    const walkRun = async (s, acct = ACCT) => { const keys = []; let after = null, more = true; for (let g = 0; more && g < 12; g++) { const r = await s.runPage(acct, s.genOf(acct), TR, after, 400); keys.push(...r.rows.map((x) => x.key)); after = r.lastKey; more = r.more; } return keys; };
    // W1 (1): a segment of the run that cannot be read for a while (a name that is no file: no verdict) — the page counts every one of its
    // lines, the reader hands at most one page of them; RED the whole list handed (today's answer, in a copy)
    const w1 = async (tag, wp) => { const { s, dir } = await storeOf(tag, [700, 800], wp); const back = blocked(segsUnder(dir)[1]); try { const r = await s.runPage(ACCT, s.genOf(ACCT), TR, null, 400); return { unread: r.unread, handed: r.badHanded, rows: r.rows.length, more: r.more }; } finally { back(); } };
    const g1 = await w1('w1');
    ok(g1.unread === 800 && g1.handed <= 400 && g1.rows === 400 && g1.more, `W1 a run of 1 500 whose second segment (800 lines) cannot be read: ${g1.unread} counted, ${g1.handed} handed to the main thread (at most a page of 400), ${g1.rows} rows read, more after`, g1);
    const WHOLE = MC.write(WK_REL, anchored(WK_TXT, 'bad: boundBad(g, bad, m.count), badCount: bad.length', 'bad, badCount: bad.length', 'the whole list'), 'whole-bad');
    const r1 = await w1('w1-red', WHOLE);
    ok(r1.handed === 800, `RED (the whole unreadable list handed, in a copy): ${r1.handed} lines posted to the main thread for one page`, r1);
    // W2 (3): blocked before the first order, put back after one page — the run read from its start then holds every line, in key order;
    // RED today's keep (an order with lines it could not read kept when its bytes fit, in a copy)
    const w2 = async (tag, wp) => { const { s, dir } = await storeOf(tag, [500, 500], wp); const back = blocked(segsUnder(dir)[1]); let first; try { first = await s.runPage(ACCT, s.genOf(ACCT), TR, null, 400); } finally { back(); } const keys = await walkRun(s); return { first: first.unread, keys: keys.length, inOrder: keys.every((k, i) => i === 0 || keys[i - 1] < k) }; };
    const g2 = await w2('w2');
    ok(g2.first === 500 && g2.keys === 1000 && g2.inOrder, `W2 a run's segment unreadable for its first page (${g2.first} counted), then back: the run read from its start holds ${g2.keys} of 1 000 lines, in key order`, g2);
    const KEEP = MC.write(WK_REL, anchored(WK_TXT, '  if (!bad.length && run.bytes <= m.keepBytes && !forgotten(m)) {', '  if (run.bytes <= m.keepBytes && !forgotten(m)) {', 'the old keep'), 'keep-short');
    const r2 = await w2('w2-red', KEEP);
    ok(r2.keys === 500, `RED (an order kept short, in a copy): after the segment came back the run reads ${r2.keys} of 1 000 lines`, r2);
    // W3 (smaller): a build still running when its account is forgotten keeps nothing; RED the copy that keeps after the forget
    const w3 = async (tag, wp) => {
      const { s } = await storeOf(tag, [450], wp, [ACCT, 'acct-made-up-b']);
      await s.runPage(ACCT, s.genOf(ACCT), TR, null, 400);   // one kept
      const p = s.runPage('acct-made-up-b', s.genOf('acct-made-up-b'), TR, null, 400).catch(() => null);   // a build in flight
      await new Promise((z) => setImmediate(z));   // the run's ask posted first (its slot takes a turn), then the forget overtakes its build
      const fr = await s.forgetMemory('acct-made-up-b'); await p;
      await s.runPage(ACCT, s.genOf(ACCT), TR, null, 400);   // the reader's word on what it keeps now
      const row = s.cacheCensus().find((x) => x.name === 'channel cold run orders');
      return { runs: row ? row.count : null, inFlight: fr ? fr.buildsInFlight : null };
    };
    const g3 = await w3('w3');
    ok(g3.runs === 1 && g3.inFlight >= 1, `W3 a build its account's forget overtook (the reader says ${g3.inFlight} build(s) of that account in flight at the forget): it keeps ${g3.runs} run order (the live account's only)`, g3);
    const LATEKEEP = MC.write(WK_REL, anchored(WK_TXT, '  if (!bad.length && run.bytes <= m.keepBytes && !forgotten(m)) {', '  if (!bad.length && run.bytes <= m.keepBytes) {', 'kept after the forget'), 'keep-forgotten');
    const r3 = await w3('w3-red', LATEKEEP);
    ok(r3.runs === 2 && r3.inFlight >= 1, `RED (kept after the forget, in a copy; ${r3.inFlight} build(s) in flight at the forget): ${r3.runs} run orders kept, the forgotten account's among them`, r3);
    // W4 (smaller): two asks of one run at once share ONE build — the kept bytes are one order's
    const { s: s4a } = await storeOf('w4-one', [450]); await s4a.runPage(ACCT, s4a.genOf(ACCT), TR, null, 400);
    const one = s4a.cacheCensus().find((x) => x.name === 'channel cold run orders');
    const { s: s4 } = await storeOf('w4-two', [450]); await Promise.all([s4.runPage(ACCT, s4.genOf(ACCT), TR, null, 400), s4.runPage(ACCT, s4.genOf(ACCT), TR, null, 400)]);
    const two = s4.cacheCensus().find((x) => x.name === 'channel cold run orders');
    ok(!!one && !!two && two.count === 1 && two.bytes === one.bytes && one.bytes > 0, `W4 two asks of one run at once: ${two && two.count} order kept, ${two && two.bytes} bytes (one ask alone: ${one && one.bytes})`, { one, two });
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  await Promise.all(stores.map((s) => s.stop().catch(() => { })));
  try { Wr.stop(); } catch { }
}
report();
