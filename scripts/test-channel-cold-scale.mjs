#!/usr/bin/env node
// test-channel-cold-scale — B-f37d C5 (lane hub-loop-stalls, 主开发 r9315 / r9321): THE SCALE GATE — every claim «a turn stays short»
// as a COUNT read through a seam at two small sizes TEN TIMES APART: equal is green; each red is today's code as a copy, whose count grows
// ten times. Never a clock, never a size, nothing of a real mailbox, no load. FAST, in-process: the pure index (src/channel-cold-index.js),
// and the real cold store over the real writer thread and its reader thread on a scratch folder (made-up threads only).
//   B1 (unit B (i)) THE LIVE-ONLY ORDER: the page's candidates come by the live bitmap — a shadowed or dead run is jumped, never walked.
//      The newest nine tenths of an archive shadowed and the next twentieth dead: the first page's words read, and a page whose cursor
//      stands inside the shadowed run, at 2 000 and at 20 000 threads (three levels of the bitmap both: a level is 32 times the one below)
//      — equal. RED: today's walk (a copy counting each place it steps
//      over) — ten times as many.
//   B2 (unit B (i)) THE STORE's ROADS REACH THE BITMAP: the store's shadow (the road a hot birth's net takes) and a merge's new
//      generation — the store's first page at 1 200 and 12 000 threads (three levels of the bitmap both, the first live place past the first top word's
//      span in both — the climb's own length is the same): equal words read, the first live thread first. (No red of its own:
//      B1's is the bound's; this leg says the store's roads go through it.)
//   B3 (unit B (ii), 主开发 r9406) THE TIE RUN's CAP: one page over a run of ONE time reads the same lines at 2 000 and 20 000 threads —
//      the run never listed (its order kept on the reader thread, a census row), two pages in key order. RED: today's tie-complete
//      candidates (a copy) — the whole run read for one page.
//   B4 (unit B (ii)) A WALK OVER A LONG RUN: the person's list (pages of 50) and the agents' list (pages of 200) over a run of 1 000
//      threads of one time with two hot threads at that time: every thread once, in order, the walk ends — a slower page, never a
//      wrong or a cut one.
//   C1 (unit C (iii), 主开发 r9321) THE MAIN THREAD NEVER WALKS A GENERATION: a landing's swap at 500 and at 5 000 threads walks no
//      ord of the generation on the main thread (its counts and its segments' times come with it from the reader; the counts kept equal a
//      full count). RED: today's swap (the generation counted on the main thread) — n ords.
//   C1d (r9765 (d)) THE KEPT COUNTS AFTER A PAGE TEAR: a plain segment, then one holding shadowed lines — each equal to a full count.
//      RED the tear's move without its shadowed term, in a copy.
//   C2 (unit C (iv)) THE AGENTS JUDGE IN SLICES: the agents' list over two archived accounts gives the loop back every 400 lines judged
//      (the count is bounded by the known accounts × 200; the slice holds at any count). RED: today's judge — every line in one turn.
//   C2b (unit C (iv)) A THREAD MADE HOT WHILE A SLICE GIVES THE TURN BACK: born hot inside the judge's turn, its hot row stands and its
//      older line leaves — once on the page (a correctness leg for the slices' own window). RED: the slices without the older line's
//      second look (a copy) — the thread twice.
//   C2g (r9765 (g)) THE GRANT WINDOW: a grant taken away inside the judge's given-back turn — the page's rows judged once more after
//      the last slice: none of that account listed, none counted in «more». RED the follow's base (no second judging), in a copy.
//   C2o (r9765 (f)) THE OWN KEYS GROUPED ONCE AN ASK: the agent's own keys counted through the grants module's seam (its create) — one
//      more archived account walks no more of them. RED today's walk (every own key for each account), in a copy.
//   C4 (unit C, r9321) THE START's KICK: the first screen over two archived accounts kicks no read; a page of one account kicks that one.
//      RED: today's first screen — every archive kicked before anybody asked.
//   D1 (unit D, r9321) THE TWO JOURNAL LINES: a merge says its rows, its ms and the generation's size; the next start's build says the
//      threads, segments, bytes read, its ms, the shadow pass and the arrays' sum against the ceiling; a store never started says nothing.
//      RED: today's store (no line) in a copy — a presence red.
//   D2 (unit D) THE CENSUS ROWS of the ten lines' line 7: the reader's segment, the tail, the kept searches, an agent's pages — each with
//      its bound (the format's maxima) and an enforcer its file defines; the hub's memory census asks the engine's coldCensus.
//   A1 (unit A1, r9321) THE READER's SORTS IN SLICES: the build and a merge give the turn back every slice — the most moves between two
//      turns under one bound at 10 000 and 100 000 threads, the generations equal to the one-step ones (RED: one step in a copy — ten
//      times as many); a keyed read posted while a merge sorts is answered before the merge ends (RED: today's merge in one step).
// Run: node scripts/test-channel-cold-scale.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const MC = mutantCopies('channel-cold-scale', REPO);
const ROOT = scratchDir('channel-cold-scale');
const IX_REL = 'src/channel-cold-index.js', STORE_REL = 'src/channel-cold-store.js';
const IX_SRC = fs.readFileSync(path.join(REPO, IX_REL), 'utf8');
const X = require(path.join(REPO, IX_REL));
const CS = require(path.join(REPO, STORE_REL));
const SW = require(path.join(REPO, 'src/store-writer.js'));
const { safeSeg } = require(path.join(REPO, 'src/channel-store.js'));
const Wr = SW.create({ log: { warn() { }, log() { }, error() { } } });
const LOG = { warn() { }, log() { }, error() { } };
const T0 = 1700000000000, ACCT = 'acct-made-up', KNOWN = { owner: '00000000000000c1', linkedAt: 0 };
// r13179 (the speed law r13177): A SETUP's LANDINGS SETTLE ONCE A GROUP OF AT MOST THREE, and once at the end — the store refuses a
// fourth unmerged landing by name (OWED_MERGE_MAX 4), its merges chain in order, so the generation a leg reads is the same. Never used
// where a leg counts merges or visits (D1, C1d, C1's measured landing, A1b's armed merge: they keep their own land-then-settle)
const landAll = async (s, n, mk) => { let k = 0; for (let i = 0; i < n; i += 2048) { await s.land(ACCT, Array.from({ length: Math.min(2048, n - i) }, (_, j) => mk(i + j))); if (++k % 3 === 0) await s.settled(ACCT); } await s.settled(ACCT); };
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
/** words read (or places stepped over, by today's walk) for the first page and for a page whose cursor stands in the shadowed run */
function pages(Xm, n) {
  const { ix, firstLive } = indexOf(Xm, n, 0.9, 0.05);
  ix.meter.hops = 0;
  const p1 = Xm.pageCandidates(ix, null, 50);
  const first = ix.meter.hops;
  ix.meter.hops = 0;
  const p2 = Xm.pageCandidates(ix, { lastAt: T0 - 7 * 1000, key: '' }, 50);   // a cursor at the seventh newest thread — shadowed
  return { first, inside: ix.meter.hops, p1First: p1[0], p1Len: p1.length, p2First: p2[0], firstLive };
}

