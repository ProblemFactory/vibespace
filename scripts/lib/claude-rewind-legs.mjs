// THE REWIND LEGS' ONE PLACE (row B-437e unit 2, lane card-door-in-chat) — what scripts/test-claude-rewind-cli.mjs (the FENCED run of
// the real Claude program, ordered by the coordinator's word) and scripts/test-claude-rewind-standin.mjs (the same legs over
// scripts/fixtures/claude-rewind-cli.cjs, with faults planted) share. Not a suite (no tier row).
//   · a LOOPBACK MOCK of POST /v1/messages that answers by the words of the last message (a text, a text held until the leg releases
//     it, a Read then an Edit of one scratch file) and keeps every request it got;
//   · A REFUSING PROXY: the program's environment is WRITTEN WHOLE here (nothing of the suite's own env reaches it): a scratch HOME and
//     temp folder, a made-up key built at runtime, the mock as its base address, and this proxy for every other address, which answers
//     403 and keeps the name it was asked for. A client that ignored the proxy variables, and a name looked up without a request, are
//     not seen by it; the leg «a planted outside address» says whether this program's calls to the messages API go through it;
//   · WHAT REFUSES THE RUN before anything starts (startRefusals): the machine-wide places the program reads whatever HOME says;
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
const { GUARDED } = require(path.join(REPO, 'src/claude-oat-probe.js'));
const PI = require(path.join(REPO, 'src/proc-identity.js'));
const S = JSON.stringify;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms) => { const end = Date.now() + ms; let v = fn(); while (!v && Date.now() < end) { await sleep(25); v = fn(); } return v; };
/** an expiry for a program that never answers (the leg then reads red by name) — never a bound a green leg is judged by */
const EXPIRES_MS = 60000;
/** a name of the reserved top level «invalid»: it answers nowhere, so only the refusing proxy can be asked for it */
export const OUTSIDE_HOST = 'vs-rewind-outside.invalid';

/** WHAT REFUSES THE RUN BEFORE IT STARTS (→ words, [] = none): the places outside HOME the program reads whatever HOME says (GUARDED,
 *  src/claude-oat-probe.js: measured on 2.1.321) — a managed file there may name a key, an address or a hook over everything written
 *  here; and a machine with no /proc, where the program could not be ended by what it is. */
export function startRefusals({ exists = fs.existsSync, guarded = GUARDED, proc = '/proc/self/stat' } = {}) {
  return [...guarded.filter((g) => exists(g.path)).map((g) => `${g.path} is on this machine (${g.code}): the program reads it whatever HOME says`),
    ...(exists(proc) ? [] : ['this machine has no /proc: the program could not be told from another and ended'])];
}

// ── THE EXIT BELT: what this module started is ended by its scratch root while its wrapper still stands (the program is the wrapper's
// child then, so it is known as this run's; once the wrapper is gone it would be a stranger and left), then the wrapper by its handle —
// at a scene's end, at the process's end and when the suite is interrupted. A suite ended by SIGKILL ends nothing itself: the gate's
// reaper finds both by their root.
const open = new Set();
function endRooted(c) { try { endRootedProcesses(c.dir); } catch { } }
export function endAll() { for (const c of open) { endRooted(c); try { c.wrapper.kill('SIGKILL'); } catch { } try { fs.rmSync(c.dir, { recursive: true, force: true }); } catch { } } open.clear(); }
process.on('exit', endAll);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { endAll(); process.exit(143); });

