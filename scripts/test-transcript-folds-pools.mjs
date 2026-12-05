#!/usr/bin/env node
// test-transcript-folds-pools.mjs — E3 «THE WORKER's FOLDS, MADE FIT», ON THE REAL POOL (lane lg-store-writes; 主开发 r7082 / r7106): the
// legs that need the transcript pool's worker threads — HEAVY for their time (workers started, passes of placed pages: seconds each),
// beside the fast scripts/test-transcript-folds.mjs. Every scene a made-up transcript written at run time; every stall PLACED (a page's
// `holdMs`: each read of a chunk waits a fixed time inside the worker; the worker's __hold op on a shared word the leg releases), never
// slept and never made by load; each red the release's road or a planted copy, judged on its witness.
//   F7 THE HONEST LONG PASS (law 1): many pages, each under its deadline, longer in all than one — answered, no worker ended, nothing
//      remembered hung; RED the release's road (the whole pass one op on the pool of two: ended, the file remembered hung)
//   F8 THE HUNG PAGE: a page past its deadline is the storage's, said at once, the memory unwritten, asked no more; RED a driver that asks again
//   F9 THE SHOWN READ (law 5): answered while another conversation's scan pages in its lane, never «busy»; RED the scan one op
//   F10 ONE WORKER A FILE (law 2), on the reader's own pool; RED the release's least-busy pick (built on both workers)
//   F17 THE MUST (主开发 r7410): a range of two 96 MiB lines of Chinese text answered on the file's fold lane, as the release answered it
//      on the general workers; RED the fold lanes capped at 96 MB (4a7bd1078), in a child process: the worker's heap limit ends the
//      WHOLE process (SIGABRT, measured at 2f48a4de8)
//   F18 THE HUNG MEMORY (r7410 (3), (6)): a call asked noHung (the long line's judge on the general pool) never writes it; the fold lanes
//      never add to it; each with its red
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { scratch, anchored } from './scratch.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const HOME = scratch('transcript-folds-pools');
fs.mkdirSync(HOME, { recursive: true });
process.env.HOME = HOME;   // BEFORE the readers load
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof n !== 'string') throw new TypeError('ok(cond, name): the name is not a string'); if (c === true) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n); if (extra !== undefined) console.log('    ' + JSON.stringify(extra).slice(0, 900)); } };
const J = (x) => JSON.stringify(x);
const KiB = 1024;
const tick = () => new Promise((r) => setImmediate(r));

const FOLDS_PATH = path.join(REPO, 'src/transcript-folds.js'), CX_PATH = path.join(REPO, 'src/adapters/codex.js');
const FOLDS = require(FOLDS_PATH), C = require(CX_PATH), TW = require(path.join(REPO, 'src/transcript-worker.js'));
const SF = require(path.join(REPO, 'src/safe-fs.js')), SP = require(path.join(REPO, 'src/sent-provenance.js'));
const FOLDS_SRC = fs.readFileSync(FOLDS_PATH, 'utf8'), CX_SRC = fs.readFileSync(CX_PATH, 'utf8');
const loadAt = (file, src) => { const mod = { exports: {} }; new Function('require', 'module', 'exports', '__filename', '__dirname', src)(createRequire(file), mod, mod.exports, file, path.dirname(file)); return mod.exports; };
// a copy of the reader over a COPY of the folds module (its red planted there): the copy's `require('../transcript-folds.js')` reads it
const codexOver = (foldsSrc, cxSrc = CX_SRC) => { globalThis.__foldsCopy = loadAt(FOLDS_PATH, foldsSrc); return loadAt(CX_PATH, anchored(cxSrc, "const FOLDS = require('../transcript-folds.js');", 'const FOLDS = globalThis.__foldsCopy;', 'the reader over a copy of the folds')); };
// an in-process stand-in pool that runs a reader copy's own ops as transcript-worker.js runs them (its page included)
const runnerOf = (X, { inPlace = false, foldLine = null, seen = [] } = {}) => ({ inPlace, seen, call: async (op, payload) => {
  seen.push({ op, line: payload && payload.line });
  const run = (p) => {
    if (op === 'gapInfo') return { result: X.jsonlGapInfo(p.fp) };
    if (op === 'lineRange') return { result: X.readJsonlLineRange(p.fp, p.startLine, p.endLine) };
    if (op === 'userTurns') return { result: X.scanJsonlUserTurns(p.fp, p.backend, p.sent || null) };
    if (op === 'folds') return { result: X.transcriptFolds(p.fp, p.backend, p.q || {}, p.sent || null) };
    if (op === 'foldLine') return { result: foldLine ? foldLine(p) : X.foldLineJudged(p) };
    throw new Error('the stand-in runs no ' + op);
  };
  return (payload && payload.page && !payload.__paged ? X.pagedOp(payload, run) : run(payload)).result;
} });

