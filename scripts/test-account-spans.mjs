#!/usr/bin/env node
// lane bl-design (row B-6631, 主开发 r19538): SEVERAL SPANS OF THE USAGE LEDGER IN ONE ASK (Manage agents: today and seven days, each beside a span of the same length), in-process, over a ledger of
// the shape of a real one (scripts/usage-shape-fixture.mjs) with rows beside it that try the edges.
//   ① EACH SPAN IS WHAT aggregate() ANSWERS FOR IT ALONE: totals, the first and the last instant, each account and each pool, with its name, its unpriced part; for spans on quarter-hours, for some
//     that cut one, for some that lie upon each other, and for one with nothing in it; and when the whole ledger begins. RED: the copy that takes a slot into a span that ends before it
//   ② ONE WALK OVER THE CELLS for all of them, in slices that let the hub go on; a ledger rebuilt under it is asked once more; without cells each span goes the row road, with the same answer.
//     RED: the copy that never lets go, the one whose second loop does not, the one that reads a cell for each span, the one that does not look whether the ledger is still the same
//   ③ EARLY: what the hub holds is answered, and what it leaves out is counted; whole behind it
//   ⑤ ONE MACHINE, AND WHICH PROGRAM (host, split): each span is what aggregate() answers for that machine alone, its beginning is that machine's own, and the cross of program and account rides along;
//     by the cells and by the rows. RED: the copy that folds every machine
//   ④ THE ROUTE: the page names its spans and the hub cuts them by the instance's own zone (src/zone-days.js), each up to the end of the quarter-hour that runs; one wait for the walk; a wrong
//     name is refused and folds nothing; the answer holds the accounts and the pools alone, no conversation and no folder; a slow one is one line in
//     the journal, its time and how much there was to go through, no name and no sum, once a minute
// Run: node scripts/test-account-spans.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { writeUsageShapeLedger } from './usage-shape-fixture.mjs';

const require = createRequire(import.meta.url), REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker(), J = JSON.stringify, tmp = scratchDir('account-spans');
const HIST = 'src/usage-history.js', ROUTES = 'src/server/account-usage-routes.js', src = fs.readFileSync(path.join(REPO, HIST), 'utf8'), M = mutantCopies('account-spans', REPO), { UsageHistory } = require(path.join(REPO, HIST));
const Q = 9e5, DAY = 864e5, NOW = Math.floor(Date.now() / Q) * Q, shardOf = (ts) => `events-${new Date(ts).toISOString().slice(0, 7)}.ndjson`;
let n = 0; const row = (ts, more = {}) => ({ ts, rid: `req_edge${++n}`, mid: `msg_edge${n}`, sid: 'edge', cwd: '/w/edge', model: 'claude-sonnet-4-5', be: 'claude', acct: 'sub-edge', aname: 'Edge', atype: 'subscription', mode: 'default', origin: 'main', i: 1000, o: 100, cw5: 0, cw1: 0, cr: 5000, ...more });
function ledger(sub, { hot = 1e12, Mod = UsageHistory } = {}) {
  const data = path.join(tmp, sub); writeUsageShapeLedger(data, { now: NOW });
  const uh = new Mod({ dataDir: data, homeDir: path.join(tmp, `${sub}-home`), scanBudgetBytes: 1 }); uh.ledgerHotMaxBytes = hot; uh.earlyWalkMs = 40; if (hot < 1e12) uh.ledgerWindowMs = 2 * DAY;
  const edge = NOW - 3 * DAY, rows = [row(edge), row(edge - 1), row(edge + Q - 1), row(edge + Q), row(edge + 7 * 60e3), row(NOW - 8 * DAY, { pool: 'pool-edge' }), row(NOW - DAY, { be: 'codex', acct: null, aname: null, atype: 'global', model: 'gpt-5.5' }), row(NOW - DAY + 1e3, { acct: 'pv-edge', atype: 'provider', model: 'vendor/unknown-9', aname: 'A vendor' })];
  // a person's price row with a threshold that no cell knows, and two rows of one cell on its two sides: that slot is folded from its rows
  const at = Math.floor((NOW - 5 * DAY) / Q) * Q + 60e3; rows.push(row(at, { sid: 'long', i: 1000, cr: 254000 }), row(at + 60e3, { sid: 'long', i: 1000, cr: 264000 }));
  for (const r of rows) fs.appendFileSync(path.join(uh.dir, shardOf(r.ts)), `${J(r)}\n`);
  uh._loadEvents(); uh.setPricing({ accounts: { 'sub-other': { tiers: { sonnet: { input: 3, output: 15, cacheWrite5m: 3.75, cacheWrite1h: 6, cacheRead: 0.3, long: { above: 260000, input: 6, output: 22.5, cacheWrite5m: 7.5, cacheWrite1h: 12, cacheRead: 0.6 } } } } } });
  return uh;
}
const uh = ledger('hot'), edge = NOW - 3 * DAY;
const SPANS = [{ from: NOW - DAY, to: NOW - 1 }, { from: NOW - 7 * DAY, to: NOW - 1 }, { from: NOW - 2 * DAY, to: NOW - DAY - 1 }, { from: NOW - 14 * DAY, to: NOW - 7 * DAY - 1 }], CUT = [{ from: edge, to: edge + Q - 1 }, { from: edge + 5 * 60e3, to: edge + Q + 5 }, { from: edge - 1, to: edge }, { from: NOW + DAY, to: NOW + 2 * DAY }];
const near = (a, b) => Math.abs((a || 0) - (b || 0)) <= 1e-9 * Math.max(1, Math.abs(b || 0)), KEYS = ['requests', 'sessions', 'input', 'output', 'cacheRead', 'cacheWrite', 'totalTokens', 'unpricedRequests', 'unpricedTokens'];
const sameRow = (a, b) => KEYS.every((k) => (a[k] || 0) === (b[k] || 0)) && near(a.cost, b.cost) && (a.name ?? null) === (b.name ?? null) && (a.type ?? null) === (b.type ?? null);
const sameGroup = (a, b) => a.length === b.length && b.every((y) => { const x = a.find((z) => z.key === y.key); return !!x && sameRow(x, y); });
/** the spans that part from aggregate()'s answer for each alone */
const parted = (got, spans, of = uh) => spans.filter((s, i) => { const one = of.aggregate({ from: s.from, to: s.to }), g = got.spans[i]; return !(g.from === s.from && g.to === s.to && sameRow(g.totals, one.totals) && J(g.range) === J(one.range) && sameGroup(g.groups.account, one.groups.account) && sameGroup(g.groups.pool, one.groups.pool)); });

