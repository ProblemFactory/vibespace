#!/usr/bin/env node
// E0 «THE READINGS» (lane bl-tests-a, 主开发 r7069 / r7226; the heap incident's memo 3, §3 E0) — A MEASURING SCRIPT: it PRINTS A
// TABLE and judges nothing. No ci.mjs row and no tier: the gate census (test-architecture §43) counts scripts/test-*.mjs, and this
// is a measure-*.mjs like the others beside it. The end state's numbers wait on these readings (memo 3: «figures are estimates
// until then»):
//  (1) THE HEAP A FED CHARACTER COSTS, AND A BYTE ON DISK — a fresh message manager fed a transcript's newest W bytes by
//      convertHistoryAsync (the history road), the characters by its own count (src/history-weight.js: fedChars, recordWeight),
//      for three kinds of text side by side (主开发 r7291 (a)): ASCII, Chinese prompts and replies, and Chinese with emoji;
//  (2) THE LOOP — the slab road's convert (src/transcript-service.js gapSlab: mm.convertHistory over at most 8000 lines, the
//      count bound of src/routes/sessions.js) and a 2 MiB and a 4 MiB line range: each ONE synchronous call, so its duration is the
//      loop turn it holds; the copy from the transcript worker measured ALONE (the tree's own src/transcript-worker.js, op lineRange);
//  (3) SEARCH — the page ask's search op (src/adapters/codex.js transcriptSearchAsync, its own pool lane; E5 unit 1 retired the loop's
//      streaming scan, searchJsonlFullStream) paged back over a 16 MiB file and over the whole file;
//  (4) THE FOLD's BUILD — today's newline index (getJsonlLineIndex) and a parse-every-line pass, per GiB;
//  (5) THE NORMALIZER IN A WORKER — ONE cell: the modules it loads listed, then one conversion in a worker beside the main thread's;
//  (6) A FIRST LOAD's PEAK — a 4 MiB and a 32 MiB tail received from the transcript worker and converted: a lower and an upper bound,
//      each load in a FRESH heap of its own (a measuring worker thread, r7291 (b)), so the bounds are that load's and nothing else's.
// ONE SIZE A RUN: MEASURE_SIZE=32M | 256M | 1G (or --size=…). One node process (worker threads, no child process), VS_NO_REAL_CLI=1,
// HOME and every file in its own scratch folder under os.tmpdir(), removed at exit; it reads only the files it makes. Each row says
// how its number was read. Run it ALONE on an idle machine: its times are that machine's, said in the header.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import v8 from 'node:v8';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { monitorEventLoopDelay, performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';

const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const S = JSON.stringify;
const MiB = 2 ** 20, GiB = 2 ** 30;
const SIZES = { '32M': 32 * MiB, '256M': 256 * MiB, '1G': GiB };
const sizeWord = (process.argv.find((a) => a.startsWith('--size=')) || '').slice(7) || process.env.MEASURE_SIZE || '';
if (!SIZES[sizeWord]) { console.log(`usage: MEASURE_SIZE=32M|256M|1G node scripts/measure-history-readings.mjs (or --size=…); given «${sizeWord}»`); process.exit(2); }
const SIZE = SIZES[sizeWord];

