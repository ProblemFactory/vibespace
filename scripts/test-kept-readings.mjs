#!/usr/bin/env node
// test-kept-readings — NO DECISION LOOKS AT A FILE OF PAST READINGS ON THE LOOP (row B-f8f8 step 1, 主开发 r18183 (2) / r18220 (5), lane
// hub-loop-stalls). Every pass of a pool asks the estimate of each member, and the estimate asked that member's file under usage-anchors/
// on the loop: one look at its times, and 13 calls more to read a line back that the hub itself had just written. Now the estimator KEEPS
// those lines (src/usage-estimator.js keepWith): each file read whole once, off the loop; a line enters in the step that queues it. The
// REAL store, estimator, queue and store writer over a throwaway folder of invented readings; COUNTS of the synchronous calls there.
//   ① from the first ask on, through the read, new lines, their landings, the relearns: not one synchronous call in the folder — RED (an
//     estimator nobody hands the store): a look a member at every ask, and the reads after a line
//   ② what is kept is what the file holds: the lines, the meta, the rates, the estimate and the burn of an estimator that reads the files
//   ③ before its read has landed a member is NOT KNOWN: no estimate, no burn claim, the pool on its raw readings — RED: taken for a member
//     with no past readings, passed over beside the estimated ones. Nor is one whose bytes are here and whose accounts are not taken in yet —
//     RED: an estimate from a part of its accounts, kept for half a minute
//   ④ a line queued while the read is out stands in the kept lines exactly once, whether it landed before the bytes were read or behind
//     them — RED: gone
//   ⑤ (r18220 (5)) a line the queue gives up on a storage that does not answer is on no disk: what was kept goes and is read again — RED:
//     the estimate goes on with it
//   ⑥ a file rewritten by a repair is read again — RED: the old lines stand
//   ⑦ a read that fails: not known, said once, one try a window whoever asks; it heals by itself. One that never comes back is such a read too —
//     RED: everybody joins it for good
//   ⑧ lines the cache may not hold: the relearn reads them off the loop, its rates are those of the file
//   ⑨ the ledger's own log of who paid: read off the loop by the walk, before its first row; an entry of the seconds the read is out kept, and one
//     queued before it that lands while it is out — RED: lost; its one-time pass's mark is looked for once
// Run: node scripts/test-kept-readings.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { anchored, landedFile } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { rmWorld, world, near, bucketsAt, NOW, EST } from './usage-relearn-world.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const { storeWriter } = require(path.join(REPO, 'src/store-writer.js'));
const M = mutantCopies('kept-readings', REPO), E_SRC = fs.readFileSync(path.join(REPO, 'src/usage-estimator.js'), 'utf8');
const copy = (from, to, tag) => M.load('src/usage-estimator.js', anchored(E_SRC, from, to, tag), tag);
const tick = () => new Promise((r) => setImmediate(r));
const until = async (cond, ms = 8000) => { const t0 = performance.now(); while (!cond()) { if (performance.now() - t0 > ms) { console.log(`  (a wait of this suite ran out: ${String(cond).slice(0, 160)})`); return false; } await new Promise((r) => setTimeout(r, 3)); } return true; };
const said = []; { const real = console.warn; console.warn = (...a) => { const s = a.map(String).join(' '); if (/could not be read|the storage has not answered/.test(s)) said.push(s); else real(...a); }; }

