#!/usr/bin/env node
// test-terminal-cards-chrome — CARDS AND TERMINAL IN A REAL PAGE (row B-1c52, 主开发 r18332, r18337): a throwaway hub in a git worktree (its own data/, a scratch HOME), headless Chrome over raw CDP, and a
// STAND-IN in the place of `claude`, behind the REAL pty-wrapper by the REAL create road: it writes its own lock under its own number, tells the hub by the tree's own hook client which conversation it runs,
// and writes down every byte it is typed and every size it is given. What it «says» this suite writes into its transcript, row by row, as the program does.
//   ① 1280 px: the window opens as Terminal, with the switch in its title bar; a press shows the cards of the conversation
//   ② a call stands as «no result yet»; its result lands ON THAT CARD while the reader is scrolled up, and what they read stays where it was
//   ③ keys, a text by an input method and a paste on the Cards face go nowhere; the press under the cards gives the terminal its keys; no change of face sent it a byte or a size
//   ④ /clear inside the terminal: the cards of the new conversation, and no word of the old one; nothing of the view that was replaced stays behind in the window. And the lines a window has
//      above its screen, whoever draws them, stand above the cards, however many, and can be pressed
//   ⑤ in a group of tabs its own switch is not drawn and its tab has the door; and the page loaded again: the window keeps its face
//   ⑥ 390 px, a phone, in Chinese: the top bar has the door while the Terminal face is on show and the magnifier while the cards are; the line under the cards leads back; nothing runs off the screen
//   ⑦ the program ends: the cards stay, and the window says that they are all
//   --shots <dir> (or VS_UI_SHOTS_DIR): terminal-1280, cards-1280, no-result-1280, cleared-1280, group-1280, terminal-390-zh, cards-390-zh, ended-390-zh
// Requires google-chrome + dtach (SKIP without). Run: node scripts/test-terminal-cards-chrome.mjs [--shots <dir>]
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, realClicker, scratchDir } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
import { checker } from './lib/check.mjs';
import { lines, talk } from './lib/followed-world.mjs';
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it

const TMP = scratchDir('stmp-terminal-cards-chrome'); fs.chmodSync(TMP, 0o700);   // the browser's own temp folder (B-1279)
const require = createRequire(import.meta.url), J = (x) => JSON.stringify(x), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker();
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
try { execSync('command -v dtach', { stdio: 'ignore', shell: '/bin/bash' }); } catch { console.log('SKIP: dtach is not installed: a session cannot be created here'); process.exit(0); }
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-terminal-cards-chrome') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const [PORT, CDP_PORT] = await freePorts(2), VNC_ENV = await vncEnv();
const root = mintRoot('terminal-cards-wt'), wt = path.join(root, 't'), home = path.join(root, 'home'), stub = path.join(root, 'stub'), ctl = path.join(root, 'ctl'), chromeHome = path.join(root, 'chrome-home'), CWD = path.join(home, 'work');
for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace', 'work'].map((x) => path.join(home, x)).concat(stub, ctl, chromeHome)) fs.mkdirSync(d, { recursive: true });
const PROJECT = path.join(home, '.claude', 'projects', CWD.replace(/[^A-Za-z0-9]/g, '-')); fs.mkdirSync(PROJECT, { recursive: true });
const ONE = '5e110000-0000-4000-8000-0000000c0a01', TWO = '5e110000-0000-4000-8000-0000000c0a02', fileOf = (id) => path.join(PROJECT, `${id}.jsonl`);
let last = 0; const stamp = () => { last = Math.max(last + 1, Date.now()); return new Date(last).toISOString(); };   // (a cleared conversation is this window's own where its first row is no older than the clear)
const write = (id, rows) => fs.appendFileSync(fileOf(id), lines(rows.map((r) => ({ ...r, sessionId: id, cwd: CWD, timestamp: stamp() }))));