// ── the scratch folder and HOME, set BEFORE any of the tree's modules is loaded; removed at exit ──
const SCRATCH = fs.mkdtempSync(path.join(os.tmpdir(), 'measure-e0-'));
process.on('exit', () => { try { fs.rmSync(SCRATCH, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(130));
process.env.HOME = path.join(SCRATCH, 'home'); fs.mkdirSync(process.env.HOME, { recursive: true });
process.env.VS_NO_REAL_CLI = '1';

// ── a forced full collection: node's own gc() (--expose-gc), else the same function asked of V8 at run time ──
let gc = globalThis.gc, gcFrom = '--expose-gc';
if (typeof gc !== 'function') { v8.setFlagsFromString('--expose-gc'); gc = vm.runInNewContext('gc'); gcFrom = 'v8.setFlagsFromString'; }
const fullGc = () => { gc(); gc(); };
const heapNow = () => v8.getHeapStatistics();
const mib = (b) => (b / MiB).toFixed(1);
const ms1 = (x) => x.toFixed(1);
const tick = () => new Promise((r) => setTimeout(r, 5));

const codex = require(path.join(repo, 'src/adapters/codex.js'));
const { createMessageManager } = require(path.join(repo, 'src/normalizers.js'));
const { recordWeight } = require(path.join(repo, 'src/history-weight.js'));

// ── THE TABLE: one row per number, printed the moment it is read (a run that ends early keeps what it read) ──
const rows = [];
const row = (reading, what, value, how) => { rows.push({ reading, what, value, how }); console.log(`| ${reading} | ${what} | ${value} | ${how} |`); };
// each section reads alone: a section that throws is a NOT READ row with its first three lines, and the run goes on (exit 1 at its end)
let sectionsFailed = 0;
async function section(name, fn) { try { await fn(); } catch (e) { sectionsFailed++; row(name, 'the section', 'NOT READ', `it threw: ${String((e && e.stack) || e).split('\n').slice(0, 3).join(' ⏎ ').replace(/\|/g, '/').slice(0, 400)}`); } }

// ── THE MAKER: claude's JSONL in test-boot-resume-shape's form (a prompt, a Read tool_use, a ~6 KB result, an answer); every
// 2000th turn one very large tool result (1–4 MiB, the seed's); the PLANT word in about 40 prompts, the last line among them ──
const SEED = 0xe0;
const rnd = ((a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(SEED);
const POOL = Buffer.from(Array.from({ length: 1 << 16 }, () => Math.floor(rnd() * 256))).toString('base64');   // base64: no «-», so no plant by chance
const words = (n) => { if (n <= POOL.length) { const i = Math.floor(rnd() * (POOL.length - n)); return POOL.slice(i, i + n); } return POOL.repeat(Math.ceil(n / POOL.length)).slice(0, n); };
const hex = (k) => crypto.randomBytes(k).toString('hex');
// THE PERSON's OWN TEXT (主开发 r7291 (a): the owner writes Chinese all day): characters of the CJK block (the seed's) with Chinese
// punctuation; the emoji kind sets an emoji in every 12th place. A CJK character is 3 bytes on disk (UTF-8) and 2 in the heap (a
// two-byte string); an emoji is 4 bytes on disk and 2 UTF-16 units. Tool results stay ASCII in every kind (a Read of source code).
const ZH = String.fromCharCode(...Array.from({ length: 1 << 14 }, () => 0x4e00 + Math.floor(rnd() * 0x5000)));
const EMOJI = ['\u{1F600}', '\u{1F602}', '\u{1F64F}', '\u{1F44D}', '\u{1F389}', '\u{1F525}', '\u{2705}', '\u{1F914}', '\u{1F680}', '\u{1F4A1}'];
function zhText(n, emoji) { const i = Math.floor(rnd() * (ZH.length - n - 1)); let out = ''; for (let k = 0; k < n; k++) out += k % 29 === 28 ? '\u3002' : k % 13 === 12 ? '\uFF0C' : emoji && k % 12 === 11 ? EMOJI[Math.floor(rnd() * EMOJI.length)] : ZH[i + k]; return out; }
const KIND_NAME = { ascii: 'ASCII', zh: 'Chinese', 'zh+emoji': 'Chinese with emoji' };
const TEXT = {   // about the same bytes on disk a turn in every kind: 300 B a prompt, 900 B a reply
  ascii: { prompt: () => words(300), planted: () => `${words(140)} ${PLANT} ${words(140)}`, reply: () => words(900) },
  zh: { prompt: () => zhText(100, false), planted: () => `${zhText(46, false)} ${PLANT} ${zhText(46, false)}`, reply: () => zhText(300, false) },
  'zh+emoji': { prompt: () => zhText(100, true), planted: () => `${zhText(46, true)} ${PLANT} ${zhText(46, true)}`, reply: () => zhText(300, true) },
};
const PLANT = 'e0-plant-mark', BIG_EVERY = 2000, BIG_MIN = 1 * MiB, BIG_MAX = 4 * MiB, PLANTS = 40;
function makeTranscript(file, bytes, kind = 'ascii') {
  const text = TEXT[kind];
  const sid = crypto.randomUUID(), cwd = '/work/project-e0', tBase = Date.UTC(2026, 10, 1);
  const every = Math.max(1, Math.floor(bytes / 9800 / (PLANTS - 1)));   // about 9.8 KB a turn, the large results counted in
  const fd = fs.openSync(file, 'w');
  let n = 0, lines = 0, turn = 0, planted = 0, big = 0, parent = null, batch = [], held = 0;
  const rec = (o) => { const u = crypto.randomUUID(); const l = S({ parentUuid: parent, isSidechain: false, userType: 'external', cwd, sessionId: sid, version: '2.1.308', gitBranch: 'main', uuid: u, timestamp: new Date(tBase + lines * 1500).toISOString(), ...o }) + '\n'; parent = u; lines++; return l; };
  const flush = () => { if (batch.length) fs.writeSync(fd, batch.join('')); batch = []; held = 0; };
  const t0 = performance.now();
  while (n < bytes) {
    const tu = 'toolu_' + hex(12), f = `${cwd}/src/f${turn}.js`;
    const prompt = turn % every === every - 1 && planted < PLANTS - 1 ? (planted++, text.planted()) : text.prompt();
    const resultLen = turn % BIG_EVERY === BIG_EVERY - 1 ? (big++, Math.floor(BIG_MIN + rnd() * (BIG_MAX - BIG_MIN))) : 6000;
    const chunk = rec({ type: 'user', message: { role: 'user', content: prompt } })
      + rec({ type: 'assistant', requestId: 'req_' + hex(12), message: { id: 'msg_' + hex(12), type: 'message', role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'tool_use', id: tu, name: 'Read', input: { file_path: f } }], stop_reason: 'tool_use', usage: { input_tokens: 12, cache_read_input_tokens: 40000, output_tokens: 90 } } })
      + rec({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tu, content: words(resultLen) }] }, toolUseResult: { type: 'text', file: { filePath: f, numLines: 120 } } })
      + rec({ type: 'assistant', requestId: 'req_' + hex(12), message: { id: 'msg_' + hex(12), type: 'message', role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'text', text: text.reply() }], stop_reason: 'end_turn', usage: { input_tokens: 8, cache_read_input_tokens: 46000, output_tokens: 300 } } });
    batch.push(chunk); const b = Buffer.byteLength(chunk); n += b; held += b; turn++;
    if (held >= 4 * MiB) flush();
  }
  const last = rec({ type: 'user', message: { role: 'user', content: `the last line ${PLANT}` } }); planted++;
  batch.push(last); n += Buffer.byteLength(last); flush(); fs.closeSync(fd);
  return { file, kind, bytes: n, lines, turns: turn, planted, big, sid, ms: performance.now() - t0 };
}

