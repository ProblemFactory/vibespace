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
//   §8 E8 cut (ii) unit 1 (主开发 r15227 / r15240): WHAT STANDS ABOVE A WINDOW of the newest cards, by the characters the cards
//      HOLD (red: weighed as fed) — pictures and tool copies by hand, the running turn alone (red: its start not looked for), whether
//      one runs by each harness's real manager (red: a new ACP manager's «no»), the holds (red: the running word not set aside), the owed
//      cards, the cards no file line gives back, the causes, the holders beside the cards;
//      the walk's slices by cards and by time (red: no share, no bound); the sampler's cadence; the journal's lines (figures alone)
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
ok(wc.sites.join() === 'src/channel-cold-store.js,src/safe-fs.js,src/server/browser-dialogs.js,src/server/browser-picture-cover.js,src/server/browser-picture-take.js,src/server/conversation-record.js,src/server/rfb-signin.js,src/server/search-index.js,src/server/sync-fs-witness.js,src/server/vault-run-door.js,src/store-writer.js,src/usage-history.js' /* − B-360d unit 1: the retired usage index's owner; + lane lg-vault-file 2026-11-21 (主开发 r1573): the run door's scrubber worker, one a run; + lane lg-vault-file (主开发 r2445): the browser frames' scrub worker, one a profile while it needs one */ /* + row B-98ea unit 2d: the picture's cover, one worker a picture, and its take (the socket off the loop, r9750 (d)); + B-9428 r2: the ledger's cold fold; + lane hub-fuse-sync-guard: the witness's watchdog thread; + lane hub-loop-stalls: the store writer's thread; + B-e16b (lane nl-mounts, r7231): the ARD key agreement, one worker a sign-in */, `the server process's new Worker( sites (${wc.sites.join(', ')}); the device daemon's are its own process`);
ok(wc.scripts.join() === 'src/agy-cards-worker.js,src/channel-cold-worker.js,src/record-worker.js,src/safe-fs-worker.js,src/search-index-worker.js,src/server/browser-picture-cover-worker.js,src/server/browser-picture-take-worker.js,src/server/browser-scrub-worker.js,src/server/fs-canary-worker.js,src/server/incident-freeze-worker.js,src/server/rewind-keep-worker.js,src/server/rfb-ard-worker.js,src/server/sync-fs-witness-worker.js,src/server/trail-worker.js,src/server/vault-run-scrub-worker.js,src/sessions-sweep-worker.js,src/signin-witness-worker.js,src/store-writer-worker.js,src/telemetry-summary-worker.js,src/transcript-rescue-worker.js,src/transcript-worker.js,src/usage-cold-worker.js' /* + 主开发 r10125 (lane bl-scratch): the rescue's own worker (its backup copy and its swap, off the loop); + row B-98ea unit 2d's follow: the picture's take worker; + B-dc3f (1) H1 (r3030): the sign-in witness's own SafeFs worker; + B-360d unit 2: the telemetry summaries' worker; + B-891e: the sessions sweep's own worker; + lane vault-slow-load: the incident freeze's own SafeFs worker; + lane hub-fuse-sync-guard: the witness's watchdog; + B-e16b (lane nl-mounts, r7231): the ARD key agreement's worker, one a sign-in */,
  `every script those sites start (22; + the book of decisions, read; row B-333c: + the records' worker, two threads of one script: who makes them and who answers; r10125: + the rescue's own worker; row B-98ea unit 2d (lane lg-vault-file, r9191): + the picture's cover worker, one a picture; B-f37d C1b (lane bl-scratch, 主开发 r7298): + the cold archive's reader; lane lg-vault-file r2445: + the browser frames' scrub worker; B-360d unit 1: − the retired usage index worker; B-dc3f (1) r3030: + the sign-in witness worker; lane lg-vault-file r1573: + the run scrubber's worker; B-299b A1: + the hub's agy-cards worker; B-360d unit 2: + the telemetry summaries'; row B-437e: + the kept copy's keep worker; B-e16b: + the ARD key agreement's worker): ${wc.scripts.join(', ')}`);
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