const sameIdx = (a, b) => !!a && !!b && a.totalLines === b.totalLines && a.size === b.size && a.offsets.length === b.offsets.length && Array.from(a.offsets).every((v, i) => v === b.offsets[i]);

// ── the made-up transcripts ──
const SID = 'folds-made-up-0001', T0 = Date.UTC(2026, 10, 30, 8);
const iso = (ms) => new Date(T0 + ms).toISOString(), uid = (i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
const CONT = 'You can continue now. Continue the task you were working on when the usage limit was reached; do not repeat work that is already complete.';
function claudeText(from, n, { picture = -1, pictureBytes = 0, bigResult = -1, bigBytes = 0 } = {}) {
  const out = [];
  for (let i = from; i < from + n; i++) {
    const content = i === picture ? [{ type: 'text', text: `look at this picture ${i}` }, { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'iVBO'.repeat(Math.ceil(pictureBytes / 4)) } }]
      : i % 23 === 7 ? CONT : `step ${i}: run the checks again — ünïcödé ✓ 中文 ${'·'.repeat(i % 9)}`;
    out.push({ parentUuid: i ? uid(i * 10 - 1) : null, isSidechain: false, type: 'user', promptSource: 'sdk', message: { role: 'user', content }, uuid: uid(i * 10), timestamp: iso(i * 10000), sessionId: SID });
    out.push({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: `toolu_${i}`, name: 'Bash', input: { command: 'ls -la' } }] }, uuid: uid(i * 10 + 1), timestamp: iso(i * 10000 + 1) });
    out.push({ type: 'user', message: { role: 'user', content: [{ tool_use_id: `toolu_${i}`, type: 'tool_result', content: (i === bigResult ? 'r'.repeat(bigBytes) : 'x'.repeat(200 + (i % 7) * 300)) + ' "role":"user" in the text' }] }, uuid: uid(i * 10 + 2), timestamp: iso(i * 10000 + 2) });
    out.push({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: `done ${i}` }] }, uuid: uid(i * 10 + 3), timestamp: iso(i * 10000 + 3) });
    if (i % 13 === 5) out.push({ type: 'last-prompt', rewound: true, cutUuid: uid((i - 1) * 10), leafUuid: uid(i * 10 + 3), explicit: false });
    if (i % 13 === 6) out.push({ type: 'last-prompt', explicit: true, leafUuid: uid(i * 10 + 3) });
    if (i % 17 === 3) out.push({ type: 'system', subtype: 'compact_boundary', uuid: uid(i * 10 + 4), timestamp: iso(i * 10000 + 4), compactMetadata: { trigger: 'auto', preTokens: 1000 } });
    if (i % 19 === 4) out.push({ type: 'user', message: { role: 'user', content: [{ tool_use_id: `toolu_${i}`, type: 'tool_result', content: [{ type: 'last-prompt', note: 'a nested decoy' }] }] }, uuid: uid(i * 10 + 5) });
  }
  return out.map((o) => JSON.stringify(o)).join('\n') + '\n';
}
function codexText(from, n) {
  const out = from ? [] : [{ timestamp: iso(0), type: 'session_meta', payload: { id: SID, timestamp: iso(0), cwd: '/srv/folds', originator: 'codex_cli_rs', cli_version: '0.153.0' } }];
  for (let i = from; i < from + n; i++) {
    out.push({ timestamp: iso(i * 1000), type: 'turn_context', payload: { turn_id: 't' + i, cwd: '/srv/folds', model: 'gpt-5-codex' } });
    out.push({ timestamp: iso(i * 1000), type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: `step ${i}: run the checks again` }] } });
    out.push({ timestamp: iso(i * 1000), type: 'event_msg', payload: { type: 'user_message', message: `step ${i}: run the checks again`, kind: 'plain' } });
    out.push({ timestamp: iso(i * 1000 + 1), type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: `done ${i} ${'.'.repeat(i % 50)}` }] } });
    if (i % 11 === 9) out.push({ timestamp: iso(i * 1000 + 2), type: 'event_msg', payload: { type: 'thread_rolled_back', num_turns: 1 } });
  }
  return out.map((o) => JSON.stringify(o)).join('\n') + '\n';
}
const DIR = path.join(HOME, 'folds');
fs.mkdirSync(DIR, { recursive: true });
let nfile = 0;
const fileOf = (text, name = `f${++nfile}.jsonl`) => { const p = path.join(DIR, name); fs.writeFileSync(p, text); return p; };
const inLane = (lane, tag) => { for (let k = 0; ; k++) { const p = path.join(DIR, `${tag}-${k}.jsonl`); if (FOLDS.laneOf(p) === lane) return p; } };
FOLDS._setForTest({ chunk: 16 * KiB });   // this thread's folds read in 16 KiB chunks (a pass of a few hundred KiB is many reads)

