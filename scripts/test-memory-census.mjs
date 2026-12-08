#!/usr/bin/env node
// lane server-memory-census (B-9428 step (c)): THE SERVER MEMORY CENSUS — where the resident set goes without an
// inspector: the main heap, EVERY worker isolate's heap, external / ArrayBuffers, native. Fast, no server:
//   §1 PURE memoryCensus arithmetic (src/memory-census.js): native = anon − main − Σworkers − external clamped ≥ 0
//      (the clamp said as `over`), the sum identity, unknown workers counted as unknown (never 0), basis rss off Linux,
//      the smaps_rollup parser
//   §2 the telemetry rows: 3 metric rows (integer MB), ONE srv-mem-census event ≤ 1 KB whatever the worker count, and
//      the ndjson growth per 10 min measured with the production's 9 workers; the boot line
//   §3 askMemory over fake workers on FAKE timers: a silent worker is unknown at 2 s and never waited on; the sampler
//      joins a running sample, metrics every 5th / the event every 10th sample, the boot line once
//   §4 REAL threads: the three SafeFs pools (safe-fs, transcript, fs-canary) answer by name (`<pool>#k`), their own
//      calls still work; a patched safe-fs-worker copy WITHOUT the handler ⇒ unknown (the control)
//   §5 THE CENSUS over `new Worker(` sites: every creator in the server process tracks what it starts, every worker
//      script it starts answers first thing in its message loop, every creator's own handler skips the answer;
//      a planted site / a script without the handler ⇒ red by name
//   §6 the System window rows (censusRows) in en / zh / ja; the sampler's source: no sync fs, the /proc read async
//   §7 主开发 r7044 / r7049: THE WEIGHT OF A LOADED HISTORY — the PURE walk (src/history-weight.js) against an independent
//      reference, its depth bound (red: no bound), the fixtures' calibration and the walk's work (values visited, counted); the count at the
//      message window's two feed sites on the claude / codex / acp managers (red: processLive only); a rebuild recomputes it
//      (red: the same manager re-fed); the census row — counts only, «proposed … not enforced» (red: the largest named by id)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const C = require('../src/memory-census.js');
const WM = require('../src/worker-memory.js');
const SAMPLER = require('../src/server/memory-sampler.js');
const { SafeFs } = require('../src/safe-fs.js');
const MB = 1048576;

let pass = 0, fail = 0;
const ok = (c, n) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');

// ── §1 THE ARITHMETIC ──
console.log('§1 memoryCensus arithmetic');
const SMAPS = ['55d0c0a00000-7ffd3b9fe000 ---p 00000000 00:00 0                          [rollup]', 'Rss:             1835008 kB', 'Pss:             1820000 kB',
  'Pss_Anon:        1700000 kB', 'Shared_Clean:      15000 kB', 'Private_Dirty:   1700000 kB', 'Anonymous:       1740800 kB', 'Swap:                  0 kB'].join('\n');
const sm = C.parseSmapsRollup(SMAPS);
ok(gateOf(sm) && sm.rss === 1835008 * 1024 && sm.anonymous === 1740800 * 1024 && sm.pss === 1820000 * 1024 && sm.sharedClean === 15000 * 1024,
  'parseSmapsRollup reads Rss / Pss / Anonymous / Shared_Clean in bytes (kB × 1024)');
ok(C.parseSmapsRollup('') === null && C.parseSmapsRollup(null) === null && C.parseSmapsRollup('garbage\nmore') === null, 'no smaps text (macOS, unreadable) ⇒ null, never a throw');
const main = { rss: 1835008 * 1024, heapTotal: 1000 * MB, heapUsed: 900 * MB, external: 40 * MB, arrayBuffers: 30 * MB, malloced: 2 * MB };
const workers = [
  { name: 'safe-fs#0', mem: { heapTotal: 10 * MB, heapUsed: 6 * MB, external: 1 * MB, arrayBuffers: 0 } },
  { name: 'safe-fs#1', mem: null },
  { name: 'search-index', mem: { heapTotal: 60 * MB, heapUsed: 40 * MB, external: 9 * MB, arrayBuffers: 4 * MB } },
];
const c = C.memoryCensus({ main, workers, smaps: sm, at: 5 });
ok(c.basis === 'anon' && c.base === 1740800 * 1024, 'the base is the anonymous resident memory when smaps is read');
ok(c.workerHeap === 70 * MB && c.workerHeapUsed === 46 * MB && c.external === 50 * MB && c.arrayBuffers === 34 * MB,
  `Σ answered workers' heapTotal / heapUsed, external = main + workers' (${c.workerHeap / MB} / ${c.workerHeapUsed / MB} / ${c.external / MB} MB)`);
ok(c.native === c.base - 1000 * MB - 70 * MB - 50 * MB && c.over === 0, `native = anon − main − workers − external (${(c.native / MB).toFixed(1)} MB)`);
ok(c.main.heap + c.workerHeap + c.external + c.native === c.base, 'THE SUM IDENTITY: main + workers + external + native === the base');
const ph = C.memoryCensus({ main: { ...main, physical: 700 * MB }, workers: [{ name: 'w', mem: { heapTotal: 10 * MB, physical: 4 * MB, heapUsed: 3 * MB } }], smaps: sm });
ok(ph.main.heap === 700 * MB && ph.main.heapTotal === 1000 * MB && ph.workerHeap === 4 * MB && ph.workers[0].heapTotal === 10 * MB && ph.native === ph.base - 700 * MB - 4 * MB - 40 * MB,
  'the heap part is the RESIDENT heap (v8 total_physical_size) when read — committed-but-untouched heapTotal is kept beside it, not summed');
ok(c.workerCount === 3 && c.workersKnown === 2 && c.workersUnknown === 1 && c.workers[1].state === 'unknown' && c.workers[1].heapTotal === null,
  'an unanswered worker is UNKNOWN — counted (3 workers, 1 unknown), its heap null, never 0');
const cl = C.memoryCensus({ main: { ...main, heapTotal: 1800 * MB }, workers, smaps: sm });
ok(cl.native === 0 && cl.over === 1800 * MB + 70 * MB + 50 * MB - cl.base, `native clamped ≥ 0; the excess said as over (${(cl.over / MB).toFixed(1)} MB)`);
ok(cl.main.heap + cl.workerHeap + cl.external + cl.native - cl.over === cl.base, 'the identity still holds with the clamp: parts − over === base');
const mac = C.memoryCensus({ main, workers: [], smaps: null });
ok(mac.basis === 'rss' && mac.base === main.rss && mac.smaps === null && mac.native === main.rss - 1000 * MB - 40 * MB, 'no smaps ⇒ basis rss, the parts add up to the RSS');
const junk = C.memoryCensus({ main: { rss: NaN, heapTotal: -5 }, workers: [null, { name: 'x', mem: { heapTotal: 'big' } }], smaps: null });
ok(junk.native === 0 && junk.workersUnknown === 2 && junk.main.heapTotal === 0, 'garbage numbers count as 0 / unknown, never NaN');

