#!/usr/bin/env node
// A LIST THAT BEGINS LATER THAN ITS CONVERSATION, IN A REAL PAGE (row B-54e3, r16897 «the browser walk»). A throwaway hub in a git worktree (own
// data/, a scratch HOME) over a stand-in `claude`, and headless chrome over raw CDP, read with a real wheel. Nothing in the product lets go of a
// list's oldest cards yet, so this run's copy of server.js has a door at its end: a line put into data/cut.ask has the hub lay its cards' lines (src/server/card-lines.js
// place, as at a turn's end; a typed message gets one only with the setting history.rangeCards, which is on here) and take its own step (src/server/history-floor.js cutHead) on the open conversation. The hub holds a conversation whole only once a page has
// attached to its running program, so the page is loaded once more behind each start. The conversations are made up: message k says «Question k» or «Answer k», so the numbers on the page say what is missing or stands twice.
//   ① the list is cut under an open window; up past the cut to the first message and down to the last: at every turn of the wheel the numbers go up by one.
//      View History of the same conversation beside it. Then the hub is started again while they read far up, and both ways are walked once more
//   ② a window that lies wholly before the list: nothing moves at the cut; one notch at its end takes their card on by that notch and by no more, by one read of the
//      file's lines; from there down to the last message, and the arrow goes to the newest. RED: a page that does not know that its window ends before the list
//   ③ two windows of one conversation: one follows the end, the other lost its socket before the cut and a new message, and comes back
// Not here: a chip and a For-you item older than the list (scripts/test-chat-floor.mjs, scripts/test-chat-press-lands-chrome.mjs scene f). The fast twins: test-chat-floor, test-chat-floor-down.
// PNGs only into $VS_UI_SHOTS_DIR (the kit's `--shots`).
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratchDir, fixtureSid, realClicker, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE } from './scratch.mjs';
import { buildClientBundle } from './client-bundle.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { fixtureLitter } = require('../src/fixture-guard.js'), REAL_PROJECTS = path.join(os.homedir(), '.claude', 'projects'), realOnes = () => { try { return fs.readdirSync(REAL_PROJECTS); } catch { return []; } }, realBefore = new Set(realOnes());   // the names alone: the hub runs under a home of its own
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker(), J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 15000, step = 100) => { const t = Date.now() + ms; for (;;) { let v = null; try { v = await fn(); } catch { } if (v) return v; if (Date.now() > t) return null; await sleep(step); } };
const SHOTS = process.env.VS_UI_SHOTS_DIR || null;

