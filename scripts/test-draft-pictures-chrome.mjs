#!/usr/bin/env node
// test-draft-pictures-chrome — row B-1e68 (主开发 r18246): A STOP GIVES A WAITING MESSAGE BACK WITH ITS PICTURES, in real pages. A throwaway hub in a git worktree (own data/, a scratch HOME) + headless
// chrome over raw CDP (test-codex-waits-chrome's skeleton); `codex` is a stand-in: its app-server is scripts/fixtures/codex-stand-in-app-server.cjs behind the REAL codex-chat-wrapper. No real codex, no vendor.
// Two pages of one conversation: a desk in English, a phone in Chinese, each with its own browser storage.
//   ① two messages wait, one with two pictures and one that is a picture alone; the phone presses Stop: words and pictures stand in the box of BOTH pages, the pictures in their order, and nobody is asked to attach one again
//   ② the hub starts again and the desk is loaded anew: they stand there still · ③ the phone takes one off: it leaves the desk too · ④ the desk sends the rest: the agent gets both pictures, both boxes are empty, and no file is left
//   ⑤ a picture that is still on its way: Enter does not send and one line says why; it cannot be fetched: its chip says so, Enter sends the words and says that the picture stayed; «Try again» brings it
//   ⑥ the conversation ends while a message with a picture waits: both stand in the box of its next session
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
import { checker } from './lib/check.mjs';
import { standInsOnly, pathWithout } from './lib/standin-reach.mjs';
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker({ whole: true }), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 15000, step = 100) => { const t = Date.now() + ms; for (;;) { let v = null; try { v = await fn(); } catch { } if (v) return v; if (Date.now() > t) return null; await sleep(step); } };
const ZH = (await import('../src/lib/i18n-zh.js')).default, SHOTS = process.env.VS_UI_SHOTS_DIR || null, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const TMP = scratchDir('stmp-draft-pictures-chrome'); fs.chmodSync(TMP, 0o700);
const VNC_ENV = await vncEnv(), [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('draft-pictures-wt'), wt = path.join(root, 't'), home = path.join(root, 'home'), bin = path.join(root, 'stub'), chromeHome = path.join(root, 'chrome-home');
const PLACES = ['signs', 'ends'].map((n) => path.join(home, 'work', n)), [SIGNS, ENDS] = PLACES, THREAD = '019b0000-0000-7000-8000-00000000d1e';
for (const d of [bin, chromeHome, ...PLACES, ...PLACES.map((p) => p + '-cap'), path.join(home, '.claude', 'projects'), path.join(home, '.claude', 'sessions'), path.join(home, '.config'), path.join(home, '.vibespace')]) fs.mkdirSync(d, { recursive: true });

// ── the stand-in codex: the version it is asked for, or the stand-in app-server; what it is asked goes into <its folder>-cap ──
fs.writeFileSync(path.join(bin, 'codex'), `#!${process.execPath}
if (process.argv[2] !== 'app-server') { process.stdout.write('codex-cli 0.177.3\\n'); process.exit(0); }
const at = process.cwd();
Object.assign(process.env, { STAND_IN_TIMED_TURNS: '1', STAND_IN_TURN_MS: '80', STAND_IN_CAPTURE_DIR: at + '-cap', STAND_IN_THREAD: ${JSON.stringify(THREAD)} + ${JSON.stringify(PLACES)}.indexOf(at) });
require(${JSON.stringify(path.join(repo, 'scripts/fixtures/codex-stand-in-app-server.cjs'))});
`, { mode: 0o755 });
/** the turns that conversation's app-server was asked for: the words of each, and how many pictures came with them */
const turns = (cwd) => fs.readdirSync(cwd + '-cap').flatMap((f) => fs.readFileSync(path.join(cwd + '-cap', f), 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } })).filter((m) => m.method === 'turn/start')
  .map((m) => { const input = m.params.input; return { words: input.filter((x) => x.type === 'text').map((x) => x.text).join(' ').trim(), pictures: input.filter((x) => /image/i.test(x.type)).length }; });

