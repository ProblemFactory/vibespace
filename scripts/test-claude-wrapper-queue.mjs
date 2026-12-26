#!/usr/bin/env node
// CLAUDE'S MID-TURN QUEUE IS THE WRAPPER'S (lane claude-wrapper-queue, 2.369.354 — the owner, 2026-10-25: «可以 按照你推荐来»).
// The 2026-09-07 law «Stop means stop» did not hold on Claude: MEASURED on 2.1.308 the CLI RUNS a frame it had queued
// itself right after `control_request {subtype:'interrupt'}` (+27 ms). Since .354 data/bin/chat-wrapper.js HOLDS a frame
// that arrives while a turn runs, publishes it (queue_changed), forwards ONE per turn end, and on Stop drops it with ONE
// queue_dropped (the words go back into the composer) BEFORE the interrupt reaches the CLI. HEAVY (a real binary, a
// server, a browser):
//   §A THE REAL CLI behind the REAL wrapper, talking only to a LOCAL MOCK of POST /v1/messages — a scratch HOME, a
//      loopback ANTHROPIC_BASE_URL, a fake key, nonessential traffic off: no vendor request, nothing billed. Evidence-SKIP
//      without the binary ($VS_CLAUDE_BIN, `claude` on PATH, $HOME/.local/bin/claude):
//      ① Stop: the mid-turn frame never reaches the CLI (no request at the mock, nothing of it in the transcript), the
//        wrapper says queue_dropped with its words, and nothing runs after the interrupt
//      ② CONTROL: a copy of the wrapper with EVERY hold of ours switched off — the .354 gate and the Stop hold's branch (B-fcd6,
//        «a Stop holds until the person speaks again»: it stops a turn the CLI begins by itself after a Stop) — the SAME frame RUNS
//        right after the interrupt (the vendor behaviour the hold exists for; red here means the CLI changed: measure again)
//      ②b (B-fcd6 / B-5d6c) the SAME scene with only the .354 gate cut: the CLI begins its own turn for the frame it queued, the Stop
//        hold interrupts it on its init and stamps its result once — «gone» ONLY by a fact of that turn (its answer, or tokens in its
//        own usage), else no late fact, which the page says as NEITHER known (RED: a copy that reads the CLI's terminal word as gone,
//        the judgment that left 2.369.426). It left the train 2.369.426 and returns with its cure (row B-5d6c)
//      ③ the drain: held until the turn's end (its `result`; the CLI's `idle` follows), then ONE frame, run as a turn of its own (a plain
//        user record in the transcript, never the CLI's queue-operation enqueue at send time). Judged by orders each written by one side;
//        ③′, outside the fence: that judge over planted rows, among them the picture of the hosted red of 2.369.461 (8 ms «before»)
//      ④ a frame written in the SAME tick as the one that starts the turn (before the CLI has said a word) is held
//      ⑤ the VibeSpace keys on a frame (webui_msg_id) never reach the transcript — the CLI strips unknown keys
//      ⑥ a BACKGROUND AGENT: the turn that launched it ends in `result`, the session stays 'running' (no idle) until the
//        agent ends — a message typed meanwhile is NOT held behind it (the CLI takes it at once); CONTROL: a gate that
//        waited for idle holds it until the agent is done
//   §B THE CHAT WINDOW in a REAL browser: a worktree server (the working tree overlaid), a claude chat session whose CLI
//      is the stand-in (scripts/fixtures/claude-stand-in-cli.cjs — the measured turn shape), headless chrome: a message
//      HELD mid-turn (Alt+Enter since 2.369.361 — plain Enter hands it to the turn, scripts/test-claude-steer-chrome.mjs) ⇒
//      the queue strip's row with ✎, ✕ and ⚡ and the bubble's queued chip; Stop ⇒ the strip empties, the
//      words are back in the composer, ONE toast says so, the chip says removed — and the CLI never got them
// real-cli-env: the CLI's env is built from nothing — {HOME (a scratch dir), PATH, LANG, TERM, a LOOPBACK ANTHROPIC_BASE_URL, a fake key built by concatenation, the nonessential-traffic switches}; no ambient key can reach it
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { freePorts, scratch, scratchDir, scratchHome, ONBOARDED_SOURCE, vncEnv, stopWrapper, endRootedProcesses, CHROME_STORE, CHROME_QUIET, handedCliCandidates, handedCliNamed, fencedVerdict, fencedProgram, withoutVendorKeys, CSP_REPORTS_ENV } from './scratch.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r9490): THE ONE SCRUB of every hub and Chrome this suite starts
import { owedVerdict } from './lib/hosted-program.mjs';   // r15128: a program the hosted run owes this leg is never a skip there
import { anchored } from './scratch.mjs';   // B-fcd6 (主开发 r6290): the control's cuts fail by name when their line moves
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const WebSocket = require('ws');
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const STAND_IN = path.join(REPO, 'scripts/fixtures/claude-stand-in-cli.cjs');
let pass = 0, fail = 0, skipped = 0;
const ok = (c, name, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name + (detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 1200) : '')); } return !!c; };
const skip = (name, why) => { skipped++; console.log(`  ○ SKIP ${name} — ${why}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 10000, step = 40) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch { } await sleep(step); } try { return !!(await fn()); } catch { return false; } };
const S = JSON.stringify;

// ── §A THE REAL CLI, A LOCAL MOCK ──
console.log('§A the real claude CLI behind the real wrapper, a local mock of the messages API (no vendor traffic)');
// B-ddb9 (lane bl-scratch, 2026-11-17): VS_NO_REAL_CLI=1 (every acceptance run, every lane env, the test machine) means the
// REAL CLI is not run here — SKIP by name, whatever the PATH holds (a claude on it ran this leg under the flag before)
// B-ec25 (r117, the coordinator's ruling r140, 2026-11-20): on the Actions runner the hosted heavy job sanctions THIS leg by name
// (VS_REAL_CLI_SANCTIONED, a `;` list; test-ci-gate §2r): §A runs the installed claude only against the loopback mock below with a
// made-up key (real-cli-env: an env built from nothing) — no vendor traffic. A lane env or a test machine that carries the word skips.
const REAL_CLI_SANCTION = 'test-claude-wrapper-queue §A';
const REAL_CLI_SANCTIONED = String(process.env.VS_REAL_CLI_SANCTIONED || '').split(';').map((x) => x.trim()).includes(REAL_CLI_SANCTION) && process.env.GITHUB_ACTIONS === 'true';
const NO_REAL_CLI = process.env.VS_NO_REAL_CLI === '1' && !REAL_CLI_SANCTIONED;
if (process.env.VS_NO_REAL_CLI === '1' && REAL_CLI_SANCTIONED) console.log(`  (VS_NO_REAL_CLI=1 with the hosted heavy job's sanction «${REAL_CLI_SANCTION}»: §A runs the installed claude against its loopback mock — every other leg stays under the flag)`);
// B-ba47 pick B (主开发 r1083 cure 2): the HANDED env's candidates — this suite is a row of scratch.mjs REAL_CLI_ALLOW (a suite
// handed a non-temp home runs re-homed, so its own PATH / HOME no longer name the person's CLI; test-architecture §113)
const claudeCands = NO_REAL_CLI ? [] : handedCliCandidates('claude');
const claudeNamed = NO_REAL_CLI ? null : handedCliNamed('claude');   // the run NAMES its claude only by the handed VS_CLAUDE_BIN (r1139)
// the binary: the NAMED path itself when the run names one, else the first usable candidate (scripts/scratch.mjs fencedProgram)
const usableClaude = (c) => { try { const real = fs.realpathSync(c); if (fs.statSync(real).isFile() && fs.statSync(real).size > 10 * 1048576) return real; } catch { } return null; };
const claudeBin = fencedProgram({ off: NO_REAL_CLI, named: claudeNamed, candidates: claudeCands, usable: usableClaude });
// the checks the real CLI would have run, counted off this file's own block — a skip says its leg count, never a pass
// B-fcd6 (主开发 r6290): the Stop hold's branch at a turn's init (holdTurn), cut in ②'s control copy — spelled OUT HERE, where legsOf's
// brace count never reads it (its «}» would end §A's block early and the skip would say too few checks)
const STOP_HOLD = '      } else if (stopHold && !opened && !cliOwesTurn) {\n', STOP_HOLD_OFF = '      } else if (false) {\n';
// B-5d6c: the late judgment's one gate (stopLateOf: an answer, or tokens in the result's own usage) and ②b's red copy of it, which also
// takes the CLI's terminal word «aborted_streaming» as gone (the tenth commit of 2.369.426's fourth candidate, 49f2b8352, which left)
const LATE_FACTS = '  if (!run.answered && !(tokens > 0)) return null;\n';
const LATE_WORD = "  if (!run.answered && !(tokens > 0) && !(result && result.terminal_reason === 'aborted_streaming')) return null;\n";   // stale-pins: kept — the red copy's planted text (the word read as gone), not a pin
const legsOf = (marker) => { const t = fs.readFileSync(new URL(import.meta.url), 'utf8'), i = t.indexOf(marker), j = t.indexOf('else {', i) + 6; let d = 1, k = j; while (d && k < t.length) { const c = t[k++]; if (c === '{') d++; else if (c === '}') d--; } return (t.slice(j, k).match(/(?<![\w.])ok\(/g) || []).length; };
const skips = [];
const fenced = owedVerdict(fencedVerdict({ off: NO_REAL_CLI, named: claudeNamed, found: claudeBin }), { env: process.env, owed: REAL_CLI_SANCTIONED ? `its sanction by name («${REAL_CLI_SANCTION}»)` : '' });   // ONE verdict for both fenced suites (scripts/scratch.mjs); r15128: sanctioned on the hosted runner and no program there ⇒ red
/** The mock: a prompt whose LAST user message holds `LONG-` streams for `longMs`; `BG-START` answers with ONE background
 *  Agent tool call, whose own requests (`SUBAGENT-WORK`) stream for `longMs`; anything else answers at once — unless its mark is
 *  in `holdMarks` (主开发 r13750): then the mock writes NOTHING until the client lets go of the request (its socket closes) or
 *  `holdMs` passes; the request's row says which (`held`: 'closed' | 'bound'), and only a bound answers. */
async function startMock(longMs, { holdMarks = [], holdMs = 10000 } = {}) {
  const reqs = []; let step = 0;   // the mock's own order: `at` = a request came, `whole` = its streamed answer was out
  const srv = http.createServer((req, res) => {
    let raw = ''; req.on('data', (d) => { raw += d; });
    req.on('end', async () => {
      let body = null; try { body = JSON.parse(raw); } catch { }
      const msgs = Array.isArray(body?.messages) ? body.messages : [];
      const last = [...msgs].reverse().find((m) => m.role === 'user');
      const texts = !last ? [] : (typeof last.content === 'string' ? [last.content] : (last.content || []).filter((b) => b.type === 'text').map((b) => b.text));
      const marks = texts.join(' | ').match(/\b(?:LONG|MARK)-[A-Z0-9]+\b/g) || [];
      const isSub = /SUBAGENT-WORK/.test(S(msgs[0] || {})) && !/BG-START/.test(S(msgs[0] || {}));
      const lastHasToolResult = !!last && Array.isArray(last.content) && last.content.some((b) => b.type === 'tool_result');
      const asked = { t: Date.now(), at: ++step, whole: null, stream: !!body?.stream, marks, isSub }; reqs.push(asked);
      if (!/\/v1\/messages(\?|$)/.test(req.url) || req.method !== 'POST' || !body?.stream) {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(S({ id: 'msg_mock', type: 'message', role: 'assistant', model: body?.model || 'mock', content: [{ type: 'text', text: 'ok' }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }));
        return;
      }
      if (holdMarks.some((m) => marks.includes(m))) {   // r13750: held until the client lets go of it (the stop landed), or the bound
        const row = reqs[reqs.length - 1];
        row.held = await new Promise((resolve) => { const t = setTimeout(() => resolve('bound'), holdMs); res.once('close', () => { clearTimeout(t); resolve('closed'); }); });
        if (row.held === 'closed') return;
      }
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
      const ev = (type, data) => { try { res.write(`event: ${type}\ndata: ${S({ type, ...data })}\n\n`); } catch { } };
      ev('message_start', { message: { id: 'msg_mock_' + reqs.length, type: 'message', role: 'assistant', model: body.model || 'mock', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } });
      if (!isSub && texts.some((t) => /\bBG-START\b/.test(t)) && !lastHasToolResult) {
        ev('content_block_start', { index: 0, content_block: { type: 'tool_use', id: 'toolu_cwq_bg', name: 'Agent', input: {} } });
        ev('content_block_delta', { index: 0, delta: { type: 'input_json_delta', partial_json: S({ description: 'background work', prompt: 'SUBAGENT-WORK do the long thing', subagent_type: 'general-purpose', run_in_background: true }) } });
        ev('content_block_stop', { index: 0 });
        ev('message_delta', { delta: { stop_reason: 'tool_use', stop_sequence: null }, usage: { output_tokens: 5 } });
        ev('message_stop', {});
        res.end();
        return;
      }
      ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
      const long = isSub || texts.some((t) => /\bLONG-/.test(t));
      const chunks = long ? Math.max(1, Math.round(longMs / 300)) : 1;
      let closed = false; res.on('close', () => { closed = true; });
      for (let i = 0; i < chunks && !closed; i++) { ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: 'part-' + i + ' ' } }); if (long) await sleep(300); }
      if (closed) return;
      ev('content_block_stop', { index: 0 });
      ev('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: chunks } });
      ev('message_stop', {});
      asked.whole = ++step; res.end();
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { port: srv.address().port, reqs, close: () => srv.close() };
}
/** ③'s ORDER: A's turn ended, then B's frame went. Each part is read where ONE side wrote it, never as the difference of two moments that came here by two roads (主开发 r18110: the wrapper's `idle` comes by a
 *  pipe, a request by a socket, and this suite may read the socket first; and the frame goes on the turn's `result`, before that idle at all).
 *  `wrapper` its stdout: B's row in the strip, A's `result`, the strip empty again · `mock` its own steps: an answer to A whole, then B's request · `cli` the transcript's own times: A's answer, then the last frame the CLI queued itself · `idle` the CLI's word comes, after that result */
function drainOrder({ recs, reqs, tr }) {
  const strip = (n, from) => recs.findIndex((r, i) => i > from && r.type === 'queue_changed' && r.items.length === n), held = strip(1, -1), end = recs.findIndex((r) => r.type === 'result' && !r.parent_tool_use_id), gone = held < 0 ? -1 : strip(0, held);
  const b = reqs.find((r) => r.marks.includes('MARK-B')), own = tr.findIndex((r) => r.type === 'user' && S(r.message || {}).includes('MARK-B'));
  const answer = tr.slice(0, Math.max(own, 0)).filter((r) => r.type === 'assistant').pop(), queued = tr.filter((r) => r.type === 'queue-operation' && r.operation === 'enqueue').pop();
  return { wrapper: held >= 0 && held < end && end < gone, mock: !!b && reqs.some((r) => r.marks.includes('LONG-A') && r.whole !== null && r.whole < b.at), cli: !!(answer && queued) && Date.parse(queued.timestamp) >= Date.parse(answer.timestamp),
    idle: end >= 0 && recs.some((r, i) => i > end && r.type === 'system' && r.subtype === 'session_state_changed' && r.state === 'idle') };
}
const frame = (text, msgId) => ({ type: 'user', message: { role: 'user', content: [{ type: 'text', text }] }, webui_msg_id: msgId });
/** One run: the wrapper at `wrapperPath` over the real CLI against a fresh mock; `script(ctl)` drives it. */
async function realRun(name, wrapperPath, longMs, script, extraArgs = [], mockOpts = {}) {
  const dir = scratchDir(`cwq-${name}`);
  const home = path.join(dir, 'home'), work = path.join(dir, 'work');
  fs.mkdirSync(home, { recursive: true }); fs.mkdirSync(work, { recursive: true });
  const mock = await startMock(longMs, mockOpts);
  const env = {
    HOME: home, PATH: '/usr/local/bin:/usr/bin:/bin', LANG: 'C.UTF-8', TERM: 'dumb',
    ANTHROPIC_BASE_URL: `http://127.0.0.1:${mock.port}`, ANTHROPIC_API_KEY: ['sk-ant-api03', 'MOCK', 'not-a-real-key-measurement-only'].join('-'),
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1', DISABLE_TELEMETRY: '1', DISABLE_AUTOUPDATER: '1', DISABLE_ERROR_REPORTING: '1', DISABLE_BUG_COMMAND: '1', CLAUDE_CODE_ENABLE_TELEMETRY: '0',
    CLAUDE_CODE_EMIT_SESSION_STATE_EVENTS: '1', // the product's chat spawn sets it (src/adapters/claude-code.js)
    VIBESPACE_SKIP_AGENT_HOOKS: '1',
  };
  const w = spawn(process.execPath, [wrapperPath, path.join(dir, 's.buf'), path.join(dir, 's.json'), claudeBin, '--model', 'claude-sonnet-4-5', ...extraArgs], { cwd: work, env, stdio: ['pipe', 'pipe', 'pipe'] });
  const T0 = Date.now();
  const recs = []; let lb = '';
  w.stdout.setEncoding('utf8');
  w.stdout.on('data', (d) => { lb += d; let i; while ((i = lb.indexOf('\n')) >= 0) { const l = lb.slice(0, i); lb = lb.slice(i + 1); try { const r = JSON.parse(l); r.__t = Date.now(); recs.push(r); } catch { } } });
  const transcript = () => {
    const rows = [];
    const proj = path.join(home, '.claude', 'projects');
    try { for (const d of fs.readdirSync(proj)) for (const f of fs.readdirSync(path.join(proj, d))) if (f.endsWith('.jsonl')) rows.push(...fs.readFileSync(path.join(proj, d, f), 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean)); } catch { }
    return rows;
  };
  const reqFor = (mark) => mock.reqs.filter((r) => r.stream && r.marks.includes(mark));
  const send = (o) => { w.stdin.write((typeof o === 'string' ? o : S(o)) + '\n'); return Date.now(); };
  try {
    await sleep(300);
    return await script({ send, recs, reqFor, transcript, T0 });
  } finally {
    mock.close();
    await stopWrapper(w, { dir });
  }
}
// ②b′ THE MOCK'S ORDER (主开发 r13750, lane bl-tests-a) — the red at will of the hosted flake, outside the fenced §A (it needs no
// real CLI): the mock AS IT WAS answers a MARK- request at once, so the CLI's own turn can be answered before the Stop hold's
// interrupt lands (the race pick 6's run lost); the mock AS IT IS holds that answer, writing nothing, until the client lets go
console.log('②b′ the mock\'s order (r13750): a held MARK-B answer waits for the client to let go');
{
  const ask = (port) => new Promise((resolve) => {
    const body = JSON.stringify({ model: 'mock', stream: true, messages: [{ role: 'user', content: [{ type: 'text', text: 'MARK-B typed while A runs' }] }] });
    const t0 = Date.now(); let first = null, done = false;
    const rq = http.request({ host: '127.0.0.1', port, path: '/v1/messages', method: 'POST', headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) } }, (res) => {
      res.on('data', () => { if (first === null) first = Date.now() - t0; });
      res.on('end', () => { done = true; resolve({ first, done, aborted: false }); });
    });
    rq.on('error', () => resolve({ first, done, aborted: true }));
    rq.end(body);
    setTimeout(() => { if (!done) { rq.destroy(); setTimeout(() => resolve({ first, done, aborted: true }), 200); } }, 600);   // the client lets go at 600 ms (the stop)
  });
  const was = await startMock(15000);
  const rWas = await ask(was.port); was.close();
  ok(rWas.done && rWas.first !== null && rWas.first < 600, `RED FORMED AT WILL (主开发 r13750, pick 6's hosted heavy 2/8): the mock as it was answers the CLI's own MARK-B turn at once (its first bytes at ${rWas.first} ms, the answer whole before the stop at 600 ms) — so the Stop hold's interrupt and that answer raced, and a loaded runner can read the turn ANSWERED`, rWas);
  const now = await startMock(15000, { holdMarks: ['MARK-B'], holdMs: 10000 });
  const rNow = await ask(now.port);
  const rowOf = () => now.reqs.find((r) => r.marks.includes('MARK-B')) || {};
  await until(() => !!rowOf().held, 3000);   // the mock's own word that the client let go (its socket closed): a fact, not a window
  now.close();
  const row = rowOf();
  ok(rNow.aborted && rNow.first === null && row.held === 'closed', `the mock as it is HOLDS that answer: no byte until the client let go at 600 ms, the request's row says «${row.held}» — the red control's scene is formed by an order, never a race`, { rNow, held: row.held });
}
console.log('③′ the drain\'s order (r18110): its judge over planted rows');
{
  const qc = (n) => ({ type: 'queue_changed', items: Array(n).fill({}) }), ts = (ms) => new Date(1.7e12 + ms).toISOString();
  const END = { type: 'result', __t: 4000 }, IDLE = { type: 'system', subtype: 'session_state_changed', state: 'idle', __t: 4010 }, A = { marks: ['LONG-A'], t: 0, at: 1, whole: 2 }, B = { marks: ['MARK-B'], t: 4002, at: 3, whole: 4 };
  const rows = (queuedAt) => [{ type: 'queue-operation', operation: 'enqueue', timestamp: ts(0) }, { type: 'user', message: { content: 'LONG-A' } }, ...(queuedAt < 3990 ? [{ type: 'queue-operation', operation: 'enqueue', timestamp: ts(queuedAt) }] : []),
    { type: 'assistant', message: { content: 'part' }, timestamp: ts(3990) }, ...(queuedAt < 3990 ? [] : [{ type: 'queue-operation', operation: 'enqueue', timestamp: ts(queuedAt) }]), { type: 'user', message: { content: 'MARK-B' } }];
  const recs = [qc(0), qc(0), qc(1), END, qc(0), IDLE], right = { recs, reqs: [A, B], tr: rows(4001) }, was = (x) => { const idle = x.recs.find((r) => r.state === 'idle'), b = x.reqs.find((r) => r.marks.includes('MARK-B')); return b.t - idle.__t; };
  ok(S(drainOrder(right)) === S({ wrapper: true, mock: true, cli: true, idle: true }) && was(right) === -8, `③′ RED FORMED AT WILL (planted, by the one number the hosted run of 2.369.461 left): B's request read ${was(right)} ms before A's idle, by two roads, and every order right: the old rule says no, the orders say yes`, { now: drainOrder(right), was: was(right) });
  const no = [{ ...right, recs: [qc(0), qc(0), qc(1), qc(0), END, IDLE] }, { ...right, recs: [qc(0), qc(0), END, IDLE] }, { ...right, reqs: [{ ...A, whole: 4 }, { ...B, at: 2 }] }, { ...right, reqs: [{ ...A, whole: null }, B] }, { ...right, tr: rows(800) }, { ...right, tr: [] }, { ...right, recs: recs.slice(0, -1) }].map(drainOrder);
  ok(S(no.map((o) => [o.wrapper, o.mock, o.cli, o.idle].map(Number).join(''))) === S(['0111', '0111', '1011', '1011', '1101', '1101', '1110']), '③′ …and each order can say no: a frame let go before A\'s result, one never held; a request before A\'s answer was whole, or with no whole answer; a frame the CLI queued while A ran, no transcript at all; an idle that never came', no);
}
if (fenced.act === 'red') {
  ok(false, `§A ①–⑤ ${fenced.why} — a fenced leg is RED, never a skip (主开发 r1139)`);
} else if (fenced.act === 'skip') {
  const n = legsOf("} else if (fenced.act === 'skip') {");
  skip(`§A ①–⑤ + §B the real CLI (${n} checks)`, `${fenced.why} — the stand-in legs in test-queue-putback §6 / test-queue-steer ⑯ still ran`);
  skips.push(`§A ①–⑤ + §B: ${n} checks`);
} else {
  const LANE = path.join(REPO, 'data/bin/chat-wrapper.js');
  // a copy of the wrapper with EVERY HOLD OF OURS switched off (every user frame forwarded at once — the pre-.354 behaviour — and no
  // Stop hold: B-fcd6, 主开发 r6290 — that hold stops the very turn this control exists to see), each cut by its named line
  const cwSrc = fs.readFileSync(LANE, 'utf8');
  const HOLD = 'if (!(turnBusy || cliOwesTurn || stopping) || !opensTurn(o)) { forwardUser(line, o, buffered); return; }';   // the gate line (2.369.361 adds the CLI-owes-a-turn clause, lane claude-steer-inject — and the Stop window, its acceptance r2)
  const gateOff = anchored(cwSrc, HOLD, '{ forwardUser(line, o, buffered); return; }', 'the .354 gate');
  const ctlSrc = anchored(gateOff, STOP_HOLD, STOP_HOLD_OFF, 'the Stop hold\'s branch');
  const treeOf = (name, src) => {
    const d = scratchDir(name);
    fs.mkdirSync(path.join(d, 'data', 'bin'), { recursive: true });
    fs.symlinkSync(path.join(REPO, 'src'), path.join(d, 'src'));
    fs.writeFileSync(path.join(d, 'data', 'bin', 'chat-wrapper.js'), src);
    return path.join(d, 'data', 'bin', 'chat-wrapper.js');
  };
  const CTL = treeOf('cwq-ctl-tree', ctlSrc), GATE_OFF = treeOf('cwq-gate-off-tree', gateOff), WORD_OFF = treeOf('cwq-word-tree', anchored(gateOff, LATE_FACTS, LATE_WORD, 'the late judgment\'s gate'));
  ok(cwSrc.split(HOLD).length === 2 && cwSrc.split(STOP_HOLD).length === 2 && ctlSrc !== gateOff && gateOff !== cwSrc, `the holds are ONE line each in data/bin/chat-wrapper.js — the .354 gate and the Stop hold's branch (the control switches exactly both off) — the CLI is ${path.basename(claudeBin)}`);
  // ②b: each result the Stop hold stamped after the Stop, with that turn's OWN facts read from the CLI's records (B-28b1's): tokens in
  // the result's own usage, and a model answer (an assistant record, not <synthetic>) between that turn's init and its result
  const heldOf = (recs, stopAt) => recs.map((r, i) => [r, i]).filter(([r]) => r.__t >= stopAt && r.type === 'result' && r.webui_stop_hold).map(([r, i]) => {
    let j = i - 1; while (j >= 0 && !(recs[j].type === 'system' && recs[j].subtype === 'init')) j--;
    const u = r.usage || {}, tokens = ['input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens'].reduce((a, k) => a + (Number(u[k]) > 0 ? Number(u[k]) : 0), 0);
    const answered = recs.slice(j + 1, i).some((x) => x.type === 'assistant' && !x.parent_tool_use_id && x.message && x.message.model !== '<synthetic>');
    return { stamp: r.webui_stop_hold, tokens, answered, word: r.terminal_reason || null };
  });
  const stopScript = async ({ send, recs, reqFor, transcript }, { untilHeld = false } = {}) => {
    send(frame('LONG-A a long running turn', 'm-a'));
    await until(() => reqFor('LONG-A').length > 0, 30000);
    await sleep(1200);
    send(frame('MARK-B typed while A runs', 'm-b'));
    await sleep(1200);
    const stopAt = send({ type: 'control_request', request_id: 'cwq-stop-1', request: { subtype: 'interrupt' } });
    if (untilHeld) {   // r13750: two FACTS, never a window — the held turn's stamped result, and the mock's own word on MARK-B's request
      await until(() => heldOf(recs, stopAt).length > 0, 12000);
      await until(() => { const r = reqFor('MARK-B')[0]; return !r || !!r.held; }, 12000);   // let go («closed») or its bound («bound»)
    }
    else await sleep(3000); // the CLI's own queue ran the frame +27 ms after the interrupt (2.1.308) — 3 s is a hundredfold margin
    const b = reqFor('MARK-B')[0] || null;
    const tr = transcript();
    return { bRan: !!b, bHeld: b ? (b.held || null) : null, bAfterStopMs: b ? b.t - stopAt : null, bInTranscript: tr.some((r) => S(r).includes('MARK-B')), drop: recs.find((r) => r.type === 'queue_dropped') || null, held: heldOf(recs, stopAt), kinds: recs.filter((r) => r.__t >= stopAt && r.type !== '_stdin_ack' && r.type !== 'stream_event').map((r) => r.type + (r.subtype ? '/' + r.subtype : '') + (r.state ? ':' + r.state : '')) };
  };
  const s1 = await realRun('stop', LANE, 15000, stopScript);
  ok(!s1.bRan && !s1.bInTranscript, '① Stop: the frame typed mid-turn NEVER reached the CLI — no request at the mock, nothing of it in the transcript', s1);
  ok(gateOf(s1.drop) && s1.drop.items.length === 1 && s1.drop.items[0].text === 'MARK-B typed while A runs' && s1.drop.items[0].msgId === 'm-b', '① …the wrapper said queue_dropped with its words and its bubble (they go back into the composer)', s1.drop);
  ok(!s1.kinds.some((k) => k === 'system/init'), '① …and NOTHING ran after the interrupt: no new turn started — no init (a frame the CLI queued itself starts with an init and NO state change)', s1.kinds);
  const s2 = await realRun('stop-ctl', CTL, 15000, stopScript);
  ok(gateOf(s2.bRan) && s2.bAfterStopMs !== null && s2.bAfterStopMs < 3000 && !s2.drop, `② CONTROL (every hold of ours off — the .354 gate and the Stop hold, B-fcd6): the CLI RUNS the frame it queued itself ${s2.bAfterStopMs} ms after the interrupt — what the hold exists for (if this goes red the CLI changed: measure again)`, s2);
  // ②b (B-fcd6 / B-5d6c, 主开发 r6290 / r6369 / r6394): what the Stop hold adds in this scene — only the .354 gate cut, so the CLI queues
  // the frame itself and begins its own turn for it after the interrupt: the hold interrupts it on its init and stamps its result ONCE.
  // That stamp says «gone» only by a fact of that turn (its answer, or tokens in its own usage); with none it carries no late fact and
  // the page says NEITHER known («stopped as it began; its request may already have reached the model» — test-claude-steer §8d) —
  // 2.1.332 leaves the same records whether that request reached the model or never left (b-fcd6-record-F, b-5d6c-record-R1)
  const factOf = (h) => h.answered || h.tokens > 0;
  const sh = await realRun('stop-hold', GATE_OFF, 15000, stopScript);
  ok(!sh.drop && gateOf(sh.kinds.includes('system/init')) && sh.held.length === 1 && gateOf(['held', 'cli'].includes(sh.held[0].stamp.by)) && !!sh.held[0].stamp.late === factOf(sh.held[0]),
    `②b (B-5d6c) the gate cut, the Stop hold on: the CLI begins its own turn for the frame it queued after the interrupt, the Stop hold interrupts it on its init and stamps its result once — gone ONLY by that turn's own fact (an answer, its own tokens), else no late fact: the page's «neither known» (this run: ${sh.held.length === 1 ? (sh.held[0].stamp.late ? 'gone, ' + sh.held[0].stamp.late.how : 'neither known') + ', its terminal word ' + sh.held[0].word : 'no stamp'})`, sh);
  // 主开发 r13750: THE SCENE IS FORMED, NOT RACED. The mock answers the CLI's own MARK-B turn at once, so whether the Stop hold's
  // interrupt lands before that answer was a race of two processes; pick 6's hosted run (heavy 2/8, try 1) read the answer first
  // (answered, tokens 11, word completed) and the control had nothing to misread. Now the mock HOLDS MARK-B's answer until the CLI
  // lets go of the request (the stop landed), and the control waits for the held turn's stamped result as a fact; past the mock's
  // bound the scene is NOT FORMED, said by name — never a red, never a green
  const shw = await realRun('stop-hold-word', WORD_OFF, 15000, (c) => stopScript(c, { untilHeld: true }), [], { holdMarks: ['MARK-B'] });
  if (shw.bRan && shw.bHeld !== 'closed') skip('②b RED CONTROL', `NOT FORMED (主开发 r13750): the CLI's own turn still held its request at the mock's 10 s bound (${shw.bHeld}) — the scene did not form, so its red is not read`);
  else ok(shw.held.length === 1 && !!shw.held[0].stamp.late && !factOf(shw.held[0]),
    `②b RED CONTROL (a copy that reads the CLI's terminal word «aborted_streaming» as gone — the judgment that left 2.369.426): the same scene stamped GONE, «billed», with no fact of that turn (this run: ${shw.bRan ? 'its request reached the mock' : 'its request never reached the mock'}; if the CLI writes another word here, measure again)`, shw);
  const s3 = await realRun('drain', LANE, 4000, async ({ send, recs, reqFor, transcript }) => {
    send(frame('LONG-A a long running turn', 'm-a'));
    await until(() => reqFor('LONG-A').length > 0, 30000);
    await sleep(800);
    send(frame('MARK-B the held second message', 'm-b'));
    await sleep(300);
    const heldDuringA = !reqFor('MARK-B').length && !transcript().some((r) => S(r).includes('MARK-B'));
    await until(() => reqFor('MARK-B').length > 0, 30000);
    await sleep(1500);
    const aEnd = recs.find((r) => r.type === 'result' && !r.parent_tool_use_id) || null;
    const b = reqFor('MARK-B')[0] || null;
    const tr = transcript();
    return { heldDuringA, order: drainOrder({ recs, reqs: [...reqFor('LONG-A'), ...reqFor('MARK-B')], tr }), bAfterEndMs: b && aEnd ? b.t - aEnd.__t : null, bUserRecord: tr.some((r) => r.type === 'user' && S(r.message || {}).includes('MARK-B')), keyInTranscript: tr.some((r) => S(r).includes('webui_msg_id') || S(r).includes('m-b')) , qc: recs.filter((r) => r.type === 'queue_changed').map((r) => r.items.length) };
  });
  ok(verdictOf(s3.heldDuringA), '③ while A runs the held frame is nowhere in the CLI — no request, no transcript row (the CLI\'s own enqueue never happened)', s3);
  ok(S(s3.order) === S({ wrapper: true, mock: true, cli: true, idle: true }) && s3.bAfterEndMs !== null && s3.bAfterEndMs < 5000 && verdictOf(s3.bUserRecord), `③ …A's turn end releases it, and only that: ONE frame, let go after A's result in the wrapper's own words, asked of the mock after A's answer was whole, queued by the CLI after that answer by its own clock, run as a turn of its own (a plain user record); no order of two clocks is judged, only that it came within 5 s (read here ${s3.bAfterEndMs} ms from A's result)`, s3);
  // (acceptance r2, lane claude-steer-inject: the CLI's first state word republishes the empty queue with the steer pair
  // named — the hand-over door is advertised only from there)
  ok(S(s3.qc) === S([0, 0, 1, 0]), '③ …and the strip saw it come and go: the baseline [], the proof\'s republication [], one row, [] at the drain', s3.qc);
  ok(!s3.keyInTranscript, '⑤ the frame\'s VibeSpace keys (webui_msg_id) never reach the transcript — the CLI strips unknown keys', s3);
  const s4 = await realRun('burst', LANE, 3000, async ({ send, recs, reqFor }) => {
    const at = send(frame('LONG-A the turn starter', 'm-a'));
    send(frame('MARK-B written in the same tick', 'm-b'));
    await until(() => reqFor('MARK-B').length > 0, 30000);
    const firstCli = recs.find((r) => r.type === 'system' && r.subtype === 'session_state_changed' && r.__t >= at);
    const held = recs.find((r) => r.type === 'queue_changed' && r.items.length === 1);
    return { heldAt: held ? held.__t - at : null, firstCliAt: firstCli ? firstCli.__t - at : null, order: reqFor('LONG-A').length && reqFor('MARK-B').length ? reqFor('MARK-B')[0].t > reqFor('LONG-A')[0].t : false };
  });
  // ⑥ a background agent — the lane wrapper, then a copy whose gate waits for idle (the CONTROL)
  const IDLE_ONLY = "else if (msg.type === 'result' || (idle && !awaitingStart)) {";
  const idleSrc = cwSrc.replace(IDLE_ONLY, "else if (idle && !awaitingStart) {");
  const idleDir = scratchDir('cwq-idle-tree');
  fs.mkdirSync(path.join(idleDir, 'data', 'bin'), { recursive: true });
  fs.symlinkSync(path.join(REPO, 'src'), path.join(idleDir, 'src'));
  fs.writeFileSync(path.join(idleDir, 'data', 'bin', 'chat-wrapper.js'), idleSrc);
  const bgScript = async ({ send, recs, reqFor }) => {
    const at = send(frame('BG-START launch the background helper', 'm-a'));
    await until(() => recs.some((r) => r.type === 'result' && !r.parent_tool_use_id && r.__t >= at), 30000);
    await sleep(1200);
    const idleBefore = recs.some((r) => r.type === 'system' && r.subtype === 'session_state_changed' && r.state === 'idle' && r.__t >= at);
    const tB = send(frame('MARK-B typed while the background agent works', 'm-b'));
    await until(() => reqFor('MARK-B').length > 0, 30000);
    const b = reqFor('MARK-B')[0] || null;
    const idleAfter = recs.find((r) => r.type === 'system' && r.subtype === 'session_state_changed' && r.state === 'idle' && r.__t >= at) || null;
    return { idleBefore, bAfterSendMs: b ? b.t - tB : null, bBeforeIdle: !!(b && (!idleAfter || b.t < idleAfter.__t)), held: recs.some((r) => r.type === 'queued_input' && r.__t >= tB) };
  };
  const s5 = await realRun('bg-agent', LANE, 9000, bgScript, ['--permission-mode', 'bypassPermissions']);
  ok(idleSrc.split("else if (idle && !awaitingStart) {").length === 2 && !s5.idleBefore && s5.bAfterSendMs !== null && s5.bAfterSendMs < 3000 && gateOf(s5.bBeforeIdle) && !s5.held, `⑥ a background agent keeps the session running past the turn's result (no idle), and a message typed then reaches the CLI ${s5.bAfterSendMs} ms later, while the agent still works — never held behind it`, s5);
  const s6 = await realRun('bg-agent-ctl', path.join(idleDir, 'data', 'bin', 'chat-wrapper.js'), 9000, bgScript, ['--permission-mode', 'bypassPermissions']);
  ok(gateOf(s6.held) && s6.bAfterSendMs !== null && s6.bAfterSendMs > 4000, `⑥ CONTROL: a gate that waits for idle HOLDS that message until the background agent is done (${s6.bAfterSendMs} ms) — the leg above can say no`, s6);
  ok(s4.heldAt !== null && s4.firstCliAt !== null && s4.heldAt <= s4.firstCliAt && verdictOf(s4.order), `④ a frame written in the same tick as the turn's first one is HELD (published at +${s4.heldAt} ms, before the CLI's first record at +${s4.firstCliAt} ms) and runs after it — the wrapper opens the gate itself, there is no echo to race`, s4);
}

// ── §B THE CHAT WINDOW IN A REAL BROWSER ──
console.log('§B the chat window: a worktree server, a claude session on the stand-in CLI, headless chrome');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) skip('§B', 'no chrome/chromium');
else {
  const VNC_ENV = await vncEnv();
  const procs = new Set();
  const wt = scratch('cwq-wt');
  const cleanup = () => {
    for (const p of procs) { try { p.kill('SIGKILL'); } catch { } }
    try { endRootedProcesses(wt); } catch { }
    try { execSync(`git worktree remove --force ${wt}`, { cwd: REPO, stdio: 'ignore' }); } catch { }
    try { fs.rmSync(wt, { recursive: true, force: true }); } catch { }
  };
  process.on('exit', cleanup);
  for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
  const home = scratchHome('cwq-home', fs);
  const cwd = scratchDir('cwq-cwd');
  const cap = path.join(scratchDir('cwq-cap'), 'cli-got.jsonl');
  // the CLI the server spawns: answers the boot probes, else the stand-in (a 6 s turn for LONG- text)
  const launcher = path.join(scratchDir('cwq-bin'), 'claude');
  fs.writeFileSync(launcher, `#!/bin/sh\ncase "$1" in --version) echo "2.1.308 (Claude Code) stand-in"; exit 0;; --help) echo "Usage: claude [options]"; exit 0;; esac\nSTUB_CAPTURE=${JSON.stringify(cap)} STAND_IN_LONG_MS=6000 exec ${JSON.stringify(process.execPath)} ${JSON.stringify(STAND_IN)} "$@"\n`, { mode: 0o755 });
  // a throwaway worktree with the WORKING TREE overlaid (a pre-commit run tests what is about to ship) + its own bundle
  try { execSync(`git worktree remove --force ${wt}`, { cwd: REPO, stdio: 'ignore' }); } catch { }
  execSync(`git worktree add --detach ${wt} HEAD`, { cwd: REPO, stdio: 'ignore' });
  for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && cp -r ${REPO}/${f} ${wt}/${f}`);
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(wt, 'node_modules'));
  const bv = path.join(wt, 'src/lib/build-version.js');
  if (!fs.existsSync(bv)) fs.writeFileSync(bv, `export const BUILD_VERSION = ${S(JSON.parse(fs.readFileSync(path.join(wt, 'package.json'), 'utf8')).version)};\n`);
  execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css', { cwd: wt, stdio: 'ignore' });
  const [PORT, CDP_PORT] = await freePorts(2);
  let journal = '';
  // B-1279 (主开发 r9490, record 3246's form): THE HUB AND ITS CHROME THROUGH THE ONE SCRUB — keeper-record-ends driverEnv over the
  // vendor-key scrub: the run's roots, its own TMPDIR and runtime folder, the session names, the vendor keys and the runner's own
  // names dropped; a Chrome's HOME under the run's folder; the hub's loopback named
  // 主开发 r10130 (B-1279): the run's temp and runtime folders under a base MINTED here and declared ONCE (an exclusive make under this
  // leg's home): the scrub judge follows a folder to ONE declaration of its base, and «home» is declared twice in this file
  const CWQ_RUN = fs.mkdtempSync(path.join(home, 'r-'));
  const RUN_TMP = path.join(CWQ_RUN, 'tmp'), RUN_XDG = path.join(CWQ_RUN, 'xr'); for (const d of [RUN_TMP, RUN_XDG]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
  const oneScrub = (own = null) => driverEnv(withoutVendorKeys(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && (!k.startsWith('VIBESPACE_') || k === CSP_REPORTS_ENV) && k !== 'WAYLAND_DISPLAY'))), { roots: [wt, home], tmp: RUN_TMP, xdg: RUN_XDG, ...(own ? { home: own } : {}) });
  const srv = spawn(process.execPath, ['server.js'], { cwd: wt, stdio: ['ignore', 'pipe', 'pipe'], env: { ...oneScrub(), ...VNC_ENV, PORT: String(PORT), HOST: '127.0.0.1', HOME: home, CLAUDE_CMD: launcher, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' } });
  procs.add(srv);
  srv.stdout.on('data', (d) => { journal = (journal + d).slice(-8000); }); srv.stderr.on('data', (d) => { journal = (journal + d).slice(-8000); });
  const chromeDir = scratchDir('cwq-chrome');
  const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1400,950', '--disable-background-timer-throttling', `--user-data-dir=${chromeDir}`, 'about:blank'], { env: oneScrub(path.join(home, 'chrome-home')), stdio: 'ignore' });
  procs.add(chrome);
  const up = await until(async () => (await fetch(`http://127.0.0.1:${PORT}/api/home`)).ok, 60000, 250);
  ok(verdictOf(up), '§B the scratch server answered', journal.slice(-1200));
  // ONE live claude chat session through the real create path (the stand-in behind the real wrapper)
  const ctl = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  const frames = []; ctl.on('message', (d) => { if (d.length > 65536) return; try { frames.push(JSON.parse(String(d))); } catch { } });
  await new Promise((r, e) => { ctl.on('open', r); ctl.on('error', e); });
  ctl.send(S({ type: 'create', backend: 'claude', mode: 'chat', cwd, reqId: 'c0', name: 'held queue', cols: 80, rows: 24 }));
  await until(() => frames.some((m) => (m.type === 'created' || m.type === 'error') && m.reqId === 'c0'), 20000, 100);
  const created = frames.find((m) => m.type === 'created' && m.reqId === 'c0');
  ok(!!created, '§B a claude chat session was created (the stand-in CLI behind the real chat-wrapper)', S(frames.find((m) => m.reqId === 'c0') || frames.slice(-2)).slice(0, 400));
  let target = null;
  for (let i = 0; i < 80 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.type === 'page'); } catch { } if (!target) await sleep(250); }
  const cdpWs = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => cdpWs.on('open', r));
  let seq = 0; const pend = new Map(); const pageErrors = [];
  cdpWs.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params?.exceptionDetails?.exception?.description || m.params?.exceptionDetails?.text || '?'); });
  const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); cdpWs.send(S({ id, method, params })); });
  const ev = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(S(r.result.exceptionDetails).slice(0, 600)); return r.result?.result?.value; };
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/?cb=${Date.now()}` });
  await until(() => ev('!!(window.app && window.app.ready)'), 30000, 250);
  await ev('window.app.ready.then(() => true)');
  const opened = created && await ev(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const app = window.app;
    const winId = app.attachSession(${S(created.sessionId)}, 'held queue', ${S(cwd)}, { mode: 'chat', backend: 'claude' }).id;
    let v = null;
    for (let i = 0; i < 100; i++) { v = app.sessions.get(winId); if (v && v._chatInput && !v._readOnly) break; await sleep(200); }
    window.__v = v;
    return { ok: !!(v && v._chatInput), ro: v ? !!v._readOnly : null };
  })()`);
  ok(gateOf(opened) && gateOf(opened.ok) && !opened.ro, '§B the chat window opened live with a composer', opened);
  // `alt` = Alt+Enter — since 2.369.361 (lane claude-steer-inject) plain Enter HANDS a mid-turn message to the running
  // turn and Alt+Enter is the door that HOLDS it (this section's subject: the held queue and Stop's put-back)
  const typeAndSend = async (text, { alt = false } = {}) => {
    await ev('(() => { const t = window.__v._chatInput._textarea; t.focus(); return document.activeElement === t; })()');
    await cdp('Input.insertText', { text });
    await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, modifiers: alt ? 1 : 0, ...(alt ? {} : { text: '\r' }) });
    await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, modifiers: alt ? 1 : 0 });
  };
  const capTexts = () => (fs.existsSync(cap) ? fs.readFileSync(cap, 'utf8').trim().split('\n').filter(Boolean).map((l) => { try { const f = JSON.parse(l); return f.type === 'user' ? S(f.message.content) : f.type; } catch { return '?'; } }) : []);
  if (opened && opened.ok) {
    await typeAndSend('LONG-1 a turn that runs for a while');
    const streaming = await until(() => ev("!!document.querySelector('.chat-interrupt-btn')"), 10000, 100);
    const tButton = Date.now();
    ok(verdictOf(streaming), '§B the first message started a turn: the Stop button is up');
    // (主开发 2026-11-20, 2.369.413's hosted run 44681506506: the capture was read ONCE right after the button and was empty —
    // the hub raises the button when it ACCEPTS the send, before it writes the frame toward the CLI, src/server/user-input.js;
    // a later leg counted that very frame) — what the CLI received is WAITED for with a bound of its own, and the time from the
    // button to the capture is printed every run, pass or miss: over CAP_SLOW_MS it is said as slow (a first message that
    // reached the CLI seconds after the button showed would be the product's, and the wait must not hide it)
    const CAP_BOUND_MS = 10000, CAP_SLOW_MS = 2000;
    const gotFirst = await until(() => capTexts().some((t) => t.includes('LONG-1')), CAP_BOUND_MS, 25);
    const capMs = Date.now() - tButton;
    ok(verdictOf(gotFirst), `§B …and the CLI got it: the stand-in's capture holds the frame ${gotFirst ? capMs + ' ms after the button' : 'NOT within ' + CAP_BOUND_MS + ' ms of the button'}${gotFirst && capMs > CAP_SLOW_MS ? ' — SLOW (over ' + CAP_SLOW_MS + ' ms)' : ''}`, { capture: capTexts(), capMs });
    await typeAndSend('these words are held mid-turn', { alt: true });
    const STRIP = `(() => { const s = document.querySelector('.chat-queue-strip'); const rows = s ? [...s.querySelectorAll('[data-queue-id]')].map((b) => b.dataset.queueId) : []; return { visible: !!(s && !s.classList.contains('hidden') && s.getBoundingClientRect().height > 0), text: s ? s.textContent : '', edits: s ? s.querySelectorAll('[data-queue-op="edit"]').length : 0, removes: s ? s.querySelectorAll('[data-queue-op="remove"]').length : 0, steers: s ? s.querySelectorAll('[data-queue-op="steer"],[data-queue-op="steer-all"],[data-queue-op="run-now"],[data-queue-op="run-all"]').length : 0, ids: [...new Set(rows)] }; })()`;
    await until(async () => (await ev(STRIP)).visible, 8000, 100);
    const strip = await ev(STRIP);
    const chip = () => ev(`(() => { const m = (window.__v._messages || []).filter((x) => x.role === 'user').pop(); const el = m && document.querySelector('[data-msg-id="' + m.id + '"]'); return { state: m ? m.queueState || null : null, chipShown: !!(el && el.querySelector('[data-queue-state]')), text: m ? JSON.stringify(m.content).slice(0, 80) : '' }; })()`);
    const c1 = await chip();
    ok(gateOf(strip.visible) && gateOf(/these words are held mid-turn/.test(strip.text)) && strip.edits === 1 && strip.removes === 1 && strip.steers === 1, '§B HELD mid-turn (Alt+Enter, the hold door since 2.369.361) ⇒ the queue strip shows the row with ✎ edit, ✕ remove and ⚡ (steer — hand it to the running turn, lane claude-steer-inject; no run-now)', strip);
    ok(c1.state === 'queued' && verdictOf(c1.chipShown), '§B …and the bubble wears the queued chip', c1);
    ok(!capTexts().some((t) => t.includes('these words are held')), '§B …and the CLI never got it (the wrapper holds it)', capTexts());
    // STOP — a trusted click on the composer's Stop button
    const r = await ev(`(() => { const b = document.querySelector('.chat-interrupt-btn'); const x = b.getBoundingClientRect(); return { x: x.x + x.width / 2, y: x.y + x.height / 2 }; })()`);
    await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 });
    await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 });
    await until(async () => /these words are held mid-turn/.test(await ev('window.__v._chatInput._textarea.value')), 8000, 100);
    await sleep(800);
    const after = await ev(`(() => ({ value: window.__v._chatInput._textarea.value, toasts: [...document.querySelectorAll('#global-toasts .global-toast')].map((t) => t.textContent) }))()`);
    const strip2 = await ev(STRIP);
    const c2 = await chip();
    ok(!strip2.visible && strip2.ids.length === 0, '§B Stop ⇒ the strip empties', strip2);
    ok(verdictOf(after.value.startsWith('these words are held mid-turn')), '§B …the words are back in the composer (the .353 put-back, now real on claude)', after.value);
    ok(after.toasts.filter((t) => /back into the input box/.test(t)).length === 1, '§B …ONE toast says so', after.toasts);
    ok(c2.state === 'removed', '§B …and the bubble\'s chip says removed (it never ran)', c2);
    await sleep(1500);
    ok(!capTexts().some((t) => t.includes('these words are held')) && capTexts().filter((t) => /^\[|^"/.test(t)).length === 1, '§B …and NOTHING ran after Stop: the CLI only ever got the first message (and the interrupt)', capTexts());
    ok(pageErrors.length === 0, '§B no page exceptions', pageErrors.slice(0, 3));
  }
  try { cdpWs.close(); } catch { }
  try { ctl.close(); } catch { }
}

console.log(fail ? `\n${fail} FAILED (${pass} passed, ${skipped} skipped${skips.length ? ` — ${skips.join('; ')}` : ''})` : `\nALL PASS (${pass}${skipped ? `, ${skipped} skipped — ${skips.join('; ') || 'by name above'}` : ''})`);
process.exit(fail ? 1 : 0);
