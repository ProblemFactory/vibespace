#!/usr/bin/env node
// test-usage-shape-sample-measure — A MEASUREMENT (record 3128's named hole, lane hub-loop-stalls, 主开发 r8892 (4) / r8906: «the
// measure first»): what a paired machine's usage batch holds the hub's main loop for, when its month's shard is 64 MB or more. A
// stand-in on the test machine's DISK (/var/tmp, removed at every exit and signal): ONE month shard of about 80 MB in the shape of
// a paired machine's rows (`h:` request ids, a fifth of them written twice — in shape: under twice), the rows the release's ingest
// writes. THE DELAY IS PLACED IN THIS PROCESS (no mount): every open of the shard and every read of it is held a STATED time — a
// synchronous one blocks this thread exactly as a slow disk would (Atomics.wait: no CPU spent), an asynchronous one waits on its
// own promise — and each is counted, by road (synchronous on the loop, or not).
//   1. the stand-in: rows, bytes, the share repeated
//   2. A FIRST BATCH AFTER A START (no kept shape, the month's index not read): the batch's own call — the shard's stats, opens and
//      reads on the loop, the call's time (the loop is held for all of it), the answer
//   3. THE SAME BATCH ASKED AGAIN UNTIL IT IS ACKED (as its device does), what it waits for read meanwhile — the release: the
//      month's index in steps; the cure: the sample and the index off the loop — the asks, the loop's longest hold over the whole
//      road, the reads on the loop and off it, the time to the ack
//   5. A STEADY PASS TEN MINUTES ON (the kept shape's time moved back by SHAPE_RESAMPLE_MS — the stand-in for the clock) with a
//      grown shard: what it reads on the loop, the call's time
// each with no delay, then with the delay (a fresh history over the same folder: nothing of the first run kept in memory).
// Exits 1 BY DESIGN: the test kit returns a red suite's log only (the MEASURE lines are the result). ci.mjs EXCLUDED names it.
// Run: tb gate <worktree> --one test-usage-shape-sample-measure
import fs from 'node:fs';
import path from 'node:path';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { createRequire } from 'node:module';
import './scratch.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { TMP_ROOTS, FIXTURE_CWD_PREFIX } = require(path.join(REPO, 'src/fixture-guard.js'));
const ROOT = path.join(TMP_ROOTS[1], `${FIXTURE_CWD_PREFIX}usage-shape-${process.pid}`);
const clean = () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } };
process.on('exit', clean);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { clean(); process.exit(130); });
const DATA = path.join(ROOT, 'data'), HOME = path.join(ROOT, 'home');
fs.mkdirSync(DATA, { recursive: true }); fs.mkdirSync(HOME, { recursive: true });

// THE STATED DELAY (主开发 r8851: one open of a file on the owner's folder costs a tenth of a second to seconds — the low end)
const DELAY = Object.freeze({ open: 100, read: 10, stat: 5 });
const TARGET_BYTES = 80 * 1024 * 1024, REPEAT = 0.2;
const HOST = 'host-0000c4b1', HOST_NAME = 'Paired machine (made up)';
const log = (s) => console.log('  ' + s);

