#!/usr/bin/env node
// test-codex-attach-off-loop.mjs — lane resume-all-paced, L2 (主开发 2026-11-16 18:13Z; the field incident: a bulk resume of ~40
// codex conversations with transcripts of 100–184 MB held the hub's loop 10–139 s). THE LAW: a resume and an attach of a conversation
// with a transcript over 100 MB hold no loop turn past the boot law's 250 ms (docs/kb-design-lessons.md §19).
// THE RIG: a stand-in codex rollout of REAL size (> 100 MB, the shape of a long conversation's event stream — many small records) built
// at run time in this run's scratch HOME — never a real transcript, never a person's; the hub's OWN functions on it; the longest loop
// hold read from a 5 ms timer's lateness. No load, no real CLI, no billed turn.
//   ① RESUME CONTINUITY (ws-create pickKnob → the codex descriptor's lastTurnModel / lastTurnEffort): read off the loop, backward in
//      chunks, one read for both knobs — the same answers as the sync reader (each knob the LAST turn_context that states it)
//   ② ATTACH (ws-handler: the store's records, then rebuildHistory): the store's rawAsync (the parse in the transcript worker, the merge
//      in slices) holds no turn past 250 ms — RED CONTROL: the master's path, the sync raw(), on the same rollout
//      B-f3f9: THE CONVERSION ALONE (rebuildHistory: the merged records into chat history, the paced fold on the main thread) is
//      its own window and holds no turn past 250 ms either, its costliest single record printed — RED CONTROL: the same fold with
//      its yields cut (budgetMs Infinity, the unpaced convertHistory) over the same records holds ONE turn past it
//   ③ the same records either way (the async and the sync reader), and the same messages after rebuildHistory
//   ④ the wiring: the live attach awaits rawAsync before rebuildHistory; the read-only view's prepare() is it; the hooks are async
//   ⑥ THE CURE ROUND (主开发 23:16Z), P1 — A RE-ATTACH IS AN ATTACH: a re-attach's fresh reader reads off the loop before its chat
//      status — RED CONTROL: asked at once (d7a0c4b36's road), one parse on the loop of the 104 MB rollout, SAID; and the wiring.
//      r6018 (the 2.369.425 proof's first-try red, PLACED: the main thread off its CPU): P1 judges the CALL's OWN TURN — its run on
//      the main thread under the bound, and that it BLOCKS on nothing (the tree's witness of synchronous file calls, src/server/
//      loop-blame.js, times each one inside it: their time under its run); RED: the release's form (a 5 ms timer over the call and
//      the 40 ms after it) under an 80 ms stall PLACED after the call (the main thread blocked in a FIFO read: no signal, r6207 (a);
//      never load); CONTROLS, each red: 120 ms of run planted in the call, and a synchronous read planted in it that blocks 120 ms
//      with no CPU.
//      The rest of L3's legs (the worker's lines, the one-read line, the pages' worker, the acks, a person first, the fallback said,
//      the page bytes) are test-codex-history-line's; the heap bound is test-codex-history-bound's.
import fs from 'node:fs';
import path from 'node:path';
import v8 from 'node:v8';
import vm from 'node:vm';
import crypto from 'node:crypto';
import cp from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const HOME = scratch('codex-loop');
fs.mkdirSync(HOME, { recursive: true });
process.env.HOME = HOME;   // BEFORE the codex modules load: their sessions root is the scratch HOME's ~/.codex/sessions
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof n !== 'string') throw new TypeError('ok(cond, name): the name is not a string — the arguments are swapped'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (extra !== undefined ? '\n    ' + JSON.stringify(extra).slice(0, 1500) : '')); } return !!c; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LAW_MS = 250;
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');

