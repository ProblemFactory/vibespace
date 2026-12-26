#!/usr/bin/env node
// test-view-own-read-holds.mjs — HEAVY (in-process; its built files are 32 and 64 MiB): WHAT ONE ASK OF A HISTORY WINDOW HOLDS THE HUB'S LOOP FOR, AT THE
// BOUND (E8 cut (ii), unit 11, its second commit; 主开发 r16307 (c)). A View History reads the part of its file from its own first byte on, and
// converts it, again at every ask (an older page, the press down, a jump, its map): the house's first law holds for each step of that road.
//   THE LAW is 250 ms a hold — the transcript worker's answer taken in pages, the conversion in its slices (convertHistoryAsync gives the
//   loop back after each 25 ms), its end, a page of the list, the list's map.
//   NO LEG IS JUDGED BY A CLOCK, but the instrument's own control ② (主开发 r16682): how long a piece of work takes says as much of the machine as of the road. THE MEASURE is one
//   piece of that very work, read here first: the 64 MiB file of a working conversation converted without its slices. On the machine this was
//   first read on it held the loop 471 ms and the longest step of the road 125, so a step stands while it holds the loop for less than HALF of
//   that one piece. Each figure is printed beside the 250 ms, on a slow machine too, and the last line but one names every hold past them: so one over the law is seen in a green log.
//   ① every shape at 32 MiB (the store's own bound) and at 64 MiB (the bound of a View), read by the real transcript worker.
//   ② the instrument's control: a planted hold of 300 ms is read as one.
//   ③ RED, the measure itself: against the sliced conversion of the same file, one piece holds the loop at least three times as long and gives
//     it back fewer times — so a road that lost its slices is red here.
//   ④ THE ROAD ITSELF: the hub's own service asked by a window's mark for a page of a list that is 62 MiB of its file, twice (the list as its attach
//     began it, then as the first answer left it), for its map and for a search in it: the store's end of the file, the part above it, the index of its records, the conversion, the
//     page cut from the list, the walks over all its cards (in slices: 主开发 r18145, a hosted machine read 217 ms here for a list of 131 541 cards, its index made in one go). THE SEND IS NOT IN IT: the service hands its answer on as an object; writing it as text is ①'s «as it is sent».
// A turn is judged by its HOLD (主开发 r14286 / r14289): its wall gap less the main thread's own wait for a CPU (/proc/thread-self/schedstat,
// field 2). The files are BUILT here, never a person's; on disk under /var/tmp (src/fixture-guard.js TMP_ROOTS[1]), removed at every exit.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import './scratch.mjs';   // FIRST (§113): a temp home of its own before any of this suite's code
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const { TMP_ROOTS } = require(path.join(REPO, 'src/fixture-guard.js'));
const HOME = fs.mkdtempSync(path.join(TMP_ROOTS[1], 'vs-vrh-'));
process.on('exit', () => { try { fs.rmSync(HOME, { recursive: true, force: true }); } catch (e) { process.stderr.write(`the scratch ${HOME} could not be removed: ${e.message}\n`); } });
for (const [sig, n] of [['SIGINT', 2], ['SIGTERM', 15], ['SIGHUP', 1]]) process.on(sig, () => process.exit(128 + n));
process.env.HOME = HOME;
process.env.VIBESPACE_SKIP_AGENT_HOOKS = '1';
const LAW_MS = 250, MIB = 1048576;

