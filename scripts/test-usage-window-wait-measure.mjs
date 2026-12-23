#!/usr/bin/env node
// test-usage-window-wait-measure — A MEASUREMENT (row B-cdad, lane hub-loop-stalls, 主开发 r8851 ruling (1)): which road keeps a
// person's Usage window at «Loading…». An OWNER-SHAPED stand-in on the test machine's DISK (/var/tmp, removed at every exit and
// signal): the hot window at its 96 MB bound (the release's LEDGER_HOT_MAX_BYTES), 92 days of rows so 30 and 90 days reach past
// it, the owner's 14 513 conversations (scripts/usage-shape-fixture.mjs SHAPE) whose whole prompt grows ~2 000 tokens a request
// from ~20 000 and compacts at 150–190 k, one in five on a long-context model growing to 600 k (so its cells straddle the price
// table's long threshold, 272 000). THE DELAY IS PLACED IN THIS PROCESS (ruling (1): no mount): every open and every read of a
// file under the stand-in's root is held a STATED time — the fold's own async reads on this thread, the cold worker's sync reads
// (a wrapper worker file, the history's coldWorkerFile seam, holds them in the worker), the walk's stats and listings.
//   1. the stand-in: rows, the hot window (rows, bytes, days), the cold rows, the cells
//   2. THE CELLS ROAD (cells standing), 7 / 30 / 90 days: the 15-min slots folded from rows (a cell straddling a price boundary),
//      their hot and cold rows, the opens and reads — with no delay, then with the stated delay (bounded: said when not done)
//   3. THE ROW ROAD (the road while cells stand aside: an absorb pass after an ingest), 7 / 30 / 90 days: the cold worker's
//      opens, reads and bytes — with no delay, then with the stated delay
//   4. THE WALK the route awaits (scanSettled): one steady-state scan over the conversations' transcripts — its stats,
//      listings and time, with the stated delay
// Exits 1 BY DESIGN: the test kit returns a red suite's log only (the MEASURE lines are the result). ci.mjs EXCLUDED names it.
// Run: tb gate <worktree> --one test-usage-window-wait-measure
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import './scratch.mjs';
import { SHAPE } from './usage-shape-fixture.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { TMP_ROOTS, FIXTURE_CWD_PREFIX } = require(path.join(REPO, 'src/fixture-guard.js'));
const ROOT = path.join(TMP_ROOTS[1], `${FIXTURE_CWD_PREFIX}usage-wait-${process.pid}`);
const clean = () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } };
process.on('exit', clean);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { clean(); process.exit(130); });
const DATA = path.join(ROOT, 'data'), HOME = path.join(ROOT, 'home');
const { UsageHistory } = require(path.join(REPO, 'src/usage-history.js'));
const CB = require(path.join(REPO, 'src/cache-bounds.js'));

