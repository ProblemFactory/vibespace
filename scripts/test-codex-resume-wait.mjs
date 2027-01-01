#!/usr/bin/env node
// test-codex-resume-wait — r12881 (lane lg-providers, 主开发 r12883): A CODEX CONVERSATION WHOSE HISTORY TAKES LONGER THAN TWO MINUTES
// TO LOAD CAN BE RESUMED. The incident: «Error: thread/resume timed out after 120000ms», five tries, each ending ~124 s after its start,
// an 825 MB history — the wrapper (data/bin/codex-chat-wrapper.js) gave thread/resume a FIXED two minutes, told the page nothing while it
// waited, and joined the app-server's reply into a line by a concat at EVERY chunk (quadratic) with no word for a line too large to decode.
// FAST: the REAL wrapper against a stand-in app-server (node -e), each leg with its red or control:
//   ① THE LINE READER, IN PROCESS (r12958 (1), (7)): the wrapper's own reader block (read by its two markers) fed hand-cut chunks — a
//      newline at a chunk's first and last byte, several lines in a chunk, an empty line, a character cut between chunks, a carriage
//      return; a line ten times a lowered bound: never more than the bound plus one chunk held, named with its count, no join, the next
//      line read; the release's per-chunk join (its text quoted below) against the cured reader over the same 8 MB line — its copies grow
//      with the square of the line; and through the REAL wrapper AFTER ready: the record, no exit, the next line read
//   ② NO DEADLINE OF OURS for a resume (the start's deadline shortened: a resume answered later still lands; CONTROL: a fresh start
//      answered as late fails at its deadline), the person TOLD (the loading record: the history file's bytes, its start; landed: ms)
//   ③ AN INTERRUPT FRAME WHILE IT LOADS (any sender's — 主开发 r12897 B1) does NOT end the load: held at the ready gate as before, the
//      resume lands (a person's Cancel is the conversation's own end, the page's road — test-turn-truth-ui)
//   ④ THE APP-SERVER's EXIT while it loads: said once (why exit, its code) — never the bare English of a timed-out call
//   ⑤ A LINE TOO LARGE TO DECODE (the bound lowered for the leg): named with its size, that try ends, no raw line, and the LOCAL app-server
//      ended before the wrapper exits (r12897 B2); a REFUSED resume (a boot that failed) ends it too
//   ⑥ excludeTurns ON THE MEASURE (主开发 r12916 R1: measured at 0.177.3 — accepted, every read field kept, the reply 1946 B): asked of a
//      CLI whose initialize reply states 0.177.3 or later; never of 0.172.0 (LISTED in a table, not measured), an older one, or none
//   ⑦ the normalizer: an ended resume is ONE notice (its facts); loading / loaded are never a card
//   ⑧ the hub and the page by their text: the record kept and said, the attach carries it, the adapter names the file it knows, the
//      line's Cancel is the Stop frame and its seconds the page's own; the six sentences in three languages
//   ⑪ THE THREAD'S FOLDER (主开发 r14859, unit one): through the REAL codex-events reader and the REAL Task Groups store, a command
//      run elsewhere moves nothing — the conversation stays its folder group's member (the report), a command inside ANOTHER
//      group's folder row hands it nothing of that group (THE FENCE), before and after a restore from the meta the reader wrote;
//      the thread's own records still move it; THE REPORT'S OWN DOOR, the REAL agent task route, logs the member's progress
//      (r14862 (1)); THE FENCE'S PREMISE pinned — the wrapper assigns the thread's folder once, buildTurnContext reads it (red: a
//      planted second assignment). RED: a copy of the reader with the release's line (a folder from any record)
//   ⑫ THE THREAD'S OWN FOLDER AT A RESUME (主开发 r14865 / r14868, unit three): over planted rollouts, the REAL store hook and the
//      REAL probe line — moved back only on the proof (a second start writes and says nothing), the same by its real path, kept and
//      said once (gone after a home rename, not a directory, not found, only a copied meta, a paired machine), a sub-agent's own
//      meta; and through the REAL start road (the wrapper's CODEX_WEBUI_CWD). REDs: copies of the step and of the adapter's reader.
//      ROUND 388 (主开发 r14880): a compressed rollout kept with NO synchronous call (its sync open made to throw), a meta past the
//      head's bound, a failed read and the read's bound, the probe's «not read» (own and handed; a shut folder; a wedged line, its
//      label never a path), a dash-led path, the shared child equal to the base's probe, another machine's copy, the words, the cap
//   ⑬ BACK INTO A RUN THAT STANDS ON ITS MACHINE (row B-a69b): the real adapter's marks through the real wrapper: nothing of this window's is put on that run,
//      by its resume or by a turn, until a person sets a permission there. CONTROL: a resume of our own carries them all
import './scratch.mjs';
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { verdictOf, gateOf } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
import { noProcessPid } from './lib/no-process.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.log(`  ✗ ${n}${e !== undefined ? ` — ${typeof e === 'string' ? e : JSON.stringify(e)}`.slice(0, 700) : ''}`); } };
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const JS = (x) => JSON.stringify(x);   // r13238's legs compare lists by their text
const MK = mutantCopies('codex-resume-wait', REPO);
const WRAPPER = path.join(REPO, 'data/bin/codex-chat-wrapper.js');
const WSRC = read('data/bin/codex-chat-wrapper.js');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-codex-resume-'));

// THE STAND-IN APP-SERVER — its answers set by env: CX_RESUME (big | hold | never | exit | toolarge | refuse), CX_START (hold), CX_HOLD_MS,
// CX_BIG_BYTES, CX_UA (the initialize reply's userAgent; '' = none), CX_RPC (a file each request is logged to), CX_TERM (a file written
// at its end, by any road: «term» for a SIGTERM, «ended» otherwise), CX_STAY (ms it outlives its stdin's end)
const STUB = `
const fs = require('fs');
const E = process.env, rpc = E.CX_RPC || '';
const mark = (how) => { if (E.CX_TERM) try { if (!fs.existsSync(E.CX_TERM)) fs.writeFileSync(E.CX_TERM, how); } catch { } };
process.on('SIGTERM', () => { mark('term'); process.exit(0); });
process.on('exit', () => mark('ended'));   // 主开发 r13153: its END by any road (the wrapper ends its stdin first, then SIGTERM)
if (E.CX_STAY) process.stdin.on('end', () => setTimeout(() => process.exit(0), Number(E.CX_STAY)));   // outlives its stdin's end on its own bound: only a SIGTERM ends it sooner
const send = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
let buf = '';
process.stdin.on('data', (d) => {
  buf += d; let i;
  while ((i = buf.indexOf('\\n')) !== -1) {
    const line = buf.slice(0, i); buf = buf.slice(i + 1); if (!line.trim()) continue;
    let m; try { m = JSON.parse(line); } catch { continue; }
    if (rpc && m.method) try { fs.appendFileSync(rpc, JSON.stringify({ method: m.method, params: m.params || null }) + '\\n'); } catch { }
    if (m.id === undefined) continue;
    if (m.method === 'initialize') { send({ id: m.id, result: E.CX_UA ? { userAgent: E.CX_UA } : {} }); continue; }
    if (m.method === 'thread/resume' || m.method === 'thread/fork') {
      const mode = E.CX_RESUME || 'hold', hold = Number(E.CX_HOLD_MS) || 0;
      if (mode === 'never') continue;
      if (mode === 'bigafter') {   // answered at once; then an over-bound line, then a notification the wrapper records
        send({ id: m.id, result: { thread: { id: m.params.threadId } } });
        setTimeout(() => { process.stdout.write(JSON.stringify({ method: 'thread/sample/textDelta', params: { pad: 'z'.repeat(Number(E.CX_BIG_BYTES) || 1024) } }) + '\\n'); send({ method: 'turn/plan/updated', params: { plan: [{ step: 'after the large line', status: 'pending' }] } }); }, 300);
        continue;
      }
      if (mode === 'refuse' && !(E.CX_REFUSE_TIMES && (globalThis.refusedSoFar = (globalThis.refusedSoFar || 0) + 1) > Number(E.CX_REFUSE_TIMES))) { setTimeout(() => send({ id: m.id, error: { code: -32600, message: process.env.CX_REFUSE_AS ? process.env.CX_REFUSE_AS.replace('<id>', m.params.threadId) : 'no rollout found for thread id ' + m.params.threadId } }), hold); continue; }
      if (mode === 'exit' || (mode === 'refuse' && E.CX_THEN === 'exit')) { setTimeout(() => process.exit(3), hold); continue; }
      if (mode === 'big' || mode === 'toolarge') {
        const pad = 'x'.repeat(Number(E.CX_BIG_BYTES) || 1024);
        setTimeout(() => process.stdout.write(JSON.stringify({ id: m.id, result: { thread: { id: m.params.threadId, turns: [{ pad }] } } }) + '\\n'), hold);
        continue;
      }
      setTimeout(() => send({ id: m.id, result: { thread: { id: m.params.threadId } } }), hold);
      continue;
    }
    if (m.method === 'thread/start') { const hold = E.CX_START === 'hold' ? Number(E.CX_HOLD_MS) || 0 : 0; setTimeout(() => send({ id: m.id, result: { thread: { id: 'th-new' } } }), hold); continue; }
    if (m.method === 'thread/goal/get') { send({ id: m.id, result: { goal: null } }); continue; }
    if (m.method === 'thread/queue/list') { send({ id: m.id, result: { data: [], nextCursor: null } }); continue; }
    send({ id: m.id, result: {} });
  }
});
`;

