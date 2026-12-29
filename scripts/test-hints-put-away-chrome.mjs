#!/usr/bin/env node
// test-hints-put-away-chrome — THE HINTS BESIDE A CHAT'S BOX, PUT AWAY BY REAL PRESSES (row B-5e94, 主开发 r18767): a throwaway hub in a git worktree, a stand-in for `claude` behind the REAL chat-wrapper, stores with
// what waits laid in before the start, and TWO pages of the hub: a desk at 1280 px and a phone at 390 px in Chinese.
//   ① the open step of the agent's list: its ✕ on the phone takes it from the desk, and it stays away after a reload; what the agent writes next shows again; a turn that does not touch it makes it go by itself
//   ② the sign-in card of a typed /login: its ✕ leaves it, and the keys are in the box; a code pasted into it stands while the hub's words draw it anew, and what is typed next goes in at the caret (主开发 r19169; the hub's words
//      are made up here, no sign-in is begun)
//   ③ the damaged list: its ✕ in one conversation takes the line from every one, on both pages (after the hub alone starts anew, over a damaged file; the open step stays away over that start)
//   ④ a notice nobody can place: whose words it is, and «Put away»: gone from both pages and from the file
//   ⑤ what waits from before a clear: its ✕, a reload; and once that conversation was opened, a reload
//   --shots <dir> (or VS_UI_SHOTS_DIR): step-1280, step-390-zh, login-1280, login-390-zh, placeless-1280, placeless-390-zh, clear-1280, clear-390-zh, damaged-1280, damaged-390-zh
// Requires google-chrome + dtach (SKIP without). Run: node scripts/test-hints-put-away-chrome.mjs [--shots <dir>]
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, realClicker, scratchDir } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import { execSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
import { checker } from './lib/check.mjs';

const TMP = scratchDir('stmp-hints-put-away-chrome'); fs.chmodSync(TMP, 0o700);   // the browser's own temp folder (B-1279)
const require = createRequire(import.meta.url), J = (x) => JSON.stringify(x), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker();
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
try { execSync('command -v dtach', { stdio: 'ignore', shell: '/bin/bash' }); } catch { console.log('SKIP: dtach is not installed: a session cannot be created here'); process.exit(0); }
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-hints-put-away-chrome') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const [PORT, CDP_PORT] = await freePorts(2), VNC_ENV = await vncEnv(), BASE = `http://127.0.0.1:${PORT}`;
const root = mintRoot('hints-put-away-wt'), wt = path.join(root, 't'), home = path.join(root, 'home'), stub = path.join(root, 'stub'), chromeHome = path.join(root, 'chrome-home'), CWD = path.join(home, 'work');
for (const d of ['.claude/sessions', '.config', '.vibespace', 'work'].map((x) => path.join(home, x)).concat(stub, chromeHome)) fs.mkdirSync(d, { recursive: true });

// ── the stand-in: the conversation `want-<id>` names, its file as the CLI writes it, and a turn for each message: «plan» writes a list of seven, «step» moves it on, «/clear» goes on with a new conversation, anything else is a word ──
fs.writeFileSync(path.join(stub, 'claude'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), crypto = require('crypto'), args = process.argv.slice(2), DIR = ${J(stub)}, HOME = ${J(home)}, uid = () => crypto.randomUUID();
if (args.includes('--version')) { console.log('2.1.274 (Claude Code) stub'); process.exit(0); }
if (args.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
const again = args.includes('--resume'), want = fs.readdirSync(DIR).filter((f) => f.startsWith('want-')).sort()[0];
let sid = again ? args[args.indexOf('--resume') + 1] : want ? want.slice(5) : uid(), last = null, n = 0; if (!again && want) fs.rmSync(path.join(DIR, want));
const say = (r) => process.stdout.write(JSON.stringify({ ...r, session_id: sid, uuid: r.uuid || uid() }) + '\\n');
const dir = path.join(HOME, '.claude', 'projects', process.cwd().replace(/[/._]/g, '-')); fs.mkdirSync(dir, { recursive: true });
const keep = (type, message) => { const uuid = uid(); fs.appendFileSync(path.join(dir, sid + '.jsonl'), JSON.stringify({ parentUuid: last, isSidechain: false, type, message, uuid, timestamp: new Date().toISOString(), cwd: process.cwd(), sessionId: sid, version: '2.1.274' }) + '\\n'); last = uuid; return uuid; };
const init = () => say({ type: 'system', subtype: 'init', model: 'claude-fable-5', cwd: process.cwd(), tools: ['TodoWrite'], permissionMode: 'default', claude_code_version: '2.1.274' });
const speaks = (content) => { const message = { id: 'msg_' + uid(), type: 'message', role: 'assistant', model: 'claude-fable-5', content, usage: { input_tokens: 1, output_tokens: 1 } }; say({ type: 'assistant', message, parent_tool_use_id: null, uuid: keep('assistant', message) }); };
const STEPS = ['Read the tide tables', 'Compare them with the harbour log', 'Draw the chart of the pier', 'Check the depths', 'Write the notes', 'Ask the harbour master', 'Send the chart'], NOW = ['Reading the tide tables', 'Comparing them with the harbour log', 'Drawing the chart of the pier', 'Checking the depths', 'Writing the notes', 'Asking the harbour master', 'Sending the chart'];
const list = (done) => { const id = 'toolu_' + uid(); speaks([{ type: 'tool_use', id, name: 'TodoWrite', input: { todos: STEPS.map((content, i) => ({ content, activeForm: NOW[i], status: i < done ? 'completed' : i === done ? 'in_progress' : 'pending' })) } }]); const m = { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'Todos have been modified successfully.' }] }; say({ type: 'user', message: m, parent_tool_use_id: null, uuid: keep('user', m) }); };
const turn = (text) => {
  init(); keep('user', { role: 'user', content: text });
  if (/plan/.test(text)) list(3); else if (/step/.test(text)) list(4);
  speaks([{ type: 'text', text: /plan/.test(text) ? 'Three of seven are done; I wait for the harbour master.' : /step/.test(text) ? 'The depths are checked too.' : 'Noted.' }]);
  say({ type: 'result', subtype: 'success', is_error: false, result: 'ok', num_turns: 1, duration_ms: 5 }); fs.appendFileSync(path.join(DIR, 'turns-' + sid), text + '\\n');
};
init(); let b = '';
process.stdin.on('data', (d) => { b += d; let i; while ((i = b.indexOf('\\n')) >= 0) { const l = b.slice(0, i); b = b.slice(i + 1); let m = null; try { m = JSON.parse(l); } catch { } if (!m || m.type !== 'user') continue;
  const c = m.message && m.message.content, text = typeof c === 'string' ? c : (c || []).map((x) => x.text || '').join(' ');
  if (/^\\s*\\/clear/.test(text)) { const was = sid, next = uid(); process.stdout.write(JSON.stringify({ type: 'conversation_reset', session_id: was, new_conversation_id: next, uuid: uid() }) + '\\n'); sid = next; last = null; init(); say({ type: 'result', subtype: 'success', is_error: false, result: '', num_turns: 0, duration_ms: 1 }); fs.appendFileSync(path.join(DIR, 'cleared-' + was), next + '\\n'); continue; }
  turn(text); } });
process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });

// ── the hub over the tree's own files; what waits is laid into its files before it starts ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
let hub = null; const boot = () => { hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: home, CLAUDE_CMD: path.join(stub, 'claude'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1', VS_NO_REAL_CLI: '1' } }); return hub.ready({ ms: 30000 }); };
const WebSocket = require('ws'); let ws = null; const frames = [];
const connect = async () => { ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); await new Promise((r) => ws.on('open', r)); ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } }); };
const until = async (is, ms = 20000) => { for (const t0 = Date.now(); ;) { const v = await is(); if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(150); } };
const live = async (name, sid = crypto.randomUUID()) => { fs.writeFileSync(path.join(stub, `want-${sid}`), ''); const reqId = `hp-${name}`; ws.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId, sessionName: name })); const c = await until(() => frames.find((m) => m && m.type === 'created' && m.reqId === reqId)), took = await until(() => !fs.existsSync(path.join(stub, `want-${sid}`))); return { name, wid: c && took && c.sessionId, sid }; };   // (the next one is asked for once the program has taken this one's id)
const turnsOf = (sid) => { try { return fs.readFileSync(path.join(stub, `turns-${sid}`), 'utf8').split('\n').filter(Boolean); } catch { return []; } };

// ── the browser: two pages of it ──
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', `--user-data-dir=${wt}-chrome`, 'about:blank'],
  { env: { ...driverEnv(process.env, { runnerNames: false, tmp: TMP }), HOME: chromeHome }, suite: 'test-hints-put-away-chrome' });
