#!/usr/bin/env node
// lane bl-design (主开发 r19459 / r19462, the owner's wish: «switch off the blinking of one desktop, silence a conversation or a Task Group»): THE
// MUTE AS A PERSON MEETS IT. A hub of this tree on scratch folders, five conversations of a stand-in program, two screens and a phone in headless
// Chrome; every turn is the stand-in's, every question is asked by the real `vibespace-ask` from inside its conversation.
//   ① not muted: a turn that ends in a window that is not in front blinks, on both screens
//   ② a desktop, by the right-click menu of its square: the bell on it here and on the other screen; what ends there shows nothing; a question
//      there stands still, in For you too, with no pop-up; opened, its window shows the point; the phone's list the same
//   ③ a conversation, by its card's menu: its own bell before its title, no blink; a question leaves a still point
//   ④ a Task Group, by the menu of its head: its conversations, and nobody else's
//   ⑤ taken back by the same menus: what ends there blinks again; a page loaded anew knows what is muted
//   RED CONTROL (the page's sheet and script as they are, the decision made deaf to the mute): the muted window blinks
// PNGs only into $VS_UI_SHOTS_DIR (the kit's `--shots`). No model, no vendor, no account.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratchDir, anchored, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, stillPresser } from './scratch.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { checker } from './lib/check.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // the suites' one hub start
import { buildClientBundleApi } from './client-bundle.mjs';   // …and their one build of the page
import { driverEnv } from './lib/keeper-record-ends.mjs';   // the one scrub of a browser's start
import { startChrome } from './cdp-page-target.mjs';   // the one door of a browser's start and its first answer
const SCRUB_TMP = scratchDir('stmp-mute-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker(), SHOTS = process.env.VS_UI_SHOTS_DIR || null, J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), WebSocket = require(path.join(repo, 'node_modules/ws'));
const VNC_ENV = await vncEnv(), ROOT = mintRoot('mute-chrome'), BIN = path.join(ROOT, 'bin'), CWD = path.join(ROOT, 'work'), wt = path.join(ROOT, 'tree'), home = path.join(ROOT, 'home'), chromeHome = path.join(ROOT, 'chrome-home'), chromeRun = path.join(ROOT, 'chrome-run');
for (const d of [BIN, CWD, chromeHome, chromeRun, ...['.claude/projects', '.claude/sessions', '.config', '.vibespace'].map((x) => path.join(home, x))]) fs.mkdirSync(d, { recursive: true }); fs.chmodSync(chromeRun, 0o700);
let chrome = null; process.on('exit', () => { try { if (chrome) chrome.child.kill('SIGKILL'); } catch { } });   // behind the root's own end, which ends all that has its home there
armWatchdog({ capMs: 420e3, exit: (c) => process.exit(c) });

// the stand-in program: one turn a message; «ask» asks the person by the real command, from inside the conversation, and ends its turn
fs.writeFileSync(path.join(BIN, 'claude'), `#!${process.execPath}
const { execFileSync } = require('child_process'); if (process.argv.includes('--version')) { console.log('2.1.308 (Claude Code) stub'); process.exit(0); }
const SID = require('crypto').randomUUID(), out = (o) => process.stdout.write(JSON.stringify(o) + '\\n'); let n = 0, buf = '';
out({ type: 'system', subtype: 'init', session_id: SID, model: 'claude-fable-5-1', cwd: process.cwd(), tools: ['Read'], permissionMode: 'default', claude_code_version: '2.1.308' });
process.stdin.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); let m = null; try { m = JSON.parse(line); } catch {} if (!m || m.type !== 'user') continue; const k = n++, said = JSON.stringify(m.message || m);
  setTimeout(() => { if (said.includes('please ask')) { try { execFileSync('vibespace-ask', [(/please ask ([^?"]+[?])/.exec(said) || [])[1] || 'Shall the old files go?', '--detail', 'They were not opened for a year. I recommend yes.', '--urgency', 'urgent'], { stdio: 'ignore', timeout: 20000 }); } catch (e) { process.stderr.write(String(e)); } }
    out({ type: 'assistant', session_id: SID, uuid: 'a-' + SID + k, message: { id: 'm' + SID + k, type: 'message', role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'text', text: 'Done: answer ' + (k + 1) + '.' }], stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 4 } } });
    out({ type: 'result', subtype: 'success', is_error: false, duration_ms: 30, num_turns: 1, result: 'done', session_id: SID, total_cost_usd: 0.001, usage: { input_tokens: 10, output_tokens: 4 } }); }, 120); } });
process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(require(path.join(repo, 'package.json')).version)};\n`);
const build = (out) => buildClientBundleApi({ repo, entry: path.join(wt, 'src/client.js'), outFile: path.join(wt, 'public', out) });
{ const f = path.join(wt, 'src/desktop-switch.js'), whole = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, anchored(whole, "  if (!muted) return waits ? 'blinking' : 'none';", "  if (true) return waits ? 'blinking' : 'none';", 'the decision made deaf to the mute')); await build('bundle-deaf.js'); fs.writeFileSync(f, whole); await build('bundle.js'); }
const [PORT, CDP] = await freePorts(2), origin = `http://127.0.0.1:${PORT}`;
const served = startHub({ root: ROOT, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: home, PATH: `${BIN}:${path.join(wt, 'data/bin')}:${process.env.PATH}`, CLAUDE_CMD: path.join(BIN, 'claude'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' } }), up = await served.ready({ ms: 90000, path: '/api/jobs' });
ok(up === true, 'the hub of this tree answers', up ? undefined : served.log().slice(-800)); if (!up) report();

// ── five conversations, over the hub's own socket ──
const hub = new WebSocket(`ws://127.0.0.1:${PORT}/ws`), frames = []; await new Promise((r) => hub.on('open', r)); hub.on('message', (d) => { try { const m = JSON.parse(String(d)); if (m.type === 'created') frames.push(m); } catch { } });
const NAMES = ['Harbour notes', 'Weekly report', 'Old files', 'Night build', 'Reading list'], SID = {};
for (const [k, name] of NAMES.entries()) { hub.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: 'm' + k, sessionName: name })); for (let i = 0; i < 150 && !SID[name]; i++) { const f = frames.find((m) => m.reqId === 'm' + k); if (f) SID[name] = f.sessionId; else await sleep(100); } }
const say = (name, text) => hub.send(J({ type: 'chat-input', sessionId: SID[name], text }));
for (const n of NAMES) say(n, 'Hello');   // the first turn names each conversation
ok(NAMES.every((n) => SID[n]), 'five conversations stand', SID);