// THE STATED DELAY (ruling (1): one open of a shard costs from a tenth of a second to several seconds on the owner's folder — the low end)
const DELAY = Object.freeze({ open: 100, read: 10, stat: 5, readdir: 5 });
const BOUND_MS = 60000;   // a delayed ask still running past this is SAID not done (its asker leaves: the fold stops at its next slice)
const DAY = 864e5, Q = 9e5, NOW = Date.now(), DAYS = 92, SESSIONS = SHAPE.sessions, PROJECTS = SHAPE.projects;
const log = (s) => console.log('  ' + s);
const ms = (t0) => Date.now() - t0;
let seed = 20261204; const r = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hex = (n) => { let s = ''; for (let i = 0; i < n; i++) s += '0123456789abcdef'[Math.floor(r() * 16)]; return s; };
const uuid = () => `${hex(8)}-${hex(4)}-4${hex(3)}-a${hex(3)}-${hex(12)}`;
const b62 = (n) => { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'; let s = ''; for (let i = 0; i < n; i++) s += A[Math.floor(r() * 62)]; return s; };
const shardOf = (ts) => { const d = new Date(ts); return `events-${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}.ndjson`; };

// ── 1. THE STAND-IN ──
const uh = new UsageHistory({ dataDir: DATA, homeDir: HOME });
uh.codexSessionsDir = path.join(HOME, '.codex', 'sessions');   // the walk's codex folder inside the root (absent: nothing to list)
const ACCTS = Array.from({ length: 6 }, (_, i) => ({ acct: 'sub-' + hex(12), aname: `Account ${i + 1}`, atype: 'subscription' }));
const MODELS = ['claude-opus-4-1', 'claude-sonnet-4-5', 'claude-haiku-4-5'];
const projects = Array.from({ length: PROJECTS }, (_, i) => `/home/u/workspace/project-${String(i).padStart(4, '0')}-${b62(6).toLowerCase()}`);
const bufs = new Map();
let rows = 0;
const flush = (sh, force) => { const b = bufs.get(sh); if (!b || (!force && b.n < 40000)) return; fs.appendFileSync(path.join(uh.dir, sh), b.s.join('')); bufs.set(sh, { s: [], n: 0 }); };
const put = (ev) => { const sh = shardOf(ev.ts); let b = bufs.get(sh); if (!b) bufs.set(sh, (b = { s: [], n: 0 })); b.s.push(JSON.stringify(ev) + '\n'); b.n++; rows++; flush(sh, false); };
const sessions = [];
const t0 = Date.now();
for (let s = 0; s < SESSIONS; s++) {
  const sid = uuid(), cwd = projects[Math.floor(PROJECTS * Math.pow(r(), 2.2))], a = ACCTS[Math.floor(r() * ACCTS.length)];
  const long = r() < 0.2, model = long ? 'claude-sonnet-4-5' : MODELS[Math.floor(r() * MODELS.length)];
  const n = r() < 0.78 ? 1 + Math.floor(r() * 4) : 60 + Math.floor(r() * 420);   // most conversations are short; the working ones run long
  let ts = NOW - DAYS * DAY + Math.floor(r() * (DAYS * DAY - 6 * 3600e3)), p = 20000 + Math.floor(r() * 4000);
  const top = long ? 600000 : 150000 + Math.floor(r() * 40000);
  for (let k = 0; k < n && ts < NOW; k++) {
    const i = 1000 + Math.floor(r() * 4000), cw5 = 1500 + Math.floor(r() * 1500), o = 200 + Math.floor(r() * 2800);
    put({ ts, rid: 'req_' + b62(24), mid: 'msg_' + b62(24), sid, cwd, model, be: 'claude', acct: a.acct, aname: a.aname, atype: a.atype, mode: 'default', origin: r() < 0.9 ? 'main' : 'subagent', i, o, cw5, cw1: 0, cr: Math.max(0, p - i - cw5) });
    p += 1000 + Math.floor(r() * 2000);
    if (p >= top) p = 20000 + Math.floor(r() * 10000);   // the compaction
    const x = r(); ts += x < 0.70 ? 5e3 + r() * 55e3 : x < 0.95 ? 6e4 + r() * 54e4 : 36e5 + r() * 23 * 36e5;
  }
  sessions.push({ sid, cwd });
}
for (const sh of bufs.keys()) flush(sh, true);
bufs.clear();
log(`MEASURE stand-in written: ${rows} rows over ${DAYS} days in ${fs.readdirSync(uh.dir).filter((f) => f.endsWith('.ndjson')).length} month shards, ${SESSIONS} conversations — ${ms(t0)} ms`);
const t1 = Date.now();
uh._loadEvents();
const c = uh._evCache;
const hotBytes = c.hotBytes, hotRows = c.events.length, coldRows = c.cold.n;
log(`MEASURE the ledger loaded in ${ms(t1)} ms: hot ${hotRows} rows / ${(hotBytes / 1048576).toFixed(1)} MB (bound ${CB.LEDGER_HOT_MAX_BYTES / 1048576} MB) reaching back ${((NOW - c.cutoff) / DAY).toFixed(1)} days; cold ${coldRows} rows; cells ${c.cells ? c.cells.n : 'none'}; booting ${!!c.booting} pending ${!!c.pending} stale ${!!c.stale}`);

// ── THE PLACED DELAY (this thread): opens, reads, stats and listings of files under ROOT ──
const nap = (t) => { if (t > 0) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, t); };
const sleep = (t) => new Promise((z) => setTimeout(z, t));
const N = { open: 0, read: 0, stat: 0, readdir: 0 };
const zero = () => { for (const k of Object.keys(N)) N[k] = 0; };
let on = false;
const under = (p) => on && String(p).startsWith(ROOT);
const reading = (fl) => fl == null || fl === 'r' || fl === fs.constants.O_RDONLY;
const fds = new Set();
const S0 = { openSync: fs.openSync, readSync: fs.readSync, closeSync: fs.closeSync, statSync: fs.statSync, readdirSync: fs.readdirSync };
fs.openSync = function (p, fl, ...a) { const fd = S0.openSync.call(fs, p, fl, ...a); if (under(p) && reading(fl)) { N.open++; nap(DELAY.open); fds.add(fd); } return fd; };
fs.readSync = function (fd, ...a) { const got = S0.readSync.call(fs, fd, ...a); if (on && fds.has(fd)) { N.read++; nap(DELAY.read); } return got; };
fs.closeSync = function (fd) { fds.delete(fd); return S0.closeSync.call(fs, fd); };
fs.statSync = function (p, ...a) { if (under(p)) { N.stat++; nap(DELAY.stat); } return S0.statSync.call(fs, p, ...a); };
fs.readdirSync = function (p, ...a) { if (under(p)) { N.readdir++; nap(DELAY.readdir); } return S0.readdirSync.call(fs, p, ...a); };
const P = fs.promises, P0 = { open: P.open, stat: P.stat, readdir: P.readdir };
// B-54e3 (主开发 r15941 (5)): the hub's walk stats and lists off the loop — counted and delayed there too (the delay is the call's own, never the loop's)
P.stat = async function (p, ...a) { if (under(p)) { N.stat++; await sleep(DELAY.stat); } return P0.stat.call(P, p, ...a); };
P.readdir = async function (p, ...a) { if (under(p)) { N.readdir++; await sleep(DELAY.readdir); } return P0.readdir.call(P, p, ...a); };
P.open = async function (p, fl, ...a) {
  const fh = await P0.open.call(P, p, fl, ...a);
  if (under(p) && reading(fl)) {
    N.open++; await sleep(DELAY.open);
    const rd = fh.read.bind(fh);
    fh.read = async (...b) => { N.read++; await sleep(DELAY.read); return rd(...b); };
  }
  return fh;
};
// the cold worker's own reads: a wrapper worker (the history's coldWorkerFile seam) holds its sync opens and reads, and says its count
const WRAP = { true: path.join(ROOT, 'cold-worker-held.cjs'), false: path.join(ROOT, 'cold-worker-plain.cjs') };
for (const held of [true, false]) fs.writeFileSync(WRAP[held], `'use strict';
// SUITE-OWNED (scripts/test-usage-window-wait-measure.mjs): the release's cold worker, its opens and reads of the stand-in held
const fs = require('fs'), wt = require('worker_threads');
const ROOT = ${JSON.stringify(ROOT)}, D = ${JSON.stringify(DELAY)}, ON = ${held};
const nap = (t) => { if (ON && t > 0) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, t); };
const n = { open: 0, read: 0, bytes: 0 }, fds = new Set();
const o = fs.openSync, rd = fs.readSync, cl = fs.closeSync;
fs.openSync = function (p, ...a) { const fd = o.call(fs, p, ...a); if (String(p).startsWith(ROOT)) { n.open++; nap(D.open); fds.add(fd); } return fd; };
fs.readSync = function (fd, ...a) { const got = rd.call(fs, fd, ...a); if (fds.has(fd)) { n.read++; n.bytes += got; nap(D.read); } return got; };
fs.closeSync = function (fd) { fds.delete(fd); return cl.call(fs, fd); };
const pp = wt.parentPort, post = pp.postMessage.bind(pp);
pp.postMessage = (m, t) => { if (m && (m.ev === 'done' || m.ev === 'error') && m.id != null) post({ ev: 'measure', counts: { ...n } }); return post(m, t); };
require(${JSON.stringify(path.join(REPO, 'src/usage-cold-worker.js'))});
`);
// the worker's count: its 'measure' message, read beside the history's own handler (an unknown ev is ignored there)
let workerCounts = null;
{ const W = require('node:worker_threads').Worker, post0 = W.prototype.on;
  W.prototype.on = function (ev, f) { if (ev === 'message') post0.call(this, 'message', (m) => { if (m && m.ev === 'measure') workerCounts = m.counts; }); return post0.call(this, ev, f); }; }