const TMP = scratchDir('stmp-chat-floor-chrome'); fs.chmodSync(TMP, 0o700);
const VNC_ENV = await vncEnv(), [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('chat-floor-wt'), wt = path.join(root, 't'), home = path.join(root, 'home'), bin = path.join(root, 'stub'), chromeHome = path.join(root, 'chrome-home'), CWD = path.join(root, 'work'), copies = path.join(root, 'copies');
const projects = path.join(home, '.claude', 'projects', CWD.replace(/[/._]/g, '-'));
for (const d of [bin, chromeHome, CWD, copies, projects, path.join(home, '.claude', 'sessions'), path.join(home, '.config'), path.join(home, '.vibespace')]) fs.mkdirSync(d, { recursive: true });

// ── the conversations: 900 messages each, one record a message, so the message k stands on line k - 1 ──
// (no uuid ends in …-000000000001: that one is the stream's stand-in, and a card with it never learns its line)
const N = 900, CUT = 600, CONVS = { up: ['f100a1', 'Upward'], down: ['f100a2', 'Downward'], blind: ['f100a3', 'Blind'], two: ['f100a4', 'Twofold'] }, WORDS = 'The outline keeps its sections in the order the team reads them, each with its owner, its open questions and the date it is due.';
const idOf = (k) => fixtureSid(CONVS[k][0]), fileOf = (k) => path.join(projects, idOf(k) + '.jsonl'), T0 = Date.now() - 86400e3;
for (const k of Object.keys(CONVS)) fs.writeFileSync(fileOf(k), Array.from({ length: N }, (_, i) => {
  const n = i + 1, q = n % 2 === 1, base = { uuid: `${idOf(k).slice(0, 8)}-0000-4000-8000-1${String(n).padStart(11, '0')}`, timestamp: new Date(T0 + n * 60000).toISOString(), sessionId: idOf(k), cwd: CWD }, text = `${q ? 'Question' : 'Answer'} ${n} of ${CONVS[k][1]}. ${WORDS}`;
  return J(q ? { ...base, type: 'user', message: { role: 'user', content: text } } : { ...base, type: 'assistant', message: { id: `msg_${k}_${n}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text }] } }) + '\n';
}).join(''));

// ── the stand-in: it goes on with the conversation it is given; a line typed to it is written down as the program writes it, and answered with the next number ──
fs.writeFileSync(path.join(bin, 'claude'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { randomUUID } = require('crypto'), args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.281 (Claude Code) stub'); process.exit(0); }
if (args.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
const SID = args[args.indexOf('--resume') + 1], FILE = path.join(${J(projects)}, SID + '.jsonl'), MODEL = 'claude-fable-5', usage = { input_tokens: 1, output_tokens: 1 };
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
const write = (o) => { const r = { parentUuid: null, isSidechain: false, userType: 'external', cwd: process.cwd(), sessionId: SID, version: '2.1.281', ...o, uuid: randomUUID(), timestamp: new Date().toISOString() }; fs.appendFileSync(FILE, JSON.stringify(r) + '\\n'); return r; };
out({ type: 'system', subtype: 'init', session_id: SID, model: MODEL, cwd: process.cwd(), tools: [], mcp_servers: [], permissionMode: 'default', claude_code_version: '2.1.281', apiKeySource: 'none' });
let buf = '';
process.stdin.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); let m = null; try { m = JSON.parse(line); } catch { } if (m) take(m, line); } });
process.stdin.on('end', () => process.exit(0));
function take(m, line) {
  if (m.type === 'control_request') { out({ type: 'control_response', response: { subtype: 'success', request_id: m.request_id } }); return; }
  const w = m.type === 'user' && /Question (\\d+) of (\\w+)/.exec(line); if (!w) return;
  write({ type: 'user', message: m.message });
  setTimeout(() => {
    const n = Number(w[1]) + 1; out({ ...write({ type: 'assistant', message: { id: 'msg_live_' + n, type: 'message', role: 'assistant', model: MODEL, content: [{ type: 'text', text: 'Answer ' + n + ' of ' + w[2] + '. Noted.' }], stop_reason: 'end_turn', usage } }), session_id: SID, parent_tool_use_id: null });
    out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 5, num_turns: 1, result: 'done', session_id: SID, total_cost_usd: 0, usage });
  }, 200);
}
`, { mode: 0o755 });

// ── the hub: a copy of the tree with the door at the end of its server.js, and the page's two bundles ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'package.json', 'server.js']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules')); fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
fs.writeFileSync(path.join(wt, 'data', 'settings.json'), J({ 'history.rangeCards': true }));   // a typed message learns its line only with it, and a list is cut only where every card before the cut has one
const ASK = path.join(wt, 'data', 'cut.ask'), SAID = path.join(wt, 'data', 'cut.said');
fs.appendFileSync(path.join(wt, 'server.js'), `
let cutting = false; setInterval(async () => {   // this run's own door (scripts/test-chat-floor-chrome.mjs): the hub's step on an open conversation
  if (cutting) return; let q; try { q = JSON.parse(fs.readFileSync(${J(ASK)}, 'utf8')); fs.unlinkSync(${J(ASK)}); } catch { return; }
  cutting = true; let r; const lines = []; try {
    const s = [...activeSessions.values()].find((x) => (x.claudeSessionId || x.backendSessionId) === q.conv), st = fs.statSync(q.file);
    for (let i = 0; s && !q.look && i < 10; i++) { const p = await require('./src/server/card-lines.js').place(s); lines.push(p.said || p.placed); if (p.said) break; }
    const card = s && s._normalizer.messages.find((m) => m.srcLine === q.line);
    r = q.look ? { floor: (s && s._historyFloor) || null, held: s ? s._normalizer.messages.length : null, total: s ? s._normalizer.total : null } : !card ? { refused: 'no card at that line', held: s ? s._normalizer.messages.length : null, lines } : require('./src/server/history-floor.js').cutHead(s, { id: card.id, line: q.line, byte: q.byte, ino: st.ino, dev: st.dev }); if (r.refused) r.lines = lines;
  } catch (e) { r = { threw: String((e && e.stack) || e) }; } finally { cutting = false; }
  fs.writeFileSync(${J(SAID + '.new')}, JSON.stringify(r)); fs.renameSync(${J(SAID + '.new')}, ${J(SAID)});
}, 40).unref();
`);
const FLOOR_JS = path.join(wt, 'src/lib/chat-floor.js'), KNOWS = '_endsBelowFloor() { return !this._teleported && ', was = fs.readFileSync(FLOOR_JS, 'utf8');
buildClientBundle({ repo, root: wt, outFile: path.join(copies, 'fix.js') });
ok(was.split(KNOWS).length === 2, 'the red page is made by one edit of the page\'s own rule', was.split(KNOWS).length - 1);
fs.writeFileSync(FLOOR_JS, was.replace(KNOWS, () => '_endsBelowFloor() { return !(window.__blind = true) && ')); buildClientBundle({ repo, root: wt, outFile: path.join(copies, 'blind.js') }); fs.writeFileSync(FLOOR_JS, was);
const serve = (name) => fs.copyFileSync(path.join(copies, name + '.js'), path.join(wt, 'public', 'bundle.js')); serve('fix');
const ENV = { ...strippedEnv(), ...VNC_ENV }, boot = (log) => startHub({ root, tree: wt, port: PORT, log, env: { ...ENV, HOME: home, CLAUDE_CMD: path.join(bin, 'claude'), PATH: `${bin}:${ENV.PATH || process.env.PATH}`, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1', VS_NO_REAL_CLI: '1' } });
let hub = boot('hub');
/** the door: the hub's step at the message `CUT + 1`, or (`look`) where its list stands */
const door = async (k, o) => { fs.rmSync(SAID, { force: true }); const text = fs.readFileSync(fileOf(k), 'utf8').split('\n').slice(0, CUT).join('\n') + '\n'; fs.writeFileSync(ASK + '.new', J({ conv: idOf(k), file: fileOf(k), line: CUT, byte: Buffer.byteLength(text), ...o })); fs.renameSync(ASK + '.new', ASK); return until(() => JSON.parse(fs.readFileSync(SAID, 'utf8')), 10000, 40); };
const cut = (k) => door(k, {}), look = (k) => door(k, { look: true });

// ── the browser: each window of a person is a tab of its own ──
const { child: chrome } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling',
  `--user-data-dir=${path.join(root, 'chrome')}`, 'about:blank'], { stdio: 'ignore', suite: 'test-chat-floor-chrome', env: { ...driverEnv(process.env, { runnerNames: false, tmp: TMP }), HOME: chromeHome } });
let ended = false; const end = () => { if (ended) return; ended = true; try { chrome.kill('SIGKILL'); } catch { } };
process.on('exit', end);
const pend = new Map(), pageErrors = [], shots = []; let seq = 0;
armWatchdog({ capMs: 420e3, exit: () => { end(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) });
await hub.ready();
const WebSocket = require('ws'), info = async (what) => (await fetch(`http://127.0.0.1:${CDP_PORT}/json${what}`)).json();
const line = async (url) => {
  const sock = new WebSocket(url, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r, j) => { sock.on('open', r); sock.on('error', j); });
  sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); });
  return (method, params = {}) => new Promise((res, rej) => { const id = ++seq, tm = setTimeout(() => { pend.delete(id); rej(new Error('cdp timeout: ' + method)); }, 30000); pend.set(id, (m) => { clearTimeout(tm); m.error ? rej(new Error(m.error.message)) : res(m.result); }); sock.send(J({ id, method, params })); });
};
/** what the page is asked: the numbers on it, where a card stands, what it asked the hub for (`__at`: the card at the pane's edge as each ask went out) */
const KIT = `window.__asks = []; window.__at = []; { const f = window.fetch; window.fetch = function (u) { try { const s = String((u && u.url) || u); if (/\\/api\\/session-(messages|history-gap)\\?/.test(s)) window.__at[window.__asks.push(s) - 1] = window.__w.edge()[0]; } catch { } return f.apply(this, arguments); }; }
window.__w = {
  conv: null, over: false,
  view() { return [...(window.app?.sessions?.values?.() || [])].filter((v) => v && v._messageList && !!v._readOnly === this.over && v._getSessionIds().backendSessionId === this.conv).at(-1) || null; },
  win() { const v = this.view(); return [...window.app.sessions].find(([, x]) => x === v)?.[0]; },
  num(e) { const m = /(?:Question|Answer) (\\d+) of/.exec(e.textContent); return m ? Number(m[1]) : null; },
  cards() { return [...this.view()._messageList.querySelectorAll('.chat-msg')].filter((e) => e.getClientRects().length > 0 && this.num(e) !== null); },
  top() { return this.view()._messageList.getBoundingClientRect().top; },
  edge() { const t = this.top(), e = this.cards().find((c) => c.getBoundingClientRect().bottom > t + 1); return e ? [this.num(e), Math.round(e.getBoundingClientRect().top - t)] : null; },
  where(n) { const e = this.cards().find((c) => this.num(c) === n); return e ? Math.round(e.getBoundingClientRect().top - this.top()) : null; },
  busy() { const v = this.view(); return !!(v._loading || v._gapDownLoading || v._teleOut || v._seekSentinel?._gapLoading || v._picture); },
  state() { const v = this.view(), l = v._messageList, ns = this.cards().map((e) => this.num(e)), i = ns.findIndex((n, k) => k && n !== ns[k - 1] + 1);
    return { from: ns[0], to: ns.at(-1), n: ns.length, torn: i < 0 ? null : ns.slice(Math.max(0, i - 2), i + 2), edge: this.edge(), st: Math.round(l.scrollTop), room: Math.round(l.scrollHeight - l.scrollTop - l.clientHeight), tele: !!v._teleported, pinned: !!v._pinned, place: [v._windowStart, v._windowEnd, v._total], floor: v._historyFloor ? v._historyFloor.at : null, said: v._historyStatus?.isConnected && !v._historyStatus.classList.contains('hidden') ? v._historyStatus.textContent : '' }; },
  asked(from) { return window.__asks.slice(from).map((s) => new URL(s, location.origin)).filter((u) => u.searchParams.get('backendSessionId') === this.conv && !u.searchParams.has('fullturnmap') && !u.searchParams.has('info')).map((u) => (u.pathname.endsWith('messages') ? 'list:' + u.searchParams.get('offset') : 'lines:' + (u.searchParams.get('want') ?? '-'))); },
}; true`;
const tab = async () => {
  const all = await line((await info('/version')).webSocketDebuggerUrl), { targetId } = await all('Target.createTarget', { url: 'about:blank', newWindow: true });
  const cdp = await line((await until(async () => (await info('')).find((t) => t.id === targetId), 10000)).webSocketDebuggerUrl);
  const ev = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Emulation.setFocusEmulationEnabled', { enabled: true }); await cdp('Emulation.setDeviceMetricsOverride', { width: 1100, height: 800, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  for (const source of ['try { localStorage.setItem(\'vibespace.lang\', \'en\'); } catch {}', KIT]) await cdp('Page.addScriptToEvaluateOnNewDocument', { source });
  const T = { ev, cdp, press: realClicker({ evalJs: ev, cdp }), state: () => ev('window.__w.state()') };
  T.go = async () => { await ev('(window.__gone = true)'); await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` }); return until(() => ev('!window.__gone && !!(window.app && app.wm && app.ws && app.ws.connected) && !document.getElementById(\'loading-screen\')'), 60000, 200); };
  /** the live window of a conversation, over the whole workspace: its program is started where none runs, and the page loaded once more, for the hub reads the file whole
   *  only for a page that attaches (`live`: the one that runs already); `over`: View History of it */
  T.open = async (k, { over = false, live = null } = {}) => {
    const starts = !over && !live && !(await ev(`(window.__w.conv = ${J(idOf(k))}, window.__w.over = false, !!window.__w.view())`));
    await ev(`(window.__w.conv = ${J(idOf(k))}, window.__w.over = ${over}, true)`);
    if (over) await ev(`(app.viewSession(${J(idOf(k))}, ${J(CWD)}, 'History of it', { backend: 'claude', backendSessionId: ${J(idOf(k))} }), true)`);
    else if (await until(() => ev('!!window.__w.view()'), 1500)) { /* the layout brought it */ } else if (live) await ev(`(app.attachSession(${J(live)}, ${J(CONVS[k][1])}, ${J(CWD)}, { mode: 'chat', backend: 'claude', backendSessionId: ${J(idOf(k))} }), true)`);
    else await ev(`(app.resumeSession(${J(idOf(k))}, ${J(CWD)}, ${J(CONVS[k][1])}, { mode: 'chat', backend: 'claude', backendSessionId: ${J(idOf(k))} }), true)`);
    const up = await until(() => ev(`(() => { const w = window.__w, v = w.view(); return !!v && w.cards().length > 5 && !w.busy() && (${over} || !!v._chatInput); })()`), 40000);
    await ev(`(() => { const id = window.__w.win(), w = app.wm.windows.get(id), b = document.getElementById('workspace').getBoundingClientRect(), s = w.element.style; app.wm.focusWindow(id); s.left = '0px'; s.top = '0px'; s.width = b.width + 'px'; s.height = b.height + 'px'; w.onResize?.(); return true; })()`);
    await sleep(700); if (!starts || !up) return up;
    const sid = await ev('window.__w.view().sessionId'); await sleep(800); await T.go(); return T.open(k, { live: sid });   // …and the layout, saved by then, may bring the window by itself
  };
  T.idle = () => until(() => ev('!window.__w.busy()'), 15000, 40);
  /** a real turn of the wheel over the middle of the list */
  T.wheel = async (deltaY) => { const p = await ev(`(() => { const l = window.__w.view()._messageList, b = l.getBoundingClientRect(), x = Math.round(b.x + b.width / 2), y = Math.round(b.y + b.height / 2); return { x, y, on: l.contains(document.elementFromPoint(x, y)) }; })()`); if (!p.on) throw new Error('the pointer is not over the list'); await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: p.x, y: p.y, deltaX: 0, deltaY }); };
  /** the wheel turned one way until `there` says so; at every turn the numbers go up by one → { turns, torn, last } */
  T.roll = async (dir, there, most = 90) => { const torn = []; let s = await T.state(), n = 0; for (; n < most && !there(s); n++) { await T.wheel(dir * 2400); await sleep(130); await T.idle(); s = await T.state(); if (s.torn) torn.push({ turn: n, ...s }); } return { there: !!there(s), turns: n, torn: torn.slice(0, 2), last: s }; };
  T.shot = async (name) => { if (!SHOTS) return; await cdp('Page.bringToFront'); await sleep(300); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); shots.push(name); };
  return T;
};
const atFirst = (s) => s.from === 1 && s.st <= 1, atLast = (last) => (s) => s.to === last && s.room <= 2, well = (r) => r.there && r.torn.length === 0;
const LIST_FROM = (asks) => asks.filter((a) => a.startsWith('list:')).map((a) => Number(a.slice(5)));
const took = async (what, fn) => { const t = Date.now(); try { await fn(); } catch (e) { ok(false, `${what}: the scene threw`, String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); } console.log(`    (${what}: ${Math.round((Date.now() - t) / 100) / 10} s)`); };

try {
  const A = await tab(), upA = await A.go(); ok(!!upA, 'the hub and the page are up', String(hub.log() || '').slice(-600));

  /** the page heard of the cut: waited for, for how long that takes is the machine's; then a moment in which a card could still move */
  const heard = async (T) => { await until(async () => (await T.state()).floor === CUT, 10000, 40); await sleep(300); return T.state(); };

  await took('① up past the cut, and down', async () => {
    const open = await A.open('up'), s0 = await A.state(), r = await cut('up'), s1 = await heard(A);
    ok(!!open && s0.to === N && r?.ok === true && r.at === CUT && r.gone === CUT && s1.floor === CUT && J(s1.edge) === J(s0.edge) && s1.n === s0.n, 'the hub lets go of the first six hundred messages under an open window: no card of it moves', { open, s0, r, s1 });
    const from = await A.ev('window.__asks.length'), up = await A.roll(-1, atFirst), asks = await A.ev(`window.__w.asked(${from})`); await A.wheel(-300); const said = await until(async () => /No earlier messages/.test((await A.state()).said), 3000);
    ok(well(up) && !!said && LIST_FROM(asks).every((o) => o >= CUT) && asks.some((a) => a.startsWith('lines:')), 'up past the cut to the first message: each message once at every turn, nothing asked of the list from before the cut, and «No earlier messages» at the end', { up, said, asks });
    await A.shot('floor-first-message.png');
    const down = await A.roll(1, atLast(N)); ok(well(down) && down.last.place[1] === s0.place[2], 'and down through it to the last message', down);   // the hub's list holds one card more than there are messages: the start of the program

    const seen = await A.open('up', { over: true }), v = await A.roll(-1, atFirst); ok(!!seen && well(v) && v.last.floor === null, 'View History of the same conversation beside it: from the last message up to the first, with no cut in it', { seen, v });
    await A.ev('(app.wm.closeWindow(window.__w.win()), true)');

    await A.open('up'); const far = await A.roll(-1, (s) => s.edge[0] < 300); await A.ev('(window.__was = app.ws.ws, true)'); hub.stop({ hubOnly: true }); hub = boot('hub2');
    const up2 = await hub.ready(), back = await until(() => A.ev('app.ws.ws !== window.__was && app.ws.connected === true && !window.__w.busy()'), 40000); await sleep(1500); const h = await look('up'), s2 = await A.state();
    ok(well(far) && !!up2 && !!back && h?.floor === null && h.held === s0.place[2] && s2.floor === null && s2.torn === null, 'the hub is started again while they read far up: its list is whole, and so is what the window shows', { far, back, h, s2 });
    const up3 = await A.roll(-1, atFirst), down3 = await A.roll(1, atLast(N)); ok(well(up3) && well(down3), 'and both ways are walked once more, each message once', { up3, down3 });
  });

  /** a window of the messages round the three hundredth, its reader near its end, the hub's list cut since */
  const before = async (T, k) => { await T.open(k); await T.ev('window.__w.view().jumpToIndex(299).then(() => true)'); await T.idle(); await sleep(1800); const s0 = await T.state(), r = await cut(k); return [s0, r, await heard(T)]; };
  /** its end is 340 px below the pane, and one notch comes */
  const notch = async (T) => { await until(async () => { await T.ev('(() => { const l = window.__w.view()._messageList; l.scrollTop = l.scrollHeight - l.clientHeight - 340; return true; })()'); await sleep(300); return Math.abs((await T.state()).room - 340) <= 3; }, 8000); await sleep(1700); const e = await T.ev('window.__w.edge()'), from = await T.ev('window.__asks.length'); await T.wheel(120); return { e, from }; };

  await took('② a window wholly before the list', async () => {
    const [s0, r, s1] = await before(A, 'down');
    ok(s0.place[1] < CUT && r?.ok === true && s1.floor === CUT && J([s1.edge, s1.n, s1.st]) === J([s0.edge, s0.n, s0.st]) && !s1.said, 'the hub lets go of all that a window shows, and more: no card of it moves, and nothing is said', { s0, r, s1 });
    const { e, from } = await notch(A), landed = await until(() => A.ev('window.__w.view()._teleported && !window.__w.busy()'), 10000), a = await A.ev(`window.__w.where(${e[0]})`); await sleep(2200); const b = await A.ev(`window.__w.where(${e[0]})`), s2 = await A.state(), asks = await A.ev(`window.__w.asked(${from})`), at = await A.ev(`window.__at[${from} + window.__asks.slice(${from}).findIndex((s) => s.includes('want='))]`);
    ok(!!landed && Math.abs(a - (e[1] - 120)) <= 2 && Math.abs(b - a) <= 2 && s2.torn === null && !s2.said && at >= e[0] && asks.length === 1 && [at - 1, at].some((l) => asks[0] === `lines:${l}`), 'one notch at its end: one read of the file\'s lines, round the card they read as it goes out; the card they read before moved on by that notch and stands there two seconds later; no word of it', { e, at, a, b, asks, s2 });
    await A.shot('floor-one-notch.png');
    const down = await A.roll(1, atLast(N)); ok(well(down) && down.last.tele, 'from there down to the last message, each once', down);
    const pressed = await A.press('(window.__w.view()._scrollBtn)'), newest = await until(async () => { const s = await A.state(); return !s.tele && s.pinned && s.to === N && s.room <= 2 ? s : null; }, 10000); ok(pressed === true && !!newest && newest.torn === null, 'the arrow goes to the newest messages', { pressed, why: A.press.lastMiss || null, s: await A.state() });

    serve('blind'); await A.go(); const [q0, q, q1] = await before(A, 'blind'), n = await notch(A), row = await until(async () => { const s = await A.state(); return s.said ? s : null; }, 8000), blind = await A.ev('window.__blind === true'); serve('fix');
    ok(blind && q0.place[1] < CUT && q?.ok === true && q1.floor === CUT && !!row && /Couldn't load more messages/.test(row.said) && !row.tele, 'RED: a page that does not know that its window ends before the list stops there, with «Couldn\'t load more messages»', { blind, q, row: row || await A.state(), asks: await A.ev(`window.__w.asked(${n.from})`) });
  });

  await took('③ two windows of one conversation', async () => {
    await A.go(); await A.open('two'); const B = await tab(); await B.go(); await B.open('two', { live: await A.ev('window.__w.view().sessionId') }); await B.ev('window.__w.view().jumpToIndex(299).then(() => true)'); await B.idle(); await sleep(1800);
    const b0 = await B.state(), a0 = await A.state(); await B.ev('(app.ws.connect = () => { }, app.ws.ws.close(), true)'); const lost = await until(() => B.ev('app.ws.connected !== true'), 10000);
    const r = await cut('two'), a1 = await heard(A);
    await A.press('(window.__w.view()._chatInput._textarea)'); await A.cdp('Input.insertText', { text: `Question ${N + 1} of Twofold. And now?` }); for (const type of ['keyDown', 'keyUp']) await A.cdp('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, ...(type === 'keyDown' ? { text: '\r' } : {}) });
    const live = await until(async () => { const s = await A.state(); return s.to === N + 2 && s.room <= 2 ? s : null; }, 20000);
    ok(r?.ok === true && a0.pinned && J([a1.edge, a1.n, a1.st]) === J([a0.edge, a0.n, a0.st]) && !!live && live.torn === null && live.pinned, 'the one that follows the end: no card moves at the cut, and it follows the next message and its answer', { r, a0, a1, live: live || await A.state() });
    const from = await B.ev('window.__asks.length'); await B.ev('(delete app.ws.connect, app.ws.connect(), true)');
    const knows = await until(async () => { const s = await B.state(); return s.floor === CUT && s.place[2] === b0.place[2] + 2 ? s : null; }, 30000); await sleep(800); const b1 = await B.state(), asks = await B.ev(`window.__w.asked(${from})`);
    ok(!!lost && !!knows && b1.n === b0.n && b1.from === b0.from && b1.edge[0] === b0.edge[0] && Math.abs(b1.edge[1] - b0.edge[1]) <= 2 && LIST_FROM(asks).every((o) => o >= CUT) && !b1.said, 'the one that heard neither the cut nor the message: on its next socket its cards stand as they stood, and it knows how many messages there are', { lost, b0, b1, asks });
    await notch(B); const landed = await until(() => B.ev('window.__w.view()._teleported && !window.__w.busy()'), 10000), down = await B.roll(1, atLast(N + 2)); ok(!!landed && well(down), 'and down from there to the newest answer, each message once', { landed, down });
    await B.shot('floor-second-window.png');
  });
  ok(pageErrors.length === 0, 'no page exception in the whole run', pageErrors.slice(0, 3));
} catch (e) { ok(false, 'the suite threw: ' + ((e && e.stack) || e)); }
if (SHOTS) console.log(`  PNGs (${shots.length}) in ${SHOTS}: ${shots.join(' ')}`);
end(); try { hub.stop(); } catch { }
{ const added = realOnes().filter((name) => !realBefore.has(name)).map((name) => ({ name, mtimeMs: Date.now() })), lit = fixtureLitter(added); ok(lit.offenders.length === 0, 'the real ~/.claude/projects gained no fixture entry', lit.offenders.slice(0, 3)); }
report();
