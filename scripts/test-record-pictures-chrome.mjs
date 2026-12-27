#!/usr/bin/env node
// test-record-pictures-chrome — row B-3a40 (主开发 r18376): THE CARD OF A MESSAGE THAT NEVER ARRIVED KEEPS ITS PHOTO, in real pages. A throwaway hub in a git worktree (own data/, a scratch HOME) + headless
// chrome over raw CDP (test-draft-pictures-chrome's skeleton); `claude` is the stand-in scripts/fixtures/claude-stand-in-cli.cjs behind the REAL chat-wrapper. No real claude, no vendor.
// Two pages of one conversation: a desk in English, a phone in Chinese, each with its own browser storage. The roads, the reds and the bounds are test-record-pictures' (fast).
//   ① two photos of more than 1.6 MB each are handed to a running turn, the conversation is ended and resumed: both cards stand with their photo, «Send again» and «Dismiss» in both pages
//   ② the hub starts again over a folder that does not answer: the cards say «The picture could not be read just now»; «Send again» says so and sends nothing
//   ③ the folder answers again: a page that is loaded anew brings the photo back into BOTH pages; the phone sends it again: the agent gets the same bytes, once
//   ④ the conversation is cleared: the other card stays above the line, with its photo and without its buttons, in a page that is loaded anew too; the hub starts again and draws the window anew: it begins with the line,
//     and the line opens the conversation that has the card. Resumed, that one offers both buttons again
// PNGs only into $VS_UI_SHOTS_DIR (the kit's `--shots`), one a scene, language and width.
import { execSync } from 'node:child_process';
import crypto from 'node:crypto';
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
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { cwdToProjectDir } = require(path.join(repo, 'src/session-store.js'));
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker({ whole: true }), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 15000, step = 100) => { const t = Date.now() + ms; for (;;) { let v = null; try { v = await fn(); } catch { } if (v) return v; if (Date.now() > t) return null; await sleep(step); } };
const ZH = (await import('../src/lib/i18n-zh.js')).default, SHOTS = process.env.VS_UI_SHOTS_DIR || null, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const TMP = scratchDir('stmp-record-pictures-chrome'); fs.chmodSync(TMP, 0o700);
const VNC_ENV = await vncEnv(), [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('record-pictures-wt'), wt = path.join(root, 't'), home = path.join(root, 'home'), bin = path.join(root, 'stub'), chromeHome = path.join(root, 'chrome-home');
const WORK = path.join(home, 'work', 'signs'), CAPTURE = path.join(root, 'capture'), RESET = path.join(root, 'reset.json'), CONV = '55555555-0000-4000-8000-0000000c4a01', NEXT = '55555555-0000-4000-8000-0000000c4a02';
const TRANSCRIPTS = path.join(home, '.claude', 'projects', cwdToProjectDir(WORK));
for (const d of [bin, chromeHome, WORK, CAPTURE, TRANSCRIPTS, path.join(home, '.claude', 'sessions'), path.join(home, '.config'), path.join(home, '.vibespace')]) fs.mkdirSync(d, { recursive: true });
const line = (o) => JSON.stringify({ sessionId: CONV, cwd: WORK, timestamp: new Date(Date.now() - 3600e3).toISOString(), ...o }) + '\n';
fs.writeFileSync(path.join(TRANSCRIPTS, CONV + '.jsonl'), line({ type: 'user', uuid: '55555555-0000-4000-8000-0000000c4b01', message: { role: 'user', content: 'Plan the signs for the shop' } }) + line({ type: 'assistant', uuid: '55555555-0000-4000-8000-0000000c4b02', parentUuid: '55555555-0000-4000-8000-0000000c4b01', message: { id: 'msg_plan', role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'text', text: 'One over the door, one at the back.' }] } }));