// THE BUILT FILES — lines as the program writes them: the whole envelope on each
const SID = 'a1111111-2222-4333-8444-555555555555', CWD = path.join(HOME, 'work');
const uuidOf = (k) => `${k.toString(16).padStart(8, '0')}-0000-4000-8000-000000000000`;
const at = (k) => new Date(Date.UTC(2026, 0, 1) + k * 1000).toISOString();
const env = (k, type, message, more = {}) => JSON.stringify({ parentUuid: k ? uuidOf(k - 1) : null, isSidechain: false, userType: 'external', cwd: CWD, sessionId: SID, version: '2.1.0', gitBranch: 'main', type, message, uuid: uuidOf(k), timestamp: at(k), ...more });
const said = (k, content, stop) => env(k, 'assistant', { id: `msg_${k}`, type: 'message', role: 'assistant', model: 'claude-made-up', content, stop_reason: stop, stop_sequence: null, usage: { input_tokens: 3, cache_creation_input_tokens: 10, cache_read_input_tokens: 1000, output_tokens: 20 } });
const WORDS = 'the quick brown fox jumps over the lazy dog and goes on through the wood ';
const SHAPES = {
  // the most cards a history holds: a short word each way
  talk: (k) => (k % 2 ? said(k, [{ type: 'text', text: `answer ${k}` }], 'end_turn') : env(k, 'user', { role: 'user', content: `word ${k}` })),
  // a working conversation: a call, its result of some 3 KB, each fortieth line a person's
  work: (k) => (k % 40 === 0 ? env(k, 'user', { role: 'user', content: `do step ${k}: ${WORDS}` }) : k % 2 ? said(k, [{ type: 'tool_use', id: `toolu_${k}`, name: 'Bash', input: { command: `echo ${k} && ${WORDS}`, description: 'a step' } }], 'tool_use')
    : env(k, 'user', { role: 'user', content: [{ type: 'tool_result', tool_use_id: `toolu_${k - 1}`, content: `${k}\n${(WORDS + '\n').repeat(40)}` }] }, { toolUseResult: { stdout: 'ok', stderr: '', interrupted: false } })),
  // few and long: results of 2 MiB each between short words
  long: (k) => (k % 4 === 0 ? env(k, 'user', { role: 'user', content: `read file ${k}` }) : k % 2 ? said(k, [{ type: 'tool_use', id: `toolu_${k}`, name: 'Read', input: { file_path: `/work/f${k}` } }], 'tool_use')
    : env(k, 'user', { role: 'user', content: [{ type: 'tool_result', tool_use_id: `toolu_${k - 1}`, content: (WORDS + '\n').repeat(28000) }] })),
};
function build(shape, bytes) {
  const fp = path.join(HOME, `${shape}-${bytes / MIB}.jsonl`), out = fs.openSync(fp, 'w');
  let k = 0, n = 0;
  try { while (n < bytes) { const rows = []; let size = 0; while (size < 1 * MIB && n + size < bytes) { const l = SHAPES[shape](k++); rows.push(l); size += l.length + 1; } fs.writeSync(out, rows.join('\n') + '\n'); n += size; } } finally { fs.closeSync(out); }
  return { fp, lines: k, bytes: fs.statSync(fp).size };
}