// ── THE REAL POOLS: the lanes, their pages, their deadlines ──
// the pools' workers and their respawn timers are unref'd by design (a pool never holds a process open): while a leg waits on a
// worker that is starting again, THIS keeps the suite's own process alive (the kit read an unsettled await without it)
const keepAlive = setInterval(() => { }, 1000);
const TWP = path.join(REPO, 'src/transcript-worker.js');
const FOLD_LANE = { hungMs: 0 };
// the pools below are built as the reader builds its own — that pin of the reader's text is the fast twin's (test-transcript-folds,
// 主开发 r9089 (8): a source pin never in a heavy suite)
const mkPool = (Mod, name, timeouts, { lanes = true, foldLane = FOLD_LANE } = {}) => new Mod.SafeFs({ workerPath: TWP, name, poolSize: 2, pathKeys: ['fp'], climb: false, ...(lanes ? { laneFor: (op, p) => (FOLDS.FOLD_OPS.has(op) ? FOLDS.laneOf(p && p.fp) : null), laneOpts: { fold: foldLane, fold2: foldLane } } : {}), timeouts: { default: 10000, ...timeouts } });
const counted = (P, seen) => { const call = P.call.bind(P); P.call = (op, payload, opts) => { seen.push({ op, fp: payload && payload.fp, page: !!(opts && opts.page) }); return call(op, payload, opts); }; return P; };