console.log('① each span is what it is alone');
{
  const got = await uh.spansAsync(SPANS), cut = await uh.spansAsync(CUT);
  ok(J(parted(got, SPANS)) === '[]' && got.spans[1].totals.requests > 100 && got.spans[1].groups.account.length > 5 && got.spans[1].groups.pool.length > 0, 'the four of the page: totals, range, accounts and pools', { parted: parted(got, SPANS), got: got.spans.map((s) => s.totals.requests) });
  ok(J(parted(cut, CUT)) === '[]' && J(cut.spans.map((s) => s.groups.account.find((a) => a.key === 'sub-edge')?.requests || 0)) === J([3, 3, 2, 0]) && J(cut.spans[3].range) === J({ from: null, to: null }), 'spans that cut a quarter-hour, that lie upon each other, and one with nothing in it', cut.spans.map((s) => [s.totals.requests, s.range]));
  let oldest = Infinity; for (const f of fs.readdirSync(uh.dir)) if (/^events-.*\.ndjson$/.test(f)) for (const l of fs.readFileSync(path.join(uh.dir, f), 'utf8').split('\n')) if (l) oldest = Math.min(oldest, JSON.parse(l).ts || Infinity);   // (from the files: the rows in memory are the newest ones alone)
  ok(got.since === Math.floor(oldest / Q) * Q && got.since < SPANS[1].from && cut.since === got.since, 'and when the whole ledger begins, whatever is asked', [got.since, oldest]);
  const un = got.spans[1].groups.account.find((a) => a.key === 'pv-edge'); ok(!!un && un.unpricedRequests === 1 && un.cost === 0 && got.fold.rowSlots >= 1, 'a model without a price is counted apart; a slot that straddles a price is folded from its rows', [un, got.fold]);
  const Loose = M.load(HIST, anchored(src, 'const cell = U.cell(i); for (let j = 0; j < at.length; j++) if (slot >= at[j].lo && slot <= at[j].hi)', 'const cell = U.cell(i); for (let j = 0; j < at.length; j++) if (slot >= at[j].lo)', 'a span without its end'), 'no-end').UsageHistory, loose = ledger('loose', { Mod: Loose });
  ok(parted(await loose.spansAsync(SPANS), SPANS, loose).length > 0, 'RED (a span without its end): yesterday holds today as well');
}