let runs = 0;
/** one REAL wrapper (or a copy) against the stand-in → { records(), rpc(), exit (a promise of {code, signal}), w, send(o), stop() } */
function runWrapper({ wrapper = WRAPPER, env = {}, resumeId = 'th-old' } = {}) {
  const n = ++runs, dir = path.join(TMP, `r${n}`); fs.mkdirSync(dir, { recursive: true });
  const rpcFile = path.join(dir, 'rpc.log');
  const w = spawn(process.execPath, [wrapper, path.join(dir, 'w.buf'), path.join(dir, 'w.json'), process.execPath, '-e', STUB], {
    stdio: ['pipe', 'pipe', 'pipe'],
    env: { ...process.env, CODEX_WEBUI_CWD: dir, VIBESPACE_API: '', VIBESPACE_SESSION_TOKEN: '', VIBESPACE_SKIP_AGENT_HOOKS: '1', CODEX_WEBUI_RESUME_ID: resumeId, CX_RPC: rpcFile, ...env },
  });
  let out = ''; w.stdout.on('data', (d) => { out += d; });
  let err = ''; w.stderr.on('data', (d) => { err += d; });
  const exit = new Promise((res) => w.on('exit', (code, signal) => res({ code, signal })));
  const records = () => out.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const loads = () => records().filter((r) => r.type === 'event_msg' && r.payload && r.payload.type === '_resume_loading').map((r) => r.payload);
  const failed = () => records().filter((r) => r.type === 'event_msg' && r.payload && r.payload.type === 'task_failed').map((r) => r.payload.error);
  const rpc = () => { try { return fs.readFileSync(rpcFile, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  const waitFor = async (pred, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pred()) return true; await sleep(30); } return pred(); };
  const send = (o) => { try { w.stdin.write(JSON.stringify(o) + '\n'); } catch { } };
  const stop = () => { try { w.kill('SIGKILL'); } catch { } };
  return { w, dir, exit, records, loads, failed, rpc, waitFor, send, stop, err: () => err };
}

// ① THE LINE READER, IN PROCESS — the wrapper's OWN block, read by its markers and written as a copy outside the tree (mutantCopies): a
// factory handed the bound and the two receivers it calls
console.log('① THE LINE READER, IN PROCESS — hand-cut chunks, the bound (nothing held past it), the release\'s join against the cured one');
{
  const BEGIN = '// ── THE LINE READER (r12881; r12958 (1)): BEGIN', END = '// ── THE LINE READER: END';
  const a = WSRC.indexOf(BEGIN), b = WSRC.indexOf(END);
  if (a < 0 || b < a) throw new Error('the wrapper\'s line reader markers are missing');
  const block = WSRC.slice(a, b);
  const factory = MK.write('data/bin/codex-chat-wrapper.js', `module.exports = function make({ LINE_MAX_BYTES, handleStdoutLine, lineTooLarge }) {\n${block}\n  return { takeChildBytes, held: () => lineParts.reduce((n, p) => n + p.length, 0) };\n};\n`, 'reader-block');
  const make = require(factory);
  const run = (chunks, bound = 1 << 20) => {
    const lines = [], large = []; let maxHeld = 0;
    const r = make({ LINE_MAX_BYTES: bound, handleStdoutLine: (l) => lines.push(l), lineTooLarge: (n) => large.push(n) });
    for (const c of chunks) { r.takeChildBytes(Buffer.isBuffer(c) ? c : Buffer.from(c)); maxHeld = Math.max(maxHeld, r.held()); }
    return { lines, large, maxHeld };
  };
  const euro = Buffer.from('€', 'utf8');   // three bytes, cut between chunks below
  const cut = run(['\n{"a":1}', '\n', '{"b":2}\n{"c":3}\n\n{"d":', '4}\r\n{"e":"x', Buffer.from([euro[0]]), Buffer.concat([euro.subarray(1), Buffer.from('"}\n')])]);
  ok(JSON.stringify(cut.lines) === JSON.stringify(['{"a":1}', '{"b":2}', '{"c":3}', '{"d":4}', '{"e":"x€"}']) && cut.large.length === 0,
    'hand-cut chunks: a newline at a chunk\'s first byte and at its last, several lines in one chunk, an empty line (dropped), a carriage return (trimmed), a three-byte character cut between chunks (whole) — each line once, in order', cut);
  const bound = 4096, chunk = 1000;
  const big = [];
  for (let k = 0; k < 41; k++) big.push('x'.repeat(chunk));   // a line of 41 000 bytes: ten times the bound and more
  big.push('\n{"next":true}\n');
  const over = run(big, bound);
  ok(over.large.length === 1 && over.large[0] === 41 * chunk && over.maxHeld <= bound + chunk && JSON.stringify(over.lines) === JSON.stringify(['{"next":true}']),
    `r12958 (1): a line ten times the bound is named ONCE with its count (${over.large[0]} B), the reader never holding more than the bound plus one chunk (held at most ${over.maxHeld} B), no join; the next line read`, over);
  // the release's reader, QUOTED (data/bin/codex-chat-wrapper.js at the release b10f4422f): the open line joined again at every chunk
  const releaseJoin = (chunks) => { let buf = Buffer.alloc(0); let n = 0; for (const c of chunks) { buf = buf.length ? Buffer.concat([buf, c]) : c; let idx; while ((idx = buf.indexOf(10)) !== -1) { buf.subarray(0, idx).toString('utf8'); buf = buf.subarray(idx + 1); n++; } } return n; };
  const piece = Buffer.alloc(16384, 0x79), eight = []; for (let k = 0; k < 512; k++) eight.push(piece); eight.push(Buffer.from('\n'));
  const t0 = process.hrtime.bigint(); const nRel = releaseJoin(eight); const tRel = Number(process.hrtime.bigint() - t0) / 1e6;
  const t1 = process.hrtime.bigint(); const cured = run(eight, 1 << 30); const tCur = Number(process.hrtime.bigint() - t1) / 1e6;
  ok(nRel === 1 && cured.lines.length === 1 && cured.lines[0].length === 512 * 16384 && cured.large.length === 0 && tRel > tCur * 5,
    `RED (the release's per-chunk join, quoted): one 8 MB line in 512 chunks takes ${tRel.toFixed(0)} ms against the cured reader's ${tCur.toFixed(0)} ms — over five times (its copies grow with the square of the line)`, { tRel, tCur });
}

console.log('②–⑥ THE RESUME — no deadline of ours, the person told, cancel, the app-server\'s exit, a line too large, excludeTurns on the measure');
const historyFile = path.join(TMP, 'rollout-2026-12-12T10-00-00-th-old.jsonl');
fs.writeFileSync(historyFile, 'y'.repeat(123457));
const markOf = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };   // the stand-in's end mark, or null
// r13153's RED: a copy of the wrapper whose boot catch exits WITHOUT its end road (the local app-server left behind it)
const ASKED_ONCE = MK.write('data/bin/codex-chat-wrapper.js', anchored(WSRC, '(isFork ? asked : askedAgain(asked, params))', 'asked', 'asked once'), 'asked-once'), FORK_AGAIN = MK.write('data/bin/codex-chat-wrapper.js', anchored(WSRC, '(isFork ? asked : askedAgain(asked, params))', 'askedAgain(asked, params)', 'a fork like a resume'), 'fork-again');
const NOT_TOLD_APART = MK.write('data/bin/codex-chat-wrapper.js', anchored(WSRC, 'const open = heldElsewhere(e);', 'const open = false;', 'one refusal like any other'), 'not-told-apart');
const NO_END_ROAD = MK.write('data/bin/codex-chat-wrapper.js', anchored(WSRC, '  endChildThen(() => process.exit(1));\n', '  process.exit(1);\n', 'the boot catch without its end road'), 'no-end-road');
// …and one that tells this window's own permission once the resume landed, whosever run it is (B-a69b)
const NO_MODE_GUARD = MK.write('data/bin/codex-chat-wrapper.js', anchored(WSRC, '  if (!asItRuns) meta.permissionMode = permissionMode;', '  meta.permissionMode = permissionMode;', 'the mode of a run gone back into'), 'no-mode-guard');
// …and one that takes the window's own mode for that run's
const AS_OURS = MK.write('data/bin/codex-chat-wrapper.js', anchored(anchored(WSRC, 'let currentPermission = asItRuns ? NOT_READ : ', 'let currentPermission = ', 'a run nobody read under this window\'s own mode'), 'const picked = intoARun ? NOT_READ : currentPermission;', 'const picked = currentPermission;', '…taken up under it'), 'as-ours');
const legs = await Promise.all([
  // ② a resume answered after the (shortened) start deadline still lands; the loading record says the file's bytes
  (async () => {
    const r = runWrapper({ env: { VIBESPACE_CODEX_START_TIMEOUT_MS: '300', CX_RESUME: 'hold', CX_HOLD_MS: '1200', CODEX_WEBUI_RESUME_FILE: historyFile } });
    await r.waitFor(() => r.loads().some((l) => l.state === 'loaded'), 8000);
    const out = { loads: r.loads(), failed: r.failed() }; r.stop(); await r.exit; return out;
  })(),
  // ② CONTROL: a fresh start answered as late fails at its deadline
  (async () => {
    const r = runWrapper({ resumeId: '', env: { VIBESPACE_CODEX_START_TIMEOUT_MS: '300', CX_START: 'hold', CX_HOLD_MS: '1200' } });
    const exit = await Promise.race([r.exit, sleep(8000).then(() => null)]);
    const out = { loads: r.loads(), failed: r.failed(), exit }; r.stop(); return out;
  })(),
  // ③ an interrupt frame while it loads: held at the ready gate — the load is not ended, the resume lands
  (async () => {
    const r = runWrapper({ env: { CX_RESUME: 'hold', CX_HOLD_MS: '1500' } });
    await r.waitFor(() => r.loads().some((l) => l.state === 'loading'), 8000);
    r.send({ type: 'interrupt' });
    await r.waitFor(() => r.loads().some((l) => l.state === 'loaded'), 8000);
    const out = { loads: r.loads(), failed: r.failed() }; r.stop(); await r.exit; return out;
  })(),
  // ② r12958 (3): the size read HELD (a stalled mount's stand-in): the loading record and the ask go out at once, the size never after landing
  (async () => {
    const r = runWrapper({ env: { CX_RESUME: 'hold', CX_HOLD_MS: '300', CODEX_WEBUI_RESUME_FILE: historyFile, VIBESPACE_CODEX_SIZE_READ_HOLD_MS: '1200' } });
    await r.waitFor(() => r.loads().some((l) => l.state === 'loaded'), 8000);
    await sleep(1300);   // past the held read: no size record may re-open the landed load
    const out = { loads: r.loads(), rpc: r.rpc().map((x) => x.method) }; r.stop(); await r.exit; return out;
  })(),
  // ④ the app-server exits while it loads
  (async () => {
    const r = runWrapper({ env: { CX_RESUME: 'exit', CX_HOLD_MS: '200' } });
    const exit = await Promise.race([r.exit, sleep(8000).then(() => null)]);
    const out = { loads: r.loads(), failed: r.failed(), exit }; r.stop(); return out;
  })(),
  // ⑤ a reply line over the decode bound (lowered for the leg to 64 KB) — and the local app-server ended before the wrapper exits
  (async () => {
    const term = path.join(TMP, 'term-5');
    const r = runWrapper({ env: { CX_RESUME: 'toolarge', CX_HOLD_MS: '800', CX_BIG_BYTES: String(200 * 1024), VIBESPACE_CODEX_LINE_MAX_BYTES: String(64 * 1024), CX_TERM: term } });
    await r.waitFor(() => r.loads().some((l) => l.state === 'loading'), 8000);
    r.send({ type: 'chat-input', text: 'sent while it loads', msgId: 'm-held-1' });   // r12958 (5): counted as not sent
    const exit = await Promise.race([r.exit, sleep(12000).then(() => null)]);
    const out = { loads: r.loads(), failed: r.failed(), exit, ended: markOf(term), metaAfter: (() => { try { return JSON.parse(fs.readFileSync(path.join(r.dir, 'w.json'), 'utf8')); } catch { return null; } })() }; r.stop(); return out;
  })(),
  // ⑤ a refused resume (a boot that failed): its words as today, and the local app-server ended before the wrapper exits
  (async () => {
    const term = path.join(TMP, 'term-5b');
    const r = runWrapper({ env: { CX_RESUME: 'refuse', CX_HOLD_MS: '800', CX_TERM: term } });
    await r.waitFor(() => r.loads().some((l) => l.state === 'loading'), 8000);
    r.send({ type: 'chat-input', text: 'one', msgId: 'm-r1' }); r.send({ type: 'chat-input', text: 'two', msgId: 'm-r2' });   // r12958 (5): ONE notice
    const exit = await Promise.race([r.exit, sleep(12000).then(() => null)]);
    const out = { loads: r.loads(), failed: r.failed(), exit, ended: markOf(term), metaAfter: (() => { try { return JSON.parse(fs.readFileSync(path.join(r.dir, 'w.json'), 'utf8')); } catch { return null; } })() }; r.stop(); return out;
  })(),
  // ⑤b r12958 (1) through the REAL wrapper AFTER ready: an over-bound line — the record, no exit, the next line read
  (async () => {
    const r = runWrapper({ env: { CX_RESUME: 'bigafter', CX_BIG_BYTES: String(200 * 1024), VIBESPACE_CODEX_LINE_MAX_BYTES: String(64 * 1024) } });
    await r.waitFor(() => r.records().some((x) => x.type === 'event_msg' && x.payload && x.payload.type === 'plan_updated'), 8000);
    const evs = r.records().filter((x) => x.type === 'event_msg').map((x) => x.payload);
    const alive = r.w.exitCode === null && r.w.signalCode === null;
    const out = { large: evs.filter((q) => q.type === '_line_too_large'), plan: evs.filter((q) => q.type === 'plan_updated'), alive, failed: r.failed() }; r.stop(); await r.exit; return out;
  })(),
  // ⑥ excludeTurns: the measured version (the userAgent's form, measured: «<client>/0.177.3 (…)»), a listed-not-measured one, an older one, none,
  //   and r12958 (4)'s numbers (a text compare would fail them): 0.99.9, 0.200.0, 1.0.0, two parts, garbage, a pre-release of the floor
  ...['claude-code-webui/0.177.3 (Ubuntu 26.4.0; x86_64) unknown (claude-code-webui; 2.0.0)', 'claude-code-webui/0.172.0 (Linux)', 'claude-code-webui/0.150.1 (Linux)', '',
    'claude-code-webui/0.99.9 (Linux)', 'claude-code-webui/0.200.0 (Linux)', 'claude-code-webui/1.0.0', 'claude-code-webui/0.177 (Linux)', 'claude-code-webui/latest (Linux)', 'claude-code-webui/0.177.3-alpha.1 (Linux)',
    'claude-code-webui/0.177.3-alpha.1 (Linux; x86_64) node/0.200.0 (x64)'].map((ua) => (async () => {
    const r = runWrapper({ env: { CX_RESUME: 'hold', CX_HOLD_MS: '0', CX_UA: ua } });
    await r.waitFor(() => r.rpc().some((x) => x.method === 'thread/resume') && r.loads().some((l) => l.state === 'loading'), 8000);
    const resume = r.rpc().find((x) => x.method === 'thread/resume'), loading = r.loads().find((l) => l.state === 'loading'); r.stop(); await r.exit;
    return { ua, asked: !!(resume && resume.params && resume.params.excludeTurns === true), threadId: resume && resume.params && resume.params.threadId, said: loading ? loading.excludeTurns : null };
  })()),
  // ⑥ r12958 (2): a FORK at the measured version is never asked (the measure asked thread/resume alone)
  (async () => {
    const r = runWrapper({ env: { CX_RESUME: 'hold', CX_HOLD_MS: '0', CX_UA: 'claude-code-webui/0.177.3 (Linux)', CODEX_WEBUI_FORK: '1' } });
    await r.waitFor(() => r.rpc().some((x) => x.method === 'thread/fork'), 8000);
    const fork = r.rpc().find((x) => x.method === 'thread/fork'); r.stop(); await r.exit;
    return { forked: !!fork, asked: !!(fork && fork.params && fork.params.excludeTurns === true) };
  })(),
  // ⑤ 主开发 r13153: THE END ROAD's SIGTERM RUNG — a stand-in that OUTLIVES its stdin's end (3 s on its own bound) is ended by the
  // wrapper's SIGTERM before the wrapper exits; and the RED, the same stand-in under a wrapper whose boot catch skips the end road
  ...[null, NO_END_ROAD].map((wrapper, k) => (async () => {
    const term = path.join(TMP, `term-5-stay-${k}`);
    const r = runWrapper({ ...(wrapper ? { wrapper } : {}), env: { CX_RESUME: 'toolarge', CX_HOLD_MS: '800', CX_BIG_BYTES: String(200 * 1024), VIBESPACE_CODEX_LINE_MAX_BYTES: String(64 * 1024), CX_TERM: term, CX_STAY: '3000' } });
    const exit = await Promise.race([r.exit, sleep(12000).then(() => null)]);
    const atExit = markOf(term);
    for (let w = 0; w < 8000 && markOf(term) === null; w += 50) await sleep(50);   // the RED's stand-in ends on its own bound — nothing is left
    r.stop(); return { exit, atExit, later: markOf(term) };
  })()),
  // ⑬ B-a69b: back into a run that stands (the adapter's own marks), a message sent; the same after a person set a mode; CONTROL: a resume of our own; RED: the
  // first again, over the copy. What the window is TOLD is read from the records after the landed resume, and from the side file written after them (the one the
  // start writes already holds the thread, and no mode yet)
  ...[[true, null], [true, 'yolo'], [false, null], [true, null, NO_MODE_GUARD], [true, null, AS_OURS]].map(([asItRuns, mode, wrapper]) => (async () => {
    const own = new (require(path.join(REPO, 'src/adapters/codex.js')).CodexAdapter)({ codexCmd: 'codex' }).buildSessionArgs({ mode: 'chat', cwd: TMP, resumeId: 'th-old', permissionMode: 'read-only', model: 'gpt-x', effort: 'high', outputStyle: 'friendly', sessionName: 'A name', asItRuns }).env;
    const r = runWrapper({ ...(wrapper ? { wrapper } : {}), env: { ...own, CODEX_WEBUI_CWD: TMP, CX_RESUME: 'hold', CX_HOLD_MS: '0' } }), asked = (m) => (r.rpc().find((x) => x.method === m) || {}).params || null;
    const told = () => { const all = r.records(), at = all.findIndex((x) => x.type === 'event_msg' && x.payload && x.payload.type === '_resume_loading' && x.payload.state === 'loaded'); return at < 0 ? [] : all.slice(at).filter((x) => x.type === 'session_meta' || x.type === 'wrapper_meta').map((x) => `${x.type} ${x.payload.permissionMode || '-'}`); };
    const side = path.join(r.dir, 'w.json'), laid = () => { try { return fs.statSync(side).mtimeMs; } catch { return 0; } };
    await r.waitFor(() => told().length >= 2, 8000); const was = laid();
    if (mode) r.send({ type: 'set-permission-mode', mode });
    r.send({ type: 'chat-input', text: 'go on', msgId: 'm-13' }); await r.waitFor(() => !!asked('turn/start') && laid() > was, 8000);
    const out = { mark: own.CODEX_WEBUI_AS_IT_RUNS || '', own: ['PERMISSION_MODE', 'APPROVAL_POLICY', 'SANDBOX', 'MODEL', 'EFFORT', 'PERSONALITY'].filter((k) => own[`CODEX_WEBUI_${k}`]).join(' '), resume: asked('thread/resume'), turn: asked('turn/start'),
      told: [...new Set(told())].join(', '), side: laid() > was ? String(JSON.parse(fs.readFileSync(side, 'utf8')).permissionMode) : 'never written after it' }; r.stop(); await r.exit; return out;
  })()),
  // ⑤ row B-449d: refused because another program has that conversation open; and the same where the wrapper does not tell it apart
  // …and one whose holder is just ending: refused twice, then taken
  ...[null, NOT_TOLD_APART, 'ending'].map((which, k) => (async () => {
    const term = path.join(TMP, `term-5-open-${k}`), r = runWrapper({ ...(which === NOT_TOLD_APART ? { wrapper: which } : {}), env: { CX_RESUME: 'refuse', CX_REFUSE_AS: 'thread <id> already has an active writer', ...(which === 'ending' ? { CX_REFUSE_TIMES: '2' } : {}), CX_HOLD_MS: '50', CX_TERM: term } });
    if (which === 'ending') await r.waitFor(() => r.loads().some((l) => l.state === 'loaded' || l.state === 'ended'), 12000);
    const exit = which === 'ending' ? null : await Promise.race([r.exit, sleep(12000).then(() => null)]), out = { loads: r.loads(), failed: r.failed(), exit, ended: markOf(term) }; r.stop(); return out;
  })()),
  // …and what happens in the three seconds in which it is asked again: a message is typed; the app-server goes at the second ask; the window is closed; and a fork, which is asked once. Then the two copies: asked once, and a fork asked again
  ...[['typed'], ['server-goes', { CX_REFUSE_TIMES: '1', CX_THEN: 'exit' }], ['closed'], ['fork', { CODEX_WEBUI_FORK: '1' }], ['once', { CX_REFUSE_TIMES: '2' }, ASKED_ONCE], ['fork', { CODEX_WEBUI_FORK: '1' }, FORK_AGAIN]].map(([what, more = {}, wrapper = null]) => (async () => {
    const r = runWrapper({ ...(wrapper ? { wrapper } : {}), env: { CX_RESUME: 'refuse', CX_REFUSE_AS: 'thread <id> already has an active writer', CX_HOLD_MS: '50', ...more } }), asks = (m) => r.rpc().filter((x) => x.method === m).length;
    if (what === 'typed' || what === 'closed') { await r.waitFor(() => asks('thread/resume') >= 2, 8000); if (what === 'typed') r.send({ type: 'chat-input', text: 'one', msgId: 'm-o1' }); else r.w.kill('SIGTERM'); }
    const exit = await Promise.race([r.exit, sleep(12000).then(() => null)]), ends = r.loads().filter((l) => l.state === 'ended'); r.stop(); return { ends: ends.map((l) => `${l.why} ${l.unsent || 0}`), landed: r.loads().some((l) => l.state === 'loaded'), failed: r.failed().length, exit: !!exit, resumes: asks('thread/resume'), forks: asks('thread/fork') };
  })()),
]);
const [late, startCtl, heldStop, sizeHeld, exited, tooLarge, refused, afterReady, exclOn, exclListed, exclOld, exclNone, v0999, v0200, v100, vTwo, vGarbage, vTagged, vTaggedThenLater, forked, termRung, noEndRoad, asRuns, asRunsSet, asOurs, asRunsRed, asRunsOurs, openThere, openRed, openEnding, openTyped, openGoes, openClosed, openFork, openOnce, forkAgain] = legs;
{
  const loading = late.loads.find((l) => l.state === 'loading'), landed = late.loads.find((l) => l.state === 'loaded');
  // a value of ours in a request: what the run would be made to run with from then on
  const OURS = ['approvalPolicy', 'sandbox', 'sandboxPolicy', 'config', 'personality', 'effort'], ours = (p) => OURS.filter((k) => p && p[k] !== undefined && p[k] !== null), names = (p) => ours(p).join(' ');
  ok(asRuns.mark === '1' && !!asRuns.resume && !!asRuns.turn && names(asRuns.resume) === '' && names(asRuns.turn) === '' && asRuns.resume.model === undefined && asRuns.own === '' && asRuns.told === 'session_meta -, wrapper_meta -' && asRuns.side === '',
    '⑬ B-a69b, BACK INTO A RUN THAT STANDS: neither the resume nor a turn carries an approval, a sandbox, a name, a style, a model or an effort of this window\'s, and no permission is told as the run\'s own, by no record after the landed resume and not in the side file (a read-only run is not widened by the next message)', asRuns);
  ok(asRunsRed.told === 'session_meta default, wrapper_meta default' && asRunsRed.side === 'default', '⑬ RED (the mode set from the resume\'s reply whosever run it is, a copy): the window was told a permission of its own as that run\'s, at every attach', asRunsRed);
  ok(names(asRunsOurs.resume) === 'approvalPolicy sandbox' && names(asRunsOurs.turn) === 'approvalPolicy sandboxPolicy', '⑬ RED (this window\'s mode taken for that run\'s, a copy): the resume and the turn put it on that run', asRunsOurs);
  ok(names(asRunsSet.resume) === '' && names(asRunsSet.turn) === 'approvalPolicy sandboxPolicy' && asRunsSet.turn.approvalPolicy === 'never' && asRunsSet.turn.sandboxPolicy.type === 'dangerFullAccess' && asRunsSet.told === 'session_meta -, wrapper_meta -, wrapper_meta yolo' && asRunsSet.side === 'yolo',
    '⑬ …until a person sets a permission in that window: it goes with the next turn, and is told', asRunsSet);
  ok(asOurs.mark === '' && names(asOurs.resume) === 'approvalPolicy sandbox config personality' && names(asOurs.turn) === 'approvalPolicy sandboxPolicy personality effort' && asOurs.resume.model === 'gpt-x' && asOurs.told === 'session_meta read-only, wrapper_meta read-only' && asOurs.side === 'read-only',
    '⑬ CONTROL: a resume of our own carries them all, as at the release', asOurs);
  // …and the restart a «Run now» that ends the turn makes: its new app-server resumes the thread by the same rule (the wrapper's own function, up to that ask)
  const GO0 = WSRC.indexOf('async function jumpRestartGo(r) {'), GO = WSRC.slice(GO0, WSRC.indexOf('\n}\n', GO0) + 2), lineOf = (head) => { const at = WSRC.indexOf(head); return WSRC.slice(at, WSRC.indexOf('\n', at)); }, FIRST = lineOf('let currentPermission = ');
  // what the window begins with, by the wrapper's own line, over a mode of its own that writes everywhere
  const begunWith = (line, asItRuns) => new Function('asItRuns', 'withToolsPick', 'resolvePermissionMode', 'permissionMode', `${lineOf('const NOT_READ = ')}\n${line}\nreturn currentPermission;`)(asItRuns, (p) => p, () => ({ approvalPolicy: 'never', sandbox: 'danger-full-access' }), '');
  const resumesBy = async (currentPermission) => {
    let sent = null; const own = { shuttingDown: false, lineParts: [], lineLen: 0, lineOver: false, startChild() { }, persistMeta() { }, helpersOn: new Set(), sayHelpers() { }, clientInfo: {}, notify() { }, baseCwd: '/p', currentPermission, jumpRestartHold: null, threadPolicy: null, threadStyle: '', meta: { threadId: 'th-old' }, personality: '', model: '',
      asksExcludeTurns: () => false, folderTrust: null, reviewer: null, restartWatch: false, restartTurnCount: 0, restartTurnIds: [], restartCid: '', JUMP_RESTART_BOUND_MS: 1, request: async (m, p) => { if (m === 'thread/resume') { sent = p; throw new Error('seen'); } return {}; } };
    await new Function('own', `with (own) { return ${GO}; }`)(own)({ old: null, entry: null }).catch(() => { }); return sent && Object.keys(JSON.parse(JSON.stringify(sent))).join(' ');   // as it goes out: JSON leaves out what is not said
  };
  const again = [await resumesBy(begunWith(FIRST, true)), await resumesBy(begunWith(FIRST, false)), await resumesBy(begunWith(anchored(FIRST, 'asItRuns ? NOT_READ : ', '', 'the restart asks nothing'), true))];
  ok(again.join(' | ') === 'cwd threadId | cwd approvalPolicy sandbox threadId | cwd approvalPolicy sandbox threadId', '⑬ …and a restart of the app-server inside such a window resumes the thread with no approval and no sandbox of its own; in a window of ours with both, as before. RED (a copy): with both', again);
  ok(!!landed && landed.ms >= 1100 && late.failed.length === 0, `② NO DEADLINE OF OURS: a resume answered after 1.2 s lands although the start's deadline is 0.3 s here (landed after ${landed && landed.ms} ms, no error line)`, late);
  const sized = late.loads.filter((l) => l.state === 'loading');
  ok(!!loading && loading.bytes === null && Number.isFinite(loading.startedAt) && loading.fork === false && sized.length === 2 && sized[1].bytes === 123457 && sized[1].startedAt === loading.startedAt,
    '② THE PERSON IS TOLD (r12958 (3)): the loading record goes out FIRST with the size unknown and its start; the history file\'s bytes follow in a second record when the read settles — the page counts the seconds', sized);
  const landedAt = sizeHeld.loads.findIndex((l) => l.state === 'loaded');
  ok(!!sizeHeld.loads[0] && sizeHeld.loads[0].state === 'loading' && sizeHeld.loads[0].bytes === null && sizeHeld.rpc.includes('thread/resume') && landedAt > 0 && !sizeHeld.loads.slice(landedAt).some((l) => l.state === 'loading'),
    '② r12958 (3): a size read that is HELD (a stalled mount) never holds the line, the Cancel or the ask — the record and the ask go out at once, the resume lands, and no size record re-opens a landed load', sizeHeld);
  ok(startCtl.failed.some((e) => /^thread\/start timed out after 300ms$/.test(e)) && startCtl.loads.length === 0, '② CONTROL: a fresh start answered as late fails at ITS deadline (thread/start keeps its two minutes; no loading record — it loads nothing)', startCtl);
  ok(heldStop.loads.some((l) => l.state === 'loaded') && !heldStop.loads.some((l) => l.state === 'ended') && heldStop.failed.length === 0,
    '③ AN INTERRUPT FRAME WHILE IT LOADS (any sender\'s) does not end the load: held at the ready gate as before, the resume lands — never «You cancelled» for a frame nobody pressed', heldStop);
  const ex = exited.loads.find((l) => l.state === 'ended');
  ok(!!ex && ex.why === 'exit' && ex.code === 3 && exited.failed.length === 0 && exited.exit && exited.exit.code === 3,
    '④ THE APP-SERVER\'s EXIT while it loads: said once (why exit, its code 3), never a timed-out line; the wrapper ends with its code', exited);
  const tl = tooLarge.loads.find((l) => l.state === 'ended');
  ok(!!tl && tl.why === 'too-large' && tl.lineBytes > 200 * 1024 && tooLarge.failed.length === 0 && tooLarge.exit && tooLarge.exit.code === 1 && tooLarge.ended !== null,
    '⑤ A LINE TOO LARGE TO DECODE: named with its size, that try ends (exit 1), no raw line — and the local app-server was ended before the wrapper exits (never a silent hang, never a program left loading)', tooLarge);
  ok(tl.unsent === 1, '⑤ r12958 (5): the message sent while it loaded is counted in the ended record (unsent 1) — the notice says it was not sent', tl);
  ok(termRung.exit && termRung.exit.code === 1 && termRung.atExit === 'term' && noEndRoad.exit && noEndRoad.exit.code === 1 && noEndRoad.atExit === null && noEndRoad.later === 'ended',
    '⑤ 主开发 r13153: THE END ROAD BOTH WAYS — a stand-in that ends at its stdin\'s end is ended before the wrapper exits (above: its end mark by any road); one that OUTLIVES its stdin\'s end is ended by the wrapper\'s SIGTERM before the wrapper exits; RED (a copy of the wrapper whose boot catch skips its end road): the stand-in outlives the wrapper — no end mark at the wrapper\'s exit, its own end later', { termRung, noEndRoad });
  ok(refused.failed.length === 1 && /no rollout found for thread id th-old/.test(refused.failed[0]) && refused.exit && refused.exit.code === 1 && refused.ended !== null,
    '⑤ A REFUSED RESUME (a boot that failed): its words as today — ONE notice although two messages waited at the gate (never one error card a held frame), exit 1, and the local app-server ended before the wrapper exits', refused);
  // row B-449d: refused for another program's lock on that conversation (the words measured of 0.177.3): said once, by the end's record, by a word of ours and never by Codex's; exit and all as any refused one
  { const lastOf = (r) => (r.loads[r.loads.length - 1] || {}).why || null;
    ok(lastOf(openThere) === 'open-elsewhere' && openThere.failed.length === 0 && !!openThere.exit && openThere.exit.code === 1 && openThere.ended !== null && lastOf(openRed) === 'refused' && openRed.failed.length === 1 && /already has an active writer/.test(openRed.failed[0]),
      '⑤ REFUSED BECAUSE THE CONVERSATION IS OPEN IN ANOTHER PROGRAM: the end says so by a word of its own, and Codex\'s own words reach nobody (RED, not told apart: the person reads «already has an active writer»)', { openThere, openRed }); }
  ok((openEnding.loads[openEnding.loads.length - 1] || {}).state === 'loaded' && openEnding.failed.length === 0, '⑤ …and where the one that has it open is just ending (refused twice, half a second apart): asked again, and it loads; nobody reads of another program', openEnding);
  ok(openOnce.ends.join() === 'open-elsewhere 0' && !openOnce.landed && openOnce.resumes === 1, '⑤ RED (a copy that asks once): that one is told as open elsewhere, though its program was gone half a second later', openOnce);
  ok(openTyped.ends.join() === 'open-elsewhere 1' && openTyped.failed === 0 && openTyped.exit && openTyped.resumes === 7, '⑤ …a message typed while it is asked again (six times more): counted in the one word of its end, so the page gives it back once', openTyped);
  ok(openGoes.ends.join() === 'exit 0' && openGoes.failed === 0 && openGoes.exit && openGoes.resumes === 2 && openClosed.failed === 0 && openClosed.exit && openClosed.resumes < 7, '⑤ …Codex goes in that time: one word for the end, no failure beside it, and it is asked no more; the window is closed: the wrapper ends at once', { openGoes, openClosed });
  ok(openFork.ends.join() === 'open-elsewhere 0' && openFork.forks === 1 && openFork.resumes === 0 && forkAgain.resumes > 0, '⑤ …a fork is asked once (RED, a copy: asked again as a resume, and the window would hold the conversation it was to copy)', { openFork, forkAgain });
  { const last = refused.loads[refused.loads.length - 1] || {};
    ok(last.state === 'ended' && last.why === 'refused' && !!refused.metaAfter && !('resumeLoading' in refused.metaAfter),
      '⑤ r13238 (4): A REFUSED RESUME — the load\'s end is said by its cause before the rethrow (the stream\'s last word «ended, refused») and the wrapper\'s meta keeps no loading fact after it', { last, meta: refused.metaAfter && Object.keys(refused.metaAfter) }); }
  ok(afterReady.large.length === 1 && afterReady.large[0].bytes > 200 * 1024 && afterReady.plan.length === 1 && afterReady.alive === true && afterReady.failed.length === 0,
    '⑤b r12958 (1) AFTER READY: an over-bound line is the record with its count, the wrapper does not exit, and the next line is read', afterReady);
  ok(exclOn.asked === true && exclOn.said === true && exclOn.threadId === 'th-old', '⑥ excludeTurns (r12916 R1): asked of a CLI at the measured 0.177.3, and the loading record says it was', exclOn);
  ok(exclListed.asked === false && exclOld.asked === false && exclNone.asked === false && exclListed.said === false && exclNone.said === false,
    '⑥ …never of 0.172.0 (listed in a table, not measured), of an older one, or of one whose initialize reply states no version', { exclListed, exclOld, exclNone });
  ok(tl.excludeTurns === false, '⑤ …the too-large record says excludeTurns was not asked there (the stand-in states no version): the notice names the act that helps (r12916 R3)', tl);
  ok(v0999.asked === false && v0200.asked === true && v100.asked === true && vTwo.asked === false && vGarbage.asked === false && vTagged.asked === false,
    '⑥ r12958 (4): the numbers compare as numbers — 0.99.9 never asked, 0.200.0 and 1.0.0 asked; two parts, garbage and a pre-release of the floor (0.177.3-alpha.1) unknown: never asked', [v0999, v0200, v100, vTwo, vGarbage, vTagged].map((v) => [v.ua, v.asked]));
  ok(forked.forked === true && forked.asked === false, '⑥ r12958 (2): a FORK at the measured 0.177.3 is never asked excludeTurns (the measure asked thread/resume alone)', forked);
  ok(vTaggedThenLater.asked === false, '⑥ r12969: the version is read at the START of the stated agent alone — a tagged version there with a LATER token of the same shape («node/0.200.0 (x64)») is unknown: never asked', vTaggedThenLater);
}

