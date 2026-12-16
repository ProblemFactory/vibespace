#!/usr/bin/env node
// test-codex-resume-wait — r12881 (lane lg-providers, 主开发 r12883): A CODEX CONVERSATION WHOSE HISTORY TAKES LONGER THAN TWO MINUTES
// TO LOAD CAN BE RESUMED. The incident: «Error: thread/resume timed out after 120000ms», five tries, each ending ~124 s after its start,
// an 825 MB history — the wrapper (data/bin/codex-chat-wrapper.js) gave thread/resume a FIXED two minutes, told the page nothing while it
// waited, and joined the app-server's reply into a line by a concat at EVERY chunk (quadratic) with no word for a line too large to decode.
// FAST: the REAL wrapper against a stand-in app-server (node -e), each leg with its red or control:
//   ① THE LINE READER — one resume reply of 32 MB, the cured reader vs a copy holding the release's per-chunk join (the time to landing)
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
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.log(`  ✗ ${n}${e !== undefined ? ` — ${typeof e === 'string' ? e : JSON.stringify(e)}`.slice(0, 700) : ''}`); } };
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MK = mutantCopies('codex-resume-wait', REPO);
const WRAPPER = path.join(REPO, 'data/bin/codex-chat-wrapper.js');
const WSRC = read('data/bin/codex-chat-wrapper.js');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-codex-resume-'));

// THE STAND-IN APP-SERVER — its answers set by env: CX_RESUME (big | hold | never | exit | toolarge | refuse), CX_START (hold), CX_HOLD_MS,
// CX_BIG_BYTES, CX_UA (the initialize reply's userAgent; '' = none), CX_RPC (a file each request is logged to), CX_TERM (a file written
// when it is stopped by SIGTERM)
const STUB = `
const fs = require('fs');
const E = process.env, rpc = E.CX_RPC || '';
process.on('SIGTERM', () => { if (E.CX_TERM) try { fs.writeFileSync(E.CX_TERM, 'term'); } catch { } process.exit(0); });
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
      if (mode === 'refuse') { send({ id: m.id, error: { code: -32600, message: 'no rollout found for thread id ' + m.params.threadId } }); continue; }
      if (mode === 'exit') { setTimeout(() => process.exit(3), hold); continue; }
      if (mode === 'big' || mode === 'toolarge') {
        const pad = 'x'.repeat(Number(E.CX_BIG_BYTES) || 1024);
        process.stdout.write(JSON.stringify({ id: m.id, result: { thread: { id: m.params.threadId, turns: [{ pad }] } } }) + '\\n');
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

// ① THE LINE READER — the cured reader vs a copy holding the release's per-chunk join, ONE 32 MB reply line, alone (its time is judged)
console.log('① THE LINE READER — one resume reply of 32 MB: joined once at the line\'s end vs the release\'s concat at every chunk');
const OLD_JOIN = "    takeChildBytes(chunk);\n  });";
const oldJoinCopy = MK.write('data/bin/codex-chat-wrapper.js', anchored(WSRC, OLD_JOIN,
  "    globalThis.__lb = (globalThis.__lb && globalThis.__lb.length) ? Buffer.concat([globalThis.__lb, chunk]) : chunk;\n    let idx;\n    while ((idx = globalThis.__lb.indexOf(10)) !== -1) {\n      const line = globalThis.__lb.subarray(0, idx).toString('utf8').trim();\n      globalThis.__lb = globalThis.__lb.subarray(idx + 1);\n      if (!line) continue;\n      handleStdoutLine(line);\n    }\n  });",
  'the release\'s join'), 'old-join');
const landedMs = async (wrapper) => {
  const r = runWrapper({ wrapper, env: { CX_RESUME: 'big', CX_BIG_BYTES: String(32 * 1048576) } });
  await r.waitFor(() => r.loads().some((l) => l.state === 'loaded'), 60000);
  const l = r.loads().find((x) => x.state === 'loaded'); r.stop(); await r.exit;
  return l ? l.ms : null;
};
{
  const cured = await landedMs(WRAPPER), release = await landedMs(oldJoinCopy);
  ok(Number.isFinite(cured), `the cured reader lands a 32 MB resume reply (in ${cured} ms; one join at the line's end)`, { cured });
  ok(Number.isFinite(release) && Number.isFinite(cured) && release > cured * 2.5, `RED (the release's per-chunk concat, in a copy): the same reply takes ${release} ms — over two and a half times the cured reader's ${cured} ms (its copies grow with the square of the reply's size)`, { release, cured });
}