// ── F7 THE HONEST LONG PASS (law 1) ──
console.log('F7 the honest long pass');
{
  const seen = [], P = counted(mkPool(SF, 'folds-f7', { lineRange: 600, gapInfo: 600 }), seen);
  C._setTranscriptPoolForTest(P);
  const fp = fileOf(claudeText(0, 80));
  C._setPageForTest({ bytes: 16 * KiB, ms: 60000, chunk: 16 * KiB, holdMs: 120 });
  const t0 = performance.now(); let err = null, out = null;
  try { out = await C.readJsonlLineRangeAsync(fp, 0, 5); } catch (e) { err = e; }
  const ms = performance.now() - t0, lane = P.lane(FOLDS.laneOf(fp)), pages = seen.filter((x) => x.fp === fp).length;
  ok(!err && Array.isArray(out) && out.length === 5 && ms > 600 && pages >= 10 && lane.stats().restarts === 0 && !P._hungOf({ fp }, 'lineRange', 0),
    `F7 a pass of ${pages} pages, each held 120 ms (placed) under a 600 ms deadline, ${Math.round(ms)} ms in all: answered, no worker ended, nothing remembered hung${err ? ` — ${err.code}: ${err.message}` : ''}`);
  // RED: the release's road — the whole pass ONE op on the pool of two (the hung memory written by its deadline)
  const Q = mkPool(SF, 'folds-f7-release', { lineRange: 600 }, { lanes: false }), fq = fileOf(claudeText(0, 80));
  let e2 = null; try { await Q.call('lineRange', { fp: fq, startLine: 0, endLine: 5, page: { bytes: 1e15, ms: 1e9, chunk: 16 * KiB, holdMs: 120 } }); } catch (e) { e2 = e; }
  ok(!!e2 && e2.deadline === true && !!Q._hungOf({ fp: fq }, 'lineRange', 600), `F7 RED (the release's road: one op for the whole pass): ended at its deadline and the file remembered hung (${e2 && e2.message})`);
  Q.close();
  C._setPageForTest(null); C._setTranscriptPoolForTest(null); P.close();
}

// ── F8 THE HUNG PAGE ──
console.log('F8 the hung page');
{
  const seen = [], P = counted(mkPool(SF, 'folds-f8', { lineRange: 600 }), seen);
  C._setTranscriptPoolForTest(P);
  const fp = fileOf(claudeText(0, 30));
  C._setPageForTest({ bytes: 16 * KiB, ms: 60000, chunk: 16 * KiB, holdMs: 1500 });
  let err = null; try { await C.readJsonlLineRangeAsync(fp, 0, 5); } catch (e) { err = e; }
  const lane = P.lane(FOLDS.laneOf(fp));
  ok(!!err && err.code === 'transcript_reader_restarting' && err.storageHung === true && lane.stats().restarts === 1 && !P._hungOf({ fp }, 'lineRange', 0) && seen.filter((x) => x.fp === fp).length === 1,
    `F8 a page held past its deadline: refused as the STORAGE's (storageHung ${err && err.storageHung}), its lane's worker replaced (${lane.stats().restarts}), the hung memory unwritten, the driver asked no more (${seen.filter((x) => x.fp === fp).length} op)`);
  const XC = loadAt(CX_PATH, anchored(CX_SRC, 'if (e && e.deadline === true) { e.foldPage = true; throw e; }', 'if (e && e.deadline === true && n < 2) { e.foldPage = true; continue; }', 'a driver that asks again after a deadline'));
  const seen2 = [], P2 = counted(mkPool(SF, 'folds-f8-red', { lineRange: 600 }), seen2); XC._setTranscriptPoolForTest(P2); XC._setPageForTest({ bytes: 16 * KiB, ms: 60000, chunk: 16 * KiB, holdMs: 1500 });
  const fq = fileOf(claudeText(0, 30)); try { await XC.readJsonlLineRangeAsync(fq, 0, 5); } catch { }
  const asks2 = seen2.filter((x) => x.fp === fq).length;
  ok(asks2 >= 2, `F8 RED CONTROL — a driver that asks again after a deadline sends the hung page again (${asks2} asks; its lane's workers ended: ${P2.lane(FOLDS.laneOf(fq)).stats().restarts})`);
  P2.close(); C._setPageForTest(null); C._setTranscriptPoolForTest(null); P.close();
}

