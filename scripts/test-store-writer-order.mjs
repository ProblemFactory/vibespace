#!/usr/bin/env node
// test-store-writer-order — 主开发 r5776 (lane lg-store-writes; the find of test-store-slow-storage (h) at 2.369.423: on a slow
// storage an act waited 23.9 s, past its 23.1 s bound). THE LAW: A STORE's HOUSEKEEPING WRITE NEVER STANDS AHEAD OF A PERSON's
// ACT IN THE WRITER's QUEUE. The order (src/store-pace.js nextOf): an act is the next write; a paced store writes when no act
// waits; while an act waits, a paced store OVERDUE (its oldest change past its max age — store-pace overdueAt) takes ONE turn
// ahead of it, never two paced turns in a row, the oldest overdue change first. ACT_BOUND 2K + 1 stays; PACED_BOUND 2P + 1 now
// counts from OVERDUE.
// FAST, in-process: a seeded walk of the PURE scheduler (1–4 durable stores taking acts × 1–6 paced stores, a write's time
// drawn per write) and the desktop records' class at each commit (src/desktop-serve.js over a recording writer).
//   ① the walk, the verdict: no paced turn ahead of a waiting act unless that store is overdue · never two paced turns in a row
//      while an act waits · the oldest overdue change first · ACT_BOUND for every act · the ordinary case: an act waits fewer
//      writes than under 2.369.423's order on the same walks. RED: 2.369.423's order (round 3's ALTERNATION: any due paced store
//      after each act) — paced turns ahead of a waiting act that were not overdue
//   ② a LONG RUN OF ACTS (an act waits at almost every pick): PACED_BOUND from overdue holds, the overdue turns are taken.
//      RED: the overdue turn without its limit (two paced turns in a row) · round 2's «an act is always the next write» (a
//      paced store waits past its bound)
//   ③ the desktop records (data/desktop-apps.json): a tick's commit is PACED, a person's act URGENT (a keep-alive, a pin, a
//      reshape); every commit site's class by its function. RED: 2.369.423's save (every commit urgent) planted back in a copy
// Each red's plant carries its witness (主开发 r5135 law 1): a control order is in force when it chose otherwise than the verdict
// on the same rows; a planted copy's site marks itself when it runs.
// Run: node scripts/test-store-writer-order.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const P = require(path.join(REPO, 'src/store-pace.js'));
const MB = 1048576;
const DIRS = [];
let dirN = 0;
process.on('exit', () => { for (const d of DIRS) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* gone */ } } });
const dirOf = (name) => { const d = scratchDir(`swo-${name}-${++dirN}`); DIRS.push(d); return d; };
const srcOf = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const asModule = (rel, code) => { const abs = path.join(REPO, rel); const m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs)); m._compile(code, abs); return m.exports; };
const PLANTS = new Map();
globalThis.__swoPlant = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); };
const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return ok(cond, words, detail); console.log(`  ⊘ SKIP: ${words} — NOT JUDGED: its plant was not in force (${witness}; 主开发 r5135 law 1)`); return true; };

// ── the orders ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
// 2.369.423's nextOf, word for word: round 3's ALTERNATION (after every urgent write ANY due paced store took the next turn)
const releasePlace = (r) => (Number.isFinite(r.failedAt) && r.failedAt > r.dirtySince ? r.failedAt : r.dirtySince);   // 2.369.423's placeOf
const releaseOrder = (rows, now, { last = null } = {}) => {
  let u = null, p = null;
  for (const r of rows || []) {
    if (!(r.due <= now)) continue;
    if (r.urgent) { if (!u || releasePlace(r) < releasePlace(u)) u = r; }
    else if (!p || r.due < p.due || (r.due === p.due && r.dirtySince < p.dirtySince)) p = r;
  }
  if (u && p) return last === 'urgent' ? p : u;
  return u || p;
};
// the overdue turn WITHOUT its limit: the verdict told no write before it was paced — an overdue store at every pick
const cutLimit = (rows, now) => P.nextOf(rows, now, { last: null });
// round 2's «an act is always the next write»: the verdict with no paced store ever overdue
const round2 = (rows, now, o) => P.nextOf(rows.map((r) => (r.urgent ? r : { ...r, overdueAt: Infinity })), now, o);