console.log('②–⑥ THE RESUME — no deadline of ours, the person told, cancel, the app-server\'s exit, a line too large, excludeTurns on the measure');
const historyFile = path.join(TMP, 'rollout-2026-12-12T10-00-00-th-old.jsonl');
fs.writeFileSync(historyFile, 'y'.repeat(123457));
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
  // ④ the app-server exits while it loads
  (async () => {
    const r = runWrapper({ env: { CX_RESUME: 'exit', CX_HOLD_MS: '200' } });
    const exit = await Promise.race([r.exit, sleep(8000).then(() => null)]);
    const out = { loads: r.loads(), failed: r.failed(), exit }; r.stop(); return out;
  })(),
  // ⑤ a reply line over the decode bound (lowered for the leg to 64 KB) — and the local app-server ended before the wrapper exits
  (async () => {
    const term = path.join(TMP, 'term-5');
    const r = runWrapper({ env: { CX_RESUME: 'toolarge', CX_BIG_BYTES: String(200 * 1024), VIBESPACE_CODEX_LINE_MAX_BYTES: String(64 * 1024), CX_TERM: term } });
    const exit = await Promise.race([r.exit, sleep(12000).then(() => null)]);
    const out = { loads: r.loads(), failed: r.failed(), exit, termed: fs.existsSync(term) }; r.stop(); return out;
  })(),
  // ⑤ a refused resume (a boot that failed): its words as today, and the local app-server ended before the wrapper exits
  (async () => {
    const term = path.join(TMP, 'term-5b');
    const r = runWrapper({ env: { CX_RESUME: 'refuse', CX_TERM: term } });
    const exit = await Promise.race([r.exit, sleep(12000).then(() => null)]);
    const out = { loads: r.loads(), failed: r.failed(), exit, termed: fs.existsSync(term) }; r.stop(); return out;
  })(),
  // ⑥ excludeTurns: the measured version (the userAgent's form, measured: «<client>/0.177.3 (…)»), a listed-not-measured one, an older one, none
  ...['claude-code-webui/0.177.3 (Ubuntu 26.4.0; x86_64) unknown (claude-code-webui; 2.0.0)', 'claude-code-webui/0.172.0 (Linux)', 'claude-code-webui/0.150.1 (Linux)', ''].map((ua) => (async () => {
    const r = runWrapper({ env: { CX_RESUME: 'hold', CX_HOLD_MS: '0', CX_UA: ua } });
    await r.waitFor(() => r.rpc().some((x) => x.method === 'thread/resume') && r.loads().some((l) => l.state === 'loading'), 8000);
    const resume = r.rpc().find((x) => x.method === 'thread/resume'), loading = r.loads().find((l) => l.state === 'loading'); r.stop(); await r.exit;
    return { asked: !!(resume && resume.params && resume.params.excludeTurns === true), threadId: resume && resume.params && resume.params.threadId, said: loading ? loading.excludeTurns : null };
  })()),
]);
const [late, startCtl, heldStop, exited, tooLarge, refused, exclOn, exclListed, exclOld, exclNone] = legs;
{
  const loading = late.loads.find((l) => l.state === 'loading'), landed = late.loads.find((l) => l.state === 'loaded');
  ok(!!landed && landed.ms >= 1100 && late.failed.length === 0, `② NO DEADLINE OF OURS: a resume answered after 1.2 s lands although the start's deadline is 0.3 s here (landed after ${landed && landed.ms} ms, no error line)`, late);
  ok(!!loading && loading.bytes === 123457 && Number.isFinite(loading.startedAt) && loading.fork === false, '② THE PERSON IS TOLD: the loading record carries the history file\'s bytes (the file the hub names) and its start — the page counts the seconds', loading);
  ok(startCtl.failed.some((e) => /^thread\/start timed out after 300ms$/.test(e)) && startCtl.loads.length === 0, '② CONTROL: a fresh start answered as late fails at ITS deadline (thread/start keeps its two minutes; no loading record — it loads nothing)', startCtl);
  ok(heldStop.loads.some((l) => l.state === 'loaded') && !heldStop.loads.some((l) => l.state === 'ended') && heldStop.failed.length === 0,
    '③ AN INTERRUPT FRAME WHILE IT LOADS (any sender\'s) does not end the load: held at the ready gate as before, the resume lands — never «You cancelled» for a frame nobody pressed', heldStop);
  const ex = exited.loads.find((l) => l.state === 'ended');
  ok(!!ex && ex.why === 'exit' && ex.code === 3 && exited.failed.length === 0 && exited.exit && exited.exit.code === 3,
    '④ THE APP-SERVER\'s EXIT while it loads: said once (why exit, its code 3), never a timed-out line; the wrapper ends with its code', exited);
  const tl = tooLarge.loads.find((l) => l.state === 'ended');
  ok(!!tl && tl.why === 'too-large' && tl.lineBytes > 200 * 1024 && tooLarge.failed.length === 0 && tooLarge.exit && tooLarge.exit.code === 1 && tooLarge.termed === true,
    '⑤ A LINE TOO LARGE TO DECODE: named with its size, that try ends (exit 1), no raw line — and the local app-server was ended before the wrapper exits (never a silent hang, never a program left loading)', tooLarge);
  ok(refused.failed.some((e) => /no rollout found for thread id th-old/.test(e)) && refused.exit && refused.exit.code === 1 && refused.termed === true,
    '⑤ A REFUSED RESUME (a boot that failed): its words as today, exit 1, and the local app-server ended before the wrapper exits', refused);
  ok(exclOn.asked === true && exclOn.said === true && exclOn.threadId === 'th-old', '⑥ excludeTurns (r12916 R1): asked of a CLI at the measured 0.177.3, and the loading record says it was', exclOn);
  ok(exclListed.asked === false && exclOld.asked === false && exclNone.asked === false && exclListed.said === false && exclNone.said === false,
    '⑥ …never of 0.172.0 (listed in a table, not measured), of an older one, or of one whose initialize reply states no version', { exclListed, exclOld, exclNone });
  ok(tl.excludeTurns === false, '⑤ …the too-large record says excludeTurns was not asked there (the stand-in states no version): the notice names the act that helps (r12916 R3)', tl);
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
  const made = ops.filter((o) => o.op === 'create').map((o) => o.message);
  ok(made.length === 2 && made.every((m) => m.role === 'system' && m.noticeKind === 'resume-ended') && made[0].content[0].why === 'too-large' && made[0].content[0].ms === 190000 && made[0].content[0].bytes === 865075200 && made[0].content[0].asked === false && made[1].content[0].why === 'too-large-line' && made[1].content[0].lineBytes === 600 * 1048576,
    'loading and loaded make nothing; an ended resume and an answer too large to read are one notice each, with why, how long, how large and whether excludeTurns was asked', made.map((m) => m.content));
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
  const ss = read('src/server/session-stdout.js');
  ok((ss.match(/session\._resumeLoad = null;   \/\/ r12897 B3/g) || []).length === 2 && (ws.match(/session\._resumeLoad = null;   \/\/ r12897 B3/g) || []).length === 2,
    'the session\'s own end on the hub (its exit, its kill) clears the loading fact before it says «exited» (r12897 B3)');
  ok(gateOf(cr.includes("if (msg.noticeKind === 'resume-ended' && msg.content?.[0]?.type === 'resume_ended') {")) && verdictOf(cr.includes('export function resumeEndedWords(c = {}) {')),
    'the conversation draws an ended resume\'s notice in the page\'s words');
  const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  const keys = [...cr.slice(cr.indexOf('export function resumeLoadingWords'), cr.indexOf('export function ctxFullCardsToResolve')).matchAll(/t\('([^']+)'/g)].map((m) => m[1]);
  const missing = keys.filter((k) => !ZH.includes(JSON.stringify(k) + ':') || !JA.includes(JSON.stringify(k) + ':'));
  ok(keys.length === 7 && missing.length === 0 && keys.every((k) => !/timed out|120000|thread\//.test(k)), `the seven sentences each have their zh and ja, and none is the bare English of a timed-out call (${keys.length})`, missing);
  ok(gateOf(cr.includes("if (c.why === 'too-large' && c.asked === false && app && typeof app._showAgentsFor === 'function') {")) && verdictOf(cr.includes('app._showAgentsFor(hostId)')),
    'r12916 R3: where excludeTurns was not asked, the too-large notice carries its door — Manage agents at that machine');
  ok(!/request\(method, params, 120000\)/.test(WSRC) && verdictOf(WSRC.includes('const asked = request(method, params, resumeId ? null : THREAD_START_TIMEOUT_MS);')),
    'the wrapper\'s text: no fixed two minutes on a resume or a fork; the start keeps its deadline');
}

try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