chrome = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', `--user-data-dir=${path.join(ROOT, 'profile')}`, 'about:blank'],
  { suite: 'test-mute-chrome', polls: 120, everyMs: 250, wait: 'browser', env: driverEnv({ ...process.env, DISPLAY: '' }, { roots: [ROOT], home: chromeHome, xdg: chromeRun, tmp: SCRUB_TMP, runnerNames: false }) });
const errors = [];
// each screen is a window of its own: a second TAB is hidden behind the first one, and a page that nobody sees asks for its list of conversations every 30 s alone
const top = new WebSocket((await (await fetch(`http://127.0.0.1:${CDP}/json/version`)).json()).webSocketDebuggerUrl); await new Promise((r) => top.on('open', r)); let tops = 0;
const newWindow = () => new Promise((yes) => { const id = ++tops, on = (d) => { const m = JSON.parse(d); if (m.id === id) { top.off('message', on); yes(m.result.targetId); } }; top.on('message', on); top.send(J({ id, method: 'Target.createTarget', params: { url: 'about:blank', newWindow: true } })); });
async function page(width, height, { phone = false, deaf = false, lang = 'en' } = {}) {
  const ws = new WebSocket(`ws://127.0.0.1:${CDP}/devtools/page/${await newWindow()}`, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => ws.on('open', r));
  let seq = 0; const pend = new Map(), cdp = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(J({ id, method, params })); });
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text); else if (m.method === 'Fetch.requestPaused') cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'text/javascript' }], body: fs.readFileSync(path.join(wt, 'public/bundle-deaf.js')).toString('base64') }); });
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: phone ? 2 : 1, mobile: phone }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: phone, maxTouchPoints: phone ? 5 : 1 });
  if (deaf) await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/bundle.js*' }] });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${J(lang)}); localStorage.setItem('theme', 'dark'); } catch { }` });
  const ev = async (x) => { const r = await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.result?.exceptionDetails) throw new Error('page threw: ' + J(r.result.exceptionDetails).slice(0, 700)); return r.result?.result?.value; };
  const until = async (x, looks = 240) => { for (let i = 0; i < looks; i++) { const v = await ev(x).catch(() => null); if (v) return v; await sleep(50); } return null; };
  const still = stillPresser({ evalJs: ev, cdp });   // a person's press: the target stands still, under its own point, and the press is seen to land on it
  const press = async (sel) => { if (!await until(`!!(${sel})`, 60)) return false; await ev(`(() => { (${sel}).scrollIntoView?.({ block: 'nearest' }); return 1; })()`); return still('JS:' + sel, { timeoutMs: 6000 }); };
  /** the menu of a thing, as a right click there opens it */
  const menu = async (sel) => ev(`(() => { const e = ${sel}; if (!e) return false; e.scrollIntoView?.({ block: 'nearest' }); const r = e.getBoundingClientRect(); e.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); return true; })()`);
  /** the row of the open menu by its words, pressed */
  const row = async (words) => { const sel = `[...document.querySelectorAll('.context-menu .context-menu-item')].find((x) => x.textContent.trim() === ${J(words)})`; if (!await until(`!!${sel}`, 60)) return false; return press(sel); };
  const shot = async (name, clip = null) => { if (!SHOTS) return; const cards = (v) => ev(`(() => { for (const x of document.querySelectorAll('#global-toasts > *, .uta-card')) x.style.visibility = '${v}'; return 1; })()`); await cdp('Page.bringToFront'); if (clip) await cards('hidden'); await sleep(350); const r = await cdp('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 2 } } : {}) }); if (clip) await cards('');   // (a part of the page: without the pop-ups that lie over it)
    fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `mute-${name}.png`), Buffer.from(r.result.data, 'base64')); };
  const load = async () => { await cdp('Page.navigate', { url: origin + '/' }); return until('!!window.app && !!app.sidebar && !document.getElementById("loading-screen") && (app.sidebar._webuiSessions || []).length >= 5 && app.sidebar._tasksLoaded === true', 900); };
  return { cdp, ev, until, menu, row, shot, load, close: () => { try { ws.close(); } catch { } } };
}
const WIN = (n) => `[...app.wm.windows.values()].find((w) => (w._openSpec || {}).serverId === ${J(SID[n])})`;
/** what each surface shows of a conversation's window: its title bar, its tile, its square on the strip, the marks */
const SIGN = (n) => `(() => { const w = ${WIN(n)}; if (!w) return null; const after = getComputedStyle(w.titleBar, '::after'), tile = document.querySelector('.taskbar-item[data-win-id="' + w.id + '"]'), sq = document.querySelector('#desktop-previews .desktop-preview-win[data-win-id="' + w.id + '"]'), mark = w.titleBar.querySelector(':scope > .mute-mark');
  return { waits: w.element.classList.contains('window-waiting'), bar: after.content !== 'none' && after.animationName === 'blink-fade' ? 'blinks' : w.element.dataset.wait === 'steady' ? 'still' : '', tile: !tile ? null : tile.classList.contains('waiting') ? 'blinks' : tile.classList.contains('wait-still') ? 'still' : '', square: !sq ? null : sq.classList.contains('desktop-preview-win-waiting') ? 'blinks' : sq.classList.contains('desktop-preview-win-still') ? 'still' : '', bell: !!(mark && mark.querySelector('svg')), point: !!(mark && mark.querySelector('i')) }; })()`;