console.log('⑥b THE FLOOR RESTS ON THE MEASURE — the wrapper\'s EXCLUDE_TURNS_FROM is the version of the measured table whose own verdict says usable');
{
  // scripts/fixtures/codex-app-server/0.177.3-resume.json: the coordinator's run of scripts/measure-codex-resume.mjs (主开发 r12928,
  // 2026-12-16, both shapes, four sizes), copied byte for byte — never edited by hand
  const TABLE = JSON.parse(read('scripts/fixtures/codex-app-server/0.177.3-resume.json'));
  const floorOf = (src) => (/^const EXCLUDE_TURNS_FROM = '(\d+\.\d+\.\d+)';$/m.exec(src) || [])[1] || null;
  const proven = (t, floor) => !!t && t.codexVersion === floor && t.excludeTurnsUsable === true && !t.stopped && Array.isArray(t.rows) && t.rows.length > 0
    && t.rows.every((r) => r.verdict && r.verdict.accepted === true && r.verdict.keepsEveryReadField === true && r.verdict.shrinks === true);
  ok(proven(TABLE, floorOf(WSRC)) && TABLE.rows.length === 8 && TABLE.rows.every((r) => r.withExcludeTurns.replyBytes === 1946),
    `the wrapper's floor ${floorOf(WSRC)} is the measured table's version, its verdict usable over ${TABLE.rows.length} rows (two shapes × four sizes; the reply with the param 1946 B in each, without it up to ${Math.max(...TABLE.rows.map((r) => r.without.replyBytes))} B)`, { floor: floorOf(WSRC), version: TABLE.codexVersion, usable: TABLE.excludeTurnsUsable });
  ok(!proven({ ...TABLE, excludeTurnsUsable: false }, floorOf(WSRC)) && !proven(TABLE, '0.172.0') && !proven({ ...TABLE, rows: TABLE.rows.map((r, i) => (i ? r : { ...r, verdict: { ...r.verdict, keepsEveryReadField: false } })) }, floorOf(WSRC)),
    'RED: a table whose verdict is not usable, a floor at another version, or one row that lost a read field — none proves the floor');
}

console.log('⑦ THE NORMALIZER — an ended resume is ONE notice (its facts); loading / loaded are never a card');
{
  const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
  const mm = createMessageManager('codex', 'rw-1'), ops = []; mm.onOp((o) => ops.push(o));
  const ev = (payload) => mm.processLive({ timestamp: new Date().toISOString(), type: 'event_msg', payload });
  ev({ type: '_resume_loading', state: 'loading', bytes: 865075200, startedAt: Date.now() - 1000, fork: false });
  ev({ type: '_resume_loading', state: 'loaded', bytes: 865075200, startedAt: Date.now() - 1000, ms: 900, fork: false });
  ev({ type: '_resume_loading', state: 'ended', why: 'too-large', bytes: 865075200, startedAt: Date.now() - 190000, ms: 190000, lineBytes: 600 * 1048576, fork: false, excludeTurns: false });
  ev({ type: '_line_too_large', bytes: 600 * 1048576 });
  ev({ type: '_resume_loading', state: 'ended', why: 'refused', bytes: null, startedAt: Date.now() - 1000, ms: 1000, fork: false, excludeTurns: false });   // r13238 (4): no notice of its own
  { const at = ops.length; ev({ type: '_resume_loading', state: 'ended', why: 'open-elsewhere', bytes: null, startedAt: Date.now() - 1000, ms: 1000, fork: false, excludeTurns: false }); const m = ops.splice(at).map((o) => o.message); ok(m.length === 1 && m[0].noticeKind === 'resume-ended' && m[0].content[0].why === 'open-elsewhere', 'one that is open in another program makes one notice, by that word (row B-449d)', m); }
  ev({ type: '_resume_loading', state: 'ended', why: 'too-large', bytes: null, startedAt: Date.now() - 5000, ms: 5000, lineBytes: 600 * 1048576, fork: true, excludeTurns: false });   // r13153: a fork's
  const made = ops.filter((o) => o.op === 'create').map((o) => o.message);
  ok(made.length === 3 && made.every((m) => m.role === 'system' && m.noticeKind === 'resume-ended') && made[0].content[0].why === 'too-large' && made[0].content[0].ms === 190000 && made[0].content[0].bytes === 865075200 && made[0].content[0].asked === false && made[0].content[0].fork === false && made[1].content[0].why === 'too-large-line' && made[1].content[0].lineBytes === 600 * 1048576 && made[2].content[0].why === 'too-large' && made[2].content[0].fork === true,
    'loading and loaded make nothing; an ended resume and an answer too large to read are one notice each, with why, how long, how large, whether excludeTurns was asked and whether it was a FORK (r13153); a REFUSED resume\'s end makes none (its boot\'s own notice is the one — r13238 (4))', made.map((m) => m.content));
}

