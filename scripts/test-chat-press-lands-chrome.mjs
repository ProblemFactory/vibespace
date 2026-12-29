#!/usr/bin/env node
// A PRESS LANDS RIGHT — seen in a real page (row B-54e3 unit 5, 主开发 r15242 / r15270; its fast twin: scripts/test-chat-press-lands.mjs).
//
// A throwaway hub in a worktree (the tree's src/ + public/), ONE live chat behind the REAL data/bin/chat-wrapper.js over a stand-in
// `claude` (no vendor: VS_NO_REAL_CLI), its history a made-up transcript of 40 MB (scripts/huge-transcript-fixture.mjs) — past the
// hub's 34 MB, so the page draws the whole-conversation map and reads the old part by file line. Headless Chrome, trusted input: every press goes through the still door (scratch.mjs realClicker), the
// message is typed into the composer and sent with Enter.
//   (b) A PRESS ON A TURN MADE WHILE THE PAGE WAS OPEN: a message sent, its turn waiting for an Allow (its row on the map has no file line before
//       the turn's end), the view taken far up by a press on the map's list, then a press on that new message's own row ⇒ the message is on
//       the screen, and no ask carried an empty number. Then once more with the hub's page of its place answered EMPTY (its place holds it
//       no longer): the map is asked again, its row has a line by then, and the press still lands. And once the turn is over: the row has its line
//   (a) A JUMP WHOSE REPLY DOES NOT HOLD ITS TARGET, three ways — refused (503, the hub's own word «transcript-unreadable»), a page of
//       another part of the file (the hub's REAL answer for other lines), and an empty page of the index road ⇒ the pane shows the very
//       cards it showed, at the same place, and the page says it
//   (c) AN EDIT FOR A CARD A JUMP BROUGHT: the agent asks to run a call, the view is elsewhere, a jump by file line draws that call's
//       card; Allow is given from ANOTHER window (a second socket) ⇒ the card on this screen shows the call's outcome
//   (d) AN ANSWER HALF TYPED ON THAT CARD: a question on it (the hub's own edit, handed to the view as its op is), words typed into its box,
//       two more edits ⇒ the very same box, the words in it, still focused; the question over ⇒ the card is drawn again without it
//   (e) WHAT IS HIDDEN IS NOT DRAWN: at the newest message the position pill is off and has no box; its red in the page itself (its line of
//       the stylesheet taken out for one read)
//   (f) A FOR-YOU ITEM ASKED ABOVE THE LOADED PART (主开发 r16782, r16806): the hub's list of this conversation begins in the middle of its file. The
//       landing of an item filed at a turn far up draws the page round that turn's record; one filed before the file's first line goes to the
//       newest messages and says so; and one whose lines could not be read leaves the reader where they are, and says that
// THE REDS: three more bundles, each with ONE scene's cure taken out of a copy of src/ by a string-exact marker (asserted once in its file,
// asserted again in the served bundle) — ctl-row (b) and the last of (f), ctl-target (a) and (d), ctl-id (c) and the first of (f) — and each must fail its own scene.
// Every leg is judged by the DOM: a bounded wait on a named condition. --shots <dir> (or VS_UI_SHOTS_DIR): press-lands-live-turn.png,
// press-lands-failed-jump.png, press-lands-allowed-elsewhere.png, press-lands-half-typed.png, press-lands-old-ask.png (1280×900, en).
// Requires google-chrome (SKIP without). Run: node scripts/test-chat-press-lands-chrome.mjs [--shots <dir>]
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, fixtureSid, realClicker } from './scratch.mjs';
import { buildClientBundle } from './client-bundle.mjs';   // 主开发 r1291: a changed client is built as the product builds its own
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279: the browser starts through THE ONE SCRUB, with a temp folder of its own
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { writeHugeTranscript } from './huge-transcript-fixture.mjs';

const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-chat-press-lands-chrome') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

// THE BOUNDS, each named after its mechanism
const BOOT_MS = 120000;     // the throwaway hub answers /api/home (hub.ready's own default)
const APP_MS = 20000;       // the page's app object after a load
const PROBE_MS = 130000;    // the view's first cards and its map: the attach converts the 32 MiB resident, the fold's userTurns op runs under its 120 s deadline
const TURN_MS = 30000;      // a message's own card and the stand-in's answer (0.2 s after it), or the agent's ask
const LAND_MS = 20000;      // a press's landing: one read of the hub, the landing's own 750 ms of settling
const RED_MS = 6000;        // a red's wait for what must NOT come (the cured page's own landings are read within LAND_MS, printed)
const ROW_MS = 12000;      // a said line leaves by itself 8 s after it was said
const LINED_MS = 12000;     // an ended turn's cards learn their lines: a walk of the file off the hub's loop (the first after a start: up to four, of the whole loaded part)
const STILL_MS = 6000;      // the pane read the same twice, 400 ms apart
const EXIT_MS = 5000;       // chrome's exit after its kill

const J = JSON.stringify;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check «${n}»: a boolean verdict, not ${typeof c}`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : J(e)).slice(0, 1600) : ''}`); } return c; };