// ── the stand-in: > 100 MB, many small records (turn_context, the user's message and its event twin, reasoning, ten calls a turn
//    with short outputs and their exec events, the answer, a token count); the LAST turn_context states a model and NO effort ──
const ID = '019a6e00-0000-7000-8000-0000000c0de6';
const dir = path.join(HOME, '.codex', 'sessions', '2026', '11', '16');
fs.mkdirSync(dir, { recursive: true });
const FP = path.join(dir, `rollout-2026-11-16T10-00-00-${ID}.jsonl`);
{
  const T0 = Date.UTC(2026, 10, 16);
  const pad = (n, seed) => { let s = ''; while (s.length < n) s += `line ${seed}: build step ok, 0 warnings, checked ${s.length}\n`; return s.slice(0, n); };
  const fd = fs.openSync(FP, 'w');
  let size = 0, chunk = '';
  const put = (o) => { chunk += JSON.stringify(o) + '\n'; if (chunk.length > 1 << 20) { size += fs.writeSync(fd, chunk); chunk = ''; } };
  const ts = (i) => new Date(T0 + i * 1000).toISOString();
  put({ timestamp: ts(0), type: 'session_meta', payload: { id: ID, timestamp: ts(0), cwd: '/srv/stand-in', originator: 'codex_cli_rs', cli_version: '0.153.0' } });
  let i = 0;
  while (size < 104 * 1048576) {
    i++;
    put({ timestamp: ts(i), type: 'turn_context', payload: { turn_id: 't' + i, cwd: '/srv/stand-in', approval_policy: 'never', model: 'gpt-5-codex', effort: 'high', summary: 'auto' } });
    put({ timestamp: ts(i), type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: `step ${i}: run the checks again` }] } });
    put({ timestamp: ts(i), type: 'event_msg', payload: { type: 'user_message', message: `step ${i}: run the checks again`, kind: 'plain' } });
    put({ timestamp: ts(i), type: 'response_item', payload: { type: 'reasoning', summary: [{ type: 'summary_text', text: `thinking about step ${i}` }], encrypted_content: pad(1200, i) } });
    for (let k = 0; k < 10; k++) {
      put({ timestamp: ts(i), type: 'response_item', payload: { type: 'function_call', name: 'shell', arguments: JSON.stringify({ command: ['bash', '-lc', `npm test -- --step ${i}.${k}`] }), call_id: `call_${i}_${k}` } });
      put({ timestamp: ts(i), type: 'response_item', payload: { type: 'function_call_output', call_id: `call_${i}_${k}`, output: JSON.stringify({ output: pad(700, `${i}.${k}`), metadata: { exit_code: 0, duration_seconds: 1.2 } }) } });
      put({ timestamp: ts(i), type: 'event_msg', payload: { type: 'exec_command_end', call_id: `call_${i}_${k}`, stdout: pad(200, k), exit_code: 0 } });
    }
    put({ timestamp: ts(i), type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: `Step ${i} done.` }] } });
  }
  i++;
  put({ timestamp: ts(i), type: 'turn_context', payload: { turn_id: 't' + i, cwd: '/srv/stand-in', approval_policy: 'never', model: 'gpt-5.1-codex', effort: null, summary: 'auto' } });
  put({ timestamp: ts(i), type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'one more step' }] } });
  size += fs.writeSync(fd, chunk); fs.closeSync(fd);
  console.log(`  [rig] stand-in rollout: ${Math.round(size / 1048576)} MB, ${i} turns, in the scratch HOME`);
}

