#!/usr/bin/env node
// test-codex-waits-chrome — row B-b79a (主开发 r16817): A CODEX MESSAGE THAT WAITS RUNS AS IT WAS TYPED, in real pages. A throwaway hub in a git worktree (own
// data/, a scratch HOME) + headless chrome over raw CDP (test-codex-rewind-chrome's skeleton); `codex` is a stand-in: its app-server is
// scripts/fixtures/codex-stand-in-app-server.cjs behind the REAL codex-chat-wrapper, through the REAL create path. No real codex, no vendor.
// Two people's pages on one conversation: a desk in English, a phone in Chinese, each with its own browser storage.
//   ① a turn runs: the mode's menu says from when on a pick holds; a message sent under the wider mode stands in the strip of BOTH pages, says that it runs as
//      sent, can be edited and removed, and has no «steer», no «run now» and no handle; Codex's own queue is asked for nothing
//   ② one more from the phone, under a narrower mode; the first one's words changed on the desk: both pages show it. The turn ends: each begins by itself, in
//      the order sent, under the mode it was sent in, with the words it has by then, and both strips are empty
//   ③ the hub starts again while one waits: both pages list it still, and it runs as it was sent
//   ④ the wrapper is killed outright while one waits: the page says so, and its words stand in the box of the conversation's next session
//   ⑤ the conversation is ended by its person while one waits: the same
//   ⑥ the two harnesses whose messages wait with their own wrapper, OpenCode (over the Agent Client Protocol) and Antigravity, each over the stand-in of its quick suite
//      (scripts/lib/acp-waits-world.mjs, agy-waits-world.mjs): the mode's menu says what holds there, a message that waits under another mode than stands says on both
//      pages that it runs as sent, and in which mode, and each runs in the mode it was sent in
//   ⑦ what Antigravity's wrapper says of a typed command, of a Stop and of an account that is not signed in (主开发 r17960): on each page in its language, the last with a button that opens Manage agents; and the card of a tool that it skipped, answered on one page and settled on both
//   ⑧ a message that waits in the hub, behind a mode that was picked over a connection that nobody reads: a Stop puts it back into the box of both pages, one from the phone while a turn runs, one from the page that sent it where none does; what is sent behind that one runs alone, in the picked mode (row B-b4bf)
//   ⑨ the line over the input box (主开发 r18136): what goes on, on each page in its language, as the hub says it, as it is told anew over a connection that came back, and by a hub that sends no code; its Stop stays inside a phone's page however long the line is
// PNGs only into $VS_UI_SHOTS_DIR (the kit's `--shots`), one a scene, language and width.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratchDir, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, realClicker } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
import { idOf, endId } from './lib/ends-by-identity.mjs';
import { checker } from './lib/check.mjs';
import { standInsOnly, pathWithout } from './lib/standin-reach.mjs';
import { acpWorld } from './lib/acp-waits-world.mjs';
import { agyWorld } from './lib/agy-waits-world.mjs';
import { modeFromWords, wrapperWords, skippedToolWords, skippedToolAnswered, activityWords } from '../src/lib/notice-words.js';
import { ACTIVITY, activityCode } from '../src/turn-state.js';
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker({ whole: true }), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 15000, step = 100) => { const t = Date.now() + ms; for (;;) { let v = null; try { v = await fn(); } catch { } if (v) return v; if (Date.now() > t) return null; await sleep(step); } };
const ZH = (await import('../src/lib/i18n-zh.js')).default, SHOTS = process.env.VS_UI_SHOTS_DIR || null, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const TMP = scratchDir('stmp-codex-waits-chrome'); fs.chmodSync(TMP, 0o700);
const VNC_ENV = await vncEnv(), [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('codex-waits-wt'), wt = path.join(root, 't'), home = path.join(root, 'home'), bin = path.join(root, 'stub'), chromeHome = path.join(root, 'chrome-home');
const PLACES = ['shop', 'stays', 'killed', 'closed', 'open', 'anti', 'out', 'taken', 'line'].map((n) => path.join(home, 'work', n)), [SHOP, STAYS, KILLED, CLOSED, OPEN, ANTI, OUT, TAKEN, LAMPS] = PLACES, THREAD = '019b0000-0000-7000-8000-00000000d0b';
for (const d of [bin, chromeHome, ...PLACES, ...PLACES.map((p) => p + '-cap'), path.join(home, '.claude', 'projects'), path.join(home, '.claude', 'sessions'), path.join(home, '.config'), path.join(home, '.vibespace')]) fs.mkdirSync(d, { recursive: true });

// ── the stand-in codex: the version it is asked for, or the stand-in app-server; what it is asked goes into <its folder>-cap, and <its folder>-end ends its turn ──
fs.writeFileSync(path.join(bin, 'codex'), `#!${process.execPath}
if (process.argv[2] !== 'app-server') { process.stdout.write('codex-cli 0.177.3\\n'); process.exit(0); }
const at = process.cwd();
Object.assign(process.env, { STAND_IN_TIMED_TURNS: '1', STAND_IN_TURN_MS: '80', STAND_IN_CAPTURE_DIR: at + '-cap', STAND_IN_END_FILE: at + '-end', STAND_IN_THREAD: ${JSON.stringify(THREAD)} + ${JSON.stringify(PLACES)}.indexOf(at), ...(at === ${JSON.stringify(LAMPS)} ? { STAND_IN_BEGIN_LATE_MS: '6000' } : {}) });   // (there a compaction is taken at once and begins 6 s later)
require(${JSON.stringify(path.join(repo, 'scripts/fixtures/codex-stand-in-app-server.cjs'))});
`, { mode: 0o755 });
// …the stand-ins of the two others: each notes in <its folder>-cap what a message ran under, and the file `end` there ends its turn (Antigravity's says the file `says` on its stderr). Asked for anything but a conversation they answer nothing
const AGENTS = { opencode: `if (process.argv[2] !== 'acp') process.exit(1); process.argv[2] = process.cwd() + '-cap'; require(${JSON.stringify(acpWorld('waits-chrome-acp').program)});`,
  antigravity: `if (!process.argv.includes('--input-format')) process.exit(1); const fs = require('fs'), D = process.env.STAND_IN_DIR = process.cwd() + '-cap'; setInterval(() => { try { const l = fs.readFileSync(D + '/says', 'utf8'); fs.unlinkSync(D + '/says'); process.stderr.write(l); } catch { } }, 50); require(${JSON.stringify(agyWorld('waits-chrome-agy', '').program)});` };
for (const [name, text] of Object.entries(AGENTS)) fs.writeFileSync(path.join(bin, name), `#!${process.execPath}\n${text}\n`, { mode: 0o755 });
/** every request that conversation's app-server got */
const asked = (cwd, method) => fs.readdirSync(cwd + '-cap').flatMap((f) => fs.readFileSync(path.join(cwd + '-cap', f), 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } })).filter((m) => m.method === method).map((m) => m.params);
const starts = (cwd) => asked(cwd, 'turn/start').map((p) => `${p.input[0].text}: ${p.sandboxPolicy && p.sandboxPolicy.type}`), turnEnds = (cwd) => fs.writeFileSync(cwd + '-end', '');

