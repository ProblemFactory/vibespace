#!/usr/bin/env node
// test-account-spans-measure — A MEASUREMENT (row B-6631, lane bl-design, 主开发 r19538 (3a)): what the money of Manage agents costs the hub. A made-up ledger of three million rows, four weeks, a dozen
// accounts, two pools, a key and the computer's own sign-in, on the test machine's DISK (/var/tmp, removed at every exit and signal). The page shows today and seven days, each beside a span of the
// same length. Two ways to ask, over the hub's own cells, each first cold (the first ask behind the load) and then warm, with THE LONGEST TIME THE LOOP WAS HELD beside it:
//   1. ONE ASK for the four spans (usageHistory.spansAsync, GET /api/usage-stats/spans)
//   2. FOUR ASKS of the Usage window's own (aggregateAsync, early), one after the other: what the first version of the page did
//   3. the one ask while the hub has no cells (a boot, a rebuild): the row road, whole
// The answers' size and the time to write them out (JSON.stringify holds the loop too). Printed: MEASURE lines alone.
// Exits 1 BY DESIGN: the test kit returns a red suite's log only (the MEASURE lines are the result). ci.mjs EXCLUDED names it. Run: tb gate <worktree> --one test-account-spans-measure
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import './scratch.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { TMP_ROOTS, FIXTURE_CWD_PREFIX } = require(path.join(REPO, 'src/fixture-guard.js')), ROOT = path.join(TMP_ROOTS[1], `${FIXTURE_CWD_PREFIX}account-spans-${process.pid}`);
const clean = () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } };
process.on('exit', clean); for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { clean(); process.exit(130); });
const { UsageHistory } = require(path.join(REPO, 'src/usage-history.js'));
const Q = 9e5, DAY = 864e5, NOW = Date.now(), DAYS = 28, ROWS = 3e6, log = (s) => console.log('  ' + s), r1 = (x) => Math.round(x * 10) / 10;
let seed = 20261229; const r = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hex = (n) => { let s = ''; for (let i = 0; i < n; i++) s += '0123456789abcdef'[Math.floor(r() * 16)]; return s; };

// ── the ledger: conversations, most of them short, the working ones long; a long one's prompt grows and is compacted ──
const uh = new UsageHistory({ dataDir: path.join(ROOT, 'data'), homeDir: path.join(ROOT, 'home') });
const POOLS = [`pool-${hex(12)}`, `pool-${hex(12)}`], WHO = [...Array.from({ length: 12 }, (_, i) => ({ be: i > 9 ? 'codex' : 'claude', acct: `${i > 9 ? 'cxs' : 'sub'}-${hex(12)}`, aname: `Account ${i + 1}`, atype: i > 9 ? 'codex-subscription' : 'subscription', ...(i < 8 ? { pool: POOLS[i % 2] } : {}) })), { be: 'claude', acct: null, atype: 'global' }, { be: 'claude', acct: `api-${hex(12)}`, atype: 'api', aname: 'A key' }];
const MODELS = { claude: ['claude-opus-4-1', 'claude-sonnet-4-5', 'claude-haiku-4-5'], codex: ['gpt-5.5', 'gpt-5.4'] }, bufs = new Map(); let rows = 0, bytes = 0, talks = 0, id = 0;
const flush = (sh) => { const b = bufs.get(sh); if (b && b.length) { const text = b.join(''); bytes += text.length; fs.appendFileSync(path.join(uh.dir, sh), text); b.length = 0; } };
fs.mkdirSync(uh.dir, { recursive: true }); const t0 = Date.now();
while (rows < ROWS) {
  const who = WHO[Math.floor(WHO.length * Math.pow(r(), 1.5))], sid = `${hex(8)}-${hex(4)}-4${hex(3)}-a${hex(3)}-${hex(12)}`, cwd = `/home/u/workspace/project-${Math.floor(900 * Math.pow(r(), 2.2))}`, list = MODELS[who.be], model = list[Math.floor(r() * list.length)], n = r() < 0.78 ? 1 + Math.floor(r() * 4) : 60 + Math.floor(r() * 420); talks++;
  let ts = NOW - DAYS * DAY + Math.floor(r() * DAYS * DAY), p = 20000;
  for (let k = 0; k < n && ts < NOW && rows < ROWS; k++) {
    const i = 1000 + Math.floor(r() * 4000), cw5 = 1500 + Math.floor(r() * 1500), sh = `events-${new Date(ts).toISOString().slice(0, 7)}.ndjson`; if (!bufs.has(sh)) bufs.set(sh, []);
    bufs.get(sh).push(`${JSON.stringify({ ts, rid: `req_${(++id).toString(36)}${hex(16)}`, mid: `msg_${hex(20)}`, sid, cwd, model, ...who, mode: 'default', origin: r() < 0.9 ? 'main' : 'subagent', i, o: 200 + Math.floor(r() * 2800), cw5, cw1: 0, cr: Math.max(0, p - i - cw5) })}\n`); rows++;
    if (bufs.get(sh).length >= 20000) flush(sh); p += 1000 + Math.floor(r() * 2000); if (p > 170000) p = 20000; const x = r(); ts = Math.floor(ts + (x < 0.7 ? 5e3 + r() * 55e3 : x < 0.95 ? 6e4 + r() * 54e4 : 36e5 + r() * 82e6));
  }
}
for (const sh of bufs.keys()) flush(sh);
log(`MEASURE the ledger: ${rows} rows, ${Math.round(bytes / 1048576)} MB, ${talks} conversations, ${WHO.length} payers, ${DAYS} days; written in ${Date.now() - t0} ms`);
const t1 = Date.now(); uh._loadEvents(); const c = uh._evCache; log(`MEASURE loaded in ${Date.now() - t1} ms: ${c.events.length} rows in memory, ${c.cold.n} by their places, ${c.cells ? c.cells.n : 0} cells`);

