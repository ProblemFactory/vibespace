#!/usr/bin/env node
// AN INTERACTIVE CONVERSATION FROM ITS START TO ITS END, IN A REAL PAGE (row B-1c52: the third mode, Chat (interactive)): a throwaway hub in a git worktree (its own data/, a scratch HOME) with the mode's switch on
// in its environment, headless Chrome over raw CDP, and the stand-in for Claude Code (scripts/lib/fake-interactive-claude.mjs) in the place of `claude`, behind the real wrapper, by the REAL start road: the
// page asks for it, the hub starts it. Its model is a small server of this suite. No program of a vendor is started.
//   ① 1280 px: the start: Cards is its own face, with the box under them; its own screen under Terminal; our calls ride in its settings and no value of a token does
//   ② a message by the box; it asks: a card with its buttons, and the list says that it waits; yes, and the cards go on; what waits is one group and comes back whole; Stop
//      an ask answered on the screen takes its card away; who is sent to an ask comes to its card, and the face that was chosen stays
//   ③ the hub is started again while a question stands: its card answers it. The page loaded again: the same window, with the face it had
//   ④ a page of the program's own before its start (a folder it may not trust yet): the list says that it waits before there is any record, and the line says it; the program goes
//      there and then: what was written to it stays in the box, to be copied, and the end does not cover it
//   ⑤ a restart comes back in the same form, by what the hub knows of the run it ended
//   ⑥ 390 px, a phone, in Chinese: a message, the card that answers it with buttons as large as a finger, the way to the terminal and back, a command's name with words behind it, and why its calls
//      do not come: nothing runs off the screen
//   ⑦ the program ends: how, with a Resume that starts it in the same form again
//   --shots <dir> (or VS_UI_SHOTS_DIR): start-1280, asks-cards-1280, waiting-1280, asks-1280, page-cards-1280, ended-early-1280, asks-cards-390-zh, cards-390-zh, which-390-zh, calls-390-zh, ended-390-zh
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