// ── the hub and the browser ──
// no real program of a stand-in's name is in reach of it (r19540): asked before anything is started
const HUB_ENV = { ...strippedEnv(), ...VNC_ENV, PATH: [bin, pathWithout(['codex', 'opencode'])].join(':'), HOME: home, CODEX_CMD: path.join(bin, 'codex'), OPENCODE_CMD: path.join(bin, 'opencode'), ANTIGRAVITY_CMD: path.join(bin, 'antigravity'), VIBESPACE_OPENCODE_SERVE: '0', VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' };
standInsOnly({ names: ['codex', 'opencode'], searchPath: HUB_ENV.PATH, roots: [root] });
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules')); fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
fs.writeFileSync(path.join(wt, 'data', 'settings.json'), JSON.stringify({ 'agents.stopBookkeepingNudge': false }));   // VibeSpace's own reminder at an answer's end is a turn more: off here
const hub = startHub({ root, tree: wt, port: PORT, env: HUB_ENV });
const { child: chrome } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic',
  '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', `--user-data-dir=${path.join(root, 'chrome')}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: TMP }), HOME: chromeHome } });
let ended = false; const end = () => { if (ended) return; ended = true; try { chrome.kill('SIGKILL'); } catch { } };
process.on('exit', end);
const pend = new Map(), pageErrors = [], shots = []; let seq = 0;
armWatchdog({ capMs: 300e3, exit: () => { end(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) });
await hub.ready();
const WebSocket = require('ws');
/** one CDP socket → its `cdp` */
const speak = async (url) => {
  const sock = new WebSocket(url, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => sock.on('open', r));
  sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); });
  return (method, params = {}) => new Promise((res, rej) => { const id = ++seq, tm = setTimeout(() => { pend.delete(id); rej(new Error('cdp timeout: ' + method)); }, 20000); pend.set(id, (m) => { clearTimeout(tm); m.error ? rej(new Error(m.error.message)) : res(m.result); }); sock.send(JSON.stringify({ id, method, params })); });
};
const version = await until(async () => (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json()).webSocketDebuggerUrl, 30000, 250);
if (!version) { console.error('✗ chrome never answered on its port'); process.exit(1); }
const browser = await speak(version);

// ── a page: a browser context of its own, so its language is its own ──
const VIEW = `([...(window.app.sessions?.values?.() || [])].find((v) => v && v._messageList && v.sessionId === window.__sid))`, BOX = `${VIEW}._container.querySelector('textarea.chat-input')`;
const tab = async (lang, width, height, mobile) => {
  const { browserContextId } = await browser('Target.createBrowserContext'), { targetId } = await browser('Target.createTarget', { url: 'about:blank', browserContextId });
  const cdp = await speak(`ws://127.0.0.1:${CDP_PORT}/devtools/page/${targetId}`);
  const ev = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
  const press = realClicker({ evalJs: ev, cdp }), t = (k, p = {}) => (lang === 'zh' ? ZH[k] || k : k).replace(/\{(\w+)\}/g, (m, x) => (x in p ? String(p[x]) : m));
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` }); await sleep(300);
  await ev(`(localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}), window.__before = true)`); await cdp('Page.reload');
  const up = await until(() => ev(`!window.__before && !!(window.app && app.ws && app.ws.connected && app.sidebar) && !document.getElementById('loading-screen')`), 40000, 250);
  const key = async (k, code) => { for (const type of ['rawKeyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: k, code: k, windowsVirtualKeyCode: code }); };
  const p = {
    t, ev, press, up, front: () => cdp('Page.bringToFront'),
    /** (a call in the page is nobody's press: a window that came here with the other page's layout stays behind the one that is shown, so it is brought up as a press on its row does. A phone hands the window it showed back once more, half a second after
     *  another page's came in (src/lib/layout.js keepShown): it is looked at behind that, and brought up again) */
    open: async (sid, name, cwd, backend = 'codex') => { await ev(`(window.__sid = ${JSON.stringify(sid)}, app.attachSession(${JSON.stringify(sid)}, ${JSON.stringify(name)}, ${JSON.stringify(cwd)}, { mode: 'chat', backend: ${JSON.stringify(backend)} }), true)`); if (!(await until(() => ev(`!!${VIEW} && !!${BOX}`), 20000))) return false;
      return !!(await until(async () => { await ev(`(app.wm.revealWindow([...app.sessions].find(([, v]) => v.sessionId === window.__sid)[0]), true)`); if (mobile) await sleep(700); return ev(`${BOX}.getClientRects().length > 0`); }, 10000)); },
    send: async (text) => { await p.front(); await ev(`(${BOX}.focus(), true)`); await cdp('Input.insertText', { text }); if (mobile) await press(`(${VIEW}._container.querySelector('.chat-send-btn'))`); else await key('Enter', 13); },   // a phone's Enter is a new line
    runs: () => until(() => ev(`!!${VIEW}._chatInput?.isStreaming`), 15000),
    /** the strip as it is drawn: a row's words, what it says of itself, and what it offers */
    strip: () => ev(`[...${VIEW}._container.querySelectorAll('.chat-queue-item')].filter((e) => e.getClientRects().length > 0).map((e) => ({ words: e.querySelector('.chat-queue-preview').textContent, says: [...e.querySelectorAll('.chat-queue-from')].map((x) => x.textContent).join('|'), offers: [...e.querySelectorAll('[data-queue-op]')].map((b) => b.dataset.queueOp).sort().join('|'), handle: !!e.querySelector('.chat-queue-grip') }))`),
    /** …once it is this */
    shows: (rows) => until(async () => { const s = await p.strip(); return same(s.map((r) => r.words), rows) ? s : null; }, 10000),
    row: (words, op) => press(`([...${VIEW}._container.querySelectorAll('.chat-queue-item')].find((e) => e.textContent.includes(${JSON.stringify(words)}))?.querySelector('[data-queue-op="${op}"]'))`),
    /** the mode's menu: opened, what stands under its rows; then a mode picked in it, or none */
    menu: async () => { await p.front(); const at = await press(`(${VIEW}._container.querySelector('.chat-status-perm'))`); const note = await until(() => ev(`(() => { const items = [...document.querySelectorAll('.chat-status-perm-item')], n = items.length ? items[0].parentElement.querySelector('.chat-status-dropdown-note:not(.chat-status-perm-only)') : null; if (!n) return null; const r = n.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { text: n.textContent, seen: !!hit && n.contains(hit), inside: r.right <= innerWidth && r.left >= 0 }; })()`), 6000); return { at, miss: press.lastMiss, note }; },
    pick: async (mode) => { const at = await press(`([...document.querySelectorAll('.chat-status-perm-item')].find((e) => e.querySelector('.chat-status-perm-value')?.textContent === ${JSON.stringify(mode)}))`); return at === true; },
    /** …closed again by a second press on the chip, nothing picked */
    shut: async () => { await press(`(${VIEW}._container.querySelector('.chat-status-perm'))`); return !!(await until(() => ev(`!document.querySelector('.chat-status-perm-item')`), 6000)); },
    toasts: () => ev(`[...document.querySelectorAll('.global-toast')].map((e) => e.textContent).join(' | ')`),
    shot: async (name) => { if (!SHOTS) return; await p.front(); await sleep(450); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `${name}-${lang}-${width}.png`), Buffer.from(r.data, 'base64')); shots.push(`${name}-${lang}-${width}.png`); },
  };
  return p;
};
const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`), frames = []; ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } }); ws.on('error', () => { }); await new Promise((r) => ws.on('open', r));
const create = async (cwd) => { const reqId = 'cr-' + path.basename(cwd); ws.send(JSON.stringify({ type: 'create', backend: 'codex', mode: 'chat', cwd, reqId })); const f = await until(() => frames.find((m) => m?.type === 'created' && (m.reqId === reqId || m.cwd === cwd)), 20000); return f && f.sessionId; };
const NOTE = 'From your next message on. The turn that runs keeps its mode, and a message that already waits runs in the one it was sent in, or a narrower one.', OWN = 'edit|remove';
const FIRST = 'HOLD-1 Paint the shop front', SIGN = 'Then hang the sign', BLUE = 'Then hang the blue sign', LIST = 'And read me the list', LADDER = 'And deny me the ladder';

