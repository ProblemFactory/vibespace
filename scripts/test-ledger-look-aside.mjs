#!/usr/bin/env node
// test-ledger-look-aside — row B-9a2a (主开发 r17908 (a)): THE HUB'S LEDGER IS LOOKED AT OFF THE LOOP. Once a second whichever reader came first (the pool, the usage
// window, an estimate) listed the ledger's folder, asked every month's file for its size and read the new bytes, all in its own turn: a disk that did not answer held
// the whole hub. Now one pass at a time looks aside (_lookAside) and lands what it found; the readers answer from what is loaded.
//   §1 NO READER ASKS THE DISK: every sync reader and the whole pass, counted; what lands is a synchronous load's, to the byte. CONTROL: the other road (every other instance's)
//   §2 A DISK THAT DOES NOT ANSWER: the readers answer at once, one look stands and no second; the pool's two writers wait from the first moment (RED: a gate that does not ask);
//      an async reader waits, but not for ever; past the bound the ledger says «loading»; when the disk answers, each is told once
//   §3 NO HALF BATCH, what a look in one turn had for nothing: an append in flight, one that begins while the sizes are read, a commit's slices. RED: each rule cut
//   §4 A READER BETWEEN TWO SLICES lands the rest from memory (RED: a reader that does not counts a part and nothing says so); past the takeover bound it is named «loading» and waited for
//   §5 A REWRITTEN MONTH is told by the same words on both roads; a folder that cannot be listed changes nothing, and is said once
//   §6 SLICES OF ANY SIZE: rows, places and append-only proofs = the synchronous pass's, with the bytes in memory and with each slice asked for
// Run: node scripts/test-ledger-look-aside.mjs (no network, no worker)
import { anchored, scratchDir } from './scratch.mjs';   // FIRST (§113)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { onShardAppend } from './lib/shard-append.mjs';
import { checker } from './lib/check.mjs';
import { armWatchdog } from './suite-watchdog.mjs';

const REPO = path.resolve(new URL('..', import.meta.url).pathname), require = createRequire(import.meta.url);
const { UsageHistory } = require('../src/usage-history.js'), { costBetweenMulti } = require('../src/usage-anchors.js'), { wholeLedgerGate } = require('../src/usage-estimator.js');
armWatchdog();
const { ok, report } = checker();
const TMP = scratchDir('ledger-look-aside'), MU = mutantCopies('ledger-look-aside', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8'), SRC = read('src/usage-history.js');
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { } });
const alive = setInterval(() => { }, 1000);   // the ledger's own pauses never hold a process open (a hub has its port): here something must, or a leg that waits on one ends the suite
const copy = (from, to, tag) => MU.load('src/usage-history.js', anchored(SRC, from, to, tag), tag).UsageHistory;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), turn = () => new Promise((r) => setImmediate(r)), DAY = 86400e3, T = Date.now();
const till = async (fn) => { for (const end = performance.now() + 8000; !fn(); await turn()) if (performance.now() > end) return false; return true; };
const gate = () => { const g = {}; g.shut = new Promise((r) => { g.open = r; }); g.here = new Promise((r) => { g.came = r; }); return g; };
const first = (p) => Promise.race([p.then((v) => v || 'answered'), turn().then(turn).then(() => 'waits')]);
const month = (ts) => `events-${new Date(ts).toISOString().slice(0, 7)}.ndjson`, NOWM = month(T), OLDM = month(T - 32 * DAY);
const row = (i, { ts = T - 60e3, pad = 0 } = {}) => JSON.stringify({ rid: `req_${i}`, mid: `msg_${i}`, ts: ts + i, sid: `s${i % 5}`, be: 'claude', model: 'claude-opus-4-1', acct: null, i: 100 + i, o: 10, cw5: 5, cw1: 0, cr: 1000, ...(pad ? { cwd: '/srv/' + 'w'.repeat(pad) } : {}) }) + '\n';
const rows = (a, n, o) => Array.from({ length: n }, (_, k) => row(a + k, o)).join('');
const remote = (i) => JSON.stringify({ rid: `r${i}`, ts: T - 30e3 + i, sid: 'sr', model: 'claude-opus-5-5', cwd: '/srv/app', origin: 'main', i: 13, cw5: 1, cw1: 0, cr: 500, o: 9 }) + '\n';