console.log('② one walk, in slices');
{
  // how often the hub's loop came round during one ask that lets go at each of its stops, and which cells were read
  const walked = async (of) => { let turns = 0, on = true; const tick = () => { turns++; if (on) setImmediate(tick); }, U = of._evCache.cells, cell = U.cell, read = []; U.cell = function (i) { read.push(i); return cell.call(this, i); }; setImmediate(tick); let got; try { got = await of.spansAsync(SPANS, { sliceMs: 0 }); } finally { on = false; U.cell = cell; } return { got, turns, stops: 2 * Math.ceil(U.n / 1024) + got.fold.rowSlots, read: read.length, twice: read.length - new Set(read).size, cells: U.n }; };
  const one = await walked(uh), { got: _g, ...seen } = one; ok(one.turns >= one.stops && one.read > 0 && one.twice === 0 && J(parted(one.got, SPANS)) === '[]', 'each cell is read once for all the spans, and between its slices the hub goes on: in both of its loops, and behind each slot read by its rows', seen);
  const Each = M.load(HIST, anchored(src, 'const cell = U.cell(i); for (let j = 0; j < at.length; j++) if (slot >= at[j].lo && slot <= at[j].hi) this._aggCell(sts[j], cell, rates[i]);', 'for (let j = 0; j < at.length; j++) if (slot >= at[j].lo && slot <= at[j].hi) this._aggCell(sts[j], U.cell(i), rates[i]);', 'a walk for each span'), 'each-span').UsageHistory, each = await walked(ledger('each', { Mod: Each })); ok(each.twice > 0, 'RED (a walk for each span): today\'s cells are read again for the week', each.twice);
  const Fold = M.load(HIST, anchored(src, 'if ((i & 1023) === 0) await breathe();\n      const slot = U.k[i * NKEY]; if (rates[i] === undefined', 'const slot = U.k[i * NKEY]; if (rates[i] === undefined', 'the second loop in one go'), 'fold-in-one').UsageHistory, fold = await walked(ledger('fold', { Mod: Fold })); ok(fold.turns < fold.stops, 'RED (the second loop in one go): the hub waits for all of it', [fold.turns, fold.stops]);
  const Tight = M.load(HIST, anchored(src, "if (Date.now() - t0 >= sliceMs) { await new Promise((r) => setImmediate(r)); t0 = Date.now(); if (this._evCache !== c) throw Object.assign(new Error('the usage ledger was rebuilt during the read'), { code: 'STALE' }); }\n    };\n    for (let i = 0; i < n; i++) {\n      if ((i & 1023) === 0)", "};\n    for (let i = 0; i < n; i++) {\n      if ((i & 1023) === 0)", 'no slices'), 'no-slices').UsageHistory, tight = ledger('tight', { Mod: Tight });
  let beats = 0, run = true; const beat = () => { beats++; if (run) setImmediate(beat); }; setImmediate(beat); await tight.spansAsync(SPANS, { sliceMs: 0 }); run = false; ok(beats < 5, 'RED (no slices): it holds the hub from its first cell to its last', beats);
  // rebuilt under it
  const swap = async (of) => { const keep = of._evCache, walk = of._cellsSpans.bind(of); let walks = 0; of._cellsSpans = (...a) => { walks++; return walk(...a); }; setImmediate(() => { of._evCache = Object.assign(Object.create(Object.getPrototypeOf(keep)), keep); }); try { return { got: await of.spansAsync(SPANS, { sliceMs: 0 }), walks, other: of._evCache !== keep }; } finally { delete of._cellsSpans; of._evCache = keep; } };
  const keep = uh._evCache, again = await swap(uh); ok(again.walks === 2 && again.other && J(parted(again.got, SPANS)) === '[]', 'a ledger rebuilt under it, between two slices: once more, on the new one', [again.walks, again.other]);
  const Blind = M.load(HIST, anchored(src, "t0 = Date.now(); if (this._evCache !== c) throw Object.assign(new Error('the usage ledger was rebuilt during the read'), { code: 'STALE' }); }\n    };\n    for (let i = 0; i < n; i++) {\n      if ((i & 1023) === 0) await breathe();\n      const slot = U.k[i * NKEY]; if (slot > 0", "t0 = Date.now(); }\n    };\n    for (let i = 0; i < n; i++) {\n      if ((i & 1023) === 0) await breathe();\n      const slot = U.k[i * NKEY]; if (slot > 0", 'it does not look'), 'blind').UsageHistory, blind = await swap(ledger('blind', { Mod: Blind })); ok(blind.walks === 1, 'RED (it does not look): the figures of a ledger that is gone', blind.walks);
  const cells0 = keep.cells; keep.cells = null; let rows; try { rows = await uh.spansAsync([...SPANS, CUT[1]]); } finally { keep.cells = cells0; } ok(J(parted(rows, [...SPANS, CUT[1]])) === '[]' && rows.fold.cells === 0, 'no cells (a boot, a rebuild): the row road, the same answer', parted(rows, [...SPANS, CUT[1]]));
  const gone = new AbortController(); gone.abort(); let why = null; try { await uh.spansAsync(SPANS, { signal: gone.signal }); } catch (e) { why = e.code; } ok(why === 'ABORTED', 'its asker went away: it stops', why);
}