// ── THE LOOP's longest turn: perf_hooks' event-loop delay histogram (1 ms resolution) over a call; its max is the longest span
// the loop could not turn. A synchronous call is ONE turn by construction: its own duration is read beside it ──
async function overLoop(fn) {
  const h = monitorEventLoopDelay({ resolution: 1 }); h.enable();
  const t0 = performance.now(); const out = await fn(); const wall = performance.now() - t0;
  await tick(); h.disable();
  return { out, wall, maxTurn: h.max / 1e6 };
}

/** a file's line starts, the index's own form (offsets[i] = where line i starts; a final newline starts no line) — the script's
 *  own scan, used only to choose the ranges below; never timed */
function lineStarts(file) {
  const size = fs.statSync(file).size, fd = fs.openSync(file, 'r'), buf = Buffer.alloc(16 * MiB), offsets = [0];
  for (let pos = 0; pos < size;) { const n = fs.readSync(fd, buf, 0, buf.length, pos); if (n <= 0) break; for (let i = 0; i < n; i++) if (buf[i] === 0x0a) offsets.push(pos + i + 1); pos += n; }
  fs.closeSync(fd);
  while (offsets.length > 1 && offsets[offsets.length - 1] >= size) offsets.pop();
  return { size, offsets, totalLines: offsets.length };
}
/** the first line of a file's newest `want` bytes (a binary search over its line starts) */
const startIn = (st, want) => { let lo = 0, hi = st.totalLines - 1; const from = st.size - want; while (lo < hi) { const m = (lo + hi) >> 1; if (st.offsets[m] < from) lo = m + 1; else hi = m; } return lo; };

