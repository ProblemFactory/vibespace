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
    const TODAY = 'function pageCandidates(ix, before, n) {\n  const { A, T } = ix, out = [];\n  let i = 0;\n  if (before) {\n    const at = Number(before.lastAt);\n    i = seek(ix, at);\n'
      + '    for (; i < ix.n && A[T[i]] === at; i++) { ix.meter.hops++; if (live(ix, T[i])) out.push(T[i]); }\n  }\n  let taken = 0, edge = null;\n  for (; i < ix.n; i++) {\n    const ord = T[i];\n    ix.meter.hops++;\n'
      + '    if (!live(ix, ord)) continue;\n    if (taken >= n && A[ord] !== edge) break;\n    out.push(ord); taken++; edge = A[ord];\n  }\n  return out;\n}\n\n';
    const now = IX_SRC.slice(IX_SRC.indexOf('function pageCandidates(ix, before, n) {'), IX_SRC.indexOf('/** The floor count:'));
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
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally {
  await Promise.all(stores.map((s) => s.stop().catch(() => { })));
  try { Wr.stop(); } catch { }
}
report();