// ── §8 E8 CUT (ii) UNIT 1, THE READING (主开发 r15227 / r15240, row B-54e3) ──
console.log('§8 what stands above a window of the newest cards: the characters held, what holds them, what a cut would meet, the slices, the words');
{
  const HW = require('../src/history-weight.js'), HC = require('../src/history-census.js'), HRC = require('../src/server/history-release.js'), SS = require('../src/session-store.js'), CL = require('../src/server/card-lines.js');
  const M8 = mutantCopies('memcensus-cards', REPO), J = JSON.stringify, KEEP = HC.WINDOW.keep;
  const deep = (v) => (Array.isArray(v) ? v.map(deep) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, deep(v[k])])) : v), alike = (a, b) => J(deep(a)) === J(deep(b));
  const home = HRC.homeOf;
  const plainFacts = (x = {}) => () => ({ hold: 'free', live: false, flagged: false, unsaid: false, label: 'Claude Code', lines: true, paired: false, oldPage: false, rewind: false, afloat: false, away: true, tail: 0, parsed: 0, ...x });
  const drive = (it) => { let s = it.next(), n = 1; while (!s.done) { s = it.next(); n++; } return { r: s.value, turns: n }; };
  ok(KEEP === 4 * MB && HC.WINDOW.trimAt === 8 * MB, `the two start values stand in one place: a cut past ${HC.WINDOW.trimAt / MB} M characters held, down to ${KEEP / MB} M`);

  // (a) THE CARDS' OWN CHARACTERS, NEVER THE ONES FED — on claude's real manager: a picture's bytes and a tool's second copy are fed and
  // stand in no card. The reference is JSON's reviver, independent of the walk
  const { MessageManager } = require('../src/message-manager.js'), { CodexMessageManager } = require('../src/codex-message-manager.js');
  const leaf = (v) => { let n = 0; JSON.parse(J(v), (k, x) => { if (typeof x === 'string') n += x.length; return x; }); return n; };
  const call = (i) => ({ type: 'assistant', uuid: 'ca' + i, message: { id: 'msg_ca' + i, role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_' + i, name: 'Read', input: { file_path: '/tmp/f' + i } }] } });
  const answer = (i, content, copy) => ({ type: 'user', uuid: 'cr' + i, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_' + i, content }] }, ...(copy ? { toolUseResult: copy } : {}) });
  const PIC = 3 * MB, COPY = 2 * MB;
  const pictures = [], copies = [];
  for (let i = 0; i < 4; i++) pictures.push(call(i), answer(i, [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'A'.repeat(PIC) } }]));
  for (let i = 0; i < 4; i++) copies.push(call(i), answer(i, 'a short answer', { file: { content: 'c'.repeat(COPY) } }));
  const readOf = (mm, x = {}) => drive(HC.walk([{ _normalizer: mm }], { facts: plainFacts(x), weigh: HW.recordWeight, home })).r;
  for (const [name, recs, big] of [['pictures', pictures, PIC], ['large tool copies', copies, COPY]]) {
    const mm = new MessageManager('cen-' + name.slice(0, 3)), fed = recs.reduce((n, r) => n + leaf(r), 0);
    await mm.convertHistoryAsync(recs, { budgetMs: 25 });
    const r = readOf(mm), held = mm.messages.reduce((n, m) => n + leaf(m), 0);
    ok(r.fed === fed && fed > 4 * big && r.held === held && held > 0 && held < 10000 && r.above.count === 0 && r.above.chars === 0 && r.pictures.count === 0, `(a) a conversation of ${name}: ${r.fed} characters were fed and its ${r.cards} cards hold ${r.held} — by the reference ${fed} and ${held}; nothing stands above the window (by the fed count ${Math.round((fed - KEEP) / MB)} M would)`);
  }
  const sentPic = [1, 2].map((i) => ({ type: 'user', uuid: 'pp' + i, message: { role: 'user', content: [{ type: 'text', text: 'look at this, ' + i }, { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'B'.repeat(PIC) } }] } }));
  const pm = new MessageManager('cen-sent'); await pm.convertHistoryAsync(sentPic, { budgetMs: 25 });
  const pr = readOf(pm), pHeld = pm.messages.reduce((n, m) => n + leaf(m), 0);
  ok(pr.held === pHeld && pr.held > 2 * PIC && J(pr.pictures) === J({ count: 2, chars: pHeld }), `(a) a picture a PERSON sends stands in its card, bytes and all: ${pr.pictures.count} cards hold ${pr.pictures.chars} characters, by the reference ${pHeld}`);

  // (a) THE CUT'S LINE over made-up lists: the card that reaches the window's size stands inside, every older one above
  const card = (x) => ({ role: 'assistant', status: 'complete', permission: null, taskInfo: null, content: [{ type: 'text', text: '' }], w: MB, ...x });
  const one = (list, x = {}, o = {}) => drive(HC.walk([{ _normalizer: { fedChars: 1, messages: list } }], { facts: plainFacts(x), weigh: (m) => m.w || 0, home, ...o })).r;
  const row = (ws) => ws.map((w, i) => card({ w: w * MB, id: 'v:u:' + i, srcLine: i }));
  const aboveOf = (ws) => { const r = one(row(ws)); return [r.above.cards, r.above.chars / MB, r.held / MB, r.due.count, r.marks.find((k) => k.keep === KEEP).chars / MB]; };
  ok(J(aboveOf([1, 1, 1, 1])) === '[0,0,4,0,0]' && J(aboveOf([1, 1, 1, 1, 1])) === '[1,1,5,0,1]' && J(aboveOf([2, 3, 3])) === '[1,2,8,0,2]' && J(aboveOf([1, 0.5, 9])) === '[2,1.5,10.5,1,1.5]' && J(aboveOf([])) === '[0,0,0,0,0]',
    '(a) four cards of 1 M are the window; a fifth stands above it; of 2, 3 and 3 the oldest stands above; one of 9 M is a window of its own; a cut is due only past 8 M; the table of other windows says the same of this one');

  // (a) A TURN LONGER THAN ONE ASK (主开发 r15262 (c)): a turn's end asks for its newest KEYS_MAX cards and the next walk begins past the
  // highest line, so the turn's first cards stay without one though the file holds them: said apart, and no reason to refuse a cut
  const LONG = 400, turnOfLong = Array.from({ length: LONG }, (_, i) => card({ w: 1, id: 'v:u:t' + i, ...(i >= LONG - CL.KEYS_MAX ? { srcLine: 100 + i } : {}) }));
  const longOf = (older) => one([...older, ...turnOfLong], {}, { window: { keep: 0, trimAt: 0 } }), lt0 = longOf(Array.from({ length: 10 }, (_, i) => card({ w: 1, id: 'v:u:o' + i, srcLine: i })));
  ok(CL.KEYS_MAX === 256 && J(lt0.unplaced) === J([{ kind: 'assistant/text', count: LONG - CL.KEYS_MAX, chars: LONG - CL.KEYS_MAX }]) && lt0.unaskedAll.count === 0 && lt0.noHomeAll.count === 0 && lt0.clear.count === 1,
    `(a) a turn of ${LONG} cards whose newest ${CL.KEYS_MAX} have a line: its first ${lt0.unplacedAll.count} stand between cards that have one, and nothing says that no file gives them back`);

  // (a) A CARD THE FILE HAS AT A LINE NOBODY CAN SAY (主开发 r17826): a cut stops at the oldest of them as at one that is owed, and it is said as a cause of its own. One whose record's line is known beside it is in no
  // table; a kind no row knows stops a cut too
  const CH = require('../src/card-homes.js'), nine = (planted) => Array.from({ length: 8 }, (_, i) => card({ id: 'v:u:' + i, srcLine: i, ...(planted[i] || {}) }));
  const peerCard = { id: 'v:s9', srcLine: null, role: 'user', originKind: 'peer-message' }, saysOf = (r) => [r.causes['no-line'], r.causes.waits, r.before, r.clear, r.lost, r.noHome].map((x) => (Array.isArray(x) ? x.map((k) => k.kind).join() : `${x.count}:${x.chars / MB}`));
  const lost1 = one(nine({ 2: peerCard })), both1 = one(nine({ 1: { permission: { requestId: 'q' } }, 3: peerCard })), odd1 = one(nine({ 2: { id: 'v:s8', srcLine: null, role: 'system', noticeKind: 'a-kind-of-tomorrow' } }));
  const beside = nine({ 2: peerCard }); CH.setRecordLine(beside[2], 1); const beside1 = one(beside);
  ok(J(saysOf(lost1)) === '["1:2","0:0","2:2","0:0","peer-message",""]' && J(saysOf(both1)) === '["1:1","1:3","1:1","0:0","peer-message",""]' && J(saysOf(odd1)) === '["1:2","0:0","2:2","0:0","a-kind-of-tomorrow",""]' && J(saysOf(beside1)) === '["0:0","0:0","4:4","1:4","",""]',
    '(a) a card whose record nobody can place holds back what stands from it on, by a word of its own and beside the owed ones; one whose record\'s line is known holds nothing', { lost1: saysOf(lost1), both1: saysOf(both1), odd1: saysOf(odd1), beside1: saysOf(beside1) });
  const HOMELY = require(M8.write('src/server/history-release.js', editAnchor(read('src/server/history-release.js'), "  if (stops && !CL.mayLearn(m)) return 'lost';\n", '', 'src/server/history-release.js'), 'homely')), said1 = one(nine({ 2: peerCard }), {}, { home: HOMELY.homeOf });
  ok(J(saysOf(said1)) === '["0:0","0:0","4:4","1:4","","peer-message"]', 'RED (the hub\'s card said to be no record\'s): the reading says a cut would let all of it go', saysOf(said1));
  const lostLine = HC.linesOf(HC.rowOf(lost1), 0)[2];
  ok(lostLine.includes('held back today by: a card nobody can place in the file 2 M in 1;') && lostLine.endsWith('; nobody can place it in the file, so a cut stops there: peer-message 1 (1 M)'), '(a) …and the journal says both', lostLine);

  // (a) A CARD FROM ABOVE THE PLACE ITS LIST BEGINS AT (`saidAbove`; 主开发 r18227, b): it knows a line, and the rows of the cards that leave have no place for it, so a cut stops there all the same
  const earlyOf = (r) => ['no-row', 'no-line'].map((k) => r.causes[k]).concat(r.before, r.clear).map((x) => `${x.count}:${x.chars / MB}`), above1 = { saidAbove: true }, early1 = one(nine({ 1: above1 })), early2 = one(nine({ 1: above1, 3: peerCard }));
  ok(J([earlyOf(early1), earlyOf(early2)]) === '[["1:3","0:0","1:1","0:0"],["1:3","1:1","1:1","0:0"]]', '(a) a card from above the place its list begins at holds back what stands from it on, by a word of its own, and beside a card nobody can place', [earlyOf(early1), earlyOf(early2)]);
  ok(HC.linesOf(HC.rowOf(early1), 0)[2].includes('held back today by: a card from above the place its list begins at 3 M in 1;'), '(a) …and the journal says it', HC.linesOf(HC.rowOf(early1), 0)[2]);
  const UNSAID = require(M8.write('src/history-census.js', editAnchor(read('src/history-census.js'), '    if (m.saidAbove === true) { one.early++; one.before = pair(); one.rowed = pair(); }\n', '', 'src/history-census.js'), 'unsaid-early'));
  const red1 = drive(UNSAID.walk([{ _normalizer: { fedChars: 1, messages: nine({ 1: above1 }) } }], { facts: plainFacts(), weigh: (m) => m.w || 0, home })).r;
  ok(J(earlyOf(red1)) === '["0:0","0:0","4:4","1:4"]', 'RED (not looked at, as it was): the reading says a cut would let all of it go', earlyOf(red1));

  // (b) WHAT A CARD IS OWED FOR: one word a card, the first that is true; its settled twin none; every chip state on one of the two lists
  const { QUEUE_STATES } = require('../src/queue-chips.js');
  const prop = (state) => card({ role: 'system', noticeKind: 'browser-proposal', content: [{ type: 'browser_proposal', id: 'bl-0a0b0c0d', state }] });
  const CASES = [['ask', card({ permission: { requestId: 'q1' } }), card({ permission: { requestId: 'q1', resolved: 'allow' } })], ['ask', card({ permission: { requestId: 'q2', resolved: 'allow', late: { state: 'waiting' } } }), card({ permission: { requestId: 'q2', stale: true } })],
    ['ask', card({ taskInfo: { status: 'running' }, helperAsks: [{ requestId: 'h1' }] }), card({ taskInfo: { status: 'completed' }, helperAsks: [{ requestId: 'h1', resolved: 'allowed' }] })], ['task', card({ taskInfo: { status: 'running' } }), card({ taskInfo: { status: 'completed' } })],
    ['task', card({ taskInfo: { status: 'finished', closedBy: 'level' } }), card({ taskInfo: { status: 'finished' } })], ['queue', card({ role: 'user', queueState: 'kept' }), card({ role: 'user', queueState: 'read' })],
    ['offer', card({ resetCredit: { id: 'o' } }), card({ resetCredit: { id: 'o', resolved: 'used' } })], ['offer', prop('open'), prop('rejected')], ['open', card({ status: 'pending' }), card({ status: 'error' })], ['open', card({ status: 'streaming' }), card({})]];
  const wrong = CASES.filter(([w, a, b]) => HC.owedOf(a) !== w || HC.owedOf(b) !== null);
  ok(!wrong.length && J(HC.OWED) === J(['ask', 'task', 'queue', 'offer', 'open']) && HC.owedOf(null) === null && new Set(CASES.map((c) => c[0])).size === HC.OWED.length, `(b) ${CASES.length} cards something still waits on, each by its word, and their settled twins by none${wrong.length ? ' — WRONG: ' + J(wrong) : ''}`);
  const chipsOf = (states) => { const all = [...HC.OPEN_CHIPS, ...HC.SETTLED_CHIPS]; return { none: states.filter((x) => !all.includes(x)), twice: all.filter((x, i) => all.indexOf(x) !== i), gone: all.filter((x) => !states.includes(x)) }; };
  ok(J(chipsOf(QUEUE_STATES)) === J({ none: [], twice: [], gone: [] }) && J(chipsOf([...QUEUE_STATES, 'planted']).none) === '["planted"]', `(b) every chip state a message can carry (${QUEUE_STATES.length}) is open or settled, once; RED (a new state): it is named`);

  // (c) THE RUNNING TURN ALONE, each harness by its own facts: the newest cards back to the one that opened the turn, by the real managers
  const web = (text, msgId) => ({ type: 'user', _fromWebui: true, msgId, message: { role: 'user', content: text } });
  const says = (id, text) => ({ type: 'assistant', uuid: 'u' + id, message: { id: 'msg_' + id, role: 'assistant', content: [{ type: 'text', text }] } });
  const tool = (id) => ({ type: 'assistant', uuid: 'u' + id, message: { id: 'msg_' + id, role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_' + id, name: 'Bash', input: { command: 'ls' } }] } });
  const ended = () => ({ type: 'result', subtype: 'success', result: 'done', is_error: false });
  const cx = (payload, type = 'response_item') => ({ timestamp: '2026-10-28T10:00:00.000Z', type, payload }), cxEv = (type, id) => cx({ type, turn_id: id }, 'event_msg');
  const cxUser = (t, extra = {}) => cx({ type: 'message', role: 'user', content: [{ type: 'input_text', text: t }], ...extra });
  const cxCall = (id) => cx({ type: 'function_call', name: 'exec_command', call_id: id, arguments: J({ cmd: 'ls' }) }), cxOut = (id) => cx({ type: 'function_call_output', call_id: id, output: 'ok' });
  const textOf = (m) => J(m.content) + J(m.toolCallId || '');
  const turnLeg = (mm, scene, opener, mod = HC) => {
    for (const r of scene) mm.processLive(r);
    const at = mm.messages.findIndex((m) => textOf(m).includes(opener)), r = drive(mod.walk([{ _normalizer: mm }], { facts: plainFacts({ live: true }), weigh: HW.recordWeight, home, window: { keep: 0, trimAt: 0 } })).r;
    return { at, cards: mm.messages.length, got: r.turn.chars, hand: at < 0 ? -1 : mm.messages.slice(at).reduce((n, m) => n + leaf(m), 0), whole: r.held };
  };
  const HELD = [web('one', 'w1'), says('a', 'working'), web('two, typed while it works', 'w2'), says('b', 'still working'), ended(), says('c', 'now the second one'), tool('t'), says('d', 'and on it goes')];   // a call between the two texts: the CLI never writes two messages' texts with nothing between (r8040), and the manager reads the second as the first one's next words
  const TYPED = [web('one', 'w1'), says('a', 'working'), ended(), web('go on', 'w2'), says('b', 'going on'), web('a word meanwhile', 'w3'), says('c', 'read it')];
  const CODEX = [cxEv('task_started', 'T1'), cxUser('triage the inbox', { webui_msg_id: 'w1' }), cxCall('c1'), cxOut('c1'), cxEv('task_complete', 'T1'), cxEv('task_started', 'T2'), cxUser('and the roadmap thread', { webui_queue_id: 'inh-2', webui_queue_via: 'drained' }), cxCall('c2'), cxOut('c2'), cxUser('look at the release thread', { webui_peer: { name: 'beta', body: 'look at the release thread', kind: 'peer' }, webui_queue_id: 'peer-2' }), cxCall('c3'), cxOut('c3')];
  const legs = [['claude: a held message opens its turn where the agent begins on it, not where it was typed', turnLeg(new MessageManager('cen-held'), HELD, 'now the second one')], ['claude: a message typed into the turn does not start it', turnLeg(new MessageManager('cen-typed'), TYPED, 'go on')], ['codex: a peer\'s message steered into the turn does not start it', turnLeg(new CodexMessageManager('cen-codex'), CODEX, 'and the roadmap thread')]];
  for (const [name, l] of legs) ok(l.at > 0 && l.got === l.hand && l.got < l.whole, `(c) ${name}: ${l.got} characters in ${l.cards - l.at} of ${l.cards} cards, by hand ${l.hand}`);
  const cenSrc = read('src/history-census.js');
  const NOOPEN = require(M8.write('src/history-census.js', editAnchor(cenSrc, 'if (one.inTurn && opensTurn(m, prev)) one.inTurn = false;', '', 'src/history-census.js'), 'noopen'));
  const no = turnLeg(new MessageManager('cen-noopen'), TYPED, 'go on', NOOPEN);
  ok(no.got === no.whole && no.got > no.hand, `RED (the turn's start not looked for): the whole conversation is said to be the running turn (${no.got}, by hand ${no.hand})`);
  // …and WHETHER a turn runs: the manager's own word, by each harness's real manager — nothing read since it was made (a restart inside a turn) is «not known», never «over»
  const { createMessageManager } = require('../src/normalizers.js'), acp = (kind, x = {}) => ({ type: 'acp', kind, promptId: 'p1', ...x }), fedWith = (mm, recs) => { for (const r of recs) mm.processLive(r); return mm; };
  const factsBy = (HR) => (mm, streaming = true) => { const f = HR.factsOf({ mode: 'chat', clients: new Map(), _shown: { by: new Set(), endAt: 1, startAt: 0 }, _isStreaming: streaming, _normalizer: mm }); return f.live ? (f.unsaid ? 'not known' : 'runs') : f.flagged ? 'over' : 'down'; };
  const turnWord = factsBy(HRC), START = acp('prompt_start', { blocks: 1 }), END = acp('prompt_end', { stopReason: 'end_turn', error: null });
  const TURNS = [['claude, nothing read', new MessageManager('ct1'), 'not known'], ['claude, an answer under way', fedWith(new MessageManager('ct2'), TYPED), 'runs'], ['claude, its result read', fedWith(new MessageManager('ct3'), [...TYPED, ended()]), 'over'],
    ['codex, nothing read', new CodexMessageManager('ct4'), 'not known'], ['codex, a turn begun', fedWith(new CodexMessageManager('ct5'), CODEX), 'runs'], ['codex, its end read', fedWith(new CodexMessageManager('ct6'), [...CODEX, cxEv('task_complete', 'T2')]), 'over'], ['codex, a turn that died, the running word down', fedWith(new CodexMessageManager('ct7'), CODEX), 'down', false],
    ['an ACP agent, nothing read', createMessageManager('opencode', 'ct8'), 'not known'], ['an ACP agent, a prompt begun', fedWith(createMessageManager('opencode', 'ct9'), [START]), 'runs'], ['an ACP agent, its end read', fedWith(createMessageManager('opencode', 'ct10'), [START, END]), 'over']];
  const badTurns = TURNS.filter(([, mm, want, streaming]) => turnWord(mm, streaming) !== want).map(([name, mm, want, streaming]) => `${name}: ${turnWord(mm, streaming)} for ${want}`);
  ok(!badTurns.length, `(c) whether a turn runs, ${TURNS.length} scenes over the real managers of claude, codex and an ACP agent${badTurns.length ? ' — WRONG: ' + badTurns.join(' · ') : ''}`);
  const NONO = require(M8.write('src/server/history-release.js', editAnchor(read('src/server/history-release.js'), 'if (mm && mm._turnLive === false && mm._turnNo === 0) return null;', '', 'src/server/history-release.js'), 'nono'));
  ok(factsBy(NONO)(createMessageManager('opencode', 'ct11')) === 'over', 'RED (the count of its turns not asked): an ACP agent\'s turn that runs across a restart of the hub is said to be over');

  // (d) THE WHOLE ROW over eight conversations, every figure written by hand (a card = 1 M, the window 4 M)
  const T = 1797900000000, MIN = 60000, SECRET = ['conv-9f1d', 'SECRET'].join('-'), TITLE = 'A Hidden Title';
  const HARN = { claude: { label: 'Claude Code', store: { ringReader: true, ringKeepsQueue: true } }, codex: { label: 'Codex', store: { ringReader: true } }, opencode: { label: 'OpenCode', store: { cardsOnlyHere: true } }, antigravity: { label: 'Antigravity CLI', store: { ringReader: true } }, shell: { label: 'Terminal', store: {} } };
  class Mm { static CARD_UUID = true; constructor(messages, x) { Object.assign(this, { fedChars: 2 * messages.length * MB, messages }, x); } }
  class Bare extends Mm { static CARD_UUID = false; }
  const away = (min) => ({ by: new Set(), endAt: T - min * MIN, startAt: 0 });
  const cardsOf = (n, planted = {}, lines = true) => Array.from({ length: n }, (_, i) => card({ id: 'v:u:' + i, ...(lines ? { srcLine: i } : {}), ...(planted[i] || {}) }));
  const conv = (messages, x = {}, mm = {}, Kind = Mm) => ({ mode: 'chat', name: TITLE, _historyLoaded: true, clients: new Map(), _shown: away(60), _normalizer: new Kind(messages, mm), ...x });
  const nowhere = { srcLine: null };
  // …and of the cards that left a list by a floor, those nothing gives back stand beside it: one here, beside a store's due, which is none of them
  const leftBeside = () => new Map([['v:s1', { id: 'v:s1', c: { type: require('../src/normalizers.js').KEPT_CARD, card: card({ id: 'v:s1', role: 'system' }) } }], ['gm:1', { id: 'gm:1', c: { type: 'group', card: card({}) } }]]);
  const scene = () => new Map([
    [SECRET, conv(cardsOf(14, { 0: { ...nowhere, role: 'system', status: 'error', content: [{ type: 'system_info', text: 'Error' }] }, 1: { ...nowhere, id: 'v:s5', role: 'user', queueState: 'undelivered' }, 2: nowhere, 3: { permission: { requestId: 'q' } }, 5: nowhere, 7: { ...nowhere, id: 'v:h:0a1b', uuid: '0a0b0c0d-0000-4000-8000-00000000c0de', role: 'user' } }), { _shown: { by: new Set(['a page']), endAt: 0, startAt: T } })],
    ['c-running', conv(cardsOf(8, { 2: { role: 'user', turnStart: true } }), { _isStreaming: true, _olderPageEpoch: 0, _floorWordless: { epoch: 0, at: T - 120 * MIN } }, { _turnLive: true })],
    ['c-asking', conv(cardsOf(6, { 3: { role: 'user', turnStart: true } }), { _isStreaming: true }, { _turnLive: true, pendingAsks: () => [{ id: 'q' }], _afloat: [{ id: 'x' }] })],
    ['c-recent', conv(cardsOf(5), { backend: 'codex', host: 'm1', _shown: away(1), _rewindOut: { id: 'r', at: Number.MAX_SAFE_INTEGER } }, {}, Bare)],
    ['c-flag', conv(cardsOf(9, { 0: { role: 'tool', taskInfo: { status: 'finished', closedBy: 'level' } } }, false), { _isStreaming: true }, { _turnLive: false, initsHeard: 7, initsCarded: 2 })],
    ['c-free', conv(cardsOf(20), { _floorWordless: { epoch: 7, at: T - 900 * MIN } /* another epoch's: over */, claudeSessionId: 'cen-tail-free', buffer: 'b'.repeat(2 * MB), _opRing: { bytes: 3 * MB }, _subNormalizers: new Map([['toolu_h', { messages: cardsOf(3) }]]), subagentBuffers: new Map([['toolu_h', [{ w: MB }, { w: MB }]]]) }, { olderDues: leftBeside() })],
    ['c-other', conv(cardsOf(5), { backend: 'opencode' }, {}, Bare)],
    ['c-small', conv(cardsOf(2), { backendSessionId: 'cen-tail-small', _isStreaming: true })],
    ['c-rebuild', conv(cardsOf(3), { _rebuildPromise: Promise.resolve() })],
    ['c-terminal', { mode: 'terminal', buffer: 'x' }],
  ]);
  const two = (count, chars) => ({ count, chars: chars * MB }), none = two(0, 0);
  const HAND = { at: T, ms: 0, turns: 1, slice: 0, count: 8, left: 0, moved: 1, trimAt: 8 * MB, keep: KEEP, marks: [{ keep: 2 * MB, ...two(7, 53) }, { keep: 4 * MB, ...two(7, 39) }, { keep: 8 * MB, ...two(3, 19) }, { keep: 16 * MB, ...two(1, 4) }],
    fed: 138 * MB, held: 69 * MB, cards: 69, pictures: none, above: { ...two(7, 39), cards: 39 }, due: two(3, 31), holds: { shown: two(1, 10), running: two(1, 4), asking: two(1, 2), recent: two(1, 1), flag: two(1, 5), free: two(1, 16), other: two(1, 1) },
    flagged: two(1, 9), flagOnly: two(1, 9), unsaid: two(1, 2), turn: two(1, 2), owed: { ask: 1, task: 1, queue: 1, offer: 0, open: 0, chars: 3 * MB, presumed: 1 }, before: two(25, 25),
    causes: { agent: two(2, 2), paired: two(1, 1), 'old-page': two(1, 4), rewind: two(1, 1), afloat: two(1, 2), waits: two(2, 14), turn: two(1, 2), 'no-line': none, 'no-row': none }, clear: two(1, 16), wordless: two(1, 4), wordlessAt: T - 120 * MIN,
    noHome: [{ kind: 'result-line', ...two(1, 1) }, { kind: 'user/undelivered', ...two(1, 1) }], noHomeAll: two(2, 2), unplaced: [{ kind: 'assistant/text', ...two(1, 1) }], unplacedAll: two(1, 1),
    unasked: [{ kind: 'assistant/text', ...two(5, 5) }, { kind: 'tool', ...two(1, 1) }, { kind: 'user/text', ...two(1, 1) }], unaskedAll: two(7, 7), lost: [], lostAll: none,
    by: [{ label: 'Claude Code', count: 6, fed: 118 * MB, held: 59 * MB, above: 37 * MB }, { label: 'Codex', count: 1, fed: 10 * MB, held: 5 * MB, above: 1 * MB }, { label: 'OpenCode', count: 1, fed: 10 * MB, held: 5 * MB, above: 1 * MB }],
    firsts: { heard: 7, carded: 2 }, views: two(1, 3), records: two(1, 2), tails: two(2, 15), tailsAbove: two(1, 10), frames: two(1, 3), framesAway: two(1, 3), rings: two(1, 2), parsed: none, kept: two(1, 1) };
  const still = { clock: () => 0, weigh: (m) => (m && m.w) || 0 };
  const wired = (HR) => { HR.setNow(() => T); HR.wire({ harnessOf: (b) => HARN[b], serverSetting: () => undefined }); return HR; };
  const differ = (got, want) => Object.keys({ ...got, ...want }).filter((k) => !alike(got[k], want[k])).map((k) => `${k}: ${J(got[k])} for ${J(want[k])}`).join(' · ');
  SS.jsonlCacheTestPut('cen-tail-free', 10 * MB); SS.jsonlCacheTestPut('cen-tail-small', 5 * MB);
  try {
    wired(HRC);
    ok(HRC.census([]).window === null, '(d) before the first walk the census row says there is no reading');
    const got = await HRC.reading(scene().values(), still);   // an iterator, as the hub hands it
    ok(alike(got, HAND), `(d) the row over eight conversations and one being rebuilt, each figure by hand: ${HAND.held / MB} M held of ${HAND.fed / MB} M fed, ${HAND.above.chars / MB} M above the window by the word that holds each conversation, what a cut would meet, what stands beside the cards${alike(got, HAND) ? '' : ' — DIFFERS: ' + differ(got, HAND)}`);
    ok(HRC.census(scene().values()).window === got && HRC.census([]).chars === 0, '(d) the census row carries the last answer');
    const relSrc = read('src/server/history-release.js');
    const NOFLAG = wired(require(M8.write('src/server/history-release.js', editAnchor(relSrc, "return runWord(s) && barStill(s) === null ? 'flag' : 'other';", "return 'other';", 'src/server/history-release.js'), 'noflag')));
    const nf = await NOFLAG.reading(scene().values(), still);
    ok(nf.holds.flag.count === 0 && nf.holds.other.count === 2 && nf.flagOnly.count === 0, `RED (the running word not set aside): the conversation it alone holds is counted as «other» (${nf.holds.other.count})`);
    const FEDS = require(M8.write('src/history-census.js', editAnchor(cenSrc, "  one.held += w; one.cards++;\n", "  one.held += w * 2; one.cards++;\n", 'src/history-census.js'), 'feds'));
    const fr = drive(FEDS.walk(scene().values(), { ...still, facts: HRC.factsOf, home, at: T })).r;
    ok(fr.above.chars > HAND.above.chars && fr.held === HAND.fed, `RED (weighed as fed, twice what the cards hold): ${fr.above.chars / MB} M would be said to stand above the window, not ${HAND.above.chars / MB} M`);
    const ringS = { backend: 'claude', mode: 'chat', cwd: '/nowhere', buffer: J({ type: 'system', subtype: 'status' }) + '\n{"half' };
    const before = SS.ringParsedChars(ringS); new SS.SessionMessages(ringS, 'cen-ring', { ringOnly: true }).raw();
    ok(before === 0 && SS.ringParsedChars(ringS) === ringS.buffer.indexOf('\n') + 1 && SS.jsonlTailBytes('cen-tail-free') === 10 * MB && SS.jsonlTailBytes('no-such') === 0, `(d) a ring's parsed copy is known by the characters it stands for (${SS.ringParsedChars(ringS)}: whole lines only), a parsed tail by its bytes`);

    // (e) NEVER A WHOLE LIST ON ONE TURN: judged by the cards looked at between two turns of the loop, and by a clock that moves a card at a time
    let looked = 0;
    const list = (n) => new Proxy(Array.from({ length: n }, (_, i) => card({ id: 'v:u:' + i, srcLine: i, w: 100 })), { get(t, k) { if (typeof k === 'string' && /^\d+$/.test(k)) looked++; return t[k]; } });
    const big = (n = 75000) => ({ mode: 'chat', _normalizer: new Mm(list(n), {}) });
    const slices = async (HR, sessions, o) => {
      let last = looked = 0, done = false; const per = [];
      const tick = () => { per.push(looked - last); last = looked; if (!done) setImmediate(tick); };
      setImmediate(tick);
      const r = await HR.reading(sessions, { weigh: (m) => m.w, ...o }); done = true; per.push(looked - last);
      return { r, most: Math.max(...per), all: looked };
    };
    const LOOKS = 2;   // a card is read as itself and as the one before the next
    const s1 = await slices(HRC, [big(), big(500)], { clock: () => 0 });
    ok(s1.r.cards === 75500 && s1.r.turns === 76 && s1.most <= 1000 * LOOKS && s1.all <= 75500 * LOOKS, `(e) 75 500 cards in ${s1.r.turns} turns of the loop, at most ${s1.most / LOOKS} on one`);
    const s0 = await slices(HRC, [big(), big(500)], { clock: () => 0, perTurn: Infinity });
    ok(s0.r.turns === 1 && s0.most >= 75500, `RED (no share of cards): ${s0.r.cards} cards on one turn of the loop`);
    let t = 0; const slow = { clock: () => t, weigh: (m) => { t += 0.5; return m.w; } };
    const s2 = await slices(HRC, [big(3000)], slow);
    ok(s2.r.slice <= 8.5 && s2.r.turns >= 3000 / 17 && s2.r.cards === 3000 && s2.r.left === 0, `(e) heavy cards, half a millisecond each: no slice past ${s2.r.slice} ms (${s2.r.turns} turns)`);
    t = 0; const s3 = await slices(HRC, [big(3000)], { ...slow, sliceMs: Infinity });
    ok(s3.r.slice >= 500, `RED (no bound on a slice's time): ${s3.r.slice} ms on one turn`);
    const real = await slices(HRC, [big()], { weigh: HW.recordWeight });
    ok(real.r.cards === 75000 && real.r.slice > 0, `(e) the same 75 000 cards by the machine's own clock: the longest slice ${real.r.slice.toFixed(1)} ms, ${real.r.ms.toFixed(0)} ms in all (said, not judged)`);
    const WHOLE_MS = 100;   // the walk's whole time in these two scenes, on their own clock
    t = 0; const lt = await slices(HRC, [big(3000), big(400), big(300)], { ...slow, maxMs: WHOLE_MS });
    ok(lt.r.left === 3 && lt.r.count === 0 && lt.r.cards === 0 && lt.r.ms < 1.2 * WHOLE_MS, `(e) past its whole time the walk stops, and the conversations it did not finish are said (${lt.r.left})`);
    t = 0; const helped = { mode: 'chat', _normalizer: new Mm(list(100), {}), subagentBuffers: new Map([['toolu_a', list(20)], ['toolu_b', list(3000)]]) };
    const lh = await slices(HRC, [helped, big(10)], { ...slow, maxMs: WHOLE_MS });
    ok(lh.r.left === 2 && lh.r.count === 0 && lh.r.cards === 0 && lh.r.records.count === 0 && lh.r.ms < 1.2 * WHOLE_MS, `(e) a conversation whose time runs out inside a helper's records is among the ones not finished (${lh.r.left}), and none of its figures is counted`);
    const swapped = big(3000); setImmediate(() => { swapped._normalizer = new Mm([], {}); });
    const began = big(2000); setImmediate(() => { began._rebuildPromise = Promise.resolve(); });
    const mv = await HRC.reading([swapped, began, big(500)], { clock: () => 0, weigh: (m) => m.w });
    ok(mv.moved === 2 && mv.count === 1 && mv.cards === 500 && mv.left === 0, `(e) a conversation rebuilt between two turns, and one whose rebuild has begun, are left out and said (${mv.moved}); the next one is read`);
    const twice = [HRC.reading([big(2500)], { clock: () => 0 }), HRC.reading([big(10)], { clock: () => 0 })];
    ok(twice[0] === twice[1] && (await twice[1]).cards === 2500, '(e) a walk asked while one goes joins it');
    const kept = HRC.census([]).window, endedW = HRC.reading([big()], { clock: () => 0 }); HRC.stop();
    ok(await endedW === kept && HRC.census([]).window === kept, '(e) the hub\'s stop ends the walk between two turns; the answer before it stands');
    HRC.resetStop();
    const told = [], odd = { clock: () => 0, weigh() { throw new Error('an odd card'); } }; HRC.setJournal((l) => told.push(l));
    const f1 = await HRC.reading([big(5)], odd), f2 = await HRC.reading([big(5)], odd); HRC.setJournal(null);
    ok(f1 === kept && f2 === kept && told.length === 1 && told[0].includes('the reading over the cards failed') && told[0].includes('an error') && !told[0].includes('an odd card'), `(e) a walk that fails keeps the answer before it and says so once, never by the error's own words (${told.length} line for two)`);

    // (f) THE SAMPLER: the walk after every tenth census, never awaited and outside its timed part; figures alone; the journal's words
    await HRC.reading(scene().values(), still);
    let ms = 0, k = 0; const asked = [], lines = [], hung = [];
    const smp8 = SAMPLER.create({ readMainMemory: () => main, readSmapsText: () => null, ask: () => [], now: () => T + 3 * MIN, hr: () => ms, hourEvery: 6, log: { log: (l) => lines.push(l), warn() { } },
      histories: () => { const r = HRC.census(scene().values()); return { ...r, window: { ...r.window, names: [SECRET], by: [...r.window.by, { label: 'A new agent', held: 1, id: SECRET }], noHome: [...r.window.noHome, { kind: TITLE, count: 1, chars: 1 }] } }; },
      cards: () => { asked.push(k); ms += 1000; return new Promise(() => { hung.push(1); }); } });
    let c8 = null, spent = 0;
    for (k = 0; k < 22; k++) { c8 = await smp8.sample(); spent += c8.loopMs; await new Promise((r) => setImmediate(r)); }
    ok(J(asked) === '[10,20]' && hung.length === 2 && spent === 0 && c8.histories.window.cards === 69, `(f) twenty-two censuses start the walk twice (${J(asked)}); a walk that never ends holds none of them, and its time is not in what they say they held the loop; the last answer rides the row`);
    ok(!J(c8.histories).includes(SECRET) && !J(c8.histories).includes(TITLE) && !('names' in c8.histories.window) && c8.histories.window.noHome[2].kind === 'other' && !lines.some((l) => l.includes(SECRET) || l.includes(TITLE)), '(f) no conversation\'s name or id in the row or the lines, even one handed in');
    const WANT = ['[memory] cards: 8 conversations hold 69 M characters in 69 cards (138 M were fed to them; 0 M in 0 cards with a person\'s picture); the program\'s first record heard 7 times, 2 cards made of it; Claude Code 59 M held, 118 M fed, 37 M above the window; Codex 5 M held, 10 M fed, 1 M above the window; OpenCode 5 M held, 10 M fed, 1 M above the window; whole conversations whose running word stands though the turn is over: 9 M in 1, of them held by nothing else: 9 M in 1; whose turn\'s end was never read: 2 M in 1; counted 3 min before in 1 loop turn, the longest 0 ms; not counted: 0 left, 1 moved',
      '[memory] above a window of the newest 4 M: 39 M in 7 conversations, 39 cards; shown 10 M in 1, asking 2 M in 1, a turn running 4 M in 1, just left or never shown 1 M in 1, held by the running word alone though the turn is over 5 M in 1, may go now 16 M in 1, held otherwise 1 M in 1; past 8 M held: 31 M in 3; in a running turn: 2 M in 1; other windows: 2 M leaves 53 M in 7, 4 M leaves 39 M in 7, 8 M leaves 19 M in 3, 16 M leaves 4 M in 1',
      '[memory] a cut there stops at the oldest card something waits on, 3 such cards (ask 1, task 1, queue 1, offer 0, open 0; 1 presumed ended; 3 M), and would let go 25 M; held back today by: its agent keeps no file lines 2 M in 2, on a paired machine 1 M in 1, an older page 4 M in 1, a rewind out 1 M in 1, an unread message 2 M in 1, a card something waits on 14 M in 2, the running turn itself 2 M in 1; for none of these: 16 M in 1; held by a page that cannot read about a floor: 4 M in 1, the oldest for 123 min; cards no file line can come for: result-line 1 (1 M), user/undelivered 1 (1 M); between cards that have a line, none placed, the file may hold it: assistant/text 1 (1 M); no line asked for yet, the file may hold it: assistant/text 5 (5 M), tool 1 (1 M), user/text 1 (1 M)',
      '[memory] beside the cards: parsed file tails 15 MB in 2 (10 MB in 1 above the window); sent frames 3 M in 1 (3 M in 1 on no page); output rings of the chats 2 M in 1, their parsed copies of 0 M in 0; helpers\' views 3 M in 1, their records 2 M in 1; cards that left a list and that nothing gives back 1 M in 1'];
    const words = HC.linesOf(HC.rowOf(HAND), T + 3 * MIN), off = words.findIndex((l, i) => l !== WANT[i]);
    ok(words.length === 4 && off < 0, `(f) the journal's four lines, word for word${off < 0 ? '' : ` — line ${off + 1}: «${words[off]}»`}`);
    const hours = lines.filter((l) => /census, up/.test(l)), cardLines = lines.filter((l) => l.startsWith('[memory] cards: '));
    ok(hours.length === 3 && cardLines.length === 3 && lines.length === 15 && J(HC.linesOf(null, T)) === '[]' && HC.rowOf(null) === null, `(f) they follow the hourly census line (${hours.length} hours, ${lines.length} lines), and a census with no reading says nothing of it`);
    const many = one(Array.from({ length: 40 }, (_, i) => card({ id: 'v:s' + i, role: 'system', noticeKind: 'kind-' + i, w: i < 4 ? 4 * MB : i })).reverse(), {}, { window: { keep: 1, trimAt: 1 }, home: () => 'hub' });
    ok(many.noHome.length === HC.KINDS_MAX && many.noHome[HC.KINDS_MAX - 1].kind === 'other' && many.noHome.reduce((n, x) => n + x.count, 0) === many.noHomeAll.count, `(f) a table names ${HC.KINDS_MAX - 1} kinds at most, the rest summed: every card is still counted (${many.noHomeAll.count})`);
    ok(gateOf(/cards: \(\) => require\('\.\/src\/server\/history-release\.js'\)\.reading\(activeSessions\.values\(\)\)/.test(read('server.js'))), '(f) server.js hands the sampler the walk over the live conversations');
  } finally { HRC.wire(null); HRC.setNow(null); HRC.resetStop(); SS.jsonlCacheClear(); }
}

console.log(`\n${fail ? 'FAILED' : 'ALL PASS'} (${pass}${fail ? `, ${fail} failed` : ''})`);
process.exit(fail ? 1 : 0);