/** one ledger of two months, loaded; `hub`: from here on it is the hub's (its first load landed) */
let made = 0;
function world(UH = UsageHistory, { hub = true, text = rows(100, 20), old = rows(0, 20, { ts: T - 32 * DAY }) } = {}) {
  const dir = path.join(TMP, `w${++made}`), base = path.join(dir, 'usage-history'); fs.mkdirSync(base, { recursive: true });
  fs.writeFileSync(path.join(base, OLDM), old); fs.writeFileSync(path.join(base, NOWM), text);
  const u = new UH({ dataDir: dir, homeDir: path.join(dir, 'home') }); u.warm(); u.firstLoadInWorker = hub; u._requestRebuild = () => Promise.resolve();   // no thread is started here: what would be rebuilt is asked for, and counted in §5
  const w = { u, base, dir, file: path.join(base, NOWM), n: () => u._evCache.events.length + u._evCache.cold.n, due: () => { u._evCache.checkedAt = 0; }, add: (t, f = w.file) => fs.appendFileSync(f, t) };
  return w;
}
/** what a cache holds of its files: the rows in their order, each shard's place and its append-only proof */
const facts = (u) => { const c = u._evCache; return [c.events.map((e) => e.rid), c.cold.n, [...c.rids].sort(), c.hotBytes, [...c.consumed], [...c.marks].map(([f, m]) => [f, m.ino, m.mtimeMs, m.probe.toString('hex')])]; };
const twin = (w, o = {}) => { const u = Object.assign(new UsageHistory({ dataDir: w.dir, homeDir: path.join(w.dir, 'home') }), o); u.warm(); return u; };
/** the synchronous disk calls on this ledger's folder while `fn` runs (its promise too) */
const SYNC = ['readdirSync', 'statSync', 'lstatSync', 'openSync', 'readSync', 'readFileSync', 'existsSync', 'closeSync'];
async function onLoop(w, fn) {
  const seen = [], real = {}, fds = new Set();
  for (const k of SYNC) { real[k] = fs[k]; fs[k] = function (p, ...a) { const its = typeof p === 'number' ? fds.has(p) : String(p).startsWith(w.base); if (its) seen.push(k); const r = real[k].call(this, p, ...a); if (its && k === 'openSync') fds.add(r); return r; }; }
  try { await fn(); } finally { for (const k of SYNC) fs[k] = real[k]; }
  return seen;
}
/** one asynchronous disk call held (`verb` on a path that ends with `end`): `on(n)` is awaited before the n-th goes to the disk → undo */
function held(verb, end, on) { const real = fs.promises[verb]; let n = 0; fs.promises[verb] = async function (p, ...a) { if (String(p).endsWith(end)) await on(++n); return real.call(fs.promises, p, ...a); }; return () => { fs.promises[verb] = real; }; }
const readers = (u) => { u._loadEvents(); u.arrivalSeq(); u._evCountUpTo(Infinity); u.sourceWatermarks(); u.hostAccountsIn(['h'], T - DAY, T); u.ledgerLoading(); return costBetweenMulti(u, [null], T - DAY, T); };
const quiet = async (fn) => { const real = [console.warn, console.log], said = []; console.warn = console.log = (...a) => said.push(a.join(' ')); try { await fn(); } finally { [console.warn, console.log] = real; } return said; };

console.log('§1 no reader asks the disk');
{
  const w = world(); w.add(rows(200, 3)); w.due();
  let at = 0; const asked = await onLoop(w, async () => { readers(w.u); at = w.n(); await w.u._evCache.absorbing; });
  ok(asked.length === 0 && at === 40, `three new rows are due: every reader answers from the ${at} rows it has, and neither they nor the pass that reads the new ones makes a synchronous call on the ledger's folder (${asked.length})`, asked);
  ok(w.n() === 43 && same(facts(w.u), facts(twin(w))), `…then all ${w.n()} are there: rows, places and proofs are a synchronous load's`);
  const o = world(UsageHistory, { hub: false }); o.add(rows(200, 3)); o.due(); const there = await onLoop(o, () => { readers(o.u); });
  ok(there.includes('readdirSync') && there.includes('statSync') && there.includes('readSync') && o.n() === 43, `CONTROL (every other instance: a migration, a test, the reading thread): the first reader lists, asks and reads in its own turn (${there.length} calls), and has the rows at once`);
  w.due(); w.u._loadEvents(); const one = w.u._evCache.absorbing; await one; const before = w.u._evCache.checkedAt; w.u._loadEvents();
  ok(!w.u._evCache.absorbing && w.u._evCache.checkedAt === before, 'a second ask inside the second starts no look');
}