console.log('⑧ THE HUB AND THE PAGE, by their text — the record kept and said; the file named; the line, its Cancel, its words in three languages');
{
  const ce = read('src/server/stdout/codex-events.js'), ws = read('src/ws-handler.js'), ad = read('src/adapters/codex.js'), cv = read('src/lib/chat-view.js'), cr = read('src/lib/chat-renderers.js');
  ok(gateOf(ce.includes("if (msg.type === 'event_msg' && payload.type === '_resume_loading') {")) && gateOf(ce.includes("broadcastToSession(session, id, { type: 'resume-loading', sessionId: id, state: st,")) && verdictOf(ws.includes('resumeLoad: session._resumeLoad || null,')),
    'the hub keeps the loading on the session, says it to every page, and the attach carries it (a page opened meanwhile draws the same line); the record goes on to the normalizer');
  const A = require(path.join(REPO, 'src/adapters/codex.js'));
  ok(gateOf(ad.includes("CODEX_WEBUI_RESUME_FILE: (resumeId && knownCodexRolloutPath(resumeId)) || '',")) && A.knownCodexRolloutPath(null) === null && A.knownCodexRolloutPath('no-such-thread-r12881') === null && !/statSync|existsSync|readFileSync/.test(ad.slice(ad.indexOf('function knownCodexRolloutPath'), ad.indexOf('function knownCodexRolloutPath') + 900)),
    'the adapter names the history file THIS hub knows (no disk read on its loop; a thread it does not know: none, its size said as not known)');
  const line = cv.slice(cv.indexOf('  _resumeLoadingSay(f) {'), cv.indexOf('  _sayHistoryNotLoaded('));
  ok(line.length > 400 && gateOf(line.includes('this.app.killSession(this.sessionId,')) && gateOf(line.includes('setInterval(() => this._resumeLoadingTick(), 1000)')) && gateOf(cv.includes('this._resumeLoadingEnded();   // r12897 B3')) && verdictOf(cv.includes("this._resumeLoadingSay(msg.resumeLoad ? { ...msg.resumeLoad, state: 'loading' } : { state: 'none' });")),
    'the page\'s ONE status line: its Cancel is the conversation\'s OWN END (App.killSession, here and on a paired machine), its seconds counted by the page (no record a tick), drawn again by an attach and after a rebuild (its tick), gone at «exited»');
  ok(gateOf(cv.includes("if (msg.ok === false) this._resumeCancelGiveBack();")) && gateOf(cv.includes('this._resumeCancelTimer = setTimeout(() => this._resumeCancelGiveBack(), 30000);')) && verdictOf(cv.includes('resumeCancelWords: (c) => this._resumeCancelSay(c),')),
    'r12958 (6): a kill that answers a failure (or never answers) gives the Cancel back; the renderer asks the view whether THIS page\'s Cancel ended the load (its drawing: test-turn-truth-ui)');
  const ss = read('src/server/session-stdout.js');
  ok((ss.match(/session\._resumeLoad = null;   \/\/ r12897 B3/g) || []).length === 2 && (ws.match(/session\._resumeLoad = null;   \/\/ r12897 B3/g) || []).length === 2,
    'the session\'s own end on the hub (its exit, its kill) clears the loading fact before it says «exited» (r12897 B3)');
  ok(gateOf(cr.includes("if (msg.noticeKind === 'resume-ended' && msg.content?.[0]?.type === 'resume_ended') {")) && verdictOf(cr.includes('export function resumeEndedWords(c = {}) {')),
    'the conversation draws an ended resume\'s notice in the page\'s words');
  const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  const keys = [...cr.slice(cr.indexOf('export function resumeLoadingWords'), cr.indexOf('export function ctxFullCardsToResolve')).matchAll(/t\('([^']+)'/g)].map((m) => m[1]);
  const missing = keys.filter((k) => !ZH.includes(JSON.stringify(k) + ':') || !JA.includes(JSON.stringify(k) + ':'));
  ok(keys.length === 14 && missing.length === 0 && keys.every((k) => !/timed out|120000|thread\//.test(k)), `the fourteen places of its sentences each have their zh and ja, and none is the bare English of a timed-out call (${keys.length})`, missing);
  ok(gateOf(cr.includes("const door = c.why === 'too-large' && c.asked === false && c.fork !== true ? this._manageAgentsDoor() : null;")) && verdictOf(/\n  _manageAgentsDoor\(\) \{(?:(?!\n  \}\n)[^])*app\._showAgentsFor\(hostId\)/.test(cr)),
    'r12916 R3: where excludeTurns was not asked, the too-large notice carries its door — Manage agents at that machine; 主开发 r13153: never for a fork (an update does not help it)');
  // 主开发 r13153 (the owed follow): A FORK's TOO-LARGE SENTENCE — a fork copies the whole history in one answer and is never asked for it
  // without its turns (r12958 (2)), so its notice names no update; the page's REAL words (resumeEndedWords), in English
  const RW = await import(path.join(REPO, 'src/lib/chat-renderers.js'));
  const big = 600 * 1048576, forkSaid = RW.resumeEndedWords({ why: 'too-large', asked: false, fork: true, lineBytes: big, ms: 5000 }), resumeSaid = RW.resumeEndedWords({ why: 'too-large', asked: false, fork: false, lineBytes: big, ms: 5000 });
  ok(/forking this conversation/.test(forkSaid) && !/updating Codex/.test(forkSaid) && /untouched/.test(forkSaid) && /updating Codex/.test(resumeSaid) && !/forking/.test(resumeSaid),
    '主开发 r13153: A FORK\'s too-large notice says the fork could not be read and names NO update (none would help it); CONTROL: a resume\'s, where excludeTurns was not asked, names the update that helps', { forkSaid, resumeSaid });
  // 主开发 r13382 (lane lg-providers): A FORK's END HAS NO LATER LOAD — the tail of every end of a fork says how many messages did not reach
  // Codex and nothing about loading again; a resume's keeps «send them again once it has loaded». RED: a copy of the renderer without the
  // fork's branch gives a fork the resume's tail
  ok(/^This conversation is open in another Codex program, .*Go on in that window, or make a copy of it \(Fork…\)\.$/.test(RW.resumeEndedWords({ why: 'open-elsewhere', ms: 5 })) && / 2 message\(s\) sent while it loaded did not reach Codex\.$/.test(RW.resumeEndedWords({ why: 'open-elsewhere', ms: 5, unsent: 2 })), 'row B-449d: …and the page\'s sentence for it names both ways on', RW.resumeEndedWords({ why: 'open-elsewhere', ms: 5 }));
  const tailOf = (W) => ['too-large', 'exit', 'cancelled'].map((why) => W.resumeEndedWords({ why, asked: false, fork: true, lineBytes: big, ms: 5000, unsent: 2 }));
  const forkTails = tailOf(RW), resumeTail = RW.resumeEndedWords({ why: 'exit', fork: false, ms: 5000, unsent: 2 });
  const RW_SRC = read('src/lib/chat-renderers.js');
  const FORK_TAIL = "c.fork === true ? t('{n} message(s) sent while it loaded did not reach Codex.', { n }) : ";
  // the copy lives in a scratch folder: its relative imports are rebased by the kit, its one bare package (marked) is handed the tree's own
  const RWcut = await import(MK.write('src/lib/chat-renderers.js', anchored(anchored(RW_SRC, FORK_TAIL, '', 'the fork\'s tail branch cut'), "from 'marked';", `from ${JSON.stringify(import.meta.resolve('marked'))};`, 'the bare package from the tree'), 'no-fork-tail', { esm: true }));
  const cutTails = tailOf(RWcut);
  ok(forkTails.every((s) => /2 message\(s\) sent while it loaded did not reach Codex\.$/.test(s) && !/once it has loaded/.test(s)) && /send them again once it has loaded\.$/.test(resumeTail) && cutTails.every((s) => /once it has loaded/.test(s)),
    '主开发 r13382: EVERY END OF A FORK (too large, its program ended, cancelled) says how many messages did not reach Codex and NOTHING about loading again; CONTROL: a resume\'s end keeps «send them again once it has loaded»; RED (the fork\'s branch cut, in a copy): a fork is told to send them again once it has loaded', { forkTails, resumeTail, cutTails });
  // 主开发 r13386: a fork CANCELLED or ENDED BY ITS PROGRAM says its sentence to «Its history is untouched.» and no more — the clause that
  // names Resume is not said where no Resume stands; CONTROL: a resume's same ends keep «Resume loads it again»
  ok([forkTails[1], forkTails[2]].every((s) => /Its history is untouched\. 2 message/.test(s) && !/Resume loads it again/.test(s)) && /Resume loads it again/.test(resumeTail) && /Resume loads it again/.test(RW.resumeEndedWords({ why: 'cancelled', fork: false, ms: 5000 })),
    '主开发 r13386: A FORK\'s cancelled and program-ended sentences end at «Its history is untouched.» (no Resume stands in its window); CONTROL: a resume\'s same ends keep «Resume loads it again»', { exit: forkTails[1], cancelled: forkTails[2], resumeTail });
  ok(gateOf(cv.includes("resumeEndedWords({ why: 'cancelled', ms: Date.now() - (startedAt || pressed), fork: this._resumeLoadFork === true })")) && gateOf(cv.includes('unsent: c && c.unsent, fork: !!(c && c.fork === true) });')) && verdictOf(cv.includes('    this._resumeLoadFork = f.fork === true;')),
    '主开发 r13386: the page that pressed Cancel words a FORK\'s cancel as a fork\'s on both its roads (the program\'s end record first, or «exited» first) — the fork word kept from the loading frame');
  ok(gateOf(cv.includes("    if (this._messages?.some((m) => m && m.noticeKind === 'resume-ended' && m.content?.[0]?.type === 'resume_ended' && m.content[0].fork === true)) return;")) && verdictOf(cv.includes("  _showResumeBar() {\n    if (this._resumeBar || this.sessionId.startsWith('sub-')) return;\n    // 主开发 r13382")),
    '主开发 r13382: AN ENDED FORK OFFERS NO Resume — the resume bar is not drawn in a window that holds an ended fork\'s notice (its Resume would resume the conversation the fork was made from); nothing is drawn in its place');
  ok(!/request\(method, params, 120000\)/.test(WSRC) && verdictOf(WSRC.includes('const asked = request(method, params, resumeId ? null : THREAD_START_TIMEOUT_MS, ')),
    'the wrapper\'s text: no fixed two minutes on a resume or a fork; the start keeps its deadline');
}

console.log('⑨ THE TRAIN FORM\'s TWO CURES (主开发 r12958, named) — a hub restart mid-load draws the line again; a held frame keeps its spend hold while its conversation loads');
{
  // (a) the wrapper keeps the loading fact in its META while it stands; the restore's pure fold of that meta gives it back
  const meta = await (async () => {
    const r = runWrapper({ env: { CX_RESUME: 'hold', CX_HOLD_MS: '1200' } });
    await r.waitFor(() => r.loads().some((l) => l.state === 'loading'), 8000);
    const readMeta = () => { try { return JSON.parse(fs.readFileSync(path.join(r.dir, 'w.json'), 'utf8')); } catch { return null; } };
    await r.waitFor(() => !!(readMeta() || {}).resumeLoading, 4000);
    const during = readMeta();
    await r.waitFor(() => r.loads().some((l) => l.state === 'loaded'), 8000);
    await r.waitFor(() => { const m = readMeta(); return !!m && !m.resumeLoading; }, 4000);
    const after = readMeta(); r.stop(); await r.exit;
    return { during: during && during.resumeLoading, after: after ? after.resumeLoading || null : 'unread' };
  })();
  const BR = require(path.join(REPO, 'src/server/boot-restore.js'));
  const fold = (side, buffer = null) => BR.resumeLoadingOf(side, buffer);   // the restore's fold reads the side file through it (pinned below)
  const brSrc = read('src/server/boot-restore.js');
  const back = fold({ mode: 'chat', resumeLoading: meta.during });
  ok(!!meta.during && Number.isFinite(meta.during.startedAt) && meta.after === null && !!back && back.state === 'loading' && back.startedAt === meta.during.startedAt && fold({ mode: 'chat' }) === null,
    '⑨ (a) THE HUB RESTARTED MID-LOAD: the wrapper\'s meta holds the loading fact while it loads (gone once it landed), and the restore\'s fold gives the session its line and Cancel back; RED: a meta without it gives none', { meta, back });
  // r13019 (3): a meta written LATE (a load that landed just before the hub went down) — the wrapper's own stream decides
  const rec = (state) => JSON.stringify({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: '_resume_loading', state, startedAt: meta.during && meta.during.startedAt } });
  const landedBuf = Buffer.from(`${rec('loading')}\n{"type":"x"}\n${rec('loaded')}\n`), stillBuf = Buffer.from(`${rec('loading')}\n{"type":"x"}\n`);
  const stale = { mode: 'chat', resumeLoading: meta.during };
  ok(fold(stale, landedBuf) === null && !!fold(stale, stillBuf) && BR.lastResumeStateOf(landedBuf) === 'loaded' && !!fold(stale, null),
    '⑨ (a) r13019 (3): a meta that still says «loading» beside a stream whose last record says LANDED gives no fact (the stream decides); a stream still loading keeps it; RED: the meta read alone would keep the stale word', { landed: fold(stale, landedBuf), still: !!fold(stale, stillBuf) });
  ok(gateOf(brSrc.includes('    wrapperLoading = resumeLoadingOf(wrapperMeta, raw);')) && gateOf(brSrc.includes('      _resumeLoad: wrapperLoading || null,')) && verdictOf(brSrc.includes('_resumeLoad: R.wrapperLoading || null,')),
    '⑨ (a) …the restore\'s fold of the side file takes it through that reader, and BOTH of the restore\'s session builds carry it');
  // (b) THE DELIVERY ROAD THROUGH ITS REAL FRAME RUNG (r13019 (2)): deliverToConversation writes a notification into a stand-in
  // Codex session (its side file adverts the steer verbs; the hub reads a turn running — the rung that hands its HOLD to the settle
  // queue) while the conversation's resume loads. THE REAL ORDER: the wrapper answers no frame while its load stands (every input
  // waits on its ready gate) and says «loaded» before the gate opens — so the load lands 300 s after the write (noteLoadLanded, the
  // call codex-events makes at that record) and the answer comes 10 s after the landing. The idle rung (no turn running) is charged
  // at its write and keeps no hold: its entry keeps only the ORDER of the answers
  const CD_PATH = 'src/server/conversation-deliver.js', CD_SRC = read(CD_PATH);
  const CD = require(path.join(REPO, CD_PATH));
  const { capsOf } = require(path.join(REPO, 'src/backend-caps.js'));
  const LANDED = "    for (const [, q] of unsettled) for (const e of q) if (e.load === session) { e.at = now; delete e.load; e.kept = true; }\n";
  const CDcut = MK.load(CD_PATH, anchored(CD_SRC, LANDED, '', 'the landing note cut (the cure as first built: kept only while the load stands)'), 'no-landing');
  const loadFact = () => ({ state: 'loading', bytes: null, startedAt: Date.now() - 1000, fork: false });
  const standIn = async (CDm, { dataDir, active, wid, cid, loading, streaming = true, pty = null }) => {
    fs.mkdirSync(path.join(dataDir, 'session-buffers'), { recursive: true });
    fs.writeFileSync(path.join(dataDir, 'session-buffers', `${wid}.json`), JSON.stringify({ caps: { peerMessage: true, inputQueue: true, queueVerbs: capsOf('codex').inputModes.queueVerbs.slice() } }));
    const frames = [];
    const S = active.get(wid) || { backend: 'codex', mode: 'chat', name: wid, host: null };
    Object.assign(S, { _webuiId: wid, backendSessionId: cid, _isStreaming: streaming, pty: pty || { write: (x) => frames.push(String(x)) }, ...(loading ? { _resumeLoad: loadFact() } : {}) });
    active.set(wid, S);
    const money = { note: 0, release: 0 };
    const L = CDm.create({ dataDir, activeSessions: active, peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false }), postChannelEvent: async () => ({ ok: false }) },
      getHosts: () => null, getConvIndex: () => null, serverSetting: () => undefined, emitPeerCard: () => true,
      authorizeSpend: () => ({ ok: true, hold: { id: `hold-${wid}` }, identity: { key: 'slot-a', name: 'A' } }), noteSpend: () => { money.note++; }, releaseSpend: () => { money.release++; }, log: () => { } });
    const t0 = Date.now();
    const r = await L.deliverToConversation(cid, 'a notice', { kind: 'notification', spendReason: 'job-notification' });
    return { L, S, money, frames, t0, written: !!(r && r.ok === true && frames.length === 1), steered: !!(r && r.steered === true), atWrite: money.note };
  };
  const roadOf = async (CDm, { loading = true, streaming = true, lands = true, loadsLater = false } = {}) => {
    const wid = 'w-held', cid = 'th-held';
    const R = await standIn(CDm, { dataDir: fs.mkdtempSync(path.join(TMP, 'cd-')), active: new Map(), wid, cid, loading, streaming });
    if (loading) { R.S._resumeLoad = null; if (lands) R.L.noteLoadLanded(R.S, { now: R.t0 + 300000 }); }   // landed (or ended: the fact goes, no landing)
    if (loadsLater) R.S._resumeLoad = loadFact();   // a LATER load: never keeps a frame it did not hold
    const v = R.L.settleRpcDelivery(cid, { ok: true, mode: 'turn', now: R.t0 + 310000 });   // the wrapper's answer: a turn was opened
    return { written: R.written, steered: R.steered, atWrite: R.atWrite, v, note: R.money.note, release: R.money.release };
  };
  const kept = await roadOf(CD), cut = await roadOf(CDcut), ended = await roadOf(CD, { lands: false }), unheld = await roadOf(CD, { loading: false, loadsLater: true });
  ok(kept.written && kept.steered && kept.atWrite === 0 && kept.v === 'charged' && kept.note === 1 && kept.release === 0
    && cut.written && cut.v === 'charged' && cut.note === 1 && cut.release === 1,
    '⑨ (b) A FRAME THE LOAD HELD, THROUGH THE REAL RUNG: written while the resume loads (its hold handed to the settle queue), the load lands 300 s later and the answer «a turn» 10 s after — its entry counts the bound from the landing, so the turn is COUNTED (charged, nothing given back); RED (a copy without the landing note — the cure as first built, kept only while the load stands): the answer comes after the fact went, the entry is stranded and the hold GIVEN BACK before its turn is counted (a late answer\'s turn is: B-698b)', { kept, cut });
  ok([ended, unheld].every((x) => x.written && x.release === 1 && x.v === 'charged' && x.note === 1),
    '⑨ (b) A LOAD THAT ENDED (no landing: no turn will run) leaves the entry to the bound — its hold given back; a frame written with NO load standing is not kept by a later load; an answer that comes all the same counts its turn (B-698b)', { ended, unheld });
  const idle = await roadOf(CD, { streaming: false });
  ok(idle.written && !idle.steered && idle.atWrite === 1 && idle.v === 'already-charged' && idle.note === 1 && idle.release === 0,
    '⑨ (b) THE IDLE RUNG (no turn running — the road a frame written during a load takes): charged AT ITS WRITE, no hold; its answer after the landing counts nothing more («already charged»)', { idle });
  // r13025 (3): THE EVENTS READER ITSELF — a stand-in session attached to the REAL codex-events reader (the delivery object as its lazy
  // ref), a frame written through the real rung 300 s before the landing; the wrapper's own «loaded» record, then its own answer
  // «a turn», both through the reader: the landing restarts the marked entry's clock and the answer charges it. RED: a copy of the
  // reader without its landing call — the fact goes, the entry is stranded and its hold given back
  const CE_PATH = 'src/server/stdout/codex-events.js', CE_SRC = read(CE_PATH);
  const LAND_CALL = "            if (st === 'loaded') { try { deliverRef?.noteLoadLanded?.(session); } catch (e) { console.warn(`[deliver] ${id}: the load's landing note failed (${(e && (e.code || e.name)) || 'Error'})`); } }\n";
  const CEcut = MK.load(CE_PATH, anchored(CE_SRC, LAND_CALL, '            if (false) { }\n', 'the reader\'s landing call cut (its «else if» of the end note stays whole)'), 'no-land-call');
  const engineAny = new Proxy({}, { get: () => () => { } });
  const readerOf = (CEm, L, S, wid) => {
    let feed = null; const pty = { onData: (cb) => { feed = cb; }, onExit() { }, write() { } };
    CEm.create({ engine: engineAny, deliverRef: L, permissionRulesRef: null }).attach(S, wid, pty, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { } });
    return async (o) => { feed && feed(JSON.stringify({ timestamp: new Date().toISOString(), ...o }) + '\n'); await sleep(20); };
  };
  const writtenBefore = async (CDm, spec) => {   // the write, 300 s before what follows (the release's own Date.now shift, as test-queued-wake does)
    const REAL_NOW = Date.now; Date.now = () => REAL_NOW() - 300000;
    try { return await standIn(CDm, spec); } finally { Date.now = REAL_NOW; }
  };
  // …and the ORDER that entry keeps: a second notice, written once the load is over and while the first one's turn runs, waits behind it
  const orderOf = async (CDm) => {
    const R = await writtenBefore(CDm, { dataDir: fs.mkdtempSync(path.join(TMP, 'order-')), active: new Map(), wid: 'w-two', cid: 'th-two', loading: true, streaming: false });
    R.S._resumeLoad = null; R.L.noteLoadLanded(R.S); R.S._isStreaming = true;
    const second = await R.L.deliverToConversation('th-two', 'a second notice', { kind: 'notification', spendReason: 'job-notification' });
    const v = ['turn', 'steered'].map((mode) => String(R.L.settleRpcDelivery('th-two', { ok: true, mode }))).join();
    return { atWrite: R.atWrite, steered: !!(second && second.steered), v, ...R.money };
  };
  const order = await orderOf(CD), orderCut = await orderOf(CDcut);
  ok(order.atWrite === 1 && order.steered && order.v === 'already-charged,free' && order.note === 1 && orderCut.atWrite === 1 && orderCut.steered && orderCut.v === 'charged,null' && orderCut.note === 2,
    '⑨ (b) …its entry is kept to the landing: so «a turn», the first one\'s answer, is not taken for the second one\'s, which went into that turn: one unit; RED (no landing note): the first is stranded, the second takes its answer, and one turn is counted twice', { order, orderCut });
  const eventsOf = async (CEm) => {
    const R = await writtenBefore(CD, { dataDir: fs.mkdtempSync(path.join(TMP, 'ev-')), active: new Map(), wid: 'w-ev', cid: 'th-ev', loading: true });
    const line = readerOf(CEm, R.L, R.S, 'w-ev');
    await line({ type: 'event_msg', payload: { type: '_resume_loading', state: 'loaded', ms: 300000 } });
    const landed = R.S._resumeLoad === null;
    await line({ type: 'event_msg', payload: { type: 'peer_message_result', ok: true, mode: 'turn' } });
    return { steered: R.steered, landed, ...R.money };
  };
  const evReal = await eventsOf(require(path.join(REPO, CE_PATH))), evCut = await eventsOf(CEcut);
  ok(evReal.steered && evReal.landed && evReal.note === 1 && evReal.release === 0 && evCut.landed && evCut.note === 1 && evCut.release === 1,
    '⑨ r13025 (3): THROUGH THE EVENTS READER ITSELF — the wrapper\'s «loaded» record restarts the clock of the entry its load held (written 300 s before), and its answer «a turn», read by the same reader, CHARGES it; RED (the reader\'s landing call cut, in a copy): stranded, the hold given back before the turn is counted', { evReal, evCut });
  // r13025 (1): THE KEY — the landing finds the entries BY THE SESSION. A FORK carries its parent's id until after its «loaded» (the
  // thread's meta with its own id comes after that record), so a landing keyed by the id read there named the PARENT. The parent's
  // frame, written while the parent's own resume loads; the fork lands (through the reader); the parent lands 200 s later, the answer
  // 10 s after: charged. RED (a copy keyed by the id the landing session carries, as 90539862c was): the fork's landing took the
  // parent's mark, the parent's landing found none, the answer 210 s later strands it and gives the hold back
  const KEYED = "    for (const e of unsettled.get(session.backendSessionId || session.claudeSessionId) || []) if (e.load) { e.at = now; delete e.load; e.kept = true; }\n";
  const CDkeyed = MK.load(CD_PATH, anchored(CD_SRC, LANDED, KEYED, 'the landing keyed by the id the landing session carries'), 'id-keyed');
  const forkOf = async (CDm) => {
    const active = new Map();
    const P = await standIn(CDm, { dataDir: fs.mkdtempSync(path.join(TMP, 'fork-')), active, wid: 'w-parent', cid: 'th-p', loading: true });
    const F = { backend: 'codex', mode: 'chat', name: 'fork', host: null, _webuiId: 'w-fork', backendSessionId: 'th-p', _forkRequested: true, _forkSourceId: 'th-p', _resumeLoad: loadFact(), pty: { write() { } } };
    active.set('w-fork', F);
    const line = readerOf(require(path.join(REPO, CE_PATH)), P.L, F, 'w-fork');
    await line({ type: 'event_msg', payload: { type: '_resume_loading', state: 'loaded', ms: 1000, fork: true } });
    const forkLanded = F._resumeLoad === null, parentStill = !!P.S._resumeLoad;
    const t1 = Date.now();
    P.S._resumeLoad = null; P.L.noteLoadLanded(P.S, { now: t1 + 200000 });   // the parent lands 200 s after the fork
    const v = P.L.settleRpcDelivery('th-p', { ok: true, mode: 'turn', now: t1 + 210000 });
    return { forkLanded, parentStill, v, ...P.money };
  };
  const fkReal = await forkOf(CD), fkKeyed = await forkOf(CDkeyed);
  ok(fkReal.forkLanded && fkReal.parentStill && fkReal.v === 'charged' && fkReal.note === 1 && fkReal.release === 0 && fkKeyed.forkLanded && fkKeyed.v === 'charged' && fkKeyed.release === 1,
    '⑨ r13025 (1): A FORK LANDS WHILE ITS PARENT STILL LOADS — the landing finds entries by THE SESSION, so the parent\'s held frame keeps its mark until the PARENT lands, then is charged; RED (keyed by the id the landing session carries — a pending fork carries its parent\'s): the fork\'s landing takes the parent\'s mark and the hold is given back before the turn is counted', { fkReal, fkKeyed });
  ok(gateOf(CE_SRC.includes(LAND_CALL)) && verdictOf(CD_SRC.includes('    noteLoadLanded,   // r13019 / r13025:')) && !CD_SRC.includes('_noteFrameWrittenForTest'),
    '⑨ (b) the delivery object exports noteLoadLanded and NO hand export for a test (r13019 (2): the legs write through the real rung); the reader\'s landing line is the one its RED cuts');
  // r13019 (1): THE WRAPPER DIES IN THE MIDDLE OF A LOAD with no record — the REAL teardown (session-stdout's pty exit) clears the fact,
  // and takes the session from the live ones, so the entry the load held leaves at the bound and its hold is given back (the RED below)
  const SS_SRC = read('src/server/session-stdout.js');
  const CLEAR = "    session._resumeLoad = null;   // r12897 B3: the session's own end clears a resume's loading fact (the pages clear its line on «exited»)\n";
  const deathOf = async (SSm, CDm = CD) => {
    const d = fs.mkdtempSync(path.join(TMP, 'death-')); for (const sub of ['buffers', 'meta']) fs.mkdirSync(path.join(d, sub), { recursive: true });
    const active = new Map(), id = 'w-dead';
    active.set(id, { backend: 'codex', mode: 'chat', name: 'dead', host: null, clients: new Map(), buffer: '', socketPath: null });
    let Lnow = null;   // the delivery object the teardown tells (session-stdout's getDeliver)
    const eng = SSm.create({ rootDir: d, BUFFERS_DIR: path.join(d, 'buffers'), META_DIR: path.join(d, 'meta'), DTACH_CMD: 'dtach', USAGE_SCANNER_PATH: '', CLAUDE_STREAM_TYPES: new Set(), _seenStreamTypes: new Set(), activeSessions: active, engine: {}, checkClaudeGoalStatus: () => { },
      broadcastToSession: () => { }, broadcastActiveSessions: () => { }, noteModelSeen: () => { }, noteHarnessModels: () => { }, recordUsageAttribution: () => { },
      daemonPtyShim: (x) => x, agentEnv: () => process.env, sbSeenFirst: () => { }, getDeviceMgr: () => null, getHosts: () => null, getUsageHistory: () => null, getTelemetry: () => null,
      getNoConvoRef: () => null, getDeliver: () => Lnow, getPages: () => null, getPermissionRules: () => null });
    let exitCb = null;
    const duck = { pid: noProcessPid(), onData() { }, onExit(cb) { exitCb = cb; }, write() { }, resize() { }, kill() { } };
    const R = await standIn(CDm, { dataDir: d, active, wid: id, cid: 'th-dead', loading: true, pty: duck });
    const S = R.S; Lnow = R.L;
    const wasLog = console.log, wasWarn = console.warn; console.log = () => { }; console.warn = () => { };
    try { eng.setupSessionPty(S, id, duck, { cleanupOnExit: false }); exitCb({ exitCode: 137 }); for (let w = 0; w < 3000 && active.get(id) === S; w += 20) await sleep(20); }   // the teardown's END (its removal, right after the clear — a copy with the clear cut still removes), never the clear itself: a cut clear would wait the whole bound
    finally { console.log = wasLog; console.warn = wasWarn; }
    const atOnce = R.money.release;   // given back AT the teardown, before any later frame or answer (r13238 (2))
    const v = R.L.settleRpcDelivery('th-dead', { ok: true, mode: 'turn', now: R.t0 + 130000 });
    return { steered: R.steered, cleared: S._resumeLoad === null, still: active.get(id) === S, atOnce, v, ...R.money };
  };
  // r13238 (2): THE TEARDOWN GIVES BACK AT ONCE — the frames a dying load held are given back at its end (noteLoadGone), never at the
  // conversation's next frame; its two older roads stay the backstops at the bound: the fact cleared, the session taken from the live ones
  const GONE = "    try { deliverRef?.noteLoadGone?.(session); } catch { }   // r13238 (2): the frames that load held are given back now, once\n";
  const STILL = "  const stillLoading = (s) => { try { if (!s || !s._resumeLoad || !activeSessions) return false; for (const [, x] of activeSessions) if (x === s) return true; } catch { } return false; };\n";
  const CDfact = MK.load(CD_PATH, anchored(CD_SRC, STILL, "  const stillLoading = (s) => !!(s && s._resumeLoad);\n", 'the live-session read cut (the fact alone)'), 'fact-alone');
  const SSnoGone = MK.load('src/server/session-stdout.js', anchored(SS_SRC, GONE, '', 'the teardown\'s give-back cut (both of its roads)', { count: 2 }), 'no-gone');
  const SSnone = MK.load('src/server/session-stdout.js', anchored(anchored(SS_SRC, GONE, '', 'the teardown\'s give-back cut', { count: 2 }), CLEAR, '', 'and its clear cut', { count: 2 }), 'no-gone-no-clear');
  const real = await deathOf(require(path.join(REPO, 'src/server/session-stdout.js'))), noGone = await deathOf(SSnoGone), forGood = await deathOf(SSnone, CDfact);
  ok(real.steered && real.cleared === true && real.still === false && real.atOnce === 1 && real.v === null && real.release === 1 && real.note === 0
    && noGone.atOnce === 0 && noGone.release === 1 && noGone.v === 'charged'
    && forGood.atOnce === 0 && forGood.release === 0 && forGood.v === 'charged',
    '⑨ r13019 (1) / r13238 (2): THE WRAPPER DIES MID-LOAD with no record — the frame written through the real rung while it loaded; the REAL teardown gives its hold back AT ONCE (its end note), once; RED (that note cut, in a copy): given back only later, at the bound, by the backstops (the fact cleared, the session gone from the live ones); RED (the note, the clear and the live-session read all cut): never given back', { real, noGone, forGood });
  // r13238 (1): A HOLD OUTLIVES ITS ENTRY — the REAL spend guard behind the real rung: the hourly ceiling at N-1, a frame written on the
  // steer rung (its hold) while its session loads; another unattended producer asked 200 s in (past the guard's 3-minute TTL) is
  // REFUSED, the load lands at 300 s and its answer is ONE charge. RED: a copy of the delivery object that names no keeper to the guard
  const guardMod = require(path.join(REPO, 'src/server/spend-guard.js'));
  const KEEPER = "  try { if (typeof keepSpendHolds === 'function') keepSpendHolds(owedHolds); } catch { log('[deliver] the spend guard\\'s hold keeper could not be named — a hold a load keeps past the guard\\'s 3 minutes can lapse'); }\n";
  const CDnoKeeper = MK.load(CD_PATH, anchored(CD_SRC, KEEPER, '', 'the guard told of no keeper'), 'no-keeper');
  const holdLawOf = async (CDm) => {
    const dataDir = fs.mkdtempSync(path.join(TMP, 'hold-')); fs.mkdirSync(path.join(dataDir, 'session-buffers'), { recursive: true });
    fs.writeFileSync(path.join(dataDir, 'session-buffers', 'w-hold.json'), JSON.stringify({ caps: { peerMessage: true, inputQueue: true, queueVerbs: capsOf('codex').inputModes.queueVerbs.slice() } }));
    const settings = { 'spend.unattendedPerIdentityHour': 2 };
    const G = guardMod.create({ dataDir, serverSetting: (k) => settings[k], identityOf: () => ({ key: 'slot-A', name: 'Alpha' }), getUserTodos: () => null, log: () => { } });
    const S = { backend: 'codex', mode: 'chat', name: 'hold', host: null, _webuiId: 'w-hold', backendSessionId: 'th-hold', _isStreaming: true, pty: { write() { } }, _resumeLoad: loadFact() };
    const L = CDm.create({ dataDir, activeSessions: new Map([['w-hold', S]]), peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false }), postChannelEvent: async () => ({ ok: false }) },
      getHosts: () => null, getConvIndex: () => null, serverSetting: () => undefined, emitPeerCard: () => true,
      authorizeSpend: (req) => G.authorize(req), noteSpend: (rec) => G.note(rec), releaseSpend: (rec) => G.release(rec), keepSpendHolds: (fn) => G.keepHoldsWhile(fn), log: () => { } });
    const t0 = Date.now();
    const first = G.authorize({ reason: 'job-notification', session: S }); if (first.ok) G.note({ reason: 'job-notification', session: S, hold: first.hold });   // N-1 of N used
    const sent = await L.deliverToConversation('th-hold', 'a notice', { kind: 'notification', spendReason: 'job-notification' });   // its hold fills the ceiling
    G.flush();   // the ledger's write lands meanwhile, as within half a second on a hub: what refuses the second is the ceiling, not the write (B-574d)
    const second = G.authorize({ reason: 'job-notification', session: S, now: t0 + 200000 });   // another producer, 200 s in, the load standing
    if (second.ok) G.note({ reason: 'job-notification', session: S, hold: second.hold });
    S._resumeLoad = null; L.noteLoadLanded(S, { now: t0 + 300000 });   // the landing at 300 s
    const v = L.settleRpcDelivery('th-hold', { ok: true, mode: 'turn', now: t0 + 310000 });   // its answer: a turn
    const snap = G.snapshot();
    return { sent: !!(sent && sent.ok && sent.steered), second: second.ok === true, why: second.why || null, v, charged: (snap.budget.identities['slot-A'] || []).length, expired: snap.holdsExpired };
  };
  const law = await holdLawOf(CD), lawCut = await holdLawOf(CDnoKeeper);
  ok(law.sent && law.second === false && law.why === 'hour-cap' && law.v === 'charged' && law.charged === 2 && law.expired === 0 && lawCut.sent && lawCut.second === true && lawCut.charged === 3 && lawCut.expired === 1,
    '⑨ r13238 (1): A HOLD OUTLIVES ITS ENTRY (the REAL spend guard) — the ceiling at 1 of 2, a frame held by a load takes the last slot; a second producer asked 200 s in is REFUSED, the landing\'s answer is ONE charge (2 of 2), no hold expired; RED (the guard told of no keeper): its hold lapsed at 3 minutes, the second producer ran and the ceiling was passed (3 of 2)', { law, lawCut });
  // r13238 (2): TWO LOADS IN A ROW in one conversation — the first ENDS (its record through the real events reader) and gives back its
  // frame then; the second's first answer settles the second's own frame. RED (the reader's end note cut): the cancelled load's entry
  // takes the next load's answer
  const ENDED_CALL = "            else if (st === 'ended') { try { deliverRef?.noteLoadGone?.(session); } catch (e) { console.warn(`[deliver] ${id}: the load's end note failed (${(e && (e.code || e.name)) || 'Error'})`); } }   // r13238 (2): no turn will run for what it held — given back now\n";
  const CEnoEnd = MK.load(CE_PATH, anchored(CE_SRC, ENDED_CALL, '', 'the reader\'s end note cut'), 'no-end-note');
  const twoLoadsOf = async (CEm) => {
    const dataDir = fs.mkdtempSync(path.join(TMP, 'two-')); fs.mkdirSync(path.join(dataDir, 'session-buffers'), { recursive: true });
    for (const w of ['w-s1', 'w-s2']) fs.writeFileSync(path.join(dataDir, 'session-buffers', `${w}.json`), JSON.stringify({ caps: { peerMessage: true, inputQueue: true, queueVerbs: capsOf('codex').inputModes.queueVerbs.slice() } }));
    const active = new Map(), money = { notes: [], releases: [] }; let n = 0;
    const L = CD.create({ dataDir, activeSessions: active, peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false }), postChannelEvent: async () => ({ ok: false }) },
      getHosts: () => null, getConvIndex: () => null, serverSetting: () => undefined, emitPeerCard: () => true,
      authorizeSpend: () => ({ ok: true, hold: `h${++n}`, identity: { key: 'slot-a', name: 'A' } }), noteSpend: (rec) => { money.notes.push(rec.hold); }, releaseSpend: (rec) => { money.releases.push(rec.hold); }, log: () => { } });
    const mkS = (wid) => ({ backend: 'codex', mode: 'chat', name: wid, host: null, _webuiId: wid, backendSessionId: 'th-two', _isStreaming: true, pty: { write() { } }, _resumeLoad: loadFact() });
    const S1 = mkS('w-s1'); active.set('w-s1', S1);
    await L.deliverToConversation('th-two', 'one', { kind: 'notification', spendReason: 'job-notification' });   // h1, held by load 1
    await readerOf(CEm, L, S1, 'w-s1')({ type: 'event_msg', payload: { type: '_resume_loading', state: 'ended', why: 'cancelled', ms: 1000 } });
    const atEnd = money.releases.slice();
    active.delete('w-s1');   // its wrapper gone (its own end says nothing more here)
    const S2 = mkS('w-s2'); active.set('w-s2', S2);
    await L.deliverToConversation('th-two', 'two', { kind: 'notification', spendReason: 'job-notification' });   // h2, held by load 2
    S2._resumeLoad = null; L.noteLoadLanded(S2);
    const v = L.settleRpcDelivery('th-two', { ok: true, mode: 'turn' });   // load 2's first answer
    return { atEnd, v, notes: money.notes, releases: money.releases };
  };
  const two = await twoLoadsOf(require(path.join(REPO, CE_PATH))), twoCut = await twoLoadsOf(CEnoEnd);
  ok(JS(two.atEnd) === JS(['h1']) && two.v === 'charged' && JS(two.notes) === JS(['h2']) && JS(twoCut.atEnd) === JS([]) && JS(twoCut.notes) === JS(['h1']),
    '⑨ r13238 (2): TWO LOADS IN A ROW — the first load\'s END gives back its frame then (h1, at the ended record), and the second load\'s first answer charges the second\'s own frame (h2); RED (the reader\'s end note cut): the cancelled load\'s entry took the next load\'s answer (h1 charged)', { two, twoCut });
  // r13238 (5): A FACT TAKEN UNREAD — the restore's reader marks it (its stream not read); the hub drops it at the first record a loading
  // wrapper cannot write (a turn's start), the page told by a word that is not «loading». RED: a copy of the reader without the drop
  ok(BR.resumeLoadingOf({ resumeLoading: { startedAt: 1, bytes: 9 } }, null).unread === true && BR.resumeLoadingOf({ resumeLoading: { startedAt: 1, bytes: 9 } }, '').unread === undefined,
    '⑨ r13238 (5): the restore\'s reader marks a fact taken with its stream NOT read (unread) — never one taken beside a stream it read');
  const DROP = "          if (session._resumeLoad && session._resumeLoad.unread === true && msg.type === 'event_msg' && (payload.type === 'task_started' || payload.type === 'peer_message_result')) {\n";
  const CEnoDrop = MK.load(CE_PATH, anchored(CE_SRC, DROP, "          if (false) {\n", 'the unread fact\'s drop cut'), 'no-unread-drop');
  const unreadOf = async (CEm) => {
    const S = { backend: 'codex', mode: 'chat', name: 'unread', host: null, _webuiId: 'w-unread', backendSessionId: 'th-unread', _resumeLoad: { ...loadFact(), unread: true } };
    const said = []; let feed = null; const pty = { onData: (cb) => { feed = cb; }, onExit() { }, write() { } };
    CEm.create({ engine: engineAny, deliverRef: null, permissionRulesRef: null }).attach(S, 'w-unread', pty, { feedLive() { }, broadcastToSession: (s, id, m) => { if (m && m.type === 'resume-loading') said.push(m.state); }, broadcastActiveSessions() { }, readSessionMeta: () => ({}), writeSessionMeta() { }, updateSessionTodos() { } });
    feed(JSON.stringify({ timestamp: new Date().toISOString(), type: 'event_msg', payload: { type: 'task_started', turn_id: 't-1' } }) + '\n'); await sleep(20);
    return { gone: S._resumeLoad === null, said };
  };
  const ur = await unreadOf(require(path.join(REPO, CE_PATH))), urCut = await unreadOf(CEnoDrop);
  ok(ur.gone && JS(ur.said) === JS(['none']) && !urCut.gone && JS(urCut.said) === JS([]),
    '⑨ r13238 (5): A FACT TAKEN UNREAD goes at the first record a loading wrapper cannot write (a turn\'s start) — the page told by a word that is not «loading» (its line goes, nothing said); RED (the drop cut, in a copy): the phantom line stands', { ur, urCut });
  // r13238 (3) and (1)'s wiring, by their text: the restore's two let-go roads end a standing load there; the hub hands the guard's keeper
  // to the delivery object and the delivery object to the restore
  const brSrc2 = read('src/server/boot-restore.js'), srv = read('server.js');
  ok(gateOf(brSrc2.includes("  activeSessions.delete(id); restoredSidecars.delete(id); broadcastActiveSessions();\n  loadLeaves(s, id);\n")) && gateOf(brSrc2.includes('    loadLeaves(listed, sockFile);   // r13238 (3)'))
    && gateOf(brSrc2.includes("  if (s._resumeLoad) { s._resumeLoad = null; try { broadcastToSession(s, id, { type: 'resume-loading', sessionId: id, state: 'none' }); } catch { } }\n  try { deliverRef?.noteLoadGone?.(s); } catch { }\n"))
    && verdictOf(srv.includes('keepSpendHolds: (fn) => spendGuard.keepHoldsWhile(fn),')) && verdictOf(srv.includes('getDeliver: () => { try { return deliver; } catch { return null; } },')),
    '⑨ r13238 (3): the restore\'s two let-go roads (unadopt, the late register\'s listing) end a standing load there — the fact cleared, the page told, its frames given back; (1) the hub hands the guard\'s keeper to the delivery object and the delivery object to the restore');
}

