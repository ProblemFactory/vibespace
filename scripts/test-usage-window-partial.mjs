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
// Run: node scripts/test-usage-window-partial.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import './scratch.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const { UsageHistory } = require(path.join(REPO, 'src/usage-history.js'));
const NOTE = await import(pathToFileURL(path.join(REPO, 'src/lib/usage-ledger-note.js')).href);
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
/** the REAL route on a fake app (the window's own road, as test-usage-window-pivots mounts it) → GET /api/usage-stats */
function routeOf(uh) {
  const h = {};
  require(path.join(REPO, 'src/server/account-usage-routes.js')).create({ app: new Proxy({}, { get: (_t, verb) => (p, ...fns) => { h[String(verb).toUpperCase() + ' ' + p] = fns[fns.length - 1]; } }), rootDir: REPO, engine: {}, serverSetting: () => undefined,
    getUsageHistory: () => uh, getAccounts: () => ({}), getHosts: () => ({}), getMounts: () => ({}), getTelemetry: () => ({}), getLoginExpiryWatch: () => null });
  return (q) => new Promise((resolve) => { let code = 200; h['GET /api/usage-stats']({ query: q, on() { } }, { writableEnded: false, status(c) { code = c; return this; }, json(b) { resolve({ code, body: JSON.parse(JSON.stringify(b)) }); } }); });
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
report();