console.log('§2 a disk that does not answer');
async function stuck(E = wholeLedgerGate) {
  const w = world(), g = gate(), o = { said: [], sweeps: 0, wholes: 0 }; let looks = 0; w.u.rowsLateMs = 1e7;
  const undo = held('readdir', 'usage-history', (n) => { looks = n; return g.shut; });
  try {
    await w.u.ingestRemoteEvents('host-m', 'M', remote(1));   // it landed in its file; the look that would read it back stands
    const cost = readers(w.u); w.due(); readers(w.u); await turn(); w.due(); readers(w.u); await turn();
    Object.assign(o, { rows: w.n(), looks, loading: w.u.ledgerLoading(), partial: !!cost.partial });
    const door = E({ ledger: w.u, log: (l) => o.said.push(l), onWhole: () => { o.wholes++; o.wholeRows = w.n(); } });
    o.run = door.run(() => { o.sweeps++; o.sweptRows = w.n(); }); o.holds = door.holds(); o.silent = o.said.length;
    const ask = w.u.aggregateAsync({ to: T + DAY }); o.async = await first(ask);
    w.u.rowsLateMs = 1e-6; o.late = w.u.ledgerLoading(); o.latePartial = !!readers(w.u).partial; door.holds();
    o.past = (await w.u.aggregateAsync({ to: T + DAY })).totals.requests;
    g.open(); o.answered = (await ask).totals.requests; await till(() => o.wholes && !w.u._evCache.absorbing); o.end = w.u.ledgerLoading(); o.rowsAfter = w.n();
  } finally { g.open(); undo(); }
  return o;
}
{
  const r = await stuck();
  ok(r.rows === 40 && r.looks === 1 && r.loading === null && r.partial === false, `the folder's listing does not come: the readers answer from the ${r.rows} rows they have, three asks wait on ${r.looks} look`, r);
  ok(r.run === 'waiting' && r.holds === true && r.silent === 0, 'the two that write from the ledger wait for the hub\'s own new row from the first moment, and say nothing of a wait of some milliseconds', r);
  ok(r.async === 'waits' && r.late && r.late.late === true && r.latePartial === true && r.past === 40 && r.said.length === 1 && /^ledger still loading/.test(r.said[0]), `an async reader waits for it; past the bound the ledger says «loading», a cost says it is a part, the wait is said once, and a new ask is answered from the ${r.past} rows there are`, r);
  ok(r.answered === 41 && r.sweeps === 1 && r.sweptRows === 41 && r.wholes === 1 && r.wholeRows === 41 && r.end === null && r.rowsAfter === 41, 'the disk answers: the reader that waited, the sweep and the pools\' decision each come once, on every row', r);
  const EST = MU.load('src/usage-estimator.js', anchored(read('src/usage-estimator.js'), " || (typeof ledger.rowsUnderWay === 'function' ? ledger.rowsUnderWay() : null)", '', 'the gate does not ask for rows under way'), 'gate-deaf').wholeLedgerGate;
  const x = await stuck(EST);
  ok(x.run === 'ran' && x.sweptRows === 40, `RED (a gate that asks only for «loading»): the sweep writes from ${x.sweptRows} rows while the hub's own 41st is on its way`, x);
}