// ── the tree's own transcript worker (src/transcript-worker.js), asked as the hub's pool asks it: { id, op, payload } ──
function transcriptWorker() {
  const w = new Worker(path.join(repo, 'src/transcript-worker.js'));
  let id = 0; const pending = new Map();
  w.on('message', (m) => { const p = pending.get(m && m.id); if (p) { pending.delete(m.id); p(m); } });
  w.on('error', (e) => { for (const p of pending.values()) p({ ok: false, error: { message: String((e && e.message) || e) } }); pending.clear(); });
  return { ask: (op, payload) => new Promise((r) => { const i = ++id; pending.set(i, r); w.postMessage({ id: i, op, payload }); }), end: () => w.terminate() };
}

const t00 = Date.now();
const lim = heapNow().heap_size_limit;
console.log(`E0 THE READINGS — size ${sizeWord} (${SIZE} bytes) · machine: ${os.cpus().length} cores (${os.cpus()[0] && os.cpus()[0].model}), ${(os.totalmem() / GiB).toFixed(0)} GiB, load ${os.loadavg().map((x) => x.toFixed(2)).join(' ')} · node ${process.version} · V8 heap limit ${mib(lim)} MiB · gc by ${gcFrom} · seed ${SEED} · started ${new Date(t00).toISOString()}`);
{ const r = await overLoop(() => new Promise((res) => setTimeout(res, 2000))); console.log(`the idle loop's own noise: the longest turn over 2 s idle = ${ms1(r.maxTurn)} ms (every «longest turn» below is read beside it)`); }
console.log(`what is fed: claude transcripts made at run time (a turn = a prompt, a Read tool call, its ~6 KB result of code text, a reply), in three kinds of text — ${Object.values(KIND_NAME).join(', ')} (the prompts and replies; tool results stay ASCII) — read by the tree's own readers and normalizer, on this machine, alone`);
console.log('');
console.log('| reading | what | value | how it was read |');
console.log('|---|---|---|---|');

// ── THE FILES ──
const big = makeTranscript(path.join(SCRATCH, `t-${sizeWord}.jsonl`), SIZE);
row('maker', `the ${sizeWord} transcript`, `${mib(big.bytes)} MiB, ${big.lines} lines, ${big.turns} turns, ${big.big} very large results, ${big.planted} planted`, `written at run time in ${ms1(big.ms)} ms (4 MiB writes); a turn = prompt, Read tool_use, ~6 KB result, answer; every ${BIG_EVERY}th result 1–4 MiB (seed ${SEED})`);
const small = makeTranscript(path.join(SCRATCH, 't-16M.jsonl'), 16 * MiB);
row('maker', 'the 16 MiB file', `${mib(small.bytes)} MiB, ${small.lines} lines, ${small.planted} planted`, `the same maker, ${ms1(small.ms)} ms`);
const zh32 = makeTranscript(path.join(SCRATCH, 't-zh-32M.jsonl'), 32 * MiB, 'zh');
const emo32 = makeTranscript(path.join(SCRATCH, 't-zh-emoji-32M.jsonl'), 32 * MiB, 'zh+emoji');
for (const t of [zh32, emo32]) row('maker', `the 32 MiB transcript in ${KIND_NAME[t.kind]}`, `${mib(t.bytes)} MiB, ${t.lines} lines, ${t.turns} turns, ${t.big} very large results`, `the same maker, the prompts and replies in ${KIND_NAME[t.kind]} (tool results ASCII), ${ms1(t.ms)} ms`);