let cleaned = false; const cleanup = () => { if (cleaned) return; cleaned = true; try { chrome.kill('SIGKILL'); } catch { } };
process.on('exit', cleanup);
const pend = new Map(), pageErrors = [], shots = []; let seq = 0;
armWatchdog({ capMs: 420e3, exit: () => { cleanup(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) });
if (!target) { console.error('✗ chrome never exposed a CDP page target'); process.exit(1); }
async function pageOn(url, { phone = false } = {}) {
  const sock = new WebSocket(url, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => sock.on('open', r));
  sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); });
  const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq, tm = setTimeout(() => { pend.delete(id); rej(new Error(`cdp timeout: ${method}`)); }, 20000); pend.set(id, (m) => { clearTimeout(tm); if (m.error) rej(new Error(m.error.message)); else res(m.result); }); sock.send(J({ id, method, params })); });
  const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(`page threw: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`); return r.result.value; };
  const waitFor = async (expr, ms = 20000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { try { if (await evalJs(expr)) return true; } catch { } await sleep(120); } return false; };
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
  if (phone) {
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `{ const get = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { return k === 'vibespace.lang' ? 'zh' : get.call(this, k); }; }` });   // (the two pages share one store: this one alone reads Chinese)
    await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', platform: 'Linux armv8l' });
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] });
  }
  await cdp('Emulation.setDeviceMetricsOverride', phone ? { width: 390, height: 844, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  const p = { cdp, evalJs, waitFor, press: realClicker({ evalJs, cdp }) };
  p.load = async () => { await cdp('Page.navigate', { url: `${BASE}/` }); await sleep(300); await evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 150); })(); })'); };
  const V = (c) => `([...(app.sessions?.values?.() || [])].find((v) => v && v._chatInput && v.sessionId === ${J(c.wid)}))`;
  /** its window on this page, in front, its pieces found by its name: one that is drawn anew (the other page's desktop arrives) is named again */
  p.opens = async (c) => { await evalJs(`(window.__names ||= {})[${J(c.wid)}] = ${J(c.name)}; window.__naming ||= setInterval(() => { for (const v of app.sessions.values()) if (v && v._container && window.__names[v.sessionId]) v._container.dataset.suite = window.__names[v.sessionId]; }, 50); if (!${V(c)}) app.attachSession(${J(c.wid)}, ${J(c.name)}, ${J(CWD)}, { mode: 'chat', backend: 'claude' }); true`); const there = await waitFor(`!!${V(c)} && !!${V(c)}._chatInput`); await evalJs(`(() => { const v = ${V(c)}; app.wm.focusWindow(v.winInfo.id); app.phoneHome?.hide?.(); return true; })()`); await sleep(500); return there; };
  /** …and what it needs to know before nothing drawn says anything: the agent's list of seven, and the hub's word that its step is off · the row of this chat in the list, a while ago */
  p.knows = (c) => waitFor(`(() => { const v = ${V(c)}; return !!v && v._chatInput._todos.length === 7 && v._todosOffFact === true; })()`);
  p.listed = async (c) => { const there = await waitFor(`!!${V(c)} && (app.sidebar?._allSessions || []).some((s) => s.webuiId === ${J(c.wid)} && s.status === 'live')`); await sleep(1500); return there; };
  p.sel = (c, s) => `[data-suite="${c.name}"] ${s}`;
  /** a piece of its window, as a person sees it: '' = not drawn */
  p.says = (c, s) => evalJs(`(() => { const e = document.querySelector(${J(`[data-suite="${c.name}"] ${s}`)}); return e && !e.hidden && e.getClientRects().length ? e.textContent.trim() : ''; })()`);
  p.sees = (c, s, ms = 15000) => waitFor(`(() => { const e = document.querySelector(${J(`[data-suite="${c.name}"] ${s}`)}); return !!e && !e.hidden && e.getClientRects().length > 0; })()`, ms);
  p.gone = (c, s, ms = 15000) => waitFor(`(() => { const e = document.querySelector(${J(`[data-suite="${c.name}"] ${s}`)}); return !e || e.hidden || !e.getClientRects().length; })()`, ms);
  /** the presses inside a piece: what a person can do with it */
  p.presses = (c, s) => evalJs(`(() => { const e = document.querySelector(${J(`[data-suite="${c.name}"] ${s}`)}); return e ? [...e.querySelectorAll('button, a')].filter((b) => !b.hidden && b.getClientRects().length).map((b) => (b.getAttribute('aria-label') || b.textContent).trim()) : null; })()`);
  p.types = async (c, text) => { const at = await p.press(p.sel(c, 'textarea'), { scroll: 'nearest' }); await cdp('Input.insertText', { text }); if (phone) return at === true && await p.press(p.sel(c, '.chat-send-btn'), { scroll: 'nearest' }) === true;   // (a phone's Enter is a new line)
    for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, ...(type === 'keyDown' ? { text: '\r' } : {}) }); return at === true; };
  p.shot = async (name) => { if (!SHOTS) return; await sleep(400); const r = await cdp('Page.captureScreenshot', { format: 'png' }), f = path.join(SHOTS, `${name}.png`); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); shots.push(f); };
  return p;
}
try {
  const K = { name: 'pier', sid: crypto.randomUUID() }, C0 = crypto.randomUUID(), OTHER = crypto.randomUUID(), T = Date.now(), H = 3600e3, data = path.join(wt, 'data'), STASH = path.join(data, 'msg-stash.json'); fs.mkdirSync(data, { recursive: true });
  const waits = (fromName, text, sid) => ({ source: 'agent', kind: 'peer', fromName, text, ts: T - 5 * H, filedAt: T - 5 * H, sid });
  // (one message waits for a conversation whose id changed at a time nobody wrote down; one for the conversation that is cleared in ⑤)
  fs.writeFileSync(STASH, J({ [K.sid]: [waits('Ada of the pier', 'The pier light is out; can you look?', 'n-pier-1')], [C0]: [waits('Bo of the quay', 'The quay is dry.', 'n-quay-1')] }));
  fs.writeFileSync(path.join(data, 'task-groups.json'), J({ version: 1, tasks: {}, later: { [`claude:${K.sid}`]: [[`claude:${OTHER}`, 1, T - H]] } }));
  await boot(); await connect();
  const L = await live('chart'), S = await live('signin'), P = await live(K.name, K.sid), C = await live('quay', C0);
  ok([L, S, P, C].every((x) => x.wid), 'four chats of a stand-in', [L, S, P, C]);
  const desk = await pageOn(target.webSocketDebuggerUrl); await desk.load();
  const other = await desk.cdp('Target.createTarget', { url: 'about:blank', newWindow: true }), phone = await pageOn(`ws://127.0.0.1:${CDP_PORT}/devtools/page/${other.targetId}`, { phone: true });   // (a window of its own: both pages stand in front)
  await phone.load();
  const STEP = '.chat-todo-display', X = ' .hint-x', turned = (c, n) => until(() => turnsOf(c.sid).length === n), inBox = (p, c) => p.evalJs(`document.activeElement === document.querySelector(${J(p.sel(c, 'textarea'))})`);
  /** the ✕ as a finger finds it, and that the page is no wider than its screen */
  const finger = (c, s) => phone.evalJs(`(() => { const r = document.querySelector(${J(`[data-suite="${c.name}"] ${s}`)}).getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), wide: document.documentElement.scrollWidth }; })()`);
  const fits = (b) => b.w >= 40 && b.h >= 32 && b.right <= 390 && b.wide <= 390;

  console.log('① the open step');
  await desk.opens(L); await phone.opens(L); await desk.types(L, 'make a plan'); await turned(L, 1); await desk.sees(L, STEP); await phone.sees(L, STEP);
  const s1 = await desk.says(L, STEP), s2 = await phone.says(L, STEP), p1 = await desk.presses(L, STEP), b1 = await finger(L, STEP + X); await desk.shot('step-1280'); await phone.shot('step-390-zh');
  ok(s1 === 'Checking the depths (3/7)' && s2 === s1 && p1.join() === 'Dismiss' && fits(b1), 'the agent wrote its list, and both pages show its open step with a ✕ that a finger finds', { s1, s2, p1, b1 });
  const pressed = await phone.press(phone.sel(L, STEP + X), { scroll: 'nearest' }), g1 = await phone.gone(L, STEP), g2 = await desk.gone(L, STEP); await desk.load(); await desk.opens(L); const knew = await desk.knows(L), anew = await desk.says(L, STEP);
  ok(pressed === true && g1 && g2 && knew && anew === '', 'its ✕ pressed on the phone: gone there, on the desk too, and after the desk is loaded again', { pressed, g1, g2, knew, anew });
  await desk.types(L, 'the next step'); await turned(L, 2); const n1 = await desk.sees(L, STEP), n2 = await phone.sees(L, STEP), now = await desk.says(L, STEP); ok(n1 && n2 && now === 'Writing the notes (4/7)', 'the agent moves on and writes its list: that shows on both pages', now);
  await desk.types(L, 'and the weather?'); await turned(L, 3); const o1 = await desk.gone(L, STEP), o2 = await phone.gone(L, STEP); await phone.load(); await phone.opens(L); const o3 = await phone.knows(L); ok(o1 && o2 && o3 && await phone.says(L, STEP) === '', 'the next turn does not touch it: it goes by itself on both pages, and does not come back with a reload', { o1, o2, o3 });

  console.log('② the sign-in card of a typed /login');
  const CARD = '.chat-signin-host'; await desk.opens(S); await desk.types(S, '/login'); const c1 = await desk.sees(S, CARD), c2 = await desk.presses(S, CARD); await desk.shot('login-1280');
  const CODE = desk.sel(S, CARD + ' .signin-code-input'), card = (js) => desk.evalJs(`(() => { const c = [...app.sessions.values()].find((v) => v && v.sessionId === ${J(S.wid)})._signInCard; ${js}; return true; })()`), hears = (more) => card(`c._apply(${J({ accountId: 'made-up', id: 'run-1', phase: 'url', rev: 1, startedAt: 1, url: 'https://claude.ai/made-up', ...more })})`);
  const hands = () => desk.evalJs(`(() => { const b = document.querySelector(${J(CODE)}); return b && { value: b.value, keys: document.activeElement === b, at: b.selectionStart, same: b === window.__box }; })()`), is = (h, value, at, same) => !!h && h.value === value && h.keys && h.at === at && h.same === same;
  await card("c._accountId = 'made-up'"); await hears({}); const into = await desk.press(CODE, { scroll: 'nearest' }); await desk.cdp('Input.insertText', { text: 'made#up' }); await desk.evalJs(`(window.__box = document.querySelector(${J(CODE)})).setSelectionRange(4, 4)`);
  await hears({ phase: 'waiting-code', rev: 2 }); const h1 = await hands(); await hears({ phase: 'waiting-code', rev: 3, rawHint: 'unknown' }); const h2 = await hands(); await desk.cdp('Input.insertText', { text: '-X' }); const h3 = await hands(); await card('c._signin = null; c._accountId = null; c.redraw()');
  ok(into === true && is(h1, 'made#up', 4, true) && is(h2, 'made#up', 4, false) && is(h3, 'made-X#up', 6, false), 'a code pasted into the card stands: the same box where the hub says nothing new, and in another picture the code, the keys and the caret, so what is typed next goes in there', { into, h1, h2, h3 });
  const left = await desk.press(desk.sel(S, CARD + X), { scroll: 'nearest' }), c3 = await desk.gone(S, CARD);
  ok(c1 && c2.includes('Close') && left === true && c3 && await inBox(desk, S), 'the card opens beside the box; its ✕ leaves it, and the keys are in the box', { c1, c2, left, c3 });
  await desk.types(S, 'never mind'); ok(!!await turned(S, 1), 'and the conversation goes on as before', turnsOf(S.sid));
  await phone.opens(S); await phone.types(S, '/login'); await phone.sees(S, CARD); const b2 = await finger(S, CARD + X); await phone.shot('login-390-zh'); const left2 = await phone.press(phone.sel(S, CARD + X), { scroll: 'nearest' }); ok(fits(b2) && left2 === true && await phone.gone(S, CARD), 'on the phone as well, by a finger', b2);

  console.log('④ a notice nobody can place');
  const STRIP = '.chat-stash-strip', AWAY = STRIP + ' .chat-stash-away'; await desk.opens(P); await phone.opens(P); await desk.sees(P, STRIP); await phone.sees(P, STRIP); const k1 = await desk.says(P, STRIP + ' .chat-stash-head'), k2 = await desk.presses(P, STRIP); await desk.press(desk.sel(P, '.chat-stash-more'), { scroll: 'nearest' }); await desk.sees(P, '.chat-stash-list'); const k3 = await desk.says(P, '.chat-stash-list');
  const b4 = await finger(P, AWAY), whole = await phone.evalJs(`(() => { const e = document.querySelector(${J(phone.sel(P, STRIP + ' .chat-stash-text'))}); return e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1; })()`); await desk.shot('placeless-1280'); await phone.shot('placeless-390-zh');
  ok(/^1 notice is kept here: VibeSpace cannot tell which conversation it was for/.test(k1) && k2.join() === 'Details,Put away' && /Ada of the pier · The pier light is out/.test(k3) && whole && b4.h >= 32 && b4.right <= 390 && b4.wide <= 390, 'the strip says what it is, Details whose words, and «Put away» is the one act; on the phone the whole sentence can be read', { k1, k2, k3, b4, whole });
  const a1 = await phone.press(phone.sel(P, AWAY), { scroll: 'nearest' }), a2 = await phone.gone(P, STRIP), a3 = await desk.gone(P, STRIP), said = await phone.waitFor(`[...document.querySelectorAll('.global-toast-body')].some((e) => e.textContent.includes('已收走 1 条通知'))`), gone = !!await until(() => { try { return !fs.readFileSync(STASH, 'utf8').includes('pier light'); } catch { return false; } });
  ok(a1 === true && a2 && a3 && said && gone && fs.readFileSync(STASH, 'utf8').includes('The quay is dry'), 'put away on the phone: said there, gone from both pages and from the file, and what waits for another conversation waits on', { a1, a2, a3, said, gone });

  console.log('⑤ what waits from before a clear');
  const LINE = '.term-waits-line'; await desk.opens(C); await phone.opens(C); await desk.types(C, 'good morning'); await turned(C, 1); await desk.types(C, '/clear'); await until(() => fs.existsSync(path.join(stub, `cleared-${C.sid}`))); const next = fs.readFileSync(path.join(stub, `cleared-${C.sid}`), 'utf8').trim(); await desk.types(C, 'a new day'); await until(() => turnsOf(next).length === 1);
  const w1 = await desk.sees(C, LINE), w2 = await phone.sees(C, LINE), w3 = await desk.says(C, LINE), b5 = await finger(C, LINE + X); await desk.shot('clear-1280'); await phone.shot('clear-390-zh'); ok(w1 && w2 && /^1 notice is waiting for the conversation before the clear:/.test(w3) && fits(b5), 'cleared: one line says that a notice waits for the conversation before, with a ✕', { w1, w2, w3, b5 });
  const x5 = await desk.press(desk.sel(C, LINE + X), { scroll: 'nearest' }), d1 = await desk.gone(C, LINE), d2 = await phone.gone(C, LINE); await desk.load(); await desk.opens(C); const d3 = await desk.listed(C); ok(x5 === true && d1 && d2 && d3 && await desk.says(C, LINE) === '' && fs.readFileSync(STASH, 'utf8').includes('The quay is dry'), 'its ✕ on the desk: gone on both pages, and after a reload; the notice itself waits on', { x5, d1, d2, d3 });

  console.log('③ the damaged list');
  try { ws.close(); } catch { } hub.stop({ hubOnly: true }); fs.writeFileSync(STASH, '{"torn": [{"source":"ag'); frames.length = 0; await boot(); await connect();   // (the hub alone, as an update starts it: the chats and the browser live on)
  await desk.load(); await phone.load(); await desk.opens(L); await desk.sees(L, STRIP); await phone.opens(S); await phone.sees(S, STRIP); const t1 = await desk.says(L, STRIP + ' .chat-stash-head'), t2 = await phone.says(S, STRIP + ' .chat-stash-head'), b3 = await finger(S, STRIP + X), known = await desk.knows(L), old = await desk.says(L, STEP); await desk.shot('damaged-1280'); await phone.shot('damaged-390-zh');
  ok(/^The list of messages waiting for agents was damaged/.test(t1) && /损坏/.test(t2) && fits(b3), 'the hub starts anew over a damaged list, and nothing waits for either chat: both say so, with a ✕', { t1: t1.slice(0, 60), t2: t2.slice(0, 40), b3 }); ok(known && old === '', 'and the open step that was old before the start is not back', { known, old });
  const x3 = await phone.press(phone.sel(S, STRIP + X), { scroll: 'nearest' }), e1 = await phone.gone(S, STRIP), e2 = await desk.gone(L, STRIP); ok(x3 === true && e1 && e2, 'its ✕ in one of them on the phone: gone there, and in the other one on the desk, for it is one list', { x3, e1, e2 });
  if (SHOTS) ok(shots.length === 10 && shots.every((f) => fs.statSync(f).size > 1000), `the pictures are written: ${SHOTS}`, shots);
  ok(pageErrors.length === 0, 'no exception in either page', pageErrors.slice(0, 3));
} catch (e) { ok(false, 'the suite ran to its end', String((e && e.stack) || e)); }
try { const L = hub.log().split('\n').filter((l) => /\[(?:deliver|stash|tasks|claude-signin)\]/.test(l)); if (L.length) console.log(`the hub (the last 24):\n${L.slice(-24).map((l) => `    ${l.slice(0, 260)}`).join('\n')}`); } catch { }
report();
