#!/usr/bin/env node
// test-usage-window-partial — B-cdad (lane hub-loop-stalls, 主开发 r8851 rulings (3) and (4)): A PARTIAL TOTAL IS NEVER DRAWN AS THE
// WHOLE, judged by A TABLE. Road (cells; cells with straddling slots; rows — the road while the cells stand aside: an absorb pass, a
// stand-down, a boot) × range (7, 30, 90 days) × what is missing (nothing; the older days; straddling slots' older rows; the walk still
// running) → the fields the REAL route hands back for the Usage window's first ask (early=1), what the page draws under each total
// (the window's own note builder, src/lib/usage-ledger-note.js, and its «so far» rule) and what the fill — the same ask, whole —
// changes. A small ledger: the hot window cut at 20 days (so 7 days is memory and 30 / 90 reach past it), pairs of rows whose whole
// prompts straddle the price table's long threshold (272 000) planted at 3, 25 and 60 days.
//   ① THE TABLE, printed whole; every row: an early answer whose totals differ from the fill's carries its partial lines and «so far»,
//      an early answer with nothing missing has no early field and the fill's own totals
//   ② RED: the note builder with its early rule cut (isEarlyPartial false) draws a partial as whole — the same table fails it
//   ③ EVERY OTHER CALLER (ruling (4)): an ask without early=1 is answered as the release's road — the sync aggregate()'s totals, no
//      early field, the walk awaited whole
//   ④ THE COLD READ BY SHARD AND RANGE (ruling (1)): the whole fold of the straddling slots opens each shard once — never once a row
//   ⑤ A WALK THAT STANDS (B-54e3, 主开发 r16052): one call of the walk held. The whole ask answers at its bound with the figures of the last walk
//      that ended and says since when which disk does not answer; the page draws it «so far» with that line; a message's look-up says it too;
//      the call answers: the newest usage is in, nothing is said. RED: the ask with no bound (the release) does not come back; a page that
//      does not read the mark draws the short figures as whole. ⑥ the popup's ask by itself: until it is found, closed, or its pace is at its end
//   ⑦ A WALK THAT COULD NOT READ (主开发 r16419) is no walk that found nothing new: a list, a file or a folder its storage refused or its mount door shut —
//      the figures stay «so far», the reading is said to fail, what was read is in; «not there» and «not allowed» cry no wolf; each with its RED
//   ⑨ (B-9a2a) rows of the hub's own its ledger cannot read back: the REAL route hands the fold its own words, and the page says it, since one instant. RED: the route's note cut
//   ⑧ what the window's own ask begins and names (a walk's count, never its time), a split beside a standing walk, the pace, a hidden page, the popup
// Run: node scripts/test-usage-window-partial.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import util from 'node:util';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const { UsageHistory } = require(path.join(REPO, 'src/usage-history.js'));
const NOTE = await import(pathToFileURL(path.join(REPO, 'src/lib/usage-ledger-note.js')).href);
const CW = await import(pathToFileURL(path.join(REPO, 'src/lib/usage-cost-words.js')).href);
const NOTE_SRC = fs.readFileSync(path.join(REPO, 'src/lib/usage-ledger-note.js'), 'utf8');
const RED_RULE = 'export const isEarlyPartial = (d) => !!(';
const NOTE_RED = await import('data:text/javascript,' + encodeURIComponent(NOTE_SRC.replace(RED_RULE, 'export const isEarlyPartial = (d) => false && !!(')));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-usage-partial-'));
process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { } });
const DAY = 864e5, Q = 9e5, NOW = Math.floor(Date.now() / Q) * Q - Q;
const shardOf = (ts) => { const d = new Date(ts); return `events-${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}.ndjson`; };
let n = 0;
const row = (ts, extra = {}) => ({ ts, rid: `req_${++n}`, mid: `msg_${n}`, sid: 's' + (n % 7), cwd: '/w/p' + (n % 3), model: 'claude-sonnet-4-5', be: 'claude', acct: null, atype: 'subscription', mode: 'default', origin: 'main', i: 1200, o: 400, cw5: 900, cw1: 0, cr: 40000, ...extra });
/** a ledger: one row every 2 h over 100 days; `straddles` ⇒ a person's price row with a long threshold the cells' class set does not name
 *  (260 000, an account override — the product's own road, setPricing) and a pair of rows in one slot, one key, whole prompts 255 000 and
 *  265 000: ONE cell (both above 200 000, under 272 000) whose prompts straddle 260 000 — its slot folds from its rows */