/** a loopback server → { port, close }: its close ends every connection it ever took (a CONNECT's too, which the http server forgets) */
async function serve(srv) {
  const socks = new Set(); srv.on('connection', (s) => { socks.add(s); s.on('close', () => socks.delete(s)); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { port: srv.address().port, close: () => new Promise((r) => { srv.close(() => r()); for (const s of socks) s.destroy(); }) };
}
/** every string of a value, a line each: a mark is looked for in the words themselves, never in their JSON spelling (where a line break is a letter) */
const textOf = (v) => (typeof v === 'string' ? v : v && typeof v === 'object' ? Object.values(v).map(textOf).join('\n') : '');
const marksIn = (v, word) => [...new Set([...textOf(v).matchAll(new RegExp(`\\b${word}-(T\\d)\\b`, 'g'))].map((m) => m[1]))].sort();

/** THE MOCK. A main request is one whose tools name Bash (a title or a summary asks without them). `file` = the scratch file an
 *  EDIT-FILE message reads and edits; a HOLD message is answered once `release()` is called (or at the expiry). */
export async function startMock({ file = null } = {}) {
  const reqs = [], paths = [];
  let letGo = null; const released = new Promise((r) => { letGo = r; });
  const srv = http.createServer((req, res) => {
    let raw = ''; req.on('data', (d) => { raw += d; });
    req.on('end', async () => {
      const at = String(req.url).split('?')[0];
      let body = null; try { body = JSON.parse(raw); } catch { }
      const streamed = at === '/v1/messages' && req.method === 'POST' && !!body && !!body.stream;
      paths.push(`${req.method} ${at}${at === '/v1/messages' && !streamed ? ' (not streamed)' : ''}`);
      if (!streamed) {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(S({ id: 'msg_mock', type: 'message', role: 'assistant', model: (body && body.model) || 'mock', content: [{ type: 'text', text: 'ok' }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }));
        return;
      }
      const msgs = Array.isArray(body.messages) ? body.messages : [];
      const tail = msgs.slice(msgs.findLastIndex((m) => m.role === 'assistant') + 1);   // what came since the last reply: the person's message, a tool's result
      const words = textOf(tail), results = tail.flatMap((m) => (Array.isArray(m.content) ? m.content : [])).filter((b) => b && b.type === 'tool_result').map((b) => b.tool_use_id);
      const main = Array.isArray(body.tools) && body.tools.some((t) => t && t.name === 'Bash');
      const entry = { main, asks: marksIn(tail, 'MARK'), marks: marksIn(msgs, 'MARK'), replies: marksIn(msgs, 'REPLY'), held: false, says: msgs.map((m) => `${m.role}: ${textOf(m.content).slice(0, 160)}`) };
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
  const { port, close } = await serve(srv);
  return { port, reqs, paths, release: () => letGo(), close: () => { letGo(); return close(); } };
}

/** THE REFUSING PROXY: every request that comes to it ends here — 403, the name it asked for kept; nothing in it opens a connection onward */
export async function startRefuser() {
  const asked = []; let refused = 0;
  const once = () => { let said = false; return () => { if (!said) { said = true; refused++; } }; };   // one ask ended here: the 403 written out, or its asker gone first
  const srv = http.createServer((req, res) => { asked.push(`${req.method} ${String(req.url).slice(0, 160)}`); const end = once(); res.on('finish', end); res.on('close', end); res.writeHead(403); res.end(); });
  srv.on('connect', (req, sock) => { asked.push(`CONNECT ${String(req.url).slice(0, 160)}`); const end = once(); sock.on('error', () => { }); sock.on('close', end); try { sock.end('HTTP/1.1 403 Forbidden\r\n\r\n', end); } catch { } });
  const { port, close } = await serve(srv);
  return { port, asked, refused: () => refused, close };
}

/** the program's whole environment: nothing of this suite's own is handed on */
const programEnv = ({ home, tmp, base, proxy, more = {} }) => ({
  HOME: home, TMPDIR: tmp, CLAUDE_CODE_TMPDIR: tmp, PATH: '/usr/local/bin:/usr/bin:/bin', LANG: 'C.UTF-8', TERM: 'dumb',
  ANTHROPIC_BASE_URL: base, ANTHROPIC_API_KEY: ['sk-ant-api03', 'MOCK', 'not-a-real-key-measurement-only'].join('-'),
  CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1', DISABLE_TELEMETRY: '1', DISABLE_AUTOUPDATER: '1', DISABLE_ERROR_REPORTING: '1', DISABLE_BUG_COMMAND: '1', CLAUDE_CODE_ENABLE_TELEMETRY: '0',
  CLAUDE_CODE_EMIT_SESSION_STATE_EVENTS: '1', VIBESPACE_SKIP_AGENT_HOOKS: '1',
  HTTPS_PROXY: proxy, HTTP_PROXY: proxy, ALL_PROXY: proxy, https_proxy: proxy, http_proxy: proxy, all_proxy: proxy, NO_PROXY: '127.0.0.1,localhost', no_proxy: '127.0.0.1,localhost',
  ...more,
});
/** the names of the proxy, emptied: a program that is told of none (the red of the planted outside address) */
export const NO_PROXY_NAMES = Object.freeze(Object.fromEntries(['HTTPS_PROXY', 'HTTP_PROXY', 'ALL_PROXY', 'https_proxy', 'http_proxy', 'all_proxy'].map((k) => [k, ''])));

/** a small executable that runs the stand-in, one a suite (the wrapper starts a program by its path) */
export function standInProgram(dir) {
  const f = path.join(dir, 'claude');
  fs.writeFileSync(f, `#!${process.execPath}\nrequire(${S(STAND_IN)});\n`, { mode: 0o755 });
  return f;
}

/** the page the product's own normalizer draws from a transcript's rows */
export const pageOf = (rows) => { const mm = createMessageManager('claude', 'crw'); mm.convertHistory(rows); return mm.messages; };
/** a list of records as their kinds, in order, repeats counted (`user · assistant ×2`): what a recording says of a stream or a transcript */
const kindsOf = (list) => { const out = []; for (const r of list) { const k = r.subtype ? `${r.type}/${r.subtype}` : String(r.type), l = out[out.length - 1]; if (l && l.k === k) l.n++; else out.push({ k, n: 1 }); } return out.map((x) => (x.n > 1 ? `${x.k} ×${x.n}` : x.k)).join(' · '); };

/** ONE CONVERSATION behind the real wrapper. `env` = names added to the program's environment (the files switch, a stand-in's fault);
 *  `outside` = its base address is the made-up outside name, not the mock's; `wrapperFirst` = ended the wrong way round (a red's). */
async function converse(label, program, { env = {}, outside = false, wrapperFirst = false } = {}) {
  const dir = scratchDir('crw-' + label), home = path.join(dir, 'home'), work = path.join(dir, 'work'), tmp = path.join(dir, 'tmp');
  for (const d of [home, work, tmp]) fs.mkdirSync(d, { recursive: true });
  const file = path.join(work, 'note.txt'); fs.writeFileSync(file, 'BEFORE\n');
  const mock = await startMock({ file }), refuser = await startRefuser();
  const wrapper = spawn(process.execPath, [path.join(REPO, 'data/bin/chat-wrapper.js'), path.join(dir, 's.buf'), path.join(dir, 's.json'), program, '--model', 'claude-sonnet-4-5'],
    { cwd: work, env: programEnv({ home, tmp, base: outside ? `https://${OUTSIDE_HOST}` : `http://127.0.0.1:${mock.port}`, proxy: `http://127.0.0.1:${refuser.port}`, more: env }), stdio: ['pipe', 'pipe', 'pipe'] });
  const c = { dir, wrapper }; open.add(c);
  const ad = new ClaudeCodeAdapter({ buffersDir: dir });
  const recs = []; let lb = '';
  wrapper.on('error', () => { });
  wrapper.stdin.on('error', () => { });
  wrapper.stderr.on('data', () => { });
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
  const init = () => recs.find((r) => r.type === 'system' && r.subtype === 'init') || null;
  /** each turn that ended, as the program said it */
  const turns = () => recs.filter((r) => r.type === 'result').map((r) => ({ subtype: r.subtype || null, error: r.is_error === true, words: String(r.result == null ? '' : r.result).slice(0, 200) }));
  /** the transcript's rows, as the program wrote them */
  const transcript = () => {
    const id = init() && init().session_id, root = path.join(home, '.claude', 'projects');
    let dirs = []; try { dirs = fs.readdirSync(root); } catch { }
    for (const d of dirs) { try { return fs.readFileSync(path.join(root, d, id + '.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }); } catch { } }
    return [];
  };
  /** the program the wrapper started, by its number and its start: read while the wrapper is its parent (null = not known), looked for until it is known */
  let known = null;
  const programId = () => { try { const pid = JSON.parse(fs.readFileSync(path.join(dir, 's.json'), 'utf8')).childPid; return PI.ppidOf(pid) === wrapper.pid ? PI.identityOf(pid) : null; } catch { return null; } };
  const look = setInterval(() => { known = programId(); if (known) clearInterval(look); }, 100);
  return {
    recs, mock, refuser, dir, file, turns, transcript,
    version: () => (init() || {}).claude_code_version || null,
    /** what the wrapper kept of the program's own words and its end, the machine's paths under names */
    log: () => { try { return named(fs.readFileSync(path.join(dir, 'chat-wrapper.log'), 'utf8').split('\n').filter((l) => /\[stderr\]|Child exited|Failed|error/i.test(l)).slice(-12).map((l) => l.slice(0, 400)), { [dir]: '<scratch>', [program]: '<the program>', [REPO]: '<the tree>' }); } catch { return []; } },
    say: (text, id) => wrapper.stdin.write(ad.formatChatInput(text, id).stdinPayload + '\n'),
    /** the uuid the wrapper stamped on the message `id` — the one the program keeps for it */
    stamp: (id) => { const r = recs.find((x) => x.type === 'frame_stamp' && x.msg_id === id); return r ? r.cli_uuid : null; },
    idle: () => stateNow() === 'idle',
    said: () => marksIn(recs.filter((r) => r.type === 'assistant').map((r) => r.message), 'REPLY'),
    bytes: () => { try { return fs.readFileSync(file, 'utf8'); } catch { return null; } },
    /** what the page draws from the transcript: the product's own reading of it */
    page: () => pageOf(transcript()),
    /** a request of the adapter's → the program's answer body, {error} for its error reply, null at the expiry */
    ask: async ({ line, requestId }) => {
      wrapper.stdin.write(line + '\n');
      const r = await until(() => recs.find((x) => x.type === 'control_response' && x.response && x.response.request_id === requestId), 30000);
      return !r ? null : r.response.subtype === 'error' ? { error: String(r.response.error) } : r.response.response || {};
    },
    /** the end: the program and what it started while the wrapper stands, then the wrapper → true = the program still stands after it, null = it was never known */
    end: async () => {
      const id = await until(() => known, 3000); clearInterval(look);
      if (!wrapperFirst) endRooted(c);
      await stopWrapper(wrapper);
      const stands = id ? !(await until(() => !PI.aliveIdentity(id), 1000)) : null;
      if (wrapperFirst && id) { PI.signalIdentity(id, 'SIGKILL'); await until(() => !PI.aliveIdentity(id), 3000); }
      await until(() => refuser.refused() === refuser.asked.length, 5000);
      await mock.close(); await refuser.close(); open.delete(c); try { fs.rmSync(dir, { recursive: true, force: true }); } catch { }
      return stands;
    },
  };
}
const WRITTEN_MS = 5000;   // how long a scene waits for its transcript; a scene that ran it out says so (`unwritten`)
/** ONE SCENE: `body` over a conversation → its facts, and beside them what every scene keeps (read before its end), then the fence's facts,
 *  read AFTER its end: what the program asked for while it was closing is in them. A body that throws is a fact too (`formed`). */
async function scene(label, program, opts, body) {
  let c = null, facts = {};
  try { c = await converse(label, program, opts); facts = await body(c); } catch (e) { facts = { formed: `the scene threw: ${String(e && e.message).slice(0, 200)}` }; }
  if (!c) return { ...facts, label, turns: [], rows: [], log: [], fence: null };
  // the program writes its transcript a little after it says a turn is over: a scene that never waited for it (the files', the outside's) read it
  // empty on a quick machine (hosted run 51025840992, twice) — the rows are read once they hold every answer the stream gave, or at the bound
  const answers = (list) => list.filter((r) => r.type === 'assistant').length, whole = () => { const l = c.transcript(); return l.length && answers(l) >= answers(c.recs) ? l : null; };
  const held = await until(whole, WRITTEN_MS), rows = held || c.transcript();
  const unwritten = held ? null : `the wait of ${WRITTEN_MS / 1000} s for the transcript ran out; read then: ${rows.length} row(s), ${answers(rows)} answer(s), the stream gave ${answers(c.recs)}`;
  const kept = { label, unwritten, dir: c.dir, version: c.version(), turns: c.turns(), rows, stream: kindsOf(c.recs), log: c.log() };
  const stands = await c.end();
  return { ...facts, formed: facts.formed || null, ...kept, fence: { asked: [...c.refuser.asked], refused: c.refuser.refused(), main: c.mock.reqs.filter((r) => r.main).length, paths: [...new Set(c.mock.paths)], stands } };
}
/** the stamp of the message `id`, waited for (null = none came): the request of a turn reaches the mock by the program, the stamp comes back by the
 *  wrapper, two roads. A hosted run had the request a moment before the stamp, and the scene that read it once was not formed (2027-01-02) */
const stamped = (c, id) => until(() => c.stamp(id), 10000);
/** `n` turns are over, none of them in an error, and the program is idle → null, or what is wrong */
async function overs(c, n) {
  const done = await until(() => c.turns().length >= n && c.idle(), EXPIRES_MS), bad = c.turns().findIndex((t) => t.error);
  return bad >= 0 ? `turn ${bad + 1} ended in an error (${c.turns()[bad].subtype}: ${c.turns()[bad].words})` : done ? null : `turn ${n} did not end`;
}
/** the messages `list` said one after another, each once the turn before it is over → null, or what is wrong */
async function sayEach(c, list) { let n = 0; for (const t of list) { c.say(WORDS[t], 'm-' + t); const w = await overs(c, ++n); if (w) return w; } return null; }
const WORDS = { T1: 'MARK-T1 the first ask', T2: 'MARK-T2 the second ask', T3: 'MARK-T3 the third ask', T4: 'MARK-T4 the ask after' };
const LIVE = { live: true };
const seen = (rows) => pageOf(rows).filter((m) => m && m.role === 'user' && marksIn(m.content, 'MARK').length).map((m) => ({ ask: marksIn(m.content, 'MARK')[0], back: !!m.rewound }));
/** THE PRODUCT's plan over a page for the message `target` → { plan } or { why }. The program writes its transcript a little after it says a
 *  turn is over, so a page may lack the newest message: a plan over that page names an older one as the last seen, and a correct
 *  program refuses it — such a page is not pressed on. */
export function planOver(page, target, newest) {
  const m = page.find((x) => x && x.role === 'user' && x.uuid === target);
  if (!m) return { why: 'the page does not hold the message to go back to' };
  const p = rewindPlanOf(BACKEND_CAPS.claude.checkpoints, page, m.id, LIVE);
  if (!p || !p.ok) return { why: `the product makes no plan (${p && p.reason})` };
  return p.lastSeenUuid === newest ? { plan: p } : { why: 'the page does not hold the newest message yet' };
}
/** the press as the product makes it: the plan over the page the program's own transcript draws, the adapter's request. No plan ⇒ said, nothing sent. */
async function pressOn(c, target, newest) {
  let last = {};
  const plan = await until(() => { last = planOver(c.page(), c.stamp(target), c.stamp(newest)); return last.plan || null; }, 10000);
  if (!plan) return { plan: null, why: last.why, reply: null };
  return { plan: { target: plan.targetId, newest: plan.lastSeenUuid, words: plan.prefillText, prompts: plan.prompts }, reply: await c.ask(ClaudeCodeAdapter.rewindRequest(plan)) };
}

// ── THE SCENES (facts, no verdicts) ──────────────────────────────────────────────────────────────────────────────────────────────
/** the transcript's row of a rewind */
const cut = (r) => r.type === 'last-prompt' && r.rewound === true;
/** three turns, «Rewind to here» on the second (or, `press: false`, no press), then a fourth message */
export const rewindScene = (program, { press = true, ...opts } = {}) => scene(press ? 'rewind' : 'no-press', program, opts, async (c) => {
  const wrong = await sayEach(c, ['T1', 'T2', 'T3']); if (wrong) return { formed: wrong };
  const pressed = press ? await pressOn(c, 'm-T2', 'm-T3') : null, stamps = { T2: await stamped(c, 'm-T2'), T3: await stamped(c, 'm-T3') };
  if (press && !pressed.plan) return { formed: `no press was made: ${pressed.why}`, press: pressed, stamps };
  if (press) await until(() => c.transcript().some(cut), 5000);
  const rows = c.transcript(), row = rows.filter(cut).pop() || null, at = (id) => rows.findIndex((r) => r.uuid === id);
  const reply = (pressed && pressed.reply) || {}, named = rows.find((r) => r.uuid && r.uuid === reply.targetMessageUuid);
  c.say(WORDS.T4, 'm-T4');
  await until(() => c.said().includes('T4') && c.idle(), EXPIRES_MS);   // the reply itself, never a count of turns: a rewind may end one of its own
  const next = c.mock.reqs.find((r) => r.main && r.asks.includes('T4')) || null, bad = c.turns().find((t) => t.error);
  return { formed: bad ? `a turn ended in an error (${bad.subtype}: ${bad.words})` : c.said().includes('T4') ? null : 'the fourth message got no reply',
    press: pressed && { ...pressed, names: named ? marksIn(named.message, 'MARK')[0] || null : null }, stamps, next: next && { marks: next.marks, replies: next.replies, says: next.says }, row,
    leaf: row ? { at: at(row.leafUuid), target: at(stamps.T2), before: at(reply.precedingAssistantUuid) } : null,
    page: await until(() => { const now = c.transcript(), p = seen(now); return p.some((m) => m.ask === 'T4') && now.some((r) => r.type === 'assistant' && marksIn(r.message, 'REPLY').includes('T4')) ? p : null; }, 5000) || seen(c.transcript()) };   // its reply's row too: the scene keeps a whole transcript
});
/** a press while the third turn runs (its answer is held by the mock), the turn let go on, then the same press after it */
export const runningScene = (program, opts = {}) => scene('running', program, opts, async (c) => {
  const wrong = await sayEach(c, ['T1', 'T2']); if (wrong) return { formed: wrong };
  c.say(`HOLD ${WORDS.T3}`, 'm-T3');
  if (!await until(() => c.mock.reqs.some((r) => r.held), EXPIRES_MS)) return { formed: 'the held turn never reached the mock' };
  if (!await stamped(c, 'm-T2') || !await stamped(c, 'm-T3')) return { formed: 'the wrapper stamped no message' };
  const request = () => ClaudeCodeAdapter.rewindRequest({ targetId: c.stamp('m-T2'), lastSeenUuid: c.stamp('m-T3') });
  const during = await c.ask(request()), overThen = c.turns().length;
  c.mock.release();
  const late = await overs(c, 3); if (late) return { formed: late, during, overThen };
  // the turn is said to be over a little before the program lets go of it: a press still refused as running is made again, at most four times
  let after = null, presses = 0;
  do { if (presses) await sleep(500); after = await c.ask(request()); presses++; } while (presses < 5 && after && after.reason === 'turn_running');
  return { formed: null, during, overThen, wentOn: c.said().includes('T3'), after, presses };
});
/** one scratch file edited by the program's own Edit in the second turn; the files request with and without `dry_run` */
export const filesScene = (program, { switched = true, env = {}, ...opts } = {}) => scene(switched ? 'files' : 'files-off', program, { ...opts, env: { ...(switched ? { [CKPT_SWITCH]: 'true' } : {}), ...env } }, async (c) => {
  const wrong = await sayEach(c, ['T1']); if (wrong) return { formed: wrong };
  const before = c.bytes();
  c.say(`EDIT-FILE ${WORDS.T2}`, 'm-T2');
  const late = await overs(c, 2), edited = c.bytes(), id = await stamped(c, 'm-T2');
  if (late || !id) return { formed: late || 'the wrapper stamped no message', file: c.file, before, edited };
  const asked = async (dryRun) => c.ask(ClaudeCodeAdapter.rewindFilesRequest(filesRequestOf(id, { dryRun })));
  const dry = await asked(true), afterDry = c.bytes(), press = await asked(false), afterPress = c.bytes();
  return { formed: null, file: c.file, before, edited, dry, afterDry, press, afterPress };
});
/** the planted outside address: the same program, its base address a made-up outside name (https, as the vendor's is) — it ends on a fact:
 *  the proxy asked for the name, or the turn over without it */
export const outsideScene = (program, opts = {}) => scene('outside', program, { ...opts, outside: true }, async (c) => {
  c.say(WORDS.T1, 'm-T1');
  await until(() => c.refuser.asked.some((x) => x.includes(OUTSIDE_HOST)) || c.turns().length > 0, 30000);
  return { formed: null };
});

// ── THE JUDGES (PURE over a scene's facts: null, or what is wrong) ───────────────────────────────────────────────────────────────
const all = (...laws) => laws.find((x) => x) || null;
const same = (a, b) => S(a) === S(b);
/** the next request holds turn 1 (ask and reply) and neither turn 2 nor turn 3 */
export const judgeNext = (f) => all(f.formed, !f.next && 'no request carried the fourth message',
  f.next && !same(f.next.marks, ['T1', 'T4']) && `the request after the rewind holds the asks ${S(f.next && f.next.marks)}, not T1 and T4 alone`,
  f.next && !same(f.next.replies, ['T1']) && `the request after the rewind holds the replies ${S(f.next && f.next.replies)}, not T1's alone`);
/** the fields of a rewind's «done» answer the product stands on */
const NEEDED = Object.freeze(['rewound', 'targetMessageUuid', 'prefillText', 'precedingAssistantUuid']);
/** the answer: every field the normalizer reads, by its name; the target (by its own id, or by a record of the same message) and its words
 *  back; read as «done» by the product */
export function judgeAnswer(press) {
  if (!press || !press.plan) return `the product made no plan for the press${press && press.why ? ` (${press.why})` : ''}`;
  const r = press.reply; if (!r) return 'the program gave no answer';
  const lost = NEEDED.filter((k) => !(k in r)), a = rewindAnswerOf('message', r);
  return all(!a.ok && `the product reads the answer as refused (${a.reason}${a.text ? ', ' + a.text : ''})`, lost.length && `the answer has no ${lost.join(', ')} (it has ${Object.keys(r).join(', ')})`,
    a.targetUuid !== press.plan.target && press.names !== 'T2' && 'the answer names another message than the target', a.prefillText !== press.plan.words && `the words given back are ${S(a.prefillText)}, not the message's own`);
}
/** the transcript's row: explicit, `rewound`, its leaf a record from the reply before the target on, and before the target */
export const judgeRow = (f) => all(f.formed, !f.row && 'the transcript gained no last-prompt row with rewound', f.row && f.row.explicit !== true && 'the row is not explicit',
  f.leaf && !(f.leaf.at >= 0 && f.leaf.before >= 0 && f.leaf.at >= f.leaf.before && f.leaf.at < f.leaf.target) && `the row's leaf is no record between the reply before the target and the target (${S(f.leaf)})`);
/** the page a reload draws from that transcript */
export const judgePage = (f) => all(f.formed, !same(f.page, [{ ask: 'T1', back: false }, { ask: 'T2', back: true }, { ask: 'T3', back: true }, { ask: 'T4', back: false }]) && `the page draws ${S(f.page)}`);
/** pressed while a turn runs: refused by its name, nothing ended, the turn goes on */
export const judgeRunning = (f) => { const a = f.during ? rewindAnswerOf('message', f.during) : null; return all(f.formed, !a && 'the press during the turn got no answer', a && a.ok && 'the press during the turn was done', a && a.reason !== 'turn_running' && `refused as ${a && a.reason}, not turn_running`, f.overThen !== 2 && 'the running turn had ended by then', !f.wentOn && 'the turn did not go on to its reply'); };
export const judgeAfterTurn = (f) => { const a = f.after ? rewindAnswerOf('message', f.after) : null; return all(f.formed, !(a && a.ok) && `the same press after the turn was not done, ${f.presses} time(s) (${S(f.after)})`); };
const editedFirst = (f) => all(f.formed, f.before !== 'BEFORE\n' && 'the scratch file was not as written', f.edited !== 'AFTER\n' && `the program's Edit did not land (${S(f.edited)})`);
export function judgeDryRun(f) { const a = filesAnswerOf(f.dry, { dryRun: true }); return all(editedFirst(f), !a.ok && `the dry run was refused (${a.reason}: ${a.text})`, !a.filesKnown && 'the dry run\'s list of files is absent or no list of paths', !same(a.files, [f.file]) && `the dry run names ${a.files.length} file(s), not the one edited`, f.afterDry !== f.edited && 'the dry run changed the file'); }
export function judgePress(f) { const a = filesAnswerOf(f.press, { dryRun: false }); return all(editedFirst(f), !a.ok && `the press was refused (${a.reason}: ${a.text})`, f.afterPress !== f.before && `after the press the file holds ${S(f.afterPress)}`); }
/** without the switch: the program's own words, and the bytes as the Edit left them */
export const judgeSwitchOff = (f) => all(editedFirst(f), ...[['dry run', f.dry], ['press', f.press]].map(([w, r]) => (!r || r.error !== CLI_WORDS['checkpoints-off']) && `without the switch the ${w} answered ${S(r)}`), f.afterPress !== f.edited && 'without the switch the file moved');
/** THE FENCE over the scenes: the program talked to the mock in each, what it asked the proxy for was refused, and it was gone at each
 *  scene's end — `quiet` (the stand-in): it asked the proxy for nothing at all */
export function judgeFence(scenes, { quiet = false } = {}) {
  const f = scenes.map((x) => ({ label: x.label, ...x.fence })), asked = f.flatMap((x) => x.asked || []), refused = f.reduce((n, x) => n + (x.refused || 0), 0), which = (list) => list.map((x) => x.label).join(', ');
  const bare = scenes.filter((x) => !x.fence), mute = f.filter((x) => !x.main), stands = f.filter((x) => x.stands), unknown = f.filter((x) => x.stands == null);
  return all(!scenes.length && 'no scene', bare.length && `no fence facts: ${which(bare)}`, mute.length && `the program never reached the mock: ${which(mute)}`, refused !== asked.length && `${asked.length} request(s) came to the proxy, ${refused} refused`,
    stands.length && `the program still stood after its scene's end: ${which(stands)}`, unknown.length && `which process the program was is not known: ${which(unknown)}`, quiet && asked.length && `asked for ${S([...new Set(asked)])}`);
}
export const judgeOutside = (f) => all(f.formed, !(f.fence && f.fence.asked.some((x) => x.includes(OUTSIDE_HOST))) && 'the refusing proxy was never asked for the planted outside name: the program\'s calls to the messages API do not go through it, so the fence proves nothing');

// ── THE LEGS, in one order for both suites ───────────────────────────────────────────────────────────────────────────────────────
export const LEG_COUNT = 13;
/** every leg over `program` → the facts (the recording is made of them), `failed` the names of the legs that were red among them.
 *  `ok(condition, name, detail)` = the suite's own check. Each scene's own facts are printed when it ends: a run cut short keeps them. */
export async function runLegs({ ok, program, log = console.log }) {
  const failed = [], check = (good, name, detail) => { if (!good) failed.push(name); ok(good, name, detail); };
  const leg = (judge, name, detail) => { let wrong; try { wrong = judge(); } catch (e) { wrong = `the judge threw: ${String(e && e.message).slice(0, 200)}`; } check(wrong === null, name, wrong === null ? undefined : { wrong, ...detail }); };
  const run = async (facts) => { const f = await facts, x = named({ formed: f.formed, ...(f.unwritten ? { unwritten: f.unwritten } : {}), version: f.version, turns: f.turns, stream: f.stream, transcript: kindsOf(f.rows), ...(f.formed ? { log: f.log } : {}) }, namesOf(f, program)); log(`  · scene ${f.label}: ${S(x)}`); return f; };
  const R = await run(rewindScene(program)), brief = { press: R.press, next: R.next, log: R.log };
  leg(() => judgeNext(R), '① after «Rewind to here» on the second message the next request holds turn 1 and neither turn 2 nor turn 3', brief);
  leg(() => judgeAnswer(R.press), '② the answer has the fields the normalizer reads: done, the target, its words back', brief);
  leg(() => judgeRow(R), '③ the transcript gained its row: last-prompt, explicit, rewound, its leaf a record just before the target', { row: R.row, log: R.log });
  leg(() => judgePage(R), '④ the page a reload draws from that transcript: messages 2 and 3 taken back, 1 and the later one standing', { page: R.page });
  const N = await run(rewindScene(program, { press: false })), told4 = N.rows.filter((r) => r.type === 'assistant').length;   // no row of a rewind: looked for in the rows as they stood once all four replies were written
  check(!N.formed && !!N.next && N.next.marks.includes('T2') && N.next.marks.includes('T3') && told4 >= 4 && !N.rows.some(cut) && judgeNext(N) !== null, '① RED: the same scene with no press — the next request still holds turns 2 and 3, and the judge says so', { next: N.next, row: N.rows.find(cut) || null, replies: told4, formed: N.formed, log: N.log });
  const renamed = NEEDED.map((k) => { const { [k]: v, ...rest } = (R.press && R.press.reply) || {}; return judgeAnswer({ ...R.press, reply: { ...rest, [k + 'X']: v } }); });
  check(judgeAnswer(R.press) === null && renamed.every((w) => w !== null), '② RED: the same answer with one of its four fields renamed is refused by the judge, each of the four', { renamed });
  const T = await run(runningScene(program)), told = { during: T.during, after: T.after, presses: T.presses, formed: T.formed, log: T.log };
  leg(() => judgeRunning(T), '⑤ pressed while a turn runs: refused as turn_running, and the turn goes on to its reply', told);
  leg(() => judgeAfterTurn(T), '⑤ RED: the same press once the turn has ended is done — the refusal was the running turn\'s', told);
  const F = await run(filesScene(program)), O = await run(filesScene(program, { switched: false }));
  leg(() => judgeDryRun(F), '⑥ files, the switch on: the dry run names the edited file and changes nothing', { dry: F.dry, afterDry: F.afterDry, log: F.log });
  leg(() => judgePress(F), '⑥ files, the switch on: the press puts its bytes back', { press: F.press, afterPress: F.afterPress, log: F.log });
  leg(() => judgeSwitchOff(O), '⑥ RED: without the switch the program says «File rewinding is not enabled.» and the file stays as edited', { dry: O.dry, press: O.press, log: O.log });
  const P = await run(outsideScene(program)), scenes = [R, N, T, F, O], asked = [...new Set([...scenes, P].flatMap((x) => (x.fence ? x.fence.asked : [])))];
  log(`  · came to the refusing proxy, the planted name's scene among them: ${asked.length ? S(asked) : 'nothing'} · asked of the mock: ${S([...new Set(scenes.flatMap((x) => (x.fence ? x.fence.paths : [])))])}`);
  leg(() => judgeFence(scenes), '⑦ the fence: in every scene the program talked to the mock, what it asked the proxy for was refused, and it was gone at the end', { fences: scenes.map((x) => x.fence) });
  leg(() => judgeOutside(P), '⑦ RED: a planted outside address is caught — the refusing proxy was asked for it by name', { fence: P.fence, log: P.log });
  return { R, N, T, F, O, P, failed, program };
}

// ── THE RECORDING ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, TIME = /\d{4}-\d\d-\d\dT[\d:.]+Z?/g, LOOPBACK = /127\.0\.0\.1:\d+/g;
/** ids, paths and times replaced by names (`names`: text → its name, asked in order), in keys and values: a recording says a shape and its words */
export function named(value, names = {}) {
  const one = (s) => { for (const [from, to] of Object.entries(names)) if (from) s = s.split(from).join(to); return s.replace(UUID, '<uuid>').replace(TIME, '<time>').replace(LOOPBACK, '<a loopback server of the suite>'); };
  return typeof value === 'string' ? one(value) : Array.isArray(value) ? value.map((v) => named(v, names)) : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [one(k), named(v, names)])) : value;
}
/** the names of one scene's own ids and paths, longest path first */
const namesOf = (f, program) => {
  const p = f.press && f.press.reply, who = { [f.stamps && f.stamps.T2]: '<message 2>', [f.stamps && f.stamps.T3]: '<message 3>', [p && p.precedingAssistantUuid]: '<the reply before message 2>', [f.file]: '<the edited file>', [f.dir]: '<scratch>', [program]: '<the program>', [REPO]: '<the tree>' };
  for (const k of ['undefined', 'null']) delete who[k];
  return who;
};
/** the run as it is kept: scripts/fixtures/claude-cli/<version>-rewind-run.json (the fenced suite PRINTS it; a person puts it there). `failed`
 *  = the legs that were red: a recording that names one judges nothing (claude-rewind-answer.mjs) */
export function recordingOf({ R, N, T, F, O, P, failed = [], program = null }, { programSha256 = null } = {}) {
  const say = (f, v) => named(v, namesOf(f, program)), six = [R, N, T, F, O, P], bytes = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts/fixtures/claude-cli/2.1.322-rewind-conversation.json'), 'utf8'));
  return {
    _note: 'RECORDED by scripts/test-claude-rewind-cli.mjs in its fence (a loopback mock, a made-up key) — never edited by hand; ids, paths and times replaced by names.',
    cli: (six.find((f) => f.version) || {}).version || 'unknown', programSha256, sameProgramAsTheCapture: programSha256 === bytes.programSha256, failed,
    rewind: say(R, { reply: R.press && R.press.reply, row: R.row, nextRequest: R.next }), withoutAPress: say(N, { nextRequest: N.next }),
    whileRunning: say(T, T.during), afterTheTurn: say(T, { reply: T.after, presses: T.presses }),
    files: say(F, { dryRun: F.dry, press: F.press }), filesWithoutTheSwitch: say(O, { dryRun: O.dry, press: O.press }),
    cameToTheProxy: say(P, [...new Set(six.flatMap((x) => (x.fence ? x.fence.asked : [])))]), outsideCaught: judgeOutside(P) === null,
    scenes: six.map((f) => say(f, { scene: f.label, formed: f.formed, turns: f.turns, stream: f.stream, transcript: kindsOf(f.rows) })),
  };
}