// ── THE WALK ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// xorshift32, the seed MIXED and its first outputs dropped (as test-store-writer-laws ⑧). Two streams: the stores and their
// changes (the same for every order), the writes' times (drawn per write). Every act counts the writes that COMPLETE from its
// arrival to its own write (the one in flight at its arrival included); every paced store counts them from the moment it is
// OVERDUE (`ep`) and, for the restatement's arithmetic, from the moment it is DUE (`epDue`). `pick` = the verdict or a control.
const rng = (seed) => { let x = (Math.imul(seed >>> 0 || 1, 2654435761) >>> 0) || 1; const nx = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; for (let i = 0; i < 16; i++) nx(); return nx; };
// THE SUITE's OWN «overdue» (r5851 (4): the law restated here, never read from the module under test — a module whose overdueAt
// degraded to «due» is then caught): max(its due, its oldest change + its gap for its size + its last write's own time, thirty
// seconds of it at most — 主开发 r18853: a hang is no pace)
const trueOverdue = (s, due) => Math.max(due, s.dirtySince + P.minGapMs(s.bytes) + Math.min(30000, Math.max(0, s.lastMs || 0)));
function walk(seed, pick, { long = false, pace = P } = {}) {
  const R = rng(seed), RW = rng(seed ^ 0x5bd1e995), Kd = 1 + Math.floor(R() * 4), Pp = 1 + Math.floor(R() * 6);
  // a LONG RUN OF ACTS: a change of every durable store every 6–144 ms, a write 150 ms – 1.8 s — an act waits at every pick
  const baseW = long ? 300 + R() * 900 : 50 + R() * 2450, END = long ? 60000 : 120000;
  const stores = [];
  for (let i = 0; i < Kd; i++) stores.push({ name: 'd' + i, durable: true, every: long ? 30 + R() * 50 : 50 + R() * 2950, next: R() * 1000, dirty: false, dirtySince: null, lastEndAt: null, lastMs: 0, bytes: 4096, debounceMs: 0, ep: null, epDue: null });
  for (let i = 0; i < Pp; i++) stores.push({ name: 'p' + i, durable: false, every: 20 + R() * 4980, next: R() * 1000, dirty: false, dirtySince: null, lastEndAt: null, lastMs: 0, bytes: R() < 0.3 ? R() * 22 * MB : 1024 + R() * 1e6, debounceMs: R() * 500, ep: null, epDue: null });
  const dueOf = (s) => (s.durable ? s.dirtySince : P.dueAt({ dirtySince: s.dirtySince, lastEndAt: s.lastEndAt, bytes: s.bytes, debounceMs: s.debounceMs, lastMs: s.lastMs }));
  const overdueOf = (s) => (s.durable ? s.dirtySince : pace.overdueAt({ dirtySince: s.dirtySince, due: dueOf(s), bytes: s.bytes, lastMs: s.lastMs }));   // the module under test, as the writer's rowOf
  const overdueTrue = (s) => (s.durable ? s.dirtySince : trueOverdue(s, dueOf(s)));   // the law, for every judgment
  const boundP = P.pacedBoundWrites(Pp);
  const w = { seed, Kd, Pp, picks: 0, waitedPicks: 0, ahead: 0, notOverdue: 0, twoInRow: 0, notOldest: 0, differs: 0, answered: 0, actWrites: 0, maxA: 0, maxP: 0, maxPdue: 0, pacedWrites: 0, overdueEpochs: 0, bad: [] };
  const bad = (b) => { if (w.bad.length < 3) w.bad.push({ seed, Kd, Pp, ...b }); };
  let t = 0, inflight = null, last = null, acts = [], guard = 0;
  while (t < END && guard++ < 2e6) {
    if (!inflight) {
      const rows = stores.filter((s) => s.dirty).map((s) => ({ name: s.name, due: dueOf(s), dirtySince: s.dirtySince, urgent: s.durable, overdueAt: s.durable ? null : overdueOf(s) }));
      const nx = pick(rows, t, { last });
      if (nx) {
        const v = P.nextOf(rows, t, { last }); if (!v || v.name !== nx.name) w.differs++;   // a control's witness: it chose otherwise
        const s = stores.find((x) => x.name === nx.name), waiting = rows.some((r) => r.urgent && r.due <= t);
        w.picks++; if (waiting) w.waitedPicks++;
        if (!s.durable && waiting) {
          w.ahead++;
          const r = rows.find((x) => x.name === s.name);
          if (!(overdueTrue(s) <= t)) { w.notOverdue++; bad({ kind: 'a paced turn ahead of a waiting act, not overdue', store: s.name, at: Math.round(t), dueMsAgo: Math.round(t - r.due), overdueInMs: Math.round(r.overdueAt - t) }); }
          if (last === 'paced') { w.twoInRow++; bad({ kind: 'two paced turns in a row while an act waits', store: s.name, at: Math.round(t) }); }
          else if (overdueTrue(s) <= t && stores.some((x) => !x.durable && x.dirty && x !== s && dueOf(x) <= t && overdueTrue(x) <= t && x.dirtySince < s.dirtySince)) { w.notOldest++; bad({ kind: 'an overdue turn that was not the oldest overdue change', store: s.name, at: Math.round(t) }); }
        }
        last = s.durable ? 'urgent' : 'paced';
        const dur = baseW * (0.5 + RW());
        inflight = { s, endAt: t + dur, dur, ep: s.ep, epDue: s.epDue, mine: acts.filter((a) => a.store === s && !a.by) };
        for (const a of inflight.mine) a.by = inflight;
        s.ep = null; s.epDue = null; s.dirty = false; s.dirtySince = null;
      }
    }
    const nextArr = Math.min(...stores.map((s) => s.next));
    const nextDue = inflight ? Infinity : Math.min(Infinity, ...stores.filter((s) => s.dirty).map(dueOf));
    t = Math.max(t, Math.min(nextArr, inflight ? inflight.endAt : Infinity, nextDue));
    for (const s of stores) if (!s.durable && s.dirty && !(inflight && inflight.s === s)) {   // a store in flight is no candidate (the writer's dueRows too)
      if (!s.epDue && dueOf(s) <= t) s.epDue = { w: 0 };
      if (!s.ep && overdueTrue(s) <= t) { s.ep = { w: 0, P: stores.filter((x) => !x.durable && x.dirty).length }; w.overdueEpochs++; }   // r5851 (3): P = every paced store with a change at that moment
    }
    if (inflight && inflight.endAt <= t) {
      const f = inflight; inflight = null;
      for (const a of acts) a.w++;
      for (const s of stores) { if (s.ep) s.ep.w++; if (s.epDue) s.epDue.w++; }
      if (f.ep) f.ep.w++;
      if (f.epDue) f.epDue.w++;
      f.s.lastEndAt = t; f.s.lastMs = f.dur;
      for (const a of f.mine) { w.answered++; w.actWrites += a.w; w.maxA = Math.max(w.maxA, a.w); if (a.w > P.actBoundWrites(a.k)) bad({ kind: 'act', writes: a.w, bound: P.actBoundWrites(a.k), k: a.k }); }
      if (f.mine.length) acts = acts.filter((a) => a.by !== f);
      if (!f.s.durable) { w.pacedWrites++; if (f.ep) { w.maxP = Math.max(w.maxP, f.ep.w); if (f.ep.w > P.pacedBoundWrites(f.ep.P)) bad({ kind: 'paced', store: f.s.name, writes: f.ep.w, bound: P.pacedBoundWrites(f.ep.P), P: f.ep.P }); } if (f.epDue) w.maxPdue = Math.max(w.maxPdue, f.epDue.w); }
    }
    for (const s of stores) if (s.next <= t) {
      if (!s.dirty) { s.dirty = true; s.dirtySince = t; }
      if (s.durable) acts.push({ store: s, w: 0, by: null, k: stores.filter((x) => x.durable && (x.dirty || (inflight && inflight.s === x))).length });   // K at its arrival: every durable store with a change, its own and the one in flight
      s.next = t + s.every * (0.2 + 1.6 * R());
    }
  }
  for (const a of acts) if (a.w > P.actBoundWrites(a.k)) bad({ kind: 'act still owed', writes: a.w, bound: P.actBoundWrites(a.k), k: a.k });
  for (const s of stores) if (s.ep && s.ep.w > P.pacedBoundWrites(s.ep.P)) bad({ kind: 'paced still owed', store: s.name, writes: s.ep.w, bound: P.pacedBoundWrites(s.ep.P), P: s.ep.P });
  return w;
}
const SUMS = ['picks', 'waitedPicks', 'ahead', 'notOverdue', 'twoInRow', 'notOldest', 'differs', 'answered', 'actWrites', 'pacedWrites', 'overdueEpochs'];
function runs(pick, seeds, opts) {
  const a = { walks: 0, Kd: new Set(), Pp: new Set(), maxA: 0, maxP: 0, maxPdue: 0, pastFromDue: 0, bad: [] };
  for (const k of SUMS) a[k] = 0;
  for (const sd of seeds) {
    const w = walk(sd, pick, opts);
    a.walks++; a.Kd.add(w.Kd); a.Pp.add(w.Pp);
    for (const k of SUMS) a[k] += w[k];
    a.maxA = Math.max(a.maxA, w.maxA); a.maxP = Math.max(a.maxP, w.maxP); a.maxPdue = Math.max(a.maxPdue, w.maxPdue);
    if (w.maxPdue > P.pacedBoundWrites(w.Pp)) a.pastFromDue++;
    a.bad.push(...w.bad);
  }
  a.meanA = a.answered ? +(a.actWrites / a.answered).toFixed(3) : null;
  return a;
}
const kinds = (a, re) => a.bad.filter((b) => re.test(b.kind));
const most = (xs) => (xs.length ? Math.max(...xs.map((b) => b.writes || 0)) : 0);