const fromOf = (days) => Math.floor((NOW - days * DAY) / Q) * Q;
/** one ask on a road, timed; bounded when delayed (the asker leaves at the bound: the fold stops at its next slice) */
async function ask(opts, delayed) {
  zero(); workerCounts = null; on = delayed; uh.coldWorkerFile = WRAP[!!delayed];
  const ac = new AbortController(), t = Date.now();
  let timer = null, done = false, ans = null, err = null;
  const p = uh.aggregateAsync(opts, { signal: ac.signal }).then((a) => { done = true; ans = a; }, (e) => { err = e; });
  if (delayed) timer = setTimeout(() => ac.abort(), BOUND_MS);
  await p; clearTimeout(timer);
  const took = Date.now() - t; on = false;
  await sleep(50);   // the worker's count message lands before its answer; a tick for the listener
  return { took, done, ans, err: err ? `${err.code || ''} ${err.message || err}`.trim() : null, n: { ...N }, w: workerCounts };
}
/** the rows a slot folds from: hot ones in memory, cold ones at their place (the plan only — nothing read) */
function slotRows(slots) {
  let hot = 0, cold = 0;
  for (const sl of slots) {
    const a = sl * Q, b = (sl + 1) * Q - 1;
    for (const ev of uh._hotEvents(a, b)) if ((ev.ts || 0) >= a) hot++;
    if (c.cold.n && a < c.cutoff) for (const g of uh._coldWalk(a, b).groups) cold += g.off.length;
  }
  return { hot, cold };
}

