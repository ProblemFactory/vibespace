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
//   §7 A FIGURE ASKED WHILE ROWS ARE ON THEIR WAY goes when they are in: the pool that waited decides on all of them (RED: on the one the page asked for); no rate is written
//      meanwhile, one learned then is learned again. The hook is handed over where the hub makes its ledger
//   §8 LOOKS THAT FAIL while a row is owed: a pause each, never a spin; a file renamed over or cut short between the sizes and the read; a month that begins meanwhile
//   §9 WHAT IS OWED, by month: a listed month whose disk is gone holds nothing up; the hub's own does; half of a long pass is «loading» at once; a steady stream is never late;
//      a commit that stopped half way; the hub's own walk; a cache swapped in that was built before the newest row; an append refused at its open, of a machine's batch and of a
//      commit; a pass that stopped at a commit's cap, or found the month rewritten. Each with its RED
//   §10 A DECISION THAT WAITED is made as it was asked for, one pass a pool; the page says what its answer had to go without: «the disk has not answered» of a call that is out, never
//      of a long landing, and since one instant however often it is asked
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
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), turn = () => new Promise((r) => setImmediate(r)), DAY = 86400e3;
// the rows' own hour: now, but never the first two minutes of a UTC month (rows stamped half a minute back would be the month before's, and «this month's file» two files)
const NOW = Date.now(), MONTH0 = Date.UTC(new Date(NOW).getUTCFullYear(), new Date(NOW).getUTCMonth(), 1), T = new Date(NOW - 120e3).getUTCMonth() === new Date(NOW).getUTCMonth() ? NOW : MONTH0 - 5000;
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
/** one asynchronous disk call held (`verb` on a path that ends with `end`): `on(n, its other arguments)` is awaited before the n-th goes to the disk → undo */
function held(verb, end, on) { const real = fs.promises[verb]; let n = 0; fs.promises[verb] = async function (p, ...a) { if (String(p).endsWith(end)) await on(++n, a); return real.call(fs.promises, p, ...a); }; return () => { fs.promises[verb] = real; }; }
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
  const ra = await halved(copy('this._shardSays(c, fn, st, flying, cap,', 'this._shardSays(c, fn, st, undefined, cap,', 'flight-unseen'), false), rb = await halved(copy('if (!begun.some((fn) => !(caps && caps.has(fn)))) break;', 'break;', 'sizes-once'), true);
  ok(ra.half > 40 && ra.half < 46 && rb.half > 40 && rb.half < 46, `RED: a look that knows of no append in flight shows ${ra.half} rows, one that takes the first sizes it read ${rb.half}: a part of the batch`, { ra, rb });
  // a commit's slices: nothing of them before the cursor write, and its own shard may grow while the sizes are read
  const commit = async (UH) => {
    const w = world(UH), sh = w.file, real = w.u._shardStats.bind(w.u); let looks = 0; w.u._commitCaps = new Map([[NOWM, fs.statSync(sh).size]]); w.u._shardStats = () => { looks++; return real(); };
    const undo = held('stat', NOWM, (n) => (n === 1 ? w.u._lanes.run(sh, () => w.u._lanes.append(sh, { name: 'usage-shards.write', text: rows(300, 2) })) : null));
    let mid; try { w.due(); w.u._loadEvents(); await w.u._evCache.absorbing; mid = w.n(); } finally { undo(); }
    w.u._liftCaps(); w.u._loadEvents(); await w.u._evCache.absorbing; return { mid, looks: looks - 1, after: w.n() };
  };
  const c = await commit(UsageHistory), rc = await commit(MU.load('src/usage-history.js', anchored(SRC, 'const cap = caps ? caps.get(fn) : undefined, flying', 'const cap = undefined, flying', 'a look that knows of no commit, nor of its append'), 'cap-unseen').UsageHistory);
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
  const junk = 'x'.repeat((1 << 20) + 5000), tail = rows(600, 3) + '\nx\nyy\n\n' + rows(610, 2) + junk + '\n' + rows(620, 2) + JSON.stringify({ rid: 'req_622', ts: T, sid: 's', be: 'claude', model: 'claude-opus-4-1', cwd: '/srv/проект/日本語/é', i: 1, o: 1 }) + '\n{"rid":"req_unfinished"';   // short lines, a stretch that is no row, a name whose characters are cut between two slices, an unfinished last one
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
  ok(wrong.length === 0 && ran.length === 9, `in slices of ${ran.join(', ')} bytes: the same rows, places and proofs as the synchronous pass in the same slices, past short lines, a stretch that is no row, a name of characters of more than one byte and an unfinished last line`, wrong);
}
/** rows of the hub's own, by the one append its writers make: landed, owed, and looked for at once */
const own = async (w, text, f = w.file) => { await w.u._lanes.run(f, () => w.u._lanes.append(f, { name: 'usage-shards.write', text })); w.u._owe([f]); w.u._absorbStepped(); };
/** a conversation of `n` billed answers in this world's own home folder: what its walk finds */
const say = (k) => JSON.stringify({ type: 'assistant', requestId: `req_w${k}`, timestamp: new Date(T - 60e3 + k).toISOString(), cwd: '/srv/app', message: { id: `msg_w${k}`, model: 'claude-fable-5', usage: { input_tokens: 100 + k, output_tokens: 20 } } }) + '\n';
const talk = (v, n) => { const p = path.join(v.dir, 'home', '.claude', 'projects', '-srv-app'); fs.mkdirSync(p, { recursive: true }); fs.writeFileSync(path.join(p, '11111111-2222-4333-8444-555555555555.jsonl'), Array.from({ length: n }, (_, k) => say(k)).join('')); };
const EIO = () => { throw Object.assign(new Error('EIO: made up'), { code: 'EIO' }); };