/** …and what that rests on, for the detail of a red: the window, who muted it, what of it waits, the rows and squares of this page */
const FACTS = (n) => `(() => { const id = ${J(SID[n])}, w = ${WIN(n)}, rows = (app.sidebar._allSessions || []).filter((s) => s.webuiId === id); return { w: w ? { id: w.id, desk: w._desktopId, muted: w._muted || null, asks: w._asks, badge: w._inboxBadge || null, why: [...(w._waitWhy || [])], waits: w.element.classList.contains('window-waiting'), spec: [w._openSpec.serverId, w._openSpec.sessionKey, w._openSpec.backendSessionId] } : null, rows: rows.map((s) => [s.sessionKey, s.status]), built: [...app.wm.windows.values()].map((x) => [(x._openSpec || {}).serverId || x.type, x._desktopId]), desks: app.desktopManager.desktops.map((d) => [d.id, !!d.muted]), on: app.desktopManager.activeDesktopId, squares: [...document.querySelectorAll('#desktop-previews .desktop-preview-win')].map((e) => [e.dataset.winId, e.className.replace(/desktop-preview-/g, '')]) }; })()`;
const DESK = (i) => `document.querySelectorAll('#desktop-previews .desktop-preview-wrapper:not(.stage-preview-wrapper)')[${i}]`;
/** the pop-ups that name a question: the toast and the card */
const POPS = (words) => `[...document.querySelectorAll('#global-toasts > *, .uta-card')].filter((x) => x.textContent.includes(${J(words)})).length`;
const OPEN = (words) => `fetch('/api/user-todos').then((r) => r.json()).then((d) => JSON.stringify(d.todos.open).includes(${J(words)}))`;
const turn = async (p, n, text = 'Go on') => { const seen = await p.ev(`(${WIN(n)}._turns = (${WIN(n)}._turns || 0))`); say(n, text); return p.until(`(() => { const w = ${WIN(n)}; return w.element.classList.contains('window-waiting') && 'yes'; })()`, 400).then((v) => ({ v, seen })); };
const clear = (p, n) => p.ev(`(() => { const v = app.sessions.get(${WIN(n)}.id); v._clearWaiting(); return 1; })()`);