console.log('⑩ AN ENDED FORK IS A FACT OF THE WINDOW (主开发 r13459 A / r13471): every door that can resume from it reads it; the slot is dropped');
{
  // THE WINDOW's MENU, BY BEHAVIOUR: its row is the one its spec names — for an ended fork's window that is the SOURCE (Restart, Terminate,
  // Resume of ANOTHER conversation); the fact answers no row. RED: a copy of the taskbar without the fact's guard answers the source's row
  if (!('localStorage' in globalThis)) globalThis.localStorage = { getItem: () => null, setItem() { }, removeItem() { } };   // the page's store, stood in where node has none
  const TB = await import(path.join(REPO, 'src/lib/taskbar.js'));
  const SRC = { sessionId: 'src-1', webuiId: 'w-src', status: 'live', name: 'the source' };
  const app = { sidebar: { _allSessions: [SRC] } };
  const winOf = (ended) => ({ type: 'chat', _openSpec: { backendSessionId: 'src-1', serverId: 'w-fork' }, ...(ended ? { _endedFork: { sourceId: 'src-1' } } : {}) });
  const TBSRC = read('src/lib/taskbar.js');
  // the copy's own load-time registration of the window menu dropped (a second instance would register the same commands twice: a throw)
  const TBcut = await import(MK.write('src/lib/taskbar.js', anchored(anchored(TBSRC, "  if (win._endedFork || win._forkHeld) return null;", '', 'the fact\'s guard cut'), '\nregisterWindowMenu();\n', '\n', 'the copy registers nothing'), 'no-ended-fork', { esm: true }));
  ok(TB.sessionForWin(app, winOf(false)) === SRC && TB.sessionForWin(app, winOf(true)) === null && TBcut.sessionForWin(app, winOf(true)) === SRC,
    '⑩ THE WINDOW\'s MENU: a window whose spec names the source answers the source\'s row; an ENDED FORK\'s window answers NO row (no Restart, Terminate or Resume of the conversation it was made from); RED (the guard cut, in a copy): the source\'s live row — an act on ANOTHER conversation from the fork\'s window');
  // THE FACT, set where the page learns the fork ended, and read by every door of the live page (their code, read whole)
  const cv = read('src/lib/chat-view.js'), lay = read('src/lib/layout.js'), appSrc = read('src/lib/app.js'), life = read('src/lib/session-lifecycle.js');
  const mark = cv.slice(cv.indexOf('  _markEndedFork() {'), cv.indexOf('  noteForkSend() {'));
  const SPEC_READ = 'this._endedFork = { sourceId: (win && win._openSpec && win._openSpec.backendSessionId) || null };', TO_LAYOUT = 'if (win) { win._endedFork = this._endedFork; try { this.app?.layoutManager?.dropEndedFork?.(win); } catch { } }';
  ok(gateOf(mark.includes(SPEC_READ)) && gateOf(mark.indexOf(SPEC_READ) < mark.indexOf(TO_LAYOUT)) && gateOf(mark.includes('this._resumeBar.remove()'))
    && verdictOf(cv.indexOf("this._noteEndedForkOf(op.message);") > 0 && cv.indexOf("this._noteEndedForkOf(op.message);") < cv.indexOf("this._onCreateMessage(op.message, op.before ? op : null);")),
    '⑩ THE FACT (主开发 r13556 / r13564 — an ended fork\'s window names no conversation): kept on the window object, the source\'s id read BEFORE the spec goes, then the layout\'s road (dropEndedFork: the spec null, the row out of every held record by the close\'s road, saved though nobody typed — its behaviour: test-layout-stopped-window §A); the bar taken down; the hub\'s ended-fork notice sets it on the LIVE create BEFORE the view decides whether to draw or only count it (a reader scrolled up)');
  // 主开发 r13606 S6: THE CHAT VIEW's HALF BY BEHAVIOUR — the REAL methods of src/lib/chat-view.js (DOM-free at import) on a stand-in view.
  // The renderer asks the view of EVERY ended notice it draws (src/lib/chat-renderers.js — its one line, by its text)
  ok(gateOf(read('src/lib/chat-renderers.js').includes("const mine = this._resumeCancelWords ? this._resumeCancelWords(c) : null;")), '⑩ r13564 the renderer asks the view of every ended notice it draws (live, loaded or rebuilt) — the program\'s end no longer alone');
  const CVSRC = read('src/lib/chat-view.js');
  const { ChatView: CV } = await import(path.join(REPO, 'src/lib/chat-view.js'));
  const FSRC = 'c0de0001-src', FLANDED = 'c0de0002-own';
  const stand = (Cls, o = {}) => {
    const said = [], dropped = [], sent = [], recipes = [];
    const v = Object.assign(Object.create(Cls.prototype), {
      sessionId: 'sess-77-19000', _disposed: false, _messages: [], _elements: new Map(), _total: 0,
      winInfo: { id: 'win-f', title: 'Fork of a', _openSpec: { action: 'attachSession', serverId: 'sess-77-19000', backend: 'codex', backendSessionId: FSRC, sessionKey: 'codex:' + FSRC, cwd: '/w' } },
      _renderers: { appendSystem: (text) => { const el = { text: String(text), removed: false, classList: { add() { } }, remove() { el.removed = true; } }; said.push(el); return el; } },
      ws: { send: (m) => sent.push(m), onGlobal() { }, offGlobal() { }, attachesInFlight: () => 0 },
      app: { layoutManager: { dropEndedFork: (w) => { dropped.push(w.id); w._openSpec = null; }, noteOwnRecipe: (id) => recipes.push(id) }, sidebar: { _allSessions: [], _webuiSessions: [], refresh: async () => { } } },
      _hideTyping() { }, _setReadOnly() { this._readOnlyCalls = (this._readOnlyCalls || 0) + 1; },
      ...o,
    });
    return { v, said, dropped, sent, recipes, words: () => said.filter((e) => !e.removed).map((e) => e.text) };
  };
  const loading = (o = {}) => ({ _resumeLoadingFact: { bytes: null, startedAt: Date.now() - 4000 }, _resumeLoadFork: true, _resumeLoadLanded: false, _forkUnlanded: true, ...o });   // r13622: the not-landed fact, the window's own
  const notice = (fork, extra = {}) => ({ noticeKind: 'resume-ended', content: [{ type: 'resume_ended', why: 'exit', fork, ...extra }] });
  // THE MARK — from a drawn notice and from the live create's op; a NON-FORK ended notice does not mark
  const d1 = stand(CV); d1.v._resumeCancelSay({ why: 'exit', fork: true });
  const d2 = stand(CV); d2.v._resumeCancelSay({ why: 'too-large', fork: false });
  const c1 = stand(CV); c1.v._noteEndedForkOf(notice(true));
  const c2 = stand(CV); c2.v._noteEndedForkOf(notice(false));
  ok(gateOf(d1.v._endedFork?.sourceId === FSRC && d1.v.winInfo._endedFork === d1.v._endedFork && d1.dropped.length === 1 && d1.v.winInfo._openSpec === null) && gateOf(c1.v._endedFork?.sourceId === FSRC && c1.dropped.length === 1)
    && verdictOf(!d2.v._endedFork && !d2.dropped.length && !c2.v._endedFork && !c2.dropped.length && d2.v.winInfo._openSpec.backendSessionId === FSRC),
    '⑩ S6 THE MARK by behaviour: a FORK\'s ended notice — drawn (the renderer\'s ask) or on the live create\'s op — marks the window (its fact naming the source, read before the spec goes; the layout\'s drop asked once; the spec null); a RESUME\'s ended notice marks NOTHING (its spec still names its conversation)', { d1: d1.v._endedFork, d2: !!d2.v._endedFork, c2: !!c2.v._endedFork });
  // THE COUNT, ONCE A WINDOW (S2) — both orders
  const PAGE = (n) => `${n} message(s) sent from this page while it loaded did not reach Codex.`;
  const o1 = stand(CV, loading({ _forkSends: 2 }));
  o1.v._resumeLoadingEnded();   // «exited» first: this page's line
  const o1before = o1.words().filter((w) => w === PAGE(2)).length;
  o1.v._resumeCancelSay({ why: 'exit', fork: true, unsent: 3 });   // then the hub's notice WITH its count: the renderer says the hub's
  const o2 = stand(CV, loading({ _forkSends: 2, _resumeCancelPressedAt: Date.now() - 2000, _resumeCancelStartedAt: Date.now() - 6000 }));
  o2.v._resumeCancelSay({ why: 'too-large', fork: true, unsent: 2 });   // the hub's notice first (its count), then «exited» after this page's Cancel
  o2.v._resumeLoadingEnded();
  const o3 = stand(CV, loading({ _forkSends: 1 }));
  o3.v._resumeLoadingEnded(); o3.v._resumeLoadingEnded();   // a second end said nothing twice
  ok(o1before === 1 && gateOf(!o1.words().includes(PAGE(2))) && gateOf(!o2.words().some((w) => w.includes('from this page')) && o2.words().some((w) => /You cancelled/.test(w))) && verdictOf(o3.words().filter((w) => w === PAGE(1)).length === 1),
    '⑩ S2 THE COUNT IS SAID ONCE A WINDOW: «exited» first — this page\'s count line, then the hub\'s notice with its own count TAKES IT AWAY (the hub\'s wins where drawn); the hub\'s notice first — the «You cancelled» line after this page\'s Cancel carries NO count; a second end says nothing again', { o1: o1.words(), o2: o2.words(), o3: o3.words() });
  // THE LANDED LINE AT THE ATTACH REPLY (F2 through a reconnect): a fork's load held, the attach finds none standing ⇒ landed; a first attach,
  // a load still standing, a resume's load: nothing set
  const a1 = stand(CV, loading()); a1.v._noteAttachLoad({ type: 'attached', resumeLoad: null });
  const a2 = stand(CV); a2.v._noteAttachLoad({ type: 'attached', resumeLoad: null });
  const a3 = stand(CV, loading()); a3.v._noteAttachLoad({ type: 'attached', resumeLoad: { state: 'loading', fork: true } });
  const a4 = stand(CV, loading({ _resumeLoadFork: false, _forkUnlanded: false })); a4.v._noteAttachLoad({ type: 'attached', resumeLoad: null });
  ok(gateOf(a1.v._resumeLoadLanded === true && a1.v._forkUnlanded === false) && verdictOf(a2.v._resumeLoadLanded !== true && a3.v._resumeLoadLanded === false && a4.v._resumeLoadLanded === false)
    && verdictOf(CVSRC.indexOf('this._noteAttachLoad(msg);') > 0 && CVSRC.indexOf('this._noteAttachLoad(msg);') < CVSRC.indexOf("this._resumeLoadingSay(msg.resumeLoad ? { ...msg.resumeLoad, state: 'loading' } : { state: 'none' });")),
    '⑩ r13564 / S6 THE LANDED LINE AT THE ATTACH REPLY: a fork\'s load this page held, the attach finding none standing — LANDED; a first attach, a load still standing, a resume\'s load — nothing set; read before the attach clears the line', { a1: a1.v._resumeLoadLanded, a2: a2.v._resumeLoadLanded, a3: a3.v._resumeLoadLanded, a4: a4.v._resumeLoadLanded });
  // 主开发 r13606 / r13614 / r13616 THE MUST, ITS SHAPE: a fork's load stood here and had not landed; the re-attach REFUSED (the hub's
  // «Session … not found», no code) or the hub's «none» — the window is HELD, NOT ENDED, until THE HUB's FRESH WORD (one awaited ask of
  // GET /api/active?word=<its id>, whatever the tab's visibility): live ⇒ re-attach; kept naming another conversation ⇒ LANDED; kept naming
  // the source, or none ⇒ ENDED; restoring, not-read, a failed ask ⇒ nothing. Asked again by events, never by a timer
  const REFUSED = { type: 'error', sessionId: 'sess-77-19000', message: 'Session sess-77-19000 not found' };
  const WAIT = 'Waiting for VibeSpace to say whether this fork became a conversation.';
  const ENDED_LINE = 'This fork ended before it became a conversation. The conversation it was made from is untouched.';
  const realFetch = globalThis.fetch, realDoc = globalThis.document;
  const asks = []; let answer = null;
  globalThis.fetch = async (url) => { asks.push(String(url)); const a = typeof answer === 'function' ? answer(url) : answer; if (a instanceof Error) throw a; return { ok: !(a && a.http500), json: async () => (a && a.http500 ? a.body : a) }; };
  const wordOf = (is, extra = {}, of = 'sess-77-19000') => ({ sessions: [], word: { of, is, ...extra } });
  const settle = () => new Promise((r) => setTimeout(r, 25));
  const viewAsks = (x) => x.sent.filter((m) => m && m.type === 'attach' && m.viewOnly === true);
  const held = (Cls = CV, o = {}) => {
    const x = stand(Cls, loading({ _forkSends: 1, ...o }));
    x.inputHeld = []; x.reattached = 0; x.lists = []; x.owned = 0;
    x.v._chatInput = { setHeld: (on) => x.inputHeld.push(on) };
    x.v._reattach = () => { x.reattached++; };
    x.v._ownsWindow = () => { x.owned++; return false; };
    x.v.ws.onGlobal = (fn) => x.lists.push(fn); x.v.ws.offGlobal = (fn) => { x.lists = x.lists.filter((f) => f !== fn); };
    return x;
  };
  const refuse = async (x) => { x.v._onSessionError(REFUSED); await settle(); };
  const cvCut = async (needle, to, tag) => (await import(MK.write('src/lib/chat-view.js', anchored(CVSRC, needle, to, tag), tag, { esm: true }))).ChatView;
  // (1) THE HOLD — a failed ask: nothing concluded, nothing dropped; no rescue, no Resume, no pick; one waiting line; the input not offered
  answer = new Error('the hub did not answer');
  const h1 = held(); await refuse(h1);
  let cfgW = 0; h1.v.app.sidebar.setSessionConfig = () => { cfgW++; }; h1.v.app.sidebar.getSessionConfig = () => ({});
  h1.v._persistSessionConfig({ model: 'x' }); CV.prototype._showResumeBar.call(h1.v); h1.v._resumeAndClose({});
  ok(gateOf(!!h1.v._forkHold && h1.v.winInfo._forkHeld === true && asks.some((u) => u === '/api/active?word=sess-77-19000'))
    && gateOf(!h1.v._endedFork && h1.v.winInfo._openSpec?.backendSessionId === FSRC && !h1.dropped.length && !viewAsks(h1).length && !h1.v._readOnlyCalls && !h1.v._resumeBar && cfgW === 0 && h1.owned === 0)
    && verdictOf(h1.words().filter((w) => w === WAIT).length === 1 && !h1.words().includes(ENDED_LINE) && !h1.words().some((w) => /from this page/.test(w)) && h1.inputHeld.join() === 'true'),
    '⑩ r13614 L2 THE HOLD (a failed ask): HELD, NOT ENDED — the hub asked (GET /api/active?word=<its id>); NOTHING dropped (no mark, the spec still names its slot, no drop asked); no view-only rescue, no Resume bar, no Resume press, no pick written; ONE waiting line, no «ended» words, no count; the input not offered', { words: h1.words(), asks: asks.slice(-1) });
  const Rhold = await cvCut("    if (this._forkLoadHeld()) { this._forkLoadGone(); return; }\n", '', 'r13614-hold-cut');
  answer = new Error('down'); const r1 = held(Rhold); await refuse(r1);
  ok(verdictOf(!r1.v._forkHold && viewAsks(r1).length === 1 && viewAsks(r1)[0].backendSessionId === FSRC),
    '⑩ THE HOLD\'s RED (the hold\'s line removed, in a copy): the refused re-attach takes the resume\'s rescue ON THE SOURCE — a view-only attach of the conversation the fork was made from', { sent: r1.sent });
  // (2) A HIDDEN TAB: the ask is made and awaited all the same; RED — the tip (b7521e01c), which concluded from the page's old list
  globalThis.document = { hidden: true, addEventListener: () => { } };
  answer = wordOf('kept', { backend: 'codex', backendSessionId: FLANDED });
  const h2 = held(); await refuse(h2);
  const Rold = await cvCut("  async _forkWordOfHub(h) {\n    if (typeof fetch !== 'function') return null;\n", "  async _forkWordOfHub(h) {\n    { const row = (this.app?.sidebar?._allSessions || []).find((r) => r && r.kept === 'cw-' + this.sessionId.slice(5)); const own = row ? String(row.backendSessionId || row.sessionId || '') : ''; return own && own !== String(h.source) ? { landed: own } : { ended: true }; }\n    if (typeof fetch !== 'function') return null;\n", 'r13614-old-list');
  const r2 = held(Rold); await refuse(r2);
  globalThis.document = realDoc;
  ok(gateOf(!h2.v._forkHold && !h2.v._endedFork && h2.v.winInfo._openSpec?.backendSessionId === FLANDED) && verdictOf(!!r2.v._endedFork && r2.words().includes(ENDED_LINE)),
    '⑩ r13614 L1 A HIDDEN TAB: the hub\'s word is asked and awaited whatever the tab\'s visibility — here LANDED, the window names that conversation; RED (the tip\'s read of the page\'s old list, in a copy): «ended» concluded about a conversation that exists', { h2: h2.v.winInfo._openSpec, r2: r2.words() });
  // (3) NOTHING CONCLUDED: a failed answer (500), a word about another session, RESTORING, NOT READ, a hub that says no word
  const quiet = [['a 500', { http500: true, body: wordOf('none') }], ['another session\'s word', wordOf('none', {}, 'sess-other-1')], ['restoring', wordOf('restoring')], ['not read', wordOf('not-read')], ['no word', { sessions: [] }]];
  const qr = [];
  for (const [name, a] of quiet) { answer = a; const x = held(); await refuse(x); qr.push([name, !!x.v._forkHold && !x.v._endedFork && !x.dropped.length && !x.reattached]); }
  const Rok = await cvCut("      if (!r || !r.ok) return null;\n", '', 'r13614-failed-read');
  answer = { http500: true, body: wordOf('none') }; const r3 = held(Rok); await refuse(r3);
  ok(gateOf(qr.every(([, q]) => q)) && verdictOf(!!r3.v._endedFork),
    '⑩ r13614 L1 NOTHING CONCLUDED from a failed answer, a word about another session, RESTORING (a survivor still read: its attach is refused while it lives), NOT READ, or a hub that says no word — the window stays held; RED (the failed answer\'s line removed, in a copy): a 500 concluded «ended»', { qr });
  // (4) LIVE in the fresh answer: nothing marked, the window re-attaches as any window does, its input given back
  answer = wordOf('live');
  const h4 = held(); await refuse(h4);
  const Rlive = await cvCut("    if (word.live) this._forkHoldEnds(h, 'live');\n    else if (word.landed)", "    if (word.landed)", 'r13614-live-cut');
  const r4 = held(Rlive); await refuse(r4);
  ok(gateOf(!h4.v._forkHold && !h4.v._endedFork && !h4.dropped.length && h4.reattached === 1 && h4.inputHeld.join() === 'true,false' && !h4.words().includes(WAIT)) && verdictOf(!!r4.v._forkHold && r4.reattached === 0),
    '⑩ r13614 L1 LIVE: nothing marked, nothing dropped, the window RE-ATTACHES as any window does, its input given back, the waiting line gone; RED (the live word\'s line removed, in a copy): held, never re-attached', { h4: h4.words(), r4: r4.reattached });
  // (5) ENDED — kept naming the source, or none: the mark, the drop, its one sentence (S2), this page's count, READ-ONLY as «exited» (S3)
  const ends = [];
  for (const a of [wordOf('kept', { backend: 'codex', backendSessionId: FSRC }), wordOf('none')]) { answer = a; const x = held(); await refuse(x); ends.push(x); }
  const Rro = await cvCut("    if (h.sent > 0 && !this._forkCountSaid && !this._forkHubCounted) { const c = this._renderers.appendSystem(t('{n} message(s) sent from this page while it loaded did not reach Codex.', { n: h.sent })); c.classList.add('chat-resume-ended'); this._forkCountSaid = true; this._forkCountEl = c; }\n    this._setReadOnly();\n", "    if (h.sent > 0 && !this._forkCountSaid && !this._forkHubCounted) { const c = this._renderers.appendSystem(t('{n} message(s) sent from this page while it loaded did not reach Codex.', { n: h.sent })); c.classList.add('chat-resume-ended'); this._forkCountSaid = true; this._forkCountEl = c; }\n", 'r13614-readonly-cut');
  answer = wordOf('none'); const r5 = held(Rro); await refuse(r5);
  ok(gateOf(ends.every((x) => x.v._endedFork?.sourceId === FSRC && x.dropped.length === 1 && x.v.winInfo._openSpec === null && x.v._readOnlyCalls === 1 && !x.v._forkHold && !x.words().includes(WAIT)))
    && verdictOf(ends.every((x) => x.words().filter((w) => w === ENDED_LINE).length === 1 && x.words().filter((w) => w === PAGE(1)).length === 1 && !viewAsks(x).length) && !r5.v._readOnlyCalls),
    '⑩ r13614 ENDED (kept naming the source; none): the mark and the drop come WITH the word, «This fork ended before it became a conversation. The conversation it was made from is untouched.» once, this page\'s count once, READ-ONLY as «exited» makes a window (S3), no rescue; RED (the read-only line removed, in a copy): its input left offered', { ends: ends.map((x) => x.words()) });
  // (5b) B-7b3d: THE PAGE'S OWN LINES TAKE EACH OTHER'S PLACE AS ONE CHANGE of the view's keeper (src/lib/chat-end.js `line`): one asked for two changes would find
  // the view short of its end between them. The door notes the words standing before and after each change it is handed
  const doored = (Cls = CV) => {
    const x = held(Cls), line = x.v._renderers.appendSystem('the loading line');
    line.isConnected = true; x.v._resumeLoadingEl = line; x.door = [];
    x.v._endKeeper = { line(change) { const was = x.words(); try { return change(); } finally { x.door.push([was, x.words()]); } } };
    return x;
  };
  const doors = {};
  for (const [how, a] of [['none', wordOf('none')], ['live', wordOf('live')], ['landed', wordOf('kept', { backend: 'codex', backendSessionId: FLANDED })], ['failed', new Error('down')]]) { answer = a; const x = doored(); await refuse(x); doors[how] = x.door; }
  const SWAP = [['the loading line'], [WAIT]], END = [[WAIT], [ENDED_LINE, PAGE(1)]], same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const Rdoor = (await import(MK.write('src/lib/chat-view.js', anchored(anchored(CVSRC, "if (this._endKeeper) this._endKeeper.line(ends); else ends(); }", 'ends(); }', 'the end\'s door'), "const el = this._endKeeper ? this._endKeeper.line(swap) : swap();", 'const el = swap();', 'the swap\'s door'), 'b7b3d-doors-cut', { esm: true }))).ChatView;
  answer = wordOf('none'); const r5b = doored(Rdoor); await refuse(r5b);
  ok(gateOf(same(doors.none, [SWAP, END])) && gateOf(['live', 'landed', 'failed'].every((k) => same(doors[k], [SWAP]))) && verdictOf(r5b.door.length === 0 && r5b.words().includes(ENDED_LINE)),
    '⑩ B-7b3d the loading line and the waiting line take each other\'s place as ONE change, the waiting line and the words of the end as ONE more; a fork that lives, one that landed and a hub that did not answer ask for no second; RED (both doors cut, in a copy): the same words, and the keeper hears of none', { doors, red: r5b.door });
  // (6) THE EXCEPTION, LANDED — the rescue from the spec just written (S1: a stale live row of the old session id names the source)
  answer = wordOf('kept', { backend: 'codex', backendSessionId: FLANDED });
  const h6 = held(); h6.v.app.sidebar._allSessions = [{ webuiId: 'sess-77-19000', backend: 'codex', backendSessionId: FSRC, sessionId: FSRC, status: 'live' }];
  await refuse(h6);
  const Rland = await cvCut("    else if (word.landed) this._forkHoldEnds(h, 'landed', word);\n", '', 'r13614-landed-cut');
  const r6 = held(Rland); await refuse(r6);
  const RS1 = await cvCut("    const ids = given || this._getSessionIds() || {};", "    const ids = this._getSessionIds() || {};", 'r13614-s1-rescue');
  const r6b = held(RS1); r6b.v.app.sidebar._allSessions = h6.v.app.sidebar._allSessions;
  const RS1b = r6b.v; RS1b._getSessionIds = function () { const m = (this.app.sidebar._allSessions || []).find((s) => s.webuiId === this.sessionId); return { backend: 'codex', backendSessionId: m ? m.backendSessionId : this.winInfo._openSpec.backendSessionId }; };   // the read before S1: the old session's live row first
  await refuse(r6b);
  ok(gateOf(!h6.v._forkHold && !h6.v._endedFork && h6.v.winInfo._openSpec?.backendSessionId === FLANDED && h6.recipes.includes('win-f') && viewAsks(h6)[0]?.backendSessionId === FLANDED && h6.v._getSessionIds().backendSessionId === FLANDED)
    && verdictOf(!!r6.v._forkHold && !viewAsks(r6).length && viewAsks(r6b)[0]?.backendSessionId === FSRC),
    '⑩ r13614 THE EXCEPTION, LANDED: the window names THAT conversation (its spec, its row owed back), the view-only rescue asks IT — from the spec just written, though a stale live row of the old session id names the source (S1), and the window\'s ids read the spec alone; RED (the landed word\'s line removed): held; RED S1 (the rescue reading the window\'s ids, in a copy): a view of THE SOURCE', { spec: h6.v.winInfo._openSpec, ask: viewAsks(h6)[0], red: viewAsks(r6b)[0] });
  // (7) THE UN-MARK BRINGS THE RESUME BAR BACK: landed where nothing can be rescued in place (drawn messages) — read-only, its Resume open
  answer = wordOf('kept', { backend: 'codex', backendSessionId: FLANDED });
  const h7 = held(CV, { _elements: new Map([['m1', {}]]) }); await refuse(h7);
  h7.v._resumeAndClose({});
  ok(verdictOf(h7.v._readOnlyCalls === 1 && !h7.v._forkHold && !h7.v._endedFork && h7.owned === 1 && !viewAsks(h7).length),
    '⑩ r13614 THE UN-MARK: a landed fork whose window holds drawn messages goes read-only with its Resume bar BACK (the bar\'s and the press\'s guards open: no hold, no ended fact) — its own conversation\'s', { ro: h7.v._readOnlyCalls, owned: h7.owned });
  // (8) L3 — ASKED AGAIN BY EVENTS: the live list the hub sends, the tab's return to view; never a timer
  answer = new Error('down');
  const h8 = held(); await refuse(h8);
  answer = wordOf('none');
  for (const fn of [...h8.lists]) fn({ type: 'active-sessions', sessions: [] });
  await settle();
  const vis = []; globalThis.document = { hidden: true, addEventListener: (ev, fn) => { if (ev === 'visibilitychange') vis.push(fn); } };
  answer = new Error('down'); const h8b = held(); await refuse(h8b);
  answer = wordOf('live'); globalThis.document.hidden = false; for (const fn of vis) fn(); await settle();
  globalThis.document = realDoc;
  const holdSrc = CVSRC.slice(CVSRC.indexOf('  _forkLoadGone() {'), CVSRC.indexOf('  _forkHoldEnds(h, how, word = null) {'));
  ok(gateOf(!!h8.v._endedFork && h8.words().includes(ENDED_LINE)) && gateOf(h8b.reattached === 1 && !h8b.v._forkHold) && verdictOf(holdSrc.length > 200 && !/setTimeout|setInterval/.test(holdSrc)),
    '⑩ r13614 L3 ASKED AGAIN BY EVENTS: a held window asks again at the live list the hub sends (here ENDED) and at the tab\'s return to view (here LIVE: re-attached); the hold and its ask arm no timer', { h8: h8.words(), h8b: h8b.reattached });
  // (9) THE «none» ROAD — no conclusion from the page's own copy: HELD and the hub asked, both ways; RED: the road's line removed
  const n1 = held(); answer = wordOf('none'); n1.v._noteLoadLeft({ type: 'resume-loading', state: 'none' }); await settle();
  const n2 = held(); answer = wordOf('live'); n2.v._webuiSessions = []; n2.v._noteLoadLeft({ type: 'resume-loading', state: 'none' }); await settle();
  const Rnone = await cvCut("    if (!msg || msg.state !== 'none' || !this._forkLoadHeld()) return;\n    this._forkLoadGone();\n", "    if (!msg || msg.state !== 'none' || !this._forkLoadHeld()) return;\n", 'r13614-none-cut');
  const asked9 = asks.length;
  const rn = held(Rnone); answer = wordOf('none'); rn.v._noteLoadLeft({ type: 'resume-loading', state: 'none' }); await settle();
  ok(gateOf(!!n1.v._endedFork && n1.words().includes(ENDED_LINE)) && gateOf(n2.reattached === 1 && !n2.v._endedFork) && verdictOf(!rn.v._forkHold && !rn.v._endedFork && asks.length === asked9 && rn.words().length === 0),
    '⑩ r13614 THE «none» ROAD: held and the hub asked — ENDED where it says so, LIVE (re-attached) where it says so; RED (the road\'s line removed, in a copy): the window left live-looking, nothing asked, nothing said', { n1: n1.words(), n2: n2.reattached, rn: rn.words() });
  // (10) 主开发 r13622 THE MUST: «THIS WINDOW HOLDS A FORK THAT HAS NOT LANDED» IS ITS OWN FACT — the word LIVE, the window re-attaches, the
  // session ends between the word and the attach (the hub's «ended during attach»): the attach refused AGAIN is held again, never the plain
  // rescue on the source; RED (the fact's line removed: the tip read the loading line, which the hold had cleared)
  answer = wordOf('live');
  const h10 = held(); await refuse(h10);
  const liveFirst = h10.reattached === 1 && !h10.v._forkHold;
  answer = new Error('down'); await refuse(h10);
  const Rfact = await cvCut("  _forkLoadHeld() { return this._forkUnlanded === true && !this._endedFork; }", "  _forkLoadHeld() { return this._resumeLoadFork === true && !!this._resumeLoadingFact && this._resumeLoadLanded !== true; }", 'r13622-fact-cut');
  answer = wordOf('live'); const r10 = held(Rfact); await refuse(r10);
  answer = new Error('down'); await refuse(r10);
  ok(gateOf(liveFirst) && gateOf(!!h10.v._forkHold && !viewAsks(h10).length && !h10.v._readOnlyCalls && h10.v._forkUnlanded === true) && verdictOf(!r10.v._forkHold && viewAsks(r10).length === 1 && viewAsks(r10)[0].backendSessionId === FSRC),
    '⑩ r13622 THE MUST: the not-landed fact is the window\'s own — after the word LIVE (re-attached), the attach refused AGAIN is HELD again: no view of the source, no Resume; RED (the tip\'s read of the loading line, in a copy): the plain rescue ON THE SOURCE', { held: !!h10.v._forkHold, red: viewAsks(r10) });
  // (11) P1 — THE HOLD ENDS WITH ITS WINDOW: a held view disposed leaves no socket handler and no document listener; RED: the line removed
  answer = new Error('down');
  const h11 = held(); await refuse(h11);
  const hadList = h11.lists.length, ac11 = h11.v._forkHold && h11.v._forkHold.ac;
  try { h11.v.dispose(); } catch { }   // the rest of a disposal reads a real page; its first line is the hold's
  const Rdisp = await cvCut("    this._endForkHoldListeners();   // 主开发 r13622 P1: a held window's two listeners end with it\n", '', 'r13622-dispose-cut');
  const r11 = held(Rdisp); await refuse(r11);
  try { r11.v.dispose(); } catch { }
  ok(gateOf(hadList === 1 && h11.lists.length === 0 && !!ac11 && ac11.signal.aborted === true) && verdictOf(r11.lists.length === 1),
    '⑩ r13622 P1 THE HOLD ENDS WITH ITS WINDOW: a held view disposed — its live-list handler removed, its document listener\'s signal aborted; RED (the line removed, in a copy): the handler outlives the view', { had: hadList, left: h11.lists.length, red: r11.lists.length });
  // (12) P2 — ONE READER OF THE LANDED MARK: the window's menu row of a fork landed while away is its own conversation's, never a stale live
  // row of its old session id (the source); the identity sync, the billing switcher and the view's ids ask the same reader
  const AM = await import(path.join(REPO, 'src/lib/agent-meta.js'));
  const rows12 = { sidebar: { _allSessions: [{ webuiId: 'sess-77-19000', sessionId: FSRC, status: 'live' }, { sessionId: FLANDED, status: 'stopped' }] } };
  const win12 = { type: 'chat', _forkLanded: FLANDED, _openSpec: { action: 'attachSession', serverId: 'sess-77-19000', backendSessionId: FLANDED } };
  const TBred = await import(MK.write('src/lib/taskbar.js', anchored(anchored(TBSRC, "  return (spec.serverId && !landedAway(win) && all.find(", "  return (spec.serverId && all.find(", 'the reader cut'), '\nregisterWindowMenu();\n', '\n', 'the copy registers nothing'), 'r13622-p2-cut', { esm: true }));
  const APPSRC = read('src/lib/app.js'), LIFESRC = read('src/lib/session-lifecycle.js');
  ok(gateOf(AM.landedAway(win12) === true && AM.landedAway({}) === false) && gateOf(TB.sessionForWin(rows12, win12)?.sessionId === FLANDED && TBred.sessionForWin(rows12, win12)?.sessionId === FSRC)
    && verdictOf(APPSRC.includes('let match = landedAway(win) ? null : (byWebui.get(session.sessionId) || null);') && LIFESRC.includes('live = term && term.sessionId && !landedAway(win) ? allSess.find(s => s.webuiId === term.sessionId) : null;') && CVSRC.includes('const match = landedAway(this.winInfo) ? null : allSess.find(s => s.webuiId === this.sessionId);')),
    '⑩ r13622 P2 ONE READER OF THE LANDED MARK (agent-meta landedAway): the window\'s menu row of a fork landed while away is ITS conversation\'s, not the stale live row of its old session (the source); RED (the reader cut from the taskbar, in a copy): the source\'s row; the identity sync, the billing switcher and the view\'s own ids ask the same reader', { real: TB.sessionForWin(rows12, win12)?.sessionId, red: TBred.sessionForWin(rows12, win12)?.sessionId });
  globalThis.fetch = realFetch;
  // S4: THE STATUS BAR's PICKS read the fact — an ended fork's window writes no conversation's config and restart-resumes nothing
  const p1 = stand(CV); let cfg = 0, resumed = 0;
  p1.v.app.sidebar = { _allSessions: [{ webuiId: 'sess-77-19000', backend: 'codex', backendSessionId: FSRC, sessionId: FSRC, cwd: '/w' }], setSessionConfig: () => { cfg++; }, getSessionConfig: () => ({}) };
  p1.v.app.killSession = () => { }; p1.v.app.resumeSession = () => { resumed++; };
  p1.v._resumeCancelSay({ why: 'exit', fork: true });
  p1.v._persistSessionConfig({ model: 'x' }); p1.v._restartWithPermission('default');
  const p2 = stand(CV); let cfg2 = 0;
  p2.v.app.sidebar = { _allSessions: p1.v.app.sidebar._allSessions, setSessionConfig: () => { cfg2++; }, getSessionConfig: () => ({}) };
  p2.v._persistSessionConfig({ model: 'x' });
  ok(gateOf(cfg === 0 && resumed === 0) && verdictOf(cfg2 === 1),
    '⑩ S4 THE STATUS BAR\'s PICKS: in an ended fork\'s window (its live row, until the list drops it, names the source) a model / effort / permission pick writes NO conversation\'s config and restart-resumes nothing; CONTROL a window that is no ended fork writes its config', { cfg, resumed, cfg2 });
  const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  ok(gateOf(ZH.includes('"{n} message(s) sent from this page while it loaded did not reach Codex.": "在它加载期间从这个页面发送的 {n} 条消息没有送达 Codex。"')) && gateOf(JA.includes('"{n} message(s) sent from this page while it loaded did not reach Codex.": "読み込み中にこのページから送った {n} 件のメッセージは Codex に届いていません。"'))
    && gateOf(ZH.includes('"This fork ended before it became a conversation. The conversation it was made from is untouched.": "这个分叉还没成为独立的对话就结束了。原对话未受影响。"')) && gateOf(JA.includes('"This fork ended before it became a conversation. The conversation it was made from is untouched.": "このフォークは会話になる前に終了しました。元の会話はそのままです。"'))
    && verdictOf(ZH.includes('"Waiting for VibeSpace to say whether this fork became a conversation."') && JA.includes('"Waiting for VibeSpace to say whether this fork became a conversation."')),
    '⑩ the sentences\' rows (zh, ja): this page\'s count; a fork that ended before it became a conversation (r13614 S2); the hold\'s waiting line');
  const AT = (src, from) => src.slice(src.indexOf(from), src.indexOf(from) + 900);
  ok(gateOf(AT(cv, '  _showResumeBar() {').includes('if (this._endedFork || this._forkHold) return;')) && gateOf(AT(cv, '  _resumeAndClose({').includes('if (this._endedFork || this._forkHold) return;')) && gateOf(AT(cv, '  _resendWaiting(at) {').includes('if (this._endedFork || this._forkHold) return;'))
    && gateOf(lay.includes('if (win._endedFork) return null; // 主开发 r13471')) && gateOf(appSrc.includes('if (win._endedFork || win._forkHeld) continue;')) && verdictOf(AT(life, '  showBillingSwitcher(winId, anchor) {').includes('if (win._endedFork || win._forkHeld) return;')),
    '⑩ EVERY DOOR READS IT: the bar (before any message is loaded) and its presses (Resume, the waiting message\'s re-send, the account bar\'s), the billing switcher, the identity sync (no retitle from the source\'s row), and the layout\'s capture — THE SLOT IS DROPPED: never saved, so a reload, another device and the boot restore never bring it back');
  // 主开发 r13553 F2: A FORK THAT LOADED IS A CONVERSATION — by the order: this page's Cancel pressed while the fork loads, the load COMPLETING
  // before the kill lands («loaded» takes the line away, the pressed mark stays), then the exit: NOT an ended fork. RED: the condition before
  // the cure (the pressed mark alone) marks it — its Resume doors closed, its slot dropped, an untrue count
  const say = cv.slice(cv.indexOf('  _resumeLoadingSay(f) {'), cv.indexOf('  _resumeLoadingSay(f) {') + 1400);
  const RW10 = await import(path.join(REPO, 'src/lib/chat-renderers.js')), RW10_SRC = read('src/lib/chat-renderers.js');   // this section's own (the earlier ones are block-scoped)
  const NL = RW10.forkLoadNeverLanded;
  const RWold = await import(MK.write('src/lib/chat-renderers.js', anchored(anchored(RW10_SRC, 'fork === true && landed !== true && (loading === true || pressed === true)', 'fork === true && (loading === true || pressed === true)', 'the landing not read'), "from 'marked';", `from ${JSON.stringify(import.meta.resolve('marked'))};`, 'the bare package from the tree'), 'fork-landing-unread', { esm: true }));
  const scenes = { cancelBeatenByLoad: { fork: true, landed: true, loading: false, pressed: true }, cancelled: { fork: true, landed: false, loading: false, pressed: true }, exitWhileLoading: { fork: true, landed: false, loading: true, pressed: false }, resumeCancelled: { fork: false, landed: false, loading: false, pressed: true } };
  ok(NL(scenes.cancelBeatenByLoad) === false && NL(scenes.cancelled) === true && NL(scenes.exitWhileLoading) === true && NL(scenes.resumeCancelled) === false && RWold.forkLoadNeverLanded(scenes.cancelBeatenByLoad) === true
    && gateOf(say.includes("if (f && f.state === 'loaded') { this._resumeLoadLanded = true; this._forkUnlanded = false; }")) && verdictOf(say.includes('if (!this._resumeLoadingFact) this._resumeLoadLanded = false;')),
    '⑩ r13553 F2 — A FORK THAT LOADED IS A CONVERSATION: a Cancel pressed while it loaded, the load completing first, then the exit — NOT an ended fork (its doors open, its slot kept, no count); a fork cancelled before it loaded, or ended while loading, IS one; a resume is never one; RED (the condition before the cure: the pressed mark alone): the loaded fork marked ended', scenes);
  ok(gateOf(lay.includes('if (win?._endedFork) continue; // 主开发 r13553 F1')) && verdictOf(lay.indexOf('if (win?._endedFork) continue; // 主开发 r13553 F1') < lay.indexOf('this.app.wm.closeWindow(id);')),
    '⑩ r13553 F1 — the apply\'s «close what another page\'s record does not list» loop spares an ended fork\'s window (its behaviour: test-layout-stopped-window §F1)');
  ok(gateOf(cv.includes('this.noteForkSend();   // 主开发 r13471')) && verdictOf(life.includes('chatView.noteForkSend?.();')),
    '⑩ THE COUNT: every message this page sends to the window (its input, the Fork dialog\'s first message) is counted — said only where the fork ended (nothing sent to a fork that never became a conversation reached Codex)');
}