// ── THE PLACED DELAY AND THE COUNTS (patched before the product is required) ──
let SHARD = null, held = false;
const n = { stat: 0, open: 0, read: 0, bytes: 0, aopen: 0, aread: 0, append: 0 };
const fds = new Set();
const block = (ms) => { if (held && ms > 0) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };
const nap = (ms) => (held && ms > 0 ? new Promise((z) => setTimeout(z, ms)) : Promise.resolve());
const isShard = (p) => SHARD != null && String(p) === SHARD;
const o = { statSync: fs.statSync, openSync: fs.openSync, readSync: fs.readSync, closeSync: fs.closeSync, appendFileSync: fs.appendFileSync, popen: fs.promises.open };
fs.statSync = function (p, ...a) { if (isShard(p)) { n.stat++; block(DELAY.stat); } return o.statSync.call(this, p, ...a); };
fs.openSync = function (p, ...a) { const fd = o.openSync.call(this, p, ...a); if (isShard(p)) { n.open++; fds.add(fd); block(DELAY.open); } return fd; };
fs.readSync = function (fd, ...a) { const got = o.readSync.call(this, fd, ...a); if (fds.has(fd)) { n.read++; n.bytes += got > 0 ? got : 0; block(DELAY.read); } return got; };
fs.closeSync = function (fd, ...a) { fds.delete(fd); return o.closeSync.call(this, fd, ...a); };
fs.appendFileSync = function (p, ...a) { if (isShard(p)) n.append++; return o.appendFileSync.call(this, p, ...a); };   // (a tree whose ledger appends on the loop)
fs.promises.open = async function (p, ...a) {
  const fh = await o.popen.call(this, p, ...a);
  if (isShard(p) && a[0] === 'a') { const put = fh.appendFile.bind(fh); fh.appendFile = async (...b) => { n.append++; await nap(DELAY.open); return put(...b); }; return fh; }   // B-574d: the ledger's own append, off the loop
  if (isShard(p)) {
    n.aopen++; await nap(DELAY.open);
    const rd = fh.read.bind(fh);
    fh.read = async (...b) => { n.aread++; await nap(DELAY.read); const r = await rd(...b); n.bytes += (r && r.bytesRead) || 0; return r; };
  }
  return fh;
};
const counts = () => ({ ...n });
const diff = (a, b) => `${b.stat - a.stat} stats, ${b.open - a.open} opens and ${b.read - a.read} reads ON THE LOOP (${((b.bytes - a.bytes) / 1048576).toFixed(1)} MB), ${b.aopen - a.aopen} opens and ${b.aread - a.aread} reads off it, ${b.append - a.append} appends`;

const { UsageHistory } = require(path.join(REPO, 'src/usage-history.js'));
const HR = require(path.join(REPO, 'src/usage-hold-road.js'));
const RESAMPLE_MS = 10 * 60e3;   // the release's SHAPE_RESAMPLE_MS (src/usage-hold-road.js)

// ── 1. THE STAND-IN ──
const NOW = Date.now(), MONTH0 = Date.UTC(new Date(NOW).getUTCFullYear(), new Date(NOW).getUTCMonth(), 1);
const tsAt = (k, of) => MONTH0 + Math.floor((NOW - MONTH0 - 60e3) * (k / of));   // inside this month, before now
const MODELS = ['claude-opus-4-1', 'claude-sonnet-4-5', 'claude-haiku-4-5'];
const rowOf = (k, ts) => JSON.stringify({ rid: `h:${HOST}:req_${String(k).padStart(12, '0')}`, mid: `msg_${String(k).padStart(12, '0')}`, ts, sid: `0000${String(k % 4000).padStart(4, '0')}-0000-4000-a000-000000000000`, be: 'claude', model: MODELS[k % 3], acct: HOST, atype: 'host', aname: HOST_NAME, mode: null, host: HOST, cwd: `/home/u/workspace/project-${String(k % 300).padStart(4, '0')}`, i: 3 + (k % 7), cw5: 1200 + (k % 900), cw1: 0, cr: 40000 + (k % 90000), o: 200 + (k % 1500), tier: null });
const t1 = Date.now();
const probe = new UsageHistory({ dataDir: DATA, homeDir: HOME });
SHARD = probe._shardFor(NOW);
const of = Math.ceil(TARGET_BYTES / (rowOf(0, NOW).length + 1)) , chunk = [];
let rows = 0, k = 0;
const flush = () => { if (chunk.length) { o.appendFileSync(SHARD, chunk.join('\n') + '\n'); chunk.length = 0; } };
for (; k < of; k++) { const ts = tsAt(k, of); chunk.push(rowOf(k, ts)); rows++; if (k % 5 === 0 && k > 0) { chunk.push(rowOf(k - 1, tsAt(k - 1, of))); rows++; } if (chunk.length >= 20000) flush(); }
flush();
const size = o.statSync(SHARD).size;
log(`MEASURE stand-in: ${path.basename(SHARD)} — ${rows} rows, ${(size / 1048576).toFixed(1)} MB, ${Math.round(100 * (rows - k) / rows)} % of them a second copy (in shape: ${(rows / k).toFixed(2)}× under 2×), written in ${Date.now() - t1} ms`);