// ── THE CURES, each taken out by string-exact edits (the red copies): [file, the cure's text, what stands without it] ──
const SEEK = 'src/lib/chat-view-seek.js', VIEW_JS = 'src/lib/chat-view.js', NEEDS = 'src/lib/chat-needs-card.js';
const CURES = {
  row: [
    [SEEK, 'const press = (this._timePress = (this._timePress || 0) + 1);', "const press = (this._timePress = (this._timePress || 0) + 1); turn = null; window.__rowCtl = 'row reverted';"],
    [SEEK, 'if (!Number.isInteger(line)) {\n      line = await this._lineByMap(ts, over, again);', 'if (false) {\n      line = await this._lineByMap(ts, over, again);'],
    [SEEK, "if (!(line >= 0)) { this._jumpMiss = 'place';", "if (false) { this._jumpMiss = 'place';"],
    [NEEDS, 'if (idx !== -1 || !isCard) return unfound();', ''],   // (f)'s third: what was not found goes to the newest messages (the two scenes never meet)
  ],
  target: [
    [SEEK, "(Number.isFinite(data.toLine) && data.toLine <= line - 50) ? 'not-reached' : null;", "(Number.isFinite(data.toLine) && data.toLine <= line - 50) ? ((window.__targetCtl = 'target reverted'), null) : null;"],
    [SEEK, 'if (!el && !this._atShowsWhole?.()) {', 'if (false) {'],
    [VIEW_JS, 'if (!(at >= 0 && at < msgs.length)) return miss(msgs.length);', ''],
    [VIEW_JS, 'const targetEl = this._elements.get(msgs[at].id) || allMsgs[at] || null;', 'const targetEl = allMsgs[at] || null;'],
    [SEEK, 'if (this._keepOpenAsk?.(old, next)) return old;', ''],   // (d)'s: the two scenes never meet
  ],
  id: [[SEEK, 'if (msg.id) { el.dataset.gapId = msg.id; el._gapMark = cardMark(msg); }', "window.__idCtl = 'id reverted';"],
    [NEEDS, 'const at = await this._anchorLine(item, gone, read);', 'const at = -1;']],   // (f)'s first: what the list does not hold is said to have no record
};