// THE HOLD OF A TURN (r14286 / r14289, as test-transcript-history-slices reads it)
const SCHED_FD = (() => { try { return fs.openSync('/proc/thread-self/schedstat', 'r'); } catch { return null; } })();
const schedBuf = Buffer.alloc(128);
const cpuWaitMs = () => {
  if (SCHED_FD === null) return null;
  try { const n = fs.readSync(SCHED_FD, schedBuf, 0, schedBuf.length, 0); const w = Number(schedBuf.toString('latin1', 0, n).trim().split(/\s+/)[1]); return Number.isFinite(w) ? w / 1e6 : null; } catch { return null; }
};
console.log(`each turn judged by ${cpuWaitMs() !== null ? 'its hold (the wall gap less the main thread\'s own wait for a CPU)' : 'its wall gap (this machine keeps no count of the wait for a CPU)'}`);
const past = [];   // every hold of a step of the road that is over the law, whatever the measure says of it
/** one step: its answer, the longest hold of a turn, the turns, the whole time */
async function step(name, fn) {
  const r = { name, longest: 0, wall: 0, turns: 0, ms: 0 };
  let spin = true, last = performance.now(), lastWait = cpuWaitMs();
  const t0 = last;
  const look = () => { const t = performance.now(), w = cpuWaitMs(), gap = t - last, waited = w !== null && lastWait !== null ? Math.max(0, w - lastWait) : 0; const hold = Math.max(0, gap - waited); if (hold > r.longest) { r.longest = hold; r.wall = gap; } r.turns++; last = t; lastWait = w; };
  const tick = () => { look(); if (spin) setImmediate(tick); };
  setImmediate(tick);
  try { r.out = await fn(); } finally { spin = false; }
  r.ms = Math.round(performance.now() - t0);
  await new Promise((z) => setImmediate(z)); look();
  for (const k of ['longest', 'wall']) r[k] = Math.round(r[k]);
  console.log(`  · ${name}: the longest hold ${r.longest} ms, the law ${LAW_MS}${r.longest >= LAW_MS ? ': PAST IT' : ''} (its wall gap ${r.wall} ms), ${r.turns} turns, ${r.ms} ms in all; the hub's heap ${Math.round(process.memoryUsage().heapUsed / MIB)} MB`);
  if (r.longest >= LAW_MS && !/^[②③]/.test(name)) past.push(`${name}: ${r.longest} ms`);
  return r;
}
{
  const R = await step('② control: a planted 300 ms hold', async () => { await new Promise((z) => setImmediate(z)); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300); await new Promise((z) => setImmediate(z)); return true; });
  ok(R.longest >= 280, `② CONTROL: a planted hold of 300 ms is read as ${R.longest} ms`);
}

const C = require(path.join(REPO, 'src/adapters/codex.js'));
const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
const pool = C.transcriptPool();
ok(!!pool && !pool.inPlace, 'premise: the real transcript worker answers, off this loop');
/** the part of a file as a window's own list takes it (src/adapters/codex.js _partPaged's loop), from its first byte to its last */
async function readPart(fp) {
  const st = fs.statSync(fp), records = [];
  let token = null, start = 0, total = Infinity, facts = null;
  while (start < total) {
    const r = await pool.call('boundedParsedPage', { fp, start, count: 8192, maxBytes: 4 * MIB, capMb: 768, slot: 'view', entry: true, dropSubagent: true, ...(token ? { token } : { part: { from: 0, to: st.size } }) });
    if (!r || r.gone) throw new Error('the worker\'s snapshot was gone');
    token = r.token; total = r.total; if (r.facts) facts = r.facts;
    for (const x of r.records) records.push(x);
    start = r.next > start ? r.next : start + 8192;
  }
  return { records, facts };
}
let piece = null;   // THE MEASURE: how long one piece of the work holds the loop on this machine
const stands = (r) => r.longest < piece / 2, by = (r) => `(the longest hold ${r.longest} ms, the law ${LAW_MS}; half of one piece of the work is ${Math.round(piece / 2)})`;
for (const [shape, mib] of [['work', 64], ['work', 32], ...['talk', 'long'].flatMap((s) => [[s, 32], [s, 64]])]) {   // the measure's own file first
  const f = build(shape, mib * MIB);
  console.log(`① «${shape}», ${mib} MiB: ${f.lines} lines, ${f.bytes} bytes`);
  const A = await step('the part taken from the worker, in pages', () => readPart(f.fp));
  ok(A.out.records.length === f.lines, `① ${shape} ${mib} MiB, premise: the part read is the file whole`, { got: A.out.records.length, of: f.lines });
  const mm = createMessageManager('claude', 'view-own', { threadId: SID });
  const V = await step('the conversion, in its slices', () => mm.convertHistoryAsync(A.out.records));
  const P = await step('a page of the list, as it is sent', async () => JSON.stringify(mm.slice(Math.floor(mm.total / 2), 50)).length);
  const M = await step('the list\'s map, as it is sent', async () => JSON.stringify(mm.turnMap()).length);
  console.log(`  · ${mm.total} cards; the map ${Math.round(M.out / 1024)} KB, the page ${Math.round(P.out / 1024)} KB`);
  if (piece === null) {
    const one = createMessageManager('claude', 'view-one-piece', { threadId: SID });
    const R = await step('③ RED: the same conversion in one piece', async () => { await new Promise((z) => setImmediate(z)); return one.convertHistory(A.out.records); });
    piece = R.longest;
    ok(piece >= 3 * V.longest && R.turns < V.turns && one.total === mm.total, `③ RED: without its slices the conversion of ${mib} MiB holds the loop ${piece} ms at once, in ${R.turns} turns; in its slices ${V.longest} ms at the longest, in ${V.turns}`, { cards: [one.total, mm.total] });
  }
  for (const [what, r] of [['the pages from the worker', A], ['the conversion', V], ['a page', P], ['the map', M]]) ok(stands(r), `① ${shape} ${mib} MiB: ${what} — no turn holds the loop for half of that one piece ${by(r)}`);
  fs.rmSync(f.fp, { force: true });
}