// ── the hub and the browser ──
// no real program of a stand-in's name is in reach of it (r19540): asked before anything is started
const HUB_ENV = { ...strippedEnv(), ...VNC_ENV, PATH: [bin, pathWithout(['codex'])].join(':'), HOME: home, CODEX_CMD: path.join(bin, 'codex'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' };
standInsOnly({ names: ['codex'], searchPath: HUB_ENV.PATH, roots: [root] });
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
armWatchdog({ capMs: 240e3, exit: () => { end(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) });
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
const COLOURS = { red: [196, 40, 40], blue: [40, 80, 196], green: [30, 140, 70], yellow: [220, 170, 20] };
const tab = async (lang, width, height, mobile) => {
  const { browserContextId } = await browser('Target.createBrowserContext'), { targetId } = await browser('Target.createTarget', { url: 'about:blank', browserContextId });
  const cdp = await speak(`ws://127.0.0.1:${CDP_PORT}/devtools/page/${targetId}`);
  const ev = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
  const press = realClicker({ evalJs: ev, cdp }), t = (k, p = {}) => (lang === 'zh' ? ZH[k] || k : k).replace(/\{(\w+)\}/g, (m, x) => (x in p ? String(p[x]) : m));
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` }); await sleep(300);
  const load = async () => { await ev(`(localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}), window.__before = true)`); await cdp('Page.reload'); return until(() => ev(`!window.__before && !!(window.app && app.ws && app.ws.connected && app.sidebar) && !document.getElementById('loading-screen')`), 40000, 250); };
  const key = async (k, code) => { for (const type of ['rawKeyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: k, code: k, windowsVirtualKeyCode: code }); };
  const p = {
    t, ev, press, load, pressed: async () => { for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, ...(type === 'keyDown' ? { text: '\r' } : {}) }); }, up: await load(), front: () => cdp('Page.bringToFront'),
    open: async (sid, name, cwd) => { await ev(`(window.__sid = ${JSON.stringify(sid)}, app.attachSession(${JSON.stringify(sid)}, ${JSON.stringify(name)}, ${JSON.stringify(cwd)}, { mode: 'chat', backend: 'codex' }), true)`); if (!(await until(() => ev(`!!${VIEW} && !!${BOX}`), 20000))) return false;
      return !!(await until(async () => { await ev(`(app.wm.revealWindow([...app.sessions].find(([, v]) => v.sessionId === window.__sid)[0]), true)`); if (mobile) await sleep(700); return ev(`${BOX}.getClientRects().length > 0`); }, 10000)); },
    enter: async () => { await p.front(); await ev(`(${BOX}.focus(), true)`); if (mobile) return press(`(${VIEW}._container.querySelector('.chat-send-btn'))`); await key('Enter', 13); return true; },   // a phone's Enter is a new line
    send: async (text) => { await p.front(); await ev(`(${BOX}.focus(), true)`); await cdp('Input.insertText', { text }); return p.enter(); },
    /** a picture of one colour, pasted as the clipboard hands one over */
    paste: async (colour) => { await p.front(); return ev(`(async () => { const c = document.createElement('canvas'); c.width = 240; c.height = 150; const x = c.getContext('2d'); x.fillStyle = 'rgb(${COLOURS[colour].join(',')})'; x.fillRect(0, 0, 240, 150); const blob = await new Promise((r) => c.toBlob(r, 'image/png')), dt = new DataTransfer(); dt.items.add(new File([blob], '${colour}.png', { type: 'image/png' })); ${BOX}.focus(); ${BOX}.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); return true; })()`); },
    runs: () => until(() => ev(`!!${VIEW}._chatInput?.isStreaming`), 15000),
    idle: async () => !!(await until(() => ev(`!${VIEW}._chatInput?.isStreaming`), 15000)),
    waiting: () => ev(`[...${VIEW}._container.querySelectorAll('.chat-queue-item')].filter((e) => e.getClientRects().length > 0).length`),
    /** the pictures as the box draws them, by their colour, in their order */
    colours: () => ev(`(async () => { const out = []; for (const i of ${VIEW}._container.querySelectorAll('.chat-attach-item img')) { if (!i.getClientRects().length) continue; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 4, 4); const d = x.getImageData(1, 1, 1, 1).data, all = ${JSON.stringify(COLOURS)}; out.push(Object.keys(all).find((k) => all[k].every((v, j) => Math.abs(v - d[j]) < 12)) || [...d].join()); } return out; })()`),
    words: () => ev(`${BOX}.value.trim()`),
    /** …once the box holds these words and these pictures */
    holds: (words, colours) => until(async () => (await p.words()) === words && same(await p.colours(), colours), 12000),
    chips: () => ev(`[...${VIEW}._container.querySelectorAll('.chat-attach-wait')].filter((e) => e.getClientRects().length > 0).map((e) => ({ state: e.dataset.state, says: e.querySelector('.chat-attach-said').textContent, again: e.querySelector('.chat-attach-again')?.textContent || null, inside: e.getBoundingClientRect().right <= innerWidth }))`),
    toasts: () => ev(`[...document.querySelectorAll('.global-toast')].map((e) => e.textContent).join(' | ')`),
    said: (...lines) => until(async () => { const s = await p.toasts(); return lines.every((l) => s.includes(l)) ? s : null; }, 8000, 60),
    stop: () => until(() => press(`(${VIEW}._container.querySelector('.chat-interrupt-btn'))`), 6000),
    shot: async (name) => { if (!SHOTS) return; await p.front(); await sleep(350); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `${name}-${lang}-${width}.png`), Buffer.from(r.data, 'base64')); shots.push(`${name}-${lang}-${width}.png`); },
  };
  return p;
};
/** a socket of the suite's own: it begins and ends conversations */
const door = async () => { const sock = new WebSocket(`ws://127.0.0.1:${PORT}/ws`), frames = []; sock.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } }); sock.on('error', () => { }); await new Promise((r) => sock.on('open', r)); return { frames, send: (m) => sock.send(JSON.stringify(m)), begin: async (cwd, more = {}) => { const reqId = `cr-${path.basename(cwd)}-${++seq}`; sock.send(JSON.stringify({ type: 'create', backend: 'codex', mode: 'chat', cwd, reqId, ...more })); const f = await until(() => frames.find((m) => m?.type === 'created' && m.reqId === reqId), 20000); return f && f.sessionId; } }; };
const FOLDER = path.join(wt, 'data', 'draft-pictures'), files = () => { try { return fs.readdirSync(FOLDER); } catch { return []; } }, list = () => JSON.parse(fs.readFileSync(FOLDER + '.json', 'utf8')).data;
const HOLD = 'HOLD-1 Paint the signs', WORDS = 'Make them look like these two', MORE = 'And this one for the door', LEFT = 'Hang this one last';