// THE COUNTER: every synchronous fs call on a path under `dir`, or on a descriptor opened there
const CALLS = ['statSync', 'lstatSync', 'readFileSync', 'openSync', 'readSync', 'readdirSync', 'existsSync', 'accessSync', 'fstatSync', 'closeSync', 'appendFileSync', 'writeFileSync', 'mkdirSync', 'renameSync', 'unlinkSync'];
function counter(dir) {
  const real = {}, fds = new Set(), seen = [];
  const under = (p) => typeof p === 'string' && path.resolve(p).startsWith(dir);
  for (const k of CALLS) {
    real[k] = fs[k];
    fs[k] = function (p0, ...a) {
      if (under(p0) || (typeof p0 === 'number' && fds.has(p0))) seen.push(`${k} ${typeof p0 === 'string' ? path.basename(p0) : 'fd'}`);
      const r = real[k].call(this, p0, ...a);
      if (k === 'openSync' && under(p0)) fds.add(r);
      return r;
    };
  }
  return { take: () => seen.splice(0).filter((x) => !/rates\.json|^mkdirSync usage-anchors$/.test(x)), end: () => { for (const k of CALLS) fs[k] = real[k]; } };   // the rates file is the estimator's own: read once a life (its folder made then), written by the store writer
}
// a read of `fp` held off the loop until `open()`; `after`: its bytes are taken first (`bytes`: it has them) and held then
function holdRead(fp, { after = false } = {}) {
  const real = fs.promises.readFile; let open, has, out = 0; const gate = new Promise((r) => { open = r; }), bytes = new Promise((r) => { has = r; });
  fs.promises.readFile = async function (p, ...a) { if (p !== fp || out++) return real.call(this, p, ...a); if (after) { const b = await real.call(this, p, ...a); has(); await gate; return b; } await gate; return real.call(this, p, ...a); };
  return { open, bytes, out: () => out, end: () => { fs.promises.readFile = real; } };
}