// ── F9 THE SHOWN READ (law 5) ──
console.log('F9 the shown read');
{
  const P = mkPool(SF, 'folds-f9', { lineRange: 700, gapInfo: 8000 });
  C._setTranscriptPoolForTest(P);
  const fa = inLane('fold', 'f9-shown'), fb = inLane('fold', 'f9-scan');
  fs.writeFileSync(fa, claudeText(0, 20)); fs.writeFileSync(fb, claudeText(0, 120));
  await C.readJsonlLineRangeAsync(fa, 0, 3);   // the shown conversation's table, built
  C._setPageForTest({ bytes: 16 * KiB, ms: 60000, chunk: 16 * KiB, holdMs: 150 });
  const lane = P.lane('fold');
  const scan = C.readJsonlLineRangeAsync(fb, 0, 3).then((r) => ({ r }), (e) => ({ e }));
  for (let k = 0; k < 400 && !lane.stats().inflight; k++) await new Promise((r) => setTimeout(r, 5));   // the scan's first page is in its worker (a fact, waited for)
  const t0 = performance.now();
  const shown = await C.readJsonlLineRangeAsync(fa, 0, 3).then((r) => ({ r }), (e) => ({ e }));
  const waited = performance.now() - t0, scanned = await scan, scanMs = performance.now() - t0;
  ok(!shown.e && Array.isArray(shown.r) && shown.r.length === 3 && !scanned.e && scanMs > 700,
    `F9 a shown read while another conversation's scan runs in its lane (${Math.round(scanMs)} ms of placed pages, longer than the read's 700 ms wait): answered after ${Math.round(waited)} ms, never «busy»${shown.e ? ` — ${shown.e.code}` : ''}`);
  // RED: the release's road — the scan ONE op; the shown read waits behind all of it and is refused at its wait
  const fr = inLane('fold', 'f9-scan-red'); fs.writeFileSync(fr, claudeText(0, 120));
  const one = lane.call('lineRange', { fp: fr, startLine: 0, endLine: 3, page: { bytes: 1e15, ms: 1e9, chunk: 16 * KiB, holdMs: 150 } }, { timeoutMs: 8000 }).catch((e) => e);
  for (let k = 0; k < 400 && !lane.stats().inflight; k++) await new Promise((r) => setTimeout(r, 5));
  let red = null; try { await lane.call('lineRange', { fp: fa, startLine: 0, endLine: 3 }, { timeoutMs: 700 }); } catch (e) { red = e; }
  await one;
  ok(!!red && red.code === 'fold_busy', `F9 RED (the release's road: the scan one op): the shown read is refused «busy» at its wait (${red && red.code})`);
  // the order itself: a page queued behind a held worker goes AFTER a read that came later
  const SFX = loadAt(path.join(REPO, 'src/safe-fs.js'), anchored(fs.readFileSync(path.join(REPO, 'src/safe-fs.js'), 'utf8'), "const at = job.page ? -1 : this._waiting.findIndex((j) => j.page);", 'const at = -1;', 'one first-in-first-out queue'));
  const order = async (Mod) => {
    const Q = mkPool(Mod, 'folds-f9-order', { lineRange: 8000 }), L = Q.lane('fold'), sab = new SharedArrayBuffer(4), done = [];
    const held = L.call('__hold', { sab, ms: 8000 }).catch(() => null);
    for (let k = 0; k < 400 && !L.stats().inflight; k++) await new Promise((r) => setTimeout(r, 5));
    const pg = L.call('lineRange', { fp: fb, startLine: 0, endLine: 1 }, { page: true }).then(() => done.push('page'), () => done.push('page'));
    const rd = L.call('lineRange', { fp: fa, startLine: 0, endLine: 1 }).then(() => done.push('read'), () => done.push('read'));
    Atomics.store(new Int32Array(sab), 0, 1); Atomics.notify(new Int32Array(sab), 0);
    await Promise.all([held, pg, rd]); Q.close();
    return done.join(',');
  };
  const mine = await order(SF), fifo = await order(SFX);
  ok(mine === 'read,page' && fifo === 'page,read', `F9 the queue: a read that came after a queued page goes first (${mine}); RED CONTROL — one first-in-first-out queue: ${fifo}`);
  C._setPageForTest(null); C._setTranscriptPoolForTest(null); P.close();
}

