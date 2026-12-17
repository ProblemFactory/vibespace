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
import './scratch.mjs';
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
      if (mode === 'refuse') { setTimeout(() => send({ id: m.id, error: { code: -32600, message: 'no rollout found for thread id ' + m.params.threadId } }), hold); continue; }
      if (mode === 'exit') { setTimeout(() => process.exit(3), hold); continue; }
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
const NO_END_ROAD = MK.write('data/bin/codex-chat-wrapper.js', anchored(WSRC, '  endChildThen(() => process.exit(1));\n', '  process.exit(1);\n', 'the boot catch without its end road'), 'no-end-road');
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
]);
const [late, startCtl, heldStop, sizeHeld, exited, tooLarge, refused, afterReady, exclOn, exclListed, exclOld, exclNone, v0999, v0200, v100, vTwo, vGarbage, vTagged, vTaggedThenLater, forked, termRung, noEndRoad] = legs;
{
  const loading = late.loads.find((l) => l.state === 'loading'), landed = late.loads.find((l) => l.state === 'loaded');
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
  ok(keys.length === 12 && missing.length === 0 && keys.every((k) => !/timed out|120000|thread\//.test(k)), `the twelve sentences each have their zh and ja, and none is the bare English of a timed-out call (${keys.length})`, missing);
  ok(gateOf(cr.includes("if (c.why === 'too-large' && c.asked === false && c.fork !== true && app && typeof app._showAgentsFor === 'function') {")) && verdictOf(cr.includes('app._showAgentsFor(hostId)')),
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
  ok(!/request\(method, params, 120000\)/.test(WSRC) && verdictOf(WSRC.includes('const asked = request(method, params, resumeId ? null : THREAD_START_TIMEOUT_MS);')),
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
    && cut.written && cut.v === null && cut.note === 0 && cut.release === 1,
    '⑨ (b) A FRAME THE LOAD HELD, THROUGH THE REAL RUNG: written while the resume loads (its hold handed to the settle queue), the load lands 300 s later and the answer «a turn» 10 s after — its entry counts the bound from the landing, so the turn is COUNTED (charged, nothing given back); RED (a copy without the landing note — the cure as first built, kept only while the load stands): the answer comes after the fact went, the entry is stranded and the hold GIVEN BACK — the turn uncounted', { kept, cut });
  ok(ended.written && ended.v === null && ended.note === 0 && ended.release === 1 && unheld.written && unheld.v === null && unheld.release === 1 && unheld.note === 0,
    '⑨ (b) A LOAD THAT ENDED (no landing: no turn will run) leaves the entry to the bound — its hold given back; a frame written with NO load standing is not kept by a later load', { ended, unheld });
  const idle = await roadOf(CD, { streaming: false }), idleCut = await roadOf(CDcut, { streaming: false });
  ok(idle.written && !idle.steered && idle.atWrite === 1 && idle.v === 'already-charged' && idle.note === 1 && idle.release === 0 && idleCut.v === null && idleCut.note === 1,
    '⑨ (b) THE IDLE RUNG (no turn running — the road a frame written during a load takes): charged AT ITS WRITE, no hold; its entry is kept to the landing, so the answer settles ITS OWN entry («already charged»); RED (no landing note): the entry stranded, the answer meets an empty queue (a fresher frame\'s entry would take it)', { idle, idleCut });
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
  const eventsOf = async (CEm) => {
    const R = await writtenBefore(CD, { dataDir: fs.mkdtempSync(path.join(TMP, 'ev-')), active: new Map(), wid: 'w-ev', cid: 'th-ev', loading: true });
    const line = readerOf(CEm, R.L, R.S, 'w-ev');
    await line({ type: 'event_msg', payload: { type: '_resume_loading', state: 'loaded', ms: 300000 } });
    const landed = R.S._resumeLoad === null;
    await line({ type: 'event_msg', payload: { type: 'peer_message_result', ok: true, mode: 'turn' } });
    return { steered: R.steered, landed, ...R.money };
  };
  const evReal = await eventsOf(require(path.join(REPO, CE_PATH))), evCut = await eventsOf(CEcut);
  ok(evReal.steered && evReal.landed && evReal.note === 1 && evReal.release === 0 && evCut.landed && evCut.note === 0 && evCut.release === 1,
    '⑨ r13025 (3): THROUGH THE EVENTS READER ITSELF — the wrapper\'s «loaded» record restarts the clock of the entry its load held (written 300 s before), and its answer «a turn», read by the same reader, CHARGES it; RED (the reader\'s landing call cut, in a copy): stranded, the hold given back', { evReal, evCut });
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
  ok(fkReal.forkLanded && fkReal.parentStill && fkReal.v === 'charged' && fkReal.note === 1 && fkReal.release === 0 && fkKeyed.forkLanded && fkKeyed.v === null && fkKeyed.release === 1,
    '⑨ r13025 (1): A FORK LANDS WHILE ITS PARENT STILL LOADS — the landing finds entries by THE SESSION, so the parent\'s held frame keeps its mark until the PARENT lands, then is charged; RED (keyed by the id the landing session carries — a pending fork carries its parent\'s): the fork\'s landing takes the parent\'s mark and the hold is given back', { fkReal, fkKeyed });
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
    && noGone.atOnce === 0 && noGone.release === 1 && noGone.v === null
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
    const second = G.authorize({ reason: 'job-notification', session: S, now: t0 + 200000 });   // another producer, 200 s in, the load standing
    if (second.ok) G.note({ reason: 'job-notification', session: S, hold: second.hold });
    S._resumeLoad = null; L.noteLoadLanded(S, { now: t0 + 300000 });   // the landing at 300 s
    const v = L.settleRpcDelivery('th-hold', { ok: true, mode: 'turn', now: t0 + 310000 });   // its answer: a turn
    const snap = G.snapshot();
    return { sent: !!(sent && sent.ok && sent.steered), second: second.ok === true, v, charged: (snap.budget.identities['slot-A'] || []).length, expired: snap.holdsExpired };
  };
  const law = await holdLawOf(CD), lawCut = await holdLawOf(CDnoKeeper);
  ok(law.sent && law.second === false && law.v === 'charged' && law.charged === 2 && law.expired === 0 && lawCut.sent && lawCut.second === true && lawCut.charged === 3 && lawCut.expired === 1,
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

try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
