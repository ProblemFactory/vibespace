// THE BENCH FOR THE INTERACTIVE CLAUDE CODE (row B-1c52): a made-up world in one folder, a loopback stand-in for the model, the door
// for the program's calls, a terminal we size, a headless screen we read. A scene (scripts/interactive-scenes/<name>.mjs) says what the
// model answers and what the person does. By default the program is the stand-in of fake-interactive-claude.mjs, and this file knows no
// other: whoever wants another one hands in `launch` (scripts/interactive-scenes.mjs, under its tracer).
//
// NO SLEEP DECIDES A SCENE ON THE STAND-IN. It writes a side file at the end of each step: how many bytes it has read and printed, its
// timers, open calls and open requests. `rest()` waits until that agrees with what this side has sent and read. The real program has no
// such file: there `rest()` waits for a quiet time. (Two timers of the stand-in are not among those it waits for: half a chord, asked by
// `chordOver()`, and the row about the effort, which goes after ten seconds and which no comparison looks at.)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { cleaner, keptOf, writeTimeline } from './interactive-timeline.mjs';
const require = createRequire(import.meta.url);

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const FAKE = path.join(HERE, 'fake-interactive-claude.mjs'), CALLER = path.join(HERE, '..', '..', 'data', 'bin', 'interactive-call.mjs');
export const COLS = 240, ROWS = 400;
export const EVENTS = Object.freeze(['SessionStart', 'UserPromptSubmit', 'MessageDisplay', 'PreToolUse', 'PostToolUse', 'PermissionRequest', 'Stop', 'StopFailure', 'Interrupt', 'SubagentStart', 'SubagentStop', 'PreCompact', 'PostCompact', 'SessionEnd']);
/** a handler of `onCall` answers with this: the call stays open until the scene answers it */
export const HOLD = Symbol('hold');
const TOOLS = ['sh', 'bash', 'cat', 'ls', 'echo', 'sleep', 'true', 'false', 'rm', 'mkdir', 'touch', 'uname', 'env', 'tee', 'grep', 'sed', 'head', 'tail', 'wc', 'date', 'id', 'printf', 'chmod', 'dirname', 'basename', 'readlink'];
const KEYS = { enter: '\r', esc: '\x1b', up: '\x1b[A', down: '\x1b[B', right: '\x1b[C', left: '\x1b[D', tab: '\t', 'shift+tab': '\x1b[Z', space: ' ', back: '\x7f', 'ctrl+c': '\x03', 'ctrl+j': '\n', 'ctrl+s': '\x13', 'ctrl+x': '\x18', 'send now': '\x18\x13', queue: '\x18\r' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const allow = (more = {}) => ({ hookSpecificOutput: { hookEventName: 'PermissionRequest', decision: { behavior: 'allow', ...more } } });
export const deny = (message) => ({ hookSpecificOutput: { hookEventName: 'PermissionRequest', decision: { behavior: 'deny', message } } });

/** the words of the newest message of the person in one request, its parts joined by « ¦ » */
export const lastWords = (body) => { const m = [...((body && body.messages) || [])].reverse().find((x) => x.role === 'user'); if (!m) return ''; return typeof m.content === 'string' ? m.content : m.content.map((c) => (c.type === 'text' ? c.text : c.type === 'tool_result' ? `[result ${JSON.stringify(c.content).slice(0, 400)}${c.is_error ? ' ERROR' : ''}]` : `[${c.type}]`)).join(' ¦ '); };

/** `root` = an empty folder of the caller's own. `knobs` = the stand-in's (build, pace, faults). `launch(args, W, port)` → { file, args } (`port`: of our door, or a list of them)
 *  starts another program. → the scene's hands; `await end()` ends the program and the door */
/** `terminal` = who holds the program's terminal and its calls in place of the bench (interactive-wrapped.mjs: the wrapper of the product) */
export async function openBench({ root, scene, knobs = {}, launch = null, sure = false, terminal = null, say = () => { } }) {
  if (launch && process.env.VS_NO_REAL_CLI === '1') throw new Error('VS_NO_REAL_CLI=1: no other program than the stand-in is started here');
  if (launch && sure !== true) throw new Error('another program than the stand-in is started only by who says so (`sure`)');
  const real = !!launch, pace = real ? 1 : knobs.pace ?? 1, T0 = Date.now(), now = () => Date.now() - T0;
  const dir = (n) => { const p = path.join(root, n); fs.mkdirSync(p, { recursive: true, mode: 0o700 }); return p; };
  const W = { ROOT: root, HOME: dir('home'), CFG: dir('cfg'), PROJ: dir('proj'), TMP: dir('tmp'), BIN: dir('bin') }, SIDE = path.join(root, 'side.json');
  for (const t of TOOLS) { const from = ['/usr/bin/', '/bin/'].map((b) => b + t).find((f) => fs.existsSync(f)); if (from && !fs.existsSync(path.join(W.BIN, t))) fs.symlinkSync(from, path.join(W.BIN, t)); }
  fs.writeFileSync(path.join(W.PROJ, 'a.txt'), 'hello\n');
  for (const [f, text] of Object.entries(scene.folder || {})) { const at = path.join(W.PROJ, f); fs.mkdirSync(path.dirname(at), { recursive: true }); fs.writeFileSync(at, text); }   // what the folder brings of its own
  if (scene.trusted !== 'kept') fs.writeFileSync(path.join(W.CFG, '.claude.json'), JSON.stringify({ hasCompletedOnboarding: true, theme: 'dark', lastOnboardingVersion: '2.1.358', numStartups: 5, projects: { [W.PROJ]: { hasTrustDialogAccepted: scene.trusted !== false, hasCompletedProjectOnboarding: true, projectOnboardingSeenCount: 4, allowedTools: [] } } }));
  // ('kept': its list stays as the start before this one left it)
  if (scene.own) fs.writeFileSync(path.join(W.CFG, 'settings.json'), JSON.stringify(scene.own));
  const TOKEN = crypto.randomBytes(18).toString('base64url');

  // what went wrong, by name; the caller's verdict. And everything that happened, in its order, for the timeline
  const faults = [], fault = (what) => { faults.push(what); say('!!', what); }, seen = [], put = (kind, x) => { const e = { kind, t: now(), ...x }; seen.push(e); return e; };

  // ── the stand-in for the model ── (a piece of a text: letters · { hold: name } till the scene lets it go · { wait: ms } · { tell: f } called as it is its turn · { cut } the reply breaks off there)
  const reqs = [], replies = new Map(), gates = new Map(), state = {}; let messages = 0, writing = 0;
  const gate = (name) => { if (!gates.has(name)) { let open; const p = new Promise((r) => { open = r; }); gates.set(name, { p, open }); } return gates.get(name); };
  async function reply(res, body, blocks) {
    const id = `msg_made${++messages}`, r = { written: 0 }; replies.set(id, r); writing++;
    let gone = false; res.on('close', () => { gone = true; replies.delete(id); }); res.on('error', () => { });
    const held = async (name) => { writing--; await Promise.race([gate(name).p, new Promise((f) => res.on('close', f))]); writing++; };
    const event = (o) => { if (gone) return; r.written++; res.write(`event: ${o.type}\ndata: ${JSON.stringify(o)}\n\n`); };
    try {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'request-id': `req_made${messages}` });
      event({ type: 'message_start', message: { id, type: 'message', role: 'assistant', model: body.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 100, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } });
      let index = 0, tool = false;
      for (const b of blocks) {
        if (gone) return;
        if (b.hold) { await held(b.hold); continue; }
        if (b.wait) { await sleep(b.wait * pace); continue; }
        if (b.think) { event({ type: 'content_block_start', index, content_block: { type: 'thinking', thinking: '', signature: '' } }); for (const p of [].concat(b.think)) { event({ type: 'content_block_delta', index, delta: { type: 'thinking_delta', thinking: p } }); if (b.gap) await sleep(b.gap); } event({ type: 'content_block_delta', index, delta: { type: 'signature_delta', signature: 'c2ln' } }); }
        else if (b.text !== undefined) { event({ type: 'content_block_start', index, content_block: { type: 'text', text: '' } }); for (const p of [].concat(b.text)) { if (p.hold) { await held(p.hold); continue; } if (p.wait) { await sleep(p.wait * pace); continue; } if (p.tell) { p.tell(); continue; } if (p.cut) { gone = true; res.destroy(); return; } event({ type: 'content_block_delta', index, delta: { type: 'text_delta', text: p } }); if (b.gap) await sleep(b.gap * pace); } }
        else if (b.tool) { tool = true; event({ type: 'content_block_start', index, content_block: { type: 'tool_use', id: `toolu_made${messages}_${index}`, name: b.tool, input: {} } }); event({ type: 'content_block_delta', index, delta: { type: 'input_json_delta', partial_json: JSON.stringify(b.input) } }); }
        event({ type: 'content_block_stop', index }); index++;
      }
      event({ type: 'message_delta', delta: { stop_reason: tool ? 'tool_use' : 'end_turn', stop_sequence: null }, usage: { output_tokens: 20 } });
      event({ type: 'message_stop' }); if (!gone) res.end();
    } finally { writing--; }
  }
  /** …for a request that wants no stream: the same blocks as one message, once whatever holds them has let go. (A program whose stream broke off may ask once more like that, and an answer of the wrong kind would be the bench's own fault) */
  async function inOne(res, body, blocks) {
    const content = []; let tool = false; res.on('error', () => { });
    const waits = async (p) => { if (p.hold) await Promise.race([gate(p.hold).p, new Promise((f) => res.on('close', f))]); else if (p.wait) await sleep(p.wait * pace); else if (p.tell) p.tell(); };
    for (const b of blocks) {
      if (b.text !== undefined) { let text = ''; for (const p of [].concat(b.text)) { if (typeof p === 'string') text += p; else if (p.cut) { res.destroy(); return; } else await waits(p); } content.push({ type: 'text', text }); }
      else if (b.tool) { tool = true; content.push({ type: 'tool_use', id: `toolu_made${messages + 1}_${content.length}`, name: b.tool, input: b.input }); } else await waits(b);
    }
    if (res.destroyed) return; res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ id: `msg_made${++messages}`, type: 'message', role: 'assistant', model: body && body.model, content, stop_reason: tool ? 'tool_use' : 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }));
  }
  function model(req, res, body) {
    const main = !!(body && body.tools && body.tools.length > 2), u = lastWords(body); reqs.push({ t: now(), main, u, body }); if (main) lookAtRecord();   // now, while it waits for the reply: a short turn is over before the scene looks again
    say('REQ', `${main ? 'main' : 'side'}${body && body.stream ? '' : ', wants no stream,'} last=${JSON.stringify(u.slice(-300))}`);
    const inKind = body && body.stream ? reply : inOne; if (!main) { inKind(res, body, [{ text: inKind === reply ? '{"title":"A made title"}' : 'ok' }]).catch((e) => fault('a reply: ' + e.message)); return; }
    let plan = null; try { plan = scene.model && scene.model({ n: reqs.filter((r) => r.main).length, u, body, state, W }); } catch (e) { fault('the scene’s model: ' + e.stack); }
    if (plan && plan.status) { res.writeHead(plan.status, { 'content-type': 'application/json', ...(plan.headers || {}) }); res.end(JSON.stringify(plan.body)); return; }
    inKind(res, body, plan || [{ text: 'fine' }]).catch((e) => fault('a reply: ' + e.message));
  }

  // ── the door for the program's calls ──
  const calls = [], open = new Set(), answers = new Map();
  /** one call of the program; `hands` = how it is answered: { answer(json or nothing), refuse(status), broken() } */
  function called(ev, body, hands) {
    const c = { n: calls.length + 1, ev, t: now(), body: body || {}, open: true, by: null, seen: null };
    const shut = (by) => { if (!c.open) return false; c.open = false; c.by = by; open.delete(c); return true; };
    c.reply = (j) => { if (!shut('answer')) return false; hands.answer(j); return true; };
    c.letGo = () => c.reply(undefined);
    c.refuse = (status = 401) => { if (shut('refused')) hands.refuse(status); };
    c.break = () => { if (shut('broken off')) hands.broken(); };
    c.closed = () => { if (shut('program')) { say('CALL', `${c.n} ${ev} closed by the program`); put('end', { text: `${ev} by the program` }); } };
    calls.push(c); open.add(c);
    const data = keptOf(ev, c.body), id = c.body.message_id, before = ev === 'MessageDisplay' && calls.find((x) => x !== c && x.ev === ev && x.body.message_id === id);
    c.seen = before ? before.seen : put('call', { ev, data });   // a message told in pieces is one call of the timeline
    if (before) c.seen.data.delta = calls.filter((x) => x.seen === c.seen).sort((x, y) => (x.body.index || 0) - (y.body.index || 0) || x.n - y.n).map((x) => x.body.delta || '').join('');   // …in the order of their own numbers: each goes by a connection of its own, and the order in which they are heard is the machine's
    say('CALL', `${c.n} ${ev} ${JSON.stringify(data).slice(0, 300)}`);
    const f = answers.get(ev); let v; try { v = f && f(c); } catch (e) { fault(`the scene's answer to ${ev}: ${e.stack}`); }
    if (v !== HOLD) c.reply(v);
    return c;
  }
  function call(ev, req, res, body) {
    if (req.headers.authorization !== `Bearer ${TOKEN}`) { fault(`a call (${ev}) without this start's token`); res.writeHead(401); res.end(); return; }
    let c = null; res.on('close', () => { if (c) c.closed(); });
    for (const x of [...open]) if (x.over && x.over()) x.closed();   // «close» comes some turns of the loop behind the end of a connection: a call that came in the same turn would stand before it
    c = called(ev, body, { answer: (j) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(j === undefined ? '' : JSON.stringify(j)); }, refuse: (status) => { res.writeHead(status); res.end(); }, broken: () => req.socket.destroy() });
    c.over = () => req.socket.readableEnded || req.socket.destroyed;
  }

  const server = http.createServer((req, res) => {
    const chunks = []; req.on('error', () => { }); req.on('data', (c) => chunks.push(c)); req.on('end', () => {
      let body = null; try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { }
      const at = req.url.split('?')[0], m = /^\/call\/(\w+)$/.exec(at);
      if (m && req.method === 'POST') call(m[1], req, res, body);
      else if (at === '/v1/messages' && req.method === 'POST') model(req, res, body);
      else { if (!req.url.startsWith('/')) fault(`a request for another machine: ${req.method} ${req.url.slice(0, 160)}`); else say('REQ?', `${req.method} ${req.url.slice(0, 200)}`); res.writeHead(404, { 'content-type': 'application/json' }); res.end('{"type":"error","error":{"type":"not_found_error","message":"no"}}'); }
    });
  });
  server.on('connect', (req, sock) => { fault(`a tunnel to another machine: ${req.url}`); sock.end('HTTP/1.1 403 Forbidden\r\ncontent-length: 0\r\n\r\n'); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); const port = server.address().port;

  // ── the settings and the environment of a start ──
  const here = `http://127.0.0.1:${port}`, apart = scene.apart ? { ...await scene.apart.open(W), events: scene.apart.events } : null;   // `apart`: these calls are answered by a door of its own beside this bench (interactive-wrapped.mjs apartDoor), which hears nothing of them
  const command = (ev) => ({ type: 'command', command: `${process.execPath} ${CALLER} ${ev}`, timeout: 3600 });
  const byHttp = (ev) => { const own = !!apart && apart.events.includes(ev), token = own ? 'VIBESPACE_APART_TOKEN' : 'VIBESPACE_INTERACTIVE_TOKEN'; return { type: 'http', url: `${own ? apart.door : terminal ? '__VIBESPACE_DOOR__' : here}/call/${ev}`, timeout: 3600, headers: { authorization: `Bearer $${token}` }, allowedEnvVars: [token] }; };
  const settings = { hooks: Object.fromEntries((scene.events || EVENTS).map((ev) => [ev, [{ hooks: [ev === 'SessionStart' || scene.byCommand ? command(ev) : byHttp(ev)] }]])),
    ...(scene.plain ? {} : { prefersReducedMotion: false, syntaxHighlightingDisabled: true, spinnerTipsEnabled: false, promptSuggestionEnabled: false, spinnerVerbs: { mode: 'replace', verbs: ['Working'] } }), editorMode: 'normal', feedbackSurveyRate: 0, ...(scene.settings || {}) };
  const env = { PATH: W.BIN, HOME: W.HOME, TMPDIR: W.TMP, USER: 'u', LANG: 'C.UTF-8', TERM: 'xterm-256color', COLORTERM: 'truecolor', SHELL: '/bin/bash', CLAUDE_CONFIG_DIR: W.CFG, ANTHROPIC_BASE_URL: here, ANTHROPIC_AUTH_TOKEN: ['made', 'value', 'no', 'key'].join('-'), VIBESPACE_INTERACTIVE_DOOR: here, VIBESPACE_INTERACTIVE_TOKEN: TOKEN, ...(apart ? { VIBESPACE_APART_TOKEN: apart.token } : {}),
    HTTPS_PROXY: here, HTTP_PROXY: here, https_proxy: here, http_proxy: here, NO_PROXY: '127.0.0.1,localhost', no_proxy: '127.0.0.1,localhost', DISABLE_AUTOUPDATER: '1', CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1', CLAUDE_CODE_DISABLE_OFFICIAL_MARKETPLACE_AUTOINSTALL: '1', CLAUDE_CODE_DISABLE_AGENT_VIEW: '1',
    GIT_SSH_COMMAND: '/bin/false', GIT_ALLOW_PROTOCOL: 'file', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', CLAUDE_AX_SCREEN_READER: '1', CLAUDE_AX_STARTUP_QUIET_MS: '0', CLAUDE_AX_ANNOUNCEMENT_HOLD_MS: '0', ...(real ? {} : { FAKE_INTERACTIVE: JSON.stringify({ ...knobs, side: SIDE }) }), ...(scene.env || {}) };

  // ── the terminal and its screen ──
  let exit = null; const raw = [], args = ['--settings', JSON.stringify(settings), '--model', 'claude-sonnet-5-6', ...(scene.args || ['--permission-mode', 'default'])];
  const word = (n, x) => { put('word', { text: `${n} ${x}` }); say('WORD', `${n} ${x.slice(0, 200)}`); }, ended = (e) => { exit = e; say('EXIT', e); put('exit', { text: JSON.stringify(e) }); };
  /** the bench's own: → { write, screen, cursor, alive, unread, last: when something moved, agrees: did both sides count the same bytes, kill, close } */
  function ownTerminal() {
    const pty = require('node-pty'), { Terminal } = require('@xterm/headless');
    const term = new Terminal({ cols: COLS, rows: ROWS, scrollback: 0, allowProposedApi: true });
    let proc = null, sent = 0, got = 0, unread = 0, lastData = 0;
    const write = (s) => { if (!proc) return; const b = Buffer.from(s, 'utf8'); sent += b.length; lastData = Date.now(); proc.write(b); };
    term.onData(write);   // what the emulator answers to the program's questions
    for (const n of [133, 7501]) term.parser.registerOscHandler(n, (x) => { if (n === 7501 && x.trim() === '?') write('\x1b]7501;?\x1b\\'); else word(n, x); return true; });
    const how = real ? launch(args, W, apart ? [port, apart.port] : port) : { file: process.execPath, args: [FAKE, ...args] };
    proc = pty.spawn(how.file, how.args, { cols: COLS, rows: ROWS, cwd: W.PROJ, env, name: 'xterm-256color', encoding: null });
    proc.onData((d) => { const b = Buffer.isBuffer(d) ? d : Buffer.from(d); for (const x of b) if (x !== 13) got++; raw.push(b); lastData = Date.now(); unread++; term.write(b, () => { unread--; }); });
    proc.onExit((e) => { proc = null; ended(e); });
    const screen = () => { const b = term.buffer.active, out = []; for (let y = 0; y < ROWS; y++) { const l = b.getLine(b.viewportY + y); out.push(l ? l.translateToString(true) : ''); } while (out.length && !out[out.length - 1].trim()) out.pop(); return out; };
    return { write, screen, cursor: () => ({ x: term.buffer.active.cursorX, y: term.buffer.active.cursorY }), alive: () => !!proc, unread: () => unread, last: () => lastData, agrees: (s) => s.in === sent && s.out === got, kill: (s) => proc.kill(s), close: () => term.dispose() };
  }
  const T = terminal ? terminal({ W, FAKE, args, env, events: scene.events || EVENTS, called, word, ended, say, fault }) : ownTerminal();
  const { write, screen, cursor } = T;

  // ── its own record and the conversation's file ──
  const record = () => { try { for (const f of fs.readdirSync(path.join(W.CFG, 'sessions'))) { let j = null; try { j = JSON.parse(fs.readFileSync(path.join(W.CFG, 'sessions', f), 'utf8')); } catch { } if (j && j.pid) return j; } } catch { } return null; };
  const recordWords = () => { const r = record(); return r && r.status ? r.status + (r.waitingFor ? ` · ${r.waitingFor}` : '') : 'none'; };
  const read = new Map(), rows = []; let told = null;
  const lookAtRecord = () => { const r = recordWords(); if (r !== told && r !== 'none') { told = r; put('record', { text: r }); say('RECORD', r); } };   // at every request of a turn, at every point a scene waits for, and at every screen
  function look() {
    lookAtRecord();
    let dirs = []; try { dirs = fs.readdirSync(path.join(W.CFG, 'projects')); } catch { }
    const news = [];   // of two conversations the one that wrote first comes first (/clear begins a second file)
    for (const d of dirs) for (const f of fs.readdirSync(path.join(W.CFG, 'projects', d))) if (f.endsWith('.jsonl')) {
      const file = path.join(W.CFG, 'projects', d, f), t = fs.readFileSync(file, 'utf8'), upTo = t.lastIndexOf('\n') + 1;
      const lines = t.slice(read.get(file) || 0, upTo).split('\n').filter(Boolean).map((l) => JSON.parse(l)); if (lines.length) news.push({ at: (lines.find((j) => j.timestamp) || {}).timestamp || '', lines });
      read.set(file, upTo);
    }
    for (const { lines } of news.sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0))) for (const j of lines) {
      rows.push(j); if (['user', 'assistant', 'system', 'queue-operation'].includes(j.type) && !(j.type === 'user' && j.isMeta)) { const c = j.message && j.message.content; put('file', { text: `${j.type} ${j.subtype || j.operation || (Array.isArray(c) && c[0] ? c[0].type : 'text')}` }); }
    }
  }

  // ── at rest? ──
  const side = () => { try { return JSON.parse(fs.readFileSync(SIDE, 'utf8')); } catch { return null; } };
  function settled() {
    if (T.unread() || writing) return false; if (!T.alive()) return true;
    const s = side(); return !!s && T.agrees(s) && !s.timers && s.hooks === open.size && s.requests === replies.size && [...replies].every(([id, r]) => s.reading[id] === r.written);
  }
  /** the last picture is here to its end: both sides count the same bytes, whatever else the stand-in still has to do. For a screen in a passing moment, where `rest()` would wait the moment away (the real program keeps no count) */
  const whole = () => { if (T.unread()) return false; if (real) return true; const s = side(); return !!s && T.agrees(s); };
  async function rest(ms = 10000) {
    const end = Date.now() + ms;
    if (real) { while (Date.now() - T.last() < 300 || T.unread()) { if (Date.now() > end) { fault('not at rest: it goes on printing'); return false; } await sleep(20); } return true; }
    while (!settled()) { if (Date.now() > end) { fault(`not at rest: ${JSON.stringify({ unread: T.unread(), writing, open: open.size, replies: [...replies], side: side(), last: screen().slice(-6) })}`); return false; } await sleep(2); }
    lookAtRecord(); return true;
  }
  async function until(f, what = '', ms = 15000) {
    const end = Date.now() + ms; let quiet = 0;   // since when the stand-in has nothing left to do: what is not there then will not come (a note of its own clock goes after 3 s)
    for (;;) {
      const v = await f(); if (v) { lookAtRecord(); return v; } if (real || !settled()) quiet = 0; else quiet ||= Date.now();
      if (Date.now() > end || (!T.alive() && !T.unread()) || (quiet && Date.now() - quiet > 500 + 4000 * pace)) { fault(`not seen: ${what || String(f).slice(0, 160)}; the last rows are ${JSON.stringify(screen().slice(-6))}`); return null; }
      await sleep(real ? 15 : 2);
    }
  }

  const a = {
    ...W, W, real, now, sleep, pace, state, reqs, calls, rows, faults, raw, seen, exit: () => exit, say, record, side, screen, cursor, rest, whole, still: settled, until, HOLD,
    /** real time the program itself measures (a chord's three seconds): shorter on the stand-in, whose own clocks run faster too */
    pause: (ms) => sleep(ms * pace),
    write, key: (k) => write(KEYS[k] ?? k),
    /** half a chord (Ctrl+X alone) is forgotten after three seconds; behind a dialog nothing on the screen says so */
    chordOver: () => (real ? sleep(3400) : until(() => (side() || {}).chord === false, 'half a chord is forgotten')),
    type: async (s) => { if (!real) { write(s); return; } for (const ch of s) { write(ch); await sleep(4); } },
    paste: (s) => write(`\x1b[200~${s}\x1b[201~`),
    /** a text of any length into the box, letter for letter: its first signs as a paste, the rest in short pieces, line ends as Ctrl+J */
    compose: async (text) => { let head = true; for (const [i, line] of text.split('\n').entries()) { if (i) write('\n'); const signs = Array.from(line); for (let k = 0; k < signs.length; k += 40) { const s = signs.slice(k, k + 40).join(''); if (head) { a.paste(s); await (real ? sleep(120) : rest()); head = false; } else write(s); if (real) await sleep(5); } } },
    has: (re) => screen().some((l) => re.test(l)), dialog: () => a.has(/^Select with numbers/),
    asked: () => reqs.filter((r) => r.main), last: () => { const l = a.asked(); return l.length ? l[l.length - 1].u : ''; }, came: (ev) => calls.filter((c) => c.ev === ev),
    onCall: (ev, f) => answers.set(ev, f), release: (name) => gate(name).open(),
    verdict: (what, ok, more = '') => { lookAtRecord(); put('verdict', { text: `${ok ? 'OK' : 'RED'} ${what}` }); say(ok ? 'OK' : 'RED', `${what} ${String(more).slice(0, 260)}`); },
    /** the screen as it stands now, for the timeline */
    snap: (name) => { look(); const s = { name, rows: screen(), cursor: cursor(), record: recordWords() }; put('screen', s); say('SNAP', `${name} rows=${s.rows.length} cursor=${s.cursor.x},${s.cursor.y}`); return s.rows; },
    /** started, its first call answered, nothing left to do */
    ready: async () => { await until(() => a.came('SessionStart').length, 'the first call'); await rest(); },
    /** one message typed and sent; back when the model is asked for it */
    ask: async (text) => { const n = a.asked().length; await a.type(text); a.key('enter'); await until(() => a.asked().length > n, `asked: ${text}`); },
    gone: async (ms = 8000) => { const end = Date.now() + ms; while ((T.alive() || T.unread()) && Date.now() < end) await sleep(5); return !T.alive(); },
    /** a signal to the program itself: the child of our terminal is the stand-in, but the tracer of the real one */
    signalProgram: (s) => { if (real) fault(`${s} goes to the stand-in alone: the child of this terminal is the tracer`); else if (T.alive()) T.kill(s); },
    allow, deny, terminal: T, apart,
    /** a fact the recording proved, asked again of whatever plays now */
    holds: (what, ok) => { if (ok) say('OK', what); else fault(`not so: ${what}; the last rows are ${JSON.stringify(screen().slice(-5))}`); return !!ok; },
    timeline: (name) => { look(); return writeTimeline(`${name} · Claude Code ${(/Claude Code v([0-9.]+)/.exec(Buffer.concat(raw).toString('utf8')) || [])[1] || '?'}, its plain form · ${COLS} x ${ROWS} · ${real ? `recorded ${new Date().toISOString().slice(0, 10)}` : 'the stand-in'}; made-up names and folders`, seen, cleaner(root)); },
    bytes: () => Buffer.concat(raw).toString('utf8'),
    end: () => (ending ||= over()),
  };
  let ending = null;
  const over = async () => { if (T.alive()) { T.kill(terminal ? 'SIGTERM' : 'SIGKILL'); await a.gone(3000); } for (const g of gates.values()) g.open(); server.closeAllConnections(); await new Promise((r) => server.close(r)); if (apart) await apart.end(); T.close(); };
  return a;
}