console.log('§7 what is asked while rows are on their way is not kept');
{
  const EST = require('../src/usage-estimator.js'), MIN = 60e3, IK = 'email:a@example.test', ACCT = 'acct-a', SRCE = read('src/usage-estimator.js'), resetsAt = Math.floor((T + 3 * 3600e3) / 1000);
  const dear = (rid, ts) => JSON.stringify({ rid, mid: `m-${rid}`, ts, sid: 'sa', be: 'claude', model: 'claude-opus-4-1', acct: ACCT, atype: 'subscription', i: 400000, o: 100, cw5: 0, cw1: 0, cr: 0 }) + '\n';
  const at = (k) => T - (9 - k) * 20 * MIN, line = (k) => ({ ts: at(k), fetchedAt: at(k), source: 'statusline', accountId: ACCT, identityKey: IK, buckets: { fiveHour: { u: 0.1 + k * 0.04, resetsAt }, sevenDay: { u: 0.1 + k * 0.02, resetsAt: resetsAt + 86400 } }, prevFetchedAt: k ? at(k - 1) : null, costSince: k ? { total: 6, byFamily: { fable: 0, opus: 6, sonnet: 0, haiku: 0, other: 0 }, requests: 1 } : null });
  const raw = { fetchedAt: at(8), fiveHour: { utilization: 0.42, resetsAt }, sevenDay: { utilization: 0.26, resetsAt: resetsAt + 86400 } };
  /** a member whose rate is learned; a paired machine's dear batch lands in its file, and the page asks before the hub has read it back */
  const gap = async (E, hook = true) => {
    const w = world(UsageHistory, { text: rows(100, 20) + Array.from({ length: 8 }, (_, k) => dear(`t${k}`, at(k) + 5 * MIN)).join('') }), dir = path.join(w.dir, 'usage-anchors'), g = gate(), o = {};
    fs.mkdirSync(dir); fs.writeFileSync(EST.UsageEstimator.prototype._file.call({ dir }, IK), Array.from({ length: 9 }, (_, k) => JSON.stringify(line(k)) + '\n').join(''));
    w.u._acctAt = () => ACCT; w.u._resolveAccount = () => ({ type: 'subscription', name: 'A' });
    const make = (u) => { const e = new E.UsageEstimator({ anchorsDir: dir, usageHistory: u, resolveIdentity: () => ({ identityKey: IK }), lagS: 0 }); e.wrote = 0; e._persistRates = () => { e.wrote++; }; return e; };
    const pct = (e) => { const v = e.estimateFor(ACCT, raw, T); return v && v.fiveHour ? Math.round(v.fiveHour.utilization * 1e4) / 1e4 : null; };
    const est = make(w.u), all = [est]; w.u._onOwedRead = hook ? (since) => { for (const e of all) e.owedRead(since); } : null;   // the hub's wire (server.js, below)
    await till(() => pct(est) !== null && !est._rateCache.get(IK).stale); o.before = pct(est); est.wrote = 0;
    const undo = held('readdir', 'usage-history', () => g.shut);
    try {
      await w.u.ingestRemoteEvents('host-m', 'M', Array.from({ length: 6 }, (_, k) => JSON.stringify({ rid: `d${k}`, ts: T - 5 * MIN + k, sid: 'sr', model: 'claude-opus-4-1', cwd: '/srv/app', origin: 'main', i: 400000, cw5: 0, cw1: 0, cr: 0, o: 100 }) + '\n').join(''));
      est.invalidate(IK);   // as the hub does when a machine's batch is in
      const door = E.wholeLedgerGate({ ledger: w.u, onWhole: () => { o.decided = pct(est); } }); o.holds = door.holds('pool-a');
      o.page = pct(est); const young = make(w.u); all.push(young); await till(() => young.ratesFor(IK)); o.young = { rate: !!young._rateCache.get(IK), wrote: young.wrote };
      g.open(); await till(() => o.decided !== undefined); for (let k = 0; k < 400 && !(young.ratesFor(IK) && young.wrote > o.young.wrote); k++) await turn(); o.after = young.wrote - o.young.wrote;
    } finally { g.open(); undo(); }
    const t = make(twin(w)); await till(() => pct(t) !== null); o.truth = pct(t);
    return o;
  };
  const r = await gap(EST);
  ok(r.holds === true && r.page === r.before && r.page < r.truth && r.decided === r.truth, `a batch is in its file and not read back yet: the page is told ${r.page} of the window, the pool waits and decides on ${r.decided}, which is what a ledger read whole says (${r.truth})`, r);
  ok(r.young.rate && r.young.wrote === 0 && r.after >= 1, `a rate first learned in that moment serves it and is not written (${r.young.wrote}); it is learned again once the rows are in, and that one is (${r.after})`, r);
  const x = await gap(EST, false);
  ok(x.decided === x.page && x.decided < x.truth && x.after === 0, `RED (nobody is told that the rows are in): the pool waits for them, then decides on the figure kept before (${x.decided}, not ${x.truth}); the rate learned without them is not learned again`, x);
  const y = await gap(MU.load('src/usage-estimator.js', anchored(SRCE, 'if (!this._rowsComing()) this._persistRates(', 'this._persistRates(', 'a rate is written whatever is on its way'), 'rate-written'));
  ok(y.young.wrote === 1, `RED (a rate written meanwhile): it is on the disk (${y.young.wrote})`, y);
  // the engine is made before the ledger is, so the hook set there would be dropped without a word (src/server/lazy.js): it is handed over where the ledger is made
  const made = /new UsageHistory\(\{([\s\S]*?)\n\}\);/.exec(read('server.js')), told = []; new UsageHistory({ dataDir: path.join(TMP, 'none'), homeDir: path.join(TMP, 'none'), onOwedRead: (since) => told.push(since) })._onOwedRead(5);
  ok(!!made && /onOwedRead: \(since\) => usageEstimator\.owedRead\(since\)/.test(made[1]) && same(told, [5]), 'the hub hands its ledger the hook as it makes it', { made: !!made, told });
}