const SS = require(path.join(REPO, 'src/session-store.js')), { createTranscriptService, ownListOf } = require(path.join(REPO, 'src/transcript-service.js'));
const service = createTranscriptService({ activeSessions: new Map(), createSessionMessages: (x) => new SS.SessionMessages(x, undefined, {}), hosts: null });
for (const [i, shape] of Object.keys(SHAPES).entries()) {
  const f = build(shape, 62 * MIB), conv = SID.replace(/^a/, String(i + 1)), id = `view-${conv}`, fp = SS.transcriptPathOf(conv, CWD);
  fs.mkdirSync(path.dirname(fp), { recursive: true }); fs.renameSync(f.fp, fp);
  await SS.warmSessionJsonlAsync(conv, CWD, null);   // as its window's attach had
  const st = fs.statSync(fp), stamp = { ino: st.ino, dev: st.dev, byte: 0, skipped: 0, runCut: null, held: false }, list = await ownListOf({ id, conv, cwd: CWD, stamp });
  const rs = list && SS.noteViewStamp(id, conv, stamp, list), ref = () => ({ backend: 'claude', sessionId: conv, cwd: CWD, memo: {} });
  ok(typeof rs === 'string' && st.size > 61 * MIB && st.size <= 64 * MIB, `④ ${shape}, premise: a window's list of the whole file, ${f.lines} lines, ${st.size} bytes`, rs);
  const top = (r) => r.out && !r.out.refused && !r.out.notLoaded && r.out.messages.length === 50 && r.out.total > f.lines / 3;
  const A = await step(`④ «${shape}»: a page from its top`, () => service.page(ref(), { offset: '0', limit: '50', rs, sid: id }));
  const B = await step(`④ «${shape}»: the same again`, () => service.page(ref(), { offset: '0', limit: '50', rs, sid: id }));
  const M = await step(`④ «${shape}»: its map`, () => service.turnmap(ref(), { rs, sid: id }));
  const Q = await step(`④ «${shape}»: a search in it`, () => service.searchIndexed(ref(), '12', { rs, sid: id }));
  ok(top(A) && top(B) && A.out.total === B.out.total && M.out.total === A.out.total && M.out.turns.length > 0 && Q.out.total === A.out.total && Q.out.matches.length > 0, `④ ${shape}, premise: each ask was answered from the list: ${A.out && A.out.total} cards`, [A.out && A.out.refused, A.out && A.out.notLoaded, B.out && B.out.total, M.out && M.out.total, Q.out && Q.out.total]);
  for (const [what, r] of [['a page', A], ['the page again', B], ['the map', M], ['a search', Q]]) ok(stands(r), `④ ${shape}: ${what} by the window's mark, up to the answer (its text is not written here) — no turn holds the loop for half of one piece ${by(r)}`);
  fs.rmSync(fp, { force: true });
}
try { pool.close(); } catch { }
console.log(past.length ? `PAST THE LAW of ${LAW_MS} ms a turn: ${past.join(' · ')}` : `no step of the road held the loop for the ${LAW_MS} ms of the law`);
report();