console.log('§3 no half batch');
/** a batch of six rows whose write stops in the middle: `during` = it begins while the look reads the sizes; else it is in flight before */
async function halved(UH, during) {
  const w = world(UH), g = gate(), o = {}; let ingest = null, undoStat = () => { };
  const undo = onShardAppend(async (f, t, write) => { const at = Math.floor(t.length / 2); await write(t.slice(0, at)); g.came(); await g.shut; return write(t.slice(at)); });
  const begin = async () => { ingest = w.u.ingestRemoteEvents('host-m', 'M', [1, 2, 3, 4, 5, 6].map(remote).join('')); await g.here; };
  try {
    if (during) undoStat = held('stat', NOWM, (n) => (n === 1 ? begin() : null)); else await begin();
    w.due(); w.u._loadEvents(); await w.u._evCache.absorbing; o.half = w.n();
    undoStat(); g.open(); await ingest; await w.u.whenWarm(); o.after = w.n();
  } finally { undoStat(); g.open(); undo(); }
  return o;
}
{
  const a = await halved(UsageHistory, false), b = await halved(UsageHistory, true);
  ok(a.half === 40 && a.after === 46, `a look while a batch is half written: ${a.half} rows, the ledger before it; all ${a.after} once it landed`, a);
  ok(b.half === 40 && b.after === 46, `a batch that BEGINS while the sizes are read: they are read again, and it is ${b.half} rows until it landed (${b.after})`, b);
  const ra = await halved(copy('this._shardSays(c, fn, st, was.before.get(fn), caps', 'this._shardSays(c, fn, st, undefined, caps', 'flight-unseen'), false), rb = await halved(copy('if (!this._lanes.begunSince(was).some((fn) => !(caps && caps.has(fn)))) break;', 'break;', 'sizes-once'), true);
  ok(ra.half > 40 && ra.half < 46 && rb.half > 40 && rb.half < 46, `RED: a look that knows of no append in flight shows ${ra.half} rows, one that takes the first sizes it read ${rb.half}: a part of the batch`, { ra, rb });
  // a commit's slices: nothing of them before the cursor write, and its own shard may grow while the sizes are read
  const commit = async (UH) => {
    const w = world(UH), sh = w.file, real = w.u._shardStats.bind(w.u); let looks = 0; w.u._commitCaps = new Map([[NOWM, fs.statSync(sh).size]]); w.u._shardStats = () => { looks++; return real(); };
    const undo = held('stat', NOWM, (n) => (n === 1 ? w.u._lanes.run(sh, () => w.u._lanes.append(sh, { name: 'usage-shards.write', text: rows(300, 2) })) : null));
    let mid; try { w.due(); w.u._loadEvents(); await w.u._evCache.absorbing; mid = w.n(); } finally { undo(); }
    w.u._liftCaps(); w.u._loadEvents(); await w.u._evCache.absorbing; return { mid, looks: looks - 1, after: w.n() };
  };
  const c = await commit(UsageHistory), rc = await commit(copy('caps ? caps.get(fn) : undefined, () => holds)', 'undefined, () => holds)', 'cap-unseen'));
  ok(c.mid === 40 && c.after === 42 && c.looks === 1, `a commit under way that appends while the sizes are read: none of its rows is shown (${c.mid}) and nothing is read again for it; all of them once it is through (${c.after})`, c);
  ok(rc.mid > 40, `RED (a look that knows of no commit): ${rc.mid - 40} rows of a commit that has not ended`, rc);
}

console.log('§4 a reader between two slices');
const BIG = 700, PAD = 4000;   // ~2.9 MB: three slices
async function between(UH, bound) {
  const w = world(UH); if (bound) w.u.takeoverMaxBytes = bound; w.add(rows(1000, BIG, { pad: PAD })); w.due(); w.u._loadEvents();
  const o = {}; await till(() => w.u._evCache.pending && w.n() > 40); o.landed = w.n() - 40;
  o.asked = (await onLoop(w, () => { o.cost = readers(w.u); })).length; o.reader = w.n() - 40; o.loading = w.u.ledgerLoading();
  const ask = w.u.aggregateAsync({ to: T + DAY }); o.async = await first(ask); await w.u._evCache.absorbing; o.answered = (await ask).totals.requests - 40; o.end = w.u.ledgerLoading(); o.equal = same(facts(w.u), facts(twin(w)));
  return o;
}
{
  const r = await between(UsageHistory), x = await between(copy('if (held && c.look && !c.look.big) {', 'if (false) {', 'no-takeover')), b = await between(UsageHistory, 64 * 1024);
  ok(r.landed > 0 && r.landed < BIG && r.reader === BIG && r.asked === 0 && r.loading === null && r.equal, `${r.landed} of ${BIG} new rows had landed: the reader lands the rest from memory (${r.asked} calls on the disk) and counts all of them; the cache is a synchronous load's`, { ...r, cost: undefined });
  ok(x.reader < BIG && x.loading === null && !x.cost.partial, `RED (a reader that answers in between): ${x.reader} of ${BIG}, and nothing says it is a part`, { ...x, cost: undefined });
  ok(b.reader < BIG && b.asked === 0 && b.loading && b.loading.bytesLeft > 0 && b.cost.partial === true && b.async === 'waits' && b.answered === BIG && b.end === null && b.equal, `past the takeover bound: the reader has ${b.reader} and is told so («loading», its cost a part), an async one waits and has all ${b.answered}; the same cache at the end`, { ...b, cost: undefined });
}