// ── the root, the hub's scratch HOME and the made-up conversation ──
const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('press-lands-chrome'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'), profile = path.join(root, 'chrome-profile'), fakeHome = path.join(root, 'home'), CWD = path.join(root, 'work'), copies = path.join(root, 'copies');
const chromeTmp = path.join(root, 'chrome-tmp');
fs.mkdirSync(chromeTmp, { recursive: true, mode: 0o700 });
const FAKE_BIN = path.join(root, 'bin');
for (const d of [chromeHome, profile, CWD, copies, FAKE_BIN, ...['.claude/projects', '.claude/sessions', '.config', '.vibespace'].map((x) => path.join(fakeHome, x))]) fs.mkdirSync(d, { recursive: true });
const SID = fixtureSid('5a1d');
const REAL_PROJECTS = path.join(os.homedir(), '.claude', 'projects');
const realBefore = (() => { try { return new Set(fs.readdirSync(REAL_PROJECTS)); } catch { return new Set(); } })();
const { fixtureLitter } = require('../src/fixture-guard.js');
const FILE = path.join(fakeHome, '.claude', 'projects', CWD.replace(/[/._]/g, '-'), `${SID}.jsonl`);
fs.mkdirSync(path.dirname(FILE), { recursive: true });
const fx = await writeHugeTranscript({ file: FILE, sid: SID, cwd: CWD, targetBytes: 40 * 1048576 });
console.log(`  the conversation: ${fx.lines} records, ${(fx.bytes / 1048576).toFixed(1)} MiB, made up`);
/** the zero-based file line of the first record written during the run that holds `needle`, or null */
const lineOf = (needle) => { const fd = fs.openSync(FILE, 'r'); try { const n = fs.fstatSync(fd).size - fx.bytes; if (n <= 0) return null; const b = Buffer.alloc(n); fs.readSync(fd, b, 0, n, fx.bytes); const i = b.toString('utf8').split('\n').findIndex((l) => l.includes(needle)); return i < 0 ? null : fx.lines + i; } finally { fs.closeSync(fd); } };

// THE STAND-IN CLAUDE: init for the resumed id; a message with a word «PRL…» is written to the transcript as the CLI writes it (its own
// record, then the answer's) and answered «ack <word>»; one that says ASK opens a call and waits for the hub's answer, then writes the outcome
const STUB = path.join(FAKE_BIN, 'claude');
fs.writeFileSync(STUB, `#!${process.execPath}
const fs = require('fs'), { randomUUID } = require('crypto');
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.281 (Claude Code) stub'); process.exit(0); }
if (args.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
const SID = ${J(SID)}, FILE = ${J(FILE)}, MODEL = 'claude-fable-5';
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
const write = (o) => { const r = { parentUuid: null, isSidechain: false, userType: 'external', cwd: process.cwd(), sessionId: SID, version: '2.1.281', ...o, uuid: o.uuid || randomUUID(), timestamp: new Date().toISOString() }; fs.appendFileSync(FILE, JSON.stringify(r) + '\\n'); return r; };
const both = (o) => out({ ...write(o), session_id: SID, parent_tool_use_id: null });
const usage = { input_tokens: 1, output_tokens: 1 };
const said = (id, content, stop) => both({ type: 'assistant', message: { id, type: 'message', role: 'assistant', model: MODEL, content, stop_reason: stop, usage } });
const result = () => out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 5, num_turns: 1, result: 'done', session_id: SID, total_cost_usd: 0, usage });
out({ type: 'system', subtype: 'init', session_id: SID, model: MODEL, cwd: process.cwd(), tools: ['Bash'], mcp_servers: [], permissionMode: 'default', claude_code_version: '2.1.281', apiKeySource: 'none' });
let buf = '';
process.stdin.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); let m = null; try { m = JSON.parse(line); } catch { } if (m) take(m, line); } });
process.stdin.on('end', () => process.exit(0));
function take(m, line) {
  if (m.type === 'control_request') { out({ type: 'control_response', response: { subtype: 'success', request_id: m.request_id } }); return; }
  if (m.type === 'control_response') {
    const w = /^ask-(PRL[0-9a-z]+)$/.exec((m.response && m.response.request_id) || ''); if (!w) return;
    const yes = !!(m.response.response && m.response.response.behavior === 'allow');
    both({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_' + w[1], content: yes ? 'OUT-' + w[1] + ' three files' : 'denied', is_error: !yes }] } });
    said('msg_ran_' + w[1], [{ type: 'text', text: 'ran ' + w[1] }], 'end_turn'); result();
    return;
  }
  const w = m.type === 'user' && /PRL[0-9a-z]+/.exec(line); if (!w) return;
  write({ type: 'user', message: m.message, uuid: m.uuid });   // the CLI keeps the uuid the wrapper stamped on the frame as its record's own: by it the card learns its line
  setTimeout(() => {
    if (/\\bASK\\b/.test(line)) {
      const input = { command: 'ls work', description: 'List the folder' };
      said('msg_ask_' + w[0], [{ type: 'tool_use', id: 'toolu_' + w[0], name: 'Bash', input }], 'tool_use');
      out({ type: 'control_request', request_id: 'ask-' + w[0], request: { subtype: 'can_use_tool', tool_name: 'Bash', input, tool_use_id: 'toolu_' + w[0] } });
    } else { said('msg_ack_' + w[0], [{ type: 'text', text: 'ack ' + w[0] }], 'end_turn'); result(); }
  }, 200);
}
`, { mode: 0o755 });

// ── the throwaway server in a worktree (the tree's src/ + public/; the copy list ends with server.js: test-fixture-isolation reads it there) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'package.json', 'server.js']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
/** the page's four bundles: the tree's own, then one with each cure taken out (the worktree's files put back after each build) */
const BUNDLES = {};
for (const name of ['fix', ...Object.keys(CURES)]) {
  const was = new Map();
  for (const [file, cure, without] of name === 'fix' ? [] : CURES[name]) {
    const abs = path.join(wt, file), text = fs.readFileSync(abs, 'utf8');
    if (!was.has(abs)) was.set(abs, text);
    const n = text.split(cure).length - 1;
    if (n !== 1) check(`ANCHOR (${file}): the ${name} cure's text ${J(cure.slice(0, 80))} — found ${n} times, one meant: the copy is not the control it says`, false);
    fs.writeFileSync(abs, text.replace(cure, () => without));
  }
  BUNDLES[name] = path.join(copies, `${name}.js`);
  buildClientBundle({ repo, root: wt, outFile: BUNDLES[name] });
  for (const [abs, text] of was) fs.writeFileSync(abs, text);
}
fs.copyFileSync(BUNDLES.fix, path.join(wt, 'public/bundle.js'));
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, CLAUDE_CMD: STUB, PATH: FAKE_BIN + ':' + (process.env.PATH || ''), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1', VS_NO_REAL_CLI: '1' } });

let chrome = null, target = null, sock = null, ctl = null, cleaned = false;
const pend = new Map();
const cleanup = () => { if (cleaned) return; cleaned = true; try { ctl && ctl.close(); } catch { } try { sock && sock.close(); } catch { } try { chrome && chrome.kill('SIGKILL'); } catch { } };
process.on('exit', cleanup);
armWatchdog({ capMs: 540e3, exit: () => { cleanup(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) });

// ── the page's own reads (installed after each load) ──
const kitOf = (S0) => `window.__plSeq = 0; window.__pl = {
  view() { const all = window.app && window.app.sessions && typeof window.app.sessions.values === 'function' ? [...window.app.sessions.values()] : [];
    return all.find((v) => v && v.sessionId === ${J(S0)} && v._messageList && v._chatMinimap) || null; },
  ready() { const v = this.view(); return !!v && v._gapMinimapActive === true && !!(v._chatInput && v._chatInput._textarea) && v._messageList.querySelectorAll('.chat-msg').length > 0; },
  listed() { return this.view()._chatMinimap._fullExtent.fullTurns.filter((x) => !x.other); },
  rows() { return [...document.querySelectorAll('.chat-minimap-toc .chat-minimap-toc-row:not(.unknown)')]; },
  rowAt(i) { const got = this.rows(), k = i - (this.listed().length - got.length); if (k >= 0) return got[k] || null; const l = document.querySelector('.chat-minimap-toc-list'); if (l) l.scrollTop = 0; return null; },   // the list draws its newest rows; older ones as its top is reached
  rowOf(w) { return this.rows().find((r) => r.textContent.includes(w)) || null; },
  liveRow(w) { const r = this.listed().find((x) => String(x.preview || '').includes(w)); return r ? { id: r.id ? String(r.id).split(':').slice(1).join(':') : null, line: Number.isInteger(r.line) ? r.line : null, place: Number.isInteger(r.startIdx) ? r.startIdx : null } : null; },
  on(el) { const a = el.getBoundingClientRect(), b = this.view()._messageList.getBoundingClientRect(); return a.height > 0 && a.bottom > b.top + 1 && a.top < b.bottom - 1; },
  cards() { return [...this.view()._messageList.querySelectorAll(':scope > .chat-msg, :scope > .chat-msg-system')]; },
  shown(w) { const c = this.cards().find((el) => el.classList.contains('chat-msg-user') && el.textContent.includes(w)); return { drawn: !!c, onScreen: !!c && this.on(c), byLine: !!c && c.classList.contains('chat-gap-msg') }; },
  lineShown(n) { return this.cards().some((el) => Number(el.dataset.line) === n && this.on(el)); },
  answered(w) { return this.cards().some((el) => !el.classList.contains('chat-msg-user') && el.textContent.includes('ack ' + w)); },
  call(id) { const cs = this.cards().filter((el) => el._rawMsg && el._rawMsg.toolCallId === id), c = cs[0]; return { n: cs.length, byLine: !!c && c.classList.contains('chat-gap-msg'), status: c ? c._rawMsg.status || null : null, outcome: !!c && /OUT-PRL/.test(c.textContent) }; },
  asked(id) { return (this.view()._pendingAsks || []).some((a) => a && String(a.requestId) === id); },
  callEl(id) { return this.cards().find((el) => el._rawMsg && el._rawMsg.toolCallId === id) || null; },
  edit(id, fields) { this.view()._onEditMessage(this.callEl(id).dataset.gapId, fields); return true; },
  box(id) { const c = this.callEl(id); return c ? c.querySelector('.chat-ask-form .chat-ask-custom') : null; },
  row() { const el = this.view()._historyStatus; return el && el.isConnected && !el.classList.contains('hidden') ? el.textContent : ''; },
  pane() { const v = this.view(), list = v._messageList, cs = this.cards();
    return { n: cs.length, on: cs.filter((el) => this.on(el)).map((el) => el.__pl || (el.__pl = ++window.__plSeq)), top: Math.round(list.scrollTop), tele: !!v._teleported, pinned: !!v._pinned, from: v._windowStart, to: v._windowEnd, total: v._total }; },
  atTail() { const v = this.view(); return !v._teleported && !!v._pinned && v._windowEnd >= v._total && !v._loading; },
}; true`;

const shots = [];
try {
  ({ child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
    '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${profile}`, 'about:blank'], { env: driverEnv(process.env, { roots: [root], home: chromeHome, tmp: chromeTmp, runnerNames: false }), suite: 'test-chat-press-lands-chrome' }));
  if (!target) throw new Error('chrome never exposed a CDP page target');
  check('the throwaway hub answered (hub.ready)', await hub.ready({ ms: BOOT_MS }), hub.log().slice(-600));
  const WebSocket = require('ws');

  // THE OTHER WINDOW: a second client's socket — it starts the conversation, and later gives the Allow
  ctl = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  let created = null;
  ctl.on('message', (d) => { if (d.length > 65536) return; try { const m = JSON.parse(String(d)); if ((m.type === 'created' || m.type === 'error') && m.reqId === 'c0') created = m; } catch { } });
  await new Promise((r, j) => { ctl.on('open', r); ctl.on('error', j); });
  ctl.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, resume: true, resumeId: SID, reqId: 'c0', name: 'press lands', cols: 80, rows: 24, caps: ['history-at'] }));   // a page's word: a socket without it counts as a page of before the update, and no typed message learns its line under one (src/server/old-page.js)
  for (const t0 = Date.now(); !created && Date.now() - t0 < TURN_MS;) await sleep(100);
  if (!created || created.type !== 'created') throw new Error('the conversation was not created: ' + J(created).slice(0, 400));
  const S0 = created.sessionId;

  sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r, j) => { sock.on('open', r); sock.on('error', j); });
  let seq = 0; const pageErrors = [];
  // THE WIRE: every read of the conversation the page asks is seen here (its url kept); `rule` answers ONE of them in the hub's place (`times`: that many)
  const asks = []; let rule = null;
  const paused = async (p) => {
    const url = p.request.url; asks.push(url);
    const r = rule && (rule.n || 0) < (rule.times || 1) && rule.takes(url) ? rule : null;
    if (!r) return cdp('Fetch.continueRequest', { requestId: p.requestId });
    r.used = url; r.n = (r.n || 0) + 1;
    const a = await r.answer(url);
    return cdp('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: a.code, responseHeaders: [{ name: 'Content-Type', value: 'application/json; charset=utf-8' }], body: Buffer.from(a.body).toString('base64') });
  };
  sock.on('message', (d) => {
    const m = JSON.parse(d);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    if (m.method === 'Fetch.requestPaused') paused(m.params).catch(() => { cdp('Fetch.continueRequest', { requestId: m.params.requestId }).catch(() => { }); });
    if (m.method === 'Runtime.exceptionThrown') { try { pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); } catch { } }
  });
  const cdp = (method, params = {}) => new Promise((res, rej) => {
    const id = ++seq; const tm = setTimeout(() => { pend.delete(id); rej(new Error('cdp timeout: ' + method)); }, 40000);
    pend.set(id, (m) => { clearTimeout(tm); m.error ? rej(new Error(m.error.message)) : res(m.result); });
    sock.send(J({ id, method, params }));
  });
  const evalJs = async (expr) => {
    const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  };
  const RC = realClicker({ evalJs, cdp });   // THE still door: a trusted press, measured, its landing checked; «(…)» = an expression
  const waitFor = async (expr, ms, every = 150) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch { } await sleep(every); } try { return !!(await evalJs(expr)); } catch { return false; } };
  const shot = async (name) => { if (!SHOTS) return; const r = await cdp('Page.captureScreenshot', { format: 'png' }); const f = path.join(SHOTS, name); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); shots.push(f); };
  /** the pane once it stands still: read the same twice in a row, 400 ms apart */
  const still = async () => { let a = await evalJs('window.__pl.pane()'); for (const t0 = Date.now(); Date.now() - t0 < STILL_MS;) { await sleep(400); const b = await evalJs('window.__pl.pane()'); if (J(a) === J(b)) return b; a = b; } return { ...a, moving: true }; };
  const same = (a, b) => a.n === b.n && a.n > 0 && a.tele === b.tele && a.from === b.from && a.to === b.to && a.total === b.total && a.pinned === b.pinned && Math.abs(a.top - b.top) <= 2 && a.on.length > 0 && J(a.on) === J(b.on);

  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try{localStorage.setItem('vibespace.lang', 'en')}catch{}" });
  await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp('Fetch.enable', { patterns: ['*/api/session-history-gap*', '*/api/session-messages*'].map((urlPattern) => ({ urlPattern, requestStage: 'Request' })) });

  /** the page loaded on the bundle `name` (the hub serves it by its own route), the live conversation in a window over the whole workspace */
  const openPage = async (name) => {
    fs.copyFileSync(BUNDLES[name], path.join(wt, 'public/bundle.js'));
    await evalJs('(window.__plGone = 1, true)').catch(() => false);
    await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/?c=${name}` });
    if (!await waitFor('!window.__plGone && !!(window.app && window.app.ready && typeof window.app.attachSession === "function")', APP_MS)) return { up: false, why: 'the app never booted' };
    await evalJs('Promise.resolve(window.app.ready).then(() => true)');
    const served = await evalJs(`fetch([...document.scripts].map((s) => s.src).find((s) => /bundle\\.js/.test(s)) || '/bundle.js').then((r) => r.text()).then((x) => ${J(Object.keys(CURES))}.filter((k) => x.includes(k + ' reverted')))`);
    await evalJs(kitOf(S0));
    await waitFor('!!window.__pl.view()', 2000);   // the saved layout may open the window by itself
    await evalJs(`(window.__pl.view() || window.app.attachSession(${J(S0)}, 'press lands', ${J(CWD)}, { mode: 'chat', backend: 'claude' }), true)`);
    const ready = await waitFor('window.__pl.ready()', PROBE_MS);
    if (!ready) return { up: false, why: 'the view, its composer or its map did not come', served };
    await evalJs(`(() => { const v = window.__pl.view(), id = [...window.app.sessions].find(([, x]) => x === v)[0], w = window.app.wm.windows.get(id), b = document.getElementById('workspace').getBoundingClientRect(), s = w.element.style;
      s.left = '0px'; s.top = '0px'; s.width = b.width + 'px'; s.height = b.height + 'px'; if (w.onResize) w.onResize(); return true; })()`);
    await still();
    return { up: true, served };
  };
  const toTail = async () => { await evalJs('Promise.resolve(window.__pl.view().jumpToBottom()).then(() => true)'); const ok = await waitFor('window.__pl.atTail()', LAND_MS); await still(); return ok; };
  let k = 0; const word = () => `PRL${(++k).toString(36)}x${Date.now().toString(36)}`;
  /** typed into the composer, sent with Enter */
  const say = async (text) => {
    const at = await RC('(window.__pl.view()._chatInput._textarea)');
    await cdp('Input.insertText', { text });
    await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: '\r' });
    await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    return at;
  };
  /** the map's list opened by its button, the row `expr` names pressed — once the list is ON SHOW: a popover is in the page at once and stands hidden
   *  until its first frame (createPopover), and a hidden row is under no pointer. `miss` = why the last press did not land */
  let miss = '';
  const onShow = (expr) => `(() => { const e = ${expr}; return !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility === 'visible'; })()`;
  const press = async (expr, what) => { const ok = await RC(`(${expr})`) === true; if (!ok) miss = `${what}: ${(RC.lastMiss && RC.lastMiss.why) || 'not in the page'}`; return ok; };
  const pressRow = async (expr) => {
    miss = '';
    await evalJs("(document.querySelectorAll('.chat-minimap-toc').forEach((p) => p.remove()), true)");   // a list a missed press left open: its button would close it
    if (!await press('window.__pl.view()._chatMinimap._tocBtn', 'the list\'s button')) return false;
    if (!await waitFor(onShow(expr), 3000)) { miss = 'the row was not on show in 3 s'; return false; }
    return press(expr, 'the row');
  };
  /** an ordinary press: the row of a turn far up (a tenth of the list) — its line's own card comes on the screen */
  const early = () => evalJs('(() => { const L = window.__pl.listed(), i = Math.floor(L.length / 10); return { i, line: L[i].line, n: L.length }; })()');
  const goFar = async () => { const e = await early(); const pressed = await pressRow(`window.__pl.rowAt(${e.i})`); const landed = await waitFor(`window.__pl.view()._teleported && window.__pl.lineShown(${e.line})`, LAND_MS); await still(); return { ...e, ok: pressed && landed, miss }; };

  // ── (b) A PRESS ON A TURN MADE WHILE THE PAGE WAS OPEN ──
  // `over` = its turn has ended, its row has learned its line; else the turn waits for an Allow, given at the scene's end.
  // The hub places the cards of one ended turn at a time, and the first ones after a start ask for the loaded cards too, for some seconds; a turn that ends
  // meanwhile is placed with the NEXT turn's end (src/server/card-lines.js turnEnded). The scene before has only just ended its turn: `ends` = the turns it took
  const sceneRow = async ({ red = false, placeGone = false, over = false } = {}) => {
    const w = word(), rid = 'ask-' + w, tail = await toTail();
    await say(`${over ? '' : 'ASK: '}please go on ${w}`);
    let answered = await waitFor(`window.__pl.shown(${J(w)}).drawn && ${over ? `window.__pl.answered(${J(w)})` : `window.__pl.asked(${J(rid)})`}`, TURN_MS), ends = 1;
    const lined = () => waitFor(`(window.__pl.liveRow(${J(w)}) || {}).line != null`, LINED_MS);
    while (over && answered && !await lined() && ends < 4) { const next = word(); await say(`and then ${next}`); answered = await waitFor(`window.__pl.answered(${J(next)})`, TURN_MS); ends++; }
    const row = await evalJs(`window.__pl.liveRow(${J(w)})`);
    const far = await goFar(), gone = !(await evalJs(`window.__pl.shown(${J(w)}).drawn`)), n0 = asks.length;
    if (placeGone) rule = { takes: (u) => u.includes('/api/session-messages') && /[?&]offset=/.test(u), answer: async () => ({ code: 200, body: J({ messages: [], total: 0 }) }) };
    const pressed = await pressRow(`window.__pl.rowOf(${J(w)})`), t0 = Date.now();
    const came = await waitFor(`window.__pl.shown(${J(w)}).onScreen`, red ? RED_MS : LAND_MS), ms = Date.now() - t0;
    await still();
    const shown = await evalJs(`window.__pl.shown(${J(w)})`), used = rule && rule.used ? 1 : 0; rule = null;
    if (!over) { ctl.send(J({ type: 'permission-response', sessionId: S0, requestId: rid, approved: true })); for (const t1 = Date.now(); lineOf(`OUT-${w}`) == null && Date.now() - t1 < TURN_MS;) await sleep(100); }
    const wire = asks.slice(n0).map((u) => u.replace(/^.*\/api\//, '').replace(/&(cwd|backendSessionId|claudeSessionId|sid)=[^&]*/g, ''));
    return { formed: tail && answered && !!row && (over ? row.line === lineOf(w) : row.line === null) && far.ok && gone && pressed, ends, miss, row, far, came, ms, shown, used, wire, empty: wire.filter((u) => /startLine=(NaN|undefined|null|&|$)/.test(u)).length, said: await evalJs('window.__pl.row()') };
  };
  // ── (a) A JUMP WHOSE REPLY DOES NOT HOLD ITS TARGET ──
  const GAP = (u) => u.includes('/api/session-history-gap') && /[?&]startLine=\d+/.test(u);
  const FAIL = {
    refused: { takes: GAP, answer: async () => ({ code: 503, body: J({ error: 'transcript-unreadable', code: 'transcript-unreadable' }) }) },
    elsewhere: { times: 2, takes: GAP, answer: async (u) => { const x = new URL(u); x.searchParams.set('startLine', String(Number(x.searchParams.get('startLine')) + 3000)); const r = await fetch(x); return { code: r.status, body: await r.text() }; } },
    empty: { takes: (u) => u.includes('/api/session-messages') && /[?&]offset=/.test(u), answer: async () => ({ code: 200, body: J({ messages: [], total: 0 }) }) },
  };
  // a page that begins past the asked line is asked once more, as one that keeps the rest of a message begun above it (主开发 r16099): both are answered from elsewhere
  const sceneFail = async (how, { red = false } = {}) => {
    const tail = await toTail(), quiet = await waitFor("window.__pl.row() === ''", ROW_MS), before = await still(), e = await early();   // the line of the scene before has left: what is read below is this scene's
    rule = { ...FAIL[how] };
    const pressed = how === 'empty' ? (await evalJs('Promise.resolve(window.__pl.view().jumpToIndex(40)).then(() => true, () => true)')) : await pressRow(`window.__pl.rowAt(${e.i})`);
    for (const t0 = Date.now(); !rule.used && Date.now() - t0 < LAND_MS;) await sleep(50);
    const spoke = await waitFor('/^Couldn/.test(window.__pl.row())', red ? RED_MS : LAND_MS);
    const said = await evalJs('window.__pl.row()'), after = await still(), used = !!rule.used; rule = null;
    return { formed: tail && quiet && pressed === true && used && !before.moving, miss, same: same(before, after), quiet, spoke, said, before, after };
  };
  // ── (c) AN EDIT FOR A CARD A JUMP BROUGHT ──
  const sceneEdit = async ({ red = false } = {}) => {
    const w = word(), id = 'toolu_' + w, rid = 'ask-' + w, tail = await toTail();
    await say(`ASK: may you list the folder? ${w}`);
    const asked = await waitFor(`window.__pl.asked(${J(rid)})`, TURN_MS), line = lineOf(`"id":"${id}"`);
    const far = await goFar(), gone = (await evalJs(`window.__pl.call(${J(id)})`)).n === 0;
    await evalJs(`Promise.resolve(window.__pl.view().jumpToFileMatch({ line: ${line}, ts: Date.now() })).then(() => true)`);
    const there = await waitFor(`window.__pl.call(${J(id)}).n === 1`, LAND_MS);
    await still();
    const before = await evalJs(`window.__pl.call(${J(id)})`);
    ctl.send(J({ type: 'permission-response', sessionId: S0, requestId: rid, approved: true }));
    let ran = null; for (const t0 = Date.now(); (ran = lineOf(`OUT-${w}`)) == null && Date.now() - t0 < TURN_MS;) await sleep(100);
    const t0 = Date.now(), changed = await waitFor(`window.__pl.call(${J(id)}).outcome`, red ? RED_MS : LAND_MS);
    return { id, formed: tail && asked && Number.isInteger(line) && far.ok && gone && there && before.byLine && !before.outcome && ran != null, far, line, before, changed, ms: Date.now() - t0, after: await evalJs(`window.__pl.call(${J(id)})`), tele: await evalJs('!!window.__pl.view()._teleported') };
  };
  // ── (d) AN ANSWER HALF TYPED ON A CARD A JUMP BROUGHT ── (the card of a scene (c), its call over: `id`)
  const TYPED = 'half an ans', ASK = { requestId: 'ask-typed', toolName: 'AskUserQuestion', kind: 'user_input', input: {}, questions: [{ question: 'Which folder should I list?', header: 'Folder', multiSelect: false, options: [{ label: 'work', description: 'the project' }, { label: 'home', description: 'everything' }] }] };
  const sceneTyped = async (id, { pic = null } = {}) => {
    const edit = (fields) => evalJs(`window.__pl.edit(${J(id)}, ${J(fields)})`), box = `window.__pl.box(${J(id)})`;
    await edit({ status: 'pending', permission: ASK });   // the call waits for its answer again: folded with the steps when it was over, it stands open with the next frame's fold
    const asked = await waitFor(`!!${box} && ${box}.getClientRects().length > 0`, LAND_MS), pressed = asked && await RC(`(${box})`) === true, missed = pressed ? null : { asked, why: (RC.lastMiss || {}).why || null };
    if (pressed) await cdp('Input.insertText', { text: TYPED });
    const typed = await evalJs(`(() => { const b = window.__plBox = ${box}; return !!b && b.value; })()`);
    await edit({ taskInfo: { status: 'running', toolUses: 3 } }); await edit({ taskInfo: { status: 'running', toolUses: 4 } });
    const after = await evalJs(`(() => { const b = ${box}; return { same: !!b && b === window.__plBox, value: b ? b.value : null, focus: !!b && document.activeElement === b, uses: window.__pl.callEl(${J(id)})._rawMsg.taskInfo.toolUses }; })()`);
    if (pic) await shot(pic);
    await edit({ status: 'complete', permission: { ...ASK, resolved: 'allowed' } });
    const over = await evalJs(`!${box} && !window.__plBox.isConnected`);
    return { formed: asked && pressed && typed === TYPED, missed, typed, after, over };
  };
  // ── (f) A FOR-YOU ITEM ASKED ABOVE THE LOADED PART ── filed 1.5 s before a turn's own record (inside the landing's 2 s): a tenth down the map; `before` = an
  // hour before the file's first record; `unread` = a sixth down the map (a fifth is the last that surely stands above the list of this file), the reader standing at the tenth, and the first page of its lines refused
  const sceneAsk = async ({ before = false, unread = false } = {}) => {
    const stands = unread ? (await goFar()).ok : await toTail();
    const e = await evalJs(`(() => { const v = window.__pl.view(), L = window.__pl.listed(), i = Math.floor(L.length / ${unread ? 6 : 10}); return { line: L[i].line, ts: L[i].ts, first: L[0].ts, begins: v._gapBounds.tailStartLine }; })()`);
    await evalJs("(document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove()), true)");
    const was = await still(), n0 = asks.length;
    if (unread) rule = { ...FAIL.refused };
    const item = { id: 'ut-presslands0f', status: 'open', kind: 'action', urgency: 'normal', origin: 'agent', by: 'agent', sessionKey: 'claude:' + SID, text: 'May I go on?', createdAt: before ? e.first - 3600e3 : e.ts - 1500 };
    const res = await evalJs(`Promise.resolve(window.__pl.view().landOnItem(${J(item)}))`);
    const said = await evalJs("[...document.querySelectorAll('#global-toasts .global-toast-body')].map((x) => x.textContent).join(' | ')"), used = rule ? !!rule.used : null; rule = null;
    const now = await still();
    return { formed: stands && e.line < e.begins && !was.moving && used !== false, ...e, res, said, same: same(was, now), was, now, shown: await evalJs(`window.__pl.lineShown(${e.line})`), tele: await evalJs('!!window.__pl.view()._teleported'), atTail: await evalJs('window.__pl.atTail()'), wire: asks.slice(n0).map((u) => (/startLine=\d+/.exec(u) || [''])[0]).filter(Boolean) };
  };
  const NO_RECORD = "Asked before this conversation's record was kept", NOT_READ = "Couldn't load that part of the conversation";

  console.log('THE PAGE OF THIS TREE (en, 1280×900)');
  const F = await openPage('fix');
  check(`the live conversation opened with its composer and its whole map, on this tree's own page (cures taken out: ${J(F.served)})`, F.up === true && J(F.served) === '[]', F);
  if (!F.up) throw new Error('the page did not come up: ' + F.why);
  // (e) the position pill at the newest message: hidden = not drawn. `cut` = its line taken out of the page's own stylesheet for one read, then put back
  const pill = (cut) => evalJs(`(() => { const p = window.__pl.view()._posIndicator, find = () => [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules].map((r, i) => ({ s, r, i })); } catch { return []; } }).find((x) => x.r.selectorText === '.chat-pos-indicator.hidden');
    const at = find(), css = at && at.r.cssText; if (${cut} && at) at.s.deleteRule(at.i);
    const out = { ruled: !!at, off: p.classList.contains('hidden'), drawn: p.getClientRects().length > 0, words: p.textContent };
    if (${cut} && at) at.s.insertRule(css, at.i); return { ...out, back: !!find() }; })()`);
  const e0 = await toTail() && await pill(false), e1 = await pill(true);
  check(`(e) at the newest message the position pill is off and NOT drawn; RED (its line of the stylesheet taken out): a box stands over the chat (drawn ${e1.drawn}, words «${e1.words}»)`, !!e0 && e0.ruled && e0.off && !e0.drawn && e1.off && e1.drawn && e1.back, { e0, e1 });
  const b1 = await sceneRow();
  await shot('press-lands-live-turn.png');
  check(`(b) a message sent with the page open, its turn not over, has its row on the map — its card ${b1.row && b1.row.id ? 'known' : 'NOT known'}, its place in the hub's list ${b1.row && b1.row.place}, its file line ${b1.row && b1.row.line == null ? 'not known before the turn\'s end' : b1.row && b1.row.line}; from a view far up (line ${b1.far.line} of the file, reached by an ordinary press) a press on that row puts the message ON THE SCREEN (${b1.ms} ms), and no ask carried an empty number (${b1.empty})`,
    b1.formed && !!b1.row.id && Number.isInteger(b1.row.place) && b1.shown.onScreen && b1.empty === 0, b1);
  const b2 = await sceneRow({ placeGone: true });
  check(`(b) its place answered EMPTY (the hub's page of that place holds it no longer; answered so ${b2.used} time): the map is asked again, the row has its line by then, and the press still lands — the message drawn by its file line (${b2.shown.byLine}) and ON THE SCREEN (${b2.ms} ms); no ask with an empty number (${b2.empty})`,
    b2.formed && b2.used === 1 && b2.shown.onScreen && b2.shown.byLine && b2.empty === 0 && b2.wire.some((u) => /fullturnmap=1/.test(u)), b2);
  const b3 = await sceneRow({ over: true });
  check(`(b) its turn over, the row has the line of its record (${b3.row && b3.row.line}; turns' ends it took: ${b3.ends}), and the press puts the message ON THE SCREEN (${b3.ms} ms); no ask with an empty number (${b3.empty})`, b3.formed && b3.shown.onScreen && b3.empty === 0, b3);
  const WORDS = { refused: ["Couldn't jump there — the conversation history could not be read", 'the hub refuses the read (503)'], elsewhere: ["Couldn't load that part of the conversation", 'the hub answers with another part of the file'], empty: ["Couldn't load that part of the conversation", 'the index road is answered with no message'] };
  for (const how of Object.keys(FAIL)) {
    const a = await sceneFail(how);
    if (how === 'refused') await shot('press-lands-failed-jump.png');
    check(`(a) a jump, ${WORDS[how][1]}: the pane shows the very ${a.after.on.length} card(s) it showed, at the same place (${a.before.top} → ${a.after.top}), its ${a.after.n} cards all there, and the page says «${a.said}»`,
      a.formed && a.same && a.said.startsWith(WORDS[how][0]), a);
  }
  const c1 = await sceneEdit();
  await shot('press-lands-allowed-elsewhere.png');
  check(`(c) a call's card drawn by a jump to its line ${c1.line} («${c1.before.status}», no outcome), Allow given from another window: the card on this screen shows the call's outcome (${c1.ms} ms after it ran; «${c1.after.status}»), one card for the call, the reader still where the jump landed`,
    c1.formed && c1.changed && c1.after.n === 1 && c1.after.byLine && c1.after.status !== c1.before.status && c1.tele, c1);
  const d1 = c1.formed ? await sceneTyped(c1.id, { pic: 'press-lands-half-typed.png' }) : { formed: false, after: {} };
  check(`(d) a question on that card, «${d1.typed}» typed into its box, two more edits of the card (its record says ${d1.after.uses} uses): the same box, «${d1.after.value}» in it, still focused; the question over, the card is drawn again without it`,
    d1.formed && d1.after.same && d1.after.value === TYPED && d1.after.focus && d1.after.uses === 4 && d1.over, d1);
  const f1 = await sceneAsk();
  await shot('press-lands-old-ask.png');
  check(`(f) a For-you item asked at line ${f1.line} of the file, the hub's list beginning at line ${f1.begins}: the record that filed it is ON THE SCREEN (${f1.res}), and nothing is said of a record that was not kept («${f1.said}»)`, f1.formed && f1.res === 'record' && f1.shown && f1.tele && f1.said === '', f1);
  const f2 = await sceneAsk({ before: true });
  check(`(f) one asked before the file's first line: the newest messages, and «${f2.said.slice(0, 60)}» — said after that line was read (${f2.wire.join()})`, f2.formed && f2.res === 'end' && f2.atTail && f2.said.startsWith(NO_RECORD) && f2.wire.join() === 'startLine=0', f2);
  const f3 = await sceneAsk({ unread: true });
  check(`(f) one whose lines could not be read (503), the reader standing far up: the pane shows the very ${f3.now.on.length} card(s) it showed, at the same place (${f3.was.top} → ${f3.now.top}), and the page says «${f3.said}»`, f3.formed && f3.res === null && f3.same && f3.tele && f3.said === NOT_READ, f3);

  const ownErrors = pageErrors.slice();   // this tree's page alone: a red copy may throw where its cure stood
  console.log('THE REDS: each cure taken out of a copy of the page, its own scene');
  const R = await openPage('row');
  check(`the page without the cures of (b) and of (f)'s third is served (${J(R.served)})`, R.up === true && J(R.served) === '["row"]', R);
  if (R.up) { const r = await sceneRow({ red: true }); check(`RED (b): the press asks the hub for line «NaN» (${r.empty} ask) and the message is NOT on the screen (drawn: ${r.shown.drawn})`, r.formed && r.empty >= 1 && !r.shown.onScreen, r); }
  if (R.up) { const r = await sceneAsk({ unread: true }); check(`RED (f), as released: the same item, its lines not read, takes the reader to the newest messages (${r.res})`, r.formed && r.res === 'end' && r.atTail && !r.same, r); }
  const T = await openPage('target');
  check(`the page without (a)'s cure is served (${J(T.served)})`, T.up === true && J(T.served) === '["target"]', T);
  if (T.up) for (const how of Object.keys(FAIL)) { const r = await sceneFail(how, { red: true }); check(`RED (a), ${WORDS[how][1]}: the pane does NOT show what it showed (cards ${r.before.n} → ${r.after.n}, place ${r.before.top} → ${r.after.top})`, r.formed && !r.same, r); }
  if (T.up) { const c = await sceneEdit(), r = c.formed ? await sceneTyped(c.id) : { formed: false, after: {} }; check(`RED (d): the same two edits draw the card again — another box, «${r.after.value}» in it: the typed words are gone`, r.formed && !r.after.same && r.after.value === '', r); }
  const I = await openPage('id');
  check(`the page without the cures of (c) and of (f)'s first is served (${J(I.served)})`, I.up === true && J(I.served) === '["id"]', I);
  if (I.up) { const r = await sceneEdit({ red: true }); check(`RED (c): the card a jump brought stays as it was drawn («${r.after.status}», the outcome not shown) though the call ran`, r.formed && !r.changed && !r.after.outcome, r); }
  if (I.up) { const r = await sceneAsk(); check(`RED (f), its lines not looked at: the first item goes to the newest messages and is told «${r.said.slice(0, 60)}», of a record that stands at line ${r.line}`, r.formed && r.res === 'end' && r.atTail && !r.shown && r.said.startsWith(NO_RECORD), r); }

  if (SHOTS) check(`the pictures are written: ${SHOTS}`, shots.length === 5 && shots.every((f) => fs.existsSync(f) && fs.statSync(f).size > 1000), shots);
  check('no page exception on this tree\'s own page', ownErrors.length === 0, ownErrors.slice(0, 3));
} catch (e) {
  failed++;
  console.error('✗ the suite threw: ' + ((e && e.stack) || e));
} finally {
  // THE ENDS: chrome by its handle, its exit awaited (bound EXIT_MS); the hub and everything it started, by identity; the folders removed
  try { ctl && ctl.close(); } catch { }
  try { sock && sock.close(); } catch { }
  if (chrome && chrome.exitCode === null && chrome.signalCode === null) {
    const gone = new Promise((r) => chrome.once('exit', () => r(true)));
    try { chrome.kill('SIGKILL'); } catch { }
    if (!(await Promise.race([gone, sleep(EXIT_MS).then(() => false)]))) console.log(`  · chrome (pid ${chrome.pid}) had not exited ${EXIT_MS / 1000} s after its kill — hub-boot's end at exit reads it again`);
  }
  try { const st = hub.stop(); if (st && st.left && st.left.length) console.log(`  · the hub's stop left ${st.left.length}: ${J(st.left).slice(0, 300)}`); } catch (e) { console.log(`  · the hub's stop: ${(e && e.message) || e}`); }
  for (const d of [fakeHome, profile, chromeHome, chromeTmp, CWD, copies]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
  cleaned = true;
}
{   // THE REAL HOME IS UNTOUCHED: the hub ran under its own scratch HOME, so the real ~/.claude/projects gained no fixture entry
  const after = (() => { try { return fs.readdirSync(REAL_PROJECTS, { withFileTypes: true }); } catch { return []; } })();
  const added = after.filter((d) => !realBefore.has(d.name)).map((d) => ({ name: d.name, mtimeMs: (() => { try { return fs.statSync(path.join(REAL_PROJECTS, d.name)).mtimeMs; } catch { return Date.now(); } })() }));
  const lit = fixtureLitter(added);
  check(`the real ~/.claude/projects gained no fixture entry (${added.length} new from concurrent real sessions, 0 fixtures)`, lit.offenders.length === 0, lit.offenders.slice(0, 3));
}
if (failed) { try { const L = hub.log().split('\n').filter((l) => /gap|history|transcript|permission|error/i.test(l)); console.error(`the hub's log: ${L.length} lines on the history (the last 20)\n${L.slice(-20).map((l) => '    ' + l.slice(0, 300)).join('\n')}`); } catch { } }
if (SHOTS) console.log(`\nshots: ${SHOTS}`);
console.log(`\n${failed ? `${failed} FAILED` : `ALL PASS (${passed})`}`);
process.exit(failed ? 1 : 0);
