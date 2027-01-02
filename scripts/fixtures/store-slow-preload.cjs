'use strict';
// scripts/test-store-slow-storage.mjs's witness inside the scratch hub (a preload — `node -r` — never product code): on
// the MAIN thread only, every synchronous fs call a store write makes is timed and attributed to its SITE (the first frame
// of the hub's own code past the product's own fs wrappers); the loop's beat gaps ≥ 100 ms are kept with their wall time;
// the boot's first loop turn (performance.nodeTiming.loopStart) is said. The file STORE_SLOW_OUT/slow-<tag>-<pid>.json is
// rewritten every second (its own, unwrapped write — no rename, never delayed by the stand-in).
const fs = require('fs'), path = require('path');
const OUT = process.env.STORE_SLOW_OUT, TAG = process.env.STORE_SLOW_TAG, TREE = process.env.STORE_SLOW_TREE || '';
if (OUT && TAG && require('worker_threads').isMainThread) {
  const { performance } = require('perf_hooks');
  const loadedAt = Date.now();
  const orig = {}; for (const k of ['renameSync', 'writeFileSync', 'writeSync', 'openSync', 'fsyncSync', 'fdatasyncSync', 'closeSync', 'mkdirSync', 'truncateSync', 'ftruncateSync']) orig[k] = fs[k];
  const now = () => Number(process.hrtime.bigint()) / 1e6;
  const sites = new Map(), calls = [], fdPath = new Map(), gaps = [];
  let lastBeat = now(), loopStartAt = null;
  const SKIP = /node:|store-slow-preload|loop-blame\.js|sync-fs-witness\.js|run-reads\.js|timed-sync\.js|store-timing\.js|safe-fs\.js|fs-canary\.js/;
  const siteOf = () => { const lim = Error.stackTraceLimit; Error.stackTraceLimit = 40; const st = new Error().stack.split('\n').slice(3); Error.stackTraceLimit = lim;
    for (const l of st) { if (SKIP.test(l)) continue; const m = /\((\/.*):(\d+):\d+\)$/.exec(l) || /at (\/.*):(\d+):\d+$/.exec(l); if (m) return m[1].replace(TREE + '/', '') + ':' + m[2]; } return '?'; };
  const rel = (p) => String(p).replace(TREE + '/', '');
  const note = (fn, t0, ms, file) => { const s = siteOf(); const k = `${s} ${fn}`; let r = sites.get(k); if (!r) { r = { site: s, fn, n: 0, total: 0, max: 0, files: {} }; sites.set(k, r); }
    r.n++; r.total += ms; r.max = Math.max(r.max, ms); if (file) r.files[file] = (r.files[file] || 0) + 1;
    if (ms >= 50) { calls.push({ at: Date.now() - ms, ms: +ms.toFixed(1), site: s, fn, file }); if (calls.length > 3000) calls.shift(); } };
  const timed = (fn, file, f) => { const t0 = now(); try { return f(); } finally { if (file !== null) note(fn, t0, now() - t0, file); } };
  // an open to write, whatever its flags are written as: a word with w, a or a plus («r+» opens to write too), or a number that holds a write bit (O_WRONLY | O_CREAT | O_EXCL, the private files' own form)
  const WRITE_BITS = fs.constants.O_WRONLY | fs.constants.O_RDWR | fs.constants.O_CREAT | fs.constants.O_TRUNC | fs.constants.O_APPEND;
  const toWrite = (flags) => (typeof flags === 'number' ? (flags & WRITE_BITS) !== 0 : typeof flags === 'string' && /[wa+]/.test(flags));
  fs.openSync = function (p, flags, ...a) { const w = toWrite(flags); return timed('openSync', w ? rel(p) : null, () => { const fd = orig.openSync.call(fs, p, flags, ...a); if (w) fdPath.set(fd, rel(p)); return fd; }); };
  fs.writeSync = function (fd, ...a) { return timed('writeSync', fdPath.has(fd) ? fdPath.get(fd) : null, () => orig.writeSync.call(fs, fd, ...a)); };
  fs.closeSync = function (fd) { const p = fdPath.get(fd); fdPath.delete(fd); return timed('closeSync', p == null ? null : p, () => orig.closeSync.call(fs, fd)); };
  fs.writeFileSync = function (p, ...a) { return timed('writeFileSync', typeof p === 'string' ? rel(p) : null, () => orig.writeFileSync.call(fs, p, ...a)); };
  fs.fsyncSync = function (fd) { return timed('fsyncSync', fdPath.get(fd) || 'fd', () => orig.fsyncSync.call(fs, fd)); };
  fs.fdatasyncSync = function (fd) { return timed('fdatasyncSync', fdPath.get(fd) || 'fd', () => orig.fdatasyncSync.call(fs, fd)); };
  fs.renameSync = function (a, b) { return timed('renameSync', rel(b), () => orig.renameSync.call(fs, a, b)); };
  // channel-store-off-loop (commit 1): a directory made and a file truncated are timed too (the field's 75 s were an account
  // directory's mkdir; the poll-stamps journal's fold is a truncate) — timed, never delayed here (strace delays)
  fs.mkdirSync = function (p, ...a) { return timed('mkdirSync', typeof p === 'string' ? rel(p) : null, () => orig.mkdirSync.call(fs, p, ...a)); };
  fs.truncateSync = function (p, ...a) { return timed('truncateSync', typeof p === 'string' ? rel(p) : null, () => orig.truncateSync.call(fs, p, ...a)); };
  fs.ftruncateSync = function (fd, ...a) { return timed('ftruncateSync', fdPath.get(fd) || 'fd', () => orig.ftruncateSync.call(fs, fd, ...a)); };
  setInterval(() => { const t = now(); const g = t - lastBeat; lastBeat = t; if (loopStartAt === null && performance.nodeTiming.loopStart > 0) loopStartAt = performance.timeOrigin + performance.nodeTiming.loopStart; if (g >= 100) { gaps.push({ end: Date.now(), ms: Math.round(g) }); if (gaps.length > 3000) gaps.shift(); } }, 10);
  // round 2 (law C): the store writer's OWN per-file numbers (writes, bytes) — the hub's module when it has loaded one
  const writerStats = () => { try { const k = Object.keys(require.cache).find((x) => x.endsWith('/src/store-writer.js')); const m = k && require.cache[k].exports; if (!m || typeof m.storeWriter !== 'function') return null;
    return m.storeWriter().stats().map((r) => ({ name: r.name, file: rel(r.file), writes: r.writes, bytesWritten: r.bytesWritten, lastMs: r.lastMs, maxMs: r.maxMs, failures: r.failures,
      maxAgeMs: r.maxAgeMs, oldestAgeMs: r.oldestAgeMs, gapMs: r.gapMs, urgent: !!r.urgent, dirty: !!r.dirty, inflight: !!r.inflight, later: !!r.later, lane: r.lane || null, appends: !!r.appends })); } catch { return null; } };   // round 3: the MEASURED ages; r5897: the order's facts
  // r5897: A SERIES — each second's writer rows (only the stores dirty, in flight or written since the last second), bounded to its last
  // 600: the order is placed by the writer's own record at each second, never by one dump taken at the end
  const series = []; let lastW = new Map();
  const seriesTick = (rows) => { if (!rows) return; const t = Date.now(), pick = rows.filter((r) => r.dirty || r.inflight || (lastW.get(r.file) || 0) !== r.writes); lastW = new Map(rows.map((r) => [r.file, r.writes])); if (pick.length) { series.push({ at: t, rows: pick.map((r) => ({ f: r.file, w: r.writes, d: r.dirty ? 1 : 0, u: r.urgent ? 1 : 0, l: r.later ? 1 : 0, i: r.inflight ? 1 : 0, lane: r.lane, ap: r.appends ? 1 : 0 })) }); if (series.length > 600) series.shift(); } };
  const dump = () => { try { const ws = writerStats(); seriesTick(ws); orig.writeFileSync.call(fs, path.join(OUT, `slow-${TAG}-${process.pid}.json`), JSON.stringify({ at: Date.now(), timeOrigin: performance.timeOrigin, loadedAt, loopStartAt, writer: ws, series, gaps, calls, sites: [...sites.values()].map((r) => ({ ...r, total: +r.total.toFixed(1), max: +r.max.toFixed(1) })) })); } catch { } };
  // r11282 (the 2.369.441 cut's row 3014): the dump's period is a knob — a scene that waits by the writer's record reads it every 100 ms
  setInterval(dump, Math.max(50, +(process.env.STORE_SLOW_DUMP_MS || 1000))).unref(); process.on('exit', dump);
  // round 3 (law 2): THE CRASH PATH on demand — the suite writes STORE_SLOW_CRASH_FILE; the hub throws out of a callback and
  // the server's own uncaughtException handler runs (its order, its bound)
  const CRASH = process.env.STORE_SLOW_CRASH_FILE;
  // 主开发 r20211: …AT WHAT THE WRITER SAYS, where the file names it ({ file, owed, rests }): the crash comes in the very turn in which that store's append is in flight with more of it owed behind (or with nothing, and, `rests`, another store that has nothing under way), and never a
  // moment later, when the order may have moved. `<file>.armed` stands while it waits for that; the file taken away disarms it
  let armed = null;
  const crash = () => { fs.unlinkSync(CRASH); calls.push({ at: Date.now(), ms: 0, site: 'crash-trigger', fn: 'throw', file: null }); dump(); setImmediate(() => { throw new Error('store-slow-storage: the crash path, on purpose'); }); };
  if (CRASH) setInterval(() => { try {
    if (!fs.existsSync(CRASH)) { if (armed) { armed = null; fs.unlinkSync(CRASH + '.armed'); } return; }
    if (!armed) { const w = JSON.parse(fs.readFileSync(CRASH, 'utf8')); if (!w || !w.file) { crash(); return; } armed = w; orig.writeFileSync.call(fs, CRASH + '.armed', '1'); }
    const of = (f) => (writerStats() || []).find((x) => x.file.endsWith(f)), r = of(armed.file), o = armed.rests ? of(armed.rests) : null; if (r && r.inflight && r.lane === 'A' && r.dirty === (armed.owed === true) && !(o && (o.inflight || o.dirty))) { armed = null; crash(); }
  } catch { } }, 10).unref();
}