try {
  const [desk, phone] = [await tab('en', 1280, 800, false), await tab('zh', 390, 844, true)], both = [desk, phone];
  const sid = await create(SHOP), opened = !!sid && !!(await desk.open(sid, 'Shop front', SHOP)) && !!(await phone.open(sid, 'Shop front', SHOP));
  ok(!!desk.up && !!phone.up && opened, 'a Codex conversation begins through the real create path and stands open in both pages', { sid, frames: frames.slice(-2) });

  console.log('① a message sent under another mode while a turn runs');
  await desk.send(FIRST); const runs = !!(await desk.runs()) && !!(await phone.runs());
  const menu = await desk.menu(); await desk.shot('mode-menu'); const picked = await desk.pick('yolo');
  ok(runs && !!menu.note && menu.note.text === desk.t(NOTE) && menu.note.seen && menu.note.inside && picked, 'the mode\'s menu says, under its rows, from when on a pick holds', menu);
  await desk.send(SIGN); const one = []; for (const p of both) one.push(await p.shows([SIGN]));
  ok(both.every((p, i) => same(one[i], [{ words: SIGN, says: p.t('runs as sent, in {mode}', { mode: 'yolo' }), offers: OWN, handle: false }])), 'it stands in the strip of both pages at once and says that it runs as sent, and in which mode; it can be edited and removed, not steered, not run now, not moved', { one, now: await Promise.all(both.map((p) => p.strip())) });
  ok(asked(SHOP, 'thread/queue/add').length === 0 && starts(SHOP).length === 1, 'Codex\'s own queue is asked for nothing, and no turn begins', { adds: asked(SHOP, 'thread/queue/add').length, starts: starts(SHOP) });
  await desk.shot('strip'); await phone.shot('strip');

  console.log('② one more from the phone, the first one\'s words changed, and the turn ends');
  const menuZh = await phone.menu(); await phone.shot('mode-menu'); const narrow = await phone.pick('read-only');
  ok(!!menuZh.note && menuZh.note.text === phone.t(NOTE) && menuZh.note.text !== NOTE && menuZh.note.seen && menuZh.note.inside && narrow, 'the menu says it on the phone, in Chinese, inside the screen', menuZh);
  await phone.send(LIST); const two = []; for (const p of both) two.push(await p.shows([SIGN, LIST]));
  ok(two.every((s) => !!s && s.every((r) => r.offers === OWN && !r.handle)), 'the second one stands behind it on both pages', two);
  await desk.front(); const pencil = await desk.row(SIGN, 'edit'), inBox = await until(() => desk.ev(`${BOX}.value === ${JSON.stringify(SIGN)}`), 6000);
  await desk.ev(`(${BOX}.select(), true)`); await desk.send(BLUE); const three = []; for (const p of both) three.push(await p.shows([BLUE, LIST]));
  ok(pencil === true && !!inBox && three.every(Boolean), 'the first one\'s words are changed on the desk, in its place, and the phone shows it', { pencil, miss: desk.press.lastMiss, inBox, three, now: await desk.strip() });
  await desk.shot('two-wait');
  turnEnds(SHOP); const want = [`${FIRST}: workspaceWrite`, `${BLUE}: dangerFullAccess`, `${LIST}: readOnly`];
  const ran = await until(() => (starts(SHOP).length >= 3 ? starts(SHOP) : null), 20000);
  ok(same(ran, want) && asked(SHOP, 'thread/queue/add').length === 0, 'the turn ends: each begins by itself, in the order sent, under the mode that stood as it was sent, with the words it has by then', { ran: ran || starts(SHOP) });
  const empty = []; for (const p of both) empty.push(await p.shows([])); const answers = await until(() => desk.ev(`!${VIEW}._chatInput?.isStreaming && [${JSON.stringify(BLUE)}, ${JSON.stringify(LIST)}].every((w) => ${VIEW}._messageList.textContent.includes('working on: ' + w))`), 15000);
  ok(empty.every(Boolean) && !!answers, 'then nothing waits on either page, and both answers stand', { empty, answers });
  await desk.shot('after');

  console.log('③ the hub starts again while one waits');
  const kept = await create(STAYS); await desk.open(kept, 'Long walk', STAYS); await phone.open(kept, 'Long walk', STAYS);
  await desk.send(FIRST); await desk.runs(); await desk.menu(); await desk.pick('yolo'); await desk.send(SIGN); const before = !!(await desk.shows([SIGN])) && !!(await phone.shows([SIGN]));
  hub.stop({ hubOnly: true }); const down = !!(await until(() => desk.ev('!app.ws.connected'), 15000));
  const again = startHub({ root, tree: wt, port: PORT, env: HUB_ENV, log: 'hub-again' }), upAgain = !!(await again.ready());
  const back = []; for (const p of both) { await until(() => p.ev('app.ws.connected'), 60000, 250); back.push(await until(async () => { const s = await p.strip(); return s.length === 1 && s[0].words === SIGN ? s : null; }, 20000)); }
  ok(before && down && upAgain && back.every((s) => !!s && s[0].offers === OWN), 'both pages list it still', { before, down, upAgain, back });
  turnEnds(STAYS); const ran3 = await until(() => (starts(STAYS).length >= 2 ? starts(STAYS) : null), 20000);
  ok(same(ran3, [`${FIRST}: workspaceWrite`, `${SIGN}: dangerFullAccess`]), 'and it runs as it was sent', ran3 || starts(STAYS));

  console.log('④ the wrapper is killed outright while one waits');
  const ws2 = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); ws2.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } }); await new Promise((r) => ws2.on('open', r));
  const begin = async (cwd, more = {}) => { const reqId = 'cr2-' + path.basename(cwd) + (more.resume ? '-again' : ''); ws2.send(JSON.stringify({ type: 'create', backend: 'codex', mode: 'chat', cwd, reqId, ...more })); const f = await until(() => frames.find((m) => m?.type === 'created' && m.reqId === reqId), 20000); return f && f.sessionId; };
  /** a turn runs and one more waits, sent under a wider mode → its session, once the wrapper's own file says what it would give back */
  const waits = async (cwd, name) => {
    const id = await begin(cwd); await desk.open(id, name, cwd); await desk.send(FIRST); await desk.runs(); await desk.menu(); await desk.pick('yolo'); await desk.send(SIGN); const stood = !!(await desk.shows([SIGN]));
    const file = path.join(wt, 'data', 'session-buffers', id + '.json'), held = await until(() => { const m = JSON.parse(fs.readFileSync(file, 'utf8')); return m.left && m.left.items.some((r) => r.text === SIGN) ? m : null; }, 10000);
    return { id, stood, pid: held && held.pid };
  };
  const ENDED = desk.t('The conversation ended — {n} queued message(s) were kept: they stand in the input box when you resume it', { n: 1 }), told = () => until(async () => (await desk.toasts()).includes(ENDED), 15000);
  /** the conversation is resumed: what stands in the box of its new session, and that the old one's turn is no message of it */
  const again2 = async (cwd, name) => { const id = await begin(cwd, { resume: true, resumeId: THREAD + PLACES.indexOf(cwd), ignoreNoConvo: true }); return !!id && !!(await desk.open(id, name, cwd)) && !!(await until(() => desk.ev(`${BOX}.value.trim() === ${JSON.stringify(SIGN)}`), 8000)); };
  const K = await waits(KILLED, 'Short walk'), killed = K.pid && endId(idOf(K.pid)), saidK = await told(); await desk.shot('killed'); const boxK = await again2(KILLED, 'Short walk'); await desk.shot('killed-again');
  ok(K.stood && !!killed && killed.ok && !!saidK, 'the page says that its words are kept and stand in the box when the conversation is resumed', { K, killed, toasts: await desk.toasts() });
  ok(boxK, 'and they stand in the box of its next session', { box: await desk.ev(`${BOX}?.value`), frames: frames.slice(-3).map((f) => JSON.stringify(f).slice(0, 200)) });
  ok(starts(KILLED).length === 1 && asked(KILLED, 'thread/queue/add').length === 0, 'and it never ran', starts(KILLED));

  console.log('⑤ its person ends the conversation while one waits');
  await until(async () => !(await desk.toasts()).includes(ENDED), 15000);
  const C = await waits(CLOSED, 'Last walk'); ws2.send(JSON.stringify({ type: 'kill', sessionId: C.id })); const saidC = await told(), boxC = await again2(CLOSED, 'Last walk'); await desk.shot('closed-again');
  ok(C.stood && !!saidC && boxC, 'the page says the same, and they stand in the box of its next session', { C, saidC, box: await desk.ev(`${BOX}?.value`), toasts: await desk.toasts() });
  ok(starts(CLOSED).length === 1 && asked(CLOSED, 'thread/queue/add').length === 0, 'and it never ran', starts(CLOSED));
  console.log('⑥ OpenCode and Antigravity: a message that waits with the wrapper itself');
  /** what a wrapper says as a code with its facts: the line in the conversation, on each page in its language */
  const LINE = (line) => `[...${VIEW}._container.querySelectorAll('.chat-harness-notice')].find((e) => e.getClientRects().length > 0 && e.textContent.trim().startsWith(${JSON.stringify(line)}))`;
  const sentence = async (facts) => { const said = []; for (const p of both) { const line = wrapperWords(facts, p.t, null, 'antigravity'); said.push({ line, there: !!(await until(() => p.ev(`!!${LINE(line)}`), 10000)) }); } return { said, fine: said.every((x) => x.there) && said[0].line !== said[1].line }; };
  /** the line over the box as it is drawn on both pages: this sentence, each in its language, and the Stop beside it whole and to be pressed */
  const lineNow = (p) => p.ev(`((e) => { const b = e?.querySelector('.chat-interrupt-btn'), r = b?.getBoundingClientRect(); return e && { words: e.querySelector('.chat-stream-label')?.textContent, stop: !!r && r.width > 0 && r.right <= innerWidth && b.contains(document.elementFromPoint(r.right - 2, r.y + r.height / 2)) }; })(${VIEW}._container.querySelector('.chat-stream-status:not(.hidden)'))`);
  const drawn = async (code, text, name = '') => { const r = []; for (const p of both) { const want = activityWords(code, text, p.t); await p.front(); r.push({ want, is: await until(async () => { const l = await lineNow(p); return l && l.words === want && l.stop ? l : null; }, 10000), now: await lineNow(p) }); if (name) await p.shot(`line-${name}`); } return { r, fine: r.every((x) => !!x.want && !!x.is) && r[0].want === text.replace(' through vibespace-msg dispatch', '') && r[1].want !== r[0].want }; };
  const CAPS = require(path.join(repo, 'src/backend-caps.js')).BACKEND_CAPS, { WAITS } = require(path.join(repo, 'src/waits-as-typed.js'));
  fs.mkdirSync(path.join(home, '.gemini', 'antigravity-cli'), { recursive: true }); fs.writeFileSync(path.join(home, '.vibespace-agy-account'), '');   // the hub's home is an account's here: the mark is what the wrapper of Antigravity looks for
  for (const [backend, rule, cwd, name, wide, first, next] of [['opencode', WAITS.acp, OPEN, 'Open road', 'build', 'plan m-a low', 'build m-a low'], ['antigravity', WAITS.agy, ANTI, 'Far moon', 'bypassPermissions', 'plan - -', 'all - -']]) {
    // (a word of the hub's own may stand in front of the first message: each line is read by its end)
    const want = [`${FIRST}: ${first}`, `${SIGN}: ${first}`, `${LIST}: ${next}`], id = await begin(cwd, { backend, permissionMode: 'plan' }), there = !!id && !!(await desk.open(id, name, cwd, backend)) && !!(await phone.open(id, name, cwd, backend)), says = rule.modeFrom, row = CAPS[backend].inputModes.queueVerbs;
    const ranAt = () => { try { return fs.readFileSync(path.join(cwd + '-cap', 'ran'), 'utf8').split('\n').filter(Boolean); } catch { return []; } };
    await desk.send(FIRST); const on = !!(await desk.runs()) && !!(await phone.runs()) && !!(await until(() => ranAt().length === 1, 15000)), thinks = await drawn('thinking', 'thinking...', `thinking-${backend}`); ok(thinks.fine, `${backend}: the line over the box says what goes on, on each page in its language: ${thinks.r.map((x) => x.want).join(' · ')}`, thinks.r);
    await desk.send(SIGN); const before = await desk.shows([SIGN]); await phone.shows([SIGN]);
    const zh = await phone.menu(); await phone.shot(`mode-menu-${backend}`); const shut = await phone.shut();
    const en = await desk.menu(); await desk.shot(`mode-menu-${backend}`); const picked = await desk.pick(wide);
    ok(there && on && [[en, desk], [zh, phone]].every(([m, p]) => !!m.note && m.note.text === modeFromWords(says, p.t) && m.note.seen && m.note.inside) && en.note?.text !== zh.note?.text && picked, `${backend}: the mode\'s menu says from when on a pick holds, on the desk and on the phone`, { there, on, en, zh, picked, frames: there ? undefined : frames.slice(-3).map((f) => JSON.stringify(f).slice(0, 300)) });
    ok(!!zh.note && shut, `${backend}: a second press on the chip, on its words, closes the menu`, { zh, shut });
    const marked = []; for (const p of both) marked.push(await until(async () => { const s = await p.strip(); return s.length === 1 && s[0].says === p.t('runs as sent, in {mode}', { mode: 'plan' }) ? s[0] : null; }, 10000));
    ok(!!before && before[0].says === '' && marked.every((r) => !!r && r.words === SIGN && r.offers === [...row].filter((v) => v !== 'reorder').sort().join('|')), `${backend}: it waits in the strip of both pages, and once a wider mode is picked it says there that it runs as sent, and in which mode`, { before, marked, now: await Promise.all(both.map((p) => p.strip())) });
    if (backend === 'antigravity') { const { said, fine } = await sentence({ code: 'agy-pick', what: 'mode', value: wide, running: true, waits: true }); ok(fine, 'what the pick does is said on each page in that page\'s language', said); }
    await desk.shot(`strip-${backend}`); await phone.shot(`strip-${backend}`); await desk.send(LIST); await desk.shows([SIGN, LIST]);
    for (const n of [2, 3]) { fs.writeFileSync(path.join(cwd + '-cap', 'end'), 'x'); await until(() => ranAt().length >= n, 20000); }
    ok(ranAt().length === 3 && ranAt().every((l, i) => l.endsWith(want[i])), `${backend}: each runs in the mode it was sent in: ${ranAt().map((l) => l.slice(-60)).join(' · ')}`, { want, ran: ranAt(), started: fs.existsSync(path.join(cwd + '-cap', 'started')) ? fs.readFileSync(path.join(cwd + '-cap', 'started'), 'utf8') : null });
    const none = []; for (const p of both) none.push(await p.shows([])); ok(none.every(Boolean), `${backend}: then nothing waits on either page`, none);
  }
  console.log('⑦ what Antigravity\'s wrapper says, on each page in its language');
  const antiEnds = async () => { fs.writeFileSync(path.join(ANTI + '-cap', 'end'), 'x'); const idle = []; for (const p of both) idle.push(!!(await until(() => p.ev(`!${VIEW}._chatInput?.isStreaming`), 15000))); return idle.every(Boolean); }, lastEnded = await antiEnds();   // (the last message of ⑥ runs still)
  await desk.send('/usage'); const slash = await sentence({ code: 'agy-slash', word: '/usage' });
  // …a tool that it skipped: the card is drawn on each page in its language, and says what each «Allow» does
  await desk.send(LADDER); const ASK = `[...${VIEW}._container.querySelectorAll('.chat-permission-prompt')].find((e) => e.getClientRects().length > 0 && e.querySelector('[data-option-id="retry"]'))`, SPINS = (p) => `[...${VIEW}._container.querySelectorAll('.chat-tool-output-pending, .chat-run-label')].filter((e) => !e.matches('.chat-run-label') || e.textContent.includes(${JSON.stringify(p.t('running…'))})).length`, askWords = (p) => p.ev(`((e) => e && [e.querySelector('.chat-permission-label').textContent.trim(), ...[...e.querySelectorAll('[data-option-id]')].map((b) => b.dataset.optionId + ': ' + b.textContent), ...[...e.querySelectorAll('.chat-permission-does > *')].map((l) => l.textContent)])(${ASK})`);
  const asks = []; for (const p of both) { const w = skippedToolWords({ tool: 'run_command', rule: 'run_command(ls)' }, p.t), want = [w.head, ...w.order.map((id) => `${id}: ${w.names[id]}`), ...w.does]; await p.front(); asks.push({ want, is: await until(async () => { const s = await askWords(p); return s && same(s, want) ? s : null; }, 10000), now: await askWords(p), wide: await p.ev(`((e) => e && [...e.querySelectorAll('*')].every((x) => x.getBoundingClientRect().right <= innerWidth))(${ASK})`), spins: await p.ev(SPINS(p)) }); await p.ev(`(${ASK}?.scrollIntoView({ block: 'end' }), true)`); await p.shot('skipped-antigravity'); }
  // …the page that pressed says that it is over in the moment of the press, however long the hub's word takes: its cards fold then, as they do behind an «Allow»; and with the card left to that word (RED)
  await phone.ev(`((v) => { const r = v._renderers, ws = r.ws; r.ws = Object.create(ws, { send: { value(f) { r.ws = ws; ws.send(f); queueMicrotask(() => { const m = v._messages.find((x) => x.permission?.skipped), over = m.status, folds = (s) => { m.status = s; v._updateRuns(); return ${SPINS(phone)}; }; window.__pressed = { over: over + ' ' + m.permission.resolved, spins: folds(over), red: folds('pending') }; folds(over); }); } } }); return true; })(${VIEW})`);
  const left = await phone.press(`(${ASK}?.querySelector('[data-option-id="skip"]'))`), atPress = await phone.ev('window.__pressed || null'), settled = [], anew = []; for (const p of both) settled.push(!!(await until(() => p.ev(`!(${ASK})`), 10000)));
  // …and drawn anew, as a page that comes back does: it says what became of the tool, bears no tick, and neither runs nor was interrupted
  for (const p of both) for (const [pick, resolved] of [['skip', 'denied'], ['retry', 'allowed']]) { const said = skippedToolAnswered({ skipped: { tool: 'run_command', rule: 'run_command(ls)' }, selectedOptionId: pick }, '', p.t), is = await p.ev(`((v) => { const m = v._messages.find((x) => x.permission?.skipped), e = m && v._renderers.renderToolMsg(${pick === 'skip' ? 'm' : `{ ...m, permission: { ...m.permission, resolved: '${resolved}', selectedOptionId: '${pick}' } }`}); return e && { over: m.status + ' ' + m.permission.resolved, said: e.querySelector('.chat-permission-resolved')?.textContent, all: e.textContent, ends: e.querySelectorAll('.chat-tool-error-label, .chat-tool-output-pending').length }; })(${VIEW})`); anew.push({ said, is, right: !!is && is.over === 'complete denied' && is.said === said && !is.all.includes('\u2713') && is.ends === 0 }); }
  ok(asks.every((a) => a.is && a.wide && a.spins === 0) && asks[0].want.every((l, i) => l !== asks[1].want[i]) && left === true && settled.every(Boolean) && anew.every((a) => a.right), 'the card of a tool that was skipped, answered on the phone and settled on both; nothing on it says that it runs, and drawn anew it says what became of the tool', { asks, left, miss: phone.press.lastMiss, settled, anew });
  ok(atPress?.over === 'complete denied' && atPress.spins === 0 && atPress.red > 0, 'the phone says so in the moment of the press, before the hub\'s word; RED (the card left to that word): the head of its fold says that it runs', atPress);
  const ranNow = () => fs.readFileSync(path.join(ANTI + '-cap', 'ran'), 'utf8'), idle = await until(() => ranNow().includes(LADDER), 15000) && await antiEnds();
  await desk.send(BLUE); const blueRan = !!(await until(() => ranNow().includes(BLUE), 15000)); await phone.runs(); const stopped = await phone.press(`(${VIEW}._container.querySelector('.chat-interrupt-btn'))`), stop = await sentence({ code: 'agy-stopped' }); await desk.shot('says-antigravity'); await phone.shot('says-antigravity');
  const cut = []; for (const p of both) cut.push(await until(() => p.ev(`[...${VIEW}._container.querySelectorAll('.chat-msg-system .chat-system')].map((e) => e.textContent.trim()).find((x) => x === ${JSON.stringify(p.t('Interrupted'))}) || null`), 10000));
  const spun = []; for (const p of both) spun.push(await p.ev(SPINS(p)));   // (its card has folded by now)
  ok(slash.fine && stopped === true && stop.fine && lastEnded && idle === true && blueRan && spun.every((n) => n === 0) && cut[0] === 'Interrupted' && !!cut[1] && cut[1] !== cut[0], 'a command that is typed and a Stop, and the row of the turn that it ended', { slash, stopped, miss: phone.press.lastMiss, stop, lastEnded, idle, blueRan, spun, cut });
  // …an account's sign-in: the sentence names Manage agents, and its button opens it
  const outId = await begin(OUT, { backend: 'antigravity' }), outThere = !!outId && !!(await desk.open(outId, 'Night train', OUT, 'antigravity')) && !!(await phone.open(outId, 'Night train', OUT, 'antigravity'));
  await until(() => fs.existsSync(path.join(OUT + '-cap', 'started')), 15000); fs.writeFileSync(path.join(OUT + '-cap', 'says.new'), 'https://accounts.google.com/o/oauth2/auth?x=1\n'); fs.renameSync(path.join(OUT + '-cap', 'says.new'), path.join(OUT + '-cap', 'says'));
  const OUT_SAYS = { code: 'agy-signed-out', of: 'account' }, signIn = await sentence(OUT_SAYS); await desk.shot('sign-in-antigravity'); await phone.shot('sign-in-antigravity');
  const doors = []; for (const p of both) { await p.front(); const line = wrapperWords(OUT_SAYS, p.t, null, 'antigravity'), shown = `[...document.querySelectorAll('.agents-dialog-body')].some((e) => e.getClientRects().length > 0)`, was = await p.ev(shown), at = await p.press(`(${LINE(line)}?.querySelector('button'))`); doors.push({ was, at, miss: p.press.lastMiss, label: await p.ev(`${LINE(line)}?.querySelector('button')?.textContent`), open: !!(await until(() => p.ev(shown), 10000)) }); }
  await desk.shot('sign-in-door'); await phone.shot('sign-in-door');
  ok(outThere && signIn.fine && doors.every((d, i) => !d.was && d.at === true && d.open && d.label === both[i].t('Open Manage agents')), 'an account that is not signed in, and the button beside the sentence opens Manage agents', { outThere, signIn, doors, frames: frames.slice(-3).map((f) => JSON.stringify(f).slice(0, 300)) });
  console.log('⑧ a Stop while the hub still holds a message');
  const shut8 = await phone.press(`(document.querySelector('#agents-dialog-overlay .dialog-close'))`), clear8 = !!(await until(() => phone.ev(`!document.querySelector('#agents-dialog-overlay')?.getClientRects().length`), 6000));   // what the last button opened covers a phone's page
  // The process that carries the conversation's lines stands still, so a pick is written into a connection that nobody reads; then it ends, and the hub opens another one. The pick's own look gives it to that one some 5600 ms after it was written, and what is typed there until then waits in the hub (row B-b4bf)
  const words = (pid) => { try { return fs.readFileSync(`/proc/${pid}/cmdline`, 'latin1'); } catch { return ''; } }, links = () => fs.readFileSync(`/proc/${again.pid}/task/${again.pid}/children`, 'latin1').trim().split(/\s+/).filter((pid) => path.basename(words(pid).split('\0')[0]) === 'dtach');
  const others = links(), T = await begin(TAKEN), thereT = !!T && !!(await desk.open(T, 'Night market', TAKEN)) && !!(await phone.open(T, 'Night market', TAKEN)), link = () => links().filter((pid) => !others.includes(pid)).at(-1);
  const replaced = async (mode) => { const was = link(), still = !!was && endId(idOf(was), 'SIGSTOP').ok; await desk.menu(); const picked = await desk.pick(mode), at = Date.now();
    const written = await desk.ev(`new Promise((done) => { const reqId = 'behind-the-pick-' + Date.now(); app.ws.request({ type: 'resume-pays', reqId, backend: 'codex', resumeId: 'none' }, (m) => m.type === 'resume-pays' && m.reqId === reqId && (done(true), true), { timeoutMs: 3000, onTimeout: () => done(false) }); })`);   // the hub answers it behind the pick, which came by the same socket
    const ended = still && written && endId(idOf(was), 'SIGKILL').ok, next = !!(ended && await until(() => link() && link() !== was, 4000, 50));
    return { was, still, picked, written, ended, next, at, fine: still && picked && ended && next }; }, since = (l) => `the Stop came ${Date.now() - l.at} ms after the pick (behind some 5600 ms nothing is held any more: then this scene did not form)`;
  // The new process stands a moment before its connection says its first word. Until then the hub takes no message: it says so by name, and the words stand in the box again, as they do behind a Stop (row B-b4bf's follow: a hosted run read the one for the other).
  // So a message is sent again where the page says that, as its sentence asks → how often it was sent
  const NOT_YET = desk.t('This conversation is being reconnected — send it again once it answers.');
  const typed = async (text) => { for (let n = 1; ; n++) {
    await desk.ev(`([...document.querySelectorAll('.global-toast')].filter((e) => e.textContent.includes(${JSON.stringify(NOT_YET)})).forEach((e) => e.querySelector('.global-toast-x').click()), ${BOX}.select(), true)`); await desk.send(text);   // (what it said of the last try is closed first)
    if (n === 8 || !(await until(async () => (await desk.toasts()).includes(NOT_YET), 300, 40))) return n;
    await sleep(150); } };
  const took = () => (again.log().match(/a Stop took back 1 line\(s\) that no connection was given yet: 1 of the person's/g) || []).length, stops = () => asked(TAKEN, 'turn/interrupt').length, press8 = (p) => () => p.press(`(${VIEW}._container.querySelector('.chat-interrupt-btn'))`);
  const boxes = async (text) => { const r = []; for (const p of both) r.push(!!(await until(() => p.ev(`${BOX}.value.trim() === ${JSON.stringify(text)}`), 10000))); return r; }, idle8 = async () => { const r = []; for (const p of both) r.push(!!(await until(() => p.ev(`!${VIEW}._chatInput?.isStreaming`), 15000))); return r; };
  await desk.send(FIRST); const onT = !!(await desk.runs()) && !!(await phone.runs()) && !!(await until(() => starts(TAKEN).length === 1)), linkA = await replaced('yolo');
  const sentA = await typed(SIGN), pressedA = await until(press8(phone), 4000), sinceA = since(linkA), tookA = !!(await until(() => took() === 1, 4000)), boxA = await boxes(SIGN), stopA = !!(await until(() => stops() === 1)), idleA = await idle8(); await desk.shot('taken-back'); await phone.shot('taken-back');
  ok(thereT && clear8 && onT && linkA.fine && pressedA === true && tookA && boxA.every(Boolean) && stopA && idleA.every(Boolean), 'a turn runs: the Stop from the phone ends it, and the message that waited stands in the box of both pages', { thereT, shut8, clear8, onT, linkA, sentA, sinceA, pressedA, miss: phone.press.lastMiss, tookA, boxA, stopA, idleA, box: await Promise.all(both.map((p) => p.ev(`${BOX}.value`))) });
  // …and where nothing runs but that message: no Stop goes to the program, and what is sent right behind it runs alone, in the mode that was picked. (Pressed on the page that sent it: another one has a Stop only once the program said a word of the turn)
  const linkB = await replaced('read-only'), sentB = await typed(LIST), runsB = !!(await desk.runs()), pressedB = await until(press8(desk), 4000), sinceB = since(linkB), tookB = !!(await until(() => took() === 2, 4000)), boxB = await boxes(LIST), quietB = await idle8();
  await desk.ev(`(${BOX}.select(), true)`); await desk.send(BLUE); const ranT = await until(() => (starts(TAKEN).length >= 2 ? starts(TAKEN) : null), 20000), idleB = await idle8(); await desk.shot('sent-behind-it'); await phone.shot('sent-behind-it');
  ok(linkB.fine && runsB && pressedB === true && tookB && boxB.every(Boolean) && quietB.every(Boolean), 'nothing runs but the message that waits: the Stop puts it back into the box of both pages, and neither says that anything runs', { linkB, sentB, sinceB, runsB, pressedB, miss: desk.press.lastMiss, tookB, boxB, quietB, toasts: await desk.toasts() });
  ok(same(ranT, [`${FIRST}: workspaceWrite`, `${BLUE}: readOnly`]) && stops() === 1 && idleB.every(Boolean), 'one turn begins behind it, that of the message sent then, in the mode that was picked; the program was asked to stop once, for the first turn', { ranT: ranT || starts(TAKEN), stops: stops(), idleB });
  console.log('⑨ the line over the input box, on each page in its language');
  const L = await begin(LAMPS), deskL = !!L && !!(await desk.open(L, 'Lamp lane', LAMPS)); await desk.send(FIRST); const onL = !!(await desk.runs()) && !!(await phone.open(L, 'Lamp lane', LAMPS)), writes9 = await drawn('responding', 'responding', 'responding');
  await phone.ev(`(${VIEW}._onServerStreamLabel('a line of before', null), app.ws.ws.close(), true)`); const told9 = await drawn('responding', 'responding'); turnEnds(LAMPS); const idleL = await idle8();
  await desk.send('HOLD-CMD Count the lamps'); const runs9 = await drawn('running', 'running exec_command', 'running-codex');
  ok(deskL && onL && writes9.fine && idleL.every(Boolean) && runs9.fine, `an answer that is written, and a tool that runs, by its own name: ${[writes9, runs9].flatMap((x) => x.r.map((y) => y.want)).join(' · ')}`, { deskL, onL, writes9, idleL, runs9 });
  ok(told9.fine, 'a page whose connection ended and came back is told anew, in its language', told9.r);
  /** a frame of the hub's, handed to both pages */
  const hand = async (label, says) => { for (const p of both) await p.ev(`(${VIEW}._handler(${JSON.stringify({ type: 'streaming-label', sessionId: L, label, kind: /^Compacting/.test(label) ? 'compacting' : null, says })}), true)`); };
  const TEXTS = [['running Bash', 'running-bash'], ['API retrying (2/10, HTTP 529)…'], [ACTIVITY.compacting, 'compacting'], ['Compacting: running pre compact hooks…'], ['Compacting: keep the open tasks'], [ACTIVITY['compact-sent']], [ACTIVITY['compact-asked'].replace('{name}', 'Night market'), 'compact-asked']], handed = [];
  for (const [text, name] of TEXTS) { await hand(text, activityCode(text)); handed.push(await drawn(activityCode(text), text, name)); }
  await phone.ev(`(document.head.insertAdjacentHTML('beforeend', '<style id="whole9">.chat-stream-status > .chat-stream-label { min-width: auto !important; overflow: visible !important; }</style>'), true)`);
  const pushed = await lineNow(phone); await phone.shot('line-red-not-cut'); await phone.ev(`(document.getElementById('whole9').remove(), true)`); const back9 = await lineNow(phone);
  ok(!!pushed && pushed.stop === false && back9?.stop === true && pushed.words === back9.words, 'the longest line is cut on the phone and its Stop stands whole beside it; RED (the words are not cut): the Stop is outside the page', { pushed, back9 });
  ok(handed.every((x) => x.fine), `what else it says, on the phone: ${handed.map((x) => x.r[1].want).join(' · ')}`, handed.filter((x) => !x.fine).map((x) => x.r));
  const bare9 = []; for (const says of [undefined, 'one-more']) { await hand('thinking...'); await hand('running Bash', says); bare9.push(await until(async () => (await lineNow(phone))?.words === 'running Bash', 5000)); }
  ok(bare9.every((x) => x === true), 'RED (a hub that sends no code, or one that this page does not know): the phone shows the English', bare9);
  turnEnds(LAMPS); const idle9 = await idle8(); ws2.send(JSON.stringify({ type: 'chat-input', sessionId: L, text: '/compact', msgId: 'compact-1' })); const packs = await drawn('compact-sent', ACTIVITY['compact-sent'], 'compact-sent'), ended9 = await idle8();
  ok(idle9.every(Boolean) && packs.fine && ended9.every(Boolean) && asked(LAMPS, 'thread/compact/start').length === 1, `a compaction that is asked for: ${packs.r.map((x) => x.want).join(' · ')}`, { idle9, packs, ended9 });
  ok(pageErrors.length === 0, 'no page exception in the whole run', pageErrors.slice(0, 3));
} catch (e) { ok(false, 'the suite threw: ' + ((e && e.stack) || e)); }
if (SHOTS) console.log(`  PNGs (${shots.length}) in ${SHOTS}: ${shots.join(' ')}`);
report();