const codex = require(path.join(REPO, 'src/adapters/codex.js'));
const S = require(path.join(REPO, 'src/codex-session-store.js'));
const { rebuildHistory } = require(path.join(REPO, 'src/normalizers.js'));
const desc = require(path.join(REPO, 'src/harnesses/codex.js'));
// the cure round's seams, absent on a tree before it — the suite still runs to its end there (each leg red, never a crash)
const statsOf = () => {   // B-f3f9: a store's read is the worker's MERGED read now (the paged read its fallback) — both roads counted
  const p = codex.pagedReadStats ? codex.pagedReadStats() : { pages: 0, reads: 0, gone: 0, oneShot: 0, failed: 0 };
  const m = codex.mergedReadStats ? codex.mergedReadStats() : { pages: 0, reads: 0, gone: 0, failed: 0 };
  return { pages: p.pages + m.pages, reads: p.reads + m.reads, gone: p.gone + m.gone, oneShot: p.oneShot, failed: p.failed + m.failed };
};
const onLoopOf = () => (codex.codexParsesOnLoop ? codex.codexParsesOnLoop() : { count: 0, recent: [] });
const setBound = (mb, o) => { if (codex._setHistoryHeapMbForTest) codex._setHistoryHeapMbForTest(mb, o); };
const AR = (() => { try { return require(path.join(REPO, 'src/attach-read.js')); } catch { return { readOffLoop: async () => false }; } })();   // before the cure: no door — a re-attach read nothing off the loop, nothing acked
// the loop probe: a 5 ms timer; its worst lateness while a step runs = the longest hold of the loop
let worst = 0, last = performance.now();
const iv = setInterval(() => { const n = performance.now(); worst = Math.max(worst, n - last - 5); last = n; }, 5);
const during = async (fn) => { await sleep(40); worst = 0; last = performance.now(); const t0 = performance.now(); const r = await fn(); const ms = performance.now() - t0; await sleep(40); return { r, gap: Math.round(worst), ms: Math.round(ms) }; };
// r6018: A SYNCHRONOUS CALL's OWN TURN — the main thread's CPU across it (what the call RAN), its wall, its run-queue wait (schedstat's 2nd
// field; null off Linux). P1's bound is the release's 50 ms, a fifth of the boot law's
const P1_BOUND_MS = LAW_MS / 5, P1_PLANT_MS = 120, STALL_MS = 80;
const cpuNow = () => { const c = process.threadCpuUsage(); return (c.user + c.system) / 1000; };
const schedOf = () => { try { const t = fs.readFileSync('/proc/thread-self/schedstat', 'utf8').trim().split(/\s+/).map(Number); return { run: t[0] / 1e6, wait: t[1] / 1e6 }; } catch { return null; } };
// r6045 (主开发's condition): the call BLOCKS on nothing — the tree's OWN WITNESS of synchronous file calls (src/server/loop-blame.js: every
// sync fs call of the main thread, timed at its start and its end, its ONE hook) counts each one made inside the call with its time; a
// stop of the thread outside such a call (the placed scene) is no file call. Installed at the first use: the wrapper of THIS process
const LB = require(path.join(REPO, 'src/server/loop-blame.js'));
let inCall = null, lbOn = false;
const witnessOn = () => { if (lbOn) return; lbOn = true; LB.install({ root: REPO }); LB.setHook({ before() {}, after(fn, args, ms) { if (inCall) inCall.push({ fn, ms, file: path.basename(String(LB.pathOf(args[0]) || '?')) }); } }); };
const callOf = (sm) => {
  witnessOn();
  const sync = []; inCall = sync;
  const s0 = schedOf(), c0 = cpuNow(), t0 = performance.now(); let r;
  try { r = sm.chatStatus(); } finally { inCall = null; }
  const t1 = performance.now(), c1 = cpuNow(), s1 = schedOf();
  return { r, wallMs: t1 - t0, cpuMs: c1 - c0, waitMs: s0 && s1 ? s1.wait - s0.wait : null, sync, syncMs: sync.reduce((a, x) => a + x.ms, 0) };
};
const syncWords = (c) => (c.sync.length ? c.sync.map((x) => `${x.fn} ${x.file} ${x.ms.toFixed(2)} ms`).join(', ') : 'none');
// the placed stall (主开发 r6207 (a): NO SIGNAL — a suite sends none to its own process): the main thread blocks in a synchronous read of a
// FIFO whose writer (a child that sleeps) opens it ms later — the whole thread waits with no CPU of its own, as a thread a runner took the
// CPU from would; the FIFO and its writer are made after the call returned, outside the witness's window
const fifoIn = (ms, name) => { const fifo = path.join(HOME, `${name}.fifo`); try { fs.rmSync(fifo, { force: true }); } catch { } cp.execFileSync('mkfifo', [fifo]); cp.spawn('sh', ['-c', `sleep ${ms / 1000}; printf x > "$0"`, fifo], { stdio: 'ignore' }).unref(); return fifo; };
const stallFor = (ms) => { const t0 = performance.now(); fs.readFileSync(fifoIn(ms, 'p1-stall')); return performance.now() - t0; };
const noStall = (what) => ok(false, `the placed stall never formed: ${what} — a harness line, never the leg's verdict`);
v8.setFlagsFromString('--expose-gc'); const gc = vm.runInNewContext('gc');
const heapMB = () => { gc(); return Math.round(process.memoryUsage().heapUsed / 1048576); };