console.log('③ early');
{
  const cold = ledger('cold', { hot: 1 }), c = cold._evCache, early = await cold.spansAsync(CUT.slice(0, 3), { early: true }), whole = await cold.spansAsync(CUT.slice(0, 3));
  ok(c.cold.n > 0 && !!early.early && early.early.rowsUnread > 0 && !whole.early && J(parted(whole, CUT.slice(0, 3), cold)) === '[]', 'the older rows of a slot are left out and counted; whole behind it', { cold: c.cold.n, early: early.early, parted: parted(whole, CUT.slice(0, 3), cold) });
}

console.log('⑤ one machine, and which program');
{
  const X = [['backend', 'account']], want = (host, of = uh) => SPANS.map((s) => of.aggregate({ from: s.from, to: s.to, hostFilter: host, pivots: X })), same = (got, host, of = uh) => want(host, of).every((one, i) => sameRow(got.spans[i].totals, one.totals) && sameGroup(got.spans[i].groups.account, one.groups.account) && J(got.spans[i].pivots['backend:account'].map((r) => [r.key, Object.keys(r.cells), Object.values(r.cells).map((c) => c.requests)])) === J(one.pivots['backend:account'].map((r) => [r.key, Object.keys(r.cells), Object.values(r.cells).map((c) => c.requests)])));
  const at = NOW - 9 * DAY; for (const [i, r] of [[0, {}], [1, { be: 'codex', model: 'gpt-5.5' }], [2, {}]].map(([i, r]) => [i, row(at + i * 6 * DAY / 2 + 60e3, { acct: 'host-far', atype: 'host', aname: 'Far', host: 'host-far', ...r })])) fs.appendFileSync(path.join(uh.dir, shardOf(r.ts)), `${J(r)}\n`);
  uh._evCache.checkedAt = 0; uh._loadEvents();
  const far = await uh.spansAsync(SPANS, { host: 'host-far', split: true }), here = await uh.spansAsync(SPANS, { host: 'local', split: true }), all = await uh.spansAsync(SPANS, { split: true }), bare = await uh.spansAsync(SPANS);
  ok(same(far, 'host-far') && far.spans[1].totals.requests === 2 && J(Object.keys(Object.fromEntries(far.spans[1].groups.account.map((a) => [a.key, 1]))).sort()) === J(['host-far', 'host-far.codex']) && same(here, 'local') && same(all, null) && here.spans[1].totals.requests + far.spans[1].totals.requests <= all.spans[1].totals.requests, 'that machine alone, this one alone, and all: totals, accounts, and what each program used of each', { far: far.spans.map((s) => s.totals.requests), here: here.spans.map((s) => s.totals.requests), all: all.spans.map((s) => s.totals.requests) });
  ok(far.since === Math.floor((at + 60e3) / Q) * Q && here.since === bare.since && all.since === bare.since && !('pivots' in bare.spans[0]), 'its own beginning, so that nothing is compared with days before it; the cross only where it is asked for', [far.since, bare.since]);
  const cells0 = uh._evCache.cells; uh._evCache.cells = null; let rows; try { rows = await uh.spansAsync(SPANS, { host: 'host-far', split: true }); } finally { uh._evCache.cells = cells0; } ok(same(rows, 'host-far') && rows.fold.cells === 0, 'and by the rows, where there are no cells');
  const Any = M.load(HIST, anchored(src, 'const st = this._aggBegin(of); st.dims', 'const st = this._aggBegin({ ...of, hostFilter: null }); st.dims', 'every machine'), 'every-machine').UsageHistory, any = ledger('any', { Mod: Any }); ok((await any.spansAsync(SPANS, { host: 'host-far', split: true })).spans[1].totals.requests > 100, 'RED (every machine): one that nothing ran on shows the sum of all');
}