const SHAPE = { rows: 600, pairs: [300, 200, 120, 120], steps: [2, 20, 60, 20] }, ACCTS = ['sub-a', 'sub-b', 'sub-c', 'sub-d'], KEY = { 'sub-a': 'email:a@x', 'sub-b': 'email:b@x', 'sub-c': 'org:c', 'sub-d': 'org:merged' };
let seed = 40;
function scene(EM = EST, { keeps = true, live = 0 } = {}) {
  const w = world(REPO, { seed: ++seed, ...SHAPE });
  w.append(ACCTS.map((acct, i) => { const r = w.mkRow(NOW - 180e3 - i * 1000, { acct, atype: 'subscription', be: 'claude', model: 'claude-opus-5-5', i: 300000, o: 2000, rid: `now-${seed}-${i}` }); delete r.host; return r; }));   // what each spent in the last ten minutes: its burn stands on it
  const make = (mod) => { const e = new mod.UsageEstimator({ anchorsDir: w.adir, usageHistory: w.uh, resolveIdentity: w.est.resolveIdentity, lagS: 20 }); e.relearnIdleNext = (fn) => setTimeout(fn, 5); return e; };   // a learn that waits for a read looks again soon, not after its second
  const est = make(EM), store = new w.UA.UsageAnchors({ dataDir: w.data });
  if (live) est.linesLiveMaxBytes = live;
  if (keeps) est.keepWith(store);
  const raw = (at) => ({ fetchedAt: at, ...bucketsAt(at) });
  let at = NOW - 50e3;
  const s = {
    w, est, store, raw,
    primed: async () => { await store.prime(); est.primeIfCold(); return until(() => !est._ledgerLoading()); },
    ask: () => ACCTS.map((a) => { const r = raw(NOW - 3600e3); return { est: est.estimateFor(a, r, NOW), burn: est.burnFor(a, NOW), pool: est.poolEstimateFor(a, r, NOW), basis: est.basisRaw(ACCTS) }; }),
    settled: () => until(() => ACCTS.every((a) => { const k = KEY[a]; est.ratesFor(k); const c = est._rateCache.get(k); return !!(c && c.rates && !c.stale && !c.partial) && !(est._folds && est._folds.get(k)) && !!est._metaOf(k); })),
    line: (acct, x = {}) => { at += 100; const cache = { fetchedAt: at, source: 'statusline', ...((b) => ({ fiveHour: { utilization: b.fiveHour.u, resetsAt: b.fiveHour.resetsAt }, sevenDay: { utilization: b.sevenDay.u, resetsAt: b.sevenDay.resetsAt } }))(bucketsAt(at)) }; return store.maybeRecord({ identityKey: KEY[acct], accountId: acct, cache, costSince: { total: 0.4, byFamily: { opus: 0.4 }, requests: 1 }, landed: () => est.invalidate(KEY[acct]), ...x }) && at; },
    file: (acct) => est._file(KEY[acct]),
    onDisk: (acct) => fs.readFileSync(landedFile(est._file(KEY[acct])), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)),
    reader: () => { const e = make(EST); return e; },
    end: () => { est.close(); rmWorld(w); },
  };
  return s;
}
const kept = (s, acct) => s.est.withView(null, () => { try { return s.est.lines(KEY[acct]); } catch (e) { return e.code; } });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ═══ ① + ② ═══
console.log('① no synchronous call in the folder of past readings, from the first ask on; ② and what is kept is what the files hold');
async function through(keeps) {
  const s = scene(EST, { keeps }), c = counter(s.w.adir);
  try {
    const out = { first: 0, steady: 0, line: 0, learnt: 0 };
    s.ask(); await s.primed(); s.ask(); const up = await s.settled(); out.first = c.take().length;
    s.est._estMemo.clear(); s.ask(); out.steady = c.take().length;
    s.line('sub-a'); s.line('sub-a'); s.line('sub-c'); s.est._estMemo.clear(); s.ask(); out.line = c.take().filter((x) => !/^(?:mkdir|append)/.test(x)).length;
    await s.store.settled(KEY['sub-a']); await s.store.settled(KEY['sub-c']); const again = await s.settled(); s.est._estMemo.clear(); s.ask(); out.learnt = c.take().length;
    return { s, c, out, up, again };
  } catch (e) { c.end(); s.end(); throw e; }
}
{
  const r = await through(true); r.c.end();
  ok(r.up && r.again && same(r.out, { first: 0, steady: 0, line: 0, learnt: 0 }), `① the first learn, a pass, three new lines and the relearns behind them: ${JSON.stringify(r.out)} synchronous calls`, r.out);
  const s = r.s, R = s.reader();
  for (const a of ACCTS) landedFile(s.file(a));
  R.primeIfCold(); await until(() => !R._ledgerLoading());
  await until(() => ACCTS.every((a) => { R.ratesFor(KEY[a]); const c = R._rateCache.get(KEY[a]); return !!(c && c.rates && !c.stale) && !(R._folds && R._folds.get(KEY[a])); }));
  const metaOf = (e, a) => { const m = e._metaOf(KEY[a]); return m && { named: m.named, lastTs: m.lastTs, lastGlobalTs: m.lastGlobalTs, last: m.last, n: m.n, predict: m.predict.length }; };
  s.est._estMemo.clear();
  const odd = ACCTS.filter((a) => !same(kept(s, a), R.lines(KEY[a])) || !same(metaOf(s.est, a), metaOf(R, a)) || !near(s.est._rateCache.get(KEY[a]).rates, R._rateCache.get(KEY[a]).rates)
    || !near(s.est.estimateFor(a, s.raw(NOW - 3600e3), NOW), R.estimateFor(a, s.raw(NOW - 3600e3), NOW)) || !near(s.est.burnFor(a, NOW), R.burnFor(a, NOW)));
  const burns = ACCTS.filter((a) => Object.keys(s.est.burnFor(a, NOW)).length > 0);
  ok(odd.length === 0 && burns.length === ACCTS.length && kept(s, 'sub-a').length === SHAPE.pairs[0] + 2, `② four members: lines, meta, rates, estimate and burn are those of an estimator that reads the files (${kept(s, 'sub-a').length} lines of one of them, two of them queued here)`, { odd, burns });
  R.close(); s.end();
  const red = await through(false); red.c.end(); red.s.end();
  ok(red.out.steady >= ACCTS.length && red.out.learnt > red.out.steady, `① RED CONTROL an estimator nobody hands the store: ${red.out.steady} calls a pass, ${red.out.learnt} once three new lines have landed`, red.out);
}