// ── (1) + (6) A FIRST LOAD, EACH IN A FRESH HEAP (主开发 r7291 (b)): every load runs in a measuring worker thread of its own — its
// own V8 isolate, holding only the modules it loads — so its peak and what it keeps are its own, never what an earlier reading left
// reserved (the first form read them on the main thread after the other sections, and its upper bound was their heap). A worker, not
// a child process: the script stays one process with no spawn site, and an isolate starts as empty as a process's heap does. Inside:
// the tree's own transcript worker answers the tail (op lineRange: the parsed records the pool sends) and the manager converts them on
// the history road (convertHistoryAsync). The kinds side by side: ASCII, Chinese, Chinese with emoji — at the 4 and 32 MiB tails (and
// the size's own 256 MiB tail of ASCII) ──
// (every name inside one function: a worker started under --expose-gc already has a global «gc», and a top-level «let gc» of an
// eval'd script is a SyntaxError there — the second trial's six NOT READ rows)
const LOADER = `(async () => { const { parentPort, workerData: d, Worker } = require('worker_threads'); const v8 = require('v8'); const { performance } = require('perf_hooks');
let collect = globalThis.gc; if (typeof collect !== 'function') { v8.setFlagsFromString('--expose-gc'); collect = require('vm').runInNewContext('gc'); }
const fullGc = () => { collect(); collect(); };
try {
  const nz = require(d.nz), { recordWeight } = require(d.hw);
  const tw = new Worker(d.tw); let id = 0; const pend = new Map();
  tw.on('message', (m) => { const p = pend.get(m && m.id); if (p) { pend.delete(m.id); p(m); } });
  tw.on('error', (e) => { for (const p of pend.values()) p({ ok: false, error: { message: String((e && e.message) || e) } }); pend.clear(); });
  const ask = (op, payload) => new Promise((r) => { const i = ++id; pend.set(i, r); tw.postMessage({ id: i, op, payload }); });
  const warm = await ask('lineRange', { fp: d.fp, startLine: 0, endLine: 1 });
  if (!warm || !warm.ok) throw new Error('the transcript worker refused its first ask: ' + JSON.stringify(warm && warm.error));
  fullGc(); const h0 = v8.getHeapStatistics();
  let low = h0.used_heap_size, up = h0.total_heap_size, n = 0;
  const sample = () => { const x = v8.getHeapStatistics(); n++; if (x.used_heap_size > low) low = x.used_heap_size; if (x.total_heap_size > up) up = x.total_heap_size; };
  const t0 = performance.now(); const ans = await ask('lineRange', { fp: d.fp, startLine: d.s, endLine: d.e }); const recvMs = performance.now() - t0;
  await tw.terminate();
  if (!ans || !ans.ok) throw new Error('the transcript worker refused: ' + JSON.stringify(ans && ans.error));
  let recs = ans.result; ans.result = null; sample();
  let weight = 0; for (const r of recs) weight += recordWeight(r); const nRecs = recs.length;
  const mm = nz.createMessageManager('claude', d.sid, {});
  const t1 = performance.now(); await mm.convertHistoryAsync(recs, { onSlice: sample }); const convMs = performance.now() - t1; sample();
  const cards = mm.total, fed = mm.fedChars;
  recs = null; fullGc(); const h1 = v8.getHeapStatistics();
  parentPort.postMessage({ ok: true, nRecs, cards, fed, weight, kept: h1.used_heap_size - h0.used_heap_size, low: low - h0.used_heap_size, up: up - h0.used_heap_size, slack: h0.total_heap_size - h0.used_heap_size, base: h0.used_heap_size, recvMs, convMs, readings: n, held: mm.total === cards });
} catch (e) { parentPort.postMessage({ ok: false, error: String((e && e.stack) || e).slice(0, 600) }); } })();`;
async function firstLoad(t, W) {
  const st = lineStarts(t.file), s = startIn(st, W), onDisk = st.size - st.offsets[s];
  const w = new Worker(LOADER, { eval: true, resourceLimits: { maxOldGenerationSizeMb: 8192 }, workerData: { nz: path.join(repo, 'src/normalizers.js'), hw: path.join(repo, 'src/history-weight.js'), tw: path.join(repo, 'src/transcript-worker.js'), fp: t.file, s, e: st.totalLines, sid: t.sid } });
  const r = await new Promise((res) => { w.once('message', res); w.once('error', (e) => res({ ok: false, error: String((e && e.stack) || e).slice(0, 600) })); w.once('exit', (c) => res({ ok: false, error: `the measuring worker ended (code ${c}) before its answer` })); });
  await w.terminate();
  return { ...r, onDisk };
}
await section('(1)(6) load', async () => {
  const LOADS = [[big, 4 * MiB], [big, 32 * MiB], [big, 256 * MiB], [zh32, 4 * MiB], [zh32, 32 * MiB], [emo32, 4 * MiB], [emo32, 32 * MiB]].filter(([t, W]) => W <= t.bytes);
  for (const [t, W] of LOADS) {
    const r = await firstLoad(t, W), what = `${KIND_NAME[t.kind]}, a ${mib(W)} MiB tail`;
    if (!r.ok) { sectionsFailed++; row('(1)(6) load', what, 'NOT READ', String(r.error).replace(/\|/g, '/').replace(/\n/g, ' ⏎ ')); continue; }
    row('(1) heap', `${what} (${mib(r.onDisk)} MiB on disk, ${r.nRecs} records → ${r.cards} cards)`, `${(r.kept / r.fed).toFixed(2)} heap bytes per fed character · ${(r.kept / r.onDisk).toFixed(2)} heap bytes per byte on disk · ${mib(r.kept)} MiB kept · ${r.fed} characters fed = ${(r.fed / r.onDisk).toFixed(2)} per byte on disk (recordWeight over the records: ${r.weight})`, 'kept = used_heap_size after two forced full collections with the manager held and the records dropped, minus the same reading before the ask, in the measuring worker\'s own fresh heap; characters = the manager\'s own fedChars (convertHistoryAsync, the history road); bytes on disk = the tail\'s own bytes in the file');
    row('(6) peak', `${what}: its first load`, `peak between ${mib(r.low)} and ${mib(r.up)} MiB = ${(r.low / r.onDisk).toFixed(2)}–${(r.up / r.onDisk).toFixed(2)} per byte on disk · the fresh heap held ${mib(r.base)} MiB (its modules) with ${mib(r.slack)} MiB reserved free before the ask · ${ms1(r.recvMs)} ms to receive, ${ms1(r.convMs)} ms to convert (${r.readings} readings)`, 'LOWER = the largest used_heap_size read on receipt, at every onSlice yield (25 ms budget) and at the end; UPPER = the largest total_heap_size (committed) at the same reads; both minus the used_heap_size after two forced collections before the ask, all in the measuring worker\'s own fresh heap');
  }
});