// ── 2. THE CELLS ROAD ──
console.log('② THE CELLS ROAD (cells standing): every range folds the cells; a straddling slot folds from its rows');
for (const days of [7, 30, 90]) {
  const a = await ask({ from: fromOf(days) }, false);
  const fc = a.ans && a.ans.fromCells, sr = fc ? slotRows(fc.slots) : null;
  log(`MEASURE cells ${days} d, no delay: ${a.took} ms; ${fc ? fc.rowSlots : '?'} slots of ${fc ? fc.cells : '?'} cells folded from rows (${sr ? sr.hot : '?'} hot rows from memory, ${sr ? sr.cold : '?'} cold rows read at their place); opens ${a.n.open}, reads ${a.n.read}${a.err ? '; error ' + a.err : ''}`);
  const d = await ask({ from: fromOf(days) }, true);
  log(`MEASURE cells ${days} d, delay ${JSON.stringify(DELAY)}: ${d.done ? 'done' : 'NOT DONE'} in ${d.took} ms; opens ${d.n.open}, reads ${d.n.read}${d.done ? '' : ` (bound ${BOUND_MS} ms: ${d.n.open} of ${sr ? sr.cold : '?'} cold rows opened)`}${d.err ? '; ' + d.err : ''}`);
}

// ── 3. THE ROW ROAD ──
console.log('③ THE ROW ROAD (cells aside — the road during an absorb pass after an ingest): the cold worker reads the range at its places');
for (const days of [7, 30, 90]) {
  const a = await ask({ from: fromOf(days), rows: true }, false);
  log(`MEASURE rows ${days} d, no delay: ${a.took} ms; worker opens ${a.w ? a.w.open : '?'}, reads ${a.w ? a.w.read : '?'}, ${a.w ? (a.w.bytes / 1048576).toFixed(1) : '?'} MB${a.n.open ? `; this thread ${a.n.open} opens` : ''}${a.err ? '; error ' + a.err : ''}`);
  const d = await ask({ from: fromOf(days), rows: true }, true);
  log(`MEASURE rows ${days} d, delay ${JSON.stringify(DELAY)}: ${d.done ? 'done' : 'NOT DONE'} in ${d.took} ms; worker opens ${d.w ? d.w.open : '?'}, reads ${d.w ? d.w.read : '?'}${d.err ? '; ' + d.err : ''}`);
}

// ── 4. THE WALK ──
console.log('④ THE WALK the route awaits: a steady-state scan over the conversations\' transcripts');
{
  const t2 = Date.now();
  for (const { sid, cwd } of sessions) {
    const dir = path.join(uh.projectsDir, cwd.replace(/[/._]/g, '-'));
    try { fs.mkdirSync(dir, { recursive: true }); } catch { }
    fs.writeFileSync(path.join(dir, sid + '.jsonl'), JSON.stringify({ type: 'user', sessionId: sid, message: { role: 'user', content: 'a stand-in line' } }) + '\n');
  }
  log(`MEASURE transcripts written: ${sessions.length} in ${new Set(sessions.map((s) => s.cwd)).size} project folders — ${ms(t2)} ms`);
  zero();
  const f0 = Date.now(); await uh.scan(true); await uh.scanSettled();
  log(`MEASURE first scan, no delay: ${ms(f0)} ms (stats ${N.stat}, listings ${N.readdir})`);
  for (const s of sessions.slice(0, 20)) fs.appendFileSync(path.join(uh.projectsDir, s.cwd.replace(/[/._]/g, '-'), s.sid + '.jsonl'), JSON.stringify({ type: 'user', sessionId: s.sid, message: { role: 'user', content: 'one more' } }) + '\n');
  zero(); on = true;
  const w0 = Date.now(); await uh.scan(true); await uh.scanSettled(); const took = ms(w0); on = false;
  log(`MEASURE steady scan, delay ${JSON.stringify(DELAY)}: ${took} ms — stats ${N.stat}, listings ${N.readdir}, opens ${N.open}, reads ${N.read} (20 conversations with new bytes)`);
}
console.log('MEASURE lines above are the result — exit 1 by design');
process.exit(1);
