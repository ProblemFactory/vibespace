// THE REWIND LEGS' ONE PLACE (row B-437e unit 2, lane card-door-in-chat) — what scripts/test-claude-rewind-cli.mjs (the FENCED run of
// the real Claude program, ordered by the coordinator's word) and scripts/test-claude-rewind-standin.mjs (the same legs over
// scripts/fixtures/claude-rewind-cli.cjs, with each leg's fault planted) share. Not a suite (no tier row).
//   · a LOOPBACK MOCK of POST /v1/messages that answers by the words of the last message (a text, a text held until the leg releases
//     it, a Read then an Edit of one scratch file) and keeps every request it got;
//   · A REFUSING PROXY: the program's environment is WRITTEN WHOLE here (nothing of the suite's own env reaches it): a scratch HOME, a
//     made-up key built at runtime, the mock as its base address, and every other address behind this proxy, which answers 403 and
//     keeps the name it was asked for. A program that ignored the proxy variables is not seen by it — the leg «a planted outside
//     call» says whether this program honours them;
//   · ONE CONVERSATION behind the REAL data/bin/chat-wrapper.js, spoken to by the REAL adapter's builders; the press is made from the
//     product's own plan (src/rewind-door.js rewindPlanOf) over the page its own normalizer draws from the program's transcript;
//   · the SCENES (each returns facts, judges nothing) and the JUDGES (PURE over those facts: `null`, or the words of what is wrong) —
//     apart, so a stand-in's fault is judged by the very judge the real run is judged by;
//   · THE RECORDING of a run (ids, paths and times replaced by names); what a stand-in's answer is judged by it: claude-rewind-answer.mjs.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratchDir, endRootedProcesses, stopWrapper } from '../scratch.mjs';

const require = createRequire(import.meta.url);
export const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const STAND_IN = path.join(REPO, 'scripts/fixtures/claude-rewind-cli.cjs');
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));
const { rewindPlanOf, rewindAnswerOf } = require(path.join(REPO, 'src/rewind-door.js'));
const { filesRequestOf, filesAnswerOf, CLI_WORDS } = require(path.join(REPO, 'src/rewind-files.js'));
const { BACKEND_CAPS } = require(path.join(REPO, 'src/backend-caps.js'));
const { CKPT_SWITCH } = require(path.join(REPO, 'src/ckpt-switch.js'));
const S = JSON.stringify;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms) => { const end = Date.now() + ms; let v = fn(); while (!v && Date.now() < end) { await sleep(25); v = fn(); } return v; };
/** an expiry for a program that never answers (the leg then reads red by name) — never a bound a green leg is judged by */
const EXPIRES_MS = 60000;
/** a name of the reserved top level «invalid»: it answers nowhere, so only the refusing proxy can be asked for it */
export const OUTSIDE_HOST = 'vs-rewind-outside.invalid';

// ── THE EXIT BELT: what this module started is ended by its own handle and by its scratch root (nothing by name), at the end and when
// the suite is interrupted
const open = new Set();
export function endAll() { for (const c of open) { try { c.wrapper.kill('SIGKILL'); } catch { } try { endRootedProcesses(c.dir); } catch { } try { fs.rmSync(c.dir, { recursive: true, force: true }); } catch { } } open.clear(); }
process.on('exit', endAll);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { endAll(); process.exit(143); });

const listen = (srv) => new Promise((r) => srv.listen(0, '127.0.0.1', () => r(srv.address().port)));
const shut = (srv) => new Promise((r) => { srv.close(r); if (srv.closeAllConnections) srv.closeAllConnections(); });
const flat = (c) => (typeof c === 'string' ? c : Array.isArray(c) ? c.map((b) => (b && b.type === 'text' ? b.text : '')).join(' | ') : '');
const marksIn = (text, word) => [...new Set([...String(text).matchAll(new RegExp(`\\b${word}-(T\\d)\\b`, 'g'))].map((m) => m[1]))].sort();