// ── its model: «go x» asks for a command, «hold it» speaks until it is released, every other message is answered ──
let nth = 0; const holds = new Set(); const model = http.createServer((req, res) => {
  const parts = []; req.on('data', (d) => parts.push(d)); req.on('end', () => {
    let body = {}; try { body = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { } const u = lastWords(body), m = /go (\w)$/.exec(u), id = `msg_made${++nth}`;
    if (!(body.tools && body.tools.length > 2) && !body.stream) { res.writeHead(200, { 'content-type': 'application/json' }); res.end(J({ id, type: 'message', role: 'assistant', model: body.model, content: [{ type: 'text', text: '{"title":"A made title"}' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } })); return; }
    const ran = /^\[result/.test(u) || /ran-\w/.test(u), block = m ? { type: 'tool_use', id: `toolu_${id}`, name: 'Bash', input: {} } : { type: 'text', text: '' }, input = m && J({ command: `touch t${m[1]}.txt && echo ran-${m[1]}`, description: 'Make it' });
    res.writeHead(200, { 'content-type': 'text/event-stream', 'request-id': `req_made${nth}` }); const say = (o) => res.write(`event: ${o.type}\ndata: ${J(o)}\n\n`);
    say({ type: 'message_start', message: { id, type: 'message', role: 'assistant', model: body.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 100, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } });
    say({ type: 'content_block_start', index: 0, content_block: block }); say({ type: 'content_block_delta', index: 0, delta: m ? { type: 'input_json_delta', partial_json: input } : { type: 'text_delta', text: ran ? 'The file is made.' : 'The lamp at the pier is lit.' } }); if (/hold it$/.test(u)) { holds.add(res); res.on('close', () => holds.delete(res)); return; }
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
const begin = () => startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: home, CLAUDE_CMD: path.join(stub, 'claude'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_CHAT_INTERACTIVE: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1', VS_NO_REAL_CLI: '1' } });
let hub = begin();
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
/** the box as it stands empty: has it a bar to scroll by, and how large is its way to the terminal */
const boxLine = () => evalJs(`(() => { const e = document.querySelector('.ixb-text'), d = document.querySelector('.ixb-face').getBoundingClientRect(); return { bar: e.scrollHeight > e.clientHeight, door: Math.round(Math.min(d.width, d.height)), l: Math.round(d.left) }; })()`);
/** a person's words into the box, and Enter · a part of the page, as it lies there */
const write = async (words) => { await press('.ixb-text', { scroll: 'nearest' }); await cdp('Input.insertText', { text: words }); await sleep(60); await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...KEY.Enter }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...KEY.Enter }); await sleep(60); }, boxText = () => evalJs(`document.querySelector('.ixb-text').value`);
const part = (sel) => evalJs(`(() => { const e = document.querySelector(${J(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.right) - Math.round(r.left), h: Math.round(r.height) }; })()`);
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
  await openPage(); const there = await start(CWD, 'Harbour'), boxed = there && await waitFor(`${V}.box && ${V}.box.element.getBoundingClientRect().height > 0 && ${ROW}.form === 'interactive'`), one = await seen(), low = await part('.ixb'), line1 = await boxLine(), s0 = (await until(() => starts().length > 0) && starts()[0]) || { argv: [] }, set = s0.argv[s0.argv.indexOf('--settings') + 1] || '{}';
  ok(boxed && one.face === 'cards' && one.xterm === 0 && one.cards === '' && one.over === 0 && one.form === 'interactive' && !!one.pane && one.pane.b === one.content.b && low.b <= one.content.b && low.w === one.pane.r - one.pane.l && line1.bar === false && line1.door === 0, 'a start by the page and the hub’s own road: its window has the cards on show, the box under them, one line with no bar to scroll by, and nothing is said', { one, low, line1 });
  ok(s0.plain === '1' && s0.size === '240x400' && Object.keys(JSON.parse(set).hooks || {}).includes('PermissionRequest') && !Object.keys(JSON.parse(set).hooks || {}).includes('Stop') && !/Bearer (?!\$)/.test(J(s0.argv)), 'the program has its own size whatever the window’s is, our calls ride in its settings, none of them at a turn’s end, and no value of a token stands on its line', { size: s0.size, plain: s0.plain });
  await shot('start-1280'); await face('terminal'); const stands = await has('Claude Code v2.1.358'), own = await seen();
  ok(stands && own.line === '' && await evalJs(`/Screen Reader Mode: on via/.test(${V}.screen.text())`) && own.screen.l === own.content.l && own.screen.r === own.content.r && own.screen.t === own.content.t && Math.abs(own.screen.b - own.content.b) <= 1 && await evalJs(`(() => { const s = ${V}.winInfo.titleBar.querySelector('.term-face'); return !!s && /Cards[\\s\\S]*Terminal/.test(s.innerText); })()`), 'under Terminal the program’s own screen, in its plain form, fills the window, and the title bar has the switch of the two faces', { own, rows: await rows() });

  console.log('② the box and the cards that answer');
  const pressed = await press('.term-face-btn[data-face="cards"]', { scroll: 'nearest' }); await write('go Y'); const card = await waitFor(`!!document.querySelector('.ixa-card')`), told = await waitFor(`${ROW}.says && ${ROW}.says.is === 'waiting' && /touch tY/.test(JSON.stringify(${ROW}.interactive || {}))`), drawn = await waitFor(`${C}.view && /go Y/.test(${C}.view._messageList.innerText)`), two = await seen(), ask = await part('.ixa-card'), said = await evalJs(`document.querySelector('.ixa-card').innerText`);
  ok(pressed === true && card && told && drawn && two.asked === false && two.cards === '' && two.over === 0 && two.says.kind === 'permission' && !!two.mark && await boxText() === '', 'a message by the box: it stands in the cards and nowhere else; it asks, the list and the title bar say so, and the screen beneath is not sent', { pressed, card, told, drawn, two, box: await boxText() });
  ok(/touch tY\.txt && echo ran-Y/.test(said) && !/always/i.test(said) && ask.b <= low.t && ask.r <= two.pane.r && ask.l >= two.pane.l, 'its card stands above the box, with what is asked and no button called always', { said, ask }); await shot('asks-cards-1280');
  await sleep(900); const yes = await press('.ixa-card .chat-perm-allow', { scroll: 'nearest' }), ran = await waitFor(`/The file is made/.test(${C}.view._messageList.innerText) && !document.querySelector('.ixa-card') && !${V}.facts.waits`); ok(yes === true && ran, 'a press on its yes: the command ran, the card is gone and the cards go on', { yes, ran, seen: await seen(), said: await evalJs(`(document.querySelector('.ixa-card') || {}).innerText || null`) });
  await write('hold it'); const busy = await waitFor(`!document.querySelector('.ixb-stop').hidden`); await write('waiting one'); await waitFor(`document.querySelectorAll('.ixb-wait').length === 1`); await write('waiting two'); const group = await waitFor(`document.querySelectorAll('.ixb-wait').length === 2`); await shot('waiting-1280'); const back = await press('.ixb-waits .term-standing-btn', { scroll: 'nearest' }), whole = await waitFor(`document.querySelector('.ixb-text').value.trim() === 'waiting one\\n\\nwaiting two' && document.querySelector('.ixb-waits').hidden`);
  ok(busy && group && back === true && whole, 'what is sent into a turn waits as one group; taken back it stands in the box, all of it', { busy, group, back, whole, box: await boxText() });
  await evalJs(`(${V}.box.box.value = '', ${V}.box._keep(), ${V}.box._paint(), true)`); const stop = await press('.ixb-stop', { scroll: 'nearest' }), quiet = await waitFor(`document.querySelector('.ixb-stop').hidden`); ok(stop === true && quiet && holds.size === 0, 'Stop: the turn is over, and the model is let go', { stop, quiet, holds: holds.size, said: await evalJs(`document.querySelector('.ixb-said').textContent`) });
  await write('go X'); await waitFor(`!!document.querySelector('.ixa-card')`); await press('.term-face-btn[data-face="terminal"]', { scroll: 'nearest' }); const beside = await has('Permission Required: Bash command'), three = await seen(); await shot('asks-1280'); await evalJs(`(app.landOnTerminal(window.__sid), true)`); const sent = await seen(), at = await evalJs(`!!document.activeElement.closest('.ixa-card')`), kept = await evalJs(`JSON.parse(localStorage.getItem('vibespace.terminalFace') || '[]')`);
  ok(beside && three.line === '' && sent.face === 'cards' && at === true && J(kept) === J([`${one.sid}|terminal`]), 'its dialog stands on its own screen beside the card; who is sent to it comes to the card, and the face that was chosen stays kept', { beside, three, sent: sent.face, at, kept });
  await face('terminal'); await has('Permission Required: Bash command'); await type('1', 'Enter'); const there2 = await has('ran-X'); await face('cards'); const gone = await waitFor(`!document.querySelector('.ixa-card') && !${V}.facts.waits`); ok(there2 && gone, 'answered on the screen: its card goes', { there2, gone, seen: await seen() });

  console.log('③ the hub goes while it asks, and the page is loaded again');
  await write('go W'); await waitFor(`!!document.querySelector('.ixa-card')`); hub.stop({ hubOnly: true }); await waitFor(`app.ws.connected !== true`); hub = begin(); await hub.ready(); const linked = await waitFor(`app.ws.connected === true`, 40000), still = await waitFor(`!!document.querySelector('.ixa-card') && /touch tW/.test(document.querySelector('.ixa-card').innerText) && !!${V}.facts.waits && ${V}.facts.open.some((a) => a.held)`, 40000); await sleep(900);
  const yesW = await press('.ixa-card .chat-perm-allow', { scroll: 'nearest' }), ranW = await waitFor(`!document.querySelector('.ixa-card') && !${V}.facts.waits`); await face('terminal'); ok(linked && still && yesW === true && ranW && await has('ran-W'), 'a hub that was started again while its question stood knows of it, and its card answers', { linked, still, yesW, ranW, seen: await seen(), rows: await rows() }); await face('cards');
  const sid = one.sid; await sleep(3500); await openPage(); await evalJs(`(window.__sid = ${J(sid)}, !${V} && app.attachSession(${J(sid)}, 'Harbour', ${J(CWD)}, { mode: 'terminal', backend: 'claude' }), true)`);
  const again = await waitFor(`!!${V} && ${C} && ${C}.face === 'cards' && ${C}.view && /The file is made/.test(${C}.view._messageList.innerText)`); await face('terminal'); ok(again && await has('The file is made.'), 'the same window, with the face it had, and its screen as it stands', { again, seen: await seen(), rows: await rows() });

  console.log('④ a page before the start');
  const early = await start(OTHER, 'Lighthouse'); await face('terminal'); const trust = early && await has('Trust this folder?'), listed = await waitFor(`${ROW}.says && ${ROW}.says.is === 'waiting' && (${ROW}.interactive || {}).stage === 'page'`); await face('cards'); const five = await seen(), PAGE = 'The program asks something before it starts. Answer it in the terminal: “trust this folder”';
  ok(trust && listed && five.row.stage === 'page' && five.cards === PAGE && /no conversation yet/.test(five.note) && five.over === 0, 'a folder it may not trust yet: the list says that it waits, before there is a record, and the line says what for: it is never called dead', { trust, listed, five });
  await shot('page-cards-1280');
  await evalJs(`(${V}.box.focus(), true)`); await cdp('Input.insertText', { text: 'my first words' }); await sleep(60); await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...KEY.Enter }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...KEY.Enter }); const held4 = await waitFor(`${V}.box.box.value.trim() === 'my first words' && ${V}.box._said.textContent !== ''`), why4 = await evalJs(`${V}.box._said.textContent`);
  await face('terminal'); await has('Trust this folder?'); await type('n', 'Enter'); const gone4 = await waitFor(`${V}.winInfo.exited`), msg4 = await evalJs(`(${V}.winInfo.content.querySelector('.term-exit-msg') || {}).textContent || ''`); await face('cards'); await sleep(200); const left4 = await evalJs(`(() => { const b = ${V}.box, r = b.element.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), c = ${V}.winInfo.content.getBoundingClientRect(); return { value: b.box.value.trim(), closed: b.box.readOnly, said: b._said.textContent, seen: r.height > 0 && b.element.contains(e) && r.bottom <= c.bottom + 1, buttons: [...b.element.querySelectorAll('.ixb-send, .ixb-stop')].filter((x) => x.offsetParent).length }; })()`);
  ok(held4 && why4 === 'Claude Code asks something before it starts. Answer that first.' && gone4 && /What you wrote stands in the box under the cards/.test(msg4) && left4.value === 'my first words' && left4.closed && /^This conversation ended before it began/.test(left4.said) && left4.seen && left4.buttons === 0, 'the program goes before there is a conversation: what was written to it stands in the box, to be read and copied, with why; nothing lies over it, and the end on the screen says where the words are', { held4, why4, gone4, msg4, left4 }); await shot('ended-early-1280');
  await evalJs(`(app.wm.closeWindow(${V}.winInfo.id), window.__sid = ${J(sid)}, true)`);

  console.log('⑤ a restart, with a message that waits and words that were never sent');
  await waitFor(`!!${ROW}.webuiId`); await face('cards'); await write('hold it'); await waitFor(`!document.querySelector('.ixb-stop').hidden`); await write('kept for later'); const waitsThere = await waitFor(`document.querySelectorAll('.ixb-wait').length === 1`); await press('.ixb-text', { scroll: 'nearest' }); await cdp('Input.insertText', { text: 'half a line' }); await sleep(600); const n = starts().length; await evalJs(`(app.restartConversationInPlace({ webuiId: ${J(sid)} }), window.__sid = null, true)`);
  const anew = await waitFor(`(() => { const v = [...app.sessions.values()].find((x) => x && x.interactive && x.sessionId !== ${J(sid)} && !x.winInfo.exited); if (!v) return false; window.__sid = v.sessionId; return true; })()`, 40000), goes = anew && await waitFor(`!!${V}.box && ${V}.box.box.value.trim() === 'kept for later\\n\\nhalf a line' && ${V}.box.waits.length === 0`), box2 = await boxText();
  ok(waitsThere && goes, 'what waited in the program that ended, and what stood in the box, stand in the box of its next run; nothing is said to wait there', { waitsThere, goes, box2 }); await evalJs(`(${V}.box.box.value = '', ${V}.box._keep(), ${V}.box._paint(), true)`); await face('terminal'); const stands2 = anew && await has('Claude Code v2.1.358'), last = starts().at(-1);
  ok(stands2 && starts().length === n + 1 && last.argv.includes('--resume') && last.plain === '1', 'ended and started again: it comes back in the same form, which its window names', { anew, starts: starts().map((s) => [s.argv.includes('--resume'), s.plain]), seen: await seen() });

  console.log('⑥ 390 px, a phone, in Chinese');
  const sid2 = await evalJs('window.__sid'); await sleep(3500); await evalJs(`localStorage.setItem('vibespace.lang', 'zh'); localStorage.removeItem('vibespace.terminalFace'); true`);
  await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', platform: 'Linux armv8l' });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await openPage(); await evalJs(`(window.__sid = ${J(sid2)}, !${V} && app.attachSession(${J(sid2)}, 'Harbour', ${J(CWD)}, { mode: 'terminal', backend: 'claude' }), true)`); await waitFor(`!!${V}`); await evalJs(`(app.wm.focusWindow(${V}.winInfo.id), app.phoneHome?.hide?.(), true)`); await waitFor(`!!${V}.box && ${V}.facts && ${V}.facts.stage === 'runs'`); await sleep(900);
  await press('.ixb-text', { scroll: 'nearest' }); await cdp('Input.insertText', { text: 'go Z' }); const out = await press('.ixb-send', { scroll: 'nearest' }), askZ = await waitFor(`!!document.querySelector('.ixa-card')`); await sleep(900); const six = await seen(), card6 = await part('.ixa-card'), low6 = await part('.ixb'), buttons = await evalJs(`[...document.querySelectorAll('.ixa-card .chat-perm-btn, .ixb-send')].filter((b) => b.offsetParent).map((b) => { const r = b.getBoundingClientRect(); return [b.textContent, Math.round(r.height), Math.round(r.left), Math.round(r.right)]; })`), zh = await evalJs(`document.querySelector('.ixa-card').innerText`), wide6 = await evalJs(`(() => { const w = document.querySelector('.ixa-wider'); return w ? w.querySelector('.chat-perm-btn').getBoundingClientRect().top - w.querySelector('.ixa-note').getBoundingClientRect().bottom : null; })()`);
  ok(out === true && askZ && /允许/.test(zh) && /权限更大的模式/.test(zh) && /touch tZ\.txt/.test(zh) && buttons.length >= 6 && buttons.every(([, h, l, r]) => h >= 44 && l >= 0 && r <= 390) && six.wide <= 390 && card6.r <= 390 && low6.b <= 844 && wide6 !== null && wide6 >= 0, 'a message by a finger, and the card that asks: in Chinese, each button as large as a finger, nothing beside the screen, and what the wider mode is stands above its button', { out, askZ, zh, buttons, six, card6, low6, wide6 }); await shot('asks-cards-390-zh');
  const yesZ = await press('.ixa-card .chat-perm-allow', { scroll: 'nearest' }), ranZ = await waitFor(`!document.querySelector('.ixa-card') && !${V}.facts.waits && /ran-Z|The file is made/.test(${C}.view._messageList.innerText)`), restZ = await waitFor(`!(${ROW}.says && ${ROW}.says.is === 'waiting')`), line6 = await boxLine(); ok(yesZ === true && ranZ && restZ && line6.bar === false && line6.door >= 44 && line6.l >= 0, 'yes: it ran, the list says no more that it waits, and beside the box stands the way to the program’s own screen, as large as a finger', { yesZ, ranZ, restZ, line6, seen: await seen() }); await shot('cards-390-zh');
  await press('.ixb-text', { scroll: 'nearest' }); await cdp('Input.insertText', { text: '/tmp 满了，清理一下' }); const sent7 = await press('.ixb-send', { scroll: 'nearest' }); await sleep(250); const which = await evalJs(`(() => { const n = document.querySelector('.ixb-note'); return { said: n.querySelector('.ixb-said').textContent, box: document.querySelector('.ixb-text').value, b: [...n.querySelectorAll('button')].filter((x) => x.offsetParent).map((x) => { const r = x.getBoundingClientRect(); return [x.textContent, Math.round(r.height), Math.round(r.left), Math.round(r.right)]; }) }; })()`), low7 = await part('.ixb');
  ok(sent7 === true && /在你选择之前，什么都不会发送/.test(which.said) && which.box === '/tmp 满了，清理一下' && which.b.length === 2 && which.b.every(([, h, l, r]) => h >= 44 && l >= 0 && r <= 390) && low7.b <= 844 && low7.r <= 390, 'a command’s name with words behind it: nothing is sent, the words stand in the box, and there is a button for each of the two, as large as a finger', { sent7, which, low7 }); await shot('which-390-zh'); await evalJs(`(${V}.box.box.value = '', ${V}.box._sayNot(), ${V}.box._keep(), ${V}.box._paint(), true)`);
  const door = await press('.ixb-face', { scroll: 'nearest' }), there6 = await has('ran-Z'), backZ = await press('#mobile-nav-face', { scroll: 'nearest' }), cardsZ = await waitFor(`${C}.face === 'cards'`), againZ = await press('.ixb-face', { scroll: 'nearest' }); ok(door === true && there6 && backZ === true && cardsZ && againZ === true && await waitFor(`${C}.face === 'terminal'`), 'a press on it: the program’s own screen; the top bar leads back to the cards', { door, there6, backZ, cardsZ, againZ, seen: await seen(), rows: await rows() });
  await evalJs(`(${V}._hear({ type: 'interactive-facts', sessionId: window.__sid, stage: 'runs', form: 'on', calls: 'none', why: 'addresses', says: 'idle', waits: null, open: [] }), true)`); await sleep(200); const seven = await seen();
  ok(/^VibeSpace 收不到这个对话提出的问题/.test(seven.line) && /allowedHttpHookUrls/.test(seven.line) && seven.over === 0 && seven.face === 'terminal' && seven.lineBox.t >= seven.screen.b - 1 && seven.lineBox.b <= 844 && seven.lineBox.r <= 390 && seven.wide <= 390 && seven.screen.b - seven.screen.t > 300, 'its calls do not come: one line under the screen says why and what to add, no box opens, and the screen keeps its room', seven); await shot('calls-390-zh');

  console.log('⑦ the end');
  const m2 = starts().length; await type('', 'Ctrl+C', 'Ctrl+C'); const over = await waitFor(`${V}.winInfo.exited && !!${V}.winInfo.content.querySelector('.term-exit-resume')`), eight = await seen(); await shot('ended-390-zh');
  ok(over && eight.line === '', 'twice Ctrl+C: it is over, its window says so and offers a Resume, and the line is gone', { over, eight, rows: await rows() });
  await evalJs(`(window.__was = window.__sid, true)`); const resume = await press('.term-exit-resume', { scroll: 'nearest' }), third = await waitFor(`(() => { const v = [...app.sessions.values()].find((x) => x && x.interactive && x.sessionId !== window.__was && !x.winInfo.exited); if (!v) return false; window.__sid = v.sessionId; return true; })()`, 40000);
  const began = await until(() => starts().length === m2 + 1), runs = await waitFor(`${ROW}.form === 'interactive' && (${ROW}.interactive || {}).stage === 'runs' && ${C}.view && /go Z/.test(${C}.view._messageList.innerText)`), its = await seen(), over8 = await press('.ixb-face', { scroll: 'nearest' }), own8 = await has('Claude Code v2.1.358');
  ok(resume === true && third && began && starts().at(-1).plain === '1' && runs && its.face === 'cards' && over8 === true && own8, 'a press on it: the same conversation, in the same form, its cards on show and its screen behind the way to the terminal', { resume, third, starts: starts().length - m2, runs, its, over8, own8 });
  if (SHOTS) ok(shots.length === 11 && shots.every((f) => fs.statSync(f).size > 1000), `the pictures are written: ${SHOTS}`, shots);
  ok(pageErrors.length === 0, 'no exception in the page', pageErrors.slice(0, 3));
} catch (e) { ok(false, 'the suite ran to its end', String((e && e.stack) || e)); }
try { const L = hub.log().split('\n').filter((l) => /interactive|standing/i.test(l)); if (L.length) console.log(`the hub on it (the last 20):\n${L.slice(-20).map((l) => `    ${l.slice(0, 260)}`).join('\n')}`); } catch { }
report();