try {
  const [desk, phone] = [await tab('en', 1280, 800, false), await tab('zh', 390, 844, true)], both = [desk, phone], each = async (f) => { const r = []; for (const p of both) r.push(await f(p)); return r; }, all = (r) => r.every((x) => !!x);
  const one = await door(), sid = await one.begin(SIGNS), opened = !!sid && !!(await desk.open(sid, 'Shop signs', SIGNS)) && !!(await phone.open(sid, 'Shop signs', SIGNS));
  ok(!!desk.up && !!phone.up && opened, 'a Codex conversation begins through the real create path and stands open in both pages', { sid, frames: one.frames.slice(-2) });

  console.log('① a Stop, with two messages that wait and three pictures');
  await desk.send(HOLD); const run = all(await each((p) => p.runs()));
  await desk.paste('red'); await desk.paste('blue'); const laid = !!(await until(async () => same(await desk.colours(), ['red', 'blue']))); await desk.shot('before'); await desk.send(WORDS);
  await desk.paste('green'); const laid2 = !!(await until(async () => same(await desk.colours(), ['green']))); await desk.enter();
  const wait = all(await each((p) => until(async () => (await p.waiting()) === 2)));
  const pressed = await phone.stop(), said = await each((p) => p.said(p.t('Stop put {n} queued message(s) back into the input box', { n: 1 }), p.t('{k} picture(s) put back into the input box', { k: 3 })));
  const back = await each((p) => p.holds(WORDS, ['red', 'blue', 'green'])); await desk.shot('stop'); await phone.shot('stop');
  ok(run && laid && laid2 && wait && pressed === true, 'two messages wait behind a turn, one with words and two pictures, one that is a picture alone, and the phone presses Stop', { run, laid, laid2, wait, pressed, miss: phone.press.lastMiss });
  ok(all(back), 'the words and the three pictures stand in the box of both pages, the pictures in the order they were sent', { back, words: await each((p) => p.words()), colours: await each((p) => p.colours()), chips: await each((p) => p.chips()) });
  ok(all(said) && said.every((s, i) => !s.includes(both[i].t('{k} attached image(s) were not put back — attach them again', { k: '' }).trim().slice(-8))), 'each page says in its language what came back, the picture without words too, and asks for none again', { said, now: await each((p) => p.toasts()) });
  const rows = Object.values(list()).flat(); ok(files().length === 3 && rows.length === 3 && files().every((f) => (fs.statSync(path.join(FOLDER, f)).mode & 0o777) === 0o600), 'three files of the hub, for the owner alone, and three rows', { files: files(), rows });

  console.log('② the hub starts again, and the desk is loaded anew');
  hub.stop({ hubOnly: true }); const down = !!(await until(() => desk.ev('!app.ws.connected'), 15000)), again = startHub({ root, tree: wt, port: PORT, env: HUB_ENV, log: 'hub-again' }), upAgain = !!(await again.ready());
  await each((p) => until(() => p.ev('app.ws.connected'), 60000, 250)); const fresh = !!(await desk.load()) && !!(await desk.open(sid, 'Shop signs', SIGNS)), still = await each((p) => p.holds(WORDS, ['red', 'blue', 'green']));
  ok(down && upAgain && fresh && all(still), 'they stand there still: in the page that was open, once each, and in one that was loaded anew', { down, upAgain, fresh, still, colours: await each((p) => p.colours()), chips: await each((p) => p.chips()) });

  console.log('③ the phone takes one off');
  const off = await phone.press(`(${VIEW}._container.querySelectorAll('.chat-attach-item')[1]?.querySelector('.chat-attach-remove'))`), two = await each((p) => p.holds(WORDS, ['red', 'green']));
  ok(off === true && all(two) && !!(await until(() => files().length === 2)), 'it leaves the desk too, and its file is gone', { off, miss: phone.press.lastMiss, two, colours: await each((p) => p.colours()), files: files() });

  console.log('④ the desk sends the rest');
  const n0 = turns(SIGNS).length; await desk.enter(); const got = await until(() => (turns(SIGNS).length > n0 ? turns(SIGNS).at(-1) : null), 15000), empty = await each((p) => p.holds('', []));
  ok(same(got, { words: WORDS, pictures: 2 }) && all(empty) && !!(await until(() => files().length === 0 && Object.keys(list()).length === 0)), 'the agent gets the words and both pictures; both boxes are empty, and no file and no row is left', { got, empty, files: files(), rows: list() });

  console.log('⑤ a picture that is still on its way');
  await each((p) => p.idle()); await desk.send(HOLD); await each((p) => p.runs());
  // the desk's line for that one picture stands still until it is let go or fails
  await desk.ev(`(() => { const real = window.fetch; window.__line = { mode: 'hold', held: [] }; window.fetch = (url, o) => (/\\/api\\/draft-picture\\//.test(String(url)) && window.__line.mode === 'hold' ? new Promise((done, fail) => window.__line.held.push({ fail: () => fail(new Error('made up')) })) : real(url, o)); return true; })()`);
  await desk.paste('yellow'); await until(async () => same(await desk.colours(), ['yellow'])); await desk.send(MORE); await each((p) => until(async () => (await p.waiting()) === 1)); await phone.stop(); await each((p) => p.idle());
  const there = !!(await phone.holds(MORE, ['yellow'])), comes = await until(async () => { const c = await desk.chips(); return c.length === 1 && c[0].state === 'fetching' ? c : null; }, 8000), n1 = turns(SIGNS).length;
  await desk.enter(); const why = await desk.said(desk.t('A picture is still on its way into this message. Send it when the picture is here, or take the picture off')); await desk.shot('on-its-way');
  ok(there && comes?.[0].says === desk.t('is on its way') && !!why && (await desk.words()) === MORE && turns(SIGNS).length === n1, 'the words are there, the picture is not: Enter sends nothing, one line says why, and the words stay', { there, comes, why, toasts: await desk.toasts(), words: await desk.words(), turns: turns(SIGNS) });
  await desk.ev(`(window.__line.held.splice(0).forEach((h) => h.fail()), true)`); const failed = await until(async () => { const c = await desk.chips(); return c.length === 1 && c[0].state === 'failed' ? c : null; }, 8000); await desk.shot('not-fetched');
  await desk.enter(); const alone = await until(() => (turns(SIGNS).length > n1 ? turns(SIGNS).at(-1) : null), 15000), stayed = await desk.said(desk.t('{n} picture(s) did not go with this message — still in the input box', { n: 1 })); await desk.shot('stayed-behind');
  ok(failed?.[0].says === desk.t('could not be fetched') && failed[0].again === desk.t('Try again') && same(alone, { words: MORE, pictures: 0 }) && !!stayed && (await desk.chips()).length === 1, 'it could not be fetched: its chip says so, Enter sends the words, and a line says that the picture stayed in the box', { failed, alone, stayed, chips: await desk.chips() });
  // by the keyboard, and Enter held: the second one comes when the button is gone
  await desk.front(); await desk.ev(`(${VIEW}._container.querySelector('.chat-attach-again').focus(), true)`); await desk.pressed(); const asked = await until(async () => { const c = await desk.chips(); return c[0]?.state === 'fetching' ? c : null; }, 8000); await desk.pressed(); await sleep(300);
  const stands = await desk.chips(), keysOn = await desk.ev(`document.activeElement?.className || ''`); await desk.ev(`(window.__line.held.splice(0).forEach((h) => h.fail()), true)`); const anew = await until(async () => { const c = await desk.chips(); return c[0]?.state === 'failed' ? c : null; }, 8000);
  ok(!!asked && stands.length === 1 && stands[0].state === 'fetching' && keysOn === 'chat-attach-wait' && !!anew, '«Try again» by the keyboard: a second Enter does not take the picture off, for the keys are on the chip and not on its ✕', { asked, stands, keysOn, anew });
  await desk.ev(`(window.__line.mode = 'free', true)`); const more = await desk.press(`(${VIEW}._container.querySelector('.chat-attach-again'))`), came = await each((p) => p.holds('', ['yellow'])); await desk.shot('fetched');
  ok(more === true && all(came), '«Try again» brings it, and it stands in both boxes', { more, miss: desk.press.lastMiss, colours: await each((p) => p.colours()), words: await each((p) => p.words()) });
  await each((p) => p.idle()); const n2 = turns(SIGNS).length, sentBy = await phone.enter(), last = await until(() => (turns(SIGNS).length > n2 ? turns(SIGNS).at(-1) : null), 15000), none = await each((p) => p.holds('', []));
  ok(sentBy === true && same(last, { words: '', pictures: 1 }) && all(none), 'the phone sends it alone: it leaves both boxes', { sentBy, miss: phone.press.lastMiss, last, none });

  console.log('⑥ the conversation ends while a message with a picture waits');
  const next = await door(), E = await next.begin(ENDS), openE = !!E && !!(await desk.open(E, 'Last sign', ENDS)); await desk.send(HOLD); await desk.runs();
  // under another mode than the turn's it waits with the wrapper itself, whose file says at the end what it gives back
  await desk.press(`(${VIEW}._container.querySelector('.chat-status-perm'))`); const picked = await until(() => desk.press(`([...document.querySelectorAll('.chat-status-perm-item')].find((e) => e.querySelector('.chat-status-perm-value')?.textContent === 'yolo'))`), 6000);
  await desk.paste('green'); await until(async () => same(await desk.colours(), ['green'])); await desk.send(LEFT); const stood = !!(await until(async () => (await desk.waiting()) === 1));
  const held = await until(() => { const m = JSON.parse(fs.readFileSync(path.join(wt, 'data', 'session-buffers', E + '.json'), 'utf8')); return m.left && m.left.items.some((r) => r.text === LEFT); }, 10000);
  next.send({ type: 'kill', sessionId: E }); const kept = await desk.said(desk.t('The conversation ended — {n} queued message(s) were kept: they stand in the input box when you resume it', { n: 1 })), asksAgain = (await desk.toasts()).includes('attach them again');
  // the page itself resumes it: it hears of the box's pictures with the answer to its start alone, it asks for no attach
  await desk.ev(`(window.__had = [...app.sessions.values()].map((v) => v.sessionId), app.createSession({ mode: 'chat', backend: 'codex', cwd: ${JSON.stringify(ENDS)}, name: 'Last sign', resumeId: ${JSON.stringify(THREAD + PLACES.indexOf(ENDS))}, ignoreNoConvo: true }), true)`);
  const R = await until(() => desk.ev(`([...app.sessions.values()].map((v) => v.sessionId).find((x) => x && !window.__had.includes(x)) || null)`), 20000);
  await desk.ev(`(window.__sid = ${JSON.stringify(R || '')}, true)`); const box = !!R && !!(await until(() => desk.ev(`!!${VIEW} && !!${BOX}`), 10000)) && !!(await desk.holds(LEFT, ['green'])); await desk.shot('resumed');
  ok(openE && picked === true && stood && !!held && !!kept && !asksAgain, 'the page says that the message is kept, and asks for no picture again', { openE, picked, stood, held, kept, toasts: await desk.toasts() });
  ok(box, 'words and picture stand in the box of its next session', { R, words: await desk.words(), colours: await desk.colours(), chips: await desk.chips(), rows: list() });

  ok(pageErrors.length === 0, 'no page exception in the whole run', pageErrors.slice(0, 3));
} catch (e) { ok(false, 'the suite threw: ' + ((e && e.stack) || e)); }
if (SHOTS) console.log(`  PNGs (${shots.length}) in ${SHOTS}: ${shots.join(' ')}`);
report();