/** THE MOCK. A main request is one whose tools name Bash (a title or a summary asks without them). `file` = the scratch file an
 *  EDIT-FILE message reads and edits; a HOLD message is answered once `release()` is called (or at the expiry). */
export async function startMock({ file = null } = {}) {
  const reqs = [], paths = [];
  let letGo = null; const released = new Promise((r) => { letGo = r; });
  const srv = http.createServer((req, res) => {
    let raw = ''; req.on('data', (d) => { raw += d; });
    req.on('end', async () => {
      const at = String(req.url).split('?')[0]; paths.push(`${req.method} ${at}`);
      let body = null; try { body = JSON.parse(raw); } catch { }
      if (at !== '/v1/messages' || req.method !== 'POST' || !body || !body.stream) {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(S({ id: 'msg_mock', type: 'message', role: 'assistant', model: (body && body.model) || 'mock', content: [{ type: 'text', text: 'ok' }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }));
        return;
      }
      const msgs = Array.isArray(body.messages) ? body.messages : [];
      const last = [...msgs].reverse().find((m) => m.role === 'user') || null;
      const words = last ? flat(last.content) : '', all = S(msgs);
      const results = last && Array.isArray(last.content) ? last.content.filter((b) => b && b.type === 'tool_result').map((b) => b.tool_use_id) : [];
      const main = Array.isArray(body.tools) && body.tools.some((t) => t && t.name === 'Bash');
      const entry = { main, words, asks: marksIn(words, 'MARK'), marks: marksIn(all, 'MARK'), replies: marksIn(all, 'REPLY'), held: false };
      reqs.push(entry);
      const ask = !main ? null : results.includes('toolu_rw_read') ? { id: 'toolu_rw_edit', name: 'Edit', input: { file_path: file, old_string: 'BEFORE', new_string: 'AFTER' } }
        : !results.length && /\bEDIT-FILE\b/.test(words) ? { id: 'toolu_rw_read', name: 'Read', input: { file_path: file } } : null;
      if (main && !results.length && /\bHOLD\b/.test(words)) { entry.held = true; await Promise.race([released, sleep(EXPIRES_MS)]); }
      if (res.destroyed) return;
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
      const ev = (type, data) => { try { res.write(`event: ${type}\ndata: ${S({ type, ...data })}\n\n`); } catch { } };
      ev('message_start', { message: { id: 'msg_rw_' + reqs.length, type: 'message', role: 'assistant', model: body.model || 'mock', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } });
      ev('content_block_start', { index: 0, content_block: ask ? { type: 'tool_use', id: ask.id, name: ask.name, input: {} } : { type: 'text', text: '' } });
      ev('content_block_delta', { index: 0, delta: ask ? { type: 'input_json_delta', partial_json: S(ask.input) } : { type: 'text_delta', text: entry.asks.length ? entry.asks.map((t) => 'REPLY-' + t).join(' ') : 'done' } });
      ev('content_block_stop', { index: 0 });
      ev('message_delta', { delta: { stop_reason: ask ? 'tool_use' : 'end_turn', stop_sequence: null }, usage: { output_tokens: 3 } });
      ev('message_stop', {});
      res.end();
    });
  });
  const port = await listen(srv);
  return { port, reqs, paths, release: () => letGo(), close: () => { letGo(); return shut(srv); } };
}

/** THE REFUSING PROXY: every request off the loopback ends here — 403, the name it asked for kept; nothing in it opens a connection onward */
export async function startRefuser() {
  const asked = []; let refused = 0;
  const once = () => { let said = false; return () => { if (!said) { said = true; refused++; } }; };   // one ask ended here: the 403 written out, or its asker gone first
  const srv = http.createServer((req, res) => { asked.push(`${req.method} ${String(req.url).slice(0, 160)}`); const end = once(); res.on('finish', end); res.on('close', end); res.writeHead(403); res.end(); });
  srv.on('connect', (req, sock) => { asked.push(`CONNECT ${String(req.url).slice(0, 160)}`); const end = once(); sock.on('error', () => { }); sock.on('close', end); try { sock.end('HTTP/1.1 403 Forbidden\r\n\r\n', end); } catch { } });
  const port = await listen(srv);
  return { port, asked, refused: () => refused, close: () => shut(srv) };
}

/** the program's whole environment: nothing of this suite's own is handed on */
const programEnv = ({ home, base, proxy, more = {} }) => ({
  HOME: home, PATH: '/usr/local/bin:/usr/bin:/bin', LANG: 'C.UTF-8', TERM: 'dumb',
  ANTHROPIC_BASE_URL: base, ANTHROPIC_API_KEY: ['sk-ant-api03', 'MOCK', 'not-a-real-key-measurement-only'].join('-'),
  CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1', DISABLE_TELEMETRY: '1', DISABLE_AUTOUPDATER: '1', DISABLE_ERROR_REPORTING: '1', DISABLE_BUG_COMMAND: '1', CLAUDE_CODE_ENABLE_TELEMETRY: '0',
  CLAUDE_CODE_EMIT_SESSION_STATE_EVENTS: '1', VIBESPACE_SKIP_AGENT_HOOKS: '1',
  HTTPS_PROXY: proxy, HTTP_PROXY: proxy, https_proxy: proxy, http_proxy: proxy, NO_PROXY: '127.0.0.1,localhost', no_proxy: '127.0.0.1,localhost',
  ...more,
});

/** a small executable that runs the stand-in, one a suite (the wrapper starts a program by its path) */
export function standInProgram(dir) {
  const f = path.join(dir, 'claude');
  fs.writeFileSync(f, `#!${process.execPath}\nrequire(${S(STAND_IN)});\n`, { mode: 0o755 });
  return f;
}

/** ONE CONVERSATION behind the real wrapper. `env` = names added to the program's environment (the files switch, a stand-in's fault);
 *  `outside` = its base address is the made-up outside name, not the mock's. */
export async function converse(label, program, { env = {}, outside = false } = {}) {
  const dir = scratchDir('crw-' + label), home = path.join(dir, 'home'), work = path.join(dir, 'work');
  fs.mkdirSync(home, { recursive: true }); fs.mkdirSync(work, { recursive: true });
  const file = path.join(work, 'note.txt'); fs.writeFileSync(file, 'BEFORE\n');
  const mock = await startMock({ file }), refuser = await startRefuser();
  const wrapper = spawn(process.execPath, [path.join(REPO, 'data/bin/chat-wrapper.js'), path.join(dir, 's.buf'), path.join(dir, 's.json'), program, '--model', 'claude-sonnet-4-5'],
    { cwd: work, env: programEnv({ home, base: outside ? `http://${OUTSIDE_HOST}:9` : `http://127.0.0.1:${mock.port}`, proxy: `http://127.0.0.1:${refuser.port}`, more: env }), stdio: ['pipe', 'pipe', 'pipe'] });
  const c = { dir, wrapper }; open.add(c);
  const ad = new ClaudeCodeAdapter({ buffersDir: dir });
  const recs = []; let lb = '', err = '';
  wrapper.stdin.on('error', () => { });
  wrapper.stderr.on('data', (d) => { err = (err + d).slice(-600); });
  wrapper.stdout.setEncoding('utf8');
  wrapper.stdout.on('data', (d) => {
    lb += d; let i;
    while ((i = lb.indexOf('\n')) >= 0) {
      const l = lb.slice(0, i); lb = lb.slice(i + 1); let r; try { r = JSON.parse(l); } catch { continue; }
      recs.push(r);
      // the product answers a permission ask over stdio: the Edit the mock asked for is allowed
      if (r.type === 'control_request' && r.request && r.request.subtype === 'can_use_tool') wrapper.stdin.write(ad.formatPermissionResponse({ requestId: r.request_id, approved: true, toolInput: r.request.input }) + '\n');
    }
  });
  const stateNow = () => { const s = recs.filter((r) => r.type === 'system' && r.subtype === 'session_state_changed'); return s.length ? s[s.length - 1].state : null; };
  const results = () => recs.filter((r) => r.type === 'result').length;
  const init = () => recs.find((r) => r.type === 'system' && r.subtype === 'init') || null;
  /** the transcript's rows, as the program wrote them */
  const transcript = () => {
    const id = init() && init().session_id, root = path.join(home, '.claude', 'projects');
    let dirs = []; try { dirs = fs.readdirSync(root); } catch { }
    for (const d of dirs) { try { return fs.readFileSync(path.join(root, d, id + '.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }); } catch { } }
    return [];
  };
  return {
    recs, mock, refuser, file, work, dir,
    err: () => err, version: () => (init() || {}).claude_code_version || null,
    say: (text, id) => wrapper.stdin.write(ad.formatChatInput(text, id).stdinPayload + '\n'),
    /** the uuid the wrapper stamped on the message `id` — the one the program keeps for it */
    stamp: (id) => { const r = recs.find((x) => x.type === 'frame_stamp' && x.msg_id === id); return r ? r.cli_uuid : null; },
    /** `n` turns have ended and the program says it is idle (false at the expiry) */
    settled: (n) => until(() => results() >= n && stateNow() === 'idle', EXPIRES_MS).then(Boolean),
    results, transcript,
    said: () => marksIn(S(recs.filter((r) => r.type === 'assistant').map((r) => r.message)), 'REPLY'),
    bytes: () => { try { return fs.readFileSync(file, 'utf8'); } catch { return null; } },
    /** what the page draws from the transcript: the product's own reading of it */
    page: () => { const mm = createMessageManager('claude', 'crw-' + label); mm.convertHistory(transcript()); return mm.messages; },
    /** a request of the adapter's → the program's answer body, {error} for its error reply, null at the expiry */
    ask: async ({ line, requestId }) => {
      wrapper.stdin.write(line + '\n');
      const r = await until(() => recs.find((x) => x.type === 'control_response' && x.response && x.response.request_id === requestId), 30000);
      return !r ? null : r.response.subtype === 'error' ? { error: String(r.response.error) } : r.response.response || {};
    },
    end: async () => { await stopWrapper(wrapper); try { endRootedProcesses(dir); } catch { } await mock.close(); await refuser.close(); open.delete(c); try { fs.rmSync(dir, { recursive: true, force: true }); } catch { } },
  };
}
const WORDS = { T1: 'MARK-T1 the first ask', T2: 'MARK-T2 the second ask', T3: 'MARK-T3 the third ask', T4: 'MARK-T4 the ask after' };
const LIVE = { live: true };
/** the fence's facts of one conversation: what the program asked for off the loopback, and what the mock was asked */
const fenceOf = async (c) => { await until(() => c.refuser.refused() === c.refuser.asked.length, 5000); return { asked: [...c.refuser.asked], refused: c.refuser.refused(), paths: [...new Set(c.mock.paths)] }; };
const seen = (c) => c.page().filter((m) => m && m.role === 'user' && marksIn(S(m.content), 'MARK').length).map((m) => ({ ask: marksIn(S(m.content), 'MARK')[0], back: !!m.rewound }));
/** the press as the product makes it: the target found on the page the program's own transcript draws, the plan over it, the adapter's
 *  request. No plan ⇒ said, and nothing is sent. */
async function pressOn(c, target) {
  const plan = await until(() => { const page = c.page(), m = page.find((x) => x && x.role === 'user' && x.uuid === c.stamp(target)); const p = m && rewindPlanOf(BACKEND_CAPS.claude.checkpoints, page, m.id, LIVE); return p && p.ok ? p : null; }, 5000);
  if (!plan) return { plan: null, reply: null };
  return { plan: { target: plan.targetId, newest: plan.lastSeenUuid, words: plan.prefillText, prompts: plan.prompts }, reply: await c.ask(ClaudeCodeAdapter.rewindRequest(plan)) };
}

// ── THE SCENES (facts, no verdicts) ──────────────────────────────────────────────────────────────────────────────────────────────
/** three turns, «Rewind to here» on the second (or, `press: false`, no press), then a fourth message */
export async function rewindScene(program, { press = true, env = {} } = {}) {
  const c = await converse(press ? 'rewind' : 'no-press', program, { env });
  try {
    for (const [i, t] of ['T1', 'T2', 'T3'].entries()) { c.say(WORDS[t], 'm-' + t); if (!(await c.settled(i + 1))) return { formed: `turn ${i + 1} did not end`, err: c.err(), fence: await fenceOf(c) }; }
    const pressed = press ? await pressOn(c, 'm-T2') : null;
    if (press) await until(() => c.transcript().some((r) => r.type === 'last-prompt' && r.rewound === true), 5000);
    const rows = c.transcript();
    c.say(WORDS.T4, 'm-T4');
    const ended = await c.settled(4);
    const next = c.mock.reqs.find((r) => r.main && r.asks.includes('T4')) || null;
    const row = rows.filter((r) => r.type === 'last-prompt' && r.rewound === true).pop() || null;
    const at = (id) => rows.findIndex((r) => r.uuid === id);
    return { formed: ended ? null : 'the fourth turn did not end', err: c.err(), version: c.version(), press: pressed, stamps: { T2: c.stamp('m-T2'), T3: c.stamp('m-T3') }, next: next && { marks: next.marks, replies: next.replies },
      row, leafBeforeTarget: !!row && at(row.leafUuid) >= 0 && at(row.leafUuid) < at(c.stamp('m-T2')), page: await until(() => { const p = seen(c); return p.some((m) => m.ask === 'T4') ? p : null; }, 5000) || seen(c), fence: await fenceOf(c) };
  } finally { await c.end(); }
}
/** a press while the third turn runs (its answer is held by the mock), the turn let go on, then the same press after it */
export async function runningScene(program, { env = {} } = {}) {
  const c = await converse('running', program, { env });
  try {
    for (const [i, t] of ['T1', 'T2'].entries()) { c.say(WORDS[t], 'm-' + t); if (!(await c.settled(i + 1))) return { formed: `turn ${i + 1} did not end`, err: c.err(), fence: await fenceOf(c) }; }
    c.say(`HOLD ${WORDS.T3}`, 'm-T3');
    const held = !!(await until(() => c.mock.reqs.some((r) => r.held), EXPIRES_MS)) && !!c.stamp('m-T2') && !!c.stamp('m-T3');
    const request = () => ClaudeCodeAdapter.rewindRequest({ targetId: c.stamp('m-T2'), lastSeenUuid: c.stamp('m-T3') });
    const during = held ? await c.ask(request()) : null, resultsThen = c.results();
    c.mock.release();
    const ended = await c.settled(3);
    return { formed: !held ? 'the held turn never reached the mock, or the wrapper stamped no message' : ended ? null : 'the held turn did not end', err: c.err(), during, resultsThen, wentOn: ended && c.said().includes('T3'), after: ended ? await c.ask(request()) : null, fence: await fenceOf(c) };
  } finally { await c.end(); }
}
/** one scratch file edited by the program's own Edit in the second turn; the files request with and without `dry_run` */
export async function filesScene(program, { switched = true, env = {} } = {}) {
  const c = await converse(switched ? 'files' : 'files-off', program, { env: { ...(switched ? { [CKPT_SWITCH]: 'true' } : {}), ...env } });
  try {
    c.say(WORDS.T1, 'm-T1'); if (!(await c.settled(1))) return { formed: 'turn 1 did not end', err: c.err(), fence: await fenceOf(c) };
    const before = c.bytes();
    c.say(`EDIT-FILE ${WORDS.T2}`, 'm-T2'); const ended = await c.settled(2);
    const edited = c.bytes(), id = c.stamp('m-T2');
    if (!id) return { formed: 'the wrapper stamped no message', err: c.err(), fence: await fenceOf(c) };
    const asked = async (dryRun) => c.ask(ClaudeCodeAdapter.rewindFilesRequest(filesRequestOf(id, { dryRun })));
    const dry = await asked(true), afterDry = c.bytes(), press = await asked(false), afterPress = c.bytes();
    return { formed: ended ? null : 'the editing turn did not end', err: c.err(), file: c.file, before, edited, dry, afterDry, press, afterPress, fence: await fenceOf(c) };
  } finally { await c.end(); }
}
/** the planted outside call: the same program, its base address a made-up outside name — the refusing proxy must be asked for it */
export async function outsideScene(program, { env = {} } = {}) {   // it ends on a fact: the proxy asked, or the turn over without it
  const c = await converse('outside', program, { env, outside: true });
  try { c.say(WORDS.T1, 'm-T1'); await until(() => c.refuser.asked.some((x) => x.includes(OUTSIDE_HOST)) || c.results() > 0, 30000); return { asked: [...c.refuser.asked], atTheMock: c.mock.reqs.length, err: c.err() }; } finally { await c.end(); }
}

// ── THE JUDGES (PURE over a scene's facts: null, or what is wrong) ───────────────────────────────────────────────────────────────
const all = (...laws) => laws.find((x) => x) || null;
const same = (a, b) => S(a) === S(b);
/** the next request holds turn 1 (ask and reply) and neither turn 2 nor turn 3 */
export const judgeNext = (f) => all(f.formed, !f.next && 'no request carried the fourth message',
  f.next && !same(f.next.marks, ['T1', 'T4']) && `the request after the rewind holds the asks ${S(f.next && f.next.marks)}, not T1 and T4 alone`,
  f.next && !same(f.next.replies, ['T1']) && `the request after the rewind holds the replies ${S(f.next && f.next.replies)}, not T1's alone`);
/** the fields of a rewind's «done» answer the product stands on */
const NEEDED = Object.freeze(['rewound', 'targetMessageUuid', 'prefillText', 'precedingAssistantUuid']);
/** the answer: every field the normalizer reads, by its name; the target and its words back; read as «done» by the product */
export function judgeAnswer(press) {
  if (!press || !press.plan) return 'the product made no plan for the press';
  const r = press.reply; if (!r) return 'the program gave no answer';
  const lost = NEEDED.filter((k) => !(k in r)), a = rewindAnswerOf('message', r);
  return all(!a.ok && `the product reads the answer as refused (${a.reason}${a.text ? ', ' + a.text : ''})`, lost.length && `the answer has no ${lost.join(', ')} (it has ${Object.keys(r).join(', ')})`,
    a.targetUuid !== press.plan.target && 'the answer names another message than the target', a.prefillText !== press.plan.words && `the words given back are ${S(a.prefillText)}, not the message's own`);
}
/** the transcript's row: explicit, `rewound`, its leaf a record before the target */
export const judgeRow = (f) => all(f.formed, !f.row && 'the transcript gained no last-prompt row with rewound', f.row && f.row.explicit !== true && 'the row is not explicit', f.row && !f.leafBeforeTarget && 'the row\'s leaf is no record before the target');
/** the page a reload draws from that transcript */
export const judgePage = (f) => all(f.formed, !same(f.page, [{ ask: 'T1', back: false }, { ask: 'T2', back: true }, { ask: 'T3', back: true }, { ask: 'T4', back: false }]) && `the page draws ${S(f.page)}`);
/** pressed while a turn runs: refused by its name, nothing ended, the turn goes on */
export const judgeRunning = (f) => { const a = f.during ? rewindAnswerOf('message', f.during) : null; return all(f.formed, !a && 'the press during the turn got no answer', a && a.ok && 'the press during the turn was done', a && a.reason !== 'turn_running' && `refused as ${a && a.reason}, not turn_running`, f.resultsThen !== 2 && 'the running turn had ended by then', !f.wentOn && 'the turn did not go on to its reply'); };
export const judgeAfterTurn = (f) => { const a = f.after ? rewindAnswerOf('message', f.after) : null; return all(f.formed, !(a && a.ok) && `the same press after the turn was not done (${S(f.after)})`); };
const editedFirst = (f) => all(f.formed, f.before !== 'BEFORE\n' && 'the scratch file was not as written', f.edited !== 'AFTER\n' && `the program's Edit did not land (${S(f.edited)})`);
export function judgeDryRun(f) { const a = filesAnswerOf(f.dry, { dryRun: true }); return all(editedFirst(f), !a.ok && `the dry run was refused (${a.reason}: ${a.text})`, !a.filesKnown && 'the dry run\'s list of files is absent or no list of paths', !same(a.files, [f.file]) && `the dry run names ${a.files.length} file(s), not the one edited`, f.afterDry !== f.edited && 'the dry run changed the file'); }
export function judgePress(f) { const a = filesAnswerOf(f.press, { dryRun: false }); return all(editedFirst(f), !a.ok && `the press was refused (${a.reason}: ${a.text})`, f.afterPress !== f.before && `after the press the file holds ${S(f.afterPress)}`); }
/** without the switch: the program's own words, and the bytes as the Edit left them */
export const judgeSwitchOff = (f) => all(editedFirst(f), ...[['dry run', f.dry], ['press', f.press]].map(([w, r]) => (!r || r.error !== CLI_WORDS['checkpoints-off']) && `without the switch the ${w} answered ${S(r)}`), f.afterPress !== f.edited && 'without the switch the file moved');
/** THE FENCE over every scene: nothing asked for off the loopback but what the proxy refused — `quiet` (the stand-in): nothing asked at all */
export function judgeFence(scenes, { quiet = false } = {}) { const f = scenes.map((x) => x.fence).filter(Boolean), asked = f.flatMap((x) => x.asked), refused = f.reduce((n, x) => n + x.refused, 0); return all(f.length !== scenes.length && 'a scene has no fence facts', refused !== asked.length && `${asked.length} request(s) off the loopback, ${refused} refused`, quiet && asked.length && `asked for ${S([...new Set(asked)])}`); }
export const judgeOutside = (f) => all(f.formed, !(f.asked || []).some((x) => x.includes(OUTSIDE_HOST)) && 'the refusing proxy was never asked for the planted outside name: this program does not go through it, so the fence proves nothing', f.atTheMock > 0 && 'the planted outside call reached the mock');

// ── THE LEGS, in one order for both suites ───────────────────────────────────────────────────────────────────────────────────────
export const LEG_COUNT = 13;
/** every leg over `program` → the facts (the recording is made of them). `ok(condition, name, detail)` = the suite's own check */
export async function runLegs({ ok, program, log = console.log }) {
  const leg = (wrong, name, detail) => ok(wrong === null, name, wrong === null ? undefined : { wrong, ...detail });
  const whole = (scene) => scene.catch((e) => ({ formed: `the scene threw: ${String(e && e.message).slice(0, 200)}` }));   // a scene that throws reads red leg by leg, never as a crash of the one run
  const R = await whole(rewindScene(program)), brief = { press: R.press, next: R.next, err: R.err };
  leg(judgeNext(R), '① after «Rewind to here» on the second message the next request holds turn 1 and neither turn 2 nor turn 3', brief);
  leg(judgeAnswer(R.press), '② the answer has the fields the normalizer reads: done, the target, its words back', brief);
  leg(judgeRow(R), '③ the transcript gained its row: last-prompt, explicit, rewound, its leaf a record before the target', { row: R.row, err: R.err });
  leg(judgePage(R), '④ the page a reload draws from that transcript: messages 2 and 3 taken back, 1 and the later one standing', { page: R.page });
  const N = await whole(rewindScene(program, { press: false }));
  ok(!N.formed && !!N.next && N.next.marks.includes('T2') && N.next.marks.includes('T3') && !N.row && judgeNext(N) !== null, '① RED: the same scene with no press — the next request still holds turns 2 and 3, and the judge says so', { next: N.next, row: N.row, formed: N.formed, err: N.err });
  const renamed = NEEDED.map((k) => { const { [k]: v, ...rest } = (R.press && R.press.reply) || {}; return judgeAnswer({ ...R.press, reply: { ...rest, [k + 'X']: v } }); });
  ok(!!(R.press && R.press.reply) && renamed.every((w) => w !== null), '② RED: the same answer with one of its four fields renamed is refused by the judge, each of the four', { renamed });
  const T = await whole(runningScene(program)), told = { during: T.during, after: T.after, formed: T.formed, err: T.err };
  leg(judgeRunning(T), '⑤ pressed while a turn runs: refused as turn_running, and the turn goes on to its reply', told);
  leg(judgeAfterTurn(T), '⑤ RED: the same press once the turn has ended is done — the refusal was the running turn\'s', told);
  const F = await whole(filesScene(program)), O = await whole(filesScene(program, { switched: false }));
  leg(judgeDryRun(F), '⑥ files, the switch on: the dry run names the edited file and changes nothing', { dry: F.dry, afterDry: F.afterDry, err: F.err });
  leg(judgePress(F), '⑥ files, the switch on: the press puts its bytes back', { press: F.press, afterPress: F.afterPress, err: F.err });
  leg(judgeSwitchOff(O), '⑥ RED: without the switch the program says «File rewinding is not enabled.» and the file stays as edited', { dry: O.dry, press: O.press, err: O.err });
  const scenes = [R, N, T, F, O], asked = [...new Set(scenes.flatMap((x) => (x.fence ? x.fence.asked : [])))];
  log(`  · asked for off the loopback, each refused at the proxy: ${asked.length ? S(asked) : 'nothing'} · asked of the mock: ${S([...new Set(scenes.flatMap((x) => (x.fence ? x.fence.paths : [])))])}`);
  leg(judgeFence(scenes), '⑦ the fence: every request off the loopback was refused at the proxy', { asked });
  const P = await whole(outsideScene(program));
  leg(judgeOutside(P), '⑦ RED: a planted outside address is caught — the refusing proxy was asked for it by name, the mock was not', P);
  return { R, N, T, F, O, P };
}

// ── THE RECORDING ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, TIME = /\d{4}-\d\d-\d\dT[\d:.]+Z/g;
/** ids, paths and times replaced by names: a recording says a shape and its words, nothing of the machine it was made on */
export function named(value, names = {}) {
  const one = (s) => { for (const [from, to] of Object.entries(names)) if (from) s = s.split(from).join(to); return s.replace(UUID, '<uuid>').replace(TIME, '<time>'); };
  return typeof value === 'string' ? one(value) : Array.isArray(value) ? value.map((v) => named(v, names)) : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, named(v, names)])) : value;
}
/** the run as it is kept: scripts/fixtures/claude-cli/<version>-rewind-run.json (the fenced suite PRINTS it; a person puts it there) */
export function recordingOf({ R, T, F, O, P }, { programSha256 = null } = {}) {
  const who = { [R.stamps && R.stamps.T2]: '<message 2>', [R.stamps && R.stamps.T3]: '<message 3>', [R.press && R.press.reply && R.press.reply.precedingAssistantUuid]: '<the reply before message 2>', [F.file]: '<the edited file>' };
  for (const k of ['undefined', 'null']) delete who[k];
  return named({
    _note: 'RECORDED by scripts/test-claude-rewind-cli.mjs in its fence (a loopback mock, a made-up key) — never edited by hand; ids, paths and times replaced by names.',
    cli: R.version, programSha256,
    rewind: { reply: R.press && R.press.reply, row: R.row, nextRequest: R.next }, whileRunning: T.during, afterTheTurn: T.after && Object.keys(T.after),
    files: { dryRun: F.dry, press: F.press }, filesWithoutTheSwitch: { dryRun: O.dry, press: O.press },
    askedOffTheLoopback: [...new Set([R, T, F, O].flatMap((x) => (x.fence ? x.fence.asked : [])))], outsideCaught: judgeOutside(P) === null,
  }, who);
}