console.log('§8 looks that fail, and files that change under one');
{
  const w = world(); w.u.lookEveryMs = 25; let looks = 0, wholes = 0, n = 0; const undo = held('readdir', 'usage-history', (k) => { looks = k; if (k <= 3) EIO(); });
  const said = await quiet(async () => { await own(w, rows(200, 1)); const door = wholeLedgerGate({ ledger: w.u, onWhole: () => { wholes++; n = w.n(); } }); door.holds('pool-a'); await till(() => wholes); for (let k = 0; k < 5; k++) await turn(); }); undo();
  ok(looks === 4 && wholes === 1 && n === 41 && said.length === 1, `three looks fail while a row of the hub's own is owed: the decision waits a pause for each (${looks} looks, no more), and comes once, on all ${n} rows; said once`, { looks, wholes, n, said });
  // another file under the month's name between the look's sizes and its read (a repair's rename); a file cut short there
  const under = async (UH, act) => { const v = world(UH), whys = []; v.u._requestRebuild = (why) => { whys.push(why); return Promise.resolve(); }; v.add(rows(200, 3)); v.due(); let k = 0;
    const un = held('open', NOWM, () => { if (++k === 2) act(v); }); try { v.u._loadEvents(); await v.u._evCache.absorbing; } finally { un(); }
    const mid = v.n(), ids = v.u._evCache.events.map((e) => e.rid).filter((id) => /^req_7\d\d$/.test(id));   // the other file's; the old month's own req_7 is let go in steps, at its own time
    v.due(); v.u._loadEvents(); await v.u._evCache.absorbing; return { mid, ids, whys }; };
  const renamed = (v) => { fs.writeFileSync(v.file + '.x', rows(700, 26)); fs.renameSync(v.file + '.x', v.file); }, cut = (v) => fs.truncateSync(v.file, 300);
  const a = await under(UsageHistory, renamed), b = await under(UsageHistory, cut), ra = await under(copy('if ((await fh.stat()).ino !== st.ino) return null;', '', 'any-file'), renamed);
  ok(a.mid === 40 && a.whys.length === 1 && /another file/.test(a.whys[0]) && b.mid === 40 && b.whys.length === 1 && /it shrank/.test(b.whys[0]), `a month renamed over, or cut short, between a look's sizes and its read: that look brings nothing (${a.mid} and ${b.mid} rows), the next says «${a.whys[0]}» and «${b.whys[0]}»`, { a, b });
  ok(ra.mid === 43 && same(ra.ids, ['req_720', 'req_721', 'req_722']) && a.ids.length === 0, `RED (whatever file has the name by then): ${ra.mid - 40} rows of the other file, read at the first one's place`, ra);
  // a month that begins while the look is out; sizes that never stand still
  const v = world(), NEWM = path.join(v.base, 'events-2099-01.ndjson'); let looked = 0; const real = v.u._shardStats.bind(v.u); v.u._shardStats = (...x) => { looked++; return real(...x); };
  const u2 = held('stat', NOWM, (k) => (k === 1 ? v.u._lanes.run(NEWM, () => v.u._lanes.append(NEWM, { name: 'usage-shards.write', text: rows(800, 2) })) : null)); v.due(); v.u._loadEvents(); await v.u._evCache.absorbing; u2();
  ok(v.n() === 42 && looked === 2, `a month's first rows land while the look reads the others' sizes: the sizes are read again and both rows are in (${v.n()})`, { n: v.n(), looked });
  const z = world(); let i = 0; const u3 = held('stat', NOWM, () => z.u._lanes.run(NEWM.replace(v.base, z.base), () => z.u._lanes.append(NEWM.replace(v.base, z.base), { name: 'usage-shards.write', text: rows(1000 + i++, 1) }))); z.due(); z.u._loadEvents(); await z.u._evCache.absorbing; u3(); const none = z.n(), tried = i;
  z.due(); z.u._loadEvents(); await z.u._evCache.absorbing;
  ok(none === 40 && tried === 11 && z.n() === 40 + tried, `an append under every one of ${tried} tries: the look brings nothing rather than a part; the next has all of them (${z.n()})`, { none, tried, n: z.n() });
  // a commit's append that began after the look did, seen when its time has moved and its size has not
  const early = async (UH) => { const c = world(UH), whys = [], g = gate(); c.u._requestRebuild = (why) => { whys.push(why); return Promise.resolve(); }; c.u._commitCaps = new Map([[NOWM, fs.statSync(c.file).size]]);
    const un = onShardAppend(async (f, t, write) => { fs.utimesSync(f, new Date(T + 9000), new Date(T + 9000)); g.came(); await g.shut; return write(t); }); let p = null;
    const us = held('stat', NOWM, (k) => { if (k === 1) { p = c.u._lanes.run(c.file, () => c.u._lanes.append(c.file, { name: 'usage-shards.write', text: rows(300, 1) })); return g.here; } });
    try { c.due(); c.u._loadEvents(); await c.u._evCache.absorbing; } finally { us(); g.open(); await p; un(); } return whys; };
  const e1 = await early(UsageHistory), e2 = await early(copy('was.before.has(fn) || !begun.includes(fn) ? was.before.get(fn) : cap;', 'was.before.get(fn);', 'commit-unseen'));
  ok(e1.length === 0 && e2.length === 1 && /same size, a new mtime/.test(e2[0]), `an append of a commit moves the file's time before its size: no rewrite is made of it; RED (seen as one): «${e2[0]}», and the whole ledger is read again`, { e1, e2 });
}