// ── F10 ONE WORKER A FILE (law 2), on the reader's own pool ──
console.log('F10 one worker a file');
{
  const P = C.transcriptPool(), fp = fileOf(claudeText(0, 20)), L = FOLDS.laneOf(fp), O = L === 'fold' ? 'fold2' : 'fold';
  const sab = new SharedArrayBuffer(4), held = P.lane(L).call('__hold', { sab, ms: 8000 }).catch(() => null);
  for (let k = 0; k < 400 && !P.lane(L).stats().inflight; k++) await new Promise((r) => setTimeout(r, 5));
  let answered = false; const read = C.readJsonlLineRangeAsync(fp, 0, 3).then((r) => { answered = true; return r; });
  for (let k = 0; k < 20; k++) await tick();
  const waitedItsOwn = !answered && P.lane(O).stats().inflight === 0;
  Atomics.store(new Int32Array(sab), 0, 1); Atomics.notify(new Int32Array(sab), 0); await held;
  const r = await read;
  const here = await P.lane(L).call('folds', { fp, backend: 'claude', q: { kind: 'status' } }), there = await P.lane(O).call('folds', { fp, backend: 'claude', q: { kind: 'status' } });
  ok(waitedItsOwn && r.length === 3 && here.known === true && there.known === false, `F10 a file's fold op waits for ITS lane (${L}) while the other (${O}) is idle; its folds live in one worker (${L}: ${here.known}, ${O}: ${there.known})`);
  // RED: the release's least-busy pick on the pool of two builds the same file's table on both workers
  const Q = mkPool(SF, 'folds-f10-red', {}, { lanes: false }), fq = fileOf(claudeText(0, 20));
  const hold = async (rec) => { const s = new SharedArrayBuffer(4); const h = Q._send(rec, '__hold', { sab: s, ms: 8000 }, 9000).catch(() => null); return () => { Atomics.store(new Int32Array(s), 0, 1); Atomics.notify(new Int32Array(s), 0); return h; }; };
  for (let k = 0; k < 400 && !Q._workers.every((w) => w.alive); k++) await new Promise((res) => setTimeout(res, 5));
  const [w0, w1] = Q._workers;
  let free = await hold(w0); await Q.call('lineRange', { fp: fq, startLine: 0, endLine: 1 }); await free();
  free = await hold(w1); await Q.call('lineRange', { fp: fq, startLine: 0, endLine: 1 }); await free();
  const on = await Promise.all([w0, w1].map((w) => Q._send(w, 'folds', { fp: fq, backend: 'claude', q: { kind: 'status' } }, 5000)));
  ok(on.every((s) => s.known === true), 'F10 RED (the release\'s least-busy pick): the same file\'s table built on BOTH workers');
  Q.close();
}