// ═══ ③ ═══
console.log('③ a member whose past readings are not read yet is not known');
async function unread(EM) {
  const s = scene(EM);
  try {
    await s.primed(); await s.settled(); const before = s.est.basisRaw(ACCTS);
    const h = holdRead(s.file('sub-b'));
    try {
      s.est._keptDrop(s.file('sub-b')); s.est._estMemo.clear();
      const e = s.est.estimateFor('sub-b', s.raw(NOW - 3600e3), NOW), out = { before, est: e, burn: s.est.burnFor('sub-b', NOW), raw: s.est.basisRaw(ACCTS), other: !!s.est.estimateFor('sub-a', s.raw(NOW - 3600e3), NOW) };
      await until(() => h.out() > 0); h.open();
      out.lands = await until(() => !s.est.basisRaw(ACCTS) && !!s.est.estimateFor('sub-b', s.raw(NOW - 3600e3), NOW), EM === EST ? 8000 : 40); out.burns = Object.keys(s.est.burnFor('sub-b', NOW)).length > 0;   // a copy that is wrong is not waited for
      return out;
    } finally { h.open(); h.end(); }
  } finally { s.end(); }
}
{
  const r = await unread(EST);
  ok(r.before === false && r.est === null && same(r.burn, {}) && r.raw === true && r.other && r.lands && r.burns, '③ no estimate of it and no burn claim, the pool reads its members raw; its read lands and it is estimated again', r);
  const Red = copy(" if (this._keeps(this._file(key)) && e && e.notRead) return 'unread';", '', '«not read yet» read as «no such file»'), x = await unread(Red);
  ok(x.raw === false && x.other, '③ RED CONTROL taken for a member with no past readings: the pool estimates the others beside it', x);
  // its bytes are here (a turn's view has them), its lines and its accounts are not taken in yet
  const between = async (EM) => { const s = scene(EM), k = KEY['sub-d']; try { await s.primed(); await s.settled(); s.est._keptDrop(s.file('sub-d')); await s.est.viewFor(k); s.est._estMemo.clear(); const e = s.est.estimateFor('sub-d', s.raw(NOW - 3600e3), NOW), b = s.est.burnFor('sub-d', NOW); return { est: !!e, burn: Object.keys(b).length > 0, kept: s.est._estMemo.size, lands: await until(() => !!s.est._metaOf(k) && !!s.est.estimateFor('sub-d', s.raw(NOW - 3600e3), NOW), EM === EST ? 8000 : 40) }; } finally { s.end(); } };
  const b = await between(EST), y = await between(copy("return this._keeps(this._file(key)) && this._sigNow(key) !== 'absent';", "return this._sigNow(key) === 'unread';", 'its bytes are here'));
  ok(!b.est && !b.burn && b.kept === 0 && b.lands, '③ its bytes are here and its accounts are not taken in yet: not known either, and nothing is kept of the answer', b);
  ok(y.burn && y.kept === 1, '③ RED CONTROL (its bytes are enough): a burn is claimed of the accounts it can name alone, and «no estimate» is kept for half a minute', y);
}

// ═══ ④ ═══
console.log('④ a line queued while the read is out');
async function between(EM, after) {
  const s = scene(EM);
  try {
    await s.primed(); await s.settled();
    const h = holdRead(s.file('sub-b'), { after });
    try {
      s.est._keptDrop(s.file('sub-b')); s.est.estimateFor('sub-b', s.raw(NOW - 3600e3), NOW); s.est._estMemo.clear(); s.est.estimateFor('sub-b', s.raw(NOW - 3600e3), NOW);
      if (!(await until(() => h.out() > 0))) return { formed: false };
      if (after) await h.bytes;   // its bytes are in hand: the read says so
      const t = s.line('sub-b'); await s.store.settled(KEY['sub-b']);   // …and on disk
      h.open(); await until(() => Array.isArray(kept(s, 'sub-b')));
      const ls = kept(s, 'sub-b');
      return { formed: true, times: ls.filter((l) => l.fetchedAt === t).length, last: ls[ls.length - 1].fetchedAt === t, whole: same(ls, s.onDisk('sub-b')) };
    } finally { h.open(); h.end(); }
  } finally { s.end(); }
}
{
  const a = await between(EST, false), b = await between(EST, true);
  ok(a.formed && a.times === 1 && a.last && a.whole, '④ it landed before the bytes were read: once', a);
  ok(b.formed && b.times === 1 && b.last && b.whole, '④ it landed behind them: once', b);
  const Red = copy('    if (out) out.since.push(line);   // a read under way may not have seen it\n', '', 'a line of the seconds of the read, not told to it'), x = await between(Red, true);
  ok(x.formed && x.times === 0, '④ RED CONTROL a read not told of it: the line is gone from what is kept', x);
}