// a batch of a paired machine's events (the device's own lines: ingestRemoteEvents bakes them)
let next = 10_000_000;
const batch = (m) => { const out = []; for (let j = 0; j < m; j++, next++) out.push(JSON.stringify({ rid: `req_${String(next).padStart(12, '0')}`, mid: `msg_${String(next).padStart(12, '0')}`, ts: NOW - 30e3 - j, sid: '00000001-0000-4000-a000-000000000000', model: MODELS[j % 3], cwd: '/home/u/workspace/project-0001', i: 3, cw5: 1200, cr: 40000, o: 300 })); return out.join('\n') + '\n'; };
const answerOf = (a) => (a && typeof a.then === 'function' ? '(a promise)' : JSON.stringify(a && { appended: a.appended, duplicates: a.duplicates, deferred: a.deferred, ack: a.ack, paused: !!a.paused, holdFailed: a.holdFailed }));

async function run(delay) {
  held = delay;
  const uh = new UsageHistory({ dataDir: DATA, homeDir: HOME });
  const say = (what, line) => log(`MEASURE ${delay ? 'delay ' + JSON.stringify(DELAY) : 'no delay'} — ${what}: ${line}`);
  const sync = async (what, fn) => { const c0 = counts(), t = Date.now(); let a = fn(); const took = Date.now() - t; if (a && typeof a.then === 'function') a = await a; say(what, `the call held the loop ${took} ms; ${diff(c0, counts())}; answer ${answerOf(a)}`); return a; };
  // 2. a first batch after a start
  await sync('2. a first batch after a start (no kept shape, no index)', () => uh.ingestRemoteEvents(HOST, HOST_NAME, batch(50)));
  // 3. the same batch asked again until acked; the loop's longest hold over the whole road
  {
    const h = monitorEventLoopDelay({ resolution: 10 }); h.enable();
    const c0 = counts(), t = Date.now();
    let asks = 0, longest = 0, a = null;
    const settle = async () => { await uh.ingestIndexSettled(); if (uh._shapeReads) await Promise.all([...uh._shapeReads.values()].map((x) => x.p)); await new Promise((z) => setImmediate(z)); };
    for (; asks < 20; ) {
      await settle();
      next -= 50; asks++;
      const t1 = Date.now(); a = uh.ingestRemoteEvents(HOST, HOST_NAME, batch(50)); longest = Math.max(longest, Date.now() - t1);
      if (a && typeof a.then === 'function') a = await a;
      if (a && a.ack) break;
    }
    h.disable();
    say('3. the same batch asked again until acked (what it waited for, read meanwhile)', `${asks} more ask(s), ${Date.now() - t} ms to the ack; the loop's longest hold ${(h.max / 1e6).toFixed(0)} ms (the longest ask ${longest} ms); ${diff(c0, counts())}; answer ${answerOf(a)}`);
  }
  // 5. a steady pass ten minutes on, the shard grown
  const kept = uh._shapes && uh._shapes.get(SHARD);
  if (kept) kept.at -= RESAMPLE_MS + 1; else say('5', 'no kept shape (the release keeps one at its first sample): the steady pass below reads as the tree has it');
  await sync('5. a steady pass ten minutes on (a new batch: the shard grew)', () => uh.ingestRemoteEvents(HOST, HOST_NAME, batch(50)));
  held = false;
  try { uh.stop?.(); } catch { }
}
console.log('② – ⑤ no delay');
await run(false);
console.log('② – ⑤ the delay placed');
await run(true);
log(`MEASURE the release's constants: SHAPE_RATIO_MIN_BYTES 64 MB, SHAPE_RESAMPLE_BYTES 64 MB, SHAPE_RESAMPLE_MS 10 min (src/usage-hold-road.js); exports ${Object.keys(HR).join(', ') || 'none'}`);
console.log('MEASURE lines above are the result — exit 1 by design');
process.exit(1);
