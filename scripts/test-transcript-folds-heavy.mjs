#!/usr/bin/env node
// test-transcript-folds-heavy.mjs — E3 «THE WORKER's FOLDS, MADE FIT» at its REAL bounds (lane lg-store-writes; 主开发 r7082 / r7106). Two
// made-up transcripts of 1 GiB written at run time in this run's scratch HOME (a claude conversation: a person's turn, then twenty tool
// calls and their results; a codex rollout of the same shape), then THE REAL transcript pool (the reader's own, its two fold lanes):
//   (a) both folded in pages of at most 64 MiB, no deadline met; each page's time and the folds' size a GiB PRINTED (the measuring
//       run's table: lane bl-tests-a, the memo's E0)
//   (b) twenty shown reads of another conversation in the SAME lane while a pass runs: each answered within one page's time, none
//       refused
//   (c) THE DEVICE ROAD (in place, the agent's own loop): the claude pass's longest loop turn under 250 ms; its turns equal the lanes'
//   (d) each fold worker under its 64 MB bound (its heap with the folds' counted bytes) after the passes
//   RED: the release's in-place road (2.369.427's own scan, frozen under scripts/fixtures) on the same file holds the loop for one turn of seconds
// No real CLI, no billed turn, no load made: the size is the test.
import fs from 'node:fs';
import path from 'node:path';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const HOME = scratch('transcript-folds-heavy');
fs.mkdirSync(HOME, { recursive: true });
process.env.HOME = HOME;
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof n !== 'string') throw new TypeError('ok(cond, name)'); if (c === true) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n); if (extra !== undefined) console.log('    ' + JSON.stringify(extra).slice(0, 900)); } };
const MiB = 1048576, GiB = 1024 * MiB, J = (x) => JSON.stringify(x);
const FOLDS = require(path.join(REPO, 'src/transcript-folds.js')), CX_PATH = path.join(REPO, 'src/adapters/codex.js'), C = require(CX_PATH), TW = require(path.join(REPO, 'src/transcript-worker.js'));
const loadAt = (file, src) => { const mod = { exports: {} }; new Function('require', 'module', 'exports', '__filename', '__dirname', src)(createRequire(file), mod, mod.exports, file, path.dirname(file)); return mod.exports; };

const SID = 'folds-made-up-0002', T0 = Date.UTC(2026, 10, 30, 8), iso = (ms) => new Date(T0 + ms).toISOString();
// one block of ~4 MiB of turns, written again and again (its turn numbers and times moved each time) until the file holds 1 GiB
function claudeBlock(k) {
  const out = [];
  for (let t = 0; t < 50; t++) {
    const n = k * 50 + t;
    out.push(JSON.stringify({ type: 'user', isSidechain: false, message: { role: 'user', content: `turn ${n}: look at the build again and fix what fails` }, uuid: `u-${n}`, timestamp: iso(n * 60000), sessionId: SID }));
    for (let c = 0; c < 20; c++) {
      out.push(JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: `t-${n}-${c}`, name: 'Bash', input: { command: `make check-${c}` } }] }, uuid: `a-${n}-${c}`, timestamp: iso(n * 60000 + c * 100) }));
      out.push(JSON.stringify({ type: 'user', message: { role: 'user', content: [{ tool_use_id: `t-${n}-${c}`, type: 'tool_result', content: `ok ${c}\n` + 'build output line\n'.repeat(200) }] }, uuid: `r-${n}-${c}`, timestamp: iso(n * 60000 + c * 100 + 50) }));
    }
    out.push(JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: `turn ${n} done` }] }, uuid: `d-${n}`, timestamp: iso(n * 60000 + 59000) }));
  }
  return out.join('\n') + '\n';
}
function codexBlock(k) {
  const out = [];
  for (let t = 0; t < 50; t++) {
    const n = k * 50 + t;
    out.push(JSON.stringify({ timestamp: iso(n * 60000), type: 'turn_context', payload: { turn_id: 't' + n, cwd: '/srv/folds', model: 'gpt-5-codex' } }));
    out.push(JSON.stringify({ timestamp: iso(n * 60000), type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: `turn ${n}: run the suite` }] } }));
    for (let c = 0; c < 20; c++) {
      out.push(JSON.stringify({ timestamp: iso(n * 60000 + c * 100), type: 'response_item', payload: { type: 'function_call', name: 'shell', call_id: `c-${n}-${c}`, arguments: J({ command: ['make', `check-${c}`] }) } }));
      out.push(JSON.stringify({ timestamp: iso(n * 60000 + c * 100 + 50), type: 'response_item', payload: { type: 'function_call_output', call_id: `c-${n}-${c}`, output: 'suite output line\n'.repeat(180) } }));
      out.push(JSON.stringify({ timestamp: iso(n * 60000 + c * 100 + 60), type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: { input_tokens: n * 1000 + c } } } }));
    }
  }
  return out.join('\n') + '\n';
}
const DIR = path.join(HOME, 'big');
fs.mkdirSync(DIR, { recursive: true });
const writeBig = (name, blockOf) => { const fp = path.join(DIR, name), fd = fs.openSync(fp, 'w'); let size = 0, k = 0; try { while (size < GiB) { size += fs.writeSync(fd, blockOf(k++)); } } finally { fs.closeSync(fd); } return fp; };
const t0w = performance.now();
const FC = writeBig('claude.jsonl', claudeBlock), FX = writeBig('codex.jsonl', codexBlock);
console.log(`the made-up transcripts: claude ${fs.statSync(FC).size} bytes, codex ${fs.statSync(FX).size} bytes (written in ${Math.round((performance.now() - t0w) / 1000)} s)`);

