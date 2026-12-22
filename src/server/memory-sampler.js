'use strict';
// memory-sampler.js — the server's own memory census every 60 s (lane server-memory-census, B-9428 step (c)): the main
// isolate (process.memoryUsage + v8 heap statistics), EVERY live worker isolate (src/worker-memory.js askMemory — an
// unanswered worker is unknown after 2 s, never waited on) and /proc/self/smaps_rollup (an async read; absent off Linux
// ⇒ null), folded by the PURE src/memory-census.js. Telemetry: srv-worker-heap-mb / srv-external-mb / srv-native-mb on
// every 5th sample (the srv-rss-mb cadence) + ONE srv-mem-census event on every 10th; the first sample (at listen)
// logs ONE `[memory] boot census:` journal line. GET /api/sysinfo carries latest() for the System window.
// A census, not a guard — nothing here acts on a number.
// Lane hub-loop-stalls (a hub's memory grew six times over a day, on no record): the SAME census line every `hourEvery`
// samples (an hour) with what the census itself held the loop (its synchronous part: the heap statistics, the caches'
// sizes, the fold — measured, said in the line), and ONE line an hour while heap used is past 80 % of the heap's limit.
const fsp = require('fs').promises;
const v8 = require('v8');
const { memoryCensus, parseSmapsRollup, censusMetrics, censusEvent, bootLine, hourLine, heapHighLine } = require('../memory-census.js');
const { askMemory } = require('../worker-memory.js');
const { rowOf: windowRow, linesOf: windowLines } = require('../history-census.js'); // PURE: E8 cut (ii) unit 1, the reading above a window of cards

function readMain() {
  const mu = process.memoryUsage();
  const hs = v8.getHeapStatistics();
  return { rss: mu.rss, heapTotal: mu.heapTotal, heapUsed: mu.heapUsed, external: mu.external, arrayBuffers: mu.arrayBuffers,
    physical: hs.total_physical_size, malloced: hs.malloced_memory, peakMalloced: hs.peak_malloced_memory, heapLimit: hs.heap_size_limit };
}
const readSmaps = () => (process.platform === 'linux' ? fsp.readFile('/proc/self/smaps_rollup', 'utf8') : Promise.resolve(null));

function create({ record = () => {}, log = console, intervalMs = 60000, metricEvery = 5, eventEvery = 10, askTimeoutMs = 2000,
  readMainMemory = readMain, readSmapsText = readSmaps, ask = (o) => askMemory(undefined, o), now = () => Date.now(),
  timers = { setInterval, clearInterval }, caches = () => [], enforce = () => null, hourEvery = 60, hr = () => Number(process.hrtime.bigint()) / 1e6, uptimeH = () => process.uptime() / 3600,
  histories = () => null, cards = () => null, onReading = null } = {}) { // `cards` (主开发 r15240): the walk over the cards' own characters (src/server/history-release.js reading), started every `eventEvery`th census and never awaited, never in loopMs: it goes on a slice a loop turn, and its last answer rides histories()
  // 主开发 r7044: the loaded histories' weight (src/history-weight.js historyCensus) — its fold timed in loopMs; onReading (主开发 r12252): the main isolate's figures handed on after each census (src/server/hub-memory.js)
  let latest = null, n = 0, busy = null, timer = null, booted = false, highSaidAt = -Infinity;

  /** One census. A sample still running is joined, never doubled. Never rejects. */
  function sample() {
    if (busy) return busy;
    busy = (async () => {
      const t0 = now();
      let main = {}, loopMs = 0, h0 = hr();
      try { main = readMainMemory(); } catch { }
      loopMs += hr() - h0;
      const [text, workers] = await Promise.all([
        Promise.resolve().then(readSmapsText).catch(() => null),
        Promise.resolve().then(() => ask({ timeoutMs: askTimeoutMs })).catch(() => []),
      ]);
      h0 = hr();
      // B-360d (A) (主开发 r1358): every ceiling the census states is ENFORCED at its tick — the caches' idle trims (a cache drop),
      // timed with the census's own synchronous part (loopMs)
      let enforced = null; try { enforced = enforce(); } catch { }
      let rows = []; try { rows = caches() || []; } catch { } // the bounded caches by name (B-9428)
      let hist = null; try { hist = histories(); } catch { } // r7044: O(conversations), one number a manager — inside the census's own loopMs
      const c = memoryCensus({ main, workers, smaps: parseSmapsRollup(text), at: now(), caches: rows, histories: hist });
      if (c.histories && hist.window) c.histories.window = windowRow(hist.window);   // the reading's figures alone (r15227)
      loopMs += hr() - h0;
      c.tookMs = now() - t0;
      c.loopMs = loopMs;   // what this census held the loop (its synchronous parts)
      if (enforced) c.enforced = enforced;   // B-360d (A): what the tick's trims dropped, and in how long
      latest = c;
      const k = n++;
      try {
        if (k % metricEvery === 0) for (const r of censusMetrics(c)) record({ kind: 'metric', ...r });
        if (k % eventEvery === 0) record(censusEvent(c));
      } catch { }
      try {
        if (k > 0 && k % hourEvery === 0) { log.log?.(hourLine(c, Math.round(uptimeH() * 10) / 10, c.loopMs)); windowLines(c.histories && c.histories.window, c.at).forEach((line) => log.log?.(line)); }
        const high = heapHighLine(main.heapUsed, main.heapLimit);
        if (high && now() - highSaidAt >= 3600000) { highSaidAt = now(); log.warn?.(high); }
      } catch { }
      if (typeof onReading === 'function') { try { onReading(main); } catch { } }   // 主开发 r12252: the hub's own memory said to a person (src/server/hub-memory.js) — after the census, never inside its timed part
      if (k > 0 && k % eventEvery === 0) Promise.resolve().then(cards).catch(() => { });   // the walk over the cards: after the census, not awaited (a walk still going is joined by its own maker)
      return c;
    })().finally(() => { busy = null; });
    return busy;
  }

  function start() {
    if (timer) return api;
    sample().then((c) => { if (!booted) { booted = true; log.log?.(bootLine(c)); } }, () => { });
    timer = timers.setInterval(() => { sample().catch(() => { }); }, intervalMs);
    timer?.unref?.();
    return api;
  }
  function stop() { if (timer) timers.clearInterval(timer); timer = null; }

  const api = { start, stop, sample, latest: () => latest };
  return api;
}

module.exports = { create };