console.log('— ⑪ THE THREAD\'S FOLDER (主开发 r14859, unit one): a Codex conversation\'s folder comes from the thread\'s own records only');
{
  // The release moved the conversation's folder at EVERY record that carried one (src/server/stdout/codex-events.js), and the
  // wrapper's exec_command_begin carries THE COMMAND's folder (data/bin/codex-chat-wrapper.js handleItemStarted): a folder member
  // was «not in any Task Group» at its own call after one command elsewhere, and one command inside ANOTHER group's folder row
  // made it that group's member (its context block, its log). The reader is the REAL one, the groups the REAL store (rooted
  // folder rows; the drawing door and the deciding door). RED: a copy of the reader with the release's line.
  const CE11_PATH = 'src/server/stdout/codex-events.js', CE11_SRC = read(CE11_PATH);
  const THREAD_ONLY = "          if ((msg.type === 'session_meta' || msg.type === 'turn_context') && payload.cwd && session.cwd !== payload.cwd) {\n";
  const CEany = MK.load(CE11_PATH, anchored(CE11_SRC, THREAD_ONLY, '          if (payload.cwd && session.cwd !== payload.cwd) {\n', 'the release\'s line: a folder from any record'), 'any-record-cwd');
  const { TaskGroupManager } = require(path.join(REPO, 'src/task-groups.js'));
  const base = fs.mkdtempSync(path.join(TMP, 'cwd-'));
  const home = path.join(base, 'home-a'), other = path.join(base, 'other-b'), loose = path.join(base, 'loose'), moved = path.join(base, 'moved-c');
  for (const d of [home, other, loose, moved, path.join(base, 'tg')]) fs.mkdirSync(d, { recursive: true });
  const tasks = new TaskGroupManager({ dataDir: path.join(base, 'tg'), onChange() { } });
  const GA = tasks.create({ title: 'Folder A', folders: [home] }).id, GB = tasks.create({ title: 'Folder B', folders: [other] }).id;
  const askOf = (S) => ({ sessionKey: `codex:${S.backendSessionId || 'none'}`, cwd: S.cwd, hostId: null });
  const doors = async (S) => ({ cwd: S.cwd, drawn: tasks.groupsForSession(askOf(S)).map((g) => g.id).sort().join(','), decided: (await tasks.groupsForSessionDecided(askOf(S))).map((g) => g.id).sort().join(',') });
  const engine11 = new Proxy({}, { get: () => () => { } });
  // r14862 (1): THE REPORT'S OWN DOOR — the REAL agent routes (src/agent-routes.js) over the same store and the same live record
  // the reader moves; the task progress call is the agent's vibespace-task progress
  const { setupAgentRoutes } = require(path.join(REPO, 'src/agent-routes.js'));
  const taskDoorOf = (S) => {
    const routes = {}, app = { get: (p, h) => { routes[`GET ${p}`] = h; }, post: (p, h) => { routes[`POST ${p}`] = h; } };
    setupAgentRoutes({ app, activeSessions: new Map([['w-cwd11', S]]), tasks,
      sessionStatus: { snapshot: () => ({}), get: () => null, consumeNotice: () => null, consumeNotices: () => [], pendingNotices: () => [], rekey: () => {}, clear: () => null, setByUser: () => null, setByAgent: () => ({ state: 'working' }), history: () => [] },
      SessionStatusManager: { renderNotice: () => '', renderNotices: () => '' },
      userTodos: { rekey: () => {}, forSession: () => [], resolveByAgent: () => null, add: () => ({ id: 'x', text: 'q' }) },
      sessionStatusKey: (s, id) => `codex:${s.backendSessionId || id}`, serverSetting: () => undefined, scheduleCtxSync: () => {}, remoteCtxBaseFor: () => null });
    return (body) => new Promise((resolve) => {
      let code = 200;
      const res = { status: (c) => { code = c; return res; }, json: (o) => { resolve({ code, out: o }); return res; } };
      routes['POST /api/agent/task-progress']({ headers: { authorization: 'Bearer vsst_cwd11' }, query: {}, body }, res);
    });
  };
  const sceneOf = async (CEm) => {
    const metas = new Map();
    const S = { backend: 'codex', mode: 'chat', name: 'cwd', host: null, cwd: home, sockName: 'cw-cwd11', buffer: '', agentToken: 'vsst_cwd11' };
    const taskDoor = taskDoorOf(S);
    let feed = null; const pty = { onData: (cb) => { feed = cb; }, onExit() { }, write() { } };
    CEm.create({ engine: engine11, deliverRef: null, permissionRulesRef: null }).attach(S, 'w-cwd11', pty, { feedLive() { }, broadcastToSession() { }, broadcastActiveSessions() { }, readSessionMeta: (k) => metas.get(k) || null, writeSessionMeta: (k, m) => { metas.set(k, m); }, updateSessionTodos() { } });
    const line = async (o) => { feed(JSON.stringify({ timestamp: new Date().toISOString(), ...o }) + '\n'); await sleep(5); };
    await line({ type: 'session_meta', payload: { id: 'thr-cwd11', cwd: home } });
    const start = await doors(S);
    await line({ type: 'event_msg', payload: { type: 'exec_command_begin', call_id: 'c1', command: 'ls', cwd: loose } });
    const inLoose = { ...(await doors(S)), door: await taskDoor({ note: 'progress after a command elsewhere' }) };
    await line({ type: 'event_msg', payload: { type: 'exec_command_begin', call_id: 'c2', command: 'ls', cwd: other } });
    const inOther = await doors(S);
    await line({ type: 'wrapper_meta', payload: { threadId: 'thr-cwd11', threadName: 'renamed after the commands' } });   // a meta write AFTER them
    const m = metas.get('cw-cwd11') || {};
    const R = { backend: 'codex', host: null, backendSessionId: 'thr-cwd11', cwd: '' };
    if (m && m.cwd) R.cwd = m.cwd;   // the restore's own step (src/server/boot-restore.js adoptRestoredThread, pinned below)
    const restored = { meta: m.cwd || null, ...(await doors(R)) };
    await line({ type: 'turn_context', payload: { turn_id: 't2', cwd: moved } });
    return { start, inLoose, inOther, restored, turnMoved: S.cwd };
  };
  const real = await sceneOf(require(path.join(REPO, CE11_PATH))), any = await sceneOf(CEany);
  ok(real.start.cwd === home && real.start.drawn === GA && real.start.decided === GA && any.start.drawn === GA,
    '⑪ (0) control: the thread\'s own folder at its start makes the conversation its folder group\'s member on both doors (both readers)', JSON.stringify({ real: real.start, any: any.start }));
  ok(real.inLoose.cwd === home && real.inLoose.drawn === GA && real.inLoose.decided === GA && any.inLoose.cwd === loose && any.inLoose.drawn === '' && any.inLoose.decided === '',
    '⑪ (a) THE REPORT: a command run in a folder no group holds moves nothing — the conversation stays its group\'s member on both doors; RED (the release\'s line): its folder becomes the command\'s and the door finds no group («not in any Task Group»)', JSON.stringify({ real: real.inLoose, any: any.inLoose }));
  ok(real.inOther.cwd === home && real.inOther.drawn === GA && real.inOther.decided === GA && any.inOther.cwd === other && any.inOther.drawn === GB && any.inOther.decided === GB,
    '⑪ (b) THE FENCE: a command run inside ANOTHER group\'s folder row hands the conversation nothing of that group — no member of it on either door (no context block, no log line); RED: the release\'s line makes it that group\'s member, and its own group\'s no more', JSON.stringify({ real: real.inOther, any: any.inOther }));
  ok(real.restored.meta === home && real.restored.drawn === GA && real.restored.decided === GA && any.restored.meta === other && any.restored.drawn === GB,
    '⑪ (c) THE FENCE AFTER A RESTORE: the session meta written after those commands carries the thread\'s folder, so the restored conversation is its own group\'s member and nothing of the other\'s; RED: the release wrote the command\'s folder and the restore made it the other group\'s member', JSON.stringify({ real: real.restored, any: any.restored }));
  ok(real.turnMoved === moved && any.turnMoved === moved,
    '⑪ (d) control: the thread\'s own records still move its folder (a turn_context in a new folder) — the cure gates the record\'s kind, never the move', JSON.stringify({ real: real.turnMoved, any: any.turnMoved }));
  ok(gateOf(read('src/server/boot-restore.js').includes('    if (m && m.cwd) s.cwd = m.cwd;')) && gateOf(CE11_SRC.includes(THREAD_ONLY)),
    '⑪ pins: the restore takes the conversation\'s folder from its session meta (boot-restore adoptRestoredThread — the step leg (c) stands in for), and the reader\'s one gate is the line the red copy undoes');
  ok(real.inLoose.door.code === 200 && any.inLoose.door.code === 403 && any.inLoose.door.out && any.inLoose.door.out.error === 'this session is not in any Task Group',
    '⑪ (e) THE REPORT\'S OWN DOOR (r14862 (1)): through the REAL agent task route, a member by folder that ran a command elsewhere logs its progress (200); RED (the release\'s line): 403 «this session is not in any Task Group»', JSON.stringify({ real: real.inLoose.door, any: any.inLoose.door }));
  // r14862 (2): THE FENCE'S PREMISE — the thread's folder the wrapper reports (session_meta, turn_context) is assigned ONCE, in
  // updateMetaFromThread (the thread's start / resume / fork reply and the thread notifications), and buildTurnContext reads it:
  // no command, tool or approval moves it. RED: a planted copy of the wrapper with a second assignment (a command's folder)
  const W11 = read('data/bin/codex-chat-wrapper.js');
  const premiseOf = (src) => {
    const all = src.match(/\bmeta\.cwd\s*=(?!=)/g) || [];
    const upd = (src.match(/\nfunction updateMetaFromThread\([\s\S]*?\n\}\n/) || [''])[0];
    const btc = (src.match(/\nfunction buildTurnContext\([\s\S]*?\n\}\n/) || [''])[0];
    return all.length === 1 && /\bmeta\.cwd\s*=(?!=)/.test(upd) && /\n {4}cwd: meta\.cwd,\n/.test(btc) && !/Object\.assign\(meta\b/.test(src) && !/\bmeta\[[^\]]+\]\s*=(?!=)/.test(src);
  };
  const W11two = anchored(W11, '    const input = { command, cwd: item.cwd || meta.cwd };\n', '    meta.cwd = item.cwd || meta.cwd;\n    const input = { command, cwd: item.cwd || meta.cwd };\n', 'a second assignment of the thread\'s folder (a command\'s)');
  ok(premiseOf(W11) && !premiseOf(W11two),
    '⑪ (f) THE FENCE\'S PREMISE (r14862 (2)): the wrapper assigns the thread\'s folder ONCE (updateMetaFromThread) and buildTurnContext reads it — the turn_context the reader takes cannot move by a command; RED: a planted second assignment fails the pin');
}