// ── the stand-in: a lock of its own, the hook client of the tree, its bytes and its sizes written down; `ctl/say` tells it to clear or to end ──
fs.writeFileSync(path.join(stub, 'claude'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
if (process.argv.includes('--version')) { console.log('2.1.358 (Claude Code)'); process.exit(0); }
if (process.argv.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
const CTL = ${J(ctl)}, HOME = ${J(home)}, CWD = ${J(CWD)}, note = (f, x) => fs.appendFileSync(path.join(CTL, f), x + '\\n');
const start = (() => { const t = fs.readFileSync('/proc/self/stat', 'utf8'); return t.slice(t.lastIndexOf(')') + 2).split(' ')[19]; })();
const startedAt = Date.now(), run = (id, source) => {
  fs.writeFileSync(path.join(HOME, '.claude', 'sessions', process.pid + '.json'), JSON.stringify({ pid: process.pid, procStart: start, sessionId: id, cwd: CWD, version: '2.1.358', kind: 'interactive', startedAt, ...(source === 'startup' ? {} : { sessionSince: Date.now() }) }));
  const env = { ...process.env }; delete env.VIBESPACE_SKIP_AGENT_HOOKS;
  const hook = spawn(process.execPath, [${J(path.join(wt, 'data/bin/vibespace-hook.mjs'))}], { env, stdio: ['pipe', 'ignore', 'ignore'] });
  hook.stdin.end(JSON.stringify({ hook_event_name: 'SessionStart', session_id: id, source, cwd: CWD, transcript_path: path.join(${J(PROJECT)}, id + '.jsonl') })); hook.on('exit', () => note('told', id));
  process.stdout.write('\\x1b[2J\\x1b[H a stand-in program · conversation ' + id.slice(-2) + '\\r\\n\\r\\n > ');
};
if (process.stdin.isTTY) process.stdin.setRawMode(true);
process.stdin.on('data', (d) => { const t = d.toString('latin1').replace(/\\x1b\\[[\\d;?]*[a-zA-Z]|\\x1b\\][^\\x07\\x1b]*(?:\\x07|\\x1b\\\\)/g, ''); if (t) note('typed', JSON.stringify(t)); });
process.stdout.on('resize', () => note('sizes', process.stdout.columns + 'x' + process.stdout.rows)); note('sizes', process.stdout.columns + 'x' + process.stdout.rows);
run(${J(ONE)}, 'startup');
setInterval(() => { let t = ''; try { t = fs.readFileSync(path.join(CTL, 'say'), 'utf8'); fs.unlinkSync(path.join(CTL, 'say')); } catch { return; } if (t === 'end') { try { fs.unlinkSync(path.join(HOME, '.claude', 'sessions', process.pid + '.json')); } catch {} process.exit(0); } run(t, 'clear'); }, 100);
`, { mode: 0o755 });
const said = (f) => { try { return fs.readFileSync(path.join(ctl, f), 'utf8').split('\n').filter(Boolean); } catch { return []; } };
const tell = (x) => { fs.writeFileSync(path.join(ctl, 'say.new'), x); fs.renameSync(path.join(ctl, 'say.new'), path.join(ctl, 'say')); };

// ── the hub over the tree's own files, and the browser ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules')); fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: home, CLAUDE_CMD: path.join(stub, 'claude'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1', VS_NO_REAL_CLI: '1' } });
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${wt}-chrome`, 'about:blank'],
  { env: { ...driverEnv(process.env, { runnerNames: false, tmp: TMP }), HOME: chromeHome }, suite: 'test-terminal-cards-chrome' });
let cleaned = false; const cleanup = () => { if (cleaned) return; cleaned = true; try { chrome.kill('SIGKILL'); } catch { } };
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
const waitFor = async (expr, ms = 20000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { try { if (await evalJs(expr)) return true; } catch { } await sleep(120); } return false; };
const until = async (is, ms = 20000) => { for (const t0 = Date.now(); !is() && Date.now() - t0 < ms;) await sleep(60); return is(); };
const press = realClicker({ evalJs, cdp }), shots = [];
const shot = async (name) => { if (!SHOTS) return; await sleep(350); const r = await cdp('Page.captureScreenshot', { format: 'png' }), f = path.join(SHOTS, `${name}.png`); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); shots.push(f); };
const typeKeys = async (text) => { for (const c of text) { await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: c, text: c, unmodifiedText: c }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: c }); } await sleep(400); };