// ── F17 THE MUST (主开发 r7410): a range of a few LARGE lines answered on the file's fold lane ──
console.log('F17 a range of large lines');
{
  // MEASURED at 15583c55d (run 15583c55d-20261202053123h-box): a range of three 32 MiB lines of ASCII did NOT end a 96 MB-capped worker —
  // the runtime keeps a large ASCII decode outside the worker's heap and the parsed values are slices of it. A range of NON-ASCII text (a
  // conversation in Chinese: three bytes a character, two in the heap) decodes INTO the heap: two lines of 96 MiB of CJK text are a
  // 128 MiB string there. Written in pieces (no such string on this thread before the answer)
  // 主开发 r9142: a line past the 64 MiB LINE BOUND is never parsed (its card stands in its place — test-range-identity §20), so the
  // large lines are 60 MiB, just under it, and THREE of them: their range decodes INTO the heap as a 120 MiB string, past the red's
  // 96 MB cap as the release's two of 96 MiB were (128 MiB) — two of 60 MiB were answered under that cap (b8d2ed08c-20261205232124h-box)
  const LINE = 60 * 1048576, CHARS = LINE / 3, fp = path.join(DIR, 'large-lines.jsonl');
  { const fd = fs.openSync(fp, 'w'); try {
      const fill = Buffer.alloc(LINE, Buffer.from('中'));
      for (let i = 0; i < 3; i++) {
        fs.writeSync(fd, `{"type":"user","message":{"role":"user","content":[{"tool_use_id":"toolu_${i}","type":"tool_result","content":"`);
        fs.writeSync(fd, fill);
        fs.writeSync(fd, `"}]},"uuid":"${uid(70000 + i)}","timestamp":"${iso(i)}"}\n`);
      }
      fs.writeSync(fd, claudeText(0, 3));
    } finally { fs.closeSync(fd); } }
  const read = async (P) => {
    C._setTranscriptPoolForTest(P);
    try { const r = await C.readJsonlLineRangeAsync(fp, 0, 3); return { n: r.length, whole: r.every((x) => x.message.content[0].content.length === CHARS && x.message.content[0].content.charCodeAt(CHARS - 1) === 0x4e2d) }; }
    catch (e) { return { e }; }
    finally { C._setTranscriptPoolForTest(null); }
  };
  const P = mkPool(SF, 'folds-f17', { lineRange: 60000, gapInfo: 60000 });
  const got = await read(P), restarts = P.lane(FOLDS.laneOf(fp)).stats().restarts; P.close();
  ok(!got.e && got.n === 3 && got.whole && restarts === 0, `F17 THE MUST: a range of three lines of ${LINE / 1048576} MiB of Chinese text each, read on the file's fold lane with the reader's own lane options (${J(FOLD_LANE)}): answered whole, no worker ended${got.e ? ` — ${got.e.code}: ${got.e.message}` : ''}`);
  // RED CONTROL in a CHILD process (MEASURED at 2f48a4de8, run 2f48a4de8-20261202074023h-box: in this process the capped worker's heap
  // limit ended the WHOLE process — «FATAL ERROR: Reached heap limit Allocation failed», SIGABRT — four times of four): the same range
  // through a pool whose fold lanes carry 4a7bd1078's cap; its core dumps off, its cwd the scratch folder (an abort leaves no file)
  const childRed = path.join(HOME, 'f17-capped.cjs');
  fs.writeFileSync(childRed, `'use strict';
const path = require('path');
const [repo, fp] = process.argv.slice(2);
const SF = require(path.join(repo, 'src/safe-fs.js')), C = require(path.join(repo, 'src/adapters/codex.js')), FOLDS = require(path.join(repo, 'src/transcript-folds.js'));
const CAP = { resourceLimits: { maxOldGenerationSizeMb: 96 }, hungMs: 0 };
const Q = new SF.SafeFs({ workerPath: path.join(repo, 'src/transcript-worker.js'), name: 'folds-f17-red', poolSize: 2, pathKeys: ['fp'], climb: false,
  laneFor: (op, p) => (FOLDS.FOLD_OPS.has(op) ? FOLDS.laneOf(p && p.fp) : null), laneOpts: { fold: CAP, fold2: CAP }, timeouts: { default: 10000, lineRange: 60000, gapInfo: 60000 } });
C._setTranscriptPoolForTest(Q);
const keep = setInterval(() => { }, 1000);
C.readJsonlLineRangeAsync(fp, 0, 3).then((r) => console.log('ANSWERED ' + r.length),
  (e) => console.log('REFUSED ' + JSON.stringify({ code: e && e.code, restarts: Q.lane(FOLDS.laneOf(fp)).stats().restarts })))
  .finally(() => { clearInterval(keep); Q.close(); setTimeout(() => process.exit(0), 50); });
`);
  const red = await new Promise((res) => {
    const c = spawn('sh', ['-c', 'ulimit -c 0; exec "$0" "$@"', process.execPath, childRed, REPO, fp], { cwd: HOME, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
    c.on('exit', (code, signal) => res({ code, signal, out, err }));
  });
  const aborted = red.signal === 'SIGABRT' && /Reached heap limit|heap out of memory/.test(red.err);
  const refused = /^REFUSED .*transcript_reader_restarting/m.test(red.out);
  ok(aborted || refused, `F17 RED CONTROL — the fold lanes capped at 96 MB (4a7bd1078), the same range in a child process: ${aborted ? "the WHOLE PROCESS ended by the worker's heap limit (SIGABRT, «" + (red.err.match(/FATAL ERROR[^\n]*/) || [''])[0] + "»)" : refused ? 'the worker ended, the read refused' : 'ANSWERED (' + red.out.trim().slice(0, 160) + ' · exit ' + red.code + ' ' + red.signal + ')'}`);
  fs.rmSync(fp, { force: true });
}

// ── F18 THE HUNG MEMORY (r7410 (3), (6)) ──
console.log('F18 the hung memory');
{
  // (3) a call asked noHung — the long line's judge on the general pool (codex.js judgeLongLines; the fast suite pins that it is so asked)
  // — that runs out its deadline leaves the memory unwritten; RED CONTROL: the same call without it
  const P = mkPool(SF, 'folds-f18', { __hold: 300 }), fa = fileOf(claudeText(0, 3)), fb = fileOf(claudeText(0, 3));
  const e1 = await P.call('__hold', { fp: fa, sab: new SharedArrayBuffer(4), ms: 3000 }, { noHung: true }).then(() => null, (e) => e);
  const e2 = await P.call('__hold', { fp: fb, sab: new SharedArrayBuffer(4), ms: 3000 }).then(() => null, (e) => e);
  ok(!!e1 && e1.deadline === true && !P._hungOf({ fp: fa }, 'jsonlTail', 0) && !!e2 && e2.deadline === true && !!P._hungOf({ fp: fb }, 'jsonlTail', 0),
    `F18 (3) a held call asked noHung ran out its deadline on the general pool: its file NOT remembered hung; RED CONTROL — the same call without noHung: its file remembered (${!!P._hungOf({ fp: fb }, 'jsonlTail', 0)})`);
  P.close();
  // (6) the fold lanes never add to it (their rows' noteHung: false and the lane option's hungMs 0 — F8's green); RED CONTROL: both taken off
  const SF_PATH = path.join(REPO, 'src/safe-fs.js');
  const SFR = loadAt(SF_PATH, anchored(anchored(fs.readFileSync(SF_PATH, 'utf8'), "  fold: { poolSize: 1, noteHung: false, busy:", '  fold: { poolSize: 1, busy:', 'the fold lane adds'), "  fold2: { poolSize: 1, noteHung: false, busy:", '  fold2: { poolSize: 1, busy:', 'the second fold lane adds'));
  const Q = mkPool(SFR, 'folds-f18-red', { lineRange: 600 }, { foldLane: {} }), fq = fileOf(claudeText(0, 30));
  C._setTranscriptPoolForTest(Q); C._setPageForTest({ bytes: 16 * KiB, ms: 60000, chunk: 16 * KiB, holdMs: 1500 });
  try { await C.readJsonlLineRangeAsync(fq, 0, 5); } catch { }
  C._setPageForTest(null); C._setTranscriptPoolForTest(null);
  ok(!!Q._hungOf({ fp: fq }, 'jsonlTail', 0), 'F18 (6) RED CONTROL — the fold lanes adding to the hung memory (the rows\' noteHung and the option\'s hungMs taken off): the hung page\'s file is remembered hung (F8 reads it unwritten)');
  Q.close();
}

clearInterval(keepAlive);
console.log(fail ? `✗ ${fail} failed, ${pass} passed` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