// ── the stand-in claude: the version it is asked for, or the stand-in; every line it is given goes into CAPTURE ──
const CLAUDE = path.join(bin, 'claude');
fs.writeFileSync(CLAUDE, `#!/bin/sh
case "$1" in --version) echo "2.1.312 (Claude Code) stand-in"; exit 0;; --help) echo "Usage: claude [options]"; exit 0;; esac
export STAND_IN_ANSWER_CONTROLS=1 STAND_IN_CAPTURE_DIR='${CAPTURE}' STAND_IN_RESET_FILE='${RESET}'
exec '${process.execPath}' '${path.join(repo, 'scripts/fixtures/claude-stand-in-cli.cjs')}' "$@"
`, { mode: 0o755 });
/** what the agent was given of the message with these words: the base64 of its picture, once for each time it came */
const given = (words) => fs.readdirSync(CAPTURE).flatMap((f) => fs.readFileSync(path.join(CAPTURE, f), 'utf8').split('\n')).filter((l) => l.includes(words)).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((f) => f && f.type === 'user' && Array.isArray(f.message.content)).map((f) => f.message.content.filter((b) => b.type === 'image').map((b) => b.source.data).join('|'));

// ── the hub and the browser ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules')); fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
fs.writeFileSync(path.join(wt, 'data', 'settings.json'), JSON.stringify({ 'agents.stopBookkeepingNudge': false }));   // VibeSpace's own reminder at an answer's end is a turn more: off here
const HUB_ENV = { ...strippedEnv(), ...VNC_ENV, HOME: home, CLAUDE_CMD: CLAUDE, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' };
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
const CARD = (words) => `([...(${VIEW}?._messageList.querySelectorAll('.chat-msg') || [])].find((e) => e.textContent.includes(${JSON.stringify(words)})))`;
const COLOURS = { green: [30, 140, 70], yellow: [220, 170, 20] };
const tab = async (lang, width, height, mobile) => {
  const { browserContextId } = await browser('Target.createBrowserContext'), { targetId } = await browser('Target.createTarget', { url: 'about:blank', browserContextId });
  const cdp = await speak(`ws://127.0.0.1:${CDP_PORT}/devtools/page/${targetId}`);
  const ev = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
  const press = realClicker({ evalJs: ev, cdp }), t = (k, p = {}) => (lang === 'zh' ? ZH[k] || k : k).replace(/\{(\w+)\}/g, (m, x) => (x in p ? String(p[x]) : m));
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` }); await sleep(300);
  const load = async () => { await ev(`(localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}), window.__before = true)`); await cdp('Page.reload'); return until(() => ev(`!window.__before && !!(window.app && app.ws && app.ws.connected && app.sidebar) && !document.getElementById('loading-screen')`), 40000, 250); };
  const p = {
    t, ev, press, load, up: await load(), front: () => cdp('Page.bringToFront'),
    open: async (sid, name) => { await ev(`(window.__sid = ${JSON.stringify(sid)}, app.attachSession(${JSON.stringify(sid)}, ${JSON.stringify(name)}, ${JSON.stringify(WORK)}, { mode: 'chat', backend: 'claude' }), true)`); if (!(await until(() => ev(`!!${VIEW} && !!${BOX}`), 20000))) return false;
      return !!(await until(async () => { await ev(`(app.wm.revealWindow([...app.sessions].find(([, v]) => v.sessionId === window.__sid)[0]), true)`); if (mobile) await sleep(700); return ev(`${BOX}.getClientRects().length > 0`); }, 10000)); },
    close: () => ev(`([...app.sessions.keys()].forEach((id) => app.wm.closeWindow(id)), true)`),
    send: async (text) => { await p.front(); await ev(`(${BOX}.focus(), true)`); await cdp('Input.insertText', { text }); for (const type of ['rawKeyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); },
    /** a photo as a phone makes one: a sign of one colour before a grained wall, more than 1.6 MB, pasted as the clipboard hands one over → its size */
    paste: async (colour) => { await p.front(); return ev(`(async () => { const W = 1500, H = 1050, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgb(150,170,190)'); g.addColorStop(1, 'rgb(120,105,90)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      const d = x.getImageData(0, 0, W, H); for (let i = 0; i < d.data.length; i++) if (i % 4 !== 3) d.data[i] += Math.random() * 48 - 24; x.putImageData(d, 0, 0); x.fillStyle = 'rgb(${COLOURS[colour].join(',')})'; x.fillRect(W * .25, H * .3, W * .5, H * .4);
      const blob = await new Promise((r) => c.toBlob(r, 'image/png')), dt = new DataTransfer(); dt.items.add(new File([blob], 'IMG_2041.png', { type: 'image/png' })); const n = ${VIEW}._container.querySelectorAll('.chat-attach-item img').length; ${BOX}.focus(); ${BOX}.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
      for (let i = 0; i < 100 && ${VIEW}._container.querySelectorAll('.chat-attach-item img').length <= n; i++) await new Promise((r) => setTimeout(r, 50)); return blob.size; })()`); },
    runs: () => until(() => ev(`!!${VIEW}._chatInput?.isStreaming`), 15000),
    /** the card with these words: its chip, its photos by the colour of their sign, what stands in a photo's place, the buttons a person can press, and whether it lies inside the page */
    card: (words) => ev(`(async () => { const e = ${CARD(words)}; if (!e) return null; const seen = (x) => x.getClientRects().length > 0, photos = [];
      for (const i of e.querySelectorAll('.chat-media img')) { if (!seen(i)) continue; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.drawImage(i, i.naturalWidth * .4, i.naturalHeight * .4, 20, 20, 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data, all = ${JSON.stringify(COLOURS)}; photos.push(Object.keys(all).find((k) => all[k].every((v, j) => Math.abs(v - d[j]) < 12)) || [...d].join()); }
      return { chip: e.querySelector('[data-queue-state]')?.dataset.queueState || null, photos, instead: [...e.querySelectorAll('.chat-media-gone')].filter(seen).map((x) => x.querySelector('span').textContent), acts: [...e.querySelectorAll('.chat-undelivered-act')].filter((b) => seen(b) && !b.disabled).map((b) => b.dataset.act), inside: e.getBoundingClientRect().right <= innerWidth + 1 }; })()`),
    /** …once it is so; else what it is */
    shows: async (words, chip, photos, instead, acts) => { const is = (c) => !!c && c.chip === chip && same(c.photos, photos) && same(c.instead, instead) && same(c.acts, acts) && c.inside, got = await until(async () => { const c = await p.card(words); return is(c) ? c : null; }, 15000); return got ? true : { got: await p.card(words) }; },
    /** the line of a clear in this window: null, or whether these words stand above it */
    line: (words) => ev(`(() => { const l = ${VIEW}?._messageList.querySelector('.chat-cleared-line'), e = ${CARD(words)}; return l ? { above: !!e && !!(e.compareDocumentPosition(l) & Node.DOCUMENT_POSITION_FOLLOWING), card: !!e } : null; })()`),
    act: (words, kind) => until(() => press(`(${CARD(words)}?.querySelector('.chat-undelivered-${kind}'))`), 8000),
    toasts: () => ev(`[...document.querySelectorAll('.global-toast')].map((e) => e.textContent).join(' | ')`),
    said: (...lines) => until(async () => { const s = await p.toasts(); return lines.every((l) => s.includes(l)) ? s : null; }, 8000, 60),
    show: (words) => ev(`(${CARD(words)}?.scrollIntoView({ block: 'center' }), true)`),
    shot: async (name) => { if (!SHOTS) return; await p.front(); await sleep(350); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `${name}-${lang}-${width}.png`), Buffer.from(r.data, 'base64')); shots.push(`${name}-${lang}-${width}.png`); },
  };
  return p;
};
/** a socket of the suite's own: it resumes and ends the conversation */
const door = async () => { const sock = new WebSocket(`ws://127.0.0.1:${PORT}/ws`), frames = []; sock.on('message', (d) => { if (d.length > 65536) return; try { frames.push(JSON.parse(String(d))); } catch { } }); sock.on('error', () => { }); await new Promise((r) => sock.on('open', r));
  return { frames, send: (m) => sock.send(JSON.stringify(m)), resume: async () => { const reqId = `cr-${++seq}`; sock.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: WORK, name: 'Shop signs', reqId, resume: true, resumeId: CONV })); const f = await until(() => frames.find((m) => (m?.type === 'created' || m?.type === 'error') && m.reqId === reqId), 20000); return f && f.type === 'created' ? f.sessionId : null; } }; };
