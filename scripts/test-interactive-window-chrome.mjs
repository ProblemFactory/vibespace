#!/usr/bin/env node
// AN INTERACTIVE CONVERSATION FROM ITS START TO ITS END, IN A REAL PAGE (row B-1c52: the third mode, Chat (interactive)): a throwaway hub in a git worktree (its own data/, a scratch HOME) with the mode's switch on
// in its environment, headless Chrome over raw CDP, and the stand-in for Claude Code (scripts/lib/fake-interactive-claude.mjs) in the place of `claude`, behind the real wrapper, by the REAL start road: the
// page asks for it, the hub starts it. Its model is a small server of this suite. No program of a vendor is started.
//   ① 1280 px: the start: its own screen under Terminal, with the switch of the two faces; our calls ride in its settings and no value of a token does
//   ② a message typed on the screen; it asks: the list says that it waits, before the Cards the line says so in its own words; the screen is not sent while the cards are on show; For you leads back to the
//      screen and the face that was chosen stays; the answer, and the cards go on
//   ③ the page loaded again: the same window, with the face it had
//   ④ a page of the program's own before its start (a folder it may not trust yet): the list says that it waits before there is any record, and the line says it
//   ⑤ a restart comes back in the same form, by what the hub knows of the run it ended
//   ⑥ 390 px, a phone, in Chinese: a wait on the cards, and why its calls do not come: no box, nothing runs off the screen
//   ⑦ the program ends: how, with a Resume that starts it in the same form again
//   --shots <dir> (or VS_UI_SHOTS_DIR): start-1280, asks-1280, asks-cards-1280, page-cards-1280, asks-cards-390-zh, calls-390-zh, ended-390-zh
// Requires google-chrome + dtach (SKIP without). Run: node scripts/test-interactive-window-chrome.mjs [--shots <dir>]
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, realClicker, scratchDir } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
import { checker } from './lib/check.mjs';
import { lastWords } from './lib/interactive-bench.mjs';

const TMP = scratchDir('stmp-interactive-window-chrome'); fs.chmodSync(TMP, 0o700);   // the browser's own temp folder (B-1279)
const require = createRequire(import.meta.url), J = (x) => JSON.stringify(x), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker();
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
try { execSync('command -v dtach', { stdio: 'ignore', shell: '/bin/bash' }); } catch { console.log('SKIP: dtach is not installed: a session cannot be created here'); process.exit(0); }
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-interactive-window-chrome') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const [PORT, CDP_PORT] = await freePorts(2), VNC_ENV = await vncEnv();
const root = mintRoot('interactive-window-wt'), wt = path.join(root, 't'), home = path.join(root, 'home'), stub = path.join(root, 'stub'), ctl = path.join(root, 'ctl'), chromeHome = path.join(root, 'chrome-home'), CWD = path.join(home, 'work'), OTHER = path.join(home, 'other'), CFG = path.join(home, '.claude');
for (const d of [CFG, path.join(CFG, 'projects'), path.join(CFG, 'sessions'), path.join(home, '.config'), path.join(home, '.vibespace'), CWD, OTHER, stub, ctl, chromeHome]) fs.mkdirSync(d, { recursive: true });
fs.writeFileSync(path.join(CFG, '.claude.json'), J({ hasCompletedOnboarding: true, projects: { [CWD]: { hasTrustDialogAccepted: true } } }));