console.log('① the walk: an act first; an overdue paced store one turn ahead of a waiting act, never two in a row, the oldest first');
const SEEDS = [...Array(120)].map((_, i) => 5000 + i);
{
  const V = runs(P.nextOf, SEEDS), REL = runs(releaseOrder, SEEDS);
  ok(V.differs === 0 && V.walks === 120 && V.Kd.size === 4 && V.Pp.size === 6 && V.waitedPicks > 1000,
    `① the walk covers its range: ${V.walks} walks, 1–4 durable stores × 1–6 paced (${V.Kd.size} × ${V.Pp.size} seen), 50 ms – 3.7 s a write, 120 s each — ${V.picks} picks, an act waiting at ${V.waitedPicks}`, { walks: V.walks, kd: V.Kd.size, pp: V.Pp.size, differs: V.differs });
  ok(V.ahead > 0 && V.notOverdue === 0, `① NO PACED TURN STANDS AHEAD OF A WAITING ACT UNLESS THAT STORE IS OVERDUE: ${V.ahead} paced turns stood ahead of a waiting act, every one overdue (its oldest change past its max age)`, kinds(V, /not overdue/));
  ok(V.twoInRow === 0, `① never two paced turns in a row while an act waits (${V.ahead} overdue turns, each after an act's)`, kinds(V, /in a row/));
  ok(V.notOldest === 0, '① among the overdue paced stores the oldest change goes first', kinds(V, /oldest/));
  ok(V.answered > 3000 && !kinds(V, /^act/).length, `① ACT_BOUND, unchanged: ${V.answered} acts, each on disk within 2K + 1 writes (K the durable stores with a change at its arrival) — the most any took: ${V.maxA}`, kinds(V, /^act/));
  ok(V.pacedWrites > 500 && !kinds(V, /^paced/).length, `① PACED_BOUND from overdue on the same walks: ${V.pacedWrites} paced writes, each within 2P + 1 writes of becoming overdue (the most: ${V.maxP})`, kinds(V, /^paced/));
  const relWit = `2.369.423's order chose otherwise than the verdict at ${REL.differs} of ${REL.picks} picks`;
  redIf(REL.differs > 0, relWit, REL.notOverdue > 0,
    `① RED: 2.369.423's order (round 3's alternation) put ${REL.notOverdue} paced turns that were NOT overdue ahead of a waiting act (of ${REL.ahead} paced turns ahead of one)`, kinds(REL, /not overdue/).slice(0, 3));
  redIf(REL.differs > 0, relWit, V.meanA != null && REL.meanA != null && V.meanA < REL.meanA,
    `① THE ORDINARY CASE FALLS: an act waited ${V.meanA} writes on average (the one in flight, the acts ahead, its own; the most ${V.maxA}) — ${REL.meanA} under 2.369.423's order on the same changes (the most ${REL.maxA})`, { verdict: V.meanA, release: REL.meanA });
}

console.log('② a long run of acts: the paced bound from overdue holds, and its turns are taken');
const LSEEDS = [...Array(30)].map((_, i) => 7000 + i);
{
  const VL = runs(P.nextOf, LSEEDS, { long: true });
  const share = VL.picks ? VL.waitedPicks / VL.picks : 0;
  ok(share >= 0.8 && VL.Pp.size >= 4 && VL.differs === 0, `② A LONG RUN OF ACTS: an act waited at ${(share * 100).toFixed(1)} % of ${VL.picks} picks (${VL.walks} walks of 60 s; a change of every durable store every 6–144 ms, 150 ms – 1.8 s a write)`, { share, pp: VL.Pp.size });
  ok(VL.pacedWrites > 100 && VL.ahead > 0 && !kinds(VL, /^paced/).length && VL.notOverdue === 0 && VL.twoInRow === 0 && VL.notOldest === 0,
    `② PACED_BOUND 2P + 1 FROM OVERDUE HOLDS UNDER IT: ${VL.pacedWrites} paced writes, ${VL.ahead} of them the overdue turn ahead of a waiting act; the most a paced store waited from overdue ${VL.maxP} writes (P ≤ 6: ≤ 13) — counted from its DUE the most was ${VL.maxPdue} (${VL.pastFromDue} of ${VL.walks} walks past 2P + 1: a due store not overdue waits behind every act, so the bound counts from overdue)`, kinds(VL, /^paced|in a row|not overdue|oldest/));
  ok(!kinds(VL, /^act/).length && VL.answered > 1000, `② ACT_BOUND under it too: ${VL.answered} acts within 2K + 1 (the most ${VL.maxA})`, kinds(VL, /^act/));
  const CL = runs(cutLimit, LSEEDS, { long: true });
  redIf(CL.differs > 0, `the order without the limit chose otherwise at ${CL.differs} of ${CL.picks} picks`, CL.twoInRow > 0,
    `② RED: the overdue turn WITHOUT its limit (an overdue store at every pick) — two paced turns in a row while an act waited, ${CL.twoInRow} times`, kinds(CL, /in a row/).slice(0, 3));
  const R2 = runs(round2, LSEEDS, { long: true });
  redIf(R2.differs > 0 && R2.overdueEpochs > 0, `round 2's order chose otherwise at ${R2.differs} picks; paced stores fell overdue ${R2.overdueEpochs} times`, kinds(R2, /^paced/).length > 0,
    `② RED: round 2's «an act is always the next write» (no overdue turn) — a paced store waited ${most(kinds(R2, /^paced/))} writes past overdue, its bound 2P + 1`, kinds(R2, /^paced/).slice(0, 3));
}