try {
  console.log('B1 THE LIVE-ONLY ORDER (unit B (i)): the page\'s candidates jump a shadowed or dead run — the same words read at ten times the size');
  {
    const a = pages(X, 2000), b = pages(X, 20000);
    ok(a.first === b.first && a.inside === b.inside && a.first <= 60 && a.p1First === a.firstLive && b.p1First === b.firstLive && a.p1Len === 50 && a.p2First === a.firstLive,
      `the first page reads ${a.first} words at 2 000 threads and ${b.first} at 20 000; a cursor inside the shadowed run ${a.inside} and ${b.inside} — the first live thread first (${a.p1First}, ${b.p1First})`, { a, b });
    const TODAY = 'function pageCandidates(ix, before, n, cap = Infinity) {\n  const { A, T } = ix, out = [];\n  let i = 0;\n  if (before) {\n    const at = Number(before.lastAt);\n    i = seek(ix, at);\n'
      + '    for (; i < ix.n && A[T[i]] === at; i++) { ix.meter.hops++; if (live(ix, T[i])) out.push(T[i]); }\n  }\n  let taken = 0, edge = null;\n  for (; i < ix.n; i++) {\n    const ord = T[i];\n    ix.meter.hops++;\n'
      + '    if (!live(ix, ord)) continue;\n    if (taken >= n && A[ord] !== edge) break;\n    out.push(ord); taken++; edge = A[ord];\n  }\n  return out;\n}\n\n';
    const now = IX_SRC.slice(IX_SRC.indexOf('function pageCandidates(ix, before, n, cap = Infinity) {'), IX_SRC.indexOf('/** The floor count:'));
    const XR = MC.load(IX_REL, anchored(IX_SRC, now, TODAY, "today's walk, its places counted"), 'walk');
    const ra = pages(XR, 2000), rb = pages(XR, 20000);
    ok(rb.first >= 9 * ra.first && rb.inside >= 9 * ra.inside && ra.p1First === ra.firstLive, `RED (today's walk, in a copy): the first page steps over ${ra.first} places at 2 000 threads and ${rb.first} at 20 000; inside the run ${ra.inside} and ${rb.inside}`, { ra, rb });
    ok(X.liveBytes(20000) * 8 < 20000 * 2 && X.bytesOf(indexOf(X, 2000, 0, 0).ix) === X.BYTES_PER_THREAD * 2000 + X.liveBytes(2000), `the live bitmap's bytes: ${X.liveBytes(2000)} for 2 000 threads, ${X.liveBytes(20000)} for 20 000 (under 2 bits a thread), in the generation's bytes`);
  }

  console.log('B2 THE STORE\'s ROADS REACH THE BITMAP (unit B (i)): its shadow and a merge\'s new generation — the same words read at ten times the size');
  {
    const th = (i) => ({ id: `c${i}`, title: `Made-up thread ${i}`, participants: 'userL, userW', lastAt: T0 - i * 1000 });
    const leg = async (n) => {
      const dir = path.join(ROOT, `store-${n}`);
      fs.mkdirSync(dir, { recursive: true });
      const s = CS.createColdStore({ dir, writer: Wr, log: LOG, segOf: safeSeg }).start();
      stores.push(s);
      await s.ready(ACCT, KNOWN);
      await landAll(s, n, th);
      const h = Math.floor(n * 0.9);
      for (let i = 0; i < h; i++) s.shadow(ACCT, `c${i}`);   // the road a hot birth's net takes (channel-store: cold.shadow at a birth)
      const gen = s.genOf(ACCT);
      gen.meter.hops = 0;
      const c = s.candidates(ACCT, null, 20);
      return { hops: gen.meter.hops, firstAt: c && c.ords.length ? c.ords[0].lastAt : null, want: T0 - h * 1000, n: c ? c.ords.length : 0 };
    };
    const a = await leg(1200), b = await leg(12000);
    ok(a.hops === b.hops && a.firstAt === a.want && b.firstAt === b.want && a.n === 20 && b.n === 20,
      `the store's first page reads ${a.hops} words at 1 200 threads and ${b.hops} at 12 000 (nine tenths shadowed by the store's own road), the first live thread first`, { a, b });
  }
  console.log('B3 THE TIE RUN\'s CAP (unit B (ii), 主开发 r9406): one page over a run of one time reads the same lines at ten times the run — its order the reader\'s');
  {
    const rt = (i) => ({ id: `r${String(i).padStart(6, '0')}`, title: `Made-up run thread ${i}`, participants: 'userL, userW', lastAt: T0 });
    const leg = async (tag, n, mod = CS) => {
      const dir = path.join(ROOT, tag);
      fs.mkdirSync(dir, { recursive: true });
      const s = mod.createColdStore({ dir, writer: Wr, log: LOG, segOf: safeSeg }).start();
      stores.push(s);
      await s.ready(ACCT, KNOWN);
      await landAll(s, n, rt);
      const c = s.candidates(ACCT, null, 50);
      if (c.run && !c.ords.length) {
        const p1 = await s.runPage(ACCT, c.gen, c.run.at, null, 50), p2 = await s.runPage(ACCT, c.gen, c.run.at, p1.lastKey, 50);
        const keys = [...p1.rows, ...p2.rows].map((x) => x.key), sorted = keys.slice().sort();
        return { lines: p1.rows.length + p1.unread, run: true, inOrder: JSON.stringify(keys) === JSON.stringify(sorted) && keys[0] === `${ACCT}/r000000` && keys.length === 100 && new Set(keys).size === 100, more: p1.more && p2.more, row: s.cacheCensus().find((r) => r.name === 'channel cold run orders') };
      }
      const r = await s.linesAt(ACCT, c.gen, c.ords.map((o) => o.ord));
      return { lines: r.rows.length + r.unread, run: false };
    };
    const a = await leg('run-2k', 2000), b = await leg('run-20k', 20000);
    ok(a.run && b.run && a.lines === 50 && b.lines === 50 && a.inOrder && b.inOrder && a.more && b.more,
      `a run of one time: the first page reads ${a.lines} lines at 2 000 threads and ${b.lines} at 20 000 — two pages in key order, each line once, more after (the order kept on the reader thread)`, { a, b });
    ok(b.row && b.row.count >= 1 && b.row.bytes > 0 && b.row.bytes <= b.row.ceiling, `the census row of the run orders the reader keeps: ${b.row && b.row.count} runs, ${b.row && b.row.bytes} bytes of ${b.row && b.row.ceiling}`, b.row);
    const STORE_SRC = fs.readFileSync(path.join(REPO, STORE_REL), 'utf8');
    const NOCAP = MC.load(STORE_REL, anchored(STORE_SRC, '    const ords = X.pageCandidates(gen, before, n, RUN_CAP);', '    const ords = X.pageCandidates(gen, before, n);', "today's tie-complete candidates"), 'no-run-cap');
    const ra = await leg('run-2k-red', 2000, NOCAP), rb = await leg('run-20k-red', 20000, NOCAP);
    ok(!ra.run && rb.lines >= 9 * ra.lines, `RED (today's tie-complete candidates, in a copy): one page reads ${ra.lines} lines at 2 000 and ${rb.lines} at 20 000 — the whole run`, { ra, rb });
  }

  console.log('B4 A WALK OVER A LONG RUN (unit B (ii)): the person\'s list and the agents\' list — every thread once, in order, the walk ends; a slower page, never a wrong or a cut one');
  {
    const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
    const CD = require(path.join(REPO, 'src/server/channels-cold-doors.js'));
    const A = 'fake-poll', quiet = { log() {}, warn() {}, error() {}, info() {} };
    const RUN = 1000, TR = T0 - 86400e3;
    const archive = [...Array.from({ length: RUN }, (_, i) => ({ id: `r${String(i).padStart(5, '0')}`, title: `Made-up run thread ${i}`, participants: 'userL, userW', lastAt: TR })),
      ...Array.from({ length: 30 }, (_, i) => ({ id: `o${i}`, title: `Made-up older thread ${i}`, participants: 'userL, userW', lastAt: TR - (i + 1) * 1000 }))];
    const hot = [{ id: 'hot_a', lastAt: TR }, { id: 'hot_b', lastAt: TR }, { id: 'hot_n', lastAt: TR + 5000 }];   // two hot threads AT the run's time, one newer
    const e = ENG.create({ dataDir: path.join(ROOT, 'walk'), env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, now: () => T0, log: quiet, censusTimer: () => ({ cancel() {} }), liveSessions: () => [] });
    stores.push({ stop: async () => { try { await e.stop?.(); } catch { } try { await e.store.cold.stop(); } catch { } } });
    const rec = () => e.adapterRecords().adapters.find((r) => r.id === A);
    await e.store.adapters.update(() => { const r = rec(); r.identity = { email: 'userl@example.invalid' }; r.linkedAt = T0; });
    e.store.cold.start();
    await e.store.cold.ready(A, { owner: CD.ownerOf(rec()), linkedAt: T0 });
    for (let i = 0; i < archive.length; i += 500) { await e.store.cold.land(A, archive.slice(i, i + 500)); await e.store.cold.settled(A); }
    await e.store.adapters.update(() => { rec().archive = { next: Math.ceil(archive.length / 500), rows: archive.length }; });
    await e.coldDoors.coldReady(rec());
    await e.store.index.update(() => { for (const h of hot) Object.assign(e.store.index.entry(A, h.id), { vendorId: h.id, kind: 'thread', title: `Made-up hot ${h.id}`, participants: 'userL, userW', named: true, listedAt: T0 - 1, lastAt: h.lastAt }); });
    const want = [...hot.map((h) => ({ key: `${A}/${h.id}`, lastAt: h.lastAt })), ...archive.map((x) => ({ key: `${A}/${x.id}`, lastAt: x.lastAt }))]
      .sort((p, q) => (q.lastAt - p.lastAt) || (p.key < q.key ? -1 : p.key > q.key ? 1 : 0)).map((x) => x.key);
    const person = [];
    let before = null, pages = 0, failed = null;
    for (; pages < 80; pages++) {
      const a = { view: 'all', limit: 50, ...(before ? { before } : {}) };
      const h = e.rows(a), s = e.rowsCold(a, h), r = s == null ? h : s.answer ? s.answer : await e.rowsMerged(s.plan);
      if (!r || !r.ok) { failed = r; break; }
      person.push(...r.rows.map((x) => x.key));
      before = r.next;
      if (!before) { pages++; break; }
    }
    ok(!failed && !before && JSON.stringify(person) === JSON.stringify(want), `the person's list over a run of ${RUN} threads of one time (two hot threads at that time too), pages of 50: ${pages} pages, ${person.length} rows, every thread once, in order, the walk ends`, failed || { got: person.length, want: want.length, firstDiff: person.findIndex((k, i) => k !== want[i]) });
    const AG = { kind: 'agent', id: 'agent-1', name: 'Worker', groups: [], msgLevelFor: () => 'none' };
    await e.setGrain(A, { kind: 'account' }, { access: [{ principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, authority: 'draft' }] });
    const agent = [];
    let next = null, apages = 0, afail = null;
    for (; apages < 40; apages++) {
      const r = await e.listColdFor(AG, next ? { before: next } : {});
      if (!r || !r.ok) { afail = r; break; }
      agent.push(...r.conversations.filter((c) => c.level !== 'requestable').map((c) => c.key));
      next = r.next;
      if (!next) { apages++; break; }
    }
    ok(!afail && !next && JSON.stringify(agent) === JSON.stringify(want), `the agents' list over the same run, pages of 200: ${apages} pages, ${agent.length} rows, every thread once, in order, the walk ends`, afail || { got: agent.length, firstDiff: agent.findIndex((k, i) => k !== want[i]) });
  }

  console.log('C1 THE MAIN THREAD NEVER WALKS A GENERATION (unit C (iii)): a swap visits no generation at ten times the size — its counts come from the reader');
  {
    const th = (i) => ({ id: `c${i}`, title: `Made-up thread ${i}`, participants: 'userL, userW', lastAt: T0 - i * 1000 });
    const leg = async (tag, n, mod = CS) => {
      const dir = path.join(ROOT, tag);
      fs.mkdirSync(dir, { recursive: true });
      const s = mod.createColdStore({ dir, writer: Wr, log: LOG, segOf: safeSeg }).start();
      stores.push(s);
      await s.ready(ACCT, KNOWN);
      await landAll(s, n, th);
      for (let i = 0; i < 10; i++) s.shadow(ACCT, `c${i}`);
      const realCounts = X.counts;
      let visits = 0;
      X.counts = (ix) => { visits += ix ? ix.n : 0; return realCounts(ix); };   // the walk the main thread would make, counted
      try { await s.land(ACCT, Array.from({ length: 7 }, (_, k) => th(n + k))); await s.settled(ACCT); } finally { X.counts = realCounts; }
      const k = s.counts(ACCT), truth = realCounts(s.genOf(ACCT));
      return { visits, kept: k, truth, segT: !!s.genOf(ACCT).segT };
    };
    const a = await leg('swap-500', 500), b = await leg('swap-5k', 5000);   // two sizes ten apart, small: the row's ten seconds (r9321 (3))
    const same = (r) => JSON.stringify(r.kept) === JSON.stringify(r.truth);
    ok(a.visits === 0 && b.visits === 0 && same(a) && same(b) && a.segT && b.segT && b.kept.live === 5000 + 7 - 10 && b.kept.shadowed === 10,
      `a landing's swap at 500 and at 5 000 threads: ${a.visits} and ${b.visits} ords walked on the main thread; the counts it keeps equal a full count (${JSON.stringify(b.kept)}); the segments' times came with the generation`, { a, b });
    const STORE_SRC = fs.readFileSync(path.join(REPO, STORE_REL), 'utf8');
    const OLD = MC.load(STORE_REL, anchored(STORE_SRC, '    A.kept = kept;\n', '    A.kept = X.counts(gen);\n', "today's swap: the generation counted on the main thread"), 'swap-recount');
    const ra = await leg('swap-500-red', 500, OLD), rb = await leg('swap-5k-red', 5000, OLD);
    ok(rb.visits >= 9 * ra.visits && ra.visits >= 500, `RED (today's swap, in a copy): ${ra.visits} ords walked at 500 threads and ${rb.visits} at 5 000`, { ra: ra.visits, rb: rb.visits });
  }

  console.log('C1d THE KEPT COUNTS AFTER A PAGE TEAR (r9765 (d)): a segment a page finds torn — one holding shadowed lines too — moves the counts as a full count says');
  {
    const F = require(path.join(REPO, 'src/channel-cold-format.js'));
    const th = (i) => ({ id: `d${i}`, title: `Made-up thread ${i}`, participants: 'userL, userW', lastAt: T0 - i * 1000 });
    const leg = async (tag, mod = CS) => {
      const dir = path.join(ROOT, tag);
      fs.mkdirSync(dir, { recursive: true });
      const s = mod.createColdStore({ dir, writer: Wr, log: LOG, segOf: safeSeg }).start();
      stores.push(s);
      await s.ready(ACCT, KNOWN);
      for (let b = 0; b < 3; b++) { await s.land(ACCT, Array.from({ length: 100 }, (_, k) => th(b * 100 + k))); await s.settled(ACCT); }   // three segments of 100
      for (let i = 100; i < 110; i++) s.shadow(ACCT, `d${i}`);   // ten lines of the second segment shadowed (their threads hot)
      // a page reads one live line of the segment holding thread `id`, its file gone: the page's own tear (linesAt → tearAt)
      const pageTear = async (id) => {
        const g = s.genOf(ACCT), pr = F.printOf(ACCT, id);
        let o = -1; for (let i = 0; i < g.n; i++) if (g.H[i] === pr) { o = i; break; }
        const t = o < 0 ? null : g.table.find((x) => o >= x.first && o < x.first + x.rows);
        if (!t) throw new Error(`no line of ${id}`);
        const f = fs.readdirSync(dir, { recursive: true }).map(String).find((x) => path.basename(x) === `seg-${String(t.seg).padStart(6, '0')}.vsc`);
        fs.rmSync(path.join(dir, f));
        const r = await s.linesAt(ACCT, g, [o]);
        return { unread: r.unread, kept: s.counts(ACCT), truth: X.counts(s.genOf(ACCT)) };
      };
      const plain = await pageTear('d250');   // a segment with no shadowed line
      const shadowed = await pageTear('d150');   // the segment holding the ten shadowed lines
      return { plain, shadowed };
    };
    const same = (x) => JSON.stringify(x.kept) === JSON.stringify(x.truth);
    const g = await leg('tear-counts');
    ok(g.plain.unread === 1 && same(g.plain) && g.shadowed.unread === 1 && same(g.shadowed) && g.shadowed.kept.shadowed === 0 && g.shadowed.kept.live === 100,
      `a page's tear of a plain segment: kept ${JSON.stringify(g.plain.kept)} = a full count; then of the segment holding 10 shadowed lines: kept ${JSON.stringify(g.shadowed.kept)} = a full count ${JSON.stringify(g.shadowed.truth)}`, g);
    const STORE_SRC = fs.readFileSync(path.join(REPO, STORE_REL), 'utf8');
    const NOSH = MC.load(STORE_REL, anchored(STORE_SRC, '  const moveDead = (kept, d) => { if (!kept || !d) return; kept.live -= d.live; kept.shadowed -= d.shadowed; kept.dead += d.live + d.shadowed; };\n',
      '  const moveDead = (kept, d) => { if (!kept || !d) return; kept.live -= d.live; kept.dead += d.live; };\n', 'the shadowed term'), 'no-shadowed-term');
    const r = await leg('tear-counts-red', NOSH);
    ok(same(r.plain) && !same(r.shadowed) && r.shadowed.kept.shadowed === 10,
      `RED (the tear's move without its shadowed term, in a copy): the plain tear still equal, the shadowed one kept ${JSON.stringify(r.shadowed.kept)} where a full count says ${JSON.stringify(r.shadowed.truth)}`, r);
  }

  /** an engine over its own folder, both fake accounts archived (landed by the store's own land(), the record says so) — nobody has asked */
  const ENG_REL = 'src/server/channels-engine.js', ENG_SRC = fs.readFileSync(path.join(REPO, ENG_REL), 'utf8');
  const CD = require(path.join(REPO, 'src/server/channels-cold-doors.js'));
  const quietE = { log() {}, warn() {}, error() {}, info() {} };
  async function engineWorld(tag, per = 300, eng = null, ids = ['fake-poll', 'fake-push']) {
    const E = eng || require(path.join(REPO, ENG_REL));
    const e = E.create({ dataDir: path.join(ROOT, tag), env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, now: () => T0, log: quietE, censusTimer: () => ({ cancel() {} }), liveSessions: () => [] });
    stores.push({ stop: async () => { try { await e.stop?.(); } catch { } try { await e.store.cold.stop(); } catch { } } });
    e.store.cold.start();
    for (const id of ids) {
      const rec = () => e.adapterRecords().adapters.find((r) => r.id === id);
      await e.store.adapters.update(() => { const r = rec(); r.identity = { email: `${id}@example.invalid` }; r.linkedAt = T0; });
      await e.store.cold.ready(id, { owner: CD.ownerOf(rec()), linkedAt: T0 });
      await e.store.cold.land(id, Array.from({ length: per }, (_, i) => ({ id: `${id}-a${i}`, title: `Made-up archived thread ${i}`, participants: 'userL, userW', lastAt: T0 - 86400e3 - i * 1000 })));
      await e.store.cold.settled(id);
      await e.store.adapters.update(() => { rec().archive = { next: 1, rows: per }; });
    }
    return { e, ids, rec: (id) => e.adapterRecords().adapters.find((r) => r.id === id) };
  }

  console.log('C2 THE AGENTS JUDGE IN SLICES (unit C (iv)): the older lines of every known account never judged in one turn');
  {
    const AG = { kind: 'agent', id: 'agent-1', name: 'Worker', groups: [], msgLevelFor: () => 'none' }, SPEC = { kind: 'agent', id: 'agent-1', name: 'Worker' };
    const leg = async (tag, eng) => {
      const w = await engineWorld(tag, 300, eng);
      for (const id of w.ids) { await w.e.setGrain(id, { kind: 'account' }, { access: [{ principal: SPEC, authority: 'draft' }] }); await w.e.coldDoors.coldReady(w.rec(id)); }
      const m = w.e.coldAgentMeter, j0 = m.judged, t0 = m.judgeTurns;
      const r = await w.e.listColdFor(AG, {});
      return { ok: r.ok, rows: r.conversations.length, judged: m.judged - j0, turns: m.judgeTurns - t0 };
    };
    const g = await leg('judge');
    ok(g.ok && g.judged === 400 && g.turns === Math.floor(g.judged / 400) && g.rows === 200,
      `two archived accounts, 200 older lines each: ${g.judged} judged, the loop given back ${g.turns} time(s) — never more than 400 a turn (the bound holds at any number of known accounts: a turn every 400)`, g);
    const NOSLICE = MC.write('src/server/channels-access.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/channels-access.js'), 'utf8'), "        if (++judged % JUDGE_SLICE === 0) { if (CA.meter) CA.meter.judgeTurns++; await new Promise((z) => setImmediate(z)); }   // C5 unit C: a turn between slices\n", "        ++judged;\n", "today's judge: every line in one turn"), 'no-slice');
    const r = await leg('judge-red', MC.load(ENG_REL, anchored(ENG_SRC, "const ChannelsAccess = require('./channels-access.js');", `const ChannelsAccess = require(${JSON.stringify(NOSLICE)});`, 'the access copy'), 'no-slice-eng'));
    ok(r.judged === 400 && r.turns === 0, `RED (today's judge, in a copy): ${r.judged} lines judged in one turn (${r.turns} given back)`, r);
  }

  console.log('C2b A THREAD MADE HOT WHILE A SLICE GIVES THE TURN BACK (unit C (iv)): its hot row stands, its older line leaves — once on the page');
  {
    const AG = { kind: 'agent', id: 'agent-1', name: 'Worker', groups: [], msgLevelFor: () => 'none' }, SPEC = { kind: 'agent', id: 'agent-1', name: 'Worker' };
    const A = 'fake-poll', ID = 'fake-poll-a0', HOT_TITLE = 'Made-up hot a0', OLD_TITLE = 'Made-up archived thread 0';
    const leg = async (tag, eng) => {
      const w = await engineWorld(tag, 300, eng);
      for (const id of w.ids) { await w.e.setGrain(id, { kind: 'account' }, { access: [{ principal: SPEC, authority: 'draft' }] }); await w.e.coldDoors.coldReady(w.rec(id)); }
      const m = w.e.coldAgentMeter;
      let turns = m.judgeTurns, born = null;
      // the slice's own turn: the newest older line of the first account (judged in the first slice) is born hot by the index's product
      // door, its time the line's own — inside the turn the judge gives back, never after it
      Object.defineProperty(m, 'judgeTurns', { configurable: true, enumerable: true, get: () => turns, set: (v) => {
        turns = v;
        if (!born) born = w.e.store.index.update(() => { Object.assign(w.e.store.index.entry(A, ID), { vendorId: ID, kind: 'thread', title: HOT_TITLE, participants: 'userL, userW', named: true, listedAt: T0 - 1, lastAt: T0 - 86400e3 }); });
      } });
      const r = await w.e.listColdFor(AG, {});
      await born;
      const mine = (r.conversations || []).filter((x) => x.adapterId === A && (x.title === HOT_TITLE || x.title === OLD_TITLE)).map((x) => (x.older ? 'older' : 'hot'));
      return { ok: r.ok, born: !!born, rows: (r.conversations || []).length, mine };
    };
    const g = await leg('judge-hot');
    ok(g.ok && g.born && JSON.stringify(g.mine) === '["hot"]',
      `a thread made hot inside the judge's given-back turn: on the page ${g.mine.length} time(s) (${g.mine.join(', ') || 'never'}) — its hot row, never its older line beside it`, g);
    const NOREFILTER = MC.write('src/server/channels-access.js', anchored(fs.readFileSync(path.join(REPO, 'src/server/channels-access.js'), 'utf8'), "    { const liveNow = store.index.live(); for (const L of [vis, req]) { let w = 0; for (const c of L) if (!hasOwnKey(liveNow, c.en.key)) L[w++] = c; L.length = w; } }   // C5 unit C: a thread made hot while a slice gave the turn back — its hot row (the page just taken) stands, its older line leaves\n", '', "the slices without the older line's second look"), 'no-refilter');
    const r = await leg('judge-hot-red', MC.load(ENG_REL, anchored(ENG_SRC, "const ChannelsAccess = require('./channels-access.js');", `const ChannelsAccess = require(${JSON.stringify(NOREFILTER)});`, 'the access copy'), 'no-refilter-eng'));
    ok(r.born && r.mine.length === 2, `RED (the slices without the second look, in a copy): the thread on the page ${r.mine.length} times (${r.mine.join(', ')})`, r);
  }

  console.log('C2g THE GRANT WINDOW (r9765 (g)): a grant taken away while the judge gives the turn back — the page judged once more; a hidden row never listed, never counted');
  {
    const AG = { kind: 'agent', id: 'agent-1', name: 'Worker', groups: [], msgLevelFor: () => 'none' }, SPEC = { kind: 'agent', id: 'agent-1', name: 'Worker' };
    const B = 'fake-push';
    const leg = async (tag, eng) => {
      const w = await engineWorld(tag, 300, eng);
      for (const id of w.ids) {
        await w.e.setAgentDirectory(id, { groups: false, singles: false });   // no directory: a thread with no grant is HIDDEN from the agent
        await w.e.setGrain(id, { kind: 'account' }, { access: [{ principal: SPEC, authority: 'draft' }] }); await w.e.coldDoors.coldReady(w.rec(id));
      }
      const m = w.e.coldAgentMeter;
      let turns = m.judgeTurns, revoked = null;
      // the slice's own turn: the second account's grant taken away by its product door (setGrain) — inside the turn the judge gives back,
      // after that account's older lines were judged visible
      Object.defineProperty(m, 'judgeTurns', { configurable: true, enumerable: true, get: () => turns, set: (v) => {
        turns = v;
        if (!revoked) revoked = w.e.setGrain(B, { kind: 'account' }, { access: [] });
      } });
      const r = await w.e.listColdFor(AG, {});
      const rv = await revoked;
      const rows = r.conversations || [];
      return { ok: r.ok, revoked: !!(rv && rv.ok), rows: rows.length, mine: rows.filter((x) => x.adapterId === B).length, requestable: rows.filter((x) => x.level === 'requestable').length, more: Number(r.more) || 0 };
    };
    const g = await leg('grant-window');
    ok(g.ok && g.revoked && g.mine === 0 && g.requestable === 0 && g.rows > 0 && g.rows + g.more <= 300,
      `a grant taken away inside the judge's given-back turn: ${g.mine} rows of that account on the page (${g.rows} of the other), none requestable; «more» ${g.more} counts only what the agent may still see`, g);
    const ACC_TXT = fs.readFileSync(path.join(REPO, 'src/server/channels-access.js'), 'utf8');
    const START = "    // C5 unit C's follow (主开发 r9765 (g)): THE GRANT WINDOW the slices open", END = '      vis.length = 0; vis.push(...v2); req.length = 0; req.push(...q2);\n    }\n';
    const BLOCK = ACC_TXT.slice(ACC_TXT.indexOf(START), ACC_TXT.indexOf(END) + END.length);
    const NOREJUDGE = MC.write('src/server/channels-access.js', anchored(ACC_TXT, BLOCK, '', 'the second judging after the last slice'), 'no-rejudge');
    const r = await leg('grant-window-red', MC.load(ENG_REL, anchored(ENG_SRC, "const ChannelsAccess = require('./channels-access.js');", `const ChannelsAccess = require(${JSON.stringify(NOREJUDGE)});`, 'the access copy'), 'no-rejudge-eng'));
    ok(r.revoked && r.mine > 0, `RED (the follow's base: no second judging after the last slice, in a copy): ${r.mine} rows of the account whose grant was taken away still on the agent's page`, r);
  }

  console.log('C2o THE OWN KEYS GROUPED ONCE AN ASK (r9765 (f)): one more archived account walks no more of the agent\'s own keys — counted through the grants module');
  {
    const AG = { kind: 'agent', id: 'agent-1', name: 'Worker', groups: [], msgLevelFor: () => 'none' }, SPEC = { kind: 'agent', id: 'agent-1', name: 'Worker' };
    const OWN = 20, S3 = 'fake-scan';
    // THE SEAM: the engine makes its grants rows through the module's own create (ChannelsGrants.create, read at the engine's create) —
    // its own-keys set handed back through a view that counts every key a walk takes from it
    const CGm = require(path.join(REPO, 'src/server/channels-grants.js'));
    let walked = 0;
    const counting = (set) => new Proxy(set, { get(t, k) {
      if (k === Symbol.iterator) return function* () { for (const x of t) { walked++; yield x; } };
      const v = Reflect.get(t, k, t); return typeof v === 'function' ? v.bind(t) : v;
    } });
    const leg = async (tag, eng, ids) => {
      const realCreate = CGm.create;
      CGm.create = (...a) => { const cg = realCreate(...a); const own = cg.ownConversationKeys; cg.ownConversationKeys = () => counting(own()); return cg; };
      let w;
      try { w = await engineWorld(tag, 50, eng, ids); } finally { CGm.create = realCreate; }
      for (const id of ids) await w.e.setAgentDirectory(id, { groups: false, singles: false });   // the archived accounts tell the agent nothing: knowsOlder walks its own keys
      // the agent's own rows: OWN conversations of a third account (hot, by the index's door), each granted by its product door
      await w.e.store.index.update(() => { for (let i = 0; i < OWN; i++) Object.assign(w.e.store.index.entry(S3, `own-${i}`), { title: `Made-up own thread ${i}`, named: true, listedAt: T0 - 1, lastAt: T0 - 5000 - i }); });
      for (let i = 0; i < OWN; i++) { const g = await w.e.setGrain(S3, { kind: 'conversation', convId: `own-${i}` }, { access: [{ principal: SPEC, authority: 'draft' }] }); if (!g || !g.ok) throw new Error(`own grant ${i}: ${JSON.stringify(g)}`); }
      for (const id of ids) await w.e.coldDoors.coldReady(w.rec(id));
      const w0 = walked;
      const r = await w.e.listColdFor(AG, {});
      return { ok: r.ok, walked: walked - w0 };
    };
    const g1 = await leg('own-1', null, ['fake-poll']), g2 = await leg('own-2', null, ['fake-poll', 'fake-push']);
    ok(g1.ok && g2.ok && g2.walked === g1.walked && g1.walked > 0,
      `the agent's ${OWN} own keys walked ${g1.walked} times over one archived account, ${g2.walked} over two — the grouping walks them once an ask, whatever the number of accounts`, { g1, g2 });
    const ACC_TXT = fs.readFileSync(path.join(REPO, 'src/server/channels-access.js'), 'utf8');
    const ONEACCT = MC.write('src/server/channels-access.js', anchored(ACC_TXT, '      if (!knowsOlder(ctx, rec, view, reachOf, ownBy, ruleMay, { all, ownOf })) continue;   // r9231 (2): never read, never named\n',
      '      if (!knowsOlder(ctx, rec, view, reachOf, ownBy, ruleMay, { all })) continue;   // today\'s: every own key walked for each account\n', "today's own keys, walked for each account"), 'own-ungrouped');
    const EN1 = MC.load(ENG_REL, anchored(ENG_SRC, "const ChannelsAccess = require('./channels-access.js');", `const ChannelsAccess = require(${JSON.stringify(ONEACCT)});`, 'the access copy'), 'own-ungrouped-eng');
    const r1 = await leg('own-1-red', EN1, ['fake-poll']), r2 = await leg('own-2-red', EN1, ['fake-poll', 'fake-push']);
    ok(r2.walked - r1.walked >= OWN, `RED (today's own keys, every one walked for each archived account, in a copy): ${r1.walked} over one account, ${r2.walked} over two — ${r2.walked - r1.walked} more keys for the second`, { r1, r2 });
  }

  console.log('C4 THE START\'s KICK (unit C, r9321): the first screen builds no archive; a page builds only the account it asks for');
  {
    const leg = async (tag, eng) => {
      const w = await engineWorld(tag, 50, eng);
      let kicks = 0;
      const real = w.e.coldDoors.coldReady;
      w.e.coldDoors.coldReady = (...x) => { kicks++; return real(...x); };
      w.e.digest({ scope: 'first' });
      const afterScreen = { kicks, states: w.ids.map((id) => w.e.coldDoors.coldState(w.rec(id)).state) };
      const a = { view: 'all', adapter: 'fake-poll', limit: 20 };
      w.e.rowsCold(a, w.e.rows(a));
      const afterPage = { kicks, states: w.ids.map((id) => w.e.coldDoors.coldState(w.rec(id)).state) };
      return { afterScreen, afterPage };
    };
    const g = await leg('kick');
    ok(g.afterScreen.kicks === 0 && g.afterScreen.states.every((s) => s === 'unread') && g.afterPage.kicks === 1 && g.afterPage.states[1] === 'unread',
      `the first screen over two archived accounts kicks ${g.afterScreen.kicks} reads (both «${g.afterScreen.states.join('», «')}»); a page of one account kicks ${g.afterPage.kicks} — the other still «${g.afterPage.states[1]}»`, g);
    const r = await leg('kick-red', MC.load(ENG_REL, anchored(ENG_SRC, '  function coldSeenState(cd, rec) {\n', '  function coldSeenState(cd, rec) {\n    return coldListState(cd, rec);   // today\'s first screen: it kicks\n', "today's first screen"), 'screen-kicks'));
    ok(r.afterScreen.kicks >= 2, `RED (today's first screen, in a copy): the digest kicks ${r.afterScreen.kicks} archives' reads before anybody asked`, r);
  }

  console.log('D1 THE TWO JOURNAL LINES (unit D, 主开发 r9321): one line at an account\'s ready and one at a merge — the hub\'s own words, dark until the switch');
  {
    const th = (i) => ({ id: `d${i}`, title: `Made-up thread ${i}`, participants: 'userL, userW', lastAt: T0 - i * 1000 });
    const leg = async (tag, mod = CS) => {
      const said = [], log = { log: (l) => said.push(String(l)), warn() {}, error() {} };
      const dir = path.join(ROOT, tag); fs.mkdirSync(dir, { recursive: true });
      const s1 = mod.createColdStore({ dir, writer: Wr, log, segOf: safeSeg }).start(); stores.push(s1);
      await s1.ready(ACCT, KNOWN);   // a new archive: nothing built, nothing said
      await s1.land(ACCT, Array.from({ length: 300 }, (_, i) => th(i))); await s1.settled(ACCT);
      await s1.land(ACCT, Array.from({ length: 200 }, (_, i) => th(300 + i))); await s1.settled(ACCT);
      const merged = said.filter((l) => /a cold archive merged a landing/.test(l));
      const s2 = mod.createColdStore({ dir, writer: Wr, log, segOf: safeSeg }).start(); stores.push(s2);
      await s2.ready(ACCT, KNOWN);   // the next start BUILDS the archive of two segments: the ready line
      const ready = said.filter((l) => /a cold archive is ready/.test(l));
      const dark = [], s3 = mod.createColdStore({ dir: path.join(ROOT, `${tag}-dark`), writer: Wr, log: { log: (l) => dark.push(l), warn() {}, error() {} }, segOf: safeSeg }); stores.push(s3);
      let refused = null;
      try { await s3.ready(ACCT, KNOWN); } catch (e) { refused = e && e.code; }   // never started: the switch off
      return { merged, ready, dark: dark.length, refused };
    };
    const g = await leg('journal');
    ok(g.merged.length === 2 && /merged a landing: acct-made-up — 200 threads in \d+ ms; its generation now 500 threads in 2 segments$/.test(g.merged[1])
      && g.ready.length === 1 && /is ready: acct-made-up — 500 threads in 2 segments, \d+ bytes read, built in \d+ ms; 0 hot keys shadowed in \d+ ms; the arrays' sum [\d.]+ of \d+ MB$/.test(g.ready[0]) && g.dark === 0 && !!g.refused,
      `D1 a merge says «${g.merged[1]}»; the next start's build says «${g.ready[0]}»; a store never started says nothing (${g.dark} lines, its ready refused «${g.refused}»)`, g);
    const QUIET = MC.load(STORE_REL, anchored(fs.readFileSync(path.join(REPO, STORE_REL), 'utf8'), '  const note = (line) => { try { (log.info || log.log || console.log).call(log, line); } catch { } };\n', '  const note = () => { };\n', "today's store: no line"), 'no-lines');
    const r = await leg('journal-red', QUIET);
    ok(r.ready.length === 0 && r.merged.length === 0, `RED (today's store, in a copy — a presence red, no count to grow): ${r.ready.length} ready lines, ${r.merged.length} merge lines`, r);
  }

  console.log('D2 THE CENSUS ROWS (unit D, the ten lines\' line 7): the reader\'s segment and the tail, the kept searches and an agent\'s pages — each with its bound, the format\'s maxima the worst case, and what enforces it; the hub asks them');
  {
    const SRC = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
    const defined = (q) => { const m = /^(src\/[\w./-]+\.js)#([\w$]+)$/.exec(String(q)); if (!m) return false; return new RegExp(`(?:function\\s+${m[2]}\\b|\\b${m[2]}\\s*=\\s*(?:function|\\())`).test(SRC(m[1])); };
    const th = (i) => ({ id: `q${i}`, title: `Made-up thread ${i}`, participants: 'userL, userW', lastAt: T0 - i * 1000 });
    const dir = path.join(ROOT, 'census'); fs.mkdirSync(dir, { recursive: true });
    const s = CS.createColdStore({ dir, writer: Wr, log: LOG, segOf: safeSeg }).start(); stores.push(s);
    await s.ready(ACCT, KNOWN);
    await s.land(ACCT, Array.from({ length: 300 }, (_, i) => th(i))); await s.settled(ACCT);
    await s.land(ACCT, Array.from({ length: 200 }, (_, i) => th(300 + i))); await s.settled(ACCT);
    const files = fs.readdirSync(dir, { recursive: true }).map(String).filter((x) => /seg-\d+\.vsc$/.test(x)).map((x) => fs.statSync(path.join(dir, x)).size);
    const rows = s.cacheCensus(), seg = rows.find((x) => x.name === 'channel cold reader segment'), tail = rows.find((x) => x.name === 'channel cold tail');
    const w = await engineWorld('census-eng', 30);
    const erows = w.e.coldCensus(), kept = erows.find((x) => x.name === 'channel cold kept scans'), ag = erows.find((x) => x.name === 'channel cold agent pages');
    const four = [seg, tail, kept, ag], bad = four.filter((x) => !(x && x.ceiling > 0 && x.enforced && x.enforced.by.length && x.enforced.by.every(defined)));
    const wired = /ch\.coldCensus\(\)/.test(SRC('server.js'));
    ok(!bad.length && seg.bytes === Math.max(...files) && seg.count === files.length && tail.count === 0 && seg.ceiling > Math.max(...files) && erows.some((x) => x.name === 'channel cold arrays') && wired,
      `D2 the reader's segment ${seg && seg.bytes} bytes of ${seg && seg.ceiling} (the largest of ${files.length}), the tail ${tail && tail.count} (all merged), the kept searches ${kept && kept.count}, an agent's pages bound ${ag && ag.ceiling} — each enforced by a function its file defines; the hub's census asks the engine (server.js)`, { bad: bad.map((x) => x && x.name), wired });
  }
  console.log('A1 THE READER\'s SORTS IN SLICES (unit A1, 主开发 r9321; its follow r10203): the most moves between two turns at most one slice at 10 000 and 100 000 threads (sizes no divisor of the slice, the dead rule in them), the generation equal to the one-step one, the empty edges; a keyed read posted during a merge answered before it ends');
  {
    const turnOf = () => new Promise((z) => setImmediate(z));
    // made-up columns out of the ords' order: prints scrambled, THE LAST QUARTER's TWICE (thread i ≥ 3n/4 shares its print with thread
    // i − 3n/4, in an older segment: the dead rule marks that copy, in the build and in the merge — r10203 (3)); times scrambled, three
    // threads a time (ties). Segments of 2 000 rows, no
    // divisor of the slice (r10203 (1)): at 100 000 threads a merge's old generation (98 000) leaves 16 080 moves over its whole slices —
    // the place where A1's own form passed its bound (a whole sort after a remainder)
    const segsOf = (n) => { const segs = []; for (let s = 0, i = 0; i < n; s++) { const rows = Math.min(2000, n - i), prints = [], lastAts = [], ends = [0]; for (let k = 0; k < rows; k++, i++) { prints.push(1000 + ((i * 7919) % (n - Math.floor(n / 4)))); lastAts.push(T0 - ((i * 104729) % Math.max(1, Math.floor(n / 3))) * 1000); ends.push((k + 1) * 100); } segs.push({ seg: s + 1, rows, prints, lastAts, ends }); } return segs; };
    const eq = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
    const sameGen = (x, y) => eq(x.K, y.K) && eq(x.T, y.T) && eq(x.F, y.F) && JSON.stringify(x.kept0) === JSON.stringify(y.kept0) && JSON.stringify(x.segT) === JSON.stringify(y.segT) && x.L.length === y.L.length && x.L.every((w, k) => eq(w, y.L[k]));
    // a leg WHOLE (the one-step forms beside it, the generations compared) or by the METER only (a red's count: r10203's follow keeps the
    // row under the tier — the reds read their counts, the greens read the equality)
    const leg = async (Xm, n, whole = true) => {
      const segs = segsOf(n), last = segs.pop();   // the last segment merged in after the build
      const mb = { maxStep: 0, turns: 0 }, mm = { maxStep: 0, turns: 0 };
      const as = await Xm.fromSegmentsAsync(segs, undefined, turnOf, mb), asM = await Xm.mergeAsync(as, last, undefined, turnOf, mm);
      const out = { build: mb.maxStep, buildTurns: mb.turns, merge: mm.maxStep, mergeTurns: mm.turns, dead: as.kept0.dead, deadM: asM.kept0.dead };
      if (whole) { const sync = X.fromSegments(segs), syncM = X.merge(sync, last); Object.assign(out, { same: sameGen(sync, as), mergeSame: sameGen(syncM, asM) }); Object.defineProperty(out, 'old', { value: { gen: sync, last } }); }
      return out;
    };
    // r10203 (1): THE BOUND IS ONE SLICE — every step one move an element, a native run begun only where it fits
    const CAP = X.SORT_SLICE, a = await leg(X, 10000), b = await leg(X, 100000);
    ok(a.same && b.same && a.mergeSame && b.mergeSame && a.build <= CAP && b.build <= CAP && a.merge <= CAP && b.merge <= CAP && a.dead > 0 && b.dead > 0 && a.deadM > a.dead && b.deadM > b.dead,
      `A1a the build and a merge in slices: the most moves between two turns ${a.build} / ${a.merge} at 10 000 threads and ${b.build} / ${b.merge} at 100 000 (the bound ${CAP}: one slice); the generations equal the one-step ones at both, the dead rule in them (${a.dead} / ${a.deadM} and ${b.dead} / ${b.deadM} copies dead)`, { a, b });
    // RED (A1's own form, in a copy — a build's segment copied as one step, a merge's new rows copied, ordered and natively sorted as one
    // step after the old generation's remainder): the step passes the slice at 100 000 threads (and A1's stated SORT_SLICE + RUN0 too)
    const A1FORM = MC.load(IX_REL, anchored(anchored(anchored(IX_SRC,
      '    for (let i = 0; i < g.rows; i++, ord++) { H[ord] = g.prints[i]; A[ord] = g.lastAts[i]; O[ord] = g.ends[i]; if (++s.moves >= SORT_SLICE) await s.flush(); }   // r10203: one move a row\n',
      '    for (let i = 0; i < g.rows; i++, ord++) { H[ord] = g.prints[i]; A[ord] = g.lastAts[i]; O[ord] = g.ends[i]; }\n    s.moves += g.rows; if (s.moves >= SORT_SLICE) await s.flush();\n', "A1's build: a segment as one step"),
      '  for (let i = 0; i < g.rows; i++) { H[n0 + i] = g.prints[i]; A[n0 + i] = g.lastAts[i]; O[n0 + i] = g.ends[i]; if (++s.moves >= SORT_SLICE) await s.flush(); }\n',
      '  for (let i = 0; i < g.rows; i++) { H[n0 + i] = g.prints[i]; A[n0 + i] = g.lastAts[i]; O[n0 + i] = g.ends[i]; }\n', "A1's merge: the new rows copied uncounted"),
      '  for (let i = 0; i < g.rows; i++) { kn[i] = n0 + i; tn[i] = n0 + i; if (++s.moves >= SORT_SLICE) await s.flush(); }\n  await sortSliced(kn, byPrint, s); await sortSliced(tn, byTime, s);',
      '  for (let i = 0; i < g.rows; i++) { kn[i] = n0 + i; tn[i] = n0 + i; }\n  kn.sort(byPrint); tn.sort(byTime); s.moves += 2 * g.rows;', "A1's merge: two native sorts after the remainder"), 'a1-form');
    // the readers' two scenes, by the meter only: nine segments of 2 000 rows built (the ninth's copy passes the slice); a 2 000-row landing
    // merged onto the green leg's own 98 000-thread generation (16 080 moves over its whole slices, then the new run's two native sorts)
    const fm = { maxStep: 0, turns: 0 }, fmm = { maxStep: 0, turns: 0 };
    await A1FORM.fromSegmentsAsync(segsOf(18000), undefined, turnOf, fm);
    await A1FORM.mergeAsync(b.old.gen, b.old.last, undefined, turnOf, fmm);
    const fb = { build: fm.maxStep, merge: fmm.maxStep };
    ok(fb.build > CAP && fb.merge > X.SORT_SLICE + X.RUN0, `RED (A1's own form, in a copy): a build of nine 2 000-row segments steps ${fb.build} moves at once; a 2 000-row landing merged onto 98 000 old threads ${fb.merge} — past the slice (${CAP}) and past A1's stated ${X.SORT_SLICE + X.RUN0}`, fb);
    const XR = MC.load(IX_REL, anchored(IX_SRC, 'const SORT_SLICE = 16384, RUN0 = 1024;', 'const SORT_SLICE = Infinity, RUN0 = 1024;', "today's one step"), 'one-step');
    const ra = await leg(XR, 10000, false), rb = await leg(XR, 100000, false);
    // (a merge's moves grow with the old generation; the new segment's own part stays: about nine and a half times at ten times the threads)
    ok(rb.build >= 10 * ra.build && rb.merge >= 8 * ra.merge, `RED (one step, as today's derive, in a copy): the build ${ra.build} moves at 10 000 threads and ${rb.build} at 100 000 without a turn; a merge ${ra.merge} and ${rb.merge}`, { ra, rb });
    { // A1c (r10203 (4)): an EMPTY segment in a build and as a merge's landing, and a merge into an EMPTY generation — each equal to the one-step form
      const seg = (s, rows, base) => ({ seg: s, rows, prints: Array.from({ length: rows }, (_, k) => base + k), lastAts: Array.from({ length: rows }, (_, k) => T0 - (base + k) * 1000), ends: Array.from({ length: rows + 1 }, (_, k) => k * 100) });
      const segs = [seg(1, 3, 10), seg(2, 0, 0), seg(3, 2, 10)];   // the third's two prints repeat the first's: the dead rule across the empty one
      const b1 = X.fromSegments(segs), b2 = await X.fromSegmentsAsync(segs, undefined, turnOf);
      const m1 = X.merge(b1, seg(4, 0, 0)), m2 = await X.mergeAsync(b2, seg(4, 0, 0), undefined, turnOf);
      const z1 = X.merge(X.empty(), seg(1, 4, 50)), z2 = await X.mergeAsync(X.empty(), seg(1, 4, 50), undefined, turnOf);
      const e1 = X.merge(X.empty(), seg(1, 0, 0)), e2 = await X.mergeAsync(X.empty(), seg(1, 0, 0), undefined, turnOf);
      const got = { build: sameGen(b1, b2), mergeEmpty: sameGen(m1, m2), intoEmpty: sameGen(z1, z2), emptyIntoEmpty: sameGen(e1, e2), n: [b2.n, m2.n, z2.n, e2.n], dead: b2.kept0.dead, tables: [m2.table.length, z2.table.length, e2.table.length] };
      ok(got.build && got.mergeEmpty && got.intoEmpty && got.emptyIntoEmpty && JSON.stringify(got.n) === '[5,5,4,0]' && got.dead === 2 && JSON.stringify(got.tables) === '[4,1,1]',
        `A1c the empty edges equal the one-step forms: a build over an empty segment, an empty landing merged, a merge into an empty generation, an empty one into an empty one (${JSON.stringify(got)})`, got);
    }
    // A1b THE ORDER OF ANSWERS: a keyed read posted when the merge says its sorting began is answered BEFORE the merge ends (the window
    // held by the stall placed at the merge's first turn — r13179: the store's old 30 ms a slice is gone, the ORDER judged, never a clock);
    // RED a reader that merges in one step
    const th = (i) => ({ id: `m${i}`, title: `Made-up thread ${i}`, participants: 'userL, userW', lastAt: T0 - i * 1000 });
    const WK_TXT = fs.readFileSync(path.join(REPO, 'src/channel-cold-worker.js'), 'utf8');
    // A1b BY ORDER (主开发 r9798's form: a red judged against a copy that can tell — never a margin of time). The read of the gate
    // 2fa5d1a98-20261207140135-both: the copy's red read «read, then merge» in UTC — the merge's mark came after the store's settle (its
    // own awaits) and the read had to arrive while the merge sorted. Now: ONE STALL PLACED in both copies of the thread — once the store
    // asks (a mark file), the merge's FIRST TURN waits until a keyed read has been ANSWERED; the copy says «read-answered» on the merge's
    // own call, the product says «merge-sorted» right after its sort — two messages of one thread on one port, in their order. The sliced
    // merge gives its turn: the read is answered inside it. The one-step merge has no turn: it sorts whole, then the read is read.
    const ARM = path.join(ROOT, 'a1-order-arm');
    const stalled = (src, tag) => MC.write('src/channel-cold-worker.js', anchored(anchored(anchored(src,
      'const sliceTurn = (m) => () => { beat(m);', 'let __stall = null, __lift = null, __mergeId = null;\nconst sliceTurn = (m) => async () => { if (__stall) { const p = __stall; __stall = null; await p; } beat(m);', 'a stall at the first turn'),
      "    parentPort.postMessage({ id: m.id, step: 'merge-sorting' });\n", `    parentPort.postMessage({ id: m.id, step: 'merge-sorting' });\n    if (require('fs').existsSync(${JSON.stringify(ARM)})) { __mergeId = m.id; __stall = new Promise((z) => { __lift = z; }); }\n`, 'armed at the sorting'),
      '  if (KEYED.has(m.op)) { run(m).then((r) => answer(m.id, r), (e) => failed(m.id, e)); return; }',
      "  if (KEYED.has(m.op)) { run(m).then((r) => { answer(m.id, r); if (__lift) { const z = __lift; __lift = null; parentPort.postMessage({ id: __mergeId, step: 'read-answered' }); z(); } }, (e) => failed(m.id, e)); return; }", 'the read answered, the stall lifted'), tag);
    const order = async (tag, workerPath) => {
      const dir = path.join(ROOT, tag); fs.mkdirSync(dir, { recursive: true });
      const seen = [];
      let armed = false, readP = null, s = null;
      s = CS.createColdStore({ dir, writer: Wr, log: LOG, segOf: safeSeg, workerPath,   // r13179: no fixed 30 ms a slice — the ORDER is the stall's (below), never a clock's
        onStep: (name) => {
          if (!armed) return;
          // the read marked once, by the first of its two marks: the thread's step on the merge's call (inside the merge), or the
          // read's own answer (after the merge's call ended, its step has no call to ride)
          if (name === 'merge-sorting' && !readP) readP = s.lookup(ACCT, 'm5').then(() => { if (!seen.includes('read')) seen.push('read'); }, () => seen.push('read refused'));
          if (name === 'read-answered' && !seen.includes('read')) seen.push('read');
          if (name === 'merge-sorted') seen.push('merge');
        } }).start();
      stores.push(s);
      await s.ready(ACCT, KNOWN);
      await landAll(s, 20000, th);
      armed = true; fs.writeFileSync(ARM, '');
      try { await s.land(ACCT, Array.from({ length: 2048 }, (_, k) => th(20000 + k))); await s.settled(ACCT); if (readP) await readP; } finally { fs.rmSync(ARM, { force: true }); }
      return seen;
    };
    const g = await order('a1-order', stalled(WK_TXT, 'merge-sliced-stall'));
    ok(JSON.stringify(g) === '["read","merge"]', `A1b a keyed read posted while a merge of 20 000 threads sorts: answered INSIDE the merge's own turn — ${g.join(', then ')} (the thread's own order)`, g);
    const ONE = stalled(anchored(WK_TXT, '    const gen = await X.mergeAsync(m.gen, r.g, X.sharedAlloc, sliceTurn(m));\n', '    const gen = X.merge(m.gen, r.g, X.sharedAlloc);\n', "today's merge in one step"), 'merge-one-step');
    const rg = await order('a1-order-red', ONE);
    ok(JSON.stringify(rg) === '["merge","read"]', `RED (today's merge in one step, in a copy — the same stall placed): it sorts whole, then the read — ${rg.join(', then ')}`, rg);
  }
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  await Promise.all(stores.map((s) => s.stop().catch(() => { })));
  try { Wr.stop(); } catch { }
}
report();