console.log('§5 a rewritten month, and a folder that cannot be listed');
{
  const CASES = [
    ['a file of the same size, written again', (w) => { const t = fs.readFileSync(w.file, 'utf8'); fs.writeFileSync(w.file, t); fs.utimesSync(w.file, new Date(T + 5000), new Date(T + 5000)); }, /same size, a new mtime/],
    ['another file under its name', (w) => { fs.writeFileSync(w.file + '.x', fs.readFileSync(w.file)); fs.renameSync(w.file + '.x', w.file); }, /another file/],
    ['a shorter file', (w) => fs.truncateSync(w.file, 300), /it shrank/],
    ['a longer file whose old end changed', (w) => { const n = fs.statSync(w.file).size, fd = fs.openSync(w.file, 'r+'); fs.writeSync(fd, 'XXXX', n - 20); fs.closeSync(fd); w.add(rows(400, 1)); }, /bytes before its old end changed/],
    ['a month that is gone', (w) => fs.unlinkSync(path.join(w.base, OLDM)), /a shard vanished/],
    ['rows added', (w) => w.add(rows(400, 1)), null],
  ];
  const told = async (hub, act) => { const w = world(UsageHistory, { hub }), whys = []; w.u._requestRebuild = (why) => { whys.push(why); return Promise.resolve(); }; act(w); w.due(); w.u._loadEvents(); await w.u._evCache.absorbing; return { whys, n: w.n() }; };
  for (const [name, act, want] of CASES) {
    const a = await told(true, act), b = await told(false, act);
    ok(same(a, b) && (want ? a.whys.length === 1 && want.test(a.whys[0]) && a.n === 40 : a.whys.length === 0 && a.n === 41), `${name}: ${want ? `«${a.whys[0]}»` : 'read on from its end'}, on the hub as on every other road`, { a, b });
  }
  const h = world(), c = h.u._evCache; c.whole = false; fs.truncateSync(h.file, 300); h.due();   // a cache no pass has ended yet: there is nothing whole to keep serving
  const asked = await onLoop(h, async () => { h.u._loadEvents(); await c.absorbing; });
  ok(h.u._evCache === null && asked.length === 0, `a month rewritten under a cache that is not whole yet: it is dropped, so the next ask starts the first load again, and nothing was read in the reader's turn (${asked.length})`, { dropped: h.u._evCache === null, asked });
  const w = world(); w.add(rows(500, 2)); let n = 0;
  const said = await quiet(async () => {
    const undo = held('readdir', 'usage-history', () => { n++; throw Object.assign(new Error('EIO: made up'), { code: 'EIO' }); });
    try { for (let k = 0; k < 2; k++) { w.due(); w.u._loadEvents(); await w.u._evCache.absorbing; } } finally { undo(); }
  });
  const kept = w.n(); w.due(); w.u._loadEvents(); await w.u._evCache.absorbing;
  ok(n === 2 && kept === 40 && !w.u._evCache.stale && said.length === 1 && /could not be read \(EIO\)/.test(said[0]) && w.n() === 42, `two looks at a folder that answers with an error: the ${kept} rows stay, no month is taken for gone, it is said once; the next look reads on (${w.n()})`, { n, kept, said });
}

console.log('§6 slices of any size');
{
  const junk = 'x'.repeat((1 << 20) + 5000), tail = rows(600, 3) + '\nx\nyy\n\n' + rows(610, 2) + junk + '\n' + rows(620, 3) + '{"rid":"req_unfinished"';   // short lines, a stretch that is no row, an unfinished last one
  const wrong = [], ran = [];
  await quiet(async () => {
    for (const step of [5, 64, 97, 400, 5000, 1 << 20]) for (const asked of [false, true]) {
      if (step < 400 && asked) continue;
      const w = world(), t = world(UsageHistory, { hub: false }); w.add(tail); t.add(tail); t.u.tailStepBytes = step; t.due(); t.u._loadEvents();
      if (asked) w.u.takeoverMaxBytes = 1;
      const c = w.u._evCache, look = await w.u._lookAside(c), g = w.u._loadSteps(step, 16384, look); let needs = 0;
      const calls = await onLoop(w, async () => { for (let r = g.next(); !r.done; r = g.next()) if (r.value) { needs++; const at = look.shards.get(r.value.fn); at.buf = await w.u._readAside(r.value.fn, at.st, r.value.from, r.value.to); at.from = r.value.from; } });
      const own = (u) => { const [ev, cold, ids, hot, places, marks] = facts(u); return [ev, cold, ids, hot, places, marks.map(([f, , , p]) => [f, p])]; };   // two files, so two inodes
      if (!same(own(w.u), own(t.u)) || w.n() !== 48 || look.landed !== true || calls.length || (needs > 0) !== asked) wrong.push([step, asked, w.n(), needs, calls.length]);
      ran.push(`${step}${asked ? ` (${needs} asked for)` : ''}`);
    }
  });
  ok(wrong.length === 0 && ran.length === 9, `in slices of ${ran.join(', ')} bytes: the same rows, places and proofs as the synchronous pass in the same slices, past short lines, a stretch that is no row and an unfinished last line`, wrong);
}
clearInterval(alive);
report();