console.log('③ the desktop records: a tick\'s commit is PACED, a person\'s act URGENT');
{
  const DS = 'src/desktop-serve.js', DSRC = srcOf(DS);
  const DD = require(path.join(REPO, 'src/desktop-display.js'));
  const quiet = { log() { }, warn() { }, error() { } };
  const noApps = { catalogRows: () => [], refreshCatalog: async () => { }, witnessRows: () => [] };
  const display0 = { ...DD, hostFacts: async () => ({ hostId: null, bins: {}, browsers: {}, office: { exec: null, path: null, program: null, confinement: null, modules: null }, at: Date.now() }) };
  const SEED = JSON.stringify({ apps: { 'da-1': { id: 'da-1', state: 'stopped', appId: 'x', label: 'x', pids: {}, starts: {} } } });
  const scene = async (Mod) => {
    const d = dirOf('ds'), F = path.join(d, 'desktop-apps.json'); fs.writeFileSync(F, SEED);
    const st = [];
    const W = { dirty: (f, o) => { st.push({ f, o }); }, flushSync: () => ({ written: [], left: [] }), pending: () => false, durable: async () => true };
    const ds = Mod.install({ dataDir: d, env: () => ({ HOME: d, PATH: process.env.PATH }), display: display0, registryRows: [], log: quiet, now: Date.now, tickMs: 3600e3, apps: noApps, writer: W });
    const out = {};
    const act = (k, fn) => { const n = st.length; try { fn(); } catch (e) { out[k + 'Threw'] = (e && e.message) || String(e); } const x = st.length > n ? st[st.length - 1] : null; out[k] = x && x.f === F ? { name: x.o.name, urgent: x.o.urgent, rank: x.o.rank } : null; };
    act('tick', () => { ds.markDirty(); ds.commit(); });   // the keeper's tick road (src/server/desktop-app-keeper.js: machine.commit())
    act('keepAlive', () => ds.keepAlive('da-1'));
    act('pin', () => ds.setPin('da-1', '1280x800'));
    act('reshape', () => ds.reshapeStore(() => 1));
    act('tick2', () => ds.commit());
    try { ds.shutdown(); } catch { /* its own words */ }
    return out;
  };
  const r = await scene(require(path.join(REPO, DS)));
  ok(!!r.tick && r.tick.name === 'desktop-apps.write' && r.tick.urgent === false && r.tick.rank === 0 && !!r.tick2 && r.tick2.urgent === false,
    '③ a tick\'s commit (the keeper\'s road) hands desktop-apps.json PACED — urgent false, rank 0 kept (a record is written first at a stop)', r);
  ok(!!r.keepAlive && r.keepAlive.urgent === true && !!r.pin && r.pin.urgent === true && !!r.reshape && r.reshape.urgent === true,
    '③ a person\'s act hands it URGENT, the writer\'s next write: a keep-alive, a pin, a reshape', r);
  // RED: 2.369.423's save planted back (every commit urgent), its site marking itself
  const NEW = "rank: 0, urgent: act === true, makeDir: true,";
  const OLD = "rank: 0, urgent: (globalThis.__swoPlant && globalThis.__swoPlant('D'), true), makeDir: true,";
  PLANTS.clear();
  const rx = await scene(asModule(DS, anchored(DSRC, NEW, OLD, '2.369.423 save')));
  redIf((PLANTS.get('D') || 0) > 0, `the copy's planted save ran ${PLANTS.get('D') || 0} time(s)`, !!rx.tick && rx.tick.urgent === true,
    '③ RED: 2.369.423\'s save planted back — the tick\'s commit hands desktop-apps.json URGENT (a housekeeping write in the acts\' class)', rx);
  // EVERY COMMIT SITE's CLASS, by the function it stands in: commit(ACT) only at a person's act, commit(byPerson(why)) where
  // the stop's reason says it, commit() — paced — everywhere else (the tick, a fit, a part's exit, the bring-up, the adoption)
  const sitesOf = (src) => {
    const out = []; let fn = null;
    src.split('\n').forEach((l0, i) => {
      const m = /^ {2}(?:async )?function ([A-Za-z_$][\w$]*)\(/.exec(l0); if (m) fn = m[1];
      if (/^\s*(\/\/|\*|\/\*)/.test(l0) || /function commit\(/.test(l0)) return;
      const l = l0.replace(/\s\/\/ .*$/, '');
      for (const c of l.matchAll(/(?<![\w.$])commit\(((?:[^()]|\([^()]*\))*)\)/g)) out.push({ line: i + 1, fn, arg: c[1] });
    });
    return out;
  };
  const classOf = (src) => { const s = sitesOf(src), by = (a) => s.filter((x) => x.arg === a).map((x) => x.fn).sort().join(','); return { n: s.length, act: by('ACT'), person: by('byPerson(why)'), paced: s.filter((x) => x.arg === '').length, other: s.filter((x) => !['', 'ACT', 'byPerson(why)'].includes(x.arg)) }; };
  const c = classOf(DSRC);
  const ACTS = 'closeAsked,keepAlive,launch,launchDisplay,launchRemoteApp,relaunch,relaunch,reshapeStore,setPin';
  ok(c.act === ACTS && c.person === 'askedError,stop' && !c.other.length && c.paced >= 15
    && DSRC.split("const byPerson = (why) => why === 'user' || why === 'relaunch';").length === 2 && DSRC.split(NEW).length === 2,
    `③ every commit site's class by its function: URGENT at a launch, a relaunch, a keep-alive, a close asked, a pin, a reshape (${c.act.split(',').length}); by the stop's reason at a stop and its «asking» answer (a person's: 'user' / 'relaunch'); PACED at the other ${c.paced} (the tick, a fit, a part's exit, the bring-up, the adoption)`, c);
  const cx = classOf(anchored(DSRC, '    if (dirty) commit();\n  }', '    if (dirty) commit(ACT);\n  }', 'a tick made urgent'));
  ok(cx.act.split(',').includes('tick') && cx.act !== ACTS, '③ CONTROL: the census sees a tick\'s commit made urgent (the class read by function, not by count)', cx);
  // the writer's rows say their overdue moment: the order's one product caller hands them
  const SW = srcOf('src/store-writer.js');
  ok(SW.split('overdueAt: s.urgent ? null : P.overdueAt({ dirtySince: s.dirtySince, due, bytes: s.bytes, lastMs: s.lastMs }, pace)').length === 2 && SW.split('P.nextOf(dueRows(l), now(), { last: l.lastCls })').length === 2,
    '③ the store writer\'s rows (rowOf) say when a paced store is overdue, and its one call of the order hands them with the lane\'s last class');
}

console.log('④ r5851: a law of WRITES (picks that write nothing, the parked road), acts first-come, the two reds the walk lacked');
// THE SECOND WALK: one lane as the writer runs it — a pick whose producer writes nothing (equal to the disk) is no turn; a job made
// on the other lane and PARKED here obeys this lane's order; a durable store that also takes PACED changes (the desktop record) is
// urgent only while an act on it is owed, placed by the moment it became urgent. `lastAt` = 'write' (the verdict) | 'pick' (the
// release's writer: its class set at the pick); `parkedFirst` = the release's writer (a parked job always first)
function walk2(seed, pick, { nothingP = 0, parked = false, mixed = false, lastAt = 'write', parkedFirst = false } = {}) {
  const R = rng(seed), RW = rng(seed ^ 0x2c1b3c6d), Kd = 1 + Math.floor(R() * 3) + (mixed ? 1 : 0), Pp = 2 + Math.floor(R() * 5);
  const baseW = 150 + R() * 1200, END = 60000;
  const stores = [];
  for (let i = 0; i < Kd; i++) stores.push({ name: 'd' + i, durable: true, mixed: mixed && i === 0, every: (mixed && i === 0 ? 600 : 40) + R() * 400, pEvery: 20 + R() * 300, pNext: R() * 300, next: R() * 500, dirty: false, dirtySince: null, lastEndAt: null, lastMs: 0, bytes: 4096, debounceMs: 0 });
  for (let i = 0; i < Pp; i++) stores.push({ name: 'p' + i, durable: false, every: 20 + R() * 2000, next: R() * 500, dirty: false, dirtySince: null, lastEndAt: null, lastMs: 0, bytes: 1024 + R() * 4e5, debounceMs: R() * 300 });
  let t = 0, inflight = null, lastW = null, lastP = null, acts = [], pq = [], guard = 0;
  const w = { seed, writes: 0, twoInRow: 0, notOverdue: 0, notFirstCome: 0, policy: 0, answered: 0, maxA: 0, nothing: 0, parkedRun: 0, bad: [] };
  const bad = (b) => { if (w.bad.length < 3) w.bad.push({ seed, ...b }); };
  const owed = (s) => acts.filter((a) => a.store === s && !a.by);
  const rowOf = (s) => {
    const o = s.durable ? owed(s) : [], urgent = s.durable && (!s.mixed || o.length > 0);
    const due = urgent ? s.dirtySince : P.dueAt({ dirtySince: s.dirtySince, lastEndAt: s.lastEndAt, bytes: s.bytes, debounceMs: s.debounceMs, lastMs: s.lastMs });
    return { name: s.name, due, dirtySince: s.dirtySince, urgent, urgentSince: urgent ? (o.length ? Math.min(...o.map((a) => a.at)) : s.dirtySince) : null, overdueAt: urgent ? null : P.overdueAt({ dirtySince: s.dirtySince, due, bytes: s.bytes, lastMs: s.lastMs }) };
  };
  const startWrite = (s, cls, mine, since, waiting) => {
    if (cls === 'paced' && waiting && lastW === 'paced') { w.twoInRow++; bad({ kind: 'two paced WRITES in a row while an act waits', store: s.name, at: Math.round(t) }); }
    lastW = cls; lastP = cls; w.writes++;
    const dur = baseW * (0.5 + RW());
    inflight = { s, endAt: t + dur, dur, mine };
    for (const a of mine) a.by = inflight;
  };
  while (t < END && guard++ < 2e6) {
    if (!inflight) {
      const rows = stores.filter((x) => x.dirty).map(rowOf), waiting = rows.some((r) => r.urgent && r.due <= t);
      if (pq.length) {
        const j = pq[0], hold = !parkedFirst && j.cls === 'paced' && waiting && (lastW === 'paced' || !(j.overdueAt <= t));
        if (!hold) { pq.shift(); w.parkedRun++; if (j.cls === 'paced' && waiting && !(j.overdueAt <= t)) { w.notOverdue++; bad({ kind: 'a parked paced job ahead of a waiting act, not overdue', store: j.s.name }); } startWrite(j.s, j.cls, [], j.since, waiting); continue; }
        if (parkedFirst === false && lastW === 'paced' && waiting) w.policy++;   // the verdict held a parked paced job the release would have run
      }
      const nx = pick(rows, t, { last: lastAt === 'pick' ? lastP : lastW });
      if (nx) {
        const s = stores.find((x) => x.name === nx.name), r = rows.find((x) => x.name === nx.name);
        if (r.urgent) { const ur = rows.filter((x) => x.urgent && x.due <= t); if (ur.some((x) => x.urgentSince < r.urgentSince)) { w.notFirstCome++; bad({ kind: 'an act went ahead of an earlier act', store: s.name, at: Math.round(t) }); } }
        if (!r.urgent && waiting && !(trueOverdue(s, r.due) <= t)) { w.notOverdue++; bad({ kind: 'a paced turn ahead of a waiting act, not overdue', store: s.name }); }
        const mine = owed(s), since = s.dirtySince, cls = r.urgent ? 'urgent' : 'paced';
        s.dirty = false; s.dirtySince = null;
        if (nothingP > 0 && r.urgent && R() < nothingP) {   // its producer wrote NOTHING (equal to the disk): its acts answered at once, no turn
          w.nothing++; if (lastP !== lastW) w.policy++;
          lastP = cls; for (const a of mine) { w.answered++; w.maxA = Math.max(w.maxA, a.w); } acts = acts.filter((a) => !mine.includes(a));
          continue;
        }
        startWrite(s, cls, mine, since, waiting);
      }
    }
    const nextArr = Math.min(...stores.map((x) => Math.min(x.next, x.mixed ? x.pNext : Infinity)));
    const nextDue = inflight ? Infinity : Math.min(Infinity, ...stores.filter((x) => x.dirty).map((x) => rowOf(x).due), ...(pq.length ? [t] : []));
    t = Math.max(t, Math.min(nextArr, inflight ? inflight.endAt : Infinity, nextDue));
    if (parked) for (const s of stores) if (!s.durable && s.dirty && !(inflight && inflight.s === s) && !pq.some((j) => j.s === s)) {   // the OTHER lane made its job when due, and parked it here
      const r = rowOf(s); if (r.due <= t) { pq.push({ s, cls: 'paced', overdueAt: trueOverdue(s, r.due), since: s.dirtySince }); s.dirty = false; s.dirtySince = null; }
    }
    if (inflight && inflight.endAt <= t) {
      const f = inflight; inflight = null;
      for (const a of acts) if (a.by || true) a.w++;
      f.s.lastEndAt = t; f.s.lastMs = f.dur;
      for (const a of f.mine) { w.answered++; w.maxA = Math.max(w.maxA, a.w); if (a.w > P.actBoundWrites(a.k)) bad({ kind: 'act', writes: a.w, bound: P.actBoundWrites(a.k) }); }
      if (f.mine.length) acts = acts.filter((a) => a.by !== f);
    }
    for (const s of stores) {
      if (s.mixed && s.pNext <= t) { if (!s.dirty) { s.dirty = true; s.dirtySince = t; } s.pNext = t + s.pEvery * (0.2 + 1.6 * R()); }   // a PACED change of the durable store (no act)
      if (s.next <= t) {
        if (!s.dirty) { s.dirty = true; s.dirtySince = t; }
        if (s.durable) acts.push({ store: s, w: 0, at: t, by: null, k: stores.filter((x) => x.durable && (x.dirty || (inflight && inflight.s === x))).length });
        s.next = t + s.every * (0.2 + 1.6 * R());
      }
    }
  }
  return w;
}
const runs2 = (pick, seeds, o) => { const a = { walks: 0, writes: 0, twoInRow: 0, notOverdue: 0, notFirstCome: 0, policy: 0, answered: 0, maxA: 0, nothing: 0, parkedRun: 0, bad: [] }; for (const sd of seeds) { const w = walk2(sd, pick, o); a.walks++; for (const k of ['writes', 'twoInRow', 'notOverdue', 'notFirstCome', 'policy', 'answered', 'nothing', 'parkedRun']) a[k] += w[k]; a.maxA = Math.max(a.maxA, w.maxA); a.bad.push(...w.bad); } return a; };
const S2 = [...Array(40)].map((_, i) => 9000 + i);
{
  // (1) PICKS THAT WRITE NOTHING: the lane's class is its last WRITE's — the release's (set at the pick) gives two paced writes in a row
  const N = runs2(P.nextOf, S2, { nothingP: 0.4 }), Nx = runs2(P.nextOf, S2, { nothingP: 0.4, lastAt: 'pick' });
  ok(N.nothing > 50 && N.twoInRow === 0 && N.notOverdue === 0 && !kinds(N, /^act/).length, `④ (1) A LAW OF WRITES — ${N.nothing} urgent picks wrote nothing (equal to the disk, no turn): never two paced WRITES in a row while an act waits; no paced write ahead of one unless overdue; every act within 2K + 1`, N.bad);
  redIf(Nx.policy > 0, `the release's rule changed the class ${Nx.policy} time(s)`, Nx.twoInRow > 0, `④ (1) RED: the release's writer (the class set at the PICK): two paced writes in a row while an act waited, ${Nx.twoInRow} times`, kinds(Nx, /in a row/).slice(0, 3));
  // (1) THE PARKED ROAD: a job made on the other lane obeys this lane's order — the release's (a parked job always first) does not
  const Q = runs2(P.nextOf, S2, { parked: true }), Qx = runs2(P.nextOf, S2, { parked: true, parkedFirst: true });
  ok(Q.parkedRun > 100 && Q.twoInRow === 0 && Q.notOverdue === 0 && !kinds(Q, /^act/).length, `④ (1) THE PARKED ROAD — ${Q.parkedRun} jobs made on the other lane ran here by this lane's order (${Q.policy} held behind a waiting act): never two paced writes in a row, none ahead of an act unless overdue, every act within 2K + 1`, Q.bad);
  redIf(Qx.parkedRun > 0 && Q.policy > 0, `the verdict held ${Q.policy} parked job(s) the release would run`, Qx.twoInRow > 0 || Qx.notOverdue > 0, `④ (1) RED: the release's parked road (a parked job always first): ${Qx.twoInRow} paced writes right after a paced one and ${Qx.notOverdue} ahead of an act though not overdue`, Qx.bad.slice(0, 3));
  // (2) ACTS ARE FIRST-COME: a durable store that also takes paced changes is placed by the moment it became urgent
  const M = runs2(P.nextOf, S2, { mixed: true }), firstByChange = (rows, now, o) => P.nextOf(rows.map((r) => ({ ...r, urgentSince: null })), now, o);
  const Mx = runs2(firstByChange, S2, { mixed: true });
  ok(M.notFirstCome === 0 && M.answered > 1000 && !kinds(M, /^act/).length, `④ (2) ACTS FIRST-COME — a durable store that also takes paced changes (the desktop record's shape): no act ever went ahead of an earlier one (${M.answered} acts, each within 2K + 1, K = the stores urgent at its arrival)`, M.bad);
  redIf(Mx.answered > 0, 'the order placed by the oldest change ran', Mx.notFirstCome > 0, `④ (2) RED: urgent rows placed by their oldest change (2.369.423's placeOf): a later act on the mixed store went ahead of an earlier act on another, ${Mx.notFirstCome} times`, kinds(Mx, /earlier act/).slice(0, 3));
}
{
  // (4) THE TWO REDS THE WALK LACKED: the overdue formula degraded to «due»; the oldest overdue change not chosen first
  const PSRC = srcOf('src/store-pace.js');
  const DEG = asModule('src/store-pace.js', anchored(PSRC, '  return Number.isFinite(due) ? Math.max(due, age) : age;\n', "  globalThis.__swoPlant && globalThis.__swoPlant('O'); return Number.isFinite(due) ? due : age;\n", 'overdue degraded to due'));
  PLANTS.clear(); const D = runs(DEG.nextOf, SEEDS.slice(0, 60), { pace: DEG });
  redIf((PLANTS.get('O') || 0) > 0, `the copy's overdueAt ran ${PLANTS.get('O') || 0} time(s)`, D.notOverdue > 0, `④ (4) RED: the overdue formula degraded to «due» (a copy): ${D.notOverdue} paced turns ahead of a waiting act that were not overdue by the law (every other check of the walk passes it)`, kinds(D, /not overdue/).slice(0, 3));
  const OLD = asModule('src/store-pace.js', anchored(PSRC, 'if (overdueOf(r) <= now && (!o || r.dirtySince < o.dirtySince || (r.dirtySince === o.dirtySince && r.due < o.due))) o = r;', "if (overdueOf(r) <= now && (globalThis.__swoPlant && globalThis.__swoPlant('E'), (!o || r.due < o.due))) o = r;", 'the earliest due overdue first'));
  PLANTS.clear(); const E = runs(OLD.nextOf, LSEEDS, { long: true, pace: OLD });
  redIf((PLANTS.get('E') || 0) > 0 && E.differs > 0, `the copy chose otherwise at ${E.differs} picks`, E.notOldest > 0, `④ (4) RED: the oldest overdue change NOT chosen first (a copy choosing the earliest due): ${E.notOldest} overdue turns that were not the oldest`, kinds(E, /oldest/).slice(0, 3));
  const ROWS = [[0, 0, 0, 0], [1000, 2000, 1048576, 300], [5000, 5100, 22 * MB, 1300], [0, 30500, 4096, 30000], [0, 30500, 4096, 2280000]], says = (M) => ROWS.map(([d, due, b, l]) => M.overdueAt({ dirtySince: d, due, bytes: b, lastMs: l }));
  const LAW = ROWS.map(([d, due, b, l]) => trueOverdue({ dirtySince: d, bytes: b, lastMs: l }, due));
  ok(JSON.stringify(says(P)) === JSON.stringify(LAW), '④ (4) the module\'s overdueAt says the law the walk judges by (its oldest change + its gap for its size + its last write\'s time, thirty seconds of it at most, never before due)', says(P));
  // 主开发 r18853: A HANG IS NO PACE — an act waits, and a store whose last write hung 38 minutes takes its one turn once its change is older than its gap and thirty seconds
  const HUNG = asModule('src/store-pace.js', anchored(PSRC, '=> minGapMs(bytes, o) + ownTimeMs(writeMs, o);', '=> minGapMs(bytes, o) + Math.max(0, writeMs || 0);', 'a hang counted whole in the max age'));
  const turn = (M) => { const r = { name: 'hung', dirtySince: 0, bytes: 4096, lastMs: 2280000 }, due = 30000; return M.nextOf([{ ...r, due, urgent: false, overdueAt: M.overdueAt({ ...r, due }) }, { name: 'act', due: 30400, dirtySince: 30400, urgent: true, overdueAt: null }], 30500, { last: 'urgent' }).name; };
  ok(turn(P) === 'hung', '④ (4) a store whose last write hung for 38 minutes is overdue when its change is older than its gap and thirty seconds: it takes its one turn ahead of a waiting act', turn(P));
  redIf(says(HUNG)[2] === LAW[2] && says(HUNG)[3] === LAW[3], 'the copy counts a write of up to thirty seconds as the law does', says(HUNG)[4] === 2280500 && turn(HUNG) === 'act', '④ (4) RED: the hang counted whole (the release\'s line): overdue 38 minutes after its change, the act goes first every time', { at: says(HUNG)[4], turn: turn(HUNG) });
}
{
  // (1)/(2) THE WRITER's OWN TEXT: the class is set ONLY where a job is handed to a lane's thread; a parked job obeys the lane's order;
  // an urgent row says the moment it became urgent
  const SWS = srcOf('src/store-writer.js');
  const sets = SWS.split('\n').filter((l) => /\.lastCls = /.test(l) && !/^\s*\/\//.test(l));
  ok(sets.length === 1 && /if \(cls\) l\.lastCls = cls;/.test(sets[0]) && /function post\(l, s, p, since, cls = null\) \{\n    if \(cls\) l\.lastCls = cls;/.test(SWS), '④ the writer sets a lane\'s class in ONE place: post, the job handed to THAT lane\'s thread (never at a pick)', sets);
  ok(SWS.split("if (!(j.cls === 'paced' && actWaits(l) && (l.lastCls === 'paced' || !(j.overdueAt <= now())))) { l.parked.shift(); post(l, j.s, j.p, j.since, j.cls); return; }").length === 2 && SWS.split('to.parked.push({ s, p, since, cls, overdueAt });').length === 2,
    '④ a parked job carries its class and its overdue moment, and runs by the lane\'s order (behind a waiting act while the lane\'s last write was paced or it is not overdue)');
  ok(SWS.split('urgentSince: s.urgent && Number.isFinite(s.urgentSince) ? s.urgentSince : null').length === 2 && /const placeOf = \(r\) => \{ const base = Number\.isFinite\(r\.urgentSince\) \? r\.urgentSince : r\.dirtySince;/.test(srcOf('src/store-pace.js')),
    '④ an urgent row says the moment it became urgent (rowOf), and the order places it by that moment (placeOf)');
}

// ── ⑤ 主开发 r7856 (2): WHEN THE LOOP WAITS ON A STORE's WRITE, THE JOURNAL NAMES THE STORE ───────────────────────────────────
// the REAL writer over a stand-in thread that runs the REAL writeJob after a PLACED hold (scripts/fixtures/store-stand-writer.cjs):
// a synchronous flush waits past a quarter of a second ⇒ ONE line with the store's code name, how long, the kind of caller, and
// whether it landed; a wait behind another store's write names the store asked for; a short wait says nothing; RED: the release
// 主开发 r15353: EVERY LENGTH IS PLACED on the writer's own clock, never read from the machine's (run 9dc978d26-20261222065853-both, twelve lanes: an
// unheld write took 0.26 s and the «short» wait was said). The clock goes on 300 ms a read while the leg's hold is IN FORCE, and stands
// otherwise: a wait on a held write is a long one, a wait on any other is none, whatever the machine does. 主开发 r15621: in force = the
// thread APPLIED it (its own witness) and the leg has not lifted it. The clock used to go on from the leg's first read, so it lifted the
// hold at the twelfth read whether or not the thread had met that write: on a slow runner it had not, and nothing was held (run 51114900986)
console.log('⑤ the loop\'s wait on a store\'s write names the store (主开发 r7856 (2))');
{
  const SW = require(path.join(REPO, 'src/store-writer.js'));
  const SAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(dirOf('stand'), 'ctl'));
  const waitScene = (Mod, { full = true, S = SAND, late = false, byRead = false } = {}) => {   // late: the thread meets the write only after the loop has read its clock past the lift · byRead: the clock as it was, for the red
    const d = dirOf('wait'), lines = [], fileOf = (n) => path.join(d, n);
    const LIFT = late ? 4 : 12, belt = Date.now() + 60000;   // the belt: a thread that never answers ends every bound (the scene is then NOT FORMED), it never hangs the suite
    let t = 1e9, reads = 0, slow = null;   // slow: the hold the loop waits on → { base, from: the thread's witness that says it is in force, lift: the read in force at which it is lifted }
    const clock = () => {
      if (late && ++reads === LIFT + 4) S.meet('wait-a.json');
      if (Date.now() > belt) return (t += 600000);
      if (slow && (byRead || S.applied(slow.base).length >= slow.from)) { t += 300; if (++slow.n === slow.lift) { S.unhold(slow.base); slow = null; } }
      return t;
    };
    const held = (base, lift) => { reads = 0; slow = { base, from: S.applied(base).length + 1, lift, n: 0 }; S.holdUntil(base); };
    const W = Mod.create({ log: { warn: (l) => lines.push(String(l)), log() { } }, workerPath: S.path, now: clock });
    const said = () => lines.filter((l) => l.includes('the main loop WAITED'));
    try {
      if (late) S.keepAway('wait-a.json');
      held('wait-a.json', LIFT);   // (1) a write held, then landed far within the bound
      W.dirty(fileOf('wait-a.json'), { produce: () => '{"a":1}' });
      W.flushSync([fileOf('wait-a.json')], { budgetMs: 600000, waitedBy: 'a person\'s press (the suite)' });
      const one = said().slice();
      if (late) return { one, holds: String(S.applied('wait-a.json').length), all: lines };
      held('wait-b.json', Infinity);   // (2) a write held past its bound (fifteen reads of the clock)
      W.dirty(fileOf('wait-b.json'), { produce: () => '{"b":1}' });
      W.flushSync([fileOf('wait-b.json')], { budgetMs: 4500, waitedBy: 'a close (the suite)' });
      const two = said().slice(one.length);
      slow = { base: 'wait-b.json', from: 1, lift: LIFT, n: 0 };   // (3) another store's write, behind b's still in flight: b's hold, in force since (2), is lifted while the loop waits
      W.dirty(fileOf('wait-c.json'), { produce: () => '{"c":1}' });
      W.flushSync([fileOf('wait-c.json')], { budgetMs: 600000, waitedBy: 'a migration (the suite)' });
      const three = said().slice(one.length + two.length);
      if (!full) return { one, two, three, four: [], five: [], all: lines };   // the red needs (1)–(3) only
      W.dirty(fileOf('wait-d.json'), { produce: () => '{"d":1}' });   // (4) an unheld write: the clock stands, a wait of no length — nothing said
      W.flushSync([fileOf('wait-d.json')], { waitedBy: 'a person\'s press (the suite)' });
      const four = said().slice(one.length + two.length + three.length);
      held('wait-a.json', LIFT);   // (5) the same store and the same kind of caller again within the minute: not said again
      const t5 = t; W.dirty(fileOf('wait-a.json'), { produce: () => '{"a":2}' });
      W.flushSync([fileOf('wait-a.json')], { budgetMs: 600000, waitedBy: 'a person\'s press (the suite)' });
      const five = said().slice(one.length + two.length + three.length + four.length);
      return { one, two, three, four, five, waited5: t - t5, since1: t - 1e9, holds: ['wait-a.json', 'wait-b.json'].map((b) => S.applied(b).length).join(), all: lines };
    } finally { S.unhold('wait-a.json'); S.unhold('wait-b.json'); if (late) S.meet('wait-a.json'); try { W.stop(); } catch { } }
  };
  const got = waitScene(SW);
  // the scene is read before its lines are: three holds in force, the second wait on a long one and inside the first line's minute — else NOT FORMED, a red of its own
  ok(got.holds === '2,1' && got.waited5 === 3600 && got.since1 < 60000, `⑤ THE SCENE FORMED (else the legs below judge nothing): the holds applied (${got.holds}), the repeated wait ${got.waited5} ms long, all within ${got.since1} ms of the writer's clock`, got);
  const secs = (l) => Number((/WAITED (\d+\.\d+) s/.exec(l || '') || [])[1]);
  ok(got.one.length === 1 && /WAITED \d+\.\d+ s on wait-a\.json's write \(a person's press \(the suite\)\) — it landed$/.test(got.one[0]) && secs(got.one[0]) >= 0.25 && !got.one[0].includes(path.sep + 'wait-a'),
    `⑤ a synchronous flush that waited on a held write says ONE line by the store's name, how long, the caller's kind, landed: «${got.one[0]}»`, got.all);
  ok(got.two.length === 1 && /on wait-b\.json's write \(a close \(the suite\)\) — it was still in flight at the bound$/.test(got.two[0]) && secs(got.two[0]) >= 0.25,
    `⑤ a wait that ended at its bound says so: «${got.two[0]}»`, got.all);
  ok(got.three.length === 1 && /on wait-b\.json's write \(a migration \(the suite\); it asked for wait-c\.json\) — it landed$/.test(got.three[0]),
    `⑤ a wait behind another store's write names that store and the one asked for: «${got.three[0]}»`, got.all);
  ok(got.four.length === 0 && got.five.length === 0, `⑤ a short wait says nothing (${got.four.length} lines); the same store and kind of caller within the minute are not said again (${got.five.length} lines)`, got.all);
  // 主开发 r15621: A THREAD THAT COMES LATE to the held write (a slow runner), placed by a fact: it meets the write only once the loop has read
  // its clock past the read that lifts a hold. The scene forms all the same; the clock that went on from the first read lifts a hold nobody met
  const LATE = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(dirOf('late'), 'ctl')), away = (b) => path.join(path.dirname(LATE.path), 'away-' + b);
  LATE.keepAway = (b) => fs.writeFileSync(away(b), '1'); LATE.meet = (b) => { try { fs.unlinkSync(away(b)); } catch { } };
  fs.writeFileSync(LATE.path, anchored(fs.readFileSync(LATE.path, 'utf8'), "  if (m.ev === 'write' && fs.existsSync(die))", "  for (const end = Date.now() + 60000; m.ev === 'write' && fs.existsSync(path.join(CTL, 'away-' + b)) && Date.now() < end;) Atomics.wait(Z, 0, 0, 5);\n  if (m.ev === 'write' && fs.existsSync(die))", 'the thread that comes late'));
  const lateOn = waitScene(SW, { S: LATE, late: true });
  ok(lateOn.holds === '1' && lateOn.one.length === 1 && secs(lateOn.one[0]) >= 0.25, `⑤ a thread that meets the write late: the hold is in force all the same, and its wait is said: «${lateOn.one[0]}»`, lateOn);
  LATE.clearApplied('wait-a.json');
  const lateBy = waitScene(SW, { S: LATE, late: true, byRead: true });
  ok(lateBy.holds === '0', `⑤ RED CONTROL — the clock that goes on from the leg's first read: the hold is lifted before the thread meets the write, and nothing is held (applied ${lateBy.holds}) — the scene of run 51114900986, NOT FORMED`, lateBy);
  const RED = asModule('src/store-writer.js', anchored(srcOf('src/store-writer.js'), '    if (!f || !(waitedMs >= WAIT_SAY_MS)) return;\n', '    return;\n', 'the release: the wait not said'));
  const red = waitScene(RED, { full: false });
  ok(red.one.length === 0 && red.two.length === 0 && red.three.length === 0, `⑤ RED CONTROL — 2.369.430's writer: the same held waits leave no line naming the store (${red.one.length + red.two.length + red.three.length} lines)`, red.all);
}

report();