const A = await page(1280, 800); ok(!!await A.load(), 'the first screen stands');
// Harbour notes and Weekly report on the first desktop, the other three on a second one; the first screen goes back to the first
await A.ev(`(async () => { const go = (n, id) => app.attachSession(id, n, ${J(CWD)}, { mode: 'chat', backend: 'claude' }); go('Harbour notes', ${J(SID['Harbour notes'])}); go('Weekly report', ${J(SID['Weekly report'])}); await new Promise((r) => setTimeout(r, 600)); const id = app.desktopManager.createDesktop(); await app.desktopManager.switchTo(id); go('Old files', ${J(SID['Old files'])}); go('Night build', ${J(SID['Night build'])}); go('Reading list', ${J(SID['Reading list'])}); await new Promise((r) => setTimeout(r, 900)); app.wm.applyLayout?.('grid-2-2'); await new Promise((r) => setTimeout(r, 700)); await app.desktopManager.switchTo(app.desktopManager.desktops[0].id); await new Promise((r) => setTimeout(r, 500)); app.wm.applyLayout?.('grid-1-2'); return 1; })()`);
ok(!!await A.until(`${J(NAMES)}.every((n) => true) && app.wm.windows.size === 5 && document.querySelectorAll('#desktop-previews .desktop-preview-wrapper:not(.stage-preview-wrapper)').length === 2`), 'two desktops: two conversations on the first, three on the second');
await sleep(2600);   // the arrangement is saved before another screen reads it
const B = await page(1280, 800); ok(!!await B.load() && !!await B.until('document.querySelectorAll("#desktop-previews .desktop-preview-wrapper:not(.stage-preview-wrapper)").length === 2'), 'a second screen has the same two');
await B.ev(`(async () => { await app.desktopManager.switchTo(app.desktopManager.desktops[1].id); await new Promise((r) => setTimeout(r, 900)); await app.desktopManager.switchTo(app.desktopManager.desktops[0].id); return app.wm.windows.size; })()`); ok(!!await B.until('app.wm.windows.size === 5', 200), 'the second screen has built all five windows');
for (const p of [A, B]) await p.ev(`(() => { for (const v of app.sessions.values()) v._clearWaiting?.(); app.wm.focusWindow(${WIN('Harbour notes')}.id); return 1; })()`);

console.log('① not muted');
await turn(A, 'Night build'); await B.until(`${SIGN('Night build')}.waits`); const free = [await A.ev(SIGN('Night build')), await B.ev(SIGN('Night build'))];
ok(free.every((s) => s && s.waits && s.square === 'blinks' && !s.bell), '① a turn that ends on the other desktop: its square blinks on both screens', free);
await turn(A, 'Reading list', 'please ask May the list be printed?'); const loud1 = [await A.until(`${POPS('May the list be printed?')} >= 2`, 400), await B.until(`${POPS('May the list be printed?')} >= 2`, 200)]; ok(loud1.every(Boolean), '① a question pops up on both, its toast and its card', loud1); await clear(A, 'Reading list'); await clear(B, 'Reading list');
for (const p of [A, B]) await clear(p, 'Night build');