// ═══ ⑤ ═══
console.log('⑤ a line the queue gives up');
async function givenUp(EM) {
  const s = scene(EM), W = storeWriter(), real = W.dirty, fp = s.file('sub-c');
  try {
    await s.primed(); await s.settled(); const n0 = kept(s, 'sub-c').length;
    W.dirty = function (f, o) { return f === fp ? undefined : real.call(this, f, o); };   // the storage does not answer: nothing of this file is ever written
    const big = 'x'.repeat(1.5 * 1024 * 1024), t = [0, 1, 2].map(() => s.line('sub-c', { accountIds: ['sub-c', big] }));   // the queue holds 4 MB
    await tick(); s.est.estimateFor('sub-c', s.raw(NOW - 3600e3), NOW); await until(() => Array.isArray(kept(s, 'sub-c')));
    const ls = kept(s, 'sub-c');
    return { n0, n: ls.length, there: t.map((x) => ls.filter((l) => l.fetchedAt === x).length), owed: s.store.owedLines(KEY['sub-c']).length };
  } finally { W.dirty = real; s.store._queue(s.store._name(KEY['sub-c'])).settleNow(); s.end(); }
}
{
  const r = await givenUp(EST);
  ok(r.owed === 2 && r.n === r.n0 + 2 && same(r.there, [0, 1, 1]), '⑤ three lines, room for two: the oldest is given up and is not in what is kept; the two still owed are', r);
  const Red = copy('      gone: (key) => this._keptDrop(this._file(key)),', '      gone: () => { },', 'a line given up, not told'), x = await givenUp(Red);
  ok(x.owed === 2 && same(x.there, [1, 1, 1]), '⑤ RED CONTROL nobody told: the estimate goes on with a line no disk holds', x);
}

// ═══ ⑥ ═══
console.log('⑥ a file rewritten by a repair');
async function rewritten(EM) {
  const s = scene(EM);
  try {
    await s.primed(); await s.settled(); const fp = s.file('sub-a'), n0 = kept(s, 'sub-a').length;
    const half = fs.readFileSync(fp, 'utf8').split('\n').filter(Boolean).slice(0, 100); fs.writeFileSync(fp + '.tmp', half.join('\n') + '\n'); fs.renameSync(fp + '.tmp', fp);
    s.w.UA.noteAnchorsRewritten(s.w.adir, fp);
    s.est._estMemo.clear(); s.est.estimateFor('sub-a', s.raw(NOW - 3600e3), NOW); await until(() => Array.isArray(kept(s, 'sub-a')));
    return { n0, n: kept(s, 'sub-a').length };
  } finally { s.end(); }
}
{
  const r = await rewritten(EST);
  ok(r.n0 === SHAPE.pairs[0] && r.n === 100, '⑥ said by the repair (noteAnchorsRewritten): read again, its hundred lines kept', r);
  const Red = copy('      rewritten: (file) => this._keptDrop(file ? path.resolve(String(file)) : null),', '      rewritten: () => { },', 'a rewrite, not told'), x = await rewritten(Red);
  ok(x.n === x.n0, '⑥ RED CONTROL nobody told: the old lines stand', x);
}