// ── (4) THE FOLD's BUILD: today's newline index, then a parse-every-line pass (16 MiB chunks, nothing kept) ──
await section('(4) fold', async () => {
  // the index builder (getJsonlLineIndex) is the module's own; its exported reader builds it on a file's first read: line 0 of a
  // fresh file = the whole index plus one line (a few hundred bytes read and parsed)
  const t0 = performance.now(); const first = codex.readJsonlLineRange(big.file, 0, 1); const ms = performance.now() - t0;
  row('(4) fold', `newline index of ${sizeWord} (getJsonlLineIndex, through readJsonlLineRange's first read)`, `${ms1(ms)} ms = ${(ms / 1000 / (big.bytes / GiB)).toFixed(2)} s per GiB · ${first.length} line read with it`, 'ONE synchronous call on the main thread (16 MiB reads, a byte scan, then line 0): its duration is the turn it holds; a fresh file, no cache');
  const fd = fs.openSync(big.file, 'r'); const buf = Buffer.alloc(16 * MiB);
  let pos = 0, carry = '', parsed = 0, bad = 0, longest = 0; const t1 = performance.now();
  while (pos < big.bytes) {
    const c0 = performance.now(); const n = fs.readSync(fd, buf, 0, buf.length, pos); if (n <= 0) break;
    const parts = (carry + buf.toString('utf8', 0, n)).split('\n'); carry = parts.pop();
    for (const l of parts) { if (!l) continue; try { JSON.parse(l); parsed++; } catch { bad++; } }
    pos += n; longest = Math.max(longest, performance.now() - c0);
  }
  if (carry.trim()) { try { JSON.parse(carry); parsed++; } catch { bad++; } }
  fs.closeSync(fd); const pms = performance.now() - t1;
  row('(4) fold', `parse every line of ${sizeWord}`, `${ms1(pms)} ms = ${(pms / 1000 / (big.bytes / GiB)).toFixed(2)} s per GiB · ${parsed} lines parsed, ${bad} not · the longest 16 MiB chunk ${ms1(longest)} ms`, 'JSON.parse of every line, 16 MiB reads, nothing kept, main thread (beside the skeptic\'s 16–32 s per GiB)');
});