console.log('② a desktop');
await A.menu(DESK(1)); await A.until(`!!document.querySelector('.context-menu')`); await A.shot('desktop-menu'); ok(await A.row('Mute this desktop'), '② the right-click menu of its square mutes it');
const bells = [await A.until(`!!${DESK(1)}.querySelector('.desktop-preview-label > .mute-mark svg')`, 100), await B.until(`!!${DESK(1)}.querySelector('.desktop-preview-label > .mute-mark svg')`, 200)]; ok(bells.every(Boolean) && !await A.ev(`!!${DESK(0)}.querySelector('.mute-mark')`), '② its square has the struck bell here and on the other screen, the first desktop has none', bells);
await turn(A, 'Night build'); await B.until(`${SIGN('Night build')}.waits`); await sleep(300); const quiet = [await A.ev(SIGN('Night build')), await B.ev(SIGN('Night build'))];
ok(quiet.every((s) => s && s.waits && s.square === '' && !s.bell && !s.point), '② a turn that ends there shows nothing, on either screen', quiet);
const before = await B.ev(FACTS('Old files')); const C = await page(1280, 800); ok(!!await C.load() && await C.ev(`!${WIN('Old files')}`), '② a third screen, loaded now, has not opened that desktop yet'); const seen = await Promise.all([A, B, C].map((p) => p.ev('document.visibilityState'))); ok(seen.every((x) => x === 'visible'), 'the three screens are all in sight', seen); await A.shot('desktop-square-quiet', { x: 640, y: 720, width: 640, height: 80 });
await turn(A, 'Old files', 'please ask'); const asked = [await A.until(`${SIGN('Old files')}.square === 'still' && ${SIGN('Old files')}`, 400), await B.until(`${SIGN('Old files')}.square === 'still' && ${SIGN('Old files')}`, 400)]; await sleep(500);
ok(asked.every((s) => s && s.bar === 'still' && s.point && !s.bell), '② a question there stands still, on both screens', { asked, second: await B.ev(FACTS('Old files')), before }); const Q = 'Shall the old files go?', pops = [await A.ev(POPS(Q)), await B.ev(POPS(Q)), await C.ev(POPS(Q))], tray = await C.ev(OPEN(Q));
ok(pops.join() === '0,0,0' && tray === true, '② …with no pop-up, on the screen that has not opened that desktop neither, and it stands in For you', { pops, tray }); C.close(); await A.shot('desktop-square-asks', { x: 640, y: 720, width: 640, height: 80 });
const red = await page(1280, 800, { deaf: true }); await red.load(); await red.ev(`(async () => { await app.desktopManager.switchTo(app.desktopManager.desktops[1].id); await new Promise((r) => setTimeout(r, 900)); await app.desktopManager.switchTo(app.desktopManager.desktops[0].id); app.wm.focusWindow(${WIN('Harbour notes')}.id); return 1; })()`); await red.until('app.wm.windows.size === 5', 200);
await turn(red, 'Night build'); await sleep(300); const deafSign = await red.ev(SIGN('Night build')), stillQuiet = await A.ev(SIGN('Night build')); ok(!!deafSign && deafSign.square === 'blinks' && stillQuiet.square === '', 'RED CONTROL (the decision deaf to the mute): the same turn blinks there, and not on this tree\'s screen', { deafSign, stillQuiet }); red.close();
await A.ev(`app.desktopManager.switchTo(app.desktopManager.desktops[1].id).then(() => 1)`); await sleep(700); const opened = await A.ev(SIGN('Old files')), over = await A.ev(SIGN('Night build')); ok(!!over && over.waits && over.bar === '' && over.tile === '', '② opened, the one whose turn is over blinks neither on its title bar nor on its tile', over); ok(!!opened && opened.tile === 'still' && opened.bar === 'still' && opened.point, '② opened, its window and its tile say at once what waits', opened); await A.shot('desktop-opened');
await A.ev(`app.desktopManager.switchTo(app.desktopManager.desktops[0].id).then(() => { app.wm.focusWindow(${WIN('Harbour notes')}.id); return 1; })`);
const P = await page(390, 844, { phone: true }); await P.load(); await P.ev(`(async () => { const d = app.desktopManager; await d.switchTo(d.desktops[1].id); await new Promise((r) => setTimeout(r, 900)); await d.switchTo(d.desktops[0].id); return 1; })()`); await sleep(500);
const nav = await P.ev(`(() => { document.getElementById('mobile-nav-desktops')?.click(); return new Promise((r) => setTimeout(r, 400)).then(() => { const rows = [...document.querySelectorAll('.mdesk-menu > .context-menu-item[data-desktop-id]')]; return rows.map((x) => ({ blinks: x.classList.contains('mdesk-waiting'), still: x.classList.contains('mdesk-still'), bell: !!x.querySelector('.mute-mark svg'), dot: !!x.querySelector('.mnav-wait-dot:not(.still)') })); }); })()`); await P.shot('phone-desktops');
ok(nav.length === 2 && nav.every((x) => !x.blinks && !x.dot) && nav[1].bell && !nav[0].bell, '② the phone\'s list of desktops: the bell on the same one, nothing blinks', nav); P.close();