// ═══ ⑦ ═══
console.log('⑦ a read that fails');
{
  const s = scene(), real = fs.promises.readFile, fp = s.file('sub-b'); let tries = 0;
  try {
    await s.primed(); await s.settled(); said.length = 0;
    fs.promises.readFile = function (p, ...a) { if (p === fp) { tries++; return Promise.reject(Object.assign(new Error('EIO: a stand-in failure'), { code: 'EIO' })); } return real.call(this, p, ...a); };
    s.est._keptDrop(fp); s.est._estMemo.clear();
    const e = [];
    for (let k = 0; k < 20; k++) { e.push(s.est.estimateFor('sub-b', s.raw(NOW - 3600e3), NOW)); for (let j = 0; j < 4; j++) await tick(); await new Promise((r) => setTimeout(r, 2)); }
    const lines = said.filter((x) => /could not be read \(EIO\)/.test(x));
    ok(tries === 1 && e.every((x) => x === null) && lines.length === 1 && !lines[0].includes(s.w.adir), '⑦ twenty asks: one try, no estimate, one journal line without its path', { tries, lines, e: e.filter(Boolean).length });
    fs.promises.readFile = real; for (const v of s.est._notReadMarks.values()) v.retryAt = 0;   // its window over
    ok(await until(() => !!s.est.estimateFor('sub-b', s.raw(NOW - 3600e3), NOW)), '⑦ the storage answers again and its window is over: the next ask brings it back');
  } finally { fs.promises.readFile = real; s.end(); }
}
{
  const never = async (EM) => { const s = scene(EM), fp = s.file('sub-b'); try { await s.primed(); await s.settled(); said.length = 0; const h = holdRead(fp), ask = () => s.est.estimateFor('sub-b', s.raw(NOW - 3600e3), NOW); try { s.est.viewReadMs = 30; s.est._keptDrop(fp); s.est._estMemo.clear(); const first = ask(), given = await until(() => said.some((x) => /could not be read \(ETIMEDOUT\)/.test(x)), EM === EST ? 8000 : 150); delete s.est.viewReadMs; const again = () => { for (const v of (s.est._notReadMarks || new Map()).values()) v.retryAt = 0; return ask(); }; for (let i = 0; i < 3; i++) { again(); await new Promise((r) => setTimeout(r, 10)); } const stood = h.out(); if (EM === EST) h.open(); return { first, given, stood, back: await until(() => !!again(), EM === EST ? 8000 : 40), reads: h.out() }; } finally { h.open(); h.end(); } } finally { s.end(); } };
  const r = await never(EST), x = await never(copy('buf = await this._readOnce(fp);', 'buf = await fs.promises.readFile(fp);', 'a read with no end'));
  ok(r.first === null && r.given && r.stood === 1 && r.back && r.reads >= 2, '⑦ a read without an answer is given up and said; while it stands there nobody asks the file a second time, whatever its window says (主开发 r18912); it comes back, and the next ask reads anew: estimated again', r);
  const y = await never(copy('if (out.has(fp)) return Promise.reject(noAnswer());', '', 'no look at what is out')); ok(y.stood > 1, '⑦ RED CONTROL (nobody looks at what is out): one more stands there at each window', y);
  ok(!x.given && !x.back && x.reads === 1, '⑦ RED CONTROL (waited for without end): every ask joins the one that never comes back', x);
}

// ═══ ⑧ ═══
console.log('⑧ lines the cache may not hold');
{
  const s = scene(EST, { live: 1000 }), c = counter(s.w.adir);
  try {
    const p = await s.primed(), up = await s.settled(); s.line('sub-a'); await s.store.settled(KEY['sub-a']); const again = await s.settled(), calls = c.take();
    const R = s.reader(); c.end();
    ok(p && up && again && calls.length === 0 && s.est._lineCache.size < ACCTS.length, `⑧ ${s.est._lineCache.size} of ${ACCTS.length} members' lines in the cache: every one learned, and learned again behind a new line, with no synchronous call`, { p, up, again, calls: calls.slice(0, 6) });
    const ls = R.lines(KEY['sub-a']), want = EST.learnRates(ls, { priors: s.est.priorsFor(KEY['sub-a']), costFn: s.est._costFn(s.est.accountIdsFor(KEY['sub-a'], [], ls)) });
    ok(ls.length === SHAPE.pairs[0] + 1 && near(s.est._rateCache.get(KEY['sub-a']).rates, want), '⑧ …and its rates are the ones the file teaches, the new line in it');
    R.close();
  } finally { c.end(); s.end(); }
}