// ── (a) + (b): THE REAL POOL ──
const P = C.transcriptPool();
const ops = [], figures = [];   // the measuring run's table (lane bl-tests-a): said again in the LAST line, which the kit keeps on a green run
{ const call = P.call.bind(P); P.call = (op, payload, opts) => { const t = performance.now(); return call(op, payload, opts).finally(() => ops.push({ op, fp: payload && payload.fp, page: !!(opts && opts.page), ms: performance.now() - t })); }; }
const small = path.join(DIR, (() => { for (let k = 0; ; k++) if (FOLDS.laneOf(path.join(DIR, `shown-${k}.jsonl`)) === FOLDS.laneOf(FX)) return `shown-${k}.jsonl`; })());
fs.writeFileSync(small, claudeBlock(0));
await C.readJsonlLineRangeAsync(small, 0, 3);
for (const [name, fp, backend] of [['claude', FC, 'claude'], ['codex', FX, 'codex']]) {
  const before = ops.length, t = performance.now();
  let reads = [];
  const passP = C.scanJsonlUserTurnsAsync(fp, backend).then((r) => ({ r }), (e) => ({ e }));
  if (backend === 'codex') {   // (b) shown reads in the pass's lane while it runs
    let done = false; passP.then(() => { done = true; });
    for (let k = 0; k < 20 && !done; k++) { const t1 = performance.now(); try { const r = await C.readJsonlLineRangeAsync(small, k, k + 3); reads.push({ ms: performance.now() - t1, ok: Array.isArray(r) && r.length === 3 }); } catch (e) { reads.push({ ms: performance.now() - t1, ok: false, code: e && e.code }); } }
  }
  const got = await passP, ms = performance.now() - t;
  const mine = ops.slice(before).filter((x) => x.fp === fp), longest = Math.max(...mine.map((x) => x.ms));
  const st = await P.lane(FOLDS.laneOf(fp)).call('folds', { fp, backend, q: { kind: 'status' } });
  const gib = fs.statSync(fp).size / GiB;
  figures.push(`${name} ${gib.toFixed(2)} GiB: ${mine.length} pages, longest ${Math.round(longest)} ms, ${Math.round(ms / 1000)} s, folds ${(st.counted / MiB / gib).toFixed(2)} MiB a GiB (${st.indexed && st.indexed.lines} lines, ${st.turns && st.turns.count} turns), heap ${st.heap != null ? (st.heap / MiB).toFixed(1) : '?'} MiB`);
  console.log(`  · ${name}: ${mine.length} ops (pages), ${Math.round(ms / 1000)} s in all, the longest page ${Math.round(longest)} ms; folds kept ${(st.counted / MiB).toFixed(2)} MiB for ${gib.toFixed(2)} GiB (${(st.counted / MiB / gib).toFixed(2)} MiB a GiB): ${st.indexed && st.indexed.lines} lines, ${st.turns && st.turns.count} turns; the worker's heap ${st.heap != null ? (st.heap / MiB).toFixed(1) + ' MiB' : '?'}`);
  ok(!got.e && Array.isArray(got.r) && got.r.length > 1000 && mine.length > 16 && longest < 60000 && P.lane(FOLDS.laneOf(fp)).stats().restarts === 0,
    `(a) ${name}: folded in ${mine.length} pages of at most 64 MiB, the longest ${Math.round(longest)} ms, no deadline met (${got.r ? got.r.length : 0} turns)${got.e ? ` — ${got.e.code}: ${got.e.message}` : ''}`);
  ok(st.heap != null && st.heap + st.bytes < FOLDS.BOUND, `(d) ${name}: the fold worker under its bound (heap ${(st.heap / MiB).toFixed(1)} MiB + folds ${(st.bytes / MiB).toFixed(1)} MiB < ${FOLDS.BOUND / MiB} MiB)`);
  if (backend === 'codex') ok(reads.length >= 5 && reads.every((r) => r.ok) && Math.max(...reads.map((r) => r.ms)) <= longest + 500, `(b) ${reads.length} shown reads during the codex pass, in its lane: every one answered (the slowest ${Math.round(Math.max(...reads.map((r) => r.ms)))} ms against a page of ${Math.round(longest)} ms), none refused`, reads);
}