console.log('— ① RESUME CONTINUITY: the last model and effort read off the loop, one read for both');
{
  const a = await during(() => Promise.all([desc.store.lastTurnModel(ID), desc.store.lastTurnEffort(ID)]));
  ok(JSON.stringify(a.r) === JSON.stringify(['gpt-5.1-codex', 'high']), 'the descriptor\'s hooks answer the last turn\'s own values — model from the LAST turn_context, effort from the last that STATES one (the last states none)', { async: a.r });
  ok(a.gap <= LAW_MS, `…and hold no loop turn past ${LAW_MS} ms (worst ${a.gap} ms over ${a.ms} ms; the sync pair is gone — B-80cb)`);
}

console.log('— ② ATTACH: the store\'s records and rebuildHistory, off the loop');
const buffersDir = path.join(HOME, 'buffers'); fs.mkdirSync(buffersDir, { recursive: true });
const sess = (n) => ({ backend: 'codex', mode: 'chat', backendSessionId: ID, cwd: '/srv/stand-in', buffer: '', name: 'stand-in ' + n });
const A = sess('a'), B = sess('b');
let smA = null, smB = null;
// S8 (主开发 23:16Z — the hosted runner): the hold is judged as the other timing legs are — the MEDIAN of three rounds of the off-loop
// read (its single turns: a page's deserialize, the merge's one sort), then the whole attach once; the red control once (more load
// only makes it larger). THE LEGS PIN THE ROAD THEY NAME: every round counts its pages — a read that fell back to the one-shot road
// (one big clone) is red here, however short its hold
const rounds = [];
for (let k = 0; k < 3; k++) {
  const s0 = statsOf();
  const r = await during(async () => { const sm = new S.CodexSessionMessages(sess('r' + k), 'w-r' + k, { buffersDir }); await sm.rawAsync(); });
  const s1 = statsOf();
  rounds.push({ gap: r.gap, pages: s1.pages - s0.pages, oneShot: s1.oneShot - s0.oneShot, reads: s1.reads - s0.reads });
}
const med = rounds.map((r) => r.gap).sort((x, y) => x - y)[1];
ok(med <= LAW_MS && rounds.every((r) => r.pages >= 5 && r.oneShot === 0 && r.reads === 1), `the off-loop read holds no loop turn past ${LAW_MS} ms — the median of three rounds ${med} ms (${rounds.map((r) => r.gap).join(' / ')}); each round read in PAGES (${rounds.map((r) => r.pages).join(' / ')} pages, no one-shot read)`, rounds);
const sa0 = statsOf();
// B-f3f9 (lane bl-loop-b): THE CONVERSION ALONE is judged too — the attach's two steps, each its own window: the read (rawAsync), then
// the records into chat history (rebuildHistory: the paced fold, on the main thread). Measured first on this stand-in at the .414
// train tip (Node 24): 68 301 records → 25 369 messages, its longest turn 45 ms over 600 ms, the costliest single record 1.6 ms,
// its synchronous prefix 0.1 ms — it holds nothing: the fold's slices are the hold, the CPU (≈ the wall) is spread over them
const CMM = require(path.join(REPO, 'src/codex-message-manager.js')).CodexMessageManager;
const oProc = CMM.prototype._processRecord;
let recMax = 0, recMaxKind = '';
CMM.prototype._processRecord = function (record, emit) { const t = performance.now(); try { return oProc.call(this, record, emit); } finally { const d = performance.now() - t; if (d > recMax) { recMax = d; recMaxKind = (record && (record.type + (record.payload && record.payload.type ? '/' + record.payload.type : ''))) || '?'; } } };
const a1 = await during(async () => { smA = new S.CodexSessionMessages(A, 'w-a', { buffersDir }); await smA.rawAsync(); });
let convCpu = 0;
const a2 = await during(async () => { const c0 = process.threadCpuUsage(); await rebuildHistory(A, 'w-a', smA.raw()); const c = process.threadCpuUsage(c0); convCpu = Math.round((c.user + c.system) / 1000); });
CMM.prototype._processRecord = oProc;
const a = { gap: Math.max(a1.gap, a2.gap), ms: a1.ms + a2.ms };
const sa1 = statsOf();
ok(a.gap <= LAW_MS && sa1.pages - sa0.pages >= 5 && sa1.oneShot === sa0.oneShot, `the attach (rawAsync — the parse in the transcript worker, the merge in slices — then rebuildHistory) holds no loop turn past ${LAW_MS} ms (worst ${a.gap} ms over ${a.ms} ms), its read in ${sa1.pages - sa0.pages} pages`);
ok(a2.gap <= LAW_MS && recMax <= LAW_MS, `B-f3f9 THE CONVERSION ALONE (rebuildHistory — the merged records into chat history, the paced fold on the main thread) holds no loop turn past ${LAW_MS} ms: worst ${a2.gap} ms over ${a2.ms} ms, main-thread CPU ${convCpu} ms in the fold's slices, the costliest single record ${recMax.toFixed(1)} ms (${recMaxKind}) — ${smA.raw().length} records → ${((A._normalizer && A._normalizer.messages) || []).length} messages`);
const b1 = await during(async () => { smB = new S.CodexSessionMessages(B, 'w-b', { buffersDir }); smB.raw(); });
ok(b1.gap > LAW_MS, `RED CONTROL — the master's path (the sync raw()) on the same rollout holds the loop ${b1.gap} ms in ONE turn (> ${LAW_MS} ms)`);
// …and the conversion's own RED CONTROL: the same fold with its yields cut (budgetMs: Infinity — the unpaced convertHistory of
// 2.369.15) over the same records: ONE turn past the law — the probe sees a conversion that holds (and ③ compares its messages)
const b2 = await during(async () => { await rebuildHistory(B, 'w-b', smB.raw(), { budgetMs: Infinity }); });
ok(b2.gap > LAW_MS, `RED CONTROL (B-f3f9) — the same conversion with its yields cut (budgetMs Infinity: the unpaced fold) holds the loop ${b2.gap} ms in ONE turn (> ${LAW_MS} ms) — the paced fold's ${a2.gap} ms is the slices, not a smaller job`);