console.log('③ a conversation');
await A.ev(`(() => { app.sidebar.toggle(true); return 1; })()`); const CARD = (n) => `[...document.querySelectorAll('.session-item-card')].find((c) => c.querySelector('.session-card-name')?.textContent === ${J(n)} && c.getBoundingClientRect().height > 0)`;
ok(!!await A.until(`!!${CARD('Weekly report')}`, 200) && await A.menu(CARD('Weekly report')) && !!await A.until(`!!document.querySelector('.context-menu')`), '③ its card has a menu'); await A.shot('card-menu'); ok(await A.row('Mute this conversation'), '③ the menu of its card mutes it');
const own = [await A.until(`${SIGN('Weekly report')}.bell && !!${CARD('Weekly report')}?.querySelector('.mute-mark')`, 100), await B.until(`${SIGN('Weekly report')}.bell`, 200)]; ok(own.every(Boolean), '③ the bell stands before its title and on its card, here and on the other screen', own); await A.shot('card-muted');
await turn(A, 'Weekly report'); await sleep(300); const s3 = [await A.ev(SIGN('Weekly report')), await B.ev(SIGN('Weekly report'))]; ok(s3.every((s) => s && s.waits && s.bar === '' && s.tile === '' && s.square === ''), '③ its turn ends without a blink, on both', s3); await A.shot('window-muted');

console.log('④ a Task Group');
const KEY = (n) => `app.sidebar._getSessionStateKey((app.sidebar._webuiSessions || []).find((s) => s.id === ${J(SID[n])}) || app.sidebar._allSessions.find((s) => s.webuiId === ${J(SID[n])}))`;
await A.ev(`(async () => { const r = await fetch('/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Nightly', sessions: [${KEY('Harbour notes')}] }) }); const d = await r.json(); window.__gid = d.task.id; const sb = app.sidebar; sb._tabTouched = true; sb._activeTab = 'tasks'; sb._boardViewTouched = true; sb._boardView = 'groups'; sb._updateTabs(); sb._render(); return 1; })()`);
const HEAD = `[...document.querySelectorAll('.task-board-item > .folder-header')].find((h) => h.textContent.includes('Nightly') && h.getBoundingClientRect().height > 0)`;
ok(!!await A.until(`!!${HEAD}`, 200) && await A.menu(HEAD) && !!await A.until(`!!document.querySelector('.context-menu')`), '④ its head has a menu'); await A.shot('group-menu'); ok(await A.row('Mute this Task Group'), '④ the menu of its head mutes it');
ok(!!await A.until(`!!${HEAD}?.querySelector('.mute-mark') && ${SIGN('Harbour notes')}.bell`, 200) && !!await B.until(`${SIGN('Harbour notes')}.bell`, 200), '④ the bell on its head, and before the title of its conversation on both screens'); await A.shot('group-muted');
await A.ev(`(() => { app.wm.focusWindow(${WIN('Weekly report')}.id); return 1; })()`); await turn(A, 'Harbour notes'); await sleep(300); const s4 = await A.ev(SIGN('Harbour notes')); ok(!!s4 && s4.waits && s4.bar === '' && s4.tile === '' && s4.square === '', '④ its conversation\'s turn ends without a blink', s4);

console.log('⑤ taken back');
await A.menu(HEAD); await A.until(`!!document.querySelector('.context-menu')`); const unG = await A.row('Unmute this Task Group'); await A.menu(DESK(1)); await A.until(`!!document.querySelector('.context-menu')`); const unD = await A.row('Unmute this desktop');
const back = [await A.until(`${SIGN('Harbour notes')}.bar === 'blinks' && ${SIGN('Night build')}.square === 'blinks'`, 200), await B.until(`!${SIGN('Harbour notes')}.bell && !${DESK(1)}.querySelector('.mute-mark')`, 200)];
ok(unG && unD && back.every(Boolean), '⑤ by the same menus: what had ended meanwhile blinks now, and the bells go on both screens', { unG, unD, back });
await B.load(); const anew = await B.until(`${SIGN('Weekly report')}?.bell`, 400); ok(!!anew, '⑤ a page loaded anew knows that the conversation is muted', anew);
ok(errors.length === 0, 'no page threw', errors.slice(0, 3));
report();