console.log('④ the route');
{
  const mount = (h) => { const map = {}; require(path.join(REPO, ROUTES)).create({ app: new Proxy({}, { get: (_t, verb) => (p, ...fns) => { map[`${String(verb).toUpperCase()} ${p}`] = fns[fns.length - 1]; } }), rootDir: REPO, engine: {}, serverSetting: () => undefined, getUsageHistory: () => h, getAccounts: () => ({}), getHosts: () => ({}), getMounts: () => ({}), getTelemetry: () => ({}), getLoginExpiryWatch: () => null });
    return (q) => new Promise((yes) => { let code = 200; map['GET /api/usage-stats/spans']({ query: q, on() { } }, { writableEnded: false, status(c) { code = c; return this; }, json(b) { yes({ code, body: JSON.parse(J(b)) }); } }); }); };
  let scans = 0, folds = 0; const scan = uh.scan.bind(uh), spansAsync = uh.spansAsync.bind(uh); uh.scan = (...a) => { scans++; return scan(...a); }; uh.spansAsync = (...a) => { folds++; return spansAsync(...a); };
  const ZONE = new Intl.DateTimeFormat('en', { timeZone: 'Asia/Kolkata' }).resolvedOptions().timeZone;   // the name this engine has for it (one of two, by its age)
  const ZD = require(path.join(REPO, 'src/zone-days.js')), OF = require(path.join(REPO, 'src/server/owner-facts.js')), NAMES = ['today', 'week', 'yesterday', 'week-before'], ask = mount(uh); OF.configure({ setting: (k) => (k === 'instance.timezone' ? 'Asia/Kolkata' : undefined) });
  const got = await ask({ names: NAMES.join(','), early: '1' }), clock = got.body.clock, until = Math.ceil((clock.now + 1) / Q) * Q - 1, meant = NAMES.map((x) => ZD.spanOf(x, 'Asia/Kolkata', until));
  ok(got.code === 200 && scans === 1 && folds === 1 && J(got.body.spans.map((x) => x.name)) === J(NAMES) && J(parted(got.body, meant)) === '[]', 'four names: the hub cuts them, one wait for the walk, one fold', { code: got.code, scans, folds, got: got.body.spans && got.body.spans.map((x) => [x.name, x.from, x.to]), meant });
  ok(clock.zone === ZONE && got.body.spans[0].from === clock.today.from && got.body.spans.every((x) => (x.to + 1) % Q === 0) && clock.now >= clock.today.from && clock.now < clock.today.until && [23, 24, 25].includes((clock.today.until - clock.today.from) / 36e5) && !got.body.early, 'by the instance\'s own zone; each ends with a quarter-hour, so that no old row is read for an edge; and it says when its today is over', clock);
  ok(J([...new Set(got.body.spans.flatMap((s) => Object.keys(s.groups)))]) === J(['account', 'pool']) && !J(got.body).includes('/home/u/') && !J(got.body).includes('"session"'), 'no conversation and no folder in the answer', J(got.body).length);
  { const one = await ask({ names: 'today,week', host: 'host-far', split: '1' }), w = one.body.spans[1]; ok(one.code === 200 && w.totals.requests === 2 && w.pivots['backend:account'].map((r) => r.key).join() === 'claude,codex' && !('pivots' in got.body.spans[0]), 'the machine and the split are asked for in the address', w.totals); folds--; scans--; }
  const bad = []; for (const q of ['', 'tomorrow', 'today,1-2', Array.from({ length: 9 }, () => 'today').join(','), 'today']) bad.push((await ask({ names: q })).code); ok(J(bad) === J([400, 400, 400, 400, 200]) && folds === 2, 'a wrong ask is refused and folds nothing', bad);
  const said = [], log = console.log; let ahead = 0; const now = performance.now.bind(performance); uh.spansAsync = async (...a) => { ahead += 1500; return spansAsync(...a); }; performance.now = () => now() + ahead;
  console.log = (...a) => { const l = a.join(' '); if (l.startsWith('[usage] the accounts')) said.push(l); else log(...a); }; try { await ask({ names: 'today,week' }); await ask({ names: 'today,week' }); } finally { console.log = log; performance.now = now; }
  ok(said.length === 1 && /took 1\.\d s, \d+\.\d s of it waiting for the walk \(\d+ cells, \d+ slots by their rows; \d+ rows in the ledger\)$/.test(said[0]) && !/sub-|\$|Edge/.test(said[0]), 'a slow one is one line in the journal, once a minute: its time and how much there was, no name and no sum', said);
}
report();