console.log('— ③ THE SAME RECORDS AND MESSAGES either way');
{
  const hash = (recs) => { const h = crypto.createHash('sha1'); for (const r of recs) h.update(JSON.stringify(r)); return h.digest('hex'); };
  const ra = smA.raw(), rb = smB.raw();
  ok(ra.length === rb.length && ra.length > 10000 && hash(ra) === hash(rb), `rawAsync's records = raw()'s (${ra.length} records, the same bytes)`, { a: ra.length, b: rb.length });
  const ma = A._normalizer && A._normalizer.messages, mb = B._normalizer && B._normalizer.messages;
  ok(Array.isArray(ma) && ma.length > 1000 && ma.length === mb.length && hash(ma.map((m) => ({ ...m, id: undefined, ts: undefined }))) === hash(mb.map((m) => ({ ...m, id: undefined, ts: undefined }))), `…and rebuildHistory renders the same ${ma ? ma.length : '?'} messages`);
  const f = smA.raw(); ok(smA.raw() === f && (await smA.rawAsync()) === f, '…read once: raw() and a second rawAsync() answer the records already read (no second parse)');
}

console.log('— ④ THE WIRING');
{
  const ws = read('src/ws-handler.js');
  const i = ws.indexOf('await readOffLoop(sm, { bulk: bulkRead'), j = ws.indexOf('await rebuildHistory(session, data.sessionId, sm.raw()');   // L3: through src/attach-read.js readOffLoop (sm.rawAsync)
  ok(i > 0 && j > i && ws.lastIndexOf("const sm = !hidden && reSm && session === waitedFor ? reSm : createSessionMessages(session, data.sessionId, hidden ? { ringOnly: true } : {});", i) > 0 && /await sm\.rawAsync\(\{ bulk, wanted, \.\.\.\(today \? \{ today: true \} : \{\}\), \.\.\.\(short \? \{ short: true \} : \{\}\), \.\.\.\(anew \? \{ anew: true \} : \{\}\) \}\)/.test(read('src/attach-read.js')), 'the live attach (ws-handler) awaits sm.rawAsync() (src/attach-read.js readOffLoop) before rebuildHistory reads sm.raw() — the door forwards the today word (主开发 r12487: a dropped word reads the whole tail again, so only the anchor sees it)');
  const st = new S.CodexSessionMessages(sess('c'), 'w-c', { buffersDir }), tsv = read('src/transcript-service.js');
  // B-54e3 THE KEPT HEAD (主开发 r14746 (e)): the law holds at its tip — the status's await gained one word, statusOnly (round 354 M5 (a):
  // a status reads no kept head; a codex reader takes no notice of it), and both calls still await rawAsync before any raw(). RED (by
  // construction): the service with one of the two awaits taken out is caught
  const AWAIT_FIRST = /if \(typeof sm\.rawAsync === 'function'\) await sm\.rawAsync\(\{ bulk: bulkOf\(r\)(?:, statusOnly: true, steps: !r\.stepsLater|, \.\.\.\(short \? \{ short: true \} : \{\}\))? \}\);/g;
  const awaitsIn = (t) => (t.match(AWAIT_FIRST) || []).length, tsvOneAwait = tsv.replace(AWAIT_FIRST, (m, at) => (at === tsv.search(AWAIT_FIRST) ? '/* the await taken out */' : m));
  ok(awaitsIn(tsv) === 2 && awaitsIn(tsvOneAwait) === 1 && ws.includes("await readOffLoop(sm, { label: `view ${backendSessionId}`, wanted: () => ws.readyState === WS_OPEN, short });") && /readyState === WS_OPEN, short \}\);[^\n]*\n\s*if \(ws\.readyState !== WS_OPEN\) break;/.test(ws),
    'the read-only view (ws-handler — the restore opens every stopped conversation as one) and the transcript service\'s view and status await rawAsync first (the status with its statusOnly word); RED: one await taken out is caught');
  ok(typeof st.prepare !== 'function', 'a codex reader has NO prepare(): to the search index that marks a «serve-backed» reader it skips — codex conversations stay searchable (the gate\'s test-global-search red)');
  ok(desc.store.lastTurnModel(ID) instanceof Promise && desc.store.lastTurnEffort(ID) instanceof Promise, 'the continuity hooks are async (ws-create awaits them)');
}