// ── its model: «go x» asks for a command, every other message is answered ──
let nth = 0; const model = http.createServer((req, res) => {
  const parts = []; req.on('data', (d) => parts.push(d)); req.on('end', () => {
    let body = {}; try { body = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { } const u = lastWords(body), m = /go (\w)$/.exec(u), id = `msg_made${++nth}`;
    if (!(body.tools && body.tools.length > 2) && !body.stream) { res.writeHead(200, { 'content-type': 'application/json' }); res.end(J({ id, type: 'message', role: 'assistant', model: body.model, content: [{ type: 'text', text: '{"title":"A made title"}' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } })); return; }
    const ran = /^\[result/.test(u) || /ran-\w/.test(u), block = m ? { type: 'tool_use', id: `toolu_${id}`, name: 'Bash', input: {} } : { type: 'text', text: '' }, input = m && J({ command: `touch t${m[1]}.txt && echo ran-${m[1]}`, description: 'Make it' });
    res.writeHead(200, { 'content-type': 'text/event-stream', 'request-id': `req_made${nth}` }); const say = (o) => res.write(`event: ${o.type}\ndata: ${J(o)}\n\n`);
    say({ type: 'message_start', message: { id, type: 'message', role: 'assistant', model: body.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 100, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } });
    say({ type: 'content_block_start', index: 0, content_block: block }); say({ type: 'content_block_delta', index: 0, delta: m ? { type: 'input_json_delta', partial_json: input } : { type: 'text_delta', text: ran ? 'The file is made.' : 'The lamp at the pier is lit.' } });
    say({ type: 'content_block_stop', index: 0 }); say({ type: 'message_delta', delta: { stop_reason: m ? 'tool_use' : 'end_turn', stop_sequence: null }, usage: { output_tokens: 20 } }); say({ type: 'message_stop' }); res.end();
  });
});
await new Promise((r) => model.listen(0, '127.0.0.1', r));

// ── the stand-in in the place of `claude`: how it was started is written down; it is given the flags it knows, and a conversation that is opened again keeps its id ──
fs.writeFileSync(path.join(stub, 'claude'), `#!${process.execPath}
const fs = require('fs'), argv = process.argv.slice(2), at = (n) => { const i = argv.indexOf(n); return i < 0 ? null : argv[i + 1]; };
if (argv.includes('--version')) { console.log('2.1.358 (Claude Code)'); process.exit(0); }
if (argv.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
fs.appendFileSync(${J(path.join(ctl, 'starts'))}, JSON.stringify({ argv, cwd: process.cwd(), plain: process.env.CLAUDE_AX_SCREEN_READER || null, size: process.stdout.columns + 'x' + process.stdout.rows }) + '\\n');
const kept = ['--settings', '--model', '--permission-mode'].flatMap((n) => (at(n) ? [n, at(n)] : [])), id = at('--resume') || at('--session-id'); if (id) kept.push('--session-id', id);
import(${J(path.join(repo, 'scripts/lib/fake-interactive-claude.mjs'))}).then((m) => m.runFake({ argv: kept, env: { ...process.env, CLAUDE_CONFIG_DIR: ${J(CFG)}, ANTHROPIC_BASE_URL: ${J(`http://127.0.0.1:${model.address().port}`)}, ANTHROPIC_AUTH_TOKEN: 'made', FAKE_INTERACTIVE: '{"pace":0.3}' } }));
`, { mode: 0o755 });
const starts = () => { try { return fs.readFileSync(path.join(ctl, 'starts'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };

// ── the hub over the tree's own files, and the browser ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules')); fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: home, CLAUDE_CMD: path.join(stub, 'claude'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_CHAT_INTERACTIVE: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1', VS_NO_REAL_CLI: '1' } });
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${wt}-chrome`, 'about:blank'],
  { env: { ...driverEnv(process.env, { runnerNames: false, tmp: TMP }), HOME: chromeHome }, suite: 'test-interactive-window-chrome' });
let cleaned = false; const cleanup = () => { if (cleaned) return; cleaned = true; try { chrome.kill('SIGKILL'); } catch { } try { model.close(); } catch { } };
process.on('exit', cleanup);
const pend = new Map(), pageErrors = []; let seq = 0;
armWatchdog({ capMs: 300e3, exit: () => { cleanup(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) });
await hub.ready();
if (!target) { console.error('✗ chrome never exposed a CDP page target'); process.exit(1); }
const WebSocket = require('ws'), sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => sock.on('open', r));
sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq, tm = setTimeout(() => { pend.delete(id); rej(new Error(`cdp timeout: ${method}`)); }, 20000); pend.set(id, (m) => { clearTimeout(tm); if (m.error) rej(new Error(m.error.message)); else res(m.result); }); sock.send(J({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(`page threw: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`); return r.result.value; };
const waitFor = async (expr, ms = 25000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { try { if (await evalJs(expr)) return true; } catch { } await sleep(120); } return false; };
const until = async (is, ms = 25000) => { for (const t0 = Date.now(); !is() && Date.now() - t0 < ms;) await sleep(60); return is(); };
const press = realClicker({ evalJs, cdp }), shots = [];
const shot = async (name) => { if (!SHOTS) return; await sleep(350); const r = await cdp('Page.captureScreenshot', { format: 'png' }), f = path.join(SHOTS, `${name}.png`); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); shots.push(f); };

const V = `([...(window.app.sessions?.values?.() || [])].find((v) => v && v.interactive && (!window.__sid || v.sessionId === window.__sid)))`, C = `${V}.cards`, ROW = `((app.sidebar && app.sidebar._allSessions || []).find((s) => s.webuiId === ${V}.sessionId) || {})`;
/** what stands in its window, as a person sees it */
const seen = () => evalJs(`(() => { const v = ${V}; if (!v) return null; const c = v.cards, list = c.view && c.view._messageList, box = (e) => { const r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; };
  return { sid: v.sessionId, face: c.face, asked: v.screen._shown, keys: v.screen._note.textContent, line: v.line.textContent, lineBox: box(v.line), cards: c.words ? c.words.textContent : null, note: c.note ? c.note.textContent : null, text: list ? list.innerText : '', pane: c.pane && !c.pane.hidden ? box(c.pane) : null, screen: box(v.screen.element), content: box(v.winInfo.content), over: v.winInfo.content.querySelectorAll('.term-exit-overlay, dialog').length,
    xterm: v.winInfo.content.querySelectorAll('.xterm').length, says: ${ROW}.says || null, row: ${ROW}.interactive || null, form: ${ROW}.form || null, mark: (v.winInfo.titleBar.querySelector('.win-says') || {}).title || null, wide: document.documentElement.scrollWidth, view: { w: innerWidth, h: innerHeight } }; })()`);
const has = (words, ms) => waitFor(`!!${V} && ${V}.screen.text().includes(${J(words)})`, ms), rows = () => evalJs(`${V} ? ${V}.screen.text().split('\\n').filter((r) => r.trim()).slice(-30) : null`);
/** a person's keys on the screen, once it stands and is drawn (one that was asked for a moment ago takes none, and says so; a key names the screen that was drawn): words, then the keys named */
const KEY = { Enter: { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }, 'Ctrl+C': { key: 'c', code: 'KeyC', windowsVirtualKeyCode: 67, modifiers: 2 } };
async function type(words, ...keys) { await waitFor(`${V}.screen._fresh && ${V}.screen._drawn === ${V}.screen._screen.rev`); await evalJs(`(${V}.focus(), true)`); if (words) { await cdp('Input.insertText', { text: words }); await sleep(250); } for (const k of keys) { await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...KEY[k] }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...KEY[k] }); } }
const face = async (name) => { await evalJs(`(${C}.show(${J(name)}, { press: true }), true)`); await sleep(150); };
await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
const openPage = async () => {
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` }); await sleep(300);
  await evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 150); })(); })');
};
const start = async (cwd, name) => { await evalJs(`(window.__sid = null, window.__sid = '-', app.createSession({ cwd: ${J(cwd)}, name: ${J(name)}, mode: 'terminal', form: 'interactive', backend: 'claude' }), true)`); return waitFor(`(() => { const v = [...app.sessions.values()].filter((x) => x && x.interactive).at(-1); if (!v || v.winInfo.name === undefined && !v.sessionId) return false; if ((v.winInfo._openSpec || {}).cwd !== ${J(cwd)}) return false; window.__sid = v.sessionId; return true; })()`); };

try {
  await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });

  console.log('① 1280 px: the start');
  await openPage(); const there = await start(CWD, 'Harbour'), stands = there && await has('Claude Code v2.1.358') && await waitFor(`${ROW}.form === 'interactive'`), one = await seen(), s0 = starts()[0] || { argv: [] }, set = s0.argv[s0.argv.indexOf('--settings') + 1] || '{}';
  ok(stands && one.face === 'terminal' && one.xterm === 0 && one.line === '' && one.over === 0 && one.form === 'interactive' && await evalJs(`/Screen Reader Mode: on via/.test(${V}.screen.text())`), 'a start by the page and the hub’s own road: its window holds the program’s own screen, in its plain form, and nothing is said', { one, rows: await rows() });
  ok(one.screen.l === one.content.l && one.screen.r === one.content.r && one.screen.t === one.content.t && Math.abs(one.screen.b - one.content.b) <= 1 && await evalJs(`(() => { const s = ${V}.winInfo.titleBar.querySelector('.term-face'); return !!s && /Cards[\\s\\S]*Terminal/.test(s.innerText); })()`), 'it fills the window, and the title bar has the switch of the two faces', { screen: one.screen, content: one.content });
  ok(s0.plain === '1' && s0.size === '240x400' && Object.keys(JSON.parse(set).hooks || {}).includes('PermissionRequest') && !/Bearer (?!\$)/.test(J(s0.argv)), 'the program has its own size whatever the window’s is, our calls ride in its settings, and no value of a token stands on its line', { size: s0.size, plain: s0.plain });
  await shot('start-1280');

  console.log('② it asks');
  await type('go Y', 'Enter'); const asks = await has('Permission Required: Bash command'), told = await waitFor(`${ROW}.says && ${ROW}.says.is === 'waiting' && !!${V}.facts.waits`), listed0 = await waitFor(`/touch tY/.test(JSON.stringify(${ROW}.interactive || {}))`), two = await seen();
  ok(asks && told && listed0 && two.line === '' && two.over === 0 && two.says.kind === 'permission' && !!two.mark && /touch tY\.txt/.test(J(two.row)), 'the message went in by its keys; it asks on its screen, and the list and the title bar say that it waits', { asks, told, two, rows: await rows() });
  await shot('asks-1280'); const pressed = await press('.term-face-btn[data-face="cards"]', { scroll: 'nearest' }), drawn = await waitFor(`${C}.view && /go Y/.test(${C}.view._messageList.innerText)`), three = await seen(), WAITS = 'It waits for you in the terminal: “approve Bash: touch tY.txt && echo ran-Y”';
  ok(pressed === true && drawn && three.cards === WAITS && three.asked === false && !!three.pane && three.pane.b === three.content.b, 'the cards: its messages, and in the one line that it waits, in its own words; the screen beneath is not sent', { pressed, drawn, three });
  await shot('asks-cards-1280'); await evalJs(`(app.landOnTerminal(window.__sid), true)`); const back = await seen(), kept = await evalJs(`JSON.parse(localStorage.getItem('vibespace.terminalFace') || '[]').includes(window.__sid)`); ok(back.face === 'terminal' && back.asked === true && kept === true, 'who is sent to the question sees the screen, and the face that was chosen stays kept', { back: back.face, kept });
  await has('Permission Required: Bash command'); await type('1', 'Enter'); const ran = await has('The file is made.'), quiet = await waitFor(`!${V}.facts.waits`); await face('cards'); const four = await waitFor(`${C}.words.textContent === 'These cards follow the conversation. You write in the terminal.' && /The file is made/.test(${C}.view._messageList.innerText)`);
  ok(ran && quiet && four, 'answered there: the turn goes on, the line says no more that it waits, and the cards have the result', { ran, quiet, four, seen: await seen(), rows: await rows() });

  console.log('③ the page loaded again');
  const sid = one.sid; await sleep(3500); await openPage(); await evalJs(`(window.__sid = ${J(sid)}, !${V} && app.attachSession(${J(sid)}, 'Harbour', ${J(CWD)}, { mode: 'terminal', backend: 'claude' }), true)`);
  const again = await waitFor(`!!${V} && ${C} && ${C}.face === 'cards' && ${C}.view && /The file is made/.test(${C}.view._messageList.innerText)`); await face('terminal'); ok(again && await has('The file is made.'), 'the same window, with the face it had, and its screen as it stands', { again, seen: await seen(), rows: await rows() });

  console.log('④ a page before the start');
  const early = await start(OTHER, 'Lighthouse'), trust = early && await has('Trust this folder?'), listed = await waitFor(`${ROW}.says && ${ROW}.says.is === 'waiting' && (${ROW}.interactive || {}).stage === 'page'`); await face('cards'); const five = await seen(), PAGE = 'The program asks something before it starts. Answer it in the terminal: “trust this folder”';
  ok(trust && listed && five.row.stage === 'page' && five.cards === PAGE && /no conversation yet/.test(five.note) && five.over === 0, 'a folder it may not trust yet: the list says that it waits, before there is a record, and the line says what for: it is never called dead', { trust, listed, five });
  await shot('page-cards-1280'); await evalJs(`(app.killSession(window.__sid), app.wm.closeWindow(${V}.winInfo.id), window.__sid = ${J(sid)}, true)`);

  console.log('⑤ a restart');
  await waitFor(`!!${ROW}.webuiId`); const n = starts().length; await evalJs(`(app.restartConversationInPlace({ webuiId: ${J(sid)} }), window.__sid = null, true)`);
  const anew = await waitFor(`(() => { const v = [...app.sessions.values()].find((x) => x && x.interactive && x.sessionId !== ${J(sid)} && !x.winInfo.exited); if (!v) return false; window.__sid = v.sessionId; return true; })()`, 40000), stands2 = anew && await has('Claude Code v2.1.358'), last = starts().at(-1);
  ok(stands2 && starts().length === n + 1 && last.argv.includes('--resume') && last.plain === '1', 'ended and started again: it comes back in the same form, by what the hub knows of the run it ended', { anew, starts: starts().map((s) => [s.argv.includes('--resume'), s.plain]), seen: await seen() });

  console.log('⑥ 390 px, a phone, in Chinese');
  const sid2 = await evalJs('window.__sid'); await sleep(3500); await evalJs(`localStorage.setItem('vibespace.lang', 'zh'); localStorage.removeItem('vibespace.terminalFace'); true`);
  await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', platform: 'Linux armv8l' });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await openPage(); await evalJs(`(window.__sid = ${J(sid2)}, !${V} && app.attachSession(${J(sid2)}, 'Harbour', ${J(CWD)}, { mode: 'terminal', backend: 'claude' }), true)`); await waitFor(`!!${V}`); await evalJs(`(app.wm.focusWindow(${V}.winInfo.id), app.phoneHome?.hide?.(), true)`); await has('Claude Code v2.1.358'); await sleep(900);
  await type('go Z', 'Enter'); const askZ = await has('Permission Required: Bash command'); await waitFor(`!!${V}.facts.waits`); const door = await press('#mobile-nav-face', { scroll: 'nearest' }), ZH = '它在终端里等你：“approve Bash: touch tZ.txt && echo ran-Z”', zh = await waitFor(`${C}.words && ${C}.words.textContent === ${J(ZH)}`), six = await seen(), go = await evalJs(`(() => { const r = ${C}.goBtn.getBoundingClientRect(); return { h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) }; })()`);
  ok(askZ && door === true && zh && six.wide <= 390 && go.h >= 44 && go.r <= 390 && go.b <= 844, 'the door in the top bar, the line in Chinese with the program’s own words, and a press back as large as a finger', { askZ, door, six, go }); await shot('asks-cards-390-zh');
  await press('.term-cards-line .term-standing-btn:not(.secondary)', { scroll: 'nearest' }); await has('Permission Required: Bash command'); await type('1', 'Enter'); await has('ran-Z'); await waitFor(`!${V}.facts.waits`);
  await evalJs(`(${V}._hear({ type: 'interactive-facts', sessionId: window.__sid, stage: 'runs', form: 'on', calls: 'none', why: 'addresses', says: 'idle', waits: null, open: [] }), true)`); await sleep(200); const seven = await seen();
  ok(/^VibeSpace 收不到这个对话提出的问题/.test(seven.line) && /allowedHttpHookUrls/.test(seven.line) && seven.over === 0 && seven.face === 'terminal' && seven.lineBox.t >= seven.screen.b - 1 && seven.lineBox.b <= 844 && seven.lineBox.r <= 390 && seven.wide <= 390 && seven.screen.b - seven.screen.t > 300, 'its calls do not come: one line under the screen says why and what to add, no box opens, and the screen keeps its room', seven); await shot('calls-390-zh');

  console.log('⑦ the end');
  const m2 = starts().length; await type('', 'Ctrl+C', 'Ctrl+C'); const over = await waitFor(`${V}.winInfo.exited && !!${V}.winInfo.content.querySelector('.term-exit-resume')`), eight = await seen(); await shot('ended-390-zh');
  ok(over && eight.line === '', 'twice Ctrl+C: it is over, its window says so and offers a Resume, and the line is gone', { over, eight, rows: await rows() });
  await evalJs(`(window.__was = window.__sid, true)`); const resume = await press('.term-exit-resume', { scroll: 'nearest' }), third = await waitFor(`(() => { const v = [...app.sessions.values()].find((x) => x && x.interactive && x.sessionId !== window.__was && !x.winInfo.exited); if (!v) return false; window.__sid = v.sessionId; return true; })()`, 40000);
  ok(resume === true && third && await until(() => starts().length === m2 + 1) && starts().at(-1).plain === '1' && await has('Claude Code v2.1.358'), 'a press on it: the same conversation, in the same form', { resume, third, starts: starts().length - m2, seen: await seen() });
  if (SHOTS) ok(shots.length === 7 && shots.every((f) => fs.statSync(f).size > 1000), `the pictures are written: ${SHOTS}`, shots);
  ok(pageErrors.length === 0, 'no exception in the page', pageErrors.slice(0, 3));
} catch (e) { ok(false, 'the suite ran to its end', String((e && e.stack) || e)); }
try { const L = hub.log().split('\n').filter((l) => /interactive|standing/i.test(l)); if (L.length) console.log(`the hub on it (the last 20):\n${L.slice(-20).map((l) => `    ${l.slice(0, 260)}`).join('\n')}`); } catch { }
report();