// ── (3) SEARCH: the page ask's search op (E5 unit 1), paged back to the file's start, the plant word ──
await section('(3) search', async () => {
for (const t of [small, big]) {
  let found = 0, pages = 0, said = 0;
  const r = await overLoop(async () => {
    let before = null, out = null;
    do { out = await codex.transcriptSearchAsync(t.file, 'claude', PLANT, { before }); pages++; found += (out.hits || []).length; said += (out.notSearched || []).length; before = out.before; } while (out && out.more && pages < 100000);
    return out;
  });
  row('(3) search', `the search op over ${mib(t.bytes)} MiB, paged (transcriptSearchAsync)`, `${ms1(r.wall)} ms wall · longest turn ${ms1(r.maxTurn)} ms · ${found} found of ${t.planted} planted in ${pages} page(s)${said ? ` · ${said} span(s) not searched` : ''}`, 'wall = every page\'s ask, newest back to the start; longest turn = the loop delay histogram\'s max over them (the op runs in the transcript pool\'s search lane; the loop merges a page)');
} });

// ── (2) THE LOOP: the slab (8000 lines) and a 2 MiB and a 4 MiB range at the transcript's end ──
const ix = lineStarts(big.file);   // the script's own line starts, to choose the ranges (not a reading)
const startForBytes = (want) => startIn(ix, want);
const bytesFrom = (s) => ix.size - ix.offsets[s];
const RANGES = [['the slab, 8000 lines', Math.max(0, ix.totalLines - 8000)], ['a 2 MiB range', startForBytes(2 * MiB)], ['a 4 MiB range', startForBytes(4 * MiB)]];
await section('(2) loop', async () => {
for (const [name, s] of RANGES) {
  const t0 = performance.now(); const recs = codex.readJsonlLineRange(big.file, s, ix.totalLines); const rms = performance.now() - t0;
  const mm = createMessageManager('claude', 'gap', { threadId: big.sid });
  const t1 = performance.now(); mm.convertHistory(recs); const cms = performance.now() - t1;
  row('(2) loop', `convert ${name} (${ix.totalLines - s} lines, ${mib(bytesFrom(s))} MiB)`, `${ms1(cms)} ms · ${recs.length} records → ${mm.total} cards`, `mm.convertHistory: ONE synchronous call (the slab road, transcript-service.js gapSlab), its duration the turn it holds; today's inline read of the same range (readJsonlLineRange, sync) ${ms1(rms)} ms beside it`);
} });
await section('(2) the copy alone', async () => {
  const tw = transcriptWorker();
  const warm = await tw.ask('lineRange', { fp: big.file, startLine: 0, endLine: 1 });   // the worker's own line index built first
  if (!warm || !warm.ok) row('(2) loop', 'the copy alone', 'NOT READ', `the transcript worker refused its first ask: ${S(warm && warm.error)}`);
  else for (const [name, s] of RANGES) {
    const r = await overLoop(() => tw.ask('lineRange', { fp: big.file, startLine: s, endLine: ix.totalLines }));
    const n = r.out && r.out.ok && Array.isArray(r.out.result) ? r.out.result.length : null;
    row('(2) loop', `the copy alone: ${name} from the transcript worker`, n == null ? `NOT READ (${S(r.out && r.out.error)})` : `longest main turn ${ms1(r.maxTurn)} ms · ${ms1(r.wall)} ms from ask to answer · ${n} records`, 'the tree\'s own src/transcript-worker.js, op lineRange (parsed records, the pool\'s shape); the worker reads and parses on its thread, so the main thread\'s longest turn in the window is the structured-clone copy');
  }
  await tw.end();
});