const BUFFERS = path.join(wt, 'data', 'session-buffers'), BESIDE = path.join(BUFFERS, 'handed', CONV + '.img');
const recorded = (id) => { try { return JSON.parse(fs.readFileSync(path.join(BUFFERS, 'handed', id + '.json'), 'utf8')).frames.map((r) => ({ state: r.state, copy: String(r.copy) })); } catch { return []; } };
const of = (id, words) => recorded(id).filter((r) => r.copy.includes(words)).map((r) => r.state).join();
const DOORSIGN = 'This is the sign over the door', BACKSIGN = 'And this one goes at the back', BOTH = ['resend', 'dismiss'];

try {
  const [desk, phone] = [await tab('en', 1280, 800, false), await tab('zh', 390, 844, true)], both = [desk, phone], each = async (f) => { const r = []; for (const p of both) r.push(await f(p)); return r; }, all = (r) => r.every((x) => x === true);
  const one = await door(), sid = await one.resume(), opened = !!sid && (await desk.open(sid, 'Shop signs')) === true;
  ok(!!desk.up && !!phone.up && opened, 'a Claude conversation is resumed through the real create path and stands open in the desk', { sid, frames: one.frames.slice(-2) });

  console.log('① two photos on their way as the conversation is ended');
  await desk.send('HOLD-1 Paint the signs'); const runs = !!(await desk.runs());
  const sizes = [await desk.paste('green')]; await desk.send(DOORSIGN); const got1 = !!(await until(() => given(DOORSIGN).length === 1));
  sizes.push(await desk.paste('yellow')); await desk.send(BACKSIGN); const got2 = !!(await until(() => given(BACKSIGN).length === 1));
  const first = given(DOORSIGN)[0] || '', handed = !!(await until(() => of(CONV, DOORSIGN) === 'handed' && of(CONV, BACKSIGN) === 'handed')), own = path.join(BUFFERS, sid + '.img'), had = fs.existsSync(own) ? fs.readdirSync(own).length : 0;
  ok(runs && got1 && got2 && handed && sizes.every((n) => n > 1.6e6) && first.length > 2.1e6 && had === 2, 'the desk hands two photos, each past the 2 MiB of one record, to a turn that runs: the run keeps both, and the record says «handed»', { runs, got1, got2, handed, sizes, sent: first.length, had });
  one.send({ type: 'kill', sessionId: sid }); const gone = !!(await until(() => !fs.existsSync(own) && !fs.existsSync(path.join(BUFFERS, sid + '.json'))));
  await desk.close(); const two = await one.resume(), again = !!two && all(await each((p) => p.open(two, 'Shop signs')));
  const cards = await each(async (p) => [await p.shows(DOORSIGN, 'undelivered', ['green'], [], BOTH), await p.shows(BACKSIGN, 'undelivered', ['yellow'], [], BOTH)]); await each(async (p) => { await p.show(BACKSIGN); await p.shot('behind-a-resume'); });
  ok(gone && again && cards.every(all), 'ended and resumed: the run\'s own files are gone, and both cards stand in both pages with their photo, «Send again» and «Dismiss»', { gone, again, cards });

  console.log('② the folder does not answer');
  hub.stop({ hubOnly: true }); const down = !!(await until(() => desk.ev('!app.ws.connected'), 15000));
  fs.renameSync(BESIDE, BESIDE + '-away'); fs.symlinkSync(path.basename(BESIDE), BESIDE);   // it names itself: every look at it is answered with an error, and none says «not there»
  const second = startHub({ root, tree: wt, port: PORT, env: HUB_ENV, log: 'hub-again' }), upAgain = !!(await second.ready()), fresh = all(await each(async (p) => !!(await p.load()) && (await p.open(two, 'Shop signs')) === true));
  const unread = await each(async (p) => p.shows(DOORSIGN, 'undelivered', [], [p.t('The picture could not be read just now')], BOTH)), n0 = given(DOORSIGN).length;
  await desk.show(DOORSIGN); const pressed = await desk.act(DOORSIGN, 'resend'), why = await desk.said(desk.t('The picture could not be read just now, so nothing was sent')); await desk.shot('not-read'); await phone.show(DOORSIGN); await phone.shot('not-read');
  ok(down && upAgain && fresh && all(unread), 'the hub starts again over a folder that does not answer: the card says in each language that the picture could not be read just now, never that it is gone', { down, upAgain, fresh, unread });
  ok(pressed === true && !!why && given(DOORSIGN).length === n0 && of(CONV, DOORSIGN) === 'undelivered' && (await desk.shows(DOORSIGN, 'undelivered', [], [desk.t('The picture could not be read just now')], BOTH)) === true, '«Send again» says so and sends nothing; the card can be pressed again', { pressed, miss: desk.press.lastMiss, why, toasts: await desk.toasts(), given: given(DOORSIGN).length, state: of(CONV, DOORSIGN) });

  console.log('③ the folder answers again');
  fs.unlinkSync(BESIDE); fs.renameSync(BESIDE + '-away', BESIDE); const anew = !!(await phone.load()) && (await phone.open(two, 'Shop signs')) === true;
  const back = await each((p) => p.shows(DOORSIGN, 'undelivered', ['green'], [], BOTH));
  ok(anew && all(back), 'the phone is loaded anew: the photo is back in its card, and in the desk\'s, which only stood there', { anew, back });
  const sent = await phone.act(DOORSIGN, 'resend'), came = !!(await until(() => given(DOORSIGN).length === n0 + 1)), after = await each((p) => p.shows(DOORSIGN, 'resent', ['green'], [], [])); await phone.shot('sent-again');
  ok(sent === true && came && given(DOORSIGN).length === n0 + 1 && given(DOORSIGN).every((x) => x === first) && all(after), 'the phone sends it again: the agent gets the photo byte for byte, once, and the card in both pages says that it was sent again', { sent, miss: phone.press.lastMiss, came, times: given(DOORSIGN).length, same: given(DOORSIGN).map((x) => x === first), after });

  console.log('④ the conversation is cleared');
  const yellow = crypto.createHash('sha256').update(Buffer.from(given(BACKSIGN)[0] || '', 'base64')).digest('hex').slice(0, 32), lies = (id) => { try { return fs.readdirSync(path.join(BUFFERS, 'handed', id + '.img')).some((f) => f.startsWith(yellow)); } catch { return false; } };
  fs.writeFileSync(RESET, JSON.stringify({ id: NEXT })); const lines = await each((p) => until(() => p.line(BACKSIGN), 15000)), above = await each((p) => p.shows(BACKSIGN, 'undelivered', ['yellow'], [], [])); await each(async (p) => { await p.show(BACKSIGN); await p.shot('cleared'); });
  ok(lines.every((l) => l?.above === true) && all(above), 'the card stays above the line in the pages that stood open, with its photo and without its two buttons', { lines, above });
  ok(of(CONV, BACKSIGN) === 'undelivered' && of(NEXT, BACKSIGN) === '' && lies(CONV) && !lies(NEXT), 'its record and its photo stay with the conversation before: the new one has neither', { before: of(CONV, BACKSIGN), now: of(NEXT, BACKSIGN), photo: [lies(CONV), lies(NEXT)] });
  const anewBoth = async () => all(await each(async (p) => !!(await p.load()) && (await p.open(two, 'Shop signs')) === true)), drawn = await anewBoth(), same2 = await each((p) => until(() => p.line(BACKSIGN), 15000)), still = await each((p) => p.shows(BACKSIGN, 'undelivered', ['yellow'], [], [])); await desk.show(BACKSIGN); await desk.shot('cleared-and-loaded-anew');
  ok(drawn && same2.every((l) => l?.above === true) && all(still), 'a page that is loaded anew is told the list the hub holds: the same card above the same line, without its two buttons', { drawn, same2, still });
  const nl = (o) => line({ sessionId: NEXT, timestamp: new Date().toISOString(), ...o });   // what the new conversation has said since: its own file
  fs.writeFileSync(path.join(TRANSCRIPTS, NEXT + '.jsonl'), nl({ type: 'user', uuid: '55555555-0000-4000-8000-0000000c4b11', message: { role: 'user', content: 'Now the price list' } }) + nl({ type: 'assistant', uuid: '55555555-0000-4000-8000-0000000c4b12', parentUuid: '55555555-0000-4000-8000-0000000c4b11', message: { id: 'msg_list', role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'text', text: 'Which prices go on it?' }] } }));
  second.stop({ hubOnly: true }); const down2 = !!(await until(() => desk.ev('!app.ws.connected'), 15000)), third = !!(await startHub({ root, tree: wt, port: PORT, env: HUB_ENV, log: 'hub-third' }).ready());
  const drawn2 = await anewBoth(), begins = await each((p) => until(async () => { const l = await p.line(BACKSIGN); return l && (await p.ev(`${VIEW}._messageList.textContent.includes('Which prices go on it?')`)) ? l : null; }, 20000)); await each((p) => p.shot('drawn-anew'));
  ok(down2 && third && drawn2 && begins.every((l) => l && l.card === false), 'the hub starts again and draws the window anew: it begins with the line, and the card is not in it', { down2, third, drawn2, begins });
  const link = await desk.press(`(${VIEW}._messageList.querySelector('.chat-cleared-line a, .chat-cleared-line .chat-link'))`), before = await until(() => desk.ev(`([...app.sessions.values()].find((v) => v && v._messageList && v.sessionId !== ${JSON.stringify(two)} && v._messageList.textContent.includes(${JSON.stringify(BACKSIGN)}))?.sessionId || null)`), 20000);
  await desk.ev(`(window.__sid = ${JSON.stringify(before || '')}, true)`); const there = before ? await desk.shows(BACKSIGN, 'undelivered', ['yellow'], [], []) : null; await desk.show(BACKSIGN); await desk.shot('the-conversation-before');
  ok(link === true && !!before && there === true, 'the line opens the conversation before, and there the card stands with its photo', { link, miss: desk.press.lastMiss, before, there });
  const three = await (await door()).resume(), onAgain = !!three && (await desk.open(three, 'Shop signs')) === true, offers = onAgain ? await desk.shows(BACKSIGN, 'undelivered', ['yellow'], [], BOTH) : null; await desk.show(BACKSIGN); await desk.shot('the-conversation-before-resumed');
  ok(!!three && three !== two && onAgain && offers === true, 'resumed, that conversation offers both buttons again', { three, onAgain, offers });

  ok(pageErrors.length === 0, 'no page exception in the whole run', pageErrors.slice(0, 3));
} catch (e) { ok(false, 'the suite threw: ' + ((e && e.stack) || e)); }
if (SHOTS) console.log(`  PNGs (${shots.length}) in ${SHOTS}: ${shots.join(' ')}`);
report();