const TERM = `([...(window.app.sessions?.values?.() || [])].find((v) => v && v.cards && v.sessionId === window.__sid))`, C = `${TERM}.cards`;
/** what stands on the Cards face, as a person sees it */
const seen = () => evalJs(`(() => { const t = ${TERM}; if (!t) return null; const c = t.cards, list = c.view && c.view._messageList, box = (e) => { const r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; };
  return { face: c.face, line: c.words ? c.words.textContent : null, note: c.note ? c.note.textContent : null, now: c.state && c.state.now, text: list ? list.innerText : '', cards: list ? list.querySelectorAll('.chat-msg').length : 0, focus: list ? list.contains(document.activeElement) || document.activeElement === list : false, keys: ((a) => (a ? a.tagName + '.' + String(a.className).slice(0, 60) + ' in ' + ((a.closest('[id]') || {}).id || '?') : 'none'))(document.activeElement), inTerminal: !!t.winInfo.content.querySelector('.xterm') && t.winInfo.content.querySelector('.xterm').contains(document.activeElement),
    pane: c.pane && !c.pane.hidden ? box(c.pane) : null, content: box(t.winInfo.content), wide: document.documentElement.scrollWidth, view: { w: innerWidth, h: innerHeight } }; })()`);
await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
const openPage = async () => {
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` }); await sleep(300);
  await evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 150); })(); })');
};

try {
  await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  const t = talk(), u = talk();

  console.log('① 1280 px: two faces');
  await openPage();
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`), frames = []; await new Promise((r) => ws.on('open', r)); ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } });
  ws.send(J({ type: 'create', backend: 'claude', mode: 'terminal', cwd: CWD, cols: 100, rows: 30, sessionName: 'Harbour', reqId: 'tc1' }));
  await until(() => frames.some((m) => m && m.type === 'created')); const sid = (frames.find((m) => m && m.type === 'created') || {}).sessionId; ws.close();
  ok(!!sid && await until(() => said('told').includes(ONE)), 'a Claude terminal by the real create road; its program told the hub which conversation it runs', { sid, told: said('told') });
  write(ONE, [t.user('Where does the harbour keep its lights?'), t.say('In `src/lights.js`. I read it next.'), t.call('toolu_first'), t.result('toolu_first', 'lights.js\npier.js\nquay.js'), t.say('Three files. The lights are in the first.')]);
  const attach = async () => { await evalJs(`window.__sid = ${J(sid)}; if (!${TERM}) app.attachSession(${J(sid)}, 'Harbour', ${J(CWD)}, { mode: 'terminal', backend: 'claude' }); true`); return waitFor(`!!${TERM}`); };
  const there = await attach(); await sleep(1500);
  // who waits for this window's close, by its own signal (a view that is replaced waits no more)
  await evalJs(`(() => { const s = ${TERM}.winInfo._listenerCtl.signal, held = window.__held = new Set(), add = s.addEventListener.bind(s), off = s.removeEventListener.bind(s); s.addEventListener = (k, f, o) => { held.add(f); if (o && o.signal) o.signal.addEventListener('abort', () => held.delete(f), { once: true }); add(k, f, o); }; s.removeEventListener = (k, f, o) => { held.delete(f); off(k, f, o); }; return true; })()`);
  const first = await seen(), sw = await evalJs(`(() => { const bar = ${TERM}.winInfo.titleBar, s = bar.querySelector('.term-face'), r = s && s.getBoundingClientRect(), word = document.createElement('span'), room = () => Math.round(s.getBoundingClientRect().left - word.getBoundingClientRect().right); if (!s) return null; word.className = 'win-says'; word.textContent = 'waits for you'; bar.querySelector(':scope > .window-controls').before(word); const gap = [room()]; s.style.marginLeft = '0'; gap.push(room()); s.style.marginLeft = ''; word.remove(); return { gap, h: Math.round(r.height), words: s.innerText, pressed: [...s.querySelectorAll('button')].map((b) => b.getAttribute('aria-pressed')).join() }; })()`);
  ok(there && first.face === 'terminal' && first.pane === null && !!sw && sw.h === 24 && /Cards[\s\S]*Terminal/.test(sw.words) && sw.pressed === 'false,true', 'its window opens as Terminal, with the switch in its title bar', { first, sw });
  ok(!!sw && sw.gap[0] === 6, 'the word of its state (src/lib/terminal-says-view.js) stands before the switch with room between the two', sw); ok(!!sw && sw.gap[1] === 0, 'RED (the switch without room on its left): the word touches its frame', sw);
  await shot('terminal-1280');
  const typed0 = said('typed').length, sizes0 = said('sizes').length;
  const pressed = await press('.term-face-btn[data-face="cards"]', { scroll: 'nearest' }), drawn = await waitFor(`${C}.view && /The lights are in the first/.test(${C}.view._messageList.innerText)`), one = await seen();
  ok(pressed === true && drawn && /Where does the harbour keep its lights/.test(one.text) && one.line === 'These cards follow the conversation. You write in the terminal.' && one.note === '' && one.focus, 'a press: the messages, the answers and the tool card, with the line that says where to write', { pressed, drawn, one });
  ok(!!one.pane && one.pane.l === one.content.l && one.pane.r === one.content.r && one.pane.b === one.content.b && one.pane.t === one.content.t, 'the cards fill the window\'s room', { pane: one.pane, content: one.content });
  await shot('cards-1280');
  // hidden cards take no key in a real browser (主开发 r19093: a press before the hub knew the conversation drew them hidden, gave them the keys then, and nobody had them there)
  const hid = await evalJs(`(() => { const c = ${C}, s = c.state, l = c.view._messageList, on = () => (document.activeElement === l ? 'cards' : document.activeElement === c.pane ? 'pane' : 'nobody'), r = [on()]; c._now({ ...s, now: 'none', why: 'not-yet' }); r.push(on()); l.focus(); r.push(on()); c._now(s); r.push(on()); return r.join(); })()`);
  ok(hid === 'cards,pane,pane,cards', 'the conversation is not known for a moment: its cards are hidden and take no key, the pane keeps the keys for them, and shown again they have them', hid);

  console.log('② a result lands on its card');
  const many = []; for (let i = 1; i <= 24; i++) many.push(t.user(`Question ${i}.`), t.say(`Answer ${i}: the lamp at pier ${i} is lit.\n\nIt was checked twice.`));
  write(ONE, [...many, t.call('toolu_open')]);
  const open = await waitFor(`/no result yet/.test(${C}.view._messageList.innerText)`), spin = await evalJs(`${C}.view._messageList.querySelectorAll('.chat-spinner').length`), onCard = await evalJs(`(() => { const c = ${C}.view._messageList.querySelector('.chat-msg[data-tool-id="toolu_open"] .chat-tool-output-pending'); return c && c.textContent.trim(); })()`);
  ok(open && spin === 0 && onCard === 'no result yet', 'a call whose result is not written: «no result yet», on its own card too, and nothing spins', { open, spin, onCard });
  await shot('no-result-1280');
  // the reader goes up, by the wheel, and reads one card
  const at = await evalJs(`(() => { const r = ${C}.view._messageList.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  for (let i = 0; i < 6; i++) { await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: at.x, y: at.y, deltaX: 0, deltaY: -260 }); await sleep(90); } await sleep(700);
  const PLACE = `(() => { const l = ${C}.view._messageList, top = l.getBoundingClientRect().top, m = [...l.querySelectorAll('.chat-msg')].find((x) => x.getBoundingClientRect().bottom > top + 40 && /Answer \\d+/.test(x.textContent)); return m && { is: /Answer \\d+/.exec(m.textContent)[0], y: Math.round(m.getBoundingClientRect().top - top), end: Math.round(l.scrollHeight - l.scrollTop - l.clientHeight) }; })()`;
  const before = await evalJs(PLACE); write(ONE, [t.result('toolu_open', 'the harbour is lit'), t.say('All of it is lit.')]);
  const landed = await waitFor(`${C}.view._messages.some((m) => JSON.stringify(m).includes('the harbour is lit')) && ![...${C}.view._messageList.querySelectorAll('.chat-msg')].some((m) => /no result yet/.test(m.textContent))`); await sleep(500); const after = await evalJs(PLACE);
  ok(landed && !!before && before.end > 300 && !!after && after.is === before.is && Math.abs(after.y - before.y) <= 2, 'the result is on that card, and the card that was being read stands where it stood', { landed, before, after });
  await evalJs(`(() => { const l = ${C}.view._messageList; l.scrollTop = l.scrollHeight; return true; })()`);
  ok(await waitFor(`/All of it is lit/.test(${C}.view._messageList.innerText) && !/no result yet/.test(${C}.view._messageList.innerText)`), 'at the end of the list the call has its result and the answer stands below it', await evalJs(`${C}.view._messageList.innerText.slice(-400)`));

  console.log('③ the keys');
  // keys, a text by an input method (composed, then put in), and a paste: whatever the pane has in hand takes them
  await typeKeys('abc'); await cdp('Input.imeSetComposition', { text: 'に', selectionStart: 1, selectionEnd: 1 }); await cdp('Input.insertText', { text: '日本' });
  const PASTE = `(() => { const d = new DataTransfer(); d.setData('text/plain', 'pasted'); document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); return true; })()`; await evalJs(PASTE); await sleep(400);
  const quiet = said('typed').length - typed0, reached = await evalJs(`(() => { const x = ${TERM}.winInfo.content.querySelector('.xterm-helper-textarea'); x.focus(); return document.activeElement === x; })()`);   // (nothing beneath the pane can be given the keys: `inert`)
  const back = await press('.term-cards-line .term-standing-btn:not(.secondary)', { scroll: 'nearest' }); await sleep(400); const term = await seen(); const came = () => said('typed').slice(typed0).map((x) => JSON.parse(x)).join(''); await typeKeys('xyz'); await until(() => came().length >= 3); const keys = came(); await cdp('Input.insertText', { text: 'ime' }); await until(() => came().includes('ime')); await evalJs(PASTE); await until(() => came().includes('pasted')); const all = came();
  ok(quiet === 0 && reached === false && back === true && term.face === 'terminal' && term.inTerminal && keys === 'xyz' && all.includes('ime') && all.includes('pasted'), 'keys, a text by an input method and a paste on the Cards face go nowhere; after the press under the cards all three are the terminal\'s', { quiet, reached, back, inTerminal: term.inTerminal, typed: said('typed').slice(typed0) });
  ok(said('sizes').length === sizes0, 'and no change of face gave the program another size', said('sizes'));

  console.log('④ /clear inside the terminal');
  await press('.term-face-btn[data-face="cards"]', { scroll: 'nearest' }); await waitFor(`${C}.view && ${C}.view._total > 40`); const heldOne = await evalJs('window.__held.size');
  write(TWO, [u.user('A new subject: the lighthouse.'), u.say('The lighthouse has its own file.')]); tell(TWO);
  const cleared = await waitFor(`${C}.view && /The lighthouse has its own file/.test(${C}.view._messageList.innerText)`, 40000), two = await seen();
  ok(cleared && !/harbour keep its lights|Answer \d/.test(two.text) && two.now === 'live' && await evalJs(`${TERM}.winInfo.content.querySelectorAll('.chat-view').length`) === 1, 'the cards are the new conversation\'s, and no word of the old one stands among them', { cleared, two, told: said('told') });
  const heldTwo = await evalJs('window.__held.size'); ok(heldOne > 0 && heldTwo === heldOne, 'the view of the first is let go: nothing of it waits for the window\'s close', { heldOne, heldTwo });
  await shot('cleared-1280');
  // the lines above the screen: one, a second one, one that grows, another module's at the very top; and none again
  const LINES = `(() => { const c = ${C}, box = c.winInfo.content, b = [...box.children].filter((x) => x.classList.contains('term-standing-bar')).map((x) => x.getBoundingClientRect()), end = Math.max(box.getBoundingClientRect().top, ...b.map((r) => r.bottom)), p = c.pane.getBoundingClientRect(); return { n: box.querySelectorAll(':scope > [id^="made-line-"]').length, high: Math.round(end - box.getBoundingClientRect().top), off: Math.round(Math.abs(p.top - end)), end: Math.round(box.getBoundingClientRect().bottom - p.bottom), free: b.every((r) => !!document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('.term-standing-bar')) }; })()`;
  const lines = [await evalJs(LINES)], step = async (js) => { await evalJs(`(() => { const c = ${C}, box = c.winInfo.content, line = (id, words) => { const e = document.createElement('div'); e.className = 'term-standing-bar'; e.id = id; e.textContent = words; return e; }; ${js}; return true; })()`); await sleep(250); lines.push(await evalJs(LINES)); };
  await step(`box.insertBefore(line('made-line-1', 'One line.'), box.firstChild)`); await step(`document.getElementById('made-line-1').after(line('made-line-2', 'A second line.'))`); await step(`document.getElementById('made-line-2').textContent = 'It has more to say now. '.repeat(30)`); await step(`box.insertBefore(line('made-line-3', 'Another module, at the very top.'), box.firstChild)`); await step(`for (const e of box.querySelectorAll('[id^="made-line-"]')) e.remove()`);
  ok(lines.map((x) => x.n).join() === '0,1,2,2,3,0' && lines.every((x) => x.off <= 1 && x.end === 0 && x.free) && lines[1].high > lines[0].high && lines[2].high > lines[1].high && lines[3].high > lines[2].high + 20 && lines[4].high > lines[3].high && lines[5].high === lines[0].high, 'the cards begin below every line the window has above its screen, also one that grew, and each of them can be pressed; with none they have the whole room again', lines);

  console.log('⑤ in a group, and loaded again');
  await evalJs(`(() => { const wm = app.wm, a = ${TERM}.winInfo, b = wm.createWindow({ title: 'Beside', type: 'files', x: 40, y: 40, width: 500, height: 400 }); window.__beside = b.id; wm.createTabChain(a, b); wm.switchTab(a._tabChain, 0); return true; })()`); await sleep(500);
  const DOORS = `(() => { const bar = ${TERM}.winInfo.titleBar, s = bar.querySelector('.term-face'), d = bar.querySelector('.tab-item.active > .term-face-door'), r = d && d.getBoundingClientRect(); return { own: s ? s.getClientRects().length : -1, tab: d ? d.title : null, w: r ? Math.round(r.width) : 0 }; })()`;
  const inGroup = await evalJs(DOORS); await shot('group-1280'); const byTab = await press('.tab-item.active > .term-face-door', { scroll: 'nearest' }); await sleep(300); const faced = (await seen()).face, turned = (await evalJs(DOORS)).tab;
  await evalJs(`(app.wm.closeWindow(window.__beside), 1)`); await sleep(500); const alone = await evalJs(DOORS);
  ok(inGroup.own === 0 && inGroup.tab === 'Show the terminal' && inGroup.w > 0 && byTab === true && faced === 'terminal' && turned === 'Show the cards' && alone.own === 1 && alone.tab === null, 'in a group of tabs its tab has the door to the other face, and its own switch is not drawn beside another window\'s tab; alone again it has the switch', { inGroup, byTab, faced, turned, alone });
  await press('.term-face-btn[data-face="cards"]', { scroll: 'nearest' }); await waitFor(`${C}.view && ${C}.state && ${C}.state.now === 'live'`);
  await sleep(3500); await openPage(); const again = await attach() && await waitFor(`${C}.face === 'cards' && ${C}.view && /The lighthouse has its own file/.test(${C}.view._messageList.innerText)`);
  ok(again, 'the window has the face it had', await seen());

  console.log('⑥ 390 px, a phone, in Chinese');
  await evalJs(`localStorage.setItem('vibespace.lang', 'zh'); localStorage.removeItem('vibespace.terminalFace'); true`);
  await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', platform: 'Linux armv8l' });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await openPage(); await attach(); await evalJs(`app.wm.focusWindow(${TERM}.winInfo.id); app.phoneHome?.hide?.(); true`); await sleep(1200);
  const bar = () => evalJs(`(() => { const vis = (id) => { const e = document.getElementById(id), r = e && e.getBoundingClientRect(); return r && r.width > 0 ? { w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right) } : null; }; const kids = [...document.getElementById('mobile-nav').children].filter((e) => e.getClientRects().length); return { face: vis('mobile-nav-face'), search: vis('mobile-nav-search'), title: vis('mobile-nav-title'), label: document.getElementById('mobile-nav-face').title, right: Math.round(Math.max(...kids.map((e) => e.getBoundingClientRect().right))) }; })()`);
  const b0 = await bar(); await shot('terminal-390-zh');
  ok(!!b0.face && b0.face.w >= 44 && b0.face.h >= 44 && b0.search === null && b0.label === '显示卡片' && b0.right <= 390, 'the top bar has the door to the cards, and every button of it is on the screen', b0);
  const tapped = await press('#mobile-nav-face', { scroll: 'nearest' }), zh = await waitFor(`${C}.view && /The lighthouse has its own file/.test(${C}.view._messageList.innerText)`), b1 = await bar(), three = await seen();
  const line = await evalJs(`(() => { const l = ${C}.line.getBoundingClientRect(), g = ${C}.goBtn.getBoundingClientRect(); return { bottom: Math.round(l.bottom), h: Math.round(g.height), right: Math.round(g.right), go: ${C}.goBtn.textContent }; })()`);
  ok(tapped === true && zh && b1.face === null && !!b1.search && !!b1.title && !!b0.title && b1.title.w >= b0.title.w - 2, 'a press: the cards, the magnifier in the door\'s place, and the title keeps its room', { tapped, b0, b1 });
  ok(three.line === '卡片会跟着对话更新。要写内容，请到终端里写。' && line.go === '回到终端' && line.h >= 44 && line.right <= 390 && line.bottom <= 844 && three.wide <= 390, 'the line under the cards stands on the screen, with a press as large as a finger', { line, words: three.line, wide: three.wide });
  await shot('cards-390-zh');

  console.log('⑦ the program ends');
  tell('end'); const over = await waitFor(`${C}.words.textContent === ${JSON.stringify(zhSays('This session has ended. The cards show this conversation to its end.'))}`, 30000), last = await seen();
  ok(over && /The lighthouse has its own file/.test(last.text), 'the cards stay, and the window says that they are all', { line: last.line, cards: last.cards });
  await shot('ended-390-zh');
  if (SHOTS) ok(shots.length === 8 && shots.every((f) => fs.statSync(f).size > 1000), `the pictures are written: ${SHOTS}`, shots);
  ok(pageErrors.length === 0, 'no exception in the page', pageErrors.slice(0, 3));
} catch (e) { ok(false, 'the suite ran to its end', String((e && e.stack) || e)); }
try { const L = hub.log().split('\n').filter((l) => /terminal-cards|standing/i.test(l)); if (L.length) console.log(`the hub on the cards and the terminal's conversation (the last 20):\n${L.slice(-20).map((l) => `    ${l.slice(0, 260)}`).join('\n')}`); } catch { }
report();
