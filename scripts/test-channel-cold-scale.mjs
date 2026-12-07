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
//   B0 (主开发 r9483) THE BITMAP's BORDERS: 0, 1, 32, 33, 1 024, 1 025 and 32 768 threads with random shadow and dead marks and a word
//      cleared whole — the summary bits true at every level, every page equal to a plain walk.
//   B5 (主开发 r9483) THE WALK's ORACLE: a table of made-up layouts (a long run under a page's candidates, two runs back to back, runs
//      of 400 and 401, a cursor on a run's last key and on a key no longer there, hot ids before / inside / after a run's, a thread
//      shadowed, a segment dead, new mail and a merge between two pages, the fifth run evicting the first, lines that cannot be read
//      inside a run, a run mostly hidden from the agent) — the person's list, the agents' list (part of the threads hidden) and the
//      label search beside a scan of a second account, each walked page by page to its end against the plain order of what is there
//      now: every thread once, in order, to the end, the unread ones counted. Its red: unit B's own tip (4fcdf92ec), read once.
//   C1 (unit C (iii), 主开发 r9321) THE MAIN THREAD NEVER WALKS A GENERATION: a landing's swap at 500 and at 5 000 threads walks no
//      ord of the generation on the main thread (its counts and its segments' times come with it from the reader; the counts kept equal a
//      full count). RED: today's swap (the generation counted on the main thread) — n ords.
//   C2 (unit C (iv)) THE AGENTS JUDGE IN SLICES: the agents' list over two archived accounts gives the loop back every 400 lines judged
//      (the count is bounded by the known accounts × 200; the slice holds at any count). RED: today's judge — every line in one turn.
//   C2b (unit C (iv)) A THREAD MADE HOT WHILE A SLICE GIVES THE TURN BACK: born hot inside the judge's turn, its hot row stands and its
//      older line leaves — once on the page (a correctness leg for the slices' own window). RED: the slices without the older line's
//      second look (a copy) — the thread twice.
//   C4 (unit C, r9321) THE START's KICK: the first screen over two archived accounts kicks no read; a page of one account kicks that one.
//      RED: today's first screen — every archive kicked before anybody asked.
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
      for (let i = 0; i < n; i += 2048) { await s.land(ACCT, Array.from({ length: Math.min(2048, n - i) }, (_, k) => th(i + k))); await s.settled(ACCT); }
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
      for (let i = 0; i < n; i += 2048) { await s.land(ACCT, Array.from({ length: Math.min(2048, n - i) }, (_, k) => rt(i + k))); await s.settled(ACCT); }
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
    const ENGo = require(path.join(REPO, 'src/server/channels-engine.js'));
    const CDo = require(path.join(REPO, 'src/server/channels-cold-doors.js'));
    const quietO = { log() {}, warn() {}, error() {}, info() {} };
    const PA = 'fake-poll', PB = 'fake-push', SPECO = { kind: 'agent', id: 'agent-1', name: 'Worker' }, AGO = { ...SPECO, groups: [], msgLevelFor: () => 'none' };
    const TA = T0 - 86400e3, at = (k) => TA - k * 1000;
    const opt = (o, i) => (typeof o === 'function' ? o(i) : o);
    const th = (id, t, { ops = false, zylo = true } = {}) => ({ id, title: `${ops ? 'Ops ' : ''}${zylo ? 'Zylo ' : ''}made-up thread ${id}`, participants: 'userL, userW', lastAt: t });
    const run = (p, t, n, o = {}) => Array.from({ length: n }, (_, i) => th(`${p}${String(i).padStart(3, '0')}`, t, opt(o, i)));
    const span = (p, k0, k1, o = {}) => Array.from({ length: k1 - k0 }, (_, i) => th(`${p}${k0 + i}`, at(k0 + i), opt(o, i)));
    const chunk = (xs, sizes = []) => { const out = []; let i = 0; for (const s of sizes) { out.push(xs.slice(i, i + s)); i += s; } if (i < xs.length) out.push(xs.slice(i)); return out.filter((c) => c.length); };
    const cmp = (p, q) => (q.lastAt - p.lastAt) || (p.key < q.key ? -1 : p.key > q.key ? 1 : 0);
    const after = (x, c) => !c || x.lastAt < c.lastAt || (x.lastAt === c.lastAt && x.key > c.key);
    const KIND = { person: () => true, agent: (x) => /\bOps\b/.test(x.title), search: (x) => x.acct === PA || /zylo/i.test(x.title) };
    const B_DEFAULT = () => ({ chunks: [span('b', 0, 60, (i) => ({ ops: i % 4 === 0, zylo: i % 2 === 0 }))] });
    /** a hot thread born by the index's own door (the birth net shadows a cold copy of the same id) */
    const born = async (W, id, xs) => {
      await W.e.store.index.update(() => { for (const x of xs) Object.assign(W.e.store.index.entry(id, x.id), { vendorId: x.id, kind: 'thread', title: x.title, participants: 'userL, userW', named: true, listedAt: T0 - 1, lastAt: x.lastAt }); });
      for (const x of xs) W.accts[id].hot.set(x.id, x);
    };
    const segFileOf = (W, id, k) => {
      const base = path.join(ROOT, `walk-${W.tag}`);
      for (const rel of fs.readdirSync(base, { recursive: true })) {
        const p = path.join(base, String(rel));
        if (path.basename(p) === 'cold' && String(rel).split(path.sep).includes(id) && fs.statSync(p).isDirectory()) return path.join(p, fs.readdirSync(p).filter((x) => /^seg-\d+\.vsc$/.test(x)).sort()[k]);
      }
      return null;
    };
    /** a segment's file gone (its threads torn: out of every page once a page meets it — the model drops them now) */
    const tear = (W, id, k) => { fs.rmSync(segFileOf(W, id, k)); for (const t of W.accts[id].chunks[k]) W.accts[id].gone.add(t.id); };
    /** a segment that cannot be read for a while (a name that is no file — no verdict on its bytes); the returned call puts it back */
    const block = (W, id, k) => { const f = segFileOf(W, id, k); fs.renameSync(f, `${f}.aside`); fs.mkdirSync(f); return () => { fs.rmdirSync(f); fs.renameSync(`${f}.aside`, f); }; };
    /** one more landing (a new segment, merged: a new generation) */
    const landMore = async (W, id, xs) => {
      const m = W.accts[id];
      await W.e.store.cold.land(id, xs); await W.e.store.cold.settled(id);
      for (const t of xs) m.cold.set(t.id, t);
      m.chunks.push(xs);
      await W.e.store.adapters.update(() => { m.rec().archive = { next: m.chunks.length, rows: m.cold.size }; });
    };
    async function world(tag, L) {
      const e = ENGo.create({ dataDir: path.join(ROOT, `walk-${tag}`), env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, now: () => T0, log: quietO, censusTimer: () => ({ cancel() {} }), liveSessions: () => [] });
      stores.push({ stop: async () => { try { await e.stop?.(); } catch { } try { await e.store.cold.stop(); } catch { } } });
      e.store.cold.start();
      const W = { e, tag, accts: {} };
      for (const id of [PA, PB]) {
        const spec = (id === PA ? L.A() : (L.B || B_DEFAULT)()), rec = () => e.adapterRecords().adapters.find((r) => r.id === id);
        await e.store.adapters.update(() => { const r = rec(); r.identity = { email: `${id}@example.invalid` }; r.linkedAt = T0; if (id === PA) r.label = 'Zylo Mail'; });
        const m = W.accts[id] = { cold: new Map(), hot: new Map(), gone: new Set(), chunks: [...spec.chunks], rec };
        if (spec.chunks.length) {
          await e.store.cold.ready(id, { owner: CDo.ownerOf(rec()), linkedAt: T0 });
          for (const c of spec.chunks) { await e.store.cold.land(id, c); await e.store.cold.settled(id); for (const t of c) m.cold.set(t.id, t); }
          await e.store.adapters.update(() => { rec().archive = { next: spec.chunks.length, rows: m.cold.size }; });
          await e.coldDoors.coldReady(rec());
        }
        if (spec.hot) await born(W, id, spec.hot);
        await e.setAgentDirectory(id, { groups: false, singles: false });
        await e.setGrain(id, { kind: 'pattern' }, { pattern: { match: 'any', rules: [{ kind: 'title', value: 'Ops' }] }, access: [{ principal: SPECO, authority: 'draft' }] });
      }
      return W;
    }
    const setOf = (W, kind, only) => {
      const out = [];
      for (const [acct, m] of Object.entries(W.accts)) {
        if (only && acct !== only) continue;
        for (const [id, h] of m.hot) out.push({ key: `${acct}/${id}`, lastAt: h.lastAt, title: h.title, acct });
        for (const [id, c] of m.cold) if (!m.hot.has(id) && !m.gone.has(id)) out.push({ key: `${acct}/${id}`, lastAt: c.lastAt, title: c.title, acct });
      }
      return out.filter(KIND[kind]).sort(cmp);
    };
    async function pageOf(W, kind, cur, limit, only) {
      const e = W.e;
      if (kind === 'agent') {
        const r = await e.listColdFor(AGO, cur ? { before: cur } : {});
        if (!r || !r.ok) return { refused: r };
        return { keys: r.conversations.filter((c) => c.level !== 'requestable').map((c) => c.key), requestable: r.conversations.filter((c) => c.level === 'requestable').length, unread: r.archive && r.archive.unread ? 1 : 0, next: r.next || null, more: Number(r.more) || 0 };
      }
      const a = { view: 'all', limit, ...(only ? { adapter: only } : {}), ...(kind === 'search' ? { q: 'zylo', who: `w-${W.tag}`, older: 'wait' } : {}), ...(cur ? { before: cur } : {}) };
      const h = e.rows(a), s = e.rowsCold(a, h);
      const r = s == null ? h : s.answer ? s.answer : s.plan ? await e.rowsMerged(s.plan) : await e.rowsMerged(s);
      if (!r || !r.ok) return { refused: r };
      return { keys: r.rows.map((x) => x.key), unread: kind === 'search' ? Number(r.archive && r.archive.parts) || 0 : Number(r.archive && r.archive.unread) || 0, next: r.next || null };
    }
    /** THE ORACLE: before each page the plain order of what is there NOW after the last row shown; the page must be its prefix; the walk
     *  ends exactly when nothing is left — a mutation between two pages (`between`) changes what is there */
    async function walk(W, kind, { limit = 100, between = null, only = null, max = 80 } = {}) {
      const shown = [];
      let cur = null, last = null, unread = 0, empty = 0;
      for (let p = 0; p < max; p++) {
        if (between) await between(p, W, kind, last);
        const exp = setOf(W, kind, only).filter((x) => after(x, last));
        let r;
        let bound = null;
        try { r = await Promise.race([pageOf(W, kind, cur, limit, only), new Promise((z) => { bound = setTimeout(() => z({ hung: true }), 60000); if (bound.unref) bound.unref(); })]); } catch (e) { return { fail: `page ${p} threw: ${e && e.message}`, shown, unread }; } finally { clearTimeout(bound); }
        if (r.hung) return { fail: `page ${p} did not answer in 60 s (cursor ${JSON.stringify(cur)})`, shown, unread };
        if (r.refused) return { fail: `page ${p} refused: ${JSON.stringify(r.refused).slice(0, 160)}`, shown, unread };
        if (r.requestable) return { fail: `page ${p}: ${r.requestable} requestable rows (a withheld thread named)`, shown, unread };
        for (let i = 0; i < r.keys.length; i++) if (!exp[i] || r.keys[i] !== exp[i].key) return { fail: `page ${p} row ${i}: «${r.keys[i]}» where the plain order has «${exp[i] ? exp[i].key : 'nothing'}» (${shown.length} rows before it)`, shown, unread };
        if (kind === 'agent' && r.more > exp.length - r.keys.length) return { fail: `page ${p}: more ${r.more} past the ${exp.length - r.keys.length} threads it may see (a hidden count)`, shown, unread };
        shown.push(...r.keys); unread += r.unread;
        if (r.keys.length) last = exp[r.keys.length - 1]; else empty++;
        if (!r.next) return exp.length === r.keys.length ? { ok: true, shown, pages: p + 1, unread, empty } : { fail: `the walk ENDED on page ${p} with ${exp.length - r.keys.length} threads never listed (the first «${exp[r.keys.length].key}»)`, shown, unread };
        cur = r.next;
      }
      return { fail: `no end in ${max} pages`, shown, unread };
    }
    const ALL = ['person', 'agent', 'search'];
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
    const say = (L, kind, r) => {
      const needU = (L.need || []).includes(kind);
      ok(!!r.ok && (!needU || r.unread > 0), `${L.name} — the ${kind === 'person' ? 'person\'s list' : kind === 'agent' ? 'agents\' list (part of the threads hidden)' : 'label search beside a scan of a second account'}: ${r.ok ? `${r.shown.length} rows in ${r.pages} pages (${r.empty} empty), every thread once, in order, to the end${needU ? `; ${r.unread} unread counted` : ''} — ${r.ms} ms` : `${r.fail} — ${r.ms} ms`}`,
        r.ok && needU && !(r.unread > 0) ? { unread: r.unread, why: 'lines that could not be read went by without a count' } : r.ok ? undefined : { fail: r.fail, rows: (r.shown || []).length, unread: r.unread });
    };
    // each layout and list its own line, said as it ends (a walk that throws is its own red, never the suite's end)
    for (const [li, L] of LAYOUTS.entries()) {
      const mut = !!L.between;
      let shared = null;
      for (const kind of L.lists) {
        let r;
        const t0 = Date.now();
        try {
          const W = mut || !shared ? await world(`${li}-${kind}`, L) : shared;
          if (!mut) shared = W;
          r = await walk(W, kind, { between: L.between || null, only: L.only || null });
          if (W.sideFail) r = { fail: `the side walk over the second account's runs: ${W.sideFail}`, shown: r.shown || [], unread: r.unread };
        } catch (e) { r = { fail: `it threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' · ') : e}`, shown: [], unread: 0 }; }
        r.ms = Date.now() - t0;
        say(L, kind, r);
      }
    }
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
      for (let i = 0; i < n; i += 2048) { await s.land(ACCT, Array.from({ length: Math.min(2048, n - i) }, (_, k) => th(i + k))); await s.settled(ACCT); }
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

  /** an engine over its own folder, both fake accounts archived (landed by the store's own land(), the record says so) — nobody has asked */
  const ENG_REL = 'src/server/channels-engine.js', ENG_SRC = fs.readFileSync(path.join(REPO, ENG_REL), 'utf8');
  const CD = require(path.join(REPO, 'src/server/channels-cold-doors.js'));
  const quietE = { log() {}, warn() {}, error() {}, info() {} };
  async function engineWorld(tag, per = 300, eng = null) {
    const E = eng || require(path.join(REPO, ENG_REL));
    const e = E.create({ dataDir: path.join(ROOT, tag), env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, now: () => T0, log: quietE, censusTimer: () => ({ cancel() {} }), liveSessions: () => [] });
    stores.push({ stop: async () => { try { await e.stop?.(); } catch { } try { await e.store.cold.stop(); } catch { } } });
    e.store.cold.start();
    const ids = ['fake-poll', 'fake-push'];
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

} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  await Promise.all(stores.map((s) => s.stop().catch(() => { })));
  try { Wr.stop(); } catch { }
}
report();