const { spanOf } = require(path.join(REPO, 'src/zone-days.js')), until = Math.ceil((Date.now() + 1) / Q) * Q - 1, SPANS = ['today', 'week', 'yesterday', 'week-before'].map((n) => spanOf(n, 'America/Los_Angeles', until));   // as the route cuts them
/** a piece of work: how long it took, and the longest the loop was held meanwhile */
async function held(work) {
  let gap = 0, last = performance.now(); const iv = setInterval(() => { const t = performance.now(); gap = Math.max(gap, t - last); last = t; }, 1); await new Promise((z) => setTimeout(z, 20)); gap = 0; last = performance.now();
  const t = performance.now(), got = await work(), took = performance.now() - t; await new Promise((z) => setTimeout(z, 5)); clearInterval(iv); return { got, took, gap };
}
const said = (x) => `${r1(x.took)} ms, the loop held ${r1(x.gap)} ms at most`, written = (a) => { const t = performance.now(), n = JSON.stringify(a).length; return `${Math.round(n / 1024)} KB, written out in ${r1(performance.now() - t)} ms`; };
const same = (a, b) => a.totals.requests === b.totals.requests && Math.abs(a.totals.cost - b.totals.cost) < 1e-6 * Math.max(1, b.totals.cost);

console.log('① one ask for the four spans');
const first = await held(() => uh.spansAsync(SPANS, { early: true })); log(`MEASURE one ask, cold: ${said(first)}; ${written(first.got)}; ${first.got.fold.cells} cells, ${first.got.fold.rowSlots} slots by their rows${first.got.early ? `; left out: ${JSON.stringify(first.got.early)}` : ''}`);
for (let i = 1; i <= 3; i++) log(`MEASURE one ask, warm ${i}: ${said(await held(() => uh.spansAsync(SPANS, { early: true })))}`);
const whole = await held(() => uh.spansAsync(SPANS)); log(`MEASURE one ask, whole (not early): ${said(whole)}`);

console.log('② four asks of the Usage window\'s own');
for (const heat of ['first', 'second']) {
  let sum = 0, most = 0, kb = 0, out = 0; const each = [];
  for (const [i, s] of SPANS.entries()) { const x = await held(() => uh.aggregateAsync({ ...s, early: true })); const t = performance.now(), n = JSON.stringify(x.got).length, w = performance.now() - t; sum += x.took; most = Math.max(most, x.gap, w); kb += n / 1024; out += w; each.push(r1(x.took)); if (heat === 'first' && !same(first.got.spans[i], x.got)) log(`MEASURE span ${i} PARTS: ${first.got.spans[i].totals.requests} against ${x.got.totals.requests}`); }
  log(`MEASURE four asks, ${heat}: ${r1(sum)} ms (${each.join(' + ')}), the loop held ${r1(most)} ms at most; ${Math.round(kb)} KB, written out in ${r1(out)} ms`);
}

console.log('③ without cells');
{ const keep = c.cells; c.cells = null; const x = await held(() => uh.spansAsync(SPANS)); c.cells = keep; log(`MEASURE one ask on the row road, whole: ${said(x)}`); }
process.exit(1);