console.log('— ⑥ THE CURE ROUND (主开发 23:16Z): P1 — a re-attach reads off the loop before its chat status');
{
  const WS = read('src/ws-handler.js');
  // P1 — A RE-ATTACH IS AN ATTACH: the history loaded elsewhere, a FRESH reader (every attach makes one) read off the loop first
  const loop0 = onLoopOf().count;
  const smR = new S.CodexSessionMessages(sess('re'), 'w-re', { buffersDir });
  await AR.readOffLoop(smR, { label: 'w-re' });
  // r6018 (主开发 — 2.369.425's proof 46215684285 read this line red on a first try only, «worst 89 ms» at load 6.3; PLACED by lane
  // hub-loop-stalls, probe 07c5668ee): the release judged a 5 ms timer over the call AND the 40 ms sleep after it, so a runner taking
  // the CPU from this thread anywhere in that window read as the product's hold (the call's own walk of the 68 301 records costs the
  // main thread 3–12 ms of CPU; an 80 ms stall placed after the call or inside it read 75–83 ms). The call is SYNCHRONOUS: the loop
  // turn it holds is its OWN RUN on the main thread — its CPU across the call, judged; its wall, its run-queue wait and the timer's
  // window are printed beside (a thread stopped or stolen is booked nowhere, so the wall less what the box took is no fact here)
  const st = await during(async () => callOf(smR));
  // THE TWO HALVES OF «no hold» (r6045): its own RUN under the bound, and it BLOCKS on nothing — its synchronous file calls (the tree's
  // witness) took less than its own run (a bound read from the same call, never a number of ms)
  ok(onLoopOf().count === loop0 && st.r.cpuMs <= P1_BOUND_MS && st.r.syncMs <= st.r.cpuMs, `P1 a re-attach's fresh reader, read off the loop first, answers its chat status with no parse on the loop and no hold — the call's own run ${st.r.cpuMs.toFixed(1)} ms of the main thread's CPU (bound ${P1_BOUND_MS} ms), its synchronous file calls ${st.r.syncMs.toFixed(2)} ms (${syncWords(st.r)}) under that run; its wall ${st.r.wallMs.toFixed(1)} ms, its run-queue wait ${st.r.waitMs == null ? '?' : st.r.waitMs.toFixed(1) + ' ms'}; the timer over the call and the 40 ms after it ${st.gap} ms, printed`);
  // RED — the release's form, AT WILL: a stall PLACED in its window, never load and no signal — right after the call returned the main
  // thread blocks STALL_MS in a FIFO read (stallFor): the timer over the call and the 40 ms after it reads the stall, the call's own run
  // does not
  { let blockedMs = null; const stalled = await during(async () => { const r = callOf(smR); blockedMs = stallFor(STALL_MS); return r; });
    if (!(stalled.gap >= 0.8 * STALL_MS)) noStall(`the placed stall (${STALL_MS} ms; the thread blocked ${blockedMs === null ? '?' : blockedMs.toFixed(1)} ms) — the timer read ${stalled.gap} ms`);
    else ok(stalled.gap > P1_BOUND_MS && stalled.r.cpuMs <= P1_BOUND_MS, `RED — the release's form (the 5 ms timer over the call and the 40 ms after it, bound ${P1_BOUND_MS} ms) under a ${STALL_MS} ms stall PLACED after the call: ${stalled.gap} ms, red; the cure's judge, the call's own run, ${stalled.r.cpuMs.toFixed(1)} ms — green`); }
  // CONTROL — the cure's judge still sees a hold the call MAKES: the same reader with ${P1_PLANT_MS} ms of the main thread's own run planted
  // in its chatStatus (spun on the thread's CPU clock, so a busy runner only lengthens its wall)
  { const orig = smR.chatStatus;
    smR.chatStatus = function () { const c0 = cpuNow(); let x = 0; while (cpuNow() - c0 < P1_PLANT_MS) x += Math.sqrt(x + 1); return orig.call(this); };
    let planted; try { planted = callOf(smR); } finally { smR.chatStatus = orig; }
    ok(planted.cpuMs > P1_BOUND_MS, `CONTROL — ${P1_PLANT_MS} ms of run planted in the call: the cure's judge reads ${planted.cpuMs.toFixed(1)} ms of the main thread's CPU (wall ${planted.wallMs.toFixed(1)} ms) — red past ${P1_BOUND_MS} ms`); }
  // CONTROL — a call that BLOCKS: a synchronous read planted in its chatStatus that waits ${P1_PLANT_MS} ms with no CPU (a FIFO whose writer
  // opens it ${P1_PLANT_MS} ms later): the run half alone is green there; the witness's half is red
  { const fifo = fifoIn(P1_PLANT_MS, 'p1-block');
    const orig = smR.chatStatus;
    smR.chatStatus = function () { fs.readFileSync(fifo); return orig.call(this); };
    let blocked; try { blocked = callOf(smR); } finally { smR.chatStatus = orig; }
    ok(blocked.cpuMs <= P1_BOUND_MS && blocked.syncMs > blocked.cpuMs, `CONTROL — a synchronous read planted in the call that blocks ${P1_PLANT_MS} ms: the witness reads ${blocked.syncMs.toFixed(1)} ms of synchronous file calls inside it (${syncWords(blocked)}) against its own run ${blocked.cpuMs.toFixed(1)} ms — red by the blocking half (the run half alone reads green)`); }
  const smX = new S.CodexSessionMessages(sess('rx'), 'w-rx', { buffersDir });
  const warned = []; const cw = console.warn; console.warn = (...x) => warned.push(x.join(' '));
  let sx; try { sx = await during(async () => smX.chatStatus()); } finally { console.warn = cw; }
  const onLoop = onLoopOf(), last = onLoop.recent[onLoop.recent.length - 1] || {};
  ok(onLoop.count === loop0 + 1 && sx.gap > LAW_MS && /before its off-loop read/.test(last.why || '') && warned.some((w) => /ON THE MAIN LOOP/.test(w)), `RED CONTROL — d7a0c4b36's re-attach (the fresh reader asked its status at once): ONE parse on the loop (${sx.gap} ms) — and it is SAID: «${(warned.find((w) => /ON THE MAIN LOOP/.test(w)) || '').slice(0, 110)}…»`);
  ok(/\n {14}if \(another \|\| sm !== reSm\) await readOffLoop\(sm, \{ label: data\.sessionId, ack: /.test(WS) && WS.indexOf('await readOffLoop(sm, { label: data.sessionId, ack:') < WS.indexOf('const chatStatus = sm.chatStatus() || {};') && WS.indexOf('if (session._normalizer && !session._historyLoaded && !hidden) {') > 0 && WS.indexOf('if (session._normalizer && !session._historyLoaded && !hidden) {') < WS.indexOf('await readOffLoop(sm, { label: data.sessionId, ack:'), 'P1 (the wiring) ws-handler\'s attach reads off the loop on EVERY attach — after the first-attach block, at its level, before the chat status — and the view door reads through the same door', { view: /await readOffLoop\(sm, \{ label: `view /.test(WS) });
  // B-299b's attach rule (r2–r4: every wait of an attach in the PENDING window, never between the join and the verdict) — the
  // re-attach's read stands there (the restack onto the 2.369.412 block, its adversarial read's S1)
  ok(WS.indexOf('if (s0._historyLoaded) { reSm = createSessionMessages(s0, data.sessionId); await readOffLoop(reSm, { label: data.sessionId, wanted: () => ws.readyState === WS_OPEN && activeSessions.get(data.sessionId) === s0, ack:') > 0   // the wait that waits is the one acked (and dropped for a closed socket)
    && WS.indexOf('await warmTaskStateFor(s0);') < WS.indexOf('await readOffLoop(reSm,')
    && WS.indexOf('await readOffLoop(reSm,') < WS.indexOf('const session = activeSessions.get(data.sessionId);   // read AFTER the warm'),
    'P1 on B-299b\'s rule (the wiring): a re-attach reads its history off the loop in the PENDING window, ACKED while it waits — after the task-state warm, before the session is read again and the socket joins');
  ok(/\n {14}const sm = !hidden && reSm && session === waitedFor \? reSm : createSessionMessages\(session, data\.sessionId, hidden \? \{ ringOnly: true \} : \{\}\);/.test(WS) && /if \(another \|\| sm !== reSm\) await readOffLoop\(sm, /.test(WS),
    'P1 on B-299b\'s rule: the attach keeps the reader read in the pending window and awaits nothing for it after the join (from the join to the send stays synchronous), but where that reader is of another conversation by then (a chat cleared meanwhile, row B-8656)');
}

clearInterval(iv);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