console.log('— ⑫ THE THREAD\'S OWN FOLDER AT A RESUME (主开发 r14865 / r14868, unit three): moved back only on the proof, else kept and said once by id');
{
  // A conversation the release moved (a respawn after a command elsewhere started its thread there) stays moved; at EVERY resume the
  // folder handed to the start is judged against the thread's own — its rollout's id-matched session_meta (the program writes it
  // once, at the create), read off the loop by the REAL adapter through the codex descriptor's store hook; the proof's directory
  // read by the REAL one probe line (cwd-wait dirAt). Planted rollouts under this suite's own home; REDs: copies of the step (the
  // act, the link, the proof, the paired guard, the said-once) and of the adapter's reader (the id match).
  const RTF_PATH = 'src/server/resume-thread-folder.js', RTF_SRC = read(RTF_PATH);
  const RTF = require(path.join(REPO, RTF_PATH));
  const hstore = require(path.join(REPO, 'src/harnesses')).get('codex').store;
  const base12 = fs.mkdtempSync(path.join(TMP, 'tf-'));
  const A = path.join(base12, 'home-a'), B = path.join(base12, 'moved-b'), LINK = path.join(base12, 'link-a'), PX = path.join(base12, 'parent-x');
  const GONE = path.join(base12, 'old-home', 'proj'), FILE = path.join(base12, 'a-file');   // GONE: the home's OLD path after a home rename
  for (const d of [A, B, PX]) fs.mkdirSync(d, { recursive: true });
  fs.symlinkSync(A, LINK); fs.writeFileSync(FILE, 'x');
  const SDIR = path.join(os.homedir(), '.codex', 'sessions', '2026', '12', '21'); fs.mkdirSync(SDIR, { recursive: true });
  const T = (n) => `019b2c3d-0000-7000-8000-0000000a${String(n).padStart(4, '0')}`;
  const meta = (id, cwd) => JSON.stringify({ timestamp: '2026-12-21T00:00:00.000Z', type: 'session_meta', payload: { id, cwd, originator: 'codex_cli_rs' } });
  const turn = (cwd) => JSON.stringify({ timestamp: '2026-12-21T00:00:01.000Z', type: 'turn_context', payload: { cwd, model: 'gpt-x' } });
  const plant = (id, lines) => fs.writeFileSync(path.join(SDIR, `rollout-2026-12-21T00-00-00-${id}.jsonl`), lines.join('\n') + '\n');
  const P0 = '019b2c3d-0000-7000-8000-00000000ffff';   // a parent thread whose meta a fork's / a sub-agent's rollout copies
  plant(T(1), [meta(T(1), A), turn(A), turn(B)]);                 // MOVED: born in A, a respawn ran it in B
  plant(T(2), [meta(T(2), A), turn(A)]);                          // SAME
  plant(T(3), [meta(T(3), A), turn(A)]);                          // handed the link to A
  plant(T(4), [meta(T(4), GONE), turn(GONE), turn(B)]);           // its own folder gone (a home renamed)
  plant(T(5), [meta(T(5), FILE), turn(B)]);                       // its own «folder» a file now
  plant(T(7), [meta(P0, A), turn(B)]);                            // only a COPIED meta (the parent's): its own folder not read
  plant(T(8), [meta(P0, PX), meta(T(8), A), turn(B)]);            // a sub-agent's rollout: the parent's meta first, its own second
  plant(T(9), [meta(T(9), A), turn(B)]);                          // a PAIRED machine's conversation whose id this disk also holds
  plant(T(10), [meta(T(10), A), turn(B)]);                        // the start road's own leg
  plant(T(11), [meta(T(11), A)]);                                 // round 388: a COMPRESSED rollout (renamed .jsonl.zst below, before any lookup walks)
  fs.renameSync(path.join(SDIR, `rollout-2026-12-21T00-00-00-${T(11)}.jsonl`), path.join(SDIR, `rollout-2026-12-21T00-00-00-${T(11)}.jsonl.zst`));
  plant(T(12), [...Array.from({ length: 3000 }, () => turn(B)), meta(T(12), A)]);   // round 388: its own meta past the head's bound (300 KB in)
  const judge = async (M, id, handed, extra = {}, store = hstore) => {
    const lines = [];
    const r = await M.startFolder({ data: { resume: true, resumeId: id, ...extra }, cwd: handed, hstore: store, log: (l) => lines.push(l) });
    return { ...r, lines };
  };
  const cut = (src, find, repl, why, tag) => MK.load(RTF_PATH, anchored(src, find, repl, why), tag);   // a copy of the step with ONE named edit
  const NO_ACT = cut(RTF_SRC, "  return out('moved', own.folder);\n", "  return out('moved');\n", 'the act cut (the own folder never handed back)', 'tf-no-act');
  const NO_LINK = cut(RTF_SRC, "  if (h && h.state === 'dir' && h.real === o.real) return out('same');", "  if (false) return out('same');", 'the real-path sameness cut', 'tf-no-link');
  const NO_PROOF = MK.load(RTF_PATH, anchored(anchored(anchored(RTF_SRC, "  if (st === 'gone') return keep('gone');\n", '', 'the proof cut: gone'), "  if (st === 'not-dir') return keep('not-dir');\n", '', 'the proof cut: not a directory'), "  if (st !== 'dir') return keep('not-read');\n", '', 'the proof cut: not read'), 'tf-no-proof');
  const NO_PAIRED = cut(RTF_SRC, "  if (data.hostId && data.hostId !== 'local') return keep('paired', String(data.hostId));\n", '', 'the paired guard cut', 'tf-no-paired');
  const NO_ONCE = cut(RTF_SRC, '    if (!said.has(k)) {\n', '    {\n', 'the said-once memory cut', 'tf-no-once');
  // the ADAPTER's reader with its id match cut — the head's FIRST session_meta taken, whoever's it is
  const CX_PATH = 'src/adapters/codex.js', CX_SRC = read(CX_PATH);
  const CXfirst = MK.load(CX_PATH, anchored(CX_SRC, "      if (!r || r.type !== 'session_meta' || !r.payload || String(r.payload.id || '') !== id) continue;\n", "      if (!r || r.type !== 'session_meta' || !r.payload) continue;\n", 'the own-meta id match cut'), 'tf-first-meta');
  const firstStore = { threadFolder: (id) => CXfirst.codexThreadOwnFolderAsync(id) };

  // (a) THE ACT, ONCE: moved back on the proof, said by id; the NEXT start is handed that folder (the new meta's) and writes and says nothing
  const m1 = await judge(RTF, T(1), B), m2 = await judge(RTF, T(1), A), mR = await judge(NO_ACT, T(1), B);
  ok(m1.verdict === 'moved' && m1.cwd === A && m1.lines.length === 1 && m1.lines[0] === RTF.WORDS.moved(T(1)) && !m1.lines[0].includes(base12)
    && m2.verdict === 'same' && m2.cwd === A && m2.lines.length === 0 && mR.cwd === B,
    '⑫ (a) THE ACT: a conversation born in A that a respawn ran in B starts in A again, said once by id (never a path); a SECOND start (handed A) writes nothing and says nothing; RED: the act cut leaves it in B', JSON.stringify({ m1, m2, mR: mR.cwd }));
  // (b) SAME, and SAME BY ITS REAL PATH (a link): nothing written, nothing said
  const s1 = await judge(RTF, T(2), A), l1 = await judge(RTF, T(3), LINK), lR = await judge(NO_LINK, T(3), LINK);
  ok(s1.verdict === 'same' && s1.lines.length === 0 && l1.verdict === 'same' && l1.cwd === LINK && l1.lines.length === 0 && lR.verdict === 'moved' && lR.cwd === A,
    '⑫ (b) the same folder, and one that differs only by its real path (a link to it): the SAME — nothing written, nothing said; RED: without the real-path sameness the link would be «moved»', JSON.stringify({ s1, l1, lR: lR.verdict }));
  // (c) KEPT, SAID ONCE: gone (a home renamed) and not a directory — never moved; a second judgement says nothing more
  const g1 = await judge(RTF, T(4), B), g2 = await judge(RTF, T(4), B), f1 = await judge(RTF, T(5), B);
  const gR = await judge(NO_PROOF, T(4), B), fR = await judge(NO_PROOF, T(5), B);
  await judge(NO_ONCE, T(4), B); const gO = await judge(NO_ONCE, T(4), B);   // the copy's SECOND judgement of the same conversation
  ok(g1.verdict === 'kept-gone' && g1.cwd === B && g1.lines.length === 1 && g1.lines[0] === RTF.WORDS.gone(T(4)) && g2.verdict === 'kept-gone' && g2.lines.length === 0
    && f1.verdict === 'kept-not-dir' && f1.cwd === B && f1.lines[0] === RTF.WORDS['not-dir'](T(5))
    && gR.cwd === GONE && fR.cwd === FILE && gO.lines.length === 1,
    '⑫ (c) KEPT, SAID ONCE A HUB LIFE: its own folder gone (the home\'s old path after a rename) and its own «folder» a file — kept where it was, said by id; judged again, said no more; RED: without the proof it is moved into a folder that is not there; without the said-once memory its second judgement is said again', JSON.stringify({ g1, g2, f1, gR: gR.cwd, fR: fR.cwd, gO: gO.lines.length }));
  // (d) NOT FOUND, NOT READ (only a copied meta), and a sub-agent's rollout — its OWN meta, never the copied parent's
  const n1 = await judge(RTF, T(6), B), c1 = await judge(RTF, T(7), B), u1 = await judge(RTF, T(8), B);
  const cR = await judge(RTF, T(7), B, {}, firstStore), uR = await judge(RTF, T(8), B, {}, firstStore);
  ok(n1.verdict === 'kept-not-found' && n1.cwd === B && n1.lines[0] === RTF.WORDS['not-found'](T(6))
    && c1.verdict === 'kept-not-read' && c1.cwd === B && c1.lines[0] === RTF.WORDS['not-read'](T(7))
    && u1.verdict === 'moved' && u1.cwd === A && cR.cwd === A && uR.cwd === PX,
    '⑫ (d) no rollout ⇒ kept «not found»; a rollout holding only a COPIED meta (the parent\'s) ⇒ kept «not read», never the parent\'s folder; a sub-agent\'s rollout ⇒ its OWN meta\'s folder; RED: the reader taking the head\'s first meta moves the first into the parent\'s folder and the second into the parent\'s', JSON.stringify({ n1, c1, u1, cR: cR.cwd, uR: uR.cwd }));
  // (e) A PAIRED MACHINE: kept, said with its own words (the start holds no lineage record); a fork and a store with no hook: not asked
  const p1 = await judge(RTF, T(9), B, { hostId: 'h-lab' }), pR = await judge(NO_PAIRED, T(9), B, { hostId: 'h-lab' });
  const k1 = await judge(RTF, T(1), B, { fork: true }), k2 = await judge(RTF, T(1), B, {}, { lastTurnModel: async () => null });
  ok(p1.verdict === 'kept-paired' && p1.cwd === B && p1.lines[0] === RTF.WORDS.paired(T(9), 'h-lab') && pR.cwd === A
    && k1.verdict === 'not-asked' && k1.cwd === B && k2.verdict === 'not-asked',
    '⑫ (e) a PAIRED machine\'s conversation: kept, «its own folder not established on that machine» by id and machine id; a fork\'s start and a harness that states no thread folder: not asked; RED: without the paired guard this disk\'s rollout would move a paired conversation', JSON.stringify({ p1, pR: pR.cwd, k1: k1.verdict, k2: k2.verdict }));
  // (f) THROUGH THE REAL START ROAD (src/ws-create.js): a Codex chat resume handed B spawns its wrapper in A (CODEX_WEBUI_CWD)
  const { createAdapterRegistry } = require(path.join(REPO, 'src/adapters/index.js'));
  const Wp12 = (f) => '/w/' + f;
  const reg12 = createAdapterRegistry({ claudeCmd: '/opt/bin/claude', codexCmd: '/opt/bin/codex', chatWrapper: Wp12('chat-wrapper.js'), codexChatWrapper: Wp12('codex-chat-wrapper.js'),
    acpWrapper: Wp12('acp-wrapper.js'), acpCommands: { opencode: '/opt/bin/opencode', antigravity: '/opt/bin/agy' }, ptyWrapper: Wp12('pty-wrapper.js'), buffersDir: '/b' });
  const SOCK12 = fs.mkdtempSync(path.join(TMP, 'tf-sock-')), BUF12 = fs.mkdtempSync(path.join(TMP, 'tf-buf-'));
  const road = async (WCm, data) => {
    const sent = [], spawned = [], noop = () => undefined;
    const ctx = new Proxy({
      activeSessions: new Map(), WS_OPEN: 1, sessionCounterRef: { value: 0 }, adapterRegistry: reg12, hosts: null, accounts: null, os, fs, path,
      execFileSync: require('child_process').execFileSync, ensureDir: (d) => fs.mkdirSync(d, { recursive: true }),
      SOCKETS_DIR: SOCK12, BUFFERS_DIR: BUF12, PTY_WRAPPER: Wp12('pty-wrapper.js'), CHAT_WRAPPER: Wp12('chat-wrapper.js'),
      NODE_CMD: '/n/node', DTACH_CMD: '/stub/dtach', ENV_CMD: '/usr/bin/env', CLAUDE_CMD: '/opt/bin/claude', EDITOR_CMD: '/stub/editor/code', AGENT_BIN_DIR: '/stub/bin', PORT: 1, X_ENV: {},
      cliCmds: { forSpawn: async (b, c) => c }, USAGE_STATUSLINE_CMD: '/stub/vibespace-usage', userStatuslineCmd: () => '',
      serverSetting: noop, harnessSetting: noop, harnessDeclares: () => false, harnessSpawnSettings: () => ({}),
      integrationEnabled: () => true, readSessionMeta: () => null, readLayouts: () => ({}), getSyncStore: () => null,
      pty: { spawn: (cmd, args, opts) => { spawned.push({ cmd, args, env: opts.env }); return { pid: noProcessPid(4343), onData() { }, onExit() { }, write() { }, resize() { }, kill() { } }; } },
      setupSessionPty: (s, id, p) => { s.pty = p; },
    }, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' && /^[a-z]/.test(k) ? noop : undefined)) });
    const handler = WCm.createWsCreateHandler({ ctx, agentEnv: () => ({ PATH: '/usr/bin:/bin', HOME: os.homedir() }), crashLoopRef: { map: new Map() }, noConvoRef: { map: new Map() },
      execFileAsync: async () => ({ stdout: '', stderr: '' }), pickCodexThreadCandidate: () => null, getSessionKey: (s) => `${s.backend}:${s.backendSessionId}`, normalizeComparablePath: (p) => p });
    await handler({ readyState: 1, send: (t) => sent.push(JSON.parse(t)) }, { type: 'create', mode: 'chat', reqId: 'r12', ...data }, new Set());
    return { sent, spawned };
  };
  const WS_PATH = 'src/ws-create.js', WS_SRC = read(WS_PATH);
  const WSno = MK.load(WS_PATH, anchored(WS_SRC, "              if (tst && typeof tst.threadFolder === 'function') cwd = (await require('./server/resume-thread-folder.js').startFolder({ data, cwd, hstore: tst })).cwd || cwd;\n", '', 'the start road\'s step cut (the release)'), 'tf-ws-no-step');
  const rd = await road(require(path.join(REPO, WS_PATH)), { backend: 'codex', resume: true, resumeId: T(10), cwd: B });
  const rdR = await road(WSno, { backend: 'codex', resume: true, resumeId: T(10), cwd: B });
  const cwdOf = (x) => (x.spawned[0] && x.spawned[0].env && x.spawned[0].env.CODEX_WEBUI_CWD) || null;
  ok(cwdOf(rd) === A && cwdOf(rdR) === B,
    '⑫ (f) THROUGH THE REAL START ROAD: a Codex chat resume handed B spawns its wrapper in the thread\'s own folder A (CODEX_WEBUI_CWD); RED (the release\'s road, the step cut): in B', JSON.stringify({ rd: cwdOf(rd), rdR: cwdOf(rdR), errors: rd.sent.filter((m) => m.type === 'error').map((m) => m.code || m.message) }));

  // ── round 388 (主开发 r14880): the follow's must and its seven ──
  const CXA = require(path.join(REPO, CX_PATH)), CW_PATH = 'src/server/cwd-wait.js', CW_SRC = read(CW_PATH), CW = require(path.join(REPO, CW_PATH));
  // (g) THE MUST — NO SYNCHRONOUS CALL: a COMPRESSED rollout is told by its name alone and kept, with the synchronous calls on its path
  // made to throw (and counted); RED: the unit's first form (the plain copy asked synchronously) makes them
  const syncHits = async (fn) => {
    const names = ['openSync', 'readFileSync', 'statSync'], saved = names.map((n) => fs[n]); let hits = 0;
    names.forEach((n, i) => { fs[n] = function (p, ...a) { if (String(p).includes(T(11))) { hits++; throw Object.assign(new Error('the hub\'s thread read a compressed rollout synchronously'), { code: 'EPLANTED' }); } return saved[i].call(this, p, ...a); }; });
    try { return { r: await fn(), hits }; } finally { names.forEach((n, i) => { fs[n] = saved[i]; }); }
  };
  const CXsync = MK.load(CX_PATH, anchored(CX_SRC, "  if (isZstPath(found)) return { state: 'not-read', code: 'compressed' };\n  const fp = found;\n", "  let fp; try { fp = plainJsonlPath(found); } catch (e) { return { state: 'not-read', code: code(e, 'compressed') }; }\n", 'the unit\'s first form: the plain copy asked synchronously'), 'tf-sync-plain');
  const z1 = await syncHits(() => judge(RTF, T(11), B)), zR = await syncHits(() => judge(RTF, T(11), B, {}, { threadFolder: (id) => CXsync.codexThreadOwnFolderAsync(id) }));
  ok(z1.r.verdict === 'kept-not-read' && z1.r.cwd === B && z1.hits === 0 && zR.hits > 0,
    '⑫ (g) THE MUST (round 388): a COMPRESSED rollout is told by its name and kept («not read»), NO synchronous call on the hub\'s thread (the open, the read and the stat of its path made to throw: none made); RED: the first form asks the plain copy synchronously', JSON.stringify({ z1: z1.r, hits: z1.hits, redHits: zR.hits }));
  // (h) a META PAST THE HEAD's BOUND (its own meta after 300 KB of records): kept «not read», never a later or a copied folder
  const hd = await judge(RTF, T(12), B);
  ok(hd.verdict === 'kept-not-read' && hd.cwd === B && hd.lines[0] === RTF.WORDS['not-read'](T(12)), '⑫ (h) its own meta past the head\'s bound: kept «not read», said once', JSON.stringify(hd));
  // (i) THE READER's FAILED READ and THE BOUND: a stat that fails is «not read» with its code; a hook that answers past the bound is
  // «not read» (kept) — RED: the bound cut takes the late answer and moves it
  const failing = { stat: async () => { throw Object.assign(new Error('planted'), { code: 'EIO' }); }, open: async () => { throw Object.assign(new Error('planted'), { code: 'EIO' }); } };
  const rf = await CXA.codexThreadOwnFolderAsync(T(1), { fsp: failing });
  const fk = await judge(RTF, T(13), B, {}, { threadFolder: (id) => CXA.codexThreadOwnFolderAsync(T(1), { fsp: failing }) });
  const late = { threadFolder: () => new Promise((r) => setTimeout(() => r({ state: 'read', folder: A }), 300)) };
  const NO_BOUND = cut(RTF_SRC, "    own = await Promise.race([hstore.threadFolder(id), new Promise((res) => { timer = setTimeout(() => res({ state: 'not-read', code: 'bound' }), boundMs); if (timer.unref) timer.unref(); })]);\n", '    own = await hstore.threadFolder(id);\n', 'the bound cut', 'tf-no-bound');
  const bd = await RTF.startFolder({ data: { resume: true, resumeId: T(14) }, cwd: B, hstore: late, log: () => { }, boundMs: 50 });
  const bdR = await NO_BOUND.startFolder({ data: { resume: true, resumeId: T(14) }, cwd: B, hstore: late, log: () => { }, boundMs: 50 });
  ok(rf.state === 'not-read' && rf.code === 'EIO' && fk.verdict === 'kept-not-read' && bd.verdict === 'kept-not-read' && bd.cwd === B && bdR.verdict === 'moved',
    '⑫ (i) the reader\'s failed read: «not read» with its code, kept; a home that answers past the bound (a few seconds; 50 ms here): kept «not read», the start never held; RED: without the bound the late answer moves it', JSON.stringify({ rf, fk: fk.verdict, bd: bd.verdict, bdR: bdR.verdict }));
  // (j) THE PROBE's «not read», for the own folder (kept) and for the handed one (the own folder proved: moved); the REAL probe on a
  // directory that cannot be entered; a WEDGED line answers «not read» — for an ordinary start's probe too — its record and warning
  // naming the step's LABEL, never the folder's path
  const stubDir = (map) => async (p) => map[p] || { state: 'not-read' };
  const jo = await RTF.startFolder({ data: { resume: true, resumeId: T(15) }, cwd: B, hstore: { threadFolder: async () => ({ state: 'read', folder: A }) }, dirAt: stubDir({}), log: () => { } });
  const jh = await RTF.startFolder({ data: { resume: true, resumeId: T(16) }, cwd: B, hstore: { threadFolder: async () => ({ state: 'read', folder: A }) }, dirAt: stubDir({ [A]: { state: 'dir', real: A } }), log: () => { } });
  const SHUT = path.join(base12, 'shut'); fs.mkdirSync(SHUT); fs.chmodSync(SHUT, 0o000);
  const asRoot = typeof process.getuid === 'function' && process.getuid() === 0;
  const shut = await CW.dirAt(SHUT, { label: 'a suite\'s shut folder' }); fs.chmodSync(SHUT, 0o755);
  const FAKE = fs.mkdtempSync(path.join(TMP, 'tf-fake-')); fs.writeFileSync(path.join(FAKE, 'sh'), '#!/bin/bash\nsleep 0.6\nexit 0\n', { mode: 0o755 });
  const warned = [], LABEL = '[codex-folder] a suite — its thread\'s own folder', OLD_PATH = process.env.PATH;
  process.env.PATH = `${FAKE}:${OLD_PATH}`;
  let wedge, during, rec;
  try { wedge = await CW.dirAt(A, { label: LABEL, bound: 150, warn: (m) => warned.push(m) }); rec = CW.probeWedged(); during = await CW.missingAt(GONE); }
  finally { process.env.PATH = OLD_PATH; }
  for (let i = 0; i < 500 && CW.probeWedged(); i++) await sleep(20);   // the planted child ends: the line is free again — waited for by the line's own word, 10 s at most (a fixed 800 ms can end first on a slow runner)
  const after = await CW.dirAt(A, { label: LABEL });
  ok(jo.verdict === 'kept-not-read' && jo.cwd === B && jh.verdict === 'moved' && jh.cwd === A
    && (asRoot || shut.state === 'not-read') && wedge.state === 'not-read' && during === false && rec && rec.step === LABEL && !String(rec.step).includes(base12)
    && warned.length === 1 && warned[0].includes(LABEL) && !warned[0].includes(A) && CW.probeWedged() === null && after.state === 'dir',
    '⑫ (j) the probe\'s «not read»: for the own folder kept, for the handed one (the own folder proved) moved; a directory that cannot be entered reads «not read» (the real probe' + (asRoot ? ', not judged as root' : '') + '); a WEDGED line answers «not read» to an ordinary start\'s probe too, its record and its warning naming the step\'s label, never the folder\'s path; the line free again when the child ends', JSON.stringify({ jo: jo.verdict, jh: jh.verdict, shut, wedge, during, rec, warned, after }));
  // (k) A PATH THAT BEGINS WITH A DASH: an own «folder» that is no absolute path is kept «not read»; the probe takes a dash-led path as
  // an operand, never an option
  const dk = await RTF.startFolder({ data: { resume: true, resumeId: T(17) }, cwd: B, hstore: { threadFolder: async () => ({ state: 'read', folder: '-rf' }) }, log: () => { } });
  const dd = await CW.dirAt('-n', { label: 'a suite' }), dm = await CW.missingAt('-n');
  ok(dk.verdict === 'kept-not-read' && dk.cwd === B && dd.state === 'gone' && dm === true, '⑫ (k) a path that begins with a dash: no absolute own folder ⇒ kept; the probe reads «-n» as a path (gone), never as an option', JSON.stringify({ dk: dk.verdict, dd, dm }));
  // (l) THE SHARED CHILD ANSWERS AS THE BASE's PROBE DID: missingAt over a folder, a missing path, a file and a dash-led path, the
  // base's own probeOnce (its text set back in a copy) beside this tree's
  const NEW_PROBE = CW_SRC.slice(CW_SRC.indexOf('function probeOnce('), CW_SRC.indexOf('/** 主开发 r14865 (lane hub-loop-stalls, unit three) — A FOLDER'));
  const BASE_PROBE = "function probeOnce(cwd, { bound = PROBE_BOUND_MS, timeout = PROBE_MS, warn = (m) => console.warn(m) } = {}) {\n  if (wedged) return Promise.resolve(false);\n  if (slowAt && Date.now() - slowAt < PROBE_COOL_MS) return Promise.resolve(false);\n  return new Promise((resolve) => {\n    let done = false, t = null;\n    const end = (v) => { if (done) return; done = true; clearTimeout(t); resolve(v); };\n    let child = null;\n    try {\n      child = execFile('test', ['-d', String(cwd)], { timeout, env: require('../agent-env.js').serviceEnv(process.env) }, (err) => {\n        if (wedged && wedged.child === child) wedged = null;\n        if (err && err.killed && !done) { slowAt = Date.now(); }\n        end(!!err && err.code === 1);\n      });\n    } catch { end(false); return; }\n    t = setTimeout(() => { if (done) return; wedged = { child, cwd: String(cwd), at: Date.now() }; end(false); }, bound);\n    if (t && t.unref) t.unref();\n  });\n}\n";
  const CWbase = MK.load(CW_PATH, anchored(CW_SRC, NEW_PROBE, BASE_PROBE, 'the base\'s own probeOnce set back'), 'tf-base-probe');
  const probeSet = [A, GONE, FILE, '-n'];
  const now = [], was = [];
  for (const p of probeSet) { now.push(await CW.missingAt(p)); was.push(await CWbase.missingAt(p)); }
  ok(JSON.stringify(now) === JSON.stringify(was) && JSON.stringify(now) === JSON.stringify([false, true, true, true]),
    '⑫ (l) missingAt through the shared child answers as the base\'s probeOnce did: a folder not missing; a missing path, a file and a dash-led path missing', JSON.stringify({ now, was }));
  // (m) ANOTHER MACHINE's COPY of the rollout (the remote-rollouts cache) is kept, never judged as this machine's; the adapter's line
  const om = await judge(RTF, T(18), B, {}, { threadFolder: async () => ({ state: 'other-machine' }) });
  ok(om.verdict === 'kept-other-machine' && om.cwd === B && om.lines[0] === RTF.WORDS['other-machine'](T(18))
    && gateOf(CX_SRC.includes("  if (String(found).startsWith(CODEX_REMOTE_ROOT + path.sep)) return { state: 'other-machine' };")),
    '⑫ (m) a rollout found in the remote-rollouts cache is another machine\'s copy: kept, said once; the adapter answers it so by its path', JSON.stringify(om));
  // (n) THE WORDS are true in every case (round 388 (4)), and THE SAID-ONCE MEMORY IS CAPPED (the oldest forgotten first)
  const nf = { threadFolder: async () => ({ state: 'not-found' }) };
  for (let i = 0; i < RTF.SAID_MAX + 10; i++) await RTF.startFolder({ data: { resume: true, resumeId: `cap-${i}` }, cwd: B, hstore: nf, log: () => { } });
  ok(RTF.WORDS.moved('X') === '[codex-folder] X — started in its thread\'s own folder (the folder it was handed was another)' && RTF._said.size <= RTF.SAID_MAX,
    '⑫ (n) the moved line says what is true in every case («the folder it was handed was another»); the said-once memory stays within its cap', JSON.stringify({ size: RTF._said.size, max: RTF.SAID_MAX }));
}

try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