// ═══ ⑨ ═══
console.log('⑨ the ledger\'s own log of who paid');
{
  const H_SRC = fs.readFileSync(path.join(REPO, 'src/usage-history.js'), 'utf8');
  const log = async (HM, hold, { early = false } = {}) => {   // `early`: an entry is queued before the read begins, and lands while it is out
    const w = world(REPO, { seed: ++seed, ...SHAPE }), hist = path.join(w.data, 'usage-history'), fp = path.join(hist, 'attribution.ndjson');
    fs.writeFileSync(fp, JSON.stringify({ sid: 'made-up-1', acct: 'sub-a', pool: null, ts: NOW - 7200e3 }) + '\n'); fs.writeFileSync(path.join(hist, '.attrib-rebake-v1'), '{}');   // the one-time pass is behind it: it reads the log itself
    const uh = new HM.UsageHistory({ dataDir: w.data, homeDir: w.data }), c = counter(hist), h = hold ? holdRead(fp, { after: true }) : null, W = storeWriter(), real = W.dirty, owed = [], says = (sid, acct) => uh.recordAttribution({ sid, acct, ts: NOW - 60e3 });
    try {
      if (early) { W.dirty = function (f, o) { if (f !== fp) return real.call(this, f, o); owed.push([f, o]); }; says('made-up-3', 'sub-c'); }
      const run = uh.scan(true);   // the walk's own road: it reads the log before its first row
      if (h) { await until(() => h.out() > 0); await h.bytes; if (early) { W.dirty = real; for (const a of owed) W.dirty(...a); } else says('made-up-2', 'sub-b'); landedFile(fp); h.open(); }
      await run; c.take();
      const map = uh._attribMap(), reads = c.take().filter((x) => /attribution/.test(x)).length;
      return { reads, one: (map['made-up-1'] || []).length, two: (map['made-up-2'] || []).length, ...(early ? { early: (map['made-up-3'] || []).length } : {}) };
    } finally { W.dirty = real; if (h) { h.open(); h.end(); } c.end(); rmWorld(w); }
  };
  const HM = require(path.join(REPO, 'src/usage-history.js')), a = await log(HM, false), b = await log(HM, true);
  ok(same(a, { reads: 0, one: 1, two: 0 }), '⑨ read off the loop: the walk\'s first row asks what is kept', a);
  ok(b.one === 1 && b.two === 1, '⑨ an entry of the seconds the read is out, on disk before its bytes are taken in, is there', b);
  const Red = M.load('src/usage-history.js', anchored(H_SRC, 'if (told === (this._attribTold || 0) && at === q.rewrites()', 'if (at === q.rewrites()', 'the read not asked whether an entry came'), 'attrib-told'), x = await log(Red, true);
  ok(x.one === 1 && x.two === 0, '⑨ RED CONTROL the read taken as it is: that entry is lost until the next start', x);
  const Red2 = M.load('src/usage-history.js', anchored(H_SRC, 'this._attribTake(data, 0, owed);', 'this._attribTake(data, 0);', 'the queue asked behind the read alone'), 'attrib-owed'), e = await log(HM, true, { early: true }), y = await log(Red2, true, { early: true });
  ok(e.one === 1 && e.early === 1, '⑨ an entry queued before the read, which lands while it is out, is there once: the queue is asked before the read too', e);
  ok(y.one === 1 && y.early === 0, '⑨ RED CONTROL (the queue asked behind the read alone): it is in neither, and that conversation stays on the account before', y);
  const Red3 = M.load('src/usage-history.js', anchored(H_SRC, "      await this._walkWait('which account each conversation spent on', () => this._attribReady());", '      ', 'a walk that does not read it'), 'attrib-walk'), z = await log(Red3, false);
  ok(z.reads === 1, '⑨ RED CONTROL (a walk that does not read it first): the first row reads the whole log on the loop', z);
  const w = world(REPO, { seed: ++seed, ...SHAPE }), uh = new HM.UsageHistory({ dataDir: w.data, homeDir: w.data });
  fs.writeFileSync(path.join(uh.dir, '.attrib-rebake-v1'), '{}');
  const c = counter(uh.dir); for (let k = 0; k < 5; k++) uh._maybeRebakeAttribution(); const looks = c.take(); c.end(); rmWorld(w);
  ok(looks.length === 1, `⑨ five walks look once for the mark of the pass that ran long ago`, looks);
}
report();