// ── (5) THE NORMALIZER IN A WORKER: the modules it loads, then ONE conversion in a worker beside the main thread's ──
await section('(5) worker', async () => {
  const mods = new Set();
  for (const f of ['src/normalizers.js', 'src/message-manager.js', 'src/message-window.js']) for (const m of fs.readFileSync(path.join(repo, f), 'utf8').matchAll(/require\('(\.\.?\/[^']+)'\)/g)) mods.add(path.join(path.dirname(f), m[1]).replace(/\.js$/, ''));
  const kept = [...mods].sort().map((m) => { let t = ''; try { t = fs.readFileSync(path.join(repo, m.endsWith('harnesses') ? m + '/index.js' : m + '.js'), 'utf8'); } catch { return `${m} (unread)`; } return /^(let|var) |^const \w+ = new (Map|Set|WeakMap)\b/m.test(t) ? `${m} (module state)` : m; });
  row('(5) worker', 'the modules the normalizer loads', kept.join(', '), 'require(\'./…\') of src/normalizers.js, message-manager.js and message-window.js; «module state» = a top-level let/var or a top-level Map/Set (a reading of the text, not of the hub)');
  const s = startForBytes(4 * MiB);
  const conv = () => { const recs = codex.readJsonlLineRange(big.file, s, ix.totalLines); const mm = createMessageManager('claude', 'w', { threadId: big.sid }); mm.convertHistory(recs); const ids = mm.messages.map((m) => (m && m.id) || ''); return { cards: ids.length, withId: ids.filter(Boolean).length, hash: crypto.createHash('sha256').update(ids.join('\n')).digest('hex').slice(0, 16) }; };
  const a = conv(), b = conv();
  const code = `const { parentPort, workerData: d } = require('worker_threads'); try { const cx = require(d.cx), nz = require(d.nz); const recs = cx.readJsonlLineRange(d.fp, d.s, d.e); const mm = nz.createMessageManager('claude', 'w', { threadId: d.sid }); mm.convertHistory(recs); const ids = mm.messages.map((m) => (m && m.id) || ''); parentPort.postMessage({ ok: true, cards: ids.length, withId: ids.filter(Boolean).length, hash: require('crypto').createHash('sha256').update(ids.join('\\n')).digest('hex').slice(0, 16) }); } catch (e) { parentPort.postMessage({ ok: false, error: String((e && e.stack) || e).slice(0, 600) }); }`;
  const w = new Worker(code, { eval: true, workerData: { cx: path.join(repo, 'src/adapters/codex.js'), nz: path.join(repo, 'src/normalizers.js'), fp: big.file, s, e: ix.totalLines, sid: big.sid } });
  const got = await new Promise((r) => { w.once('message', r); w.once('error', (e) => r({ ok: false, error: String((e && e.stack) || e).slice(0, 600) })); });
  await w.terminate();
  const idsStable = a.hash === b.hash;
  const verdictWord = !got.ok ? `NO — ${got.error}` : got.cards !== a.cards ? `NO — ${got.cards} cards in the worker, ${a.cards} on the main thread` : !idsStable ? `YES by count (${got.cards} cards); ids not comparable (two main-thread runs differ)` : got.hash === a.hash ? `YES — the same ${got.cards} cards and ids (${got.withId} with an id)` : `NO — the same count, other ids (${got.hash} vs ${a.hash})`;
  row('(5) worker', 'the normalizer converts a 4 MiB slab in a worker', verdictWord, 'one worker requiring src/normalizers.js, the same records and mm.convertHistory; compared by the card count and a hash of the card ids (two main-thread runs read first, to know the ids are stable)');
});


console.log('');
console.log(`E0 READINGS JSON ${S({ size: sizeWord, seed: SEED, node: process.version, heapLimitMiB: Math.round(lim / MiB), seconds: Math.round((Date.now() - t00) / 1000), rows })}`);
console.log(`done in ${((Date.now() - t00) / 1000).toFixed(0)} s, ${sectionsFailed} section(s) NOT READ; the scratch folder is removed at exit (${big.bytes + small.bytes + zh32.bytes + emo32.bytes} bytes)`);
process.exit(sectionsFailed ? 1 : 0);   // a module's own timer never holds the run open; the exit listener removes the scratch folder; 1 = a section NOT READ