console.log('§9 what is owed, and by which month');
{
  const FAR = 'events-2001-01.ndjson', linked = (w) => fs.symlinkSync(path.join(w.dir, 'a-disk-that-is-not-there'), path.join(w.base, FAR));
  const dangling = async (UH) => { const w = world(UH); let wholes = 0, n = 0; linked(w); w.u.lookEveryMs = 25; const said = await quiet(async () => { await own(w, rows(200, 1)); wholeLedgerGate({ ledger: w.u, onWhole: () => { wholes++; n = w.n(); } }).holds('pool-a'); for (let k = 0; k < 4; k++) { await (w.u._evCache.absorbing || turn()); w.due(); w.u._loadEvents(); } await w.u._evCache.absorbing; for (let k = 0; k < 5; k++) await turn(); }); const r = { wholes, n, owed: !!w.u.rowsUnderWay(), said }; w.u._owes.clear(); return r; };
  const d = await dangling(UsageHistory), rd = await dangling(copy('    let more = false, from = null;\n', '    let more = false, from = null; if ([...shards.values()].includes(null)) return false;\n', 'any-month-holds'));
  ok(d.wholes === 1 && d.n === 41 && !d.owed && d.said.length === 1 && /of 2001-01 could not be read \(ENOENT\)/.test(d.said[0]), `a listed month whose disk is gone holds nothing up: the hub's own row is in, the pool decides on ${d.n} rows, and the month is said once, by its name and the code, over five looks`, d);
  ok(rd.wholes === 0 && rd.owed, 'RED (a look that must read every month): the pool waits without an end', rd);
  const w = world(); w.u.lookEveryMs = 25; const undo = held('stat', NOWM, EIO), o = {}; await quiet(async () => { fs.appendFileSync(w.file, rows(200, 1)); w.u._owe([w.file]); w.u._absorbStepped(); await w.u._evCache.absorbing; o.owed = !!w.u.rowsUnderWay(); w.u.rowsLateMs = 1e-6; o.late = w.u.ledgerLoading(); o.note = {}; w.u._noteOwed(o.note); undo(); await w.u.whenWarm(); }); o.end = w.u.rowsUnderWay(); o.n = w.n();
  ok(o.owed && o.late && o.late.late === true && o.note.walk.failed && o.end === null && o.n === 41, 'the month the hub itself appended to cannot be read: its row stays owed, the ledger says «loading» past the bound, the page «its read fails»; it reads again: all is in', o);

  // half of a long pass
  const half = async (UH) => { const v = world(UH), h = {}; v.u.takeoverMaxBytes = 64 * 1024; v.u.lookEveryMs = 25; v.add(rows(1000, 700, { pad: 4000 })); let k = 0; const un = held('open', NOWM, () => { if (++k === 3) EIO(); }); await quiet(async () => { v.due(); v.u._loadEvents(); await v.u._evCache.absorbing; }); un(); h.n = v.n() - 40; h.loading = v.u.ledgerLoading(); h.partial = !!readers(v.u).partial; await v.u.whenWarm(); h.after = v.n() - 40; h.end = v.u.ledgerLoading(); return h; };
  const h = await half(UsageHistory), rh = await half(copy('if (look.big && took && this._evCache === c) for', 'if (false) for', 'half-unsaid'));
  ok(h.n > 0 && h.n < 700 && h.loading && h.partial && h.after === 700 && h.end === null, `a pass past the takeover bound fails with ${h.n} of 700 rows in: the ledger says «loading» at once and a cost is a part; the next pass brings the rest`, h);
  ok(rh.n > 0 && rh.n < 700 && rh.loading === null && !rh.partial, `RED (said only when it is late): ${rh.n} of 700, and nothing says so`, rh);

  // rows that keep coming: the debt is as old as the first one the last pass has not brought in
  const drain = async (UH) => { const v = world(UH), seen = []; let k = 0; const real = v.u._owedRead.bind(v.u); v.u._owedRead = (s) => { const more = real(s), r = v.u.rowsUnderWay(); if (r) seen.push(r.since); return more; };
    const un = held('open', NOWM, (_, [flag]) => (flag === 'r' && ++k % 2 === 0 && k <= 8 ? own(v, rows(2000 + k, 1)) : null)); try { await own(v, rows(200, 1)); await v.u.whenWarm(); } finally { un(); } return { seen, n: v.n(), end: v.u.rowsUnderWay() }; };
  const s = await drain(UsageHistory), rs = await drain(copy('{ Object.assign(d, d.since, { since: null, part: false }); more = true; }', '{ d.since = null; d.part = false; more = true; }', 'debt-of-the-first'));
  ok(s.seen.length >= 3 && s.seen.every((x, j) => !j || x > s.seen[j - 1]) && s.end === null && s.n === 45, `rows that come while each pass reads: the oldest one owed is a newer one after every pass (${s.seen.length} of them), so a steady stream is never «late»; all ${s.n} rows are in at its end`, s);
  ok(rs.seen.length >= 3 && new Set(rs.seen).size === 1, 'RED (the hour of the first append of all): it grows old while every pass lands', rs);

  // a commit that stops half way: what it did append is owed
  process.env.CODEX_HOME = path.join(TMP, 'no-codex');
  const stops = async (UH) => { const v = world(UH), g = gate(), r = {}; let k = 0, wholes = 0; talk(v, 6); v.u._commitSliceBytes = 200; const un = onShardAppend((f, t, write) => { if (++k === 3) throw Object.assign(new Error('ENOSPC: made up'), { code: 'ENOSPC' }); return write(t); }), ud = held('readdir', 'usage-history', () => (k >= 3 ? g.shut : null));
    const realErr = console.error; console.error = () => { }; try { r.walk = await v.u.scan(true); r.owed = !!v.u.rowsUnderWay(); r.held = wholeLedgerGate({ ledger: v.u, onWhole: () => { wholes++; r.n = v.n(); } }).holds('pool-a'); g.open(); if (r.held) await till(() => wholes); } finally { console.error = realErr; g.open(); un(); ud(); } return r; };
  const c = await stops(UsageHistory), rc = await stops(copy('if (wrote.length) { this._owe(wrote); this._absorbStepped(); }', '', 'stopped-unowed'));
  ok(c.walk.error && c.owed && c.held && c.n === 42, `a commit that fails at its third slice: the ${c.n - 40} rows it did append are owed, and the pool waits until they are in`, c);
  ok(rc.walk.error && !rc.held, 'RED (owed only by a commit that ended well): the pool decides at once, without them', rc);
  // refused at its open, an append wrote nothing: a month whose disk is gone is owed nothing, and holds no pool — a paired machine's batch, and a commit
  const GONE = Date.UTC(2001, 0, 15), gone = (w) => fs.symlinkSync(path.join(w.dir, 'no-such-disk', FAR), path.join(w.base, FAR)), after = async (v) => { let wholes = 0, n = 0; const holds = wholeLedgerGate({ ledger: v.u, onWhole: () => { wholes++; n = v.n(); } }).holds('pool-a'); for (let k = 0; k < 60 && holds && !wholes; k++) await new Promise((r) => setTimeout(r, 5)); const r = { holds, wholes, n: v.n(), owed: [...v.u._owes.keys()] }; v.u._owes.clear(); return r; };
  const refusedBatch = async (UH) => { const v = world(UH); let failed = null, r = null; v.u.lookEveryMs = 5; gone(v); await quiet(async () => { await v.u.ingestRemoteEvents('host-m', 'M', remote(1) + JSON.stringify({ ...JSON.parse(remote(2)), ts: GONE }) + '\n').catch((e) => { failed = e.code; }); r = await after(v); }); return { failed, ...r }; };
  const refusedCommit = async (UH) => { const v = world(UH), r = {}; v.u.lookEveryMs = 5; gone(v); talk(v, 3); fs.appendFileSync(path.join(v.dir, 'home', '.claude', 'projects', '-srv-app', '11111111-2222-4333-8444-555555555555.jsonl'), say(9).replace(/"timestamp":"[^"]+"/, `"timestamp":"${new Date(GONE).toISOString()}"`));
    const realErr = console.error; console.error = () => { }; try { await quiet(async () => { r.walk = await v.u.scan(true); Object.assign(r, await after(v)); }); } finally { console.error = realErr; } return r; };
  const f1 = await refusedBatch(UsageHistory), f2 = await refusedBatch(copy('this._owe(this._lanes.begunSince(was).filter((fn) => fn === path.basename(shard)));', 'this._owe([shard]);', 'refused-owed'));
  ok(f1.failed === 'ENOENT' && (!f1.holds || f1.wholes === 1) && f1.n === 41 && f1.owed.length === 0, `a machine's batch of two months, one of which cannot be opened: that one is owed nothing, the other's row is in (${f1.n}) and the pool decides`, f1);
  ok(f2.failed === 'ENOENT' && f2.holds && f2.wholes === 0 && same(f2.owed, [FAR]), 'RED (owed whatever became of the append): the pool waits without an end for a row that was never written', f2);
  const f3 = await refusedCommit(UsageHistory), f4 = await refusedCommit(copy('this._lanes.begunSince(from).filter((fn) => caps.has(fn)) : [];', '[...caps.keys()] : [];', 'refused-commit-owed'));
  ok(f3.walk.error && (!f3.holds || f3.wholes === 1) && f3.owed.length === 0, 'a commit whose month cannot be opened: nothing of that month is owed, and the pool decides', f3);
  ok(f4.walk.error && f4.holds && f4.wholes === 0 && f4.owed.includes(FAR), 'RED (every month of the commit owed): the pool waits without an end', f4);

  // read, but not to its end: a commit's cap stops the pass before the row that is owed; the lift looks again
  const capped = async (UH) => { const v = world(UH), r = {}; let n = 0; v.u.lookEveryMs = 5; v.u._commitCaps = new Map([[NOWM, fs.statSync(v.file).size]]); v.u._commitFrom = v.u._lanes.standing(); await own(v, rows(200, 1)); await v.u._evCache.absorbing; r.read = v.n(); r.owed = !!v.u.rowsUnderWay();
    r.holds = wholeLedgerGate({ ledger: v.u, onWhole: () => { n = v.n(); } }).holds('pool-a'); for (let k = 0; k < 20; k++) await turn(); r.early = n; v.u._liftCaps(); if (r.holds) await till(() => n); r.decided = n; return r; };
  const p1 = await capped(UsageHistory), p2 = await capped(copy('at && (at.why || at.short)) {', 'at && at.why) {', 'cap-ends-it'));
  ok(p1.read === 40 && p1.owed && p1.holds && p1.early === 0 && p1.decided === 41, `a machine's row behind the cap of a commit under way: a pass reads up to the cap, the row stays owed, and the pool decides once the commit is through (on ${p1.decided})`, p1);
  ok(p2.read === 40 && !p2.owed && !p2.holds, `RED (any pass ends the debt): the pool decides on ${p2.read} rows`, p2);
  // …and a commit that ends while a pass reads up to its cap: whoever waits for that pass (the walk itself) has all of it
  const lifted = async (UH) => { const v = world(UH), g2 = gate(); v.u.lookEveryMs = 5; v.u._commitCaps = new Map([[NOWM, fs.statSync(v.file).size]]); v.u._commitFrom = v.u._lanes.standing(); await v.u._lanes.run(v.file, () => v.u._lanes.append(v.file, { name: 'usage-shards.write', text: rows(200, 2) }));
    const un = held('stat', NOWM, (k) => { if (k === 1) { g2.came(); return g2.shut; } }); try { v.due(); v.u._loadEvents(); await g2.here; v.u._liftCaps(); const p = v.u._absorbStepped(); g2.open(); await p; } finally { g2.open(); un(); } const r = { n: v.n() }; await v.u.whenWarm(); r.end = v.n(); return r; };
  const l1 = await lifted(UsageHistory), l2 = await lifted(copy('if (at && at.short && d.since !== null) more = true; continue;', 'continue;', 'lift-unseen'));
  ok(l1.n === 42 && l2.n === 40 && l2.end === 42, `a commit ends while a pass reads up to its cap: the same wait brings its rows (${l1.n}; RED: ${l2.n}, and they come at some later look)`, { l1, l2 });
  // …or found the month rewritten: what the worker builds is waited for
  const rewritten = async (UH) => { const v = world(UH), g2 = gate(), r = {}; let n = 0; v.u.lookEveryMs = 5; delete v.u._requestRebuild; v.u._inWorker = async () => { g2.came(); await g2.shut; return { built: new UsageHistory({ dataDir: v.dir, homeDir: path.join(v.dir, 'home') })._packWhole().built }; };
    await quiet(async () => { await v.u._lanes.run(v.file, () => v.u._lanes.append(v.file, { name: 'usage-shards.write', text: rows(200, 1) })); fs.writeFileSync(v.file + '.x', fs.readFileSync(v.file)); fs.renameSync(v.file + '.x', v.file); v.u._owe([v.file]); v.u._absorbStepped(); await g2.here; await v.u._evCache.absorbing;
      r.read = v.n(); r.owed = !!v.u.rowsUnderWay(); r.holds = wholeLedgerGate({ ledger: v.u, onWhole: () => { n = v.n(); } }).holds('pool-a'); for (let k = 0; k < 20; k++) await turn(); r.early = n; g2.open(); await v.u.rebuildSettled(); if (r.holds) await till(() => n); r.decided = n; r.end = v.u.rowsUnderWay(); }); return r; };
  const q1 = await rewritten(UsageHistory), q2 = await rewritten(copy('at && (at.why || at.short)) {', 'at && at.short) {', 'rewrite-ends-it'));
  ok(q1.read === 40 && q1.owed && q1.holds && q1.early === 0 && q1.decided === 41 && q1.end === null, `a month rewritten while a row of it is owed: the pass that finds it so leaves it to the worker, and the pool decides on what that built (${q1.decided})`, q1);
  ok(q2.read === 40 && !q2.owed && !q2.holds, `RED (any pass ends the debt): the pool decides on ${q2.read} rows`, q2);

  // the hub's own walk, whole: the gate holds from its append to its rows
  const l = world(), g = gate(); let done = false, whole = 0; talk(l, 3); const ur = held('readdir', 'usage-history', () => (l.u._owes.size ? g.shut : null));
  try { const p = l.u.scan(true); p.then(() => { done = true; }); await till(() => l.u.rowsUnderWay()); for (let k = 0; k < 20; k++) await turn(); const at = l.n(), holds = wholeLedgerGate({ ledger: l.u, onWhole: () => { whole = l.n(); } }).holds('pool-a'), open = done; g.open(); await p; await till(() => whole);
    ok(at === 40 && holds && !open && whole === 43 && l.n() === 43, `the hub's own walk appends three rows and the disk does not hand them back: the pool waits, the walk has not ended; then both come, on ${whole} rows`, { at, holds, open, whole }); } finally { g.open(); ur(); }

  // a cache the worker built before the newest rows: they are owed to it, whatever the one before it had read
  const swap = async (UH) => { const v = world(UH), g2 = gate(), r = {}; delete v.u._requestRebuild; const built = new UsageHistory({ dataDir: v.dir, homeDir: path.join(v.dir, 'home') })._packWhole().built; v.u._inWorker = async () => { g2.came(); await g2.shut; return { built }; };
    await quiet(async () => { const p = v.u._requestRebuild('made up'); await g2.here; await own(v, rows(200, 1)); await v.u._evCache.absorbing; r.old = v.n(); g2.open(); await p; r.owed = !!v.u.rowsUnderWay(); await v.u.whenWarm(); await v.u._evCache.absorbing; r.n = v.n(); }); return r; };
  const q = await swap(UsageHistory), rq = await swap(copy('this._owe([...this._ownAt].filter(([, at]) => at >= began).map(([fn]) => fn));', '', 'swap-unowed'));
  ok(q.old === 41 && q.owed && q.n === 41 && !rq.owed, 'a rebuilt cache is swapped in that was read before the hub\'s newest row: the row is owed again until the new cache has it; RED: the pool decides on a ledger without it', { q, rq });
}

console.log('§10 a decision that waited is made as it was asked for, and a page is told what it lacks');
{
  const E = require('../src/usage-estimator.js'), a = E.heldAsks();
  a.put('p1', { kick: true }); a.put('p2', { force: true }); a.put('p1', {}); a.put('p2', { kick: true }); a.put('p3', { kick: true }); a.put('p1', { force: true, only: 's1' }); a.put('p1', { only: 's1' });
  a.put('p4', { only: 's4' }); a.put('p4', { only: 's4' });
  const got = a.take(); ok(same(got, [['p1', { force: true, kick: false }], ['p2', { force: true, kick: false }], ['p3', { force: false, kick: true }], ['p4', { only: 's4' }]]) && a.take().length === 0, 'each pool\'s asks become one whole pass, that of its stopped conversation with them: still forced where one of them was, a kick only where nobody asked for more; a stop alone is its own conversation\'s, once', got);
  const both = (e) => { const h = e.heldAsks(); h.put('p1', { only: 's1', force: true }); h.put('p1', { only: 's2' }); h.put('p2', { only: 's3' }); return h.take(true); }, two = both(E), rtwo = both(MU.load('src/usage-estimator.js', anchored(read('src/usage-estimator.js'), 'if (all || w) whole.set(', 'if (false) whole.set(', 'a stop is a pass of its own'), 'stops-apart'));
  ok(same(two, [['p1', { force: true, kick: false }], ['p2', { force: false, kick: false }]]) && rtwo.length === 3 && rtwo.every(([, how]) => how.only), `where every pool is due: two stops of one pool are ONE whole pass of it, forced as the first was (RED: ${rtwo.length} passes of their own, and each pool's whole one after them)`, { two, rtwo });
  const w = world(), g = gate(), told = [], undo = held('readdir', 'usage-history', () => g.shut);
  try {
    await own(w, rows(200, 1)); const door = E.wholeLedgerGate({ ledger: w.u, onWhole: (asks, all) => told.push([asks, all]) }); let rowsIn = 'waits';
    const h = [door.holds('p1', { force: true }), door.holds('p1', { kick: true })]; door.rowsIn().then(() => { rowsIn = 'in'; }); await turn(); const before = rowsIn; g.open(); await till(() => told.length); await till(() => rowsIn === 'in');
    ok(h.every(Boolean) && before === 'waits' && same(told, [[[['p1', { force: true, kick: false }]], false]]) && door.rowsIn() === null && w.n() === 41, 'the gate hands back what it held, and nothing of the pools nobody asked for; one who needs its decision at once waits for the rows first', { h, before, told });
  } finally { g.open(); undo(); }
  const l = world(); let loading = { bytesLeft: 1 }, warm; l.u.ledgerLoading = () => loading; l.u.whenWarm = () => new Promise((r) => { warm = r; }); const all = []; const door = E.wholeLedgerGate({ ledger: l.u, log() { }, onWhole: (asks, every) => all.push([asks, every]) });
  door.holds('p1', { kick: true }); door.holds('p2', { only: 's2', force: true }); const at = door.rowsIn(); loading = null; warm(); await till(() => all.length); ok(at === null && same(all, [[[['p2', { force: true, kick: false }], ['p1', { force: false, kick: true }]], true]]), 'a ledger that was LOADING: every automatic pool is due besides (a stop there is its pool\'s one pass), and no caller waits for it in its own call', { at, all });

  // the page: past its wait the answer says what it had to go without; an ask that is already waiting is let go by the bound
  const p = world(), g3 = gate(), u3 = held('readdir', 'usage-history', () => g3.shut), LN = await import('../src/lib/usage-ledger-note.js');
  try {
    await own(p, rows(200, 1)); p.u.rowsLateMs = 40; p.u.askWalkMs = 40; const note = {}, rid = p.u.eventForRid('req_200'); const ans = await p.u.aggregateAsync({ to: T + DAY }, { note });
    const says = LN.earlyNote({ ...ans, ...note }).map((x) => x.words), found = await rid;
    ok(ans.totals.requests === 40 && note.walk && note.walk.stands && note.walk.stands.place === 'data' && note.walk.stands.since === p.u._passCall.at && same(says, [LN.LEDGER_NOTE_WORDS.walkStandsData]) && LN.isEarlyPartial({ ...ans, ...note }) && found === null, `an answer that waited its time for a disk that does not answer: ${ans.totals.requests} rows, and the page says «${says[0]}», drawn «so far» and asked again by itself; one message's look-up is let go too`, { note, says, found });
    // the machine's clock is set a second on between two asks: the same instants, so the page has nothing to draw anew
    const since = (v) => { const one = {}, more = {}, real = Date.now; v._noteOwed(one); Date.now = () => real() + 1000; try { v._noteOwed(more); } finally { Date.now = real; } return [one.walk, more.walk]; }, [s1, s2] = since(p.u), KEPT = 'const since = r.wall, call', ds = Object.assign(Object.create(copy(KEPT, 'const since = Math.round(Date.now() - (performance.now() - r.since)), call', 'since-reckoned').prototype), p.u), [d1, d2] = since(ds);
    ok(s1.stands && same(s1, s2) && d1.since !== d2.since, 'asked twice, it says the same two instants (RED: reckoned at each ask, they move)', { s1, s2, d1, d2 });
    p.u.rowsLateMs = 1e7; const soon = {}; p.u._noteOwed(soon); const next = p.u.eventForRid('req_200'), whole = p.u.aggregateAsync({ to: T + DAY }, { note: (p.after = {}) }); g3.open(); const ev = await next, full = await whole;
    ok(soon.walk && soon.walk.stands === null && !soon.walk.failed && ev && ev.rid === 'req_200' && full.totals.requests === 41 && !p.after.walk, 'the disk answers: both look-ups have the row, and nothing is said', { soon, ev, n: full.totals.requests, after: p.after });
    const kept = { walk: { id: 'x-3', since: 1, stands: { since: 1, place: 'conversations' } } }, was = JSON.stringify(kept); p.u._owe([p.file]); p.u._noteOwed(kept); ok(JSON.stringify(kept) === was, 'what the walk already says of itself is left as it is', kept);
  } finally { g3.open(); u3(); }

  // a long landing is no disk that does not answer: nothing is out then
  const lands = async (UH) => { const v = world(UH), r = {}; v.add(rows(1000, BIG, { pad: PAD })); await v.u._lanes.run(v.file, () => v.u._lanes.append(v.file, { name: 'usage-shards.write', text: rows(200, 1) })); v.u._owe([v.file]); v.u._absorbStepped(); await till(() => v.u._evCache.pending); v.u.rowsLateMs = 1e-6; const m = {}; v.u._noteOwed(m); r.walk = m.walk; r.landed = v.n() - 40; await v.u.whenWarm(); return r; };
  const n1 = await lands(UsageHistory), n2 = await lands(MU.load('src/usage-history.js', anchored(anchored(SRC, 'stands = call && performance.now() - r.since >= this._lateMs() && performance.now() - call.t0 >= this._lateMs() / 2,', 'stands = performance.now() - r.since >= this._lateMs(),', 'late is enough'), '{ stands: { since: call.at, place: call.place } }', "{ stands: { since, place: 'data' } }", 'and its other half'), 'late-stands').UsageHistory);
  ok(n1.landed > 0 && n1.landed < BIG && !!n1.walk && !n1.walk.stands && !n1.walk.failed && !!n2.walk.stands, `rows that take long to land (${n1.landed} of ${BIG + 1} so far): the figures are behind, and no disk is blamed (RED: late is taken for a disk that does not answer)`, { n1, n2 });
  // …nor in the walk's own word, whose last step is to read its rows back
  const walks = async (UH) => { const v = world(UH), r = {}; v.u.walkStandsMs = 1e-6; talk(v, 1); const un = onShardAppend(async (f, t, write) => { const x = await write(t); fs.appendFileSync(f, rows(1000, BIG, { pad: PAD })); return x; });
    try { const w = v.u.scan(true); await till(() => v.u._owes.size && v.u._evCache.pending); r.walk = v.u.walkState(); await w; r.n = v.n(); } finally { un(); } return r; };
  const m1 = await walks(UsageHistory), m2 = await walks(copy('if (appendedNow) await this._absorbStepped();', "if (appendedNow) await this._walkWait('its new rows, read back', () => this._absorbStepped());", 'read-back-stands'));
  ok(!!m1.walk && m1.walk.stands === null && m1.n === 41 + BIG && !!m2.walk && !!m2.walk.stands, 'a walk whose rows take long to land says of no disk that it does not answer (RED: its whole last step taken for one call)', { m1, m2 });
}
clearInterval(alive);
report();