// ── §2 TELEMETRY ROWS ──
console.log('§2 the telemetry rows, the event bound, the boot line');
const rows = C.censusMetrics(c);
ok(rows.map((r) => r.name).join() === 'srv-worker-heap-mb,srv-external-mb,srv-native-mb' && gateOf(rows.every((r) => Number.isInteger(r.value))) && rows[0].detail === 'unknown=1',
  `3 metric rows, integer MB, the unknown count on the worker row (${JSON.stringify(rows)})`);
ok(!('detail' in C.censusMetrics(C.memoryCensus({ main, workers: workers.filter((w) => w.mem), smaps: sm }))[0]), 'no unknown worker ⇒ no detail (no bytes spent)');
const PROD = ['safe-fs#0', 'safe-fs#1', 'safe-fs#2', 'safe-fs#3', 'transcript#0', 'transcript#1', 'fs-canary#0', 'search-index', 'usage-index'];
const prod = C.memoryCensus({ main, smaps: sm, workers: PROD.map((name) => ({ name, mem: { heapTotal: 12 * MB, heapUsed: 7 * MB, external: MB } })) });
const ev = C.censusEvent(prod);
const line = (e) => JSON.stringify({ ts: 1791496427338, ...e, version: '2.369.241' }) + '\n';
ok(ev.kind === 'event' && ev.name === 'srv-mem-census' && ev.value === 1792 && gateOf(/^anon 1700 · main 900\/1000\/1000 · ext 49 · native \d+ · safe-fs#0 7\/12\/12 /.test(ev.detail)) && verdictOf(ev.detail.includes('usage-index 7/12/12')),
  `ONE event: value = RSS MB, detail = the parts + name used/resident/total per worker (${ev.detail})`);
const tenMin = 2 * C.censusMetrics(prod).reduce((n, r) => n + line({ kind: 'metric', ...r }).length, 0) + line(ev).length;
ok(tenMin <= 1024, `the ndjson grows ${tenMin} B per 10 min with 9 workers (2 × 3 metric rows + 1 event; ≤ 1 KB)`);
const many = C.memoryCensus({ main, smaps: sm, workers: Array.from({ length: 300 }, (_, i) => ({ name: 'pool-with-a-long-name#' + i, mem: i % 7 ? { heapTotal: MB, heapUsed: MB } : null })) });
const evMany = C.censusEvent(many);
ok(evMany.detail.length <= C.EVENT_DETAIL_MAX && gateOf(/\+\d+ more$/.test(evMany.detail)) && line(evMany).length <= 1024, `300 workers: the detail stops at ${evMany.detail.length} chars ending "${evMany.detail.slice(-9)}", the row ${line(evMany).length} B ≤ 1 KB`);
ok(verdictOf(/^\[memory\] boot census: main heap 1000 MB, 3 workers 70 MB \(1 unknown\), external 50 MB, native \d+ MB, RSS 1792 MB \(anonymous 1700 MB = the parts\)$/.test(C.bootLine(c))),
  `the boot line: ${C.bootLine(c)}`);

// ── §3 FAKE WORKERS, FAKE TIMERS ──
console.log('§3 askMemory + the sampler on fake timers');
function fakeTimers() {
  let t = 0; const q = [];
  return { now: () => t, setTimeout: (fn, ms) => { const h = { at: t + ms, fn, live: true }; q.push(h); return h; }, clearTimeout: (h) => { if (h) h.live = false; },
    setInterval: (fn, ms) => ({ every: ms, fn }), clearInterval: () => { }, pending: () => q.filter((h) => h.live).length,
    advance(ms) { t += ms; for (const h of q.filter((x) => x.live && x.at <= t)) { h.live = false; h.fn(); } } };
}
function fakeWorker(answer) {
  const ls = new Set();
  return { posted: [], threadId: 7, on(ev, f) { if (ev === 'message') ls.add(f); }, off(ev, f) { ls.delete(f); }, once() { }, listeners: () => ls.size,
    postMessage(m) { this.posted.push(m); if (answer === 'throw') throw new Error('closed'); if (answer) queueMicrotask(() => { for (const f of [...ls]) f({ ev: 'memory', id: m.id, mem: answer }); }); } };
}
{
  const T = fakeTimers();
  const good = fakeWorker({ heapTotal: 9 * MB, heapUsed: 5 * MB, external: 0 }), silent = fakeWorker(null), dead = fakeWorker('throw');
  let settled = null;
  WM.askMemory([{ name: 'good', worker: good }, { name: 'silent', worker: silent }, { name: 'dead', worker: dead }], { timeoutMs: 2000, timers: T }).then((r) => { settled = r; });
  await new Promise((r) => setImmediate(r));
  ok(settled === null && good.posted[0].op === WM.MEMORY_OP && T.pending() === 1, 'the ask is posted to each worker; only the silent one still holds a 2 s timer');
  T.advance(1999); await new Promise((r) => setImmediate(r));
  ok(settled === null, 'at 1.999 s the silent worker is still asked');
  T.advance(1); await new Promise((r) => setImmediate(r));
  ok(gateOf(Array.isArray(settled)) && settled[0].mem.heapTotal === 9 * MB && settled[1].mem === null && settled[2].mem === null,
    'at 2 s: the answered row, the silent worker UNKNOWN, a worker that cannot be posted to UNKNOWN at once — never waited on');
  ok(good.listeners() === 0 && silent.listeners() === 0, 'each ask removes its own listener (answered or timed out)');
}
{
  const T = fakeTimers();
  const recs = [], logs = [];
  let asks = 0, release = null;
  const silent = fakeWorker(null);
  const s = SAMPLER.create({ record: (e) => recs.push(e), log: { log: (l) => logs.push(l) }, now: T.now, timers: T,
    readMainMemory: () => ({ rss: 500 * MB, heapTotal: 100 * MB, heapUsed: 80 * MB, external: 5 * MB, arrayBuffers: 1 * MB }),
    readSmapsText: () => SMAPS.replace('1740800', String(400 * 1024)),
    ask: (o) => { asks++; return WM.askMemory([{ name: 'silent#0', worker: silent }], { ...o, timers: T }); } });
  s.start();
  const again = s.sample();
  await new Promise((r) => setImmediate(r));
  ok(asks === 1, 'a sample asked while one runs JOINS it (one ask, never two at once)');
  T.advance(2000);
  const first = await again;
  ok(first.workers[0].state === 'unknown' && first.workersUnknown === 1 && first.basis === 'anon', 'a worker that never answers ⇒ unknown within the 2 s bound (fake timers, no real wait)');
  await new Promise((r) => setImmediate(r));
  ok(logs.length === 1 && verdictOf(/^\[memory\] boot census: main heap 100 MB, 1 workers 0 MB \(1 unknown\)/.test(logs[0])), `ONE boot line at start (${logs[0]})`);
  ok(s.latest() === first, 'latest() is the newest census (GET /api/sysinfo serverMemory)');
  for (let i = 1; i < 10; i++) { const p = s.sample(); await new Promise((r) => setImmediate(r)); T.advance(2000); await p; }
  const metrics = recs.filter((r) => r.kind === 'metric'), events = recs.filter((r) => r.kind === 'event');
  ok(metrics.length === 6 && events.length === 1 && events[0].name === 'srv-mem-census', `10 samples (10 min): ${metrics.length} metric rows (samples 0 and 5) + ${events.length} event (sample 0)`);
  ok(logs.length === 1, 'the boot line is said once, never per sample');
}
// lane hub-loop-stalls (law K): the SAME census every hour with what it held the loop; the heap past 80 % of its limit
// said ONCE an hour (a hub's memory grew six times over a day on no record)
console.log('§3b the hourly census line + the heap-high line');
{
  const T = fakeTimers(), logs = [], warns = [];
  let heapUsed = 1 * 1024 * MB, hrT = 0;
  const s = SAMPLER.create({ log: { log: (l) => logs.push(l), warn: (l) => warns.push(l) }, now: T.now, timers: T, hourEvery: 6, uptimeH: () => 1.25, hr: () => (hrT += 1.5),
    readMainMemory: () => ({ rss: 2048 * MB, heapTotal: 1100 * MB, heapUsed, external: 5 * MB, arrayBuffers: 1 * MB, heapLimit: 1200 * MB }),
    readSmapsText: () => null, ask: () => [] });
  for (let i = 0; i < 13; i++) { await s.sample(); T.advance(60000); if (i === 3) heapUsed = 1000 * MB; }
  const hours = logs.filter((l) => l.startsWith('[memory] census, up'));
  ok(hours.length === 2 && verdictOf(/^\[memory\] census, up 1\.3 h: main heap 1100 MB, 0 workers 0 MB, external 5 MB, native \d+ MB, RSS 2048 MB \(no smaps: the parts add up to RSS\); the census held the loop 3 ms$/.test(hours[0])),
    `the census line every hourEvery samples (an hour), the boot census's parts + what the census held the loop (its synchronous part, measured): ${hours[0]}`);
  ok(warns.length === 1 && verdictOf(/^\[memory\] the heap is at 1\.0 of 1\.2 GB — collections get long/.test(warns[0])), `heap past 80 % of its limit: ONE line, not one per sample (${warns.length}: ${warns[0]})`);
  T.advance(3600000); await s.sample();
  ok(warns.length === 2, 'an hour later, still high: said once more');
}

// ── §4 REAL THREADS ──
console.log('§4 real worker threads answer by name');
{
  const keep = setInterval(() => { }, 1000);
  const pools = [new SafeFs({ poolSize: 2 }),
    new SafeFs({ workerPath: path.join(REPO, 'src/transcript-worker.js'), poolSize: 1, name: 'transcript', inlineRun: require('../src/transcript-worker.js').runOp }),
    new SafeFs({ workerPath: path.join(REPO, 'src/server/fs-canary-worker.js'), poolSize: 1, name: 'fs-canary', inlineRun: require('../src/server/fs-canary-worker.js').runOp })];
  await pools[0].call('stat', { path: REPO });
  const got = await WM.askMemory(undefined, { timeoutMs: 5000 });
  const names = got.map((g) => g.name).sort().join();
  ok(names === 'fs-canary#0,safe-fs#0,safe-fs#1,transcript#0', `every live worker is tracked by name (${names})`);
  ok(verdictOf(got.every((g) => g.mem && g.mem.heapTotal > MB && g.mem.physical > MB && g.mem.heapUsed > 0 && g.mem.heapUsed <= g.mem.heapTotal)), `each answers its OWN isolate's heap (${got.map((g) => g.name + ' ' + (g.mem.heapTotal / MB).toFixed(1)).join(', ')} MB)`);
  const st = await pools[0].call('stat', { path: REPO });
  ok(gateOf(st) && pools[0].stats().restarts === 0 && pools[0].stats().inflight === 0, 'the pool\'s own calls are untouched by the answers (no restart, nothing in flight)');
  const M = mutantCopies('memcensus', REPO);
  const src = read('src/safe-fs-worker.js');
  const cut = editAnchor(src, /\n\s*if \(answerMemory\(msg, parentPort\)\) return;[^\n]*/, '', "src/safe-fs-worker.js");
  const copy = M.write('src/safe-fs-worker.js', cut, 'nohandler');
  const bad = new SafeFs({ workerPath: copy, poolSize: 1, name: 'control' });
  await bad.call('stat', { path: REPO }).catch(() => null);
  const ctl = (await WM.askMemory(WM.trackedWorkers().filter((e) => e.name === 'control#0'), { timeoutMs: 400 }))[0];
  ok(cut !== src && gateOf(ctl) && ctl.mem === null, 'CONTROL: a safe-fs-worker copy without the handler never answers ⇒ unknown (the handler is what answers)');
  for (const p of [...pools, bad]) p.close();
  clearInterval(keep);
}

// ── §5 THE CENSUS OVER new Worker( SITES ──
console.log('§5 the census: every worker started in the server process answers');
function walk(dir, out = []) {
  for (const e of fs.readdirSync(path.join(REPO, dir), { withFileTypes: true })) {
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== 'lib') walk(rel, out); }
    else if (/\.js$/.test(e.name)) out.push(rel);
  }
  return out;
}
const OTHER_PROCESS = { 'src/agentd/agentd.js': 'the device daemon (its own process, its own census)', 'src/agentd/worker-pool.js': 'the device daemon\'s pool (its own process)' };
function workerCensus(texts) {
  const bad = [], sites = [], scripts = new Set();
  const files = Object.keys(texts);
  const base = (f) => path.basename(f);
  for (const f of files) {
    const t = texts[f];
    if (/\bnew Worker\(/.test(t.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ''))) {
      if (OTHER_PROCESS[f]) continue;
      sites.push(f);
      if (!/\btrackWorker\(/.test(t)) bad.push(`${f} starts a worker it never tracks`);
      if (!/\.ev === 'memory'\) return;/.test(t)) bad.push(`${f}'s own message handler does not skip the memory answer`);
      for (const m of t.matchAll(/'([\w.-]+-worker\.js)'/g)) scripts.add(m[1]);
    }
    for (const m of t.matchAll(/new SafeFs\(\{[^}]*?workerPath:\s*path\.join\([^)]*?'([\w.-]+-worker\.js)'\)/g)) scripts.add(m[1]);
  }
  const found = [];
  for (const s of scripts) {
    const f = files.find((x) => base(x) === s);
    if (!f) { bad.push(`${s} is started but not found`); continue; }
    found.push(f);
    const t = texts[f];
    const at = t.indexOf("parentPort.on('message', (msg) => {");
    const head = at < 0 ? '' : t.slice(at, at + 200);
    if (!/^parentPort\.on\('message', \(msg\) => \{\s*if \(answerMemory\(msg, parentPort\)\) return;/.test(head)) bad.push(`${f} does not answer the memory ask first thing in its message loop`);
  }
  return { bad, sites: sites.sort(), scripts: found.sort() };
}
const TEXTS = Object.fromEntries([...walk('src'), 'server.js'].map((f) => [f, read(f)]));
const wc = workerCensus(TEXTS);
ok(wc.sites.join() === 'src/channel-cold-store.js,src/safe-fs.js,src/server/browser-dialogs.js,src/server/browser-picture-cover.js,src/server/browser-picture-take.js,src/server/rfb-signin.js,src/server/search-index.js,src/server/sync-fs-witness.js,src/server/vault-run-door.js,src/store-writer.js,src/usage-history.js' /* − B-360d unit 1: the retired usage index's owner; + lane lg-vault-file 2026-11-21 (主开发 r1573): the run door's scrubber worker, one a run; + lane lg-vault-file (主开发 r2445): the browser frames' scrub worker, one a profile while it needs one */ /* + row B-98ea unit 2d: the picture's cover, one worker a picture, and its take (the socket off the loop, r9750 (d)); + B-9428 r2: the ledger's cold fold; + lane hub-fuse-sync-guard: the witness's watchdog thread; + lane hub-loop-stalls: the store writer's thread; + B-e16b (lane nl-mounts, r7231): the ARD key agreement, one worker a sign-in */, `the server process's new Worker( sites (${wc.sites.join(', ')}); the device daemon's are its own process`);
ok(wc.scripts.join() === 'src/agy-cards-worker.js,src/channel-cold-worker.js,src/safe-fs-worker.js,src/search-index-worker.js,src/server/browser-picture-cover-worker.js,src/server/browser-picture-take-worker.js,src/server/browser-scrub-worker.js,src/server/fs-canary-worker.js,src/server/incident-freeze-worker.js,src/server/rewind-keep-worker.js,src/server/rfb-ard-worker.js,src/server/sync-fs-witness-worker.js,src/server/vault-run-scrub-worker.js,src/sessions-sweep-worker.js,src/signin-witness-worker.js,src/store-writer-worker.js,src/telemetry-summary-worker.js,src/transcript-rescue-worker.js,src/transcript-worker.js,src/usage-cold-worker.js' /* + 主开发 r10125 (lane bl-scratch): the rescue's own worker (its backup copy and its swap, off the loop); + row B-98ea unit 2d's follow: the picture's take worker; + B-dc3f (1) H1 (r3030): the sign-in witness's own SafeFs worker; + B-360d unit 2: the telemetry summaries' worker; + B-891e: the sessions sweep's own worker; + lane vault-slow-load: the incident freeze's own SafeFs worker; + lane hub-fuse-sync-guard: the witness's watchdog; + B-e16b (lane nl-mounts, r7231): the ARD key agreement's worker, one a sign-in */,
  `every script those sites start (19; r10125: + the rescue's own worker; row B-98ea unit 2d (lane lg-vault-file, r9191): + the picture's cover worker, one a picture; B-f37d C1b (lane bl-scratch, 主开发 r7298): + the cold archive's reader; lane lg-vault-file r2445: + the browser frames' scrub worker; B-360d unit 1: − the retired usage index worker; B-dc3f (1) r3030: + the sign-in witness worker; lane lg-vault-file r1573: + the run scrubber's worker; B-299b A1: + the hub's agy-cards worker; B-360d unit 2: + the telemetry summaries'; row B-437e: + the kept copy's keep worker; B-e16b: + the ARD key agreement's worker): ${wc.scripts.join(', ')}`);
ok(!wc.bad.length, `each site tracks + skips the answer, each script answers first (${wc.bad.join('; ') || 'clean'})`);
{
  const noHandler = { ...TEXTS, 'src/search-index-worker.js': TEXTS['src/search-index-worker.js'].replace(/\n\s*if \(answerMemory\(msg, parentPort\)\) return;[^\n]*/, '') };   // B-360d unit 1: the retired usage index worker's control moved to the search worker
  const r1 = workerCensus(noHandler);
  ok(r1.bad.length === 1 && verdictOf(/search-index-worker\.js does not answer/.test(r1.bad[0])), `CONTROL: a worker script without the handler ⇒ red by name (${r1.bad[0]})`);
  const planted = { ...TEXTS, 'src/server/new-pool.js': "const { Worker } = require('worker_threads');\nconst w = new Worker(require('path').join(__dirname, 'new-pool-worker.js'));\nw.on('message', (m) => m);\n",
    'src/server/new-pool-worker.js': "require('worker_threads').parentPort.on('message', (msg) => { void msg; });\n" };
  const r2 = workerCensus(planted);
  ok(gateOf(r2.bad.some((b) => /new-pool\.js starts a worker it never tracks/.test(b))) && gateOf(r2.bad.some((b) => /new-pool-worker\.js does not answer/.test(b))) && verdictOf(r2.bad.some((b) => /new-pool\.js's own message handler/.test(b))),
    `CONTROL: a planted pool ⇒ red three ways (${r2.bad.length})`);
  const untracked = { ...TEXTS, 'src/safe-fs.js': TEXTS['src/safe-fs.js'].replace("trackWorker(this.name + '#' + rec.slot, w)", 'w') };
  ok(untracked['src/safe-fs.js'] !== TEXTS['src/safe-fs.js'] && verdictOf(workerCensus(untracked).bad.some((b) => /safe-fs\.js starts a worker it never tracks/.test(b))), 'CONTROL: SafeFs spawning without trackWorker ⇒ red');
}

// ── §6 THE SYSTEM WINDOW ROWS + SOURCE PINS ──
console.log('§6 the System window rows (en / zh / ja) + the sampler source');
const v = C.censusRows(c);
ok(v.rows.map((r) => r.key).join() === 'main,workers,external,native,rss' && v.rows[1].n === 3 && v.rows[1].unknown === 1 && v.workers.length === 3 && v.workers[1].unknown === true && v.workers[1].bytes === null,
  'rows: Main heap · Workers (N) · External / ArrayBuffers · Native / other · RSS; the per-worker rows (unknown kept) for the fold');
ok(v.note.words === C.WORDS.basisAnon && C.censusRows(mac).note.words === C.WORDS.basisRss && C.censusRows(null) === null, 'the basis note follows the census; no census ⇒ no block');
const dict = (f) => { const t = read(f); const m = new Map(); for (const x of t.matchAll(/^ {2}("(?:[^"\\]|\\.)*"): ("(?:[^"\\]|\\.)*"),$/gm)) m.set(JSON.parse(x[1].replace(/\\'/g, "'")), JSON.parse(x[2].replace(/\\'/g, "'"))); return m; };
const ZH = dict('src/lib/i18n-zh.js'), JA = dict('src/lib/i18n-ja.js');
const words = Object.values(C.WORDS);
const miss = words.filter((w) => !ZH.has(w) || !JA.has(w));
ok(!miss.length, `every row word has zh + ja (${words.length} words${miss.length ? ' — MISSING: ' + miss.join(' | ') : ''})`);
ok(verdictOf(words.every((w) => (w.match(/\{\w+\}/g) || []).sort().join() === (ZH.get(w).match(/\{\w+\}/g) || []).sort().join() && (w.match(/\{\w+\}/g) || []).sort().join() === (JA.get(w).match(/\{\w+\}/g) || []).sort().join())),
  'each translation keeps the same {placeholders}');
ok(ZH.get(C.WORDS.main) === '主堆' && JA.get(C.WORDS.workers) === 'ワーカー（{n}）', `zh "${ZH.get(C.WORDS.title)} · ${ZH.get(C.WORDS.main)}", ja "${JA.get(C.WORDS.title)} · ${JA.get(C.WORDS.native)}"`);
const rail = read('src/lib/sidebar-rail.js');
ok(gateOf(/import \{ censusRows, WORDS as MEMORY_WORDS \} from '\.\.\/memory-census\.js'/.test(rail)) && verdictOf(/if \(!hostId && d\.serverMemory\) parts\.push\(this\._serverMemoryHtml\(d\.serverMemory, fmt\)\)/.test(rail)),
  'the System window draws the census for THIS instance only (a remote machine has no server census)');
const smp = read('src/server/memory-sampler.js');
ok(!/\b(readFileSync|readdirSync|statSync|existsSync|execSync|spawnSync)\b/.test(smp) && verdictOf(/fsp\.readFile\('\/proc\/self\/smaps_rollup'/.test(smp)), 'the sampler does no sync fs: the one /proc read is async (fs.promises)');
// B-360d (A) r1374: THE TICK DROPS, NEVER READS — the enforce file the sampler calls every minute holds no fs, no child, no read
const enf = read('src/server/memory-enforce.js');
const ENF_READS = /\b(?:readFileSync|readdirSync|statSync|existsSync|execSync|spawnSync|readFile|readdir|createReadStream)\b|require\('(?:node:)?(?:fs|child_process)'\)/;
ok(!ENF_READS.test(enf) && verdictOf(/jsonlCacheTrim\(now\)/.test(enf)), 'the census tick (src/server/memory-enforce.js) drops, never reads: no fs, no child, no read in it');
ok(gateOf(ENF_READS.test(enf.replace('const tails = ss.jsonlCacheTrim(now);', 'const tails = ss.jsonlCacheTrim(now); const fs = require(\'fs\');'))) && verdictOf(ENF_READS.test(enf.replace('const tails = ss.jsonlCacheTrim(now);', 'const tails = ss.jsonlCacheTrim(now); ss.x.readFile(\'/x\');'))), 'CONTROLS: an fs require and a read planted in the tick are each caught by the same pin');
ok(!/require\(/.test(read('src/memory-census.js')), 'src/memory-census.js imports nothing (PURE)');
const srv = read('server.js');
ok(gateOf(/serverMemory: memSampler\.latest\(\) \|\| undefined/.test(srv)) && verdictOf(/memSampler\.start\(\);/.test(srv)), 'server.js: GET /api/sysinfo carries serverMemory; the sampler starts at listen');

// ── §7 THE WEIGHT OF A LOADED HISTORY (主开发 r7044 / r7049) ──
console.log('§7 the weight of a loaded history: the walk, the count at the two feed sites, the recount at a rebuild, the row');
{
  const HW = require('../src/history-weight.js');
  // THE REFERENCE, independent of the walk: JSON's reviver visits every value once — the string values' characters, keys apart
  const leafChars = (r) => { let n = 0; JSON.parse(JSON.stringify(r), (k, v) => { if (typeof v === 'string') n += v.length; return v; }); return n; };
  const claudeRec = { type: 'assistant', uuid: 'a1', message: { role: 'assistant', content: [{ type: 'text', text: 'hello there' }, { type: 'tool_use', id: 'toolu_1', name: 'Bash', input: { command: 'ls -la' } }] } };
  const claudeRes = { type: 'user', uuid: 'r1', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_1', content: [{ type: 'text', text: 'total 0' }] }] }, toolUseResult: { stdout: 'total 0', stderr: '', interrupted: false } };
  const codexRec = { timestamp: '2026-11-30T10:00:00.000Z', type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'codex says' }] } };
  const acpRec = { type: 'acp', kind: 'update', ts: 1796000000000, update: { sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'acp says' } } };
  const shapes = [['claude assistant', claudeRec], ['claude tool result', claudeRes], ['codex item', codexRec], ['acp update', acpRec]];
  ok(shapes.every(([, r]) => HW.recordWeight(r) === leafChars(r) && leafChars(r) > 0), `(a) the walk = the string leaves' characters on claude / codex / acp shapes (${shapes.map(([n, r]) => `${n} ${HW.recordWeight(r)}`).join(' · ')})`);
  ok(HW.recordWeight({ a_key_of_forty_characters_never_counted_: 1, n: 12345, b: true, z: null }) === 0 && HW.recordWeight('abcd') === 4 && HW.recordWeight(new Uint8Array(1e5)) === 0 && HW.recordWeight({ buf: Buffer.alloc(4096, 97) }) === 0 && HW.recordWeight(null) === 0,
    '(a) keys, numbers, booleans, null weigh 0; a string record weighs its length; a typed array or a Buffer is not walked');
  let deep = 'DEEP-LEAF-0123456789'; for (let i = 0; i < 12; i++) deep = { x: deep };
  const deepRec = { type: 'user', text: 'shallow', nest: deep };
  const cutOut = {};
  const dw = HW.recordWeight(deepRec, cutOut);
  ok(dw === 'user'.length + 'shallow'.length && cutOut.cut === 1 && leafChars(deepRec) === dw + 20, `(a) the walk stops at depth ${HW.WEIGHT_DEPTH}: a leaf planted 13 deep is not walked and the cut is counted (weight ${dw}, cut ${cutOut.cut}, the reference ${leafChars(deepRec)})`);
  const MW = mutantCopies('memcensus-hw', REPO);
  const unb = require(MW.write('src/history-weight.js', editAnchor(read('src/history-weight.js'), 'const WEIGHT_DEPTH = 8;', 'const WEIGHT_DEPTH = Infinity;', 'src/history-weight.js'), 'nodepth'));
  const uo = {};
  ok(unb.recordWeight(deepRec, uo) === leafChars(deepRec) && !uo.cut, `RED (no depth bound): the planted deep leaf is counted (${unb.recordWeight(deepRec)}) — the bound leg above would say «not stopped»`);
  // THE CALIBRATION over the fixture transcripts (a measure, never a law — r6365: the legs count, a time is printed only)
  const FIX = ['scripts/fixtures/claude-cli/2.1.312-frames.jsonl', 'scripts/fixtures/claude-cli/2.1.308-stamped.jsonl', 'scripts/fixtures/codex-steer-all-rollout.jsonl', 'scripts/fixtures/unknown-records/claude-transcript.jsonl', 'scripts/fixtures/unknown-records/codex-rollout.jsonl'];
  const fixRecs = [];
  for (const f of FIX) {
    const recs = read(f).split('\n').filter((l) => l.trim()).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
    const o = {}; let w = 0, j = 0, ref = 0;
    for (const r of recs) { w += HW.recordWeight(r, o); j += JSON.stringify(r).length; ref += leafChars(r); }
    fixRecs.push(...recs);
    ok(recs.length > 0 && !o.cut && w === ref, `(a) ${f.replace('scripts/fixtures/', '')}: ${recs.length} records, ${w} characters fed of ${j} JSON characters (ratio ${(w / j).toFixed(2)}), the bound cut ${o.cut || 0}`);
  }
  const big = []; while (fixRecs.length && big.length < 5000) big.push(...fixRecs); big.length = Math.min(big.length, 5000);
  // the walk's COST, counted as its work (the values it visits), never by the clock (test-architecture: no complexity judged by
  // the clock): the nodes a record and a 5 000-record history; the time is E0's measuring run's (lane bl-tests-a, r7068)
  const wo = {}; let bw = 0; for (const r of big) bw += HW.recordWeight(r, wo);
  ok(big.length === 5000 && wo.nodes > 0 && !wo.cut, `(a) the walk's work over a 5 000-record fixture history: ${wo.nodes} values visited (${(wo.nodes / big.length).toFixed(1)} a record) for ${bw} characters — counted, never timed`);

  // (b) THE COUNT AT THE TWO FEED SITES, on each harness's real manager
  const { MessageManager } = require('../src/message-manager.js');
  const { CodexMessageManager } = require('../src/codex-message-manager.js');
  const { AcpMessageManager } = require('../src/acp-message-manager.js');
  const hist = (n) => { const out = []; for (let i = 0; i < n; i++) out.push({ ...claudeRec, uuid: 'a' + i, message: { ...claudeRec.message, id: 'msg_' + i } }, { ...claudeRes, uuid: 'r' + i }); return clone(out); };
  // fresh records for every feed (a normalizer may decorate a record it is handed): each expectation is weighed BEFORE the feed
  const mkLive3 = () => [{ type: 'user', uuid: 'lu', message: { role: 'user', content: 'a live question' } }, { ...claudeRec, uuid: 'la', message: { ...claudeRec.message, id: 'msg_live' } }, { type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 'ignored by the normalizer' } } }];
  const clone = (rs) => JSON.parse(JSON.stringify(rs));
  const sumW = (rs) => rs.reduce((n, r) => n + HW.recordWeight(r), 0);
  const feed = async (mm, h, l) => { await mm.convertHistoryAsync(h, { budgetMs: 2 }); for (const r of l) { try { mm.processLive(r); } catch { } } return mm.fedChars; };
  const cases = [['claude', () => new MessageManager('hw-c'), hist(200), mkLive3()], ['codex', () => new CodexMessageManager('hw-x'), Array.from({ length: 200 }, (_, i) => ({ ...codexRec, payload: { ...codexRec.payload, content: [{ type: 'output_text', text: 'codex says ' + i }] } })), clone([codexRec, codexRec, acpRec])],
    ['acp', () => new AcpMessageManager('hw-a'), Array.from({ length: 200 }, (_, i) => ({ ...acpRec, update: { ...acpRec.update, content: { type: 'text', text: 'acp says ' + i } } })), clone([acpRec, { type: 'acp', kind: 'user', text: 'a live ask' }, claudeRec])]];
  for (const [name, mk, h0, l0] of cases) {
    const h = clone(h0), l = clone(l0), wh = sumW(h), wl = sumW(l);
    const mm = mk();
    const at0 = mm.fedChars;
    const got = await feed(mm, h, l);
    ok(at0 === 0 && got === wh + wl && wh > 10 * wl, `(b) ${name}: a new manager starts at 0; after a ${h.length}-record conversion and 3 live records it holds ${got} = the records' weights (${wh} + ${wl})`);
  }
  const mmT = new MessageManager('hw-throw');
  mmT._feedRecord = () => { throw new Error('planted'); };
  const wT = HW.recordWeight(claudeRec);
  await mmT.convertHistoryAsync(clone([claudeRec]), { budgetMs: 2 });
  ok(mmT.fedChars === wT, '(b) a record whose conversion throws is still counted (it was fed)');
  const MWIN = require(MW.write('src/message-window.js', editAnchor(read('src/message-window.js'), '      try { this.fedChars += recordWeight(record); } catch { } // r7044 + r7407 (2): counted as fed; a walk that throws never cuts a rebuild short\n', '', 'src/message-window.js'), 'nohistory'));
  class OnlyLive extends MWIN.MessageWindow { _feedRecord() { } }
  const wH2 = sumW(hist(200)), wL2 = sumW(mkLive3());
  const red = await feed(new OnlyLive('hw-red'), hist(200), mkLive3());
  ok(red === wL2 && red < wH2 / 10, `RED (the count in processLive only): after the same conversion the manager holds ${red} of ${wH2 + wL2} — the loaded part is missing`);

  // (c) A REBUILD RECOMPUTES: the hub's real rebuild swaps in a fresh manager, which counts its own conversion from 0
  const N = require('../src/normalizers.js');
  const H = hist(300), wH = sumW(H), wL = sumW(mkLive3());
  const sess = { backend: 'claude', _normalizer: N.createMessageManager('claude', 'hw-s'), _historyLoaded: false };
  for (const r of mkLive3()) { try { N.feedLive(sess, r); } catch { } }
  const before = HW.historyCensus([sess]).chars;
  await N.rebuildHistory(sess, 'hw-s', H, { budgetMs: 2 });
  const after = HW.historyCensus([sess]);
  ok(before === wL && after.chars === wH && after.loaded === 1, `(c) the rebuild: ${before} fed live before, ${after.chars} after = the rebuilt records' weight only (the old count went with the old manager)`);
  const same = N.createMessageManager('claude', 'hw-same');
  for (const r of mkLive3()) { try { same.processLive(r); } catch { } }
  await same.convertHistoryAsync(hist(300), { budgetMs: 2 });
  ok(same.fedChars === wH + wL && same.fedChars !== after.chars, `RED (the history converted into the SAME manager, no swap): ${same.fedChars} — the live part stays on top of the rebuilt count`);

  // (d) THE ROW: counts only, the sum of the managers', «proposed» and «not enforced»
  const SECRET_ID = 'conv-7c1e-SECRET-ID', SECRET_TITLE = 'A Secret Title';
  const m = (n, extra = {}) => ({ fedChars: n, ...extra });
  const live = [
    { id: SECRET_ID, title: SECRET_TITLE, _historyLoaded: true, _normalizer: m(40 * MB), _subNormalizers: new Map([['toolu_x', m(2 * MB)]]) },
    { id: 'conv-b', _historyLoaded: true, _normalizer: m(20 * MB) },
    { id: 'conv-c', _historyLoaded: false, _normalizer: m(1 * MB) },
    { id: 'conv-d', _historyLoaded: true, _normalizer: m(9 * MB) },
    { id: 'conv-e', _historyLoaded: true, _normalizer: { fedChars: NaN } },
    { id: 'conv-f' },
  ];
  const row = HW.historyCensus(new Map(live.map((s) => [s.id, s])).values());
  ok(row.conversations === 6 && row.loaded === 4 && row.chars === 72 * MB && row.loadedChars === 71 * MB && JSON.stringify(row.largest) === JSON.stringify([42 * MB, 20 * MB, 9 * MB]),
    `(d) the row: 4 of 6 conversations loaded, ${row.chars / MB} M characters fed (a helper view's manager included), the largest 3 as counts (${row.largest.map((x) => x / MB).join(', ')} M); a manager with no count weighs 0`);
  const hc = C.memoryCensus({ main, workers, smaps: sm, histories: { ...row, names: [SECRET_ID] } });
  const bl = C.bootLine(hc), hl = C.hourLine(hc, 2, 3);
  ok(bl.endsWith('; loaded histories: 4 of 6 conversations, 72 M characters fed (largest 42, 20, 9 M; each feed counted: a record fed to two managers, or again while it streams, counts each time); ceiling 256 M characters') && hl.includes('; loaded histories: 4 of 6'),
    `(d) the boot and hourly census lines say it (r7049's words; since C3, 主开发 r8894, the row's ceiling is ENFORCED — no «proposed», no «not enforced»): «${bl.slice(bl.indexOf('; loaded histories'))}»`);
  ok(![bl, hl, JSON.stringify(hc.histories)].some((t) => t.includes(SECRET_ID) || t.includes(SECRET_TITLE)) && !('names' in hc.histories), '(d) no conversation\'s id or title in the row, the lines or the census (a name handed in is not carried)');
  ok(!C.censusRows(hc).caches.length && !C.censusRows(hc).rows.some((r) => /histor/i.test(r.key)), '(d) the row is NOT a cache row: the System window, which sums cache rows as main-heap bytes, never counts characters as bytes');
  ok(C.bootLine(C.memoryCensus({ main, workers, smaps: sm })) === C.bootLine(c) && !C.bootLine(c).includes('loaded histories'), '(d) no row handed ⇒ the line is the release\'s, byte for byte');
  const HWN = require(MW.write('src/history-weight.js', editAnchor(read('src/history-weight.js'), '      largest.splice(i, 0, n);', '      largest.splice(i, 0, n); largest[i] = String(s.id) + \':\' + n;', 'src/history-weight.js'), 'named'));
  const redRow = HWN.historyCensus(live);
  ok(JSON.stringify(redRow.largest).includes(SECRET_ID), `RED (the largest named by id): the row would carry «${String(redRow.largest[0]).slice(0, 30)}» — the leg above says so by name`);
  ok(!/require\(/.test(read('src/history-weight.js')) && /histories: \(\) => require\('\.\/src\/server\/history-release\.js'\)\.census\(activeSessions\.values\(\)\)/.test(read('server.js')) && /const row = HW\.historyCensus\(sessions\);/.test(read('src/server/history-release.js')) && /histories: hist \}\)/.test(read('src/server/memory-sampler.js')),
    '(d) src/history-weight.js imports nothing (PURE); server.js hands the sampler the live conversations through C3\'s census (this row, its ceiling the budget IN FORCE — C3 follow, 主开发 r8975 (3)); the sampler hands the row to the census');
  // C3 follow (r8975 (3)): THE CENSUS LINE's CEILING IS THE BUDGET IN FORCE — never 256 M when nothing enforces it (the switch off: no ceiling)
  { const HRC = require(path.join(REPO, 'src/server/history-release.js'));
    HRC.setBudget(3 * MB); const onRow = HRC.census([]); const onLine = C.bootLine(C.memoryCensus({ main, workers, smaps: sm, histories: onRow }));
    HRC.setBudget(0); const offRow = HRC.census([]); const offLine = C.bootLine(C.memoryCensus({ main, workers, smaps: sm, histories: offRow }));
    HRC.setBudget(null);
    ok(onRow.ceiling === 3 * MB && /ceiling 3 M characters/.test(onLine) && offRow.ceiling === null && !/ceiling|proposed|256/.test(offLine.slice(offLine.indexOf('; loaded histories'))),
      `(d) C3 follow (r8975 (3)): the census line says the budget IN FORCE as its ceiling («${onLine.slice(onLine.indexOf('; loaded histories')).slice(0, 120)}») and, the switch off, NO ceiling («${offLine.slice(offLine.indexOf('; loaded histories')).slice(0, 120)}»)`); }
  const sm2 = SAMPLER.create({ readMainMemory: () => main, readSmapsText: () => null, ask: () => [], histories: () => row, log: { log() { }, warn() { } } });
  const s2 = await sm2.sample();
  ok(s2.histories && s2.histories.chars === 72 * MB && typeof s2.loopMs === 'number', '(d) the sampler asks the row on every sample, inside its own loopMs');

  // ── r7407 (the round of the weight unit, its small follow) ──
  // (e) THE NODE BOUND: one record of a million small entries — the walk stops past WEIGHT_NODES_MAX values, the cut counted
  const wide = { type: 'user', message: { role: 'user', content: Array.from({ length: 1e6 }, () => 'x') } };
  const wo2 = {}; const ww = HW.recordWeight(wide, wo2);
  ok(HW.WEIGHT_NODES_MAX === 100000 && wo2.nodes <= HW.WEIGHT_NODES_MAX + 1 && wo2.cut >= 1 && ww > 0 && ww < 1e6, `(e) r7407 (1): a record of a million small entries — the walk STOPS at ${HW.WEIGHT_NODES_MAX} values (${wo2.nodes} visited), its cut counted (${wo2.cut}); ${ww} characters weighed of the 1 000 000+ it holds`);
  const HWU = require(MW.write('src/history-weight.js', editAnchor(read('src/history-weight.js'), 'const WEIGHT_NODES_MAX = 100000;', 'const WEIGHT_NODES_MAX = Infinity;', 'src/history-weight.js'), 'nonodes'));
  const wo3 = {}; HWU.recordWeight(wide, wo3);
  ok(wo3.nodes > 1e6 && !wo3.cut, `RED (no node bound): the same record walked WHOLE on the loop — ${wo3.nodes} values, nothing cut`);
  // (f) THE COUNT IN ITS OWN GUARD: a record whose walk throws (a getter — never a parsed record) cuts no rebuild short and stops no live feed
  const { MessageWindow } = require('../src/message-window.js');
  const badRec = () => { const b = { type: 'user', uuid: 'bad' }; Object.defineProperty(b, 'oops', { enumerable: true, get() { throw new Error('a planted getter'); } }); return b; };
  const guarded = async (MWClass) => {
    class G extends MWClass { _feedRecord(r) { this._fedIds = (this._fedIds || []).concat(r.uuid || '?'); } }
    const g = new G('hw-guard'); let threw = null;
    const r1 = clone(claudeRec), r3 = { ...clone(claudeRes), uuid: 'r-after' }, want = HW.recordWeight(r1) + HW.recordWeight(r3);
    try { await g.convertHistoryAsync([r1, badRec(), r3], { budgetMs: 2 }); g.processLive(badRec()); } catch (e) { threw = e.message; }
    return { threw, fed: g._fedIds || [], chars: g.fedChars, want };
  };
  const gp = await guarded(MessageWindow);
  ok(!gp.threw && gp.fed.join(',') === 'a1,bad,r-after,bad' && gp.chars === gp.want, `(f) r7407 (2): a record whose walk throws — the rebuild goes on to the next record and the live feed still feeds it (fed ${gp.fed.join(', ')}); the count is the other records' (${gp.chars})`, JSON.stringify(gp));
  const MWG = require(MW.write('src/message-window.js', editAnchor(editAnchor(read('src/message-window.js'), '      try { this.fedChars += recordWeight(record); } catch { } // r7044 + r7407 (2): counted as fed; a walk that throws never cuts a rebuild short\n', '      this.fedChars += recordWeight(record);\n', 'src/message-window.js'), '    try { this.fedChars += recordWeight(record); } catch { } // r7044 + r7407 (2): the live feed\'s share (counted before the feed); a walk that throws never stops the feed\n', '    this.fedChars += recordWeight(record);\n', 'src/message-window.js'), 'unguarded'));
  const gr = await guarded(MWG.MessageWindow);
  ok(gr.threw === 'a planted getter' && !gr.fed.includes('r-after'), `RED (the count outside a guard): the walk's throw CUTS THE REBUILD SHORT — the record after it never fed (${gr.fed.join(', ')})`, JSON.stringify(gr));
  // (g) a TOP-LEVEL ARRAY and KEYS NAMED LIKE A PROTOTYPE's: weighed as any record (JSON makes `__proto__` an own key)
  const protoRec = JSON.parse('{"__proto__": "abc", "hasOwnProperty": "de", "constructor": {"prototype": "f"}, "toString": ["gh"]}');
  ok(HW.recordWeight(['ab', ['cd', { e: 'f' }]]) === 5 && HW.recordWeight(protoRec) === leafChars(protoRec) && leafChars(protoRec) === 8, `(g) r7407 (4): a top-level array (5) and keys named like a prototype's — __proto__, hasOwnProperty, constructor, toString — weigh their string leaves (${HW.recordWeight(protoRec)})`);
  // (h) THE ROW's NUMBER-ONLY STRIPPING (src/memory-census.js historiesOf): a producer that put a name among the numbers never reaches the census
  const named = { ...row, largest: [SECRET_ID, 5 * MB], conversations: SECRET_TITLE };
  const hs = C.memoryCensus({ main, workers, smaps: sm, histories: named });
  ok(hs.histories.largest.every((x) => typeof x === 'number') && typeof hs.histories.conversations === 'number' && ![C.bootLine(hs), JSON.stringify(hs.histories)].some((x) => x.includes(SECRET_ID) || x.includes(SECRET_TITLE)), `(h) r7407 (4): the census carries the row's NUMBERS only — a name handed among them is dropped (${JSON.stringify(hs.histories.largest)})`);
  const CN = require(MW.write('src/memory-census.js', editAnchor(read('src/memory-census.js'), '.slice(0, 3).map(num)', '.slice(0, 3)', 'src/memory-census.js'), 'nostrip'));
  const hr = CN.memoryCensus({ main, workers, smaps: sm, histories: named });
  ok(JSON.stringify(hr.histories.largest).includes(SECRET_ID), `RED (the stripping removed): the name reaches the census row («${String(hr.histories.largest[0]).slice(0, 30)}»)`);
}

console.log(`\n${fail ? 'FAILED' : 'ALL PASS'} (${pass}${fail ? `, ${fail} failed` : ''})`);
process.exit(fail ? 1 : 0);