function ledger(sub, straddles) {
  const uh = new UsageHistory({ dataDir: path.join(tmp, sub), homeDir: path.join(tmp, sub + '-home'), scanBudgetBytes: 1, scanYield: () => (gate ? gate.p : Promise.resolve()) });
  uh.ledgerWindowMs = 20 * DAY; uh.ledgerHotMaxBytes = 1e12; uh.earlyWalkMs = 50;
  const evs = [];
  for (let t = NOW - 100 * DAY; t < NOW; t += 2 * 36e5) evs.push(row(t));
  if (straddles) for (const d of [3, 25, 60]) { const at = Math.floor((NOW - d * DAY) / Q) * Q + 60e3; evs.push(row(at, { sid: 'long-' + d, cwd: '/w/long', cr: 254000 - 900, i: 1000 }), row(at + 120e3, { sid: 'long-' + d, cwd: '/w/long', cr: 264000 - 900, i: 1000 })); }   // the pair: one key (the same sid and cwd)
  fs.mkdirSync(uh.dir, { recursive: true });
  for (const ev of evs) fs.appendFileSync(path.join(uh.dir, shardOf(ev.ts)), JSON.stringify(ev) + '\n');
  uh._loadEvents();
  if (straddles) uh.setPricing({ accounts: { 'sub-straddle-row': { tiers: { sonnet: { input: 3, output: 15, cacheWrite5m: 3.75, cacheWrite1h: 6, cacheRead: 0.3, long: { above: 260000, input: 6, output: 22.5, cacheWrite5m: 7.5, cacheWrite1h: 12, cacheRead: 0.6 } } } } } });
  return uh;
}
let gate = null;   // the walk held mid-way (its yield waits on this) — the «walk still running» rows
/** the REAL route on a fake app (the window's own road, as test-usage-window-pivots mounts it) → GET /api/usage-stats (or another GET of it) */
function routeOf(uh, at = '/api/usage-stats', routes = null) {   // routes: an edited copy of the module (a RED's)
  const h = {};
  (routes || require(path.join(REPO, 'src/server/account-usage-routes.js'))).create({ app: new Proxy({}, { get: (_t, verb) => (p, ...fns) => { h[String(verb).toUpperCase() + ' ' + p] = fns[fns.length - 1]; } }), rootDir: REPO, engine: {}, serverSetting: () => undefined,
    getUsageHistory: () => uh, getAccounts: () => ({}), getHosts: () => ({}), getMounts: () => ({}), getTelemetry: () => ({}), getLoginExpiryWatch: () => null });
  return (q) => new Promise((resolve) => { let code = 200; h['GET ' + at]({ query: q, on() { } }, { writableEnded: false, status(c) { code = c; return this; }, json(b) { resolve({ code, body: JSON.parse(JSON.stringify(b)) }); } }); });
}
/** what the page draws for an answer: the note's lines (the window's own builder over a minimal document) and «so far» on the tiles */
function drawn(N, d) {
  const doc = { createElement: () => { const el = { className: '', textContent: '', kids: [], appendChild(x) { this.kids.push(x); return x; } }; return el; } };
  const el = N.ledgerNoteEl(doc, d, (w, v) => String(w).replace(/\{(\w+)\}/g, (_, k) => (v && v[k] != null ? v[k] : '{' + k + '}')), Date.now(), { stamp: (ms) => new Date(ms).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' });
  return { lines: el ? el.kids.map((k) => k.textContent) : [], soFar: N.isEarlyPartial(d) };
}
const sumOf = (d) => d && d.totals ? `${d.totals.requests} req / ${Math.round((d.totals.totalTokens || 0) / 1e3)}k tok` : String(d && (d.error || d.code));
/** the same totals: requests and tokens exactly, the cost within 1e-9 of itself (a fold of cells and a fold of rows add in another order) */
const same = (a, b) => !!(a && b && a.totals && b.totals && a.totals.requests === b.totals.requests && a.totals.totalTokens === b.totals.totalTokens && Math.abs((a.totals.cost || 0) - (b.totals.cost || 0)) <= 1e-9 * Math.max(1, Math.abs(b.totals.cost || 0)));

// ── the ledgers and the roads ──
const plain = ledger('plain', false), strad = ledger('strad', true);
const askPlain = routeOf(plain), askStrad = routeOf(strad);
const fromOf = (days) => String(Math.floor((NOW - days * DAY) / Q) * Q);
const cellsAside = async (uh, f) => { const c = uh._evCache, keep = c.cells; c.cells = null; try { return await f(); } finally { c.cells = keep; } };
const TABLE = [];
async function rowOf(road, days, ask, { aside = null, walk = false } = {}) {
  const q = { from: fromOf(days) };
  const run = (x) => (aside ? cellsAside(aside, x) : x());
  let early;
  if (walk) {
    // the walk held mid-way: a transcript with bytes, its yield waiting on the gate; the early ask answers past earlyWalkMs
    const uh = walk;
    const pd = path.join(uh.projectsDir, '-w-p0'); fs.mkdirSync(pd, { recursive: true });
    fs.appendFileSync(path.join(pd, '0b0e5f1e-0000-4000-8000-00000000000' + (days % 10) + '.jsonl'), JSON.stringify({ type: 'user', message: { role: 'user', content: 'x' } }) + '\n');
    let release; gate = { p: new Promise((r) => { release = r; }) };
    uh._lastScanAt = 0;
    early = await run(() => ask({ ...q, early: '1' }));
    gate = null; release();
    await uh.scanSettled();
  } else early = await run(() => ask({ ...q, early: '1' }));
  const whole = await run(() => ask(q));
  const e = early.body, w = whole.body;
  const missing = !e.early ? 'nothing' : [Number.isFinite(e.early.olderBefore) ? 'the older days' : null, e.early.rowsUnread ? 'straddling slots' : null, e.early.walk ? 'the walk' : null].filter(Boolean).join(' + ');
  const d = drawn(NOTE, e), dRed = drawn(NOTE_RED, e);
  TABLE.push({ road, days, missing, fields: e.early || null, early: sumOf(e), lines: d.lines, soFar: d.soFar, fill: sumOf(w), fillEarly: w.early || null, partialShort: !same(e, w), redLines: dRed.lines, redSoFar: dRed.soFar, code: early.code });
}
await rowOf('cells', 7, askPlain);
await rowOf('cells', 30, askPlain);
await rowOf('cells', 90, askPlain);
await rowOf('cells + straddles', 7, askStrad);
await rowOf('cells + straddles', 30, askStrad);
await rowOf('cells + straddles', 90, askStrad);
await rowOf('rows', 7, askStrad, { aside: strad });
await rowOf('rows', 30, askStrad, { aside: strad });
await rowOf('rows', 90, askStrad, { aside: strad });
await rowOf('cells', 30, askPlain, { walk: plain });
await rowOf('rows', 30, askPlain, { aside: plain, walk: plain });

console.log('① THE TABLE — road × range × what is missing → the route\'s fields, the page under the totals, the fill');
for (const r of TABLE) console.log(`  ${r.road.padEnd(18)} ${String(r.days).padStart(2)} d  missing: ${r.missing.padEnd(28)} fields ${JSON.stringify(r.fields)}  early ${r.early}  → fill ${r.fill}${r.fillEarly ? ' (fill still early!)' : ''}\n${' '.repeat(26)}page: ${r.soFar ? '«so far» under each total; ' : ''}${r.lines.length ? r.lines.map((l) => '«' + l + '»').join(' ') : '(no line)'}`);
const lawOf = (r, red) => {
  const lines = red ? r.redLines : r.lines, soFar = red ? r.redSoFar : r.soFar;
  if (r.code !== 200 || r.fillEarly) return false;                                   // the early ask answered; the fill is whole
  if (r.partialShort) return soFar && lines.some((l) => /^Partial:|^The newest usage is still being read/.test(l));   // a short total is SAID partial
  return !r.fields || (soFar && lines.length > 0);                                   // nothing short: no early field — or one that is said
};
const bad = TABLE.filter((r) => !lawOf(r, false));
ok(TABLE.length === 11 && bad.length === 0, `① every row of the table keeps the law (a partial total is never drawn as the whole): ${TABLE.length - bad.length} of ${TABLE.length}`, bad.map((r) => `${r.road} ${r.days} d`));
const kinds = new Set(TABLE.map((r) => r.missing));
ok(['nothing', 'the older days', 'straddling slots', 'the walk'].every((k) => [...kinds].some((x) => x.includes(k))), `① the table reaches every kind of missing: ${[...kinds].join(' | ')}`);
const shortRows = TABLE.filter((r) => r.partialShort);
ok(shortRows.length >= 4, `① ${shortRows.length} rows answer a SHORT early total (the fill is larger) — the law is judged where it can fail`);

// ── ② RED ──
const redBad = TABLE.filter((r) => !lawOf(r, true));
ok(shortRows.length > 0 && shortRows.every((r) => !lawOf(r, true)), `② RED: the note builder with its early rule cut draws a partial as whole on every short row (${shortRows.filter((r) => !lawOf(r, true)).length} of ${shortRows.length}; ${redBad.length} rows red in all)`);

// ── ③ every other caller ──
{
  const outs = [];
  for (const days of [7, 30, 90]) {
    const r = await askStrad({ from: fromOf(days) });
    const want = strad.aggregate({ from: Number(fromOf(days)) });
    outs.push({ days, okk: r.code === 200 && !('early' in r.body) && same(r.body, want), route: r.body.totals && [r.body.totals.requests, r.body.totals.totalTokens, r.body.totals.cost], sync: [want.totals.requests, want.totals.totalTokens, want.totals.cost] });
  }
  ok(outs.every((x) => x.okk), `③ an ask without early=1 is answered as the release's road — the sync fold's totals, no early field (7 / 30 / 90 d: ${outs.map((x) => x.okk).join(' / ')})`, outs);
}

// ── ④ one open a shard ──
{
  const P = fs.promises, open0 = P.open;
  let opens = 0;
  P.open = function (p, ...a) { if (String(p).startsWith(strad.dir)) opens++; return open0.call(P, p, ...a); };
  try { strad._cellFlights && strad._cellFlights.clear(); var whole90 = await askStrad({ from: fromOf(90) }); } finally { P.open = open0; }
  const fc = await strad.aggregateCells({ from: Number(fromOf(90)) });
  const coldShards = new Set();
  for (const sl of fc.fromCells.slots) { const a = sl * Q; if (a < strad._evCache.cutoff) for (const g of strad._coldWalk(a, a + Q - 1).groups) for (const s of g.sh) coldShards.add(s); }
  ok(whole90.code === 200 && opens > 0 && opens <= coldShards.size, `④ the whole 90-day fold read its straddling slots' older rows with ${opens} open(s) over ${coldShards.size} shard(s) — one a shard, never one a row`);
}

// ── ⑤ a walk that stands ──
{
  console.log('⑤ a walk that stands on a disk');
  const uh = plain, ask = askPlain, info = routeOf(uh, '/api/usage-stats/rid-info'), q = { from: fromOf(7) };
  uh.walkStandsMs = 20; uh.figuresWalkMs = 120; uh.askWalkMs = 60; const alive = setInterval(() => { }, 1000);   // the waits' timers hold no process
  const pd = path.join(uh.projectsDir, '-w-p0'), file = path.join(pd, '0b0e5f1e-0000-4000-8000-0000000000aa.jsonl');
  const said = (id) => { fs.mkdirSync(pd, { recursive: true }); fs.appendFileSync(file, JSON.stringify({ type: 'assistant', timestamp: new Date(NOW - 60e3).toISOString(), sessionId: '0b0e5f1e-0000-4000-8000-0000000000aa', cwd: '/w/p0', requestId: 'req_' + id, message: { id: 'msg_' + id, role: 'assistant', model: 'claude-sonnet-4-5', content: [], usage: { input_tokens: 10, output_tokens: 20 } } }) + '\n'); };
  // the walk's own call held: `home` a call on the conversations' folders, `data` one on the ledger's
  const wait = uh._walkWait; let held = null, reached = 0;
  uh._walkWait = function (what, work, where) { const h = held && (held.data ? where === undefined : where !== undefined) ? held : null; return wait.call(this, what, () => { if (!h) return work(); reached++; return h.p.then(work); }, where); };
  const stands = async (data, id) => {
    let go; held = { data, p: new Promise((r) => { go = r; }) }; reached = 0; said(id); uh._lastScanAt = 0;
    const t0 = Date.now(), before = uh.aggregate({ from: Number(q.from) });
    uh.scan(); for (const end = Date.now() + 15000; !reached && Date.now() < end;) await new Promise((r) => setTimeout(r, 2));   // the held call is out before anybody asks
    await new Promise((r) => setTimeout(r, uh.walkStandsMs + 5));
    const whole = await ask(q), early = await ask({ ...q, early: '1' }), one = await info({ mid: 'msg_' + id });
    const bare = uh.figuresSettled; uh.figuresSettled = () => uh.scanSettled();
    const red = await Promise.race([ask(q).then(() => 'answered'), new Promise((r) => setTimeout(() => r('held'), 300))]); uh.figuresSettled = bare;
    held = null; go(); await uh.scanSettled();
    return { t0, before, whole: whole.body, early: early.body, one: one.body, red, reached, after: (await ask(q)).body, then: (await info({ mid: 'msg_' + id })).body };
  };
  for (const [data, place, line] of [[false, 'conversations', /^The newest usage is missing: the disk with the conversations has not answered since \d{4}-/], [true, 'data', /^The newest usage is missing: the disk of VibeSpace's data folder has not answered since \d{4}-/]]) {
    const r = await stands(data, 'stand_' + place), w = r.whole, s = (w.walk && w.walk.stands) || {}, d = drawn(NOTE, w), e = drawn(NOTE, r.early), dr = drawn(NOTE_RED, w);
    ok(r.reached > 0 && s.place === place && s.since >= r.t0 && s.since <= Date.now() && !w.early && same(w, r.before), `the whole ask answers beside it: the figures of the last walk that ended, and «${s.place}» does not answer`, { reached: r.reached, walk: w.walk, early: w.early, whole: sumOf(w), before: sumOf(r.before) });
    ok(d.soFar && d.lines.length === 1 && line.test(d.lines[0]) && e.soFar && e.lines.length === 1 && line.test(e.lines[0]), `the page: «so far», «${d.lines[0]}» — once, under the first ask and under the whole one`, { whole: d, early: e });
    ok(r.one.found === false && !!r.one.walk && !!r.one.walk.stands && r.one.walk.stands.place === place && r.then.found === true && !r.then.walk, 'a message looked up: not in the ledger, and why; found once the disk answered', { one: r.one, then: r.then });
    ok(!r.after.walk && r.after.totals.requests === w.totals.requests + 1 && !drawn(NOTE, r.after).soFar, `the disk answered: the newest usage is in (${w.totals.requests} → ${r.after.totals.requests} requests), nothing is said`, { after: sumOf(r.after), walk: r.after.walk });
    ok(r.red === 'held', 'RED: with no bound the whole ask does not come back while the walk stands', r.red);
    ok(!dr.soFar && !dr.lines.some((l) => line.test(l)), 'RED: a page that does not read the mark draws the short figures as whole', dr);
  }
  // A WALK'S ROWS ARE AS OLD AS ITS READS — what the window's own ask is told (`again` = the walk an answer lacked, by its name)
  const nap = (ms) => new Promise((r) => setTimeout(r, ms)), own = (b) => ({ ...q, again: String(b.walk.id) });
  const out = async (id, hoursAgo = 0) => {   // one walk begun (so many hours ago), its first call out → how it ends
    let go; held = { data: false, p: new Promise((r) => { go = r; }) }; reached = 0; said(id); uh._lastScanAt = 0;
    const real = Date.now, clock = performance.now; Date.now = () => real() - hoursAgo * 36e5; performance.now = () => clock.call(performance) - hoursAgo * 36e5;
    try { uh.scan(); } finally { Date.now = real; performance.now = clock; }
    for (const end = Date.now() + 15000; !reached && Date.now() < end;) await nap(2);
    return async () => { held = null; go(); await uh.scanSettled(); };
  };
  {
    const one = await out('long1'), first = (await ask(q)).body; await one();
    const two = await out('long2'), mine = (await ask(own(first))).body, plainAsk = (await ask(q)).body; await two();
    ok(first.walk && !mine.walk && mine.totals.requests === first.totals.requests + 1 && !!plainAsk.walk, 'every walk longer than the wait, the next one out already: the window\'s own ask is whole once the walk it lacked has ended; one that hands nothing back is short again (the control)', { first: sumOf(first), mine: sumOf(mine), walk: [first.walk, mine.walk, plainAsk.walk] });
  }
  {
    uh._walkGood = uh._walkFrom = Date.now() - 2 * 36e5; uh._walkGoodT = performance.now() - 2 * 36e5;   // the last walk that ended had begun before the one below, as every walk does
    const old = await out('hour1', 1), short = (await ask(q)).body; uh.figuresWalkMs = 15e3;
    const waits = ask(q), mineWaits = ask(own(short)); await nap(20); await old(); const late = (await waits).body, lateOwn = (await mineWaits).body; said('hour2');
    uh.walkIn = function () { return this._lastScan > 0; }; const red = (await ask(own(short))).body; delete uh.walkIn;
    const mine = (await ask(own(short))).body; uh.figuresWalkMs = 120;
    ok(!!late.walk && !late.walk.stands && late.totals.requests === short.totals.requests + 1 && !!lateOwn.walk && lateOwn.walk.id === short.walk.id && !mine.walk && mine.totals.requests === late.totals.requests + 1, 'a walk that stood for an hour ends: its figures are an hour old and say so, to the ask that waited for it too; the window\'s own ask starts a new one and is whole', { short: sumOf(short), late: sumOf(late), mine: sumOf(mine), walk: [short.walk, late.walk, lateOwn.walk, mine.walk] });
    ok(!red.walk && red.totals.requests === late.totals.requests, 'RED: judged by when a walk ENDED, the hour-old figures are told as whole', { red: sumOf(red), walk: red.walk });
  }
  {
    const one = await out('minutes1', 4 / 60), short = (await ask(q)).body; await one();
    uh.walkStandsMs = 1e6; const two = await out('minutes2', 2 / 60), mine = (await ask(own(short))).body; await two(); uh.walkStandsMs = 20;   // each of its calls comes back in time
    ok(!!short.walk && !mine.walk && Math.abs(mine.asOf - short.walk.since) <= 50 && mine.totals.requests === short.totals.requests + 1 && drawn(NOTE, mine).lines.length === 1 && /^As of \d{4}-\d{2}-\d{2} /.test(drawn(NOTE, mine).lines[0]) && !drawn(NOTE, mine).soFar, 'walks that take minutes: the one the window lacked has ended, the next is out — whole, «as of» the start of the first, and the window rests', { short: short.walk, mine: { walk: mine.walk, asOf: mine.asOf }, n: [sumOf(short), sumOf(mine)], drawn: drawn(NOTE, mine) });
  }
  {
    const door = uh._paused; uh._paused = (roots) => roots.length > 1; said('shut1'); uh._lastScanAt = 0;
    const shut = (await ask(q)).body, still = (await ask(own(shut))).body, d = drawn(NOTE, shut); uh._paused = door; uh.figuresWalkMs = 15e3;
    const open = (await ask(own(still))).body;
    uh._metaMapAsync = async () => { throw new Error('made up: this walk fails'); }; said('bad1'); uh._lastScanAt = 0;
    const bad = (await ask(q)).body; delete uh._metaMapAsync; uh._lastScanAt = 0;
    const good = (await ask(own(bad))).body; uh.figuresWalkMs = 120;
    ok(!!shut.walk && !!shut.walk.stands && shut.walk.stands.place === 'conversations' && d.lines.length === 1 && /has not answered since/.test(d.lines[0]) && !!still.walk && !open.walk && open.totals.requests === shut.totals.requests + 1, 'the mount door stops the walks: no figure is told as whole, the disk is named; it opens and the next ask is whole', { shut: shut.walk, still: still.walk, lines: d.lines, open: open.walk, n: [sumOf(shut), sumOf(open)] });
    ok(!!bad.walk && !bad.walk.stands && !!bad.walk.failed && /reading it has failed since/.test(drawn(NOTE, bad).lines.join()) && !good.walk && good.totals.requests === bad.totals.requests + 1, 'a walk that failed: the figures are «so far»; the next one brings them whole', { bad: bad.walk, good: good.walk, n: [sumOf(bad), sumOf(good)] });
  }
  uh._walkWait = wait; clearInterval(alive);
}

// ── ⑥ the popup's ask by itself ──
{
  const run = async ({ foundAt = Infinity, closedAt = Infinity }) => { const drew = [], paces = []; let open = true, last = Promise.resolve(), k = 0; const later = (f, ms) => { paces.push(ms); last = last.then(async () => { if (k >= closedAt) open = false; await f(); }); };
    await NOTE.askUntilFound({ ask: async () => { k++; return { found: k >= foundAt }; }, alive: () => open, show: (r) => drew.push(r.found), later });
    for (let was = -1; was !== paces.length;) { was = paces.length; await last; await new Promise((r) => setImmediate(r)); }
    return { asked: k, drew, paces }; };
  const third = await run({ foundAt: 3 }), closed = await run({ closedAt: 2 }), never = await run({}), P = NOTE.LEDGER_AGAIN_MS;
  ok(third.asked === 3 && third.drew.join() === 'false,false,true' && closed.asked === 2 && never.asked === P.length + 1 && never.paces.join() === P.join() && P.every((ms, i) => ms >= 5000 && (!i || ms >= P[i - 1])), `⑥ asked again until found (${third.asked}), until closed (${closed.asked}), or ${never.asked} times at a growing pace and then left`, { third, closed, never });
}

// ── ⑦ a walk that could not read, ⑧ the window's own ask (主开发 r16419) ──
const Module = require('node:module');
/** a product file with one edit, as its own module (the RED's) */
const edited = (rel, edits, tag) => { const abs = path.join(REPO, rel), m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs)); m._compile(edits.reduce((t, [from, to]) => anchored(t, from, to, tag), fs.readFileSync(abs, 'utf8')), abs); return m.exports; };
const HISTORY = 'src/usage-history.js', ROUTES = 'src/server/account-usage-routes.js';
const P = fs.promises, REAL = { readdir: P.readdir, open: P.open, readFile: P.readFile };
const EIO = () => Object.assign(new Error('made up: the storage refuses'), { code: 'EIO' });
{
  const RED_GOOD = edited(HISTORY, [['      if (!left) { this._walkGood = from;', '      if (true) { this._walkGood = from;']], 'every walk that returns ended well').UsageHistory;
  /** one hub over an empty home of its own → its ask, a line of usage said in a folder, its walk's end; `stop(dir, answer)`: the list of that folder answers so */
  const world = (Cls, tag, routes) => {
    const root = path.join(tmp, tag), uh = new Cls({ dataDir: root, homeDir: root + '-home', scanBudgetBytes: 1, scanYield: () => Promise.resolve() });
    fs.mkdirSync(uh.dir, { recursive: true }); uh._loadEvents(); uh.walkStandsMs = 20; uh.figuresWalkMs = 15e3;   // an ask waits for its walk; the asks beside one that stands say 120
    const raw = routeOf(uh, '/api/usage-stats', routes), q = { from: fromOf(7) }, stops = new Map(), dirOf = (d) => path.join(uh.projectsDir, d), fileOf = (d) => path.join(dirOf(d), '0b0e5f1e-0000-4000-8000-0000000000bb.jsonl');
    let k = 0;
    const say = (d = '-w-p0') => { fs.mkdirSync(dirOf(d), { recursive: true }); k++; fs.appendFileSync(fileOf(d), JSON.stringify({ type: 'assistant', timestamp: new Date(NOW - 60e3).toISOString(), sessionId: '0b0e5f1e-0000-4000-8000-0000000000bb', cwd: '/w/p0', requestId: `req_${tag}_${k}`, message: { id: `msg_${tag}_${k}`, role: 'assistant', model: 'claude-sonnet-4-5', content: [], usage: { input_tokens: 10, output_tokens: 20 } } }) + '\n'); };
    P.readdir = (p, ...a) => { const s = stops.get(String(p)); return s ? s() : REAL.readdir.call(P, p, ...a); };
    return { uh, q, say, dirOf, fileOf, stops,
      ask: async (more = {}, now = true) => { if (now) uh._lastScanAt = 0; return (await raw({ ...q, ...more })).body; },   // now: the walks' own pause of 15 s is over
      own: (b) => ({ again: String(b.walk.id) }) };
  };
  const nap = (ms) => new Promise((r) => setTimeout(r, ms)), n = (b) => (b.totals ? b.totals.requests : null), alive = setInterval(() => { }, 1000);
  const quiet = console.warn, saidLeft = []; console.warn = (...a) => { const t = a.join(' '); if (/left part of the conversations' folders unread/.test(t)) saidLeft.push(t); else quiet.apply(console, a); };
  try {
    // a call out, then refused — and the ask after it
    const refused = async (Cls, tag) => {
      const w = world(Cls, tag); w.say(); const first = await w.ask(); w.say();
      let fail; const p = new Promise((_r, j) => { fail = j; }); p.catch(() => { }); w.stops.set(w.uh.projectsDir, () => p);
      w.uh.figuresWalkMs = 120; const short = await w.ask(); w.uh.figuresWalkMs = 15e3; fail(EIO()); await w.uh.scanSettled(); w.stops.set(w.uh.projectsDir, () => Promise.reject(EIO()));
      const mine = await w.ask(w.own(short), false), again = await w.ask(mine.walk ? w.own(mine) : {}); w.stops.clear();
      const back = await w.ask(again.walk ? w.own(again) : {}); return { first, short, mine, again, back, root: w.uh.projectsDir };
    };
    const g = await refused(UsageHistory, 'refused'), r = await refused(RED_GOOD, 'refused-red'), d = drawn(NOTE, g.mine);
    ok(!g.first.walk && n(g.first) === 1 && !!g.short.walk && !!g.short.walk.stands && [g.mine, g.again].every((b) => !!b.walk && !b.walk.stands && !!b.walk.failed && n(b) === 1) && g.again.walk.failed.since === g.mine.walk.failed.since, '⑦ the list of the conversations\' folders comes back refused: the figures still lack the newest usage, since the same moment at each refusal', { short: g.short.walk, mine: g.mine.walk, again: g.again.walk });
    ok(d.soFar && d.lines.length === 2 && /^The newest usage is missing: reading it has failed since \d{4}-/.test(d.lines[0]) && d.lines[1] === `Could not be read: ${g.root}` && !g.back.walk && n(g.back) === 2, `⑦ the page: «so far», «${d.lines[0]}», and which folder; the disk reads again: whole (${n(g.mine)} → ${n(g.back)} requests)`, { d, back: g.back.walk });
    ok(!!r.short.walk && !r.mine.walk && n(r.mine) === 1, '⑦ RED, every walk that returns «ended well»: the short figures are told as whole while the disk is dead', { short: r.short.walk, mine: r.mine.walk || null, n: n(r.mine) });
    ok(saidLeft.length === 1 && saidLeft[0].includes('(EIO)') && !saidLeft[0].includes(g.root), '⑦ the journal says it once, by its code, never the folder', saidLeft);

    // a folder the mount door shuts beside one that reads
    const DOOR = require(path.join(REPO, 'src/mount-door.js'));
    const shut = async (Cls, tag) => { const w = world(Cls, tag); w.say('-w-p0'); w.say('-w-p1'); DOOR.register({ pathBlocked: (p) => (p.startsWith(w.dirOf('-w-p1')) ? w.dirOf('-w-p1') : false) }); let mine; try { mine = await w.ask(); } finally { DOOR.register(null); } return { mine, back: await w.ask(mine.walk ? w.own(mine) : {}) }; };
    const s = await shut(UsageHistory, 'shut'), sr = await shut(RED_GOOD, 'shut-red');
    ok(!!s.mine.walk && !!s.mine.walk.failed && n(s.mine) === 1 && !s.back.walk && n(s.back) === 2, '⑦ a folder on a storage the mount door shut: the other folder\'s usage is in, the figures are «so far»; open again, whole', { mine: s.mine.walk, n: [n(s.mine), n(s.back)] });
    ok(!sr.mine.walk && n(sr.mine) === 1, '⑦ RED: the figures without that folder are told as whole', sr.mine.walk || null);

    // a hub over an edited walker
    const overWalker = (from, to, tag) => { globalThis.__walkerRed = edited('src/usage-walker.js', [[from, to]], tag); return edited(HISTORY, [["const { runUsageWalk } = require('./usage-walker.js');", 'const { runUsageWalk } = globalThis.__walkerRed;']], tag).UsageHistory; };
    // B-41bc (主开发 r16491): a root this account may no longer list, read well before: its newest usage is missing (one it never could: nothing is said, below)
    const barred = async (Cls, tag) => { const w = world(Cls, tag), no = () => Promise.reject(Object.assign(new Error('made up'), { code: 'EACCES' })); w.say(); const good = await w.ask(); w.say(); w.stops.set(w.uh.projectsDir, no); const shut = await w.ask(); w.stops.clear(); const back = await w.ask(shut.walk ? w.own(shut) : {});
      return { root: w.uh.projectsDir, good, shut, back }; };
    const ba = await barred(UsageHistory, 'barred'), bar = await barred(overWalker(' lost(e, PROJECTS); }', ' }', 'a refusal of rights says nothing'), 'barred-red');
    ok(!ba.good.walk && !!ba.shut.walk && ba.shut.walk.failed.place === ba.root && !('more' in ba.shut.walk.failed) && n(ba.shut) === 1 && !ba.back.walk && n(ba.back) === 2, '⑦ the conversations\' folder refused for its rights after it was read well: said, with its name; given back, whole', { shut: ba.shut.walk, n: [n(ba.shut), n(ba.back)] });
    ok(!bar.shut.walk && n(bar.shut) === 1, '⑦ RED: the short figures are told as whole', bar.shut.walk || null);
    const w9 = world(UsageHistory, 'never-listed'); w9.stops.set(w9.uh.projectsDir, () => Promise.reject(Object.assign(new Error('made up'), { code: 'EACCES' }))); const never9 = await w9.ask(); ok(!never9.walk && n(never9) === 0, '⑦ …one no walk ever read: whole, nothing is said', never9.walk || null);

    // what a healthy machine meets
    const w0 = world(UsageHistory, 'ordinary'), none = await w0.ask(); w0.say('-w-p0'); w0.say('-w-p1'); w0.stops.set(w0.dirOf('-w-p1'), () => Promise.reject(Object.assign(new Error('made up'), { code: 'EACCES' })));
    const mayNot = await w0.ask(); w0.stops.clear();
    ok(!none.walk && n(none) === 0 && !mayNot.walk && n(mayNot) === 1, '⑦ no conversations\' folder at all, no Codex, and a folder this account may not read: whole, nothing is said', { none: none.walk || null, mayNot: mayNot.walk || null });

    // what Node has no name for is the system's own code all the same: a dead NFS says ESTALE, and it comes in these words
    const STALE = util.getSystemErrorName(-116), stale = async (Cls, tag) => { const w = world(Cls, tag); w.say(); w.stops.set(w.uh.projectsDir, () => Promise.reject(Object.assign(new Error('made up'), { code: STALE, errno: -116 }))); return w.ask(); };
    const st = await stale(UsageHistory, 'stale'), str = await stale(overWalker("/^(?:E(?!RR_)[A-Z]|UNKNOWN$|Unknown system error )/", '/^E(?!RR_)[A-Z]/', 'named codes alone'), 'stale-red');
    ok(!!st.walk && !!st.walk.failed && n(st) === 0, `⑦ a storage that is gone (ESTALE, told here as «${STALE}») is one that did not answer`, st.walk || null); ok(!str.walk || /^E/.test(STALE), '⑦ RED, the codes with a name alone: told as whole', str.walk || null);

    // B-41bc (主开发 r16491): one file whose read is refused costs its own rows alone. The walk goes on beside it and says it left something; read again, its rows come, none twice
    const badFile = async (Cls, tag) => {
      const w = world(Cls, tag), shut = () => { P.open = async (p, ...a) => { const fh = await REAL.open.call(P, p, ...a); if (String(p) === w.fileOf('-w-p0')) fh.read = async () => { throw EIO(); }; return fh; }; }, seen = [];
      const at = async (more = {}) => { const b = await w.ask(more); seen.push([n(b), !!(b.walk && b.walk.failed)].join()); return b; };
      w.say('-w-p0'); w.say('-w-p1'); shut(); const one = await at(); P.open = REAL.open; await at(w.own(one));
      w.say('-w-p0'); w.say('-w-p1'); shut(); const two = await at(); P.open = REAL.open; await at(w.own(two)); return seen.join(' ');
    };
    const bf = await badFile(UsageHistory, 'badfile'), bfr = await badFile(overWalker("const code = meter.goesOn ? systemOf(e) : null;", 'const code = null;', 'one file ends the walk'), 'badfile-red');
    ok(bf === '1,true 2,false 3,true 4,false', '⑦ one file whose storage refuses its read, twice: the other conversation\'s usage is in, the figures are «so far»; read again, whole, no row twice', bf);
    ok(bfr === '0,true 2,false 2,true 4,false', '⑦ RED, the walk ended by it (the release): nobody\'s usage is recorded for as long as that file cannot be read', bfr);

    // …and the page names what could not be read, each place once: the first, and how many more
    { const w = world(UsageHistory, 'two-bad'), bad = new Set([w.fileOf('-w-p0'), w.fileOf('-w-p1')]); for (const d of ['-w-p0', '-w-p1', '-w-p2']) w.say(d);
      P.open = async (p, ...a) => { if (bad.has(String(p))) throw EIO(); return REAL.open.call(P, p, ...a); }; const b = await w.ask(); P.open = REAL.open; const f = b.walk && b.walk.failed, line = drawn(NOTE, b).lines[1], back = await w.ask(b.walk ? w.own(b) : {});
      ok(!!f && f.place === w.fileOf('-w-p0') && f.more === 1 && n(b) === 1 && line === `Could not be read: ${w.fileOf('-w-p0')}, and 1 more` && !back.walk && n(back) === 3, '⑦ two files refused: the page names the first and says one more', { f, line });
      // the export: made for as long as that lasts, and every row says so; while the rest is being read it waits
      const csv = CW.usageCsvLines(b), wholeCsv = CW.usageCsvLines(back), S = (d) => NOTE.exportOf(d);
      ok(csv.length > 1 && csv[0].endsWith(',partial') && csv.slice(1).every((l) => l.endsWith(',without the newest usage')) && !wholeCsv[0].includes('partial') && wholeCsv.every((l) => !l.includes('without the newest')), '⑦ the file made of short figures says so on every row; one of whole figures is as it was', [csv[0], csv[1], wholeCsv[0]]);
      // 主开发 r16562 (i): …byte for byte what the release wrote (its two lines of code, over this answer's rows; its last column is called atApiPrices since 2027.1.2)
      const cell = (x) => (/[",\n]/.test(String(x == null ? '' : x)) ? '"' + String(x).replace(/"/g, '""') + '"' : String(x == null ? '' : x));
      const was = ['dimension,key,name,type,requests,sessions,input,cacheWrite,cacheRead,output,totalTokens,atApiPrices', ...Object.entries(back.groups).flatMap(([dim, rows]) => rows.map((r) => [dim, cell(r.key), cell(r.name || ''), r.type || '', r.requests, r.sessions, r.input, r.cacheWrite, r.cacheRead, r.output, r.totalTokens, r.cost.toFixed(4)].join(',')))].join('\n');
      ok(was.split('\n').length > 5 && wholeCsv.join('\n') === was && csv.join('\n') !== was, '⑦ …the whole file, byte for byte the release\'s', { was: was.slice(0, 300), now: wholeCsv.join('\n').slice(0, 300) });
      // 主开发 r16562 (f): WHICH FILE IT IS IS THE OWNER'S TO READ — the hub's own sign-in before the route: an agent's shell (its bearer, no cookie) is refused and no path comes back
      const { Auth, TOKEN_COOKIE } = require(path.join(REPO, 'src/auth.js')), dirA = path.join(tmp, 'signin'); fs.mkdirSync(dirA, { recursive: true }); const auth = new Auth(dirA, {}); auth.setPassword('made-up-partial'); const gateOfHub = auth.middleware();
      const through = (headers) => new Promise((resolve) => { let code = 200; const res = { set() { }, setHeader() { }, getHeader() { }, status(c) { code = c; return this; }, json(x) { resolve({ code, text: JSON.stringify(x) }); }, redirect(to) { resolve({ code: 302, text: to }); } };
        gateOfHub({ method: 'GET', path: '/api/usage-stats', url: '/api/usage-stats', originalUrl: '/api/usage-stats', headers: { host: 'hub.example', ...headers }, socket: {} }, res, () => resolve({ code: 200, text: JSON.stringify(b) })); });
      const [agent, job, person] = [await through({ authorization: 'Bearer vsst_made_up' }), await through({ authorization: 'Bearer jbt_made_up' }), await through({ cookie: `${TOKEN_COOKIE}=${auth.issueToken('suite')}` })];
      ok([agent, job].every((x) => x.code === 401 && !x.text.includes(f.place) && !x.text.includes('.jsonl')) && person.code === 200 && person.text.includes(f.place), '⑦ …the usage reply asked with an agent\'s or a job\'s bearer, sign-in on: refused, no path in it; the person\'s own page is told it', { agent, job, person: person.code });
      const since = NOW, table = [S(back), S(b), S({ walk: { stands: { since } } }), S({ walk: { stands: null, since } }), S({ early: { olderBefore: NOW } }), S({ early: { olderBefore: NOW }, walk: { failed: { since } } }), S({ early: { rowsUnread: 2, slotsUnread: 1 }, walk: { stands: { since } } }), S({ early: { walk: true }, walk: { failed: { since } } })].join();
      ok(table === 'whole,partial,partial,wait,wait,wait,wait,partial', '⑦ exported when whole; marked while a disk refuses or does not answer; never while the rest is being read', table);
      // 主开发 r16562 (e): …and where the older days are missing too, the page says the way out: a shorter range. Nothing of it where the rest comes by itself
      const saysE = (x) => drawn(NOTE, x).lines.filter((l) => /can be exported now$/.test(l)).join(), older = { olderBefore: NOW }, slots = { rowsUnread: 2, slotsUnread: 1 };
      const outs = [saysE({ early: older, walk: { failed: { since } } }), saysE({ early: slots, walk: { stands: { since } } }), saysE({ early: older }), saysE({ early: older, walk: { stands: null, since } }), saysE({ walk: { failed: { since } } }), saysE(back)];
      ok(outs[0] === `A range that starts after ${new Date(NOW).toISOString().slice(0, 16).replace('T', ' ')} UTC can be exported now` && outs[1] === 'A shorter range, of newer days alone, can be exported now' && outs.slice(2).every((x) => x === ''), '⑦ the older days missing beside it: the page says which range can be exported now, and only then', outs);
      // B-41bc unit 3: a paired machine's last walk, in one line at the head of the window
      const fillIn = (w0, v) => String(w0).replace(/\{(\w+)\}/g, (_, k) => (v && v[k] != null ? v[k] : '{' + k + '}')), hostSays = (u) => NOTE.harvestUnreadWords(u, { t: fillIn, host: 'box-1', stamp: (ms) => 'T' + ms }), head = 'box-1: part of its usage could not be read, since T5';
      const says3 = [hostSays({ since: 5, code: 'EIO' }), hostSays({ since: 5, code: 'EIO', place: '/srv/a' }), hostSays({ since: 5, code: 'EIO', place: '/srv/a', more: 2 }), hostSays({ since: 5, code: 'EIO', place: '/srv/a', more: 49, over: true })];
      ok(says3.join('\n') === [head, `${head} · Could not be read: /srv/a`, `${head} · Could not be read: /srv/a, and 2 more`, `${head} · Could not be read: /srv/a, and 49+ more`].join('\n'), '⑦ a paired machine\'s last walk: since when, the first place it could not read and how many more', says3);
      const uh = ledger('way-out', false), ask = routeOf(uh), rd = P.readdir; uh.walkStandsMs = 20; uh.earlyWalkMs = 15e3; P.readdir = (p, ...a) => (String(p) === uh.projectsDir ? Promise.reject(EIO()) : REAL.readdir.call(P, p, ...a));
      const long = (await cellsAside(uh, () => ask({ from: fromOf(90), early: '1' }))).body, way = NOTE.soonerOf(long, (ms) => ms), near = way && way.vars.time ? (await cellsAside(uh, () => ask({ from: String(way.vars.time) }))).body : null; P.readdir = rd;
      ok(NOTE.exportOf(long) === 'wait' && !!near && NOTE.exportOf(near) === 'partial' && !near.early && n(near) > 100, '⑦ …and that range, asked of the hub while its disk refuses, is exported', { long: NOTE.exportOf(long), way, near: near && [NOTE.exportOf(near), near.early || null, n(near)] }); }

    // Codex's folder: one folder in it that does not list is passed by, the others are read
    const codex = async (Cls, tag, code, off = ['01']) => {
      const w = world(Cls, tag), cx = path.join(tmp, `${tag}-cx`, 'sessions'), day = (d) => path.join(cx, '2026', '12', d); w.uh.codexSessionsDir = cx;
      ['01', '02'].forEach((d, i) => { const at = new Date(NOW - 60e3).toISOString(); fs.mkdirSync(day(d), { recursive: true });
        fs.writeFileSync(path.join(day(d), `rollout-2026-12-${d}T00-00-00-0b0e5f1e-0000-4000-8000-0000000000c${i}.jsonl`), [{ timestamp: at, type: 'turn_context', payload: { cwd: '/w/p0', model: 'gpt-5' } }, { timestamp: at, type: 'event_msg', payload: { type: 'token_count', info: { last_token_usage: { input_tokens: 10, cached_input_tokens: 0, output_tokens: 5 }, total_token_usage: { total_tokens: 15 + i } } } }].map((x) => JSON.stringify(x)).join('\n') + '\n'); });
      for (const d of off) w.stops.set(day(d), () => Promise.reject(Object.assign(new Error('made up'), { code }))); const one = await w.ask(); w.stops.clear(); return { one, back: await w.ask(one.walk ? w.own(one) : {}), first: day('01') };
    };
    const [cm, cs, cr] = [await codex(UsageHistory, 'codex-may-not', 'EACCES'), await codex(UsageHistory, 'codex-shut', 'EIO'), await codex(overWalker('if (!i) throw err;', 'throw err;', 'the whole list lost'), 'codex-red', 'EACCES')];
    ok(!cm.one.walk && n(cm.one) === 1 && n(cm.back) === 2, '⑦ a folder of Codex\'s this account may not read: the other days are in, and nothing is said', { n: [n(cm.one), n(cm.back)], walk: cm.one.walk || null });
    ok(!!cs.one.walk && !!cs.one.walk.failed && n(cs.one) === 1 && !cs.back.walk && n(cs.back) === 2, '⑦ …and one whose storage refuses: the other days are in, the figures are «so far»; it reads again, whole', { n: [n(cs.one), n(cs.back)], walk: cs.one.walk || null });
    ok(!cr.one.walk && n(cr.one) === 0, '⑦ RED, the first refusal ends the list: no Codex usage at all, told as whole', { n: n(cr.one), walk: cr.one.walk || null });
    const two = await codex(UsageHistory, 'codex-two', 'EIO', ['01', '02']), tw = (two.one.walk || {}).failed || {}, twr = ((await codex(overWalker('(out.missed = out.missed || []).push({ err, place: path.join(root, rel) });', 'out.missed = out.missed || [{ err, place: path.join(root, rel) }];', 'one hole of a list'), 'codex-two-red', 'EIO', ['01', '02'])).one.walk || {}).failed || {};
    ok(tw.place === two.first && tw.more === 1 && !two.back.walk && n(two.back) === 2, '⑦ …two of them refused: both are among what could not be read', tw); ok(twr.place && !('more' in twr), '⑦ RED: the second is not told', twr);

    // an agent's rows are booked under its conversation's folder, which is read in the conversation's own file: that one refused is something left unread, and the agent waits with it (B-41bc)
    const parent = async (Cls, tag, at = 'open') => {
      const w = world(Cls, tag); w.say(); await w.ask(); const own = w.fileOf('-w-p0'), dir = path.join(own.replace(/\.jsonl$/, ''), 'subagents'); fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'agent-a.jsonl'), JSON.stringify({ type: 'assistant', isSidechain: true, timestamp: new Date(NOW - 60e3).toISOString(), sessionId: '0b0e5f1e-0000-4000-8000-0000000000bb', cwd: '/w/p0/.worktrees/a', requestId: `req_${tag}_agent`, message: { id: `msg_${tag}_agent`, role: 'assistant', model: 'claude-sonnet-4-5', content: [], usage: { input_tokens: 10, output_tokens: 20 } } }) + '\n');
      P.open = async (p, ...a) => { if (String(p) !== own) return REAL.open.call(P, p, ...a); if (at === 'open') throw EIO(); const fh = await REAL.open.call(P, p, ...a); fh.read = async () => { throw Object.assign(new Error('made up'), { code: 'EACCES' }); }; return fh; };
      const r = await w.ask(); P.open = REAL.open; return [r, await w.ask(r.walk ? w.own(r) : {}), own];
    };
    const [pa, paNext] = await parent(UsageHistory, 'parent'), [par] = await parent(overWalker("} catch (e) { missed(e, fp); out.dark = (fd == null ? unansweredOf : systemOf)(e); } finally { if (fd != null)", '} catch { } finally { if (fd != null)', 'a refusal nobody hears'), 'parent-red');
    ok(!!pa.walk && !!pa.walk.failed && n(pa) === 1 && !paNext.walk && n(paNext) === 2, '⑦ the conversation\'s own file refused while an agent of it is read: said as something left unread, the agent\'s usage with it; read again, whole', { n: [n(pa), n(paNext)], walk: pa.walk || null }); ok(!par.walk && n(par) === 2, '⑦ RED: nobody hears of it', par.walk || null);
    const [pr, prNext, prOwn] = await parent(UsageHistory, 'parent-read', 'read'), prr = (((await parent(overWalker('unread(dark.code, dark.place)', 'unread(dark.code)', 'no name for it'), 'parent-read-red', 'read'))[0].walk || {}).failed) || null;
    ok(!!pr.walk && pr.walk.failed.place === prOwn && !('more' in pr.walk.failed) && n(pr) === 1 && !prNext.walk && n(prNext) === 2, '⑦ …opened, its read refused for its rights: the page names that file, never the agent\'s', { walk: pr.walk || null, n: [n(pr), n(prNext)] }); ok(!!prr && !prr.place, '⑦ RED: said, with no name', prr);

    // a walk that was dropped because the DATA folder's disk refused a read of its own: the page is told that the reading fails
    const dropped = async (Cls, tag, how) => {
      const w = world(Cls, tag), walk = async () => { w.uh._lastScanAt = 0; w.uh.scan(); return w.uh.scanSettled(); }; w.say(); await w.ask(); w.say();
      if (how === 'tail') { w.uh._evCache = null; P.open = async (p, ...a) => { const fh = await REAL.open.call(P, p, ...a); if (/events-\d{4}-\d{2}\.ndjson$/.test(String(p))) fh.read = async (b) => ({ bytesRead: 0, buffer: b }); return fh; }; }
      else P.readFile = (p, ...a) => (String(p).endsWith('commit-unlanded.json') ? Promise.reject(EIO()) : REAL.readFile.call(P, p, ...a));
      const r = await walk(), told = w.uh.walkTold(false).walk || null; Object.assign(P, { open: REAL.open, readFile: REAL.readFile }); await walk(); return { dropped: r.dropped || null, told, back: w.uh.walkTold(false).walk || null };
    };
    const RED_DROP = edited(HISTORY, [["        this._walkEndedBad();   // (B-54e3) a page is told that the reading fails, and since when\n", ''], ["        this._walkEndedBad();\n        return { added: 0, filesTouched, dropped: 'unlanded-unread' };", "        return { added: 0, filesTouched, dropped: 'unlanded-unread' };"]], 'a dropped walk says nothing').UsageHistory;
    for (const [how, why] of [['tail', 'tail-unread'], ['mark', 'unlanded-unread']]) {
      const g2 = await dropped(UsageHistory, `dropped-${how}`, how), r2 = await dropped(RED_DROP, `dropped-${how}-red`, how);
      ok(g2.dropped === why && !!g2.told && !!g2.told.failed && !g2.back, `⑦ a walk dropped for the data folder's sake (${why}): the reading fails, since when; the next one ends well`, g2); ok(r2.dropped === why && !!r2.told && !r2.told.failed, '⑦ RED: «still being read», for as long as it lasts', r2.told);
    }

    // the walk that ended well is four minutes old, and somebody set the clock back by as much: its age is not read off the clock of the wall
    const aged = async (Cls, tag) => { const w = world(Cls, tag); w.say(); await w.ask(); w.uh._walkGoodT -= 4 * 60e3; return w.uh.walkTold(false).walk || null; };
    const ag = await aged(UsageHistory, 'aged'), agr = await aged(edited(HISTORY, [['Math.max(performance.now() - this._walkGoodT, Date.now() - this._walkGood)', 'Date.now() - this._walkGood']], 'the age by the wall clock').UsageHistory, 'aged-red');
    ok(!!ag, '⑧ a walk of four minutes ago brings no figures of now, whatever the clock on the wall says', ag); ok(!agr, '⑧ RED, the age by that clock alone: told as whole', agr);
    // …and a machine that slept: the clock that never steps stood still meanwhile, the one on the wall did not (主开发 r16491)
    const slept = async (Cls, tag) => { const w = world(Cls, tag); w.say(); await w.ask(); w.uh._walkGood -= 4 * 60e3; return w.uh.walkTold(false).walk || null; };
    const sl = await slept(UsageHistory, 'slept'), slr = await slept(edited(HISTORY, [['Math.max(performance.now() - this._walkGoodT, Date.now() - this._walkGood)', 'performance.now() - this._walkGoodT']], 'the age by the steady clock').UsageHistory, 'slept-red');
    ok(!!sl, '⑧ a walk from before the machine slept brings no figures of now', sl); ok(!slr, '⑧ RED, the age by the clock that slept too: told as whole', slr);

    // the clock on the wall set back an hour, the last walk four minutes ago: the pause between two walks is over, one begins and the figures are whole (主开发 r16491)
    const setBack = async (Cls, tag) => {
      const w = world(Cls, tag); w.say(); await w.ask(); w.say(); w.uh._walkGoodT -= 4 * 60e3; const no = w.uh._walkNo, wall = Date.now; Date.now = () => wall() - 36e5;
      try { const b = await w.ask({}, false); return { walk: b.walk || null, begun: w.uh._walkNo - no, n: n(b) }; } finally { Date.now = wall; }
    };
    const sb = await setBack(UsageHistory, 'set-back'), sbr = await setBack(edited(HISTORY, [['pause >= 0 && pause < soonest', 'pause < soonest']], 'the pause lasts as long as the step').UsageHistory, 'set-back-red');
    ok(sb.begun === 1 && !sb.walk && sb.n === 2, '⑧ the clock on the wall set back an hour: the window\'s ask begins a walk, and the figures are whole', sb);
    ok(sbr.begun === 0 && !!sbr.walk && sbr.n === 1, '⑧ RED: no walk for that hour, and «still being read» with nothing reading', sbr);
    // …and an answer «as of» an older walk, the next one out, names a moment that has been: the page says no line of one still to come
    const asOfBack = async (Cls, tag) => {
      const w = world(Cls, tag); w.say(); await w.ask(); w.uh._walkGoodT -= 4 * 60e3; w.uh._walkGood -= 4 * 60e3; let go; const p = new Promise((res) => { go = res; }); w.stops.set(w.uh.projectsDir, () => p.then(() => []));
      w.uh.walkStandsMs = 60e3; w.uh.figuresWalkMs = 120; const id = w.uh._walkName(w.uh._walkGoodNo), wall = Date.now; w.uh._lastScanAt = 0; w.uh.scan(); Date.now = () => wall() - 36e5;
      try { const b = w.uh.walkTold(false, w.uh.walkNoOf(id)); return { asOf: b.asOf, ago: Math.round((Date.now() - b.asOf) / 60e3) }; } finally { Date.now = wall; go(); await w.uh.scanSettled(); w.stops.clear(); }
    };
    const ab = await asOfBack(UsageHistory, 'as-of-back'), abr = await asOfBack(edited(HISTORY, [['asOf: Math.round(Date.now() - this._walkAge())', 'asOf: this._walkGood']], 'as of the old clock').UsageHistory, 'as-of-back-red');
    ok(ab.ago === 4, '⑧ the clock on the wall set back an hour while the next walk is out: «as of» four minutes ago', ab); ok(abr.ago === -56, '⑧ RED: «as of» a moment still to come, 56 minutes on, which the page does not say', abr);

    // the accounts list unread: a walk waits for it and ENDS, so the FIRST one is said at once (after it no walk is out), and the list read again brings the rest
    const unread = async (Cls, tag) => {
      const w = world(Cls, tag), was = w.uh._resolveAccount; w.say(); await w.ask(); w.say(); w.uh._resolveAccount = function (id) { return id == null ? { held: true } : was ? was.call(this, id) : null; };
      let mine, out; try { mine = await w.ask(); out = w.uh._scanning; } finally { w.uh._resolveAccount = was; }
      const back = await w.ask(mine.walk ? w.own(mine) : {}); return { walk: mine.walk || null, n: n(mine), out, back: back.walk || null, whole: n(back) };
    };
    const ul = await unread(UsageHistory, 'accounts-unread'), ulr = await unread(edited(HISTORY, [['this._walkEndedBad(); return { added: 0, filesTouched: 0, held: true };', 'return { added: 0, filesTouched: 0, held: true };']], 'a walk that waits is no bad one').UsageHistory, 'accounts-unread-red');
    ok(!!ul.walk && !!ul.walk.failed && ul.out === false && ul.n === 1 && !ul.back && ul.whole === 2, '⑧ the accounts list unread: after the first walk that waits the reading is said to fail, as no walk is out; read again, whole', ul);
    ok(!!ulr.walk && !ulr.walk.failed, '⑧ RED: «still being read», with nothing reading', ulr.walk);

    // ONE walk that ended badly, the next one out: that one is being read; after two in a row the reading fails (主开发 r16491)
    const once = async (Cls, tag) => {
      const w = world(Cls, tag), out = () => { let fail; const p = new Promise((_r, j) => { fail = () => j(EIO()); }); p.catch(() => { }); w.stops.set(w.uh.projectsDir, () => p); return fail; };
      w.uh.walkStandsMs = 60e3; w.say(); await w.ask(); w.stops.set(w.uh.projectsDir, () => Promise.reject(EIO())); const first = await w.ask(); w.uh.figuresWalkMs = 120;
      let fail = out(); const next = await w.ask(); fail(); await w.uh.scanSettled(); fail = out(); const third = await w.ask(); fail(); await w.uh.scanSettled(); w.stops.clear();
      return { first: first.walk, next: next.walk, third: third.walk, says: drawn(NOTE, next).lines.join() };
    };
    const on = await once(UsageHistory, 'once'), onr = await once(edited(HISTORY, [['this._walkBadAt && !(this._scanning && this._walkBads < 2) ?', 'this._walkBadAt ?']], 'one is enough').UsageHistory, 'once-red');
    ok(!!on.first.failed && !!on.next && !on.next.failed && /still being read/.test(on.says) && !!on.third.failed && on.third.failed.since === on.first.failed.since, '⑧ one walk ended badly: said as that; the next one out: «still being read»; that one refused too: failing, since the first', on);
    ok(!!onr.next.failed, '⑧ RED: «reading it has failed» beside a walk that reads', onr);

    // ⑧ «as of» is for a walk still OUT
    const old = async (Cls, tag, edit) => {
      const w = world(Cls, tag); if (edit) w.uh.walkTold = Function(`return { ${anchored(Cls.prototype.walkTold.toString(), edit[0], edit[1], tag)} }`)().walkTold;
      w.say(); await w.ask(); w.uh._walkGoodT -= 4 * 60e3; w.uh._walkGood -= 4 * 60e3; w.say(); const id = w.uh._walkName(w.uh._walkGoodNo); w.stops.set(w.uh.projectsDir, () => Promise.reject(EIO()));
      await w.ask(); return w.ask({ again: id }, false);
    };
    const o = await old(UsageHistory, 'after-failed'), or = await old(UsageHistory, 'after-failed-red', ['this._scanning && !st.stands', '!(st && st.stands)']);
    ok(!!o.walk && !!o.walk.failed && !('asOf' in o), '⑧ the walk the window lacked is minutes old and the one after it FAILED: the figures lack the newest usage', o.walk);
    ok(!or.walk && 'asOf' in or, '⑧ RED: told whole «as of» the older walk, and the window rests', { walk: or.walk || null, asOf: or.asOf });

    // the clock set back an hour between two walks
    const w2 = world(UsageHistory, 'clock'); w2.say(); w2.stops.set(w2.uh.projectsDir, () => Promise.reject(EIO())); const before = await w2.ask(); w2.stops.clear();
    const real = Date.now; Date.now = () => real() - 36e5; let later; try { w2.uh._lastScanAt = 0; later = await w2.ask(w2.own(before)); } finally { Date.now = real; }
    ok(!!before.walk && !later.walk && n(later) === 1 && w2.uh._walkGood < before.walk.since, '⑧ the clock set back an hour: the walk that brought the usage began «before» the one that was lacked, and the figures are whole (a walk\'s count, never its time)', { before: before.walk, good: w2.uh._walkGood });
    const lost = await w2.ask({ again: 'fromalife-7' }); ok(!lost.walk && w2.uh.walkNoOf('fromalife-7') === 1 && w2.uh.walkNoOf('1766500000000') === 0, '⑧ a name from before the hub\'s restart: every walk of this life brings it; a time (a page of the release) names none', lost.walk || null);

    // an ask that names a walk that ended begins none; a split of drawn totals neither begins one nor waits for one
    const R_AGAIN = edited(ROUTES, [['if (!has && !onlyPivots) usageHistory.scan();', 'if (!onlyPivots) usageHistory.scan();']], 'every own ask begins a walk'), R_SPLIT = edited(ROUTES, [['if (has || onlyPivots) {', 'if (has) {']], 'a split waits for the walk');
    const quietAsk = async (routes, tag) => { const w = world(UsageHistory, tag, routes); w.say(); await w.ask(); const no = w.uh._walkNo; await w.ask({ again: w.uh._walkName(no) }); return w.uh._walkNo - no; };
    ok(await quietAsk(null, 'named') === 0, '⑧ the window\'s own ask names a walk that has ended well: no new one is begun for it'); ok(await quietAsk(R_AGAIN, 'named-red') === 1, '⑧ RED: one is begun for each');
    const split = async (routes, tag) => {
      const w = world(UsageHistory, tag, routes); w.say(); await w.ask(); let go; const p = new Promise((res) => { go = res; }); w.stops.set(w.uh.projectsDir, () => p.then(() => REAL.readdir.call(P, w.uh.projectsDir)));
      w.uh.figuresWalkMs = 120; const short = await w.ask(); let waited = 0; const settled = w.uh.figuresSettled; w.uh.figuresSettled = function () { waited++; return settled.call(this); };
      const no = w.uh._walkNo, got = await w.ask({ pivot: 'day:account', only: 'pivots' }), out = w.uh._scanning; w.stops.clear(); go(); await w.uh.scanSettled(); return { short: !!short.walk, waited, begun: w.uh._walkNo - no, out, cells: (got.pivots['day:account'] || []).length, keys: Object.keys(got).join() };
    };
    const sp = await split(null, 'split'), spr = await split(R_SPLIT, 'split-red');
    ok(sp.short && sp.out && sp.waited === 0 && sp.begun === 0 && sp.cells === 1 && sp.keys === 'pivots,zone', '⑧ a split that comes on screen beside a standing walk is answered at once, of what the ledger holds', sp); ok(spr.waited === 1, '⑧ RED: it waits for the walk', spr);

    // …and with none out, and the last one minutes ago, it begins none: the totals it belongs to are drawn
    const alone = async (routes, tag) => { const w = world(UsageHistory, tag, routes); w.say(); await w.ask(); const no = w.uh._walkNo; await w.ask({ pivot: 'day:account', only: 'pivots' }); return w.uh._walkNo - no; };
    ok(await alone(null, 'split-alone') === 0, '⑧ a split of figures that are drawn begins no walk of its own'); ok(await alone(edited(ROUTES, [['if (!has && !onlyPivots) usageHistory.scan();', 'if (!has) usageHistory.scan();']], 'a split begins one'), 'split-alone-red') === 1, '⑧ RED: it begins one');

    // the data folder's own disk behind the mount door
    const w3 = world(UsageHistory, 'data-door'); w3.say(); await w3.ask(); w3.uh._paused = (roots) => roots.includes(w3.uh.dir); const dataShut = await w3.ask(); w3.uh._paused = () => false;
    ok(!!dataShut.walk && dataShut.walk.stands.place === 'data' && !dataShut.walk.failed && /data folder has not answered since/.test(drawn(NOTE, dataShut).lines.join()), '⑧ the mount door shuts the data folder\'s disk: that disk is named, not the conversations\'', dataShut.walk);
  } finally { Object.assign(P, REAL); console.warn = quiet; clearInterval(alive); }
}
{
  // the pace of the window's own asks, a page nobody sees
  const lab = () => { const T0 = []; let asked = 0, hid = false; const own = NOTE.ownAsks({ ask: () => { asked++; }, first: 15e3, most: 12e4, hidden: () => hid, later: (f, ms) => { T0.push({ f, ms }); return T0.length; }, drop: (id) => { if (T0[id - 1]) T0[id - 1].off = true; } });
    return { own, waits: () => T0.map((t) => t.ms / 1e3).join(), fire: () => { const t = T0[T0.length - 1]; if (!t.off) { t.off = true; t.f(); } }, hide: (v) => { hid = v; }, asked: () => asked }; };
  const a = lab(); for (let i = 0; i < 5; i++) { a.own.next(); a.fire(); } const pace = a.waits(); a.own.rest(); a.own.next();
  ok(pace === '15,30,60,120,120' && a.asked() === 5 && a.waits() === '15,30,60,120,120,15', `⑧ the window's own asks: ${pace} s, begun anew after a rest`, a.waits());
  const b = lab(); b.own.next(); b.fire(); b.own.next(); b.hide(true); b.fire(); const dark = b.asked(); b.own.shown(); const still = b.asked(); b.hide(false); b.own.shown(); b.own.shown(); const lit = b.asked(); b.own.next();
  ok(dark === 1 && still === 1 && lit === 2 && b.waits() === '15,30,15', '⑧ a page nobody sees asks nothing; shown, what was due is asked once, at the first pace again', { dark, still, lit, waits: b.waits() });
  const c = lab(); c.own.next(); c.hide(true); c.fire(); c.own.rest(); c.hide(false); c.own.shown(); ok(c.asked() === 0, '⑧ figures that came whole meanwhile, a load, a window closed: nothing is due any more', c.asked());
}
{
  // the popup's own wiring (src/lib/chat-view.js, its real text): asked again by itself, ONE row whose words are replaced, a disk that does not answer named
  const src = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8');
  const cut = (from, to) => { const i = src.indexOf(from), j = src.indexOf(to, i); if (i < 0 || j < 0 || src.indexOf(from, i + 1) >= 0) throw new Error(`the popup's text moved: ${from.slice(0, 60)}`); return src.slice(i, j); };
  const row = cut('    const addBillingRow = (val) =>', '    // Session-level billing identity'), ask = cut('    if (meta.requestId || meta.msgId) {\n      // live stdout records', '    } else {\n      // record carries NEITHER id');
  const popup = async (text, answers) => {
    const rows = [], asked = []; let last = Promise.resolve();
    const later = (f) => { last = last.then(f); };
    await Function('t', 'fetchJson', 'askUntilFound', 'addAsyncRow', 'meta', 'pop', 'isRemote', 'sessionBilling', 'billingRow', 'effortDisplay', `${text}\n    }`)((w) => w, async (u) => { asked.push(u); return answers[Math.min(asked.length, answers.length) - 1]; },
      (o) => { last = NOTE.askUntilFound({ ...o, later }); }, (label, val) => { const el = { label, textContent: val }; rows.push(el); return el; }, { requestId: 'req_x', model: 'm', effort: 'e' }, { isConnected: true }, false, () => null, () => ({ cliLogin: 'the login' }), () => '');
    for (let was = null; was !== last;) { was = last; await was; await new Promise((r) => setImmediate(r)); }
    return { asked: asked.length, rows: rows.map((x) => x.textContent) };
  };
  const DISK = { found: false, walk: { since: 1, stands: { since: 1, place: 'conversations' } } }, IN = { found: true, acct: 'a1', aname: 'made-up' };
  const p1 = await popup(row + ask, [DISK]), p2 = await popup(row + ask, [DISK, { found: false }, IN]), p3 = await popup(anchored(row, 'if (billing) billing.textContent = val; else ', '', 'a second row each time') + ask, [DISK, { found: false }, IN]);
  ok(p1.asked === NOTE.LEDGER_AGAIN_MS.length + 1 && p1.rows.length === 1 && /a disk the usage is read from does not answer/.test(p1.rows[0]), '⑧ the popup of a message, its own text: asked again by itself, and a disk that does not answer is named', p1);
  ok(p2.asked === 3 && p2.rows.join() === 'made-up' && p3.rows.length === 3, '⑧ …one row, its words replaced once the ledger has the message (RED: a row for each answer)', { p2, p3 });
}

// ── ⑨ the hub's own new rows, which its ledger's disk does not hand back (B-9a2a) ──
{
  const alive = setInterval(() => { }, 1000);   // the waits' timers hold no process
  const owed = async (tag, routes) => {
    const uh = ledger(tag, false), ask = routeOf(uh, '/api/usage-stats', routes), q = { from: fromOf(7) }, file = path.join(uh.dir, shardOf(NOW - 60e3)); let go; const shut = new Promise((r) => { go = r; });
    uh.firstLoadInWorker = true; uh._requestRebuild = () => Promise.resolve(); uh.rowsLateMs = 60; uh.askWalkMs = 60; const before = (await ask(q)).body, look = uh._lookAside; await uh._evCache.absorbing;   // the hub's ledger; its walk has ended, and none is due for 15 s; the look that ask began is over
    uh._lookAside = async function (c) { await shut; return look.call(this, c); };
    await uh._lanes.run(file, () => uh._lanes.append(file, { name: 'usage-shards.write', text: JSON.stringify(row(NOW - 60e3)) + '\n' })); uh._owe([file]); uh._absorbStepped();
    const one = (await ask(q)).body, two = (await ask(q)).body; go(); await uh.whenWarm(); const after = (await ask(q)).body;
    return { before, one, two, after };
  };
  const r = await owed('owed'), d = drawn(NOTE, r.one), red = await owed('owed-red', edited(ROUTES, [['note: onlyPivots ? null : told', 'note: null']], 'the route hands the fold no note')), dr = drawn(NOTE, red.one);
  ok(!r.before.walk && same(r.one, r.before) && r.one.walk && r.one.walk.stands && r.one.walk.stands.place === 'data' && d.soFar && d.lines.length === 1 && /^The newest usage is missing: the disk of VibeSpace's data folder has not answered since \d{4}-/.test(d.lines[0]), `⑨ the route answers without them, and the page says «${d.lines[0]}», drawn «so far»`, { walk: r.one.walk, drawn: d, before: sumOf(r.before), one: sumOf(r.one), was: r.before.walk || null });
  ok(JSON.stringify(r.one.walk) === JSON.stringify(r.two.walk) && !r.after.walk && r.after.totals.requests === r.before.totals.requests + 1, '⑨ asked again meanwhile, the same words to the letter; the disk answers: they are in, and nothing is said', { one: r.one.walk, two: r.two.walk, after: sumOf(r.after) });
  ok(same(red.one, red.before) && !red.one.walk && !dr.soFar, '⑨ RED: a route that hands no note draws the short figures as whole', { walk: red.one.walk, drawn: dr, before: sumOf(red.before), one: sumOf(red.one) });
  clearInterval(alive);
}
report();