// ── (c) THE DEVICE ROAD: in place, the loop's longest turn ──
const workerTurns = await C.scanJsonlUserTurnsAsync(FC, 'claude');
C._setTranscriptPoolForTest({ inPlace: true, call: async (op, payload) => (await TW.runOp(op, payload)).result });
{
  const h = monitorEventLoopDelay({ resolution: 10 }); h.enable();
  const t = performance.now(); const turns = await C.scanJsonlUserTurnsAsync(FC, 'claude'); const ms = performance.now() - t;
  h.disable(); const maxMs = h.max / 1e6;
  figures.push(`in place: ${Math.round(ms / 1000)} s, longest turn ${Math.round(maxMs)} ms`);
  ok(maxMs < 250 && J(turns) === J(workerTurns), `(c) in place (a device agent's own loop): the 1 GiB claude pass in ${Math.round(ms / 1000)} s, its longest loop turn ${Math.round(maxMs)} ms (under 250 ms); its turns equal the lanes'`);
}
// RED: the release's in-place road (its scan, one synchronous call) on the same file
// THE RELEASE's OWN TWO READERS (2.369.427), FROZEN in the tree (主开发 r7410 REQUIRED): their bytes pinned HERE by their digest — a
// suite's reading never depends on how deep a clone is; a reference changed or unread is a RED (never a skip)
const RELF = require(path.join(REPO, 'scripts/fixtures/release-427-transcript-readers.cjs'));
const RELEASE_READERS_SHA256 = '924ba4b4b6912296a51fc0a6500dbe305dc591886500184cafb21b198f4991fa';
ok(RELF.digestOf(RELF.SOURCE) === RELEASE_READERS_SHA256 && RELF.SOURCE_SHA256 === RELEASE_READERS_SHA256, `the release's two readers, frozen under scripts/fixtures (from ${RELF.RELEASE.slice(0, 9)}), read whole: their bytes are the pinned digest`);
const R = RELF.load();
{
  const h = monitorEventLoopDelay({ resolution: 10 }); h.enable();
  await new Promise((r) => setTimeout(r, 20));
  const turns = R.scanJsonlUserTurns(FC, 'claude');
  await new Promise((r) => setTimeout(r, 20));
  h.disable(); const maxMs = h.max / 1e6;
  ok(maxMs > 1000 && J(turns) === J(workerTurns), `(c) RED (the release's in-place road): one turn of ${Math.round(maxMs)} ms — and the same turns`);
}
C._setTranscriptPoolForTest(null);
console.log(fail ? `✗ ${fail} failed, ${pass} passed · ${figures.join(' · ')}` : `ALL PASS (${pass}) · ${figures.join(' · ')}`);
process.exit(fail ? 1 : 0);
